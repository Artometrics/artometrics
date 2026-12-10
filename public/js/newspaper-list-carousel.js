(function () {
  var SWIPE_PX = 48;

  function init(root) {
    if (root.getAttribute("data-nfp-list-ready")) return;
    root.setAttribute("data-nfp-list-ready", "1");

    var panels = Array.prototype.slice.call(root.querySelectorAll("[data-nfp-list-page]"));
    var dots = Array.prototype.slice.call(root.querySelectorAll("[data-nfp-list-dot]"));
  var count = panels.length;
    if (count < 2) return;

    var index = 0;

    function show(i) {
      var next = ((i % count) + count) % count;
      if (panels[index]) panels[index].hidden = true;
      if (panels[next]) panels[next].hidden = false;
      index = next;
      for (var d = 0; d < dots.length; d++) {
        var on = d === index;
        dots[d].setAttribute("aria-selected", on ? "true" : "false");
        dots[d].classList.toggle("ksm-nfp-page-dot--active", on);
      }
    }

    var x0 = 0;
    var y0 = 0;
    root.addEventListener(
      "touchstart",
      function (e) {
        var t = e.changedTouches[0];
        if (!t) return;
        x0 = t.clientX;
        y0 = t.clientY;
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
        show(index + (dx < 0 ? 1 : -1));
      },
      { passive: true },
    );

    for (var di = 0; di < dots.length; di++) {
      (function (dot, i) {
        dot.addEventListener("click", function () {
          show(i);
        });
      })(dots[di], di);
    }
  }

  function boot() {
    var roots = document.querySelectorAll("[data-nfp-list-carousel]");
    for (var i = 0; i < roots.length; i++) init(roots[i]);
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})();