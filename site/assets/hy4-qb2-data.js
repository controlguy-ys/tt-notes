/* Bilingual (EN / KO) verified silicon dataset for tencent/Hy4.1-flash (220B)
 * on Tenstorrent QuietBox Blackhole (QB2, 4x Blackhole P300c, TP=4 Zero-PCIe V3 + DFly2.1).
 * Every metric is grounded in sanitized JSON receipts under models/hy4.1-flash-220b/receipts/.
 * Explicitly separates V3 Default (orig_rco_hq_sweet_v3) from V2 Precision Preset (orig_rco_hq_sweet_v2).
 */
(function () {
  "use strict";

  var SPARSE_LAYERS = [0, 1, 5, 9, 13, 17, 21, 25, 29, 33, 37, 41];
  var ENGRAM_LAYERS = [1, 11, 21, 31];

  /* Exact 41-layer MoE precision & cosine table from orig_rco_hq_sweet_v3 pack_manifest.json
   * Tuple: [layerIdx, fmt_gu, fmt_dn, gu_min_cos, dn_min_cos]
   * 2L BFP8/BFP8 (L21, L24) + 4L BFP4/BFP8 (L25, L35, L40, L41) + 35L BFP4/BFP4 (0 BFP2, 0 IQ3)
   */
  var MOE_LAYERS_V3 = [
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
    [18, "BFP4", "BFP4", 0.99421, 0.99423],
    [19, "BFP4", "BFP4", 0.99413, 0.99416],
    [20, "BFP4", "BFP4", 0.99412, 0.99416],
    [21, "BFP8", "BFP8", 0.99997, 0.99997],
    [22, "BFP4", "BFP4", 0.99404, 0.99413],
    [23, "BFP4", "BFP4", 0.99396, 0.99384],
    [24, "BFP8", "BFP8", 0.99997, 0.99997],
    [25, "BFP4", "BFP8", 0.99393, 0.99997],
    [26, "BFP4", "BFP4", 0.99406, 0.99416],
    [27, "BFP4", "BFP4", 0.99399, 0.99418],
    [28, "BFP4", "BFP4", 0.99415, 0.99418],
    [29, "BFP4", "BFP4", 0.99412, 0.99410],
    [30, "BFP4", "BFP4", 0.99400, 0.99410],
    [31, "BFP4", "BFP4", 0.99387, 0.99404],
    [32, "BFP4", "BFP4", 0.99418, 0.99423],
    [33, "BFP4", "BFP4", 0.99422, 0.99424],
    [34, "BFP4", "BFP4", 0.99415, 0.99419],
    [35, "BFP4", "BFP8", 0.99423, 0.99997],
    [36, "BFP4", "BFP4", 0.99421, 0.99400],
    [37, "BFP4", "BFP4", 0.99396, 0.99410],
    [38, "BFP4", "BFP4", 0.99420, 0.99419],
    [39, "BFP4", "BFP4", 0.99399, 0.99422],
    [40, "BFP4", "BFP8", 0.99398, 0.99997],
    [41, "BFP4", "BFP8", 0.99386, 0.99997]
  ];

  /* Exact 41-layer MoE precision & cosine table from orig_rco_hq_sweet_v2 pack_manifest.json
   * 6L BFP8/BFP8 + 18L BFP4/BFP8 + 17L BFP4/BFP4 (0 BFP2, 0 IQ3)
   */
  var MOE_LAYERS_V2 = [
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
    moeLayers: MOE_LAYERS_V3,
    moeLayersV3: MOE_LAYERS_V3,
    moeLayersV2: MOE_LAYERS_V2,
    routedExperts: 512,
    topK: 16,
    dflyLayers: 5,
    v3: { bfp8Tensors: 674, bfp4Tensors: 74, bfp2Tensors: 0, iq3Tensors: 0, weightsGib: 93.04 },
    v2: { bfp8Tensors: 696, bfp4Tensors: 52, bfp2Tensors: 0, iq3Tensors: 0, weightsGib: 107.67 }
  };

  window.HY4_QB2_DATA = {
    arch: ARCH_META,

    en: {
      pageTitle: "Hy4.1-flash 220B on QuietBox 2: V4 Extreme Roofline (181.6 Python, 209.7 B=2) & Matched-32K",
      h1: "Hy4.1-flash 220B on QuietBox 2",
      subtitle: "Zero-BFP2 V4 Extreme Roofline serving (119.6 tok/s mean, 181.6 Python, 209.7 B=2 peak, 84.0% sustained BW, 5/5 EXACT lossless parity, Dual-Slot 2x256K, 0-VRAM Vision EXACT) alongside the optional sweet_v2 Matched-32K precision preset across 4 Blackhole P300c chips.",
      meta: [
        "V4 Default (HF fa5745b): orig_rco_hq_sweet_v3 (93.04 GiB, 0 BFP2, Wave 2 1-doorbell Engram + DFly Fused)",
        "V4 Roofline: 62.62 plain AR · 119.57 mean (181.58 Py / 144.26 JSON / 119.29 Math) · B=2 162.0 / 209.72 peak",
        "V2 Preset: orig_rco_hq_sweet_v2 (107.67 GiB · 100% AIME25 · 96% GPQA · 97.99% ARC-C · 73.3% KMMLU-HARD)",
        "Endurance: V4 peak 39.57°C / 251 W · 5/5 EXACT · Vision EXACT (0 MiB) · 0 ETH retrains"
      ],
      headerLinks: {
        hub: "QuietBox 2 Observatory",
        hf: "Hugging Face V4 Package ↗",
        receipts: "Verified Receipts (GitHub) ↗"
      },
      toc: {
        overview: "Overview & KPIs",
        explorer: "Architecture & Evolution",
        v4roofline: "V4 Extreme Roofline",
        v3upgrade: "V3 Dual-Slot 2x256K",
        memory: "GDDR6 + DDR5 Memory Map",
        breakthroughs: "Engineering Breakthroughs",
        benchmarks: "V4/V3 Gates & V2 Matched-32K",
        longctx: "4K-256K NIAH, Vision & Thermal",
        deploy: "4-Profile Serve & Sources"
      },
      tocMeta: {
        title: "Silicon Verification",
        items: [
          "Model: tencent/Hy4.1-flash (220B total, 13B active)",
          "Hardware: 4× Blackhole P300c (480 Tensix, 8-link 400G ETH)",
          "V4 Default: sweet_v3 (119.6 mean · 181.6 Py · 209.7 B=2)",
          "V2 Preset: sweet_v2 (107.67 GiB · 100% AIME25 · 96% GPQA)"
        ]
      },
      kpis: [
        {
          label: "V4 Single-User E2E (DFly ON)",
          value: "119.6 / 181.6 t/s",
          tone: "accent",
          sub: "5-domain mean / Python (tau 6.22) · 84.0% BW · 5/5 EXACT"
        },
        {
          label: "V4 B=2 Concurrent & Plain AR",
          value: "209.7 / 62.6 t/s",
          tone: "good",
          sub: "B=2 peak (162.0 mean, 0 leak) · Plain AR +31.8% vs V3"
        },
        {
          label: "V4 Long-Ctx Warm & 2x256K",
          value: "196 / 207 ms",
          tone: "good",
          sub: "32K (117.9 t/s) & 128K (114.4 t/s) · 256K 350 ms / 1.01 s"
        },
        {
          label: "V2 Matched-32K Preset",
          value: "100.0% / 96.0%",
          tone: "good",
          sub: "sweet_v2 AIME25 30/30 · GPQA 48/50 · KMMLU-HARD CoT 73.3%"
        }
      ],
      bannerAlt: "Editorial hardware illustration of four Tenstorrent Blackhole P300c dies executing Hy4.1-flash 220B in tensor-parallel mode over an 8-link Ethernet ring with host DDR5 Engram memory.",
      bannerCap: "Four Blackhole P300c dies running 220B parameters as one virtual accelerator: V4 runs on the exact 93.04 GiB sweet_v3 cache (zero repack) with Wave 2 1-doorbell Engram + DFly2.1, MOE_5X24 (390-497 GB/s), and Dual-Slot 2x256K on-chip KV.",
      overviewBody: [
        "Deploying a 220-billion-parameter multimodal Mixture-of-Experts model inside a single desktop workstation normally forces either destructive 2-bit quantization or heavy CPU offloading. Hy4.1-flash splits cleanly along hardware boundaries: 63.5 billion sparse Engram lookup parameters occupy zero bytes of accelerator memory via asynchronous host DDR5 mmap prefetch, leaving all four Blackhole P300c dies dedicated to the 42-layer transformer backbone, 512-expert LatentMoE, 5-layer DFly2.1 speculator, and Dual-Slot 2x256K on-chip KV residency.",
        "The V4 Extreme Roofline release (bh-hy4-v4, HF commit fa5745b, running on the exact 93.04 GiB orig_rco_hq_sweet_v3 cache with zero repack and zero BFP2) introduces Wave 2 single-doorbell ENGRAM_ONCHIP, single-doorbell DFLY_FUSED (2.63 ms), Option B ROW_K4, MOE_5X24 (390-497 GB/s = 91-116% sustained BW), mla_kv -31.3%, and 0-ULP B=1..8 canonical FP32 reduction. Live verification hits 62.62 tok/s plain AR (+31.8% vs V3), 119.57 tok/s 5-domain mean (181.58 Python, 144.26 JSON, 119.29 Math; eff_BW 1,444.9 GB/s = 84.0%), 162.0 mean / 209.72 peak B=2 concurrent, 5/5 EXACT lossless greedy parity, 196-207 ms 32K/128K warm TTFT (114-118 tok/s), Math 10/10, Code 6/6, and EXACT 0-VRAM Vision at 39.57°C / 251 W. The optional sweet_v2 Matched-32K precision preset (107.67 GiB, --profile zero-pcie-sweet-v2) remains published for single-stream max-precision workloads (100.0% AIME25, 96.0% GPQA-Diamond, 97.99% ARC-Challenge, 73.33% KMMLU-HARD CoT)."
      ],
      sections: {
        explorer: "Interactive Architecture & Optimization Evolution",
        v4roofline: "V4 Extreme Roofline: 181.6 Python, 209.7 B=2 & Wave 2 Kernels",
        v3upgrade: "V3 Dual-Slot 2x256K Foundation & On-Chip 4:1 Indexer",
        memory: "Zero-Double-Quant Memory Map (GDDR6 + DDR5)",
        breakthroughs: "Engineering Incident-to-Breakthrough Record",
        benchmarks: "V4/V3 Production Gates & V2 Matched-32K / KMMLU Verification",
        longctx: "Long-Context NIAH (4K to 256K), Dual 2x256K, Vision & Endurance",
        deploy: "4-Profile Serving & Primary Sources"
      },
      explorerUi: {
        modeEvolution: "8-Stage Optimization Timeline",
        modeLayers: "42-Layer Precision & Module Map",
        stageLabel: "Select Optimization Milestone",
        telemetry: ["Decode Speed", "Long-Ctx / Warm", "Parity / Gate", "GDDR6 Footprint", "Bottleneck Broken"],
        pipelineTitle: "Active Hardware Dataflow",
        presetV3: "V3 Default (sweet_v3, 93.04 GiB)",
        presetV2: "V2 Preset (sweet_v2, 107.67 GiB)",
        layerHint: "Toggle between V3 Default (sweet_v3) and V2 Precision Preset (sweet_v2), then click any of the 42 transformer layers (L00 to L41) to inspect its attention engine, 512-expert LatentMoE format, Engram DDR5 shard hook, and exact packing cosine.",
        legendV3: {
          bfp8: "MoE BFP8/BFP8 (2L: L21, L24 + L0 Dense)",
          hybrid: "MoE BFP4 gu / BFP8 dn (4L: L25, L35, L40, L41)",
          bfp4: "MoE BFP4/BFP4 (35L, 0 BFP2)",
          engram: "Engram DDR5 Hook (4L)"
        },
        legendV2: {
          bfp8: "MoE BFP8/BFP8 (6L + L0 Dense)",
          hybrid: "MoE BFP4 gu / BFP8 dn (18L)",
          bfp4: "MoE BFP4/BFP4 (17L, 0 BFP2)",
          engram: "Engram DDR5 Hook (4L)"
        },
        inspFields: {
          attn: "Attention Engine",
          ffn: "FFN / LatentMoE",
          prec: "Packed Formats",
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
          title: "Zero-BFP2 orig_rco_hq_sweet_v2 & Matched-32K Preset",
          tps: "85.5 / 123.8 tok/s",
          slope: "128K Warm 1.77s",
          gate: "100% AIME / 96% GPQA",
          mem: "114.42 / 115 GiB",
          fix: "Zero BFP2 floor + 0-VRAM SigLIP2 CPU Vision",
          activeNodes: ["bh", "eth", "dfly", "kv", "engram", "vision"],
          desc: "Replaced every remaining BFP2 MoE tensor with BFP4/BFP8 (696 BFP8 + 52 BFP4, 0 BFP2), delivering 100.0% AIME25, 96.0% GPQA-Diamond, 97.99% ARC-Challenge, 73.33% KMMLU-HARD CoT, and 0.0 MiB VRAM CPU Vision."
        },
        {
          id: "s7",
          short: "V3: 2x256K + B=2x4",
          badge: "350ms / 91.3 t/s",
          title: "V3 Dual-Slot 2x256K, 4:1 On-Chip Indexer & B=2x4 DFly2.1",
          tps: "91.3 / 81.1 tok/s",
          slope: "256K Warm 350ms",
          gate: "KL=0.0 · 4/4 NIAH",
          mem: "93.04 GiB (+3.55G)",
          fix: "On-chip 4:1 Indexer + Dual 2x256K + Path B DMA",
          activeNodes: ["host", "engram", "vision", "pcie", "bh", "eth", "kv", "dfly"],
          desc: "Re-budgeted orig_rco_hq_sweet_v3 to 93.04 GiB (-14.63 GiB vs V2, still 0 BFP2) to fit Dual-Slot 2x256K KV + on-chip 4:1 Auto-Indexer (3,966.5/4,080 MiB/ch). Delivers 56.0/53.9/51.4 tok/s long-ctx Zero-PCIe decode, 350 ms Path A / 1.01 s Path B 256K warm TTFT, and B=2x4 dual-user DFly2.1."
        },
        {
          id: "s8",
          short: "V4: Extreme Roofline",
          badge: "181.6 Py / 209.7 B2",
          title: "V4 Extreme Roofline: Wave 2 1-Doorbell Engram + DFly Fused & 0-ULP Parity",
          tps: "119.6 / 181.6 / 209.7",
          slope: "128K 207ms (114 t/s)",
          gate: "5/5 EXACT · Vision OK",
          mem: "93.04 GiB (0 repack)",
          fix: "MOE_5X24 (497 GB/s) + 1-doorbell Engram/DFly + 0-ULP",
          activeNodes: ["host", "engram", "vision", "pcie", "bh", "eth", "kv", "dfly"],
          desc: "Wave 2 firmware on the exact sweet_v3 cache (zero repack) fuses 1-doorbell ENGRAM_ONCHIP (L3 m0 5 us), 1-doorbell DFLY_FUSED (2.63 ms), Option B ROW_K4, MOE_5X24 (390-497 GB/s), mla_kv -31.3%, and 0-ULP B=1..8 canonical FP32 reductions. Hits 62.62 plain AR (+31.8%), 119.57 mean (181.58 Python, 144.26 JSON, 119.29 Math; 84.0% sust BW), 209.72 B=2 peak, 196-207 ms 32K/128K warm TTFT, and EXACT 0-VRAM Vision at 39.57°C / 251 W."
        }
      ],
      pipelineNodes: [
        { id: "host", label: "Ryzen 7 9700X", sub: "L3 m0 5 us · LRU BPE · Lock-Free RoPE" },
        { id: "engram", label: "1-Doorbell Engram", sub: "63.5B mmap · Overlapped w/ DFly" },
        { id: "vision", label: "0-VRAM ViT CPU", sub: "SigLIP2 · V4 421 ms EXACT" },
        { id: "pcie", label: "4x PCIe Gen4 x4", sub: "KV Dump 7.0 GB/s · Path B 21.7 GB/s" },
        { id: "bh", label: "4x Blackhole P300c", sub: "MOE_5X24 497 GB/s · 0-ULP B=1..8" },
        { id: "eth", label: "8-Link 400G ETH", sub: "Lossless BF16 AR · 0 Retrains" },
        { id: "kv", label: "2x256K Dual-Slot KV", sub: "mla_kv -31.3% · 128K 207 ms" },
        { id: "dfly", label: "1-Doorbell DFLY_FUSED", sub: "2.63 ms (7s) · conf=0.60 · B=2 209.7" }
      ],
      v4Roofline: {
        intro: "V4 (bh-hy4-v4, live default in yunsooJ/hy4.1-flash-220b-gsq-rco-qb2 commit fa5745b) runs on the exact same 93.04 GiB orig_rco_hq_sweet_v3 cache with zero weight repacking, pushing real HTTP SSE E2E throughput to 84.0% of the 4-chip sustained GDDR6 roofline (1,444.9 of 1,720 GB/s) while keeping 5/5 EXACT lossless greedy parity.",
        svgCap: "5-domain lossless E2E throughput (DFly OFF vs ON) and B=2 concurrent peak (top), V3 to V4 speedup with zero weight repack (bottom left), and Wave 2 per-chip kernel memory bandwidth against 430 sustained / 512 peak GB/s (bottom right).",
        pillarsTitle: "Six Wave 2 V4 Kernel & Protocol Breakthroughs",
        pillars: [
          {
            title: "MOE_5X24 & Option B ROW_K4 (390-497 GB/s/chip)",
            spec: "91-116% of 430 GB/s sust · up to 97% of 512 GB/s peak",
            body: "Saturates GDDR6 bandwidth across 512 routed experts while LATUP_OPT_B beats OPT_A on LatentUp+Shared and lossless BF16 Ethernet All-Reduce cuts 35-38 us/2L at B=8 with zero precision loss."
          },
          {
            title: "mla_kv -31.3% Cut (0.166 -> 0.114 ms/2L)",
            spec: "HW SFPU FP32 scale · 8-burst KV coalescing · NH_c KM 148 -> 21 us",
            body: "Uses hardware SFPU FP32 sfpu_sa_scale_16, direct 16 KiB BF16 packing, channel-coalesced 8-burst KV DRAM reads (SA_L1_KV_RMAP0/1), and BRISC-overlapped alpha=exp to drop B1_42L to 15.01 ms."
          },
          {
            title: "1-Doorbell ENGRAM_ONCHIP + L3-Pinned m0 (5 us)",
            spec: "Zero host round-trips per Engram layer · MADV_HUGEPAGE + NTA m1..3",
            body: "Fuses L1/L11/L21/L31 Engram injection on-chip and overlaps L3-pinned m0 (0.005 ms) plus non-temporal m1..3 anchor prefetch directly behind DFly drafting."
          },
          {
            title: "1-Doorbell DFLY_FUSED (2.631 ms for 7 Steps)",
            spec: "12x10 tree argmax · 4-chip ETH consensus early-stop · conf=0.60",
            body: "Executes all 5 drafter layers, 7 draft steps, and 4-chip ETH early-stop consensus (hy4_eth_argmax4) behind one doorbell, tuned to the measured Bell-curve peak at --dfly-conf 0.60."
          },
          {
            title: "0-ULP B=1..8 Canonical FP32 Parity",
            spec: "max_abs = 0.000000e+00 · cos = 1.00000000 across 120K logits",
            body: "Unified 4-quarter-slice iHC Gram reduction and ascending expert_id FP32 MoE_DN accumulation eliminate batch-dependent FP32 ordering drift across B=1..8, guaranteeing 5/5 EXACT live DFly ON == OFF."
          },
          {
            title: "Zero-Firmware-Change 0-VRAM Vision EXACT Parity",
            spec: "Wave 2 ELF bit-identical (161,288 B, 0 RV32F, 0/480 canary) · 421 ms",
            body: "Resolved slim-firmware BH_CMD_EXEC_RING and BH_SA_BFP8_KV runtime paths with zero firmware edits, verifying exact DFly ON (421.3 ms) == OFF (543.6 ms) Vision parity at 0.0 MiB GDDR6."
          }
        ],
        domainsTitle: "V4 Live 5-Domain E2E, B=2 Concurrent & Long-Context Verification (hy4_v4_full_receipt.json)",
        domainsHeaders: ["V4 Workload / Domain", "DFly OFF (t/s)", "DFly ON E2E (t/s)", "Speedup / tau", "TTFT / Warm", "Parity & Quality"],
        domainsRows: [
          { highlight: true, cells: ["Python Code (B=1)", "63.06", "181.58 tok/s", "2.88x (tau 6.22)", "18.6 ms", "EXACT · Code 6/6 (147.2 t/s)"] },
          { highlight: true, cells: ["JSON / Structured (B=1)", "62.56", "144.26 tok/s", "2.31x (tau 4.76)", "16.0 ms", "EXACT · Valid JSON"] },
          { highlight: false, cells: ["Math / Reasoning (B=1)", "62.79", "119.29 tok/s", "1.90x (tau 3.98)", "16.0 ms", "EXACT · Math 10/10 (112.8 t/s)"] },
          { highlight: false, cells: ["EN Prose (B=1)", "62.27", "91.58 tok/s", "1.47x (tau 2.36)", "16.1 ms", "EXACT · PASS"] },
          { highlight: false, cells: ["KO Prose (B=1)", "62.42", "61.13 tok/s", "0.98x (tau 1.39)", "16.2 ms", "EXACT · 0 Hanzi"] },
          { highlight: true, cells: ["5-Domain Mean (B=1)", "62.62", "119.57 tok/s", "1.91x (84.0% sust BW)", "16.6 ms avg", "5/5 EXACT (1,444.9 GB/s eff)"] },
          { highlight: true, cells: ["B=2 Concurrent (Zero-Leak)", "2 active slots", "162.0 mean / 209.72 peak", "overlap = 1.0", "EN+KO 114.3 / Py+JSON 209.7", "0 leak · 0 Hanzi"] },
          { highlight: false, cells: ["32K / 128K NIAH Warm", "Cold 169 / 163 ptok/s", "117.91 / 114.36 tok/s", "tau 6.0 (onchip hit)", "195.9 / 206.9 ms", "2/2 PASS (7492 / 8319)"] },
          { highlight: false, cells: ["0-VRAM Vision + Thermal", "543.6 ms OFF ('Red')", "421.3 ms ON ('Red')", "SSE 970.7 ms (blue)", "0.0 MiB GDDR6", "EXACT · 39.57°C / 251 W"] }
        ]
      },
      v3Upgrade: {
        intro: "V3 (orig_rco_hq_sweet_v3, now the default profile in yunsooJ/hy4.1-flash-220b-gsq-rco-qb2 commit 5a9169d) moves 22 mid-to-late MoE tensors from BFP8 to BFP4 while preserving a strict zero-BFP2 floor (674 BFP8 + 74 BFP4, KL = 0.0, 16/16 greedy oracle exact). The 14.63 GiB saved in GDDR6 funds five silicon and runtime upgrades that turn Hy4.1-flash into a dual-user 2x256K long-context server.",
        svgCap: "Per-channel GDDR6 residency budget (sweet_v2 vs sweet_v3), 4K to 256K Path A and Path B warm TTFT against the 2.0 s gate, and live long-context Zero-PCIe plus B=2x4 concurrent DFly2.1 throughput.",
        pillarsTitle: "Five V3 Architectural Pillars",
        pillars: [
          {
            title: "On-Chip 4:1 Compressed Auto-Indexer (IDX_K_POOL)",
            spec: "1.246 ms at L0 · cnt=2048 sorted=1 · c0_vs_c1_diff=0",
            body: "Executes top-2048 sparse token selection directly across all 5 Baby RISC-V cores inside each Tensix tile (grp514_nz=128/128), keeping 32K, 128K, and 256K decode on the Zero-PCIe fast path at 56.01, 53.93, and 49.42-51.37 tok/s."
          },
          {
            title: "Dual-Slot 2x256K Zero-PCIe KV & Path B BAR4 WC DMA",
            spec: "926 MiB/ch KV+Idx · +3.55 GiB free · 21.7 GB/s restore",
            body: "Two full 256K slots stay resident in GDDR6 (3,966.49 / 4,080.00 MiB/ch). BH_HY4_OP_KV_DUMP parks cold slots to host DDR5 at 7.06 / 6.76 GB/s, and parallel BAR4 write-combining Path B DMA restores 256K in 731.6 ms (0.964-1.006 s total warm TTFT)."
          },
          {
            title: "True Dual-User B=2x4 Concurrent DFly2.1 Scheduling",
            spec: "91.31 tok/s short · 81.11 tok/s at 2x256K (502K active)",
            body: "Runs two simultaneous active streams on-chip with zero cross-slot leakage (v3_dual_slot_b2x4_bitexact: top1=8/8, min_hfinal_cos=1.000000). Short-context concurrent decoding matches single-stream greedy outputs 100% bit-for-bit."
          },
          {
            title: "Thread-Safe LRU OpenMP BPE Prefix Tokenizer Cache",
            spec: "Eliminates ~1.4 s CPU re-tokenization at 256K",
            body: "Caches verified BPE prefix tokenizations across concurrent HTTP threads with OpenMP acceleration, directly enabling 226 ms (4K) to 350 ms (256K) Path A on-chip warm TTFT."
          },
          {
            title: "Lock-Free Atomic-Page Hy4RopeCache (>1M Context)",
            spec: "Prewarmed 262,143 · race-free >300K · max_err 2.98e-8",
            body: "Replaces mutable RoPE buffers with lock-free atomic page pointers prewarmed through 256K and safely extendable past 300K-1M under simultaneous dual-user scheduling."
          }
        ],
        compareTitle: "V4 Default vs V3 Baseline vs V2 Precision Preset",
        compareHeaders: ["Dimension", "V4 Default (bh-hy4-v4, sweet_v3)", "V3 Baseline (bh-hy4-v3, sweet_v3)", "V2 Preset (orig_rco_hq_sweet_v2)"],
        compareRows: [
          { highlight: true, cells: ["HF Release / Profile", "fa5745b (zero-pcie-dfly default)", "5a9169d (prior default)", "zero-pcie-sweet-v2 (optional)"] },
          { highlight: false, cells: ["GDDR6 Weights (0 BFP2)", "93.04 GiB (0 repack · 31.75G/die w/ embed)", "93.04 GiB (3,966.5/4,080 MiB/ch)", "107.67 GiB (696 BFP8 + 52 BFP4)"] },
          { highlight: true, cells: ["Plain B=1 AR (DFly OFF)", "62.62 tok/s (+31.8% vs V3)", "47.44 tok/s", "47.62 tok/s"] },
          { highlight: true, cells: ["Single-User E2E (DFly ON)", "119.57 mean (181.6 Py / 144.3 JSON · 84% BW)", "45.6-90.1 tok/s", "85.53 avg / 123.83 peak tok/s"] },
          { highlight: true, cells: ["B=2 Concurrent Agg", "162.00 mean / 209.72 peak (0 leak)", "91.31 short / 81.11 at 2x256K", "Single-user (B=1x8)"] },
          { highlight: false, cells: ["Long-Ctx Warm TTFT & Dec", "32K 196 ms (117.9) · 128K 207 ms (114.4)", "32K 333 ms (56.0) · 256K 350 ms / 1.01 s", "32K 625 ms · 128K 1,775 ms"] },
          { highlight: false, cells: ["0-VRAM CPU Vision", "421 ms ON == 544 ms OFF EXACT (0 MiB)", "610.0 ms TTFT (0 MiB, OCR 7429)", "1,354.6 ms TTFT (0 MiB)"] },
          { highlight: true, cells: ["Verified Quality Receipts", "5/5 EXACT · Math 10/10 · Py 6/6 · 0 Hanzi", "KL=0.0 · 4/4 NIAH 4K-256K · Math 10/10", "Matched-32K AIME 100%, GPQA 96%, ARC 98%, KMMLU 70.9%/73.3%"] },
          { highlight: false, cells: ["Peak Die Temp / Power", "39.57°C / 251 W · 0 ETH retrains", "39.57°C · 0/480 canary · 0 ETH retrains", "42.01°C · 0/480 canary · 0 ETH retrains"] }
        ]
      },
      memoryIntro: "Hy4.1-flash separates massive lookup knowledge from dense reasoning weights. Every accelerator weight is packed directly from official BF16 safetensors with 64-byte strip alignment and zero double-quantization. In V3 (orig_rco_hq_sweet_v3), trimming weights to 93.04 GiB frees 468 MiB/ch so Dual-Slot 2x256K KV and the 4:1 compressed Indexer fit at 3,966.49 / 4,080.00 MiB/ch with 3.55 GiB headroom.",
      memorySvgCap: "Original sweet_v2 114.42 / 115.0 GiB GDDR6 + Host DDR5 residency architecture (compare with the V3 93.04 GiB Dual-Slot 2x256K channel budget in the chart above).",
      memoryHeaders: ["Subsystem / Tensor Class", "Device & Tier", "Precision (V3 / V2)", "Footprint", "Verification Gate"],
      memoryRows: [
        ["Attention, IndexPool, Routers, Shared Experts, Embeddings, lm_head, 5L DFly2.1", "4x Blackhole GDDR6", "BFP8 (674 V3 / 696 V2 groups)", "21.53 GiB BFP8 in V3", "Min cos 0.999958 · 0 align errors"],
        ["Critical Protected LatentMoE (V3: L21/24 gu+dn, L25/35/40/41 dn)", "4x Blackhole GDDR6", "BFP8 (Zero BFP2 / Zero IQ3)", "V3: 2L 8/8 + 4L 4/8 (V2: 6L + 18L)", "Avg cos 0.999971 · KL = 0.0 oracle"],
        ["Remaining LatentMoE (V3: 35L gu+dn + 4L gu · V2: 17L gu+dn + 18L gu)", "4x Blackhole GDDR6", "BFP4 (74 V3 / 52 V2 groups)", "V3: 71.51 GiB BFP4 (93.04 GiB total)", "Min cos 0.993840 (L23.dn) · 0 BFP2"],
        ["V3 Dual-Slot 2x256K KV + 4:1 Auto-Indexer + RT Scratch", "4x Blackhole GDDR6", "Compressed Latent KV + IDX_K_POOL", "926 + 62 MiB/ch (3,966.5/4,080)", "+113.5 MiB/ch (3.55 GiB free) · 31.04G/die"],
        ["4 Engram Lookup Shards (L1, L11, L21, L31 · 660M rows)", "Host DDR5 (mmap)", "Original BF16", "63.5B params · 0 MiB VRAM", "Hash 8/8 bit-exact · cos > 0.9999"],
        ["SigLIP2 Vision Tower + Multi-Turn Host-RAM KV Slot Pool", "Host Zen 5 + DDR5", "BF16 / BAR4 WC DMA Pool", "0.0 MiB GDDR6", "V3 Vision 610 ms · 256K Path B 1.01 s"]
      ],
      breakthroughIntro: "Seven real bare-metal incidents encountered from initial bring-up through the V3 dual-slot upgrade and how each was resolved with receipt-backed fixes.",
      breakthroughLabels: { sym: "Symptom", cause: "Root Cause", fix: "Verified Resolution" },
      breakthroughs: [
        {
          title: "V3 Re-Budgeting Unlocked Dual-Slot 2x256K, On-Chip 4:1 Indexer & <= 1.0 s 256K Warm TTFT",
          delta: "-14.63 GiB · 256K Warm 350 ms / 1.01 s",
          sym: "Under sweet_v2 (107.67 GiB), 32K+ prompts dropped off Zero-PCIe to 10-18 tok/s host-assisted decode, only one 128K slot fit on-chip, and CPU BPE re-tokenization added ~1.4 s on 256K warm turns.",
          cause: "3,446.5 MiB/ch of weights left insufficient GDDR6 for dual 256K KV + compressed IDX_K_POOL tables, while host-side sparse indexing and uncached BPE tokenization serialized long-context turns.",
          fix: "Packed orig_rco_hq_sweet_v3 at 93.04 GiB (0 BFP2, KL = 0.0), moved 4:1 top-2048 indexing onto 5-core Tensix firmware (1.246 ms), added BH_HY4_OP_KV_DUMP + 21.7 GB/s BAR4 WC Path B DMA, and cached BPE prefixes with lock-free RoPE. Result: 56.0/53.9/51.4 tok/s long-ctx Zero-PCIe, 350 ms Path A / 1.01 s Path B 256K warm TTFT, and 91.3 / 81.1 tok/s B=2x4 concurrency."
        },
        {
          title: "Eliminating BFP2 Restored Reasoning Fidelity Without Exceeding GDDR6 Caps",
          delta: "0 BFP2 · L41 cos 0.967 -> 0.985",
          sym: "The initial orig_rco_hq_sweet baseline placed BFP2 on select MoE layers, pulling final-layer hidden cosine down to 0.9669 on en_math and 0.9802 on ko_capital.",
          cause: "2-bit quantization variance accumulates across 41 routed LatentMoE layers and perturbs the 4-stream iHC residual mixing and Engram gating at Layer 21.",
          fix: "Enforced a strict BFP4 precision floor across both sweet_v2 (696 BFP8 + 52 BFP4, 100.0% AIME25 / 96.0% GPQA) and sweet_v3 (674 BFP8 + 74 BFP4, KL = 0.0, 16/16 greedy oracle exact)."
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
          fix: "Enforced automated Gate 2 ELF static audits on every V2 and V3 firmware build (V3 brisc_bh_hy4.bin 162,756 B: 0 forbidden FP, zeroed [0x10, 0x20) ARC scratch, BRISC stack 1,872/7,168 B, TRISC 304/384 B) and single-owner silicon lock discipline."
        },
        {
          title: "Per-Token P_b MLA Split Unlocked 100% Bit-Exact DFly2.1 Speculation",
          delta: "Bit-Exact V2 & V3 · 123.83 peak tok/s",
          sym: "Multi-token DFly2.1 speculative verification initially diverged from DFly-OFF greedy outputs on complex prompts.",
          cause: "Batch-verifying up to 8 drafted tokens overwrote shared MLA P_b intermediate buffers across token positions and used flat instead of tree-aware Engram n-gram context.",
          fix: "Split per-token P_b MLA slots in firmware and integrated exact tree-aware Engram hashing. Verified 100% bit-identical token IDs on both V2 (5/5) and V3 (3/3 + B=2x4 short dual-user exact greedy)."
        },
        {
          title: "SWA-1024 On-Chip Ring Accelerated Long Chain-of-Thought 3.19x",
          delta: "80.25 tok/s @ max_tokens=2048",
          sym: "Long reasoning requests with max_tokens=2048 fell back off the Zero-PCIe fast path even when prompts were only ~200 tokens long.",
          cause: "The runtime gated Zero-PCIe on prompt_len + max_tokens < 2048 and sized the on-chip sliding window at 512 tokens without ring wrap.",
          fix: "Expanded the on-chip sliding window to a circular SWA-1024 ring and gated Zero-PCIe cleanly by context tier. Verified 100% bit-exact parity across pos > 512 and pos > 1024 ring wraps at 80.25 tok/s (3.19x faster)."
        },
        {
          title: "Matched-32K Re-Run Eliminated Evaluation Truncation Bias (sweet_v2)",
          delta: "AIME25 90% -> 100% · GPQA 82% -> 96%",
          sym: "Initial AIME25 (16K cap: 90.0%) and GPQA-Diamond (8K cap: 82.0%) runs trailed official BF16 scores even though non-truncated accuracy was 100.0% on both suites.",
          cause: "High-effort reasoning traces routinely need 10K to 25K tokens; capping output at 8K/16K truncated 14/50 GPQA and 5/30 AIME25 items before final answer emission.",
          fix: "Re-ran every truncated item (zero cherry-picking) under official max_tokens=32768 on orig_rco_hq_sweet_v2: AIME25 rose to 30/30 (100.0%) and GPQA-Diamond rose to 48/50 (96.0%), confirming zero quantization degradation."
        }
      ],
      benchIntro: "All verification receipts are separated cleanly by preset: V3 Default (orig_rco_hq_sweet_v3, 93.04 GiB) is verified across Gates 1-4, Golden BF16 Oracle parity, Math/Python/Korean quality, 4K-256K NIAH, and B=2x4 dual-user concurrency; optional V2 Precision Preset (orig_rco_hq_sweet_v2, 107.67 GiB) carries the full Matched-32K AIME25, GPQA-Diamond, ARC-Challenge, and 45-subject KMMLU receipts.",
      v3BenchTitle: "V3 Default (orig_rco_hq_sweet_v3) Gate 1-4 Silicon & Quality Receipts",
      v3BenchHeaders: ["V3 Verification Suite", "Verified Result (sweet_v3)", "Reference / Gate", "Hardware & Thermal"],
      v3BenchRows: [
        { highlight: true, cells: ["Gate 1 Packer (sweet_v3)", "93.04 GiB (674 BFP8 + 74 BFP4, 0 BFP2)", "3,966.5 / 4,080 MiB/ch (+3.55 GiB free)", "0 align errors · min BFP4 cos 0.99384"] },
        { highlight: false, cells: ["Gate 2 V3 Firmware Silicon Suite", "10/10 PASS (DMA 7.06/6.76 GB/s)", "B=2x4 cos=1.0 · 4:1 Idx 1.246 ms (0 diff)", "0 RV32F · 0/480 canary · 28.68°C"] },
        { highlight: true, cells: ["Gate 3 BF16 Golden Oracle", "KL = 0.0 · 16/16 greedy · 18/20 top-20", "8/8 Engram exact · 4/4 coh · 2/2 DFly", "ko logits 0.9893 · en logits 0.9796"] },
        { highlight: true, cells: ["Gate 4 Math + Python + Korean", "Math 10/10 (100%) · Python 6/6 (100%) · KO 3/3", "0 Hanzi · ko_math 86.85 tok/s", "3/3 DFly lossless (90.1 / 77.6 / 39.6 t/s)"] },
        { highlight: true, cells: ["Gate 4 B=2x4 Dual-User Concurrent", "Short 91.31 t/s sum · 2x256K 81.11 t/s sum", "overlap=1.0 · 100% greedy (short) · 0 leak", "502,067 active tok · 39.57°C peak"] }
      ],
      benchSvgCap: "V2 Precision Preset (orig_rco_hq_sweet_v2): Matched-32K reasoning accuracy vs Official BF16 & ISTA-DASLab (left) and 45-subject Korean KMMLU / KMMLU-HARD comparison vs Muse-Glimmer-1.5-30B (right).",
      reasoningTitle: "V2 Precision Preset (orig_rco_hq_sweet_v2): Matched-32K Reasoning Verification",
      reasoningHeaders: ["Benchmark", "QB2 sweet_v2 (Preset)", "Official BF16", "ISTA Q3_K_S", "ISTA IQ2_S", "Delta vs BF16", "Breakdown / Thermal"],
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
      kmmluTitle: "V2 Precision Preset (orig_rco_hq_sweet_v2): Korean 45-Subject KMMLU vs Muse-Glimmer-1.5-30B",
      kmmluHeaders: ["Evaluation Suite", "Hy4.1-flash 220B (sweet_v2)", "Muse 30B RCO (QB2)", "Muse 30B BF16", "Gain vs Muse RCO", "Domain Highlights"],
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
      kmmluNote: "*Muse-Glimmer-1.5 CoT used a shorter non-reasoning response format tailored to 2K outputs, whereas Hy4.1-flash high-effort reasoning excels at 4K+ budgets (KMMLU-HARD CoT 73.33%, non-truncated 85.96%). All Matched-32K and KMMLU scores above were evaluated on orig_rco_hq_sweet_v2.",
      longctxIntro: "V3 (orig_rco_hq_sweet_v3) brings 4K to 256K Needle-in-a-Haystack retrieval, sub-second Path A and Path B warm slot restoration, dual-user 2x256K concurrency, 610 ms 0-VRAM CPU Vision, and 39.57°C peak thermal endurance into one continuous daemon.",
      niahHeaders: ["Context / Workload (V3 sweet_v3)", "Active Tokens", "Cold Prefill", "Path A Warm", "Path B RAM DMA", "Zero-PCIe Decode", "Recall / Isolation"],
      niahRows: [
        ["4K NIAH Bucket", "4,146 tok", "30.59 s (135.5 t/s)", "226.2 ms (135x)", "On-chip resident", "28.8 tok/s (short)", "PASS (4729 Hz)"],
        ["32K NIAH Bucket", "32,363 tok", "271.6 s (119.2 t/s)", "332.7 ms (816x)", "285.3 ms (95 ms DMA)", "56.01 tok/s (tau 3.97)", "PASS (5813 Hz)"],
        ["128K NIAH Bucket", "130,368 tok", "727.4 s (179.2 t/s)", "337.5 ms (2,155x)", "524.6 ms (357 ms DMA)", "53.93 tok/s (tau 3.85)", "PASS (7492 Hz)"],
        ["256K NIAH Bucket", "257,108 tok", "1,408-2,256 s (114-174 t/s)", "349.8 ms (6,450x)", "0.964-1.006 s (732 ms)", "49.42-51.37 tok/s", "PASS (9643 Hz)"],
        ["Dual-User 2x256K (B=2x4)", "502,067 tok (2 slots)", "Dual-slot resident", "669.2 / 344.4 ms", "overlap = 1.0", "81.11 sum (69.51 wall)", "Zero cross-slot leak*"],
        ["Short-Ctx Dual-User (B=2x4)", "82 + 54 tok (2 slots)", "0.32-0.40 s TTFT", "Slot 0 + Slot 1", "overlap = 1.0", "91.31 sum (65.83 wall)", "100% exact greedy A & B"]
      ],
      niahNote: "*In Dual-User 2x256K (502,067 combined tokens), Slot 0 recalled 9643 Hz cleanly and Slot 1 stayed 100% isolated inside its own oceanography document with zero cross-slot contamination (Slot 1's no_think reply blended two adjacent oceanography numbers 3540 and 2954 into 3549 Hz).",
      visionCards: [
        {
          title: "0-VRAM CPU SigLIP2 Vision Worker (V3: 610 ms TTFT)",
          spec: "0.0 MiB GDDR6 · 610.0 ms TTFT (2.2x faster than V2 1,355 ms) · 28.0 tok/s",
          body: "Runs the full Hy4.1-flash SigLIP2-So400m vision tower on host Zen 5 AVX-512 cores (3072-dim projected embeddings, up to 1,048,576 pixels), consuming zero accelerator memory so GDDR6 stays dedicated to 220B weights and Dual-Slot 2x256K KV. Live V3 multimodal verification read OCR digits (7429) cleanly."
        },
        {
          title: "Thermal, Link & API Endurance (V3: 39.57°C Peak)",
          spec: "V3 peak 39.57°C (V2 42.01°C, cap 85°C) · 0/480 canary · 0 ETH retrains",
          body: "Across full V3 Gate 2-4 silicon stress (10/10 firmware suite, 4K-256K NIAH, Dual-User 2x256K, Math 10/10, Python 6/6, Korean 3/3) and V2's 3,652+ Matched-32K/KMMLU requests, die temperatures stayed more than 42°C below the 85°C hardware watchdog with zero ETH retrains and zero uncorrectable codewords."
        }
      ],
      deployIntro: "The V4 Extreme Roofline default runtime (bh-hy4-v4 on orig_rco_hq_sweet_v3, --dfly-conf 0.60) and the optional Matched-32K precision preset (orig_rco_hq_sweet_v2) ship together in one public Hugging Face package (commit fa5745b, tt-model-manager schema 5.1, community catalog listed).",
      deployCodeTitle: "Four Ready-to-Serve Profiles on QuietBox 2 (V4 Commit fa5745b)",
      deployCode: "# Default V4: 1-Doorbell Engram + DFly2.1 (--dfly-conf 0.60) + Dual-Slot 2x256K + 0-VRAM Vision\ntt-model serve yunsooJ/hy4.1-flash-220b-gsq-rco-qb2\n\n# Text-only V4 (disables CPU SigLIP2 Vision for lower host DDR5 usage)\ntt-model serve yunsooJ/hy4.1-flash-220b-gsq-rco-qb2 --profile zero-pcie-novision\n\n# Deterministic Autoregressive V4 (DFly2.1 OFF, 62.62 tok/s AR baseline)\ntt-model serve yunsooJ/hy4.1-flash-220b-gsq-rco-qb2 --profile zero-pcie-nodfly\n\n# Optional Matched-32K Max-Precision Preset (orig_rco_hq_sweet_v2, 107.67 GiB)\ntt-model serve yunsooJ/hy4.1-flash-220b-gsq-rco-qb2 --profile zero-pcie-sweet-v2",
      copyLabel: "Copy Default Command",
      copiedLabel: "Copied",
      sourcesTitle: "Primary Sources & Verification Artifacts",
      sources: [
        { label: "Hugging Face Published V4 Package (commit fa5745b): yunsooJ/hy4.1-flash-220b-gsq-rco-qb2", url: "https://huggingface.co/yunsooJ/hy4.1-flash-220b-gsq-rco-qb2" },
        { label: "GitHub Sanitized Receipts & Logs (40 files: V4 + V3 + V2): models/hy4.1-flash-220b/receipts/", url: "https://github.com/controlguy-ys/tt-notes/tree/main/models/hy4.1-flash-220b/receipts" },
        { label: "QB2 4x 1-Chip P150 Studio Mode (studio-4x1 toggleable sibling mode)", url: "./studio-4x1.html?lang=en" },
        { label: "Upstream Model Weights: tencent/Hy4.1-flash", url: "https://huggingface.co/tencent/Hy4.1-flash" },
        { label: "QuietBox 2 Technical Observatory Hub", url: "./index.html?lang=en" }
      ],
      footerLead: "Tenstorrent QuietBox 2 · Hy4.1-flash 220B V4 Technical Report (bh-hy4-v4 Default + sweet_v2 Preset)"
    },

    ko: {
      pageTitle: "QuietBox 2의 Hy4.1-flash 220B: V4 극한 루프라인 (파이썬 181.6, B=2 209.7) 및 Matched-32K 리포트",
      h1: "QuietBox 2의 Hy4.1-flash 220B",
      subtitle: "4개의 Blackhole P300c 칩에서 V4 극한 루프라인 기본 서빙(평균 119.6, 파이썬 181.6, B=2 피크 209.7 tok/s, 유효 BW 84.0%, 5/5 비트 일치, 듀얼 2x256K, 0-VRAM 비전 일치)과 선택형 sweet_v2 Matched-32K 프리셋을 함께 제공합니다.",
      meta: [
        "V4 기본 (HF fa5745b): orig_rco_hq_sweet_v3 (93.04 GiB, BFP2 0개, Wave 2 단일 도어벨 Engram + DFly)",
        "V4 루프라인: 단일 AR 62.62 · 평균 119.57 (파이썬 181.58 / JSON 144.26 / 수학 119.29) · B=2 162.0 / 209.72 피크",
        "V2 프리셋: orig_rco_hq_sweet_v2 (107.67 GiB · AIME25 100% · GPQA 96% · ARC-C 97.99% · KMMLU-HARD 73.3%)",
        "내구성: V4 최고 39.57°C / 251 W · 5/5 비트 일치 · 비전 일치 (0 MiB) · ETH 재연결 0회"
      ],
      headerLinks: {
        hub: "QuietBox 2 대시보드",
        hf: "Hugging Face V4 패키지 ↗",
        receipts: "실측 로그 (GitHub) ↗"
      },
      toc: {
        overview: "개요 및 핵심 지표",
        explorer: "아키텍처 · 최적화 탐색기",
        v4roofline: "V4 극한 루프라인",
        v3upgrade: "V3 듀얼 슬롯 2x256K",
        memory: "GDDR6 + DDR5 메모리 배치",
        breakthroughs: "핵심 병목 해결 기록",
        benchmarks: "V4/V3 검증 · V2 Matched-32K",
        longctx: "4K-256K NIAH · 비전 · 열 내구",
        deploy: "4종 프로파일 실행 및 출처"
      },
      tocMeta: {
        title: "실리콘 검증 요약",
        items: [
          "모델: tencent/Hy4.1-flash (총 220B · 활성 13B)",
          "하드웨어: 4× Blackhole P300c (480 Tensix · 8링크 400G ETH)",
          "V4 기본: sweet_v3 (평균 119.6 · 파이썬 181.6 · B=2 209.7)",
          "V2 프리셋: sweet_v2 (107.67 GiB · AIME25 100% · GPQA 96%)"
        ]
      },
      kpis: [
        {
          label: "V4 단일 E2E (DFly ON)",
          value: "119.6 / 181.6 t/s",
          tone: "accent",
          sub: "5도메인 평균 / 파이썬 (tau 6.22) · 유효 BW 84.0% · 5/5 일치"
        },
        {
          label: "V4 B=2 동시 · 단일 AR",
          value: "209.7 / 62.6 t/s",
          tone: "good",
          sub: "B=2 피크 (평균 162.0, 누출 0) · 단일 AR V3 대비 +31.8%"
        },
        {
          label: "V4 장문 웜 · 듀얼 2x256K",
          value: "196 / 207 ms",
          tone: "good",
          sub: "32K (117.9 t/s) · 128K (114.4 t/s) · 256K 350 ms / 1.01초"
        },
        {
          label: "V2 Matched-32K 프리셋",
          value: "100.0% / 96.0%",
          tone: "good",
          sub: "sweet_v2 AIME25 30/30 · GPQA 48/50 · KMMLU-HARD CoT 73.3%"
        }
      ],
      bannerAlt: "4개의 Tenstorrent Blackhole P300c 다이가 8링크 이더넷 링과 호스트 DDR5 Engram 메모리를 결합해 Hy4.1-flash 220B를 실행하는 하드웨어 일러스트",
      bannerCap: "4개의 Blackhole P300c 칩을 하나의 가상 가속기로 묶어 220B 모델을 구동합니다. V4는 기존 93.04 GiB sweet_v3 캐시를 재패킹 없이 그대로 활용해 Wave 2 단일 도어벨 Engram + DFly2.1, MOE_5X24(390-497 GB/s), 듀얼 2x256K KV를 실행합니다.",
      overviewBody: [
        "2,200억 파라미터급 멀티모달 MoE 모델을 데스크톱 워크스테이션 한 대에 올리면 통상 파괴적인 2비트 양자화나 느린 CPU 오프로딩을 감수해야 합니다. Hy4.1-flash는 하드웨어 경계에 맞춰 635억 개의 희소 Engram 조회 파라미터를 호스트 DDR5 mmap 비동기 프리페치(GDDR6 0 MiB)로 분리하고, 4개 Blackhole P300c 전체를 42층 트랜스포머 백본, 512-전문가 LatentMoE, 5층 DFly2.1 드래프터, 듀얼 2x256K 온칩 KV에 집중합니다.",
        "V4 극한 루프라인 릴리즈(bh-hy4-v4, HF 커밋 fa5745b, 기존 93.04 GiB orig_rco_hq_sweet_v3 재패킹 0건, BFP2 0개)는 Wave 2 단일 도어벨 ENGRAM_ONCHIP, 단일 도어벨 DFLY_FUSED(2.63 ms), Option B ROW_K4, MOE_5X24(390-497 GB/s = 지속 BW 91-116%), mla_kv -31.3%, 그리고 0-ULP B=1..8 정규 FP32 합산을 도입했습니다. 실측 결과 단일 AR 62.62 tok/s(V3 대비 +31.8%), 5도메인 평균 119.57 tok/s(파이썬 181.58, JSON 144.26, 수학 119.29; 유효 BW 1,444.9 GB/s = 84.0%), B=2 평균 162.0 / 피크 209.72 tok/s, 5/5 무손실 비트 일치, 32K/128K 웜 TTFT 196-207 ms(114-118 tok/s), 수학 10/10, 코드 6/6, 0-VRAM 비전 일치를 39.57°C / 251 W에서 달성했습니다. 선택형 sweet_v2 Matched-32K 프리셋(107.67 GiB, --profile zero-pcie-sweet-v2; AIME25 100%, GPQA 96%, ARC-C 97.99%, KMMLU-HARD CoT 73.33%)도 함께 유지됩니다."
      ],
      sections: {
        explorer: "인터랙티브 아키텍처 및 최적화 단계 탐색기",
        v4roofline: "V4 극한 루프라인: 파이썬 181.6, B=2 209.7 및 Wave 2 커널",
        v3upgrade: "V3 듀얼 슬롯 2x256K 기반 및 온칩 4:1 인덱서",
        memory: "이중 양자화 없는 메모리 배치 (GDDR6 + DDR5)",
        breakthroughs: "핵심 병목 해결 기록 및 돌파구",
        benchmarks: "V4/V3 프로덕션 게이트 및 V2 Matched-32K · KMMLU 검증",
        longctx: "장문 컨텍스트 NIAH (4K-256K), 듀얼 2x256K, 비전 및 내구성",
        deploy: "4종 프로파일 실행 및 1차 실측 출처"
      },
      explorerUi: {
        modeEvolution: "8단계 최적화 타임라인",
        modeLayers: "42개 레이어 정밀도·모듈 맵",
        stageLabel: "최적화 마일스톤 선택",
        telemetry: ["디코드 속도", "장문 / 웜 TTFT", "정합성 / 게이트", "GDDR6 사용량", "해결한 핵심 병목"],
        pipelineTitle: "활성 하드웨어 데이터플로우",
        presetV3: "V3 기본 (sweet_v3, 93.04 GiB)",
        presetV2: "V2 프리셋 (sweet_v2, 107.67 GiB)",
        layerHint: "V3 기본(sweet_v3)과 V2 고정밀 프리셋(sweet_v2)을 전환하고 42개 트랜스포머 레이어(L00-L41) 중 원하는 칸을 클릭하면 어텐션 엔진, 512-전문가 LatentMoE 정밀도, Engram DDR5 샤드 연결, 실측 패킹 코사인 유사도를 확인할 수 있습니다.",
        legendV3: {
          bfp8: "MoE BFP8/BFP8 (2층: L21, L24 + L0 밀집)",
          hybrid: "MoE BFP4 gu / BFP8 dn (4층: L25, L35, L40, L41)",
          bfp4: "MoE BFP4/BFP4 (35층, BFP2 0개)",
          engram: "Engram DDR5 훅 (4층)"
        },
        legendV2: {
          bfp8: "MoE BFP8/BFP8 (6층 + L0 밀집)",
          hybrid: "MoE BFP4 gu / BFP8 dn (18층)",
          bfp4: "MoE BFP4/BFP4 (17층, BFP2 0개)",
          engram: "Engram DDR5 훅 (4층)"
        },
        inspFields: {
          attn: "어텐션 엔진",
          ffn: "FFN / LatentMoE",
          prec: "패킹 포맷",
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
          title: "Zero-BFP2 orig_rco_hq_sweet_v2 및 Matched-32K 프리셋",
          tps: "85.5 / 123.8 tok/s",
          slope: "128K 웜 1.77초",
          gate: "AIME 100% / GPQA 96%",
          mem: "114.42 / 115 GiB",
          fix: "BFP2 전량 제거 + 0-VRAM SigLIP2 CPU 비전",
          activeNodes: ["bh", "eth", "dfly", "kv", "engram", "vision"],
          desc: "남아 있던 BFP2 MoE 텐서를 모두 BFP4/BFP8로 교체(696 BFP8 + 52 BFP4, BFP2 0개)해 정합성을 회복하고, AIME25 100.0%, GPQA-Diamond 96.0%, ARC-Challenge 97.99%, KMMLU-HARD CoT 73.33% 및 0.0 MiB VRAM CPU 비전을 완성했습니다."
        },
        {
          id: "s7",
          short: "V3: 2x256K + B=2x4",
          badge: "350ms / 91.3 t/s",
          title: "V3 듀얼 슬롯 2x256K, 온칩 4:1 인덱서 및 B=2x4 DFly2.1",
          tps: "91.3 / 81.1 tok/s",
          slope: "256K 웜 350ms",
          gate: "KL=0.0 · NIAH 4/4",
          mem: "93.04 GiB (+3.55G)",
          fix: "온칩 4:1 인덱서 + 듀얼 2x256K + Path B DMA",
          activeNodes: ["host", "engram", "vision", "pcie", "bh", "eth", "kv", "dfly"],
          desc: "orig_rco_hq_sweet_v3로 가중치를 93.04 GiB(V2 대비 -14.63 GiB, BFP2 0개 유지)로 최적화해 듀얼 슬롯 2x256K KV와 온칩 4:1 인덱서를 3,966.5/4,080 MiB/ch에 통합했습니다. 장문 56.0/53.9/51.4 tok/s Zero-PCIe 디코드, 256K 웜 350 ms / 1.01초, B=2x4 동시 서빙을 달성했습니다."
        },
        {
          id: "s8",
          short: "V4: 극한 루프라인",
          badge: "181.6 Py / 209.7 B2",
          title: "V4 극한 루프라인: Wave 2 단일 도어벨 Engram + DFly 및 0-ULP 일치",
          tps: "119.6 / 181.6 / 209.7",
          slope: "128K 207ms (114 t/s)",
          gate: "5/5 일치 · 비전 일치",
          mem: "93.04 GiB (재패킹 0)",
          fix: "MOE_5X24 (497 GB/s) + 단일 도어벨 + 0-ULP",
          activeNodes: ["host", "engram", "vision", "pcie", "bh", "eth", "kv", "dfly"],
          desc: "기존 sweet_v3 캐시 그대로(재패킹 0) Wave 2 단일 도어벨 ENGRAM_ONCHIP(L3 m0 5 us), 단일 도어벨 DFLY_FUSED(2.63 ms), Option B ROW_K4, MOE_5X24(390-497 GB/s), mla_kv -31.3%, 0-ULP B=1..8 정규 합산을 적용했습니다. 단일 AR 62.62(+31.8%), 5도메인 평균 119.57(파이썬 181.58, JSON 144.26, 수학 119.29; 유효 BW 84.0%), B=2 피크 209.72 tok/s, 32K/128K 웜 196-207 ms, 비전 일치를 39.57°C / 251 W에서 달성했습니다."
        }
      ],
      pipelineNodes: [
        { id: "host", label: "Ryzen 7 9700X", sub: "L3 m0 5 us · LRU BPE · 락프리 RoPE" },
        { id: "engram", label: "단일 도어벨 Engram", sub: "63.5B mmap · DFly와 완전 중첩" },
        { id: "vision", label: "0-VRAM ViT CPU", sub: "SigLIP2 · V4 421 ms 일치" },
        { id: "pcie", label: "4x PCIe Gen4 x4", sub: "KV 덤프 7.0 GB/s · Path B 21.7 GB/s" },
        { id: "bh", label: "4x Blackhole P300c", sub: "MOE_5X24 497 GB/s · 0-ULP B=1..8" },
        { id: "eth", label: "8링크 400G ETH", sub: "무손실 BF16 AR · 재연결 0회" },
        { id: "kv", label: "2x256K 듀얼 슬롯 KV", sub: "mla_kv -31.3% · 128K 207 ms" },
        { id: "dfly", label: "단일 도어벨 DFLY_FUSED", sub: "2.63 ms (7s) · conf=0.60 · B=2 209.7" }
      ],
      v4Roofline: {
        intro: "V4(bh-hy4-v4, yunsooJ/hy4.1-flash-220b-gsq-rco-qb2 커밋 fa5745b 기본 런타임)는 기존 93.04 GiB orig_rco_hq_sweet_v3 캐시를 재패킹 없이 그대로 사용하면서 라이브 HTTP SSE E2E 처리량을 4칩 지속 GDDR6 루프라인의 84.0%(1,444.9 / 1,720 GB/s)까지 끌어올리고 5/5 무손실 비트 일치를 유지했습니다.",
        svgCap: "5개 도메인 무손실 E2E 처리량(DFly OFF 대 ON) 및 B=2 동시 피크(상단), 재패킹 0건 V3->V4 도약(하단 좌), Wave 2 칩당 커널 메모리 대역폭(하단 우).",
        pillarsTitle: "Wave 2 V4 6대 커널 · 프로토콜 돌파구",
        pillars: [
          {
            title: "MOE_5X24 및 Option B ROW_K4 (칩당 390-497 GB/s)",
            spec: "지속 430 GB/s의 91-116% · 피크 512 GB/s의 최대 97%",
            body: "512개 라우팅 전문가 구간에서 GDDR6 대역폭을 한계까지 채우고 LATUP_OPT_B와 무손실 BF16 이더넷 All-Reduce(B=8에서 35-38 us/2L 단축)를 결합했습니다."
          },
          {
            title: "mla_kv -31.3% 단축 (0.166 -> 0.114 ms/2L)",
            spec: "하드웨어 SFPU FP32 스케일 · 8-버스트 KV 통합 · KM 리팩 148 -> 21 us",
            body: "하드웨어 SFPU FP32 sfpu_sa_scale_16, 직접 16 KiB BF16 패킹, 채널 통합 8-버스트 KV DRAM 읽기(SA_L1_KV_RMAP0/1), BRISC 중첩 alpha=exp로 B1_42L을 15.01 ms로 낮췄습니다."
          },
          {
            title: "단일 도어벨 ENGRAM_ONCHIP + L3 고정 m0 (5 us)",
            spec: "Engram 층별 호스트 왕복 0회 · MADV_HUGEPAGE + NTA m1..3",
            body: "L1/L11/L21/L31 Engram 주입을 온칩으로 융합하고 L3 고정 m0(0.005 ms) 및 비시간적 m1..3 앵커 프리페치를 DFly 드래프팅 뒤에 완전 중첩시켰습니다."
          },
          {
            title: "단일 도어벨 DFLY_FUSED (7스텝 2.631 ms)",
            spec: "12x10 트리 argmax · 4칩 ETH 조기 중단 합의 · conf=0.60",
            body: "5층 드래프터, 7스텝 드래프팅, 4칩 ETH 조기 중단 합의(hy4_eth_argmax4)를 단일 도어벨로 통합하고 실측 최적점 --dfly-conf 0.60으로 튜닝했습니다."
          },
          {
            title: "0-ULP B=1..8 정규 FP32 비트 일치",
            spec: "120K 로짓 전체 max_abs = 0.000000e+00 · cos = 1.00000000",
            body: "4분할 iHC Gram 합산 순서 통일과 오름차순 expert_id FP32 MoE_DN 누적으로 배치 크기 변화에 따른 1-ULP 발산을 원천 제거해 5/5 라이브 DFly ON == OFF 비트 일치를 보장합니다."
          },
          {
            title: "펌웨어 무변경 0-VRAM 비전 비트 일치 복원",
            spec: "Wave 2 ELF 비트 동일 (161,288 B, RV32F 0, 카나리 0/480) · 421 ms",
            body: "슬림 빌드 런타임의 BH_CMD_EXEC_RING 및 BH_SA_BFP8_KV 경로를 펌웨어 수정 없이 해결해 GDDR6 0.0 MiB에서 DFly ON(421.3 ms) == OFF(543.6 ms) 비전 일치를 검증했습니다."
          }
        ],
        domainsTitle: "V4 라이브 5도메인 E2E, B=2 동시 및 장문 검증 (hy4_v4_full_receipt.json)",
        domainsHeaders: ["V4 워크로드 / 도메인", "DFly OFF (t/s)", "DFly ON E2E (t/s)", "가속 / tau", "TTFT / 웜", "정합성 및 품질"],
        domainsRows: [
          { highlight: true, cells: ["파이썬 코드 (B=1)", "63.06", "181.58 tok/s", "2.88배 (tau 6.22)", "18.6 ms", "비트 일치 · 코드 6/6 (147.2 t/s)"] },
          { highlight: true, cells: ["JSON 구조화 (B=1)", "62.56", "144.26 tok/s", "2.31배 (tau 4.76)", "16.0 ms", "비트 일치 · 유효 JSON"] },
          { highlight: false, cells: ["수학 추론 (B=1)", "62.79", "119.29 tok/s", "1.90배 (tau 3.98)", "16.0 ms", "비트 일치 · 수학 10/10 (112.8 t/s)"] },
          { highlight: false, cells: ["영문 산문 (B=1)", "62.27", "91.58 tok/s", "1.47배 (tau 2.36)", "16.1 ms", "비트 일치 · 통과"] },
          { highlight: false, cells: ["한국어 산문 (B=1)", "62.42", "61.13 tok/s", "0.98배 (tau 1.39)", "16.2 ms", "비트 일치 · 한자 0"] },
          { highlight: true, cells: ["5개 도메인 평균 (B=1)", "62.62", "119.57 tok/s", "1.91배 (유효 BW 84.0%)", "평균 16.6 ms", "5/5 비트 일치 (1,444.9 GB/s)"] },
          { highlight: true, cells: ["B=2 동시 실행 (누출 0)", "활성 슬롯 2개", "평균 162.0 / 피크 209.72", "overlap = 1.0", "영+한 114.3 / 파이썬+JSON 209.7", "슬롯 누출 0 · 한자 0"] },
          { highlight: false, cells: ["32K / 128K NIAH 웜", "콜드 169 / 163 ptok/s", "117.91 / 114.36 tok/s", "tau 6.0 (온칩 히트)", "195.9 / 206.9 ms", "2/2 통과 (7492 / 8319)"] },
          { highlight: false, cells: ["0-VRAM 비전 · 열 내구", "543.6 ms OFF ('Red')", "421.3 ms ON ('Red')", "SSE 970.7 ms (blue)", "GDDR6 0.0 MiB", "비트 일치 · 39.57°C / 251 W"] }
        ]
      },
      v3Upgrade: {
        intro: "V3(orig_rco_hq_sweet_v3, yunsooJ/hy4.1-flash-220b-gsq-rco-qb2 커밋 5a9169d 기본 프로파일)는 중후반 MoE 텐서 22개를 BFP8에서 BFP4로 재할당하면서도 BFP2 0개 원칙을 유지했습니다(674 BFP8 + 74 BFP4, KL = 0.0, 오라클 16/16 그리디 일치). 확보한 GDDR6 14.63 GiB를 바탕으로 5대 실리콘·런타임 업그레이드를 결합해 듀얼 사용자 2x256K 장문 서버를 구현했습니다.",
        svgCap: "채널당 GDDR6 상주 예산(sweet_v2 대 sweet_v3), 4K-256K Path A 및 Path B 웜 TTFT(2.0초 목표선 대비), 실측 장문 Zero-PCIe 및 B=2x4 동시 DFly2.1 처리량.",
        pillarsTitle: "V3 5대 핵심 아키텍처 업그레이드",
        pillars: [
          {
            title: "온칩 4:1 압축 자동 인덱서 (IDX_K_POOL)",
            spec: "L0 1.246 ms · cnt=2048 sorted=1 · c0_vs_c1_diff=0",
            body: "각 Tensix 타일의 5개 Baby RISC-V 코어에서 직접 상위 2048 희소 토큰을 선별(grp514_nz=128/128)해 32K, 128K, 256K 장문 디코드를 호스트 이탈 없이 56.01, 53.93, 49.42-51.37 tok/s Zero-PCIe 고속 경로로 유지합니다."
          },
          {
            title: "듀얼 슬롯 2x256K Zero-PCIe KV 및 Path B BAR4 WC DMA",
            spec: "926 MiB/ch KV+인덱서 · 여유 +3.55 GiB · 복원 21.7 GB/s",
            body: "256K 슬롯 2개를 GDDR6에 동시 상주(3,966.49 / 4,080.00 MiB/ch)시키고, 유휴 슬롯은 BH_HY4_OP_KV_DUMP(7.06 / 6.76 GB/s)로 DDR5에 보관한 뒤 병렬 BAR4 WC Path B DMA로 256K를 731.6 ms(총 웜 TTFT 0.964-1.006초)에 복원합니다."
          },
          {
            title: "실제 2인 동시 B=2x4 DFly2.1 스케줄링",
            spec: "단문 91.31 tok/s · 2x256K 81.11 tok/s (활성 502K 토큰)",
            body: "슬롯 간 누출 0건(v3_dual_slot_b2x4_bitexact: top1=8/8, min_hfinal_cos=1.000000)으로 두 스트림을 온칩에서 동시에 추론합니다. 단문 동시 실행 시 양쪽 모두 단독 그리디 출력과 100% 비트 일치합니다."
          },
          {
            title: "스레드 안전 LRU OpenMP BPE 프리픽스 토크나이저 캐시",
            spec: "256K 멀티턴 반복 CPU 재토크나이징 ~1.4초 제거",
            body: "동시 HTTP 스레드 간 검증된 BPE 프리픽스 토큰화 결과를 OpenMP 병렬 캐싱해 4K(226 ms)부터 256K(350 ms)까지 Path A 온칩 웜 TTFT를 즉시 확보합니다."
          },
          {
            title: "락프리 원자적 페이지 Hy4RopeCache (1M+ 컨텍스트)",
            spec: "262,143 사전 워밍 · 300K+ 무경합 확장 · max_err 2.98e-8",
            body: "가변 RoPE 버퍼를 락프리 원자적 페이지 포인터로 교체해 256K까지 즉시 응답하고 2인 동시 스케줄링 중에도 300K-1M 구간으로 경합 없이 확장됩니다."
          }
        ],
        compareTitle: "V4 기본 대 V3 기준선 대 V2 고정밀 프리셋 비교",
        compareHeaders: ["비교 항목", "V4 기본 (bh-hy4-v4, sweet_v3)", "V3 기준선 (bh-hy4-v3, sweet_v3)", "V2 프리셋 (orig_rco_hq_sweet_v2)"],
        compareRows: [
          { highlight: true, cells: ["HF 커밋 / 프로파일", "fa5745b (zero-pcie-dfly 기본)", "5a9169d (이전 기본)", "zero-pcie-sweet-v2 (선택)"] },
          { highlight: false, cells: ["GDDR6 가중치 (BFP2 0)", "93.04 GiB (재패킹 0 · 칩당 31.75G)", "93.04 GiB (3,966.5/4,080 MiB/ch)", "107.67 GiB (696 BFP8 + 52 BFP4)"] },
          { highlight: true, cells: ["단일 B=1 AR (DFly OFF)", "62.62 tok/s (V3 대비 +31.8%)", "47.44 tok/s", "47.62 tok/s"] },
          { highlight: true, cells: ["단일 E2E (DFly ON)", "평균 119.57 (Py 181.6 / JSON 144.3 · BW 84%)", "45.6-90.1 tok/s", "평균 85.53 / 최고 123.83 tok/s"] },
          { highlight: true, cells: ["B=2 동시 합산", "평균 162.00 / 피크 209.72 (누출 0)", "단문 91.31 / 2x256K 81.11", "단일 사용자 (B=1x8)"] },
          { highlight: false, cells: ["장문 웜 TTFT 및 디코드", "32K 196 ms (117.9) · 128K 207 ms (114.4)", "32K 333 ms (56.0) · 256K 350 ms / 1.01초", "32K 625 ms · 128K 1,775 ms"] },
          { highlight: false, cells: ["0-VRAM CPU 비전", "ON 421 ms == OFF 544 ms 일치 (0 MiB)", "610.0 ms TTFT (0 MiB, OCR 7429)", "1,354.6 ms TTFT (0 MiB)"] },
          { highlight: true, cells: ["검증된 품질 리시트", "5/5 일치 · 수학 10/10 · 코드 6/6 · 한자 0", "KL=0.0 · NIAH 4K-256K 4/4 · 수학 10/10", "Matched-32K AIME 100%, GPQA 96%, ARC 98%, KMMLU 70.9%/73.3%"] },
          { highlight: false, cells: ["최고 온도 · 전력", "39.57°C / 251 W · ETH 재연결 0회", "39.57°C · 카나리 0/480 · ETH 재연결 0회", "42.01°C · 카나리 0/480 · ETH 재연결 0회"] }
        ]
      },
      memoryIntro: "Hy4.1-flash는 대용량 지식 조회 테이블과 추론 가중치를 명확히 분리합니다. 가속기 가중치는 모두 공식 BF16 safetensors에서 64바이트 정렬로 직접 패킹하며 이중 양자화가 전혀 없습니다. V3(orig_rco_hq_sweet_v3)에서는 가중치를 93.04 GiB로 최적화해 채널당 468 MiB를 확보하고, 듀얼 2x256K KV + 4:1 인덱서를 3,966.49 / 4,080.00 MiB/ch(여유 3.55 GiB) 안에 배치했습니다.",
      memorySvgCap: "초기 sweet_v2 114.42 / 115.0 GiB GDDR6 + 호스트 DDR5 상주 구조(상단 차트의 V3 93.04 GiB 듀얼 2x256K 채널 예산과 비교).",
      memoryHeaders: ["서브시스템 / 텐서 분류", "장비 및 계층", "정밀도 (V3 / V2)", "메모리 사용량", "검증 게이트"],
      memoryRows: [
        ["어텐션, IndexPool, 라우터, 공유 전문가, 임베딩, lm_head, 5층 DFly2.1", "4x Blackhole GDDR6", "BFP8 (V3 674 / V2 696 그룹)", "V3 BFP8 21.53 GiB", "최소 코사인 0.999958 · 정렬 오류 0"],
        ["핵심 보호 LatentMoE (V3: L21/24 gu+dn, L25/35/40/41 dn)", "4x Blackhole GDDR6", "BFP8 (BFP2·IQ3 0개)", "V3: 8/8 2층 + 4/8 4층 (V2: 6+18층)", "평균 코사인 0.999971 · 오라클 KL = 0.0"],
        ["나머지 LatentMoE (V3: 35층 gu+dn + 4층 gu · V2: 17층 + 18층)", "4x Blackhole GDDR6", "BFP4 (V3 74 / V2 52 그룹)", "V3 BFP4 71.51 GiB (총 93.04 GiB)", "최소 코사인 0.993840 (L23.dn) · BFP2 0개"],
        ["V3 듀얼 슬롯 2x256K KV + 4:1 자동 인덱서 + 정적 스크래치", "4x Blackhole GDDR6", "압축 Latent KV + IDX_K_POOL", "926 + 62 MiB/ch (3,966.5/4,080)", "여유 +113.5 MiB/ch (3.55 GiB) · 칩당 31.04G"],
        ["Engram 조회 샤드 4개 (L1, L11, L21, L31 · 6.6억 행)", "호스트 DDR5 (mmap)", "원본 BF16", "63.5B 파라미터 · VRAM 0 MiB", "해시 8/8 일치 · 코사인 > 0.9999"],
        ["SigLIP2 비전 타워 + 멀티턴 호스트 RAM KV 슬롯 풀", "호스트 Zen 5 + DDR5", "BF16 / BAR4 WC DMA 풀", "GDDR6 0.0 MiB", "V3 비전 610 ms · 256K Path B 1.01초"]
      ],
      breakthroughIntro: "초기 브링업부터 V3 듀얼 슬롯 업그레이드까지 실제로 마주친 7가지 핵심 장애와 실측 로그로 검증한 해결 과정입니다.",
      breakthroughLabels: { sym: "관측 현상", cause: "근본 원인", fix: "검증된 해결책" },
      breakthroughs: [
        {
          title: "V3 예산 재설계로 듀얼 2x256K, 온칩 4:1 인덱서 및 1초 미만 256K 웜 복원 달성",
          delta: "-14.63 GiB · 256K 웜 350 ms / 1.01초",
          sym: "sweet_v2(107.67 GiB)에서는 32K 이상 장문에서 Zero-PCIe가 해제되어 10-18 tok/s로 느려졌고, 온칩 슬롯이 단일 128K에 머물렀으며, 256K 웜 턴마다 CPU BPE 재토크나이징에 ~1.4초가 소요되었습니다.",
          cause: "채널당 3,446.5 MiB 가중치가 듀얼 256K KV와 압축 IDX_K_POOL 공간을 가로막았고, 호스트 측 희소 인덱싱과 비캐싱 BPE 토큰화가 장문 응답을 직렬화했습니다.",
          fix: "orig_rco_hq_sweet_v3를 93.04 GiB(BFP2 0개, KL=0.0)로 패킹하고 4:1 상위 2048 인덱서를 5코어 Tensix 펌웨어(1.246 ms)로 이관했으며, BH_HY4_OP_KV_DUMP + 21.7 GB/s BAR4 WC Path B DMA, LRU OpenMP BPE 캐시 및 락프리 RoPE를 도입했습니다. 장문 56.0/53.9/51.4 tok/s, 256K 웜 350 ms / 1.01초, B=2x4 91.3 / 81.1 tok/s를 달성했습니다."
        },
        {
          title: "BFP2 전량 제거로 GDDR6 예산 안에서 추론 정확도 완전 회복",
          delta: "0 BFP2 · L41 코사인 0.967 -> 0.985",
          sym: "초기 orig_rco_hq_sweet 기준선은 일부 MoE 층에 BFP2를 배치해 최종층 은닉 코사인이 en_math 0.9669, ko_capital 0.9802까지 내려갔습니다.",
          cause: "2비트 양자화 오차가 41개 라우팅 LatentMoE 층을 거치며 누적되어 4-스트림 iHC 잔차 혼합과 21층 Engram 게이팅을 흔들었습니다.",
          fix: "sweet_v2(696 BFP8 + 52 BFP4, AIME25 100.0% / GPQA 96.0%)와 sweet_v3(674 BFP8 + 74 BFP4, KL = 0.0, 오라클 16/16 그리디 일치) 모두에서 최저 정밀도를 BFP4로 고정했습니다."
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
          fix: "모든 V2·V3 펌웨어 빌드에 자동 Gate 2 ELF 정적 감사(V3 brisc_bh_hy4.bin 162,756 B: 금지 FP 0건, ARC [0x10, 0x20) 0 유지, BRISC 스택 1,872/7,168 B, TRISC 304/384 B)와 단일 소유권 잠금을 적용했습니다."
        },
        {
          title: "토큰별 P_b MLA 분리로 100% 비트 일치 DFly2.1 투기 디코딩 달성",
          delta: "V2·V3 비트 일치 · 최고 123.83 tok/s",
          sym: "초기 DFly2.1 다중 토큰 투기 검증 출력이 복잡한 프롬프트에서 DFly-OFF 그리디 출력과 미세하게 갈라졌습니다.",
          cause: "최대 8개 드래프트 토큰을 동시 검증할 때 공유 MLA P_b 중간 버퍼가 덮어쓰였고, 트리 구조 대신 평면 Engram n-gram 문맥이 쓰였습니다.",
          fix: "펌웨어에서 토큰별 MLA P_b 슬롯을 분리하고 정확한 트리 인식 Engram 해싱을 연동했습니다. V2(5/5)와 V3(3/3 및 B=2x4 단문 동시 100% 그리디 일치) 모두에서 비트 일치를 확인했습니다."
        },
        {
          title: "온칩 SWA-1024 원형 링 도입으로 장문 CoT 속도 3.19배 향상",
          delta: "max_tokens=2048에서 80.25 tok/s",
          sym: "프롬프트가 약 200토큰으로 짧아도 max_tokens=2048을 요청하면 Zero-PCIe 고속 경로에서 이탈해 속도가 떨어졌습니다.",
          cause: "런타임이 prompt_len + max_tokens < 2048 기준으로 고속 경로를 제한했고 온칩 슬라이딩 윈도우 크기가 512토큰으로 고정되어 있었습니다.",
          fix: "온칩 슬라이딩 윈도우를 SWA-1024 원형 링으로 확장하고 컨텍스트 구간별 고속 경로를 분리해 pos > 512와 pos > 1024 순환 구간 모두 100% 비트 일치로 80.25 tok/s(3.19배 가속)를 달성했습니다."
        },
        {
          title: "Matched-32K 재실행으로 평가 잘림 편향 완전 제거 (sweet_v2)",
          delta: "AIME25 90% -> 100% · GPQA 82% -> 96%",
          sym: "초기 AIME25(16K 상한: 90.0%)와 GPQA-Diamond(8K 상한: 82.0%) 점수가 비잘림 구간 100.0% 정확도에도 불구하고 공식 BF16보다 낮게 보였습니다.",
          cause: "고난도 사고(high effort)는 통상 10K-25K 토큰이 필요해 8K/16K 상한에서 GPQA 14/50문항과 AIME25 5/30문항이 최종 답안 전에 잘렸습니다.",
          fix: "orig_rco_hq_sweet_v2에서 잘린 전 문항을 공식 max_tokens=32768 예산으로 재평가한 결과 AIME25 30/30(100.0%), GPQA-Diamond 48/50(96.0%)을 기록해 양자화 손실이 없음을 입증했습니다."
        }
      ],
      benchIntro: "모든 실측 검증 결과는 프리셋별로 명확히 구분하여 제공합니다. V3 기본(orig_rco_hq_sweet_v3, 93.04 GiB)은 Gate 1-4, BF16 오라클 정합성, 수학·파이썬·한국어 품질, 4K-256K NIAH 및 B=2x4 동시성으로 검증되었으며, 선택형 V2 프리셋(orig_rco_hq_sweet_v2, 107.67 GiB)은 Matched-32K AIME25·GPQA-Diamond·ARC-Challenge 및 45과목 KMMLU 공식 성적표를 보유합니다.",
      v3BenchTitle: "V3 기본 (orig_rco_hq_sweet_v3) Gate 1-4 실리콘 및 품질 리시트",
      v3BenchHeaders: ["V3 검증 스위트", "실측 결과 (sweet_v3)", "기준선 / 게이트", "하드웨어 · 온도"],
      v3BenchRows: [
        { highlight: true, cells: ["Gate 1 패커 (sweet_v3)", "93.04 GiB (674 BFP8 + 74 BFP4, BFP2 0개)", "3,966.5 / 4,080 MiB/ch (+3.55 GiB 여유)", "정렬 오류 0 · BFP4 최소 코사인 0.99384"] },
        { highlight: false, cells: ["Gate 2 V3 펌웨어 실리콘 스위트", "10/10 통과 (DMA 7.06/6.76 GB/s)", "B=2x4 cos=1.0 · 4:1 인덱서 1.246 ms (오차 0)", "RV32F 0건 · 카나리 0/480 · 28.68°C"] },
        { highlight: true, cells: ["Gate 3 BF16 Golden Oracle", "KL = 0.0 · 16/16 그리디 · 18/20 Top-20", "Engram 8/8 일치 · 일관성 4/4 · DFly 2/2", "ko 로짓 0.9893 · en 로짓 0.9796"] },
        { highlight: true, cells: ["Gate 4 수학 · 파이썬 · 한국어", "수학 10/10 (100%) · 파이썬 6/6 (100%) · 한국어 3/3", "한자 누출 0 · ko_math 86.85 tok/s", "DFly 무손실 3/3 (90.1 / 77.6 / 39.6 t/s)"] },
        { highlight: true, cells: ["Gate 4 B=2x4 2인 동시 실행", "단문 합산 91.31 t/s · 2x256K 합산 81.11 t/s", "overlap=1.0 · 단문 100% 그리디 · 누출 0건", "활성 502,067 토큰 · 최고 39.57°C"] }
      ],
      benchSvgCap: "V2 고정밀 프리셋(orig_rco_hq_sweet_v2): 공식 BF16 및 ISTA-DASLab 대비 Matched-32K 추론 정확도(좌)와 Muse-Glimmer-1.5-30B 대비 45과목 한국어 KMMLU · KMMLU-HARD 비교(우).",
      reasoningTitle: "V2 고정밀 프리셋 (orig_rco_hq_sweet_v2): Matched-32K 고난도 추론 검증",
      reasoningHeaders: ["벤치마크", "QB2 sweet_v2 (프리셋)", "공식 BF16", "ISTA Q3_K_S", "ISTA IQ2_S", "BF16 대비", "세부 내역 · 온도"],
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
      kmmluTitle: "V2 고정밀 프리셋 (orig_rco_hq_sweet_v2): 한국어 45과목 KMMLU 비교 (vs Muse-Glimmer-1.5-30B)",
      kmmluHeaders: ["평가 스위트", "Hy4.1-flash 220B (sweet_v2)", "Muse 30B RCO (QB2)", "Muse 30B BF16", "Muse RCO 대비", "도메인 하이라이트"],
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
      kmmluNote: "*Muse-Glimmer-1.5 CoT는 2K 출력에 맞춘 간결한 해설 형식을 사용한 반면, Hy4.1-flash의 고난도 사고 모드는 4K 이상 예산에서 진가를 발휘합니다(KMMLU-HARD CoT 73.33%, 비잘림 기준 85.96%). 위 Matched-32K 및 KMMLU 성적은 모두 orig_rco_hq_sweet_v2 기준입니다.",
      longctxIntro: "V3(orig_rco_hq_sweet_v3)는 4K-256K 바늘 찾기(NIAH), 1초 미만 Path A 및 Path B 웜 슬롯 복원, 2인 동시 2x256K 서빙, 610 ms 0-VRAM CPU 비전, 최고 39.57°C 열 내구성을 단일 데몬에서 연속 검증했습니다.",
      niahHeaders: ["컨텍스트 / 워크로드 (V3 sweet_v3)", "활성 토큰", "콜드 프리필", "Path A 웜", "Path B RAM DMA", "Zero-PCIe 디코드", "회수 / 격리"],
      niahRows: [
        ["4K NIAH 구간", "4,146 tok", "30.59초 (135.5 t/s)", "226.2 ms (135배)", "온칩 상주", "28.8 tok/s (단문)", "통과 (4729 Hz)"],
        ["32K NIAH 구간", "32,363 tok", "271.6초 (119.2 t/s)", "332.7 ms (816배)", "285.3 ms (DMA 95 ms)", "56.01 tok/s (tau 3.97)", "통과 (5813 Hz)"],
        ["128K NIAH 구간", "130,368 tok", "727.4초 (179.2 t/s)", "337.5 ms (2,155배)", "524.6 ms (DMA 357 ms)", "53.93 tok/s (tau 3.85)", "통과 (7492 Hz)"],
        ["256K NIAH 구간", "257,108 tok", "1,408-2,256초 (114-174 t/s)", "349.8 ms (6,450배)", "0.964-1.006초 (DMA 732 ms)", "49.42-51.37 tok/s", "통과 (9643 Hz)"],
        ["2인 동시 2x256K (B=2x4)", "502,067 tok (2슬롯)", "듀얼 슬롯 상주", "669.2 / 344.4 ms", "overlap = 1.0", "합산 81.11 (월 69.51)", "슬롯 간 누출 0건*"],
        ["단문 2인 동시 (B=2x4)", "82 + 54 tok (2슬롯)", "0.32-0.40초 TTFT", "슬롯 0 + 슬롯 1", "overlap = 1.0", "합산 91.31 (월 65.83)", "A·B 100% 그리디 일치"]
      ],
      niahNote: "*2인 동시 2x256K(총 502,067 활성 토큰) 검증에서 슬롯 0은 9643 Hz를 정확히 회수했고, 슬롯 1은 슬롯 간 오염 없이 자체 해양학 문서 문맥을 100% 유지했습니다(슬롯 1의 no_think 응답에서 자체 로그 내 인접 수치 3540과 2954가 3549 Hz로 혼합됨).",
      visionCards: [
        {
          title: "0-VRAM CPU SigLIP2 비전 워커 (V3: 610 ms TTFT)",
          spec: "GDDR6 0.0 MiB · TTFT 610.0 ms (V2 1,355 ms 대비 2.2배) · 28.0 tok/s",
          body: "Hy4.1-flash의 SigLIP2-So400m 비전 인코더 전체(3072차원 투영, 최대 1,048,576픽셀)를 호스트 Zen 5 AVX-512 코어에서 실행해 가속기 메모리를 0 MiB만 사용합니다. GDDR6를 220B 가중치와 듀얼 2x256K KV에 온전히 비워두며 라이브 OCR 숫자(7429)를 정확히 판독했습니다."
        },
        {
          title: "열·이더넷 링크 및 API 장시간 내구성 (V3: 최고 39.57°C)",
          spec: "V3 최고 39.57°C (V2 42.01°C, 상한 85°C) · 카나리 0/480 · ETH 재연결 0회",
          body: "V3 Gate 2-4 전체 스트레스(펌웨어 10/10, 4K-256K NIAH, 2인 동시 2x256K, 수학 10/10, 파이썬 6/6, 한국어 3/3)와 V2의 3,652+ Matched-32K/KMMLU 요청에 걸쳐 칩 온도가 85°C 감시 상한 대비 42°C 이상 여유를 유지했고 ETH 재연결·미복구 코드워드가 0건이었습니다."
        }
      ],
      deployIntro: "V4 극한 루프라인 기본 런타임(bh-hy4-v4, orig_rco_hq_sweet_v3, --dfly-conf 0.60)과 선택형 Matched-32K 고정밀 프리셋(orig_rco_hq_sweet_v2)이 하나의 공개 Hugging Face 패키지(커밋 fa5745b, tt-model-manager schema 5.1, 커뮤니티 카탈로그 등재)로 제공됩니다.",
      deployCodeTitle: "QuietBox 2 4종 프로파일 실행 명령 (V4 커밋 fa5745b)",
      deployCode: "# V4 기본: 단일 도어벨 Engram + DFly2.1 (--dfly-conf 0.60) + 듀얼 2x256K + 0-VRAM 비전\ntt-model serve yunsooJ/hy4.1-flash-220b-gsq-rco-qb2\n\n# V4 텍스트 전용 (호스트 DDR5 절감을 위해 CPU SigLIP2 비전 비활성화)\ntt-model serve yunsooJ/hy4.1-flash-220b-gsq-rco-qb2 --profile zero-pcie-novision\n\n# V4 결정적 자동회귀 모드 (DFly2.1 OFF, 62.62 tok/s AR 기준선)\ntt-model serve yunsooJ/hy4.1-flash-220b-gsq-rco-qb2 --profile zero-pcie-nodfly\n\n# 선택형 Matched-32K 최고 정밀도 프리셋 (orig_rco_hq_sweet_v2, 107.67 GiB)\ntt-model serve yunsooJ/hy4.1-flash-220b-gsq-rco-qb2 --profile zero-pcie-sweet-v2",
      copyLabel: "기본 명령 복사",
      copiedLabel: "복사됨",
      sourcesTitle: "1차 실측 출처 및 검증 산출물",
      sources: [
        { label: "Hugging Face 공개 V4 패키지 (커밋 fa5745b): yunsooJ/hy4.1-flash-220b-gsq-rco-qb2", url: "https://huggingface.co/yunsooJ/hy4.1-flash-220b-gsq-rco-qb2" },
        { label: "GitHub 검증 로그 및 리시트 (40종: V4 + V3 + V2): models/hy4.1-flash-220b/receipts/", url: "https://github.com/controlguy-ys/tt-notes/tree/main/models/hy4.1-flash-220b/receipts" },
        { label: "QB2 4x 1칩 P150 스튜디오 모드 (studio-4x1 전환형 리포트)", url: "./studio-4x1.html?lang=ko" },
        { label: "업스트림 원본 가중치: tencent/Hy4.1-flash", url: "https://huggingface.co/tencent/Hy4.1-flash" },
        { label: "QuietBox 2 통합 기술 대시보드", url: "./index.html?lang=ko" }
      ],
      footerLead: "Tenstorrent QuietBox 2 · Hy4.1-flash 220B V4 기술 리포트 (bh-hy4-v4 기본 + sweet_v2 프리셋)"
    }
  };
})();
