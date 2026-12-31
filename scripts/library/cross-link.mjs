import { parseHTML } from "linkedom";

const SKIP_TAGS = new Set([
  "A",
  "SCRIPT",
  "STYLE",
  "CODE",
  "PRE",
  "H1",
  "H2",
  "H3",
  "H4",
  "BUTTON",
  "SUMMARY",
]);

/**
 * @param {Map<string, object>} pagesByPath
 */
export function buildCrossLinkMaps(pagesByPath) {
  /** @type {Map<string, string>} */
  const accountHref = new Map();
  /** @type {Map<string, string>} */
  const standardHref = new Map();
  for (const page of pagesByPath.values()) {
    const acc = page.path.match(/\/tai-khoan\/(\d{3})\//);
    if (acc) accountHref.set(acc[1], page.path);
    if (page.standardCode) {
      const key = page.standardCode.replace(/\s+/g, " ").trim().toUpperCase();
      standardHref.set(key, page.path);
      const short = key.match(/^(VAS|VSA|VSQC)\s*(\d+)/);
      if (short) standardHref.set(`${short[1]} ${short[2]}`, page.path);
    }
  }

  const staticPaths = {
    "PHỤ LỤC I": "/ke-toan/che-do-ke-toan/tt99-2025/phu-luc-1/",
    "PHỤ LỤC II": "/ke-toan/che-do-ke-toan/tt99-2025/phu-luc-2/",
    "PHỤ LỤC III": "/ke-toan/che-do-ke-toan/tt99-2025/phu-luc-3/",
    "PHỤ LỤC IV": "/ke-toan/che-do-ke-toan/tt99-2025/phu-luc-4/",
    "Phụ lục I": "/ke-toan/che-do-ke-toan/tt99-2025/phu-luc-1/",
    "Phụ lục II": "/ke-toan/che-do-ke-toan/tt99-2025/phu-luc-2/",
    "Phụ lục III": "/ke-toan/che-do-ke-toan/tt99-2025/phu-luc-3/",
    "Phụ lục IV": "/ke-toan/che-do-ke-toan/tt99-2025/phu-luc-4/",
    "CHƯƠNG I": "/ke-toan/che-do-ke-toan/tt99-2025/chuong-1/",
    "CHƯƠNG II": "/ke-toan/che-do-ke-toan/tt99-2025/chuong-2/",
    "CHƯƠNG III": "/ke-toan/che-do-ke-toan/tt99-2025/chuong-3/",
    "CHƯƠNG IV": "/ke-toan/che-do-ke-toan/tt99-2025/chuong-4/",
    "CHƯƠNG V": "/ke-toan/che-do-ke-toan/tt99-2025/chuong-5/",
    "CHƯƠNG VI": "/ke-toan/che-do-ke-toan/tt99-2025/chuong-6/",
    "Chương I": "/ke-toan/che-do-ke-toan/tt99-2025/chuong-1/",
    "Chương II": "/ke-toan/che-do-ke-toan/tt99-2025/chuong-2/",
    "Chương III": "/ke-toan/che-do-ke-toan/tt99-2025/chuong-3/",
    "Chương IV": "/ke-toan/che-do-ke-toan/tt99-2025/chuong-4/",
    "Chương V": "/ke-toan/che-do-ke-toan/tt99-2025/chuong-5/",
    "Chương VI": "/ke-toan/che-do-ke-toan/tt99-2025/chuong-6/",
  };

  const bctcPaths = {
    "B01-DN": "/ke-toan/che-do-ke-toan/tt99-2025/bctc/b01-dn/",
    "B01-DNKLT": "/ke-toan/che-do-ke-toan/tt99-2025/bctc/b01-dnklt/",
    "B02-DN": "/ke-toan/che-do-ke-toan/tt99-2025/bctc/b02-dn/",
    "B03-DN": "/ke-toan/che-do-ke-toan/tt99-2025/bctc/b03-dn/",
    "B09-DN": "/ke-toan/che-do-ke-toan/tt99-2025/bctc/b09-dn/",
  };

  /** @type {Map<string, Map<string, string>>} */
  const accountByRegime = new Map();
  for (const page of pagesByPath.values()) {
    const acc = page.path.match(/^(\/ke-toan\/che-do-ke-toan\/[^/]+\/)tai-khoan\/(\d{3})\//);
    if (!acc) continue;
    if (!accountByRegime.has(acc[1])) accountByRegime.set(acc[1], new Map());
    accountByRegime.get(acc[1]).set(acc[2], page.path);
  }

  return { accountHref, accountByRegime, standardHref, staticPaths, bctcPaths };
}

function resolveAccountHref(code, pagePath, maps, pagesByPath) {
  const regime = pagePath.match(/^(\/ke-toan\/che-do-ke-toan\/[^/]+\/)/)?.[1];
  if (regime) {
    const inRegime = maps.accountByRegime?.get(regime)?.get(code);
    if (inRegime && pagesByPath.has(inRegime)) return inRegime;
  }
  const fallback = maps.accountHref.get(code);
  if (fallback && pagesByPath.has(fallback)) return fallback;
  return null;
}

/**
 * @param {string} html
 * @param {string} pagePath
 * @param {ReturnType<buildCrossLinkMaps>} maps
 */
export function autoLinkContent(html, pagePath, maps, pagesByPath) {
  if (!html?.trim()) return html || "";
  const selfAcc = pagePath.match(/\/tai-khoan\/(\d{3})\//)?.[1] || null;
  const { document } = parseHTML(`<div id="root">${html}</div>`);
  const root = document.getElementById("root");
  if (!root) return html;

  const patterns = [
    {
      re: /\b(Tài khoản)\s+(\d{3})\b/gi,
      link(code, _m, label) {
        if (code === selfAcc) return null;
        const href = resolveAccountHref(code, pagePath, maps, pagesByPath);
        if (!href) return null;
        return { href, text: `${label} ${code}` };
      },
    },
    {
      re: /\b(TK)\s+(\d{3})\b/g,
      link(code, _m, label) {
        if (code === selfAcc) return null;
        const href = resolveAccountHref(code, pagePath, maps, pagesByPath);
        if (!href) return null;
        return { href, text: `${label} ${code}` };
      },
    },
  ];

  function walk(node) {
    if (node.nodeType === 3) {
      let text = node.textContent || "";
      let changed = false;
      for (const { re, link } of patterns) {
        re.lastIndex = 0;
        if (!re.test(text)) continue;
        re.lastIndex = 0;
        const frag = document.createDocumentFragment();
        let last = 0;
        let m;
        while ((m = re.exec(text))) {
          const before = text.slice(last, m.index);
          if (before) frag.appendChild(document.createTextNode(before));
          const hit = link(m[2], m, m[1]);
          if (hit) {
            const a = document.createElement("a");
            a.setAttribute("href", hit.href);
            a.setAttribute("class", "xref tk-xref");
            a.textContent = hit.text;
            frag.appendChild(a);
            changed = true;
          } else {
            frag.appendChild(document.createTextNode(m[0]));
          }
          last = m.index + m[0].length;
        }
        if (changed) {
          frag.appendChild(document.createTextNode(text.slice(last)));
          node.replaceWith(frag);
          return;
        }
      }

      for (const [phrase, href] of Object.entries(maps.staticPaths)) {
        if (!text.includes(phrase)) continue;
        const idx = text.indexOf(phrase);
        const frag = document.createDocumentFragment();
        if (idx > 0) frag.appendChild(document.createTextNode(text.slice(0, idx)));
        const a = document.createElement("a");
        a.setAttribute("href", href);
        a.setAttribute("class", "xref doc-xref");
        a.textContent = phrase;
        frag.appendChild(a);
        frag.appendChild(document.createTextNode(text.slice(idx + phrase.length)));
        node.replaceWith(frag);
        return;
      }

      for (const [form, href] of Object.entries(maps.bctcPaths)) {
        const reForm = new RegExp(`\\b(${form.replace("-", "\\-")})\\b`, "g");
        if (!reForm.test(text)) continue;
        reForm.lastIndex = 0;
        const frag = document.createDocumentFragment();
        let last = 0;
        let m;
        while ((m = reForm.exec(text))) {
          if (m.index > last) frag.appendChild(document.createTextNode(text.slice(last, m.index)));
          const a = document.createElement("a");
          a.setAttribute("href", href);
          a.setAttribute("class", "xref bctc-xref");
          a.textContent = m[1];
          frag.appendChild(a);
          last = m.index + m[0].length;
        }
        frag.appendChild(document.createTextNode(text.slice(last)));
        node.replaceWith(frag);
        return;
      }

      const stdRe = /\b(VAS|VSA|VSQC)\s*(\d{1,4})\b/g;
      if (stdRe.test(text)) {
        stdRe.lastIndex = 0;
        const frag = document.createDocumentFragment();
        let last = 0;
        let m;
        while ((m = stdRe.exec(text))) {
          if (m.index > last) frag.appendChild(document.createTextNode(text.slice(last, m.index)));
          const key = `${m[1]} ${m[2]}`;
          const href = maps.standardHref.get(key) || maps.standardHref.get(`${m[1]}${m[2]}`);
          if (href) {
            const a = document.createElement("a");
            a.setAttribute("href", href);
            a.setAttribute("class", "xref std-xref");
            a.textContent = m[0];
            frag.appendChild(a);
          } else {
            frag.appendChild(document.createTextNode(m[0]));
          }
          last = m.index + m[0].length;
        }
        frag.appendChild(document.createTextNode(text.slice(last)));
        node.replaceWith(frag);
      }
      return;
    }
    if (node.nodeType !== 1) return;
    const el = /** @type {Element} */ (node);
    if (SKIP_TAGS.has(el.tagName)) return;
    if (el.classList?.contains("term-ref") || el.hasAttribute("data-term")) return;
    const kids = [...el.childNodes];
    for (const k of kids) walk(k);
  }

  walk(root);
  return root.innerHTML;
}