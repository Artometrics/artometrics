#!/usr/bin/env node
import { chromium } from "playwright";
import { mkdirSync } from "node:fs";

const base = process.env.SITE_URL || "https://artometrics.com";
const out = "/opt/cursor/artifacts";
mkdirSync(out, { recursive: true });

async function setTheme(page, theme) {
  await page.evaluate((t) => {
    document.documentElement.dataset.artometricsTheme = t;
    localStorage.setItem("artometrics-theme", t);
  }, theme);
  await page.waitForTimeout(250);
}

async function waitHome(page) {
  await page.waitForSelector("[data-nfp-hero-carousel]", { timeout: 45000 });
  await page.waitForSelector("[data-nfp-grid-carousel]", { timeout: 45000 });
  await page.waitForSelector("[data-nfp-grid-dot]", { timeout: 45000 });
}

async function showGridPage(page, index) {
  await page.evaluate((i) => {
    const dots = document.querySelectorAll("[data-nfp-grid-dot]");
    if (dots[i]) dots[i].click();
  }, index);
  await page.waitForTimeout(500);
}

async function showListPage(page, index) {
  await page.evaluate((i) => {
    const dots = document.querySelectorAll("[data-nfp-list-dot]");
    if (dots[i]) dots[i].click();
  }, index);
  await page.waitForTimeout(400);
}

const browser = await chromium.launch({ headless: true, args: ["--no-sandbox"] });
const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
const hero = () => page.locator(".ksm-nfp-hero-carousel");

for (const theme of ["dark", "light"]) {
  await page.goto(`${base}/?v=${Date.now()}`, { waitUntil: "networkidle" });
  await setTheme(page, theme);
  await waitHome(page);
  await hero().scrollIntoViewIfNeeded();
  await page.waitForTimeout(600);
  await hero().screenshot({ path: `${out}/home-390-hero-rest-${theme}.png` });
}

await page.goto(`${base}/?v=${Date.now()}`, { waitUntil: "networkidle" });
await setTheme(page, "dark");
await waitHome(page);
await hero().scrollIntoViewIfNeeded();
await page.evaluate(() => {
  const root = document.querySelector("[data-nfp-hero-carousel]");
  if (root && typeof root.nfpHeroGo === "function") root.nfpHeroGo(1);
});
await page.waitForTimeout(320);
await hero().screenshot({ path: `${out}/home-390-hero-mid-flip.png` });

for (const [idx, label] of [
  [0, "arts"],
  [1, "sports"],
]) {
  await page.goto(`${base}/?v=${Date.now()}`, { waitUntil: "networkidle" });
  await setTheme(page, "dark");
  await waitHome(page);
  await showGridPage(page, idx);
  const gridSection = page.locator(".ksm-nfp-grid-section");
  await gridSection.scrollIntoViewIfNeeded();
  await page.waitForTimeout(400);
  await gridSection.screenshot({ path: `${out}/home-390-grid-${label}.png` });
}

for (const [idx, name] of [
  [0, "1"],
  [1, "2"],
]) {
  await page.goto(`${base}/?v=${Date.now()}`, { waitUntil: "networkidle" });
  await setTheme(page, "dark");
  await waitHome(page);
  if (idx > 0) await showListPage(page, idx);
  const rows = page.locator(".ksm-nfp-rows");
  await rows.scrollIntoViewIfNeeded();
  await page.waitForTimeout(350);
  await rows.screenshot({ path: `${out}/home-390-list-page-${name}.png` });
}

await page.goto(`${base}/?v=${Date.now()}`, { waitUntil: "networkidle" });
await setTheme(page, "dark");
await waitHome(page);
const foot = page.locator(".ksm-nfp-foot");
await foot.scrollIntoViewIfNeeded();
await page.waitForTimeout(300);
await page.screenshot({
  path: `${out}/home-390-footer.png`,
  clip: { x: 0, y: 680, width: 390, height: 164 },
});

await browser.close();
console.log("saved screenshots to", out);