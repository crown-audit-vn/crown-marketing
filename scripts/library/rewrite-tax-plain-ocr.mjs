#!/usr/bin/env node
/** Apply fixTaxOcrPlain to every batch-D official plain source on disk. */
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { fixTaxOcrPlain, normalizePlainLawText } from "./legal-plain-text.mjs";

const dir = join(dirname(fileURLToPath(import.meta.url)), "..", "..", "data/library/sources/tax-batch-d");
let n = 0;
for (const name of readdirSync(dir)) {
  if (!name.endsWith(".plain.txt") || name.includes("ocr-full")) continue;
  const p = join(dir, name);
  const out = normalizePlainLawText(fixTaxOcrPlain(readFileSync(p, "utf8")));
  writeFileSync(p, out);
  n += 1;
}
console.log(`rewrite-tax-plain-ocr: updated ${n} plain files`);