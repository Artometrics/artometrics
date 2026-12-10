(function () {
  function slatFlip(mount, fromSrc, toSrc, opts) {
    if (!mount) return;
    var slatCount = (opts && opts.slatCount) || 10;
    var slatMs = (opts && opts.slatMs) || 420;
    var stagger = (opts && opts.stagger) || 26;

    mount.hidden = false;
    mount.innerHTML = "";
    mount.className = mount.className.replace(/\s*ksm-nfp-hero-flip\s*/g, " ").trim();
    mount.classList.add("ksm-nfp-hero-flip");

    for (var i = 0; i < slatCount; i++) {
      var slat = document.createElement("div");
      slat.className = "ksm-nfp-hero-slat";
      slat.style.setProperty("--slat-i", String(i));
      slat.style.setProperty("--slat-n", String(slatCount));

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
      mount.appendChild(slat);

      window.setTimeout(
        function (el) {
          el.classList.add("ksm-nfp-hero-slat--flip");
        },
        i * stagger,
        slat,
      );
    }

    return slatMs + stagger * (slatCount - 1) + 40;
  }

  window.nfpSlatFlip = slatFlip;
})();