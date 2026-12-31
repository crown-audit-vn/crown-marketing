#!/usr/bin/env node
/**
 * Crawl Kreston GDLK HTML (official text mirror) into data/library pages. Batch B.
 */
import { writeFileSync, readFileSync, mkdirSync, existsSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { parseHTML } from "linkedom";
import { deriveGdlkPageTitle, normalizeGdlkNvHtml } from "./gdlk-html.mjs";

const __dirname = dirname(fileURLToPath(import.meta.url));
const root = join(__dirname, "..", "..");
const PAGES = join(root, "data", "library", "pages");
const BASE = "https://thuvien.kreston.vn";

const CRAWL_PATHS = [
  {
    path: "/giao-dich-lien-ket/nghi-dinh-thong-tu/",
    title: "Nghị định & Thông tư giao dịch liên kết",
    docType: "crown_original",
    section: "giao-dich-lien-ket",
    hub: true,
  },
  {
    path: "/giao-dich-lien-ket/nghi-dinh-thong-tu/nd255-2026/",
    title: "Nghị định 255/2026/NĐ-CP",
    docType: "legal_full",
    section: "nd255-2026",
    metadata: {
      documentNumber: "255/2026/NĐ-CP",
      documentTitle: "Nghị định quy định về giao dịch liên kết",
      documentType: "Nghị định",
      issuingAuthority: "Chính phủ",
      issueDate: "2026-01-01",
      effectiveDate: "2026-02-15",
      status: "Còn hiệu lực",
    },
  },
  { path: "/giao-dich-lien-ket/nghi-dinh-thong-tu/nd255-2026/chuong-1/", title: "Chương I - Quy định chung", docType: "legal_full", section: "nd255-2026" },
  { path: "/giao-dich-lien-ket/nghi-dinh-thong-tu/nd255-2026/chuong-2/", title: "Chương II - Giao dịch liên kết", docType: "legal_full", section: "nd255-2026" },
  { path: "/giao-dich-lien-ket/nghi-dinh-thong-tu/nd255-2026/chuong-3/", title: "Chương III - Hồ sơ xác định giá", docType: "legal_full", section: "nd255-2026" },
  { path: "/giao-dich-lien-ket/nghi-dinh-thong-tu/nd255-2026/chuong-4/", title: "Chương IV - Điều khoản thi hành", docType: "legal_full", section: "nd255-2026" },
  { path: "/giao-dich-lien-ket/nghi-dinh-thong-tu/nd255-2026/phu-luc-1/", title: "Phụ lục I", docType: "legal_full", section: "nd255-2026" },
  { path: "/giao-dich-lien-ket/nghi-dinh-thong-tu/nd255-2026/phu-luc-2/", title: "Phụ lục II", docType: "legal_full", section: "nd255-2026" },
  { path: "/giao-dich-lien-ket/nghi-dinh-thong-tu/nd255-2026/phu-luc-3/", title: "Phụ lục III", docType: "legal_full", section: "nd255-2026" },
  { path: "/giao-dich-lien-ket/nghi-dinh-thong-tu/nd255-2026/phu-luc-4/", title: "Phụ lục IV", docType: "legal_full", section: "nd255-2026" },
  { path: "/giao-dich-lien-ket/nghi-dinh-thong-tu/nd255-2026/phu-luc-5/", title: "Phụ lục V", docType: "legal_full", section: "nd255-2026" },
  { path: "/giao-dich-lien-ket/nghi-dinh-thong-tu/nd255-2026/to-khai/phu-luc-1/", title: "Tờ khai — Phụ lục I (mẫu)", docType: "voucher", section: "nd255-2026" },
  { path: "/giao-dich-lien-ket/nghi-dinh-thong-tu/nd255-2026/to-khai/01-tb-bcln/", title: "Mẫu 01/TB-BCLN", docType: "voucher", section: "nd255-2026" },
  {
    path: "/giao-dich-lien-ket/nghi-dinh-thong-tu/tt95-2026/",
    title: "Thông tư 95/2026/TT-BTC",
    docType: "legal_full",
    section: "tt95-2026",
    metadata: {
      documentNumber: "95/2026/TT-BTC",
      documentTitle: "Thông tư hướng dẫn giao dịch liên kết",
      documentType: "Thông tư",
      issuingAuthority: "Bộ Tài chính",
      issueDate: "2026-01-01",
      effectiveDate: "2026-02-15",
      status: "Còn hiệu lực",
    },
  },
  { path: "/giao-dich-lien-ket/nghi-dinh-thong-tu/tt95-2026/chuong-1/", title: "Chương I - Quy định chung", docType: "legal_full", section: "tt95-2026" },
  { path: "/giao-dich-lien-ket/nghi-dinh-thong-tu/tt95-2026/chuong-2/", title: "Chương II - Hiệp định thuế và APA", docType: "legal_full", section: "tt95-2026" },
  { path: "/giao-dich-lien-ket/nghi-dinh-thong-tu/tt95-2026/chuong-3/", title: "Chương III - Hồ sơ, tờ khai và xác định giá", docType: "legal_full", section: "tt95-2026" },
  { path: "/giao-dich-lien-ket/nghi-dinh-thong-tu/tt95-2026/chuong-4/", title: "Chương IV - Trách nhiệm và xử lý vi phạm", docType: "legal_full", section: "tt95-2026" },
  { path: "/giao-dich-lien-ket/nghi-dinh-thong-tu/tt95-2026/chuong-5/", title: "Chương V - Điều khoản thi hành", docType: "legal_full", section: "tt95-2026" },
  { path: "/giao-dich-lien-ket/nghi-dinh-thong-tu/tt95-2026/phu-luc-1/", title: "Phụ lục I", docType: "legal_full", section: "tt95-2026" },
];

function pathToId(path) {
  if (path === "/") return "home";
  return path.replace(/^\//, "").replace(/\/$/, "").replace(/\//g, "__");
}

function wordCount(html) {
  return (html || "").replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim().split(" ").filter(Boolean).length;
}


function extractBody(document, spec) {
  if (spec.hub) return null;
  const nv =
    document.querySelector("article.reading .nv") ||
    document.querySelector(".nv") ||
    document.querySelector("article.reading");
  if (!nv) return "";
  return normalizeGdlkNvHtml(nv.innerHTML);
}

async function fetchPage(spec) {
  const url = `${BASE}${spec.path}`;
  const res = await fetch(url, {
    headers: { "user-agent": "CrownLibraryImport/1.0 (library.crown.com.vn)" },
  });
  if (!res.ok) throw new Error(`${url} => ${res.status}`);
  const html = await res.text();
  const { document } = parseHTML(html);
  const titleEl = document.querySelector("title");
  let contentHtml = extractBody(document, spec);
  const title =
    deriveGdlkPageTitle(contentHtml, spec.path, spec.title) ||
    spec.title ||
    titleEl?.textContent?.split("|")[0]?.trim() ||
    spec.path;
  if (spec.docType === "crown_original") contentHtml = null;
  const id = pathToId(spec.path);
  const page = {
    id,
    path: spec.path,
    section: spec.section,
    docType: spec.docType,
    title,
    metadata: spec.metadata ?? (spec.docType === "legal_full" || spec.docType === "voucher" ? null : null),
    contentHtml,
    wordCount: contentHtml ? wordCount(contentHtml) : 0,
  };
  if (spec.docType === "crown_original") {
    page.instructions =
      "Trang không chứa văn bản pháp luật chính thức. CloudAgent/Crown tự viết nội dung 100% nguyên bản cho Crown.";
  }
  return page;
}

async function main() {
  mkdirSync(PAGES, { recursive: true });
  const manifestEntries = [];
  const treeNodes = [];
  for (const spec of CRAWL_PATHS) {
    const page = await fetchPage(spec);
    const file = `pages/${page.id}.json`;
    writeFileSync(join(PAGES, `${page.id}.json`), JSON.stringify(page, null, 1) + "\n");
    manifestEntries.push({
      id: page.id,
      path: page.path,
      section: page.section,
      docType: page.docType,
      title: page.title,
      metadata: page.metadata,
      wordCount: page.wordCount,
      file,
      ...(page.instructions ? { instructions: page.instructions } : {}),
    });
    treeNodes.push({ path: page.path, title: page.title, docType: page.docType });
    console.log("OK", page.path, page.wordCount);
  }
  const out = join(root, "data", "library", ".gdlk-manifest-snippet.json");
  const tkPl1 = join(PAGES, "giao-dich-lien-ket__nghi-dinh-thong-tu__nd255-2026__to-khai__phu-luc-1.json");
  const pl1 = join(PAGES, "giao-dich-lien-ket__nghi-dinh-thong-tu__nd255-2026__phu-luc-1.json");
  if (existsSync(pl1) && existsSync(tkPl1)) {
    const src = JSON.parse(readFileSync(pl1, "utf8"));
    const tk = JSON.parse(readFileSync(tkPl1, "utf8"));
    tk.title = "Tờ khai — Phụ lục I (mẫu)";
    tk.contentHtml = src.contentHtml;
    tk.wordCount = src.wordCount;
    writeFileSync(tkPl1, JSON.stringify(tk, null, 1) + "\n");
  }

  writeFileSync(out, JSON.stringify({ manifestEntries, treeNodes }, null, 2));
  console.log("Wrote snippet", out);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});