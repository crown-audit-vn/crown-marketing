#!/usr/bin/env node
/** Print official vs site counts for all batch-D tax documents. */
import { readFileSync, readdirSync, existsSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { countArticlesInHtml } from "./legal-plain-text.mjs";

const __dirname = dirname(fileURLToPath(import.meta.url));
const root = join(__dirname, "..", "..");
const PAGES = join(root, "data", "library", "pages");
const OFFICIAL = JSON.parse(readFileSync(join(root, "data/library/tax-official-counts.json"), "utf8"));
const VERIFY_EXTRA = existsSync(join(root, "data/library/.tax-verify-counts.json"))
  ? JSON.parse(readFileSync(join(root, "data/library/.tax-verify-counts.json"), "utf8"))
  : {};

function load(prefix) {
  const filePrefix = prefix.replace(/^\//, "").replace(/\/$/, "").replace(/\//g, "__");
  return readdirSync(PAGES)
    .filter((f) => f.startsWith(filePrefix) && f.endsWith(".json"))
    .map((f) => JSON.parse(readFileSync(join(PAGES, f), "utf8")));
}

console.log("| Section | Document | Official điều | Site điều | Ch. (off/site) | PL (off/site) | Match | sourceUrl |");
console.log("|---|---|---:|---:|---|---|---|---|");

const sections = Object.keys(OFFICIAL).sort((a, b) => a.localeCompare(b));
for (const section of sections) {
  const o = OFFICIAL[section];
  const v = VERIFY_EXTRA[section] || {};
  const prefix = v.prefix || "";
  const pages = prefix ? load(prefix) : [];
  const chapterPages = pages.filter((p) => /chuong-[ivx0-9]+\/?$/i.test(p.path));
  const noiDung = pages.find((p) => p.path === `${prefix}noi-dung/`);
  const bodyHtml = chapterPages.length
    ? chapterPages.map((p) => p.contentHtml || "").join("\n")
    : noiDung?.contentHtml ||
      pages.find((p) => p.path === prefix)?.contentHtml ||
      "";
  const dieu = new Set(countArticlesInHtml(bodyHtml)).size;
  const pl = pages.filter((p) => /\/phu-luc-\d+\/?$/.test(p.path)).length;
  const match =
    dieu === o.expectedDieu &&
    (o.chapters == null || chapterPages.length === o.chapters) &&
    (o.phuLuc == null || pl === o.phuLuc)
      ? "✓"
      : "✗";
  const title = (v.prefix || section).split("/").filter(Boolean).slice(-1)[0] || section;
  console.log(
    `| ${section} | ${title} | ${o.expectedDieu} | ${dieu} | ${o.chapters ?? "—"}/${chapterPages.length} | ${o.phuLuc ?? "—"}/${pl} | ${match} | ${o.sourceUrl || ""} |`
  );
}