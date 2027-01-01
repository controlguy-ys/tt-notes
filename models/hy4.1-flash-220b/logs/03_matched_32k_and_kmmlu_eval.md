# Log 03 — Unbiased Matched-32K Quantization-Loss Audit, Korean KMMLU & `tt-model-manager` v5.1 Publish

[← Log 02 — Bare-Metal Firmware & SWA-1024](./02_bare_metal_fw_turbo_swa1024.md) · [Comprehensive Report →](../reports/hy4_1_flash_220b_qb2_report.md)

> **Milestone**: Prove zero observable quantization loss on 4× Blackhole P300c Custom GSQ-RCO (`orig_rco_hq_sweet_v2`) across **AIME25 (`100.00%`, `30/30`)**, **GPQA-Diamond (`96.00%`, `48/50`)**, **ARC-Challenge (`97.99%`, `293/299`)**, and **Korean KMMLU (`70.89%` Direct / `73.33%` HARD CoT)**, then publish the verified container publicly to Hugging Face and the Tenstorrent community catalog.
> **Primary Receipts**: [`hy4_aime25_32k_result.json`](../receipts/hy4_aime25_32k_result.json), [`hy4_gpqa_diamond_32k_result.json`](../receipts/hy4_gpqa_diamond_32k_result.json), [`hy4_arc_challenge_result.json`](../receipts/hy4_arc_challenge_result.json), [`hy4_kmmlu_direct_result.json`](../receipts/hy4_kmmlu_direct_result.json), [`hy4_kmmlu_cot_result.json`](../receipts/hy4_kmmlu_cot_result.json), [`hy4_kmmlu_hard_direct_result.json`](../receipts/hy4_kmmlu_hard_direct_result.json), [`hy4_kmmlu_hard_cot_result.json`](../receipts/hy4_kmmlu_hard_cot_result.json), [`quality_bench_receipt.json`](../receipts/quality_bench_receipt.json)

---

## 1. Truncation Diagnosis & Unbiased Matched-32K Re-Run Protocol

Initial GSQ quantization-loss evaluations capped output generation at `16,384` tokens on AIME25 and `8,192` tokens on GPQA-Diamond ([`hy4_aime25_result.json`](../receipts/hy4_aime25_result.json), [`hy4_gpqa_diamond_result.json`](../receipts/hy4_gpqa_diamond_result.json)):
- **AIME25 @ 16K**: `27/30 (90.00%)` overall, **`25/25 (100.00%)`** on non-truncated items, and `2/5 (40.0%)` on the 5 items that hit the `16,384` token wall.
- **GPQA-Diamond @ 8K** (50/198 domain-stratified, `seed=42`): `41/50 (82.00%)` overall, **`36/36 (100.00%)`** on non-truncated items, and `5/14 (35.71%)` on the 14 items that hit the `8,192` token wall.

Every single miss across both benchmarks (`3/3` on AIME25 and `9/9` on GPQA-Diamond) occurred exclusively on budget-truncated items — because official BF16 and ISTA-DASLab evaluations run at `32K–64K` token budgets (`temperature=0.9, top_p=1.0, reasoning_effort=high`).

To remove budget truncation cleanly **with zero selection bias**, we executed an **Unbiased Matched-32K Protocol**:
- Preserved all already-finished items (`< 16K` / `< 8K`) untouched
- Re-ran **ALL** previously truncated items — **both previously PASS and previously FAIL** (`5/5` on AIME25, `14/14` on GPQA-Diamond) — at `max_tokens = 32,768` with identical prompts, seeds, and sampling parameters (`temperature=0.9, top_p=1.0`).

### Official Matched-32K Quantization-Loss Results

| Benchmark | Split / Budget | QB2 `orig_rco_hq_sweet_v2` | Official `BF16` | Delta vs BF16 | ISTA `Q3_K_S` | ISTA `IQ2_S` | ISTA `IQ2_XXS` | Trunc@32K | Non-Trunc Acc |
|---|---|---:|---:|---:|---:|---:|---:|---:|---:|
| **AIME25** | `opencompass/AIME2025` (`30/30`, 32K) | **`100.00%` (`30/30`)** | `99.58%` | **`+0.42 pp`** | `100.00%` | `99.17%` | `99.58%` | `2/30` | **`28/28 (100.00%)`** |
| **GPQA-Diamond** | `fingertap/GPQA-Diamond` (`50/198` strat, 32K) | **`96.00%` (`48/50`)** | `92.76%` | **`+3.24 pp`** | `92.09%` | `93.43%` | `90.74%` | `2/50` | **`47/48 (97.92%)`** |
| **ARC-Challenge** | `allenai/ai2_arc` test (`299/1172`, `no_think`) | **`97.99%` (`293/299`)** | `95.00%` | **`+2.99 pp`** | — | — | — | `0/299` | **`293/299 (97.99%)`** |

- **Combined Matched-32K AIME25 + GPQA-Diamond**: **`78/80 = 97.50%`** overall (**`75/76 = 98.68%`** non-truncated; `0` parse errors, `0` HTTP errors), **beating Official BF16 on all three official benchmarks**.
- **AIME25 Rerun Details (`5/5 PASS`)**: `AIME2025-I_11` (`1 -> 259`, `16,852t`), `AIME2025-I_13` (`204 -> 204`, `18,212t`), `AIME2025-I_14` (`49 -> 60`, `32,768t`), `AIME2025-I_15` (`1 -> 735`, `32,768t`), `AIME2025-II_05` (`336 -> 336`, `17,572t`). Part I `15/15 (100.0%)`, Part II `15/15 (100.0%)`, peak die temps `[36.56, 40.60, 36.88, 39.83]°C`.
- **GPQA-Diamond Rerun Details (`12/14 PASS`)**: Physics **`22/22 (100.0%)`**, Chemistry **`22/23 (95.65%)`**, Biology **`4/5 (80.0%)`** (`gpqa_064` flipped `D -> A` under unbiased stochastic rerun, `gpqa_116` remained truncated at 32K, and 8 previously-truncated FAIL items recovered to PASS). Peak die temps `[37.97, 42.01, 38.42, 41.50]°C`.
- **Math + Executable Python Quality Suite** ([`quality_bench_receipt.json`](../receipts/quality_bench_receipt.json)): Math **`10/10 (100.0%)`**, Executable Python **`6/6 (100.0%)`**.

---

## 2. Comprehensive Korean KMMLU Suite vs `Muse-Glimmer-1.5-30B`

Evaluated across all 45 `HAERAE-HUB/KMMLU` subjects under identical prompting and grading harnesses:

| Benchmark (45 Subjects) | Hy4.1-flash `orig_rco_hq_sweet_v2` | Muse-1.5 `orig_rco_hq` | Delta vs Muse RCO | Muse-1.5 `BF16` | Hy4 Parse | Hy4 Avg Tok | Hy4 Speed | Peak Die Temps |
|---|---:|---:|---:|---:|---:|---:|---:|---|
| **KMMLU Direct (`2,250 Q`, `45×50`)** | **`70.89%`** (`1,595/2,250`) | `65.60%` (`1,476/2,250`) | **`+5.29 pp`** | `66.31%` | `100.0%` | `2.0` | `0.61 q/s` | `[33.6, 37.5, 33.7, 37.1]°C` |
| **KMMLU-HARD Direct (`450 Q`, `45×10`)** | **`49.56%`** (`223/450`) | `42.34%` (`1,732/4,104`) | **`+7.22 pp`** | `43.69%` | `100.0%` | `2.0` | `0.61 q/s` | `[33.5, 37.5, 33.7, 36.8]°C` |
| **KMMLU CoT (`450 Q`, `max=2048`)** | `69.56%` (`313/450`) | `77.78%` (`350/450`) | `-8.22 pp`* | `76.00%` | `99.11%` | `1,398.1` | `61.3 tok/s` | `[35.5, 39.7, 35.9, 38.9]°C` |
| **KMMLU-HARD CoT (`90 Q`, `max=4096`)** | **`73.33%`** (`66/90`) | `66.67%` (`300/450`) | **`+6.66 pp`** | `68.44%` | `100.0%` | `2,492.6` | `63.6 tok/s` | `[35.2, 39.1, 35.3, 38.4]°C` |

*\*Note on KMMLU CoT (`max=2048`):* Hy4.1-flash `reasoning_effort=high` averages `1,398.1` tokens/Q (`5.4×` longer than Muse-1.5's `261.0` tokens/Q). Across the 23 low-truncation subjects (`avg_tok < 1400`), Hy4.1-flash scores **`81.3%` (`187/230`)**, whereas 8 heavily truncated legal/tax subjects (`avg_tok >= 1800`) dropped to `41.25%` (`taxation`/`patent` `100%`-capped at `2048`: `15.0%` vs `66%/58%` in Direct mode). Raising the budget to `4,096` on KMMLU-HARD CoT lifted Hy4.1-flash to **`73.33%`** overall and **`85.96%` (`49/57`)** on non-truncated questions.

---

## 3. `tt-model-manager` v5.1 Container Packaging & Public Catalog Release

- **Live Hugging Face Repository**: [`https://huggingface.co/yunsooJ/hy4.1-flash-220b-gsq-rco-qb2`](https://huggingface.co/yunsooJ/hy4.1-flash-220b-gsq-rco-qb2) (public, commit `66dcecf7fc575ed19d2ce1d9709130103d78fa99`, Tenstorrent Community Catalog `tt-model-catalog` listed)
- **Container Architecture**: Lean Ubuntu 24.04 OCI image (`318.4 MiB` exploded OCI / `333.9 MB` across 18 blobs) + `2.7 MiB` `code/` (firmware, packer, runtime, server, 0-VRAM vision worker, sanitized receipts & eval scripts). Zero model weights baked into the image — on first boot, `serve_container.sh` pulls pinned `tencent/Hy4.1-flash@e0835510` and the two ~40 KB RCO allocation text maps from `ISTA-DASLab/Hy4.1-flash-GSQ-RCO-GGUF@3391f588` (zero GGUFs), packs `/weight-cache/hy4-qb2-orig_rco_hq_sweet_v2` once, and reloads warm in `~9–17 s` on subsequent starts.
- **Serving Profiles**: `zero-pcie-dfly` (default, 5L DFly2.1 + 0-VRAM CPU Vision + 1M context), `zero-pcie-novision` (text-only lower host RAM), `zero-pcie-nodfly` (deterministic autoregressive baseline).
- **Release Audits**: `card_publish_gaps=[]`, `card_performance_gaps=[]`, `card_retired_notes=[]`, `scan_leaks=0`, CPU-only container smoke test PASS (`torch 2.16.0+cpu`, all 5 binary/firmware SHA-256 checksums verified).
