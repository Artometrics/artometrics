#!/usr/bin/env node
import { chromium } from "playwright";
import { mkdirSync } from "node:fs";

const base = process.env.SITE_URL || "https://artometrics.com";
const out = "/opt/cursor/artifacts";
mkdirSync(out, { recursive: true });

async function setTheme(page, theme) {
  await page.evaluate((t) => {
    document.documentElement.dataset.artometricsTheme = t;
    document.documentElement.dataset.theme = t;
    localStorage.setItem("artometrics-theme", t);
  }, theme);
  await page.waitForTimeout(300);
}

async function openMenu(page) {
  await page.locator("#open-menu").click();
  await page.waitForSelector("#nav-overlay:not([hidden])", { timeout: 15000 });
  await page.waitForTimeout(400);
}

async function waitHome(page) {
  await page.waitForSelector("header.mast #open-menu", { timeout: 45000 });
  await page.waitForSelector("[data-nfp-one-screen]", { timeout: 45000 });
  await page.waitForSelector('[data-nfp-carousel="tiles"]', { timeout: 45000 });
  await page.waitForSelector('[data-nfp-carousel="story"]', { timeout: 45000 });
}

async function dragMidSwipe(page, selector) {
  const box = await page.locator(selector).first().boundingBox();
  if (!box) return;
  const startX = box.x + box.width * 0.72;
  const y = box.y + box.height * 0.5;
  await page.mouse.move(startX, y);
  await page.mouse.down();
  await page.mouse.move(startX - box.width * 0.38, y, { steps: 8 });
  await page.waitForTimeout(120);
  await page.screenshot({
    path: `${out}/home-${selector.includes("hero") ? "hero" : selector.includes("tiles") ? "tiles" : "story"}-mid-swipe.png`,
    fullPage: false,
  });
  await page.mouse.up();
  await page.waitForTimeout(200);
}

const browser = await chromium.launch({ headless: true, args: ["--no-sandbox"] });

for (const width of [390, 430]) {
  const heights = width === 390 ? 844 : 932;
  const page = await browser.newPage({ viewport: { width, height: heights } });
  const tag = `w${width}`;

  for (const theme of ["light", "dark"]) {
    await page.goto(`${base}/?v=${Date.now()}`, { waitUntil: "networkidle" });
    await setTheme(page, theme);
    await waitHome(page);
    await page.screenshot({
      path: `${out}/home-${tag}-viewport-${theme}.png`,
      fullPage: false,
    });
  }

  await page.goto(`${base}/?v=${Date.now()}`, { waitUntil: "networkidle" });
  await setTheme(page, "dark");
  await waitHome(page);
  await openMenu(page);
  await page.screenshot({
    path: `${out}/home-${tag}-menu-open-dark.png`,
    fullPage: false,
  });
  await page.keyboard.press("Escape");
  await page.waitForTimeout(300);

  await page.goto(`${base}/?v=${Date.now()}`, { waitUntil: "networkidle" });
  await setTheme(page, "light");
  await waitHome(page);
  await openMenu(page);
  await page.screenshot({
    path: `${out}/home-${tag}-menu-open-light.png`,
    fullPage: false,
  });

  await page.goto(`${base}/?v=${Date.now()}`, { waitUntil: "networkidle" });
  await setTheme(page, "dark");
  await waitHome(page);
  await dragMidSwipe(page, ".ksm-nfp-os-hero");
  await page.screenshot({ path: `${out}/home-${tag}-hero-mid-swipe-dark.png`, fullPage: false });

  await page.goto(`${base}/?v=${Date.now()}`, { waitUntil: "networkidle" });
  await setTheme(page, "dark");
  await waitHome(page);
  const tiles = page.locator('[data-nfp-carousel="tiles"]');
  const tbox = await tiles.boundingBox();
  if (tbox) {
    await page.mouse.move(tbox.x + tbox.width * 0.7, tbox.y + tbox.height * 0.4);
    await page.mouse.down();
    await page.mouse.move(tbox.x + tbox.width * 0.25, tbox.y + tbox.height * 0.4, { steps: 8 });
    await page.waitForTimeout(120);
    await page.screenshot({ path: `${out}/home-${tag}-tiles-mid-swipe-dark.png`, fullPage: false });
    await page.mouse.up();
  }

  await page.goto(`${base}/?v=${Date.now()}`, { waitUntil: "networkidle" });
  await setTheme(page, "dark");
  await waitHome(page);
  const story = page.locator('[data-nfp-carousel="story"]');
  const sbox = await story.boundingBox();
  if (sbox) {
    await page.mouse.move(sbox.x + sbox.width * 0.75, sbox.y + sbox.height * 0.5);
    await page.mouse.down();
    await page.mouse.move(sbox.x + sbox.width * 0.2, sbox.y + sbox.height * 0.5, { steps: 8 });
    await page.waitForTimeout(120);
    await page.screenshot({ path: `${out}/home-${tag}-story-mid-swipe-dark.png`, fullPage: false });
    await page.mouse.up();
  }

  await page.close();
}

await browser.close();
console.log("saved to", out);