import { esc, escAttr } from "./escape.mjs";
import { accountHref, nguyenTacForAccount } from "./accounts-data.mjs";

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
export function buildAccountQuickBar(code, coaRow, bctcRefs, pagesByPath) {
  const chips =
    (bctcRefs || [])
      .slice(0, 8)
      .map(
        (r) =>
          `<a class="bctc-chip" href="${escAttr(r.href)}">${esc(r.form)} · ${esc(r.line)}</a>`
      )
      .join("") || '<span class="muted">—</span>';
  const tt200 = pagesByPath.has("/ke-toan/che-do-ke-toan/tt99-2025/so-sanh-tt200/")
    ? `<a href="/ke-toan/che-do-ke-toan/tt99-2025/so-sanh-tt200/chuyen-doi-ma-so/">So sánh TT200</a>`
    : "";
  return `<div class="account-quick" aria-label="Thông tin nhanh và lên BCTC">
  <div><span class="label">Loại TK</span> ${esc(coaRow?.loaiLabel || "—")}</div>
  <div class="bctc-chips-wrap"><span class="label">Lên BCTC</span> ${chips}</div>
  <div class="account-quick-links">${tt200}</div>
</div>`;
}

export function buildRelatedRail(code, coaRow, counterparts, pagesByPath) {
  const nt = nguyenTacForAccount(code);
  let html = `<section class="related-block" aria-labelledby="related-heading">
<h2 id="related-heading">Liên quan</h2><ul>`;
  if (nt && pagesByPath.has(nt)) {
    html += `<li><a href="${escAttr(nt)}">Nguyên tắc kế toán (nhóm)</a></li>`;
  }
  html += `<li><a href="/ke-toan/che-do-ke-toan/tt99-2025/chuong-3/#dieu-11">Điều 11 — Hệ thống tài khoản</a></li>`;
  html += `<li><a href="/ke-toan/che-do-ke-toan/tt99-2025/phu-luc-2/">Phụ lục II</a></li>`;
  if (counterparts?.length) {
    html += `<li class="related-sub">TK đối ứng (trích từ trang): `;
    html += counterparts
      .map((c) => `<a href="${escAttr(accountHref(c))}">${esc(c)}</a>`)
      .join(", ");
    html += `</li>`;
  }
  html += `</ul></section>`;
  return html;
}

/**
 * A–Z jump list for glossary pages
 * @param {object} page
 */
export function buildGlossaryAz(page) {
  const terms = page.terms || [];
  const letters = [...new Set(terms.map((t) => (t.term || "").charAt(0).toUpperCase()).filter((x) => /[A-ZÀ-Ỹ]/.test(x)))].sort();
  if (!letters.length) return "";
  const links = letters.map((l) => `<a href="#az-${l}">${l}</a>`).join("");
  return `<nav class="glossary-az" aria-label="Chữ cái">${links}</nav>`;
}