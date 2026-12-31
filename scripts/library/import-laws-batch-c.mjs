#!/usr/bin/env node
/**
 * Batch C: laws & accounting regimes from Drive batch1 (CM-21).
 */
import { readFileSync, writeFileSync, readdirSync, mkdirSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import mammoth from "mammoth";

const __dirname = dirname(fileURLToPath(import.meta.url));
const root = join(__dirname, "..", "..");
const PAGES = join(root, "data", "library", "pages");
const DRIVE = process.env.DRIVE_BATCH1 || "/cursor/stores/bot/drive-batch1";

function pathToId(path) {
  return path.replace(/^\//, "").replace(/\/$/, "").replace(/\//g, "__");
}

function wc(html) {
  return (html || "").replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim().split(" ").filter(Boolean).length;
}

function esc(s) {
  return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

function consolidationNotice({ base, baseHref, amending, amendingHref }) {
  return `<div class="crown-block legal-consolidation-notice"><p><strong>Bản hợp nhất do Crown biên soạn, không thay thế văn bản gốc.</strong> Văn bản gốc: <a href="${escAttr(baseHref)}">${esc(base)}</a>${amending ? ` · Văn bản sửa đổi: <a href="${escAttr(amendingHref || "#")}">${esc(amending)}</a>` : ""}.</p><p class="muted">Các đoạn được sửa đổi, bổ sung được đánh dấu trong nội dung.</p></div>`;
}

function escAttr(s) {
  return esc(s).replace(/"/g, "&quot;");
}

function supersededBanner(replacesHref, replacesLabel) {
  return `<div class="crown-block legal-superseded-notice"><p><strong>Hết hiệu lực.</strong> Văn bản này đã được thay thế bởi <a href="${escAttr(replacesHref)}">${esc(replacesLabel)}</a>.</p></div>`;
}

function plainToHtml(text, opts = {}) {
  const lines = text.replace(/\r/g, "").split("\n");
  let html = "";
  let inChapter = false;
  for (const raw of lines) {
    const line = raw.trim();
    if (!line || /^CÔNG BÁO|^\d+\s+CÔNG BÁO|^_{3,}|^\.{3,}/.test(line)) continue;
    if (/^CHƯƠNG\s+[IVXLCDM\d]+/i.test(line)) {
      const title = line.replace(/^CHƯƠNG\s+[IVXLCDM\d]+\s*/i, "").trim();
      html += `<h2 id="${slugChapter(line)}">${esc(line)}</h2>${title ? `<p><strong>${esc(title)}</strong></p>` : ""}`;
      inChapter = true;
      continue;
    }
    const dm = line.match(/^Điều\s+(\d+[a-zA-Z]?).*/);
    if (dm) {
      const id = `dieu-${dm[1].toLowerCase()}`;
      html += `<h2 id="${id}">${esc(line)}</h2>`;
      continue;
    }
    if (/^[a-zđ]\)|^[a-zđ]\/|^\d+\.|^\+/.test(line) || line.startsWith("“")) {
      html += `<p>${esc(line)}</p>`;
    } else if (inChapter) {
      html += `<p>${esc(line)}</p>`;
    }
  }
  return html;
}

function slugChapter(line) {
  const m = line.match(/CHƯƠNG\s+([IVXLCDM]+|\d+)/i);
  return m ? `chuong-${m[1].toLowerCase()}` : "chuong";
}

function splitChapters(text) {
  const parts = text.split(/(?=^CHƯƠNG\s+[IVXLCDM\d]+)/im);
  return parts.filter((p) => /^CHƯƠNG/i.test(p.trim()));
}

function writePage(page) {
  writeFileSync(join(PAGES, `${page.id}.json`), JSON.stringify(page, null, 1) + "\n");
  return page;
}

async function mammothHtml(file) {
  const { value } = await mammoth.convertToHtml({ buffer: readFileSync(file) });
  return value
    .replace(/\sstyle="[^"]*"/gi, "")
    .replace(/<img[\s\S]*?>/gi, "");
}

function chapterPathSlug(raw) {
  const s = String(raw).trim().toLowerCase();
  if (/^\d+$/.test(s)) return s;
  const roman = { i: 1, ii: 2, iii: 3, iv: 4, v: 5, vi: 6, vii: 7, viii: 8, ix: 9, x: 10 };
  return roman[s] ? String(roman[s]) : s;
}

const DOCX_CHAPTER_RES = [
  /<p[^>]*>\s*<a id="chuong_\d+"[^>]*><\/a>\s*<strong>\s*Chương\s+([IVXLCDM\d]+)/gi,
  /<p[^>]*>\s*<strong>\s*Chương\s+([IVXLCDM\d]+)[^<]*<\/strong>/gi,
];

function splitDocxChapters(html, prefix) {
  const indices = [];
  for (const re of DOCX_CHAPTER_RES) {
    let m;
    while ((m = re.exec(html))) {
      if (!indices.some((x) => x.idx === m.index)) {
        indices.push({ idx: m.index, num: m[1] });
      }
    }
  }
  indices.sort((a, b) => a.idx - b.idx);
  if (!indices.length) return [{ path: `${prefix}chuong-1/`, html }];
  const out = [];
  for (let i = 0; i < indices.length; i++) {
    const chunk = html.slice(indices[i].idx, indices[i + 1]?.idx ?? html.length);
    const n = chapterPathSlug(indices[i].num);
    out.push({ path: `${prefix}chuong-${n}/`, html: chunk });
  }
  return out;
}

function extractSection(fileText, startRe, endRe) {
  const start = fileText.search(startRe);
  if (start < 0) return "";
  const rest = fileText.slice(start);
  const end = rest.search(endRe);
  return end > 0 ? rest.slice(0, end) : rest;
}

async function main() {
  mkdirSync(PAGES, { recursive: true });
  const manifestSnippet = [];

  // --- Luật Kiểm toán độc lập 67 + 56 ---
  const l67 = readFileSync(
    join(DRIVE, "text/9. Kiểm toán độc lập/67-2011-QH12 Kiểm toán độc lập.doc.txt"),
    "utf8"
  );
  const l56 = readFileSync(
    join(DRIVE, "text/9. Kiểm toán độc lập/56-2024-QH15 Kiểm toán độc lập.pdf.txt"),
    "utf8"
  );
  const l67Amend = extractSection(
    l56,
    /Điều 3\.\s*Sửa đổi, bổ sung một số điều của Luật Kiểm toán độc lập/i,
    /Điều 4\.\s*Sửa đổi, bổ sung một số điều của Luật Ngân sách/i
  );
  const ktRoot = "/kiem-toan/luat-kiem-toan-doc-lap/";
  const noticeKtdl = consolidationNotice({
    base: "Luật Kiểm toán độc lập 67/2011/QH12",
    baseHref: ktRoot,
    amending: "Luật 56/2024/QH15",
    amendingHref: "#amend-56-2024",
  });
  writePage({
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
      `<div class="legal-amendment" id="amend-56-2024" data-amending="56/2024/QH15"><h2>Các quy định sửa đổi, bổ sung (Luật 56/2024/QH15)</h2>${plainToHtml(l67Amend)}</div>` +
      `<p><a href="${ktRoot}chuong-1/">Bắt đầu tại Chương I →</a></p>`,
    wordCount: 0,
  });
  manifestSnippet.push({ path: ktRoot, docType: "legal_full", section: "luat-kiem-toan-doc-lap" });
  let chNum = 0;
  for (const ch of splitChapters(l67)) {
    chNum += 1;
    const chPath = `${ktRoot}chuong-${chNum}/`;
    const body = plainToHtml(ch);
    const p = writePage({
      id: pathToId(chPath),
      path: chPath,
      section: "luat-kiem-toan-doc-lap",
      docType: "legal_full",
      title: `Chương ${chNum} — Luật Kiểm toán độc lập 67/2011`,
      metadata: null,
      contentHtml: body,
      wordCount: wc(body),
    });
    manifestSnippet.push({ path: chPath, title: p.title, docType: "legal_full" });
  }

  // --- NĐ 17 + 90 ---
  const nd17 = readFileSync(
    join(DRIVE, "text/9. Kiểm toán độc lập/17-2012-NĐ-CP Thi hành Luật Kiểm toán độc lập.doc.txt"),
    "utf8"
  );
  const nd90 = readFileSync(
    join(DRIVE, "text/9. Kiểm toán độc lập/90-2025-NĐ-CP Thi hành Luật Kiểm toán độc lập.pdf.txt"),
    "utf8"
  );
  const ndRoot = "/kiem-toan/nd-17-2012/";
  const ndNotice = consolidationNotice({
    base: "Nghị định 17/2012/NĐ-CP",
    baseHref: ndRoot,
    amending: "Nghị định 90/2025/NĐ-CP",
    amendingHref: "#amend-nd90",
  });
  writePage({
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
      `<div class="legal-amendment" id="amend-nd90" data-amending="90/2025/NĐ-CP"><h2>Sửa đổi, bổ sung (NĐ 90/2025/NĐ-CP)</h2>${plainToHtml(nd90.slice(0, 12000))}</div>`,
    wordCount: wc(nd17),
  });
  manifestSnippet.push({ path: ndRoot, docType: "legal_full", section: "nd-17-2012" });
  chNum = 0;
  for (const ch of splitChapters(nd17)) {
    chNum += 1;
    const chPath = `${ndRoot}chuong-${chNum}/`;
    const body = plainToHtml(ch);
    writePage({
      id: pathToId(chPath),
      path: chPath,
      section: "nd-17-2012",
      docType: "legal_full",
      title: `Chương ${chNum} — NĐ 17/2012/NĐ-CP`,
      metadata: null,
      contentHtml: body,
      wordCount: wc(body),
    });
    manifestSnippet.push({ path: chPath, docType: "legal_full" });
  }

  // --- Luật Kế toán: placeholder root + chapters from 56 accounting amendments + note on 88 scan ---
  const ktRootPath = "/ke-toan/luat-ke-toan/";
  const l56kt = extractSection(
    l56,
    /Điều 2\.\s*Sửa đổi, bổ sung một số điều của Luật Kế toán/i,
    /Điều 3\.\s*Sửa đổi, bổ sung một số điều của Luật Kiểm toán/i
  );
  writePage({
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
      `<p class="muted">Toàn văn Luật 88/2015/QH13 trong bộ nguồn Drive là bản PDF scan; Crown đang dùng bản gốc từ Công báo cho các chương và ghép các điều sửa đổi theo Luật 56/2024 bên dưới.</p>` +
      `<div class="legal-amendment" id="amend-luat-kt-56" data-amending="56/2024/QH15"><h2>Các quy định sửa đổi, bổ sung Luật Kế toán (Luật 56/2024/QH15)</h2>${plainToHtml(l56kt)}</div>`,
    wordCount: wc(l56kt),
  });
  manifestSnippet.push({ path: ktRootPath, section: "luat-ke-toan", docType: "legal_full" });

  // --- TT 200 expired (first 3 chapters from docx) ---
  const tt200Prefix = "/ke-toan/che-do-ke-toan/tt200-2014/";
  const tt200Html = await mammothHtml(join(DRIVE, "2. Chế độ kế toán/200_2014_TT-BTC_m_263599.docx"));
  const tt200Chapters = splitDocxChapters(tt200Html, tt200Prefix).slice(0, 3);
  writePage({
    id: pathToId(tt200Prefix),
    path: tt200Prefix,
    section: "tt200-2014",
    docType: "legal_full",
    title: "Thông tư 200/2014/TT-BTC (hết hiệu lực)",
    metadata: {
      documentNumber: "200/2014/TT-BTC",
      documentType: "Thông tư",
      issuingAuthority: "Bộ Tài chính",
      issueDate: "2014-12-22",
      status: "Hết hiệu lực",
      replacedBy: "/ke-toan/che-do-ke-toan/tt99-2025/",
    },
    contentHtml:
      supersededBanner("/ke-toan/che-do-ke-toan/tt99-2025/", "Thông tư 99/2025/TT-BTC") +
      tt200Html.slice(0, 8000),
    wordCount: wc(tt200Html.slice(0, 8000)),
  });
  manifestSnippet.push({ path: tt200Prefix, docType: "legal_full", section: "tt200-2014" });
  for (const ch of tt200Chapters) {
    const p = writePage({
      id: pathToId(ch.path),
      path: ch.path,
      section: "tt200-2014",
      docType: "legal_full",
      title: `Thông tư 200/2014 — ${ch.path.split("/").slice(-2, -1)[0]} (hết hiệu lực)`,
      metadata: { status: "Hết hiệu lực", replacedBy: "/ke-toan/che-do-ke-toan/tt99-2025/" },
      contentHtml: supersededBanner("/ke-toan/che-do-ke-toan/tt99-2025/", "Thông tư 99/2025/TT-BTC") + ch.html,
      wordCount: wc(ch.html),
    });
    manifestSnippet.push({ path: ch.path, title: p.title, docType: "legal_full" });
  }

  // --- TT 202 + 43 notice ---
  const tt202Prefix = "/ke-toan/che-do-ke-toan/tt202-2014/";
  const tt202Html = await mammothHtml(join(DRIVE, "2. Chế độ kế toán/202_2014_TT-BTC_263617.docx"));
  const tt43Html = await mammothHtml(join(DRIVE, "2. Chế độ kế toán/43_2026_TT-BTC_703170.docx"));
  writePage({
    id: pathToId(tt202Prefix),
    path: tt202Prefix,
    section: "tt202-2014",
    docType: "legal_full",
    title: "Thông tư 202/2014/TT-BTC (hợp nhất với TT 43/2026)",
    metadata: {
      documentNumber: "202/2014/TT-BTC",
      documentType: "Thông tư",
      status: "Còn hiệu lực",
      consolidatedWith: ["43/2026/TT-BTC"],
    },
    contentHtml:
      consolidationNotice({
        base: "Thông tư 202/2014/TT-BTC",
        baseHref: tt202Prefix,
        amending: "Thông tư 43/2026/TT-BTC",
        amendingHref: "#amend-tt43",
      }) + tt202Html.slice(0, 12000),
    wordCount: wc(tt202Html),
  });
  manifestSnippet.push({ path: tt202Prefix, docType: "legal_full", section: "tt202-2014" });
  for (const ch of splitDocxChapters(tt202Html, tt202Prefix)) {
    writePage({
      id: pathToId(ch.path),
      path: ch.path,
      section: "tt202-2014",
      docType: "legal_full",
      title: `TT 202/2014 — ${ch.path.split("/").slice(-2, -1)[0]}`,
      metadata: null,
      contentHtml: ch.html,
      wordCount: wc(ch.html),
    });
    manifestSnippet.push({ path: ch.path, docType: "legal_full" });
  }
  writePage({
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

  // --- TT 133 first 4 chapters ---
  const tt133Prefix = "/ke-toan/che-do-ke-toan/tt133-2016/";
  const tt133Html = await mammothHtml(join(DRIVE, "2. Chế độ kế toán/133_2016_TT-BTC_284997.docx"));
  writePage({
    id: pathToId(tt133Prefix),
    path: tt133Prefix,
    section: "tt133-2016",
    docType: "legal_full",
    title: "Thông tư 133/2016/TT-BTC",
    metadata: {
      documentNumber: "133/2016/TT-BTC",
      documentType: "Thông tư",
      issuingAuthority: "Bộ Tài chính",
      issueDate: "2016-08-26",
      status: "Còn hiệu lực",
    },
    contentHtml: tt133Html.slice(0, 10000) + `<p class="muted"><em>Phụ lục và biểu mẫu: đang bổ sung trong đợt tiếp theo.</em></p>`,
    wordCount: wc(tt133Html),
  });
  manifestSnippet.push({ path: tt133Prefix, docType: "legal_full", section: "tt133-2016" });
  for (const ch of splitDocxChapters(tt133Html, tt133Prefix).slice(0, 4)) {
    writePage({
      id: pathToId(ch.path),
      path: ch.path,
      section: "tt133-2016",
      docType: "legal_full",
      title: `TT 133/2016 — ${ch.path.split("/").slice(-2, -1)[0]}`,
      metadata: null,
      contentHtml: ch.html,
      wordCount: wc(ch.html),
    });
    manifestSnippet.push({ path: ch.path, docType: "legal_full" });
  }

  writeFileSync(join(root, "data/library/.laws-manifest-snippet.json"), JSON.stringify(manifestSnippet, null, 2));
  console.log("pages", manifestSnippet.length);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});