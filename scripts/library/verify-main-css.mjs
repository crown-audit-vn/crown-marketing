#!/usr/bin/env node
/** Fail if Crown-specific main-column classes have no rules in library.css */
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = join(__dirname, "../..");
const LIB_CSS = join(ROOT, "sites/library/assets/library.css");
const STATIC_CSS = join(__dirname, "static/crown-main-components.css");

const REQUIRED = [
  "hub-list",
  "hub-list-row",
  "hub-list-badge",
  "hub-card",
  "crown-block",
  "doc-nav",
  "hub-list-stack",
  "compare-table",
  "faq",
  "lib-tabs",
  "coa-card",
  "tt99-muc-luc",
  "muc-luc-grid",
  "outline-tree",
  "term-popover",
  "account-quick",
  "ontoc",
  "glossary-page-head",
];

function walk(dir, acc = []) {
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    const p = join(dir, e.name);
    if (e.isDirectory()) walk(p, acc);
    else if (e.name.endsWith(".html")) acc.push(p);
  }
  return acc;
}

function hasRule(css, cls) {
  return new RegExp(`\\.${cls.replace(/-/g, "\\-")}\\b`).test(css);
}

const cssPath = existsSync(LIB_CSS) ? LIB_CSS : join(__dirname, "static/library.css");
let css = readFileSync(cssPath, "utf8");
if (!css.includes("Crown main components") && existsSync(STATIC_CSS)) {
  css += readFileSync(STATIC_CSS, "utf8");
}

const missing = REQUIRED.filter((c) => !hasRule(css, c));
if (missing.length) {
  console.error("Missing CSS rules for required main components:");
  missing.forEach((c) => console.error(" ", c));
  process.exit(1);
}

const htmlFiles = walk(join(ROOT, "sites/library"));
const inMain = new Set();
const mainRe = /<main[^>]*>([\s\S]*?)<\/main>/gi;
for (const f of htmlFiles) {
  const html = readFileSync(f, "utf8");
  let m;
  while ((m = mainRe.exec(html))) {
    for (const c of m[1].matchAll(/class="([^"]+)"/g)) {
      for (const tok of c[1].split(/\s+/)) {
        if (tok) inMain.add(tok);
      }
    }
  }
}

const optionalMissing = [...inMain].filter((c) => !hasRule(css, c)).sort();
const critical = optionalMissing.filter((c) =>
  /^(hub-|crown-|doc-nav|compare-|coa-|bctc-hub|muc-luc|tt99-|outline-|faq|lib-tab|account-quick|glossary-|tk-prev|chapter-jump|legal-verbatim)/.test(
    c
  )
);

if (critical.length) {
  console.error("Unstyled critical <main> classes:");
  critical.forEach((c) => console.error(" ", c));
  process.exit(1);
}

console.log(
  `main-css ok: ${REQUIRED.length} required rules, ${inMain.size} unique <main> classes (${optionalMissing.length} without direct rule)`
);