import { join } from "node:path";
import { existsSync, readFileSync, statSync } from "node:fs";
import { spawnSync } from "node:child_process";

export const DRIVE_BATCH2 =
  process.env.DRIVE_BATCH2 || "/cursor/stores/bot/drive-batch2";

export const TAX = "6. Tài liệu các sắc thuế";
const TEXT_TAX = `text/${TAX}`;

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

export function readTaxText(relUnderTax) {
  const src = resolveTaxSource(relUnderTax);
  const aw = antiwordText(src);
  if (aw && isUsefulAntiword(aw)) return { path: `${src} (antiword)`, text: aw };

  const base = relUnderTax.replace(/\.(docx?|pdf)$/i, "");
  const parts = relUnderTax.split("/");
  const leaf = parts[parts.length - 1];
  const dirParts = parts.slice(0, -1);
  const candidates = [
    taxTextPath(relUnderTax),
    drivePath(join(TEXT_TAX, ...dirParts, `${leaf}.doc.txt`)),
    drivePath(join(TEXT_TAX, ...dirParts, `${leaf}.docx.txt`)),
    drivePath(join(TEXT_TAX, `${base}.txt`)),
    drivePath(join("extracted", TAX, `${relUnderTax}.plain.txt`)),
  ];
  for (const p of candidates) {
    const text = plainFromFile(p);
    if (text) return { path: p, text };
  }
  const p = extractedPlainPath(relUnderTax);
  const text = plainFromFile(p);
  if (text) return { path: p, text };
  throw new Error(`No text extract: ${relUnderTax}`);
}

function readFileUtf8(p) {
  return readFileSync(p, "utf8");
}