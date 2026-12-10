(function () {
  function museumChrome() {
    return document.body && document.body.classList.contains("museum-chrome");
  }

  function boot() {
    if (!museumChrome()) return;
    var root = document.documentElement;
    var toggle = document.getElementById("appearance-toggle");
    var panel = document.getElementById("appearance-panel");
    var img = document.getElementById("site-wordmark");
    var catalogNode = document.getElementById("wordmark-catalog");
    var catalog = catalogNode ? JSON.parse(catalogNode.textContent || "[]") : [];

    function logoHit(id) {
      for (var i = 0; i < catalog.length; i++) if (catalog[i].id === id) return catalog[i];
      return null;
    }

    function logoSrc(id, form) {
      var hit = logoHit(id);
      if (!hit) return "";
      if (form === "wordmark") return hit.src;
      var dark = root.getAttribute("data-theme") !== "light";
      return dark ? hit.appleNight : hit.appleDay;
    }

    function paintLogo(id, form, persist) {
      if (!logoHit(id)) id = "halftone";
      form = form === "wordmark" ? "wordmark" : "single";
      root.setAttribute("data-logo", id);
      root.setAttribute("data-logo-form", form);
      var src = logoSrc(id, form);
      if (img && src && !root.getAttribute("data-logo-review")) {
        img.setAttribute("src", src);
        var single = form === "single";
        img.setAttribute("width", single ? "180" : "600");
        img.setAttribute("height", single ? "180" : "124");
      }
      if (persist) {
        try {
          localStorage.setItem("artometrics-logo", id);
          localStorage.setItem("artometrics-logo-form", form);
        } catch (e) {}
      }
      var choices = document.querySelectorAll("[data-logo-choice]");
      for (var i = 0; i < choices.length; i++) {
        var b = choices[i];
        var same = b.getAttribute("data-logo-choice") === id && b.getAttribute("data-logo-kind") === form;
        b.setAttribute("aria-checked", same ? "true" : "false");
      }
    }

    function openPanel() {
      if (!panel || !toggle) return;
      panel.hidden = false;
      toggle.setAttribute("aria-expanded", "true");
      document.body.classList.add("museum-appearance-open");
    }
    function closePanel() {
      if (!panel || !toggle) return;
      panel.hidden = true;
      toggle.setAttribute("aria-expanded", "false");
      document.body.classList.remove("museum-appearance-open");
    }

    paintLogo(root.getAttribute("data-logo") || "halftone", root.getAttribute("data-logo-form") || "single", false);

    toggle && toggle.addEventListener("click", function () {
      if (!panel) return;
      if (panel.hidden) openPanel();
      else closePanel();
    });

    var logos = document.querySelectorAll("[data-logo-choice]");
    for (var j = 0; j < logos.length; j++) {
      logos[j].addEventListener("click", function (event) {
        var button = event.currentTarget;
        paintLogo(button.getAttribute("data-logo-choice"), button.getAttribute("data-logo-kind") || "single", true);
      });
    }

    document.addEventListener("click", function (event) {
      if (!panel || panel.hidden) return;
      var target = event.target;
      if (panel.contains(target) || (toggle && toggle.contains(target))) return;
      closePanel();
    });

    document.addEventListener("keydown", function (event) {
      if (event.key === "Escape" && panel && !panel.hidden) {
        closePanel();
        toggle && toggle.focus();
      }
    });
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})();