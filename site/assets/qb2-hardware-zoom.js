/* Tenstorrent QuietBox Blackhole (QB2) 4-Level Zoom Interactive Canvas Engine
 * Pure Vanilla JS HiDPI 60fps <canvas> simulator (zero external dependencies):
 *   Zoom 0: Chassis, Closed-Loop Liquid Thermal, 1600W PSU & DVFS Droop Cutaway
 *   Zoom 1: 4-Die Topology & 4-Model Live Execution Flow (DeepSeek, Muse, Qwen4, MiniMax)
 *   Zoom 2: Single Blackhole TSMC 6nm 17x12 (204-Tile) Dual 2D Torus NoC Floorplan
 *   Zoom 3: Single Tensix Core 5-RISC-V Triple-Buffer Pipeline & BFP/IQ3/TQ1 Bit Layout
 */
(function () {
  "use strict";

  var LW = 960;
  var LH = 600;
  var P = {
    bg: "#0C1117",
    panel: "#121923",
    card: "#172130",
    line: "#263448",
    lineHi: "#3D5575",
    ink: "#F1F5F9",
    muted: "#9FB2C9",
    dim: "#6F839D",
    cobalt: "#639BFF",
    cyan: "#38BDF8",
    emerald: "#10B981",
    amber: "#F59E0B",
    vermilion: "#E05D34",
    indigo: "#818CF8",
    tileOff: "#1B2534"
  };

  var FONT_MONO = '"JetBrains Mono", ui-monospace, monospace';
  var FONT_SANS = '"Space Grotesk", "Pretendard Variable", sans-serif';

  var DVFS_PROFILES = [
    { mhz: 1100, temp: 45.0, watts: 1120, ttft: "102.6 s", status: "OK", droop: false },
    { mhz: 1200, temp: 44.2, watts: 1220, ttft: "95.4 s", status: "OK", droop: false },
    { mhz: 1300, temp: 49.8, watts: 1360, ttft: "63.1 s", status: "DEPLOYED", droop: false },
    { mhz: 1325, temp: 47.9, watts: 1410, ttft: "58.35 s", status: "PEAK OK", droop: false },
    { mhz: 1350, temp: 53.0, watts: 1520, ttft: "TIMEOUT", status: "VRM DROOP", droop: true }
  ];

  var FORMAT_PROFILES = [
    { id: "BF16", bpw: 16.0, path: "HW", expBits: 8, mantBits: 8, shared: 1, bwEff: "2.05 TB/s", cos: "0.999998", note: "16-bit native baseline (orig_bf16, Qwen4 BF16-F3)." },
    { id: "BFP8_b", bpw: 8.5, path: "HW", expBits: 8, mantBits: 8, shared: 16, bwEff: "3.85 TB/s", cos: "0.99997", note: "0-cycle HW Unpacker (fmt=6). Top-159 RCO, K/V, BFP8_K, ETH AR (-47%)." },
    { id: "BFP4_b", bpw: 4.5, path: "HW", expBits: 8, mantBits: 4, shared: 16, bwEff: "7.28 TB/s", cos: "0.9947", note: "0-cycle HW Unpacker (fmt=7). Muse orig_bfp4 (4.20 GB/die, 1,078.4 tok/s)." },
    { id: "BFP2_b", bpw: 2.5, path: "HW", expBits: 8, mantBits: 2, shared: 16, bwEff: "9.87 TB/s", cos: "0.991+", note: "0-cycle HW Unpacker (fmt=15). 2,828 HOT DeepSeek 748.5B MoE experts." },
    { id: "BH-IQ3", bpw: 3.5, path: "SFPU", expBits: 16, mantBits: 3, shared: 32, bwEff: "9.36 TB/s", cos: "0.996+", note: "3-bit 8-level Lloyd-Max codebook unpacked by 32-lane SFPLUTFP32 (~0.15 ms/L)." },
    { id: "TQ1_75", bpw: 1.75, path: "LUT", expBits: 16, mantBits: 1.75, shared: 64, bwEff: "14.1 TB/s", cos: "0.994+", note: "5-core 1-cycle TCM-LUT (2,932 B). Packs 12,916 COLD DeepSeek experts into GDDR6." }
  ];

  var MODEL_SCENARIOS = {
    deepseek: {
      name: "DeepSeek-V4.1-Flash (748.5B)",
      modes: [
        { id: "cpu", label: "CPU 3.49", activeDies: 0, pcieRate: 0.05, ethRate: 0, onChip: false, util: 0.0, gddrPct: 0.0, warn: true,
          kpis: [["Decode", "3.49 tok/s", "warn"], ["Active Tensix", "0 / 480", "warn"], ["GDDR6 Experts", "0 / 15,744", "warn"], ["1M Context", "O(T²) Wall", "warn"], ["Bottleneck", "45.3 GB/s DDR5", "warn"]] },
        { id: "pp4", label: "PP=4 14.85", activeDies: 1, pcieRate: 0.5, ethRate: 0, onChip: false, util: 0.25, gddrPct: 0.999, warn: true,
          kpis: [["Decode", "14.85 / 18.0", "warn"], ["Active Tensix", "120 / 480 (25%)", "warn"], ["GDDR6 Experts", "15,744 (100%)", "ok"], ["1K TTFT", "143.09 s", "warn"], ["Bottleneck", "75% PP=4 Bubble", "warn"]] },
        { id: "m12", label: "M12 v4.2 1M", activeDies: 4, pcieRate: 0.22, ethRate: 0.08, onChip: true, util: 0.982, gddrPct: 0.999, warn: false,
          kpis: [["Decode", "116.2 / 150.9", "cobalt"], ["Active Tensix", "480 / 480 (98.2%)", "ok"], ["GDDR6 Experts", "127.40 / 127.50G", "cyan"], ["1M Cold / Warm", "18m42s / 129 ms", "ok"], ["On-Chip Chain", "13.56 ms/L (3.05×)", "cobalt"]] }
      ]
    },
    muse: {
      name: "Muse-Glimmer-1.5-30B",
      modes: [
        { id: "v2", label: "Turbo V2 PCIe", activeDies: 4, pcieRate: 1.0, ethRate: 0.15, onChip: false, util: 0.35, gddrPct: 0.14, warn: true,
          kpis: [["B=2 Decode", "222.6 tok/s", "warn"], ["T_step", "52.94 ms", "warn"], ["PCIe / Step", "~130 MB/die (78%)", "warn"], ["KMMLU CoT", "73.11%", "cyan"], ["Bottleneck", "Gen4 ×4 Bounce", "warn"]] },
        { id: "rco", label: "Zero-PCIe rco_hq", activeDies: 4, pcieRate: 0.06, ethRate: 0.95, onChip: true, util: 0.92, gddrPct: 0.17, warn: false,
          kpis: [["B=2 PLD Peak", "809.5 tok/s", "cobalt"], ["KMMLU CoT", "77.78% (350/450)", "ok"], ["PCIe / Step", "0.45 MB/die (-289×)", "cyan"], ["Mem / Die", "5.51 GB (RCO)", "ok"], ["8-Link ETH AR", "<= 27 µs (BFP8)", "cobalt"]] },
        { id: "bfp4", label: "Zero-PCIe bfp4", activeDies: 4, pcieRate: 0.05, ethRate: 1.0, onChip: true, util: 0.96, gddrPct: 0.13, warn: false,
          kpis: [["Bare-Metal Peak", "1,078.4 tok/s", "cobalt"], ["B2-KO-3", "888.9 tok/s", "ok"], ["Mem / Die", "4.20 GB (BFP4)", "cyan"], ["KMMLU CoT", "73.11%", "cyan"], ["Lossless Gate", "64/64 PASS", "ok"]] }
      ]
    },
    qwen4: {
      name: "Qwen4-35B-A3B (tt-lab 1M)",
      modes: [
        { id: "base", label: "480T Stall 166s", activeDies: 4, pcieRate: 0.3, ethRate: 0.55, onChip: true, util: 0.48, gddrPct: 0.78, warn: true,
          kpis: [["1M Cold TTFT", "166.45 s", "warn"], ["sync_bar Stall", "43.85 s (Jensen)", "warn"], ["Chunk Balance", "4,096 (28.9% skew)", "warn"], ["Decode", "439.8 tok/s", "cyan"], ["Bottleneck", "quickselect Tail", "warn"]] },
        { id: "fast", label: "Min-Heap 58.35s", activeDies: 4, pcieRate: 0.18, ethRate: 0.88, onChip: true, util: 0.96, gddrPct: 0.78, warn: false,
          kpis: [["1M Cold TTFT", "58.35 s (17.9k/s)", "cobalt"], ["sync_bar Stall", "2.57 s (-17.1×)", "ok"], ["Chunk Balance", "7,680 (100% 120c)", "cyan"], ["Decode", "448.2 / 668.8 t/s", "cobalt"], ["GSM8K / Temp", "99% · 47.9°C", "ok"]] },
        { id: "warm", label: "RAM Cache 1.83s", activeDies: 4, pcieRate: 0.85, ethRate: 0.2, onChip: true, util: 0.72, gddrPct: 0.78, warn: false,
          kpis: [["1M Warm RAM", "1.83 s (572k t/s)", "ok"], ["NVMe Reboot", "6.35 s", "cyan"], ["Cross-Doc", "Doc A ↔ B PASS", "ok"], ["Decode", "448.2 / 668.8 t/s", "cobalt"], ["1M Needles", "3/3 PASS", "ok"]] }
      ]
    },
    minimax: {
      name: "MiniMax-H3 (Video+Audio DiT)",
      modes: [
        { id: "off", label: "Official 76.9s", activeDies: 4, pcieRate: 0.45, ethRate: 0.6, onChip: false, util: 0.62, gddrPct: 0.90, warn: true,
          kpis: [["Warm t2va", "76.9 s", "warn"], ["Cold t2va", "105.49 s", "warn"], ["Cache Size", "115.0 GB", "warn"], ["PSNR / PCC", "34.0 dB / 0.9955", "cyan"], ["Boot Warm", "160 s", "warn"]] },
        { id: "armi", label: "Arm I 48.89s", activeDies: 4, pcieRate: 0.25, ethRate: 0.85, onChip: true, util: 0.93, gddrPct: 0.60, warn: false,
          kpis: [["Warm t2va", "48.89 s (1.58×)", "cobalt"], ["Cold t2va", "48.98 s (2.15×)", "ok"], ["Cache Size", "75.7 GB (-39.3G)", "cyan"], ["PSNR / PCC", "34.23 dB / 0.9975", "ok"], ["Chained Max", "739f Zero-OOM", "ok"]] }
      ]
    }
  };

  var BLOCK_INFO = {
    thermal: { title: "Closed-Loop Liquid & VRM", tag: "L1 · Thermal", spec: "Dual P300c cold plates, ~38 dBA, 37–44°C idle / 46–51°C sustained load.", math: "P_dyn ∝ C · V² · f  (1,300–1,325 MHz stable; 1,350 MHz uncapped hits droop)", note: "Fail-stop at --max-temp 85; 3× consecutive 1M runs verified at 49.8°C peak." },
    psu: { title: "Cooler Master V Platinum 1600 V2", tag: "L1 · Power", spec: "1,600 W IEC C19 PSU. ~320 W idle, 1,300–1,500 W heavy 4-die sustained (550–600 W/P300c).", math: "120V × 15A = 1,440 W continuous limit → requires 20A (120V) or 220–240V AC.", note: "Sub-volt card VRMs feed four TSMC 6nm ASIC core rails." },
    cpu: { title: "AMD Ryzen 7 9700X (Zen 5)", tag: "L2 · Host CPU", spec: "8C/16T, 5.58 GHz boost, 32 MiB L3, 512-bit AVX-512 (bf16/vnni/vbmi2), single NUMA.", math: "Pinned OpenMP CPUs 0–7 vs Pipe=11, Reducer=12, Workers=13..15 (0 SMT clash).", note: "Drives 27.2× i_wproj, 85–186× 1M tokenizer (4–21 ms), SmartQueue, 0-VRAM ViT." },
    ddr5: { title: "256 GB DDR5-5600 + 4 TB NVMe", tag: "L2 · Host Mem", spec: "249.3 GiB usable RAM (4×64 GB CL46) + 4 TB WD Blue SN5000 PCIe Gen4 ×4.", math: "Theoretical 89.6 GB/s vs measured 8T STREAM 45.3 GB/s; FastSlotBuf NT = 22.1 GB/s.", note: "Holds 103 GiB Engram mmap + 80 GiB 64-slot pool (0.98 GB 1M slot save 69.3 ms)." },
    pcie: { title: "4× Switchless PCIe Gen4 ×4 DMA", tag: "L3 · Interconnect", spec: "4 independent CPU root ports (16.0 GT/s ×4). BAR0 512M / BAR2 1M / BAR4 32G.", math: "~6.0 GB/s/die (~24 GB/s agg). Host BAR4 MMIO reads = 50–150 MB/s (BANNED).", note: "Device-driven noc_write_wide_bulk DMA; Zero-PCIe Muse cuts 130→0.45 MB/die (289×)." },
    eth: { title: "8-Link / 16-Port 400G ETH Ring", tag: "L4 · Collective", spec: "Closed 0–1–2–3–0 ring: on-PCB intra-card traces + internal Samtec ARP6 bridge.", math: "Measured ERISC1 2.8 KB relay: 0.62 µs @ 1 KB, 49 GB/s/link, 787 GB/s agg.", note: "BFP8_b (-47%) compressed AR <= 27 µs/AR in Muse & tt-lab; standby in DeepSeek B=1." },
    tensix: { title: "480 Active Tensix (120 / Die)", tag: "L5 · 17×12 NoC", spec: "TSMC 6nm 17×12 (204 tiles): 120 active of 140 physical Tensix (+9% vs tt-metal 110).", math: "Dynamic reg 0x108 harvesting + Hungarian min-hop mapping; 2,592 TFLOPS LoFi peak.", note: "Paired with 16 SiFive X280 RVV cores & ARC (800 MHz) per die." },
    gddr6: { title: "128 GB GDDR6 Memory Castle", tag: "L5 · 8-Ch DRAM", spec: "8 channels × 4,080 MiB = 31.875 GiB/die (127.50 GiB usable across 4 dies).", math: "2,048 GB/s nominal (~1.72 TB/s sust.), 9.87 TB/s effective BF16 in HW BFP2_b.", note: "Strict 64B alignment & >= 4 KiB burst rule (SYS-1419); DeepSeek 127.40/127.50 GiB." },
    x280: { title: "16× SiFive X280 & ARC Control", tag: "L5 · Die Control", spec: "16 RVV vector control cores + 1 ARC management processor (ARCCLK 800 MHz) per die.", math: "ARC enforces thermal throttle & DVFS via [0x10, 0x20) scratch + CSR 0x7c0.", note: "ARC_SCRATCH_ZERO_CHECK mandatory on every firmware build." },
    l1: { title: "1,464 KB L1 SRAM & 5 Baby RISC-V", tag: "L6 · Tile Core", spec: "BRISC + NCRISC + TRISC0/1/2 (RV32IM, 0 scalar FP) + 180 MiB/die (720 MiB total) L1.", math: "3×64 KiB triple-buffered L1 overlaps NoC0 (k+2) ∥ Unpack/SFPU (k+1) ∥ FPU (k).", note: "FORBIDDEN_FP_INSN=0, stack BRISC < 7,168 B, TRISC < 1,024 B, 0/480 canary errors." },
    fpu: { title: "HW Unpacker + 32×32 FPU + 32L SFPU", tag: "L6 · Math Pipe", spec: "0-cycle HW BFP2/4/8 Unpacker → 32×32 FPU (5.4 TF LoFi) → 32-lane SFPU.", math: "I(M) = 16M / b_eff; M_ridge ≈ 80–96 rows. SFPLUTFP32 unpacks BH-IQ3 in 0.15 ms/L.", note: "SFPU runs strip_max (89.6% skip), exp/recip, SwiGLU, and O_ACC (5.7×)." }
  };

  function rr(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, r);
  }

  function drawPacket(ctx, x1, y1, x2, y2, t, color, count) {
    for (var i = 0; i < count; i++) {
      var u = (t + i / count) % 1;
      var px = x1 + (x2 - x1) * u;
      var py = y1 + (y2 - y1) * u;
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(px, py, 3.2, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  window.createQB2HardwareSim = function (canvas, callbacks) {
    var ctx = canvas.getContext("2d");
    var reducedMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    var state = {
      zoom: 1,
      playing: !reducedMotion,
      speed: 1,
      phase: 0,
      model: "deepseek",
      modeIdx: 2, // M12 v4.2 1M default
      dvfsIdx: 3, // 1325 MHz default
      fmtIdx: 2,  // BFP4_b default
      selectedBlock: "tensix",
      hitRegions: []
    };

    var lastTs = 0;

    function resize() {
      var dpr = Math.min(window.devicePixelRatio || 1, 2);
      if (canvas.width !== LW * dpr || canvas.height !== LH * dpr) {
        canvas.width = LW * dpr;
        canvas.height = LH * dpr;
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    function addHit(id, x, y, w, h) {
      state.hitRegions.push({ id: id, x: x, y: y, w: w, h: h });
    }

    function box(id, x, y, w, h, title, sub, accent, active) {
      var sel = state.selectedBlock === id;
      rr(ctx, x, y, w, h, 8);
      ctx.fillStyle = sel ? "rgba(99, 155, 255, 0.14)" : P.card;
      ctx.fill();
      ctx.lineWidth = sel ? 2 : 1;
      ctx.strokeStyle = sel ? P.cobalt : (active ? accent : P.line);
      ctx.stroke();

      ctx.fillStyle = P.ink;
      ctx.font = "700 12.5px " + FONT_SANS;
      ctx.fillText(title, x + 12, y + 20);
      if (sub) {
        ctx.fillStyle = P.muted;
        ctx.font = "500 10.5px " + FONT_MONO;
        ctx.fillText(sub, x + 12, y + 36);
      }
      addHit(id, x, y, w, h);
    }

    // ---------------- ZOOM 0: CHASSIS, LIQUID COOLING, 1600W PSU & DVFS ----------------
    function drawZoom0(t) {
      var dv = DVFS_PROFILES[state.dvfsIdx];
      var coolColor = dv.droop ? P.vermilion : (dv.temp > 47 ? P.amber : P.cyan);

      // Tower chassis outline
      rr(ctx, 26, 20, 908, 560, 14);
      ctx.fillStyle = P.panel;
      ctx.fill();
      ctx.strokeStyle = P.lineHi;
      ctx.lineWidth = 1.5;
      ctx.stroke();

      ctx.fillStyle = P.dim;
      ctx.font = "600 11px " + FONT_MONO;
      ctx.fillText("TT-QUIETBOX 2 (TW-04003) · 23×45×40 cm · ~20 kg · ~38 dBA CLOSED-LOOP LIQUID", 44, 42);

      // Top Radiator + Liquid Loop
      box("thermal", 46, 56, 560, 96, "Closed-Loop Liquid Radiator + Pump (38 dBA)", "Sustained " + dv.temp.toFixed(1) + "°C · Idle 37–44°C · Fail-stop 85°C", coolColor, true);
      for (var fin = 0; fin < 28; fin++) {
        ctx.fillStyle = "rgba(56, 189, 248, 0.16)";
        ctx.fillRect(62 + fin * 18, 102, 10, 34);
      }
      // Animated coolant loop lines to Board 0 & Board 1
      ctx.strokeStyle = coolColor;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(140, 152); ctx.lineTo(140, 290); ctx.lineTo(290, 290);
      ctx.moveTo(470, 152); ctx.lineTo(470, 290); ctx.lineTo(420, 290);
      ctx.stroke();
      drawPacket(ctx, 140, 154, 140, 290, t * 0.7, coolColor, 4);
      drawPacket(ctx, 470, 290, 470, 154, t * 0.7, dv.droop ? P.vermilion : P.amber, 4);

      // Right Top: Host Motherboard (ASRock B850M-C + Ryzen 7 9700X + 256 GB DDR5 + 4 TB NVMe)
      box("cpu", 630, 56, 284, 144, "Host · ASRock B850M-C", "Ryzen 7 9700X · 8C/16T AVX-512", P.cobalt, true);
      ctx.fillStyle = P.bg;
      rr(ctx, 644, 104, 120, 40, 5); ctx.fill();
      ctx.fillStyle = P.cobalt; ctx.font = "600 10.5px " + FONT_MONO;
      ctx.fillText("Zen 5 5.58GHz", 652, 122); ctx.fillStyle = P.dim; ctx.fillText("32M L3 · 65W", 652, 136);
      rr(ctx, 774, 104, 126, 40, 5); ctx.fill();
      ctx.fillStyle = P.cyan; ctx.fillText("256GB DDR5", 782, 122); ctx.fillStyle = P.dim; ctx.fillText("45.3 GB/s wall", 782, 136);
      ctx.fillStyle = P.muted; ctx.font = "500 10.5px " + FONT_MONO;
      ctx.fillText("4 TB WD SN5000 NVMe · 4× Gen4 ×4", 644, 178);

      // Middle: Dual P300c Liquid Cold Plates + Samtec ARP6 Bridge
      box("tensix", 46, 224, 270, 176, "P300c Board 0 (550–600 W TBP)", "BH0 + BH1 · Mirrored Dual-ASIC", dv.droop ? P.vermilion : P.cobalt, true);
      box("gddr6", 336, 224, 270, 176, "P300c Board 1 (550–600 W TBP)", "BH2 + BH3 · Mirrored Dual-ASIC", dv.droop ? P.vermilion : P.cobalt, true);

      // Draw 4 dies inside cards
      var dieLabels = [["BH0", 64, 276], ["BH1", 192, 276], ["BH2", 354, 276], ["BH3", 482, 276]];
      dieLabels.forEach(function (d, idx) {
        rr(ctx, d[1], d[2], 106, 98, 6);
        ctx.fillStyle = dv.droop && ((Math.floor(t * 8) + idx) % 2 === 0) ? "rgba(224,93,52,0.28)" : "rgba(99,155,255,0.12)";
        ctx.fill();
        ctx.strokeStyle = dv.droop ? P.vermilion : P.cobalt;
        ctx.lineWidth = 1.2;
        ctx.stroke();
        ctx.fillStyle = P.ink; ctx.font = "700 12px " + FONT_MONO;
        ctx.fillText(d[0], d[1] + 10, d[2] + 22);
        ctx.fillStyle = P.cyan; ctx.font = "500 10px " + FONT_MONO;
        ctx.fillText("120 Tensix", d[1] + 10, d[2] + 42);
        ctx.fillText("32GB GDDR6", d[1] + 10, d[2] + 58);
        ctx.fillStyle = dv.droop ? P.vermilion : P.emerald;
        ctx.fillText(dv.mhz + " MHz", d[1] + 10, d[2] + 80);
      });

      // Samtec ARP6 400G bridge between cards
      box("eth", 252, 412, 160, 42, "Samtec ARP6 400G", "8-Link 787 GB/s Ring", P.cyan, true);
      drawPacket(ctx, 210, 400, 450, 400, t * 1.1, P.cyan, 4);

      // PCIe Gen4 x4 lines from Host to P300c
      ctx.strokeStyle = P.lineHi; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(740, 200); ctx.lineTo(740, 310); ctx.lineTo(606, 310); ctx.stroke();
      drawPacket(ctx, 740, 200, 606, 310, t * 0.9, P.cobalt, 3);
      box("pcie", 630, 224, 284, 176, "Switchless 4× PCIe Gen4 ×4", "~6.0 GB/s/die · BAR4 32 GiB", P.indigo, true);
      ctx.fillStyle = P.muted; ctx.font = "500 10.5px " + FONT_MONO;
      ctx.fillText("4 independent CPU root ports", 644, 284);
      ctx.fillText("CPU BAR4 MMIO read: BANNED", 644, 304);
      ctx.fillStyle = P.emerald;
      ctx.fillText("Device noc_write_wide_bulk OK", 644, 326);
      ctx.fillStyle = P.cyan;
      ctx.fillText("DVFS Qwen4 1M TTFT: " + dv.ttft, 644, 360);

      // Bottom: 1,600 W PSU + Power Bar
      box("psu", 46, 466, 868, 96, "Cooler Master V Platinum 1600 V2 (IEC C19 · 1,600 W)", "Wall Draw: " + dv.watts + " W (" + dv.status + ") · 120V 15A continuous limit = 1,440 W", dv.droop ? P.vermilion : P.emerald, true);
      var barW = 832;
      var fillW = Math.min(1, dv.watts / 1600) * barW;
      rr(ctx, 64, 514, barW, 20, 4); ctx.fillStyle = P.bg; ctx.fill();
      rr(ctx, 64, 514, fillW, 20, 4); ctx.fillStyle = dv.droop ? P.vermilion : (dv.watts > 1350 ? P.amber : P.emerald); ctx.fill();
      // 1440W marker
      var markX = 64 + (1440 / 1600) * barW;
      ctx.strokeStyle = P.ink; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.moveTo(markX, 509); ctx.lineTo(markX, 539); ctx.stroke();
      ctx.fillStyle = P.ink; ctx.font = "600 10px " + FONT_MONO;
      ctx.fillText("1,440W (15A)", markX - 80, 552);
      ctx.fillText(dv.droop ? "ALERT: Uncapped 1,350 MHz causes P300c VRM power-droop hang!" : "P_dyn ∝ C·V²·f · Optimal sustained knee: 1,300–1,325 MHz", 64, 552);
    }

    // ---------------- ZOOM 1: 4-DIE TOPOLOGY & 4-MODEL LIVE FLOW ----------------
    function drawZoom1(t) {
      var scen = MODEL_SCENARIOS[state.model];
      var mode = scen.modes[state.modeIdx] || scen.modes[0];

      // Top row: Host CPU + Host DDR5
      box("cpu", 20, 16, 444, 108, "Host CPU · AMD Ryzen 7 9700X (8C/16T Zen 5 AVX-512)", "Pinned 0–7 (OpenMP) | 11–15 (Pipe/Reducer/Workers) · 0-VRAM ViT", P.cobalt, true);
      // 8 core badges
      for (var c = 0; c < 8; c++) {
        var cx = 34 + c * 52;
        var activeC = mode.activeDies === 0 || ((Math.floor(t * 6) + c) % 3 !== 0);
        rr(ctx, cx, 74, 44, 34, 4);
        ctx.fillStyle = activeC ? "rgba(99,155,255,0.22)" : P.tileOff;
        ctx.fill();
        ctx.strokeStyle = activeC ? P.cobalt : P.line; ctx.lineWidth = 1; ctx.stroke();
        ctx.fillStyle = P.ink; ctx.font = "600 10px " + FONT_MONO;
        ctx.fillText("C" + c, cx + 14, 95);
      }

      box("ddr5", 482, 16, 458, 108, "Host DDR5-5600 RAM (249.3 GiB · 45.3 GB/s Read Wall)", state.model === "deepseek" ? "Engram 103G · 1M KV ~47G · 80G FastSlotBuf · Free 94–98G" : "FastSlotBuf Prefix Cache (22.1 GB/s NT) · 0-VRAM ViT", P.cyan, true);
      // DDR5 bar
      rr(ctx, 496, 76, 430, 18, 4); ctx.fillStyle = P.bg; ctx.fill();
      if (state.model === "deepseek") {
        rr(ctx, 496, 76, 178, 18, 4); ctx.fillStyle = "#334155"; ctx.fill();
        ctx.fillRect(674, 76, 84, 18); ctx.fillStyle = P.cobalt; ctx.fillRect(674, 76, 84, 18);
        ctx.fillStyle = P.emerald; ctx.fillRect(758, 76, 168, 18);
        ctx.fillStyle = P.ink; ctx.font = "500 9.5px " + FONT_MONO;
        ctx.fillText("Engram 103G", 506, 89); ctx.fillText("1M KV/Slot", 682, 89); ctx.fillText("94-98G Free", 804, 89);
      } else {
        rr(ctx, 496, 76, 160, 18, 4); ctx.fillStyle = P.cyan; ctx.fill();
        ctx.fillStyle = P.ink; ctx.font = "500 9.5px " + FONT_MONO;
        ctx.fillText("RAM Prefix Cache + ViT", 504, 89); ctx.fillStyle = P.muted; ctx.fillText("200+ GiB Free", 680, 89);
      }

      // Middle: PCIe Gen4 x4 bus bar
      var pcieColor = mode.pcieRate > 0.7 ? P.vermilion : (mode.pcieRate > 0.15 ? P.cobalt : P.emerald);
      box("pcie", 20, 140, 920, 52, "Switchless 4× PCIe Gen4 ×4 DMA (~6.0 GB/s/die · ~24 GB/s agg)", mode.onChip && mode.pcieRate < 0.1 ? "ZERO-PCIe ON-CHIP LOOP ACTIVE (0.45 MB/die · <0.12 ms)" : (mode.pcieRate > 0.7 ? "HIGH PCIe TRAFFIC (DMA / Host Round-Trip)" : "Pinned Zero-Copy DMA + Async Prefix Restore"), pcieColor, true);

      // 4 Blackhole dies across 2 P300c boards
      var dieW = 218;
      var dieY = 216;
      var dieH = 228;
      for (var d = 0; d < 4; d++) {
        var dx = 20 + d * (dieW + 16);
        var dieActive = d < mode.activeDies || (mode.activeDies === 1 && Math.floor(t * 2) % 4 === d);
        var col = dieActive ? (mode.warn ? P.amber : P.cobalt) : P.line;
        rr(ctx, dx, dieY, dieW, dieH, 8);
        ctx.fillStyle = state.selectedBlock === "tensix" ? "rgba(99,155,255,0.12)" : P.card;
        ctx.fill();
        ctx.lineWidth = state.selectedBlock === "tensix" ? 2 : 1.2;
        ctx.strokeStyle = col;
        ctx.stroke();
        addHit("tensix", dx, dieY, dieW, dieH);

        // PCIe drop arrow
        ctx.strokeStyle = dieActive ? pcieColor : P.line;
        ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(dx + dieW / 2, 192); ctx.lineTo(dx + dieW / 2, dieY); ctx.stroke();
        if (dieActive && mode.pcieRate > 0.03) {
          drawPacket(ctx, dx + dieW / 2, 192, dx + dieW / 2, dieY, t * (0.5 + mode.pcieRate), pcieColor, mode.pcieRate > 0.5 ? 3 : 1);
        }

        ctx.fillStyle = P.ink; ctx.font = "700 12px " + FONT_MONO;
        ctx.fillText("BH" + d + " · P300c-" + (d < 2 ? "0" : "1"), dx + 10, dieY + 20);
        ctx.fillStyle = dieActive ? P.cyan : P.dim; ctx.font = "600 10px " + FONT_MONO;
        ctx.fillText(dieActive ? Math.round(mode.util * 100) + "% UTIL" : "IDLE", dx + 148, dieY + 20);

        // 12x10 = 120 Tensix micro-tiles inside each die!
        var gx0 = dx + 12, gy0 = dieY + 30;
        var cw = 14, ch = 11, gap = 2;
        for (var r = 0; r < 10; r++) {
          for (var c2 = 0; c2 < 12; c2++) {
            var pulse = (Math.sin(t * 5 + d * 1.3 + r * 0.45 + c2 * 0.35) + 1) * 0.5;
            var lit = dieActive && pulse < mode.util + 0.15;
            ctx.fillStyle = !dieActive ? P.tileOff : (lit ? (mode.onChip ? P.cobalt : P.amber) : "#223349");
            ctx.fillRect(gx0 + c2 * (cw + gap), gy0 + r * (ch + gap), cw, ch);
          }
        }

        // L1 / NoC footer inside die
        rr(ctx, dx + 10, dieY + 166, dieW - 20, 22, 4);
        ctx.fillStyle = P.bg; ctx.fill();
        ctx.fillStyle = dieActive ? P.emerald : P.dim;
        ctx.font = "600 9.5px " + FONT_MONO;
        ctx.fillText(mode.onChip ? "180M L1 · On-Chip Loop" : "180M L1 · Host Sync", dx + 18, dieY + 181);

        // Per-die GDDR6 mini bar
        rr(ctx, dx + 10, dieY + 194, dieW - 20, 22, 4);
        ctx.fillStyle = P.bg; ctx.fill();
        rr(ctx, dx + 10, dieY + 194, (dieW - 20) * mode.gddrPct, 22, 4);
        ctx.fillStyle = mode.gddrPct > 0.9 ? "#1D4ED8" : P.cyan; ctx.fill();
        ctx.fillStyle = P.ink; ctx.font = "600 9.5px " + FONT_MONO;
        ctx.fillText("GDDR6 " + Math.round(mode.gddrPct * 31.875 * 10) / 10 + " / 31.9G", dx + 18, dieY + 209);
      }

      // 8-Link 400G Ethernet Ring connecting BH0-BH1-BH2-BH3-BH0
      var ethY = 456;
      box("eth", 20, ethY, 920, 54, "8-Link / 16-Port 400G Ethernet Collective Ring (0–1–2–3–0 · 787 GB/s · 0.62 µs)", mode.ethRate > 0.5 ? "ACTIVE RING ALL-REDUCE (BFP8_b -47% · <= 27 µs/AR)" : "Standby / OCP Thermal Margin Preserved", mode.ethRate > 0.5 ? P.cyan : P.lineHi, mode.ethRate > 0.5);
      // Dedicated packet rail along the bottom of the ETH box so dots never cross text
      var railY = ethY + 46;
      ctx.strokeStyle = mode.ethRate > 0.1 ? "rgba(56,189,248,0.28)" : P.line;
      ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.moveTo(34, railY); ctx.lineTo(926, railY); ctx.stroke();
      if (mode.ethRate > 0.1) {
        drawPacket(ctx, 38, railY, 922, railY, t * (0.6 + mode.ethRate), P.cyan, 6);
        drawPacket(ctx, 922, railY, 38, railY, t * (0.6 + mode.ethRate), P.cobalt, 6);
      }

      // Bottom: 128 GiB GDDR6 Memory Castle summary
      box("gddr6", 20, 520, 920, 64, "128 GB GDDR6 Memory Castle (127.50 GiB Usable · 2,048 GB/s · 9.87 TB/s BFP2_b eff.)", scen.name + " — " + mode.label + " (Click any block for specs & math)", P.emerald, true);
      rr(ctx, 34, 562, 892, 14, 4); ctx.fillStyle = P.bg; ctx.fill();
      if (state.model === "deepseek" && mode.gddrPct > 0.5) {
        rr(ctx, 34, 562, 654, 14, 4); ctx.fillStyle = "#1E40AF"; ctx.fill();
        ctx.fillStyle = P.cobalt; ctx.fillRect(688, 562, 203, 14);
        ctx.fillStyle = P.muted; ctx.fillRect(891, 562, 34, 14);
      } else {
        rr(ctx, 34, 562, 892 * mode.gddrPct, 14, 4); ctx.fillStyle = P.cyan; ctx.fill();
      }
    }

    // ---------------- ZOOM 2: SINGLE BLACKHOLE 17x12 (204-TILE) NoC DIE ----------------
    function drawZoom2(t) {
      rr(ctx, 20, 16, 920, 568, 12);
      ctx.fillStyle = P.panel; ctx.fill();
      ctx.strokeStyle = P.lineHi; ctx.lineWidth = 1.5; ctx.stroke();

      ctx.fillStyle = P.ink; ctx.font = "700 13px " + FONT_SANS;
      ctx.fillText("Blackhole TSMC 6nm ASIC · 17×12 Dual 2D Torus NoC Floorplan (204 Tiles)", 38, 42);
      ctx.fillStyle = P.muted; ctx.font = "500 10.5px " + FONT_MONO;
      ctx.fillText("120 Active Tensix (of 140) · 8 GDDR6 Ctrl · 16 SiFive X280 · ARC · PCIe Gen4×4 · 400G ETH", 38, 60);

      var cols = 17, rows = 12;
      var gx = 38, gy = 76;
      var tw = 48, th = 35, gap = 4;

      // Realistic architectural map of 17x12 Blackhole grid
      function tileType(c, r) {
        if (r === 0) {
          if (c === 0 || c === 9) return "gddr6";
          if (c === 8) return "arc";
          return "eth";
        }
        if (c === 0 || c === 9) {
          if (r === 1 || r === 4 || r === 7 || r === 10) return "gddr6";
          return "x280";
        }
        if (c === 8) {
          if (r === 2 || r === 3) return "pcie";
          if (r >= 4 && r <= 11) return "x280";
          return "arc";
        }
        // Harvested rows/cols (20 of 140 physical Tensix harvested -> 120 active)
        if (c === 16 && r >= 2) return "harvest";
        if (c === 15 && r >= 2) return "harvest";
        return "tensix";
      }

      var typeStyle = {
        tensix: { fill: "rgba(99,155,255,0.22)", stroke: P.cobalt, lbl: "TX", hit: "tensix" },
        harvest: { fill: "#18202C", stroke: "#2B384A", lbl: "HARV", hit: "tensix" },
        gddr6: { fill: "rgba(16,185,129,0.24)", stroke: P.emerald, lbl: "DRAM", hit: "gddr6" },
        eth: { fill: "rgba(56,189,248,0.22)", stroke: P.cyan, lbl: "ETH", hit: "eth" },
        x280: { fill: "rgba(129,140,248,0.24)", stroke: P.indigo, lbl: "X280", hit: "x280" },
        arc: { fill: "rgba(245,158,11,0.26)", stroke: P.amber, lbl: "ARC", hit: "x280" },
        pcie: { fill: "rgba(224,93,52,0.28)", stroke: P.vermilion, lbl: "PCIe", hit: "pcie" }
      };

      var waveRow = Math.floor(t * 4) % 11 + 1;
      for (var r = 0; r < rows; r++) {
        for (var c = 0; c < cols; c++) {
          var tp = tileType(c, r);
          var st = typeStyle[tp];
          var x = gx + c * (tw + gap);
          var y = gy + r * (th + gap);
          var isWave = tp === "tensix" && (r === waveRow || r === (waveRow % 11) + 1);
          var sel = state.selectedBlock === st.hit;
          rr(ctx, x, y, tw, th, 4);
          ctx.fillStyle = isWave ? "rgba(56,189,248,0.38)" : st.fill;
          ctx.fill();
          ctx.lineWidth = sel ? 1.8 : 1;
          ctx.strokeStyle = sel ? P.ink : st.stroke;
          ctx.stroke();

          ctx.fillStyle = tp === "harvest" ? P.dim : P.ink;
          ctx.font = "600 9px " + FONT_MONO;
          ctx.fillText(st.lbl, x + 6, y + 15);
          if (tp === "tensix") {
            ctx.fillStyle = P.muted;
            ctx.font = "500 8px " + FONT_MONO;
            ctx.fillText("5RV", x + 6, y + 27);
          }
          addHit(st.hit, x, y, tw, th);
        }
      }

      // Animated NoC0 (horizontal multicast) & NoC1 (vertical write-back) packets
      var ny0 = gy + waveRow * (th + gap) + th / 2;
      drawPacket(ctx, gx + 48, ny0, gx + 14 * (tw + gap), ny0, t * 1.4, P.cyan, 5);
      var nx1 = gx + 8 * (tw + gap) + tw / 2;
      drawPacket(ctx, nx1, gy + 11 * (th + gap), nx1, gy + 2 * (th + gap), t * 1.1, P.vermilion, 4);

      // Legend footer
      ctx.font = "600 10.5px " + FONT_MONO;
      var leg = [["TX Active (120)", P.cobalt], ["HARV (20, 0x108)", P.dim], ["DRAM GDDR6 (8)", P.emerald], ["ETH 400G", P.cyan], ["X280 (16)", P.indigo], ["ARC", P.amber], ["PCIe Gen4×4", P.vermilion]];
      var lx = 38;
      leg.forEach(function (item) {
        ctx.fillStyle = item[1]; ctx.fillRect(lx, 554, 10, 10);
        ctx.fillStyle = P.muted; ctx.fillText(item[0], lx + 15, 563);
        lx += ctx.measureText(item[0]).width + 28;
      });
    }

    // ---------------- ZOOM 3: SINGLE TENSIX CORE 5-RISC-V PIPELINE ----------------
    function drawZoom3(t) {
      var fmt = FORMAT_PROFILES[state.fmtIdx];
      rr(ctx, 20, 16, 920, 568, 12);
      ctx.fillStyle = P.panel; ctx.fill();
      ctx.strokeStyle = P.lineHi; ctx.lineWidth = 1.5; ctx.stroke();

      ctx.fillStyle = P.ink; ctx.font = "700 13px " + FONT_SANS;
      ctx.fillText("Inside 1 Tensix Core (×480) · 5 Baby RISC-V + Triple-Buffered L1 + Format Pipeline", 38, 42);
      ctx.fillStyle = P.cyan; ctx.font = "600 11px " + FONT_MONO;
      ctx.fillText("Active Weight Format: " + fmt.id + " (" + fmt.bpw + " bpw · Eff. 4-Die BW " + fmt.bwEff + " · Path: " + fmt.path + ")", 38, 60);

      // Stage blocks left -> right
      box("gddr6", 38, 86, 152, 138, "GDDR6 Channel", ">= 4 KiB Burst", P.emerald, true);
      ctx.fillStyle = P.muted; ctx.font = "500 10px " + FONT_MONO;
      ctx.fillText("SYS-1419 aligned", 50, 144);
      ctx.fillText("64B NoC0 read", 50, 162);
      ctx.fillStyle = P.emerald; ctx.fillText("Stage k+2", 50, 204);

      box("l1", 224, 86, 206, 198, "1,464 KB L1 SRAM", "3 × 64 KiB Triple Buffer", P.cobalt, true);
      var bufLabels = ["Buf 0: Prefetch (k+2)", "Buf 1: Unpack (k+1)", "Buf 2: FPU Compute (k)"];
      var rot = Math.floor(t * 2) % 3;
      for (var b = 0; b < 3; b++) {
        var by = 140 + b * 44;
        var activeB = (b === rot);
        rr(ctx, 238, by, 178, 34, 5);
        ctx.fillStyle = activeB ? "rgba(56,189,248,0.24)" : P.bg; ctx.fill();
        ctx.strokeStyle = activeB ? P.cyan : P.line; ctx.stroke();
        ctx.fillStyle = P.ink; ctx.font = "600 10px " + FONT_MONO;
        ctx.fillText(bufLabels[(b + rot) % 3], 246, by + 21);
      }

      // Unpacker (TRISC0) vs SFPU LUT path
      var isHw = fmt.path === "HW";
      box("fpu", 468, 86, 204, 90, "HW Unpacker (TRISC0)", isHw ? "0-Cycle " + fmt.id + " → SrcA/B" : "Bypass → SFPU/TCM LUT", isHw ? P.emerald : P.dim, isHw);
      box("fpu", 468, 192, 204, 92, "32-Lane SFPU (TRISC2)", !isHw ? "SFPLUTFP32 / TCM-LUT" : "SwiGLU / strip_max / O_ACC", !isHw ? P.amber : P.cyan, true);

      // Matrix FPU (TRISC1) + Packer/NoC1
      box("fpu", 708, 86, 212, 198, "32×32 Matrix FPU", "TRISC1 · 5.4 TF LoFi", P.cobalt, true);
      ctx.fillStyle = P.muted; ctx.font = "500 10px " + FONT_MONO;
      ctx.fillText("4 × (16×16) Tile Faces", 720, 146);
      ctx.fillText("HiFi2: 2.7 TF · HiFi4: 1.35", 720, 166);
      ctx.fillText("Dst FP32 / BF16 Accum", 720, 186);
      ctx.fillStyle = P.emerald;
      ctx.fillText("Packer → NoC1 DIRECT_DMA", 720, 224);
      ctx.fillStyle = P.cyan;
      ctx.fillText("Cosine: " + fmt.cos, 720, 252);

      // Animated flows between stages
      drawPacket(ctx, 190, 152, 224, 152, t * 1.4, P.emerald, 2);
      if (isHw) {
        drawPacket(ctx, 430, 130, 468, 130, t * 1.5, P.emerald, 2);
        drawPacket(ctx, 672, 130, 708, 130, t * 1.5, P.cobalt, 2);
      } else {
        drawPacket(ctx, 430, 236, 468, 236, t * 1.5, P.amber, 2);
        drawPacket(ctx, 672, 236, 708, 180, t * 1.5, P.amber, 2);
      }

      // 5 Baby RISC-V Core Strip
      var rvNames = [["BRISC", "NoC0 / Master", "< 7,168 B"], ["NCRISC", "NoC1 / DMA", "TCM-LUT"], ["TRISC0", "UNP0/1 Ctrl", "< 1,024 B"], ["TRISC1", "FPU Math", "< 1,024 B"], ["TRISC2", "Pack / SFPU", "< 1,024 B"]];
      for (var k = 0; k < 5; k++) {
        var rx = 38 + k * 179;
        rr(ctx, rx, 310, 166, 62, 6);
        ctx.fillStyle = P.card; ctx.fill();
        ctx.strokeStyle = (Math.floor(t * 4) % 5 === k) ? P.cyan : P.line; ctx.stroke();
        ctx.fillStyle = P.ink; ctx.font = "700 11.5px " + FONT_MONO;
        ctx.fillText(rvNames[k][0] + " (RV32IM)", rx + 10, 330);
        ctx.fillStyle = P.muted; ctx.font = "500 10px " + FONT_MONO;
        ctx.fillText(rvNames[k][1], rx + 10, 347);
        ctx.fillStyle = P.emerald; ctx.fillText("FP=0 · " + rvNames[k][2], rx + 10, 362);
        addHit("l1", rx, 310, 166, 62);
      }

      // Bit-Level Storage Format Visualizer
      rr(ctx, 38, 394, 882, 168, 8);
      ctx.fillStyle = P.bg; ctx.fill();
      ctx.strokeStyle = P.line; ctx.stroke();

      ctx.fillStyle = P.ink; ctx.font = "700 12px " + FONT_SANS;
      ctx.fillText("Bit-Level Storage Layout — " + fmt.id + " (" + fmt.bpw + " bpw)", 54, 420);
      ctx.fillStyle = P.muted; ctx.font = "500 11px " + FONT_MONO;
      ctx.fillText(fmt.note, 54, 440);

      // Shared exponent block + 16 mantissa slots
      rr(ctx, 54, 460, 120, 44, 5);
      ctx.fillStyle = "rgba(245,158,11,0.22)"; ctx.fill();
      ctx.strokeStyle = P.amber; ctx.stroke();
      ctx.fillStyle = P.amber; ctx.font = "700 10.5px " + FONT_MONO;
      ctx.fillText("Shared Exp/Scale", 62, 479);
      ctx.fillStyle = P.ink; ctx.fillText(fmt.expBits + "b / " + fmt.shared + " vals", 62, 495);

      var mSlots = 16;
      var slotW = 43;
      for (var s = 0; s < mSlots; s++) {
        var sx = 186 + s * (slotW + 3);
        rr(ctx, sx, 460, slotW, 44, 4);
        ctx.fillStyle = isHw ? "rgba(99,155,255,0.2)" : "rgba(56,189,248,0.2)";
        ctx.fill();
        ctx.strokeStyle = isHw ? P.cobalt : P.cyan; ctx.stroke();
        ctx.fillStyle = P.ink; ctx.font = "600 9.5px " + FONT_MONO;
        ctx.fillText("x" + s, sx + 12, 478);
        ctx.fillStyle = P.muted; ctx.fillText(fmt.mantBits + "b", sx + 10, 495);
      }

      ctx.fillStyle = P.emerald; ctx.font = "600 11px " + FONT_MONO;
      ctx.fillText("b_eff = " + fmt.bpw + " bpw  |  Bandwidth Amplification vs BF16: " + (16 / fmt.bpw).toFixed(2) + "×  |  4-Die Effective BW: " + fmt.bwEff, 54, 536);
    }

    function render() {
      resize();
      state.hitRegions = [];
      ctx.fillStyle = P.bg;
      ctx.fillRect(0, 0, LW, LH);

      if (state.zoom === 0) drawZoom0(state.phase);
      else if (state.zoom === 1) drawZoom1(state.phase);
      else if (state.zoom === 2) drawZoom2(state.phase);
      else drawZoom3(state.phase);
    }

    function loop(ts) {
      if (!lastTs) lastTs = ts;
      var dt = Math.min(0.05, (ts - lastTs) / 1000);
      lastTs = ts;
      if (state.playing) {
        state.phase += dt * state.speed;
      }
      render();
      requestAnimationFrame(loop);
    }

    function pickRegion(evt) {
      var rect = canvas.getBoundingClientRect();
      var x = ((evt.clientX - rect.left) / rect.width) * LW;
      var y = ((evt.clientY - rect.top) / rect.height) * LH;
      for (var i = state.hitRegions.length - 1; i >= 0; i--) {
        var r = state.hitRegions[i];
        if (x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h) return r.id;
      }
      return null;
    }

    canvas.addEventListener("pointerdown", function (evt) {
      var hit = pickRegion(evt);
      if (hit) {
        state.selectedBlock = hit;
        if (callbacks && callbacks.onChange) callbacks.onChange(getSnapshot());
      }
    });

    function getSnapshot() {
      var kpis;
      if (state.zoom === 0) {
        var dv = DVFS_PROFILES[state.dvfsIdx];
        kpis = [
          ["AICLK Target", dv.mhz + " MHz", dv.droop ? "warn" : "cobalt"],
          ["Peak Die Temp", dv.temp.toFixed(1) + "°C", dv.droop ? "warn" : "ok"],
          ["Wall Power", dv.watts + " W / 1600 W", dv.droop ? "warn" : "cyan"],
          ["Qwen4 1M TTFT", dv.ttft, dv.droop ? "warn" : "ok"],
          ["Stability Gate", dv.status, dv.droop ? "warn" : "ok"]
        ];
      } else if (state.zoom === 1) {
        var sc = MODEL_SCENARIOS[state.model];
        kpis = (sc.modes[state.modeIdx] || sc.modes[0]).kpis;
      } else if (state.zoom === 2) {
        kpis = [
          ["NoC Grid", "17×12 (204 tiles)", "cobalt"],
          ["Active Tensix", "120 / 140 (+9%)", "ok"],
          ["GDDR6 / Die", "8ch · 31.875 GiB", "cyan"],
          ["Big RISC-V", "16× SiFive X280", "cobalt"],
          ["Clocks", "1350 / 960 / 800 MHz", "ok"]
        ];
      } else {
        var fm = FORMAT_PROFILES[state.fmtIdx];
        kpis = [
          ["Format", fm.id + " (" + fm.bpw + " bpw)", "cobalt"],
          ["Dequant Path", fm.path === "HW" ? "0-Cycle HW Unpack" : fm.path, fm.path === "HW" ? "ok" : "cyan"],
          ["4-Die Eff. BW", fm.bwEff, "cyan"],
          ["L1 SRAM / Tile", "1,464 KB (3×64K)", "cobalt"],
          ["Safety Gate", "FP=0 · 0/480 Canary", "ok"]
        ];
      }

      return {
        zoom: state.zoom,
        playing: state.playing,
        speed: state.speed,
        model: state.model,
        modeIdx: state.modeIdx,
        dvfsIdx: state.dvfsIdx,
        fmtIdx: state.fmtIdx,
        selectedBlock: state.selectedBlock,
        blockInfo: BLOCK_INFO[state.selectedBlock] || BLOCK_INFO.tensix,
        kpis: kpis,
        models: MODEL_SCENARIOS,
        dvfsProfiles: DVFS_PROFILES,
        formatProfiles: FORMAT_PROFILES,
        allBlockIds: Object.keys(BLOCK_INFO)
      };
    }

    requestAnimationFrame(loop);

    return {
      getSnapshot: getSnapshot,
      setZoom: function (z, block) {
        state.zoom = Math.max(0, Math.min(3, Number(z)));
        if (block && BLOCK_INFO[block]) state.selectedBlock = block;
        else if (state.zoom === 0) state.selectedBlock = "thermal";
        else if (state.zoom === 1) state.selectedBlock = "tensix";
        else if (state.zoom === 2) state.selectedBlock = "tensix";
        else state.selectedBlock = "fpu";
        if (callbacks && callbacks.onChange) callbacks.onChange(getSnapshot());
      },
      setModel: function (m) {
        if (!MODEL_SCENARIOS[m]) return;
        state.model = m;
        state.modeIdx = MODEL_SCENARIOS[m].modes.length - 1;
        if (m === "muse") state.modeIdx = 1; // orig_rco_hq live default
        if (m === "qwen4") state.modeIdx = 1; // 58.35s default
        if (callbacks && callbacks.onChange) callbacks.onChange(getSnapshot());
      },
      setMode: function (idx) {
        state.modeIdx = Number(idx);
        if (callbacks && callbacks.onChange) callbacks.onChange(getSnapshot());
      },
      setDvfs: function (idx) {
        state.dvfsIdx = Number(idx);
        if (callbacks && callbacks.onChange) callbacks.onChange(getSnapshot());
      },
      setFormat: function (idx) {
        state.fmtIdx = Number(idx);
        if (callbacks && callbacks.onChange) callbacks.onChange(getSnapshot());
      },
      setBlock: function (id) {
        if (BLOCK_INFO[id]) {
          state.selectedBlock = id;
          if (callbacks && callbacks.onChange) callbacks.onChange(getSnapshot());
        }
      },
      togglePlay: function () {
        state.playing = !state.playing;
        if (callbacks && callbacks.onChange) callbacks.onChange(getSnapshot());
      },
      step: function () {
        state.playing = false;
        state.phase += 0.28;
        render();
        if (callbacks && callbacks.onChange) callbacks.onChange(getSnapshot());
      },
      setSpeed: function (s) {
        state.speed = Number(s);
        if (callbacks && callbacks.onChange) callbacks.onChange(getSnapshot());
      }
    };
  };
})();
