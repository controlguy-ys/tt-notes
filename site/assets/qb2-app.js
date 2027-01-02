/* Tenstorrent QuietBox Blackhole (QB2) Silicon Observatory Controller */
(function () {
  "use strict";

  var STORAGE_LANG = "qb2_lang";
  var STORAGE_THEME = "color-scheme";
  var SUPPORTED_LANGS = ["en", "ko", "ja", "zh"];

  var state = {
    lang: "en",
    modelFilter: "all",
    activeTab: "1",
    dsSimInstance: null
  };

  function detectInitialLang() {
    try {
      var params = new URLSearchParams(window.location.search);
      var q = (params.get("lang") || "").toLowerCase();
      if (SUPPORTED_LANGS.indexOf(q) !== -1) return q;
      var saved = localStorage.getItem(STORAGE_LANG);
      if (SUPPORTED_LANGS.indexOf(saved) !== -1) return saved;
    } catch (e) {}
    return "en";
  }

  function getByPath(obj, path) {
    return path.split(".").reduce(function (acc, k) { return acc && acc[k]; }, obj);
  }

  function dict() {
    return (window.QB2_I18N && window.QB2_I18N[state.lang]) || window.QB2_I18N.en;
  }

  function initTopbarAndToc() {
    var topbar = document.getElementById("topbar");
    if (topbar) {
      var onScroll = function () { topbar.classList.toggle("scrolled", window.scrollY > 12); };
      window.addEventListener("scroll", onScroll, { passive: true });
      onScroll();
    }
    var sections = Array.from(document.querySelectorAll(".doc section[id], .doc .doc-header[id]"));
    var tocLinks = Array.from(document.querySelectorAll(".toc a[href^='#']"));
    if (sections.length && tocLinks.length && "IntersectionObserver" in window) {
      var obs = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            var id = entry.target.id;
            tocLinks.forEach(function (a) {
              a.classList.toggle("active", a.getAttribute("href") === "#" + id);
            });
          }
        });
      }, { rootMargin: "-20% 0px -65% 0px", threshold: 0 });
      sections.forEach(function (s) { obs.observe(s); });
    }
  }

  function renderBenchmarks() {
    var r = window.QB2_RECEIPTS;
    if (!r) return;
    var d = dict();
    var pill = document.getElementById("receipt-count-pill");
    if (pill) pill.textContent = r.receiptFileCount + " " + d.bench.receiptsSuffix;

    var rows = [
      { m: "muse", name: "Muse-Glimmer-1.5-30B (live)", eng: "bh-muse-1k orig_rco_hq", mem: "5.51 GB", dec: "81–156 B=1 · 809.5 B=2 PLD", pf: "52.2 ms TTFT", gate: "KMMLU CoT " + r.muse.presets[0].kmmluCotPct + "% (" + r.muse.presets[0].kmmluCorrect + "/" + r.muse.presets[0].kmmluTotal + ") · KO_20 " + r.muse.presets[0].ko20Pass },
      { m: "muse", name: "Muse-Glimmer-1.5-30B (A/B)", eng: "bh-muse-1k orig_rco_hq_lmbfp8", mem: "5.68 GB", dec: "801.4 B=2 PLD", pf: "52.2 ms TTFT", gate: "KMMLU CoT " + r.muse.presets[1].kmmluCotPct + "% (100% parse) · KO_20 " + r.muse.presets[1].ko20Pass },
      { m: "muse", name: "Muse-Glimmer-1.5-30B (ref)", eng: "bh-muse-1k orig_bf16", mem: "14.15 GB", dec: "565.1 B=2 PLD", pf: "95.1 ms TTFT", gate: "KMMLU CoT " + r.muse.presets[2].kmmluCotPct + "% · Hard " + r.muse.presets[2].kmmluHardCotPct + "%" },
      { m: "muse", name: "Muse-Glimmer-1.5-30B (fast)", eng: "bh-muse-1k orig_bfp4", mem: "4.20 GB", dec: "888.9 · 1,078.4 peak", pf: "~50 ms TTFT", gate: "KMMLU CoT " + r.muse.presets[3].kmmluCotPct + "% · 64/64 Lossless" },
      { m: "muse", name: "Muse-Glimmer-1.5-30B (TTNN)", eng: "vllm-plugin 256K / 1M", mem: "14.86 GB KV", dec: "102.9–205.2 · 1,115.8 B=32", pf: "163.7 ms (13K warm)", gate: "64K Needle 100% · OpenCode 95/100 · Video 2.38 s" },
      { m: "deepseek", name: "DeepSeek-V4.1-Flash (748.5B)", eng: "bh-gsq-tp4 v6.2 (M12 v4.2)", mem: "30.8 GB (123G)", dec: r.deepseek.decodeAvgTps.toFixed(2) + " / " + r.deepseek.decodePeakTps.toFixed(2) + " tok/s", pf: "64K 62.0s · 1M Cold 18m42s · Warm 129 ms", gate: "1M Needle 4/4 · 98.2% BH util · 0 CPU exp · SmartQueue" },
      { m: "hy4", name: "Hy4.1-flash (220B, V4 live)", eng: "bh-hy4-v4 orig_rco_hq_sweet_v3", mem: (r.hy4 && r.hy4.v3 ? r.hy4.v3.perChipWeightsGib.toFixed(2) : "23.26") + " GiB (31.75G w/ 2x256K)", dec: (r.hy4 && r.hy4.v4 ? r.hy4.v4.meanE2eTps.toFixed(1) + " mean / " + r.hy4.v4.pythonTps.toFixed(1) + " Py · B=2 " + r.hy4.v4.b2PeakTps.toFixed(1) : "119.6 mean / 181.6 Py · B=2 209.7") + " tok/s", pf: "32K " + (r.hy4 && r.hy4.v4 ? r.hy4.v4.warm32kMs.toFixed(0) : "196") + "ms · 128K " + (r.hy4 && r.hy4.v4 ? r.hy4.v4.warm128kMs.toFixed(0) : "207") + "ms · Plain " + (r.hy4 && r.hy4.v4 ? r.hy4.v4.plainArTps.toFixed(1) : "62.6") + " t/s", gate: "5/5 EXACT · 84% sust BW · Math 10/10 · Py 6/6 · Vision 421ms EXACT · 39.57°C / 251W" },
      { m: "hy4", name: "Hy4.1-flash (220B, V2 preset)", eng: "bh-hy4 orig_rco_hq_sweet_v2", mem: (r.hy4 ? r.hy4.perChipGib.toFixed(2) : "26.92") + " GiB (0 BFP2)", dec: (r.hy4 ? r.hy4.decodeAvgTps.toFixed(2) + " / " + r.hy4.decodePeakTps.toFixed(2) : "85.53 / 123.83") + " tok/s (B=1)", pf: "4K Warm 382ms · 128K Warm " + (r.hy4 ? (r.hy4.warm128kMs / 1000).toFixed(2) : "1.77") + "s", gate: "Matched-32K AIME25 " + (r.hy4 ? r.hy4.aime25Pct.toFixed(0) : "100") + "% · GPQA " + (r.hy4 ? r.hy4.gpqaPct.toFixed(0) : "96") + "% · ARC-C 98.0% · KMMLU-HARD CoT " + (r.hy4 ? r.hy4.kmmluHardCotPct.toFixed(1) : "73.3") + "%" },
      { m: "qwen4", name: "Qwen4-35B-A3B (BH GSQ-RCO)", eng: "bh_hw_4.8 (Phase C 4x P300c)", mem: (r.qwen4.phaseC ? (r.qwen4.phaseC.kingGddr6Gib / 4).toFixed(2) : "6.20") + " GiB (" + (r.qwen4.phaseC ? r.qwen4.phaseC.kingGddr6Gib.toFixed(2) : "24.78") + "G)", dec: (r.qwen4.phaseC ? r.qwen4.phaseC.kingB1Tps.toFixed(1) + " B1 · " + r.qwen4.phaseC.kingDflashPeakTps.toFixed(1) : "280.1 B1 · 511.7") + " tok/s", pf: "bh_hw_4.0 BFP2C 297.3 B1 / 501.4 peak", gate: "Si PPL " + (r.qwen4.phaseC ? r.qwen4.phaseC.kingSiPpl.toFixed(3) : "3.979") + " · R²=" + (r.qwen4.phaseC ? r.qwen4.phaseC.rco5KlR2.toFixed(4) : "0.9995") + " · " + (r.qwen4.phaseC ? r.qwen4.phaseC.bhVsIstaSiKlPct.toFixed(2) : "-27.36") + "% KL vs ISTA" },
      { m: "qwen4", name: "Qwen4-35B-A3B (SC117-RCO)", eng: "tt-lab b1-extreme IQ3_XXS", mem: "~4.5 GB exp", dec: r.qwen4.decodeAvgTps + " / " + r.qwen4.decodePeakTps + " tok/s", pf: "1M Cold " + r.qwen4.cold1mS + "s · Warm " + r.qwen4.warm1mRamS + "s", gate: "GSM8K " + r.qwen4.gsm8kV32Pct + "% · 47.9°C · 16 conc HTTP 200" },
      { m: "qwen4", name: "Qwen4-35B-A3B (BF16-F3)", eng: "tt-lab F3 HiFi2 + DFlash-2", mem: "2.6 GB/ch", dec: r.qwen4.bf16F3DecodeTps + " tok/s (Python)", pf: "1M context resident", gate: "Lossless BF16 + P3-LoRA + 0-MiB Vision" },
      { m: "qwen4", name: "Qwen4-35B-A3B (FP8 / vLLM)", eng: "tt-metal FP8 & vLLM GDN C++", mem: "60.2 GB FP8", dec: "121.2 (MTP-4) · 759.4 B=32", pf: "1,036.4 t/s 1M constant", gate: "96/96 BF16 bit-exact · 50% 1M Needle PASS" },
      { m: "minicpm5", name: "MiniCPM5-15B (QB2 Standalone)", eng: "bh_hw_4.8 (100% 0-cyc HW)", mem: (r.minicpm5 ? r.minicpm5.kingPerChipGib.toFixed(2) : "2.08") + " GiB (" + (r.minicpm5 ? r.minicpm5.kingGddr6Gib.toFixed(2) : "8.33") + "G)", dec: (r.minicpm5 ? r.minicpm5.kingB1Tps.toFixed(2) : "73.76") + " B1 · 80.0 peak", pf: "4.19× faster vs real BH-IQ3", gate: "Si PPL " + (r.minicpm5 ? r.minicpm5.kingSiPpl.toFixed(4) : "4.4016") + " · R²=" + (r.minicpm5 ? r.minicpm5.pplR2.toFixed(5) : "0.99992") + " · -80.8% KL vs Uniform · 0 Hanzi" },
      { m: "minicpm5", name: "MiniCPM5-15B (On-Chip IQ3/TQ1)", eng: "bh_mem_3.5 (63% IQ3 + 27% TQ1)", mem: (r.minicpm5 ? (r.minicpm5.mem35Gddr6Gib / 4).toFixed(2) : "1.53") + " GiB (" + (r.minicpm5 ? r.minicpm5.mem35Gddr6Gib.toFixed(2) : "6.12") + "G)", dec: (r.minicpm5 ? r.minicpm5.mem35B1Tps.toFixed(2) : "21.18") + " B1 (real LUT)", pf: "6.12 GiB total · 37.4°C", gate: "KO PPL " + (r.minicpm5 ? r.minicpm5.mem35KoPpl.toFixed(2) : "13.54") + " vs 495.04 collapse (36.6×) · -69.98% KL · 0 Hanzi" },
      { m: "minimax", name: "MiniMax-H3 (Video+Audio DiT)", eng: "tt-dit Arm I (1344×768, 4-step)", mem: r.minimax.cacheGb + " GB cache", dec: "Warm " + r.minimax.warmT2vaS + "s (" + r.minimax.warmSpeedupX + "×)", pf: "Cold " + r.minimax.coldT2vaS + "s (" + r.minimax.coldSpeedupX + "×) · Boot 101.3s", gate: "PSNR " + r.minimax.fl2vaPsnrDb + " dB / PCC " + r.minimax.fl2vaPcc + " · 739f Zero-OOM" },
      { m: "studio", name: "QB2 4x 1-Chip P150 Studio", eng: "studio-4x1 (Muse+Qwen4+CPM5+H3)", mem: "4x 31.88 GiB (1-chip)", dec: (r.studio4x1 ? r.studio4x1.aggLlmTps.toFixed(2) : "274.88") + " agg LLM + 73f MP4", pf: "C0 " + (r.studio4x1 ? r.studio4x1.chip0Tps.toFixed(1) : "31.5") + " · C1 " + (r.studio4x1 ? r.studio4x1.chip1Tps.toFixed(1) : "98.5") + " · C2 " + (r.studio4x1 ? r.studio4x1.chip2Tps.toFixed(1) : "145.0") + " · C3 " + (r.studio4x1 ? r.studio4x1.chip3Conc73fServerS.toFixed(1) : "64.2") + "s", gate: "overlap=1.0 · <=" + (r.studio4x1 ? r.studio4x1.maxLlmDegradPct.toFixed(2) : "0.24") + "% delta · " + (r.studio4x1 ? r.studio4x1.qualityPassed + "/" + r.studio4x1.qualityTotal : "12/12") + " quality · " + (r.studio4x1 ? r.studio4x1.peakTempC.toFixed(2) : "50.98") + "°C / " + (r.studio4x1 ? r.studio4x1.peakPowerW : "442") + "W" }
    ];

    var tbody = document.getElementById("bench-tbody");
    tbody.innerHTML = rows
      .filter(function (row) { return state.modelFilter === "all" || row.m === state.modelFilter; })
      .map(function (row) {
        return "<tr><td><strong>" + row.name + "</strong></td><td><code>" + row.eng + "</code></td><td class=\"num\">" + row.mem + "</td><td><strong>" + row.dec + "</strong></td><td>" + row.pf + "</td><td>" + row.gate + "</td></tr>";
      })
      .join("");

    var hfGrid = document.getElementById("hf-catalog-grid");
    hfGrid.innerHTML = r.hfCatalog
      .map(function (pkg) {
        var cmd = "tt-model serve " + pkg.id;
        return (
          '<article class="hf-card">' +
          '<div class="hf-card-head"><a class="hf-id" href="https://huggingface.co/' + pkg.id + '" target="_blank" rel="noopener noreferrer">' + pkg.id + ' ↗</a><span class="hf-engine">' + pkg.engine + '</span></div>' +
          '<div class="hf-meta">' + pkg.precision + '</div>' +
          '<div class="hf-meta"><strong>' + pkg.highlight + '</strong></div>' +
          '<div class="hf-cmd-row"><code>' + cmd + '</code><button type="button" class="copy-btn" data-copy="' + cmd + '">' + d.ctrl.copy + '</button></div>' +
          '</article>'
        );
      })
      .join("");
  }

  function renderHardwareSection(sim) {
    var d = dict();
    var grid = document.getElementById("hw-layer-grid");
    grid.innerHTML = d.hw.layers
      .map(function (l) {
        var bCls = l.badge === "measured" ? "badge-measured" : (l.badge === "spec" ? "badge-spec" : "badge-derived");
        var bTxt = d.badge[l.badge];
        return (
          '<button type="button" class="layer-card" data-jump-zoom="' + l.zoom + '" data-jump-block="' + l.block + '">' +
          '<div class="layer-card-top"><span class="layer-idx">' + l.idx + '</span><span class="badge ' + bCls + '">' + bTxt + '</span></div>' +
          '<h3>' + l.title + '</h3>' +
          '<div class="layer-metric">' + l.metric + '</div>' +
          '<p class="layer-desc">' + l.desc + '</p>' +
          '<span class="layer-cta">' + d.hw.inspectCta + '</span>' +
          '</button>'
        );
      })
      .join("");

    grid.querySelectorAll(".layer-card").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var z = Number(btn.getAttribute("data-jump-zoom"));
        setSimulatorTab(String(z), sim);
        sim.setZoom(z, btn.getAttribute("data-jump-block"));
        document.getElementById("observatory").scrollIntoView({ behavior: "smooth" });
      });
    });

    var tbody = document.getElementById("hw-ledger-tbody");
    tbody.innerHTML = d.hw.ledger
      .map(function (row) {
        return "<tr><td><strong>" + row[0] + "</strong></td><td>" + row[1] + "</td><td class=\"num\"><strong>" + row[2] + "</strong></td><td>" + row[3] + "</td></tr>";
      })
      .join("");
  }

  function renderAutopsiesAndEquations(mathLab) {
    var d = dict();
    var list = document.getElementById("autopsy-list");
    list.innerHTML = d.autopsy.items
      .map(function (it) {
        return (
          '<details class="accordion-item"><summary><span class="accordion-title-wrap">' + it.title + '</span><span class="accordion-delta">' + it.delta + '</span></summary>' +
          '<div class="accordion-body">' +
          '<div><b>' + d.autopsy.lblSym + ':</b> ' + it.sym + '</div>' +
          '<div><b>' + d.autopsy.lblCause + ':</b> ' + it.cause + '</div>' +
          '<div><b>' + d.autopsy.lblFix + ':</b> ' + it.fix + '</div>' +
          '</div></details>'
        );
      })
      .join("");

    var gates = document.getElementById("safety-gates-grid");
    gates.innerHTML = d.autopsy.gates
      .map(function (g) {
        return '<div class="gate-card"><code>' + g[0] + '</code><p>' + g[1] + '</p></div>';
      })
      .join("");

    var eqGrid = document.getElementById("core-equations-grid");
    eqGrid.innerHTML = d.math.equations
      .map(function (eq, idx) {
        return '<div class="eq-card"><h4>' + eq[0] + '</h4><div id="core-eq-' + idx + '"></div></div>';
      })
      .join("");
    d.math.equations.forEach(function (eq, idx) {
      mathLab.renderTex(document.getElementById("core-eq-" + idx), eq[1]);
    });
  }

  function setSimulatorTab(tabVal, sim) {
    state.activeTab = String(tabVal);
    var isDs = state.activeTab === "ds";
    var zoomWrap = document.getElementById("zoom-stage-wrap");
    var dsPanel = document.getElementById("ds-sim-panel");
    var transportBar = document.getElementById("sim-transport-bar");

    if (zoomWrap) zoomWrap.hidden = isDs;
    if (dsPanel) dsPanel.hidden = !isDs;
    if (transportBar) transportBar.style.display = isDs ? "none" : "";

    document.querySelectorAll(".zoom-tab").forEach(function (t) {
      t.setAttribute("aria-selected", String(t.getAttribute("data-zoom") === state.activeTab));
    });

    if (isDs) {
      if (!state.dsSimInstance && window.DEEPSEEK_QB2_DATA && typeof window.initDeepSeekHardwareSim === "function") {
        var dsRoot = document.getElementById("embedded-ds-sim-root");
        if (dsRoot) {
          state.dsSimInstance = window.initDeepSeekHardwareSim(dsRoot, window.DEEPSEEK_QB2_DATA, {
            lang: state.lang === "ko" ? "ko" : "en"
          });
        }
      } else if (state.dsSimInstance && typeof state.dsSimInstance.setLang === "function") {
        state.dsSimInstance.setLang(state.lang === "ko" ? "ko" : "en");
      }
      window.dispatchEvent(new Event("resize"));
    } else {
      sim.setZoom(Number(state.activeTab));
    }
  }

  function renderSimChrome(snap, sim) {
    var d = dict();

    // Update Zoom tab selected states
    document.querySelectorAll(".zoom-tab").forEach(function (t) {
      var val = t.getAttribute("data-zoom");
      var sel = state.activeTab === "ds" ? val === "ds" : Number(val) === snap.zoom;
      t.setAttribute("aria-selected", String(sel));
    });

    // Update play button label
    var playBtn = document.getElementById("sim-play-btn");
    if (playBtn) {
      playBtn.setAttribute("aria-pressed", String(snap.playing));
      playBtn.textContent = snap.playing ? d.ctrl.pause : d.ctrl.play;
    }

    // Speed buttons
    document.querySelectorAll(".speed-btn").forEach(function (b) {
      b.setAttribute("aria-pressed", String(Number(b.getAttribute("data-speed")) === snap.speed));
    });

    // Contextual sub-toolbar per zoom level
    var sub = document.getElementById("sim-subtoolbar");
    if (snap.zoom === 0) {
      sub.innerHTML =
        '<div class="sub-group"><span class="sub-label">' + d.ctrl.dvfs + '</span>' +
        snap.dvfsProfiles.map(function (dv, idx) {
          var cls = dv.droop ? "sub-pill sub-pill--warn" : "sub-pill";
          return '<button type="button" class="' + cls + '" data-dvfs="' + idx + '" aria-pressed="' + (idx === snap.dvfsIdx) + '">' + dv.mhz + ' MHz' + (dv.droop ? ' ⚠' : '') + '</button>';
        }).join("") +
        '</div>';
    } else if (snap.zoom === 1) {
      var curM = snap.models[snap.model];
      sub.innerHTML =
        '<div class="sub-group"><span class="sub-label">' + d.ctrl.model + '</span>' +
        Object.keys(snap.models).map(function (mk) {
          return '<button type="button" class="sub-pill" data-sim-model="' + mk + '" aria-pressed="' + (mk === snap.model) + '">' + snap.models[mk].name.split(" ")[0] + '</button>';
        }).join("") +
        '</div><span class="sub-divider"></span><div class="sub-group"><span class="sub-label">' + d.ctrl.stage + '</span>' +
        curM.modes.map(function (md, idx) {
          return '<button type="button" class="sub-pill" data-sim-mode="' + idx + '" aria-pressed="' + (idx === snap.modeIdx) + '">' + md.label + '</button>';
        }).join("") +
        '</div>';
    } else if (snap.zoom === 2) {
      var dieBlocks = ["tensix", "gddr6", "eth", "x280", "pcie"];
      sub.innerHTML =
        '<div class="sub-group"><span class="sub-label">17×12 NoC Tiles</span>' +
        dieBlocks.map(function (bk) {
          return '<button type="button" class="sub-pill" data-sim-block="' + bk + '" aria-pressed="' + (bk === snap.selectedBlock) + '">' + bk.toUpperCase() + '</button>';
        }).join("") +
        '</div>';
    } else {
      sub.innerHTML =
        '<div class="sub-group"><span class="sub-label">' + d.ctrl.format + '</span>' +
        snap.formatProfiles.map(function (fm, idx) {
          return '<button type="button" class="sub-pill" data-sim-fmt="' + idx + '" aria-pressed="' + (idx === snap.fmtIdx) + '">' + fm.id + ' (' + fm.bpw + ')</button>';
        }).join("") +
        '</div>';
    }

    // KPI strip (uses unified .metric-strip)
    var kpiEl = document.getElementById("sim-kpi-strip");
    var toneMap = { blue: "accent", green: "good", warn: "warn", cyan: "accent", default: "" };
    kpiEl.innerHTML = snap.kpis
      .map(function (k) {
        var cls = toneMap[k[2]] || "";
        return '<div class="metric-item"><div class="metric-label">' + k[0] + '</div><div class="metric-value ' + cls + '">' + k[1] + '</div></div>';
      })
      .join("");

    // Inspector panel
    var info = snap.blockInfo;
    var insp = document.getElementById("sim-inspector");
    insp.innerHTML =
      '<div class="insp-head"><div class="insp-title">' + info.title + '</div><span class="insp-tag">' + info.tag + '</span></div>' +
      '<div class="insp-sec"><span class="insp-key">' + d.insp.spec + '</span><div class="insp-val">' + info.spec + '</div></div>' +
      '<div class="insp-sec"><span class="insp-key">' + d.insp.math + '</span><div class="insp-code">' + info.math + '</div></div>' +
      '<div class="insp-sec"><span class="insp-key">' + d.insp.note + '</span><div class="insp-val">' + info.note + '</div></div>' +
      '<div class="insp-quick-blocks">' +
      ["thermal", "psu", "cpu", "ddr5", "pcie", "eth", "tensix", "gddr6", "x280", "l1", "fpu"].map(function (bid) {
        return '<button type="button" class="block-chip" data-insp-block="' + bid + '" aria-pressed="' + (bid === snap.selectedBlock) + '">' + bid + '</button>';
      }).join("") +
      '</div>';
  }

  function applyLanguage(lang, sim, mathLab) {
    state.lang = SUPPORTED_LANGS.indexOf(lang) !== -1 ? lang : "en";
    document.documentElement.lang = state.lang;
    try { localStorage.setItem(STORAGE_LANG, state.lang); } catch (e) {}

    var d = dict();
    document.querySelectorAll("[data-i18n]").forEach(function (el) {
      var val = getByPath(d, el.getAttribute("data-i18n"));
      if (typeof val === "string") el.textContent = val;
    });
    document.querySelectorAll(".lang-btn").forEach(function (b) {
      b.setAttribute("aria-pressed", String(b.getAttribute("data-lang") === state.lang));
    });

    var hwLink = document.getElementById("link-hw-doc");
    var mathLink = document.getElementById("link-math-doc");
    var mathCta = document.getElementById("math-guide-cta");
    if (hwLink) hwLink.href = d.docHw;
    if (mathLink) mathLink.href = d.docMath;
    if (mathCta) mathCta.href = d.docMath;

    // Swap bilingual SVG architecture charts (KO when ko, EN otherwise)
    var svgLang = state.lang === "ko" ? "ko" : "en";
    document.querySelectorAll("img.bilingual-svg").forEach(function (img) {
      var nextSrc = img.getAttribute(svgLang === "ko" ? "data-svg-ko" : "data-svg-en");
      if (nextSrc && img.getAttribute("src") !== nextSrc) img.setAttribute("src", nextSrc);
    });
    if (state.dsSimInstance && typeof state.dsSimInstance.setLang === "function") {
      state.dsSimInstance.setLang(svgLang);
    }

    renderHardwareSection(sim);
    renderBenchmarks();
    renderAutopsiesAndEquations(mathLab);
    renderSimChrome(sim.getSnapshot(), sim);
    mathLab.refresh();
  }

  function boot() {
    initTopbarAndToc();
    var canvas = document.getElementById("qb2-sim-canvas");
    var mathLab = window.createQB2MathLab();
    var sim = window.createQB2HardwareSim(canvas, {
      onChange: function (snap) {
        renderSimChrome(snap, sim);
      }
    });

    // Zoom tabs (L0..L3 + Embedded DeepSeek 6-Stage Sim)
    document.getElementById("zoom-tabs").addEventListener("click", function (e) {
      var btn = e.target.closest(".zoom-tab");
      if (btn) setSimulatorTab(btn.getAttribute("data-zoom"), sim);
    });

    // Transport controls
    document.getElementById("sim-play-btn").addEventListener("click", function () { sim.togglePlay(); });
    document.getElementById("sim-step-btn").addEventListener("click", function () { sim.step(); });
    document.querySelector(".speed-group").addEventListener("click", function (e) {
      var btn = e.target.closest(".speed-btn");
      if (btn) sim.setSpeed(Number(btn.getAttribute("data-speed")));
    });

    // Contextual sub-toolbar delegation
    document.getElementById("sim-subtoolbar").addEventListener("click", function (e) {
      var btn = e.target.closest("button");
      if (!btn) return;
      if (btn.hasAttribute("data-dvfs")) sim.setDvfs(btn.getAttribute("data-dvfs"));
      else if (btn.hasAttribute("data-sim-model")) sim.setModel(btn.getAttribute("data-sim-model"));
      else if (btn.hasAttribute("data-sim-mode")) sim.setMode(btn.getAttribute("data-sim-mode"));
      else if (btn.hasAttribute("data-sim-block")) sim.setBlock(btn.getAttribute("data-sim-block"));
      else if (btn.hasAttribute("data-sim-fmt")) sim.setFormat(btn.getAttribute("data-sim-fmt"));
    });

    // Inspector quick blocks
    document.getElementById("sim-inspector").addEventListener("click", function (e) {
      var btn = e.target.closest("[data-insp-block]");
      if (btn) sim.setBlock(btn.getAttribute("data-insp-block"));
    });

    // Model benchmark filter pills
    document.getElementById("model-filter-bar").addEventListener("click", function (e) {
      var btn = e.target.closest(".filter-pill");
      if (!btn) return;
      state.modelFilter = btn.getAttribute("data-model");
      document.querySelectorAll(".filter-pill").forEach(function (p) {
        p.setAttribute("aria-selected", String(p === btn));
      });
      renderBenchmarks();
    });

    // Copy HF serve command buttons
    document.getElementById("hf-catalog-grid").addEventListener("click", function (e) {
      var btn = e.target.closest(".copy-btn");
      if (!btn) return;
      var txt = btn.getAttribute("data-copy");
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(txt).catch(function () {});
      }
      var d = dict();
      btn.textContent = d.ctrl.copied;
      setTimeout(function () { btn.textContent = d.ctrl.copy; }, 1400);
    });

    // Language switcher
    document.querySelector(".lang-switch").addEventListener("click", function (e) {
      var btn = e.target.closest(".lang-btn");
      if (btn) applyLanguage(btn.getAttribute("data-lang"), sim, mathLab);
    });

    // Initial render + KaTeX delayed refresh once defer script finishes
    applyLanguage(detectInitialLang(), sim, mathLab);
    window.addEventListener("load", function () {
      mathLab.refresh();
      renderAutopsiesAndEquations(mathLab);
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }
})();
