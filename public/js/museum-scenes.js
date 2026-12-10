(function () {
  var STORAGE_SCENE = "artometrics-museum-scene";
  var STORAGE_HUE = "artometrics-museum-scene-hue";
  var STORAGE_TEX = "artometrics-museum-scene-texture";

  var TEXTURE_CSS = {
    none: "none",
    paper:
      "repeating-linear-gradient(0deg, transparent, transparent 2px, rgba(0,0,0,0.03) 3px), repeating-linear-gradient(90deg, transparent, transparent 3px, rgba(0,0,0,0.02) 4px)",
    linen:
      "repeating-linear-gradient(45deg, rgba(255,255,255,0.04) 0 2px, transparent 2px 6px), repeating-linear-gradient(-45deg, rgba(0,0,0,0.04) 0 1px, transparent 1px 5px)",
    grain:
      "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='120' height='120'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='3'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)' opacity='0.08'/%3E%3C/svg%3E\")",
    halftone:
      "radial-gradient(circle, rgba(0,0,0,0.12) 1px, transparent 1.5px)",
    marble:
      "linear-gradient(125deg, rgba(255,255,255,0.12) 0%, transparent 40%, rgba(0,0,0,0.08) 100%)",
    velvet:
      "linear-gradient(180deg, rgba(0,0,0,0.15) 0%, transparent 35%, rgba(255,255,255,0.06) 100%)",
  };

  function scenePage() {
    return document.body && document.body.getAttribute("data-museum-scenes") === "1";
  }

  function readHue() {
    var n = parseInt(localStorage.getItem(STORAGE_HUE) || "268", 10);
    if (isNaN(n)) n = 268;
    return ((n % 360) + 360) % 360;
  }

  function readTex() {
    var t = localStorage.getItem(STORAGE_TEX) || "none";
    return TEXTURE_CSS[t] ? t : "none";
  }

  function applyScene(scene) {
    var root = document.documentElement;
    if (!scenePage()) {
      root.removeAttribute("data-museum-scene");
      return;
    }
    if (scene === "dark" || scene === "light" || scene === "flower" || scene === "flame" || scene === "star" || scene === "custom") {
      root.setAttribute("data-museum-scene", scene);
    } else {
      scene = "dark";
      root.setAttribute("data-museum-scene", "dark");
    }
  }

  function applyThemeFromScene(scene) {
    var root = document.documentElement;
    if (!scenePage()) return;
    var light = scene === "light";
    root.setAttribute("data-theme", light ? "light" : "dark");
    root.style.colorScheme = light ? "light" : "dark";
    if (light) {
      document.body.style.background = "#ffffff";
    } else {
      document.body.style.background = "";
    }
  }

  function applyCustom() {
    if (!scenePage()) return;
    var hue = readHue();
    var tex = readTex();
    document.documentElement.style.setProperty("--museum-scene-base", "hsl(" + hue + ", 42%, 16%)");
    document.documentElement.style.setProperty("--museum-scene-texture-image", TEXTURE_CSS[tex] || "none");
  }

  function paintSceneButtons(scene) {
    var buttons = document.querySelectorAll("button[data-museum-scene]");
    for (var i = 0; i < buttons.length; i++) {
      var on = buttons[i].getAttribute("data-museum-scene") === scene;
      buttons[i].setAttribute("aria-checked", on ? "true" : "false");
    }
    var custom = document.getElementById("museum-custom-panel");
    if (custom) custom.hidden = scene !== "custom";
  }

  function persistScene(scene) {
    try {
      localStorage.setItem(STORAGE_SCENE, scene);
    } catch (_e) {}
  }

  function boot() {
    if (!scenePage()) return;
    var scene = localStorage.getItem(STORAGE_SCENE) || "dark";
    applyScene(scene);
    applyThemeFromScene(scene);
    applyCustom();
    paintSceneButtons(scene);

    var hueInput = document.getElementById("museum-hue");
    if (hueInput) {
      hueInput.value = String(readHue());
      hueInput.addEventListener("input", function () {
        try {
          localStorage.setItem(STORAGE_HUE, hueInput.value);
        } catch (_e) {}
        applyCustom();
      });
    }

    var texButtons = document.querySelectorAll("[data-museum-texture]");
    for (var t = 0; t < texButtons.length; t++) {
      (function (btn) {
        var id = btn.getAttribute("data-museum-texture");
        btn.setAttribute("aria-checked", id === readTex() ? "true" : "false");
        btn.addEventListener("click", function () {
          try {
            localStorage.setItem(STORAGE_TEX, id || "none");
          } catch (_e) {}
          applyCustom();
          for (var j = 0; j < texButtons.length; j++) {
            texButtons[j].setAttribute(
              "aria-checked",
              texButtons[j].getAttribute("data-museum-texture") === id ? "true" : "false",
            );
          }
        });
      })(texButtons[t]);
    }

    var sceneButtons = document.querySelectorAll("button[data-museum-scene]");
    for (var s = 0; s < sceneButtons.length; s++) {
      sceneButtons[s].addEventListener("click", function (e) {
        var id = e.currentTarget.getAttribute("data-museum-scene");
        if (!id) return;
        persistScene(id);
        applyScene(id);
        applyThemeFromScene(id);
        applyCustom();
        paintSceneButtons(id);
      });
    }
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})();