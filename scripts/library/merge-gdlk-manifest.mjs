#!/usr/bin/env node
import { readFileSync, writeFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..", "..");
const manifestPath = join(root, "data", "library", "manifest.json");
const snippetPath = join(root, "data", "library", ".gdlk-manifest-snippet.json");

const manifest = JSON.parse(readFileSync(manifestPath, "utf8"));
const { manifestEntries, treeNodes } = JSON.parse(readFileSync(snippetPath, "utf8"));

const hubPath = "/giao-dich-lien-ket/nghi-dinh-thong-tu/";
const ndRoot = "/giao-dich-lien-ket/nghi-dinh-thong-tu/nd255-2026/";
const ttRoot = "/giao-dich-lien-ket/nghi-dinh-thong-tu/tt95-2026/";

function byPrefix(prefix) {
  return treeNodes.filter((n) => n.path.startsWith(prefix) && n.path !== prefix);
}

const gdlkTree = {
  path: "/giao-dich-lien-ket/",
  title: "Giao dịch liên kết",
  docType: "crown_original",
  children: [
    {
      path: hubPath,
      title: "Nghị định & Thông tư hướng dẫn",
      docType: "crown_original",
      children: [
        {
          path: ndRoot,
          title: "Nghị định 255/2026/NĐ-CP",
          docType: "legal_full",
          children: byPrefix(ndRoot).map(({ path, title, docType }) => ({ path, title, docType })),
        },
        {
          path: ttRoot,
          title: "Thông tư 95/2026/TT-BTC",
          docType: "legal_full",
          children: byPrefix(ttRoot).map(({ path, title, docType }) => ({ path, title, docType })),
        },
      ],
    },
  ],
};

const idx = manifest.tree.children.findIndex((c) => c.path === "/giao-dich-lien-ket/");
if (idx >= 0) manifest.tree.children[idx] = gdlkTree;
else manifest.tree.children.splice(-2, 0, gdlkTree);

const pathSet = new Set(manifest.pages.map((p) => p.path));
for (const ent of manifestEntries) {
  if (ent.path === "/giao-dich-lien-ket/nghi-dinh-thong-tu/") {
    const existing = manifest.pages.find((p) => p.path === ent.path);
    if (!existing) manifest.pages.push(ent);
    continue;
  }
  if (!pathSet.has(ent.path)) {
    manifest.pages.push(ent);
    pathSet.add(ent.path);
  }
}

if (!manifest.sections.some((s) => s.id === "nd255-2026")) {
  manifest.sections.push({
    id: "nd255-2026",
    title: "Nghị định 255/2026/NĐ-CP — Giao dịch liên kết",
    root: ndRoot,
  });
}
if (!manifest.sections.some((s) => s.id === "tt95-2026")) {
  manifest.sections.push({
    id: "tt95-2026",
    title: "Thông tư 95/2026/TT-BTC — Giao dịch liên kết",
    root: ttRoot,
  });
}
if (!manifest.sections.some((s) => s.id === "giao-dich-lien-ket")) {
  manifest.sections.push({
    id: "giao-dich-lien-ket",
    title: "Giao dịch liên kết",
    root: "/giao-dich-lien-ket/",
  });
}

manifest.pageCount = manifest.pages.length;
const counts = {};
for (const p of manifest.pages) counts[p.docType] = (counts[p.docType] || 0) + 1;
manifest.countsByDocType = counts;

writeFileSync(manifestPath, JSON.stringify(manifest, null, 1) + "\n");
console.log("pageCount", manifest.pageCount);