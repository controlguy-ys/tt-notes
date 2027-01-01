# Tenstorrent QuietBox Blackhole (QB2) Milestone Report — Hy4.1-flash (220B) Bring-Up & Qwen4-35B-A3B Blackhole-Native GSQ-RCO Study (2027-01-01)

[← Back to Root Router](../README.md) · [Previous Unified Report (2026-12-29)](./QB2_Unified_Benchmark_Report_2026-12-29.md)

> **Hardware**: Tenstorrent QuietBox Blackhole (`2× P300c` = 4 Blackhole ASICs, 480 Tensix tiles, 2,400 RISC-V cores, 130.56 GiB GDDR6, 8-link Ethernet Ring @ 1350 MHz AICLK; Ryzen 7 9700X Zen 5 AVX-512, 249 GiB DDR5)
> **Scope**: Two major milestones delivered on 2027-01-01 — (1) end-to-end 220B `tencent/Hy4.1-flash` Custom GSQ-RCO bare-metal port, unbiased Matched-32K & Korean KMMLU verification, and public `tt-model-manager` v5.1 release; and (2) exhaustive pure-BF16 Blackhole-Native GSQ-RCO sensitivity & Rate-Distortion Pareto study on `Qwen/Qwen4-35B-A3B`.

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

---

## 3. Cross-Model Implications for Blackhole Silicon

1. **Direct BF16 Zero-Double-Quantization Wins Across Scales (`30B`, `35B`, `220B`)**: Packing directly from BF16 into hardware-native `BFP8_b` + `BFP4_b (gsq_opt)` delivers zero measurable accuracy drop on both `Hy4.1-flash (220B)` (`100%` AIME25 / `96%` GPQA-Diamond) and `Qwen4-35B-A3B` (`4.8 bpw` `PPL +0.045`) while preserving 0-cycle hardware `UNPACR` throughput.
2. **Exact Suffix-KL Replaces Local Proxies on HC + MoE**: Hyper-Connection streams (`L01.hc`, `370×`/param) and Top-K MoE router cascades render local weight-cosine (`rho = -0.08 .. -0.44`) unreliable for per-layer bit allocation; suffix-KL sensitivity maps unlock `-18.5%` to `-38.5%` lower KL at identical bit budgets.
3. **Standalone QB2 Deployment Without External GPUs**: All published packages (`9` public repositories under `huggingface.co/yunsooJ`) and Phase C allocation maps pack directly from upstream BF16 weights on host CPU and execute 100% on-chip across 4× Blackhole P300c.
