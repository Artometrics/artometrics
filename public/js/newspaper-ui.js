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
      const icon = document.getElementById("site-favicon");
      const apple = document.getElementById("site-apple");
      if (icon) {
        icon.href =
          next === "dark" ? "/images/brand/favicon-dark-32.png" : "/images/brand/favicon-light-32.png";
      }
      if (apple) {
        apple.href =
          next === "dark" ? "/images/brand/favicon-dark-180.png" : "/images/brand/favicon-light-180.png";
      }
    });
  }

  wire("nfp-menu-btn", "nfp-menu", "nfp-theme-btn");
  wire("nfp-menu-btn-post", "nfp-menu-post", "nfp-theme-btn-post");
})();