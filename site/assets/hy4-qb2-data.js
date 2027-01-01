/* Bilingual (EN / KO) verified silicon dataset for tencent/Hy4.1-flash (220B)
 * on Tenstorrent QuietBox Blackhole (QB2, 4x Blackhole P300c, TP=4 Zero-PCIe + DFly2.1).
 * Every metric is grounded in sanitized JSON receipts under models/hy4.1-flash-220b/receipts/.
 */
(function () {
  "use strict";

  var SPARSE_LAYERS = [0, 1, 5, 9, 13, 17, 21, 25, 29, 33, 37, 41];
  var ENGRAM_LAYERS = [1, 11, 21, 31];

  /* Exact 41-layer MoE precision & cosine table from orig_rco_hq_sweet_v2 pack_manifest.json
   * Tuple: [layerIdx, fmt_gu, fmt_dn, gu_min_cos, dn_min_cos]
   */
  var MOE_LAYERS = [
    [1, "BFP4", "BFP4", 0.99402, 0.99414],
    [2, "BFP4", "BFP4", 0.99420, 0.99420],
    [3, "BFP4", "BFP4", 0.99399, 0.99415],
    [4, "BFP4", "BFP4", 0.99402, 0.99421],
    [5, "BFP4", "BFP4", 0.99415, 0.99419],
    [6, "BFP4", "BFP4", 0.99421, 0.99420],
    [7, "BFP4", "BFP4", 0.99422, 0.99424],
    [8, "BFP4", "BFP4", 0.99424, 0.99425],
    [9, "BFP4", "BFP4", 0.99425, 0.99425],
    [10, "BFP4", "BFP4", 0.99421, 0.99420],
    [11, "BFP4", "BFP4", 0.99420, 0.99418],
    [12, "BFP4", "BFP4", 0.99420, 0.99421],
    [13, "BFP4", "BFP4", 0.99415, 0.99413],
    [14, "BFP4", "BFP4", 0.99418, 0.99418],
    [15, "BFP4", "BFP4", 0.99419, 0.99418],
    [16, "BFP4", "BFP4", 0.99414, 0.99415],
    [17, "BFP4", "BFP4", 0.99416, 0.99417],
    [18, "BFP4", "BFP8", 0.99421, 0.99997],
    [19, "BFP4", "BFP8", 0.99413, 0.99997],
    [20, "BFP4", "BFP8", 0.99412, 0.99997],
    [21, "BFP8", "BFP8", 0.99997, 0.99997],
    [22, "BFP4", "BFP8", 0.99404, 0.99997],
    [23, "BFP4", "BFP8", 0.99396, 0.99997],
    [24, "BFP8", "BFP8", 0.99997, 0.99997],
    [25, "BFP8", "BFP8", 0.99997, 0.99997],
    [26, "BFP4", "BFP8", 0.99406, 0.99997],
    [27, "BFP4", "BFP8", 0.99399, 0.99997],
    [28, "BFP4", "BFP8", 0.99415, 0.99997],
    [29, "BFP4", "BFP8", 0.99412, 0.99997],
    [30, "BFP4", "BFP8", 0.99400, 0.99997],
    [31, "BFP8", "BFP8", 0.99997, 0.99997],
    [32, "BFP4", "BFP8", 0.99418, 0.99997],
    [33, "BFP4", "BFP8", 0.99422, 0.99997],
    [34, "BFP8", "BFP8", 0.99997, 0.99997],
    [35, "BFP4", "BFP8", 0.99423, 0.99997],
    [36, "BFP4", "BFP8", 0.99421, 0.99997],
    [37, "BFP4", "BFP8", 0.99396, 0.99997],
    [38, "BFP4", "BFP8", 0.99420, 0.99997],
    [39, "BFP4", "BFP8", 0.99399, 0.99997],
    [40, "BFP4", "BFP8", 0.99398, 0.99997],
    [41, "BFP8", "BFP8", 0.99997, 0.99997]
  ];

  var ARCH_META = {
    layers: 42,
    sparseLayers: SPARSE_LAYERS,
    engramLayers: ENGRAM_LAYERS,
    moeLayers: MOE_LAYERS,
    routedExperts: 512,
    topK: 16,
    dflyLayers: 5,
    bfp8Tensors: 696,
    bfp4Tensors: 52,
    bfp2Tensors: 0,
    iq3Tensors: 0
  };

  window.HY4_QB2_DATA = {
    arch: ARCH_META,

    en: {
      pageTitle: "Hy4.1-flash 220B on QuietBox 2: Lossless Reasoning & Zero-PCIe Deployment",
      h1: "Hy4.1-flash 220B on QuietBox 2",
      subtitle: "Zero-BFP2 GSQ-RCO packing, Zero-PCIe TP=4 firmware, and bit-exact DFly2.1 speculative decoding across 4 Blackhole P300c chips.",
      meta: [
        "Preset: orig_rco_hq_sweet_v2 (696 BFP8 + 52 BFP4, 0 BFP2)",
        "Footprint: 107.67 GiB weights + 6.75 GiB KV (114.42 / 115 GiB)",
        "Throughput: 85.53 avg / 123.83 peak tok/s (DFly2.1 lossless)",
        "Endurance: 42.01°C peak · 0 ETH retrains · 3,650+ requests"
      ],
      headerLinks: {
        hub: "QuietBox 2 Observatory",
        hf: "Hugging Face Package ↗",
        receipts: "Verified Receipts (GitHub) ↗"
      },
      toc: {
        overview: "Overview & KPIs",
        explorer: "Architecture & Evolution",
        memory: "GDDR6 + DDR5 Memory Map",
        breakthroughs: "Engineering Breakthroughs",
        benchmarks: "Matched-32K & KMMLU",
        longctx: "128K NIAH, Vision & Thermal",
        deploy: "One-Line Serve & Sources"
      },
      tocMeta: {
        title: "Silicon Verification",
        items: [
          "Model: tencent/Hy4.1-flash (220B total, 13B active)",
          "Hardware: 4× Blackhole P300c (480 Tensix, 8-link 400G ETH)",
          "Host RAM: 63.5B Engram mmap (0 MiB GDDR6) + 0-VRAM ViT",
          "Gates: Gate 1-4 PASS · 100% AIME25 · 96% GPQA-Diamond"
        ]
      },
      kpis: [
        {
          label: "Matched-32K Reasoning",
          value: "100.0% / 96.0%",
          tone: "good",
          sub: "AIME25 30/30 (+0.42 pp vs BF16) · GPQA 48/50 (+3.24 pp)"
        },
        {
          label: "Zero-PCIe + DFly2.1",
          value: "85.5 / 123.8 tok/s",
          tone: "accent",
          sub: "Avg / peak decode · 100% bit-identical token IDs (0/5 diff)"
        },
        {
          label: "Zero-BFP2 Budget",
          value: "114.42 / 115 GiB",
          tone: "good",
          sub: "696 BFP8 + 52 BFP4 · 0 BFP2 · 63.5B Engram in DDR5"
        },
        {
          label: "Korean KMMLU Suite",
          value: "70.9% / 73.3%",
          tone: "good",
          sub: "Direct (+5.29 pp vs Muse) · HARD CoT (+6.66 pp vs Muse)"
        }
      ],
      bannerAlt: "Editorial hardware illustration of four Tenstorrent Blackhole P300c dies executing Hy4.1-flash 220B in tensor-parallel mode over an 8-link Ethernet ring with host DDR5 Engram memory.",
      bannerCap: "Four Blackhole P300c dies running 220B parameters as one virtual accelerator: 107.67 GiB of BFP8/BFP4 weights stay resident in GDDR6 while 63.5B Engram tables stream asynchronously from host DDR5.",
      overviewBody: [
        "Deploying a 220-billion-parameter multimodal Mixture-of-Experts model inside a single desktop workstation normally forces either destructive 2-bit quantization or heavy CPU weight offloading. Hy4.1-flash splits cleanly along hardware boundaries: 63.5 billion sparse Engram lookup parameters occupy zero bytes of accelerator memory via asynchronous host DDR5 mmap prefetch, leaving all 115 GiB of usable GDDR6 across four Blackhole P300c dies dedicated to the 42-layer transformer backbone, 512-expert LatentMoE, 5-layer DFly2.1 speculator, and 128K on-chip KV cache.",
        "By packing directly from official BF16 safetensors with zero double-quantization and enforcing a strict BFP4 precision floor (696 BFP8 tensors, 52 BFP4 tensors, zero BFP2 and zero IQ3), the orig_rco_hq_sweet_v2 build achieves zero measurable quantization loss on full-budget reasoning benchmarks: 30/30 (100.0%) on AIME25 and 48/50 (96.0%) on GPQA-Diamond under matched 32K thinking budgets, while sustaining 85.53 avg / 123.83 peak tok/s with bit-exact DFly2.1 speculative decoding."
      ],
      sections: {
        explorer: "Interactive Architecture & Optimization Evolution",
        memory: "Zero-Double-Quant Memory Map (GDDR6 + DDR5)",
        breakthroughs: "Engineering Incident-to-Breakthrough Record",
        benchmarks: "Matched-32K Reasoning & Korean KMMLU Verification",
        longctx: "Long-Context NIAH (4K to 128K), 0-VRAM Vision & Endurance",
        deploy: "One-Line Deployment & Primary Sources"
      },
      explorerUi: {
        modeEvolution: "6-Stage Optimization Timeline",
        modeLayers: "42-Layer Precision & Module Map",
        stageLabel: "Select Optimization Milestone",
        telemetry: ["Decode Speed", "Long-Ctx Slope", "Parity / Gate", "GDDR6 Weights", "Bottleneck Broken"],
        pipelineTitle: "Active Hardware Dataflow",
        layerHint: "Click any of the 42 transformer layers (L00 to L41) to inspect its attention mechanism, 512-expert LatentMoE precision, Engram DDR5 shard hook, and verified packing cosine.",
        legendSparse: "Sparse MLA (12L)",
        legendSwa: "SWA-1024 Ring (30L)",
        legendBfp8: "MoE BFP8/BFP8 (6L + L0 Dense)",
        legendHybrid: "MoE BFP4 gu / BFP8 dn (18L)",
        legendBfp4: "MoE BFP4/BFP4 (17L)",
        legendEngram: "Engram DDR5 Hook (4L)",
        inspFields: {
          attn: "Attention Engine",
          ffn: "FFN / LatentMoE",
          prec: "sweet_v2 Formats",
          cos: "Min Pack Cosine",
          engram: "Host Engram Shard",
          role: "Silicon Role"
        }
      },
      stages: [
        {
          id: "s1",
          short: "Phase 1 Bring-Up",
          badge: "Host TP=4",
          title: "Phase 1: Host-Orchestrated TP=4 Bring-Up",
          tps: "~14 tok/s",
          slope: "PCIe bound",
          gate: "Engram 100% Exact",
          mem: "107.67 GiB",
          fix: "42L Golden Oracle parity & zero-copy Engram",
          activeNodes: ["host", "pcie", "bh"],
          desc: "Validated 4-stream iHC residual mixing, compressed 4:1 IndexPool, LatentMoE SwiGLU clamping (limit=10.0), and bit-exact host DDR5 mmap Engram hashing across layers [1, 11, 21, 31] against the BF16 Golden Oracle."
        },
        {
          id: "s2",
          short: "Zero-PCIe + ETH",
          badge: "8-Link Ring",
          title: "Phase 2: On-Chip Zero-PCIe Loop & 8-Link 400G ETH Ring",
          tps: "47.6 tok/s (B1)",
          slope: "Per-layer fused",
          gate: "0 ETH Retrains",
          mem: "107.67 GiB",
          fix: "Eliminated host layer-dispatch PCIe round-trips",
          activeNodes: ["bh", "eth", "engram"],
          desc: "Moved the 42-layer decode loop onto Blackhole Tensix firmware with custom ERISC1 8-link Ethernet ring All-Reduce (0.62 us hop), overlapping asynchronous CPU Engram lookups ahead of layers 1, 11, 21, and 31."
        },
        {
          id: "s3",
          short: "Turbo + Shared-KV",
          badge: "35x Slope Drop",
          title: "Turbo Pass & Shared-KV Compressed Sparse MLA",
          tps: "47.9 tok/s (B1)",
          slope: "35x lower/tok",
          gate: "Gate 2 PASS",
          mem: "107.67 GiB",
          fix: "Unified KV projection & Phase B overlap fix",
          activeNodes: ["bh", "eth", "kv"],
          desc: "Fused Shared-KV MLA reads across Sparse Attention heads and eliminated an L1 Phase B overlap hazard in multi-tile reduction, cutting long-context decode growth slope by 35x and stabilizing 128K residency."
        },
        {
          id: "s4",
          short: "DFly2.1 Bit-Exact",
          badge: "123.8 Peak",
          title: "Lossless DFly2.1 (block_size=8) Speculative Verification",
          tps: "85.5 / 123.8 tok/s",
          slope: "1.73x-2.38x lift",
          gate: "5/5 Bit-Exact",
          mem: "107.67 GiB",
          fix: "Per-token MLA P_b split + tree-aware Engram",
          activeNodes: ["bh", "eth", "dfly", "engram"],
          desc: "Fixed shared-buffer contention in multi-token speculative MLA verification by splitting per-token P_b slots and wiring tree-aware Engram hashing. Greedy verification matches DFly-OFF token-for-token across all 5 suites (avg tau=3.87, peak 123.83 tok/s)."
        },
        {
          id: "s5",
          short: "SWA-1024 Ring",
          badge: "3.19x CoT Lift",
          title: "SWA-1024 On-Chip Ring Buffer for Long CoT Decoding",
          tps: "80.25 tok/s @ 2K",
          slope: "pos > 1024 wrap",
          gate: "2/2 Wrap Exact",
          mem: "107.67 GiB",
          fix: "Decoupled Zero-PCIe gate from max_tokens",
          activeNodes: ["bh", "eth", "dfly", "kv"],
          desc: "Previously, requesting max_tokens >= 2048 disabled Zero-PCIe even on short prompts. Upgrading the sliding-window buffer to a circular SWA-1024 ring and gating solely on prompt_len < 2048 accelerated long CoT generation 3.19x with 100% bit-exact ring wrap."
        },
        {
          id: "s6",
          short: "Sweet-v2 32K",
          badge: "100% AIME25",
          title: "Zero-BFP2 orig_rco_hq_sweet_v2 & Matched-32K Production",
          tps: "85.5 / 123.8 tok/s",
          slope: "128K Warm 1.77s",
          gate: "Gate 1-4 PASS",
          mem: "114.42 / 115 GiB",
          fix: "Zero BFP2 floor + 0-VRAM SigLIP2 CPU Vision",
          activeNodes: ["bh", "eth", "dfly", "kv", "engram", "vision"],
          desc: "Replaced every remaining BFP2 MoE tensor with BFP4/BFP8 (696 BFP8 + 52 BFP4, 0 BFP2), recovering parity and delivering 100.0% AIME25, 96.0% GPQA-Diamond, 97.99% ARC-Challenge, 73.33% KMMLU-HARD CoT, and 0.0 MiB VRAM CPU Vision."
        }
      ],
      pipelineNodes: [
        { id: "host", label: "Ryzen 7 9700X", sub: "Tokenize · iHC · Slot Pool" },
        { id: "engram", label: "DDR5 Engram mmap", sub: "63.5B BF16 · 0 MiB GDDR6" },
        { id: "vision", label: "0-VRAM ViT CPU", sub: "SigLIP2 · 1.35s TTFT" },
        { id: "pcie", label: "4x PCIe Gen4 x4", sub: "Doorbell & Prefill DMA" },
        { id: "bh", label: "4x Blackhole P300c", sub: "480 Tensix · 107.67 GiB" },
        { id: "eth", label: "8-Link 400G ETH", sub: "0.62 us Ring All-Reduce" },
        { id: "kv", label: "128K On-Chip KV", sub: "6.75 GiB · SWA-1024 + MLA" },
        { id: "dfly", label: "5L DFly2.1 Draft", sub: "block=8 · Bit-Exact" }
      ],
      memoryIntro: "Hy4.1-flash separates massive lookup knowledge from dense reasoning weights. Every single accelerator weight is packed directly from official BF16 safetensors with 64-byte strip alignment and zero double-quantization, leaving 0.58 GiB of clean headroom below the 115.0 GiB GDDR6 ceiling even with a full 128K on-chip KV reservation.",
      memorySvgCap: "GDDR6 (114.42 / 115.0 GiB across 4 Blackhole P300c dies) and Host DDR5 (63.5B Engram + 0-VRAM Vision + Conversation Slot Pool) residency budget.",
      memoryHeaders: ["Subsystem / Tensor Class", "Device & Tier", "Precision", "Footprint", "Verification Gate"],
      memoryRows: [
        ["Attention, IndexPool, Routers, Shared Experts, Embeddings, lm_head, 5L DFly2.1", "4x Blackhole GDDR6", "BFP8 (696 tensors)", "Included in 107.67 GiB", "Min cos 0.999958 · 0 align errors"],
        ["Deep & Critical LatentMoE (L18-L41 dn, L21/24/25/31/34/41 gu+dn)", "4x Blackhole GDDR6", "BFP8 (Zero BFP2)", "24 dn + 6 gu layers", "Avg cos 0.999972 · 0 downgrades"],
        ["Early/Mid LatentMoE (L1-L17 gu+dn, remaining L18-L40 gu)", "4x Blackhole GDDR6", "BFP4 (52 tensors)", "26.92 GiB/chip total", "Min cos 0.993958 · 0 IQ3 / 0 BFP2"],
        ["128K On-Chip Sparse MLA + SWA-1024 KV Cache", "4x Blackhole GDDR6", "Compressed Latent KV", "6.75 GiB (1.69 GiB/chip)", "114.42 / 115.0 GiB (0.58 GiB free)"],
        ["4 Engram Lookup Shards (L1, L11, L21, L31 · 660M rows)", "Host DDR5 (mmap)", "Original BF16", "63.5B params · 0 MiB VRAM", "Hash 100% bit-exact · cos > 0.9999"],
        ["SigLIP2 Vision Tower + Multi-Turn Conversation Slot Pool", "Host Zen 5 + DDR5", "BF16 / Fast RAM Pool", "0.0 MiB GDDR6", "Vision OCR PASS · 128K Warm 1.77s"]
      ],
      breakthroughIntro: "Six real bare-metal incidents encountered during bring-up and how each was resolved with measurable, receipt-backed fixes.",
      breakthroughLabels: { sym: "Symptom", cause: "Root Cause", fix: "Verified Resolution" },
      breakthroughs: [
        {
          title: "Eliminating BFP2 Restored Reasoning Fidelity Without Exceeding 115 GiB",
          delta: "0 BFP2 · L41 cos 0.967 -> 0.985",
          sym: "The initial orig_rco_hq_sweet baseline placed BFP2 on select MoE layers, pulling final-layer hidden cosine down to 0.9669 on en_math and 0.9802 on ko_capital.",
          cause: "2-bit quantization variance accumulates across 41 routed LatentMoE layers and perturbs the 4-stream iHC residual mixing and Engram gating at Layer 21.",
          fix: "Re-budgeted orig_rco_hq_sweet_v2 to a strict BFP4 floor (696 BFP8 + 52 BFP4, 0 BFP2, 0 IQ3) at 107.67 GiB weights + 6.75 GiB KV = 114.42 / 115.0 GiB. ko_capital cleared 0.99 parity, Engram L1/11/21/31 exceeded 0.9999, and full-budget AIME25 reached 100.0%."
        },
        {
          title: "Turbo Pass & Shared-KV MLA Cut Long-Context Decode Slope 35x",
          delta: "35x slope drop · 47.9 tok/s B1",
          sym: "Early on-chip MLA kernels showed steep per-token decode slowdown as context grew and tripped an L1 buffer overlap artifact during multi-tile reduction.",
          cause: "Redundant KV decompression per attention head saturated DRAM reads while Phase B reduction overlapped an active L1 scratch region.",
          fix: "Fused Shared-KV decompression across query heads and isolated Phase B L1 staging buffers. Gate 2 turbo + shared-KV receipts passed with 0 stack canary errors across all 480 Tensix cores."
        },
        {
          title: "Zero-Trap Bare-Metal Firmware & BAR0 TLB Discipline",
          delta: "0 RV32F · 0/480 stack errors",
          sym: "Concurrent silicon probes or residual firmware state risked BAR0 TLB aliasing and silent RV32IM scalar floating-point traps.",
          cause: "Blackhole Baby RISC-V cores implement RV32IM (zero scalar FP hardware) and require clean 4-die resets plus strict stack ceilings (BRISC < 7,168 B, TRISC < 384 B).",
          fix: "Enforced automated Gate 2 ELF static audits on every firmware build (0 forbidden FP instructions, zeroed [0x10, 0x20) ARC scratch, deepest BRISC stack 1,376/7,168 B, TRISC 304/384 B) and strict single-owner silicon lock discipline."
        },
        {
          title: "Per-Token P_b MLA Split Unlocked 100% Bit-Exact DFly2.1 Speculation",
          delta: "5/5 exact IDs · 123.83 peak tok/s",
          sym: "Multi-token DFly2.1 speculative verification initially diverged from DFly-OFF greedy outputs on complex prompts.",
          cause: "Batch-verifying up to 8 drafted tokens overwrote shared MLA P_b intermediate buffers across token positions and used flat instead of tree-aware Engram n-gram context.",
          fix: "Split per-token P_b MLA slots in firmware and integrated exact tree-aware Engram hashing. All 5 verification prompts achieved 100% bit-identical token IDs vs DFly-OFF with 1.726x average and 2.377x peak speedup (avg tau=3.87)."
        },
        {
          title: "SWA-1024 On-Chip Ring Accelerated Long Chain-of-Thought 3.19x",
          delta: "80.25 tok/s @ max_tokens=2048",
          sym: "Long reasoning requests with max_tokens=2048 fell back off the Zero-PCIe fast path even when prompts were only ~200 tokens long.",
          cause: "The runtime gated Zero-PCIe on prompt_len + max_tokens < 2048 and sized the on-chip sliding window at 512 tokens without ring wrap.",
          fix: "Expanded the on-chip sliding window to a circular SWA-1024 ring and gated Zero-PCIe solely on prompt_len < 2048. Verified 100% bit-exact parity across both pos > 512 and pos > 1024 ring wraps at 80.25 tok/s (3.19x faster)."
        },
        {
          title: "Matched-32K Re-Run Eliminated Evaluation Truncation Bias",
          delta: "AIME25 90% -> 100% · GPQA 82% -> 96%",
          sym: "Initial AIME25 (16K cap: 90.0%) and GPQA-Diamond (8K cap: 82.0%) runs trailed official BF16 scores even though non-truncated accuracy was 100.0% on both suites.",
          cause: "High-effort reasoning traces routinely need 10K to 25K tokens; capping output at 8K/16K truncated 14/50 GPQA and 5/30 AIME25 items before final answer emission.",
          fix: "Re-ran every single truncated item (both previously correct and incorrect, zero cherry-picking) under the official max_tokens=32768 budget: AIME25 rose to 30/30 (100.0%) and GPQA-Diamond rose to 48/50 (96.0%), confirming zero quantization degradation."
        }
      ],
      benchIntro: "All reasoning benchmarks were executed live against the production QuietBox 2 endpoint using official sampling parameters (reasoning_effort=high, temp=0.9, top_p=1.0, max_tokens=32768) and compared directly against Tencent's official BF16 baseline and ISTA-DASLab quantized references.",
      benchSvgCap: "Matched-32K reasoning accuracy vs Official BF16 & ISTA-DASLab (left) and 45-subject Korean KMMLU / KMMLU-HARD comparison vs Muse-Glimmer-1.5-30B (right).",
      reasoningTitle: "Matched-32K Reasoning & Quantization-Loss Verification",
      reasoningHeaders: ["Benchmark", "QB2 sweet_v2 (Ours)", "Official BF16", "ISTA Q3_K_S", "ISTA IQ2_S", "Delta vs BF16", "Breakdown / Thermal"],
      reasoningRows: [
        {
          highlight: true,
          cells: ["AIME25 (30/30, 32K)", "100.00% (30/30)", "99.58%", "100.00%", "99.17%", "+0.42 pp", "Part I 15/15 · Part II 15/15 · 40.6°C"]
        },
        {
          highlight: true,
          cells: ["GPQA-Diamond (50q, 32K)", "96.00% (48/50)", "92.76%", "92.09%", "93.43%", "+3.24 pp", "Phys 22/22 · Chem 22/23 · Bio 4/5 · 42.0°C"]
        },
        {
          highlight: false,
          cells: ["ARC-Challenge (299q, Direct)", "97.99% (293/299)", "95.00%", "n/a", "n/a", "+2.99 pp", "100% parse · 1.01 q/s · 36.9°C"]
        },
        {
          highlight: false,
          cells: ["Math & Python Pass@1 Sanity", "100.0% (16/16)", "100.0%", "n/a", "n/a", "0.00 pp", "Math 10/10 · Coding 6/6 · 110.5s wall"]
        }
      ],
      kmmluTitle: "Korean 45-Subject KMMLU & KMMLU-HARD vs Muse-Glimmer-1.5-30B",
      kmmluHeaders: ["Evaluation Suite", "Hy4.1-flash 220B (QB2)", "Muse 30B RCO (QB2)", "Muse 30B BF16", "Gain vs Muse RCO", "Domain Highlights"],
      kmmluRows: [
        {
          highlight: true,
          cells: ["KMMLU Direct (2,250q, 0-shot)", "70.89% (1,595/2,250)", "65.60%", "66.31%", "+5.29 pp", "HUMSS 74.67% · STEM 71.16% · AppSci 68.18%"]
        },
        {
          highlight: false,
          cells: ["KMMLU CoT@2048 (450q)", "69.56% (313/450)", "77.78%*", "76.00%*", "STEM 77.37%", "61.3 tok/s · STEM leads; 2K cap trims verbose HUMSS"]
        },
        {
          highlight: true,
          cells: ["KMMLU-HARD Direct (450q)", "49.56% (223/450)", "42.34%", "43.69%", "+7.22 pp", "AppSci 52.73% · STEM 50.00% · 100% parse"]
        },
        {
          highlight: true,
          cells: ["KMMLU-HARD CoT@4096 (90q)", "73.33% (66/90)", "66.67%", "68.44%", "+6.66 pp", "Non-trunc 49/57 (85.96%) · AppSci 77.27% · STEM 76.32%"]
        }
      ],
      kmmluNote: "*Muse-Glimmer-1.5 CoT used a shorter non-reasoning response format tailored to 2K outputs, whereas Hy4.1-flash high-effort reasoning shines at 4K+ budgets (KMMLU-HARD CoT 73.33%, non-truncated 85.96%).",
      longctxIntro: "Long-context Needle-in-a-Haystack retrieval, host-RAM conversation slot restoration, 0-VRAM CPU Vision, and multi-hour thermal endurance were validated continuously without restarting the production daemon.",
      niahHeaders: ["Context Tier", "Prompt Tokens", "Cold Prefill TTFT", "Warm Slot TTFT", "Warm Speedup", "Needle Recall"],
      niahRows: [
        ["4K Bucket", "4,156 tok", "42.34 s (98.2 tok/s)", "381.9 ms", "111x faster", "PASS (4100 Hz)"],
        ["32K Bucket", "33,026 tok", "387.04 s (85.3 tok/s)", "624.6 ms", "620x faster", "PASS (4833 Hz)"],
        ["128K Bucket", "129,669 tok", "1,645.28 s (78.8 tok/s)", "1,774.7 ms", "927x faster", "PASS (4100 Hz)"],
        ["1M Slot Architecture", "1,048,576 max_ctx", "128K on-chip + Host RAM", "Paged KV Pool", "Zero-OOM", "max_context=1M verified"]
      ],
      visionCards: [
        {
          title: "0-VRAM CPU SigLIP2 Vision Worker",
          spec: "0.0 MiB GDDR6 · 1,354.6 ms TTFT · 21.1 tok/s",
          body: "Runs the full Hy4.1-flash SigLIP2 vision tower on host Zen 5 AVX-512 cores (3072-dim projected embeddings, up to 1,048,576 pixels), consuming zero accelerator memory. End-to-end multimodal verification correctly read synthetic OCR digits (7429) and red/blue color bars."
        },
        {
          title: "Thermal, Link & API Endurance",
          spec: "42.01°C peak (<= 85°C) · 0 ETH retrains · 3,650+ requests",
          body: "Across over 1.37 million generated tokens spanning AIME25, GPQA-Diamond, ARC-Challenge, 3,240 KMMLU questions, and 128K NIAH, chip temperatures peaked at 42.01°C with zero Ethernet link retrains, zero uncorrectable codewords, and 100% OpenAI SSE reasoning & tool-calling compliance."
        }
      ],
      deployIntro: "The complete orig_rco_hq_sweet_v2 cache, runtime scripts, and verification metadata are published publicly on Hugging Face and registered with tt-model-manager v5.1.",
      deployCodeTitle: "One-line QuietBox 2 deployment (tt-model-manager v5.1)",
      deployCode: "tt-model serve yunsooJ/hy4.1-flash-220b-gsq-rco-qb2",
      copyLabel: "Copy",
      copiedLabel: "Copied",
      sourcesTitle: "Primary Sources & Verification Artifacts",
      sources: [
        { label: "Hugging Face Published Package: yunsooJ/hy4.1-flash-220b-gsq-rco-qb2", url: "https://huggingface.co/yunsooJ/hy4.1-flash-220b-gsq-rco-qb2" },
        { label: "GitHub Sanitized Receipts & Logs: models/hy4.1-flash-220b/receipts/", url: "https://github.com/controlguy-ys/tt-notes/tree/main/models/hy4.1-flash-220b/receipts" },
        { label: "Upstream Model Weights: tencent/Hy4.1-flash", url: "https://huggingface.co/tencent/Hy4.1-flash" },
        { label: "QuietBox 2 Technical Observatory Hub", url: "./index.html?lang=en" }
      ],
      footerLead: "Tenstorrent QuietBox 2 · Hy4.1-flash 220B Technical Report (orig_rco_hq_sweet_v2)"
    },

    ko: {
      pageTitle: "QuietBox 2의 Hy4.1-flash 220B: 무손실 추론 및 Zero-PCIe 배포 리포트",
      h1: "QuietBox 2의 Hy4.1-flash 220B",
      subtitle: "4개의 Blackhole P300c 칩에서 BFP2를 완전히 배제한 GSQ-RCO 패킹, Zero-PCIe TP=4 펌웨어, 비트 일치 DFly2.1 투기 디코딩을 구현했습니다.",
      meta: [
        "프리셋: orig_rco_hq_sweet_v2 (696 BFP8 + 52 BFP4, 0 BFP2)",
        "메모리: 가중치 107.67 GiB + KV 6.75 GiB (114.42 / 115 GiB)",
        "속도: 평균 85.53 / 최고 123.83 tok/s (DFly2.1 무손실)",
        "내구성: 최고 42.01°C · ETH 재연결 0회 · 3,650+ 요청 검증"
      ],
      headerLinks: {
        hub: "QuietBox 2 대시보드",
        hf: "Hugging Face 패키지 ↗",
        receipts: "실측 로그 (GitHub) ↗"
      },
      toc: {
        overview: "개요 및 핵심 지표",
        explorer: "아키텍처 · 최적화 탐색기",
        memory: "GDDR6 + DDR5 메모리 배치",
        breakthroughs: "핵심 병목 해결 기록",
        benchmarks: "Matched-32K · KMMLU",
        longctx: "128K NIAH · 비전 · 열 내구",
        deploy: "원라인 실행 및 출처"
      },
      tocMeta: {
        title: "실리콘 검증 요약",
        items: [
          "모델: tencent/Hy4.1-flash (총 220B · 활성 13B)",
          "하드웨어: 4× Blackhole P300c (480 Tensix · 8링크 400G ETH)",
          "호스트 RAM: 63.5B Engram mmap (GDDR6 0 MiB) + 0-VRAM ViT",
          "게이트: Gate 1-4 통과 · AIME25 100% · GPQA 96%"
        ]
      },
      kpis: [
        {
          label: "Matched-32K 고난도 추론",
          value: "100.0% / 96.0%",
          tone: "good",
          sub: "AIME25 30/30 (BF16 대비 +0.42 pp) · GPQA 48/50 (+3.24 pp)"
        },
        {
          label: "Zero-PCIe + DFly2.1",
          value: "85.5 / 123.8 tok/s",
          tone: "accent",
          sub: "평균 / 최고 속도 · 토큰 ID 100% 비트 일치 (5/5)"
        },
        {
          label: "Zero-BFP2 메모리 예산",
          value: "114.42 / 115 GiB",
          tone: "good",
          sub: "696 BFP8 + 52 BFP4 · BFP2 0개 · 63.5B Engram DDR5 상주"
        },
        {
          label: "한국어 KMMLU 종합",
          value: "70.9% / 73.3%",
          tone: "good",
          sub: "Direct (Muse 대비 +5.29 pp) · HARD CoT (+6.66 pp)"
        }
      ],
      bannerAlt: "4개의 Tenstorrent Blackhole P300c 다이가 8링크 이더넷 링과 호스트 DDR5 Engram 메모리를 결합해 Hy4.1-flash 220B를 실행하는 하드웨어 일러스트",
      bannerCap: "4개의 Blackhole P300c 칩을 하나의 가상 가속기로 묶어 220B 모델을 구동합니다. 107.67 GiB의 BFP8/BFP4 가중치는 GDDR6에 전량 상주하고, 63.5B Engram 테이블은 호스트 DDR5에서 비동기 프리페치됩니다.",
      overviewBody: [
        "2,200억 파라미터급 멀티모달 MoE 모델을 데스크톱 워크스테이션 한 대에 올리면 통상 파괴적인 2비트 양자화나 느린 CPU 오프로딩을 감수해야 합니다. Hy4.1-flash는 하드웨어 경계에 맞춰 깔끔하게 분할됩니다. 635억 개의 희소 Engram 조회 파라미터는 호스트 DDR5 mmap 비동기 프리페치로 가속기 메모리를 0바이트만 사용하므로, 4개 Blackhole P300c 칩의 가용 GDDR6 115 GiB 전체를 42층 트랜스포머 백본, 512-전문가 LatentMoE, 5층 DFly2.1 드래프터, 128K 온칩 KV 캐시에 온전히 배정할 수 있습니다.",
        "공식 BF16 safetensors에서 이중 양자화 없이 직접 패킹하고 엄격한 BFP4 정밀도 하한선(696 BFP8 텐서, 52 BFP4 텐서, BFP2 0개, IQ3 0개)을 적용한 orig_rco_hq_sweet_v2 빌드는 공식 32K 사고 예산 기준 양자화 손실 0%를 입증했습니다. AIME25 30/30(100.0%), GPQA-Diamond 48/50(96.0%)을 기록하면서 비트 일치 DFly2.1 투기 디코딩으로 평균 85.53 tok/s, 최고 123.83 tok/s를 유지합니다."
      ],
      sections: {
        explorer: "인터랙티브 아키텍처 및 최적화 단계 탐색기",
        memory: "이중 양자화 없는 메모리 배치 (GDDR6 + DDR5)",
        breakthroughs: "핵심 병목 해결 기록 및 돌파구",
        benchmarks: "Matched-32K 고난도 추론 및 한국어 KMMLU 검증",
        longctx: "장문 컨텍스트 NIAH (4K-128K), 0-VRAM 비전 및 내구성",
        deploy: "원라인 배포 명령 및 1차 실측 출처"
      },
      explorerUi: {
        modeEvolution: "6단계 최적화 타임라인",
        modeLayers: "42개 레이어 정밀도·모듈 맵",
        stageLabel: "최적화 마일스톤 선택",
        telemetry: ["디코드 속도", "장문 기울기", "정합성 / 게이트", "GDDR6 가중치", "해결한 핵심 병목"],
        pipelineTitle: "활성 하드웨어 데이터플로우",
        layerHint: "42개 트랜스포머 레이어(L00-L41) 중 원하는 칸을 클릭하면 어텐션 방식, 512-전문가 LatentMoE 정밀도, Engram DDR5 샤드 연결, 실측 패킹 코사인 유사도를 확인할 수 있습니다.",
        legendSparse: "Sparse MLA (12층)",
        legendSwa: "SWA-1024 링 (30층)",
        legendBfp8: "MoE BFP8/BFP8 (6층 + L0 밀집)",
        legendHybrid: "MoE BFP4 gu / BFP8 dn (18층)",
        legendBfp4: "MoE BFP4/BFP4 (17층)",
        legendEngram: "Engram DDR5 훅 (4층)",
        inspFields: {
          attn: "어텐션 엔진",
          ffn: "FFN / LatentMoE",
          prec: "sweet_v2 포맷",
          cos: "최소 패킹 코사인",
          engram: "호스트 Engram 샤드",
          role: "실리콘 역할"
        }
      },
      stages: [
        {
          id: "s1",
          short: "1단계 브링업",
          badge: "호스트 TP=4",
          title: "Phase 1: 호스트 제어 TP=4 브링업 및 정합성 기준선",
          tps: "~14 tok/s",
          slope: "PCIe 병목",
          gate: "Engram 100% 일치",
          mem: "107.67 GiB",
          fix: "42층 Golden Oracle 대조 및 제로카피 Engram",
          activeNodes: ["host", "pcie", "bh"],
          desc: "4-스트림 iHC 잔차 혼합, 4:1 압축 IndexPool, LatentMoE SwiGLU 클램핑(limit=10.0), 그리고 레이어 [1, 11, 21, 31]의 호스트 DDR5 mmap Engram 해싱을 BF16 Golden Oracle과 비트 단위로 검증했습니다."
        },
        {
          id: "s2",
          short: "Zero-PCIe + ETH",
          badge: "8링크 링",
          title: "Phase 2: 온칩 Zero-PCIe 루프 및 8링크 400G 이더넷 링",
          tps: "47.6 tok/s (B1)",
          slope: "레이어 융합",
          gate: "ETH 재연결 0회",
          mem: "107.67 GiB",
          fix: "레이어별 호스트 PCIe 왕복 완전 제거",
          activeNodes: ["bh", "eth", "engram"],
          desc: "42층 디코드 루프 전체를 Blackhole Tensix 펌웨어로 옮기고 0.62 us 홉 지연의 ERISC1 8링크 이더넷 링 All-Reduce를 결합했습니다. CPU Engram 조회는 레이어 1, 11, 21, 31 직전에 비동기 선행 실행됩니다."
        },
        {
          id: "s3",
          short: "Turbo + 공유 KV",
          badge: "기울기 35배 감소",
          title: "Turbo 패스 및 Shared-KV 압축 Sparse MLA",
          tps: "47.9 tok/s (B1)",
          slope: "토큰당 35배 개선",
          gate: "Gate 2 통과",
          mem: "107.67 GiB",
          fix: "공유 KV 투영 통합 및 Phase B L1 중첩 해소",
          activeNodes: ["bh", "eth", "kv"],
          desc: "Sparse Attention 헤드 간 KV 복원을 통합하고 다중 타일 리덕션의 Phase B L1 스크래치 중첩 위험을 제거해 장문 컨텍스트 디코드 기울기를 35배 낮추고 128K 안정 상주를 달성했습니다."
        },
        {
          id: "s4",
          short: "DFly2.1 무손실",
          badge: "최고 123.8",
          title: "무손실 DFly2.1 (block_size=8) 투기 디코딩 검증",
          tps: "85.5 / 123.8 tok/s",
          slope: "1.73x-2.38x 가속",
          gate: "5/5 비트 일치",
          mem: "107.67 GiB",
          fix: "토큰별 MLA P_b 분리 + 트리 인식 Engram 해싱",
          activeNodes: ["bh", "eth", "dfly", "engram"],
          desc: "다중 토큰 투기 검증 시 공유 MLA P_b 버퍼 충돌을 토큰별 슬롯 분리로 해결하고 트리 인식 Engram 해싱을 연결했습니다. 5개 검증 프롬프트 모두 DFly-OFF와 토큰 ID 100% 일치(평균 tau=3.87, 최고 123.83 tok/s)를 기록했습니다."
        },
        {
          id: "s5",
          short: "SWA-1024 링",
          badge: "CoT 3.19배 가속",
          title: "장문 사고(CoT)용 온칩 SWA-1024 원형 링 버퍼",
          tps: "2K에서 80.25 tok/s",
          slope: "pos > 1024 순환",
          gate: "2/2 순환 일치",
          mem: "107.67 GiB",
          fix: "Zero-PCIe 진입 조건을 prompt_len 기준으로 분리",
          activeNodes: ["bh", "eth", "dfly", "kv"],
          desc: "기존에는 프롬프트가 짧아도 max_tokens >= 2048이면 Zero-PCIe 고속 경로가 해제되었습니다. 온칩 슬라이딩 윈도우를 SWA-1024 원형 링으로 확장하고 prompt_len < 2048 기준으로 분리해 100% 비트 일치 상태로 CoT 속도를 3.19배 높였습니다."
        },
        {
          id: "s6",
          short: "Sweet-v2 32K",
          badge: "AIME25 100%",
          title: "Zero-BFP2 orig_rco_hq_sweet_v2 및 Matched-32K 프로덕션",
          tps: "85.5 / 123.8 tok/s",
          slope: "128K 웜 1.77초",
          gate: "Gate 1-4 통과",
          mem: "114.42 / 115 GiB",
          fix: "BFP2 전량 제거 + 0-VRAM SigLIP2 CPU 비전",
          activeNodes: ["bh", "eth", "dfly", "kv", "engram", "vision"],
          desc: "남아 있던 BFP2 MoE 텐서를 모두 BFP4/BFP8로 교체(696 BFP8 + 52 BFP4, 0 BFP2)해 정합성을 회복하고, AIME25 100.0%, GPQA-Diamond 96.0%, ARC-Challenge 97.99%, KMMLU-HARD CoT 73.33% 및 0.0 MiB VRAM CPU 비전을 완성했습니다."
        }
      ],
      pipelineNodes: [
        { id: "host", label: "Ryzen 7 9700X", sub: "토크나이저 · iHC · 슬롯 풀" },
        { id: "engram", label: "DDR5 Engram mmap", sub: "63.5B BF16 · GDDR6 0 MiB" },
        { id: "vision", label: "0-VRAM ViT CPU", sub: "SigLIP2 · 1.35초 TTFT" },
        { id: "pcie", label: "4x PCIe Gen4 x4", sub: "도어벨 및 프리필 DMA" },
        { id: "bh", label: "4x Blackhole P300c", sub: "480 Tensix · 107.67 GiB" },
        { id: "eth", label: "8링크 400G ETH", sub: "0.62 us 링 All-Reduce" },
        { id: "kv", label: "128K 온칩 KV", sub: "6.75 GiB · SWA-1024 + MLA" },
        { id: "dfly", label: "5층 DFly2.1 드래프트", sub: "block=8 · 비트 일치" }
      ],
      memoryIntro: "Hy4.1-flash는 대용량 지식 조회 테이블과 추론 가중치를 명확히 분리합니다. 가속기 가중치는 모두 공식 BF16 safetensors에서 64바이트 정렬로 직접 패킹하며 이중 양자화가 전혀 없습니다. 128K 온칩 KV 예약을 포함해도 115.0 GiB 상한선 아래 0.58 GiB의 여유를 남깁니다.",
      memorySvgCap: "4개 Blackhole P300c의 GDDR6(114.42 / 115.0 GiB)과 호스트 DDR5(63.5B Engram + 0-VRAM 비전 + 대화 슬롯 풀) 메모리 상주 구조.",
      memoryHeaders: ["서브시스템 / 텐서 분류", "장비 및 계층", "정밀도", "메모리 사용량", "검증 게이트"],
      memoryRows: [
        ["어텐션, IndexPool, 라우터, 공유 전문가, 임베딩, lm_head, 5층 DFly2.1", "4x Blackhole GDDR6", "BFP8 (696 텐서)", "107.67 GiB에 포함", "최소 코사인 0.999958 · 정렬 오류 0"],
        ["후반·핵심 LatentMoE (L18-L41 dn, L21/24/25/31/34/41 gu+dn)", "4x Blackhole GDDR6", "BFP8 (BFP2 0개)", "dn 24층 + gu 6층", "평균 코사인 0.999972 · 하향 0건"],
        ["초·중반 LatentMoE (L1-L17 gu+dn, 나머지 L18-L40 gu)", "4x Blackhole GDDR6", "BFP4 (52 텐서)", "칩당 총 26.92 GiB", "최소 코사인 0.993958 · IQ3/BFP2 0개"],
        ["128K 온칩 Sparse MLA + SWA-1024 KV 캐시", "4x Blackhole GDDR6", "압축 Latent KV", "6.75 GiB (칩당 1.69 GiB)", "114.42 / 115.0 GiB (여유 0.58 GiB)"],
        ["Engram 조회 샤드 4개 (L1, L11, L21, L31 · 6.6억 행)", "호스트 DDR5 (mmap)", "원본 BF16", "63.5B 파라미터 · VRAM 0 MiB", "해시 100% 일치 · 코사인 > 0.9999"],
        ["SigLIP2 비전 타워 + 멀티턴 대화 슬롯 풀", "호스트 Zen 5 + DDR5", "BF16 / 고속 RAM 풀", "GDDR6 0.0 MiB", "비전 OCR 통과 · 128K 웜 1.77초"]
      ],
      breakthroughIntro: "실리콘 브링업 과정에서 실제로 마주친 6가지 핵심 장애와 실측 로그로 검증한 해결 과정입니다.",
      breakthroughLabels: { sym: "관측 현상", cause: "근본 원인", fix: "검증된 해결책" },
      breakthroughs: [
        {
          title: "BFP2 전량 제거로 115 GiB 예산 안에서 추론 정확도 완전 회복",
          delta: "0 BFP2 · L41 코사인 0.967 -> 0.985",
          sym: "초기 orig_rco_hq_sweet 기준선은 일부 MoE 층에 BFP2를 배치해 최종층 은닉 코사인이 en_math 0.9669, ko_capital 0.9802까지 내려갔습니다.",
          cause: "2비트 양자화 오차가 41개 라우팅 LatentMoE 층을 거치며 누적되어 4-스트림 iHC 잔차 혼합과 21층 Engram 게이팅을 흔들었습니다.",
          fix: "orig_rco_hq_sweet_v2에서 모든 텐서의 최저 정밀도를 BFP4로 고정(696 BFP8 + 52 BFP4, 0 BFP2, 0 IQ3)해 가중치 107.67 GiB + KV 6.75 GiB = 114.42 / 115.0 GiB로 맞췄습니다. ko_capital이 0.99를 돌파했고 AIME25 100.0%를 달성했습니다."
        },
        {
          title: "Turbo 패스 및 Shared-KV MLA로 장문 디코드 기울기 35배 절감",
          delta: "기울기 35배 감소 · B1 47.9 tok/s",
          sym: "초기 온칩 MLA 커널은 컨텍스트가 길어질수록 토큰당 지연이 가파르게 증가했고 다중 타일 리덕션에서 L1 버퍼 중첩 문제가 드러났습니다.",
          cause: "어텐션 헤드마다 KV 복원을 중복 수행해 DRAM 읽기가 포화되었고 Phase B 리덕션이 활성 L1 스크래치 영역과 겹쳤습니다.",
          fix: "쿼리 헤드 전체에 공유 KV 복원을 융합하고 Phase B L1 버퍼를 분리했습니다. 480개 Tensix 코어 전체 스택 카나리 오류 0건으로 Gate 2를 통과했습니다."
        },
        {
          title: "무트랩 베어메탈 펌웨어 및 BAR0 TLB 접근 규율 확립",
          delta: "RV32F 0건 · 스택 오류 0/480",
          sym: "동시 실리콘 접근이나 잔여 펌웨어 상태가 BAR0 TLB 충돌 및 RV32IM 스칼라 부동소수점 트랩 위험을 유발했습니다.",
          cause: "Blackhole Baby RISC-V 코어는 RV32IM(스칼라 FP 하드웨어 없음)이며 4칩 리셋과 엄격한 스택 상한(BRISC 7,168 B 미만, TRISC 384 B 미만)을 지켜야 합니다.",
          fix: "모든 펌웨어 빌드에 자동 Gate 2 ELF 정적 감사(금지 FP 명령 0건, [0x10, 0x20) ARC 영역 0 유지, 최대 BRISC 스택 1,376/7,168 B, TRISC 304/384 B)와 단일 소유권 실리콘 잠금 절차를 적용했습니다."
        },
        {
          title: "토큰별 P_b MLA 분리로 100% 비트 일치 DFly2.1 투기 디코딩 달성",
          delta: "5/5 토큰 ID 일치 · 최고 123.83 tok/s",
          sym: "초기 DFly2.1 다중 토큰 투기 검증 출력이 복잡한 프롬프트에서 DFly-OFF 그리디 출력과 미세하게 갈라졌습니다.",
          cause: "최대 8개 드래프트 토큰을 동시 검증할 때 공유 MLA P_b 중간 버퍼가 덮어쓰였고, 트리 구조 대신 평면 Engram n-gram 문맥이 쓰였습니다.",
          fix: "펌웨어에서 토큰별 MLA P_b 슬롯을 분리하고 정확한 트리 인식 Engram 해싱을 연동했습니다. 5개 검증 프롬프트 모두 DFly-OFF와 토큰 ID 100% 일치, 평균 1.726배 / 최고 2.377배 가속(평균 tau=3.87)을 확인했습니다."
        },
        {
          title: "온칩 SWA-1024 원형 링 도입으로 장문 CoT 속도 3.19배 향상",
          delta: "max_tokens=2048에서 80.25 tok/s",
          sym: "프롬프트가 약 200토큰으로 짧아도 max_tokens=2048을 요청하면 Zero-PCIe 고속 경로에서 이탈해 속도가 떨어졌습니다.",
          cause: "런타임이 prompt_len + max_tokens < 2048 기준으로 고속 경로를 제한했고 온칩 슬라이딩 윈도우 크기가 512토큰으로 고정되어 있었습니다.",
          fix: "온칩 슬라이딩 윈도우를 SWA-1024 원형 링으로 확장하고 진입 조건을 prompt_len < 2048만으로 분리했습니다. pos > 512와 pos > 1024 순환 구간 모두 100% 비트 일치로 80.25 tok/s(3.19배 가속)를 달성했습니다."
        },
        {
          title: "Matched-32K 재실행으로 평가 잘림 편향 완전 제거",
          delta: "AIME25 90% -> 100% · GPQA 82% -> 96%",
          sym: "초기 AIME25(16K 상한: 90.0%)와 GPQA-Diamond(8K 상한: 82.0%) 점수가 비잘림 구간 100.0% 정확도에도 불구하고 공식 BF16보다 낮게 보였습니다.",
          cause: "고난도 사고(high effort)는 통상 10K-25K 토큰이 필요해 8K/16K 상한에서 GPQA 14/50문항과 AIME25 5/30문항이 최종 답안 전에 잘렸습니다.",
          fix: "이전에 맞힌 문항과 틀린 문항을 구분하지 않고 잘린 전 문항을 공식 max_tokens=32768 예산으로 재평가한 결과 AIME25 30/30(100.0%), GPQA-Diamond 48/50(96.0%)을 기록해 양자화 손실이 없음을 입증했습니다."
        }
      ],
      benchIntro: "모든 추론 벤치마크는 실제 QuietBox 2 운영 엔드포인트에서 공식 샘플링 파라미터(reasoning_effort=high, temp=0.9, top_p=1.0, max_tokens=32768)로 실행했으며, Tencent 공식 BF16 및 ISTA-DASLab 양자화 기준선과 직접 비교했습니다.",
      benchSvgCap: "공식 BF16 및 ISTA-DASLab 대비 Matched-32K 추론 정확도(좌)와 Muse-Glimmer-1.5-30B 대비 45과목 한국어 KMMLU · KMMLU-HARD 비교(우).",
      reasoningTitle: "Matched-32K 고난도 추론 및 양자화 무손실 검증",
      reasoningHeaders: ["벤치마크", "QB2 sweet_v2 (실측)", "공식 BF16", "ISTA Q3_K_S", "ISTA IQ2_S", "BF16 대비", "세부 내역 · 온도"],
      reasoningRows: [
        {
          highlight: true,
          cells: ["AIME25 (30/30, 32K)", "100.00% (30/30)", "99.58%", "100.00%", "99.17%", "+0.42 pp", "Part I 15/15 · Part II 15/15 · 40.6°C"]
        },
        {
          highlight: true,
          cells: ["GPQA-Diamond (50문항, 32K)", "96.00% (48/50)", "92.76%", "92.09%", "93.43%", "+3.24 pp", "물리 22/22 · 화학 22/23 · 생물 4/5 · 42.0°C"]
        },
        {
          highlight: false,
          cells: ["ARC-Challenge (299문항, Direct)", "97.99% (293/299)", "95.00%", "n/a", "n/a", "+2.99 pp", "파싱 100% · 1.01 q/s · 36.9°C"]
        },
        {
          highlight: false,
          cells: ["수학·파이썬 Pass@1 기본 검증", "100.0% (16/16)", "100.0%", "n/a", "n/a", "0.00 pp", "수학 10/10 · 코딩 6/6 · 총 110.5초"]
        }
      ],
      kmmluTitle: "한국어 45과목 KMMLU · KMMLU-HARD 비교 (vs Muse-Glimmer-1.5-30B)",
      kmmluHeaders: ["평가 스위트", "Hy4.1-flash 220B (QB2)", "Muse 30B RCO (QB2)", "Muse 30B BF16", "Muse RCO 대비", "도메인 하이라이트"],
      kmmluRows: [
        {
          highlight: true,
          cells: ["KMMLU Direct (2,250문항, 0-shot)", "70.89% (1,595/2,250)", "65.60%", "66.31%", "+5.29 pp", "인문사회 74.67% · STEM 71.16% · 응용과학 68.18%"]
        },
        {
          highlight: false,
          cells: ["KMMLU CoT@2048 (450문항)", "69.56% (313/450)", "77.78%*", "76.00%*", "STEM 77.37%", "61.3 tok/s · STEM 강세 (2K 상한이 긴 인문 추론 제약)"]
        },
        {
          highlight: true,
          cells: ["KMMLU-HARD Direct (450문항)", "49.56% (223/450)", "42.34%", "43.69%", "+7.22 pp", "응용과학 52.73% · STEM 50.00% · 파싱 100%"]
        },
        {
          highlight: true,
          cells: ["KMMLU-HARD CoT@4096 (90문항)", "73.33% (66/90)", "66.67%", "68.44%", "+6.66 pp", "비잘림 49/57 (85.96%) · 응용과학 77.27% · STEM 76.32%"]
        }
      ],
      kmmluNote: "*Muse-Glimmer-1.5 CoT는 2K 출력에 맞춘 간결한 해설 형식을 사용한 반면, Hy4.1-flash의 고난도 사고 모드는 4K 이상 예산에서 진가를 발휘합니다(KMMLU-HARD CoT 73.33%, 비잘림 기준 85.96%).",
      longctxIntro: "장문 컨텍스트 바늘 찾기(NIAH), 호스트 RAM 대화 슬롯 복원, 0-VRAM CPU 비전, 장시간 열 내구성을 운영 데몬 재시작 없이 연속으로 검증했습니다.",
      niahHeaders: ["컨텍스트 구간", "프롬프트 토큰", "콜드 프리필 TTFT", "웜 슬롯 TTFT", "웜 복원 가속", "정답 회수"],
      niahRows: [
        ["4K 구간", "4,156 tok", "42.34초 (98.2 tok/s)", "381.9 ms", "111배 가속", "통과 (4100 Hz)"],
        ["32K 구간", "33,026 tok", "387.04초 (85.3 tok/s)", "624.6 ms", "620배 가속", "통과 (4833 Hz)"],
        ["128K 구간", "129,669 tok", "1,645.28초 (78.8 tok/s)", "1,774.7 ms", "927배 가속", "통과 (4100 Hz)"],
        ["1M 슬롯 구조", "최대 1,048,576", "128K 온칩 + 호스트 RAM", "페이징 KV 풀", "OOM 없음", "max_context=1M 준비"]
      ],
      visionCards: [
        {
          title: "0-VRAM CPU SigLIP2 비전 워커",
          spec: "GDDR6 0.0 MiB · TTFT 1,354.6 ms · 21.1 tok/s",
          body: "Hy4.1-flash의 SigLIP2 비전 인코더 전체(3072차원 투영, 최대 1,048,576픽셀)를 호스트 Zen 5 AVX-512 코어에서 실행해 가속기 메모리를 전혀 쓰지 않습니다. 종단간 멀티모달 테스트에서 합성 이미지의 숫자(7429)와 빨강/파랑 색상 막대를 정확히 판독했습니다."
        },
        {
          title: "열·이더넷 링크 및 API 장시간 내구성",
          spec: "최고 42.01°C (<= 85°C) · ETH 재연결 0회 · 3,650+ 요청",
          body: "AIME25, GPQA-Diamond, ARC-Challenge, KMMLU 3,240문항, 128K NIAH에 걸쳐 137만 개 이상의 토큰을 생성하는 동안 최고 칩 온도는 42.01°C에 머물렀고, 이더넷 링크 재훈련 0회, 미복구 코드워드 0건, OpenAI SSE 추론·도구 호출 100% 통과를 유지했습니다."
        }
      ],
      deployIntro: "orig_rco_hq_sweet_v2 캐시, 실행 스크립트, 검증 메타데이터 전체가 Hugging Face에 공개되었으며 tt-model-manager v5.1 카탈로그에 정식 등록되어 있습니다.",
      deployCodeTitle: "QuietBox 2 원라인 실행 명령 (tt-model-manager v5.1)",
      deployCode: "tt-model serve yunsooJ/hy4.1-flash-220b-gsq-rco-qb2",
      copyLabel: "복사",
      copiedLabel: "복사됨",
      sourcesTitle: "1차 실측 출처 및 검증 산출물",
      sources: [
        { label: "Hugging Face 공개 패키지: yunsooJ/hy4.1-flash-220b-gsq-rco-qb2", url: "https://huggingface.co/yunsooJ/hy4.1-flash-220b-gsq-rco-qb2" },
        { label: "GitHub 검증 로그 및 리시트: models/hy4.1-flash-220b/receipts/", url: "https://github.com/controlguy-ys/tt-notes/tree/main/models/hy4.1-flash-220b/receipts" },
        { label: "업스트림 원본 가중치: tencent/Hy4.1-flash", url: "https://huggingface.co/tencent/Hy4.1-flash" },
        { label: "QuietBox 2 통합 기술 대시보드", url: "./index.html?lang=ko" }
      ],
      footerLead: "Tenstorrent QuietBox 2 · Hy4.1-flash 220B 기술 리포트 (orig_rco_hq_sweet_v2)"
    }
  };
})();
