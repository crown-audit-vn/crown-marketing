#!/usr/bin/env node
/** Verify every internal href in data/library page JSON resolves to a page + anchor. */
import { readFileSync, readdirSync } from "node:fs";
import { join, resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const DATA = join(resolve(dirname(fileURLToPath(import.meta.url)), "../.."), "data", "library");
const LIB = join(resolve(dirname(fileURLToPath(import.meta.url)), "../.."), "sites", "library");

/** @type {Set<string>} */
const paths = new Set();
/** @type {Map<string, Set<string>>} */
const ids = new Map();

function walkHtml(dir, rel = "") {
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    const p = join(dir, e.name);
    const r = rel ? `${rel}/${e.name}` : e.name;
    if (e.isDirectory()) walkHtml(p, r);
    else if (e.name === "index.html") {
      const urlPath = rel ? `/${rel.replace(/\\/g, "/")}/` : "/";
      paths.add(urlPath);
      const html = readFileSync(p, "utf8");
      const s = new Set();
      for (const m of html.matchAll(/\bid="([^"]+)"/g)) s.add(m[1]);
      ids.set(urlPath, s);
    }
  }
}
walkHtml(LIB);

const errors = [];
const pagesDir = join(DATA, "pages");
for (const f of readdirSync(pagesDir)) {
  if (!f.endsWith(".json")) continue;
  const page = JSON.parse(readFileSync(join(pagesDir, f), "utf8"));
  const html = page.contentHtml || "";
  for (const m of html.matchAll(/href="([^"]+)"/g)) {
    const href = m[1];
    if (!href.startsWith("/") || href.startsWith("//")) continue;
    const [pathPart, hash] = href.split("#");
    let path = pathPart;
    if (!path.endsWith("/")) path += "/";
    if (path.startsWith("/images") || path.startsWith("/assets")) continue;
    if (!paths.has(path)) {
      errors.push({ page: page.path, href, detail: "missing page" });
      continue;
    }
    if (hash && !ids.get(path)?.has(hash)) {
      errors.push({ page: page.path, href, detail: `missing anchor ${hash}` });
    }
  }
}

console.log(`Dataset link errors: ${errors.length}`);
if (errors.length) {
  errors.slice(0, 30).forEach((e) => console.error(e));
  process.exit(1);
}
console.log("✓ Dataset internal links OK");