#!/usr/bin/env node
/**
 * Generate static site sites/library/ from data/library dataset.
 */
import {
  copyFileSync,
  cpSync,
  existsSync,
  mkdirSync,
  readFileSync,
  readdirSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { dirname, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { getCrownOriginalContent } from "./library/crown-original.mjs";
import { breadcrumbsFor } from "./library/breadcrumbs.mjs";
import {
  buildAccountIndexes,
  extractCounterpartAccounts,
} from "./library/accounts-data.mjs";
import { autoLinkContent, buildCrossLinkMaps } from "./library/cross-link.mjs";
import { esc, escAttr } from "./library/escape.mjs";
import { buildHubCardsHtml, findTreeSubtree } from "./library/nav-build.mjs";
import { buildKrestonSidebar, shellNoRail, treeKind } from "./library/kreston-nav.mjs";
import {
  buildAaPopover,
  buildFooter,
  buildHeader,
  buildLocbar,
  buildRail,
  buildSearchDialog,
} from "./library/shell.mjs";
import {
  buildAccountQuickBar,
  buildGlossaryBody,
  buildRelatedRail,
  enhanceBctcTable,
} from "./library/content-enhance.mjs";
import {
  buildTocAnchors,
  enhanceReadingBody,
  repairGlossaryDataset,
} from "./library/page-enhance.mjs";
import { render404Page } from "./library/render-404.mjs";
import {
  accountPrevNext,
  accountTt200Badge,
  buildChapterArticleIndex,
  buildPhuLuc1Index,
  buildPhuLuc3Index,
  buildPhuLuc2Toc,
  buildTt99MucLuc,
  renderChuyenDoiMaSoBody,
  renderTt200CompareBody,
  wrapAccountPageTabs,
  wrapPhuLuc2Tabs,
} from "./library/archetype-render.mjs";
import {
  breadcrumbJsonLd,
  canonicalUrl,
  collectionPageJsonLd,
  definedTermSetJsonLd,
  homeJsonLd,
  legislationJsonLd,
  pageDescription,
  pageTitle,
  webPageJsonLd,
} from "./library/meta.mjs";
import {
  OG_HEIGHT,
  OG_IMAGE,
  OG_IMAGE_ALT,
  OG_WIDTH,
  buildOfficialSourcesBlock,
  buildSeoRelatedBlock,
  contentFingerprint,
  lastmodFromFingerprint,
} from "./library/seo.mjs";

const TT99_ROOT = "/ke-toan/che-do-ke-toan/tt99-2025/";

const __dirname = dirname(fileURLToPath(import.meta.url));
const root = resolve(__dirname, "..");
const DATA = join(root, "data", "library");
const OUT = join(root, "sites", "library");
const DOMAIN = "library.crown.com.vn";
/** @type {Map<string, string>} path -> lastmod ISO date */
const pageLastmods = new Map();

const BRAND_COPY = [
  { from: "assets/logo/crown-icon-green-on-black.png", name: "crown-logo-header.png" },
  { from: "assets/logo/crown-icon-green-on-black.png", name: "crown-favicon.png" },
  { from: "assets/seo/crown-og-share.jpg", name: "crown-og-share.jpg" },
];

const manifest = JSON.parse(readFileSync(join(DATA, "manifest.json"), "utf8"));

/** @type {Map<string, object>} */
const pagesByPath = new Map();
/** @type {Map<string, object>} */
const pagesById = new Map();
/** @type {object[]} */
const flatNav = [];

function pathToOutFile(path) {
  if (path === "/") return join(OUT, "index.html");
  const clean = path.replace(/^\//, "").replace(/\/$/, "");
  return join(OUT, clean, "index.html");
}

function loadPages() {
  const dir = join(DATA, "pages");
  for (const f of readdirSync(dir)) {
    if (!f.endsWith(".json")) continue;
    const page = JSON.parse(readFileSync(join(dir, f), "utf8"));
    pagesByPath.set(page.path, page);
    pagesById.set(page.id, page);
  }
}

function walkTree(node, crumbs = []) {
  const isGroup = node.group === true;
  if (node.path && !isGroup) {
    const p = pagesByPath.get(node.path);
    if (p) {
      flatNav.push({
        path: node.path,
        id: p.id,
        title: node.title || p.title,
      });
    }
  }
  const nextCrumbs =
    node.path && node.path !== "/"
      ? [...crumbs, { path: node.path, title: node.title }]
      : crumbs;
  for (const ch of node.children || []) {
    walkTree(ch, nextCrumbs);
  }
}

/** @type {ReturnType<typeof buildAccountIndexes> | null} */
let accountIndexes = null;
/** @type {ReturnType<typeof buildCrossLinkMaps> | null} */
let crossLinkMaps = null;


function extractToc(contentHtml) {
  const toc = [];
  const re = /<h([234])\s+id="([^"]+)"[^>]*>([\s\S]*?)<\/h\1>/gi;
  let m;
  while ((m = re.exec(contentHtml || ""))) {
    const depth = Number(m[1]);
    const id = m[2];
    const text = m[3].replace(/<[^>]+>/g, "").trim();
    toc.push({ id, text, depth });
  }
  return toc;
}

function formatDate(iso) {
  if (!iso) return "";
  const [y, m, d] = iso.split("-");
  return `${d}/${m}/${y}`;
}

function wrapReadingHtml(html, page) {
  if (!html || page.path === "/" || page.docType === "crown_original") return html;
  if (page.docType === "bctc") return `<article class="reading"><div class="nv" id="bctc">${html}</div></article>`;
  return `<article class="reading"><div class="nv">${html}</div></article>`;
}

function prevNext(path) {
  if (path === "/giao-dich-lien-ket/") {
    return `<nav class="doc-nav doc-nav-themed" aria-label="Điều hướng tài liệu">
<a href="/ke-toan/che-do-ke-toan/tt99-2025/">← Thông tư 99/2025</a>
<a href="/ke-toan/chuan-muc-ke-toan/vas-26/">VAS 26 — Bên liên quan →</a>
</nav>
<p class="gdlk-services muted">Tư vấn giao dịch liên kết: <a href="https://tax.crown.com.vn/" rel="noopener noreferrer">Crown Tax</a> · <a href="https://audit.crown.com.vn/" rel="noopener noreferrer">Crown Audit</a></p>`;
  }
  const idx = flatNav.findIndex((x) => x.path === path);
  const prev = idx > 0 ? flatNav[idx - 1] : null;
  const next = idx >= 0 && idx < flatNav.length - 1 ? flatNav[idx + 1] : null;
  let html = `<nav class="doc-nav" aria-label="Điều hướng tài liệu">`;
  html += prev
    ? `<a href="${escAttr(prev.path)}">← ${esc(prev.title)}</a>`
    : `<span></span>`;
  html += next
    ? `<a href="${escAttr(next.path)}">${esc(next.title)} →</a>`
    : `<span></span>`;
  html += `</nav>`;
  return html;
}

function buildLineItemsMap(page) {
  if (!page.lineItems?.length) return null;
  const map = {};
  for (const li of page.lineItems) {
    let accountsHtml = "";
    if (li.accounts?.length) {
      accountsHtml =
        "<p><strong>Tài khoản liên quan:</strong> " +
        li.accounts
          .map(
            (a) =>
              `<a href="${escAttr(a.href)}">TK ${esc(a.account)}</a>`
          )
          .join(", ") +
        "</p>";
    }
    map[li.code] = {
      label: li.label,
      formulaHtml: li.formulaHtml || "",
      guidanceHtml: li.guidanceHtml || "",
      accountsHtml,
    };
  }
  return map;
}

function bctcLinesAssetPath(page) {
  const slug = page.path.match(/\/bctc\/([^/]+)\//)?.[1];
  if (!slug) return null;
  return `/assets/bctc/${slug}.json`;
}

function renderPage(page) {
  const canon = canonicalUrl(page.path);
  const title = pageTitle(page, manifest.pages.find((p) => p.id === page.id));
  const desc = pageDescription(page);
  let bodyContent = page.contentHtml || "";
  let hubCards = "";

  if (page.docType === "glossary" && page.terms?.length) {
    bodyContent = buildGlossaryBody(page);
  }

  if (page.docType === "crown_original") {
    const crown = getCrownOriginalContent(page.id, page);
    bodyContent = crown.bodyHtml;
    const hubNode =
      manifest.tree.path === page.path
        ? manifest.tree
        : findTreeSubtree(manifest.tree, page.path) ||
          manifest.tree.children?.find((c) => c.path === page.path);
    if (hubNode && page.path !== "/") {
      const hubFilter =
        page.path === "/ke-toan/chuan-muc-ke-toan/"
          ? "vas"
          : page.path === "/kiem-toan/chuan-muc-kiem-toan/"
            ? "vsa"
            : "";
      hubCards = buildHubCardsHtml(hubNode, pagesByPath, { hubFilter });
    }
  }

  if (crossLinkMaps && bodyContent) {
    bodyContent = autoLinkContent(bodyContent, page.path, crossLinkMaps, pagesByPath);
  }
  bodyContent = enhanceReadingBody(bodyContent, page);

  const accCode = page.path.match(/\/tai-khoan\/(\d{3})\//)?.[1];

  if (page.path === "/ke-toan/che-do-ke-toan/tt99-2025/") {
    bodyContent += buildTt99MucLuc(pagesByPath);
  }
  if (page.path === "/ke-toan/che-do-ke-toan/tt99-2025/phu-luc-1/") {
    bodyContent += buildPhuLuc1Index(pagesByPath);
  }
  if (page.path === "/ke-toan/che-do-ke-toan/tt99-2025/phu-luc-3/") {
    bodyContent += buildPhuLuc3Index(pagesByPath);
  }
  if (page.path === "/ke-toan/che-do-ke-toan/tt99-2025/phu-luc-2/" && accountIndexes) {
    const pl2 = bodyContent.replace(/<h1[^>]*>[\s\S]*?<\/h1>\s*/i, "");
    bodyContent = `<h1 class="doc-page-title">Phụ lục II — Hệ thống tài khoản kế toán</h1>${wrapPhuLuc2Tabs(pl2, accountIndexes.level1)}`;
  }
  if (page.id === "ke-toan__che-do-ke-toan__tt99-2025__so-sanh-tt200" && accountIndexes) {
    bodyContent = bodyContent.replace(
      "</section>",
      renderTt200CompareBody(accountIndexes.level1) + "</section>"
    );
  }
  if (page.id === "ke-toan__che-do-ke-toan__tt99-2025__so-sanh-tt200__chuyen-doi-ma-so" && accountIndexes) {
    bodyContent = renderChuyenDoiMaSoBody(accountIndexes.level1);
  }
  if (/^\/ke-toan\/che-do-ke-toan\/tt99-2025\/chuong-[1-6]\/$/.test(page.path)) {
    bodyContent = buildChapterArticleIndex(page.contentHtml || "") + bodyContent;
  }
  if (
    /^\/giao-dich-lien-ket\/nghi-dinh-thong-tu\/(nd255-2026|tt95-2026)\/chuong-\d+\/$/.test(page.path)
  ) {
    bodyContent = buildChapterArticleIndex(page.contentHtml || "") + bodyContent;
  }
  if (page.docType === "bctc" && page.lineItems?.length) {
    bodyContent = enhanceBctcTable(bodyContent, page.lineItems);
  }

  let accountQuick = "";
  let relatedRail = "";
  let accountNavExtra = "";
  if (accCode && accountIndexes) {
    const coa = accountIndexes.byCode.get(accCode);
    const bctcRefs = accountIndexes.bctcByAccount.get(accCode) || [];
    const badge = coa ? accountTt200Badge(accCode, coa.name) : "";
    accountQuick = buildAccountQuickBar(accCode, coa, bctcRefs, pagesByPath, badge);
    bodyContent = wrapAccountPageTabs(bodyContent, accCode, bctcRefs);
    const counterparts = extractCounterpartAccounts(page.contentHtml || "", accCode);
    relatedRail = buildRelatedRail(accCode, coa, counterparts, pagesByPath, page.path);
    accountNavExtra = accountPrevNext(accCode, accountIndexes.level1);
  }

  const toc =
    page.path === "/ke-toan/che-do-ke-toan/tt99-2025/phu-luc-2/" && accountIndexes
      ? buildPhuLuc2Toc(accountIndexes.level1)
      : extractToc(bodyContent);
  const tocHtml = buildTocAnchors(toc);

  const { titles: bcTitles, paths: bcPaths } = breadcrumbsFor(
    page.path,
    pagesByPath,
    manifest.pages
  );
  const fp = contentFingerprint(page);
  const dateModified = lastmodFromFingerprint(fp);
  pageLastmods.set(page.path, dateModified);

  const jsonLd = [];
  if (page.path === "/") {
    jsonLd.push(...homeJsonLd());
  } else {
    jsonLd.push(breadcrumbJsonLd(bcTitles, bcPaths));
  }
  if (page.docType === "crown_original" && page.path !== "/") {
    jsonLd.push(collectionPageJsonLd(page));
  } else if (page.docType !== "standard" && page.docType !== "legal_full") {
    jsonLd.push(webPageJsonLd(page, dateModified));
  }
  const leg = legislationJsonLd(page);
  if (leg) jsonLd.push(leg);
  const termSet = definedTermSetJsonLd(page);
  if (termSet) jsonLd.push(termSet);

  const bctcLinesUrl = page.lineItems?.length ? bctcLinesAssetPath(page) : "";
  const noRail = shellNoRail(page.path);
  const tree = treeKind(page.path);
  const level1 = accountIndexes?.level1 || [];
  const sidebar = buildKrestonSidebar(page.path, pagesByPath, level1);
  const officialBlock = buildOfficialSourcesBlock(page);
  const seoRelated = buildSeoRelatedBlock(page);
  const mainInner = wrapReadingHtml(
    `${bodyContent}${hubCards}${officialBlock}${seoRelated}`,
    page
  );
  const locbar =
    page.path === "/" ? "" : buildLocbar({ titles: bcTitles, paths: bcPaths }, page, !noRail);
  const rail = noRail ? "" : buildRail(tocHtml, relatedRail);
  const bpanel =
    page.docType === "bctc"
      ? `<aside class="bpanel" id="bpanel" aria-label="Chi tiết chỉ tiêu" aria-live="polite" data-ui></aside>`
      : "";

  return `<!DOCTYPE html>
<html lang="vi">
<head>
<meta charset="utf-8"/>
<meta name="viewport" content="width=device-width, initial-scale=1"/>
<title>${esc(title)}</title>
<meta name="description" content="${escAttr(desc)}"/>
<!-- crown-seo:start -->
<link rel="canonical" href="${escAttr(canon)}"/>
<link rel="alternate" hreflang="vi" href="${escAttr(canon)}"/>
<link rel="alternate" hreflang="x-default" href="${escAttr(canon)}"/>
<meta name="robots" content="index,follow,max-image-preview:large"/>
<meta property="og:type" content="${page.path === "/" ? "website" : "article"}"/>
<meta property="og:site_name" content="Thư viện Crown"/>
<meta property="og:locale" content="vi_VN"/>
<meta property="og:url" content="${escAttr(canon)}"/>
<meta property="og:title" content="${escAttr(title)}"/>
<meta property="og:description" content="${escAttr(desc)}"/>
<meta property="og:image" content="${OG_IMAGE}"/>
<meta property="og:image:width" content="${OG_WIDTH}"/>
<meta property="og:image:height" content="${OG_HEIGHT}"/>
<meta property="og:image:alt" content="${escAttr(OG_IMAGE_ALT)}"/>
<meta name="twitter:card" content="summary_large_image"/>
<meta name="twitter:title" content="${escAttr(title)}"/>
<meta name="twitter:description" content="${escAttr(desc)}"/>
<meta name="twitter:image" content="${OG_IMAGE}"/>
<meta name="twitter:image:alt" content="${escAttr(OG_IMAGE_ALT)}"/>
${jsonLd.map((j) => `<script type="application/ld+json">${JSON.stringify(j)}</script>`).join("\n")}
<!-- crown-seo:end -->
<link href="/assets/crown-favicon.png" rel="icon" type="image/png"/>
<script src="/assets/runtime.js"></script>
<link rel="preconnect" href="https://fonts.googleapis.com"/>
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin/>
<link href="https://fonts.googleapis.com/css2?family=Be+Vietnam+Pro:wght@400;500;600;700&amp;family=Inter:wght@400;500;600;700&amp;family=Noto+Serif:ital,wght@0,400;0,700;1,400&amp;display=swap" rel="stylesheet"/>
<link rel="stylesheet" href="/assets/library.css"/>
</head>
<body data-tree="${escAttr(tree)}" data-page="${escAttr(page.path)}"${bctcLinesUrl ? ` data-bctc-lines="${escAttr(bctcLinesUrl)}"` : ""}${accCode ? ` data-tk="${escAttr(accCode)}"` : ""}>
<a class="skip" href="#main">Bỏ qua tới nội dung</a>
${buildHeader(page.path)}
<div class="shell${noRail ? " no-rail" : ""}">
${sidebar}
<script src="/assets/tree-state.js"></script>
<main class="main" id="main" tabindex="-1">
${locbar}
${accountQuick}
${mainInner}
${accountNavExtra || prevNext(page.path)}
</main>
${rail}
${bpanel}
</div>
${buildAaPopover()}
${buildFooter()}
${buildSearchDialog()}
<div class="term-popover" id="termPopover" role="tooltip"></div>
<script>window.CROWN_LIBRARY=window.CROWN_LIBRARY||{};</script>
<script defer src="/assets/glossary-boot.js"></script>
<script defer src="/assets/library-bridge.js"></script>
<script defer src="/assets/library.js"></script>
</body>
</html>`;
}

function stripHtml(html) {
  return (html || "").replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
}

function buildSearchIndexes() {
  const bySection = new Map();
  for (const sec of manifest.sections) {
    bySection.set(sec.id, []);
  }
  bySection.set("home", []);

  for (const page of pagesByPath.values()) {
    const sec = page.section || "home";
    const bucket = bySection.get(sec) || bySection.get("home");
    const accCode = page.path.match(/\/tai-khoan\/(\d{3})\//)?.[1];
    const entry = {
      t:
        page.docType === "account" && accCode
          ? `Tài khoản ${accCode}`
          : page.title,
      u: page.path,
      s: stripHtml(page.contentHtml).slice(0, 160),
      k: [page.docType, page.metadata?.documentNumber, page.standardCode, accCode && `TK ${accCode}`]
        .filter(Boolean)
        .join(" "),
      kind: page.docType === "account" ? "account" : page.docType,
    };
    bucket.push(entry);
    if (page.lineItems) {
      const formLabel = page.title?.replace(/\s+/g, " ").slice(0, 80) || page.path;
      for (const li of page.lineItems) {
        bucket.push({
          t: `Mã số ${li.code} — ${li.label}`,
          u: page.path + "#ms-" + li.code,
          s: `${formLabel}${li.formula ? " · " + li.formula : ""}`,
          k: `BCTC ${li.code}`,
          kind: "bctc-line",
        });
      }
    }
    if (page.standardCode) {
      bucket.push({
        t: page.standardCode,
        u: page.path,
        s: page.title,
        k: "chuẩn mực",
        kind: "standard",
      });
    }
  }

  const glossary = JSON.parse(readFileSync(join(DATA, "glossary", "terms.json"), "utf8"));
  for (const t of Object.values(glossary.terms)) {
    const bucket = bySection.get(t.glossaryPath?.includes("kiem-toan") ? "thuat-ngu-kiem-toan" : "thuat-ngu-ke-toan") || bySection.get("vas");
    bucket?.push({
      t: t.term,
      u: t.href,
      s: t.definitions?.[0]?.definition?.slice(0, 120) || "",
      k: "thuật ngữ",
      kind: "glossary",
    });
  }

  const searchDir = join(OUT, "assets", "search");
  mkdirSync(searchDir, { recursive: true });
  const sections = [];
  for (const [id, items] of bySection) {
    if (!items.length) continue;
    writeFileSync(join(searchDir, `${id}.json`), JSON.stringify(items));
    sections.push({ id, count: items.length });
  }
  return { sections };
}

function writeGlossaryBoot(searchManifest) {
  const glossary = JSON.parse(readFileSync(join(DATA, "glossary", "terms.json"), "utf8"));
  const slim = {};
  for (const [id, t] of Object.entries(glossary.terms)) {
    slim[id] = {
      term: t.term,
      href: t.href,
      definitions: t.definitions,
    };
  }
  mkdirSync(join(OUT, "assets", "glossary"), { recursive: true });
  writeFileSync(join(OUT, "assets", "glossary", "terms.json"), JSON.stringify(slim));
  writeFileSync(
    join(OUT, "assets", "glossary-boot.js"),
    `window.CROWN_LIBRARY=window.CROWN_LIBRARY||{};window.CROWN_LIBRARY.searchManifest=${JSON.stringify(searchManifest)};`,
  );
}

function writeSitemap() {
  const urls = [...pagesByPath.keys()].sort();
  const locs = urls
    .map(
      (p) => `  <url>
    <loc>${esc(canonicalUrl(p))}</loc>
    <lastmod>${pageLastmods.get(p) || lastmodFromFingerprint(contentFingerprint(pagesByPath.get(p)))}</lastmod>
    <xhtml:link rel="alternate" hreflang="vi" href="${escAttr(canonicalUrl(p))}"/>
    <xhtml:link rel="alternate" hreflang="x-default" href="${escAttr(canonicalUrl(p))}"/>
  </url>`
    )
    .join("\n");
  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"
        xmlns:xhtml="http://www.w3.org/1999/xhtml">
${locs}
</urlset>\n`;
  writeFileSync(join(OUT, "sitemap.xml"), xml);
}

function writeRobots() {
  writeFileSync(
    join(OUT, "robots.txt"),
    `User-agent: *
Allow: /

Sitemap: https://${DOMAIN}/sitemap.xml
`,
  );
}

function writeLlms() {
  writeFileSync(
    join(OUT, "llms.txt"),
    `# Thư viện Kế toán & Kiểm toán Crown

> https://${DOMAIN}/ — Tra cứu nguyên văn TT99/2025, VAS, VSA, tài khoản, BCTC, thuật ngữ (Việt Nam).

## Key URLs
- https://${DOMAIN}/
- https://${DOMAIN}/ke-toan/che-do-ke-toan/tt99-2025/
- https://${DOMAIN}/ke-toan/chuan-muc-ke-toan/
- https://${DOMAIN}/kiem-toan/chuan-muc-kiem-toan/

## Group
- https://crown.com.vn/
`,
  );
}

function verifyLinks() {
  const known = new Set([...pagesByPath.keys()]);
  const broken = [];
  const thirdParty = /\b(KPMG|Deloitte|PwC|Ernst|ACCA|CPA Australia|MISA|FAST|Bravo|FPT)\b/i;

  function checkFile(file) {
    const html = readFileSync(file, "utf8");
    const scope =
      html.match(/<article class="reading"[\s\S]*?<\/article>/i)?.[0] ||
      html.match(/<main[\s\S]*?<\/main>/i)?.[0] ||
      "";
    const tree = html.match(/<aside[^>]*\bid="rail"[\s\S]*?<\/aside>/i)?.[0] || "";
    const textForBrand = (scope + tree)
      .replace(/data:image\/[^"'\s]+/gi, "")
      .replace(/<img[\s\S]*?>/gi, "");
    if (thirdParty.test(textForBrand)) {
      broken.push({ file, detail: "third-party brand" });
    }
    for (const m of html.matchAll(/href="(\/[^"#?]+)\/?"/g)) {
      let path = m[1];
      if (!path.endsWith("/")) path += "/";
      if (path.startsWith("/assets") || path.startsWith("/images")) continue;
      if (!known.has(path) && !known.has(m[1])) {
        broken.push({ file, detail: `broken ${m[1]}` });
      }
    }
  }

  function walk(d) {
    for (const e of readdirSync(d, { withFileTypes: true })) {
      const p = join(d, e.name);
      if (e.isDirectory()) walk(p);
      else if (e.name.endsWith(".html")) checkFile(p);
    }
  }
  walk(OUT);
  return broken;
}

function main() {
  console.log("Loading dataset…");
  loadPages();
  repairGlossaryDataset(pagesByPath);
  walkTree(manifest.tree);

  const phuLuc2 = pagesByPath.get("/ke-toan/che-do-ke-toan/tt99-2025/phu-luc-2/");
  accountIndexes = buildAccountIndexes(
    pagesByPath,
    phuLuc2?.contentHtml || ""
  );
  crossLinkMaps = buildCrossLinkMaps(pagesByPath);

  if (existsSync(OUT)) {
    for (const e of readdirSync(OUT)) {
      if (e === ".gitkeep") continue;
      rmSync(join(OUT, e), { recursive: true, force: true });
    }
  }
  mkdirSync(OUT, { recursive: true });

  mkdirSync(join(OUT, "assets"), { recursive: true });
  mkdirSync(join(OUT, "assets", "css"), { recursive: true });
  mkdirSync(join(OUT, "assets", "fonts"), { recursive: true });
  mkdirSync(join(OUT, "assets", "img"), { recursive: true });
  cpSync(join(__dirname, "library", "static", "library.css"), join(OUT, "assets", "library.css"));
  cpSync(join(__dirname, "library", "static", "library.js"), join(OUT, "assets", "library.js"));
  cpSync(join(__dirname, "library", "static", "library-bridge.js"), join(OUT, "assets", "library-bridge.js"));
  cpSync(join(__dirname, "library", "static", "tree-state.js"), join(OUT, "assets", "tree-state.js"));
  cpSync(join(__dirname, "library", "static", "img"), join(OUT, "assets", "img"), { recursive: true });
  if (existsSync(join(__dirname, "library", "static", "fonts"))) {
    cpSync(join(__dirname, "library", "static", "fonts"), join(OUT, "assets", "fonts"), { recursive: true });
  }
  if (existsSync(join(__dirname, "library", "static", "fonts.css"))) {
    cpSync(join(__dirname, "library", "static", "fonts.css"), join(OUT, "assets", "css", "fonts.css"));
  }
  writeFileSync(
    join(OUT, "assets", "runtime.js"),
    `(()=>{try{document.documentElement.classList.add("js");const p=JSON.parse(localStorage.getItem("crown-read")||"{}");const d=document.documentElement;if(p.fs)d.dataset.fs=p.fs;if(p.font)d.dataset.font=p.font;if(p.bg)d.dataset.bg=p.bg;}catch(e){document.documentElement.classList.add("js");}})();`,
  );

  mkdirSync(join(OUT, "images"), { recursive: true });
  cpSync(join(DATA, "images"), join(OUT, "images"), { recursive: true });

  const nd255Base = "/giao-dich-lien-ket/nghi-dinh-thong-tu/nd255-2026";
  // Old Kreston-style URLs for the tờ khai appendices 2–5 point to the main phụ lục pages.
  // Literal sources (with and without trailing slash) so Vercel matches them with trailingSlash: true.
  const gdlkToKhaiRedirects = [2, 3, 4, 5].flatMap((n) => {
    const from = `${nd255Base}/to-khai/phu-luc-${n}`;
    const to = `${nd255Base}/phu-luc-${n}/`;
    return [
      { source: from, destination: to, permanent: true },
      { source: `${from}/`, destination: to, permanent: true },
    ];
  });
  // Static fallback pages at the old URLs, in case the platform redirect is not applied.
  const roman = ["", "I", "II", "III", "IV", "V"];
  for (const n of [2, 3, 4, 5]) {
    const to = `${nd255Base}/phu-luc-${n}/`;
    const label = `Phụ lục ${roman[n]} Nghị định 255/2026/NĐ-CP`;
    const dir = join(OUT, ...`${nd255Base}/to-khai/phu-luc-${n}`.split("/").filter(Boolean));
    mkdirSync(dir, { recursive: true });
    writeFileSync(join(dir, "index.html"), `<!doctype html><html lang="vi"><head><meta charset="utf-8"><title>${label} | Crown</title><meta name="robots" content="noindex,follow"><meta name="crown-redirect-stub" content="1"><link rel="canonical" href="https://library.crown.com.vn${to}"><meta http-equiv="refresh" content="0;url=${to}"><script>location.replace(${JSON.stringify(to)})</script></head><body><h1>${label}</h1><p>Trang đã chuyển tới <a href="${to}">${label}</a>.</p></body></html>`);
  }

  writeFileSync(join(OUT, "vercel.json"), JSON.stringify({
    cleanUrls: true,
    trailingSlash: true,
    ignoreCommand: "bash ../../scripts/should-build.sh",
    redirects: gdlkToKhaiRedirects,
    headers: [
      {
        source: "/assets/:path*",
        headers: [{ key: "Cache-Control", value: "public, max-age=86400, stale-while-revalidate=604800" }],
      },
    ],
  }, null, 2));

  mkdirSync(join(OUT, "assets", "bctc"), { recursive: true });
  let count = 0;
  for (const page of pagesByPath.values()) {
    const out = pathToOutFile(page.path);
    mkdirSync(dirname(out), { recursive: true });
    if (page.lineItems?.length) {
      const slug = page.path.match(/\/bctc\/([^/]+)\//)?.[1];
      const map = buildLineItemsMap(page);
      if (slug && map) {
        writeFileSync(join(OUT, "assets", "bctc", `${slug}.json`), JSON.stringify(map));
      }
    }
    writeFileSync(out, renderPage(page), "utf8");
    count++;
  }

  writeFileSync(join(OUT, "404.html"), render404Page(), "utf8");
  count++;

  const searchManifest = buildSearchIndexes();
  writeGlossaryBoot(searchManifest);
  writeSitemap();
  writeRobots();
  writeLlms();

  for (const { from, name } of BRAND_COPY) {
    copyFileSync(join(root, from), join(OUT, "assets", name));
  }
  copyFileSync(join(OUT, "assets", "crown-favicon.png"), join(OUT, "favicon.ico"));

  const broken = verifyLinks();
  console.log(`Generated ${count} pages.`);
  if (broken.length) {
    console.error(`Link check: ${broken.length} issues (showing 20):`);
    for (const b of broken.slice(0, 20)) console.error(`  ${relative(root, b.file)}: ${b.detail}`);
    process.exit(1);
  }
  console.log("Link check: OK");
}

main();