#!/usr/bin/env node
/**
 * Fetch each batch-D sourceUrl and assert the published số ký hiệu matches the registry.
 */
import { readFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import {
  assertDocumentNumberOnPage,
  fetchHtml,
  parseVanbanSoKyHieu,
  normalizeDocNumber,
} from "./tax-portal-fetch.mjs";

const root = join(dirname(fileURLToPath(import.meta.url)), "..", "..");
const REG = JSON.parse(
  readFileSync(join(root, "data/library/tax-official-registry.json"), "utf8")
);

let fails = 0;
for (const [section, spec] of Object.entries(REG)) {
  const { documentNumber, sourceUrl } = spec;
  let html;
  try {
    html = fetchHtml(sourceUrl);
  } catch (e) {
    console.error("FAIL", section, "fetch", e.message);
    fails += 1;
    continue;
  }
  const vanbanNum = parseVanbanSoKyHieu(html);
  if (
    vanbanNum &&
    normalizeDocNumber(vanbanNum) !== normalizeDocNumber(documentNumber)
  ) {
    console.error(
      "FAIL",
      section,
      `page số ký hiệu ${vanbanNum} != expected ${documentNumber}`
    );
    fails += 1;
    continue;
  }
  if (!assertDocumentNumberOnPage(html, documentNumber)) {
    console.error("FAIL", section, `số hiệu ${documentNumber} not on ${sourceUrl}`);
    fails += 1;
    continue;
  }
  console.log("OK", section, documentNumber);
}
if (fails) {
  console.error(`verify-tax-source-urls: ${fails} failure(s)`);
  process.exit(1);
}
console.log("verify-tax-source-urls: all passed");