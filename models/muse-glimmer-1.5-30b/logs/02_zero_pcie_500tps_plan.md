# Muse-Glimmer-1.5-30B QB2 `500+ tok/s/user` (`Batch = 2`, 100% Lossless) Zero-PCIe On-Chip Engine Plan

> **Campaign Metadata**
> - **Traceability**: `request_id: 4c8b2e51-9f37-4a62-b109-7e5d3a8c6f14` | `work_id: a8f3d612-7c49-4b85-8e21-4d9c6a1f3b72` | `run_id: e7a3c915-4d28-4b60-9f42-1c8e5a7b3d60`
> - **Hardware**: QuietBox 2 (`2× Blackhole P300c = 4× Blackhole dies`, 480 Tensix tiles, 130.56 GiB GDDR6, 8-link ETH ring, measured `430 GB/s/die`)
> - **Target KPI**: **`>= 500 tok/s/user` (`>= 1,000 tok/s` aggregate) at concurrent `Batch = 2`**, **100% strict lossless verification** (zero relaxed acceptance), original BF16 quality (`avg_cos >= 0.990`, 0 greedy repetition)
> - **Verified Pre-Zero-PCIe Baseline (`bh-muse-1k` Turbo V2)**:
>   - `hw40` (`BFP4+BFP8`, `4.20 GB/die`, `2.81s` boot, `32/32` lossless): Plain `B=1` **`68.4 tok/s`**, Fused `Batch=2` `2×12` **`222.6 tok/s` aggregate (`111.3 tok/s/user`, `T_step = 45.20 ms`)** — `+33%` over TTNN `Fused 2×16 Turbo` (`167.0 tok/s`)
> - **Source Assets on QB2**:
>   - Original BF16 checkpoint: `~/models/Muse-Glimmer-1.5-30B` (`rev 4bc2b405`, `55.49 GiB`, 12 shards — zero double-quantization)
>   - Official BF16 DFlash-2 assistant: `~/.cache/huggingface/hub/models--meta-models--Muse-Glimmer-1.5-30B-assistant`
>   - ISTA-DASLab RCO sensitivity map: `~/models/Muse-Glimmer-1.5-30B-GSQ-RCO-GGUF/tensor-allocation/Muse-Glimmer-1.5-30B-GSQ-RCO-IQ3_XXS.rco-allocation.txt`
>   - Bare-metal baseline: `~/bh-muse-1k` (`60 KiB` BRISC ELF, `101 KiB` `.text` headroom, `FORBIDDEN_FP=0`, `stack=816/7168 B`)
>   - 8-link ETH ring firmware: `~/tt-lab-1m-opt/src/eth_coll_fw.cpp`, `eth_fw.cpp`, `eth_layout.h`, `eth_entry.S`
>   - Suffix/PLD & Selector reference: `~/strata-bh/engine/src/glimmer/glimmer_suffix.hpp`, `glimmer_cpu_selector.hpp`

---

## 1. Bottleneck Anatomy: From `111 tok/s/user` to `500+ tok/s/user`

Exceeding **`>= 500 tok/s/user`** (`>= 1,000 tok/s` aggregate) under 100% lossless `Batch = 2` requires:

$$\text{tok/s/user} = \frac{1000 \cdot \tau}{T_{\text{step}}(\text{ms})} \ge 500 \quad \Longleftrightarrow \quad \mathbf{T_{\text{step}}(\text{ms}) \le 2.0 \cdot \tau}$$

Silicon profiling of `bh-muse-1k` Turbo V2 (`hw40`, `2×16`, `T_step = 52.94 ms`) pinpointed host PCIe round-trips as **78% of step latency**:

| Stage | Measured Turbo V2 (`hw40`, `B=32`, via PCIe) | Root Bottleneck | **Zero-PCIe On-Chip Target (`B=32..64`)** |
|---|---:|---|---:|
| **Target 52L + LM Head DRAM/FPU** | `~9.0 ms` (`3.80 GB/die`) | Uniform `BFP4` (`4.5 bpw`) | **`6.2–6.6 ms`** (Original BF16 → RCO `~2.80 GB/die`) |
| **Per-Layer PCIe Activation Round-Trips** (`QKV+O+FFN`) | **`~22.0 ms`** | PCIe x8/card (`~6 GB/s/die`) × `~130 MB/die` | **`0.0 ms`** (all layers persistent on-chip) |
| **104× `TP=4` All-Reduce + Post/Next Norm** | `2.50 ms` *(+`~18 ms` w/ PCIe)* | Host CPU mediation | **`2.3–2.7 ms`** (8-link ETH ring + `BFP8` `-47%`) |
| **Target Attention (`39 SWA + 13 NoPE`, `n_kv=2`)** | `6.42–10.94 ms` | Host CPU AVX-512 + PCIe bounce | **`1.6–2.0 ms`** (GDDR6 KV + `8Q/1KV` on-chip SDPA) |
| **DFlash-2 5L (Ingest + Draft + Selector)** | `9.95 ms` | Host PCIe bounce + CPU Conv/Attn | **`1.5–1.8 ms`** (direct GDDR6 taps + on-chip 5L + `17 KiB` Selector) |
| **Total `T_step` (2 Concurrent Users)** | **`52.94 ms`** (`45.20 ms` @ `2×12`) | Host/PCIe = **`78%`** of step time | **`11.8–13.1 ms`** (`76–85 steps/s`) |

### Lossless `Batch = 2` Throughput Matrix (`T_step = 12.5 ms`)

| Workload / Speculation Mode | Mean $\tau$ (100% Lossless) | **Per-User Speed** | **Batch=2 Aggregate** | `500+` Gate |
|---|---:|---:|---:|---|
| Linear `2×16` Math / Code (measured `τ=5.3–6.5`) | `5.3–6.5` | `424–520 tok/s` | `848–1,040 tok/s` | Threshold |
| **Tree `2×24 / 2×32` + PLD Math / Code / Agentic** | **`7.5–11.0`** | **`600–880 tok/s/user`** | **`1,200–1,760 tok/s`** | **Exceeded** |
| Code Refactoring / JSON / Tool Calls (high PLD hit) | `12.0–16.0` | **`960–1,280+ tok/s/user`** | **`1,920–2,560+ tok/s`** | **Exceeded** |
| Open Creative Prose (`temp=1.0`, entropy ceiling) | `3.8–4.8` | `304–384 tok/s/user` | `608–768 tok/s` | Entropy-bound |

---

## 2. Architecture Transition: Single-Doorbell Zero-PCIe On-Chip Pipeline

```mermaid
flowchart LR
    Host["Host C++20<br/>BF16 Embed Lookup<br/>+ 17 KiB Selector<br/>+ Suffix/PLD Tree"] -->|"1x/step (<=416 KiB)<br/>BH_CMD_MUSE_STEP52"| C0["4-Die On-Chip Loop (52L, PCIe=0)"]
    subgraph OnChip["4× Blackhole P300c (480 Tensix + 8-Link ETH Ring)"]
        direction TB
        C0 --> QKV["QKVGate (BH-IQ3/BFP4/BFP8)<br/>+ On-Chip QK-Norm · RoPE · GDDR6 KV"]
        QKV --> SDPA["On-Chip Causal/Tree SDPA<br/>(8Q / 1KV per die) + SFPU Gate"]
        SDPA --> OAR["O_proj -> 8-Link BFP8 ETH Ring AR<br/>+ On-Chip PostNorm · Residual · FFNNorm"]
        OAR --> FFN["Fused FFN (gate+up -> 120T SFPU SwiGLU -> down)<br/>-> 8-Link BFP8 ETH Ring AR + GDDR6 Tap Save"]
        FFN -->|"l=0..51 loop"| QKV
        FFN -->|"l=51 done"| LM["On-Chip LMHead Top-1<br/>(128 B argmax return)"]
        FFN -.->|"5 Direct GDDR6 Taps"| DF["On-Chip DFlash-2 5L<br/>(Ingest + Conv + Bidir SWA + Top-16)"]
    end
    LM -->|"128 B"| Host
    DF -->|"17 KiB/user"| Host
```

**Host ↔ Blackhole PCIe Traffic per Step (`B=32`)**:
- **Before (`bh-muse-1k` Turbo V2)**: **`~130 MB/die`** (`~22 ms`)
- **After (`Zero-PCIe` On-Chip)**: Input embeddings `416 KiB` + argmax `128 B` + DFlash selector `34 KiB` = **`~0.45 MB/die` (`289×` reduction, `< 0.12 ms`)**

---

## 3. Milestone Execution Plan (`M0` → `M5`)

### M0. Direct Original BF16 → Blackhole GSQ-RCO Packer (Zero Double-Quantization)
- Pack directly from original BF16 `~/models/Muse-Glimmer-1.5-30B` and BF16 `Muse-Glimmer-1.5-30B-assistant`, borrowing only the sensitivity ranking from `IQ3_XXS.rco-allocation.txt`.
- Support presets: `orig_bfp4` (`4.20 GB/die`), `orig_rco_hq` (`5.51 GB/die`, top-159 RCO runs `BFP8_b` + 215 `BFP4_b`), `orig_bf16` (`14.15 GB/die`), and `orig_rco31` (`~2.80 GB/die`).
- Verify half-split RoPE `(d, d+64)` orientation directly against Layer 0 reference.

### M1. 8-Link Blackhole Ethernet Ring `BFP8` Compressed All-Reduce (`ERISC1` + `BRISC`)
- Integrate `eth_coll_fw.cpp` + `eth_layout.h` into `~/bh-muse-1k/src/eth/`.
- 2-link/pair striped ring splitting `d=6656` into 4 chunks (`1664` cols) with `BFP8_b` payload compression (`416 → 221 KiB`, `-47%`).
- Fused epilogue (`AR + post_norm(1e-8) + residual + next_norm(1e-5)`) directly across all 120 tiles.
- Gate: 104× consecutive AR (`B=32, d=6656`) **`<= 2.8 ms`** (`<= 27 us/AR`), cosine `>= 0.9999`, `0/480` canary/err.

### M2. 100% On-Chip 52-Layer Target Forward (`BH_CMD_MUSE_STEP52`, PCIe=0)
- Single doorbell executes all 52 layers + `LMHead Top-1` on-chip.
- On-chip `8Q / 1KV` SDPA with GDDR6-resident KV cache (`39` SWA-2048 ring buffers + `13` Global NoPE block tables) and 32-node causal/tree bitmask (`uint32_t tree_mask[32]`).
- Direct GDDR6 tap writes at `l ∈ {1, 13, 25, 37, 49}`.
- Gate: `64/64` bit-identical greedy parity vs CPU reference; `B=32` `<= 10.5 ms`; `FORBIDDEN_FP_INSN=0`, `check_stack.py` PASS, `ARC_SCRATCH_ZERO=PASS`.

### M3. 100% On-Chip 5-Layer DFlash-2 Drafter (`BH_CMD_MUSE_DFLASH5`, PCIe=0)
- Direct GDDR6 tap ingest (`df_fc → enc_norm → df_kv_ctx`) followed by 5-layer bidirectional SWA DFlash-2, shared `LMHead Top-16`, and `selector_hidden(256)` on-chip, returning only `17 KiB/user` to host AVX-512 `cpu_dflash_selector_chain` (`< 0.15 ms`).
- Gate: Total `<= 2.0 ms` (`B=32`), `>= 99%` draft parity, `64/64` lossless verify.

### M4. Tree-DFlash (`2×24 / 2×32`) + 2-Step Chaining + Suffix/PLD Hybrid
- Leverage `M=48–64` compute headroom (`< +1.0 ms` overhead) to lift $\tau$ from `5.3 → 7.5–11.0+`:
  1. Primary path + top-2 low-margin branch tree (16–20 slots).
  2. Optional 2-step chain extension (8 slots) breaking the linear 16-token ceiling (`16 → 24/31`).
  3. Suffix / Prompt Lookup (`glimmer_suffix.hpp`, 6–8 slots) for code/JSON/agentic workflows.
- Gate: `>= 500 tok/s/user` (`>= 1,000 tok/s` aggregate) on `Batch = 2`, 100% lossless (`64/64`), `0/480` canary/err.

### M5. Production C++20 Serving Integration
- Native C++20 OpenAI-compatible HTTP/SSE server (`< 3s` boot, dynamic `B=1/2` batching, ARC thermal fail-stop, 0-VRAM CPU Vision sidecar) with clean systemd supervision.

---

## 4. Safety & Verification Invariants

1. **Zero-Downtime Development**: All packing, firmware compilation, and static audits run in an isolated workspace; live service is only paused briefly for dedicated silicon test windows and cleanly reset via `tt-smi -r 0,1,2,3`.
2. **Firmware Safety Gates**: Mandatory `FORBIDDEN_FP_INSN_CHECK=PASS`, `check_stack.py` (`brisc < 7168`, `trisc < 384`), `ARC_SCRATCH_ZERO_CHECK=PASS`, and `noc_reads_landed` guards on every build.
3. **JSON Receipt Preservation**: Every milestone saves quantitative microbenchmark and accuracy receipts under `receipts/`.
