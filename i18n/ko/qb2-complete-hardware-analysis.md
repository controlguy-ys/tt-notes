[English (Default)](../../hardware/qb2-complete-hardware-analysis.md) | **한국어** | [日本語](../ja/qb2-complete-hardware-analysis.md) | [中文](../zh/qb2-complete-hardware-analysis.md)

[← 한국어 메인으로 돌아가기](./README.md) · [수학·공학 구현 가이드](./math_and_engineering_guide.md)

# Tenstorrent QuietBox Blackhole (QB2) 전체 6-계층 하드웨어 심층 해부

> **범위**: AC 벽면 전원 및 수랭 열설계부터 `17×12` NoC 다이 플로어플랜과 5-RISC-V Tensix 코어 파이프라인까지 **Tenstorrent TT-QuietBox 2 (`TW-04003`, 2× Blackhole P300c)** 의 모든 물리·마이크로아키텍처 계층을 분석합니다.
> **근거 표기 규율**: 모든 수치는 **`[실측]`**(QB2 실리콘·호스트 직접 계측), **`[공식 스펙]`**(Tenstorrent 및 부품 제조사 공표치), **`[산출]`**(검증된 구조·바이트 수식 파생치)으로 엄격히 구분합니다.

---

## 시스템 아키텍처 개요 (벽면 전원 → Tensix 게이트)

```mermaid
flowchart TB
    subgraph L1["Layer 1: 섀시 · 전원 · 수랭 열설계"]
        PSU["1,600 W Cooler Master V Platinum V2 (C19)<br/>유휴 ~320 W / 피크 1,300-1,500 W"]
        COOL["폐루프 수랭 + VRM 강제 공랭<br/>~38 dBA · 유휴 37-44°C · 지속 46-51°C"]
    end

    subgraph L2["Layer 2: x86-64 호스트 플랫폼 (ASRock B850M-C)"]
        CPU["AMD Ryzen 7 9700X (Zen 5, 8C/16T, 5.58 GHz)<br/>32 MiB L3 · 512-bit AVX-512 (bf16/vnni)"]
        RAM["256 GB DDR5-5600 (가용 249.3 GiB)<br/>이론 89.6 GB/s / 실측 읽기 천장 45.3 GB/s"]
        NVME["4 TB WD Blue SN5000 PCIe Gen4 x4 NVMe<br/>123 GiB 통합 캐시 (~25 s 웜 리로드)"]
    end

    subgraph L3["Layer 3: 무스위치 호스트-디바이스 PCIe 인터커넥트"]
        PCIE["4x 독립 CPU 루트 포트: PCIe Gen4 x4<br/>칩당 ~6.0 GB/s (합산 ~24 GB/s) · BAR0 512M / BAR4 32G"]
    end

    subgraph L4["Layer 4: 2x Blackhole P300c 카드 & 400G Ethernet 링"]
        B0["P300c 보드 0 (~550-600 W TBP)<br/>BH0 + BH1 (비대칭 미러 듀얼 ASIC)"]
        B1["P300c 보드 1 (~550-600 W TBP)<br/>BH2 + BH3 (비대칭 미러 듀얼 ASIC)"]
        ETH["8-링크 / 16-포트 400G Ethernet 링 (0-1-2-3-0)<br/>온보드 + Samtec ARP6 · 0.62 us · 합산 787 GB/s"]
    end

    subgraph L5["Layer 5-6: Blackhole TSMC 6nm ASIC (x4) & Tensix 코어 (x480)"]
        NOC["17x12 (204 타일) Dual 2D Torus NoC<br/>활성 120 Tensix (140 중) · 16x SiFive X280 · ARC"]
        GDDR["칩당 8-Ch GDDR6 (가용 31.875 GiB, 512 GB/s)<br/>시스템 총 가용 127.50 GiB / 2,048 GB/s"]
        CORE["Tensix 코어: 5 Baby RISC-V + 1,464 KB L1 SRAM<br/>HW 언패커 (BFP2/4/8) -> 32x32 FPU -> 32-레인 SFPU"]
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

## Layer 1 — 섀시, 폐루프 수랭 및 전력 설계

| 항목 | 제원 및 실측치 | 공학적 의미 |
|---|---|---|
| **폼팩터 및 중량** | 데스크사이드 강화유리 타워, `23 × 45 × 40 cm` (`9.1 × 17.8 × 15.6 in`), `~20 kg` (`44 lbs`) `[공식 스펙]` | 랙 공조 없이 연구실 책상 옆 배치 가능 |
| **냉각 아키텍처** | 듀얼 P300c 전용 폐루프 **수랭** 콜드플레이트 + VRM·섀시 강제 공랭 `[공식 스펙]` | 4개 Blackhole 다이 `1,100–1,200 W` 발열을 저소음(`~38 dBA`)으로 처리 |
| **실측 온도 범위** | 유휴: **`37–44°C`** · 450문항 KMMLU CoT / 1M 프리필 지속 부하: **`46–51°C`** · 안전 정지: `--max-temp 85` `[실측]` | 넉넉한 열 여유로 `1,300–1,325 MHz`에서 열 스로틀링 0회 유지 |
| **전원 공급 장치(PSU)** | **Cooler Master V Platinum 1600 V2** (`1,600 W`, IEC C19 전원 코드) `[공식 스펙]` | 4개 ASIC VRM의 순간 전류 스파이크 흡수 |
| **소비 전력** | 유휴 `~320 W` · 4-다이 고부하 지속 `1,300–1,500 W` (P300c 카드당 `550–600 W` TBP) `[공식 스펙]` | 120V 지역은 15A 연속 한계(`1,440 W`) 초과 가능하므로 20A 전용선 권장; 220V 환경 여유 확보 |
| **DVFS 안정 변곡점** | `1,100 / 1,200 / 1,300 / 1,325 MHz`: 완전 안정(`49.8°C`, 행 0회) · 무제한 `1,350 MHz`(`host_fmax=0`): **P300c 전력 드룹 행 발생** `[실측]` | 동적 CMOS 전력 $P_{\text{dyn}} \propto C V^2 f$가 열 한계보다 VRM 전압 드룹 마진에 먼저 도달함을 실증 |

---

## Layer 2 — 호스트 CPU, DDR5 메모리 및 NVMe 서브시스템

| 컴포넌트 | 검증된 제원 | 실측 한계 및 베어메탈 역할 |
|---|---|---|
| **호스트 CPU** | **AMD Ryzen 7 9700X** (Zen 5, 8C/16T, 기본 `3.8` / 부스트 `5.58 GHz`, `65 W` TDP, `32 MiB` L3, 풀 512-bit **AVX-512** `bf16/vnni/vbmi2`, 단일 NUMA) `[공식 스펙/실측]` | `GOMP_CPU_AFFINITY=0-7`과 비동기 워커(`BhPipeWorker=11`, `Tp4AsyncReducer=12`, `Tp4WorkerPool=13..15`) 완전 분리 고정으로 98.2% BH 중첩 시 SMT 경합 제거. `27.2×` `i_wproj`, `19.1×` `compress_win`, `85–186×` 1M 토크나이저(`4–21 ms`), `SmartQueue`, 0-VRAM ViT 담당. |
| **메인보드 및 I/O** | **ASRock B850M-C** (mATX), Realtek 8111H 1GbE, Wi-Fi 6 + BT 5.3, HDMI + USB 3.2 Gen2 `[공식 스펙]` | 4개 Blackhole ASIC(`BH0..BH3`) 각각에 독립 무스위치 PCIe 루트 포트 제공. |
| **호스트 메모리(DDR5)** | **256 GB** (`4 × 64 GB`) DDR5-5600 UDIMM CL46 (OS 가용 **`249.3 GiB`**) `[공식 스펙/실측]` | 듀얼채널 이론 `89.6 GB/s` 대비 **8스레드 STREAM 실측 읽기 천장 `45.3 GB/s`** `[실측]`(순수 CPU 748.5B 디코드 `3.49 tok/s` 한계). 프로덕션에서 `Engram-IQ4_NL 103.00 GiB` mmap, `494 MiB` ViT, `64–80 GiB` `FastSlotBuf`(`22.1 GB/s` AVX-512 NT, `0.98 GB` 1M 슬롯 저장 `69.3 ms`/복원 `44.3 ms`) 상주 후 `94–98 GiB` 여유(`0.01 GiB` 스왑). |
| **NVMe 스토리지** | **4 TB WD Blue SN5000** (PCIe Gen4 ×4 M.2) `[공식 스펙]` | `123 GiB` 통합 TP=4 캐시(`~25 s` 웜 리로드) 및 영구 NVMe Prefix 캐시(`Qwen4 tt-lab` 재부팅 후 1M 복원 `6.35 s`) 저장. |

---

## Layer 3 — 무스위치 PCIe 토폴로지 및 BAR 메모리 맵

실리콘 이론 사양과 실제 QB2 메인보드 배선 차이를 정확히 이해하는 것이 모든 커널 최적화의 출발점입니다.

- **실리콘 사양 vs QB2 실측 링크**: Blackhole 실리콘은 PCIe Gen5를 지원하지만 `[공식 스펙]`, QB2 B850M-C 보드에서는 4개 다이(`BH0..BH3`, PCI ID `0xb140`)가 **스위치 없는 독립 CPU 루트 포트 4개에 PCIe Gen4 ×4 (`16.0 GT/s ×4`)** 로 직결됩니다 `[실측]`.
- **실측 대역폭**: 디바이스 주도 핀드 DMA 기준 **칩당 `~6.0 GB/s` (4칩 합산 `~24 GB/s`)** `[실측]`.
- **칩당 BAR 주소 공간** `[실측]`:
  - `BAR0`: **`512 MiB`** (제어 레지스터, TLB 윈도우, 도어벨/ARC 메일박스)
  - `BAR2`: **`1 MiB`** (경량 상태/설정 영역)
  - `BAR4`: **`32 GiB`** (GDDR6 전체 매핑 영역; Write-Combining DMA 스테이징)

### QB2 실리콘에서 입증된 PCIe 3대 철칙
1. **호스트 CPU의 BAR4 MMIO 읽기 전면 금지**: CPU가 BAR4로 GDDR6를 직접 읽으면 **`50–150 MB/s`** 로 급락(`18 ms` 콜드 미스 스톨 → 초기 DeepSeek 하이브리드 `0.92 tok/s` 붕괴). 디바이스 → 호스트 전송은 반드시 **디바이스 주도 `noc_write_wide_bulk` PCIe DMA**만 사용합니다.
2. **레이어별 PCIe 왕복 제거 (Zero-PCIe)**:
   - Muse-Glimmer-1.5(`bh-muse-1k`): 레이어별 PCIe 왕복(`~130 MB/die`, `~22 ms`, 스텝의 78%)을 52L+5L 단일 도어벨 온칩 루프로 통합해 **`0.45 MB/die` (`< 0.12 ms`, `289×` 감축)**.
   - DeepSeek-V4.1-Flash(`M12 v4.2`): `wq_b → SPARSE_ATTN → wo_chain` 제자리 융합(`o_dram_off == q_dram_off`, `2.43 MiB/ch`)으로 1M 프리필 기준 **`2.75 TB`** 중복 PCIe `Q`/`O` 전송 제거(`41.4 → 13.56 ms/L`, `3.05×`).
3. **PCIe + AVX-512가 Ethernet보다 유리한 경계**: DeepSeek `B=1` 디코드 All-Reduce처럼 페이로드가 극소(`11.3 ms = 0.2%`)인 구간은 4× 병렬 PCIe DMA + Zen 5 AVX-512로 처리해 Ethernet OCP 전류 과도를 피하면서 480 Tensix를 MoE에 집중시킵니다.

---

## Layer 4 — 듀얼 Blackhole P300c 카드 및 400G Ethernet 집합 링

| 구성 요소 | 검증된 상세 구조 |
|---|---|
| **듀얼 ASIC 보드 레이아웃** | P300c 카드 1장당 **독립 Blackhole ASIC 2개** 병렬 탑재(`Board 0: BH0+BH1`, `Board 1: BH2+BH3`), PCB 배선 최적화를 위한 **비대칭 미러링** 구조 `[공식 스펙/실측]`. |
| **비일관 분산 메모리** | 4개 다이는 하드웨어 통합 메모리를 제공하지 않으며 소프트웨어가 **Virtual 1-GPU 대칭 `TP=4`** (`1×4` `p300x2`) 또는 `DP=4`로 추상화 `[공식 스펙/실측]`. |
| **온보드 + Samtec ARP6 브리지** | 동일 카드 내 2다이는 PCB 트레이스로 직결, 두 P300c 카드 사이는 내부 **Samtec ARP6** 고속 케이블 어셈블리로 연결 `[공식 스펙]`. |
| **8-링크 / 16-포트 400G Ethernet 링** | 인접 쌍마다 400G 링크 2개로 양방향 링 **`0 – 1 – 2 – 3 – 0`** 구성. 커스텀 `2.8 KB` `ERISC1` 릴레이 실측 **`0.62 µs @ 1 KB`**, **`49 GB/s/link`**, **합산 `787 GB/s`** `[실측]`. |
| **`BFP8_b` 압축 링 AR** | `bh-muse-1k` 및 `tt-lab` 실전 가동: `d=6656` 4분할 스트라이프 + `BF16 → BFP8_b` 압축(`-47%` 전송량, `cos >= 0.9999`)으로 **`<= 27 µs/AR`** (104회 합계 `<= 2.8 ms`) `[실측]`. |

---

## Layer 5 — 단일 Blackhole TSMC 6nm ASIC (`17×12` NoC 플로어플랜)

각 Blackhole ASIC은 **TSMC 6nm** 공정으로 제조되며 `[공식 스펙]`, **`17×12` (204 타일) Dual 2D Torus NoC (`NoC0` + `NoC1`)** 로 구성됩니다 `[공식 스펙/실측]`:

| 다이 블록 | 다이 1개 기준 | QB2 전체 (×4) | 운용 및 커널 특성 |
|---|---:|---:|---|
| **Tensix 연산 타일** | 물리 `140` 중 **활성 `120` 하베스팅** (`12×10`) `[공식 스펙/실측]` | **`480` 활성 Tensix** | 레지스터 `0x108`에서 동적 하베스팅 마스크 판독 + 헝가리안 최소 홉 매핑(`tt-metal` 110타일 상한 대비 `+9%`). |
| **GDDR6 메모리 컨트롤러** | **`8` 채널** × `4,080 MiB` = **`31.875 GiB`** 가용(`32 GB` 명목), **`512 GB/s`** (지속 `~430 GB/s`) `[공식 스펙/실측]` | **`127.50 GiB` 가용** (`128 GB`), **`2,048 GB/s`** (`BFP2_b` 유효 `9.87 TB/s`) | **64바이트 정렬** NoC 읽기 및 **`>= 4 KiB` 버스트**(SYS-1419) 필수 준수. |
| **빅 RISC-V 제어 코어** | **`16` SiFive X280** 벡터 RISC-V(`RVV`) 코어 `[공식 스펙]` | `64` SiFive X280 | 온다이 Linux 및 제어 평면 오케스트레이션 지원. |
| **ARC 관리 프로세서** | `1` ARC 서브시스템 (`ARCCLK = 800 MHz`) `[실측]` | `4` ARC 컨트롤러 | 텔레메트리·DVFS·열 스로틀 관장. `[0x10, 0x20)` 및 `CSR 0x7c0`을 `ARC_SCRATCH_ZERO_CHECK`로 보호. |
| **클록 도메인** | `AICLK = 1,350 MHz` (1M 지속 `1,300–1,325 MHz`), `AXICLK = 960 MHz`, `ARCCLK = 800 MHz` `[실측]` | 4다이 동기 운용 | `--pf-aiclk`로 프리필 단계별 정밀 제어. |
| **이중 2D 토러스 NoC** | `NoC0` + `NoC1` 독립 양방향 메시/토러스 `[공식 스펙]` | 8개 독립 NoC 평면 | `NoC0` 2D 멀티캐스트 DRAM 읽기와 `NoC1` 라이트백 / `DIRECT_DMA`(`burst_t=144`) 완전 중첩. |

---

## Layer 6 — 단일 Tensix 코어 내부 (`×480` 코어 = `2,400` Baby RISC-V)

활성 Tensix 타일 하나는 **RV32IM 경량 "Baby" RISC-V 코어 5개**, **소프트웨어 관리 L1 SRAM `1.5 MiB` (`1,464 KB` 가용)**, 하드웨어 포맷 변환 **언패커**, `32×32` **행렬 엔진(FPU)**, 32-레인 SIMD **벡터 엔진(SFPU)**, **패커**를 결합합니다.

| 하위 유닛 | 하드웨어 제원 | QB2 베어메탈 커널 활용 |
|---|---|---|
| **5 Baby RISC-V 코어** | `BRISC`(NoC0/마스터), `NCRISC`(NoC1/데이터 이동), `TRISC0`(언팩), `TRISC1`(FPU 연산), `TRISC2`(팩/SFPU) — RV32IM(스칼라 FP `0`!) `[공식 스펙/실측]` | 5코어 병렬 1-사이클 TCM-LUT(`2,932 B`)로 `1.75 bpw` `BH-TQ1_75` 언팩; `FORBIDDEN_FP_INSN=0`, 스택 제한 `BRISC < 7,168 B` / `TRISC < 1,024 B`, 카나리 오류 `0/480`. |
| **L1 스크래치패드 SRAM** | **타일당 `1,464 KB` 가용** (`180 MiB/die`, **합산 `720 MiB`**) + Write-Through L1D 캐시 `[공식 스펙/실측]` | 하드웨어 캐시 일관성 스톨 없음. `3 × 64 KiB` 3중 버퍼 스트리밍(`MG_STAGE_ADDR`), `896 KiB` 핑퐁(`M8d-v2`), 영속 L1 가중치 캐시(`M12`), 타일 상주 `Y_L1`(`<= 48` 차원/타일) 구현. |
| **하드웨어 언패커 (`UNP0/1`)** | **`Bfp8_b` (`8.50 bpw`)**, **`Bfp4_b` (`4.50 bpw`)**, **`Bfp2_b` (`2.50 bpw`)**, `BF16` **0-사이클** 하드웨어 복원 `[공식 스펙/실측]` | 16-행 스트립 경계마다 동적 혼합 정밀도(`TileRun.fmt ∈ {6, 7, 15}`)를 소프트웨어 오버헤드 0으로 구동(`BFP2_b` 유효 BF16 `9.87 TB/s`). |
| **행렬 엔진 (FPU)** | `32×32` 타일(`4 × 16×16` 페이스) @ `1.35 GHz`: 코어당 **`5.4`(`LoFi`) / `2.7`(`HiFi2`) / `1.35`(`HiFi4`) TFLOPS`** (피크 `2,592 / 1,296 / 648 TFLOPS`) `[공식 스펙/실측]` | `LoFi`로 `QSA` Flash(`F7`), `M10c` 인덱서(`73.1 TFLOP/s`), `MiniMax` DiT 선형 가속; `HiFi2`로 `MiniMax` SDPA(`PSNR 34.23 dB`) 및 `Qwen4 BF16-F3` 정밀도 보존. |
| **벡터 엔진 (SFPU)** | **타일당 32-레인 SIMD** (`3,840`/다이, 합산 `15,360` 레인): `SFPLUTFP32`, `SFPSHFT`, `SFPAND`, `SFPEXP`, `SFPMUL` `[공식 스펙/실측]` | 3-비트 Lloyd-Max `BH-IQ3` 복원(`~0.15 ms/L`), `trisc_qsa_hmax8()` `strip_max`(`89.6%+` 스킵), `sfpu_exp_neg_64` / `sfpu_recip_16` / `O_ACC`(`5.7×`), SwiGLU, `ReLU+WSum` 실행. |
| **패커 & `DIRECT_DMA`** | Dst 레지스터(`FP32`/`BF16`/`BFP8_b`)를 L1 또는 `NoC1` 경유 호스트 PCIe DMA로 직송 `[실측]` | `BH_PF_MOE_FLAG_DIRECT_DMA`로 120타일 병렬 스트리밍(`burst_t=144`), Tile-0 단일 `3 GB/s` 직렬 병목 해소. |

---

## 모델별 실리콘 매핑 요약

| QB2 모델 | 핵심 물리 병목 | 동원한 하드웨어 서브시스템 | 검증된 실리콘 성과 |
|---|---|---|---|
| **Muse-Glimmer-1.5-30B** (`bh-muse-1k`) | 레이어별 PCIe 왕복(`~130 MB/die`, 스텝의 78%) | 단일 도어벨 52L+5L 온칩 루프(`0.45 MB/die`) + 8-링크 `BFP8_b` ETH 링 + 직접 BF16→RCO 언패커 | **KMMLU `77.78%`**, **`809.5` / `1,078.4 tok/s`** (`5.51 / 4.20 GB/die`), 0-VRAM Vision `1.27 s` |
| **DeepSeek-V4.1-Flash 748.5B** (`bh-gsq-tp4` v6.2) | `1.5 TB` BF16 용량 + `O(T²)` CPU 인덱서 + `2.75 TB` PCIe Q/O | `127.40/127.50 GiB` GDDR6(`2,828 BFP2 + 12,916 TQ1_75`) + `103 GiB` DDR5 Engram + `M10c 73.1 TFLOP/s` + Zero-PCIe `wq_b→SA→wo_chain` + `FastSlotBuf` | **`116.2 avg / 150.9 peak tok/s`**, `1M` Cold `18m42s` (`98.2%` BH 활용) / Warm **`129 ms`**, CPU Expert `0` |
| **Qwen4-35B-A3B** (`tt-lab` `SC117`) | 480스레드 `sync_bar` 젠센 정체(`43.85 s`) + 120코어 불균형 | SFPU `trisc_qsa_hmax8` + 512 최소 힙(`2.57 s`) + `7,680` 균형 청크 + `1,325 MHz` DVFS + RAM/NVMe DMA 캐시 | **`448.2 avg / 668.8 peak tok/s`**, `1M` Cold **`58.35 s`** / Warm **`1.83 s`**, GSM8K **98–99%** |
| **MiniMax-H3** (`tt-dit` Arm I) | `115 GB` 다중 모델 VRAM 압박 + HiFi4 DiT 연산 비용 | 선택적 `LoFi` Linear + `HiFi2` SDPA + `11×10` 그리드 스윕 + 4-모델 상주 & 스마트 VAE 축출 | Warm **`48.89 s` (`1.58×`)**, Cold **`48.98 s` (`2.15×`)**, `75.7 GB` 캐시, `PSNR 34.23 dB` |
