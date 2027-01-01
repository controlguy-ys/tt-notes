# Log 01 — Direct BF16 GSQ-RCO Packer (`orig_rco_hq_sweet_v2`) & Zero-VRAM Engram Placement

[← Back to Hy4.1-flash Hub](../README.md) · [Next: Log 02 — Bare-Metal Firmware & SWA-1024 →](./02_bare_metal_fw_turbo_swa1024.md)

> **Milestone**: Fit the entire 220B `tencent/Hy4.1-flash` text backbone, 41×512E LatentMoE, and 5-layer DFly2.1 speculative drafter directly from raw BF16 Safetensors into `114.42 / 115.0 GiB` Blackhole GDDR6 with **zero double-quantization**, **zero `BFP2`**, **zero `IQ3`**, and **0 MiB GDDR6** for the 126.7 GB Engram N-gram tables.
> **Primary Receipts**: [`gate1_packer_sweet_v2_receipt.json`](../receipts/gate1_packer_sweet_v2_receipt.json), [`gate3_sweet_baseline_receipt.json`](../receipts/gate3_sweet_baseline_receipt.json), [`gate3_parity_receipt.json`](../receipts/gate3_parity_receipt.json)

---

## 1. Model Anatomy & Memory Challenge

`tencent/Hy4.1-flash` (rev `e08355106a4203e212bc512c809912a28d2509ff`, 132 BF16 Safetensors shards, `440.53 GB` raw tensor bytes) combines six distinct architectural subsystems:

| Subsystem | Layer Coverage | Parameters / Size (BF16) | Placement on QuietBox 2 |
|---|---|---:|---|
| **Dense + Hybrid Attention (12 Sparse MLA + 30 SWA-1024)** | 42 layers (`L00..L41`) | `~8.6 GiB` packed (`2.161 GiB/chip`) | 100% Blackhole GDDR6 (`BFP8_b`, 0-cycle HW UNPACR) |
| **LatentMoE (`512` routed experts, Top-16 active)** | 41 MoE layers (`L01..L41`) | `~98.09 GiB` packed (`24.521 GiB/chip`) | 100% Blackhole GDDR6 (`BFP8_b` + `BFP4_b gsq_opt`, `0 BFP2`) |
| **5-Layer DFly2.1 Speculative Drafter** | 5 layers (`shard 00132`, 91 tensors) | `0.935 GiB` packed (`0.234 GiB/chip`) | 100% Blackhole GDDR6 (`BFP8_b`) |
| **4× Engram N-Gram Tables** | `L1, L11, L21, L31` | `126.72 GB` (`4 × 31.68 GB` BF16) | **0 MiB GDDR6** — direct read-only `mmap` from HF shards (`00102`, `00072`, `00040`, `00001`) |
| **Host Tensors (Embeddings, Norms, iHC Scales)** | Global | `453.7 MiB` (`host_tensors.bin`, 790 tensors) | Host DDR5 RAM (249 GiB available) |
| **SigLIP2-So400m Vision Encoder** | 27 ViT blocks + adapter | `~0.89 GB` BF16 | **0 MiB GDDR6** — standalone CPU BF16 loopback worker (`:8019`) |

Across 4× Blackhole P300c dies (`130.56 GiB` raw GDDR6; `115.0 GiB` hard usable ceiling accounting for firmware scratch, prefill buffers, and channel boundaries), quantizing from pre-quantized GGUF files would introduce **double-quantization loss** (GGUF K-quants -> FP32 -> Blackhole BFP). Instead, `hy4-hf-pack` streams raw BF16 Safetensors directly into Blackhole's native 16×16 tile strip layouts (`64 B` DRAM stride alignment) guided by the ~40 KB RCO sensitivity allocation map from `ISTA-DASLab/Hy4.1-flash-GSQ-RCO-GGUF` (`Hy4.1-flash-GSQ-RCO-Q3_K_S.rco-allocation.txt`, rev `3391f588`).

---

## 2. Baseline `orig_rco_hq_sweet` vs Upgraded `orig_rco_hq_sweet_v2`

### Gate 3 Root-Cause Diagnosis on `orig_rco_hq_sweet`
When the initial `orig_rco_hq_sweet` cache was evaluated against our pure BF16/FP32 Golden Reference Oracle ([`gate3_sweet_baseline_receipt.json`](../receipts/gate3_sweet_baseline_receipt.json)):
1. **Zero firmware/runtime bugs proved**: Isolated single-layer checks against PyTorch on the exact decoded `chip{0..3}.bin` weights measured `L0 Dense = 0.999987` and `L21 512E MoE = 0.999942`, while `PyTorch(decoded BFP4) vs PyTorch(BF16)` dropped to `0.994975`.
2. **Exact layer drop trace**: Cosine similarity stayed `>= 0.9926` through `L00..L20`, then dropped sharply at **`L21`** (`0.9926 -> 0.9847`, a Sparse + Engram layer where both `moe_gu` and `moe_dn` sat at `BFP4_b`) and **`L25`** (`-> 0.9780`), ending at `L41 cos = 0.9669` (`en_math`) and `0.9802` (`ko_capital`).
3. **Unused GDDR6 headroom**: `orig_rco_hq_sweet` left **`1,133.38 MiB/ch` (`35.4 GiB`)** of GDDR6 empty while keeping `26` `attn_gate`, `22` `attn_o`, and `31` `moe_dn` tensors in `BFP4_b`.

### Upgrading to `orig_rco_hq_sweet_v2`
Using the idle GDDR6 headroom without exceeding the `115.0 GiB` total budget (including `6.75 GiB` on-chip 128K KV cache), `orig_rco_hq_sweet_v2` promoted:
- **All `42/42` Attention projections** (`attn_gate`, `attn_o`, MLA Q/K/V) to `BFP8_b`
- **All `24/24` mid-to-late `moe_dn` (`L18..L41`)** to `BFP8_b`
- **`6` critical full `BFP8+BFP8` MoE layers** (`L21, L24, L25, L31, L34, L41` — protecting every Sparse+Engram junction and output layer)
- **All `5/5` DFly2.1 drafter layers** to `BFP8_b`
- Remaining early `moe_gu` / `moe_dn` layers in hardware-native **`BFP4_b` with `gsq_opt = true`** (zero `BFP2`, zero `IQ3`)

| Metric | `orig_rco_hq_sweet` (Baseline) | `orig_rco_hq_sweet_v2` (Production) | Delta / Margin |
|---|---:|---:|---|
| **Packed Weights (4× P300c)** | `79.6 GiB` | **`107.6663 GiB`** (`26.9166 GiB/chip`) | `+28.1 GiB` precision upgrade |
| **Max DRAM Channel Usage** | `2,946.6 MiB/ch` | **`3,446.49 MiB/ch`** (limit `4,080 MiB/ch`) | `633.51 MiB/ch` free for KV + scratch |
| **Total GDDR6 incl. 128K KV (`6.75 GiB`)** | `86.4 GiB` | **`114.4163 GiB` / `115.0 GiB`** | `0.5837 GiB` budget headroom |
| **Format Counts (Gate 1 Groups)** | Mixed BFP8/BFP4 | **`696 BFP8` (`52.61 GiB`) + `52 BFP4` (`55.05 GiB`)** | **`0 BFP2` · `0 IQ3` · `0` align violations** |
| **Tensor Fidelity (`avg_cos` / `min_cos`)** | — | `BFP8`: `0.9999715` / `0.999958` · `BFP4`: `0.9941478` / `0.993958` | Overall `avg_cos = 0.999567` |
| **Pack Time / Peak Host RSS** | — | **`164.5 s` / `1.50 GiB` RSS** (streamed shard-by-shard) | Fits easily on any host |
| **Gate 3 Oracle `ko_capital` (`L41` / `logits`)** | `0.9802` / `0.9766` | **`0.9946` / `0.9942`** (`KL=1e-6`, `18/20` top-20, `8/8` greedy) | **`+0.0176` logits cos** |
| **Gate 3 Oracle `en_math` (`L41` / `logits`)** | `0.9669` / `0.9705` | **`0.9851` / `0.9878`** (`KL=0.0`, `16/20` top-20, `8/8` greedy) | **`+0.0173` logits cos** (mean `0.9910 > 0.99`) |

---

## 3. Engram 4-Shard Zero-VRAM Mapping & Verification

In `tencent/Hy4.1-flash`, the 4 Engram tables sit in reverse layer order across four `31.68 GB` Safetensors shards:
- `L01` -> `model-00102-of-00132.safetensors`
- `L11` -> `model-00072-of-00132.safetensors`
- `L21` -> `model-00040-of-00132.safetensors`
- `L31` -> `model-00001-of-00132.safetensors`

`hy4-hf-pack` records exact shard filenames, byte offsets, and row counts inside `meta.bin`, enabling `Hy4EngramEngine` to `mmap(PROT_READ, MAP_PRIVATE)` all 4 shards directly from the Hugging Face cache with **0 MiB GDDR6 overhead** and **0 copy time**. Independent Gate 3 verification ([`gate3_parity_receipt.json`](../receipts/gate3_parity_receipt.json)) confirmed:
- **`8/8` exact Engram N-gram hash matches** across both prompts and all 4 layers
- Full 12,288-element Engram output cosine similarity **`0.99977–0.99999`** (`en_math`) and **`0.99923–0.99999`** (`ko_capital`)
- Async CPU-overlapped prefetching on 4 pinned Zen 5 threads hides `4.4–7.4 ms` of Engram lookup/projection behind Blackhole's on-chip Zero-PCIe segments (`~0.35 ms` exposed latency).
