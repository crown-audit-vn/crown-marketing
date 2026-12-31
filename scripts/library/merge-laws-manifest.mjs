#!/usr/bin/env node
import { readFileSync, writeFileSync, readdirSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..", "..");
const manifestPath = join(root, "data", "library", "manifest.json");
const PAGES = join(root, "data", "library", "pages");

function loadPage(path) {
  const id = path.replace(/^\//, "").replace(/\/$/, "").replace(/\//g, "__");
  return JSON.parse(readFileSync(join(PAGES, `${id}.json`), "utf8"));
}

const manifest = JSON.parse(readFileSync(manifestPath, "utf8"));
const paths = JSON.parse(readFileSync(join(root, "data/library/.laws-manifest-snippet.json"), "utf8"));

function pageEnt(page) {
  return {
    id: page.id,
    path: page.path,
    section: page.section,
    docType: page.docType,
    title: page.title,
    metadata: page.metadata,
    wordCount: page.wordCount,
    file: `pages/${page.id}.json`,
  };
}

const pathSet = new Set(manifest.pages.map((p) => p.path));
for (const row of paths) {
  const page = loadPage(row.path);
  const ent = pageEnt(page);
  const idx = manifest.pages.findIndex((p) => p.path === page.path);
  if (idx >= 0) manifest.pages[idx] = ent;
  else {
    manifest.pages.push(ent);
    pathSet.add(page.path);
  }
}

function buildRegimeTree(prefix, rows) {
  const all = rows.map((r) => r.path).filter((p) => p.startsWith(prefix) && p !== prefix);
  const treeNode = (path) => ({
    path,
    title: loadPage(path).title,
    docType: loadPage(path).docType,
  });
  const chuong = all.filter((p) => /\/chuong-\d+\/$/.test(p)).sort((a, b) => {
    const na = Number(a.match(/chuong-(\d+)/)?.[1] || 0);
    const nb = Number(b.match(/chuong-(\d+)/)?.[1] || 0);
    return na - nb;
  });
  const extras = all.filter((p) => /sua-doi-/.test(p));
  const plNode = (n, sub, docType) => {
    const pl = `${prefix}phu-luc-${n}/`;
    if (!all.includes(pl)) return null;
    const kids = all.filter((p) => p.startsWith(`${prefix}${sub}/`)).map(treeNode);
    const base = { path: pl, title: loadPage(pl).title, docType: "legal_full" };
    return kids.length ? { ...base, children: kids } : base;
  };
  return [
    ...chuong.map(treeNode),
    ...extras.map(treeNode),
    plNode(1, "chung-tu", "voucher"),
    plNode(2, "tai-khoan", "account"),
    plNode(3, "so-ke-toan", "book"),
    plNode(4, "bctc", "bctc"),
  ].filter(Boolean);
}

const keToan = manifest.tree.children.find((c) => c.path === "/ke-toan/");
const ktBranch = keToan.children.find((c) => c.path === "/ke-toan/che-do-ke-toan/");
const cdDn = ktBranch.children.find((c) => c.title?.includes("doanh nghiệp") || c.children?.some((x) => x.path?.includes("tt99")));
if (cdDn) {
  cdDn.children = cdDn.children || [];
  const regimes = [
    {
      path: "/ke-toan/che-do-ke-toan/tt133-2016/",
      title: "Thông tư 133/2016/TT-BTC",
      expired: false,
    },
    {
      path: "/ke-toan/che-do-ke-toan/tt200-2014/",
      title: "Thông tư 200/2014/TT-BTC",
      expired: true,
    },
    {
      path: "/ke-toan/che-do-ke-toan/tt202-2014/",
      title: "Thông tư 202/2014/TT-BTC",
      expired: false,
    },
  ];
  for (const r of regimes) {
    const ent = {
      path: r.path,
      title: r.title,
      docType: "legal_full",
      children: buildRegimeTree(r.path, paths),
      ...(r.expired ? { expired: true } : {}),
    };
    const idx = cdDn.children.findIndex((c) => c.path === r.path);
    if (idx >= 0) cdDn.children[idx] = ent;
    else cdDn.children.push(ent);
  }
}
keToan.children = keToan.children.filter((c) => c.path !== "/ke-toan/luat-ke-toan/");
keToan.children.unshift({
  path: "/ke-toan/luat-ke-toan/",
  title: "Luật Kế toán 88/2015 (hợp nhất)",
  docType: "legal_full",
  children: paths
    .filter((p) => p.path.startsWith("/ke-toan/luat-ke-toan/chuong"))
    .map((p) => ({ path: p.path, title: loadPage(p.path).title, docType: "legal_full" })),
});

const kiemToan = manifest.tree.children.find((c) => c.path === "/kiem-toan/");
kiemToan.children = kiemToan.children.filter(
  (c) => !["/kiem-toan/luat-kiem-toan-doc-lap/", "/kiem-toan/nd-17-2012/"].includes(c.path)
);
kiemToan.children.unshift({
  path: "/kiem-toan/luat-kiem-toan-doc-lap/",
  title: "Luật Kiểm toán độc lập",
  docType: "legal_full",
  children: paths
    .filter((p) => p.path.startsWith("/kiem-toan/luat-kiem-toan-doc-lap/chuong"))
    .map((p) => ({ path: p.path, title: loadPage(p.path).title, docType: "legal_full" })),
});
kiemToan.children.splice(1, 0, {
  path: "/kiem-toan/nd-17-2012/",
  title: "NĐ 17/2012/NĐ-CP (hợp nhất NĐ 90/2025)",
  docType: "legal_full",
  children: paths
    .filter((p) => p.path.startsWith("/kiem-toan/nd-17-2012/chuong"))
    .map((p) => ({ path: p.path, title: loadPage(p.path).title, docType: "legal_full" })),
});
if (paths.some((p) => p.path === "/kiem-toan/nd-90-2025/")) {
  const nd90 = loadPage("/kiem-toan/nd-90-2025/");
  if (!kiemToan.children.some((c) => c.path === nd90.path)) {
    kiemToan.children.splice(2, 0, {
      path: nd90.path,
      title: nd90.title,
      docType: nd90.docType,
    });
  }
}

for (const s of [
  { id: "luat-ke-toan", title: "Luật Kế toán", root: "/ke-toan/luat-ke-toan/" },
  { id: "luat-kiem-toan-doc-lap", title: "Luật Kiểm toán độc lập", root: "/kiem-toan/luat-kiem-toan-doc-lap/" },
  { id: "nd-17-2012", title: "NĐ 17/2012 thi hành Luật KTDĐL", root: "/kiem-toan/nd-17-2012/" },
  { id: "tt133-2016", title: "Thông tư 133/2016/TT-BTC", root: "/ke-toan/che-do-ke-toan/tt133-2016/" },
  { id: "tt200-2014", title: "Thông tư 200/2014/TT-BTC", root: "/ke-toan/che-do-ke-toan/tt200-2014/" },
  { id: "tt202-2014", title: "Thông tư 202/2014/TT-BTC", root: "/ke-toan/che-do-ke-toan/tt202-2014/" },
]) {
  if (!manifest.sections.some((x) => x.id === s.id)) manifest.sections.push(s);
}

manifest.pageCount = manifest.pages.length;
const counts = {};
for (const p of manifest.pages) counts[p.docType] = (counts[p.docType] || 0) + 1;
manifest.countsByDocType = counts;

writeFileSync(manifestPath, JSON.stringify(manifest, null, 1) + "\n");
console.log("pageCount", manifest.pageCount);