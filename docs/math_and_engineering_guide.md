**English (Default)** | [한국어](../i18n/ko/math_and_engineering_guide.md) | [日本語](../i18n/ja/math_and_engineering_guide.md) | [中文](../i18n/zh/math_and_engineering_guide.md)

[← Back to Root Router](../README.md)

# Mathematical Foundations & Bare-Metal Engineering Guide for Tenstorrent QuietBox Blackhole (QB2)

> **Scope**: Formal mathematical derivations, hardware roofline bounds, quantization theory, lossless speculative decoding proofs, 1M-context sparse/hybrid attention algorithms, and bare-metal C++20 / RISC-V firmware engineering methods verified on real **Tenstorrent QuietBox Blackhole (`2× P300c`, 4 Blackhole dies, 480 Tensix cores, 128 GB GDDR6)** silicon.

---

## Table of Contents

1. [Blackhole Silicon Architecture & Roofline Physics](#1-blackhole-silicon-architecture--roofline-physics)
2. [Block Floating-Point & Non-Uniform GSQ-RCO Quantization](#2-block-floating-point--non-uniform-gsq-rco-quantization)
3. [Zero-PCIe Persistent Execution & Ethernet Ring Collectives](#3-zero-pcie-persistent-execution--ethernet-ring-collectives)
4. [Lossless Speculative Decoding, Tree-DFlash-2 & Prompt Lookup (PLD)](#4-lossless-speculative-decoding-tree-dflash-2--prompt-lookup-pld)
5. [1M-Context Attention & Breaking the Quadratic Indexer Wall](#5-1m-context-attention--breaking-the-quadratic-indexer-wall)
6. [Systems Engineering: Prefix Cache, Preemptive SmartQueue, 0-VRAM Vision & DiT](#6-systems-engineering-prefix-cache-preemptive-smartqueue-0-vram-vision--dit)
7. [Bare-Metal Silicon Safety & Verification Invariants](#7-bare-metal-silicon-safety--verification-invariants)

---

## 1. Blackhole Silicon Architecture & Roofline Physics

### 1.1 Physical Hardware Envelope (QB2 `p300x2`)

Each Tenstorrent QuietBox Blackhole (QB2) houses **2× Blackhole P300c PCIe cards**, exposing **4 independent Blackhole ASIC dies** (`N_dies = 4`) connected via an 8-link Ethernet collective ring (`0–1–2–3–0`, two 400G links per adjacent die pair).

| Hardware Parameter | Per Blackhole Die | QB2 Aggregate (`4` Dies) | Engineering Impact |
|---|---:|---:|---|
| **Usable Tensix Grid** | `120` cores (`12×10`) | **`480` Tensix cores** (`2,400` RISC-V) | `+9%` more tiles & L1 than `tt-metal`'s `110`-tile cap |
| **Per-Core L1 SRAM** | `1,464 KB` / tile | **`702.7 MB`** aggregate SRAM | Enables tile-resident `Y_L1` outputs & triple-buffered streaming |
| **FPU Peak Compute (`1.35 GHz`)** | `648 / 324 / 162 TFLOPS` | **`2,592 / 1,296 / 648 TFLOPS`** (`LoFi/HiFi2/HiFi4`) | High arithmetic ridge point supports large fused verification batches |
| **GDDR6 Capacity & Channels** | `32.64 GiB` (`8 × 4,080 MiB`) | **`130.56 GiB`** (`~128 GB` nominal) | Fits 748.5B MoE (`123 GiB`) 100% in GDDR6 with `0` CPU experts |
| **GDDR6 Memory Bandwidth** | `~512 GB/s` (`~430 GB/s` sust.) | **`~2.0 TB/s`** (`~1.72 TB/s` sust.) | Governs autoregressive decode & weight-streaming latency |
| **Inter-Die Ethernet Fabric** | `2 × 50 GB/s` per neighbor | **8-link Ring** (`ERISC1` `2.8 KB` relay) | Bypasses host PCIe for all Tensor-Parallel (`TP=4`) All-Reduces |
| **Host System** | Ryzen 7 9700X (8C Zen 5 AVX-512) | `249 GiB` usable DDR5 + NVMe | Hosts 0-VRAM ViT vision sidecars & `64–80 GiB` prefix cache |

Each Tensix core contains **5 RISC-V processors** (`BRISC`, `NCRISC`, `TRISC0`, `TRISC1`, `TRISC2`), a `32×32` tile Matrix Engine (**FPU**), a 32-lane SIMD Vector Engine (**SFPU** with hardware `SFPLUT`/`SFPLUTFP32`, `SFPSHFT`, `SFPEXP`), dual Network-on-Chip routers (`NoC0`/`NoC1`), and `1,464 KB` of local L1 SRAM.

```mermaid
flowchart LR
    subgraph DRAM["8-Ch GDDR6 (32.64 GiB / Die, ~512 GB/s)"]
        W["Tilized Weight Strips<br/>BFP2 / BFP4 / BFP8 / BH-IQ3 / TQ1_75"]
    end

    subgraph Tensix["Single Tensix Core (120 per Die, 1,464 KB L1 SRAM)"]
        NOC["NoC0/NoC1 Async DMA<br/>(>= 4 KiB Bursts)"]
        L1["Triple-Buffered L1 Stage<br/>(3 x 64 KiB Circular Buffers)"]
        UNP["HW Unpacker (TRISC0)<br/>0-Cycle BFP2/4/8 -> FPU"]
        FPU["Matrix FPU (TRISC1)<br/>32x32 LoFi / HiFi2 / HiFi4"]
        SFPU["32-Lane SFPU (TRISC2)<br/>SFPLUTFP32 / Exp / Recip / SwiGLU"]
        PACK["HW Packer -> L1 / NoC"]
    end

    subgraph ETH["8-Link Ethernet Ring"]
        ER["ERISC1 Relay<br/>BFP8 Compressed All-Reduce"]
    end

    W --> NOC --> L1
    L1 --> UNP --> FPU --> SFPU --> PACK
    L1 -.->|"Non-Uniform IQ3/TQ1"| SFPU
    PACK --> ER
```

### 1.2 Roofline Bound & Parallelism Topology Proof (`TP=4` vs `DP=4`)

For a matrix multiplication $Y = X W^\top$ with token batch size $M$ (rows of $X \in \mathbb{R}^{M \times K}$) and weight matrix $W \in \mathbb{R}^{N \times K}$ stored at average bits-per-weight $b_{\text{eff}}$:

$$\text{FLOPs} = 2 M N K, \qquad \text{Bytes}_{\text{weight}} = \frac{b_{\text{eff}}}{8} N K$$

The arithmetic intensity $I(M)$ (FLOPs per DRAM byte) is independent of $N$ and $K$ when activations reside in L1 SRAM:

$$I(M) = \frac{2 M N K}{\frac{b_{\text{eff}}}{8} N K} = \frac{16 M}{b_{\text{eff}}}$$

Attainable throughput is governed by the hardware roofline:

$$P(M) = \min\!\left(P_{\text{peak}},\; I(M) \cdot \text{BW}_{\text{eff}}\right), \qquad M_{\text{ridge}} = \frac{b_{\text{eff}} \cdot P_{\text{peak}}}{16 \cdot \text{BW}_{\text{eff}}}$$

On 4 Blackhole dies (`480` tiles, `LoFi`/`HiFi2`), the effective ridge point lies at **$M_{\text{ridge}} \approx 80\text{–}96$ token rows**. Consequently:

1. **Pure Memory-Bound Decode ($M = 1$)**: Per-step latency is strictly bounded by active weight bytes read per die:
   $$T_{\text{DRAM}} = \frac{B_{\text{active}} / N_{\text{TP}}}{\text{BW}_{\text{eff,die}}}, \qquad \text{TPS}_{\max} \le \frac{1}{T_{\text{DRAM}} + T_{\text{comm}} + T_{\text{attn}}}$$
2. **Why `TP=4` Fused `Batch=2` Beats `DP=2 × TP=2`**: Consider Muse-Glimmer-1.5-30B (`26.51B` non-embed parameters at `3.0 bpw` $\approx 9.94\text{ GB}$):
   - Under `DP=2 × TP=2` (`2` dies/user): each die reads $4.97\text{ GB}$ $\implies T_{\text{DRAM}} \ge \frac{4.97}{430} \approx 11.6\text{ ms}$ before communication or drafting — physically prohibiting `1,000 tok/s/user`.
   - Under **`TP=4` Fused `Batch=2`**: per-die weights halve to $2.485\text{ GB}$ ($T_{\text{DRAM}} \approx 5.8\text{ ms}$). Processing $B = 2$ concurrent users with $K = 24\text{–}32$ speculative draft tokens each gives $M = B \cdot K = 48\text{–}64 \le M_{\text{ridge}}$, keeping both users inside the bandwidth regime while sharing the full $\sim 1.72\text{ TB/s}$ aggregate GDDR6 bandwidth.

---

## 2. Block Floating-Point & Non-Uniform GSQ-RCO Quantization

### 2.1 Tenstorrent Hardware-Native Block Floating-Point (`BFP2_b`, `BFP4_b`, `BFP8_b`)

Tenstorrent Tensix cores organize tensors into `32×32` tiles partitioned into four `16×16` faces. Each 16-element datum row $g = (x_0, \dots, x_{15})$ shares a single 8-bit IEEE/BF16 exponent $e_g$:

$$e_g = \max_{0 \le i < 16} \left\lfloor \log_2 \lvert x_i \rvert \right\rfloor$$

Each element stores 1 sign bit $s_i \in \{0, 1\}$ and a $(k - 1)$-bit unsigned mantissa $m_i \in \{0, \dots, 2^{k-1}-1\}$ quantized against $e_g$:

$$\hat{x}_i = (-1)^{s_i} \cdot \frac{m_i}{2^{k-1}} \cdot 2^{e_g + 1}, \qquad m_i = \operatorname{clip}\!\left(\operatorname{round}\!\left(\frac{\lvert x_i \rvert}{2^{e_g + 1}} \cdot 2^{k-1}\right),\; 0,\; 2^{k-1} - 1\right)$$

Because the 8-bit shared exponent is amortized over 16 elements (`+0.50 bit/element`), the exact effective storage cost is:

$$b_{\text{eff}}(k) = k + \frac{8}{16} = k + 0.50\text{ bpw}$$

| Format | HW ID (`fmt`) | Mantissa + Sign ($k$) | Shared Exp | Effective Bits (`bpw`) | Dequantization Cost | Verified QB2 Role |
|---|---:|---:|---:|---:|---|---|
| **`BF16`** | Native | 1 + 7 (+8 exp) | Per-elem | `16.00` | `0` cycles | Reference (`orig_bf16`, `Qwen4 BF16-F3`), activations |
| **`Bfp8_b`** | `6` | 1 + 7 | 8b / 16 | **`8.50`** | **`0` cycles (HW Unpacker)** | Sensitive layers (`K/V`, Top-159 RCO, `ETH AR`, `BFP8_K`) |
| **`Bfp4_b`** | `7` | 1 + 3 | 8b / 16 | **`4.50`** | **`0` cycles (HW Unpacker)** | Standard projections (`orig_bfp4`, `orig_rco_hq` mid-tier) |
| **`Bfp2_b`** | `15` | 1 + 1 | 8b / 16 | **`2.50`** | **`0` cycles (HW Unpacker)** | `2,828` HOT DeepSeek MoE experts & low-sensitivity FFNs |
| **`BH-IQ3`** | Custom | 3b non-uniform | BF16 / 32 | **`3.50`** | Hidden (`SFPLUTFP32`) | High-precision 3-bit Lloyd-Max FFN strips |
| **`TQ1_75`** | Custom | Ternary-packed | Per-block | **`1.75`** | Hidden (SFPU/L1) | `12,916` COLD DeepSeek 748.5B MoE experts (`123 GiB` total) |

**Critical Silicon Property**: `Bfp8_b`, `Bfp4_b`, and `Bfp2_b` are decoded directly inside the Tensix **Unpacker (`UNP0/UNP1`)** while feeding the FPU. Each `TileRun` descriptor carries `uint8_t fmt ∈ {6, 7, 15}`, allowing a single persistent MatVec kernel to switch precision dynamically on 16-row strip boundaries with **zero software dequantization instructions**.

### 2.2 GSQ-RCO Sensitivity-Guided Mixed-Precision Allocation

Given $L$ weight tensors (or strip runs) $\{W_\ell\}_{\ell=1}^L$ with calibration input activations $X_\ell$, Group-wise Sensitivity Quantization with Rate-Constrained Optimization (**GSQ-RCO**) minimizes total output reconstruction distortion subject to the GDDR6 memory budget $M_{\text{GDDR6}}$:

$$\min_{\{b_\ell \in \mathcal{B}\}} \sum_{\ell=1}^{L} \omega_\ell \left\lVert W_\ell X_\ell - \hat{W}_\ell(b_\ell) X_\ell \right\rVert_F^2 \qquad \text{subject to} \qquad \sum_{\ell=1}^{L} \frac{N_\ell \cdot b_\ell}{8} \le M_{\text{GDDR6}}$$

Equivalently, with empirical Hessian $H_\ell = X_\ell X_\ell^\top$, the second-order sensitivity penalty of assigning precision $b_\ell$ to run $\ell$ is:

$$\mathcal{L}_\ell(b_\ell) = \operatorname{tr}\!\left(\Delta W_\ell H_\ell \Delta W_\ell^\top\right), \qquad \Delta W_\ell = W_\ell - \hat{W}_\ell(b_\ell)$$

Introducing Lagrange multiplier $\lambda > 0$ yields the greedy sensitivity-per-byte upgrade criterion used to select which runs promote from `Bfp4_b → Bfp8_b` (or `TQ1_75 → Bfp2_b`):

$$\text{Upgrade Priority}(\ell;\; b_1 \to b_2) = \frac{\mathcal{L}_\ell(b_1) - \mathcal{L}_\ell(b_2)}{N_\ell (b_2 - b_1) / 8} > \lambda$$

### 2.3 Zero Double-Quantization Principle & Verified Silicon A/B

Re-quantizing an already 4-bit quantized checkpoint ($\tilde{W} = Q_1(W)$) into hardware BFP ($\hat{W} = Q_2(\tilde{W})$) compounds quantization errors:

$$\varepsilon_{\text{double}} = \hat{W} - W = \underbrace{\left(Q_1(W) - W\right)}_{\varepsilon_1} + \underbrace{\left(Q_2(Q_1(W)) - Q_1(W)\right)}_{\varepsilon_2}, \qquad \mathbb{E}[\lVert \varepsilon_{\text{double}} \rVert^2] \approx \sigma_1^2 + \sigma_2^2$$

By borrowing **only the RCO sensitivity ranking** from `rco-allocation.txt` and packing directly from the **original BF16 checkpoint** (`src/muse_hf_pack.cpp`), `bh-muse-1k` eliminates $\varepsilon_1$ completely. Verified on 4× Blackhole silicon (`Muse-Glimmer-1.5-30B`, 450-question KMMLU CoT):

| Direct-BF16 Preset | Precision Mix | Mem / Die | Mean Cosine | KMMLU CoT (450q) | B2-KO-3 (B=2 PLD) |
|---|---|---:|---:|---:|---:|
| **`orig_bf16`** (reference) | 312/312 `BF16` | `14.15 GB` | `0.999998` | `76.00%` (`342/450`) | `565.1 tok/s` |
| **`orig_rco_hq`** *(live)* | Top-159 `BFP8_b` + 215 `BFP4_b` | **`5.51 GB`** | `0.9964` | **`77.78%` (`350/450`)** | **`809.5 tok/s`** |
| **`orig_rco_hq_lmbfp8`** (A/B) | `orig_rco_hq` + 10 `lm_head BFP8_b` | `5.68 GB` | `lm_head 0.99997` | `77.56%` (`349/450`) | `801.4 tok/s` |
| **`orig_bfp4`** (fastest) | 52L `BFP4_b` + K/V `BFP8_b` | **`4.20 GB`** | `0.9947` | `73.11%` (`329/450`) | **`888.9` (`1,078.4` peak)** |

### 2.4 Triple-Buffered `BH-IQ3` SFPU 32-Lane Codebook Pipeline

For non-uniform 3-bit weights (`BH-IQ3`, 8-level Lloyd-Max codebook $\mathcal{C} = \{c_0, \dots, c_7\}$ + per-32 BF16 scale $s_g$), scalar RISC-V dequantization would stall DRAM streaming. Instead, `bh-gsq` allocates three `64 KiB` L1 buffers (`MG_STAGE_ADDR`) overlapping three asynchronous hardware engines:

- **Stage $k+2$ (`NoC0`)**: Asynchronous GDDR6 $\to$ L1 prefetch (`>= 4 KiB` bursts).
- **Stage $k+1$ (`TRISC2` SFPU)**: 32-lane parallel unpack via `SFPSHFT` + `SFPAND` + **`SFPLUTFP32`** + `SFPMUL`, taking $\sim 0.15\text{ ms/layer}$ across `3,840` SIMD lanes/die — completely hidden behind DRAM reads.
- **Stage $k$ (`TRISC1` FPU)**: Matrix multiply-accumulate on already unpacked BF16 tiles.

---

## 3. Zero-PCIe Persistent Execution & Ethernet Ring Collectives

### 3.1 PCIe Wall vs Single-Doorbell On-Chip Loop

Host-mediated per-layer execution (`bh-muse-1k` Turbo V2) transferred $\sim 130\text{ MB/die}$ of intermediate activations (`QKV`, `O`, `FFN`) across PCIe every step (`~22.0 ms`, **78%** of the `52.94 ms` step).

Moving all 52 target layers (`BH_CMD_MUSE_STEP52`) and the 5-layer DFlash-2 drafter (`BH_CMD_MUSE_DFLASH5`) into persistent on-chip firmware reduces Host $\leftrightarrow$ Device traffic for $B=32$ tokens to:

$$V_{\text{PCIe,Zero}} = \underbrace{32 \times 6656 \times 2\text{ B}}_{\text{BF16 Embeddings } (416\text{ KiB})} + \underbrace{32 \times 4\text{ B}}_{\text{Argmax } (128\text{ B})} + \underbrace{2 \times 17\text{ KiB}}_{\text{DFlash Selector } (34\text{ KiB})} \approx 0.45\text{ MB/die}$$

This achieves a **$289\times$ PCIe traffic reduction** (`130 MB → 0.45 MB/die`, `< 0.12 ms`), cutting `T_step` from `52.94 ms` down to the `11.8–13.1 ms` hardware floor.

### 3.2 8-Link Ethernet Ring `BFP8_b` Compressed All-Reduce

For a $p = 4$ die bidirectional ring with per-hop startup latency $\alpha$ and effective bidirectional link bandwidth $B_{\text{link}}$, the ring All-Reduce latency for payload size $M_{\text{bytes}}$ is:

$$T_{\text{AR}}(M_{\text{bytes}}) = 2(p - 1)\alpha + 2\frac{p - 1}{p}\frac{M_{\text{bytes}}}{B_{\text{link}}}$$

On QB2 (`p = 4`, 2× 400G links per neighbor pair), `eth_coll_fw.cpp` executes two optimizations simultaneously:
1. **Striped 4-Chunk Ring**: Splits hidden dimension $d = 6656$ into 4 contiguous slices of `1,664` columns across the dual links.
2. **`BFP8_b` Payload Compression**: Compresses `BF16` activations (`16 bpw`) to `BFP8_b` (`8.5 bpw`) before Ethernet injection, cutting wire payload by **$47\%$** (`416 KiB → 221 KiB` at $B=32$) while preserving cosine similarity $\ge 0.9999$.
3. **Fused On-Chip Epilogue**: Immediately fuses `All-Reduce + PostNorm(ε=1e-8) + Residual Add + NextNorm(ε=1e-5)` across all 120 tiles, achieving `<= 27 µs/AR` (`<= 2.8 ms` across all 104 All-Reduces per step).

---

## 4. Lossless Speculative Decoding, Tree-DFlash-2 & Prompt Lookup (PLD)

### 4.1 Lossless Rejection Sampling Theorem

Let $p(\cdot \mid x_{<t})$ be the exact target model distribution and $q(\cdot \mid x_{<t})$ be the draft distribution (from on-chip 5L DFlash-2 or Prompt Lookup). For each drafted token $\tilde{x}_k \sim q(\cdot)$ verified in parallel by a single target forward pass, accept $\tilde{x}_k$ with probability:

$$\alpha_k = \min\!\left(1,\; \frac{p(\tilde{x}_k)}{q(\tilde{x}_k)}\right)$$

At the first rejected position $k^*$, sample a replacement token from the normalized residual distribution:

$$p'(x) = \frac{\max\!\left(0,\; p(x) - q(x)\right)}{\sum_{y} \max\!\left(0,\; p(y) - q(y)\right)}$$

**Exactness Proof**: For any vocabulary token $x$, the total probability of emitting $x$ is:

$$\begin{aligned}
\Pr(\text{emit } x) &= q(x)\min\!\left(1, \frac{p(x)}{q(x)}\right) + \left(1 - \sum_y \min(q(y), p(y))\right) \frac{\max(0, p(x) - q(x))}{\sum_y \max(0, p(y) - q(y))} \\
&= \min(q(x), p(x)) + \max(0, p(x) - q(x)) = p(x)
\end{aligned}$$

Under greedy decoding ($T = 0$), this reduces to exact argmax equality $\tilde{x}_k = \arg\max_y p(y \mid x_{<t+k})$, guaranteeing **100% bit-identical output** (`64/64` verified on silicon).

### 4.2 Expected Acceptance Length & Fused Batch-2 Speedup Equation

For average token acceptance rate $\gamma \in (0, 1)$ over a linear draft block of length $K$, the expected accepted tokens per step (including the target's bonus token) is:

$$\mathbb{E}[\tau] = \frac{1 - \gamma^{K+1}}{1 - \gamma}$$

When verifying $B$ concurrent users with $K$ draft tokens per user in a single fused `TP=4` pass (`M = B · K <= M_ridge`), per-user and aggregate decode throughput obey:

$$\text{TPS}_{\text{user}} = \frac{1000 \cdot \bar{\tau}}{T_{\text{step}}(B \cdot K)}, \qquad \text{TPS}_{\text{agg}} = B \cdot \text{TPS}_{\text{user}}$$

Thus, crossing `500 tok/s/user` (`1,000 tok/s` aggregate at $B=2$) requires $T_{\text{step}}(\text{ms}) \le 2.0 \cdot \bar{\tau}$, and crossing `1,000 tok/s/user` requires $\bar{\tau} > T_{\text{step}}(\text{ms})$.

### 4.3 On-Chip Tree-DFlash-2 + Hybrid Suffix/PLD Architecture

To push $\bar{\tau}$ past the linear 16-token ceiling while staying inside Blackhole's $M \le 64$ compute headroom:

1. **Direct GDDR6 Feature Taps**: Target layers $l \in \{1, 13, 25, 37, 49\}$ write hidden states directly to GDDR6; the 5-layer bidirectional SWA DFlash-2 kernel ingests them on-chip (`df_fc → enc_norm → df_kv_ctx`) with zero PCIe bounce, returning only `17 KiB/user` (`Top-16` logits + `selector_hidden(256)`) to the host AVX-512 selector (`< 0.15 ms`).
2. **Causal Tree Bitmask Attention**: On-chip `8Q / 1KV` SDPA verifies arbitrary 32-node speculation trees in one pass using a compact `uint32_t tree_mask[32]` bitmask (`bit j` set iff node $j$ is an ancestor of node $i$).
3. **Hybrid Suffix / Prompt Lookup Decoding (PLD)**: Dedicates tree branches to $O(1)$ N-gram suffix matches from prompt/history (`glimmer_suffix.hpp`). On structured code editing and JSON workloads (`B2-KO-3`), PLD drives $\bar{\tau} \ge 8\text{–}15+$, delivering **`809.5 tok/s`** (`orig_rco_hq`) and **`888.9–1,078.4 tok/s`** (`orig_bfp4`) on QB2.

---

## 5. 1M-Context Attention & Breaking the Quadratic Indexer Wall

### 5.1 Online Softmax (FlashAttention), Half-Split RoPE & Hybrid KV Compression

For query block $Q$ and streamed key-value blocks $(K^{(j)}, V^{(j)})$, exact attention is computed in L1 SRAM without materializing the $N \times N$ score matrix via the Online Softmax recurrence:

$$m^{(j)} = \max\!\left(m^{(j-1)},\; \operatorname{rowmax}(S^{(j)})\right), \qquad \tilde{P}^{(j)} = \exp\!\left(S^{(j)} - m^{(j)}\right)$$

$$\ell^{(j)} = e^{m^{(j-1)} - m^{(j)}} \ell^{(j-1)} + \operatorname{rowsum}(\tilde{P}^{(j)}), \qquad O^{(j)} = \frac{e^{m^{(j-1)} - m^{(j)}} \ell^{(j-1)} O^{(j-1)} + \tilde{P}^{(j)} V^{(j)}}{\ell^{(j)}}$$

On Blackhole, `exp` and `1/\ell` execute natively in the 32-lane SFPU (`sfpu_exp_neg_64`, `sfpu_recip_16`), while half-split Rotary Position Embeddings rotate pairs $(x_d, x_{d+D/2})$ with YaRN `16×` frequency scaling:

$$\begin{pmatrix} x'_d \\ x'_{d + D/2} \end{pmatrix} = \begin{pmatrix} \cos(m \theta_d) & -\sin(m \theta_d) \\ \sin(m \theta_d) & \cos(m \theta_d) \end{pmatrix} \begin{pmatrix} x_d \\ x_{d + D/2} \end{pmatrix}$$

Memory footprint at `1,048,576` tokens is kept bounded via architecture-specific KV reductions:
- **Muse-Glimmer-1.5-30B**: `39` Sliding-Window Attention (`SWA-2048` fixed ring buffers) + `13` Global NoPE layers (`n_kv = 2`).
- **DeepSeek-V4.1-Flash (748.5B)**: YOCO KV sharing (`kv_source_layers = [2, 8, 14, 20]`, `head_count_kv = 1`) + `FP4` compressed KV (`288 B/row` $\implies \approx 0.98\text{ GB}$ per full 1M slot!).
- **Qwen4-35B-A3B**: `30` Gated Delta Net (GDN) linear-recurrence layers ($O(N)$ compute, constant state):
  $$S_t = \alpha_t S_{t-1}\left(I - \beta_t k_t k_t^\top\right) + \beta_t v_t k_t^\top, \qquad o_t = S_t^\top q_t$$
  paired with `10` Sparse Attention (`QSA`) layers attending over Top-512 4-token blocks (`2,048` tokens).

### 5.2 Breaking the $O(T^2)$ Wall — Case A: Qwen4-35B-A3B (`tt-lab`, `229s → 58.35s`)

At 1M tokens, only the 10 QSA indexers scale quadratically ($O(N^2)$). Cycle-accurate `PfStatus` silicon X-ray profiling revealed that DRAM reads (`2.68 s`) and FPU matmuls (`10.63 s`) were **not** the bottleneck — **`43.85 s` disappeared into `sync_bar` barrier stalls** caused by 480 RISC-V threads randomly triggering `quickselect(1024)` (`~90 µs`) and synchronizing at every 32-strip slab (Jensen inequality tail serialization: $\mathbb{E}[\max_i X_i] \gg \max_i \mathbb{E}[X_i]$).

Four orthogonal optimizations resolved the wall cleanly:

1. **SFPU `strip_max` Pruning + 512 Binary Min-Heap (`src/trisc_qsa.h`, `src/q4_pf_qsa_idx.h`)**:
   - Reduces each 16-block score strip in Dst registers via `trisc_qsa_hmax8()` to emit `sc_max_l1`.
   - A 3-instruction threshold guard skips **$89.6\%+$** of strips at 1M context:
     $$\max_{b \in \text{strip}} s(q, b) < h_{\min} \implies \text{skip entire 16-block strip}$$
   - Surviving scores update a 512-element Binary Min-Heap (`sift_down`, $\le \log_2 512 = 9$ comparisons), deferring post-ReLU `0.0f` blocks until termination to preserve **100% bit-exact Top-512**. Barrier wait dropped **`43.85 s → 2.57 s` (`17.1×`)**.
2. **Exact 120-Core Chunk Balance (`4,096 → 7,680` Tokens)**:
   - `4,096` tokens yielded `256` `qb4` groups/die across `120` cores (`16` cores ran 3 batches vs `104` running 2 — a `28.9%` imbalance).
   - Expanding `TT_PF_MAX_TOKENS = 7,680` (`30 × 256`) assigns **exactly `4` batches to all `120` cores** (`0%` imbalance) and cuts 1M kernel launches from `256 → 137` (`-46.5%`).
3. **Block-4 Coalescing + F7 LoFi + Thermally Verified DVFS**:
   - Dynamic CMOS power scales as $P_{\text{dyn}} \propto C V^2 f$. Sweeping `--pf-aiclk` (`1,100 → 1,350 MHz`) identified **`1,300–1,325 MHz`** as the optimal stability knee (`49.8°C` peak, zero throttling across 3× consecutive 1M runs; `1,350 MHz` uncapped causes P300c power droop).
   - Final silicon result: **`1M` Cold TTFT `58.35 s` (`17,960 tok/s`)**, passing **3/3 1M Needle** and **98–99% GSM8K**.

### 5.3 Breaking the $O(T^2)$ Wall — Case B: DeepSeek-V4.1-Flash 748.5B MoE (`M9 → M12 v4.2`)

Isolated `256K` vs `512K` profiling on DeepSeek-V4.1-Flash confirmed exact quadratic CPU scaling on `index_score` (`170.3 s → 673.7 s`, ratio `3.96×`), projecting `~2,695 s` (`45 min`) at 1M because `L2, L8, L14` (`R = 2`, `K <= 524,288`) account for **`99.7%` (`6,755 TFLOPs`)** of all indexing compute.

```mermaid
flowchart LR
    subgraph M12["M12 v4.2 Dual-Silicon L2_PIPE (C=32,768, 98.2% BH Util)"]
        direction TB
        IDX["M9a/M10c: BH_CMD_INDEX_TOPK<br/>Exact BFP8_K (4.25 MiB/ch @ 1M)<br/>SFPU ReLU+WSum + 2-Pass 6b Radix<br/>73.1 TFLOP/s (26.3x Zen 5)"]
        SA["M12b: Zero-PCIe wq_b -> SA -> wo_chain<br/>In-Place Q/O (2.43 MiB/ch, -2.75 TB PCIe)<br/>Baked-s0 FP4->BFP8 LUT + SFPU O_ACC<br/>13.56 ms/L (3.05x, cos=1.0000000)"]
        MOE["M10a/M12a: BH_CMD_PREFILL_MOE<br/>SUB_B=64 + Tile-Resident Y_L1 + WCACHE<br/>120-Tile DIRECT_DMA (burst_t=144)<br/>59,983 tok/s/L"]
        IDX --> SA --> MOE
    end

    subgraph CPU["Zen 5 Host AVX-512 (Pinned CPUs 0-7)"]
        HC["Zero-RFO hc_fused + 27.2x i_wproj<br/>+ 19.1x compress_win (Overlapped)"]
    end

    M12 <-->|"Zero Cache Repack (123 GiB NVMe)<br/>0 CPU Routed Experts"| CPU
```

Four firmware & pipeline breakthroughs cut 1M cold prefill from `~4,600 s` projected (`1,567 s` M9) down to **`1,121.67 s` (`934.1 tok/s`) lossless** and **`953.70 s` (`1,099.3 tok/s`) M11 fast** — without repacking the `123 GiB` NVMe cache (`8 MiB/ch` `pf_scratch` invariant):

1. **`M9a/M10c` `BH_CMD_INDEX_TOPK` (`73.1 TFLOP/s` = `26.3×` Zen 5)**: Packs `E2M1 × pow2` keys bit-exactly into hardware `BFP8_K` (`136 B/key` = `4.25 MiB/ch` @ 1M), stripes 16-key strips across 480 tiles, fuses `@sfpu()` ReLU + weighted sum, and runs a 2-pass 6-bit radix Top-512 with per-strip max pruning (`90–99%` strip skip, `17,936/17,936` bit-exact set recall).
2. **`M10a/M12a` `BH_CMD_PREFILL_MOE` (`59,983 tok/s/L`)**: Each of 120 tiles owns `<= 48` output dims (`96–192 B/tok`), enabling **100% L1-resident `Y_L1`** (eliminating GDDR6 zero-fill, RMW scatter-accumulate, and read-back), weight caching (`WCACHE`), and unthrottled 120-tile `DIRECT_DMA` (`burst_t=144`).
3. **`M10b/M12b` Zero-PCIe On-Chip `wq_b → SPARSE_ATTN → wo_chain` (`13.56 ms/L`, `3.05×`, `cos=1.0000000`)**:
   - Maps `H = 64` heads as `16` heads/chip (`HD = 512`) matching `wq_b` and `wo_chain` 1:1.
   - Uses a zero-`0x80` baked-`s0` `13×128` TCM `FP4 → BFP8_KV` LUT, fuses on-chip Q RoPE (`rd=64`, `+0.016 ms`), O invRoPE + E4M3 block-32, and hardware SFPU `O_ACC` (`2.90 → 0.51 ms`, `5.7×`).
   - Reuses `o_dram_off == q_dram_off` in-place (`2.43 MiB/ch` @ `T=1024`), eliminating **`2.75 TB` of redundant PCIe `Q`/`O` transfers** across 1M tokens.
4. **`L2_PIPE` Overlap + `C=32,768` + Core Pinning**: Doubles chunk size (`16K → 32K`) to halve fill/drain bubble ratio (`4/12 → 4/20`) and pins OpenMP workers (`0–7`) strictly disjoint from `BhPipeWorker` (`11`), `Tp4AsyncReducer` (`12`), and `Tp4WorkerPool` (`13–15`), reaching **`98.2%` Blackhole utilization**.

---

## 6. Systems Engineering: Prefix Cache, Preemptive SmartQueue, 0-VRAM Vision & DiT

### 6.1 Hierarchical Prefix KV Cache (GDDR6 → Host DDR5 → NVMe)

With prefix reuse length $T_{\text{hit}}$ and uncached delta $\Delta T = T_{\text{prompt}} - T_{\text{hit}}$, effective TTFT becomes:

$$\text{TTFT}_{\text{warm}} = T_{\text{encode}}(T_{\text{prompt}}) + T_{\text{restore}}(T_{\text{hit}}) + T_{\text{prefill}}(\Delta T)$$

- **`FastSlotBuf` (`mmap` + THP + 8-Thread AVX-512 Non-Temporal Stores)**: Sustains `22.1 GB/s` DDR5 throughput — saving a full `0.98 GB` 1M DeepSeek KV slot in **`69.3 ms`** and restoring it in **`44.3 ms`** (versus `1,121.67 s` cold!).
- **Incremental `PromptEncoder` (`85×–186×`)**: Eliminates full-string re-tokenization and 1,288-branch regex recompilation on 1M prompts (`681–3,901 ms → 4.4–21.0 ms`).
- **Verified 1M Warm TTFT**:
  - **DeepSeek-V4.1-Flash (748.5B)**: **`129.2 ms`** active KV (`ΔT=4`) / **`598.6 ms`** after full `0.98 GB` RAM slot restore (`ΔT=31`).
  - **Qwen4-35B-A3B (`tt-lab`)**: **`1.83 s`–`3.39 s`** (Host RAM `TT_PF_OP_DMA_OUT` + `EXPORT_QSA`) / **`6.35 s`** (post-reboot NVMe restore).

### 6.2 Cache-Aware Preemptive `SmartScheduler` & Zero-Waste `kv_only=1` Slicing

Standard FIFO serving suffers severe head-of-line blocking when a 256K–1M cold prompt occupies the accelerator for minutes. `smart_queue.py` + `ds4_main.cpp` solve this without accuracy loss:

1. **Mathematically Exact Doubling-Chunk LCP**: Computes exact longest common prefix $T_{\text{hit}}$ against all 64 slots via contiguous doubling chunks (`step: 64 → 256 → 1024 → 4096 → 16384`) followed by binary search inside the first mismatching chunk — **$O(\log L)$ mismatch isolation with 0 false positives** at any offset `[0..1,048,576)`.
2. **4-Lane Priority + Per-User DRR & Aging**:
   - **P0 Express** ($\Delta T \le 64$, active-slot affinity) $\succ$ **P1 Interactive** ($64 < \Delta T \le 8,192$, per-user Deficit Round Robin + `20 s` aging to P0) $\succ$ **P2 Sliced Bulk Cold** ($\Delta T > 8,192$, `60 s` guaranteed-slice anti-starvation) $\succ$ **P3 Idle Prewarm** (yields immediately).
3. **Zero-Waste `kv_only=1` YOCO Slicing**: Intermediate slices of P2 bulk prompts execute `GEN 0 kv_only=1 after=<N>`, skipping **100% of YOCO `L21..L39` + drafter seeding** (`0.0%` wasted compute, bit-exact `max_diff = 0.00e+00` vs monolithic prefill). Between every `8K`/`16K` slice, the engine yields to P0/P1 waiters via `FastSlotBuf`.
4. **Congestion-Triggered Adaptive M11 Prefill**: Solo users stay 100% lossless (`exact`); only when P0/P1 waiters contend does RAII `ScopedPrefillOverride` engage `--prefill-mode fast` (`e=4, topk=256` for `T >= 256` cold slices only, decode strictly immutable at `e=6, topk=512`).
5. **Verified Silicon Impact (S3 Stress Test)**: 5 concurrent interactive users preempted a `256K` bulk prompt (`379.67 s`) and completed in **`17.10–19.37 s` (`19.3×–21.8×` faster)** with 100% needle pass across all 6 streams.

### 6.3 0-VRAM CPU Vision Sidecar Architecture

Rather than sacrificing scarce GDDR6 to ViT weights and transient image activations, Muse-Glimmer (`:8019`), DeepSeek (`mmproj-Q8_0`), and Qwen4 (`SC117-BF16-F3`) run the vision encoder on the **host Zen 5 AVX-512 CPU**, streaming pre-normalized BF16 patch embeddings directly into the 4-die text engine:
- **GDDR6 Overhead**: **`0 B`** across all 4 dies.
- **Verified Latency**: `1.27 s` (Muse-Glimmer), `1.70–1.80 s` (DeepSeek-V4.1-Flash), 4/4–5/5 OCR + shape + multi-image PASS.

### 6.4 Video + Audio Diffusion Transformer (DiT) Precision & Memory Optimization (`MiniMax-H3`)

On `1344×768` 4-step Video+Audio DiT (`tt-dit` Arm I over `1×4` `TP=4` mesh):
- **Selective Mixed-Precision Compute**: Demoting high-FLOP DiT linear projections to **`LoFi`** while preserving Flash SDPA in **`HiFi2`** cuts warm E2E latency by **`37%`** (`76.9s → 48.89s`, `1.58×`) and cold E2E by **`53.6%`** (`105.49s → 48.98s`, `2.15×`) while maintaining/improving visual fidelity (**`PSNR 34.23 dB` / `PCC 0.9975`** vs `34.0 dB / 0.9955` baseline).
- **`11×10` Matmul Grid Sweep + 4-Model Co-Residency + Smart VAE Eviction**: Compresses on-disk/DRAM cache footprint from `115 GB → 75.7 GB` (`-39.3 GB`, `+4.14 GB` zero-OOM headroom), supporting chained `fl2va` (`370f`) and `ref2va` up to `739f` (`30.8 s` video).

---

## 7. Bare-Metal Silicon Safety & Verification Invariants

Every firmware build (`bh-muse-1k`, `bh-gsq-tp4`, `tt-lab`) and production deployment on QB2 enforces seven non-negotiable hardware invariants:

| Invariant / Gate | Exact Threshold / Mechanism | Failure Mode Prevented |
|---|---|---|
| **`FORBIDDEN_FP_INSN_CHECK`** | `0` scalar RV32F instructions in firmware ELF | Unhandled FPU traps on bare-metal RV32IM Tensix cores |
| **`ARC_SCRATCH_ZERO_CHECK`** | Preserve `[0x10, 0x20)` ARC throttle registers + `CSR 0x7c0` | Silent thermal-throttle corruption or ARC firmware lockup |
| **Stack Guardrails (`check_stack.py`)** | `BRISC < 7,168 B`, `TRISC < 1,024 B`, `0/480` stack canaries | Silent L1 scratch corruption under deep call stacks |
| **NoC & DRAM Burst Laws** | `noc_reads_landed` barrier on every read; `>= 4 KiB` bursts (SYS-1419) | Race conditions & Blackhole GDDR6 sub-4K bandwidth collapse |
| **Thermal & Power Fail-Stop** | `--max-temp 85`, sustained `46–51°C`, `<= 1,325 MHz` AICLK | P300c power-droop hang (observed at uncapped `1,350 MHz`) |
| **Runtime Switch Reset** | `tt-smi -r 0,1,2,3 && sleep 2` between bare-metal & `tt-metal` | Stale ERISC/Tensix state hangs across heterogeneous runtimes |
| **Lossless Parity & Silicon Receipts** | `0` ETH retrains, `64/64` greedy bit-exact check, JSON receipts | Undetected accuracy regressions or unverified benchmark claims |
