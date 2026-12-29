# Muse-Glimmer-1.5-30B (`IQ3_XXS`) QB2 Batch=2 — `1,000+ tok/s/user` Extreme Engine Plan

> **Traceability**: `request_id: e4b7c291-5a83-4d60-9f14-7c2a8e5b3d19` | `work_id: a8f3d612-7c49-4b85-8e21-4d9c6a1f3b72` | `run_id: c1d9e475-3b62-4a91-b508-2e7f9c4a6d83`
> **Target**: **`> 1,000 tok/s/user` (`> 2,000 tok/s` aggregate) at concurrent `Batch = 2`** on QB2 (`4× Blackhole P300c`, 480 Tensix tiles, 128 GiB GDDR6)
> **Model**: `~/models/Muse-Glimmer-1.5-30B-GSQ-RCO-GGUF` (`IQ3_XXS`, `rev 910b6e20`, `26.51B` non-embed = `9.94 GB @ 3.00 bpw`, `99.7%` BF16 recovery) + `dflash-Muse-Glimmer-1.5-30B-Q4_K.gguf` (`1.755 GiB`, 5L, `block_size=16`)

---

## 1. Physical Roofline Analysis (Measured GGUF & QB2 Silicon)

Crossing **`> 1,000 tok/s/user`** (`> 2,000 tok/s` aggregate) at `Batch = 2` requires:

$$\text{tok/s/user} = \frac{\tau \times 1000}{T_{\text{step}}(\text{ms})} > 1000 \quad \Longleftrightarrow \quad \mathbf{\tau > T_{\text{step}}(\text{ms})}$$

where $\tau$ is the mean accepted tokens per step per user and $T_{\text{step}}$ is the wall time to verify and draft both users in one fused step.

### Why Only `TP=4` Fused `Batch=2` Can Work (Not `DP=2 × TP=2`)
- **`DP=2 × TP=2` (2 dies/user)**: Weight read per die is `4.97 GB` → DRAM floor alone is **`11.6 ms`** at `430 GB/s` (`15–17 ms` with All-Reduce & drafter), making `1,000 tok/s/user` physically impossible.
- **`TP=4` Fused `Batch=2` (all 4 dies process both users in one GEMM)**:
  - Weight footprint halves to **`2.485 GB/die`** (`~5.8 ms` DRAM read).
  - Blackhole's 480-tile FPU roofline ridge point sits around **`M_ridge ≈ 80–96` token rows** (LoFi/HiFi2).
  - Verifying `B=2 × K=32` (`M=64`) or `B=2 × K=48` (`M=96`) stays memory-bandwidth-bound, letting both users share the full `~1.72 TB/s` aggregate bandwidth with minimal overhead.

### Per-Step Millisecond Budget (`T_step` Target: `9.5–11.0 ms`)

| Stage | Baseline TTNN (`B=2, 2×16`) | **Bare-Metal `bh-muse-1k` (`TP=4, B=2, M=64`)** | Physical Floor (`512 GB/s`) |
|---|---:|---:|---:|
| **Target 52L + LM Head Weight Read** (`4.50 → 2.25–2.48 GB/die`) | `~14.5 ms` | **`5.2–5.8 ms`** (`HW UNPACR {TQ1_75, BFP2, BFP4, BFP8}` + `KM_PACKED`) | `4.85 ms` |
| **104× `TP=4` All-Reduce (`M=64`)** | `~5.2 ms` (TTNN CCL) | **`2.0–2.8 ms`** (8-link ETH ring + **`BFP8` compressed payload `-47%`**) | `~1.8 ms` |
| **Attention + Norms + RoPE + SwiGLU** (`39 SWA + 13 NoPE`, `n_kv=2`) | `~2.0 ms` | **`0.8–1.1 ms`** (on-chip fused `EXPERT_BATCH` + on-chip SDPA) | `~0.6 ms` |
| **DFlash-2 5L Drafter** (`250–350 MB/die` + 10× AR + Selector) | `~1.8 ms` | **`1.3–1.8 ms`** (on-chip persistent, `BFP4/BFP2` MLP + 2-round tree) | `~0.9 ms` |
| **Total `T_step` (2 Concurrent Users)** | **`23.5 ms`** | **`9.5–11.5 ms`** (`87–105 steps/s`) | **`~8.2 ms`** |

### Honest Acceptance-Length ($\tau$) Boundary Analysis
At `T_step = 10.0 ms`, crossing `1,000 tok/s/user` requires $\tau \ge 10.0$:
- **Linear DFlash-2 (`block_size = 16`)**: Math greedy $\tau \approx 7.6$, code $\tau \approx 3.6\text{–}6.5$, general prose $\tau \approx 3.1$.
- **Triple Speculation Expansion within `M = 64–96` Compute Headroom**:
  1. **Tree-DFlash (`32–48` nodes/user)** + **2-step chained drafting (`16 → 31` depth)**: Expands low-confidence forks via top-k branches and chains a second DFlash-2 block (`+45–80%` $\tau$).
  2. **Hybrid Suffix / Prompt Lookup (PLD) Branches**: Allocates 8–16 tree slots to N-gram prompt/context matches (`\tau = 12–25+` on code edits, JSON, and agentic tool calls).
  3. **Strict Lossless Boundary**: Under **100% lossless verification**, math/code/JSON/agentic workloads achieve **`1,000–1,600+ tok/s/user`** (`2,000–3,200+ tok/s` aggregate), while open-ended prose (`temp=1.0`) is entropy-bounded at `~450–650 tok/s/user`.

---

## 2. Reusable Verified QB2 Silicon Assets

Integrated into an isolated `~/bh-muse-1k` workspace:

| Asset | Path | Reused Modules |
|---|---|---|
| **`bh-gsq-tp4` Firmware** (`11,126` LOC) | `~/bh-gsq-tp4` | `TQ1_75`/`BFP2`/`IQ3`/`BFP4`/`BFP8`, `KM_PACKED` SrcA-reuse GEMM (`B=9..64`), `EXPERT_BATCH` fused SwiGLU, `EXEC_RING`, `OUT_BF16`, HW SFPU |
| **`bh-gsq-engine` Muse Runner** (`833` LOC) | `~/bh-gsq-engine/src/bh_glimmer.cpp` | Muse-Glimmer-1.5-30B 52L topology (`39 SWA-2048 + 13 NoPE`, `q/k_norm`, `attn_gate`, `post_norm`, `softcap=20`, `logit_scale`) |
| **`tt-lab-1m-opt` ETH Ring Firmware** | `~/tt-lab-1m-opt/src/eth_coll_fw.cpp` | 4-die 8-link Ethernet ring All-Reduce (zero host PCIe round-trips) |
| **GGML Dequantization Library** | `~/qwen4-sc117-iq3xxs/tools/libggml_dequant.so` | Exact unpacking of `IQ3_XXS.gguf` and `dflash-Q4_K.gguf` into Blackhole strips |

---

## 3. Execution Phases (Zero-Downtime Build → Silicon Gates)

```mermaid
flowchart LR
    P0["P0: GGUF->BH Packer<br/>IQ3_XXS + DFlash<br/>(2.25-2.48 GB/die)"] --> P1["P1: TP=4 Fused M=32..64<br/>KM_PACKED + Fused SwiGLU<br/>+ 8-Link BFP8 ETH Ring"]
    P1 --> P2["P2: On-Chip 52L Attention<br/>+ On-Chip 5L DFlash-2<br/>(Tree-32/48 + PLD)"]
    P2 --> P3["P3: Silicon Bench & Tuning<br/>T_step <= 10.5ms<br/>B=2 1,000+ tok/s/user"]
    P3 --> P4["P4: OpenAI HTTP Serving<br/>& Live Cutover"]
```

- **Phase 0**: Offline GGUF/BF16 → Blackhole strip packer (`~2.40 GB/die` target + `~300 MB/die` DFlash-2) with cosine/KL validation.
- **Phase 1**: `M=32..64` Fused `B=2` MatMul (`d=6656, d_ff=19968`) + 8-link `BFP8` ETH ring All-Reduce (`<= 2.5 ms` across 104 calls).
- **Phase 2**: On-chip hybrid Tree-Attention (`39 SWA-2048 + 13 NoPE`, `n_kv=2`), on-chip 5L DFlash-2, 2-step chained tree (`K=32–48/user`), and Suffix/PLD branches.
- **Phase 3**: Silicon gates (`T_step <= 10.5 ms`, `0/480` canary/err, `64/64` bit-identical lossless greedy verification, `>= 1,000 tok/s/user` on Math/Code/Agentic `B=2`).
- **Phase 4**: OpenAI-compatible HTTP serving with clean rollback preservation.
