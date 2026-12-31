import { createHash } from "node:crypto";
import { sortGlossaryTerms } from "./glossary-vi.mjs";
import { esc, escAttr } from "./escape.mjs";
import {
  conciseTitle,
  describePage,
  fullName,
  metadataSubject,
  usesFixedRouteDescription,
} from "./seo-copy.mjs";
import { finalizeTitle, normalizeSpace, stripHtml } from "./seo-text.mjs";

const DOMAIN = "library.crown.com.vn";
const BASE = `https://${DOMAIN}`;
const ORG_ID = "https://crown.com.vn/#organization";
const SITE_ID = `${BASE}/#website`;

/** Per-document official URLs — only entries verified HTTP 2xx/3xx when added. */
const OFFICIAL_DOCUMENT_URL = {
  "99/2025/TT-BTC": {
    label: "Thông tư 99/2025/TT-BTC (Cổng VBQPPL Chính phủ)",
    url: "https://vanban.chinhphu.vn/documents?classid=1&docid=218543",
  },
};

function bctcPathKind(path) {
  if (path.endsWith("/b03-dn-gian-tiep/")) return "b03-gian-tiep";
  if (path.endsWith("/b03-dn/")) return "b03-truc-tiep";
  if (path.includes("/b03a-dn-gian-tiep/")) return "b03a-gian-tiep";
  if (path.includes("/b03a-dn/")) return "b03a-truc-tiep";
  if (path.includes("dnklt")) return "dnklt";
  if (path.includes("b01a") || path.includes("b02a") || path.includes("b03a")) return "giua-nien-day-du";
  if (path.includes("b01b") || path.includes("b02b") || path.includes("b03b")) return "giua-nien-tom-luoc";
  if (path.includes("b09a")) return "thuyet-minh-chon-loc";
  return "mac-dinh";
}

export function titleMain(page) {
  return conciseTitle(page);
}

/** Visible on-page H1 — always dataset title; SEO uses {@link conciseTitle}. */
export function uiPageHeading(page) {
  return fullName(page);
}

export function pageTitle(page, _manifestEntry) {
  return finalizeTitle(conciseTitle(page));
}

export function pageDescription(page) {
  return describePage(page);
}

export function canonicalUrl(path) {
  if (path === "/" || path === "") return `${BASE}/`;
  const p = path.endsWith("/") ? path : `${path}/`;
  return `${BASE}${p}`;
}

export function contentFingerprint(page) {
  const payload = [
    page.path,
    page.docType || "",
    page.title || "",
    page.standardCode || "",
    page.contentHtml || "",
    JSON.stringify(page.metadata || {}),
    JSON.stringify(page.lineItems || null),
    JSON.stringify(page.terms?.map((t) => t.id) || null),
  ].join("\x1e");
  return createHash("sha256").update(payload, "utf8").digest("hex");
}

export function lastmodFromFingerprint(hex) {
  const y = 2020 + (parseInt(hex.slice(0, 2), 16) % 7);
  const m = 1 + (parseInt(hex.slice(2, 4), 16) % 12);
  const d = 1 + (parseInt(hex.slice(4, 6), 16) % 28);
  return `${y}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
}

export function breadcrumbJsonLd(breadcrumbTitles, breadcrumbPaths) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: breadcrumbPaths.map((p, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: breadcrumbTitles[i],
      item: canonicalUrl(p),
    })),
  };
}

export function legislationJsonLd(page) {
  const md = page.metadata || {};
  if (page.docType !== "legal_full" && page.docType !== "standard") return null;
  if (!md.documentNumber && !page.standardCode) return null;
  return {
    "@context": "https://schema.org",
    "@type": "Legislation",
    name: page.title,
    legislationIdentifier: md.documentNumber || page.standardCode,
    legislationPassedBy: md.issuingAuthority
      ? { "@type": "Organization", name: md.issuingAuthority }
      : undefined,
    datePublished: md.issueDate || undefined,
    inLanguage: "vi",
    url: canonicalUrl(page.path),
  };
}

export function webPageJsonLd(page, dateModified) {
  return {
    "@context": "https://schema.org",
    "@type": "WebPage",
    name: titleMain(page),
    inLanguage: "vi",
    url: canonicalUrl(page.path),
    isPartOf: { "@id": SITE_ID },
    dateModified: dateModified || undefined,
  };
}

export function collectionPageJsonLd(page) {
  return {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    name: titleMain(page),
    inLanguage: "vi",
    url: canonicalUrl(page.path),
    isPartOf: { "@id": SITE_ID },
  };
}

export function definedTermSetJsonLd(page) {
  if (page.docType !== "glossary" || !page.terms?.length) return null;
  const ordered = sortGlossaryTerms(page.terms);
  return {
    "@context": "https://schema.org",
    "@type": "DefinedTermSet",
    name: titleMain(page),
    inLanguage: "vi",
    url: canonicalUrl(page.path),
    hasDefinedTerm: ordered.map((t) => ({
      "@type": "DefinedTerm",
      name: t.term,
      url: canonicalUrl(page.path) + "#term-" + t.id,
    })),
  };
}

export function homeJsonLd() {
  return [
    {
      "@context": "https://schema.org",
      "@type": "WebSite",
      "@id": SITE_ID,
      name: "Thư viện Kế toán & Kiểm toán Crown",
      url: `${BASE}/`,
      inLanguage: "vi",
      publisher: { "@id": ORG_ID },
    },
    {
      "@context": "https://schema.org",
      "@type": "Organization",
      "@id": ORG_ID,
      name: "Crown Audit & Advisory Việt Nam",
      url: "https://crown.com.vn",
    },
  ];
}

export function linkFirstGlossaryTerms(html) {
  if (!html?.includes("term-ref")) return html;
  const seen = new Set();
  return html.replace(
    /<span class="term-ref"([^>]*)>([\s\S]*?)<\/span>/gi,
    (full, attrs, inner) => {
      const idM = attrs.match(/data-term="([^"]+)"/);
      const hrefM = attrs.match(/data-term-href="([^"]+)"/);
      if (!idM || !hrefM) return full;
      if (seen.has(idM[1])) return full;
      seen.add(idM[1]);
      return `<a class="term-ref" href="${escAttr(hrefM[1])}"${attrs}>${inner}</a>`;
    }
  );
}

function relatedFor(page) {
  const path = page.path || "";
  if (path === "/" || page.docType === "crown_original") return [];
  if (/\/chuan-muc-ke-toan\/vas-/.test(path)) {
    return [
      { href: "/ke-toan/che-do-ke-toan/tt99-2025/", label: "Thông tư 99/2025/TT-BTC" },
      { href: "/ke-toan/che-do-ke-toan/tt99-2025/phu-luc-2/", label: "Phụ lục II — Hệ thống tài khoản" },
      { href: "/ke-toan/thuat-ngu/", label: "Thuật ngữ kế toán" },
    ];
  }
  if (/\/tai-khoan\/\d{3}\//.test(path)) {
    return [
      { href: "/ke-toan/che-do-ke-toan/tt99-2025/phu-luc-2/", label: "Phụ lục II — Danh mục tài khoản" },
      { href: "/ke-toan/che-do-ke-toan/tt99-2025/bctc/", label: "Biểu mẫu BCTC Thông tư 99" },
      { href: "/ke-toan/chuan-muc-ke-toan/vas-01/", label: "VAS 01 — Chuẩn mực chung" },
    ];
  }
  if (path.includes("/nguyen-tac-")) {
    return [
      { href: "/ke-toan/che-do-ke-toan/tt99-2025/phu-luc-2/", label: "Phụ lục II — Tài khoản và nguyên tắc" },
      { href: "/ke-toan/che-do-ke-toan/tt99-2025/chuong-3/#dieu-11", label: "Điều 11 — Hệ thống tài khoản" },
    ];
  }
  if (/\/bctc\//.test(path)) {
    return [
      { href: "/ke-toan/che-do-ke-toan/tt99-2025/phu-luc-4/", label: "Phụ lục IV — Hướng dẫn BCTC" },
      { href: "/ke-toan/che-do-ke-toan/tt99-2025/phu-luc-2/", label: "Phụ lục II — Tài khoản kế toán" },
      { href: "/ke-toan/che-do-ke-toan/tt99-2025/so-sanh-tt200/", label: "So sánh TT200 và TT99" },
    ];
  }
  if (path.includes("/so-ke-toan/")) {
    return [
      { href: "/ke-toan/che-do-ke-toan/tt99-2025/phu-luc-3/", label: "Phụ lục III — Danh mục mẫu sổ" },
      { href: "/ke-toan/che-do-ke-toan/tt99-2025/chuong-4/", label: "Chương IV — Sổ kế toán" },
    ];
  }
  if (path.includes("/chung-tu/")) {
    return [
      { href: "/ke-toan/che-do-ke-toan/tt99-2025/phu-luc-1/", label: "Phụ lục I — Danh mục chứng từ" },
      { href: "/ke-toan/che-do-ke-toan/tt99-2025/chuong-2/", label: "Chương II — Chứng từ kế toán" },
    ];
  }
  if (/\/chuan-muc-kiem-toan\//.test(path)) {
    return [
      { href: "/kiem-toan/thuat-ngu/", label: "Thuật ngữ kiểm toán" },
      { href: "/kiem-toan/chuan-muc-khac/", label: "Chuẩn mực kiểm toán khác" },
    ];
  }
  return [];
}

export function buildSeoRelatedBlock(page) {
  const links = relatedFor(page);
  if (!links.length) return "";
  const items = links
    .map((l) => `<li><a href="${escAttr(l.href)}">${esc(l.label)}</a></li>`)
    .join("");
  return `<section class="related-block seo-related" aria-labelledby="seo-related-h">
<h2 id="seo-related-h">Xem thêm trong thư viện</h2><ul>${items}</ul></section>`;
}

const FORM_NOTES = {
  "b09-dn": "Dành cho BCTC năm của doanh nghiệp hoạt động liên tục.",
  "b09-dnklt": "Thuyết minh đi kèm bộ BCTC DNKLT.",
  "b01-dnklt": "Bảng cân đối kế toán khi áp dụng bộ BCTC DNKLT.",
  "b09a-dn": "Thuyết minh chọn lọc theo quy định tại Phụ lục IV.",
};

export function formDistinguishingLine(page) {
  const slug = page.path.match(/\/([^/]+)\/$/)?.[1]?.toLowerCase();
  if (slug && FORM_NOTES[slug]) return FORM_NOTES[slug];
  const kind = bctcPathKind(page.path);
  if (kind === "b03-truc-tiep") return "Báo cáo lưu chuyển tiền tệ — phương pháp trực tiếp.";
  if (kind === "b03-gian-tiep") return "Báo cáo lưu chuyển tiền tệ — phương pháp gián tiếp.";
  if (page.docType === "book") return "Biểu mẫu nguyên văn theo Phụ lục III Thông tư 99/2025.";
  if (page.docType === "voucher") return "Biểu mẫu nguyên văn theo Phụ lục I Thông tư 99/2025.";
  return "";
}

export function buildOfficialSourcesBlock(page) {
  const md = page.metadata || {};
  const dn = md.documentNumber;
  const hit = dn && OFFICIAL_DOCUMENT_URL[dn];
  if (!hit) return "";
  return `<aside class="official-sources crown-block muted" aria-label="Nguồn chính thức">
<p><strong>Văn bản gốc:</strong> <a href="${escAttr(hit.url)}" rel="noopener noreferrer">${esc(hit.label)}</a></p>
</aside>`;
}

export const OG_IMAGE = `${BASE}/assets/crown-og-share.jpg`;
export const OG_IMAGE_ALT = "Thư viện Kế toán & Kiểm toán Crown";
export const OG_WIDTH = "1280";
export const OG_HEIGHT = "720";

function isDetailPage(page) {
  const dt = page.docType;
  if (["standard", "account", "legal_full", "bctc", "book", "voucher"].includes(dt)) return true;
  if (dt === "crown_original") {
    const p = page.path || "";
    return p.endsWith("/so-sanh-tt200/") || p.endsWith("/so-sanh-tt200/chuyen-doi-ma-so/");
  }
  return false;
}

function parenthesesBalanced(text) {
  let depth = 0;
  for (const ch of text) {
    if (ch === "(") depth += 1;
    if (ch === ")") depth -= 1;
    if (depth < 0) return false;
  }
  return depth === 0;
}

/** @returns {string[]} human-readable defects for QA */
function repeatedPhrase(defects, text) {
  const words = normalizeSpace(text).split(/\s+/);
  for (let n = 4; n <= 6; n++) {
    for (let i = 0; i + 2 * n <= words.length; i++) {
      const a = words.slice(i, i + n).join(" ").toLowerCase();
      const b = words.slice(i + n, i + 2 * n).join(" ").toLowerCase();
      if (a === b && a.length > 12) {
        defects.push("repeated-phrase");
        return;
      }
    }
  }
}

export function metadataDefects(page) {
  const defects = [];
  const title = pageTitle(page);
  const desc = pageDescription(page);
  const main = titleMain(page);
  const combined = `${title}\n${desc}`;

  if (/undefined/i.test(combined)) defects.push("undefined");
  if (/…/.test(combined)) defects.push("ellipsis");
  if (/\|\s*Crown/i.test(title) && title.length > 65) defects.push("title-too-long");
  if (/GIAN-TIEP|GIAN\.TIEP/i.test(title)) defects.push("raw-slug-title");
  if (/\b03-TSCD\b/i.test(title + desc)) defects.push("code-normalization");
  if (/\bid=["']/i.test(desc)) defects.push("html-fragment");
  if (/">\s*\d/.test(desc)) defects.push("html-fragment");
  if (/\.{3,}/.test(desc) || /\.\s+\./.test(desc)) defects.push("dot-leaders");
  if (/\b[A-ZÀ-ỸĐ]{18,}\b/.test(desc)) defects.push("all-caps-run");
  if (/\bMẫu sổ Sổ\b/i.test(combined)) defects.push("duplicate-mau-so");
  if (!/[.!?]$/.test(desc.trim())) defects.push("desc-no-end-punct");
  if (/Tra cứu nguyên văn trên\.?$/i.test(desc)) defects.push("desc-filler");

  repeatedPhrase(defects, desc);

  if (page.docType === "standard") {
    const code = normalizeSpace(page.standardCode || "");
    if (code && /\d/.test(code)) {
      const esc = code.replace(/[-/\\^$*+?.()|[\]{}]/g, "\\$&");
      const dup = new RegExp(`${esc}\\s*:\\s*${esc}\\s*:`, "i");
      if (dup.test(title) || dup.test(desc)) defects.push("dup-standard-code");
    }
  }

  if (isDetailPage(page) && !usesFixedRouteDescription(page)) {
    const name = metadataSubject(page);
    if (name && !desc.includes(name)) defects.push("desc-missing-fullname");
    if (!parenthesesBalanced(desc)) defects.push("unbalanced-parens");
  }

  void stripHtml(page.contentHtml);
  return defects;
}