#!/usr/bin/env node
/**
 * Batch E — Doanh nghiệp & Đầu tư (Drive folders 4–5).
 */
import { writeFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { importLegalDocument, VERIFY_REGISTRY } from "./import-legal-document.mjs";
import { writePage, pathToId, wc, esc } from "./legal-import-common.mjs";

const __dirname = dirname(fileURLToPath(import.meta.url));
const root = join(__dirname, "..", "..");
const OFFICIAL = JSON.parse(
  readFileSync(join(root, "data/library/enterprise-official-counts.json"), "utf8")
);
const CHAPTER_DIEU_SPECS = JSON.parse(
  readFileSync(join(root, "data/library/enterprise-chapter-dieu-specs.json"), "utf8")
);
const PAGES = join(root, "data", "library", "pages");
const SNIPPET = join(root, "data", "library", ".drive-batch-e-snippet.json");
const VERIFY_EXTRA = join(root, "data", "library", ".enterprise-verify-counts.json");

const VBHN_INTRO = `<p class="legal-source-note">Văn bản hợp nhất chính thức (67/VBHN-VPQH) hợp nhất Luật Doanh nghiệp 59/2020/QH14 với các luật sửa đổi 03/2022/QH15 và 76/2025/QH15 (căn cứ và chú thích trong bản hợp nhất). Văn bản gốc: <a href="/doanh-nghiep-dau-tu/doanh-nghiep/luat-76-2025/">76/2025/QH15</a>.</p>`;

const DT143_INTRO = `<p class="legal-source-note">Luật Đầu tư 143/2025/QH15 thay thế Luật Đầu tư 61/2020/QH14. Văn bản gốc: <a href="https://congbao.chinhphu.vn/van-ban/luat-so-143-2025-qh15-468703.htm" rel="noopener">Công báo điện tử</a>.</p>`;

/** @type {import('./import-legal-document.mjs').LegalDocSpec[]} */
const DOCS = [
  {
    prefix: "/doanh-nghiep-dau-tu/doanh-nghiep/luat-dn-vbhn-67/",
    section: "luat-dn-vbhn-67",
    title: "Văn bản hợp nhất 67/VBHN-VPQH — Luật Doanh nghiệp",
    format: "plain",
    introHtml: VBHN_INTRO,
    metadata: {
      documentNumber: "67/VBHN-VPQH",
      documentType: "Văn bản hợp nhất",
      status: "Còn hiệu lực",
      issuedDate: "15/08/2025",
    },
  },
  {
    prefix: "/doanh-nghiep-dau-tu/doanh-nghiep/luat-76-2025/",
    section: "luat-dn-76-2025",
    title: "Luật 76/2025/QH15 sửa đổi, bổ sung một số điều của Luật Doanh nghiệp",
    format: "plain",
    enterpriseRel: "76_2025_QH15_659899.doc",
    enterpriseFolder: "dn",
    metadata: {
      documentNumber: "76/2025/QH15",
      documentType: "Luật",
      status: "Còn hiệu lực",
      issuedDate: "17/06/2025",
    },
  },
  {
    prefix: "/doanh-nghiep-dau-tu/doanh-nghiep/luat-68-2014/",
    section: "luat-dn-68-2014",
    title: "Luật Doanh nghiệp 68/2014/QH13 (lịch sử)",
    format: "plain",
    superseded: true,
    replacedBy: "/doanh-nghiep-dau-tu/doanh-nghiep/luat-dn-vbhn-67/",
    replacedByLabel: "Văn bản hợp nhất 67/VBHN-VPQH — Luật Doanh nghiệp",
    metadata: {
      documentNumber: "68/2014/QH13",
      documentType: "Luật",
      status: "Hết hiệu lực",
      issuedDate: "26/11/2014",
    },
  },
  {
    prefix: "/doanh-nghiep-dau-tu/dau-tu/luat-143-2025/",
    section: "luat-dau-tu-143",
    title: "Luật Đầu tư 143/2025/QH15",
    format: "plain",
    introHtml: DT143_INTRO,
    metadata: {
      documentNumber: "143/2025/QH15",
      documentType: "Luật",
      status: "Còn hiệu lực",
      issuedDate: "17/06/2025",
    },
  },
  {
    prefix: "/doanh-nghiep-dau-tu/dau-tu/luat-67-2014/",
    section: "luat-dau-tu-67-2014",
    title: "Luật Đầu tư 67/2014/QH13 (lịch sử)",
    format: "plain",
    superseded: true,
    replacedBy: "/doanh-nghiep-dau-tu/dau-tu/luat-143-2025/",
    replacedByLabel: "Luật Đầu tư 143/2025/QH15",
    metadata: {
      documentNumber: "67/2014/QH13",
      documentType: "Luật",
      status: "Hết hiệu lực",
      issuedDate: "26/11/2014",
    },
  },
  {
    prefix: "/doanh-nghiep-dau-tu/dau-tu/luat-61-2020/",
    section: "luat-dau-tu-61-2020",
    title: "Luật Đầu tư 61/2020/QH14 (lịch sử)",
    format: "plain",
    superseded: true,
    replacedBy: "/doanh-nghiep-dau-tu/dau-tu/luat-143-2025/",
    replacedByLabel: "Luật Đầu tư 143/2025/QH15",
    metadata: {
      documentNumber: "61/2020/QH14",
      documentType: "Luật",
      status: "Hết hiệu lực",
      issuedDate: "17/06/2020",
    },
  },
];

async function main() {
  const manifestSnippet = [];

  writePage(PAGES, {
    id: pathToId("/doanh-nghiep-dau-tu/"),
    path: "/doanh-nghiep-dau-tu/",
    section: "doanh-nghiep-dau-tu",
    docType: "crown_original",
    title: "Doanh nghiệp & Đầu tư",
    metadata: null,
    contentHtml:
      "<p>Tuyển tập Luật Doanh nghiệp và Luật Đầu tư hiện hành cùng các văn bản đã thay thế, tra cứu theo chương và điều.</p>",
    wordCount: 24,
  });
  manifestSnippet.push({
    path: "/doanh-nghiep-dau-tu/",
    docType: "crown_original",
    section: "doanh-nghiep-dau-tu",
  });

  const hubs = [
    {
      path: "/doanh-nghiep-dau-tu/doanh-nghiep/",
      id: "doanh-nghiep",
      title: "Luật Doanh nghiệp",
      blurb: "Văn bản hợp nhất Luật Doanh nghiệp hiện hành và Luật 68/2014/QH13 (hết hiệu lực).",
    },
    {
      path: "/doanh-nghiep-dau-tu/dau-tu/",
      id: "dau-tu",
      title: "Luật Đầu tư",
      blurb: "Luật Đầu tư 143/2025/QH15 và các luật tiền nhiệm 67/2014, 61/2020.",
    },
  ];

  const hubDocs = (hubPath) =>
    DOCS.filter((d) => d.prefix.startsWith(hubPath) && d.prefix !== hubPath).map((d) => {
      const o = OFFICIAL[d.section] || {};
      const md = d.metadata || {};
      return {
        href: d.prefix,
        number: md.documentNumber || "",
        name: d.title.replace(/\s*\(.*\)\s*$/, "").trim(),
        status: md.status || "Còn hiệu lực",
        issued: md.issuedDate || "",
        dieu: o.expectedDieu,
      };
    });

  function hubHtml(h) {
    const docs = hubDocs(h.path);
    const intro = `<p>${esc(h.blurb)}</p>`;
    const rows = docs
      .map(
        (d) =>
          `<tr><td><a href="${esc(d.href)}">${esc(d.number)}</a></td><td><a href="${esc(d.href)}">${esc(d.name)}</a></td><td>${esc(d.issued)}</td><td>${esc(d.status)}</td></tr>`
      )
      .join("");
    return `<section class="crown-block">${intro}<table class="legal-index"><thead><tr><th>Số hiệu</th><th>Tên văn bản</th><th>Ngày ban hành</th><th>Hiệu lực</th></tr></thead><tbody>${rows}</tbody></table></section>`;
  }

  for (const h of hubs) {
    const body = hubHtml(h);
    writePage(PAGES, {
      id: pathToId(h.path),
      path: h.path,
      section: h.id,
      docType: "crown_original",
      title: h.title,
      metadata: null,
      contentHtml: body,
      wordCount: wc(body),
    });
    manifestSnippet.push({ path: h.path, docType: "crown_original", section: h.id });
  }

  let importFailures = 0;
  for (const spec of DOCS) {
    try {
      const official = OFFICIAL[spec.section] || {};
      const ranged = CHAPTER_DIEU_SPECS[spec.section] || {};
      const specWithCounts = {
        ...spec,
        expectedDieu: spec.expectedDieu ?? ranged.expectedDieu ?? official.expectedDieu,
        expectedChapters: official.chapters ?? ranged.chapters,
        expectedPhuLuc: official.phuLuc ?? ranged.phuLuc,
        chapterDieuRanges: undefined,
      };
      const r = await importLegalDocument(PAGES, manifestSnippet, specWithCounts);
      console.log("OK", spec.prefix, r.format, r.chapters ?? "-", "điều", r.dieu ?? official.expectedDieu);
    } catch (e) {
      importFailures += 1;
      console.error("FAIL", spec.prefix, e.message);
    }
  }
  if (importFailures) process.exit(1);

  const verifyCounts = {};
  const prefixBySection = Object.fromEntries(DOCS.map((d) => [d.section, d.prefix]));
  for (const [section, v] of VERIFY_REGISTRY) {
    const o = OFFICIAL[section] || {};
    verifyCounts[section] = {
      expectedDieu: v.expectedDieu,
      chapters: v.chapters ?? 0,
      ...(v.phuLuc != null ? { phuLuc: v.phuLuc } : {}),
      sourceUrl: o.sourceUrl,
      prefix: prefixBySection[section] || v.prefix,
    };
  }
  writeFileSync(VERIFY_EXTRA, JSON.stringify(verifyCounts, null, 2) + "\n");
  writeFileSync(SNIPPET, JSON.stringify(manifestSnippet, null, 2) + "\n");

  spawnSync("node", [join(__dirname, "merge-drive-manifest.mjs"), "e"], {
    stdio: "inherit",
    cwd: root,
  });
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});