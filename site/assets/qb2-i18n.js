/* 4-Language Dictionary (EN Default / KO / JA / ZH) for QuietBox 2 Observatory */
(function () {
  "use strict";

  var DOC_BASE = "https://github.com/controlguy-ys/tt-notes/blob/main/";

  window.QB2_I18N = {
    en: {
      docHw: DOC_BASE + "hardware/qb2-complete-hardware-analysis.md",
      docMath: DOC_BASE + "docs/math_and_engineering_guide.md",
      skip: "Skip to simulator",
      nav: { observatory: "Simulator", hardware: "Hardware", deepDives: "Reports & SVGs", mathLab: "Math Lab", benchmarks: "Benchmarks", autopsies: "Autopsies" },
      suite: { overview: "Observatory (4-Zoom)", deepseek: "DeepSeek 748.5B Sim ↗", qwen4: "Qwen4 1M X-Ray ↗", muse: "Muse 45-Subj KMMLU ↗" },
      obs: {
        title: "Tenstorrent QuietBox Blackhole (QB2)",
        tocMetaTitle: "Verified Silicon System",
        metaHw: "Hardware",
        metaHost: "Host",
        metaFabric: "Fabric",
        hwDocLink: "6-Layer Hardware MD ↗",
        mathDocLink: "Math & Engineering MD ↗",
        linkDs: "DeepSeek 748.5B Report →",
        linkQwen: "Qwen4 1M X-Ray →",
        linkMuse: "Muse 45-Subj KMMLU →",
        openFullDs: "Open Full DeepSeek Report →",
        canvasHint: "Click any hardware block on the canvas to inspect specs and equations."
      },
      zoom: {
        z0: "L0 · Chassis & Thermal",
        z1: "L1 · 4-Die & 4-Model Flow",
        z2: "L2 · 17×12 NoC Die",
        z3: "L3 · Tensix 5-RISC-V",
        ds: "DS 748.5B · 6-Stage Sim"
      },
      dd: {
        heading: "Interactive Deep-Dive Reports & Silicon SVG Diagrams",
        openCta: "Open Interactive Report →",
        dsTitle: "DeepSeek-V4.1-Flash 748.5B Teardown",
        dsDesc: "Full 6-stage hardware simulator, 128 GiB GDDR6 + 256 GB DDR5 memory map, 7 expandable failure autopsies, and SmartQueue preemption.",
        qwenTitle: "Qwen4-35B-A3B tt-lab 1M Prefill X-Ray",
        qwenDesc: "Interactive 1M stage breakdown workbench, linear/log context scaling SVG, SFPU strip_max + 512 Min-Heap firmware diagrams, and profile selector.",
        museTitle: "Muse-Glimmer-1.5 45-Subject KMMLU Matrix",
        museDesc: "Original BF16 vs GSQ-RCO vs lm_head BFP8 vs BFP4 accuracy & speed charts, 4-domain breakdown, and searchable 45-subject KMMLU & HARD table.",
        svgGalleryTitle: "Verified Architecture & Scaling SVG Charts (Auto EN / KO)",
        svg1: "128 GiB GDDR6 + 256 GB DDR5 Residency Map (15,744 Experts, 0 CPU Offload)",
        svg2: "Serial PP=4 Bubbles (14.85 tok/s) vs Virtual 1-GPU TP=4 (116.2 / 150.9 tok/s)",
        svg3: "1K → 1M Long-Context Prefill & Decode Scaling Trajectory",
        svg4: "Trial-to-Breakthrough Progression Across Bare-Metal Milestones"
      },
      ctrl: { play: "Play", pause: "Pause", step: "+1 Step", model: "Model", stage: "Mode", dvfs: "AICLK DVFS", format: "Format", copy: "Copy", copied: "Copied" },
      badge: { measured: "Measured", spec: "Official Spec", derived: "Derived" },
      insp: { role: "Active Behavior", spec: "Verified Spec", math: "Bandwidth / Math", note: "Engineering Gate", blocks: "Quick Select" },
      hw: {
        heading: "6-Layer Physical Hardware Anatomy",
        ledgerTitle: "Verified Subsystem Specification & Bottleneck Ledger",
        thLayer: "Layer / Subsystem",
        thSpec: "Physical Specification",
        thMeasured: "Measured Ceiling",
        thImpact: "Bare-Metal Engineering Impact",
        inspectCta: "Inspect in Simulator →",
        layers: [
          { idx: "L1", zoom: 0, block: "thermal", title: "Chassis, Liquid Cooling & 1600W PSU", metric: "38 dBA · 46–51°C · 1,300–1,500 W", badge: "measured", desc: "Closed-loop dual-P300c cold plates + Cooler Master V Platinum 1600 V2. Rock-solid at 1,300–1,325 MHz; uncapped 1,350 MHz hits VRM droop." },
          { idx: "L2", zoom: 1, block: "cpu", title: "Host Ryzen 7 9700X, DDR5 & 4 TB NVMe", metric: "249.3 GiB · 45.3 GB/s Read Wall", badge: "measured", desc: "8C/16T Zen 5 AVX-512 pinned 0–7 vs 11–15. Hosts 103 GiB Engram mmap, 80 GiB FastSlotBuf (22.1 GB/s), and 0-VRAM ViT vision." },
          { idx: "L3", zoom: 1, block: "pcie", title: "Switchless 4× PCIe Gen4 ×4 & BAR Map", metric: "~6.0 GB/s/die · ~24 GB/s Agg", badge: "measured", desc: "4 independent CPU root ports (BAR4 32 GiB). Host BAR4 reads banned (50–150 MB/s); device DMA & Zero-PCIe cut traffic 289×." },
          { idx: "L4", zoom: 1, block: "eth", title: "2× Blackhole P300c & 400G ETH Ring", metric: "8-Link 0-1-2-3-0 · 0.62 µs · 787 GB/s", badge: "measured", desc: "Mirrored dual-ASIC cards bridged by Samtec ARP6. Custom 2.8 KB ERISC1 relay executes BFP8_b (-47%) All-Reduce in <= 27 µs/AR." },
          { idx: "L5", zoom: 2, block: "tensix", title: "Blackhole TSMC 6nm 17×12 NoC Die", metric: "120/140 Tensix · 8-Ch GDDR6 · 16 X280", badge: "spec", desc: "204-tile dual 2D torus NoC. Dynamic 0x108 harvesting unlocks 120 tiles (+9% vs tt-metal). Requires 64B align & >=4 KiB bursts." },
          { idx: "L6", zoom: 3, block: "fpu", title: "Single Tensix Core (5 Baby RISC-V)", metric: "1,464 KB L1 · 5.4 TF LoFi · 32-Lane SFPU", badge: "measured", desc: "BRISC/NCRISC/TRISC0-2 (RV32IM, 0 scalar FP). 0-cycle HW BFP2/4/8 unpacker + SFPLUTFP32 hidden in 3×64 KiB triple-buffered L1." }
        ],
        ledger: [
          ["L1 · Cooling & PSU", "Closed-loop liquid + 1600 W V Platinum V2 (C19)", "46–51°C · 1,325 MHz", "Zero thermal throttle across 450q & 1M; 1,350 MHz uncapped triggers P300c power droop."],
          ["L2 · Host CPU + DDR5", "Ryzen 7 9700X (Zen 5 AVX-512) + 256 GB DDR5-5600", "45.3 GB/s STREAM", "Core-pinned 0–7 vs 11–15; 22.1 GB/s FastSlotBuf saves 0.98 GB 1M slot in 69.3 ms."],
          ["L3 · PCIe Interconnect", "4× switchless CPU root ports, PCIe Gen4 ×4 (BAR4 32G)", "~6.0 GB/s/die (~24 agg)", "Bans CPU MMIO reads; Zero-PCIe Muse cuts 130→0.45 MB/die; DeepSeek M12 saves 2.75 TB."],
          ["L4 · 400G ETH Ring", "On-PCB + Samtec ARP6, 8 links / 16 ports (0-1-2-3-0)", "0.62 µs · 787 GB/s", "BFP8_b (-47%) ring AR <= 27 µs/AR in Muse & tt-lab; DeepSeek B=1 keeps OCP margin."],
          ["L5 · 17×12 NoC + GDDR6", "TSMC 6nm, 120 active Tensix, 8×4,080 MiB GDDR6/die", "127.50 GiB · 2,048 GB/s", "BFP2_b hits 9.87 TB/s eff. BF16; 15,744/15,744 DeepSeek experts 100% resident (0 CPU)."],
          ["L6 · Tensix 5-RISC-V", "5 RV32IM + 1,464 KB L1 + HW Unpacker + FPU + 32L SFPU", "2,592 TF LoFi peak", "0-cycle BFP2/4/8, 5-core TCM-LUT TQ1_75, SFPU strip_max & O_ACC (5.7×)."]
        ]
      },
      math: {
        heading: "Interactive Roofline, Speculative & 1M Indexer Lab",
        fullGuide: "All 24 Derivations (MD) ↗",
        rooflineTitle: "Blackhole Roofline & Batch-2 Speculative Decode",
        indexerTitle: "1M Context O(T²) Indexer & Prefix Cache Scaling",
        lblBpw: "Precision (bpw)",
        lblTopo: "Parallelism",
        lblBatch: "Batch (B)",
        lblDraft: "Draft Length (K)",
        lblGamma: "Acceptance Rate (γ)",
        lblCtx: "Prompt Context Length",
        eqDrawer: "Inspect core equations (BFP, GSQ-RCO, Rejection Sampling, Online Softmax, GDN, Ring AR)",
        readout: { ai: "Arithmetic Intensity", step: "Est. T_step (ms)", tpsUser: "Per-User / Agg TPS", regime: "Regime", cold: "Cold TTFT", warm: "Warm RAM TTFT", speedup: "vs CPU O(T²)" },
        equations: [
          ["Hardware BFP Effective Bitwidth", "b_{\\text{eff}}(k) = k + \\frac{8}{16} = k + 0.50\\text{ bpw} \\quad (\\text{BFP2: } 2.5,\\; \\text{BFP4: } 4.5,\\; \\text{BFP8: } 8.5)"],
          ["GSQ-RCO Sensitivity Upgrade Criterion", "\\frac{\\operatorname{tr}(\\Delta W_\\ell(b_1) H_\\ell \\Delta W_\\ell(b_1)^\\top) - \\operatorname{tr}(\\Delta W_\\ell(b_2) H_\\ell \\Delta W_\\ell(b_2)^\\top)}{N_\\ell (b_2 - b_1)/8} > \\lambda"],
          ["Lossless Speculative Rejection Identity", "\\Pr(\\text{emit } x) = \\min(q(x), p(x)) + \\max(0, p(x)-q(x)) = p(x)"],
          ["Online Softmax (FlashAttention Tile Recurrence)", "\\ell^{(j)} = e^{m^{(j-1)}-m^{(j)}}\\ell^{(j-1)} + \\operatorname{rowsum}(e^{S^{(j)}-m^{(j)}})"],
          ["Qwen4 Gated Delta Net (O(N) Linear State)", "S_t = \\alpha_t S_{t-1}(I - \\beta_t k_t k_t^\\top) + \\beta_t v_t k_t^\\top, \\quad o_t = S_t^\\top q_t"],
          ["8-Link Ring All-Reduce Latency (BFP8 -47%)", "T_{\\text{AR}}(M) = 2(p-1)\\alpha + 2\\frac{p-1}{p}\\frac{0.53\\,M_{\\text{BF16}}}{B_{\\text{link}}}"]
        ]
      },
      bench: {
        heading: "Verified Silicon Benchmarks & Hugging Face Catalog",
        all: "All Models",
        thModel: "Model", thEngine: "Engine / Preset", thMem: "Memory / Die", thDecode: "Decode / Peak", thPrefill: "Prefill / TTFT", thGate: "Quality & Gate",
        hfHeading: "8 Public QB2 Packages (huggingface.co/yunsooJ)",
        receiptsSuffix: "JSON receipts"
      },
      autopsy: {
        heading: "Silicon Failure Autopsies & Safety Invariants",
        gatesHeading: "7 Mandatory Bare-Metal Firmware Safety Gates",
        lblSym: "Symptom", lblCause: "Hardware Cause", lblFix: "Breakthrough",
        items: [
          { title: "DeepSeek: BAR4 MMIO & 72-Thread Spin Collapse", delta: "0.92 → 116.2 tok/s", sym: "Dynamic BAR4 promotion + active spin ran slower than pure CPU (0.92 vs 3.49 tok/s).", cause: "Host CPU reads over BAR4 collapse to 50–150 MB/s (18 ms cold-miss stall) while 72 threads thrash 8 Zen 5 cores.", fix: "Banned CPU BAR4 reads, pinned 0–7 vs 11–15, packed 15,744 experts 100% into GDDR6 (BFP2+TQ1_75) on symmetric TP=4." },
          { title: "DeepSeek: Serial PP=4 75% Pipeline Bubble", delta: "14.85 → 85.1 → 116.2", sym: "100% GDDR6 residency still capped B=1 decode at 14.85 tok/s and 1K TTFT at 143.09 s.", cause: "Only 1 of 4 ASICs (120/480 cores) ran at any instant under PP=4.", fix: "Virtual 1-GPU symmetric TP=4 mobilizes all 480 Tensix cores and 2,048 GB/s simultaneously." },
          { title: "DeepSeek: 2.75 TB PCIe Q/O Bounce & O(T²) CPU Indexer", delta: "4,600s → 1,121s (1M)", sym: "CPU index_score scaled 3.96× (256K→512K) and Q/O bounced across PCIe Gen4 ×4.", cause: "L2/L8/L14 indexing = 6,755 TFLOPs; separate wq_b/SA/wo_chain transferred 2.75 TB over PCIe.", fix: "M10c BFP8_K on-chip indexer (73.1 TFLOP/s = 26.3× Zen 5) + M12 Zero-PCIe in-place wq_b→SA→wo_chain (13.56 ms/L, 98.2% BH util)." },
          { title: "Muse-Glimmer: Per-Layer PCIe Bounce (78% of Step)", delta: "52.9ms → 12.5ms", sym: "Turbo V2 bare-metal B=2 topped out at 222.6 tok/s despite 9.0 ms DRAM floor.", cause: "Host-mediated layer loop transferred ~130 MB/die (~22 ms) per step over Gen4 ×4.", fix: "Single-doorbell 52L+5L on-chip firmware + 8-link BFP8_b ETH ring cut PCIe 289× (0.45 MB/die) → 809.5 / 1,078.4 tok/s." },
          { title: "Muse-Glimmer: Zero Double-Quant & lm_head BFP4 vs BFP8 A/B", delta: "77.78% KMMLU CoT", sym: "Re-quantizing GGUF 4-bit checkpoints compounded error; lm_head precision impact was unverified.", cause: "Double-quant variance grows as σ₁² + σ₂².", fix: "Packed directly from original BF16 with RCO ranking (orig_rco_hq 5.51 GB/die: 77.78% vs BF16 76.00%; lm_head BFP8 A/B 77.56% tie)." },
          { title: "Qwen4 1M: 480-Thread Jensen sync_bar Serialization", delta: "229s → 58.35s Cold", sym: "82.05 s spent inside qsa_idx even though DRAM (2.68 s) and FPU (10.63 s) were fast.", cause: "480 RV32 threads hit random quickselect(1024) spikes synchronized every 32 strips (43.85 s sync_bar).", fix: "SFPU trisc_qsa_hmax8 strip_max (89.6% skip) + 512 Binary Min-Heap (sync_bar 2.57 s) + 7,680 balanced chunk + 1,325 MHz DVFS." },
          { title: "SmartQueue: Anchor-Sampling fast_lcp False Positive", delta: "19.3–21.8× Interactive", sym: "Stop-gate S4a caught two 65K prompts diverging at token 23 misclassified as P0 hit.", cause: "Boundary-window sampling skipped offset 23 inside identical 4K filler.", fix: "Exact doubling-chunk LCP (64→16384 + binary search) + zero-waste kv_only=1 YOCO slicing: 5 users finished 354 s ahead of 256K bulk." },
          { title: "MiniMax-H3 DiT: 115 GB Cache OOM & HiFi4 Compute Wall", delta: "76.9s → 48.89s (-37%)", sym: "Official 4-model pipeline needed 115 GB cache and 76.9 s warm / 105.5 s cold.", cause: "Uniform high-precision DiT linears + un-evicted VAE allocations exhausted headroom.", fix: "Arm I selective LoFi Linear + HiFi2 SDPA (PSNR 34.23 dB) + 11×10 sweep + smart VAE eviction (75.7 GB cache, 739f zero-OOM)." }
        ],
        gates: [
          ["FORBIDDEN_FP_INSN=0", "Zero scalar RV32F instructions in firmware ELF; prevents unhandled traps on RV32IM Tensix cores."],
          ["ARC_SCRATCH_ZERO", "Preserves [0x10, 0x20) ARC throttle registers & CSR 0x7c0 against silent thermal lockup."],
          ["check_stack.py", "BRISC < 7,168 B, TRISC < 1,024 B, and 0/480 stack canary violations across all 4 dies."],
          ["SYS-1419 >= 4 KiB", "Enforces 64B alignment, noc_reads_landed barriers, and >=4 KiB GDDR6 bursts."],
          ["DVFS <= 1,325 MHz", "Sustained 46–51°C (--max-temp 85); avoids uncapped 1,350 MHz P300c power-droop hang."],
          ["tt-smi -r 0,1,2,3", "Mandatory 4-die reset + 2s settle between bare-metal and tt-metal/vLLM runtimes."],
          ["64/64 Lossless Gate", "Bit-exact greedy speculative verification, 0 ETH retrains, and persisted JSON receipts."]
        ]
      },
      footer: { license: "Notes, simulator code & receipts: Apache-2.0. Referenced models follow their respective upstream licenses." }
    },

    ko: {
      docHw: DOC_BASE + "i18n/ko/qb2-complete-hardware-analysis.md",
      docMath: DOC_BASE + "i18n/ko/math_and_engineering_guide.md",
      skip: "시뮬레이터로 건너뛰기",
      nav: { observatory: "시뮬레이터", hardware: "하드웨어", deepDives: "상세 리포트 · SVG", mathLab: "수식 랩", benchmarks: "벤치마크", autopsies: "실패 부검" },
      suite: { overview: "통합 관측소 (4-Zoom)", deepseek: "DeepSeek 748.5B 시뮬 ↗", qwen4: "Qwen4 1M X-Ray ↗", muse: "Muse 45과목 KMMLU ↗" },
      obs: {
        title: "Tenstorrent QuietBox Blackhole (QB2)",
        tocMetaTitle: "검증 실리콘 시스템",
        metaHw: "하드웨어",
        metaHost: "호스트",
        metaFabric: "인터커넥트",
        hwDocLink: "6-계층 하드웨어 MD ↗",
        mathDocLink: "수학·공학 가이드 MD ↗",
        linkDs: "DeepSeek 748.5B 리포트 →",
        linkQwen: "Qwen4 1M X-Ray →",
        linkMuse: "Muse 45과목 KMMLU →",
        openFullDs: "DeepSeek 전체 리포트 열기 →",
        canvasHint: "캔버스의 하드웨어 블록을 클릭하면 실측 제원과 수식이 우측 인스펙터에 표시됩니다."
      },
      zoom: {
        z0: "L0 · 섀시 · 수랭 · 전원",
        z1: "L1 · 4-다이 & 4-모델 플로우",
        z2: "L2 · 17×12 NoC 다이",
        z3: "L3 · Tensix 5-RISC-V",
        ds: "DS 748.5B · 6-스테이지 시뮬"
      },
      dd: {
        heading: "인터랙티브 상세 리포트 & 실리콘 SVG 다이어그램",
        openCta: "인터랙티브 리포트 열기 →",
        dsTitle: "DeepSeek-V4.1-Flash 748.5B 완전 해부",
        dsDesc: "6-스테이지 실리콘 시뮬레이터, 128 GiB GDDR6 + 256 GB DDR5 메모리 맵, 7대 실패 부검 및 SmartQueue 선점 아키텍처.",
        qwenTitle: "Qwen4-35B-A3B tt-lab 1M 프리필 X-Ray",
        qwenDesc: "1M 스테이지별 실측 탐색기, 선형/로그 스케일링 SVG, SFPU strip_max·512 최소 힙 펌웨어 도식 및 프로파일 전환기.",
        museTitle: "Muse-Glimmer-1.5 45과목 KMMLU 성적표",
        museDesc: "원본 BF16 vs GSQ-RCO vs lm_head BFP8 vs BFP4 정확도·속도 차트, 4대 도메인 비교 및 45과목 검색/필터 테이블.",
        svgGalleryTitle: "실측 아키텍처 · 스케일링 SVG 차트 (EN / KO 자동 전환)",
        svg1: "128 GiB GDDR6 + 256 GB DDR5 메모리 배치 맵 (15,744 전문가 · CPU 0)",
        svg2: "직렬 PP=4 버블 (14.85 tok/s) 대 Virtual 1-GPU TP=4 (116.2 / 150.9 tok/s)",
        svg3: "1K → 1M 장문 컨텍스트 프리필 · 디코드 스케일링 궤적",
        svg4: "베어메탈 마일스톤별 시행착오 → 돌파구 추이"
      },
      ctrl: { play: "재생", pause: "일시정지", step: "+1 스텝", model: "모델", stage: "모드", dvfs: "AICLK DVFS", format: "포맷", copy: "복사", copied: "복사됨" },
      badge: { measured: "실측", spec: "공식 스펙", derived: "산출" },
      insp: { role: "현재 동작", spec: "검증 제원", math: "대역폭 · 수식", note: "공학 게이트", blocks: "빠른 선택" },
      hw: {
        heading: "6-계층 물리 하드웨어 해부",
        ledgerTitle: "서브시스템 제원 · 실측 한계 원장",
        thLayer: "계층 / 서브시스템",
        thSpec: "물리 하드웨어 제원",
        thMeasured: "실측 한계",
        thImpact: "베어메탈 공학 영향",
        inspectCta: "시뮬레이터에서 보기 →",
        layers: [
          { idx: "L1", zoom: 0, block: "thermal", title: "섀시 · 폐루프 수랭 · 1600W PSU", metric: "38 dBA · 46–51°C · 1,300–1,500 W", badge: "measured", desc: "듀얼 P300c 수랭 콜드플레이트 + Cooler Master V Platinum 1600 V2. 1,300–1,325 MHz 완전 안정; 무제한 1,350 MHz에서 VRM 드룹 발생." },
          { idx: "L2", zoom: 1, block: "cpu", title: "호스트 Ryzen 7 9700X · DDR5 · 4 TB NVMe", metric: "249.3 GiB · 실측 45.3 GB/s 벽", badge: "measured", desc: "Zen 5 8C/16T AVX-512 (코어 0–7 vs 11–15 분리 고정). 103 GiB Engram mmap, 80 GiB FastSlotBuf(22.1 GB/s), 0-VRAM ViT 담당." },
          { idx: "L3", zoom: 1, block: "pcie", title: "무스위치 4× PCIe Gen4 ×4 & BAR 맵", metric: "칩당 ~6.0 GB/s · 합산 ~24 GB/s", badge: "measured", desc: "4개 독립 CPU 루트 포트(BAR4 32 GiB). 호스트 BAR4 읽기 금지(50–150 MB/s); 디바이스 DMA·Zero-PCIe로 트래픽 289× 감축." },
          { idx: "L4", zoom: 1, block: "eth", title: "2× Blackhole P300c & 400G ETH 링", metric: "8-링크 0-1-2-3-0 · 0.62 µs · 787 GB/s", badge: "measured", desc: "비대칭 미러 듀얼 ASIC + Samtec ARP6 브리지. 2.8 KB ERISC1 릴레이로 BFP8_b(-47%) All-Reduce <= 27 µs/AR 달성." },
          { idx: "L5", zoom: 2, block: "tensix", title: "Blackhole TSMC 6nm 17×12 NoC 다이", metric: "120/140 Tensix · 8-Ch GDDR6 · 16 X280", badge: "spec", desc: "204타일 이중 2D 토러스 NoC. 0x108 동적 하베스팅으로 120타일 확보(tt-metal 대비 +9%). 64B 정렬 & >=4 KiB 버스트 필수." },
          { idx: "L6", zoom: 3, block: "fpu", title: "단일 Tensix 코어 (5 Baby RISC-V)", metric: "1,464 KB L1 · 5.4 TF LoFi · 32-레인 SFPU", badge: "measured", desc: "BRISC/NCRISC/TRISC0-2(RV32IM, 스칼라 FP 0). 0-사이클 HW BFP2/4/8 언패커 + 3×64 KiB 3중 버퍼 SFPLUTFP32 파이프라인." }
        ],
        ledger: [
          ["L1 · 수랭 & PSU", "폐루프 수랭 + 1600 W V Platinum V2 (C19)", "46–51°C · 1,325 MHz", "450q·1M 지속 부하 열스로틀 0회; 무제한 1,350 MHz는 P300c 전력 드룹 행 발생."],
          ["L2 · 호스트 CPU + DDR5", "Ryzen 7 9700X (AVX-512) + 256 GB DDR5-5600", "45.3 GB/s STREAM", "0–7 vs 11–15 코어 분리; FastSlotBuf 22.1 GB/s로 0.98 GB 1M 슬롯 69.3 ms 저장."],
          ["L3 · PCIe 인터커넥트", "4× 무스위치 CPU 루트 포트, PCIe Gen4 ×4 (BAR4 32G)", "칩당 ~6.0 GB/s (~24 합산)", "CPU MMIO 읽기 금지; Muse Zero-PCIe 130→0.45 MB/die; DeepSeek M12 -2.75 TB."],
          ["L4 · 400G ETH 링", "온보드 + Samtec ARP6, 8링크/16포트 (0-1-2-3-0)", "0.62 µs · 787 GB/s", "Muse·tt-lab에서 BFP8_b(-47%) 링 AR <= 27 µs/AR; DeepSeek B=1은 OCP 마진 보존."],
          ["L5 · 17×12 NoC + GDDR6", "TSMC 6nm, 활성 120 Tensix, 8×4,080 MiB GDDR6/다이", "127.50 GiB · 2,048 GB/s", "BFP2_b 유효 BF16 9.87 TB/s; DeepSeek 15,744 전문가 100% 상주(CPU 0)."],
          ["L6 · Tensix 5-RISC-V", "5 RV32IM + 1,464 KB L1 + HW 언패커 + FPU + 32L SFPU", "피크 2,592 TF LoFi", "0-사이클 BFP2/4/8, 5코어 TCM-LUT TQ1_75, SFPU strip_max & O_ACC(5.7×)."]
        ]
      },
      math: {
        heading: "인터랙티브 루프라인 · 투기 디코딩 · 1M 인덱서 랩",
        fullGuide: "24개 전체 수식 유도 (MD) ↗",
        rooflineTitle: "Blackhole 루프라인 & Batch-2 투기 디코드",
        indexerTitle: "1M 컨텍스트 O(T²) 인덱서 & Prefix 캐시 스케일링",
        lblBpw: "정밀도 (bpw)",
        lblTopo: "병렬 토폴로지",
        lblBatch: "배치 (B)",
        lblDraft: "드래프트 길이 (K)",
        lblGamma: "수락률 (γ)",
        lblCtx: "프롬프트 컨텍스트 길이",
        eqDrawer: "핵심 수식 펼치기 (BFP, GSQ-RCO, 기각 샘플링, Online Softmax, GDN, 링 AR)",
        readout: { ai: "산술 강도 I(M)", step: "예상 T_step (ms)", tpsUser: "유저당 / 합산 TPS", regime: "구간", cold: "Cold TTFT", warm: "Warm RAM TTFT", speedup: "CPU O(T²) 대비" },
        equations: [
          ["하드웨어 BFP 실효 비트폭", "b_{\\text{eff}}(k) = k + \\frac{8}{16} = k + 0.50\\text{ bpw} \\quad (\\text{BFP2: } 2.5,\\; \\text{BFP4: } 4.5,\\; \\text{BFP8: } 8.5)"],
          ["GSQ-RCO 바이트당 민감도 승격 기준", "\\frac{\\operatorname{tr}(\\Delta W_\\ell(b_1) H_\\ell \\Delta W_\\ell(b_1)^\\top) - \\operatorname{tr}(\\Delta W_\\ell(b_2) H_\\ell \\Delta W_\\ell(b_2)^\\top)}{N_\\ell (b_2 - b_1)/8} > \\lambda"],
          ["무손실 투기 디코딩 분포 항등식", "\\Pr(\\text{emit } x) = \\min(q(x), p(x)) + \\max(0, p(x)-q(x)) = p(x)"],
          ["Online Softmax (FlashAttention 타일 점화식)", "\\ell^{(j)} = e^{m^{(j-1)}-m^{(j)}}\\ell^{(j-1)} + \\operatorname{rowsum}(e^{S^{(j)}-m^{(j)}})"],
          ["Qwen4 Gated Delta Net (O(N) 선형 상태)", "S_t = \\alpha_t S_{t-1}(I - \\beta_t k_t k_t^\\top) + \\beta_t v_t k_t^\\top, \\quad o_t = S_t^\\top q_t"],
          ["8-링크 링 All-Reduce 지연 (BFP8 -47%)", "T_{\\text{AR}}(M) = 2(p-1)\\alpha + 2\\frac{p-1}{p}\\frac{0.53\\,M_{\\text{BF16}}}{B_{\\text{link}}}"]
        ]
      },
      bench: {
        heading: "검증된 실리콘 벤치마크 & Hugging Face 카탈로그",
        all: "전체 모델",
        thModel: "모델", thEngine: "엔진 / 프리셋", thMem: "다이당 메모리", thDecode: "디코드 / 피크", thPrefill: "프리필 / TTFT", thGate: "품질 · 게이트",
        hfHeading: "공개 QB2 패키지 8종 (huggingface.co/yunsooJ)",
        receiptsSuffix: "JSON 리시트"
      },
      autopsy: {
        heading: "실리콘 실패 부검 & 베어메탈 안전 불변량",
        gatesHeading: "필수 베어메탈 펌웨어 안전 게이트 7종",
        lblSym: "증상", lblCause: "하드웨어 원인", lblFix: "돌파구",
        items: [
          { title: "DeepSeek: BAR4 MMIO & 72스레드 스핀 붕괴", delta: "0.92 → 116.2 tok/s", sym: "동적 BAR4 승격 + 액티브 스핀이 순수 CPU(3.49)보다 느린 0.92 tok/s로 추락.", cause: "호스트 CPU BAR4 읽기가 50–150 MB/s(18 ms 스톨)로 급락하고 72스레드가 8코어에서 경합.", fix: "CPU BAR4 읽기 전면 금지, 0–7 vs 11–15 코어 분리, 15,744 전문가 100% GDDR6 대칭 TP=4 상주." },
          { title: "DeepSeek: 직렬 PP=4 75% 파이프라인 버블", delta: "14.85 → 85.1 → 116.2", sym: "100% GDDR6 상주에도 B=1 디코드가 14.85 tok/s, 1K TTFT가 143.09 s에 정체.", cause: "PP=4에서 매 순간 4개 중 1개 다이(120/480 코어)만 가동.", fix: "Virtual 1-GPU 대칭 TP=4로 480 Tensix 코어와 2,048 GB/s 동시 가동." },
          { title: "DeepSeek: 2.75 TB PCIe Q/O 왕복 & O(T²) CPU 인덱서", delta: "4,600s → 1,121s (1M)", sym: "CPU index_score가 3.96×(256K→512K) 급증하고 Q/O가 Gen4 ×4를 왕복.", cause: "L2/L8/L14 인덱싱이 6,755 TFLOPs; 분리 wq_b/SA/wo_chain이 2.75 TB PCIe 소모.", fix: "M10c BFP8_K 온칩 인덱서(73.1 TFLOP/s = Zen 5 26.3×) + M12 Zero-PCIe 제자리 체인(13.56 ms/L, BH 98.2%)." },
          { title: "Muse-Glimmer: 레이어별 PCIe 왕복 (스텝의 78%)", delta: "52.9ms → 12.5ms", sym: "Turbo V2 베어메탈 B=2가 DRAM 하한 9.0 ms에도 222.6 tok/s에 머묾.", cause: "호스트 개입 루프가 스텝당 ~130 MB/die (~22 ms)를 Gen4 ×4로 왕복.", fix: "단일 도어벨 52L+5L 온칩 루프 + 8-링크 BFP8_b ETH 링으로 PCIe 289× 감축(0.45 MB/die) → 809.5 / 1,078.4 tok/s." },
          { title: "Muse-Glimmer: 0-이중양자화 & lm_head BFP4 vs BFP8 A/B", delta: "KMMLU CoT 77.78%", sym: "4비트 GGUF 재양자화 시 오차 누적; lm_head 정밀도 영향 미검증 상태.", cause: "이중 양자화 분산이 σ₁² + σ₂²로 누적 증가.", fix: "원본 BF16 직접 패킹 + RCO 순위 적용(orig_rco_hq 5.51 GB/die: 77.78% vs BF16 76.00%; lm_head BFP8 A/B 77.56% 동률)." },
          { title: "Qwen4 1M: 480스레드 젠센 sync_bar 직렬화", delta: "229s → 58.35s Cold", sym: "DRAM(2.68 s)·FPU(10.63 s)는 빠른데 qsa_idx가 82.05 s 소모.", cause: "480 RV32 스레드의 비정기 quickselect(1024) 꼬리가 32스트립 배리어마다 직렬화(43.85 s).", fix: "SFPU strip_max(89.6% 스킵) + 512 최소 힙(sync_bar 2.57 s) + 7,680 균형 청크 + 1,325 MHz DVFS." },
          { title: "SmartQueue: 앵커 샘플링 fast_lcp 거짓 양성 차단", delta: "대화형 19.3–21.8×", sym: "S4a 게이트에서 토큰 23에서 분기하는 65K 쌍이 P0 히트로 오분류됨을 포착.", cause: "4K 경계 샘플링이 동일 필러 내부 23번 오프셋을 건너뜀.", fix: "완전 배증-청크 LCP(64→16384 + 이진 탐색) + 무낭비 kv_only=1 슬라이싱으로 5명이 256K 벌크보다 354 s 선행 완료." },
          { title: "MiniMax-H3 DiT: 115 GB 캐시 OOM & HiFi4 연산 벽", delta: "76.9s → 48.89s (-37%)", sym: "공식 4-모델 파이프라인이 115 GB 캐시와 Warm 76.9 s / Cold 105.5 s 소요.", cause: "일괄 고정밀 DiT 선형 연산과 미퇴출 VAE 메모리가 여유 공간 고갈.", fix: "Arm I 선택적 LoFi Linear + HiFi2 SDPA(PSNR 34.23 dB) + 11×10 튜닝 + 스마트 VAE 축출(75.7 GB, 739f Zero-OOM)." }
        ],
        gates: [
          ["FORBIDDEN_FP_INSN=0", "펌웨어 ELF 내 스칼라 RV32F 명령어 0개 보장; RV32IM 미처리 트랩 차단."],
          ["ARC_SCRATCH_ZERO", "[0x10, 0x20) ARC 스로틀 영역 및 CSR 0x7c0 보호로 열 제어 록업 방지."],
          ["check_stack.py", "BRISC < 7,168 B, TRISC < 1,024 B 및 4다이 전체 스택 카나리 오류 0/480."],
          ["SYS-1419 >= 4 KiB", "64B 정렬, noc_reads_landed 배리어, >=4 KiB GDDR6 버스트 강제."],
          ["DVFS <= 1,325 MHz", "46–51°C 지속(--max-temp 85); 무제한 1,350 MHz P300c 전력 드룹 회피."],
          ["tt-smi -r 0,1,2,3", "베어메탈 ↔ tt-metal/vLLM 런타임 전환 시 4다이 리셋 + 2초 안정화 필수."],
          ["64/64 무손실 게이트", "그리디 투기 검증 비트 동일, ETH 재훈련 0회, 원본 JSON 리시트 보존."]
        ]
      },
      footer: { license: "문서·시뮬레이터 코드·리시트: Apache-2.0. 참조 모델은 각 업스트림 라이선스를 따릅니다." }
    },

    ja: {
      docHw: DOC_BASE + "i18n/ja/qb2-complete-hardware-analysis.md",
      docMath: DOC_BASE + "i18n/ja/math_and_engineering_guide.md",
      skip: "シミュレータへ移動",
      nav: { observatory: "シミュレータ", hardware: "ハードウェア", deepDives: "詳細レポート・SVG", mathLab: "数式ラボ", benchmarks: "ベンチマーク", autopsies: "失敗解剖" },
      suite: { overview: "統合観測所 (4-Zoom)", deepseek: "DeepSeek 748.5B シミュ ↗", qwen4: "Qwen4 1M X-Ray ↗", muse: "Muse 45科目 KMMLU ↗" },
      obs: {
        title: "Tenstorrent QuietBox Blackhole (QB2)",
        tocMetaTitle: "検証済みシリコン構成",
        metaHw: "ハードウェア",
        metaHost: "ホスト",
        metaFabric: "インターコネクト",
        hwDocLink: "6層ハードウェア MD ↗",
        mathDocLink: "数学・工学ガイド MD ↗",
        linkDs: "DeepSeek 748.5B レポート →",
        linkQwen: "Qwen4 1M X-Ray →",
        linkMuse: "Muse 45科目 KMMLU →",
        openFullDs: "DeepSeek 詳細レポートを開く →",
        canvasHint: "キャンバス上のハードウェアブロックをクリックすると詳細仕様と数式が表示されます。"
      },
      zoom: {
        z0: "L0 · シャーシ・液冷・電源",
        z1: "L1 · 4ダイ & 4モデルフロー",
        z2: "L2 · 17×12 NoC ダイ",
        z3: "L3 · Tensix 5-RISC-V",
        ds: "DS 748.5B · 6ステージ"
      },
      dd: {
        heading: "インタラクティブ詳細レポート & シリコン SVG 図表",
        openCta: "詳細レポートを開く →",
        dsTitle: "DeepSeek-V4.1-Flash 748.5B 完全解剖",
        dsDesc: "6ステージ・ハードウェアシミュレータ、128 GiB GDDR6 + 256 GB DDR5 配置図、7つの失敗解剖と SmartQueue。",
        qwenTitle: "Qwen4-35B-A3B tt-lab 1M プリフィル X-Ray",
        qwenDesc: "1M ステージ別プロファイル探索機、線形/対数スケーリング SVG、SFPU strip_max＋512 最小ヒープ図解。",
        museTitle: "Muse-Glimmer-1.5 45科目 KMMLU マトリクス",
        museDesc: "BF16 vs GSQ-RCO vs lm_head BFP8 vs BFP4 精度・速度グラフと 45 科目検索・フィルタ対応表。",
        svgGalleryTitle: "検証済みアーキテクチャ・スケーリング SVG チャート",
        svg1: "128 GiB GDDR6 + 256 GB DDR5 常駐マップ（15,744 専門家・CPU 0）",
        svg2: "直列 PP=4 バブル（14.85）対 Virtual 1-GPU TP=4（116.2 / 150.9 tok/s）",
        svg3: "1K → 1M 長文コンテキスト プリフィル・デコード推移",
        svg4: "ベアメタル主要マイルストーンの試行錯誤から突破口まで"
      },
      ctrl: { play: "再生", pause: "一時停止", step: "+1 ステップ", model: "モデル", stage: "モード", dvfs: "AICLK DVFS", format: "フォーマット", copy: "コピー", copied: "コピー済" },
      badge: { measured: "実測", spec: "公式仕様", derived: "算出" },
      insp: { role: "現在の動作", spec: "検証済み仕様", math: "帯域・数式", note: "工学ゲート", blocks: "クイック選択" },
      hw: {
        heading: "6層物理ハードウェア徹底解剖",
        ledgerTitle: "サブシステム仕様・実測上限台帳",
        thLayer: "層 / サブシステム",
        thSpec: "物理仕様",
        thMeasured: "実測上限",
        thImpact: "ベアメタル工学上の影響",
        inspectCta: "シミュレータで見る →",
        layers: [
          { idx: "L1", zoom: 0, block: "thermal", title: "シャーシ・密閉液冷・1600W PSU", metric: "38 dBA · 46–51°C · 1,300–1,500 W", badge: "measured", desc: "デュアル P300c 液冷＋Cooler Master V Platinum 1600 V2。1,300–1,325 MHz 安定、無制限 1,350 MHz で VRM ドロップ。" },
          { idx: "L2", zoom: 1, block: "cpu", title: "ホスト Ryzen 7 9700X・DDR5・4 TB NVMe", metric: "249.3 GiB · 実測 45.3 GB/s 壁", badge: "measured", desc: "Zen 5 8C/16T AVX-512（コア 0–7 対 11–15 分離）。103 GiB Engram、80 GiB FastSlotBuf（22.1 GB/s）、0-VRAM ViT。" },
          { idx: "L3", zoom: 1, block: "pcie", title: "スイッチレス 4× PCIe Gen4 ×4 & BAR", metric: "約 6.0 GB/s/ダイ · 計 24 GB/s", badge: "measured", desc: "4 独立 CPU ルートポート（BAR4 32 GiB）。CPU BAR4 読出禁止（50–150 MB/s）；デバイス DMA と Zero-PCIe で 289× 削減。" },
          { idx: "L4", zoom: 1, block: "eth", title: "2× Blackhole P300c & 400G ETH リング", metric: "8リンク 0-1-2-3-0 · 0.62 µs · 787 GB/s", badge: "measured", desc: "非対称ミラーデュアル ASIC + Samtec ARP6。2.8 KB ERISC1 リレーが BFP8_b（-47%）All-Reduce を <= 27 µs/AR で実行。" },
          { idx: "L5", zoom: 2, block: "tensix", title: "Blackhole TSMC 6nm 17×12 NoC ダイ", metric: "120/140 Tensix · 8-Ch GDDR6 · 16 X280", badge: "spec", desc: "204 タイル二重 2D トーラス NoC。0x108 ハーベスティングで 120 タイル確保（+9%）。64B 整列 & >=4 KiB バースト必須。" },
          { idx: "L6", zoom: 3, block: "fpu", title: "単一 Tensix コア (5 Baby RISC-V)", metric: "1,464 KB L1 · 5.4 TF LoFi · 32L SFPU", badge: "measured", desc: "BRISC/NCRISC/TRISC0-2（RV32IM、スカラ FP 0）。0 サイクル HW BFP2/4/8 アンパッカ＋3×64 KiB 3 重バッファ SFPLUTFP32。" }
        ],
        ledger: [
          ["L1 · 液冷 & PSU", "密閉液冷 + 1600 W V Platinum V2 (C19)", "46–51°C · 1,325 MHz", "450問・1M 連続実行でスロットリング 0；1,350 MHz 無制限で電力ドロップ発生。"],
          ["L2 · ホスト CPU + DDR5", "Ryzen 7 9700X (AVX-512) + 256 GB DDR5-5600", "45.3 GB/s STREAM", "0–7 対 11–15 コア固定；FastSlotBuf 22.1 GB/s で 0.98 GB 1M スロット 69.3 ms 保存。"],
          ["L3 · PCIe 接続", "4× スイッチレス PCIe Gen4 ×4 (BAR4 32G)", "~6.0 GB/s/die (~24 計)", "CPU MMIO 禁止；Muse Zero-PCIe 130→0.45 MB/die；DeepSeek M12 -2.75 TB。"],
          ["L4 · 400G ETH リング", "オンボード + Samtec ARP6, 8リンク (0-1-2-3-0)", "0.62 µs · 787 GB/s", "Muse/tt-lab で BFP8_b(-47%) <= 27 µs/AR；DeepSeek B=1 は OCP 余剰を保護。"],
          ["L5 · 17×12 NoC + GDDR6", "TSMC 6nm, 有効 120 Tensix, 8×4,080 MiB GDDR6", "127.50 GiB · 2,048 GB/s", "BFP2_b 実効 BF16 9.87 TB/s；DeepSeek 15,744 専門家 100% 常駐（CPU 0）。"],
          ["L6 · Tensix 5-RISC-V", "5 RV32IM + 1,464 KB L1 + HW アンパッカ + FPU + SFPU", "ピーク 2,592 TF LoFi", "0 サイクル BFP2/4/8、5 コア TCM-LUT TQ1_75、SFPU strip_max & O_ACC(5.7×)。"]
        ]
      },
      math: {
        heading: "インタラクティブ・ルーフライン／投機デコード／1M ラボ",
        fullGuide: "全 24 数式導出 (MD) ↗",
        rooflineTitle: "Blackhole ルーフライン & Batch-2 投機デコード",
        indexerTitle: "1M コンテキスト O(T²) インデクサ & Prefix キャッシュ",
        lblBpw: "精度 (bpw)",
        lblTopo: "並列トポロジ",
        lblBatch: "バッチ (B)",
        lblDraft: "ドラフト長 (K)",
        lblGamma: "受理率 (γ)",
        lblCtx: "コンテキスト長",
        eqDrawer: "主要数式を表示 (BFP, GSQ-RCO, 棄却サンプリング, Online Softmax, GDN, リング AR)",
        readout: { ai: "算術強度 I(M)", step: "推定 T_step (ms)", tpsUser: "ユーザー当 / 合計 TPS", regime: "領域", cold: "Cold TTFT", warm: "Warm RAM TTFT", speedup: "CPU O(T²) 比" },
        equations: [
          ["ハードウェア BFP 実効ビット幅", "b_{\\text{eff}}(k) = k + \\frac{8}{16} = k + 0.50\\text{ bpw} \\quad (\\text{BFP2: } 2.5,\\; \\text{BFP4: } 4.5,\\; \\text{BFP8: } 8.5)"],
          ["GSQ-RCO バイト当たり感度昇格基準", "\\frac{\\operatorname{tr}(\\Delta W_\\ell(b_1) H_\\ell \\Delta W_\\ell(b_1)^\\top) - \\operatorname{tr}(\\Delta W_\\ell(b_2) H_\\ell \\Delta W_\\ell(b_2)^\\top)}{N_\\ell (b_2 - b_1)/8} > \\lambda"],
          ["ロスレス投機デコード分布恒等式", "\\Pr(\\text{emit } x) = \\min(q(x), p(x)) + \\max(0, p(x)-q(x)) = p(x)"],
          ["Online Softmax (FlashAttention 漸化式)", "\\ell^{(j)} = e^{m^{(j-1)}-m^{(j)}}\\ell^{(j-1)} + \\operatorname{rowsum}(e^{S^{(j)}-m^{(j)}})"],
          ["Qwen4 Gated Delta Net (O(N) 線形状態)", "S_t = \\alpha_t S_{t-1}(I - \\beta_t k_t k_t^\\top) + \\beta_t v_t k_t^\\top, \\quad o_t = S_t^\\top q_t"],
          ["8 リンク・リング All-Reduce 遅延 (BFP8 -47%)", "T_{\\text{AR}}(M) = 2(p-1)\\alpha + 2\\frac{p-1}{p}\\frac{0.53\\,M_{\\text{BF16}}}{B_{\\text{link}}}"]
        ]
      },
      bench: {
        heading: "検証済みシリコンベンチマーク & Hugging Face カタログ",
        all: "全モデル",
        thModel: "モデル", thEngine: "エンジン / プリセット", thMem: "ダイ毎メモリ", thDecode: "デコード / ピーク", thPrefill: "プリフィル / TTFT", thGate: "品質・ゲート",
        hfHeading: "公開 QB2 パッケージ 8 種 (huggingface.co/yunsooJ)",
        receiptsSuffix: "JSON レシート"
      },
      autopsy: {
        heading: "シリコン失敗解剖 & ベアメタル安全不変条件",
        gatesHeading: "必須ベアメタルファームウェア安全ゲート 7 項目",
        lblSym: "症状", lblCause: "ハードウェア原因", lblFix: "ブレークスルー",
        items: [
          { title: "DeepSeek: BAR4 MMIO & 72 スレッドスピン崩壊", delta: "0.92 → 116.2 tok/s", sym: "動的 BAR4 昇格＋スピンが純 CPU(3.49) より遅い 0.92 tok/s に失速。", cause: "ホスト CPU の BAR4 読出が 50–150 MB/s（18 ms ストール）に低下し 8 コアで競合。", fix: "CPU BAR4 読出禁止、コア 0–7 対 11–15 固定、15,744 専門家を対称 TP=4 GDDR6 へ 100% 常駐。" },
          { title: "DeepSeek: 直列 PP=4 の 75% バブル", delta: "14.85 → 85.1 → 116.2", sym: "100% GDDR6 常駐でも B=1 が 14.85 tok/s、1K TTFT が 143.09 s に頭打ち。", cause: "PP=4 では常に 4 基中 1 基（120/480 コア）しか稼働しない。", fix: "Virtual 1-GPU 対称 TP=4 で全 480 コア・2,048 GB/s を同時稼働。" },
          { title: "DeepSeek: 2.75 TB PCIe 往復 & O(T²) CPU インデクサ", delta: "4,600s → 1,121s (1M)", sym: "CPU index_score が 3.96× 増大し Q/O が PCIe Gen4 ×4 を往復。", cause: "L2/L8/L14 が 6,755 TFLOPs；分離実行で 2.75 TB の PCIe 転送が発生。", fix: "M10c BFP8_K オンチップ（73.1 TFLOP/s = 26.3×）＋M12 Zero-PCIe チェーン（13.56 ms/L, 98.2% 稼働）。" },
          { title: "Muse-Glimmer: 層毎 PCIe 往復（ステップの 78%）", delta: "52.9ms → 12.5ms", sym: "DRAM 下限 9.0 ms にもかかわらず Turbo V2 B=2 が 222.6 tok/s で飽和。", cause: "ホスト仲介ループが 1 ステップ約 130 MB/die（~22 ms）を往復。", fix: "単一ドアベル 52L+5L＋8 リンク BFP8_b ETH リングで PCIe 289× 削減（0.45 MB/die）→ 809.5 / 1,078.4 tok/s。" },
          { title: "Muse-Glimmer: ゼロ二重量子化 & lm_head A/B", delta: "KMMLU CoT 77.78%", sym: "4 ビット GGUF 再量子化で誤差累積；lm_head 精度影響が未検証。", cause: "二重量子化分散が σ₁² + σ₂² として加算。", fix: "オリジナル BF16 から RCO 順位で直接パック（orig_rco_hq 5.51 GB/die: 77.78% 対 BF16 76.00%；BFP8 A/B 77.56% 同等）。" },
          { title: "Qwen4 1M: 480 スレッド sync_bar 直列化", delta: "229s → 58.35s Cold", sym: "DRAM(2.68 s)・FPU(10.63 s) は高速なのに qsa_idx に 82.05 s 消費。", cause: "480 RV32 スレッドの quickselect(1024) 遅延が 32 ストリップ毎に直列化（43.85 s）。", fix: "SFPU strip_max（89.6% スキップ）＋512 最小ヒープ（2.57 s）＋7,680 均等チャンク＋1,325 MHz DVFS。" },
          { title: "SmartQueue: アンカー fast_lcp 偽陽性検知", delta: "対話 19.3–21.8×", sym: "S4a ゲートでトークン 23 分岐の 65K ペアが P0 誤判定された不具合を検知。", cause: "4K 境界サンプリングが位置 23 を読み飛ばしたため。", fix: "厳密倍増チャンク LCP（64→16384＋二分探索）＋無浪費 kv_only=1 で 5 名が 256K より 354 s 先行完了。" },
          { title: "MiniMax-H3 DiT: 115 GB OOM & HiFi4 計算壁", delta: "76.9s → 48.89s (-37%)", sym: "公式 4 モデル構成が 115 GB キャッシュ・Warm 76.9 s / Cold 105.5 s を要した。", cause: "全層高精度 DiT 線形と未退避 VAE が余剰メモリを圧迫。", fix: "Arm I 選択的 LoFi Linear＋HiFi2 SDPA（PSNR 34.23 dB）＋スマート VAE 退避（75.7 GB, 739f ゼロ OOM）。" }
        ],
        gates: [
          ["FORBIDDEN_FP_INSN=0", "ファームウェア ELF 内のスカラ RV32F 命令 0 件；RV32IM トラップ防止。"],
          ["ARC_SCRATCH_ZERO", "[0x10, 0x20) ARC 領域と CSR 0x7c0 を保護し熱制御ロックアップを防止。"],
          ["check_stack.py", "BRISC < 7,168 B, TRISC < 1,024 B, 全 4 ダイでカナリア異常 0/480。"],
          ["SYS-1419 >= 4 KiB", "64B 整列、noc_reads_landed バリア、>=4 KiB GDDR6 バースト強制。"],
          ["DVFS <= 1,325 MHz", "持続 46–51°C（--max-temp 85）；1,350 MHz 電力ドロップ回避。"],
          ["tt-smi -r 0,1,2,3", "ベアメタル ↔ tt-metal/vLLM 切替時の 4 ダイリセット必須。"],
          ["64/64 ロスレスゲート", "グリーディ投機一致、ETH 再訓練 0 回、JSON レシート永続保存。"]
        ]
      },
      footer: { license: "文書・シミュレータ・レシート: Apache-2.0。参照モデルは各アップストリームライセンスに従います。" }
    },

    zh: {
      docHw: DOC_BASE + "i18n/zh/qb2-complete-hardware-analysis.md",
      docMath: DOC_BASE + "i18n/zh/math_and_engineering_guide.md",
      skip: "跳转到仿真器",
      nav: { observatory: "仿真器", hardware: "硬件解剖", deepDives: "深度报告 · SVG", mathLab: "数学实验室", benchmarks: "基准测试", autopsies: "故障复盘" },
      suite: { overview: "综合观测台 (4-Zoom)", deepseek: "DeepSeek 748.5B 仿真 ↗", qwen4: "Qwen4 1M X-Ray ↗", muse: "Muse 45科 KMMLU ↗" },
      obs: {
        title: "Tenstorrent QuietBox Blackhole (QB2)",
        tocMetaTitle: "已验证硅片系统",
        metaHw: "硬件",
        metaHost: "主机",
        metaFabric: "互联",
        hwDocLink: "6 层硬件文档 MD ↗",
        mathDocLink: "数学与工程指南 MD ↗",
        linkDs: "DeepSeek 748.5B 报告 →",
        linkQwen: "Qwen4 1M X-Ray →",
        linkMuse: "Muse 45 科 KMMLU →",
        openFullDs: "打开 DeepSeek 完整报告 →",
        canvasHint: "点击画布中的任意硬件模块，可在右侧检查实测规格与公式。"
      },
      zoom: {
        z0: "L0 · 机箱 · 液冷 · 供电",
        z1: "L1 · 4 芯片 & 4 模型流",
        z2: "L2 · 17×12 NoC 芯片",
        z3: "L3 · Tensix 5-RISC-V",
        ds: "DS 748.5B · 6 阶段仿真"
      },
      dd: {
        heading: "交互式深度专题报告与硅片 SVG 架构图",
        openCta: "打开交互报告 →",
        dsTitle: "DeepSeek-V4.1-Flash 748.5B 深度拆解",
        dsDesc: "6 阶段硬件映射仿真器、128 GiB GDDR6 + 256 GB DDR5 内存映射、7 项故障复盘与 SmartQueue 抢占调度。",
        qwenTitle: "Qwen4-35B-A3B tt-lab 1M 预填充 X-Ray",
        qwenDesc: "1M 上下文阶段耗时探索器、线性/对数缩放 SVG、SFPU strip_max + 512 最小堆固件图与配置切换器。",
        museTitle: "Muse-Glimmer-1.5 45 科 KMMLU 评测矩阵",
        museDesc: "原始 BF16 对比 GSQ-RCO、lm_head BFP8、BFP4 精度与吞吐柱状图及可检索 45 学科成绩表。",
        svgGalleryTitle: "实测架构与扩展曲线 SVG 图表（自动切换 EN / KO）",
        svg1: "128 GiB GDDR6 + 256 GB DDR5 驻留图（15,744 专家 · 零 CPU 卸载）",
        svg2: "串行 PP=4 气泡（14.85）对比 Virtual 1-GPU TP=4（116.2 / 150.9 tok/s）",
        svg3: "1K → 1M 长上下文预填充与解码扩展曲线",
        svg4: "裸机里程碑试错到性能突破演进曲线"
      },
      ctrl: { play: "播放", pause: "暂停", step: "+1 步", model: "模型", stage: "模式", dvfs: "AICLK DVFS", format: "格式", copy: "复制", copied: "已复制" },
      badge: { measured: "实测", spec: "官方规格", derived: "推导" },
      insp: { role: "当前行为", spec: "已验证规格", math: "带宽 / 公式", note: "工程门控", blocks: "快速切换" },
      hw: {
        heading: "全栈 6 层物理硬件深度解剖",
        ledgerTitle: "子系统规格与实测瓶颈台账",
        thLayer: "层级 / 子系统",
        thSpec: "物理硬件规格",
        thMeasured: "实测上限",
        thImpact: "裸机工程影响",
        inspectCta: "在仿真器中查看 →",
        layers: [
          { idx: "L1", zoom: 0, block: "thermal", title: "机箱 · 闭环液冷 · 1600W 电源", metric: "38 dBA · 46–51°C · 1,300–1,500 W", badge: "measured", desc: "双 P300c 液冷冷头 + Cooler Master V Platinum 1600 V2。1,300–1,325 MHz 稳定运行；无上限 1,350 MHz 触发 VRM 跌落。" },
          { idx: "L2", zoom: 1, block: "cpu", title: "主机 Ryzen 7 9700X · DDR5 · 4 TB NVMe", metric: "249.3 GiB · 实测 45.3 GB/s 墙", badge: "measured", desc: "Zen 5 8C/16T AVX-512（绑定 0–7 对比 11–15）。承载 103 GiB Engram、80 GiB FastSlotBuf（22.1 GB/s）与 0-VRAM ViT。" },
          { idx: "L3", zoom: 1, block: "pcie", title: "无交换机 4× PCIe Gen4 ×4 与 BAR", metric: "单芯 ~6.0 GB/s · 聚合 ~24 GB/s", badge: "measured", desc: "4 路独立 CPU 根端口（BAR4 32 GiB）。禁用主机 BAR4 直读（50–150 MB/s）；设备 DMA 与 Zero-PCIe 削减流量 289×。" },
          { idx: "L4", zoom: 1, block: "eth", title: "2× Blackhole P300c 与 400G ETH 环", metric: "8 链路 0-1-2-3-0 · 0.62 µs · 787 GB/s", badge: "measured", desc: "非对称镜像双芯 + Samtec ARP6 桥接。2.8 KB ERISC1 中继执行 BFP8_b（-47%）All-Reduce <= 27 µs/AR。" },
          { idx: "L5", zoom: 2, block: "tensix", title: "Blackhole TSMC 6nm 17×12 NoC", metric: "120/140 Tensix · 8 通道 GDDR6 · 16 X280", badge: "spec", desc: "204-Tile 双 2D 环形 NoC。动态读取 0x108 解锁 120 核心（比 tt-metal 多 +9%）。需 64B 对齐与 >=4 KiB 突发。" },
          { idx: "L6", zoom: 3, block: "fpu", title: "单 Tensix 核心 (5 Baby RISC-V)", metric: "1,464 KB L1 · 5.4 TF LoFi · 32L SFPU", badge: "measured", desc: "BRISC/NCRISC/TRISC0-2（RV32IM，零标量 FP）。0 周期硬件 BFP2/4/8 解包器 + 3×64 KiB 三缓冲 SFPLUTFP32。" }
        ],
        ledger: [
          ["L1 · 液冷与电源", "闭环液冷 + 1600 W V Platinum V2 (C19)", "46–51°C · 1,325 MHz", "450 题与 1M 持续零降频；无上限 1,350 MHz 触发 P300c 压降挂起。"],
          ["L2 · 主机 CPU + DDR5", "Ryzen 7 9700X (AVX-512) + 256 GB DDR5-5600", "45.3 GB/s STREAM", "0–7 对比 11–15 绑核；FastSlotBuf 22.1 GB/s 仅 69.3 ms 保存 0.98 GB 1M 槽位。"],
          ["L3 · PCIe 互联", "4× 无交换机 PCIe Gen4 ×4 (BAR4 32G)", "~6.0 GB/s/芯 (~24 聚合)", "严禁 CPU MMIO 读取；Muse Zero-PCIe 130→0.45 MB/die；DeepSeek M12 -2.75 TB。"],
          ["L4 · 400G ETH 环网", "PCB 直连 + Samtec ARP6, 8 链路 (0-1-2-3-0)", "0.62 µs · 787 GB/s", "Muse/tt-lab BFP8_b(-47%) 环 AR <= 27 µs/AR；DeepSeek B=1 保留 OCP 余量。"],
          ["L5 · 17×12 NoC + GDDR6", "TSMC 6nm, 120 启用 Tensix, 8×4,080 MiB GDDR6", "127.50 GiB · 2,048 GB/s", "BFP2_b 有效 BF16 9.87 TB/s；DeepSeek 15,744 专家 100% 驻留（CPU 0）。"],
          ["L6 · Tensix 5-RISC-V", "5 RV32IM + 1,464 KB L1 + 硬件解包 + FPU + SFPU", "峰值 2,592 TF LoFi", "0 周期 BFP2/4/8、5 核 TCM-LUT TQ1_75、SFPU strip_max 与 O_ACC(5.7×)。"]
        ]
      },
      math: {
        heading: "交互式 Roofline · 投机解码 · 1M 索引实验室",
        fullGuide: "全部 24 项数学推导 (MD) ↗",
        rooflineTitle: "Blackhole Roofline 与 Batch-2 投机解码",
        indexerTitle: "1M 上下文 O(T²) 索引器与 Prefix 缓存曲线",
        lblBpw: "量化精度 (bpw)",
        lblTopo: "并行拓扑",
        lblBatch: "并发批 (B)",
        lblDraft: "草稿长度 (K)",
        lblGamma: "接受率 (γ)",
        lblCtx: "提示词上下文长度",
        eqDrawer: "展开核心数学公式 (BFP, GSQ-RCO, 拒绝采样, Online Softmax, GDN, 环形 AR)",
        readout: { ai: "算术强度 I(M)", step: "预计 T_step (ms)", tpsUser: "单用户 / 总 TPS", regime: "区间", cold: "Cold TTFT", warm: "Warm RAM TTFT", speedup: "相对 CPU O(T²)" },
        equations: [
          ["硬件 BFP 有效位宽", "b_{\\text{eff}}(k) = k + \\frac{8}{16} = k + 0.50\\text{ bpw} \\quad (\\text{BFP2: } 2.5,\\; \\text{BFP4: } 4.5,\\; \\text{BFP8: } 8.5)"],
          ["GSQ-RCO 单位字节敏感度提升准则", "\\frac{\\operatorname{tr}(\\Delta W_\\ell(b_1) H_\\ell \\Delta W_\\ell(b_1)^\\top) - \\operatorname{tr}(\\Delta W_\\ell(b_2) H_\\ell \\Delta W_\\ell(b_2)^\\top)}{N_\\ell (b_2 - b_1)/8} > \\lambda"],
          ["无损投机解码分布恒等式", "\\Pr(\\text{emit } x) = \\min(q(x), p(x)) + \\max(0, p(x)-q(x)) = p(x)"],
          ["Online Softmax (FlashAttention 递推)", "\\ell^{(j)} = e^{m^{(j-1)}-m^{(j)}}\\ell^{(j-1)} + \\operatorname{rowsum}(e^{S^{(j)}-m^{(j)}})"],
          ["Qwen4 Gated Delta Net (O(N) 线性状态)", "S_t = \\alpha_t S_{t-1}(I - \\beta_t k_t k_t^\\top) + \\beta_t v_t k_t^\\top, \\quad o_t = S_t^\\top q_t"],
          ["8 链路环形 All-Reduce 时延 (BFP8 -47%)", "T_{\\text{AR}}(M) = 2(p-1)\\alpha + 2\\frac{p-1}{p}\\frac{0.53\\,M_{\\text{BF16}}}{B_{\\text{link}}}"]
        ]
      },
      bench: {
        heading: "实测硅片基准测试与 Hugging Face 目录",
        all: "全部模型",
        thModel: "模型", thEngine: "引擎 / 预设", thMem: "单芯显存", thDecode: "解码 / 峰值", thPrefill: "预填充 / TTFT", thGate: "质量门控",
        hfHeading: "8 个公开 QB2 仓库 (huggingface.co/yunsooJ)",
        receiptsSuffix: "份 JSON 凭据"
      },
      autopsy: {
        heading: "硅片故障复盘与裸机安全不变量",
        gatesHeading: "7 项强制裸机固件安全门控",
        lblSym: "现象", lblCause: "硬件根因", lblFix: "突破方案",
        items: [
          { title: "DeepSeek: BAR4 MMIO 与 72 线程自旋崩溃", delta: "0.92 → 116.2 tok/s", sym: "动态 BAR4 晋升 + 忙等自旋跌至 0.92 tok/s，慢于纯 CPU（3.49）。", cause: "主机 CPU 经 BAR4 直读跌至 50–150 MB/s（18 ms 卡顿），72 线程挤爆 8 核。", fix: "禁用 CPU BAR4 直读、绑核 0–7 对比 11–15，15,744 专家 100% 驻留对称 TP=4 GDDR6。" },
          { title: "DeepSeek: 串行 PP=4 75% 流水线气泡", delta: "14.85 → 85.1 → 116.2", sym: "100% 驻留后 B=1 解码仍卡在 14.85 tok/s，1K TTFT 达 143.09 s。", cause: "PP=4 下任意时刻仅 1/4 芯片（120/480 核）工作。", fix: "Virtual 1-GPU 对称 TP=4 同时调动全部 480 Tensix 核心与 2,048 GB/s。" },
          { title: "DeepSeek: 2.75 TB PCIe 往返与 O(T²) CPU 索引", delta: "4,600s → 1,121s (1M)", sym: "CPU index_score 呈 3.96× 二次增长且 Q/O 往返 PCIe Gen4 ×4。", cause: "L2/L8/L14 占 6,755 TFLOPs；拆分算子耗费 2.75 TB PCIe 流量。", fix: "M10c BFP8_K 片上索引（73.1 TFLOP/s = 26.3×）+ M12 Zero-PCIe 原地链（13.56 ms/L, 98.2% 利用率）。" },
          { title: "Muse-Glimmer: 逐层 PCIe 往返（占步长 78%）", delta: "52.9ms → 12.5ms", sym: "虽 DRAM 下限仅 9.0 ms，Turbo V2 B=2 仍止步 222.6 tok/s。", cause: "主机调度逐层往返约 130 MB/die（~22 ms）。", fix: "单门铃 52L+5L 片上闭环 + 8 链路 BFP8_b ETH 环将 PCIe 缩减 289×（0.45 MB/die）→ 809.5 / 1,078.4 tok/s。" },
          { title: "Muse-Glimmer: 零双重量化与 lm_head A/B", delta: "KMMLU CoT 77.78%", sym: "4-bit GGUF 再量化叠加噪声；lm_head 精度影响未实测。", cause: "双重量化误差方差叠加为 σ₁² + σ₂²。", fix: "按 RCO 排序从原始 BF16 直接打包（orig_rco_hq 5.51 GB/die：77.78% vs BF16 76.00%；BFP8 A/B 77.56% 持平）。" },
          { title: "Qwen4 1M: 480 线程 sync_bar 长尾串行", delta: "229s → 58.35s Cold", sym: "DRAM（2.68 s）与 FPU（10.63 s）极快，qsa_idx 却耗时 82.05 s。", cause: "480 个 RV32 线程随机触发 quickselect(1024) 并在 32 条带处全局同步（43.85 s）。", fix: "SFPU strip_max（跳过 89.6%）+ 512 最小堆（2.57 s）+ 7,680 均衡分块 + 1,325 MHz DVFS。" },
          { title: "SmartQueue: 锚点采样 fast_lcp 误报拦截", delta: "交互提速 19.3–21.8×", sym: "S4a 门控捕获第 23 token 分叉的 65K 请求对被误判为 P0 命中。", cause: "4K 边界锚点采样跳过了偏移 23。", fix: "数学精确倍增块 LCP（64→16384 + 二分）+ 零浪费 kv_only=1 切片，5 名用户领先 256K 批量 354 s 完成。" },
          { title: "MiniMax-H3 DiT: 115 GB OOM 与 HiFi4 算力墙", delta: "76.9s → 48.89s (-37%)", sym: "官方 4 模型方案需 115 GB 缓存与 76.9 s 热 / 105.5 s 冷时延。", cause: "全层高精度 DiT 线性投影与未淘汰 VAE 耗尽显存余量。", fix: "Arm I 选择性 LoFi Linear + HiFi2 SDPA（PSNR 34.23 dB）+ 智能 VAE 淘汰（75.7 GB, 739f 零 OOM）。" }
        ],
        gates: [
          ["FORBIDDEN_FP_INSN=0", "固件 ELF 中零标量 RV32F 指令，避免 RV32IM 核未捕获异常。"],
          ["ARC_SCRATCH_ZERO", "保护 [0x10, 0x20) ARC 温控区与 CSR 0x7c0，防止温控死锁。"],
          ["check_stack.py", "BRISC < 7,168 B、TRISC < 1,024 B，4 芯片金丝雀异常 0/480。"],
          ["SYS-1419 >= 4 KiB", "强制 64B 对齐、noc_reads_landed 屏障与 >=4 KiB GDDR6 突发。"],
          ["DVFS <= 1,325 MHz", "持续 46–51°C（--max-temp 85），规避无上限 1,350 MHz 压降挂起。"],
          ["tt-smi -r 0,1,2,3", "裸机与 tt-metal/vLLM 切换前必须 4 芯片复位并等待 2 秒。"],
          ["64/64 无损门控", "贪婪投机逐位一致、零 ETH 重训练并留存原始 JSON 凭据。"]
        ]
      },
      footer: { license: "文档、仿真代码与凭据采用 Apache-2.0；引用模型遵循各自上游许可证。" }
    }
  };
})();
