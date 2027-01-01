# Tenstorrent QuietBox Blackhole (QB2) Milestone Report — Hy4.1-flash (220B) Bring-Up & Qwen4-35B-A3B Blackhole-Native GSQ-RCO Study (2027-01-01)

[← Back to Root Router](../README.md) · [Previous Unified Report (2026-12-29)](./QB2_Unified_Benchmark_Report_2026-12-29.md)

> **Hardware**: Tenstorrent QuietBox Blackhole (`2× P300c` = 4 Blackhole ASICs, 480 Tensix tiles, 2,400 RISC-V cores, 130.56 GiB GDDR6, 8-link Ethernet Ring @ 1350 MHz AICLK; Ryzen 7 9700X Zen 5 AVX-512, 249 GiB DDR5)
> **Scope**: Two major milestones delivered on 2027-01-01 — (1) end-to-end 220B `tencent/Hy4.1-flash` Custom GSQ-RCO bare-metal port, unbiased Matched-32K & Korean KMMLU verification, and public `tt-model-manager` v5.1 release; and (2) exhaustive pure-BF16 Blackhole-Native GSQ-RCO sensitivity, Rate-Distortion Pareto study, and **Phase C real 4× Blackhole P300c silicon validation** on `Qwen/Qwen4-35B-A3B`.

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

## 3. Cross-Model Implications for Blackhole Silicon

1. **Direct BF16 Zero-Double-Quantization & 2-Phase `BFP8C` Backbone Rule Across Scales (`30B`, `35B`, `220B`)**: Packing directly from BF16 into 2-phase `BFP8_b` for sensitive backbones (`HC / Attn / PLE / Shared / lm_head`) plus 0-cycle `BFP4_b (gsq_opt)` / `BFP2_b` MoE avoids both double-quantization loss and the newly discovered `+0.105 KL` 1-phase HiFi2 FPU compounding penalty — delivering `100%` AIME25 / `96%` GPQA-Diamond on `Hy4.1-flash (220B)` and **`511.7 tok/s` peak DFlash-2** (`PPL 3.9785`) on `Qwen4-35B-A3B`.
2. **Exact Suffix-KL Replaces Local Proxies on HC + MoE**: Hyper-Connection streams (`L01.hc`, `370×`/param) and Top-K MoE router cascades render local weight-cosine (`rho = -0.08 .. -0.44`) unreliable for per-layer bit allocation; suffix-KL sensitivity maps unlock **`-27.36%` real-silicon KL** (`-18.5%` to `-38.5%` across `2.5–4.0 bpw`) and prevent Korean-to-Chinese generation collapse on real hardware.
3. **Standalone QB2 Deployment Without External GPUs**: All published packages (`9` public repositories under `huggingface.co/yunsooJ`) and Phase C allocation maps pack directly from upstream BF16 weights on host CPU and execute 100% on-chip across 4× Blackhole P300c.
