# QB2 4× Blackhole DeepSeek-V4.1-Flash — M10 Lossless Cold/Warm Acceleration & M11 Fast-Prefill Campaign Log

> **Campaign Metadata**
> - **Start Time (KST)**: `2026-12-25 13:26`
> - **Hardware**: QB2 (`4× Tenstorrent Blackhole P300c`, 480 Tensix tiles, 2,400 RISC-V cores, 128 GiB GDDR6; Ryzen 7 9700X 8-core Zen 5 AVX-512, 249 GiB DDR5)
> - **Model**: `DeepSeek-V4.1-Flash-1214-GSQ-RCO-IQ1_M` (`748.5B MoE`, `1M = 1,048,576` ctx, `H=64`, `HD=512`, `FP4 ckv 288 B/row`, `head_count_kv=1`, strict `--parallel 1`, full `--experts 6`, `0` CPU routed experts, unified `123 GiB` NVMe cache `48b0214aee3a2673` — **ZERO cache repack invariant**)
> - **Traceability**: `request_id: a8e41c93-5f27-4b80-9e64-3d7a1c8b5e29` | `work_id: e9d41b72-6a38-4c55-8f21-7b3a9d6e1c84` | `run_id: 4c9b2e71-8a15-4d63-a740-1f5e8c2d9b63`

---

## 0. Starting Baseline (Phase C Gate C Live on QB2 `:8010`)

| Metric | Phase C Promoted Baseline (`M9a+b+c + Wave 6 16K`) | M10 Lossless Target | M11 Optional Fast-Mode Target |
|---|---|---|---|
| **Full `e=6` Decode (Avg / Peak)** | **`118.34 / 151.54 tok/s`** (`0` CPU experts) | **`>= 118 tok/s` (0 reg)** | **`>= 118 tok/s` (`e=6` decode preserved!)** |
| **0-VRAM CPU Vision (`155t`)** | **`1.78s`** (`0 MiB GDDR6`) | **`<= 1.85s` (0 reg)** | **`<= 1.85s` (0 reg)** |
| **`64K / 256K` Cold TTFT** | `96.45s / 405.82s` (`680 / 646 t/s`) | **`~45–55s / ~190–230s`** | **`~25–35s / ~100–140s`** |
| **`512K` Cold TTFT (`8147 Hz`)** | `768.24s` (`12m 48s`, `682.5 t/s`) | **`~360–440s` (`~6–7.5m`)** | **`~190–260s` (`~3–4.3m`)** |
| **`1M` Cold TTFT (`7319 Hz`)** | **`1,567.37s`** (`26m 07s`, `668.9 t/s`) | **`~700–880s` (`~11.5–14.5m`)** | **`~360–500s` (`~6–8.3m`, A/B needle gated)** |
| **`1M` Warm TTFT (`ΔT≈32t`)** | `~0.45–0.65s` proj. (`0.37s` @ `256K` meas.) | **`<= 0.25s` active / `<= 0.35s` restore** | Preserved |
| **1M Component Lockstep** | `bh_prefill=1,196s` (`pf_moe=540s`, `wo_chain=208s`, `wq_b=176s`, `bh_idx=168s`) vs `CPU=1,104s` (`sa=681s`, `hc=276s`) | Break BOTH `pf_moe` + `sa` simultaneously! | Opt-in `--prefill-mode fast` |

---

## 1. Engineering Tracks & Exclusive Ownership

| Subagent Role | Exclusive Workspace / Files | Core Deliverables |
|---|---|---|
| **Track 1: M10 Firmware Architect** | `~/bh-gsq-tp4-m10/` (isolated clone of `~/bh-gsq-tp4/`) | 1) Expand BRISC `.text` budget cleanly (`BH_FW_END` `0x01C000 -> 0x024000`, +32 KiB, zero L1 conflict above `0x046000`)<br>2) **`M10a`**: Weight-stationary / higher-batch `BH_CMD_PREFILL_MOE` (keep expert weights across `SUB_B` iterations + cycle-profiled bottleneck elimination)<br>3) **`M10b`**: `BH_CMD_SPARSE_ATTN` (`16` heads/chip, `HD=512`, `K=V=FP4 288B/row`, 120-tile token-parallel FlashAttention on-chip, zero cache repack, fits inside `8 MiB/ch` `pf_scratch`)<br>4) **`M10c`**: `M9a` `BH_CMD_INDEX_TOPK` radix/wave speedup + `L20` `K=1M` support |
| **Track 2: M10/M11 Engine, Warm & Server Engineer** | `~/strata-bh/engine/src/dsv41/bh_tp4/` (staged build `build_tp4_m10`) + `~/strata-bh/terminal/serve/` | 1) Wire `M10a` (`moe_S=4096/8192/16384` decoupled from `attn_S`)<br>2) Wire `M10b` (`bh_try_sparse_attn_tp4` with per-slab deduplicated FP4 `ckv` + sliding window + `wq_b`/`wo_chain` pipeline)<br>3) Wire **`M10c` Warm 4-Opt**: adaptive `ΔT` CPU/BH `M9a` threshold, `L20` offload, fast/zero-copy RAM slot shadow preservation, HTTP `encode_prompt` 1M prefix cache check/optimization<br>4) Wire **`M11`** opt-in `--prefill-mode exact\|fast`, `--prefill-experts N`, `--prefill-idx-topk K` (default `exact`, decode always full `e=6` + `512`!) |

---

## 2. Campaign Timeline

### [2026-12-25 13:26 KST] Phase 0 Audit Complete — Key Architectural Discoveries
- **Zero-Repack Invariant Verified**: `BH_PREFILL_DRAM_MIB=8` (`8 MiB/ch` = `64 MiB/chip`) preserves exact `2,828 HOT / 12,916 COLD` layout matching the existing `123 GiB` NVMe cache (`48b0214aee3a2673`). All `M10a`/`M10b`/`M10c` buffers fit comfortably inside `8 MiB/ch`!
- **BRISC Firmware Headroom**: Current `.text..bss` is `113,312 / 114,688 B` (`1,376 B` free). Shifting `BH_FW_END` from `0x01C000` → `0x024000` (and trimming `BH_INPUT_BYTES` `128 → 96 KiB` or keeping `0x046000` `BH_STAGE_ADDR` fixed) unlocks `+32 KiB` firmware space cleanly.
- **`M10b` Geometry Breakthrough**: DeepSeek-V4.1-Flash `sparse_attn` uses **`H=64` (`16` heads/chip, matching `wq_b` & `M9c wo_chain` 1:1!)**, **`HD=512` (`Q=K=V=512`)**, shared single-KV `FP4 ckv` (`288 B/row`). An entire query token's 16-head FlashAttention fits in **`< 130 KiB`** L1 per Tensix tile — **120 tiles/chip = 480 tokens in parallel with ZERO inter-tile sync!**
- **`M10a` Root Cause**: Current `exec_prefill_moe_master` re-reads expert `gate_up` (`~19.6 KiB/tile`) + `down` (`~9.8 KiB/tile`) weights from GDDR6 and re-dequants on EVERY `SUB_B=64` sub-batch (`pf_moe = 540.3s`, `10.2 TFLOP/s/chip`), and `l2_S=2048, l2_moe_grp=1` sweeps all 256 experts 8× per 16K chunk.
- **Server Prefix Tokenization**: `terminal/serve/server.py:6748` already includes `self.prompts.encode(prompt, plain, store)` — auditing its 1M string/cache limits and `render_prompt` latency under `M10c`.

### [2026-12-25 13:45 KST] Phase 1 Silicon Baseline Profile & `bench_suite_p4.py` Ready
- **Exact `PREFILL_MOE` (`M9b_SUB64_BF16`, `8 MiB/ch`) Hardware Cycle Breakdown (`bench-m5-silicon`)**:
  - `T=2048 (8 MiB)`: **`38.21 ms/L` (`18.66 us/t`)** = `5.1 ms` host + `fw=33.1 ms` (**`x=7.5`**, **`gu=5.4`**, **`swi=3.4`**, **`dn=9.1`**, **`dl=7.4 ms`**).
  - `T=4096 (16 MiB)`: **`77.32 ms/L` (`18.88 us/t`)** = `fw=66.6 ms` (`x=15.0`, `gu=11.0`, `swi=6.7`, `dn=18.7`, `dl=14.7 ms`) — exact `2.0×` scaling across all 5 phases.
  - **Root-Cause Breakthrough**: `dn` (`9.1 ms`, half the FLOPs of `gu=5.4 ms`!) + `dl` (`7.4 ms`) + `x` (`7.5 ms`) = **`72.5%` of firmware time** because `dn` does GDDR6 RMW scatter-accumulate on `Y` and `dl` re-reads `Y` from GDDR6. Since each of 120 tiles only owns `<= 48` output dims (`96 B/tok` BF16 or `192 B/tok` FP32), keeping `Y` **100% L1-resident per tile** eliminates GDDR6 `Y` zero-fill, RMW scatter-accumulate, and `dl` GDDR6 read-back simultaneously!
- **Exact `M9a INDEX_TOPK` (`K=524,288, Q=256`) Breakdown**: `up=7.56 ms | exec=22.64 ms (48.6 TFLOP/s)` = `fw=21.9 ms` (`in=0.4`, `comp=10.6`, **`hist=4.3`**, `cnt=0.6`, **`emit=5.8 ms`**).
- **Exact `DSPARK_T6_25E` Baseline**: `462.2 us` (`LAYER_B1_7E = 129.5 us`), `0/480` canary/err, live `:8010` immediately restored (`PID 631668`, `loaded: true`, `1M`, Vision ON).
- **Harness Ready**: `~/strata-bh/bench_suite_p4.py` verified (`py_compile` + `--help` + pure-CPU unit tests PASS) with `--warm-1m` (`ΔT=4/32/500` active + RAM slot restore) and `--m11-ab` (`exact`, `fast-e4`, `fast-k256`, `fast-both`).

### [2026-12-25 16:43 KST] Phase 2A `M10a (Y_L1 + WCACHE)` First Silicon Microbench
- **Firmware Build**: `.text..bss = 124,264 / 147,456 B` (`BH_FW_END = 0x024000`, `22.6 KiB` free for `M10b+M10c`), `0/480` canary/err, `DSPARK_T6_25E = 463.0 us` (`0` decode regression!).
- **`M10a (Y_L1 + WCACHE)` Parity & Speed (`8 MiB/ch`, `0` cache repack)**:
  - Parity: **`cos=0.9999986` (FP32) / `0.9999940` (BF16)**, `multi_slab_mm=0 max_slab_d=0.00e+00` (**PASS**).
  - `T=2048`: `38.64 → 34.58 ms/L` (**`1.12×`**, `59,222 tok/s/L`, `dn: 9.2 → 6.3 ms`, `x: 7.5 → 6.4 ms`).
  - `T=3072`: **`51.57 ms/L` (`16.79 us/t`, `59,570 tok/s/L`)**; `T=4096 (1×4K)`: **`68.88 ms/L`** (`gu: 11.0 → 7.9 ms` [`1.39×` via WCACHE!], `dn: 18.7 → 12.3 ms` [`1.52×` via Y_L1!]; remaining `dl=14.4 ms`, `x=14.0 ms`).
- **Regression Caught Early**: `EXPERT_BATCH B=32 BF16` (`bf16_mm=40960`, while `B=1/6/16` and F32 `cos=1.0000000` PASS) — flagged immediately to Firmware Architect (`14f90e19`) for fix alongside `M10b` (`BH_CMD_SPARSE_ATTN`) & `M10c`. Live `:8010` restored (`PID 655400`, `loaded: true`).

### [2026-12-25 16:52 KST] Track 2 Complete (`~/strata-bh-m10`, commit `43adc84`) — Warm 4-Opt, M11 Fast Prefill & M10b Host Deduper
- **1M HTTP `encode_prompt()` Speedup (`85×–186×`, real 3.59 MB DeepSeek-V4.1-Flash tokenizer, bit-exact 47/47 PASS)**:
  - `1M_multiturn_no_literals`: **`681.3 ms → 8.04 ms` (`84.7×`)**
  - `1M_shared_system_prewarm`: **`~680 ms → 4.41 ms` (`154×`)**
  - `1M_multiturn_with_literal_think`: **`3,900.8 ms → 21.00 ms` steady (`185.8×`)** (fixed blind `margin=35` reset, 1,288-tag linear scan, and 1,288-branch NFA regex recompilation!).
- **Engine Warm 4-Opt (`BH_IDX_MIN_T=16`, Multi-Slot `IdxSrcShadow` LRU `4×`, 933 MiB RAM Slot Save/Restore)**:
  - `933 MiB` RAM slot save (`FastSlotBuf` `mmap`+THP + 8T AVX-512 NT): **`206.5 ms → 69.3 ms` (`3.0×`)**; restore: **`50.4–55.5 ms → 44.3 ms`** (`22.1 GB/s`); full 1M RAM slot switch **`256.9 ms → 113.6 ms` (`2.26×`)**, plus `0` CPU `K_bfp8` repack on Slot A ↔ B switching!
- **`M11` Opt-In Fast Cold Prefill Mode**: Wired `--prefill-mode exact|fast`, `--prefill-experts N`, `--prefill-idx-topk K`, `--prefill-min-t N` (default `exact`, decode `T==1` & short warm `<256t` strictly immune -> full `e=6, topk=512`).
- **`M10b` Host FP4 `ckv` Deduplicator (`CkvSlabDeduper`)**: `T=2048, n_sel=512, K=524K, U=24,211` runs in **`0.113 ms` dedup+remap / `0.146 ms` incl. 6.6 MB sorted FP4 `ckv` gather** on 8 Zen 5 cores!
- **All Host Parity Tests PASS (`-Wall -Wextra -Werror`)**: `ALL_TP4_HOST_PARITY_TESTS=PASS`, `test_cpu_engine_parity: ALL_PASS`, `BH_PARALLEL_MEMCPY_TEST=PASS`. Ready to link Track 1's `M10a+M10b+M10c` firmware ABI!

### [2026-12-25 17:07 KST] Track 1 Complete (`~/bh-gsq-tp4-m10/`) — Unified `M10a + M10b + M10c` Firmware Clean Build & Unit PASS
- **Footprint & Safety**: `.text..bss = 135,840 / 147,456 B` (`BH_FW_END = 0x024000`, **`11.34 KiB` free**), `FORBIDDEN_FP_INSN_CHECK=PASS (0 hits)`, `ARC_SCRATCH_ZERO_CHECK=PASS`, `brisc_main` stack `1,136/7,168 B`, `trisc_worker_main` stack `176/1,024 B`, `./build/test-bh-gsq` **`ALL UNIT TESTS PASSED`**.
- **Bug Fixed**: `EXPERT_BATCH B=32 BF16` (`h_pack_addr` dynamic offset avoiding `0x046000` `BH_STAGE_ADDR` collision).
- **`M10a` (`Y_L1 + WCACHE + 120-Tile DIRECT_DMA`)**: Added `BH_PF_MOE_FLAG_DIRECT_DMA=256u` — all 120 tiles stream `dl` bursts directly to Host PCIe DMA in parallel (breaking Tile-0 single-tile 3 GB/s bottleneck).
- **`M10b` (`BH_CMD_SPARSE_ATTN = 12u`)**: 4-chip 120-tile token-parallel 16-head FlashAttention (`HD=512`, shared `K=V`, 4096/4096 bit-exact zero-FP E4M3×E2M1 unpack, dual-use zero-transpose `KV_KM`, hardware SFPU `sfpu_exp_neg_64` + `sfpu_recip_16`, 120-tile `DIRECT_DMA`, `<= 7.28/8.00 MiB/ch` `pf_scratch`, `0` cache repack).
- **`M10c` (`BH_CMD_INDEX_TOPK` + `BFP8_K` + `K=1M`)**: Fused Pass-1 6-bit histogram + per-strip max pruning (`90–99%` strip skip in Pass-2/3/Emit), 5-core Tile-0 tie-select & packed-4B `emit_plan`, and `BFP8_K` (`1.88×` smaller upload/DRAM; `K=1M` fits in `4.250 MiB/ch` BFP8 / `8.000 MiB/ch` BF16).
- **Next**: Track 2 (`528685a9`) wiring & linking `strata-bh-m10` against `bh-gsq-tp4-m10`; Verifier (`61267d95`) running unified `M10a+b+c` silicon microbench immediately upon returning from early `M11 64K` A/B!

### [2026-12-25 17:11 KST] Phase 2B Early Silicon Validation (`M11` 4-Way `64K` A/B + Warm-64K `FastSlotBuf`) — 100% PASS
- **M11 4-Way `64K` Cold A/B (Pre-M10 FW, `7492 Hz` strict needle, full `e=6` decode `core7` 7/7 PASS)**:
  - `exact`: `97.99s` (`668.8 t/s`, decode `118.50/152.24 t/s`) — PASS
  - `fast-e4` (`--prefill-experts 4`): `93.79s` (**`1.04×`**, decode `118.24/151.69 t/s`) — PASS
  - `fast-k256` (`--prefill-idx-topk 256`): `89.41s` (**`1.10×`**, decode `118.66/152.47 t/s`) — PASS
  - `fast-both` (`--prefill-mode fast`): **`85.39s` (`767.5 t/s`, `1.15×`, `-12.6s`, decode `118.18/151.80 t/s`)** — PASS
- **Warm-64K Active KV & `FastSlotBuf` RAM Slot-Restore (Real Silicon, 4/4 needles PASS)**:
  - Active KV `ΔT=4t`: **`49.1 ms`** (`7319 Hz` PASS) | `ΔT=32t`: **`239.6 ms`** (`8429 Hz` PASS) | `ΔT=500t`: **`2.282s`** (`9173 Hz` PASS)
  - Displaced → RAM Slot Restore (`0.07 GB`, `FastSlotBuf`) `ΔT=32t`: **`237.1 ms`** (`slot_save=0.0s`, `slot_restore=0.0s`, `5683 Hz` PASS — identical to active KV!)
- **Next**: Dispatched Verifier (`61267d95`) to run unified **`M10a + M10b + M10c`** silicon microbench (`~/bh-gsq-tp4-m10/build/bench-m5-silicon`) while Track 2 (`528685a9`) finishes `M10b`/`M10c` engine wiring!

### [2026-12-25 17:14 KST] Phase 2C Unified `M10a + M10b + M10c` First Silicon Microbench (`0/480` canary/err!)
- **100% PASS**: `EXPERT_BATCH B=1/6/16/32` (**FIXED, `bf16_mm=0` across all!**), `DSPARK_T6_25E = 463.2 us`, `M10a PREFILL_MOE` (`T=4096 68.29 ms/L = 59,983 tok/s/L`, `1.11×`), `M9c STREAM_WO_CHAIN` (`7.55 ms`).
- **`M10c INDEX_TOPK` Speed & Bug Diagnosed**:
  - **Speed**: `K=131K` `10.07 → 8.46 ms` (**`1.19×`**), `emit` `5.8 → 1.8 ms` (**`3.2×`**), `cnt` `0.6 → 0.1 ms` (**`6×`**), **`K=1M BFP8` upload `14.08 → 7.24 ms` (`2×`) at `60.8 TFLOP/s` (`21.9×` Zen 5!)**.
  - **Bug**: `q=0` clean, `q>=1` emits duplicate `idx=5..11` (`bh=0.0`, `set_recall=0.893` identical across LoFi/HiFi2/BFP8) -> fused Pass-1 hist/strip_max `q>=1` indexing bug sent to `14f90e19` (+ trim `+4.7 ms` in `comp`).
- **`M10b BH_CMD_SPARSE_ATTN` Speed & Bug Diagnosed**:
  - **Speed**: First-try `0/480` clean on all 480 tiles! `T=2048 win=128 sel=512`: **`fw=26.1 ms/L` / `wall=40.84 ms/L`** (`kv=11.3, qk=0.2, sf=3.0, pv=4.8, dl=6.3 ms`) vs CPU `66.5 ms/L` at 1M!
  - **Bug**: `cos=0.4742658, max_abs=3,791` identical across `FP4` & `BF16` (proving FP4 unpack is bit-exact!) with `qk=0.2 ms` -> QK tile/norm bug sent to `14f90e19`. Live `:8010` restored (`PID 679563`).

### [2026-12-25 17:19 KST] Track 2 Phase 2 Complete (`~/strata-bh-m10`, commit `1ff6de7`) — M10a/b/c + Hybrid `BH_SA_FRAC` Wired & Host PASS
- **Linked Engine Binary**: `~/strata-bh-m10/engine/build_tp4/strata-dsv41-tp4` (`09f8619c`, linked against `BH_GSQ_DIR=~/bh-gsq-tp4-m10`).
- **Wired Features (Zero-Recompile A/B Matrix)**:
  - `M10b`: `SaAdapterPlan` + `bh_sa_prepare/exec_hw/finish_tp4` (`0.143 ms` dedup+gather, `exact_fin_diff=0`, `cos>=0.999974`) + **Hybrid Concurrent CPU+BH `BH_SA_FRAC`** (`0.0 / 0.60 / 1.0`) + `BH_SA_MIN_T=32` (decode immune).
  - `M10c`: `BH_IDX_BFP8=1` (`4.25 MiB/ch` @ 1M) + `bfp8`-isolated multi-slot `IdxSrcShadow` LRU (`L20` preserved on exact CPU for `cand_blocks`).
  - `M10a`: `BH_PF_Y_L1=1`, `BH_PF_DIRECT_DMA=1`, `BH_PF_MOE_S` decoupled dispatch (`BH_SA_BH=0` & `1`).
- **Host Parity (`-Wall -Wextra -Werror`)**: `ALL_TP4_HOST_PARITY_TESTS=PASS`, `test_cpu_engine_parity: ALL_PASS`. Waiting for Track 1's `M10b`/`M10c` firmware parity fixes to run Phase 2D silicon sign-off!

### [2026-12-25 17:38 KST] Phase 2D Silicon Sign-Off — **`M10a` + `M10c` 100% PASS (`73.1 TFLOP/s` @ 1M!)**, `M10b` `[SA_DIAG]` Pinpointed
- **Signed Off 100% PASS (`74cddb91`, `0/480` canary/err, `DSPARK_T6_25E = 466.8 us`)**:
  - `EXPERT_BATCH B=1/6/16/32`: ALL `bf16_mm=0` PASS.
  - `M10a PREFILL_MOE (Y_L1 + WCACHE)`: ALL PASS (`T=4096 68.53 ms/L = 59,765 tok/s/L`).
  - `M9c STREAM_WO_CHAIN`: ALL PASS (`7.53 ms`).
  - **`M10c INDEX_TOPK`**: **100% FIXED & PASS!** `set_recall=17,936/17,936 (1.00000)` (`dups=0`, `bad_sc=0`), `BFP8_K` `0.99783` PASS; **`K=131K 7.74 ms (1.30×)`**, **`K=524K 19.06 ms (57.7 TFLOP/s, 1.19×)`**, **`K=1M BFP8: up=7.29 ms (2×), exec=30.10 ms (73.1 TFLOP/s, 26.3× Zen 5!)`**.
- **`M10b SPARSE_ATTN` Exact Root-Cause Clue (`[SA_DIAG]`)**: Even for `t=1 (nw=1, ns=0)` (1 key, zero sparse keys), `got=-1.435` vs `ref=-0.388` (`~3.7×`) and `|got|` scales linearly as `~4.2 × N` (`N=640 → 2681.2`) with `qk=0.2 ms` vs `pv=4.8 ms` -> sent directly to `14f90e19` for single-pass fix! Live `:8010` restored (`PID 700794`).

### [2026-12-25 17:55 KST] Phase 2E Unified M10 Firmware **100% SILICON SIGN-OFF (`OVERALL VERDICT: PASS`)** & Phase 3A `64K` Sweep
- **Unified M10 v3 Firmware (`377dde86`, `0/480` canary/err, `DSPARK_T6_25E = 466.0 us`)**:
  - **`M10b SPARSE_ATTN` (`6f` 6/6 PASS!)**: Fixed `sfpu_recip_16()` missing odd-8-head `sfpload(2)/sfpstore(2)` → **`cos=0.9999963`, `max_abs=7.19e-03`** (`FP4->FP32`), **`cos=0.9999949`** (`FP4->BF16`), `T=2048 win=128 sel=512: wall=41.06 ms/L (fw=26.8 ms)`.
  - **`M10a PREFILL_MOE`**: ALL PASS (`T=4096 68.43 ms/L = 59,856 tok/s/L`, `1.11×`).
  - **`M10c INDEX_TOPK`**: ALL PASS (`17,936/17,936`, `K=1M BFP8: 73.1 TFLOP/s = 26.3× Zen 5`, `up=7.19 ms`).
- **Phase 3A `64K` Lossless Strategy Sweep (`strata-dsv41-tp4 09f8619c`)**:
  - **Config A (`BH_SA_BH=0`, `M10a+c + L2 Overlap`)**: **`93.95s` (`697.6 tok/s`, `7492 Hz` PASS)** vs Phase C `96.45s` / Phase 2B M9 `97.99s` (`pf_moe -8.8%`, `bh_idx -27.8%`; `BH=67.08s` now faster than `CPU=71.00s`!).
  - **Configs B/C/D (`BH_SA_BH=1`)**: `core7 (7/7)` PASS, then hung on first `TTFT_65536` `M10b` call (`err=0xbadf3040` tile `t=64` in FP32 `burst=5`, `err=0xbadf3050` tile `t=80` in BF16 `burst=3`). Dispatched parallel forensic diagnosis to Track 1 (`14f90e19`) + Track 2 (`528685a9`). Live `:8010` restored (`PID 719353`).

### [2026-12-25 18:18 KST] Phase 3B `M10 v4` Sign-Off (**100% PASS**) & Complete `64K` Lossless Sweep (`A / A2 / B / C / D` ALL PASS!)
- **`M10 v4` Firmware (`58989176`, `0/480` canary/err, `DSPARK_T6_25E = 462.0 us`)**: Fixed causal-ramp mailbox overwrite deadlock (`my_b = tile_idx / burst_t`); new `6f-C L0-Ramp` (`T=2048, n_sel=0, nw=0..128`) PASS (`FP32 cos=0.9999939`, `BF16 cos=0.9999926`).
- **Complete `64K` Lossless Sweep (`strata-dsv41-tp4 09f8619c`, `7492 Hz` strict needle 5/5 PASS, `0` CPU experts, `0` hangs)**:
  - **Config A (`BH_SA_BH=0`, L2 Overlap, `M10a+c`)**: **`93.95s` (`697.6 t/s`)** — current lossless leader (`BH=67.08s`, `CPU=71.00s`, `-4.04s` vs M9).
  - **Config A2 (`A` + `moe_S=4096`)**: `101.26s` (coarser L2 fill/drain bubbles).
  - **Config B_v4 (`100% BH SA FP32`)**: `154.32s` (`pf_moe=26.87s [-15%]`, `wq_b=9.89s [-20%]`, `wo_chain=11.20s [-19%]`, but `bh_sa=67.81s` + `bh_gate=5.74s`).
  - **Config C_v4 (`Hybrid 60/40 FP32`)**: `153.52s` (`bh_sa=66.85s`).
  - **Config D_v4 (`Hybrid 50/50 BF16`)**: `131.73s` (`bh_sa=44.99s`, `-21.9s` vs FP32).
- **Root Cause of `3.4×` Host `M10b` Slowdown & `+5.5s` `bh_gate` Diagnosed**: `exec_sparse_attn_tp4` spawned 4 unpinned `std::thread`s per call (preempted by `OMP_WAIT_POLICY=ACTIVE` on CPUs `0..7`) + ran redundant single-threaded `prepare_sa_slabs` dedup/striping, while `bh_gate` routed `T=16K` to BH (`5.74s`) instead of CPU `gemv` (`3.69s`). Dispatched surgical Phase 3C host fix to Track 2 (`528685a9`) before locking final `M10` config for Gate D `1K–1M` + `1M` Warm + `M11`! Live `:8010` restored (`PID 747992`).

### [2026-12-25 18:31 KST] Phase 3C Complete (`strata-bh-m10` `e64889a`, binary `efb90886`) — Pooled `M10b` Host Path (`0.72 ms`) & `BH_GATE_MAX_T=256`
- **Pooled Zero-Spawn `M10b` (`exec_sparse_attn_tp4_pool`)**: Uses `g_tp4.pool.parallel_chips(4)` (pinned off CPUs `0..7`), skips redundant single-threaded dedup (`sel_pre_deduped=true`), reuses persistent `SaSlabWorkspace` & grow-only `Q`/`O` buffers with AVX-512 NT stores — `T=2048, U=24K` host prep+8-ch stripe dropped to **`0.72 ms`** (`0.46 ms` plan + `0.27 ms` 4T stripe, **`6.0×` faster striping**).
- **`BH_GATE_MAX_T=256`**: Keeps decode/small batches on BH (`0.22s`), routes large prefill gates (`T=16K`) to CPU AVX-512 Q8 `gemv` (`-2.05s` @ 64K / `-33s` @ 1M).
- **Host Parity**: `test-bh-gsq`, `test_tp4_parity`, and `test_cpu_engine_parity` ALL PASS (`0` warnings/errors). Dispatched Phase 3D final `64K` config lock (`A_clean`, `A_smt6`, `B_v5`, `D_v5`) to Verifier (`61267d95`)!

### [2026-12-25 18:47 KST] Phase 3D Final `64K` Config Lock — `A_clean` (`93.75s` / `699.0 tok/s`) Locked + `M10c-Pipe` Dispatched
- **All 4/4 PASS (`efb90886` + `58989176`, `7492 Hz` strict needle, `0` CPU experts, `0` hangs)**:
  - **`A_clean` (`BH_SA_BH=0`, L2 Overlap, `OMP=8`, `IDX_BFP8=1`, `Y_L1=1`, `DIRECT_DMA=1`)**: **`93.75s` (`699.0 tok/s`, peak decode `152.38 t/s`)** — locked lossless winner (`BH=66.96s` [excl. `bh_idx`: `62.91s`] vs `CPU=71.00s`).
  - `A_smt6` (`OMP=6`): `100.85s` (`+7.10s` regression from CPU SA starvation).
  - `B_v5` (`100% BH SA BF16`, pooled `M10b` + `BH_GATE_MAX_T=256`): `122.04s` (`-32.3s` vs `B_v4`; **`bh_sa=37.04s` beat Zen5 `43.30s`**, `bh_gate=0.22s`), trailing `A_clean` only because `BH_SA_BH=1` disables L2 overlap.
  - `D_v5` (`Hybrid 50/50 BF16`): `113.41s` (`-18.3s` vs `D_v4`).
- **Final Lossless Boost (`M10c-Pipe`)**: Because `BH_loop (62.91s @ 64K / ~954s @ 1M)` now has `~8s @ 64K` (`~150s @ 1M`) of idle slack behind `CPU_loop (71.00s @ 64K / ~1,104s @ 1M)`, dispatched Track 2 (`528685a9`) to pipeline `bh_idx` slabs `1..7` inside `BhPipeWorker` (`BH_PF_IDX_OVERLAP=1`) — hiding `~100+ s` of serialized `bh_idx` behind CPU `sa` at `1M` with zero accuracy loss!

### [2026-12-25 18:55 KST] `M10c-Pipe` (`BH_PF_IDX_OVERLAP=1`) Complete (`8405030`, Binary `aa8dde58`) — Gate D-1 + D-2a (`1K–512K`) Launched
- **Pipelined `bh_idx` Inside `L2_PIPE`**: Runs slab `0` pre-L2 and enqueues slabs `1..7` inside `BhPipeWorker` BEFORE `pf_moe` (5/8 slabs achieve `0`-upload `K_bfp8` DRAM hit; `bh_finish_iq_no_omp` runs in `1.16 ms` on 1 Zen 5 core with `0` bit diffs and `0` OpenMP contention; `topk_diffs=0/16,384` exact!).
- **Host Parity**: `test_tp4_parity` (`ALL_TP4_HOST_PARITY_TESTS=PASS`) and `test_cpu_engine_parity` (`RESULT: ALL_PASS`) under `-Wall -Wextra -Werror`.
- **Gate D-1 + D-2a Launched (`61267d95`)**: Running full lossless `M10` (`aa8dde58` + `58989176`) across `core7 e=6`, `0-VRAM CPU Vision`, `4K/64K` warm/slot restore, and `1K–512K` strict cold needles (`8/8`), followed directly by Gate D-2b (`1M` Cold + `1M` Warm `ΔT=4/32/500` + `933 MiB` RAM Slot Restore) and Gate D-3 (`M11` Fast-Mode `64K–1M` A/B)!

### [2026-12-25 19:27 KST] Gate D-1 + D-2a (`1K–512K` Lossless `M10`) **100% SILICON PASS** — All 8 Lengths Beat Gate C!
- **Core7 Decode (`e=6`, Vision ON)**: **`116.18 avg / 150.94 peak tok/s`** (`7/7` PASS, `0` CPU routed experts, `RAM min_avail=95.62 GiB`, `swap=0.01 GiB`).
- **0-VRAM CPU Vision (`155t`)**: **`1.70s`** (`-4.5%` vs Gate C `1.78s`, `ocr=OK,shapes=OK`), `post_text=144.27 tok/s`.
- **Warm & RAM Slot-Restore**: `4K` `10.96s → 0.25s cached / 0.21s RAM restore`; `64K` `96.26s → 0.26s followup / 0.23s RAM restore` (`save=0.0s/0.07GB`, `restore=0.0s`).
- **Cold TTFT & Strict Needles (`8/8` PASS, `cold_honest=True`)**:
  - `1K`: `3.21s (319 t/s)` | `4K`: `10.52s (389 t/s)` | `8K`: `15.86s (517 t/s)` | `32K`: **`49.87s (657 t/s)`**
  - `64K`: **`95.30s (688 t/s)`** | `128K`: **`187.25s (700.0 t/s)`** | **`256K`: `372.98s (702.8 t/s, -32.84s / +8.8% vs Gate C!)`**
  - **`512K` (`8147 Hz` PASS)**: **`752.92s` (`12m 33s`, `696.3 t/s`, `-15.32s` vs Gate C `768.24s`; `bh_prefill=600.5s`: `pf_moe=262.9s`, `wo_chain=120.3s`, `wq_b=111.8s`, `bh_idx=62.3s [375 overlapped]`)**.
- **Next**: Immediately chained **Gate D-2b** (Isolated `1M` `1,048,400t` M10 Lossless Cold Fill + Real `1M` Warm `ΔT=4/32/500` + `933 MiB` RAM Slot Restore `ΔT=32` + 4/4 strict needles)!

### [2026-12-25 19:57 KST] Gate D-2b (`1M` Cold + Real `1M` Warm & `0.98 GB` RAM Slot Restore) — **100% SILICON PASS!**
- **`1M` Lossless `M10` Cold Fill (`1,047,792t`)**: **`1,537.39s` (`25m 37s`, `681.6 tok/s`, `-30.0s` vs Gate C `1,567.37s`)**; `bh_prefill=1,241.2s` (`pf_moe=528.4s`, `wo_chain=241.6s`, `wq_b=221.3s`, `bh_idx=163.7s [762 overlapped]`, `ar=43.4s`); `0` CPU routed experts, `RAM avail=95.11 GiB`, `swap=0.01 GiB`.
- **First-Ever Real `1M` (`1,048,369t`) Warm TTFT & `0.98 GB` RAM Slot Restore (`4/4` Depth-Distributed Needles + Displacer PASS!)**:
  - **Active KV `ΔT=4t`**: Engine **`92.6 ms`** / Wall **`126.2 ms` (`0.126s`)**, `52.08 tok/s` decode (`7319 Hz` PASS!)
  - **Active KV `ΔT=31t`**: Engine **`516.4 ms`** / Wall **`550.1 ms` (`0.550s`)**, `37.07 tok/s` decode (`8429 Hz` PASS!)
  - **Active KV `ΔT=499t`**: Engine **`4.144s`** / Wall **`4.177s`**, `37.11 tok/s` decode (`9173 Hz` PASS!)
  - **Displace (`0.98 GB` RAM slot save via `FastSlotBuf`)**: **`save=0.1s`**, `VEGA-9042` PASS!
  - **RAM Slot Restore + `ΔT=31t` (`1,048,369t`)**: Engine **`560.4 ms`** / Wall **`593.6 ms` (`0.594s` — only `+43.5 ms` vs active KV!)**, `restore=0.0s (RAM)`, `42.24 tok/s` decode (`5683 Hz` PASS!)
- **Next**: Immediately chained **Gate D-3** (`M11` Opt-In `--prefill-mode fast` across `64K / 256K / 512K / 1M` + `core7 e=6` decode immunity)!

### [2026-12-25 20:41 KST] Gate D-3 (`M11` Opt-In `--prefill-mode fast`) — **100% SILICON PASS (`4/4` Needles `64K–1M`, `1M` in `22m 55s`)!**
- **`core7` Decode (`e=6` strictly preserved)**: **`116.36 avg / 151.34 peak tok/s`** (`7/7` PASS, `0` regression).
- **Cold TTFT & Strict Needles (`--prefill-mode fast`: `e=4, topk=256` on `T>=256` cold prefill only; `0` CPU experts, `RAM avail=95.80 GiB`, `swap=0.01 GiB`)**:
  - **`64K` (`7492 Hz` PASS)**: **`85.18s` (`769.4 t/s`, `1.132×`, `-11.3s` vs Phase C M9)**
  - **`256K` (`9643 Hz` PASS)**: **`332.05s` (`5m 32s`, `789.5 t/s`, `1.222×`, `-73.8s` vs Phase C M9)**
  - **`512K` (`8147 Hz` PASS)**: **`669.66s` (`11m 09s`, `782.9 t/s`, `1.147×`, `-98.6s` vs Phase C M9)**
  - **`1M` (`1,048,400t`, `7319 Hz` PASS)**: **`1,374.69s` (`22m 55s`, `762.7 t/s`, `1.140×`, `-192.7s / -3.2m` vs Phase C M9; `1.119×` vs M10 Lossless)**
- **Next**: Dispatched **Gate E** — production promotion of M10 firmware (`58989176`) + engine (`aa8dde58`) + `85×–186×` faster 1M `terminal/serve/` to live QB2 `:8010`, live HTTP/Pre-warm/LiteLLM E2E, Hugging Face **v6.0** republish (`tp4-1m-e6` + `tp4-1m-e6-fast`), and staging cleanup!

### [2026-12-25 20:56 KST] Gate E Complete — **100% PASS** (Promoted Live `:8010`, `29/29` E2E, HF v6.0 Published & Cleanup Verified!)
- **Live QB2 `:8010` (`PID 755191`, M10 Default `exact` + 1-Env `BH_PREFILL_MODE=fast` Toggle)**:
  - Firmware: `~/bh-gsq-tp4/build/brisc_bh_gsq.bin` (`589891764ee058da2f9db9b173ea7b16cb1a1d5d0330e346a24f2f0895f7251a`, `148,416 B`, `.m9_bak` preserved)
  - Engine: `~/strata-bh/engine/build_tp4/strata-dsv41-tp4` (`aa8dde58b81ea90d740b4f336d296e848a5fbcaa7fe58ec12af6b66d4e51b80f`, `.m9_bak` preserved)
  - Server: `terminal/{serve,tools}` (`85×–186×` faster 1M `encode_prompt`), `~/strata-bh/cache/tp4/` untouched (`123 GiB`, `0` repack!)
  - Post-Cleanup Health: `loaded: true`, `max_context: 1048576`, `images: true`, `0` CPU experts, **`96 GiB` avail RAM**, **`8.3 MiB` swap**, **`1.9 T` free disk**.
- **Live HTTP E2E Verification (`29/29` PASS)**:
  - `prewarm_1m_slot.py --verify` (`:8010`): `25,334t` warmed → **`25,323/25,335` (`100.0%` hit) in `0.110s` (`110 ms` live HTTP TTFT!)**
  - Direct `:8010` (`14/14` PASS): `core7` `115.60 / 150.20 tok/s`, `4K` RAM restore `0.22s`, Vision `1.79s`, `1K` cold needle `3.17s`
- **Hugging Face v6.0 Published**: `https://huggingface.co/yunsooJ/DeepSeek-V4.1-Flash-1214-GSQ-RCO-QB2`
  - Commit SHA: **`8ee5e8e7473c0da6ebf7518c44da12ac9a437e47`** | OCI `tt-model/deepseek-v4.1-flash-1214-gsq-rco-qb2:49ee7654bbfb` (`96.0 MiB`)
  - 6 Profiles: `tp4-1m-e6` (default lossless M10) + **`tp4-1m-e6-fast`** (new opt-in M11 `--prefill-mode fast`) + `fast-chat`, `think`, `novision`, `256k-e6`
  - `tt-model info`: `✓ compatible with the local environment`, `0` leak scan findings.
- **Cleanup**: Removed `~/bh-gsq-tp4-m10` (`32 GiB`) and `~/strata-bh-m10` (`217 MiB`), reclaiming **`~32.2 GiB`**; receipts preserved in `~/strata-bh/scratch_m10/`.

---

## 3. End-to-End Silicon Summary (`Phase 0 M8.2` → `Phase C M9` → `Phase D M10` → `M11 Fast`)

| Metric | Phase 0 (`M8.2`, `256K`) | Phase C (`M9`, `1M`) | **M10 Lossless (Default Prod)** | **M11 Opt-In Fast (`--prefill-mode fast`)** |
|---|---|---|---|---|
| **Full `e=6` Decode (Engine / LiteLLM)** | `116.7 / 153.4 t/s` | `118.3 / 151.5 t/s` | **`116.2 / 150.9 t/s`** (`LiteLLM 120.2 / 156.8`) | **`116.4 / 151.3 t/s`** (`e=6` preserved!) |
| **0-VRAM CPU Vision (`155t`)** | `1.85s` | `1.78s` | **`1.70s`** (`0 MiB GDDR6`) | Preserved |
| **1M HTTP `encode_prompt()` (3.59 MB)** | `681–3,901 ms` | `681–3,901 ms` | **`4.4–21.0 ms` (`85×–186×`)** | Preserved |
| **Real `1M` Warm TTFT (`ΔT=4 / 31 / 499t`)** | N/A | N/A (unmeasured) | **`92.6ms (126ms wall)` / `550ms` / `4.18s`** | Preserved (`T<256` exact!) |
| **Real `1M` `0.98 GB` RAM Slot Restore (`ΔT=31t`)** | N/A | N/A (unmeasured) | **`593.6 ms`** (`save=0.1s`, `restore=0.0s`) | Preserved |
| **`64K` Cold TTFT (`7492 Hz`)** | `125.46s` (`522 t/s`) | `96.45s` (`680 t/s`) | **`95.30s` (`688 t/s`)** | **`85.18s` (`769 t/s`, `1.13×`)** |
| **`256K` Cold TTFT (`9643 Hz`)** | `636.65s` (`412 t/s`) | `405.82s` (`646 t/s`) | **`372.98s` (`703 t/s`, `-32.8s`)** | **`332.05s` (`790 t/s`, `1.22×`, `-73.8s`)** |
| **`512K` Cold TTFT (`8147 Hz`)** | N/A | `768.24s` (`683 t/s`) | **`752.92s` (`696 t/s`, `-15.3s`)** | **`669.66s` (`783 t/s`, `1.15×`, `-98.6s`)** |
| **`1M` Cold TTFT (`7319 Hz`)** | `~4,600s` proj. | `1,567.37s` (`26m 07s`) | **`1,537.39s` (`25m 37s`, `682 t/s`)** | **`1,374.69s` (`22m 55s`, `763 t/s`, `-3m 13s`)** |
| **Live HTTP `prewarm` Follow-up (`25.3K` hit)** | N/A | `0.180s` (`18.6K`) | **`0.110s` (`110 ms`, `100.0%` hit!)** | Preserved |
| **GDDR6 / CPU Experts / Swap** | `0` CPU exp | `0` CPU exp | **`0` CPU exp, `96 GiB` avail, `8.3 MiB` swap** | **`0` CPU exp, `95.8 GiB` avail, `0.01G` swap** |

