# Log 02 — Bare-Metal 4× Blackhole Firmware: Turbo Pass, Shared-KV MLA, Bit-Exact DFly2.1 & SWA-1024 Ring

[← Log 01 — Packer & Memory Budget](./01_gsq_rco_packer_sweet_v2.md) · [Next: Log 03 — Matched-32K & KMMLU Evaluation →](./03_matched_32k_and_kmmlu_eval.md)

> **Milestone**: Achieve `0.385 ms/layer` raw `B=1` MoE, `35×` lower long-context MLA slope, **100% bitwise-identical (`0 / 3,866,624` logits diff)** speculative verification across 512-expert `B=1..8` batches, and **`3.19×` faster** long-generation CoT decode via a zero-overhead 1024-slot SWA GDDR6 ring buffer.
> **Primary Receipts**: [`gate2_firmware_turbo_receipt.json`](../receipts/gate2_firmware_turbo_receipt.json), [`gate2_firmware_shared_kv_receipt.json`](../receipts/gate2_firmware_shared_kv_receipt.json), [`gate2_firmware_final_static.json`](../receipts/gate2_firmware_final_static.json), [`gate4_prod_receipt.json`](../receipts/gate4_prod_receipt.json), [`gate4_swa1024_parity_receipt.json`](../receipts/gate4_swa1024_parity_receipt.json)

---

## 1. Static Safety & Silicon Integrity Baseline (ABI v3)

Both bare-metal RISC-V binaries (`brisc_bh_hy4.bin`, `162,756 B`; `eth_coll_fw.bin`, `5,160 B`) passed every compile-time and runtime safety gate across all four hardware audit rounds (`gate2_firmware_{phase1,phase2,phase3,turbo,shared_kv}_receipt.json` and `gate2_firmware_final_static.json`):
- **Forbidden FP Instruction Audit**: `0` hits (`fdiv.s`, `fsqrt.s`, `fcvt.w.s rtz`) across both ELFs
- **ARC Scratch Zero Check**: `bytes[0x10..0x20] == 0x00` PASS
- **Static Call-Graph Stack Bounds**: `brisc_main = 1,376 / 7,168 B` (19.2%), `trisc_worker_main = 304 / 384 B` (79.2%)
- **Silicon Microbenches**: `swiglu_limit=10.0` `min_cos = 0.999848` (adversarial `1.000000`), `1536×1536` MoE `min_cos = 0.999858` (peak `791.1 GB/s`), 4:1 MLA Indexer `min_recall = 1.0`, `stack_canary_bad = 0/480`
- **8-Link Ethernet Ring (`L1_QUAD`)**: `9.17 us/AR` (`H_lat=1536, B=1`), `9.82 us/AR` (`H=3072, B=1`), `11.60 us/AR` (`H=3072, B=16` HW `BFP8`), canonical symmetric `(c0+c1)+(c2+c3)` reduction yielding **`max_chip_diff = 0.000`** across all 4 dies, `0` link retrains, `0` uncorrectable codewords.

---

## 2. Phase 2B/3 Turbo Optimization Pass (`2.45×–4.61×` Kernel Speedup)

Initial Phase 2B/3 functional bring-up executed `B=1 MoE` at `0.943 ms/L`, `B=8 MoE` at `4.158 ms/L`, and `DFly2.1 5L + LC7` at `9.700 ms/draft7`. The Turbo Optimization Pass ([`gate2_firmware_turbo_receipt.json`](../receipts/gate2_firmware_turbo_receipt.json)) restructured the Tensix dataflow without breaking ABI v3 wire compatibility:

- **Quad-buffered single-config wave matvec (`hy4_matvec_wave_1c`)**: `4 × 32 KiB` L1 staging slots overlapping NoC DRAM reads with FPU matmul for `K_b^T`, `V_b`, MoE `r_gu`, and zero-copy pre-padded 2-pass `r_dn`.
- **24-tile parallel HW SFPU clamped SwiGLU (`swiglu_limit = 10.0`)** with peer Up→Gate DMA and overlapped `z_out` + Shared Expert execution.
- **Fused Gram-matrix iHC + RMSNorm** (`hy4_ihc_pre_rmsnorm_allgather_km`), 2-level `12×10` tree reduction with 5-core leader sums, 120-tile parallel `q_b` split + RoPE, and 32-tile parallel router + 5-core Top-K.
- **Zero-bit cold-boot determinism fix**: Relocated `q_nope` scatter to `HY4_G_WORK_ADDR` disjoint from `r_qb` input `BH_INPUT_ADDR` (`0/120,832` and `0/966,656` bitwise diff across cold boots).

| Steady-State 4× P300c Microbench | Before Turbo | After Turbo | Speedup | Notes |
|---|---:|---:|---:|---|
| **`B=1` MoE Layer** | `0.943 ms/L` | **`0.385 ms/L`** | **`2.45×`** | Projected 42L `40.0 -> 16.5 ms` (`60.5 tok/s` raw B=1) |
| **`B=8` MoE Layer** | `4.158 ms/L` | **`0.903 ms/L`** | **`4.61×`** | `moe_exp` dropped `2.465 -> 0.267 ms` (**`9.2×`**) |
| **`DFly2.1 5L + LC7` Draft** | `9.700 ms/draft7` | **`3.928 ms/draft7`** | **`2.47×`** | `DFly5L = 2.697 ms + LC7 = 1.231 ms` |

---

## 3. Shared-KV Multi-Head Tensix FPU MLA (`35×` Lower Long-Context Slope)

Real 220B profiling uncovered a steep `B=8` context scaling slope: `+3.3 us/tok/L` across `pos = 40..79`. Root-cause analysis identified a GDDR6 broadcast storm: because MLA shares a single latent KV head across all `NH_c` query heads and all `B=8` speculative tokens, all 120 Tensix tiles began at `idx = 0, 1, ...` and simultaneously read the identical `1,152 B` KV row from the same GDDR6 channel (`120 × 1,152 B / 32 B/cy = 4,320 cy = 3.20 us/tok/L`, matching silicon measurement within 3%).

Replacing the scalar RV32 per-head KV loop with **Shared-KV Multi-Head HiFi2 Tensix FPU MLA** (`8` tokens × `15` context splits = `120` active tiles on both Sparse and SWA layers, channel-staggered DRAM ping-pong, 4-`kt` batched `P*V`, and Step-8 causal KV commit) eliminated the storm ([`gate2_firmware_shared_kv_receipt.json`](../receipts/gate2_firmware_shared_kv_receipt.json)):
- **Short-context (`ctx=32`)**: `B=8 MoE` improved further from `0.903 -> 0.829 ms/L`; `DFly5L + LC7` `3.928 -> 3.847 ms`
- **Long-context `B=8` Sparse (`sel=2048`)**: **`0.938 ms/L`** (**`+0.093 us/tok/L` — `35×` lower slope** than `+3.3 us/tok/L`)
- **Long-context `B=8` SWA (`pos=512`, capped flat for all `pos >= 512`)**: **`0.985 ms/L`**
- **Projected 42L `B=8` at 1M context (`30` SWA + `12` Sparse `sel=2048`)**: **`~40.8 ms`** (down from `>110 ms`)

---

## 4. Three-Step DFly2.1 `B=1` vs `B=8` Bit-Exactness Breakthrough (`0 / 3,866,624` Diffs)

Lossless greedy speculative decoding requires `BH_HY4_OP_STEP_SEG(B=2..8, slot=b)` to produce the exact same FP32 logits as sequential `B=1` autoregressive replay. Three subtle firmware discrepancies were isolated and mathematically eliminated on real 512-expert 220B silicon:

1. **Scalar vs SFPU SwiGLU Split (`bh_hy4_step_fw.inc:1255`)**: A small-width guard `if (n_el <= 32)` executed scalar IEEE SwiGLU at `B=1` on `L0` Dense and all `41` Shared Experts, but ran vector SFPU SwiGLU at `B=3..8` (`0.227` final logit delta, flipping 3/5 borderline greedy ties). Removing the branch and unifying `km_packed` `g8=1` MVMUL made `B=1` and `B=8` follow identical arithmetic paths.
2. **512-Expert `B=8` Phase B L1 Buffer Overlap (`bh_hy4_step_fw.inc:1484-1575`)**: Synthetic 32-expert tests capped `h_exp` at `196,608 B = 0x30000`, matching the exact `192 KiB` gap between `HY4_G_QABS_ADDR` (`+0x40000`) and `HY4_G_PART_ADDR` (`+0x70000`). On real 512-expert `B=8`, `total_exp_bytes` reaches up to `384 KiB`, causing Pass-1 FP32 `r_dn` writes into `HY4_G_PART_ADDR` to overwrite Pass-2 BF16 `h_exp` inputs. Moving the `<= 8 KiB` `r_dn` staging buffer to 100%-disjoint `BH_INPUT_ADDR + 0x10000u` restored the full `448 KiB` `h_exp` arena and achieved **`0 / 966,656` bitwise diffs** on a 75-expert (`234.8 KiB`) stress proof.
3. **Boundary-Straddling MLA Reduction Split (`P_tok` vs Per-Token `P_b`)**: Whenever a `B=8` verify window `[ctx_len .. ctx_len + 7]` straddled any multiple of 16 below `224`, `P_tok` computed from shared `ctx_len` produced a different partial-reduction tree than sequential `B=1` at `pos = ctx_len + b`. Decoupling tile allocation `P_alloc = clamp(((base_ctx + B) + 15) >> 4, 1, max_ptok)` from per-token chunking `P_b = clamp((n_total + 15) >> 4, 1, P_alloc)` (skipping empty `d == 0` partials in `hy4_merge_partials_o2`) achieved **`0 / 3,866,624` FP32 bitwise diffs** across all `32/32` boundary-crossing slots (`ctx = 13, 45, 93, 220`).

Result in live Gate 4 ([`gate4_prod_receipt.json`](../receipts/gate4_prod_receipt.json)): **`5/5` domains 100% bit-identical** (`exact_text=True` & `exact_token_ids=True`), **`85.53 tok/s` avg / `123.83 tok/s` peak** (`REASON 123.83`, `MATH_CALC 105.03`, `PY_CODE 91.34`, `KO_EXPL 68.69`), **`1.726×`** average speedup over `47.62 tok/s` AR (`avg_tau = 3.866`, up to **`2.377×`** on reasoning).

---

## 5. SWA-1024 Ring Buffer (`3.19×` Long-Gen CoT Speedup, `0 B` Code Growth)

During pre-KMMLU CoT probing (`max_tokens = 2048`), live verification exposed a `3.5×–5×` slowdown (`101.85 tok/s` at `max_tokens=256` -> `20.15–29.74 tok/s` at `max_tokens=600..2048`). The culprit was `should_use_zpcie()` capping Zero-PCIe at `prompt + max_tokens <= 512` because a 512-slot SWA GDDR6 ring (`pos & 511`) would be overwritten by rejected speculative `B=8` tokens at `pos >= 512` (clobbering `pos - 512`, still inside the active SWA-512 window).

The fix required only **4 lines** (`BH_HY4_RT_SWA_LAYER_STRIDE = 147456`, `+2 MiB/ch`, `ring_p = pos & 1023u`, **`0 B` `.text` growth**, **`0.000 ms` latency overhead**): with a 1024-slot ring buffer, rejected slots `[a+1 .. a+7]` evict `[a-1023 .. a-1017]`, which lie `>= 506` tokens outside the active 512-token SWA window.
- **Silicon Proof**: `24/24` reject steps across `pos = 508..519` and `pos = 1018..1029` achieved **`0 / 2,899,968` bitwise diffs** with zero rewind/snapshot overhead.
- **Live Production Gain** ([`gate4_swa1024_parity_receipt.json`](../receipts/gate4_swa1024_parity_receipt.json)):
  - `KMMLU_ACC_MAXTOK2048_CROSS512` (`pos 186 -> 869`): **`bit_identical = True`**, **`80.25 tok/s`** (`1.878×`, up from `29.74 tok/s`)
  - `CROSS_1024_RING_WRAP` (`pos 1094 -> 1350`): **`bit_identical = True`**, **`61.58 tok/s`** (`1.493×`)
  - `KMMLU_AGR_MAXTOK2048_SPEED` (`pos 207 -> 2255`): **`64.19 tok/s`** (`33.72 s` vs `101.63 s` before — **`3.19×` faster**)

---

## 6. PCIe BAR0 & `/dev/tenstorrent` Single-Owner Silicon Lock Discipline

Bare-metal Blackhole execution directly maps PCIe BAR0 TLB windows and ARC/ERISC1 registers via `/dev/tenstorrent/0..3`. Because BAR0 TLB slots are shared hardware state per ASIC, opening `/dev/tenstorrent/*` from a second process while `hy4-openai-server` is actively serving (for example, invoking `tt-smi -s` or bare-metal CLI tools such as `hy4-parity-cli` concurrently) perturbs active TLB mappings and can terminate the live server.

Production operational discipline enforced across all evaluations and the published container:
1. **Strict Single-Owner Silicon Lock**: Only one process holds `/dev/tenstorrent/0..3` at any time; bare-metal microbenches and production servers never overlap.
2. **Lock-Free `/sys/class/hwmon` Thermal Watchdog**: Both `hy4-openai-server` and external evaluation monitors read die temperatures directly from Linux `hwmon` sysfs (`<= 85.0°C` hard fail-stop) and `/health` JSON telemetry (`eth_retrains`, `eth_uncorr_cw`, `chip_temps_c`) without touching `/dev/tenstorrent/*`.
3. **CPU-Only Container Smoke Audits**: Packaging and CI smoke checks validate SHA-256 checksums, Python/Vision imports, and `--help` flags solely on binaries with explicit CLI guards (`hy4-openai-server --help`, `hy4-hf-pack --help`), never opening `/dev/tenstorrent/*`.
