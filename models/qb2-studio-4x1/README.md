# QB2 4× 1-Chip P150-Equivalent Studio (`studio-4x1`) on Tenstorrent QuietBox Blackhole

[← Back to Root Router](../../README.md) · [Interactive Studio Report (Web)](../../site/studio-4x1.html)

Instead of binding all 4 Blackhole ASICs in a QuietBox 2 to a single 220B–748B flagship model, **`studio-4x1`** partitions the machine into **four independent, zero-swap 1-chip P150-equivalent accelerators** (`0` ETH ring, disjoint CPU core pinning `2C/4T` per chip, disjoint `/dev/tenstorrent/{0,1,2,3}` device isolation). Three multi-domain LLMs (`Muse-Glimmer-1.5-30B`, `Qwen4-35B-A3B`, `MiniCPM5-15B-A2.5B`) and one full video+audio DiT generator (`MiniMax-H3 p150-opt`) execute simultaneously at **92%–97% per-chip hardware roofline** with **< 0.25% cross-chip contention**.

![QB2 4x 1-Chip P150 Studio hits 92-97% peak BW per chip with under 0.25% 4-chip contention](../../site/assets/charts/chart_studio_4x1_roofline.svg)

*Sources: [`studio_4x1_full_receipt.json`](./receipts/studio_4x1_full_receipt.json), [`studio_4x1_sustained_73f_burst_receipt.json`](./receipts/studio_4x1_sustained_73f_burst_receipt.json), [`chip0_standalone_receipt.json`](./receipts/chip0_standalone_receipt.json), [`verifier_chip1_standalone.json`](./receipts/verifier_chip1_standalone.json), [`verifier_chip2_standalone.json`](./receipts/verifier_chip2_standalone.json), [`verifier_chip3_73f_standalone.json`](./receipts/verifier_chip3_73f_standalone.json), and [`anchor_bfp8_oracle_scored.json`](./receipts/anchor_bfp8_oracle_scored.json).*

---

## 1. Exact Hardware Equivalence: `1/2 Blackhole P300c == Blackhole P150` Silicon

Each half of a dual-ASIC Blackhole P300c board in QuietBox 2 exposes the **exact same Blackhole silicon die** as a standalone **Tenstorrent Blackhole P150**:

- **Identical On-Die Compute & Memory**: `120` active Tensix cores (`600` Baby RISC-V RV32IM), `180 MB` L1 SRAM (`1,464 KB/tile`), `31.875 GiB` usable GDDR6 (`8 × 4,080 MiB` channels), **`512 GB/s` peak / `~430 GB/s` sustained GDDR6 bandwidth**, `1.35 GHz` AICLK.
- **Three System-Level Deltas vs Standalone PCIe P150**:
  1. **Host PCIe Link**: QB2 splits host lanes to `PCIe Gen4 ×4` (`~6.0 GB/s/chip`) vs standalone P150 `PCIe Gen5 ×16` (`~50 GB/s`) — Zero-PCIe on-chip execution eliminates this gap completely for decode.
  2. **Thermal Solution**: QB2 uses closed-loop liquid cooling (holding all 4 chips at `38.3–51.0°C` under simultaneous `442 W` full load) vs air blower cooling on a standalone P150 card.
  3. **Interconnect**: QB2 routes 400G Ethernet over internal PCB + Samtec ARP6 links rather than external QSFP-DD cages (unused in 1-chip `studio-4x1` mode: `0` ETH dependencies).

---

## 2. Per-Chip 1-Die P150 Roofline Achievements

| Chip / Port / Cores | Model & Engine | GDDR6 Footprint & Context | Peak 1-Chip Roofline Result | Standalone -> 64s 4-Chip Concurrent | Quality & Parity |
|---|---|---|---|---|---|
| **Chip 0** (`:8011`, `0-1,8-9`) | **Muse-Glimmer-1.5-30B** (`tt-lab` `batch 6,7,6,6` + AVX-512 + guard 4-gram PLD) | `18.48 GiB` · **`1M` ctx** + on-device 50L ViT-G/14 + DFlash-2 | Plain `B=1` **`22.22 t/s` (`395.5 GB/s = 92.0%` sust)** · Math **`70.5 t/s`** · Code Edit **`97.4 t/s`** · **`c=8 145.4 t/s`** pure (`102.3` E2E) | `31.51 -> 31.46 t/s` (**`-0.16%`**) | `4/4` PASS · `KL=1.49e-7` · `328/328` top-1 · `0` Hanzi |
| **Chip 1** (`:8012`, `2-3,10-11`) | **Qwen4-35B-A3B** (`bh-qwen4-p150` `bh_hw_4.8bpw` + zero-overhead `--lm-head-lora` + DFlash-2) | `19.29 GiB` · **`960K` ctx** (`4,017/4,080 MiB/ch`) | LMHead **`498 GB/s = 97.3%` peak** · `R=1 97.79 t/s` · Code DF2 **`280.7 t/s`** · Math DF2 **`261.9 t/s`** | `98.60 -> 98.47 t/s` (**`-0.13%`**) | `4/4` PASS · `0` Hanzi (`v3.2` LoRA fused) · `149/149` DF2 exact |
| **Chip 2** (`:8013`, `4-5,12-13`) | **MiniCPM5-15B-A2.5B** (from-scratch 1-chip Zero-PCIe P150 FW, `bh_hw_4.8bpw`) | `8.24 GiB` · **`2×256K` on-chip KV** (`.text 51.7 KB`, `0` RV32F, `0/120` canary) | `30.9 ->` **`147.4 t/s` (`4.77×`) B=1** · `429.0` B=4 · `668.9` B=8 · **`900.2 agg t/s` B=16** · `LMHead 94% / QGKV 93% / MoE_GU 90%` sust | `145.30 -> 144.95 t/s` (**`-0.24%`**) | `4/4` PASS · **`4/4` BF16 oracle** (`cos 0.9945–0.9985`, `20/20` greedy) · `0` Hanzi |
| **Chip 3** (`:8014`, `6-7,14-15`) | **MiniMax-H3 `p150-opt`** (`1×1` Docker `--device /dev/tenstorrent/3`, 22-entry `11×10` LoFi/HiFi2 matmul table) | `coresident=1`, precomputed AdaLN, host text encoder | **`315.9–381.0 TFLOP/s` LoFi DiT** · `1344×768×73f` `NFE=4` `t2va` **`63.06 s`** server (`-21.8%` vs `80.6 s` stock) · `512×320×17f` `3.12 s` | `63.22 s -> 64.40 s` wall (**`+0.14%`** on-chip DiT denoise) | Full `1344×768×73f` MP4 + 32 kHz audio (`854 KB`) PASS |

---

## 3. 64-Second 4-Chip Simultaneous Full-Load Verification

Verified live in [`studio_4x1_sustained_73f_burst_receipt.json`](./receipts/studio_4x1_sustained_73f_burst_receipt.json) and [`studio_4x1_full_receipt.json`](./receipts/studio_4x1_full_receipt.json):

- **Overlap Ratio**: **`1.000`** (`64.403 s` continuous 4-chip simultaneous execution across Chips 0, 1, 2, and 3).
- **Combined Simultaneous Output**: **`274.88 tok/s` aggregate LLM decode** (`Muse 31.46 + Qwen4 98.47 + MiniCPM5 144.95 tok/s`, `12,480` tokens generated) **PLUS** a complete **`1344×768×73f` `t2va` video+audio generation** (`64.22 s` server, `denoise 44.70 s`, `vae 15.86 s`, `audio 1.17 s`, `mux 1.32 s`).
- **Cross-Chip Contention**: **`0.13%–0.24%`** across all 3 LLMs and **`+0.14%`** on Chip 3 DiT denoising (`1.9%` wall incl. CPU mux), clearing the `< 5.0%` isolation gate by over **20×**.
- **Thermal, Power & Quality**: Peak die temperature **`50.98°C`** (`chip0 38.74°C`, `chip1 43.03°C`, `chip2 38.29°C`, `chip3 50.98°C`; `34°C` below `85.0°C` cap), peak 4-ASIC power **`442 W`** (`69 / 62 / 59 / 252 W`), **`12/12` quality checks PASS**, **`0` KO Hanzi**, **`0` errors**.
- **Mode Switching**: Toggle cleanly between 4-chip flagship `Hy4.1-flash 220B V4` (`flagship-220b`) and 4× 1-chip Studio (`studio-4x1`) with zero weight repacking via `qb2-mode`.

---

## 4. Sanitized Receipts (`receipts/`, 7 JSON Files)

- [`studio_4x1_full_receipt.json`](./receipts/studio_4x1_full_receipt.json) — Full 4-chip standalone baselines + `12/12` quality + `512×320×17f` 4-chip simultaneous run (`274.99 tok/s` agg LLM, `0.08%–0.23%` delta, `45.73°C` peak).
- [`studio_4x1_sustained_73f_burst_receipt.json`](./receipts/studio_4x1_sustained_73f_burst_receipt.json) — 64-second 4-chip simultaneous full-load (`overlap=1.000`, `274.88 tok/s` agg LLM + `1344×768×73f` MP4+audio, `0.13%–0.24%` LLM delta, `50.98°C` / `442 W`).
- [`chip0_standalone_receipt.json`](./receipts/chip0_standalone_receipt.json) — Chip 0 `Muse-Glimmer-1.5-30B-p150` standalone roofline & `4/4` quality receipt.
- [`verifier_chip1_standalone.json`](./receipts/verifier_chip1_standalone.json) — Chip 1 `Qwen4-35B-A3B` (`bh_hw_4.8bpw`, `960K`, `0` Hanzi LoRA, `280.7 t/s` code DF2) standalone receipt.
- [`verifier_chip2_standalone.json`](./receipts/verifier_chip2_standalone.json) — Chip 2 `MiniCPM5-15B-A2.5B` (from-scratch Zero-PCIe P150 FW, `145.3 t/s` HTTP SSE, `4/4` quality) standalone receipt.
- [`verifier_chip3_73f_standalone.json`](./receipts/verifier_chip3_73f_standalone.json) — Chip 3 `MiniMax-H3 p150-opt` `1344×768×73f` standalone receipt (`63.22 s` wall, `47.01°C`).
- [`anchor_bfp8_oracle_scored.json`](./receipts/anchor_bfp8_oracle_scored.json) — Chip 2 `MiniCPM5-15B` pure BF16 oracle verification (`4/4` top-1 match, `cos 0.9945–0.9985`, `20/20` greedy exact).
