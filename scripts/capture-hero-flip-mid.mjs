#!/usr/bin/env node
import { chromium } from "playwright";
import { mkdirSync } from "node:fs";

const base = process.env.SITE_URL || "https://artometrics.com";
const out = "/opt/cursor/artifacts";
mkdirSync(out, { recursive: true });

const VARIANTS = [0, 1, 2];
const labels = ["vertical-lr", "horizontal-tb", "vertical-rl"];

const browser = await chromium.launch({ headless: true, args: ["--no-sandbox"] });
const page = await browser.newPage({ viewport: { width: 390, height: 844 } });

await page.goto(`${base}/?v=${Date.now()}`, { waitUntil: "networkidle" });
await page.waitForSelector("[data-nfp-one-screen]", { timeout: 45000 });

for (let v = 0; v < VARIANTS.length; v++) {
  await page.evaluate(() => {
    localStorage.setItem("artometrics-museum-scene", "dark");
    document.documentElement.setAttribute("data-museum-scene", "dark");
    document.documentElement.setAttribute("data-theme", "dark");
  });
  await page.reload({ waitUntil: "networkidle" });
  await page.waitForSelector("[data-nfp-hero-carousel]", { timeout: 30000 });
  await page.waitForFunction(
    () => typeof document.querySelector("[data-nfp-hero-carousel]")?.nfpHeroGo === "function",
    { timeout: 15000 },
  );

  const waitMs = await page.evaluate((variant) => {
    const root = document.querySelector("[data-nfp-hero-carousel]");
    return root.nfpHeroMidFlipMs(variant);
  }, VARIANTS[v]);

  await page.evaluate((variant) => {
    const root = document.querySelector("[data-nfp-hero-carousel]");
    root.nfpHeroGo(1, { variant });
  }, VARIANTS[v]);

  await page.waitForTimeout(Math.round(waitMs));
  await page.screenshot({ path: `${out}/hero-flip-mid-w390-${labels[v]}.png`, fullPage: false });
}

await browser.close();
console.log("saved hero flip mid shots to", out);