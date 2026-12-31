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
  { name: "thue-hub", path: "/thue/" },
  { name: "thue-luat-108-ch1", path: "/thue/quan-ly-thue/luat-108-2025/chuong-1/" },
  { name: "thue-gtgt-nd181", path: "/thue/thue-gtgt/nd-181-2025/chuong-1/" },
  { name: "tt99-tt200", path: "/ke-toan/che-do-ke-toan/tt99-2025/so-sanh-tt200/" },
];

/** @type {string[]} */
const consoleErrors = [];
/** @type {string[]} */
const failedRequests = [];
/** @type {string[]} */
const assertions = [];

async function noHorizontalOverflow(page, label) {
  const metrics = await page.evaluate(() => {
    const w = window.innerWidth;
    const doc = document.documentElement.scrollWidth;
    const body = document.body?.scrollWidth ?? 0;
    const root = Math.max(doc, body);
    const rail = document.querySelector(".glossary-az-rail");
    let railOverflow = false;
    if (rail) {
      const rr = rail.getBoundingClientRect();
      railOverflow = rr.right > w + 1 || rr.left < -1;
    }
    return { root, w, railOverflow };
  });
  if (metrics.root > metrics.w + 1) {
    assertions.push(`horizontal overflow: ${label} (${metrics.root}px > ${metrics.w}px viewport)`);
  }
  if (metrics.railOverflow) {
    assertions.push(`glossary A–Z rail extends past viewport: ${label}`);
  }
}

/** @type {{ path: string, name: string, checks: string[] }[]} */
const layoutRoutes = [
  { name: "vas-hub", path: "/ke-toan/chuan-muc-ke-toan/", checks: ["hub-list", "hub-list-row", "crown-block", "doc-nav"] },
  { name: "vsa-hub", path: "/kiem-toan/chuan-muc-kiem-toan/", checks: ["hub-list", "hub-list-row"] },
  { name: "ke-toan-hub", path: "/ke-toan/", checks: ["crown-block", "hub-list"] },
  { name: "che-do-ke-toan-hub", path: "/ke-toan/che-do-ke-toan/", checks: ["hub-list", "hub-list-row"] },
  { name: "bctc-hub", path: "/ke-toan/che-do-ke-toan/tt99-2025/bctc/", checks: ["hub-list-stack", "crown-block"] },
  { name: "compare-tt200", path: "/ke-toan/che-do-ke-toan/tt99-2025/so-sanh-tt200/", checks: ["compare-table", "crown-block"] },
  { name: "gdlk-hub", path: "/giao-dich-lien-ket/", checks: ["crown-block", "hub-outline"] },
  {
    name: "nd255-ch1",
    path: "/giao-dich-lien-ket/nghi-dinh-thong-tu/nd255-2026/chuong-1/",
    checks: ["reading", "tree.doc"],
  },
  {
    name: "gdlk-ndtt-hub",
    path: "/giao-dich-lien-ket/nghi-dinh-thong-tu/",
    checks: ["crown-block", "hub-list"],
  },
  { name: "thue-hub-layout", path: "/thue/", checks: ["crown-block", "hub-list"] },
  {
    name: "thue-nd255-style",
    path: "/thue/quan-ly-thue/luat-108-2025/chuong-1/",
    checks: ["reading", "tree.doc"],
  },
];

async function assertTreeActiveLabelPadding(page, routeName, vpTag) {
  const info = await page.evaluate(() => {
    const cur = document.querySelector(".tree a.tree-nav.cur, .tree a.tree-nav.on, .acc-list .it.tree-nav.cur");
    if (!cur) return { skip: true };
    const lbl = cur.querySelector(".lbl, .nm") || cur;
    const curR = cur.getBoundingClientRect();
    const lblR = lbl.getBoundingClientRect();
    const gap = lblR.left - curR.left;
    const style = getComputedStyle(cur);
    const inset = parseFloat(style.getPropertyValue("--tree-nav-inset")) || 3;
    const padLeft = parseFloat(style.getPropertyValue("--tree-nav-pad-left")) || parseFloat(style.paddingLeft) || 0;
    const minGap = padLeft - inset;
    const rowNav = (liEl) =>
      liEl?.querySelector(":scope > .row > a.tree-nav, :scope > a.tree-nav") || null;
    let alignOk = true;
    const li = cur.closest("li");
    let inactiveLink = null;
    if (li?.parentElement) {
      for (const sibLi of li.parentElement.children) {
        if (sibLi === li || sibLi.tagName !== "LI") continue;
        const link = rowNav(sibLi);
        if (link && !link.classList.contains("cur") && !link.classList.contains("on")) {
          inactiveLink = link;
          break;
        }
      }
    }
    if (!inactiveLink && cur.closest(".acc-list")) {
      inactiveLink = cur.parentElement?.querySelector("a.it.tree-nav:not(.cur):not(.on)");
    }
    if (inactiveLink) {
      alignOk = Math.abs(inactiveLink.getBoundingClientRect().left - curR.left) < 1.5;
    }
    return { gap, minGap, alignOk, padLeft, inset };
  });
  if (info?.skip) return;
  if (info.gap < 5) {
    assertions.push(
      `${routeName} (${vpTag}): tree active label too close to accent (${info.gap.toFixed(1)}px from link edge)`
    );
  }
  if (!info.alignOk) {
    assertions.push(`${routeName} (${vpTag}): inactive tree labels misaligned vs active`);
  }
}

async function assertHubListNoEmptyStrip(page, routeName, vpTag) {
  const info = await page.evaluate(() => {
    const list = document.querySelector(".hub-list");
    const row = list?.querySelector(".hub-list-row");
    if (!list || !row) return null;
    const listR = list.getBoundingClientRect();
    const arrow = row.querySelector(".hub-list-arrow");
    if (!arrow) return { ok: false, reason: "missing arrow" };
    const arrowR = arrow.getBoundingClientRect();
    const strip = listR.right - arrowR.right;
    const meta = row.querySelector(".hub-list-meta");
    let metaArrowGap = null;
    if (meta && getComputedStyle(meta).display !== "none") {
      const mR = meta.getBoundingClientRect();
      metaArrowGap = arrowR.left - mR.right;
    }
    const tracks = getComputedStyle(list).gridTemplateColumns.split(" ").filter(Boolean).length;
    const cells = [...row.children].filter((c) => getComputedStyle(c).display !== "none").length;
    const codeHead = list.querySelector(".hub-list-col-code");
    const codeHeadVisible =
      codeHead && getComputedStyle(codeHead).display !== "none" && codeHead.offsetParent !== null;
    const hasBadge = [...row.querySelectorAll(".hub-list-badge")].some(
      (b) => getComputedStyle(b).display !== "none"
    );
    return { strip, metaArrowGap, tracks, cells, codeHeadVisible, hasBadge, listClass: list.className };
  });
  if (!info) return;
  if (info.strip > 22) {
    assertions.push(
      `${routeName} (${vpTag}): hub-list empty strip ${info.strip.toFixed(0)}px (arrow not at panel edge)`
    );
  }
  if (info.metaArrowGap != null && info.metaArrowGap < 5) {
    assertions.push(
      `${routeName} (${vpTag}): hub-list meta overlaps arrow (gap ${info.metaArrowGap.toFixed(1)}px)`
    );
  }
  if (info.cells > info.tracks) {
    assertions.push(
      `${routeName} (${vpTag}): hub-list row has ${info.cells} visible cells but ${info.tracks} grid tracks`
    );
  }
  if (info.listClass.includes("hub-list--no-code") && (info.codeHeadVisible || info.hasBadge)) {
    assertions.push(`${routeName} (${vpTag}): hub-list--no-code but code column still visible`);
  }
  if (!info.listClass.includes("hub-list--no-code") && !info.hasBadge && info.codeHeadVisible) {
    assertions.push(`${routeName} (${vpTag}): code header shown but row has no badges`);
  }
}

async function assertMainLayout(page, route, vpTag) {
  const url = base + route.path;
  const res = await page.goto(url, { waitUntil: "networkidle" });
  if (!res || res.status() >= 400) {
    assertions.push(`HTTP ${res?.status()} layout ${route.name} (${vpTag})`);
    return;
  }
  await noHorizontalOverflow(page, `layout ${route.name} (${vpTag})`);
  if (route.checks.includes("hub-list") && (await page.locator(".hub-list-row").count()) > 0) {
    await assertHubListNoEmptyStrip(page, route.name, vpTag);
  }
  if ((await page.locator(".tree a.tree-nav.cur, .tree a.tree-nav.on").count()) > 0) {
    await assertTreeActiveLabelPadding(page, route.name, vpTag);
  }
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
    if (sel === "hub-list" && info.display !== "grid") {
      assertions.push(`${route.name} (${vpTag}): .hub-list display=${info.display}, expected grid`);
    }
    if (sel === "hub-list-row") {
      if (info.display !== "grid") {
        assertions.push(`${route.name} (${vpTag}): .hub-list-row display=${info.display}, expected grid`);
      }
      if (info.height < 40) {
        assertions.push(`${route.name} (${vpTag}): .hub-list-row height ${info.height}px too small`);
      }
    }
    if (sel === "hub-list-stack" && info.display !== "block") {
      assertions.push(`${route.name} (${vpTag}): .hub-list-stack display=${info.display}`);
    }
    if (sel === "doc-nav" && info.display !== "grid") {
      assertions.push(`${route.name} (${vpTag}): .doc-nav display=${info.display}, expected grid`);
    }
    if (sel === "crown-block" && info.paddingTop < 8) {
      assertions.push(`${route.name} (${vpTag}): .crown-block unstyled padding`);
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
    { w: 820, h: 900, tag: "tablet820" },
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

    if (vp.tag === "desktop" || vp.tag === "tablet820" || vp.tag === "mobile390") {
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

  // Library tree scroll persists on inner .nodes (expanded branches)
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.evaluate(() => sessionStorage.removeItem("crown-tree:lib"));
  await page.goto(base + "/", { waitUntil: "domcontentloaded" });
  await page.waitForFunction(() => document.documentElement.classList.contains("tree-restored"));
  await page.click('[data-a="open"]');
  const targetScroll = await page.evaluate(() => {
    const tree = document.getElementById("tree");
    const port = window.CROWN_TREE?.scrollPort?.(tree) || tree?.querySelector(".nodes");
    if (!port) return { ratio: 0, max: 0 };
    const max = port.scrollHeight - port.clientHeight;
    if (max < 24) return { ratio: 0, max };
    port.scrollTop = max;
    window.CROWN_TREE?.save?.(tree);
    return { ratio: max > 0 ? port.scrollTop / max : 0, max };
  });
  if (targetScroll.max < 24) {
    assertions.push("library tree: .nodes not scrollable enough for persistence test");
  }
  await page.goto(base + "/ke-toan/chuan-muc-ke-toan/", { waitUntil: "domcontentloaded" });
  await page.goto(base + "/", { waitUntil: "domcontentloaded" });
  await page.waitForFunction(() => document.documentElement.classList.contains("tree-restored"));
  const restoredScroll = await page.evaluate(() => {
    const port = document.querySelector("#tree .nodes");
    if (!port) return { ratio: 0, top: 0 };
    const max = port.scrollHeight - port.clientHeight;
    const top = port.scrollTop;
    return { ratio: max > 0 ? top / max : 0, top, max };
  });
  if (targetScroll.ratio >= 0.85 && restoredScroll.max >= 24) {
    if (Math.abs(restoredScroll.ratio - targetScroll.ratio) > 0.12) {
      assertions.push(
        `library tree: scroll ratio not restored (${restoredScroll.ratio.toFixed(2)} vs saved ~${targetScroll.ratio.toFixed(2)}, ${restoredScroll.top}px scroll)`
      );
    }
  }

  // Mobile drawer uses same scroll port
  await page.setViewportSize({ width: 390, height: 720 });
  await page.evaluate(() => sessionStorage.removeItem("crown-tree:lib"));
  await page.goto(base + "/", { waitUntil: "domcontentloaded" });
  await page.waitForFunction(() => document.documentElement.classList.contains("tree-restored"));
  await page.click(".menu-btn");
  await page.waitForFunction(() => document.body.classList.contains("tree-open"));
  await page.click('[data-a="open"]');
  const mobileScrollTarget = await page.evaluate(() => {
    const tree = document.getElementById("tree");
    const port = window.CROWN_TREE?.scrollPort?.(tree);
    if (!port) return { ratio: 0, max: 0 };
    const max = port.scrollHeight - port.clientHeight;
    if (max < 24) return { ratio: 0, max };
    port.scrollTop = max;
    window.CROWN_TREE?.save?.(tree);
    return { ratio: max > 0 ? port.scrollTop / max : 0, max };
  });
  await page.goto(base + "/kiem-toan/", { waitUntil: "domcontentloaded" });
  await page.goto(base + "/", { waitUntil: "domcontentloaded" });
  await page.waitForFunction(() => document.documentElement.classList.contains("tree-restored"));
  await page.click(".menu-btn");
  await page.waitForFunction(() => document.body.classList.contains("tree-open"));
  const mobileRestored = await page.evaluate(() => {
    const port = document.querySelector("#tree .nodes");
    if (!port) return { ratio: 0, top: 0 };
    const max = port.scrollHeight - port.clientHeight;
    const top = port.scrollTop;
    return { ratio: max > 0 ? top / max : 0, top, max };
  });
  if (mobileScrollTarget.ratio >= 0.85 && mobileRestored.max >= 24) {
    if (Math.abs(mobileRestored.ratio - mobileScrollTarget.ratio) > 0.12) {
      assertions.push(
        `mobile tree drawer: scroll ratio not restored (${mobileRestored.ratio.toFixed(2)} vs ~${mobileScrollTarget.ratio.toFixed(2)})`
      );
    }
  }
  await page.setViewportSize({ width: 1440, height: 900 });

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
  const dieuLbl = await page.evaluate(() => {
    const a = [...document.querySelectorAll("#tree .nodes a.tree-nav")].find((el) =>
      (el.querySelector(".lbl")?.textContent || "").includes("Điều 3")
    );
    if (!a) return null;
    const lbl = a.querySelector(".lbl");
    const go = a.querySelector(".nav-go");
    if (!lbl || !go) return { ok: false, reason: "missing lbl or nav-go" };
    const ls = getComputedStyle(lbl);
    const lr = lbl.getBoundingClientRect();
    const gr = go.getBoundingClientRect();
  const port = document.querySelector("#tree .nodes");
    return {
      ok: true,
      lineClamp: ls.webkitLineClamp || ls.lineClamp,
      goVisible: gr.width > 0 && gr.height > 0 && gr.right <= (port?.getBoundingClientRect().right ?? gr.right) + 2,
      wraps: lbl.scrollHeight > ls.lineHeight * 1.2,
      hardClip: lbl.scrollWidth > lr.width + 2 && ls.overflowX === "hidden" && ls.webkitLineClamp === "none",
    };
  });
  if (!dieuLbl?.ok) assertions.push("chuong-1 sidebar: missing Điều 3 nav row");
  else {
    if (String(dieuLbl.lineClamp) !== "2") {
      assertions.push(`chuong-1 sidebar: expected 2-line clamp, got ${dieuLbl.lineClamp}`);
    }
    if (!dieuLbl.goVisible) assertions.push("chuong-1 sidebar: nav-go arrow not visible on long Điều label");
    if (dieuLbl.hardClip) assertions.push("chuong-1 sidebar: label hard-clipped without line clamp");
  }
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

  // VAS standard sidebar — stable filter chrome, hide empty groups (classic scrollbar gutter)
  await page.addStyleTag({
    content:
      ".tree > .acc-list{overflow-y:scroll!important}.tree > .nodes{overflow-y:scroll!important}",
  });
  await page.goto(base + "/ke-toan/chuan-muc-ke-toan/vas-01/", { waitUntil: "domcontentloaded" });
  await page.waitForFunction(() => document.documentElement.classList.contains("tree-restored"));
  const vasFltBefore = await page.evaluate(() => {
    const flt = document.querySelector("#tree .flt");
    const back = document.querySelector("#tree a.back.tree-nav");
    if (!flt) return null;
    const r = flt.getBoundingClientRect();
    return {
      top: Math.round(r.top),
      w: Math.round(r.width),
      back: !!(back && getComputedStyle(back).display !== "none"),
    };
  });
  if (!vasFltBefore?.back) assertions.push("VAS sidebar: missing back link before filter");
  await page.fill("#treeFilter", "01");
  await page.waitForTimeout(250);
  const vasFltAfter = await page.evaluate(() => {
    const flt = document.querySelector("#tree .flt");
    const back = document.querySelector("#tree a.back.tree-nav");
    const visibleGrps = [...document.querySelectorAll("#tree .grp")].filter(
      (g) => getComputedStyle(g).display !== "none"
    ).length;
    const visibleItems = [...document.querySelectorAll("#tree .acc-list a.it")].filter(
      (a) => getComputedStyle(a).display !== "none"
    ).length;
    const empty = document.querySelector("#tree .acc-empty");
    const r = flt.getBoundingClientRect();
    return {
      top: Math.round(r.top),
      w: Math.round(r.width),
      back: !!(back && getComputedStyle(back).display !== "none"),
      visibleGrps,
      visibleItems,
      emptyHidden: empty ? empty.hidden : true,
    };
  });
  if (!vasFltAfter?.back) assertions.push("VAS sidebar: back link hidden while filtering");
  if (vasFltBefore && vasFltAfter) {
    if (Math.abs(vasFltAfter.top - vasFltBefore.top) > 2) {
      assertions.push(
        `VAS sidebar: filter input jumped vertically ${vasFltAfter.top}px vs ${vasFltBefore.top}px`
      );
    }
    if (Math.abs(vasFltAfter.w - vasFltBefore.w) > 2) {
      assertions.push(
        `VAS sidebar: filter input width changed ${vasFltAfter.w}px vs ${vasFltBefore.w}px`
      );
    }
  }
  if ((vasFltAfter?.visibleGrps ?? 0) !== 1) {
    assertions.push(`VAS filter 01: expected 1 visible group, got ${vasFltAfter?.visibleGrps}`);
  }
  if ((vasFltAfter?.visibleItems ?? 0) !== 1) {
    assertions.push(`VAS filter 01: expected 1 visible item, got ${vasFltAfter?.visibleItems}`);
  }
  if (!vasFltAfter?.emptyHidden) assertions.push("VAS filter 01: empty message should be hidden when matched");
  await page.fill("#treeFilter", "zzz-no-match-xyz");
  await page.waitForTimeout(200);
  const vasNoMatch = await page.evaluate(() => {
    const empty = document.querySelector("#tree .acc-empty");
    return { emptyShown: empty ? !empty.hidden : false };
  });
  if (!vasNoMatch.emptyShown) assertions.push("VAS sidebar: empty message missing for no matches");
  await page.fill("#treeFilter", "");
  await page.waitForTimeout(150);
  const vasRestored = await page.evaluate(() => {
    const grps = document.querySelectorAll("#tree .grp").length;
    const hidden = [...document.querySelectorAll("#tree .grp")].filter(
      (g) => getComputedStyle(g).display === "none"
    ).length;
    return { grps, hidden };
  });
  if (vasRestored.hidden > 0) assertions.push("VAS sidebar: groups not restored after clear");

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
    const chips = page.locator(".glossary-az-rail a, .glossary-az a");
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
    const letterA = page.locator('.glossary-az-rail a:has-text("A"), .glossary-az a:has-text("A")');
    const letterD = page.locator('.glossary-az-rail a:has-text("Đ"), .glossary-az a:has-text("Đ")');
    if (await letterA.count()) await clickChip(letterA, "A");
    if (await letterD.count()) await clickChip(letterD, "Đ");
    await clickChip(chips.last(), "last");
  }

  const glossaryPaths = ["/ke-toan/thuat-ngu/", "/kiem-toan/thuat-ngu/"];
  const glossaryWidths = [
    { tag: "w360", size: { width: 360, height: 800 } },
    { tag: "w390", size: { width: 390, height: 844 } },
    { tag: "w820", size: { width: 820, height: 900 } },
    { tag: "w1100", size: { width: 1100, height: 900 } },
  ];
  for (const path of glossaryPaths) {
    for (const vp of glossaryWidths) {
      await page.setViewportSize(vp.size);
      await page.goto(base + path, { waitUntil: "domcontentloaded" });
      await noHorizontalOverflow(page, `glossary ${path} (${vp.tag})`);
    }
  }
  for (const vp of [
    { tag: "desktop1440", size: { width: 1440, height: 900 } },
    { tag: "mobile390", size: { width: 390, height: 844 } },
  ]) {
    await assertGlossaryAzScroll("/ke-toan/thuat-ngu/", vp.size, vp.tag);
    await noHorizontalOverflow(page, `glossary scroll test /ke-toan/thuat-ngu/ (${vp.tag})`);
  }
  await assertGlossaryAzScroll("/kiem-toan/thuat-ngu/", { width: 390, height: 844 }, "kiemtoan390");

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

  // Glossary: terms visible under first letter (desktop)
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto(base + "/ke-toan/thuat-ngu/", { waitUntil: "networkidle" });
  const letterA = page.locator("#letter-a");
  const firstTerm = page.locator(".glossary-term").first();
  if ((await letterA.count()) && (await firstTerm.count())) {
    const gap = await page.evaluate(() => {
      const a = document.getElementById("letter-a");
      const t = document.querySelector(".glossary-term");
      if (!a || !t) return 9999;
      return t.getBoundingClientRect().top - a.getBoundingClientRect().bottom;
    });
    if (gap > 120) assertions.push(`glossary desktop: large gap under letter A (${Math.round(gap)}px)`);
    const termTop = await firstTerm.boundingBox();
    if (termTop && termTop.y > 900) assertions.push("glossary desktop: first term not in first viewport");
  }
  const rail = page.locator(".glossary-az-rail");
  if ((await rail.count()) === 0) assertions.push("glossary desktop: missing .glossary-az-rail");

  async function searchDlgMetrics() {
    return page.evaluate(() => {
      const d = document.getElementById("kvn-search-dialog");
      if (!d) return null;
      const r = d.getBoundingClientRect();
      const field = d.querySelector(".search-field");
      const hints = d.querySelectorAll(".search-kbd-hint").length;
      const rows = document.querySelectorAll("#searchResults .search-row").length;
      const marks = document.querySelectorAll("#searchResults .search-mark").length;
      return {
        w: Math.round(r.width),
        h: Math.round(r.height),
        top: Math.round(r.top),
        hasField: !!field,
        hints,
        rows,
        marks,
      };
    });
  }

  // Search dialog — DocSearch-style: fixed width, top-anchored, compact height, footer hints
  await page.keyboard.press("Control+k");
  await page.waitForFunction(() => document.getElementById("kvn-search-dialog")?.open);
  await page.waitForTimeout(250);
  const mIdle = await searchDlgMetrics();
  if (!mIdle?.hasField) assertions.push("search dialog: missing .search-field");
  if (mIdle && mIdle.hints < 3) assertions.push("search dialog: missing keyboard hints in footer");
  const idleRows = mIdle?.rows ?? 0;
  if (idleRows < 4) assertions.push(`search dialog idle: expected suggestion rows (got ${idleRows})`);
  if (mIdle && mIdle.h > 420) assertions.push(`search dialog idle: excessive empty height (${mIdle.h}px)`);

  await page.fill("#searchInput", "qxznomatch");
  await page.waitForTimeout(400);
  const mEmpty = await searchDlgMetrics();
  const emptyBox = await page.locator(".search-empty").count();
  if (!emptyBox) assertions.push("search dialog: missing compact empty state");

  await page.fill("#searchInput", "112");
  await page.waitForTimeout(600);
  const mHits = await searchDlgMetrics();
  if ((mHits?.marks ?? 0) < 1) assertions.push("search dialog 112: missing highlighted match marks");
  await page.keyboard.press("ArrowDown");
  await page.waitForTimeout(100);
  const hasActive = await page.evaluate(() => !!document.querySelector("#searchResults .search-row.is-active"));
  if (!hasActive) assertions.push("search dialog: arrow navigation missing active row");

  const moreBtn = page.locator("#searchMoreBtn");
  if (await moreBtn.count()) {
    await moreBtn.click();
    await page.waitForTimeout(200);
  }
  const mMore = await searchDlgMetrics();
  for (const [label, m] of [
    ["empty", mEmpty],
    ["hits", mHits],
    ["more", mMore],
  ]) {
    if (!m || !mIdle) continue;
    if (Math.abs(m.w - mIdle.w) > 2) {
      assertions.push(`search dialog: width changed ${label} ${m.w}px vs idle ${mIdle.w}px`);
    }
    if (Math.abs(m.top - mIdle.top) > 3) {
      assertions.push(`search dialog: top shifted ${label} ${m.top}px vs idle ${mIdle.top}px`);
    }
  }

  // Search 112 — no duplicate URLs in top account hits
  const dup112 = await page.evaluate(() => {
    const links = [...document.querySelectorAll("#searchResults a.search-row")].map((a) => a.getAttribute("href"));
    const tk = links.filter((u) => u && u.includes("/tai-khoan/112/"));
    return tk.length;
  });
  if (dup112 > 1) assertions.push(`search 112: duplicate TK 112 rows (${dup112})`);

  await page.click("#searchClearBtn");
  await page.waitForTimeout(150);
  const cleared = await page.evaluate(() => !(document.getElementById("searchInput")?.value || "").trim());
  if (!cleared) assertions.push("search dialog: clear button did not reset input");

  // 820px + themes
  await page.keyboard.press("Escape");
  await page.setViewportSize({ width: 820, height: 900 });
  await page.goto(base + "/ke-toan/chuan-muc-ke-toan/vas-01/", { waitUntil: "domcontentloaded" });
  await noHorizontalOverflow(page, "vas01 tablet820");
  await page.goto(base + "/ke-toan/thuat-ngu/", { waitUntil: "domcontentloaded" });
  await noHorizontalOverflow(page, "glossary tablet820");

  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto(base + "/ke-toan/chuan-muc-ke-toan/vas-01/", { waitUntil: "domcontentloaded" });
  await page.click("#aa-btn", { force: true });
  await page.waitForSelector("#aa-pop.open");
  await page.click('#aa-pop button[data-bg="ivory"]');
  await noHorizontalOverflow(page, "vas01 sepia1440");
  await page.click('#aa-pop button[data-bg="dark"]');
  await noHorizontalOverflow(page, "vas01 dark1440");
  await page.keyboard.press("Escape");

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