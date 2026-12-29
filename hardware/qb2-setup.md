# Tenstorrent QuietBox Blackhole (QB2) Hardware & Operations Guide

[← Back to Root Router](../README.md) · [Complete 6-Layer Hardware Teardown](./qb2-complete-hardware-analysis.md) · [Mathematical & Bare-Metal Engineering Guide](../docs/math_and_engineering_guide.md) · [Live Interactive Observatory](https://tech.overtimeworks.kr/qb2/)

## Hardware Topology

| Component | Specification |
|---|---|
| **System** | Tenstorrent QuietBox Blackhole (QB2) |
| **Accelerators** | 2× Blackhole P300c PCIe cards (**4 Blackhole ASICs / dies**, mesh `p300x2` / `1×4` TP=4) |
| **Compute** | 120 usable Tensix cores/die (**480 Tensix cores**, 2,400 RISC-V cores total) |
| **Device Memory** | **128 GB GDDR6** (`32 GB/die`, 8 GDDR6 channels/die) |
| **Inter-Die Fabric** | 8-link Ethernet Collective Ring (supports Zero-PCIe hardware `Bfp8_b` All-Reduce) |
| **Host System** | x86-64 AVX-512 host CPU + 256 GiB DDR5 RAM (used for 0-VRAM CPU Vision sidecars & RAM prefix cache) |

---

## Operational Rules

### 1. Clean Device Reset Between Runtimes
Always reset all 4 Blackhole dies cleanly when switching between bare-metal engines (`bh-muse-1k`, `bh-gsq-tp4`, `tt-lab`) and `ttnn` / `tt-metal` / `vllm-plugin` containers:

```bash
tt-smi -r 0,1,2,3
sleep 2
```

### 2. Serving via `tt-model-manager`
All `yunsooJ/*` container packages (schema `5.1`) can be pulled and served directly through `tt-model-manager`:

```bash
# Example: Serve Muse-Glimmer-1.5-30B Zero-PCIe on p300x2
tt-model serve yunsooJ/muse-glimmer-1.5-30b-qb2

# Example: Serve DeepSeek-V4.1-Flash-1214 (748.5B MoE, 1M context)
tt-model serve yunsooJ/DeepSeek-V4.1-Flash-1214-GSQ-RCO-QB2

# Example: Serve Qwen4-35B-A3B SC117 GSQ-RCO (1M context)
tt-model serve yunsooJ/Qwen4-35B-A3B-SC117-GSQ-RCO-QB2
```

### 3. Current Live Systemd Layout (Muse-Glimmer-1.5 Zero-PCIe)
- **Text Engine (`muse-zero-pcie.service`, `:8010`)**:
  - Runs `tt-smi -r 0,1,2,3` in `ExecStartPre`.
  - Serves `orig_rco_hq` (`5.51 GB/die`), `--max-temp 85`, connected to `--vision-port 8019`.
- **0-VRAM Vision Sidecar (`muse-vision-worker.service`, `:8019`)**:
  - Host CPU BF16 ViT encoder; streams pre-normalized BF16 patch embeddings directly into the 4-die text engine without occupying Blackhole GDDR6.

### 4. Thermal & Integrity Targets
- Normal idle / light load: **`37–44°C`** across all 4 dies.
- Sustained heavy benchmark (450-question KMMLU CoT / 1M prefill): **`46–51°C`**.
- Hardware integrity gates: **`0/480` canary/error flags**, **`0` Ethernet retrains**, **100% lossless speculative verification**.
