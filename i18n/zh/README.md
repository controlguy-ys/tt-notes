[English (Default)](../../README.md) | [한국어](../ko/README.md) | [日本語](../ja/README.md) | **中文**

# `tt-notes` — Tenstorrent QuietBox Blackhole (QB2) 基准测试、硬件配置与模型中心

本仓库收录在 **Tenstorrent QuietBox Blackhole（QB2 — 2× P300c、4 颗 Blackhole 芯片、480 个 Tensix 核心、128 GB GDDR6）** 真实芯片上测得的基准测试、裸机与 TTNN 优化笔记以及经验证的 JSON 原始凭据。

仓库采用**按模型路由（`models/<model>/`）**的模块化结构，便于未来接入更多 Tenstorrent / QB2 模型，每个模型均拥有独立的主页 `README.md`、Hugging Face 链接、工程日志、报告与原始硅片凭据。

---

## 交互式硬件观测台与深度技术指南

- **[QuietBox 2 交互式硬件与 4 模型仿真观测台（在线体验）](https://tech.overtimeworks.kr/qb2/?lang=zh)** — 4 级缩放动画（机箱液冷 → 4 模型数据流 → `17×12` NoC → Tensix 5-RISC-V）与 Roofline / 1M 数学实验室
- **[QuietBox 2 全栈 6 层硬件深度解剖（中文）](./qb2-complete-hardware-analysis.md)** · [English (Default)](../../hardware/qb2-complete-hardware-analysis.md)
- **[数学基础与裸机工程实现指南（中文）](./math_and_engineering_guide.md)** · [English (Default)](../../docs/math_and_engineering_guide.md)
  - Blackhole Roofline 物理边界与 `TP=4` 对比 `DP=4` 并行拓扑证明
  - 硬件原生 `BFP2_b`/`BFP4_b`/`BFP8_b`、非均匀 GSQ-RCO 量化及零双重量化（Zero Double-Quantization）
  - Zero-PCIe 单门铃常驻执行与 8 链路 Ethernet 环形 `BFP8_b` All-Reduce
  - 无损投机解码（Speculative Decoding）数学证明、Tree-DFlash-2 与 Prompt Lookup（PLD）
  - 1M 上下文注意力与突破 $O(T^2)$ 索引器瓶颈（`tt-lab` Min-Heap/`strip_max` 与 `bh-gsq-tp4` M9→M12）
  - 分级 Prefix KV 缓存、抢占式 `SmartScheduler`、0-VRAM CPU 视觉旁路、DiT 混合精度优化与硅片安全不变量

- **[Blackhole 原生 GSQ-RCO 数学与硬件原理及 100% QB2 独立跨架构验证 (English)](../../models/minicpm5-15b-a2.5b/reports/minicpm5_standalone_qb2_gsq_rco_report.md)** — 无 RL 的 Rate-Distortion + MCKP 理论（零 NVIDIA GPU、零 ISTA）、`Qwen4-35B-A3B` 与 `MiniCPM5-15B-A2.5B` 因果消融及 4× Blackhole P300c 实测验证（`PPL R² = 0.99992`、`KL R² = 0.99984`）。
- **[自动 Blackhole 原生 GSQ-RCO 混合精度探索工具 (`tools/blackhole-gsq-rco-auto/`)](../../tools/blackhole-gsq-rco-auto/README.md)** — 面向任意 Hugging Face 模型的可安装 CLI（`bh-rco-auto`）、逐位精确 OpenMP C++20 6 格式 Blackhole 量化器（零 NVIDIA 依赖、可选 Triton CUDA）、硅片标定延迟模型、精确 Rate-Distortion MCKP 求解器及经验证的 Qwen4 / MiniCPM5 分配预设。

---

## 模型路由表

| 模型系列 | 本地路由 (English) | 模态 | 上下文 | 已发布 HF 包 | QB2 实测最佳成绩 |
|---|---|---|---:|---:|---|
| **Hy4.1-flash (220B MoE)** | [models/hy4.1-flash-220b/](../../models/hy4.1-flash-220b/README.md) | 文本 + 视觉 | **2×256K** / 1M | 1 | **V4（`sweet_v3` 默认，`93.04 GiB`，`0 BFP2`）**：**均值 `119.6 t/s`（Python `181.6` / JSON `144.3` / 数学 `119.3`，带宽 `84.0%`）** · AR `62.6` · `B=2` **`209.7 t/s`** · `5/5 EXACT` · `32K/128K` `196/207 ms` · 视觉 `EXACT` · **V2（`sweet_v2`）**：AIME25 `100.0%` · GPQA `96.0%` · ARC-C `97.99%` · KMMLU `70.89% / 73.33%` |
| **QB2 4× 单芯 P150 工作室 (`studio-4x1`)** | [models/qb2-studio-4x1/](../../models/qb2-studio-4x1/README.md) | 3× LLM + 视频音频 | 256K–**1M** | 4× 单芯 | **64 秒 4 芯全负载（`overlap=1.000`，干扰 `<0.25%`，`50.98°C` / `442 W`）**：**LLM 聚合 `274.88 t/s`**（`Muse 30B` `92%` BW + `Qwen4 35B` `97.3%` LMHead / Code `280.7` + `MiniCPM5 15B` `147.4` B1 / **`900.2` B16**）+ **`MiniMax-H3` `1344×768×73f` `63.1 s`（`-21.8%`）** |
| **Muse-Glimmer-1.5-30B** | [models/muse-glimmer-1.5-30b/](../../models/muse-glimmer-1.5-30b/README.md) | 文本 + 视觉 / 视频 | 32K / **1M** | 2 | **KMMLU CoT `77.78%`**（`orig_rco_hq`，**`809.5 tok/s`**）· 峰值 **`1,078.4 tok/s`**（`orig_bfp4`）· TTNN B=32 **`1,115.8 tok/s`** |
| **DeepSeek-V4.1-Flash-1214 (748.5B MoE)** | [models/deepseek-v4.1-flash-1214/](../../models/deepseek-v4.1-flash-1214/README.md) | 文本 + 视觉 | **1M** | 1 | **`116.2 avg / 150.9 peak tok/s`** · 100% GDDR6（`123 GiB`，`0` CPU 专家）· 1M Warm **`129 ms`** · 1M Needle **4/4** |
| **Qwen4-35B-A3B** | [models/qwen4-35b-a3b/](../../models/qwen4-35b-a3b/README.md) | 文本 + 视觉 | 32K–**1M** | 4 | **`448.2 avg / 668.8 peak tok/s`**（`tt-lab` `IQ3_XXS`）· 1M Cold **`58.35s`** / Warm **`1.83s`** · GSM8K **98–99%** · Phase C 实芯片验证：**`bh_hw_4.8` 峰值 `511.7 tok/s`**（`R²=0.9995`，较 ISTA 实测 KL `-27.36%`） |
| **MiniCPM5-15B-A2.5B** | [models/minicpm5-15b-a2.5b/](../../models/minicpm5-15b-a2.5b/README.md) | 文本（MoE 验证） | 100% QB2 独立 | — *(研究)* | **零 NVIDIA · 零 ISTA · 全 6 种真实硬件格式**：`PPL R²=0.99992` · `KL R²=0.99984` · `bh_hw_4.8` **`-80.8%` KL** 且较实 `BH-IQ3` 快 **`4.19×`** · `bh_mem_3.5` **`-69.98%` KL 且韩语 PPL 改善 `36.6×`** |
| **MiniMax-H3** | [models/minimax-h3/](../../models/minimax-h3/README.md) | 视频 + 音频 DiT | `1344×768` · ≤739f | 1 | Warm **`48.89s`（`1.58×`）** · Cold **`48.98s`（`2.15×`）** · 启动 `101.3s` · 链式 I2V `370f` & `ref2va` |
| *新增模型* | [models/_template/](../../models/_template/README.md) | — | — | — | 面向后续 Tenstorrent QB2 模型的标准模板 |

---

## Tenstorrent / QB2 Hugging Face 完整目录（`yunsooJ`）

[`huggingface.co/yunsooJ`](https://huggingface.co/yunsooJ) 下全部 **9** 个面向 Tenstorrent QuietBox Blackhole（`p300x2` / 4× Blackhole P300c）的公开仓库：

| # | Hugging Face 仓库 | 模型路由 | 运行时 / 类型 | 精度与核心特性 | 更新日期 |
|---:|---|---|---|---|---|
| 1 | [yunsooJ/hy4.1-flash-220b-gsq-rco-qb2](https://huggingface.co/yunsooJ/hy4.1-flash-220b-gsq-rco-qb2) | [hy4.1-flash-220b](../../models/hy4.1-flash-220b/README.md) | `bh-hy4-v4` Zero-PCIe C++20（`http-server`, schema 5.1, 目录收录, `fa5745b`） | V4 默认 `orig_rco_hq_sweet_v3`（`93.04 GiB`，`0 BFP2`，双槽 `2×256K`，单门铃 Engram 与 DFly2.1，均值 `119.6` / Python `181.6` / `B=2` `209.7 t/s`，视觉 `EXACT`）+ 可选 `sweet_v2` | 2027-01-02 |
| 2 | [yunsooJ/muse-glimmer-1.5-30b-qb2](https://huggingface.co/yunsooJ/muse-glimmer-1.5-30b-qb2) | [muse-glimmer-1.5-30b](../../models/muse-glimmer-1.5-30b/README.md) | `bh-muse-1k` Zero-PCIe C++20（`http-server`, schema 5.1） | 原始 BF16 → `orig_rco_hq`（`5.51 GB/die`）、`orig_bfp4`（`4.20 GB/die`）、DFlash-2、0-VRAM 视觉 | 2026-12-28 |
| 3 | [yunsooJ/muse-glimmer-1.5-30b-tenstorrent-uncensored-qb2](https://huggingface.co/yunsooJ/muse-glimmer-1.5-30b-tenstorrent-uncensored-qb2) | [muse-glimmer-1.5-30b](../../models/muse-glimmer-1.5-30b/README.md) | `vllm-plugin` / TTNN 4-Chip（schema 5.1） | `multi-agent-256k`（`2.36M` KV）与 `long-context-1m`、Banked DFlash-2、图像与视频理解 | 2026-12-28 |
| 4 | [yunsooJ/DeepSeek-V4.1-Flash-1214-GSQ-RCO-QB2](https://huggingface.co/yunsooJ/DeepSeek-V4.1-Flash-1214-GSQ-RCO-QB2) | [deepseek-v4.1-flash-1214](../../models/deepseek-v4.1-flash-1214/README.md) | `bh-gsq-tp4` v6.2（`http-server`, schema 5.1） | 748.5B MoE `IQ1_M`（`123 GiB`）+ Engram `IQ4_NL` + DSpark-3 `MXFP4` + `mmproj-Q8_0`，1M + Smart Queue | 2026-12-26 |
| 5 | [yunsooJ/Qwen4-35B-A3B-SC117-GSQ-RCO-QB2](https://huggingface.co/yunsooJ/Qwen4-35B-A3B-SC117-GSQ-RCO-QB2) | [qwen4-35b-a3b](../../models/qwen4-35b-a3b/README.md) | `tt-lab`（`b1-extreme`, `http-server`, schema 5.1） | SC117 `IQ3_XXS` + Multilingual-Fix LoRA v3.2，1M Cold `58.35s` / Warm `1.83s`，原生视觉 | 2026-12-13 |
| 6 | [yunsooJ/Qwen4-35B-A3B-SC117-BF16-F3-QB2](https://huggingface.co/yunsooJ/Qwen4-35B-A3B-SC117-BF16-F3-QB2) | [qwen4-35b-a3b](../../models/qwen4-35b-a3b/README.md) | `tt-lab`（`http-server`, schema 5.1） | 无损 BF16 + P3-LoRA + LoRA v3.2，F3 HiFi2 + DFlash-2 `--lm-head bf16`，1M + 0-MiB 视觉 | 2026-12-13 |
| 7 | [yunsooJ/Qwen4-35B-A3B-FP8](https://huggingface.co/yunsooJ/Qwen4-35B-A3B-FP8) | [qwen4-35b-a3b](../../models/qwen4-35b-a3b/README.md) | `tt-metal` / TTNN（`http-server`） | FP8（`60.2 GB`），`96/96` BF16 逐位一致门控，MTP-4 最高 `121.2 tok/s`，32K/256K/1M | 2026-12-06 |
| 8 | [yunsooJ/qwen4-35b-a3b-tenstorrent-qb2](https://huggingface.co/yunsooJ/qwen4-35b-a3b-tenstorrent-qb2) | [qwen4-35b-a3b](../../models/qwen4-35b-a3b/README.md) | `vLLM 0.31.0` + 自定义 C++ Tensix 算子 | 30× GDN `ttnn.generic_op` + B3 Sparse 1M（峰值 `213.94 tok/s`，`B=32 759.4 tok/s`） | 2026-12-04 |
| 9 | [yunsooJ/minimax-h3-tenstorrent-qb2-opt](https://huggingface.co/yunsooJ/minimax-h3-tenstorrent-qb2-opt) | [minimax-h3](../../models/minimax-h3/README.md) | `tt-metal` / `tt-dit`（Arm I Champion） | `1344×768` DiT LoFi + HiFi2 SDPA，4 模型常驻（`75.7 GB` 缓存），`t2va`/`fl2va`/`ref2va` | 2026-12-03 |

---

## 跨模型硅片基准汇总

完整跨模型报告：[benchmarks/QB2_Hy4_and_Qwen4_GSQ_RCO_Report_2027-01-01.md](../../benchmarks/QB2_Hy4_and_Qwen4_GSQ_RCO_Report_2027-01-01.md) · [benchmarks/QB2_Unified_Benchmark_Report_2026-12-29.md](../../benchmarks/QB2_Unified_Benchmark_Report_2026-12-29.md)

| 模型 | 预设 / 引擎 | 单芯片显存 | 解码 / 峰值吞吐 | 预填充 / TTFT | 精度与质量门控 |
|---|---|---:|---|---|---|
| **Hy4.1-flash (220B MoE)** *(V4 在线)* | `bh-hy4-v4` `orig_rco_hq_sweet_v3` | **23.26 GiB**（含 `2×256K`+`embed` `31.75 GiB/芯`） | **均值 `119.6` / Py `181.6` / `B=2` `209.7`**（AR `62.6`，BW `84.0%`） | `32K/128K` 热启动 **`196 / 207 ms`**（`118 / 114 t/s`）· `256K` `350 ms / 1.01 s` | **`5/5 EXACT` · 数学 `10/10` · Py `6/6` · 视觉 `EXACT`** · 零汉字 · `39.57°C / 251 W` |
| **Hy4.1-flash (220B MoE)** *(V2 预设)* | `bh-hy4` `orig_rco_hq_sweet_v2` | **26.92 GiB**（含 `1×128K` KV 共 `114.42 GiB`） | **`85.5 avg / 123.8 peak tok/s`**（`B=1` `5L DFly2.1`） | 4K/32K/128K Warm **`0.38 / 0.62 / 1.77 s`** | **AIME25 `100%` · GPQA `96%` · ARC-C `97.99%`** · KMMLU Direct `70.89%` / HARD CoT `73.33%` |
| **QB2 4× 单芯工作室 (`studio-4x1`)** | 4× P150 同级（`Muse` + `Qwen4` + `MiniCPM5` + `MiniMax-H3`） | `18.5 / 19.3 / 8.2 / 31.9 GiB`（每芯 1 模型） | **LLM 聚合 `274.88 t/s`**（`CPM5` B16 `900.2` · `Q4` Code `280.7`）+ **`63.1 s` 73f DiT** | 4 芯干扰 LLM `<0.25%` · DiT `+0.14%` | **质量 `12/12` · 零汉字 · `CPM5` 校验 `4/4`** · `50.98°C / 442 W` |
| **Muse-Glimmer-1.5-30B** | `bh-muse-1k` `orig_rco_hq` | **5.51 GB** | `81–156` B=1 · **`809.5 tok/s`** B=2 PLD | `52.2 ms` TTFT | **KMMLU CoT `77.78%`**（`350/450`）· KO_20 `75.0%` · 0-VRAM 视觉 |
| **Muse-Glimmer-1.5-30B** | `bh-muse-1k` `orig_bfp4` | **4.20 GB** | `87–175` B=1 · **`1,078.4 tok/s`** B=2 峰值 | `~50 ms` TTFT | KMMLU CoT `73.11%` · 100% 无损校验 |
| **Muse-Glimmer-1.5-30B** | `vllm-plugin` `multi-agent-256k` / `1m` | 14.86 GB KV | `102.9–205.2` B=1 · **`1,115.8 tok/s`** B=32 | `163.7 ms`（13K warm） | 64K Needle 100% · OpenCode `95/100` · 视频 3 场景 `2.38s` |
| **DeepSeek-V4.1-Flash-1214** | `bh-gsq-tp4` v6.2 `IQ1_M` | ~30.8 GB（共 `123 GiB`） | **`116.2 avg / 150.9 peak tok/s`** | 64K `62s` · **1M Warm `129 ms`** | **1M Needle 4/4** · Core-7 `7/7` · 0-VRAM 视觉 `1.80s` |
| **Qwen4-35B-A3B** | `tt-lab` `bh_hw_4.8`（Phase C 纯 BF16） | `6.20 GiB`（共 `24.78 GiB`） | **`280.1 B=1` · `511.7 tok/s` 峰值 DFlash-2** | 峰值 `12.55 ms/pass`（`38.8°C`） | 仿真与实测 **`R²=0.9995`** · **`PPL 3.979`** · 较 ISTA 实测 KL `-27.36%` |
| **Qwen4-35B-A3B** | `tt-lab` `SC117-GSQ-RCO`（`IQ3_XXS`） | ~4.5 GB 专家 | **`448.2 avg / 668.8 peak tok/s`** | **1M Cold `58.35s`** · **Warm `1.83s`** | **GSM8K 98–99%** · 视觉 5/5 · 16 并发 HTTP 200 |
| **Qwen4-35B-A3B** | `tt-lab` `SC117-BF16-F3`（`BF16`） | `2.6 GB/ch` | **`453.1 tok/s`**（Python DFlash-2 BF16） | 完整 1M 上下文 | 无损 BF16 + P3-LoRA + Multilingual-Fix v3.2 |
| **MiniCPM5-15B-A2.5B** *(独立研究)* | `bh-hy4` FW `bh_hw_4.8`（零 NVIDIA/ISTA） | `2.08 GiB`（共 `8.33 GiB`） | **`73.8 avg / 80.0 peak tok/s`**（较实 `BH-IQ3` 快 `4.19×`） | 峰值 `37.65°C` · 零新 FW | **`PPL R²=0.99992` · `KL R²=0.99984`** · 较均匀 **`-80.8%` KL** · `bh_mem_3.5` **韩语 PPL 改善 `36.6×`** |
| **MiniMax-H3 (Video DiT)** | `tt-dit` Arm I（`1344×768`, 4-step） | `75.7 GB` 缓存 | Warm **`48.89s`**（`1.58×`） | Cold **`48.98s`**（`2.15×`）· 启动 `101.3s` | `fl2va` PSNR `34.23 dB` / PCC `0.9975` · 最高 `739f` 零 OOM |

---

## 硬件配置与运维

- [hardware/qb2-setup.md](../../hardware/qb2-setup.md) — QuietBox Blackhole（`2× P300c`）硬件拓扑、`tt-smi -r 0,1,2,3` 复位规范、`tt-model-manager` 部署、systemd 服务布局与温控目标。

---

## 许可证

- **本仓库文档、配置指南、基准日志与凭据**：采用 **Apache License 2.0**（见 [LICENSE](../../LICENSE)），与 Tenstorrent `tt-metal` / `tt-model-manager` 生态保持一致。
- **所引用的模型、权重与 Hugging Face 软件包**：本仓库不重新分发任何模型权重。所引用的各模型及 Hugging Face 运行时包均遵循**各自上游模型的许可证**（如 Tencent Hy License v1.0、Muse-Glimmer / Meta、DeepSeek、Qwen、MiniMax、ISTA-DASLab 等）。
