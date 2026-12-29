# QB2 `bh-muse-1k` `orig_rco_hq` `lm_head` BFP4 vs BFP8 Silicon A/B (2026-12-29)

## 1. Background & Patch

In `src/muse_hf_pack.cpp`, `choose_orig_fmt("output.weight", ...)` returned `BH_FMT_BFP8` for `orig_rco_hq` and `orig_bfp8`, and `BH_FMT_BF16` for `orig_bf16`, matching the intent to protect `lm_head` at high precision. However, the `lm_head` packing loop hardcoded `BH_FMT_BFP4` (`cos = 0.9947`, `0.189 GB/chip`).

We patched `src/muse_hf_pack.cpp` so the 10-shard `lm_head` loop honors `const uint32_t lm_fmt = choose_orig_fmt("output.weight", "Q4_K", preset);` (`BH_FMT_BFP8` on `orig_rco_hq` / `orig_bfp8`, `cos = 0.99997`, `+0.169 GB/chip`), verified `s52_matvec` and `muse_exec_lmhead_tile` dynamically dispatch `r->fmt`, and ran a full apples-to-apples silicon A/B test on 4× Blackhole P300c from original BF16 `Muse-Glimmer-1.5-30B`.

---

## 2. Full 4× Blackhole Silicon A/B Results

| Metric | `orig_rco_hq` (`lm_head=BFP4`) **← Live Kept** | `orig_rco_hq_lmbfp8` (`lm_head=BFP8`) | Delta |
|---|---:|---:|---:|
| **Target Runs (`BFP8_b` / `BFP4_b`)** | `159 / 215` | `169 / 205` | `+10 BFP8_b` (`lm_head` shards) |
| **Memory / Chip** | **`5.507 GB`** | `5.676 GB` | `+0.169 GB/chip` |
| **`lm_head` Cosine Similarity** | `0.9947` | **`0.99997`** | `+0.0053` |
| **KMMLU CoT (450q, 0-shot `low`, `1024t`)** | **`77.78%` (`350/450`, parse `99.78%`)** | `77.56%` (`349/450`, parse **`100.00%`**) | `-0.22%p` (-1 question) |
| **KMMLU Domain Breakdown** | STEM `78.42%`, Applied `74.55%`, HUMSS `80.00%`, Other `76.67%` | STEM `77.89%`, Applied **`77.27%`**, HUMSS `79.17%`, Other `70.00%` | Applied `+2.72%p` |
| **KO_20 (20 prompts, `512t`)** | **`15/20 (75.0%)`** | **`15/20 (75.0%)`** | `0.0%p` |
| **B2-KO-3 (JSON PLD Batch=2)** | **`809.5 tok/s`** | `801.4 tok/s` | `-1.0%` (`-8.1 tok/s`) |
| **KMMLU Eff. Aggregate TPS (`workers=2`)** | **`192.7 tok/s`** | `191.5 tok/s` | `-0.6%` |
| **0-VRAM CPU Vision (`:8019`)** | PASS (`Blue`) | PASS (`Red`) | PASS |
| **450q Sustained Chip Temps** | `~50°C` | `46.8–50.7°C` | Healthy |

---

## 3. Conclusion

- For single-quantization packing directly from clean BF16 `Muse-Glimmer-1.5-30B`, `lm_head` in `BFP4_b` (`cos = 0.9947`) shows zero measurable accuracy degradation relative to `BFP8_b` (`77.78%` vs `77.56%`, `KO_20 75.0%` tie) while saving `0.17 GB/chip` and delivering `+1.0%` higher peak decode throughput (`809.5` vs `801.4 tok/s`).
- **Live Decision**: Keep QB2 live `muse-zero-pcie.service` on `orig_rco_hq` (`5.51 GB/chip`, `77.78%`, `809.5 tok/s`), while retaining the `muse_hf_pack.cpp` `choose_orig_fmt` fix for future `orig_bfp8` / `orig_bf16` packs.
- **Receipts**:
  - `receipts/qb2/muse-glimmer-1.5-30b/kmmlu_cot_rco_hq_result.json` vs `kmmlu_cot_rco_hq_lmbfp8_result.json`
  - `receipts/qb2/muse-glimmer-1.5-30b/ko_20_qb2_rco_hq_result.json` vs `ko_20_qb2_rco_hq_lmbfp8_result.json`
  - `receipts/qb2/muse-glimmer-1.5-30b/korean_bench_rco_hq_result.json` vs `korean_bench_rco_hq_lmbfp8_result.json`
