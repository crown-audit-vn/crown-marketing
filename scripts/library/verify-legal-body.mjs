#!/usr/bin/env node
/** Legal verbatim: built page plain text must retain dataset contentHtml plain text. */
import { readFileSync, readdirSync } from "node:fs";
import { join, resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const root = resolve(__dirname, "..", "..");
const DATA = join(root, "data", "library", "pages");
const OUT = join(root, "sites", "library");

function plain(html) {
  return (html || "")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function extractBalancedDiv(html, className) {
  const open = `<div class="${className}">`;
  const i = html.indexOf(open);
  if (i < 0) return null;
  let pos = i + open.length;
  let depth = 1;
  while (pos < html.length && depth > 0) {
    const nextOpen = html.indexOf("<div", pos);
    const nextClose = html.indexOf("</div>", pos);
    if (nextClose < 0) break;
    if (nextOpen >= 0 && nextOpen < nextClose) {
      depth += 1;
      pos = nextOpen + 4;
    } else {
      depth -= 1;
      pos = nextClose + 6;
    }
  }
  return html.slice(i + open.length, pos - 6);
}

function extractReadingInner(html, page) {
  const topVerbatim = extractBalancedDiv(html, "legal-verbatim");
  let inner = topVerbatim;
  if (!inner) {
    inner = html.match(/<article class="reading">([\s\S]*?)<\/article>/is)?.[1] || "";
  }
  inner = inner.replace(/<details class="chapter-jump-wrap">[\s\S]*?<\/details>/gi, "");
  inner = inner.replace(/<nav class="appendix-index[\s\S]*?<\/nav>/gi, "");
  inner = inner.replace(/<aside class="official-sources[\s\S]*?<\/aside>/gi, "");
  inner = inner.replace(/<section class="related-block seo-related[\s\S]*?<\/section>/gi, "");
  return inner;
}

const fails = [];
let checked = 0;

for (const f of readdirSync(DATA).filter((x) => x.endsWith(".json"))) {
  const page = JSON.parse(readFileSync(join(DATA, f), "utf8"));
  if (!page.contentHtml || page.docType === "crown_original" || page.docType === "glossary") continue;
  if (page.id?.includes("chuyen-doi-ma-so")) continue;
  const outFile =
    page.path === "/"
      ? join(OUT, "index.html")
      : join(OUT, page.path.replace(/^\//, "").replace(/\/$/, ""), "index.html");
  let built;
  try {
    built = readFileSync(outFile, "utf8");
  } catch {
    continue;
  }
  const sourcePlain = plain(page.contentHtml);
  if (sourcePlain.length < 40) continue;
  const builtPlain = plain(extractReadingInner(built, page));
  const ratio = builtPlain.length / sourcePlain.length;
  const anchor = sourcePlain.slice(20, 120);
  if (ratio < 0.97 || !builtPlain.includes(anchor)) {
    fails.push({ path: page.path, ratio: ratio.toFixed(3) });
  }
  checked++;
}

if (fails.length) {
  console.error(`Legal body verify: ${fails.length} failures (showing 15)`);
  for (const x of fails.slice(0, 15)) console.error(x);
  process.exit(1);
}
console.log(`Legal body verify: ${checked} pages OK`);