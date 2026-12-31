#!/usr/bin/env node
/**
 * Import one legal instrument from Drive batch 2 (plain text or DOCX).
 */
import { readFileSync, existsSync } from "node:fs";
import { extname, join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import {
  pathToId,
  wc,
  writePage,
  supersededBanner,
  consolidationNotice,
} from "./legal-import-common.mjs";
import { countArticlesInHtml } from "./legal-plain-text.mjs";
import {
  drivePath,
  resolveTaxSource,
  readTaxText,
  readEnterpriseText,
  resolveEnterpriseSource,
  ENTERPRISE_DN,
  ENTERPRISE_DT,
} from "./drive-batch2-path.mjs";
import { importTaxFromDocx, importTaxPlainPages } from "./tax-legal-import.mjs";
import { fixTaxOcrPlain, normalizePlainLawText } from "./legal-plain-text.mjs";

/**
 * @typedef {object} LegalDocSpec
 * @property {string} prefix URL prefix ending in /
 * @property {string} section manifest section id
 * @property {string} title page title (root)
 * @property {string} source rel path under drive-batch2 (file or tax subpath)
 * @property {'docx'|'plain'|'auto'} [format]
 * @property {string} [taxRel] if set, source is under tax folder
 * @property {string} [enterpriseRel] filename under drive-batch2 DN or DT folder
 * @property {'dn'|'dt'} [enterpriseFolder] with enterpriseRel
 * @property {object} [metadata]
 * @property {boolean} [superseded]
 * @property {string} [replacedBy]
 * @property {string} [replacedByLabel]
 * @property {object} [consolidation] { base, baseHref, amending, amendingHref }
 * @property {string} [introHtml] extra html on root only
 * @property {number} [expectedDieu] for verify registration
 * @property {number} [expectedChapters]
 * @property {number} [expectedPhuLuc]
 * @property {{ roman: string, title: string, from: number, to: number }[]} [chapterDieuRanges]
 */

/**
 * @param {string} PAGES
 * @param {object[]} manifestSnippet
 * @param {LegalDocSpec} spec
 */
/** Strip portal signature blocks only — never inject Điều text. */
function stripPortalBoilerplate(text) {
  let t = String(text || "");
  for (const re of [
    /^Ký bởi:[\s\S]*?(?=\nĐiều\s+1\.)/m,
    /^Người ký:[\s\S]*?(?=\n(?:Điều\s+1\.|Chương\s+[IVX\d]))/m,
  ]) {
    const next = t.replace(re, "").trim();
    if (next.length >= t.length * 0.45) t = next;
  }
  return t;
}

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
    expectedDieu,
    expectedChapters,
    expectedPhuLuc,
    chapterDieuRanges,
  } = spec;

  const rootDir = join(dirname(fileURLToPath(import.meta.url)), "..", "..");
  const enterprisePlainPathGuess = join(
    rootDir,
    "data/library/sources/enterprise-batch-e",
    `${section}.plain.txt`
  );
  const officialBatchDir =
    spec.enterpriseRel ||
    spec.sourcesBatch === "enterprise" ||
    existsSync(enterprisePlainPathGuess)
      ? join(rootDir, "data/library/sources/enterprise-batch-e")
      : join(rootDir, "data/library/sources/tax-batch-d");

  let filePath;
  let format = spec.format || "auto";
  if (spec.taxRel) {
    filePath = resolveTaxSource(spec.taxRel);
    const ext = extname(filePath).toLowerCase();
    if (format === "auto") format = ext === ".docx" ? "docx" : "plain";
  } else if (spec.enterpriseRel) {
    const folder = spec.enterpriseFolder === "dt" ? ENTERPRISE_DT : ENTERPRISE_DN;
    filePath = resolveEnterpriseSource(spec.enterpriseRel, folder);
    format = "plain";
  } else if (spec.source) {
    filePath = drivePath(spec.source);
    const ext = extname(filePath).toLowerCase();
    if (format === "auto") format = ext === ".docx" ? "docx" : "plain";
  } else if (!spec.taxRel && !spec.enterpriseRel) {
    format = "plain";
  } else {
    throw new Error(`No source for ${spec.prefix}`);
  }

  const banner = superseded
    ? supersededBanner(replacedBy || "/", replacedByLabel || "văn bản thay thế")
    : "";
  const notice = consolidation ? consolidationNotice(consolidation) : "";

  if (format === "docx" && existsSync(filePath) && extname(filePath).toLowerCase() === ".docx") {
    const rootPage = {
      title,
      metadata: {
        ...metadata,
        ...(superseded ? { status: "Hết hiệu lực", replacedBy } : {}),
      },
      contentHtml: notice + introHtml,
      replacedByLabel,
    };
    const r = await importTaxFromDocx({
      docxFile: filePath,
      prefix,
      section,
      rootPage,
      PAGES,
      manifestSnippet,
      extraRootHtml: notice + introHtml,
    });
    registerVerify(section, prefix, r.dieu, manifestSnippet, r.chapters, r.phuLuc);
    return { format: "docx", filePath, ...r };
  }

  let text;
  const officialMetaPath = join(officialBatchDir, `${section}.meta.json`);
  let officialDigital = false;
  if (existsSync(officialMetaPath)) {
    try {
      officialDigital = !!JSON.parse(readFileSync(officialMetaPath, "utf8")).officialDigital;
    } catch {
      /* */
    }
  }
  const loadPlain = (raw) => stripPortalBoilerplate(raw);
  let enterprisePlain = !!spec.enterpriseRel;
  const polishPlain = (raw) => {
    const loaded = loadPlain(raw);
    return enterprisePlain
      ? normalizePlainLawText(loaded)
      : normalizePlainLawText(fixTaxOcrPlain(loaded));
  };
  const officialPlainPath = join(officialBatchDir, `${section}.plain.txt`);
  if (spec.taxRel) {
    text = polishPlain(readTaxText(spec.taxRel, section).text);
  } else if (spec.enterpriseRel) {
    const folder = spec.enterpriseFolder === "dt" ? ENTERPRISE_DT : ENTERPRISE_DN;
    text = polishPlain(readEnterpriseText(spec.enterpriseRel, folder, section).text);
  } else if (!spec.source && existsSync(officialPlainPath)) {
    enterprisePlain = true;
    text = polishPlain(readFileSync(officialPlainPath, "utf8"));
  } else if (filePath?.endsWith?.(".txt") && existsSync(filePath)) {
    text = polishPlain(readFileSync(filePath, "utf8"));
  } else if (filePath && existsSync(filePath + ".txt")) {
    text = polishPlain(readFileSync(filePath + ".txt", "utf8"));
  } else if (filePath && existsSync(filePath.replace(/\.(docx?|pdf)$/i, "") + ".txt")) {
    text = polishPlain(readFileSync(filePath.replace(/\.(docx?|pdf)$/i, "") + ".txt", "utf8"));
  } else {
    throw new Error(`No plain text for ${spec.prefix}`);
  }

  const maxStructuralDieu =
    expectedDieu != null && expectedDieu <= 6 && !chapterDieuRanges?.length
      ? expectedDieu
      : undefined;
  const r = importTaxPlainPages({
    text,
    prefix,
    section,
    title,
    metadata: {
      ...metadata,
      ...(superseded ? { status: "Hết hiệu lực", replacedBy } : {}),
    },
    PAGES,
    manifestSnippet,
    banner,
    notice,
    introHtml,
    superseded,
    skipOcrFix: !!enterprisePlain,
    chapterDieuRanges,
    maxStructuralDieu,
    expectedPhuLuc,
  });
  registerVerify(section, prefix, r.dieu, manifestSnippet, r.chapters, r.phuLuc);
  return { format: "plain", ...r };
}

/** @type {Map<string, { prefix: string, expectedDieu?: number, chapters?: number, phuLuc?: number }>} */
export const VERIFY_REGISTRY = new Map();

function registerVerify(section, prefix, expectedDieu, _snippet, chapters, phuLuc) {
  VERIFY_REGISTRY.set(section, {
    prefix,
    expectedDieu,
    chapters,
    phuLuc,
  });
}

export function countDieuInPlain(text) {
  const n = normalizePlainLawText(fixTaxOcrPlain(text));
  const nums = [...n.matchAll(/^Điều\s+(\d+[a-zA-Z]?)\./gm)].map((m) => parseInt(m[1], 10));
  if (!nums.length) return 0;
  const max = Math.max(...nums);
  const uniq = new Set(nums);
  if (max <= uniq.size + 3) return max;
  return uniq.size;
}