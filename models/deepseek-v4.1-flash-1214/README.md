# DeepSeek-V4.1-Flash-1214 (748.5B MoE) on Tenstorrent QuietBox Blackhole (QB2)

[← Back to Root Router](../../README.md)

## Hugging Face Package (`yunsooJ`)

| Package | Engine / Kind | Quantization & Architecture |
|---|---|---|
| **[yunsooJ/DeepSeek-V4.1-Flash-1214-GSQ-RCO-QB2](https://huggingface.co/yunsooJ/DeepSeek-V4.1-Flash-1214-GSQ-RCO-QB2)** | `bh-gsq-tp4` v6.2 / M12 v4.2 (`http-server`, schema 5.1) | 748.5B MoE (`15,744` experts, **100% GDDR6 / `0` CPU experts**, `123 GiB`: `2,828 BFP2 + 12,916 TQ1_75`) + Engram `IQ4_NL` + DSpark-3 `MXFP4` + `mmproj-Q8_0` Vision + 4-Lane Smart Queue |

---

## Verified 4× Blackhole Silicon Benchmarks

| Metric | Verified Result | Notes |
|---|---|---|
| **Decode Throughput (Core-7)** | **`116.20 avg / 150.86 peak tok/s`** | `0` CPU experts, `98.2%` GDDR6 utilization, `DSPARK_T6_25E = 459.7–462.0 us` |
| **1K / 64K Cold Prefill** | `1K: 2.43s` · `64K: 62s` (`1,057 tok/s`) | M10/M11 fused on-chip prefill MoE + causal ramp |
| **1M (`1,048,576`) Cold / Warm TTFT** | Cold `18m42s` · **Warm `129 ms`** | 64–80 GiB host RAM `FastSlotBuf` slot pool + prefix restore |
| **1M Needle-in-a-Haystack** | **4 / 4 PASS** | Verified across 1M token window |
| **Core-7 Quality Suite** | **7 / 7 PASS** | `0/480` canary/error flags, `0` ETH retrains |
| **0-VRAM Vision (`mmproj-Q8_0`)** | **PASS (`1.80s`)** | Host-side vision encoder, `0 B` GDDR6 |
| **Multi-User Scheduling** | **4-Lane Cache-Aware Preemptive Smart Queue** | Verified S1–S5 concurrency without KV slot thrashing |

---

## Engineering Logs & Receipts

- **Chronological Logs (`logs/`)**:
  1. [logs/01_bh_gsq_engine_architecture.md](./logs/01_bh_gsq_engine_architecture.md) — Bare-metal Blackhole GSQ-RCO engine architecture
  2. [logs/02_1m_prefill_m9.md](./logs/02_1m_prefill_m9.md) — M9 1M-context prefill & slot-pool bring-up
  3. [logs/03_cold_warm_m10_m11.md](./logs/03_cold_warm_m10_m11.md) — M10–M11 cold & warm TTFT acceleration
  4. [logs/04_smart_queue_multiuser.md](./logs/04_smart_queue_multiuser.md) — 4-lane cache-aware Smart Queue silicon verification
  5. [logs/05_m12_1000tps.md](./logs/05_m12_1000tps.md) — M12 throughput ceiling analysis & v4.2 sign-off
- **Raw Silicon Receipts (`receipts/`, 6 JSON files)**:
  - `bench_tp4_m9_wave6.json`, `bench_tp4_m10_m11.json`, `bench_tp4_m12_v42.json`, `silicon_results.json`
  - `smart_queue_silicon_s1_s5.json`, `smart_queue_silicon_reverify_s4_s5.json`
