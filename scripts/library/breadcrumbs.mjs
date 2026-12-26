/**
 * Breadcrumb paths and titles for library pages.
 * @param {string} path canonical page path with trailing slash
 * @param {Map<string, object>} pagesByPath
 * @param {object[]} manifestPages
 */
export function breadcrumbsFor(path, pagesByPath, manifestPages) {
  const titles = ["Thư viện"];
  const paths = ["/"];
  const segments = path.replace(/^\//, "").replace(/\/$/, "").split("/").filter(Boolean);
  const parts = [];
  for (const seg of segments) {
    parts.push(seg);
    const acc = `/${parts.join("/")}/`;
    const p = pagesByPath.get(acc);
    if (p) {
      titles.push(p.title);
      paths.push(acc);
      continue;
    }
    const part = manifestPages.find((x) => x.path === acc);
    if (part) {
      titles.push(part.title);
      paths.push(acc);
    }
  }
  return { titles, paths };
}