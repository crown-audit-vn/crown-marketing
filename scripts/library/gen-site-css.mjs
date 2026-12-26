#!/usr/bin/env node
/** Generate library.css from Kreston site.css with Crown palette (no Kreston branding in output). */
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const src = process.argv[2] || "/tmp/kreston-site.css";
let css = readFileSync(src, "utf8");

const replacements = [
  ["#0B2E4F", "#163823"],
  ["#0C668F", "#1F6B3F"],
  ["#189CD8", "#2F8C55"],
  ["#43BBC7", "#6FCB93"],
  ["#146D75", "#1E4E30"],
  ["#EAF6FC", "#E3F1E8"],
  ["#E9F7F8", "#F0F9F3"],
  ["#F5F8FA", "#F3F8F5"],
  ["#E1E8EE", "#E1E8E4"],
  ["#CBD6E0", "#CBD6CF"],
  ["#1F2A33", "#1F2A24"],
  ["#3A4A5A", "#3A4A40"],
  ["#5F7285", "#5B6660"],
  ["#7A8B9C", "#6B7A72"],
  ["#6CC6EE", "#6FCB93"],
  ["--kv-navy:", "--cr-navy:"],
  ["--kv-blue-700:", "--cr-green-700:"],
  ["--kv-blue:", "--cr-accent:"],
  ["--kv-teal:", "--cr-mint:"],
  ["--kv-teal-700:", "--cr-mint-700:"],
  ["--kv-blue-50:", "--cr-soft-a:"],
  ["--kv-teal-50:", "--cr-soft-b:"],
  ["--kv-amber:", "--cr-amber:"],
  ["var(--kv-navy)", "var(--cr-navy)"],
  ["var(--kv-blue-700)", "var(--cr-green-700)"],
  ["var(--kv-blue)", "var(--cr-accent)"],
  ["var(--kv-teal)", "var(--cr-mint)"],
  ["var(--kv-teal-700)", "var(--cr-mint-700)"],
  ["var(--kv-blue-50)", "var(--cr-soft-a)"],
  ["var(--kv-teal-50)", "var(--cr-soft-b)"],
];

for (const [a, b] of replacements) css = css.split(a).join(b);
css = css.split("/assets/img/k-logo.svg").join("/assets/crown-logo-header.png");

css += `
/* Crown library overrides */
.lockbar,.print-head{display:none!important}
html.js #pp-store,html.js .pp-store{display:none!important}
.bctc-table-wrap,.reading table{display:block;max-width:100%;overflow-x:auto}
.brand img{object-fit:contain}
.hero{background:linear-gradient(145deg,#163823 0%,#1F6B3F 55%,#2F8C55 100%)}
`;

const out = join(__dirname, "static", "library.css");
writeFileSync(out, css);
console.log(`Wrote ${out} (${css.length} bytes)`);