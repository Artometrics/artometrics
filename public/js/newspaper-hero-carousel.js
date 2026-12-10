(function () {
  var AUTO_MS = 5000;
  var SWIPE_PX = 48;
  var SLAT_MS = 600;
  var SLAT_STAGGER = 150;
  var SLAT_DEPTH = 5;

  var FLIP_EASE = "cubic-bezier(0.34, 1.56, 0.64, 1)";

  var VARIANTS = [
    { id: "vertical-lr", count: 6, layout: "vertical" },
    { id: "horizontal-tb", count: 5, layout: "horizontal" },
    { id: "vertical-rl", count: 6, layout: "vertical", reverseCascade: true },
    { id: "vertical-center-in", count: 6, layout: "vertical", cascade: "center-in" },
    { id: "blocks", layout: "blocks", cols: 4, rows: 3 },
  ];

  function preload(src) {
    return new Promise(function (resolve) {
      var im = new Image();
      im.decoding = "async";
      im.onload = function () {
        resolve(im);
      };
      im.onerror = function () {
        resolve(im);
      };
      im.src = src;
    });
  }

  function preloadPair(a, b) {
    return Promise.all([preload(a), preload(b)]);
  }

  function init(root) {
    if (root.getAttribute("data-nfp-hero-ready")) return;
    root.setAttribute("data-nfp-hero-ready", "1");

    var slides;
    try {
      slides = JSON.parse(root.getAttribute("data-hero-slides") || "[]");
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
    var variantCursor = 0;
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

    function copyVisible(on) {
      if (!copy) return;
      copy.style.opacity = on ? "1" : "0";
      copy.style.pointerEvents = on ? "" : "none";
    }

    function finishTo(next) {
      index = next;
      img.src = slides[index].image;
      img.style.opacity = "1";
      setCopy(slides[index]);
      setDots();
      copyVisible(true);
      flipMount.hidden = true;
      flipMount.innerHTML = "";
      flipMount.className = "ksm-nfp-hero-flip-mount";
      animating = false;
    }

    function transitionDurationMs(variant, n) {
      if (variant.layout === "blocks") {
        var blocks = variant.cols * variant.rows;
        return SLAT_MS + SLAT_STAGGER * (blocks - 1) + 80;
      }
      return SLAT_MS + SLAT_STAGGER * (n - 1) + 80;
    }

    function bgUrl(src) {
      return 'url("' + String(src).replace(/\\/g, "\\\\").replace(/"/g, '\\"') + '")';
    }

    function faceBackground(face, src, i, n, horizontal) {
      face.style.backgroundImage = bgUrl(src);
      face.style.backgroundRepeat = "no-repeat";
      var slicePct = n > 1 ? (i * 100) / n : 0;
      if (horizontal) {
        face.style.backgroundSize = "100% " + n * 100 + "%";
        face.style.backgroundPosition = "0 " + -slicePct + "%";
      } else {
        face.style.backgroundSize = n * 100 + "% 100%";
        face.style.backgroundPosition = -slicePct + "% 0";
      }
    }

    function staggerDelayMs(i, n, variant, reverse) {
      var seq;
      if (variant.cascade === "center-in") {
        var center = (n - 1) / 2;
        var dist = Math.abs(i - center);
        var maxDist = Math.max(center, (n - 1) - center);
        seq = maxDist - dist;
      } else if (reverse) {
        seq = n - 1 - i;
      } else {
        seq = i;
      }
      return Math.round(seq * SLAT_STAGGER);
    }

    function makePrismSlat(i, n, fromSrc, toSrc, horizontal, staggerIndex) {
      var slat = document.createElement("div");
      slat.className = "ksm-nfp-hero-slat";
      slat.style.setProperty("--slat-i", String(i));
      slat.style.setProperty("--slat-n", String(n));
      slat.style.setProperty("--slat-depth", SLAT_DEPTH + "px");
      slat.style.setProperty("--slat-ms", SLAT_MS + "ms");
      slat.style.setProperty("--slat-ease", FLIP_EASE);
      if (horizontal) slat.classList.add("ksm-nfp-hero-slat--horizontal");

      var inner = document.createElement("div");
      inner.className = "ksm-nfp-hero-slat__inner";

      var front = document.createElement("div");
      front.className = "ksm-nfp-hero-slat__face ksm-nfp-hero-slat__face--front";
      faceBackground(front, fromSrc, i, n, horizontal);

      var back = document.createElement("div");
      back.className = "ksm-nfp-hero-slat__face ksm-nfp-hero-slat__face--back";
      faceBackground(back, toSrc, i, n, horizontal);

      var edgeL = document.createElement("div");
      edgeL.className = "ksm-nfp-hero-slat__edge ksm-nfp-hero-slat__edge--left";
      var edgeR = document.createElement("div");
      edgeR.className = "ksm-nfp-hero-slat__edge ksm-nfp-hero-slat__edge--right";
      var edgeT = document.createElement("div");
      edgeT.className = "ksm-nfp-hero-slat__edge ksm-nfp-hero-slat__edge--top";
      var edgeB = document.createElement("div");
      edgeB.className = "ksm-nfp-hero-slat__edge ksm-nfp-hero-slat__edge--bottom";

      inner.appendChild(front);
      inner.appendChild(back);
      if (horizontal) {
        inner.appendChild(edgeT);
        inner.appendChild(edgeB);
      } else {
        inner.appendChild(edgeL);
        inner.appendChild(edgeR);
      }
      slat.appendChild(inner);
      slat.dataset.flipAxis = horizontal ? "x" : "y";

      window.setTimeout(
        function (el) {
          el.classList.add("ksm-nfp-hero-slat--flip");
        },
        staggerIndex,
        slat,
      );

      return slat;
    }

    function runPrismFlip(next, variant, direction) {
      var fromSrc = slides[index].image;
      var toSrc = slides[next].image;
      var horizontal = variant.layout === "horizontal";
      var n = variant.count;
      var reverse = Boolean(variant.reverseCascade) ^ direction < 0;

      flipMount.hidden = false;
      flipMount.innerHTML = "";
      var flipClass =
        "ksm-nfp-hero-flip-mount ksm-nfp-hero-flip ksm-nfp-hero-flip--" + (horizontal ? "horizontal" : "vertical");
      if (variant.cascade === "center-in") flipClass += " ksm-nfp-hero-flip--center-in";
      flipMount.className = flipClass;

      for (var i = 0; i < n; i++) {
        var delay = staggerDelayMs(i, n, variant, reverse);
        flipMount.appendChild(makePrismSlat(i, n, fromSrc, toSrc, horizontal, delay));
      }

      img.style.opacity = "0";
      var totalMs = transitionDurationMs(variant, n);
      window.setTimeout(function () {
        finishTo(next);
      }, totalMs);
    }

    function runBlockReveal(next, variant) {
      var fromSrc = slides[index].image;
      var toSrc = slides[next].image;
      var cols = variant.cols || 4;
      var rows = variant.rows || 3;
      var total = cols * rows;

      flipMount.hidden = false;
      flipMount.innerHTML = "";
      flipMount.className = "ksm-nfp-hero-flip-mount ksm-nfp-hero-flip ksm-nfp-hero-flip--blocks";

      var incoming = document.createElement("div");
      incoming.className = "ksm-nfp-hero-blocks-incoming";
      incoming.style.backgroundImage = bgUrl(toSrc);
      flipMount.appendChild(incoming);

      var grid = document.createElement("div");
      grid.className = "ksm-nfp-hero-blocks-grid";
      grid.style.setProperty("--block-cols", String(cols));
      grid.style.setProperty("--block-rows", String(rows));

      for (var i = 0; i < total; i++) {
        var col = i % cols;
        var row = Math.floor(i / cols);
        var tile = document.createElement("div");
        tile.className = "ksm-nfp-hero-block";
        tile.style.setProperty("--block-i", String(col));
        tile.style.setProperty("--block-j", String(row));
        tile.style.setProperty("--block-cols", String(cols));
        tile.style.setProperty("--block-rows", String(rows));
        tile.style.backgroundImage = bgUrl(fromSrc);
        tile.style.backgroundRepeat = "no-repeat";
        tile.style.backgroundSize = cols * 100 + "% " + rows * 100 + "%";
        tile.style.backgroundPosition = -(col * 100) / cols + "% " + -(row * 100) / rows + "%";
        grid.appendChild(tile);

        var out = row % 2 === 0 ? -1 : 1;
        window.setTimeout(
          function (el, dir) {
            el.classList.add("ksm-nfp-hero-block--out");
            el.style.setProperty("--block-out", String(dir));
          },
          i * SLAT_STAGGER,
          tile,
          out,
        );
      }
      flipMount.appendChild(grid);
      img.style.opacity = "0";
      var totalMs = transitionDurationMs(variant, total);
      window.setTimeout(function () {
        finishTo(next);
      }, totalMs);
    }

    function crossfadeTo(next) {
      animating = true;
      copyVisible(false);
      img.style.transition = "opacity 0.35s ease";
      img.style.opacity = "0";
      window.setTimeout(function () {
        img.src = slides[next].image;
        setCopy(slides[next]);
        setDots();
        index = next;
        img.style.opacity = "1";
        copyVisible(true);
        window.setTimeout(function () {
          img.style.transition = "";
          animating = false;
        }, 360);
      }, 360);
    }

    function animatedTo(next, opts) {
      var variantIndex =
        opts && typeof opts.variant === "number" ? opts.variant : variantCursor % VARIANTS.length;
      if (!(opts && typeof opts.variant === "number")) {
        variantCursor = (variantIndex + 1) % VARIANTS.length;
      }
      var variant = VARIANTS[variantIndex] || VARIANTS[0];
      var target = ((next % count) + count) % count;
      var delta = target - index;
      if (delta > count / 2) delta -= count;
      if (delta < -count / 2) delta += count;
      var direction = (opts && opts.direction) || (delta >= 0 ? 1 : -1);

      animating = true;
      copyVisible(false);

      preloadPair(slides[index].image, slides[target].image).then(function () {
        if (variant.layout === "blocks") runBlockReveal(target, variant);
        else runPrismFlip(target, variant, direction);
      });
    }

    function go(next, opts) {
      if (animating || count < 2) return;
      var target = typeof next === "number" ? next : index + 1;
      target = ((target % count) + count) % count;
      if (target === index) return;
      if (reduced) crossfadeTo(target);
      else animatedTo(target, opts);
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
        go(index + (dx < 0 ? 1 : -1), { direction: dx < 0 ? 1 : -1 });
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

    root.nfpHeroGo = function (target, opts) {
      if (typeof target === "number") go(target, opts);
      else go(index + 1, opts);
    };

    root.nfpHeroMidFlipMs = function (variantIndex) {
      var v = VARIANTS[variantIndex] || VARIANTS[0];
      var n = v.layout === "blocks" ? v.cols * v.rows : v.count;
      var mid = Math.floor(n / 2);
      return mid * SLAT_STAGGER + SLAT_MS * 0.45;
    };
  }

  function boot() {
    var roots = document.querySelectorAll("[data-nfp-hero-carousel]");
    for (var i = 0; i < roots.length; i++) init(roots[i]);
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})();