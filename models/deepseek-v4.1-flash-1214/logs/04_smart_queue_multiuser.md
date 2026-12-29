# QB2

> **Campaign Metadata**
> - **Start Time (KST)**: `2026-12-25 21:12`
> - **Target Stack**: QB2 `4× Blackhole P300c` (`:8010`, M10+M11 `1M` DeepSeek-V4.1-Flash, `96 GiB` avail RAM, `64→80 GiB` `FastSlotBuf`)
> - **Traceability**: `request_id: f4b82e19-3d64-4c71-a905-8e1c4d7b2f63` | `work_id: a7c39d51-2e84-4f16-b502-9d4e7a1c8b30` | `run_id: 6d2a8f43-9c17-4b50-8e31-5a9c2d7e4b18`

---

## 0. Design Objectives & Invariants
1. **Phase 1 (LiteLLM + OpenWebUI + QB2 Slot Pool)**:
   - Configure clean LiteLLM multi-user tiers/policies (interactive user fairness + `1M` batch/prewarm separation) without breaking existing keys (`svc-vm-agent` or user keys!).
   - Expand QB2 `STRATA_DS4_SLOT_CAP=64`, `STRATA_DS4_SLOT_GB=80` (within `96 GiB` avail RAM headroom).
2. **Phase 2 (`server.py` Cache-Aware `SmartScheduler` replacing dumb `self.fifo`)**:
   - Tokenize with M10 `PromptEncoder` (`4–21 ms` @ 1M) BEFORE queuing + match against exact engine slot prefix index to compute true `ΔT`.
   - 4-Lane priority scheduler: **P0 Express** (`ΔT <= 64t`, active-slot affinity), **P1 Interactive** (`64 < ΔT <= 8,192t`, per-user DRR fairness + 20s anti-starvation aging), **P2 Sliced Bulk Cold** (`ΔT > 8,192t`), **P3 Idle Prewarm** (yields immediately to P0/P1/P2).
   - Immediate streaming `200 OK` + SSE queue heartbeat comments (`: queued ...`), instant `ClientGone` eviction, and `/props` + `/health` + Prometheus queue metrics!
3. **Phase 3 (`ds4_main.cpp` Zero-Waste `kv_only=1` Preemptive Slicing + Per-Request Dynamic `prefill_mode=exact|fast`)**:
   - Expose `kv_only=1` (0-token prefill-only slice skipping YOCO `L20..L39` on intermediate slices -> **0% extra compute overhead**!) and `prefill_mode=exact|fast` per `GEN` command in `ds4_main.cpp` + `ds4_model_tp4.cu`.
   - Slice P2 bulk cold prompts (`ΔT > 8,192t`) into `8K`/`16K` resumable `kv_only=1` quanta yielding to P0/P1 between every slice via `FastSlotBuf`, auto-engaging `prefill_mode=fast` ONLY when P0/P1 waiters exist (single-user stays 100% lossless `exact`!).
   - **Hard Invariants**: Zero decode regression (`>= 116 tok/s` full `e=6`), zero cache repack (`123 GiB` NVMe cache untouched), zero accuracy degradation (strict needle PASS across sliced P2 AND concurrent P0/P1 users!).

---

## 1. Timeline

### [2026-12-25 21:12 KST] Phase 0 Reconnaissance Started

### [2026-12-25 21:33 KST] Phase 3 Engine Complete (`~/strata-bh-sq/`, Binary `7eea55f4`) — Zero-Waste `kv_only=1` + Per-Request `prefill_mode` (0-Bit Diff PASS!)
- **Wire Protocol (`src/dsv41/ds4_req.hpp`, `ds4_main.cpp`)**: Added `GEN 0 kv_only=1 after=<N> [prefill_mode=exact|fast] [prefill_experts=<E>] [prefill_idx_topk=<K>] <ids>` → `DONE 0 <prompt_len> <prompt_ms> 0.0 stop 0 0 <reused> 0 0`.
- **Two Latent Bugs Caught & Fixed**:
  1. `YocoSlicePlan` (`ds4_yoco_plan.hpp`): when `logits_rows==0 && after >= 2668`, skips **100%** of `L21..L39` + `seed_drafter` (eliminating upstream `min(n-1, ...)` 1-row tail leak -> **0.0% wasted compute**).
  2. `forward_chunks()` (`ds4_model_tp4.cu`): added missing `slot_held = false;` on token append so resumed chunked slices can be re-saved cleanly by `FastSlotBuf`.
- **RAII Dynamic `prefill_mode`**: `ScopedPrefillOverride` wraps prefill only and unconditionally restores engine default on return/cancel/exception; decode (`T==1`), MTP, and `T<256` remain strictly immutable (`6/512`).
- **Host Parity (`-Wall -Wextra -Werror`)**: `test_tp4_parity` (`ALL_TP4_HOST_PARITY_TESTS=PASS`) and `test_cpu_engine_parity` (`RESULT: ALL_PASS`, 6-layer YOCO sliced `kv_only=1` + `slot_save` + noise displace + `slot_load` + 4 decode steps vs monolithic oracle: **`max_diff=0.00e+00`, `memcmp==0` bit-exact!**). Zero firmware changes!

### [2026-12-25 21:44 KST] Phase 2+3 SmartScheduler Complete (`~/strata-bh-sq-web/`) — `289 / 289` Tests PASS Across 20 Suites!
- **Files**: Created `serve/smart_queue.py` (56.8 KB) & `serve/test_smart_queue.py` (37.6 KB, 18 tests); updated `serve/server.py`, `serve/prometheus.py`, and `prewarm_1m_slot.py` (`--idle` P3 lane + `--prefill-mode`).
- **Features Verified (`289/289 PASS`, 0 failures/errors)**:
  - `< 1 ms` 1M-token `SlotPrefixTracker` (`fast_lcp`), 4-lane `P0/P1/P2/P3`, Active-KV affinity, per-user DRR (`X-Strata-User > user > IP`), anti-starvation aging (`20s` P1→P0, `60s` P2 guaranteed slice).
  - Adaptive `8K/16K` preemptive `kv_only=1` slicing + congestion-triggered dynamic M11 `prefill_mode=fast` (single-user stays 100% lossless `exact`!).
  - Immediate SSE `: queued lane=... pos=... est_dt=... eta_s=...` heartbeats (with pre-header HTTP `400` validation), `ClientGone` instant cancel, `GET /queue`, enriched `/health` & `/props`, Prometheus `strata:queue_*` & `vllm:num_preemptions_total`, and `STRATA_SMART_QUEUE=0` legacy fallback.
- **Next**: Real-silicon multi-user preemption stress verification (`S1–S5`).

### [2026-12-25 22:09 KST] Real-Silicon Stop-Gate Catch (`fast_lcp()`) & Exact Option A Fix
- **Stop-Gate Catch During S4a**: Anchor-window sampling in `fast_lcp()` returned `65536` (`est_dT=0`, `P0`) for two `65,536`-token prompts diverging at token `23` (`[16, 4096)`) with identical `4096`-token boundary filler. Live promotion was halted automatically and legacy `:8010` stayed cleanly protected.
- **Option A Exact Fix (`smart_queue.py` `e379fd57`)**:
  - Replaced anchor sampling with 100% mathematically exact contiguous doubling-chunk scan (`step: 64 → 256 → 1024 → 4096 → 16384` + exact binary search inside mismatching chunk) — zero false positives at ANY offset `[0..1,048,576)`.
  - Added priority-ordered `O(1)` early-break & single-integer skip (`cand[best_hit] != ids[best_hit]`) in `SlotPrefixTracker.estimate_reuse()`.
  - Added token-23, token-5000, and 64-slot shared-prefix regression tests in `test_smart_queue.py`; **`20/20` tests PASS**.

### [2026-12-25 22:22 KST] Real-Silicon Verification (S1–S5 100% PASS), Live Promotion, LiteLLM E2E, HF v6.1 Publish & Cleanup COMPLETE
- **Real-Silicon Verification Matrix (`4× Blackhole P300c TP=4`, Engine `7eea55f4`, Firmware `58989176`)**:
  | Suite | Scenario | Key Verified Metrics | Result |
  |---|---|---|---|
  | **S1** | Core Quality `e=6` + 0-VRAM Vision + Endpoints | `core7` `7/7`, **`117.37 avg / 153.10 peak tok/s`**; Vision `672×378` **`1.71s`** TTFT (`0 MiB` GDDR6, OCR/shapes PASS); `VISION_POST_TEXT 142.12 tok/s` | **PASS** |
  | **S2** | Solo `64K` Uncontended P2 `kv_only=1` Sliced Cold | `65,536t`, **`98.25s`** TTFT (`667.0 tok/s`, zero YOCO overhead), `slices=3`, `adaptive_fast=0` (100% exact), **`'7492 Hz'`** PASS | **PASS** |
  | **S3** | `256K` Bulk Cold Preempted by 5 Concurrent Users | `eve` `17.10s`, `bob` `17.34s`, `charlie` `17.55s`, `alice` `17.76s`, `dave` `19.37s` (**`353.9s` ahead of bulk**, **19.3×–21.8× faster**, `45` SSE heartbeats, `preempt=1`, `adaptive_fast=1`); all 5 needles + `256K` **`'9643 Hz'`** (`379.67s`) PASS | **PASS** |
  | **S4a** | Exact `2× 65,536t` Token-23 Pair + `ClientGone` Cancel | `hit_len=23` → **`P2`**; raw TCP close at `+2.0s` into Slice 1 cancelled cleanly in **`0.759s`** (`cancel_drops += 1`, `slices_delta = 0`), post-cancel `6×7='42'` PASS | **PASS** |
  | **S4b** | `P3` Idle Prewarm (`prewarm_1m_slot.py --idle --verify`) | `25,334t` (`lane=p3`, `48.6s`), verify follow-up **`100.0%` hit @ `44 ms`** (staged) / **`45 ms`** (promoted live) | **PASS** |
  | **S5** | Memory & Residency Gate | `MemAvailable = 96 GiB`, `Swap = 8.3 MiB`, `cpu_experts = 0`, `ram_experts = 0`, `vision_mib = 0`, `kv_resident = 1048576`, `0` crashes | **PASS** |
- **Live QB2 `:8010` Promotion**:
  - Updated `strata_bh_dsv41.json` + `serve_dsv41_bh.sh` (`STRATA_DS4_SLOT_CAP=64`, `STRATA_DS4_SLOT_GB=80`, `BH_PREFILL_MODE=exact`, `STRATA_SMART_QUEUE=1`) with all 6 `.m10_bak` backups preserved; `cache/tp4/` and `brisc_bh_gsq.bin` untouched.
  - Promoted SHA256s: `strata-dsv41-tp4` `7eea55f4...`, `smart_queue.py` `e379fd57...`, `server.py` `0a435d7a...`, `prometheus.py` `d5d6be45...`, `prewarm_1m_slot.py` `3536f8b0...`.
  - Live `/health` (`loaded: true`, `queue.enabled: true`), `/queue` (`mode: smart_queue`, `slot_cap: 64`), `/props`, `/metrics/prometheus`, live smoke (`13×19='247'`), and live P3 prewarm (`45 ms` 100% hit) verified.
  - `qb2-deepseek-v4.1-flash` (`0.448s`, `'255'`, `P0: +1`), `qb2-deepseek-v4.1-flash-fast` (`0.164s`, `'304'`, `P0: +1`), `qb2-deepseek-v4.1-flash-batch` (`0.295s`, `'342'`, **`P2: +1`**) all HTTP 200 with verified `X-Strata-User` injection.
- **Hugging Face v6.1 Publish**:
  - Repo: `yunsooJ/DeepSeek-V4.1-Flash-1214-GSQ-RCO-QB2`
  - Commit SHA: **`e07d56c834f30653fa94ed3b6ebb15eb8ce73091`** (OCI `tt-model/deepseek-v4.1-flash-1214-gsq-rco-qb2:33de012c68ec`, `96.1 MiB`, `CONTAINER SMOKE TEST PASS`, `LEAK SCAN PASS`, `tt-model info` compatible, zero weight re-upload).
- **Cleanup**: Removed `~/strata-bh-sq`, `~/strata-bh-sq-web`, and `~/strata-bh/scratch_sq` (`~192 MiB` reclaimed), `0` stray processes, live `:8010` healthy with `96 GiB` `MemAvailable`.
