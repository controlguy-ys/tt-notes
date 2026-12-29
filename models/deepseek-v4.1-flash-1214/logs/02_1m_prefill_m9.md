# QB2 4× Blackhole DeepSeek-V4.1-Flash — 1M Context & M9 Prefill Acceleration Progress Log (Phase A → B → C)

> **Campaign Metadata**
> - **Start Time (KST)**: `2026-12-25 08:15`
> - **Hardware**: QB2 (`4× Tenstorrent Blackhole P300c`, 480 Tensix tiles, 2,400 RISC-V cores, 128 GiB GDDR6; Ryzen 7 9700X 8-core Zen 5 AVX-512, 249 GiB DDR5)
> - **Model**: `DeepSeek-V4.1-Flash-1214-GSQ-RCO-IQ1_M` (`748.5B MoE`, native `context_length = 1,048,576`, YaRN `16×`, `kv_source_layers = [2,8,14,20]`, `indexer.source_layers = [2,8,14,20,24,28,32,36]`, `head_count_kv = 1`, `FP4 KV`, strict `--parallel 1`, full `--experts 6`, `0` CPU routed experts, unified 123 GiB NVMe cache `48b0214aee3a2673`)
> - **Traceability**: `request_id: c3e84b17-9d26-4f50-8a31-5e7c2d9b4f82` | `work_id: e9d41b72-6a38-4c55-8f21-7b3a9d6e1c84` | `run_id: 6b1f8c39-4e72-4a95-b208-3d9e6a4c1f75`

---

## 0. Starting Baseline (M8.2-v3 / M8d-v2 + Wave 5B, Live on QB2 `:8010`)

| Metric | Phase 2 Promoted Baseline (`256K`, `e=6`, Vision ON) | Bottleneck Notes |
|---|---|---|
| **Full `e=6` Decode (Engine)** | **`116.66 avg / 153.43 peak tok/s`** (`7/7` PASS) | Must preserve (`>= 116 tok/s`, `0` CPU experts) |
| **0-VRAM CPU Vision** | **`1.85s` TTFT (`1,021 ms` ViT, `0 MiB` GDDR6)** | Must preserve |
| **Multi-Turn / Slot Restore** | **`0.27s` hit / `0.24s` slot restore** (`STRATA_DS4_SLOT_KEEP=1`) | OpenCode 223K real session hit `98.2%` KV cache |
| **Cold TTFT `1K / 4K / 8K`** | **`3.59s / 11.43s / 18.39s`** (`285 / 358 / 442 t/s`) | Target Phase C `8K <= ~10–13s` |
| **Cold TTFT `32K / 64K / 128K`** | **`61.77s / 125.46s / 273.27s`** (`530 / 522 / 480 t/s`) | CPU overtakes BH past `64K` |
| **Cold TTFT `256K`** | **`636.65s` (`411.7 t/s`, `0.25 GB` slot)** | `64K+128K+256K`: `CPU=796.6s` (`sa=391s`, `idx~220s`, `hc=124s`) vs `BH=532.5s` (`pf_moe=288s`, `wq_b+woa+wo_b=206s`) |
| **Cold TTFT `512K / 1M`** | Not yet enabled (`RopeCache` 512K, `--max-context 262144`) | `O(T²)` CPU `index_score` projects `~2,500s` at 1M without `M9a` |
| **RAM / Swap Headroom** | `101 GiB` avail (`147 / 249 GiB`), `8.3 MiB` swap | `1M` FP4 KV + slot ≈ `~1.0–1.5 GiB` |

---

## 1. Swarm Architecture & File Ownership

| Worker | Role & Scope | Exclusive Files / Surface |
|---|---|---|
| **`m9-fw`** | M9 Bare-Metal Firmware & Tensix Kernels (`M9a` 4-chip `index_score`/optional `sa`, `M9b` large-chunk `PREFILL_MOE`, `M9c` on-chip `wo_a->wo_b`) | `~/bh-gsq-tp4-m9/` (isolated clone; promoted only after silicon sign-off) |
| **`tp4-rt3`** | 1M Slot-Pool (`64 GiB` RAM) + `prewarm_1m_slot.py` + M9 Runtime Wiring + Release Configs | `ds4_bh_rt.*`, `ds4_bh_gguf.cpp`, `bh_tp4_pool.hpp`, `build_tp4.sh`, `test_tp4_parity.cpp`, `strata_bh_dsv41_m9.*`, HF/|
| **`cpu-1m-opt`** | 1M `RopeCache` + `ix_mb=520M` + `index_score`/`sa` Offload Hooks + `--prefill-chunk 8192/16384` Pipeline | `ds4_bh_engine.cpp`, `ds4_model_tp4.cu`, `ds4_bh_vision.cpp`, `test_cpu_engine_parity.cpp` |
| **`verifier-3`** | Exclusive Silicon Owner (`/dev/tenstorrent/0..3`), `bench_suite_p3.py`, Gates A/B/C, Live `:8010`/LiteLLM/HF Release | `/dev/tenstorrent/0..3`, `bench_suite_p3.py`, live services & HF push |
| **`monitor`** | Existing stall monitor (active) | Board stall supervision |

---

## 2. Phase Progression Timeline

### [2026-12-25 08:15 KST] Campaign Kickoff
- Launched 4-worker Phase A–C swarm (`m9-fw`, `tp4-rt3`, `cpu-1m-opt`, `verifier-3`) with strict file-ownership isolation and `0` live `:8010` downtime during initial build/prep.
- **Next Gate**: **Gate A (Phase A)** — 1M context unlock (`--max-context 1048576`, `0` CPU experts, `64 GiB` RAM slot pool, `prewarm_1m_slot.py`, `< 1–2s` pre-warmed TTFT, plus exact `index_score` / `sa` scaling baseline).

### [2026-12-25 08:24 KST] Phase A 1M Audit, Exact `M9a` Contract & `bench_suite_p3.py` Ready (`#165`, `#166`)
- **1M Context Source Audit (`cpu-1m-opt`)**:
  - Identified exact 2 blockers for `--max-context 1048576`: `RopeEntry::kMaxBlks` (`128 -> 257`, `1,052,672`, lazy 2-level paged `8 KB` startup) and `ix_mb` (`132 -> 520 MiB` at `>512K` so `c.AI=128` stays full-width).
  - Verified total virtual VRAM delta `256K -> 1M` is only **`+1,176 MiB (+1.15 GiB)`** (`0` CPU experts preserved!), and each 1M slot is **`~933 MiB`** (~**68 full 1M slots** fit in the `64 GiB` RAM slot pool, `~35–50 ms` restore).
- **Exact `M9a` Workload Discovery (`cpu-1m-opt`)**:
  - With YOCO skip (`keep = 2,668` on `L20..39`), **`L2, L8, L14` (`R=2`, `K_len <= 524,288`) represent `99.7%` (`6,755 TFLOPs` = `~2,438s` on Zen 5!) of all `index_score` work at 1M**, and ONLY consume `topk(k=512)` (never `c.scores` or `cand_blocks`).
  - Both `q` (`E2M1 * pow2`) and `k` (`kKvFp4p`: `80 B/row` = `10.5 MiB/chip` append-only at `512K` keys!) are **100% exact in BF16/BFP8**. Returning per-chip Top-512 `(score_f32, key_idx_i32)` (`2 MiB` vs `256 MiB` full `scores`) avoids **`9.9 TB`** of host DDR5 traffic (`~165s`) as well as the `2,438s` CPU compute wall!
- **Benchmark Harness (`verifier-3`)**: `bench_suite_p3.py` (`sha256=df83a3d9`) staged & self-tested on QB2 supporting `1K..1M` needles, `--prefill-chunk 4096/8192/16384`, `--prewarm-lens`, and structured component telemetry JSON.

### [2026-12-25 08:29 KST] Phase A Code/Config Complete & M9a/b/c Kernel Architecture Locked (`#167`, `#168`, `#169`)
- **Phase A Engine + Parity (`cpu-1m-opt`, `#168`)**:
  - Landed `RopeEntry::kMaxBlks = 257` (`1,052,672`) and dynamic `ix_mb` (`<=64K:64, <=256K:132, <=512K:264, >512K:520 MiB`).
  - Verified **`42/42 ALL_PASS`** (`test_cpu_engine_parity`, both F32 & `BH_CPU_QUANT=q8`, `-Wall -Wextra -Werror`), including `P3A` 1M RoPE (`max_abs=0.0`), 1M `R=2` `index_score` (`N=524,288`, `max_abs=1.9e-6`), and 1M `topk`+`cand_blocks` (`0` mismatches).
- **Phase A Staging Configs & Pre-warming (`tp4-rt3`, `#167`)**:
  - Confirmed `~12+ GiB` virtual VRAM headroom at `1M` `chunk=4096` (`~7+ GiB` even at `chunk=16384`) against `BH_VRAM_GIB=140` → **`0` CPU routed experts** preserved!
  - Staged `strata_bh_dsv41_m9.json` & `serve_dsv41_bh_m9.sh` (`--max-context 1048576`, `STRATA_DS4_SLOT_KEEP=1`, `STRATA_DS4_SLOT_CAP=32`, `STRATA_DS4_SLOT_GB=64`, `STRATA_DS4_PREFIX_KEEP=16`, `STRATA_DS4_PREFIX_GB=16`, 0-VRAM CPU Vision `--with pillow`) and validated `~/strata-bh/prewarm_1m_slot.py` (`strata_prefix` + `--verify` + `--direct-cmd`).
- **M9 Bare-Metal Architecture & Roofline Proof (`m9-fw`, `#169`)** (`.text=94,032/114,688 B`, `20.2 KiB` free, `0` experts displaced, `0` cache repack):
  1. **`M9a` — 4-Chip Exact `BH_CMD_INDEX_TOPK` (`cmd=10u`)**: Packs append-only `K` into hardware-native **`BFP8`** (`136 B/key` = `2.23 MiB/ch` @ `524K`, `4.47 MiB/ch` @ `1M`, **100% bit-exact** for E2M1×pow2!), stripes 16-key strips across 4 chips × 120 tiles, fuses `@sfpu()` `sfpu_index_relu_wsum` + exact on-chip 2-pass 6-bit radix Top-K (128× less PCIe, `0` host `c.scores`), targeting **`~50×` speedup (`~2,438s -> ~35–50s` @ 1M; `~220s -> ~4s` @ 256K)**!
  2. **`M9a-SA` Roofline Decision**: Keep `sparse_attn` on Zen 5 AVX-512 overlapped behind Blackhole (`BH_PF_L2_OVERLAP=1`), because offloading `sa` would serialize `~2.87 TB` PCIe (`~175–225s`) directly onto Blackhole while blocking `bh_prefill`.
  3. **`M9b` — `PREFILL_MOE` `SUB_B=64` + `COMPACT_XY`**: Doubles routed expert sub-batch (`32 -> 64`, 2× fewer GDDR6 reads & barriers) and compacts `x` (block-FP8 `680 B/t/ch`) + `y` (BF16 `1280 B/t/ch`, FP32 RMW) so **`T=4096` fits in 1 single slab inside existing `8 MiB/ch`** (`T=8192` as 2 full `4096` slabs), zero cache repack!
  4. **`M9c` — On-Chip `wo_a -> wo_b` Chaining (`BH_CMD_STREAM_WO_CHAIN=11u`)**: Assigns `wo_a` slices `(2c, 2c+1)` + K-sharded `wo_b` (`5120×2048/chip`, **100% tile utilization**) keeping `oa0/oa1` in L1 (`chunk_b=24`), cutting critical-path PCIe UP by **2.0× (`2.34 -> 1.17 TB`)** in 1 doorbell.

### [2026-12-25 08:39 KST] Gate A-1 (`--max-context 1048576`) 100% SILICON PASS (`#174`)
- **1M Boot & Residency**: `READY 1048576`, `kv_resident=1048576`, `15,744/15,744` experts on 4× Blackhole GDDR6 (`dense_ch=141.2 MiB`, **`cpu_routed_exp=0`**), `RAM avail=101.1 GiB`, `swap=0.01 GiB`.
- **Full `e=6` Decode at `1M` + CPU Vision ON**: **`118.24 avg / 155.34 peak tok/s`** (`7/7` PASS, `+1.58 tok/s` vs 256K baseline — zero regression!).
- **0-VRAM CPU Vision at `1M`**: **`TTFT = 1.73s`**, `post_text = 135.25 tok/s` (`PASS(ocr=OK, shapes=OK)`).
- **64K Pre-Warm & Slot-Restore (`CAP=32`, `GB=64`)**: `cold=127.79s` → **`followup=0.28s`** (`65,614t`, 100% hit) → displaced → **`slot_restore=0.24s`** (`0.07 GB` RAM slot, `< 2.0s` PASS).
- **Cold TTFT (`5/5` Needle PASS)**: `1K=3.59s`, `4K=11.48s`, `8K=18.58s`, `32K=62.83s (522 t/s)`, `64K=126.92s (516 t/s)`.
- Continuing directly into **Gate A-2 (`256K` pre-warm/slot-restore + component profile)** and **Gate A-3 (`512K` cold baseline & `O(T²)` `index_score` measurement)**.

### [2026-12-25 08:52 KST] Gate A-2 (`256K` Pre-Warm / Slot-Restore & Isolated Profile) 100% PASS (`#175`)
- **262K Pre-Warm & Slot-Restore (`CAP=32`, `GB=64`)**: `cold(261,145t)=633.10s (412.5 t/s)` → **`followup=0.37s`** (`100%` hit, dec `84.88 t/s`) → displaced → **`slot_restore=0.32s`** (`0.25 GB` RAM slot saved in `0.1s` / restored in `0.0s`, dec `92.79 t/s`) — **PASS (`< 2.0s`)**.
- **Isolated `256K` Component Breakdown (Pre-M9 Baseline)**:
  - **`bh_prefill = 306.6s`**: `pf_moe = 165.2s`, `wq_b = 45.5s`, `woa = 44.6s`, `wo_b = 29.0s`, `ar = 11.1s`, `i_wq_b = 1.8s`
  - **`CPU Prof = 498.3s`**: `sa = 224.4s`, **`index_score = 170.3s`** (exact confirmation of `O(T²)` CPU cliff → projects `~680s` at `512K` and `~2,725s` at `1M`!), `hc = 71.7s`, `gemv = 14.9s`, `finish = 12.9s`
  - Headroom: `0` CPU routed experts, `RAM avail = 101.63 GiB`, `swap = 0.01 GiB`.
- Continuing to **Gate A-3 (`512K` cold baseline & `8147 Hz` needle)**.

### [2026-12-25 09:23 KST] Gate A Complete — 100% SILICON PASS (`#176`)
- **`512K` Cold TTFT & Strict Needle**: **`1,637.12s` (`27m 17s`, `320.3 tok/s`, `8147 Hz` PASS)**, `0` CPU experts, `RAM avail = 101.10–101.63 GiB`, `swap = 0.01 GiB`.
- **Exact Pre-M9a `O(T²)` Scaling Proof (Isolated `256K` vs `512K`)**:

| Component | `256K` Cold (`261,145t`) | `512K` Cold (`524,288t`) | Ratio (`512K / 256K`) | `1M` Projection (Pre-M9a) |
|---|---:|---:|---:|---:|
| **Total Wall TTFT** | `633.10s` (`412.5 t/s`) | **`1,637.12s`** (`320.3 t/s`) | `2.59×` | `~4,350s` (`~72.5m`) |
| **`bh_prefill` Total** | `306.6s` | `613.9s` | **`2.00×` (linear)** | `~1,228s` |
| — `pf_moe` | `165.2s` | `327.2s` | `1.98×` | `~654s` |
| — `wq_b + woa + wo_b` | `119.1s` | `242.3s` | `2.03×` | `~485s` |
| — `ar` | `11.1s` | `22.2s` | `2.00×` | `~44s` |
| **`CPU Prof` Total** | `498.3s` | `1,348.0s` | `2.71×` | `~3,870s` |
| — `sa` (sparse_attn) | `224.4s` | `471.2s` | `2.10×` | `~942s` |
| — **`index_score`** | **`170.3s`** (`26.9%` wall) | **`673.7s`** (`41.2%` wall) | **`3.96×` (exact `O(T²)`)** | **`~2,695s` (`~45m`!)** |
| — `hc` + `gemv` | `86.6s` | `169.6s` | `1.96×` | `~339s` |

- **Receipts**: `scratch/m9_1m_campaign/gate_a{1,2,3_512k}_results.json`; live `:8010` restored (`PID 479617`, `loaded: true`).
- **Next**: **Phase B (`M9a`)** — `m9-fw` finishes `BH_CMD_INDEX_TOPK`, `cpu-1m-opt` wires `bh_try_index_topk_tp4` + Zen 5 `sa` speedup, `tp4-rt3` wires 4-chip runtime + Top-512 merge -> **Gate B**!

### [2026-12-25 09:26 KST] Phase B (`M9a` v1) First Silicon Microbench (`#177`–`#179`)
- **First-Try Hardware Clean**: `bad_canary=0/480`, `bad_err=0/480`, `DSPARK_T6_25E = 463.8 us` (0 decode regression), `ALL_ZERO_TIES` PASS.
- **Initial 4-Chip Roofline (`Q=256`, inside `8 MiB/ch` `pf_scratch`)**:
  - `K=131,072` (`256K` `R=2`, `1.05 MiB/ch`): `up=2.41 ms | exec=12.76 ms` (**`21.5 TFLOP/s`**, **`7.7×`** vs Zen 5 `2.78 TFLOP/s`)
  - `K=524,288` (`1M` `R=2`, `4.04 MiB/ch`): `up=7.57 ms | exec=33.23 ms` (**`33.1 TFLOP/s`**, **`11.9×`** vs Zen 5)
- **Bug Caught & Under Fix (`6e-A`)**: `set_recall = 17,934 / 17,936 (0.99989)`, `max_score_d = 2.91`, identical across `LoFi` and `HiFi2` → deterministic packing/boundary bug; `m9-fw` fixing parity and tuning throughput for M9a v2 microbench.

### [2026-12-25 09:59 KST] Phase B (`M9a` v5) 100% SILICON SIGN-OFF & Zen 5 `1.84×` `sparse_attn` (`#180`–`#193`)
- **M9a v2 → v5 Iterative Silicon Debugging (`m9-fw` + `verifier-3`)**:
  - v2 (`#183`) 6-phase profiling proved FPU compute was already `116 TFLOP/s` (`9.5 ms`), while scalar radix Top-K (`22.6 ms`) was `69%` of total `exec`.
  - v3 (`#185`–`#187`) eliminated `idx_count_local` (`4.8 → 0.6 ms`) and 5-core fast-rejected `idx_emit_local` (`12.9 → 5.8 ms`), jumping 4-chip throughput **`33.1 → 51.2 TFLOP/s`**.
  - v4–v5 (`#188`–`#193`) isolated two exact L1 overlaps (`IDX_L1_MY_CNT_B` at `0x08B000` and Wave-1 Group-2 leader `HIST_RECV_L2` vs `Tile 0` `W_tile[qp=2]` at `0x098000`) and relocated `W_tile` to disjoint `0x076000`.
- **M9a v5 Final Silicon Sign-Off (`c3674392`, `#193`)**:
  - **Bit-Exact Set Parity (`6e-A`)**: **`set_recall = 17,936 / 17,936 (1.00000)`**, `exact_order = 17,934 / 17,936 (0.99989)`, `dups = 0`, `bad_sc = 0`, `max_abs = 3.66e-04`, **`max_rel = 2.59e-05`** (both `LoFi` & `HiFi2`), `ALL_ZERO_TIES` PASS.
  - **4-Chip Speedup (`6e-C`, `8 MiB/ch` `pf_scratch`, `Q=256`, `0` experts displaced)**:
    - `K=131,072` (`256K` ctx): `up=2.32 ms | exec=10.16 ms` (**`27.0 TFLOP/s`**, **`9.7×`** vs Zen 5 `2.78 TFLOP/s`)
    - **`K=524,288` (`1M` ctx)**: `up=7.60 ms | exec=22.75 ms` (**`48.3 TFLOP/s`**, **`17.4×`** vs Zen 5!)
  - **Safety & Zero Regression**: `bad_canary=0/480`, `bad_err=0/480`, `DSPARK_T6_25E = 461.0 us` (`<= 467 us`), `LAYER_B1_7E = 129.9 us`, all M8/M8b/M8d 100% PASS.
- **Bit-Exact Zen 5 `sparse_attn` `1.84×` Upgrade (`cpu-1m-opt`, `#184`)**:
  - Replaced global single-threaded dedup + 250+ MiB `tl_ckv_bf16` with OTF L2-tiled `sa_ng8_otf_bf16_tile` (`f16_bit_diff = 0` on 23.1M elements, `45/45 ALL_PASS` under `-Wall -Wextra -Werror`): `64K` `39.3 → 31.3 ms` (`1.26×`), `256K` `46.2 → 31.5 ms` (`1.47×`), **`1M` `60.1 → 32.6 ms` (`1.84×`, saving `~8.5 min` at 1M!)**.
- **Runtime Integration (`tp4-rt3`, `#180`)**: Wired `bh_try_index_topk_tp4` + incremental 4-chip packer + `IndexKeyFingerprint`/`kv_gen`/`pf_scratch_dirty` guards + exact `ord_key desc, idx asc` 4-chip merge (`ALL_TP4_HOST_PARITY_TESTS=PASS`).
- **Next**: Promote M9a v5 → `~/bh-gsq-tp4/`, run **Gate B** (`256K / 512K / 1M` full engine silicon verification), while `m9-fw` & `cpu-1m-opt` start **Phase C (`M9b` `SUB_B=64` + `COMPACT_XY` + `attn_S=1024/moe_S=4096` + `M9c` on-chip `wo_a→wo_b`)**!

### [2026-12-25 10:17 KST] Gate B-1 (`M9a` + `1.84×` Zen 5 `sa`) 100% PASS — Flat `~600 tok/s` Linear Prefill Through `256K`! (`#197`)
- **Core 7 Decode (`1M`, `e=6`, Vision ON)**: **`116.71 avg / 152.88 peak tok/s`** (`7/7` PASS, `0` regression).
- **Vision (`672×378`, `155t`)**: **`TTFT = 1.81s`** (`PASS(ocr=OK, shapes=OK)`), `post_text = 134.54 tok/s`.
- **Multi-Turn 4K**: `A1=12.20s → A2=0.26s → A3_slot=0.23s` (**PASS**).
- **Cold TTFT & Strict Needle (`5/5` PASS, zero quadratic cliff!)**:
  - `8K`: **`17.21s (476 t/s)`** vs `18.58s`
  - `32K`: **`57.50s (570 t/s)`** vs `62.83s`
  - `64K`: **`111.06s (590 t/s)`** vs `126.92s`
  - `128K`: **`218.92s (599 t/s)`** vs `273.27s` (**`-54.4s`**)
  - **`256K`**: **`437.58s (599.1 t/s)`** vs `636.65s` (**`-199.1s` / `1.46×` faster!**)
- **Bottleneck Reversal Confirmed (`500K` cumulative)**: `CPU Prof` (`551.9s`, `sa=335.5s`, **`index_score=8.8s`!!**) is now **smaller than `bh_prefill` (`640.1s`: `pf_moe=322.2s`, `woa=88.9s`, `wq_b=86.8s`, `wo_b=53.2s`, `bh_idx=46.8s`, `ar=21.4s`)**, setting up maximum ROI for Phase C (`M9b` + `M9c`)! `0` CPU experts, `RAM avail=100.69 GiB`, `swap=0.01 GiB`.
- Continuing directly to **Gate B-2 (isolated `512K`)** and **Gate B-3 (isolated `1M` cold needle)**.

### [2026-12-25 10:34 KST] Gate B-2 (Isolated `512K`) 100% PASS — `1.85×` Faster (`-12m 32s`!) (`#198`)
- **`512K` (`524,288t`, `hit=0`)**: **`885.50s` (`14m 45s`, `592.1 tok/s`)**, **`PASS(needle=8147)`** vs Gate A-3 `1,637.12s` (`320.3 tok/s`) — flat linear plateau holds **`64K=590 → 128K=599 → 256K=599 → 512K=592 tok/s`**!
- **Exact Isolated `512K` Component Delta (Gate A-3 → Gate B-2)**:
  - **`index_score`**: **`673.7s` CPU → `5.85s` CPU + `64.47s` BH M9a = `70.3s` total (`9.6×` E2E speedup, `-603.4s`!)**
  - **`sparse_attn` (`sa`)**: **`471.2s → 344.0s` (`1.37×`, `-127.2s`)**
  - **`bh_prefill` (non-idx)**: `601.0s` (`pf_moe=326.9s`, `woa=89.5s`, `wq_b=87.4s`, `wo_b=53.9s`, `ar=21.3s`)
  - `RAM avail = 101.48 GiB`, `swap = 0.01 GiB`, `0` CPU experts.
- Continuing directly to **Gate B-3 (isolated `1M` `1,048,400t` cold TTFT + `7319 Hz` needle)**.

### [2026-12-25 11:07 KST] Gate B-3 (Isolated `1M` Cold Needle) 100% PASS — Phase B Complete! (`#199`)
- **First-Ever `1M` (`1,048,400t`) Cold Prefill + Strict Needle on 4× Blackhole**:
  - **`TTFT_1048400 = 1,813.83s` (`30m 13s`, `578.0 tok/s`, `7319 Hz` PASS!)** vs pre-M9a `~4,600s` projected (**`~2.5×` faster, `~46m` saved!**)
  - Linear throughput plateau sustained from **`64K` (`590 t/s`) → `128K` (`599 t/s`) → `256K` (`599.1 t/s`) → `512K` (`592.1 t/s`) → `1M` (`578.0 t/s`)**!
  - Zero decode regression (`116.71 / 152.88 tok/s`), Vision `1.81s` PASS, `RAM avail = 100.72 GiB`, `swap = 0.01 GiB`, `0` CPU experts.
- **Exact Isolated `1M` (`1,048,400t`) Component Profile (Phase C Target Map)**:

| Component | Gate B-3 `1M` Time | Share | Phase C Lever |
|---|---:|---:|---|
| **`bh_prefill` Total** | **`1,371.6s`** | `75.6%` of wall | — |
| — **`pf_moe`** | **`654.5s`** | `47.7%` of BH | **`M9b`**: `SUB_B=64` + `COMPACT_XY` + `moe_S=4096` (`chunk=8K/16K`) |
| — **`woa` + `wo_b`** | **`285.1s`** (`179.9 + 105.2`) | `20.8%` of BH | **`M9c`**: On-chip `BH_CMD_STREAM_WO_CHAIN` (2× less PCIe UP) |
| — `wq_b` | `175.5s` | `12.8%` of BH | — |
| — **`bh_idx` (`M9a`)** | **`170.1s`** (+`10.6s` CPU) | `12.4%` of BH | Conquered `~2,695s` CPU cliff (`~14.9×` E2E!) |
| — `ar` | `43.2s` | `3.1%` of BH | — |
| **`CPU Prof` Total** | **`1,120.0s`** | Overlapped w/ BH | `sa=692.6s`, `hc=290.4s`, `gemv=60.1s`, `fin=49.7s`, `idx=10.6s` |

- **Receipts**: `scratch/m9_1m_campaign/gate_b{1,2_512k,3_1m}_results.json`; live `:8010` restored (`PID 568940`, `loaded: true`).
- **Next**: **Phase C (`M9b` + `M9c`)** — `m9-fw` builds `M9b` (`SUB_B=64` + `COMPACT_XY`) & `M9c` (`BH_CMD_STREAM_WO_CHAIN`), `cpu-1m-opt` decouples `attn_S=1024 / moe_S=4096` (`chunk=8192/16384`), `tp4-rt3` wires `wo_chain` & `M9b` runtime -> **Gate C**!

### [2026-12-25 11:13 KST] Phase C (`M9a+b+c` Unified Firmware `e1460c34`) First-Try 100% SILICON SIGN-OFF! (`#201`–`#203`)
- **Static & Hardware Safety**: `.text..bss = 113,312 / 114,688 B`, `FORBIDDEN_FP_INSN_CHECK=PASS (0 hits)`, `ARC_SCRATCH_ZERO_CHECK=PASS`, BRISC `1008/7168 B`, TRISC `176/1024 B`, `AUDIT: bad_canary=0/480 bad_err=0/480 | OVERALL VERDICT: PASS`.
- **Zero Decode Regression**: **`DSPARK_T6_25E = 459.7 us`** (fastest yet!), `M9a INDEX_TOPK` `set_recall=1.00000`, `48.5 TFLOP/s` (`17.4×` Zen 5) preserved.
- **`M9b` (`PREFILL_MOE` `SUB_B=64` + 64B-aligned `Y_BF16`, inside `8 MiB/ch`, 0 cache repack)**:
  - Parity: `multi_slab_mm=0, max_slab_d=0.00e+00`, `cos=0.9999986 / 0.9999940`.
  - Silicon speed: `T=2048` `44.87 → 37.78 ms/L` (`1.19×`), **`T=2560` `46.36 ms/L` (`18.11 us/t`, `55,220 tok/s/L`, `1.21×`)**, **`T=4096` `89.88 → 76.31 ms/L` (`18.63 us/t`, `1.18×`)**, **`T=8192` `179.44 → 151.65 ms/L` (`18.51 us/t`, `1.18×`)** (projects `~1.6–1.7×` engine `pf_moe` speedup once coupled with `moe_S=4096` vs Gate B's `T=1024 @ 31.8 us/t`!).
- **`M9c` (`BH_CMD_STREAM_WO_CHAIN = 11u` On-Chip `wo_a → wo_b` Chaining)**:
  - Parity (`B=1,7,16,37,64 + CB`): **`dir_mm=0, cb_mm=0, max_d=0.00e+00`** (**100% bit-exact**!).
  - Silicon speed (`T=1024`): **`chain = 7.75 ms (7.57 us/t)`** vs `sep_K = 10.56 ms` (`1.36×`) vs `sep_N = 8.80 ms` (`1.14×`) vs Gate B-3 `13.88 ms/call` (`~1.79×` in-engine!).
- **Next**: Promote `e1460c34` → `~/bh-gsq-tp4/`, wire `moe_S=4096` (`chunk=8K/16K`) + `M9c` `STREAM_WO_CHAIN`, and run unified **Gate C** (`1K..1M` silicon verification)!

### [2026-12-25 11:43 KST] Phase C Unified Gate C Build Ready (`#204`–`#207`)
- **Promoted Firmware**: `~/bh-gsq-tp4/build/brisc_bh_gsq.bin` (`sha256=e1460c34`, unified `M9a+M9b+M9c`, zero cache repack).
- **Runtime Wiring (`tp4-rt3`, `#205`, `#207`)**: Wired `M9c` `exec_stream_wo_chain_bf16` (contiguous `(2c, 2c+1)` `wo_a` + K-sharded `wo_b` `5120×2048/ch`, `BH_DENSE_KSPLIT=1`, `BH_WO_CHAIN=1`, inline AVX-512 AllReduce for decode, NT `avx512_sum4_bf16_to_f32_nt` for prefill), staged `strata_bh_dsv41_m9.{json,sh}` (`--prefill-chunk 16384`, `--max-context 1048576`) and local HF v5.1 `tp4-1m-e6` templates (`ALL_TP4_HOST_PARITY_TESTS=PASS`).
- **CPU Engine & `16K` Pipeline (`cpu-1m-opt`, `#206`)**:
  - Unlocked `--prefill-chunk 8192/16384` decoupled L2 pipeline (`T>=8192` → `l2_S=2048, M_grp=1` hiding `M9b+M9c` inside CPU `sa+hc`, 4× fewer M9a K uploads, `~9.4 GiB` virtual VRAM headroom, `0` CPU experts).
  - Landed bit-exact Zero-RFO `x_out=nullptr` `hc_fused` (**`2.03×` faster**: `11.90 → 5.85 ms`/1024t, `~840 GB` DDR5 saved at 1M!) and Zen 5 `sa_ng8_otf_bf16_tile` v2 (**`1.103×` faster** at 1M, `f16_diff=0`); **`46/46 ALL_PASS`** under `-Wall -Wextra -Werror`.
- **Gate C Binary**: `~/strata-bh/engine/build_tp4/strata-dsv41-tp4` (`sha256=4cc0c1e4`). Handed off to `verifier-3` for full `1K–1M` silicon Gate C!

### [2026-12-25 12:00 KST] Gate C-1 (`M9a+b+c` + Wave 6 `16K`) 100% PASS — All Records Smashed! (`#209`)
- **Core 7 Decode (`1M`, `e=6`, Vision ON, `BH_DENSE_KSPLIT=1`)**: **`118.34 avg / 151.54 peak tok/s`** (`7/7` PASS, **`post_text = 145.65 t/s`**, K-sharded `wo_b` decode `46.9 → 43.0 us` — new avg record!).
- **0-VRAM CPU Vision**: **`TTFT = 1.78s`** (`PASS(ocr=OK, shapes=OK)`, `0 MiB GDDR6`).
- **Pre-Warm & RAM Slot-Restore (`CAP=32`, `GB=64`)**: `4K` `11.16s → 0.26s / 0.23s`; **`64K` `98.03s → 0.27s followup / 0.23s slot restore`** (**PASS**).
- **Cold TTFT & Strict Needle (`7/7` PASS)**:
  - `1K`: **`3.24s` (`316 t/s`)** | `4K`: **`10.55s` (`388 t/s`)** | **`8K`: `15.90s` (`515 t/s`)** | **`32K`: `50.27s` (`652 t/s`)**
  - **`64K`: `96.45s` (`680 t/s` — sub-100s!)** | **`128K`: `190.23s` (`689 t/s` peak prefill!)** | **`256K`: `405.82s` (`646.0 t/s`, `-230.8s` vs M8.2 / `-334.1s` vs Gate A!)**
- **Perfect 1:1 BH/CPU Pipeline Balance (`570K` cumulative)**: `bh_prefill = 659.5s` (`pf_moe=310.2s`, **`wo_chain=134.0s` [`6,520 calls`, `woa_b=0`]**, `wq_b=112.9s`, `bh_idx=53.9s`, `ar=22.8s`) vs `CPU Prof = 648.4s` (`sa=390.5s`, `hc=162.8s`, `gemv=39.4s`, `finish=33.8s`, `index_score=10.4s`); `0` CPU experts, `RAM avail = 96.42 GiB`, `swap = 0.01 GiB`.
- Continuing directly to **Gate C-2 (isolated `512K`)** and **Gate C-3 (isolated `1M`)**.

### [2026-12-25 12:15 KST] Gate C-2 (Isolated `512K`) 100% PASS — `2.13×` Faster (`682.5 tok/s`, `-14m 29s`!) (`#210`)
- **`512K` (`524,288t`, `hit=0`)**: **`768.24s` (`12m 48s`, `682.5 tok/s`, `8147 Hz` PASS)** vs Gate A-3 `1,637.12s` (**`-868.9s` / `2.13×` faster**) and Gate B-2 `885.50s` (**`-117.3s`**).
- **Exact `512K` Progression (`A-3 → B-2 → C-2`)**:
  - **`M9a` `index_score`**: `673.7s` CPU → `5.8s` CPU + `64.0s` BH (`96` uploads, **`9.7×` E2E**)
  - **`M9b` `pf_moe`**: `327.2s → 326.9s → 271.4s` (**`-55.5s` / `1.20×`**)
  - **`M9c` `wo_chain` (`woa+wo_b`)**: `151.5s → 143.4s → 105.0s` (**`-46.5s` / `1.44×`**, `woa_b=0`)
  - **`bh_prefill` vs `CPU Prof`**: **`580.8s` vs `554.9s`** (near-ideal 1:1 overlap!), `RAM avail = 97.49 GiB`, `swap = 0.01 GiB`, `0` CPU experts.
- Continuing directly to **Gate C-3 (isolated `1M` `1,048,400t` cold TTFT + `7319 Hz` needle)**.

### [2026-12-25 12:44 KST] Unified Gate C Complete — 100% SILICON PASS (`1K`–`1M`, `9/9` Needles)! (`#211`)
- **`1M` (`1,048,400t`) Cold TTFT & Strict Needle**: **`1,567.37s` (`26m 07s`, `668.9 tok/s`, `7319 Hz` PASS!)** — **faster than pre-M9 `512K` (`1,637.12s`) at double the context length** (`~2.93×` / `~50 min` saved vs pre-M9 `~4,600s`!), `RAM avail = 96.86 GiB`, `swap = 0.01 GiB`, `0` CPU experts.
- **Exact Isolated `1M` Component Progression (`Gate B-3 → Gate C-3`)**:
  - **`M9a` `bh_idx`**: `168.1s` (`192` uploads, +`10.5s` CPU = `178.6s` vs `~2,695s` pre-M9 CPU = **`~15.1×` E2E**)
  - **`M9b` `pf_moe`**: `654.5s → 540.3s` (**`-114.2s` / `1.21×`**)
  - **`M9c` `wo_chain` (`woa+wo_b`)**: `285.1s → 207.7s` (**`-77.4s` / `1.37×`**, `woa_b=0`)
  - **`bh_prefill` vs `CPU Prof`**: **`1,196.0s` vs `1,104.1s`** (`sa=681.1s`, `hc=276.3s`, `gemv=63.2s`, `finish=56.8s`, `idx=10.5s`) — near-ideal 1:1 pipeline overlap!

#### End-to-End Silicon Evolution Table (Phase 0 → Phase A → Phase B → Phase C)

| Metric | Phase 0 (`M8.2-v3`, `256K`) | Phase A (Gate A, `1M`) | Phase B (Gate B, `M9a`) | **Phase C (Gate C, `M9a+b+c + 16K`)** | Gain vs Phase 0 / A |
|---|---|---|---|---|---|
| **Full `e=6` Decode (Avg / Peak)** | `116.66 / 153.43 t/s` | `118.24 / 155.34 t/s` | `116.71 / 152.88 t/s` | **`118.34 / 151.54 t/s`** (`post_vis=145.65`) | **+1.68 t/s (0 reg)** |
| **0-VRAM CPU Vision (`155t`)** | `1.85s` | `1.73s` | `1.81s` | **`1.78s`** (`0 MiB GDDR6`) | **PASS** |
| **Pre-Warm / Slot Restore (`64K`/`256K`)** | `0.27s / 0.24s` (4K) | `0.24s` (`64K`) / `0.32s` (`256K`) | `0.23s` (4K) | **`0.27s` followup / `0.23s` restore (`64K`)** | **`< 0.35s` PASS** |
| **`1K / 4K / 8K` Cold TTFT** | `3.59s / 11.43s / 18.39s` | `3.59s / 11.48s / 18.58s` | `— / — / 17.21s` | **`3.24s / 10.55s / 15.90s`** (`515 t/s` @ 8K) | **`-14.4%` @ 8K** |
| **`32K / 64K` Cold TTFT** | `61.77s / 125.46s` | `62.83s / 126.92s` | `57.50s / 111.06s` | **`50.27s / 96.45s`** (`652 / 680 t/s`) | **`1.30×` / sub-100s** |
| **`128K / 256K` Cold TTFT** | `273.27s / 636.65s` | `— / 633.10s` | `218.92s / 437.58s` | **`190.23s / 405.82s`** (`689 / 646 t/s`) | **`1.44× / 1.57×`** |
| **`512K` Cold TTFT (`8147 Hz`)** | N/A | `1,637.12s` (`320 t/s`) | `885.50s` (`592 t/s`) | **`768.24s`** (`12m 48s`, **`682.5 t/s`**) | **`2.13×` (`-14m 29s`)** |
| **`1M` Cold TTFT (`7319 Hz`)** | N/A | `~4,600s` proj. | `1,813.83s` (`578 t/s`) | **`1,567.37s`** (`26m 07s`, **`668.9 t/s`**) | **`~2.93×` (`~50m` saved)** |
| **GDDR6 / RAM Headroom** | `0` CPU exp, `101.9G` | `0` CPU exp, `101.1G` | `0` CPU exp, `100.7G` | **`0` CPU exp, `96.9 GiB` avail, `0.01G` swap** | **`100%` GDDR6** |

- **Receipts**: `scratch/m9_1m_campaign/gate_c{1,2_512k,3_1m}_results.json`.

### [2026-12-25 12:59 KST] Final Production Cutover, Windows E2E (`28/28`), HF v5.1 Republish & Cleanup Complete (`#212`–`#216`)
- **Live QB2 `:8010` (`PID 608792`)**:
  - Configs promoted (`strata_bh_dsv41.json`, `serve_dsv41_bh.sh`, M8.2 backed up as `.m8_2_bak`): `--max-context 1048576`, `--prefill-chunk 16384`, `BH_DENSE_KSPLIT=1`, `BH_WO_CHAIN=1`, `BH_IDX_BH=1`, `BH_IDX_MIN_K=4096`, `BH_PREFILL_DRAM_MIB=8`, `STRATA_DS4_SLOT_KEEP=1`, `STRATA_DS4_SLOT_CAP=32`, `STRATA_DS4_SLOT_GB=64`, `STRATA_DS4_PREFIX_KEEP=16`, `STRATA_DS4_PREFIX_GB=16`, 0-VRAM CPU Vision (`--with pillow`).
  - `/health`: `{"status":"ok","max_context":1048576,"model":"deepseek-v4.1-flash-1214-bh","images":true,"loaded":true}`, `0` CPU experts, **`97 GiB` avail RAM (`151 / 249 GiB`), `8.3 MiB` swap**, `1.9T` free disk.
  - Updated `qb2-deepseek-v4.1-flash` (`max_input_tokens: 1048576`, `max_output_tokens: 32768`, `supports_vision: true`, `timeout: 3600`, backup `.bak-pre-dsv41-m9`), restarted `local-ai-litellm` healthy, preserved `svc-vm-agent` virtual key (all 5 models).
  - Updated local `opencode.json` (`limit.context: 1048576` across all 3 DeepSeek entries) and ran `opencode reload` (`opencode models` verified).
- **Windows-Host Live E2E Verification (`28/28` PASS) + Live Pre-warm**:
  - **Direct `:8010` (`14/14` PASS)**: Core 7 **`117.27 avg / 150.70 peak tok/s`** server timings; Multi-Turn/Slot-Restore `12.29s → 1.51s → 0.89s`; Vision `image_url` **`2.26s`** (`PASS`, `post_text=143.8 t/s`); `1K` cold needle **`3.91s`** (`4729 Hz` PASS).
  - **Live `~/strata-bh/prewarm_1m_slot.py --verify`**: `18,606t` pinned (`31.76s`) → follow-up **`18,595t (99.9% hit)` @ `0.180s` TTFT** (`0.261s` total)!
- **Hugging Face v5.1 Republish (`yunsooJ/DeepSeek-V4.1-Flash-1214-GSQ-RCO-QB2`)**:
  - OCI image `tt-model/deepseek-v4.1-flash-1214-gsq-rco-qb2:987bab6960ed` (`94.6 MiB`, default profile `tp4-1m-e6`, 5 profiles, includes `prewarm_1m_slot.py` & refreshed `M9` + `Wave 6` source tarballs, `0` secrets/private IPs).
  - Published via `tt-model push --publish` → **HF Commit SHA `3d55d429d969befed7effe3bc3c61b8a06ddb6f3`**, `tt-model info` confirmed `✓ compatible with the local environment`.
- **Artifact SHA256 Inventory & Cleanup**:
  - Firmware: `~/bh-gsq-tp4/build/brisc_bh_gsq.bin` (`e1460c344feacddd964a042f6d503fe3df173092b26dbe8cac8b25e4aaa10630`)
  - Engine: `~/strata-bh/engine/build_tp4/strata-dsv41-tp4` (`4cc0c1e44d6e5f8b2e1bd53b02c6cab0ab71369d82d11c778b19dd1520d8cc0b`)
  - Unified NVMe Cache: `~/strata-bh/cache/tp4/` (`48b0214aee3a2673`, `123 GiB`, untouched — zero repack across all 3 phases!)
















