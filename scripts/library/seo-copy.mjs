/**
 * SEO titles and descriptions — route-fixed hubs + page-derived detail metadata.
 */
import { formCodeFromSlug, normalizeSpace } from "./seo-text.mjs";

const TT99 = "Thông tư 99/2025/TT-BTC";
const TT210 = "Thông tư 210/2009/TT-BTC";

const ROUTE_TITLE = {
  "/": "Thư viện kế toán và kiểm toán Việt Nam",
  "/kiem-toan/chuan-muc-khac/": "Chuẩn mực soát xét, đảm bảo và dịch vụ liên quan",
  "/ifrs/": "IFRS & IAS — Tóm tắt Crown",
};

const ROUTE_DESC = {
  "/":
    "Tra cứu toàn văn Thông tư 99/2025/TT-BTC, chuẩn mực kế toán VAS, chuẩn mực kiểm toán VSA, hệ thống tài khoản, biểu mẫu và thuật ngữ kế toán, kiểm toán.",
  "/ke-toan/":
    "Tra cứu chế độ kế toán doanh nghiệp theo Thông tư 99/2025/TT-BTC, 26 chuẩn mực kế toán Việt Nam (VAS) và thuật ngữ kế toán.",
  "/kiem-toan/":
    "Tra cứu chuẩn mực kiểm toán Việt Nam (VSA), VSQC 1, các chuẩn mực VSRE, VSAE, VSRS và thuật ngữ kiểm toán.",
  "/ke-toan/che-do-ke-toan/":
    "Tra cứu chế độ kế toán doanh nghiệp theo Thông tư 99/2025/TT-BTC, gồm chứng từ, hệ thống tài khoản, sổ kế toán và báo cáo tài chính.",
  "/ke-toan/che-do-ke-toan/tt99-2025/":
    "Toàn văn Thông tư 99/2025/TT-BTC hướng dẫn chế độ kế toán doanh nghiệp và các phụ lục kèm theo.",
  "/ke-toan/che-do-ke-toan/tt99-2025/bctc/":
    "Danh mục biểu mẫu báo cáo tài chính theo Phụ lục IV Thông tư 99/2025/TT-BTC, gồm báo cáo năm và báo cáo giữa niên độ.",
  "/ke-toan/che-do-ke-toan/tt99-2025/so-sanh-tt200/":
    "So sánh những thay đổi giữa Thông tư 99/2025/TT-BTC và Thông tư 200/2014/TT-BTC về chế độ kế toán doanh nghiệp.",
  "/ke-toan/che-do-ke-toan/tt99-2025/so-sanh-tt200/chuyen-doi-ma-so/":
    "Bảng chuyển đổi mã số từ Thông tư 200/2014/TT-BTC sang Thông tư 99/2025/TT-BTC.",
  "/ke-toan/chuan-muc-ke-toan/":
    "Danh mục và toàn văn 26 chuẩn mực kế toán Việt Nam (VAS) cùng Thông tư 210/2009/TT-BTC về công cụ tài chính.",
  "/kiem-toan/chuan-muc-kiem-toan/":
    "Danh mục và toàn văn các chuẩn mực kiểm toán Việt Nam (VSA) và chuẩn mực kiểm soát chất lượng VSQC 1.",
  "/kiem-toan/chuan-muc-khac/":
    "Toàn văn các chuẩn mực VSRE, VSAE, VSRS, khuôn khổ về hợp đồng dịch vụ đảm bảo và chuẩn mực đạo đức nghề nghiệp kế toán, kiểm toán.",
  "/giao-dich-lien-ket/":
    "Tra cứu Nghị định 255/2026/NĐ-CP và Thông tư 95/2026/TT-BTC về giao dịch liên kết, phụ lục và mẫu tờ khai trên Thư viện Crown.",
  "/giao-dich-lien-ket/nghi-dinh-thong-tu/":
    "Danh mục Nghị định 255/2026/NĐ-CP và Thông tư 95/2026/TT-BTC về quản lý thuế và hướng dẫn giao dịch liên kết.",
  "/giao-dich-lien-ket/nghi-dinh-thong-tu/nd255-2026/":
    "Toàn văn Nghị định 255/2026/NĐ-CP quy định về giao dịch liên kết, phụ lục và mẫu tờ khai.",
  "/giao-dich-lien-ket/nghi-dinh-thong-tu/tt95-2026/":
    "Toàn văn Thông tư 95/2026/TT-BTC hướng dẫn giao dịch liên kết, hiệp định thuế và APA.",
  "/thue/":
    "Văn bản quy phạm về thuế trên Thư viện Crown: quản lý thuế, GTGT, TNCN, TNDN, XNK, TTĐB, tài nguyên và hóa đơn điện tử.",
  "/thue/quan-ly-thue/": "Luật Quản lý thuế, Nghị định và Thông tư hướng dẫn về quản lý thuế.",
  "/thue/hoa-don-dien-tu/": "Nghị định và Thông tư về hóa đơn, chứng từ điện tử và xử phạt vi phạm hành chính về thuế, hóa đơn.",
  "/thue/thue-gtgt/": "Luật và văn bản hướng dẫn về thuế giá trị gia tăng (GTGT).",
  "/thue/thue-tncn/": "Luật và văn bản hướng dẫn về thuế thu nhập cá nhân (TNCN).",
  "/thue/thue-tndn/": "Luật và văn bản hướng dẫn về thuế thu nhập doanh nghiệp (TNDN).",
  "/thue/thue-xnk/": "Luật và văn bản về thuế xuất khẩu, nhập khẩu (XNK).",
  "/thue/thue-ttdb/": "Luật và văn bản về thuế tiêu thụ đặc biệt (TTĐB).",
  "/thue/thue-tai-nguyen/": "Văn bản hợp nhất và Thông tư về thuế tài nguyên, bảo vệ môi trường.",
  "/doanh-nghiep-dau-tu/":
    "Luật Doanh nghiệp (văn bản hợp nhất 67/VBHN-VPQH), Luật Đầu tư 143/2025/QH15 và các văn bản thay thế trên Thư viện Crown.",
  "/doanh-nghiep-dau-tu/doanh-nghiep/":
    "Văn bản hợp nhất Luật Doanh nghiệp hiện hành và Luật Doanh nghiệp 68/2014/QH13 đã hết hiệu lực.",
  "/doanh-nghiep-dau-tu/dau-tu/":
    "Luật Đầu tư 143/2025/QH15 và các luật tiền nhiệm 67/2014, 61/2020 đã thay thế.",
  "/ifrs/":
    "Tóm tắt IFRS, IAS, IFRIC và SIC do Crown biên soạn: mục tiêu, phạm vi, đối chiếu VAS, ngày hiệu lực. Không thay thế chuẩn mực chính thức IFRS Foundation.",
  "/dieu-khoan-su-dung/":
    "Điều khoản sử dụng Thư viện Crown: mục đích tra cứu, nguồn nguyên văn pháp luật, giới hạn trách nhiệm và quyền sở hữu trí tuệ.",
  "/chinh-sach-quyen-rieng-tu/":
    "Chính sách quyền riêng tư Thư viện Crown: dữ liệu kỹ thuật, cookie, tùy chọn hiển thị và cách liên hệ khi cần hỗ trợ.",
};

function ensureSentenceEnd(t) {
  const s = normalizeSpace(t);
  if (!s) return "";
  return /[.!?…]$/.test(s) ? s : `${s}.`;
}

export function metaDescription(text) {
  return ensureSentenceEnd(text);
}

export function publishTitle(main) {
  return normalizeSpace(main);
}

export function fullName(page) {
  return normalizeSpace(page.title || "");
}

/** Primary label for metadata QA (matches published title before brand suffix). */
export function metadataSubject(page) {
  const route = normalizeRoute(page.path);
  if (ROUTE_TITLE[route]) return ROUTE_TITLE[route];
  return conciseTitle(page);
}

function normalizeRoute(path) {
  if (!path || path === "") return "/";
  return path.endsWith("/") ? path : `${path}/`;
}

function routeTitle(page) {
  return ROUTE_TITLE[normalizeRoute(page.path)];
}

function routeDescription(page) {
  return ROUTE_DESC[normalizeRoute(page.path)];
}

/** True when description is user-fixed for this exact route (skip derived fullname QA). */
export function usesFixedRouteDescription(page) {
  return Boolean(routeDescription(page));
}

function verifiedIssuing(page) {
  const md = page.metadata || {};
  if (md.issuingDocument) return normalizeSpace(md.issuingDocument);
  if (md.documentNumber && md.documentType) {
    return `${md.documentType} ${md.documentNumber}`;
  }
  if (md.documentNumber) return normalizeSpace(md.documentNumber);
  return "";
}

function toSentenceCasePhrase(s) {
  const t = normalizeSpace(s);
  if (!t) return "";
  const lower = t.toLowerCase();
  return lower.charAt(0).toUpperCase() + lower.slice(1);
}

function stripCodePrefix(title, code) {
  let t = fullName({ title });
  if (!code) return t;
  const esc = code.replace(/[-/\\^$*+?.()|[\]{}]/g, "\\$&");
  const re = new RegExp(`^${esc}\\s*:\\s*`, "i");
  while (re.test(t)) t = normalizeSpace(t.replace(re, ""));
  return t;
}

/** Topic line for standards — dataset title without a leading standard code. */
function standardTopic(page, code) {
  const name = fullName(page);
  if (!code) return name;
  if (name.toLowerCase().startsWith(code.toLowerCase())) {
    return stripCodePrefix(name, code) || name;
  }
  return name;
}

function isMostlyAllCaps(s) {
  const letters = (s || "").replace(/[^A-Za-zÀ-ỹĐđ]/g, "");
  if (letters.length < 8) return false;
  const uppers = letters.replace(/[^A-ZÀ-ỸĐ]/g, "");
  return uppers.length / letters.length > 0.7;
}

function sentenceCaseFormName(name) {
  const t = normalizeSpace(name);
  return isMostlyAllCaps(t) ? toSentenceCasePhrase(t) : t;
}

function stripTrailingFormFromTitle(title, slug, code) {
  let t = normalizeSpace(title);
  t = t.replace(/\s*-\s*Mẫu\s+số\s+B\s*\d+\s*-\s*DNKLT\s*$/i, "");
  t = t.replace(/\s*-\s*Mẫu\s+số\s+B\s*\d+\s*-\s*DN\s*$/i, "");
  t = t.replace(/\s*-\s*B\s*\d+[a-z]?\s*[-–—]\s*DNKLT\s*$/i, "");
  t = t.replace(/\s*-\s*B\s*\d+[a-z]?\s*[-–—]\s*DN\s*(gián\s*tiếp|trực\s*tiếp)?\s*$/i, "");
  t = t.replace(/\s*-\s*B\s*\d+[a-z]?\s*[-–]?\s*DN\s*(gián\s*tiếp|trực\s*tiếp)\s*$/i, "");
  t = t.replace(/\s*-\s*B\d+[a-z]?\s*[-–]?\s*DN\s+(gián\s*tiếp|trực\s*tiếp)\s*$/i, "");
  t = t.replace(/\s*\(\s*B\d+[a-z]?\s*[-–]?\s*DN(?:KLT)?\s*\)\s*$/i, "");
  if (code) {
    const esc = code.replace(/[-/\\^$*+?.()|[\]{}]/g, "\\$&");
    t = t.replace(new RegExp(`\\s*[-–—]?\\s*${esc}\\s*(gián\\s*tiếp|trực\\s*tiếp)?\\s*$`, "i"), "");
    t = t.replace(new RegExp(`\\s+${esc}\\s*$`, "i"), "");
  }
  if (slug) {
    const slugCode = formCodeFromSlug(slug);
    if (slugCode && slugCode !== code) {
      const esc = slugCode.replace(/[-/\\^$*+?.()|[\]{}]/g, "\\$&");
      t = t.replace(new RegExp(`\\s*[-–—]?\\s*${esc}\\s*(gián\\s*tiếp|trực\\s*tiếp)?\\s*$`, "i"), "");
    }
  }
  return normalizeSpace(t);
}

function applyB03MethodSuffix(name, slug, path) {
  const base = (slug || "").replace(/-gian-tiep$/i, "");
  if (!/^b03a?-dn/i.test(base)) return name;
  const method = (path || "").includes("gian-tiep") ? "phương pháp gián tiếp" : "phương pháp trực tiếp";
  if (/\(dạng đầy đủ\)/i.test(name)) {
    return name.replace(/\(dạng đầy đủ\)/i, `(dạng đầy đủ, ${method})`);
  }
  return `${name} (phương pháp ${method.replace(/^phương pháp\s+/, "")})`;
}

function formDisplayName(page, slug) {
  const code = formCodeFromSlug(slug);
  let name = stripTrailingFormFromTitle(page.title, slug, code);
  name = applyB03MethodSuffix(name, slug, page.path);
  name = sentenceCaseFormName(name);
  return { code, name };
}

function gdlkDocMeta(path) {
  if (path.startsWith("/giao-dich-lien-ket/nghi-dinh-thong-tu/nd255-2026/")) {
    return "Nghị định 255/2026/NĐ-CP";
  }
  if (path.startsWith("/giao-dich-lien-ket/nghi-dinh-thong-tu/tt95-2026/")) {
    return "Thông tư 95/2026/TT-BTC";
  }
  return null;
}

/** Short SEO label for accounting regimes (not TT99 hubs). */
function regimeSeoLabel(page) {
  const md = page.metadata?.documentNumber;
  if (md?.match(/^\d+\/\d+\/TT-BTC/)) {
    return `Thông tư ${md.match(/^(\d+\/\d+)/)[1]}`;
  }
  const path = page.path || "";
  if (path.includes("/tt133-2016/")) return "Thông tư 133/2016";
  if (path.includes("/tt200-2014/")) return "Thông tư 200/2014";
  if (path.includes("/tt202-2014/")) return "Thông tư 202/2014";
  if (path.includes("/tt99-2025/")) return "Thông tư 99";
  return null;
}

function regimeSeoFull(page) {
  const md = page.metadata?.documentNumber;
  if (md?.includes("/TT-BTC")) return `Thông tư ${md}`;
  const short = regimeSeoLabel(page);
  if (!short || short === "Thông tư 99") return TT99;
  return `${short}/TT-BTC`;
}

function crownLawDocMeta(page) {
  const path = page.path || "";
  if (!path.startsWith("/thue/") && !path.startsWith("/doanh-nghiep-dau-tu/")) return null;
  const iss = verifiedIssuing(page);
  if (iss) return iss;
  return null;
}

function titleLegal(page) {
  const path = page.path || "";
  const raw = fullName(page);
  const lawDoc = crownLawDocMeta(page);
  const gdlkDoc = gdlkDocMeta(path);
  if (lawDoc) {
    const ch = raw.match(/^(Chương\s+[IVXLC]+)\.\s*(.+)$/i) || raw.match(/^(Chương\s+[IVXLC]+)\s*[-–—]\s*(.+)$/i);
    if (ch) {
      const roman = ch[1];
      const topic = toSentenceCasePhrase(ch[2].split(/\s+—\s+/)[0].trim()) || "Nội dung chương";
      if (String(ch[0]).includes(".")) return `${roman}. ${topic} — ${lawDoc}`;
      return `${roman} ${lawDoc}: ${topic}`;
    }
    const pl = raw.match(/^(Phụ lục\s+[IVXLC\d]+)(?:\.\s*(.+))?$/i);
    if (pl) {
      const tail = pl[2] ? `: ${toSentenceCasePhrase(pl[2].slice(0, 120))}` : "";
      return `${pl[1]} — ${lawDoc}${tail}`;
    }
    if (/\/[^/]+\/?$/.test(path.replace(/\/$/, "")) && !path.includes("/chuong-") && !path.includes("/phu-luc-")) {
      return raw.includes(lawDoc) ? raw : `${lawDoc}: ${raw}`;
    }
    return raw.includes(lawDoc) ? raw : `${lawDoc} — ${raw}`;
  }
  if (gdlkDoc) {
    const ch = raw.match(/^(Chương\s+[IVXLC]+)\.\s*(.+)$/i);
    if (ch) return `${ch[1]} ${gdlkDoc}: ${toSentenceCasePhrase(ch[2])}`;
    const pl = raw.match(/^(Phụ lục\s+[IVXLC\d]+)(?:\.\s*(.+))?$/i);
    if (pl) {
      const tail = pl[2] ? `: ${toSentenceCasePhrase(pl[2])}` : "";
      return `${pl[1]} ${gdlkDoc}${tail}`;
    }
    if (path.match(/\/nd255-2026\/?$/) || path.match(/\/tt95-2026\/?$/)) return raw;
    return `${gdlkDoc}: ${raw}`;
  }
  const regime = regimeSeoLabel(page) || "Thông tư 99";
  if (path.match(/\/tt99-2025\/?$/)) return raw;
  if (path.includes("/phu-luc-4/") && /\/muc-\d+/.test(path)) {
    const mucNum = path.match(/muc-(\d+)/)?.[1] || raw.match(/Mục\s+(\d+)/i)?.[1] || "1";
    const topic = toSentenceCasePhrase(raw.replace(/^Mục\s+\d+\s*[-–—]\s*/i, ""));
    return `Mục ${mucNum} Phụ lục IV ${regime}: ${topic}`;
  }
  const lawChuong =
    /\/(luat-ke-toan|luat-kiem-toan-doc-lap|nd-17-2012)\/chuong-\d+\//.test(path);
  const chDot = raw.match(/^(Chương\s+[IVXLC]+)\.\s*(.+?)(?:\s+—\s+|$)/i);
  if (chDot && lawChuong) {
    const doc = raw.split(/\s+—\s+/)[1]?.trim();
    const head = `${chDot[1]}. ${toSentenceCasePhrase(chDot[2].trim())}`;
    return doc ? `${head} — ${doc}` : head;
  }
  const ch = raw.match(/^(Chương\s+[IVXLC]+)\.\s*(.+)$/i) || raw.match(/^(Chương\s+[IVXLC]+)\s*[-–—]\s*(.+)$/i);
  if (ch || path.includes("/chuong-")) {
    const roman = ch ? ch[1] : raw.split(/\s*[.—–—]\s*/)[0];
    const topicSource = ch ? ch[2].split(/\s+—\s+/)[0] : raw.replace(/^Chương\s+[IVXLC]+\s*[-–—.]?\s*/i, "");
    const topic = toSentenceCasePhrase(topicSource);
    if (ch && String(ch[0]).includes(".")) return `${roman}. ${topic}`;
    return `${roman} ${regime}: ${topic}`;
  }
  const pl = raw.match(/^(Phụ lục\s+[IVXLC\d]+)\s*[-–—]\s*(.+)$/i) || raw.match(/^(Phụ lục\s+\d+)\s*[-–—]\s*(.+)$/i);
  if (pl || (path.includes("/phu-luc-") && !/\/phu-luc-4\/muc-\d+/.test(path))) {
    const head = pl ? pl[1] : raw.split(/\s*[-–—]\s*/)[0];
    const tail = pl ? pl[2] : raw.replace(/^Phụ lục\s+[^-–—]+\s*[-–—]?\s*/i, "");
    return `${head} ${regime}: ${toSentenceCasePhrase(tail)}`;
  }
  const muc = raw.match(/^(Mục\s+\d+)\s*[-–—]\s*(.+)$/i);
  if (muc) {
    return `${muc[1]} ${regime}: ${toSentenceCasePhrase(muc[2])}`;
  }
  if (/\/dieu-\d+/.test(path)) {
    return raw.includes(regime) ? raw : `${regime} — ${raw}`;
  }
  return raw;
}

function titleStandard(page) {
  const path = page.path || "";
  const code = normalizeSpace(page.standardCode || "");
  const name = fullName(page);
  if (path.includes("thong-tu-210")) {
    const topic = stripCodePrefix(page.title, "TT 210") || stripCodePrefix(page.title, TT210);
    return `${TT210}: ${topic}`;
  }
  if (!/\d/.test(code)) {
    return stripCodePrefix(page.title, code) || name;
  }
  if (name.toLowerCase().startsWith(code.toLowerCase())) return name;
  const topic = standardTopic(page, code);
  return `${code}: ${topic}`;
}

function titleBctc(page) {
  const slug = page.path.match(/\/bctc\/([^/]+)/)?.[1] || "";
  const { code, name } = formDisplayName(page, slug);
  return code ? `Mẫu ${code}: ${name}` : name;
}

function titleAccount(page) {
  const path = page.path || "";
  if (path.includes("/phu-luc-2/nguyen-tac-")) return fullName(page);
  const acc = path.match(/tai-khoan\/(\d{3})/)?.[1];
  if (acc) {
    const name = fullName(page).replace(/^Tài khoản\s+\d+\s*[-–:]\s*/i, "");
    const regime = regimeSeoLabel(page) || "Thông tư 99";
    return `Tài khoản ${acc} ${regime}: ${name}`;
  }
  return fullName(page);
}

function titleBookOrVoucher(page) {
  const slug = page.path.match(/\/([^/]+)\/$/)?.[1] || "";
  const { code, name } = formDisplayName(page, slug);
  return code ? `Mẫu ${code}: ${name}` : name;
}

export function conciseTitle(page) {
  const fixed = routeTitle(page);
  if (fixed) return fixed;
  const path = page.path || "/";
  switch (page.docType) {
    case "standard":
      return titleStandard(page);
    case "bctc":
      return titleBctc(page);
    case "account":
      return titleAccount(page);
    case "book":
    case "voucher":
      return titleBookOrVoucher(page);
    case "glossary":
      return fullName(page) || (path.includes("kiem-toan") ? "Thuật ngữ kiểm toán" : "Thuật ngữ kế toán");
    case "legal_full":
      return titleLegal(page);
    case "crown_original":
      return fullName(page) || "Thư viện Crown";
    default:
      return fullName(page) || "Thư viện Crown";
  }
}

function describeStandard(page) {
  const path = page.path || "";
  const issuing = verifiedIssuing(page);
  const code = normalizeSpace(page.standardCode || "");
  const topic = standardTopic(page, code);
  const headline = titleStandard(page);
  if (path.includes("thong-tu-210")) {
    return metaDescription(`Toàn văn ${headline}.`);
  }
  if (!/\d/.test(code)) {
    let desc = `Toàn văn ${headline}.`;
    if (issuing) desc += ` Ban hành theo ${issuing}.`;
    return metaDescription(desc);
  }
  if (/^(VSQC|VSRE|VSAE|VSRS)\b/i.test(code)) {
    let desc = `Toàn văn chuẩn mực ${code}: ${topic}.`;
    if (issuing) desc += ` Ban hành theo ${issuing}.`;
    return metaDescription(desc);
  }
  const family = /^VSA\b/i.test(code) || /^VSQC/i.test(code) ? "chuẩn mực kiểm toán" : "chuẩn mực kế toán";
  let desc = `Toàn văn ${family} ${code}: ${topic}.`;
  if (issuing) desc += ` Ban hành theo ${issuing}.`;
  return metaDescription(desc);
}

function describeBctc(page) {
  const headline = titleBctc(page);
  const regime = regimeSeoFull(page);
  return metaDescription(`${headline}. Biểu mẫu và hướng dẫn theo Phụ lục IV ${regime}.`);
}

function describeAccount(page) {
  const path = page.path || "";
  const name = fullName(page);
  const regime = regimeSeoFull(page);
  if (path.includes("/phu-luc-2/nguyen-tac-")) {
    return metaDescription(`${name}. Nội dung thuộc Phụ lục II ${regime}.`);
  }
  if (path.match(/tai-khoan\/(\d{3})/)) {
    const short = titleAccount(page);
    return metaDescription(`${short}. Hạch toán và nguyên tắc theo Phụ lục II ${regime}.`);
  }
  return metaDescription(`${name}. Hạch toán và nguyên tắc theo Phụ lục II ${regime}.`);
}

function describeLegal(page) {
  const path = page.path || "";
  const display = titleLegal(page);
  const lawDoc = crownLawDocMeta(page);
  if (lawDoc) {
    return metaDescription(`${display}. Toàn văn thuộc ${lawDoc}.`);
  }
  const regime = regimeSeoFull(page);
  if (path.match(/\/tt99-2025\/?$/)) {
    return metaDescription(`${display}. Toàn văn theo ${TT99}.`);
  }
  return metaDescription(`${display}. Toàn văn thuộc ${regime}.`);
}

function describeBookOrVoucher(page) {
  const headline = titleBookOrVoucher(page);
  const annex = page.docType === "book" ? "Phụ lục III" : "Phụ lục I";
  const regime = regimeSeoFull(page);
  return metaDescription(`${headline}. Biểu mẫu và hướng dẫn theo ${annex} ${regime}.`);
}

function describeGlossary(page) {
  const path = page.path || "";
  const n = page.terms?.length || 0;
  const kind = path.includes("kiem-toan") ? "kiểm toán" : "kế toán";
  if (n > 0) {
    return metaDescription(
      `${n} định nghĩa thuật ngữ ${kind}, sắp xếp theo bảng chữ cái.`
    );
  }
  return metaDescription(`Thuật ngữ ${kind}, sắp xếp theo bảng chữ cái.`);
}

function describeIfrs(page) {
  const code = normalizeSpace(page.standardCode || "");
  const topic = stripCodePrefix(fullName(page), code) || fullName(page);
  if ((page.path || "") === "/ifrs/") return routeDescription(page);
  return metaDescription(
    `Tóm tắt ${code}: ${topic}. Mục tiêu, phạm vi, đối chiếu VAS và ngày hiệu lực — bản Crown, không thay thế IFRS Foundation.`
  );
}

export function describePage(page) {
  const routed = routeDescription(page);
  if (routed) return metaDescription(routed);
  if ((page.path || "").startsWith("/ifrs/")) return describeIfrs(page);
  switch (page.docType) {
    case "standard":
      return describeStandard(page);
    case "bctc":
      return describeBctc(page);
    case "account":
      return describeAccount(page);
    case "legal_full":
      return describeLegal(page);
    case "book":
    case "voucher":
      return describeBookOrVoucher(page);
    case "glossary":
      return describeGlossary(page);
  }
  return metaDescription(fullName(page) || "Thư viện Crown");
}