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

export const ND_17_CHAPTERS = [
  { roman: "I", title: "QUY ĐỊNH CHUNG" },
  { roman: "II", title: "QUY ĐỊNH CỤ THỂ" },
  { roman: "III", title: "TỔ CHỨC THỰC HIỆN" },
];

const PROPER_PHRASES = [
  [/việt nam/gi, "Việt Nam"],
  [/nhà nước/gi, "Nhà nước"],
  [/quốc hội/gi, "Quốc hội"],
  [/chính phủ/gi, "Chính phủ"],
  [/luật đầu tư/gi, "Luật Đầu tư"],
  [/luật doanh nghiệp/gi, "Luật Doanh nghiệp"],
  [/(\d{2,3}\/\d{4})\/(qh)(\d+)/gi, (_, pre, _q, n) => `${pre}/QH${n}`],
  [/nhóm\s+([ivxlcdm]+)/gi, (_, r) => `Nhóm ${r.toUpperCase()}`],
];

/** Vietnamese sentence case (GDLK-style topic labels) with official proper nouns. */
export function vietnameseSentenceCase(s) {
  let t = String(s || "")
    .replace(/\s+/g, " ")
    .replace(/\[\d+\]/g, "")
    .trim();
  if (!t) return "";
  const lower = t.toLowerCase();
  t = lower.charAt(0).toUpperCase() + lower.slice(1);
  for (const [re, rep] of PROPER_PHRASES) {
    t = typeof rep === "function" ? t.replace(re, rep) : t.replace(re, rep);
  }
  return t;
}

export function chapterDisplayLabel(roman, titleRaw) {
  const r = String(roman).toUpperCase();
  const topic = vietnameseSentenceCase(titleRaw);
  return topic ? `Chương ${r}. ${topic}` : `Chương ${r}`;
}

export function normalizeRegimeChapterTitle(raw) {
  const t = String(raw || "")
    .replace(/<[^>]+>/g, "")
    .trim();
  const m = t.match(/^Chương\s+([IVXLCDM\d]+)\s*[-–—.:]\s*(.+)$/i);
  if (m) return chapterDisplayLabel(m[1], m[2]);
  const bare = t.match(/^Chương\s+([IVXLCDM\d]+)\s*$/i);
  if (bare) return `Chương ${bare[1].toUpperCase()}`;
  return t;
}

/** Mammoth TT133/200/202: `chuong_N` + `chuong_N_name` anchor pair. */
export function regimeChapterTitleFromHtml(html, path) {
  const n = path.match(/chuong-(\d+)/)?.[1];
  if (n) {
    const nameBlock = html.match(
      new RegExp(`id="chuong_${n}_name"[^>]*>([\\s\\S]*?)(?=<p>|<a id=|id="dieu_|id="muc_)`, "i")
    )?.[1];
    const subtitle = nameBlock?.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
    const headBlock = html.match(
      new RegExp(`id="chuong_${n}"(?!_name)[^>]*>([\\s\\S]*?)(?=id="chuong_${n}_name"|id="dieu_|id="muc_|<p>)`, "i")
    )?.[1];
    const roman =
      headBlock?.match(/Chương\s+([IVXLCDM]+)/i)?.[1] ||
      html.match(/Chương\s+([IVXLCDM]+)/i)?.[1];
    if (subtitle && roman) return chapterDisplayLabel(roman, subtitle);
  }
  const inline =
    html.match(/<(?:strong|h1)>\s*(Chương\s+[IVXLCDM\d]+[^<]*)<\/(?:strong|h1)>/i)?.[1] ||
    html.match(/Chương\s+[IVXLCDM\d]+\s*<\/h1>/i)?.[0]?.replace(/<[^>]+>/g, "").trim();
  return normalizeRegimeChapterTitle(inline || "");
}

function titleKey(s) {
  return String(s || "")
    .replace(/\s+/g, " ")
    .trim()
    .toUpperCase();
}

function collectChapterLeakTitles(specs) {
  return new Set((specs || []).map((c) => titleKey(c.title)));
}

function isStructuralLine(line) {
  const t = line.trim();
  if (!t) return true;
  if (/^(CHƯƠNG|Chương\s+[IVX\d])/i.test(t)) return true;
  if (/^Mục\s+\d+/i.test(t)) return true;
  if (/^Điều\s+\d+[a-zA-Z]?\.(\s|$)/.test(t)) return true;
  if (/^Điều khoản được bãi bỏ/i.test(t)) return true;
  if (/^PHỤ LỤC\b/i.test(t)) return true;
  if (/^Phụ lục\s+[IVXLCDM\d]/i.test(t)) return true;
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

function stripTrailingChapterLeaks(text, leakTitles) {
  if (!text || !leakTitles?.size) return text;
  const lines = text.split("\n");
  while (lines.length) {
    const last = lines[lines.length - 1].trim();
    if (!last) {
      lines.pop();
      continue;
    }
    if (leakTitles.has(titleKey(last))) {
      lines.pop();
      continue;
    }
    break;
  }
  return lines.join("\n").trim();
}

function splitArticles(text, options = {}) {
  const leakTitles = collectChapterLeakTitles(options.knownChapterSpecs);
  const lines = text.split("\n");
  const articles = new Map();
  let curNum = null;
  let buf = [];
  const flush = () => {
    if (curNum != null && buf.length) {
      const joined = stripTrailingChapterLeaks(buf.join("\n").trim(), leakTitles);
      articles.set(curNum, joined);
    }
    buf = [];
  };
  for (const line of lines) {
    const m = line.match(/^Điều\s+(\d+[a-zA-Z]?)\.\s*(.*)$/);
    if (m && isStructuralDieuLine(line)) {
      flush();
      curNum = parseInt(m[1], 10);
      buf = [line];
    } else if (curNum != null) {
      if (/^CHƯƠNG|^Chương\s+[IVX]/i.test(line)) continue;
      if (leakTitles.has(titleKey(line))) {
        flush();
        curNum = null;
        continue;
      }
      buf.push(line);
    }
  }
  flush();
  return articles;
}

/** Split law text into chapter bodies using canonical điều ranges. */
export function splitLawByChapterSpec(text, specs) {
  const normalized = normalizePlainLawText(text);
  const leakTitles = collectChapterLeakTitles(specs);
  const articles = splitArticles(normalized, { knownChapterSpecs: specs });
  const out = [];
  for (const spec of specs) {
    const label = chapterDisplayLabel(spec.roman, spec.title);
    const lines = [label];
    for (let n = spec.from; n <= spec.to; n++) {
      const body = articles.get(n);
      if (body) lines.push(stripTrailingChapterLeaks(body, leakTitles));
    }
    out.push({
      roman: spec.roman,
      num: ROMAN[spec.roman.toLowerCase()] || parseInt(spec.roman, 10),
      title: label,
      pageTitle: label,
      slug: `chuong-${chapterPathSlug(spec.roman)}`,
      text: lines.join("\n"),
    });
  }
  return out;
}

export function extractPlainChapterSubtitle(chunk) {
  const lines = chunk
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean);
  if (!lines.length) return "";
  let i = 0;
  if (/^(CHƯƠNG|Chương)\s+/i.test(lines[0])) i = 1;
  const sub = [];
  for (; i < lines.length; i++) {
    const l = lines[i];
    if (/^Mục\s+\d+/i.test(l)) break;
    if (/^Điều\s+\d+/i.test(l)) break;
    if (/^(CHƯƠNG|Chương)\s+/i.test(l)) break;
    sub.push(l);
  }
  return sub.join(" ").trim();
}

/** Repair antiword/HTML chapter breaks (leading spaces, Chương\\nIII). */
export function fixBrokenChapterHeaders(text) {
  return String(text || "")
    .replace(/Chương\s*\r?\n\s*([IVXLCDM]+)/gi, "Chương $1")
    .replace(/^[ \t]+((?:CHƯƠNG|Chương)\s+[IVXLCDM]+)\s*$/gim, "$1.")
    .replace(
      /^(CHƯƠNG|Chương)\s+([IVXLCDM]+)\s*$/gim,
      (_, lead, roman) => `${lead} ${roman}.`
    );
}

function stripLeadingChapterHeader(chunk, subtitle) {
  let rest = chunk.replace(/^(?:CHƯƠNG|Chương)\s+[IVXLCDM]+\b\s*/im, "").trim();
  if (subtitle) {
    const subRe = new RegExp(
      `^${subtitle.replace(/[.*+?^${}()|[\]\\]/g, "\\$&").replace(/\s+/g, "\\s+")}\\s*`,
      "im"
    );
    rest = rest.replace(subRe, "").trim();
  }
  return rest;
}

/** Split doc.txt with inline CHƯƠNG markers (NĐ 17). */
export function splitChaptersPlainNormalized(text, chapterHints = ND_17_CHAPTERS, opts = {}) {
  const raw = opts.skipOcrFix ? fixBrokenChapterHeaders(text) : text;
  const normalized = opts.skipOcrFix
    ? normalizePlainLawText(raw)
    : normalizePlainLawText(fixTaxOcrPlain(raw));
  const leakTitles = collectChapterLeakTitles(chapterHints);
  const chapterHdr = /^(?:CHƯƠNG|Chương)\s+(?:[IVXLCDM]+|\d+)\.?\s*$/im;
  const parts = normalized.split(/(?=^(?:CHƯƠNG|Chương)\s+(?:[IVXLCDM]+|\d+)\.?\s*$)/im);
  const chunks = parts.filter((p) => {
    const first = (p.trim().split("\n")[0] || "").trim();
    if (!chapterHdr.test(first)) return false;
    if (/^(?:CHƯƠNG|Chương)\s+[IVXLCDM]+\s+\S/.test(first)) return false;
    return true;
  });
  return chunks.map((chunk, i) => {
    const arabic = chunk.match(/^(?:CHƯƠNG|Chương)\s+(\d+)\.?\b/im)?.[1];
    const roman =
      chunk.match(/^(?:CHƯƠNG|Chương)\s+([IVXLCDM]+)\b/im)?.[1] ||
      (arabic ? INT_TO_ROMAN[parseInt(arabic, 10)] || arabic : null) ||
      chapterHints[i]?.roman ||
      INT_TO_ROMAN[i + 1] ||
      String(i + 1);
    const hintTitle = chapterHints.find((c) => c.roman === roman)?.title;
    const subtitleRaw = extractPlainChapterSubtitle(chunk) || hintTitle || "";
    const label = chapterDisplayLabel(roman, subtitleRaw);
    let body = stripLeadingChapterHeader(chunk, subtitleRaw);
    body = stripTrailingChapterLeaks(body, leakTitles);
    const full = `${label}\n${body}`;
    return {
      roman,
      num: ROMAN[roman.toLowerCase()] || i + 1,
      title: label,
      pageTitle: label,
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
  let structuralDieuEmitted = 0;
  const flushPara = () => {
    if (!paraBuf.length) return;
    html += `<p>${esc(paraBuf.join(" ").replace(/\s+/g, " "))}</p>`;
    paraBuf = [];
  };
  for (let li = 0; li < lines.length; li++) {
    const raw = lines[li];
    const line = raw.trim();
    if (!line) continue;
    const mucOnly = line.match(/^Mục\s+(\d+)\s*$/i);
    if (mucOnly) {
      const next = lines[li + 1]?.trim() || "";
      if (next && !/^Điều\s+|^Mục\s+|^Chương\s+|^CHƯƠNG\s+/i.test(next)) {
        flushPara();
        const n = mucOnly[1];
        const label = `Mục ${n}. ${vietnameseSentenceCase(next)}`;
        html += `<h3 id="muc-${n}">${esc(label)}</h3>`;
        li += 1;
        continue;
      }
    }
    const ch =
      line.match(/^Chương\s+([IVXLCDM]+)\.\s*(.+)$/i) ||
      line.match(/^CHƯƠNG\s+([IVXLCDM]+)\s*(.*)$/i);
    if (ch) {
      flushPara();
      const roman = ch[1].toUpperCase();
      const rest = ch[2]?.trim();
      const label = chapterDisplayLabel(roman, rest || "");
      html += `<h2 id="chuong-${chapterPathSlug(roman)}">${esc(label)}</h2>`;
      continue;
    }
    if (/^Mục\s+\d+/i.test(line)) {
      flushPara();
      html += `<h3>${esc(line)}</h3>`;
      continue;
    }
    if (isStructuralDieuLine(line)) {
      const slugMatch = line.match(/^Điều\s+(\d+[a-zA-Z]?)\./);
      const slugRaw = slugMatch?.[1] || "";
      const n = parseInt(slugRaw, 10);
      if (/[a-zA-Z]$/.test(slugRaw)) {
        paraBuf.push(line);
        continue;
      }
      if (opts.maxDieuNumber != null && n > opts.maxDieuNumber) {
        paraBuf.push(line);
        continue;
      }
      if (opts.maxStructuralDieu && (structuralDieuEmitted >= opts.maxStructuralDieu || n > opts.maxStructuralDieu)) {
        paraBuf.push(line);
        continue;
      }
      flushPara();
      structuralDieuEmitted += 1;
      const id = `dieu-${slugRaw.toLowerCase()}`;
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
  const ids = new Set();
  for (const m of html.matchAll(/<h2 id="dieu-(\d+[a-z]?)/gi)) {
    const slug = m[1];
    if (/[a-z]$/.test(slug)) continue;
    ids.add(parseInt(slug, 10));
  }
  if (ids.size) return [...ids];
  for (const m of html.matchAll(/<strong>\s*Điều\s+(\d+)\s*\./gi)) ids.add(parseInt(m[1], 10));
  if (ids.size) return [...ids];
  for (const m of html.matchAll(/Điều\s+(\d+)\s*\./g)) ids.add(parseInt(m[1], 10));
  return [...ids];
}

/** Legacy patterns (prefer scanTaxBodyOcrTokens). */
export const TAX_OCR_FAIL_PATTERNS = [];

/** ASCII `\b` misses Vietnamese letters; wrap patterns for `u` flag. */
const VN_LB = String.raw`(?<![\p{L}\p{M}])`;
const VN_RB = String.raw`(?![\p{L}\p{M}])`;

function vnRe(source, flags = "gi") {
  const f = flags.includes("u") ? flags : `${flags}u`;
  return new RegExp(`${VN_LB}${source}${VN_RB}`, f);
}

function vnFromAscii(re) {
  const source = re.source.replace(/\\b/g, "");
  return vnRe(source, re.flags);
}

const TAX_OCR_SCAN_RULES = [
  { re: vnFromAscii(/\bthué\b/gi), label: "thué" },
  { re: vnFromAscii(/\bkháu\s*trừ\b/gi), label: "kháu trừ" },
  { re: vnFromAscii(/\bcung\s*cáp\b/gi), label: "cung cáp" },
  { re: vnFromAscii(/\bvẻ\s+chứng\b/gi), label: "vẻ chứng" },
  { re: vnFromAscii(/\bđói\s+với\b/gi), label: "đói với" },
  { re: vnFromAscii(/\bthị\s+hành\b/gi), label: "thị hành" },
  { re: vnFromAscii(/\bviphạm\b/gi), label: "viphạm" },
  { re: vnFromAscii(/\bPhạm\s+vỉ\b/gi), label: "Phạm vỉ" },
  { re: vnFromAscii(/\btô\s+chức\b/gi), label: "tô chức" },
  { re: vnFromAscii(/\bquyêt\s+định\b/gi), label: "quyêt định" },
  { re: vnFromAscii(/\bủ\s+ủy\s+quyền\b/gi), label: "ủ ủy quyền" },
  { re: vnFromAscii(/\bbiểu\s+mẫu\s+chứng\s+từ\s+kế\s+toán\b/gi), label: "TT99 phụ lục title" },
  { re: vnFromAscii(/\bchỉ\s+tiết\b/gi), label: "chỉ tiết" },
];

function scanMisreadCap(text) {
  const hits = [];
  for (const m of String(text || "").matchAll(vnFromAscii(/\bcáp\b/gi))) {
    const i = m.index ?? 0;
  const before = text.slice(Math.max(0, i - 48), i).toLowerCase();
    const after = text.slice(i, i + 24).toLowerCase();
    if (/dây|cuốn|tao,|bện|băn/.test(before)) continue;
    if (/cáp\s+(quang|điện|mạng|đồng|biển)/.test(after)) continue;
    if (/^\t.*\tcáp\b/.test(text.slice(text.lastIndexOf("\n", i) + 1, i + 8))) continue;
    hits.push("cáp");
    break;
  }
  return hits;
}

function scanDienTu(text) {
  for (const m of String(text || "").matchAll(vnFromAscii(/\bđiện\s+từ\b/gi))) {
    const after = text.slice(m.index + m[0].length, m.index + m[0].length + 12).toLowerCase();
    if (/^\s*trường\b/.test(after)) continue;
    return ["điện từ"];
  }
  return [];
}

function scanVe(text) {
  if (vnFromAscii(/\bvẻ\b/gi).test(text)) return ["vẻ"];
  return [];
}

/** Context-aware OCR token scan on visible body text (cho thuê / nhà thuê allowed). */
export function isThuêLeaseContext(text, index) {
  const start = Math.max(0, index - 32);
  const ctx = text.slice(start, index + 48);
  if (/cho\s+thuê/i.test(ctx)) return true;
  if (/thuê\s+(nhà|đất|mặt|xe|tài|quyền|mặt bằng|tài sản)/i.test(ctx)) return true;
  if (/nhà\s+thuê|hợp\s+đồng\s+thuê|bán\s+thuê/i.test(ctx)) return true;
  if (/bên\s+thuê|đi\s+thuê|người\s+thuê|hình\s+thức\s+thuê|cho\s+người\s+khác\s+thuê/i.test(ctx)) return true;
  if (/tuyển dụng,\s*thuê|,\s*thuê,|bổ nhiệm hoặc thuê|kiêm nhiệm hoặc thuê|bổ nhiệm,\s*thuê/i.test(ctx)) return true;
  return false;
}

export function scanTaxBodyOcrTokens(plainText) {
  const hits = [];
  const text = String(plainText || "");
  for (const { re, label } of TAX_OCR_SCAN_RULES) {
    re.lastIndex = 0;
    if (re.test(text)) hits.push(label);
  }
  if (/thué/i.test(text)) hits.push("thué");
  hits.push(...scanDienTu(text));
  hits.push(...scanVe(text));
  hits.push(...scanMisreadCap(text));
  for (const m of text.matchAll(vnFromAscii(/\bthuê\b/gi))) {
    if (isThuêLeaseContext(text, m.index ?? 0)) continue;
    hits.push("thuê");
    break;
  }
  return [...new Set(hits)];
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

const OCR_CHAPTER_ROMAN_FIX = new Map([
  ["HI", "III"],
  ["HII", "III"],
  ["II1", "III"],
  ["1II", "III"],
  ["1V", "IV"],
  ["V1", "VI"],
]);

/** Sentence-case phụ lục heading. */
export function phuLucDisplayLabel(romanOrN, titleRaw) {
  const r = String(romanOrN).toUpperCase();
  const cleaned = String(titleRaw || "")
    .replace(/\(ban hành kèm theo[^)]*\)/gi, "")
    .replace(/\bSTT\b[\s\S]*/i, "")
    .trim();
  const topic = vietnameseSentenceCase(cleaned.slice(0, 160));
  return topic ? `Phụ lục ${r}. ${topic}` : `Phụ lục ${r}`;
}

/** VBHN / hợp nhất footnote lines at chapter tail. */
export function stripAndCollectFootnotes(text) {
  const footnotes = new Map();
  let body = String(text || "");
  body = body.replace(/^\s*\[(\d+)\]\s*(.+)$/gm, (_, n, note) => {
    footnotes.set(n, note.replace(/\s+/g, " ").trim());
    return "";
  });
  return { text: body.trim(), footnotes };
}

export function injectLegalFootnotes(html, footnotes) {
  if (!footnotes?.size) return html;
  let out = html;
  for (const n of footnotes.keys()) {
    out = out.replace(
      new RegExp(`\\[${n}\\]`, "g"),
      `<sup><a href="#fn-${n}" class="legal-fn">${n}</a></sup>`
    );
  }
  const items = [...footnotes.entries()]
    .sort((a, b) => parseInt(a[0], 10) - parseInt(b[0], 10))
    .map(([n, note]) => `<li id="fn-${n}" value="${n}"><span class="legal-fn-label">${n}.</span> ${esc(note)}</li>`)
    .join("");
  out += `<section class="legal-footnotes"><h3 class="sr-only">Chú thích hợp nhất</h3><ol class="legal-footnotes-list">${items}</ol></section>`;
  return out;
}

function fixMisreadCapPlain(t) {
  return t.replace(vnFromAscii(/\bcáp\b/gi), (m, offset) => {
    const before = t.slice(Math.max(0, offset - 48), offset).toLowerCase();
    const after = t.slice(offset, offset + 28).toLowerCase();
    if (/dây|cuốn|tao,|bện|băn/.test(before)) return m;
    if (/cáp\s+(quang|điện|mạng|đồng|biển)/.test(after)) return m;
    const lineStart = t.lastIndexOf("\n", offset) + 1;
    if (/^\d+\t/.test(t.slice(lineStart, offset + 4))) return m;
    return "cấp";
  });
}

function fixDienTuPlain(t) {
  return t.replace(vnFromAscii(/\bđiện\s+từ\b/gi), (m, offset) => {
    const after = t.slice(offset + m.length, offset + m.length + 12).toLowerCase();
    if (/^\s*trường\b/.test(after)) return m;
    return "điện tử";
  });
}

function fixThuêTaxPlain(t) {
  return t.replace(vnFromAscii(/\bthuê\b/gi), (m, offset) =>
    isThuêLeaseContext(t, offset) ? m : "thuế"
  );
}

export function fixTaxOcrPlain(text) {
  let t = String(text || "");
  const reps = [
    [/\bthué\b/gi, "thuế"],
    [/\bkháu\b/gi, "khấu"],
    [/\bcung\s+cáp\b/gi, "cung cấp"],
    [/\btra\s+cứu\b/gi, "tra cứu"],
    [/\bvẻ\s+chứng\b/gi, "về chứng"],
    [/\bđói\s+với\b/gi, "đối với"],
    [/\bđôi\s+với\b/gi, "đối với"],
    [/\bthị\s+hành\b/gi, "thi hành"],
    [/\bviphạm\b/gi, "vi phạm"],
    [/\bPhạm\s+vỉ\b/gi, "Phạm vi"],
    [/\btô\s+chức\b/gi, "tổ chức"],
    [/\bchứng\s+từ\s+điện\s+tử\b/gi, "chứng từ điện tử"],
    [/\b\.\.\s*hành\s+vi\b/gi, ".. hành vi"],
    [/\bLuậ\s*t\b/g, "Luật"],
    [/\bquyêt\s+định\b/gi, "quyết định"],
    [/\bủ\s+ủy\s+quyền\b/gi, "ủy quyền"],
    [/\bchỉ\s+tiết\b/gi, "chi tiết"],
    [/\bsửa\s+đôi\b/gi, "sửa đổi"],
    [/\bbô\s+sung\b/gi, "bổ sung"],
    [/\bmột\s+sô\s+điêu\b/gi, "một số điều"],
    [/\bLuật\s+Tì\s*Huế\b/gi, "Luật Thuế"],
    [/\bLuật\s+Thuê\b/gi, "Luật Thuế"],
    [/\bnghị\s+quyêt\b/gi, "nghị quyết"],
    [/\bưu\s+đãi\s+thuê\b/gi, "ưu đãi thuế"],
    [/\bsô\s+thuê\b/gi, "số thuế"],
    [/\bkỳ\s+tính\s+thuê\b/gi, "kỳ tính thuế"],
    [/\bQuôc\s+hội\b/gi, "Quốc hội"],
    [/\bhăng\s+năm\b/gi, "hằng năm"],
    [/\btỷ\s+đông\b/gi, "tỷ đồng"],
    [/\btông\s+doanh\b/gi, "tổng doanh"],
  ];
  for (const [re, sub] of reps) t = t.replace(vnFromAscii(re), sub);
  t = t.replace(/thué/gi, "thuế");
  t = fixDienTuPlain(t);
  t = t.replace(vnFromAscii(/\bvẻ\b/gi), "về");
  t = fixMisreadCapPlain(t);
  t = fixThuêTaxPlain(t);
  t = t.replace(/^\s*Chương\s*H\s*$/gim, "Chương II");
  t = t.replace(/^\s*ChươngH\s*$/gim, "Chương II");
  t = t.replace(/[\s.`_]+Chương\s+([IVXLCDM]+)\s*[-–—„`"']+/gi, "\nChương $1\n");
  t = t.replace(/^\s*[\s.`_"'„-]*Chương\s*IV\b[\s.`_"'„-]*/gim, "Chương IV");
  t = t.replace(
    /^[\s._\-–—*'"`„]+(Chương\s+)([A-Z]{1,4})\s*[\s._\-–—*'"`„]*$/gim,
    (_, pre, r) => {
      const fix = OCR_CHAPTER_ROMAN_FIX.get(r.toUpperCase()) || r.toUpperCase();
      return `${pre}${fix}`;
    }
  );
  t = t.replace(/^[\s._\-–—*'"`]*Chương\s+([IVXLCDM]+)\s*[\s._\-–—*'"`]*$/gim, "Chương $1");
  t = t.replace(/^[\s'"‘’""`]+(?=Điều\s+\d)/gm, "");
  t = t.replace(/^Phụ lục\s+HI\s*/gim, "Phụ lục III\n");
  t = t.replace(/^Phụ lục\s+H\s*[`'”"]?(?:\s*$|\s*\n)/gim, "Phụ lục II\n");
  t = t.replace(/^Phụ lục\s+1V\b/gim, "Phụ lục IV");
  t = t.replace(/^Phụ lục\s+I\s*[`'""_.-]+/gim, "Phụ lục I\n");
  t = t.replace(/\bPhụ lục\s+1V\b/gi, "Phụ lục IV");
  t = t.replace(/^Phụ lục\s+V\s+s\d+/gim, "Phụ lục V\n");
  t = t.replace(/^PHỤ LỤC\s+H\s*$/gim, "PHỤ LỤC II");
  t = t.replace(/Điều\s+(\d+)\.([A-ZÀ-ỸĐ])/g, "Điều $1. $2");
  t = t.replace(/Điều\s+(\d+[a-zA-Z]?),\s+/g, "Điều $1. ");
  t = t.replace(/^Điều\s+(\d+[a-zA-Z]?)\s+(\S+)/gm, (full, num, word) => {
    if (/^(?:Thông|Điều|Nghị|Luật|Quyết|Khoản|Điểm)\b/i.test(word)) return full;
    if (full.includes(".")) return full;
    return full.replace(/^Điều\s+(\d+[a-zA-Z]?)\s+/, `Điều ${num}. `);
  });
  t = t.replace(/([^\n])(Điều\s+\d+[a-zA-Z]?\.\s)/g, (full, before, dieuPart, offset, str) => {
    const pre = str.slice(Math.max(0, offset - 40), offset + before.length);
    if (/khoản\s+\d+\s*$/i.test(pre) || /điểm\s+[a-zđ]\s*$/i.test(pre) || /tại\s+$/i.test(pre)) return full;
    return `${before}\n${dieuPart}`;
  });
  return t;
}

/** True when a line is this instrument's own Điều heading (not a cross-reference). */
export function isStructuralDieuLine(line) {
  const dmMatch = String(line || "")
    .trim()
    .match(/^Điều\s+(\d+[a-zA-Z]?)\.\s*(.*)$/);
  if (!dmMatch) return false;
  const rest = dmMatch[2].trim();
  if (!rest) return true;
  if (/^(?:Thông tư|Nghị định|Luật)\s*(?:số|\d)/i.test(rest)) return false;
  if (/^Điều\s+\d/i.test(rest)) return false;
  if (/^(khoản|điểm)\s+\d/i.test(rest)) return false;
  if (/^(?:hoặc|và|,|\.)/i.test(rest)) return false;
  if (/^(?:như sau|thuộc|tại|của)\b/i.test(rest)) return false;
  return true;
}

/** True when a line starts a trailing phụ lục block (not an in-body cross-reference). */
export function isStructuralPhuLucLine(line) {
  const t = String(line || "").trim();
  if (!t) return false;
  if (/^PHỤ LỤC\s*$/i.test(t)) return true;
  if (/^Phụ lục\s+một\s+số\b/i.test(t)) return true;
  const m = t.match(/^(?:PHỤ LỤC|Phụ lục)\s+([IVXLCDM\d]+)\s*(.*)$/i);
  if (!m) return false;
  const rest = (m[2] || "").trim();
  if (!rest) return true;
  if (/^[-–—:.`"'„]/u.test(rest)) return true;
  if (/^(BIỂU|MẪU|DANH MỤC|QUY ĐỊNH|BẢNG|MỤC LỤC|KÝ HIỆU|CÁC MẪU)/i.test(rest)) return true;
  if (rest.length > 0 && rest.length < 48 && !/kèm theo/i.test(rest)) return true;
  return false;
}

function lastStructuralDieuIndex(normalized) {
  let maxN = 0;
  let lastIdx = -1;
  let pos = 0;
  for (const line of normalized.split("\n")) {
    if (isStructuralDieuLine(line)) {
      const n = parseInt(line.match(/^Điều\s+(\d+)/)?.[1] || "0", 10);
      if (n >= maxN) {
        maxN = n;
        lastIdx = pos;
      }
    }
    pos += line.length + 1;
  }
  return lastIdx;
}

function findAppendixStartOffset(normalized) {
  const afterLastDieu = lastStructuralDieuIndex(normalized);
  const minFrom = afterLastDieu >= 0 ? afterLastDieu : Math.floor(normalized.length * 0.55);
  const lines = normalized.split("\n");
  let pos = 0;
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (pos >= minFrom && isStructuralPhuLucLine(line)) {
      return pos;
    }
    pos += line.length + 1;
  }
  return -1;
}

/** Main body + trailing phụ lục sections from plain text. */
export function splitPhuLucPlain(text, opts = {}) {
  const prepped = (opts.skipOcrFix ? text : fixTaxOcrPlain(text)).replace(
    /([^\n])\s+(PHỤ LỤC)\b/gi,
    "$1\n$2"
  );
  const normalized = normalizePlainLawText(prepped);
  if (opts.ignoreAppendices) return { body: normalized, phuLuc: [] };
  const idx = findAppendixStartOffset(normalized);
  if (idx < 0) return { body: normalized, phuLuc: [] };
  const body = normalized.slice(0, idx).trim();
  const appendixTail = normalized.slice(idx);
  if (opts.singlePhuLuc) {
    const lines = appendixTail.trim().split("\n").map((l) => l.trim()).filter(Boolean);
    const titleLine = lines.find((l) => isStructuralPhuLucLine(l)) || lines[0] || "Phụ lục I";
    const label =
      phuLucDisplayLabel("I", titleLine.replace(/^(?:PHỤ LỤC|Phụ lục)\s+[IVXLCDM\d]+\s*/i, "")) ||
      "Phụ lục I";
    return {
      body,
      phuLuc: [{ n: 1, roman: "I", title: label, text: appendixTail.trim() }],
    };
  }
  const parts = appendixTail.split(
    /(?=^(?:PHỤ LỤC|Phụ lục)(?:\s+[IVXLCDM\d]+)?\s*$)|(?=^Phụ lục\s+một\s+số\b)/im
  );
  const phuLuc = [];
  const seenPl = new Set();
  for (const chunk of parts) {
    const lines = chunk.trim().split("\n").map((l) => l.trim()).filter(Boolean);
    if (!lines.length || !isStructuralPhuLucLine(lines[0])) continue;
    const m = chunk.trim().match(/^(?:PHỤ LỤC|Phụ lục)\s*([IVXLCDM\d]+)?\s*[-–—:.]?\s*(.*)$/im);
    const roman = (m?.[1] || (lines[0] === "PHỤ LỤC" ? "I" : "")).toUpperCase() || "I";
    const n = ROMAN[roman.toLowerCase()] || parseInt(roman, 10) || phuLuc.length + 1;
    const key = m ? roman : "I";
    if (seenPl.has(key)) continue;
    seenPl.add(key);
    let subtitle = (m?.[2] || "").split("\n")[0].trim();
    if (!subtitle || subtitle.length < 4) {
      const subLine = lines.find((l, i) => i > 0 && l.length > 4 && !/^STT\b/i.test(l));
      subtitle = subLine || extractPlainChapterSubtitle(chunk);
    }
    const label = phuLucDisplayLabel(roman, subtitle);
    phuLuc.push({ n, roman, title: label, text: chunk.trim() });
  }
  return { body, phuLuc };
}

export function findOcrGarbage(html) {
  const hits = [];
  for (const re of OCR_GARBAGE_PATTERNS) {
    if (re.test(html)) hits.push(re.source);
  }
  return hits;
}

/** Plain text tail must not contain the next chapter's canonical title (uppercase line). */
export function chapterBleedAtEnd(contentHtml, nextChapterTitle) {
  if (!nextChapterTitle) return false;
  const plain = (contentHtml || "")
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  const key = titleKey(nextChapterTitle);
  return titleKey(plain).endsWith(key);
}

/** After chuong h2, duplicate subtitle block (e.g. ALL CAPS line repeated before Mục). */
export function duplicateChapterHeading(html) {
  const h2 = html.match(/<h2 id="chuong-[^"]+">([^<]+)<\/h2>/i);
  if (!h2) return false;
  const topic = h2[1].replace(/^Chương\s+[IVXLCDM]+\.\s*/i, "").trim();
  if (!topic) return false;
  const rest = html.slice(html.indexOf(h2[0]) + h2[0].length, html.indexOf("<h2", html.indexOf(h2[0]) + 1));
  const topicUpper = titleKey(topic);
  if (new RegExp(`<p>\\s*${topicUpper.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}`, "i").test(rest)) return true;
  const dupMuc = rest.match(/<h3[^>]*>Mục\s+\d+[^<]*<\/h3>\s*<p>\s*([^<]{12,})/i);
  if (dupMuc && titleKey(dupMuc[1]) === topicUpper) return true;
  return false;
}