# Hy4.1-flash (220B) Custom GSQ-RCO Zero-PCIe Engine on Tenstorrent QuietBox 2 — Comprehensive Technical Report

[← Back to Hy4.1-flash Hub](../README.md) · [Back to Root Router](../../../README.md)

We ported Tencent's 220B hybrid MoE model (`tencent/Hy4.1-flash`, including 4× 31.68 GB Engram tables, 5-layer DFly2.1 drafter, and SigLIP2-So400m Vision) to a single Tenstorrent QuietBox 2 (`4× Blackhole P300c`, `130.56 GiB` GDDR6) using direct BF16 Custom GSQ-RCO packing (`0 BFP2`, `0 IQ3`) and bare-metal Zero-PCIe RISC-V/Tensix firmware. The **V4 Extreme Roofline production release (`bh-hy4-v4` on `orig_rco_hq_sweet_v3`, `93.04 GiB` weights, zero repack)** combines Wave 2 single-doorbell `ENGRAM_ONCHIP`, single-doorbell `DFLY_FUSED`, `Option B ROW_K4`, `MOE_5X24` (`390–497 GB/s`), and `0-ULP` `B=1..8` parity on top of V3's Dual-Slot `2×256K` architecture, achieving **`62.62 tok/s` plain AR**, **`119.57 tok/s` 5-domain mean** (**`181.58 tok/s` Python**, **`144.26 tok/s` JSON**, **`119.29 tok/s` Math**, `eff_BW 1,444.9 GB/s = 84.0%` of `1,720 GB/s`), **`5/5 EXACT` lossless greedy parity**, **`162.0` mean / `209.72 tok/s` peak `B=2` concurrent**, **`195.9 / 206.9 ms` `32K/128K` warm TTFT** (`117.9 / 114.4 tok/s`), and `EXACT` 0-VRAM CPU Vision at **`39.57°C` / `251 W`**. Alongside V4, the optional **V2 Matched-32K precision preset (`orig_rco_hq_sweet_v2`, `107.67 GiB` weights)** remains available via `--profile zero-pcie-sweet-v2`, verified above official BF16 on AIME25 (`100.00%`, `30/30`), GPQA-Diamond (`96.00%`, `48/50`), and ARC-Challenge (`97.99%`, `293/299`) at `42.01°C` peak.

> **Published Package**: [`yunsooJ/hy4.1-flash-220b-gsq-rco-qb2`](https://huggingface.co/yunsooJ/hy4.1-flash-220b-gsq-rco-qb2) (`V4` commit `fa5745b`, `tt-model-manager` schema `5.1`, `kind: http-server`, Tenstorrent Community Catalog listed; 4 profiles: `zero-pcie-dfly` default V4, `zero-pcie-novision`, `zero-pcie-nodfly`, `zero-pcie-sweet-v2`)
> **Launch Command**: `tt-model serve yunsooJ/hy4.1-flash-220b-gsq-rco-qb2`
> **Target Silicon**: Tenstorrent QuietBox 2 (`2× P300c` = 4 Blackhole ASICs, 480 Tensix tiles, 2,400 RISC-V cores, 8-link Ethernet ring @ 1350 MHz AICLK; Ryzen 7 9700X Zen 5 AVX-512, 249 GiB DDR5)

---

## 1. Executive Gate & Verification Scorecard

Every claim in this report is backed by sanitized raw JSON receipts under [`../receipts/`](../receipts/).

| Gate / Suite | Scope | Status | Key Verified Result | Primary Receipt |
|---|---|---:|---|---|
| **V4 Extreme Roofline (`bh-hy4-v4`, Default)** | Wave 2 FW + 1-doorbell `ENGRAM_ONCHIP` & `DFLY_FUSED` + `MOE_5X24` + `0-ULP` parity + Vision | **PASS** | **`119.57 t/s`** mean (**`181.58`** Py, **`144.26`** JSON, **`119.29`** Math, `84.0%` BW), `62.62` plain, `B=2` **`209.72`** peak, `5/5 EXACT`, `32K/128K` `196/207 ms`, Math `10/10`, Py `6/6`, Vision `EXACT`, `39.57°C / 251 W` | [`hy4_v4_full_receipt.json`](../receipts/hy4_v4_full_receipt.json) · [`hy4_v4_vision_receipt.json`](../receipts/hy4_v4_vision_receipt.json) · [`hy4_v4_post_vision_quick_receipt.json`](../receipts/hy4_v4_post_vision_quick_receipt.json) |
| **V3 Gate 1–4 (`bh-hy4-v3` Baseline)** | `93.04 GiB` pack + Dual-Slot `2×256K` + `4:1` On-Chip Indexer + `B=2×4` DFly2.1 + Vision | **PASS** | `3,966.5/4,080 MiB/ch`, `KL=0.0`, `4/4` NIAH `4K–256K`, `256K` warm `350 ms / 1.01 s`, `B=2×4` `91.3 / 81.1 t/s`, Math `10/10`, Py `6/6`, KO `3/3`, `39.57°C` | [`V3_GOAL_SUMMARY_RECEIPT.json`](../receipts/V3_GOAL_SUMMARY_RECEIPT.json) · [`v3_gate4_c1_v2_receipt.json`](../receipts/v3_gate4_c1_v2_receipt.json) · [`v3_gate4_c2b_2x256k_receipt.json`](../receipts/v3_gate4_c2b_2x256k_receipt.json) |
| **V2 Gate 1 — Packer (`sweet_v2`)** | Direct BF16 -> `orig_rco_hq_sweet_v2` (`<= 115 GiB`, 64B align, `0 BFP2`) | **PASS** | `107.67 GiB` weights + `6.75 GiB` KV = `114.42 / 115.0 GiB`; `0` align/cos violations | [`gate1_packer_sweet_v2_receipt.json`](../receipts/gate1_packer_sweet_v2_receipt.json) |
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

## 5. V3 Upgrade: Dual-Slot `2×256K` Zero-PCIe, On-Chip 4:1 Auto-Indexer & `B=2×4` Concurrent DFly2.1 (`orig_rco_hq_sweet_v3`)

![Hy4.1-flash V3 frees 14.63 GiB GDDR6 for 2x256K Zero-PCIe, sub-second warm TTFT, and B=2x4 DFly2.1](../../../site/assets/charts/chart_hy4_v3_upgrade.svg)

*Sources: [`V3_GOAL_SUMMARY_RECEIPT.json`](../receipts/V3_GOAL_SUMMARY_RECEIPT.json), [`v3_gate1_packer_receipt.json`](../receipts/v3_gate1_packer_receipt.json), [`v3_gate2_firmware_static_v2.json`](../receipts/v3_gate2_firmware_static_v2.json), [`v3_gate3_parity_receipt.json`](../receipts/v3_gate3_parity_receipt.json), [`v3_gate4_c1_v2_receipt.json`](../receipts/v3_gate4_c1_v2_receipt.json), [`v3_gate4_c2a_niah_256k_receipt.json`](../receipts/v3_gate4_c2a_niah_256k_receipt.json), [`v3_gate4_c2b_2x256k_receipt.json`](../receipts/v3_gate4_c2b_2x256k_receipt.json), [`v3_gate4_c3_ko_sanity.json`](../receipts/v3_gate4_c3_ko_sanity.json), and [`v3_quality_math_code.json`](../receipts/v3_quality_math_code.json).*

While `orig_rco_hq_sweet_v2` (`107.67 GiB` weights) maximized single-stream weight precision for Matched-32K benchmarks, its `3,446.5 MiB/ch` weight footprint left GDDR6 room for only a single `128K` on-chip KV slot and fell back off Zero-PCIe at long contexts. The **V3 architecture (`orig_rco_hq_sweet_v3`, now the default production profile on `yunsooJ/hy4.1-flash-220b-gsq-rco-qb2`, commit `5a9169d`)** re-allocates `22` mid-to-late MoE tensors from `BFP8` to `BFP4` (`674 BFP8 + 74 BFP4`, still strictly **`0 BFP2`** and **`0 IQ3`**), trimming weights by **`-14.625 GiB`** (`107.666 → 93.041 GiB`, `2,978.49 MiB/ch`) while preserving `KL = 0.0` and `16/16` exact greedy parity against the pure BF16 Golden Oracle.

### Five V3 Architectural Upgrades

1. **On-Chip 4:1 Compressed Auto-Indexer (`IDX_K_POOL`)**: Sparse attention top-2048 token selection now runs directly across all 5 Baby RISC-V cores on-chip (`cnt=2048, sorted=1, tail=1, c0_vs_c1_diff=0, grp514_nz=128/128`, `1.246 ms` at `L0`), keeping `32K / 128K / 256K` decode permanently on the Zero-PCIe fast path at **`56.01 / 53.93 / 49.42–51.37 tok/s`** (`tau = 3.53–3.97`) instead of falling back to `10–18 tok/s` host-assisted decode.
2. **Dual-Slot `2×256K` Zero-PCIe KV + `BH_HY4_OP_KV_DUMP` / BAR4 WC Path B Restore**: The freed `468 MiB/ch` accommodates **`926.00 MiB/ch`** of Dual-Slot `2×256K` KV + compressed Indexer residency plus `62.00 MiB/ch` static runtime/prefill scratch = **`3,966.49 / 4,080.00 MiB/ch`** (**`+113.51 MiB/ch = 3.55 GiB`** headroom across 4 chips; `31.04 GiB/chip` live GDDR6). New firmware op `BH_HY4_OP_KV_DUMP` (`7.06 / 6.76 GB/s` device-to-host DMA) parks cold slots into host DDR5, and parallel BAR4 write-combining Path B DMA restores `32K / 128K / 256K` slots at **`21.6–21.7 GB/s`** aggregate (`731.6 ms` DMA for `256K`), delivering **`<= 1.0 s` `256K` warm TTFT** (`349.8 ms` Path A on-chip hit, `0.964–1.006 s` Path B RAM restore).
3. **True Dual-User `B=2×4` Concurrent DFly2.1 Scheduling**: Lock-free dual-slot Zero-PCIe scheduling pairs two active `B=2×4` speculative streams on-chip simultaneously (`v3_dual_slot_b2x4_bitexact`: `top1 = 8/8`, `min_hfinal_cos = 1.000000`):
   - **Short-Context Concurrent**: `overlap = 1.0`, `100%` bit-exact greedy parity on both streams, zero cross-slot leakage, **`35.34 + 55.97 = 91.31 tok/s` sum** (`65.83 tok/s` wall aggregate).
   - **Dual `2×256K` Concurrent (`502,067` combined active tokens; Slot 0 = `257,147t`, Slot 1 = `244,920t`)**: `overlap = 1.0`, warm TTFT **`669.2 ms` (A) / `344.4 ms` (B)**, **`42.19 + 38.92 = 81.11 tok/s` sum** (`69.51 tok/s` wall aggregate), zero cross-slot contamination (User A recalled `9643 Hz` cleanly; User B's `no_think` reply blended two numbers `3540`/`2954` into `3549 Hz` within its own oceanography document with zero Slot-0 leakage).
4. **Thread-Safe LRU OpenMP BPE Prefix Tokenizer Cache**: Eliminates `~1.4 s` repeated CPU BPE tokenization latency on `256K` multi-turn requests, directly unlocking **`226–350 ms`** Path A warm TTFT across `4K–256K` contexts.
5. **Lock-Free Atomic-Page `Hy4RopeCache` (`>1M` Context)**: Prewarmed lock-free RoPE tables through `pos = 262,143` with atomic concurrent extension beyond `300K` (`max_err = 2.98e-8`, zero data races).

### V3 (`orig_rco_hq_sweet_v3`) vs V2 (`orig_rco_hq_sweet_v2`) Side-by-Side Comparison

| Dimension | V3 Default (`orig_rco_hq_sweet_v3`) | V2 Precision Preset (`orig_rco_hq_sweet_v2`) |
|---|---|---|
| **Serve Profile** | `zero-pcie-dfly` *(default)*, `novision`, `nodfly` | `zero-pcie-sweet-v2` *(optional)* |
| **Weights (`0 BFP2`, `0 IQ3`)** | **`93.04 GiB`** (`23.26 GiB/chip`, `2,978.5 MiB/ch`, **`-14.63 GiB`**) | `107.67 GiB` (`26.92 GiB/chip`, `3,446.5 MiB/ch`) |
| **Format Split (`BFP8` / `BFP4`)** | `674 BFP8` (`21.53 GiB`) + `74 BFP4` (`71.51 GiB`) · MoE: `2L` 8/8 (`L21, L24`), `4L` 4/8 (`L25, L35, L40, L41`), `35L` 4/4 | `696 BFP8` (`52.61 GiB`) + `52 BFP4` (`55.05 GiB`) · MoE: `6L` 8/8, `18L` 4/8, `17L` 4/4 |
| **On-Chip KV & Headroom** | **Dual-Slot `2×256K` + `4:1` Indexer (`926 MiB/ch`)** · `3,966.5 / 4,080 MiB/ch` (`+3.55 GiB` free) | Single-Slot `1×128K` (`6.75 GiB` total) · `114.42 / 115.0 GiB` |
| **Concurrent On-Chip Users** | **2 simultaneous streams (`B=2×4`, up to `502K` active tokens)** | 1 active on-chip stream (`B=1×8`) |
| **Warm TTFT (`32K / 128K / 256K`)** | **Path A: `333 / 337 / 350 ms`** · **Path B RAM: `285 / 525 / 964–1,006 ms`** | `625 ms` (`32K`) / `1,775 ms` (`128K`) / host-paged `256K` |
| **Long-Ctx Decode (`32K / 128K / 256K`)** | **`56.01 / 53.93 / 49.42–51.37 tok/s`** (Zero-PCIe + 4:1 Indexer) | `13.33 tok/s` (`32K` host-assisted) |
| **Short-Ctx & Dual-User Decode** | `90.13` math / `86.85` KO / `77.60` code (`B=1`); **`91.31` short / `81.11` `2×256K`** (`B=2×4` sum) | `85.53 avg / 123.83 peak tok/s` (`B=1` `5L DFly2.1`) |
| **0-VRAM CPU Vision (`SigLIP2`)** | **`610.0 ms` TTFT** (`0.0 MiB` GDDR6, OCR `7429`) | `1,354.6 ms` TTFT (`0.0 MiB` GDDR6, OCR `7429`) |
| **Verified Quality & Oracle** | `KL = 0.0`, `16/16` greedy, `18/20` top-20, Math **`10/10`**, Python **`6/6`**, KO **`3/3` (`0` Hanzi)** | **Matched-32K AIME25 `100%`, GPQA `96%`, ARC-C `97.99%`, KMMLU Direct `70.89%` / HARD CoT `73.33%`** |
| **Peak Die Temp / Fabric** | **`39.57°C`** (`<= 85°C`), `0/480` canary, `0` ETH retrains | `42.01°C` (`<= 85°C`), `0/480` canary, `0` ETH retrains |

---

## 6. V4 Extreme Roofline Optimization (`bh-hy4-v4`, HF Commit `fa5745b`)

![Hy4.1-flash V4 reaches 119.6 tok/s mean (181.6 Python) and 209.7 tok/s B=2 at 84% sustained BW](../../../site/assets/charts/chart_hy4_v4_roofline.svg)

*Sources: [`hy4_v4_full_receipt.json`](../receipts/hy4_v4_full_receipt.json), [`hy4_v4_vision_receipt.json`](../receipts/hy4_v4_vision_receipt.json), and [`hy4_v4_post_vision_quick_receipt.json`](../receipts/hy4_v4_post_vision_quick_receipt.json).*

Keeping the exact `orig_rco_hq_sweet_v3` `93.04 GiB` cache (`0` repacking, `0 BFP2`, `Dual-Slot 2×256K` preserved), **V4 (`bh-hy4-v4`)** closes the gap to the physical 4× Blackhole GDDR6 roofline (`1,720 GB/s` sustained / `2,048 GB/s` peak) through six bare-metal kernel and protocol breakthroughs:

1. **Wave 2 `MOE_5X24` + `Option B ROW_K4` (`LATUP_OPT_B`)**: Saturated routed MoE bandwidth to **`390–497 GB/s` per chip (`91%–116%` of `430 GB/s` sustained, up to `97%` of `512 GB/s` peak)** while beating `OPT_A` on LatentUp+Shared and preserving lossless `BF16_ETH_AR` (`-35..-38 us/2L` @ B8 vs BFP8 AR).
2. **`mla_kv` `-31.3%` Cut (`0.166 -> 0.114 ms/2L`)**: Hardware SFPU FP32 `sfpu_sa_scale_16`, direct BF16 pack (`16 KiB`), channel-coalesced 8-burst KV DRAM reads (`SA_L1_KV_RMAP0/1`), BRISC-overlapped `alpha=exp`, and `NH_c`-tile parallel KM repack (`148 -> 21 us`).
3. **1-Doorbell `ENGRAM_ONCHIP` + L3-Pinned `m0` (`5 us`)**: Overlaps `m0` (L3-pinned) + NTA `m1..3` + `MADV_HUGEPAGE` anchor Engram precompute behind `DFLY_FUSED` with zero host round-trips per Engram layer (`L1/L11/L21/L31`).
4. **1-Doorbell `DFLY_FUSED` (`2.631 ms` for 7 Draft Steps)**: Fused 5-layer drafter + 2-level `12×10` tree argmax (`hy4_dfly_lc_out_argmax`) + ETH early-stop consensus (`hy4_eth_argmax4`), tuned to `--dfly-conf 0.60`.
5. **`0-ULP` `B=1..8` Canonical FP32 Parity**: Unified 4-quarter-slice `(((p0+p1)+p2)+p3)` iHC Gram reduction and ascending `expert_id` FP32 `MoE_DN` accumulation eliminate batch-order divergence (`max_abs=0.000000e+00`, `cos=1.00000000` across `tok0..tok7` 120,832-vocab logits; **`5/5 EXACT` live `DFly ON == OFF`**).
6. **Zero-Firmware-Change 0-VRAM Vision Parity**: Runtime `BH_CMD_EXEC_RING` / `BH_SA_BFP8_KV` slim-build fixes preserve Wave 2 ELF bit-identity (`aca83a86...`, `.text=161,288 B`, `0` RV32F, `0/480` canary) while delivering `EXACT` Vision (`421.3 ms` ON == `543.6 ms` OFF `'Red'`, `0.0 MiB` GDDR6).

### V4 vs V3 vs V2 Evolution Summary

| Dimension | V4 Default (`bh-hy4-v4`, `sweet_v3`) | V3 Baseline (`bh-hy4-v3`, `sweet_v3`) | V2 Preset (`sweet_v2`) |
|---|---|---|---|
| **HF Release / Profile** | **`fa5745b`** (`zero-pcie-dfly` default) | `5a9169d` (prior default) | `--profile zero-pcie-sweet-v2` |
| **Plain `B=1` AR (`DFly OFF`)** | **`62.62 tok/s`** (`+31.8%` vs V3) | `47.44 tok/s` | `47.62 tok/s` |
| **Single-User E2E (`DFly ON`)** | **`119.57 t/s` mean** (`181.6` Py / `144.3` JSON / `119.3` Math; **`84.0%` BW**) | `45.6–90.1 tok/s` | `85.53 avg / 123.83 peak tok/s` |
| **`B=2` Concurrent Agg** | **`162.00` mean / `209.72 tok/s` peak** (`2.30×` V3, `0` leak) | `91.31` short / `81.11` `2×256K` | Single-user (`B=1×8`) |
| **Long-Ctx Warm TTFT & Decode** | **`32K 195.9 ms` (`117.9 t/s`) · `128K 206.9 ms` (`114.4 t/s`)** | `32K 333 ms` (`56.0 t/s`) · `128K 337 ms` (`53.9 t/s`) · `256K 350 ms / 1.01 s` | `32K 625 ms` · `128K 1,775 ms` |
| **Quality & Parity** | **`5/5 EXACT`**, Math `10/10`, Code `6/6`, Vision `EXACT`, `0` Hanzi | `KL=0.0`, `4/4` `4K–256K` NIAH, Math `10/10`, Code `6/6`, KO `3/3` | **Matched-32K AIME25 `100%`, GPQA `96%`, ARC-C `97.99%`, KMMLU `70.9%/73.3%`** |
| **Peak Thermal / Power** | **`39.57°C` / `251 W`**, `0` ETH retrains | `39.57°C`, `0` ETH retrains | `42.01°C`, `0` ETH retrains |

---

## 7. Unresolved Items & Scope Notes

- **Matched-32K Full Re-Evaluation on `sweet_v3`**: Full Matched-32K AIME25 (`30Q`), GPQA-Diamond (`50Q`), ARC-Challenge (`299Q`), and 45-subject KMMLU (`3,240Q`) were formally run on `orig_rco_hq_sweet_v2`; `orig_rco_hq_sweet_v3` is separately verified via Gate 3 BF16 Golden Oracle (`KL = 0.0`, `16/16` greedy, `18/20` top-20), Math `10/10`, Executable Python `6/6`, Korean `3/3` (`0` Hanzi), and `4/4` NIAH `4K–256K`, and the `zero-pcie-sweet-v2` profile remains directly selectable when Matched-32K parity receipts are required.
- **GPQA-Diamond Stratified Sample Size (`sweet_v2`)**: GPQA-Diamond was evaluated on a deterministic `seed=42` domain-stratified subset of `50/198` questions (matching exact domain proportions: 22 Physics, 23 Chemistry, 5 Biology) to bound wall time under `max_tokens = 32,768`; full 198-question evaluation remains optional future work.
- **KMMLU CoT Token Budget**: Because Hy4.1-flash's high-effort reasoning averages `1,398–2,493` tokens on Korean multiple-choice questions, `max_tokens >= 4096` is recommended for CoT evaluation to avoid truncation on verbose legal/taxation subjects.
- **Cold Long-Context Prefill**: V3 improved cold `128K` prefill `2.27×` over V2 (`78.8 → 179.2 tok/s`) and delivers `114–174 tok/s` at `256K`, while Path A (`350 ms`, `6,450×`) and Path B (`0.964–1.006 s`) eliminate cold wait on repeated prefixes; implementing fused tiled prefill kernels (analogous to `bh-gsq-tp4` M11/M12) remains the next throughput lever for cold `256K–1M` ingestion.
