(function () {
  function paintNfpWordmark() {
    var node = document.getElementById("nfp-wordmark-catalog");
    var catalog = node ? JSON.parse(node.textContent || "[]") : [];
    var img = document.getElementById("nfp-site-wordmark");
    if (!img || !catalog.length) return;

    var root = document.documentElement;
    var id = "halftone";
    try {
      id = localStorage.getItem("artometrics-logo") || id;
    } catch (_) {}
    var hit = catalog[0];
    for (var i = 0; i < catalog.length; i++) {
      if (catalog[i].id === id) hit = catalog[i];
    }
    if (!hit) return;

    var dark = root.getAttribute("data-theme") !== "light";
    var form = "wordmark";
    try {
      form = localStorage.getItem("artometrics-logo-form") || form;
    } catch (_) {}

    if (form === "wordmark") {
      img.src = hit.src;
      img.width = 600;
      img.height = 124;
      img.classList.remove("ksm-nfp-logo--single");
    } else {
      img.src = dark ? hit.appleNight : hit.appleDay;
      img.width = 180;
      img.height = 180;
      img.classList.add("ksm-nfp-logo--single");
    }
  }

  function wire(menuBtnId, menuId, themeBtnId) {
    const menuBtn = document.getElementById(menuBtnId);
    const menu = document.getElementById(menuId);
    const themeBtn = document.getElementById(themeBtnId);
    if (!menuBtn || !menu) return;

    menuBtn.addEventListener("click", () => {
      const opening = menu.hasAttribute("hidden");
      if (opening) menu.removeAttribute("hidden");
      else menu.setAttribute("hidden", "");
      menuBtn.setAttribute("aria-expanded", opening ? "true" : "false");
    });

    themeBtn?.addEventListener("click", () => {
      const root = document.documentElement;
      const next = root.getAttribute("data-theme") === "light" ? "dark" : "light";
      root.setAttribute("data-theme", next);
      root.style.colorScheme = next === "light" ? "light" : "dark";
      try {
        localStorage.setItem("artometrics-theme", next);
      } catch (_) {}
      paintNfpWordmark();
    });
  }

  wire("nfp-menu-btn", "nfp-menu", "nfp-theme-btn");
  wire("nfp-menu-btn-post", "nfp-menu-post", "nfp-theme-btn-post");
  paintNfpWordmark();
  document.addEventListener("DOMContentLoaded", paintNfpWordmark);
})();