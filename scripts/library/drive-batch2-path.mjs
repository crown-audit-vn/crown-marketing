import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { existsSync, readFileSync, statSync } from "node:fs";
import { spawnSync } from "node:child_process";

export const DRIVE_BATCH2 =
  process.env.DRIVE_BATCH2 || "/cursor/stores/bot/drive-batch2";

export const TAX = "6. Tài liệu các sắc thuế";
export const ENTERPRISE_DN = "4. Luật doanh nghiệp";
export const ENTERPRISE_DT = "5. Luật đầu tư";
const TEXT_TAX = `text/${TAX}`;
const TEXT_DN = `text/${ENTERPRISE_DN}`;
const TEXT_DT = `text/${ENTERPRISE_DT}`;

/** @param {string} rel path under drive-batch2 */
export function drivePath(rel) {
  return join(DRIVE_BATCH2, rel);
}

/** Prefer Word/DOCX over PDF under tax folder. */
export function resolveTaxSource(relUnderTax) {
  const base = drivePath(join(TAX, relUnderTax));
  const dir = base.substring(0, base.lastIndexOf("/"));
  const name = base.substring(base.lastIndexOf("/") + 1);
  if (existsSync(base)) return base;
  for (const ext of [".docx", ".doc", ".pdf"]) {
    const cand = join(dir, name.replace(/\.[^.]+$/, "") + ext);
    if (existsSync(cand)) return cand;
  }
  return base;
}

export function taxTextPath(relUnderTax) {
  const parts = relUnderTax.split("/");
  const leaf = parts[parts.length - 1];
  return drivePath(join(TEXT_TAX, ...parts.slice(0, -1), `${leaf}.txt`));
}

/** Plain-text extract path (preferred over resolveTaxSource for .doc without binary). */
export function extractedPlainPath(relUnderTax) {
  const built = taxTextPath(relUnderTax);
  if (existsSync(built) && isUsefulExtract(built)) return built;
  const base = relUnderTax.replace(/\.(docx?|pdf)$/i, "");
  const alt = drivePath(join(TEXT_TAX, `${base}.txt`));
  if (existsSync(alt) && isUsefulExtract(alt)) return alt;
  const pdfTxt = drivePath(join(TEXT_TAX, ...relUnderTax.split("/").slice(0, -1), `${relUnderTax.split("/").pop()}.txt`));
  if (existsSync(pdfTxt) && isUsefulExtract(pdfTxt)) return pdfTxt;
  const extracted = drivePath(join("extracted", TAX, `${relUnderTax}.plain.txt`));
  if (existsSync(extracted) && isUsefulExtract(extracted)) return extracted;
  return built;
}

function isUsefulAntiword(text) {
  const head = text.slice(0, 8000);
  const dieu = (head.match(/Điều\s+\d+/g) || []).length;
  return dieu >= 3 || text.replace(/\s/g, "").length > 8000;
}

function isUsefulExtract(path) {
  try {
    const st = statSync(path);
    if (st.size < 400) return false;
    const head = readFileSync(path, { encoding: "utf8", flag: "r" }).slice(0, 4000);
    if (/\0/.test(head)) return false;
    const dieu = (head.match(/Điều\s+\d+/g) || []).length;
    const chuong = /Chương\s+[IVXLCĐM]+/i.test(head);
    const compact = head.replace(/\s/g, "").length;
    if (/thongtinchinhphu@chinhphu\.vn/i.test(head) && dieu < 1 && compact < 500) return false;
    return dieu >= 1 || chuong || compact > 2500;
  } catch {
    return false;
  }
}

function plainFromFile(path) {
  if (!existsSync(path) || !isUsefulExtract(path)) return null;
  return readFileUtf8(path);
}

function antiwordText(absDocPath) {
  if (!existsSync(absDocPath) || !/\.doc$/i.test(absDocPath)) return null;
  const r = spawnSync("antiword", [absDocPath], { encoding: "utf8", maxBuffer: 32 * 1024 * 1024 });
  if (r.status !== 0 || !r.stdout?.trim()) return null;
  return r.stdout.replace(/\r/g, "");
}

const REPO_ROOT = join(dirname(fileURLToPath(import.meta.url)), "..", "..");
const OFFICIAL_TAX_DIR = process.env.TAX_OFFICIAL_SOURCES || join(REPO_ROOT, "data/library/sources/tax-batch-d");
const OFFICIAL_ENTERPRISE_DIR =
  process.env.ENTERPRISE_OFFICIAL_SOURCES || join(REPO_ROOT, "data/library/sources/enterprise-batch-e");

function officialPlainPath(section) {
  if (!section) return null;
  const p = join(OFFICIAL_TAX_DIR, `${section}.plain.txt`);
  return existsSync(p) ? p : null;
}

function plainQualityScore(text) {
  const sample = String(text || "").slice(0, 16000);
  const nums = [...sample.matchAll(/^Điều\s+(\d+[a-zA-Z]?)\./gm)].map((m) => parseInt(m[1], 10));
  if (!nums.length) return sample.replace(/\s/g, "").length;
  const max = Math.max(...nums);
  const uniq = new Set(nums).size;
  const dieu = max <= uniq + 3 ? max : uniq;
  return dieu * 1_000_000 + sample.replace(/\s/g, "").length;
}

/** @param {string} relUnderTax @param {string} [section] batch-D section id */
export function readTaxText(relUnderTax, section) {
  const official = officialPlainPath(section);
  if (official) {
    const officialText = plainFromFile(official);
    if (officialText) return { path: official, text: officialText };
  }
  const src = resolveTaxSource(relUnderTax);
  const base = relUnderTax.replace(/\.(docx?|pdf)$/i, "");
  const parts = relUnderTax.split("/");
  const leaf = parts[parts.length - 1];
  const dirParts = parts.slice(0, -1);
  const paths = [
    officialPlainPath(section),
    drivePath(join(TEXT_TAX, ...dirParts, `${leaf}.doc.txt`)),
    drivePath(join(TEXT_TAX, ...dirParts, `${leaf}.docx.txt`)),
    drivePath(join(TEXT_TAX, `${base}.txt`)),
    taxTextPath(relUnderTax),
    drivePath(join("extracted", TAX, `${relUnderTax}.plain.txt`)),
  ].filter(Boolean);
  const aw = antiwordText(src);
  const ranked = [];
  if (aw?.trim()) ranked.push({ path: `${src} (antiword)`, text: aw });
  for (const p of paths) {
    const text = plainFromFile(p);
    if (text) ranked.push({ path: p, text });
  }
  if (!ranked.length) throw new Error(`No text extract: ${relUnderTax}`);
  ranked.sort((a, b) => plainQualityScore(b.text) - plainQualityScore(a.text));
  return ranked[0];
}

export function resolveEnterpriseSource(relUnderFolder, folder) {
  const base = drivePath(join(folder, relUnderFolder));
  const dir = base.substring(0, base.lastIndexOf("/"));
  const name = base.substring(base.lastIndexOf("/") + 1);
  if (existsSync(base)) return base;
  for (const ext of [".docx", ".doc", ".pdf"]) {
    const cand = join(dir, name.replace(/\.[^.]+$/, "") + ext);
    if (existsSync(cand)) return cand;
  }
  return base;
}

function htmlExportToPlain(absPath) {
  if (!existsSync(absPath) || !/\.doc$/i.test(absPath)) return null;
  const head = readFileSync(absPath, { encoding: "utf8", flag: "r" }).slice(0, 200);
  if (!/^<\s*html|^<\s*!DOCTYPE/i.test(head) && !/^</.test(head.trim())) return null;
  const html = readFileSync(absPath, "utf8");
  return html
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<\/p>/gi, "\n")
    .replace(/<[^>]+>/g, "")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/\r/g, "");
}

function officialEnterprisePlainPath(section) {
  if (!section) return null;
  const p = join(OFFICIAL_ENTERPRISE_DIR, `${section}.plain.txt`);
  return existsSync(p) ? p : null;
}

/** @param {string} relUnderFolder filename under DN or DT folder @param {string} folder ENTERPRISE_DN|ENTERPRISE_DT @param {string} [section] */
export function readEnterpriseText(relUnderFolder, folder, section) {
  const official = officialEnterprisePlainPath(section);
  if (official) {
    const officialText = plainFromFile(official);
    if (officialText) return { path: official, text: officialText };
  }
  const src = resolveEnterpriseSource(relUnderFolder, folder);
  const textRoot = folder === ENTERPRISE_DN ? TEXT_DN : TEXT_DT;
  const parts = relUnderFolder.split("/");
  const leaf = parts[parts.length - 1];
  const dirParts = parts.slice(0, -1);
  const paths = [
    drivePath(join(textRoot, ...dirParts, `${leaf}.doc.txt`)),
    drivePath(join(textRoot, ...dirParts, `${leaf}.txt`)),
    drivePath(join(textRoot, `${relUnderFolder.replace(/\.(docx?|pdf)$/i, "")}.txt`)),
  ].filter(Boolean);
  const ranked = [];
  const htmlPlain = htmlExportToPlain(src);
  if (htmlPlain?.trim()) ranked.push({ path: `${src} (html)`, text: htmlPlain });
  const aw = antiwordText(src);
  if (aw?.trim() && isUsefulAntiword(aw)) ranked.push({ path: `${src} (antiword)`, text: aw });
  for (const p of paths) {
    const text = plainFromFile(p);
    if (text) ranked.push({ path: p, text });
  }
  if (!ranked.length) throw new Error(`No enterprise text: ${folder}/${relUnderFolder}`);
  ranked.sort((a, b) => plainQualityScore(b.text) - plainQualityScore(a.text));
  return ranked[0];
}

function readFileUtf8(p) {
  return readFileSync(p, "utf8");
}