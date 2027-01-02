[English (Default)](../../README.md) | [한국어](../ko/README.md) | **日本語** | [中文](../zh/README.md)

# `tt-notes` — Tenstorrent QuietBox Blackhole (QB2) ベンチマーク・構成・モデルハブ

**Tenstorrent QuietBox Blackhole（QB2 — 2× P300c、4 Blackhole ダイ、480 Tensix コア、128 GB GDDR6）** 実シリコン上のベンチマーク、ベアメタル／TTNN 最適化ノート、検証済み JSON レシートをまとめたリポジトリです。

新しい Tenstorrent / QB2 モデルを独立したハブ `README.md`・Hugging Face リンク・ログ・レポート・生シリコンレシートとともに拡張できるよう、**モデル別ルート構成（`models/<model>/`）** を採用しています。

---

## インタラクティブ・ハードウェア観測所 & 技術リファレンス

- **[QuietBox 2 インタラクティブ・ハードウェア＆4 モデルシミュレータ（ライブ Web）](https://tech.overtimeworks.kr/qb2/?lang=ja)** — 4 段階ズームアニメーション（シャーシ・液冷 → 4 モデルフロー → `17×12` NoC → Tensix 5-RISC-V）とルーフライン・1M プレイグラウンド
- **[QuietBox 2 完全 6 層ハードウェア徹底解剖（日本語）](./qb2-complete-hardware-analysis.md)** · [English (Default)](../../hardware/qb2-complete-hardware-analysis.md)
- **[数学的基礎およびベアメタル工学実装ガイド（日本語）](./math_and_engineering_guide.md)** · [English (Default)](../../docs/math_and_engineering_guide.md)
  - Blackhole ルーフライン物理モデルと `TP=4` 対 `DP=4` トポロジ証明
  - ハードウェアネイティブ `BFP2_b`/`BFP4_b`/`BFP8_b`、非一様 GSQ-RCO 量子化およびゼロ二重量子化（Zero Double-Quantization）
  - Zero-PCIe 単一ドアベル永続実行と 8 リンク Ethernet リング `BFP8_b` All-Reduce
  - ロスレス投機的デコード（Speculative Decoding）の厳密証明、Tree-DFlash-2 および Prompt Lookup（PLD）
  - 1M コンテキスト Attention と $O(T^2)$ インデクサ壁の突破（`tt-lab` Min-Heap/`strip_max` および `bh-gsq-tp4` M9→M12）
  - 階層的 Prefix KV キャッシュ、プリエンプティブ `SmartScheduler`、0-VRAM CPU Vision サイドカー、DiT 精度最適化、シリコン安全不変条件

- **[Blackhole ネイティブ GSQ-RCO の数理・ハードウェア原理および 100% QB2 単独クロスアーキテクチャ検証 (English)](../../models/minicpm5-15b-a2.5b/reports/minicpm5_standalone_qb2_gsq_rco_report.md)** — RL 不使用の Rate-Distortion + MCKP 原理（NVIDIA GPU・ISTA 不使用）、`Qwen4-35B-A3B` 対 `MiniCPM5-15B-A2.5B` 因果比較、および 4× Blackhole P300c 実シリコン検証（`PPL R² = 0.99992`、`KL R² = 0.99984`）。
- **[自動 Blackhole ネイティブ GSQ-RCO 探索ツール (`tools/blackhole-gsq-rco-auto/`)](../../tools/blackhole-gsq-rco-auto/README.md)** — 任意の Hugging Face モデル向けインストール可能 CLI（`bh-rco-auto`）、bit-exact OpenMP C++20 6 フォーマット Blackhole 量子化器（NVIDIA 不要・Triton CUDA 任意）、実シリコン校正レイテンシモデル、厳密 Rate-Distortion MCKP ソルバおよび検証済み Qwen4 / MiniCPM5 割り当てプリセット。

---

## モデルルーター

| モデルファミリー | ローカルルート (English) | モダリティ | コンテキスト | 公開 HF パッケージ | QB2 シリコン最高検証結果 |
|---|---|---|---:|---:|---|
| **Hy4.1-flash (220B MoE)** | [models/hy4.1-flash-220b/](../../models/hy4.1-flash-220b/README.md) | Text + Vision | **2×256K** / 1M | 1 | **V4（`sweet_v3` 既定、`93.04 GiB`、`0 BFP2`）**: **平均 `119.6 t/s`（Python `181.6` / JSON `144.3` / 数学 `119.3`、BW `84.0%`）** · AR `62.6` · `B=2` **`209.7 t/s`** · `5/5 EXACT` · `32K/128K` `196/207 ms` · Vision `EXACT` · **V2（`sweet_v2`）**: AIME25 `100.0%` · GPQA `96.0%` · ARC-C `97.99%` · KMMLU `70.89% / 73.33%` |
| **QB2 4× 1チップ P150 スタジオ (`studio-4x1`)** | [models/qb2-studio-4x1/](../../models/qb2-studio-4x1/README.md) | 3× LLM + 動画・音声 | 256K–**1M** | 4× 1チップ | **64秒 4チップ同時フル負荷（`overlap=1.000`、干渉 `<0.25%`、`50.98°C` / `442 W`）**: **LLM 合計 `274.88 t/s`**（`Muse 30B` `92%` BW + `Qwen4 35B` `97.3%` LMHead / Code `280.7` + `MiniCPM5 15B` `147.4` B1 / **`900.2` B16**）+ **`MiniMax-H3` `1344×768×73f` `63.1 s`（`-21.8%`）** |
| **Muse-Glimmer-1.5-30B** | [models/muse-glimmer-1.5-30b/](../../models/muse-glimmer-1.5-30b/README.md) | Text + Vision / Video | 32K / **1M** | 2 | **KMMLU CoT `77.78%`**（`orig_rco_hq`、**`809.5 tok/s`**）· ピーク **`1,078.4 tok/s`**（`orig_bfp4`）· TTNN B=32 **`1,115.8 tok/s`** |
| **DeepSeek-V4.1-Flash-1214 (748.5B MoE)** | [models/deepseek-v4.1-flash-1214/](../../models/deepseek-v4.1-flash-1214/README.md) | Text + Vision | **1M** | 1 | **`116.2 avg / 150.9 peak tok/s`** · 100% GDDR6（`123 GiB`、CPU Expert `0`）· 1M Warm **`129 ms`** · 1M Needle **4/4** |
| **Qwen4-35B-A3B** | [models/qwen4-35b-a3b/](../../models/qwen4-35b-a3b/README.md) | Text + Vision | 32K–**1M** | 4 | **`448.2 avg / 668.8 peak tok/s`**（`tt-lab` `IQ3_XXS`）· 1M Cold **`58.35s`** / Warm **`1.83s`** · GSM8K **98–99%** · Phase C 実シリコン検証: **`bh_hw_4.8` ピーク `511.7 tok/s`**（`R²=0.9995`、ISTA 比 実 KL `-27.36%`） |
| **MiniCPM5-15B-A2.5B** | [models/minicpm5-15b-a2.5b/](../../models/minicpm5-15b-a2.5b/README.md) | Text (MoE 検証) | 100% QB2 単独 | — *(研究)* | **NVIDIA・ISTA 0% · 全 6 実 HW フォーマット**: `PPL R²=0.99992` · `KL R²=0.99984` · `bh_hw_4.8` **`-80.8%` KL** & 実 `BH-IQ3` 比 **`4.19×`** · `bh_mem_3.5` **`-69.98%` KL & 韓国語 PPL `36.6×` 改善** |
| **MiniMax-H3** | [models/minimax-h3/](../../models/minimax-h3/README.md) | Video + Audio DiT | `1344×768` · ≤739f | 1 | Warm **`48.89s`（`1.58×`）** · Cold **`48.98s`（`2.15×`）** · 起動 `101.3s` · 連結 I2V `370f` & `ref2va` |
| *新規モデル追加* | [models/_template/](../../models/_template/README.md) | — | — | — | 今後の Tenstorrent QB2 モデル用テンプレート |

---

## Tenstorrent / QB2 Hugging Face 全カタログ（`yunsooJ`）

[`huggingface.co/yunsooJ`](https://huggingface.co/yunsooJ) に公開されている Tenstorrent QuietBox Blackhole（`p300x2` / 4× Blackhole P300c）全 **9** リポジトリ:

| # | Hugging Face リポジトリ | モデルルート | ランタイム / 種別 | 精度・主な機能 | 更新日 |
|---:|---|---|---|---|---|
| 1 | [yunsooJ/hy4.1-flash-220b-gsq-rco-qb2](https://huggingface.co/yunsooJ/hy4.1-flash-220b-gsq-rco-qb2) | [hy4.1-flash-220b](../../models/hy4.1-flash-220b/README.md) | `bh-hy4-v4` Zero-PCIe C++20（`http-server`、schema 5.1、カタログ掲載、`fa5745b`） | V4 既定 `orig_rco_hq_sweet_v3`（`93.04 GiB`、`0 BFP2`、デュアル `2×256K`、1 ドアベル Engram & DFly2.1、平均 `119.6` / Python `181.6` / `B=2` `209.7 t/s`、Vision `EXACT`）+ 選択式 `sweet_v2` | 2027-01-02 |
| 2 | [yunsooJ/muse-glimmer-1.5-30b-qb2](https://huggingface.co/yunsooJ/muse-glimmer-1.5-30b-qb2) | [muse-glimmer-1.5-30b](../../models/muse-glimmer-1.5-30b/README.md) | `bh-muse-1k` Zero-PCIe C++20（`http-server`、schema 5.1） | オリジナル BF16 → `orig_rco_hq`（`5.51 GB/die`）、`orig_bfp4`（`4.20 GB/die`）、DFlash-2、0-VRAM Vision | 2026-12-28 |
| 3 | [yunsooJ/muse-glimmer-1.5-30b-tenstorrent-uncensored-qb2](https://huggingface.co/yunsooJ/muse-glimmer-1.5-30b-tenstorrent-uncensored-qb2) | [muse-glimmer-1.5-30b](../../models/muse-glimmer-1.5-30b/README.md) | `vllm-plugin` / TTNN 4-Chip（schema 5.1） | `multi-agent-256k`（`2.36M` KV）& `long-context-1m`、Banked DFlash-2、画像・動画 Vision | 2026-12-28 |
| 4 | [yunsooJ/DeepSeek-V4.1-Flash-1214-GSQ-RCO-QB2](https://huggingface.co/yunsooJ/DeepSeek-V4.1-Flash-1214-GSQ-RCO-QB2) | [deepseek-v4.1-flash-1214](../../models/deepseek-v4.1-flash-1214/README.md) | `bh-gsq-tp4` v6.2（`http-server`、schema 5.1） | 748.5B MoE `IQ1_M`（`123 GiB`）+ Engram `IQ4_NL` + DSpark-3 `MXFP4` + `mmproj-Q8_0`、1M + Smart Queue | 2026-12-26 |
| 5 | [yunsooJ/Qwen4-35B-A3B-SC117-GSQ-RCO-QB2](https://huggingface.co/yunsooJ/Qwen4-35B-A3B-SC117-GSQ-RCO-QB2) | [qwen4-35b-a3b](../../models/qwen4-35b-a3b/README.md) | `tt-lab`（`b1-extreme`、`http-server`、schema 5.1） | SC117 `IQ3_XXS` + Multilingual-Fix LoRA v3.2、1M Cold `58.35s` / Warm `1.83s`、Native Vision | 2026-12-13 |
| 6 | [yunsooJ/Qwen4-35B-A3B-SC117-BF16-F3-QB2](https://huggingface.co/yunsooJ/Qwen4-35B-A3B-SC117-BF16-F3-QB2) | [qwen4-35b-a3b](../../models/qwen4-35b-a3b/README.md) | `tt-lab`（`http-server`、schema 5.1） | ロスレス BF16 + P3-LoRA + LoRA v3.2、F3 HiFi2 + DFlash-2 `--lm-head bf16`、1M + 0-MiB Vision | 2026-12-13 |
| 7 | [yunsooJ/Qwen4-35B-A3B-FP8](https://huggingface.co/yunsooJ/Qwen4-35B-A3B-FP8) | [qwen4-35b-a3b](../../models/qwen4-35b-a3b/README.md) | `tt-metal` / TTNN（`http-server`） | FP8（`60.2 GB`）、`96/96` BF16 bit-exact ゲート、MTP-4 最大 `121.2 tok/s`、32K/256K/1M | 2026-12-06 |
| 8 | [yunsooJ/qwen4-35b-a3b-tenstorrent-qb2](https://huggingface.co/yunsooJ/qwen4-35b-a3b-tenstorrent-qb2) | [qwen4-35b-a3b](../../models/qwen4-35b-a3b/README.md) | `vLLM 0.31.0` + カスタム C++ Tensix カーネル | 30× GDN `ttnn.generic_op` + B3 Sparse 1M（`213.94 tok/s` ピーク、`B=32 759.4 tok/s`） | 2026-12-04 |
| 9 | [yunsooJ/minimax-h3-tenstorrent-qb2-opt](https://huggingface.co/yunsooJ/minimax-h3-tenstorrent-qb2-opt) | [minimax-h3](../../models/minimax-h3/README.md) | `tt-metal` / `tt-dit`（Arm I Champion） | `1344×768` DiT LoFi + HiFi2 SDPA、4 モデル常駐（`75.7 GB` キャッシュ）、`t2va`/`fl2va`/`ref2va` | 2026-12-03 |

---

## クロスモデル・シリコンベンチマーク概要

統合詳細レポート: [benchmarks/QB2_Hy4_and_Qwen4_GSQ_RCO_Report_2027-01-01.md](../../benchmarks/QB2_Hy4_and_Qwen4_GSQ_RCO_Report_2027-01-01.md) · [benchmarks/QB2_Unified_Benchmark_Report_2026-12-29.md](../../benchmarks/QB2_Unified_Benchmark_Report_2026-12-29.md)

| モデル | プリセット / エンジン | ダイ毎メモリ | デコード / ピーク | プリフィル / TTFT | 精度・品質ゲート |
|---|---|---:|---|---|---|
| **Hy4.1-flash (220B MoE)** *(V4 稼働)* | `bh-hy4-v4` `orig_rco_hq_sweet_v3` | **23.26 GiB**（`2×256K`+`embed` `31.75 GiB/die`） | **平均 `119.6` / Py `181.6` / `B=2` `209.7`**（AR `62.6`、BW `84.0%`） | `32K/128K` Warm **`196 / 207 ms`**（`118 / 114 t/s`）· `256K` `350 ms / 1.01 s` | **`5/5 EXACT` · 数学 `10/10` · Py `6/6` · Vision `EXACT`** · `0` 漢字 · `39.57°C / 251 W` |
| **Hy4.1-flash (220B MoE)** *(V2 プリセット)* | `bh-hy4` `orig_rco_hq_sweet_v2` | **26.92 GiB**（`1×128K` KV 込 `114.42 GiB`） | **`85.5 avg / 123.8 peak tok/s`**（`B=1` `5L DFly2.1`） | 4K/32K/128K Warm **`0.38 / 0.62 / 1.77 s`** | **AIME25 `100%` · GPQA `96%` · ARC-C `97.99%`** · KMMLU Direct `70.89%` / HARD CoT `73.33%` |
| **QB2 4× 1チップ スタジオ (`studio-4x1`)** | 4× P150 相当（`Muse` + `Qwen4` + `MiniCPM5` + `MiniMax-H3`） | `18.5 / 19.3 / 8.2 / 31.9 GiB`（各 1 チップ） | **LLM 合計 `274.88 t/s`**（`CPM5` B16 `900.2` · `Q4` Code `280.7`）+ **`63.1 s` 73f DiT** | 4チップ干渉 LLM `<0.25%` · DiT `+0.14%` | **品質 `12/12` · 漢字 `0` · `CPM5` オラクル `4/4`** · `50.98°C / 442 W` |
| **Muse-Glimmer-1.5-30B** | `bh-muse-1k` `orig_rco_hq` | **5.51 GB** | `81–156` B=1 · **`809.5 tok/s`** B=2 PLD | `52.2 ms` TTFT | **KMMLU CoT `77.78%`**（`350/450`）· KO_20 `75.0%` · 0-VRAM Vision |
| **Muse-Glimmer-1.5-30B** | `bh-muse-1k` `orig_bfp4` | **4.20 GB** | `87–175` B=1 · **`1,078.4 tok/s`** B=2 ピーク | `~50 ms` TTFT | KMMLU CoT `73.11%` · 100% ロスレス検証 |
| **Muse-Glimmer-1.5-30B** | `vllm-plugin` `multi-agent-256k` / `1m` | 14.86 GB KV | `102.9–205.2` B=1 · **`1,115.8 tok/s`** B=32 | `163.7 ms`（13K warm） | 64K Needle 100% · OpenCode `95/100` · Video 3-Scene `2.38s` |
| **DeepSeek-V4.1-Flash-1214** | `bh-gsq-tp4` v6.2 `IQ1_M` | ~30.8 GB（計 `123 GiB`） | **`116.2 avg / 150.9 peak tok/s`** | 64K `62s` · **1M Warm `129 ms`** | **1M Needle 4/4** · Core-7 `7/7` · 0-VRAM Vision `1.80s` |
| **Qwen4-35B-A3B** | `tt-lab` `bh_hw_4.8`（Phase C 純粋 BF16） | `6.20 GiB`（計 `24.78 GiB`） | **`280.1 B=1` · `511.7 tok/s` ピーク DFlash-2** | ピーク `12.55 ms/pass`（`38.8°C`） | シミュレーション対実測 **`R²=0.9995`** · **`PPL 3.979`** · ISTA 比 実 KL `-27.36%` |
| **Qwen4-35B-A3B** | `tt-lab` `SC117-GSQ-RCO`（`IQ3_XXS`） | ~4.5 GB experts | **`448.2 avg / 668.8 peak tok/s`** | **1M Cold `58.35s`** · **Warm `1.83s`** | **GSM8K 98–99%** · Vision 5/5 · 16 並列 HTTP 200 |
| **Qwen4-35B-A3B** | `tt-lab` `SC117-BF16-F3`（`BF16`） | `2.6 GB/ch` | **`453.1 tok/s`**（Python DFlash-2 BF16） | 1M コンテキスト収容 | ロスレス BF16 + P3-LoRA + Multilingual-Fix v3.2 |
| **MiniCPM5-15B-A2.5B** *(単独検証)* | `bh-hy4` FW `bh_hw_4.8`（NVIDIA・ISTA 0%） | `2.08 GiB`（計 `8.33 GiB`） | **`73.8 avg / 80.0 peak tok/s`**（実 `BH-IQ3` 比 `4.19×`） | ピーク `37.65°C` · 新規 FW `0` | **`PPL R²=0.99992` · `KL R²=0.99984`** · 均一比 **`-80.8%` KL** · `bh_mem_3.5` **韓国語 PPL `36.6×` 改善** |
| **MiniMax-H3 (Video DiT)** | `tt-dit` Arm I（`1344×768`、4-step） | `75.7 GB` キャッシュ | Warm **`48.89s`**（`1.58×`） | Cold **`48.98s`**（`2.15×`）· 起動 `101.3s` | `fl2va` PSNR `34.23 dB` / PCC `0.9975` · 最大 `739f` Zero-OOM |

---

## ハードウェア構成・運用

- [hardware/qb2-setup.md](../../hardware/qb2-setup.md) — QuietBox Blackhole（`2× P300c`）トポロジ、`tt-smi -r 0,1,2,3` リセット手順、`tt-model-manager` デプロイ、systemd サービス構成および温度目標。

---

## ライセンス

- **リポジトリ文書・構成ガイド・ベンチマークログおよびレシート**: Tenstorrent `tt-metal` / `tt-model-manager` エコシステムに準拠し、**Apache License 2.0**（[LICENSE](../../LICENSE)）の下で提供されます。
- **参照モデル・重みおよび Hugging Face パッケージ**: 本リポジトリはモデル重みを再配布しません。参照される各モデルおよび Hugging Face ランタイムパッケージは、**各アップストリームモデルのライセンス**（Tencent Hy License v1.0、Muse-Glimmer / Meta、DeepSeek、Qwen、MiniMax、ISTA-DASLab 等）に従います。
