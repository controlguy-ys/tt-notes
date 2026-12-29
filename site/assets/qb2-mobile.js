/* Shared Mobile Ergonomics Controller for all 4 QB2 Technical Pages
 * - Collapsible Mobile Section TOC (<details class="mobile-toc">) mirrored from .toc
 * - Tap-to-Expand Fullscreen Lightbox for all SVG charts & inline diagrams
 * - Mobile table horizontal-swipe hint indicator
 * Syncs automatically with EN / KO / JA / ZH language changes.
 */
(function () {
  "use strict";

  var LABELS = {
    en: {
      tocTitle: "Jump to Section",
      zoomHint: "Tap diagram to zoom",
      close: "Close",
      swipe: "Swipe table horizontally →"
    },
    ko: {
      tocTitle: "섹션 바로가기",
      zoomHint: "다이어그램 탭하여 확대",
      close: "닫기",
      swipe: "표를 좌우로 밀어 보기 →"
    },
    ja: {
      tocTitle: "セクションへ移動",
      zoomHint: "タップして図を拡大",
      close: "閉じる",
      swipe: "表を横にスクロール →"
    },
    zh: {
      tocTitle: "跳转章节",
      zoomHint: "点击图表放大查看",
      close: "关闭",
      swipe: "左右滑动查看表格 →"
    }
  };

  function getLabels() {
    var lang = (document.documentElement.lang || "en").toLowerCase().slice(0, 2);
    return LABELS[lang] || LABELS.en;
  }

  /* 1. Collapsible Mobile Section TOC */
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

  /* 2. Fullscreen Tap-to-Zoom Lightbox for SVGs & Charts */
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

  /* 3. Horizontal Table Swipe Hint on Narrow Viewports */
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

  /* React automatically to language switches */
  function observeLangChanges() {
    var mo = new MutationObserver(function () {
      syncMobileToc();
      updateZoomHints();
      updateTableHints();
    });
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ["lang"] });

    // Also sync TOC after delayed DOM i18n renders on lang button clicks
    document.querySelectorAll(".lang-btn[data-lang]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        setTimeout(function () {
          syncMobileToc();
          updateZoomHints();
          updateTableHints();
        }, 40);
      });
    });
  }

  function boot() {
    initMobileToc();
    initDiagramZoom();
    updateTableHints();
    observeLangChanges();
    window.addEventListener("resize", updateTableHints, { passive: true });
    window.addEventListener("load", function () {
      syncMobileToc();
      updateTableHints();
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }
})();
