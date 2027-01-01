#!/usr/bin/env python3
# SPDX-License-Identifier: Apache-2.0
"""End-to-End Automated Self-Test Suite for `blackhole-gsq-rco-auto`.

Verifies:
  1. C++ `csrc/libbh_gsq_quant.so` clean OpenMP compilation (`-Werror`) & C ABI integrity.
  2. Exact `0.0` bit-diff parity across all 6 Blackhole formats (`BFP8`, `BFP4_round`,
     `BFP4_gsq`, `BH-IQ3`, `BFP2_gsq`, `TQ1_75`) + `BF16` & `BFP2_round` between OpenMP C++,
     PyTorch, and (when CUDA + Triton are available) fused Triton kernels.
  3. `check_tile32_alignment()` & hardware-grounded 4x Blackhole P300c `latency_model.py`.
  4. MCKP solver verification on REAL `Qwen4-35B-A3B` (203 groups) and `MiniCPM5-15B-A2.5B`
     (111 groups) Pass 2 sensitivity receipts + audit of all bundled `allocations/` JSON maps.
  5. CLI `--help`, tiny Hugging Face `LlamaForCausalLM` end-to-end subprocess Pass 0->1->2->3
     on CPU (`0%` NVIDIA required!), and tiny MoE auto-discovery + `--lock-non-moe-bfp8` test.
"""
from __future__ import annotations

import json
import math
import subprocess
import sys
import tempfile
from pathlib import Path
from typing import Dict, List, Tuple

import numpy as np
import torch
import torch.nn as nn

PKG_ROOT = Path(__file__).resolve().parent.parent
TT_NOTES_ROOT = PKG_ROOT.parent.parent
if str(PKG_ROOT) not in sys.path:
    sys.path.insert(0, str(PKG_ROOT))

import bh_gsq_rco as bh
from bh_gsq_rco.auto_scanner import discover_quantizable_groups, run_auto_scan


def _sqnr_db(ref: torch.Tensor, q: torch.Tensor) -> float:
    a = ref.detach().to(device="cpu", dtype=torch.float64).ravel()
    b = q.detach().to(device="cpu", dtype=torch.float64).ravel()
    sig = float((a * a).sum().item())
    err = float(((a - b) ** 2).sum().item())
    return 10.0 * math.log10(sig / err) if (sig > 0.0 and err > 0.0) else 99.0


def _make_edge_case_tensor() -> torch.Tensor:
    torch.manual_seed(42)
    w = torch.randn(48, 64, dtype=torch.float32) * 0.05
    w[0:16, 0] = 0.0
    w[0:16, 1] = -0.0
    w[0:16, 2] = 1e-40
    w[0:16, 3] = math.ldexp(1.5, 4 - 127)
    w[0:16, 4] = math.ldexp(1.25, 7 - 127)
    w[0:16, 5] = math.ldexp(1.75, 254 - 127)
    vals_half = torch.tensor(
        [0.5, 1.5, 2.5, 3.5, 4.5, 5.5, 6.5, 7.5, -0.5, -1.5, -2.5, -3.5, -4.5, -5.5, -6.5, -7.5],
        dtype=torch.float32,
    )
    w[0:16, 6] = vals_half * 0.25
    w[0:16, 7] = vals_half * 0.125
    w[0:16, 8] *= 0.01
    w[3, 8] = 5.0
    w[0:16, 9] = torch.linspace(-1.0, 1.0, 16)
    w[0:16, 12:16] = 0.0
    w[5, 13] = math.ldexp(1.5, 3 - 127)
    w[0:16, 16:20] = 0.0
    w[0:16, 20:24] = -0.0
    g = torch.randn(32, 64, dtype=torch.float32)
    chi = torch.randn(32, 64, dtype=torch.float32).pow(2) + torch.randn(32, 64, dtype=torch.float32).pow(2) + 0.1
    w[16:48, :] = (g / torch.sqrt(chi)) * 0.02
    return w


# =============================================================================
# Test 1: C++ OpenMP Library Compilation & C ABI Integrity
# =============================================================================

def test_01_cpp_build_and_abi() -> None:
    print("\n=== [Test 1] C++ libbh_gsq_quant.so Clean Build (-Werror) & C ABI ===")
    so_path = bh.build_libbh_gsq(PKG_ROOT / "csrc", clean=True)
    assert so_path.is_file(), f"Expected shared library at {so_path}"
    bh.load_libbh_gsq(so_path)

    expected_bpw = {
        "BF16": 16.0,
        "BFP8": 8.5,
        "BFP4_round": 4.5,
        "BFP4_gsq": 4.5,
        "BH-IQ3": 3.75,
        "BFP2_gsq": 2.5,
        "TQ1_75": 1.75,
    }
    for name, bpw in expected_bpw.items():
        got = bh.bh_fmt_bpw(name)
        assert abs(got - bpw) < 1e-12, f"{name}: bpw {got} != {bpw}"
        sb = bh.bh_strip_bytes(name, 2048)
        st = bh.bh_strip_dram_stride(name, 2048)
        assert sb == int(16 * 2048 * bpw / 8)
        assert st >= sb and (st % 64 == 0)

    def_cb = bh.default_iq3_codebook()
    assert def_cb.shape == (8,) and np.allclose(def_cb[0], -1.0) and np.allclose(def_cb[7], 1.0)
    bv = bh.iq3_base_vals(def_cb)
    assert bv.shape == (16, 8) and np.isfinite(bv).all()

    torch.manual_seed(7)
    sample = torch.randn(128, 256) * 0.03
    cb_sc = bh.fit_iq3_codebook([sample], iters=16, method="scale_coupled")
    cb_cpp = bh.fit_iq3_codebook([sample], iters=16, method="cpp")
    assert cb_sc.shape == (8,) and np.all(np.diff(cb_sc) > 0) and np.allclose(cb_sc[0], -1.0) and np.allclose(cb_sc[-1], 1.0)
    assert cb_cpp.shape == (8,) and np.all(np.diff(cb_cpp) > 0)
    print(f"  Compiled {so_path.name} with 0 warnings; fitted IQ3 scale_coupled={np.round(cb_sc, 4).tolist()}")


# =============================================================================
# Test 2: 0.0 Bit-Diff Parity Across All 6 Formats (+ Quality Ladder & GSQ Gain)
# =============================================================================

def test_02_bit_exact_parity_all_6_formats() -> None:
    print("\n=== [Test 2] 0.0 Bit-Diff Parity Across All 6 Blackhole Formats ===")
    torch.manual_seed(1234)
    fitted_cb = bh.fit_iq3_codebook([torch.randn(128, 256) * 0.03, _make_edge_case_tensor()], iters=24)

    cases: List[Tuple[str, torch.Tensor, np.ndarray | None]] = [
        ("gaussian_f32 [128,256]", torch.randn(128, 256, dtype=torch.float32) * 0.04, None),
        ("gaussian_bf16 [128,256]", (torch.randn(128, 256, dtype=torch.float32) * 0.04).to(torch.bfloat16), None),
        ("edge_cases_f32 [48,64]", _make_edge_case_tensor(), None),
        ("edge_cases_fitted_cb [48,64]", _make_edge_case_tensor(), fitted_cb),
        ("unaligned_2d [23,37]", torch.randn(23, 37, dtype=torch.float32) * 0.05, None),
        ("unaligned_3d [4,19,29]", torch.randn(4, 19, 29, dtype=torch.float32) * 0.05, None),
        ("moe_3d [8,64,128]", (torch.randn(8, 64, 128) * 0.02).to(torch.bfloat16), fitted_cb),
    ]
    fmts = ["BF16", "BFP8", "BFP4_round", "BFP4_gsq", "BH-IQ3", "BFP2_gsq", "TQ1_75", "BFP2_round"]
    use_triton = torch.cuda.is_available() and getattr(bh.quant_sim, "_HAS_TRITON", False)

    for cname, w_cpu, cb in cases:
        for f in fmts:
            ref_cpp = bh.quant_dequant_cpp(w_cpu.to(torch.float32), f, iq3_centroids=cb, out_dtype=torch.float32)
            out_torch = bh.quant_dequant_cuda(w_cpu, f, iq3_centroids=cb, backend="torch")
            assert out_torch.dtype == w_cpu.dtype
            max_diff_torch = float((ref_cpp - out_torch.to(torch.float32)).abs().max().item())
            assert max_diff_torch == 0.0, f"PARITY FAIL torch vs C++ on {cname} {f}: max_diff={max_diff_torch:.3e}"
            if use_triton:
                out_tri = bh.quant_dequant_cuda(w_cpu.cuda(), f, iq3_centroids=cb, backend="triton")
                max_diff_tri = float((ref_cpp - out_tri.cpu().to(torch.float32)).abs().max().item())
                assert max_diff_tri == 0.0, f"PARITY FAIL triton vs C++ on {cname} {f}: max_diff={max_diff_tri:.3e}"

    # Verify monotonic quality ladder + positive free GSQ-opt gain
    w_q = (torch.randn(512, 512, dtype=torch.float32) * 0.025).to(torch.bfloat16)
    sqnrs = {
        f: _sqnr_db(w_q, bh.quant_dequant(w_q, f, iq3_centroids=fitted_cb if f == "BH-IQ3" else None))
        for f in ("BFP8", "BFP4_gsq", "BFP4_round", "BH-IQ3", "BFP2_gsq", "BFP2_round", "TQ1_75")
    }
    assert sqnrs["BFP8"] > sqnrs["BFP4_gsq"] > sqnrs["BFP4_round"] > sqnrs["BH-IQ3"] > sqnrs["BFP2_gsq"] > sqnrs["TQ1_75"]
    assert sqnrs["BFP4_gsq"] - sqnrs["BFP4_round"] > 0.30
    assert sqnrs["BFP2_gsq"] - sqnrs["BFP2_round"] > 0.50
    print(
        f"  0.000e+00 bit-diff across all {len(fmts)} formats x {len(cases)} tensors "
        f"(triton_checked={use_triton}) | BFP4 GSQ gain=+{sqnrs['BFP4_gsq'] - sqnrs['BFP4_round']:.2f} dB"
    )


# =============================================================================
# Test 3: Tile32 Alignment Checker & Silicon-Anchored Latency Model
# =============================================================================

def test_03_alignment_and_latency_model() -> None:
    print("\n=== [Test 3] Tile32 Alignment & 4x Blackhole P300c Latency Model ===")
    shapes = {
        "model.layers.0.self_attn.q_proj.weight": (4096, 2048),
        "model.layers.0.mlp.experts.gate_up_proj": (160, 1024, 2048),
        "model.layers.0.mlp.gate.weight": (160, 2048),
        "lm_head.weight": (130560, 2048),
    }
    rep = bh.check_tile32_alignment(shapes, tp=4)
    assert rep["total_checked"] == 4 and rep["aligned_32x32"] == 4 and rep["all_32x32_aligned"]

    bad_rep = bh.check_tile32_alignment({"tiny.hc": (4, 2048), "ok.proj": (2048, 2048)}, tp=4)
    assert not bad_rep["all_32x32_aligned"] and len(bad_rep["unaligned_tensors"]) == 1

    # Verify Chip-0 format latency ordering matches live silicon microbench
    for shape_name, (r, c, anchors) in bh.CHIP0_SILICON_MICROBENCH_ANCHORS.items():
        preds = {f: bh.estimate_matvec_us(r, c, f, batch=1, tp=1) for f in ("BFP2_gsq", "BFP4_gsq", "BFP4_round", "BFP8", "TQ1_75", "BH-IQ3")}
        assert abs(preds["BFP4_gsq"] - preds["BFP4_round"]) == 0.0, "BFP4_gsq and BFP4_round must be wire-identical"
        assert preds["BFP2_gsq"] <= preds["BFP4_gsq"] <= preds["BFP8"] < preds["TQ1_75"] < preds["BH-IQ3"], (
            f"Unexpected latency ordering on {shape_name}: {preds}"
        )
        # Check correlation/ballpark accuracy against real Chip-0 BH-IQ3 slowdown
        rel_err_iq3 = abs(preds["BH-IQ3"] - anchors["BH-IQ3"][0]) / anchors["BH-IQ3"][0]
        assert rel_err_iq3 < 0.25, f"{shape_name} BH-IQ3 model {preds['BH-IQ3']:.1f}us vs real {anchors['BH-IQ3'][0]:.1f}us"

    tbl = bh.bh_format_cost_table()
    assert tbl["BFP4_gsq"]["hw_unpacr"] and not tbl["BH-IQ3"]["hw_unpacr"] and not tbl["TQ1_75"]["hw_unpacr"]
    assert tbl["BH-IQ3"]["lat_per_w"] > tbl["TQ1_75"]["lat_per_w"] > tbl["BFP8"]["lat_per_w"] > tbl["BFP4_gsq"]["lat_per_w"]
    print("  Tile alignment & Chip-0 5-format silicon latency ordering verified.")


# =============================================================================
# Test 4: MCKP Solver on REAL Qwen4 & MiniCPM5 Receipts + Bundled Allocations
# =============================================================================

def test_04_mckp_on_real_receipts_and_allocations() -> None:
    print("\n=== [Test 4] MCKP Solver on Real Qwen4 & MiniCPM5 Receipts + Bundled Allocations ===")
    receipt_candidates = [
        ("Qwen4-35B-A3B", TT_NOTES_ROOT / "models/qwen4-35b-a3b/receipts/pass2_sensitivity.json", 203),
        ("MiniCPM5-15B-A2.5B", TT_NOTES_ROOT / "models/minicpm5-15b-a2.5b/receipts/pass2_sensitivity.json", 111),
    ]
    checked_real = 0
    for label, p2_path, exp_groups in receipt_candidates:
        if not p2_path.is_file():
            continue
        checked_real += 1
        groups = bh.load_groups_from_pass2(p2_path)
        assert len(groups) == exp_groups, f"{label}: expected {exp_groups} groups, got {len(groups)}"

        for budget in (3.5, 4.0, 4.8):
            a_hw = bh.solve_objective(groups, "hwnative", budget, lock_non_moe_bfp8=True)
            a_mem = bh.solve_objective(groups, "memory", budget, lock_non_moe_bfp8=True)
            a_lat = bh.solve_objective(groups, "latency", budget, lock_non_moe_bfp8=True)
            a_uni = bh.solve_objective(groups, "uniform", budget, lock_non_moe_bfp8=True)

            s_hw = bh.allocation_stats(groups, a_hw)
            s_mem = bh.allocation_stats(groups, a_mem)
            s_lat = bh.allocation_stats(groups, a_lat)
            s_uni = bh.allocation_stats(groups, a_uni)

            for tag, st in (("hw", s_hw), ("mem", s_mem), ("lat", s_lat), ("uni", s_uni)):
                assert st["avg_bpw"] <= budget + 1e-4, f"{label} {tag}@{budget}: bpw {st['avg_bpw']:.4f} > {budget}"
            assert s_hw["hw_native_param_frac"] == 1.0, f"{label} hwnative@{budget} must be 100% HW-native"
            assert s_mem["pred_sum_kl"] <= s_uni["pred_sum_kl"] + 1e-9, f"{label} mem@{budget} must beat uniform"

            # Verify --lock-non-moe-bfp8 keeps all non-MoE groups at BFP8
            for g in groups:
                if g.kind not in ("moe_gate_up", "moe_down"):
                    assert a_hw[g.name] == "BFP8", f"{label}@{budget}: non-MoE {g.name} not locked to BFP8"
                    assert a_mem[g.name] == "BFP8", f"{label}@{budget}: non-MoE {g.name} not locked to BFP8"

        print(f"  Verified MCKP solver on real {label} ({len(groups)} groups) across budgets 3.5 / 4.0 / 4.8 bpw")

    assert checked_real == 2, f"Expected both real Qwen4 and MiniCPM5 receipts inside tt-notes, checked {checked_real}"

    # Verify all bundled allocations & IQ3 codebooks under allocations/
    alloc_root = PKG_ROOT / "allocations"
    alloc_files = sorted(alloc_root.rglob("*.bh-rco-allocation.json"))
    cb_files = sorted(alloc_root.rglob("iq3_codebook.json"))
    assert len(alloc_files) == 9, f"Expected 9 bundled allocation JSONs (4 Qwen4 + 5 MiniCPM5), got {len(alloc_files)}"
    assert len(cb_files) == 2, f"Expected 2 bundled IQ3 codebooks, got {len(cb_files)}"
    for af in alloc_files:
        doc = json.loads(af.read_text(encoding="utf-8"))
        assert "model_id" in doc and "allocation" in doc and len(doc["allocation"]) >= 100
        assert all(fmt in bh.ALL_6_FORMATS or fmt == "BF16" for fmt in doc["allocation"].values())
    for cf in cb_files:
        doc = json.loads(cf.read_text(encoding="utf-8"))
        cb = doc.get("codebook") or doc.get("centroids")
        assert isinstance(cb, list) and len(cb) == 8
    print(f"  Verified {len(alloc_files)} bundled allocation maps and {len(cb_files)} IQ3 codebooks under allocations/")


# =============================================================================
# Test 5: CLI --help & Synthetic Tiny-Model End-to-End Pass 0 -> 1 -> 2 -> 3
# =============================================================================

class _TinyMoeExpert(nn.Module):
    def __init__(self, hidden: int, inter: int):
        super().__init__()
        self.gate_proj = nn.Linear(hidden, inter, bias=False)
        self.up_proj = nn.Linear(hidden, inter, bias=False)
        self.down_proj = nn.Linear(inter, hidden, bias=False)

    def forward(self, x: torch.Tensor) -> torch.Tensor:
        return self.down_proj(torch.nn.functional.silu(self.gate_proj(x)) * self.up_proj(x))


class _TinyMoeBlock(nn.Module):
    def __init__(self, hidden: int, inter: int, n_experts: int = 4, top_k: int = 2):
        super().__init__()
        self.top_k = top_k
        self.gate = nn.Linear(hidden, n_experts, bias=False)
        self.experts = nn.ModuleList([_TinyMoeExpert(hidden, inter) for _ in range(n_experts)])
        self.shared_expert = _TinyMoeExpert(hidden, inter)

    def forward(self, x: torch.Tensor) -> torch.Tensor:
        scores = torch.softmax(self.gate(x), dim=-1)
        topk_w, topk_i = scores.topk(self.top_k, dim=-1)
        topk_w = topk_w / topk_w.sum(dim=-1, keepdim=True).clamp_min(1e-6)
        out = self.shared_expert(x)
        for ei, exp in enumerate(self.experts):
            mask = (topk_i == ei)
            if mask.any():
                w = (topk_w * mask.to(x.dtype)).sum(dim=-1, keepdim=True)
                out = out + w * exp(x)
        return out


class _TinyMoeLayer(nn.Module):
    def __init__(self, hidden: int, inter: int):
        super().__init__()
        self.input_layernorm = nn.RMSNorm(hidden)
        self.self_attn = nn.Module()
        self.self_attn.q_proj = nn.Linear(hidden, hidden, bias=False)
        self.self_attn.k_proj = nn.Linear(hidden, hidden, bias=False)
        self.self_attn.v_proj = nn.Linear(hidden, hidden, bias=False)
        self.self_attn.o_proj = nn.Linear(hidden, hidden, bias=False)
        self.post_attention_layernorm = nn.RMSNorm(hidden)
        self.mlp = _TinyMoeBlock(hidden, inter, n_experts=4, top_k=2)

    def forward(self, hidden_states: torch.Tensor) -> torch.Tensor:
        h = self.input_layernorm(hidden_states)
        q = self.self_attn.q_proj(h)
        k = self.self_attn.k_proj(h)
        v = self.self_attn.v_proj(h)
        attn_out = torch.nn.functional.scaled_dot_product_attention(
            q.unsqueeze(1), k.unsqueeze(1), v.unsqueeze(1), is_causal=True
        ).squeeze(1)
        hidden_states = hidden_states + self.self_attn.o_proj(attn_out)
        hidden_states = hidden_states + self.mlp(self.post_attention_layernorm(hidden_states))
        return hidden_states


class _TinyMoeCausalLM(nn.Module):
    def __init__(self, vocab: int = 128, hidden: int = 32, inter: int = 32, n_layers: int = 2):
        super().__init__()
        self.config = type(
            "Cfg", (), {"vocab_size": vocab, "num_experts": 4, "num_experts_per_tok": 2, "num_hidden_layers": n_layers}
        )()
        self.model = nn.Module()
        self.model.embed_tokens = nn.Embedding(vocab, hidden)
        self.model.layers = nn.ModuleList([_TinyMoeLayer(hidden, inter) for _ in range(n_layers)])
        self.model.norm = nn.RMSNorm(hidden)
        self.lm_head = nn.Linear(hidden, vocab, bias=False)

    def forward(self, input_ids: torch.Tensor, use_cache: bool = False):
        h = self.model.embed_tokens(input_ids)
        for layer in self.model.layers:
            h = layer(h)
        logits = self.lm_head(self.model.norm(h))
        return type("Out", (), {"logits": logits})()


def test_05_cli_and_tiny_model_e2e() -> None:
    print("\n=== [Test 5] CLI --help & Tiny-Model End-to-End Pass 0->1->2->3 (CPU, 0% NVIDIA) ===")
    # 5a. CLI --help check
    help_proc = subprocess.run(
        [sys.executable, "-m", "bh_gsq_rco.auto_scanner", "--help"],
        cwd=str(PKG_ROOT),
        capture_output=True,
        text=True,
        check=True,
    )
    for flag in ("--model", "--budgets", "--objective", "--device", "--lock-non-moe-bfp8", "--out-dir"):
        assert flag in help_proc.stdout, f"CLI --help missing {flag}"

    # 5b. Real Hugging Face LlamaForCausalLM saved to temp dir & run via CLI subprocess on CPU
    from transformers import LlamaConfig, LlamaForCausalLM

    with tempfile.TemporaryDirectory(prefix="bh_rco_e2e_") as tmp:
        tmp_path = Path(tmp)
        model_dir = tmp_path / "tiny-llama"
        out_cli = tmp_path / "out_llama"
        torch.manual_seed(0)
        cfg = LlamaConfig(
            vocab_size=128,
            hidden_size=64,
            intermediate_size=128,
            num_hidden_layers=2,
            num_attention_heads=4,
            num_key_value_heads=2,
            tie_word_embeddings=True,
        )
        tiny_llama = LlamaForCausalLM(cfg).eval()
        tiny_llama.save_pretrained(model_dir)

        cmd = [
            sys.executable,
            "-m",
            "bh_gsq_rco.auto_scanner",
            "--model", str(model_dir),
            "--budgets", "3.5,4.8",
            "--objective", "all",
            "--device", "cpu",
            "--dtype", "fp32",
            "--calib-seqs", "4",
            "--eval-seqs", "4",
            "--seq-len", "32",
            "--micro-batch", "2",
            "--iq3-iters", "8",
            "--out-dir", str(out_cli),
        ]
        res = subprocess.run(cmd, cwd=str(PKG_ROOT), capture_output=True, text=True, check=True)
        assert (out_cli / "pass0_teacher.json").is_file()
        assert (out_cli / "pass1_proxies.json").is_file()
        assert (out_cli / "iq3_codebook.json").is_file()
        assert (out_cli / "pass2_sensitivity.json").is_file()
        assert (out_cli / "pass3_pareto.json").is_file()
        assert (out_cli / "tile_alignment.json").is_file()

        p0 = json.loads((out_cli / "pass0_teacher.json").read_text(encoding="utf-8"))
        p2 = json.loads((out_cli / "pass2_sensitivity.json").read_text(encoding="utf-8"))
        p3 = json.loads((out_cli / "pass3_pareto.json").read_text(encoding="utf-8"))
        assert p0["suffix_replay_enabled"] is True and p0["suffix_exact_max_diff"] < 1e-4
        assert p2["n_groups_done"] == p2["n_groups_total"] == 5  # 2x(attn+dense_mlp) + lm_head
        assert len(p3["evaluations"]) == 9  # anchor_BFP8 + 2 budgets x 4 objectives
        exported = list((out_cli / "allocations").glob("*.bh-rco-allocation.json"))
        assert len(exported) == 9
        for ev in p3["evaluations"]:
            assert math.isfinite(ev["eval_kl"]) and math.isfinite(ev["eval_ppl"])
        print(
            f"  Tiny LlamaForCausalLM CLI Pass 0->3 PASS: suffix_diff={p0['suffix_exact_max_diff']:.2e}, "
            f"{p2['n_groups_done']} groups, {len(exported)} exported allocations"
        )

        # 5c. Synthetic MoE model verifying MoE group discovery + --lock-non-moe-bfp8
        torch.manual_seed(1)
        tiny_moe = _TinyMoeCausalLM(vocab=128, hidden=32, inter=32, n_layers=2).eval()
        groups, *_ = discover_quantizable_groups(tiny_moe)
        kinds = {g.kind for g in groups}
        assert {"attn", "moe_gate_up", "moe_down", "shared", "lm_head"}.issubset(kinds), f"Missing MoE kinds: {kinds}"
        out_moe = tmp_path / "out_moe"
        p3_moe = run_auto_scan(
            model_id="synthetic/tiny-moe",
            out_dir=out_moe,
            budgets=(4.0, 5.5),
            objective="hwnative",
            device_str="cpu",
            dtype_str="fp32",
            lock_non_moe_bfp8=True,
            calib_seqs=4,
            eval_seqs=4,
            seq_len=24,
            micro_batch=2,
            iq3_iters=6,
            model_override=tiny_moe,
        )
        p0_moe = json.loads((out_moe / "pass0_teacher.json").read_text(encoding="utf-8"))
        assert p0_moe["suffix_replay_enabled"] is True and p0_moe["suffix_exact_max_diff"] < 1e-4
        # At 5.5 bpw, non-MoE groups must be locked to BFP8 while MoE groups stay HW-native
        ev55 = next(e for e in p3_moe["evaluations"] if e["run_id"] == "bh_hw_5.5")
        assert ev55["hw_native_param_frac"] == 1.0
        for g in groups:
            if g.kind not in ("moe_gate_up", "moe_down"):
                assert ev55["allocation"][g.name] == "BFP8", f"MoE non-MoE lock failed on {g.name}"
        print(
            f"  Tiny MoE Pass 0->3 PASS: discovered {len(groups)} groups ({sorted(kinds)}), "
            f"suffix_diff={p0_moe['suffix_exact_max_diff']:.2e}, lock_non_moe_bfp8 verified"
        )


def main() -> int:
    print(f"Python: {sys.version.split()[0]} | PyTorch: {torch.__version__} | CUDA available: {torch.cuda.is_available()}")
    test_01_cpp_build_and_abi()
    test_02_bit_exact_parity_all_6_formats()
    test_03_alignment_and_latency_model()
    test_04_mckp_on_real_receipts_and_allocations()
    test_05_cli_and_tiny_model_e2e()
    print("\nALL 5 SELFTEST SUITES PASSED 100%!")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
