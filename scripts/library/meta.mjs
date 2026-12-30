import { sortGlossaryTerms } from "./glossary-vi.mjs";

const DOMAIN = "library.crown.com.vn";
const BASE = `https://${DOMAIN}`;

export function canonicalUrl(path) {
  if (path === "/" || path === "") return `${BASE}/`;
  const p = path.endsWith("/") ? path : `${path}/`;
  return `${BASE}${p}`;
}

/**
 * @param {object} page full page JSON
 * @param {object} manifestEntry from manifest.pages
 */
export function pageTitle(page, manifestEntry) {
  const t = page.title || manifestEntry?.title || "Thư viện Crown";
  const dn = page.metadata?.documentNumber;
  if (page.docType === "account" && dn) {
    const acc = page.path.match(/tai-khoan\/(\d+)/);
    if (acc) return `Tài khoản ${acc[1]} ${dn} | ${t} | Thư viện Crown`;
  }
  if (page.docType === "bctc") {
    let variant = "";
    if (page.path.includes("gian-tiep")) variant = " — Phương pháp gián tiếp";
    else if (/b03-dn/.test(page.path) && !page.path.includes("b03a") && !page.path.includes("b03b")) {
      variant = " — Phương pháp trực tiếp";
    }
    return `${t}${variant} | Thông tư 99/2025 BCTC | Thư viện Crown`;
  }
  if (page.docType === "standard" && page.standardCode) {
    return `${page.standardCode} | ${t} | Chuẩn mực | Thư viện Crown`;
  }
  if (page.docType === "legal_full" && dn) {
    return `${dn} — ${t} | Thư viện Crown`;
  }
  return `${t} | Thư viện Kế toán & Kiểm toán Crown`;
}

export function pageDescription(page) {
  const md = page.metadata || {};
  const parts = [];
  if (md.documentNumber) parts.push(md.documentNumber);
  if (md.issuingAuthority) parts.push(md.issuingAuthority);
  if (page.docType === "account") {
    parts.push("Nguyên văn hướng dẫn tài khoản kế toán theo Chế độ kế toán doanh nghiệp.");
  } else if (page.docType === "bctc") {
    parts.push("Biểu mẫu BCTC nguyên văn, mã số dòng, công thức và hướng dẫn lập theo TT99/2025.");
  } else if (page.docType === "standard") {
    parts.push("Văn bản chuẩn mực nguyên văn — tra cứu đoạn, thuật ngữ, tham chiếu chéo.");
  } else if (page.docType === "glossary") {
    parts.push("Định nghĩa thuật ngữ trích từ chuẩn mực kế toán/kiểm toán Việt Nam.");
  } else if (page.docType === "crown_original") {
    parts.push("Thư viện pháp luật kế toán kiểm toán Crown — tra cứu TT99, VAS, VSA.");
  } else {
    parts.push("Tra cứu nguyên văn văn bản pháp luật kế toán và kiểm toán Việt Nam trên Thư viện Crown.");
  }
  parts.push("library.crown.com.vn");
  return parts.join(" · ").slice(0, 320);
}

/**
 * @param {string[]} breadcrumbTitles
 * @param {string[]} breadcrumbPaths
 */
export function breadcrumbJsonLd(breadcrumbTitles, breadcrumbPaths) {
  const elements = breadcrumbPaths.map((path, i) => ({
    "@type": "ListItem",
    position: i + 1,
    name: breadcrumbTitles[i],
    item: canonicalUrl(path),
  }));
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: elements,
  };
}

export function faqJsonLd(faq) {
  if (!faq?.length) return null;
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faq.map((f) => ({
      "@type": "Question",
      name: f.q,
      acceptedAnswer: { "@type": "Answer", text: f.a },
    })),
  };
}

export function legislationJsonLd(page) {
  const md = page.metadata || {};
  if (!md.documentNumber && page.docType !== "legal_full" && page.docType !== "standard") {
    return null;
  }
  return {
    "@context": "https://schema.org",
    "@type": "Legislation",
    name: page.title,
    legislationIdentifier: md.documentNumber || page.standardCode || undefined,
    legislationPassedBy: md.issuingAuthority
      ? { "@type": "Organization", name: md.issuingAuthority }
      : undefined,
    datePublished: md.issueDate || undefined,
    inLanguage: "vi",
    url: canonicalUrl(page.path),
  };
}

export function definedTermSetJsonLd(page) {
  if (page.docType !== "glossary" || !page.terms?.length) return null;
  const ordered = sortGlossaryTerms(page.terms);
  return {
    "@context": "https://schema.org",
    "@type": "DefinedTermSet",
    name: page.title,
    inLanguage: "vi",
    url: canonicalUrl(page.path),
    hasDefinedTerm: ordered.slice(0, 50).map((t) => ({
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
      name: "Thư viện Kế toán & Kiểm toán Crown",
      url: `${BASE}/`,
      inLanguage: "vi",
      publisher: {
        "@type": "Organization",
        name: "Crown Audit & Advisory Việt Nam",
        url: "https://crown.com.vn",
      },
      potentialAction: {
        "@type": "SearchAction",
        target: `${BASE}/?q={search_term_string}`,
        "query-input": "required name=search_term_string",
      },
    },
    {
      "@context": "https://schema.org",
      "@type": "Organization",
      name: "Crown Audit & Advisory Việt Nam",
      url: "https://crown.com.vn",
      sameAs: ["https://www.facebook.com/tamdoanhgroup"],
    },
  ];
}