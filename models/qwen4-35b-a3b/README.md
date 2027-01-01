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

## Pure BF16 Blackhole-Native GSQ-RCO Sensitivity, Pareto & Phase C Real-Silicon Validation (2027-01-01)

Exhaustive `203`-group × `6`-format (`1,218` exact suffix-KL swaps) sensitivity analysis, `30`-configuration disjoint `eval_32x1024` Pareto showdown, and **Phase C live 4× Blackhole P300c silicon validation** (`AICLK 1350 MHz`, peak `38.80°C <= 85°C`, zero SC117 LoRA) ([full report](./reports/blackhole_native_gsq_rco_sensitivity_study.md)):

| Config (Live 4× P300c Silicon) | Avg bpw | Real GDDR6 (4-chip) | Si `PPL` (BF16 `3.968`) | Si `KL_t64` (Sim) | Si `Top-1` | Real `B=1` | Real DFlash-2 Avg / Peak (`tau`) | Key Silicon Finding |
|---|---:|---:|---:|---:|---:|---:|---|---|
| **`anchor_BFP8`** (`alloc_phase_c_lossless_8.5bpw`) | `8.500` | `39.66 GiB` | **`3.9004`** | **`0.0566`** (`0.0208`) | **`92.42%`** | `262.7 t/s` | `324.9 / 474.6 t/s` (`4.29`) | Lossless BF16 parity (`~75 GiB` free for 1M KV) |
| **`bh_hw_4.8`** (`alloc_phase_c_prod_king_4.8bpw`) | `4.796` | **`24.78 GiB`** | **`3.9785`** | **`0.1057`** (`0.0825`) | **`89.70%`** | **`280.1 t/s`** | **`321.0 / 511.7 t/s` (`3.99`)** | **QB2 Production Sweet Spot** (0-cyc HW `BFP8` + `BFP4_gsq`) |
| **`bh_hw_4.0`** (`alloc_phase_c_hq_fast_4.0bpw`) | `4.000` | **`21.57 GiB`** | **`4.3413`** | **`0.2889`** (`0.2869`) | **`82.93%`** | **`297.3 t/s`** | **`306.3 / 501.4 t/s` (`3.68`)** | Native 0-cyc `BFP2C`, beats `4.5b` uniform BFP4 (`-9.1%` KL), `0` Hanzi |
| `uniform_BFP4_{round,gsq}` (1-phase) | `4.500` | `23.03 GiB` | `4.417 / 4.518` | `0.315 / 0.318` (`0.210`) | `81.7%` | `316.1 t/s` | — | Exposes **`+0.105 KL` 1-phase HiFi2 FPU compounding penalty** |
| **`bh_mem_3.5`** (`alloc_phase_c_compact_3.5bpw`) | `3.500` | `33.74 GiB`* | **`4.2663`** | **`0.2909`** (`0.2876`) | **`83.02%`** | `281.8 t/s`* | `311.0 / 457.2 t/s` (`3.96`)* | **`-27.36%` real KL** vs `ista_3.5`, `+3.15 pp` Top-1, `0` Hanzi |
| `ista_3.5` (ISTA-RCO Mapped) | `3.500` | `29.02 GiB`* | `4.6008` | `0.4004` (`0.4046`) | `79.87%` | `283.4 t/s`* | `312.9 / 519.3 t/s` (`3.92`)* | Collapsed to **72 Simplified Chinese chars** on Korean `KO_HIST` |

*\*Note:* `bh_mem_3.5` & `ista_3.5` embedded decoded `BH-IQ3`/`TQ1_75` losslessly into `BFP8C` for bit-exact 40L Tensix FPU accuracy; real Chip-0 microbench confirmed `BH-IQ3` is **`13.3×–16.0×` slower** than `BFP4_gsq` (`105.3–510.1 us`) and `TQ1_75` is **`1.18×–2.01×` slower** than `BFP8`/`BFP2_gsq`.

Key architectural & real-silicon discoveries:
- **Simulator-to-Silicon $R^2 = 0.9995$**: Across all 5 `BFP8`-backbone RCO configs, real 4× P300c `KL_top64` matches offline simulator with $r = 0.9998$, $R^2 = 0.9995$, $\rho = 1.000$ (`MAE = 0.0137`).
- **1-Phase HiFi2 FPU Compounding Discovery**: Dropping `HC/Attn/PLE/Shared` to 1-phase `BFP4C` incurs an extra **`+0.105 KL`** hardware penalty, allowing `4.0 bpw` `bh_hw_4.0` and `3.5 bpw` `bh_mem_3.5` to beat `4.5 bpw` uniform BFP4 on real silicon.
- **Top-5 bottlenecks & proxy failure**: `lm_head` (`0.4579`), `L01.hc` (`0.3133`, **`370×`/param vs MoE**), `L19.full_attn` (`0.1776`), `L01.ple_proj` (`0.1093`), `L00.linear_attn` (`0.1069`); within any fixed format, `1 - Weight_Cos` (`rho = -0.08 .. -0.44`) fails to rank layer sensitivity.

---

## Reports, Toolkit & Receipts

- **Automatic Blackhole GSQ-RCO Finder**: [`tools/blackhole-gsq-rco-auto/`](../../tools/blackhole-gsq-rco-auto/README.md) — Installable CLI (`bh-rco-auto`) with bit-exact OpenMP C++20 quantizer, MCKP solver, and ready-to-pack Qwen4 Phase C allocation presets under `allocations/qwen4-35b-a3b/`
- **Detailed Reports (`reports/`)**:
  1. [reports/blackhole_native_gsq_rco_sensitivity_study.md](./reports/blackhole_native_gsq_rco_sensitivity_study.md) — Pure BF16 Blackhole-Native GSQ-RCO Sensitivity, Pareto & Phase C Real-Silicon Validation (`1,218` swaps + `30`-config Pareto + `7`-config live 4× P300c validation)
  2. [reports/tt_lab_1m_prefill_optimization.md](./reports/tt_lab_1m_prefill_optimization.md) — 1M Context Prefill Optimization on `tt-lab`
- **Raw Silicon & Sensitivity Receipts (`receipts/`, 25 JSON files)**:
  - **Phase C Real-Silicon Validation (3 files)**: `phase_c_silicon_validation.json`, `phase_c_format_microbench.json`, `phase_c_gen_quality.json`
  - **Blackhole-Native GSQ-RCO Study (10 files)**: `bh_latency_model.json`, `pass0_teacher.json`, `pass1_proxies.json`, `pass2_sensitivity.json`, `pass3_pareto.json`, `qwen4_iq3_codebook.json`, `alloc_phase_c_{prod_king_4.8bpw,lossless_8.5bpw,compact_3.5bpw,hq_fast_4.0bpw}.json`
  - **QB2 Silicon Benchmarks (12 files)**: `b1_extreme_multiuser_3b8cc5d.json`, `bf16_f3_dflash16_live_receipt.json`, `s1_base_F5_4096_1100.json`, `s3b_heap512_slab56_F5_4096.json`, `s3c_F5_7680_1100.json`, `s4_F5_7680_1300.json`, `s4_F7_7680_1300.json`, `s4b_blk4_F7_7680_1300.json`, `s5_prefix_cache.json`, `gsm8k_100_{ista_iq3xxs,sc117_iq3xxs_pre_lora,sc117_iq3xxs_lora_v32}.json`
