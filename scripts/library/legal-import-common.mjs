/**
 * Shared helpers for batch C law & regime imports.
 */
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import mammoth from "mammoth";

export const DRIVE = process.env.DRIVE_BATCH1 || "/cursor/stores/bot/drive-batch1";

export function pathToId(path) {
  return path.replace(/^\//, "").replace(/\/$/, "").replace(/\//g, "__");
}

export function wc(html) {
  return (html || "").replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim().split(" ").filter(Boolean).length;
}

export function esc(s) {
  return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

export function escAttr(s) {
  return esc(s).replace(/"/g, "&quot;");
}

export function consolidationNotice({ base, baseHref, amending, amendingHref }) {
  return `<div class="crown-block legal-consolidation-notice"><p><strong>Bản hợp nhất do Crown biên soạn, không thay thế văn bản gốc.</strong> Văn bản gốc: <a href="${escAttr(baseHref)}">${esc(base)}</a>${amending ? ` · Văn bản sửa đổi: <a href="${escAttr(amendingHref || "#")}">${esc(amending)}</a>` : ""}.</p><p class="muted">Các đoạn được sửa đổi, bổ sung được đánh dấu trong nội dung.</p></div>`;
}

export function supersededBanner(replacesHref, replacesLabel) {
  return `<div class="crown-block legal-superseded-notice"><p><strong>Hết hiệu lực.</strong> Văn bản này đã được thay thế bởi <a href="${escAttr(replacesHref)}">${esc(replacesLabel)}</a>.</p></div>`;
}

export function plainToHtml(text, opts = {}) {
  const lines = (text || "").replace(/\r/g, "").split("\n");
  let html = "";
  let inChapter = false;
  for (const raw of lines) {
    const line = raw.trim();
    if (!line || /^CÔNG BÁO|^\d+\s+CÔNG BÁO|^_{3,}|^\.{3,}|^Ký bởi:/i.test(line)) continue;
    if (/^Căn cứ/i.test(line) && !inChapter) continue;
    if (/^CHƯƠNG\s+[IVXLCDM\d]+/i.test(line) || /^[\s\-]*CHƯƠNG\s+[IVXLCDM]+/i.test(line)) {
      const clean = line.replace(/^[\s\-]+/, "");
      html += `<h2 id="${slugChapter(clean)}">${esc(clean)}</h2>`;
      inChapter = true;
      continue;
    }
    const dm = line.match(/^Điều\s+(\d+[a-zA-Z]?).*/);
    if (dm) {
      const id = `dieu-${dm[1].toLowerCase()}`;
      html += `<h2 id="${id}">${esc(line)}</h2>`;
      continue;
    }
    if (/^[a-zđ]\)|^[a-zđ]\.|^\d+\.|^\+|^“/.test(line) || line.startsWith('"')) {
      html += `<p>${esc(line)}</p>`;
    } else if (inChapter || dm) {
      html += `<p>${esc(line)}</p>`;
    }
  }
  return html;
}

function slugChapter(line) {
  const m = line.match(/CHƯƠNG\s+([IVXLCDM]+|\d+)/i);
  const r = m?.[1]?.toLowerCase();
  const roman = { i: 1, ii: 2, iii: 3, iv: 4, v: 5, vi: 6, vii: 7, viii: 8, ix: 9, x: 10 };
  const n = roman[r] || r;
  return n ? `chuong-${n}` : "chuong";
}

export function splitChaptersPlain(text) {
  const parts = text.split(/(?=^(?:[\s\-]*CHƯƠNG\s+[IVXLCDM\d]+|Chương\s+[IVXLCDM\d]+))/im);
  return parts.filter((p) => /Chương|CHƯƠNG/i.test(p.trim()));
}

/** OCR / noisy plain text for Luật 88 chapters */
export function splitOcrLawChapters(text) {
  const parts = text.split(/(?=(?:^|\n)[\s\-–—*"]*CHƯƠNG\s+[IVXLCDM]+)/i);
  return parts.filter((p) => /CHƯƠNG\s+[IVXLCDM]/i.test(p));
}

export function chapterPathSlug(raw) {
  const s = String(raw).trim().toLowerCase();
  if (/^\d+$/.test(s)) return s;
  const roman = { i: 1, ii: 2, iii: 3, iv: 4, v: 5, vi: 6, vii: 7, viii: 8, ix: 9, x: 10 };
  return roman[s] ? String(roman[s]) : s;
}

const DOCX_CHAPTER_RES = [
  /<p[^>]*>\s*<a id="chuong_\d+"[^>]*><\/a>\s*<strong>\s*Chương\s+([IVXLCDM\d]+)/gi,
  /<p[^>]*>\s*<strong>\s*Chương\s+([IVXLCDM\d]+)[^<]*<\/strong>/gi,
];

export async function mammothHtml(file) {
  const { value } = await mammoth.convertToHtml({ buffer: readFileSync(file) });
  return value.replace(/\sstyle="[^"]*"/gi, "").replace(/<img[\s\S]*?>/gi, "");
}

export function splitDocxChapters(html, prefix) {
  const indices = [];
  const anchorRe = /<a id="chuong_(\d+)"[^>]*><\/a>/gi;
  let m;
  while ((m = anchorRe.exec(html))) {
    indices.push({ idx: m.index, num: m[1] });
  }
  if (!indices.length) {
    for (const re of DOCX_CHAPTER_RES) {
      while ((m = re.exec(html))) {
        if (!indices.some((x) => x.idx === m.index)) indices.push({ idx: m.index, num: m[1] });
      }
    }
  }
  indices.sort((a, b) => a.idx - b.idx);
  if (!indices.length) return [{ path: `${prefix}chuong-1/`, html }];
  const out = [];
  for (let i = 0; i < indices.length; i++) {
    const chunk = html.slice(indices[i].idx, indices[i + 1]?.idx ?? html.length);
    const n = chapterPathSlug(indices[i].num);
    out.push({ path: `${prefix}chuong-${n}/`, html: chunk });
  }
  return out;
}

const ROMAN_TO_N = { i: 1, ii: 2, iii: 3, iv: 4, v: 5, vi: 6, vii: 7, viii: 8, ix: 9 };

function plNumber(raw) {
  const s = String(raw).toLowerCase();
  if (/^\d+$/.test(s)) return parseInt(s, 10);
  return ROMAN_TO_N[s] || 0;
}

/** Index where formal appendices start (skip in-body “phụ lục …” references). */
export function findAppendixStart(html) {
  const strong = [...html.matchAll(/<strong>\s*PHỤ LỤC\s+1\s*<\/strong>/gi)];
  if (strong.length) return strong[strong.length - 1].index;
  const plAnchors = [...html.matchAll(/<a id="chuong_pl_\d+/gi)];
  if (plAnchors.length) return plAnchors[0].index;
  const lastCh = [...html.matchAll(/<a id="chuong_\d+"/gi)].pop();
  if (lastCh) {
    const tail = html.slice(lastCh.index);
    const pl2 = tail.search(/\bPhụ lục\s+2\b/i);
    if (pl2 >= 0) return lastCh.index + pl2;
  }
  return Math.max(0, Math.floor(html.length * 0.55));
}

/** Split mammoth HTML into phụ lục I–IV (or PHỤ LỤC 1–4) chunks. */
export function splitPhuLucHtml(html, opts = {}) {
  const from = opts.fromIndex ?? 0;
  const slice = html.slice(from);
  const markers = [];
  const strongRe = /<strong>\s*PHỤ LỤC\s+([IVX\d]+)\s*<\/strong>/gi;
  let m;
  while ((m = strongRe.exec(slice))) {
    const n = plNumber(m[1]);
    if (n >= 1 && n <= 4) markers.push({ idx: from + m.index, n });
  }
  if (markers.length < 2) {
    const looseRe = /\bPhụ lục\s+([IVX\d]+)\b/gi;
    const lastByN = new Map();
    while ((m = looseRe.exec(slice))) {
      const n = plNumber(m[1]);
      if (n >= 1 && n <= 4) lastByN.set(n, from + m.index);
    }
    for (const [n, idx] of lastByN) markers.push({ idx, n });
  }
  markers.sort((a, b) => a.idx - b.idx);
  const unique = [];
  const seenN = new Set();
  for (const mk of markers) {
    if (seenN.has(mk.n)) continue;
    seenN.add(mk.n);
    unique.push(mk);
  }
  unique.sort((a, b) => a.idx - b.idx);
  const byN = new Map();
  for (let i = 0; i < unique.length; i++) {
    const cur = unique[i];
    const end = unique[i + 1]?.idx ?? html.length;
    byN.set(cur.n, html.slice(cur.idx, end));
  }
  return byN;
}

export function slugifyFormCode(code) {
  return code
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "d")
    .toLowerCase()
    .replace(/\s+/g, "-");
}

/** @returns {{ code: string, slug: string, title: string, html: string }[]} */
export function extractFormPages(html, prefix, docType) {
  const forms = new Map();
  const re = /Mẫu\s+số\s+(\d{2}\s*[-–—]\s*[A-Za-zÀ-ỹĐđ][A-Za-zÀ-ỹĐđ\s]*)/gi;
  let m;
  while ((m = re.exec(html))) {
    const code = m[1].trim();
    const slug = slugifyFormCode(code);
    if (forms.has(slug)) continue;
    const start = m.index;
    const next = html.slice(start + 10).search(/Mẫu số\s+\d{2}-/i);
    const chunk = next >= 0 ? html.slice(start, start + 10 + next) : html.slice(start, start + 12000);
    forms.set(slug, {
      code,
      slug,
      title: `Mẫu ${code}`,
      html: chunk,
      path: `${prefix}chung-tu/${slug}/`,
      docType: "voucher",
    });
  }
  return [...forms.values()];
}

export function extractTaiKhoanPages(html, prefix) {
  const accounts = new Map();
  const re = /TÀI KHOẢN\s+(\d{3})\s*[-–—]\s*([^<\n]{3,120})/gi;
  let m;
  while ((m = re.exec(html))) {
    const code = m[1];
    if (accounts.has(code)) continue;
    const start = m.index;
    const next = html.slice(start + 20).search(/TÀI KHOẢN\s+\d{3}/i);
    const chunk = next >= 0 ? html.slice(start, start + 20 + next) : html.slice(start, start + 8000);
    const name = m[2].replace(/\s+/g, " ").trim();
    accounts.set(code, {
      code,
      path: `${prefix}tai-khoan/${code}/`,
      title: `Tài khoản ${code} - ${name}`,
      contentHtml: `<p><strong>TÀI KHOẢN ${code} - ${esc(name.toUpperCase())}</strong></p>${chunk.replace(/^[\s\S]*?<\/p>/i, "")}`,
      docType: "account",
    });
  }
  return [...accounts.values()];
}

export function extractSoKeToanPages(html, prefix) {
  const books = new Map();
  const re = /\b(S\d{2}[A-Za-z]?-DN[A-Za-z-]*)\b/g;
  let m;
  while ((m = re.exec(html))) {
    const code = m[1];
    const slug = slugifyFormCode(code);
    if (books.has(slug)) continue;
    const start = Math.max(0, m.index - 200);
    const chunk = html.slice(start, start + 6000);
    books.set(slug, {
      path: `${prefix}so-ke-toan/${slug}/`,
      title: `Sổ ${code}`,
      contentHtml: chunk,
      docType: "book",
    });
  }
  return [...books.values()];
}

export function extractBctcPages(html, prefix) {
  const forms = new Map();
  const re = /\b(B0\d[A-Za-z]*-DN[A-Za-z-]*|B09A-DN|B01a-DN|B01b-DN)\b/gi;
  let m;
  while ((m = re.exec(html))) {
    let raw = m[1];
    const slug = slugifyFormCode(raw);
    if (forms.has(slug)) continue;
    const start = m.index;
    const chunk = html.slice(Math.max(0, start - 100), start + 15000);
    forms.set(slug, {
      path: `${prefix}bctc/${slug}/`,
      title: raw.toUpperCase().replace(/-DN.*/, (x) => x),
      contentHtml: chunk,
      docType: "bctc",
    });
  }
  return [...forms.values()];
}

export function writePage(PAGES, page) {
  writeFileSync(join(PAGES, `${page.id}.json`), JSON.stringify(page, null, 1) + "\n");
  return page;
}

export function extractSection(fileText, startRe, endRe) {
  const start = fileText.search(startRe);
  if (start < 0) return "";
  const rest = fileText.slice(start);
  const end = rest.search(endRe);
  return end > 0 ? rest.slice(0, end) : rest;
}