import { esc, escAttr } from "./escape.mjs";

function renderDefinitionBlock(d, index) {
  const srcs = (d.sources || [])
    .map((s) => `<a href="${escAttr(s.href)}">${esc(s.label)}</a>`)
    .join(", ");
  return `<blockquote class="glossary-definition" data-def-index="${index}"><p>${esc(d.definition)}</p>${
    srcs ? `<footer class="glossary-source">Nguồn: ${srcs}</footer>` : ""
  }</blockquote>`;
}

export function renderGlossaryTermSection(t) {
  const defs = (t.definitions || []).map((d, i) => renderDefinitionBlock(d, i)).join("\n");
  const srcLabels = [
    ...new Set((t.definitions || []).flatMap((d) => (d.sources || []).map((s) => s.label))),
  ];
  const tags = srcLabels.length
    ? `<p class="glossary-term-sources">${srcLabels.map((l) => `<span class="glossary-src-tag">${esc(l)}</span>`).join("")}</p>`
    : "";
  return `<section class="glossary-term" id="term-${escAttr(t.id)}"><h2 class="glossary-term-title">${esc(t.term)}</h2>${tags}\n${defs}\n</section>`;
}

function glossaryStandardOptions(terms) {
  const labels = new Set();
  for (const t of terms || []) {
    for (const d of t.definitions || []) {
      for (const s of d.sources || []) {
        if (s.label) labels.add(s.label);
      }
    }
  }
  return [...labels].sort((a, b) => a.localeCompare(b, "vi"));
}

export function buildGlossaryPageIntro(page) {
  const n = page.terms?.length || 0;
  const stdOpts = glossaryStandardOptions(page.terms)
    .map((l) => `<option value="${escAttr(l)}">${esc(l)}</option>`)
    .join("");
  return `<header class="glossary-page-head crown-block">
<h1>${esc(page.title || "Thuật ngữ")}</h1>
<p class="glossary-page-meta"><strong>${n}</strong> thuật ngữ · tra theo tên, nghĩa hoặc chuẩn mực nguồn</p>
<div class="glossary-filters">
<label class="glossary-filter-wrap">Từ khóa
<input type="search" id="glossaryFilter" placeholder="Ví dụ: doanh thu, hợp nhất, 07…" autocomplete="off" aria-controls="glossary-main"/>
</label>
<label class="glossary-filter-wrap">Chuẩn mực
<select id="glossaryStandardFilter" aria-label="Lọc theo chuẩn mực nguồn">
<option value="">Tất cả chuẩn mực</option>${stdOpts}
</select>
</label>
</div>
<p class="glossary-filter-empty muted" id="glossaryFilterEmpty" hidden>Không có thuật ngữ phù hợp — thử từ khóa ngắn hơn hoặc bỏ bộ lọc chuẩn mực.</p>
</header>`;
}

export function buildGlossaryPageClose() {
  return `</div></div>`;
}
import { accountHref, nguyenTacForAccount } from "./accounts-data.mjs";
import { groupGlossaryTermsByLetter, sortGlossaryTerms } from "./glossary-vi.mjs";

/**
 * Link level-1 accounts in Phụ lục II table + explorer wrapper.
 * @param {string} html
 */
export function enhancePhuLuc2Page(html) {
  let out = html.replace(
    /(<table>[\s\S]*?<\/table>)/,
    `<div class="coa-explorer" id="coaExplorer">
<input type="search" id="coaSearch" placeholder="Tìm mã hoặc tên tài khoản…" aria-label="Lọc bảng tài khoản"/>
<select id="coaLoai" aria-label="Loại tài khoản"><option value="">Tất cả loại</option>
<option value="1">Loại 1 — Tài sản</option><option value="2">Loại 2 — Nợ phải trả</option>
<option value="3">Loại 3 — Vốn chủ sở hữu</option><option value="4">Loại 4 — Doanh thu</option>
<option value="5">Loại 5 — Chi phí SXKD</option><option value="6">Loại 6 — Thu nhập khác</option>
<option value="7">Loại 7 — Chi phí khác</option><option value="8">Loại 8 — Xác định KQKD</option>
</select>
<div class="coa-table-wrap">$1</div></div>`
  );

  let loai = 0;
  out = out.replace(/<tr>([\s\S]*?)<\/tr>/gi, (full, inner) => {
    if (/LOẠI TÀI KHOẢN TÀI SẢN/i.test(inner)) loai = 1;
    else if (/LOẠI TÀI KHOẢN NỢ PHẢI TRẢ/i.test(inner)) loai = 2;
    else if (/LOẠI TÀI KHOẢN VỐN CHỦ SỞ HỮU/i.test(inner)) loai = 3;
    else if (/LOẠI TÀI KHOẢN DOANH THU/i.test(inner)) loai = 4;
    else if (/LOẠI TÀI KHOẢN CHI PHÍ SẢN XUẤT/i.test(inner)) loai = 5;
    else if (/LOẠI TÀI KHOẢN THU NHẬP KHÁC/i.test(inner)) loai = 6;
    else if (/LOẠI TÀI KHOẢN CHI PHÍ KHÁC/i.test(inner)) loai = 7;
    else if (/TÀI KHOẢN XÁC ĐỊNH KẾT QUẢ KINH DOANH/i.test(inner)) loai = 8;

    const codeM = inner.match(/<td><strong>(\d{2})<\/strong><\/td><td><strong>(\d{3})<\/strong><\/td>/);
    if (!codeM) return `<tr>${inner}</tr>`;
    const code = codeM[2];
    const href = accountHref(code);
    let row = inner
      .replace(
        `<td><strong>${code}</strong></td>`,
        `<td><strong><a href="${href}" class="coa-account-link">${code}</a></strong></td>`
      );
    row = row.replace(/<td><strong>([^<]+)<\/strong><\/td>\s*<\/tr>$/i, (m, name) => {
      return `<td><strong><a href="${href}" class="coa-account-link">${name}</a></strong></td>`;
    });
    return `<tr class="coa-row" data-loai="${loai}" data-code="${code}">${row}`;
  });
  return out;
}

function tkChipsHtml(accounts) {
  return (accounts || [])
    .map(
      (a) =>
        `<a class="tk-chip" href="${escAttr(a.href)}" title="${escAttr(a.title || "")}">TK ${esc(a.account)}</a>`
    )
    .join(" ");
}

/**
 * @param {string} tableInner
 * @param {Map<string, object>} byCode
 */
function alignBctcTableAccountColumn(tableInner, byCode) {
  return tableInner.replace(/<tr([^>]*)>([\s\S]*?)<\/tr>/gi, (full, attrs, inner) => {
    if (inner.includes("tk-chips-cell")) return full;
    const tdCount = (inner.match(/<td/gi) || []).length;
    if (tdCount !== 5) return full;

    if (/<strong>Mã số<\/strong>/i.test(inner)) {
      return `<tr${attrs}>${inner}<td><strong>Tài khoản</strong></td></tr>`;
    }
    if (/<em>1<\/em>/.test(inner) && /<em>5<\/em>/.test(inner)) {
      return `<tr${attrs}>${inner}<td><em>6</em></td></tr>`;
    }

    const codeM = attrs.match(/data-line="([^"]+)"/);
    if (codeM) {
      const li = byCode.get(codeM[1]);
      const chips = li?.accounts?.length ? tkChipsHtml(li.accounts) : "";
      return `<tr${attrs}>${inner}<td class="tk-chips-cell">${chips}</td></tr>`;
    }

    return `<tr${attrs}>${inner}<td class="tk-chips-cell"></td></tr>`;
  });
}

/**
 * @param {string} html
 * @param {object[]} lineItems
 */
export function enhanceBctcTable(html, lineItems) {
  const byCode = new Map((lineItems || []).map((li) => [li.code, li]));
  return html.replace(/<table>([\s\S]*?)<\/table>/gi, (full, inner) => {
    if (!/data-line=/.test(inner)) return full;
    return `<table>${alignBctcTableAccountColumn(inner, byCode)}</table>`;
  });
}

/**
 * @param {string} code
 * @param {import('./accounts-data.mjs').buildAccountIndexes extends Function ? never : any} refs
 */
export function buildAccountQuickBar(code, coaRow, bctcRefs, pagesByPath, tt200BadgeHtml = "") {
  const chips =
    (bctcRefs || [])
      .slice(0, 12)
      .map(
        (r) =>
          `<a class="bctc-chip" href="${escAttr(r.href)}">${esc(r.form)} · ${esc(r.line)}</a>`
      )
      .join("") || '<span class="muted">—</span>';
  return `<div class="account-quick" aria-label="Thông tin nhanh và lên BCTC">
  <div><span class="label">Loại tài khoản</span> ${esc(coaRow?.loaiLabel || "—")}</div>
  <div class="bctc-chips-wrap"><span class="label">Lên BCTC</span> ${chips}</div>
  <div class="account-quick-links"><span class="label">So với TT200</span> ${tt200BadgeHtml || "—"}</div>
</div>`;
}

export function buildRelatedRail(code, coaRow, counterparts, pagesByPath, pagePath = "") {
  const regime =
    pagePath.match(/^(\/ke-toan\/che-do-ke-toan\/[^/]+\/)/)?.[1] || "/ke-toan/che-do-ke-toan/tt99-2025/";
  const nt = nguyenTacForAccount(code);
  let html = `<section class="related-block" aria-labelledby="related-heading">
<h2 id="related-heading">Liên quan</h2><ul>`;
  if (nt && pagesByPath.has(nt)) {
    html += `<li><a href="${escAttr(nt)}">Nguyên tắc kế toán (nhóm)</a></li>`;
  }
  html += `<li><a href="${escAttr(regime)}chuong-3/#dieu-11">Điều 11 — Hệ thống tài khoản</a></li>`;
  html += `<li><a href="${escAttr(regime)}phu-luc-2/">Phụ lục II</a></li>`;
  if (counterparts?.length) {
    html += `<li class="related-sub">TK đối ứng (trích từ trang): `;
    html += counterparts
      .map((c) => {
        const href = accountHref(c, pagePath, pagesByPath);
        return pagesByPath.has(href) ? `<a href="${escAttr(href)}">${esc(c)}</a>` : esc(c);
      })
      .join(", ");
    html += `</li>`;
  }
  html += `</ul></section>`;
  return html;
}

/**
 * Glossary body: terms in Vietnamese sort order with per-letter headings.
 * @param {object} page
 */
export function buildGlossaryBody(page) {
  const sorted = sortGlossaryTerms(page.terms || []);
  if (!sorted.length) return page.contentHtml || "";
  const groups = groupGlossaryTermsByLetter(sorted);
  let html = buildGlossaryPageIntro(page);
  const azInner = buildGlossaryAz(page).replace(/^<nav[^>]*>|<\/nav>$/g, "");
  html += `<div class="glossary-layout"><div id="glossary-main" class="glossary-main">`;
  for (const g of groups) {
    html += `<h2 class="glossary-letter" id="${escAttr(g.anchorId)}">${esc(g.letter)}</h2>\n`;
    for (const t of g.terms) {
      html += `${renderGlossaryTermSection(t)}\n`;
    }
  }
  html += `</div><nav class="glossary-az glossary-az-rail" aria-label="Chữ cái">${azInner}</nav></div>`;
  return html;
}

/**
 * A–Z jump list for glossary pages
 * @param {object} page
 */
export function buildGlossaryAz(page) {
  const sorted = sortGlossaryTerms(page.terms || []);
  const groups = groupGlossaryTermsByLetter(sorted);
  if (!groups.length) return "";
  const links = groups
    .map((g) => `<a href="#${escAttr(g.anchorId)}">${esc(g.letter)}</a>`)
    .join("");
  return `<nav class="glossary-az" aria-label="Chữ cái">${links}</nav>`;
}