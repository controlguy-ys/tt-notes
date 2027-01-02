[English (Default)](../../README.md) | **한국어** | [日本語](../ja/README.md) | [中文](../zh/README.md)

# `tt-notes` — Tenstorrent QuietBox Blackhole (QB2) 벤치마크, 설정 및 모델 허브

**Tenstorrent QuietBox Blackhole (QB2 — 2× P300c, 4 Blackhole 다이, 480 Tensix 코어, 128 GB GDDR6)** 실리콘에서 직접 측정한 벤치마크, 베어메탈·TTNN 최적화 노트, 검증된 JSON 리시트를 정리한 저장소입니다.

새 Tenstorrent / QB2 모델이 추가될 때마다 독립된 허브 `README.md`, Hugging Face 링크, 로그, 리포트, 원본 실리콘 리시트를 깔끔하게 확장할 수 있도록 **모델별 라우트(`models/<model>/`)** 구조로 구성되어 있습니다.

---

## 인터랙티브 하드웨어 옵저버토리 및 심층 기술 문서

- **[QuietBox 2 인터랙티브 하드웨어 · 4-모델 시뮬레이터 (라이브 웹)](https://tech.overtimeworks.kr/qb2/?lang=ko)** — 4단계 줌 애니메이션(섀시·수랭 → 4-모델 플로우 → `17×12` NoC → Tensix 5-RISC-V) 및 루프라인·1M 수식 플레이그라운드
- **[QuietBox 2 전체 6-계층 하드웨어 심층 해부 (한국어)](./qb2-complete-hardware-analysis.md)** · [English (Default)](../../hardware/qb2-complete-hardware-analysis.md)
- **[수학적 기초 및 베어메탈 공학 구현 가이드 (한국어)](./math_and_engineering_guide.md)** · [English (Default)](../../docs/math_and_engineering_guide.md)
  - Blackhole 루프라인 물리학 및 `TP=4` vs `DP=4` 토폴로지 증명
  - 하드웨어 네이티브 `BFP2_b`/`BFP4_b`/`BFP8_b`, 비균일 GSQ-RCO 양자화 및 0-이중양자화(Zero Double-Quantization)
  - Zero-PCIe 단일 도어벨 파이프라인 및 8-링크 Ethernet 링 `BFP8_b` All-Reduce
  - 무손실 투기적 디코딩(Speculative Decoding) 증명, Tree-DFlash-2 및 Prompt Lookup (PLD)
  - 1M 컨텍스트 어텐션과 $O(T^2)$ 인덱서 병목 돌파 (`tt-lab` Min-Heap/`strip_max` + `bh-gsq-tp4` M9→M12)
  - 계층적 Prefix KV 캐시, 선점형 `SmartScheduler`, 0-VRAM CPU Vision 사이드카, DiT 정밀도 최적화 및 실리콘 안전 불변량

- **[Blackhole 네이티브 GSQ-RCO 수학·하드웨어 원리 및 100% QB2 단독 교차-아키텍처 실리콘 검증 (English)](../../models/minicpm5-15b-a2.5b/reports/minicpm5_standalone_qb2_gsq_rco_report.md)** — RL 없는 Rate-Distortion + MCKP 원리(NVIDIA GPU·ISTA 미사용), `Qwen4-35B-A3B` 대 `MiniCPM5-15B-A2.5B` Hyper-Connections 인과 검증 및 4× Blackhole P300c 실리콘 검증(`PPL R² = 0.99992`, `KL R² = 0.99984`).
- **[자동 Blackhole 네이티브 GSQ-RCO 탐색기 (`tools/blackhole-gsq-rco-auto/`)](../../tools/blackhole-gsq-rco-auto/README.md)** — 임의의 Hugging Face 모델용 설치형 CLI(`bh-rco-auto`), bit-exact OpenMP C++20 6-포맷 Blackhole 양자화기(NVIDIA GPU 불필요, Triton CUDA 선택), 실리콘 보정 지연 모델, 정확 Rate-Distortion MCKP 솔버 및 검증된 Qwen4·MiniCPM5 할당 프리셋.

---

## 모델 라우터

| 모델 패밀리 | 로컬 경로 (English) | 모달리티 | 컨텍스트 | 공개 HF 패키지 | QB2 실리콘 최고 검증 기록 |
|---|---|---|---:|---:|---|
| **Hy4.1-flash (220B MoE)** | [models/hy4.1-flash-220b/](../../models/hy4.1-flash-220b/README.md) | Text + Vision | **2×256K** / 1M | 1 | **V4 (`sweet_v3` 라이브 기본, `93.04 GiB`, `0 BFP2`)**: **평균 `119.6 t/s` (파이썬 `181.6` / JSON `144.3` / 수학 `119.3`, 유효 BW `84.0%`)** · AR `62.6` · `B=2` **`209.7 t/s`** · `5/5` 비트 일치 · `32K/128K` `196/207 ms` · 비전 일치 · **V2 (`sweet_v2`)**: AIME25 `100.0%` · GPQA `96.0%` · ARC-C `97.99%` · KMMLU `70.89% / 73.33%` |
| **QB2 4× 1칩 P150 스튜디오 (`studio-4x1`)** | [models/qb2-studio-4x1/](../../models/qb2-studio-4x1/README.md) | 3× LLM + 영상·오디오 | 256K–**1M** | 4× 1칩 | **64초 4칩 동시 풀로드 (`overlap=1.000`, 간섭 `<0.25%`, `50.98°C` / `442 W`)**: **합산 LLM `274.88 t/s`** (`Muse 30B` `92%` BW + `Qwen4 35B` LMHead `97.3%` / 코드 `280.7` + `MiniCPM5 15B` `147.4` B1 / **`900.2` B16**) + **`MiniMax-H3` `1344×768×73f` `63.1초` (`-21.8%`)** |
| **Muse-Glimmer-1.5-30B** | [models/muse-glimmer-1.5-30b/](../../models/muse-glimmer-1.5-30b/README.md) | Text + Vision / Video | 32K / **1M** | 2 | **KMMLU CoT `77.78%`** (`orig_rco_hq`, **`809.5 tok/s`**) · 최고 **`1,078.4 tok/s`** (`orig_bfp4`) · TTNN B=32 **`1,115.8 tok/s`** |
| **DeepSeek-V4.1-Flash-1214 (748.5B MoE)** | [models/deepseek-v4.1-flash-1214/](../../models/deepseek-v4.1-flash-1214/README.md) | Text + Vision | **1M** | 1 | **`116.2 avg / 150.9 peak tok/s`** · 100% GDDR6 (`123 GiB`, CPU Expert `0`) · 1M Warm **`129 ms`** · 1M Needle **4/4** |
| **Qwen4-35B-A3B** | [models/qwen4-35b-a3b/](../../models/qwen4-35b-a3b/README.md) | Text + Vision | 32K–**1M** | 4 | **`448.2 avg / 668.8 peak tok/s`** (`tt-lab` `IQ3_XXS`) · 1M Cold **`58.35s`** / Warm **`1.83s`** · GSM8K **98–99%** · Phase C 실리콘 검증: **`bh_hw_4.8` 피크 `511.7 tok/s`** (`R²=0.9995`, ISTA 대비 실 KL `-27.36%`) |
| **MiniCPM5-15B-A2.5B** | [models/minicpm5-15b-a2.5b/](../../models/minicpm5-15b-a2.5b/README.md) | Text (MoE 검증) | 100% QB2 단독 | — *(연구)* | **NVIDIA·ISTA 0% · 실 6포맷 검증**: `PPL R²=0.99992` · `KL R²=0.99984` · `bh_hw_4.8` **`-80.8%` KL** & 실 `BH-IQ3` 대비 **`4.19×`** · `bh_mem_3.5` **`-69.98%` KL & 한국어 PPL `36.6×` 개선** |
| **MiniMax-H3** | [models/minimax-h3/](../../models/minimax-h3/README.md) | Video + Audio DiT | `1344×768` · ≤739f | 1 | Warm **`48.89s` (`1.58×`)** · Cold **`48.98s` (`2.15×`)** · 부팅 `101.3s` · 연쇄 I2V `370f` & `ref2va` |
| *새 모델 추가* | [models/_template/](../../models/_template/README.md) | — | — | — | 향후 Tenstorrent QB2 모델 추가용 템플릿 |

---

## Tenstorrent / QB2 Hugging Face 전체 카탈로그 (`yunsooJ`)

[`huggingface.co/yunsooJ`](https://huggingface.co/yunsooJ)에 공개된 Tenstorrent QuietBox Blackhole (`p300x2` / 4× Blackhole P300c) 저장소 **9종 전체**:

| # | Hugging Face 저장소 | 모델 라우트 | 런타임 / 유형 | 정밀도 / 주요 기능 | 업데이트 |
|---:|---|---|---|---|---|
| 1 | [yunsooJ/hy4.1-flash-220b-gsq-rco-qb2](https://huggingface.co/yunsooJ/hy4.1-flash-220b-gsq-rco-qb2) | [hy4.1-flash-220b](../../models/hy4.1-flash-220b/README.md) | `bh-hy4-v4` Zero-PCIe C++20 (`http-server`, schema 5.1, 카탈로그 등재, `fa5745b`) | V4 기본 `orig_rco_hq_sweet_v3` (`93.04 GiB`, `0 BFP2`, 듀얼 `2×256K`, 단일 도어벨 Engram & DFly2.1, 평균 `119.6` / 파이썬 `181.6` / `B=2` `209.7 t/s`, 비전 일치) + 선택형 `sweet_v2` (4 프로파일) | 2027-01-02 |
| 2 | [yunsooJ/muse-glimmer-1.5-30b-qb2](https://huggingface.co/yunsooJ/muse-glimmer-1.5-30b-qb2) | [muse-glimmer-1.5-30b](../../models/muse-glimmer-1.5-30b/README.md) | `bh-muse-1k` Zero-PCIe C++20 (`http-server`, schema 5.1) | 원본 BF16 → `orig_rco_hq` (`5.51 GB/die`), `orig_bfp4` (`4.20 GB/die`), DFlash-2, 0-VRAM Vision | 2026-12-28 |
| 3 | [yunsooJ/muse-glimmer-1.5-30b-tenstorrent-uncensored-qb2](https://huggingface.co/yunsooJ/muse-glimmer-1.5-30b-tenstorrent-uncensored-qb2) | [muse-glimmer-1.5-30b](../../models/muse-glimmer-1.5-30b/README.md) | `vllm-plugin` / TTNN 4-Chip (schema 5.1) | `multi-agent-256k` (`2.36M` KV) & `long-context-1m`, Banked DFlash-2, 이미지 & 비디오 Vision | 2026-12-28 |
| 4 | [yunsooJ/DeepSeek-V4.1-Flash-1214-GSQ-RCO-QB2](https://huggingface.co/yunsooJ/DeepSeek-V4.1-Flash-1214-GSQ-RCO-QB2) | [deepseek-v4.1-flash-1214](../../models/deepseek-v4.1-flash-1214/README.md) | `bh-gsq-tp4` v6.2 (`http-server`, schema 5.1) | 748.5B MoE `IQ1_M` (`123 GiB`) + Engram `IQ4_NL` + DSpark-3 `MXFP4` + `mmproj-Q8_0`, 1M + Smart Queue | 2026-12-26 |
| 5 | [yunsooJ/Qwen4-35B-A3B-SC117-GSQ-RCO-QB2](https://huggingface.co/yunsooJ/Qwen4-35B-A3B-SC117-GSQ-RCO-QB2) | [qwen4-35b-a3b](../../models/qwen4-35b-a3b/README.md) | `tt-lab` (`b1-extreme`, `http-server`, schema 5.1) | SC117 `IQ3_XXS` + Multilingual-Fix LoRA v3.2, 1M Cold `58.35s` / Warm `1.83s`, Native Vision | 2026-12-13 |
| 6 | [yunsooJ/Qwen4-35B-A3B-SC117-BF16-F3-QB2](https://huggingface.co/yunsooJ/Qwen4-35B-A3B-SC117-BF16-F3-QB2) | [qwen4-35b-a3b](../../models/qwen4-35b-a3b/README.md) | `tt-lab` (`http-server`, schema 5.1) | 무손실 BF16 + P3-LoRA + LoRA v3.2, F3 HiFi2 + DFlash-2 `--lm-head bf16`, 1M + 0-MiB Vision | 2026-12-13 |
| 7 | [yunsooJ/Qwen4-35B-A3B-FP8](https://huggingface.co/yunsooJ/Qwen4-35B-A3B-FP8) | [qwen4-35b-a3b](../../models/qwen4-35b-a3b/README.md) | `tt-metal` / TTNN (`http-server`) | FP8 (`60.2 GB`), `96/96` BF16 bit-exact 게이트, MTP-4 최대 `121.2 tok/s`, 32K/256K/1M | 2026-12-06 |
| 8 | [yunsooJ/qwen4-35b-a3b-tenstorrent-qb2](https://huggingface.co/yunsooJ/qwen4-35b-a3b-tenstorrent-qb2) | [qwen4-35b-a3b](../../models/qwen4-35b-a3b/README.md) | `vLLM 0.31.0` + Custom C++ Tensix 커널 | 30× GDN `ttnn.generic_op` + B3 Sparse 1M (`213.94 tok/s` 피크, `B=32 759.4 tok/s`) | 2026-12-04 |
| 9 | [yunsooJ/minimax-h3-tenstorrent-qb2-opt](https://huggingface.co/yunsooJ/minimax-h3-tenstorrent-qb2-opt) | [minimax-h3](../../models/minimax-h3/README.md) | `tt-metal` / `tt-dit` (Arm I Champion) | `1344×768` DiT LoFi + HiFi2 SDPA, 4-모델 상주 (`75.7 GB` 캐시), `t2va`/`fl2va`/`ref2va` | 2026-12-03 |

---

## 모델 통합 실리콘 벤치마크 요약

전체 통합 리포트: [benchmarks/QB2_Hy4_and_Qwen4_GSQ_RCO_Report_2027-01-01.md](../../benchmarks/QB2_Hy4_and_Qwen4_GSQ_RCO_Report_2027-01-01.md) · [benchmarks/QB2_Unified_Benchmark_Report_2026-12-29.md](../../benchmarks/QB2_Unified_Benchmark_Report_2026-12-29.md)

| 모델 | 프리셋 / 엔진 | 다이당 메모리 | 디코드 / 피크 | 프리필 / TTFT | 정확도 및 품질 게이트 |
|---|---|---:|---|---|---|
| **Hy4.1-flash (220B MoE)** *(V4 라이브)* | `bh-hy4-v4` `orig_rco_hq_sweet_v3` | **23.26 GiB** (`2×256K`+`embed` `31.75 GiB/칩`) | **평균 `119.6` / 파이썬 `181.6` / `B=2` `209.7`** (AR `62.6`, BW `84.0%`) | `32K/128K` 웜 **`196 / 207 ms`** (`118 / 114 t/s`) · `256K` `350 ms / 1.01 s` | **`5/5` 비트 일치 · 수학 `10/10` · 코드 `6/6` · 비전 일치** · 한자 `0` · `39.57°C / 251 W` |
| **Hy4.1-flash (220B MoE)** *(V2 프리셋)* | `bh-hy4` `orig_rco_hq_sweet_v2` | **26.92 GiB** (`1×128K` KV 포함 `114.42 GiB`) | **`85.5 avg / 123.8 peak tok/s`** (`B=1` `5L DFly2.1`) | 4K/32K/128K Warm **`0.38 / 0.62 / 1.77 s`** | **AIME25 `100%` · GPQA `96%` · ARC-C `97.99%`** · KMMLU Direct `70.89%` / HARD CoT `73.33%` |
| **QB2 4× 1칩 스튜디오 (`studio-4x1`)** | 4× P150 동급 (`Muse` + `Qwen4` + `MiniCPM5` + `MiniMax-H3`) | `18.5 / 19.3 / 8.2 / 31.9 GiB` (칩당 1모델) | **합산 LLM `274.88 t/s`** (`CPM5` B16 `900.2` · `Q4` 코드 `280.7`) + **`63.1초` 73f DiT** | 4칩 간섭 LLM `<0.25%` · DiT `+0.14%` | **품질 `12/12` · 한자 `0` · `CPM5` 오라클 `4/4`** · `50.98°C / 442 W` (`overlap=1.000`) |
| **Muse-Glimmer-1.5-30B** | `bh-muse-1k` `orig_rco_hq` | **5.51 GB** | `81–156` B=1 · **`809.5 tok/s`** B=2 PLD | `52.2 ms` TTFT | **KMMLU CoT `77.78%`** (`350/450`) · KO_20 `75.0%` · 0-VRAM Vision |
| **Muse-Glimmer-1.5-30B** | `bh-muse-1k` `orig_bfp4` | **4.20 GB** | `87–175` B=1 · **`1,078.4 tok/s`** B=2 피크 | `~50 ms` TTFT | KMMLU CoT `73.11%` · 100% 무손실 검증 |
| **Muse-Glimmer-1.5-30B** | `vllm-plugin` `multi-agent-256k` / `1m` | 14.86 GB KV | `102.9–205.2` B=1 · **`1,115.8 tok/s`** B=32 | `163.7 ms` (13K warm) | 64K Needle 100% · OpenCode `95/100` · Video 3-Scene `2.38s` |
| **DeepSeek-V4.1-Flash-1214** | `bh-gsq-tp4` v6.2 `IQ1_M` | ~30.8 GB (총 `123 GiB`) | **`116.2 avg / 150.9 peak tok/s`** | 64K `62s` · **1M Warm `129 ms`** | **1M Needle 4/4** · Core-7 `7/7` · 0-VRAM Vision `1.80s` |
| **Qwen4-35B-A3B** | `tt-lab` `bh_hw_4.8` (Phase C 순수 BF16) | `6.20 GiB` (총 `24.78 GiB`) | **`280.1 B=1` · `511.7 tok/s` 피크 DFlash-2** | 피크 `12.55 ms/pass` (`38.8°C`) | 시뮬-실리콘 **`R²=0.9995`** · **`PPL 3.979`** · ISTA 대비 실 KL `-27.36%` (한자 붕괴 `0`) |
| **Qwen4-35B-A3B** | `tt-lab` `SC117-GSQ-RCO` (`IQ3_XXS`) | ~4.5 GB experts | **`448.2 avg / 668.8 peak tok/s`** | **1M Cold `58.35s`** · **Warm `1.83s`** | **GSM8K 98–99%** · Vision 5/5 · 16 동시요청 HTTP 200 |
| **Qwen4-35B-A3B** | `tt-lab` `SC117-BF16-F3` (`BF16`) | `2.6 GB/ch` | **`453.1 tok/s`** (Python DFlash-2 BF16) | 1M 컨텍스트 수용 | 무손실 BF16 + P3-LoRA + Multilingual-Fix v3.2 |
| **MiniCPM5-15B-A2.5B** *(단독 검증)* | `bh-hy4` FW `bh_hw_4.8` (NVIDIA·ISTA 0%) | `2.08 GiB` (총 `8.33 GiB`) | **`73.8 avg / 80.0 peak tok/s`** (실 `BH-IQ3` 대비 `4.19×`) | 피크 `37.65°C` · 신규 FW `0` | **`PPL R²=0.99992` · `KL R²=0.99984`** · 균일 대비 **`-80.8%` KL** · `bh_mem_3.5` **한국어 PPL `36.6×` 개선** |
| **MiniMax-H3 (Video DiT)** | `tt-dit` Arm I (`1344×768`, 4-step) | `75.7 GB` 캐시 | Warm **`48.89s`** (`1.58×`) | Cold **`48.98s`** (`2.15×`) · 부팅 `101.3s` | `fl2va` PSNR `34.23 dB` / PCC `0.9975` · 최대 `739f` Zero-OOM |

---

## 하드웨어 설정 및 운영

- [hardware/qb2-setup.md](../../hardware/qb2-setup.md) — QuietBox Blackhole (`2× P300c`) 아키텍처, `tt-smi -r 0,1,2,3` 리셋 규칙, `tt-model-manager` 배포, systemd 서비스 구성 및 온도 기준.

---

## 라이선스

- **저장소 문서, 설정 가이드, 벤치마크 로그 및 리시트**: Tenstorrent `tt-metal` / `tt-model-manager` 생태계에 맞춰 **Apache License 2.0**([LICENSE](../../LICENSE))이 적용됩니다.
- **참조 모델, 가중치 및 Hugging Face 패키지**: 본 저장소는 모델 가중치를 재배포하지 않습니다. 참조된 각 모델과 Hugging Face 런타임 패키지는 **해당 업스트림 모델의 라이선스**(Tencent Hy License v1.0, Muse-Glimmer / Meta, DeepSeek, Qwen, MiniMax, ISTA-DASLab 등)를 따릅니다.
