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
      suite: { overview: "Observatory", deepseek: "DeepSeek 748.5B Sim ↗", qwen4: "Qwen4 1M X-Ray ↗", muse: "Muse 45-Subj KMMLU ↗" },
      obs: {
        title: "Tenstorrent QuietBox Blackhole (QB2)",
        tocMetaTitle: "Verified Silicon System",
        metaHw: "Hardware",
        metaHost: "Host",
        metaFabric: "Fabric",
        hwDocLink: "6-Layer Hardware MD ↗",
        mathDocLink: "Math & Engineering MD ↗",
        linkDs: "DeepSeek 748.5B Report →",
        linkHy4: "Hy4.1-flash 220B →",
        linkQwen: "Qwen4 1M X-Ray →",
        linkQwenGsq: "Qwen4 GSQ-RCO Study →",
        linkMinicpm5: "GSQ-RCO & MiniCPM5 →",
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
        hy4Title: "Hy4.1-flash 220B V3 Dual-Slot 2x256K & B=2x4",
        hy4Desc: "V3 sweet_v3 (93.04 GiB, Dual-Slot 2x256K, 4:1 on-chip Indexer, 350 ms / 1.01 s warm TTFT, 610 ms Vision) + V2 sweet_v2 Matched-32K (100% AIME25 / 96% GPQA) & 42-layer map.",
        qwenTitle: "Qwen4-35B-A3B tt-lab 1M Prefill X-Ray",
        qwenDesc: "Interactive 1M stage breakdown workbench, linear/log context scaling SVG, SFPU strip_max + 512 Min-Heap firmware diagrams, and profile selector.",
        qwenGsqTitle: "Qwen4-35B-A3B Blackhole GSQ-RCO Study",
        qwenGsqDesc: "Interactive 40-layer x 5-module sensitivity heatmap, 30-config Pareto workbench, and Phase C 4x P300c silicon validation with 1-phase FPU & live Korean collapse proof.",
        minicpm5Title: "GSQ-RCO Principles & MiniCPM5 Standalone",
        minicpm5Desc: "Interactive Block-Internal GSQ & 111-group MCKP visualizers, 100% QB2-standalone 4x P300c validation (all 6 real HW formats), and Qwen4 vs MiniCPM5 causal proof.",
        museTitle: "Muse-Glimmer-1.5 45-Subject KMMLU Matrix",
        museDesc: "Original BF16 vs GSQ-RCO vs lm_head BFP8 vs BFP4 accuracy & speed charts, 4-domain breakdown, and searchable 45-subject KMMLU & HARD table.",
        svgGalleryTitle: "Verified Architecture & Scaling SVG Charts (Auto EN / KO)",
        svg1: "128 GiB GDDR6 + 256 GB DDR5 Residency Map (15,744 Experts, 0 CPU Offload)",
        svg2: "Serial PP=4 Bubbles (14.85 tok/s) vs Virtual 1-GPU TP=4 (116.2 / 150.9 tok/s)",
        svg3: "1K → 1M Long-Context Prefill & Decode Scaling Trajectory",
        svg4: "Trial-to-Breakthrough Progression Across Bare-Metal Milestones",
        svg5: "Hy4.1-flash 220B Zero-BFP2 Memory Budget (114.42 / 115 GiB GDDR6 + 63.5B DDR5 Engram)",
        svg6: "Hy4.1-flash Matched-32K (100% AIME25 / 96% GPQA) & Korean KMMLU vs Muse",
        svg7: "Qwen4-35B-A3B 40-Layer Pure-BF16 Sensitivity & Proxy Failure Map",
        svg8: "Qwen4-35B-A3B Quality vs Bitwidth & DFlash Throughput Pareto Frontier",
        svg9: "Phase C Real 4x P300c Validation (R²=0.9995 KL, 511.7 tok/s DFlash-2, 1-Phase FPU & Chip-0 Microbench)",
        svg10: "Blackhole-Native GSQ-RCO Principles: 5-Stage Pipeline, Block-Internal GSQ & MCKP Convex Hull",
        svg11: "100% QB2-Standalone MiniCPM5-15B Real Silicon (R²=0.99992) & Qwen4 vs MiniCPM5 Causal Matrix",
        svg12: "Hy4.1-flash V3 (sweet_v3 93.04 GiB): Dual-Slot 2x256K GDDR6 Budget, Sub-Second Warm TTFT & B=2x4 DFly2.1"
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
        hfHeading: "9 Public QB2 Packages (huggingface.co/yunsooJ)",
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
      nav: { observatory: "시뮬레이터", hardware: "하드웨어", deepDives: "상세 리포트 · SVG", mathLab: "성능 모델링", benchmarks: "벤치마크", autopsies: "장애·병목 분석" },
      suite: { overview: "대시보드", deepseek: "DeepSeek 748.5B ↗", qwen4: "Qwen4 1M ↗", muse: "Muse 45과목 KMMLU ↗" },
      obs: {
        title: "Tenstorrent QuietBox Blackhole (QB2)",
        tocMetaTitle: "실측 대상 시스템",
        metaHw: "하드웨어",
        metaHost: "호스트",
        metaFabric: "인터커넥트",
        hwDocLink: "6계층 하드웨어 문서 ↗",
        mathDocLink: "수학·엔지니어링 문서 ↗",
        linkDs: "DeepSeek 748.5B 리포트 →",
        linkHy4: "Hy4.1-flash 220B →",
        linkQwen: "Qwen4 1M 최적화 리포트 →",
        linkQwenGsq: "Qwen4 GSQ-RCO 연구 →",
        linkMinicpm5: "GSQ-RCO 원리 · MiniCPM5 →",
        linkMuse: "Muse 45과목 KMMLU →",
        openFullDs: "DeepSeek 전체 리포트 보기 →",
        canvasHint: "캔버스의 하드웨어 블록을 클릭하면 오른쪽 패널에서 사양과 수식을 확인할 수 있습니다."
      },
      zoom: {
        z0: "L0 · 섀시 · 수랭 · 전원",
        z1: "L1 · 4칩 & 4모델 동작",
        z2: "L2 · 17×12 NoC 다이",
        z3: "L3 · Tensix 5-RISC-V",
        ds: "DS 748.5B · 6단계 시뮬"
      },
      dd: {
        heading: "상세 기술 리포트 및 아키텍처 다이어그램",
        openCta: "리포트 보기 →",
        dsTitle: "DeepSeek-V4.1-Flash 748.5B 아키텍처 분석",
        dsDesc: "6단계 하드웨어 시뮬레이터, 128 GiB GDDR6 + 256 GB DDR5 메모리 배치, 7가지 핵심 병목 해결 사례와 SmartQueue 선점 스케줄링.",
        hy4Title: "Hy4.1-flash 220B V3 듀얼 2x256K · B=2x4",
        hy4Desc: "V3 sweet_v3(93.04 GiB, 듀얼 2x256K, 온칩 4:1 인덱서, 256K 웜 350 ms/1.01초, 비전 610 ms) + V2 sweet_v2 Matched-32K(AIME25 100%/GPQA 96%) 및 42층 맵.",
        qwenTitle: "Qwen4-35B-A3B tt-lab 1M 프리필 최적화",
        qwenDesc: "1M 구간별 실측 프로파일 탐색기, 선형·로그 스케일링 차트, SFPU strip_max·512 최소 힙 구조도와 프로파일 전환 명령.",
        qwenGsqTitle: "Qwen4-35B-A3B Blackhole GSQ-RCO 연구",
        qwenGsqDesc: "40층 x 5모듈 민감도 히트맵, 30개 파레토 워크벤치, Phase C 4x P300c 실리콘 실측(R²=0.9995, 511.7 tok/s, 1-Phase FPU 및 한국어 붕괴 실증).",
        minicpm5Title: "GSQ-RCO 원리 · MiniCPM5 단독 실측",
        minicpm5Desc: "블록 내부 GSQ·실시간 111그룹 MCKP 시각화, 100% QB2 단독 4x P300c 6종 전 포맷 실측(PPL R²=0.99992), Qwen4 대 MiniCPM5 인과 증명.",
        museTitle: "Muse-Glimmer-1.5 45과목 KMMLU 벤치마크",
        museDesc: "원본 BF16 · GSQ-RCO · lm_head BFP8 · BFP4 정확도와 속도 비교 차트, 4대 도메인 요약, 45과목 검색·필터 표.",
        svgGalleryTitle: "실측 아키텍처 및 스케일링 차트 (한/영 자동 전환)",
        svg1: "128 GiB GDDR6 + 256 GB DDR5 메모리 배치 (전문가 15,744개 · CPU 오프로드 없음)",
        svg2: "직렬 PP=4 파이프라인 유휴 (14.85 tok/s) vs 가상 1-GPU TP=4 (116.2 / 150.9 tok/s)",
        svg3: "1K → 1M 장문 컨텍스트 프리필·디코드 성능 추이",
        svg4: "베어메탈 최적화 단계별 성능 개선 추이",
        svg5: "Hy4.1-flash 220B Zero-BFP2 메모리 배치 (114.42 / 115 GiB GDDR6 + 63.5B DDR5 Engram)",
        svg6: "Hy4.1-flash Matched-32K (AIME25 100% / GPQA 96%) 및 한국어 KMMLU 비교",
        svg7: "Qwen4-35B-A3B 40층 순수 BF16 민감도 및 국소 프록시 오류 맵",
        svg8: "Qwen4-35B-A3B 비트폭·DFlash 처리량 대비 품질 파레토 프론티어",
        svg9: "Phase C 4x P300c 실리콘 실측 검증 (R²=0.9995 KL, 511.7 tok/s DFlash-2, 1-Phase FPU)",
        svg10: "Blackhole 네이티브 GSQ-RCO 원리: 5단계 파이프라인 · 블록 내부 GSQ · MCKP 볼록 껍질",
        svg11: "100% QB2 단독 MiniCPM5-15B 실리콘 실측(R²=0.99992) 및 Qwen4 대 MiniCPM5 인과 매트릭스",
        svg12: "Hy4.1-flash V3 (sweet_v3 93.04 GiB): 듀얼 슬롯 2x256K 예산, 1초 미만 웜 TTFT 및 B=2x4 DFly2.1"
      },
      ctrl: { play: "재생", pause: "일시정지", step: "+1 스텝", model: "모델", stage: "모드", dvfs: "AICLK 클럭", format: "포맷", copy: "복사", copied: "복사됨" },
      badge: { measured: "실측", spec: "공식 스펙", derived: "계산치" },
      insp: { role: "동작 상태", spec: "실측 사양", math: "대역폭 · 수식", note: "안전 기준", blocks: "빠른 선택" },
      hw: {
        heading: "6계층 하드웨어 구조",
        ledgerTitle: "서브시스템 사양 및 실측 한계 요약",
        thLayer: "계층 / 서브시스템",
        thSpec: "하드웨어 사양",
        thMeasured: "실측 한계",
        thImpact: "베어메탈 설계 영향",
        inspectCta: "시뮬레이터에서 보기 →",
        layers: [
          { idx: "L1", zoom: 0, block: "thermal", title: "섀시 · 일체형 수랭 · 1600W 전원", metric: "38 dBA · 46–51°C · 1,300–1,500 W", badge: "measured", desc: "듀얼 P300c 수랭 콜드플레이트와 Cooler Master V Platinum 1600 V2 구성. 1,300–1,325 MHz 구간은 안정적이며, 상한 없는 1,350 MHz에서는 VRM 전압 강하가 발생합니다." },
          { idx: "L2", zoom: 1, block: "cpu", title: "호스트 Ryzen 7 9700X · DDR5 · 4 TB NVMe", metric: "249.3 GiB · 실측 45.3 GB/s 한계", badge: "measured", desc: "Zen 5 8코어/16스레드 AVX-512를 코어 0–7과 11–15로 분리 고정했습니다. 103 GiB Engram mmap, 80 GiB FastSlotBuf(22.1 GB/s), 0-VRAM 비전 인코더를 처리합니다." },
          { idx: "L3", zoom: 1, block: "pcie", title: "무스위치 4× PCIe Gen4 ×4 & BAR 매핑", metric: "칩당 ~6.0 GB/s · 합산 ~24 GB/s", badge: "measured", desc: "CPU 루트 포트 4개에 독립 직결(BAR4 32 GiB). 호스트 CPU의 BAR4 직접 읽기를 금지(50–150 MB/s)하고, 칩 주도 DMA와 Zero-PCIe로 전송량을 289분의 1로 줄였습니다." },
          { idx: "L4", zoom: 1, block: "eth", title: "2× Blackhole P300c & 400G 이더넷 링", metric: "8링크 0-1-2-3-0 · 0.62 µs · 787 GB/s", badge: "measured", desc: "미러 구조 듀얼 ASIC 카드를 Samtec ARP6 케이블로 연결합니다. 2.8 KB ERISC1 릴레이로 BFP8_b(-47%) All-Reduce를 27 µs 이하로 끝냅니다." },
          { idx: "L5", zoom: 2, block: "tensix", title: "Blackhole TSMC 6nm 17×12 NoC 다이", metric: "120/140 Tensix · 8채널 GDDR6 · 16 X280", badge: "spec", desc: "204타일 이중 2D 토러스 NoC 구조입니다. 0x108 동적 하베스팅으로 120타일을 확보해 tt-metal 대비 코어를 9% 더 활용합니다. 64B 정렬과 4 KiB 이상 버스트 전송이 필수입니다." },
          { idx: "L6", zoom: 3, block: "fpu", title: "단일 Tensix 코어 (5 Baby RISC-V)", metric: "1,464 KB L1 · 5.4 TF LoFi · 32레인 SFPU", badge: "measured", desc: "RV32IM 코어 5개(스칼라 FP 미지원) 구성입니다. 0-사이클 하드웨어 BFP2/4/8 언패커와 3×64 KiB 3중 버퍼 SFPLUTFP32 파이프라인으로 연산 지연을 숨깁니다." }
        ],
        ledger: [
          ["L1 · 수랭 & 전원", "일체형 수랭 + 1600 W V Platinum V2 (C19)", "46–51°C · 1,325 MHz", "450문항·1M 연속 부하에서도 열 스로틀링 없음. 무제한 1,350 MHz는 전력 강하로 응답 정지."],
          ["L2 · 호스트 CPU + DDR5", "Ryzen 7 9700X (AVX-512) + 256 GB DDR5-5600", "45.3 GB/s STREAM", "코어 0–7 / 11–15 분리 고정. FastSlotBuf(22.1 GB/s)로 0.98 GB 1M 슬롯을 69.3 ms 만에 저장."],
          ["L3 · PCIe 연결", "4× 무스위치 CPU 루트 포트, PCIe Gen4 ×4 (BAR4 32G)", "칩당 ~6.0 GB/s (합산 ~24)", "CPU MMIO 읽기 금지. Muse Zero-PCIe(130→0.45 MB/칩), DeepSeek M12(-2.75 TB)."],
          ["L4 · 400G 이더넷 링", "온보드 + Samtec ARP6, 8링크/16포트 (0-1-2-3-0)", "0.62 µs · 787 GB/s", "Muse·tt-lab에서 BFP8_b(-47%) 링 AR 27 µs 이하 달성. DeepSeek B=1은 전력 여유(OCP) 우선."],
          ["L5 · 17×12 NoC + GDDR6", "TSMC 6nm, 활성 120 Tensix, 칩당 8×4,080 MiB GDDR6", "127.50 GiB · 2,048 GB/s", "BFP2_b 유효 대역폭 9.87 TB/s. DeepSeek 전문가 15,744개 전량 GDDR6 적재(CPU 미사용)."],
          ["L6 · Tensix 5-RISC-V", "5 RV32IM + 1,464 KB L1 + HW 언패커 + FPU + 32레인 SFPU", "최대 2,592 TF LoFi", "0-사이클 BFP2/4/8, 5코어 TCM-LUT TQ1_75, SFPU strip_max 및 O_ACC(5.7배 가속)."]
        ]
      },
      math: {
        heading: "루프라인 · 투기 디코딩 · 1M 인덱서 시뮬레이터",
        fullGuide: "전체 24개 수식 문서 보기 ↗",
        rooflineTitle: "Blackhole 루프라인 및 Batch-2 투기 디코딩",
        indexerTitle: "1M 컨텍스트 O(T²) 인덱서 및 프리픽스 캐시 추이",
        lblBpw: "정밀도 (bpw)",
        lblTopo: "병렬 구성",
        lblBatch: "배치 크기 (B)",
        lblDraft: "드래프트 길이 (K)",
        lblGamma: "수락률 (γ)",
        lblCtx: "프롬프트 길이",
        eqDrawer: "핵심 수식 보기 (BFP, GSQ-RCO, 기각 샘플링, Online Softmax, GDN, 링 All-Reduce)",
        readout: { ai: "연산 밀도 I(M)", step: "예상 스텝 시간 (ms)", tpsUser: "유저당 / 합산 속도", regime: "병목 구간", cold: "콜드 TTFT", warm: "웜 RAM TTFT", speedup: "CPU O(T²) 대비" },
        equations: [
          ["하드웨어 BFP 실효 비트폭", "b_{\\text{eff}}(k) = k + \\frac{8}{16} = k + 0.50\\text{ bpw} \\quad (\\text{BFP2: } 2.5,\\; \\text{BFP4: } 4.5,\\; \\text{BFP8: } 8.5)"],
          ["GSQ-RCO 바이트당 민감도 상향 기준", "\\frac{\\operatorname{tr}(\\Delta W_\\ell(b_1) H_\\ell \\Delta W_\\ell(b_1)^\\top) - \\operatorname{tr}(\\Delta W_\\ell(b_2) H_\\ell \\Delta W_\\ell(b_2)^\\top)}{N_\\ell (b_2 - b_1)/8} > \\lambda"],
          ["무손실 투기 디코딩 분포 항등식", "\\Pr(\\text{emit } x) = \\min(q(x), p(x)) + \\max(0, p(x)-q(x)) = p(x)"],
          ["Online Softmax (FlashAttention 타일 점화식)", "\\ell^{(j)} = e^{m^{(j-1)}-m^{(j)}}\\ell^{(j-1)} + \\operatorname{rowsum}(e^{S^{(j)}-m^{(j)}})"],
          ["Qwen4 Gated Delta Net (O(N) 선형 상태)", "S_t = \\alpha_t S_{t-1}(I - \\beta_t k_t k_t^\\top) + \\beta_t v_t k_t^\\top, \\quad o_t = S_t^\\top q_t"],
          ["8링크 링 All-Reduce 지연 (BFP8 -47%)", "T_{\\text{AR}}(M) = 2(p-1)\\alpha + 2\\frac{p-1}{p}\\frac{0.53\\,M_{\\text{BF16}}}{B_{\\text{link}}}"]
        ]
      },
      bench: {
        heading: "실측 벤치마크 및 Hugging Face 모델 카탈로그",
        all: "전체 모델",
        thModel: "모델", thEngine: "엔진 / 프리셋", thMem: "칩당 메모리", thDecode: "디코드 / 최대", thPrefill: "프리필 / TTFT", thGate: "품질 · 검증",
        hfHeading: "공개 QB2 패키지 9종 (huggingface.co/yunsooJ)",
        receiptsSuffix: "건 실측 로그"
      },
      autopsy: {
        heading: "주요 병목·장애 분석 및 베어메탈 안전 기준",
        gatesHeading: "베어메탈 펌웨어 필수 안전 기준 7가지",
        lblSym: "현상", lblCause: "근본 원인", lblFix: "해결 방법",
        items: [
          { title: "DeepSeek: BAR4 MMIO 읽기와 72스레드 스핀 락 병목", delta: "0.92 → 116.2 tok/s", sym: "동적 BAR4 승격과 활성 스핀을 켜자 순수 CPU(3.49 tok/s)보다 느린 0.92 tok/s까지 떨어졌습니다.", cause: "호스트 CPU의 BAR4 직접 읽기가 50–150 MB/s(18 ms 지연)로 급락하고, 72개 스레드가 물리 8코어에서 경합했습니다.", fix: "CPU BAR4 읽기를 금지하고 코어 0–7과 11–15를 분리 고정한 뒤, 전문가 15,744개 전량을 대칭 TP=4 GDDR6에 상주시켰습니다." },
          { title: "DeepSeek: 직렬 PP=4의 75% 파이프라인 유휴 구간", delta: "14.85 → 85.1 → 116.2", sym: "전문가 전량을 GDDR6에 올렸는데도 B=1 디코드가 14.85 tok/s, 1K TTFT가 143.09 s에 묶였습니다.", cause: "직렬 PP=4에서는 매 순간 4개 중 1개 칩(120/480 코어)만 일하고 나머지 3개 칩이 대기했습니다.", fix: "가상 1-GPU 대칭 TP=4 구조로 전환해 480개 Tensix 코어와 2,048 GB/s 대역폭을 동시에 활용했습니다." },
          { title: "DeepSeek: 2.75 TB PCIe Q/O 왕복과 O(T²) CPU 인덱서", delta: "4,600s → 1,121s (1M)", sym: "CPU index_score 시간이 256K→512K에서 3.96배 늘어나고 Q/O 중간 텐서가 PCIe Gen4 ×4를 왕복했습니다.", cause: "L2/L8/L14 인덱싱 연산이 6,755 TFLOPs에 달했고, 분리된 wq_b·SA·wo_chain이 총 2.75 TB의 PCIe 전송을 발생시켰습니다.", fix: "M10c BFP8_K 온칩 인덱서(73.1 TFLOP/s, Zen 5 대비 26.3배)와 M12 Zero-PCIe 온칩 체인(13.56 ms/층, 칩 활용률 98.2%)으로 통합했습니다." },
          { title: "Muse-Glimmer: 레이어별 PCIe 왕복 (스텝 시간의 78%)", delta: "52.9ms → 12.5ms", sym: "DRAM 대역폭 하한이 9.0 ms인데도 Turbo V2 베어메탈 B=2 속도가 222.6 tok/s에서 막혔습니다.", cause: "호스트가 레이어마다 개입해 스텝 1회당 칩별로 약 130 MB(~22 ms)를 PCIe Gen4 ×4로 왕복시켰습니다.", fix: "단일 도어벨 52층+5층 온칩 루프와 8링크 BFP8_b 이더넷 링으로 PCIe 전송을 289분의 1(0.45 MB/칩)로 줄여 809.5 / 1,078.4 tok/s를 달성했습니다." },
          { title: "Muse-Glimmer: 이중 양자화 제거 및 lm_head BFP4·BFP8 비교", delta: "KMMLU CoT 77.78%", sym: "이미 양자화된 4비트 GGUF를 다시 패킹하면 오차가 누적되었고, lm_head 정밀도의 실제 영향이 불분명했습니다.", cause: "이중 양자화를 거치면 오차 분산이 σ₁² + σ₂²로 누적됩니다.", fix: "원본 BF16에서 RCO 민감도 순위대로 직접 패킹했습니다(orig_rco_hq 5.51 GB/칩: 77.78% vs BF16 76.00%; lm_head BFP8 A/B 77.56% 동등)." },
          { title: "Qwen4 1M: 480스레드 배리어 대기(sync_bar) 병목", delta: "229s → 58.35s 콜드", sym: "DRAM(2.68 s)과 FPU(10.63 s)는 빨랐지만 qsa_idx 단계에서만 82.05 s가 소요되었습니다.", cause: "480개 RV32 스레드 중 일부가 간헐적으로 호출하는 quickselect(1024) 지연이 매 32스트립 배리어마다 누적(43.85 s)되었습니다.", fix: "SFPU strip_max(89.6% 스킵), 512 최소 힙(sync_bar 2.57 s), 7,680 균등 청크, 1,325 MHz 클럭 제어로 해결했습니다." },
          { title: "SmartQueue: 앵커 샘플링 프리픽스 오탐(False Hit) 차단", delta: "대화형 19.3–21.8배", sym: "S4a 검증에서 23번째 토큰부터 달라지는 65K 요청 쌍이 P0 캐시 히트로 잘못 판정되는 문제를 발견했습니다.", cause: "4K 경계 중심의 샘플링 비교가 중간 23번 위치의 차이를 건너뛰었습니다.", fix: "2배 확장 청크 정밀 LCP(64→16384 + 이진 탐색)와 불필요한 디코더 연산을 뺀 kv_only=1 슬라이싱으로 대화형 사용자 5명의 요청이 256K 대량 작업보다 354 s 먼저 완료되도록 개선했습니다." },
          { title: "MiniMax-H3 DiT: 115 GB 캐시 메모리 부족과 HiFi4 연산 한계", delta: "76.9s → 48.89s (-37%)", sym: "공식 4-모델 파이프라인은 캐시 115 GB가 필요했고 Warm 76.9 s / Cold 105.5 s가 걸렸습니다.", cause: "모든 DiT 선형 레이어를 일괄 고정밀로 돌리고 VAE 메모리를 즉시 해제하지 않아 여유 공간이 부족했습니다.", fix: "Arm I 선택적 LoFi Linear + HiFi2 SDPA(PSNR 34.23 dB), 11×10 타일 조정, 단계별 VAE 메모리 해제로 캐시를 75.7 GB로 줄이고 739프레임 무오류를 달성했습니다." }
        ],
        gates: [
          ["FORBIDDEN_FP_INSN=0", "펌웨어 ELF에 스칼라 RV32F 명령어가 하나도 없어야 합니다(RV32IM 트랩 방지)."],
          ["ARC_SCRATCH_ZERO", "[0x10, 0x20) ARC 열 제어 영역과 CSR 0x7c0을 보호해 온도 제어 멈춤을 막습니다."],
          ["check_stack.py", "BRISC 7,168 B 미만, TRISC 1,024 B 미만과 4개 칩 전체 스택 오류 0/480을 확인합니다."],
          ["SYS-1419 >= 4 KiB", "64B 메모리 정렬, noc_reads_landed 동기화, 4 KiB 이상 GDDR6 버스트 전송을 강제합니다."],
          ["DVFS <= 1,325 MHz", "46–51°C 안정 구간(--max-temp 85)을 유지해 1,350 MHz 전력 강하 정지를 피합니다."],
          ["tt-smi -r 0,1,2,3", "베어메탈과 tt-metal/vLLM 런타임을 오갈 때 4칩 리셋 후 2초 대기가 필수입니다."],
          ["64/64 무손실 게이트", "그리디 투기 디코딩 비트 일치, ETH 재연결 0회, 원본 JSON 실측 로그 보관을 요구합니다."]
        ]
      },
      footer: { license: "문서·시뮬레이터 코드·실측 로그: Apache-2.0. 참조 모델은 각 업스트림 라이선스를 따릅니다." }
    },

    ja: {
      docHw: DOC_BASE + "i18n/ja/qb2-complete-hardware-analysis.md",
      docMath: DOC_BASE + "i18n/ja/math_and_engineering_guide.md",
      skip: "シミュレータへ移動",
      nav: { observatory: "シミュレータ", hardware: "ハードウェア", deepDives: "詳細レポート・SVG", mathLab: "数式ラボ", benchmarks: "ベンチマーク", autopsies: "失敗解剖" },
      suite: { overview: "統合観測所", deepseek: "DeepSeek 748.5B シミュ ↗", qwen4: "Qwen4 1M X-Ray ↗", muse: "Muse 45科目 KMMLU ↗" },
      obs: {
        title: "Tenstorrent QuietBox Blackhole (QB2)",
        tocMetaTitle: "検証済みシリコン構成",
        metaHw: "ハードウェア",
        metaHost: "ホスト",
        metaFabric: "インターコネクト",
        hwDocLink: "6層ハードウェア MD ↗",
        mathDocLink: "数学・工学ガイド MD ↗",
        linkDs: "DeepSeek 748.5B レポート →",
        linkHy4: "Hy4.1-flash 220B →",
        linkQwen: "Qwen4 1M X-Ray →",
        linkQwenGsq: "Qwen4 GSQ-RCO 研究 →",
        linkMinicpm5: "GSQ-RCO 原理・MiniCPM5 →",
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
        hy4Title: "Hy4.1-flash 220B V3 デュアル 2x256K & B=2x4",
        hy4Desc: "V3 sweet_v3（93.04 GiB・デュアル 2x256K・4:1 インデクサ・256K 350 ms/1.01 s・Vision 610 ms）＋V2 sweet_v2 Matched-32K（AIME25 100%/GPQA 96%）& 42 層マップ。",
        qwenTitle: "Qwen4-35B-A3B tt-lab 1M プリフィル X-Ray",
        qwenDesc: "1M ステージ別プロファイル探索機、線形/対数スケーリング SVG、SFPU strip_max＋512 最小ヒープ図解。",
        qwenGsqTitle: "Qwen4-35B-A3B Blackhole GSQ-RCO 研究",
        qwenGsqDesc: "40層 x 5モジュール感度ヒートマップ、30構成パレート比較ワークベンチ、プロキシ誤順位の実証、Phase C 推奨配分。",
        minicpm5Title: "GSQ-RCO 原理 & MiniCPM5 単独実測",
        minicpm5Desc: "ブロック内 GSQ・111 グループ MCKP ライブ可視化、100% QB2 単独 4x P300c 全 6 形式実測（PPL R²=0.99992）と因果検証。",
        museTitle: "Muse-Glimmer-1.5 45科目 KMMLU マトリクス",
        museDesc: "BF16 vs GSQ-RCO vs lm_head BFP8 vs BFP4 精度・速度グラフと 45 科目検索・フィルタ対応表。",
        svgGalleryTitle: "検証済みアーキテクチャ・スケーリング SVG チャート",
        svg1: "128 GiB GDDR6 + 256 GB DDR5 常駐マップ（15,744 専門家・CPU 0）",
        svg2: "直列 PP=4 バブル（14.85）対 Virtual 1-GPU TP=4（116.2 / 150.9 tok/s）",
        svg3: "1K → 1M 長文コンテキスト プリフィル・デコード推移",
        svg4: "ベアメタル主要マイルストーンの試行錯誤から突破口まで",
        svg5: "Hy4.1-flash 220B Zero-BFP2 メモリ配置（114.42 / 115 GiB GDDR6 + 63.5B DDR5）",
        svg6: "Hy4.1-flash Matched-32K（AIME25 100% / GPQA 96%）& 韓国語 KMMLU 比較",
        svg7: "Qwen4-35B-A3B 40層純 BF16 感度マップとプロキシ誤差",
        svg8: "Qwen4-35B-A3B ビット幅・DFlash 処理量 対 品質パレート境界",
        svg9: "Phase C 実 4x P300c シリコン検証（R²=0.9995 KL・511.7 tok/s DFlash-2・1-Phase FPU）",
        svg10: "Blackhole ネイティブ GSQ-RCO 原理：5 段階パイプライン・ブロック内 GSQ・MCKP 凸包",
        svg11: "100% QB2 単独 MiniCPM5-15B 実シリコン検証（R²=0.99992）と Qwen4 対 MiniCPM5 因果マトリクス",
        svg12: "Hy4.1-flash V3（sweet_v3 93.04 GiB）：デュアル 2x256K 予算・1 秒未満 Warm TTFT・B=2x4 DFly2.1"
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
        hfHeading: "公開 QB2 パッケージ 9 種 (huggingface.co/yunsooJ)",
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
      suite: { overview: "综合观测台", deepseek: "DeepSeek 748.5B 仿真 ↗", qwen4: "Qwen4 1M X-Ray ↗", muse: "Muse 45科 KMMLU ↗" },
      obs: {
        title: "Tenstorrent QuietBox Blackhole (QB2)",
        tocMetaTitle: "已验证硅片系统",
        metaHw: "硬件",
        metaHost: "主机",
        metaFabric: "互联",
        hwDocLink: "6 层硬件文档 MD ↗",
        mathDocLink: "数学与工程指南 MD ↗",
        linkDs: "DeepSeek 748.5B 报告 →",
        linkHy4: "Hy4.1-flash 220B →",
        linkQwen: "Qwen4 1M X-Ray →",
        linkQwenGsq: "Qwen4 GSQ-RCO 研究 →",
        linkMinicpm5: "GSQ-RCO 原理与 MiniCPM5 →",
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
        hy4Title: "Hy4.1-flash 220B V3 双槽 2x256K 与 B=2x4",
        hy4Desc: "V3 sweet_v3（93.04 GiB、双槽 2x256K、片上 4:1 索引、256K 350 ms/1.01 s 热启动、视觉 610 ms）+ V2 sweet_v2 Matched-32K（AIME25 100%/GPQA 96%）与 42 层映射。",
        qwenTitle: "Qwen4-35B-A3B tt-lab 1M 预填充 X-Ray",
        qwenDesc: "1M 上下文阶段耗时探索器、线性/对数缩放 SVG、SFPU strip_max + 512 最小堆固件图与配置切换器。",
        qwenGsqTitle: "Qwen4-35B-A3B Blackhole GSQ-RCO 研究",
        qwenGsqDesc: "40 层 x 5 模块后缀 KL 敏感度热力图、30 组独立帕累托对比台、局部代理失效验证与 Phase C 推荐方案。",
        minicpm5Title: "GSQ-RCO 原理与 MiniCPM5 独立实测",
        minicpm5Desc: "交互式块内 GSQ 与 111 组实时 MCKP 求解器、100% QB2 独立 4x P300c 全 6 格式实硅验证（PPL R²=0.99992）及跨架构因果证明。",
        museTitle: "Muse-Glimmer-1.5 45 科 KMMLU 评测矩阵",
        museDesc: "原始 BF16 对比 GSQ-RCO、lm_head BFP8、BFP4 精度与吞吐柱状图及可检索 45 学科成绩表。",
        svgGalleryTitle: "实测架构与扩展曲线 SVG 图表（自动切换 EN / KO）",
        svg1: "128 GiB GDDR6 + 256 GB DDR5 驻留图（15,744 专家 · 零 CPU 卸载）",
        svg2: "串行 PP=4 气泡（14.85）对比 Virtual 1-GPU TP=4（116.2 / 150.9 tok/s）",
        svg3: "1K → 1M 长上下文预填充与解码扩展曲线",
        svg4: "裸机里程碑试错到性能突破演进曲线",
        svg5: "Hy4.1-flash 220B 零 BFP2 显存预算（114.42 / 115 GiB GDDR6 + 63.5B DDR5）",
        svg6: "Hy4.1-flash Matched-32K（AIME25 100% / GPQA 96%）与韩语 KMMLU 对比",
        svg7: "Qwen4-35B-A3B 40 层纯 BF16 敏感度与局部代理误判图",
        svg8: "Qwen4-35B-A3B 位宽与 DFlash 吞吐-质量帕累托前沿",
        svg9: "Phase C 4x P300c 实硅验证（R²=0.9995 KL、511.7 tok/s DFlash-2、1-Phase FPU）",
        svg10: "Blackhole 原生 GSQ-RCO 原理：5 阶段流水线、块内 GSQ 与 MCKP 凸包",
        svg11: "100% QB2 独立 MiniCPM5-15B 实硅验证（R²=0.99992）与 Qwen4 对比 MiniCPM5 因果矩阵",
        svg12: "Hy4.1-flash V3（sweet_v3 93.04 GiB）：双槽 2x256K 预算、亚秒级热启动与 B=2x4 DFly2.1"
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
        hfHeading: "9 个公开 QB2 仓库 (huggingface.co/yunsooJ)",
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
