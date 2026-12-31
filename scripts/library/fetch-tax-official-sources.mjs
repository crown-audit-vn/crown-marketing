#!/usr/bin/env node
/**
 * Materialize official plain-text sources for batch D into data/library/sources/tax-batch-d/.
 * Prefers remote downloadUrl (PDF/DOC) when set; otherwise copies the richest Drive extract.
 */
import { mkdirSync, readFileSync, writeFileSync, copyFileSync, existsSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { spawnSync } from "node:child_process";
import { readTaxText } from "./drive-batch2-path.mjs";

const __dirname = dirname(fileURLToPath(import.meta.url));
const root = join(__dirname, "..", "..");
const SOURCES = JSON.parse(readFileSync(join(root, "data/library/tax-official-sources.json"), "utf8"));
const OUT = join(root, "data/library/sources/tax-batch-d");

mkdirSync(OUT, { recursive: true });

function extractPdfToPlain(pdfPath, plainPath) {
  const py = join(__dirname, "extract-drive-pdf-text.py");
  const r = spawnSync("python3", [py, dirname(plainPath), pdfPath], { encoding: "utf8", timeout: 600_000 });
  if (r.status !== 0) console.warn("PDF extract:", r.stderr?.slice(-400) || r.status);
  const sidecar = `${pdfPath}.plain.txt`;
  const ocr = join(dirname(plainPath), `${pdfPath.split("/").pop()}.plain.txt`);
  for (const p of [ocr, sidecar]) {
    if (existsSync(p)) {
      writeFileSync(plainPath, readFileSync(p, "utf8"));
      return true;
    }
  }
  return false;
}

let ok = 0;
let skip = 0;
for (const [section, spec] of Object.entries(SOURCES)) {
  const plainOut = join(OUT, `${section}.plain.txt`);
  const metaOut = join(OUT, `${section}.meta.json`);
  if (spec.downloadUrl) {
    const ext = spec.downloadUrl.match(/\.(pdf|docx?)(\?|$)/i)?.[1]?.toLowerCase() || "pdf";
    const bin = join(OUT, `${section}.${ext}`);
    const r = spawnSync("curl", ["-sfL", spec.downloadUrl, "-o", bin], { encoding: "utf8" });
    if (r.status === 0 && existsSync(bin)) {
      if (ext === "pdf") extractPdfToPlain(bin, plainOut);
      else if (ext === "doc" || ext === "docx") {
        const aw = ext === "doc" ? spawnSync("antiword", [bin], { encoding: "utf8", maxBuffer: 48 * 1024 * 1024 }) : null;
        if (aw?.stdout?.trim()) writeFileSync(plainOut, aw.stdout);
      }
    }
  }
  if (!existsSync(plainOut) || readFileSync(plainOut, "utf8").length < 500) {
    if (spec.taxRel) {
      try {
        const { path, text } = readTaxText(spec.taxRel, section);
        writeFileSync(plainOut, text);
        writeFileSync(metaOut, JSON.stringify({ copiedFrom: path, sourceUrl: spec.sourceUrl }, null, 2) + "\n");
        ok += 1;
        console.log("copy", section, "from", path.split("/").slice(-1)[0]);
        continue;
      } catch (e) {
        console.warn("FAIL copy", section, e.message);
        skip += 1;
        continue;
      }
    }
    skip += 1;
    console.warn("SKIP", section, "no text");
    continue;
  }
  writeFileSync(metaOut, JSON.stringify({ sourceUrl: spec.sourceUrl, downloadUrl: spec.downloadUrl || null }, null, 2) + "\n");
  ok += 1;
  console.log("OK", section, plainOut.split("/").pop());
}
console.log(`fetch-tax-official-sources: ${ok} ready, ${skip} missing`);