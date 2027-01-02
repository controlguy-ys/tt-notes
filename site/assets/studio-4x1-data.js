/* Bilingual (EN / KO) verified silicon dataset for QB2 4x 1-Chip P150-Equivalent Studio (studio-4x1)
 * on Tenstorrent QuietBox Blackhole (4x Blackhole P300c dies = 4x P150 silicon, 0 ETH, disjoint CPU pinning).
 * Every metric is grounded in sanitized JSON receipts under models/qb2-studio-4x1/receipts/.
 */
(function () {
  "use strict";

  window.STUDIO_4X1_DATA = {
    en: {
      pageTitle: "QB2 4x 1-Chip P150 Studio: Simultaneous 3x LLM + Video/Audio at 92-97% Roofline",
      h1: "QB2 4x 1-Chip P150-Equivalent Studio",
      subtitle: "Partitioning QuietBox 2 into four independent P150-equivalent accelerators (3x Zero-PCIe LLMs + 1x Video/Audio DiT) hitting 92-97% per-chip hardware roofline with under 0.25% cross-chip contention.",
      meta: [
        "Topology: 4x 1-Chip P150-equiv (120 Tensix · 31.875 GiB · 512 peak / 430 sust GB/s each · 0 ETH)",
        "64s Simultaneous Burst: 274.88 tok/s agg LLM + 1344x768x73f MP4+Audio (overlap=1.000)",
        "Isolation: 0.13-0.24% LLM & +0.14% DiT contention · disjoint 2C/4T CPU pinning",
        "Endurance: 50.98°C peak (cap 85°C) · 442 W 4-ASIC peak · 12/12 quality · 0 Hanzi"
      ],
      headerLinks: {
        hub: "QuietBox 2 Observatory",
        hy4: "Hy4.1-flash 220B V4 →",
        receipts: "Verified Receipts (GitHub) ↗"
      },
      toc: {
        overview: "Overview & KPIs",
        explorer: "4-Chip Studio Explorer",
        equivalence: "P300c Half = P150 Silicon",
        roofline: "64s Full-Load & Roofline",
        chips: "Per-Chip Kernel Wins",
        scaling: "MiniCPM5 Batch & Context",
        deploy: "Dual-Mode & Sources"
      },
      tocMeta: {
        title: "Studio Verification",
        items: [
          "Chip 0: Muse-1.5-30B (1M + ViT · 92.0% BW)",
          "Chip 1: Qwen4-35B-A3B (960K · 97.3% LMHead)",
          "Chip 2: MiniCPM5-15B (2x256K · 900.2 B16)",
          "Chip 3: MiniMax-H3 (73f 63.1s · -21.8%)"
        ]
      },
      kpis: [
        {
          label: "64s 4-Chip Simultaneous",
          value: "274.9 t/s + 73f",
          tone: "good",
          sub: "3x LLM agg + 1344x768x73f MP4+Audio (overlap=1.000)"
        },
        {
          label: "Per-Chip Roofline Peak",
          value: "92-97% BW",
          tone: "accent",
          sub: "Qwen4 498 GB/s (97.3%) · CPM5 94% · Muse 92% · DiT 381 TF"
        },
        {
          label: "Cross-Chip Contention",
          value: "0.13-0.24%",
          tone: "good",
          sub: "LLM delta & +0.14% DiT denoise (<5% gate by >20x)"
        },
        {
          label: "Thermal, Power & Quality",
          value: "50.98°C / 442 W",
          tone: "good",
          sub: "12/12 quality PASS · 0 KO Hanzi · 4/4 CPM5 BF16 Oracle"
        }
      ],
      overviewBody: [
        "Each half of a dual-ASIC Tenstorrent Blackhole P300c card carries the exact same Blackhole silicon die as a standalone Blackhole P150: 120 active Tensix cores, 180 MB of on-chip L1 SRAM, 31.875 GiB of usable GDDR6, and 512 GB/s peak (430 GB/s sustained) memory bandwidth at 1.35 GHz. In studio-4x1 mode, QuietBox 2 splits cleanly across four disjoint /dev/tenstorrent/{0,1,2,3} devices with zero Ethernet ring dependency and pinned 2C/4T host CPU slices so every model stays resident simultaneously with zero swap latency.",
        "Rather than settling for stock wrappers, every single chip was driven to its 1-die physical hardware roofline: Chip 0 serves Muse-Glimmer-1.5-30B (1M context + on-device ViT-G/14, 92.0% sustained BW, 70.5 t/s Math, 97.4 t/s Code, 145.4 t/s at c=8); Chip 1 serves Qwen4-35B-A3B (960K context, 498 GB/s = 97.3% peak LMHead, 280.7 t/s Code DF2, zero-overhead LoRA fusion for 0 Hanzi); Chip 2 runs a from-scratch 51.7 KB Zero-PCIe firmware for MiniCPM5-15B-A2.5B (30.9 to 147.4 t/s B=1 and 900.2 agg t/s B=16, 4/4 BF16 oracle); and Chip 3 runs MiniMax-H3 p150-opt (315.9-381.0 TFLOP/s LoFi DiT, 63.06 s for 1344x768x73f, -21.8% vs stock 80.6 s)."
      ],
      sections: {
        explorer: "Interactive 4-Chip P150 Studio Explorer",
        equivalence: "Exact Hardware Equivalence: 1/2 P300c vs Standalone P150",
        roofline: "64-Second 4-Chip Simultaneous Full-Load & Roofline",
        chips: "Per-Chip Bare-Metal & Kernel Breakthroughs",
        scaling: "Chip 2 MiniCPM5-15B Custom 1-Chip Firmware Scaling",
        deploy: "Dual-Mode Switching & Primary Sources"
      },
      explorerUi: {
        selectLabel: "Inspect Chip Assignment & Live Roofline Telemetry",
        telemetryLabels: ["Peak / Burst Rate", "Hardware Saturation", "GDDR6 / Context", "64s 4-Chip Delta", "Quality & Thermal"],
        specHeaders: ["Device & Port", "Pinned CPU Cores", "Runtime & Quantization", "Verified Highlights"]
      },
      chips: [
        {
          id: "c0",
          short: "Chip 0 · Muse 30B",
          badge: "92% BW · 1M+ViT",
          title: "Chip 0: Muse-Glimmer-1.5-30B-p150 (Multimodal Flagship Chat)",
          m1: "70.5 Math / 97.4 Code",
          m2: "92.0% sust (395.5 GB/s)",
          m3: "18.48 GiB · 1M + ViT",
          m4: "-0.16% (31.51 -> 31.46)",
          m5: "4/4 PASS · 38.7°C · 69 W",
          device: "/dev/tenstorrent/0 · :8011",
          cores: "CPUs 0-1, 8-9 (2C/4T)",
          runtime: "tt-lab batch (6,7,6,6) + AVX-512 + guard 4-gram PLD + DFlash-2",
          highlights: "Plain B=1 22.22 t/s (92.0% of 430 GB/s), c=8 concurrent 145.4 t/s pure (102.3 E2E), 1,141 ptok/s prefill, 50L on-device ViT-G/14, KL=1.49e-7, 328/328 top-1, 0 Hanzi.",
          desc: "Hosts 1M context with 1.22M paged KV pool and on-device 50-layer ViT-G/14 vision on a single P150 die. Guard-fallback 4-gram suffix PLD fires strictly when DFlash-2 pauses, preserving 4/4 bit-exact greedy parity while adding +6% on guarded long-context turns."
        },
        {
          id: "c1",
          short: "Chip 1 · Qwen4 35B",
          badge: "97.3% Peak LMHead",
          title: "Chip 1: Qwen4-35B-A3B (960K Coding & Reasoning MoE)",
          m1: "280.7 Code / 261.9 Math",
          m2: "498 GB/s (97.3% peak)",
          m3: "19.29 GiB · 960K ctx",
          m4: "-0.13% (98.60 -> 98.47)",
          m5: "4/4 PASS · 43.0°C · 62 W",
          device: "/dev/tenstorrent/1 · :8012",
          cores: "CPUs 2-3, 10-11 (2C/4T)",
          runtime: "bh-qwen4-p150 (bh_hw_4.8bpw) + zero-overhead --lm-head-lora v3.2 + DFlash-2",
          highlights: "LMHead saturates 498 GB/s (97.3% of 512 GB/s peak), R=1 97.79 t/s, 983,040-token context in 4,017/4,080 MiB/ch, 149/149 DF2 byte-exact parity, 0 KO Hanzi via fused Multilingual-Fix LoRA.",
          desc: "Four silicon optimization waves eliminated GDN commit=0 stride, L1 GDN conflicts, and Phase C QSA BFP8 exponent RMW races (578.9 ptok/s bit-exact). Fusing Multilingual-Fix LoRA v3.2 into target and DFlash-2 lm_head removed Korean Hanzi leakage at zero runtime overhead."
        },
        {
          id: "c2",
          short: "Chip 2 · MiniCPM5 15B",
          badge: "147 B1 / 900 B16",
          title: "Chip 2: MiniCPM5-15B-A2.5B (From-Scratch 1-Chip Zero-PCIe FW)",
          m1: "147.4 B=1 / 900.2 B=16",
          m2: "LMHead 94% / QGKV 93%",
          m3: "8.24 GiB · 2x256K KV",
          m4: "-0.24% (145.30 -> 144.95)",
          m5: "4/4 Oracle · 38.3°C · 59 W",
          device: "/dev/tenstorrent/2 · :8013",
          cores: "CPUs 4-5, 12-13 (2C/4T)",
          runtime: "bh-minicpm5-p150 custom 51.7 KB Zero-PCIe FW (bh_hw_4.8bpw, 0 ETH)",
          highlights: "4.77x speedup from Iter 0 (30.9 -> 147.4 t/s B=1; 429 B=4; 668.9 B=8; 900.2 agg B=16), MoE_GU 90% / MoE_DN 84% sust BW, 4/4 pure BF16 oracle PASS (cos 0.9945-0.9985, 20/20 greedy), 0/120 stack canaries.",
          desc: "Built from scratch for 1-chip P150 silicon with 4-slot 2-deep prefetch, lossless LoFi strictly on 3-bit-mantissa BFP4, 8-leader parallel RMSNorm, fused 5-core GQA + 2D-mcast Q_A, and transposed MoE_DN cutting peer-to-leader NoC traffic 8x."
        },
        {
          id: "c3",
          short: "Chip 3 · MiniMax-H3",
          badge: "381 TF · 63.1s 73f",
          title: "Chip 3: MiniMax-H3 p150-opt (1344x768 Video + 32 kHz Audio DiT)",
          m1: "63.06 s (73f) / 3.12 s (17f)",
          m2: "315.9-381.0 TF LoFi DiT",
          m3: "1x1 Docker · coresident",
          m4: "+0.14% DiT (64.22 s total)",
          m5: "854 KB MP4 · 51.0°C · 252 W",
          device: "/dev/tenstorrent/3 · :8014",
          cores: "CPUs 6-7, 14-15 (2C/4T)",
          runtime: "MiniMax-H3 p150-opt (22-entry 11x10 LoFi/HiFi2 matmul table, precomputed AdaLN)",
          highlights: "-21.8% faster than stock 80.6 s on 1344x768x73f NFE=4 t2va (denoise 44.64 s = 11.16 s/step, VAE 15.13 s), isolated via Docker --device /dev/tenstorrent/3 so UMD locks never touch Chips 0-2.",
          desc: "Combines a real 22-entry 11x10 LoFi + HiFi2 matmul sweep (clamping VAE ViT subblocks for fp32_dest_acc_en L1 fit), persistent weight cache, precomputed AdaLN, and host text encoding to render full 73-frame HD video with synchronized audio on one P150 die."
        },
        {
          id: "all",
          short: "All 4 Chips · 64s Burst",
          badge: "overlap=1.000",
          title: "All 4 Chips Simultaneous: 64-Second Full-Load Isolation Verification",
          m1: "274.88 t/s + 73f MP4",
          m2: "overlap = 1.000 (64.4 s)",
          m3: "4x 31.875 GiB (127.5G)",
          m4: "0.13-0.24% LLM / +0.14% DiT",
          m5: "50.98°C · 442 W · 12/12 PASS",
          device: "/dev/tenstorrent/{0,1,2,3} · :8011-:8014",
          cores: "Disjoint 8C/16T (2C/4T per chip)",
          runtime: "3x Bare-Metal Zero-PCIe LLMs + 1x Container-Scoped tt-metal DiT",
          highlights: "Generated 12,480 LLM tokens across 3 models simultaneously with a full 1344x768x73f video+audio job: 0 errors, 12/12 quality PASS, 0 KO Hanzi, 34°C thermal margin below 85°C cap.",
          desc: "Proves that per-chip Docker scoping (--device /dev/tenstorrent/3) prevents tt-metal UMD from locking bare-metal KMD engines on Chips 0-2, while disjoint 2C/4T CPU affinity eliminates OpenMP contention across all four accelerators."
        }
      ],
      equivIntro: "Every per-chip benchmark measured on one QuietBox 2 die translates directly to a standalone Blackhole P150 card, with exactly three system-level deltas documented transparently below.",
      equivHeaders: ["Hardware Dimension", "1/2 Blackhole P300c (QB2 Studio)", "Standalone Blackhole P150 Card", "Impact on Studio Benchmarks"],
      equivRows: [
        { highlight: true, cells: ["Active Silicon Die", "120 Tensix · 600 RV32IM · 180 MB L1 · 1.35 GHz", "120 Tensix · 600 RV32IM · 180 MB L1 · 1.35 GHz", "100% identical on-die compute & SRAM"] },
        { highlight: true, cells: ["GDDR6 Memory", "31.875 GiB usable · 512 peak / ~430 sust GB/s", "31.875 GiB usable · 512 peak / ~430 sust GB/s", "100% identical decode roofline"] },
        { highlight: false, cells: ["Delta 1: Host PCIe Link", "PCIe Gen4 x4 (~6.0 GB/s per die)", "PCIe Gen5 x16 (~50 GB/s)", "Zero-PCIe decode neutralizes PCIe gap; P150 loads weights faster"] },
        { highlight: false, cells: ["Delta 2: Cooling", "Closed-loop liquid (38.3-51.0°C @ 442 W 4-die)", "Air blower (single-card chassis airflow)", "QB2 holds 1.35 GHz with >34°C thermal headroom"] },
        { highlight: false, cells: ["Delta 3: 400G Ethernet", "Internal PCB + Samtec ARP6 ring", "External QSFP-DD cages", "Unused in 1-chip mode (0 ETH dependencies)"] }
      ],
      rooflineIntro: "In the 64.4-second simultaneous full-load burst, Chips 0, 1, and 2 streamed continuous English, Code, and Korean requests while Chip 3 rendered a complete 1344x768x73f video+audio generation from start to finish (overlap = 1.000).",
      rooflineSvgCap: "Standalone vs 64-second 4-chip simultaneous throughput (top), per-chip 1-die P150 roofline saturation (bottom left), and Chip 2 MiniCPM5-15B custom 1-chip firmware batch scaling (bottom right).",
      burstHeaders: ["Chip / Model", "Standalone Baseline", "64s 4-Chip Concurrent", "Contention Delta", "Peak Capability (1-Chip)", "Peak Temp / Power"],
      burstRows: [
        { highlight: false, cells: ["Chip 0 · Muse-1.5-30B (1M + ViT)", "31.51 tok/s", "31.46 tok/s", "-0.16% (PASS)", "92.0% sust BW · 70.5 Math · 97.4 Code · 145.4 c=8", "38.74°C · 69 W"] },
        { highlight: false, cells: ["Chip 1 · Qwen4-35B-A3B (960K)", "98.60 tok/s", "98.47 tok/s", "-0.13% (PASS)", "498 GB/s LMHead (97.3% peak) · 280.7 Code DF2", "43.03°C · 62 W"] },
        { highlight: false, cells: ["Chip 2 · MiniCPM5-15B (2x256K)", "145.30 tok/s", "144.95 tok/s", "-0.24% (PASS)", "147.4 B=1 · 900.2 B=16 · LMHead 94% / QGKV 93%", "38.29°C · 59 W"] },
        { highlight: true, cells: ["3-LLM Simultaneous Aggregate", "275.41 tok/s sum", "274.88 tok/s live", "-0.19% (PASS)", "12,480 tokens generated · 12/12 quality · 0 Hanzi", "190 W (3 LLMs)"] },
        { highlight: true, cells: ["Chip 3 · MiniMax-H3 (1344x768x73f)", "63.06 s srv (63.22 s wall)", "64.22 s srv (64.40 s wall)", "+0.14% DiT (+1.9% wall)", "315.9-381.0 TF LoFi · -21.8% vs stock 80.6 s", "50.98°C · 252 W"] }
      ],
      chipCards: [
        {
          title: "Chip 0: Muse-Glimmer-1.5-30B (92% Sust BW + 0-Regression PLD)",
          spec: "18.48 GiB · 1M ctx + ViT-G/14 · 70.5 Math · 97.4 Code · 145.4 c=8",
          body: "Profiled stock default, batch (6,7,6,6), batch-fast (7,7,7,7 at 96.3% BW), and two custom builds. Unconditional 3-gram PLD hurt DFlash-2 by 3-8% and was rejected; guard-fallback 4-gram PLD + Zen 5 AVX-512 kept 4/4 bit-exact parity and boosted guarded long-ctx +6%."
        },
        {
          title: "Chip 1: Qwen4-35B-A3B (97.3% Peak LMHead + Zero-Cost LoRA)",
          spec: "19.29 GiB · 960K ctx · 498 GB/s LMHead · 280.7 Code DF2 · 0 Hanzi",
          body: "Fixed three 1-chip firmware races (GDN stride, L1 conflict, QSA BFP8 exponent RMW) and fused Multilingual-Fix LoRA v3.2 directly into target and DFlash-2 lm_head weights, eliminating Korean Hanzi artifacts with 149/149 byte-identical DF2 parity."
        },
        {
          title: "Chip 2: MiniCPM5-15B (From-Scratch 51.7 KB Zero-PCIe P150 FW)",
          spec: "8.24 GiB · 2x256K KV · 147.4 B=1 / 900.2 B=16 · 4/4 BF16 Oracle",
          body: "Rebuilt from scratch for single-die P150 with 4-slot 2-deep prefetch, bit-exact LoFi strictly on 3-bit-mantissa BFP4, fused 5-core GQA + 2D-mcast Q_A, and transposed MoE_DN (8x less NoC traffic). Verified 4/4 pure BF16 oracle (cos 0.9945-0.9985, 20/20 greedy)."
        },
        {
          title: "Chip 3: MiniMax-H3 p150-opt (381 TF LoFi + UMD Isolation)",
          spec: "1x1 Docker --device /dev/tenstorrent/3 · 63.06 s (-21.8% vs 80.6 s)",
          body: "Built a 22-entry 11x10 real-silicon matmul table (315.9-381.0 TF LoFi DiT, safe fp32_dest_acc_en VAE subblocks) with precomputed AdaLN and per-chip Docker isolation so tt-metal UMD locks never interfere with Chips 0-2."
        }
      ],
      scalingIntro: "Chip 2's custom 1-chip Zero-PCIe firmware (bh_hw_4.8bpw, 8.24 GiB weights, 2x256K on-chip KV) scales cleanly across both batch size (B=1 to B=16) and context length (16 to 262,144 tokens) with zero stack canary violations (0/120).",
      scalingHeaders: ["MiniCPM5-15B Regime (Chip 2 P150)", "Latency / Step", "Per-User Speed", "Aggregate Throughput", "Notes & Hardware Gate"],
      scalingRows: [
        ["Iter 0 Baseline (anchor_BFP8, B=1)", "32.39 ms", "30.9 tok/s", "30.9 tok/s", "Initial functional bring-up"],
        ["Iter 8B Final (bh_hw_4.8bpw, B=1)", "6.782 ms", "147.4 tok/s", "147.4 tok/s", "4.77x speedup · LMHead 94% / QGKV 93% / MoE_GU 90%"],
        ["Iter 8B Final (bh_hw_4.8bpw, B=4)", "9.323 ms", "107.3 tok/s/u", "429.0 tok/s", "8-leader parallel RMSNorm + direct K-major pack"],
        ["Iter 8B Final (bh_hw_4.8bpw, B=8)", "11.961 ms", "83.6 tok/s/u", "668.9 tok/s", "0/120 stack canaries · 100% deterministic"],
        ["Iter 8B Final (bh_hw_4.8bpw, B=16)", "17.773 ms", "56.3 tok/s/u", "900.2 tok/s", "29.1x over Iter 0 (anchor_BFP8 B=16: 781.7 tok/s)"],
        ["Long-Ctx B=1 Scaling (16 -> 256K)", "6.75 -> 87.7 ms", "148.2 -> 11.4 tok/s", "1K 135.7 · 4K 114.9 · 32K 56.5", "128K 20.9 t/s · 256K 11.4 t/s · 2x256K resident"]
      ],
      deployIntro: "QuietBox 2 switches cleanly between 4-chip flagship-220b mode (Hy4.1-flash 220B V4) and 4x 1-chip studio-4x1 mode with zero weight repacking, using disjoint CPU pinning and per-chip device scoping.",
      deployCodeTitle: "Toggle Between Flagship 220B V4 and 4x 1-Chip P150 Studio",
      deployCode: "# Switch to 4x 1-Chip P150 Studio (Muse :8011, Qwen4 :8012, MiniCPM5 :8013, MiniMax-H3 :8014)\nqb2-mode switch studio-4x1\n\n# Switch back to 4-Chip Flagship 220B V4 (Hy4.1-flash V4 :8010 + 0-VRAM Vision :8019)\nqb2-mode switch flagship-220b\n\n# Check live health across all active endpoints\nqb2-mode health",
      copyLabel: "Copy Commands",
      copiedLabel: "Copied",
      sourcesTitle: "Related Reports & Verified Receipts",
      sources: [
        { label: "GitHub Studio Receipts (7 JSON files): models/qb2-studio-4x1/receipts/", url: "https://github.com/controlguy-ys/tt-notes/tree/main/models/qb2-studio-4x1/receipts" },
        { label: "Hy4.1-flash 220B V4 Flagship Report (flagship-220b mode)", url: "./hy4.html?lang=en" },
        { label: "MiniCPM5-15B Standalone GSQ-RCO Validation Report", url: "./minicpm5-gsq-rco.html?lang=en" },
        { label: "Qwen4-35B-A3B Blackhole GSQ-RCO Study", url: "./qwen4-gsq-rco.html?lang=en" },
        { label: "QuietBox 2 Technical Observatory Hub", url: "./index.html?lang=en" }
      ],
      footerLead: "Tenstorrent QuietBox 2 · 4x 1-Chip P150-Equivalent Studio (studio-4x1)"
    },

    ko: {
      pageTitle: "QB2 4x 1칩 P150 스튜디오: 3종 LLM + 영상·오디오 92-97% 루프라인 동시 서빙",
      h1: "QB2 4x 1칩 P150 동급 스튜디오",
      subtitle: "QuietBox 2를 4개의 독립 P150 동급 가속기(Zero-PCIe LLM 3종 + 영상·오디오 DiT 1종)로 분할해 칩당 대역폭 92-97%를 달성하고 4칩 동시 간섭을 0.25% 미만으로 억제했습니다.",
      meta: [
        "토폴로지: 4x 1칩 P150 동급 (칩당 120 Tensix · 31.875 GiB · 피크 512 / 지속 430 GB/s · ETH 0)",
        "64초 동시 풀로드: 합산 LLM 274.88 tok/s + 1344x768x73f MP4·오디오 (overlap=1.000)",
        "격리 성능: LLM 간섭 0.13-0.24% · DiT +0.14% · 칩당 2C/4T CPU 코어 분리 고정",
        "내구성: 최고 50.98°C (상한 85°C) · 4칩 합산 442 W · 품질 12/12 · 한자 0"
      ],
      headerLinks: {
        hub: "QuietBox 2 대시보드",
        hy4: "Hy4.1-flash 220B V4 →",
        receipts: "실측 리시트 (GitHub) ↗"
      },
      toc: {
        overview: "개요 및 핵심 지표",
        explorer: "4칩 스튜디오 탐색기",
        equivalence: "P300c 1/2 = P150 실리콘",
        roofline: "64초 동시 풀로드 · 루프라인",
        chips: "칩별 커널 돌파구",
        scaling: "MiniCPM5 배치·장문 스케일링",
        deploy: "듀얼 모드 전환 및 출처"
      },
      tocMeta: {
        title: "스튜디오 실측 요약",
        items: [
          "칩 0: Muse-1.5-30B (1M+비전 · 92.0% BW)",
          "칩 1: Qwen4-35B-A3B (960K · LMHead 97.3%)",
          "칩 2: MiniCPM5-15B (2x256K · B16 900.2)",
          "칩 3: MiniMax-H3 (73f 63.1초 · -21.8%)"
        ]
      },
      kpis: [
        {
          label: "64초 4칩 동시 풀로드",
          value: "274.9 t/s + 73f",
          tone: "good",
          sub: "3종 LLM 합산 + 1344x768x73f MP4·오디오 (overlap=1.000)"
        },
        {
          label: "칩당 루프라인 도달률",
          value: "92-97% BW",
          tone: "accent",
          sub: "Qwen4 498 GB/s(97.3%) · CPM5 94% · Muse 92% · DiT 381 TF"
        },
        {
          label: "4칩 동시 간섭률",
          value: "0.13-0.24%",
          tone: "good",
          sub: "LLM 편차 및 DiT +0.14% (<5% 게이트 대비 20배 이상 여유)"
        },
        {
          label: "온도 · 전력 · 품질",
          value: "50.98°C / 442 W",
          tone: "good",
          sub: "품질 12/12 통과 · 한국어 한자 0 · CPM5 오라클 4/4"
        }
      ],
      overviewBody: [
        "QuietBox 2에 탑재된 듀얼 ASIC Blackhole P300c 카드의 절반은 단독 Blackhole P150 카드와 완전히 동일한 실리콘 다이입니다(활성 Tensix 120코어, 온칩 L1 SRAM 180 MB, 가용 GDDR6 31.875 GiB, 1.35 GHz에서 피크 512 GB/s / 지속 430 GB/s). studio-4x1 모드는 4개의 독립 /dev/tenstorrent/{0,1,2,3} 장치와 칩당 2C/4T 분리 고정 CPU 슬라이스로 이더넷 링 의존성 없이 4개 모델을 스왑 지연 0초로 동시 상주시킵니다.",
        "단순 래퍼에 머무르지 않고 4개 칩 모두 단일 다이 물리 한계까지 끌어올렸습니다. 칩 0은 Muse-Glimmer-1.5-30B(1M + 온디바이스 ViT-G/14, 지속 BW 92.0%, 수학 70.5 / 코드 97.4 / c=8 145.4 t/s), 칩 1은 Qwen4-35B-A3B(960K, LMHead 498 GB/s = 피크 97.3%, 코드 DF2 280.7 t/s, 한자 0 무비용 LoRA 융합), 칩 2는 완전 신규 51.7 KB Zero-PCIe 펌웨어 기반 MiniCPM5-15B-A2.5B(B=1 30.9에서 147.4 t/s, B=16 900.2 t/s, BF16 오라클 4/4), 칩 3은 MiniMax-H3 p150-opt(LoFi DiT 315.9-381.0 TF, 1344x768x73f 63.06초로 기본 80.6초 대비 -21.8%)를 동시 구동합니다."
      ],
      sections: {
        explorer: "인터랙티브 4칩 P150 스튜디오 탐색기",
        equivalence: "정확한 하드웨어 동등성: P300c 1/2 대 단독 P150",
        roofline: "64초 4칩 동시 풀로드 및 루프라인 검증",
        chips: "칩별 베어메탈 · 커널 핵심 돌파구",
        scaling: "칩 2 MiniCPM5-15B 독자 1칩 펌웨어 스케일링",
        deploy: "듀얼 모드 전환 및 1차 실측 출처"
      },
      explorerUi: {
        selectLabel: "칩별 배치 및 실시간 루프라인 텔레메트리 선택",
        telemetryLabels: ["최고 / 버스트 속도", "하드웨어 포화도", "GDDR6 / 컨텍스트", "64초 4칩 간섭", "품질 · 온도"],
        specHeaders: ["장치 및 포트", "고정 CPU 코어", "런타임 및 양자화", "검증된 핵심 기록"]
      },
      chips: [
        {
          id: "c0",
          short: "칩 0 · Muse 30B",
          badge: "92% BW · 1M+비전",
          title: "칩 0: Muse-Glimmer-1.5-30B-p150 (멀티모달 플래그십 채팅)",
          m1: "수학 70.5 / 코드 97.4",
          m2: "지속 92.0% (395.5 GB/s)",
          m3: "18.48 GiB · 1M + 비전",
          m4: "-0.16% (31.51 -> 31.46)",
          m5: "품질 4/4 · 38.7°C · 69 W",
          device: "/dev/tenstorrent/0 · :8011",
          cores: "CPU 0-1, 8-9 (2C/4T)",
          runtime: "tt-lab batch (6,7,6,6) + AVX-512 + 가드 4-gram PLD + DFlash-2",
          highlights: "단일 B=1 22.22 t/s(지속 430 GB/s의 92.0%), c=8 동시 순수 145.4 t/s(E2E 102.3), 프리필 1,141 ptok/s, 온디바이스 50층 ViT-G/14, KL=1.49e-7, Top-1 328/328, 한자 0.",
          desc: "단일 P150 다이 위에 1M 컨텍스트(1.22M 페이징 KV)와 온디바이스 50층 ViT-G/14 비전을 함께 상주시킵니다. DFlash-2가 멈출 때만 작동하는 가드-폴백 4-gram PLD로 4/4 비트 일치를 유지하며 장문 턴을 +6% 가속했습니다."
        },
        {
          id: "c1",
          short: "칩 1 · Qwen4 35B",
          badge: "피크 LMHead 97.3%",
          title: "칩 1: Qwen4-35B-A3B (960K 코딩 · 추론 MoE)",
          m1: "코드 280.7 / 수학 261.9",
          m2: "498 GB/s (피크 97.3%)",
          m3: "19.29 GiB · 960K 컨텍스트",
          m4: "-0.13% (98.60 -> 98.47)",
          m5: "품질 4/4 · 43.0°C · 62 W",
          device: "/dev/tenstorrent/1 · :8012",
          cores: "CPU 2-3, 10-11 (2C/4T)",
          runtime: "bh-qwen4-p150 (bh_hw_4.8bpw) + 무비용 --lm-head-lora v3.2 + DFlash-2",
          highlights: "LMHead 498 GB/s(피크 512 GB/s의 97.3%), R=1 97.79 t/s, 983,040 토큰 컨텍스트(4,017/4,080 MiB/ch), DF2 149/149 바이트 일치, LoRA 융합으로 한국어 한자 0.",
          desc: "4단계 실리콘 최적화로 GDN 스트라이드, L1 충돌, Phase C QSA BFP8 지수 RMW 경합(578.9 ptok/s 비트 일치)을 해결하고 Multilingual-Fix LoRA v3.2를 타깃·드래프터 lm_head에 무비용 융합했습니다."
        },
        {
          id: "c2",
          short: "칩 2 · MiniCPM5 15B",
          badge: "B1 147 / B16 900",
          title: "칩 2: MiniCPM5-15B-A2.5B (완전 신규 1칩 Zero-PCIe 펌웨어)",
          m1: "B=1 147.4 / B=16 900.2",
          m2: "LMHead 94% / QGKV 93%",
          m3: "8.24 GiB · 2x256K KV",
          m4: "-0.24% (145.30 -> 144.95)",
          m5: "오라클 4/4 · 38.3°C · 59 W",
          device: "/dev/tenstorrent/2 · :8013",
          cores: "CPU 4-5, 12-13 (2C/4T)",
          runtime: "bh-minicpm5-p150 독자 51.7 KB Zero-PCIe 펌웨어 (bh_hw_4.8bpw, ETH 0)",
          highlights: "Iter 0 대비 4.77배(30.9 -> B=1 147.4 t/s, B=4 429.0, B=8 668.9, B=16 합산 900.2 t/s), MoE_GU 90% / MoE_DN 84% 지속 BW, 순수 BF16 오라클 4/4(코사인 0.9945-0.9985, 20/20 그리디), 스택 카나리 0/120.",
          desc: "단일 P150 실리콘 전용으로 바닥부터 설계한 펌웨어입니다. 4슬롯 2-deep 프리페치, 3비트 가수 BFP4 전용 무손실 LoFi, 8-리더 병렬 RMSNorm, 융합 5코어 GQA + 2D-mcast Q_A, 전치 MoE_DN(NoC 트래픽 8분의 1)을 구현했습니다."
        },
        {
          id: "c3",
          short: "칩 3 · MiniMax-H3",
          badge: "381 TF · 73f 63.1초",
          title: "칩 3: MiniMax-H3 p150-opt (1344x768 영상 + 32 kHz 오디오 DiT)",
          m1: "63.06초 (73f) / 3.12초 (17f)",
          m2: "315.9-381.0 TF LoFi DiT",
          m3: "1x1 Docker · 상주 실행",
          m4: "DiT +0.14% (총 64.22초)",
          m5: "854 KB MP4 · 51.0°C · 252 W",
          device: "/dev/tenstorrent/3 · :8014",
          cores: "CPU 6-7, 14-15 (2C/4T)",
          runtime: "MiniMax-H3 p150-opt (22종 11x10 LoFi/HiFi2 matmul 테이블, 사전계산 AdaLN)",
          highlights: "1344x768x73f NFE=4 t2va에서 기본 80.6초 대비 -21.8% 단축(디노이즈 44.64초 = 11.16초/스텝, VAE 15.13초). Docker --device /dev/tenstorrent/3 격리로 UMD 잠금이 칩 0-2에 영향을 주지 않음.",
          desc: "22종 11x10 실리콘 튜닝 행렬곱 테이블(315.9-381.0 TF LoFi DiT 및 안전한 fp32_dest_acc_en VAE 서브블록), 영구 가중치 캐시, 사전계산 AdaLN으로 1개 P150 다이에서 HD 영상과 오디오를 동시 생성합니다."
        },
        {
          id: "all",
          short: "4칩 전체 · 64초 동시",
          badge: "overlap=1.000",
          title: "4칩 동시 풀로드: 64초 연속 격리 검증 리시트",
          m1: "274.88 t/s + 73f MP4",
          m2: "overlap = 1.000 (64.4초)",
          m3: "4x 31.875 GiB (127.5G)",
          m4: "LLM 0.13-0.24% / DiT +0.14%",
          m5: "50.98°C · 442 W · 품질 12/12",
          device: "/dev/tenstorrent/{0,1,2,3} · :8011-:8014",
          cores: "8C/16T 완전 분리 고정 (칩당 2C/4T)",
          runtime: "베어메탈 Zero-PCIe LLM 3종 + 컨테이너 격리 tt-metal DiT 1종",
          highlights: "1344x768x73f 영상·오디오 1편을 생성하는 동시에 3종 LLM에서 12,480토큰을 동시 생성: 오류 0건, 품질 12/12 통과, 한국어 한자 0, 85°C 상한 대비 34°C 여유.",
          desc: "칩 단위 Docker 장치 격리(--device /dev/tenstorrent/3)로 tt-metal UMD 전역 잠금을 완벽히 차단하고, 2C/4T CPU 친화도 고정으로 OpenMP 스레드 경합을 제거했습니다."
        }
      ],
      equivIntro: "QuietBox 2의 단일 다이 실측 결과는 단독 Blackhole P150 카드와 정확히 대응되며, 시스템 수준의 차이 3가지를 아래에 투명하게 정리했습니다.",
      equivHeaders: ["하드웨어 항목", "Blackhole P300c 1/2 (QB2 스튜디오)", "단독 Blackhole P150 카드", "스튜디오 벤치마크 영향"],
      equivRows: [
        { highlight: true, cells: ["활성 실리콘 다이", "120 Tensix · 600 RV32IM · 180 MB L1 · 1.35 GHz", "120 Tensix · 600 RV32IM · 180 MB L1 · 1.35 GHz", "온다이 연산 및 SRAM 100% 동일"] },
        { highlight: true, cells: ["GDDR6 메모리", "가용 31.875 GiB · 피크 512 / 지속 ~430 GB/s", "가용 31.875 GiB · 피크 512 / 지속 ~430 GB/s", "디코드 루프라인 100% 동일"] },
        { highlight: false, cells: ["차이 1: 호스트 PCIe", "PCIe Gen4 x4 (칩당 ~6.0 GB/s)", "PCIe Gen5 x16 (~50 GB/s)", "Zero-PCIe 디코드로 PCIe 격차 상쇄; P150은 초기 로딩 유리"] },
        { highlight: false, cells: ["차이 2: 냉각 방식", "일체형 수랭 (4칩 442 W에서 38.3-51.0°C)", "공랭 블로워 (단일 카드 케이스 공기 흐름)", "QB2는 34°C 이상 여유로 1.35 GHz 유지"] },
        { highlight: false, cells: ["차이 3: 400G 이더넷", "온보드 PCB + Samtec ARP6 링", "외장 QSFP-DD 케이지", "1칩 모드에서는 미사용 (ETH 의존 0)"] }
      ],
      rooflineIntro: "64.4초 4칩 동시 풀로드 버스트에서 칩 0·1·2가 영문·코드·한국어 요청을 연속 처리하는 동시에 칩 3이 1344x768x73f 영상·오디오 1편을 처음부터 끝까지 완주했습니다(overlap = 1.000).",
      rooflineSvgCap: "단독 대 64초 4칩 동시 처리량(상단), 칩당 단일 다이 P150 루프라인 포화도(하단 좌), 칩 2 MiniCPM5-15B 독자 1칩 펌웨어 배치 스케일링(하단 우).",
      burstHeaders: ["칩 / 모델", "단독 기준선", "64초 4칩 동시", "간섭 편차", "1칩 최고 성능", "최고 온도 · 전력"],
      burstRows: [
        { highlight: false, cells: ["칩 0 · Muse-1.5-30B (1M + 비전)", "31.51 tok/s", "31.46 tok/s", "-0.16% (통과)", "지속 BW 92.0% · 수학 70.5 · 코드 97.4 · c=8 145.4", "38.74°C · 69 W"] },
        { highlight: false, cells: ["칩 1 · Qwen4-35B-A3B (960K)", "98.60 tok/s", "98.47 tok/s", "-0.13% (통과)", "LMHead 498 GB/s (피크 97.3%) · 코드 DF2 280.7", "43.03°C · 62 W"] },
        { highlight: false, cells: ["칩 2 · MiniCPM5-15B (2x256K)", "145.30 tok/s", "144.95 tok/s", "-0.24% (통과)", "B=1 147.4 · B=16 900.2 · LMHead 94% / QGKV 93%", "38.29°C · 59 W"] },
        { highlight: true, cells: ["3-LLM 동시 합산", "단독 합 275.41 tok/s", "실측 274.88 tok/s", "-0.19% (통과)", "총 12,480 토큰 생성 · 품질 12/12 · 한자 0", "190 W (3 LLM)"] },
        { highlight: true, cells: ["칩 3 · MiniMax-H3 (1344x768x73f)", "서버 63.06초 (월 63.22초)", "서버 64.22초 (월 64.40초)", "DiT +0.14% (월 +1.9%)", "315.9-381.0 TF LoFi · 기본 80.6초 대비 -21.8%", "50.98°C · 252 W"] }
      ],
      chipCards: [
        {
          title: "칩 0: Muse-Glimmer-1.5-30B (지속 BW 92% + 무손실 가드 PLD)",
          spec: "18.48 GiB · 1M + ViT-G/14 · 수학 70.5 · 코드 97.4 · c=8 145.4",
          body: "default, batch(6,7,6,6), batch-fast(96.3% BW)와 커스텀 빌드 2종을 실측 비교했습니다. 무조건 3-gram PLD는 DFlash-2를 3-8% 저하시켜 기각했고, 가드-폴백 4-gram PLD + Zen 5 AVX-512로 4/4 비트 일치와 장문 +6%를 확보했습니다."
        },
        {
          title: "칩 1: Qwen4-35B-A3B (피크 LMHead 97.3% + 무비용 LoRA 융합)",
          spec: "19.29 GiB · 960K · LMHead 498 GB/s · 코드 DF2 280.7 · 한자 0",
          body: "1칩 펌웨어 경합 버그 3건(GDN 스트라이드, L1 충돌, QSA BFP8 지수 RMW)을 해결하고 Multilingual-Fix LoRA v3.2를 타깃·드래프터 lm_head에 무비용 융합해 한국어 한자 누출 0과 149/149 DF2 일치를 달성했습니다."
        },
        {
          title: "칩 2: MiniCPM5-15B (완전 신규 51.7 KB Zero-PCIe P150 펌웨어)",
          spec: "8.24 GiB · 2x256K KV · B=1 147.4 / B=16 900.2 · BF16 오라클 4/4",
          body: "단일 P150 전용으로 4슬롯 2-deep 프리페치, 3비트 가수 BFP4 전용 무손실 LoFi, 융합 5코어 GQA + 2D-mcast Q_A, 전치 MoE_DN(NoC 8분의 1)을 구현해 순수 BF16 오라클 4/4(코사인 0.9945-0.9985, 20/20 그리디)를 통과했습니다."
        },
        {
          title: "칩 3: MiniMax-H3 p150-opt (381 TF LoFi + UMD 완전 격리)",
          spec: "1x1 Docker --device /dev/tenstorrent/3 · 63.06초 (기본 80.6초 대비 -21.8%)",
          body: "실리콘 튜닝 22종 11x10 행렬곱 테이블(315.9-381.0 TF LoFi DiT, fp32_dest_acc_en 안전 VAE 서브블록)과 사전계산 AdaLN, 칩 단위 Docker 격리로 칩 0-2와의 UMD 간섭을 원천 차단했습니다."
        }
      ],
      scalingIntro: "칩 2의 독자 1칩 Zero-PCIe 펌웨어(bh_hw_4.8bpw, 가중치 8.24 GiB, 2x256K 온칩 KV)는 스택 카나리 오류 0/120으로 배치 크기(B=1..16)와 장문 컨텍스트(16..262,144 토큰) 전 구간에서 선형적으로 확장됩니다.",
      scalingHeaders: ["MiniCPM5-15B 구간 (칩 2 P150)", "스텝 지연", "사용자당 속도", "합산 처리량", "세부 내역 및 안전 게이트"],
      scalingRows: [
        ["Iter 0 기준선 (anchor_BFP8, B=1)", "32.39 ms", "30.9 tok/s", "30.9 tok/s", "초기 기능 브링업 기준"],
        ["Iter 8B 최종 (bh_hw_4.8bpw, B=1)", "6.782 ms", "147.4 tok/s", "147.4 tok/s", "4.77배 향상 · LMHead 94% / QGKV 93% / MoE_GU 90%"],
        ["Iter 8B 최종 (bh_hw_4.8bpw, B=4)", "9.323 ms", "107.3 tok/s/u", "429.0 tok/s", "8-리더 병렬 RMSNorm + 직접 K-major 패킹"],
        ["Iter 8B 최종 (bh_hw_4.8bpw, B=8)", "11.961 ms", "83.6 tok/s/u", "668.9 tok/s", "스택 카나리 0/120 · 100% 결정론적"],
        ["Iter 8B 최종 (bh_hw_4.8bpw, B=16)", "17.773 ms", "56.3 tok/s/u", "900.2 tok/s", "Iter 0 대비 29.1배 (anchor_BFP8 B=16: 781.7 tok/s)"],
        ["장문 B=1 스케일링 (16 -> 256K)", "6.75 -> 87.7 ms", "148.2 -> 11.4 tok/s", "1K 135.7 · 4K 114.9 · 32K 56.5", "128K 20.9 t/s · 256K 11.4 t/s · 2x256K 온칩 상주"]
      ],
      deployIntro: "QuietBox 2는 가중치 재패킹 없이 4칩 플래그십 모드(Hy4.1-flash 220B V4)와 4x 1칩 스튜디오 모드(studio-4x1) 사이를 단일 명령으로 전환합니다.",
      deployCodeTitle: "플래그십 220B V4 및 4x 1칩 P150 스튜디오 전환 명령",
      deployCode: "# 4x 1칩 P150 스튜디오 전환 (Muse :8011, Qwen4 :8012, MiniCPM5 :8013, MiniMax-H3 :8014)\nqb2-mode switch studio-4x1\n\n# 4칩 플래그십 220B V4 전환 (Hy4.1-flash V4 :8010 + 0-VRAM 비전 :8019)\nqb2-mode switch flagship-220b\n\n# 활성 엔드포인트 헬스 체크\nqb2-mode health",
      copyLabel: "명령 복사",
      copiedLabel: "복사됨",
      sourcesTitle: "연관 리포트 및 실측 산출물",
      sources: [
        { label: "GitHub 스튜디오 리시트 (JSON 7종): models/qb2-studio-4x1/receipts/", url: "https://github.com/controlguy-ys/tt-notes/tree/main/models/qb2-studio-4x1/receipts" },
        { label: "Hy4.1-flash 220B V4 플래그십 리포트 (flagship-220b 모드)", url: "./hy4.html?lang=ko" },
        { label: "MiniCPM5-15B 단독 GSQ-RCO 검증 리포트", url: "./minicpm5-gsq-rco.html?lang=ko" },
        { label: "Qwen4-35B-A3B Blackhole GSQ-RCO 연구", url: "./qwen4-gsq-rco.html?lang=ko" },
        { label: "QuietBox 2 통합 기술 대시보드", url: "./index.html?lang=ko" }
      ],
      footerLead: "Tenstorrent QuietBox 2 · 4x 1칩 P150 동급 스튜디오 (studio-4x1)"
    }
  };
})();
