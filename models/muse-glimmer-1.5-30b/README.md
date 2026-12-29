# Muse-Glimmer-1.5-30B on Tenstorrent QuietBox Blackhole (QB2)

[← Back to Root Router](../../README.md)

## Hugging Face Packages (`yunsooJ`)

| Package | Engine / Kind | Key Features |
|---|---|---|
| **[yunsooJ/muse-glimmer-1.5-30b-qb2](https://huggingface.co/yunsooJ/muse-glimmer-1.5-30b-qb2)** *(live)* | `bh-muse-1k` Zero-PCIe C++20 (`http-server`, schema 5.1) | Direct original BF16 → `orig_rco_hq` (`5.51 GB/die`) / `orig_bfp4` (`4.20 GB/die`), 8-link ETH Ring, on-chip 5L DFlash-2 + Tree-2×24, 0-VRAM CPU Vision |
| **[yunsooJ/muse-glimmer-1.5-30b-tenstorrent-uncensored-qb2](https://huggingface.co/yunsooJ/muse-glimmer-1.5-30b-tenstorrent-uncensored-qb2)** | `vllm-plugin` / TTNN 4-Chip (schema 5.1) | `multi-agent-256k` (`2.36M` hybrid KV, 32 seqs) & `long-context-1m` (`1,048,576` ctx + Native Video), Banked DFlash-2, resumed-prefill warmup (`163.7 ms` 13K TTFT) |

---

## 1. Zero-PCIe Bare-Metal Engine (`bh-muse-1k`) — 4-Preset Comparison

Same-protocol 4× Blackhole P300c silicon benchmarks (`KMMLU CoT`: 45 subjects × 10 = 450q, 0-shot, `effort=low`, `max_tokens=1024`; `KO_20`: 20 prompts, `512t`):

| Preset | Memory / Die | Weight Quantization (Zero Double-Quant) | KMMLU CoT (450q) | STEM | Applied | HUMSS | Other | KMMLU-Hard CoT | KO_20 | B2-KO-3 (JSON PLD B=2) | KMMLU Eff. TPS |
|---|---:|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| **`orig_rco_hq`** *(live)* | **5.51 GB** | RCO Top-159 `BFP8_b` + 215 `BFP4_b` (`avg_cos=0.9964`) | **77.78%** (`350/450`) | 78.42% | 74.55% | **80.00%** | **76.67%** | 66.67% | **75.0%** (`15/20`) | **809.5 tok/s** | **192.7 tok/s** |
| **`orig_rco_hq_lmbfp8`** *(A/B)* | 5.68 GB | `orig_rco_hq` + `lm_head` 10 shards `BFP8_b` (`cos=0.99997`) | 77.56% (`349/450`, 100% parse) | 77.89% | **77.27%** | 79.17% | 70.00% | — | **75.0%** (`15/20`) | 801.4 tok/s | 191.5 tok/s |
| **`orig_bf16`** *(ref)* | 14.15 GB | All 52L 312 runs RAW `BF16` (`avg_cos=0.999998`) | 76.00% (`342/450`) | **78.95%** | 71.82% | 75.00% | **76.67%** | **68.44%** | — | 565.1 tok/s | 127.9 tok/s |
| **`orig_bfp4`** *(fastest)* | **4.20 GB** | All 52L `BFP4_b` + K/V `BFP8_b` (`avg_cos=0.9947`) | 73.11% (`329/450`) | 78.42% | 72.73% | 66.67% | 66.67% | 64.00% | — | **888.9 tok/s** (bare-metal peak **1,078.4**) | **209.0 tok/s** |

- **0-VRAM CPU Vision (`:8019`)**: `0 B` Blackhole GDDR6 overhead; OCR + Shapes + Multi-turn Korean + 2-Image 4/4 PASS (`1.27s`).
- **Thermal & Integrity**: `46.8–50.7°C` sustained across 450q, `0/480` canary/ETH errors, 100% lossless verification.

---

## 2. TTNN / `vllm-plugin` 1M & Multi-Agent Engine (`muse-glimmer-1.5-30b-tenstorrent-uncensored-qb2`)

| Profile / Workload | Concurrency | TTFT | Prefill | Decode | Quality / Notes |
|---|---:|---:|---:|---:|---|
| `multi-agent-256k` (warm 13K, 1×16 DFlash-2) | B=1 | `163.7 ms` | `6,575 tok/s` | `102.9–205.2 tok/s` | `2.36M` hybrid KV (`SWA BFP4_B` + `NoPE BFP8_B`) |
| `multi-agent-256k` (Fused Turbo) | B=2 / B=3 / B=4 | `279.6–357.2 ms` | `6,575 tok/s` | `167.0 / 227.5 / 266.0 tok/s` | Banked DFlash-2 |
| `multi-agent-256k` (High Concurrency) | B=8 / B=16 / B=32 | — | — | `337.6 / 613.5 / 1,115.8 tok/s` | `733.1` wall tok/s @ B=32 |
| `long-context-1m` (64K Needle & Video) | B=1 | Video 3-Scene `2.38s` | `2,605 tok/s` | — | 64K Needle 100% (`ALPHA-7391-ZETA`) · OpenCode `95/100` |

---

## Logs, Reports & Receipts

- **Detailed 45-Subject Report**: [reports/muse_glimmer_15_qb2_benchmark_report.md](./reports/muse_glimmer_15_qb2_benchmark_report.md)
- **Engineering Logs**:
  1. [logs/01_b2_1k_plan.md](./logs/01_b2_1k_plan.md) — Batch-2 1,000 tok/s architecture plan
  2. [logs/02_zero_pcie_500tps_plan.md](./logs/02_zero_pcie_500tps_plan.md) — Zero-PCIe 4-die Blackhole engine plan (M0–M5)
  3. [logs/03_lmhead_bfp4_vs_bfp8_ab.md](./logs/03_lmhead_bfp4_vs_bfp8_ab.md) — `orig_rco_hq` `lm_head` BFP4 vs BFP8 full silicon A/B
- **Raw Silicon Receipts (`receipts/`, 20 JSON files)**:
  - `kmmlu_{bf16,rco_hq,eval}_result.json`, `kmmlu_cot_{bf16,rco_hq,rco_hq_lmbfp8,eval}_result.json`
  - `kmmlu_hard_{bf16,rco_hq,eval}_result.json`, `kmmlu_hard_cot_{bf16,rco_hq,eval}_result.json`
  - `ko_20_qb2_{rco_hq,rco_hq_lmbfp8}_result.json`, `korean_bench_{bf16,rco_hq,rco_hq_lmbfp8}_result.json`
  - `m0_m5_zero_pcie_receipt.json`
