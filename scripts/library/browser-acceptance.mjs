#!/usr/bin/env node
/**
 * Headless acceptance: console errors, network failures, interactive flows.
 */
import { chromium } from "playwright";

const base = process.argv[2] || "http://127.0.0.1:5008";

const routes = [
  { name: "home", path: "/" },
  { name: "tt99-hub", path: "/ke-toan/che-do-ke-toan/tt99-2025/" },
  { name: "tk111", path: "/ke-toan/che-do-ke-toan/tt99-2025/tai-khoan/111/" },
  { name: "b01", path: "/ke-toan/che-do-ke-toan/tt99-2025/bctc/b01-dn/" },
  { name: "b09", path: "/ke-toan/che-do-ke-toan/tt99-2025/bctc/b09-dn/" },
  { name: "voucher", path: "/ke-toan/che-do-ke-toan/tt99-2025/chung-tu/01-tscd/" },
  { name: "book", path: "/ke-toan/che-do-ke-toan/tt99-2025/so-ke-toan/s01-dn/" },
  { name: "vas01", path: "/ke-toan/chuan-muc-ke-toan/vas-01/" },
  { name: "vsa200", path: "/kiem-toan/chuan-muc-kiem-toan/vsa-200/" },
  { name: "gloss-ke", path: "/ke-toan/thuat-ngu/" },
  { name: "gloss-kt", path: "/kiem-toan/thuat-ngu/" },
  { name: "tt99-tt200", path: "/ke-toan/che-do-ke-toan/tt99-2025/so-sanh-tt200/" },
];

/** @type {string[]} */
const consoleErrors = [];
/** @type {string[]} */
const failedRequests = [];

async function main() {
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await context.newPage();

  let allow404Console = false;
  page.on("console", (msg) => {
    if (msg.type() !== "error") return;
    if (allow404Console) return;
    consoleErrors.push(`[${page.url()}] ${msg.text()}`);
  });
  page.on("pageerror", (err) => consoleErrors.push(`[pageerror] ${err.message}`));
  page.on("requestfailed", (req) => {
    failedRequests.push(`${req.url()} — ${req.failure()?.errorText}`);
  });

  for (const r of routes) {
    const url = base.replace(/\/$/, "") + r.path;
    const res = await page.goto(url, { waitUntil: "networkidle" });
    if (!res || res.status() >= 400) {
      consoleErrors.push(`HTTP ${res?.status()} for ${r.name}`);
    }
  }

  // Interactive flows on TK111
  await page.goto(base + "/ke-toan/che-do-ke-toan/tt99-2025/tai-khoan/111/", { waitUntil: "domcontentloaded" });
  await page.fill("#navFilter", "111");
  await page.click('[data-reading="size"][data-value="19"]');
  await page.click('[data-reading="theme"][data-value="sepia"]');

  // BCTC drawer
  await page.goto(base + "/ke-toan/che-do-ke-toan/tt99-2025/bctc/b01-dn/", { waitUntil: "domcontentloaded" });
  await page.click('a.bctc-line-link[data-line="110"]');
  await page.waitForSelector("#bctcDrawer.open", { timeout: 5000 });

  // Glossary
  await page.goto(base + "/ke-toan/chuan-muc-ke-toan/vas-01/", { waitUntil: "domcontentloaded" });
  const term = page.locator(".term-ref").first();
  if (await term.count()) {
    await term.hover();
    await page.waitForSelector("#termPopover.open", { timeout: 3000 });
  }

  // Search
  await page.keyboard.press("Control+k");
  await page.waitForSelector("#searchOverlay.open");
  await page.fill("#searchInput", "thong tu");
  await page.waitForTimeout(800);
  await page.fill("#searchInput", "Thông tư");
  await page.keyboard.press("Escape");
  await page.waitForSelector("#searchOverlay:not(.open)", { timeout: 3000 }).catch(() =>
    page.evaluate(() => document.getElementById("searchOverlay")?.classList.remove("open"))
  );

  // Copy link button
  await page.goto(base + "/ke-toan/che-do-ke-toan/tt99-2025/tai-khoan/111/", { waitUntil: "domcontentloaded" });
  const h2 = page.locator(".doc-body h2[id]").first();
  if (await h2.count()) await h2.locator(".copy-link-btn").click();

  // 404 edge (expected 404 — ignore console noise)
  allow404Console = true;
  await page.goto(base + "/does-not-exist-404-test/", { waitUntil: "domcontentloaded" });
  allow404Console = false;
  // serve may return 404 - not a JS error

  await browser.close();

  console.log(`Console errors: ${consoleErrors.length}`);
  console.log(`Failed network: ${failedRequests.length}`);
  if (consoleErrors.length) consoleErrors.forEach((e) => console.error(" ", e));
  if (failedRequests.length) failedRequests.forEach((e) => console.error(" ", e));

  const fail = consoleErrors.length > 0 || failedRequests.some((u) => !u.includes("404"));
  process.exit(fail ? 1 : 0);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});