import { esc, escAttr } from "./escape.mjs";
import {
  hubItemHasCode,
  hubListRow,
  sortHubChildren,
  wrapHubList,
} from "./hub-list.mjs";

const TT99 = "/ke-toan/che-do-ke-toan/tt99-2025/";

/**
 * @param {string} path
 */
export function navContextFor(path) {
  if (path === "/" || path === "/ke-toan/" || path === "/kiem-toan/" || path === "/ke-toan/che-do-ke-toan/" || path === "/giao-dich-lien-ket/") {
    return "hub";
  }
  if (path.startsWith("/ke-toan/thuat-ngu/") || path.startsWith("/kiem-toan/thuat-ngu/")) {
    return "glossary";
  }
  if (path.includes("/tai-khoan/") || path === "/ke-toan/che-do-ke-toan/tt99-2025/phu-luc-2/" || path.startsWith("/ke-toan/che-do-ke-toan/tt99-2025/phu-luc-2/")) {
    return "accounts";
  }
  if (path.startsWith("/ke-toan/chuan-muc-ke-toan/")) return "vas";
  if (path.startsWith("/kiem-toan/chuan-muc")) return "vsa";
  if (path.startsWith(TT99)) return "tt99";
  return "hub";
}

/**
 * @param {object} node
 * @param {string} currentPath
 * @param {Map<string, object>} pagesByPath
 * @param {object} opts
 */
function branchContains(node, currentPath, pagesByPath) {
  if (node.path === currentPath) return true;
  for (const ch of node.children || []) {
    if (branchContains(ch, currentPath, pagesByPath)) return true;
  }
  return false;
}

/**
 * @param {object} node
 * @param {string} currentPath
 * @param {Map<string, object>} pagesByPath
 * @param {number} depth
 * @param {{ collapseInactive?: boolean, maxDepth?: number }} opts
 */
export function buildNavTreeHtml(node, currentPath, pagesByPath, depth = 0, opts = {}) {
  const collapseInactive = opts.collapseInactive !== false;
  const maxDepth = opts.maxDepth ?? 99;
  const onPath = branchContains(node, currentPath, pagesByPath);
  const openAttr = !collapseInactive || onPath ? " open" : "";

  if (node.group && node.children) {
    const inner = node.children
      .map((c) => buildNavTreeHtml(c, currentPath, pagesByPath, depth, opts))
      .join("");
    return `<details${openAttr}><summary>${esc(node.title)}</summary>${inner}</details>`;
  }
  if (node.children?.length) {
    if (depth >= maxDepth) {
      return node.path && pagesByPath.has(node.path)
        ? navLink(node, currentPath)
        : `<span class="muted">${esc(node.title)}</span>`;
    }
    const inner = node.children
      .map((c) => buildNavTreeHtml(c, currentPath, pagesByPath, depth + 1, opts))
      .join("");
    if (node.path && pagesByPath.has(node.path)) {
      const active = node.path === currentPath ? " active" : "";
      return `<details${openAttr}><summary><a href="${escAttr(node.path)}" class="${active.trim()}">${esc(node.title)}</a></summary>${inner}</details>`;
    }
    return `<details${openAttr}><summary>${esc(node.title)}</summary>${inner}</details>`;
  }
  if (node.path && pagesByPath.has(node.path)) return navLink(node, currentPath);
  if (node.path && node.group) return `<span class="muted">${esc(node.title)}</span>`;
  return "";
}

function navLink(node, currentPath) {
  const active = node.path === currentPath ? " active" : "";
  return `<a href="${escAttr(node.path)}" class="${active.trim()}">${esc(node.title)}</a>`;
}

/** @param {object} treeRoot */
export function findTreeSubtree(treeRoot, prefixPath) {
  if (treeRoot.path === prefixPath) return treeRoot;
  for (const ch of treeRoot.children || []) {
    const hit = findTreeSubtree(ch, prefixPath);
    if (hit) return hit;
  }
  return null;
}

/**
 * @param {import('./accounts-data.mjs').CoaRow[]} level1
 * @param {Record<number, string>} loaiLabels
 * @param {string} currentPath
 */
export function buildAccountExplorerSidebar(level1, loaiLabels, currentPath) {
  const opts = Object.entries(loaiLabels)
    .map(([k, v]) => `<option value="${escAttr(k)}">${esc(v)}</option>`)
    .join("");
  const links = level1
    .map((a) => {
      const active = a.href === currentPath ? " active" : "";
      return `<a href="${escAttr(a.href)}" class="account-nav-item${active}" data-loai="${a.loai}" data-code="${escAttr(a.code)}"><span class="code">${esc(a.code)}</span> ${esc(a.name)}</a>`;
    })
    .join("");
  const nguyenTac = [
    ["1", "Nguyên tắc tiền"],
    ["2", "Nguyên tắc phải thu"],
    ["3", "Nguyên tắc hàng tồn kho"],
    ["4", "Nguyên tắc TSCĐ / XDCB"],
    ["5", "Nguyên tắc đầu tư"],
    ["6", "Nguyên tắc nợ phải trả"],
    ["7", "Nguyên tắc vốn CSH"],
    ["8", "Nguyên tắc doanh thu"],
    ["9", "Nguyên tắc chi phí"],
  ]
    .map(
      ([n, t]) =>
        `<a href="/ke-toan/che-do-ke-toan/tt99-2025/phu-luc-2/nguyen-tac-${n}/">${esc(t)}</a>`
    )
    .join("");

  return `
<div class="sidebar-head">
  <strong>Account Explorer</strong>
  <a class="sidebar-head-link" href="/ke-toan/che-do-ke-toan/tt99-2025/phu-luc-2/">Phụ lục II</a>
</div>
<input type="search" class="sidebar-filter" id="accountFilter" placeholder="Tìm mã / tên TK…" aria-label="Lọc tài khoản"/>
<select class="sidebar-select" id="accountLoaiFilter" aria-label="Loại tài khoản">
  <option value="">Tất cả loại TK</option>
  ${opts}
</select>
<nav class="account-nav" id="accountNav">${links}<p class="acc-empty" id="accountFilterEmpty" hidden>Không có tài khoản nào khớp.</p></nav>
<details class="sidebar-sub"><summary>Nguyên tắc kế toán (§B)</summary>${nguyenTac}</details>`;
}

/**
 * @param {{ code: string, title: string, path: string }[]} items
 * @param {string} currentPath
 */
export function buildStandardListSidebar(items, currentPath) {
  return items
    .map((it) => {
      const active = it.path === currentPath ? " active" : "";
      return `<a href="${escAttr(it.path)}" class="${active.trim()}">${esc(it.title)}</a>`;
    })
    .join("");
}

export function buildCategoryMegaMenu() {
  return `
<div class="cat-wrap">
  <button type="button" class="btn-icon" id="catBtn" aria-expanded="false">Danh mục ▾</button>
  <nav class="cat-menu" id="catMenu" aria-label="Danh mục thư viện">
    <div class="cat-col">
      <h4>Kế toán</h4>
      <a href="/ke-toan/che-do-ke-toan/tt99-2025/">Thông tư 99/2025</a>
      <a href="/ke-toan/che-do-ke-toan/tt99-2025/phu-luc-2/">Phụ lục II — Hệ thống TK</a>
      <a href="/ke-toan/che-do-ke-toan/tt99-2025/bctc/">Biểu mẫu BCTC</a>
      <a href="/ke-toan/che-do-ke-toan/tt99-2025/so-sanh-tt200/">So sánh TT 200</a>
      <a href="/ke-toan/chuan-muc-ke-toan/">Chuẩn mực VAS</a>
      <a href="/ke-toan/thuat-ngu/">Thuật ngữ kế toán</a>
    </div>
    <div class="cat-col">
      <h4>Kiểm toán</h4>
      <a href="/kiem-toan/chuan-muc-kiem-toan/">Chuẩn mực VSA</a>
      <a href="/kiem-toan/chuan-muc-khac/">Chuẩn mực khác</a>
      <a href="/kiem-toan/thuat-ngu/">Thuật ngữ kiểm toán</a>
    </div>
    <div class="cat-col">
      <h4>Khác</h4>
      <a href="/giao-dich-lien-ket/">Giao dịch liên kết</a>
      <a href="/">Trang chủ thư viện</a>
    </div>
  </nav>
</div>`;
}

/** @param {object} node @param {Map<string, object>} pagesByPath */
function countTreePages(node, pagesByPath) {
  let n = 0;
  if (node.path && pagesByPath.has(node.path) && !node.group) n += 1;
  for (const ch of node.children || []) n += countTreePages(ch, pagesByPath);
  return n;
}

const CROWN_HUB_SUBTITLES = {
  "/ke-toan/": "Chế độ TT99, tài khoản, BCTC, VAS và thuật ngữ",
  "/kiem-toan/": "Chuẩn mực VSA, VSQC và thuật ngữ kiểm toán",
  "/giao-dich-lien-ket/": "Tra cứu quy định giao dịch liên kết & giá chuyển nhượng",
  "/dieu-khoan-su-dung/": "Điều khoản sử dụng Thư viện trực tuyến",
  "/chinh-sach-quyen-rieng-tu/": "Quyền riêng tư và dữ liệu người dùng",
  "/ke-toan/che-do-ke-toan/": "Thông tư 99/2025 — Chế độ kế toán doanh nghiệp",
  "/ke-toan/che-do-ke-toan/tt99-2025/": "Chương, phụ lục, hệ thống TK và BCTC nguyên văn",
  "/ke-toan/chuan-muc-ke-toan/": "Chuẩn mực kế toán Việt Nam (VAS) và TT 210",
  "/kiem-toan/chuan-muc-kiem-toan/": "Hệ thống chuẩn mực kiểm toán VSA",
  "/kiem-toan/chuan-muc-khac/": "VSRE, VSRS, VSAE, khung đảm bảo, đạo đức nghề",
  "/ke-toan/che-do-ke-toan/tt99-2025/bctc/": "12 biểu mẫu B01–B09 · mã số & TK liên quan",
  "/ke-toan/che-do-ke-toan/tt99-2025/so-sanh-tt200/": "So sánh TT99 với Thông tư 200/2014",
  "/ke-toan/thuat-ngu/": "Định nghĩa thuật ngữ chuẩn mực kế toán",
  "/kiem-toan/thuat-ngu/": "Định nghĩa thuật ngữ chuẩn mực kiểm toán",
};

/**
 * User-facing hub card subtitle (never internal docType labels).
 * @param {object} ch tree child
 * @param {Map<string, object>} pagesByPath
 */
export function hubCardSubtitle(ch, pagesByPath) {
  const path = ch.path;
  const fixed = CROWN_HUB_SUBTITLES[path];
  if (fixed) return fixed;

  const meta = pagesByPath.get(path);
  const childCount = countTreePages(ch, pagesByPath);
  if (childCount > 1) return `${childCount} trang tra cứu`;

  if (meta?.docType === "standard" && meta.standardCode) {
    return meta.metadata?.documentNumber
      ? `Nguyên văn · ${meta.metadata.documentNumber}`
      : "Văn bản chuẩn mực nguyên văn";
  }
  if (meta?.docType === "legal_full") {
    return meta.metadata?.documentNumber
      ? `Nguyên văn · ${meta.metadata.documentNumber}`
      : "Văn bản pháp luật nguyên văn";
  }
  if (meta?.docType === "bctc") {
    const lines = meta.lineItems?.length;
    return lines ? `Biểu mẫu BCTC · ${lines} mã số dòng` : "Biểu mẫu BCTC · mã số & hướng dẫn lập";
  }
  if (meta?.docType === "glossary") {
    const terms = meta.terms?.length;
    return terms ? `${terms} thuật ngữ` : "Định nghĩa thuật ngữ chuẩn mực";
  }
  if (meta?.docType === "account") {
    return "Hướng dẫn tài khoản theo Phụ lục II TT99";
  }
  if (meta?.docType === "voucher" || meta?.docType === "book") {
    return "Mẫu biểu theo Thông tư 99/2025";
  }
  if (meta?.docType === "crown_original") {
    return "Tổng quan & điều hướng Crown";
  }
  if (childCount === 1) return "1 trang tra cứu";
  return "Mở mục tra cứu";
}

/**
 * @param {object} node manifest tree node
 * @param {Map<string, object>} pagesByPath
 */
export function buildHubCardsHtml(node, pagesByPath, opts = {}) {
  const children = (node.children || [])
    .filter((c) => c.path && (pagesByPath.has(c.path) || c.children?.length))
    .sort((a, b) => sortHubChildren(a, b, pagesByPath));
  if (!children.length) return "";
  const isStandards = opts.hubFilter === "vas" || opts.hubFilter === "vsa";
  const rowMeta = children.map((ch) => {
    const meta = pagesByPath.get(ch.path);
    const standardCode =
      meta?.standardCode || ch.title?.match(/\b(VAS|VSA|VSRS|VSRE|VSAE|VSQC|TT)\s*[\w.]+/i)?.[0] || "";
    return { ch, standardCode };
  });
  const hasAnyCode = rowMeta.some(({ ch, standardCode }) =>
    hubItemHasCode({ title: ch.title, standardCode })
  );
  const rows = rowMeta
    .map(({ ch, standardCode }) => {
      const sub = hubCardSubtitle(ch, pagesByPath);
      return hubListRow({
        href: ch.path,
        title: ch.title,
        subtitle: sub,
        standardCode,
        omitMeta: isStandards ? false : !sub,
        omitCodeColumn: !hasAnyCode,
      });
    })
    .join("");
  return wrapHubList({
    rowsHtml: rows,
    count: children.length,
    countLabel: isStandards ? "chuẩn mực" : "mục",
    filterable: isStandards,
    filterPlaceholder: "Lọc theo số hoặc tên chuẩn mực…",
    colCode: "Mã",
    colTitle: isStandards ? "Tên chuẩn mực" : "Tên",
    colMeta: isStandards ? "Văn bản ban hành" : "Mô tả",
    omitCodeColumn: !hasAnyCode,
  });
}

/**
 * @param {object[]} manifestPages
 * @param {string} rootPath
 */
export function listStandardsUnder(manifestPages, rootPath) {
  return manifestPages
    .filter((p) => p.path.startsWith(rootPath) && p.path !== rootPath && p.docType === "standard")
    .sort((a, b) => a.title.localeCompare(b.title, "vi"));
}

export function sidebarToolbar() {
  return `<div class="nav-toolbar">
  <button type="button" class="nav-tool" id="navExpandAll" type="button">Mở tất cả</button>
  <button type="button" class="nav-tool" id="navCollapseAll" type="button">Thu gọn</button>
</div>`;
}