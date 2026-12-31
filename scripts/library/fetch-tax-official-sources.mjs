#!/usr/bin/env node
/**
 * Materialize official plain-text sources for batch D from portal attachments.
 */
import { mkdirSync, readFileSync, writeFileSync, existsSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import {
  fetchHtml,
  plainTextFromPortalPage,
  assertDocumentNumberOnPage,
} from "./tax-portal-fetch.mjs";
import { readTaxText, resolveTaxSource } from "./drive-batch2-path.mjs";
import { extname } from "node:path";

const __dirname = dirname(fileURLToPath(import.meta.url));
const root = join(__dirname, "..", "..");
const REG = JSON.parse(
  readFileSync(join(root, "data/library/tax-official-registry.json"), "utf8")
);
const SOURCES = JSON.parse(
  readFileSync(join(root, "data/library/tax-official-sources.json"), "utf8")
);
const OUT = join(root, "data/library/sources/tax-batch-d");
const WORK = join(OUT, ".downloads");

mkdirSync(OUT, { recursive: true });
mkdirSync(WORK, { recursive: true });

let ok = 0;
let fail = 0;
for (const [section, reg] of Object.entries(REG)) {
  const plainOut = join(OUT, `${section}.plain.txt`);
  const metaOut = join(OUT, `${section}.meta.json`);
  const sourceUrl = reg.sourceUrl;
  try {
    const html = fetchHtml(sourceUrl);
    if (!assertDocumentNumberOnPage(html, reg.documentNumber)) {
      throw new Error(`số hiệu ${reg.documentNumber} not on page`);
    }
    const { text, attachmentUrl, officialDigital } = plainTextFromPortalPage(
      html,
      sourceUrl,
      join(WORK, section),
      section
    );
    if (!text || text.replace(/\s/g, "").length < 400) {
      throw new Error("plain too short");
    }
    writeFileSync(plainOut, text);
    writeFileSync(
      metaOut,
      JSON.stringify(
        {
          sourceUrl,
          documentNumber: reg.documentNumber,
          attachmentUrl,
          officialDigital,
          fetchedAt: new Date().toISOString(),
        },
        null,
        2
      ) + "\n"
    );
    SOURCES[section] = { ...SOURCES[section], sourceUrl, documentNumber: reg.documentNumber };
    ok += 1;
    console.log("OK", section, officialDigital ? "digital" : "pdf-ocr");
  } catch (e) {
    const taxRel = SOURCES[section]?.taxRel;
    if (taxRel) {
      try {
        const driveOnly = readTaxText(taxRel, `__skip_official__${section}`);
        const fromDrive = resolveTaxSource(taxRel);
        const ext = extname(fromDrive).toLowerCase();
        const plain = driveOnly.text;
        const compact = plain.replace(/\s/g, "").length;
        if (compact >= 400) {
          const fromExtract =
            String(driveOnly.path).includes("/extracted/") ||
            String(driveOnly.path).includes("/text/");
          const officialDigital =
            (ext === ".doc" || ext === ".docx") && !fromExtract;
          writeFileSync(plainOut, plain);
          writeFileSync(
            metaOut,
            JSON.stringify(
              {
                sourceUrl,
                documentNumber: reg.documentNumber,
                driveFallback: fromDrive,
                driveTextPath: driveOnly.path,
                officialDigital,
                fetchedAt: new Date().toISOString(),
              },
              null,
              2
            ) + "\n"
          );
          SOURCES[section] = {
            ...SOURCES[section],
            sourceUrl,
            documentNumber: reg.documentNumber,
          };
          ok += 1;
          console.log("OK", section, "drive-fallback", ext);
          continue;
        }
      } catch {
        /* */
      }
    }
    fail += 1;
    console.error("FAIL", section, e.message);
  }
}
writeFileSync(
  join(root, "data/library/tax-official-sources.json"),
  JSON.stringify(SOURCES, null, 2) + "\n"
);
console.log(`fetch-tax-official-sources: ${ok} ready, ${fail} failed`);
if (fail) process.exit(1);