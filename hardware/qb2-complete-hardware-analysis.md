**English (Default)** | [한국어](../i18n/ko/qb2-complete-hardware-analysis.md) | [日本語](../i18n/ja/qb2-complete-hardware-analysis.md) | [中文](../i18n/zh/qb2-complete-hardware-analysis.md)

[← Back to Root Router](../README.md) · [Hardware Operations](./qb2-setup.md) · [Math & Engineering Guide](../docs/math_and_engineering_guide.md)

# Tenstorrent QuietBox Blackhole (QB2) Complete 6-Layer Hardware Teardown

> **Scope**: End-to-end physical and microarchitectural analysis of **Tenstorrent TT-QuietBox 2 (`TW-04003`, 2× Blackhole P300c)** from AC wall power and liquid cooling down to the 17×12 NoC die floorplan and 5-RISC-V Tensix core pipeline.
> **Evidence Discipline**: Every parameter is tagged as **`[Measured]`** (observed directly on QB2 silicon/host), **`[Official Spec]`** (published by Tenstorrent/component vendors), or **`[Derived]`** (calculated from verified geometry/bytes).

---

## System Architecture Overview (Wall Plug to Tensix Gate)

```mermaid
flowchart TB
    subgraph L1["Layer 1: Chassis, Power & Liquid Thermal Envelope"]
        PSU["1,600 W Cooler Master V Platinum V2 (C19)<br/>~320 W Idle / 1,300-1,500 W Peak"]
        COOL["Closed-Loop Liquid Cooling + VRM Airflow<br/>~38 dBA · 37-44°C Idle · 46-51°C Sustained"]
    end

    subgraph L2["Layer 2: x86-64 Host Platform (ASRock B850M-C)"]
        CPU["AMD Ryzen 7 9700X (Zen 5, 8C/16T, 5.58 GHz)<br/>32 MiB L3 · 512-bit AVX-512 (bf16/vnni)"]
        RAM["256 GB DDR5-5600 (249.3 GiB Usable)<br/>89.6 GB/s Peak / 45.3 GB/s Measured Read"]
        NVME["4 TB WD Blue SN5000 PCIe Gen4 x4 NVMe<br/>123 GiB Unified Cache (~25 s Warm Reload)"]
    end

    subgraph L3["Layer 3: Switchless Host-Device PCIe Interconnect"]
        PCIE["4x Independent CPU Root Ports: PCIe Gen4 x4<br/>~6.0 GB/s/die (~24 GB/s agg) · BAR0 512M / BAR4 32G"]
    end

    subgraph L4["Layer 4: 2x Blackhole P300c Cards & 400G Ethernet Ring"]
        B0["P300c Board 0 (~550-600 W TBP)<br/>BH0 + BH1 (Mirrored Dual-ASIC)"]
        B1["P300c Board 1 (~550-600 W TBP)<br/>BH2 + BH3 (Mirrored Dual-ASIC)"]
        ETH["8-Link / 16-Port 400G Ethernet Ring (0-1-2-3-0)<br/>On-PCB + Samtec ARP6 · 0.62 us · 787 GB/s agg"]
    end

    subgraph L5["Layer 5-6: Blackhole TSMC 6nm ASIC (x4) & Tensix Core (x480)"]
        NOC["17x12 (204-Tile) Dual 2D Torus NoC<br/>120 Active Tensix (of 140) · 16x SiFive X280 · ARC"]
        GDDR["8-Ch GDDR6 / Die (31.875 GiB Usable, 512 GB/s)<br/>127.50 GiB Usable / 2,048 GB/s System Total"]
        CORE["Tensix Core: 5 Baby RISC-V + 1,464 KB L1 SRAM<br/>HW Unpacker (BFP2/4/8) -> 32x32 FPU -> 32-Lane SFPU"]
    end

    PSU --> B0
    PSU --> B1
    COOL -.-> B0
    COOL -.-> B1
    CPU <--> RAM
    CPU <--> NVME
    CPU <--> PCIE
    PCIE <--> B0
    PCIE <--> B1
    B0 <--> ETH <--> B1
    B0 --> NOC
    NOC <--> GDDR
    NOC --> CORE
```

---

## Layer 1 — Chassis, Liquid Cooling & Electrical Power Envelope

| Parameter | Specification / Measurement | Engineering Significance |
|---|---|---|
| **Form Factor & Mass** | Desk-side glass-panel tower, `23 × 45 × 40 cm` (`9.1 × 17.8 × 15.6 in`), `~20 kg` (`44 lbs`) `[Official Spec]` | Fits under or beside an engineering desk without rack airflow |
| **Cooling Architecture** | Custom closed-loop **liquid cooling** for dual P300c cold plates + forced-air VRM/chassis cooling `[Official Spec]` | Removes `1,100–1,200 W` across 4 Blackhole dies quietly (`~38 dBA` load) |
| **Observed Thermal Envelope** | Idle: **`37–44°C`** · Sustained 450q KMMLU CoT / 1M prefill: **`46–51°C`** · Fail-stop: `--max-temp 85` `[Measured]` | Large thermal margin prevents clock throttling at `1,300–1,325 MHz` |
| **Power Supply (PSU)** | **Cooler Master V Platinum 1600 V2** (`1,600 W`, IEC C19 cord) `[Official Spec]` | Absorbs transient current spikes across 4 ASIC VRMs |
| **Wall Power Draw** | Idle: `~320 W` · Heavy 4-die sustained load: `1,300–1,500 W` (`550–600 W` TBP/P300c) `[Official Spec]` | Requires a dedicated 20A (120V) or standard 220–240V AC circuit (`120V × 15A` continuous limit is `1,440 W`) |
| **DVFS Stability Knee** | `1,100 / 1,200 / 1,300 / 1,325 MHz`: rock-solid (`49.8°C`, 0 hangs) · Uncapped `1,350 MHz` (`host_fmax=0`): **P300c power-droop hang** `[Measured]` | Dynamic CMOS power $P_{\text{dyn}} \propto C V^2 f$ hits VRM droop margin before thermal limits at uncapped `1,350 MHz` during full-grid 1M prefill |

---

## Layer 2 — Host CPU, DDR5 Memory & NVMe Subsystem

| Component | Verified Specification | Measured Ceiling & Bare-Metal Role |
|---|---|---|
| **Host CPU** | **AMD Ryzen 7 9700X** (Zen 5 Granite Ridge, 8C/16T, `3.8 GHz` base / `5.58 GHz` boost, `65 W` TDP, `32 MiB` L3, full 512-bit **AVX-512** `bf16/vnni/vbmi2`, single NUMA) `[Official Spec/Measured]` | Strict core-pinning isolates OpenMP compute (`CPUs 0–7`, `GOMP_CPU_AFFINITY=0-7`) from async pipeline & chip workers (`BhPipeWorker=11`, `Tp4AsyncReducer=12`, `Tp4WorkerPool=13..15`), preventing SMT contention during 98.2% BH overlap. Drives `27.2×` AVX-512 `i_wproj`, `19.1×` `compress_win`, `85–186×` 1M tokenizer (`4–21 ms`), `SmartQueue`, and 0-VRAM ViT vision. |
| **Motherboard & I/O** | **ASRock B850M-C** (mATX), Realtek 8111H 1GbE, Wi-Fi 6 + BT 5.3, HDMI + USB 3.2 Gen2 Type-A/C `[Official Spec]` | Provides 4 independent switchless PCIe root ports feeding all 4 Blackhole ASICs (`BH0..BH3`). |
| **Host Memory (DDR5)** | **256 GB** (`4 × 64 GB`) DDR5-5600 UDIMM CL46 (**`249.3 GiB`** OS usable, 4/4 slots populated) `[Official Spec/Measured]` | Theoretical dual-channel peak `89.6 GB/s` vs **measured 8-thread STREAM read ceiling `45.3 GB/s`** `[Measured]` (caps pure-CPU 748.5B decode at `3.49 tok/s`). In production holds `103.00 GiB` `Engram-IQ4_NL` mmap, `494 MiB` ViT, and `64–80 GiB` `FastSlotBuf` (`mmap`+THP+AVX-512 NT `22.1 GB/s`, saving `0.98 GB` 1M slot in `69.3 ms` / restoring in `44.3 ms`), leaving `94–98 GiB` free (`0.01 GiB` swap). |
| **NVMe Storage** | **4 TB WD Blue SN5000** (PCIe Gen4 ×4 M.2) `[Official Spec]` | Stores the `123 GiB` unified TP=4 cache (`~25 s` warm reload) and persistent NVMe prefix cache (`6.35 s` post-reboot 1M restore on Qwen4 `tt-lab`). |

---

## Layer 3 — Switchless PCIe Topology & BAR Memory Architecture

A crucial distinction between silicon capability and workstation board wiring governs all QB2 kernel design:

- **Silicon Capability vs Real QB2 Link**: While Blackhole ASIC silicon supports PCIe Gen5 `[Official Spec]`, QB2's B850M-C platform enumerates all four dies (`BH0..BH3`, PCI ID `0xb140`) on **4 independent switchless CPU root ports at PCIe Gen4 ×4 (`16.0 GT/s ×4`)** `[Measured]`.
- **Measured Throughput**: **`~6.0 GB/s/die` (`~24 GB/s` aggregate across 4 dies)** under device-driven pinned DMA `[Measured]`.
- **BAR Address Windows per ASIC** `[Measured]`:
  - `BAR0`: **`512 MiB`** (control registers, TLB windows, doorbell/ARC mailboxes)
  - `BAR2`: **`1 MiB`** (lightweight status/config apertures)
  - `BAR4`: **`32 GiB`** (full GDDR6 aperture; write-combining DMA staging)

### Three Hard PCIe Laws Proven on QB2 Silicon
1. **CPU BAR4 MMIO Reads Are Banned**: Reading GDDR6 from the host CPU over BAR4 collapses to **`50–150 MB/s`** (`18 ms` cold-miss stalls that collapsed early DeepSeek hybrid builds to `0.92 tok/s`). All device-to-host transfers MUST use **device-initiated `noc_write_wide_bulk` PCIe DMA** into pinned host buffers.
2. **Eliminate Per-Layer Host Round-Trips (Zero-PCIe)**:
   - On Muse-Glimmer-1.5 (`bh-muse-1k`), per-layer PCIe bounces (`~130 MB/die`, `~22 ms`, 78% of step time) collapsed to **`0.45 MB/die` (`< 0.12 ms`, `289×` reduction)** once all 52 target layers + 5L DFlash-2 moved into single-doorbell on-chip firmware.
   - On DeepSeek-V4.1-Flash (`M12 v4.2`), fusing `wq_b → SPARSE_ATTN → wo_chain` in-place (`o_dram_off == q_dram_off`, `2.43 MiB/ch`) eliminated **`2.75 TB`** of redundant PCIe `Q`/`O` transfers across a 1M prefill (`41.4 → 13.56 ms/L`, `3.05×`).
3. **When PCIe + AVX-512 Beats Ethernet**: For tiny `B=1` decode All-Reduce payloads in DeepSeek (`11.3 ms = 0.2%` of total decode time), 4× parallel PCIe DMA + Zen 5 AVX-512 reduction keeps all 480 Tensix tiles focused on MoE compute without triggering Ethernet OCP current transients.

---

## Layer 4 — Dual Blackhole P300c Cards & 400G Ethernet Collective Ring

| Feature | Verified Detail |
|---|---|
| **Dual-ASIC Board Layout** | Each P300c card mounts **2 independent Blackhole ASICs** side-by-side (`Board 0: BH0 + BH1`, `Board 1: BH2 + BH3`) with **asymmetric mirrored PCB routing** (mirrored peripheral/PCIe block fusion) `[Official Spec/Measured]`. |
| **Non-Coherent Distributed Memory** | The 4 dies do **not** expose hardware-coherent unified memory; software abstracts them as a **Virtual 1-GPU symmetric `TP=4` mesh** (`1×4` `p300x2`) or `DP=4` independent pool `[Official Spec/Measured]`. |
| **On-PCB + Samtec ARP6 Bridge** | Intra-card dies link directly across PCB traces; inter-card dies link via an internal **Samtec ARP6** high-speed cable assembly `[Official Spec]`. |
| **8-Link / 16-Port 400G Ethernet Ring** | Forms a closed bidirectional ring **`0 – 1 – 2 – 3 – 0`** (2× 400G links per adjacent pair). Custom `2.8 KB` `ERISC1` relay firmware measured **`0.62 µs` latency @ 1 KB**, **`49 GB/s/link`**, **`787 GB/s` aggregate** `[Measured]`. |
| **`BFP8_b` Compressed Ring AR** | Used live in `bh-muse-1k` and `tt-lab`: stripes `d=6656` across 4 chunks (`1,664` cols) and compresses `BF16 → BFP8_b` (`-47%` wire payload, `cos >= 0.9999`), achieving **`<= 27 µs/AR`** (`<= 2.8 ms` for 104 calls/step) `[Measured]`. |

---

## Layer 5 — Single Blackhole TSMC 6nm ASIC (`17×12` NoC Floorplan)

Each Blackhole ASIC is fabricated on **TSMC 6nm** `[Official Spec]` and structured as a **`17×12` (204-tile) Dual 2D Torus Network-on-Chip (`NoC0` + `NoC1`)** `[Official Spec/Measured]`:

| Die Block | Count / Spec per Die | QB2 System Total (×4) | Operational Notes |
|---|---:|---:|---|
| **Tensix Compute Tiles** | `140` physical / **`120` active harvested** (`12×10`) `[Official Spec/Measured]` | **`480` active Tensix** | Harvested mask read dynamically from register `0x108`; Hungarian minimum-hop mapping preserves 120 tiles (`+9%` over `tt-metal`'s 110-tile cap). |
| **GDDR6 Memory Controllers** | **`8` channels** × `4,080 MiB` usable = **`31.875 GiB`** (`32 GB` nominal), **`512 GB/s`** (`~430 GB/s` sustained) `[Official Spec/Measured]` | **`127.50 GiB` usable** (`128 GB`), **`2,048 GB/s`** (`9.87 TB/s` eff. `BFP2_b`) | Requires **64-byte aligned** NoC reads and **`>= 4 KiB` bursts** (SYS-1419) to avoid GDDR6 page-turn bandwidth collapse. |
| **Big RISC-V Control Cores** | **`16` SiFive X280** vector RISC-V (`RVV`) cores `[Official Spec]` | `64` SiFive X280 | Capable of on-die Linux / control-plane orchestration. |
| **ARC Management Processor** | `1` ARC subsystem (`ARCCLK = 800 MHz`) `[Measured]` | `4` ARC controllers | Governs telemetry, voltage/frequency (`DVFS`), and thermal throttle. Scratch `[0x10, 0x20)` and `CSR 0x7c0` are strictly protected by `ARC_SCRATCH_ZERO_CHECK`. |
| **Clock Domains** | `AICLK = 1,350 MHz` (`1,300–1,325 MHz` sustained 1M), `AXICLK = 960 MHz`, `ARCCLK = 800 MHz` `[Measured]` | Synchronized across 4 dies | Tunable per-phase via `--pf-aiclk`. |
| **Dual 2D Torus NoC** | `NoC0` + `NoC1` independent bidirectional mesh/torus `[Official Spec]` | 8 independent NoC planes | Overlaps `NoC0` 2D multicast DRAM reads with `NoC1` write-back / `DIRECT_DMA` (`burst_t=144`). |

---

## Layer 6 — Inside a Single Tensix Core (`×480` Cores = `2,400` Baby RISC-V)

Every active Tensix tile is a self-contained spatial compute engine combining **5 lightweight RV32IM "Baby" RISC-V cores**, **`1.5 MiB` (`1,464 KB` usable) software-managed L1 SRAM**, a hardware format-converting **Unpacker**, a `32×32` **Matrix Engine (FPU)**, a 32-lane SIMD **Vector Engine (SFPU)**, and a hardware **Packer**:

| Sub-Unit | Hardware Specification | Bare-Metal Kernel Usage on QB2 |
|---|---|---|
| **5 Baby RISC-V Cores** | `BRISC` (NoC0/master), `NCRISC` (NoC1/data movement), `TRISC0` (Unpack), `TRISC1` (Math/FPU), `TRISC2` (Pack/SFPU) — RV32IM (`0` scalar FP!) `[Official Spec/Measured]` | 5-core parallel 1-cycle TCM-LUT (`2,932 B`) unpacks `1.75 bpw` `BH-TQ1_75` experts; `FORBIDDEN_FP_INSN=0`, stack limits `BRISC < 7,168 B` / `TRISC < 1,024 B`, `0/480` stack canary errors. |
| **L1 Scratchpad SRAM** | **`1,464 KB` usable / tile** (`180 MiB/die`, **`720 MiB` total**) + write-through L1D cache `[Official Spec/Measured]` | Software-managed (no hardware cache coherency stalls). Powers `3 × 64 KiB` triple-buffered async streaming (`MG_STAGE_ADDR`), `896 KiB` ping-pong (`M8d-v2`), persistent L1 weight caches (`M12`), and tile-resident `Y_L1` outputs (`<= 48` dims/tile). |
| **Hardware Unpacker (`UNP0/1`)** | 0-cycle native decode of **`Bfp8_b` (`8.50 bpw`)**, **`Bfp4_b` (`4.50 bpw`)**, **`Bfp2_b` (`2.50 bpw`)**, `BF16` directly into `SrcA`/`SrcB` `[Official Spec/Measured]` | Enables dynamic per-16-row mixed precision (`TileRun.fmt ∈ {6, 7, 15}`) at full GDDR6 speed with `0` software dequant cycles (`9.87 TB/s` effective BF16 bandwidth in `BFP2_b`). |
| **Matrix Engine (FPU)** | `32×32` tile (`4 × 16×16` faces) @ `1.35 GHz`: **`5.4` (`LoFi`) / `2.7` (`HiFi2`) / `1.35` (`HiFi4`) TFLOPS/core** (`2,592 / 1,296 / 648 TFLOPS` system peak; `~331.6 TFLOPS` sustained dense FP) `[Official Spec/Measured]` | `LoFi` accelerates `QSA` Flash (`F7`), `M9a/M10c` Indexer (`73.1 TFLOP/s`), and `MiniMax-H3` DiT Linear; `HiFi2` preserves precision in `MiniMax` SDPA (`PSNR 34.23 dB`) and `Qwen4 BF16-F3`. |
| **Vector Engine (SFPU)** | **32-lane SIMD/tile** (`3,840` lanes/die, `15,360` total) with `SFPLUTFP32`, `SFPSHFT`, `SFPAND`, `SFPEXP`, `SFPMUL` `[Official Spec/Measured]` | Runs 3-bit Lloyd-Max `BH-IQ3` codebook unpack (`~0.15 ms/L`), `trisc_qsa_hmax8()` `strip_max` (`89.6%+` strip skip), `sfpu_exp_neg_64` / `sfpu_recip_16` / `O_ACC` (`5.7×`), SwiGLU, and `ReLU+WSum`. |
| **Packer & `DIRECT_DMA`** | Packs Dst registers (`FP32`/`BF16`/`BFP8_b`) back to L1 or streams via `NoC1` directly to Host PCIe DMA `[Measured]` | `BH_PF_MOE_FLAG_DIRECT_DMA` streams all 120 tiles in parallel (`burst_t=144`), eliminating Tile-0 single-tile `3 GB/s` serialization. |

---

## Hardware-to-Model Synthesis Matrix (How Each QB2 Model Exploits Silicon)

| QB2 Model | Primary Physical Bottleneck | Key Hardware Subsystem Mobilized | Verified Silicon Outcome |
|---|---|---|---|
| **Muse-Glimmer-1.5-30B** (`bh-muse-1k`) | Host PCIe per-layer bounce (`~130 MB/die`, `78%` step) | Single-doorbell on-chip 52L+5L loop (`0.45 MB/die`) + 8-link `BFP8_b` ETH Ring + direct BF16→RCO HW Unpacker | **KMMLU `77.78%`**, **`809.5` / `1,078.4 tok/s`** (`5.51 / 4.20 GB/die`), 0-VRAM Vision `1.27 s` |
| **DeepSeek-V4.1-Flash 748.5B** (`bh-gsq-tp4` v6.2) | `1.5 TB` BF16 footprint + `O(T²)` CPU indexer + `2.75 TB` PCIe Q/O | `127.40/127.50 GiB` GDDR6 (`2,828 BFP2 + 12,916 TQ1_75`) + `103 GiB` DDR5 Engram + `M10c 73.1 TFLOP/s` + Zero-PCIe `wq_b→SA→wo_chain` + `FastSlotBuf` | **`116.2 avg / 150.9 peak tok/s`**, `1M` Cold `18m42s` (`98.2%` BH util) / Warm **`129 ms`**, 0 CPU experts |
| **Qwen4-35B-A3B** (`tt-lab` `SC117`) | 480-thread `sync_bar` Jensen stall (`43.85 s`) + 120-core chunk imbalance | SFPU `trisc_qsa_hmax8` + 512 Binary Min-Heap (`2.57 s`) + `7,680` balanced chunk + `1,325 MHz` DVFS + RAM/NVMe DMA cache | **`448.2 avg / 668.8 peak tok/s`**, `1M` Cold **`58.35 s`** / Warm **`1.83 s`**, GSM8K **98–99%** |
| **MiniMax-H3** (`tt-dit` Arm I) | `115 GB` multi-model VRAM pressure + HiFi4 DiT compute cost | Selective `LoFi` Linear + `HiFi2` SDPA + `11×10` grid sweep + 4-model co-residency & smart VAE eviction | Warm **`48.89 s` (`1.58×`)**, Cold **`48.98 s` (`2.15×`)**, `75.7 GB` cache, `PSNR 34.23 dB` |
