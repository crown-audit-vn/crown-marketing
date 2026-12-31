#!/usr/bin/env node
/** Gate IFRS Crown summary pages (batch F). */
import { readFileSync, existsSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { allIfrsEntries, IFRS_HUB } from "./ifrs-catalog.mjs";

const root = join(dirname(fileURLToPath(import.meta.url)), "..", "..");
const PAGES = join(root, "data/library/pages");

let fails = 0;
function fail(msg) {
  console.error("FAIL:", msg);
  fails++;
}

function load(path) {
  const id = path.replace(/^\//, "").replace(/\/$/, "").replace(/\//g, "__");
  const f = join(PAGES, `${id}.json`);
  if (!existsSync(f)) {
    fail(`missing page ${path}`);
    return null;
  }
  return JSON.parse(readFileSync(f, "utf8"));
}

const hub = load(IFRS_HUB);
if (hub) {
  if (!hub.contentHtml.includes("ifrs-crown-notice")) fail("hub missing crown notice");
  if (!hub.contentHtml.includes("ifrs-hub-table")) fail("hub missing table");
}

for (const entry of allIfrsEntries()) {
  const p = load(`${IFRS_HUB}${entry.slug}/`);
  if (!p) continue;
  if (!p.contentHtml.includes("ifrs-crown-notice")) fail(`${entry.slug}: missing notice`);
  if (!p.contentHtml.includes("ifrs.org")) fail(`${entry.slug}: missing ifrs.org link`);
  if (p.wordCount < 400) fail(`${entry.slug}: word count low (${p.wordCount})`);
  if (p.wordCount > 2000) fail(`${entry.slug}: word count high (${p.wordCount})`);
  const lower = p.contentHtml.toLowerCase();
  if (lower.includes("international accounting standards board") && lower.includes("paragraph")) {
    fail(`${entry.slug}: possible verbatim IFRS copy`);
  }
  if (entry.superseded && !p.contentHtml.includes("legal-superseded-notice")) {
    fail(`${entry.slug}: superseded without banner`);
  }
  for (const h2 of ["Mục tiêu", "Phạm vi", "So sánh với VAS"]) {
    if (!p.contentHtml.includes(h2)) fail(`${entry.slug}: missing section ${h2}`);
  }
}

if (fails) {
  console.error(`${fails} IFRS verify failure(s)`);
  process.exit(1);
}
console.log("verify-ifrs-summaries OK");