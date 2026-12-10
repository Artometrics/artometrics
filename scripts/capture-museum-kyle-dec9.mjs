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
  await page.waitForTimeout(250);
}

async function setScene(page, scene) {
  await page.evaluate((s) => {
    localStorage.setItem("artometrics-museum-scene", s);
    document.documentElement.setAttribute("data-museum-scene", s);
    if (s === "light") {
      document.documentElement.setAttribute("data-theme", "light");
      document.body.style.background = "#ffffff";
    } else if (s === "dark") {
      document.documentElement.setAttribute("data-theme", "dark");
      document.body.style.background = "";
    }
  }, scene);
  await page.reload({ waitUntil: "networkidle" });
  await page.waitForTimeout(400);
}

async function waitHome(page) {
  await page.waitForSelector("[data-nfp-one-screen]", { timeout: 45000 });
}

async function openAppearance(page) {
  await page.locator("#appearance-toggle").click();
  await page.waitForSelector("#appearance-panel:not([hidden])", { timeout: 10000 });
  await page.waitForTimeout(300);
}

async function openMenu(page) {
  await page.locator("#open-menu").click();
  await page.waitForSelector("#nav-overlay:not([hidden])", { timeout: 10000 });
  await page.waitForTimeout(350);
}

const browser = await chromium.launch({ headless: true, args: ["--no-sandbox"] });

for (const [width, height] of [
  [390, 844],
  [430, 932],
]) {
  const tag = `w${width}`;
  const page = await browser.newPage({ viewport: { width, height } });

  for (const theme of ["dark", "light"]) {
    await page.goto(`${base}/?v=${Date.now()}`, { waitUntil: "networkidle" });
    await setTheme(page, theme);
    await setScene(page, theme === "light" ? "light" : "dark");
    await waitHome(page);
    await page.screenshot({ path: `${out}/museum-${tag}-home-${theme}.png`, fullPage: false });
  }

  await page.goto(`${base}/?v=${Date.now()}`, { waitUntil: "networkidle" });
  await setScene(page, "dark");
  await waitHome(page);
  await openAppearance(page);
  await page.screenshot({ path: `${out}/museum-${tag}-picker-open.png`, fullPage: false });
  await page.locator("#appearance-toggle").click();

  for (const scene of ["flower", "flame", "star"]) {
    await page.goto(`${base}/?v=${Date.now()}`, { waitUntil: "networkidle" });
    await setScene(page, scene);
    await waitHome(page);
    await page.screenshot({ path: `${out}/museum-${tag}-home-${scene}.png`, fullPage: false });
  }

  await page.goto(`${base}/?v=${Date.now()}`, { waitUntil: "networkidle" });
  await setScene(page, "custom");
  await waitHome(page);
  await openAppearance(page);
  await page.getByRole("radio", { name: "Custom color" }).click();
  await page.waitForSelector("#museum-custom-panel:not([hidden])", { timeout: 5000 });
  await page.screenshot({ path: `${out}/museum-${tag}-home-custom-wheel.png`, fullPage: false });
  await page.locator("#appearance-toggle").click();

  await page.goto(`${base}/?v=${Date.now()}`, { waitUntil: "networkidle" });
  await setScene(page, "flower");
  await waitHome(page);
  await openMenu(page);
  await page.screenshot({ path: `${out}/museum-${tag}-search-overlay.png`, fullPage: false });

  await page.close();
}

for (const [width, height, tag] of [
  [390, 844, "w390"],
  [430, 932, "w430"],
]) {
  const franchise = await browser.newPage({ viewport: { width, height } });
  await franchise.goto(`${base}/franchise?v=${Date.now()}`, { waitUntil: "networkidle" });
  await franchise.evaluate(() => {
    localStorage.setItem("artometrics-museum-scene", "flower");
  });
  await franchise.reload({ waitUntil: "networkidle" });
  await franchise.waitForTimeout(500);
  await franchise.screenshot({ path: `${out}/museum-${tag}-franchise-flower.png`, fullPage: false });
  await franchise.close();
}
await browser.close();

console.log("saved to", out);