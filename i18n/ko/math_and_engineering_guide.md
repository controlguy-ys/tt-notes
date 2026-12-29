[English (Default)](../../docs/math_and_engineering_guide.md) | **한국어** | [日本語](../ja/math_and_engineering_guide.md) | [中文](../zh/math_and_engineering_guide.md)

[← 한국어 메인으로 돌아가기](./README.md) · [English Root](../../README.md)

# Tenstorrent QuietBox Blackhole (QB2) 수학적 기초 및 베어메탈 공학 구현 가이드

> **범위**: **Tenstorrent QuietBox Blackhole (`2× P300c`, 4 Blackhole 다이, 480 Tensix 코어, 128 GB GDDR6)** 실리콘에서 직접 검증한 수식 유도, 하드웨어 루프라인 경계, 양자화 이론, 무손실 투기적 디코딩 증명, 1M 컨텍스트 희소/하이브리드 어텐션 알고리즘 및 베어메탈 C++20 / RISC-V 펌웨어 공학 구현을 정리한 레퍼런스입니다.

---

## 구성

1. Blackhole 실리콘 아키텍처와 루프라인 물리학
2. 블록 부동소수점(BFP) 및 비균일 GSQ-RCO 양자화
3. Zero-PCIe 상주 실행 및 Ethernet 링 집합 통신
4. 무손실 투기적 디코딩, Tree-DFlash-2 및 Prompt Lookup (PLD)
5. 1M 컨텍스트 어텐션과 $O(T^2)$ 인덱서 병목 돌파
6. 시스템 공학: 계층형 Prefix 캐시, 선점형 SmartQueue, 0-VRAM Vision 및 DiT
7. 베어메탈 실리콘 안전 및 검증 불변량

---

## 1. Blackhole 실리콘 아키텍처와 루프라인 물리학

### 1.1 물리적 하드웨어 제원 (QB2 `p300x2`)

Tenstorrent QuietBox Blackhole(QB2)은 **Blackhole P300c PCIe 카드 2장**으로 구성되며, 인접 다이 쌍마다 400G 링크 2개를 묶은 8-링크 Ethernet 집합 링(`0–1–2–3–0`)으로 연결된 **독립 Blackhole ASIC 다이 4개**($N_{\text{dies}} = 4$)를 제공합니다.

| 하드웨어 항목 | Blackhole 다이 1개 기준 | QB2 전체 (`4` 다이 합산) | 공학적 의미 |
|---|---:|---:|---|
| **가용 Tensix 그리드** | `120` 코어 (`12×10`) | **`480` Tensix 코어** (`2,400` RISC-V) | `tt-metal` 기본 110타일 상한 대비 타일·L1 `+9%` 확보 |
| **코어당 L1 SRAM** | `1,464 KB` / 타일 | **`702.7 MB`** 총 SRAM | 타일 상주 `Y_L1` 출력 및 3중 버퍼 스트리밍 가능 |
| **FPU 최대 연산량 (`1.35 GHz`)** | `648 / 324 / 162 TFLOPS` | **`2,592 / 1,296 / 648 TFLOPS`** (`LoFi/HiFi2/HiFi4`) | 높은 연산 리지 포인트로 대형 융합 검증 배치 수용 |
| **GDDR6 용량 및 채널** | `32.64 GiB` (`8 × 4,080 MiB`) | **`130.56 GiB`** (`~128 GB` 명목) | 748.5B MoE (`123 GiB`)를 CPU Expert `0`으로 100% 상주 |
| **GDDR6 메모리 대역폭** | `~512 GB/s` (실측 지속 `~430 GB/s`) | **`~2.0 TB/s`** (지속 `~1.72 TB/s`) | 자기회귀 디코드 및 가중치 스트리밍 지연 하한 결정 |
| **다이 간 Ethernet 패브릭** | 인접당 `2 × 50 GB/s` | **8-링크 링** (`ERISC1` `2.8 KB` 릴레이) | 모든 `TP=4` All-Reduce에서 호스트 PCIe 완전 우회 |
| **호스트 시스템** | Ryzen 7 9700X (8C Zen 5 AVX-512) | 가용 `249 GiB` DDR5 + NVMe | 0-VRAM ViT 비전 사이드카 및 `64–80 GiB` Prefix 캐시 담당 |

각 Tensix 코어는 **RISC-V 프로세서 5개**(`BRISC`, `NCRISC`, `TRISC0`, `TRISC1`, `TRISC2`), `32×32` 타일 행렬 엔진(**FPU**), 32-레인 SIMD 벡터 엔진(**SFPU**: `SFPLUT`/`SFPLUTFP32`, `SFPSHFT`, `SFPEXP` 내장), 이중 NoC 라우터(`NoC0`/`NoC1`), `1,464 KB` 로컬 L1 SRAM을 통합합니다.

```mermaid
flowchart LR
    subgraph DRAM["8-Ch GDDR6 (다이당 32.64 GiB, ~512 GB/s)"]
        W["타일화 가중치 스트립<br/>BFP2 / BFP4 / BFP8 / BH-IQ3 / TQ1_75"]
    end

    subgraph Tensix["단일 Tensix 코어 (다이당 120개, 1,464 KB L1 SRAM)"]
        NOC["NoC0/NoC1 비동기 DMA<br/>(>= 4 KiB 버스트)"]
        L1["3중 버퍼 L1 스테이지<br/>(3 x 64 KiB 순환 버퍼)"]
        UNP["HW 언패커 (TRISC0)<br/>0-사이클 BFP2/4/8 -> FPU"]
        FPU["행렬 FPU (TRISC1)<br/>32x32 LoFi / HiFi2 / HiFi4"]
        SFPU["32-레인 SFPU (TRISC2)<br/>SFPLUTFP32 / Exp / Recip / SwiGLU"]
        PACK["HW 패커 -> L1 / NoC"]
    end

    subgraph ETH["8-링크 Ethernet 링"]
        ER["ERISC1 릴레이<br/>BFP8 압축 All-Reduce"]
    end

    W --> NOC --> L1
    L1 --> UNP --> FPU --> SFPU --> PACK
    L1 -.->|"비균일 IQ3/TQ1"| SFPU
    PACK --> ER
```

### 1.2 루프라인 경계 및 병렬화 토폴로지 증명 (`TP=4` vs `DP=4`)

토큰 배치 크기 $M$($X \in \mathbb{R}^{M \times K}$의 행 수)과 평균 비트폭 $b_{\text{eff}}$로 저장된 가중치 행렬 $W \in \mathbb{R}^{N \times K}$의 행렬 곱 $Y = X W^\top$에서 연산량과 메모리 트래픽은 다음과 같습니다.

$$\text{FLOPs} = 2 M N K, \qquad \text{Bytes}_{\text{weight}} = \frac{b_{\text{eff}}}{8} N K$$

활성화가 L1 SRAM에 상주할 때 산술 강도(Arithmetic Intensity) $I(M)$은 행렬 크기 $N, K$와 무관하게 $M$과 $b_{\text{eff}}$만으로 결정됩니다.

$$I(M) = \frac{2 M N K}{\frac{b_{\text{eff}}}{8} N K} = \frac{16 M}{b_{\text{eff}}}$$

도달 가능한 실효 연산량과 리지 포인트(Ridge Point) $M_{\text{ridge}}$는 다음과 같습니다.

$$P(M) = \min\!\left(P_{\text{peak}},\; I(M) \cdot \text{BW}_{\text{eff}}\right), \qquad M_{\text{ridge}} = \frac{b_{\text{eff}} \cdot P_{\text{peak}}}{16 \cdot \text{BW}_{\text{eff}}}$$

Blackhole 4다이(`480` 타일, `LoFi`/`HiFi2`)의 실효 리지 포인트는 **$M_{\text{ridge}} \approx 80\text{–}96$ 토큰 행**에 형성됩니다. 이로 인해 두 가지 핵심 설계 법칙이 도출됩니다.

1. **메모리 대역폭 제한 디코드 ($M = 1$)**: 스텝당 지연 시간은 다이당 읽어야 하는 활성 가중치 바이트에 의해 엄격히 하한이 결정됩니다.
   $$T_{\text{DRAM}} = \frac{B_{\text{active}} / N_{\text{TP}}}{\text{BW}_{\text{eff,die}}}, \qquad \text{TPS}_{\max} \le \frac{1}{T_{\text{DRAM}} + T_{\text{comm}} + T_{\text{attn}}}$$
2. **왜 `TP=4` 융합 `Batch=2`가 `DP=2 × TP=2`를 압도하는가**: Muse-Glimmer-1.5-30B(비임베딩 `26.51B` @ `3.0 bpw` $\approx 9.94\text{ GB}$) 기준:
   - `DP=2 × TP=2`(사용자당 2다이): 다이당 가중치가 $4.97\text{ GB}$이므로 DRAM 읽기만으로도 $T_{\text{DRAM}} \ge \frac{4.97}{430} \approx 11.6\text{ ms}$가 걸려 통신·드래프터를 더하면 `1,000 tok/s/user`가 물리적으로 불가능합니다.
   - **`TP=4` 융합 `Batch=2`**: 다이당 가중치가 $2.485\text{ GB}$($T_{\text{DRAM}} \approx 5.8\text{ ms}$)로 절반이 되며, $B = 2$명의 동시 사용자에 대해 각 $K = 24\text{–}32$개 투기 토큰을 한 번의 GEMM으로 검증해도 $M = B \cdot K = 48\text{–}64 \le M_{\text{ridge}}$ 구간에 머물러 두 사용자가 전체 $\sim 1.72\text{ TB/s}$ GDDR6 대역폭을 공유할 수 있습니다.

---

## 2. 블록 부동소수점(BFP) 및 비균일 GSQ-RCO 양자화

### 2.1 Tenstorrent 하드웨어 네이티브 블록 부동소수점 (`BFP2_b`, `BFP4_b`, `BFP8_b`)

Tenstorrent Tensix 코어는 텐서를 4개의 `16×16` 페이스로 이루어진 `32×32` 타일 단위로 저장하며, 16개 원소 행 $g = (x_0, \dots, x_{15})$마다 8-비트 IEEE/BF16 지수 $e_g$ 하나를 공유합니다.

$$e_g = \max_{0 \le i < 16} \left\lfloor \log_2 \lvert x_i \rvert \right\rfloor$$

각 원소는 부호 비트 1개($s_i \in \{0, 1\}$)와 공유 지수 $e_g$에 정규화된 $(k - 1)$-비트 가수 $m_i \in \{0, \dots, 2^{k-1}-1\}$를 저장합니다.

$$\hat{x}_i = (-1)^{s_i} \cdot \frac{m_i}{2^{k-1}} \cdot 2^{e_g + 1}, \qquad m_i = \operatorname{clip}\!\left(\operatorname{round}\!\left(\frac{\lvert x_i \rvert}{2^{e_g + 1}} \cdot 2^{k-1}\right),\; 0,\; 2^{k-1} - 1\right)$$

8-비트 공유 지수가 16개 원소에 분할 상각(`+0.50 bit/원소`)되므로 정확한 실효 저장 비트폭은 다음과 같습니다.

$$b_{\text{eff}}(k) = k + \frac{8}{16} = k + 0.50\text{ bpw}$$

| 포맷 | HW ID (`fmt`) | 부호+가수 ($k$) | 공유 지수 | 실효 비트폭 (`bpw`) | 역양자화 비용 | QB2 실전 적용 역할 |
|---|---:|---:|---:|---:|---|---|
| **`BF16`** | Native | 1 + 7 (+8 exp) | 원소별 | `16.00` | `0` 사이클 | 기준선 (`orig_bf16`, `Qwen4 BF16-F3`), 활성화 |
| **`Bfp8_b`** | `6` | 1 + 7 | 8b / 16 | **`8.50`** | **`0` 사이클 (HW 언패커)** | 민감 레이어 (`K/V`, RCO 상위 159개, `ETH AR`, `BFP8_K`) |
| **`Bfp4_b`** | `7` | 1 + 3 | 8b / 16 | **`4.50`** | **`0` 사이클 (HW 언패커)** | 일반 투영 행렬 (`orig_bfp4`, `orig_rco_hq` 중간층) |
| **`Bfp2_b`** | `15` | 1 + 1 | 8b / 16 | **`2.50`** | **`0` 사이클 (HW 언패커)** | DeepSeek HOT Expert `2,828`개 및 저민감 FFN |
| **`BH-IQ3`** | Custom | 3b 비균일 | BF16 / 32 | **`3.50`** | 은닉 (`SFPLUTFP32`) | 고정밀 3-비트 Lloyd-Max FFN 스트립 |
| **`TQ1_75`** | Custom | 삼진 패킹 | 블록별 | **`1.75`** | 은닉 (SFPU/L1) | DeepSeek 748.5B COLD Expert `12,916`개 (총 `123 GiB`) |

**핵심 실리콘 특성**: `Bfp8_b`, `Bfp4_b`, `Bfp2_b`는 Tensix **하드웨어 언패커(`UNP0/UNP1`)**가 FPU로 데이터를 공급하면서 **0-사이클**로 복원합니다. 각 `TileRun` 디스크립터에 `uint8_t fmt ∈ {6, 7, 15}`를 실어 단일 상주 MatVec 커널이 16-행 스트립 경계마다 소프트웨어 오버헤드 없이 정밀도를 즉시 전환합니다.

### 2.2 GSQ-RCO 민감도 기반 혼합 정밀도 최적화

$L$개의 가중치 텐서(또는 스트립 런) $\{W_\ell\}_{\ell=1}^L$와 캘리브레이션 입력 활성화 $X_\ell$에 대해, **GSQ-RCO**(Group-wise Sensitivity Quantization with Rate-Constrained Optimization)는 GDDR6 용량 제약 $M_{\text{GDDR6}}$ 하에서 전체 출력 복원 오차를 최소화합니다.

$$\min_{\{b_\ell \in \mathcal{B}\}} \sum_{\ell=1}^{L} \omega_\ell \left\lVert W_\ell X_\ell - \hat{W}_\ell(b_\ell) X_\ell \right\rVert_F^2 \qquad \text{subject to} \qquad \sum_{\ell=1}^{L} \frac{N_\ell \cdot b_\ell}{8} \le M_{\text{GDDR6}}$$

경험적 헤시안 $H_\ell = X_\ell X_\ell^\top$를 도입하면 런 $\ell$에 비트폭 $b_\ell$을 할당할 때의 2차 민감도 손실은 다음과 같습니다.

$$\mathcal{L}_\ell(b_\ell) = \operatorname{tr}\!\left(\Delta W_\ell H_\ell \Delta W_\ell^\top\right), \qquad \Delta W_\ell = W_\ell - \hat{W}_\ell(b_\ell)$$

라그랑주 승수 $\lambda > 0$을 적용하면 `Bfp4_b → Bfp8_b`(또는 `TQ1_75 → Bfp2_b`) 승격 대상을 고르는 바이트당 민감도 이득 기준이 도출됩니다.

$$\text{Upgrade Priority}(\ell;\; b_1 \to b_2) = \frac{\mathcal{L}_\ell(b_1) - \mathcal{L}_\ell(b_2)}{N_\ell (b_2 - b_1) / 8} > \lambda$$

### 2.3 0-이중양자화(Zero Double-Quantization) 원칙과 실리콘 A/B 검증

이미 4-비트로 양자화된 체크포인트($\tilde{W} = Q_1(W)$)를 다시 하드웨어 BFP로 재양자화($\hat{W} = Q_2(\tilde{W})$)하면 양자화 잡음이 누적됩니다.

$$\varepsilon_{\text{double}} = \hat{W} - W = \underbrace{\left(Q_1(W) - W\right)}_{\varepsilon_1} + \underbrace{\left(Q_2(Q_1(W)) - Q_1(W)\right)}_{\varepsilon_2}, \qquad \mathbb{E}[\lVert \varepsilon_{\text{double}} \rVert^2] \approx \sigma_1^2 + \sigma_2^2$$

`bh-muse-1k`는 `rco-allocation.txt`에서 **민감도 순위만 차용**하고 **원본 BF16 체크포인트에서 직접 패킹**(`src/muse_hf_pack.cpp`)하여 $\varepsilon_1$을 완전히 제거했습니다. 4× Blackhole 실리콘 실측 결과(`Muse-Glimmer-1.5-30B`, KMMLU CoT 450문항):

| 직접 BF16 패킹 프리셋 | 정밀도 배분 | 다이당 메모리 | 평균 코사인 | KMMLU CoT (450q) | B2-KO-3 (B=2 PLD) |
|---|---|---:|---:|---:|---:|
| **`orig_bf16`** (기준) | 312/312 `BF16` | `14.15 GB` | `0.999998` | `76.00%` (`342/450`) | `565.1 tok/s` |
| **`orig_rco_hq`** *(라이브)* | RCO 상위 159 `BFP8_b` + 215 `BFP4_b` | **`5.51 GB`** | `0.9964` | **`77.78%` (`350/450`)** | **`809.5 tok/s`** |
| **`orig_rco_hq_lmbfp8`** (A/B) | `orig_rco_hq` + `lm_head` 10샤드 `BFP8_b` | `5.68 GB` | `lm_head 0.99997` | `77.56%` (`349/450`) | `801.4 tok/s` |
| **`orig_bfp4`** (최고속) | 52L `BFP4_b` + K/V `BFP8_b` | **`4.20 GB`** | `0.9947` | `73.11%` (`329/450`) | **`888.9` (피크 `1,078.4`)** |

### 2.4 3중 버퍼 `BH-IQ3` SFPU 32-레인 코드북 파이프라인

비균일 3-비트 가중치(`BH-IQ3`: 8-레벨 Lloyd-Max 코드북 $\mathcal{C} = \{c_0, \dots, c_7\}$ + 32원소당 BF16 스케일 $s_g$)는 스칼라 RISC-V로 복원하면 DRAM 스트리밍이 정체됩니다. `bh-gsq`는 `64 KiB` L1 버퍼 3개(`MG_STAGE_ADDR`)로 비동기 하드웨어 파이프라인 3단계를 중첩합니다.

- **스테이지 $k+2$ (`NoC0`)**: 비동기 GDDR6 $\to$ L1 프리페치 (`>= 4 KiB` 버스트).
- **스테이지 $k+1$ (`TRISC2` SFPU)**: `SFPSHFT` + `SFPAND` + **`SFPLUTFP32`** + `SFPMUL` 32-레인 병렬 복원 (다이당 `3,840` SIMD 레인에서 `~0.15 ms/레이어`, DRAM 읽기 뒤에 완전 은닉).
- **스테이지 $k$ (`TRISC1` FPU)**: 이미 BF16으로 복원된 타일에 대한 행렬 곱셈-누적.

---

## 3. Zero-PCIe 상주 실행 및 Ethernet 링 집합 통신

### 3.1 PCIe 병목과 단일 도어벨 온칩 루프

레이어마다 호스트가 개입하던 기존 구조(`bh-muse-1k` Turbo V2)는 스텝당 `~130 MB/die`의 중간 활성화(`QKV`, `O`, `FFN`)를 PCIe로 왕복시켜 `~22.0 ms`(전체 `52.94 ms` 스텝의 **78%**)를 소모했습니다.

타깃 52개 레이어 전체(`BH_CMD_MUSE_STEP52`)와 5-레이어 DFlash-2 드래프터(`BH_CMD_MUSE_DFLASH5`)를 온칩 상주 펌웨어로 통합하면 $B=32$ 토큰 기준 호스트 $\leftrightarrow$ 디바이스 PCIe 트래픽은 다음과 같이 줄어듭니다.

$$V_{\text{PCIe,Zero}} = \underbrace{32 \times 6656 \times 2\text{ B}}_{\text{BF16 임베딩 } (416\text{ KiB})} + \underbrace{32 \times 4\text{ B}}_{\text{Argmax } (128\text{ B})} + \underbrace{2 \times 17\text{ KiB}}_{\text{DFlash 셀렉터 } (34\text{ KiB})} \approx 0.45\text{ MB/die}$$

이는 **$289\times$ PCIe 트래픽 감축**(`130 MB → 0.45 MB/die`, `< 0.12 ms`)에 해당하며, `T_step`을 `52.94 ms`에서 하드웨어 하한인 `11.8–13.1 ms`로 단축합니다.

### 3.2 8-링크 Ethernet 링 `BFP8_b` 압축 All-Reduce

$p = 4$ 다이 양방향 링에서 홉당 시작 지연 $\alpha$, 양방향 링크 유효 대역폭 $B_{\text{link}}$, 페이로드 크기 $M_{\text{bytes}}$에 대한 링 All-Reduce 지연 식은 다음과 같습니다.

$$T_{\text{AR}}(M_{\text{bytes}}) = 2(p - 1)\alpha + 2\frac{p - 1}{p}\frac{M_{\text{bytes}}}{B_{\text{link}}}$$

QB2(`p = 4`, 인접당 400G 링크 2개)에서 `eth_coll_fw.cpp`는 세 가지 최적화를 결합합니다.
1. **4-청크 스트라이프 링**: 은닉 차원 $d = 6656$을 `1,664`열 4조각으로 분할해 이중 링크로 동시 전송합니다.
2. **`BFP8_b` 페이로드 압축**: `BF16`(`16 bpw`) 활성화를 전송 직전 `BFP8_b`(`8.5 bpw`)로 압축해 전송량을 **$47\%$** 절감(`416 KiB → 221 KiB` @ $B=32$)하면서도 코사인 유사도 $\ge 0.9999$를 유지합니다.
3. **온칩 에필로그 융합**: 120개 타일 전체에서 `All-Reduce + PostNorm(ε=1e-8) + Residual Add + NextNorm(ε=1e-5)`를 즉시 융합 실행하여 `<= 27 µs/AR`(스텝당 104회 합계 `<= 2.8 ms`)을 달성합니다.

---

## 4. 무손실 투기적 디코딩, Tree-DFlash-2 및 Prompt Lookup (PLD)

### 4.1 무손실 기각 샘플링(Rejection Sampling) 정리

타깃 모델의 정확한 확률 분포를 $p(\cdot \mid x_{<t})$, 온칩 5L DFlash-2 또는 Prompt Lookup의 드래프트 분포를 $q(\cdot \mid x_{<t})$라 할 때, 단일 타깃 포워드 패스로 병렬 검증되는 각 드래프트 토큰 $\tilde{x}_k \sim q(\cdot)$의 수락 확률은 다음과 같습니다.

$$\alpha_k = \min\!\left(1,\; \frac{p(\tilde{x}_k)}{q(\tilde{x}_k)}\right)$$

최초로 기각된 위치 $k^*$에서는 정규화된 잔차 분포에서 대체 토큰을 샘플링합니다.

$$p'(x) = \frac{\max\!\left(0,\; p(x) - q(x)\right)}{\sum_{y} \max\!\left(0,\; p(y) - q(y)\right)}$$

**정확성 증명**: 임의의 어휘 토큰 $x$가 최종 출력될 총 확률은 다음과 같이 타깃 분포 $p(x)$와 항등입니다.

$$\begin{aligned}
\Pr(\text{emit } x) &= q(x)\min\!\left(1, \frac{p(x)}{q(x)}\right) + \left(1 - \sum_y \min(q(y), p(y))\right) \frac{\max(0, p(x) - q(x))}{\sum_y \max(0, p(y) - q(y))} \\
&= \min(q(x), p(x)) + \max(0, p(x) - q(x)) = p(x)
\end{aligned}$$

그리디 디코딩($T = 0$)에서는 정확한 argmax 일치 $\tilde{x}_k = \arg\max_y p(y \mid x_{<t+k})$로 귀결되어 **100% 비트 동일 출력**(`64/64` 실리콘 검증 완료)을 수학적으로 보장합니다.

### 4.2 기대 수락 길이와 융합 Batch-2 속도 방정식

길이 $K$인 선형 드래프트 블록에서 평균 토큰 수락률이 $\gamma \in (0, 1)$일 때, 타깃 보너스 토큰을 포함한 스텝당 기대 수락 토큰 수는 다음과 같습니다.

$$\mathbb{E}[\tau] = \frac{1 - \gamma^{K+1}}{1 - \gamma}$$

단일 융합 `TP=4` 패스($M = B \cdot K \le M_{\text{ridge}}$)로 $B$명의 동시 사용자를 검증할 때 사용자당·전체 디코드 처리량은 다음을 따릅니다.

$$\text{TPS}_{\text{user}} = \frac{1000 \cdot \bar{\tau}}{T_{\text{step}}(B \cdot K)}, \qquad \text{TPS}_{\text{agg}} = B \cdot \text{TPS}_{\text{user}}$$

따라서 $B=2$에서 `500 tok/s/user`(`1,000 tok/s` 합산)를 돌파하려면 $T_{\text{step}}(\text{ms}) \le 2.0 \cdot \bar{\tau}$, `1,000 tok/s/user`를 돌파하려면 $\bar{\tau} > T_{\text{step}}(\text{ms})$가 성립해야 합니다.

### 4.3 온칩 Tree-DFlash-2 + 하이브리드 Suffix/PLD 아키텍처

Blackhole의 $M \le 64$ 연산 여유 내에서 선형 16-토큰 상한을 넘어 $\bar{\tau}$를 끌어올리기 위해 세 기법을 결합합니다.

1. **직접 GDDR6 피처 탭**: 타깃 레이어 $l \in \{1, 13, 25, 37, 49\}$가 은닉 상태를 GDDR6에 직접 기록하고, 5-레이어 양방향 SWA DFlash-2 커널이 온칩에서 즉시 수집(`df_fc → enc_norm → df_kv_ctx`)한 뒤 호스트 AVX-512 셀렉터(`< 0.15 ms`)로 `17 KiB/user`(`Top-16` 로짓 + `selector_hidden(256)`)만 반환합니다.
2. **인과 트리 비트마스크 어텐션**: 온칩 `8Q / 1KV` SDPA가 32-노드 임의 투기 트리를 `uint32_t tree_mask[32]` 비트마스크(노드 $j$가 노드 $i$의 조상이면 `bit j = 1`) 한 번으로 병렬 검증합니다.
3. **하이브리드 Suffix / Prompt Lookup (PLD)**: 일부 트리 분기를 프롬프트·이력 대상 $O(1)$ N-그램 접미사 매칭(`glimmer_suffix.hpp`)에 할당합니다. 코드 편집 및 JSON 작업(`B2-KO-3`)에서 $\bar{\tau} \ge 8\text{–}15+$를 달성하여 QB2 실리콘에서 **`809.5 tok/s`**(`orig_rco_hq`) 및 **`888.9–1,078.4 tok/s`**(`orig_bfp4`)를 기록했습니다.

---

## 5. 1M 컨텍스트 어텐션과 $O(T^2)$ 인덱서 병목 돌파

### 5.1 Online Softmax (FlashAttention), Half-Split RoPE 및 하이브리드 KV 압축

쿼리 블록 $Q$와 스트리밍 키-값 블록 $(K^{(j)}, V^{(j)})$에 대해 $N \times N$ 점수 행렬을 실체화하지 않고 L1 SRAM 내에서 정확한 어텐션을 계산하는 Online Softmax 점화식은 다음과 같습니다.

$$m^{(j)} = \max\!\left(m^{(j-1)},\; \operatorname{rowmax}(S^{(j)})\right), \qquad \tilde{P}^{(j)} = \exp\!\left(S^{(j)} - m^{(j)}\right)$$

$$\ell^{(j)} = e^{m^{(j-1)} - m^{(j)}} \ell^{(j-1)} + \operatorname{rowsum}(\tilde{P}^{(j)}), \qquad O^{(j)} = \frac{e^{m^{(j-1)} - m^{(j)}} \ell^{(j-1)} O^{(j-1)} + \tilde{P}^{(j)} V^{(j)}}{\ell^{(j)}}$$

Blackhole에서는 `exp`와 `1/\ell`이 32-레인 SFPU(`sfpu_exp_neg_64`, `sfpu_recip_16`)에서 네이티브로 실행되며, Half-Split RoPE는 YaRN `16×` 주파수 보간과 함께 쌍 $(x_d, x_{d+D/2})$을 회전시킵니다.

$$\begin{pmatrix} x'_d \\ x'_{d + D/2} \end{pmatrix} = \begin{pmatrix} \cos(m \theta_d) & -\sin(m \theta_d) \\ \sin(m \theta_d) & \cos(m \theta_d) \end{pmatrix} \begin{pmatrix} x_d \\ x_{d + D/2} \end{pmatrix}$$

`1,048,576` 토큰에서의 메모리 풋프린트는 모델별 KV 구조로 제어됩니다.
- **Muse-Glimmer-1.5-30B**: `39`개 슬라이딩 윈도우(`SWA-2048` 고정 링 버퍼) + `13`개 전역 NoPE 레이어(`n_kv = 2`).
- **DeepSeek-V4.1-Flash (748.5B)**: YOCO KV 공유(`kv_source_layers = [2, 8, 14, 20]`, `head_count_kv = 1`) + `FP4` 압축 KV(`288 B/row` $\implies$ 1M 전체 슬롯 약 `0.98 GB`).
- **Qwen4-35B-A3B**: `30`개 Gated Delta Net(GDN) 선형 점화 레이어($O(N)$ 연산, 상수 상태 크기):
  $$S_t = \alpha_t S_{t-1}\left(I - \beta_t k_t k_t^\top\right) + \beta_t v_t k_t^\top, \qquad o_t = S_t^\top q_t$$
  및 Top-512 4-토큰 블록(`2,048` 토큰)만 참조하는 `10`개 희소 어텐션(`QSA`) 레이어.

### 5.2 $O(T^2)$ 병목 돌파 — 사례 A: Qwen4-35B-A3B (`tt-lab`, `229s → 58.35s`)

1M 컨텍스트에서 2차 복잡도($O(N^2)$)를 갖는 부분은 10개 QSA 인덱서뿐입니다. `PfStatus` 실리콘 사이클 X-선 프로파일링 결과 DRAM 읽기(`2.68 s`)와 FPU 행렬 곱(`10.63 s`)은 병목이 아니었으며, 480개 RISC-V 스레드가 후보 버퍼 1,024개 도달 시 비정기적으로 `quickselect(1024)`(`~90 µs`)를 호출하고 32-스트립 슬랩마다 동기화하면서 발생하는 **젠센 부등식 꼬리 직렬화**($\mathbb{E}[\max_i X_i] \gg \max_i \mathbb{E}[X_i]$)로 **`43.85 s`가 순수 배리어 대기(`sync_bar`)에 증발**하고 있었습니다.

네 가지 직교 최적화로 이를 해결했습니다.

1. **SFPU `strip_max` 가지치기 + 512 이진 최소 힙 (`src/trisc_qsa.h`, `src/q4_pf_qsa_idx.h`)**:
   - Dst 레지스터의 16-블록 점수 스트립을 `trisc_qsa_hmax8()`로 즉시 축약해 `sc_max_l1`을 생성합니다.
   - 3-명령어 임계값 검사로 1M 컨텍스트 스트립의 **$89.6\%+$**를 즉시 건너뜁니다.
     $$\max_{b \in \text{strip}} s(q, b) < h_{\min} \implies \text{16-블록 스트립 전체 스킵}$$
   - 통과한 후보만 512-원소 이진 최소 힙(`sift_down`, 최대 $\log_2 512 = 9$회 비교)에 갱신하고, ReLU 이후 `0.0f` 블록은 종료 시점에만 보충해 **100% 비트 동일 Top-512**를 보장합니다. 배리어 대기가 **`43.85 s → 2.57 s` (`17.1×`)**로 축소되었습니다.
2. **120-코어 완전 균형 청크 확장 (`4,096 → 7,680` 토큰)**:
   - `4,096` 토큰은 다이당 `256`개 `qb4` 그룹을 120코어에 나눠 16코어가 3배치, 104코어가 2배치를 도는 `28.9%` 불균형을 유발했습니다.
   - `TT_PF_MAX_TOKENS = 7,680` (`30 × 256`)으로 확장해 **모든 120코어에 정확히 `4`배치씩 배분**하고 1M 커널 호출을 `256 → 137회` (`-46.5%`)로 줄였습니다.
3. **Block-4 병합 + F7 LoFi + 열검증 DVFS**:
   - 동적 CMOS 전력은 $P_{\text{dyn}} \propto C V^2 f$를 따릅니다. `--pf-aiclk` 스윕 결과 **`1,300–1,325 MHz`**가 최적 안정점(`49.8°C` 피크, 1M 3회 연속 스로틀링 0; 무제한 `1,350 MHz`는 P300c 전력 드룹 행 발생)으로 검증되었습니다.
   - 최종 실측: **1M Cold TTFT `58.35 s` (`17,960 tok/s`)**, **1M Needle 3/3** 및 **GSM8K 98–99%** 통과.

### 5.3 $O(T^2)$ 병목 돌파 — 사례 B: DeepSeek-V4.1-Flash 748.5B MoE (`M9 → M12 v4.2`)

`256K` 대 `512K` 단독 프로파일링에서 CPU `index_score`는 `170.3 s → 673.7 s` (`3.96×`, 정확한 $O(T^2)$)로 증가해 1M에서 `~2,695 s`(`45분`)에 도달했습니다. `L2, L8, L14`($R = 2$, $K \le 524,288$)가 전체 인덱싱 연산의 **`99.7%` (`6,755 TFLOPs`)**를 차지하기 때문입니다.

```mermaid
flowchart LR
    subgraph M12["M12 v4.2 듀얼 실리콘 L2_PIPE (C=32,768, BH 활용률 98.2%)"]
        direction TB
        IDX["M9a/M10c: BH_CMD_INDEX_TOPK<br/>무손실 BFP8_K (1M당 4.25 MiB/ch)<br/>SFPU ReLU+가중합 + 2-패스 6b 기수정렬<br/>73.1 TFLOP/s (Zen 5 대비 26.3x)"]
        SA["M12b: Zero-PCIe wq_b -> SA -> wo_chain<br/>제자리 Q/O (2.43 MiB/ch, PCIe -2.75 TB)<br/>Baked-s0 FP4->BFP8 LUT + SFPU O_ACC<br/>13.56 ms/L (3.05x, cos=1.0000000)"]
        MOE["M10a/M12a: BH_CMD_PREFILL_MOE<br/>SUB_B=64 + 타일 상주 Y_L1 + WCACHE<br/>120-타일 DIRECT_DMA (burst_t=144)<br/>59,983 tok/s/L"]
        IDX --> SA --> MOE
    end

    subgraph CPU["Zen 5 호스트 AVX-512 (코어 0-7 고정)"]
        HC["Zero-RFO hc_fused + 27.2x i_wproj<br/>+ 19.1x compress_win (완전 중첩)"]
    end

    M12 <-->|"캐시 리팩 0회 (123 GiB NVMe)<br/>CPU Routed Expert 0개"| CPU
```

기존 `123 GiB` NVMe 캐시를 단 1바이트도 리팩하지 않고(`8 MiB/ch` `pf_scratch` 불변량 유지) 1M Cold 프리필을 초기 예측 `~4,600 s`에서 **`1,121.67 s` (`934.1 tok/s`) 무손실** / **`953.70 s` (`1,099.3 tok/s`) M11 Fast**까지 단축한 4대 돌파구입니다.

1. **`M9a/M10c` `BH_CMD_INDEX_TOPK` (`73.1 TFLOP/s` = Zen 5 대비 `26.3×`)**: `E2M1 × pow2` 키를 하드웨어 `BFP8_K`(`136 B/key`, 1M당 `4.25 MiB/ch`)로 비트 무손실 패킹하고 480타일에 분산, `@sfpu()` ReLU+가중합과 2-패스 6-비트 기수 Top-512(`90–99%` 스트립 스킵, `17,936/17,936` 비트 동일 재현율)를 실행합니다.
2. **`M10a/M12a` `BH_CMD_PREFILL_MOE` (`59,983 tok/s/L`)**: 120타일 각각이 `<= 48` 출력 차원(`96–192 B/tok`)만 담당한다는 점에 착안해 **100% L1 상주 `Y_L1`**(GDDR6 0-초기화·RMW 누적·재읽기 제거), 가중치 캐싱(`WCACHE`), 120-타일 병렬 `DIRECT_DMA`(`burst_t=144`)를 결합했습니다.
3. **`M10b/M12b` Zero-PCIe 온칩 `wq_b → SPARSE_ATTN → wo_chain` (`13.56 ms/L`, `3.05×`, `cos=1.0000000`)**:
   - `H = 64` 헤드를 칩당 `16`헤드(`HD = 512`)로 `wq_b`/`wo_chain`과 1:1 정렬합니다.
   - Zero-`0x80` baked-`s0` `13×128` TCM `FP4 → BFP8_KV` LUT, 온칩 Q RoPE(`+0.016 ms`) 및 O 역RoPE + E4M3 블록-32, 하드웨어 SFPU `O_ACC`(`2.90 → 0.51 ms`, `5.7×`)를 융합했습니다.
   - 제자리 덮어쓰기(`o_dram_off == q_dram_off`, `T=1024`에서 `2.43 MiB/ch`)로 1M 기준 **`2.75 TB`의 중복 PCIe `Q`/`O` 전송을 완전 제거**했습니다.
4. **`L2_PIPE` 중첩 + `C=32,768` + 코어 고정**: 청크를 `16K → 32K`로 키워 파이프라인 버블 비율을 `4/12 → 4/20`으로 줄이고 OpenMP(`0–7`)와 `BhPipeWorker`(`11`), `Tp4AsyncReducer`(`12`), `Tp4WorkerPool`(`13–15`)을 완전 분리해 **Blackhole 활용률 `98.2%`**를 달성했습니다.

---

## 6. 시스템 공학: 계층형 Prefix 캐시, 선점형 SmartQueue, 0-VRAM Vision 및 DiT

### 6.1 계층형 Prefix KV 캐시 (GDDR6 → 호스트 DDR5 → NVMe)

접두사 재사용 길이 $T_{\text{hit}}$와 미캐시 증분 $\Delta T = T_{\text{prompt}} - T_{\text{hit}}$에 대해 실효 Warm TTFT는 다음과 같습니다.

$$\text{TTFT}_{\text{warm}} = T_{\text{encode}}(T_{\text{prompt}}) + T_{\text{restore}}(T_{\text{hit}}) + T_{\text{prefill}}(\Delta T)$$

- **`FastSlotBuf` (`mmap` + THP + 8스레드 AVX-512 Non-Temporal 저장)**: `22.1 GB/s` DDR5 대역폭을 달성해 `0.98 GB` 1M DeepSeek KV 슬롯을 **`69.3 ms`**에 저장하고 **`44.3 ms`**에 복원합니다(`1,121.67 s` Cold 대비).
- **증분 `PromptEncoder` (`85×–186×`)**: 1M 프롬프트의 전체 재토큰화 및 1,288-분기 정규식 재컴파일을 제거해 `681–3,901 ms → 4.4–21.0 ms`로 단축했습니다.
- **실측 1M Warm TTFT**:
  - **DeepSeek-V4.1-Flash (748.5B)**: 활성 KV **`129.2 ms`** (`ΔT=4`) / `0.98 GB` RAM 슬롯 복원 포함 **`598.6 ms`** (`ΔT=31`).
  - **Qwen4-35B-A3B (`tt-lab`)**: 호스트 RAM **`1.83 s`–`3.39 s`** / 재부팅 후 NVMe 복원 **`6.35 s`**.

### 6.2 캐시 인지 선점형 `SmartScheduler` 및 무손실 `kv_only=1` 슬라이싱

단순 FIFO 큐에서는 256K–1M 대형 Cold 요청 하나가 가속기를 수십 분간 점유해 대화형 사용자를 차단합니다. `smart_queue.py` + `ds4_main.cpp`는 이를 정확도 손실 없이 해결합니다.

1. **수학적 완전 배증-청크 LCP**: 64개 슬롯에 대해 연속 배증 청크(`step: 64 → 256 → 1024 → 4096 → 16384`) + 첫 불일치 구간 이진 탐색으로 정확한 최장 공통 접두사 $T_{\text{hit}}$를 계산합니다(**$O(\log L)$ 불일치 탐색, 전 구간 `[0..1,048,576)` 거짓 양성 0건**).
2. **4-레인 우선순위 + 사용자별 DRR 및 에이징**:
   - **P0 Express** ($\Delta T \le 64$, 활성 슬롯 친화성) $\succ$ **P1 Interactive** ($64 < \Delta T \le 8,192$, 사용자별 Deficit Round Robin + `20 s` 경과 시 P0 승격) $\succ$ **P2 Sliced Bulk Cold** ($\Delta T > 8,192$, `60 s` 기아 방지 보장 슬라이스) $\succ$ **P3 Idle Prewarm** (즉시 양보).
3. **무낭비 `kv_only=1` YOCO 슬라이싱**: P2 대용량 프롬프트의 중간 슬라이스는 `GEN 0 kv_only=1 after=<N>`으로 실행해 **YOCO `L21..L39` 및 드래프터 시딩을 100% 생략**(`0.0%` 추가 연산, 단일 실행 대비 `max_diff = 0.00e+00` 비트 동일)하며 `8K`/`16K` 슬라이스 경계마다 `FastSlotBuf`로 P0/P1 대기자에게 양보합니다.
4. **혼잡 시에만 작동하는 적응형 M11 프리필**: 단독 사용자는 100% 무손실(`exact`)을 유지하고, P0/P1 대기자가 경합할 때만 RAII `ScopedPrefillOverride`가 `T >= 256` Cold 슬라이스에 `--prefill-mode fast`(`e=4, topk=256`, 디코드는 항상 `e=6, topk=512` 불변)를 자동 활성화합니다.
5. **실리콘 검증 (S3 부하 테스트)**: 5명의 동시 대화형 사용자가 `256K` 벌크 요청(`379.67 s`)을 선점해 **`17.10–19.37 s` (`19.3×–21.8×` 단축)** 만에 완료하며 6개 스트림 모두 100% Needle 통과.

### 6.3 0-VRAM CPU Vision 사이드카 아키텍처

Muse-Glimmer(`:8019`), DeepSeek(`mmproj-Q8_0`), Qwen4(`SC117-BF16-F3`)는 ViT 가중치와 이미지 활성화를 GDDR6에 올리지 않고 **호스트 Zen 5 AVX-512 CPU**에서 전처리한 정규화 BF16 패치 임베딩을 4-다이 텍스트 엔진으로 직접 스트리밍합니다.
- **GDDR6 추가 점유**: 4개 다이 전체 **`0 B`**.
- **실측 응답 시간**: `1.27 s`(Muse-Glimmer), `1.70–1.80 s`(DeepSeek-V4.1-Flash), OCR·도형·다중 이미지 4/4–5/5 통과.

### 6.4 비디오 + 오디오 Diffusion Transformer (DiT) 정밀도·메모리 최적화 (`MiniMax-H3`)

`1344×768` 4-스텝 Video+Audio DiT(`tt-dit` Arm I, `1×4` `TP=4` 메시):
- **선택적 혼합 정밀도 연산**: 연산량이 큰 DiT 선형 투영은 **`LoFi`**로 낮추되 Flash SDPA는 **`HiFi2`**로 보존하여 Warm E2E 지연을 **`37%`**(`76.9s → 48.89s`, `1.58×`), Cold E2E를 **`53.6%`**(`105.49s → 48.98s`, `2.15×`) 단축하면서도 화질(**`PSNR 34.23 dB` / `PCC 0.9975`** vs 기존 `34.0 dB / 0.9955`)을 유지·향상시켰습니다.
- **`11×10` Matmul 그리드 튜닝 + 4-모델 상주 + 스마트 VAE 축출**: 캐시 풋프린트를 `115 GB → 75.7 GB`(`-39.3 GB`, `+4.14 GB` OOM 여유)로 압축해 연쇄 `fl2va`(`370f`) 및 최대 `739f`(`30.8 s`) `ref2va`를 OOM 없이 실행합니다.

---

## 7. 베어메탈 실리콘 안전 및 검증 불변량

QB2의 모든 펌웨어 빌드(`bh-muse-1k`, `bh-gsq-tp4`, `tt-lab`)와 프로덕션 배포는 다음 7가지 하드웨어 불변량을 필수 게이트로 강제합니다.

| 불변량 / 게이트 | 정확한 기준 및 메커니즘 | 방지하는 장애 유형 |
|---|---|---|
| **`FORBIDDEN_FP_INSN_CHECK`** | 펌웨어 ELF 내 스칼라 RV32F 명령어 `0`개 | 베어메탈 RV32IM Tensix 코어의 미처리 FPU 트랩 |
| **`ARC_SCRATCH_ZERO_CHECK`** | `[0x10, 0x20)` ARC 스로틀 레지스터 및 `CSR 0x7c0` 보존 | 열 스로틀 오염 또는 ARC 펌웨어 록업 |
| **스택 경계 (`check_stack.py`)** | `BRISC < 7,168 B`, `TRISC < 1,024 B`, 스택 카나리 오류 `0/480` | 깊은 호출 스택으로 인한 L1 스크래치 침범 |
| **NoC 및 DRAM 버스트 법칙** | 모든 NoC 읽기에 `noc_reads_landed` 배리어; `>= 4 KiB` 버스트 (SYS-1419) | 레이스 컨디션 및 Blackhole GDDR6 소버스트 대역폭 급락 |
| **열·전력 안전 정지** | `--max-temp 85`, 지속 `46–51°C`, AICLK `<= 1,325 MHz` | P300c 전력 드룹 행(무제한 `1,350 MHz`에서 실측 발생) |
| **런타임 전환 리셋** | 베어메탈 ↔ `tt-metal` 전환 시 `tt-smi -r 0,1,2,3 && sleep 2` | 이기종 런타임 간 잔류 ERISC/Tensix 상태 행 |
| **무손실 일치 및 JSON 리시트** | Ethernet 재훈련 `0`회, `64/64` 그리디 비트 동일 검증, JSON 리시트 저장 | 미탐지 정확도 저하 및 미검증 벤치마크 기록 |
