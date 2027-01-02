# Hy4.1-flash (220B MoE) on Tenstorrent QuietBox Blackhole (QB2)

[← Back to Root Router](../../README.md) · [Interactive Technical Report (Web)](../../site/hy4.html)

## Hugging Face Package (`yunsooJ`)

| Package | Engine / Kind | Quantization & Architecture |
|---|---|---|
| **[yunsooJ/hy4.1-flash-220b-gsq-rco-qb2](https://huggingface.co/yunsooJ/hy4.1-flash-220b-gsq-rco-qb2)** *(V4 release `fa5745b`)* | `bh-hy4-v4` Zero-PCIe C++20 (`http-server`, schema 5.1, community catalog listed) | 220B Hybrid MoE (12 Sparse MLA + 30 SWA-1024 + 41×512E LatentMoE + 4× Engram + 5L DFly2.1 + SigLIP2 Vision), **V4 Default Direct BF16 → `orig_rco_hq_sweet_v3`** (`93.04 GiB` weights, zero repack: `674 BFP8 + 74 BFP4`, **`0 BFP2`**, **`0 IQ3`**) + **Dual-Slot `2×256K` on-chip KV & 4:1 Auto-Indexer** + **Wave 2 V4 Extreme Roofline FW** (1-doorbell `ENGRAM_ONCHIP`, 1-doorbell `DFLY_FUSED`, `Option B ROW_K4`, `MOE_5X24` `390–497 GB/s`, `0-ULP` `B=1..8` parity) + `0 MiB` GDDR6 Engram mmap & CPU Vision. Retains optional `orig_rco_hq_sweet_v2` (`107.67 GiB`) Matched-32K precision preset. |

### One-Line Serve & 4 Serving Profiles (`tt-model-manager` v5.1)

```bash
# Default V4 Zero-PCIe + Dual-Slot 2x256K + 1-Doorbell Engram & DFly2.1 (--dfly-conf 0.60) + 0-VRAM Vision
tt-model serve yunsooJ/hy4.1-flash-220b-gsq-rco-qb2

# Text-only V4 (disables CPU SigLIP2 Vision worker for lower host RAM usage)
tt-model serve yunsooJ/hy4.1-flash-220b-gsq-rco-qb2 --profile zero-pcie-novision

# Deterministic autoregressive V4 (DFly2.1 OFF, 62.62 tok/s AR baseline)
tt-model serve yunsooJ/hy4.1-flash-220b-gsq-rco-qb2 --profile zero-pcie-nodfly

# Optional Matched-32K max-precision preset (orig_rco_hq_sweet_v2, 107.67 GiB weights)
tt-model serve yunsooJ/hy4.1-flash-220b-gsq-rco-qb2 --profile zero-pcie-sweet-v2
```

| Profile | Engine & Preset | Weights / Chip | On-Chip KV & Concurrency | Key Use Case |
|---|---|---:|---|---|
| **`zero-pcie-dfly`** *(default)* | V4 `orig_rco_hq_sweet_v3` (`--dfly-conf 0.60`) | `23.26 GiB` (`93.04 GiB` total) | Dual-Slot `2×256K` + `B=2` DFly2.1 (`31.75 GiB/chip` w/ `embed=FULL`) | Production extreme roofline (`119.6 t/s` mean, **`181.6 t/s` Python**, `209.7 t/s` `B=2` peak, `196–207 ms` 32K–128K warm) |
| `zero-pcie-novision` | V4 `orig_rco_hq_sweet_v3` | `23.26 GiB` (`93.04 GiB` total) | Dual-Slot `2×256K` + `B=2` DFly2.1 | Text-only V4 deployment (`--vision-port 0`) with lower host DDR5 footprint |
| `zero-pcie-nodfly` | V4 `orig_rco_hq_sweet_v3` | `23.26 GiB` (`93.04 GiB` total) | Dual-Slot `2×256K` (`DFly OFF`) | Deterministic autoregressive V4 decode (**`62.62 tok/s`**) & latency ablations |
| `zero-pcie-sweet-v2` | `orig_rco_hq_sweet_v2` | `26.92 GiB` (`107.67 GiB` total) | Single-Slot `1×128K` + `5L DFly2.1` | Maximum weight precision (`696 BFP8 + 52 BFP4`), Matched-32K benchmark preset |

---

## Verified 4× Blackhole Silicon Benchmarks

> **Release & Preset Separation Note**: **V4 Extreme Roofline** (`bh-hy4-v4` on `orig_rco_hq_sweet_v3`, live default, HF `fa5745b`), **V3 Baseline** (`bh-hy4-v3` on `orig_rco_hq_sweet_v3`, HF `5a9169d`), and **V2 Matched-32K Precision Preset** (`orig_rco_hq_sweet_v2`, `--profile zero-pcie-sweet-v2`) are reported separately below so receipts are never conflated.

### A. V4 Extreme Roofline Production (`bh-hy4-v4` + `orig_rco_hq_sweet_v3`, `93.04 GiB`, HF `fa5745b`)

| Metric | Verified QB2 V4 Result (`orig_rco_hq_sweet_v3`) | Reference / Receipts |
|---|---|---|
| **Plain `B=1` AR (`DFly OFF`)** | **`62.62 tok/s`** (`15.97 ms/tok`, `756.7 GB/s = 44.0%` sust) | **`+31.8%`** vs V3 `47.5 tok/s` (`hy4_v4_full_receipt.json`) |
| **5-Domain Single-User E2E (`DFly ON`)** | **`119.57 tok/s` mean** (`8.36 ms/tok`, `avg_tau=3.743`, **`1.91×`**) | **`eff_BW = 1,444.9 GB/s = 84.0%`** of `1,720 GB/s` sust · **`5/5 EXACT`** lossless greedy parity |
| **Per-Domain V4 E2E (`DFly ON`)** | **Python `181.58` (`τ=6.22`) · JSON `144.26` (`τ=4.76`) · Math `119.29` (`τ=3.98`)** | EN `91.58` (`τ=2.36`) · KO `61.13 tok/s` (`τ=1.39`, **`0` Hanzi**) |
| **`B=2` Concurrent (Zero Cross-Slot Leak)** | **Mean `162.00 tok/s` · Peak `209.72 tok/s`** (`overlap=1.0`) | **`2.30×`** vs V3 `91.3 t/s` (`EN+KO 114.27`, `Py+JSON 209.72`, `0` leak, `0` Hanzi) |
| **Wave 2 V4 Kernel Roofline & Parity** | **`MOE_5X24 390–497 GB/s`** (`91–116%` sust) · `mla_kv -31.3%` · `DFLY_FUSED 2.63 ms` | **`0-ULP` `B=1..8`** canonical FP32 (`max_abs=0.0`, `cos=1.0`), `12/12` PASS, `0` RV32F, `0/480` canary |
| **Long-Context NIAH (`32K / 128K` Warm)** | **`2/2 PASS` · Warm TTFT `195.9 ms / 206.9 ms`** | Warm decode **`117.91 / 114.36 tok/s`** (`2.1×` V3) · Cold `169.4 / 162.7 ptok/s` |
| **V4 Quality, 0-VRAM Vision & Thermal** | **Math `10/10` (`112.8 t/s`) · Python `6/6` (`147.2 t/s`) · Vision `EXACT`** | `0.0 MiB` GDDR6 Vision (`421 ms` ON == `544 ms` OFF `'Red'`, SSE `971 ms`) · Peak **`39.57°C` / `251 W`**, `0` ETH retrains |

### B. V3 Baseline Dual-Slot & `256K` Verification (`bh-hy4-v3` + `orig_rco_hq_sweet_v3`, `93.04 GiB`)

| Metric | Verified QB2 V3 Result (`orig_rco_hq_sweet_v3`) | Reference / Receipts |
|---|---|---|
| **GDDR6 Budget (`2×256K` Dual-Slot)** | **`3,966.49 / 4,080.00 MiB/ch`** (`+113.51 MiB/ch = 3.55 GiB` free) | `93.04 GiB` weights (`-14.63 GiB` vs `sweet_v2`; `674 BFP8 + 74 BFP4`, `0 BFP2`, `0 IQ3`) + `926 MiB/ch` Dual-Slot `2×256K` KV & Indexer |
| **Gate 3 Golden BF16 Oracle Parity** | **`KL = 0.0` · `16/16` greedy · `18/20` top-20** (both prompts) | `8/8` Engram hash exact · `4/4` coherence · `2/2` DFly exact (`ko` logits `0.9893`, `en` logits `0.9796`) |
| **`4K–256K` NIAH & Path B RAM Restore** | **`4/4 PASS`** (`4729 / 5813 / 7492 / 9643`) · Path A `226–350 ms` · Path B `285–1,006 ms` | Up to **`6,450×`** cold speedup at `256K` (`731.6 ms` DMA @ `21.7 GB/s`); Dual `2×256K` `502,067` active tok at `81.11 t/s` (`0` leak) |

### C. Optional Matched-32K Max-Precision Preset (`orig_rco_hq_sweet_v2`, `107.67 GiB`, `--profile zero-pcie-sweet-v2`)

| Metric | Verified QB2 V2 Result (`orig_rco_hq_sweet_v2`) | Reference / Notes |
|---|---|---|
| **AIME25 (`opencompass/AIME2025`, Matched-32K)** | **`100.00%` (`30/30`)** | Official BF16 `99.58%` (**`+0.42 pp`**) · ISTA `Q3_K_S` `100.0%` · Part I `15/15`, Part II `15/15` |
| **GPQA-Diamond (`fingertap/GPQA-Diamond`, Matched-32K)** | **`96.00%` (`48/50`)** | Official BF16 `92.76%` (**`+3.24 pp`**) · ISTA `Q3_K_S` `92.09%` / `IQ2_S` `93.43%` · Physics `22/22`, Chem `22/23`, Biol `4/5` |
| **ARC-Challenge (`allenai/ai2_arc` test, `no_think`)** | **`97.99%` (`293/299`)** | Official BF16 `95.00%` (**`+2.99 pp`**) · `100.0%` parsed |
| **Korean `HAERAE-HUB/KMMLU` (45 Subjects)** | Direct **`70.89%`** (`1,595/2,250`) · HARD Direct **`49.56%`** · HARD CoT **`73.33%`** (`66/90`) | Beats `Muse-Glimmer-1.5-30B` `orig_rco_hq` by **`+5.29 pp` / `+7.22 pp` / `+6.66 pp`** |
| **Single-Stream Zero-PCIe + 5L DFly2.1 Decode** | **`85.53 avg / 123.83 peak tok/s`** | `107.67 GiB` weights (`696 BFP8 + 52 BFP4`, `0 BFP2`) + `6.75 GiB` `1×128K` KV · Peak `42.01°C` across `3,652+` requests |

---

## Comprehensive Report, Engineering Logs & Receipts

- **Deep-Research Technical Report**: [reports/hy4_1_flash_220b_qb2_report.md](./reports/hy4_1_flash_220b_qb2_report.md)
- **Chronological Engineering Logs (`logs/`)**:
  1. [logs/01_gsq_rco_packer_sweet_v2.md](./logs/01_gsq_rco_packer_sweet_v2.md) — Direct BF16 Zero-Double-Quant GSQ-RCO packing (`orig_rco_hq_sweet_v2`, `114.42 / 115 GiB`, `0 BFP2`, `0 IQ3`, 0-VRAM Engram mmap)
  2. [logs/02_bare_metal_fw_turbo_swa1024.md](./logs/02_bare_metal_fw_turbo_swa1024.md) — 4× P300c ABI v3 firmware, Turbo Pass (`0.943 -> 0.385 ms/L`), Shared-KV MLA (`35×` slope drop), DFly2.1 bit-exact (`0 / 3,866,624` diffs), SWA-1024 ring (`3.19×` speedup), and BAR0 single-owner safety discipline
  3. [logs/03_matched_32k_and_kmmlu_eval.md](./logs/03_matched_32k_and_kmmlu_eval.md) — Truncation diagnosis, Unbiased Matched-32K AIME25 (`100%`) / GPQA-Diamond (`96%`) / ARC-C (`97.99%`), Korean KMMLU vs Muse-1.5-30B, and `tt-model-manager` v5.1 publish
- **Sanitized Silicon & Benchmark Receipts (`receipts/`, 40 files: 39 JSON + 1 silicon log)**:
  - **V4 Extreme Roofline (`bh-hy4-v4`, 3 files)**: `hy4_v4_full_receipt.json`, `hy4_v4_vision_receipt.json`, `hy4_v4_post_vision_quick_receipt.json`
  - **V3 Upgrade (`orig_rco_hq_sweet_v3`, 10 files)**: `V3_GOAL_SUMMARY_RECEIPT.json`, `v3_gate1_packer_receipt.json`, `v3_gate2_firmware_static_v2.json`, `v3_stage_a_phase23_e2e.log`, `v3_gate3_parity_receipt.json`, `v3_gate4_c1_v2_receipt.json`, `v3_gate4_c2a_niah_256k_receipt.json`, `v3_gate4_c2b_2x256k_receipt.json`, `v3_gate4_c3_ko_sanity.json`, `v3_quality_math_code.json`
  - **V2 Gate 1–4 & Official Matched-32K / KMMLU (27 files)**: `gate1_packer_sweet_v2_receipt.json`, `gate2_firmware_*`, `gate3_*`, `gate4_*`, `phase1_coherence.json`, `quality_bench_receipt.json`, `hy4_aime25_*`, `hy4_gpqa_diamond_*`, `hy4_arc_challenge_result.json`, `hy4_kmmlu_*`
