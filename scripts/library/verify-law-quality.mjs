#!/usr/bin/env node
/**
 * OCR heuristics + điều/chapter counts for batch C laws.
 */
import { readFileSync, readdirSync, existsSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import {
  OFFICIAL_DIEU_COUNTS,
  findOcrGarbage,
  scanTaxBodyOcrTokens,
  countArticlesInHtml,
  LUAT_88_CHAPTERS,
  LUAT_67_CHAPTERS,
  ND_17_CHAPTERS,
  chapterBleedAtEnd,
  duplicateChapterHeading,
  chapterDisplayLabel,
} from "./legal-plain-text.mjs";

const __dirname = dirname(fileURLToPath(import.meta.url));
const PAGES = join(__dirname, "..", "..", "data", "library", "pages");

const LAW_PREFIXES = [
  { prefix: "ke-toan__luat-ke-toan", key: "luat-ke-toan-88", chapters: LUAT_88_CHAPTERS.length },
  { prefix: "kiem-toan__luat-kiem-toan-doc-lap", key: "luat-ktdl-67", chapters: LUAT_67_CHAPTERS.length },
  { prefix: "kiem-toan__nd-17-2012", key: "nd-17", chapters: 3 },
  { prefix: "kiem-toan__nd-90-2025", key: "nd-90", chapters: 0 },
];

const REGIME_SCAN = [
  "ke-toan__che-do-ke-toan__tt133-2016",
  "ke-toan__che-do-ke-toan__tt200-2014",
  "ke-toan__che-do-ke-toan__tt202-2014",
];

const BLEED_SPECS = [
  { prefix: "ke-toan__luat-ke-toan", specs: LUAT_88_CHAPTERS },
  { prefix: "kiem-toan__luat-kiem-toan-doc-lap", specs: LUAT_67_CHAPTERS },
  { prefix: "kiem-toan__nd-17-2012", specs: ND_17_CHAPTERS },
];

let failures = 0;

function fail(msg) {
  console.error("FAIL:", msg);
  failures += 1;
}

function loadPages(prefix) {
  return readdirSync(PAGES)
    .filter((f) => f.startsWith(prefix) && f.endsWith(".json"))
    .map((f) => JSON.parse(readFileSync(join(PAGES, f), "utf8")));
}

for (const spec of LAW_PREFIXES) {
  const pages = loadPages(spec.prefix);
  const chapterPages = pages.filter((p) => /chuong-\d+\/?$/.test(p.path));
  const root = pages.find((p) => p.path.endsWith("/") && !p.path.includes("chuong-"));
  const allHtml = pages.map((p) => p.contentHtml || "").join("\n");
  const ocr = findOcrGarbage(allHtml);
  if (ocr.length) fail(`${spec.key}: OCR garbage patterns ${ocr.join(", ")}`);

  const bodyHtml = chapterPages.length
    ? chapterPages.map((p) => p.contentHtml || "").join("\n")
    : (root?.contentHtml || "").replace(/<div class="legal-amendment"[\s\S]*?<\/div>/gi, "");
  const dieu = new Set(countArticlesInHtml(bodyHtml));
  const expected = OFFICIAL_DIEU_COUNTS[spec.key];
  if (dieu.size !== expected) {
    fail(`${spec.key}: ${dieu.size} điều in corpus, expected ${expected}`);
  }
  if (chapterPages.length !== spec.chapters) {
    fail(`${spec.key}: ${chapterPages.length} chapter pages, expected ${spec.chapters}`);
  }
  if (root && !/legal-consolidation-notice/.test(root.contentHtml || "") && spec.key !== "nd-90") {
    fail(`${spec.key}: root missing consolidation notice`);
  }
  if ((spec.key === "luat-ke-toan-88" || spec.key === "luat-ktdl-67") && !/legal-amended/.test(bodyHtml)) {
    fail(`${spec.key}: no in-body amendment marks (Luật 56/2024)`);
  }
  console.log(
    `OK ${spec.key}: ${chapterPages.length} chapters, ${pages.length} pages, ${dieu.size}/${expected} điều`
  );
}

for (const { prefix, specs } of BLEED_SPECS) {
  const chapterPages = loadPages(prefix)
    .filter((p) => /chuong-\d+\/?$/.test(p.path))
    .sort((a, b) => {
      const na = Number(a.path.match(/chuong-(\d+)/)?.[1] || 0);
      const nb = Number(b.path.match(/chuong-(\d+)/)?.[1] || 0);
      return na - nb;
    });
  for (let i = 0; i < chapterPages.length; i++) {
    const p = chapterPages[i];
    const html = p.contentHtml || "";
    if (duplicateChapterHeading(html)) {
      fail(`${p.path}: duplicated chapter / muc heading`);
    }
    const expectedLabel = chapterDisplayLabel(specs[i].roman, specs[i].title);
    if (!p.title.startsWith(expectedLabel)) {
      fail(`${p.path}: title should start with "${expectedLabel}"`);
    }
  }
  for (let i = 0; i < chapterPages.length - 1; i++) {
    const nextTitle = specs[i + 1]?.title;
    if (chapterBleedAtEnd(chapterPages[i].contentHtml, nextTitle)) {
      fail(`${chapterPages[i].path}: leaks next chapter title "${nextTitle}"`);
    }
  }
}

const TAX_VERIFY = join(__dirname, "..", "..", "data", "library", ".tax-verify-counts.json");
if (existsSync(TAX_VERIFY)) {
  const taxCounts = JSON.parse(readFileSync(TAX_VERIFY, "utf8"));
  for (const [section, spec] of Object.entries(taxCounts)) {
    const filePrefix = spec.prefix?.replace(/^\//, "").replace(/\/$/, "").replace(/\//g, "__");
    if (!filePrefix) continue;
    const pages = loadPages(filePrefix);
    if (!pages.length) {
      fail(`tax ${section}: no pages for prefix ${spec.prefix}`);
      continue;
    }
    const chapterPages = pages.filter((p) => /chuong-[ivx0-9]+\/?$/i.test(p.path));
    const noiDung = pages.find((p) => p.path === `${spec.prefix}noi-dung/`);
    const bodyHtml = chapterPages.length
      ? chapterPages.map((p) => p.contentHtml || "").join("\n")
      : noiDung?.contentHtml ||
        pages.find((p) => p.path === spec.prefix && (p.contentHtml || "").includes('id="dieu-'))?.contentHtml ||
        (pages.find((p) => p.path === spec.prefix)?.contentHtml || "");
    const dieu = new Set(countArticlesInHtml(bodyHtml));
    const plainBody = (bodyHtml + pages.map((p) => p.title).join(" "))
      .replace(/<[^>]+>/g, " ")
      .replace(/\s+/g, " ");
    const ocrHits = scanTaxBodyOcrTokens(plainBody);
    if (ocrHits.length) fail(`tax ${section}: OCR tokens: ${ocrHits.join(", ")}`);
    for (const pl of pages.filter((p) => /\/phu-luc-\d+\/?$/.test(p.path))) {
      if (/Danh mục và biểu mẫu chứng từ kế toán/i.test(pl.title || "")) {
        fail(`tax ${section}: wrong TT99-style phụ lục title: ${pl.title}`);
      }
    }
    const officialPath = join(__dirname, "..", "..", "data", "library", "tax-official-counts.json");
    const officialAll = existsSync(officialPath)
      ? JSON.parse(readFileSync(officialPath, "utf8"))
      : {};
    if (!officialAll[section]?.sourceUrl) {
      fail(`tax ${section}: missing sourceUrl in tax-official-counts.json`);
    }
    if (!spec.expectedDieu) fail(`tax ${section}: missing expectedDieu in .tax-verify-counts.json`);
    else if (dieu.size !== spec.expectedDieu) {
      fail(`tax ${section}: ${dieu.size} điều, expected ${spec.expectedDieu}`);
    }
    if (spec.chapters != null && chapterPages.length !== spec.chapters) {
      fail(`tax ${section}: ${chapterPages.length} chapters, expected ${spec.chapters}`);
    }
    if (spec.phuLuc != null) {
      const plPages = pages.filter((p) => /\/phu-luc-\d+\/?$/.test(p.path));
      if (plPages.length !== spec.phuLuc) fail(`tax ${section}: ${plPages.length} phụ lục, expected ${spec.phuLuc}`);
      for (const pl of plPages) {
        if ((pl.wordCount || 0) < 80) fail(`tax ${section}: empty phụ lục ${pl.path}`);
        if (/biểu mẫu chứng từ kế toán/i.test(pl.title || "")) fail(`tax ${section}: wrong phụ lục title ${pl.title}`);
      }
    }
    for (const cp of chapterPages) {
      if (/ — Luật | — Nghị định | — Thông tư /i.test(cp.title || "")) {
        fail(`tax ${section}: chapter title has doc suffix: ${cp.title}`);
      }
      if (/Chương\s+—\s+chuong/i.test(cp.title || "")) fail(`tax ${section}: placeholder chapter ${cp.path}`);
      if (/\(hết hiệu lực\)/i.test(cp.title || "")) fail(`tax ${section}: hết hiệu lực in chapter title ${cp.path}`);
    }
    const minWords = chapterPages.length ? 40 : 120;
    const thinCandidates = pages.filter(
      (p) => p.path !== spec.prefix && !/\/phu-luc-\d+\/?$/.test(p.path)
    );
    for (const p of thinCandidates) {
      if ((p.wordCount || 0) < minWords) fail(`tax ${section}: thin page ${p.path} (${p.wordCount || 0} words)`);
    }
    console.log(
      `OK tax ${section}: ${chapterPages.length || "—"} chapters, ${pages.length} pages, ${dieu.size} điều`
    );
  }
}

const ENTERPRISE_VERIFY = join(__dirname, "..", "..", "data", "library", ".enterprise-verify-counts.json");
if (existsSync(ENTERPRISE_VERIFY)) {
  const entCounts = JSON.parse(readFileSync(ENTERPRISE_VERIFY, "utf8"));
  const officialEntPath = join(__dirname, "..", "..", "data", "library", "enterprise-official-counts.json");
  const officialEntAll = existsSync(officialEntPath)
    ? JSON.parse(readFileSync(officialEntPath, "utf8"))
    : {};
  for (const [section, spec] of Object.entries(entCounts)) {
    const filePrefix = spec.prefix?.replace(/^\//, "").replace(/\/$/, "").replace(/\//g, "__");
    if (!filePrefix) continue;
    const pages = loadPages(filePrefix);
    if (!pages.length) {
      fail(`enterprise ${section}: no pages for prefix ${spec.prefix}`);
      continue;
    }
    const chapterPages = pages.filter((p) => /chuong-[ivx0-9]+\/?$/i.test(p.path));
    const noiDung = pages.find((p) => p.path === `${spec.prefix}noi-dung/`);
    const bodyHtml = chapterPages.length
      ? chapterPages.map((p) => p.contentHtml || "").join("\n")
      : noiDung?.contentHtml ||
        pages.find((p) => p.path === spec.prefix && (p.contentHtml || "").includes('id="dieu-'))?.contentHtml ||
        (pages.find((p) => p.path === spec.prefix)?.contentHtml || "");
    const dieu = new Set(countArticlesInHtml(bodyHtml));
    const plainBody = (bodyHtml + pages.map((p) => p.title).join(" "))
      .replace(/<[^>]+>/g, " ")
      .replace(/\s+/g, " ");
    const ocrHits = scanTaxBodyOcrTokens(plainBody).filter((h) => h !== "thuê");
    if (ocrHits.length) fail(`enterprise ${section}: OCR tokens: ${ocrHits.join(", ")}`);
    if (!officialEntAll[section]?.sourceUrl) {
      fail(`enterprise ${section}: missing sourceUrl in enterprise-official-counts.json`);
    }
    if (!spec.expectedDieu) fail(`enterprise ${section}: missing expectedDieu in .enterprise-verify-counts.json`);
    else if (dieu.size !== spec.expectedDieu) {
      fail(`enterprise ${section}: ${dieu.size} điều, expected ${spec.expectedDieu}`);
    }
    if (spec.chapters != null && chapterPages.length !== spec.chapters) {
      fail(`enterprise ${section}: ${chapterPages.length} chapters, expected ${spec.chapters}`);
    }
    if (spec.phuLuc != null) {
      const plPages = pages.filter((p) => /\/phu-luc-\d+\/?$/.test(p.path));
      if (plPages.length !== spec.phuLuc) fail(`enterprise ${section}: ${plPages.length} phụ lục, expected ${spec.phuLuc}`);
      for (const pl of plPages) {
        const title = pl.title || "";
        if (title.length > 160) fail(`enterprise ${section}: phụ lục title too long ${pl.path}`);
        if (/\/\d{2,4}\/qh\d+/i.test(title)) fail(`enterprise ${section}: lowercased số hiệu in phụ lục title ${pl.path}`);
        if (/ban hành kèm/i.test(title)) fail(`enterprise ${section}: phụ lục title has ban hành kèm ${pl.path}`);
        if (/acetorphine|propionanilide|mã thông tin cas/i.test(title)) {
          fail(`enterprise ${section}: phụ lục title swallowed table body ${pl.path}`);
        }
        if (section.startsWith("luat-dau-tu-")) {
          if (!/^Phụ lục [IVXLCDM]+\. /.test(title)) {
            fail(`enterprise ${section}: phụ lục title format ${pl.path}: ${title.slice(0, 80)}`);
          }
          if (!(pl.contentHtml || "").includes("<table")) {
            fail(`enterprise ${section}: phụ lục body missing table ${pl.path}`);
          }
        }
      }
    }
    for (const cp of chapterPages) {
      if (/\[\d+\]/.test(cp.title || "")) {
        fail(`enterprise ${section}: footnote marker in chapter title ${cp.path}`);
      }
      if (/tại việt nam\b/.test(cp.title || "")) {
        fail(`enterprise ${section}: chapter title missing Việt Nam caps ${cp.path}`);
      }
      if (/ — Luật | — Nghị định | — Thông tư | — VBHN/i.test(cp.title || "")) {
        fail(`enterprise ${section}: chapter title has doc suffix: ${cp.title}`);
      }
      if (/Chương\s+—\s+chuong/i.test(cp.title || "")) fail(`enterprise ${section}: placeholder chapter ${cp.path}`);
      if (duplicateChapterHeading(cp.contentHtml || "")) {
        fail(`enterprise ${section}: duplicated chapter heading ${cp.path}`);
      }
      if (/\bChương\s+[IVXLC]+\s+-\s+[A-ZÀ-Ỵ]/.test(cp.title || "")) {
        fail(`enterprise ${section}: title uses Title Case dash form ${cp.path}`);
      }
      if (!/^Chương\s+[IVXLC]+\./.test(cp.title || "")) {
        fail(`enterprise ${section}: title should use Chương Roman. sentence case ${cp.path}`);
      }
      if (/\bChương\s+[IVXLC]+\.\s*\.\s*$/.test(cp.title || "")) {
        fail(`enterprise ${section}: empty chapter subtitle ${cp.path}`);
      }
    }
    console.log(
      `OK enterprise ${section}: ${chapterPages.length || "—"} chapters, ${pages.length} pages, ${dieu.size} điều`
    );
  }
}

for (const prefix of REGIME_SCAN) {
  const pages = loadPages(prefix);
  const chPages = pages.filter((p) => /chuong-\d+\/?$/.test(p.path));
  for (const p of chPages) {
    if (duplicateChapterHeading(p.contentHtml || "")) fail(`${p.path}: duplicated chapter heading`);
    if (/\bChương\s+[IVXLC]+\s+-\s+[A-ZÀ-Ỵ]/.test(p.title || "")) {
      fail(`${p.path}: title uses Title Case dash form`);
    }
    if (!/^Chương\s+[IVXLC]+\./.test(p.title || "")) {
      fail(`${p.path}: title should use Chương Roman. sentence case`);
    }
    if (/\s(?:Và|Kế Toán|Kiểm Toán|Tổ Chức)\b/.test(p.title || "")) {
      fail(`${p.path}: title uses odd Title Case`);
    }
  }
  const allHtml = pages.map((p) => p.contentHtml || "").join("\n");
  const ocr = findOcrGarbage(allHtml);
  if (ocr.length) fail(`regime ${prefix}: OCR patterns ${ocr.join(", ")}`);
  else console.log(`OK regime ${prefix}: ${pages.length} pages, no OCR hits`);
}

if (failures) {
  process.exit(1);
}
console.log("verify-law-quality: all checks passed");