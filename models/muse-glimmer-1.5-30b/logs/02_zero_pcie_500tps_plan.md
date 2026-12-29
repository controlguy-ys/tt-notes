# Muse-Glimmer-1.5-30B QB2 `500+ tok/s/user` (`Batch = 2`, 100% 무손실) Zero-PCIe 온칩 엔진 계획

> **Campaign Metadata**
> - **Traceability**: `request_id: 4c8b2e51-9f37-4a62-b109-7e5d3a8c6f14` | `work_id: a8f3d612-7c49-4b85-8e21-4d9c6a1f3b72` | `run_id: e7a3c915-4d28-4b60-9f42-1c8e5a7b3d60`
> - **Hardware**: QuietBox 2 (`2× Blackhole P300c = 4× Blackhole 다이`, 480 Tensix 타일, 130.56 GiB GDDR6, 8-링크 ETH 링, 실측 `430 GB/s/다이`)
> - **Target KPI**: **`Batch = 2` 동시 추론 시 1유저 `≥ 500 tok/s` (합산 `≥ 1,000 tok/s`)**, **100% 무손실 검증(완화 수용 없음)**, 원본 BF16 품질 보존(`avg_cos ≥ 0.990`, 그리디 반복 0건)
> - **Verified Baseline (`bh-muse-1k` Turbo V2, 실칩 측정 완료)**:
>   - `hw40` (`BFP4+BFP8`, `4.20 GB/다이`, `2.81s` 부팅, `32/32` 무손실 일치): Plain `B=1` **`68.4 tok/s`**, Fused `Batch=2` `2×12` **`222.6 tok/s` 합산 (`111.3 tok/s/유저`, `T_step = 45.20 ms`)** — 기존 TTNN `Fused 2×16 Turbo`(`167.0 tok/s`) 대비 **`+33%`**
> - **Ready Assets on QB2**:
>   - 원본 BF16 체크포인트: `~/models/Muse-Glimmer-1.5-30B` (`rev 4bc2b405`, `55.49 GiB`, 12 샤드 — 이중 양자화 0)
>   - 공식 DFlash-2 어시스턴트: `~/.cache/huggingface/hub/models--meta-models--Muse-Glimmer-1.5-30B-assistant` (BF16) + `dflash-Muse-Glimmer-1.5-30B-Q4_K.gguf`
>   - ISTA-DASLab RCO 민감도 맵: `~/models/Muse-Glimmer-1.5-30B-GSQ-RCO-GGUF/tensor-allocation/Muse-Glimmer-1.5-30B-GSQ-RCO-IQ3_XXS.rco-allocation.txt`
>   - 베어메탈 베이스라인: `~/bh-muse-1k` (`60 KiB` BRISC ELF, `101 KiB` `.text` 여유, `FORBIDDEN_FP=0`, `stack=816/7168 B`)
>   - 8-링크 ETH 링 펌웨어: `~/tt-lab-1m-opt/src/eth_coll_fw.cpp`, `eth_fw.cpp`, `eth_layout.h`, `eth_entry.S`
>   - Suffix/PLD & Selector 참조: `~/strata-bh/engine/src/glimmer/glimmer_suffix.hpp`, `glimmer_cpu_selector.hpp`

---

## 1. 왜 지금 `111 tok/s/유저`에서 막혔으며, 어떻게 `500+ tok/s/유저`를 뚫는가?

100% 무손실 `Batch = 2`에서 **1유저 `≥ 500 tok/s` (합산 `≥ 1,000 tok/s`)**를 넘기려면 다음 부등식을 만족해야 합니다.

$$\text{tok/s/user} = \frac{1000 \cdot \tau}{T_{\text{step}}(\text{ms})} \ge 500 \quad \Longleftrightarrow \quad \mathbf{T_{\text{step}}(\text{ms}) \le 2.0 \cdot \tau}$$

방금 실칩에서 측정한 `bh-muse-1k` Turbo V2(`hw40`, `2×16`)의 `T_step = 52.94 ms` 분해 결과는 **정확한 병목과 해법**을 0.1 ms 단위로 보여줍니다.

| 구간 | 현재 실측 (`hw40`, `B=32`, PCIe 경유) | 병목 원인 | **목표 (`Zero-PCIe` 온칩, `B=32..64`)** |
|---|---:|---|---:|
| **Target 52L + LM Head DRAM/FPU** | `~9.0 ms` (`3.80 GB/칩`) | `BFP4` 단일 포맷(`4.5 bpw`) | **`6.2 ~ 6.6 ms`** (원본 BF16 → `BH-IQ3/RCO` `~2.80 GB/칩`) |
| **레이어당 PCIe 활성화 왕복** (`QKV+O+FFN`) | **`~22.0 ms`** | QB2 카드당 PCIe x8 (`~6 GB/s/칩`) × `~130 MB/칩` | **`0.0 ms`** (전 레이어 온칩 상주, PCIe 왕복 완전 제거) |
| **104× `TP=4` All-Reduce + Post/Next Norm** | `2.50 ms` *(+PCIe 포함 `~18 ms`)* | 호스트 CPU 경유 | **`2.3 ~ 2.7 ms`** (온칩 8-링크 ETH 링 + `BFP8` 압축 `-47%`) |
| **Target Attention (`39 SWA + 13 NoPE`, `n_kv=2`)** | `6.42 ~ 10.94 ms` | 호스트 CPU AVX-512 + PCIe 왕복 | **`1.6 ~ 2.0 ms`** (GDDR6 KV + 칩당 `8Q/1KV` 온칩 SDPA) |
| **DFlash-2 5L (Ingest + Draft + Selector)** | `9.95 ms` | 호스트 PCIe 왕복 + Conv/Attn CPU | **`1.5 ~ 1.8 ms`** (GDDR6 탭 직결 + 온칩 5L + `17 KiB` Selector) |
| **합계 `T_step` (2유저 동시 처리)** | **`52.94 ms`** (`45.20 ms` @ `2×12`) | 호스트·PCIe가 전체의 **`78%`** | **`11.8 ~ 13.1 ms`** (`76 ~ 85 steps/s`) |

### `T_step = 12.5 ms` 기준 무손실 `Batch = 2` 목표 속도 매트릭스

| 워크로드 / 투기 방식 | 평균 수락 길이 $\tau$ (100% 무손실) | **1유저 속도 (`tok/s/user`)** | **Batch 2 합산 (`tok/s`)** | `500+` 목표 |
|---|---:|---:|---:|---|
| 선형 `2×16` 수학·코드 (실측 `τ=5.3~6.5`) | `5.3 ~ 6.5` | `424 ~ 520` | `848 ~ 1,040` | 경계 돌파 |
| **Tree `2×24 / 2×32` + PLD 수학·코드·에이전트** | **`7.5 ~ 11.0`** | **`600 ~ 880 tok/s/유저`** | **`1,200 ~ 1,760 tok/s`** | **초과 달성** |
| 코드 리팩토링·툴콜 (PLD 고적중) | `12.0 ~ 16.0` | **`960 ~ 1,280+ tok/s/유저`** | **`1,920 ~ 2,560+ tok/s`** | **초과 달성** |
| 자유 창작 산문 (`temp=1.0`, 엔트로피 한계) | `3.8 ~ 4.8` | `304 ~ 384 tok/s/유저` | `608 ~ 768 tok/s` | 모델 엔트로피 상한 |

---

## 2. 아키텍처 전환: 1-Doorbell Zero-PCIe 온칩 파이프라인

```mermaid
flowchart LR
    Host["Host C++20<br/>BF16 Embed Lookup<br/>+ 17 KiB Selector<br/>+ Suffix/PLD Tree"] -->|"Step당 1회 (<=416 KiB)<br/>BH_CMD_MUSE_STEP52"| C0["Blackhole 4칩 온칩 루프 (52L, PCIe=0)"]
    subgraph OnChip["4× Blackhole P300c (480 Tensix + 8-Link ETH Ring)"]
        direction TB
        C0 --> QKV["QKVGate (BH-IQ3/BFP4/BFP8)<br/>+ 온칩 QK-Norm · RoPE · GDDR6 KV"]
        QKV --> SDPA["온칩 Causal/Tree SDPA<br/>(칩당 8Q / 1KV 헤드) + SFPU Gate"]
        SDPA --> OAR["O_proj → 8-링크 BFP8 ETH 링 AR<br/>+ 온칩 PostNorm · Residual · FFNNorm"]
        OAR --> FFN["Fused FFN (gate+up → 120T SFPU SwiGLU → down)<br/>→ 8-링크 BFP8 ETH 링 AR + Tap GDDR6 저장"]
        FFN -->|"l=0..51 반복"| QKV
        FFN -->|"l=51 완료"| LM["온칩 LMHead Top-1<br/>(128 B argmax 반환)"]
        FFN -.->|"5개 Tap GDDR6 직결"| DF["온칩 DFlash-2 5L<br/>(Ingest + Conv + Bidir SWA + Top-16)"]
    end
    LM -->|"128 B"| Host
    DF -->|"17 KiB/유저"| Host
```

**호스트 ↔ Blackhole PCIe 트래픽 변화 (1스텝, `B=32` 기준)**:
- **이전 (`bh-muse-1k` Turbo V2)**: **`~130 MB/칩`** (`~22 ms` PCIe 병목)
- **전환 후 (`Zero-PCIe` 온칩)**: 입력 임베딩 `416 KiB` + 출력 `128 B` + DFlash Selector `34 KiB` = **`~0.45 MB/칩` (`289×` 감소, `< 0.12 ms`!!)**

---

## 3. 마일스톤별 실행 계획 (`M0` → `M5`)

### M0. 원본 BF16 → Blackhole GSQ-RCO 직접 패커 (이중 양자화 제거, 무중단)
- **목표**: `IQ3_XXS.gguf` 재양자화 대신 **원본 `~/models/Muse-Glimmer-1.5-30B` (BF16)**와 **원본 BF16 `Muse-Glimmer-1.5-30B-assistant`**에서 `IQ3_XXS.rco-allocation.txt` 민감도 순위만 차용해 직접 패킹.
- **포맷 배분 (`orig_rco31` 프리셋, 목표 `~2.80 GB/칩` 타깃 + `0.35 GB/칩` 드래프터)**:
  - `attn_k`, `attn_v` (104개): **`BH_FMT_BFP8`** (`8.50 bpw`)
  - `output.weight` + 상위 민감 텐서 (`IQ3_S`, `Q3_K`, `IQ4_XS`, `Q4_K`): **`BH_FMT_BFP4`** (`4.50 bpw`, `gsq_opt=true`)
  - 중위 민감 텐서 (`IQ2_S`, `Q2_K`, `IQ3_XXS`): **`BH_FMT_IQ3`** (`3.75 bpw`, 텐서별 Lloyd-Max 8-레벨 비균일 코드북, SQNR `~17.5 dB` — `BFP2` 대비 `+7 dB`!)
  - 최하위 민감 텐서 (`IQ1_S`, `IQ1_M`, `IQ2_XXS` 일부 24~40개): **`BH_FMT_BFP2`** (`2.50 bpw`, `gsq_opt=true`; `TQ1_75` 제외)
  - 대조 기준선 `orig_bfp4` (`3.80 GB/칩`, 순수 `BFP4+BFP8`)도 함께 패킹해 정확도 A/B 기준으로 사용.
- **주의 불변식**: 원본 HF Safetensors의 target RoPE 방향(**half-split `(d, d+64)`**)과 GGUF의 interleaved `(2d, 2d+1)` 차이를 Layer 0 출력으로 즉시 교차 검증.
- **통과 게이트**:
  - `orig_rco31` 타깃 크기 `≤ 2.95 GB/칩`, `avg_cos ≥ 0.990`, `min_cos ≥ 0.960`
  - 4개 기준 프롬프트(수학 `5050`, Python DP, Ring AR, C++20 이진탐색)에서 그리디 반복 0건 및 `orig_bfp4`와 동등 품질 확인.

### M1. 8-링크 Blackhole Ethernet 링 `BFP8` 압축 All-Reduce (`ERISC1` + `BRISC`)
- **목표**: `~/tt-lab-1m-opt/src/eth_coll_fw.cpp` + `eth_layout.h`를 `~/bh-muse-1k/src/eth/`에 통합해, 4칩 간 104회 All-Reduce를 호스트 개입 없이 온칩 8-링크 ETH 링으로 완결.
- **핵심 최적화**:
  - **2-링크/페어 스트라이프드 링**: 칩당 `d=6656`을 4청크(`1664` cols)로 분할, 인접 칩 간 2링크 동시 양방향 전송(`ETH_RELAY_FAN`으로 수신 즉시 워커 타일 L1에 팬아웃).
  - **`BFP8_b` 압축 페이로드**: `BF16` (`416 KiB` @ `B=32`) → `BFP8_b` (`221 KiB`, `-47%` 링크 대역 절감, 16-원소 공유 지수로 오차 `< 1e-3`).
  - **퓨즈드 Epilogue (`AR + post_norm(1e-8) + residual + next_norm(1e-5)`)**: 리덕션이 끝난 120타일이 각자 맡은 `416` 스트립의 `post_norm`·잔차 합·다음 레이어 `rms_norm`을 온칩에서 바로 완료해 다음 `QKV`/`FFN` 입력 L1에 배치.
- **통과 게이트**:
  - 4칩 실칩 마이크로벤치: `B=32, d=6656` 104회 연속 AR **`≤ 2.8 ms`** (`≤ 27 us/AR`)
  - CPU FP32 참조 대비 코사인 유사도 **`≥ 0.9999`**, `0` 링크 드롭, `bad_canary/err = 0/480`.

### M2. 100% 온칩 52레이어 Target Forward (`BH_CMD_MUSE_STEP52`, PCIe=0)
- **목표**: `QKVGate → QK-Norm/RoPE/KV-Append → Causal/Tree SDPA → Sigmoid Gate → O_proj → ETH AR → Fused FFN → ETH AR` 52레이어 전체 + `LMHead Top-1`을 **단 1회 도어벨**로 온칩 실행.
- **온칩 Attention 설계 (칩당 `8 Q` 헤드 / `1 KV` 헤드 — `n_kv = 2`의 축복!)**:
  - 각 칩의 120타일을 `8 Q` 헤드 × `15` 타일(또는 `B=32` 행 × `8` 헤드 = `256` 워크유닛 → 타일당 `2~3` 워크유닛)로 균등 분산.
  - KV 캐시는 **각 칩 GDDR6에 직접 상주** (`39` SWA-2048 링 버퍼 + `13` Global NoPE 블록 테이블, `BFP8_b` 포맷, `Batch=2` 256K 기준 칩당 `< 5 GiB` — 여유 GDDR6 `29 GiB` 대비 넉넉).
  - **Tree Attention 마스크 지원**: `uint32_t tree_mask[32]`(유저당 최대 32노드 부모-자식 인과 비트마스크)를 64바이트 헤더에 실어, 선형(`2×16`)과 트리(`2×24 / 2×32`) 검증을 동일 커널에서 0-오버헤드로 처리.
  - **Tap 캡처**: `l ∈ {1, 13, 25, 37, 49}` 완료 시 잔차 `x`를 각 칩 GDDR6의 `df_tap_buf`에 직접 기록(PCIe 복사 0).
- **통과 게이트**:
  - `B=1`, `B=16`, `B=32` (`2×16`)에서 기존 CPU Attention 기준과 **그리디 `64/64` bit-identical**
  - 52L + LM Head 전체 온칩 실행 시간: `B=32` **`≤ 10.5 ms`** (`orig_rco31`), `B=48/64` **`≤ 11.8 ms`**
  - `FORBIDDEN_FP_INSN=0`, `check_stack.py` PASS, `ARC_SCRATCH_ZERO=PASS`.

### M3. 100% 온칩 5레이어 DFlash-2 드래프터 (`BH_CMD_MUSE_DFLASH5`, PCIe=0)
- **목표**: Target 검증 직후 GDDR6에 남아 있는 5개 탭을 호스트로 올리지 않고 온칩에서 바로 수락 토큰분만 `df_fc → enc_norm → df_kv_ctx` 인제스트한 뒤, 5레이어 양방향 SWA DFlash-2를 온칩 완결.
- **구현 핵심**:
  - 각 DFlash 레이어의 `conv_proj(1664)` → 온칩 동적 `conv(side=0)` → `QKV(1536)` → 온칩 양방향 SWA SDPA(칩당 `8Q/2KV`) → `O_proj` → `ETH AR` → `conv(side=1)+res+ffn_norm` → `Fused FFN` → `ETH AR` → `conv(side=1)+res`.
  - 최종 출력에서 공유 `LMHead Top-16` + `selector_hidden(256)` 프로젝션까지 온칩 완료 후 **유저당 `17 KiB`만 호스트로 DMA 전송** → 호스트 AVX-512 `cpu_dflash_selector_chain`이 `< 0.15 ms`에 완료.
- **통과 게이트**:
  - `Ingest + 5L Draft + LM Top-16 + Selector` 합계 **`≤ 2.0 ms`** (`B=32`)
  - 기존 호스트 DFlash-2 구현 대비 드래프트 토큰 일치율 `≥ 99%`, 무손실 검증 통과 `64/64`.

### M4. Tree-DFlash (`2×24 / 2×32`) + 2-스텝 체인 + Suffix/PLD 하이브리드 (100% 무손실 `500+` 돌파)
- **목표**: 온칩 `M=48~64`의 여유 연산 루프라인(`M_ridge ≈ 80~96`)을 활용해 **스텝당 추가 비용 `< +1.0 ms`**로 유저당 평균 수락 길이 $\tau$를 **`5.3 → 7.5~11.0+`**로 끌어올림.
- **트리 예산 배분 (유저당 `24` 또는 `32` 슬롯, `B=2` → `M=48` 또는 `M=64`)**:
  1. **주 경로 + Top-2 분기 트리 (16~20 슬롯)**: `cpu_dflash_selector_chain`에서 상위 1~2위 후보 간 마진이 좁은 상위 3~5개 위치에 분기 노드 자동 배치.
  2. **2-스텝 체인 확장 (선택적 8 슬롯)**: 1차 블록 꼬리 확신도가 높을 때 `1.2 ms` 추가 드래프트로 최대 검증 깊이 `16 → 24/31` 확장(선형 16 상한 돌파).
  3. **Suffix / Prompt Lookup (`glimmer_suffix.hpp`, 6~8 슬롯)**: 프롬프트·대화 이력·코드 문맥에서 N-gram 매칭 브랜치를 무료 삽입.
- **통과 게이트 (핵심 KPI 달성 확인)**:
  - `Batch = 2` 동시 실행, 4종 워크로드(Math, Python, C++20, Agentic/Tool-call) 실측:
    - **1유저 `≥ 500 tok/s` (합산 `≥ 1,000 tok/s`)** 달성
    - `Plain B=1` 대비 **100% 무손실 그리디 일치 (`64/64`)**, 0 garble, `0/480` canary/err.

### M5. 프로덕션 서빙 통합 & 승격 (선택)
- C++20 OpenAI/Anthropic HTTP 서버 (`< 3s` 부팅, Prefix Cache, `B=1/2/4` 동적 스케줄링, ARC 전력/온도 fail-stop, 0-VRAM Vision 사이드카).

---

## 4. 안전 · 검증 · 운영 불변식

1. **라이브 무중단 원칙**: M0(패킹)와 M1~M4 컴파일·정적 감사는 `~/bh-muse-1k` 격리 폴더에서 수행해 라이브 `:8010`에 영향 없음. 실칩 테스트 시점에만 `docker stop muse-glimmer-15-qb2 && tt-smi -r 0,1,2,3` → 테스트 → `tt-smi -r 0,1,2,3 && docker start muse-glimmer-15-qb2`로 복구.
3. **실리콘 안전 게이트**: 모든 펌웨어 빌드에서 `FORBIDDEN_FP_INSN_CHECK=PASS`, `check_stack.py` (`brisc < 7168`, `trisc < 384`), `ARC_SCRATCH_ZERO_CHECK=PASS`, 모든 NoC 읽기 `noc_reads_landed` 가드 필수.
4. **단계별 정량 회귀 게이트**: 각 마일스톤(M0→M4)은 다음 마일스톤 착수 전 실칩 마이크로벤치 + 정확도(bit-exact/코사인) 수치를 영수증 JSON으로 저장.

---

## 5. 착수 전 확인 사항

- **추천 실행 방식**: M0~M4는 `ERISC1`(8-링크 ETH 링) + `BRISC/TRISC`(온칩 SDPA·DFlash-2) 전반을 통합하는 대형 캠페인이므로, 쿼터가 충분한 새 세션에서 **`/goal`로 M0 → M4까지 일괄 진행**하는 것을 권장합니다.
- **착수 순서 확인**: **M0(원본 BF16 → `orig_rco31` 패킹 및 품질 검증)** → **M1(8-링크 `BFP8` ETH 링 AR)** → **M2(52L 온칩 Target)** → **M3(5L 온칩 DFlash-2)** → **M4(Tree-DFlash + PLD `500+ tok/s/user` 달성)** 순으로 바로 착수할까요?
