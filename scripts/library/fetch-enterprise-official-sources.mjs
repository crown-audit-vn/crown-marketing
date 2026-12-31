#!/usr/bin/env node
/**
 * Materialize official plain-text sources for batch E (Doanh nghiệp & Đầu tư).
 */
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import {
  fetchHtml,
  plainTextFromPortalPage,
  plainTextFromVbplDetailPage,
  assertDocumentNumberOnPage,
} from "./tax-portal-fetch.mjs";
import {
  readEnterpriseText,
  ENTERPRISE_DN,
  ENTERPRISE_DT,
} from "./drive-batch2-path.mjs";
import { fixBrokenChapterHeaders } from "./legal-plain-text.mjs";

const __dirname = dirname(fileURLToPath(import.meta.url));
const root = join(__dirname, "..", "..");
const REG = JSON.parse(
  readFileSync(join(root, "data/library/enterprise-official-registry.json"), "utf8")
);
const SOURCES = JSON.parse(
  readFileSync(join(root, "data/library/enterprise-official-sources.json"), "utf8")
);
const OUT = join(root, "data/library/sources/enterprise-batch-e");
const WORK = join(OUT, ".downloads");

mkdirSync(OUT, { recursive: true });
mkdirSync(WORK, { recursive: true });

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
    let text;
    let attachmentUrl = null;
    let officialDigital = false;
    if (/vbpl\.vn/i.test(sourceUrl)) {
      const vbpl = plainTextFromVbplDetailPage(html);
      text = fixBrokenChapterHeaders(vbpl.text);
      officialDigital = vbpl.officialDigital;
    } else {
      const portal = plainTextFromPortalPage(html, sourceUrl, join(WORK, section), section, {
        mergeAllAttachments: !!reg.mergeAllAttachments,
        preferDoc: !!reg.preferDoc,
        preferPdf: !!reg.preferPdf,
      });
      text = fixBrokenChapterHeaders(portal.text);
      attachmentUrl = portal.attachmentUrl;
      officialDigital = portal.officialDigital;
    }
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
    console.log("OK", section, officialDigital ? "digital" : "attachment");
  } catch (e) {
    const rel = SOURCES[section]?.enterpriseRel;
    const folder = SOURCES[section]?.enterpriseFolder === "dt" ? ENTERPRISE_DT : ENTERPRISE_DN;
    if (rel) {
      try {
        const drive = readEnterpriseText(rel, folder, section);
        const plain = fixBrokenChapterHeaders(drive.text);
        if (plain.replace(/\s/g, "").length >= 400) {
          writeFileSync(plainOut, plain);
          writeFileSync(
            metaOut,
            JSON.stringify(
              {
                sourceUrl,
                documentNumber: reg.documentNumber,
                attachmentUrl: drive.path,
                officialDigital: true,
                fetchedAt: new Date().toISOString(),
                driveFallback: true,
              },
              null,
              2
            ) + "\n"
          );
          SOURCES[section] = { ...SOURCES[section], sourceUrl, documentNumber: reg.documentNumber };
          console.log("OK", section, "drive-fallback", drive.path);
          continue;
        }
      } catch {
        /* */
      }
    }
    console.error("FAIL", section, e.message);
    fail += 1;
  }
}

writeFileSync(join(root, "data/library/enterprise-official-sources.json"), JSON.stringify(SOURCES, null, 2) + "\n");
if (fail) process.exit(1);
console.log("fetch-enterprise-official-sources: done");