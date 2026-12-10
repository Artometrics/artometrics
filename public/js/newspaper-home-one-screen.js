(function () {
  var AUTO_MS = 5000;
  var DRAG_PX = 36;

  function initTrackCarousel(section, onChange) {
    var viewport = section.querySelector(".ksm-nfp-os-viewport");
    var track = section.querySelector("[data-nfp-os-track]");
    var panels = track ? Array.prototype.slice.call(track.querySelectorAll("[data-nfp-os-panel]")) : [];
    var dots = Array.prototype.slice.call(
      section.querySelectorAll('[data-nfp-os-dot][data-carousel="' + section.getAttribute("data-nfp-carousel") + '"]'),
    );
    var count = panels.length;
    if (!viewport || !track || count < 1) return null;

    var index = 0;
    var paused = false;
    var dragging = false;
    var startX = 0;
    var dragX = 0;
    var timer = 0;
    var reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    function pageWidth() {
      return viewport.clientWidth || track.clientWidth;
    }

    function setTransform(offsetPx) {
      var w = pageWidth();
      var base = -index * w;
      track.style.transform = "translate3d(" + (base + offsetPx) + "px,0,0)";
    }

    function setDots() {
      for (var d = 0; d < dots.length; d++) {
        var on = d === index;
        dots[d].setAttribute("aria-selected", on ? "true" : "false");
        dots[d].classList.toggle("ksm-nfp-os-dot--active", on);
      }
    }

    function go(next, animate) {
      var target = ((next % count) + count) % count;
      if (target === index && !dragging) return;
      index = target;
      track.style.transition = animate && !reduced ? "transform 0.32s ease" : "none";
      setTransform(0);
      setDots();
      if (onChange) onChange(index);
    }

    function resetTimer() {
      window.clearInterval(timer);
      if (reduced || paused || dragging || count < 2) return;
      timer = window.setInterval(function () {
        go(index + 1, true);
      }, AUTO_MS);
    }

    function pause() {
      paused = true;
      window.clearInterval(timer);
    }

    function resume() {
      paused = false;
      resetTimer();
    }

    function onPointerDown(clientX) {
      pause();
      dragging = true;
      startX = clientX;
      dragX = 0;
      track.style.transition = "none";
    }

    function onPointerMove(clientX) {
      if (!dragging) return;
      dragX = clientX - startX;
      setTransform(dragX);
    }

    function onPointerUp() {
      if (!dragging) return;
      dragging = false;
      if (Math.abs(dragX) > DRAG_PX) {
        go(index + (dragX < 0 ? 1 : -1), true);
      } else {
        track.style.transition = reduced ? "none" : "transform 0.24s ease";
        setTransform(0);
      }
      resume();
    }

    section.addEventListener("pointerdown", function (e) {
      if (e.button !== undefined && e.button !== 0) return;
      section.setPointerCapture(e.pointerId);
      onPointerDown(e.clientX);
    });
    section.addEventListener("pointermove", function (e) {
      onPointerMove(e.clientX);
    });
    section.addEventListener("pointerup", function () {
      onPointerUp();
    });
    section.addEventListener("pointercancel", function () {
      onPointerUp();
    });

    for (var di = 0; di < dots.length; di++) {
      (function (dot, i) {
        dot.addEventListener("click", function () {
          go(i, true);
          resume();
        });
      })(dots[di], di);
    }

    window.addEventListener("resize", function () {
      track.style.transition = "none";
      setTransform(0);
    });

    go(0, false);
    resetTimer();

    return { go: go, pause: pause, resume: resume, resetTimer: resetTimer };
  }

  function initHero(section) {
    var heroRoot = section.querySelector("[data-nfp-hero-carousel]");
    if (!heroRoot) return null;

    var count = 0;
    try {
      count = JSON.parse(heroRoot.getAttribute("data-hero-slides") || "[]").length;
    } catch (_e) {
      return null;
    }
    if (count < 2) return null;

    var index = 0;
    var paused = false;
    var dragging = false;
    var startX = 0;
    var timer = 0;
    var reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    function waitHero(cb) {
      var n = 0;
      (function tick() {
        if (typeof heroRoot.nfpHeroGo === "function") return cb();
        n += 1;
        if (n < 50) window.setTimeout(tick, 40);
      })();
    }

    function go(next, opts) {
      waitHero(function () {
        heroRoot.nfpHeroGo(next, opts);
        var target = ((next % count) + count) % count;
        index = target;
      });
    }

    function resetTimer() {
      window.clearInterval(timer);
      if (reduced || paused || dragging) return;
      timer = window.setInterval(function () {
        go(index + 1);
      }, AUTO_MS);
    }

    section.addEventListener("pointerdown", function (e) {
      if (e.button !== undefined && e.button !== 0) return;
      section.setPointerCapture(e.pointerId);
      paused = true;
      dragging = true;
      startX = e.clientX;
      window.clearInterval(timer);
    });

    section.addEventListener("pointerup", function (e) {
      if (!dragging) return;
      dragging = false;
      var dx = e.clientX - startX;
      if (Math.abs(dx) > DRAG_PX) go(index + (dx < 0 ? 1 : -1), { direction: dx < 0 ? 1 : -1 });
      paused = false;
      resetTimer();
    });

    section.addEventListener("pointercancel", function () {
      dragging = false;
      paused = false;
      resetTimer();
    });

    resetTimer();
    return { resetTimer: resetTimer };
  }

  function boot() {
    var root = document.querySelector("[data-nfp-one-screen]");
    if (!root || root.getAttribute("data-nfp-os-ready")) return;
    root.setAttribute("data-nfp-os-ready", "1");

    var heroSection = root.querySelector('[data-nfp-carousel="hero"]');
    var tilesSection = root.querySelector('[data-nfp-carousel="tiles"]');
    var storySection = root.querySelector('[data-nfp-carousel="story"]');

    if (heroSection) initHero(heroSection);
    if (tilesSection) initTrackCarousel(tilesSection);
    if (storySection) initTrackCarousel(storySection);
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})();