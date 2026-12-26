#!/usr/bin/env node
import { chromium } from "playwright";
import { mkdirSync } from "node:fs";

const base = (process.argv[2] || "http://127.0.0.1:5008").replace(/\/$/, "");
const out = "/opt/cursor/artifacts";
mkdirSync(out, { recursive: true });

const browser = await chromium.launch({ headless: true });
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });

await page.goto(base + "/", { waitUntil: "networkidle" });
await page.click("#catBtn");
await page.waitForSelector("#catMenu.open");
await page.screenshot({ path: `${out}/upgrade-home.png` });
console.log("saved upgrade-home.png");

await page.goto(base + "/ke-toan/che-do-ke-toan/tt99-2025/phu-luc-2/", { waitUntil: "networkidle" });
await page.fill("#coaSearch", "111");
await page.goto(base + "/ke-toan/che-do-ke-toan/tt99-2025/tai-khoan/111/", { waitUntil: "networkidle" });
await page.selectOption("#accountLoaiFilter", "1");
await page.goto(base + "/ke-toan/che-do-ke-toan/tt99-2025/phu-luc-2/", { waitUntil: "networkidle" });
await page.fill("#coaSearch", "Tiền mặt");
await page.screenshot({ path: `${out}/upgrade-phuluc2.png` });
console.log("saved upgrade-phuluc2.png");

await page.goto(base + "/ke-toan/che-do-ke-toan/tt99-2025/tai-khoan/111/", { waitUntil: "networkidle" });
await page.screenshot({ path: `${out}/upgrade-tk111.png` });
console.log("saved upgrade-tk111.png");

await page.setViewportSize({ width: 1280, height: 900 });
await page.goto(base + "/ke-toan/che-do-ke-toan/tt99-2025/bctc/b01-dn/", { waitUntil: "networkidle" });
await page.waitForFunction(
  () => window.CROWN_LIBRARY?.bctcLines && Object.keys(window.CROWN_LIBRARY.bctcLines).length > 0
);
await page.click('a.bctc-line-link[data-line="110"]');
await page.waitForSelector("#bctcDrawer.open");
await page.waitForFunction(() => {
  const drawer = document.getElementById("bctcDrawer");
  const close = drawer?.querySelector(".bctc-drawer-close");
  if (!drawer?.classList.contains("open") || !close) return false;
  const dr = drawer.getBoundingClientRect();
  const cr = close.getBoundingClientRect();
  const w = window.innerWidth;
  return (
    dr.right <= w &&
    dr.left >= 0 &&
    cr.right <= w &&
    drawer.scrollWidth <= drawer.clientWidth
  );
});
await page.screenshot({ path: `${out}/upgrade-b01.png` });
await page.setViewportSize({ width: 1440, height: 900 });
console.log("saved upgrade-b01.png");

await page.goto(base + "/ke-toan/chuan-muc-ke-toan/vas-01/", { waitUntil: "networkidle" });
await page.locator(".term-ref").first().click();
await page.waitForSelector("#termPopover.open");
await page.screenshot({ path: `${out}/upgrade-vas01-popover.png` });
console.log("saved upgrade-vas01-popover.png");

await browser.close();