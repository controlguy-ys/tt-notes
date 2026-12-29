# Tenstorrent QuietBox Blackhole (QB2) `tt-lab` 1M-Context Prefill Optimization Report

[← Back to Qwen4-35B-A3B Hub](../README.md)

> **Target Hardware**: Tenstorrent QuietBox 2 (`4× Blackhole P300c`, 480 Tensix cores, 128 GB GDDR6, Ryzen 7 9700X, 249 GiB DDR5)
> **Model & Runtime**: `Qwen4-35B-A3B` (`sc117` + DFlash-2, 3B active, native 1M context) on bare-metal `tt-lab` C++20 / RISC-V firmware (`commit 82d464a`, later extended to `3b8cc5d`)
> **Headline Result**: Reduced 1,048,000-token prefill TTFT from **`228.99 s`** (`166.45 s` `--fast`) down to **`63.09 s` (`16,732 tok/s`)** cold (`58.35 s` / `17,960 tok/s` at 1,325 MHz in `3b8cc5d`) and **`3.39 s` client / `3.07 s` server** on Host RAM prefix cache hit (`1.83 s` in `3b8cc5d`), passing **3/3 1M Needle** and **195/200 (97.5%) GSM8K**.

---

## 1. Runtime Baseline & Hardware Roofline

| Comparison Item | `tt-metal` / `ttnn` (rc5) | Baseline `tt-lab` (`--fast`) | **Optimized `tt-lab` (`1m-fast-blk4-pc`)** |
|---|---|---|---|
| **Host Stack & Dispatch** | Python + TTNN + Metal Trace | Single C++ binary + 120-core persistent firmware | Single C++ + Min-Heap / 7,680 chunk + PCIe DMA cache |
| **1M Cold Prefill TTFT** | `497.60 s` | `166.45 s` | **`63.09 s`** (Exact: `85.96 s`) |
| **1M Re-Query After Doc Switch** | `497.60 s` (single slot) | `166.45 s` (single slot) | **`3.39 s` (Host RAM) / `6.35 s` (NVMe)** |
| **Decode Speed (DFlash-2 GSM8K)** | `139.0 tok/s` | `439.8 tok/s` | **`~440 tok/s`** (identical decode image) |
| **Workload Fit** | Batched vLLM / Vision / DiT | Single-user serial queue | Single-user + fast multi-1M document switching |

### Blackhole P300c × 2 Physical Envelope
- **Compute Grid**: 120 Tensix cores/die (`10×12`), 480 cores total, `1,464 KB` L1 SRAM + write-through L1 data cache per core.
- **Matrix Engine (FPU @ 1.35 GHz)**: `5.4 TFLOPS` LoFi, `2.7 TFLOPS` HiFi2, `1.35 TFLOPS` HiFi4 per core.
- **GDDR6**: 8 channels × 4,080 MiB = `32 GB/die` (`~512 GB/s/die`, `128 GB` / `~2,048 GB/s` aggregate). Full 1M context consumes `3,168 / 4,080 MiB/ch`.
- **Inter-Die Ring**: `0-1-2-3-0` ring (2× 400G links/pair, `50 GB/s/link` unidirectional) driven by a custom `2.8 KB` ERISC1 relay.
- **Qwen4-35B-A3B Hybrid Prefill Topology**: 30× Gated Delta Net (`O(N)`) + 10× Sparse Attention (`QSA`) + Layer-1 hash N-gram PLE. Only the 10 QSA indexers scale as `O(N²)` across all prior 4-token blocks (while Flash SDPA stays `O(N)` over Top-512 blocks = 2,048 tokens).

---

## 2. Silicon X-Ray Cycle Profiling Findings

Instrumenting `PfStatus` inside `brisc_q4_pf.cpp` across all 5 QSA substages (`proj`, `prep`, `idx`, `flash`, `out`) and 4 internal indexer timers (`dram_mcast`, `fpu_mm`, `cpu_filt`, `sync_bar`) at 1,048,000 tokens overturned the initial bottleneck assumptions:

1. **DRAM & FPU were NOT the bottleneck**: Total `idx_k` DRAM read + mcast wait (`dram_mcast`) was only **`2.68 s`** and 3-TRISC FPU matrix multiply (`fpu_mm`) was only **`10.63 s`** across 1M tokens.
2. **`43.85 s` evaporated in pure barrier waits (`sync_bar`)**: The slowest single core's total compute work (`max_core_work`) was only `23.30 s`, yet per-slab barrier synchronization stalled for **`43.85 s`**.
3. **480-Thread Jensen Serialization**: Four RV32 CPUs per core (`BRISC + TRISC 0/1/2`) each triggered `quickselect(1024)` (`~90 µs`) whenever their candidate buffer hit 1,024 entries; synchronizing all 480 threads at every 32-strip slab serialized the tail spikes.
4. **Reverse-Scan Zero-Score Flood & Redundant Tap Writes**: Tokens with many post-ReLU `0.0f` scores repeatedly satisfied `b < min_b` during reverse scans (triggering `quickselect` on every slab), while rewriting the DFlash-2 tap ring (only the last 2,240 tokens are ever read) wasted `2.52 s` across all 256 chunks.

---

## 3. Four Orthogonal Firmware & Runtime Optimizations

1. **SFPU `strip_max` Skip + 512 Binary Min-Heap + 56-Strip Slab (`src/trisc_qsa.h`, `src/q4_pf_qsa_idx.h`)**:
   - Immediately reduces each 16-block score strip in Dst registers via `trisc_qsa_hmax8()` to emit `sc_max_l1`.
   - Hoisted 3-instruction check (`if (*mp < thresh) continue`) skips **`89.6%+`** of strips at 1M context in one load; surviving candidates update a 512-element Binary Min-Heap (`sift_down`, max 9 steps).
   - Zero-score (`0.0f`) blocks are never inserted during scanning and only backfilled at termination if `< 512` non-zero blocks exist, preserving **100% bit-exact Top-512**.
   - Cuts barrier wait from **`43.85 s → 2.57 s` (`17.1×` reduction)**.
2. **Chunk Expansion `4,096 → 7,680` for 100% 120-Core Balance**:
   - `chunk=4096` split 256 `qb4` groups/die across 120 cores (16 cores ran 3 batches while 104 cores ran 2 batches — a `28.9%` imbalance).
   - Expanding `TT_PF_MAX_TOKENS` to **`7,680` (`30 × 256`)** and reorganizing the 32-slot replay buffer (`8 + 8 + 16`, `n_my = 4`) assigns **exact 4 batches to all 120 cores** and cuts 1M chunk launches from 256 → 137 (`-46.5%`).
3. **QSA Block-4 Coalescing (`--pf-idx-blk4`) + F7 LoFi + 1,300 MHz DVFS**:
   - Coalesces adjacent 4-token blocks in the indexer and switches QSA Flash to LoFi (`F7`) at a thermally verified `1,300 MHz` AICLK (`49.8°C` peak, zero throttling across 3× consecutive 1M runs).
4. **Host 256 GiB RAM + NVMe PCIe DMA Prefix Cache (`src/q4_prefix_cache.h`, `q4_pf_handoff.h`)**:
   - Exports compacted GDN/QSA state over `TT_PF_OP_DMA_OUT` to Host RAM (64 GiB LRU) and NVMe persistence, restoring full 1M state via PCIe DMA + `EXPORT_QSA` in `3.07 s` (RAM) / `6.02 s` (NVMe) server time.

---

## 4. Progressive 1M Silicon Benchmark Table

| Optimization Stage | 64K TTFT | 262K TTFT | **1M TTFT (Client)** | **1M Prefill (tok/s)** | `qsa_idx` | `qsa_flash` | Quality / Gate |
|---|---:|---:|---:|---:|---:|---:|---|
| Baseline (`--fast`, F5, 4096) | `2.61 s` | `27.22 s` | `164.95 s` | `6,370` | `82.05 s` | `25.41 s` | PASS 3/3 Needle |
| Step 3A: `smax` + Zero-Skip + Tap-Skip (F5, 4096) | `2.59 s` | `26.60 s` | `152.67 s` | `6,885` | `70.99 s` | `25.04 s` | PASS Exact 3/3 Needle |
| Step 3B: 512 Min-Heap + `slab56` (F5, 4096) | `2.55 s` | `22.95 s` | `108.62 s` | `9,688` | `26.48 s` | `25.51 s` | PASS Exact 3/3 Needle |
| Step 3C: `chunk=7680` Balanced (F5, 1100 MHz) | `2.45 s` | `21.60 s` | `102.56 s` | `10,264` | `24.82 s` | `24.43 s` | PASS Exact 3/3 Needle |
| Step 4A: Exact HiFi2 (F5, 7680, 1300 MHz) | `2.15 s` | `18.78 s` | `88.75 s` | `11,869` | `21.01 s` | `20.72 s` | PASS GSM8K `195/200 (97.5%)` |
| Step 4A: Exact LoFi (F7 + QSA-LoFi, 7680, 1300 MHz) | `2.09 s` | `18.16 s` | `85.96 s` | `12,255` | `20.95 s` | `19.15 s` | PASS 1M d0.1/0.5/0.9 3/3 |
| **Step 4B: Ultra-Fast (F7, 7680, 1300 MHz, `blk4`)** | **`1.88 s`** | **`14.73 s`** | **`63.09 s`** | **`16,732`** | **`8.23 s`** | **`8.84 s`** | **PASS 1M 3/3 · GSM8K 97.5%** |
| **Step 5: Host RAM Prefix Cache HIT (Cross-Doc)** | `~0.15 s` | `0.95 s` | **`3.39 s`** | **`341,107`** | `0.07 s` | `0.00 s` | **PASS Doc A/B Switch** |
| **Step 5: NVMe Prefix Cache HIT (Post-Restart)** | `~0.25 s` | `~1.70 s` | **`6.35 s`** | **`173,969`** | `0.07 s` | `0.00 s` | **PASS Full Reboot Restore** |

---

## 5. Multi-Document Prefix Cache & DVFS Stability Verification

### Cross-Document Prefix Cache Switch (1M Doc A ↔ 262K Doc B + Full Restart)

| Scenario | Prompt Tokens | Reused Tokens | Save / Restore Breakdown | Server TTFT | Client TTFT | Verification |
|---|---:|---:|---|---:|---:|---|
| 1. 1M Doc A Cold Q1 (auto-save) | `1,048,002` | `0` | DMA save `3.80 s` + NVMe `1.73 s` | `68.84 s` | `69.17 s` | PASS `5924-FALCON` |
| 2. 262K Doc B Q1 (overwrites all 4 dies' GDDR6) | `262,002` | `0` | DMA save `0.97 s` + NVMe `0.39 s` | `16.22 s` | `16.31 s` | PASS `6305-KESTREL` |
| 3. 1M Doc A Follow-Up Q2 (Host RAM Hit) | `1,047,990` | `1,047,936` | PCIe `1.37 s` + EXPORT `1.41 s` | **`3.07 s`** | **`3.39 s`** | PASS `5924-FALCON` |
| 4. 262K Doc B Follow-Up Q2 (Host RAM Hit) | `261,990` | `261,952` | PCIe `0.30 s` + EXPORT `0.38 s` | **`0.86 s`** | **`0.95 s`** | PASS `6305-KESTREL` |
| 5. Post Full Server Restart 1M Doc A Q2 (NVMe Hit) | `1,047,990` | `1,047,936` | NVMe `2.92 s` + PCIe `1.40 s` + EXP `1.41 s` | **`6.02 s`** | **`6.35 s`** | PASS `5924-FALCON` |

### DVFS Clock Sweep & Thermal Stability (`--pf-aiclk`)

| Target Clock | Measured AICLK | Peak Temp | 262K TTFT (4096) | 1M TTFT (7680, F5) | Stability Verdict |
|---|---:|---:|---:|---:|---|
| `1,100 MHz` (default) | `1,100 MHz` | `45.0°C` | `22.95 s` | `102.56 s` | Stable |
| `1,200 MHz` | `1,200 MHz` | `44.2°C` | `21.31 s` | `~95.4 s` | Stable |
| `1,250 MHz` | `1,250 MHz` | `45.2°C` | `20.60 s` | `~92.0 s` | Stable |
| **`1,300 MHz` (deployed)** | **`1,293–1,300 MHz`** | **`49.8°C`** | **`19.94 s`** | **`88.75 s`** | **3× consecutive 1M runs, zero throttling** |
| `1,350 MHz` (`host_fmax=0`) | Uncapped | N/A | Timeout | Timeout | Unsuitable (P300c power-droop hang) |

---

## 6. Deployment & Source Summary (`commit 82d464a`)

- **Modified Scope**: 22 files (`+1,526 / -298` lines):
  - `src/trisc_qsa.h`, `src/q4_pf_qsa_idx.h`: SFPU `strip_max`, 512 Min-Heap, `slab_s=56`, `n_my=4`, `--pf-idx-blk4`
  - `src/q4_pf_fw.h`, `q4_pf_{gr,gdn,moe,qsa}*`: `TT_PF_MAX_TOKENS=7680` dynamic L1/DRAM offsets and QSA-Flash LoFi
  - `src/q4_prefix_cache.h`, `q4_pf_handoff.h`: Host 256 GB RAM + NVMe Prefix Cache, `TT_PF_OP_DMA_OUT`, `EXPORT_QSA`
  - `src/qwen4_serve.cpp`, `q4_pf_engine.*`: `--pf-aiclk`, `--prefix-cache-*`, Tap-Skip, stage cycle profiling
- **Operational Note**: Always run `tt-smi -r 0,1,2,3` before returning to `tt-lab` after running `tt-metal` / `ttnn` workloads.
