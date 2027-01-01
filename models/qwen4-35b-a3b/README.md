# Qwen4-35B-A3B on Tenstorrent QuietBox Blackhole (QB2)

[← Back to Root Router](../../README.md)

## Hugging Face Packages (`yunsooJ`, 4 QB2 Variants)

| Package | Engine / Runtime | Quantization / Precision | Context & Highlights |
|---|---|---|---|
| **[yunsooJ/Qwen4-35B-A3B-SC117-GSQ-RCO-QB2](https://huggingface.co/yunsooJ/Qwen4-35B-A3B-SC117-GSQ-RCO-QB2)** | `tt-lab` (`b1-extreme`, schema 5.1) | SC117 GSQ-RCO `IQ3_XXS` + Multilingual-Fix LoRA v3.2 | **1M** (`1,052,672`) · **`448.2 avg / 668.8 peak tok/s`** · 1M Cold **`58.35s`** (`17,960 t/s`) · Warm **`1.83s`** (`572k t/s`) · GSM8K **98–99%** |
| **[yunsooJ/Qwen4-35B-A3B-SC117-BF16-F3-QB2](https://huggingface.co/yunsooJ/Qwen4-35B-A3B-SC117-BF16-F3-QB2)** | `tt-lab` (`http-server`, schema 5.1) | Lossless BF16 + P3-LoRA + LoRA v3.2 (`F3` HiFi2 + DFlash-2 `--lm-head bf16`) | **1M** (`2,600 / 4,080 MiB/ch`) · Python codegen **`453.1 tok/s`** (`5.80 tok/pass`) · 0-MiB Vision |
| **[yunsooJ/Qwen4-35B-A3B-FP8](https://huggingface.co/yunsooJ/Qwen4-35B-A3B-FP8)** | `tt-metal` / TTNN (`http-server`) | FP8 (`60.2 GB` vs `113.6 GB` BF16) | **`96/96`** bit-exact BF16 greedy gate · MTP-4 **`104.5–121.2 tok/s`** (`ctx-32k-mtp`) · 32K / 256K / 1M profiles · 5/5 Needle |
| **[yunsooJ/qwen4-35b-a3b-tenstorrent-qb2](https://huggingface.co/yunsooJ/qwen4-35b-a3b-tenstorrent-qb2)** | `vLLM 0.31.0` + Custom C++ Tensix GDN Kernels (`ttnn.generic_op`) | `EP=4` `bfloat4_b` MoE + `BFP8` Paged KV + B3 Sparse Indexer | **`B=32 759.4 tok/s`** (`B=16 429.9`, `B=1 34.85`) · 1M peak **`213.94 tok/s`** (`1,036.4 t/s` constant prefill) · 50%-depth 1M Needle PASS |

---

## Key Silicon Results Across All 4 QB2 Engines

| Engine / Package | Decode / Peak | Prefill / TTFT | Accuracy & Concurrency |
|---|---|---|---|
| `tt-lab` `SC117-GSQ-RCO` (`IQ3_XXS`) | **`448.2 avg / 668.8 peak tok/s`** (`1325 MHz`, `47.9°C`) | 1M Cold **`58.35s`** (`17,960 t/s`) · Warm RAM **`1.83s`** (`572k t/s`) | GSM8K **98–99%** (LoRA v3.2) · Vision 5/5 · 16 concurrent HTTP 200 |
| `tt-lab` `SC117-BF16-F3` (`BF16`) | **`453.1 tok/s`** (greedy Python, DFlash-2 `--lm-head bf16`) | 1M context in `2,600 MiB/ch` (`1,480 MiB/ch` free) | Lossless 16-bit F3 + 0-MiB CPU Vision sidecar |
| `tt-metal` `Qwen4-35B-A3B-FP8` | `52.5` (no MTP) · `79.0` (`256k-mtp`) · **`104.5–121.2 tok/s`** (`32k-mtp`) | `1,726–2,755 tok/s` · 30K cached TTFT `482 ms` (`36.9×`) | `96/96` bit-exact BF16 parity · 5/5 Needle (up to 125K) · 2/2 Tool-Calls |
| `vLLM 0.31.0` + Custom GDN C++ | `B=1 34.85` · `B=16 429.9` · **`B=32 759.4 tok/s`** · 1M peak **`213.94 tok/s`** | `1,036.4 tok/s` constant 1M (`O(3.5K)` B3 Sparse `PCC=0.999937`) | 1M 50%-depth Needle PASS (`pos=522,999 / 1,046,528`) |

---

## Pure BF16 Blackhole-Native GSQ-RCO Sensitivity & Pareto Study (2027-01-01)

Exhaustive `203`-group × `6`-format (`1,218` exact suffix-KL swaps) sensitivity analysis and `30`-configuration disjoint `eval_32x1024` (Korean / English / Code / Math) Pareto showdown targeting 4× Blackhole P300c ([full report](./reports/blackhole_native_gsq_rco_sensitivity_study.md)):

| Allocation Candidate | Avg bpw | Total GiB | HW-Native | Disjoint `D_KL` | Overall PPL (BF16 `4.304`) | Top-1 Agr | Proj B1 / DFlash2 | vs Mapped ISTA-RCO |
|---|---:|---:|---:|---:|---:|---:|---:|---|
| **`alloc_phase_c_lossless_8.5bpw`** (`anchor_BFP8`) | `8.500` | `34.14` | `100%` | **`0.02200`** | **`4.3006`** | `95.05%` | `142.3 / 266.4 tok/s` | Lossless BF16 parity (`~80 GiB` free for 1M KV) |
| **`alloc_phase_c_prod_king_4.8bpw`** (`bh_rco_hwnative`) | `4.796` | **`19.26`** | `100%` | **`0.07920`** | **`4.3489`** | `91.08%` | **`149.4 / 297.2 tok/s`** | Beats `ista_4.8` (`0.0810`) & `bh_mem_4.8` (`0.0859`) |
| **`alloc_phase_c_hq_fast_4.0bpw`** (`bh_rco_hwnative`) | `4.000` | `16.06` | `100%` | `0.29567` | `4.7249` | `81.89%` | **`157.1 / 309.2 tok/s`** | `3.06×` faster than `bh_mem_3.5` at identical KL |
| **`alloc_phase_c_compact_3.5bpw`** (`bh_rco_memory`) | `3.500` | `14.06` | `7%` | **`0.29767`** | `4.7278` | `82.19%` | `82.8 / 100.9 tok/s` | **`-26.5%` KL** vs `ista_3.5` (`0.4048`), `-22.5%` vs Uniform |
| `bh_rco_memory` @ `4.0 bpw` | `4.000` | `16.06` | `15%` | **`0.15525`** | `4.4638` | `86.85%` | `77.1 / 92.1 tok/s` | **`-38.5%` KL** vs `ista_4.0` (`0.2523`) |

Key architectural discoveries:
- **Top-5 bottlenecks**: `lm_head` (`0.4579`), `L01.hc` (`0.3133` on `8.4M` params = **`370×`/param vs MoE**), `L19.full_attn` (`0.1776`), `L01.ple_proj` (`0.1093`), `L00.linear_attn` (`0.1069`).
- **Local proxy failure**: Within any fixed format (`n = 203`), `1 - Weight_Cos` (`rho = -0.08 .. -0.44`) and `Act_MSE` (`rho = +0.03 .. +0.16`) fail to rank layer sensitivity due to 4-stream HC mixing and downstream Top-8 MoE router cascades.
- **Pure `gsq_opt` free lunch**: `BFP4_round -> BFP4_gsq` cuts disjoint `D_KL` by **`-4.98%`** at identical `4.50 bpw` and `0.000 us` latency delta.

---

## Reports & Receipts

- **Detailed Reports (`reports/`)**:
  1. [reports/blackhole_native_gsq_rco_sensitivity_study.md](./reports/blackhole_native_gsq_rco_sensitivity_study.md) — Pure BF16 Blackhole-Native GSQ-RCO Sensitivity & Pareto Study (`1,218` swaps + `30`-config Pareto)
  2. [reports/tt_lab_1m_prefill_optimization.md](./reports/tt_lab_1m_prefill_optimization.md) — 1M Context Prefill Optimization on `tt-lab`
- **Raw Silicon & Sensitivity Receipts (`receipts/`, 22 JSON files)**:
  - **Blackhole-Native GSQ-RCO Study (10 files)**: `bh_latency_model.json`, `pass0_teacher.json`, `pass1_proxies.json`, `pass2_sensitivity.json`, `pass3_pareto.json`, `qwen4_iq3_codebook.json`, `alloc_phase_c_{prod_king_4.8bpw,lossless_8.5bpw,compact_3.5bpw,hq_fast_4.0bpw}.json`
  - **QB2 Silicon Benchmarks (12 files)**: `b1_extreme_multiuser_3b8cc5d.json`, `bf16_f3_dflash16_live_receipt.json`, `s1_base_F5_4096_1100.json`, `s3b_heap512_slab56_F5_4096.json`, `s3c_F5_7680_1100.json`, `s4_F5_7680_1300.json`, `s4_F7_7680_1300.json`, `s4b_blk4_F7_7680_1300.json`, `s5_prefix_cache.json`, `gsm8k_100_{ista_iq3xxs,sc117_iq3xxs_pre_lora,sc117_iq3xxs_lora_v32}.json`
