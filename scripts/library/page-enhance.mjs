/**
 * HTML transforms for library pages (titles, h1, TOC depth, glossary repair).
 */
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { esc, escAttr } from "./escape.mjs";
import { formDistinguishingLine, linkFirstGlossaryTerms, uiPageHeading } from "./seo.mjs";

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

function wrapStandardTitleSpans(html, page) {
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
  const ui = esc(uiPageHeading(page));
  return `<h1 class="doc-page-title">${ui}</h1><p class="legal-doc-heading">${spans}</p>${m[2]}`;
}

function promoteAccountH1(html) {
  return html.replace(
    /^<p><strong>(TÀI KHOẢN[^<]+)<\/strong><\/p>/i,
    `<h1 class="doc-page-title">$1</h1>`
  );
}

function setUiH1(html, page) {
  const h = uiPageHeading(page);
  if (/<h1[\s>]/i.test(html)) {
    return html.replace(/<h1[^>]*>[\s\S]*?<\/h1>/i, `<h1 class="doc-page-title">${esc(h)}</h1>`);
  }
  return `<h1 class="doc-page-title">${esc(h)}</h1>\n${html}`;
}

function promoteLegalH1(html, page) {
  if (page.docType === "standard" && html.includes("doc-page-title")) return html;
  if (page.docType === "account") {
    if (page.path.includes("/nguyen-tac-")) return setUiH1(html, page);
    if (/<h1[\s>]/i.test(html)) return setUiH1(html, page);
    const promoted = promoteAccountH1(html);
    if (promoted !== html) return promoted;
    return setUiH1(html, page);
  }
  if (page.docType === "bctc") {
    let out = setUiH1(html, page);
    out = out.replace(
      /<p><strong>(BÁO CÁO[^<]{0,160})<\/strong><\/p>/i,
      '<p class="legal-form-banner"><strong>$1</strong></p>'
    );
    const note = formDistinguishingLine(page);
    if (note && !out.includes("form-note")) {
      out = out.replace(
        /(<h1 class="doc-page-title">[\s\S]*?<\/h1>)/i,
        `$1\n<p class="form-note muted">${esc(note)}</p>`
      );
    }
    return out;
  }
  if (page.docType === "legal_full") {
    let out = setUiH1(html, page);
    out = out.replace(/<h1([^>]*)>([\s\S]*?)<\/h1>/gi, (full, attrs, inner) => {
      if (/doc-page-title/.test(attrs)) return full;
      return `<h2${attrs}>${inner}</h2>`;
    });
    return out;
  }
  if (page.docType === "voucher" || page.docType === "book") {
    let out = setUiH1(html, page);
    const note = formDistinguishingLine(page);
    if (note && !out.includes("form-note")) {
      out = out.replace(
        /(<h1 class="doc-page-title">[\s\S]*?<\/h1>)/i,
        `$1\n<p class="form-note muted">${esc(note)}</p>`
      );
    }
    return out;
  }
  if (!/<h1[\s>]/i.test(html) && page.docType !== "crown_original" && page.docType !== "glossary") {
    return setUiH1(html, page);
  }
  return html;
}

export function enhanceReadingBody(html, page) {
  if (!html || page.path === "/") return html;
  let out = html;
  if (page.docType === "standard") out = wrapStandardTitleSpans(out, page);
  out = promoteLegalH1(out, page);
  out = linkFirstGlossaryTerms(out);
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