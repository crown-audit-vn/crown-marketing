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
import {
  getCrownOriginalContent,
  getSupplementFaq,
  renderFaqSection,
} from "./library/crown-original.mjs";
import { breadcrumbsFor } from "./library/breadcrumbs.mjs";
import {
  buildAccountIndexes,
  extractCounterpartAccounts,
} from "./library/accounts-data.mjs";
import { autoLinkContent, buildCrossLinkMaps } from "./library/cross-link.mjs";
import { esc, escAttr } from "./library/escape.mjs";
import {
  buildAccountExplorerSidebar,
  buildCategoryMegaMenu,
  buildHubCardsHtml,
  buildNavTreeHtml,
  buildStandardListSidebar,
  findTreeSubtree,
  listStandardsUnder,
  navContextFor,
  sidebarToolbar,
} from "./library/nav-build.mjs";
import {
  buildAccountQuickBar,
  buildGlossaryAz,
  buildRelatedRail,
  enhanceBctcTable,
} from "./library/content-enhance.mjs";
import {
  accountPrevNext,
  accountTt200Badge,
  buildChapterArticleIndex,
  buildTt99MucLuc,
  renderChuyenDoiMaSoBody,
  renderTt200CompareBody,
  wrapAccountPageTabs,
  wrapPhuLuc2Tabs,
} from "./library/archetype-render.mjs";
import {
  breadcrumbJsonLd,
  canonicalUrl,
  definedTermSetJsonLd,
  faqJsonLd,
  homeJsonLd,
  legislationJsonLd,
  pageDescription,
  pageTitle,
} from "./library/meta.mjs";

const TT99_ROOT = "/ke-toan/che-do-ke-toan/tt99-2025/";

const __dirname = dirname(fileURLToPath(import.meta.url));
const root = resolve(__dirname, "..");
const DATA = join(root, "data", "library");
const OUT = join(root, "sites", "library");
const DOMAIN = "library.crown.com.vn";
const BUILD_DATE = new Date().toISOString().slice(0, 10);

const BRAND_COPY = [
  { from: "assets/logo/crown-wordmark-white-on-black.png", name: "crown-logo-header.png" },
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

function buildSidebarNav(page) {
  const ctx = navContextFor(page.path);
  if (ctx === "accounts" && accountIndexes) {
    return buildAccountExplorerSidebar(
      accountIndexes.level1,
      accountIndexes.loaiLabels,
      page.path
    );
  }
  if (ctx === "tt99") {
    const sub = findTreeSubtree(manifest.tree, TT99_ROOT) || manifest.tree;
    return (
      sidebarToolbar() +
      `<input type="search" class="sidebar-filter" id="navFilter" placeholder="Lọc TT99…" aria-label="Lọc mục lục"/>` +
      `<nav class="nav-tree" id="navTree">${buildNavTreeHtml(sub, page.path, pagesByPath, 0, {
        collapseInactive: true,
        maxDepth: 5,
      })}</nav>`
    );
  }
  if (ctx === "vas") {
    const items = listStandardsUnder(manifest.pages, "/ke-toan/chuan-muc-ke-toan/");
    return `<div class="sidebar-head"><strong>VAS</strong></div>
<input type="search" class="sidebar-filter" id="navFilter" placeholder="Lọc chuẩn mực…" aria-label="Lọc chuẩn mực"/>
<nav class="nav-tree" id="navTree">${buildStandardListSidebar(items, page.path)}</nav>`;
  }
  if (ctx === "vsa") {
    const items = [
      ...listStandardsUnder(manifest.pages, "/kiem-toan/chuan-muc-kiem-toan/"),
      ...listStandardsUnder(manifest.pages, "/kiem-toan/chuan-muc-khac/"),
    ];
    return `<div class="sidebar-head"><strong>VSA &amp; khác</strong></div>
<input type="search" class="sidebar-filter" id="navFilter" placeholder="Lọc chuẩn mực…" aria-label="Lọc chuẩn mực"/>
<nav class="nav-tree" id="navTree">${buildStandardListSidebar(items, page.path)}</nav>`;
  }
  if (ctx === "glossary") {
    return `<div class="sidebar-head"><strong>Thuật ngữ</strong></div>
<input type="search" class="sidebar-filter" id="navFilter" placeholder="Lọc thuật ngữ…" aria-label="Lọc thuật ngữ"/>
<nav class="nav-tree" id="navTree">
<a href="/ke-toan/thuat-ngu/">Thuật ngữ kế toán</a>
<a href="/kiem-toan/thuat-ngu/">Thuật ngữ kiểm toán</a>
</nav>`;
  }
  return (
    sidebarToolbar() +
    `<input type="search" class="sidebar-filter" id="navFilter" placeholder="Lọc mục lục…" aria-label="Lọc mục lục"/>` +
    `<nav class="nav-tree" id="navTree">${buildNavTreeHtml(manifest.tree, page.path, pagesByPath, 0, {
      collapseInactive: true,
      maxDepth: 4,
    })}</nav>`
  );
}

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

function buildMetadataBox(page) {
  const md = page.metadata;
  if (!md) return "";
  const rows = [];
  if (md.documentNumber) rows.push(["Số hiệu", md.documentNumber]);
  if (md.documentTitle || md.issuingDocument)
    rows.push(["Văn bản", md.documentTitle || md.issuingDocument]);
  if (md.documentType) rows.push(["Loại", md.documentType]);
  if (md.issuingAuthority) rows.push(["Cơ quan ban hành", md.issuingAuthority]);
  if (md.issueDate) rows.push(["Ngày ban hành", formatDate(md.issueDate)]);
  if (md.effectiveDate) rows.push(["Hiệu lực", formatDate(md.effectiveDate)]);
  else if (md.effectiveDateNote) rows.push(["Hiệu lực", md.effectiveDateNote]);
  if (md.status) rows.push(["Tình trạng", md.status]);
  if (!rows.length) return "";
  const dds = rows.map(([k, v]) => `<dt>${esc(k)}</dt><dd>${esc(v)}</dd>`).join("");
  return `<aside class="doc-meta" aria-label="Thông tin văn bản"><dl>${dds}</dl></aside>`;
}

function formatDate(iso) {
  if (!iso) return "";
  const [y, m, d] = iso.split("-");
  return `${d}/${m}/${y}`;
}

function advisoryCard(page) {
  const sec = page.section || "";
  let html = `<div class="advisory-card"><h3>Tư vấn Crown</h3>`;
  if (sec === "vsa" || page.path?.startsWith("/kiem-toan")) {
    html += `<p>Kiểm toán BCTC, soát xét nội bộ và đảm bảo tuân thủ chuẩn mực VSA.</p>
    <p><a href="https://audit.crown.com.vn/" rel="noopener noreferrer">audit.crown.com.vn →</a></p>`;
  } else {
    html += `<p>Thiết kế chế độ kế toán, báo cáo quản trị và chuyển đổi TT99.</p>
    <p><a href="https://acc.crown.com.vn/" rel="noopener noreferrer">acc.crown.com.vn →</a> · 
    <a href="https://tax.crown.com.vn/" rel="noopener noreferrer">tax.crown.com.vn →</a></p>`;
  }
  html += `</div>`;
  return html;
}

function prevNext(path) {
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
  let faq = [];
  let hubCards = "";

  if (page.docType === "crown_original") {
    const crown = getCrownOriginalContent(page.id, page);
    bodyContent = crown.bodyHtml;
    faq = crown.faq;
    const hubNode =
      manifest.tree.path === page.path
        ? manifest.tree
        : findTreeSubtree(manifest.tree, page.path) ||
          manifest.tree.children?.find((c) => c.path === page.path);
    if (hubNode && page.path !== "/") hubCards = buildHubCardsHtml(hubNode, pagesByPath);
  } else if (page.docType !== "account") {
    faq = getSupplementFaq(page.id);
  }

  if (crossLinkMaps && bodyContent) {
    bodyContent = autoLinkContent(bodyContent, page.path, crossLinkMaps);
  }

  const accCode = page.path.match(/\/tai-khoan\/(\d{3})\//)?.[1];
  const rawAccountHtml = accCode ? bodyContent : "";

  if (page.path === "/ke-toan/che-do-ke-toan/tt99-2025/") {
    bodyContent += buildTt99MucLuc(pagesByPath);
  }
  if (page.path === "/ke-toan/che-do-ke-toan/tt99-2025/phu-luc-2/" && accountIndexes) {
    bodyContent = wrapPhuLuc2Tabs(bodyContent, accountIndexes.level1);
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
    bodyContent = wrapAccountPageTabs(rawAccountHtml, accCode, bctcRefs);
    const counterparts = extractCounterpartAccounts(page.contentHtml || "", accCode);
    relatedRail = buildRelatedRail(accCode, coa, counterparts, pagesByPath);
    accountNavExtra = accountPrevNext(accCode, accountIndexes.level1);
  }

  let glossaryAz = "";
  if (page.docType === "glossary") glossaryAz = buildGlossaryAz(page);

  const faqHtml = renderFaqSection(faq);
  const toc = extractToc(bodyContent);
  const tocHtml = toc
    .map(
      (t) =>
        `<a href="#${escAttr(t.id)}" class="depth-${t.depth}">${esc(t.text)}</a>`
    )
    .join("");

  const { titles: bcTitles, paths: bcPaths } = breadcrumbsFor(
    page.path,
    pagesByPath,
    manifest.pages
  );
  const jsonLd = [];
  if (page.path === "/") {
    jsonLd.push(...homeJsonLd());
  } else {
    jsonLd.push(breadcrumbJsonLd(bcTitles, bcPaths));
  }
  const leg = legislationJsonLd(page);
  if (leg) jsonLd.push(leg);
  const faqLd = faqJsonLd(faq);
  if (faqLd) jsonLd.push(faqLd);
  const termSet = definedTermSetJsonLd(page);
  if (termSet) jsonLd.push(termSet);

  const bctcLinesUrl = page.lineItems?.length ? bctcLinesAssetPath(page) : "";

  const h1 =
    page.docType === "crown_original" && bodyContent.includes("<h1")
      ? ""
      : `<h1>${esc(page.title)}</h1>`;

  const navSidebar = buildSidebarNav(page);
  const navCtx = navContextFor(page.path);
  const breadcrumbNav = `<nav class="breadcrumb" aria-label="Breadcrumb">${bcPaths
    .map((p, i) =>
      i < bcPaths.length - 1
        ? `<a href="${escAttr(p)}">${esc(bcTitles[i])}</a><span class="bc-sep" aria-hidden="true">›</span>`
        : `<span aria-current="page">${esc(bcTitles[i])}</span>`
    )
    .join("")}</nav>`;

  return `<!DOCTYPE html>
<html lang="vi">
<head>
<meta charset="utf-8"/>
<meta name="viewport" content="width=device-width, initial-scale=1.0"/>
<link href="/assets/crown-favicon.png" rel="icon" type="image/png"/>
<link href="/assets/crown-favicon.png" rel="apple-touch-icon"/>
<title>${esc(title)}</title>
<meta name="description" content="${escAttr(desc)}"/>
<!-- crown-seo:start -->
<link rel="canonical" href="${escAttr(canon)}"/>
<link rel="alternate" hreflang="vi" href="${escAttr(canon)}"/>
<link rel="alternate" hreflang="x-default" href="${escAttr(canon)}"/>
<meta name="robots" content="index,follow,max-image-preview:large"/>
<meta property="og:type" content="article"/>
<meta property="og:site_name" content="Thư viện Crown"/>
<meta property="og:locale" content="vi_VN"/>
<meta property="og:url" content="${escAttr(canon)}"/>
<meta property="og:title" content="${escAttr(title)}"/>
<meta property="og:description" content="${escAttr(desc)}"/>
<meta property="og:image" content="https://${DOMAIN}/assets/crown-og-share.jpg"/>
<meta property="og:image:width" content="1200"/>
<meta property="og:image:height" content="675"/>
<meta name="twitter:card" content="summary_large_image"/>
<meta name="twitter:title" content="${escAttr(title)}"/>
<meta name="twitter:description" content="${escAttr(desc)}"/>
<meta name="twitter:image" content="https://${DOMAIN}/assets/crown-og-share.jpg"/>
${jsonLd.map((j) => `<script type="application/ld+json">${JSON.stringify(j)}</script>`).join("\n")}
<!-- crown-seo:end -->
<link rel="preconnect" href="https://fonts.googleapis.com"/>
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin/>
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;600;700&amp;family=Playfair+Display:wght@600;700&amp;display=swap&amp;subset=vietnamese" rel="stylesheet"/>
<link rel="preload" href="/assets/library.css" as="style"/>
<link rel="stylesheet" href="/assets/library.css"/>
</head>
<body class="nav-ctx-${navCtx}" data-nav-ctx="${escAttr(navCtx)}"${bctcLinesUrl ? ` data-bctc-lines="${escAttr(bctcLinesUrl)}"` : ""}>
<header class="site-header">
  <div class="header-inner">
    <a class="brand" href="/">
      <img src="/assets/crown-logo-header.png" width="120" height="36" alt="Crown"/>
      <div class="brand-text"><strong>Thư viện Crown</strong><span>Kế toán &amp; Kiểm toán</span></div>
    </a>
    <button type="button" class="btn-icon nav-toggle" data-drawer="nav" aria-label="Mở menu">☰</button>
    <div class="header-actions">
      ${buildCategoryMegaMenu()}
      <button type="button" class="btn-icon btn-search" id="searchOpenBtn"><span>Tìm kiếm</span><kbd>Ctrl+K</kbd></button>
      <div class="eco-wrap">
        <button type="button" class="btn-icon" id="ecoBtn" aria-expanded="false">Hệ sinh thái ▾</button>
        <nav class="eco-menu" id="ecoMenu" aria-label="Crown ecosystem">
          <a href="https://crown.com.vn/" rel="noopener noreferrer">Crown Group</a>
          <a href="https://audit.crown.com.vn/" rel="noopener noreferrer">Crown Audit</a>
          <a href="https://acc.crown.com.vn/" rel="noopener noreferrer">Crown Accounting</a>
          <a href="https://tax.crown.com.vn/" rel="noopener noreferrer">Crown Tax</a>
          <a href="https://fas.crown.com.vn/" rel="noopener noreferrer">Crown FAS</a>
          <a href="https://esg.crown.com.vn/" rel="noopener noreferrer">Crown ESG</a>
        </nav>
      </div>
      <button type="button" class="btn-icon nav-toggle" data-drawer="toc" aria-label="Mục lục">¶</button>
    </div>
  </div>
</header>
<div class="layout">
  <aside class="sidebar" id="navSidebar" aria-label="Điều hướng thư viện">
    ${navSidebar}
  </aside>
  <main class="main-col">
    ${breadcrumbNav}
    ${accountQuick}
    ${buildMetadataBox(page)}
    <div class="reading-bar" aria-label="Tùy chọn đọc">
      <span class="group"><label>Aa</label>
        <button type="button" data-reading="size" data-value="15" aria-pressed="false">A−</button>
        <button type="button" data-reading="size" data-value="17" aria-pressed="true">A</button>
        <button type="button" data-reading="size" data-value="19" aria-pressed="false">A+</button>
      </span>
      <span class="group">
        <button type="button" data-reading="font" data-value="sans" aria-pressed="true">Sans</button>
        <button type="button" data-reading="font" data-value="serif" aria-pressed="false">Serif</button>
      </span>
      <span class="group">
        <button type="button" data-reading="theme" data-value="light" aria-pressed="true">Sáng</button>
        <button type="button" data-reading="theme" data-value="sepia" aria-pressed="false">Sepia</button>
        <button type="button" data-reading="theme" data-value="dark" aria-pressed="false">Tối</button>
      </span>
    </div>
    <article class="doc-body">
      ${h1}
      ${glossaryAz}
      ${bodyContent}
      ${hubCards}
      ${faqHtml}
    </article>
    ${accountNavExtra || prevNext(page.path)}
  </main>
  <aside class="toc-col" id="tocSidebar">
    <h2>Trên trang này</h2>
    <nav id="onPageToc">${tocHtml || "<p style=\"font-size:13px;color:var(--muted)\">—</p>"}</nav>
    ${relatedRail}
    ${advisoryCard(page)}
  </aside>
</div>
<footer class="site-footer">
  <div class="footer-grid">
    <div>
      <h3>Crown Audit &amp; Advisory</h3>
      <p>Thư viện pháp luật kế toán &amp; kiểm toán — văn bản cơ quan ban hành được công bố nguyên văn (Bộ Tài chính và nguồn chính thức).</p>
    </div>
    <div>
      <h3>Văn phòng</h3>
      <p><strong>Trụ sở Hà Nội</strong><br/>Số 7, ngõ 699 Phố Trương Định, Phường Hoàng Mai<br/>☎ +84 904 501 512</p>
      <p><strong>VP Hà Nội</strong><br/>Tầng 7, tòa VIC, 18 Nguyễn Hữu Cảnh (Như Kon Tum), Thanh Xuân<br/>☎ +84 559 468 888</p>
      <p><strong>VP TP.HCM</strong><br/>13 đường N2, Jamona Golden Silk, 16/9 Bùi Văn Ba, Tân Thuận<br/>☎ +84 948 737 868</p>
    </div>
    <div>
      <h3>Dịch vụ</h3>
      <p><a href="https://audit.crown.com.vn/">Kiểm toán</a> · <a href="https://acc.crown.com.vn/">Kế toán</a> · <a href="https://tax.crown.com.vn/">Thuế</a></p>
      <p><a href="/dieu-khoan-su-dung/">Điều khoản</a> · <a href="/chinh-sach-quyen-rieng-tu/">Quyền riêng tư</a></p>
      <p><a href="mailto:info@crown.com.vn">info@crown.com.vn</a></p>
    </div>
  </div>
  <p class="footer-legal">© ${new Date().getFullYear()} Crown Audit and Advisory Co., Ltd. Các văn bản pháp luật thuộc bản quyền cơ quan Nhà nước có thẩm quyền; Crown không chỉnh sửa nội dung quy phạm.</p>
</footer>
<div class="search-overlay" id="searchOverlay" role="dialog" aria-modal="true" aria-label="Tìm kiếm">
  <div class="search-panel">
    <input type="search" id="searchInput" placeholder="Tìm TT99, tài khoản, VAS, mã BCTC, thuật ngữ…" autocomplete="off"/>
    <div class="search-results" id="searchResults"></div>
    <button type="button" class="btn-icon" id="searchCloseBtn" style="margin:8px">Đóng (Esc)</button>
  </div>
</div>
<div class="term-popover" id="termPopover" role="tooltip"></div>
<div class="bctc-backdrop" id="bctcBackdrop"></div>
<aside class="bctc-drawer" id="bctcDrawer" role="dialog" aria-modal="true" aria-label="Hướng dẫn chỉ tiêu BCTC"></aside>
<script>window.CROWN_LIBRARY=window.CROWN_LIBRARY||{};</script>
<script defer src="/assets/glossary-boot.js"></script>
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
    const entry = {
      t: page.title,
      u: page.path,
      s: stripHtml(page.contentHtml).slice(0, 160),
      k: [page.docType, page.metadata?.documentNumber, page.standardCode]
        .filter(Boolean)
        .join(" "),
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
        });
      }
    }
    if (page.standardCode) {
      bucket.push({
        t: page.standardCode,
        u: page.path,
        s: page.title,
        k: "chuẩn mực",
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
    <lastmod>${BUILD_DATE}</lastmod>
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
    if (thirdParty.test(html)) {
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
  cpSync(join(__dirname, "library", "static", "library.css"), join(OUT, "assets", "library.css"));
  cpSync(join(__dirname, "library", "static", "library.js"), join(OUT, "assets", "library.js"));

  mkdirSync(join(OUT, "images"), { recursive: true });
  cpSync(join(DATA, "images"), join(OUT, "images"), { recursive: true });

  writeFileSync(join(OUT, "vercel.json"), JSON.stringify({
    cleanUrls: true,
    trailingSlash: true,
    ignoreCommand: "bash ../../scripts/should-build.sh",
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