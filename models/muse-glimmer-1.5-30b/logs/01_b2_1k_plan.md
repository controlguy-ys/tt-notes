# Muse-Glimmer-1.5-30B (`IQ3_XXS`) QB2 Batch 2 — 1유저 `1,000+ tok/s` 극한 엔진 계획

> **Traceability**: `request_id: e4b7c291-5a83-4d60-9f14-7c2a8e5b3d19` | `work_id: a8f3d612-7c49-4b85-8e21-4d9c6a1f3b72` | `run_id: c1d9e475-3b62-4a91-b508-2e7f9c4a6d83`  
> **Target**: QB2 (`4× Blackhole P300c`, 480 Tensix 타일, 128 GiB GDDR6)에서 **`Batch = 2` 동시 실행 시 1유저 기준 `> 1,000 tok/s` (합산 `> 2,000 tok/s`)**  
> **Model**: `~/models/Muse-Glimmer-1.5-30B-GSQ-RCO-GGUF` (`IQ3_XXS`, `rev 910b6e20`, 비임베딩 `26.51B` = `9.94 GB @ 3.00 bpw`, BF16 대비 품질 회복률 `99.7%`) + `dflash-Muse-Glimmer-1.5-30B-Q4_K.gguf` (`1.755 GiB`, 5L, `block_size=16`)

---

## 1. 물리적 루프라인 검증 (실측 GGUF & QB2 실리콘 기준)

`Batch = 2`에서 **1유저당 `> 1,000 tok/s`**(`합산 > 2,000 tok/s`)를 넘기기 위한 핵심 부등식은 다음과 같습니다.

$$\text{tok/s/user} = \frac{\tau \times 1000}{T_{\text{step}}(\text{ms})} > 1000 \quad \Longleftrightarrow \quad \mathbf{\tau > T_{\text{step}}(\text{ms})}$$

여기서 $\tau$는 스텝당 1유저가 평균 수락(accept)하는 토큰 수, $T_{\text{step}}$은 2명분을 동시에 검증·드래프트하는 1스텝 소요 시간입니다.

### 왜 `DP=2 × TP=2`가 아니라 **`TP=4` Fused `Batch=2`**만 가능한가?
- **`DP=2 × TP=2`** (유저당 2칩): 칩당 가중치 읽기만 `4.97 GB` → 실측 `430 GB/s` 기준 DRAM 읽기 하한만 **`11.6 ms`**(+ All-Reduce·드래프터 포함 `15~17 ms`). 1유저 `1,000 tok/s` 물리적 불가.
- **`TP=4` Fused `Batch=2`** (4칩 전체가 2유저를 한 GEMM으로 동시 처리):
  - 칩당 가중치가 **`2.485 GB`**로 반감(`~5.8 ms` DRAM 읽기).
  - 4칩 480 Tensix 타일의 FPU 연산 루프라인 능선(`M_ridge`)은 LoFi/HiFi2 기준 **`M ≈ 80~96` 토큰 행**입니다.
  - 따라서 `B=2 × K=32` (`M=64`) 또는 `B=2 × K=48` (`M=96`)을 1회 DRAM 읽기로 동시 검증해도 **메모리 대역폭 병목 영역 안에 머물러**, 두 유저 모두 4칩 합산 대역폭(`~1.72 TB/s`)을 거의 손실 없이 공유합니다.

### 1스텝 밀리초 예산 (`T_step` 목표: `9.5 ~ 11.0 ms`)

| 구간 | 현재 TTNN (`B=2, 2×16`) | **신규 베어메탈 `bh-muse-1k` (`TP=4, B=2, M=64`)** | 물리 하한 (`512 GB/s`) |
|---|---:|---:|---:|
| **Target 52L + LM Head 가중치 읽기** (`4.50 → 2.25~2.48 GB/칩`) | `~14.5 ms` | **`5.2 ~ 5.8 ms`** (`HW UNPACR {TQ1_75, BFP2, BFP4, BFP8}` + `KM_PACKED`) | `4.85 ms` |
| **104× `TP=4` All-Reduce (`M=64`)** | `~5.2 ms` (TTNN CCL) | **`2.0 ~ 2.8 ms`** (8-링크 ETH 링 + **`BFP8` 압축 페이로드 `-47%`**) | `~1.8 ms` |
| **Attention + Norms + RoPE + SwiGLU** (`39 SWA + 13 NoPE`, `n_kv=2`) | `~2.0 ms` | **`0.8 ~ 1.1 ms`** (온칩 퓨즈드 `EXPERT_BATCH` + 온칩 SA) | `~0.6 ms` |
| **DFlash-2 5L 드래프터** (`250~350 MB/칩` + 10× AR + Selector) | `~1.8 ms` | **`1.3 ~ 1.8 ms`** (온칩 상주, `BFP4/BFP2` MLP + 2-라운드 트리) | `~0.9 ms` |
| **합계 `T_step` (2유저 동시 처리)** | **`23.5 ms`** | **`9.5 ~ 11.5 ms`** (`87 ~ 105 steps/s`) | **`~8.2 ms`** |

### 정직한 수락률($\tau$) 경계 분석
`T_step = 10.0 ms` 달성 시, **1유저 `1,000 tok/s`를 넘기려면 $\tau \ge 10.0$**이 필요합니다.
- **기존 선형 DFlash-2 (`block_size = 16`, `K=16`)**: 수학 그리디 $\tau \approx 7.6$, 코드 $\tau \approx 3.6\text{–}6.5$, 일반 산문 $\tau \approx 3.1$ (최대 상한이 16이라 평균 10 돌파가 구조적으로 어려움).
- **해법 — `M = 64~96` 여유 연산을 활용한 3중 투기(Speculation) 확장**:
  1. **Tree-DFlash (`32~48` 노드/유저)** + **2-스텝 체인 드래프트 (`16 → 31` 깊이)**: 1차 블록에서 확신도가 낮은 분기점에 top-k 트리를 전개하고, 최고 확률 경로 뒤에 2차 DFlash-2 블록을 이어 최대 검증 깊이를 `16 → 31`로 확장 ($\tau$ `+45~80%` 상승).
  2. **하이브리드 Suffix / Prompt Lookup (PLD) 브랜치**: 32~48 노드 중 8~16개를 프롬프트·이전 턴·코드 컨텍스트 N-gram 매칭 브랜치에 할당(코드 편집·리팩토링·에이전트 툴콜에서 $\tau = 12\text{–}25+$).
  3. **무손실 vs 선택적 완화 수용 경계**:
     - **100% 무손실 검증(Strict Lossless)**: 수학·코드·에이전트/JSON/구조화 출력에서 **$\tau \approx 10\text{–}16 \rightarrow$ 1유저 `1,000 ~ 1,600+ tok/s` (`B=2` 합산 `2,000 ~ 3,200+ tok/s`)** 달성 가능. 반면 자유 창작 산문(`temp=1.0`)은 모델 자체의 엔트로피 한계 때문에 무손실 기준 **`~450 ~ 650 tok/s/user`**(`합산 ~900 ~ 1,300 tok/s`)가 물리적 한계입니다.
     - **완화 수용 옵션(`--spec-relaxed`, Typical / $\varepsilon$-Acceptance)**: 자유 텍스트에서도 1유저 `1,000+ tok/s`가 필요할 때 선택적으로 활성화하는 고신뢰 완화 모드.

---

## 2. 재사용 가능한 QB2 실리콘 자산 (이미 검증 완료)

처음부터 새로 짜지 않고 QB2에 이미 구축·검증된 4개 자산을 `~/bh-muse-1k` 격리 워크스페이스에 통합합니다.

| 기존 QB2 자산 | 위치 | 재사용 모듈 |
|---|---|---|
| **`bh-gsq-tp4` 펌웨어** (`11,126` LOC) | `~/bh-gsq-tp4` | `BH_FMT_TQ1_75 (1.75)` / `BFP2 (2.50)` / `IQ3 (3.75)` / `BFP4 (4.50)` / `BFP8 (8.50)`, `KM_PACKED` SrcA 재사용 GEMM(`B=9..64`), `EXPERT_BATCH` 퓨즈드 SwiGLU, `EXEC_RING`, `OUT_BF16`, HW SFPU |
| **`bh-gsq-engine` Muse 러너** (`833` LOC) | `~/bh-gsq-engine/src/bh_glimmer.cpp` | Muse-Glimmer-1.5-30B 52L 토폴로지(`39 SWA-2048 + 13 NoPE`, `q/k_norm`, `attn_gate`, `post_norm`, `softcap=20`, `logit_scale`) |
| **`tt-lab-1m-opt` ETH 링 펌웨어** | `~/tt-lab-1m-opt/src/eth_coll_fw.cpp` | QB2 4칩 8-링크 Ethernet 링 All-Reduce(호스트 PCIe 왕복 제거) |
| **GGML 디양자화 라이브러리** | `~/qwen4-sc117-iq3xxs/tools/libggml_dequant.so` | `IQ3_XXS.gguf` (14종 혼합 양자화) + `dflash-Q4_K.gguf`를 정확히 언팩하여 Blackhole 타일로 오프라인 패킹 |

---

## 3. 단계별 실행 계획 (라이브 `:8010` 무중단 빌드 → 실칩 검증)

```mermaid
flowchart LR
    P0["P0: GGUF->BH 패커<br/>IQ3_XXS + DFlash<br/>(2.25~2.48 GB/칩)"] --> P1["P1: TP=4 Fused M=32..64<br/>KM_PACKED + 퓨즈드 SwiGLU<br/>+ 8-링크 BFP8 ETH 링"]
    P1 --> P2["P2: 온칩 52L Attention<br/>+ 온칩 5L DFlash-2<br/>(Tree-32/48 + PLD)"]
    P2 --> P3["P3: 실칩 벤치 & 튜닝<br/>T_step <= 10.5ms<br/>B=2 1유저 1,000+ tok/s"]
    P3 --> P4["P4: OpenAI HTTP 서빙<br/>+ LiteLLM 연동 & 승격"]
```

- **Phase 0 — `IQ3_XXS` & `DFlash-2` Blackhole 오프라인 패커 (무중단)**
  - `Muse-Glimmer-1.5-30B-GSQ-RCO-IQ3_XXS.gguf`의 313개 RCO 텐서와 `IQ3_XXS.rco-allocation.txt`를 읽어 Blackhole HW-UNPACR 포맷(`TQ1_75`, `BFP2_b`, `BFP4_b`, `BFP8_b`, 필요 시 `BH-IQ3`)으로 정확히 패킹(`~2.40 GB/칩`, 패킹 전후 코사인 유사도·KL 검증).
  - `dflash-Muse-Glimmer-1.5-30B-Q4_K.gguf` 5개 레이어 + `fc` + `conv_proj` + `selector`를 `TP=4`로 샤딩(`~300 MB/칩`).
- **Phase 1 — `M=32..64` Fused `B=2` MatMul + 8-링크 `BFP8` ETH 링 All-Reduce (무중단 빌드)**
  - `bh-gsq-tp4`의 `KM_PACKED` `SrcA` 재사용 GEMM과 `EXPERT_BATCH`(퓨즈드 `gate/up → SFPU SwiGLU → down`)를 Muse `d=6656, d_ff=19968` 차원에 맞춤.
  - `eth_coll_fw` 기반 8-링크 ETH 링에 `BFP8` 압축 All-Reduce를 적용해 104회 합산 시간을 **`<= 2.5 ms`**로 압축(호스트 CPU 개입 0).
- **Phase 2 — 온칩 하이브리드 Attention + Tree-DFlash (`32~48` 노드/유저) + PLD (무중단 빌드)**
  - `B=2` 트리 마스크 Attention(`39 SWA-2048 + 13 NoPE`, `n_kv=2`)을 온칩으로 올려 레이어당 호스트 왕복 제거.
  - `dflash-2` 5L 온칩 드래프터 + **2-스텝 체인 트리 전개 (`K=32~48/user`)** + **Suffix/PLD 브랜치** + 선택적 `--spec-relaxed` 플래그 구현.
- **Phase 3 — 실칩 단계별 게이트 검증 (테스트 시점에만 `:8010` 일시 중단)**
  1. `M=64` 1-레이어/52-레이어 마이크로벤치: `T_step <= 10.5 ms`, `bad_canary/err = 0/480`, `T_ar <= 2.5 ms`.
  2. 정확도 게이트: `B=1` / `B=2` 무손실 greedy `64/64` bit-identical (`plain` vs `Tree-DFlash`), AIME/코드/한국어 품질 회귀 확인.
  3. **`Batch = 2` 성능 게이트**: 수학·코드·에이전트 벤치에서 **1유저 `>= 1,000 tok/s` (`B=2` 합산 `>= 2,000 tok/s`)** 달성 및 워크로드별(`Math / Code / Agent / Prose`) 실측표 기록.
- **Phase 4 — 서빙 통합**
  - 기존 OpenAI 호환 서버 / LiteLLM 연동 및 롤백 경로(`muse-glimmer-15-qb2`) 보존.

---

## 착수 전 확정 사항 (2가지)

1. **수락 정책(Verification Mode)**: **100% 무손실 검증을 기본**으로 두고(수학·코드·에이전트에서 1유저 `1,000+ tok/s`), 자유 산문에서도 `1,000+ tok/s`가 필요할 때 켜는 **`--spec-relaxed` 옵션을 함께 넣는 구성**으로 진행할까요?
2. **가중치 포맷 우선순위**: 최고 속도를 위해 **`IQ3_XXS`의 RCO 민감도 순위를 그대로 따르되 Blackhole 0-사이클 하드웨어 UNPACR 조합(`TQ1_75 + BFP2 + BFP4 + BFP8`, `~2.35~2.48 GB/칩`)**을 1순위로 패킹하고, 품질 민감 레이어만 선택적으로 `BH-IQ3`를 섞는 전략으로 바로 Phase 0~2 빌드까지 착수할까요?
