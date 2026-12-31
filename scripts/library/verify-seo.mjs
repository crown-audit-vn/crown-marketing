#!/usr/bin/env node
/**
 * SEO metadata QA on dataset (titles/descriptions) and built HTML.
 */
import { readFileSync, readdirSync, writeFileSync } from "node:fs";
import { join, relative, dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { metadataDefects, pageDescription, pageTitle, titleMain } from "./seo.mjs";

const __dirname = dirname(fileURLToPath(import.meta.url));
const root = resolve(__dirname, "..", "..");
const DATA = join(root, "data", "library", "pages");
const OUT = join(root, "sites", "library");

const errors = [];
const titles = new Map();
const descs = new Map();
const dumpLines = [];

for (const f of readdirSync(DATA).filter((x) => x.endsWith(".json"))) {
  const page = JSON.parse(readFileSync(join(DATA, f), "utf8"));
  const title = pageTitle(page);
  const desc = pageDescription(page);
  const main = titleMain(page);
  titles.set(title, (titles.get(title) || 0) + 1);
  descs.set(desc, (descs.get(desc) || 0) + 1);
  dumpLines.push(`${page.path}\t${title}\t${desc}`);
  if (desc.replace(/[.!?…]+$/, "").trim() === main.trim()) {
    errors.push({ path: page.path, kind: "desc-equals-title", title: main, desc });
  }
  const defects = metadataDefects(page);
  for (const d of defects) {
    errors.push({ path: page.path, kind: d, title, desc: desc.slice(0, 120) });
  }
}

dumpLines.sort((a, b) => a.localeCompare(b, "vi"));
const dumpPath = join(root, "scripts/library/.seo-metadata-dump.tsv");
writeFileSync(dumpPath, `${dumpLines.join("\n")}\n`, "utf8");
console.log(`Wrote metadata dump: ${dumpLines.length} rows → ${dumpPath}`);

function walkHtml(dir, fn) {
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    const p = join(dir, e.name);
    if (e.isDirectory()) walkHtml(p, fn);
    else if (e.name.endsWith(".html")) fn(p);
  }
}

walkHtml(OUT, (file) => {
  const html = readFileSync(file, "utf8");
  const rel = relative(OUT, file);
  for (const m of html.matchAll(/<span class="lbl">([^<]*)</g)) {
    const lbl = m[1];
    if (lbl.includes("<") || /&lt;a/i.test(lbl)) {
      errors.push({ path: rel, kind: "tree-label-html-leak", title: lbl.slice(0, 80) });
      break;
    }
  }
  for (const m of html.matchAll(/\btitle="([^"]*)"/g)) {
    if (m[1].includes("Điều") && /&lt;a/i.test(m[1])) {
      errors.push({ path: rel, kind: "tree-title-html-leak", title: m[1].slice(0, 80) });
      break;
    }
  }
  const h1s = [...html.matchAll(/<h1[\s>][\s\S]*?<\/h1>/gi)];
  if (h1s.length !== 1 && rel !== "404.html") {
    errors.push({ path: rel, kind: "h1-count", title: String(h1s.length) });
  }
  if (html.includes('"@type":"FAQPage"')) errors.push({ path: rel, kind: "faq-schema" });
  if (rel === "404.html" && html.includes('rel="canonical"')) {
    errors.push({ path: rel, kind: "404-canonical" });
  }
  if (html.includes("vanban.chinhphu.vn/") && html.includes("Cổng Văn bản quy phạm")) {
    errors.push({ path: rel, kind: "generic-official-portal" });
  }
});

const dupTitles = [...titles.entries()].filter(([, n]) => n > 1);
const dupDescs = [...descs.entries()].filter(([, n]) => n > 1);

console.log(`Dataset pages: ${titles.size}`);
console.log(`Duplicate titles: ${dupTitles.length}`);
console.log(`Duplicate descriptions: ${dupDescs.length}`);
if (dupTitles.length) {
  for (const [t, n] of dupTitles.slice(0, 10)) console.log(`  dup title x${n}: ${t}`);
  for (const [t, n] of dupTitles) {
    errors.push({ path: "(dataset)", kind: "dup-title", title: t, count: n });
  }
}
if (dupDescs.length) {
  for (const [d, n] of dupDescs.slice(0, 10)) console.log(`  dup desc x${n}: ${d.slice(0, 80)}...`);
  for (const [d, n] of dupDescs) {
    errors.push({ path: "(dataset)", kind: "dup-description", desc: d.slice(0, 120), count: n });
  }
}

const beforeDefs = errors.length;
if (errors.length) {
  console.error(`SEO verify: ${errors.length} issue(s)`);
  for (const e of errors.slice(0, 50)) console.error(" ", e);
  process.exit(1);
}
console.log("SEO verify: OK");
void beforeDefs;