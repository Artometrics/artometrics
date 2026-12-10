(function () {
  var AUTO_MS = 7000;
  var SWIPE_PX = 48;

  function parsePages(root) {
    try {
      return JSON.parse(root.getAttribute("data-nfp-grid-pages") || "[]");
    } catch (_e) {
      return [];
    }
  }

  function initSync(syncRoot) {
    if (syncRoot.getAttribute("data-nfp-sync-ready")) return;
    syncRoot.setAttribute("data-nfp-sync-ready", "1");

    var hero = syncRoot.querySelector("[data-nfp-hero-carousel]");
    var gridRoot = syncRoot.querySelector("[data-nfp-grid-carousel]");
    if (!hero || !gridRoot) return;

    var pages = parsePages(gridRoot);
    var pagePanels = Array.prototype.slice.call(gridRoot.querySelectorAll("[data-nfp-grid-page]"));
    var gridDots = Array.prototype.slice.call(gridRoot.querySelectorAll("[data-nfp-grid-dot]"));
    var heading = syncRoot.querySelector("[data-nfp-grid-heading]");
    var pageCount = pagePanels.length;
    if (!pageCount) return;

    var gridIndex = 0;
    var reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    var mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    mq.addEventListener("change", function () {
      reduced = mq.matches;
      resetTimer();
    });

    function waitForHero(cb) {
      var tries = 0;
      (function tick() {
        if (typeof hero.nfpHeroGo === "function") {
          cb();
          return;
        }
        tries += 1;
        if (tries > 40) return;
        window.setTimeout(tick, 50);
      })();
    }

    function setHeading(i) {
      if (!heading || !pages[i]) return;
      heading.href = pages[i].href;
      heading.textContent = pages[i].title.toUpperCase() + " →";
    }

    function setGridDots(i) {
      for (var d = 0; d < gridDots.length; d++) {
        var on = d === i;
        gridDots[d].setAttribute("aria-selected", on ? "true" : "false");
        gridDots[d].classList.toggle("ksm-nfp-page-dot--active", on);
      }
    }

    function slatTiles(fromPanel, toPanel) {
      if (!window.nfpSlatFlip || reduced || !fromPanel || !toPanel) return;
      var fromTiles = fromPanel.querySelectorAll("[data-nfp-tile-img]");
      var toTiles = toPanel.querySelectorAll("[data-nfp-tile-img]");
      var n = Math.max(fromTiles.length, toTiles.length);
      for (var i = 0; i < n; i++) {
        var fromImg = fromTiles[i];
        var toImg = toTiles[i];
        if (!fromImg || !toImg) continue;
        var mount = fromImg.closest("[data-nfp-tile-sight]");
        mount = mount && mount.querySelector("[data-nfp-tile-flip-mount]");
        if (!mount) continue;
        var ms = window.nfpSlatFlip(fromImg.src, toImg.src, mount, { slatCount: 8, slatMs: 380, stagger: 22 });
        (function (img, src, delay) {
          window.setTimeout(function () {
            img.src = src;
            mount.hidden = true;
            mount.innerHTML = "";
          }, delay);
        })(fromImg, toImg.src, ms || 500);
      }
    }

    function showGridPage(next, animate) {
      var target = ((next % pageCount) + pageCount) % pageCount;
      if (target === gridIndex && !animate) return;
      var fromPanel = pagePanels[gridIndex];
      var toPanel = pagePanels[target];
      if (animate && !reduced) slatTiles(fromPanel, toPanel);
      if (fromPanel) fromPanel.hidden = true;
      if (toPanel) toPanel.hidden = false;
      gridIndex = target;
      setHeading(gridIndex);
      setGridDots(gridIndex);
    }

    function advanceSync() {
      var next = gridIndex + 1;
      waitForHero(function () {
        hero.nfpHeroGo(next);
      });
      showGridPage(next, true);
    }

    var timer = 0;
    function resetTimer() {
      window.clearInterval(timer);
      if (reduced || pageCount < 2) return;
      timer = window.setInterval(advanceSync, AUTO_MS);
    }

    waitForHero(function () {
      resetTimer();
    });

    var gx0 = 0;
    var gy0 = 0;
    gridRoot.addEventListener(
      "touchstart",
      function (e) {
        var t = e.changedTouches[0];
        if (!t) return;
        gx0 = t.clientX;
        gy0 = t.clientY;
      },
      { passive: true },
    );
    gridRoot.addEventListener(
      "touchend",
      function (e) {
        var t = e.changedTouches[0];
        if (!t) return;
        var dx = t.clientX - gx0;
        var dy = t.clientY - gy0;
        if (Math.abs(dx) < SWIPE_PX || Math.abs(dx) < Math.abs(dy)) return;
        showGridPage(gridIndex + (dx < 0 ? 1 : -1), true);
        waitForHero(function () {
          hero.nfpHeroGo(gridIndex);
        });
        resetTimer();
      },
      { passive: true },
    );

    for (var gi = 0; gi < gridDots.length; gi++) {
      (function (dot, i) {
        dot.addEventListener("click", function () {
          showGridPage(i, true);
          waitForHero(function () {
            hero.nfpHeroGo(i);
          });
          resetTimer();
        });
      })(gridDots[gi], gi);
    }

    setHeading(0);
    setGridDots(0);
  }

  function boot() {
    var roots = document.querySelectorAll("[data-nfp-home-sync]");
    for (var i = 0; i < roots.length; i++) initSync(roots[i]);
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})();