#!/usr/bin/env node
import { chromium } from "playwright";
import { mkdirSync } from "node:fs";

const base = process.env.SITE_URL || "https://artometrics.com";
const out = "/opt/cursor/artifacts";
mkdirSync(out, { recursive: true });

const widths = [390, 430, 1024, 1280, 1440];

async function setTheme(page, theme) {
  await page.evaluate((t) => {
    document.documentElement.dataset.artometricsTheme = t;
    document.documentElement.dataset.theme = t;
    localStorage.setItem("artometrics-theme", t);
  }, theme);
  await page.waitForTimeout(200);
}

async function setScene(page, scene) {
  await page.evaluate((s) => {
    localStorage.setItem("artometrics-museum-scene", s);
    document.documentElement.setAttribute("data-museum-scene", s);
    if (s === "light") {
      document.documentElement.setAttribute("data-theme", "light");
    } else if (s === "dark") {
      document.documentElement.setAttribute("data-theme", "dark");
    }
  }, scene);
  await page.reload({ waitUntil: "networkidle" });
  await page.waitForTimeout(400);
}

async function waitHome(page) {
  await page.waitForSelector("[data-nfp-one-screen]", { timeout: 45000 });
  await page.waitForSelector(".ksm-nfp-hero-gilded-frame", { timeout: 15000 });
}

async function metrics(page) {
  return page.evaluate(() => ({
    heroH: document.querySelector(".ksm-nfp-os-hero")?.getBoundingClientRect().height ?? 0,
    frameH: document.querySelector(".ksm-nfp-hero-gilded-frame")?.getBoundingClientRect().height ?? 0,
    locks: document.querySelectorAll(".ksm-nfp-tile-lock-icon").length,
    border: getComputedStyle(document.querySelector(".ksm-nfp-hero-gilded-frame") || document.body)
      .borderImageSource,
  }));
}

const browser = await chromium.launch({ headless: true, args: ["--no-sandbox"] });

for (const width of widths) {
  const height = width === 1024 ? 768 : width >= 1280 ? 900 : 844;
  const tag = `w${width}`;
  for (const theme of ["dark", "light"]) {
    const page = await browser.newPage({ viewport: { width, height } });
    await page.goto(`${base}/?v=${Date.now()}`, { waitUntil: "networkidle" });
    await setTheme(page, theme);
    await setScene(page, theme === "light" ? "light" : "dark");
    await waitHome(page);
    const m = await metrics(page);
    const file = `${out}/museum-prod-${tag}-home-${theme}.png`;
    await page.screenshot({ path: file, fullPage: false });
    console.log(file, m);
    await page.close();
  }
}

await browser.close();
console.log("done", base);