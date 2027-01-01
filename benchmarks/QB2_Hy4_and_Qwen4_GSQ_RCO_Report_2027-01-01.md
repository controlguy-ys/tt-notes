# Tenstorrent QuietBox Blackhole (QB2) Milestone Report — Hy4.1-flash (220B) Bring-Up & Qwen4-35B-A3B Blackhole-Native GSQ-RCO Study (2027-01-01)

[← Back to Root Router](../README.md) · [Previous Unified Report (2026-12-29)](./QB2_Unified_Benchmark_Report_2026-12-29.md)

> **Hardware**: Tenstorrent QuietBox Blackhole (`2× P300c` = 4 Blackhole ASICs, 480 Tensix tiles, 2,400 RISC-V cores, 130.56 GiB GDDR6, 8-link Ethernet Ring @ 1350 MHz AICLK; Ryzen 7 9700X Zen 5 AVX-512, 249 GiB DDR5)
> **Scope**: Three major milestones delivered on 2027-01-01 — (1) end-to-end 220B `tencent/Hy4.1-flash` Custom GSQ-RCO bare-metal port, unbiased Matched-32K & Korean KMMLU verification, and public `tt-model-manager` v5.1 release; (2) exhaustive pure-BF16 Blackhole-Native GSQ-RCO sensitivity, Rate-Distortion Pareto study, and **Phase C real 4× Blackhole P300c silicon validation** on `Qwen/Qwen4-35B-A3B`; and (3) **100% QB2-Standalone unseen-model validation** on `openbmb/MiniCPM5-15B-A2.5B` (`0%` NVIDIA GPU, `0%` ISTA RCO, all `6` real HW formats on live 4× P300c) plus controlled cross-architecture causal ablation.

---

## 1. Track 1 — `tencent/Hy4.1-flash` (220B MoE) on QuietBox 2

- **Model Route & Full Report**: [`models/hy4.1-flash-220b/`](../models/hy4.1-flash-220b/README.md) · [`hy4_1_flash_220b_qb2_report.md`](../models/hy4.1-flash-220b/reports/hy4_1_flash_220b_qb2_report.md)
- **Published Hugging Face Package**: [`yunsooJ/hy4.1-flash-220b-gsq-rco-qb2`](https://huggingface.co/yunsooJ/hy4.1-flash-220b-gsq-rco-qb2) (`tt-model-manager` schema `5.1`, public + Tenstorrent Community Catalog `tt-model-catalog` listed; `318.4 MiB` OCI image, zero weights baked in)

### Silicon Architecture & Verified Results (`orig_rco_hq_sweet_v2`)

| Category | Metric | Verified QB2 Result | Reference / Margin |
|---|---|---:|---|
| **Memory Placement** | 4× P300c GDDR6 Weights + 128K KV | **`107.67 + 6.75 = 114.42 GiB`** | `<= 115.0 GiB` ceiling (`0 BFP2`, `0 IQ3`, `0 MiB` Engram/Vision) |
| **Bare-Metal Speed** | Zero-PCIe + 5L DFly2.1 Decode | **`85.53 avg / 123.83 peak tok/s`** | `1.726×` lossless vs `47.62 tok/s` AR (`5/5` + `2/2` SWA-1024 bit-exact) |
| **Long Context** | NIAH 4K / 32K / 128K Warm TTFT | **`382 ms` / `625 ms` / `1,775 ms`** | **`111×–927×`** warm restore; `1M` (`1,048,576`) configured |
| **AIME25 (Matched-32K)** | `opencompass/AIME2025` (30/30) | **`100.00%` (`30/30`)** | Official BF16 `99.58%` (**`+0.42 pp`**) · ISTA `Q3_K_S` `100.0%` |
| **GPQA-Diamond (Matched-32K)** | `fingertap/GPQA-Diamond` (50/198 strat) | **`96.00%` (`48/50`)** | Official BF16 `92.76%` (**`+3.24 pp`**) · ISTA `Q3_K_S` `92.09%` |
| **ARC-Challenge** | `allenai/ai2_arc` test (299/1172, `no_think`) | **`97.99%` (`293/299`)** | Official BF16 `95.00%` (**`+2.99 pp`**) |
| **Korean KMMLU (45 subj)** | Direct (`2,250Q`) / HARD Dir / HARD CoT | **`70.89%` / `49.56%` / `73.33%`** | **`+5.29 / +7.22 / +6.66 pp`** vs `Muse-Glimmer-1.5-30B` RCO |
| **Silicon Endurance** | Worst-Case Die Temps & Fabric | **Peak `42.01°C`** (`<= 85.0°C`) | `0/480` canary · `0` ETH retrains · `0` uncorr codewords |

---

## 2. Track 2 — `Qwen/Qwen4-35B-A3B` Pure BF16 Blackhole-Native GSQ-RCO Sensitivity & Pareto Study

- **Model Route & Full Report**: [`models/qwen4-35b-a3b/`](../models/qwen4-35b-a3b/README.md) · [`blackhole_native_gsq_rco_sensitivity_study.md`](../models/qwen4-35b-a3b/reports/blackhole_native_gsq_rco_sensitivity_study.md)
- **Methodology**: Exact leave-one-group full-vocabulary `delta_KL` across all `203` quantizable groups × `6` Blackhole formats (`1,218` exact swaps) + `30`-configuration Rate-Distortion MCKP Pareto showdown on disjoint `eval_32x1024` (Korean / English / Code / Math) anchored to [`bh_latency_model.json`](../models/qwen4-35b-a3b/receipts/bh_latency_model.json).

### Pareto Showdown & Phase C QB2 Recommendations

| Budget / Allocation | Strategy | GiB | HW-Native | Disjoint `D_KL` | Overall PPL (BF16 `4.304`) | Proj B1 / DFlash2 | Key Takeaway |
|---|---|---:|---:|---:|---:|---:|---|
| `2.5 bpw` (`bh_rco_memory`) | Memory-Opt MCKP | `10.04` | `6%` | **`0.7688`** | `6.518` | `112.3 / 170.8 tok/s` | **`-18.5%` KL** vs ISTA `0.9428`; rescues `BFP2` collapse |
| `3.0 bpw` (`bh_rco_memory`) | Memory-Opt MCKP | `12.05` | `7%` | **`0.4867`** | `5.224` | `97.4 / 128.1 tok/s` | **`-25.0%` KL** vs ISTA `0.6489`, **`-29.6%`** vs Uniform |
| `3.5 bpw` (`alloc_phase_c_compact_3.5bpw`) | Memory-Opt MCKP | `14.06` | `7%` | **`0.2977`** | `4.728` | `82.8 / 100.9 tok/s` | **`-26.5%` KL** vs ISTA `0.4048` (compact/co-resident) |
| `4.0 bpw` (`bh_rco_memory`) | Memory-Opt MCKP | `16.06` | `15%` | **`0.1553`** | `4.464` | `77.1 / 92.1 tok/s` | **`-38.5%` KL** vs ISTA `0.2523` |
| `4.0 bpw` (`alloc_phase_c_hq_fast_4.0bpw`) | 0-Cycle HW-Only | `16.06` | **`100%`** | `0.2957` | `4.725` | **`157.1 / 309.2 tok/s`** | Matches `bh_mem_3.5` KL at **`3.06×` higher DFlash speed** |
| **`4.8 bpw` (`alloc_phase_c_prod_king_4.8bpw`)** | **0-Cycle HW-Only** | **`19.26`** | **`100%`** | **`0.0792`** | **`4.349`** | **`149.4 / 297.2 tok/s`** | **Best overall QB2 speed-accuracy sweet spot** (`4.82 GiB/die`) |
| **`8.5 bpw` (`alloc_phase_c_lossless_8.5bpw`)** | **Full HW `BFP8`** | **`34.14`** | **`100%`** | **`0.0220`** | **`4.301`** | **`142.3 / 266.4 tok/s`** | **Lossless BF16 parity** leaving `~80 GiB` free for 1M KV |

### Phase C Live 4× Blackhole P300c Silicon Validation (`phase_c_silicon_validation.json`, Peak `38.80°C <= 85°C`)

All 7 key allocations were pre-packed directly from pure BF16 `Qwen/Qwen4-35B-A3B` (zero SC117 LoRA) and measured live on 4× P300c (`1350 MHz AICLK`, `silicon_eval_8x512` BF16 Teacher `PPL = 3.9684`, `RadixArk/Qwen4-35B-A3B-Dflash2`), plus a standalone Chip-0 5-format microbench ([`phase_c_format_microbench.json`](../models/qwen4-35b-a3b/receipts/phase_c_format_microbench.json)):

| Live Silicon Config | Avg bpw | Real GDDR6 (4-chip) | Si `PPL` | Si `KL_t64` (Sim) | Si `Top-1` | Real `B=1` | Real DFlash-2 Avg / Peak (`tau`) | Verified Silicon Result |
|---|---:|---:|---:|---:|---:|---:|---|---|
| **`anchor_BFP8`** | `8.500` | `39.66 GiB` | **`3.9004`** | **`0.0566`** (`0.0208`) | **`92.42%`** | `262.7 t/s` | `324.9 / 474.6 t/s` (`4.29`) | Lossless-grade parity (`0` Hanzi leaks) |
| **`bh_hw_4.8`** (**Prod King**) | `4.796` | **`24.78 GiB`** | **`3.9785`** | **`0.1057`** (`0.0825`) | **`89.70%`** | **`280.1 t/s`** | **`321.0 / 511.71 t/s` (`3.99`)** | **Fastest lossless-grade sweet spot** (`12.55 ms/pass` peak) |
| **`bh_hw_4.0`** (native `BFP2C`) | `4.000` | **`21.57 GiB`** | **`4.3413`** | **`0.2889`** (`0.2869`) | **`82.93%`** | **`297.3 t/s`** | **`306.3 / 501.35 t/s` (`3.68`)** | Exact `82.93%` sim match, beats `4.5b` uniform BFP4 (`0` Hanzi) |
| `uniform_BFP4_{round,gsq}` | `4.500` | `23.03 GiB` | `4.417 / 4.518` | `0.315 / 0.318` (`0.210`) | `81.7%` | `316.1 t/s` | — | Reveals **`+0.105 KL` 1-phase HiFi2 FPU compounding penalty** |
| **`bh_mem_3.5`** (BH-Native) | `3.500` | `33.74 GiB`* | **`4.2663`** | **`0.2909`** (`0.2876`) | **`83.02%`** | `281.8 t/s`* | `311.0 / 457.2 t/s` (`3.96`)* | **`-27.36%` real KL** vs `ista_3.5`, `+3.15 pp` Top-1, `0` Hanzi |
| `ista_3.5` (ISTA Mapped) | `3.500` | `29.02 GiB`* | `4.6008` | `0.4004` (`0.4046`) | `79.87%` | `283.4 t/s`* | `312.9 / 519.3 t/s` (`3.92`)* | Collapsed to **72 Simplified Chinese chars** on Korean `KO_HIST` |

- **Simulator-to-Silicon Correlation**: Across all 5 `BFP8`-backbone RCO configs, **`KL_top64` $r = 0.9998$, $R^2 = 0.9995$, $\rho = 1.000$** (`MAE = 0.0137`), `Top-1` $R^2 = 0.9927$, `PPL` $R^2 = 0.9889$.
- **5-Format Chip-0 Microbench (`moe_gate_up [256,2048]` / `dense [2048,2048]` / `attn_in [8192,2048]`)**: `BH-IQ3` is **`13.3×–16.0×` slower** than `BFP4_gsq` (`105.3 / 207.7 / 510.1 us` vs `7.9 / 13.6 / 31.9 us`), and `TQ1_75` is **`1.18×–2.01×` slower** than `BFP8`/`BFP2_gsq`.

---

## 3. Track 3 — 100% QB2-Standalone `openbmb/MiniCPM5-15B-A2.5B` Validation & Cross-Architecture Causal Proof

- **Model Route & Full Principles Report**: [`models/minicpm5-15b-a2.5b/`](../models/minicpm5-15b-a2.5b/README.md) · [`minicpm5_standalone_qb2_gsq_rco_report.md`](../models/minicpm5-15b-a2.5b/reports/minicpm5_standalone_qb2_gsq_rco_report.md)
- **Protocol**: `0%` NVIDIA GPU compute (all Pass 0–3 suffix-replay sweeps on QB2 Ryzen 7 9700X `avx512_bf16`), `0%` ISTA-DASLab RCO maps, `0` new RISC-V firmware (reused `libbh_hy4_fw.a` natively supporting all `6` real Blackhole formats incl. on-chip `BH-IQ3` & 5-core `TQ1_75`, peak temp `37.65°C <= 85°C`).

### Real 4× Blackhole P300c Silicon Results (`minicpm5_silicon_validation.json`, `eval_8x512` BF16 Teacher `PPL = 4.3034`)

| Config | Avg bpw | Real GDDR6 | Sim PPL | **Si PPL** | **Si `KL_t64`** (Sim) | **Si Top-1** | **Si KO PPL** | **Real Si `B1`** | Key Finding |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---|
| **`anchor_BFP8`** | `8.50` | `14.68 GiB` | `4.3142` | **`4.3013`** | **`0.00438`** (`0.00492`) | **`96.84%`** | `9.14` | **`72.62 t/s`** | Lossless BF16 parity (`0` Hanzi, `2/2` Python) |
| **`bh_hw_4.8`** (**Prod King**) | `4.80` | **`8.33 GiB`** | `4.4003` | **`4.4016`** | **`0.05381`** (`0.05249`) | **`90.44%`** | **`9.76`** | **`73.76 t/s`** | **`-80.8%` KL** vs `uniform_BFP4`; **`4.19×`** faster than `BH-IQ3` |
| **`bh_mem_4.0`** (`83%` real `BH-IQ3`) | `4.00` | `6.99 GiB` | `4.5747` | **`4.5735`** | **`0.12194`** (`0.11967`) | **`85.86%`** | `10.26` | `17.59 t/s` | Real on-chip `BH-IQ3` `4.21×` slower than `bh_hw_4.0` |
| `uniform_BFP4_{round,gsq}` | `4.50` | `7.77 GiB` | `5.51 / 5.40` | **`5.51 / 5.39`** | **`0.280 / 0.269`** (`0.282 / 0.270`) | `78.4 / 78.6%` | `12.6 / 12.7` | `76.1 / 75.8 t/s` | **`-3.99%` free GSQ KL**; **`-0.0015 KL`** sim gap (zero HC!) |
| **`bh_mem_3.5`** (`63% IQ3 + 27% TQ1`) | `3.49` | `6.12 GiB` | `5.7487` | **`5.7514`** | **`0.41897`** (`0.41901`) | **`74.39%`** | **`13.54`** | `21.18 t/s` | **`-69.98%` KL**, **`36.6×` better KO PPL**, `0` Hanzi, `2/2` Python |
| `uniform_3.5` (Collapse) | `3.49` | `6.10 GiB` | `16.1225` | **`16.7267`** | **`1.39571`** (`1.35971`) | `61.20%` | **`495.04`** | `28.95 t/s` | Severe collapse: KO loop + **69 Hanzi** + Python `SyntaxError` |

- **Sim-to-Silicon Fidelity Across All 8 Configs & All 6 Real HW Formats**: `PPL` **$R^2 = 0.99992$**, `KL_top64` **$R^2 = 0.99984$** (`MAE = 0.00555`), `Top-1` **$R^2 = 0.99935$**, `B=1` Speed **$R^2 = 0.9857$** (`\rho = 0.9940`).
- **Controlled Causal Proof (`Qwen4 HC+MoE` vs `MiniCPM5 Pre-Norm MoE`)**: Removing Hyper-Connections eliminates the `+0.105 KL` 1-phase HiFi2 FPU compounding penalty (`-0.0015 KL` on MiniCPM5) and restores `Act_MSE` proxy rank (`+0.03..+0.11 -> +0.58..+0.67`), while `1 - Weight_Cos` failure (`-0.44..+0.13`) and Korean/Code `2.5–3.2×` fragility hold as universal cross-architecture laws.

---

## 4. Cross-Model Implications for Blackhole Silicon

1. **Direct BF16 Zero-Double-Quantization & 2-Phase `BFP8C` Backbone Rule Across Scales (`15B`, `30B`, `35B`, `220B`)**: Packing directly from BF16 into 2-phase `BFP8_b` for sensitive backbones (`HC / Attn / PLE / Shared / lm_head`) plus 0-cycle `BFP4_b (gsq_opt)` / `BFP2_b` MoE avoids double-quantization loss, Hyper-Connection HiFi2 compounding, and software-LUT slowdowns (`4.19×` faster than real on-chip `BH-IQ3`) — delivering `100%` AIME25 / `96%` GPQA-Diamond on `Hy4.1-flash (220B)`, `511.7 tok/s` peak DFlash-2 on `Qwen4-35B-A3B`, and `-80.8%` real KL on `MiniCPM5-15B-A2.5B`.
2. **Exact Suffix-KL Replaces Local Proxies on MoE Architectures**: Weight cosine (`1 - Weight_Cos`, `rho = -0.44..+0.13`) fails universally across both Hyper-Connected and standard Pre-Norm MoE architectures; deterministic suffix-KL + MCKP cuts real-silicon KL by `-27.36%` (vs ISTA on Qwen4) and `-69.98%` to `-80.8%` (vs Uniform on MiniCPM5) while eliminating Korean-to-Chinese generation collapse.
3. **100% Standalone QB2 Calibration & Deployment Without External GPUs**: Both calibration (exact suffix-KL on QB2 Ryzen 7 9700X `avx512_bf16`) and inference (`9` public repositories under `huggingface.co/yunsooJ` plus unseen-model MiniCPM5 validation) run 100% natively on QuietBox 2 with zero NVIDIA GPUs and zero external sensitivity maps.
