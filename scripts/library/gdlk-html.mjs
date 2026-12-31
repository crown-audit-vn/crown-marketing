/** Normalize GDLK legal HTML from Kreston mirror → Crown library dataset. */

const ROMAN = ["", "I", "II", "III", "IV", "V", "VI", "VII", "VIII"];

function sentenceCaseVi(s) {
  const t = (s || "").replace(/\s+/g, " ").trim();
  if (!t) return t;
  const lower = t.toLowerCase();
  return lower.charAt(0).toUpperCase() + lower.slice(1);
}

/** Strip anchor chrome; fix broken `<a` leaks from incomplete removal. */
export function normalizeGdlkNvHtml(raw) {
  let h = raw || "";
  h = h.replace(/<a\b[^>]*\bclass="[^"]*anchor[^"]*"[^>]*>[\s\S]*?<\/a>/gi, "");
  h = h.replace(/<a\b[^>]*\bhref="#dieu-[^"]*"[^>]*>[\s\S]*?<\/a>/gi, "");
  h = h.replace(/<a\s*(?=<\/h[23]>)/gi, "");
  h = h.replace(/<a(?=\s*<\/h)/gi, "");
  h = h.replace(/<h3(\s+class="dieu")/gi, "<h2$1");
  h = h.replace(/<\/h3>/gi, "</h2>");
  h = h.replace(/\sstyle="[^"]*"/gi, "");
  h = h.replace(/\sdata-ui="[^"]*"/gi, "");
  h = h.replace(/\bclass="xr"/g, 'class="xref"');
  h = h.replace(/https?:\/\/thuvien\.kreston\.vn/gi, "");
  h = h.replace(/\shref="\/giao-dich-lien-ket/g, ' href="/giao-dich-lien-ket');
  h = h.replace(/\bND\s+255\b/g, "NĐ 255");
  h = h.replace(/\bND\s*-/g, "NĐ-");
  return h.trim();
}

export function deriveGdlkPageTitle(html, path, fallback) {
  const h = html || "";
  if (path.includes("/chuong-")) {
    const num = Number(path.match(/chuong-(\d+)/)?.[1] || 0);
    const romanLabel = h.match(/<div class="n">(Chương\s+[IVXLCDM]+)<\/div>/i)?.[1];
    const roman = romanLabel || (num ? `Chương ${ROMAN[num] || num}` : "Chương");
    let topic =
      h.match(/<div class="chuong"[^>]*>[\s\S]*?<h1>([^<]+)<\/h1>/i)?.[1] ||
      h.match(/<h1>([^<]+)<\/h1>/i)?.[1] ||
      "";
    topic = sentenceCaseVi(topic);
    if (topic) return `${roman}. ${topic}`;
    return fallback || roman;
  }
  if (path.includes("/phu-luc-")) {
    const n = path.match(/phu-luc-(\d+)/)?.[1];
    const head = n ? `Phụ lục ${ROMAN[Number(n)] || n}` : "Phụ lục";
    const topicRaw = h.match(/<p><strong>([^<]{8,})<\/strong><\/p>/i)?.[1];
    const topic = topicRaw ? sentenceCaseVi(topicRaw) : "";
    if (topic && !/^phụ lục/i.test(topic)) return `${head}. ${topic}`;
    return head;
  }
  if (path.includes("/to-khai/")) {
    return fallback || "Tờ khai";
  }
  return fallback || path;
}

/** Plain label for sidebar Dieu rows — no markup. */
export function dieuHeadingText(htmlFragment) {
  return (htmlFragment || "")
    .replace(/<a\b[^>]*>[\s\S]*?<\/a>/gi, "")
    .replace(/<[^>]+>/g, "")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&amp;/g, "&")
    .replace(/\s+/g, " ")
    .trim();
}