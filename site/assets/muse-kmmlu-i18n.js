/* Bilingual EN / KO i18n controller for Muse-Glimmer-1.5-30B KMMLU Report */
(function () {
  "use strict";

  var TITLE_KO = "Muse-Glimmer-1.5-30B Zero-PCIe QB2 종합 벤치마크 리포트";
  var TITLE_EN = "Muse-Glimmer-1.5-30B Zero-PCIe QB2 Comprehensive Benchmark Report";

  // Exact trimmed Korean innerHTML -> English innerHTML map (lossless toggle via snapshot)
  var HTML_MAP = {
    "본문으로 건너뛰기": "Skip to content",
    "Muse KMMLU 리포트": "Muse KMMLU Report",
    "요약 및 핵심 지표": "Summary & Key Metrics",
    "1. 3-Way + A/B 정밀도 요약": "1. 3-Way + A/B Precision Summary",
    "2–3. 정확도 및 속도 비교": "2–3. Accuracy & Speed Comparison",
    "4. 4대 도메인별 비교": "4. Four-Domain Comparison",
    "5. 한국어 실사용 &amp; 0-VRAM 비전": "5. Korean Workloads &amp; 0-VRAM Vision",
    "6. 전체 45과목 상세 성적표": "6. Full 45-Subject Breakdown",
    "검증 대상 프리셋": "Verified Preset",
    "Muse-Glimmer-1.5-30B Zero-PCIe QB2 종합 벤치마크 리포트": "Muse-Glimmer-1.5-30B Zero-PCIe QB2 Comprehensive Benchmark Report",
    "<strong>하드웨어</strong> 4× Blackhole P300c (480 Tensix · 8-Link ETH Ring)": "<strong>Hardware</strong> 4× Blackhole P300c (480 Tensix · 8-Link ETH Ring)",
    "<strong>비교군</strong> Original BF16 직접 패킹 (bfp4 · rco_hq · lmbfp8 · bf16)": "<strong>Presets</strong> Direct Original BF16 Packing (bfp4 · rco_hq · lmbfp8 · bf16)",
    "<strong>검증 규모</strong> 21,762문항+ 실제 칩 무오류 · 0/480 Canary · 0 ETH Retrains": "<strong>Scope</strong> 21,762+ Silicon Prompts · 0/480 Canaries · 0 ETH Retrains",
    "원본 BF16 가중치에서 이중 양자화 없이 직접 패킹한 Zero-PCIe 베어메탈 프리셋 4종의 KMMLU(45과목), KMMLU-HARD(전 문항), 한국어 실사용 워크로드 및 0-VRAM CPU 비전 실측 결과입니다.":
      "Live silicon evaluation of four Zero-PCIe bare-metal presets packed directly from original BF16 weights with zero double-quantization across 45-subject KMMLU, full KMMLU-HARD, Korean production workloads, and 0-VRAM CPU vision.",

    // KPI metric strip
    "KMMLU CoT (45과목)": "KMMLU CoT (45 Subj)",
    "orig_rco_hq · 609.6s (1위)": "orig_rco_hq · 609.6s (#1)",
    "BF16 1위 · RCO 66.67%": "BF16 #1 · RCO 66.67%",
    "Batch=2 피크 속도": "Batch=2 Peak Speed",
    "tok/s (bfp4) · RCO 809.5": "tok/s (bfp4) · RCO 809.5",
    "0-VRAM CPU 비전": "0-VRAM CPU Vision",
    "4/4 PASS · 0 MiB GDDR6": "4/4 PASS · 0 MiB GDDR6",
    "칩 안정성": "Silicon Health",
    "스택 오류 0 · 44~53°C": "0 Stack Errors · 44–53°C",

    // Section 1
    "1. Original BF16 기반 3-Way + A/B 정밀도 비교 요약": "1. Original BF16 3-Way + A/B Precision Summary",
    "프리셋 (원본 BF16 직접 패킹)": "Preset (Direct BF16 Pack)",
    "가중치 구성 (0-cycle HW UNPACR)": "Weight Layout (0-cycle HW UNPACR)",
    "칩당 용량": "Size / Die",
    "CoT 실효 속도": "CoT Effective",
    "한국어 JSON B=2": "Korean JSON B=2",
    "전 레이어 BFP4_b + K/V BFP8_b": "All layers BFP4_b + K/V BFP8_b",
    "ISTA-DASLab RCO 상위 159런 BFP8_b + 하위 215런 BFP4_b + DFlash BFP8": "ISTA-DASLab RCO Top-159 runs BFP8_b + Bottom-215 BFP4_b + DFlash BFP8",
    "orig_rco_hq + lm_head 10개 샤드 BFP8_b 상향 (KO_20 16/20 · 파싱 100%)": "orig_rco_hq + lm_head 10 shards promoted to BFP8_b (KO_20 16/20 · 100% parse)",
    "<strong>orig_bf16 (원본 BF16)</strong>": "<strong>orig_bf16 (RAW BF16)</strong>",
    "전체 52레이어 312런 원본 BF16 + K/V BFP8 + DFlash BF16": "All 52 layers (312 runs) RAW BF16 + K/V BFP8 + DFlash BF16",
    "<strong>핵심 발견 (원본 BF16 → GSQ-RCO 패키징):</strong> 원본 BF16에서 ISTA-DASLab GSQ-RCO 민감도 맵 상위 159개 런만 0-사이클 HW <code>BFP8_b</code>로 올리고 나머지를 <code>BFP4_b</code>로 패킹한 <strong><code>orig_rco_hq</code> (5.51 GB/칩)</strong>는 원본 BF16(14.15 GB/칩) 대비 메모리를 <strong>2.57배 줄이고 속도를 1.5–1.6배 높이면서도</strong> <strong>KMMLU CoT 77.78% (전체 1위 · 최단 609.6초)</strong>와 <strong>KMMLU-HARD CoT 66.67% (STEM 76.32% 1위)</strong>를 달성했습니다.":
      "<strong>Key Finding (Original BF16 → GSQ-RCO Packing):</strong> Promoting only the top 159 sensitivity-ranked runs from original BF16 to 0-cycle HW <code>BFP8_b</code> while keeping the remaining runs in <code>BFP4_b</code> gives <strong><code>orig_rco_hq</code> (5.51 GB/die)</strong>: <strong>2.57× smaller memory and 1.5–1.6× higher throughput</strong> than raw BF16 (14.15 GB/die), while achieving <strong>77.78% KMMLU CoT (#1 overall, fastest 609.6 s)</strong> and <strong>66.67% KMMLU-HARD CoT (#1 STEM 76.32%)</strong>.",

    // Section 2-3
    "2–3. KMMLU 정확도 및 한국어·CoT 실측 추론 속도 비교": "2–3. KMMLU Accuracy & Live Silicon Inference Speed",
    "KMMLU &amp; KMMLU-HARD 정확도 (45과목 Macro Avg)": "KMMLU &amp; KMMLU-HARD Accuracy (45-Subject Macro Avg)",
    "한국어 &amp; CoT 실측 추론 속도 (Live :8010 HTTP)": "Korean &amp; CoT Silicon Throughput (Live :8010 HTTP)",
    "KMMLU Direct (45과목 · 2,250문항)": "KMMLU Direct (45 Subjects · 2,250 Qs)",
    "orig_bfp4 (4.20 GB/칩)": "orig_bfp4 (4.20 GB/die)",
    "orig_rco_hq (GSQ-RCO · 5.51 GB/칩)": "orig_rco_hq (GSQ-RCO · 5.51 GB/die)",
    "orig_bf16 (RAW BF16 · 14.15 GB/칩)": "orig_bf16 (RAW BF16 · 14.15 GB/die)",
    "KMMLU Native CoT low=8 (45과목 · 450문항)": "KMMLU Native CoT low=8 (45 Subjects · 450 Qs)",
    "orig_rco_hq (609.6s · 최단/최고 🏆)": "orig_rco_hq (609.6s · Fastest &amp; #1)",
    "KMMLU-HARD Direct (45과목 · 4,104 전 문항)": "KMMLU-HARD Direct (45 Subjects · All 4,104 Qs)",
    "KMMLU-HARD Native CoT low=8 (45과목 · 450문항)": "KMMLU-HARD Native CoT low=8 (45 Subjects · 450 Qs)",
    "orig_rco_hq (703.7s · 최단 🏆)": "orig_rco_hq (703.7s · Fastest)",
    "orig_bf16 (1045.3s · 최고 🏆)": "orig_bf16 (1045.3s · #1)",
    "한국어 JSON 편집 · 단일 PLD (KO-5)": "Korean JSON Edit · Single PLD (KO-5)",
    "한국어 JSON 편집 × 2 · Batch=2 순수 디코드 (B2-KO-3)": "Korean JSON Edit × 2 · Batch=2 Pure Decode (B2-KO-3)",
    "KMMLU CoT Batch=2 실효 추론 속도": "KMMLU CoT Batch=2 Effective Speed",
    "한국어 수학·코딩 단일 디코드 평균 (KO-2, KO-3)": "Korean Math &amp; Coding Single-User Avg (KO-2, KO-3)",

    // Section 4
    "4. 공식 4대 도메인별 3-Way 비교 (Direct &amp; Native CoT low=8)": "4. Official 4-Domain 3-Way Breakdown (Direct &amp; Native CoT low=8)",
    "도메인": "Domain",

    // Section 5
    "5. 한국어 실사용 벤치마크 &amp; 0-VRAM 멀티모달 비전 결과": "5. Practical Korean Workloads &amp; 0-VRAM Multimodal Vision",
    "한국어 워크로드": "Korean Workload",
    "한국어 기술 설명 (SSE 스트리밍)": "Korean Technical Explanation (SSE Streaming)",
    "한국어 수학·논리 추론": "Korean Math &amp; Logical Reasoning",
    "한국어 지시 Python 코딩": "Korean-Instructed Python Coding",
    "영→한 기술 번역 + 3줄 요약": "EN→KO Technical Translation + 3-Line Summary",
    "한국어 JSON 운영 설정 편집 (PLD)": "Korean JSON Ops Config Edit (PLD)",
    "한국어 DB 설명 + C++20 코딩 동시 (Batch=2)": "Korean DB Explanation + C++20 Coding Concurrent (Batch=2)",
    "한국어 알고리즘 + REST API 명세표 동시 (Batch=2)": "Korean Algorithm + REST API Spec Concurrent (Batch=2)",
    "한국어 JSON 운영 설정 편집 × 2 (PLD) (Batch=2)": "Korean JSON Ops Config Edit × 2 (PLD) (Batch=2)",
    "멀티모달 비전 검증 항목 (0 MiB GDDR6)": "Multimodal Vision Verification (0 MiB GDDR6)",
    "상태": "Status",
    "VISION-1 (560×392 도형 3종 + OCR <code>QB2-7491</code>)": "VISION-1 (560×392 3 Shapes + OCR <code>QB2-7491</code>)",
    "VISION-2 (동일 이미지 멀티턴 한국어 질의 · LRU 캐시)": "VISION-2 (Same-Image Multi-Turn Korean Query · LRU Cache)",
    "VISION-3 (단일 턴 이미지 2장 동시 판독 <code>QB2-7491</code> + <code>STAR-88</code>)": "VISION-3 (Single-Turn Dual-Image Read <code>QB2-7491</code> + <code>STAR-88</code>)",
    "TEXT-ONLY 회귀 없음 (<code>19 + 23 = 42</code>)": "TEXT-ONLY Non-Regression (<code>19 + 23 = 42</code>)",

    // Section 6
    "6. 전체 45개 과목 KMMLU &amp; KMMLU-HARD 상세 성적표 (검색 · 도메인 필터)": "6. Full 45-Subject KMMLU &amp; KMMLU-HARD Matrix (Search &amp; Filter)",
    "과목 (45 Subjects)": "Subject (45 Subjects)",
    "전체 도메인 (45과목)": "All Domains (45 Subjects)",
    "STEM (19과목)": "STEM (19 Subjects)",
    "Applied Science (11과목)": "Applied Science (11 Subjects)",
    "HUMSS (12과목)": "HUMSS (12 Subjects)",
    "Other (3과목)": "Other (3 Subjects)"
  };

  function norm(s) {
    return s.replace(/\s+/g, " ").trim();
  }

  var snapshots = [];
  var nodes = document.querySelectorAll(
    ".skip-link, .toc-title, .toc a, .toc-meta strong, h1, h2, h3, .doc-meta-line span, .prose-wide, " +
    ".metric-label, .metric-sub, th, td, .callout p, .bar-label, .bar-sname, #domFilter option"
  );
  nodes.forEach(function (el) {
    var raw = norm(el.innerHTML);
    if (HTML_MAP[raw]) {
      snapshots.push({ el: el, ko: el.innerHTML, en: HTML_MAP[raw] });
    }
  });

  var currentLang = "ko";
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

  var sBox = document.getElementById("searchBox");
  var dSel = document.getElementById("domFilter");
  var cnt = document.getElementById("rowCount");
  var rows = Array.from(document.querySelectorAll("#subjTable tbody tr"));

  function updateRowCount() {
    var vis = 0;
    for (var i = 0; i < rows.length; i++) {
      if (rows[i].style.display !== "none") vis++;
    }
    if (cnt) {
      cnt.textContent = currentLang === "en"
        ? (vis + " / " + rows.length + " subjects shown")
        : (vis + " / " + rows.length + " 과목 표시");
    }
  }

  function applyLang(lang, persist) {
    currentLang = lang === "en" ? "en" : "ko";
    document.documentElement.lang = currentLang;
    document.title = currentLang === "en" ? TITLE_EN : TITLE_KO;
    if (persist) {
      try { localStorage.setItem("qb2_lang", currentLang); } catch (e) {}
    }

    document.querySelectorAll(".lang-btn[data-lang]").forEach(function (btn) {
      btn.setAttribute("aria-pressed", btn.getAttribute("data-lang") === currentLang ? "true" : "false");
    });

    snapshots.forEach(function (item) {
      item.el.innerHTML = currentLang === "en" ? item.en : item.ko;
    });

    if (sBox) {
      sBox.placeholder = currentLang === "en"
        ? "Search subject (e.g. math, computer, law, korean)..."
        : "과목명 검색 (예: math, computer, law, korean)...";
    }
    updateRowCount();
  }

  if (sBox) sBox.addEventListener("input", function () { setTimeout(updateRowCount, 0); });
  if (dSel) dSel.addEventListener("change", function () { setTimeout(updateRowCount, 0); });

  document.querySelectorAll(".lang-btn[data-lang]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      applyLang(btn.getAttribute("data-lang"), true);
    });
  });

  applyLang(resolveInitialLang(), false);
})();
