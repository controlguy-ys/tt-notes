/* Interactive Roofline, Speculative Decoding & 1M Context O(T^2) Indexer Lab */
(function () {
  "use strict";

  var BPW_OPTIONS = [1.75, 2.5, 3.5, 4.5, 8.5, 16.0];
  var CTX_LABELS = ["1K", "16K", "64K", "256K", "512K", "1M"];
  var CTX_TOKENS = [1024, 16384, 65536, 262144, 524288, 1048576];

  // Verified QB2 TTFT progression arrays (seconds) across [1K, 16K, 64K, 256K, 512K, 1M]
  var CURVES = {
    cpu:  { label: "CPU O(T²)",     color: "#C83E2B", vals: [3.59, 34.0, 125.46, 636.65, 1637.12, 4600.0] },
    m9:   { label: "DS M9a",        color: "#B26A00", vals: [3.24, 24.5, 96.45, 405.82, 768.24, 1567.37] },
    m12:  { label: "DS M12 v4.2",   color: "#0052CC", vals: [2.43, 17.46, 61.99, 247.11, 518.96, 1121.67] },
    qwen: { label: "Qwen4 tt-lab",  color: "#2D3F54", vals: [0.09, 0.95, 1.88, 14.73, 29.8, 58.35] },
    warm: { label: "RAM Warm",      color: "#0E7C5B", vals: [0.05, 0.08, 0.15, 0.32, 0.45, 0.129] }
  };

  var FONT_MONO = '"JetBrains Mono", ui-monospace, monospace';

  function renderTex(el, tex) {
    if (!el) return;
    if (window.katex && typeof window.katex.render === "function") {
      try {
        window.katex.render(tex, el, { displayMode: false, throwOnError: false });
        return;
      } catch (e) {}
    }
    el.textContent = tex;
  }

  window.createQB2MathLab = function () {
    var rfCanvas = document.getElementById("roofline-canvas");
    var ixCanvas = document.getElementById("indexer-canvas");
    if (!rfCanvas || !ixCanvas) return { refresh: function () {} };

    var rfCtx = rfCanvas.getContext("2d");
    var ixCtx = ixCanvas.getContext("2d");

    var slBpw = document.getElementById("sl-bpw");
    var selTopo = document.getElementById("sel-topo");
    var slBatch = document.getElementById("sl-batch");
    var slDraft = document.getElementById("sl-draft");
    var slGamma = document.getElementById("sl-gamma");
    var slCtx = document.getElementById("sl-ctx");

    var visibleCurves = { cpu: true, m9: true, m12: true, qwen: true, warm: true };

    function getLangDict() {
      var lang = document.documentElement.lang || "en";
      return (window.QB2_I18N && window.QB2_I18N[lang]) || window.QB2_I18N.en;
    }

    function setupCanvas(canvas, ctx, w, h) {
      var dpr = Math.min(window.devicePixelRatio || 1, 2);
      if (canvas.width !== w * dpr || canvas.height !== h * dpr) {
        canvas.width = w * dpr;
        canvas.height = h * dpr;
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    function drawRoofline() {
      var W = 580, H = 300;
      setupCanvas(rfCanvas, rfCtx, W, H);
      var bpw = BPW_OPTIONS[Number(slBpw.value)];
      var topo = selTopo.value;
      var B = Number(slBatch.value);
      var K = Number(slDraft.value);
      var gamma = Number(slGamma.value);

      document.getElementById("val-bpw").textContent = bpw.toFixed(2) + " bpw";
      document.getElementById("val-topo").textContent = topo === "tp4" ? "TP=4" : (topo === "dp2tp2" ? "DP=2×TP=2" : "DP=4");
      document.getElementById("val-batch").textContent = String(B);
      document.getElementById("val-draft").textContent = String(K);
      document.getElementById("val-gamma").textContent = gamma.toFixed(2);

      // Physics model grounded in Muse-Glimmer-1.5-30B (26.51B non-embed) on QB2
      var diesPerReq = topo === "tp4" ? 4 : (topo === "dp2tp2" ? 2 : 1);
      var bwEff = 430 * diesPerReq; // GB/s sustained
      var peakTf = 324 * diesPerReq; // HiFi2 TFLOPS (324 TF/die -> 1,296 TF @ 4 dies)
      var M = B * K;
      var ai = (16 * M) / bpw;
      var aiRidge = (peakTf * 1000) / bwEff;
      var mRidge = (bpw * aiRidge) / 16;

      var weightsGbPerDie = (26.51 * (bpw / 8)) / diesPerReq;
      var tDramMs = (weightsGbPerDie / 430) * 1000;
      var tArMs = topo === "tp4" ? 2.4 : (topo === "dp2tp2" ? 1.4 : 0.0);
      var tComputeOverhead = Math.max(0, (M - mRidge) * 0.09);
      var tStepMs = tDramMs + tArMs + 1.9 + tComputeOverhead;
      var tau = (1 - Math.pow(gamma, K + 1)) / (1 - gamma);
      var tpsUser = (1000 * tau) / tStepMs;
      var tpsAgg = tpsUser * B * (4 / diesPerReq);

      // Draw light scientific log-log Roofline plot (matches qwen4-1m SVG style)
      rfCtx.fillStyle = "#FFFFFF";
      rfCtx.fillRect(0, 0, W, H);
      var pad = { l: 54, r: 20, t: 22, b: 38 };
      var pw = W - pad.l - pad.r;
      var ph = H - pad.t - pad.b;

      var xMin = 0, xMax = 3.2; // log10(AI): 1 .. 1585
      var yMin = 0.5, yMax = 3.3; // log10(TFLOPS): 3.16 .. 2000

      function tx(aiVal) {
        var lv = Math.log10(Math.max(1, aiVal));
        return pad.l + ((lv - xMin) / (xMax - xMin)) * pw;
      }
      function ty(tfVal) {
        var lv = Math.log10(Math.max(3.2, tfVal));
        return pad.t + ph - ((lv - yMin) / (yMax - yMin)) * ph;
      }

      // Grid lines
      rfCtx.strokeStyle = "#E3E9F0";
      rfCtx.lineWidth = 1;
      [1, 10, 100, 1000].forEach(function (v) {
        var x = tx(v);
        rfCtx.beginPath(); rfCtx.moveTo(x, pad.t); rfCtx.lineTo(x, pad.t + ph); rfCtx.stroke();
        rfCtx.fillStyle = "#475467"; rfCtx.font = "500 10px " + FONT_MONO;
        rfCtx.fillText(String(v), x - 8, pad.t + ph + 16);
      });
      [10, 100, 1000].forEach(function (v) {
        var y = ty(v);
        rfCtx.beginPath(); rfCtx.moveTo(pad.l, y); rfCtx.lineTo(pad.l + pw, y); rfCtx.stroke();
        rfCtx.fillStyle = "#475467"; rfCtx.font = "500 10px " + FONT_MONO;
        rfCtx.fillText(v + " TF", 6, y + 3);
      });

      // Roofline curve
      rfCtx.strokeStyle = "#0052CC";
      rfCtx.lineWidth = 2.5;
      rfCtx.beginPath();
      for (var i = 0; i <= 120; i++) {
        var lv = xMin + (i / 120) * (xMax - xMin);
        var a = Math.pow(10, lv);
        var p = Math.min(peakTf, (a * bwEff) / 1000);
        var px = tx(a), py = ty(p);
        if (i === 0) rfCtx.moveTo(px, py); else rfCtx.lineTo(px, py);
      }
      rfCtx.stroke();

      // Ridge dashed line
      var rx = tx(aiRidge);
      rfCtx.setLineDash([4, 4]);
      rfCtx.strokeStyle = "#5F738C";
      rfCtx.lineWidth = 1.2;
      rfCtx.beginPath(); rfCtx.moveTo(rx, pad.t); rfCtx.lineTo(rx, pad.t + ph); rfCtx.stroke();
      rfCtx.setLineDash([]);
      rfCtx.fillStyle = "#2D3F54"; rfCtx.font = "600 10px " + FONT_MONO;
      rfCtx.fillText("M_ridge≈" + Math.round(mRidge), Math.min(rx + 4, W - 92), pad.t + 14);

      // Verified QB2 measured markers (Muse orig_rco_hq & orig_bfp4) with disjoint offsets
      var markers = [
        { lbl: "orig_rco_hq", ai: (16 * 48) / 5.9, col: "#B26A00", dx: -74, dy: -10 },
        { lbl: "orig_bfp4",   ai: (16 * 48) / 4.5, col: "#0E7C5B", dx: 8,   dy: 14 }
      ];
      markers.forEach(function (mk) {
        var mp = Math.min(peakTf, (mk.ai * bwEff) / 1000);
        var mx = tx(mk.ai), my = ty(mp);
        rfCtx.fillStyle = mk.col;
        rfCtx.beginPath(); rfCtx.arc(mx, my, 4.5, 0, Math.PI * 2); rfCtx.fill();
        rfCtx.font = "600 9.5px " + FONT_MONO;
        rfCtx.fillText(mk.lbl, mx + mk.dx, my + mk.dy);
      });

      // Live operating point
      var curP = Math.min(peakTf, (ai * bwEff) / 1000);
      var ox = tx(ai), oy = ty(curP);
      rfCtx.fillStyle = "rgba(0,82,204,0.18)";
      rfCtx.beginPath(); rfCtx.arc(ox, oy, 11, 0, Math.PI * 2); rfCtx.fill();
      rfCtx.fillStyle = "#0052CC";
      rfCtx.beginPath(); rfCtx.arc(ox, oy, 5, 0, Math.PI * 2); rfCtx.fill();

      // Axis caption
      rfCtx.fillStyle = "#475467"; rfCtx.font = "500 10px " + FONT_MONO;
      rfCtx.fillText("Arithmetic Intensity I(M) = 16M / b_eff  [FLOPs/Byte]", pad.l + 96, H - 6);

      // Update readout cells & KaTeX
      var d = getLangDict().math.readout;
      var readoutEl = document.getElementById("roofline-readout");
      readoutEl.innerHTML =
        '<div class="readout-cell"><span>' + d.ai + '</span><strong>' + ai.toFixed(1) + ' (' + (M <= mRidge ? 'BW-Bound' : 'Compute') + ')</strong></div>' +
        '<div class="readout-cell"><span>' + d.step + '</span><strong>' + tStepMs.toFixed(1) + ' ms (τ=' + tau.toFixed(1) + ')</strong></div>' +
        '<div class="readout-cell"><span>' + d.tpsUser + '</span><strong>' + Math.round(tpsUser) + ' / ' + Math.round(tpsAgg) + ' t/s</strong></div>';

      renderTex(
        document.getElementById("roofline-formula"),
        "I(" + M + ") = \\frac{16\\cdot " + M + "}{" + bpw.toFixed(2) + "} = " + ai.toFixed(1) + ",\\quad \\text{TPS}_{\\text{user}} = \\frac{1000\\cdot " + tau.toFixed(2) + "}{" + tStepMs.toFixed(1) + "} \\approx " + Math.round(tpsUser) + "\\text{ tok/s}"
      );
    }

    function drawIndexer() {
      var W = 580, H = 300;
      setupCanvas(ixCanvas, ixCtx, W, H);
      var cIdx = Number(slCtx.value);
      document.getElementById("val-ctx").textContent = CTX_LABELS[cIdx] + " (" + CTX_TOKENS[cIdx].toLocaleString() + ")";

      ixCtx.fillStyle = "#FFFFFF";
      ixCtx.fillRect(0, 0, W, H);
      var pad = { l: 54, r: 20, t: 22, b: 36 };
      var pw = W - pad.l - pad.r;
      var ph = H - pad.t - pad.b;

      var yMin = -1.5, yMax = 3.85; // log10(sec): 0.03s .. 7000s
      function tx(idx) { return pad.l + (idx / (CTX_LABELS.length - 1)) * pw; }
      function ty(sec) {
        var lv = Math.log10(Math.max(0.035, sec));
        return pad.t + ph - ((lv - yMin) / (yMax - yMin)) * ph;
      }

      // Grid
      ixCtx.strokeStyle = "#E3E9F0";
      ixCtx.lineWidth = 1;
      [0.1, 1, 10, 100, 1000].forEach(function (s) {
        var y = ty(s);
        ixCtx.beginPath(); ixCtx.moveTo(pad.l, y); ixCtx.lineTo(pad.l + pw, y); ixCtx.stroke();
        ixCtx.fillStyle = "#475467"; ixCtx.font = "500 10px " + FONT_MONO;
        ixCtx.fillText(s < 1 ? (s * 1000) + "ms" : s + "s", 6, y + 3);
      });
      CTX_LABELS.forEach(function (lbl, idx) {
        var x = tx(idx);
        ixCtx.beginPath(); ixCtx.moveTo(x, pad.t); ixCtx.lineTo(x, pad.t + ph); ixCtx.stroke();
        ixCtx.fillStyle = idx === cIdx ? "#0052CC" : "#475467";
        ixCtx.font = (idx === cIdx ? "700 " : "500 ") + "10px " + FONT_MONO;
        ixCtx.fillText(lbl, x - 10, pad.t + ph + 16);
      });

      // Vertical cursor line
      ixCtx.strokeStyle = "rgba(0,82,204,0.35)";
      ixCtx.setLineDash([3, 3]);
      ixCtx.beginPath(); ixCtx.moveTo(tx(cIdx), pad.t); ixCtx.lineTo(tx(cIdx), pad.t + ph); ixCtx.stroke();
      ixCtx.setLineDash([]);

      // Plot enabled curves
      Object.keys(CURVES).forEach(function (key) {
        if (!visibleCurves[key]) return;
        var c = CURVES[key];
        ixCtx.strokeStyle = c.color;
        ixCtx.lineWidth = 2.2;
        ixCtx.beginPath();
        c.vals.forEach(function (v, idx) {
          var x = tx(idx), y = ty(v);
          if (idx === 0) ixCtx.moveTo(x, y); else ixCtx.lineTo(x, y);
        });
        ixCtx.stroke();

        // Highlight point at selected context length
        var vx = tx(cIdx), vy = ty(c.vals[cIdx]);
        ixCtx.fillStyle = c.color;
        ixCtx.beginPath(); ixCtx.arc(vx, vy, 4.5, 0, Math.PI * 2); ixCtx.fill();
      });

      var cpuV = CURVES.cpu.vals[cIdx];
      var m12V = CURVES.m12.vals[cIdx];
      var qwenV = CURVES.qwen.vals[cIdx];
      var warmV = CURVES.warm.vals[cIdx];
      var d = getLangDict().math.readout;

      document.getElementById("indexer-readout").innerHTML =
        '<div class="readout-cell"><span>DS M12 / Qwen4</span><strong>' + m12V.toFixed(1) + 's / ' + qwenV.toFixed(2) + 's</strong></div>' +
        '<div class="readout-cell"><span>' + d.warm + '</span><strong>' + (warmV < 1 ? Math.round(warmV * 1000) + ' ms' : warmV.toFixed(2) + ' s') + '</strong></div>' +
        '<div class="readout-cell"><span>' + d.speedup + '</span><strong>' + (cpuV / m12V).toFixed(1) + '× / ' + Math.round(cpuV / warmV).toLocaleString() + '×</strong></div>';

      renderTex(
        document.getElementById("indexer-formula"),
        "\\text{TTFT}_{\\text{warm}} = T_{\\text{enc}} + T_{\\text{restore}}(T_{\\text{hit}}) + T_{\\text{pf}}(\\Delta T) = " + (warmV < 1 ? Math.round(warmV * 1000) + "\\text{ ms}" : warmV.toFixed(2) + "\\text{ s}")
      );
    }

    [slBpw, selTopo, slBatch, slDraft, slGamma].forEach(function (el) {
      el.addEventListener("input", drawRoofline);
      el.addEventListener("change", drawRoofline);
    });
    slCtx.addEventListener("input", drawIndexer);

    var toggleWrap = document.getElementById("indexer-toggles");
    if (toggleWrap) {
      toggleWrap.addEventListener("click", function (e) {
        var btn = e.target.closest(".toggle-chip");
        if (!btn) return;
        var k = btn.getAttribute("data-curve");
        visibleCurves[k] = !visibleCurves[k];
        btn.setAttribute("aria-pressed", String(visibleCurves[k]));
        drawIndexer();
      });
    }

    function refresh() {
      drawRoofline();
      drawIndexer();
    }

    return { refresh: refresh, renderTex: renderTex };
  };
})();
