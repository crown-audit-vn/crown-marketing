#!/usr/bin/env node
/**
 * Batch D — Thuế (Drive folder 6).
 */
import { mkdirSync, writeFileSync, readdirSync, unlinkSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { importLegalDocument, countDieuInPlain, VERIFY_REGISTRY } from "./import-legal-document.mjs";
import { readTaxText } from "./drive-batch2-path.mjs";
import { writePage, pathToId, wc, esc } from "./legal-import-common.mjs";

const __dirname = dirname(fileURLToPath(import.meta.url));
const root = join(__dirname, "..", "..");
const OFFICIAL = JSON.parse(
  readFileSync(join(root, "data/library/tax-official-counts.json"), "utf8")
);
const CHAPTER_DIEU_SPECS = JSON.parse(
  readFileSync(join(root, "data/library/tax-chapter-dieu-specs.json"), "utf8")
);
const PAGES = join(root, "data", "library", "pages");
const SNIPPET = join(root, "data", "library", ".drive-batch-d-snippet.json");
const VERIFY_EXTRA = join(root, "data", "library", ".tax-verify-counts.json");

const SKIPPED = [];

function skip(file, reason) {
  SKIPPED.push({ file, reason });
}

/** @type {import('./import-legal-document.mjs').LegalDocSpec[]} */
const DOCS = [
  // —— Quản lý thuế ——
  {
    prefix: "/thue/quan-ly-thue/luat-108-2025/",
    section: "luat-qlt-108",
    title: "Luật Quản lý thuế 108/2025/QH15",
    taxRel: "Luật quản lý thuế/108_2025_QH15_675268.doc",
    format: "plain",
    metadata: {
      documentNumber: "108/2025/QH15",
      documentType: "Luật",
      status: "Còn hiệu lực",
    },
  },
  {
    prefix: "/thue/quan-ly-thue/nd-252-2026/",
    section: "nd-252-2026",
    title: "Nghị định 252/2026/NĐ-CP",
    taxRel: "Luật quản lý thuế/Nghị-định-252-2026-NĐ-CP.pdf",
    format: "plain",
    metadata: { documentNumber: "252/2026/NĐ-CP", documentType: "Nghị định", status: "Còn hiệu lực" },
  },
  {
    prefix: "/thue/quan-ly-thue/tt-89-2026/",
    section: "tt-89-2026",
    title: "Thông tư 89/2026/TT-BTC",
    taxRel: "Luật quản lý thuế/89_2026_TT-BTC_714011_HD NĐ 252.doc",
    format: "plain",
    metadata: { documentNumber: "89/2026/TT-BTC", documentType: "Thông tư", status: "Còn hiệu lực" },
  },
  // —— Hóa đơn điện tử ——
  {
    prefix: "/thue/hoa-don-dien-tu/nd-125-2020/",
    section: "nd-125-2020",
    title: "Nghị định 125/2020/NĐ-CP (xử phạt thuế, hóa đơn)",
    taxRel: "Hóa đơn điện tử/125.signed.pdf",
    format: "plain",
    metadata: { documentNumber: "125/2020/NĐ-CP", status: "Còn hiệu lực" },
  },
  {
    prefix: "/thue/hoa-don-dien-tu/nd-310-2025/",
    section: "nd-310-2025",
    title: "Nghị định 310/2025/NĐ-CP (sửa NĐ 125/2020)",
    taxRel: "Hóa đơn điện tử/310-cp.signed.pdf",
    format: "plain",
    metadata: { documentNumber: "310/2025/NĐ-CP", status: "Còn hiệu lực" },
  },
  {
    prefix: "/thue/hoa-don-dien-tu/nd-254-2026/",
    section: "nd-254-2026",
    title: "Nghị định 254/2026/NĐ-CP (hóa đơn, chứng từ điện tử)",
    taxRel: "Hóa đơn điện tử/254-ndcp.signed.pdf",
    format: "plain",
    metadata: { documentNumber: "254/2026/NĐ-CP", status: "Còn hiệu lực" },
  },
  {
    prefix: "/thue/hoa-don-dien-tu/tt-91-2026/",
    section: "tt-91-2026",
    title: "Thông tư 91/2026/TT-BTC (hóa đơn điện tử)",
    taxRel: "Hóa đơn điện tử/91-btc.signed.pdf",
    format: "plain",
    metadata: { documentNumber: "91/2026/TT-BTC", status: "Còn hiệu lực" },
  },
  // —— GTGT ——
  {
    prefix: "/thue/thue-gtgt/luat-48-2024/",
    section: "luat-gtgt-48",
    title: "Luật Thuế GTGT 48/2024/QH15",
    taxRel: "Thuế GTGT/Luật thuế GTGT 48.2024.docx",
    format: "plain",
    metadata: { documentNumber: "48/2024/QH15", status: "Còn hiệu lực" },
  },
  {
    prefix: "/thue/thue-gtgt/luat-149-2025/",
    section: "luat-gtgt-149",
    title: "Luật 149/2025/QH15 (sửa Luật Thuế GTGT)",
    taxRel: "Thuế GTGT/Luật thuế GTGT 149sửa đổi luật 48.docx",
    format: "plain",
    metadata: { documentNumber: "149/2025/QH15", status: "Còn hiệu lực" },
  },
  {
    prefix: "/thue/thue-gtgt/nd-181-2025/",
    section: "nd-181-2025",
    title: "Nghị định 181/2025/NĐ-CP (chi tiết Luật Thuế GTGT)",
    taxRel: "Thuế GTGT/181_2025_ND-CP_646124.doc",
    format: "plain",
    metadata: { documentNumber: "181/2025/NĐ-CP", status: "Còn hiệu lực" },
  },
  {
    prefix: "/thue/thue-gtgt/nd-359-2025/",
    section: "nd-359-2025",
    title: "Nghị định 359/2025/NĐ-CP (sửa NĐ 181/2025)",
    taxRel: "Thuế GTGT/Nghi-dinh-359-a.pdf",
    format: "plain",
    metadata: { documentNumber: "359/2025/NĐ-CP", status: "Còn hiệu lực" },
  },
  {
    prefix: "/thue/thue-gtgt/nd-144-2026/",
    section: "nd-144-2026",
    title: "Nghị định 144/2026/NĐ-CP (sửa NĐ 181/2025)",
    taxRel: "Thuế GTGT/144-ndcp.signed.pdf",
    format: "plain",
    metadata: { documentNumber: "144/2026/NĐ-CP", status: "Còn hiệu lực" },
  },
  {
    prefix: "/thue/thue-gtgt/tt-69-2025/",
    section: "tt-69-2025",
    title: "Thông tư 69/2025/TT-BTC (hướng dẫn Luật Thuế GTGT)",
    taxRel: "Thuế GTGT/69-btc.signed.pdf",
    format: "plain",
    metadata: { documentNumber: "69/2025/TT-BTC", status: "Còn hiệu lực" },
  },
  {
    prefix: "/thue/thue-gtgt/nd-174-2025/",
    section: "nd-174-2025",
    title: "Nghị định 174/2025/NĐ-CP (giảm thuế GTGT theo NQ 204/2025)",
    taxRel: "Thuế GTGT/174_2025_ND-CP_663151.docx",
    format: "docx",
    metadata: { documentNumber: "174/2025/NĐ-CP", status: "Còn hiệu lực" },
  },
  {
    prefix: "/thue/thue-gtgt/nd-117-2025/",
    section: "nd-117-2025",
    title: "Nghị định 117/2025/NĐ-CP (thuế hộ, cá nhân TMĐT)",
    taxRel: "Thuế GTGT/117_2025_ND-CP_641913.docx",
    format: "docx",
    metadata: { documentNumber: "117/2025/NĐ-CP", status: "Còn hiệu lực" },
  },
  // —— TNCN ——
  {
    prefix: "/thue/thue-tncn/luat-109-2025/",
    section: "luat-tncn-109",
    title: "Luật Thuế TNCN 109/2025/QH15",
    taxRel: "Thuế TNCN/109_2025_QH15_665870.docx",
    format: "docx",
    metadata: { documentNumber: "109/2025/QH15", status: "Còn hiệu lực" },
  },
  {
    prefix: "/thue/thue-tncn/nd-253-2026/",
    section: "nd-253-2026",
    title: "Nghị định 253/2026/NĐ-CP (chi tiết Luật Thuế TNCN)",
    taxRel: "Thuế TNCN/253_2026_ND-CP_699193.doc",
    format: "plain",
    metadata: { documentNumber: "253/2026/NĐ-CP", status: "Còn hiệu lực" },
  },
  {
    prefix: "/thue/thue-tncn/tt-87-2026/",
    section: "tt-87-2026",
    title: "Thông tư 87/2026/TT-BTC (chi tiết Luật Thuế TNCN)",
    taxRel: "Thuế TNCN/TT87_2026_TT-BTC_713265.doc",
    format: "plain",
    metadata: { documentNumber: "87/2026/TT-BTC", status: "Còn hiệu lực" },
  },
  {
    prefix: "/thue/thue-tncn/luat-04-2007/",
    section: "luat-tncn-04-2007",
    title: "Luật Thuế TNCN 04/2007/QH12 (hết hiệu lực)",
    taxRel: "Thuế TNCN/04_2007_QH12_59652_Luật cũ.docx",
    format: "plain",
    superseded: true,
    replacedBy: "/thue/thue-tncn/luat-109-2025/",
    replacedByLabel: "Luật Thuế TNCN 109/2025/QH15",
    metadata: { documentNumber: "04/2007/QH12", status: "Hết hiệu lực" },
  },
  {
    prefix: "/thue/thue-tncn/nd-65-2013/",
    section: "nd-65-2013",
    title: "Nghị định 65/2013/NĐ-CP (hướng dẫn Luật TNCN cũ — hết hiệu lực)",
    taxRel: "Thuế TNCN/65_2013_ND-CP_196609_hd cho luật cũ.docx",
    format: "plain",
    superseded: true,
    replacedBy: "/thue/thue-tncn/nd-253-2026/",
    replacedByLabel: "Nghị định 253/2026/NĐ-CP",
    metadata: { documentNumber: "65/2013/NĐ-CP", status: "Hết hiệu lực" },
  },
  // —— TNDN ——
  {
    prefix: "/thue/thue-tndn/luat-67-2025/",
    section: "luat-tndn-67",
    title: "Luật Thuế TNDN 67/2025/QH15",
    taxRel: "Thuế TNDN/Luật TNDN 67_2025_QH15_580594.doc",
    format: "plain",
    metadata: { documentNumber: "67/2025/QH15", status: "Còn hiệu lực" },
  },
  {
    prefix: "/thue/thue-tndn/nd-320-2025/",
    section: "nd-320-2025",
    title: "Nghị định 320/2025/NĐ-CP (chi tiết Luật Thuế TNDN)",
    taxRel: "Thuế TNDN/320_2025_ND-CP_665051.doc",
    format: "plain",
    metadata: { documentNumber: "320/2025/NĐ-CP", status: "Còn hiệu lực" },
  },
  {
    prefix: "/thue/thue-tndn/tt-20-2026/",
    section: "tt-20-2026",
    title: "Thông tư 20/2026/TT-BTC (chi tiết Luật Thuế TNDN)",
    taxRel: "Thuế TNDN/20_2026_TT-BTC_672539.doc",
    format: "plain",
    metadata: { documentNumber: "20/2026/TT-BTC", status: "Còn hiệu lực" },
  },
  {
    prefix: "/thue/thue-tndn/nd-141-2026/",
    section: "nd-141-2026",
    title: "Nghị định 141/2026/NĐ-CP (sửa NĐ 68/2026, NĐ 320/2025)",
    taxRel: "Thuế TNDN/141_2026_ND-CP_703882.doc",
    format: "plain",
    metadata: { documentNumber: "141/2026/NĐ-CP", status: "Còn hiệu lực" },
  },
  {
    prefix: "/thue/thue-tndn/nq-43-2026/",
    section: "nq-43-2026",
    title: "Nghị quyết 43/2026/QH16 (giảm thuế TNCN, TNDN)",
    taxRel: "Thuế TNDN/nq43vegiamthuetncntndn.signed.pdf",
    format: "plain",
    metadata: { documentNumber: "43/2026/QH16", status: "Còn hiệu lực" },
  },
  // —— XNK ——
  {
    prefix: "/thue/thue-xnk/luat-vbhn-96-2026/",
    section: "luat-xnk-vbhn",
    title: "Văn bản hợp nhất 96/VBHN-VPQH — Luật Thuế XNK",
    taxRel: "Thuế XNK, TTĐB, TTN/Thuế XNK/96_Luật thuế XK-NK.docx",
    format: "plain",
    metadata: { documentNumber: "96/VBHN-VPQH", status: "Còn hiệu lực" },
  },
  {
    prefix: "/thue/thue-xnk/nd-134-2016/",
    section: "nd-134-2016",
    title: "Nghị định 134/2016/NĐ-CP (chi tiết Luật Thuế XNK)",
    taxRel: "Thuế XNK, TTĐB, TTN/Thuế XNK/134_2016_ND-CP_323602.docx",
    format: "docx",
    metadata: { documentNumber: "134/2016/NĐ-CP", status: "Còn hiệu lực" },
  },
  {
    prefix: "/thue/thue-xnk/nd-18-2021/",
    section: "nd-18-2021",
    title: "Nghị định 18/2021/NĐ-CP (sửa NĐ 134/2016)",
    taxRel: "Thuế XNK, TTĐB, TTN/Thuế XNK/18_2021_ND-CP_386321.docx",
    format: "plain",
    metadata: { documentNumber: "18/2021/NĐ-CP", status: "Còn hiệu lực" },
  },
  {
    prefix: "/thue/thue-xnk/nd-182-2025/",
    section: "nd-182-2025",
    title: "Nghị định 182/2025/NĐ-CP (sửa NĐ 134/2016)",
    taxRel: "Thuế XNK, TTĐB, TTN/Thuế XNK/182_2025_ND-CP_663503.docx",
    format: "docx",
    metadata: { documentNumber: "182/2025/NĐ-CP", status: "Còn hiệu lực" },
  },
  {
    prefix: "/thue/thue-xnk/nd-26-2023/",
    section: "nd-26-2023",
    title: "Nghị định 26/2023/NĐ-CP (biểu thuế XNK ưu đãi)",
    taxRel: "Thuế XNK, TTĐB, TTN/Thuế XNK/26_2023_ND-CP_548616.doc",
    format: "plain",
    metadata: { documentNumber: "26/2023/NĐ-CP", status: "Còn hiệu lực" },
  },
  {
    prefix: "/thue/thue-xnk/nd-108-2025/",
    section: "nd-108-2025",
    title: "Nghị định 108/2025/NĐ-CP (sửa NĐ 26/2023)",
    taxRel: "Thuế XNK, TTĐB, TTN/Thuế XNK/108_2025_ND-CP_657488.docx",
    format: "docx",
    metadata: { documentNumber: "108/2025/NĐ-CP", status: "Còn hiệu lực" },
  },
  {
    prefix: "/thue/thue-xnk/nd-73-2025/",
    section: "nd-73-2025",
    title: "Nghị định 73/2025/NĐ-CP (sửa biểu thuế NK ưu đãi)",
    taxRel: "Thuế XNK, TTĐB, TTN/Thuế XNK/73_2025_ND-CP_649748.doc",
    format: "plain",
    metadata: { documentNumber: "73/2025/NĐ-CP", status: "Còn hiệu lực" },
  },
  // —— TTĐB ——
  {
    prefix: "/thue/thue-ttdb/luat-vbhn-111-2026/",
    section: "luat-ttdb-vbhn",
    title: "Văn bản hợp nhất 111/VBHN-VPQH — Luật Thuế TTĐB",
    taxRel: "Thuế XNK, TTĐB, TTN/Thuế TTĐB/111-vbhn-vpqh.pdf",
    format: "plain",
    metadata: { documentNumber: "111/VBHN-VPQH", status: "Còn hiệu lực" },
  },
  {
    prefix: "/thue/thue-ttdb/nd-360-2025/",
    section: "nd-360-2025",
    title: "Nghị định 360/2025/NĐ-CP (chi tiết Luật Thuế TTĐB)",
    taxRel: "Thuế XNK, TTĐB, TTN/Thuế TTĐB/360_2025_ND-CP_318217.docx",
    format: "plain",
    metadata: { documentNumber: "360/2025/NĐ-CP", status: "Còn hiệu lực" },
  },
  {
    prefix: "/thue/thue-ttdb/nq-45-2026/",
    section: "nq-45-2026",
    title: "Nghị quyết 45/2026/NQ-CP (thuế TTĐB đối với xăng)",
    taxRel: "Thuế XNK, TTĐB, TTN/Thuế TTĐB/45_2026_nq-cp_31102026-signed.signed.pdf",
    format: "plain",
    metadata: { documentNumber: "45/2026/NQ-CP", status: "Còn hiệu lực" },
  },
  // —— Thuế tài nguyên ——
  {
    prefix: "/thue/thue-tai-nguyen/vbhn-33-2026/",
    section: "vbhn-tt-33-2026",
    title: "Văn bản hợp nhất 33/2026/VBHN-TT-BTC — TT thuế tài nguyên",
    taxRel: "Thuế XNK, TTĐB, TTN/Thuế TTN/Văn-bản-hợp-nhất-33-2026-VBHN-TT-BTC.docx",
    format: "plain",
    metadata: { documentNumber: "33/2026/VBHN-TT-BTC", status: "Còn hiệu lực" },
  },
  {
    prefix: "/thue/thue-tai-nguyen/tt-135-2026/",
    section: "tt-135-2026",
    title: "Thông tư 135/2026/TT-BTC (sửa TT 152/2015)",
    taxRel: "Thuế XNK, TTĐB, TTN/Thuế TTN/135-2026-TT-BTC.pdf",
    format: "plain",
    metadata: { documentNumber: "135/2026/TT-BTC", status: "Còn hiệu lực" },
  },
];

async function main() {
  mkdirSync(PAGES, { recursive: true });
  for (const f of readdirSync(PAGES)) {
    if (f.startsWith("thue") && f.endsWith(".json")) unlinkSync(join(PAGES, f));
  }
  const manifestSnippet = [];

  // Hub pages
  const hubs = [
    {
      path: "/thue/",
      id: "thue",
      title: "Thuế",
      blurb:
        "Tra cứu Luật, Nghị định, Thông tư và văn bản hợp nhất về quản lý thuế, các sắc thuế, hóa đơn điện tử và tài nguyên — bản toàn văn có điều hướng chương, điều, phụ lục.",
    },
    {
      path: "/thue/quan-ly-thue/",
      title: "Quản lý thuế",
      blurb: "Luật Quản lý thuế và các văn bản hướng dẫn thi hành, quy định chi tiết về quản lý, khai thuế và cơ quan quản lý thuế.",
    },
    {
      path: "/thue/hoa-don-dien-tu/",
      title: "Hóa đơn, chứng từ điện tử",
      blurb: "Nghị định và Thông tư về hóa đơn, chứng từ điện tử, xử phạt vi phạm và kỹ thuật hóa đơn.",
    },
    {
      path: "/thue/thue-gtgt/",
      title: "Thuế GTGT",
      blurb: "Luật Thuế giá trị gia tăng, văn bản sửa đổi, nghị định chi tiết và các chính sách giảm thuế GTGT.",
    },
    {
      path: "/thue/thue-tncn/",
      title: "Thuế TNCN",
      blurb: "Luật Thuế thu nhập cá nhân hiện hành, văn bản chi tiết và các văn bản lịch sử (đã hết hiệu lực).",
    },
    {
      path: "/thue/thue-tndn/",
      title: "Thuế TNDN",
      blurb: "Luật Thuế thu nhập doanh nghiệp, nghị định và thông tư hướng dẫn, nghị quyết giảm thuế.",
    },
    {
      path: "/thue/thue-xnk/",
      title: "Thuế XNK",
      blurb: "Luật Thuế xuất khẩu, nhập khẩu, biểu thuế ưu đãi và các nghị định sửa đổi biểu thuế.",
    },
    {
      path: "/thue/thue-ttdb/",
      title: "Thuế tiêu thụ đặc biệt",
      blurb: "Luật Thuế TTĐB (văn bản hợp nhất), nghị định chi tiết và nghị quyết về thuế xăng.",
    },
    {
      path: "/thue/thue-tai-nguyen/",
      title: "Thuế tài nguyên",
      blurb: "Văn bản hợp nhất thông tư thuế tài nguyên và thông tư sửa đổi liên quan.",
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
    if (h.html) return h.html;
    const docs = hubDocs(h.path);
    const intro = `<p>${esc(h.blurb || `Tuyển tập văn bản quy phạm pháp luật về ${h.title.toLowerCase()} trên cổng thư viện Crown.`)}</p>`;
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
      section: h.id || "thue",
      docType: "crown_original",
      title: h.title,
      metadata: null,
      contentHtml: body,
      wordCount: wc(body),
    });
    manifestSnippet.push({ path: h.path, docType: "crown_original", section: "thue" });
  }

  skip("Hóa đơn điện tử/29.signed_02.pdf", "Công văn đính chính (không phải văn bản QPPL)");
  skip("Thuế GTGT/44 CĐ-CT_hết giảm thuế GTGT 8%.pdf", "Công điện điều hành, không phải văn bản QPPL");
  skip("Thuế GTGT/82_2025_ND-CP_643688.docx", "Chính sách gia hạn nộp thuế năm 2025 — không đăng theo plan");
  skip("Thuế TNCN/*pdf duplicates", "Trùng bản Word");
  skip("Thuận GTGT/pdf duplicates", "Trùng bản Word");
  skip("Luật quản lý thuế/*.pdf trùng Word", "Dùng bản Word hoặc text sạch");
  skip("Thuế XNK, TTĐB, TTN/Thuế TTN/152_2015_TT-BTC_292704.docx", "Thay bằng VBHN 33/2026");

  const report = [];
  let importFailures = 0;
  for (const spec of DOCS) {
    try {
      const official = OFFICIAL[spec.section] || {};
      const ranged = CHAPTER_DIEU_SPECS[spec.section] || {};
      const specWithCounts = {
        ...spec,
        expectedDieu: spec.expectedDieu ?? ranged.expectedDieu ?? official.expectedDieu,
        expectedChapters: ranged.ranges?.length ?? ranged.chapters ?? official.chapters,
        expectedPhuLuc: official.phuLuc ?? ranged.phuLuc,
        chapterDieuRanges: ranged.ranges,
      };
      const r = await importLegalDocument(PAGES, manifestSnippet, specWithCounts);
      let expected = spec.expectedDieu;
      if (expected == null && spec.taxRel) {
        try {
          expected = countDieuInPlain(readTaxText(spec.taxRel).text);
        } catch {
          /* */
        }
      }
      report.push({
        title: spec.title,
        prefix: spec.prefix,
        ...r,
        expectedDieu: expected,
      });
      console.log("OK", spec.prefix, r.format, r.chapters ?? "-", "điều", r.dieu ?? expected);
    } catch (e) {
      importFailures += 1;
      console.error("FAIL", spec.prefix, e.message);
      report.push({ title: spec.title, prefix: spec.prefix, error: e.message });
    }
  }
  if (importFailures) {
    console.error(`${importFailures} document(s) failed import — re-run after OCR extracts land in drive-batch2/extracted/`);
    process.exit(1);
  }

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

  writeFileSync(
    join(root, "data/library/.drive-batch-d-skipped.json"),
    JSON.stringify(SKIPPED, null, 2) + "\n"
  );
  writeFileSync(join(root, "data/library/.drive-batch-d-report.json"), JSON.stringify(report, null, 2) + "\n");

  spawnSync("node", [join(__dirname, "merge-drive-manifest.mjs"), "d"], {
    stdio: "inherit",
    cwd: root,
  });
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});