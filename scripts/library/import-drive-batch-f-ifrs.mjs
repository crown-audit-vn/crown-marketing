#!/usr/bin/env node
/**
 * Batch F — IFRS & IAS Crown summaries (Drive folder 8).
 */
import { readFileSync, writeFileSync, mkdirSync, existsSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { spawnSync } from "node:child_process";
import { allIfrsEntries, IFRS_HUB, SKIPPED_DRIVE_FILES } from "./ifrs-catalog.mjs";
import { composeIfrsSummaryHtml } from "./ifrs-compose.mjs";
import { pathToId, wc, esc } from "./legal-import-common.mjs";

const __dirname = dirname(fileURLToPath(import.meta.url));
const root = join(__dirname, "..", "..");
const PAGES = join(root, "data", "library", "pages");
const SUMMARIES = join(root, "data/library/sources/ifrs-batch-f/summaries.json");
const SNIPPET = join(root, "data/library/.drive-batch-f-snippet.json");

mkdirSync(join(root, "data/library/sources/ifrs-batch-f"), { recursive: true });

if (!existsSync(SUMMARIES)) {
  console.error("Missing", SUMMARIES, "— run summary generation first.");
  process.exit(1);
}

const summaries = JSON.parse(readFileSync(SUMMARIES, "utf8"));
const entries = allIfrsEntries();
const manifestSnippet = [];
const wordCounts = [];

function pageTitle(entry) {
  return `${entry.code}: ${entry.nameVi} (${entry.nameEn})`;
}

function writePage(path, body) {
  const id = pathToId(path);
  const html = body.contentHtml;
  const page = {
    id,
    path,
    section: "ifrs",
    docType: "crown_original",
    title: body.title,
    contentHtml: html,
    wordCount: wc(html),
    metadata: body.metadata,
    standardCode: body.standardCode,
  };
  writeFileSync(join(PAGES, `${id}.json`), JSON.stringify(page, null, 1) + "\n");
  return page;
}

/** Hub table + intro */
function buildHubHtml(entriesList) {
  const rows = entriesList
    .sort((a, b) => sortCode(a.code, b.code))
    .map((e) => {
      const href = `${IFRS_HUB}${e.slug}/`;
      const vas = e.vasHref
        ? `<a href="${esc(e.vasHref)}">${esc(e.vasLabel || "VAS")}</a>`
        : esc(e.vasLabel || "—");
      const st = e.superseded ? `<span class="tag warn">Hết hiệu lực</span>` : esc(e.status);
      return `<tr>
        <td><a href="${esc(href)}">${esc(e.code)}</a></td>
        <td>${esc(e.nameEn)}</td>
        <td>${vas}</td>
        <td>${esc(e.effectiveDate)}</td>
        <td>${st}</td>
      </tr>`;
    })
    .join("\n");

  return `<div class="crown-block ifrs-crown-notice"><p><strong>Bản tóm tắt do Crown biên soạn, không thay thế chuẩn mực chính thức do IFRS Foundation ban hành.</strong> Liên kết chuẩn mực gốc: <a href="https://www.ifrs.org/issued-standards/list-of-standards/" rel="noopener noreferrer">ifrs.org</a>.</p></div>
<p>Danh mục các chuẩn mực IFRS, IAS, IFRIC và SIC có trong thư mục Drive (bộ EU 30.07.2025 và IFRS 18 từ 2027). Mỗi trang tóm tắt mục tiêu, phạm vi, nội dung chính, so sánh với VAS và ngày hiệu lực.</p>
<h2 id="bang-chuan-muc">Bảng chuẩn mực</h2>
<table class="legal-table ifrs-hub-table">
<thead><tr><th>Chuẩn mực</th><th>Tên tiếng Anh</th><th>VAS tương ứng</th><th>Hiệu lực</th><th>Trạng thái</th></tr></thead>
<tbody>
${rows}
</tbody>
</table>
<h2 id="bo-loc">Gói tài liệu Drive</h2>
<ul>
<li><strong>Áp dụng 2026</strong> — bản hợp nhất EU Quy định 2023/1803 (bản 30.07.2025)</li>
<li><strong>Áp dụng từ 2027</strong> — IFRS 18, IAS 8 (Basis of Preparation), bản EU 08.03.2026</li>
</ul>`;
}

function sortCode(a, b) {
  const pa = a.replace(/\s+/g, "");
  const pb = b.replace(/\s+/g, "");
  const ma = pa.match(/^(IFRS|IAS|IFRIC|SIC)(\d+)/i);
  const mb = pb.match(/^(IFRS|IAS|IFRIC|SIC)(\d+)/i);
  if (!ma || !mb) return pa.localeCompare(pb);
  const order = { IFRS: 0, IAS: 1, IFRIC: 2, SIC: 3 };
  const oa = order[ma[1].toUpperCase()] ?? 9;
  const ob = order[mb[1].toUpperCase()] ?? 9;
  if (oa !== ob) return oa - ob;
  return Number(ma[2]) - Number(mb[2]);
}

// Hub page
const hubPath = IFRS_HUB;
const hubHtml = buildHubHtml(entries);
writePage(hubPath, {
  title: "IFRS & IAS — Tóm tắt Crown",
  contentHtml: hubHtml,
  standardCode: "IFRS",
  metadata: {
    documentType: "Tóm tắt Crown",
    status: "Còn hiệu lực",
  },
});
manifestSnippet.push({ path: hubPath, docType: "crown_original", section: "ifrs" });

const missing = [];
for (const entry of entries) {
  const path = `${IFRS_HUB}${entry.slug}/`;
  const sections = summaries[entry.slug];
  if (!sections?.sections) {
    missing.push(entry.slug);
    continue;
  }
  const contentHtml = composeIfrsSummaryHtml(entry, sections.sections);
  const page = writePage(path, {
    title: pageTitle(entry),
    contentHtml,
    standardCode: entry.code,
    metadata: {
      documentType: "Tóm tắt IFRS",
      status: entry.status,
      effectiveDate: entry.effectiveDate,
      ifrsOrg: entry.ifrsOrgPath.startsWith("http") ? entry.ifrsOrgPath : `https://www.ifrs.org${entry.ifrsOrgPath}`,
      driveFile: `8. IFRS & IAS/${entry.driveFile}`,
      ...(entry.vasHref ? { vasEquivalent: entry.vasHref } : {}),
    },
  });
  wordCounts.push({ path, title: page.title, words: page.wordCount, slug: entry.slug });
  manifestSnippet.push({ path, docType: "crown_original", section: "ifrs", standardCode: entry.code });
}

writeFileSync(SNIPPET, JSON.stringify(manifestSnippet, null, 2) + "\n");
writeFileSync(
  join(root, "data/library/.ifrs-word-counts.json"),
  JSON.stringify({ wordCounts, missing, skipped: SKIPPED_DRIVE_FILES }, null, 2) + "\n"
);

console.log("IFRS pages:", wordCounts.length, "hub + standards");
if (missing.length) {
  console.warn("Missing summaries for:", missing.join(", "));
  process.exit(1);
}

spawnSync("node", [join(__dirname, "merge-drive-manifest.mjs"), "f"], { stdio: "inherit" });
console.log("OK batch-f-ifrs");