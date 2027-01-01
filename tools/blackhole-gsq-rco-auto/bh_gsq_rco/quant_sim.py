#!/usr/bin/env python3
# SPDX-License-Identifier: Apache-2.0
"""Bit-Exact Blackhole GSQ Quantizer (CPU OpenMP C++ + Pure PyTorch + Optional Triton CUDA).

Provides 100% bit-exact simulation of all 6 Tenstorrent Blackhole P300c native GSQ-RCO weight formats
matching `csrc/bh_gsq_quant.{h,cpp}` (compiled into `csrc/libbh_gsq_quant.so`):
  - BFP8       (BH_FMT_BFP8=6,    8.50 bpw, 272 B/tile, 0-cycle HW UNPACR)
  - BFP4_round (BH_FMT_BFP4=7,    4.50 bpw, 144 B/tile, 0-cycle HW UNPACR, gsq_opt=False)
  - BFP4_gsq   (BH_FMT_BFP4=7,    4.50 bpw, 144 B/tile, 0-cycle HW UNPACR, gsq_opt=True)
  - BH-IQ3     (BH_FMT_IQ3=32,    3.75 bpw, 120 B/tile, SW paired-LUT -> BFP8 staging)
  - BFP2_gsq   (BH_FMT_BFP2=15,   2.50 bpw,  80 B/tile, 0-cycle HW UNPACR, gsq_opt=True)
  - TQ1_75     (BH_FMT_TQ1_75=33, 1.75 bpw,  56 B/tile, SW 5-core base-3 LUT -> BFP2 staging)
Plus lossless BF16 (BH_FMT_BF16=5, 16.00 bpw, 512 B/tile) and BFP2_round / TQ1_75_fast variants.

Zero NVIDIA GPU is required: on CPU hosts (including Tenstorrent QuietBox 2 Ryzen Zen 5 AVX-512
and ARM64 workstations), quantization runs natively via OpenMP `libbh_gsq_quant.so` (or vectorized
PyTorch fallback with 0.0 bit-diff). When CUDA + Triton are installed, fused GPU kernels achieve
exact 0.0 bit-diff parity with the C++ reference.
"""
from __future__ import annotations

import ctypes
import os
import subprocess
from pathlib import Path
from typing import Any, Dict, Iterable, List, Mapping, Optional, Sequence, Tuple, Union

import numpy as np
import torch
import torch.nn as nn

try:
    import triton
    import triton.language as tl

    _HAS_TRITON = True
except Exception:  # pragma: no cover - CPU-only environments
    triton = None  # type: ignore[assignment]
    tl = None  # type: ignore[assignment]
    _HAS_TRITON = False

# =============================================================================
# Blackhole Native Format Constants (matching csrc/bh_gsq_abi.h)
# =============================================================================

BH_FMT_BF16: int = 5
BH_FMT_BFP8: int = 6
BH_FMT_BFP4: int = 7
BH_FMT_BFP2: int = 15
BH_FMT_IQ3: int = 32
BH_FMT_TQ1_75: int = 33

ALL_6_FORMATS: Tuple[str, ...] = (
    "BFP8",
    "BFP4_round",
    "BFP4_gsq",
    "BH-IQ3",
    "BFP2_gsq",
    "TQ1_75",
)

TILE_BYTES_BY_FMT_ID: Dict[int, int] = {
    BH_FMT_BF16: 512,
    BH_FMT_BFP8: 272,
    BH_FMT_BFP4: 144,
    BH_FMT_BFP2: 80,
    BH_FMT_IQ3: 120,
    BH_FMT_TQ1_75: 56,
}

# Canonical name -> (fmt_id, default_gsq_opt)
_FORMAT_ALIASES: Dict[str, Tuple[int, bool]] = {
    "bf16": (BH_FMT_BF16, False),
    "bfp8": (BH_FMT_BFP8, False),
    "bfp8_b": (BH_FMT_BFP8, False),
    "bfp4": (BH_FMT_BFP4, True),
    "bfp4_b": (BH_FMT_BFP4, True),
    "bfp4_gsq": (BH_FMT_BFP4, True),
    "bfp4_round": (BH_FMT_BFP4, False),
    "iq3": (BH_FMT_IQ3, True),
    "bh-iq3": (BH_FMT_IQ3, True),
    "bh_iq3": (BH_FMT_IQ3, True),
    "bfp2": (BH_FMT_BFP2, True),
    "bfp2_b": (BH_FMT_BFP2, True),
    "bfp2_gsq": (BH_FMT_BFP2, True),
    "bfp2_round": (BH_FMT_BFP2, False),
    "tq1_75": (BH_FMT_TQ1_75, True),
    "bh-tq1_75": (BH_FMT_TQ1_75, True),
    "bh_tq1_75": (BH_FMT_TQ1_75, True),
    "tq1_75_gsq": (BH_FMT_TQ1_75, True),
    "tq1_75_fast": (BH_FMT_TQ1_75, False),
    "tq1_75_round": (BH_FMT_TQ1_75, False),
}

FormatSpec = Union[str, int]

_DEFAULT_IQ3_CENTROIDS = np.array(
    [-1.000000, -0.624496, -0.351307, -0.113890, 0.113890, 0.351307, 0.624496, 1.000000],
    dtype=np.float32,
)


def resolve_format(fmt: FormatSpec, gsq_opt: Optional[bool] = None) -> Tuple[int, bool]:
    """Resolve a format string or BH_FMT_* int to (fmt_id, gsq_opt)."""
    if isinstance(fmt, int):
        if fmt not in TILE_BYTES_BY_FMT_ID:
            raise ValueError(f"Unknown Blackhole format ID: {fmt}")
        return fmt, (True if gsq_opt is None else bool(gsq_opt))
    key = fmt.strip().lower()
    if key not in _FORMAT_ALIASES:
        raise ValueError(f"Unknown Blackhole format name: {fmt!r}")
    fmt_id, default_opt = _FORMAT_ALIASES[key]
    return fmt_id, (default_opt if gsq_opt is None else bool(gsq_opt))


# =============================================================================
# ctypes Wrapper & Auto-Discovery for csrc/libbh_gsq_quant.so
# =============================================================================

_PKG_DIR = Path(__file__).resolve().parent
_REPO_ROOT = _PKG_DIR.parent
_CSRC_DIR = _REPO_ROOT / "csrc"
_LIB_HANDLE: Optional[ctypes.CDLL] = None


def find_libbh_gsq_path(so_path: Optional[Union[str, Path]] = None) -> Optional[Path]:
    """Locate `libbh_gsq_quant.so` across explicit arg, env var, or package `csrc/` directory."""
    if so_path is not None:
        p = Path(so_path)
        return p if p.is_file() else None
    env_p = os.environ.get("BH_GSQ_LIB_PATH")
    if env_p:
        p = Path(env_p)
        if p.is_file():
            return p
    for cand in (_CSRC_DIR / "libbh_gsq_quant.so", _PKG_DIR / "libbh_gsq_quant.so", Path.cwd() / "csrc" / "libbh_gsq_quant.so"):
        if cand.is_file():
            return cand
    return None


def build_libbh_gsq(csrc_dir: Optional[Union[str, Path]] = None, clean: bool = False) -> Path:
    """Compile `csrc/libbh_gsq_quant.so` via `make` (x86_64 AVX-512 & ARM64 OpenMP)."""
    target_dir = Path(csrc_dir) if csrc_dir is not None else _CSRC_DIR
    if not (target_dir / "Makefile").is_file():
        raise FileNotFoundError(f"Makefile not found in {target_dir}")
    cmd = ["make", "-C", str(target_dir)]
    if clean:
        cmd.append("clean")
    cmd.append("all")
    subprocess.run(cmd, check=True)
    out_so = target_dir / "libbh_gsq_quant.so"
    if not out_so.is_file():
        raise RuntimeError(f"Build succeeded but {out_so} was not created")
    return out_so


def has_libbh_gsq(so_path: Optional[Union[str, Path]] = None) -> bool:
    """Return True if `libbh_gsq_quant.so` is already compiled and discoverable."""
    return find_libbh_gsq_path(so_path) is not None


def load_libbh_gsq(so_path: Optional[Union[str, Path]] = None, auto_build: bool = True) -> ctypes.CDLL:
    """Load `libbh_gsq_quant.so` and bind C ABI signatures (auto-builds if missing and `auto_build=True`)."""
    global _LIB_HANDLE
    if _LIB_HANDLE is not None and so_path is None:
        return _LIB_HANDLE

    path = find_libbh_gsq_path(so_path)
    if path is None and auto_build and (_CSRC_DIR / "Makefile").is_file():
        path = build_libbh_gsq(_CSRC_DIR, clean=False)
    if path is None or not path.is_file():
        raise FileNotFoundError(
            f"libbh_gsq_quant.so not found. Build it with `make -C {_CSRC_DIR}` or set BH_GSQ_LIB_PATH."
        )

    lib = ctypes.CDLL(str(path))
    c_f32_p = ctypes.POINTER(ctypes.c_float)

    lib.bh_strip_bytes.argtypes = [ctypes.c_uint32, ctypes.c_uint32]
    lib.bh_strip_bytes.restype = ctypes.c_uint32

    lib.bh_strip_dram_stride.argtypes = [ctypes.c_uint32, ctypes.c_uint32]
    lib.bh_strip_dram_stride.restype = ctypes.c_uint32

    lib.bh_fmt_bpw.argtypes = [ctypes.c_uint32]
    lib.bh_fmt_bpw.restype = ctypes.c_double

    lib.bh_fmt_name_c.argtypes = [ctypes.c_uint32]
    lib.bh_fmt_name_c.restype = ctypes.c_char_p

    lib.bh_default_iq3_codebook.argtypes = [c_f32_p]
    lib.bh_default_iq3_codebook.restype = None

    lib.bh_fit_iq3_codebook.argtypes = [c_f32_p, ctypes.c_uint64, ctypes.c_int, c_f32_p]
    lib.bh_fit_iq3_codebook.restype = None

    lib.bh_iq3_base_vals.argtypes = [c_f32_p, c_f32_p]
    lib.bh_iq3_base_vals.restype = None

    lib.bh_quant_dequant_f32.argtypes = [
        c_f32_p,         # w_in
        c_f32_p,         # w_out
        ctypes.c_uint64, # batch
        ctypes.c_uint32, # rows
        ctypes.c_uint32, # cols
        ctypes.c_uint32, # fmt
        ctypes.c_int,    # gsq_opt
        c_f32_p,         # iq3_centroids (nullable)
    ]
    lib.bh_quant_dequant_f32.restype = ctypes.c_int

    if so_path is None:
        _LIB_HANDLE = lib
    return lib


def bh_strip_bytes(fmt: FormatSpec, k: int) -> int:
    """Exact packed bytes for one 16-row x k-col Blackhole strip."""
    fmt_id, _ = resolve_format(fmt)
    if has_libbh_gsq():
        return int(load_libbh_gsq().bh_strip_bytes(fmt_id, int(k)))
    return (int(k) // 16) * TILE_BYTES_BY_FMT_ID[fmt_id]


def bh_strip_dram_stride(fmt: FormatSpec, k: int) -> int:
    """Exact 64-byte aligned GDDR6 DRAM stride for one 16-row x k-col strip."""
    fmt_id, _ = resolve_format(fmt)
    if has_libbh_gsq():
        return int(load_libbh_gsq().bh_strip_dram_stride(fmt_id, int(k)))
    return (bh_strip_bytes(fmt_id, k) + 63) & ~63


def bh_fmt_bpw(fmt: FormatSpec) -> float:
    """Exact bits-per-weight for a Blackhole native format."""
    fmt_id, _ = resolve_format(fmt)
    if has_libbh_gsq():
        return float(load_libbh_gsq().bh_fmt_bpw(fmt_id))
    return float(TILE_BYTES_BY_FMT_ID[fmt_id]) * 8.0 / 256.0


def bh_fmt_name(fmt: FormatSpec) -> str:
    """Canonical C++ format name."""
    fmt_id, _ = resolve_format(fmt)
    if has_libbh_gsq():
        raw = load_libbh_gsq().bh_fmt_name_c(fmt_id)
        return raw.decode("ascii") if raw else "UNKNOWN"
    names = {
        BH_FMT_BF16: "BF16",
        BH_FMT_BFP8: "BFP8_b",
        BH_FMT_BFP4: "BFP4_b",
        BH_FMT_BFP2: "BFP2_b",
        BH_FMT_IQ3: "BH-IQ3",
        BH_FMT_TQ1_75: "BH-TQ1_75",
    }
    return names.get(fmt_id, "UNKNOWN")


def default_iq3_codebook() -> np.ndarray:
    """Return the default 8-centroid symmetric Gaussian Lloyd-Max IQ3 codebook (float32[8])."""
    if has_libbh_gsq():
        out = np.empty(8, dtype=np.float32)
        load_libbh_gsq().bh_default_iq3_codebook(out.ctypes.data_as(ctypes.POINTER(ctypes.c_float)))
        return out
    return _DEFAULT_IQ3_CENTROIDS.copy()


def _as_centroids_f32(centroids: Union[np.ndarray, torch.Tensor, Sequence[float]]) -> np.ndarray:
    if isinstance(centroids, torch.Tensor):
        arr = centroids.detach().to(device="cpu", dtype=torch.float32).contiguous().numpy()
    else:
        arr = np.ascontiguousarray(centroids, dtype=np.float32)
    if arr.shape != (8,):
        arr = arr.reshape(8)
    return arr


def _decode_bfp8_scalar(shared_exp: int, code: int) -> float:
    sign = (code >> 7) & 1
    mag = code & 0x7F
    if mag == 0 or shared_exp == 0:
        return 0.0
    lz = 7 - mag.bit_length()
    exp = shared_exp - lz
    if exp <= 0:
        return 0.0
    man = ((mag << (lz + 1)) & 0x7F) << 16
    bits = np.uint32((sign << 31) | (exp << 23) | man)
    return float(bits.view(np.float32))


def iq3_base_vals(centroids: Optional[Union[np.ndarray, torch.Tensor, Sequence[float]]] = None) -> np.ndarray:
    """Return exact [16, 8] float32 BFP8-quantized IQ3 base values for E=127.

    Matches `bh_gsq::build_iq3_single_lut` + `decode_bfp8_datum(127, ...)` bit-for-bit.
    """
    if has_libbh_gsq():
        out = np.empty((16, 8), dtype=np.float32)
        c_ptr = None
        if centroids is not None:
            cb = _as_centroids_f32(centroids)
            c_ptr = cb.ctypes.data_as(ctypes.POINTER(ctypes.c_float))
        load_libbh_gsq().bh_iq3_base_vals(c_ptr, out.ctypes.data_as(ctypes.POINTER(ctypes.c_float)))
        return out

    # Pure-Python bit-exact mirror of csrc/bh_gsq_c_api.cpp::bh_iq3_base_vals
    cb = _DEFAULT_IQ3_CENTROIDS.copy() if centroids is None else _as_centroids_f32(centroids)
    max_c = max(1e-6, float(np.max(np.abs(cb))))
    out = np.empty((16, 8), dtype=np.float32)
    for fs in range(16):
        m_fs = np.float32(16 + fs) / np.float32(16.0)
        for c in range(8):
            v = np.float32((np.float32(cb[c]) / np.float32(max_c)) * m_fs)
            sign = 1 if float(v) < 0.0 else 0
            # Match C++ std::lrint (round-to-nearest-even)
            q = int(np.rint(abs(float(v)) * 64.0))
            q = max(0, min(127, q))
            code = 0 if q == 0 else ((sign << 7) | q)
            out[fs, c] = np.float32(_decode_bfp8_scalar(127, code))
    return out


def _extract_16row_blocks(
    sample_weights: Union[np.ndarray, torch.Tensor, Iterable[Union[np.ndarray, torch.Tensor]]],
    max_blocks_per_tensor: int = 4096,
) -> np.ndarray:
    """Sample Blackhole 16-row column groups [N_blocks, 16] float32 from 1 or more tensors."""
    tensors = [sample_weights] if isinstance(sample_weights, (torch.Tensor, np.ndarray)) else list(sample_weights)
    chunks: List[np.ndarray] = []
    for t in tensors:
        arr = t.detach().to(device="cpu", dtype=torch.float32) if isinstance(t, torch.Tensor) else torch.as_tensor(t, dtype=torch.float32)
        if arr.ndim >= 2 and arr.shape[-2] >= 16:
            rows_trim = (arr.shape[-2] // 16) * 16
            x = arr[..., :rows_trim, :]
            # [..., n_strips, 16, K] -> [N_cols, 16]
            x = x.reshape(-1, rows_trim // 16, 16, arr.shape[-1]).permute(0, 1, 3, 2).reshape(-1, 16)
            n_blks = int(x.shape[0])
            if n_blks > max_blocks_per_tensor:
                stride = max(1, n_blks // max_blocks_per_tensor)
                x = x[::stride][:max_blocks_per_tensor]
            chunks.append(x.contiguous().numpy())
        else:
            flat_t = arr.contiguous().numpy().ravel()
            n_blks = flat_t.size // 16
            if n_blks > 0:
                blks = flat_t[: n_blks * 16].reshape(n_blks, 16)
                if n_blks > max_blocks_per_tensor:
                    stride = max(1, n_blks // max_blocks_per_tensor)
                    blks = blks[::stride][:max_blocks_per_tensor]
                chunks.append(np.ascontiguousarray(blks, dtype=np.float32))
    if not chunks:
        return np.empty((0, 16), dtype=np.float32)
    return np.ascontiguousarray(np.concatenate(chunks, axis=0), dtype=np.float32)


def fit_iq3_codebook(
    sample_weights: Union[np.ndarray, torch.Tensor, Iterable[Union[np.ndarray, torch.Tensor]]],
    iters: int = 32,
    max_blocks_per_tensor: int = 4096,
    method: str = "scale_coupled",
) -> np.ndarray:
    """Fit a model-specific 8-centroid Blackhole BH-IQ3 Lloyd-Max codebook from BF16/FP32 weights.

    Args:
        sample_weights: Single tensor/ndarray or iterable of 2D/3D weight tensors sampled across layers.
        iters: Lloyd-Max / coordinate-descent iterations (default 32).
        max_blocks_per_tensor: Max 16-row Blackhole column blocks sampled per tensor (default 4096).
        method:
          - `"scale_coupled"` (default): Symmetric scale-coupled Lloyd-Max optimizing jointly over
            Blackhole's 16-row column power-of-2 exponent + 4-bit fine-scale (`+0.57 dB` over naive
            max-norm Lloyd-Max on MiniCPM5 held-out tensors).
          - `"cpp"`: Direct C++ `bh_fit_iq3_codebook` via `libbh_gsq_quant.so` (fast max-normalized
            Lloyd-Max, exact parity with `bh_gsq::fit_iq3_codebook`).
    Returns:
        Sorted symmetric/monotonic `np.ndarray` of shape `(8,)` float32 normalized to `max(|c|) == 1.0`.
    """
    if method == "cpp":
        lib = load_libbh_gsq()
        out = np.empty(8, dtype=np.float32)
        if isinstance(sample_weights, (torch.Tensor, np.ndarray)):
            flat = (
                sample_weights.detach().to(device="cpu", dtype=torch.float32).contiguous().numpy().ravel()
                if isinstance(sample_weights, torch.Tensor)
                else np.ascontiguousarray(sample_weights, dtype=np.float32).ravel()
            )
        else:
            blks = _extract_16row_blocks(sample_weights, max_blocks_per_tensor=max_blocks_per_tensor)
            if blks.shape[0] < 2:
                return default_iq3_codebook()
            flat = blks.ravel()
        lib.bh_fit_iq3_codebook(
            flat.ctypes.data_as(ctypes.POINTER(ctypes.c_float)),
            ctypes.c_uint64(flat.size),
            ctypes.c_int(int(iters)),
            out.ctypes.data_as(ctypes.POINTER(ctypes.c_float)),
        )
        return out

    if method != "scale_coupled":
        raise ValueError(f"Unknown fit_iq3_codebook method: {method!r} (expected 'scale_coupled' or 'cpp')")

    blks = _extract_16row_blocks(sample_weights, max_blocks_per_tensor=max_blocks_per_tensor)
    if blks.shape[0] < 2:
        return default_iq3_codebook()

    # Filter near-zero blocks and normalize by per-block initial max(|w|) for numerical conditioning
    max_abs = np.max(np.abs(blks), axis=1, keepdims=True)
    valid = (max_abs[:, 0] >= 1e-8)
    blks = blks[valid]
    if blks.shape[0] < 2:
        return default_iq3_codebook()
    w = (blks / max_abs[valid]).astype(np.float64)  # [N, 16] in [-1, 1]

    # Cap total blocks to keep CPU fit time under a few seconds even for giant MoE models
    max_total_blocks = 65536
    if w.shape[0] > max_total_blocks:
        stride = max(1, w.shape[0] // max_total_blocks)
        w = w[::stride][:max_total_blocks]

    # Symmetric positive half-centroids c_pos in (0, 1], full cb = [-c_pos[::-1], c_pos]
    c_pos = np.array([0.113890, 0.351307, 0.624496, 1.000000], dtype=np.float64)
    # Per-block scale s_i initialized to 1.0; allowed to shrink/grow matching BH-IQ3 fine-scale freedom
    s = np.ones((w.shape[0], 1), dtype=np.float64)
    aw = np.abs(w)

    for _ in range(max(1, int(iters))):
        # 1. Assign each element |w_ij| to nearest positive centroid s_i * c_k
        levels = s * c_pos[None, :]  # [N, 4]
        # Midpoints between sorted positive centroids: [N, 3]
        mids = 0.5 * (levels[:, :-1] + levels[:, 1:])
        idx = np.sum(aw[:, :, None] >= mids[:, None, :], axis=-1)  # [N, 16] in {0, 1, 2, 3}
        q_unit = c_pos[idx]  # [N, 16]

        # 2. Optimal continuous per-block scale s_i = (aw . q_unit) / (q_unit . q_unit), clamped to [0.5, 2.0)
        num_s = np.sum(aw * q_unit, axis=1, keepdims=True)
        den_s = np.maximum(np.sum(q_unit * q_unit, axis=1, keepdims=True), 1e-12)
        s = np.clip(num_s / den_s, 0.5, 1.9375)

        # 3. Quantize s to Blackhole's discrete (2^delta * (16+fs)/16) grid in [0.5, 1.9375]
        #    Grid has 32 values: [0.5, 1.0) in steps of 1/32, [1.0, 2.0) in steps of 1/16
        s_lo = np.round(s * 32.0) / 32.0
        s_hi = np.round(s * 16.0) / 16.0
        s = np.where(s < 1.0, np.clip(s_lo, 0.5, 31.0 / 32.0), np.clip(s_hi, 1.0, 31.0 / 16.0))

        # 4. Optimal scale-coupled centroid update: c_k = sum(s_i * |w_ij|) / sum(s_i^2)
        s_b = np.broadcast_to(s, aw.shape)
        s2_b = s_b * s_b
        new_c = c_pos.copy()
        for k in range(4):
            mask = (idx == k)
            den_k = float(np.sum(s2_b[mask]))
            if den_k > 1e-12:
                new_c[k] = float(np.sum(s_b[mask] * aw[mask])) / den_k
        new_c = np.sort(np.maximum(new_c, 1e-4))
        max_k = float(new_c[-1])
        if max_k > 1e-6:
            new_c /= max_k
            s = np.clip(s * max_k, 0.5, 1.9375)
        c_pos = new_c

    full_cb = np.concatenate([-c_pos[::-1], c_pos]).astype(np.float32)
    full_cb[0] = -1.0
    full_cb[-1] = 1.0
    return full_cb


# =============================================================================
# Blackhole 16x16 Strip & 32x32 Super-Tile Alignment Checker
# =============================================================================

def check_tile32_alignment(
    model_or_shapes: Union[nn.Module, Mapping[str, Sequence[int]], Iterable[Tuple[str, Sequence[int]]]],
    tp: int = 4,
    ignore_1d: bool = True,
    ignore_embeddings: bool = True,
) -> Dict[str, Any]:
    """Verify Tenstorrent Blackhole 16x16 strip, 32x32 Tensix super-tile, and TP sharding alignment.

    Accepts an `nn.Module`, a `{tensor_name: shape}` dict, or an iterable of `(name, shape)` pairs.
    Returns a structured alignment report listing any unaligned tensors (e.g. tiny routers/gates).
    """
    items: List[Tuple[str, Tuple[int, ...]]] = []
    if isinstance(model_or_shapes, nn.Module):
        for name, param in model_or_shapes.named_parameters():
            items.append((name, tuple(int(d) for d in param.shape)))
    elif isinstance(model_or_shapes, Mapping):
        for name, shp in model_or_shapes.items():
            items.append((str(name), tuple(int(d) for d in shp)))
    else:
        for name, shp in model_or_shapes:
            items.append((str(name), tuple(int(d) for d in shp)))

    checked = 0
    aligned_16 = 0
    aligned_32 = 0
    aligned_k64 = 0
    aligned_tp = 0
    unaligned: List[Dict[str, Any]] = []

    for name, shape in items:
        lname = name.lower()
        if ignore_1d and len(shape) < 2:
            continue
        if ignore_embeddings and any(tok in lname for tok in ("embed_tokens", "wte", "wpe", "ngram_embedding")):
            continue
        rows, cols = int(shape[-2]), int(shape[-1])
        checked += 1
        ok_16 = (rows % 16 == 0) and (cols % 16 == 0)
        ok_32 = (rows % 32 == 0) and (cols % 32 == 0)
        ok_k64 = (cols % 64 == 0)
        # Either row-parallel or col-parallel sharding across TP dies maintains 16x16 strip alignment
        ok_tp = (
            ((rows % (16 * tp) == 0) and (cols % 16 == 0))
            or ((cols % (16 * tp) == 0) and (rows % 16 == 0))
        )
        if ok_16:
            aligned_16 += 1
        if ok_32:
            aligned_32 += 1
        if ok_k64:
            aligned_k64 += 1
        if ok_tp:
            aligned_tp += 1
        if not (ok_32 and ok_k64 and ok_tp):
            unaligned.append({
                "name": name,
                "shape": list(shape),
                "ok_16x16": ok_16,
                "ok_32x32": ok_32,
                "ok_k64": ok_k64,
                "ok_tp": ok_tp,
            })

    return {
        "tp": int(tp),
        "total_checked": checked,
        "aligned_16x16": aligned_16,
        "aligned_32x32": aligned_32,
        "aligned_k64": aligned_k64,
        "aligned_tp": aligned_tp,
        "all_32x32_aligned": (checked > 0 and aligned_32 == checked),
        "unaligned_tensors": unaligned,
    }


# =============================================================================
# CPU OpenMP C++ Reference Quant-Dequant (`libbh_gsq_quant.so`)
# =============================================================================

def quant_dequant_cpp(
    w: Union[np.ndarray, torch.Tensor],
    fmt: FormatSpec,
    gsq_opt: Optional[bool] = None,
    iq3_centroids: Optional[Union[np.ndarray, torch.Tensor, Sequence[float]]] = None,
    out_dtype: Optional[torch.dtype] = None,
) -> Union[np.ndarray, torch.Tensor]:
    """Exact OpenMP C++ pack+unpack via `csrc/libbh_gsq_quant.so` (0% NVIDIA required).

    Accepts 2D `[M, K]` or N-D `[..., M, K]` (including 3D MoE `[E, M, K]`) numpy arrays or torch tensors.
    Returns the same container type (`np.ndarray` or `torch.Tensor` on original device).
    """
    fmt_id, use_opt = resolve_format(fmt, gsq_opt)
    is_torch = isinstance(w, torch.Tensor)
    orig_device = w.device if is_torch else None
    orig_dtype = w.dtype if is_torch else None

    if is_torch:
        arr = w.detach().to(device="cpu", dtype=torch.float32).contiguous().numpy()
    else:
        arr = np.ascontiguousarray(w, dtype=np.float32)

    if arr.ndim < 2:
        raise ValueError(f"Expected >= 2D tensor [..., M, K], got shape {arr.shape}")

    orig_shape = arr.shape
    rows = int(orig_shape[-2])
    cols = int(orig_shape[-1])
    batch = int(arr.size // (rows * cols))

    out_np = np.empty_like(arr)
    cb_ptr = None
    if iq3_centroids is not None:
        cb = _as_centroids_f32(iq3_centroids)
        cb_ptr = cb.ctypes.data_as(ctypes.POINTER(ctypes.c_float))

    rc = load_libbh_gsq().bh_quant_dequant_f32(
        arr.ctypes.data_as(ctypes.POINTER(ctypes.c_float)),
        out_np.ctypes.data_as(ctypes.POINTER(ctypes.c_float)),
        ctypes.c_uint64(batch),
        ctypes.c_uint32(rows),
        ctypes.c_uint32(cols),
        ctypes.c_uint32(fmt_id),
        ctypes.c_int(1 if use_opt else 0),
        cb_ptr,
    )
    if rc != 0:
        raise RuntimeError(f"bh_quant_dequant_f32 failed with error code {rc}")

    if is_torch:
        target_dtype = out_dtype if out_dtype is not None else orig_dtype
        return torch.from_numpy(out_np).to(device=orig_device, dtype=target_dtype)
    return out_np


# =============================================================================
# Optional Fused Triton CUDA Kernels (0.0 Bit-Diff vs `libbh_gsq_quant.so`)
# =============================================================================

if _HAS_TRITON:

    @triton.jit
    def _triton_bfp8_kernel(
        x_ptr,
        y_ptr,
        stride_b: tl.int64,
        stride_r: tl.int64,
        rows,
        cols,
        n_strips,
        BLOCK_C: tl.constexpr,
    ):
        bs = tl.program_id(0)
        pid_c = tl.program_id(1)
        b = bs // n_strips
        s = bs - b * n_strips
        r0 = s * 16
        c_offs = pid_c * BLOCK_C + tl.arange(0, BLOCK_C)
        c_mask = c_offs < cols
        r_offs = tl.arange(0, 16)
        r_mask = (r0 + r_offs) < rows
        mask = r_mask[:, None] & c_mask[None, :]

        ptrs = b.to(tl.int64) * stride_b + (r0 + r_offs[:, None]).to(tl.int64) * stride_r + c_offs[None, :].to(tl.int64)
        x = tl.load(x_ptr + ptrs, mask=mask, other=0.0).to(tl.float32)

        av = tl.abs(x)
        max_abs = tl.max(av, axis=0)
        e_raw = ((max_abs.to(tl.uint32, bitcast=True) >> 23) & 0xFF).to(tl.int32)
        e_clamped = tl.minimum(e_raw, 254)
        e = tl.where(e_clamped < 7, 0, e_clamped)
        safe_e = tl.where(e == 0, 127, e)

        inv_step = ((260 - safe_e).to(tl.uint32) << 23).to(tl.float32, bitcast=True)
        step = ((safe_e - 6).to(tl.uint32) << 23).to(tl.float32, bitcast=True)

        # Exact IEEE round-to-nearest-even (matching std::lrint) via 2^23 magic bias
        scaled = av * inv_step[None, :]
        q_u32 = (scaled + 8388608.0).to(tl.uint32, bitcast=True) - 0x4B000000
        q = tl.minimum(q_u32.to(tl.int32), 127)

        is_neg = (x.to(tl.uint32, bitcast=True) >> 31) != 0
        mag = q.to(tl.float32) * step[None, :]
        out = tl.where((e[None, :] == 0) | (q == 0), 0.0, tl.where(is_neg, -mag, mag))
        tl.store(y_ptr + ptrs, out, mask=mask)

    @triton.jit
    def _triton_bfp4_kernel(
        x_ptr,
        y_ptr,
        stride_b: tl.int64,
        stride_r: tl.int64,
        rows,
        cols,
        n_strips,
        GSQ_OPT: tl.constexpr,
        BLOCK_C: tl.constexpr,
    ):
        bs = tl.program_id(0)
        pid_c = tl.program_id(1)
        b = bs // n_strips
        s = bs - b * n_strips
        r0 = s * 16
        c_offs = pid_c * BLOCK_C + tl.arange(0, BLOCK_C)
        c_mask = c_offs < cols
        r_offs = tl.arange(0, 16)
        r_mask = (r0 + r_offs) < rows
        mask = r_mask[:, None] & c_mask[None, :]

        ptrs = b.to(tl.int64) * stride_b + (r0 + r_offs[:, None]).to(tl.int64) * stride_r + c_offs[None, :].to(tl.int64)
        x = tl.load(x_ptr + ptrs, mask=mask, other=0.0).to(tl.float32)

        av = tl.abs(x)
        max_abs = tl.max(av, axis=0)
        e_raw = ((max_abs.to(tl.uint32, bitcast=True) >> 23) & 0xFF).to(tl.int32)
        e_clamped = tl.minimum(e_raw, 254)
        e0 = tl.where(e_clamped < 7, 0, e_clamped)

        if GSQ_OPT:
            norm_e0 = tl.minimum(tl.where(e0 == 0, 127, e0), 253)
            inv_s0 = ((254 - norm_e0).to(tl.uint32) << 23).to(tl.float32, bitcast=True)
            av_n = av * inv_s0[None, :]
            best_e = tl.where(e0 == 0, 127, e0)
            best_err = tl.full([BLOCK_C], float("inf"), dtype=tl.float32)
            second_err = tl.full([BLOCK_C], float("inf"), dtype=tl.float32)
            for delta in tl.static_range(-1, 2):
                cand_e = e0 + delta
                valid_e = (e0 != 0) & (cand_e >= 7) & (cand_e <= 254)
                safe_e = tl.where(valid_e, cand_e, 127)
                rel = tl.where(valid_e, safe_e - norm_e0, 0)
                step_n = ((125 + rel).to(tl.uint32) << 23).to(tl.float32, bitcast=True)
                inv_step_n = ((129 - rel).to(tl.uint32) << 23).to(tl.float32, bitcast=True)
                m = tl.minimum(tl.floor(av_n * inv_step_n[None, :] + 0.5).to(tl.int32), 7)
                d_n = av_n - m.to(tl.float32) * step_n[None, :]
                err = tl.sum(d_n * d_n, axis=0)
                err = tl.where(valid_e, err, float("inf"))
                better = err < best_err
                second_err = tl.where(better, best_err, tl.minimum(second_err, err))
                best_err = tl.where(better, err, best_err)
                best_e = tl.where(better, safe_e, best_e)

            need_fp64 = (e0 != 0) & (second_err <= best_err * 1.0001)
            if tl.max(need_fp64.to(tl.int32), axis=0) != 0:
                best_e64 = tl.where(e0 == 0, 127, e0)
                best_err64 = tl.full([BLOCK_C], float("inf"), dtype=tl.float64)
                for delta in tl.static_range(-1, 2):
                    cand_e = e0 + delta
                    valid_e = (e0 != 0) & (cand_e >= 7) & (cand_e <= 254)
                    safe_e = tl.where(valid_e, cand_e, 127)
                    step = ((safe_e - 2).to(tl.uint32) << 23).to(tl.float32, bitcast=True)
                    inv_step = ((256 - safe_e).to(tl.uint32) << 23).to(tl.float32, bitcast=True)
                    m = tl.minimum(tl.floor(av * inv_step[None, :] + 0.5).to(tl.int32), 7)
                    d64 = (av - m.to(tl.float32) * step[None, :]).to(tl.float64)
                    err64 = tl.sum(d64 * d64, axis=0)
                    err64 = tl.where(valid_e, err64, float("inf"))
                    better64 = err64 < best_err64
                    best_err64 = tl.where(better64, err64, best_err64)
                    best_e64 = tl.where(better64, safe_e, best_e64)
                best_e = tl.where(need_fp64, best_e64, best_e)
        else:
            best_e = tl.where(e0 == 0, 127, e0)

        step = ((best_e - 2).to(tl.uint32) << 23).to(tl.float32, bitcast=True)
        inv_step = ((256 - best_e).to(tl.uint32) << 23).to(tl.float32, bitcast=True)
        m = tl.minimum(tl.floor(av * inv_step[None, :] + 0.5).to(tl.int32), 7)
        is_neg = (x.to(tl.uint32, bitcast=True) >> 31) != 0
        mag = m.to(tl.float32) * step[None, :]
        out = tl.where((e0[None, :] == 0) | (m == 0), 0.0, tl.where(is_neg, -mag, mag))
        tl.store(y_ptr + ptrs, out, mask=mask)

    @triton.jit
    def _triton_bfp2_kernel(
        x_ptr,
        y_ptr,
        stride_b: tl.int64,
        stride_r: tl.int64,
        rows,
        cols,
        n_strips,
        GSQ_OPT: tl.constexpr,
        BLOCK_C: tl.constexpr,
    ):
        bs = tl.program_id(0)
        pid_c = tl.program_id(1)
        b = bs // n_strips
        s = bs - b * n_strips
        r0 = s * 16
        c_offs = pid_c * BLOCK_C + tl.arange(0, BLOCK_C)
        c_mask = c_offs < cols
        r_offs = tl.arange(0, 16)
        r_mask = (r0 + r_offs) < rows
        mask = r_mask[:, None] & c_mask[None, :]

        ptrs = b.to(tl.int64) * stride_b + (r0 + r_offs[:, None]).to(tl.int64) * stride_r + c_offs[None, :].to(tl.int64)
        x = tl.load(x_ptr + ptrs, mask=mask, other=0.0).to(tl.float32)

        av = tl.abs(x)
        is_neg = (x.to(tl.uint32, bitcast=True) >> 31) != 0
        max_abs = tl.max(av, axis=0)
        e_raw = ((max_abs.to(tl.uint32, bitcast=True) >> 23) & 0xFF).to(tl.int32)
        e_clamped = tl.minimum(e_raw, 254)
        e0 = tl.where(e_clamped < 7, 0, e_clamped)

        if GSQ_OPT:
            norm_e0 = tl.minimum(tl.where(e0 == 0, 127, e0), 253)
            inv_s0 = ((254 - norm_e0).to(tl.uint32) << 23).to(tl.float32, bitcast=True)
            x_n = x * inv_s0[None, :]
            av_n = av * inv_s0[None, :]
            best_e = tl.where(e0 == 0, 127, e0)
            best_err = tl.full([BLOCK_C], float("inf"), dtype=tl.float32)
            second_err = tl.full([BLOCK_C], float("inf"), dtype=tl.float32)
            for delta in tl.static_range(-3, 2):
                cand_e = e0 + delta
                valid_e = (e0 != 0) & (cand_e >= 7) & (cand_e <= 254)
                safe_e = tl.where(valid_e, cand_e, 127)
                rel = tl.where(valid_e, safe_e - norm_e0, 0)
                level_n = ((127 + rel).to(tl.uint32) << 23).to(tl.float32, bitcast=True)
                thresh_n = 0.5 * level_n
                recon_n = tl.where(
                    av_n >= thresh_n[None, :],
                    tl.where(is_neg, -level_n[None, :], level_n[None, :]),
                    0.0,
                )
                d_n = x_n - recon_n
                err = tl.sum(d_n * d_n, axis=0)
                err = tl.where(valid_e, err, float("inf"))
                better = err < best_err
                second_err = tl.where(better, best_err, tl.minimum(second_err, err))
                best_err = tl.where(better, err, best_err)
                best_e = tl.where(better, safe_e, best_e)

            need_fp64 = (e0 != 0) & (second_err <= best_err * 1.0001)
            if tl.max(need_fp64.to(tl.int32), axis=0) != 0:
                x64 = x.to(tl.float64)
                best_e64 = tl.where(e0 == 0, 127, e0)
                best_err64 = tl.full([BLOCK_C], float("inf"), dtype=tl.float64)
                for delta in tl.static_range(-3, 2):
                    cand_e = e0 + delta
                    valid_e = (e0 != 0) & (cand_e >= 7) & (cand_e <= 254)
                    safe_e = tl.where(valid_e, cand_e, 127)
                    level = (safe_e.to(tl.uint32) << 23).to(tl.float32, bitcast=True)
                    thresh = 0.5 * level
                    recon = tl.where(
                        av >= thresh[None, :],
                        tl.where(is_neg, -level[None, :], level[None, :]),
                        0.0,
                    )
                    d64 = x64 - recon.to(tl.float64)
                    err64 = tl.sum(d64 * d64, axis=0)
                    err64 = tl.where(valid_e, err64, float("inf"))
                    better64 = err64 < best_err64
                    best_err64 = tl.where(better64, err64, best_err64)
                    best_e64 = tl.where(better64, safe_e, best_e64)
                best_e = tl.where(need_fp64, best_e64, best_e)
        else:
            best_e = tl.where(e0 == 0, 127, e0)

        level = (best_e.to(tl.uint32) << 23).to(tl.float32, bitcast=True)
        thresh = 0.5 * level
        out = tl.where(
            (e0[None, :] != 0) & (av >= thresh[None, :]),
            tl.where(is_neg, -level[None, :], level[None, :]),
            0.0,
        )
        tl.store(y_ptr + ptrs, out, mask=mask)

    @triton.jit
    def _triton_iq3_kernel(
        x_ptr,
        y_ptr,
        base_ptr,
        stride_b: tl.int64,
        stride_r: tl.int64,
        rows,
        cols,
        n_strips,
        BLOCK_C: tl.constexpr,
    ):
        bs = tl.program_id(0)
        pid_c = tl.program_id(1)
        b = bs // n_strips
        s = bs - b * n_strips
        r0 = s * 16
        c_offs = pid_c * BLOCK_C + tl.arange(0, BLOCK_C)
        c_mask = c_offs < cols
        r_offs = tl.arange(0, 16)
        r_mask = (r0 + r_offs) < rows
        mask = r_mask[:, None] & c_mask[None, :]

        ptrs = b.to(tl.int64) * stride_b + (r0 + r_offs[:, None]).to(tl.int64) * stride_r + c_offs[None, :].to(tl.int64)
        x = tl.load(x_ptr + ptrs, mask=mask, other=0.0).to(tl.float32)

        av = tl.abs(x)
        max_abs = tl.max(av, axis=0)
        e_raw = ((max_abs.to(tl.uint32, bitcast=True) >> 23) & 0xFF).to(tl.int32)
        e_clamped = tl.minimum(e_raw, 254)
        e0 = tl.where(e_clamped < 7, 0, e_clamped)

        norm_e0 = tl.minimum(tl.where(e0 == 0, 127, e0), 253)
        inv_s0 = ((254 - norm_e0).to(tl.uint32) << 23).to(tl.float32, bitcast=True)
        x_n = x * inv_s0[None, :]

        best_e = tl.where(e0 == 0, 127, e0)
        best_fs = tl.zeros([BLOCK_C], dtype=tl.int32)
        best_err = tl.full([BLOCK_C], float("inf"), dtype=tl.float32)
        second_err = tl.full([BLOCK_C], float("inf"), dtype=tl.float32)

        for delta in tl.static_range(-1, 1):
            cand_e = e0 + delta
            valid_e = (e0 != 0) & (cand_e >= 7) & (cand_e <= 254)
            safe_e = tl.where(valid_e, cand_e, 127)
            rel = tl.where(valid_e, safe_e - norm_e0, 0)
            p2_n = ((127 + rel).to(tl.uint32) << 23).to(tl.float32, bitcast=True)
            for fs in range(16):
                b0 = tl.load(base_ptr + fs * 8 + 0)
                bd = tl.abs(x_n - b0 * p2_n[None, :])
                for idx in tl.static_range(1, 8):
                    bi = tl.load(base_ptr + fs * 8 + idx)
                    d = tl.abs(x_n - bi * p2_n[None, :])
                    bd = tl.minimum(bd, d)
                err = tl.sum(bd * bd, axis=0)
                err = tl.where(valid_e, err, float("inf"))
                better = err < best_err
                second_err = tl.where(better, best_err, tl.minimum(second_err, err))
                best_err = tl.where(better, err, best_err)
                best_e = tl.where(better, safe_e, best_e)
                best_fs = tl.where(better, fs, best_fs)

        need_fp64 = (e0 != 0) & (second_err <= best_err * 1.00005)
        if tl.max(need_fp64.to(tl.int32), axis=0) != 0:
            best_e64 = tl.where(e0 == 0, 127, e0)
            best_fs64 = tl.zeros([BLOCK_C], dtype=tl.int32)
            best_err64 = tl.full([BLOCK_C], float("inf"), dtype=tl.float64)
            for delta in tl.static_range(-1, 1):
                cand_e = e0 + delta
                valid_e = (e0 != 0) & (cand_e >= 7) & (cand_e <= 254)
                safe_e = tl.where(valid_e, cand_e, 127)
                p2 = (safe_e.to(tl.uint32) << 23).to(tl.float32, bitcast=True)
                for fs in range(16):
                    b0 = tl.load(base_ptr + fs * 8 + 0)
                    bd = tl.abs(x - b0 * p2[None, :])
                    for idx in tl.static_range(1, 8):
                        bi = tl.load(base_ptr + fs * 8 + idx)
                        d = tl.abs(x - bi * p2[None, :])
                        bd = tl.minimum(bd, d)
                    bd64 = bd.to(tl.float64)
                    err64 = tl.sum(bd64 * bd64, axis=0)
                    err64 = tl.where(valid_e, err64, float("inf"))
                    better64 = err64 < best_err64
                    best_err64 = tl.where(better64, err64, best_err64)
                    best_e64 = tl.where(better64, safe_e, best_e64)
                    best_fs64 = tl.where(better64, fs, best_fs64)
            best_e = tl.where(need_fp64, best_e64, best_e)
            best_fs = tl.where(need_fp64, best_fs64, best_fs)

        best_p2 = (best_e.to(tl.uint32) << 23).to(tl.float32, bitcast=True)
        lv0 = tl.load(base_ptr + best_fs * 8 + 0)[None, :] * best_p2[None, :]
        bd = tl.abs(x - lv0)
        out = lv0
        for idx in tl.static_range(1, 8):
            lvi = tl.load(base_ptr + best_fs * 8 + idx)[None, :] * best_p2[None, :]
            d = tl.abs(x - lvi)
            better = d < bd
            bd = tl.where(better, d, bd)
            out = tl.where(better, lvi, out)

        out = tl.where(e0[None, :] == 0, 0.0, out)
        tl.store(y_ptr + ptrs, out, mask=mask)

    @triton.jit
    def _triton_tq1_75_kernel(
        x_ptr,
        y_ptr,
        stride_b: tl.int64,
        stride_r: tl.int64,
        rows,
        cols,
        n_strips,
        GSQ_OPT: tl.constexpr,
        BLOCK_G: tl.constexpr,
    ):
        bs = tl.program_id(0)
        pid_g = tl.program_id(1)
        b = bs // n_strips
        s = bs - b * n_strips
        r0 = s * 16
        c_offs = pid_g * (BLOCK_G * 4) + tl.arange(0, BLOCK_G * 4)
        c_mask = c_offs < cols
        r_offs = tl.arange(0, 16)
        r_mask = (r0 + r_offs) < rows
        mask2d = r_mask[:, None] & c_mask[None, :]

        ptrs2d = b.to(tl.int64) * stride_b + (r0 + r_offs[:, None]).to(tl.int64) * stride_r + c_offs[None, :].to(tl.int64)
        x2d = tl.load(x_ptr + ptrs2d, mask=mask2d, other=0.0).to(tl.float32)

        x = tl.reshape(x2d, (16, BLOCK_G, 4))
        av = tl.abs(x)
        max_abs = tl.max(tl.max(av, axis=0), axis=1)

        if GSQ_OPT:
            e0 = ((max_abs.to(tl.uint32, bitcast=True) >> 23) & 0xFF).to(tl.int32)
            norm_e0 = tl.minimum(tl.maximum(e0, 7), 253)
            inv_s0 = ((254 - norm_e0).to(tl.uint32) << 23).to(tl.float32, bitcast=True)
            x_n = x * inv_s0[None, :, None]
            av_n = av * inv_s0[None, :, None]
            best_e = tl.full([BLOCK_G], 1, dtype=tl.int32)
            best_err = tl.full([BLOCK_G], float("inf"), dtype=tl.float32)
            second_err = tl.full([BLOCK_G], float("inf"), dtype=tl.float32)
            for delta in tl.static_range(-2, 2):
                cand_e = e0 + delta
                valid_e = (max_abs > 0.0) & (cand_e >= 7) & (cand_e <= 254)
                safe_e = tl.where(valid_e, cand_e, 127)
                rel = tl.where(valid_e, safe_e - norm_e0, 0)
                sc_n = ((127 + rel).to(tl.uint32) << 23).to(tl.float32, bitcast=True)
                thr_n = 0.5 * sc_n
                q_n = tl.where(
                    av_n >= thr_n[None, :, None],
                    tl.where(x_n >= 0.0, sc_n[None, :, None], -sc_n[None, :, None]),
                    0.0,
                )
                d_n = x_n - q_n
                err = tl.sum(tl.sum(d_n * d_n, axis=0), axis=1)
                err = tl.where(valid_e, err, float("inf"))
                better = err < best_err
                second_err = tl.where(better, best_err, tl.minimum(second_err, err))
                best_err = tl.where(better, err, best_err)
                best_e = tl.where(better, safe_e, best_e)

            need_fp64 = (max_abs > 0.0) & (best_err < float("inf")) & (second_err <= best_err * 1.0002)
            if tl.max(need_fp64.to(tl.int32), axis=0) != 0:
                best_e64 = tl.full([BLOCK_G], 1, dtype=tl.int32)
                best_err64 = tl.full([BLOCK_G], float("inf"), dtype=tl.float64)
                for delta in tl.static_range(-2, 2):
                    cand_e = e0 + delta
                    valid_e = (max_abs > 0.0) & (cand_e >= 7) & (cand_e <= 254)
                    safe_e = tl.where(valid_e, cand_e, 127)
                    sc = (safe_e.to(tl.uint32) << 23).to(tl.float32, bitcast=True)
                    thr = 0.5 * sc
                    q = tl.where(
                        av >= thr[None, :, None],
                        tl.where(x >= 0.0, sc[None, :, None], -sc[None, :, None]),
                        0.0,
                    )
                    d64 = (x - q).to(tl.float64)
                    err64 = tl.sum(tl.sum(d64 * d64, axis=0), axis=1)
                    err64 = tl.where(valid_e, err64, float("inf"))
                    better64 = err64 < best_err64
                    best_err64 = tl.where(better64, err64, best_err64)
                    best_e64 = tl.where(better64, safe_e, best_e64)
                best_e = tl.where(need_fp64, best_e64, best_e)
        else:
            sum_abs = tl.sum(tl.sum(av, axis=0), axis=1)
            alpha = 1.4 * (sum_abs * (1.0 / 64.0))
            half_a = 0.5 * alpha
            m_ge = av >= half_a[None, :, None]
            sa = tl.sum(tl.sum(tl.where(m_ge, av, 0.0), axis=0), axis=1)
            cnt = tl.sum(tl.sum(m_ge.to(tl.int32), axis=0), axis=1)
            alpha = tl.where(cnt > 0, sa / tl.maximum(cnt, 1).to(tl.float32), alpha)
            u = tl.maximum(alpha, 1e-30).to(tl.uint32, bitcast=True)
            e = ((u >> 23) & 0xFF).to(tl.int32) + tl.where((u & 0x7FFFFF) >= 0x3504F3, 1, 0)
            best_e = tl.minimum(tl.maximum(e, 7), 254)

        scale = (best_e.to(tl.uint32) << 23).to(tl.float32, bitcast=True)
        thr = 0.5 * scale
        out3d = tl.where(
            max_abs[None, :, None] == 0.0,
            0.0,
            tl.where(
                x >= thr[None, :, None],
                scale[None, :, None],
                tl.where(x <= -thr[None, :, None], -scale[None, :, None], 0.0),
            ),
        )
        out2d = tl.reshape(out3d, (16, BLOCK_G * 4))
        tl.store(y_ptr + ptrs2d, out2d, mask=mask2d)


_IQ3_BASE_TENSOR_CACHE: Dict[Tuple[str, bytes], torch.Tensor] = {}


def _get_iq3_base_tensor(
    device: torch.device,
    iq3_centroids: Optional[Union[np.ndarray, torch.Tensor, Sequence[float]]],
) -> torch.Tensor:
    key_bytes = b"__default__" if iq3_centroids is None else _as_centroids_f32(iq3_centroids).tobytes()
    cache_key = (str(device), key_bytes)
    cached = _IQ3_BASE_TENSOR_CACHE.get(cache_key)
    if cached is not None:
        return cached
    bv_np = iq3_base_vals(iq3_centroids)
    bv_t = torch.from_numpy(bv_np).to(device=device, dtype=torch.float32).contiguous()
    if len(_IQ3_BASE_TENSOR_CACHE) > 64:
        _IQ3_BASE_TENSOR_CACHE.clear()
    _IQ3_BASE_TENSOR_CACHE[cache_key] = bv_t
    return bv_t


def _quant_dequant_triton(
    w: torch.Tensor,
    fmt_id: int,
    use_opt: bool,
    iq3_centroids: Optional[Union[np.ndarray, torch.Tensor, Sequence[float]]],
    out_dtype: torch.dtype,
) -> torch.Tensor:
    orig_shape = w.shape
    rows = int(orig_shape[-2])
    cols = int(orig_shape[-1])
    batch = int(w.numel() // (rows * cols))
    n_strips = (rows + 15) // 16

    if fmt_id == BH_FMT_BF16:
        return w.to(torch.bfloat16).to(out_dtype)

    x_in = w.contiguous() if w.dtype in (torch.float32, torch.bfloat16, torch.float16) else w.to(torch.float32).contiguous()
    x3 = x_in.view(batch, rows, cols)
    y_out = torch.empty_like(x3, dtype=out_dtype)
    stride_b = int(rows * cols)
    stride_r = int(cols)

    if fmt_id == BH_FMT_BFP8:
        block_c = 128
        grid = (batch * n_strips, triton.cdiv(cols, block_c))
        _triton_bfp8_kernel[grid](x3, y_out, stride_b, stride_r, rows, cols, n_strips, BLOCK_C=block_c, num_warps=4)
    elif fmt_id == BH_FMT_BFP4:
        block_c = 128
        grid = (batch * n_strips, triton.cdiv(cols, block_c))
        _triton_bfp4_kernel[grid](
            x3, y_out, stride_b, stride_r, rows, cols, n_strips, GSQ_OPT=use_opt, BLOCK_C=block_c, num_warps=4
        )
    elif fmt_id == BH_FMT_BFP2:
        block_c = 128
        grid = (batch * n_strips, triton.cdiv(cols, block_c))
        _triton_bfp2_kernel[grid](
            x3, y_out, stride_b, stride_r, rows, cols, n_strips, GSQ_OPT=use_opt, BLOCK_C=block_c, num_warps=4
        )
    elif fmt_id == BH_FMT_IQ3:
        bv_t = _get_iq3_base_tensor(w.device, iq3_centroids)
        block_c = 64
        grid = (batch * n_strips, triton.cdiv(cols, block_c))
        _triton_iq3_kernel[grid](
            x3, y_out, bv_t, stride_b, stride_r, rows, cols, n_strips, BLOCK_C=block_c, num_warps=4
        )
    elif fmt_id == BH_FMT_TQ1_75:
        block_g = 32
        n_groups = (cols + 3) // 4
        grid = (batch * n_strips, triton.cdiv(n_groups, block_g))
        _triton_tq1_75_kernel[grid](
            x3, y_out, stride_b, stride_r, rows, cols, n_strips, GSQ_OPT=use_opt, BLOCK_G=block_g, num_warps=4
        )
    else:
        raise ValueError(f"Unsupported format ID: {fmt_id}")

    return y_out.view(orig_shape)


# =============================================================================
# Vectorized Pure PyTorch Backend (CPU / CUDA fallback, 0.0 bit-diff vs C++)
# =============================================================================

def _ldexp_pow2_f32(biased_exp: torch.Tensor) -> torch.Tensor:
    return (biased_exp.to(torch.int32) << 23).view(torch.float32)


def _col_max_exp_torch(av: torch.Tensor) -> torch.Tensor:
    max_abs = av.max(dim=-1).values
    e_raw = (max_abs.view(torch.int32) >> 23) & 0xFF
    e_clamped = torch.clamp(e_raw, max=254)
    return torch.where(e_clamped < 7, torch.zeros_like(e_clamped), e_clamped)


def _quant_dequant_torch(
    w: torch.Tensor,
    fmt_id: int,
    use_opt: bool,
    iq3_centroids: Optional[Union[np.ndarray, torch.Tensor, Sequence[float]]],
    out_dtype: torch.dtype,
    chunk_cols: int = 262144,
) -> torch.Tensor:
    if fmt_id == BH_FMT_BF16:
        return w.to(torch.bfloat16).to(out_dtype)

    orig_shape = w.shape
    rows = int(orig_shape[-2])
    cols = int(orig_shape[-1])
    batch = int(w.numel() // (rows * cols))
    x = w.to(torch.float32).reshape(batch, rows, cols)

    pad_r = (16 - (rows % 16)) % 16
    pad_c = (4 - (cols % 4)) % 4 if fmt_id == BH_FMT_TQ1_75 else 0
    if pad_r or pad_c:
        x = torch.nn.functional.pad(x, (0, pad_c, 0, pad_r), value=0.0)
    r_pad, c_pad = x.shape[1], x.shape[2]
    n_strips = r_pad // 16

    if fmt_id == BH_FMT_TQ1_75:
        n_g = c_pad // 4
        xg = x.view(batch, n_strips, 16, n_g, 4).permute(0, 1, 3, 4, 2).reshape(-1, 64)
        out_g = torch.empty_like(xg)
        g_chunk = max(4096, chunk_cols // 4)
        for s0 in range(0, xg.shape[0], g_chunk):
            blk = xg[s0 : s0 + g_chunk]
            av = blk.abs()
            max_abs = av.max(dim=-1).values
            if use_opt:
                e0 = (max_abs.view(torch.int32) >> 23) & 0xFF
                best_e = torch.ones_like(e0)
                best_err = torch.full((blk.shape[0],), float("inf"), device=blk.device, dtype=torch.float64)
                for delta in (-2, -1, 0, 1):
                    cand_e = e0 + delta
                    valid = (max_abs > 0.0) & (cand_e >= 7) & (cand_e <= 254)
                    safe_e = torch.where(valid, cand_e, torch.full_like(cand_e, 127))
                    sc = _ldexp_pow2_f32(safe_e)
                    thr = 0.5 * sc
                    q = torch.where(av >= thr[:, None], torch.where(blk >= 0.0, sc[:, None], -sc[:, None]), 0.0)
                    d64 = (blk - q).to(torch.float64)
                    err = (d64 * d64).sum(dim=-1)
                    err = torch.where(valid, err, torch.full_like(err, float("inf")))
                    better = err < best_err
                    best_err = torch.where(better, err, best_err)
                    best_e = torch.where(better, safe_e, best_e)
            else:
                alpha = 1.4 * (av.sum(dim=-1) * (1.0 / 64.0))
                m_ge = av >= (0.5 * alpha)[:, None]
                cnt = m_ge.sum(dim=-1)
                sa = torch.where(m_ge, av, 0.0).sum(dim=-1)
                alpha = torch.where(cnt > 0, sa / torch.clamp(cnt, min=1).to(torch.float32), alpha)
                u = torch.clamp(alpha, min=1e-30).view(torch.int32)
                e = ((u >> 23) & 0xFF) + ((u & 0x7FFFFF) >= 0x3504F3).to(torch.int32)
                best_e = torch.clamp(e, 7, 254)
            scale = _ldexp_pow2_f32(best_e)
            thr = 0.5 * scale
            out_g[s0 : s0 + g_chunk] = torch.where(
                max_abs[:, None] == 0.0,
                0.0,
                torch.where(blk >= thr[:, None], scale[:, None], torch.where(blk <= -thr[:, None], -scale[:, None], 0.0)),
            )
        y = out_g.view(batch, n_strips, n_g, 4, 16).permute(0, 1, 4, 2, 3).reshape(batch, r_pad, c_pad)
        return y[:, :rows, :cols].to(out_dtype).reshape(orig_shape)

    xc = x.view(batch, n_strips, 16, c_pad).permute(0, 1, 3, 2).reshape(-1, 16)
    out_c = torch.empty_like(xc)
    bv_t = _get_iq3_base_tensor(w.device, iq3_centroids) if fmt_id == BH_FMT_IQ3 else None
    eff_chunk = max(16384, chunk_cols // 4) if fmt_id == BH_FMT_IQ3 else chunk_cols

    for s0 in range(0, xc.shape[0], eff_chunk):
        col = xc[s0 : s0 + eff_chunk]
        av = col.abs()
        is_neg = col.view(torch.int32) < 0
        e0 = _col_max_exp_torch(av)

        if fmt_id == BH_FMT_BFP8:
            safe_e = torch.where(e0 == 0, torch.full_like(e0, 127), e0)
            inv_step = _ldexp_pow2_f32(260 - safe_e)
            step = _ldexp_pow2_f32(safe_e - 6)
            q = torch.clamp(torch.round(av * inv_step[:, None]).to(torch.int32), 0, 127)
            mag = q.to(torch.float32) * step[:, None]
            res = torch.where((e0[:, None] == 0) | (q == 0), 0.0, torch.where(is_neg, -mag, mag))

        elif fmt_id == BH_FMT_BFP4:
            if use_opt:
                best_e = torch.where(e0 == 0, torch.full_like(e0, 127), e0)
                best_err = torch.full((col.shape[0],), float("inf"), device=col.device, dtype=torch.float64)
                for delta in (-1, 0, 1):
                    cand_e = e0 + delta
                    valid = (e0 != 0) & (cand_e >= 7) & (cand_e <= 254)
                    safe_e = torch.where(valid, cand_e, torch.full_like(cand_e, 127))
                    step = _ldexp_pow2_f32(safe_e - 2)
                    inv_step = _ldexp_pow2_f32(256 - safe_e)
                    m = torch.clamp(torch.floor(av * inv_step[:, None] + 0.5).to(torch.int32), 0, 7)
                    d64 = (av - m.to(torch.float32) * step[:, None]).to(torch.float64)
                    err = (d64 * d64).sum(dim=-1)
                    err = torch.where(valid, err, torch.full_like(err, float("inf")))
                    better = err < best_err
                    best_err = torch.where(better, err, best_err)
                    best_e = torch.where(better, safe_e, best_e)
            else:
                best_e = torch.where(e0 == 0, torch.full_like(e0, 127), e0)
            step = _ldexp_pow2_f32(best_e - 2)
            inv_step = _ldexp_pow2_f32(256 - best_e)
            m = torch.clamp(torch.floor(av * inv_step[:, None] + 0.5).to(torch.int32), 0, 7)
            mag = m.to(torch.float32) * step[:, None]
            res = torch.where((e0[:, None] == 0) | (m == 0), 0.0, torch.where(is_neg, -mag, mag))

        elif fmt_id == BH_FMT_BFP2:
            if use_opt:
                col64 = col.to(torch.float64)
                best_e = torch.where(e0 == 0, torch.full_like(e0, 127), e0)
                best_err = torch.full((col.shape[0],), float("inf"), device=col.device, dtype=torch.float64)
                for delta in (-3, -2, -1, 0, 1):
                    cand_e = e0 + delta
                    valid = (e0 != 0) & (cand_e >= 7) & (cand_e <= 254)
                    safe_e = torch.where(valid, cand_e, torch.full_like(cand_e, 127))
                    level = _ldexp_pow2_f32(safe_e)
                    thr = 0.5 * level
                    recon = torch.where(
                        av >= thr[:, None],
                        torch.where(is_neg, -level[:, None], level[:, None]),
                        0.0,
                    )
                    d64 = col64 - recon.to(torch.float64)
                    err = (d64 * d64).sum(dim=-1)
                    err = torch.where(valid, err, torch.full_like(err, float("inf")))
                    better = err < best_err
                    best_err = torch.where(better, err, best_err)
                    best_e = torch.where(better, safe_e, best_e)
            else:
                best_e = torch.where(e0 == 0, torch.full_like(e0, 127), e0)
            level = _ldexp_pow2_f32(best_e)
            thr = 0.5 * level
            res = torch.where(
                (e0[:, None] != 0) & (av >= thr[:, None]),
                torch.where(is_neg, -level[:, None], level[:, None]),
                0.0,
            )

        elif fmt_id == BH_FMT_IQ3:
            assert bv_t is not None
            best_e = torch.where(e0 == 0, torch.full_like(e0, 127), e0)
            best_fs = torch.zeros_like(e0)
            best_err = torch.full((col.shape[0],), float("inf"), device=col.device, dtype=torch.float64)
            for delta in (-1, 0):
                cand_e = e0 + delta
                valid = (e0 != 0) & (cand_e >= 7) & (cand_e <= 254)
                safe_e = torch.where(valid, cand_e, torch.full_like(cand_e, 127))
                p2 = _ldexp_pow2_f32(safe_e)
                for fs in range(16):
                    lv = bv_t[fs][None, None, :] * p2[:, None, None]
                    bd = (col[:, :, None] - lv).abs().min(dim=-1).values
                    bd64 = bd.to(torch.float64)
                    err = (bd64 * bd64).sum(dim=-1)
                    err = torch.where(valid, err, torch.full_like(err, float("inf")))
                    better = err < best_err
                    best_err = torch.where(better, err, best_err)
                    best_e = torch.where(better, safe_e, best_e)
                    best_fs = torch.where(better, torch.full_like(best_fs, fs), best_fs)
            best_p2 = _ldexp_pow2_f32(best_e)
            lv = bv_t[best_fs][:, None, :] * best_p2[:, None, None]
            dists = (col[:, :, None] - lv).abs()
            best_idx = dists.argmin(dim=-1)
            res = torch.gather(lv.expand(-1, 16, -1), 2, best_idx[:, :, None]).squeeze(-1)
            res = torch.where(e0[:, None] == 0, 0.0, res)
        else:
            raise ValueError(f"Unsupported format ID: {fmt_id}")

        out_c[s0 : s0 + eff_chunk] = res

    y = out_c.view(batch, n_strips, c_pad, 16).permute(0, 1, 3, 2).reshape(batch, r_pad, c_pad)
    return y[:, :rows, :cols].to(out_dtype).reshape(orig_shape)


# =============================================================================
# Public Unified Dispatch API
# =============================================================================

@torch.no_grad()
def quant_dequant_cuda(
    w: torch.Tensor,
    fmt: FormatSpec,
    gsq_opt: Optional[bool] = None,
    iq3_centroids: Optional[Union[np.ndarray, torch.Tensor, Sequence[float]]] = None,
    out_dtype: Optional[torch.dtype] = None,
    backend: str = "auto",
) -> torch.Tensor:
    """Bit-exact Blackhole quantize+dequantize on CUDA (Triton) or CPU (C++ OpenMP / PyTorch)."""
    if not isinstance(w, torch.Tensor):
        w = torch.as_tensor(w)
    if w.ndim < 2:
        raise ValueError(f"Expected >= 2D tensor [..., M, K], got shape {tuple(w.shape)}")

    fmt_id, use_opt = resolve_format(fmt, gsq_opt)
    target_dtype = out_dtype if out_dtype is not None else w.dtype

    if backend == "cpp":
        res = quant_dequant_cpp(w, fmt_id, gsq_opt=use_opt, iq3_centroids=iq3_centroids, out_dtype=target_dtype)
        assert isinstance(res, torch.Tensor)
        return res
    if backend == "triton" or (backend == "auto" and w.is_cuda and _HAS_TRITON):
        if not w.is_cuda:
            raise ValueError("backend='triton' requires a CUDA tensor")
        if not _HAS_TRITON:
            raise RuntimeError("Triton is not installed in this Python environment")
        return _quant_dequant_triton(w, fmt_id, use_opt, iq3_centroids, target_dtype)
    if backend == "torch":
        return _quant_dequant_torch(w, fmt_id, use_opt, iq3_centroids, target_dtype)
    if backend == "auto":
        if not w.is_cuda and has_libbh_gsq():
            res = quant_dequant_cpp(w, fmt_id, gsq_opt=use_opt, iq3_centroids=iq3_centroids, out_dtype=target_dtype)
            assert isinstance(res, torch.Tensor)
            return res
        return _quant_dequant_torch(w, fmt_id, use_opt, iq3_centroids, target_dtype)
    raise ValueError(f"Unknown backend: {backend!r} (expected 'auto', 'triton', 'torch', or 'cpp')")


@torch.no_grad()
def quant_dequant(
    w: Union[torch.Tensor, np.ndarray],
    fmt: FormatSpec,
    gsq_opt: Optional[bool] = None,
    iq3_centroids: Optional[Union[np.ndarray, torch.Tensor, Sequence[float]]] = None,
    out_dtype: Optional[torch.dtype] = None,
    backend: str = "auto",
) -> Union[torch.Tensor, np.ndarray]:
    """Unified bit-exact dispatch: C++ OpenMP on CPU/numpy, fused Triton on CUDA, PyTorch fallback."""
    if isinstance(w, np.ndarray):
        if backend == "cpp" or (backend == "auto" and has_libbh_gsq()):
            return quant_dequant_cpp(w, fmt, gsq_opt=gsq_opt, iq3_centroids=iq3_centroids)
        t = torch.from_numpy(w)
        return quant_dequant_cuda(t, fmt, gsq_opt=gsq_opt, iq3_centroids=iq3_centroids, backend="torch" if backend == "auto" else backend).numpy()
    if backend == "auto" and not w.is_cuda and has_libbh_gsq():
        return quant_dequant_cpp(w, fmt, gsq_opt=gsq_opt, iq3_centroids=iq3_centroids, out_dtype=out_dtype)
    return quant_dequant_cuda(
        w, fmt, gsq_opt=gsq_opt, iq3_centroids=iq3_centroids, out_dtype=out_dtype, backend=backend
    )


__all__ = [
    "BH_FMT_BF16",
    "BH_FMT_BFP8",
    "BH_FMT_BFP4",
    "BH_FMT_BFP2",
    "BH_FMT_IQ3",
    "BH_FMT_TQ1_75",
    "ALL_6_FORMATS",
    "resolve_format",
    "find_libbh_gsq_path",
    "build_libbh_gsq",
    "has_libbh_gsq",
    "load_libbh_gsq",
    "bh_strip_bytes",
    "bh_strip_dram_stride",
    "bh_fmt_bpw",
    "bh_fmt_name",
    "default_iq3_codebook",
    "iq3_base_vals",
    "fit_iq3_codebook",
    "check_tile32_alignment",
    "quant_dequant_cpp",
    "quant_dequant_cuda",
    "quant_dequant",
]
