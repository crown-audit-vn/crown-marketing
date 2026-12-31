#!/usr/bin/env node
import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..", "..");
const manifestPath = join(root, "data", "library", "manifest.json");
const PAGES = join(root, "data", "library", "pages");

const batch = process.argv[2] || "d";
const SNIPPET_MAP = {
  d: ".drive-batch-d-snippet.json",
  e: ".drive-batch-e-snippet.json",
  f: ".drive-batch-f-snippet.json",
  g: ".drive-batch-g-snippet.json",
};

function loadPage(path) {
  const id = path.replace(/^\//, "").replace(/\/$/, "").replace(/\//g, "__");
  return JSON.parse(readFileSync(join(PAGES, `${id}.json`), "utf8"));
}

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

function buildDocTree(prefix, paths) {
  const all = paths.filter((p) => p.startsWith(prefix) && p !== prefix).sort();
  const treeNode = (path) => ({
    path,
    title: loadPage(path).title,
    docType: loadPage(path).docType,
  });
  const chuong = all.filter((p) => /\/chuong-\d+\/$/.test(p));
  const pl = all.filter((p) => /\/phu-luc-\d+\/$/.test(p));
  const forms = all.filter((p) => /\/(chung-tu|to-khai|bctc)\//.test(p));
  const roots = all.filter(
    (p) =>
      !p.includes("chuong-") &&
      !p.includes("phu-luc-") &&
      !/\/chung-tu\//.test(p) &&
      p !== prefix &&
      !p.replace(prefix, "").includes("/")
  );
  const kids = [
    ...chuong.map(treeNode),
    ...pl.map(treeNode),
    ...forms.slice(0, 50).map(treeNode),
    ...roots.map(treeNode),
  ];
  return kids;
}

function mergeSnippet(manifest, snippetFile) {
  if (!existsSync(snippetFile)) return;
  const paths = JSON.parse(readFileSync(snippetFile, "utf8"));
  const pathList = paths.map((r) => r.path);
  for (const row of paths) {
    const page = loadPage(row.path);
    const ent = pageEnt(page);
    const idx = manifest.pages.findIndex((p) => p.path === page.path);
    if (idx >= 0) manifest.pages[idx] = ent;
    else manifest.pages.push(ent);
  }
  return pathList;
}

const manifest = JSON.parse(readFileSync(manifestPath, "utf8"));
const snippetPath = join(root, "data/library", SNIPPET_MAP[batch]);
if (batch === "d") {
  manifest.pages = manifest.pages.filter((p) => !p.path.startsWith("/thue/"));
  manifest.tree.children = manifest.tree.children.filter((c) => c.path !== "/thue/");
  manifest.sections = manifest.sections.filter(
    (s) => !["thue", "quan-ly-thue", "thue-gtgt", "thue-tncn", "thue-tndn", "thue-xnk", "thue-ttdb", "thue-tai-nguyen"].includes(s.id)
  );
}
if (batch === "e") {
  manifest.pages = manifest.pages.filter((p) => !p.path.startsWith("/doanh-nghiep-dau-tu/"));
  manifest.tree.children = manifest.tree.children.filter((c) => c.path !== "/doanh-nghiep-dau-tu/");
  manifest.sections = manifest.sections.filter(
    (s) => !["doanh-nghiep-dau-tu", "doanh-nghiep", "dau-tu"].includes(s.id)
  );
}
const pathList = mergeSnippet(manifest, snippetPath) || [];

if (batch === "d" && pathList.length) {
  const thueHub = {
    path: "/thue/",
    title: "Thuế",
    docType: "crown_original",
    children: [
      "quan-ly-thue",
      "hoa-don-dien-tu",
      "thue-gtgt",
      "thue-tncn",
      "thue-tndn",
      "thue-xnk",
      "thue-ttdb",
      "thue-tai-nguyen",
    ].map((slug) => {
      const hub = `/thue/${slug}/`;
      const docs = pathList.filter(
        (p) => p.startsWith(hub) && p !== hub && !p.slice(hub.length).includes("/")
      );
      const subDocs = pathList.filter((p) => p.startsWith(hub) && p.length > hub.length);
      const docRoots = [...new Set(subDocs.map((p) => p.replace(/(chuong|phu-luc|chung-tu|bctc|to-khai).*/, "").replace(/\/?$/, "/")))].filter(
        (p) => p.startsWith(hub) && p !== hub
      );
      const children = docRoots
        .sort()
        .map((docRoot) => ({
          path: docRoot,
          title: loadPage(docRoot).title,
          docType: loadPage(docRoot).docType,
          children: buildDocTree(docRoot, pathList),
        }));
      return {
        path: hub,
        title: loadPage(hub).title,
        docType: "crown_original",
        children,
      };
    }),
  };

  manifest.tree.children = manifest.tree.children.filter((c) => c.path !== "/thue/");
  manifest.tree.children.push(thueHub);

  const sections = [
    { id: "thue", title: "Thuế", root: "/thue/" },
    { id: "quan-ly-thue", title: "Quản lý thuế", root: "/thue/quan-ly-thue/" },
    { id: "hoa-don-dien-tu", title: "Hóa đơn điện tử", root: "/thue/hoa-don-dien-tu/" },
    { id: "thue-gtgt", title: "Thuế GTGT", root: "/thue/thue-gtgt/" },
    { id: "thue-tncn", title: "Thuế TNCN", root: "/thue/thue-tncn/" },
    { id: "thue-tndn", title: "Thuế TNDN", root: "/thue/thue-tndn/" },
    { id: "thue-xnk", title: "Thuế XNK", root: "/thue/thue-xnk/" },
    { id: "thue-ttdb", title: "Thuế TTĐB", root: "/thue/thue-ttdb/" },
    { id: "thue-tai-nguyen", title: "Thuế tài nguyên", root: "/thue/thue-tai-nguyen/" },
  ];
  for (const s of sections) {
    if (!manifest.sections.some((x) => x.id === s.id)) manifest.sections.push(s);
  }
}

if (batch === "e" && pathList.length) {
  const hubRoot = "/doanh-nghiep-dau-tu/";
  const subHubSlugs = ["doanh-nghiep", "dau-tu"];
  const dnDtHub = {
    path: hubRoot,
    title: "Doanh nghiệp & Đầu tư",
    docType: "crown_original",
    children: subHubSlugs.map((slug) => {
      const hub = `${hubRoot}${slug}/`;
      const subDocs = pathList.filter((p) => p.startsWith(hub) && p.length > hub.length);
      const docRoots = [
        ...new Set(
          subDocs
            .map((p) => p.replace(/(chuong|phu-luc|noi-dung).*/, "").replace(/\/?$/, "/"))
            .filter((p) => p.startsWith(hub) && p !== hub)
        ),
      ];
      const children = docRoots
        .sort()
        .map((docRoot) => ({
          path: docRoot,
          title: loadPage(docRoot).title,
          docType: loadPage(docRoot).docType,
          children: buildDocTree(docRoot, pathList),
        }));
      return {
        path: hub,
        title: loadPage(hub).title,
        docType: "crown_original",
        children,
      };
    }),
  };

  manifest.tree.children = manifest.tree.children.filter((c) => c.path !== hubRoot);
  manifest.tree.children.push(dnDtHub);

  const sectionsE = [
    { id: "doanh-nghiep-dau-tu", title: "Doanh nghiệp & Đầu tư", root: hubRoot },
    { id: "doanh-nghiep", title: "Luật Doanh nghiệp", root: "/doanh-nghiep-dau-tu/doanh-nghiep/" },
    { id: "dau-tu", title: "Luật Đầu tư", root: "/doanh-nghiep-dau-tu/dau-tu/" },
  ];
  for (const s of sectionsE) {
    if (!manifest.sections.some((x) => x.id === s.id)) manifest.sections.push(s);
  }
}

manifest.pageCount = manifest.pages.length;
const counts = {};
for (const p of manifest.pages) counts[p.docType] = (counts[p.docType] || 0) + 1;
manifest.countsByDocType = counts;

if (batch === "f" && pathList.length) {
  manifest.pages = manifest.pages.filter((p) => !p.path.startsWith("/ifrs/"));
  manifest.tree.children = manifest.tree.children.filter((c) => c.path !== "/ifrs/");
  manifest.sections = manifest.sections.filter((s) => s.id !== "ifrs");

  const ifrsChildren = pathList
    .filter((p) => p.startsWith("/ifrs/") && p !== "/ifrs/")
    .sort()
    .map((p) => ({
      path: p,
      title: loadPage(p).title,
      docType: loadPage(p).docType,
    }));

  manifest.tree.children.push({
    path: "/ifrs/",
    title: "IFRS & IAS",
    docType: "crown_original",
    children: ifrsChildren,
  });

  if (!manifest.sections.some((s) => s.id === "ifrs")) {
    manifest.sections.push({ id: "ifrs", title: "IFRS & IAS", root: "/ifrs/" });
  }
}

writeFileSync(manifestPath, JSON.stringify(manifest, null, 1) + "\n");
console.log("merge-drive-manifest", batch, "pages", manifest.pageCount);