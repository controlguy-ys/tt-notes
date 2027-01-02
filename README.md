**English (Default)** | [한국어](./i18n/ko/README.md) | [日本語](./i18n/ja/README.md) | [中文](./i18n/zh/README.md)

# `tt-notes` — Tenstorrent QuietBox Blackhole (QB2) Benchmarks, Setup & Model Hub

Real-silicon benchmarks, bare-metal & TTNN optimization notes, and verified JSON receipts for **Tenstorrent QuietBox Blackhole (QB2 — 2× P300c, 4 Blackhole dies, 480 Tensix cores, 128 GB GDDR6)**.

This repository is organized by **model route (`models/<model>/`)** so every new Tenstorrent / QB2 model drops in cleanly with its own hub `README.md`, Hugging Face links, logs, reports, and raw silicon receipts.

---

## Interactive Hardware Observatory & Technical Guides

- **[Interactive QB2 Hardware & 4-Model Observatory (Live Web)](https://tech.overtimeworks.kr/qb2/)** — 4-level zoom animated hardware simulator (Chassis/Thermal → 4-Model Flow → `17×12` NoC Floorplan → Tensix 5-RISC-V Pipeline), Roofline & 1M Indexer Playground, `EN / KO / JA / ZH` (source in [`site/`](./site/index.html))
- **[Complete 6-Layer QB2 Hardware Teardown (English — Default)](./hardware/qb2-complete-hardware-analysis.md)** · [한국어](./i18n/ko/qb2-complete-hardware-analysis.md) · [日本語](./i18n/ja/qb2-complete-hardware-analysis.md) · [中文](./i18n/zh/qb2-complete-hardware-analysis.md)
- **[Mathematical Foundations & Bare-Metal Engineering Guide (English — Default)](./docs/math_and_engineering_guide.md)** · [한국어](./i18n/ko/math_and_engineering_guide.md) · [日本語](./i18n/ja/math_and_engineering_guide.md) · [中文](./i18n/zh/math_and_engineering_guide.md)
  - Blackhole Roofline physics & `TP=4` vs `DP=4` parallelism proofs
  - Hardware-native `BFP2_b`/`BFP4_b`/`BFP8_b`, non-uniform GSQ-RCO quantization, and Zero Double-Quantization
  - Zero-PCIe single-doorbell execution & 8-link Ethernet Ring `BFP8_b` All-Reduce
  - Exact lossless Speculative Decoding proof, Tree-DFlash-2 & Prompt Lookup (PLD)
  - 1M-context attention & breaking the $O(T^2)$ indexer wall (`tt-lab` Min-Heap/`strip_max` + `bh-gsq-tp4` M9→M12)
  - Hierarchical Prefix KV cache, preemptive `SmartScheduler`, 0-VRAM CPU Vision, DiT mixed-precision & silicon safety invariants

- **[Blackhole-Native GSQ-RCO Principles & 100% QB2-Standalone Cross-Architecture Validation](./models/minicpm5-15b-a2.5b/reports/minicpm5_standalone_qb2_gsq_rco_report.md)** — Mathematical Rate-Distortion + MCKP foundations (zero RL, zero ISTA, zero NVIDIA GPU), `Qwen4-35B-A3B` vs `MiniCPM5-15B-A2.5B` causal Hyper-Connection ablation, and real 4× Blackhole P300c silicon validation (`PPL R² = 0.99992`, `KL R² = 0.99984`).
- **[Automatic Blackhole-Native GSQ-RCO Finder (`tools/blackhole-gsq-rco-auto/`)](./tools/blackhole-gsq-rco-auto/README.md)** — Standalone, model-agnostic CLI (`bh-rco-auto`) + bit-exact OpenMP C++20 6-format Blackhole quantizer (`0%` NVIDIA required, optional Triton CUDA), silicon-anchored 4× P300c latency model, exact Rate-Distortion MCKP solver, and verified Qwen4 / MiniCPM5 allocation presets.

---

## Model Router

| Model Family | Local Route | Modality | Context | Published HF Packages | Best Verified QB2 Silicon Result |
|---|---|---|---:|---:|---|
| **Hy4.1-flash (220B MoE)** | [models/hy4.1-flash-220b/](./models/hy4.1-flash-220b/README.md) | Text + Vision | **2×256K** / 1M | 1 | **V4 (`sweet_v3`, live default, `93.04 GiB`, `0 BFP2`)**: **`119.6 t/s` mean (`181.6` Py / `144.3` JSON / `119.3` Math, `84.0%` BW)** · `62.6` plain · `B=2` **`209.7 t/s`** · `5/5 EXACT` · `32K/128K` `196/207 ms` · Vision `EXACT` · **V2 (`sweet_v2`)**: AIME25 `100.0%` · GPQA `96.0%` · ARC-C `97.99%` · KMMLU `70.89% / 73.33%` |
| **QB2 4× 1-Chip P150 Studio (`studio-4x1`)** | [models/qb2-studio-4x1/](./models/qb2-studio-4x1/README.md) | 3× LLM + Video/Audio | 256K–**1M** | 4× 1-chip | **64s 4-Chip Full-Load (`overlap=1.000`, `<0.25%` contention, `50.98°C` / `442 W`)**: **`274.88 t/s`** agg LLM (`Muse 30B` `92%` BW + `Qwen4 35B` `97.3%` peak LMHead / `280.7` Code + `MiniCPM5 15B` `147.4` B1 / **`900.2` B16**) + **`MiniMax-H3` `1344×768×73f` `63.1 s` (`-21.8%`)** |
| **Muse-Glimmer-1.5-30B** | [models/muse-glimmer-1.5-30b/](./models/muse-glimmer-1.5-30b/README.md) | Text + Vision / Video | 32K / **1M** | 2 | **KMMLU CoT `77.78%`** (`orig_rco_hq`, **`809.5 tok/s`**) · Peak **`1,078.4 tok/s`** (`orig_bfp4`) · TTNN B=32 **`1,115.8 tok/s`** |
| **DeepSeek-V4.1-Flash-1214 (748.5B MoE)** | [models/deepseek-v4.1-flash-1214/](./models/deepseek-v4.1-flash-1214/README.md) | Text + Vision | **1M** | 1 | **`116.2 avg / 150.9 peak tok/s`** · 100% GDDR6 (`123 GiB`, `0` CPU experts) · 1M Warm **`129 ms`** · 1M Needle **4/4** |
| **Qwen4-35B-A3B** | [models/qwen4-35b-a3b/](./models/qwen4-35b-a3b/README.md) | Text + Vision | 32K–**1M** | 4 | **`448.2 avg / 668.8 peak tok/s`** (`tt-lab` `IQ3_XXS`) · 1M Cold **`58.35s`** / Warm **`1.83s`** · GSM8K **98–99%** · Phase C Real Silicon: **`bh_hw_4.8` `511.7 tok/s` peak DFlash-2** (`R²=0.9995`, `-27.36%` real KL vs ISTA) |
| **MiniCPM5-15B-A2.5B** | [models/minicpm5-15b-a2.5b/](./models/minicpm5-15b-a2.5b/README.md) | Text (MoE Validation) | 100% QB2-Standalone | — *(study)* | **Zero NVIDIA / Zero ISTA · All 6 Real HW Formats**: `PPL R²=0.99992` · `KL R²=0.99984` · `bh_hw_4.8` **`-80.8%` KL** & **`4.19×`** faster than on-chip `BH-IQ3` · `bh_mem_3.5` **`-69.98%` KL & `36.6×` better KO PPL** |
| **MiniMax-H3** | [models/minimax-h3/](./models/minimax-h3/README.md) | Video + Audio DiT | `1344×768` · ≤739f | 1 | Warm **`48.89s` (`1.58×`)** · Cold **`48.98s` (`2.15×`)** · Boot `101.3s` · Chained I2V `370f` & `ref2va` |
| *Add a new model* | [models/_template/](./models/_template/README.md) | — | — | — | Drop-in scaffold for future Tenstorrent QB2 models |

---

## Complete Tenstorrent / QB2 Hugging Face Catalog (`yunsooJ`)

All **9** public Tenstorrent QuietBox Blackhole (`p300x2` / 4× Blackhole P300c) repositories under [`huggingface.co/yunsooJ`](https://huggingface.co/yunsooJ):

| # | Hugging Face Repository | Model Route | Runtime / Kind | Precision / Features | Updated |
|---:|---|---|---|---|---|
| 1 | [yunsooJ/hy4.1-flash-220b-gsq-rco-qb2](https://huggingface.co/yunsooJ/hy4.1-flash-220b-gsq-rco-qb2) | [hy4.1-flash-220b](./models/hy4.1-flash-220b/README.md) | `bh-hy4-v4` Zero-PCIe C++20 (`http-server`, schema 5.1, catalog listed, `fa5745b`) | V4 Default `orig_rco_hq_sweet_v3` (`93.04 GiB`, `0 BFP2`, Dual `2×256K`, 1-doorbell Engram & DFly2.1 `--dfly-conf 0.60`, `119.6 t/s` mean / `181.6` Py / `209.7` `B=2`, `EXACT` Vision) + optional `sweet_v2` (4 profiles) | 2027-01-02 |
| 2 | [yunsooJ/muse-glimmer-1.5-30b-qb2](https://huggingface.co/yunsooJ/muse-glimmer-1.5-30b-qb2) | [muse-glimmer-1.5-30b](./models/muse-glimmer-1.5-30b/README.md) | `bh-muse-1k` Zero-PCIe C++20 (`http-server`, schema 5.1) | Original BF16 → `orig_rco_hq` (`5.51 GB/die`), `orig_bfp4` (`4.20 GB/die`), DFlash-2, 0-VRAM Vision | 2026-12-28 |
| 3 | [yunsooJ/muse-glimmer-1.5-30b-tenstorrent-uncensored-qb2](https://huggingface.co/yunsooJ/muse-glimmer-1.5-30b-tenstorrent-uncensored-qb2) | [muse-glimmer-1.5-30b](./models/muse-glimmer-1.5-30b/README.md) | `vllm-plugin` / TTNN 4-Chip (schema 5.1) | `multi-agent-256k` (`2.36M` KV) & `long-context-1m`, Banked DFlash-2, Image & Video Vision | 2026-12-28 |
| 4 | [yunsooJ/DeepSeek-V4.1-Flash-1214-GSQ-RCO-QB2](https://huggingface.co/yunsooJ/DeepSeek-V4.1-Flash-1214-GSQ-RCO-QB2) | [deepseek-v4.1-flash-1214](./models/deepseek-v4.1-flash-1214/README.md) | `bh-gsq-tp4` v6.2 (`http-server`, schema 5.1) | 748.5B MoE `IQ1_M` (`123 GiB`) + Engram `IQ4_NL` + DSpark-3 `MXFP4` + `mmproj-Q8_0`, 1M + Smart Queue | 2026-12-26 |
| 5 | [yunsooJ/Qwen4-35B-A3B-SC117-GSQ-RCO-QB2](https://huggingface.co/yunsooJ/Qwen4-35B-A3B-SC117-GSQ-RCO-QB2) | [qwen4-35b-a3b](./models/qwen4-35b-a3b/README.md) | `tt-lab` (`b1-extreme`, `http-server`, schema 5.1) | SC117 `IQ3_XXS` + Multilingual-Fix LoRA v3.2, 1M Cold `58.35s` / Warm `1.83s`, Native Vision | 2026-12-13 |
| 6 | [yunsooJ/Qwen4-35B-A3B-SC117-BF16-F3-QB2](https://huggingface.co/yunsooJ/Qwen4-35B-A3B-SC117-BF16-F3-QB2) | [qwen4-35b-a3b](./models/qwen4-35b-a3b/README.md) | `tt-lab` (`http-server`, schema 5.1) | Lossless BF16 + P3-LoRA + LoRA v3.2, F3 HiFi2 + DFlash-2 `--lm-head bf16`, 1M + 0-MiB Vision | 2026-12-13 |
| 7 | [yunsooJ/Qwen4-35B-A3B-FP8](https://huggingface.co/yunsooJ/Qwen4-35B-A3B-FP8) | [qwen4-35b-a3b](./models/qwen4-35b-a3b/README.md) | `tt-metal` / TTNN (`http-server`) | FP8 (`60.2 GB`), `96/96` bit-exact BF16 greedy gate, MTP-4 up to `121.2 tok/s`, 32K/256K/1M | 2026-12-06 |
| 8 | [yunsooJ/qwen4-35b-a3b-tenstorrent-qb2](https://huggingface.co/yunsooJ/qwen4-35b-a3b-tenstorrent-qb2) | [qwen4-35b-a3b](./models/qwen4-35b-a3b/README.md) | `vLLM 0.31.0` + Custom C++ Tensix Kernels | 30× GDN `ttnn.generic_op` + B3 Sparse 1M (`213.94 tok/s` peak, `B=32 759.4 tok/s`) | 2026-12-04 |
| 9 | [yunsooJ/minimax-h3-tenstorrent-qb2-opt](https://huggingface.co/yunsooJ/minimax-h3-tenstorrent-qb2-opt) | [minimax-h3](./models/minimax-h3/README.md) | `tt-metal` / `tt-dit` (Arm I Champion overlays) | `1344×768` DiT LoFi + HiFi2 SDPA, 4-Model Co-Resident (`75.7 GB` cache), `t2va`/`fl2va`/`ref2va` | 2026-12-03 |

---

## Cross-Model Silicon Summary

Full cross-model breakdowns: [benchmarks/QB2_Hy4_and_Qwen4_GSQ_RCO_Report_2027-01-01.md](./benchmarks/QB2_Hy4_and_Qwen4_GSQ_RCO_Report_2027-01-01.md) · [benchmarks/QB2_Unified_Benchmark_Report_2026-12-29.md](./benchmarks/QB2_Unified_Benchmark_Report_2026-12-29.md)

| Model | Preset / Engine | Memory / Die | Decode / Peak | Prefill / TTFT | Accuracy & Quality Gate |
|---|---|---:|---|---|---|
| **Hy4.1-flash (220B MoE)** *(V4 live)* | `bh-hy4-v4` `orig_rco_hq_sweet_v3` | **23.26 GiB** (`31.75 GiB/die` w/ `2×256K` + `embed`) | **`119.6` mean / `181.6` Py / `209.7` `B=2`** (`62.6` AR, `84.0%` BW) | `32K/128K` Warm **`196 / 207 ms`** (`118 / 114 t/s`) · `256K` `350 ms / 1.01 s` | **`5/5 EXACT` · Math `10/10` · Py `6/6` · Vision `EXACT`** · `0` Hanzi · `39.57°C / 251 W` |
| **Hy4.1-flash (220B MoE)** *(V2 preset)* | `bh-hy4` `orig_rco_hq_sweet_v2` | **26.92 GiB** (`114.42 GiB` w/ `1×128K` KV) | **`85.5 avg / 123.8 peak tok/s`** (`B=1` `5L DFly2.1`) | 4K/32K/128K Warm **`0.38 / 0.62 / 1.77 s`** | **AIME25 `100%` · GPQA `96%` · ARC-C `97.99%`** · KMMLU Direct `70.89%` / HARD CoT `73.33%` |
| **QB2 4× 1-Chip Studio (`studio-4x1`)** | 4× P150-equiv (`Muse` + `Qwen4` + `MiniCPM5` + `MiniMax-H3`) | `18.5 / 19.3 / 8.2 / 31.9 GiB` (1 chip ea) | **`274.88 t/s` agg LLM** (`900.2` CPM5 B16 · `280.7` Q4 Code) + **`63.1 s` 73f DiT** | `<0.25%` LLM & `+0.14%` DiT 4-chip contention | **`12/12` Quality · `0` Hanzi · `4/4` CPM5 Oracle** · `50.98°C / 442 W` (`overlap=1.000`) |
| **Muse-Glimmer-1.5-30B** | `bh-muse-1k` `orig_rco_hq` | **5.51 GB** | `81–156` B=1 · **`809.5 tok/s`** B=2 PLD | `52.2 ms` TTFT | **KMMLU CoT `77.78%`** (`350/450`) · KO_20 `75.0%` · 0-VRAM Vision |
| **Muse-Glimmer-1.5-30B** | `bh-muse-1k` `orig_bfp4` | **4.20 GB** | `87–175` B=1 · **`1,078.4 tok/s`** B=2 peak | `~50 ms` TTFT | KMMLU CoT `73.11%` · 100% Lossless Verification |
| **Muse-Glimmer-1.5-30B** | `vllm-plugin` `multi-agent-256k` / `1m` | 14.86 GB KV | `102.9–205.2` B=1 · **`1,115.8 tok/s`** B=32 | `163.7 ms` (13K warm) | 64K Needle 100% · OpenCode `95/100` · Video 3-Scene `2.38s` |
| **DeepSeek-V4.1-Flash-1214** | `bh-gsq-tp4` v6.2 `IQ1_M` | ~30.8 GB (`123 GiB` total) | **`116.2 avg / 150.9 peak tok/s`** | 64K `62s` · **1M Warm `129 ms`** | **1M Needle 4/4** · Core-7 `7/7` · 0-VRAM Vision `1.80s` |
| **Qwen4-35B-A3B** | `tt-lab` `bh_hw_4.8` (Phase C Pure BF16) | `6.20 GiB` (`24.78 GiB` total) | **`280.1 B=1` · `511.7 tok/s` peak DFlash-2** | `12.55 ms/pass` peak (`38.8°C`) | **`R²=0.9995`** sim-to-silicon · **`PPL 3.979`** · `-27.36%` real KL vs ISTA (`0` Hanzi collapse) |
| **Qwen4-35B-A3B** | `tt-lab` `SC117-GSQ-RCO` (`IQ3_XXS`) | ~4.5 GB experts | **`448.2 avg / 668.8 peak tok/s`** | **1M Cold `58.35s`** · **Warm `1.83s`** | **GSM8K 98–99%** · Vision 5/5 · 16 concurrent HTTP 200 |
| **Qwen4-35B-A3B** | `tt-lab` `SC117-BF16-F3` (`BF16`) | `2.6 GB/ch` | **`453.1 tok/s`** (Python DFlash-2 BF16) | 1M context fit | Lossless BF16 + P3-LoRA + Multilingual-Fix v3.2 |
| **MiniCPM5-15B-A2.5B** *(standalone study)* | `bh-hy4` FW `bh_hw_4.8` (Zero NVIDIA/ISTA) | `2.08 GiB` (`8.33 GiB` total) | **`73.8 avg / 80.0 peak tok/s`** (`4.19×` vs real `BH-IQ3`) | Peak `37.65°C` · `0` new FW | **`PPL R²=0.99992` · `KL R²=0.99984`** · **`-80.8%` KL** vs uniform · `bh_mem_3.5` **`36.6×` better KO PPL** |
| **MiniMax-H3 (Video DiT)** | `tt-dit` Arm I (`1344×768`, 4-step) | `75.7 GB` cache | Warm **`48.89s`** (`1.58×`) | Cold **`48.98s`** (`2.15×`) · Boot `101.3s` | `fl2va` PSNR `34.23 dB` / PCC `0.9975` · Zero-OOM up to `739f` |

---

## Hardware Setup & Operations

- [hardware/qb2-setup.md](./hardware/qb2-setup.md) — QuietBox Blackhole (`2× P300c`) architecture, `tt-smi -r 0,1,2,3` reset discipline, `tt-model-manager` deployment, systemd service setup, and thermal targets.

---

## Adding a New Model

1. Copy [`models/_template/`](./models/_template/README.md) to `models/<new-model-slug>/`.
2. Add `README.md` (with Hugging Face link, runtime/preset specs, and silicon table), plus `logs/`, `reports/`, and sanitized JSON files in `receipts/`.
3. Add one route row to the **Model Router** and **Hugging Face Catalog** tables in this `README.md`.

---

## License

- **Repository notes, setup guides, benchmark logs & receipts**: Licensed under the **Apache License 2.0** (see [LICENSE](./LICENSE)), matching the Tenstorrent `tt-metal` / `tt-model-manager` ecosystem.
- **Referenced models, weights & Hugging Face packages**: No model weights are redistributed in this repository. Each referenced model and Hugging Face runtime package follows its **respective upstream model license** (e.g., Tencent Hy License v1.0, Muse-Glimmer / Meta, DeepSeek, Qwen, MiniMax, ISTA-DASLab).

