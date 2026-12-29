# MiniMax-H3 (Video + Audio DiT) on Tenstorrent QuietBox Blackhole (QB2)

[← Back to Root Router](../../README.md)

## Hugging Face Package (`yunsooJ`)

| Package | Engine / Runtime | Architecture & Tuning |
|---|---|---|
| **[yunsooJ/minimax-h3-tenstorrent-qb2-opt](https://huggingface.co/yunsooJ/minimax-h3-tenstorrent-qb2-opt)** | `tt-metal` / `tt-dit` (Arm I Champion overlays, `1×4` TP=4 / SP=1 mesh) | DiT `LoFi` Linear + `HiFi2` SDPA + `11×10` Matmul Sweep + 4-Model Co-Resident Qwen3-VL-32B `BFP8` + Smart VAE Eviction (`75.7 GB` cache vs `115 GB` official) |

---

## Verified 4× Blackhole Silicon Benchmarks (`1344×768`, 4-Step)

Direct comparison against official `jashansinghTT/minimax-h3-blackhole` on identical QuietBox 2 (`p300x2`) hardware:

| Metric / Workflow | Official Baseline (`p300x2`) | **Arm I Champion (`yunsooJ`)** | Improvement |
|---|---:|---:|---|
| **Warm E2E (`t2va`, 5.2s / 124f)** | `76.9–77.7s` (`74.57s` same QB2) | **`48.89s`** | **`-37%` (`1.58×` faster)** |
| **Cold E2E (first uncached prompt)** | `105.49s` | **`48.98s`** | **`-53.6%` (`2.15×` faster)** |
| **Warm E2E (`fl2va` I2V, 5.2s)** | `81.1s` | **`~57.5s/seg`** (First+Last `62.85s`) | **`-29%` (`1.41×` faster)** |
| **Boot to Ready (warm weight cache)** | `160s` (cold boot `578s`) | **`101.3s`** | **`-36.7%` (`1.58×` faster, `5.7×` vs cold)** |
| **Weight Cache Footprint (`p300x2`)** | `115 GB` | **`75.7 GB`** | **`-39.3 GB`** (`+4.14 GB` Zero-OOM headroom) |
| **First-Frame Fidelity (`fl2va`)** | PSNR `34.0 dB` / PCC `0.9955` | **PSNR `34.23 dB` / PCC `0.9975`** | Equal or better (kept SDPA `HiFi2`) |
| **Extended Chained Workflows** | 124f (`5.2s`) single-shot | Single-shot **`243f` (`10.14s`)** · Chained `fl2va` **`370f` (`15.4s`, `172.62s`)** · Chained `ref2va` up to **`739f`** (`30.8s`) | Full Omni-Reference (`ref2va`, `58.88s` warm) |

---

## Receipts

- `receipts/arm_h_benchmark_report.json` — Co-resident 4-model benchmark report on 4× Blackhole P300c.
