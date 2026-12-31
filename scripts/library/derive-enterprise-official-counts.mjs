#!/usr/bin/env node
import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import {
  normalizePlainLawText,
  splitChaptersPlainNormalized,
  splitPhuLucPlain,
  extractPlainChapterSubtitle,
  isStructuralDieuLine,
} from "./legal-plain-text.mjs";

const root = join(dirname(fileURLToPath(import.meta.url)), "..", "..");
const REG = JSON.parse(
  readFileSync(join(root, "data/library/enterprise-official-registry.json"), "utf8")
);
const SPECS_PATH = join(root, "data/library/enterprise-chapter-dieu-specs.json");
const SPECS = existsSync(SPECS_PATH) ? JSON.parse(readFileSync(SPECS_PATH, "utf8")) : {};
const PLAIN_DIR = join(root, "data/library/sources/enterprise-batch-e");
const COUNTS_PATH = join(root, "data/library/enterprise-official-counts.json");
const SOURCES_PATH = join(root, "data/library/enterprise-official-sources.json");

function countDieuOfficial(text) {
  const n = normalizePlainLawText(text);
  const nums = n
    .split("\n")
    .map((l) => l.trim())
    .filter((l) => isStructuralDieuLine(l))
    .map((l) => parseInt(l.match(/^Điều\s+(\d+)/)?.[1] || "", 10))
    .filter((x) => Number.isFinite(x));
  if (!nums.length) return 0;
  const max = Math.max(...nums);
  const uniq = new Set(nums);
  return max <= uniq.size + 3 ? max : uniq.size;
}

function inferRanges(text) {
  const normalized = normalizePlainLawText(text);
  const { body } = splitPhuLucPlain(normalized, { skipOcrFix: true });
  const chapters = splitChaptersPlainNormalized(body, [], { skipOcrFix: true });
  if (!chapters.length) return null;
  return chapters.map((ch) => {
    const nums = [...ch.text.matchAll(/^Điều\s+(\d+)\./gm)].map((m) => parseInt(m[1], 10));
    const from = nums.length ? Math.min(...nums) : 1;
    const to = nums.length ? Math.max(...nums) : from;
    const subtitle = extractPlainChapterSubtitle(ch.text) || ch.title.replace(/^Chương\s+[IVXLCDM]+\.\s*/i, "");
    return { roman: ch.roman, title: subtitle.trim(), from, to };
  });
}

function metricsForPlain(text) {
  const normalized = normalizePlainLawText(text);
  const expectedDieu = countDieuOfficial(normalized);
  const { body, phuLuc } = splitPhuLucPlain(normalized, { skipOcrFix: true });
  const chapters = splitChaptersPlainNormalized(body, [], { skipOcrFix: true }).length;
  return { expectedDieu, chapters, phuLuc: phuLuc.length };
}

const counts = {};
let specDirty = false;
for (const [section, reg] of Object.entries(REG)) {
  const plainPath = join(PLAIN_DIR, `${section}.plain.txt`);
  if (!existsSync(plainPath)) {
    console.error("SKIP", section, "no plain");
    process.exit(1);
  }
  const text = readFileSync(plainPath, "utf8");
  const m = metricsForPlain(text);
  counts[section] = {
    expectedDieu: m.expectedDieu,
    chapters: m.chapters,
    ...(m.phuLuc ? { phuLuc: m.phuLuc } : {}),
    sourceUrl: reg.sourceUrl,
  };
  const ranges = inferRanges(text);
  if (ranges?.length) {
    const next = { expectedDieu: m.expectedDieu, ranges, ...(m.phuLuc ? { phuLuc: m.phuLuc } : {}) };
    const prev = SPECS[section];
    if (!prev || JSON.stringify(prev) !== JSON.stringify(next)) {
      SPECS[section] = next;
      specDirty = true;
    }
  }
  console.log("derive", section, m, ranges?.length ? `${ranges.length} chapter ranges` : "");
}

writeFileSync(COUNTS_PATH, JSON.stringify(counts, null, 2) + "\n");
if (specDirty) writeFileSync(SPECS_PATH, JSON.stringify(SPECS, null, 2) + "\n");

const sources = JSON.parse(readFileSync(SOURCES_PATH, "utf8"));
for (const [section, reg] of Object.entries(REG)) {
  sources[section] = { ...sources[section], sourceUrl: reg.sourceUrl, documentNumber: reg.documentNumber };
}
writeFileSync(SOURCES_PATH, JSON.stringify(sources, null, 2) + "\n");
console.log("derive-enterprise-official-counts: wrote", Object.keys(counts).length, "entries");