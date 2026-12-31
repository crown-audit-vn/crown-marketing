const TK_BASE = "/ke-toan/che-do-ke-toan/tt99-2025/tai-khoan/";

const LOAI_LABELS = {
  1: "Loại 1 — Tài sản",
  2: "Loại 2 — Nợ phải trả",
  3: "Loại 3 — Vốn chủ sở hữu",
  4: "Loại 4 — Doanh thu",
  5: "Loại 5 — Chi phí SXKD",
  6: "Loại 6 — Thu nhập khác",
  7: "Loại 7 — Chi phí khác",
  8: "Loại 8 — Xác định KQKD",
};

/** @typedef {{ code: string, name: string, loai: number, loaiLabel: string, href: string, stt: string }} CoaRow */

/**
 * Parse Phụ lục II account table from verbatim HTML.
 * @param {string} html
 * @returns {CoaRow[]}
 */
export function parseChartOfAccounts(html) {
  /** @type {CoaRow[]} */
  const rows = [];
  let loai = 0;
  const trRe = /<tr>([\s\S]*?)<\/tr>/gi;
  let m;
  while ((m = trRe.exec(html || ""))) {
    const row = m[1];
    if (/LOẠI TÀI KHOẢN TÀI SẢN/i.test(row)) loai = 1;
    else if (/LOẠI TÀI KHOẢN NỢ PHẢI TRẢ/i.test(row)) loai = 2;
    else if (/LOẠI TÀI KHOẢN VỐN CHỦ SỞ HỮU/i.test(row)) loai = 3;
    else if (/LOẠI TÀI KHOẢN DOANH THU/i.test(row)) loai = 4;
    else if (/LOẠI TÀI KHOẢN CHI PHÍ SẢN XUẤT/i.test(row)) loai = 5;
    else if (/LOẠI TÀI KHOẢN THU NHẬP KHÁC/i.test(row)) loai = 6;
    else if (/LOẠI TÀI KHOẢN CHI PHÍ KHÁC/i.test(row)) loai = 7;
    else if (/TÀI KHOẢN XÁC ĐỊNH KẾT QUẢ KINH DOANH/i.test(row)) loai = 8;
    const codeM = row.match(/<td><strong>(\d{2})<\/strong><\/td><td><strong>(\d{3})<\/strong>/);
    if (!codeM || !loai) continue;
    const nameM = row.match(/<td><strong>[^<]*<\/strong><\/td><\/tr>$/) || row.match(/<td><strong>([^<]+)<\/strong><\/td>\s*<\/tr>$/);
    let name = "";
    const cells = [...row.matchAll(/<td>([\s\S]*?)<\/td>/g)].map((c) =>
      c[1].replace(/<[^>]+>/g, "").trim()
    );
    if (cells.length >= 4) name = cells[3].replace(/\s+/g, " ");
    rows.push({
      code: codeM[2],
      name,
      loai,
      loaiLabel: LOAI_LABELS[loai] || `Loại ${loai}`,
      href: `${TK_BASE}${codeM[2]}/`,
      stt: codeM[1],
    });
  }
  return rows;
}

/**
 * @param {Map<string, object>} pagesByPath
 * @param {string} phuLuc2Html
 */
export function buildAccountIndexes(pagesByPath, phuLuc2Html) {
  const level1 = parseChartOfAccounts(phuLuc2Html);
  const byCode = new Map(level1.map((a) => [a.code, a]));

  /** @type {Map<string, { form: string, formPath: string, line: string, label: string, href: string }[]>} */
  const bctcByAccount = new Map();

  for (const page of pagesByPath.values()) {
    if (!page.lineItems?.length) continue;
    const formSlug = page.path.match(/\/bctc\/([^/]+)\//)?.[1] || "";
    const form = formSlug.toUpperCase().replace(/-DN.*/, (x) => x.replace(/-/g, "-").replace("DN", "DN")) || formSlug;
    const formLabel = formSlug
      .split("-")
      .map((p, i) => (i === 0 ? p.toUpperCase() : p))
      .join("-")
      .replace(/-dn/i, "-DN")
      .replace(/-dnklt/i, "-DNKLT")
      .replace(/-gia-tiep/i, "");
    const displayForm = formLabel.startsWith("B") ? formLabel : formSlug.toUpperCase();

    for (const li of page.lineItems) {
      for (const acc of li.accounts || []) {
        const code = String(acc.account);
        const bucket = bctcByAccount.get(code) || [];
        bucket.push({
          form: displayForm.replace(/-Gian-tiep/i, "").replace(/-gian-tiep/i, ""),
          formPath: page.path,
          line: li.code,
          label: li.label,
          href: `${page.path}#ms-${li.code}`,
        });
        bctcByAccount.set(code, bucket);
      }
    }
  }

  return { level1, byCode, bctcByAccount, loaiLabels: LOAI_LABELS };
}

/** Map level-1 TK to Nguyên tắc kế toán (Phụ lục II §B) page. */
export function nguyenTacForAccount(code) {
  const n = Number(code);
  if (n >= 111 && n <= 128) return "/ke-toan/che-do-ke-toan/tt99-2025/phu-luc-2/nguyen-tac-1/";
  if ([131, 133, 136, 138, 141].includes(n)) return "/ke-toan/che-do-ke-toan/tt99-2025/phu-luc-2/nguyen-tac-2/";
  if (n >= 151 && n <= 158) return "/ke-toan/che-do-ke-toan/tt99-2025/phu-luc-2/nguyen-tac-3/";
  if (n >= 221 && n <= 229) return "/ke-toan/che-do-ke-toan/tt99-2025/phu-luc-2/nguyen-tac-5/";
  if (n >= 211 && n <= 244) return "/ke-toan/che-do-ke-toan/tt99-2025/phu-luc-2/nguyen-tac-4/";
  if (n >= 331 && n <= 357) return "/ke-toan/che-do-ke-toan/tt99-2025/phu-luc-2/nguyen-tac-6/";
  if (n >= 411 && n <= 421) return "/ke-toan/che-do-ke-toan/tt99-2025/phu-luc-2/nguyen-tac-7/";
  if (n >= 511 && n <= 521) return "/ke-toan/che-do-ke-toan/tt99-2025/phu-luc-2/nguyen-tac-8/";
  if (n >= 621 && n <= 821) return "/ke-toan/che-do-ke-toan/tt99-2025/phu-luc-2/nguyen-tac-9/";
  if (n === 711) return "/ke-toan/che-do-ke-toan/tt99-2025/phu-luc-2/nguyen-tac-8/";
  if (n === 811) return "/ke-toan/che-do-ke-toan/tt99-2025/phu-luc-2/nguyen-tac-9/";
  return null;
}

/**
 * Extract counterpart TK codes mentioned on an account page (excluding self).
 * @param {string} html
 * @param {string} selfCode
 */
export function extractCounterpartAccounts(html, selfCode) {
  const found = new Set();
  for (const m of (html || "").matchAll(/\bTK\s+(\d{3})\b/g)) {
    if (m[1] !== selfCode) found.add(m[1]);
  }
  for (const m of (html || "").matchAll(/Tài khoản\s+(\d{3})\b/gi)) {
    if (m[1] !== selfCode) found.add(m[1]);
  }
  return [...found].sort().slice(0, 12);
}

/** @param {string} code @param {string} [pagePath] @param {Map<string, unknown>} [pagesByPath] */
export function accountHref(code, pagePath = "", pagesByPath = null) {
  const regime = pagePath.match(/^(\/ke-toan\/che-do-ke-toan\/[^/]+\/)/)?.[1];
  const candidates = regime ? [`${regime}tai-khoan/${code}/`, `${TK_BASE}${code}/`] : [`${TK_BASE}${code}/`];
  if (pagesByPath) {
    for (const h of candidates) {
      if (pagesByPath.has(h)) return h;
    }
    return `${candidates[0]}`;
  }
  return candidates[0];
}