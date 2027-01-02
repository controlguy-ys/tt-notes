# Hy4.1-flash (220B MoE) on Tenstorrent QuietBox Blackhole (QB2)

[← Back to Root Router](../../README.md)

## Hugging Face Package (`yunsooJ`)

| Package | Engine / Kind | Quantization & Architecture |
|---|---|---|
| **[yunsooJ/hy4.1-flash-220b-gsq-rco-qb2](https://huggingface.co/yunsooJ/hy4.1-flash-220b-gsq-rco-qb2)** *(V3 release `5a9169d`)* | `bh-hy4-v3` Zero-PCIe C++20 (`http-server`, schema 5.1, community catalog listed) | 220B Hybrid MoE (12 Sparse MLA + 30 SWA-1024 + 41×512E LatentMoE + 4× Engram + 5L DFly2.1 + SigLIP2 Vision), **V3 Default Direct BF16 → `orig_rco_hq_sweet_v3`** (`93.04 GiB` weights: `674 BFP8 + 74 BFP4`, **`0 BFP2`**, **`0 IQ3`**) + **Dual-Slot `2×256K` on-chip KV & 4:1 Auto-Indexer** (`3,966.49 / 4,080.00 MiB/ch`, `+3.55 GiB` headroom) + `B=2×4` concurrent DFly2.1 + `0 MiB` GDDR6 Engram mmap & CPU Vision. Retains optional `orig_rco_hq_sweet_v2` (`107.67 GiB`) Matched-32K precision preset. |

### One-Line Serve & 4 Serving Profiles (`tt-model-manager` v5.1)

```bash
# Default V3 Zero-PCIe + Dual-Slot 2x256K + On-Chip 4:1 Indexer + B=2x4 DFly2.1 + 0-VRAM Vision (orig_rco_hq_sweet_v3)
tt-model serve yunsooJ/hy4.1-flash-220b-gsq-rco-qb2

# Text-only V3 (disables CPU SigLIP2 Vision worker for lower host RAM usage)
tt-model serve yunsooJ/hy4.1-flash-220b-gsq-rco-qb2 --profile zero-pcie-novision

# Deterministic autoregressive V3 (DFly2.1 OFF, ~47.4 tok/s AR baseline)
tt-model serve yunsooJ/hy4.1-flash-220b-gsq-rco-qb2 --profile zero-pcie-nodfly

# Optional Matched-32K max-precision preset (orig_rco_hq_sweet_v2, 107.67 GiB weights)
tt-model serve yunsooJ/hy4.1-flash-220b-gsq-rco-qb2 --profile zero-pcie-sweet-v2
```

| Profile | Preset | Weights / Chip | On-Chip KV & Concurrency | Key Use Case |
|---|---|---:|---|---|
| **`zero-pcie-dfly`** *(default)* | `orig_rco_hq_sweet_v3` | `23.26 GiB` (`93.04 GiB` total) | Dual-Slot `2×256K` + `B=2×4` DFly2.1 | Production long-context (`256K` warm `350 ms / 1.0 s`), dual-user serving, 0-VRAM Vision (`610 ms`) |
| `zero-pcie-novision` | `orig_rco_hq_sweet_v3` | `23.26 GiB` (`93.04 GiB` total) | Dual-Slot `2×256K` + `B=2×4` DFly2.1 | Text-only deployment (`--vision-port 0`) with lower host DDR5 footprint |
| `zero-pcie-nodfly` | `orig_rco_hq_sweet_v3` | `23.26 GiB` (`93.04 GiB` total) | Dual-Slot `2×256K` (`DFly OFF`) | Deterministic autoregressive decode (`~47.4 tok/s`) & latency ablations |
| `zero-pcie-sweet-v2` | `orig_rco_hq_sweet_v2` | `26.92 GiB` (`107.67 GiB` total) | Single-Slot `1×128K` + `5L DFly2.1` | Maximum weight precision (`696 BFP8 + 52 BFP4`), Matched-32K benchmark preset |

---

## Verified 4× Blackhole Silicon Benchmarks

> **Preset Separation Note**: `orig_rco_hq_sweet_v3` (V3 Default, `93.04 GiB`, Dual-Slot `2×256K`, `B=2×4`) and `orig_rco_hq_sweet_v2` (Optional Matched-32K Preset, `107.67 GiB`, Single-Slot `1×128K`) are reported separately below so their verified receipts are never conflated.

### A. V3 Default Production (`orig_rco_hq_sweet_v3`, `93.04 GiB`, `31.04 GiB/chip` live GDDR6)

| Metric | Verified QB2 V3 Result (`orig_rco_hq_sweet_v3`) | Reference / Receipts |
|---|---|---|
| **GDDR6 Budget (`2×256K` Dual-Slot)** | **`3,966.49 / 4,080.00 MiB/ch`** (`+113.51 MiB/ch = 3.55 GiB` free) | `93.04 GiB` weights (`-14.63 GiB` vs `sweet_v2`; `674 BFP8 + 74 BFP4`, `0 BFP2`, `0 IQ3`) + `926 MiB/ch` Dual-Slot `2×256K` KV & Indexer + `62 MiB/ch` RT scratch |
| **V3 Firmware Static & Silicon Gate 2** | **`10/10 PASS`** · `0` RV32F · `0/480` canary · `28.68°C` | `v3_kv_dump_dma` `7.06 / 6.76 GB/s` · `v3_dual_slot_b2x4_bitexact` `8/8` (`cos=1.0`) · `4:1 Indexer` `1.246 ms` (`c0_vs_c1_diff=0`) |
| **Gate 3 Golden BF16 Oracle Parity** | **`KL = 0.0` · `16/16` greedy · `18/20` top-20** (both prompts) | `8/8` Engram hash exact · `4/4` coherence · `2/2` DFly exact (`ko` logits `0.9893`, `en` logits `0.9796`) |
| **Long-Context NIAH (`4K / 32K / 128K / 256K`)** | **`4/4 PASS`** (`4729 / 5813 / 7492 / 9643`) | Cold prefill `114–179.2 tok/s` (`2.27×` v2 at `128K`) · Long-Ctx Zero-PCIe Decode **`56.01 / 53.93 / 49.42–51.37 tok/s`** |
| **Sub-Second Warm Slot TTFT (`Path A` / `Path B`)** | **Path A: `226 / 333 / 337 / 350 ms`** · **Path B: `285 / 525 / 964–1,006 ms`** | Up to **`6,450×`** cold speedup at `256K` · Path B Host-RAM DMA `731.6 ms` @ `21.6–21.7 GB/s` agg |
| **True Dual-User `B=2×4` Concurrent DFly2.1** | **Short: `91.31 tok/s` sum** (`65.83` wall) · **`2×256K`: `81.11 tok/s` sum** (`69.51` wall) | `overlap = 1.0` · `100%` exact greedy (short) · **`502,067` combined active tokens** (`669 / 344 ms` warm TTFT) · zero cross-slot leakage |
| **V3 Quality, Lossless DFly2.1 & Vision** | **Math `10/10` (`100%`) · Python `6/6` (`100%`) · KO `3/3` (`0` Hanzi)** | `3/3` DFly2.1 bit-identical (`dfly_math 90.13`, `dfly_code 77.60`, `ko_math 86.85 tok/s` vs `47.44` AR) · CPU Vision **`610 ms`** TTFT (`0.0 MiB` GDDR6, OCR `7429`) |
| **V3 Thermal & Fabric Endurance** | **Peak `39.57°C`** (`<= 85.0°C` fail-stop) | `0/480` stack canary errors · `0` ETH retrains · `0` uncorrectable codewords |

### B. Optional Matched-32K Max-Precision Preset (`orig_rco_hq_sweet_v2`, `107.67 GiB`, `--profile zero-pcie-sweet-v2`)

| Metric | Verified QB2 V2 Result (`orig_rco_hq_sweet_v2`) | Reference / Notes |
|---|---|---|
| **AIME25 (`opencompass/AIME2025`, Matched-32K)** | **`100.00%` (`30/30`)** | Official BF16 `99.58%` (**`+0.42 pp`**) · ISTA `Q3_K_S` `100.0%` · Part I `15/15`, Part II `15/15` |
| **GPQA-Diamond (`fingertap/GPQA-Diamond`, Matched-32K)** | **`96.00%` (`48/50`)** | Official BF16 `92.76%` (**`+3.24 pp`**) · ISTA `Q3_K_S` `92.09%` / `IQ2_S` `93.43%` · Physics `22/22`, Chem `22/23`, Biol `4/5` |
| **ARC-Challenge (`allenai/ai2_arc` test, `no_think`)** | **`97.99%` (`293/299`)** | Official BF16 `95.00%` (**`+2.99 pp`**) · `100.0%` parsed |
| **Korean `HAERAE-HUB/KMMLU` (45 Subjects)** | Direct **`70.89%`** (`1,595/2,250`) · HARD Direct **`49.56%`** · HARD CoT **`73.33%`** (`66/90`) | Beats `Muse-Glimmer-1.5-30B` `orig_rco_hq` by **`+5.29 pp` / `+7.22 pp` / `+6.66 pp`** |
| **Single-Stream Zero-PCIe + 5L DFly2.1 Decode** | **`85.53 avg / 123.83 peak tok/s`** | **`1.726×`** lossless speedup vs `47.62 tok/s` AR (`5/5` short-gen + `2/2` SWA-1024 crossing bit-identical) |
| **Single-Slot `1×128K` NIAH & Endurance** | **4K / 32K / 128K Cold & Warm PASS** · **Peak `42.01°C`** | Warm TTFT `382 ms` / `625 ms` / `1,775 ms` · `107.67 GiB` weights (`696 BFP8 + 52 BFP4`, `0 BFP2`) + `6.75 GiB` KV · `3,652+` requests |

---

## Comprehensive Report, Engineering Logs & Receipts

- **Deep-Research Technical Report**: [reports/hy4_1_flash_220b_qb2_report.md](./reports/hy4_1_flash_220b_qb2_report.md)
- **Chronological Engineering Logs (`logs/`)**:
  1. [logs/01_gsq_rco_packer_sweet_v2.md](./logs/01_gsq_rco_packer_sweet_v2.md) — Direct BF16 Zero-Double-Quant GSQ-RCO packing (`orig_rco_hq_sweet_v2`, `114.42 / 115 GiB`, `0 BFP2`, `0 IQ3`, 0-VRAM Engram mmap)
  2. [logs/02_bare_metal_fw_turbo_swa1024.md](./logs/02_bare_metal_fw_turbo_swa1024.md) — 4× P300c ABI v3 firmware, Turbo Pass (`0.943 -> 0.385 ms/L`), Shared-KV MLA (`35×` slope drop), DFly2.1 bit-exact (`0 / 3,866,624` diffs), SWA-1024 ring (`3.19×` speedup), and BAR0 single-owner safety discipline
  3. [logs/03_matched_32k_and_kmmlu_eval.md](./logs/03_matched_32k_and_kmmlu_eval.md) — Truncation diagnosis, Unbiased Matched-32K AIME25 (`100%`) / GPQA-Diamond (`96%`) / ARC-C (`97.99%`), Korean KMMLU vs Muse-1.5-30B, and `tt-model-manager` v5.1 publish
- **Sanitized Silicon & Benchmark Receipts (`receipts/`, 37 files: 36 JSON + 1 silicon log)**:
  - **V3 Upgrade (`orig_rco_hq_sweet_v3`, 10 files)**: `V3_GOAL_SUMMARY_RECEIPT.json`, `v3_gate1_packer_receipt.json`, `v3_gate2_firmware_static_v2.json`, `v3_stage_a_phase23_e2e.log`, `v3_gate3_parity_receipt.json`, `v3_gate4_c1_v2_receipt.json`, `v3_gate4_c2a_niah_256k_receipt.json`, `v3_gate4_c2b_2x256k_receipt.json`, `v3_gate4_c3_ko_sanity.json`, `v3_quality_math_code.json`
  - **V2 Gate 1 (Packer)**: `gate1_packer_sweet_v2_receipt.json`
  - **V2 Gate 2 (Firmware)**: `gate2_firmware_phase{1,2,3}_receipt.json`, `gate2_firmware_turbo_receipt.json`, `gate2_firmware_shared_kv_receipt.json`, `gate2_firmware_{bitexact,e512_bitexact,final}_static.json`
  - **V2 Gate 3 (BF16 Golden Oracle Parity)**: `gate3_parity_receipt.json`, `gate3_sweet_baseline_receipt.json`, `phase1_coherence.json`
  - **V2 Gate 4 (Production Perf, DFly2.1, SWA-1024, Long-Context, Vision)**: `gate4_prod_receipt.json`, `gate4_stage_{a,b_4k_32k,c_128k}_receipt.json`, `gate4_swa1024_parity_receipt.json`, `quality_bench_receipt.json`
  - **V2 Official Quantization-Loss & KMMLU Benchmarks**: `hy4_aime25_{result,32k_result}.json`, `hy4_gpqa_diamond_{result,32k_result}.json`, `hy4_arc_challenge_result.json`, `hy4_kmmlu_{direct,cot,hard_direct,hard_cot}_result.json`
