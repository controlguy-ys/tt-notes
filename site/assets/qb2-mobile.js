/* Shared Shell, Theme Sync & Mobile Ergonomics Controller for all 4 QB2 Pages
 * Modeled directly on tech.overtimeworks.kr (/posts/*):
 * - Light / Dark mode toggle synced via localStorage("color-scheme")
 * - Topbar scroll reading progress bar (.scroll-progress)
 * - Language-synced breadcrumb + Overtimeworks Tech parent links (/ vs /en/)
 * - Collapsible Mobile Section TOC (<details class="mobile-toc">) mirrored from .toc
 * - Tap-to-Expand Fullscreen Lightbox for all SVG charts & inline diagrams
 * - Mobile table horizontal-swipe hint indicator
 */
(function () {
  "use strict";

  var THEME_KEY = "color-scheme";

  var LABELS = {
    en: {
      home: "Home",
      notes: "Articles",
      suite: "QuietBox 2",
      tocTitle: "On this page",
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
      suite: "QuietBox 2",
      tocTitle: "목차",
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
      suite: "QuietBox 2",
      tocTitle: "目次",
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
      suite: "QuietBox 2",
      tocTitle: "目录",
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

  /* 3. Article Breadcrumb & Language-Synced Parent Links */
  var breadcrumbEl = null;

  function syncBreadcrumbAndParentLinks() {
    var L = getLabels();
    var base = getParentBaseUrl();

    document.querySelectorAll(".brand-parent").forEach(function (a) {
      a.setAttribute("href", base);
    });
    document.querySelectorAll('footer a[href^="https://tech.overtimeworks.kr/"]').forEach(function (a) {
      var href = a.getAttribute("href") || "";
      if (href === "https://tech.overtimeworks.kr/" || href === "https://tech.overtimeworks.kr/en/") {
        a.setAttribute("href", base);
      }
    });
    if (themeBtnEl) {
      themeBtnEl.setAttribute("aria-label", L.themeLabel);
    }

    if (!breadcrumbEl) return;
    breadcrumbEl.innerHTML =
      '<a href="' + base + '">' + L.home + "</a>" +
      '<span aria-hidden="true">/</span>' +
      '<a href="' + base + '#articles">' + L.notes + "</a>" +
      '<span aria-hidden="true">/</span>' +
      '<span aria-current="page">' + L.suite + "</span>";
  }

  function initBreadcrumb() {
    var docHeader = document.querySelector(".doc .doc-header");
    if (!docHeader || docHeader.querySelector(".qb2-breadcrumb")) return;
    breadcrumbEl = document.createElement("nav");
    breadcrumbEl.className = "qb2-breadcrumb";
    breadcrumbEl.setAttribute("aria-label", "Breadcrumb");
    docHeader.insertAdjacentElement("afterbegin", breadcrumbEl);
    syncBreadcrumbAndParentLinks();
  }

  /* 4. Collapsible Mobile Section TOC */
  var mobileTocEl = null;
  var mobileTocSummary = null;
  var mobileTocList = null;

  function syncMobileToc() {
    var desktopTocList = document.querySelector(".toc ul");
    if (!desktopTocList || !mobileTocList || !mobileTocSummary) return;
    mobileTocSummary.textContent = getLabels().tocTitle;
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
  }

  function initMobileToc() {
    var desktopTocList = document.querySelector(".toc ul");
    var docHeader = document.querySelector(".doc .doc-header");
    if (!desktopTocList || !docHeader) return;

    mobileTocEl = document.createElement("details");
    mobileTocEl.className = "mobile-toc";
    mobileTocSummary = document.createElement("summary");
    mobileTocList = document.createElement("ul");
    mobileTocEl.appendChild(mobileTocSummary);
    mobileTocEl.appendChild(mobileTocList);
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

  function observeLangChanges() {
    var mo = new MutationObserver(function () {
      syncBreadcrumbAndParentLinks();
      syncMobileToc();
      syncExpandBtns();
      updateZoomHints();
      updateTableHints();
    });
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ["lang"] });

    document.querySelectorAll(".lang-btn[data-lang]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        setTimeout(function () {
          syncBreadcrumbAndParentLinks();
          syncMobileToc();
          syncExpandBtns();
          updateZoomHints();
          updateTableHints();
        }, 40);
      });
    });
  }

  function boot() {
    initThemeToggle();
    initScrollProgress();
    initBreadcrumb();
    initMobileToc();
    initDiagramZoom();
    initSimExpand();
    updateTableHints();
    observeLangChanges();
    window.addEventListener("resize", updateTableHints, { passive: true });
    window.addEventListener("load", function () {
      syncBreadcrumbAndParentLinks();
      syncMobileToc();
      syncExpandBtns();
      updateTableHints();
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }
})();
