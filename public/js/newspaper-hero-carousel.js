(function () {
  var AUTO_MS = 7000;
  var SWIPE_PX = 48;
  var SLAT_COUNT = 14;
  var SLAT_MS = 520;
  var SLAT_STAGGER = 32;

  function init(root) {
    if (root.getAttribute("data-nfp-hero-ready")) return;
    root.setAttribute("data-nfp-hero-ready", "1");

    var raw = root.getAttribute("data-hero-slides");
    var slides;
    try {
      slides = JSON.parse(raw || "[]");
    } catch (_e) {
      return;
    }
    var count = slides.length;
    if (!count) return;

    var stage = root.querySelector("[data-nfp-hero-stage]");
    var img = root.querySelector("[data-nfp-hero-img]");
    var flipMount = root.querySelector("[data-nfp-hero-flip-mount]");
    var kicker = root.querySelector("[data-nfp-hero-kicker]");
    var title = root.querySelector("[data-nfp-hero-title]");
    var dek = root.querySelector("[data-nfp-hero-dek]");
    var copy = root.querySelector("[data-nfp-hero-copy]");
    var dots = Array.prototype.slice.call(root.querySelectorAll("[data-nfp-hero-dot]"));

    if (!stage || !img || !flipMount) return;

    var index = 0;
    var animating = false;
    var reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    var mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    mq.addEventListener("change", function () {
      reduced = mq.matches;
      if (reduced) window.clearInterval(timer);
      else resetTimer();
    });

    function setCopy(slide) {
      stage.href = slide.href;
      stage.style.setProperty("--ksm-offset-shadow", slide.categoryColor || "#ff3d8a");
      if (kicker) {
        kicker.textContent = slide.category;
        kicker.style.setProperty("--ksm-offset-shadow", slide.categoryColor || "#ff3d8a");
      }
      if (title) title.textContent = slide.title;
      if (dek) {
        if (slide.description) {
          dek.textContent = slide.description;
          dek.classList.remove("ksm-nfp-hero-dek--empty");
          dek.removeAttribute("aria-hidden");
        } else {
          dek.textContent = "\u00a0";
          dek.classList.add("ksm-nfp-hero-dek--empty");
          dek.setAttribute("aria-hidden", "true");
        }
      }
    }

    function setDots() {
      for (var d = 0; d < dots.length; d++) {
        var active = d === index;
        dots[d].setAttribute("aria-selected", active ? "true" : "false");
        dots[d].classList.toggle("ksm-nfp-hero-dot--active", active);
        if (active && slides[d]) {
          dots[d].style.setProperty("--ksm-offset-shadow", slides[d].categoryColor || "#ff3d8a");
        }
      }
    }

    function finishTo(next) {
      index = next;
      img.src = slides[index].image;
      img.style.opacity = "1";
      setCopy(slides[index]);
      setDots();
      if (copy) copy.style.opacity = "1";
      flipMount.hidden = true;
      flipMount.innerHTML = "";
      animating = false;
    }

    function crossfadeTo(next) {
      animating = true;
      if (copy) copy.style.opacity = "0";
      img.style.transition = "opacity 0.35s ease";
      img.style.opacity = "0";
      window.setTimeout(function () {
        img.src = slides[next].image;
        setCopy(slides[next]);
        setDots();
        index = next;
        img.style.opacity = "1";
        if (copy) copy.style.opacity = "1";
        window.setTimeout(function () {
          img.style.transition = "";
          animating = false;
        }, 360);
      }, 360);
    }

    function slatFlipTo(next) {
      animating = true;
      var fromSrc = slides[index].image;
      var toSrc = slides[next].image;
      if (copy) copy.style.opacity = "0";

      flipMount.hidden = false;
      flipMount.innerHTML = "";
      flipMount.className = "ksm-nfp-hero-flip-mount ksm-nfp-hero-flip";

      var done = 0;
      var totalMs = SLAT_MS + SLAT_STAGGER * (SLAT_COUNT - 1) + 40;

      for (var i = 0; i < SLAT_COUNT; i++) {
        var slat = document.createElement("div");
        slat.className = "ksm-nfp-hero-slat";
        slat.style.setProperty("--slat-i", String(i));
        slat.style.setProperty("--slat-n", String(SLAT_COUNT));

        var inner = document.createElement("div");
        inner.className = "ksm-nfp-hero-slat__inner";

        var front = document.createElement("div");
        front.className = "ksm-nfp-hero-slat__face ksm-nfp-hero-slat__face--front";
        var frontImg = document.createElement("img");
        frontImg.src = fromSrc;
        frontImg.alt = "";
        frontImg.draggable = false;
        front.appendChild(frontImg);

        var back = document.createElement("div");
        back.className = "ksm-nfp-hero-slat__face ksm-nfp-hero-slat__face--back";
        var backImg = document.createElement("img");
        backImg.src = toSrc;
        backImg.alt = "";
        backImg.draggable = false;
        back.appendChild(backImg);

        inner.appendChild(front);
        inner.appendChild(back);
        slat.appendChild(inner);
        flipMount.appendChild(slat);

        window.setTimeout(
          function (el) {
            el.classList.add("ksm-nfp-hero-slat--flip");
          },
          i * SLAT_STAGGER,
          slat,
        );
      }

      img.style.opacity = "0";
      window.setTimeout(function () {
        finishTo(next);
      }, totalMs);
    }

    function go(next) {
      if (animating || count < 2) return;
      var target = ((next % count) + count) % count;
      if (target === index) return;
      if (reduced) crossfadeTo(target);
      else slatFlipTo(target);
    }

    var timer = 0;
    function resetTimer() {
      window.clearInterval(timer);
      if (reduced || count < 2) return;
      timer = window.setInterval(function () {
        go(index + 1);
      }, AUTO_MS);
    }

    setDots();

    var syncRoot = root.closest("[data-nfp-home-sync]");
    var oneScreen = root.closest("[data-nfp-one-screen]");
    if (!syncRoot && !oneScreen) {
      resetTimer();
    }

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

    stage.addEventListener(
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

    root.nfpHeroGo = function (target) {
      if (typeof target === "number") go(target);
      else go(index + 1);
    };
  }

  function boot() {
    var roots = document.querySelectorAll("[data-nfp-hero-carousel]");
    for (var i = 0; i < roots.length; i++) init(roots[i]);
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})();