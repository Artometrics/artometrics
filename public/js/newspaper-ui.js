(function () {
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
    });
  }

  wire("nfp-menu-btn", "nfp-menu", "nfp-theme-btn");
  wire("nfp-menu-btn-post", "nfp-menu-post", "nfp-theme-btn-post");
})();