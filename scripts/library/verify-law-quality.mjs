#!/usr/bin/env node
/**
 * OCR heuristics + điều/chapter counts for batch C laws.
 */
import { readFileSync, readdirSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import {
  OFFICIAL_DIEU_COUNTS,
  findOcrGarbage,
  countArticlesInHtml,
  LUAT_88_CHAPTERS,
  LUAT_67_CHAPTERS,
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

for (const prefix of REGIME_SCAN) {
  const pages = loadPages(prefix);
  const allHtml = pages.map((p) => p.contentHtml || "").join("\n");
  const ocr = findOcrGarbage(allHtml);
  if (ocr.length) fail(`regime ${prefix}: OCR patterns ${ocr.join(", ")}`);
  else console.log(`OK regime ${prefix}: ${pages.length} pages, no OCR hits`);
}

if (failures) {
  process.exit(1);
}
console.log("verify-law-quality: all checks passed");