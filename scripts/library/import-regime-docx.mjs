#!/usr/bin/env node
/**
 * Import accounting regime from a DOCX (TT133 / TT200 / TT202 style).
 */
import { join } from "node:path";
import {
  mammothHtml,
  splitDocxChapters,
  splitPhuLucHtml,
  findAppendixStart,
  extractFormPages,
  extractTaiKhoanPages,
  extractSoKeToanPages,
  extractBctcPages,
  writePage,
  pathToId,
  wc,
  supersededBanner,
} from "./legal-import-common.mjs";
import { regimeChapterTitleFromHtml } from "./legal-plain-text.mjs";

/**
 * @param {object} opts
 * @param {string} opts.docxFile
 * @param {string} opts.prefix path like /ke-toan/che-do-ke-toan/tt133-2016/
 * @param {string} opts.section manifest section id
 * @param {object} opts.rootPage
 * @param {import('node:fs').PathLike} opts.PAGES
 * @param {object[]} opts.manifestSnippet
 * @param {string} [opts.extraRootHtml]
 * @param {object} [opts.phuLucOverrides] map 1-4 -> html
 * @param {Record<number, 'voucher'|'account'|'book'|'bctc'>} [opts.plLayout] map phụ lục 1–4 → child page kind (TT200 order differs from TT99)
 */
export async function importRegimeFromDocx(opts) {
  const {
    docxFile,
    prefix,
    section,
    rootPage,
    PAGES,
    manifestSnippet,
    extraRootHtml = "",
    phuLucOverrides,
    plLayout = { 1: "voucher", 2: "account", 3: "book", 4: "bctc" },
  } = opts;
  const html = await mammothHtml(docxFile);
  const expired = rootPage.metadata?.status === "Hết hiệu lực";
  const banner = expired
    ? supersededBanner(rootPage.metadata.replacedBy || "/ke-toan/che-do-ke-toan/tt99-2025/", "Thông tư 99/2025/TT-BTC")
  : "";

  writePage(PAGES, {
    id: pathToId(prefix),
    path: prefix,
    section,
    docType: "legal_full",
    title: rootPage.title,
    metadata: rootPage.metadata,
    contentHtml: banner + (rootPage.contentHtml || html.slice(0, 12000)) + extraRootHtml,
    wordCount: wc(html),
  });
  manifestSnippet.push({ path: prefix, docType: "legal_full", section });

  for (const ch of splitDocxChapters(html, prefix)) {
    const title =
      regimeChapterTitleFromHtml(ch.html, ch.path) ||
      `Chương — ${ch.path.split("/").slice(-2, -1)[0]}`;
    const p = writePage(PAGES, {
      id: pathToId(ch.path),
      path: ch.path,
      section,
      docType: "legal_full",
      title: `${title}${expired ? " (hết hiệu lực)" : ""}`,
      metadata: expired ? { status: "Hết hiệu lực", replacedBy: rootPage.metadata?.replacedBy } : null,
      contentHtml: banner + ch.html,
      wordCount: wc(ch.html),
    });
    manifestSnippet.push({ path: ch.path, title: p.title, docType: "legal_full" });
  }

  const plMap = splitPhuLucHtml(html, { fromIndex: findAppendixStart(html) });
  if (phuLucOverrides) {
    for (const [n, h] of Object.entries(phuLucOverrides)) plMap.set(Number(n), h);
  }

  for (let n = 1; n <= 4; n++) {
    const plHtml = plMap.get(n);
    if (!plHtml) continue;
    const plPath = `${prefix}phu-luc-${n}/`;
    const titles = {
      1: "Phụ lục I — Danh mục và biểu mẫu chứng từ kế toán",
      2: "Phụ lục II — Hệ thống tài khoản kế toán",
      3: "Phụ lục III — Danh mục và mẫu sổ kế toán",
      4: "Phụ lục IV — Hướng dẫn lập và trình bày BCTC",
    };
    writePage(PAGES, {
      id: pathToId(plPath),
      path: plPath,
      section,
      docType: "legal_full",
      title: titles[n] + (expired ? " (hết hiệu lực)" : ""),
      metadata: expired ? { status: "Hết hiệu lực" } : null,
      contentHtml: banner + plHtml,
      wordCount: wc(plHtml),
    });
    manifestSnippet.push({ path: plPath, docType: "legal_full" });
  }

  /** @type {Record<string, string>} */
  const kindHtml = { voucher: "", account: "", book: "", bctc: "" };
  for (let n = 1; n <= 4; n++) {
    const chunk = plMap.get(n);
    if (!chunk) continue;
    const kind = plLayout[n];
    kindHtml[kind] = kindHtml[kind] ? `${kindHtml[kind]}\n${chunk}` : chunk;
  }
  const plVoucher = kindHtml.voucher || plMap.get(1) || "";
  const plAccount = kindHtml.account || plMap.get(2) || "";
  const plBook = kindHtml.book || plMap.get(3) || "";
  const plBctc = kindHtml.bctc || plMap.get(4) || "";

  for (const v of extractFormPages(plVoucher, prefix)) {
    writePage(PAGES, {
      id: pathToId(v.path),
      path: v.path,
      section,
      docType: "voucher",
      title: v.title,
      metadata: rootPage.metadata,
      contentHtml: banner + v.html,
      wordCount: wc(v.html),
    });
    manifestSnippet.push({ path: v.path, docType: "voucher" });
  }

  for (const acc of extractTaiKhoanPages(plAccount, prefix)) {
    writePage(PAGES, {
      id: pathToId(acc.path),
      path: acc.path,
      section,
      docType: "account",
      title: acc.title,
      metadata: rootPage.metadata,
      contentHtml: banner + acc.contentHtml,
      wordCount: wc(acc.contentHtml),
    });
    manifestSnippet.push({ path: acc.path, docType: "account" });
  }

  for (const b of extractSoKeToanPages(plBook, prefix)) {
    writePage(PAGES, {
      id: pathToId(b.path),
      path: b.path,
      section,
      docType: "book",
      title: b.title,
      metadata: rootPage.metadata,
      contentHtml: banner + b.contentHtml,
      wordCount: wc(b.contentHtml),
    });
    manifestSnippet.push({ path: b.path, docType: "book" });
  }

  for (const f of extractBctcPages(plBctc, prefix)) {
    writePage(PAGES, {
      id: pathToId(f.path),
      path: f.path,
      section,
      docType: "bctc",
      title: f.title,
      metadata: rootPage.metadata,
      contentHtml: banner + f.contentHtml,
      wordCount: wc(f.contentHtml),
    });
    manifestSnippet.push({ path: f.path, docType: "bctc" });
  }

  return { html };
}