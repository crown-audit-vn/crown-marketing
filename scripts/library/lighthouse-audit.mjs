#!/usr/bin/env node
import { spawnSync } from "node:child_process";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const base = process.argv[2] || "http://127.0.0.1:5008";
const outDir = join(resolve(dirname(fileURLToPath(import.meta.url)), "../.."), ".lighthouse");
mkdirSync(outDir, { recursive: true });

const pages = [
  { name: "home", path: "/" },
  { name: "tt99-hub", path: "/ke-toan/che-do-ke-toan/tt99-2025/" },
  { name: "phuluc2", path: "/ke-toan/che-do-ke-toan/tt99-2025/phu-luc-2/" },
  { name: "tk111", path: "/ke-toan/che-do-ke-toan/tt99-2025/tai-khoan/111/" },
  { name: "b01", path: "/ke-toan/che-do-ke-toan/tt99-2025/bctc/b01-dn/" },
  { name: "vas01", path: "/ke-toan/chuan-muc-ke-toan/vas-01/" },
  { name: "vsa200", path: "/kiem-toan/chuan-muc-kiem-toan/vsa-200/" },
  { name: "glossary-ke", path: "/ke-toan/thuat-ngu/" },
];

/** @type {Record<string, Record<string, Record<string, number>>>} */
const scores = {};

for (const form of ["mobile", "desktop"]) {
  for (const { name, path } of pages) {
    const url = base.replace(/\/$/, "") + path;
    const out = join(outDir, `${name}-${form}.json`);
    const args = [
      url,
      `--output=json`,
      `--output-path=${out}`,
      `--chrome-flags=--headless --no-sandbox`,
      `--only-categories=seo,performance,accessibility,best-practices`,
      "--quiet",
    ];
    if (form === "desktop") args.push("--preset=desktop");
    else args.push("--form-factor=mobile");
    const r = spawnSync("npx", ["--yes", "lighthouse", ...args], {
      stdio: "inherit",
      timeout: 180000,
    });
    if (r.status !== 0) {
      console.error(`Lighthouse failed ${name} ${form}`);
      process.exit(1);
    }
    const report = JSON.parse(readFileSync(out, "utf8"));
    const cats = report.categories;
    scores[name] = scores[name] || {};
    scores[name][form] = {
      seo: Math.round((cats.seo?.score ?? 0) * 100),
      performance: Math.round((cats.performance?.score ?? 0) * 100),
      accessibility: Math.round((cats.accessibility?.score ?? 0) * 100),
      bestPractices: Math.round((cats["best-practices"]?.score ?? 0) * 100),
    };
    const seoAudits = Object.entries(report.audits || {})
      .filter(([k, a]) => k.startsWith("seo-") && a.score !== null && a.score < 1)
      .map(([k, a]) => ({ id: k, score: a.score, title: a.title }));
    if (seoAudits.length) {
      console.log(`\n${name} ${form} SEO deductions:`);
      seoAudits.forEach((a) => console.log(`  - ${a.title} (${a.id})`));
    }
  }
}

writeFileSync(join(outDir, "summary.json"), JSON.stringify(scores, null, 2));
console.log("\n=== Lighthouse summary ===");
console.log(JSON.stringify(scores, null, 2));

let fail = false;
for (const [name, forms] of Object.entries(scores)) {
  for (const [form, s] of Object.entries(forms)) {
    if (s.seo <= 98) {
      console.error(`FAIL: ${name} ${form} SEO ${s.seo}`);
      fail = true;
    }
  }
}
process.exit(fail ? 1 : 0);