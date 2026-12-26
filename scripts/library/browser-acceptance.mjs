#!/usr/bin/env node
/**
 * Headless acceptance: console errors, network failures, interactive flows.
 */
import { chromium } from "playwright";

const base = process.argv[2] || "http://127.0.0.1:5008";

const routes = [
  { name: "home", path: "/" },
  { name: "tt99-hub", path: "/ke-toan/che-do-ke-toan/tt99-2025/" },
  { name: "phuluc2", path: "/ke-toan/che-do-ke-toan/tt99-2025/phu-luc-2/" },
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
    const err = req.failure()?.errorText || "";
    if (err.includes("ERR_ABORTED")) return;
    failedRequests.push(`${req.url()} — ${err}`);
  });

  for (const r of routes) {
    const url = base.replace(/\/$/, "") + r.path;
    const res = await page.goto(url, { waitUntil: "networkidle" });
    if (!res || res.status() >= 400) {
      consoleErrors.push(`HTTP ${res?.status()} for ${r.name}`);
    }
  }

  // Category mega-menu
  await page.goto(base + "/", { waitUntil: "domcontentloaded" });
  await page.click("#catBtn");
  await page.waitForSelector("#catMenu.open");
  await page.click('#catMenu a[href*="tt99-2025"]');

  // Home sidebar + filter
  await page.goto(base + "/", { waitUntil: "domcontentloaded" });
  await page.fill("#navFilter", "BCTC");
  await page.click("#navExpandAll");

  // Account explorer on TK111
  await page.goto(base + "/ke-toan/che-do-ke-toan/tt99-2025/tai-khoan/111/", { waitUntil: "domcontentloaded" });
  const bc = await page.locator(".breadcrumb a").count();
  if (bc < 4) consoleErrors.push(`TK111 breadcrumb too short: ${bc} links`);
  await page.selectOption("#accountLoaiFilter", "1");
  await page.fill("#accountFilter", "112");
  await page.click(".breadcrumb a[href$='/tt99-2025/']");

  // Phụ lục II tabs + catalog
  await page.goto(base + "/ke-toan/che-do-ke-toan/tt99-2025/phu-luc-2/", { waitUntil: "domcontentloaded" });
  await page.click('button[data-tab-target="nguyen-van"]');
  await page.click('button[data-tab-target="danh-muc"]');
  await page.fill("#coaCatSearch", "111");
  await page.click('a.coa-card[data-code="111"]');
  await page.waitForURL("**/tai-khoan/111/**");

  // Account tabs — Tra cứu nhanh
  await page.click('button[data-tab-target="tra-cuu"]');
  await page.waitForSelector('#tk-111-panel-tra-cuu:not([hidden])');

  // BCTC chips + drawer
  await page.goto(base + "/ke-toan/che-do-ke-toan/tt99-2025/bctc/b01-dn/", { waitUntil: "networkidle" });
  await page.waitForFunction(
    () => window.CROWN_LIBRARY?.bctcLines && Object.keys(window.CROWN_LIBRARY.bctcLines).length > 0,
    null,
    { timeout: 15000 }
  );
  await page.click('a.tk-chip[href*="tai-khoan/111"]');
  await page.waitForURL("**/tai-khoan/111/**");
  await page.goto(base + "/ke-toan/che-do-ke-toan/tt99-2025/bctc/b01-dn/", { waitUntil: "networkidle" });
  await page.waitForFunction(
    () => window.CROWN_LIBRARY?.bctcLines && Object.keys(window.CROWN_LIBRARY.bctcLines).length > 0,
    null,
    { timeout: 15000 }
  );
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.click('a.bctc-line-link[data-line="110"]');
  await page.waitForSelector("#bctcDrawer.open", { timeout: 5000 });
  await page.waitForFunction(() => {
    const drawer = document.getElementById("bctcDrawer");
    const close = drawer?.querySelector(".bctc-drawer-close");
    if (!drawer || !close) return false;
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

  // Glossary popover click + link
  await page.goto(base + "/ke-toan/chuan-muc-ke-toan/vas-01/", { waitUntil: "domcontentloaded" });
  const term = page.locator(".term-ref").first();
  if (await term.count()) {
    await term.click();
    await page.waitForSelector("#termPopover.open", { timeout: 3000 });
    await page.hover("#termPopover");
    const popLink = page.locator("#termPopover a").first();
    if (await popLink.count()) await popLink.click();
  }

  // Reading prefs
  await page.goto(base + "/ke-toan/che-do-ke-toan/tt99-2025/tai-khoan/111/", { waitUntil: "domcontentloaded" });
  await page.click('[data-reading="size"][data-value="19"]');
  await page.click('[data-reading="theme"][data-value="sepia"]');

  // TT200 compare filters
  await page.goto(base + "/ke-toan/che-do-ke-toan/tt99-2025/so-sanh-tt200/", { waitUntil: "domcontentloaded" });
  await page.locator(".compare-filter").first().fill("112");
  await page.goto(base + "/ke-toan/che-do-ke-toan/tt99-2025/so-sanh-tt200/chuyen-doi-ma-so/", { waitUntil: "domcontentloaded" });
  await page.fill("#mapSearch", "215");

  // Search
  await page.keyboard.press("Control+k");
  await page.waitForSelector("#searchOverlay.open");
  await page.fill("#searchInput", "Thông tư");
  await page.waitForTimeout(800);
  await page.keyboard.press("Escape");

  allow404Console = true;
  await page.goto(base + "/does-not-exist-404-test/", { waitUntil: "domcontentloaded" });
  allow404Console = false;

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