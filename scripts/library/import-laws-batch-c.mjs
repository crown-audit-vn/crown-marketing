#!/usr/bin/env node
/**
 * Batch C: laws & accounting regimes (full import).
 */
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { spawnSync } from "node:child_process";
import {
  DRIVE,
  pathToId,
  wc,
  plainToHtml,
  consolidationNotice,
  writePage,
  extractSection,
} from "./legal-import-common.mjs";
import {
  LUAT_88_CHAPTERS,
  LUAT_67_CHAPTERS,
  normalizePlainLawText,
  splitLawByChapterSpec,
  splitChaptersPlainNormalized,
  plainLawTextToHtml,
  parseLuat56Amendments,
  applyAmendmentIndex,
} from "./legal-plain-text.mjs";
import { importRegimeFromDocx } from "./import-regime-docx.mjs";
import { mammothHtml, splitPhuLucHtml } from "./legal-import-common.mjs";

const __dirname = dirname(fileURLToPath(import.meta.url));
const root = join(__dirname, "..", "..");
const PAGES = join(root, "data", "library", "pages");
const REGIME_DIR = join(DRIVE, "2. Chế độ kế toán");
const KT_TEXT = join(DRIVE, "text/9. Kiểm toán độc lập");

function escHtml(s) {
  return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

async function main() {
  mkdirSync(PAGES, { recursive: true });
  const manifestSnippet = [];

  const l67 = readFileSync(join(KT_TEXT, "67-2011-QH12 Kiểm toán độc lập.doc.txt"), "utf8");
  const l56Raw = readFileSync(join(KT_TEXT, "56-2024-QH15 Kiểm toán độc lập.pdf.txt"), "utf8");
  const l56 = normalizePlainLawText(l56Raw);
  const l67Amend = extractSection(
    l56,
    /Điều 3\.\s*Sửa đổi, bổ sung một số điều của Luật Kiểm toán độc lập/i,
    /Điều 4\.\s*Sửa đổi, bổ sung một số điều của Luật Ngân sách/i
  );
  const amendKtdl56 = parseLuat56Amendments(l67Amend);

  const ktRoot = "/kiem-toan/luat-kiem-toan-doc-lap/";
  const noticeKtdl = consolidationNotice({
    base: "Luật Kiểm toán độc lập 67/2011/QH12",
    baseHref: ktRoot,
    amending: "Luật 56/2024/QH15",
    amendingHref: "#amend-56-2024",
  });
  writePage(PAGES, {
    id: pathToId(ktRoot),
    path: ktRoot,
    section: "luat-kiem-toan-doc-lap",
    docType: "legal_full",
    title: "Luật Kiểm toán độc lập (hợp nhất 67/2011 – 56/2024)",
    metadata: {
      documentNumber: "67/2011/QH12",
      documentTitle: "Luật Kiểm toán độc lập",
      documentType: "Luật",
      issuingAuthority: "Quốc hội",
      issueDate: "2011-03-29",
      status: "Còn hiệu lực",
      consolidatedWith: ["56/2024/QH15"],
    },
    contentHtml:
      noticeKtdl +
      `<div class="legal-amendment" id="amend-56-2024" data-amending="56/2024/QH15"><h2>Các quy định sửa đổi, bổ sung (Luật 56/2024/QH15)</h2>${plainLawTextToHtml(l67Amend, { skipNormalize: true })}</div>` +
      `<p><a href="${ktRoot}chuong-1/">Bắt đầu tại Chương I →</a></p>`,
    wordCount: wc(l67Amend),
  });
  manifestSnippet.push({ path: ktRoot, docType: "legal_full", section: "luat-kiem-toan-doc-lap" });

  for (const ch of splitLawByChapterSpec(l67, LUAT_67_CHAPTERS)) {
    const chPath = `${ktRoot}${ch.slug}/`;
    let body = plainLawTextToHtml(ch.text);
    body = applyAmendmentIndex(body, amendKtdl56, "56/2024/QH15");
    const p = writePage(PAGES, {
      id: pathToId(chPath),
      path: chPath,
      section: "luat-kiem-toan-doc-lap",
      docType: "legal_full",
      title: `${ch.pageTitle} — Luật Kiểm toán độc lập 67/2011`,
      metadata: null,
      contentHtml: body,
      wordCount: wc(body),
    });
    manifestSnippet.push({ path: chPath, title: p.title, docType: "legal_full" });
  }

  const nd17 = readFileSync(
    join(KT_TEXT, "17-2012-NĐ-CP Thi hành Luật Kiểm toán độc lập.doc.txt"),
    "utf8"
  );
  const nd90Path = join(KT_TEXT, "90-2025-NĐ-CP-full.txt");
  const nd90 = readFileSync(
    nd90Path,
    "utf8"
  ).trim();
  const ndRoot = "/kiem-toan/nd-17-2012/";
  const nd90Root = "/kiem-toan/nd-90-2025/";
  const ndNotice = consolidationNotice({
    base: "Nghị định 17/2012/NĐ-CP",
    baseHref: ndRoot,
    amending: "Nghị định 90/2025/NĐ-CP",
    amendingHref: nd90Root,
  });
  writePage(PAGES, {
    id: pathToId(ndRoot),
    path: ndRoot,
    section: "nd-17-2012",
    docType: "legal_full",
    title: "Nghị định 17/2012/NĐ-CP (hợp nhất với NĐ 90/2025)",
    metadata: {
      documentNumber: "17/2012/NĐ-CP",
      documentType: "Nghị định",
      issuingAuthority: "Chính phủ",
      status: "Còn hiệu lực",
      consolidatedWith: ["90/2025/NĐ-CP"],
    },
    contentHtml:
      ndNotice +
      `<div class="legal-amendment" id="amend-nd90" data-amending="90/2025/NĐ-CP"><h2>Sửa đổi, bổ sung (NĐ 90/2025/NĐ-CP)</h2>${plainLawTextToHtml(nd90)}</div>`,
    wordCount: wc(nd17),
  });
  manifestSnippet.push({ path: ndRoot, docType: "legal_full", section: "nd-17-2012" });

  writePage(PAGES, {
    id: pathToId(nd90Root),
    path: nd90Root,
    section: "nd-17-2012",
    docType: "legal_full",
    title: "Nghị định 90/2025/NĐ-CP (toàn văn)",
    metadata: {
      documentNumber: "90/2025/NĐ-CP",
      documentType: "Nghị định",
      issuingAuthority: "Chính phủ",
      status: "Còn hiệu lực",
      amends: "17/2012/NĐ-CP",
    },
    contentHtml: plainLawTextToHtml(nd90),
    wordCount: wc(nd90),
  });
  manifestSnippet.push({ path: nd90Root, docType: "legal_full", section: "nd-17-2012" });

  const nd90Clause2 =
    nd90.match(/[""]2\.\s*Kiểm toán viên hành nghề[\s\S]*?[""]/)?.[0]?.replace(/^[""]|[""]$/g, "").trim() ||
    "2. Kiểm toán viên hành nghề không được ký báo cáo kiểm toán cho một đơn vị được kiểm toán quá 05 năm liên tục.";

  for (const ch of splitChaptersPlainNormalized(nd17)) {
    const chPath = `${ndRoot}${ch.slug}/`;
    let body = plainLawTextToHtml(ch.text);
  if (ch.num === 2) {
      body = body.replace(
        /(<h2 id="dieu-16"[^>]*>[\s\S]*?<p>)2\.[^<]*/i,
        `$1<span class="legal-amended" data-amending="90/2025/NĐ-CP">${escHtml(nd90Clause2)}</span>`
      );
    }
    if (ch.num === 1) {
      const addBlock = `<p class="legal-amended" data-amending="90/2025/NĐ-CP"><strong>Bổ sung theo NĐ 90/2025 (Điều 15):</strong> điểm đ khoản 1; khoản 7; khoản 8 — xem <a href="/kiem-toan/nd-90-2025/">NĐ 90/2025</a>.</p>`;
      body = body.replace(/(<h2 id="dieu-15"[^>]*>[^<]+<\/h2>)/i, `$1${addBlock}`);
    }
    const p = writePage(PAGES, {
      id: pathToId(chPath),
      path: chPath,
      section: "nd-17-2012",
      docType: "legal_full",
      title: `${ch.pageTitle} — NĐ 17/2012/NĐ-CP`,
      metadata: null,
      contentHtml: body,
      wordCount: wc(body),
    });
    manifestSnippet.push({ path: chPath, title: p.title, docType: "legal_full" });
  }

  const l88Path =
    join(DRIVE, "text/luat-ke-toan/88-2015-QH13-vbpl.txt");
  const l88 = readFileSync(l88Path, "utf8");
  const ktRootPath = "/ke-toan/luat-ke-toan/";
  const l56kt = extractSection(
    l56,
    /Điều 2\.\s*Sửa đổi, bổ sung một số điều của Luật Kế toán/i,
    /Điều 3\.\s*Sửa đổi, bổ sung một số điều của Luật Kiểm toán/i
  );
  const amendKt56 = parseLuat56Amendments(l56kt);
  writePage(PAGES, {
    id: pathToId(ktRootPath),
    path: ktRootPath,
    section: "luat-ke-toan",
    docType: "legal_full",
    title: "Luật Kế toán (hợp nhất 88/2015 – 56/2024)",
    metadata: {
      documentNumber: "88/2015/QH13",
      documentType: "Luật",
      status: "Còn hiệu lực",
      consolidatedWith: ["56/2024/QH15"],
    },
    contentHtml:
      consolidationNotice({
        base: "Luật Kế toán 88/2015/QH13",
        baseHref: ktRootPath,
        amending: "Luật 56/2024/QH15",
        amendingHref: "#amend-luat-kt-56",
      }) +
      `<div class="legal-amendment" id="amend-luat-kt-56" data-amending="56/2024/QH15"><h2>Các quy định sửa đổi, bổ sung Luật Kế toán (Luật 56/2024/QH15)</h2>${plainLawTextToHtml(l56kt, { skipNormalize: true })}</div>`,
    wordCount: wc(l56kt),
  });
  manifestSnippet.push({ path: ktRootPath, section: "luat-ke-toan", docType: "legal_full" });

  for (const ch of splitLawByChapterSpec(l88, LUAT_88_CHAPTERS)) {
    const chPath = `${ktRootPath}${ch.slug}/`;
    let body = plainLawTextToHtml(ch.text);
    body = applyAmendmentIndex(body, amendKt56, "56/2024/QH15");
    const p = writePage(PAGES, {
      id: pathToId(chPath),
      path: chPath,
      section: "luat-ke-toan",
      docType: "legal_full",
      title: `${ch.pageTitle} — Luật Kế toán 88/2015/QH13`,
      metadata: null,
      contentHtml: body,
      wordCount: wc(body),
    });
    manifestSnippet.push({ path: chPath, title: p.title, docType: "legal_full" });
  }

  const tt200Prefix = "/ke-toan/che-do-ke-toan/tt200-2014/";
  const tt200Root = {
    title: "Thông tư 200/2014/TT-BTC (hết hiệu lực)",
    metadata: {
      documentNumber: "200/2014/TT-BTC",
      documentType: "Thông tư",
      issuingAuthority: "Bộ Tài chính",
      issueDate: "2014-12-22",
      status: "Hết hiệu lực",
      replacedBy: "/ke-toan/che-do-ke-toan/tt99-2025/",
    },
    contentHtml: "",
  };
  await importRegimeFromDocx({
    docxFile: join(REGIME_DIR, "200_2014_TT-BTC_m_263599.docx"),
    prefix: tt200Prefix,
    section: "tt200-2014",
    rootPage: tt200Root,
    PAGES,
    manifestSnippet,
    plLayout: { 1: "account", 2: "bctc", 3: "voucher", 4: "book" },
  });

  const tt133Prefix = "/ke-toan/che-do-ke-toan/tt133-2016/";
  await importRegimeFromDocx({
    docxFile: join(REGIME_DIR, "133_2016_TT-BTC_284997.docx"),
    prefix: tt133Prefix,
    section: "tt133-2016",
    rootPage: {
      title: "Thông tư 133/2016/TT-BTC",
      metadata: {
        documentNumber: "133/2016/TT-BTC",
        documentType: "Thông tư",
        issuingAuthority: "Bộ Tài chính",
        issueDate: "2016-08-26",
        status: "Còn hiệu lực",
      },
      contentHtml: "",
    },
    PAGES,
    manifestSnippet,
  });

  const tt202Prefix = "/ke-toan/che-do-ke-toan/tt202-2014/";
  const tt43Html = await mammothHtml(join(REGIME_DIR, "43_2026_TT-BTC_703170.docx"));
  const tt43Pl = splitPhuLucHtml(tt43Html);
  const phuLucOverrides = {};
  if (tt43Pl.get(1)) phuLucOverrides[1] = tt43Pl.get(1);
  if (tt43Pl.get(2)) phuLucOverrides[2] = tt43Pl.get(2);

  await importRegimeFromDocx({
    docxFile: join(REGIME_DIR, "202_2014_TT-BTC_263617.docx"),
    prefix: tt202Prefix,
    section: "tt202-2014",
    rootPage: {
      title: "Thông tư 202/2014/TT-BTC (hợp nhất với TT 43/2026)",
      metadata: {
        documentNumber: "202/2014/TT-BTC",
        documentType: "Thông tư",
        status: "Còn hiệu lực",
        consolidatedWith: ["43/2026/TT-BTC"],
      },
      contentHtml: "",
    },
    extraRootHtml: consolidationNotice({
      base: "Thông tư 202/2014/TT-BTC",
      baseHref: tt202Prefix,
      amending: "Thông tư 43/2026/TT-BTC",
      amendingHref: `${tt202Prefix}sua-doi-tt43-2026/`,
    }),
    phuLucOverrides,
    PAGES,
    manifestSnippet,
  });

  writePage(PAGES, {
    id: pathToId(`${tt202Prefix}sua-doi-tt43-2026/`),
    path: `${tt202Prefix}sua-doi-tt43-2026/`,
    section: "tt202-2014",
    docType: "legal_full",
    title: "Thông tư 43/2026/TT-BTC — sửa đổi TT 202/2014",
    metadata: { documentNumber: "43/2026/TT-BTC", status: "Còn hiệu lực" },
    contentHtml: `<div class="legal-amendment" data-amending="43/2026/TT-BTC">${tt43Html}</div>`,
    wordCount: wc(tt43Html),
  });
  manifestSnippet.push({ path: `${tt202Prefix}sua-doi-tt43-2026/`, docType: "legal_full" });

  writeFileSync(join(root, "data/library/.laws-manifest-snippet.json"), JSON.stringify(manifestSnippet, null, 2));
  console.log("imported", manifestSnippet.length, "pages");

  const merge = spawnSync("node", [join(__dirname, "merge-laws-manifest.mjs")], { stdio: "inherit", cwd: root });
  if (merge.status !== 0) process.exit(merge.status ?? 1);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});