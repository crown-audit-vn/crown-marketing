#!/usr/bin/env node
/** Parity screenshots for library Kreston IA rebuild (1280×900). */
import { chromium } from "playwright";
import { mkdirSync } from "node:fs";

const base = (process.argv[2] || "http://127.0.0.1:5008").replace(/\/$/, "");
const out = "/opt/cursor/artifacts";
mkdirSync(out, { recursive: true });

const browser = await chromium.launch({ headless: true });
const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });

async function snap(name, path, before) {
  await page.goto(base + path, { waitUntil: "networkidle" });
  if (before) await before();
  await page.waitForTimeout(400);
  await page.screenshot({ path: `${out}/${name}` });
  console.log("saved", name);
}

await snap("parity-home.png", "/");
await snap("parity-ketoan.png", "/ke-toan/");
await snap("parity-tt99.png", "/ke-toan/che-do-ke-toan/tt99-2025/");
await snap("parity-phuluc2.png", "/ke-toan/che-do-ke-toan/tt99-2025/phu-luc-2/", async () => {
  await page.click('button[data-tab-target="danh-muc"]');
  await page.fill("#coaCatSearch", "Tiền");
});
await snap("parity-tk111-quick.png", "/ke-toan/che-do-ke-toan/tt99-2025/tai-khoan/111/", async () => {
  await page.click('button[data-tab-target="tra-cuu"]');
  await page.waitForSelector('#tk-111-panel-tra-cuu:not([hidden])');
});
await snap("parity-sosanh-tt200.png", "/ke-toan/che-do-ke-toan/tt99-2025/so-sanh-tt200/");
await snap("parity-b01-drawer.png", "/ke-toan/che-do-ke-toan/tt99-2025/bctc/b01-dn/", async () => {
  await page.waitForFunction(
    () => window.CROWN_LIBRARY?.bctcLines && Object.keys(window.CROWN_LIBRARY.bctcLines).length > 0
  );
  await page.click('a.bctc-line-link[data-line="110"]');
  await page.waitForSelector("#bctcDrawer.open");
  await page.waitForFunction(() => {
    const drawer = document.getElementById("bctcDrawer");
    return drawer?.dataset.transitionState === "open" || drawer?.classList.contains("open");
  });
  await page.waitForTimeout(300);
});

await browser.close();