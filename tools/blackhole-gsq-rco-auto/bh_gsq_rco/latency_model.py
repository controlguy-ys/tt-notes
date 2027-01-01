#!/usr/bin/env python3
# SPDX-License-Identifier: Apache-2.0
"""Silicon-Grounded 4x Tenstorrent Blackhole P300c Latency & Memory Cost Model.

Calibrated directly to real Chip-0 Blackhole P300c microbench measurements (`1350 MHz` AICLK,
`120` Tensix tiles/chip, `435 GB/s/chip` sustained GDDR6, `1,740 GB/s` 4-chip aggregate):
  - `BF16` / `BFP8` / `BFP4_round` / `BFP4_gsq` / `BFP2_gsq`: 0-cycle HW `UNPACR`
    (Note: `BFP4_gsq` and `BFP4_round` are wire-identical -> `0.000 us` runtime delta).
  - `TQ1_75` (`1.75 bpw`): 5-core RISC-V base-3 TCM LUT -> `BFP2_b` staging (~108 cyc/tile).
  - `BH-IQ3` (`3.75 bpw`): 1-core BRISC paired-LUT -> `BFP8_b` staging (~990 cyc/tile,
    `13.3x-16.0x` slower than `BFP4_gsq` on live silicon; optional projected 5-core profile).

Provides both:
  1. Per-matrix & per-group hardware latency estimation for ANY unseen `transformers` model.
  2. Direct solver cost tables (`bpw`, `hw_native`, `unpack_mult`, `lat_per_w`) for `mckp_solver.py`.
"""
from __future__ import annotations

import json
import math
from dataclasses import dataclass
from pathlib import Path
from typing import Any, Dict, Mapping, Optional, Sequence, Tuple, Union

from .quant_sim import (
    BH_FMT_BF16,
    BH_FMT_BFP2,
    BH_FMT_BFP4,
    BH_FMT_BFP8,
    BH_FMT_IQ3,
    BH_FMT_TQ1_75,
    TILE_BYTES_BY_FMT_ID,
    resolve_format,
)

# =============================================================================
# Verified QuietBox 2 (4x Blackhole P300c) Silicon Constants & Anchors
# =============================================================================

@dataclass(frozen=True)
class BlackholeHardwareSpec:
    name: str = "QuietBox 2 (4x Tenstorrent Blackhole P300c, TP=4)"
    chips: int = 4
    tensix_tiles_per_chip: int = 120
    aiclk_mhz: float = 1350.0
    gddr6_channels_per_chip: int = 8
    gddr6_sustained_gbs_per_chip: float = 435.0
    gddr6_raw_gib_total: float = 130.56
    gddr6_usable_gib_total: float = 115.0
    eth_allreduce_b1_us: float = 9.4
    eth_allreduce_b8_us: float = 14.3
    dispatch_floor_b1_us: float = 7.2
    dispatch_floor_b8_us: float = 15.0


DEFAULT_QB2_SPEC = BlackholeHardwareSpec()

# Live Chip-0 silicon microbench anchors (`phase_c_format_microbench.json`, AICLK 1350 MHz)
# Format: shape_name -> (rows, cols, {fmt: (b1_us, b8_us)})
CHIP0_SILICON_MICROBENCH_ANCHORS: Dict[str, Tuple[int, int, Dict[str, Tuple[float, float]]]] = {
    "moe_gate_up_256x2048": (
        256,
        2048,
        {
            "BFP8": (8.809, 16.574),
            "BFP4_gsq": (7.897, 15.943),
            "BFP4_round": (7.897, 15.943),
            "BH-IQ3": (105.299, 113.105),
            "BFP2_gsq": (7.766, 15.582),
            "TQ1_75": (15.642, 23.589),
        },
    ),
    "moe_down_2048x128": (
        2048,
        128,
        {
            "BFP8": (8.407, 21.805),
            "BFP4_gsq": (8.037, 21.445),
            "BFP4_round": (8.037, 21.445),
            "BH-IQ3": (20.463, 33.780),
            "BFP2_gsq": (7.866, 21.515),
            "TQ1_75": (9.891, 23.369),
        },
    ),
    "dense_2048x2048": (
        2048,
        2048,
        {
            "BFP8": (19.060, 35.794),
            "BFP4_gsq": (13.588, 31.235),
            "BFP4_round": (13.588, 31.235),
            "BH-IQ3": (207.682, 225.469),
            "BFP2_gsq": (11.694, 29.833),
            "TQ1_75": (27.287, 44.964),
        },
    ),
    "attn_in_8192x2048": (
        8192,
        2048,
        {
            "BFP8": (49.924, 95.699),
            "BFP4_gsq": (31.896, 77.952),
            "BFP4_round": (31.896, 77.952),
            "BH-IQ3": (510.100, 555.906),
            "BFP2_gsq": (24.010, 70.248),
            "TQ1_75": (59.014, 105.151),
        },
    ),
}

# Hardware-calibrated per-format kernel physics parameters
FORMAT_HW_PHYSICS: Dict[str, Dict[str, Any]] = {
    "BF16": {
        "fmt_id": BH_FMT_BF16,
        "bpw": 16.00,
        "tile_bytes": 512,
        "hw_native": True,
        "gsq_opt": False,
        "fpu_phases": 2,
        "fpu_cyc_per_tile_b1": 24.0,
        "fpu_cyc_per_tile_b8": 56.0,
        "sw_cyc_per_tile_1core": 0.0,
        "sw_cyc_per_tile_5core": 0.0,
        "note": "0-cycle HW UNPACR, 2-phase HiFi2 FPU, lossless BF16",
    },
    "BFP8": {
        "fmt_id": BH_FMT_BFP8,
        "bpw": 8.50,
        "tile_bytes": 272,
        "hw_native": True,
        "gsq_opt": False,
        "fpu_phases": 2,
        "fpu_cyc_per_tile_b1": 24.0,
        "fpu_cyc_per_tile_b8": 56.0,
        "sw_cyc_per_tile_1core": 0.0,
        "sw_cyc_per_tile_5core": 0.0,
        "note": "0-cycle HW UNPACR, 2-phase HiFi2 FPU, GDDR6-bound",
    },
    "BFP4_round": {
        "fmt_id": BH_FMT_BFP4,
        "bpw": 4.50,
        "tile_bytes": 144,
        "hw_native": True,
        "gsq_opt": False,
        "fpu_phases": 1,
        "fpu_cyc_per_tile_b1": 14.0,
        "fpu_cyc_per_tile_b8": 32.0,
        "sw_cyc_per_tile_1core": 0.0,
        "sw_cyc_per_tile_5core": 0.0,
        "note": "0-cycle HW UNPACR, 1-phase FPU, naive max-exp",
    },
    "BFP4_gsq": {
        "fmt_id": BH_FMT_BFP4,
        "bpw": 4.50,
        "tile_bytes": 144,
        "hw_native": True,
        "gsq_opt": True,
        "fpu_phases": 1,
        "fpu_cyc_per_tile_b1": 14.0,
        "fpu_cyc_per_tile_b8": 32.0,
        "sw_cyc_per_tile_1core": 0.0,
        "sw_cyc_per_tile_5core": 0.0,
        "note": "0-cycle HW UNPACR, 1-phase FPU, GSQ-opt (0.000 us delta vs BFP4_round)",
    },
    "BH-IQ3": {
        "fmt_id": BH_FMT_IQ3,
        "bpw": 3.75,
        "tile_bytes": 120,
        "hw_native": False,
        "gsq_opt": True,
        "fpu_phases": 2,
        "fpu_cyc_per_tile_b1": 24.0,
        "fpu_cyc_per_tile_b8": 56.0,
        "sw_cyc_per_tile_1core": 1030.0,  # Anchored to Chip-0 microbench (105..510 us across 128..640 tiles/core)
        "sw_cyc_per_tile_5core": 320.0,   # Projected 5-core parallel LUT unpacker
        "note": "SW paired-LUT -> BFP8 staging + 2-phase FPU (1-core BRISC default)",
    },
    "BFP2_gsq": {
        "fmt_id": BH_FMT_BFP2,
        "bpw": 2.50,
        "tile_bytes": 80,
        "hw_native": True,
        "gsq_opt": True,
        "fpu_phases": 1,
        "fpu_cyc_per_tile_b1": 14.0,
        "fpu_cyc_per_tile_b8": 32.0,
        "sw_cyc_per_tile_1core": 0.0,
        "sw_cyc_per_tile_5core": 0.0,
        "note": "0-cycle HW UNPACR, 1-phase FPU, fastest native format",
    },
    "TQ1_75": {
        "fmt_id": BH_FMT_TQ1_75,
        "bpw": 1.75,
        "tile_bytes": 56,
        "hw_native": False,
        "gsq_opt": True,
        "fpu_phases": 1,
        "fpu_cyc_per_tile_b1": 14.0,
        "fpu_cyc_per_tile_b8": 32.0,
        "sw_cyc_per_tile_1core": 106.0,   # Live 5-core TCM LUT unpacker (~129 GB/s/chip ceiling)
        "sw_cyc_per_tile_5core": 106.0,
        "note": "SW 5-core base-3 TCM LUT -> BFP2 staging (~129 GB/s/chip cap)",
    },
}


def _canonical_fmt_key(fmt: str) -> str:
    if fmt in FORMAT_HW_PHYSICS:
        return fmt
    fmt_id, gsq_opt = resolve_format(fmt)
    if fmt_id == BH_FMT_BF16:
        return "BF16"
    if fmt_id == BH_FMT_BFP8:
        return "BFP8"
    if fmt_id == BH_FMT_BFP4:
        return "BFP4_gsq" if gsq_opt else "BFP4_round"
    if fmt_id == BH_FMT_IQ3:
        return "BH-IQ3"
    if fmt_id == BH_FMT_BFP2:
        return "BFP2_gsq"
    if fmt_id == BH_FMT_TQ1_75:
        return "TQ1_75"
    raise ValueError(f"Unsupported format: {fmt!r}")


def bh_format_cost_table(
    profile: str = "current_fw_1core_iq3_5core_tq1",
    latency_model_path: Optional[Union[str, Path]] = None,
) -> Dict[str, Dict[str, Any]]:
    """Return silicon-grounded format cost table (`bpw`, `hw_native`, `unpack_mult`, `lat_per_w`).

    Profiles:
      - `"current_fw_1core_iq3_5core_tq1"` (default): real shipped Blackhole firmware
        (0-cycle HW `BFP8/BFP4/BFP2`, 5-core `TQ1_75` `6.07x`, 1-core `BH-IQ3` `17.69x`).
      - `"projected_5core_iq3_5core_tq1"`: projected 5-core parallel `BH-IQ3` (`5.64x`).
    """
    iq3_mult = 5.639 if "5core_iq3" in profile else 17.687
    default_mults = {
        "BF16": 1.000,
        "BFP8": 1.000,
        "BFP4_round": 1.000,
        "BFP4_gsq": 1.000,
        "BH-IQ3": iq3_mult,
        "BFP2_gsq": 1.000,
        "TQ1_75": 6.066,
    }

    model_json: Optional[Dict[str, Any]] = None
    if latency_model_path is not None:
        p = Path(latency_model_path)
        if p.is_file():
            raw = json.loads(p.read_text(encoding="utf-8"))
            model_json = raw.get("solver_format_table", {}).get(profile)

    table: Dict[str, Dict[str, Any]] = {}
    for name, phys in FORMAT_HW_PHYSICS.items():
        bpw = float(phys["bpw"])
        unpack_mult = default_mults[name]
        if model_json and name in model_json:
            unpack_mult = float(model_json[name].get("unpack_mult", unpack_mult))
            lat_per_w = float(model_json[name].get("lat_per_w", bpw * unpack_mult))
        else:
            lat_per_w = bpw * unpack_mult
        table[name] = {
            "fmt_id": int(phys["fmt_id"]),
            "gsq_opt": bool(phys["gsq_opt"]),
            "tile_bytes": int(phys["tile_bytes"]),
            "bpw": bpw,
            "hw_native": 1.0 if phys["hw_native"] else 0.0,
            "hw_unpacr": bool(phys["hw_native"]),
            "fpu_phases": int(phys["fpu_phases"]),
            "unpack_mult": unpack_mult,
            "lat_per_w": lat_per_w,
            "rel_latency_cost": lat_per_w / 4.50,
            "note": str(phys["note"]),
        }
    return table


def estimate_matvec_us(
    rows: int,
    cols: int,
    fmt: str,
    batch: int = 1,
    tp: int = 1,
    profile: str = "current_fw_1core_iq3_5core_tq1",
    hw: BlackholeHardwareSpec = DEFAULT_QB2_SPEC,
) -> float:
    """Estimate single-matrix MatVec/MatMul wall latency in microseconds on Blackhole P300c.

    For `tp=1`, directly models a single Chip-0 120-tile Blackhole P300c execution matching
    `CHIP0_SILICON_MICROBENCH_ANCHORS`. For `tp=4`, partitions rows across `tp` chips
    (row-parallel sharding) and computes per-chip execution latency.
    """
    key = _canonical_fmt_key(fmt)
    phys = FORMAT_HW_PHYSICS[key]
    local_rows = max(16, int(math.ceil(rows / max(1, tp))))
    local_cols = max(16, int(cols))

    n_strips = (local_rows + 15) // 16
    k_tiles = (local_cols + 15) // 16
    strips_per_tile = max(1, (n_strips + hw.tensix_tiles_per_chip - 1) // hw.tensix_tiles_per_chip)
    tiles_per_core = strips_per_tile * k_tiles

    tile_bytes = int(phys["tile_bytes"])
    strip_bytes = k_tiles * tile_bytes
    strip_stride = (strip_bytes + 63) & ~63
    total_bytes = n_strips * strip_stride

    # Effective GDDR6 bandwidth scales smoothly with active Tensix occupancy
    occ = min(1.0, n_strips / float(hw.tensix_tiles_per_chip))
    eff_gbs = hw.gddr6_sustained_gbs_per_chip * (0.35 + 0.65 * occ)
    t_dram_us = total_bytes / (eff_gbs * 1e3)  # bytes / (GB/s * 1000) = us

    # Tensix FPU + optional SW unpack cycles on bottleneck tile at AICLK
    fpu_cyc = float(phys["fpu_cyc_per_tile_b8"] if batch > 1 else phys["fpu_cyc_per_tile_b1"])
    sw_cyc = float(phys["sw_cyc_per_tile_5core"] if "5core_iq3" in profile else phys["sw_cyc_per_tile_1core"])
    t_compute_us = (tiles_per_core * (fpu_cyc + sw_cyc)) / hw.aiclk_mhz

    # Launch / NoC broadcast & gather floor
    floor_us = hw.dispatch_floor_b8_us if batch > 1 else hw.dispatch_floor_b1_us
    if batch > 1:
        # Output gather scales modestly with output rows for batched B=8
        floor_us += (local_rows / 2048.0) * 5.0
    return float(floor_us + max(t_dram_us, t_compute_us))


def estimate_group_latency_us(
    shapes: Sequence[Tuple[int, ...]],
    fmt: str,
    active_frac: float = 1.0,
    batch: int = 1,
    tp: int = 4,
    profile: str = "current_fw_1core_iq3_5core_tq1",
    hw: BlackholeHardwareSpec = DEFAULT_QB2_SPEC,
) -> float:
    """Estimate decode latency (us) for a quantizable group (1+ linear or 3D MoE tensors)."""
    total_us = 0.0
    for shp in shapes:
        if len(shp) == 3:
            num_e, rows, cols = int(shp[0]), int(shp[1]), int(shp[2])
            if batch == 1:
                active_e = max(1.0, num_e * active_frac)
            else:
                # Expected unique experts hit across a batch of B correlated tokens
                p_hit = 1.0 - (1.0 - min(1.0, active_frac)) ** (0.75 * batch)
                active_e = max(1.0, num_e * p_hit)
            # In fused MoE wave dispatch, per-expert launch floor is amortized across experts
            per_e_full = estimate_matvec_us(rows, cols, fmt, batch=batch, tp=tp, profile=profile, hw=hw)
            floor_us = hw.dispatch_floor_b8_us if batch > 1 else hw.dispatch_floor_b1_us
            amortized_e = max(1.0, per_e_full - 0.65 * floor_us)
            total_us += 0.65 * floor_us + active_e * amortized_e
        elif len(shp) >= 2:
            rows, cols = int(shp[-2]), int(shp[-1])
            total_us += estimate_matvec_us(rows, cols, fmt, batch=batch, tp=tp, profile=profile, hw=hw)
    return float(total_us)


def build_model_format_table(
    groups: Sequence[Any],
    tp: int = 4,
    profile: str = "current_fw_1core_iq3_5core_tq1",
    hw: BlackholeHardwareSpec = DEFAULT_QB2_SPEC,
) -> Dict[str, Dict[str, Any]]:
    """Build a model-specific solver format table anchored to BFP8=8.50 on the model's active decode."""
    base = bh_format_cost_table(profile=profile)
    # Check if groups carry tensor shapes; if so, anchor lat_per_w to active decode latency!
    has_shapes = any(getattr(g, "shapes", None) for g in groups)
    if not has_shapes:
        return base

    ref_bfp8 = 0.0
    fmt_totals: Dict[str, float] = {f: 0.0 for f in FORMAT_HW_PHYSICS}
    for g in groups:
        shps = getattr(g, "shapes", None)
        if not shps:
            continue
        af = float(getattr(g, "active_frac", 1.0))
        for f in FORMAT_HW_PHYSICS:
            fmt_totals[f] += estimate_group_latency_us(shps, f, active_frac=af, batch=1, tp=tp, profile=profile, hw=hw)
    ref_bfp8 = max(1e-6, fmt_totals["BFP8"])

    for f, entry in base.items():
        lat_per_w = 8.50 * (fmt_totals[f] / ref_bfp8)
        entry["lat_per_w"] = round(lat_per_w, 4)
        entry["unpack_mult"] = round(lat_per_w / max(1e-6, float(entry["bpw"])), 4)
        entry["rel_latency_cost"] = round(lat_per_w / max(1e-6, 8.50 * (fmt_totals["BFP4_gsq"] / ref_bfp8)), 4)
    return base


def estimate_allocation_latency(
    groups: Sequence[Any],
    allocation: Mapping[str, str],
    n_layers: Optional[int] = None,
    tp: int = 4,
    profile: str = "current_fw_1core_iq3_5core_tq1",
    hw: BlackholeHardwareSpec = DEFAULT_QB2_SPEC,
) -> Dict[str, Any]:
    """Estimate end-to-end 4x Blackhole P300c decode speed & GDDR6 footprint for an allocation."""
    total_params = 0
    total_bits = 0.0
    hw_native_params = 0
    weight_us_b1 = 0.0
    weight_us_b8 = 0.0
    inferred_layers = 0

    for g in groups:
        name = g.name
        fmt = allocation[name]
        key = _canonical_fmt_key(fmt)
        phys = FORMAT_HW_PHYSICS[key]
        n_p = int(g.n_params)
        af = float(getattr(g, "active_frac", 1.0))
        layer = int(getattr(g, "layer", -1))
        if layer >= 0:
            inferred_layers = max(inferred_layers, layer + 1)
        total_params += n_p
        total_bits += n_p * float(phys["bpw"])
        if phys["hw_native"]:
            hw_native_params += n_p

        shps = getattr(g, "shapes", None)
        if shps:
            weight_us_b1 += estimate_group_latency_us(shps, fmt, active_frac=af, batch=1, tp=tp, profile=profile, hw=hw)
            weight_us_b8 += estimate_group_latency_us(shps, fmt, active_frac=af, batch=8, tp=tp, profile=profile, hw=hw)
        else:
            # Fallback byte-bandwidth approximation when exact tensor shapes are unavailable
            table = bh_format_cost_table(profile=profile)
            eff_bytes = n_p * af * float(table[key]["lat_per_w"]) / 8.0
            agg_gbs = hw.gddr6_sustained_gbs_per_chip * max(1, tp)
            weight_us_b1 += eff_bytes / (agg_gbs * 1e3)
            weight_us_b8 += (eff_bytes * 4.5) / (agg_gbs * 1e3)

    layers = int(n_layers) if n_layers is not None else max(1, inferred_layers)
    # Fixed Zero-PCIe decode overhead: 2x ETH ring All-Reduce + RMSNorm + RoPE + KV attention per layer
    fixed_b1_us = layers * (2.0 * hw.eth_allreduce_b1_us + 28.0) + 120.0
    fixed_b8_us = layers * (2.0 * hw.eth_allreduce_b8_us + 48.0) + 220.0

    tot_b1_us = weight_us_b1 + fixed_b1_us
    tot_b8_us = weight_us_b8 + fixed_b8_us
    total_gib = total_bits / (8.0 * (1024.0 ** 3))
    per_chip_gib = total_gib / max(1, tp)

    return {
        "tp": int(tp),
        "profile": profile,
        "avg_bpw": total_bits / max(1, total_params),
        "total_gib": total_gib,
        "per_chip_gib": per_chip_gib,
        "gddr6_fits_qb2": total_gib <= hw.gddr6_usable_gib_total,
        "hw_native_param_frac": hw_native_params / max(1, total_params),
        "weight_us_b1": round(weight_us_b1, 2),
        "fixed_overhead_us_b1": round(fixed_b1_us, 2),
        "pred_b1_ms": round(tot_b1_us / 1000.0, 3),
        "pred_b1_tps": round(1e6 / max(1.0, tot_b1_us), 2),
        "pred_b8_step_ms": round(tot_b8_us / 1000.0, 3),
        "pred_b8_agg_tps": round((8.0 * 1e6) / max(1.0, tot_b8_us), 2),
    }


__all__ = [
    "BlackholeHardwareSpec",
    "DEFAULT_QB2_SPEC",
    "CHIP0_SILICON_MICROBENCH_ANCHORS",
    "FORMAT_HW_PHYSICS",
    "bh_format_cost_table",
    "estimate_matvec_us",
    "estimate_group_latency_us",
    "build_model_format_table",
    "estimate_allocation_latency",
]
