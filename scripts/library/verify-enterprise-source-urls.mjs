#!/usr/bin/env node
import { readFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { assertDocumentNumberOnPage, fetchHtml } from "./tax-portal-fetch.mjs";

const root = join(dirname(fileURLToPath(import.meta.url)), "..", "..");
const REG = JSON.parse(
  readFileSync(join(root, "data/library/enterprise-official-registry.json"), "utf8")
);

let fails = 0;
for (const [section, spec] of Object.entries(REG)) {
  const { documentNumber, sourceUrl } = spec;
  try {
    const html = fetchHtml(sourceUrl);
    if (!assertDocumentNumberOnPage(html, documentNumber)) {
      console.error("FAIL", section, `số hiệu ${documentNumber} not on ${sourceUrl}`);
      fails += 1;
      continue;
    }
    console.log("OK", section, documentNumber);
  } catch (e) {
    console.error("FAIL", section, "fetch", e.message);
    fails += 1;
  }
}
if (fails) {
  console.error(`verify-enterprise-source-urls: ${fails} failure(s)`);
  process.exit(1);
}
console.log("verify-enterprise-source-urls: all passed");