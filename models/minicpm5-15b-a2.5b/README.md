# MiniCPM5-15B-A2.5B — 100% QB2-Standalone Unseen-Model GSQ-RCO Validation

[← Back to Root Router](../../README.md)

## Overview & Experimental Scope

This route documents our **100% QB2-Standalone, Zero-External-Dependency Validation** of Blackhole-Native GSQ-RCO on an unseen 15B MoE model (**`openbmb/MiniCPM5-15B-A2.5B`**, 28 layers, `L00` Dense + `L01..27` `160E top-16` MoE + Gated GQA, `15.0026B` BF16 params = `27.944 GiB`):
- **Zero NVIDIA / external GPU compute**: Pass 0 BF16 Teacher, Pass 1 local proxies, Pass 2 exact suffix-replay `delta_KL` (`111` groups × `6` formats = `666` sweeps), and Pass 3 MCKP Pareto solver (`25` configs) all ran natively on QuietBox 2's Ryzen 7 9700X (`avx512_bf16`, `249 GiB` DDR5).
- **Zero ISTA-DASLab RCO maps**: Every sensitivity map, Lloyd-Max `BH-IQ3` codebook (`minicpm5_iq3_codebook.json`), and MCKP allocation was derived from scratch purely from `MiniCPM5-15B-A2.5B`'s own BF16 weights.
- **Zero new RISC-V firmware**: Reused audited `libbh_hy4_fw.a` natively supporting **all 6 real hardware formats on 4× Blackhole P300c** — including real in-tile `BH-IQ3 (32)` and real 5-core `TQ1_75 (33)`.

---

## Verified 4× Blackhole P300c Real-Silicon Results (`8` Configs, Peak `37.65°C <= 85°C`)

*(Disjoint `eval_8x512`, `4,088` targets; BF16 Teacher `PPL = 4.3034`, `KO 9.12 / EN 7.71 / Code 2.20 / Math 2.22`)*

| Config | Avg bpw | Real GDDR6 | Sim PPL | **Si PPL** | Sim `KL_t64` | **Si `KL_t64`** | **Si Top-1** | **Si KO PPL** | **Real Si `B1`** | Generation Sanity (`8` prompts) |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---|
| **`anchor_BFP8_8.5bpw`** | `8.50` | `14.68 GiB` | `4.3142` | **`4.3013`** | `0.00492` | **`0.00438`** | **`96.84%`** | `9.14` | **`72.62 tok/s`** | `0` Hanzi · `0` loops · `2/2` Python PASS |
| **`bh_hw_4.8bpw`** (**Prod King**) | `4.80` | **`8.33 GiB`** | `4.4003` | **`4.4016`** | `0.05249` | **`0.05381`** | **`90.44%`** | **`9.76`** | **`73.76 tok/s`** | **`0` Hanzi · `0` loops · `2/2` Python PASS (`80.0` peak)** |
| **`bh_mem_4.0bpw`** (`83%` real `BH-IQ3`) | `4.00` | `6.99 GiB` | `4.5747` | **`4.5735`** | `0.11967` | **`0.12194`** | **`85.86%`** | `10.26` | `17.59 tok/s` | `0` Hanzi · `4.19×` slower than `bh_hw_4.8` |
| **`bh_hw_4.0bpw`** (`100% HW` w/ `BFP2`) | `3.99` | `6.96 GiB` | `6.1014` | **`6.0892`** | `0.46168` | **`0.46078`** | `73.83%` | `14.80` | **`74.03 tok/s`** | `4.21×` faster than `bh_mem_4.0` at equal `4.0 bpw` |
| `uniform_BFP4_round_4.5` | `4.50` | `7.77 GiB` | `5.5107` | **`5.5133`** | `0.28174` | **`0.27998`** | `78.40%` | `12.63` | `76.08 tok/s` | `bh_hw_4.8` cuts KL **`-80.8%`** (`+12.04 pp` Top-1) |
| `uniform_BFP4_gsq_4.5` | `4.50` | `7.77 GiB` | `5.4032` | **`5.3923`** | `0.27034` | **`0.26880`** | `78.57%` | `12.70` | `75.79 tok/s` | **`-3.99%` free real KL** vs round; **`-0.0015 KL`** sim gap |
| **`bh_mem_3.5bpw`** (`63% IQ3 + 27% TQ1`) | `3.49` | `6.12 GiB` | `5.7487` | **`5.7514`** | `0.41901` | **`0.41897`** | **`74.39%`** | **`13.54`** | `21.18 tok/s` | **`0` Hanzi · `2/2` Python PASS · `-69.98%` KL vs uniform** |
| `uniform_3.5bpw` (Collapse) | `3.49` | `6.10 GiB` | `16.1225` | **`16.7267`** | `1.35971` | **`1.39571`** | `61.20%` | **`495.04`** | `28.95 tok/s` | **Severe collapse**: KO loop + **69 Hanzi** + Python `SyntaxError` |

### Key Quantitative & Cross-Architecture Findings
- **Simulator-to-Silicon Fidelity (All 8 Configs, All 6 Real HW Formats)**: `PPL` **$R^2 = 0.99992$** (`r = 0.99996`), `KL_top64` **$R^2 = 0.99984$** (`MAE = 0.00555`), `Top-1` **$R^2 = 0.99935$** (`MAE = 0.22 pp`), `B=1 Speed` **$R^2 = 0.9857$** (`\rho = 0.9940`).
- **Causal Proof vs `Qwen4-35B-A3B`**: MiniCPM5 (standard Pre-Norm MoE) exhibits only `-0.0015 KL` silicon-vs-sim gap on `uniform_BFP4` (vs `+0.105 KL` on Hyper-Connected Qwen4) and recovers `Act_MSE` proxy rank to `rho = +0.581..+0.668` (vs `+0.029..+0.113` on Qwen4), proving **Hyper-Connections** caused both phenomena — while `1 - Weight_Cos` failure (`-0.154..+0.132`) and Korean/Code `3.2×` fragility hold universally.

---

## Comprehensive Report, Toolkit & Sanitized Receipts

- **Automatic Blackhole GSQ-RCO Finder**: [`tools/blackhole-gsq-rco-auto/`](../../tools/blackhole-gsq-rco-auto/README.md) — Installable model-agnostic CLI (`bh-rco-auto`, `0%` NVIDIA required) with bundled verified MiniCPM5 allocations & scale-coupled IQ3 codebook under `allocations/minicpm5-15b-a2.5b/`
- **Deep-Research Principles & Validation Report**: [reports/minicpm5_standalone_qb2_gsq_rco_report.md](./reports/minicpm5_standalone_qb2_gsq_rco_report.md)
- **Sanitized Receipts (`receipts/`, 9 JSON files)**:
  - **Silicon Validation & Offline Parity**: `minicpm5_silicon_validation.json`, `runner_cpu_proxy_parity.json`
  - **Standalone QB2 Study (Pass 0–3)**: `pass0_teacher.json`, `pass1_proxies.json`, `pass2_sensitivity.json`, `pass3_pareto.json`
  - **Hardware Model, Codebook & Alignment**: `bh_latency_model_minicpm5.json`, `minicpm5_iq3_codebook.json`, `minicpm5_tile_alignment.json`
