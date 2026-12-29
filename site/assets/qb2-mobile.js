/* Shared Shell, Hub-and-Spoke Wayfinding, Theme Sync & Mobile Controller for QB2 Pages
 * Follows Apple HIG, Google Material Design 3, and Microsoft Fluent 2 Hub-and-Spoke guidelines:
 * - Global topbar holds fixed site-wide destinations only (zero model tabs, zero dropdowns)
 * - Breadcrumb + always-visible right-TOC series list + bottom Prev/Next (.post-nav) driven by window.QB2_SUITE
 * - Light / Dark mode toggle synced via localStorage("color-scheme")
 * - Topbar scroll reading progress bar (.scroll-progress)
 * - Collapsible Mobile TOC (sections + series), SVG lightbox, live simulator fullscreen toggle, table swipe hints
 */
(function () {
  "use strict";

  var THEME_KEY = "color-scheme";

  var LABELS = {
    en: {
      home: "Home",
      notes: "Articles",
      projects: "Projects",
      principles: "Principles",
      suite: "QuietBox 2",
      tocTitle: "On this page",
      seriesTitle: "QuietBox 2 Series",
      prev: "Previous",
      next: "Next",
      allNotes: "Browse all articles",
      loopTitle: "Explore the Overtimeworks Ecosystem",
      loopDesc: "Try the live games, hardware R&D, and AI products built alongside these engineering reports.",
      loopCards: [
        { id: "oddbout", eyebrow: "Web & iOS Games", title: "ODDBOUT", desc: "Instant WebGPU ray-traced games (RATTLER, Tori), Legendary Forge, and Pudding Escape.", cta: "Play now ↗", href: "https://oddbout.com/home/en/" },
        { id: "lab", eyebrow: "Hardware R&D", title: "Overtimeworks Lab", desc: "Industrial 24/7 closed-loop regulation and conformal PCB design in GeckoApartment.", cta: "Explore Lab ↗", href: "https://lab.overtimeworks.kr/en/" },
        { id: "overtimeworks", eyebrow: "AI Products", title: "Overtimeworks", desc: "Try Oddbout Studio SNS automation and distraction-free Oddbout Study.", cta: "View products ↗", href: "https://overtimeworks.kr/en/" }
      ],
      zoomHint: "Tap diagram to zoom",
      close: "Close",
      expand: "Expand ⤢",
      collapse: "Exit ✕",
      swipe: "Swipe table horizontally →",
      themeLabel: "Toggle light or dark theme"
    },
    ko: {
      home: "홈",
      notes: "기술 노트",
      projects: "프로젝트",
      principles: "설계 원칙",
      suite: "QuietBox 2",
      tocTitle: "목차",
      seriesTitle: "QuietBox 2 시리즈",
      prev: "이전 리포트",
      next: "다음 리포트",
      allNotes: "모든 기술 노트 보기",
      loopTitle: "Overtimeworks 생태계 · 바로 체험하기",
      loopDesc: "이 기술 리포트와 함께 만들고 있는 웹·iOS 게임, 하드웨어 R&D, AI 자동화 제품을 바로 확인해 보세요.",
      loopCards: [
        { id: "oddbout", eyebrow: "웹 · iOS 게임", title: "ODDBOUT", desc: "WebGPU 레이트레이싱(RATTLER·토리), 머지 대장간, 푸딩 탈출 무료 플레이.", cta: "바로 플레이 ↗", href: "https://oddbout.com/" },
        { id: "lab", eyebrow: "하드웨어 R&D", title: "Overtimeworks Lab", desc: "24/7 산업용 폐루프 제어와 방습 PCB를 적용한 GeckoApartment 스마트 모듈.", cta: "하드웨어 보기 ↗", href: "https://lab.overtimeworks.kr/" },
        { id: "overtimeworks", eyebrow: "AI 소프트웨어 제품", title: "Overtimeworks", desc: "SNS 자동화 Oddbout Studio와 딴짓 0% 자기주도 학습 Oddbout Study 무료 체험.", cta: "제품 둘러보기 ↗", href: "https://overtimeworks.kr/" }
      ],
      zoomHint: "다이어그램 탭하여 확대",
      close: "닫기",
      expand: "전체 화면 ⤢",
      collapse: "닫기 ✕",
      swipe: "표를 좌우로 밀어 보기 →",
      themeLabel: "라이트·다크 모드 전환"
    },
    ja: {
      home: "ホーム",
      notes: "技術ノート",
      projects: "プロジェクト",
      principles: "設計原則",
      suite: "QuietBox 2",
      tocTitle: "目次",
      seriesTitle: "QuietBox 2 シリーズ",
      prev: "前のレポート",
      next: "次のレポート",
      allNotes: "すべての技術ノート",
      zoomHint: "タップして図を拡大",
      close: "閉じる",
      expand: "拡大 ⤢",
      collapse: "閉じる ✕",
      swipe: "表を横にスクロール →",
      themeLabel: "テーマ切替"
    },
    zh: {
      home: "首页",
      notes: "技术笔记",
      projects: "项目",
      principles: "设计原则",
      suite: "QuietBox 2",
      tocTitle: "目录",
      seriesTitle: "QuietBox 2 系列",
      prev: "上一篇报告",
      next: "下一篇报告",
      allNotes: "查看全部技术笔记",
      zoomHint: "点击图表放大查看",
      close: "关闭",
      expand: "全屏放大 ⤢",
      collapse: "关闭 ✕",
      swipe: "左右滑动查看表格 →",
      themeLabel: "切换明暗主题"
    }
  };

  function getLangCode() {
    return (document.documentElement.lang || "en").toLowerCase().slice(0, 2);
  }

  function getLabels() {
    return LABELS[getLangCode()] || LABELS.en;
  }

  function getParentBaseUrl() {
    return getLangCode() === "ko"
      ? "https://tech.overtimeworks.kr/"
      : "https://tech.overtimeworks.kr/en/";
  }

  function getSuiteList() {
    return Array.isArray(window.QB2_SUITE) ? window.QB2_SUITE : [];
  }

  function getCurrentFile() {
    var seg = (window.location.pathname || "").split("/").filter(Boolean).pop() || "index.html";
    if (seg === "qb2") return "index.html";
    if (seg.indexOf(".") === -1) return seg + ".html";
    return seg;
  }

  function getCurrentItemIndex(suite) {
    var cur = getCurrentFile().toLowerCase();
    for (var i = 0; i < suite.length; i++) {
      if ((suite[i].file || "").toLowerCase() === cur) return i;
    }
    return 0;
  }

  function itemShortTitle(item) {
    var lc = getLangCode();
    if (item.shortTitle && item.shortTitle[lc]) return item.shortTitle[lc];
    if (item.shortTitle && item.shortTitle.en) return item.shortTitle.en;
    return item.id || item.file;
  }

  function itemFullTitle(item) {
    var lc = getLangCode();
    if (item.title && item.title[lc]) return item.title[lc];
    if (item.title && item.title.en) return item.title.en;
    return itemShortTitle(item);
  }

  function itemHref(item) {
    var lc = getLangCode();
    var langParam = lc === "ko" ? "ko" : (item.isHub ? lc : "en");
    return "./" + item.file + "?lang=" + langParam;
  }

  /* 1. Light / Dark Theme Toggle (Shared with tech.overtimeworks.kr) */
  function getSystemScheme() {
    return window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches
      ? "dark"
      : "light";
  }

  function getStoredScheme() {
    try {
      var val = localStorage.getItem(THEME_KEY);
      return val === "light" || val === "dark" ? val : null;
    } catch (e) {
      return null;
    }
  }

  function applySchemeMeta(scheme) {
    var meta = document.querySelector('meta[name="color-scheme"]');
    if (!meta) {
      meta = document.createElement("meta");
      meta.setAttribute("name", "color-scheme");
      document.head.appendChild(meta);
    }
    meta.setAttribute("content", scheme || "light dark");
  }

  var themeBtnEl = null;

  function initThemeToggle() {
    var stored = getStoredScheme();
    if (stored) applySchemeMeta(stored);

    var actions = document.querySelector(".top-actions");
    if (!actions || document.getElementById("qb2-theme-toggle")) return;

    themeBtnEl = document.createElement("button");
    themeBtnEl.type = "button";
    themeBtnEl.id = "qb2-theme-toggle";
    themeBtnEl.className = "qb2-theme-toggle";
    themeBtnEl.setAttribute("aria-label", getLabels().themeLabel);
    themeBtnEl.innerHTML =
      '<span class="icon-moon" aria-hidden="true"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg></span>' +
      '<span class="icon-sun" aria-hidden="true"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"/></svg></span>';

    themeBtnEl.addEventListener("click", function () {
      var curStored = getStoredScheme();
      var system = getSystemScheme();
      var rendered = curStored || system;
      var target = rendered === "dark" ? "light" : "dark";
      try {
        if (target === system) {
          localStorage.removeItem(THEME_KEY);
          applySchemeMeta(null);
        } else {
          localStorage.setItem(THEME_KEY, target);
          applySchemeMeta(target);
        }
      } catch (e) {
        applySchemeMeta(target === system ? null : target);
      }
    });

    window.addEventListener("storage", function (ev) {
      if (ev.key === THEME_KEY) applySchemeMeta(getStoredScheme());
    });

    var ghLink = actions.querySelector(".top-gh");
    if (ghLink) {
      actions.insertBefore(themeBtnEl, ghLink);
    } else {
      actions.appendChild(themeBtnEl);
    }
  }

  /* 2. Topbar Scroll Progress Bar */
  function initScrollProgress() {
    var topbar = document.getElementById("topbar");
    if (!topbar || topbar.querySelector(".scroll-progress")) return;
    var bar = document.createElement("span");
    bar.className = "scroll-progress";
    bar.setAttribute("aria-hidden", "true");
    topbar.appendChild(bar);

    var update = function () {
      var max = document.documentElement.scrollHeight - window.innerHeight;
      var ratio = max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0;
      bar.style.transform = "scaleX(" + ratio.toFixed(4) + ")";
    };
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update, { passive: true });
    update();
  }

  /* 3. Fixed Global Site Nav, Breadcrumb, Series Sidebar, Ecosystem Cards & Prev/Next */
  var breadcrumbEl = null;
  var tocSeriesEl = null;
  var loopBoxEl = null;
  var postNavEl = null;

  function withLoopUtm(baseUrl, campaign) {
    var sep = baseUrl.indexOf("?") === -1 ? "?" : "&";
    return baseUrl + sep + "utm_source=overtimeworks_tech&utm_medium=qb2_loop&utm_campaign=" + encodeURIComponent(campaign);
  }

  function trackGa4(eventName, params) {
    if (typeof window.gtag !== "function") return;
    var payload = {
      site_section: "qb2",
      page_lang: getLangCode(),
      page_path: window.location.pathname
    };
    if (params) {
      Object.keys(params).forEach(function (k) { payload[k] = params[k]; });
    }
    window.gtag("event", eventName, payload);
  }

  function syncGlobalNavAndLinks() {
    var L = getLabels();
    var base = getParentBaseUrl();
    var lc = getLangCode();
    var hubHref = "./index.html?lang=" + lc;

    document.querySelectorAll(".brand-parent").forEach(function (a) {
      if (a.getAttribute("data-brand-home") === "otw") {
        a.setAttribute("href", lc === "ko" ? "https://overtimeworks.kr/" : "https://overtimeworks.kr/en/");
      } else {
        a.setAttribute("href", base);
      }
    });
    document.querySelectorAll(".brand[data-brand-tech]").forEach(function (a) {
      a.setAttribute("href", base);
    });
    document.querySelectorAll('footer a[href^="https://tech.overtimeworks.kr/"]').forEach(function (a) {
      var href = a.getAttribute("href") || "";
      if (href === "https://tech.overtimeworks.kr/" || href === "https://tech.overtimeworks.kr/en/") {
        a.setAttribute("href", base);
      }
    });

    document.querySelectorAll(".top-nav a[data-site-nav]").forEach(function (a) {
      var key = a.getAttribute("data-site-nav");
      if (key === "articles") {
        a.textContent = L.notes;
        a.setAttribute("href", base + "#articles");
      } else if (key === "qb2") {
        a.textContent = L.suite;
        a.setAttribute("href", hubHref);
      } else if (key === "projects") {
        a.textContent = L.projects;
        a.setAttribute("href", base + "projects/");
      } else if (key === "principles") {
        a.textContent = L.principles;
        a.setAttribute("href", base + "#principles");
      }
    });

    if (themeBtnEl) {
      themeBtnEl.setAttribute("aria-label", L.themeLabel);
    }

    var suite = getSuiteList();
    var curIdx = getCurrentItemIndex(suite);
    var curItem = suite[curIdx] || null;

    /* Breadcrumb: Home / Articles / QuietBox 2 [/ Current Spoke] */
    if (breadcrumbEl) {
      var html =
        '<a href="' + base + '">' + L.home + "</a>" +
        '<span aria-hidden="true">/</span>' +
        '<a href="' + base + '#articles">' + L.notes + "</a>" +
        '<span aria-hidden="true">/</span>';
      if (curItem && !curItem.isHub) {
        html +=
          '<a href="' + hubHref + '">' + L.suite + "</a>" +
          '<span aria-hidden="true">/</span>' +
          '<span aria-current="page">' + itemShortTitle(curItem) + "</span>";
      } else {
        html += '<span aria-current="page">' + L.suite + "</span>";
      }
      breadcrumbEl.innerHTML = html;
    }

    /* Always-visible Series List inside right sticky .toc */
    if (tocSeriesEl && suite.length) {
      tocSeriesEl.innerHTML = "";
      var stitle = document.createElement("p");
      stitle.className = "toc-title";
      stitle.textContent = L.seriesTitle;
      tocSeriesEl.appendChild(stitle);
      var ul = document.createElement("ul");
      suite.forEach(function (item, idx) {
        var li = document.createElement("li");
        var a = document.createElement("a");
        a.href = itemHref(item);
        a.textContent = itemShortTitle(item);
        if (idx === curIdx) a.setAttribute("aria-current", "page");
        li.appendChild(a);
        ul.appendChild(li);
      });
      tocSeriesEl.appendChild(ul);
    }

    /* Post-Read 3-Card Ecosystem Box (matching tech.overtimeworks.kr/posts/*) */
    if (loopBoxEl) {
      var loopCards = L.loopCards || LABELS.en.loopCards;
      var campaign = (curItem && curItem.id) || getCurrentFile().replace(/\.html$/, "");
      loopBoxEl.setAttribute("aria-label", L.loopTitle || LABELS.en.loopTitle);
      loopBoxEl.innerHTML =
        '<p class="article-loop-title">' + (L.loopTitle || LABELS.en.loopTitle) + "</p>" +
        '<p class="article-loop-desc">' + (L.loopDesc || LABELS.en.loopDesc) + "</p>" +
        '<div class="loop-cards">' +
        loopCards.map(function (c) {
          return '<a class="loop-card" href="' + withLoopUtm(c.href, campaign) + '" target="_blank" rel="noopener noreferrer" data-track-group="qb2_loop" data-track-label="' + c.id + '">' +
            '<span class="loop-card-eyebrow">' + c.eyebrow + "</span>" +
            '<span class="loop-card-title">' + c.title + "</span>" +
            '<span class="loop-card-desc">' + c.desc + "</span>" +
            '<span class="loop-card-cta">' + c.cta + "</span>" +
            "</a>";
        }).join("") +
        "</div>";
    }

    /* Bottom Prev / Next .post-nav (matching tech.overtimeworks.kr/posts/*) */
    if (postNavEl && suite.length) {
      postNavEl.innerHTML = "";
      var prevItem = curIdx > 0 ? suite[curIdx - 1] : null;
      var nextItem = curIdx < suite.length - 1 ? suite[curIdx + 1] : null;

      var left = document.createElement("a");
      left.className = "post-nav-link";
      if (prevItem) {
        left.href = itemHref(prevItem);
        left.innerHTML =
          '<span class="post-nav-label">← ' + L.prev + "</span>" +
          '<span class="post-nav-title">' + itemFullTitle(prevItem) + "</span>";
      } else {
        left.href = base + "#articles";
        left.innerHTML =
          '<span class="post-nav-label">← ' + L.notes + "</span>" +
          '<span class="post-nav-title">' + L.allNotes + "</span>";
      }
      postNavEl.appendChild(left);

      if (nextItem) {
        var right = document.createElement("a");
        right.className = "post-nav-link";
        right.href = itemHref(nextItem);
        right.innerHTML =
          '<span class="post-nav-label">' + L.next + " →</span>" +
          '<span class="post-nav-title">' + itemFullTitle(nextItem) + "</span>";
        postNavEl.appendChild(right);
      } else {
        var backAll = document.createElement("a");
        backAll.className = "post-nav-link";
        backAll.href = base + "#articles";
        backAll.innerHTML =
          '<span class="post-nav-label">' + L.notes + " →</span>" +
          '<span class="post-nav-title">' + L.allNotes + "</span>";
        postNavEl.appendChild(backAll);
      }
    }
  }

  function initHubSpokeWayfinding() {
    var docHeader = document.querySelector(".doc .doc-header");
    if (docHeader && !docHeader.querySelector(".qb2-breadcrumb")) {
      breadcrumbEl = document.createElement("nav");
      breadcrumbEl.className = "qb2-breadcrumb";
      breadcrumbEl.setAttribute("aria-label", "Breadcrumb");
      docHeader.insertAdjacentElement("afterbegin", breadcrumbEl);
    }

    var tocAside = document.querySelector("aside.toc");
    if (tocAside && !tocAside.querySelector(".toc-series") && getSuiteList().length) {
      tocSeriesEl = document.createElement("div");
      tocSeriesEl.className = "toc-series";
      var tocMeta = tocAside.querySelector(".toc-meta");
      if (tocMeta) {
        tocAside.insertBefore(tocSeriesEl, tocMeta);
      } else {
        tocAside.appendChild(tocSeriesEl);
      }
    }

    var docMain = document.querySelector("main.doc");
    if (docMain && !docMain.querySelector(".article-loop-box")) {
      loopBoxEl = document.createElement("aside");
      loopBoxEl.className = "article-loop-box";
      docMain.appendChild(loopBoxEl);
    }
    if (docMain && !docMain.querySelector(".post-nav") && getSuiteList().length) {
      postNavEl = document.createElement("nav");
      postNavEl.className = "post-nav";
      postNavEl.setAttribute("aria-label", "Series navigation");
      docMain.appendChild(postNavEl);
    }

    syncGlobalNavAndLinks();
  }

  /* 4. Collapsible Mobile TOC (On-Page Sections + QuietBox 2 Series) */
  var mobileTocEl = null;
  var mobileTocSummary = null;
  var mobileTocList = null;
  var mobileSeriesLabel = null;
  var mobileSeriesList = null;

  function syncMobileToc() {
    var L = getLabels();
    var desktopTocList = document.querySelector(".toc > ul");
    if (!desktopTocList || !mobileTocList || !mobileTocSummary) return;
    mobileTocSummary.textContent = L.tocTitle + " · " + L.seriesTitle;
    mobileTocList.innerHTML = "";
    desktopTocList.querySelectorAll("a[href^='#']").forEach(function (a) {
      var li = document.createElement("li");
      var clone = document.createElement("a");
      clone.href = a.getAttribute("href");
      clone.textContent = a.textContent;
      clone.addEventListener("click", function () {
        if (mobileTocEl) mobileTocEl.open = false;
      });
      li.appendChild(clone);
      mobileTocList.appendChild(li);
    });

    var suite = getSuiteList();
    if (mobileSeriesLabel && mobileSeriesList && suite.length) {
      var curIdx = getCurrentItemIndex(suite);
      mobileSeriesLabel.textContent = L.seriesTitle;
      mobileSeriesList.innerHTML = "";
      suite.forEach(function (item, idx) {
        var li = document.createElement("li");
        var a = document.createElement("a");
        a.href = itemHref(item);
        a.textContent = itemShortTitle(item);
        if (idx === curIdx) a.setAttribute("aria-current", "page");
        li.appendChild(a);
        mobileSeriesList.appendChild(li);
      });
    }
  }

  function initMobileToc() {
    var desktopTocList = document.querySelector(".toc > ul");
    var docHeader = document.querySelector(".doc .doc-header");
    if (!desktopTocList || !docHeader) return;

    mobileTocEl = document.createElement("details");
    mobileTocEl.className = "mobile-toc";
    mobileTocSummary = document.createElement("summary");
    mobileTocList = document.createElement("ul");
    mobileTocEl.appendChild(mobileTocSummary);
    mobileTocEl.appendChild(mobileTocList);

    if (getSuiteList().length) {
      mobileSeriesLabel = document.createElement("p");
      mobileSeriesLabel.className = "mobile-toc-group-label";
      mobileSeriesList = document.createElement("ul");
      mobileTocEl.appendChild(mobileSeriesLabel);
      mobileTocEl.appendChild(mobileSeriesList);
    }

    docHeader.insertAdjacentElement("afterend", mobileTocEl);
    syncMobileToc();
  }

  /* 5. Fullscreen Tap-to-Zoom Lightbox for SVGs & Charts */
  var lightbox = null;
  var lightboxBody = null;
  var lightboxCloseBtn = null;
  var lightboxTitle = null;

  function ensureLightbox() {
    if (lightbox) return;
    lightbox = document.createElement("div");
    lightbox.className = "qb2-lightbox";
    lightbox.setAttribute("role", "dialog");
    lightbox.setAttribute("aria-modal", "true");
    lightbox.hidden = true;

    var bar = document.createElement("div");
    bar.className = "qb2-lightbox-bar";
    lightboxTitle = document.createElement("span");
    lightboxTitle.className = "qb2-lightbox-title";
    lightboxCloseBtn = document.createElement("button");
    lightboxCloseBtn.type = "button";
    lightboxCloseBtn.className = "qb2-lightbox-close";
    lightboxCloseBtn.addEventListener("click", closeLightbox);
    bar.appendChild(lightboxTitle);
    bar.appendChild(lightboxCloseBtn);

    lightboxBody = document.createElement("div");
    lightboxBody.className = "qb2-lightbox-body";

    lightbox.appendChild(bar);
    lightbox.appendChild(lightboxBody);
    lightbox.addEventListener("click", function (e) {
      if (e.target === lightbox) closeLightbox();
    });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && lightbox && !lightbox.hidden) closeLightbox();
    });
    document.body.appendChild(lightbox);
  }

  function closeLightbox() {
    if (!lightbox) return;
    lightbox.hidden = true;
    lightboxBody.innerHTML = "";
    document.body.style.overflow = "";
  }

  function openLightbox(targetEl, titleText) {
    ensureLightbox();
    var L = getLabels();
    lightboxTitle.textContent = titleText || "";
    lightboxCloseBtn.textContent = "× " + L.close;
    lightboxBody.innerHTML = "";

    var sheet = document.createElement("div");
    sheet.className = "qb2-lightbox-sheet";

    if (targetEl.tagName.toLowerCase() === "img") {
      var img = document.createElement("img");
      img.src = targetEl.currentSrc || targetEl.getAttribute("src");
      img.alt = targetEl.getAttribute("alt") || "";
      sheet.appendChild(img);
    } else if (targetEl.tagName.toLowerCase() === "svg") {
      var clone = targetEl.cloneNode(true);
      clone.removeAttribute("id");
      clone.style.minWidth = "860px";
      clone.style.width = "860px";
      clone.style.height = "auto";
      sheet.appendChild(clone);
    }
    lightboxBody.appendChild(sheet);
    lightbox.hidden = false;
    document.body.style.overflow = "hidden";
    lightboxCloseBtn.focus();
    trackGa4("qb2_interaction", { interaction_type: "diagram_zoom", target_label: (titleText || "").slice(0, 64) });
  }

  function initDiagramZoom() {
    var targets = document.querySelectorAll(
      ".svg-canvas-box img, .svg-figure-canvas img, svg.diagram-svg"
    );
    targets.forEach(function (el) {
      el.classList.add("qb2-zoomable");
      el.setAttribute("tabindex", "0");
      if (el.tagName.toLowerCase() === "svg" && el.parentElement) {
        el.parentElement.classList.add("has-zoom-svg");
      }
      var getTitle = function () {
        var fig = el.closest("figure");
        var cap = fig ? fig.querySelector("figcaption") : null;
        if (cap && cap.textContent.trim()) return cap.textContent.trim();
        var stage = el.closest(".stage");
        var h = stage ? stage.querySelector("h2, h3") : null;
        return (h && h.textContent.trim()) || el.getAttribute("alt") || el.getAttribute("aria-label") || "";
      };
      el.addEventListener("click", function () { openLightbox(el, getTitle()); });
      el.addEventListener("keydown", function (e) {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          openLightbox(el, getTitle());
        }
      });
    });
    updateZoomHints();
  }

  function updateZoomHints() {
    var hint = getLabels().zoomHint;
    document.querySelectorAll(".svg-canvas-box, .svg-figure-canvas, .has-zoom-svg").forEach(function (box) {
      box.setAttribute("data-zoom-hint", hint);
    });
  }

  /* 6. Live Simulator Fullscreen Expand Button */
  var expandBtns = [];

  function syncExpandBtns() {
    var L = getLabels();
    expandBtns.forEach(function (pair) {
      var expanded = pair.stage.classList.contains("is-sim-expanded");
      pair.btn.textContent = expanded ? L.collapse : L.expand;
      pair.btn.setAttribute("aria-pressed", String(expanded));
    });
  }

  function initSimExpand() {
    var bars = document.querySelectorAll("#sim-transport-bar, .hw-sim-playback");
    bars.forEach(function (bar) {
      if (bar.querySelector(".qb2-sim-expand-btn")) return;
      var stage = bar.closest(".stage");
      if (!stage) return;
      var btn = document.createElement("button");
      btn.type = "button";
      btn.className = "ctrl-btn qb2-sim-expand-btn";
      btn.setAttribute("aria-pressed", "false");
      btn.addEventListener("click", function () {
        var next = !stage.classList.contains("is-sim-expanded");
        stage.classList.toggle("is-sim-expanded", next);
        document.body.style.overflow = next ? "hidden" : "";
        syncExpandBtns();
        trackGa4("qb2_interaction", { interaction_type: next ? "sim_expand" : "sim_collapse" });
      });
      bar.appendChild(btn);
      expandBtns.push({ btn: btn, stage: stage });
    });

    document.addEventListener("keydown", function (e) {
      if (e.key !== "Escape") return;
      expandBtns.forEach(function (pair) {
        if (pair.stage.classList.contains("is-sim-expanded")) {
          pair.stage.classList.remove("is-sim-expanded");
          document.body.style.overflow = "";
        }
      });
      syncExpandBtns();
    });

    syncExpandBtns();
  }

  /* 7. Horizontal Table Swipe Hint on Narrow Viewports */
  function updateTableHints() {
    var swipeText = getLabels().swipe;
    document.querySelectorAll(".table-wrap").forEach(function (wrap) {
      var needsScroll = wrap.scrollWidth > wrap.clientWidth + 6;
      wrap.classList.toggle("is-scrollable", needsScroll);
      if (needsScroll) {
        wrap.setAttribute("data-swipe-hint", swipeText);
      } else {
        wrap.removeAttribute("data-swipe-hint");
      }
    });
  }

  function syncAll() {
    syncGlobalNavAndLinks();
    syncMobileToc();
    syncExpandBtns();
    updateZoomHints();
    updateTableHints();
  }

  function observeLangChanges() {
    var mo = new MutationObserver(syncAll);
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ["lang"] });

    document.querySelectorAll(".lang-btn[data-lang]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        setTimeout(syncAll, 40);
      });
    });
  }

  /* 8. GA4 Event Instrumentation (Outbound Clicks, 75% Scroll Depth, Controls) */
  function initAnalytics() {
    document.addEventListener("click", function (ev) {
      var tracked = ev.target.closest("a[data-track-group]");
      if (tracked) {
        trackGa4("ecosystem_click", {
          link_group: tracked.getAttribute("data-track-group") || "qb2_loop",
          link_label: tracked.getAttribute("data-track-label") || (tracked.textContent || "").trim().slice(0, 48),
          link_url: tracked.href
        });
        return;
      }
      var seriesLink = ev.target.closest(".toc-series a, .post-nav a");
      if (seriesLink) {
        trackGa4("qb2_navigation", {
          nav_surface: seriesLink.closest(".toc-series") ? "toc_series" : "post_nav",
          link_label: (seriesLink.textContent || "").trim().slice(0, 48),
          link_url: seriesLink.href
        });
        return;
      }
      var simTab = ev.target.closest("#zoom-tabs button, .hw-sim-tab");
      if (simTab) {
        trackGa4("qb2_interaction", {
          interaction_type: "sim_tab",
          target_label: (simTab.textContent || "").trim().slice(0, 48)
        });
        return;
      }
      var langBtn = ev.target.closest(".lang-btn[data-lang]");
      if (langBtn) {
        trackGa4("qb2_interaction", {
          interaction_type: "lang_switch",
          target_label: langBtn.getAttribute("data-lang") || ""
        });
      }
    });

    var sentRead = false;
    var onScrollRead = function () {
      if (sentRead) return;
      var max = document.documentElement.scrollHeight - window.innerHeight;
      if (max > 0 && window.scrollY / max >= 0.75) {
        sentRead = true;
        trackGa4("article_read_75", { article_title: document.title, page_type: "qb2_report" });
        window.removeEventListener("scroll", onScrollRead);
      }
    };
    window.addEventListener("scroll", onScrollRead, { passive: true });
  }

  function boot() {
    initThemeToggle();
    initScrollProgress();
    initHubSpokeWayfinding();
    initMobileToc();
    initDiagramZoom();
    initSimExpand();
    initAnalytics();
    updateTableHints();
    observeLangChanges();
    window.addEventListener("resize", updateTableHints, { passive: true });
    window.addEventListener("load", syncAll);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }
})();
