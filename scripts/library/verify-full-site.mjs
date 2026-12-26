#!/usr/bin/env node
/**
 * Full-site link, asset, and anchor verification for sites/library.
 * Usage: node scripts/library/verify-full-site.mjs [baseUrl default http://127.0.0.1:5008]
 */
import { readFileSync, readdirSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const root = resolve(__dirname, "../..");
const LIB = join(root, "sites", "library");
const base = (process.argv[2] || "http://127.0.0.1:5008").replace(/\/$/, "");

/** @type {Set<string>} */
const pagePaths = new Set();
/** @type {Map<string, Set<string>>} path -> anchor ids */
const anchorsByPath = new Map();

function walkHtml(dir, rel = "") {
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    const p = join(dir, e.name);
    const r = rel ? `${rel}/${e.name}` : e.name;
    if (e.isDirectory()) walkHtml(p, r);
    else if (e.name === "index.html") {
      const urlPath = rel ? `/${rel.replace(/\\/g, "/")}/` : "/";
      pagePaths.add(urlPath);
      const html = readFileSync(p, "utf8");
      const ids = new Set();
      for (const m of html.matchAll(/\bid="([^"]+)"/g)) ids.add(m[1]);
      anchorsByPath.set(urlPath, ids);
    }
  }
}

walkHtml(LIB);

/** @type {{ type: string, from: string, target: string, detail: string }[]} */
const errors = [];
/** @type {Set<string>} */
const fetched = new Set();

async function fetchOk(url, from, type) {
  if (fetched.has(url)) return true;
  try {
    const res = await fetch(url, { redirect: "follow" });
    fetched.add(url);
    if (!res.ok) {
      errors.push({ type, from, target: url, detail: `HTTP ${res.status}` });
      return false;
    }
    return true;
  } catch (e) {
    errors.push({ type, from, target: url, detail: String(e.message || e) });
    return false;
  }
}

function resolveInternal(href, fromPath) {
  if (!href || href.startsWith("http") || href.startsWith("mailto:") || href.startsWith("#")) return null;
  if (href.startsWith("//")) return null;
  const [pathPart, hash] = href.split("#");
  let path = pathPart || fromPath;
  if (path.startsWith("/")) {
    if (!path.endsWith("/") && !path.includes(".")) path += "/";
    return { path, hash };
  }
  const baseDir = fromPath === "/" ? "/" : fromPath;
  const parts = baseDir.split("/").filter(Boolean);
  const relParts = path.split("/");
  for (const seg of relParts) {
    if (seg === "..") parts.pop();
    else if (seg !== ".") parts.push(seg);
  }
  let out = "/" + parts.join("/");
  if (!out.endsWith("/") && !out.match(/\.\w+$/)) out += "/";
  return { path: out === "/" ? "/" : out, hash };
}

async function checkPage(path) {
  const url = base + (path === "/" ? "/" : path);
  const res = await fetch(url);
  if (!res.ok) {
    errors.push({ type: "page", from: path, target: url, detail: `HTTP ${res.status}` });
    return "";
  }
  return res.text();
}

function collectFromHtml(html, fromPath) {
  const tasks = [];
  for (const m of html.matchAll(/<a\s[^>]*href="([^"]+)"/gi)) {
    const href = m[1];
    if (href.startsWith("http") && !href.includes("library.crown.com.vn") && !href.startsWith(base)) continue;
    const int = resolveInternal(href.replace(base, ""), fromPath);
    if (int) {
      if (!pagePaths.has(int.path) && !int.path.startsWith("/assets") && !int.path.startsWith("/images")) {
        if (!int.path.match(/\.(json|css|js|png|jpg|ico)$/)) {
          errors.push({ type: "link", from: fromPath, target: href, detail: `unknown path ${int.path}` });
        }
      }
      if (int.hash) {
        const ids = anchorsByPath.get(int.path);
        if (ids && !ids.has(int.hash)) {
          errors.push({ type: "anchor", from: fromPath, target: href, detail: `missing id #${int.hash} on ${int.path}` });
        }
      }
    }
  }
  for (const attr of ["src", "href"]) {
    const re = new RegExp(`<(?:img|link|script)[^>]*\\s${attr}="([^"]+)"`, "gi");
    for (const m of html.matchAll(re)) {
      let href = m[1];
      if (href.startsWith("data:") || href.startsWith("https://fonts.")) continue;
      if (href.startsWith("http") && !href.startsWith(base)) continue;
      if (href.startsWith("/")) {
        tasks.push({ url: base + href, from: fromPath, type: attr });
      }
    }
  }
  return tasks;
}

async function main() {
  console.log(`Pages in sitemap: ${pagePaths.size}`);
  console.log(`Base URL: ${base}\n`);

  for (const p of [...pagePaths].sort()) {
    const html = await checkPage(p);
    if (!html) continue;
    const tasks = collectFromHtml(html, p);
    for (const t of tasks) await fetchOk(t.url, t.from, t.type);
  }

  // sitemap locs
  const sm = readFileSync(join(LIB, "sitemap.xml"), "utf8");
  for (const m of sm.matchAll(/<loc>([^<]+)<\/loc>/g)) {
    const loc = m[1].replace("https://library.crown.com.vn", base);
    await fetchOk(loc, "sitemap.xml", "sitemap");
  }

  // search bundles referenced in glossary-boot
  const boot = readFileSync(join(LIB, "assets", "glossary-boot.js"), "utf8");
  const manifest = boot.match(/searchManifest=(\{[\s\S]*?\});/)?.[1];
  if (manifest) {
    const { sections } = JSON.parse(manifest);
    for (const s of sections) {
      await fetchOk(`${base}/assets/search/${s.id}.json`, "search", "search-json");
    }
  }

  console.log(`Fetched ${fetched.size} unique URLs`);
  console.log(`Errors: ${errors.length}`);
  if (errors.length) {
    for (const e of errors.slice(0, 50)) {
      console.error(`  [${e.type}] ${e.from} → ${e.target} (${e.detail})`);
    }
    if (errors.length > 50) console.error(`  … +${errors.length - 50} more`);
    process.exit(1);
  }
  console.log("✓ Full-site verify PASS");
}

main();