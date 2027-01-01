# Hy4.1-flash (220B) Custom GSQ-RCO Zero-PCIe Engine on Tenstorrent QuietBox 2 — Comprehensive Technical Report

[← Back to Hy4.1-flash Hub](../README.md) · [Back to Root Router](../../../README.md)

We ported Tencent's 220B hybrid MoE model (`tencent/Hy4.1-flash`, including 4× 31.68 GB Engram tables, 5-layer DFly2.1 drafter, and SigLIP2-So400m Vision) to a single Tenstorrent QuietBox 2 (`4× Blackhole P300c`, `130.56 GiB` GDDR6) using direct BF16 Custom GSQ-RCO packing (`114.42 / 115.0 GiB`, `0 BFP2`, `0 IQ3`) and bare-metal Zero-PCIe RISC-V/Tensix firmware. Across unbiased Matched-32K and Korean benchmarks on real silicon, the engine beats official BF16 on AIME25 (`100.00%`, `30/30`), GPQA-Diamond (`96.00%`, `48/50`), and ARC-Challenge (`97.99%`, `293/299`) while delivering `85.53 avg / 123.83 peak tok/s` lossless DFly2.1 decode at a worst-case die temperature of `42.01°C`.

> **Published Package**: [`yunsooJ/hy4.1-flash-220b-gsq-rco-qb2`](https://huggingface.co/yunsooJ/hy4.1-flash-220b-gsq-rco-qb2) (`tt-model-manager` schema `5.1`, `kind: http-server`, Tenstorrent Community Catalog listed)
> **Launch Command**: `tt-model serve yunsooJ/hy4.1-flash-220b-gsq-rco-qb2`
> **Target Silicon**: Tenstorrent QuietBox 2 (`2× P300c` = 4 Blackhole ASICs, 480 Tensix tiles, 2,400 RISC-V cores, 8-link Ethernet ring @ 1350 MHz AICLK; Ryzen 7 9700X Zen 5 AVX-512, 249 GiB DDR5)

---

## 1. Executive Gate & Verification Scorecard

Every claim in this report is backed by sanitized raw JSON receipts under [`../receipts/`](../receipts/).

| Gate / Suite | Scope | Status | Key Verified Result | Primary Receipt |
|---|---|---:|---|---|
| **Gate 1 — Packer** | Direct BF16 -> `orig_rco_hq_sweet_v2` (`<= 115 GiB`, 64B align, `0 BFP2`) | **PASS** | `107.67 GiB` weights + `6.75 GiB` KV = `114.42 / 115.0 GiB`; `0` align/cos violations | [`gate1_packer_sweet_v2_receipt.json`](../receipts/gate1_packer_sweet_v2_receipt.json) |
| **Gate 2 — Firmware** | ABI v3 static checks + 40/40 silicon microbenches + SWA-1024 ELF | **PASS** | `0` forbidden FP, `0/480` canary, `B1=0.385 ms/L`, `B8=0.829 ms/L`, `0` ETH retrains | [`gate2_firmware_final_static.json`](../receipts/gate2_firmware_final_static.json) · [`gate2_firmware_shared_kv_receipt.json`](../receipts/gate2_firmware_shared_kv_receipt.json) |
| **Gate 3 — BF16 Oracle** | Pure BF16/FP32 reference parity (Engram, 42L cosines, logits, greedy) | **PASS\*** | Mean logits `cos = 0.9910` (`ko 0.9942`, `en 0.9878`), **`16/16` greedy**, `8/8` Engram hash | [`gate3_parity_receipt.json`](../receipts/gate3_parity_receipt.json) |
| **Gate 4 — Production** | Decode perf, 100% lossless DFly2.1, SWA-1024, 4K–128K NIAH, 0-VRAM Vision | **PASS** | `85.53 avg / 123.83 peak tok/s`, `5/5` + `2/2` bit-exact, warm 128K `1.77 s` (`927×`) | [`gate4_prod_receipt.json`](../receipts/gate4_prod_receipt.json) · [`gate4_swa1024_parity_receipt.json`](../receipts/gate4_swa1024_parity_receipt.json) |
| **Quality Eval** | Math reasoning (10) + Executable Python coding (6) | **PASS** | **Math `10/10` (`100%`) · Python `6/6` (`100%`)** | [`quality_bench_receipt.json`](../receipts/quality_bench_receipt.json) |
| **Official Quant-Loss** | Matched-32K AIME25 (30) + GPQA-Diamond (50) + ARC-Challenge (299) | **COMPLETE** | **`100.00%` / `96.00%` / `97.99%`** (beats BF16 on all 3; combined `78/80 = 97.50%`) | [`hy4_aime25_32k_result.json`](../receipts/hy4_aime25_32k_result.json) · [`hy4_gpqa_diamond_32k_result.json`](../receipts/hy4_gpqa_diamond_32k_result.json) · [`hy4_arc_challenge_result.json`](../receipts/hy4_arc_challenge_result.json) |
| **Korean KMMLU** | 45-subject Direct (`2,250Q`), CoT (`450Q`), HARD Direct (`450Q`), HARD CoT (`90Q`) | **COMPLETE** | Direct **`70.89%`** (`+5.29 pp` vs Muse) · HARD Direct **`49.56%`** · HARD CoT **`73.33%`** | [`hy4_kmmlu_direct_result.json`](../receipts/hy4_kmmlu_direct_result.json) · [`hy4_kmmlu_hard_cot_result.json`](../receipts/hy4_kmmlu_hard_cot_result.json) |

---

## 2. Memory Placement & Direct BF16 GSQ-RCO Architecture

![Hy4.1-flash 220B Memory Placement Across 4x Blackhole P300c GDDR6 and Host DDR5](../../../site/assets/charts/chart_hy4_memory_budget.svg)

*Sources: [`gate1_packer_sweet_v2_receipt.json`](../receipts/gate1_packer_sweet_v2_receipt.json), [`gate4_prod_receipt.json`](../receipts/gate4_prod_receipt.json), and [Log 01](../logs/01_gsq_rco_packer_sweet_v2.md).*

Fitting a 220B model onto `130.56 GiB` of raw GDDR6 without catastrophic quantization loss relies on three co-designed decisions:
1. **Zero Double-Quantization (`BF16 -> BFP8_b / BFP4_b`)**: `hy4-hf-pack` reads raw BF16 Safetensors from `tencent/Hy4.1-flash` (`440.53 GB`, 132 shards) and applies ISTA-DASLab's ~40 KB RCO sensitivity map (`Hy4.1-flash-GSQ-RCO-Q3_K_S.rco-allocation.txt`) directly to Blackhole's 0-cycle hardware unpack formats — **zero `BFP2`**, **zero `IQ3`**, and zero GGUF re-quantization noise.
2. **Precision Budget Allocation (`orig_rco_hq_sweet_v2`)**: Guided by the Gate 3 layer-drop trace on baseline `orig_rco_hq_sweet` (which dipped at `L21`/`L25` while leaving `35.4 GiB` GDDR6 unused), `orig_rco_hq_sweet_v2` allocates:
   - `696` tensor groups in **`BFP8_b`** (`52.61 GiB`, `avg_cos = 0.9999715`, `min_cos = 0.999958`): all `42/42` Attention modules, all `24/24` mid-to-late `moe_dn (L18..L41)`, `6` full `BFP8+BFP8` critical MoE layers (`L21, L24, L25, L31, L34, L41`), and all `5/5` DFly2.1 drafter layers.
   - `52` early MoE tensor groups in **`BFP4_b` (`gsq_opt = true`)** (`55.05 GiB`, `avg_cos = 0.9941478`, `min_cos = 0.993958`).
   - Total GDDR6: **`107.6663 GiB`** weights (`26.9166 GiB/chip`, max channel `3,446.49 / 4,080 MiB`) + `6.75 GiB` on-chip 128K KV cache = **`114.4163 / 115.0 GiB`** (`29.42 GiB/chip` live runtime total).
3. **Zero-VRAM Host-RAM Offload for Memory-Only Subsystems**: All four `31.68 GB` BF16 Engram tables (`L1 -> 00102`, `L11 -> 00072`, `L21 -> 00040`, `L31 -> 00001`, `126.72 GB` total) are read-only `mmap`'d from host DDR5 with asynchronous 4-core CPU prefetching (`0 MiB` GDDR6, `8/8` exact hash match, `0.99923–0.99999` cosine parity). The `SigLIP2-So400m` vision encoder runs in a standalone BF16 CPU sidecar (`0.0 MiB` GDDR6, `1.35 s` TTFT).

---

## 3. Bare-Metal Firmware & Zero-PCIe Throughput Milestones

Full implementation chronology is documented in [Log 02](../logs/02_bare_metal_fw_turbo_swa1024.md). Six engineering breakthroughs took the 4-die engine from initial functional bring-up to production speed and bit-exact lossless speculative decoding:

| Milestone | Bottleneck / Failure Mode | Bare-Metal Fix | Verified Silicon Result |
|---|---|---|---|
| **1. Turbo Pass** | `B=1` `0.943 ms/L`, `B=8` `4.158 ms/L`, `DFly5L+LC7` `9.70 ms` | Quad-buffered `hy4_matvec_wave_1c`, 24-tile SFPU clamped SwiGLU (`limit=10`), fused Gram iHC+RMSNorm, symmetric `(c0+c1)+(c2+c3)` ETH AR | `B=1` **`0.385 ms/L`** (`2.45×`), `B=8` **`0.903 ms/L`** (`4.61×`, MoE `9.2×`), `DFly` **`3.928 ms`** (`2.47×`) |
| **2. Shared-KV MLA** | `B=8` long-ctx slope `+3.3 us/tok/L` (120 tiles reading same KV row) | Shared-KV Multi-Head HiFi2 FPU MLA (`8×15` ctx-splits, channel-staggered DRAM ping-pong) | Slope dropped **`35×`** to **`+0.093 us/tok/L`** (`sel=2048` `0.938 ms/L`, `pos=512` SWA `0.985 ms/L`) |
| **3. DFly Bit-Exact (3 fixes)** | Scalar vs SFPU `n_el<=32` split; 512E `h_exp` > `192 KiB` L1 overlap; `P_tok` boundary drift | Always-SFPU SwiGLU; move `r_dn` to `BH_INPUT_ADDR+0x10000`; per-token `P_b` under `P_alloc` | **`0 / 3,866,624`** boundary-crossing FP32 diffs -> **`5/5`** live bit-identical (`1.726×` speedup) |
| **4. SWA-1024 Ring** | `prompt + max_tokens > 512` fell back to `20–29 tok/s` Host-PCIe | Double GDDR6 SWA ring `512 -> 1024` (`pos & 1023u`, `+2 MiB/ch`, `0 B` `.text`) | **`0 / 2,899,968`** reject diffs; KMMLU CoT (`max=2048`) **`20.15 -> 64.19 tok/s`** (**`3.19×`**) |
| **5. Async Engram + Pool** | `4.4–7.4 ms` synchronous Engram + OpenMP spin contention | Pinned 4-core async Engram overlapped with Zero-PCIe segments + 8-slot RAM KV pool | Short-prompt **`85.53 avg / 123.83 peak tok/s`**; 128K warm TTFT **`1.77 s`** (**`927.1×`**) |
| **6. BAR0 Safety Rule** | Concurrent `/dev/tenstorrent` opens collide on BAR0 TLB state | Single-owner device lock + lock-free `/sys/class/hwmon` thermal fail-stop (`<= 85°C`) | `3,652+` sustained requests, peak **`42.01°C`**, `0/480` canary, `0` ETH retrains |

### Live Production Performance Breakdown (`orig_rco_hq_sweet_v2`, Gate 4)

| Workload / Mode | Prompt Tok | Compl Tok | TTFT | Decode (DFly ON) | Decode (DFly OFF) | Speedup / Notes |
|---|---:|---:|---:|---:|---:|---|
| `REASON` (Reasoning CoT) | 58 | 160 | `467.1 ms` | **`123.83 tok/s`** (`112.32` parity) | `47.25 tok/s` | **`2.377×`**, `avg_tau = 5.59`, bit-identical |
| `MATH_CALC` (Math Reasoning) | 45 | 160 | `375.8 ms` | **`105.03 tok/s`** (`89.07` parity) | `47.90 tok/s` | **`1.859×`**, `avg_tau = 4.39`, bit-identical |
| `PY_CODE` (Python Coding) | 42 | 160 | `349.0 ms` | **`91.34 tok/s`** (`90.65` parity) | `47.70 tok/s` | **`1.901×`**, `avg_tau = 4.52`, bit-identical |
| `KO_EXPL` (Korean Explanation) | 56 | 160 | `453.4 ms` | **`68.69 tok/s`** (`79.96` parity) | `47.39 tok/s` | **`1.687×`**, `avg_tau = 3.28`, bit-identical |
| `EN_FACT` (Short Factoid) | 44 | 88 | `388.7 ms` | `38.77 tok/s` (`38.91` parity) | `47.84 tok/s` | `0.813×`, `avg_tau = 1.55`, bit-identical |
| `SWA-1024` Crossing (`pos=869` / `1350`) | 186 / 1,094 | 683 / 256 | — | **`80.25`** / **`61.58 tok/s`** | `42.74` / `41.24 tok/s` | **`1.878×`** / **`1.493×`**, `2/2` bit-identical |
| Long-Context NIAH `4K` (Cold / Warm) | 4,156 | 8–16 | `42.34 s` / **`381.9 ms`** | `17.64` / `10.63 tok/s` | — | Prefill `98.2 tok/s` · **`110.9×`** warm TTFT |
| Long-Context NIAH `32K` (Cold / Warm) | 33,026 | 8–16 | `387.04 s` / **`624.6 ms`** | `13.33` / `9.94 tok/s` | — | Prefill `85.3 tok/s` · **`619.7×`** warm TTFT |
| Long-Context NIAH `128K` (Cold / Warm) | 129,669 | 8–16 | `1,645.28 s` / **`1,774.7 ms`** | — | — | Prefill `78.8 tok/s` · **`927.1×`** warm TTFT |
| 0-VRAM CPU Vision (`SigLIP2-So400m`) | ~256 | 32 | **`1,354.6 ms`** | `21.1 tok/s` | — | `0.0 MiB` GDDR6 · OCR `7429` + colors PASS |

---

## 4. Official Quantization-Loss & Korean KMMLU Benchmarks

![Hy4.1-flash Matched-32K Official Benchmarks and Korean KMMLU vs Muse-1.5-30B](../../../site/assets/charts/chart_hy4_matched32k_kmmlu.svg)

*Sources: [`hy4_aime25_32k_result.json`](../receipts/hy4_aime25_32k_result.json), [`hy4_gpqa_diamond_32k_result.json`](../receipts/hy4_gpqa_diamond_32k_result.json), [`hy4_arc_challenge_result.json`](../receipts/hy4_arc_challenge_result.json), [`hy4_kmmlu_direct_result.json`](../receipts/hy4_kmmlu_direct_result.json), [`hy4_kmmlu_hard_direct_result.json`](../receipts/hy4_kmmlu_hard_direct_result.json), [`hy4_kmmlu_hard_cot_result.json`](../receipts/hy4_kmmlu_hard_cot_result.json), and [Log 03](../logs/03_matched_32k_and_kmmlu_eval.md).*

### Zero Quantization Degradation Proven Across All Three Official Benchmarks
- **AIME25 (`opencompass/AIME2025`, 30/30, Matched-32K)**: **`100.00% (30/30)`** (`Part I: 15/15`, `Part II: 15/15`), outperforming official BF16 (`99.58%`, **`+0.42 pp`**) and matching ISTA-DASLab `Q3_K_S` (`100.00%`).
- **GPQA-Diamond (`fingertap/GPQA-Diamond`, 50/198 domain-stratified, Matched-32K)**: **`96.00% (48/50)`** (`Physics 22/22 = 100.0%`, `Chemistry 22/23 = 95.65%`, `Biology 4/5 = 80.0%`, `47/48 = 97.92%` non-truncated), exceeding official BF16 (`92.76%`, **`+3.24 pp`**), ISTA `Q3_K_S` (`92.09%`), and `IQ2_S` (`93.43%`).
- **ARC-Challenge (`allenai/ai2_arc` test, 299Q, `no_think`)**: **`97.99% (293/299)`** vs official BF16 (`95.00%`, **`+2.99 pp`**).
- **Korean KMMLU Advantage over `Muse-Glimmer-1.5-30B`**: Hy4.1-flash leads on KMMLU Direct (**`70.89%`** vs `65.60%` RCO / `66.31%` BF16, winning all 4 domains: `STEM 71.16%`, `Applied Science 68.18%`, `HUMSS 74.67%`, `Other 64.00%`), KMMLU-HARD Direct (**`49.56%`** vs `42.34%` / `43.69%`), and KMMLU-HARD CoT at `max=4096` (**`73.33%`**, non-truncated **`85.96%`**, vs `66.67%` / `68.44%`).

---

## 5. Unresolved Items & Scope Notes

- **GPQA-Diamond Stratified Sample Size**: GPQA-Diamond was evaluated on a deterministic `seed=42` domain-stratified subset of `50/198` questions (matching exact domain proportions: 22 Physics, 23 Chemistry, 5 Biology) to bound wall time under `max_tokens = 32,768`; full 198-question evaluation remains optional future work.
- **KMMLU CoT Token Budget**: Because Hy4.1-flash's high-effort reasoning averages `1,398–2,493` tokens on Korean multiple-choice questions, `max_tokens >= 4096` is recommended for CoT evaluation to avoid truncation on verbose legal/taxation subjects.
- **Cold Long-Context Prefill**: Cold 128K prefill runs at `78.8 tok/s` (`27.4 min`), whereas warm 8-slot RAM restore drops 128K TTFT to `1.77 s` (`927.1×`); implementing fused tiled prefill kernels (analogous to `bh-gsq-tp4` M11/M12) is the next throughput lever for cold 128K–1M ingestion.
