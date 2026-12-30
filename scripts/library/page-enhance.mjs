/**
 * HTML transforms for library pages (titles, h1, TOC depth, glossary repair).
 */
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { esc, escAttr } from "./escape.mjs";

const __dirname = dirname(fileURLToPath(import.meta.url));
const DATA = join(__dirname, "..", "..", "data", "library");

const GLOSSARY_REPAIR = [
  { termId: "bat-dong-san-dau-tu", pageFile: "ke-toan__chuan-muc-ke-toan__vas-05", anchor: "tn-bat-dong-san-dau-tu" },
  { termId: "chenh-lech-tam-thoi", pageFile: "ke-toan__chuan-muc-ke-toan__vas-17", anchor: "tn-chenh-lech-tam-thoi" },
  { termId: "bang-chung-kiem-toan", pageFile: "kiem-toan__chuan-muc-kiem-toan__vsa-200", anchor: "tn-bang-chung-kiem-toan" },
  { termId: "rui-ro-co-sai-sot-trong-yeu", pageFile: "kiem-toan__chuan-muc-kiem-toan__vsa-200", anchor: "tn-rui-ro-co-sai-sot-trong-yeu" },
];

function stripTags(html) {
  return (html || "")
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<\/p>/gi, "\n")
    .replace(/<[^>]+>/g, "")
    .replace(/&nbsp;/g, " ")
    .replace(/\s+\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .replace(/[ \t]+/g, " ")
    .trim();
}

/**
 * Extract one glossary term’s definition prose from a standard page (plain text).
 */
export function extractGlossaryDefinitionFromStandard(contentHtml, anchorId) {
  const idx = contentHtml.indexOf(`id="${anchorId}"`);
  if (idx < 0) return null;
  let chunk = contentHtml.slice(idx);
  const end = chunk.search(/<h3[^>]*id="muc-[^"]*"/i);
  if (end > 0) chunk = chunk.slice(0, end);
  chunk = chunk.replace(/^[^>]*>/, "");
  let text = stripTags(chunk);
  const firstColon = text.indexOf(":");
  if (firstColon >= 0) text = text.slice(firstColon + 1).trim();
  const nextTerm = text.search(
    /(?:^|\s)(?:\([a-z]\)\s*)?[A-ZĐÂĂÊÔƠƯ0-9][A-Za-zÀ-ỹĐđ\s]{3,40}:\s/
  );
  if (nextTerm > 40) text = text.slice(0, nextTerm).trim();
  return text || null;
}

/** Patch truncated glossary definitions in dataset JSON (idempotent). */
export function repairGlossaryDataset(pagesByPath) {
  const termsPath = join(DATA, "glossary", "terms.json");
  const glossary = JSON.parse(readFileSync(termsPath, "utf8"));
  const glossaryPages = [
    pagesByPath.get("/ke-toan/thuat-ngu/"),
    pagesByPath.get("/kiem-toan/thuat-ngu/"),
  ].filter(Boolean);

  for (const spec of GLOSSARY_REPAIR) {
    const page = JSON.parse(readFileSync(join(DATA, "pages", `${spec.pageFile}.json`), "utf8"));
    const def = extractGlossaryDefinitionFromStandard(page.contentHtml || "", spec.anchor);
    if (!def) continue;

    const gt = glossary.terms[spec.termId];
    if (gt?.definitions?.[0]) gt.definitions[0].definition = def;

    for (const gp of glossaryPages) {
      const t = gp.terms?.find((x) => x.id === spec.termId);
      if (t?.definitions?.[0]) t.definitions[0].definition = def;
    }
  }

  writeFileSync(termsPath, JSON.stringify(glossary, null, 1) + "\n");
  for (const gp of glossaryPages) {
    const id = gp.id;
    writeFileSync(join(DATA, "pages", `${id}.json`), JSON.stringify(gp, null, 1) + "\n");
    pagesByPath.set(gp.path, gp);
  }
}

const STD_TITLE_SPANS =
  /<span id="(muc-[^"]+)">([\s\S]*?)<\/span>(\s*<span id="(muc-[^"]+)">([\s\S]*?)<\/span>)*/;

function wrapStandardTitleSpans(html) {
  if (!html?.includes('id="muc-')) return html;
  const m = html.match(
    /^((?:<span id="muc-[^"]+">[\s\S]*?<\/span>\s*)+)([\s\S]*)$/i
  );
  if (!m) return html;
  const spans = m[1].replace(
    /<span id="(muc-[^"]+)">([\s\S]*?)<\/span>/gi,
    (_, id, text) =>
      `<span class="doc-title-line" id="${id}">${text.trim()}</span>`
  );
  return `<h1 class="doc-title doc-page-title">${spans}</h1>${m[2]}`;
}

function promoteAccountH1(html) {
  return html.replace(
    /^<p><strong>(TÀI KHOẢN[^<]+)<\/strong><\/p>/i,
    `<h1 class="doc-page-title">$1</h1>`
  );
}

function promoteLegalH1(html, page) {
  if (/<h1[\s>]/i.test(html)) return html;
  if (page.docType === "standard" && html.includes('class="doc-title"')) return html;
  if (page.docType === "account") return promoteAccountH1(html);
  if (page.docType === "bctc") {
    return html.replace(
      /<p><strong>(BÁO CÁO[^<]{0,120})<\/strong><\/p>/i,
      `<h1 class="doc-page-title">$1</h1>`
    );
  }
  if (page.docType === "legal_full") {
    const h2 = html.match(/<h2[^>]*id="[^"]*"[^>]*>([\s\S]*?)<\/h2>/i);
    if (h2) {
      const text = h2[1].replace(/<[^>]+>/g, "").trim();
      if (text.length < 120) {
        return html.replace(h2[0], `<h1 class="doc-page-title">${h2[1]}</h1>`);
      }
    }
    if (page.title) {
      return `<h1 class="doc-page-title">${esc(page.title)}</h1>\n${html}`;
    }
  }
  if (page.docType === "voucher" || page.docType === "book") {
    const h2 = html.match(/<h2>([^<]+)<\/h2>/);
    if (h2) return html.replace(h2[0], `<h1 class="doc-page-title">${esc(h2[1])}</h1>`);
  }
  return html;
}

export function enhanceReadingBody(html, page) {
  if (!html || page.path === "/") return html;
  let out = html;
  if (page.docType === "standard") out = wrapStandardTitleSpans(out);
  out = promoteLegalH1(out, page);
  return out;
}

export function buildTocAnchors(toc) {
  return toc
    .map((t) => {
      const depth = Math.max(0, (t.depth || 2) - 2);
      return `<a class="ontoc-depth-${depth}" href="#${escAttr(t.id)}">${esc(t.text)}</a>`;
    })
    .join("");
}

export function formatIsoDateVi(iso) {
  if (!iso || !/^\d{4}-\d{2}-\d{2}$/.test(iso)) return iso || "";
  const [y, m, d] = iso.split("-");
  return `${d}/${m}/${y}`;
}