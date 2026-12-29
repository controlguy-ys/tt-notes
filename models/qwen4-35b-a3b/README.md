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

## Reports & Receipts

- **Interactive Report**: [reports/Tenstorrent_QB2_tt-lab_1M_Prefill_Optimization.html](./reports/Tenstorrent_QB2_tt-lab_1M_Prefill_Optimization.html)
- **Raw Silicon Receipts (`receipts/`, 12 JSON files)**:
  - `b1_extreme_multiuser_3b8cc5d.json`, `bf16_f3_dflash16_live_receipt.json`
  - `s1_base_F5_4096_1100.json`, `s3b_heap512_slab56_F5_4096.json`, `s3c_F5_7680_1100.json`
  - `s4_F5_7680_1300.json`, `s4_F7_7680_1300.json`, `s4b_blk4_F7_7680_1300.json`, `s5_prefix_cache.json`
  - `gsm8k_100_ista_iq3xxs.json`, `gsm8k_100_sc117_iq3xxs_pre_lora.json`, `gsm8k_100_sc117_iq3xxs_lora_v32.json`
