#!/usr/bin/env node
import { chromium, webkit, devices } from "playwright";
import { mkdirSync } from "node:fs";

const base = process.env.ASTRO_ORIGIN || "http://127.0.0.1:8082";
const out = "/opt/cursor/artifacts/newspaper-go-live";
mkdirSync(out, { recursive: true });

async function setTheme(page, theme) {
  await page.evaluate((t) => {
    document.documentElement.dataset.artometricsTheme = t;
    localStorage.setItem("artometrics-theme", t);
  }, theme);
  await page.waitForTimeout(150);
}

async function desktopShots(browser, label) {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  for (const theme of ["light", "dark"]) {
    await page.goto(`${base}/`, { waitUntil: "networkidle" });
    await setTheme(page, theme);
    await page.waitForSelector(".ksm-nfp-mast, .ksm-nfp-hero, .newspaper-site", { timeout: 15000 });
    await page.screenshot({ path: `${out}/home-1440-${theme}-${label}.png`, fullPage: true });
    await page.goto(`${base}/franchise`, { waitUntil: "networkidle" });
    await setTheme(page, theme);
    await page.waitForSelector(".report-page, .eg-shell, article", { timeout: 15000 });
    await page.screenshot({ path: `${out}/franchise-1440-${theme}-${label}.png`, fullPage: false });
  }
  await page.close();
}

async function iphoneShots(browser, label) {
  const context = await browser.newContext({ ...devices["iPhone 13"] });
  const page = await context.newPage();
  for (const theme of ["light", "dark"]) {
    await page.goto(`${base}/`, { waitUntil: "networkidle" });
    await setTheme(page, theme);
    await page.waitForSelector(".ksm-nfp-mast, .ksm-nfp-hero, .newspaper-site", { timeout: 15000 });
    await page.screenshot({ path: `${out}/home-iphone-${theme}-${label}.png`, fullPage: true });
    await page.goto(`${base}/franchise`, { waitUntil: "networkidle" });
    await setTheme(page, theme);
    await page.waitForTimeout(400);
    await page.screenshot({ path: `${out}/franchise-iphone-${theme}-${label}.png`, fullPage: false });
  }
  await context.close();
}

let failed = false;
for (const [name, launcher] of [
  ["webkit", webkit],
  ["chromium", chromium],
]) {
  const launchOpts =
    name === "chromium" ? { headless: true, args: ["--no-sandbox"] } : { headless: true };
  try {
    const browser = await launcher.launch(launchOpts);
    await desktopShots(browser, name);
    await iphoneShots(browser, name);
    await browser.close();
    console.log("ok", name);
  } catch (e) {
    failed = true;
    console.error("fail", name, e.message);
  }
}
if (failed) process.exit(1);