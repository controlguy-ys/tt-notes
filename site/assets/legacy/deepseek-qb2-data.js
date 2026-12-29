/* Verified, 100% de-identified bilingual (EN default / KO) data module for deepseek-qb2.html.
 * Primary source: HF yunsooJ/DeepSeek-V4.1-Flash-1214-GSQ-RCO-QB2 v6.2 (M12 v4.2 + v6.1 SmartQueue + v6.0 M10c/M11),
 * docs/deepseek_qb2_deepdive.md, DESIGN_TP4.md, WAVE3_ROOFLINE.md, and arXiv primary papers.
 */

window.DEEPSEEK_QB2_DATA = {
  en: {
    meta: {
      title: "Running 748.5B DeepSeek on Tenstorrent QuietBox 2 (v6.2 · 1M Context)",
      description:
        "Bare-metal architecture teardown and interactive hardware simulator for DeepSeek-V4.1-Flash v6.2 (M12 v4.2) on four Blackhole P300c chips: full 1M context, >1,050 tok/s lossless prefill, 116.20 avg / 150.86 peak decode, and SmartQueue preemption."
    },

    ui: {
      skipLink: "Skip to hardware simulator",
      siteWordmark: "AI Infra Chronicle",
      navAria: "Deep-dive section navigation",
      langSwitchAria: "Language",
      navSimulator: "Simulator",
      navMemory: "Memory Map",
      navAutopsy: "Autopsy",
      navKernels: "Kernels",
      navChronicle: "Full Chronicle",

      heroAria: "748.5B DeepSeek on QuietBox 2 overview",
      heroTitle: "Running 748.5B DeepSeek on four Blackhole chips",
      heroSummaryPrefix:
        "All 15,744 experts in 128 GiB GDDR6 driving full 1M context, >1,050 tok/s lossless prefill, 116.20 / 150.86 tok/s decode, and SmartQueue via virtual ",
      heroSummaryNowrap: "1-GPU",
      heroSummarySuffix: " TP=4.",
      heroCta: "Explore the hardware simulator",

      simHeading: "Interactive hardware-mapping simulator",
      simIntro:
        "Switch 6 evolution stages (CPU to M12 v4.2 1M), 4 workload flows, and 7 silicon blocks to inspect 480 Tensix cores at 98.2% utilization.",

      memHeading: "Physical hardware and memory placement",
      memIntro:
        "A 748.5B MoE model requires roughly 1.5 TB in BF16. Here is the exact v6.2 split across 128 GiB GDDR6 and 256 GB Host DDR5, supporting full 1M context (0.98 GB slot) and an 80 GiB / 64-slot RAM pool with zero NVMe cache repack.",
      memChartAlt:
        "Measured memory budget chart showing 748.5B DeepSeek-V4.1-Flash v6.2 compressed via GSQ-RCO IQ1_M, Zipf residency tiering, Host DDR5 Engram mmap, 1M KV with 80 GiB 64-slot pool, and 0-VRAM CPU Vision across 128 GiB GDDR6 and 256 GB Host DDR5",

      memTableHeading: "Per-chip GDDR6 (BH0..BH3) and Host DDR5 placement ledger",
      memTableIntro:
        "Production v6.2 (M12 v4.2) allocation keeping all 15,744 routed and drafter experts resident in 128 GiB GDDR6 with zero NVMe repack alongside 256 GB Host DDR5 (249.3 GiB usable, 1M context + 80 GiB 64-slot pool).",
      memThDomain: "Memory tier / domain",
      memThContents: "Payload and quantization format",
      memThUsed: "Measured usage",
      memThHeadroom: "Headroom / cap",
      memThNote: "Design rationale and notes",

      hwTableHeading: "QuietBox 2 hardware subsystems and inference roles",
      hwTableIntro:
        "Verified specifications for host CPU, DDR5, switchless PCIe DMA, dual Blackhole P300c cards, 480 Tensix cores, L1 SRAM/NoC, and the 128 GiB GDDR6 memory castle in v6.2.",
      hwThSub: "Subsystem",
      hwThTopo: "Physical topology",
      hwThBw: "Bandwidth / capacity",
      hwThRole: "Role in DeepSeek-V4.1-Flash v6.2 inference",

      autopsyHeading: "Failure autopsy from 0.92 tok/s to 1M Zero-PCIe M12 v4.2",
      autopsyIntro:
        "Every dead end and breakthrough from spin-lock collapse (0.92 tok/s) and PP=4 pipeline bubbles (14.85 tok/s) through M8.2-v3 256K to v6.2 M12 v4.2: full 1M context, >1,050 tok/s lossless prefill at 98.2% BH util, and 4-lane SmartQueue preemption.",
      pptpChartAlt:
        "Comparison chart contrasting serial PP=4 pipeline bubbles (75% idle, 14.85 tok/s, 1K TTFT 143.09 s) against virtual 1-GPU symmetric TP=4 scaling from M7.2 and M8.2-v3 to v6.2 M12 v4.2 Zero-PCIe 1M (116.20 avg / 150.86 peak tok/s, 1K TTFT 2.43 s, 98.2% BH util)",

      msTableHeading: "Measured benchmark progression by stage",
      msTableIntro:
        "All numbers come from the same QuietBox 2 workstation (4x Blackhole P300c + Ryzen 7 9700X), including rejected failures from v1 through v6.2 M12 v4.2.",
      msThStage: "Stage / build",
      msThArch: "Execution architecture",
      msThDecode: "Decode (avg / peak)",
      msThTtft: "1K TTFT",
      msThRes: "GDDR6 experts",
      msThVerdict: "Primary bottleneck or breakthrough",

      autopsyLedgerHeading: "Seven critical failure-to-breakthrough autopsies",
      autopsyLedgerIntro:
        "Expand any entry to inspect the symptom, hardware or kernel root cause, rejected experiments (including Hybrid CLS-v2), and verified fix from v1 through v6.2.",
      autopsySummaryLabel: "Inspect autopsy (Symptom -> Root cause -> Rejected -> Breakthrough)",
      autopsyStepSymptom: "Symptom",
      autopsyStepRootCause: "Hardware / kernel root cause",
      autopsyStepRejected: "Rejected attempts",
      autopsyStepBreakthrough: "Breakthrough and measured result",

      ctxTableHeading: "1M context scaling (Lossless & M11 Fast), real 1M warm, SmartQueue, and 0-VRAM vision",
      ctxTableIntro:
        "Measured 1K to 1M sweep for v6.2 M12 v4.2 (--experts 6, 7/7 Needles PASS), opt-in M11 Fast (3/3 Needles PASS), real 1M warm (129 ms / 599 ms restore), SmartQueue S4a 4-way mix, and 1.80 s 0-VRAM Vision.",
      ctxThWorkload: "Test point / workload",
      ctxThTtft: "Cold TTFT / latency",
      ctxThPrefill: "Prefill / restore",
      ctxThDecode: "Decode speed",
      ctxThVerify: "Memory and quality verification",

      kernelsHeading: "Ultra-low-bit quantization, kernels, and industry context",
      kernelsIntro:
        "The math behind GSQ-RCO (Gumbel-Softmax Quantization + Riemannian Constrained Optimization), native BFP2/BFP4, M12 v4.2 Zero-PCIe on-chip attention, M10c 73.3 TFLOP/s indexer, 1M MLA+YOCO KV (0.98 GB), SmartQueue preemption, and how QB2 compares across industry hardware.",
      kernelCitePrefix: "Sources: ",

      indTableHeading: "Local 748.5B MoE hardware comparison",
      indTableIntro:
        "How single-node memory capacity, bandwidth, power envelope, and required quantization strategies diverge across flagship platforms based on primary vendor specs.",
      indThPlatform: "Platform",
      indThMem: "Accelerator / memory configuration",
      indThBw: "Aggregate bandwidth",
      indThStrategy: "748.5B MoE placement strategy and trade-offs",
      indThSource: "Primary source",

      ctaHeading: "Apache-2.0 bare-metal kernels, SmartQueue, and v6.2 silicon receipts",
      ctaDesc:
        "The full v6.2 M12 v4.2 firmware, SmartQueue 4-lane server, 1M Lossless and M11 Fast Needle logs, 0/480 canary checks, and zero-repack deployment scripts are published in the public repository.",
      ctaBtn: "Open Hugging Face repository",

      footerRefsHeading: "Primary sources and technical literature",
      footerMethodHeading: "Measurement discipline and de-identification",
      footerMethodP1:
        "All measured figures trace directly to public silicon evaluation receipts and engineering logs. Analytical estimates and theoretical limits are explicitly labeled in prose and tables.",
      footerMethodP2Prefix:
        "This static HTML5 archive omits personal identifiers, private IPs, internal hostnames, local paths, and credentials. ",
      footerBackLink: "Return to the 10-month AI Infra Chronicle ->"
    },

    captions: {
      memoryBudget:
        "Measured v6.2 memory budget: 748.5B DeepSeek-V4.1-Flash (~1,497 GB in BF16, calculated) packs into 4x Blackhole GDDR6 (127.40 / 127.50 GiB, 100% of 15,744 experts, 0 MiB Vision, zero NVMe repack) and 256 GB Host DDR5 (103.00 GiB Engram IQ4_NL + ~47 GiB 1M KV/runtime/DMA + lazy 80 GiB / 64-slot pool + 16 GiB prefix cache + 494 MiB ViT -> 94.27-98.0 GiB free post-1M, 0.01 GiB swap).",
      ppVsTp:
        "Serial PP=4 (75% bubble, 14.85 avg / 18.03 peak tok/s, 1K TTFT 143.09 s) vs virtual 1-GPU symmetric TP=4 scaling from M7.2 (85.10 tok/s, 4.85 s) and M8.2-v3 256K (116.66 / 153.43 tok/s, 3.59 s) to v6.2 M12 v4.2 1M Zero-PCIe (116.20 avg / 150.86 peak tok/s, 1K TTFT 2.43 s, >1,050 t/s lossless prefill at 98.2% BH util)."
    },

    simulator: {
      stages: [
        {
          id: "cpu",
          label: "1. CPU Baseline (Zen 5 AVX-512)",
          shortLabel: "1. CPU Baseline",
          tokAvg: "3.49",
          tokPeak: "3.49",
          activeCores: "0 / 480 (0%)",
          gddrResidency: "0% (0 / 15,744)",
          pcieState: "Idle (unused)",
          bottleneck: "45.3 GB/s measured DDR5 read wall",
          summary:
            "All four Blackhole chips stay idle. Ryzen 7 9700X streams 748.5B weights from Host DDR5 at 3.49 tok/s (earlier dynamic BAR4 promotion + 72-thread spin collapsed to 0.92 tok/s)."
        },
        {
          id: "hybrid",
          label: "2. Hybrid Split (Dense BH + Sparse CPU)",
          shortLabel: "2. Hybrid PCIe",
          tokAvg: "6.25",
          tokPeak: "6.25",
          activeCores: "480 (bursts)",
          gddrResidency: "0% routed (Dense only)",
          pcieState: "Saturated / 18 ms BAR4 stall risk",
          bottleneck: "CPU sparse expert lane and BAR4 stalls",
          summary:
            "Moving 40L Dense and LM Head (129280x5120) to four Blackhole chips in BFP8_b accelerated LM Head by 5.8x. Passive OpenMP splitting reached 6.25 tok/s, capped by the CPU sparse expert lane."
        },
        {
          id: "pp4",
          label: "3. 100% GDDR6 Residency (PP=4 Pipeline)",
          shortLabel: "3. PP=4 GDDR6",
          tokAvg: "14.85",
          tokPeak: "18.03",
          activeCores: "120 / 480 (25%)",
          gddrResidency: "100% (15,744 / 15,744)",
          pcieState: "Serial stage handoff",
          bottleneck: "75% PP=4 bubble and 143.09 s 1K TTFT",
          summary:
            "HOT BFP2_b (2,978) and 4-core RISC-V COLD BH-TQ1_75 (12,766) placed all 15,744 experts in GDDR6. At B=1, three chips (360 cores) sit idle at every instant."
        },
        {
          id: "tp4_m72",
          label: "4. Virtual 1-GPU Symmetric TP=4 (M7.2 Wave 4C)",
          shortLabel: "4. TP=4 M7.2",
          tokAvg: "85.10",
          tokPeak: "112.47",
          activeCores: "480 / 480 (100%)",
          gddrResidency: "100% (15,744 / 15,744)",
          pcieState: "4x Gen4 x4 parallel DMA (~24 GB/s)",
          bottleneck: "Prefill Dense bounce, 63K scan, 8K cap",
          summary:
            "Unifying all four chips behind virtual 1-GPU symmetric TP=4 with 5-core NCRISC unpack, 2D NoC0 multicast, and 36-tile SFPU SwiGLU jumped 5.73x over PP=4 and cut 1K TTFT 29.5x to 4.85 s."
        },
        {
          id: "tp4_m82",
          label: "5. M8.2-v3 · 256K (Wave 5B)",
          shortLabel: "5. M8.2 · 256K",
          tokAvg: "116.66",
          tokPeak: "153.43",
          activeCores: "480 / 480 (100%)",
          gddrResidency: "100% (2,828 HOT + 12,916 COLD)",
          pcieState: "Zero-Copy DMA + AVX-512 AR (0.2%)",
          bottleneck: "256K prefill attention PCIe bounce & FIFO HOL",
          summary:
            "896 KiB streaming Dense (-33.8%), L3-hot wo_a+wo_b, IntervalSet (+32%), 256K 7/7 Needle (411.7 t/s), and 0-VRAM Vision hit 116.66 / 153.43 tok/s, before M12 eliminated the prefill PCIe bounce."
        },
        {
          id: "tp4_m12",
          label: "6. M12 v4.2 · 1M + SmartQueue (v6.2)",
          shortLabel: "6. M12 v4.2 · 1M",
          tokAvg: "116.20",
          tokPeak: "150.86",
          activeCores: "480 / 480 (98.2% util)",
          gddrResidency: "100% (15,744 · 0 repack)",
          pcieState: "Zero-PCIe On-Chip 13.56 ms/L",
          bottleneck: "Compute-saturated 98.2% util (0/480 canary)",
          summary:
            "v6.2 fuses wq_b -> SPARSE_ATTN (SFPU O_ACC + 4-core BFP8_KV + persistent L1) -> wo_chain on-chip at 13.56 ms/L (3.05x) + M10c 73.3 TFLOP/s indexer -> >1,050 t/s lossless prefill, 1M context (18m 42s / 15m 54s Fast), 129 ms warm / 599 ms restore, and 4-lane SmartQueue."
        }
      ],

      workloads: [
        {
          id: "decode",
          label: "Autoregressive decode + DSpark-3 + Engram",
          shortLabel: "Decode + DSpark-3",
          metric: "116.20 avg / 150.86 peak tok/s (DSPARK 461.0 us)",
          pathNote:
            "GDDR6 (2,828 HOT BFP2_b + 12,916 COLD TQ1_75) -> NoC0 mcast -> 1.5 MiB L1 (5-RISC-V) -> FPU/SFPU -> 4x PCIe Gen4 x4 DMA -> Zen 5 AVX-512 AR (0.2%) + 1-row Host DDR5 Engram-IQ4_NL (103 GiB) lookup"
        },
        {
          id: "prefill_chain",
          label: "1M Zero-PCIe On-Chip Chain & M10c Indexer",
          shortLabel: "1M Zero-PCIe Chain",
          metric: "13.56 ms/L (3.05x) · 98.2% util · >1,050 t/s lossless",
          pathNote:
            "M10c 73.3 TFLOP/s BFP8_K INDEX_TOPK (30.01 ms @ 1M, 26.4x) overlapped -> Q/K/V stays ON-CHIP across 480 Tensix + L1 SRAM: wq_b -> SPARSE_ATTN (SFPU O_ACC + 4-core BFP8_KV + persistent L1) -> wo_chain (cos=0.9999974, 0 PCIe round-trips)"
        },
        {
          id: "slot",
          label: "1M Slot Restore + 4-Lane SmartQueue (P0-P3)",
          shortLabel: "1M Slot + SmartQueue",
          metric: "129 ms warm / 599 ms 0.98 GB restore / P0 10.48 s",
          pathNote:
            "SmartQueue P0-P3 slices long prefills with bit-exact YOCO kv_only=1 (16K idle / 8K contended, max_diff=0.00e+00) + 116 ms doubling-chunk fast_lcp -> 80 GiB / 64-slot DDR5 pool restores 0.98 GB lossless 1M KV in 599 ms (94-98 GiB free)"
        },
        {
          id: "vision",
          label: "0-VRAM Zen 5 pinned CPU Vision",
          shortLabel: "0-VRAM CPU Vision",
          metric: "Image TTFT 1.80 s / 143.66 t/s post-text / 0 MiB GDDR6",
          pathNote:
            "672x378 image -> Host DDR5 (mmproj-Q8_0 494 MiB) -> Zen 5 physical cores 0..7 pinned execution -> vision token embeddings injected into 4-chip TP=4 prefill (1.80 s TTFT, 99.8 t/s, 143.66 t/s post-text, 0 GDDR6 evictions)"
        }
      ],

      components: {
        cpu: {
          title: "Zen 5 Host CPU (Ryzen 7 9700X)",
          shortLabel: "Host CPU",
          role: "SmartQueue P0-P3 · Host-gap 27x AVX-512 · CSA2/mHC · AVX-512 AR · 0-VRAM Vision",
          specs:
            "8C / 16T Zen 5 (up to 5.58 GHz), 32 MiB shared L3, full 512-bit AVX-512. GOMP_CPU_AFFINITY=0-7 physical pinning; disjoint workers on CPUs [11..15] (PipeWorker, AsyncReducer, Chip 1..3).",
          memoryMath:
            "v6.2 host-gap elimination: 27.2x AVX-512 i_wproj, 4-chip parallel bh_up, fused NT bh_embed_hc_entry, 19.1x compress_win, 85x-186x incremental 1M HTTP tokenizer (4-21 ms) -> 92.4%-98.2% BH util.",
          stageRoles: {
            cpu: "Runs all 748.5B Dense and Sparse layers solo on AVX-512. Capped at 3.49 tok/s by the 45.3 GB/s DDR5 read ceiling.",
            hybrid: "Handles sparse routed experts via Passive OpenMP while merging 4-chip Dense outputs (6.25 tok/s ceiling).",
            pp4: "Executes per-token attention, routing, and 100% CPU chunk prefill (T>16), driving 1K cold TTFT to 143.09 s.",
            tp4_m72: "Locks 16-CPU isolated pinning. Runs CSA2 attention, mHC, and 4-way AVX-512 AllReduce (11.3 ms across 40L).",
            tp4_m82: "Adds L3-hot wo_a+wo_b fusion, IntervalSet O(log M) invalidation (+32%), and pinned core 0..7 0-VRAM Vision.",
            tp4_m12: "Eliminates host gaps (27.2x i_wproj, 19.1x compress_win), runs 4-lane SmartQueue P0-P3 + 116 ms fast_lcp + 1.80 s 0-VRAM Vision, lifting Blackhole utilization to 98.2%."
          },
          bottleneck:
            "Disjoint pinning [0..7] + [11..15] and BH_DEC_OVERLAP=0 prevent SMT sibling contention (-45% collapse if overlap enabled)."
        },
        ddr5: {
          title: "256 GB Host DDR5-5600 RAM",
          shortLabel: "Host DDR5",
          role: "103.00 GiB Engram mmap · 1M KV (~47 GiB) · 80 GiB / 64-slot pool · 0-VRAM Vision",
          specs:
            "256 GB nominal / 249.3 GiB OS usable, 89.6 GB/s dual-channel theoretical, 45.3 GB/s measured 8-thread STREAM read on QB2.",
          memoryMath:
            "Engram-IQ4_NL 103.00 GiB + 1M runtime/active KV/DMA ~47 GiB (~150 GiB used) + lazy 80 GiB / 64-slot FastSlotBuf (0.98 GB/1M slot) + 16 GiB prefix cache + 494 MiB ViT -> 94.27-98.0 GiB free post-1M (0.01 GiB swap).",
          stageRoles: {
            cpu: "Streams all model weights and KV from DDR5. The 45.3 GB/s read ceiling directly pins decode to 3.49 tok/s.",
            hybrid: "Holds all 15,360 routed experts and Engram tables while the CPU lane reads 6 experts per token.",
            pp4: "Hosts 103.00 GiB Engram and active KV so all 127.50 GiB of GDDR6 goes exclusively to MoE experts.",
            tp4_m72: "Provides Engram mmap plus 40 MiB/chip pinned PCIe DMA staging buffers up to the 8K context tier.",
            tp4_m82: "Holds 256K active KV, 4-slot / 16 GiB Slot-Parking (0.24 s restore), and 494 MiB Vision with 101.86 GiB free.",
            tp4_m12: "Scales cleanly to 1M active KV + lazy 80 GiB / 64-slot FastSlotBuf (0.98 GB lossless 1M slot, 0.1 s save / 599 ms restore) while retaining 94.27-98.0 GiB free RAM and 0.01 GiB swap."
          },
          bottleneck:
            "45.3 GB/s bottlenecks dense decode, yet effortlessly serves 1-row-per-token Engram lookups and 0.98 GB compressed 1M slot restores."
        },
        pcie: {
          title: "4x Switchless PCIe Gen4 x4 Root-Port DMA",
          shortLabel: "PCIe DMA",
          role: "Zero-Copy pinned DMA · Bypassed by M12 v4.2 On-Chip Attention Chain",
          specs:
            "Blackhole silicon supports PCIe Gen5; QB2 active topology uses 4x switchless CPU root ports at PCIe Gen4 x4 (16 GT/s x4), ~6.0 GB/s/chip (~24 GB/s aggregate), BAR4 = 32 GiB.",
          memoryMath:
            "M12 v4.2 keeps wq_b -> SPARSE_ATTN -> wo_chain 100% on-chip (0 PCIe round-trips per layer) + zero-copy PREFILL_MOE DMA + BH_PF_DETILE_AR=1; decode AllReduce stays 0.2% (11.3 ms/40L).",
          stageRoles: {
            cpu: "Accelerators inactive; PCIe DMA lanes stay idle.",
            hybrid: "Dynamic BAR4 promotion triggered 18 ms upload stalls on every cold miss (0.92 tok/s collapse); mitigated by Passive Dense split.",
            pp4: "Passes layer-boundary activation vectors serially from BH0 -> BH1 -> BH2 -> BH3.",
            tp4_m72: "Activates all 4 root ports in parallel (~24 GB/s) using device-initiated noc_write_wide_bulk writes.",
            tp4_m82: "M8d-v2 streaming callbacks keep decode PCIe at 0.2%, but prefill attention still round-trips Q/K/V through host.",
            tp4_m12: "M12 v4.2 Zero-PCIe On-Chip Chain removes the prefill attention PCIe bounce (41.4 -> 13.56 ms/L, 3.05x) alongside zero-copy PREFILL_MOE DMA and BH_PF_DETILE_AR=1."
          },
          bottleneck:
            "CPU BAR4 MMIO reads collapse to 50-150 MB/s and remain banned; M12 v4.2 further removes prefill attention traffic from PCIe altogether."
        },
        tensix: {
          title: "4x Blackhole P300c · 480 Tensix & 2,400 RISC-V",
          shortLabel: "480 Tensix",
          role: "Zero-PCIe Chain (SFPU O_ACC) · M10c 73.3 TFLOP/s Indexer · 98.2% BH Util",
          specs:
            "2x dual-ASIC P300c cards (Board 0: BH0+BH1, Board 1: BH2+BH3), 1,350 MHz AICLK, 120 Tensix/chip (480 total) x 5 Baby RISC-V (2,400 total), ~331.6 TFLOPS FPU.",
          memoryMath:
            "M12 v4.2 fused wq_b -> SA (SFPU O_ACC + 4-core BFP8_KV) -> wo_chain = 13.56 ms/L (3.05x, cos=0.9999974); M10c INDEX_TOPK = 73.3 TFLOP/s (30.01 ms @ 1M, 26.4x); DSPARK = 461.0 us; 0/480 canary.",
          stageRoles: {
            cpu: "All 480 Tensix cores stay completely idle (0 / 480 active).",
            hybrid: "Bursts only on Dense and LM Head layers, then stalls waiting on CPU sparse experts.",
            pp4: "Sequential pipeline lights only 1 chip (120 cores) per step while 3 chips (360 cores, 75%) sit idle.",
            tp4_m72: "All 480 tiles execute in lockstep. 5-core NCRISC unpack and 36-tile SFPU SwiGLU drive 85.10 / 112.47 tok/s.",
            tp4_m82: "M8d-v2 streaming Dense and unified DSpark-3 pool sustain 116.66 / 153.43 tok/s with 0/480 stack canaries.",
            tp4_m12: "All 480 tiles run fused Zero-PCIe sparse attention (SFPU O_ACC + 4-core BFP8_KV) and M10c 73.3 TFLOP/s BFP8_K indexing at 92.4%-98.2% utilization, sustaining >1,050 t/s prefill and 116.20 / 150.86 tok/s decode."
          },
          bottleneck:
            "98.2% sustained BH utilization during 1M prefill proves the 480-tile array is compute-saturated with 0/480 stack canaries."
        },
        l1noc: {
          title: "720 MiB On-Chip L1 SRAM & Dual 2D Torus NoC",
          shortLabel: "L1 / NoC",
          role: "Persistent L1 Weight Cache · DIST_A|DIRECT_DMA · Zero-PCIe On-Chip Staging",
          specs:
            "1.5 MiB L1 SRAM per tile (180 MiB/chip, 720 MiB aggregate), software-managed scratchpad (no hardware cache), Dual 2D Torus NoC (NoC0 + NoC1).",
          memoryMath:
            "Persistent L1 weight cache + DIST_A|DIRECT_DMA keeps wq_b -> SA -> wo_chain entirely on-chip (13.56 ms/L vs 41.4 ms/L separate, 3.05x) alongside M8d-v2 896 KiB streaming ping-pong.",
          stageRoles: {
            cpu: "On-chip L1 SRAM and Dual 2D Torus NoC unused.",
            hybrid: "Used lightly for Dense BFP8_b tile staging.",
            pp4: "Buffers 4-core RISC-V unpack on one chip while 540 MiB of L1 across three idle chips sits unused.",
            tp4_m72: "Engages NoC0 hardware 2D multicast (2 rects, dual_noc=1), 448 KiB superwave, and Direct-in-Dst.",
            tp4_m82: "Full 896 KiB 3-batch ping-pong streaming (M8d-v2) cuts prefill Dense time by 33.8%.",
            tp4_m12: "Persistent L1 weight cache + DIST_A|DIRECT_DMA fuses wq_b, hardware SFPU O_ACC sparse attention, and wo_chain locally across 720 MiB L1 without touching PCIe."
          },
          bottleneck:
            "Without a hardware prefetcher, software-managed L1 persistence + DIST_A|DIRECT_DMA turns 1.5 MiB/tile into a zero-PCIe attention pipeline."
        },
        eth: {
          title: "400G Ethernet Ring Fabric (0-1-2-3-0)",
          shortLabel: "400G ETH",
          role: "Physical 4-chip ring backbone (787 GB/s measured · OCP standby in TP=4 mode)",
          specs:
            "8x 400G links / 16 active ports (Board 0 PCB 0-1, Board 1 PCB 2-3, external QSFP 0-3 and 1-2). ERISC measured: 0.62 us (1 KB), 0.95 us (16 KB), 49 GB/s/link, 787 GB/s aggregate.",
          memoryMath:
            "With M12 v4.2 on-chip attention per shard and 0.2% host AllReduce (11.3 ms/40L), ERISC activation remains unnecessary under OCP guardrails.",
          stageRoles: {
            cpu: "Physical ring links on standby.",
            hybrid: "Physical ring links on standby.",
            pp4: "Inter-stage handoffs route through the host; 400G ETH ring remains on standby.",
            tp4_m72: "PCIe + AVX-512 AllReduce verified at 0.2%; 400G ETH ring stays on OCP standby.",
            tp4_m82: "787 GB/s ring preserved while staying safely on OCP standby.",
            tp4_m12: "Even at 98.2% 1M BH utilization, Zero-PCIe per-chip attention + 0.2% host AR keeps the 400G ETH ring safely on OCP standby."
          },
          bottleneck:
            "Overlapping 98.2% full-grid 480-core compute with heavy 400G ETH traffic risks OCP trip; per-chip on-chip chain + 0.2% host AR avoids it cleanly."
        },
        gddr6: {
          title: "128 GiB GDDR6 Memory Castle (2,048 GB/s)",
          shortLabel: "GDDR6 Castle",
          role: "100% residency for 15,744 experts (99.92% usable · zero NVMe repack in v6.2)",
          specs:
            "4x 32 GiB (8 ch x 4,080 MiB = 31.875 GiB/chip, 127.50 GiB usable), 16 GT/s, 512 GB/s/chip (2,048 GB/s aggregate; 9.87 TB/s effective BF16 via BFP2_b).",
          memoryMath:
            "Unchanged across v5.1..v6.2 (hash 48b0214aee3a2673, 123 GiB cache, ~25 s reload): 1.10 GiB Dense + 0.06 GiB scratch + 7.28 GiB HOT (2,828) + 23.40 GiB COLD (12,916) = 31.85 / 31.875 GiB/chip (127.40 GiB total, 0 MiB Vision).",
          stageRoles: {
            cpu: "All 127.50 GiB of usable GDDR6 unused (0%).",
            hybrid: "Holds only 40L Dense and LM Head in BFP8_b (~12%); all 15,360 routed experts remain in DDR5.",
            pp4: "First 100% expert residency (HOT 2,978 + COLD 12,766), but serial PP=4 taps only 512 GB/s on one chip at a time.",
            tp4_m72: "Symmetric TP=4 shard (31.85 GiB/chip) mobilizes all 2,048 GB/s in parallel plus 8 MiB/ch prefill scratch.",
            tp4_m82: "127.40 / 127.50 GiB packing (2,828 HOT + 12,916 COLD + 4.41 GiB Dense + 0.25 GiB scratch), 0 MiB Vision.",
            tp4_m12: "Zero NVMe cache repack from v5.1/v6.0/v6.1 (hash 48b0214aee3a2673): identical 127.40 / 127.50 GiB layout feeds 1M prefill at >1,050 t/s and 116.20 / 150.86 tok/s decode."
          },
          bottleneck:
            "64B NoC alignment leaves 0.27 MiB/ch headroom; keeping 1M KV (0.98 GB/slot), Engram (103 GiB), and Vision (494 MiB) in DDR5 guarantees zero GDDR6 evictions."
        }
      }
    },

    anatomy: [
      {
        title: "Zen 5 Host CPU (AMD Ryzen 7 9700X)",
        specLine: "8C / 16T (5.58 GHz) · 32 MiB shared L3 · AVX-512 · SmartQueue P0-P3 & Host-Gap Elimination",
        description:
          "The Ryzen 7 9700X orchestrates 4-lane SmartQueue preemption (P0-P3), runs doubling-chunk exact fast_lcp (116 ms), 85x-186x faster incremental 1M HTTP tokenization (4-21 ms), host-gap AVX-512 kernels (27.2x i_wproj, 19.1x compress_win, 4-chip parallel bh_up, fused NT bh_embed_hc_entry), 4-way AVX-512 AllReduce (0.2%), and 0-VRAM Vision encoding (1.80 s TTFT). Physical pinning (GOMP_CPU_AFFINITY=0-7) with disjoint workers on CPUs [11..15] pushes Blackhole utilization to 92.4%-98.2%.",
        placementMath:
          "v6.2 host wins: 27.2x i_wproj | 19.1x compress_win | 116 ms fast_lcp (99.93% hit) | 1.80 s 0-VRAM Vision (143.66 t/s post-text)"
      },
      {
        title: "256 GB Host DDR5-5600 RAM (249.3 GiB usable)",
        specLine: "89.6 GB/s theoretical · 45.3 GB/s measured STREAM · 1M KV + 80 GiB / 64-slot pool · 94-98 GiB free",
        description:
          "Memory-mapping the 196.6B Engram-IQ4_NL table (103.00 GiB) in Host DDR5 leaves 128 GiB of GDDR6 exclusively for MoE experts. In v6.2, DDR5 scales seamlessly from 256K to full 1M context (~47 GiB runtime/1M KV/DMA) plus a lazy 80 GiB / 64-slot FastSlotBuf (one lossless 1M slot = 0.98 GB, save 0.1 s, restore + dT=31 in 599 ms), 16 GiB prefix cache, and 494 MiB ViT, leaving 94.27-98.0 GiB free RAM post-1M with 0.01 GiB swap.",
        placementMath:
          "DDR5 post-1M split: 103.00 GiB Engram + ~47 GiB 1M runtime/KV/DMA (~150 GiB) + lazy 80 GiB / 64-slot + 16 GiB prefix -> 94.27-98.0 GiB free"
      },
      {
        title: "4x Switchless PCIe Gen4 x4 Root-Port DMA",
        specLine: "Gen5-capable silicon / QB2 switchless 4x PCIe Gen4 x4 · ~6.0 GB/s/chip (~24 GB/s total)",
        description:
          "Each of the four ASICs wires directly to its own CPU root port at Gen4 x4 without a PCIe switch. CPU BAR4 MMIO reads (50-150 MB/s) remain banned in favor of WC write_dram uploads and device-initiated noc_write_wide_bulk pinned DMA outputs. In v6.2, M12 v4.2 eliminates the prefill sparse-attention PCIe round-trip completely while adding zero-copy PREFILL_MOE DMA and BH_PF_DETILE_AR=1.",
        placementMath:
          "M12 v4.2 Zero-PCIe Chain: 0 attention PCIe round-trips (41.4 -> 13.56 ms/L, 3.05x) | Decode T=6 120 KiB AR = 0.2% (11.3 ms/40L)"
      },
      {
        title: "2x Blackhole P300c Dual-ASIC & 400G Ethernet Ring",
        specLine: "Board 0 (BH0+BH1) + Board 1 (BH2+BH3) · 1,350 MHz AICLK · 787 GB/s 400G ring (OCP standby)",
        description:
          "Strata's host runtime sees all four ASICs as one logical virtual 1-GPU (BH_VRAM_GIB=140), while four pinned threads synchronize symmetric TP=4 via lock-free spin barriers. The physical 400G Ethernet ring (0-1-2-3-0, 8 links / 16 ports, 0.62 us, 787 GB/s) stays on OCP standby because M12 v4.2 runs sparse attention per-shard on-chip and host AllReduce takes only 0.2%.",
        placementMath:
          "Power and cost: 550-600 W TBP/card, 1,300-1,500 W liquid-cooled peak (1,600 W PSU) | Official QuietBox 2 MSRP $9,999 USD"
      },
      {
        title: "480 Tensix Cores · 2,400 RISC-V · 720 MiB L1 SRAM & NoC",
        specLine: "120 Tensix/chip x 5 RISC-V · 1.5 MiB L1/tile · Persistent L1 Cache · 98.2% BH Util",
        description:
          "Across all 480 tiles, five Baby RISC-V cores per tile unpack 1.75 bpw COLD weights via a 1-cycle TCM-LUT (0/480 stack canaries), while the FPU (~331.6 TFLOPS) runs Direct-in-Dst MVMUL and 36-tile SFPU SwiGLU. In v6.2, M10c runs 73.3 TFLOP/s BFP8_K top-k indexing (26.4x vs Zen 5), and M12 v4.2 fuses wq_b -> SPARSE_ATTN (Hardware SFPU O_ACC + async 4-core BFP8_KV + persistent L1 + DIST_A|DIRECT_DMA) -> wo_chain at 13.56 ms/L (cos=0.9999974).",
        placementMath:
          "v6.2 on-chip speedups: M12 v4.2 13.56 ms/L (3.05x vs 41.4 ms/L) | M10c INDEX_TOPK 30.01 ms @ 1M (26.4x) | 92.4%-98.2% BH util"
      },
      {
        title: "128 GiB GDDR6 Memory Castle (127.50 GiB usable)",
        specLine: "32 channels x 4,080 MiB · 2,048 GB/s total · 9.87 TB/s BFP2_b eff. · Zero NVMe repack",
        description:
          "All 15,744 routed experts (15,360 main backbone + 384 DSpark-3 drafter) sit symmetrically across all four chips with zero CPU expert fallback. Zipf hotness places 2,828 HOT experts in hardware-native BFP2_b and 12,916 COLD experts in 64B-aligned BH-TQ1_75, packing 99.92% of usable GDDR6 (127.40 / 127.50 GiB). Upgrading from v5.1/v6.0/v6.1 to v6.2 requires zero NVMe cache repack (123 GiB, hash 48b0214aee3a2673, ~25 s warm reload).",
        placementMath:
          "Per-chip ledger: 1.10 GiB Dense BFP4_b + 0.06 GiB scratch + 7.28 GiB HOT + 23.40 GiB COLD = 31.85 / 31.875 GiB (0 MiB Vision)"
      }
    ],

    memoryPartitions: [
      {
        domain: "GDDR6 · Dense weights (BH0..BH3)",
        contents: "40L Dense + Engram KV + LM Head (BFP4_b + Markov BFP8)",
        used: "4.41 GiB (1.10 / chip)",
        headroom: "4.50 GiB cap (141.2 / 144 MiB/ch)",
        note: "[Measured] Symmetric TP=4 shard, 2.8 MiB/ch alignment margin"
      },
      {
        domain: "GDDR6 · Prefill MoE scratch",
        contents: "On-chip BH_CMD_PREFILL_MOE zero-copy DMA / y_fp32 accumulation buffers",
        used: "0.25 GiB (0.06 / chip)",
        headroom: "8.00 MiB / ch ([4072..4080 MiB))",
        note: "[Measured] Feeds --prefill-chunk 32768 + BH_PF_DETILE_AR=1"
      },
      {
        domain: "GDDR6 · HOT experts (2,828)",
        contents: "Top-frequency Zipf routed experts · hardware-native BFP2_b (80 B/tile)",
        used: "29.13 GiB (7.28 / chip)",
        headroom: "345,600 B / expert / ch",
        note: "[Measured+Calc] Effective BF16 2,469-2,500 GB/s/chip (9.87 TB/s across 4 chips)"
      },
      {
        domain: "GDDR6 · COLD experts (12,916)",
        contents: "Remaining routed + drafter experts · 5-RISC-V BH-TQ1_75 (56 B/tile)",
        used: "93.61 GiB (23.40 / chip)",
        headroom: "243,200 B / expert / ch (64B padded)",
        note: "[Measured+Calc] n_ff/4=576 strip padded 2,016 B -> 2,048 B for 64B NoC alignment"
      },
      {
        domain: "GDDR6 Total (15,744 / 15,744 = 100%)",
        contents: "15,360 main + 384 DSpark-3 resident + 0 MiB Vision (zero v6.2 repack)",
        used: "127.40 GiB (31.85 / chip)",
        headroom: "127.50 GiB usable (99.92% / 99.6% nom.)",
        note: "[Measured] 0% CPU lane; 123 GiB NVMe cache (hash 48b0214aee3a2673, ~25 s reload)",
        rowClass: "ds-highlight-row"
      },
      {
        domain: "Host DDR5 · Engram conditional memory",
        contents: "196.6B Engram-IQ4_NL (4.50 bpw, sparse n-gram tables for layers 1 and 14)",
        used: "103.00 GiB (110.60 GB)",
        headroom: "0 MiB GDDR6 used",
        note: "[Spec/Measured] 1-row-per-token mmap lookup with zero GEMM bandwidth cost"
      },
      {
        domain: "Host DDR5 · 1M Runtime · KV · DMA · Vision",
        contents: "Strata v6.2 + active 1M KV + pinned DMA + mmproj-Q8_0 (494 MiB) + 16 GiB prefix",
        used: "~47.0 GiB",
        headroom: "Lazy 80 GiB / 64-slot FastSlotBuf",
        note: "[Measured] One lossless 1M slot = 0.98 GB (save 0.1 s, restore + dT=31 in 599 ms)"
      },
      {
        domain: "Host DDR5 Free Headroom (post-1M active)",
        contents: "Unused memory out of 256 GB nominal (249.3 GiB OS usable)",
        used: "94.27 - 98.0 GiB free",
        headroom: "0.01 GiB swap",
        note: "[Measured] Zero OOM or swap thrashing after full 1M context + Vision ON",
        rowClass: "ds-highlight-row"
      }
    ],

    notes: {
      memoryPartition:
        "Note: Usable Blackhole GDDR6 is 4,080 MiB/ch x 8 channels x 4 chips = 127.50 GiB. Upgrading from v5.1/v6.0/v6.1 to v6.2 (M12 v4.2) preserves the exact 123 GiB TP=4 NVMe packed cache (hash 48b0214aee3a2673, ~25 s warm reload) with zero re-packing. Full package (748.5B core + DSpark-3 ~14B + ViT ~0.49B) needs ~365 GiB NVMe.",
      milestones:
        "Note: All decode figures were measured at full-quality --experts 6 (7/7 PASS, 0/480 stack canaries). v6.2 (M12 v4.2) delivers 116.20 avg / 150.86 peak tok/s decode with zero decode regression while upgrading 256K -> 1M context, 1K TTFT 3.59 -> 2.43 s, and 256K prefill 411.7 -> 1,061 t/s.",
      industry:
        "Note: Memory capacities, bandwidths, TDPs, and QuietBox 2 MSRP ($9,999 USD) reflect primary vendor specifications; street prices for datacenter SXM GPUs and select OEM systems are indicative ranges [Estimated]. Real decode speed depends on DRAM refresh, collectives, quantization, and speculative acceptance rate."
    },

    hardwareSpecs: [
      {
        subsystem: "Host CPU",
        topology: "AMD Ryzen 7 9700X (Zen 5, 8C/16T, 5.58 GHz, 32 MiB L3, AVX-512)",
        bandwidth: "45.3 GB/s DDR5 measured read",
        role: "SmartQueue P0-P3, 116 ms fast_lcp, 27.2x i_wproj, 19.1x compress_win, AVX-512 AR (0.2%), 1.80 s 0-VRAM Vision (cores 0..7)"
      },
      {
        subsystem: "Host DDR5 RAM",
        topology: "256 GB DDR5-5600 UDIMM (249.3 GiB OS usable, single NUMA)",
        bandwidth: "89.6 GB/s peak / 45.3 GB/s measured",
        role: "Engram-IQ4_NL (103.00 GiB) mmap, 1M active KV (~47 GiB total run), lazy 80 GiB / 64-slot pool, 16 GiB prefix, mmproj-Q8_0 (494 MiB)"
      },
      {
        subsystem: "PCIe DMA Bus",
        topology: "Switchless 4x independent CPU root ports PCIe Gen4 x4 (Gen5 silicon, BAR4 32 GiB)",
        bandwidth: "~6.0 GB/s/chip (~24 GB/s aggregate)",
        role: "Zero-copy PREFILL_MOE DMA + BH_PF_DETILE_AR=1; bypassed completely by M12 v4.2 Zero-PCIe on-chip attention chain"
      },
      {
        subsystem: "2x Blackhole P300c",
        topology: "Board 0 (BH0+BH1) + Board 1 (BH2+BH3), integrated liquid cooling, 1,350 MHz AICLK",
        bandwidth: "1,300-1,500 W peak (1,600 W PSU)",
        role: "Virtual 1-GPU (BH_VRAM_GIB=140) symmetric TP=4 engine running at 92.4%-98.2% sustained utilization"
      },
      {
        subsystem: "Tensix & RISC-V Array",
        topology: "480 Tensix tiles (120/chip) x 5 Baby RISC-V (2,400 total) + FPU/SFPU",
        bandwidth: "~331.6 TFLOPS FPU (4 chips)",
        role: "M12 v4.2 SFPU O_ACC + 4-core BFP8_KV sparse attention (13.56 ms/L), M10c 73.3 TFLOP/s BFP8_K indexer, 5-core TQ1_75 unpack"
      },
      {
        subsystem: "L1 SRAM & Dual NoC",
        topology: "1.5 MiB L1 SRAM/tile (180 MiB/chip, 720 MiB total) + Dual 2D Torus NoC",
        bandwidth: "Software-managed scratchpad (no cache)",
        role: "Persistent L1 weight cache + DIST_A|DIRECT_DMA Zero-PCIe chain, NoC0 2D multicast, M8d-v2 896 KiB streaming ping-pong"
      },
      {
        subsystem: "400G Ethernet Ring",
        topology: "Ring 0-1-2-3-0 (8 links / 16 active ports: PCB 0-1, 2-3 + external QSFP 0-3, 1-2)",
        bandwidth: "787 GB/s aggregate (0.62 us / 1 KB)",
        role: "Physical ring installed; kept on OCP standby while per-chip Zero-PCIe attention + 0.2% host AR saturates 480 cores"
      },
      {
        subsystem: "GDDR6 Memory Castle",
        topology: "4x 32 GiB (32 channels x 4,080 MiB = 127.50 GiB usable), 16 GT/s",
        bandwidth: "2,048 GB/s peak / 9.87 TB/s BFP2_b eff.",
        role: "100% residency for 15,744 experts (2,828 HOT + 12,916 COLD) + Dense + scratch; zero repack across v5.1..v6.2"
      }
    ],

    milestones: [
      {
        stage: "Failure 0 (Dynamic BAR4 + 72t Spin)",
        architecture: "BH_DS4_ACCEL=1 dynamic promotion + libgomp 72-thread Active Spin",
        decode: "0.92 - 3.36 tok/s",
        ttft1k: "n/a",
        residency: "Dynamic (miss stalls)",
        verdict: "18 ms BAR4 cold-miss stalls + 72-thread spin thrashing on 8 cores -> slower than CPU",
        rowClass: "ds-fail-row"
      },
      {
        stage: "Stage 1 (CPU Baseline)",
        architecture: "Pure AMD Ryzen 7 9700X AVX-512 (8C/16T, 8K)",
        decode: "3.49 / 3.49 tok/s",
        ttft1k: "n/a",
        residency: "0% (0 / 15,744)",
        verdict: "45.3 GB/s measured DDR5 read bandwidth ceiling (1.00x baseline)"
      },
      {
        stage: "Stage 2A (Hybrid Split)",
        architecture: "ACCEL=2: 40L Dense + LM Head on 4 chips BFP8_b, Sparse on Passive CPU",
        decode: "6.25 / 6.25 tok/s",
        ttft1k: "n/a",
        residency: "0% routed (Dense only)",
        verdict: "LM Head 5.8x faster (+79% overall), capped by the CPU sparse expert lane"
      },
      {
        stage: "Stage 2B (Preload + DSpark)",
        architecture: "BFP4_b Dense + 10,771 experts preloaded in BFP2_b + DSpark-3",
        decode: "12.93 / 14.67 tok/s",
        ttft1k: "1.22-1.94 s (short)",
        residency: "68.4% (10,771)",
        verdict: "Asymmetric 27.3/24.4/24.3/24.4 GiB budget cleared the 10.74 s win_cpu stall (3.70x)"
      },
      {
        stage: "Stage 3 (100% GDDR6 PP=4)",
        architecture: "Two-tier HOT BFP2_b (2,978) + COLD TQ1_75 (12,766), PP=4",
        decode: "14.85 / 18.03 tok/s",
        ttft1k: "143.09 s",
        residency: "100% (15,744)",
        verdict: "First 100% GDDR6 residency, trapped by 75% PP=4 pipeline bubbles and CPU prefill"
      },
      {
        stage: "Wave 1-3 TP=4 (M1 -> M6)",
        architecture: "Virtual 1-GPU symmetric TP=4 + Zipf + 120-tile K-split + Direct-in-Dst",
        decode: "39.65 -> 70.41 / 90.19",
        ttft1k: "14.46 -> 7.11 s",
        residency: "100% (15,744)",
        verdict: "Eliminated bubbles; profiling isolated 86% PCIe+NoC I/O wall in EXPERT_BATCH"
      },
      {
        stage: "Stage 4 (TP=4 M7.2 Wave 4C)",
        architecture: "480-tile 5-core NCRISC, 2D NoC0 mcast, 36-tile SFPU SwiGLU, L2 overlap",
        decode: "85.10 / 112.47 tok/s",
        ttft1k: "4.85 s",
        residency: "100% (15,744)",
        verdict: "5.73x faster decode and 29.5x faster 1K TTFT vs PP=4 (0/480 canary, 8K)"
      },
      {
        stage: "Stage 5 (v5.1 M8.2-v3 · 256K)",
        architecture: "M8d-v2 896 KiB streaming Dense, L3-hot wo_a+wo_b, IntervalSet, 256K + Vision",
        decode: "116.66 / 153.43 tok/s",
        ttft1k: "3.59 s",
        residency: "100% (127.40 GiB)",
        verdict: "256K 7/7 Needle (411.7 t/s) + 0-VRAM Vision; exposed prefill attention PCIe bounce & FIFO HOL"
      },
      {
        stage: "Stage 6 (v6.0 M10c + v6.1 SmartQueue)",
        architecture: "M10c 73.3 TFLOP/s BFP8_K indexer (26.4x), 1M context, 4-lane P0-P3 SmartQueue",
        decode: "116.20 / 150.86 tok/s",
        ttft1k: "2.9 s band",
        residency: "100% (127.40 GiB)",
        verdict: "Unlocked 1M lossless (1,537.39 s) + eliminated ~373 s FIFO HOL block via kv_only=1 preemption"
      },
      {
        stage: "Stage 7 (v6.2 M12 v4.2 · 1M Zero-PCIe)",
        architecture: "Zero-PCIe On-Chip wq_b -> SA (SFPU O_ACC) -> wo_chain + Host-Gap Elimination + SmartQueue",
        decode: "116.20 / 150.86 tok/s",
        ttft1k: "2.43 s (58.9x vs PP=4)",
        residency: "100% (0 repack)",
        verdict: "Production champion: 98.2% BH util, >1,050 t/s lossless prefill, 1M 18m 42s (15m 54s Fast), 129 ms warm",
        rowClass: "ds-highlight-row"
      }
    ],

    autopsies: [
      {
        phase: "Autopsy 1 · Early Acceleration Collapse",
        stack: "BH-IQ3 SW Dequant / BAR4 Dynamic / 72t Spin",
        delta: "0.92 -> 12.93 tok/s",
        title: "BRISC software dequant failure, dynamic BAR4 stalls, and 72-thread spin thrashing",
        summary:
          "The first accelerator run dropped to 0.92 tok/s, 3.8x slower than pure CPU (3.49 tok/s), exposing why software dequantization and dynamic cache promotion fail on sparse MoE.",
        symptom:
          "Enabling BH_DS4_ACCEL=1 dynamic expert promotion alongside 72-thread Active Spin dragged decode down to 0.92-3.36 tok/s. Early BRISC software LUT BH-IQ3 (3.75 bpw) topped out at 84.6 GB/s effective per chip.",
        rootCause:
          "Routing across 15,360 sparse experts caused cold misses on nearly every token, triggering cascading 18 ms BAR4 upload stalls while 72 libgomp threads fought over 8 physical cores. Meanwhile, BRISC software dequant (19.8 GB/s raw / 84.6 GB/s effective BF16) trailed hardware-native BFP4_b (1,325 GB/s, 15.6x) and BFP2_b (2,469 GB/s, 29.0x) by an order of magnitude.",
        rejected:
          "BRISC software BH-IQ3 (3.75 bpw), dynamic BAR4 expert promotion (ACCEL=1), and flat 27 GiB/chip allocation (spilled 560+ experts on chips 1-3, causing 10.74 s serial win_cpu stalls).",
        breakthrough:
          "Switched to 100% static preloading with Zipf two-tier placement (HOT hardware BFP2_b at 55.4 us + 5-core RISC-V COLD BH-TQ1_75 at 1.75 bpw) and isolated Passive OpenMP pinning, locking all 15,744 experts into GDDR6 (0% CPU expert lane)."
      },
      {
        phase: "Autopsy 2 · PP=4 Bubble & Alignment Wall",
        stack: "PP=4 (14.85 tok/s) -> Virtual 1-GPU TP=4 (85.10 tok/s)",
        delta: "5.73x decode / 29.5x 1K TTFT",
        title: "Stuck at 14.85 tok/s even at 100% GDDR6 residency: PP=4 bubbles and the 256-block wall",
        summary:
          "Placing all 15,744 experts into 128 GiB GDDR6 still stalled at 14.85 tok/s and 143.09 s 1K TTFT until virtual 1-GPU symmetric TP=4 unlocked a 5.73x leap.",
        symptom:
          "Even after zeroing the CPU expert lane in Stage 3A, decode stayed at 14.85 avg / 18.03 peak tok/s, 1K cold TTFT lingered at 143.09 s, and Strata's native --tp 4 flag refused to launch.",
        rootCause:
          "At batch size B=1, PP=4 (P=4) suffers a (P-1)/P = 75% pipeline bubble, leaving 3 chips (360 Tensix cores) idle every cycle while chunk prefill (T>16) fell back 100% to CPU. Native --tp 4 failed because splitting expert intermediate width n_ff=2304 four ways yields 576, which is not divisible by GGUF IQ1_M's 256-element superblock (576 % 256 = 64 != 0).",
        rejected:
          "Strata native --tp 4, single-core BRISC COLD unpack (603 us), native scalar IQ1_S unpack (689 us), and PP=4 layer rebalancing.",
        breakthrough:
          "Built virtual 1-GPU symmetric TP=4: the host sees one logical GPU (BH_VRAM_GIB=140) while the backend repacks weights into K-align-64 16x16 tiles (576 = 9 x 64, remainder 0; 64B strip padded 2,016 B -> 2,048 B). M7.2 drove all 480 cores in lockstep to 85.10 avg / 112.47 peak tok/s and 4.85 s 1K TTFT."
      },
      {
        phase: "Autopsy 3 · Prefill I/O Wall & 63K Cache Scan",
        stack: "Wave 3 Roofline -> M8d-v2 + IntervalSet O(log M)",
        delta: "-33.8% prefill / +32% decode",
        title: "Breaking the 86% EXPERT_BATCH PCIe+NoC wall and 63,000-node linear cache scans",
        summary:
          "After TP=4 reached the 70 tok/s band, 896 KiB streaming callbacks and an IntervalSet cache structure cleared the remaining prefill I/O and host invalidation walls to hit 116.66 / 153.43 tok/s.",
        symptom:
          "In Wave 3, EXPERT_BATCH_BF16 B=32 stalled at 251-269 us, and adding 256K context plus slot switching slowed decode on every cudaMemcpy or slot_load.",
        rootCause:
          "WAVE3_ROOFLINE profiling proved Tensix compute took only 35-53 us (14%), while 216 us (86%) went to six 640 KiB PCIe + Tile 0 NoC transfers per token. On the host, weight cache invalidation linearly scanned 63,000 nodes, and wo_a -> wo_b bounced 32 MiB FP32 + 16 MiB FP16 + 16 MiB BF16 through DRAM per slab.",
        rejected:
          "M5.1 B=32/64 repeated SrcA re-unpack (4-8x penalty), full host-side FP32 buffering, and wo_b K-split (BH_DENSE_KSPLIT=1 quadrupled PCIe AllReduce, regressing 5.5 ms -> 10.1 ms).",
        breakthrough:
          "Combined on-chip GDDR6 scratch accumulation (BH_CMD_PREFILL_MOE), M8d-v2 full 896 KiB 3-batch streaming Dense (-33.8% bh_prefill), 4 MiB L3-hot fused wo_a -> BF16 -> wo_b, and IntervalSet O(log M) invalidation (+32% decode)."
      },
      {
        phase: "Autopsy 4 · Four Counterintuitive Rejections",
        stack: "--experts 4 / SMT Overlap / 400G Eth / GPU Vision",
        delta: "100% quality · 0/480 canary · 0 MiB Vision",
        title: "Four optimizations that looked fast on paper and failed under measurement",
        summary:
          "Four tempting shortcuts rejected after live silicon measurements proved multilingual collapse, SMT regression, OCP trip risk, and expert eviction.",
        symptom:
          "(1) --experts 4 caused Korean prompts to drift into Chinese (hangul=0), (2) BH_DEC_OVERLAP=1 cut decode 45% from 119.4 to 66.1 tok/s, (3) 400G Eth AllReduce risked OCP trips under full-grid MoE load, and (4) GPU-resident Vision displaced GDDR6 experts.",
        rootCause:
          "(1) Dropping decode top-k routing from 6 to 4 broke multilingual expert paths. (2) On 8 physical Zen 5 cores, active-spin overlap threads fought OMP_WAIT_POLICY=ACTIVE (cores 0..7) for SMT execution units. (3) PCIe + AVX-512 AllReduce takes only 11.3 ms across 40L (0.2%). (4) At 99.92% GDDR6 fill, loading 494 MiB of vision weights forces expert eviction.",
        rejected:
          "Global --experts 4 decode pruning, BH_DEC_OVERLAP=1 active-spin overlap, ERISC 400G Eth AllReduce in host-attention mode, and GDDR6-resident Vision.",
        breakthrough:
          "Kept full-quality --experts 6 decode, locked BH_DEC_OVERLAP=0, kept PCIe Gen4 x4 DMA + AVX-512 AllReduce (0.2%) with 400G Eth on standby, and pinned 0-VRAM CPU Vision to cores 0..7 (1.80 s TTFT in v6.2, 143.66 t/s post-text, 0% regression)."
      },
      {
        phase: "Autopsy 5 · v6.0 M10c 1M Indexer & Tokenizer",
        stack: "M10c 73.3 TFLOP/s BFP8_K INDEX_TOPK + Incremental 1M HTTP Tokenizer",
        delta: "26.4x Indexer · 85x-186x Tokenizer · Full 1M",
        title: "CPU indexer saturation and multi-second HTTP tokenization at 1M context",
        summary:
          "Pushing context from 256K to 1,048,576 tokens turned CPU sparse top-k indexing and full-prompt HTTP tokenization into severe scaling walls.",
        symptom:
          "At 1M context, Zen 5 CPU sparse top-k indexing dominated layer latency (~790 ms/chunk), while re-tokenizing 1M-character multi-turn HTTP payloads stalled warm follow-up requests for seconds before a single layer executed.",
        rootCause:
          "CSA2 sparse attention selects top-512 keys per token from up to 1,048,576 past tokens; running that scoring on an 8-core host CPU hits the 45.3 GB/s DDR5 wall. Meanwhile, stateless JSON HTTP tokenization re-parsed the entire conversation prefix on every turn.",
        rejected:
          "Keeping CSA2 top-k scoring on Zen 5 AVX-512 beyond 256K, full-string BPE re-tokenization per turn, and permanently downgrading decode to e=4/topk=256.",
        breakthrough:
          "Offloaded top-k indexing to Blackhole M10c BFP8_K INDEX_TOPK at 73.3 TFLOP/s (30.01 ms @ 1M, 26.4x faster than Zen 5, overlapped) and built an 85x-186x faster incremental 1M HTTP tokenizer (4-21 ms). Added opt-in M11 Fast (e=4/topk=256 ONLY on cold prefill T>=256 while preserving exact e=6/topk=512 decode and warm T<256)."
      },
      {
        phase: "Autopsy 6 · v6.1 SmartQueue Preemption",
        stack: "4-Lane P0-P3 · Bit-Exact YOCO kv_only=1 · Doubling-Chunk fast_lcp",
        delta: "~373 s HOL -> 10.48 s P0 · 116 ms fast_lcp",
        title: "Eliminating ~373 s FIFO head-of-line blocking and sampled prefix-hash collisions",
        summary:
          "Single-slot (--parallel 1) FIFO serving blocked interactive chat users for minutes behind a single 256K-1M document ingestion until SmartQueue introduced bit-exact chunk preemption.",
        symptom:
          "A short interactive prompt arriving behind a long cold prefill waited ~373 s under FIFO queueing. Early sampled prefix matching also suffered false prefix hits from token-23 sampled collisions, risking corrupted KV reuse.",
        rootCause:
          "Running --parallel > 1 would fragment the tight memory budget and cut single-user decode speed, yet --parallel 1 FIFO could not yield mid-prefill. Moreover, running all 40 layers (including decoder layers L21..L39) on intermediate prefill chunks wasted compute on discarded logits.",
        rejected:
          "Static multi-slot --parallel > 1 (hurts decode and RAM headroom), unpreempted FIFO queueing, and sparse sampled prefix hashing.",
        breakthrough:
          "Built 4-lane SmartQueue (P0-P3) preserving --parallel 1 decode speed: slices long prefills at 16K (idle) / 8K (contended) with bit-exact YOCO kv_only=1 (skipping L21..L39, max_diff=0.00e+00), replaces sampled hashing with doubling-chunk exact fast_lcp (116 ms @ 99.93% hit, 0% false-hit), and adds per-user DRR + SSE 2 s heartbeats. Live S4a 4-way mix: P0 10.48 s < P1-B 14.05 s < P1-A 17.58 s < P2 51.68 s (0 errors)."
      },
      {
        phase: "Autopsy 7 · v6.2 M12 v4.2 Zero-PCIe Chain & Hybrid CLS-v2 Verdict",
        stack: "Zero-PCIe wq_b -> SA -> wo_chain · 98.2% BH Util · Hybrid CLS-v2 Rejected",
        delta: "41.4 -> 13.56 ms/L (3.05x) · 98.2% Util",
        title: "Eliminating the prefill attention PCIe bounce and rejecting lossy Online-TTT LoRA",
        summary:
          "Even after M10c unlocked 1M context in v6.0 (1,537.39 s), bouncing attention intermediates across PCIe capped BH utilization. M12 v4.2 fused the entire sparse-attention chain on-chip while a separate evaluation rejected Hybrid CLS-v2.",
        symptom:
          "In v6.0, separate wq_b, sparse attention, and wo_chain kernels spent 41.4 ms/L shuttling Q/K/V activations across PCIe and stalling behind host-side gaps (i_wproj, compress_win, serial bh_up), keeping 1M lossless cold prefill at 1,537.39 s (~25m 37s).",
        rootCause:
          "Four PCIe Gen4 x4 links (~24 GB/s) cannot keep pace with 480 Tensix cores when prefill attention leaves the chip on every layer. Separately, testing O(1)-memory Hybrid CLS-v2 (Online-TTT LoRA, 27-32 MiB) showed 3-4x prefill overhead, lossy SPILL fallback, and autograd conflict with YOCO kv_only=1.",
        rejected:
          "Separate host-bridged wq_b / SA / wo_chain execution (41.4 ms/L) and Hybrid CLS-v2 Online-TTT LoRA integration (unnecessary when lossless 1M MLA+YOCO KV is already only 0.98 GB).",
        breakthrough:
          "Fused wq_b -> SPARSE_ATTN (Hardware Tensix SFPU O_ACC + async 4-core BFP8_KV + persistent L1 weight cache + DIST_A|DIRECT_DMA) -> wo_chain on-chip at 13.56 ms/L (3.05x faster, cos=0.9999974, 0/480 canary) + host-gap elimination (27.2x i_wproj, 19.1x compress_win). Lifted BH utilization to 92.4%-98.2%, pushing 64K/256K lossless prefill past 1,050 t/s and cutting 1M lossless to 1,121.67 s (18m 42s, 253 s faster than v6.0 M11 Fast while 100% lossless) and 1M M11 Fast to 953.70 s (15m 54s)."
      }
    ],

    contextScaling: [
      {
        workload: "7-prompt warm decode (--experts 6)",
        ttft: "0.20 - 0.35 s",
        prefill: "DSPARK 461.0 us",
        decode: "116.20 avg / 150.86 peak tok/s",
        verification: "7/7 PASS, 0 CPU lane, 0/480 stack canary, 0 decode regression vs v5.1",
        rowClass: "ds-highlight-row"
      },
      {
        workload: "SmartQueue 4-Lane Mix (S4a / S2 / S3)",
        ttft: "P0 10.48 s / 12.28 s",
        prefill: "fast_lcp 116 ms (99.93%)",
        decode: "P1 14.05-17.58 s / P2 51.68 s",
        verification: "0 errors, eliminates ~373 s FIFO HOL block via bit-exact YOCO kv_only=1 (max_diff=0.00e+00)",
        rowClass: "ds-highlight-row"
      },
      {
        workload: "0-VRAM pinned CPU Vision (672x378)",
        ttft: "1.80 s",
        prefill: "99.8 tok/s vision prefill",
        decode: "Post-text 143.66 tok/s",
        verification: "PASS, 0 MiB GDDR6 (pinned Zen 5 cores 0..7), 0% text regression"
      },
      {
        workload: "1K Lossless Cold (M12 v4.2)",
        ttft: "2.43 s",
        prefill: "421 tok/s",
        decode: "116.20 / 150.86 tok/s",
        verification: "PASS (1/7 Needle), 58.9x faster than PP=4 1K TTFT (143.09 s)"
      },
      {
        workload: "4K / 16K Lossless Cold (M12 v4.2)",
        ttft: "6.37 s / 17.46 s",
        prefill: "643 / 938 tok/s",
        decode: "n/a",
        verification: "PASS (2/7 & 3/7 Needles), zero-copy PREFILL_MOE DMA + BH_PF_DETILE_AR=1"
      },
      {
        workload: "64K Lossless Cold (M12 v4.2)",
        ttft: "61.99 s",
        prefill: "1,057 tok/s",
        decode: "n/a",
        verification: "PASS (4/7 Needle), 1.51x faster than v6.0, >1,050 t/s lossless threshold"
      },
      {
        workload: "256K Lossless Cold (M12 v4.2)",
        ttft: "247.11 s",
        prefill: "1,061 tok/s",
        decode: "63.9 tok/s",
        verification: "PASS (5/7 Needle), 2.58x faster than v5.1 M8.2-v3 (636.65 s)"
      },
      {
        workload: "512K Lossless Cold (M12 v4.2)",
        ttft: "518.96 s",
        prefill: "1,010 tok/s",
        decode: "54.8 tok/s",
        verification: "PASS (6/7 Needle), sustained >1,000 t/s past half-million context"
      },
      {
        workload: "1M Lossless Cold (1,047,792t · M12 v4.2)",
        ttft: "1,121.67 s (18m 42s)",
        prefill: "934 tok/s (98.2% BH util)",
        decode: "36.9 tok/s",
        verification: "7/7 Needles PASS, 0 fallbacks, 1.37x vs v6.0 (1,537.39 s) & 253 s faster than v6.0 Fast",
        rowClass: "ds-highlight-row"
      },
      {
        workload: "64K / 256K M11 Fast (tp4-1m-e6-fast)",
        ttft: "54.12 s / 215.74 s",
        prefill: "1,211 / 1,215 tok/s",
        decode: "Exact e=6 / topk=512",
        verification: "2/3 Fast Needles PASS; e=4/topk=256 applies ONLY on cold T>=256"
      },
      {
        workload: "1M M11 Fast (1,048,400t · tp4-1m-e6-fast)",
        ttft: "953.70 s (15m 54s)",
        prefill: "1,099 tok/s",
        decode: "36.3 tok/s (exact e=6)",
        verification: "3/3 Fast Needles PASS (7319 Hz), exact e=6/topk=512 decode & warm T<256 preserved",
        rowClass: "ds-highlight-row"
      },
      {
        workload: "Real 1M Active Warm (dT=4 / dT=31 / dT=499)",
        ttft: "129 ms / 554 ms / 4.12 s",
        prefill: "Incremental 1M tokenizer 4-21 ms",
        decode: "36.9 - 42.1 tok/s",
        verification: "5/5 PASS (4/4 needles), sub-second warm turns at 1,048,576 context"
      },
      {
        workload: "Real 1M RAM Slot Restore (0.98 GB lossless)",
        ttft: "599 ms (restore 0.0 s + dT=31)",
        prefill: "RAM save 0.1 s (80 GiB / 64-slot)",
        decode: "36.9 - 42.1 tok/s",
        verification: "4/4 needles PASS, 94.27-98.0 GiB free RAM post-1M (0.01 GiB swap)",
        rowClass: "ds-highlight-row"
      }
    ],

    kernels: [
      {
        title: "GSQ-RCO (Gumbel-Softmax Quantization + Riemannian Constrained Optimization)",
        formula:
          "GSQ (arXiv:2604.18556) + RCO (arXiv:2605.00649) -> 120 expert tensors (1.75 bpw avg, 112.73 GiB backbone, 100.2% recovery: AIME25 99.17 / GPQA 91.58)",
        explanation:
          "Uniform 1-2 bit rounding breaks sensitive routers and salient MoE experts. GSQ (Gumbel-Softmax Quantization) treats discrete bit-code assignment as a differentiable probabilistic choice during calibration, while RCO (Riemannian Constrained Optimization) updates weights directly on the constrained quantization manifold so quantization error stays minimal. On QB2, those 1.75 bpw weights repack into 64B-aligned BH-TQ1_75 (56 B/tile) and unpack live in 1.5 MiB L1 SRAM via five RISC-V cores per tile using a 1-cycle TCM-LUT.",
        citations: [
          { label: "GSQ (arXiv:2604.18556)", url: "https://arxiv.org/abs/2604.18556" },
          { label: "RCO (arXiv:2605.00649)", url: "https://arxiv.org/abs/2605.00649" },
          {
            label: "ISTA-DASLab model card",
            url: "https://huggingface.co/ISTA-DASLab/DeepSeek-V4.1-Flash-1214-GSQ-RCO-GGUF"
          }
        ]
      },
      {
        title: "Native Tensix BFP2_b / BFP4_b vs software dequant bandwidth",
        formula:
          "Measured effective BF16 per chip: SW BH-IQ3 84.6 GB/s vs HW BFP4_b 1,325 GB/s (15.6x) vs HW BFP2_b 2,469 GB/s (29.0x, 9.87 TB/s across 4 chips)",
        explanation:
          "Single-stream decode is strictly memory-bandwidth bound. Blackhole unpacker hardware feeds shared-exponent block floating point (BFP4_b, BFP2_b) straight into the FPU with zero cycle penalty. Placing Dense in BFP4_b (4.41 GiB) and the 2,828 hottest Zipf experts in BFP2_b (29.13 GiB) amplifies 2,048 GB/s of physical GDDR6 bandwidth into 9.87 TB/s effective BF16 throughput with zero NVMe repack in v6.2.",
        citations: [
          { label: "TT-Metalium (tt-metal)", url: "https://github.com/tenstorrent/tt-metal" },
          {
            label: "QB2 v6.2 receipts",
            url: "https://huggingface.co/yunsooJ/DeepSeek-V4.1-Flash-1214-GSQ-RCO-QB2"
          }
        ]
      },
      {
        title: "M12 v4.2 Zero-PCIe On-Chip Sparse Attention Chain",
        formula:
          "wq_b -> SPARSE_ATTN (SFPU O_ACC + 4-core BFP8_KV + persistent L1 + DIST_A|DIRECT_DMA) -> wo_chain: 41.4 -> 13.56 ms/L (3.05x, cos=0.9999974, 98.2% util)",
        explanation:
          "Prior builds bounced Q, K, V, and attention outputs across PCIe Gen4 x4 on every layer during long prefill. M12 v4.2 fuses the entire sparse attention sequence on all 480 Tensix tiles using hardware SFPU O_ACC accumulation, asynchronous 4-core BFP8_KV feeds, persistent L1 weight caching, and DIST_A|DIRECT_DMA. Combined with zero-copy PREFILL_MOE DMA, BH_PF_DETILE_AR=1, and host-gap elimination (27.2x i_wproj, 19.1x compress_win), Blackhole utilization reaches 92.4%-98.2% and lossless prefill crosses 1,050 tok/s.",
        citations: [
          {
            label: "yunsooJ/DeepSeek-V4.1-Flash-1214-GSQ-RCO-QB2 v6.2",
            url: "https://huggingface.co/yunsooJ/DeepSeek-V4.1-Flash-1214-GSQ-RCO-QB2"
          }
        ]
      },
      {
        title: "M10c 73.3 TFLOP/s BFP8_K Indexer & Opt-In M11 Fast",
        formula:
          "M10c INDEX_TOPK: 73.3 TFLOP/s BFP8_K (30.01 ms @ 1M, 26.4x vs Zen 5) | Incremental 1M tokenizer: 4-21 ms (85x-186x) | M11 Fast 1M: 953.70 s (15m 54s, 1,099 t/s)",
        explanation:
          "Scaling CSA2 sparse attention to 1,048,576 tokens requires scoring up to 1M historical keys per query chunk. M10c moves top-k index scoring onto Blackhole in BFP8_K at 73.3 TFLOP/s (26.4x faster than Zen 5, overlapped with prefill). When raw ingest speed matters most, opt-in M11 Fast (tp4-1m-e6-fast) applies e=4/topk=256 strictly on cold T>=256 chunks (15m 54s for 1M, 3/3 Needles PASS) while preserving exact lossless e=6/topk=512 decode and warm T<256.",
        citations: [
          {
            label: "QB2 v6.2 M10c/M11 receipts",
            url: "https://huggingface.co/yunsooJ/DeepSeek-V4.1-Flash-1214-GSQ-RCO-QB2"
          },
          { label: "DeepSeek-V4.1-Flash (arXiv:2609.19969)", url: "https://arxiv.org/abs/2609.19969" }
        ]
      },
      {
        title: "1M MLA + YOCO + FP4 KV (0.98 GB) & Hybrid CLS-v2 Rejection",
        formula:
          "Standard 40L MHA BF16 (1M = ~1.28 TB) -> CED+CSA2+FP4 (~890 B/tok, 1M lossless slot = 0.98 GB, >1,300x) | Rejected Hybrid CLS-v2 TTT LoRA (27-32 MiB, 3-4x prefill overhead)",
        explanation:
          "DeepSeek-V4.1-Flash combines 20L Causal Encoder to 20L Decoder KV reuse (YOCO), CSA2 sparse indexing, and FP4 KV quantization so a full 1,048,576-token lossless KV slot occupies just 0.98 GB in Host DDR5 (0.1 s save, 599 ms restore + dT=31). Because lossless 1M KV already fits easily in 256 GB DDR5 (94-98 GiB free), O(1)-memory Hybrid CLS-v2 Online-TTT LoRA (27-32 MiB) was explicitly rejected after testing showed 3-4x prefill overhead, lossy SPILL fallback, and autograd conflict with YOCO kv_only=1.",
        citations: [
          { label: "DeepSeek-V4.1-Flash (arXiv:2609.19969)", url: "https://arxiv.org/abs/2609.19969" },
          { label: "DeepSeek-V2 MLA (arXiv:2405.04434)", url: "https://arxiv.org/abs/2405.04434" }
        ]
      },
      {
        title: "Engram host-RAM conditional memory vs MoE routing split",
        formula:
          "748.5B = 551.9B MoE backbone (15,360 experts -> 127.40 GiB GDDR6) + 196.6B Engram (2 tables -> 103.00 GiB Host DDR5 mmap, 0 MiB GDDR6)",
        explanation:
          "Routed MoE experts require six high-bandwidth GDDR6 GEMMs per token, whereas Engram conditional memory hashes token n-grams to read a single table row at layers 1 and 14. Isolating those 196.6B lookup parameters (103.00 GiB in IQ4_NL) in Host DDR5 mmap lets a 748.5B model fit losslessly inside 128 GiB of accelerator GDDR6 while leaving 94-98 GiB of DDR5 free after 1M context.",
        citations: [
          { label: "DeepSeek-V4.1-Flash (arXiv:2609.19969)", url: "https://arxiv.org/abs/2609.19969" },
          { label: "Strata inference runtime", url: "https://github.com/Niko1221/Strata" }
        ]
      },
      {
        title: "DSpark-3 confidence-scheduled semi-autoregressive drafting",
        formula:
          "Throughput = (Effective BW / Active Bytes) x Accepted Tokens | 3-layer 384-expert unified pool (BH_DSPARK_BH=1) + Markov Q8_0 head -> DSPARK verify = 461.0 us",
        explanation:
          "Pure parallel drafters lose acceptance rapidly on later tokens as inter-token dependencies diverge. DSpark-3 pairs a lightweight Markov head (129280x256) with a confidence predictor (conf_proj) to schedule verification length dynamically. Merging its 384 drafter experts (7.92 GiB) into the same 4-chip GDDR6 pool cuts a verify pass to 461.0 us, sustaining 116.20 avg / 150.86 peak tok/s at full --experts 6 quality.",
        citations: [
          { label: "DSpark (arXiv:2607.05147)", url: "https://arxiv.org/abs/2607.05147" },
          {
            label: "QB2 evaluation receipts",
            url: "https://huggingface.co/yunsooJ/DeepSeek-V4.1-Flash-1214-GSQ-RCO-QB2"
          }
        ]
      },
      {
        title: "SmartQueue 4-Lane Preemption, 80 GiB Slot Pool & 0-VRAM Vision",
        formula:
          "P0-P3 YOCO kv_only=1 (16K/8K slice, max_diff=0.00e+00) | fast_lcp 116 ms (99.93% hit) | 80 GiB / 64-slot pool | 1.80 s Vision (0 MiB GDDR6)",
        explanation:
          "SmartQueue keeps full single-user --parallel 1 speed while serving concurrent users without ~373 s FIFO head-of-line stalls: bit-exact YOCO kv_only=1 skips L21..L39 on prefill slices, doubling-chunk fast_lcp prevents token-23 prefix collisions, and per-user DRR + SSE 2 s heartbeats keep clients responsive across OpenAI /v1/chat/completions and Anthropic /v1/messages. Meanwhile, mmproj-Q8_0 (494 MiB) stays pinned to Zen 5 cores 0..7 for 1.80 s image TTFT and 143.66 t/s post-text with 0 MiB GDDR6.",
        citations: [
          {
            label: "yunsooJ/DeepSeek-V4.1-Flash-1214-GSQ-RCO-QB2 v6.2",
            url: "https://huggingface.co/yunsooJ/DeepSeek-V4.1-Flash-1214-GSQ-RCO-QB2"
          },
          { label: "Strata", url: "https://github.com/Niko1221/Strata" }
        ]
      }
    ],

    industryComparison: [
      {
        platform: "Tenstorrent QuietBox 2 (2x Blackhole P300c · v6.2)",
        memory: "128 GiB GDDR6 (4x 32 GiB) + 256 GB DDR5 (liquid tower, $9,999 MSRP)",
        bandwidth: "2,048 GB/s (9.87 TB/s BFP2_b eff.)",
        strategy:
          "Single workstation: 100% GDDR6 residency (15,744 experts) + 103 GiB DDR5 Engram + full 1M context (>1,050 t/s lossless prefill, 98.2% util) + 116.20 / 150.86 tok/s decode + SmartQueue.",
        sourceLabel: "Tenstorrent",
        sourceUrl: "https://tenstorrent.com/hardware/tt-quietbox",
        rowClass: "ds-highlight-row"
      },
      {
        platform: "NVIDIA H100 SXM5 (1x / 8x node)",
        memory: "80 GB HBM3 / GPU (8x HGX 640 GB, ~10 kW rack, $250k+ est.)",
        bandwidth: "3,350 GB/s / GPU",
        strategy:
          "Single H100 (80 GB) cannot hold the 123 GiB IQ1_M backbone alone (needs 2x minimum). An 8x H100 node fits unquantized FP8/FP4 at 20-30x the cost and power.",
        sourceLabel: "NVIDIA H100",
        sourceUrl: "https://www.nvidia.com/en-us/data-center/h100/"
      },
      {
        platform: "NVIDIA H200 SXM (1x)",
        memory: "141 GB HBM3e (700 W datacenter SXM, ~$30k-$40k+ est.)",
        bandwidth: "4,800 GB/s",
        strategy:
          "Fits the 123 GiB IQ1_M backbone on one GPU (validated by ISTA-DASLab on 1-2x H200), but requires datacenter SXM server infrastructure.",
        sourceLabel: "NVIDIA H200",
        sourceUrl: "https://www.nvidia.com/en-us/data-center/h200/"
      },
      {
        platform: "NVIDIA B200 SXM (1x)",
        memory: "180-192 GB HBM3e (1,000 W datacenter liquid-cooled rack)",
        bandwidth: "8,000 GB/s",
        strategy:
          "Class-leading bandwidth and native FP4, restricted to datacenter racks. QB2 breaks 100+ tok/s decode and >1,050 t/s 1M prefill in a deskside chassis at under one-tenth the budget.",
        sourceLabel: "NVIDIA Blackwell",
        sourceUrl: "https://www.nvidia.com/en-us/data-center/technologies/blackwell-architecture/"
      },
      {
        platform: "NVIDIA GeForce RTX 5090 (1x)",
        memory: "32 GB GDDR7 (512-bit, 575 W TBP, ~$1,999+ card only)",
        bandwidth: "1,792 GB/s",
        strategy:
          "Strong single-GPU bandwidth, but the 32 GB capacity wall forces ~74% of the 123 GiB backbone onto host RAM over PCIe.",
        sourceLabel: "NVIDIA RTX 5090",
        sourceUrl: "https://www.nvidia.com/en-us/geforce/graphics-cards/50-series/rtx-5090/"
      },
      {
        platform: "NVIDIA DGX Spark (GB10)",
        memory: "128 GB coherent unified LPDDR5x (256-bit compact desktop)",
        bandwidth: "273 GB/s",
        strategy:
          "Unified 128 GB cannot hold both the 123 GiB backbone and 103 GiB Engram in RAM (forces SSD paging), at 1/7.5th of QB2's GDDR6 bandwidth.",
        sourceLabel: "NVIDIA DGX Spark",
        sourceUrl: "https://www.nvidia.com/en-us/products/workstations/dgx-spark/"
      },
      {
        platform: "Apple Mac Studio (M3 Ultra, 512 GB)",
        memory: "Up to 512 GB unified LPDDR5 (quiet desktop, ~$9,499+ est.)",
        bandwidth: "819 GB/s",
        strategy:
          "Fits both backbone and Engram comfortably in 512 GB unified RAM, but runs at 40% of QB2's 2,048 GB/s GDDR6 bandwidth without hardware BFP2_b.",
        sourceLabel: "Apple Mac Studio",
        sourceUrl: "https://www.apple.com/mac-studio/"
      }
    ],

    references: [
      {
        label: "yunsooJ/DeepSeek-V4.1-Flash-1214-GSQ-RCO-QB2 (v6.2 M12 v4.2 + SmartQueue, Apache-2.0, 1M receipts)",
        url: "https://huggingface.co/yunsooJ/DeepSeek-V4.1-Flash-1214-GSQ-RCO-QB2"
      },
      {
        label: "ISTA-DASLab/DeepSeek-V4.1-Flash-1214-GSQ-RCO-GGUF (Upstream 1.75 bpw model card and benchmarks)",
        url: "https://huggingface.co/ISTA-DASLab/DeepSeek-V4.1-Flash-1214-GSQ-RCO-GGUF"
      },
      {
        label: "DeepSeek-V4.1-Flash Architecture Paper: CED, CSA2, YOCO, FP4 KV (arXiv:2609.19969)",
        url: "https://arxiv.org/abs/2609.19969"
      },
      {
        label: "DSpark Confidence-Scheduled Semi-Autoregressive Speculative Decoding (arXiv:2607.05147)",
        url: "https://arxiv.org/abs/2607.05147"
      },
      {
        label: "GSQ: Gumbel-Softmax Quantization (arXiv:2604.18556)",
        url: "https://arxiv.org/abs/2604.18556"
      },
      {
        label: "RCO: Riemannian Constrained Optimization (arXiv:2605.00649)",
        url: "https://arxiv.org/abs/2605.00649"
      },
      {
        label: "DeepSeek-V2 Multi-Head Latent Attention Paper (arXiv:2405.04434)",
        url: "https://arxiv.org/abs/2405.04434"
      },
      {
        label: "Strata Host Inference Runtime (Niko1221/Strata)",
        url: "https://github.com/Niko1221/Strata"
      },
      {
        label: "Tenstorrent QuietBox 2 Hardware Overview",
        url: "https://tenstorrent.com/hardware/tt-quietbox"
      },
      {
        label: "TT-Metalium Open-Source Stack (tenstorrent/tt-metal)",
        url: "https://github.com/tenstorrent/tt-metal"
      },
      {
        label: "AMD Ryzen 7 9700X Official Specifications",
        url: "https://www.amd.com/en/products/processors/desktops/ryzen/9000-series/amd-ryzen-7-9700x.html"
      },
      {
        label: "NVIDIA H100 / H200 / Blackwell / RTX 5090 / DGX Spark & Apple Mac Studio Official Specifications",
        url: "https://www.nvidia.com/en-us/data-center/h200/"
      }
    ]
  },

  ko: {
    meta: {
      title: "748.5B DeepSeek on Tenstorrent QuietBox 2 심층 분석 (v6.2 · 1M 컨텍스트)",
      description:
        "748.5B DeepSeek-V4.1-Flash v6.2(M12 v4.2) 베어메탈 아키텍처 심층 분석과 인터랙티브 하드웨어 시뮬레이터. 4칩 Blackhole 128 GiB GDDR6로 1M 풀 컨텍스트, >1,050 tok/s 무손실 프리필, 116.20 avg / 150.86 peak tok/s 디코드, SmartQueue 선점을 구현했습니다."
    },

    ui: {
      skipLink: "하드웨어 시뮬레이터로 건너뛰기",
      siteWordmark: "AI 인프라 연대기",
      navAria: "심층 분석 섹션 이동",
      langSwitchAria: "언어 선택",
      navSimulator: "시뮬레이터",
      navMemory: "메모리 배치",
      navAutopsy: "장애 분석",
      navKernels: "커널·양자화",
      navChronicle: "전체 연대기",

      heroAria: "748.5B DeepSeek on QuietBox 2 개요",
      heroTitle: "748.5B DeepSeek을 4칩 Blackhole에 올린 기록",
      heroSummaryPrefix:
        "전문가 15,744개를 128 GiB GDDR6에 상주시켜 1M 풀 컨텍스트, >1,050 tok/s 무손실 프리필, 116.20 / 150.86 tok/s 디코드, SmartQueue를 가상 ",
      heroSummaryNowrap: "1-GPU",
      heroSummarySuffix: " TP=4로 구현했습니다.",
      heroCta: "하드웨어 시뮬레이터 보기",

      simHeading: "하드웨어 매핑 인터랙티브 시뮬레이터",
      simIntro:
        "6단계 진화(CPU -> M12 v4.2 1M), 4가지 워크로드 경로, 7개 실리콘 블록을 바꿔 98.2% 활용률로 도는 480개 Tensix 코어를 살펴봅니다.",

      memHeading: "물리 하드웨어와 메모리 배치 구조",
      memIntro:
        "BF16 기준 약 1.5 TB에 달하는 748.5B MoE 모델을 128 GiB GDDR6와 256 GB Host DDR5에 나누어 담아, NVMe 캐시 재패킹 없이 1M 풀 컨텍스트(0.98 GB 슬롯)와 80 GiB / 64-슬롯 RAM 풀을 운용하는 v6.2 실측 예산입니다.",
      memChartAlt:
        "748.5B DeepSeek-V4.1-Flash v6.2가 GSQ-RCO IQ1_M, Zipf 계층 배치, Host DDR5 Engram mmap, 1M KV 및 80 GiB 64-슬롯 풀, 0-VRAM CPU 비전을 거쳐 4칩 128 GiB GDDR6와 256 GB Host DDR5에 분할 상주하는 메모리 예산 차트",

      memTableHeading: "칩별 GDDR6 (BH0..BH3) 및 Host DDR5 메모리 배치표",
      memTableIntro:
        "전문가 15,744개 전체를 128 GiB GDDR6에 재패킹 없이(zero repack) 상주시키고, 256 GB DDR5(가용 249.3 GiB)에 1M 컨텍스트와 80 GiB / 64-슬롯 풀을 배치한 v6.2(M12 v4.2) 최종 구성입니다.",
      memThDomain: "메모리 계층 / 영역",
      memThContents: "배치 대상 및 양자화 포맷",
      memThUsed: "실측 점유",
      memThHeadroom: "여유 / 상한",
      memThNote: "설계 근거 및 비고",

      hwTableHeading: "QuietBox 2 하드웨어 서브시스템 사양 및 추론 역할",
      hwTableIntro:
        "호스트 CPU·DDR5, 무스위치 PCIe DMA, 2x Blackhole P300c 듀얼 ASIC, 480 Tensix 코어, L1 SRAM/NoC, 128 GiB GDDR6의 하드웨어 제원과 v6.2 추론 역할을 정리했습니다.",
      hwThSub: "하드웨어 서브시스템",
      hwThTopo: "물리 구성",
      hwThBw: "대역폭 / 용량",
      hwThRole: "DeepSeek-V4.1-Flash v6.2 추론 역할",

      autopsyHeading: "0.92 tok/s에서 1M Zero-PCIe M12 v4.2까지의 병목·장애 분석",
      autopsyIntro:
        "초기 스핀 락 병목(0.92 tok/s)과 PP=4 파이프라인 유휴(14.85 tok/s), M8.2-v3 256K를 거쳐 v6.2 M12 v4.2의 1M 컨텍스트, 98.2% 활용률 >1,050 tok/s 무손실 프리필, 4-레인 SmartQueue에 도달한 과정입니다.",
      pptpChartAlt:
        "PP=4 직렬 파이프라인 75% 유휴 버블(14.85 tok/s, 1K TTFT 143.09 s)과 가상 1-GPU 대칭 TP=4가 M7.2·M8.2-v3를 거쳐 v6.2 M12 v4.2 1M Zero-PCIe(116.20 avg / 150.86 peak tok/s, 1K TTFT 2.43 s, BH 활용률 98.2%)로 진화한 실측 비교 차트",

      msTableHeading: "단계별 실측 벤치마크 추이",
      msTableIntro:
        "모든 수치는 같은 QuietBox 2(4x Blackhole P300c + Ryzen 7 9700X) 실리콘에서 측정했으며, v1 초기 실패부터 v6.2 M12 v4.2까지 빠짐없이 담았습니다.",
      msThStage: "단계 / 빌드",
      msThArch: "실행 아키텍처",
      msThDecode: "디코드 (평균 / 피크)",
      msThTtft: "1K TTFT",
      msThRes: "GDDR6 전문가",
      msThVerdict: "핵심 병목 또는 해결 내용",

      autopsyLedgerHeading: "핵심 병목·장애 해결 사례 7선",
      autopsyLedgerIntro:
        "각 항목을 펼치면 v1부터 v6.2까지의 현상, 하드웨어·커널 원인, 기각한 시도(Hybrid CLS-v2 포함), 최종 해결 방법과 실측 결과를 확인할 수 있습니다.",
      autopsySummaryLabel: "상세 분석 보기 (현상 → 원인 → 기각한 시도 → 해결 및 실측)",
      autopsyStepSymptom: "현상",
      autopsyStepRootCause: "원인 분석",
      autopsyStepRejected: "기각한 시도",
      autopsyStepBreakthrough: "해결 및 실측 결과",

      ctxTableHeading: "1M 컨텍스트 스케일링(무손실 · M11 Fast), 실측 1M 웜, SmartQueue 및 0-VRAM 비전",
      ctxTableIntro:
        "v6.2 M12 v4.2(--experts 6, 7/7 Needle PASS)의 1K~1M 무손실 구간, 선택형(opt-in) M11 Fast(3/3 PASS), 실측 1M 웜(129 ms / 599 ms 복원), SmartQueue S4a 4-way 혼합, 1.80 s 0-VRAM 비전 실측표입니다.",
      ctxThWorkload: "검증 구간 / 워크로드",
      ctxThTtft: "콜드 TTFT / 지연",
      ctxThPrefill: "프리필 / 복원",
      ctxThDecode: "디코드 속도",
      ctxThVerify: "메모리 및 품질 검증",

      kernelsHeading: "초저비트 양자화, 커널 설계와 업계 비교",
      kernelsIntro:
        "GSQ-RCO(Gumbel-Softmax 양자화 + 리만 제약 최적화), 네이티브 BFP2/BFP4, M12 v4.2 Zero-PCIe 온칩 어텐션, M10c 73.3 TFLOP/s 인덱서, 1M MLA+YOCO KV(0.98 GB), SmartQueue 선점 원리와 업계 하드웨어 비교입니다.",
      kernelCitePrefix: "출처: ",

      indTableHeading: "748.5B MoE 로컬 추론 관점의 업계 하드웨어 비교",
      indTableIntro:
        "748B급 희소 MoE 모델을 단일 서버나 워크스테이션에 올릴 때 메모리 용량, 대역폭, 전력·폼팩터, 양자화 전략이 어떻게 갈리는지 제조사 공식 사양 기준으로 비교했습니다.",
      indThPlatform: "플랫폼",
      indThMem: "가속기 / 메모리 구성",
      indThBw: "합산 대역폭",
      indThStrategy: "748.5B MoE 배치 전략 및 트레이드오프",
      indThSource: "1차 출처",

      ctaHeading: "Apache-2.0 베어메탈 커널, SmartQueue 및 v6.2 실리콘 평가 기록",
      ctaDesc:
        "v6.2 M12 v4.2 펌웨어, SmartQueue 4-레인 서버, 1M 무손실·M11 Fast Needle 로그, 스택 오류 0/480 검증, 재패킹 없는 배포 스크립트 전체가 공개 저장소에 올라가 있습니다.",
      ctaBtn: "Hugging Face 공개 저장소 열기",

      footerRefsHeading: "1차 출처 및 핵심 기술 문헌",
      footerMethodHeading: "실측·추정 구분 및 비식별화 원칙",
      footerMethodP1:
        "모든 실측 수치는 공개 저장소의 실리콘 평가 기록과 프로젝트 로그에 근거하며, 이론 계산치와 시장 추정치는 본문과 표에 명확히 구분해 적었습니다.",
      footerMethodP2Prefix:
        "이 문서는 개인 식별 정보, 사설 IP, 내부 호스트명, 로컬 경로, 인증 키를 제외한 정적 HTML5 아카이브입니다. ",
      footerBackLink: "전체 10개월 AI 인프라 연대기로 돌아가기 ->"
    },

    captions: {
      memoryBudget:
        "v6.2 실측 메모리 예산: 748.5B DeepSeek-V4.1-Flash(BF16 환산 ~1,497 GB)를 4x Blackhole GDDR6(127.40 / 127.50 GiB, 전문가 15,744개 100%, 비전 0 MiB, 재패킹 불필요)와 256 GB Host DDR5(Engram 103.00 GiB + 1M KV/런타임/DMA ~47 GiB + 지연 할당 80 GiB/64-슬롯 풀 + 16 GiB 프리픽스 + 494 MiB 비전 -> 1M 직후 94.27-98.0 GiB 여유, 스왑 0.01 GiB)에 분리 배치.",
      ppVsTp:
        "PP=4 직렬 파이프라인(75% 버블, 14.85 avg / 18.03 peak tok/s, 1K TTFT 143.09 s) 대비 가상 1-GPU 대칭 TP=4의 M7.2(85.10 tok/s, 4.85 s), M8.2-v3 256K(116.66 / 153.43 tok/s, 3.59 s), v6.2 M12 v4.2 1M Zero-PCIe(116.20 avg / 150.86 peak tok/s, 1K TTFT 2.43 s, >1,050 t/s 무손실 프리필, BH 활용률 98.2%) 진화 비교."
    },

    simulator: {
      stages: [
        {
          id: "cpu",
          label: "1. CPU 기준선 (Zen 5 AVX-512)",
          shortLabel: "1. CPU 기준선",
          tokAvg: "3.49",
          tokPeak: "3.49",
          activeCores: "0 / 480 (0%)",
          gddrResidency: "0% (0 / 15,744)",
          pcieState: "유휴 (미사용)",
          bottleneck: "DDR5 실측 45.3 GB/s 대역폭 한계",
          summary:
            "4칩 Blackhole을 쓰지 않는 상태입니다. Ryzen 7 9700X가 Host DDR5에서 748.5B 가중치를 직접 읽어 3.49 tok/s에 머뭅니다 (초기 동적 BAR4 승격 + 72스레드 스핀 실패 시 0.92 tok/s)."
        },
        {
          id: "hybrid",
          label: "2. 하이브리드 분할 (Dense BH + Sparse CPU)",
          shortLabel: "2. Hybrid PCIe",
          tokAvg: "6.25",
          tokPeak: "6.25",
          activeCores: "480 (간헐 가동)",
          gddrResidency: "0% 라우팅 (Dense만)",
          pcieState: "포화 / BAR4 18 ms 스톨 위험",
          bottleneck: "CPU 희소 전문가 레인 및 BAR4 스톨",
          summary:
            "40L Dense와 LM Head(129280x5120)만 4칩 BFP8_b로 올려 LM Head를 5.8배 가속했습니다. Passive OpenMP 분할로 6.25 tok/s를 얻었으나 CPU 희소 전문가 레인이 상한을 만듭니다."
        },
        {
          id: "pp4",
          label: "3. 100% GDDR6 상주 (PP=4 파이프라인)",
          shortLabel: "3. PP=4 GDDR6",
          tokAvg: "14.85",
          tokPeak: "18.03",
          activeCores: "120 / 480 (25%)",
          gddrResidency: "100% (15,744 / 15,744)",
          pcieState: "직렬 스테이지 전달",
          bottleneck: "PP=4 75% 파이프라인 버블 · 1K TTFT 143.09 s",
          summary:
            "HOT BFP2_b(2,978개)와 4코어 RISC-V COLD BH-TQ1_75(12,766개)로 전문가 15,744개를 모두 GDDR6에 올렸습니다. 하지만 B=1에서는 매 순간 3칩(360코어)이 놀고 있습니다."
        },
        {
          id: "tp4_m72",
          label: "4. 가상 1-GPU 대칭 TP=4 (M7.2 Wave 4C)",
          shortLabel: "4. TP=4 M7.2",
          tokAvg: "85.10",
          tokPeak: "112.47",
          activeCores: "480 / 480 (100%)",
          gddrResidency: "100% (15,744 / 15,744)",
          pcieState: "4x Gen4 x4 병렬 DMA (~24 GB/s)",
          bottleneck: "프리필 Dense 왕복, 63K 캐시 스캔, 8K 한계",
          summary:
            "4칩을 단일 가상 GPU 대칭 TP=4로 묶고 5코어 NCRISC, 2D NoC0 멀티캐스트, 36타일 분산 SFPU SwiGLU를 적용해 PP=4 대비 디코드 5.73배, 1K TTFT 29.5배 단축(4.85 s)을 달성했습니다."
        },
        {
          id: "tp4_m82",
          label: "5. M8.2-v3 · 256K (Wave 5B)",
          shortLabel: "5. M8.2 · 256K",
          tokAvg: "116.66",
          tokPeak: "153.43",
          activeCores: "480 / 480 (100%)",
          gddrResidency: "100% (2,828 HOT + 12,916 COLD)",
          pcieState: "Zero-Copy DMA + AVX-512 AR (0.2%)",
          bottleneck: "256K 프리필 어텐션 PCIe 왕복 및 FIFO HOL",
          summary:
            "896 KiB 스트리밍 Dense(-33.8%), L3-hot wo_a+wo_b, IntervalSet(+32%), 256K 7/7 Needle(411.7 t/s), 0-VRAM 비전으로 116.66 / 153.43 tok/s를 달성한 뒤, M12 온칩 체인으로 넘겼습니다."
        },
        {
          id: "tp4_m12",
          label: "6. M12 v4.2 · 1M + SmartQueue (v6.2)",
          shortLabel: "6. M12 v4.2 · 1M",
          tokAvg: "116.20",
          tokPeak: "150.86",
          activeCores: "480 / 480 (98.2% 활용)",
          gddrResidency: "100% (15,744 · 재패킹 불필요)",
          pcieState: "Zero-PCIe 온칩 13.56 ms/L",
          bottleneck: "연산 포화 98.2% 활용률 (스택 오류 0/480)",
          summary:
            "v6.2는 wq_b -> SPARSE_ATTN(SFPU O_ACC + 4코어 BFP8_KV + 상주 L1) -> wo_chain을 온칩 13.56 ms/L(3.05배)로 융합하고 M10c 73.3 TFLOP/s 인덱서를 결합해 >1,050 t/s 무손실 프리필, 1M 컨텍스트(18m 42s / Fast 15m 54s), 129 ms 웜/599 ms 복원, 4-레인 SmartQueue를 완성했습니다."
        }
      ],

      workloads: [
        {
          id: "decode",
          label: "자기회귀 디코드 + DSpark-3 + Engram",
          shortLabel: "디코드 + DSpark-3",
          metric: "116.20 avg / 150.86 peak tok/s (DSPARK 461.0 us)",
          pathNote:
            "GDDR6 (2,828 HOT BFP2_b + 12,916 COLD TQ1_75) -> NoC0 mcast -> 1.5 MiB L1 (5-RISC-V) -> FPU/SFPU -> 4x PCIe Gen4 x4 DMA -> Zen 5 AVX-512 AR (0.2%) + Host DDR5 Engram-IQ4_NL(103 GiB) 1행 희소 조회"
        },
        {
          id: "prefill_chain",
          label: "1M Zero-PCIe 온칩 체인 & M10c 인덱서",
          shortLabel: "1M 온칩 체인",
          metric: "13.56 ms/L (3.05배) · 98.2% 활용 · >1,050 t/s 무손실",
          pathNote:
            "M10c 73.3 TFLOP/s BFP8_K INDEX_TOPK(1M 30.01 ms, 26.4배) 중첩 실행 -> Q/K/V가 PCIe를 타지 않고 480 Tensix + L1 SRAM 내부 상주: wq_b -> SPARSE_ATTN(SFPU O_ACC + 4코어 BFP8_KV + 상주 L1) -> wo_chain (cos=0.9999974)"
        },
        {
          id: "slot",
          label: "1M 슬롯 복원 + 4-레인 SmartQueue (P0-P3)",
          shortLabel: "1M 슬롯 · SmartQueue",
          metric: "129 ms 웜 / 599 ms 0.98 GB 복원 / P0 10.48 s",
          pathNote:
            "SmartQueue P0-P3가 비트 일치 YOCO kv_only=1(16K 유휴/8K 경합, max_diff=0.00e+00)로 장문 프리필을 분할 + 116 ms 더블링 청크 fast_lcp -> 80 GiB / 64-슬롯 DDR5 풀이 0.98 GB 무손실 1M KV를 599 ms에 복원(여유 94-98 GiB)"
        },
        {
          id: "vision",
          label: "0-VRAM Zen 5 고정 CPU 비전",
          shortLabel: "0-VRAM CPU 비전",
          metric: "이미지 TTFT 1.80 s / 직후 텍스트 143.66 t/s / GDDR6 0 MiB",
          pathNote:
            "672x378 이미지 -> Host DDR5(mmproj-Q8_0 494 MiB) -> Zen 5 물리코어 0..7 고정 실행 -> 비전 임베딩만 4칩 TP=4 프리필 주입(TTFT 1.80 s, 99.8 t/s, 직후 텍스트 143.66 t/s, GDDR6 축출 0건)"
        }
      ],

      components: {
        cpu: {
          title: "Zen 5 Host CPU (Ryzen 7 9700X)",
          shortLabel: "Host CPU",
          role: "SmartQueue P0-P3 · 호스트 갭 27x AVX-512 · CSA2/mHC · AVX-512 AR · 0-VRAM 비전",
          specs:
            "8코어 / 16스레드 Zen 5 (최대 5.58 GHz), 32 MiB 공유 L3, 풀 512-bit AVX-512. GOMP_CPU_AFFINITY=0-7 물리 피닝 및 CPU [11..15] 분리 워커(PipeWorker, AsyncReducer, Chip 1..3).",
          memoryMath:
            "v6.2 호스트 갭 제거: 27.2x AVX-512 i_wproj, 4칩 병렬 bh_up, 융합 NT bh_embed_hc_entry, 19.1x compress_win, 85x-186x 증분 1M HTTP 토크나이저(4-21 ms) -> BH 활용률 92.4%-98.2%.",
          stageRoles: {
            cpu: "748.5B Dense와 Sparse 연산 전체를 AVX-512로 단독 처리합니다. 45.3 GB/s DDR5 읽기 한계 때문에 3.49 tok/s에 머뭅니다.",
            hybrid: "희소 라우팅 전문가를 Passive OpenMP로 처리하고 4칩 Dense 결과와 합칩니다(6.25 tok/s 상한).",
            pp4: "토큰당 어텐션·라우팅과 CPU 청크 프리필(T>16) 전체를 맡아 1K 콜드 TTFT가 143.09 s까지 늘어납니다.",
            tp4_m72: "16-CPU 분리 피닝을 적용해 CSA2 어텐션, mHC, 4-way AVX-512 AllReduce(40층 11.3 ms)를 안정적으로 처리합니다.",
            tp4_m82: "L3-hot wo_a+wo_b 융합, IntervalSet O(log M) 캐시 무효화(+32%), 코어 0..7 고정 0-VRAM 비전을 함께 수행합니다.",
            tp4_m12: "호스트 갭을 제거(27.2x i_wproj, 19.1x compress_win)하고 4-레인 SmartQueue P0-P3 + 116 ms fast_lcp + 1.80 s 0-VRAM 비전을 돌려 Blackhole 활용률을 98.2%까지 끌어올렸습니다."
          },
          bottleneck:
            "분리 피닝 [0..7]+[11..15]과 BH_DEC_OVERLAP=0 고정으로 SMT 형제 코어 경합(-45% 급락)을 원천 차단했습니다."
        },
        ddr5: {
          title: "256 GB Host DDR5-5600 RAM",
          shortLabel: "Host DDR5",
          role: "Engram 103.00 GiB · 1M KV(~47 GiB) · 80 GiB / 64-슬롯 풀 · 0-VRAM 비전",
          specs:
            "256 GB 명목 / 249.3 GiB OS 가용, 듀얼채널 이론 89.6 GB/s, QB2 8스레드 STREAM 실측 읽기 45.3 GB/s.",
          memoryMath:
            "Engram-IQ4_NL 103.00 GiB + 1M 런타임/활성 KV/DMA ~47 GiB(총 ~150 GiB) + 지연 할당 80 GiB / 64-슬롯 FastSlotBuf(1M 슬롯=0.98 GB) + 16 GiB 프리픽스 + 494 MiB ViT -> 1M 직후 94.27-98.0 GiB 여유(스왑 0.01 GiB).",
          stageRoles: {
            cpu: "모델 가중치와 KV 전체를 DDR5에서 읽어 옵니다. 45.3 GB/s 읽기 한계가 3.49 tok/s를 직접 제한합니다.",
            hybrid: "희소 전문가 15,360개와 Engram 테이블을 보관하며 CPU 레인이 매 토큰 6개 전문가를 읽어 옵니다.",
            pp4: "Engram 103.00 GiB와 활성 KV를 맡아 GDDR6 127.50 GiB 전체를 MoE 전문가에 비워 줍니다.",
            tp4_m72: "Engram mmap과 칩당 40 MiB 고정 메모리(pinned) PCIe DMA 스테이징 버퍼를 제공하며 8K 구간까지 운영합니다.",
            tp4_m82: "256K 활성 KV, 4슬롯/16 GiB Slot-Parking(0.24 s 복원), 494 MiB 비전을 올리고도 101.86 GiB 여유를 남깁니다.",
            tp4_m12: "1M 활성 KV와 지연 할당 80 GiB / 64-슬롯 FastSlotBuf(무손실 1M 슬롯 0.98 GB, 저장 0.1 s / 복원 599 ms)를 수용하면서도 94.27-98.0 GiB 여유와 스왑 0.01 GiB를 유지합니다."
          },
          bottleneck:
            "45.3 GB/s는 밀집 디코드에는 좁지만, 토큰당 1행 Engram 조회와 0.98 GB 압축 1M 슬롯 복원에는 넉넉합니다."
        },
        pcie: {
          title: "4x 무스위치 PCIe Gen4 x4 루트 포트 DMA",
          shortLabel: "PCIe DMA",
          role: "Zero-Copy 고정 메모리(pinned) DMA · M12 v4.2 온칩 어텐션 체인으로 프리필 우회",
          specs:
            "Blackhole 실리콘 PCIe Gen5 지원 / QB2 실측 무스위치 4x 독립 CPU 루트 포트 PCIe Gen4 x4 (16 GT/s x4), 칩당 ~6.0 GB/s (합산 ~24 GB/s), BAR4=32 GiB.",
          memoryMath:
            "M12 v4.2가 wq_b -> SPARSE_ATTN -> wo_chain을 100% 온칩 처리(어텐션 PCIe 왕복 0회) + Zero-Copy PREFILL_MOE DMA + BH_PF_DETILE_AR=1; 디코드 AllReduce는 0.2%(11.3 ms/40L).",
          stageRoles: {
            cpu: "가속기 미사용으로 PCIe 데이터 트래픽이 없습니다.",
            hybrid: "동적 BAR4 승격 시 콜드 미스마다 18 ms 업로드 스톨이 발생해 0.92 tok/s까지 급락했습니다.",
            pp4: "레이어 경계 활성화 벡터를 BH0 -> BH1 -> BH2 -> BH3 순으로 직렬 전달합니다.",
            tp4_m72: "4개 독립 루트 포트 병렬 고정 메모리(pinned) DMA(~24 GB/s)를 열고 디바이스 주도 noc_write_wide_bulk 쓰기를 사용합니다.",
            tp4_m82: "M8d-v2 스트리밍 콜백으로 디코드 PCIe를 0.2%로 억제했으나 프리필 어텐션은 여전히 호스트를 왕복했습니다.",
            tp4_m12: "M12 v4.2 Zero-PCIe 온칩 체인이 프리필 어텐션 PCIe 왕복을 제거(41.4 -> 13.56 ms/L, 3.05배)하고 Zero-Copy PREFILL_MOE DMA 및 BH_PF_DETILE_AR=1을 결합했습니다."
          },
          bottleneck:
            "CPU BAR4 MMIO 읽기(50-150 MB/s)는 전면 금지이며, M12 v4.2는 프리필 어텐션 트래픽 자체를 PCIe에서 제거했습니다."
        },
        tensix: {
          title: "4x Blackhole P300c · 480 Tensix & 2,400 RISC-V",
          shortLabel: "480 Tensix",
          role: "Zero-PCIe 체인(SFPU O_ACC) · M10c 73.3 TFLOP/s 인덱서 · 98.2% BH 활용률",
          specs:
            "2x P300c 듀얼 ASIC 카드 (Board 0: BH0+BH1, Board 1: BH2+BH3), 1,350 MHz AICLK, 480 Tensix x 5 RISC-V (총 2,400), FPU ~331.6 TFLOPS.",
          memoryMath:
            "M12 v4.2 융합 wq_b -> SA(SFPU O_ACC + 4코어 BFP8_KV) -> wo_chain = 13.56 ms/L (3.05배, cos=0.9999974); M10c INDEX_TOPK = 73.3 TFLOP/s (1M 30.01 ms, 26.4배); DSPARK = 461.0 us; 스택 오류 0/480.",
          stageRoles: {
            cpu: "480개 Tensix 코어 전체가 유휴 상태입니다 (0 / 480 활성).",
            hybrid: "Dense와 LM Head 구간에서만 짧게 가동한 뒤 CPU 희소 전문가가 끝나기를 기다립니다.",
            pp4: "레이어 파이프라인 직렬 실행 탓에 매 순간 1칩 120코어만 일하고 3칩 360코어(75%)가 놉니다.",
            tp4_m72: "480코어 전체가 동시 가동됩니다. 5코어 NCRISC 언팩과 36타일 분산 SFPU SwiGLU로 85.10 / 112.47 tok/s를 열었습니다.",
            tp4_m82: "M8d-v2 스트리밍 Dense와 DSpark-3 통합 풀로 116.66 / 153.43 tok/s(스택 오류 0/480)를 유지했습니다.",
            tp4_m12: "480타일 전체가 융합 Zero-PCIe 희소 어텐션(SFPU O_ACC + 4코어 BFP8_KV)과 M10c 73.3 TFLOP/s 인덱서를 92.4%-98.2% 활용률로 구동해 >1,050 t/s 무손실 프리필과 116.20 / 150.86 tok/s 디코드를 달성했습니다."
          },
          bottleneck:
            "1M 프리필 중 98.2% BH 활용률 달성은 480코어가 완전히 연산 포화 상태임을 뜻하며, 스택 오류 0/480 검증을 통과했습니다."
        },
        l1noc: {
          title: "720 MiB 온칩 L1 SRAM & Dual 2D Torus NoC",
          shortLabel: "L1 / NoC",
          role: "L1 상주 가중치 캐시 · DIST_A|DIRECT_DMA · Zero-PCIe 온칩 스테이징",
          specs:
            "타일당 1.5 MiB L1 SRAM (칩당 180 MiB, 4칩 720 MiB), 소프트웨어 관리 스크래치패드(하드웨어 캐시 없음), Dual 2D Torus NoC.",
          memoryMath:
            "L1 상주 가중치 캐시 + DIST_A|DIRECT_DMA로 wq_b -> SA -> wo_chain 전체를 온칩 유지(13.56 ms/L vs 분리 41.4 ms/L, 3.05배) + M8d-v2 896 KiB 스트리밍 핑퐁.",
          stageRoles: {
            cpu: "온칩 L1 SRAM과 2D Torus NoC를 쓰지 않습니다.",
            hybrid: "Dense BFP8_b 타일 적재에만 제한적으로 활용합니다.",
            pp4: "단일 칩 내 4코어 RISC-V 언팩 버퍼로 동작하지만 유휴 3칩의 540 MiB L1이 놀고 있습니다.",
            tp4_m72: "NoC0 하드웨어 2D 멀티캐스트(2 rects, dual_noc=1), 448 KiB 슈퍼웨이브, Direct-in-Dst를 가동합니다.",
            tp4_m82: "풀 896 KiB 3-배치 핑퐁 스트리밍(M8d-v2)으로 프리필 Dense 시간을 33.8% 줄였습니다.",
            tp4_m12: "L1 상주 가중치 캐시 + DIST_A|DIRECT_DMA로 wq_b, 하드웨어 SFPU O_ACC 희소 어텐션, wo_chain을 PCIe 왕복 없이 720 MiB L1 안에서 완결합니다."
          },
          bottleneck:
            "하드웨어 프리페처가 없는 구조에서 소프트웨어 상주 L1 + DIST_A|DIRECT_DMA로 타일당 1.5 MiB를 Zero-PCIe 어텐션 파이프라인으로 전환했습니다."
        },
        eth: {
          title: "400G 이더넷 링 패브릭 (0-1-2-3-0)",
          shortLabel: "400G ETH",
          role: "물리 4칩 링 백본 (787 GB/s 실측 · TP=4 모드 OCP 대기)",
          specs:
            "8x 400G 링크 / 16 활성 포트 (Board 0 PCB 0-1, Board 1 PCB 2-3, 외부 QSFP 0-3 및 1-2). ERISC 실측: 0.62 us (1 KB), 0.95 us (16 KB), 49 GB/s/link, 787 GB/s 합산.",
          memoryMath:
            "M12 v4.2 온칩 샤드 어텐션 + 0.2% 호스트 AllReduce(11.3 ms/40L) 구조에서는 OCP 보호를 우선해 대기 상태를 유지합니다.",
          stageRoles: {
            cpu: "물리 링 대기 상태입니다.",
            hybrid: "물리 링 대기 상태입니다.",
            pp4: "칩 간 스테이지 전환이 호스트를 거치므로 400G ETH 링은 대기합니다.",
            tp4_m72: "PCIe + AVX-512 AllReduce가 0.2%로 검증되어 ERISC 400G 링은 OCP 안전 경계상 대기를 유지합니다.",
            tp4_m82: "787 GB/s 백본을 보존한 채 OCP 가드로 대기합니다.",
            tp4_m12: "98.2% 1M BH 활용률에서도 칩별 Zero-PCIe 어텐션 + 0.2% 호스트 AR로 충분해 400G ETH 링을 안전하게 OCP 대기로 유지합니다."
          },
          bottleneck:
            "98.2% 전체 480코어 연산과 400G ETH 대용량 트래픽 중첩 시 OCP 트립 위험이 있어 온칩 체인 + 0.2% 호스트 AR이 안전하고 빠릅니다."
        },
        gddr6: {
          title: "128 GiB GDDR6 Memory Castle (2,048 GB/s)",
          shortLabel: "GDDR6 Castle",
          role: "전문가 15,744개 100% 상주 (가용 99.92% · v6.2 NVMe 재패킹 불필요)",
          specs:
            "4x 32 GiB (32채널 x 4,080 MiB = 127.50 GiB 가용), 16 GT/s, 512 GB/s/칩 (4칩 2,048 GB/s; BFP2_b 유효 BF16 9.87 TB/s).",
          memoryMath:
            "v5.1..v6.2 완전 동일 레이아웃(해시 48b0214aee3a2673, 123 GiB 캐시, ~25 s 재적재): Dense 1.10 GiB + 스크래치 0.06 GiB + HOT(2,828) 7.28 GiB + COLD(12,916) 23.40 GiB = 31.85 / 31.875 GiB/칩(총 127.40 GiB, 비전 0 MiB).",
          stageRoles: {
            cpu: "가용 GDDR6 127.50 GiB 전체를 쓰지 않습니다 (0%).",
            hybrid: "40L Dense와 LM Head(BFP8_b)만 적재하며 15,360 라우팅 전문가는 DDR5에 남깁니다.",
            pp4: "100% 상주를 처음 달성했으나 PP=4 구조상 한 번에 1칩 512 GB/s만 씁니다.",
            tp4_m72: "4칩 대칭 TP=4 배치로 2,048 GB/s 합산 대역폭을 동시 가동하고 채널당 8 MiB 스크래치를 확보했습니다.",
            tp4_m82: "127.40 / 127.50 GiB 패킹(HOT 2,828 + COLD 12,916 + Dense + 스크래치)과 비전 VRAM 0 MiB를 달성했습니다.",
            tp4_m12: "v5.1/v6.0/v6.1에서 NVMe 캐시 재패킹 0회(해시 48b0214aee3a2673)로 업그레이드하며, 동일한 127.40 GiB 레이아웃이 >1,050 t/s 1M 프리필과 116.20 / 150.86 tok/s 디코드를 공급합니다."
          },
          bottleneck:
            "64B 정렬 후 여유 0.27 MiB/ch뿐이므로 1M KV(0.98 GB/슬롯), Engram(103 GiB), 비전(494 MiB)을 DDR5에 격리해 GDDR6 축출을 0으로 유지합니다."
        }
      }
    },

    anatomy: [
      {
        title: "Zen 5 Host CPU (AMD Ryzen 7 9700X)",
        specLine: "8코어 / 16스레드 (5.58 GHz) · 32 MiB L3 · AVX-512 · SmartQueue P0-P3 & 호스트 갭 제거",
        description:
          "Ryzen 7 9700X는 4-레인 SmartQueue 선점(P0-P3), 더블링 청크 정밀 fast_lcp(116 ms), 85x-186x 증분 1M HTTP 토크나이저(4-21 ms), 호스트 갭 AVX-512 커널(27.2x i_wproj, 19.1x compress_win, 4칩 병렬 bh_up, 융합 NT bh_embed_hc_entry), 4-way AVX-512 AllReduce(0.2%), 0-VRAM 비전(TTFT 1.80 s)을 수행합니다. 물리코어 피닝(GOMP_CPU_AFFINITY=0-7)과 CPU [11..15] 분리 워커로 Blackhole 활용률을 92.4%-98.2%까지 끌어올렸습니다.",
        placementMath:
          "v6.2 호스트 성과: 27.2x i_wproj | 19.1x compress_win | 116 ms fast_lcp(99.93% 히트) | 1.80 s 0-VRAM 비전(직후 143.66 t/s)"
      },
      {
        title: "256 GB Host DDR5-5600 RAM (가용 249.3 GiB)",
        specLine: "이론 89.6 GB/s · 실측 STREAM 45.3 GB/s · 1M KV + 80 GiB / 64-슬롯 풀 · 여유 94-98 GiB",
        description:
          "196.6B Engram-IQ4_NL(103.00 GiB)을 Host DDR5에 mmap으로 올려 128 GiB GDDR6를 온전히 MoE 전문가에 양보했습니다. v6.2에서는 DDR5가 256K를 넘어 1M 풀 컨텍스트(런타임/1M KV/DMA ~47 GiB)와 지연 할당 80 GiB / 64-슬롯 FastSlotBuf(무손실 1M 슬롯 0.98 GB, 저장 0.1 s / 복원+dT=31 599 ms), 16 GiB 프리픽스 캐시, 494 MiB ViT를 모두 적재하고도 1M 직후 94.27-98.0 GiB 여유(스왑 0.01 GiB)를 남깁니다.",
        placementMath:
          "1M 직후 DDR5 분할: Engram 103.00 GiB + 1M 런타임/KV/DMA ~47 GiB(~150 GiB) + 지연 할당 80 GiB/64-슬롯 + 16 GiB 프리픽스 -> 94.27-98.0 GiB 여유"
      },
      {
        title: "4x 무스위치 PCIe Gen4 x4 루트 포트 DMA",
        specLine: "실리콘 Gen5 지원 / QB2 실측 무스위치 4x PCIe Gen4 x4 · ~6.0 GB/s/칩 (~24 GB/s 합산)",
        description:
          "4개 ASIC이 스위치 없이 각각 독립 CPU 루트 포트(Gen4 x4)에 직결됩니다. CPU BAR4 MMIO 읽기(50-150 MB/s)는 전면 금지하고 WC write_dram 업로드와 디바이스 주도 noc_write_wide_bulk 고정 메모리(pinned) DMA만 허용합니다. v6.2에서는 M12 v4.2가 프리필 희소 어텐션의 PCIe 왕복을 완전히 없애고 Zero-Copy PREFILL_MOE DMA와 BH_PF_DETILE_AR=1을 추가했습니다.",
        placementMath:
          "M12 v4.2 Zero-PCIe 체인: 어텐션 PCIe 왕복 0회(41.4 -> 13.56 ms/L, 3.05배) | 디코드 T=6 120 KiB AR = 0.2%(11.3 ms/40L)"
      },
      {
        title: "2x Blackhole P300c 듀얼 ASIC & 400G 이더넷 링",
        specLine: "Board 0 (BH0+BH1) + Board 1 (BH2+BH3) · AICLK 1,350 MHz · 물리 400G 링 787 GB/s (OCP 대기)",
        description:
          "Strata 호스트 런타임에는 4개 칩을 단일 가상 1-GPU(BH_VRAM_GIB=140)로 노출하고, 4개 고정 스레드가 락프리 스핀 배리어로 대칭 TP=4를 구동합니다. 물리 400G 이더넷 링(0-1-2-3-0, 8링크/16포트, 0.62 us, 787 GB/s)이 연결돼 있으나 M12 v4.2가 샤드별 온칩 어텐션을 수행하고 호스트 AllReduce가 0.2%뿐이라 OCP 가드로 대기를 유지합니다.",
        placementMath:
          "시스템 전력: 카드당 550-600 W TBP, 수랭 일체형 피크 1,300-1,500 W (1,600 W PSU) | 공식 QuietBox 2 MSRP $9,999 USD"
      },
      {
        title: "480 Tensix 코어 · 2,400 RISC-V · 720 MiB L1 SRAM & NoC",
        specLine: "칩당 120 Tensix x 5 RISC-V · 1.5 MiB L1/타일 · 상주 L1 캐시 · BH 활용률 98.2%",
        description:
          "480개 타일마다 5개 Baby RISC-V 코어가 1-사이클 TCM-LUT로 1.75 bpw COLD 가중치를 실시간 언팩하고(스택 오류 0/480), FPU(~331.6 TFLOPS)가 Direct-in-Dst MVMUL과 36타일 SFPU SwiGLU를 수행합니다. v6.2에서는 M10c가 73.3 TFLOP/s BFP8_K Top-K 인덱싱(Zen 5 대비 26.4배)을 맡고, M12 v4.2가 wq_b -> SPARSE_ATTN(하드웨어 SFPU O_ACC + 비동기 4코어 BFP8_KV + 상주 L1 + DIST_A|DIRECT_DMA) -> wo_chain을 13.56 ms/L(cos=0.9999974)로 융합합니다.",
        placementMath:
          "v6.2 온칩 가속: M12 v4.2 13.56 ms/L (41.4 ms/L 대비 3.05배) | M10c INDEX_TOPK 1M 30.01 ms (26.4배) | BH 활용률 92.4%-98.2%"
      },
      {
        title: "128 GiB GDDR6 Memory Castle (가용 127.50 GiB)",
        specLine: "32채널 x 4,080 MiB · 합산 2,048 GB/s · BFP2_b 유효 9.87 TB/s · v6.2 NVMe 재패킹 불필요",
        description:
          "라우팅·드래프터 전문가 15,744개 전체(메인 15,360 + DSpark-3 384)를 CPU 폴백 없이 4칩 GDDR6에 대칭 배치했습니다. Zipf 상위 2,828 HOT 전문가는 하드웨어 BFP2_b, 나머지 12,916 COLD 전문가는 64B 정렬 BH-TQ1_75로 가용 GDDR6의 99.92%(127.40 / 127.50 GiB)를 채웠으며, v5.1/v6.0/v6.1에서 v6.2로 업그레이드할 때 NVMe 캐시 재패킹이 전혀 필요 없습니다(123 GiB, 해시 48b0214aee3a2673, ~25 s 재적재).",
        placementMath:
          "칩당 내역: Dense BFP4_b 1.10 GiB + 스크래치 0.06 GiB + HOT 7.28 GiB + COLD 23.40 GiB = 31.85 / 31.875 GiB (비전 0 MiB)"
      }
    ],

    memoryPartitions: [
      {
        domain: "GDDR6 · Dense 가중치 (BH0..BH3)",
        contents: "40L Dense + Engram KV + LM Head (BFP4_b + Markov BFP8)",
        used: "4.41 GiB (칩당 1.10)",
        headroom: "상한 4.50 GiB (141.2 / 144 MiB/ch)",
        note: "[실측] 대칭 TP=4 샤드, 채널당 2.8 MiB 정렬 여유"
      },
      {
        domain: "GDDR6 · Prefill MoE 스크래치",
        contents: "온칩 BH_CMD_PREFILL_MOE Zero-Copy DMA / y_fp32 누적 버퍼",
        used: "0.25 GiB (칩당 0.06)",
        headroom: "8.00 MiB / ch ([4072..4080 MiB))",
        note: "[실측] --prefill-chunk 32768 + BH_PF_DETILE_AR=1 공급"
      },
      {
        domain: "GDDR6 · HOT 전문가 (2,828개)",
        contents: "Zipf 최빈도 라우팅 전문가 · 하드웨어 네이티브 BFP2_b (80 B/타일)",
        used: "29.13 GiB (칩당 7.28)",
        headroom: "345,600 B / expert / ch",
        note: "[실측+산출] 칩당 유효 BF16 2,469-2,500 GB/s (4칩 9.87 TB/s)"
      },
      {
        domain: "GDDR6 · COLD 전문가 (12,916개)",
        contents: "잔여 라우팅 + 드래프터 전문가 · 5-RISC-V BH-TQ1_75 (56 B/타일)",
        used: "93.61 GiB (칩당 23.40)",
        headroom: "243,200 B / expert / ch (64B 패딩)",
        note: "[실측+산출] n_ff/4=576 스트립을 2,016 B -> 2,048 B로 64B NoC 정렬"
      },
      {
        domain: "GDDR6 합계 (15,744 / 15,744 = 100%)",
        contents: "메인 15,360 + DSpark-3 384 상주 + 비전 0 MiB (v6.2 재패킹 불필요)",
        used: "127.40 GiB (칩당 31.85)",
        headroom: "가용 127.50 GiB (99.92% / 명목 99.6%)",
        note: "[실측] CPU 레인 0%; 123 GiB NVMe 캐시(해시 48b0214aee3a2673, ~25 s 재적재)",
        rowClass: "ds-highlight-row"
      },
      {
        domain: "Host DDR5 · Engram 조건부 메모리",
        contents: "196.6B Engram-IQ4_NL (4.50 bpw, 레이어 1·14 희소 n-gram 테이블)",
        used: "103.00 GiB (110.60 GB)",
        headroom: "GDDR6 점유 0 MiB",
        note: "[제원/실측] GEMM 대역폭 소모 없는 토큰당 1행 mmap 조회"
      },
      {
        domain: "Host DDR5 · 1M 런타임 · KV · DMA · 비전",
        contents: "Strata v6.2 + 1M 활성 KV + 고정 메모리(pinned) DMA + mmproj-Q8_0(494 MiB) + 16 GiB 프리픽스",
        used: "~47.0 GiB",
        headroom: "지연 할당 80 GiB / 64-슬롯 FastSlotBuf",
        note: "[실측] 무손실 1M 슬롯 1개 = 0.98 GB (저장 0.1 s, 복원 + dT=31 599 ms)"
      },
      {
        domain: "Host DDR5 잔여 여유 (1M 활성 직후)",
        contents: "256 GB 명목(OS 가용 249.3 GiB) 중 미사용 여유 메모리",
        used: "94.27 - 98.0 GiB 여유",
        headroom: "스왑 0.01 GiB",
        note: "[실측] 1M 풀 컨텍스트 + 비전 ON 상태에서도 OOM 및 스왑 스래싱 0건",
        rowClass: "ds-highlight-row"
      }
    ],

    notes: {
      memoryPartition:
        "주: Blackhole GDDR6 가용 영역은 채널당 4,080 MiB x 8채널 x 4칩 = 127.50 GiB입니다. v5.1/v6.0/v6.1에서 v6.2(M12 v4.2)로 업그레이드할 때 123 GiB TP=4 NVMe 패킹 캐시(해시 48b0214aee3a2673, ~25 s 재적재)를 그대로 재사용하며 재패킹이 필요 없습니다.",
      milestones:
        "주: 모든 디코드 수치는 풀 품질 --experts 6 기준 실측입니다(7/7 PASS, 스택 오류 0/480). v6.2(M12 v4.2)는 116.20 avg / 150.86 peak tok/s로 디코드 저하 없이 256K -> 1M 컨텍스트, 1K TTFT 3.59 -> 2.43 s, 256K 프리필 411.7 -> 1,061 t/s를 달성했습니다.",
      industry:
        "주: 메모리 용량·대역폭·TDP 및 QuietBox 2 MSRP($9,999 USD)는 제조사 공식 사양이며, 데이터센터 SXM GPU와 일부 OEM 장비 시중 단가는 시장 변동에 따른 참고 범위 [추정]입니다. 실효 디코드 속도는 DRAM 리프레시·집단통신·양자화 및 투기적 디코딩 수락률에 따라 달라집니다."
    },

    hardwareSpecs: [
      {
        subsystem: "Host CPU",
        topology: "AMD Ryzen 7 9700X (Zen 5, 8C/16T, 5.58 GHz, 32 MiB L3, AVX-512)",
        bandwidth: "45.3 GB/s DDR5 실측 읽기",
        role: "SmartQueue P0-P3, 116 ms fast_lcp, 27.2x i_wproj, 19.1x compress_win, AVX-512 AR(0.2%), 1.80 s 0-VRAM 비전(코어 0..7)"
      },
      {
        subsystem: "Host DDR5 RAM",
        topology: "256 GB DDR5-5600 UDIMM (OS 가용 249.3 GiB, 단일 NUMA)",
        bandwidth: "89.6 GB/s 이론 / 45.3 GB/s 실측",
        role: "Engram-IQ4_NL(103.00 GiB) mmap, 1M 활성 KV(~47 GiB), 지연 할당 80 GiB/64-슬롯 풀, 16 GiB 프리픽스, mmproj-Q8_0(494 MiB)"
      },
      {
        subsystem: "PCIe DMA 버스",
        topology: "무스위치 4x 독립 CPU 루트 포트 PCIe Gen4 x4 (실리콘 Gen5 지원, BAR4 32 GiB)",
        bandwidth: "~6.0 GB/s/칩 (~24 GB/s 합산)",
        role: "Zero-Copy PREFILL_MOE DMA + BH_PF_DETILE_AR=1; M12 v4.2 Zero-PCIe 온칩 어텐션 체인으로 프리필 왕복 제거"
      },
      {
        subsystem: "2x Blackhole P300c",
        topology: "Board 0 (BH0+BH1) + Board 1 (BH2+BH3), 수랭 일체형, AICLK 1,350 MHz",
        bandwidth: "1,300-1,500 W 피크 (1,600 W PSU)",
        role: "가상 1-GPU(BH_VRAM_GIB=140) 대칭 TP=4 엔진, 92.4%-98.2% 지속 활용률"
      },
      {
        subsystem: "Tensix & RISC-V 어레이",
        topology: "480 Tensix 타일 (120/칩) x 5 Baby RISC-V (총 2,400 RISC-V) + FPU/SFPU",
        bandwidth: "~331.6 TFLOPS FPU (4칩)",
        role: "M12 v4.2 SFPU O_ACC + 4코어 BFP8_KV 희소 어텐션(13.56 ms/L), M10c 73.3 TFLOP/s BFP8_K 인덱서, 5코어 TQ1_75 언팩"
      },
      {
        subsystem: "L1 SRAM & Dual NoC",
        topology: "타일당 1.5 MiB L1 SRAM (칩당 180 MiB, 4칩 720 MiB) + Dual 2D Torus NoC",
        bandwidth: "SW 관리 스크래치패드 (캐시 없음)",
        role: "L1 상주 가중치 캐시 + DIST_A|DIRECT_DMA Zero-PCIe 체인, NoC0 2D 멀티캐스트, M8d-v2 896 KiB 스트리밍 핑퐁"
      },
      {
        subsystem: "400G 이더넷 링",
        topology: "링 0-1-2-3-0 (8링크 / 16 활성 포트: PCB 0-1, 2-3 + 외부 QSFP 0-3, 1-2)",
        bandwidth: "787 GB/s 합산 (0.62 us / 1 KB)",
        role: "물리 백본 탑재; 칩별 Zero-PCIe 어텐션 + 0.2% 호스트 AR로 480코어를 포화하며 OCP 대기 유지"
      },
      {
        subsystem: "GDDR6 Memory Castle",
        topology: "4x 32 GiB (32채널 x 4,080 MiB = 127.50 GiB 가용), 16 GT/s",
        bandwidth: "2,048 GB/s 피크 / 9.87 TB/s BFP2_b 유효",
        role: "전문가 15,744개 100% 상주(HOT 2,828 + COLD 12,916) + Dense + 스크래치; v5.1..v6.2 재패킹 불필요"
      }
    ],

    milestones: [
      {
        stage: "실패 0 (동적 BAR4 + 72t 스핀)",
        architecture: "BH_DS4_ACCEL=1 동적 승격 + libgomp 72스레드 Active Spin",
        decode: "0.92 - 3.36 tok/s",
        ttft1k: "n/a",
        residency: "동적 (미스 스톨)",
        verdict: "콜드 미스당 18 ms BAR4 업로드 + 8코어 72스레드 스핀 스래싱 -> CPU보다 느림",
        rowClass: "ds-fail-row"
      },
      {
        stage: "Stage 1 (CPU 기준선)",
        architecture: "순수 AMD Ryzen 7 9700X AVX-512 (8C/16T, 8K)",
        decode: "3.49 / 3.49 tok/s",
        ttft1k: "n/a",
        residency: "0% (0 / 15,744)",
        verdict: "DDR5 실측 읽기 45.3 GB/s 대역폭 한계 (기준선 1.00x)"
      },
      {
        stage: "Stage 2A (Hybrid Split)",
        architecture: "ACCEL=2: 40L Dense + LM Head 4칩 BFP8_b, Sparse CPU Passive",
        decode: "6.25 / 6.25 tok/s",
        ttft1k: "n/a",
        residency: "0% 라우팅 (Dense만)",
        verdict: "LM Head 5.8배 가속(+79%), 그러나 CPU 희소 전문가 레인이 6.25 tok/s 상한"
      },
      {
        stage: "Stage 2B (Preload + DSpark)",
        architecture: "BFP4_b Dense + 전문가 10,771개 BFP2_b 사전적재 + DSpark-3",
        decode: "12.93 / 14.67 tok/s",
        ttft1k: "1.22-1.94 s (단문)",
        residency: "68.4% (10,771)",
        verdict: "칩별 비대칭 27.3/24.4/24.3/24.4 GiB 배치로 10.74 s win_cpu 스톨 제거(3.70배)"
      },
      {
        stage: "Stage 3 (100% GDDR6 PP=4)",
        architecture: "2계층 HOT BFP2_b(2,978) + COLD TQ1_75(12,766), PP=4",
        decode: "14.85 / 18.03 tok/s",
        ttft1k: "143.09 s",
        residency: "100% (15,744)",
        verdict: "100% GDDR6 상주 최초 달성, 그러나 PP=4 75% 파이프라인 버블 + CPU 프리필 병목"
      },
      {
        stage: "Wave 1-3 TP=4 (M1 -> M6)",
        architecture: "가상 1-GPU 대칭 TP=4 + Zipf + 120타일 K-split + Direct-in-Dst",
        decode: "39.65 -> 70.41 / 90.19",
        ttft1k: "14.46 -> 7.11 s",
        residency: "100% (15,744)",
        verdict: "버블 0% 전환으로 급상승; EXPERT_BATCH 86%가 PCIe+NoC I/O 병목임을 규명"
      },
      {
        stage: "Stage 4 (TP=4 M7.2 Wave 4C)",
        architecture: "480타일 5코어 NCRISC, 2D NoC0 mcast, 36타일 SFPU SwiGLU, L2 오버랩",
        decode: "85.10 / 112.47 tok/s",
        ttft1k: "4.85 s",
        residency: "100% (15,744)",
        verdict: "PP=4 대비 디코드 5.73배, 1K TTFT 29.5배 단축 (스택 오류 0/480, 8K)"
      },
      {
        stage: "Stage 5 (v5.1 M8.2-v3 · 256K)",
        architecture: "M8d-v2 896 KiB 스트리밍 Dense, L3-hot wo_a+wo_b, IntervalSet, 256K + Vision",
        decode: "116.66 / 153.43 tok/s",
        ttft1k: "3.59 s",
        residency: "100% (127.40 GiB)",
        verdict: "256K 7/7 Needle(411.7 t/s) + 0-VRAM 비전 달성; 프리필 어텐션 PCIe 왕복과 FIFO HOL 노출"
      },
      {
        stage: "Stage 6 (v6.0 M10c + v6.1 SmartQueue)",
        architecture: "M10c 73.3 TFLOP/s BFP8_K 인덱서(26.4배), 1M 컨텍스트, 4-레인 P0-P3 SmartQueue",
        decode: "116.20 / 150.86 tok/s",
        ttft1k: "약 2.9 s대",
        residency: "100% (127.40 GiB)",
        verdict: "1M 무손실 최초 구현(1,537.39 s) + kv_only=1 선점으로 ~373 s FIFO HOL 블록 제거"
      },
      {
        stage: "Stage 7 (v6.2 M12 v4.2 · 1M Zero-PCIe)",
        architecture: "Zero-PCIe 온칩 wq_b -> SA(SFPU O_ACC) -> wo_chain + 호스트 갭 제거 + SmartQueue",
        decode: "116.20 / 150.86 tok/s",
        ttft1k: "2.43 s (PP=4 대비 58.9배)",
        residency: "100% (재패킹 불필요)",
        verdict: "최종 배포판: BH 활용률 98.2%, >1,050 t/s 무손실 프리필, 1M 18m 42s(Fast 15m 54s), 129 ms 웜",
        rowClass: "ds-highlight-row"
      }
    ],

    autopsies: [
      {
        phase: "사례 1 · 초기 가속 성능 저하",
        stack: "BH-IQ3 SW Dequant / BAR4 Dynamic / 72t Spin",
        delta: "0.92 -> 12.93 tok/s",
        title: "BRISC 소프트웨어 역양자화 한계와 동적 BAR4 승격 · 72스레드 스핀 락 병목",
        summary:
          "첫 가속기 연동 시도에서 순수 CPU(3.49 tok/s)보다 3.8배 느린 0.92 tok/s까지 급락하며 소프트웨어 역양자화와 동적 캐시 승격의 물리적 한계를 확인했습니다.",
        symptom:
          "BH_DS4_ACCEL=1로 동적 전문가 승격과 72스레드 Active Spin을 켜자 디코드가 0.92-3.36 tok/s로 급락했습니다. 초기 BRISC 소프트웨어 LUT 기반 BH-IQ3(3.75 bpw)도 칩당 실효 대역폭이 84.6 GB/s에 그쳤습니다.",
        rootCause:
          "15,360개 희소 전문가가 매 토큰 콜드 미스를 내며 18 ms짜리 BAR4 업로드 스톨을 연쇄적으로 일으켰고, 8개 물리 코어에서 libgomp 72스레드가 스핀 락 경합을 벌였습니다. 또한 BRISC 소프트웨어 역양자화(19.8 GB/s raw / 84.6 GB/s 유효 BF16)는 하드웨어 네이티브 BFP4_b(1,325 GB/s, 15.6배)와 BFP2_b(2,469 GB/s, 29.0배)와 성능 격차가 컸습니다.",
        rejected:
          "BRISC 소프트웨어 BH-IQ3(3.75 bpw), 동적 BAR4 전문가 승격(ACCEL=1), 균일 칩당 27 GiB 할당(칩 1-3에서 전문가 560+개 넘침으로 10.74 s 직렬 win_cpu 스톨 유발).",
        breakthrough:
          "100% 정적 사전적재 + Zipf 빈도 2계층(HOT 하드웨어 BFP2_b 55.4 us + 5코어 RISC-V COLD BH-TQ1_75 1.75 bpw)과 Passive OpenMP 분리 피닝으로 전환해 전문가 15,744개 전량을 GDDR6에 상주시켰습니다(CPU 레인 0%)."
      },
      {
        phase: "사례 2 · PP=4 파이프라인 유휴와 정렬 제약",
        stack: "PP=4 (14.85 tok/s) -> Virtual 1-GPU TP=4 (85.10 tok/s)",
        delta: "디코드 5.73배 / 1K TTFT 29.5배 단축",
        title: "100% GDDR6 상주 후에도 14.85 tok/s에 묶인 PP=4 파이프라인 유휴와 GGUF 256-블록 제약",
        summary:
          "전문가 15,744개 전체를 128 GiB GDDR6에 올리고도 디코드가 14.85 tok/s, 1K TTFT가 143.09 s에 멈춘 원인을 규명하고 가상 1-GPU 대칭 TP=4로 5.73배 도약했습니다.",
        symptom:
          "Stage 3A에서 CPU 전문가 레인을 0%로 만들었음에도 디코드는 14.85 avg / 18.03 peak tok/s, 1K 콜드 TTFT는 143.09 s에 묶였고, Strata의 네이티브 --tp 4 옵션은 실행 자체가 거부되었습니다.",
        rootCause:
          "B=1 단일 스트림에서 PP=4(P=4)는 파이프라인 버블 비율 (P-1)/P = 75%로 매 순간 3칩(360 Tensix 코어)이 놀고, 청크 프리필(T>16)이 100% CPU로 떨어졌습니다. 또한 네이티브 --tp 4는 전문가 중간 차원 n_ff=2304를 4분할한 576이 GGUF IQ1_M 슈퍼블록 크기 256으로 나누어떨어지지 않아(576 % 256 = 64 != 0) 텐서 분할을 거부했습니다.",
        rejected:
          "Strata 네이티브 --tp 4 직접 구동, 단일 코어 BRISC COLD 언팩(603 us), 네이티브 스칼라 IQ1_S 언팩(689 us), PP=4 레이어 재배치.",
        breakthrough:
          "호스트가 단일 가상 GPU(BH_VRAM_GIB=140)로 인식하되 백엔드에서 16x16 타일(K-정렬 64 -> 576 = 9 x 64 나머지 0, 64B 스트립 패딩 2,016 B -> 2,048 B)로 재패킹하는 가상 1-GPU 대칭 TP=4를 구현했습니다. M7.2에서 480코어 동시 가동으로 85.10 avg / 112.47 peak tok/s, 1K TTFT 4.85 s를 달성했습니다."
      },
      {
        phase: "사례 3 · 프리필 I/O 병목과 63K 선형 스캔",
        stack: "Wave 3 Roofline -> M8d-v2 + IntervalSet O(log M)",
        delta: "프리필 -33.8% / 디코드 +32%",
        title: "EXPERT_BATCH 86% PCIe+NoC I/O 병목과 63,000노드 캐시 선형 스캔 제거",
        summary:
          "TP=4 전환 뒤 70 tok/s 대에서 잡힌 프리필 I/O 병목과 호스트 캐시 무효화 오버헤드를 896 KiB 스트리밍 콜백과 IntervalSet 자료구조로 해결해 116.66 / 153.43 tok/s를 열었습니다.",
        symptom:
          "Wave 3에서 EXPERT_BATCH_BF16 B=32가 251-269 us에 정체했고, 256K 컨텍스트와 슬롯 전환을 얹을 때 cudaMemcpy·slot_load마다 디코드 속도가 떨어졌습니다.",
        rootCause:
          "WAVE3_ROOFLINE 프로파일링 결과 실제 Tensix 연산은 35-53 us(14%)뿐이고 216 us(86%)가 토큰당 6회 반복되는 640 KiB PCIe + Tile 0 NoC I/O였습니다. 호스트에서는 가중치 맵이 63,000개 노드를 선형 스캔하며 캐시를 무효화했고, wo_a -> wo_b 구간에서 슬랩당 64 MiB 메모리 왕복이 발생했습니다.",
        rejected:
          "M5.1 B=32/64 SrcA 반복 재언팩(4-8배 손실), 호스트 측 FP32 전체 버퍼링 후 재전송, wo_b K-split(BH_DENSE_KSPLIT=1: PCIe AllReduce 4배 증가로 5.5 ms -> 10.1 ms로 저하).",
        breakthrough:
          "채널당 8 MiB GDDR6 스크래치 위에서 온칩 누적하는 BH_CMD_PREFILL_MOE, 풀 896 KiB 3-배치 스트리밍 Dense 콜백 M8d-v2(bh_prefill -33.8%), 4 MiB L3-hot 융합 wo_a -> BF16 -> wo_b, 그리고 63K 선형 스캔을 없앤 IntervalSet O(log M)(+32% 디코드)을 결합했습니다."
      },
      {
        phase: "사례 4 · 실측으로 기각한 4가지 실험",
        stack: "--experts 4 / SMT Overlap / 400G Eth / GPU Vision",
        delta: "품질 100% · 스택 오류 0/480 · 비전 VRAM 0 MiB",
        title: "이론상 빨라 보였지만 실측으로 기각한 4가지 최적화 함정",
        summary:
          "속도나 스펙만 보고 적용했다가 언어 출력 이탈, SMT 성능 저하, OCP 위험, 전문가 축출을 실측으로 확인하고 폐기한 4건의 아키텍처 의사결정 기록입니다.",
        symptom:
          "(1) --experts 4에서 한국어 응답이 중국어로 이탈(hangul=0), (2) BH_DEC_OVERLAP=1 활성화 시 디코드가 119.4 -> 66.1 tok/s로 45% 하락, (3) 400G Eth AllReduce의 전체 480코어 MoE 동시 실행 OCP 위험, (4) GPU 상주 비전의 GDDR6 용량 잠식.",
        rootCause:
          "(1) 디코드 라우팅 전문가를 6개에서 4개로 줄이자 다국어 경로가 무너졌습니다. (2) Ryzen 7 9700X 8 물리코어에서 OMP_WAIT_POLICY=ACTIVE(0..7)와 활성 스핀 오버랩 스레드가 SMT 실행 유닛을 두고 충돌했습니다. (3) PCIe + AVX-512 AllReduce는 40층 전체 11.3 ms(0.2%)뿐입니다. (4) GDDR6가 99.92% 찬 상태에서 494 MiB 비전을 올리면 전문가 축출이 불가피합니다.",
        rejected:
          "전역 --experts 4 디코드 축소, BH_DEC_OVERLAP=1 활성 스핀 오버랩, 호스트 어텐션 경로의 ERISC 400G Eth AllReduce, GDDR6 상주 비전 인코더.",
        breakthrough:
          "--experts 6 풀 품질 디코드를 지키고 BH_DEC_OVERLAP=0으로 고정했습니다. PCIe Gen4 x4 DMA + AVX-512 AllReduce(0.2%)와 400G Eth OCP 대기를 유지하고, Zen 5 코어 0..7 고정 0-VRAM 비전(v6.2 기준 1.80 s TTFT, 직후 텍스트 143.66 t/s)으로 성능 저하 0%를 유지했습니다."
      },
      {
        phase: "사례 5 · v6.0 M10c 1M 인덱서와 토크나이저",
        stack: "M10c 73.3 TFLOP/s BFP8_K INDEX_TOPK + 증분 1M HTTP 토크나이저",
        delta: "인덱서 26.4배 · 토크나이저 85-186배 · 1M 지원 달성",
        title: "1M 컨텍스트에서 드러난 CPU 인덱서 포화와 수 초대 HTTP 토크나이징 병목",
        summary:
          "컨텍스트를 256K에서 1,048,576 토큰으로 확장하자 CPU 희소 Top-K 인덱싱과 전체 프롬프트 HTTP 재토크나이징이 새로운 벽으로 떠올랐습니다.",
        symptom:
          "1M 구간에서 Zen 5 CPU 희소 Top-K 스코어링이 레이어 시간을 지배(~790 ms/청크)했고, 멀티턴 HTTP 요청마다 1M 문자열을 처음부터 다시 토크나이징하느라 웜 후속 턴 시작 전에 수초가 지체되었습니다.",
        rootCause:
          "CSA2 희소 어텐션은 최대 1,048,576개 과거 키 중 토큰당 상위 512개를 선별해야 하므로 8코어 CPU DDR5(45.3 GB/s) 대역폭을 즉시 포화시킵니다. 또한 무상태 JSON HTTP 요청마다 전체 대화를 재파싱하는 BPE 경로가 누적 비용을 키웠습니다.",
        rejected:
          "256K 이상에서 Zen 5 AVX-512 Top-K 인덱서 유지, 턴마다 전체 문자열 BPE 재토크나이징, 디코드까지 e=4/topk=256으로 영구 하향하는 방안.",
        breakthrough:
          "Top-K 인덱서를 Blackhole 온칩 M10c BFP8_K INDEX_TOPK(73.3 TFLOP/s, 1M 기준 30.01 ms, Zen 5 대비 26.4배, 연산 중첩)로 옮기고 85x-186x 빠른 증분 1M HTTP 토크나이저(4-21 ms)를 구현했습니다. 선택형(opt-in) M11 Fast(콜드 프리필 T>=256에만 e=4/topk=256, 디코드·웜 T<256은 정밀 e=6/topk=512 유지)도 분리 제공했습니다."
      },
      {
        phase: "사례 6 · v6.1 SmartQueue 4-레인 선점",
        stack: "4-레인 P0-P3 · 비트 일치 YOCO kv_only=1 · 더블링 청크 fast_lcp",
        delta: "~373 s HOL -> P0 10.48 s · fast_lcp 116 ms",
        title: "~373 s FIFO 선두 대기 지연(HOL Blocking)과 샘플링 프리픽스 오탐 해소",
        summary:
          "단일 슬롯(--parallel 1) FIFO 서빙에서는 256K-1M 장문 프리필 하나가 짧은 대화 요청을 수 분간 막아 세웠습니다. SmartQueue는 비트 일치 청크 선점으로 이 벽을 깼습니다.",
        symptom:
          "장문 콜드 프리필 뒤에 도착한 단문 요청이 FIFO 대기열에서 약 373 s 동안 멈췄습니다. 초기 샘플링 기반 프리픽스 비교에서는 23번째 토큰 충돌로 오탐(false-hit)이 생겨 잘못된 KV 재사용 위험이 노출되었습니다.",
        rootCause:
          "--parallel > 1로 슬롯을 쪼개면 메모리 예산이 깨지고 단일 사용자 디코드 속도가 떨어지지만, --parallel 1 FIFO는 프리필 도중 양보할 수 없었습니다. 게다가 중간 프리필 청크마다 버려질 로짓을 위해 디코더 20개 층(L21..L39)까지 전부 계산하는 낭비가 컸습니다.",
        rejected:
          "정적 멀티 슬롯(--parallel > 1), 비선점 FIFO 대기열, 희소 샘플링 기반 프리픽스 해싱.",
        breakthrough:
          "--parallel 1 디코드 속도를 보존하는 4-레인 SmartQueue(P0-P3)를 구축했습니다. 유휴 16K / 경합 8K 단위로 프리필을 자르되 비트 일치 YOCO kv_only=1(L21..L39 생략, max_diff=0.00e+00)을 적용하고, 더블링 청크 정밀 fast_lcp(99.93% 히트 116 ms, 오탐 0%)와 사용자별 DRR, SSE 2초 하트비트를 더했습니다. 실측 S4a 4-way 혼합: P0 10.48 s < P1-B 14.05 s < P1-A 17.58 s < P2 51.68 s(오류 0건)."
      },
      {
        phase: "사례 7 · v6.2 M12 v4.2 Zero-PCIe 체인 및 Hybrid CLS-v2 기각",
        stack: "Zero-PCIe wq_b -> SA -> wo_chain · BH 98.2% · Hybrid CLS-v2 기각",
        delta: "41.4 -> 13.56 ms/L (3.05배) · BH 98.2%",
        title: "프리필 어텐션 PCIe 왕복 제거와 손실형 Online-TTT LoRA 기각 결정",
        summary:
          "v6.0 M10c로 1M 컨텍스트(1,537.39 s)를 열었지만 어텐션 중간 텐서의 PCIe 왕복이 BH 활용률을 묶고 있었습니다. M12 v4.2가 어텐션 체인을 온칩 융합했고, 병행 평가한 Hybrid CLS-v2는 실측 근거로 기각했습니다.",
        symptom:
          "v6.0에서 분리 실행되던 wq_b, 희소 어텐션, wo_chain이 Q/K/V를 PCIe로 왕복시키고 호스트 갭(i_wproj, compress_win, 직렬 bh_up)에 걸려 레이어당 41.4 ms/L를 소모하며 1M 무손실 프리필이 1,537.39 s(~25m 37s)에 머물렀습니다.",
        rootCause:
          "4x PCIe Gen4 x4(~24 GB/s)는 장문 프리필마다 480 Tensix 코어의 어텐션 중간 텐서를 감당할 수 없습니다. 한편 O(1) 메모리 대안으로 평가한 Hybrid CLS-v2(Online-TTT LoRA, 27-32 MiB)는 프리필 오버헤드가 3-4배 늘고 손실형 SPILL 폴백과 YOCO kv_only=1 간 autograd 충돌이 발생했습니다.",
        rejected:
          "호스트 경유 분리 wq_b / SA / wo_chain 실행(41.4 ms/L) 및 Hybrid CLS-v2 Online-TTT LoRA 통합(이미 DeepSeek 무손실 1M MLA+YOCO KV가 0.98 GB에 불과해 도입 실익 없음).",
        breakthrough:
          "wq_b -> SPARSE_ATTN(하드웨어 Tensix SFPU O_ACC + 비동기 4코어 BFP8_KV + L1 상주 가중치 캐시 + DIST_A|DIRECT_DMA) -> wo_chain을 온칩 13.56 ms/L(3.05배, cos=0.9999974, 스택 오류 0/480)로 융합하고 호스트 갭(27.2x i_wproj, 19.1x compress_win)을 제거했습니다. BH 활용률 92.4%-98.2%와 함께 64K/256K 무손실 프리필이 1,050 t/s를 돌파했고, 1M 무손실은 1,121.67 s(18m 42s, v6.0 M11 Fast보다도 253 s 단축), 1M M11 Fast는 953.70 s(15m 54s)까지 내려왔습니다."
      }
    ],

    contextScaling: [
      {
        workload: "7-프롬프트 웜 디코드 (--experts 6)",
        ttft: "0.20 - 0.35 s",
        prefill: "DSPARK 461.0 us",
        decode: "116.20 avg / 150.86 peak tok/s",
        verification: "7/7 PASS, CPU 레인 0%, 스택 오류 0/480, v5.1 대비 디코드 저하 0%",
        rowClass: "ds-highlight-row"
      },
      {
        workload: "SmartQueue 4-레인 혼합 (S4a / S2 / S3)",
        ttft: "P0 10.48 s / 12.28 s",
        prefill: "fast_lcp 116 ms (99.93%)",
        decode: "P1 14.05-17.58 s / P2 51.68 s",
        verification: "오류 0건, 비트 일치 YOCO kv_only=1(max_diff=0.00e+00)로 ~373 s FIFO HOL 해소",
        rowClass: "ds-highlight-row"
      },
      {
        workload: "0-VRAM 고정 CPU 비전 (672x378)",
        ttft: "1.80 s",
        prefill: "99.8 tok/s 비전 프리필",
        decode: "직후 텍스트 143.66 tok/s",
        verification: "PASS, GDDR6 0 MiB (Zen 5 물리코어 0..7 고정), 텍스트 성능·품질 저하 없음"
      },
      {
        workload: "1K 무손실 콜드 (M12 v4.2)",
        ttft: "2.43 s",
        prefill: "421 tok/s",
        decode: "116.20 / 150.86 tok/s",
        verification: "PASS (1/7 Needle), PP=4 1K TTFT(143.09 s) 대비 58.9배 단축"
      },
      {
        workload: "4K / 16K 무손실 콜드 (M12 v4.2)",
        ttft: "6.37 s / 17.46 s",
        prefill: "643 / 938 tok/s",
        decode: "n/a",
        verification: "PASS (2/7 · 3/7 Needle), Zero-Copy PREFILL_MOE DMA + BH_PF_DETILE_AR=1"
      },
      {
        workload: "64K 무손실 콜드 (M12 v4.2)",
        ttft: "61.99 s",
        prefill: "1,057 tok/s",
        decode: "n/a",
        verification: "PASS (4/7 Needle), v6.0 대비 1.51배, 무손실 1,050 t/s 돌파"
      },
      {
        workload: "256K 무손실 콜드 (M12 v4.2)",
        ttft: "247.11 s",
        prefill: "1,061 tok/s",
        decode: "63.9 tok/s",
        verification: "PASS (5/7 Needle), v5.1 M8.2-v3(636.65 s) 대비 2.58배 단축"
      },
      {
        workload: "512K 무손실 콜드 (M12 v4.2)",
        ttft: "518.96 s",
        prefill: "1,010 tok/s",
        decode: "54.8 tok/s",
        verification: "PASS (6/7 Needle), 50만 토큰 구간에서도 1,000 t/s 이상 유지"
      },
      {
        workload: "1M 무손실 콜드 (1,047,792t · M12 v4.2)",
        ttft: "1,121.67 s (18m 42s)",
        prefill: "934 tok/s (BH 활용률 98.2%)",
        decode: "36.9 tok/s",
        verification: "7/7 Needle PASS, 폴백 0건, v6.0(1,537.39 s) 대비 1.37배 · v6.0 Fast보다 253 s 빠름",
        rowClass: "ds-highlight-row"
      },
      {
        workload: "64K / 256K M11 Fast (tp4-1m-e6-fast)",
        ttft: "54.12 s / 215.74 s",
        prefill: "1,211 / 1,215 tok/s",
        decode: "정밀 e=6 / topk=512 유지",
        verification: "Fast Needle 2/3 PASS; e=4/topk=256은 콜드 T>=256 청크에만 적용"
      },
      {
        workload: "1M M11 Fast (1,048,400t · tp4-1m-e6-fast)",
        ttft: "953.70 s (15m 54s)",
        prefill: "1,099 tok/s",
        decode: "36.3 tok/s (정밀 e=6)",
        verification: "Fast Needle 3/3 PASS (7319 Hz), 정밀 e=6/topk=512 디코드 및 웜 T<256 보존",
        rowClass: "ds-highlight-row"
      },
      {
        workload: "실측 1M 활성 웜 (dT=4 / dT=31 / dT=499)",
        ttft: "129 ms / 554 ms / 4.12 s",
        prefill: "증분 1M 토크나이저 4-21 ms",
        decode: "36.9 - 42.1 tok/s",
        verification: "5/5 PASS (4/4 Needle), 1,048,576 컨텍스트에서 1초 미만 웜 응답"
      },
      {
        workload: "실측 1M RAM 슬롯 복원 (0.98 GB 무손실)",
        ttft: "599 ms (복원 0.0 s + dT=31)",
        prefill: "RAM 저장 0.1 s (80 GiB / 64-슬롯)",
        decode: "36.9 - 42.1 tok/s",
        verification: "4/4 Needle PASS, 1M 직후 잔여 RAM 94.27-98.0 GiB (스왑 0.01 GiB)",
        rowClass: "ds-highlight-row"
      }
    ],

    kernels: [
      {
        title: "GSQ-RCO (Gumbel-Softmax 양자화 + 리만 제약 최적화)",
        formula:
          "GSQ (arXiv:2604.18556) + RCO (arXiv:2605.00649) -> 120 전문가 텐서 (평균 1.75 bpw, 백본 112.73 GiB, 원본 대비 100.2% 회복: AIME25 99.17 / GPQA 91.58)",
        explanation:
          "균일한 1-2비트 반올림은 민감한 라우터와 핵심 전문가를 망가뜨립니다. GSQ(Gumbel-Softmax Quantization)는 이산 양자화 코드 선택을 미분 가능한 확률 분포로 풀어 캘리브레이션 중에 최적 비트를 찾고, RCO(Riemannian Constrained Optimization)는 제약된 양자화 다양체 위에서 가중치를 직접 갱신해 오차를 최소화합니다. QB2에서는 이 1.75 bpw 가중치를 64B 정렬 BH-TQ1_75(56 B/타일)로 재패킹해 1.5 MiB L1 SRAM에서 5개 RISC-V 코어가 1-사이클 TCM-LUT로 실시간 언팩합니다.",
        citations: [
          { label: "GSQ (arXiv:2604.18556)", url: "https://arxiv.org/abs/2604.18556" },
          { label: "RCO (arXiv:2605.00649)", url: "https://arxiv.org/abs/2605.00649" },
          {
            label: "ISTA-DASLab 모델 카드",
            url: "https://huggingface.co/ISTA-DASLab/DeepSeek-V4.1-Flash-1214-GSQ-RCO-GGUF"
          }
        ]
      },
      {
        title: "네이티브 Tensix BFP2_b / BFP4_b vs 소프트웨어 역양자화 대역폭 비교",
        formula:
          "실측 칩당 유효 BF16: SW BH-IQ3 84.6 GB/s vs HW BFP4_b 1,325 GB/s (15.6x) vs HW BFP2_b 2,469 GB/s (29.0x, 4칩 9.87 TB/s)",
        explanation:
          "단일 스트림 디코드는 메모리 대역폭 지배 연산입니다. Blackhole 언패커 하드웨어는 공유 지수 블록 부동소수점(BFP4_b, BFP2_b)을 사이클 손실 없이 FPU에 직결 공급합니다. Dense는 BFP4_b(4.41 GiB)에, Zipf 최빈도 전문가 2,828개는 BFP2_b(29.13 GiB)에 배치해 2,048 GB/s 물리 대역폭을 유효 9.87 TB/s BF16으로 증폭했으며, v6.2에서도 NVMe 캐시 재패킹 없이 그대로 유지됩니다.",
        citations: [
          { label: "TT-Metalium (tt-metal)", url: "https://github.com/tenstorrent/tt-metal" },
          {
            label: "QB2 v6.2 평가 기록",
            url: "https://huggingface.co/yunsooJ/DeepSeek-V4.1-Flash-1214-GSQ-RCO-QB2"
          }
        ]
      },
      {
        title: "M12 v4.2 Zero-PCIe 온칩 희소 어텐션 체인",
        formula:
          "wq_b -> SPARSE_ATTN (SFPU O_ACC + 4코어 BFP8_KV + 상주 L1 + DIST_A|DIRECT_DMA) -> wo_chain: 41.4 -> 13.56 ms/L (3.05배, cos=0.9999974, 활용률 98.2%)",
        explanation:
          "이전 빌드에서는 장문 프리필마다 Q, K, V와 어텐션 출력이 PCIe Gen4 x4를 왕복했습니다. M12 v4.2는 하드웨어 SFPU O_ACC 누적, 비동기 4코어 BFP8_KV 공급, L1 상주 가중치 캐시, DIST_A|DIRECT_DMA를 묶어 전체 희소 어텐션 체인을 480 Tensix 타일 온칩에서 완결합니다. 여기에 Zero-Copy PREFILL_MOE DMA, BH_PF_DETILE_AR=1, 호스트 갭 제거(27.2x i_wproj, 19.1x compress_win)를 더해 BH 활용률 92.4%-98.2%와 1,050 tok/s 돌파 무손실 프리필을 실현했습니다.",
        citations: [
          {
            label: "yunsooJ/DeepSeek-V4.1-Flash-1214-GSQ-RCO-QB2 v6.2",
            url: "https://huggingface.co/yunsooJ/DeepSeek-V4.1-Flash-1214-GSQ-RCO-QB2"
          }
        ]
      },
      {
        title: "M10c 73.3 TFLOP/s BFP8_K 인덱서 & 선택형(opt-in) M11 Fast",
        formula:
          "M10c INDEX_TOPK: 73.3 TFLOP/s BFP8_K (1M 30.01 ms, Zen 5 대비 26.4배) | 증분 1M 토크나이저: 4-21 ms (85-186배) | M11 Fast 1M: 953.70 s (15m 54s, 1,099 t/s)",
        explanation:
          "CSA2 희소 어텐션을 1,048,576 토큰까지 확장하면 쿼리 청크마다 최대 1M 과거 키를 채점해야 합니다. M10c는 Top-K 인덱싱을 Blackhole 온칩 BFP8_K 73.3 TFLOP/s로 오프로드해 Zen 5 대비 26.4배 가속하고 프리필과 중첩했습니다. 초기 프리필(입력 처리) 속도가 최우선일 때는 선택형(opt-in) M11 Fast(tp4-1m-e6-fast)가 콜드 T>=256 청크에만 e=4/topk=256을 적용(1M 15m 54s, 3/3 Needle PASS)하면서 디코드와 웜 T<256은 정밀 e=6/topk=512를 그대로 지킵니다.",
        citations: [
          {
            label: "QB2 v6.2 M10c/M11 평가 기록",
            url: "https://huggingface.co/yunsooJ/DeepSeek-V4.1-Flash-1214-GSQ-RCO-QB2"
          },
          { label: "DeepSeek-V4.1-Flash (arXiv:2609.19969)", url: "https://arxiv.org/abs/2609.19969" }
        ]
      },
      {
        title: "1M MLA + YOCO + FP4 KV(0.98 GB) & Hybrid CLS-v2 기각 근거",
        formula:
          "표준 40L MHA BF16 (1M = ~1.28 TB) -> CED+CSA2+FP4 (~890 B/tok, 1M 무손실 슬롯 0.98 GB, >1,300배) | Hybrid CLS-v2 TTT LoRA 기각(27-32 MiB, 프리필 3-4배 지연)",
        explanation:
          "DeepSeek-V4.1-Flash는 20L Causal Encoder -> 20L Decoder KV 재사용(YOCO), CSA2 희소 인덱싱, FP4 KV 양자화로 1,048,576 토큰 무손실 KV 전체를 단 0.98 GB로 압축했습니다(RAM 저장 0.1 s, 복원 + dT=31 599 ms). 이미 256 GB Host DDR5에 94-98 GiB 여유를 남기며 무손실 1M이 들어가므로, O(1) 메모리 대안인 Hybrid CLS-v2 Online-TTT LoRA(27-32 MiB)는 3-4배 프리필 오버헤드, 손실형 SPILL 폴백, YOCO kv_only=1과의 autograd 충돌을 확인한 뒤 엔진 통합에서 기각했습니다.",
        citations: [
          { label: "DeepSeek-V4.1-Flash (arXiv:2609.19969)", url: "https://arxiv.org/abs/2609.19969" },
          { label: "DeepSeek-V2 MLA (arXiv:2405.04434)", url: "https://arxiv.org/abs/2405.04434" }
        ]
      },
      {
        title: "Engram 호스트-RAM 조건부 메모리 vs MoE 라우팅 역할 분리",
        formula:
          "748.5B = 551.9B MoE 백본 (15,360 전문가 -> 127.40 GiB GDDR6) + 196.6B Engram (2 테이블 -> 103.00 GiB Host DDR5 mmap, GDDR6 0 MiB)",
        explanation:
          "MoE 라우팅 전문가는 매 토큰 6개 행렬곱을 고속 GDDR6에서 읽어야 하지만, Engram 조건부 메모리는 레이어 1과 14에서 토큰 n-gram 해시로 단 1행만 꺼내 쓰는 희소 룩업 테이블입니다. 196.6B 파라미터(IQ4_NL 103.00 GiB)를 Host DDR5 mmap에 격리해 128 GiB GDDR6 안에 748.5B 모델을 수용하고도 1M 직후 94-98 GiB의 DDR5 여유를 남겼습니다.",
        citations: [
          { label: "DeepSeek-V4.1-Flash (arXiv:2609.19969)", url: "https://arxiv.org/abs/2609.19969" },
          { label: "Strata 추론 프레임워크", url: "https://github.com/Niko1221/Strata" }
        ]
      },
      {
        title: "DSpark-3 신뢰도 스케줄 반자기회귀 투기적 디코딩",
        formula:
          "Throughput = (Effective BW / Active Bytes) x Accepted Tokens | 3층 384 전문가 통합 풀(BH_DSPARK_BH=1) + Markov Q8_0 헤드 -> DSPARK 검증 461.0 us",
        explanation:
          "순수 병렬 드래프터는 뒤쪽 토큰으로 갈수록 의존성이 끊어져 수락률이 급락합니다. DSpark-3는 경량 Markov 순차 헤드(129280x256)와 신뢰도 예측기(conf_proj)로 검증 길이를 동적으로 조절합니다. 3개 드래프트 층의 전문가 384개(7.92 GiB)를 메인 15,360개와 같은 4칩 GDDR6 풀에 통합해 검증 패스 461.0 us, 풀 품질 --experts 6 기준 116.20 avg / 150.86 peak tok/s를 유지합니다.",
        citations: [
          { label: "DSpark (arXiv:2607.05147)", url: "https://arxiv.org/abs/2607.05147" },
          {
            label: "QB2 평가 기록",
            url: "https://huggingface.co/yunsooJ/DeepSeek-V4.1-Flash-1214-GSQ-RCO-QB2"
          }
        ]
      },
      {
        title: "SmartQueue 4-레인 선점, 80 GiB 슬롯 풀 & 0-VRAM 비전",
        formula:
          "P0-P3 YOCO kv_only=1 (16K/8K 분할, max_diff=0.00e+00) | fast_lcp 116 ms (99.93% 히트) | 80 GiB / 64-슬롯 풀 | 1.80 s 비전 (GDDR6 0 MiB)",
        explanation:
          "SmartQueue는 --parallel 1 단일 사용자 디코드 속도를 그대로 지키면서 ~373 s FIFO HOL 지연 없이 다중 사용자를 서빙합니다. 비트 일치 YOCO kv_only=1로 프리필 슬라이스에서 L21..L39를 생략하고, 더블링 청크 fast_lcp로 토큰-23 오탐을 없앴으며, 사용자별 DRR과 SSE 2초 하트비트로 OpenAI /v1/chat/completions 및 Anthropic /v1/messages 단독 서버를 제공합니다. mmproj-Q8_0(494 MiB)은 Zen 5 코어 0..7에 고정해 TTFT 1.80 s, 직후 텍스트 143.66 t/s, GDDR6 0 MiB를 유지합니다.",
        citations: [
          {
            label: "yunsooJ/DeepSeek-V4.1-Flash-1214-GSQ-RCO-QB2 v6.2",
            url: "https://huggingface.co/yunsooJ/DeepSeek-V4.1-Flash-1214-GSQ-RCO-QB2"
          },
          { label: "Strata", url: "https://github.com/Niko1221/Strata" }
        ]
      }
    ],

    industryComparison: [
      {
        platform: "Tenstorrent QuietBox 2 (2x Blackhole P300c · v6.2)",
        memory: "128 GiB GDDR6 (4x 32 GiB) + 256 GB DDR5 (수랭 타워, $9,999 공식 MSRP)",
        bandwidth: "2,048 GB/s (BFP2_b 유효 9.87 TB/s)",
        strategy:
          "단일 워크스테이션 100% GDDR6 상주(전문가 15,744개) + DDR5 Engram(103 GiB) + 1M 풀 컨텍스트(>1,050 t/s 무손실 프리필, 활용률 98.2%) + 116.20 / 150.86 tok/s + SmartQueue.",
        sourceLabel: "Tenstorrent 공식",
        sourceUrl: "https://tenstorrent.com/hardware/tt-quietbox",
        rowClass: "ds-highlight-row"
      },
      {
        platform: "NVIDIA H100 SXM5 (단일 / 8x 노드)",
        memory: "80 GB HBM3 / GPU (8x HGX 640 GB, ~10 kW 랙, 수십만 달러 추정)",
        bandwidth: "3,350 GB/s / GPU",
        strategy:
          "단일 H100(80 GB)은 IQ1_M 123 GiB 백본 단독 상주 불가(최소 2장 필요). 8x H100이면 원본 FP8/FP4 무압축이 가능하나 전력·비용이 20-30배 이상.",
        sourceLabel: "NVIDIA H100",
        sourceUrl: "https://www.nvidia.com/en-us/data-center/h100/"
      },
      {
        platform: "NVIDIA H200 SXM (단일)",
        memory: "141 GB HBM3e (700 W SXM 데이터센터 전용, ~$30k-$40k+ 추정)",
        bandwidth: "4,800 GB/s",
        strategy:
          "단일 H200에 IQ1_M 123 GiB 상주 가능(업스트림 ISTA-DASLab 1-2x H200 검증). 단, 일반 데스크톱·워크스테이션 설치는 불가.",
        sourceLabel: "NVIDIA H200",
        sourceUrl: "https://www.nvidia.com/en-us/data-center/h200/"
      },
      {
        platform: "NVIDIA B200 SXM (단일)",
        memory: "180-192 GB HBM3e (1,000 W 데이터센터 액랭 인프라 전용)",
        bandwidth: "8,000 GB/s",
        strategy:
          "압도적 대역폭과 FP4 네이티브 성능이나 데이터센터 랙 전용. QB2는 1/10 이하 예산과 일반 워크스테이션 폼팩터로 100+ tok/s 디코드와 >1,050 t/s 1M 프리필 진입.",
        sourceLabel: "NVIDIA Blackwell",
        sourceUrl: "https://www.nvidia.com/en-us/data-center/technologies/blackwell-architecture/"
      },
      {
        platform: "NVIDIA GeForce RTX 5090 (단일)",
        memory: "32 GB GDDR7 (512-bit, 575 W TBP, ~$1,999+ 카드 단독)",
        bandwidth: "1,792 GB/s",
        strategy:
          "단일 GPU 대역폭은 최상급이나 32 GB 용량 벽으로 123 GiB 백본의 약 74%를 호스트 RAM/PCIe로 넘겨야 해 PCIe 병목이 발생.",
        sourceLabel: "NVIDIA RTX 5090",
        sourceUrl: "https://www.nvidia.com/en-us/geforce/graphics-cards/50-series/rtx-5090/"
      },
      {
        platform: "NVIDIA DGX Spark (GB10)",
        memory: "128 GB 캐시 일관성 통합 LPDDR5x (256-bit, 초소형 데스크톱)",
        bandwidth: "273 GB/s",
        strategy:
          "통합 128 GB 한계로 123 GiB 백본과 103 GiB Engram 동시 RAM 상주 불가(SSD 페이징 필수). 대역폭은 QB2의 1/7.5.",
        sourceLabel: "NVIDIA DGX Spark",
        sourceUrl: "https://www.nvidia.com/en-us/products/workstations/dgx-spark/"
      },
      {
        platform: "Apple Mac Studio (M3 Ultra, 512 GB)",
        memory: "최대 512 GB 통합 LPDDR5 (저소음 데스크톱, ~$9,499+ 추정)",
        bandwidth: "819 GB/s",
        strategy:
          "512 GB 통합 메모리에 백본과 Engram 모두 상주 가능. 단, 대역폭이 QB2(2,048 GB/s)의 40%이며 하드웨어 BFP2_b 가속 미지원.",
        sourceLabel: "Apple Mac Studio",
        sourceUrl: "https://www.apple.com/mac-studio/"
      }
    ],

    references: [
      {
        label: "yunsooJ/DeepSeek-V4.1-Flash-1214-GSQ-RCO-QB2 (v6.2 M12 v4.2 + SmartQueue, Apache-2.0, 1M 실리콘 평가 기록)",
        url: "https://huggingface.co/yunsooJ/DeepSeek-V4.1-Flash-1214-GSQ-RCO-QB2"
      },
      {
        label: "ISTA-DASLab/DeepSeek-V4.1-Flash-1214-GSQ-RCO-GGUF (업스트림 1.75 bpw 모델 카드 및 벤치마크)",
        url: "https://huggingface.co/ISTA-DASLab/DeepSeek-V4.1-Flash-1214-GSQ-RCO-GGUF"
      },
      {
        label: "DeepSeek-V4.1-Flash 아키텍처 논문: CED, CSA2, YOCO, FP4 KV (arXiv:2609.19969)",
        url: "https://arxiv.org/abs/2609.19969"
      },
      {
        label: "DSpark 신뢰도 스케줄 반자기회귀 투기적 디코딩 (arXiv:2607.05147)",
        url: "https://arxiv.org/abs/2607.05147"
      },
      {
        label: "GSQ: Gumbel-Softmax Quantization (arXiv:2604.18556)",
        url: "https://arxiv.org/abs/2604.18556"
      },
      {
        label: "RCO: Riemannian Constrained Optimization (arXiv:2605.00649)",
        url: "https://arxiv.org/abs/2605.00649"
      },
      {
        label: "DeepSeek-V2 Multi-Head Latent Attention 원논문 (arXiv:2405.04434)",
        url: "https://arxiv.org/abs/2405.04434"
      },
      {
        label: "Strata 호스트 추론 프레임워크 (Niko1221/Strata)",
        url: "https://github.com/Niko1221/Strata"
      },
      {
        label: "Tenstorrent QuietBox 2 하드웨어 개요",
        url: "https://tenstorrent.com/hardware/tt-quietbox"
      },
      {
        label: "TT-Metalium 공식 저장소 (tenstorrent/tt-metal)",
        url: "https://github.com/tenstorrent/tt-metal"
      },
      {
        label: "AMD Ryzen 7 9700X 공식 제원",
        url: "https://www.amd.com/en/products/processors/desktops/ryzen/9000-series/amd-ryzen-7-9700x.html"
      },
      {
        label: "NVIDIA H100 / H200 / Blackwell / RTX 5090 / DGX Spark 및 Apple Mac Studio 공식 사양",
        url: "https://www.nvidia.com/en-us/data-center/h200/"
      }
    ]
  }
};
