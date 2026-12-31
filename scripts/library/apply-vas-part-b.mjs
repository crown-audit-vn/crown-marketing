#!/usr/bin/env node
/**
 * Batch A: append Drive docx part "B. Hướng dẫn thực hiện" to VAS pages + typo/date fixes.
 */
import { readFileSync, writeFileSync, readdirSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import mammoth from "mammoth";

const __dirname = dirname(fileURLToPath(import.meta.url));
const root = join(__dirname, "..", "..");
const DRIVE = process.env.DRIVE_BATCH1 || "/cursor/stores/bot/drive-batch1";
const PAGES = join(root, "data", "library", "pages");
const VAS_DIR = join(DRIVE, "1. Chuẩn mực kế toán");

const VAS_SLUG = {
  "VAS 01": "vas-01",
  "VAS 02": "vas-02",
  "VAS 03": "vas-03",
  "VAS 04": "vas-04",
  "VAS 05": "vas-05",
  "VAS 06": "vas-06",
  "VAS 07": "vas-07",
  "VAS 08": "vas-08",
  "VAS 10": "vas-10",
  "VAS 11": "vas-11",
  "VAS 14": "vas-14",
  "VAS 15": "vas-15",
  "VAS 16": "vas-16",
  "VAS 17": "vas-17",
  "VAS 18": "vas-18",
  "VAS 19": "vas-19",
  "VAS 21": "vas-21",
  "VAS 22": "vas-22",
  "VAS 23": "vas-23",
  "VAS 24": "vas-24",
  "VAS 25": "vas-25",
  "VAS 26": "vas-26",
  "VAS 27": "vas-27",
  "VAS 28": "vas-28",
  "VAS 29": "vas-29",
  "VAS 30": "vas-30",
};

function slugFromFilename(name) {
  const m = name.match(/^VAS\s+(\d+)/);
  if (!m) return null;
  return `vas-${m[1].padStart(2, "0").replace(/^0(\d+)$/, (_, d) => (d.length === 1 ? `0${d}` : d))}`;
}

function cleanMammothHtml(html) {
  return html
    .replace(/\sstyle="[^"]*"/gi, "")
    .replace(/<a\b[^>]*>(.*?)<\/a>/gi, "$1")
    .replace(/&nbsp;/g, " ")
    .trim();
}

function splitPartB(fullHtml) {
  const markers = [
    /<p[^>]*>\s*<strong>\s*B\.\s*Hướng dẫn thực hiện/i,
    /B\.\s*Hướng dẫn thực hiện/i,
  ];
  for (const re of markers) {
    const idx = fullHtml.search(re);
    if (idx >= 0) {
      let partB = fullHtml.slice(idx);
      if (!/không có hướng dẫn/i.test(partB.slice(0, 400))) {
        partB = `<h2 id="huong-dan-thuc-hien"><strong>B. Hướng dẫn thực hiện</strong></h2>` + partB.replace(/^[\s\S]*?(?=<(?:p|h\d|table))/i, "");
      } else {
        return "";
      }
      return cleanMammothHtml(partB);
    }
  }
  return "";
}

function applyTypoFixes(html, slug) {
  let h = html;
  const all = [
    [/yếu tổ/g, "yếu tố"],
    [/trình vày/g, "trình bày"],
    [/CHUẨN MỰC KÊ TOÁN/g, "CHUẨN MỰC KẾ TOÁN"],
    [/KÊ TOÁN VIỆT NAM/g, "KẾ TOÁN VIỆT NAM"],
    [/báo cáp/g, "báo cáo"],
    [/NỘI DUNG CHUẨN MỰC TÌNH/g, "NỘI DUNG CHUẨN MỰC TRÌNH"],
    [/lợi ích kinh tế trong tương lai của một tài sản là tiềm năng làm tăng nguồn tiền và các khoản <span class="term-ref"[^>]*>tương đương tiền<\/span> của doanh nghiệp hoặc làm giảm bớt các khoản tiền mà doanh nghiệp phải chi ra\./g, (m) => m],
  ];
  for (const [re, rep] of all) h = h.replace(re, rep);

  h = h.replace(
    /Quyết định số 234\/2003\/QĐ-BTC ngày 31 tháng 12 năm 2003/g,
    "Quyết định số 234/2003/QĐ-BTC ngày 30 tháng 12 năm 2003"
  );
  h = h.replace(/số 234\/2003\/QĐ-BTC ngày 31 tháng 12/g, "số 234/2003/QĐ-BTC ngày 30 tháng 12");
  h = h.replace(/số 234 2003 qđ btc ngày 31 tháng/gi, "số 234/2003/QĐ-BTC ngày 30 tháng");

  if (slug === "vas-11") {
    h = h.replace(
      /Quyết định số 100\/2005\/QĐ-BTC ngày 25 tháng 12 năm 2005/g,
      "Quyết định số 100/2005/QĐ-BTC ngày 28 tháng 12 năm 2005"
    );
    h = h.replace(/\bloại ích\b/g, "lợi ích");
    h = h.replace(/\bgioa dịch\b/g, "giao dịch");
    h = h.replace(/\bhoá\b/g, "hóa");
  }
  if (slug === "vas-29") {
    h = h.replace(/\bíanh\b/g, "ảnh");
    h = h.replace(/\bqúa\b/g, "quá");
  }

  // Remove duplicated standard title blobs accidentally merged in body (VAS 07/08/10/18)
  h = h.replace(
    /CHUẨN MỰC KẾ TOÁN VIỆT NAM SỐ \d{2}KẾ TOÁN[^<]{0,120}?(?=CHUẨN MỰC|<\/p>|<h)/gi,
    ""
  );
  return h;
}

function wordCount(html) {
  return (html || "").replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim().split(" ").filter(Boolean).length;
}

async function main() {
  const files = readdirSync(VAS_DIR).filter((f) => f.endsWith(".docx"));
  const report = { appended: [], skipped: [], errors: [] };

  for (const file of files) {
    const slug = slugFromFilename(file);
    if (!slug) continue;
    const pagePath = join(PAGES, `ke-toan__chuan-muc-ke-toan__${slug}.json`);
    if (!readFileSync(pagePath, { encoding: "utf8", flag: "a+" }).length) {
      report.errors.push({ file, reason: "missing page json" });
      continue;
    }
    const page = JSON.parse(readFileSync(pagePath, "utf8"));
    const buf = readFileSync(join(VAS_DIR, file));
    const { value: html } = await mammoth.convertToHtml({ buffer: buf });
    let partB = splitPartB(html);
    if (!partB || /không có hướng dẫn/i.test(partB.slice(0, 300))) {
      report.skipped.push({ slug, file, reason: "no part B" });
    } else {
      if (page.contentHtml.includes('id="huong-dan-thuc-hien"')) {
        page.contentHtml = page.contentHtml.replace(/<h2 id="huong-dan-thuc-hien"[\s\S]*$/i, "");
      }
      page.contentHtml = applyTypoFixes(page.contentHtml, slug);
      partB = applyTypoFixes(partB, slug);
      page.contentHtml = page.contentHtml.trimEnd() + "\n" + partB;
      report.appended.push(slug);
    }
    page.contentHtml = applyTypoFixes(page.contentHtml, slug);
    page.wordCount = wordCount(page.contentHtml);
    writeFileSync(pagePath, JSON.stringify(page, null, 1) + "\n");
  }

  console.log(JSON.stringify(report, null, 2));
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});