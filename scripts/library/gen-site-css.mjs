#!/usr/bin/env node
/** Generate library.css from Kreston site.css with Crown palette (no Kreston branding in output). */
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const CROWN_MARKER = "/* Crown library overrides */";
const MAIN_COMPONENTS_MARKER = "/* Crown main components */";
const bundled = join(__dirname, "static", "library.css");
const mainComponentsPath = join(__dirname, "static", "crown-main-components.css");
const src =
  process.argv[2] ||
  (existsSync("/tmp/kreston-site.css") ? "/tmp/kreston-site.css" : bundled);
let css = readFileSync(src, "utf8");
const fromBundled = src === bundled;
if (fromBundled) {
  let cut = css.indexOf(CROWN_MARKER);
  if (cut >= 0) css = css.slice(0, cut);
  cut = css.indexOf(MAIN_COMPONENTS_MARKER);
  if (cut >= 0) css = css.slice(0, cut);
}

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

if (!fromBundled) {
  for (const [a, b] of replacements) css = css.split(a).join(b);
  css = css.split("/assets/img/k-logo.svg").join("/assets/crown-logo-header.png");
}

css += `
${CROWN_MARKER}
.lockbar,.print-head{display:none!important}
html.js #pp-store,html.js .pp-store{display:none!important}
.bctc-table-wrap,.reading table{display:block;max-width:100%;overflow-x:auto}
.brand img{object-fit:contain}
.hero{background:linear-gradient(145deg,#163823 0%,#1F6B3F 55%,#2F8C55 100%)}
html.js:not(.tree-restored) .tree .nodes,html.js:not(.tree-restored) .tree > .acc-list{visibility:hidden}
.tree .row a.tree-nav{
  --tree-nav-inset:3px;--tree-nav-pad-left:11px;
  display:flex;align-items:flex-start;gap:4px;flex:1;min-width:0;cursor:pointer;
  padding:5px 4px 5px var(--tree-nav-pad-left);line-height:1.4;font-size:13px;color:var(--ink-2);
}
.tree .row a.tree-nav > .lbl{flex:1;min-width:0;margin:0;padding:0}
.tree .row a.tree-nav .nav-go{margin-top:2px;align-self:flex-start}
.tree .row a.tree-nav:hover{text-decoration:none;color:var(--cr-green-700)}
.tree .row a.tree-nav.cur,.tree .row a.tree-nav.on{
  background:var(--cr-soft-a);box-shadow:inset var(--tree-nav-inset) 0 0 var(--cr-accent);
  color:var(--cr-green-700);font-weight:600;border-radius:6px;
  padding-left:var(--tree-nav-pad-left);
}
.tree .row a.tree-nav .nav-go,.tree .back .nav-go,.acc-list .it .nav-go{margin-left:auto;flex-shrink:0;display:flex;align-items:center;color:color-mix(in srgb,var(--term) 85%,var(--cr-accent));opacity:.85;transition:transform .15s ease,color .15s ease,opacity .15s ease}
.tree .row a.tree-nav .nav-go .i,.tree .back .nav-go .i,.acc-list .it .nav-go .i{width:14px;height:14px}
.tree .row a.tree-nav:hover .nav-go,.tree .back:hover .nav-go,.acc-list .it:hover .nav-go{color:var(--cr-accent);opacity:1;transform:translateX(2px)}
.tree li.soon > .row .lbl,.tree li.soon.expired > .row .lbl{cursor:default;color:var(--muted)}
.tree .back.tree-nav{align-items:center;margin-bottom:4px;padding-left:var(--tree-nav-pad-left,11px)}
.tree .docname .tree-nav{font:700 14px/1.35 var(--font-ui);color:var(--ink);padding:0 4px 2px;display:flex}
.acc-list .it.tree-nav{align-items:center}
.acc-list .it.tree-nav{
  --tree-nav-inset:3px;--tree-nav-pad-left:11px;
  align-items:flex-start;padding:7px 8px 7px var(--tree-nav-pad-left);border-radius:8px;line-height:1.35;
}
.acc-list .it.tree-nav.on,.acc-list .it.tree-nav.cur{
  background:var(--cr-soft-a);box-shadow:inset var(--tree-nav-inset) 0 0 var(--cr-accent);
  color:var(--cr-green-700);font-weight:600;padding-left:var(--tree-nav-pad-left);
}
.acc-list .it.tree-nav .nm{
  flex:1;min-width:0;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;
  white-space:normal;line-height:1.35;
}
.acc-list .it.tree-nav .n{flex-shrink:0;margin-top:1px}
.tree .row a.tree-nav.cur,.tree .row a.tree-nav.on{border-radius:0 8px 8px 0}
.tree .row a.tree-nav .lbl,.tree .row .lbl{
  display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;white-space:normal;line-height:1.35;
}
.tree .row a.tree-nav .lbl{title:inherit}
.tree .dot-account-new{display:inline-block;width:7px;height:7px;border-radius:50%;background:var(--chg);margin-left:4px;vertical-align:middle}
.tree-legend{font-size:11px;color:var(--muted);padding:6px 10px 8px;line-height:1.35}
.tree{display:flex;flex-direction:column;overflow:hidden;scrollbar-gutter:stable}
.tree > .flt,.tree > .tree-actions,.tree > .back,.tree > .docname,.tree > .docmeta,.tree > .loai-flt,.tree > .tree-legend,.tree > .sidebar-head,.tree > .sidebar-filter,.tree > .sidebar-select,.tree > .res,.tree > .sidebar-sub{flex-shrink:0}
.tree > .nodes,.tree > .acc-list,.tree > .account-nav{flex:1 1 auto;min-height:0;overflow-x:hidden;overflow-y:auto;scrollbar-gutter:stable;-webkit-overflow-scrolling:touch}
.tree .flt::-webkit-search-cancel-button,.tree .sidebar-filter::-webkit-search-cancel-button{display:none}
.acc-empty,.tree-filter-empty{margin:6px 4px 8px;padding:10px 12px;font-size:13px;line-height:1.45;color:var(--muted);text-align:center}
.hub-filter-panel{display:flex;flex-direction:column;gap:0;scrollbar-gutter:stable}
.hub-filter-panel .hub-filter-wrap{flex-shrink:0}
#hubCardGrid{scrollbar-gutter:stable}
.hub-filter-empty,.glossary-filter-empty{margin:.35em 0 0;font-size:14px;color:var(--muted)}
.compare-filter,.glossary-filter-wrap input,.hub-filter-wrap input,.sidebar-filter{scrollbar-gutter:stable}
.feat{min-width:0}
.feat-main,.side-list,.mini{min-width:0;max-width:100%;box-sizing:border-box}
.hub-list--compact .hub-list-row{grid-template-columns:minmax(0,1fr) 2.25rem}
@media(max-width:720px){
  .hub-list--compact .hub-list-row{grid-template-columns:minmax(0,1fr) 1.75rem}
}
`;

const mainComponents = existsSync(mainComponentsPath)
  ? readFileSync(mainComponentsPath, "utf8").trim()
  : "";
if (mainComponents) {
  css += `\n${MAIN_COMPONENTS_MARKER}\n${mainComponents}\n`;
}

const out = join(__dirname, "static", "library.css");
writeFileSync(out, css);
console.log(`Wrote ${out} (${css.length} bytes)`);