/* Bilingual EN / KO i18n controller for Qwen4-35B-A3B tt-lab 1M Prefill Technical Report */
(function () {
  "use strict";

  var TITLE_KO = "Tenstorrent Blackhole QB2 tt-lab 1M 컨텍스트 프리필 최적화 기술문서";
  var TITLE_EN = "Tenstorrent Blackhole QB2 tt-lab 1M Context Prefill Optimization Technical Report";

  var HTML_MAP = {
    // TOC & Header
    "기술문서 목차": "Technical Contents",
    "1M 프리필 최적화 요약": "1M Prefill Optimization Summary",
    "하드웨어 및 런타임 구조": "Hardware & Runtime Architecture",
    "실리콘 프로파일링 병목 분석": "Silicon Profiling Bottleneck Analysis",
    "펌웨어 및 스케줄링 최적화": "Firmware & Scheduling Optimization",
    "호스트 프리픽스 상태 캐시": "Host Prefix State Cache",
    "전체 벤치마크 및 검증": "Benchmarks & Verification",
    "배포 프로파일 및 운용 가이드": "Deployment Profiles & Operations",
    "검증 대상 시스템": "Verified Target System",
    "TT-QuietBox 2 (4× Blackhole P300c)<br> Ryzen 7 9700X · 249 GiB DDR5<br> Qwen4-35B-A3B (sc117 + DFlash2)<br> 커밋 <code>82d464a</code> · 2026-12-12":
      "TT-QuietBox 2 (4× Blackhole P300c)<br> Ryzen 7 9700X · 249 GiB DDR5<br> Qwen4-35B-A3B (sc117 + DFlash2)<br> Commit <code>82d464a</code> · 2026-12-12",

    "Tenstorrent Blackhole QB2 환경의 1M 컨텍스트 프리필 가속 아키텍처":
      "1M Context Prefill Acceleration Architecture on Tenstorrent Blackhole QB2",
    "<strong>대상 런타임</strong> tt-lab bare-metal C++ / RISC-V 펌웨어":
      "<strong>Runtime</strong> tt-lab bare-metal C++ / RISC-V firmware",
    "<strong>하드웨어</strong> 4× Blackhole P300c (480 Tensix, 128 GB GDDR6)":
      "<strong>Hardware</strong> 4× Blackhole P300c (480 Tensix, 128 GB GDDR6)",
    "<strong>모델</strong> Qwen4-35B-A3B (3B 활성, 1M 네이티브 컨텍스트)":
      "<strong>Model</strong> Qwen4-35B-A3B (3B active, 1M native context)",
    "Tenstorrent QuietBox 2(QB2)에서 베어메탈 <code>tt-lab</code> 런타임으로 1,048,000 토큰을 처리할 때 발생하던 228.99초(<code>--fast</code> 기준 166.45초)의 프리필 지연을 칩 내부 사이클 프로파일링으로 분해하고, 펌웨어 알고리즘·코어 로드밸런싱·클럭 제어·PCIe DMA 호스트 프리픽스 캐시를 단계적으로 적용해 콜드 <strong>63.09초 (16,732 tok/s)</strong>, 캐시 히트 <strong>3.39초 (서버 3.07초)</strong>까지 단축한 엔지니어링 기록입니다.":
      "An engineering record dissecting the 228.99 s (166.45 s with <code>--fast</code>) 1,048,000-token prefill latency on Tenstorrent QuietBox 2 (QB2) with bare-metal <code>tt-lab</code> via on-chip cycle profiling, then applying firmware algorithms, 120-core load balancing, clock tuning, and a PCIe DMA host prefix cache to reach <strong>63.09 s cold (16,732 tok/s)</strong> and <strong>3.39 s warm cache hit (3.07 s server)</strong>.",

    // Opening Workbench Chrome
    "1M 컨텍스트 (1,048,000 토큰) 스테이지별 실측 프로파일 탐색기":
      "1M Context (1,048,000 Tokens) Measured Stage Profile Explorer",
    "최적화 단계를 전환하면 실제 QB2 실리콘에서 계측된 스테이지 소요 시간과 가속 배율을 비교할 수 있습니다.":
      "Switch optimization stages to compare silicon-measured per-stage latency and speedup across QB2 runs.",
    "기준 (--fast)": "Baseline (--fast)",
    "Exact 최종": "Exact Final",
    "RAM 캐시 히트": "RAM Cache Hit",
    "1M TTFT (클라이언트)": "1M TTFT (Client)",
    "유효 프리필 속도": "Effective Prefill Speed",
    "원본 Default 대비 가속": "Speedup vs Default",
    "정확도 검증 상태": "Accuracy Verification",

    // Section: Architecture
    "베어메탈 tt-lab 런타임과 Blackhole 실리콘 기준치":
      "Bare-Metal tt-lab Runtime & Blackhole Silicon Baseline",
    "Tenstorrent 환경에서 LLM을 구동하는 경로는 공식 프레임워크 스택(<code>tt-metal</code> / <code>ttnn</code>)과 단일 C++ 바이너리 베어메탈 스택(<code>tt-lab</code>)으로 나뉩니다. <code>tt-lab</code>은 Python 런타임과 호스트 커맨드 디스패치 계층을 완전히 제거하고, 각 Tensix 타일에 상주(persistent)하는 RISC-V 펌웨어와 400G 이더넷 링 릴레이를 직접 구동하여 동일 QB2 하드웨어에서 <code>ttnn</code> 대비 디코드 3.5배, 프리필 2.2배 이상의 기본 성능 우위를 제공합니다.":
      "LLM execution on Tenstorrent splits into the official framework stack (<code>tt-metal</code> / <code>ttnn</code>) and the single-binary bare-metal C++ runtime (<code>tt-lab</code>). By eliminating Python and host command-dispatch overhead and directly driving persistent per-tile RISC-V firmware plus the 400G Ethernet ring relay, <code>tt-lab</code> delivers over 3.5× faster decode and 2.2× faster baseline prefill than <code>ttnn</code> on identical QB2 silicon.",
    "Blackhole P300c × 2 (QB2) 물리 한계치": "Blackhole P300c × 2 (QB2) Physical Limits",
    "<strong>연산 그리드</strong>: 칩당 120 Tensix 코어(10×12), 4칩 총 480코어. 코어당 L1 SRAM 1,464 KB 및 Write-through L1 데이터 캐시 탑재.":
      "<strong>Compute Grid</strong>: 120 Tensix cores per die (10×12), 480 cores total across 4 dies; 1,464 KB L1 SRAM and write-through L1 data cache per core.",
    "<strong>Matrix Engine (FPU)</strong>: 1.35 GHz 기준 코어당 LoFi 5.4 TFLOPS, HiFi2 2.7 TFLOPS, HiFi4 1.35 TFLOPS.":
      "<strong>Matrix Engine (FPU)</strong>: 5.4 TFLOPS LoFi, 2.7 TFLOPS HiFi2, and 1.35 TFLOPS HiFi4 per core at 1.35 GHz.",
    "<strong>GDDR6 메모리</strong>: 칩당 8채널 32 GB (~512 GB/s), 4칩 총 128 GB (~2,048 GB/s). 1M 컨텍스트 할당 시 채널당 3,168 / 4,080 MiB 사용.":
      "<strong>GDDR6 Memory</strong>: 8 channels / 32 GB per die (~512 GB/s), 128 GB total (~2,048 GB/s); 1M context uses 3,168 / 4,080 MiB per channel.",
    "<strong>칩 간 인터커넥트</strong>: 0-1-2-3-0 링 토폴로지(인접 칩당 400G 링크 2개, 단방향 50 GB/s/링크). 대각선 링크는 없으며 ERISC1 2.8 KB 커스텀 릴레이로 콜렉티브 처리.":
      "<strong>Chip Interconnect</strong>: 0-1-2-3-0 ring topology (two 400G links per adjacent die, 50 GB/s/link unidirectional); no diagonal links, collectives handled by a custom 2.8 KB ERISC1 relay.",
    "Qwen4-35B-A3B 하이브리드 구조와 프리필 특성": "Qwen4-35B-A3B Hybrid Architecture & Prefill Profile",
    "<strong>40개 레이어 구성</strong>: Gated Delta Net 선형 어텐션 30레이어(O(N))와 Sparse Attention(QSA) 10레이어, 그리고 레이어 1의 해시 n-gram(PLE) 임베딩으로 구성.":
      "<strong>40-Layer Hybrid</strong>: 30 Gated Delta Net linear-attention layers (O(N)), 10 Sparse Attention (QSA) layers, plus Layer-1 hashed n-gram (PLE) embeddings.",
    "<strong>이중 펌웨어 분리</strong>: 디코드는 칩당 64타일(워커 8 × 헬퍼 7), 프리필은 칩당 전체 120타일(BRISC + TRISC 0/1/2) 전용 이미지로 전환해 실행.":
      "<strong>Dual-Image Split</strong>: Decode runs on 64 tiles/die (8 workers × 7 helpers), switching to a dedicated all-120-tile image (BRISC + TRISC 0/1/2) for prefill.",
    "<strong>양자화 계층</strong>: 256개 Routed Experts(Top-8)는 GPTQ BFP4, Dense/Shared 가중치는 BFP8C, QSA KV 캐시는 4토큰 블록 BFP8(2,176 B/blk)로 저장.":
      "<strong>Quantization Hierarchy</strong>: 256 routed experts (Top-8) in GPTQ BFP4, dense/shared weights in BFP8C, and QSA KV cache in 4-token BFP8 blocks (2,176 B/blk).",
    "<strong>유일한 O(N²) 경로</strong>: QSA Flash SDPA는 Top-512 블록(2,048토큰) 고정이라 O(N)이지만, 과거 모든 4토큰 블록 키를 스코어링하는 10개 QSA 인덱서만 길이에 제곱 비례.":
      "<strong>Sole O(N²) Path</strong>: QSA Flash SDPA attends over a fixed Top-512 blocks (2,048 tokens, O(N)); only the 10 QSA indexers scoring all past 4-token block keys scale quadratically.",

    // Comparison Table
    "비교 항목": "Comparison Axis",
    "원본 tt-lab (--fast)": "Original tt-lab (--fast)",
    "최적화 tt-lab (1m-fast-blk4-pc)": "Optimized tt-lab (1m-fast-blk4-pc)",
    "호스트 스택 및 디스패치": "Host Stack & Dispatch",
    "단일 C++ 바이너리 + 120코어 상주 펌웨어": "Single C++ binary + 120-core persistent firmware",
    "단일 C++ + Min-Heap/7680 청크 + PCIe DMA 캐시": "Single C++ + Min-Heap / 7680 chunk + PCIe DMA cache",
    "1M 콜드 프리필 TTFT": "1M Cold Prefill TTFT",
    "<strong>63.09 s</strong> (Exact 85.96 s)": "<strong>63.09 s</strong> (Exact 85.96 s)",
    "1M 재질의 (타 문서 전환 후)": "1M Re-Query (After Cross-Doc Eviction)",
    "<code>497.60 s</code> (단일 슬롯)": "<code>497.60 s</code> (single slot)",
    "<code>166.45 s</code> (단일 슬롯)": "<code>166.45 s</code> (single slot)",
    "<strong>3.39 s</strong> (RAM) / <strong>6.35 s</strong> (NVMe)": "<strong>3.39 s</strong> (RAM) / <strong>6.35 s</strong> (NVMe)",
    "디코드 속도 (DFlash2 GSM8K)": "Decode Speed (DFlash2 GSM8K)",
    "<code>~440 tok/s</code> (동일 디코드 이미지 유지)": "<code>~440 tok/s</code> (identical decode image preserved)",
    "멀티유저 / 멀티모달 적합성": "Multi-User / Multimodal Fit",
    "강점 (vLLM 배치, 비전/DiT)": "Strong (vLLM batching, Vision / DiT)",
    "단일 사용자 직렬 큐, 텍스트 전용": "Single-user serial queue, text only",
    "단일 사용자 직렬 큐 + 다중 1M 문서 고속 스위칭": "Single-user serial queue + fast multi-1M document switching",

    // Section: Bottleneck
    "실리콘 사이클 계측으로 드러난 진짜 병목": "True Bottleneck Exposed by On-Chip Cycle Profiling",
    "추측 대신 <code>brisc_q4_pf.cpp</code>의 <code>PfStatus</code>에 QSA 5개 서브스테이지(<code>proj</code>, <code>prep</code>, <code>idx</code>, <code>flash</code>, <code>out</code>)와 인덱서 내부 4개 타이머 (<code>dram_mcast</code>, <code>fpu_mm</code>, <code>cpu_filt</code>, <code>sync_bar</code>)를 직접 삽입해 1,048,000 토큰 실행을 프로파일링했습니다. 그 결과 기존 통념과 완전히 다른 사실이 확인되었습니다.":
      "Rather than guessing, we instrumented <code>PfStatus</code> inside <code>brisc_q4_pf.cpp</code> with 5 QSA substages (<code>proj</code>, <code>prep</code>, <code>idx</code>, <code>flash</code>, <code>out</code>) and 4 internal indexer timers (<code>dram_mcast</code>, <code>fpu_mm</code>, <code>cpu_filt</code>, <code>sync_bar</code>) across 1,048,000 tokens. The silicon counters overturned conventional assumptions:",
    "<strong>DRAM과 FPU는 병목이 아니었다</strong>: 1M 기준 <code>idx_k</code> DRAM 읽기 및 멀티캐스트 대기(<code>dram_mcast</code>)는 <code>2.68 s</code>, 3-TRISC FPU 행렬곱(<code>fpu_mm</code>)은 <code>10.63 s</code>에 불과했습니다.":
      "<strong>Neither DRAM nor FPU was the bottleneck</strong>: At 1M tokens, <code>idx_k</code> DRAM reads + multicast (<code>dram_mcast</code>) took only <code>2.68 s</code> and 3-TRISC FPU matmuls (<code>fpu_mm</code>) took just <code>10.63 s</code>.",
    "<strong>43.85초가 순수 배리어 대기로 증발</strong>: 120코어 중 가장 느린 단일 코어의 총 작업량 합(<code>max_core_work</code>)은 <code>23.30 s</code>였는데, 실제 배리어 대기(<code>sync_bar</code>)만 <code>43.85 s</code>가 찍혔습니다.":
      "<strong>43.85 s vanished in pure barrier stalls</strong>: The slowest single core's total work sum (<code>max_core_work</code>) was <code>23.30 s</code>, yet measured barrier wait (<code>sync_bar</code>) alone hit <code>43.85 s</code>.",
    "<strong>480스레드 동기화 병목 (Jensen 부등식)</strong>: 코어당 4개 RV32 CPU(BRISC + TRISC 0/1/2)가 각자 후보 버퍼가 1,024개에 찰 때마다 <code>quickselect(1024)</code>(~90 µs)를 호출했습니다. 개별 토큰의 호출 확률이 낮더라도 480개 스레드가 매 32-스트립 슬랩마다 <code>pf_sync_chip()</code>으로 동기화되면 어느 한 스레드가 지연을 일으킬 확률이 <code>1 - (1 - p)^480 ≈ 100%</code>가 되어 65만 회의 슬랩마다 최악 지연이 누적되었습니다.":
      "<strong>480-Thread Synchronization Bottleneck (Jensen's Inequality)</strong>: Four RV32 CPUs per core (BRISC + TRISC 0/1/2) invoked <code>quickselect(1024)</code> (~90 µs) whenever their candidate buffer hit 1,024 entries. Even with low per-token trigger probability, synchronizing 480 threads at every 32-strip slab via <code>pf_sync_chip()</code> drove the chance of at least one straggler to <code>1 - (1 - p)^480 ≈ 100%</code>, accumulating worst-case delays across 650K slabs.",
    "<strong>역순 스캔의 0점 후보 과다 유입과 불필요한 Tap 덮어쓰기</strong>: ReLU 이후 0.0f 점수가 많은 토큰은 역순 스캔 시 <code>b &lt; min_b</code> 조건을 매번 통과해 <code>quickselect</code>를 매 슬랩 호출했고, DFlash2 <code>tap</code> 링(최근 2,240토큰만 보관)을 256개 전 청크에 걸쳐 반복 기록하느라 <code>2.52 s</code>를 낭비하고 있었습니다.":
      "<strong>Zero-Score Candidate Flood &amp; Redundant Tap Overwrites</strong>: Tokens with many post-ReLU 0.0f scores satisfied <code>b &lt; min_b</code> on reverse scans and triggered <code>quickselect</code> on every slab, while rewriting the DFlash2 <code>tap</code> ring (which retains only the last 2,240 tokens) across all 256 chunks wasted another <code>2.52 s</code>.",
    "슬랩별 동기화 지연 vs 512 Min-Heap 균일 실행":
      "Per-Slab Sync Delay vs Uniform 512 Min-Heap Execution",
    "매 32-스트립 슬랩마다 발생하던 불규칙한 quickselect 지연을 상수 시간 힙 갱신과 SFPU 스트립 최댓값 스킵으로 제거한 구조 비교":
      "Eliminating irregular quickselect stalls at every 32-strip barrier using bounded-time Min-Heap updates and SFPU strip-max skipping.",

    // Section: Firmware
    "펌웨어 알고리즘, 120코어 균등 배치, 클럭 제어":
      "Firmware Algorithms, 120-Core Load Balancing & Clock Control",
    "서로 독립적인 네 가지 펌웨어·런타임 최적화를 결합해 1M 콜드 프리필을 166.45초에서 Exact 모드 85.96초, Block-4 코얼레싱 모드 63.09초로 단축했습니다.":
      "Combining four orthogonal firmware and runtime optimizations cut 1M cold prefill from 166.45 s to 85.96 s (Exact) and 63.09 s (Block-4 coalesced).",
    "SFPU 스트립 최댓값 스킵과 512 Binary Min-Heap": "SFPU Strip-Max Skipping & 512 Binary Min-Heap",
    "<code>run_qsa_idx_trisc1</code>에서 ReLU와 4-헤드 합산 직후 이미 <code>Dst</code> 레지스터에 올라와 있는 16개 블록 점수를 <code>trisc_qsa_hmax8()</code>로 즉시 축약(reduce)해 스트립당 1개의 최댓값(<code>sc_max_l1</code>)을 함께 패킹합니다. BRISC와 TRISC 0/1/2 필터는 루프 밖으로 끌어올린(hoisted) 3명령어 루프(<code>if (*mp &lt; thresh) continue</code>)로 1M 기준 89.6% 이상의 스트립을 1회 로드로 건너뛰며, 살아남은 후보만 512-원소 Binary Min-Heap의 루트와 비교해 <code>sift_down</code>(최대 9단계)으로 갱신합니다. 또한 점수 0.0f 블록은 스캔 중 절대 삽입하지 않고, 종료 시점에만 512개 미만인 토큰에 한해 가장 작은 미사용 블록 ID로 채워 수학적으로 100% 동일한 Top-512를 보장합니다.":
      "Inside <code>run_qsa_idx_trisc1</code>, immediately after ReLU and 4-head summation, <code>trisc_qsa_hmax8()</code> reduces the 16 block scores already resident in <code>Dst</code> into a single per-strip maximum (<code>sc_max_l1</code>). The BRISC and TRISC 0/1/2 filters execute a hoisted 3-instruction check (<code>if (*mp &lt; thresh) continue</code>) that skips &gt;89.6% of strips at 1M in one load, updating a 512-element Binary Min-Heap via <code>sift_down</code> (&le;9 steps) only for survivors. Zero-score blocks are never inserted during scanning and are backfilled at completion with the lowest unused block IDs when fewer than 512 positives exist, guaranteeing bit-exact Top-512 equivalence.",
    "전 코어 100% 균등 배치를 위한 청크 7,680 확장": "Chunk-7,680 Expansion for 100% Uniform 120-Core Balance",
    "기존 <code>--pf-chunk 4096</code>은 칩당 256개의 4-토큰 쿼리 그룹(<code>qb4</code>)을 120코어에 나누어 16개 코어는 3배치(12쿼리), 104개 코어는 2배치(8쿼리)만 처리하는 1.5배 불균형이 발생했습니다. <code>TT_PF_MAX_TOKENS</code>를 7,680(<code>30 × 256</code>)으로 확장하고 <code>trisc_qsa.h</code>의 32슬롯 리플레이 버퍼를 <code>8 + 8 + 16</code>으로 재배치해 <code>n_my = 4</code>(<code>m_rows = 64</code>)를 수용함으로써 칩당 480개 <code>qb4</code>를 <strong>120코어 × 4배치로 100% 균등 분배</strong>했습니다.":
      "With <code>--pf-chunk 4096</code>, 256 4-token query groups (<code>qb4</code>) per die divided unevenly across 120 cores—16 straggler cores processed 3 batches (12 queries) while 104 cores sat idle after 2 batches (1.5× imbalance). Expanding <code>TT_PF_MAX_TOKENS</code> to 7,680 (<code>30 × 256</code>) and reorganizing the 32-slot replay buffer in <code>trisc_qsa.h</code> as <code>8 + 8 + 16</code> unlocked <code>n_my = 4</code> (<code>m_rows = 64</code>), mapping 480 <code>qb4</code> per die into an <strong>exact 120 cores × 4 batches (100% uniform)</strong> grid.",
    "120코어(10×12) 인덱서 배치 균형: chunk = 4,096 vs chunk = 7,680":
      "120-Core (10×12) Indexer Batch Balance: chunk = 4,096 vs chunk = 7,680",
    "청크 크기 확장으로 코어 유휴 구간을 없애고 1M 전체 청크 수를 256회에서 137회로 46.5% 축소":
      "Eliminating idle core slots while reducing total 1M chunks by 46.5% (256 → 137).",
    "클럭 튜닝, LoFi 어텐션, 그리고 Block-4 쿼리 코얼레싱":
      "Clock Tuning, LoFi Attention & Block-4 Query Coalescing",
    "<strong>DVFS 1,300 MHz 안정점 확보</strong>: <code>1,350 MHz</code>(uncapped)는 P300c 보드의 120코어 FPU 순간 전력 강하로 응답 정지(hang)가 발생했으나, 명시적 상한인 <code>--pf-aiclk 1300</code>은 1M 프롬프트 3회 연속(314만 토큰) 실행 중 최고 49.8°C, 1,293~1,300 MHz 무스로틀링으로 완전히 안정 동작하며 전 구간을 일괄 14% 가속했습니다.":
      "<strong>1,300 MHz DVFS Sweet Spot</strong>: Uncapped <code>1,350 MHz</code> triggered P300c 120-core FPU power-droop hangs, whereas capping at <code>--pf-aiclk 1300</code> ran 3 consecutive 1M prompts (3.14M tokens) at peak 49.8 °C and 1,293–1,300 MHz with zero throttling, delivering a uniform 14% speedup.",
    "<strong>F7 LoFi 확장</strong>: <code>q4_pf_qsa_flash.h</code>의 <code>Q@K^T</code>와 <code>P@V</code>(이미 7비트 가수부 BFP8 KV 캐시 기반)가 <code>ld.dense_phases</code>를 따르도록 연결해 <code>F7</code>에서 <code>qsa_flash</code>를 추가 단축했습니다.":
      "<strong>F7 LoFi Extension</strong>: Wired <code>Q@K^T</code> and <code>P@V</code> inside <code>q4_pf_qsa_flash.h</code> (already backed by 7-bit mantissa BFP8 KV) to follow <code>ld.dense_phases</code>, further trimming <code>qsa_flash</code> under <code>F7</code>.",
    "<strong>옵션 <code>--pf-idx-blk4</code></strong>: Qwen4의 키 인덱서가 이미 4토큰 블록 단위로 압축된다는 구조적 대칭을 활용해, 동일 4토큰 블록(<code>qb4</code>)의 쿼리 4개를 평균 풀링해 하나의 대표 <code>Idx_Q</code>(<code>n_eff = 1</code>)로 Top-512를 선택합니다. 이로써 <code>qsa_idx</code>가 <strong>20.95 s → 8.23 s</strong>로 줄고, 인접 16토큰의 선택 블록 합집합(<code>n_u</code>) 크기까지 줄어들어 <code>qsa_flash</code>도 <strong>19.15 s → 8.84 s</strong>로 동반 가속됩니다.":
      "<strong>Opt-in <code>--pf-idx-blk4</code></strong>: Exploiting symmetry with Qwen4's 4-token block key compression, averaging the 4 queries within each <code>qb4</code> into one representative <code>Idx_Q</code> (<code>n_eff = 1</code>) cuts <code>qsa_idx</code> from <strong>20.95 s → 8.23 s</strong> and shrinks the union block set (<code>n_u</code>) across 16 neighboring tokens, simultaneously accelerating <code>qsa_flash</code> from <strong>19.15 s → 8.84 s</strong>.",
    "<strong>운용 시 정밀도 선택 기준</strong>: <code>--pf-idx-blk4</code>는 1M Needle(깊이 0.1 / 0.5 / 0.9) 3/3 통과 및 GSM8K-200 195/200(97.5%)으로 실사용 정확도를 유지하지만, 개별 토큰 단위 Top-512 선택이 반드시 필요한 검증 워크로드에서는 플래그를 뺀 <code>1m-exact-F5-pc</code>(100% 정밀 HiFi2, 88.75 s)로 즉시 전환할 수 있습니다.":
      "<strong>Precision Selection Policy</strong>: <code>--pf-idx-blk4</code> passes 3/3 1M Needles (depths 0.1 / 0.5 / 0.9) and GSM8K-200 195/200 (97.5%); for validation workloads requiring strict per-token Top-512 selection, switch instantly to <code>1m-exact-F5-pc</code> (100% exact HiFi2, 88.75 s).",

    // Section: Prefix Cache
    "호스트 256 GB DDR5와 PCIe DMA 기반 프리픽스 상태 캐시":
      "Host 256 GB DDR5 & PCIe DMA Prefix State Cache",
    "콜드 프리필을 63초까지 줄였더라도 사내 코드베이스, 장비 매뉴얼, 긴 문서를 반복 질의하는 실제 워크로드에서는 매번 1M 토큰을 재연산할 필요가 없습니다. 기존 <code>tt-lab</code>은 직전 1개 프롬프트만 칩 DRAM에 유지해 다른 문서나 사용자가 한 번만 끼어들어도 캐시가 즉시 무효화되었습니다. 이를 해결하기 위해 QB2의 249 GiB 호스트 DDR5 RAM과 NVMe를 계층적으로 사용하는 <code>Q4PrefixCache</code>(<code>src/q4_prefix_cache.h</code>)를 구현했습니다.":
      "Even at 63 s cold prefill, repeated queries over codebases, manuals, or long documents should never recompute 1M tokens. Stock <code>tt-lab</code> retained only a single prompt in device DRAM, evicting everything on any cross-document request. We built <code>Q4PrefixCache</code> (<code>src/q4_prefix_cache.h</code>) to tier full 1M state across QB2's 249 GiB Host DDR5 RAM and NVMe.",
    "1M 상태 중복 제거 저장(3.80 s) 및 온디바이스 복원(2.78 s) 데이터플로우":
      "1M Deduplicated State Save (3.80 s) & On-Device Restore (2.78 s) Dataflow",
    "GQA 2-way와 인덱서 4-way 중복 제거로 1M 상태를 11.31 GiB로 압축하고, 64 MiB 고정(pinned) PCIe DMA로 45배 빠른 저장 달성":
      "2-way GQA + 4-way indexer deduplication compresses 1M state to 11.31 GiB; 64 MiB pinned PCIe DMA speeds saves by 45×.",
    "<strong>PCIe 읽기/쓰기 비대칭 해결</strong>: 호스트에서 BAR0 MMIO로 칩 DRAM을 읽으면 non-posted(응답 대기형) 8바이트 트랜잭션으로 직렬화되어 <code>67 MB/s</code>(11.31 GiB에 171.5초)밖에 나오지 않았습니다. <code>TENSTORRENT_IOCTL_PIN_PAGES</code>로 칩당 64 MiB 버퍼를 고정하고 8개 코어가 각자 DRAM 채널을 읽어 PCIe 타일(<code>19, 24</code>)로 직접 DMA 쓰기하는 <code>TT_PF_OP_DMA_OUT</code>을 추가해 저장 시간을 <strong>3.80초(45배 단축)</strong>로 끌어내렸습니다.":
      "<strong>Solving PCIe Read/Write Asymmetry</strong>: Host BAR0 MMIO reads serialize into non-posted 8-byte transactions at just <code>67 MB/s</code> (171.5 s for 11.31 GiB). Pinning a 64 MiB buffer per die via <code>TENSTORRENT_IOCTL_PIN_PAGES</code> and adding <code>TT_PF_OP_DMA_OUT</code>—where 8 cores stream DRAM channels directly into PCIe tile (<code>19, 24</code>) as posted DMA writes—cut save latency to <strong>3.80 s (45× faster)</strong>.",
    "<strong>자동 시스템/문서 경계 캐싱</strong>: OpenAI API 요청에 메시지가 2개 이상(<code>system</code> 문서 + <code>user</code> 질문, 또는 멀티턴 대화)이면 마지막 메시지의 내용을 비운 스텁 렌더링과 최장 공통 프리픽스를 계산해 질문 직전의 32-토큰 경계에서 자동 스냅샷합니다. 또한 <code>job.image_end - job.prefix_reused &gt;= min_tokens</code> 조건을 두어 32토큰 질문 때문에 11.31 GiB를 중복 저장하지 않도록 보호했습니다.":
      "<strong>Automatic System/Document Boundary Caching</strong>: For multi-message OpenAI requests (e.g., <code>system</code> document + <code>user</code> question), stub-rendering an empty final turn locates the exact 32-token boundary right before the question for automatic snapshotting, guarded by <code>job.image_end - job.prefix_reused &gt;= min_tokens</code> to avoid redundant 11.31 GiB saves on short follow-ups.",
    "<strong>DFlash2 무손실 교차 복원</strong>: 다른 문서에서 돌아올 때는 <code>d_.device().clear_ring()</code>으로 구 문서의 드래프터 컨텍스트 링을 비우고 위치를 동기화해, 타깃 모델 검증과 100% 일치하는 무손실 추론을 보장합니다.":
      "<strong>Lossless DFlash2 Cross-Doc Restore</strong>: Returning from another document flushes the stale drafter context ring via <code>d_.device().clear_ring()</code> and resynchronizes position counters, guaranteeing 100% lossless target-verified output.",

    // Section: Benchmarks
    "전체 실측 벤치마크 및 정확도 검증": "Comprehensive Silicon Benchmarks & Accuracy Verification",
    "모든 벤치마크는 QB2 실리콘에서 <code>tale-of-two-cities.txt</code> 기반의 정확한 토큰 길이(<code>32,000</code>, <code>262,000</code>, <code>1,048,000</code>) Needle 프롬프트와 공식 <code>gsm8k-test.jsonl</code>(200문항, <code>reasoning_effort: off</code>, greedy DFlash2)로 수행했습니다.":
      "All measurements were captured on live QB2 silicon using exact token-length (<code>32,000</code>, <code>262,000</code>, <code>1,048,000</code>) Needle prompts built from <code>tale-of-two-cities.txt</code> and official <code>gsm8k-test.jsonl</code> (200 questions, <code>reasoning_effort: off</code>, greedy DFlash2).",
    "컨텍스트 길이별 TTFT 스케일링 비교 (32K · 262K · 1M)": "TTFT Scaling Across Context Lengths (32K · 262K · 1M)",
    "선형 축에서는 1M 구간의 절대 시간 격차를, 로그 축에서는 캐시 히트(3.39 s)까지의 두 자릿수 배율 차이를 확인할 수 있습니다.":
      "Compare absolute 1M latency drops on the linear axis or multi-order-of-magnitude gains down to the 3.39 s RAM cache hit on the log axis.",
    "선형 축 (초)": "Linear Y (sec)",
    "로그 축 (배율)": "Log Y (ratio)",
    "단계별 1M·262K·32K 실측 성능 및 정확도 표": "Per-Stage 1M · 262K · 32K Performance & Accuracy Ledger",
    "단계 및 설정": "Stage & Configuration",
    "검증 결과": "Verification",
    "원본 Default (F3, 2048, 1100 MHz)": "Original Default (F3, 2048, 1100 MHz)",
    "기준선 --fast (F5, 4096, 1100 MHz)": "Baseline --fast (F5, 4096, 1100 MHz)",
    "Step 3C: chunk=7680 균등 배치 (F5, 1100 MHz)": "Step 3C: chunk=7680 Balanced Grid (F5, 1100 MHz)",
    "Step 5: Host RAM Prefix Cache HIT (교차 문서)": "Step 5: Host RAM Prefix Cache HIT (Cross-Doc)",
    "Step 5: NVMe Disk Prefix Cache HIT (재시작 후)": "Step 5: NVMe Disk Prefix Cache HIT (Post-Restart)",
    '<span class="status-pass">PASS</span> Doc A/B 교차 질의': '<span class="status-pass">PASS</span> Doc A/B Cross-Query',
    '<span class="status-pass">PASS</span> 서버 재부팅 후 복구': '<span class="status-pass">PASS</span> Post-Restart Recovery',

    "다중 문서 교차 프리픽스 캐시 시나리오 실측": "Multi-Document Cross-Eviction Prefix Cache Benchmark",
    "1M 문서 A를 캐싱한 뒤 완전히 다른 262K 문서 B로 4개 칩의 모든 GDDR6 캐시를 덮어쓰고, 다시 문서 A에 새로운 질문을 보낸 결과와 서버 프로세스를 완전히 종료·재기동한 뒤 NVMe에서 복원한 실측 결과입니다.":
      "Measured after caching 1M Doc A, completely overwriting all 4 dies' GDDR6 with an unrelated 262K Doc B, re-querying Doc A with a new question, and restoring Doc A from NVMe after a full server restart.",
    "요청 시나리오": "Request Scenario",
    "프롬프트": "Prompt",
    "재사용 토큰": "Reused Tokens",
    "복원/저장 세부": "Save / Restore Breakdown",
    "서버 TTFT": "Server TTFT",
    "클라이언트 TTFT": "Client TTFT",
    "응답 검증": "Output Check",
    "1. 1M Doc A 최초 질의 Q1 (콜드 + 자동 저장)": "1. 1M Doc A Cold Q1 (+ Auto Save)",
    "2. 262K Doc B 질의 Q1 (4칩 DRAM 완전 덮어쓰기)": "2. 262K Doc B Q1 (Full 4-Die Evict)",
    "3. 1M Doc A 신규 질의 Q2 (Host RAM 히트)": "3. 1M Doc A New Q2 (Host RAM Hit)",
    "4. 262K Doc B 신규 질의 Q2 (Host RAM 히트)": "4. 262K Doc B New Q2 (Host RAM Hit)",
    "5. 서버 완전 재시작 후 1M Doc A Q2 (NVMe 히트)": "5. Post-Restart 1M Doc A Q2 (NVMe Hit)",
    "DMA 저장 3.80 s + NVMe 1.73 s": "DMA Save 3.80 s + NVMe 1.73 s",
    "DMA 저장 0.97 s + NVMe 0.39 s": "DMA Save 0.97 s + NVMe 0.39 s",

    "DVFS 클럭 스윕 및 열·전력 안정성 실측": "DVFS Clock Sweep & Thermal/Power Stability",
    "설정 클럭 (<code>--pf-aiclk</code>)": "Target Clock (<code>--pf-aiclk</code>)",
    "실측 AICLK": "Measured AICLK",
    "최고 온도": "Peak Temp",
    "안정성 판정": "Stability Verdict",
    "1,100 MHz (기존 기본값)": "1,100 MHz (Stock Default)",
    "1,300 MHz (배포 채택)": "1,300 MHz (Production)",
    '<span class="status-pass">안정</span>': '<span class="status-pass">Stable</span>',
    '<span class="status-pass">3× 1M 연속 무스로틀링</span>': '<span class="status-pass">3× 1M Back-to-Back, Zero Throttle</span>',
    '<span class="status-warn">부적합 (전력 강하로 응답 정지)</span>': '<span class="status-warn">Unsafe (P300c Power-Droop Hang)</span>',

    // Section: Operations
    "실서버 배포 구성 및 단일 명령 프로파일 전환": "Deployment Configuration & One-Command Profile Switching",
    "최적화 바이너리는 기존 원본 바이너리(<code>tt-lab-x86-64-v4</code>)를 덮어쓰지 않고 <code>~/qwen4-p300x2/bin/tt-lab-1m-opt-x86-64-v4</code>에 병렬 배치했습니다. QB2 로컬 <code>0.0.0.0:8000</code>에는 <code>sc117</code> 체크포인트 기반의 <code>1m-fast-blk4-pc</code> 프로파일이 OpenAI 호환 엔드포인트로 배포되어 있으며, 0-VRAM CPU 비전 라우터와 정상 연동됩니다.":
      "The optimized binary is installed side-by-side at <code>~/qwen4-p300x2/bin/tt-lab-1m-opt-x86-64-v4</code> without overwriting stock <code>tt-lab-x86-64-v4</code>. The <code>1m-fast-blk4-pc</code> profile (<code>sc117</code> checkpoint) serves locally on QB2 <code>0.0.0.0:8000</code> as an OpenAI-compatible endpoint alongside the 0-VRAM CPU vision router.",
    "배포 프로파일 명세 및 전환 명령": "Deployment Profile Specification & Switch Command",
    "원하는 프로파일을 선택하면 해당 구성의 세부 파라미터와 즉시 전환 명령을 확인할 수 있습니다.":
      "Select a profile to inspect its exact parameters and one-command activation snippet.",
    "1m-fast-blk4-pc (현재)": "1m-fast-blk4-pc (Active)",
    "prev-256k-F3-orig (백업)": "prev-256k-F3-orig (Backup)",
    "소스 변경 파일 및 검증 산출물 위치": "Modified Source Files & Rebuild Command",
    "<strong>운용 주의사항</strong>: <code>tt-metal</code> 또는 <code>ttnn</code> 프로세스(예: <code>tt-profiling</code>, <code>minimax-h3</code>)가 Blackhole 4칩을 사용한 뒤 <code>tt-lab</code>으로 복귀할 때는 반드시 <code>tt-smi -r 0,1,2,3</code>으로 칩을 리셋한 다음 2초 대기 후 <code>switch-profile.sh</code>를 실행해야 합니다.":
      "<strong>Operations Invariant</strong>: Whenever a <code>tt-metal</code> or <code>ttnn</code> process (e.g., <code>tt-profiling</code> or <code>minimax-h3</code>) has used the 4 Blackhole dies, always run <code>tt-smi -r 0,1,2,3</code> and wait 2 seconds before launching <code>switch-profile.sh</code>."
  };

  // Inline SVG <text> translations (keyed by normalized Korean textContent)
  var SVG_TEXT_MAP = {
    // SVG 1: Bottleneck
    "최적화 전: quickselect(1024) + 32-스트립 배리어 (1M qsa_idx = 82.13 s, 배리어 대기 43.85 s)":
      "Before: quickselect(1024) + 32-Strip Barrier (1M qsa_idx = 82.13 s, Barrier Wait 43.85 s)",
    "유휴 대기": "Idle Wait",
    "quickselect + 0점 재삽입": "quickselect + 0-reinsert",
    "최적화 후: SFPU strip_max + 512 Binary Min-Heap + 56-스트립 슬랩 (배리어 대기 43.85 s → 2.57 s, 17.1× 감소)":
      "After: SFPU strip_max + 512 Binary Min-Heap + 56-Strip Slab (Barrier 43.85 s → 2.57 s, 17.1× cut)",
    "동일 시간 내 3.1× 더 많은 블록 처리": "3.1× More Blocks in Same Window",
    "100% 비트 일치 Top-512 · 0점 스킵": "100% Bit-Exact Top-512 · Zero-Skip",
    "FPU 내적 + SFPU ReLU/Max": "FPU Dot + SFPU ReLU/Max",
    "일반 필터 스캔": "Filter Scan",
    "quickselect 스파이크 / 배리어 대기": "quickselect Spike / Barrier Wait",
    "SFPU smax 스킵 + O(log 512) Min-Heap": "SFPU smax Skip + O(log 512) Min-Heap",

    // SVG 2: 120-Core Balance
    "기존 chunk = 4,096 (256 qb4/칩 · 256 청크/1M)": "Legacy chunk = 4,096 (256 qb4/die · 256 chunks/1M)",
    "Core 0..15 (16코어): 3배치 (12쿼리) · 전체 소요시간 결정": "Core 0..15 (16 cores): 3 batches (12 queries) · sets step time",
    "Core 16..119 (104코어): 2배치": "Core 16..119 (104 cores): 2 batches",
    "유휴 슬롯": "Idle Slot",
    "-28.9% 효율 손실": "-28.9% Efficiency Loss",
    "개선 chunk = 7,680 (480 qb4/칩 · 137 청크/1M)": "Balanced chunk = 7,680 (480 qb4/die · 137 chunks/1M)",
    "Core 0..119 전체 120코어: 정확히 4배치 (16쿼리)": "All 120 Cores (Core 0..119): Exactly 4 Batches (16 Queries)",
    "100.0% 균등 분배 · idx_k 스캔 횟수 46.5% 감소": "100.0% Uniform Balance · 46.5% Fewer idx_k Scans",
    "DRAM 증가 +35 MiB/ch (3,168 / 4,080 MiB/ch)": "DRAM Overhead +35 MiB/ch (3,168 / 4,080 MiB/ch)",
    "동적 L1 오프셋(kMoeL1TokRtsOff=0x0D4000, kMoeL1XtokOff=0x0D8000)으로 T=7,680에서도 MoE peer-L1 x_tok 캐시 64슬롯/코어를 유지합니다.":
      "Dynamic L1 offsets (kMoeL1TokRtsOff=0x0D4000, kMoeL1XtokOff=0x0D8000) preserve all 64 MoE peer-L1 x_tok cache slots/core at T=7,680.",
    "TRISC 필터 함수는 작은 I-cache 특성상 -O2보다 -Os 컴파일이 2.5초 더 빨라(9.41s vs 11.98s) 실측 기반으로 -Os를 유지했습니다.":
      "Due to small TRISC I-cache, -Os outperformed -O2 by 2.5 s (9.41 s vs 11.98 s) and is retained on measured silicon evidence.",

    // SVG 3: Prefix Cache
    "저장 경로 (Save): 최초 1M 프리필 직후 시스템/문서 경계에서 자동 저장 (3.80 s RAM / 5.53 s NVMe 포함)":
      "Save Path: Auto-Snapshot at System/Doc Boundary After Cold 1M Prefill (3.80 s RAM / 5.53 s incl. NVMe)",
    "TT_PF_OP_DMA_OUT (8채널 병렬)": "TT_PF_OP_DMA_OUT (8-Ch Parallel)",
    "칩당 64 MiB 고정 호스트 버퍼": "64 MiB Pinned Host Buffer / Die",
    "디바이스 주도 PCIe 쓰기 (~3 GB/s)": "Device-Initiated PCIe Writes (~3 GB/s)",
    "MMIO 읽기 171.5 s → 3.80 s (45×)": "MMIO Read 171.5 s → 3.80 s (45×)",
    "Host DDR5 LRU + NVMe 영구 저장": "Host DDR5 LRU + NVMe Persistence",
    "RAM 64 GiB: 1M 문서 5개 동시 상주": "64 GiB RAM: 5× 1M Docs Resident",
    "총 크기 11.31 GiB / 1M": "Total Size 11.31 GiB / 1M",
    "복원 경로 (Restore): 타 문서로 칩 전체가 덮어쓰인 뒤에도 최장 공통 프리픽스 자동 복구 (2.78 s RAM / 5.73 s NVMe)":
      "Restore Path: Automatic Longest-Prefix Recovery After Full-Chip Eviction (2.78 s RAM / 5.73 s NVMe)",
    "최장 프리픽스 매칭": "Longest-Prefix Match",
    "1) 칩 DRAM 내 단일 스냅샷 (<1 ms)": "1) In-DRAM Snapshot (<1 ms)",
    "3) NVMe 디스크 로드 (2.92 s)": "3) NVMe Disk Load (2.92 s)",
    "4-스레드 병렬 PCIe 업로드": "4-Thread Parallel PCIe Upload",
    "24.3 GiB Write-Combining 전송": "24.3 GiB Write-Combining Transfer",
    "실측 대역폭 ~17.6 GB/s (4칩 병렬)": "Measured ~17.6 GB/s (4 Dies Parallel)",
    "480코어 온디바이스 EXPORT_QSA": "480-Core On-Device EXPORT_QSA",
    "BFP8 pf_kv → 디코드 BF16 qsa_kv": "BFP8 pf_kv → Decode BF16 qsa_kv",
    "idx_k → 디코드 qsa_keys + GDN 복원": "idx_k → Decode qsa_keys + GDN Restore",
    "신규 질문 32토큰 프리필 → 3.07 s": "New 32-Token Query Prefill → 3.07 s"
  };

  var PROF_DETAIL_LABELS = {
    ko: ["바이너리", "컨텍스트 및 정밀도", "프리필 · 캐시"],
    en: ["Binary", "Context & Precision", "Prefill & Cache"]
  };

  var BUILD_CMD = {
    ko: "# 재빌드 (SFPI 8.2.0 + AVX-512, ~15초)\n" +
        "cd ~/tt-lab-1m-opt && ./make.py :build --env X86_64_V4=1\n\n" +
        "# 주요 수정 파일 (총 22개 파일, +1,526 / -298 lines)\n" +
        "# - src/trisc_qsa.h, src/q4_pf_qsa_idx.h    : SFPU strip_max, 512 Min-Heap, slab_s=56, n_my=4, --pf-idx-blk4\n" +
        "# - src/q4_pf_fw.h, q4_pf_{gr,gdn,moe,qsa}* : TT_PF_MAX_TOKENS=7680 동적 L1/DRAM 오프셋 및 QSA-Flash LoFi\n" +
        "# - src/q4_prefix_cache.h, q4_pf_handoff.h  : Host 256GB RAM + NVMe Prefix Cache, TT_PF_OP_DMA_OUT, EXPORT_QSA\n" +
        "# - src/qwen4_serve.cpp, q4_pf_engine.*     : --pf-aiclk, --prefix-cache-*, Tap-Skip, 스테이지 사이클 프로파일링",
    en: "# Rebuild (SFPI 8.2.0 + AVX-512, ~15 s)\n" +
        "cd ~/tt-lab-1m-opt && ./make.py :build --env X86_64_V4=1\n\n" +
        "# Key modified files (22 files, +1,526 / -298 lines)\n" +
        "# - src/trisc_qsa.h, src/q4_pf_qsa_idx.h    : SFPU strip_max, 512 Min-Heap, slab_s=56, n_my=4, --pf-idx-blk4\n" +
        "# - src/q4_pf_fw.h, q4_pf_{gr,gdn,moe,qsa}* : TT_PF_MAX_TOKENS=7680 dynamic L1/DRAM offsets & QSA-Flash LoFi\n" +
        "# - src/q4_prefix_cache.h, q4_pf_handoff.h  : Host 256GB RAM + NVMe Prefix Cache, TT_PF_OP_DMA_OUT, EXPORT_QSA\n" +
        "# - src/qwen4_serve.cpp, q4_pf_engine.*     : --pf-aiclk, --prefix-cache-*, Tap-Skip, stage cycle profiling"
  };

  window.QWEN4_I18N_DATA = {
    modes: {
      en: {
        base: {
          ttft: "166.45 s",
          ttftSub: "Server run 165.96 s (chunk 4,096)",
          tps: "6,313 tok/s",
          tpsSub: "F5 HiFi2 · 1,100 MHz",
          speedup: "1.38×",
          speedupSub: "Stock --fast baseline (1.00×)",
          acc: "97.5%",
          accSub: "1M Needle PASS · GSM8K 195/200",
          desc: "In the baseline (--fast) run, the 10-layer QSA Sparse Indexer consumes 82.13 s (49.5% of total time), of which 43.85 s is pure 480-thread barrier waiting caused by random quickselect(1024) spikes.",
          segs: [
            { key: "idx", label: "QSA Indexer", val: 82.13 },
            { key: "flash", label: "QSA Flash SDPA", val: 25.50 },
            { key: "moe", label: "MoE (256 experts)", val: 25.74 },
            { key: "gdn", label: "GDN (30L)", val: 12.83 },
            { key: "gr", label: "Gated Residual", val: 12.07 },
            { key: "other", label: "QSA Misc · PLE · Tap", val: 7.69 }
          ]
        },
        heap: {
          ttft: "108.62 s",
          ttftSub: "Server run 108.12 s (chunk 4,096)",
          tps: "9,688 tok/s",
          tpsSub: "F5 HiFi2 · 1,100 MHz · Min-Heap",
          speedup: "2.11×",
          speedupSub: "1.53× vs stock --fast",
          acc: "97.5%",
          accSub: "100% Bit-Exact Top-512",
          desc: "SFPU strip_max skip, zero-score skip, 512 Binary Min-Heap, 56-strip slabs, and Tap-Skip slashed sync_bar 17.1× (43.85 s → 2.57 s), cutting 57.8 s immediately.",
          segs: [
            { key: "idx", label: "QSA Indexer", val: 26.48 },
            { key: "flash", label: "QSA Flash SDPA", val: 25.51 },
            { key: "moe", label: "MoE (256 experts)", val: 26.03 },
            { key: "gdn", label: "GDN (30L)", val: 12.84 },
            { key: "gr", label: "Gated Residual", val: 12.08 },
            { key: "other", label: "QSA Misc · PLE · Tap", val: 5.18 }
          ]
        },
        exact: {
          ttft: "85.96 s",
          ttftSub: "Server run 85.47 s (chunk 7,680)",
          tps: "12,255 tok/s",
          tpsSub: "F7 LoFi · 1,300 MHz · Exact Top-512",
          speedup: "2.66×",
          speedupSub: "1.94× vs stock --fast",
          acc: "3/3 PASS",
          accSub: "1M d0.1/0.5/0.9 PASS · Exact",
          desc: "Combining uniform 120×4 balance (chunk=7,680), 1,300 MHz DVFS, and F7 Dense+QSA LoFi reaches 12,255 tok/s at 1M while keeping per-token Exact Top-512.",
          segs: [
            { key: "idx", label: "QSA Indexer", val: 20.95 },
            { key: "flash", label: "QSA Flash SDPA", val: 19.15 },
            { key: "moe", label: "MoE (256 experts)", val: 22.82 },
            { key: "gdn", label: "GDN (30L)", val: 9.31 },
            { key: "gr", label: "Gated Residual", val: 9.55 },
            { key: "other", label: "QSA Misc · PLE · Tap", val: 3.69 }
          ]
        },
        blk4: {
          ttft: "63.09 s",
          ttftSub: "Server run 62.63 s (chunk 7,680)",
          tps: "16,732 tok/s",
          tpsSub: "F7 LoFi · 1,300 MHz · --pf-idx-blk4",
          speedup: "3.63×",
          speedupSub: "2.64× vs stock --fast",
          acc: "97.5%",
          accSub: "1M Needle 3/3 · GSM8K 195/200",
          desc: "4-token block query pooling (--pf-idx-blk4) compresses QSA Indexer to 8.23 s (10.0×) and shrinks QSA Flash SDPA union blocks to 8.84 s (2.88×), reaching 63.09 s 1M cold prefill.",
          segs: [
            { key: "idx", label: "QSA Indexer", val: 8.23 },
            { key: "flash", label: "QSA Flash SDPA", val: 8.84 },
            { key: "moe", label: "MoE (256 experts)", val: 22.96 },
            { key: "gdn", label: "GDN (30L)", val: 9.32 },
            { key: "gr", label: "Gated Residual", val: 9.55 },
            { key: "other", label: "QSA Misc · PLE · Tap", val: 3.70 }
          ]
        },
        cache: {
          ttft: "3.39 s",
          ttftSub: "Server prompt 3.07 s (1,047,936 reused)",
          tps: "341,107 tok/s",
          tpsSub: "Host RAM 64 GiB · Cross-Doc Hit",
          speedup: "74.5×",
          speedupSub: "162× vs ttnn rc5 (497.6 s)",
          acc: "PASS",
          accSub: "Doc A Q2 verified after full Doc B eviction",
          desc: "Even after all 4 dies' DRAM is overwritten by another document, 4-thread parallel PCIe upload (1.37 s) and 480-core EXPORT_QSA (1.41 s) restore full 1M state from Host DDR5 in ~3 seconds.",
          segs: [
            { key: "restore", label: "4-Die Parallel PCIe Upload", val: 1.37 },
            { key: "flash", label: "480-Core EXPORT_QSA", val: 1.41 },
            { key: "idx", label: "New 32-Token Query Prefill", val: 0.17 },
            { key: "other", label: "Host Tokenize & Snapshot", val: 0.12 }
          ]
        }
      }
    },
    seriesNamesEn: [
      "ttnn rc5",
      "tt-lab Default (F3)",
      "tt-lab --fast (F5)",
      "Exact Final (F7 7680 1300MHz)",
      "Ultra-Fast (F7 7680 blk4)",
      "Host RAM Prefix Cache HIT"
    ],
    profilesEn: {
      fast: {
        bin: "tt-lab-1m-opt-x86-64-v4 (82d464a)",
        ctx: "1,052,672 (1M) · F7 LoFi · --pf-idx-blk4",
        opt: "chunk=7680 · 1300MHz · 64GiB RAM + NVMe Cache",
        file: "~/qwen4-p300x2-sc117/profiles/1m-fast-blk4-pc.env",
        cmd: "# Check status and activate fastest 1M profile (local QB2)\n~/qwen4-p300x2-sc117/switch-profile.sh status\n~/qwen4-p300x2-sc117/switch-profile.sh 1m-fast-blk4-pc"
      },
      exact: {
        bin: "tt-lab-1m-opt-x86-64-v4 (82d464a)",
        ctx: "1,052,672 (1M) · F5 HiFi2 · Exact Top-512",
        opt: "chunk=7680 · 1300MHz · 64GiB RAM + NVMe Cache",
        file: "~/qwen4-p300x2-sc117/profiles/1m-exact-F5-pc.env",
        cmd: "# Switch to 100% Exact Top-512 + HiFi2 profile (1M 88.75s / RAM hit 3.4s)\n~/qwen4-p300x2-sc117/switch-profile.sh 1m-exact-F5-pc"
      },
      prev: {
        bin: "tt-lab-x86-64-v4 (stock 203b8caab97c)",
        ctx: "266,240 (256K) · F3 stock precision",
        opt: "chunk=2048 · 1100MHz · original weight cache preserved",
        file: "~/qwen4-p300x2-sc117/profiles/prev-256k-F3-orig.env",
        cmd: "# One-command rollback to previous 256K stock profile\n~/qwen4-p300x2-sc117/switch-profile.sh prev-256k-F3-orig"
      }
    }
  };

  function norm(s) {
    return s.replace(/\s+/g, " ").trim();
  }

  var htmlSnaps = [];
  var svgSnaps = [];

  document.querySelectorAll(
    ".toc-title, .toc a, .toc-meta strong, .toc-meta, h1, h2, h3, .doc-meta-line span, .doc p, .doc li, " +
    ".segmented label, .metric-label, th, td, .callout p"
  ).forEach(function (el) {
    // Skip dynamic elements controlled by interactive JS widgets
    if (el.id === "stage-desc" || el.id === "kpi-ttft-sub" || el.id === "kpi-tps-sub" || el.id === "kpi-speedup-sub" || el.id === "kpi-acc-sub") return;
    if (el.classList.contains("toc-meta")) {
      // Handle toc-meta carefully without clobbering child strong separately
      return;
    }
    var raw = norm(el.innerHTML);
    if (HTML_MAP[raw]) {
      htmlSnaps.push({ el: el, ko: el.innerHTML, en: HTML_MAP[raw] });
    }
  });

  // Also translate commit line text node inside .toc-meta cleanly
  var tocMeta = document.querySelector(".toc-meta");
  var tocMetaKo = tocMeta ? tocMeta.innerHTML : "";
  var tocMetaEn = tocMetaKo
    .replace("<strong>검증 대상 시스템</strong>", "<strong>Verified Target System</strong>")
    .replace("커밋 <code>82d464a</code>", "Commit <code>82d464a</code>");

  // Snapshot all inline SVG <text> elements
  document.querySelectorAll("svg.diagram-svg text").forEach(function (t) {
    if (t.closest("#scaling-svg")) return;
    var raw = norm(t.textContent || "");
    if (SVG_TEXT_MAP[raw]) {
      svgSnaps.push({ el: t, ko: t.textContent, en: SVG_TEXT_MAP[raw] });
    }
  });

  // Profile detail prefix labels
  var profDetailDivs = Array.from(document.querySelectorAll("#prof-detail > div"));
  var buildCmdEl = document.getElementById("build-cmd");

  function resolveInitialLang() {
    try {
      var p = new URLSearchParams(window.location.search);
      var q = (p.get("lang") || "").toLowerCase();
      if (q === "en" || q === "ko") return q;
      var saved = (localStorage.getItem("qb2_lang") || "").toLowerCase();
      if (saved === "ko") return "ko";
      if (saved === "en" || saved === "ja" || saved === "zh") return "en";
    } catch (e) {}
    return "ko";
  }

  window.QB2_QWEN4_LANG = "ko";

  function applyLang(lang, persist) {
    var next = lang === "en" ? "en" : "ko";
    window.QB2_QWEN4_LANG = next;
    document.documentElement.lang = next;
    document.title = next === "en" ? TITLE_EN : TITLE_KO;
    if (persist) {
      try { localStorage.setItem("qb2_lang", next); } catch (e) {}
    }

    document.querySelectorAll(".lang-btn[data-lang]").forEach(function (btn) {
      btn.setAttribute("aria-pressed", btn.getAttribute("data-lang") === next ? "true" : "false");
    });

    htmlSnaps.forEach(function (s) {
      s.el.innerHTML = next === "en" ? s.en : s.ko;
    });
    if (tocMeta) {
      tocMeta.innerHTML = next === "en" ? tocMetaEn : tocMetaKo;
    }
    svgSnaps.forEach(function (s) {
      s.el.textContent = next === "en" ? s.en : s.ko;
    });

    profDetailDivs.forEach(function (div, i) {
      if (div.firstChild && div.firstChild.nodeType === 3) {
        div.firstChild.nodeValue = PROF_DETAIL_LABELS[next][i] || div.firstChild.nodeValue;
      }
    });
    if (buildCmdEl) {
      buildCmdEl.textContent = BUILD_CMD[next];
    }
    document.querySelectorAll(".copy-btn").forEach(function (b) {
      b.textContent = next === "en" ? "Copy" : "복사";
    });

    if (typeof window.QWEN4_RERENDER_WIDGETS === "function") {
      window.QWEN4_RERENDER_WIDGETS(next);
    }
  }

  document.querySelectorAll(".lang-btn[data-lang]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      applyLang(btn.getAttribute("data-lang"), true);
    });
  });

  // Boot once inline widget script registers QWEN4_RERENDER_WIDGETS
  window.addEventListener("DOMContentLoaded", function () {
    applyLang(resolveInitialLang(), false);
  });
  if (document.readyState !== "loading") {
    applyLang(resolveInitialLang(), false);
  }
})();
