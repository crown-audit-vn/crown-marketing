import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { esc, escAttr } from "./escape.mjs";
import { accountHref } from "./accounts-data.mjs";
import { enhancePhuLuc2Page } from "./content-enhance.mjs";

const __dirname = dirname(fileURLToPath(import.meta.url));
const DATA_ROOT = join(__dirname, "..", "..", "data", "library");

/** @type {{ accounts: { code: string, name: string }[] } | null} */
let tt200Cache = null;

export function loadTt200Level1() {
  if (!tt200Cache) {
    tt200Cache = JSON.parse(
      readFileSync(join(DATA_ROOT, "derived", "tt200-level1.json"), "utf8")
    );
  }
  return tt200Cache.accounts;
}

export function compareStatus(tt99Name, tt200Rec) {
  if (!tt200Rec) return { kind: "new", label: "Mới (TT99)" };
  const n99 = normName(tt99Name);
  const n200 = normName(tt200Rec.name);
  if (n99 === n200) return { kind: "same", label: "Giữ nguyên" };
  return { kind: "renamed", label: "Đổi tên" };
}

function normName(s) {
  return (s || "")
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * ARIA tab panel wrapper
 * @param {string} groupId
 * @param {{ id: string, label: string, html: string, selected?: boolean }[]} tabs
 */
export function renderTabGroup(groupId, tabs) {
  if (!tabs.length) return "";
  const tabList = tabs
    .map((t, i) => {
      const sel = t.selected ?? i === 0;
      return `<button type="button" role="tab" id="${groupId}-tab-${t.id}" class="lib-tab${sel ? " is-active" : ""}" aria-selected="${sel}" aria-controls="${groupId}-panel-${t.id}" data-tab-target="${t.id}">${esc(t.label)}</button>`;
    })
    .join("");
  const panels = tabs
    .map((t, i) => {
      const sel = t.selected ?? i === 0;
      return `<div role="tabpanel" id="${groupId}-panel-${t.id}" class="lib-tab-panel${sel ? " is-active" : ""}" aria-labelledby="${groupId}-tab-${t.id}"${sel ? "" : ' hidden'}>${t.html}</div>`;
    })
    .join("");
  return `<div class="lib-tabs" data-tab-group="${escAttr(groupId)}"><div role="tablist" class="lib-tablist" aria-label="Nội dung">${tabList}</div>${panels}</div>`;
}

function extractTocFromHtml(contentHtml) {
  const toc = [];
  const re = /<h2\s+id="([^"]+)"[^>]*>([\s\S]*?)<\/h2>/gi;
  let m;
  while ((m = re.exec(contentHtml || ""))) {
    toc.push({ id: m[1], text: m[2].replace(/<[^>]+>/g, "").trim() });
  }
  return toc;
}

/**
 * Full Mục lục block for TT99 hub
 * @param {Map<string, object>} pagesByPath
 */
export function buildTt99MucLuc(pagesByPath) {
  const chapters = [
    { path: "/ke-toan/che-do-ke-toan/tt99-2025/chuong-1/", label: "Chương I — Quy định chung", n: 1 },
    { path: "/ke-toan/che-do-ke-toan/tt99-2025/chuong-2/", label: "Chương II — Chứng từ kế toán", n: 2 },
    { path: "/ke-toan/che-do-ke-toan/tt99-2025/chuong-3/", label: "Chương III — Tài khoản kế toán", n: 3 },
    { path: "/ke-toan/che-do-ke-toan/tt99-2025/chuong-4/", label: "Chương IV — Sổ kế toán", n: 4 },
    { path: "/ke-toan/che-do-ke-toan/tt99-2025/chuong-5/", label: "Chương V — Báo cáo tài chính", n: 5 },
    { path: "/ke-toan/che-do-ke-toan/tt99-2025/chuong-6/", label: "Chương VI — Tổ chức thực hiện", n: 6 },
  ];

  let chHtml = "";
  for (const ch of chapters) {
    const page = pagesByPath.get(ch.path);
    const dieu = page ? extractTocFromHtml(page.contentHtml) : [];
    chHtml += `<li class="muc-luc-chapter"><a href="${escAttr(ch.path)}"><strong>${esc(ch.label)}</strong></a>`;
    if (dieu.length) {
      chHtml += `<ul class="muc-luc-dieu">${dieu
        .map(
          (d) =>
            `<li><a href="${escAttr(ch.path)}#${escAttr(d.id)}">${esc(d.text)}</a></li>`
        )
        .join("")}</ul>`;
    }
    chHtml += `</li>`;
  }

  const pl = [
    {
      href: "/ke-toan/che-do-ke-toan/tt99-2025/phu-luc-1/",
      title: "Phụ lục I — Chứng từ",
      note: "Danh mục & biểu mẫu chứng từ",
    },
    {
      href: "/ke-toan/che-do-ke-toan/tt99-2025/phu-luc-2/",
      title: "Phụ lục II — Hệ thống tài khoản",
      note: "71 tài khoản cấp 1",
    },
    {
      href: "/ke-toan/che-do-ke-toan/tt99-2025/phu-luc-3/",
      title: "Phụ lục III — Sổ kế toán",
      note: "Danh mục & mẫu sổ",
    },
    {
      href: "/ke-toan/che-do-ke-toan/tt99-2025/phu-luc-4/",
      title: "Phụ lục IV — Báo cáo tài chính",
      note: "Biểu mẫu & hướng dẫn lập",
    },
  ];

  const bctcForms = [
    "b01-dn",
    "b02-dn",
    "b03-dn",
    "b09-dn",
    "b01-dnklt",
    "b02-dnklt",
    "b03-dnklt",
  ];
  const bctcLinks = bctcForms
    .map((slug) => {
      const p = `/ke-toan/che-do-ke-toan/tt99-2025/bctc/${slug}/`;
      if (!pagesByPath.has(p)) return "";
      const pg = pagesByPath.get(p);
      return `<li><a href="${escAttr(p)}">${esc(pg.title.split("—")[0].trim())}</a></li>`;
    })
    .filter(Boolean)
    .join("");

  return `<section class="tt99-muc-luc crown-block" id="muc-luc-tt99" aria-labelledby="muc-luc-h">
<h2 id="muc-luc-h">Mục lục Thông tư 99/2025/TT-BTC</h2>
<nav class="muc-luc-grid" aria-label="Mục lục văn bản">
<div class="muc-luc-col"><h3>6 Chương (31 Điều)</h3><ol class="muc-luc-chapters">${chHtml}</ol></div>
<div class="muc-luc-col"><h3>4 Phụ lục</h3><ul>${pl
    .map(
      (x) =>
        `<li><a href="${escAttr(x.href)}"><strong>${esc(x.title)}</strong></a><span class="muted">${esc(x.note)}</span></li>`
    )
    .join("")}</ul>
<h3>Biểu mẫu BCTC</h3><ul>${bctcLinks || "<li><a href=\"/ke-toan/che-do-ke-toan/tt99-2025/bctc/\">Xem tất cả biểu mẫu</a></li>"}</ul>
<h3>So sánh chế độ cũ</h3><ul>
<li><a href="/ke-toan/che-do-ke-toan/tt99-2025/so-sanh-tt200/">So sánh TT 200/2014 và TT 99/2025</a></li>
<li><a href="/ke-toan/che-do-ke-toan/tt99-2025/so-sanh-tt200/chuyen-doi-ma-so/">Chuyển đổi mã số TK</a></li>
</ul></div>
</nav></section>`;
}

/**
 * Full HTML index of voucher (chứng từ) pages for Phụ lục I hub.
 * @param {Map<string, object>} pagesByPath
 */
export function buildPhuLuc1Index(pagesByPath) {
  const items = [...pagesByPath.values()]
    .filter((p) => p.docType === "voucher" && p.path.includes("/chung-tu/"))
    .sort((a, b) => a.title.localeCompare(b.title, "vi"));
  if (!items.length) return "";
  const lis = items
    .map((p) => `<li><a href="${escAttr(p.path)}">${esc(p.title)}</a></li>`)
    .join("");
  return `<nav class="appendix-index crown-block" aria-labelledby="pl1-index-h">
<h2 id="pl1-index-h">Danh mục mẫu chứng từ (${items.length})</h2>
<ol class="appendix-index-list">${lis}</ol>
</nav>`;
}

/**
 * Full HTML index of book (sổ kế toán) pages for Phụ lục III hub.
 * @param {Map<string, object>} pagesByPath
 */
export function buildPhuLuc3Index(pagesByPath) {
  const items = [...pagesByPath.values()]
    .filter((p) => p.docType === "book" && p.path.includes("/so-ke-toan/"))
    .sort((a, b) => a.title.localeCompare(b.title, "vi"));
  if (!items.length) return "";
  const lis = items
    .map((p) => `<li><a href="${escAttr(p.path)}">${esc(p.title)}</a></li>`)
    .join("");
  return `<nav class="appendix-index crown-block" aria-labelledby="pl3-index-h">
<h2 id="pl3-index-h">Danh mục mẫu sổ kế toán (${items.length})</h2>
<ol class="appendix-index-list">${lis}</ol>
</nav>`;
}

export function buildChapterArticleIndex(contentHtml) {
  const dieu = extractTocFromHtml(contentHtml).filter((d) => d.id.startsWith("dieu-"));
  if (!dieu.length) return "";
  const links = dieu.map((d) => `<a href="#${escAttr(d.id)}">${esc(d.text)}</a>`).join("");
  return `<details class="chapter-jump-wrap"><summary class="chapter-jump-summary">Danh sách ${dieu.length} Điều trong chương</summary><nav class="chapter-jump" aria-label="Danh sách Điều">${links}</nav></details>`;
}

/**
 * Interactive COA catalog from parsed level-1 rows
 * @param {import('./accounts-data.mjs').parseChartOfAccounts extends Function ? object[] : any} level1
 */
function buildCoaInteractiveCatalog(level1) {
  const byLoai = new Map();
  for (const row of level1) {
    const bucket = byLoai.get(row.loai) || [];
    bucket.push(row);
    byLoai.set(row.loai, bucket);
  }
  const totalAccounts = level1.length;
  let html = `<div class="coa-catalog" id="coaCatalog">
<div class="hub-list-toolbar coa-list-toolbar">
<div class="coa-toolbar-filters">
<input type="search" id="coaCatSearch" placeholder="Tìm mã hoặc tên tài khoản…" aria-label="Lọc danh mục tài khoản"/>
<select id="coaCatLoai" aria-label="Loại tài khoản"><option value="">Tất cả loại (9 nhóm)</option>`;
  for (const [loai, label] of Object.entries({
    1: "Loại 1 — Tài sản",
    2: "Loại 2 — Nợ phải trả",
    3: "Loại 3 — Vốn chủ sở hữu",
    4: "Loại 4 — Doanh thu",
    5: "Loại 5 — Chi phí SXKD",
    6: "Loại 6 — Thu nhập khác",
    7: "Loại 7 — Chi phí khác",
    8: "Loại 8 — Xác định KQKD",
  })) {
    html += `<option value="${loai}">${esc(label)}</option>`;
  }
  html += `</select></div><span class="hub-list-count" id="coaListCount" data-count-label="tài khoản">${totalAccounts} tài khoản</span></div>`;
  for (const [loai, rows] of byLoai) {
    const loaiLabel = rows[0]?.loaiLabel || `Loại ${loai}`;
    html += `<section class="coa-class-block" data-loai="${loai}" id="coa-loai-${loai}"><h3>${esc(loaiLabel)}</h3><nav class="hub-list hub-list--no-meta coa-account-list" aria-label="${escAttr(loaiLabel)}"><div class="hub-list-head" aria-hidden="true"><span class="hub-list-col hub-list-col-code">Mã TK</span><span class="hub-list-col hub-list-col-title">Tên tài khoản</span><span class="hub-list-col hub-list-col-action"></span></div>`;
    for (const r of rows) {
      html += `<a class="hub-list-row coa-card" href="${escAttr(r.href)}" data-loai="${r.loai}" data-code="${escAttr(r.code)}" data-hub-filter="${escAttr(`tk ${r.code} ${r.name}`.toLowerCase())}"><span class="hub-list-badge">${esc(r.code)}</span><span class="hub-list-title">${esc(r.name)}</span><span class="hub-list-arrow" aria-hidden="true">→</span></a>`;
    }
    html += `</nav></section>`;
  }
  html += `</div>`;
  return html;
}

/** @param {import('./accounts-data.mjs').CoaRow[]} level1 */
export function buildPhuLuc2Toc(level1) {
  const toc = [{ id: "coaCatalog", text: "Danh mục tương tác", depth: 2 }];
  const seen = new Set();
  for (const row of level1 || []) {
    if (seen.has(row.loai)) continue;
    seen.add(row.loai);
    toc.push({
      id: `coa-loai-${row.loai}`,
      text: row.loaiLabel || `Loại ${row.loai}`,
      depth: 3,
    });
  }
  return toc;
}

export function wrapPhuLuc2Tabs(bodyHtml, level1) {
  const verbatim = enhancePhuLuc2Page(bodyHtml);
  return renderTabGroup("phu-luc-2", [
    { id: "danh-muc", label: "Danh mục tương tác", html: buildCoaInteractiveCatalog(level1) },
    { id: "nguyen-van", label: "Nguyên văn", html: `<div class="legal-verbatim">${verbatim}</div>` },
  ]);
}

function sliceBetween(html, startId, endId) {
  const startRe = new RegExp(`<h2[^>]*id="${startId}"[\\s\\S]*`, "i");
  const m = (html || "").match(startRe);
  if (!m) return "";
  let chunk = m[0];
  if (endId) {
    const endRe = new RegExp(`<h2[^>]*id="${endId}"`, "i");
    const endM = chunk.match(endRe);
    if (endM && endM.index != null) chunk = chunk.slice(0, endM.index);
  }
  return chunk;
}

function listItemsUnderStrong(html, strongText) {
  const re = new RegExp(
    `<p><strong>${strongText}:?<\\/strong><\\/p>([\\s\\S]*?)(?=<p><strong>|$)`,
    "i"
  );
  const m = (html || "").match(re);
  if (!m) return [];
  const items = [];
  for (const p of m[1].matchAll(/<p>([\s\S]*?)<\/p>/gi)) {
    const t = p[1].replace(/<[^>]+>/g, "").replace(/^[-–]\s*/, "").trim();
    if (t && !/^Số dư/i.test(t)) items.push(t);
  }
  return items;
}

export function buildAccountQuickRefHtml(contentHtml, code, bctcRefs) {
  const ketCau = sliceBetween(contentHtml, "ket-cau", "phuong-phap");
  const no = listItemsUnderStrong(ketCau, "Bên Nợ");
  const co = listItemsUnderStrong(ketCau, "Bên Có");
  let soDu = "";
  const sdM = ketCau.match(/<p><strong>Số dư[^<]*<\/strong><\/p>\s*<p>([\s\S]*?)<\/p>/i);
  if (sdM) soDu = sdM[1].replace(/<[^>]+>/g, "").trim();

  const noRows = no.map((t) => `<tr><th scope="row">Bên Nợ</th><td>${esc(t)}</td></tr>`).join("");
  const coRows = co.map((t) => `<tr><th scope="row">Bên Có</th><td>${esc(t)}</td></tr>`).join("");

  const counterparts = new Set();
  for (const j of (contentHtml || "").matchAll(/<div class="journal-entry"[\s\S]*?<\/div>/gi)) {
    for (const tk of j[0].matchAll(/\b(?:TK|Tài khoản)\s+(\d{3})/gi)) {
      if (tk[1] !== code) counterparts.add(tk[1]);
    }
  }

  const bctcTable =
    bctcRefs?.length ?
      `<table class="quick-ref-table"><thead><tr><th>Biểu mẫu</th><th>Mã số</th><th>Chỉ tiêu</th></tr></thead><tbody>${bctcRefs
        .map(
          (r) =>
            `<tr><td><a href="${escAttr(r.formPath)}">${esc(r.form)}</a></td><td><a href="${escAttr(r.href)}">${esc(r.line)}</a></td><td>${esc(r.label)}</td></tr>`
        )
        .join("")}</tbody></table>`
    : `<p class="muted">Chưa có chỉ tiêu BCTC gắn trực tiếp — xem Phụ lục IV.</p>`;

  return `<div class="account-quick-ref">
<table class="quick-ref-table debt-credit"><caption class="sr-only">Tóm tắt Bên Nợ / Bên Có</caption>
<thead><tr><th scope="col">Nợ / Có</th><th scope="col">Nội dung phản ánh</th></tr></thead>
<tbody>${noRows}${coRows}</tbody></table>
${soDu ? `<p class="so-du-note"><strong>Số dư:</strong> ${esc(soDu)}</p>` : ""}
<h3>Tài khoản đối ứng thường gặp</h3>
<p class="tk-chip-row">${[...counterparts]
    .sort()
    .map((c) => `<a class="tk-chip" href="${accountHref(c)}">TK ${esc(c)}</a>`)
    .join(" ") || '<span class="muted">—</span>'}</p>
<h3>Chỉ tiêu lên Báo cáo tài chính</h3>
${bctcTable}
</div>`;
}

export function wrapAccountPageTabs(contentHtml, code, bctcRefs) {
  const quick = buildAccountQuickRefHtml(contentHtml, code, bctcRefs);
  return renderTabGroup(`tk-${code}`, [
    { id: "nguyen-van", label: "Nguyên văn", html: `<div class="legal-verbatim">${contentHtml}</div>` },
    { id: "tra-cuu", label: "Tra cứu nhanh", html: quick, selected: false },
  ]);
}

export function tt200CompareIndex(tt99Rows) {
  const tt200 = loadTt200Level1();
  const by200 = new Map(tt200.map((a) => [a.code, a]));
  const by99 = new Map(tt99Rows.map((a) => [a.code, a]));
  const added = [];
  const removed = [];
  const renamed = [];
  const same = [];
  for (const row of tt99Rows) {
    const t200 = by200.get(row.code);
    const st = compareStatus(row.name, t200);
    if (st.kind === "new") added.push(row);
    else if (st.kind === "renamed") renamed.push({ tt99: row, tt200: t200 });
    else same.push(row);
  }
  for (const t200 of tt200) {
    if (!by99.has(t200.code)) removed.push(t200);
  }
  return { added, removed, renamed, same, tt200, tt99Rows };
}

function mappingRows(tt99Rows) {
  const tt200 = loadTt200Level1();
  const by200 = new Map(tt200.map((a) => [a.code, a]));
  return tt99Rows.map((r) => {
    const t2 = by200.get(r.code);
    const st = compareStatus(r.name, t2);
    return { tt99: r, tt200: t2, status: st };
  });
}

export function renderTt200CompareBody(tt99Rows) {
  const { added, removed, renamed, same } = tt200CompareIndex(tt99Rows);
  const metrics = `<div class="compare-metrics" aria-label="Tóm tắt thay đổi">
<span><strong>${tt99Rows.length}</strong> TK cấp 1 (TT99)</span>
<span><strong>${added.length}</strong> tài khoản mới</span>
<span><strong>${renamed.length}</strong> đổi tên</span>
<span><strong>${removed.length}</strong> bỏ (TT200)</span>
<span><strong>${same.length}</strong> giữ nguyên</span>
</div>`;

  const nav = `<nav class="compare-anchors" aria-label="Mục trong trang">
<a href="#tk-moi">Tài khoản thêm mới</a>
<a href="#tk-doi-ten">Đổi tên / tách / gộp</a>
<a href="#tk-bo">Tài khoản bỏ</a>
<a href="#bctc-doi">Thay đổi biểu mẫu BCTC</a>
</nav>`;

  const rowRemoved = removed
    .map(
      (t) =>
        `<tr data-row><td><code>${esc(t.code)}</code></td><td>${esc(t.name)}</td><td class="muted">Không còn trong TT99</td></tr>`
    )
    .join("");
  const rowRenamed = renamed
    .map(
      ({ tt99, tt200 }) =>
        `<tr data-row><td><a href="${accountHref(tt99.code)}">${esc(tt99.code)}</a></td><td>${esc(tt200.name)}</td><td>${esc(tt99.name)}</td><td><span class="badge-renamed">Đổi tên</span></td></tr>`
    )
    .join("");
  const rowAdded = added
    .map(
      (t) =>
        `<tr data-row><td><a href="${accountHref(t.code)}">${esc(t.code)}</a></td><td>${esc(t.name)}</td><td><span class="badge-new">Mới</span></td></tr>`
    )
    .join("");

  const bctc = `<section class="crown-block" id="bctc-doi"><h2>Thay đổi biểu mẫu BCTC</h2>
<table class="compare-table"><thead><tr><th>Nội dung</th><th>TT 200/2014</th><th>TT 99/2025</th></tr></thead><tbody>
<tr><td>Tên B01-DN</td><td>Bảng cân đối kế toán</td><td>Báo cáo tình hình tài chính</td></tr>
<tr><td>Thuyết minh chung</td><td>Theo Phụ lục IV TT200</td><td><a href="/ke-toan/che-do-ke-toan/tt99-2025/bctc/b09-dn/">B09-DN</a> (Phụ lục IV TT99)</td></tr>
<tr><td>Biểu mẫu</td><td><a href="/ke-toan/che-do-ke-toan/tt99-2025/so-sanh-tt200/chuyen-doi-ma-so/">Chuyển đổi mã số</a></td><td><a href="/ke-toan/che-do-ke-toan/tt99-2025/bctc/">Danh mục BCTC TT99</a></td></tr>
</tbody></table></section>`;

  return `${metrics}${nav}
<section class="crown-block" id="tk-moi"><h2>Tài khoản thêm mới (TT99)</h2>
<input type="search" class="compare-filter" data-filter-target="#tbl-moi" placeholder="Lọc mã / tên…"/>
<table class="compare-table" id="tbl-moi"><thead><tr><th>Mã TT99</th><th>Tên tài khoản</th><th>Trạng thái</th></tr></thead><tbody>${rowAdded || '<tr><td colspan="3">—</td></tr>'}</tbody></table></section>
<section class="crown-block" id="tk-doi-ten"><h2>Tài khoản đổi tên (cùng mã)</h2>
<input type="search" class="compare-filter" data-filter-target="#tbl-rename" placeholder="Lọc mã / tên…"/>
<table class="compare-table" id="tbl-rename"><thead><tr><th>Mã</th><th>TT200</th><th>TT99</th><th></th></tr></thead><tbody>${rowRenamed || '<tr><td colspan="4">—</td></tr>'}</tbody></table></section>
<section class="crown-block" id="tk-bo"><h2>Tài khoản bỏ (chỉ có TT200)</h2>
<input type="search" class="compare-filter" data-filter-target="#tbl-bo" placeholder="Lọc mã / tên…"/>
<table class="compare-table" id="tbl-bo"><thead><tr><th>Mã TT200</th><th>Tên (TT200)</th><th>Ghi chú</th></tr></thead><tbody>${rowRemoved || '<tr><td colspan="3">—</td></tr>'}</tbody></table></section>
${bctc}`;
}

export function renderChuyenDoiMaSoBody(tt99Rows) {
  const rows = mappingRows(tt99Rows);
  const tr = rows
    .map(({ tt99, tt200, status }) => {
      const t200Cell = tt200 ?
        `<code>${esc(tt200.code)}</code> — ${esc(tt200.name)}`
      : `<span class="muted">—</span>`;
      return `<tr data-row data-codes="${escAttr(tt99.code)} ${escAttr(tt200?.code || "")}">
<td><a href="${accountHref(tt99.code)}"><strong>${esc(tt99.code)}</strong></a></td>
<td>${esc(tt99.name)}</td>
<td>${t200Cell}</td>
<td><span class="badge-${status.kind}">${esc(status.label)}</span></td></tr>`;
    })
    .join("");
  const removed = loadTt200Level1()
    .filter((t) => !tt99Rows.find((r) => r.code === t.code))
    .map(
      (t) =>
        `<tr data-row data-codes="${escAttr(t.code)}"><td class="muted">—</td><td class="muted">—</td><td><code>${esc(t.code)}</code> — ${esc(t.name)}</td><td><span class="badge-removed">Bỏ</span></td></tr>`
    )
    .join("");

  return `<section class="crown-block"><h1>Chuyển đổi mã số tài khoản (TT200 → TT99)</h1>
<p>Tra cứu nhanh đối chiếu <strong>mã tài khoản cấp 1</strong> giữa Phụ lục I Thông tư 200/2014 và Phụ lục II Thông tư 99/2025. Mỗi mã TT99 liên kết tới trang nguyên văn.</p>
<input type="search" id="mapSearch" class="compare-filter" placeholder="Tìm theo mã TT200, TT99 hoặc tên…" aria-label="Lọc bảng chuyển đổi"/>
<table class="compare-table" id="mapTable"><thead><tr><th>TT99</th><th>Tên TT99</th><th>TT200 tương ứng</th><th>Trạng thái</th></tr></thead><tbody>${tr}${removed}</tbody></table></section>`;
}

export function accountTt200Badge(code, tt99Name) {
  const tt200 = loadTt200Level1().find((a) => a.code === code);
  const st = compareStatus(tt99Name, tt200);
  if (st.kind === "new") {
    return `<a class="tt200-badge badge-new" href="/ke-toan/che-do-ke-toan/tt99-2025/so-sanh-tt200/#tk-moi">Mới (TT99)</a>`;
  }
  if (st.kind === "renamed") {
    return `<a class="tt200-badge badge-renamed" href="/ke-toan/che-do-ke-toan/tt99-2025/so-sanh-tt200/#tk-doi-ten" title="TT200: ${escAttr(tt200.name)}">Đổi tên · TT200</a>`;
  }
  return `<a class="tt200-badge badge-same" href="/ke-toan/che-do-ke-toan/tt99-2025/so-sanh-tt200/chuyen-doi-ma-so/">Giữ nguyên · TT200</a>`;
}

export function accountPrevNext(code, level1) {
  const idx = level1.findIndex((r) => r.code === code);
  if (idx < 0) return "";
  const prev = idx > 0 ? level1[idx - 1] : null;
  const next = idx < level1.length - 1 ? level1[idx + 1] : null;
  return `<nav class="tk-prev-next" aria-label="Tài khoản liền kề">
${prev ? `<a href="${escAttr(prev.href)}">← TK ${esc(prev.code)}</a>` : "<span></span>"}
${next ? `<a href="${escAttr(next.href)}">TK ${esc(next.code)} →</a>` : "<span></span>"}
</nav>`;
}