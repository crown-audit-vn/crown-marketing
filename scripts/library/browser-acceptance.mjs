#!/usr/bin/env node
/**
 * Headless acceptance: console errors, network failures, interactive flows (Kreston IA shell).
 */
import { chromium } from "playwright";

const base = (process.argv[2] || "http://127.0.0.1:5008").replace(/\/$/, "");

const routes = [
  { name: "home", path: "/" },
  { name: "ke-toan", path: "/ke-toan/" },
  { name: "tt99-hub", path: "/ke-toan/che-do-ke-toan/tt99-2025/" },
  { name: "chuong-1", path: "/ke-toan/che-do-ke-toan/tt99-2025/chuong-1/" },
  { name: "phuluc2", path: "/ke-toan/che-do-ke-toan/tt99-2025/phu-luc-2/" },
  { name: "tk111", path: "/ke-toan/che-do-ke-toan/tt99-2025/tai-khoan/111/" },
  { name: "b01", path: "/ke-toan/che-do-ke-toan/tt99-2025/bctc/b01-dn/" },
  { name: "vas01", path: "/ke-toan/chuan-muc-ke-toan/vas-01/" },
  { name: "vsa200", path: "/kiem-toan/chuan-muc-kiem-toan/vsa-200/" },
  { name: "gdlk", path: "/giao-dich-lien-ket/" },
  { name: "tt99-tt200", path: "/ke-toan/che-do-ke-toan/tt99-2025/so-sanh-tt200/" },
];

/** @type {string[]} */
const consoleErrors = [];
/** @type {string[]} */
const failedRequests = [];
/** @type {string[]} */
const assertions = [];

async function noHorizontalOverflow(page, label) {
  const bad = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1);
  if (bad) assertions.push(`horizontal overflow: ${label}`);
}

/** @type {{ path: string, name: string, checks: string[] }[]} */
const layoutRoutes = [
  { name: "vas-hub", path: "/ke-toan/chuan-muc-ke-toan/", checks: ["hub-grid", "hub-card", "crown-block", "doc-nav"] },
  { name: "vsa-hub", path: "/kiem-toan/chuan-muc-kiem-toan/", checks: ["hub-grid", "hub-card"] },
  { name: "ke-toan-hub", path: "/ke-toan/", checks: ["crown-block", "hub-grid"] },
  { name: "bctc-hub", path: "/ke-toan/che-do-ke-toan/tt99-2025/bctc/", checks: ["bctc-hub-grid", "crown-block"] },
  { name: "compare-tt200", path: "/ke-toan/che-do-ke-toan/tt99-2025/so-sanh-tt200/", checks: ["compare-table", "crown-block"] },
  { name: "gdlk-hub", path: "/giao-dich-lien-ket/", checks: ["crown-block", "hub-outline"] },
];

async function assertMainLayout(page, route, vpTag) {
  const url = base + route.path;
  const res = await page.goto(url, { waitUntil: "networkidle" });
  if (!res || res.status() >= 400) {
    assertions.push(`HTTP ${res?.status()} layout ${route.name} (${vpTag})`);
    return;
  }
  await noHorizontalOverflow(page, `layout ${route.name} (${vpTag})`);
  for (const sel of route.checks) {
    const el = page.locator(`.${sel}`).first();
    if ((await el.count()) === 0) {
      assertions.push(`missing .${sel} on ${route.name} (${vpTag})`);
      continue;
    }
    const info = await el.evaluate((node, className) => {
      const s = getComputedStyle(node);
      const r = node.getBoundingClientRect();
      return {
        className,
        display: s.display,
        paddingTop: parseFloat(s.paddingTop) || 0,
        gap: s.gap,
        width: r.width,
        height: r.height,
      };
    }, sel);
    if (sel === "hub-grid" && info.display !== "grid") {
      assertions.push(`${route.name} (${vpTag}): .hub-grid display=${info.display}, expected grid`);
    }
    if (sel === "hub-card") {
      if (info.display === "inline") {
        assertions.push(`${route.name} (${vpTag}): .hub-card still inline`);
      }
      if (info.paddingTop < 8) {
        assertions.push(`${route.name} (${vpTag}): .hub-card padding too small (${info.paddingTop}px)`);
      }
      if (info.height < 48) {
        assertions.push(`${route.name} (${vpTag}): .hub-card height ${info.height}px too small`);
      }
    }
    if (sel === "doc-nav" && info.display !== "grid") {
      assertions.push(`${route.name} (${vpTag}): .doc-nav display=${info.display}, expected grid`);
    }
    if (sel === "crown-block" && info.paddingTop < 8) {
      assertions.push(`${route.name} (${vpTag}): .crown-block unstyled padding`);
    }
    if (sel === "bctc-hub-grid" && info.display !== "grid") {
      assertions.push(`${route.name} (${vpTag}): .bctc-hub-grid display=${info.display}`);
    }
    if (sel === "compare-table" && info.display !== "table") {
      assertions.push(`${route.name} (${vpTag}): .compare-table display=${info.display}`);
    }
  }
}

async function main() {
  const browser = await chromium.launch({ headless: true });

  for (const vp of [
    { w: 1440, h: 900, tag: "desktop" },
    { w: 390, h: 844, tag: "mobile390" },
    { w: 360, h: 800, tag: "mobile360" },
  ]) {
    const context = await browser.newContext({ viewport: { width: vp.w, height: vp.h } });
    const page = await context.newPage();
    let allow404Console = false;

    page.on("console", (msg) => {
      if (msg.type() !== "error") return;
      if (allow404Console) return;
      consoleErrors.push(`[${vp.tag}][${page.url()}] ${msg.text()}`);
    });
    page.on("pageerror", (err) => consoleErrors.push(`[pageerror] ${err.message}`));
    page.on("requestfailed", (req) => {
      const err = req.failure()?.errorText || "";
      if (err.includes("ERR_ABORTED")) return;
      failedRequests.push(`${req.url()} — ${err}`);
    });

    for (const r of routes) {
      const url = base + r.path;
      const res = await page.goto(url, { waitUntil: "networkidle" });
      if (!res || res.status() >= 400) assertions.push(`HTTP ${res?.status()} for ${r.name} (${vp.tag})`);
      await noHorizontalOverflow(page, `${r.name} (${vp.tag})`);
    }

    if (vp.tag === "desktop" || vp.tag === "mobile390") {
      for (const lr of layoutRoutes) {
        await assertMainLayout(page, lr, vp.tag);
      }
    }

    await context.close();
  }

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

  // Library mega-menu
  await page.goto(base + "/", { waitUntil: "domcontentloaded" });
  await page.click(".libbtn");
  await page.waitForSelector("#library-pop:not([hidden])");
  await page.click('#library-pop a[href*="tt99-2025"]');

  // Home sidebar + filter
  await page.goto(base + "/", { waitUntil: "domcontentloaded" });
  await page.fill("#treeFilter", "BCTC");
  await page.click('[data-a="open"]');

  // Sidebar clickable icons + tree expand persistence (Library tree)
  await page.evaluate(() => sessionStorage.removeItem("crown-tree:lib"));
  await page.goto(base + "/", { waitUntil: "domcontentloaded" });
  await page.waitForFunction(() => document.documentElement.classList.contains("tree-restored"));
  const soonIcons = await page.locator("#tree li.soon a.tree-nav .nav-go").count();
  if (soonIcons > 0) assertions.push(`soon items must not have nav-go icons, found ${soonIcons}`);
  const hubIcons = await page.locator('#tree a.tree-nav[href="/kiem-toan/"] .nav-go').count();
  if (hubIcons !== 1) assertions.push(`expected nav-go on Kiểm toán link, got ${hubIcons}`);
  await page.locator('#tree li[data-branch-id="kiem-toan"] > .row > .tw').click();
  await page.locator('#tree a.tree-nav[href="/ke-toan/chuan-muc-ke-toan/"]').click();
  await page.waitForURL("**/ke-toan/chuan-muc-ke-toan/**");
  await page.waitForFunction(() => document.documentElement.classList.contains("tree-restored"));
  const ktOpen = await page.locator('#tree li[data-branch-id="kiem-toan"].open').count();
  if (ktOpen !== 1) assertions.push("Kiểm toán branch should stay expanded after hub navigation");
  const vasCur = await page.locator('#tree a.tree-nav.cur[href="/ke-toan/chuan-muc-ke-toan/"]').count();
  if (vasCur !== 1) assertions.push("VAS hub should be marked .cur after navigation");

  // TT99 doc tree: multi-chapter expand + link navigation
  await page.evaluate(() => sessionStorage.removeItem("crown-tree:doc"));
  await page.goto(base + "/ke-toan/che-do-ke-toan/tt99-2025/chuong-1/", { waitUntil: "domcontentloaded" });
  await page.waitForFunction(() => document.documentElement.classList.contains("tree-restored"));
  await page.locator('#tree li[data-branch-id="c2"] > .row > .tw').click();
  await page.locator('#tree li[data-branch-id="phu-luc"] > .row > .tw').click();
  const dieu1 = page.locator('#tree a.tree-nav[href*="chuong-1#dieu-1"]').first();
  if (await dieu1.count()) {
    await dieu1.click();
    await page.waitForURL("**/chuong-1/**");
    await page.waitForFunction(() => document.documentElement.classList.contains("tree-restored"));
    const c2Open = await page.locator('#tree li[data-branch-id="c2"].open').count();
    const plOpen = await page.locator('#tree li[data-branch-id="phu-luc"].open').count();
    if (c2Open !== 1 || plOpen !== 1) {
      assertions.push(`TT99 branches collapsed after Điều click (c2=${c2Open}, phu-luc=${plOpen})`);
    }
  }

  // Account explorer on TK111
  await page.goto(base + "/ke-toan/che-do-ke-toan/tt99-2025/tai-khoan/111/", { waitUntil: "domcontentloaded" });
  const bc = await page.locator(".locbar .crumb a").count();
  if (bc < 2) assertions.push(`TK111 locbar too short: ${bc} links`);
  await page.selectOption("#loaiFlt", "1");
  await page.fill("#treeFilter", "112");
  const crumbMid = page.locator("#crumb-middle");
  if (!(await crumbMid.isVisible())) {
    await page.locator(".crumb-toggle .more").click();
  }
  await page.locator('.locbar a[href$="/tt99-2025/"]').first().click();

  // Phụ lục II tabs + catalog
  await page.goto(base + "/ke-toan/che-do-ke-toan/tt99-2025/phu-luc-2/", { waitUntil: "domcontentloaded" });
  await page.click('button[data-tab-target="nguyen-van"]');
  await page.click('button[data-tab-target="danh-muc"]');
  await page.fill("#coaCatSearch", "111");
  await page.click('a.coa-card[data-code="111"]');
  await page.waitForURL("**/tai-khoan/111/**");

  await page.click('button[data-tab-target="tra-cuu"]');
  await page.waitForSelector('#tk-111-panel-tra-cuu:not([hidden])');

  // BCTC drawer (bpanel)
  await page.goto(base + "/ke-toan/che-do-ke-toan/tt99-2025/bctc/b01-dn/", { waitUntil: "networkidle" });
  const b01Height = await page.evaluate(() => document.documentElement.scrollHeight);
  if (b01Height > 10000) assertions.push(`B01-DN page too tall: ${b01Height}px`);
  await page.waitForFunction(
    () => window.CROWN_LIBRARY?.bctcLines && Object.keys(window.CROWN_LIBRARY.bctcLines).length > 0,
    null,
    { timeout: 15000 }
  );
  await page.click('a.bctc-line-link[data-line="110"]');
  await page.waitForSelector("#bpanel.open", { timeout: 5000 });

  async function assertGlossaryAzScroll(glossaryPath, viewport, vpTag) {
    await page.setViewportSize(viewport);
    await page.goto(base + glossaryPath, { waitUntil: "domcontentloaded" });
    const anchorMargin = await page.evaluate((targetId) => {
      const el = document.getElementById(targetId) || document.querySelector(".glossary-letter");
      const marginFromEl = el
        ? parseFloat(getComputedStyle(el).scrollMarginTop) || 0
        : 0;
      if (marginFromEl > 0) return marginFromEl;
      const html = document.documentElement;
      const scrollPad = parseFloat(getComputedStyle(html).scrollPaddingTop) || 0;
      const topH = parseFloat(getComputedStyle(html).getPropertyValue("--top-h")) || 60;
      return scrollPad > 0 ? scrollPad : topH;
    }, "letter-a");
    const chips = page.locator(".glossary-az a");
    const count = await chips.count();
    if (count < 2) {
      assertions.push(`glossary ${glossaryPath} (${vpTag}): A–Z bar has too few chips (${count})`);
      return;
    }

    async function clickChip(locator, name) {
      if ((await locator.count()) === 0) {
        assertions.push(`glossary ${glossaryPath} (${vpTag}): missing chip ${name}`);
        return;
      }
      const chip = locator.first();
      const href = await chip.getAttribute("href");
      if (!href?.startsWith("#")) {
        assertions.push(`glossary ${glossaryPath} (${vpTag}): chip ${name} has no hash href`);
        return;
      }
      const id = decodeURIComponent(href.slice(1));
      await chip.click({ force: true });
      await page.waitForTimeout(600);
      const ok = await page
        .waitForFunction(
          (targetId) => {
            const el = document.getElementById(targetId);
            if (!el) return false;
            const headerBottom = document.querySelector(".top")?.getBoundingClientRect().bottom ?? 60;
            const top = el.getBoundingClientRect().top;
            return top >= headerBottom - 4 && top <= headerBottom + 96;
          },
          id,
          { timeout: 5000 }
        )
        .then(() => true)
        .catch(() => false);
      if (!ok) {
        assertions.push(
          `glossary ${glossaryPath} (${vpTag}): chip "${name}" target #${id} not aligned below sticky header`
        );
      }
    }

    await clickChip(chips.first(), "first");
    await clickChip(page.locator('.glossary-az a:has-text("A")'), "A");
    await clickChip(page.locator('.glossary-az a:has-text("Đ")'), "Đ");
    await clickChip(chips.last(), "last");
  }

  for (const vp of [
    { tag: "desktop1440", size: { width: 1440, height: 900 } },
    { tag: "mobile390", size: { width: 390, height: 844 } },
  ]) {
    await assertGlossaryAzScroll("/ke-toan/thuat-ngu/", vp.size, vp.tag);
  }

  // Glossary popover
  await page.goto(base + "/ke-toan/chuan-muc-ke-toan/vas-01/", { waitUntil: "domcontentloaded" });
  const term = page.locator(".term-ref").first();
  if (await term.count()) {
    await term.click();
    await page.waitForSelector("#termPopover.open", { timeout: 3000 });
  }

  // Reading prefs (Aa popover)
  await page.goto(base + "/ke-toan/che-do-ke-toan/tt99-2025/tai-khoan/111/", { waitUntil: "domcontentloaded" });
  await page.click("#aa-btn", { force: true });
  await page.waitForSelector("#aa-pop.open");
  await page.click('#aa-pop button[data-fs="lg"]');
  await page.click('#aa-pop button[data-bg="ivory"]');

  // TT200 compare filters
  await page.goto(base + "/ke-toan/che-do-ke-toan/tt99-2025/so-sanh-tt200/", { waitUntil: "domcontentloaded" });
  await page.locator(".compare-filter").first().fill("112");
  await page.goto(base + "/ke-toan/che-do-ke-toan/tt99-2025/so-sanh-tt200/chuyen-doi-ma-so/", { waitUntil: "domcontentloaded" });
  await page.fill("#mapSearch", "215");

  // Search dialog
  await page.keyboard.press("Control+k");
  await page.waitForFunction(() => document.getElementById("kvn-search-dialog")?.open);
  await page.fill("#searchInput", "Thông tư");
  await page.waitForTimeout(800);
  await page.keyboard.press("Escape");

  allow404Console = true;
  await page.goto(base + "/does-not-exist-404-test/", { waitUntil: "domcontentloaded" });
  allow404Console = false;

  await browser.close();

  console.log(`Assertion failures: ${assertions.length}`);
  console.log(`Console errors: ${consoleErrors.length}`);
  console.log(`Failed network: ${failedRequests.length}`);
  if (assertions.length) assertions.forEach((e) => console.error(" ", e));
  if (consoleErrors.length) consoleErrors.forEach((e) => console.error(" ", e));
  if (failedRequests.length) failedRequests.forEach((e) => console.error(" ", e));

  const fail =
    assertions.length > 0 ||
    consoleErrors.length > 0 ||
    failedRequests.some((u) => !u.includes("404"));
  process.exit(fail ? 1 : 0);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});