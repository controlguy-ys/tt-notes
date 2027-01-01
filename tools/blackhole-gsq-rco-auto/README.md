# Automatic Blackhole-Native GSQ-RCO Finder (`blackhole-gsq-rco-auto`)

[← Back to `tt-notes` Root Router](../../README.md) · [MiniCPM5 Principles Report](../../models/minicpm5-15b-a2.5b/reports/minicpm5_standalone_qb2_gsq_rco_report.md) · [Qwen4 Phase C Report](../../models/qwen4-35b-a3b/reports/blackhole_native_gsq_rco_sensitivity_study.md)

A **standalone, model-agnostic, zero-NVIDIA-required** mixed-precision quantization toolkit for **Tenstorrent Blackhole (QuietBox 2 / 4× P300c)**. Given **any** Hugging Face `transformers` causal LM or MoE (`Qwen4`, `MiniCPM5`, `Qwen3`, `Llama`, `Gemma`, `Mistral`, `Mixtral`, `DeepSeek`, `Nemotron`, etc.), `bh-rco-auto` automatically:

1. Discovers all quantizable linear & MoE parameter groups (`attn`, `linear_attn`, `full_attn`, `moe_gate_up`, `moe_down`, `dense_mlp`, `shared`, `hc`, `ple_proj`, `lm_head`) and audits `32×32` Tensix super-tile & `TP=4` sharding alignment.
2. Fits a model-specific **8-centroid non-uniform `BH-IQ3` codebook** via scale-coupled Lloyd-Max directly on the target model's BF16 weights (`0` external model data).
3. Measures exact leave-one-group **suffix-replay `delta_KL`** across all **6 bit-exact Blackhole hardware formats** using a built-in balanced **4-domain multilingual calibration set** (`Korean`, `English`, `Code`, `Math`), checkpointed per layer (`--resume`).
4. Solves the exact **Rate-Distortion Multiple-Choice Knapsack Problem (MCKP)** (`hwnative` 0-cycle HW only, `memory`, `latency`, or `uniform`) with `--lock-non-moe-bfp8` ON by default, validates on disjoint held-out data, projects 4× Blackhole P300c latency, and exports ready-to-pack **`.bh-rco-allocation.json`** maps.

> **Zero External Dependencies**: Runs natively on CPU via OpenMP C++20 (`csrc/libbh_gsq_quant.so`, `0%` NVIDIA GPU required, `0%` ISTA-DASLab maps, `0` RL rollouts). Optional fused Triton CUDA kernels are also included and verified at **`0.0` bit-diff** vs C++.

---

## Quickstart

```bash
# 1. Build the bit-exact OpenMP C++20 Blackhole quantizer (x86_64 AVX-512 or ARM64)
make -C tools/blackhole-gsq-rco-auto/csrc

# 2. Install the package & `bh-rco-auto` CLI in editable mode
pip install -e tools/blackhole-gsq-rco-auto

# 3. Run the automated end-to-end self-test suite (C++ build + 0.0 bit-diff + real receipts + E2E)
python3 tools/blackhole-gsq-rco-auto/tests/test_selftest.py

# 4. Find optimal Blackhole-Native mixed-precision allocations for ANY Hugging Face model
bh-rco-auto \
  --model openbmb/MiniCPM5-15B-A2.5B \
  --budgets 3.5,4.0,4.8 \
  --objective hwnative \
  --device auto \
  --lock-non-moe-bfp8 \
  --out-dir ./rco_out/minicpm5
```

You can also invoke the CLI directly as a module without installation:

```bash
PYTHONPATH=tools/blackhole-gsq-rco-auto python3 -m bh_gsq_rco.auto_scanner \
  --model <hf_id_or_local_dir> \
  --budgets 2.5,3.0,3.5,4.0,4.8 \
  --objective all \
  --device cpu \
  --out-dir ./rco_out/my_model
```

---

## Mathematical & Hardware Principles (Why Rate-Distortion MCKP, Not RL)

![Blackhole-Native GSQ-RCO Mathematical and Hardware Principles](../../site/assets/charts/chart_gsq_rco_principles.svg)

1. **Bit-Exact 6-Format Blackhole Strip Physics (`csrc/bh_gsq_quant.{h,cpp}`)**:
   Every format matches Tenstorrent Blackhole's `16×16` hardware strip & `64-byte` GDDR6 stride layout bit-for-bit:
   | Format | ID | bpw | Tile Bytes | Unpack Path on Blackhole P300c | FPU Phases | Chip-0 Rel. Latency (`2048×2048`) |
   |---|---:|---:|---:|---|---:|---:|
   | **`BFP8`** | `6` | `8.50` | `272 B` | **0-cycle HW `UNPACR`** | 2 (HiFi2) | `1.40×` (`19.06 us`) |
   | **`BFP4_gsq`** | `7` | `4.50` | `144 B` | **0-cycle HW `UNPACR`** (wire-identical to `BFP4_round`) | 1 (LoFi) | **`1.00×` (`13.59 us`)** |
   | `BFP4_round` | `7` | `4.50` | `144 B` | 0-cycle HW `UNPACR` (naive max-exp) | 1 (LoFi) | `1.00×` (`13.59 us`, `+4–5%` worse KL) |
   | **`BFP2_gsq`** | `15` | `2.50` | `80 B` | **0-cycle HW `UNPACR`** (`Bfp2_b`) | 1 (LoFi) | **`0.86×` (`11.69 us`)** |
   | `TQ1_75` | `33` | `1.75` | `56 B` | SW 5-core base-3 TCM LUT → `BFP2_b` | 1 (LoFi) | `2.01×` (`27.29 us`, slower than `BFP8`!) |
   | `BH-IQ3` | `32` | `3.75` | `120 B` | SW 1-core BRISC paired LUT → `BFP8_b` | 2 (HiFi2) | **`15.3×` (`207.68 us`)** |

2. **Block-Internal GSQ (`gsq_opt`) — Free `-4%` to `-5%` KL**:
   Searching candidate shared exponents $e' \in \{e-2, e-1, e, e+1\}$ per 16-row column minimizes strip MSE while producing **bit-for-bit identical** hardware `BFP4_b`/`BFP2_b` tiles (`0` extra bytes, `0.000 us` runtime delta).

3. **Exact Suffix-Replay Excess-KL + MCKP**:
   Local weight cosine (`1 - Weight_Cos`) fails to rank layer sensitivity within any fixed format (`rho = -0.44 .. +0.13`) on both `Qwen4` and `MiniCPM5`. Caching exact Teacher layer inputs and replaying the suffix isolates true excess distortion $\Delta D_g(f) = \max(0, D_{\mathrm{KL}}(g, f) - D_{\mathrm{KL}}(g, \mathrm{BFP8}))$. Our solver traces the exact **Lower-Convex-Hull Lagrangian** frontier combined with **Scaled-Integer DP + 1-for-1 Swap Polishing**:
   $$\min_{x_{g,f} \in \{0,1\}} \sum_{g, f} x_{g,f}\Big(\Delta D_g(f) + \lambda\,C_{\mathrm{lat}}(g, f)\Big) \quad \text{s.t.} \quad \sum_{f} x_{g,f} = 1,\quad \sum_{g, f} x_{g,f}\,N_g\,\mathrm{bpw}(f) \le B$$

4. **Why `--lock-non-moe-bfp8` Is ON by Default**:
   Live 4× Blackhole P300c validation proved that dropping non-MoE backbone projections (`Attn`, `HC`, `PLE`, `Shared`, `lm_head`) from 2-phase `BFP8` to 1-phase `BFP4` incurs a **`+0.105 KL` hardware HiFi2 FPU compounding penalty** on Hyper-Connected models — whereas keeping non-MoE in `BFP8` and packing routed MoE experts in `BFP4_gsq`/`BFP2_gsq` achieves `R² = 0.9995–0.99992` silicon parity at `0`-cycle hardware speed.

5. **Multilingual 4-Domain Calibration Law (`calib_default.py`)**:
   Across both `Qwen4-35B-A3B` and `MiniCPM5-15B-A2.5B`, **Korean and Code are `2.5×–3.2×` more sensitive than Math**. English-only calibration causes severe Korean code-switching collapse (`69–72` Simplified Chinese chars on `ista_3.5` and `uniform_3.5`). `calib_default.py` enforces balanced `25% KO / 25% EN / 25% Code / 25% Math` calibration offline out-of-the-box.

---

## Verified Cross-Architecture Real 4× Blackhole P300c Silicon Proof

![MiniCPM5-15B-A2.5B Real 4x Blackhole Silicon Validation and Cross-Architecture Causal Matrix](../../site/assets/charts/chart_minicpm5_cross_arch.svg)

![Qwen4-35B-A3B Phase C Real 4x Blackhole P300c Silicon Validation](../../site/assets/charts/chart_qwen4_phase_c_silicon.svg)

| Verification Axis | `Qwen/Qwen4-35B-A3B` (40L Hybrid + 4-Stream HC) | `openbmb/MiniCPM5-15B-A2.5B` (28L Standard Pre-Norm MoE) |
|---|---|---|
| **Offline-to-Silicon `PPL` $R^2$** | `0.9889` (`5` `BFP8`-backbone configs) | **`0.99992`** (`all 8` configs, all `6` real HW formats) |
| **Offline-to-Silicon `KL_top64` $R^2$** | **`0.9995`** (`r = 0.9998`, $\rho = 1.000$) | **`0.99984`** (`MAE = 0.00555`, $\rho = 1.000$) |
| **Production Sweet Spot (`bh_hw_4.8`)** | **`24.78 GiB`** · `PPL 3.9785` · **`511.7 tok/s` peak DFlash-2** | **`8.33 GiB`** · `PPL 4.4016` · **`-80.8%` KL** vs uniform `BFP4` · **`4.19×` faster** than on-chip `BH-IQ3` |
| **Low-Bit RCO Collapse Rescue (`bh_mem_3.5`)** | **`-27.36%` real KL** vs `ista_3.5` (`0` vs `72` Hanzi chars) | **`-69.98%` real KL** vs `uniform_3.5` (`36.6×` better KO PPL, `0` vs `69` Hanzi) |
| **Free `BFP4_gsq` vs `BFP4_round` Gain** | **`-4.98%` KL** (`0.0 tok/s` delta) | **`-3.99%` real-silicon KL** (`0.0` byte/speed delta) |
| **External Dependencies Used** | `0` SC117 LoRA in Phase C | **`0%` NVIDIA GPU · `0%` ISTA RCO · `0` new FW** |

![Qwen4-35B-A3B Disjoint Eval Pareto Frontier](../../site/assets/charts/chart_qwen4_pareto_bpw_latency.svg)

---

## Bundled Verified Allocations (`allocations/`)

Ready-to-use `.bh-rco-allocation.json` maps and fitted `BH-IQ3` codebooks verified live on 4× Blackhole P300c silicon:

- **`allocations/qwen4-35b-a3b/`** (`203` groups):
  - `bh_hw_4.8.bh-rco-allocation.json` — Production King (`4.796 bpw`, `100%` 0-cycle HW, `511.7 tok/s` peak DFlash-2)
  - `bh_hw_4.0.bh-rco-allocation.json` — Compact 0-cycle HW w/ native `BFP2_gsq` (`4.000 bpw`, `501.4 tok/s` peak)
  - `bh_mem_3.5.bh-rco-allocation.json` — Sub-4-bpw Memory-Optimal (`3.500 bpw`, `-27.36%` real KL vs ISTA)
  - `anchor_BFP8.bh-rco-allocation.json` — Lossless-grade `BFP8` anchor (`8.500 bpw`)
  - `iq3_codebook.json` — Qwen4-fitted 8-centroid `BH-IQ3` codebook
- **`allocations/minicpm5-15b-a2.5b/`** (`111` groups):
  - `bh_hw_4.8.bh-rco-allocation.json` — Production King (`4.795 bpw`, `8.33 GiB`, `4.19×` faster than `bh_mem_4.0`)
  - `bh_mem_4.0.bh-rco-allocation.json` — Real on-chip `BH-IQ3` memory-optimal (`3.997 bpw`, `6.99 GiB`)
  - `bh_hw_4.0.bh-rco-allocation.json` — `100%` 0-cycle HW compact (`3.993 bpw`, `6.96 GiB`)
  - `bh_mem_3.5.bh-rco-allocation.json` — Ultra-compact collapse rescue (`3.493 bpw`, `-69.98%` KL vs uniform)
  - `anchor_BFP8.bh-rco-allocation.json` — Lossless-grade `BFP8` anchor (`8.500 bpw`, `14.68 GiB`)
  - `iq3_codebook.json` — MiniCPM5 scale-coupled Lloyd-Max 8-centroid `BH-IQ3` codebook

---

## Repository Layout

```text
tools/blackhole-gsq-rco-auto/
├── LICENSE                      # Apache-2.0
├── README.md                    # This guide
├── pyproject.toml               # PEP 621 installable package (`bh-rco-auto` CLI)
├── requirements.txt             # Minimal runtime dependencies
├── csrc/                        # Bit-exact Blackhole OpenMP C++20 quantizer
│   ├── Makefile                 # Cross-platform x86_64 AVX-512 & ARM64 build (-Werror)
│   ├── bh_gsq_abi.h             # Shared Blackhole tile/format ABI
│   ├── bh_gsq_quant.h           # Packer/unpacker headers
│   ├── bh_gsq_quant.cpp         # Exact 6-format strip packer/unpacker
│   └── bh_gsq_c_api.cpp         # OpenMP C ABI bridge for Python ctypes
├── bh_gsq_rco/
│   ├── __init__.py              # Unified public API
│   ├── quant_sim.py             # CPU OpenMP + PyTorch + optional Triton CUDA (0.0 bit-diff)
│   ├── latency_model.py         # Silicon-calibrated 4x Blackhole P300c cost model
│   ├── mckp_solver.py           # Exact Lower-Convex-Hull + DP MCKP solver
│   ├── calib_default.py         # Offline 4-domain (KO/EN/Code/Math) calibration loader
│   └── auto_scanner.py          # Model-agnostic Pass 0->1->2->3 CLI (`bh-rco-auto`)
├── allocations/                 # Verified Qwen4 & MiniCPM5 allocations + IQ3 codebooks
└── tests/
    └── test_selftest.py         # Automated build + 0.0 bit-diff + MCKP + E2E suite
```

## Related Resources

- **`tt-notes` Silicon Benchmarks & Guides**: [`https://github.com/controlguy-ys/tt-notes`](https://github.com/controlguy-ys/tt-notes)
- **Live 220B MoE Production Deployment on QuietBox 2**: [`yunsooJ/hy4.1-flash-220b-gsq-rco-qb2`](https://huggingface.co/yunsooJ/hy4.1-flash-220b-gsq-rco-qb2)
- **License**: Apache License 2.0 (see [`LICENSE`](./LICENSE))
