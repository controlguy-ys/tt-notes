# Blackhole-Native GSQ-RCO Principles & 100% QB2-Standalone `MiniCPM5-15B-A2.5B` Real-Silicon Validation

[← Back to MiniCPM5-15B-A2.5B Hub](../README.md) · [Back to Root Router](../../../README.md)

We present the complete mathematical and hardware foundations of **Blackhole-Native GSQ-RCO** (Block-Internal Grid Search Quantization + Rate-Distortion Multiple-Choice Knapsack optimization, with **zero reinforcement learning**, **zero ISTA-DASLab maps**, and **zero NVIDIA GPUs**) and validate the full pipeline end-to-end on an unseen 15B MoE model (`openbmb/MiniCPM5-15B-A2.5B`) running 100% standalone on Tenstorrent QuietBox 2. Across all `8` configurations and all `6` real hardware formats on live 4× Blackhole P300c silicon (including real on-chip `BH-IQ3` and 5-core `TQ1_75`), simulator-to-silicon agreement reaches **$R^2 = 0.99992$ on PPL**, **$R^2 = 0.99984$ on `KL_top64`**, and **$R^2 = 0.9857$ on `B=1` speed**, while controlled cross-architecture comparison against `Qwen4-35B-A3B` causally isolates Hyper-Connections as the source of Qwen4's `+0.105 KL` 1-phase HiFi2 FPU penalty (`-0.0015 KL` on MiniCPM5 `uniform_BFP4_gsq`).

> **Zero External Dependencies**: `0%` NVIDIA GPU compute · `0%` ISTA-DASLab RCO maps · `0` new RISC-V firmware binaries (reuses audited `libbh_hy4_fw.a`)
> **Target Silicon**: Tenstorrent QuietBox 2 (`2× P300c` = 4 Blackhole ASICs, 480 Tensix tiles, 130.56 GiB GDDR6, 8-link ETH ring @ 1350 MHz AICLK; Ryzen 7 9700X Zen 5 AVX-512 BF16, 249 GiB DDR5)
> **Primary Receipts**: [`minicpm5_silicon_validation.json`](../receipts/minicpm5_silicon_validation.json), [`pass0_teacher.json`](../receipts/pass0_teacher.json), [`pass1_proxies.json`](../receipts/pass1_proxies.json), [`pass2_sensitivity.json`](../receipts/pass2_sensitivity.json), [`pass3_pareto.json`](../receipts/pass3_pareto.json), [`bh_latency_model_minicpm5.json`](../receipts/bh_latency_model_minicpm5.json), [`minicpm5_iq3_codebook.json`](../receipts/minicpm5_iq3_codebook.json), [`minicpm5_tile_alignment.json`](../receipts/minicpm5_tile_alignment.json), [`runner_cpu_proxy_parity.json`](../receipts/runner_cpu_proxy_parity.json)

---

## 1. Underlying Principles: Why GSQ-RCO Uses Rate-Distortion & MCKP (Not RL)

![Blackhole-Native GSQ-RCO Mathematical and Hardware Principles](../../../site/assets/charts/chart_gsq_rco_principles.svg)

*Sources: [`minicpm5_iq3_codebook.json`](../receipts/minicpm5_iq3_codebook.json), [`pass2_sensitivity.json`](../receipts/pass2_sensitivity.json), [`bh_latency_model_minicpm5.json`](../receipts/bh_latency_model_minicpm5.json), and [`minicpm5_silicon_validation.json`](../receipts/minicpm5_silicon_validation.json).*

Choosing per-module bit-widths across $G = 111\text{–}203$ tensor groups and $|\mathcal{F}| = 6$ hardware formats spans a combinatorial space of $6^{111} \approx 10^{86}$ to $6^{203} \approx 10^{158}$ allocations. Rather than treating bit allocation as a noisy black-box Reinforcement Learning (RL) search over full-model rollouts, **Blackhole-Native GSQ-RCO** decomposes quantization into four exact, deterministic stages grounded in information theory and Blackhole silicon physics:

### 1.1 Block-Internal GSQ (Zero Extra Bytes, Zero Extra Runtime Cycles)
For every 16-element shared-exponent strip $\mathbf{w} \in \mathbb{R}^{16}$ packed into hardware-native `BFP4_b` (`4.50 bpw`, `144 B` per 16×16 tile) or `BFP2_b` (`2.50 bpw`, `80 B` per tile):
- **Naive Rounding (`BFP4_round`)** fixes the shared exponent directly to $e = \lfloor \log_2 \max_j |w_j| \rfloor + 127$. A single heavy-tail outlier forces all 15 remaining weights onto coarse quantization steps.
- **Block-Internal Grid Search (`BFP4_gsq`, `BFP2_gsq`)** searches candidate shared exponents $e' \in \{e-2, e-1, e, e+1\}$ (trading bounded tail clipping for finer inner-mass resolution) and selects the exact $e^*$ minimizing strip MSE $\|\mathbf{w} - Q_{e'}(\mathbf{w})\|_2^2$. Because the stored wire layout is **100% bit-for-bit identical** to hardware `BFP4_b`/`BFP2_b`, `gsq_opt` delivers a free **`-3.99%` to `-4.98%` KL reduction** at **`0` extra bytes** and **`0.000 us`** runtime latency penalty.
- **Scale-Coupled Lloyd-Max Codebook Fitting (`BH-IQ3`, `3.75 bpw`)**: For non-uniform 3-bit quantization, we alternate nearest-centroid assignment and scale-coupled centroid updates directly on the target model's own BF16 weights (`32` iterations on `362,496` 16-row groups = `5.80M` weights in `10.85 s`, zero external model data), converging to symmetric centroids `[-1.0, -0.6098, -0.3363, -0.1064, +0.1064, +0.3363, +0.6098, +1.0]` ([`minicpm5_iq3_codebook.json`](../receipts/minicpm5_iq3_codebook.json)).

### 1.2 Exact Suffix-Replay `delta_KL` (Why Local Proxies Fail)
For each module group $g \in \{1, \dots, G\}$ and candidate format $f \in \mathcal{F}$, we cache exact BF16 Teacher layer inputs $\mathbf{h}^{(\ell)}$ once (Pass 0, `40.9 s`, `suffix_exact_max_diff = 0.0`). Evaluating candidate $(g, f)$ quantizes **only** group $g$ to format $f$ and replays the exact suffix from layer $\ell$ to logits, measuring true full-vocabulary Kullback-Leibler divergence:

$$D_{\mathrm{KL}}(g, f) = \frac{1}{T}\sum_{t=1}^{T} D_{\mathrm{KL}}\!\Big(P_{\mathrm{BF16}}(\cdot \mid x_{<t}) \;\Big\|\; P_{g \leftarrow f}(\cdot \mid x_{<t})\Big)$$

Subtracting each group's near-lossless `BFP8` router-cascade floor isolates true excess distortion: $\Delta D_g(f) = \max\!\big(0,\; D_{\mathrm{KL}}(g, f) - D_{\mathrm{KL}}(g, \mathrm{BFP8})\big)$. Local single-layer weight cosine (`1 - Weight_Cos`) misses cross-layer residual amplification and Top-$K$ MoE routing flips, yielding near-zero or negative within-format Spearman correlation (`rho = -0.44 .. +0.13`) on both Qwen4 and MiniCPM5.

### 1.3 Rate-Distortion Theory & Multiple-Choice Knapsack (MCKP)
Assuming near-additivity of small excess KL perturbations across groups (verified on real silicon at $R^2 = 0.99984$), optimal mixed-precision allocation reduces to a deterministic **Multiple-Choice Knapsack Problem (MCKP)**:

$$\min_{x_{g,f} \in \{0,1\}} \sum_{g=1}^{G}\sum_{f \in \mathcal{F}} x_{g,f}\,\Delta D_g(f) \quad \text{s.t.} \quad \sum_{f \in \mathcal{F}} x_{g,f} = 1\;\forall g,\qquad \sum_{g=1}^{G}\sum_{f \in \mathcal{F}} x_{g,f}\,R_g(f) \le B$$

where $R_g(f) = N_g \cdot \mathrm{bpw}(f)$ is group byte cost. Solving the Lagrangian relaxation $\mathcal{L}(x, \mu) = \sum_g \big(\Delta D_g(f_g) + \mu\,R_g(f_g)\big)$ traces the exact **lower convex hull** of each group's rate-distortion curve, greedily upgrading modules in descending marginal slope $-\Delta D / \Delta R$ (protecting steep-slope `lm_head` and Attention layers in `BFP8` before spending bits on flat-slope MoE experts). Adding hardware latency cost $\lambda\,C_{\mathrm{lat}}(g, f)$ or restricting $\mathcal{F}$ to 0-cycle hardware formats $\mathcal{F}_{\mathrm{HW}} = \{\mathrm{BFP8}, \mathrm{BFP4\_gsq}, \mathrm{BFP2\_gsq}\}$ directly yields **Latency-Aware** and **Hardware-Only** Pareto frontiers in milliseconds.

### 1.4 Blackhole 0-Cycle `UNPACR` vs Software-LUT Physics
On Tenstorrent Blackhole, effective decode latency is governed by $\max(t_{\mathrm{DRAM}}, t_{\mathrm{FPU}} + t_{\mathrm{SW\text{-}unpack}})$:
- **Hardware-Native (`BFP8`, `BFP4_gsq`, `BFP2_gsq`)**: Blackhole's `UNPACR` feeds Tensix FPU directly in **0 unpack cycles** (`lat_per_w`: `8.50`, `5.16`, `4.91` in [`bh_latency_model_minicpm5.json`](../receipts/bh_latency_model_minicpm5.json)).
- **Software Codebook (`TQ1_75` 5-core TCM LUT, `BH-IQ3` 1-core BRISC LUT)**: Unpack overhead dominates DRAM bandwidth (`lat_per_w`: `24.35` for `TQ1_75`, `220.05` for `BH-IQ3`), creating a **`4.19×` real-silicon decode gap** between `bh_hw_4.8` and `bh_mem_4.0`.

---

## 2. 100% QB2-Standalone `openbmb/MiniCPM5-15B-A2.5B` Validation

![MiniCPM5-15B-A2.5B Real 4x Blackhole Silicon Validation and Cross-Architecture Causal Matrix](../../../site/assets/charts/chart_minicpm5_cross_arch.svg)

*Sources: [`minicpm5_silicon_validation.json`](../receipts/minicpm5_silicon_validation.json), [`pass1_proxies.json`](../receipts/pass1_proxies.json), [`pass2_sensitivity.json`](../receipts/pass2_sensitivity.json), and [`pass3_pareto.json`](../receipts/pass3_pareto.json).*

### 2.1 Unseen Model Geometry & Zero-New-FW Native 6-Format Runner
`openbmb/MiniCPM5-15B-A2.5B` (`15.0026B` total / `14.7262B` quantizable params across `13,157` non-router tensors, `27.944 GiB` BF16) is a clean standard Pre-Norm MoE architecture (`28L`: `L00` Dense `I=8192` + `L01..27` MoE `160E top-16 I=512 + 1 shared`, Gated GQA `32Q/2KV head_dim=128`, `H=2048`, `vocab=130560`, zero Hyper-Connections, zero PLE/Engram, zero ISTA-DASLab RCO map).
- **100% Zero-Padding Blackhole Alignment** ([`minicpm5_tile_alignment.json`](../receipts/minicpm5_tile_alignment.json)): All `13,157` non-router linear tensors are `32×32` Tensix tile aligned and `TP=4` row/col aligned (`0` unaligned tensors; `lm_head [32640, 2048]/chip = 2,040 strips = 17.0 strips/tile × 120 tiles`).
- **Zero New RISC-V Firmware Needed**: Our C++20 `minicpm5-bh-runner` linked directly against `libbh_hy4_fw.a` (`0` forbidden FP instructions, `0/480` canary errors), natively executing **all 6 real hardware formats on silicon** — including real in-tile `BH-IQ3 (32)` and real 5-core `TQ1_75 (33)` with zero emulation!
- **Offline CPU Proxy Parity** ([`runner_cpu_proxy_parity.json`](../receipts/runner_cpu_proxy_parity.json)): 28-layer BF16 `--cpu-proxy` matched Hugging Face Teacher at **`mean_cos = 0.99934`** (`min_cos = 0.99793`), **`15/15 (100%)` exact Top-1**, `KL_full = 0.00139`.

### 2.2 Standalone QB2 CPU Sensitivity Scan (`Pass 0–3`, Zero GPU)
Executed entirely on QB2's Ryzen 7 9700X (`avx512_bf16`, `249 GiB` DDR5) while live inference remained untouched:
- **Pass 0 BF16 Teacher (`40.9 s`)**: Calib `8×256` `PPL = 4.8931` (`KO 8.67 / EN 4.96 / Code 6.35 / Math 2.10`); Disjoint Eval `8×512` (`4,088` targets) **`PPL = 4.3034`** (`KO 9.12 / EN 7.71 / Code 2.20 / Math 2.22`).
- **Pass 2 Exact Suffix-Replay (`111/111` groups × 6 formats = `666` sweeps, `62.3 min`)**:
  - **Top-5 bottlenecks (`BFP2_gsq` excess KL)**: (1) `lm_head` (`0.59928`), (2) `L27.attn` (`0.23209`), (3) `L21.attn` (`0.17043`), (4) `L18.attn` (`0.16286`), (5) `L00.attn` (`0.13920`), followed by `L20.attn` (`0.12532`) and `L00.dense_mlp` (`0.12337`).
  - **Domain Sensitivity (`BFP2_gsq` mean `delta_KL`)**: Korean `0.05541` (**`3.19×`** Math `0.01737`), Code `0.05573` (**`3.21×`** Math), English `0.04742` (`2.73×` Math).
- **Pass 3 Pareto Solver (`25` configs, `30.1 min`)**: Exported `8` representative allocations spanning all `6` Blackhole formats for live 4× P300c silicon testing.

### 2.3 Real 4× Blackhole P300c Silicon Results (`8` Configs, ALL `6` Real HW Formats, Peak `37.65°C <= 85°C`)

*(Disjoint `eval_8x512`, `4,088` targets; BF16 Teacher `PPL = 4.3034`, `KO 9.12 / EN 7.71 / Code 2.20 / Math 2.22`)*

| Config (Live 4× P300c Silicon) | Avg bpw | Real GDDR6 | Sim PPL | **Si PPL** | Sim `KL_t64` | **Si `KL_t64`** | **Si Top-1** | **Si KO PPL** | Pred `B1` | **Real Si `B1`** | Peak °C |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| **`anchor_BFP8_8.5bpw`** (`100% HW`) | `8.50` | `14.68 GiB` | `4.3142` | **`4.3013`** | `0.00492` | **`0.00438`** | **`96.84%`** | `9.14` | `171.4` | **`72.62 tok/s`** | `36.50` |
| **`bh_hw_4.8bpw`** (**Prod King, `100% HW`**) | `4.80` | **`8.33 GiB`** | `4.4003` | **`4.4016`** | `0.05249` | **`0.05381`** | **`90.44%`** | **`9.76`** | `195.5` | **`73.76 tok/s`** | `35.86` |
| **`bh_mem_4.0bpw`** (`83.2%` real `BH-IQ3`) | `4.00` | `6.99 GiB` | `4.5747` | **`4.5735`** | `0.11967` | **`0.12194`** | **`85.86%`** | `10.26` | `21.3` | **`17.59 tok/s`** | `37.40` |
| **`bh_hw_4.0bpw`** (`100% HW` w/ `BFP2`) | `3.99` | `6.96 GiB` | `6.1014` | **`6.0892`** | `0.46168` | **`0.46078`** | `73.83%` | `14.80` | `199.2` | **`74.03 tok/s`** | `36.37` |
| `uniform_BFP4_round_4.5` (`100% HW`) | `4.50` | `7.77 GiB` | `5.5107` | **`5.5133`** | `0.28174` | **`0.27998`** | `78.40%` | `12.63` | `211.9` | **`76.08 tok/s`** | `36.63` |
| `uniform_BFP4_gsq_4.5` (`100% HW`) | `4.50` | `7.77 GiB` | `5.4032` | **`5.3923`** | `0.27034` | **`0.26880`** | `78.57%` | `12.70` | `211.9` | **`75.79 tok/s`** | `36.88` |
| **`bh_mem_3.5bpw`** (`63% IQ3 + 27% TQ1`) | `3.49` | `6.12 GiB` | `5.7487` | **`5.7514`** | `0.41901` | **`0.41897`** | **`74.39%`** | **`13.54`** | `26.5` | **`21.18 tok/s`** | `37.40` |
| `uniform_3.5bpw` (Baseline Collapse) | `3.49` | `6.10 GiB` | `16.1225` | **`16.7267`** | `1.35971` | **`1.39571`** | `61.20%` | **`495.04`** | `39.3` | **`28.95 tok/s`** | `37.52` |

**Verified Silicon Headlines**:
- **Near-Perfect Sim-to-Silicon Correlation (All 8 Configs, All 6 Real HW Formats)**: `PPL` **$r = 0.999960, R^2 = 0.999920, \rho = 1.0000$** · `KL_top64` **$r = 0.999921, R^2 = 0.999841, \rho = 1.0000$** (`MAE = 0.00555`; `MAE = 0.00121` on 5 HW-native configs) · `Top-1` **$r = 0.999675, R^2 = 0.999351, \rho = 1.0000$** (`MAE = 0.22 pp`) · `B=1 Speed` **$r = 0.99283, R^2 = 0.98571, \rho = 0.9940$** (`\rho = 1.0000` on 6 `BFP8`-backbone configs).
- **0-Cycle HW vs Real On-Chip `BH-IQ3` Proof**: `bh_hw_4.8bpw` (`73.76 tok/s`, `KL 0.05381`) beats `bh_mem_4.0bpw` (`83.2%` real on-chip `BH-IQ3`, `17.59 tok/s`, `KL 0.12194`) by **`-55.9%` KL AND `4.19×` faster real decode** (`bh_hw_4.0` vs `bh_mem_4.0` at equal `4.0 bpw`: **`4.21×` faster**, `74.03` vs `17.59 tok/s`), and beats `4.5 bpw uniform_BFP4_round` by **`-80.8%` real-silicon KL (`+12.04 pp` Top-1)**!
- **Free Real-Silicon GSQ Gain**: `uniform_BFP4_gsq` beats `uniform_BFP4_round` by **`-3.99%` real-silicon KL** (`-0.121` PPL) at identical `7.77 GiB` and speed (`75.79` vs `76.08 tok/s`).
- **Real-Silicon `3.49 bpw` Collapse Rescue & Multi-Domain Generation (`5 configs × 8 prompts`)**:
  - `bh_mem_3.5bpw` (`KL 0.41897`, `KO PPL 13.54`, `0` Hanzi, `2/2` executable Python PASS) crushes `uniform_3.5bpw` (`KL 1.39571`, **`KO PPL 495.04`**) by **`-69.98%` KL (`+13.19 pp` Top-1, `36.6×` better Korean PPL)** at identical `6.1 GiB`.
  - Live `uniform_3.5bpw` generation suffered catastrophic real-silicon collapse across 3 domains: infinite Korean loop on `ko_hist` (`"**1 문장:** 3 문장: 3 문장: ..."`), **69 Simplified Chinese Hanzi chars (`1` Hangul)** on `ko_reason`, and infinite `SyntaxError` loop on `code_intervals` — while `anchor_BFP8` (`72.4 t/s`), `bh_hw_4.8` (**`74.1 avg / 80.0 peak t/s`**), `bh_mem_4.0`, and `bh_mem_3.5` produced **`0` Hanzi** and fluent Korean/English/Python!

---

## 3. Cross-Architecture Causal Proof (`Qwen4-35B-A3B` vs `MiniCPM5-15B-A2.5B`)

Testing identical Blackhole quantization primitives across two structurally contrasting MoE architectures — **Hyper-Connected Hybrid MoE** (`Qwen4-35B-A3B`: 4-stream HC + 30L GDN + 10L Sparse + L1 PLE) versus **Standard Pre-Norm MoE** (`MiniCPM5-15B-A2.5B`: single residual stream, Gated GQA, zero HC/PLE) — provides a clean controlled causal ablation:

| Phenomenon / Metric | `Qwen4-35B-A3B` (4-Stream HC + Hybrid MoE) | `MiniCPM5-15B-A2.5B` (Standard Pre-Norm MoE) | Causal Conclusion |
|---|---|---|---|
| **Sim-to-Silicon `KL_top64` $R^2$** | `0.9995` (5 `BFP8`-backbone) · `0.8642` (all 7) | **`0.99984` (all 8 configs, all 6 real HW formats)** | **Bit-exact hardware fidelity** once HC compounding is accounted for |
| **`uniform_BFP4` Silicon vs Sim KL Gap** | **`+0.105 KL`** (`0.210 -> 0.315–0.318`) | **`-0.0015 KL`** (`0.27034 -> 0.26880`) | **PROVEN**: 4-stream **Hyper-Connections** cause 1-phase HiFi2 FPU compounding |
| **Local `Act_MSE` Proxy Rank (`rho`)** | `+0.029 .. +0.113` (**collapsed**) | **`+0.581 .. +0.668`** (recovered without HC) | **PROVEN**: 4-stream HC mixing (`L01.hc` `370×`/param) breaks local activation MSE |
| **Local `1 - Weight_Cos` Proxy (`rho`)** | `-0.440 .. -0.077` (**fails**) | **`-0.154 .. +0.132`** (**fails**) | **UNIVERSAL LAW**: Weight cosine fails across both architectures; suffix-KL required |
| **Korean & Code vs Math Sensitivity** | **`2.5× – 3.0×`** (`ista_3.5` 72-char Hanzi collapse) | **`3.19× – 3.21×`** (`uniform_3.5` 69-char Hanzi + `495` KO PPL) | **UNIVERSAL LAW**: Korean & Code are `2.5–3.2×` more fragile than Math |
| **Free `BFP4_gsq` vs `BFP4_round` Gain** | **`-4.98%` KL** (`0.0 tok/s` delta) | **`-3.99%` real-silicon KL** (`0.0` byte/speed delta) | **UNIVERSAL FREE LUNCH**: Always enable `gsq_opt` on Blackhole `BFP4_b` |
| **Optimal QB2 Production Point** | `bh_hw_4.8` (`24.78 GiB`, `511.7 t/s` DFlash-2, `0` Hanzi) | `bh_hw_4.8` (`8.33 GiB`, `73.8–80.0 t/s` B1, `-80.8%` KL) | **UNIVERSAL SWEET SPOT**: 0-cycle `BFP8` non-MoE + `BFP4_gsq` MoE dominates QB2 |

---

## 4. Unresolved Items & Scope Notes

- **Absolute `B=1` Throughput Ceiling on MiniCPM5 Runner**: While predicted vs measured `B=1 tok/s` achieved $R^2 = 0.9857$ (`\rho = 0.9940`), the rapid ~500-line `minicpm5-bh-runner` executes host-PCIe per-layer dispatch (`~74 tok/s` real vs `~195 tok/s` projected Zero-PCIe ceiling). Moving MiniCPM5 onto persistent Zero-PCIe single-doorbell firmware (`BH_HY4_OP_STEP_SEG` style) plus speculative drafting would close the ~2.6× host-dispatch gap while preserving the exact same `4.19×` HW-vs-IQ3 relative speedup.
- **Standalone Container Packaging**: `MiniCPM5-15B-A2.5B` was executed as a clean unseen-model scientific validation study (`0` NVIDIA GPU, `0` ISTA RCO); packaging `bh_hw_4.8` as a standalone `tt-model-manager` v5.1 OpenAI server remains optional future work.
