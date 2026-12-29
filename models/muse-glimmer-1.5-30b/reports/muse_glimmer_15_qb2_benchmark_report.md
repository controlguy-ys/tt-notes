# Muse-Glimmer-1.5-30B Zero-PCIe QB2 Comprehensive Benchmark Report

[← Back to Muse-Glimmer-1.5-30B Hub](../README.md)

> **Hardware**: Tenstorrent QuietBox 2 (`4× Blackhole P300c`, 480 Tensix tiles, 8-link Ethernet Ring, 0-VRAM CPU Vision)
> **Scope**: Direct Original BF16 3-Way Precision Silicon A/B (`orig_bfp4` vs `orig_rco_hq` vs `orig_bf16`, zero double-quantization)
> **Health**: `0/480` stack canary errors · `0` ETH retrains · sustained `44–53°C` across `21,762+` evaluated items

---

## 1. Original BF16 3-Way Precision Summary

| Preset (Direct from Original BF16) | Weight Format (0-Cycle HW UNPACR) | Memory / Die | `avg_cos` | KMMLU Direct | KMMLU CoT | HARD Direct | HARD CoT | CoT Eff. TPS | JSON PLD B=2 |
|---|---|---:|---:|---:|---:|---:|---:|---:|---:|
| **`orig_bfp4`** | All 52L `BFP4_b` + K/V `BFP8_b` | `4.20 GB` | `0.99471` | `65.47%` | `73.11%` | `40.96%` | `64.00%` | `200–209 tok/s` | **`888.9 tok/s`** *(bare-metal peak `1,078.4`)* |
| **`orig_rco_hq` (GSQ-RCO, Live)** | RCO Top-159 runs `BFP8_b` + 215 `BFP4_b` + DFlash `BFP8` | **`5.51 GB`** | `0.99651` | `65.60%` | **`77.78%`** | `42.34%` | `66.67%` | `184–193 tok/s` | **`809.5 tok/s`** |
| **`orig_bf16` (RAW BF16 Ref)** | All 52L 312 runs RAW `BF16` + K/V `BFP8` + DFlash `BF16` | `14.15 GB` | `0.99998` | **`66.31%`** | `76.00%` | **`43.69%`** | **`68.44%`** | `123–128 tok/s` | `565.1 tok/s` |

Promoting only the top-159 ISTA-DASLab RCO sensitivity runs (`IQ4_XS / Q4_K / Q3_K / IQ3_S` + `K/V`) to hardware `BFP8_b` (`orig_rco_hq`, `5.51 GB/die`) achieves **`2.57×` lower memory** and **`1.5–1.6×` higher speed** than RAW BF16 (`14.15 GB/die`) while taking #1 overall on **KMMLU CoT (`77.78%`, fastest wall time `609.6s`)** and #1 on **KMMLU-HARD CoT STEM (`76.32%`)**.

---

## 2. Four-Domain Macro Accuracy Breakdown (45 Subjects)

| Domain | K-Dir bfp4 | K-Dir RCO | K-Dir BF16 | K-CoT bfp4 | K-CoT RCO | K-CoT BF16 | H-Dir bfp4 | H-Dir RCO | H-Dir BF16 | H-CoT bfp4 | H-CoT RCO | H-CoT BF16 |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| **STEM** | 66.32% | 65.79% | 66.11% | 78.42% | **78.42%** | 78.95% | 43.79% | 44.74% | 45.95% | 74.21% | **76.32%** | 75.26% |
| **Applied Science** | 62.18% | 62.18% | 61.82% | 72.73% | **74.55%** | 71.82% | 39.77% | 39.89% | 40.80% | 64.55% | **65.45%** | 70.91% |
| **HUMSS** | 69.17% | 70.00% | 72.17% | 66.67% | **80.00%** | 75.00% | 39.95% | 43.04% | 44.81% | 51.67% | **54.17%** | 58.33% |
| **Other** | 57.33% | 59.33% | 60.67% | 66.67% | **76.67%** | 76.67% | 31.43% | 33.35% | 35.43% | 46.67% | **60.00%** | 56.67% |

---

## 3. Live HTTP Throughput (`korean_bench`) & 0-VRAM Vision Verification

| ID | Workload (Live `:8010` HTTP/SSE) | `orig_bfp4` | `orig_rco_hq` | `orig_bf16` |
|---|---|---:|---:|---:|
| **KO-1** | Technical Explanation (SSE Streaming, B=1) | `87.4 tok/s` (`46 ms`) | **`81.3 tok/s`** (`52 ms`) | `48.9 tok/s` (`95 ms`) |
| **KO-2** | Math & Logical Reasoning (B=1) | `174.6 tok/s` (`90 ms`) | **`155.8 tok/s`** (`102 ms`) | `118.2 tok/s` (`181 ms`) |
| **KO-3** | Python Coding with Comments (B=1) | `169.9 tok/s` (`47 ms`) | **`144.9 tok/s`** (`53 ms`) | `81.0 tok/s` (`92 ms`) |
| **KO-4** | EN→KO Technical Translation + 3-Line Summary (B=1) | `134.9 tok/s` (`70 ms`) | **`116.4 tok/s`** (`78 ms`) | `53.1 tok/s` (`139 ms`) |
| **KO-5** | JSON Config Editing (Single-User PLD, B=1) | `671.1 tok/s` (`264 ms`) | **`605.9 tok/s`** (`298 ms`) | `397.9 tok/s` (`498 ms`) |
| **B2-KO-1** | Concurrent DB Explanation + C++20 Coding (Batch=2) | `207.3` *(E2E `163.3`)* | **`174.8`** *(E2E `164.4`)* | `104.4` *(E2E `91.5`)* |
| **B2-KO-2** | Concurrent Algorithm Analysis + REST API Spec (Batch=2) | `203.9` *(E2E `155.9`)* | **`186.6`** *(E2E `146.8`)* | `119.7` *(E2E `95.5`)* |
| **B2-KO-3** | Concurrent JSON Config Edit × 2 (PLD, Batch=2) | `888.9` *(E2E `518.4`)* | **`809.5`** *(E2E `469.4`)* | `565.1` *(E2E `319.1`)* |

### 0-VRAM CPU Vision Sidecar (`:8019`, 0 MiB GDDR6)

| Test Case | `orig_bfp4` | `orig_rco_hq` | Status |
|---|---:|---:|:---:|
| VISION-1 (`560×392` 3 shapes + OCR `QB2-7491`) | `3.17 s` | **`1.27 s`** | PASS |
| VISION-2 (Same-image multi-turn LRU cache hit) | `1.46 s` | `1.67 s` | PASS |
| VISION-3 (Single-turn 2-image OCR `QB2-7491` + `STAR-88`) | `3.12 s` | **`2.31 s`** | PASS |
| TEXT-ONLY non-regression (`19 + 23 = 42`) | `0.37 s` | `0.44 s` | PASS |

---

## 4. Full 45-Subject KMMLU & KMMLU-HARD Breakdown

| Subject | Domain | K-Dir bfp4 | K-Dir RCO | K-Dir BF16 | K-CoT bfp4 | K-CoT RCO | K-CoT BF16 | H-Dir bfp4 | H-Dir RCO | H-Dir BF16 | H-CoT bfp4 | H-CoT RCO | H-CoT BF16 |
|---|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| `accounting` | HUMSS | 68.0% | 66.0% | 78.0% | 90.0% | 100.0% | 90.0% | 43.5% | 41.3% | 54.4% | 90.0% | 90.0% | 100.0% |
| `agricultural-sciences` | Applied Science | 56.0% | 56.0% | 54.0% | 70.0% | 90.0% | 70.0% | 39.0% | 36.0% | 35.0% | 60.0% | 60.0% | 70.0% |
| `aviation-engineering-and-maintenance` | Applied Science | 66.0% | 64.0% | 64.0% | 90.0% | 100.0% | 100.0% | 38.0% | 40.0% | 41.0% | 60.0% | 60.0% | 50.0% |
| `biology` | STEM | 56.0% | 54.0% | 56.0% | 80.0% | 90.0% | 90.0% | 33.0% | 35.0% | 37.0% | 70.0% | 80.0% | 60.0% |
| `chemical-engineering` | STEM | 74.0% | 76.0% | 74.0% | 80.0% | 90.0% | 90.0% | 44.0% | 45.0% | 47.0% | 100.0% | 90.0% | 100.0% |
| `chemistry` | STEM | 78.0% | 76.0% | 74.0% | 100.0% | 100.0% | 100.0% | 65.0% | 64.0% | 64.0% | 70.0% | 70.0% | 70.0% |
| `civil-engineering` | STEM | 70.0% | 70.0% | 68.0% | 60.0% | 60.0% | 50.0% | 46.0% | 44.0% | 41.0% | 80.0% | 80.0% | 90.0% |
| `computer-science` | STEM | 92.0% | 92.0% | 92.0% | 100.0% | 100.0% | 100.0% | 49.0% | 51.0% | 58.0% | 90.0% | 90.0% | 100.0% |
| `construction` | Applied Science | 52.0% | 50.0% | 48.0% | 100.0% | 80.0% | 80.0% | 31.0% | 31.0% | 33.0% | 70.0% | 90.0% | 80.0% |
| `criminal-law` | HUMSS | 58.0% | 58.0% | 70.0% | 30.0% | 60.0% | 50.0% | 32.0% | 32.0% | 36.0% | 40.0% | 30.0% | 40.0% |
| `ecology` | STEM | 68.0% | 74.0% | 72.0% | 50.0% | 60.0% | 60.0% | 39.0% | 40.0% | 38.0% | 80.0% | 80.0% | 80.0% |
| `economics` | HUMSS | 66.0% | 66.0% | 72.0% | 80.0% | 100.0% | 100.0% | 50.0% | 54.8% | 50.0% | 70.0% | 70.0% | 90.0% |
| `education` | HUMSS | 84.0% | 88.0% | 88.0% | 90.0% | 100.0% | 100.0% | 39.1% | 47.8% | 60.9% | 70.0% | 80.0% | 90.0% |
| `electrical-engineering` | STEM | 48.0% | 48.0% | 52.0% | 70.0% | 60.0% | 70.0% | 36.0% | 44.0% | 42.0% | 90.0% | 90.0% | 90.0% |
| `electronics-engineering` | STEM | 84.0% | 82.0% | 82.0% | 100.0% | 90.0% | 100.0% | 62.0% | 63.0% | 65.0% | 70.0% | 70.0% | 80.0% |
| `energy-management` | Applied Science | 50.0% | 46.0% | 52.0% | 70.0% | 80.0% | 60.0% | 44.0% | 43.0% | 40.0% | 60.0% | 60.0% | 60.0% |
| `environmental-science` | STEM | 44.0% | 36.0% | 38.0% | 70.0% | 70.0% | 70.0% | 28.0% | 30.0% | 29.0% | 60.0% | 70.0% | 60.0% |
| `fashion` | Applied Science | 62.0% | 62.0% | 60.0% | 80.0% | 70.0% | 80.0% | 29.0% | 25.0% | 24.0% | 60.0% | 40.0% | 70.0% |
| `food-processing` | Applied Science | 66.0% | 72.0% | 64.0% | 60.0% | 60.0% | 60.0% | 40.0% | 40.0% | 40.0% | 70.0% | 80.0% | 80.0% |
| `gas-technology-and-engineering` | STEM | 52.0% | 56.0% | 54.0% | 80.0% | 70.0% | 60.0% | 37.0% | 40.0% | 39.0% | 50.0% | 50.0% | 50.0% |
| `geomatics` | STEM | 58.0% | 52.0% | 52.0% | 80.0% | 80.0% | 80.0% | 41.0% | 42.0% | 42.0% | 70.0% | 80.0% | 70.0% |
| `health` | Applied Science | 76.0% | 78.0% | 74.0% | 80.0% | 80.0% | 80.0% | 43.5% | 47.8% | 47.8% | 50.0% | 60.0% | 50.0% |
| `industrial-engineer` | STEM | 70.0% | 70.0% | 70.0% | 70.0% | 60.0% | 70.0% | 33.0% | 29.0% | 33.0% | 60.0% | 60.0% | 50.0% |
| `information-technology` | STEM | 88.0% | 84.0% | 86.0% | 100.0% | 100.0% | 100.0% | 48.0% | 51.0% | 55.0% | 80.0% | 80.0% | 80.0% |
| `interior-architecture-and-design` | Applied Science | 74.0% | 76.0% | 74.0% | 80.0% | 90.0% | 70.0% | 51.0% | 53.0% | 56.0% | 60.0% | 60.0% | 70.0% |
| `korean-history` | HUMSS | 46.0% | 50.0% | 48.0% | 30.0% | 60.0% | 30.0% | 27.3% | 31.8% | 29.6% | 0.0% | 30.0% | 10.0% |
| `law` | HUMSS | 62.0% | 66.0% | 64.0% | 80.0% | 70.0% | 70.0% | 32.0% | 36.0% | 33.0% | 40.0% | 40.0% | 40.0% |
| `machine-design-and-manufacturing` | STEM | 66.0% | 66.0% | 66.0% | 50.0% | 50.0% | 60.0% | 50.0% | 51.0% | 51.0% | 80.0% | 80.0% | 70.0% |
| `management` | HUMSS | 62.0% | 60.0% | 62.0% | 60.0% | 70.0% | 70.0% | 40.0% | 49.0% | 51.0% | 70.0% | 80.0% | 80.0% |
| `maritime-engineering` | Applied Science | 66.0% | 58.0% | 62.0% | 70.0% | 80.0% | 70.0% | 43.0% | 44.0% | 43.0% | 70.0% | 70.0% | 80.0% |
| `marketing` | HUMSS | 88.0% | 96.0% | 94.0% | 80.0% | 80.0% | 80.0% | 44.0% | 48.0% | 51.0% | 70.0% | 60.0% | 50.0% |
| `materials-engineering` | STEM | 74.0% | 72.0% | 70.0% | 90.0% | 100.0% | 80.0% | 48.0% | 52.0% | 50.0% | 50.0% | 70.0% | 70.0% |
| `math` | STEM | 38.0% | 38.0% | 40.0% | 100.0% | 100.0% | 100.0% | 33.0% | 29.0% | 35.0% | 100.0% | 100.0% | 100.0% |
| `mechanical-engineering` | STEM | 60.0% | 66.0% | 64.0% | 80.0% | 70.0% | 60.0% | 41.0% | 40.0% | 41.0% | 70.0% | 60.0% | 60.0% |
| `nondestructive-testing` | STEM | 68.0% | 66.0% | 70.0% | 40.0% | 50.0% | 70.0% | 45.0% | 48.0% | 51.0% | 50.0% | 60.0% | 60.0% |
| `patent` | HUMSS | 74.0% | 68.0% | 68.0% | 60.0% | 90.0% | 80.0% | 39.2% | 37.2% | 33.3% | 20.0% | 30.0% | 50.0% |
| `political-science-and-sociology` | HUMSS | 70.0% | 74.0% | 72.0% | 60.0% | 80.0% | 80.0% | 43.3% | 45.6% | 46.7% | 50.0% | 50.0% | 50.0% |
| `psychology` | HUMSS | 68.0% | 68.0% | 68.0% | 60.0% | 70.0% | 70.0% | 38.0% | 39.0% | 41.0% | 80.0% | 60.0% | 60.0% |
| `public-safety` | Other | 56.0% | 60.0% | 62.0% | 60.0% | 70.0% | 60.0% | 42.0% | 39.0% | 41.0% | 50.0% | 50.0% | 60.0% |
| `railway-and-automotive-engineering` | Applied Science | 66.0% | 68.0% | 70.0% | 70.0% | 60.0% | 70.0% | 36.0% | 33.0% | 37.0% | 80.0% | 60.0% | 80.0% |
| `real-estate` | Other | 64.0% | 62.0% | 66.0% | 80.0% | 90.0% | 90.0% | 31.5% | 37.1% | 38.2% | 50.0% | 60.0% | 50.0% |
| `refrigerating-machinery` | Applied Science | 50.0% | 54.0% | 58.0% | 30.0% | 30.0% | 50.0% | 43.0% | 46.0% | 52.0% | 70.0% | 80.0% | 90.0% |
| `social-welfare` | HUMSS | 84.0% | 80.0% | 82.0% | 80.0% | 80.0% | 80.0% | 51.0% | 54.0% | 51.0% | 20.0% | 30.0% | 40.0% |
| `taxation` | Other | 52.0% | 56.0% | 54.0% | 60.0% | 70.0% | 80.0% | 20.8% | 24.0% | 27.1% | 40.0% | 70.0% | 60.0% |
| `telecommunications-and-wireless-technology` | STEM | 72.0% | 72.0% | 76.0% | 90.0% | 90.0% | 90.0% | 54.0% | 52.0% | 55.0% | 90.0% | 90.0% | 90.0% |
