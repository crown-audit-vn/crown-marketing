#!/usr/bin/env node
import { readFileSync, readdirSync } from "node:fs";
import { join, resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const LIB = join(resolve(dirname(fileURLToPath(import.meta.url)), "../.."), "sites", "library");
const errors = [];
let blocks = 0;

function walk(d) {
  for (const e of readdirSync(d, { withFileTypes: true })) {
    const p = join(d, e.name);
    if (e.isDirectory()) walk(p);
    else if (e.name.endsWith(".html")) {
      const html = readFileSync(p, "utf8");
      const re = /<script type="application\/ld\+json">([\s\S]*?)<\/script>/g;
      let m;
      while ((m = re.exec(html))) {
        blocks++;
        try {
          const data = JSON.parse(m[1]);
          if (!data["@context"]?.includes("schema.org")) {
            errors.push({ file: p, detail: "missing @context schema.org" });
          }
          if (!data["@type"] && !Array.isArray(data)) {
            errors.push({ file: p, detail: "missing @type" });
          }
        } catch (e) {
          errors.push({ file: p, detail: `JSON parse: ${e.message}` });
        }
      }
    }
  }
}
walk(LIB);
console.log(`JSON-LD blocks: ${blocks}, errors: ${errors.length}`);
if (errors.length) {
  errors.slice(0, 20).forEach((e) => console.error(e));
  process.exit(1);
}
console.log("✓ JSON-LD syntax OK");