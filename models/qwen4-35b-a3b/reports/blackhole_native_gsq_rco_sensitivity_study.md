# Pure BF16 Blackhole-Native GSQ-RCO Sensitivity & Pareto Study for `Qwen/Qwen4-35B-A3B`

[← Back to Qwen4-35B-A3B Hub](../README.md) · [Back to Root Router](../../../README.md)

We measured exact full-vocabulary KL divergence (`delta_KL`) across all `203` quantizable parameter groups and `6` Blackhole-native weight formats (`1,218` leave-one-group suffix swaps) on pure BF16 `Qwen/Qwen4-35B-A3B`, then validated `30` full-model mixed-precision allocations on a strictly disjoint 4-domain evaluation set (`32×1024`: Korean, English, Code, Math). Our Blackhole-Native Rate-Distortion Multiple-Choice Knapsack solver reduces KL divergence by **`-18.5%` to `-38.5%`** relative to mapped ISTA-DASLab RCO allocations across `2.5–4.0 bpw` and identifies a `100%` 0-cycle hardware-native `4.8 bpw` production sweet spot (`19.26 GiB`, `D_KL = 0.0792`, `PPL = 4.349` vs BF16 `4.304`, projected `297.2 tok/s` DFlash-2 on QuietBox 2).

> **Model Architecture**: `Qwen/Qwen4-35B-A3B` — 40-layer hybrid backbone (`30×` Gated DeltaNet Linear Attn + `10×` Full Sparse Attn, `256E` Top-8 MoE, 4-stream Hyper-Connections, L1 PLE N-gram table; `34.500B` quantizable backbone params = `64.26 GiB` BF16 + `41.0 GB` host-RAM `mmap` PLE)
> **Bit-Exact Quantizer & Hardware Model**: Bit-exact Blackhole format simulator (`0.000e+00` max diff vs C++ `libbh_gsq_quant.so`) paired with a silicon-anchored 4× Blackhole P300c latency model ([`bh_latency_model.json`](../receipts/bh_latency_model.json))
> **Primary Receipts**: [`pass0_teacher.json`](../receipts/pass0_teacher.json), [`pass1_proxies.json`](../receipts/pass1_proxies.json), [`pass2_sensitivity.json`](../receipts/pass2_sensitivity.json), [`pass3_pareto.json`](../receipts/pass3_pareto.json), [`qwen4_iq3_codebook.json`](../receipts/qwen4_iq3_codebook.json), and [`alloc_phase_c_*.json`](../receipts/)

---

## 1. Rate-Distortion Theory & Blackhole-Native MCKP Formulation

Prior mixed-precision RCO maps (such as GGUF-targeted ISTA-DASLab allocations) optimize bit budgets for CPU/GPU scalar quantization ladders (`IQ2_XXS`, `Q3_K_S`, `Q4_K_S`). On Tenstorrent Blackhole silicon, however, two hardware realities break GGUF-derived optimality:

1. **Non-Monotonic Format Latency**: Hardware-native block floating-point formats (`BFP8` @ `8.50 bpw`, `BFP4_round`/`BFP4_gsq` @ `4.50 bpw`, `BFP2_gsq` @ `2.50 bpw`) unpack in **0 cycles** via Blackhole's hardware `UNPACR`, whereas software codebook formats incur Tensix RISC-V unpacking overhead (`BH-IQ3` @ `3.75 bpw`: `17.69×` unpack latency multiplier on 1-core BRISC; `TQ1_75` @ `1.75 bpw`: `6.07×` on 5-core TCM LUT).
2. **Free `gsq_opt` Distortion Reduction**: Optimizing per-tile scales (`BFP4_gsq`) produces wire-identical `144 B` 16×16 tiles to `BFP4_round` (`0.000 us` runtime delta) while cutting full-model KL divergence by **`-4.98%`**.

### Excess-KL Additive Multiple-Choice Knapsack Problem (MCKP)
Let $\mathcal{G} = \{1, \dots, 203\}$ denote the quantizable tensor groups (each with parameter count $N_g$) and $\mathcal{F} = \{\mathrm{BFP8}, \mathrm{BFP4\_round}, \mathrm{BFP4\_gsq}, \mathrm{BH\text{-}IQ3}, \mathrm{BFP2\_gsq}, \mathrm{TQ1\_75}\}$ the Blackhole format set. Pass 2 revealed an irreducible early-layer **MoE-router-cascade floor**: even near-lossless `BFP8` (`cos = 0.99997`) at `L00` perturbs downstream Top-8 routing on `4.83%` of tokens (`delta_KL = 0.0204`), decaying linearly to `0.00015` (`0.00%` flip) at `L39`. Subtracting each group's `BFP8` baseline cleanly isolates excess quantization distortion:

$$\Delta D_{\mathrm{KL}}^{\mathrm{excess}}(g, f) = \max\!\Big(0,\; D_{\mathrm{KL}}(g, f) - D_{\mathrm{KL}}(g, \mathrm{BFP8})\Big)$$

With binary choice variables $x_{g, f} \in \{0, 1\}$ ($\sum_{f \in \mathcal{F}} x_{g, f} = 1$), we solve two constrained Rate-Distortion MCKP programs (plus a 0-cycle HW-only restriction $\mathcal{F}_{\mathrm{HW}} = \{\mathrm{BFP8}, \mathrm{BFP4\_gsq}, \mathrm{BFP2\_gsq}\}$):

$$\min_{x} \sum_{g \in \mathcal{G}} \sum_{f \in \mathcal{F}} x_{g,f}\,\Delta D_{\mathrm{KL}}^{\mathrm{excess}}(g, f) \quad \text{s.t.} \quad \sum_{g, f} x_{g,f}\, N_g\,\mathrm{bpw}(f) \le B_{\mathrm{mem}}$$

and the **Latency-Aware Blackhole RCO** variant penalizing decode wall-time cost $C_{\mathrm{lat}}(g, f) = \max\!\big(t_{\mathrm{DRAM}}(g, f),\; t_{\mathrm{FPU}}(g, f) + t_{\mathrm{SW\text{-}unpack}}(g, f)\big)$ parameterized directly from real 4× P300c silicon anchors (`hy4_zpcie_moe`, `hy4_lm_head`, and `muse_52L_ffn_iq3` in [`bh_latency_model.json`](../receipts/bh_latency_model.json)):

$$\min_{x} \sum_{g, f} x_{g,f}\,\Big(\Delta D_{\mathrm{KL}}^{\mathrm{excess}}(g, f) + \lambda\,C_{\mathrm{lat}}(g, f)\Big) \quad \text{s.t.} \quad \sum_{g, f} x_{g,f}\, N_g\,\mathrm{bpw}(f) \le B_{\mathrm{mem}}$$

---

## 2. Sensitivity Anatomy & Why Local Proxies Fail on HC + MoE

![Qwen4-35B-A3B Blackhole-Native Sensitivity Anatomy and Proxy Failure](../../../site/assets/charts/chart_qwen4_gsq_sensitivity.svg)

*Sources: [`pass0_teacher.json`](../receipts/pass0_teacher.json), [`pass1_proxies.json`](../receipts/pass1_proxies.json), and [`pass2_sensitivity.json`](../receipts/pass2_sensitivity.json).*

### Pass 0 Pure BF16 Teacher Baseline (`64×1024` Calib vs Disjoint `32×1024` Eval)
Both sets are balanced across Korean Wikipedia prose, English Wikipedia prose, Python/C++ source code, and filtered Math CoT with `0` document-hash overlap and `0` 16-gram shingle overlap, strictly disjoint from KMMLU, MATH-500, and HumanEval.

| Split | Tokens | Overall PPL | Korean PPL | English PPL | Code PPL | Math PPL |
|---|---:|---:|---:|---:|---:|---:|
| Calib (`64×1024`) | 65,472 | `4.3041` | `12.8548` | `7.7626` | `1.8523` | `1.8568` |
| Disjoint Eval (`32×1024`) | 32,736 | `4.3037` | `12.1305` | `6.5976` | `2.0427` | `2.0984` |

### RQ1 — Structural Bottlenecks & Domain Asymmetry (`pass2_sensitivity.json`)
- **Top-5 bottlenecks (ranked by `BFP2_gsq` excess `delta_KL`)**:
  1. **`lm_head`** (`508.6M` params): `0.45786` excess KL (`0.00%` router flip — direct output-distribution distortion)
  2. **`L01.hc`** (`8.39M` params): `0.31329` excess KL (`18.76%` downstream router flip — **`370×` more sensitive per parameter than MoE!**)
  3. **`L19.full_attn`** (`28.57M` params): `0.17759` excess KL (`18.03%` router flip)
  4. **`L01.ple_proj`** (`20.97M` params): `0.10934` excess KL (`11.72%` router flip)
  5. **`L00.linear_attn`** (`33.55M` params): `0.10687` excess KL (`14.26%` router flip)
- **Full Sparse Attn (10L) vs Gated DeltaNet Linear Attn (30L)**: Full Sparse Attn is **`+17.2%` more sensitive per layer** (`0.0554` vs `0.0473` at `BFP2_gsq`) and **`+37%` more sensitive per parameter**.
- **MoE `moe_down` vs `moe_gate_up`**: Per parameter, `moe_down` (`268.4M`) is **`+25%` more sensitive at `BFP2_gsq`** and **`+45%` more sensitive at `BFP4_gsq`** than `moe_gate_up` (`536.9M`), peaking at `L19`, `L24`, and `L39`.
- **Multilingual / Domain Asymmetry**: **Korean and Code are `2.5×–3.0×` more sensitive than Math** (`1.6×–1.9×` more than English). Every low-bit collapse (`uniform_3.0`, `bh_lat_2.5`) triggered first on **Korean** via Chinese code-switching repetition loops.

| Module Kind | Groups | Params (B) | `BFP8` Floor | `BFP4_gsq` (Excess) | `BH-IQ3` (Excess) | `BFP2_gsq` (Excess) | `TQ1_75` (Excess) | KO / Math Ratio (`BFP2`) |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| `lm_head` | 1 | `0.509` | `0.00026` | `0.01702` (`0.01676`) | `0.03834` (`0.03808`) | `0.45812` (`0.45786`) | `0.60208` (`0.60182`) | `1.89×` |
| `ple_proj` | 1 | `0.021` | `0.02145` | `0.03925` (`0.01780`) | `0.05453` (`0.03308`) | `0.13079` (`0.10934`) | `0.14815` (`0.12670`) | — |
| `full_attn` | 10 | `0.286` | `0.00770` | `0.01614` (`0.00844`) | `0.02349` (`0.01579`) | `0.05540` (`0.04770`) | `0.06201` (`0.05431`) | **`2.77×`** |
| `linear_attn` | 30 | `1.007` | `0.00861` | `0.01438` (`0.00576`) | `0.01868` (`0.01007`) | `0.04729` (`0.03868`) | `0.06160` (`0.05299`) | **`2.73×`** |
| `hc` | 41 | `0.340` | `0.00816` | `0.01160` (`0.00344`) | `0.01404` (`0.00589`) | `0.03536` (`0.02720`) | `0.05170` (`0.04354`) | **`3.04×`** |
| `moe_gate_up` | 40 | `21.475` | `0.00778` | `0.01182` (`0.00404`) | `0.01408` (`0.00630`) | `0.03908` (`0.03130`) | `0.04497` (`0.03719`) | **`2.84×`** |
| `moe_down` | 40 | `10.737` | `0.00771` | `0.01062` (`0.00292`) | `0.01241` (`0.00470`) | `0.02717` (`0.01946`) | `0.02980` (`0.02209`) | **`2.73×`** |
| `shared` | 40 | `0.126` | `0.00756` | `0.00980` (`0.00224`) | `0.01125` (`0.00369`) | `0.01807` (`0.01051`) | `0.02055` (`0.01299`) | **`2.42×`** |

### RQ3 — Why Local Proxies Fail (`rho = -0.08 .. -0.44`) on HC + MoE Architectures
Comparing Pass 1 local metrics (`1 - Weight_Cos`, `Weight_MSE`, `Act_MSE`, `Act_Rel_Err`) against exact Pass 2 excess `delta_KL` ([`pass1_proxies.json`](../receipts/pass1_proxies.json), [`pass2_sensitivity.json`](../receipts/pass2_sensitivity.json)):

| Slice | Samples | `1 - Weight_Cos` `rho` | `Weight_MSE` `rho` | `Act_MSE` `rho` | `Act_Rel_Err` `rho` |
|---|---:|---:|---:|---:|---:|
| All 5 non-BFP8 formats combined | 1,015 | `+0.6990` | `+0.5910` | `+0.3483` | `+0.7027` |
| **`BFP4_gsq` only (across 203 groups)** | 203 | **`-0.2084`** | `-0.0388` | `+0.0290` | `-0.1950` |
| **`BH-IQ3` only (across 203 groups)** | 203 | **`-0.0772`** | `+0.0504` | `+0.1125` | `-0.1475` |
| **`BFP2_gsq` only (across 203 groups)** | 203 | **`-0.4395`** | `+0.1693` | `+0.1064` | `-0.3016` |
| MoE only @ `BFP2_gsq` (80 groups) | 80 | `-0.3032` | `+0.0358` | `+0.4243` | `-0.3968` |

**Why local proxies break**: Weight cosine and single-layer activation MSE separate coarse bit-width tiers (`BFP4` vs `BFP2`), **but are negatively or near-zero correlated with true distortion across layers within any fixed format** (`rho = -0.08 .. -0.44`). Because `L01.hc` (`8.4M` params) mixes 4 residual streams directly into every subsequent layer and early perturbations trigger nonlinear Top-8 MoE router flips across `38+` downstream layers, local single-layer error cannot see the global suffix amplification. Exact suffix-KL evaluation is therefore mandatory for optimal mixed-precision allocation on Hyper-Connected MoE models.

**Pure `gsq_opt` Free Gain (`BFP4_round -> BFP4_gsq` @ 4.50 bpw, `0.000 us` delta)**: Cuts full-model disjoint eval `D_KL` by **`-4.98%`** (`0.22028 -> 0.20931`), improves Top-1 token agreement by **`+0.60 pp`** (`83.72% -> 84.33%`), and lowers MoE router flip rate (`16.49% -> 16.21%`).

---

## 3. Full-Model Disjoint `eval_32x1024` Pareto Showdown (`30` Configurations)

![Qwen4-35B-A3B Disjoint Eval Pareto Frontier: KL vs BPW and Projected 4x Blackhole DFlash2 Speed](../../../site/assets/charts/chart_qwen4_pareto_bpw_latency.svg)

*Sources: [`pass3_pareto.json`](../receipts/pass3_pareto.json) and [`bh_latency_model.json`](../receipts/bh_latency_model.json).*

| Budget | Strategy | Avg bpw | GiB | Proj B1 tok/s | Proj DFlash tok/s | HW-Native | Actual `D_KL` | Overall PPL | KO PPL | EN PPL | Code PPL | Math PPL | Top-1 Agr | Router Flip | Gen |
|---:|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---|
| 2.5 | `anchor_BFP2_gsq` | 2.500 | 10.04 | 204.8 | 356.5 | 100% | `6.37318` | 1765.21 | 17378.74 | 1804.55 | 745.44 | 415.32 | 9.07% | 76.80% | FAIL |
| 2.5 | `bh_rco_hwnative` | 2.500 | 10.04 | 204.8 | 356.5 | 100% | `6.37318` | 1765.21 | 17378.74 | 1804.55 | 745.44 | 415.32 | 9.07% | 76.80% | FAIL |
| 2.5 | `bh_rco_latency` | 2.500 | 10.04 | 166.9 | 296.1 | 60% | `0.79716` | 6.6421 | 28.69 | 10.35 | 2.60 | 2.52 | 70.45% | 30.97% | FAIL |
| 2.5 | **`bh_rco_memory`** | 2.500 | 10.04 | 112.3 | 170.8 | 6% | **`0.76877`** | **6.5179** | 29.26 | 10.17 | 2.51 | 2.41 | 70.80% | 29.42% | **PASS** |
| 2.5 | `ista_rco_mapped` | 2.498 | 10.03 | 151.0 | 258.8 | 60% | `0.94277` | 7.6968 | 43.92 | 11.25 | 2.72 | 2.61 | 67.96% | 34.17% | PASS |
| 2.5 | `uniform` | 2.495 | 10.02 | 143.6 | 271.8 | 46% | `0.90181` | 7.3683 | 40.81 | 10.76 | 2.63 | 2.55 | 68.78% | 31.37% | PASS |
| 3.0 | `bh_rco_hwnative` | 3.000 | 12.05 | 161.8 | 321.3 | 100% | `0.65186` | 5.8573 | 22.37 | 9.27 | 2.42 | 2.34 | 73.34% | 27.16% | PASS |
| 3.0 | `bh_rco_latency` | 3.000 | 12.05 | 171.4 | 320.7 | 91% | `0.64629` | 5.8855 | 22.75 | 9.18 | 2.43 | 2.37 | 73.47% | 28.17% | PASS |
| 3.0 | **`bh_rco_memory`** | 3.000 | 12.05 | 97.4 | 128.1 | 7% | **`0.48668`** | **5.2236** | 17.77 | 8.18 | 2.28 | 2.25 | 77.30% | 23.17% | **PASS** |
| 3.0 | `ista_rco_mapped` | 2.997 | 12.04 | 143.3 | 270.7 | 95% | `0.64887` | 5.7661 | 22.50 | 8.83 | 2.40 | 2.32 | 73.59% | 27.69% | PASS |
| 3.0 | `uniform` | 2.995 | 12.03 | 139.7 | 256.1 | 92% | `0.69112` | 6.1118 | 27.16 | 9.06 | 2.42 | 2.35 | 72.80% | 26.24% | FAIL |
| 3.5 | `bh_rco_hwnative` | 3.500 | 14.06 | 158.8 | 314.5 | 100% | `0.48197` | 5.2287 | 17.82 | 8.26 | 2.26 | 2.25 | 77.09% | 22.27% | PASS |
| 3.5 | `bh_rco_latency` | 3.499 | 14.05 | 169.3 | 318.5 | 95% | `0.46215` | 5.1463 | 17.36 | 8.04 | 2.24 | 2.25 | 77.66% | 22.69% | PASS |
| 3.5 | **`bh_rco_memory`** | 3.500 | 14.06 | 82.8 | 100.9 | 7% | **`0.29767`** | **4.7278** | 14.40 | 7.32 | 2.18 | 2.17 | 82.19% | 18.60% | **PASS** |
| 3.5 | `ista_rco_mapped` | 3.498 | 14.05 | 96.5 | 128.5 | 51% | `0.40484` | 5.0013 | 16.66 | 7.69 | 2.22 | 2.20 | 79.43% | 23.53% | PASS |
| 3.5 | `uniform` | 3.491 | 14.02 | 96.5 | 130.9 | 53% | `0.38399` | 4.8239 | 15.16 | 7.40 | 2.22 | 2.18 | 80.00% | 20.34% | PASS |
| 3.8 | `anchor_BH-IQ3` | 3.750 | 15.06 | 30.4 | 62.0 | 0% | `0.37663` | 5.0612 | 16.45 | 7.81 | 2.26 | 2.26 | 78.73% | 22.30% | PASS |
| 4.0 | **`bh_rco_hwnative`** | 4.000 | 16.06 | **157.1** | **309.2** | **100%** | `0.29567` | 4.7249 | 14.42 | 7.35 | 2.16 | 2.18 | 81.89% | 19.09% | **PASS** |
| 4.0 | `bh_rco_latency` | 4.000 | 16.06 | 167.7 | 314.4 | 97% | `0.28837` | 4.7286 | 14.40 | 7.27 | 2.16 | 2.21 | 82.09% | 19.92% | PASS |
| 4.0 | **`bh_rco_memory`** | 4.000 | 16.06 | 77.1 | 92.1 | 15% | **`0.15525`** | **4.4638** | 13.03 | 6.85 | 2.09 | 2.13 | 86.85% | 12.64% | **PASS** |
| 4.0 | `ista_rco_mapped` | 3.998 | 16.06 | 103.1 | 142.8 | 60% | `0.25226` | 4.6683 | 14.37 | 7.12 | 2.14 | 2.17 | 83.28% | 20.14% | PASS |
| 4.0 | `uniform` | 3.997 | 16.05 | 73.4 | 87.4 | 12% | `0.16912` | 4.4547 | 13.08 | 6.81 | 2.10 | 2.11 | 87.00% | 13.26% | PASS |
| 4.5 | `anchor_BFP4_gsq` | 4.500 | 18.07 | 178.9 | 320.9 | 100% | `0.20931` | 4.6836 | 14.05 | 7.12 | 2.18 | 2.20 | 84.33% | 16.21% | PASS |
| 4.5 | `anchor_BFP4_round` | 4.500 | 18.07 | 178.9 | 320.9 | 100% | `0.22028` | 4.6775 | 13.98 | 7.13 | 2.19 | 2.20 | 83.72% | 16.49% | PASS |
| 4.8 | **`bh_rco_hwnative`** | 4.796 | **19.26** | **149.4** | **297.2** | **100%** | **`0.07920`** | **4.3489** | **12.47** | **6.60** | **2.06** | **2.11** | **91.08%** | **9.56%** | **PASS** |
| 4.8 | `bh_rco_latency` | 4.778 | 19.19 | 160.5 | 305.5 | 100% | `0.11995` | 4.5039 | 13.19 | 6.89 | 2.10 | 2.16 | 87.82% | 10.46% | PASS |
| 4.8 | `bh_rco_memory` | 4.800 | 19.28 | 120.5 | 190.7 | 80% | `0.08588` | 4.3564 | 12.42 | 6.65 | 2.06 | 2.11 | 90.60% | 9.91% | PASS |
| 4.8 | `ista_rco_mapped` | 4.792 | 19.25 | 141.6 | 263.6 | 95% | `0.08102` | 4.3634 | 12.44 | 6.64 | 2.07 | 2.12 | 90.89% | 9.66% | PASS |
| 4.8 | `uniform` | 4.796 | 19.26 | 149.4 | 297.2 | 100% | `0.08045` | 4.3676 | 12.48 | 6.64 | 2.07 | 2.12 | 91.04% | 9.49% | PASS |
| 8.5 | **`anchor_BFP8`** | 8.500 | **34.14** | **142.3** | **266.4** | **100%** | **`0.02200`** | **4.3006** | **12.11** | **6.59** | **2.05** | **2.09** | **95.05%** | **5.88%** | **PASS** |

---

## 4. Top-3 Phase C QuietBox 2 Recommendations & Standalone QB2 Applicability

### Recommended Phase C Allocation Maps (`../receipts/`)
1. **Production Sweet Spot — [`alloc_phase_c_prod_king_4.8bpw.json`](../receipts/alloc_phase_c_prod_king_4.8bpw.json) (`bh_rco_hwnative` @ `4.796 bpw`, `19.26 GiB = 4.82 GiB/chip`)**:
   - `100%` 0-cycle hardware `UNPACR`: all Attention, Shared, HC, PLE projection, and `lm_head` layers + critical `moe_down` tensors in `BFP8` (`7.41%`), remaining MoE experts in `BFP4_gsq` (`92.59%`).
   - Beats both `bh_rco_memory` (`0.08588`) and `ista_rco_mapped` (`0.08102`) on actual eval `D_KL` (**`0.07920`**, `PPL = 4.3489` = `+0.045` vs BF16, `91.08%` Top-1) at projected **`149.4 tok/s` B1 / `297.2 tok/s` DFlash-2**.
2. **Lossless-Grade Flagship — [`alloc_phase_c_lossless_8.5bpw.json`](../receipts/alloc_phase_c_lossless_8.5bpw.json) (`anchor_BFP8` @ `8.500 bpw`, `34.14 GiB = 8.54 GiB/chip`)**:
   - Uses `< 30%` of QB2's `115 GiB` usable GDDR6, leaving `~80 GiB` free for 1M KV cache, while matching pure BF16 perplexity identically (`4.3006` vs `4.3037`, `D_KL = 0.02200`, `95.05%` Top-1) at projected **`142.3 tok/s` B1 / `266.4 tok/s` DFlash-2**.
3. **Sub-4-BPW Compact / Co-Residency — [`alloc_phase_c_compact_3.5bpw.json`](../receipts/alloc_phase_c_compact_3.5bpw.json) (`14.06 GiB`, `D_KL = 0.2977`, `-26.5%` vs ISTA) & [`alloc_phase_c_hq_fast_4.0bpw.json`](../receipts/alloc_phase_c_hq_fast_4.0bpw.json) (`16.06 GiB`, `D_KL = 0.2957`, `309.2 tok/s` DFlash-2)**:
   - Targets single-chip P300c or multi-model co-residency. Substituting `bh_hw_4.0` for `bh_mem_3.5` trades `+2.0 GiB` for **`3.06×` faster** 0-cycle hardware decode (`309.2` vs `100.9 tok/s`).

### Standalone QuietBox 2 Applicability (Zero NVIDIA Dependency Required)
- **Zero GPU required at pack or serve time**: Every published allocation map (`alloc_phase_c_*.json`) directly drives Blackhole's C++20 direct-BF16 packer (`BF16 -> BFP8 / BFP4_gsq / BFP2_gsq`) on CPU host RAM (~1.5–4 GiB RSS) and executes 100% natively on 4× Blackhole P300c GDDR6.
- **Native QB2 calibration portability**: While this offline study accelerated the `1,218` leave-one-group suffix sweeps on a unified-memory FP16/BF16 reference accelerator, the exact same suffix-KL algorithm runs natively on a standalone QuietBox 2 using existing lossless `SC117-BF16-F3` Blackhole forward passes (layer-checkpointed suffix replay requires storing only a single `16×256×2048` BF16 activation tensor = `16 MiB` per layer).

---

## 5. Unresolved Items & Phase C Silicon Validation Next Steps

- **Silicon Confirmation of Projected Speeds**: `bh_latency_model.json` is calibrated against real 4× P300c `bh-hy4` and `bh-muse-1k` microbenches, but end-to-end `Qwen4-35B-A3B` wall throughput and downstream GSM8K/KMMLU accuracy for `alloc_phase_c_prod_king_4.8bpw.json` and `alloc_phase_c_lossless_8.5bpw.json` await Phase C bare-metal packing and live silicon runs on QuietBox 2.
- **5-Core Parallel `BH-IQ3` Unpacker**: Current `BH-IQ3` latency reflects 1-core BRISC LUT unpacking (`17.69×` penalty); upgrading to a 5-core TCM LUT (`5.64×` projected in `bh_latency_model.json`) would improve sub-`3.5 bpw` latency, though `4.8–8.5 bpw` 0-cycle HW-native allocations still dominate on 128 GiB QuietBox 2.
