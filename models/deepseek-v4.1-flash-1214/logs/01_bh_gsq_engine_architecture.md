# BH-GSQ-Engine: QB2 4× Blackhole용 GSQ-RCO 비균일 양자화 초저지연 C++ 커널 엔진 설계 계획

> **목표**: QB2의 4개 Blackhole 다이(2× P300c, 각 다이 = P150급 120 Tensix 타일 · 32.64 GiB GDDR6) 위에서 **GSQ-RCO식 텐서별 비균일 저비트 양자화**를 Python/`ttnn` 오버헤드 없이 **초저지연 C++20 + RISC-V BRISC/TRISC/SFPU 커널**로 직접 실행하는 엔진 구축.

---

## 1. QB2 실리콘 전제 조건 (실측 확인 완료)

| 항목 | QB2 실측 스펙 | 엔진 설계 의미 |
|---|---|---|
| **칩 구성** | 2× Blackhole P300c = **4× Blackhole 다이** (`PCIe 0xb140`) | N300(2× Wormhole)과 유사하게 P300c 1장에 P150급 다이 2개 탑재 |
| **칩당 연산 타일** | **120 Tensix 타일** (`12×10`, 총 480타일) | `tt-metal`(110타일) 대비 +9% 타일·L1 SRAM 추가 확보 |
| **칩당 메모리 / 대역폭** | `8 GDDR6 채널 × 4,080 MiB` = **`32.64 GiB/칩`** (`~512 GB/s/칩`, BAR4 `32 GiB`) | 4칩 합산 **`135.1 GB` / `~2.0 TB/s`** |
| **칩 간 인터커넥트** | **8× Ethernet 링 링크** (인접 칩 페어당 2링크) | `TP=4` 스트라이프드 링 All-Reduce 지원 |
| **하드웨어 네이티브 포맷** | `Bfp2_b (15, 2.50 bpw)`, `Bfp4_b (7, 4.50 bpw)`, `Bfp8_b (6, 8.50 bpw)`, `BF16` | Blackhole Unpacker가 **0-사이클 디양자화**로 FPU 직결 |
| **SFPU 벡터 유닛** | 타일당 32-lane SIMD + **`SFPLUT` / `SFPLUTFP32`** · `SFPSHFT` · `SFPAND` | 비균일 2/3-bit 코드북 디양자화를 DRAM 읽기 뒤에 파이프라인 은닉 가능 |
| **로컬 툴체인 / 자산** | `/opt/tenstorrent/sfpi/compiler/bin/riscv-tt-elf-g++` (GCC 15.1.0, SFPI 8.2.0), `tt-lab-qwen4` Apache-2.0 소스, 호스트 DDR5 `249 GiB` (`170 GiB` 가용) | 별도 크로스컴파일러 설치 없이 QB2에서 즉시 펌웨어 빌드 가능 |

---

## 2. 엔진 아키텍처 결정: 왜 `tt-lab` 계열 직접 C++20 베어메탈인가?

- **`tt-metal` / `ttnn`을 쓰지 않는 이유**:
  - `ttnn`은 `Bfp2_b`와 커스텀 3-bit SFPU LUT MatVec을 노출하지 않으며, 110타일 제한·호스트 커맨드 디스패치 오버헤드·~290초 기동 시간이 초저지연 목표와 충돌합니다.
- **채택 방식 — 경량 C++20 호스트 + 상주(Persistent) BRISC/TRISC/SFPU 펌웨어**:
  - QB2에 이미 검증된 Apache-2.0 `tt-lab` 인프라(KMD ioctl, BAR0/BAR4 WC DMA, 하베스팅 레지스터 `0x108` 동적 탐색, Hungarian 최단 홉 타일 매핑, ARC 전력 fail-stop, 4칩 Ethernet 링 릴레이, `ttsim-race` 검증 하네스)를 최소 코어로 분리·계승합니다.
  - 그 위에 **GSQ-RCO 비균일 정밀도 MatVec·Attention·DFlash-2·Prefill 커널**을 새로 설계합니다.

```mermaid
flowchart LR
    subgraph Host["Host C++20 Runtime (Ryzen 9700X, <500 MiB RSS)"]
        API["OpenAI / Anthropic HTTP Server"]
        SCHED["Scheduler (Mode: TP=4 or DP=4)"]
        EMB["BF16 Embedding + Tokenizer + Grammar"]
        DMA["8-ch Parallel BAR4 DMA / Prefix Cache"]
    end

    subgraph Chip0["Blackhole Die 0 (120 Tiles, 32.64 GiB)"]
        DRAM0["GDDR6 8-ch: Mixed Strips<br/>(Bfp2_b / BH-IQ3 / Bfp4_b / Bfp8_b)"]
        PIPE0["Triple-Buffered Tile Pipeline<br/>Stage 0: NoC DRAM Read<br/>Stage 1: HW Unpack or SFPLUT Dequant<br/>Stage 2: FPU MatVec + SwiGLU/RoPE"]
        ETH0["ETH Ring Relay (2 links/pair)"]
    end

    subgraph Chips13["Blackhole Dies 1..3 (360 Tiles, 97.9 GiB)"]
        C13["Identical 120-tile Persistent Firmware<br/>(TP=4 All-Reduce or Independent DP=4)"]
    end

    API --> SCHED --> EMB --> DMA
    DMA --> DRAM0
    DRAM0 --> PIPE0 --> ETH0
    ETH0 <-->|"8-Link ETH Ring (TP=4 only)"| C13
```

---

## 3. 핵심 커널 설계: Blackhole 최적화 GSQ-RCO 2-트랙 포맷

GGML의 `IQ2_XS`/`IQ3_XXS`는 256-원소 불규칙 슈퍼블록·다중 스케일 비트 언패킹 구조라 RISC-V 스칼라 루프로 풀면 DRAM보다 느려집니다. 본 엔진은 **GSQ-RCO의 수학적 이점(텐서별 민감도 할당 + 최적화 그리드/스케일)은 100% 유지하면서 Blackhole 실리콘에 맞춘 2-트랙 커널**을 구현합니다.

### Track 1 (1차 핵심, 0-오버헤드): 하드웨어 네이티브 RCO-BFP (`{Bfp2_b, Bfp4_b, Bfp8_b}`)
- **포맷 집합**: Blackhole Unpacker 네이티브 포맷 3종을 RCO 예산 제약(평균 `2.8~3.2 bpw`) 하에 313개 프로젝션 텐서(필요 시 16-행 strip 단위)에 비균일 할당:
  - 둔감한 대용량 FFN(`mlp_gate`, `mlp_up`, 일부 `mlp_down`) → **`Bfp2_b` (`2.50 bpw`)**
  - 중간 민감도(`attn_q`, `attn_gate`, `o_proj`, `lm_head`) → **`Bfp4_b` (`4.50 bpw`)**
  - 고민감도(`attn_k`, `attn_v`, 첫/끝 레이어 핵심 텐서) → **`Bfp8_b` (`8.50 bpw`)**
- **커널 동작**: 각 `TileRun` 디스크립터에 `uint8_t fmt`(`15`/`7`/`6`)만 추가해, **하나의 상주 MatVec 커널이 텐서·스트립 경계에서 `UNP0` 포맷 레지스터만 전환**하여 FPU로 즉시 곱셈(소프트웨어 디양자화 오버헤드 **0 사이클**).
- **GSQ 적용**: 오프라인 패커(`bh-gsq-pack`)가 각 16-원소 블록의 공유 지수와 2-bit/4-bit 반올림 경계를 Gumbel-Softmax/MSE 보정으로 최적화해 단순 RTN `Bfp2_b` 대비 품질 손실을 크게 줄임.

### Track 2 (2차 고도화, 초고정밀 3-bit 비균일): `BH-IQ3` SFPU 32-Lane LUT 파이프라인
- `Bfp2_b`(4레벨 균일)로 품질이 부족한 민감 FFN 텐서를 위해 **3-bit 비균일 8-레벨 GSQ 코드북 + 32-원소 BF16 스케일 (`3.50 bpw`)** 포맷 `BH-IQ3`을 정의합니다.
- **3중 버퍼(Triple-Buffered) 타일 파이프라인** (`MG_STAGE_ADDR` 3 × 64 KiB):
  1. **NoC 0**: Chunk `k+2` 압축 가중치 DRAM → L1 비동기 프리페치 (`>= 4 KiB` 버스트, SYS-1419 준수)
  2. **SFPU (`TRISC1`)**: Chunk `k+1`을 `SFPSHFT` + `SFPAND` + **`SFPLUTFP32`**(32레인 동시 코드북 치환) + `SFPMUL`(블록 스케일)로 L1 `BF16` 타일 복원 (타일당 32레인 × 120타일 = 칩당 3,840레인, 30B TP=4 기준 레이어당 `~0.15 ms`로 DRAM 읽기 뒤에 은닉)
  3. **FPU**: Chunk `k` 행렬곱 누적
- **GGUF 직접 호환 브리지**: `ISTA-DASLab/*-GSQ-RCO-GGUF`의 `rco-allocation.txt` 민감도 맵과 텐서를 읽어 `{Bfp2_b, BH-IQ3, Bfp4_b, Bfp8_b}`로 직접 패킹하는 변환기 제공.

---

## 4. 목표 성능 예측 (Muse-Glimmer-1.5-30B, 비임베딩 26.51B @ 평균 3.0 bpw ≈ `9.94 GB`)

| 실행 모드 | 칩당 가중치 | 칩당 여유 DRAM | 이론 DRAM 읽기/토큰 | **목표 Plain 속도** | **목표 DFlash-2 속도** | 용도 |
|---|---:|---:|---:|---:|---:|---|
| **DP=4 (칩당 1인스턴스 × 4)** | `9.94 GB` | `~22.7 GiB` | `~23.7 ms` | `32~38 tok/s` × 4 | `100~140 tok/s` × 4 (**합산 400~560**) | 통신 지연 0, 4명 독립 초저지연 |
| **TP=4 (4칩 ETH 링 협력)** | **`2.48 GB`** | **`~30.1 GiB`** | **`~5.9 ms`** *(+ETH ~3 ms)* | **`90~115 tok/s`** | **`280~400+ tok/s`** | 단일 요청 극한 초저지연, 70B~120B 모델 확장 |

*(비교 기준: 현재 QB2 `tt-metal`+vLLM 4칩 TP=4는 Plain `43.4 tok/s`, DFlash-2 최대 `205.2 tok/s`, 부팅 `~286초`.)*

---

## 5. 단계별 실행 로드맵 및 검증 게이트

| 마일스톤 | 기간(예상) | 산출물 | 필수 검증 게이트 (통과 조건) |
|---|---:|---|---|
| **M0. 골격 & `Bfp2_b` 실리콘 검증** | 1~2일 | `~/bh-gsq-engine` 프로젝트, KMD/BAR4/120타일 런타임, 단일 타일 + 120타일 `Bfp2_b`/`Bfp4_b`/`Bfp8_b` 마이크로벤치마크 | `Bfp2_b (15)` FPU 출력 bit-exact 일치(vs CPU 프록시), 120타일 GDDR6 스트리밍 대역폭 `>= 380 GB/s/칩`, `check_reads`/`check_stack` 0건 |
| **M1. 혼합 정밀도 상주 MatVec + `BH-IQ3` SFPU LUT** | 3~5일 | 텐서/스트립별 동적 포맷 전환 상주 커널 + 3중 버퍼 `SFPLUTFP32` 3-bit 비균일 커널 | `ttsim-race` (LIFO+STEP) 0 bit-diff, `Bfp2_b` vs `BH-IQ3` vs `Bfp4_b` 레이턴시·SQNR 실측 비교표 |
| **M2. GSQ-RCO 오프라인 패커 & 1칩 52L 풀 디코드** | 4~7일 | `bh-gsq-pack` (BF16+RCO맵 / GGUF 변환기), 52L 상주 디코드(`--device 0`), `DP=4` 멀티프로세스 런처 | 1칩 52L `KL(PyTorch BF16 \|\| chip)` 측정, 1칩 Plain `>= 30 tok/s`, 부팅 `< 25초`, Host RSS `< 500 MiB` |
| **M3. 4칩 `TP=4` Ethernet 링 통합** | 5~7일 | 8-링크 ETH 링 릴레이 + 스트라이프드 All-Reduce 퓨전, 단일 바이너리 `--mode tp4\|dp4` | 4칩 TP=4 bit-exact 일치(vs 1칩 참조), 단일 유저 Plain `>= 85 tok/s` |
| **M4. 120타일 Prefill(PF2) + Paged KV + 온칩 DFlash-2** | 4~6일 | 120코어 청크 프리필, SWA-2048/Global 하이브리드 KV, 온칩 DFlash-2 드래프터 | 64/64 greedy bit-identical (DFlash-2 vs plain), TP=4 DFlash-2 `>= 250 tok/s` |
| **M5. 서빙 & 운영 통합** | 2~3일 | C++20 OpenAI/Anthropic HTTP 서버, Prefix Cache, ARC 전력/온도 fail-stop, LiteLLM 연동 | 동시 요청 안정성, 장시간 부하 0-hang, `SIGTERM` 정상 종료 |

---

## 6. 안전 및 운영 원칙

- **라이브 서비스 무중단 개발**: M0~M1의 호스트 빌드·커널 컴파일·`ttsim` 시뮬레이션은 현재 가동 중인 `muse-glimmer-15-qb2`(`:8010`)를 전혀 건드리지 않고 진행합니다. 실칩 테스트 시점에만 명시적으로 잠시 중단 후 복구합니다.
- **실리콘 안전 불변식 준수**: ARC 스로틀 스크래치(`[0x10, 0x20)`) 보존, `CSR 0x7c0` 하드닝, 모든 NoC 읽기 `noc_reads_landed` 가드, DRAM 버스트 `>= 4 KiB`(SYS-1419), 정적 스택 `< 7 KiB`, 타임아웃/전력 초과 시 즉시 fail-stop.

---

## 7. 착수 전 확정할 3가지 결정

1. **1차 타깃 토폴로지**: M2에서 **1칩 단독(`DP=4` 즉시 가능)**을 먼저 완성한 뒤 M3에서 **4칩 `TP=4`**로 확장하는 순차 진행이 가장 안전합니다. 이 순서로 갈지, 처음부터 4칩 `TP=4` 직행할지?
2. **1차 포맷 전략**: **Track 1(하드웨어 네이티브 `{Bfp2_b, Bfp4_b, Bfp8_b}` + GSQ-RCO)**로 M0~M2를 최단 시간에 실칩 검증한 뒤 **Track 2(`BH-IQ3` 3-bit `SFPLUTFP32`)**를 얹는 단계적 접근으로 갈지?
3. **첫 테스트 대상 모델**: QB2에 이미 캐시된 **`Muse-Glimmer-1.5-30B-Uncensored`** (BF16 원본 + ISTA-DASLab RCO 민감도 맵)로 시작할지, 아니면 **`ISTA-DASLab/Muse-Glimmer-1.5-30B-GSQ-RCO-GGUF` (`IQ3_XXS`)**를 기준 모델로 삼을지?
