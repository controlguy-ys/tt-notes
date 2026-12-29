# BH-GSQ-Engine: Ultra-Low-Latency Bare-Metal C++20 Kernel Engine for Non-Uniform GSQ-RCO Quantization on QB2 (4× Blackhole)

> **Objective**: Execute per-tensor non-uniform low-bit quantization (GSQ-RCO) directly across QB2's 4 Blackhole dies (2× P300c; each die provides 120 Tensix tiles and 32.64 GiB GDDR6) using persistent C++20 + RISC-V BRISC/TRISC/SFPU kernels with zero Python/`ttnn` dispatch overhead.

---

## 1. Verified QB2 Silicon Constraints

| Parameter | Measured QB2 Hardware Spec | Architectural Implication |
|---|---|---|
| **Die Topology** | 2× Blackhole P300c = **4× Blackhole dies** (`PCIe 0xb140`) | Two P150-class Blackhole dies per P300c card |
| **Compute Grid per Die** | **120 Tensix tiles** (`12×10`, 480 tiles total) | `+9%` more compute tiles and L1 SRAM than `tt-metal`'s 110-tile grid |
| **Memory & Bandwidth per Die** | `8 GDDR6 channels × 4,080 MiB` = **`32.64 GiB/die`** (`~512 GB/s/die`, BAR4 `32 GiB`) | Aggregate **`135.1 GB` / `~2.0 TB/s`** across 4 dies |
| **Inter-Die Fabric** | **8× Ethernet ring links** (2 links per adjacent die pair) | Supports striped `TP=4` ring All-Reduce |
| **Hardware Native Formats** | `Bfp2_b (15, 2.50 bpw)`, `Bfp4_b (7, 4.50 bpw)`, `Bfp8_b (6, 8.50 bpw)`, `BF16` | Blackhole Unpacker feeds FPU directly with **0-cycle hardware dequantization** |
| **SFPU Vector Engine** | 32-lane SIMD/tile with **`SFPLUT` / `SFPLUTFP32`**, `SFPSHFT`, `SFPAND` | Hides non-uniform 2/3-bit codebook dequantization behind DRAM reads |
| **Local Toolchain & Host** | `/opt/tenstorrent/sfpi/compiler/bin/riscv-tt-elf-g++` (GCC 15.1.0, SFPI 8.2.0), Apache-2.0 `tt-lab` base, `249 GiB` DDR5 host RAM | Immediate on-host firmware builds with zero external cross-compiler install |

---

## 2. Architecture Decision: Direct Bare-Metal C++20 vs `tt-metal`/`ttnn`

- **Why not `tt-metal` / `ttnn`**:
  - `ttnn` does not expose `Bfp2_b` or custom 3-bit SFPU LUT MatVec kernels, caps usable grid at 110 tiles, incurs Python/host dispatch overhead, and requires ~290s startup times.
- **Adopted Design — Lightweight C++20 Host + Persistent BRISC/TRISC/SFPU Firmware**:
  - Extract a minimal Apache-2.0 core from verified `tt-lab` infrastructure (KMD ioctl, BAR0/BAR4 WC DMA, dynamic harvesting register `0x108` discovery, Hungarian minimum-hop tile mapping, ARC power/thermal fail-stop, 4-die Ethernet ring relay, and `ttsim-race` verification harness).
  - Build dedicated **GSQ-RCO mixed-precision MatVec, Attention, DFlash-2, and Prefill kernels** directly on top.

```mermaid
flowchart LR
    subgraph Host["Host C++20 Runtime (Ryzen 9700X, <500 MiB RSS)"]
        API["OpenAI / Anthropic HTTP Server"]
        SCHED["Scheduler (Mode: TP=4 or DP=4)"]
        EMB["BF16 Embedding + Tokenizer + Grammar"]
        DMA["8-ch Parallel BAR4 DMA / Prefix Cache"]
    end

    subgraph Chip0["Blackhole Die 0 (120 Tiles, 32.64 GiB)"]
        DRAM0["GDDR6 8-ch: Mixed Strips<br/>(Bfp2_b / BH-IQ3 / Bfp4_b / Bfp8_b)"]
        PIPE0["Triple-Buffered Tile Pipeline<br/>Stage 0: NoC DRAM Read<br/>Stage 1: HW Unpack or SFPLUT Dequant<br/>Stage 2: FPU MatVec + SwiGLU/RoPE"]
        ETH0["ETH Ring Relay (2 links/pair)"]
    end

    subgraph Chips13["Blackhole Dies 1..3 (360 Tiles, 97.9 GiB)"]
        C13["Identical 120-tile Persistent Firmware<br/>(TP=4 All-Reduce or Independent DP=4)"]
    end

    API --> SCHED --> EMB --> DMA
    DMA --> DRAM0
    DRAM0 --> PIPE0 --> ETH0
    ETH0 <-->|"8-Link ETH Ring (TP=4 only)"| C13
```

---

## 3. Two-Track Blackhole GSQ-RCO Kernel Format Design

GGML's `IQ2_XS`/`IQ3_XXS` layouts use 256-element irregular superblocks and multi-scale bit-packing that stall scalar RISC-V unpacking. This engine preserves **100% of GSQ-RCO's mathematical sensitivity allocation and optimized grids/scales** while tailoring storage to Blackhole silicon in two tracks:

### Track 1 (Primary, 0-Cycle Overhead): Hardware-Native RCO-BFP (`{Bfp2_b, Bfp4_b, Bfp8_b}`)
- Allocate Blackhole's 3 native Unpacker formats across all 313 projection tensors (down to 16-row strip granularity) under an average `2.8–3.2 bpw` budget:
  - Low-sensitivity large FFNs (`mlp_gate`, `mlp_up`, selected `mlp_down`) → **`Bfp2_b` (`2.50 bpw`)**
  - Medium-sensitivity projections (`attn_q`, `attn_gate`, `o_proj`, `lm_head`) → **`Bfp4_b` (`4.50 bpw`)**
  - High-sensitivity tensors (`attn_k`, `attn_v`, boundary layers) → **`Bfp8_b` (`8.50 bpw`)**
- Each `TileRun` descriptor carries `uint8_t fmt` (`15`/`7`/`6`), allowing a single persistent MatVec kernel to switch `UNP0` format registers on strip boundaries with **0 software dequantization cycles**.
- Offline packer (`bh-gsq-pack`) optimizes per-16-element shared exponents and rounding thresholds via MSE/GSQ calibration.

### Track 2 (High-Precision 3-Bit Non-Uniform): `BH-IQ3` SFPU 32-Lane LUT Pipeline
- Defines `BH-IQ3` (**3-bit non-uniform 8-level Lloyd-Max/GSQ codebook + per-32 BF16 scale, `3.50 bpw`**) for FFN tensors where uniform `Bfp2_b` degrades quality.
- **Triple-Buffered Tile Pipeline** (`MG_STAGE_ADDR`, 3 × 64 KiB):
  1. **NoC 0**: Asynchronous DRAM → L1 prefetch of chunk `k+2` (`>= 4 KiB` bursts per SYS-1419).
  2. **SFPU (`TRISC1`)**: Unpacks chunk `k+1` to L1 `BF16` via `SFPSHFT` + `SFPAND` + **`SFPLUTFP32`** (32-lane parallel codebook lookup) + `SFPMUL` (~`0.15 ms/layer` across 3,840 lanes/die, hidden behind DRAM traffic).
  3. **FPU**: Accumulates MatVec on chunk `k`.
- **Direct GGUF Bridge**: Reads `ISTA-DASLab/*-GSQ-RCO-GGUF` `rco-allocation.txt` sensitivity maps and tensors directly into `{Bfp2_b, BH-IQ3, Bfp4_b, Bfp8_b}`.

---

## 4. Roofline Performance Targets (Muse-Glimmer-1.5-30B, 26.51B non-embed @ ~3.0 bpw ≈ `9.94 GB`)

| Mode | Weights / Die | Free DRAM / Die | Theoretical DRAM / tok | Target Plain | Target DFlash-2 | Use Case |
|---|---:|---:|---:|---:|---:|---|
| **DP=4 (1 instance/die × 4)** | `9.94 GB` | `~22.7 GiB` | `~23.7 ms` | `32–38 tok/s` × 4 | `100–140 tok/s` × 4 (**400–560 agg**) | Zero inter-die latency, 4 independent streams |
| **TP=4 (4-die ETH ring)** | **`2.48 GB`** | **`~30.1 GiB`** | **`~5.9 ms`** *(+~3 ms ETH)* | **`90–115 tok/s`** | **`280–400+ tok/s`** | Peak single-user latency & 70B–748B scaling |

---

## 5. Phased Milestones & Verification Gates

| Milestone | Scope | Required Pass Gates |
|---|---|---|
| **M0. Skeleton & `Bfp2_b` Silicon Proof** | KMD/BAR4/120-tile runtime + `Bfp2_b`/`Bfp4_b`/`Bfp8_b` microbench | Bit-exact `Bfp2_b (15)` FPU output vs CPU proxy, `>= 380 GB/s/die` streaming, `check_reads`/`check_stack` clean |
| **M1. Mixed-Precision Persistent MatVec + `BH-IQ3`** | Dynamic format switching + triple-buffered `SFPLUTFP32` kernel | `ttsim-race` (LIFO+STEP) 0 bit-diff, measured latency & SQNR table across formats |
| **M2. GSQ-RCO Offline Packer & 1-Die 52L Decode** | `bh-gsq-pack`, 52L persistent decode (`--device 0`), `DP=4` launcher | Measured `KL(PyTorch BF16 \|\| chip)`, `>= 30 tok/s` plain/die, boot `< 25s`, Host RSS `< 500 MiB` |
| **M3. 4-Die `TP=4` Ethernet Ring Integration** | 8-link ETH ring relay + striped All-Reduce fusion (`--mode tp4\|dp4`) | Bit-exact parity vs 1-die reference, `>= 85 tok/s` single-user plain |
| **M4. 120-Tile Prefill (PF2) + Paged KV + On-Chip DFlash-2** | Chunked prefill, SWA-2048/Global hybrid KV, on-chip DFlash-2 | 64/64 greedy bit-identical (DFlash-2 vs plain), TP=4 DFlash-2 `>= 250 tok/s` |
| **M5. Serving & Production Integration** | C++20 OpenAI/Anthropic HTTP server, Prefix Cache, ARC fail-stop | Multi-request stability, zero hangs, clean `SIGTERM` shutdown |

---

## 6. Silicon Safety Invariants

- Preserve ARC throttle scratch `[0x10, 0x20)`, `CSR 0x7c0` hardening, `noc_reads_landed` barrier guards on every NoC read, `>= 4 KiB` DRAM bursts (SYS-1419), static stack `< 7 KiB`, and immediate power/thermal fail-stop.
