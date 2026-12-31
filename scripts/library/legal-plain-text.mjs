/**
 * Clean digital law text → merged paragraphs, chapter splits, L56/ND90 amendments.
 */
import { esc, escAttr, chapterPathSlug } from "./legal-import-common.mjs";

const SKIP_LINE =
  /^CÔNG BÁO|^\d+\s+CÔNG BÁO|^_{3,}|^\.{3,}|^Ký bởi:|^Địa chỉ:|^Điện thoại:|^\s*\d+\s*$|^Mục lục$/i;

const ROMAN = { i: 1, ii: 2, iii: 3, iv: 4, v: 5, vi: 6, vii: 7, viii: 8, ix: 9, x: 10 };
const INT_TO_ROMAN = ["", "I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X"];

export const LUAT_88_CHAPTERS = [
  { roman: "I", title: "NHỮNG QUY ĐỊNH CHUNG", from: 1, to: 15 },
  { roman: "II", title: "NỘI DUNG CÔNG TÁC KẾ TOÁN", from: 16, to: 48 },
  { roman: "III", title: "TỔ CHỨC BỘ MÁY KẾ TOÁN VÀ NGƯỜI LÀM KẾ TOÁN", from: 49, to: 56 },
  { roman: "IV", title: "HOẠT ĐỘNG KINH DOANH DỊCH VỤ KẾ TOÁN", from: 57, to: 69 },
  { roman: "V", title: "QUẢN LÝ NHÀ NƯỚC VỀ KẾ TOÁN", from: 70, to: 71 },
  { roman: "VI", title: "ĐIỀU KHOẢN THI HÀNH", from: 72, to: 74 },
];

export const LUAT_67_CHAPTERS = [
  { roman: "I", title: "NHỮNG QUY ĐỊNH CHUNG", from: 1, to: 13 },
  { roman: "II", title: "KIỂM TOÁN VIÊN VÀ KIỂM TOÁN VIÊN HÀNH NGHỀ", from: 14, to: 19 },
  { roman: "III", title: "DOANH NGHIỆP KIỂM TOÁN", from: 20, to: 36 },
  { roman: "IV", title: "HỢP ĐỒNG KIỂM TOÁN", from: 37, to: 39 },
  { roman: "V", title: "KIỂM TOÁN BÁO CÁO TÀI CHÍNH VÀ BÁO CÁO KIỂM TOÁN", from: 40, to: 52 },
  { roman: "VI", title: "TỔ CHỨC NGHỀ NGHIỆP KIỂM TOÁN", from: 53, to: 58 },
  { roman: "VII", title: "QUẢN LÝ NHÀ NƯỚC VỀ KIỂM TOÁN ĐỘC LẬP", from: 59, to: 61 },
  { roman: "VIII", title: "ĐIỀU KHOẢN THI HÀNH", from: 62, to: 64 },
];

export const OFFICIAL_DIEU_COUNTS = {
  "luat-ke-toan-88": 74,
  "luat-ktdl-67": 64,
  "nd-17": 24,
  "nd-90": 5,
};

function isStructuralLine(line) {
  const t = line.trim();
  if (!t) return true;
  if (/^(CHƯƠNG|Chương\s+[IVX\d])/i.test(t)) return true;
  if (/^Mục\s+\d+/i.test(t)) return true;
  if (/^Điều\s+\d+[a-zA-Z]?\.?/.test(t)) return true;
  if (/^Điều khoản được bãi bỏ/i.test(t)) return true;
  if (/^(LUẬT|NGHỊ ĐỊNH|THÔNG TƯ)\b/i.test(t)) return true;
  if (/^[a-zđ]\)\s/i.test(t)) return true;
  if (/^\d+\.\s/.test(t)) return true;
  if (/^["""]/.test(t)) return true;
  if (/^Căn cứ/i.test(t)) return true;
  return false;
}

/** Strip PDF/Công báo wrappers and join hyphenated / wrapped lines. */
export function normalizePlainLawText(text) {
  let raw = (text || "").replace(/\r/g, "").replace(/\f/g, "\n");
  raw = raw.replace(/[ \t]+\n/g, "\n");
  const out = [];
  let para = "";
  const flush = () => {
    const p = para.replace(/\s+/g, " ").trim();
    if (p) out.push(p);
    para = "";
  };
  for (const lineRaw of raw.split("\n")) {
    let line = lineRaw.trim();
    if (!line || SKIP_LINE.test(line)) continue;
    if (/^Căn cứ/i.test(line) && out.length === 0 && !para) continue;
    if (/^Theo đề nghị|^Chính phủ ban hành|^QUỐC HỘI|^CHÍNH PHỦ|^Nghị định này/i.test(line) && !para) {
      out.push(line);
      continue;
    }
    if (isStructuralLine(line)) {
      flush();
      out.push(line);
      continue;
    }
    if (para.endsWith("-")) {
      para = `${para.slice(0, -1)}${line}`;
    } else if (para) {
      para = `${para} ${line}`;
    } else {
      para = line;
    }
  }
  flush();
  return out.join("\n").replace(/\bLuậ t\b/g, "Luật");
}

function chapterHeading(roman, title) {
  const t = title ? `. ${title}` : "";
  return `Chương ${roman}${t}`;
}

function splitArticles(text) {
  const lines = text.split("\n");
  const articles = new Map();
  let curNum = null;
  let buf = [];
  const flush = () => {
    if (curNum != null && buf.length) {
      articles.set(curNum, buf.join("\n").trim());
    }
    buf = [];
  };
  for (const line of lines) {
    const m = line.match(/^Điều\s+(\d+[a-zA-Z]?)\.\s*(.*)$/);
    if (m) {
      flush();
      curNum = parseInt(m[1], 10);
      buf = [line];
    } else if (curNum != null) {
      if (/^CHƯƠNG|^Chương\s+[IVX]/i.test(line)) continue;
      buf.push(line);
    }
  }
  flush();
  return articles;
}

/** Split law text into chapter bodies using canonical điều ranges. */
export function splitLawByChapterSpec(text, specs) {
  const normalized = normalizePlainLawText(text);
  const articles = splitArticles(normalized);
  const out = [];
  for (const spec of specs) {
    const lines = [chapterHeading(spec.roman, spec.title)];
    for (let n = spec.from; n <= spec.to; n++) {
      const body = articles.get(n);
      if (body) lines.push(body);
    }
    out.push({
      roman: spec.roman,
      num: ROMAN[spec.roman.toLowerCase()] || parseInt(spec.roman, 10),
      title: chapterHeading(spec.roman, spec.title),
      pageTitle: `Chương ${spec.roman} - ${titleCase(spec.title)}`,
      slug: `chuong-${chapterPathSlug(spec.roman)}`,
      text: lines.join("\n"),
    });
  }
  return out;
}

function titleCase(s) {
  return s
    .toLowerCase()
    .replace(/(^|\s)\S/g, (c) => c.toUpperCase())
    .replace(/\bKế Toán\b/g, "Kế toán")
    .replace(/\bKiểm Toán\b/g, "Kiểm toán");
}

/** Split doc.txt with inline CHƯƠNG markers (NĐ 17). */
export function splitChaptersPlainNormalized(text) {
  const normalized = normalizePlainLawText(text);
  const parts = normalized.split(/(?=^(?:CHƯƠNG|Chương)\s+[IVXLCDM\d]+)/im);
  const chunks = parts.filter((p) => /^(?:CHƯƠNG|Chương)/im.test(p.trim()));
  return chunks.map((chunk, i) => {
    const head = chunk.match(/^(?:CHƯƠNG|Chương)\s+([IVXLCDM\d]+)\s*([\s\S]*?)(?=\nĐiều|\n\d+\.|\n*$)/i);
    const roman = head?.[1] || INT_TO_ROMAN[i + 1] || String(i + 1);
    let subtitle = (head?.[2] || "").replace(/\n/g, " ").trim();
    if (!subtitle) subtitle = chunk.split("\n").slice(1, 3).join(" ").trim();
    const title = chapterHeading(roman, subtitle.toUpperCase());
    const body = chunk.replace(/^(?:CHƯƠNG|Chương)\s+[IVXLCDM\d]+\s*/i, "").trim();
    const full = `${title}\n${body}`;
    return {
      roman,
      num: ROMAN[roman.toLowerCase()] || i + 1,
      title,
      pageTitle: `Chương ${roman} - ${titleCase(subtitle || "")}`,
      slug: `chuong-${chapterPathSlug(roman)}`,
      text: full,
    };
  });
}

export function plainLawTextToHtml(text, opts = {}) {
  const normalized = opts.skipNormalize ? text : normalizePlainLawText(text);
  const lines = normalized.split("\n");
  let html = "";
  let paraBuf = [];
  const flushPara = () => {
    if (!paraBuf.length) return;
    html += `<p>${esc(paraBuf.join(" ").replace(/\s+/g, " "))}</p>`;
    paraBuf = [];
  };
  for (const raw of lines) {
    const line = raw.trim();
    if (!line) continue;
    const ch =
      line.match(/^Chương\s+([IVXLCDM]+)\.\s*(.+)$/i) ||
      line.match(/^CHƯƠNG\s+([IVXLCDM]+)\s*(.*)$/i);
    if (ch) {
      flushPara();
      const roman = ch[1].toUpperCase();
      const rest = ch[2]?.trim();
      const label = rest ? `Chương ${roman}. ${rest}` : `Chương ${roman}`;
      html += `<h2 id="chuong-${chapterPathSlug(roman)}">${esc(label)}</h2>`;
      continue;
    }
    if (/^Mục\s+\d+/i.test(line)) {
      flushPara();
      html += `<h3>${esc(line)}</h3>`;
      continue;
    }
    const dm = line.match(/^Điều\s+(\d+[a-zA-Z]?)\.?\s*(.*)$/);
    if (dm) {
      flushPara();
      const id = `dieu-${dm[1].toLowerCase()}`;
      html += `<h2 id="${id}">${esc(line)}</h2>`;
      continue;
    }
    if (isStructuralLine(line)) {
      flushPara();
      html += `<p>${esc(line)}</p>`;
    } else {
      paraBuf.push(line);
    }
  }
  flushPara();
  return html;
}

function extractQuotedBlocks(section) {
  const blocks = [];
  const re = /[\u201c\u201d""]([^\u201c\u201d""]+)[\u201c\u201d""]/g;
  let m;
  while ((m = re.exec(section))) {
    blocks.push(m[1].replace(/\s+/g, " ").trim());
  }
  return blocks;
}

/** Build replacement index from Luật 56 amendment articles for a target law. */
export function parseLuat56Amendments(l56Section) {
  const norm = normalizePlainLawText(l56Section);
  const index = {
    fullArticles: new Map(),
    clauses: [],
    repeals: [],
  };
  const items = norm.split(/(?=^\d+\.\s+(?:Sửa đổi|Bãi bỏ)|^Bãi bỏ)/m);
  for (const item of items) {
    const fullArt = item.match(/Sửa đổi, bổ sung Điều\s+(\d+)\s+như sau:/i);
    if (fullArt) {
      const n = parseInt(fullArt[1], 10);
      const q = extractQuotedBlocks(item);
      const block = q.find((b) => /^Điều\s+\d+/i.test(b)) || q[0];
      if (block) index.fullArticles.set(n, block);
      continue;
    }
    const clause = item.match(/Sửa đổi, bổ sung khoản\s+(\d+)\s+Điều\s+(\d+)\s+như sau:/i);
    if (clause) {
      const q = extractQuotedBlocks(item);
      if (q[0]) {
        index.clauses.push({
          article: parseInt(clause[2], 10),
          clause: parseInt(clause[1], 10),
          text: q[0],
        });
      }
      continue;
    }
    const pointClause = item.match(/Sửa đổi, bổ sung điểm\s+([a-zđ])\s+khoản\s+(\d+)\s+Điều\s+(\d+)/i);
    if (pointClause) {
      const q = extractQuotedBlocks(item);
      if (q[0]) {
        index.clauses.push({
          article: parseInt(pointClause[3], 10),
          clause: parseInt(pointClause[2], 10),
          point: pointClause[1].toLowerCase(),
          text: q[0],
        });
      }
    }
    const repeal = item.match(/Bãi bỏ\s+(?:điểm\s+[a-zđ]\s+)?khoản\s+(\d+)\s+Điều\s+(\d+)/i);
    if (repeal) {
      index.repeals.push({ article: parseInt(repeal[2], 10), clause: parseInt(repeal[1], 10) });
    }
    const repealArt = item.match(/Bãi bỏ\s+Điều\s+(\d+)/i);
    if (repealArt && !repeal) {
      index.repeals.push({ article: parseInt(repealArt[1], 10), whole: true });
    }
  }
  return index;
}

const AMEND_MARK_START = '<span class="legal-amended" data-amending="';
const AMEND_MARK_END = "</span>";

export function applyAmendmentIndex(html, index, amendingId) {
  let out = html;
  for (const [num, articleText] of index.fullArticles) {
    const id = `dieu-${num}`;
    const inner = plainLawTextToHtml(articleText, { skipNormalize: true }).replace(/^<h2[^>]*>[\s\S]*?<\/h2>/i, "");
    const wrapped = `${AMEND_MARK_START}${escAttr(amendingId)}">${inner}${AMEND_MARK_END}`;
    const re = new RegExp(`<h2 id="${id}"[^>]*>[^<]*<\\/h2>[\\s\\S]*?(?=<h2 id=|$)`, "i");
    if (re.test(out)) {
      const heading = out.match(new RegExp(`<h2 id="${id}"[^>]*>[^<]*<\\/h2>`, "i"))?.[0] || "";
      out = out.replace(re, `${heading}${wrapped}`);
    }
  }
  for (const cl of index.clauses) {
    const id = `dieu-${cl.article}`;
    const clausePat = new RegExp(
      `(<h2 id="${id}"[^>]*>[\\s\\S]*?<p>)${cl.clause}\\.\\s*[\\s\\S]*?(</p>)`,
      "i"
    );
    const wrapped = `${AMEND_MARK_START}${escAttr(amendingId)}">${esc(cl.text)}${AMEND_MARK_END}`;
    if (clausePat.test(out)) {
      out = out.replace(clausePat, `$1${wrapped}$2`);
    } else {
      const ins = new RegExp(`(<h2 id="${id}"[^>]*>[^<]+</h2>)`, "i");
      out = out.replace(ins, `$1<p>${wrapped}</p>`);
    }
  }
  return out;
}

export function countArticlesInHtml(html) {
  return [...html.matchAll(/<h2 id="dieu-(\d+)/gi)].map((m) => parseInt(m[1], 10));
}

export const OCR_GARBAGE_PATTERNS = [
  /CHƯƠNG\s+VỊ/i,
  /chấm\s*đứt/i,
  /được\s*:\s*cập/i,
  /khoá\s*XHI/i,
  /Nguyễn Sinh Hù[^n]/i,
  /quy định chỉ tiết/i,
  /OCR từ bản Công báo/i,
];

export function findOcrGarbage(html) {
  const hits = [];
  for (const re of OCR_GARBAGE_PATTERNS) {
    if (re.test(html)) hits.push(re.source);
  }
  return hits;
}