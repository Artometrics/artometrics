(function () {
  var AUTO_MS = 7000;
  var SWIPE_PX = 48;

  function init(root) {
    if (root.getAttribute("data-nfp-hero-ready")) return;
    root.setAttribute("data-nfp-hero-ready", "1");

    var track = root.querySelector("[data-nfp-hero-track]");
    var slides = Array.prototype.slice.call(root.querySelectorAll("[data-nfp-hero-slide]"));
    var dots = Array.prototype.slice.call(root.querySelectorAll("[data-nfp-hero-dot]"));
    var count = slides.length;
    if (!track || !count) return;

    var index = 0;
    var reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    var mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    mq.addEventListener("change", function () {
      reduced = mq.matches;
      if (reduced) window.clearInterval(timer);
      else resetTimer();
    });

    function apply() {
      track.style.transform = "translate3d(-" + (index * 100) / count + "%, 0, 0)";
      for (var i = 0; i < slides.length; i++) {
        var on = i === index;
        slides[i].setAttribute("aria-hidden", on ? "false" : "true");
        slides[i].tabIndex = on ? 0 : -1;
      }
      for (var d = 0; d < dots.length; d++) {
        var active = d === index;
        dots[d].setAttribute("aria-selected", active ? "true" : "false");
        dots[d].classList.toggle("ksm-nfp-hero-dot--active", active);
        if (active && slides[d]) {
          var color = slides[d].style.getPropertyValue("--ksm-offset-shadow");
          if (color) dots[d].style.setProperty("--ksm-offset-shadow", color);
        }
      }
    }

    function go(next) {
      index = ((next % count) + count) % count;
      apply();
    }

    var timer = 0;
    function resetTimer() {
      window.clearInterval(timer);
      if (reduced || count < 2) return;
      timer = window.setInterval(function () {
        go(index + 1);
      }, AUTO_MS);
    }

    apply();
    resetTimer();

    var x0 = 0;
    var y0 = 0;
    var swiped = false;

    root.addEventListener(
      "touchstart",
      function (e) {
        var t = e.changedTouches[0];
        if (!t) return;
        x0 = t.clientX;
        y0 = t.clientY;
        swiped = false;
      },
      { passive: true },
    );

    root.addEventListener(
      "touchend",
      function (e) {
        var t = e.changedTouches[0];
        if (!t) return;
        var dx = t.clientX - x0;
        var dy = t.clientY - y0;
        if (Math.abs(dx) < SWIPE_PX || Math.abs(dx) < Math.abs(dy)) return;
        swiped = true;
        go(index + (dx < 0 ? 1 : -1));
        resetTimer();
      },
      { passive: true },
    );

    root.addEventListener(
      "click",
      function (e) {
        if (swiped) {
          e.preventDefault();
          swiped = false;
        }
      },
      true,
    );

    for (var di = 0; di < dots.length; di++) {
      (function (dot, i) {
        dot.addEventListener("click", function (e) {
          e.preventDefault();
          e.stopPropagation();
          go(i);
          resetTimer();
        });
      })(dots[di], di);
    }
  }

  function boot() {
    var roots = document.querySelectorAll("[data-nfp-hero-carousel]");
    for (var i = 0; i < roots.length; i++) init(roots[i]);
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})();