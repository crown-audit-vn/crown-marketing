/**
 * Tax instruments: DOCX/plain import without TT99 regime phụ lục defaults or HS “Chương 18” splits.
 */
import {
  mammothHtml,
  writePage,
  pathToId,
  wc,
  chapterPathSlug,
  supersededBanner,
} from "./legal-import-common.mjs";
import {
  chapterDisplayLabel,
  plainLawTextToHtml,
  splitChaptersPlainNormalized,
  splitLawByChapterSpec,
  normalizePlainLawText,
  fixTaxOcrPlain,
  fixBrokenChapterHeaders,
  splitPhuLucPlain,
  phuLucDisplayLabel,
  countArticlesInHtml,
  stripAndCollectFootnotes,
  injectLegalFootnotes,
} from "./legal-plain-text.mjs";
import { splitEnterprisePhuLuc } from "./enterprise-phu-luc.mjs";

const ROMAN_PL_N = { i: 1, ii: 2, iii: 3, iv: 4, v: 5, vi: 6, vii: 7, viii: 8, ix: 9, x: 10 };

function plNumber(raw) {
  const s = String(raw).toLowerCase();
  if (/^\d+$/.test(s)) return parseInt(s, 10);
  return ROMAN_PL_N[s] || 0;
}

/** Only Roman “Chương I…X” — never Arabic HS tariff chapters. */
export function splitTaxDocxChapters(html, prefix) {
  const markers = [];
  const re = /<(?:p|h\d)[^>]*>[\s\S]*?<strong>\s*Chương\s+([IVXLCDM]+)\b/gi;
  let m;
  while ((m = re.exec(html))) {
    const roman = m[1].toUpperCase();
    if (!/^[IVXLCDM]+$/.test(roman)) continue;
    markers.push({ idx: m.index, roman });
  }
  if (!markers.length) {
    const loose = /<strong>\s*Chương\s+([IVXLCDM]+)\s*<\/strong>/gi;
    while ((m = loose.exec(html))) {
      markers.push({ idx: m.index, roman: m[1].toUpperCase() });
    }
  }
  const seen = new Set();
  const unique = markers.filter((mk) => {
    const k = `${mk.idx}:${mk.roman}`;
    if (seen.has(k)) return false;
    seen.add(k);
    return true;
  });
  unique.sort((a, b) => a.idx - b.idx);
  if (!unique.length) return [];
  const out = [];
  for (let i = 0; i < unique.length; i++) {
    const chunk = html.slice(unique[i].idx, unique[i + 1]?.idx ?? html.length);
    const n = chapterPathSlug(unique[i].roman);
    const title = chapterTitleFromDocxChunk(chunk) || chapterDisplayLabel(unique[i].roman, "");
    out.push({
      path: `${prefix}chuong-${n}/`,
      title,
      html: chunk,
    });
  }
  return out;
}

function chapterTitleFromDocxChunk(html) {
  const strong = html.match(/<strong>\s*Chương\s+([IVXLCDM]+)\s*<\/strong>\s*<\/p>\s*<p>\s*<strong>([^<]+)<\/strong>/i);
  if (strong) return chapterDisplayLabel(strong[1], strong[2].replace(/\s+/g, " ").trim());
  const one = html.match(/<strong>\s*Chương\s+([IVXLCDM]+)\s*\.?\s*([^<]{2,200})<\/strong>/i);
  if (one) return chapterDisplayLabel(one[1], one[2].replace(/\s+/g, " ").trim());
  return "";
}

function plTitleFromHtmlChunk(html) {
  const head = html.slice(0, 4000);
  const m = head.match(/<strong>\s*PHỤ LỤC\s+([IVXLCDM\d]+)\s*<\/strong>\s*<\/p>\s*<p>\s*<strong>([^<]+)<\/strong>/i);
  if (m) return phuLucDisplayLabel(m[1], m[2].replace(/\s+/g, " ").trim());
  const m2 = head.match(/<strong>\s*PHỤ LỤC\s+([IVXLCDM\d]+)\s*[-–—:]?\s*([^<]{3,240})<\/strong>/i);
  if (m2) return phuLucDisplayLabel(m2[1], m2[2].replace(/\s+/g, " ").trim());
  const m3 = head.match(/Phụ lục\s+([IVXLCDM\d]+)\s*[-–—:]\s*([^<\n]{3,240})/i);
  if (m3) return phuLucDisplayLabel(m3[1], m3[2].replace(/\s+/g, " ").trim());
  return "";
}

/** Tax phụ lục with titles from source (not TT99 defaults). */
export function splitTaxPhuLucHtml(html, opts = {}) {
  const from = opts.fromIndex ?? 0;
  const slice = html.slice(from);
  const markers = [];
  const strongRe = /<strong>\s*PHỤ LỤC\s+([IVXLCDM\d]+)\s*<\/strong>/gi;
  let m;
  while ((m = strongRe.exec(slice))) {
    const n = plNumber(m[1]);
    if (n >= 1 && n <= 20) markers.push({ idx: from + m.index, n, roman: m[1].toUpperCase() });
  }
  if (markers.length < 1) {
    const looseRe = /\bPhụ lục\s+([IVXLCDM\d]+)\b/gi;
    const lastByN = new Map();
    while ((m = looseRe.exec(slice))) {
      const n = plNumber(m[1]);
      if (n >= 1 && n <= 20) lastByN.set(n, { idx: from + m.index, n, roman: m[1].toUpperCase() });
    }
    for (const v of lastByN.values()) markers.push(v);
  }
  markers.sort((a, b) => a.idx - b.idx);
  const unique = [];
  const seenN = new Set();
  for (const mk of markers) {
    if (seenN.has(mk.n)) continue;
    seenN.add(mk.n);
    unique.push(mk);
  }
  const byN = new Map();
  for (let i = 0; i < unique.length; i++) {
    const cur = unique[i];
    const end = unique[i + 1]?.idx ?? html.length;
    const chunk = html.slice(cur.idx, end);
    const title = plTitleFromHtmlChunk(chunk) || phuLucDisplayLabel(cur.roman, "");
    byN.set(cur.n, { html: chunk, title, roman: cur.roman, n: cur.n });
  }
  return byN;
}

function findTaxAppendixStart(html) {
  const markers = [...html.matchAll(/<strong>\s*PHỤ LỤC\s+[IVXLCDM\d]+\s*<\/strong>/gi)];
  const cut = Math.floor(html.length * 0.55);
  if (markers.length) {
    const late = markers.filter((m) => m.index >= cut);
    return (late[0] || markers[markers.length - 1]).index;
  }
  const loose = [...html.matchAll(/\bPhụ lục\s+[IVXLCDM]\b/gi)];
  if (loose.length) {
    const late = loose.filter((m) => m.index >= cut);
    return (late[0] || loose[loose.length - 1]).index;
  }
  return html.length;
}

/**
 * @param {object} opts
 * @param {string} opts.docxFile
 * @param {string} opts.prefix
 * @param {string} opts.section
 * @param {object} opts.rootPage
 * @param {string} opts.PAGES
 * @param {object[]} opts.manifestSnippet
 * @param {string} [opts.extraRootHtml]
 */
function promoteTaxDocxDieuHeadings(html) {
  let out = html.replace(
    /<p>(?:<a id="dieu_(\d+)"[^>]*>\s*)?<strong>\s*Điều\s+(\d+[a-zA-Z]?)\.\s*([^<]*)<\/strong>\s*<\/p>/gi,
    (_m, a, n, title) =>
      `<h2 id="dieu-${String(n).toLowerCase()}">Điều ${n}. ${title.replace(/\s+/g, " ").trim()}</h2>`
  );
  out = out.replace(
    /<p>\s*<strong>\s*Điều\s+(\d+[a-zA-Z]?)\.\s*([^<]*)<\/strong>\s*<\/p>/gi,
    (_m, n, title) =>
      `<h2 id="dieu-${String(n).toLowerCase()}">Điều ${n}. ${title.replace(/\s+/g, " ").trim()}</h2>`
  );
  return out;
}

export async function importTaxFromDocx(opts) {
  const { docxFile, prefix, section, rootPage, PAGES, manifestSnippet, extraRootHtml = "" } = opts;
  const html = promoteTaxDocxDieuHeadings(await mammothHtml(docxFile));
  const expired = rootPage.metadata?.status === "Hết hiệu lực";
  const banner = expired
    ? supersededBanner(rootPage.metadata.replacedBy || prefix, rootPage.replacedByLabel || "văn bản thay thế")
    : "";

  const plStart = findTaxAppendixStart(html);
  const bodyHtml = html.slice(0, plStart);
  const chapters = splitTaxDocxChapters(bodyHtml, prefix);
  const plMap = splitTaxPhuLucHtml(html, { fromIndex: plStart });

  const firstLink =
    chapters[0]?.path ||
    (!chapters.length ? `${prefix}noi-dung/` : null) ||
    (plMap.size ? `${prefix}phu-luc-${[...plMap.keys()].sort((a, b) => a - b)[0]}/` : null);

  const rootBody =
    banner +
    (extraRootHtml || "") +
    (firstLink ? `<p><a href="${firstLink}">Bắt đầu đọc nội dung văn bản →</a></p>` : "");

  writePage(PAGES, {
    id: pathToId(prefix),
    path: prefix,
    section,
    docType: "legal_full",
    title: rootPage.title,
    metadata: rootPage.metadata,
    contentHtml: rootBody,
    wordCount: wc(rootBody),
  });
  manifestSnippet.push({ path: prefix, docType: "legal_full", section });

  for (const ch of chapters) {
    const p = writePage(PAGES, {
      id: pathToId(ch.path),
      path: ch.path,
      section,
      docType: "legal_full",
      title: ch.title,
      metadata: expired ? { status: "Hết hiệu lực", replacedBy: rootPage.metadata?.replacedBy } : null,
      contentHtml: banner + ch.html,
      wordCount: wc(ch.html),
    });
    manifestSnippet.push({ path: ch.path, title: p.title, docType: "legal_full" });
  }

  if (!chapters.length && bodyHtml.trim()) {
    const singlePath = `${prefix}noi-dung/`;
    writePage(PAGES, {
      id: pathToId(singlePath),
      path: singlePath,
      section,
      docType: "legal_full",
      title: rootPage.title,
      metadata: rootPage.metadata,
      contentHtml: banner + bodyHtml,
      wordCount: wc(bodyHtml),
    });
    manifestSnippet.push({ path: singlePath, docType: "legal_full" });
  }

  for (const n of [...plMap.keys()].sort((a, b) => a - b)) {
    const pl = plMap.get(n);
    const plPath = `${prefix}phu-luc-${n}/`;
    const plBody = banner + pl.html;
    if (wc(plBody) < 40) continue;
    writePage(PAGES, {
      id: pathToId(plPath),
      path: plPath,
      section,
      docType: "legal_full",
      title: pl.title,
      metadata: expired ? { status: "Hết hiệu lực" } : null,
      contentHtml: plBody,
      wordCount: wc(plBody),
    });
    manifestSnippet.push({ path: plPath, docType: "legal_full", title: pl.title });
  }

  const dieu = new Set(countArticlesInHtml(bodyHtml)).size;
  return { chapters: chapters.length, phuLuc: plMap.size, dieu };
}

function stripHtmlToPlain(html) {
  return html
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<\/p>/gi, "\n")
    .replace(/<[^>]+>/g, "")
    .replace(/\s+\n/g, "\n")
    .trim();
}

/** Plain / OCR tax text → chapters + phụ lục pages. */
export function importTaxPlainPages({
  text,
  prefix,
  section,
  title,
  metadata,
  PAGES,
  manifestSnippet,
  banner = "",
  notice = "",
  introHtml = "",
  superseded = false,
  chapterDieuRanges = null,
  maxStructuralDieu = null,
  maxDieuNumber = null,
  expectedPhuLuc = null,
  skipOcrFix = false,
  enterprisePhuLucTables = false,
}) {
  const dieuHtmlOpts = {
    ...(maxStructuralDieu ? { maxStructuralDieu } : {}),
    ...(maxDieuNumber != null ? { maxDieuNumber } : {}),
  };
  const pre = skipOcrFix ? fixBrokenChapterHeaders(text) : fixBrokenChapterHeaders(text);
  const ocrFixed = skipOcrFix ? pre : fixTaxOcrPlain(pre);
  let body;
  let phuLuc;
  if (enterprisePhuLucTables && expectedPhuLuc > 0) {
    const split = splitEnterprisePhuLuc(ocrFixed);
    body = normalizePlainLawText(split.body);
    phuLuc = split.phuLuc;
  } else {
    const fixed = skipOcrFix ? normalizePlainLawText(pre) : ocrFixed;
    const split = splitPhuLucPlain(fixed, {
      singlePhuLuc: expectedPhuLuc === 1,
      ignoreAppendices: expectedPhuLuc == null || expectedPhuLuc === 0,
      skipOcrFix,
    });
    body = split.body;
    phuLuc = split.phuLuc;
  }
  const chapters = chapterDieuRanges?.length
    ? splitLawByChapterSpec(body, chapterDieuRanges)
    : splitChaptersPlainNormalized(body, [], { skipOcrFix });
  const meta = metadata;

  const first =
    chapters[0]?.slug ||
    (phuLuc[0] ? `phu-luc-${phuLuc[0].n}` : null);
  const rootBody =
    notice +
    banner +
    introHtml +
    (first ? `<p><a href="${prefix}${first}/">Bắt đầu tại ${chapters[0]?.pageTitle || phuLuc[0]?.title} →</a></p>` : "");

  const rootHtml =
    chapters.length || phuLuc.length
      ? rootBody
      : notice + banner + introHtml + plainLawTextToHtml(body, dieuHtmlOpts);
  writePage(PAGES, {
    id: pathToId(prefix),
    path: prefix,
    section,
    docType: "legal_full",
    title,
    metadata: meta,
    contentHtml: rootHtml,
    wordCount: wc(rootHtml),
  });
  manifestSnippet.push({ path: prefix, docType: "legal_full", section });

  if (!chapters.length && body.trim()) {
    const pPath = `${prefix}noi-dung/`;
    const html = notice + banner + plainLawTextToHtml(body, dieuHtmlOpts);
    writePage(PAGES, {
      id: pathToId(pPath),
      path: pPath,
      section,
      docType: "legal_full",
      title,
      metadata: meta,
      contentHtml: html,
      wordCount: wc(html),
    });
    manifestSnippet.push({ path: pPath, docType: "legal_full" });
  }

  for (const ch of chapters) {
    const chPath = `${prefix}${ch.slug}/`;
    const { text: chText, footnotes } = stripAndCollectFootnotes(ch.text);
    let bodyHtml = banner + plainLawTextToHtml(chText, dieuHtmlOpts);
    bodyHtml = injectLegalFootnotes(bodyHtml, footnotes);
    const p = writePage(PAGES, {
      id: pathToId(chPath),
      path: chPath,
      section,
      docType: "legal_full",
      title: ch.pageTitle,
      metadata: superseded ? { ...meta, status: "Hết hiệu lực" } : meta,
      contentHtml: bodyHtml,
      wordCount: wc(bodyHtml),
    });
    manifestSnippet.push({ path: chPath, title: p.title, docType: "legal_full" });
  }

  for (const pl of phuLuc) {
  const plBody = pl.html || pl.text || "";
    if (String(plBody).replace(/\s/g, "").length < 30) continue;
    const plPath = `${prefix}phu-luc-${pl.n}/`;
    const html = banner + (pl.html || plainLawTextToHtml(pl.text));
    writePage(PAGES, {
      id: pathToId(plPath),
      path: plPath,
      section,
      docType: "legal_full",
      title: pl.title,
      metadata: superseded ? { ...meta, status: "Hết hiệu lực" } : meta,
      contentHtml: html,
      wordCount: wc(html),
    });
    manifestSnippet.push({ path: plPath, title: pl.title, docType: "legal_full" });
  }

  const corpus =
    chapters.map((c) => plainLawTextToHtml(c.text)).join("\n") +
    phuLuc.map((p) => plainLawTextToHtml(p.text)).join("\n") +
    (!chapters.length ? plainLawTextToHtml(body) : "");
  const dieu = new Set(countArticlesInHtml(corpus)).size;
  return { chapters: chapters.length, phuLuc: phuLuc.length, dieu };
}
