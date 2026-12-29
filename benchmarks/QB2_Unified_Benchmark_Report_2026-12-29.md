# Tenstorrent QuietBox Blackhole (QB2) Unified Silicon Benchmark Report (2026-12-29)

[← Back to Root Router](../README.md)

> **Hardware**: Tenstorrent QuietBox Blackhole (**2× P300c / 4 Blackhole dies**, 480 Tensix cores, **128 GB GDDR6**, 8-link Ethernet Ring)
> **Verification Standard**: Every figure below is measured on real 4× Blackhole silicon and backed by raw JSON receipts under `models/<model>/receipts/`.

---

## 1. Muse-Glimmer-1.5-30B Zero-PCIe 4-Preset Comparison (`bh-muse-1k`)

Model hub: [`models/muse-glimmer-1.5-30b/`](../models/muse-glimmer-1.5-30b/README.md)

| Preset | Memory / Die | Weight Quantization (Zero Double-Quant) | KMMLU CoT (450q) | STEM | Applied | HUMSS | Other | KMMLU-Hard CoT | KO_20 (512t) | B2-KO-3 (JSON PLD B=2) | KMMLU Eff. TPS |
|---|---:|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| **`orig_rco_hq`** *(live)* | **5.51 GB** | RCO Top-159 runs `BFP8_b` + 215 runs `BFP4_b` (`avg_cos=0.9964`) | **77.78%** (`350/450`) | 78.42% | 74.55% | **80.00%** | **76.67%** | 66.67% | **75.0%** (`15/20`) | **809.5 tok/s** | **192.7 tok/s** |
| **`orig_rco_hq_lmbfp8`** *(A/B)* | 5.68 GB | `orig_rco_hq` + `lm_head` 10 shards `BFP8_b` (`cos=0.99997`) | **77.56%** (`349/450`, 100% parse) | 77.89% | **77.27%** | 79.17% | 70.00% | — | **75.0%** (`15/20`) | 801.4 tok/s | 191.5 tok/s |
| **`orig_bf16`** *(reference)* | 14.15 GB | All 52 layers (312 runs) RAW `BF16` (`avg_cos=0.999998`) | **76.00%** (`342/450`) | **78.95%** | 71.82% | 75.00% | **76.67%** | **68.44%** | — | 565.1 tok/s | 127.9 tok/s |
| **`orig_bfp4`** *(fastest)* | **4.20 GB** | All 52 layers `BFP4_b` + K/V `BFP8_b` (`avg_cos=0.9947`) | **73.11%** (`329/450`) | 78.42% | 72.73% | 66.67% | 66.67% | 64.00% | — | **888.9 tok/s** (peak **1,078.4**) | **209.0 tok/s** |

- **0-VRAM CPU Vision (`:8019`)**: `0 B` additional Blackhole GDDR6 overhead; BF16 patch embeddings stream directly into the 4-die text engine (`1.27s`, OCR + Shapes + Multi-turn + 2-Image 4/4 PASS).
- **Thermal & Silicon Health**: `46.8–50.7°C` sustained across 450q, `0/480` stack canary errors, `0` Ethernet retrains, 100% lossless speculative verification.

---

## 2. QB2 Multi-Model Silicon Benchmark Archive (2026-08 – 2026-12-29)

| Model (Local Route) | Engine / Runtime | Context & Quantization | Decode / Peak Throughput | Prefill / TTFT | Quality & Verification | Hugging Face |
|---|---|---|---|---|---|---|
| [Muse-Glimmer-1.5-30B](../models/muse-glimmer-1.5-30b/README.md) (Zero-PCIe) | `bh-muse-1k` C++20 | 32K · `orig_rco_hq` / `orig_bfp4` | **809.5** / **1,078.4 peak tok/s** | B=1 TTFT `52.2 ms` | **KMMLU CoT 77.78%** · KO_20 75% · Vision 0-VRAM | [muse-glimmer-1.5-30b-qb2](https://huggingface.co/yunsooJ/muse-glimmer-1.5-30b-qb2) |
| [Muse-Glimmer-1.5-30B](../models/muse-glimmer-1.5-30b/README.md) (TTNN) | `vllm-plugin` 4-Chip | **1M** / 256K (`2.36M` hybrid KV) | `102.9–205.2` B=1 · **1,115.8 B=32** | 13K Warm `163.7 ms` · Video `2.38s` | 64K Needle 100% · OpenCode `95/100` | [muse-glimmer-1.5-30b-tenstorrent-uncensored-qb2](https://huggingface.co/yunsooJ/muse-glimmer-1.5-30b-tenstorrent-uncensored-qb2) |
| [DeepSeek-V4.1-Flash-1214](../models/deepseek-v4.1-flash-1214/README.md) (748.5B MoE) | `bh-gsq-tp4` v6.2 + Smart Queue | **1M** · `IQ1_M` (`123 GiB`, 100% GDDR6) | **116.2 avg / 150.9 peak tok/s** | 64K `62s` · **1M Warm `129 ms`** | **1M Needle 4/4** · Core-7 `7/7` · Vision `1.80s` | [DeepSeek-V4.1-Flash-1214-GSQ-RCO-QB2](https://huggingface.co/yunsooJ/DeepSeek-V4.1-Flash-1214-GSQ-RCO-QB2) |
| [Qwen4-35B-A3B](../models/qwen4-35b-a3b/README.md) (`SC117-GSQ-RCO`) | `tt-lab` `b1-extreme` | **1M** · `IQ3_XXS` + LoRA v3.2 | **448.2 avg / 668.8 peak tok/s** | **1M Cold `58.35s`** · **Warm `1.83s`** | **GSM8K 98–99%** · Vision 5/5 · 16 concurrent HTTP 200 | [Qwen4-35B-A3B-SC117-GSQ-RCO-QB2](https://huggingface.co/yunsooJ/Qwen4-35B-A3B-SC117-GSQ-RCO-QB2) |
| [Qwen4-35B-A3B](../models/qwen4-35b-a3b/README.md) (`SC117-BF16-F3`) | `tt-lab` `F3` HiFi2 | **1M** · Lossless BF16 + DFlash-2 BF16 | **453.1 tok/s** (Python codegen) | `2,600 MiB/ch` (`1,480 MiB/ch` free) | Lossless BF16 + P3-LoRA + 0-MiB Vision | [Qwen4-35B-A3B-SC117-BF16-F3-QB2](https://huggingface.co/yunsooJ/Qwen4-35B-A3B-SC117-BF16-F3-QB2) |
| [Qwen4-35B-A3B](../models/qwen4-35b-a3b/README.md) (`FP8` / `vLLM`) | `tt-metal` / `vLLM 0.31.0` | FP8 (`60.2 GB`) / Custom GDN C++ | `104.5–121.2` (FP8 MTP-4) · **759.4 B=32** | 1M peak `213.94 tok/s` (`1,036 t/s` pf) | `96/96` bit-exact BF16 gate · 1M 50% Needle PASS | [Qwen4-35B-A3B-FP8](https://huggingface.co/yunsooJ/Qwen4-35B-A3B-FP8) · [qwen4-35b-a3b-tenstorrent-qb2](https://huggingface.co/yunsooJ/qwen4-35b-a3b-tenstorrent-qb2) |
| [MiniMax-H3](../models/minimax-h3/README.md) (Video DiT) | `tt-dit` Arm I | `1344×768` · `75.7 GB` cache · ≤739f | Warm **48.89s (1.58×)** | Cold **48.98s (2.15×)** · Boot `101.3s` | `fl2va` PSNR `34.23 dB` · Zero-OOM (`+4.14 GB`) | [minimax-h3-tenstorrent-qb2-opt](https://huggingface.co/yunsooJ/minimax-h3-tenstorrent-qb2-opt) |
