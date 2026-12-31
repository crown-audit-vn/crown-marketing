/** Plain-text helpers for SEO titles/descriptions from page dataset fields. */

export function normalizeSpace(s) {
  return (s || "").replace(/\s+/g, " ").trim();
}

export function stripHtml(html) {
  return normalizeSpace(
    (html || "")
      .replace(/<script[\s\S]*?<\/script>/gi, "")
      .replace(/<style[\s\S]*?<\/style>/gi, "")
      .replace(/<[^>]+>/g, " ")
      .replace(/&nbsp;/g, " ")
  );
}

/** Prefer first substantive <p> (skip căn cứ boilerplate). */
export function looksLikeBoilerplate(t) {
  if (!t || t.length < 25) return true;
  if (/^Biểu mẫu\s*\(nguyên văn\)/i.test(t)) return true;
  if (/^Căn cứ\s+Luật/i.test(t)) return true;
  if (/^THÔNG TƯ$/i.test(t)) return true;
  if (/CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM/i.test(t) && t.length < 80) return true;
  if (/^CHUẨN MỰC VIỆT NAM/i.test(t)) return true;
  if (/Chuẩn mực (kiểm toán|số)\s+\d+/i.test(t) && t.length < 120) return true;
  const letters = t.replace(/[^A-Za-zÀ-ỹĐđ]/g, "");
  const uppers = letters.replace(/[^A-ZÀ-ỸĐ]/g, "");
  if (letters.length > 20 && uppers.length / letters.length > 0.85) return true;
  return false;
}

export function firstSubstantiveParagraph(html, minLen = 35) {
  const chunks = (html || "").split(/<\/p>/i);
  for (const chunk of chunks) {
    const t = stripHtml(chunk);
    if (t.length < minLen) continue;
    if (looksLikeBoilerplate(t)) continue;
    return t;
  }
  for (const chunk of chunks) {
    const t = stripHtml(chunk);
    if (t.length < 20 || looksLikeBoilerplate(t)) continue;
    return t;
  }
  return "";
}

/** First accounting-principle paragraph on TT99 account pages. */
export function firstAccountLead(html) {
  const src = html || "";
  const idx = src.search(/id=["']nguyen-tac["']/i);
  const tail = idx >= 0 ? src.slice(idx) : src;
  for (const chunk of tail.split(/<\/p>/i)) {
    let t = normalizeSpace(stripHtml(chunk));
    if (!t || t.length < 25) continue;
    if (/^\d+\.\s*Nguyên tắc kế toán\s*$/i.test(t)) continue;
    if (/^[a-zđ]\)\s*Nguyên tắc/i.test(t) && t.length < 90) continue;
    t = t.replace(/^\d+(\.\d+)+\.\s+/, "").replace(/^-\s+/, "");
    if (t.length < 35 || looksLikeBoilerplate(t)) continue;
    return t;
  }
  return firstSubstantiveParagraph(html, 35);
}

export function purposeFromBookHtml(html) {
  const m = (html || "").match(/Mục đích[^<]*<\/h2>\s*<p[^>]*>([\s\S]*?)<\/p>/i);
  if (m) return normalizeSpace(stripHtml(m[1])).replace(/:\s*$/, "");
  const m2 = (html || "").match(/<strong>1\.\s*Mục đích[^<]*<\/strong>\s*<\/h2>\s*<p[^>]*>([\s\S]*?)<\/p>/i);
  if (m2) return normalizeSpace(stripHtml(m2[1])).replace(/:\s*$/, "");
  return firstSubstantiveParagraph(html, 25);
}

const FORM_SEG_VI = {
  tscd: "TSCĐ",
  ldtl: "LĐTL",
  dntt: "ĐNTT",
  gtgt: "GTGT",
  bh: "BH",
  dnklt: "DNKLT",
};

function segmentFormCodePart(p) {
  if (/^\d+$/.test(p)) return p;
  const vi = FORM_SEG_VI[p.toLowerCase()];
  if (vi) return vi;
  if (/^[a-z]\d+[a-z0-9]*$/i.test(p)) {
    return p.charAt(0).toUpperCase() + p.slice(1);
  }
  return p.toUpperCase();
}

/** SEO form codes — preserve slug casing (B03a, S02a). */
export function formCodeFromSlug(slug) {
  if (!slug) return "";
  const s = slug.replace(/-gian-tiep$/i, "");
  const parts = s.split("-").filter(Boolean);
  if (!parts.length) return "";
  return parts.map(segmentFormCodePart).join("-");
}

export function displayFormCodeFromSlug(slug) {
  return formCodeFromSlug(slug);
}

export function stripTrailingFormCode(title, code) {
  if (!title || !code) return normalizeSpace(title);
  const c = code.replace(/-/g, "[\\s-]*");
  const re = new RegExp(`[\\s,–—-]*${c}\\s*$`, "i");
  return normalizeSpace(title.replace(re, ""));
}

export function dedupeDocumentTitle(title, documentNumber) {
  let t = normalizeSpace(title);
  const dn = documentNumber ? normalizeSpace(documentNumber) : "";
  if (!dn) return t;
  if (t.startsWith(dn)) {
    t = normalizeSpace(t.slice(dn.length).replace(/^[–—:\s-]+/, ""));
  }
  if (t.toLowerCase().includes(dn.toLowerCase())) {
    t = normalizeSpace(t.replace(dn, "").replace(/^[–—:\s-]+/, ""));
  }
  return t || normalizeSpace(title);
}

const TITLE_BRAND = " | Crown";

/** HTML &lt;title&gt;: append brand only when the full string is ≤ 65 characters. */
export function finalizeTitle(main) {
  const body = normalizeSpace(main) || "Thư viện kế toán và kiểm toán Việt Nam";
  if (body.length + TITLE_BRAND.length <= 65) return body + TITLE_BRAND;
  return body;
}

function ensureSentenceEnd(t) {
  let s = normalizeSpace(t).replace(/[;:,]\s*$/, "").trim();
  if (!s) return "";
  if (!/[.!?…]$/.test(s)) s += ".";
  return s;
}

/** Publishable meta description — no length truncation. */
export function finalizeDescription(text) {
  return ensureSentenceEnd(normalizeSpace(text));
}