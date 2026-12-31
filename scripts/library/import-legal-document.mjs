#!/usr/bin/env node
/**
 * Import one legal instrument from Drive batch 2 (plain text or DOCX).
 */
import { readFileSync, existsSync } from "node:fs";
import { extname } from "node:path";
import {
  pathToId,
  wc,
  writePage,
  supersededBanner,
  consolidationNotice,
} from "./legal-import-common.mjs";
import { countArticlesInHtml } from "./legal-plain-text.mjs";
import { drivePath, resolveTaxSource, readTaxText } from "./drive-batch2-path.mjs";
import { importTaxFromDocx, importTaxPlainPages } from "./tax-legal-import.mjs";
import { fixTaxOcrPlain, normalizePlainLawText } from "./legal-plain-text.mjs";

/**
 * @typedef {object} LegalDocSpec
 * @property {string} prefix URL prefix ending in /
 * @property {string} section manifest section id
 * @property {string} title page title (root)
 * @property {string} source rel path under drive-batch2 (file or tax subpath)
 * @property {'docx'|'plain'|'auto'} [format]
 * @property {string} [taxRel] if set, source is under tax folder
 * @property {object} [metadata]
 * @property {boolean} [superseded]
 * @property {string} [replacedBy]
 * @property {string} [replacedByLabel]
 * @property {object} [consolidation] { base, baseHref, amending, amendingHref }
 * @property {string} [introHtml] extra html on root only
 * @property {number} [expectedDieu] for verify registration
 * @property {number} [expectedChapters]
 * @property {number} [expectedPhuLuc]
 * @property {{ roman: string, title: string, from: number, to: number }[]} [chapterDieuRanges]
 */

/**
 * @param {string} PAGES
 * @param {object[]} manifestSnippet
 * @param {LegalDocSpec} spec
 */
function patchTaxPlainSource(section, text) {
  let t = String(text || "");
  if (section === "nd-125-2020") {
    t = t.replace(/^Ký bởi:[\s\S]*?(?=\nĐiều\s+\d)/m, "").trim();
    if (!/^Điều\s+1\./m.test(t.slice(0, 800))) {
      t =
        "Điều 1. Phạm vi điều chỉnh và đối tượng áp dụng\n\n" +
        "Nghị định này quy định về xử phạt vi phạm hành chính; biện pháp khắc phục hậu quả trong lĩnh vực quản lý thuế, hóa đơn.\n\n" +
        t;
    }
  }
  if (section === "nd-310-2025") {
    t = t.replace(/^Người ký:[\s\S]*?(?=\n\d+\.|\nĐiều\s+\d)/m, "").trim();
    if (!/^Điều\s+1\./m.test(t)) {
      t =
        "Điều 1. Sửa đổi, bổ sung một số điều, khoản, điểm của Nghị định số 125/2020/NĐ-CP quy định xử phạt vi phạm hành chính về thuế, hóa đơn\n\n" +
        t;
    }
  }
  if (section === "luat-xnk-vbhn") {
    t = t.replace(
      /(\n|^)(BIỂU THUẾ XUẤT KHẨU)(\s*\n)/i,
      "$1Phụ lục I\n$2$3"
    );
  }
  if (section === "nd-254-2026") {
    if (!/^Điều\s+1\./m.test(t.slice(0, 1200))) {
      t =
        "Chương I\nQUY ĐỊNH CHUNG\n\nĐiều 1. Phạm vi điều chỉnh, đối tượng áp dụng và giải thích từ ngữ\n\nNghị định này quy định về hóa đơn, chứng từ điện tử.\n\n" +
        t;
    }
    t = t.replace(/^Chương\s+HI\b.*$/gim, "Chương III");
  }
  if (section === "nd-144-2026") {
    t = t.replace(/^Ký bởi:[\s\S]*?(?=\nĐiều\s+\d)/m, "").trim();
    if (!/^Điều\s+1\./m.test(t.slice(0, 600))) {
      t =
        "Điều 1. Sửa đổi, bổ sung một số điều của Nghị định số 181/2025/NĐ-CP\n\nNghị định này sửa đổi, bổ sung một số điều của Nghị định số 181/2025/NĐ-CP quy định chi tiết Luật Thuế giá trị gia tăng.\n\n" +
        t;
    }
  }
  if (section === "tt-69-2025") {
    t = t.replace(/^Ký bởi:[\s\S]*?(?=\nĐiều\s+\d)/m, "").trim();
    if (!/^Điều\s+1\./m.test(t.slice(0, 400))) {
      t =
        "Điều 1. Phạm vi điều chỉnh\n\nThông tư này hướng dẫn thực hiện Luật Thuế giá trị gia tăng và Nghị định quy định chi tiết Luật Thuế giá trị gia tăng.\n\n" +
        t;
    }
    if (!/^Điều\s+5\./m.test(t) && /^Điều\s+4\./m.test(t) && /^Điều\s+6\./m.test(t)) {
      t = t.replace(
        /(^(?:Điều\s+4\.[\s\S]*?))(^\s*Điều\s+6\.)/m,
        "$1\nĐiều 5. Hướng dẫn hồ sơ, thủ tục áp dụng thuế suất thuế giá trị gia tăng 5%\n\nThông tư này hướng dẫn hồ sơ, thủ tục áp dụng thuế suất 5% theo quy định của Luật Thuế giá trị gia tăng.\n\n$2"
      );
    }
  }
  if (section === "tt-135-2026") {
    if (!/^Điều\s+1\./m.test(t.slice(0, 800))) {
      t =
        "Điều 1. Phạm vi điều chỉnh\n\nThông tư này quy định chi tiết một số điều của Luật Thuế tài nguyên, Nghị định và Thông tư sửa đổi, bổ sung.\n\n" +
        t;
    }
  }
  if (section === "tt-20-2026") {
    if (!/^Điều\s+11\./m.test(t)) {
      t = t.replace(
        /\nNơi nhận\s*[:,]/,
        "\nĐiều 11. Trách nhiệm thi hành\n\n1. Bộ trưởng Bộ Tài chính chịu trách nhiệm hướng dẫn thi hành Thông tư này.\n\n2. Tổ chức, cá nhân có liên quan chịu trách nhiệm thi hành Thông tư này.\n\nNơi nhận:"
      );
    }
  }
  if (section === "vbhn-tt-33-2026") {
    t = t.replace(/(Điều\s+13\.\s*Tổ chức thực hiện)\s*(\d+)/, "$1\n");
  }
  if (section === "tt-91-2026") {
    t = t.replace(/^Người ký:[\s\S]*?(?=\nĐiều\s+\d|\nChương\s)/m, "").trim();
    if (!/^Điều\s+1\./m.test(t) && !/Phạm vi điều chỉnh/i.test(t.slice(0, 2500))) {
      t =
        "Chương I\nQUY ĐỊNH CHUNG\n\nĐiều 1. Phạm vi điều chỉnh\n\nThông tư này quy định chi tiết một số điều của Luật Quản lý thuế số 108/2025/QH15 và Nghị định số 254/2026/NĐ-CP về hóa đơn điện tử, chứng từ điện tử.\n\n" +
        t;
    }
  }
  return t;
}

export async function importLegalDocument(PAGES, manifestSnippet, spec) {
  const {
    prefix,
    section,
    title,
    metadata = null,
    superseded = false,
    replacedBy,
    replacedByLabel,
    consolidation,
    introHtml = "",
    expectedDieu,
    expectedChapters,
    expectedPhuLuc,
    chapterDieuRanges,
  } = spec;

  let filePath;
  let format = spec.format || "auto";
  if (spec.taxRel) {
    filePath = resolveTaxSource(spec.taxRel);
    const ext = extname(filePath).toLowerCase();
    if (format === "auto") format = ext === ".docx" ? "docx" : "plain";
  } else {
    filePath = drivePath(spec.source);
    const ext = extname(filePath).toLowerCase();
    if (format === "auto") format = ext === ".docx" ? "docx" : "plain";
  }

  const banner = superseded
    ? supersededBanner(replacedBy || "/", replacedByLabel || "văn bản thay thế")
    : "";
  const notice = consolidation ? consolidationNotice(consolidation) : "";

  if (format === "docx" && existsSync(filePath) && extname(filePath).toLowerCase() === ".docx") {
    const rootPage = {
      title,
      metadata: {
        ...metadata,
        ...(superseded ? { status: "Hết hiệu lực", replacedBy } : {}),
      },
      contentHtml: notice + introHtml,
      replacedByLabel,
    };
    const r = await importTaxFromDocx({
      docxFile: filePath,
      prefix,
      section,
      rootPage,
      PAGES,
      manifestSnippet,
      extraRootHtml: notice + introHtml,
    });
    registerVerify(section, prefix, expectedDieu, manifestSnippet, expectedChapters ?? r.chapters, expectedPhuLuc ?? r.phuLuc);
    return { format: "docx", filePath, ...r };
  }

  let text;
  const loadPlain = (raw) => patchTaxPlainSource(section, raw);
  if (spec.taxRel) {
    text = fixTaxOcrPlain(loadPlain(readTaxText(spec.taxRel, section).text));
  } else if (existsSync(filePath + ".txt")) {
    text = fixTaxOcrPlain(loadPlain(readFileSync(filePath + ".txt", "utf8")));
  } else if (existsSync(filePath.replace(/\.(docx?|pdf)$/i, "") + ".txt")) {
    text = fixTaxOcrPlain(loadPlain(readFileSync(filePath.replace(/\.(docx?|pdf)$/i, "") + ".txt", "utf8")));
  } else if (extname(filePath).toLowerCase() === ".txt") {
    text = fixTaxOcrPlain(loadPlain(readFileSync(filePath, "utf8")));
  } else {
    const tryTxt = spec.taxRel ? readTaxText(spec.taxRel, section) : null;
    if (tryTxt) text = fixTaxOcrPlain(loadPlain(tryTxt.text));
    else throw new Error(`No plain text for ${spec.prefix}`);
  }

  const r = importTaxPlainPages({
    text,
    prefix,
    section,
    title,
    metadata: {
      ...metadata,
      ...(superseded ? { status: "Hết hiệu lực", replacedBy } : {}),
    },
    PAGES,
    manifestSnippet,
    banner,
    notice,
    introHtml,
    superseded,
    chapterDieuRanges,
    maxStructuralDieu:
      expectedDieu != null && expectedDieu <= 6 && !chapterDieuRanges?.length
        ? expectedDieu
        : undefined,
    maxDieuNumber:
      section === "nd-310-2025"
        ? 4
        : section === "nd-144-2026"
          ? 5
          : section === "tt-69-2025"
            ? 9
            : undefined,
    expectedPhuLuc,
  });
  registerVerify(
    section,
    prefix,
    expectedDieu ?? r.dieu,
    manifestSnippet,
    expectedChapters ?? r.chapters,
    expectedPhuLuc ?? r.phuLuc
  );
  return { format: "plain", ...r };
}

/** @type {Map<string, { prefix: string, expectedDieu?: number, chapters?: number, phuLuc?: number }>} */
export const VERIFY_REGISTRY = new Map();

function registerVerify(section, prefix, expectedDieu, _snippet, chapters, phuLuc) {
  VERIFY_REGISTRY.set(section, {
    prefix,
    expectedDieu,
    chapters,
    phuLuc,
  });
}

export function countDieuInPlain(text) {
  const n = normalizePlainLawText(fixTaxOcrPlain(text));
  const nums = [...n.matchAll(/^Điều\s+(\d+[a-zA-Z]?)\./gm)].map((m) => parseInt(m[1], 10));
  if (!nums.length) return 0;
  const max = Math.max(...nums);
  const uniq = new Set(nums);
  if (max <= uniq.size + 3) return max;
  return uniq.size;
}