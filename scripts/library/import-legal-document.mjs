#!/usr/bin/env node
/**
 * Import one legal instrument from Drive batch 2 (plain text or DOCX).
 */
import { readFileSync, existsSync } from "node:fs";
import { extname } from "node:path";
import {
  pathToId,
  wc,
  writePage,
  mammothHtml,
  supersededBanner,
  consolidationNotice,
} from "./legal-import-common.mjs";
import {
  plainLawTextToHtml,
  splitChaptersPlainNormalized,
  normalizePlainLawText,
  countArticlesInHtml,
} from "./legal-plain-text.mjs";
import { importRegimeFromDocx } from "./import-regime-docx.mjs";
import { drivePath, resolveTaxSource, readTaxText } from "./drive-batch2-path.mjs";

/**
 * @typedef {object} LegalDocSpec
 * @property {string} prefix URL prefix ending in /
 * @property {string} section manifest section id
 * @property {string} title page title (root)
 * @property {string} source rel path under drive-batch2 (file or tax subpath)
 * @property {'docx'|'plain'|'auto'} [format]
 * @property {string} [taxRel] if set, source is under tax folder
 * @property {object} [metadata]
 * @property {boolean} [superseded]
 * @property {string} [replacedBy]
 * @property {string} [replacedByLabel]
 * @property {object} [consolidation] { base, baseHref, amending, amendingHref }
 * @property {string} [introHtml] extra html on root only
 * @property {number} [expectedDieu] for verify registration
 * @property {boolean} [extractForms] default true for docx regimes
 */

/**
 * @param {string} PAGES
 * @param {object[]} manifestSnippet
 * @param {LegalDocSpec} spec
 */
export async function importLegalDocument(PAGES, manifestSnippet, spec) {
  const {
    prefix,
    section,
    title,
    metadata = null,
    superseded = false,
    replacedBy,
    replacedByLabel,
    consolidation,
    introHtml = "",
    extractForms = true,
    expectedDieu,
  } = spec;

  let filePath;
  let format = spec.format || "auto";
  if (spec.taxRel) {
    filePath = resolveTaxSource(spec.taxRel);
    const ext = extname(filePath).toLowerCase();
    if (format === "auto") format = ext === ".docx" ? "docx" : "plain";
  } else {
    filePath = drivePath(spec.source);
    const ext = extname(filePath).toLowerCase();
    if (format === "auto") format = ext === ".docx" ? "docx" : "plain";
  }

  const banner = superseded
    ? supersededBanner(replacedBy || "/", replacedByLabel || "văn bản thay thế")
    : "";
  const notice = consolidation
    ? consolidationNotice(consolidation)
    : "";

  if (format === "docx" && existsSync(filePath) && extname(filePath).toLowerCase() === ".docx") {
    const rootPage = {
      title,
      metadata: {
        ...metadata,
        ...(superseded ? { status: "Hết hiệu lực", replacedBy } : {}),
      },
      contentHtml: notice + introHtml,
    };
    await importRegimeFromDocx({
      docxFile: filePath,
      prefix,
      section,
      rootPage,
      PAGES,
      manifestSnippet,
      extraRootHtml: notice + introHtml,
    });
    registerVerify(section, prefix, expectedDieu, manifestSnippet);
    return { format: "docx", filePath };
  }

  let text;
  if (spec.taxRel) {
    text = readTaxText(spec.taxRel).text;
  } else if (existsSync(filePath + ".txt")) {
    text = readFileSync(filePath + ".txt", "utf8");
  } else if (existsSync(filePath.replace(/\.(docx?|pdf)$/i, "") + ".txt")) {
    text = readFileSync(filePath.replace(/\.(docx?|pdf)$/i, "") + ".txt", "utf8");
  } else if (extname(filePath).toLowerCase() === ".txt") {
    text = readFileSync(filePath, "utf8");
  } else {
    const tryTxt = spec.taxRel ? readTaxText(spec.taxRel) : null;
    if (tryTxt) text = tryTxt.text;
    else throw new Error(`No plain text for ${spec.prefix}`);
  }

  const chapters = splitChaptersPlainNormalized(text);
  const meta = {
    ...metadata,
    ...(superseded ? { status: "Hết hiệu lực", replacedBy } : {}),
  };

  if (!chapters.length) {
    const html = notice + banner + plainLawTextToHtml(text);
    writePage(PAGES, {
      id: pathToId(prefix),
      path: prefix,
      section,
      docType: "legal_full",
      title,
      metadata: meta,
      contentHtml: html,
      wordCount: wc(html),
    });
    manifestSnippet.push({ path: prefix, docType: "legal_full", section });
    registerVerify(section, prefix, expectedDieu ?? new Set(countArticlesInHtml(html)).size, manifestSnippet);
    return { format: "plain", chapters: 0 };
  }

  const firstCh = chapters[0];
  const rootBody =
    notice +
    banner +
    introHtml +
    `<p><a href="${prefix}${firstCh.slug}/">Bắt đầu tại ${firstCh.pageTitle.split("\n")[0]} →</a></p>`;
  writePage(PAGES, {
    id: pathToId(prefix),
    path: prefix,
    section,
    docType: "legal_full",
    title,
    metadata: meta,
    contentHtml: rootBody,
    wordCount: wc(rootBody),
  });
  manifestSnippet.push({ path: prefix, docType: "legal_full", section });

  for (const ch of chapters) {
    const chPath = `${prefix}${ch.slug}/`;
    const body = banner + plainLawTextToHtml(ch.text);
    const p = writePage(PAGES, {
      id: pathToId(chPath),
      path: chPath,
      section,
      docType: "legal_full",
      title: `${ch.pageTitle} — ${title.split("—")[0].trim()}`,
      metadata: superseded ? { status: "Hết hiệu lực", replacedBy } : null,
      contentHtml: body,
      wordCount: wc(body),
    });
    manifestSnippet.push({ path: chPath, title: p.title, docType: "legal_full" });
  }

  const allHtml = chapters.map((c) => plainLawTextToHtml(c.text)).join("\n");
  const dieu = new Set(countArticlesInHtml(allHtml)).size;
  registerVerify(section, prefix, expectedDieu ?? dieu, manifestSnippet, chapters.length);
  return { format: "plain", chapters: chapters.length, dieu };
}

/** @type {Map<string, { prefix: string, expectedDieu?: number, chapters?: number }>} */
export const VERIFY_REGISTRY = new Map();

function registerVerify(section, prefix, expectedDieu, _snippet, chapters) {
  VERIFY_REGISTRY.set(section, {
    prefix,
    expectedDieu,
    chapters,
  });
}

export function countDieuInPlain(text) {
  const n = normalizePlainLawText(text);
  const ids = new Set();
  for (const m of n.matchAll(/^Điều\s+(\d+[a-zA-Z]?)\./gm)) ids.add(m[1]);
  return ids.size;
}