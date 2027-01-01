# Hy4.1-flash (220B MoE) on Tenstorrent QuietBox Blackhole (QB2)

[← Back to Root Router](../../README.md)

## Hugging Face Package (`yunsooJ`)

| Package | Engine / Kind | Quantization & Architecture |
|---|---|---|
| **[yunsooJ/hy4.1-flash-220b-gsq-rco-qb2](https://huggingface.co/yunsooJ/hy4.1-flash-220b-gsq-rco-qb2)** | `bh-hy4` Zero-PCIe C++20 (`http-server`, schema 5.1, community catalog listed) | 220B Hybrid MoE (12 Sparse MLA + 30 SWA-1024 + 41×512E LatentMoE + 4× Engram + 5L DFly2.1 + SigLIP2 Vision), **Direct BF16 → `orig_rco_hq_sweet_v2`** (`107.67 GiB` weights: `696 BFP8 + 52 BFP4`, **`0 BFP2`**, **`0 IQ3`**) + `6.75 GiB` 128K on-chip KV (`114.42 / 115.0 GiB`), `0 MiB` GDDR6 Engram mmap & CPU Vision |

```bash
tt-model serve yunsooJ/hy4.1-flash-220b-gsq-rco-qb2
```

---

## Verified 4× Blackhole Silicon Benchmarks

| Metric | Verified QB2 Result (`orig_rco_hq_sweet_v2`) | Reference / Notes |
|---|---|---|
| **AIME25 (`opencompass/AIME2025`, Matched-32K)** | **`100.00%` (`30/30`)** | Official BF16 `99.58%` (**`+0.42 pp`**) · ISTA `Q3_K_S` `100.0%` · Part I `15/15`, Part II `15/15` |
| **GPQA-Diamond (`fingertap/GPQA-Diamond`, Matched-32K)** | **`96.00%` (`48/50`)** | Official BF16 `92.76%` (**`+3.24 pp`**) · ISTA `Q3_K_S` `92.09%` / `IQ2_S` `93.43%` · Physics `22/22`, Chem `22/23`, Biol `4/5` |
| **ARC-Challenge (`allenai/ai2_arc` test, `no_think`)** | **`97.99%` (`293/299`)** | Official BF16 `95.00%` (**`+2.99 pp`**) · `100.0%` parsed |
| **Korean `HAERAE-HUB/KMMLU` (45 Subjects)** | Direct **`70.89%`** (`1,595/2,250`) · HARD Direct **`49.56%`** · HARD CoT **`73.33%`** (`66/90`) | Beats `Muse-Glimmer-1.5-30B` `orig_rco_hq` by **`+5.29 pp` / `+7.22 pp` / `+6.66 pp`** |
| **Math + Executable Python Quality Suite** | **Math `10/10` (`100%`) · Python `6/6` (`100%`)** | Verified live over OpenAI API |
| **Zero-PCIe + On-Chip 5L DFly2.1 Decode** | **`85.53 avg / 123.83 peak tok/s`** | **`1.726×`** lossless speedup vs `47.62 tok/s` AR (`5/5` short-gen + `2/2` SWA-1024 crossing bit-identical) |
| **Long-Context NIAH + Warm Slot Restore** | **4K / 32K / 128K Cold & Warm PASS** | Warm TTFT **`382 ms` / `625 ms` / `1,775 ms`** (**`111×–927×`** speedup); `1M` (`1,048,576`) context configured |
| **0-VRAM Host-CPU Vision (`SigLIP2-So400m`)** | **PASS (`1.35 s` TTFT, `0.0 MiB` GDDR6)** | OCR `7429` + color verification, standalone BF16 CPU sidecar |
| **Silicon Thermal & Fabric Endurance** | **Peak `42.01°C`** (`<= 85.0°C` fail-stop) | `0/480` stack canary errors · `0` ETH retrains · `0` uncorrectable codewords |

---

## Comprehensive Report, Engineering Logs & Receipts

- **Deep-Research Technical Report**: [reports/hy4_1_flash_220b_qb2_report.md](./reports/hy4_1_flash_220b_qb2_report.md)
- **Chronological Engineering Logs (`logs/`)**:
  1. [logs/01_gsq_rco_packer_sweet_v2.md](./logs/01_gsq_rco_packer_sweet_v2.md) — Direct BF16 Zero-Double-Quant GSQ-RCO packing (`orig_rco_hq_sweet_v2`, `114.42 / 115 GiB`, `0 BFP2`, `0 IQ3`, 0-VRAM Engram mmap)
  2. [logs/02_bare_metal_fw_turbo_swa1024.md](./logs/02_bare_metal_fw_turbo_swa1024.md) — 4× P300c ABI v3 firmware, Turbo Pass (`0.943 -> 0.385 ms/L`), Shared-KV MLA (`35×` slope drop), DFly2.1 bit-exact (`0 / 3,866,624` diffs), SWA-1024 ring (`3.19×` speedup), and BAR0 single-owner safety discipline
  3. [logs/03_matched_32k_and_kmmlu_eval.md](./logs/03_matched_32k_and_kmmlu_eval.md) — Truncation diagnosis, Unbiased Matched-32K AIME25 (`100%`) / GPQA-Diamond (`96%`) / ARC-C (`97.99%`), Korean KMMLU vs Muse-1.5-30B, and `tt-model-manager` v5.1 publish
- **Sanitized Silicon & Benchmark Receipts (`receipts/`, 27 JSON files)**:
  - **Gate 1 (Packer)**: `gate1_packer_sweet_v2_receipt.json`
  - **Gate 2 (Firmware)**: `gate2_firmware_phase{1,2,3}_receipt.json`, `gate2_firmware_turbo_receipt.json`, `gate2_firmware_shared_kv_receipt.json`, `gate2_firmware_{bitexact,e512_bitexact,final}_static.json`
  - **Gate 3 (BF16 Golden Oracle Parity)**: `gate3_parity_receipt.json`, `gate3_sweet_baseline_receipt.json`, `phase1_coherence.json`
  - **Gate 4 (Production Perf, DFly2.1, SWA-1024, Long-Context, Vision)**: `gate4_prod_receipt.json`, `gate4_stage_{a,b_4k_32k,c_128k}_receipt.json`, `gate4_swa1024_parity_receipt.json`, `quality_bench_receipt.json`
  - **Official Quantization-Loss & KMMLU Benchmarks**: `hy4_aime25_{result,32k_result}.json`, `hy4_gpqa_diamond_{result,32k_result}.json`, `hy4_arc_challenge_result.json`, `hy4_kmmlu_{direct,cot,hard_direct,hard_cot}_result.json`
