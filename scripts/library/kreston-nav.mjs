import { esc, escAttr } from "./escape.mjs";
import { icon } from "./icon.mjs";
import { compareStatus, loadTt200Level1 } from "./archetype-render.mjs";
import { dieuHeadingText } from "./gdlk-html.mjs";

const TT99 = "/ke-toan/che-do-ke-toan/tt99-2025/";
const GDLK_HUB = "/giao-dich-lien-ket/nghi-dinh-thong-tu/";
const ND255 = "/giao-dich-lien-ket/nghi-dinh-thong-tu/nd255-2026/";
const TT95_GDLK = "/giao-dich-lien-ket/nghi-dinh-thong-tu/tt95-2026/";
const LUAT_KT = "/ke-toan/luat-ke-toan/";
const TT200 = "/ke-toan/che-do-ke-toan/tt200-2014/";
const TT202 = "/ke-toan/che-do-ke-toan/tt202-2014/";
const TT133 = "/ke-toan/che-do-ke-toan/tt133-2016/";
const LUAT_KTDL = "/kiem-toan/luat-kiem-toan-doc-lap/";
const ND17 = "/kiem-toan/nd-17-2012/";
const ND90 = "/kiem-toan/nd-90-2025/";
const THUE = "/thue/";
const DN_DT = "/doanh-nghiep-dau-tu/";
const IFRS_HUB = "/ifrs/";

const LEGAL_DOC_PREFIXES = [THUE, DN_DT];

function isGdlkDocPath(path) {
  return path.startsWith(ND255) || path.startsWith(TT95_GDLK);
}

const KRESTON_LOAI = [
  "Loại tài khoản tài sản",
  "Loại tài khoản nợ phải trả",
  "Loại tài khoản vốn chủ sở hữu",
  "Loại tài khoản doanh thu",
  "Loại tài khoản chi phí sản xuất, kinh doanh",
  "Loại tài khoản thu nhập khác",
  "Loại tài khoản chi phí khác",
  "Tài khoản xác định kết quả kinh doanh",
];

const PRINCIPLES = [
  { n: 1, loai: 1, short: "Nguyên tắc kế toán tiền" },
  { n: 2, loai: 1, short: "Nguyên tắc kế toán các khoản nợ phải thu" },
  { n: 3, loai: 1, short: "Nguyên tắc kế toán hàng tồn kho" },
  { n: 4, loai: 1, short: "Nguyên tắc kế toán tài sản cố định, bất động sản đầu tư và chi phí đầu tư xây dựng cơ bản dở dang" },
  { n: 5, loai: 1, short: "Nguyên tắc kế toán các khoản đầu tư vào đơn vị khác" },
  { n: 6, loai: 2, short: "Nguyên tắc kế toán các khoản nợ phải trả" },
  { n: 7, loai: 3, short: "Nguyên tắc kế toán vốn và các quỹ" },
  { n: 8, loai: 4, short: "Nguyên tắc kế toán doanh thu" },
  { n: 9, loai: 5, short: "Nguyên tắc kế toán chi phí" },
];

const VAS_GROUPS = [
  { h: "Chuẩn mực chung", items: [["vas-01", "VAS 01", "Chuẩn mực chung"]] },
  {
    h: "Tài sản và thuê tài sản",
    items: [
      ["vas-02", "VAS 02", "Hàng tồn kho"],
      ["vas-03", "VAS 03", "Tài sản cố định hữu hình"],
      ["vas-04", "VAS 04", "Tài sản cố định vô hình"],
      ["vas-05", "VAS 05", "Bất động sản đầu tư"],
      ["vas-06", "VAS 06", "Thuê tài sản"],
    ],
  },
  {
    h: "Đầu tư và hợp nhất",
    items: [
      ["vas-07", "VAS 07", "Kế toán khoản đầu tư vào công ty liên kết"],
      ["vas-08", "VAS 08", "Thông tin tài chính về những khoản vốn góp liên doanh"],
      ["vas-11", "VAS 11", "Hợp nhất kinh doanh"],
      ["vas-25", "VAS 25", "Báo cáo tài chính hợp nhất và kế toán khoản đầu tư vào công ty con"],
    ],
  },
  {
    h: "Doanh thu, chi phí, thuế",
    items: [
      ["vas-14", "VAS 14", "Doanh thu và thu nhập khác"],
      ["vas-15", "VAS 15", "Hợp đồng xây dựng"],
      ["vas-16", "VAS 16", "Chi phí đi vay"],
      ["vas-17", "VAS 17", "Thuế thu nhập doanh nghiệp"],
    ],
  },
  {
    h: "Tỷ giá, dự phòng và nợ tiềm tàng",
    items: [
      ["vas-10", "VAS 10", "Ảnh hưởng của việc thay đổi tỷ giá hối đoái"],
      ["vas-18", "VAS 18", "Các khoản dự phòng, tài sản và nợ tiềm tàng"],
    ],
  },
  {
    h: "Trình bày báo cáo tài chính",
    items: [
      ["vas-21", "VAS 21", "Trình bày Báo cáo tài chính"],
      ["vas-23", "VAS 23", "Các sự kiện phát sinh sau ngày kết thúc kỳ kế toán năm"],
      ["vas-24", "VAS 24", "Báo cáo lưu chuyển tiền tệ"],
      ["vas-26", "VAS 26", "Thông tin về các bên liên quan"],
      ["vas-27", "VAS 27", "Báo cáo tài chính giữa niên độ"],
      ["vas-28", "VAS 28", "Báo cáo bộ phận"],
      ["vas-29", "VAS 29", "Thay đổi chính sách kế toán, ước tính kế toán và các sai sót"],
      ["vas-30", "VAS 30", "Lãi trên cổ phiếu"],
    ],
  },
  {
    h: "Ngành đặc thù",
    items: [
      ["vas-19", "VAS 19", "Hợp đồng bảo hiểm"],
      ["vas-22", "VAS 22", "Trình bày bổ sung báo cáo tài chính của các ngân hàng và tổ chức tài chính tương tự"],
    ],
  },
  {
    h: "Hướng dẫn liên quan",
    items: [
      [
        "thong-tu-210-2009-tt-btc",
        "TT 210",
        "Hướng dẫn áp dụng chuẩn mực kế toán quốc tế về trình bày báo cáo tài chính và thuyết minh thông tin đối với công cụ tài chính",
      ],
    ],
  },
  {
    h: "Tra cứu",
    items: [["thuat-ngu-ke", "Thuật ngữ", "chuẩn mực kế toán", "/ke-toan/thuat-ngu/"]],
  },
];

const VSA_GROUPS = [
  { h: "VSQC 1", items: [["vsqc-1", "VSQC 1", "Kiểm soát chất lượng doanh nghiệp kiểm toán"]] },
  {
    h: "VSA 200–299",
    items: [
      ["vsa-200", "VSA 200", "Mục tiêu tổng thể của KTV và DNKT"],
      ["vsa-210", "VSA 210", "Hợp đồng kiểm toán"],
      ["vsa-220", "VSA 220", "Kiểm soát chất lượng kiểm toán BCTC"],
      ["vsa-230", "VSA 230", "Tài liệu, hồ sơ kiểm toán"],
      ["vsa-240", "VSA 240", "Trách nhiệm KTV về gian lận"],
      ["vsa-250", "VSA 250", "Tính tuân thủ pháp luật"],
      ["vsa-260", "VSA 260", "Trao đổi với Ban quản trị"],
      ["vsa-265", "VSA 265", "Khiếm khuyết kiểm soát nội bộ"],
    ],
  },
  {
    h: "VSA 300–499",
    items: [
      ["vsa-300", "VSA 300", "Lập kế hoạch kiểm toán BCTC"],
      ["vsa-315", "VSA 315", "Rủi ro sai sót trọng yếu"],
      ["vsa-320", "VSA 320", "Mức trọng yếu"],
      ["vsa-330", "VSA 330", "Biện pháp xử lý rủi ro"],
      ["vsa-402", "VSA 402", "Dịch vụ bên ngoài"],
      ["vsa-450", "VSA 450", "Đánh giá các sai sót"],
      ["vsa-500", "VSA 500", "Bằng chứng kiểm toán"],
      ["vsa-501", "VSA 501", "Bằng chứng — mục đặc biệt"],
      ["vsa-505", "VSA 505", "Thông tin xác nhận"],
      ["vsa-510", "VSA 510", "Kiểm toán năm đầu tiên"],
      ["vsa-520", "VSA 520", "Thủ tục phân tích"],
      ["vsa-530", "VSA 530", "Lấy mẫu kiểm toán"],
      ["vsa-540", "VSA 540", "Ước tính kế toán"],
      ["vsa-550", "VSA 550", "Các bên liên quan"],
      ["vsa-560", "VSA 560", "Sự kiện phát sinh sau ngày kết thúc kỳ"],
      ["vsa-570", "VSA 570", "Hoạt động liên tục"],
      ["vsa-580", "VSA 580", "Giải trình bằng văn bản"],
    ],
  },
  {
    h: "VSA 600–699",
    items: [
      ["vsa-600", "VSA 600", "BCTC tập đoàn"],
      ["vsa-610", "VSA 610", "Kiểm toán viên nội bộ"],
      ["vsa-620", "VSA 620", "Chuyên gia"],
    ],
  },
  {
    h: "VSA 700–799",
    items: [
      ["vsa-700", "VSA 700", "Ý kiến kiểm toán BCTC"],
      ["vsa-705", "VSA 705", "Ý kiến không chấp nhận toàn phần"],
      ["vsa-706", "VSA 706", "Vấn đề cần nhấn mạnh"],
      ["vsa-710", "VSA 710", "Thông tin so sánh"],
      ["vsa-720", "VSA 720", "Thông tin khác"],
    ],
  },
  {
    h: "VSA 800–899",
    items: [
      ["vsa-800", "VSA 800", "Khuôn khổ đặc biệt"],
      ["vsa-805", "VSA 805", "BCTC riêng lẻ"],
      ["vsa-810", "VSA 810", "BCTC tóm tắt"],
    ],
  },
  { h: "VSA 1000", items: [["vsa-1000", "VSA 1000", "Kiểm toán báo cáo quyết toán dự án"]] },
  {
    h: "Dịch vụ đảm bảo (chuẩn mực khác)",
    items: [
      ["vsae-3000", "VSAE 3000", "Hợp đồng đảm bảo ngoài KT/SX", "/kiem-toan/chuan-muc-khac/vsae-3000/"],
      ["vsae-3400", "VSAE 3400", "Kiểm tra BCTC tương lai", "/kiem-toan/chuan-muc-khac/vsae-3400/"],
      ["vsre-2400", "VSRE 2400", "Soát xét BCTC", "/kiem-toan/chuan-muc-khac/vsre-2400/"],
      ["vsrs-4400", "VSRS 4400", "Thủ tục thỏa thuận", "/kiem-toan/chuan-muc-khac/vsrs-4400/"],
    ],
  },
  {
    h: "Đạo đức nghề nghiệp",
    items: [
      [
        "dao-duc",
        "Đạo đức",
        "Chuẩn mực đạo đức nghề nghiệp",
        "/kiem-toan/chuan-muc-khac/chuan-muc-dao-duc-nghe-nghiep-ke-toan-kiem-toan/",
      ],
    ],
  },
  {
    h: "Tra cứu",
    items: [["thuat-ngu-kt", "Thuật ngữ", "chuẩn mực kiểm toán", "/kiem-toan/thuat-ngu/"]],
  },
];

function normSearch(s) {
  return (s || "")
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/đ/g, "d");
}

/** @param {string} path */
function legalDocRoot(path) {
  for (const hub of LEGAL_DOC_PREFIXES) {
    if (!path.startsWith(hub)) continue;
    const parts = path.split("/").filter(Boolean);
    if (parts.length < 3) continue;
    return `/${parts[0]}/${parts[1]}/${parts[2]}/`;
  }
  return null;
}

export function treeKind(path) {
  if (legalDocRoot(path) && path !== THUE && !path.match(/^\/thue\/[^/]+\/$/)) {
    const parts = path.split("/").filter(Boolean);
    if (parts.length >= 3) return "legal-doc";
  }
  if (path.includes("/tai-khoan/") || path === `${TT99}phu-luc-2/` || path.startsWith(`${TT99}phu-luc-2/`)) {
    return "tk";
  }
  const libHubs = [
    "/ke-toan/chuan-muc-ke-toan/",
    "/kiem-toan/chuan-muc-kiem-toan/",
    "/kiem-toan/chuan-muc-khac/",
  ];
  if (libHubs.includes(path)) return "lib";
  if (path.startsWith("/ke-toan/chuan-muc-ke-toan/") || path.startsWith("/kiem-toan/chuan-muc")) {
    return "standard";
  }
  if (path.startsWith(TT99)) return "doc";
  if (isGdlkDocPath(path)) return "gdlk-doc";
  if (path.startsWith(IFRS_HUB)) return "ifrs";
  return "lib";
}

/** @param {string} path */
export function shellNoRail(path) {
  if (path === "/") return true;
  const hubs = [
    "/ke-toan/",
    "/kiem-toan/",
    "/giao-dich-lien-ket/",
    GDLK_HUB,
    ND255,
    TT95_GDLK,
    "/ke-toan/che-do-ke-toan/",
    TT99,
    `${TT99}bctc/`,
    "/ke-toan/chuan-muc-ke-toan/",
    "/kiem-toan/chuan-muc-kiem-toan/",
    "/kiem-toan/chuan-muc-khac/",
  ];
  if (hubs.includes(path)) return true;
  if (path.startsWith(`${TT99}bctc/`)) return true;
  if (path === "/ke-toan/thuat-ngu/" || path === "/kiem-toan/thuat-ngu/") return true;
  const lawHubs = [
    THUE,
    `${THUE}quan-ly-thue/`,
    `${THUE}hoa-don-dien-tu/`,
    `${THUE}thue-gtgt/`,
    `${THUE}thue-tncn/`,
    `${THUE}thue-tndn/`,
    `${THUE}thue-xnk/`,
    `${THUE}thue-ttdb/`,
    `${THUE}thue-tai-nguyen/`,
    DN_DT,
    `${DN_DT}doanh-nghiep/`,
    `${DN_DT}dau-tu/`,
  ];
  if (lawHubs.includes(path)) return true;
  if (path === IFRS_HUB) return true;
  return false;
}

function tw(hasChildren, isOpen = false) {
  if (!hasChildren) {
    return `<button type="button" class="tw leaf" aria-label="Mở hoặc đóng nhánh" aria-expanded="false" tabindex="-1" aria-hidden="true">▶</button>`;
  }
  return `<button type="button" class="tw" aria-label="Mở hoặc đóng nhánh" aria-expanded="${isOpen ? "true" : "false"}">▶</button>`;
}

function navGo() {
  return `<span class="nav-go" aria-hidden="true">${icon("i-arrow")}</span>`;
}

/** @param {string} href @param {string} inner @param {{ cur?: boolean, title?: string }} [opts] */
function treeA(href, inner, opts = {}) {
  const { cur, title } = opts;
  const cls = cur ? "cur tree-nav" : "tree-nav";
  const t = title ? ` title="${escAttr(title)}"` : "";
  return `<a href="${escAttr(href)}" class="${cls}"${t}><span class="lbl">${inner}</span>${navGo()}</a>`;
}

export function buildLibraryTree(currentPath) {
  const keOpen = currentPath === "/" || currentPath.startsWith("/ke-toan");
  const cdOpen = currentPath.startsWith("/ke-toan/che-do-ke-toan");
  const ttCur = currentPath.startsWith(TT99);
  const ktOpen = currentPath.startsWith("/kiem-toan");
  const gdlkOpen = currentPath.startsWith("/giao-dich-lien-ket");
  const thueOpen = currentPath.startsWith(THUE);
  const dnDtOpen = currentPath.startsWith(DN_DT);
  const ifrsOpen = currentPath.startsWith(IFRS_HUB);
  const ltOpen = currentPath.startsWith(LUAT_KT);
  const ktdlOpen = [LUAT_KTDL, ND17, ND90].some((p) => currentPath.startsWith(p));
  return `<input class="flt" type="search" placeholder="Lọc thư viện… (vd: 99, kiểm toán)" aria-label="Lọc cây thư viện" autocomplete="off" id="treeFilter">
    <div class="tree-actions"><button type="button" data-a="open">Mở tất cả</button><button type="button" data-a="close">Thu gọn</button></div>
    <div class="nodes"><ul>
  <li class="l0${keOpen ? " open acc" : " acc"}" data-branch-id="ke-toan">
    <div class="row">${tw(true, keOpen)}${treeA("/ke-toan/", "Kế toán", { cur: currentPath === "/ke-toan/", title: "Kế toán" })}</div>
    <ul>
  <li class="l1${ltOpen ? " open" : ""}" data-branch-id="ke-toan-luat"><div class="row">${tw(true, ltOpen)}<span class="lbl" title="Luật kế toán">Luật kế toán</span></div>
    <ul><li class="l2"><div class="row">${tw(false)}${treeA(LUAT_KT, "Luật Kế toán 88/2015/QH13", { cur: currentPath.startsWith(LUAT_KT), title: "Luật Kế toán 88/2015/QH13 (hợp nhất)" })}</div></li></ul>
  </li>
  <li class="l1${cdOpen ? " open" : ""}" data-branch-id="ke-toan-che-do"><div class="row">${tw(true, cdOpen)}${treeA("/ke-toan/che-do-ke-toan/", "Chế độ kế toán", { cur: currentPath === "/ke-toan/che-do-ke-toan/", title: "Chế độ kế toán" })}</div>
    <ul>
  <li class="l2${cdOpen ? " open" : ""}" data-branch-id="ke-toan-che-do-dn"><div class="row">${tw(true, cdOpen)}<span class="lbl" title="Chế độ kế toán doanh nghiệp">Chế độ kế toán doanh nghiệp</span></div>
    <ul>
  <li class="l3"><div class="row">${tw(false)}${treeA(TT99, "Thông tư 99/2025/TT-BTC", { cur: ttCur, title: "Thông tư 99/2025/TT-BTC" })}</div></li>
  <li class="l3"><div class="row">${tw(false)}${treeA(TT200, "Thông tư 200/2014/TT-BTC", { cur: currentPath.startsWith(TT200), title: "Thông tư 200/2014/TT-BTC (hết hiệu lực)" })}</div></li>
  <li class="l3"><div class="row">${tw(false)}${treeA(TT202, "Thông tư 202/2014/TT-BTC", { cur: currentPath.startsWith(TT202), title: "Thông tư 202/2014/TT-BTC" })}</div></li>
    </ul></li>
  <li class="l2${currentPath.startsWith(TT133) ? " open" : ""}" data-branch-id="ke-toan-che-do-dnnvv"><div class="row">${tw(true, currentPath.startsWith(TT133))}<span class="lbl" title="Chế độ kế toán doanh nghiệp nhỏ và vừa">Chế độ kế toán doanh nghiệp nhỏ và vừa</span></div>
    <ul><li class="l3"><div class="row">${tw(false)}${treeA(TT133, "Thông tư 133/2016/TT-BTC", { cur: currentPath.startsWith(TT133), title: "Thông tư 133/2016/TT-BTC" })}</div></li></ul></li>
    </ul></li>
  <li class="l1"><div class="row">${tw(false)}${treeA("/ke-toan/chuan-muc-ke-toan/", "Chuẩn mực kế toán (VAS)", { cur: currentPath === "/ke-toan/chuan-muc-ke-toan/", title: "Chuẩn mực kế toán (VAS)" })}</div></li>
  <li class="l1"><div class="row">${tw(false)}${treeA("/ke-toan/thuat-ngu/", "Thuật ngữ chuẩn mực kế toán", { cur: currentPath === "/ke-toan/thuat-ngu/", title: "Thuật ngữ chuẩn mực kế toán" })}</div></li>
    </ul></li>
  <li class="l0 acc${ktOpen ? " open" : ""}" data-branch-id="kiem-toan"><div class="row">${tw(true, ktOpen)}${treeA("/kiem-toan/", "Kiểm toán", { cur: currentPath === "/kiem-toan/", title: "Kiểm toán" })}</div>
    <ul>
  <li class="l1${ktdlOpen ? " open" : ""}" data-branch-id="kiem-toan-luat"><div class="row">${tw(true, ktdlOpen)}<span class="lbl" title="Luật Kiểm toán độc lập và văn bản hướng dẫn">Luật Kiểm toán độc lập</span></div>
    <ul>
  <li class="l2"><div class="row">${tw(false)}${treeA(LUAT_KTDL, "Luật Kiểm toán độc lập 67/2011/QH12", { cur: currentPath.startsWith(LUAT_KTDL), title: "Luật Kiểm toán độc lập 67/2011/QH12 (hợp nhất)" })}</div></li>
  <li class="l2"><div class="row">${tw(false)}${treeA(ND17, "Nghị định 17/2012/NĐ-CP", { cur: currentPath.startsWith(ND17), title: "Nghị định 17/2012/NĐ-CP" })}</div></li>
  <li class="l2"><div class="row">${tw(false)}${treeA(ND90, "Nghị định 90/2025/NĐ-CP", { cur: currentPath.startsWith(ND90), title: "Nghị định 90/2025/NĐ-CP" })}</div></li>
    </ul></li>
  <li class="l1"><div class="row">${tw(false)}${treeA("/kiem-toan/chuan-muc-kiem-toan/", "Chuẩn mực kiểm toán (VSA)", { cur: currentPath === "/kiem-toan/chuan-muc-kiem-toan/", title: "Chuẩn mực kiểm toán (VSA)" })}</div></li>
  <li class="l1"><div class="row">${tw(false)}${treeA("/kiem-toan/chuan-muc-khac/", "Chuẩn mực khác", { cur: currentPath === "/kiem-toan/chuan-muc-khac/", title: "Chuẩn mực khác" })}</div></li>
  <li class="l1"><div class="row">${tw(false)}${treeA("/kiem-toan/thuat-ngu/", "Thuật ngữ chuẩn mực kiểm toán", { cur: currentPath === "/kiem-toan/thuat-ngu/", title: "Thuật ngữ chuẩn mực kiểm toán" })}</div></li>
    </ul></li>
  <li class="l0 acc${dnDtOpen ? " open" : ""}" data-branch-id="dn-dt"><div class="row">${tw(true, dnDtOpen)}${treeA(DN_DT, "Doanh nghiệp & Đầu tư", { cur: currentPath === DN_DT, title: "Doanh nghiệp & Đầu tư" })}</div>
    <ul>
  <li class="l1"><div class="row">${tw(false)}${treeA(`${DN_DT}doanh-nghiep/`, "Luật Doanh nghiệp", { cur: currentPath.startsWith(`${DN_DT}doanh-nghiep/`), title: "Luật Doanh nghiệp" })}</div></li>
  <li class="l1"><div class="row">${tw(false)}${treeA(`${DN_DT}dau-tu/`, "Luật Đầu tư", { cur: currentPath.startsWith(`${DN_DT}dau-tu/`), title: "Luật Đầu tư" })}</div></li>
    </ul></li>
  <li class="l0 acc${thueOpen ? " open" : ""}" data-branch-id="thue"><div class="row">${tw(true, thueOpen)}${treeA(THUE, "Thuế", { cur: currentPath === THUE, title: "Thuế" })}</div>
    <ul>
  <li class="l1"><div class="row">${tw(false)}${treeA(`${THUE}quan-ly-thue/`, "Quản lý thuế", { cur: currentPath.startsWith(`${THUE}quan-ly-thue/`), title: "Quản lý thuế" })}</div></li>
  <li class="l1"><div class="row">${tw(false)}${treeA(`${THUE}hoa-don-dien-tu/`, "Hóa đơn điện tử", { cur: currentPath.startsWith(`${THUE}hoa-don-dien-tu/`), title: "Hóa đơn điện tử" })}</div></li>
  <li class="l1"><div class="row">${tw(false)}${treeA(`${THUE}thue-gtgt/`, "Thuế GTGT", { cur: currentPath.startsWith(`${THUE}thue-gtgt/`), title: "Thuế GTGT" })}</div></li>
  <li class="l1"><div class="row">${tw(false)}${treeA(`${THUE}thue-tncn/`, "Thuế TNCN", { cur: currentPath.startsWith(`${THUE}thue-tncn/`), title: "Thuế TNCN" })}</div></li>
  <li class="l1"><div class="row">${tw(false)}${treeA(`${THUE}thue-tndn/`, "Thuế TNDN", { cur: currentPath.startsWith(`${THUE}thue-tndn/`), title: "Thuế TNDN" })}</div></li>
  <li class="l1"><div class="row">${tw(false)}${treeA(`${THUE}thue-xnk/`, "Thuế XNK", { cur: currentPath.startsWith(`${THUE}thue-xnk/`), title: "Thuế XNK" })}</div></li>
  <li class="l1"><div class="row">${tw(false)}${treeA(`${THUE}thue-ttdb/`, "Thuế TTĐB", { cur: currentPath.startsWith(`${THUE}thue-ttdb/`), title: "Thuế tiêu thụ đặc biệt" })}</div></li>
  <li class="l1"><div class="row">${tw(false)}${treeA(`${THUE}thue-tai-nguyen/`, "Thuế tài nguyên", { cur: currentPath.startsWith(`${THUE}thue-tai-nguyen/`), title: "Thuế tài nguyên" })}</div></li>
    </ul></li>
  <li class="l0 acc${ifrsOpen ? " open" : ""}" data-branch-id="ifrs"><div class="row">${tw(false)}${treeA(IFRS_HUB, "IFRS & IAS", { cur: currentPath === IFRS_HUB || (ifrsOpen && currentPath !== IFRS_HUB), title: "IFRS & IAS (tóm tắt Crown)" })}</div></li>
  <li class="l0 acc${gdlkOpen ? " open" : ""}" data-branch-id="giao-dich-lien-ket"><div class="row">${tw(true, gdlkOpen)}${treeA("/giao-dich-lien-ket/", "Giao dịch liên kết", { cur: currentPath === "/giao-dich-lien-ket/", title: "Giao dịch liên kết" })}</div>
    <ul>
  <li class="l1${currentPath.startsWith(GDLK_HUB) ? " open" : ""}" data-branch-id="gdlk-nd-tt"><div class="row">${tw(true, currentPath.startsWith(GDLK_HUB))}${treeA(GDLK_HUB, "Nghị định & Thông tư", { cur: currentPath === GDLK_HUB, title: "Nghị định và Thông tư giao dịch liên kết" })}</div>
    <ul>
  <li class="l2"><div class="row">${tw(false)}${treeA(ND255, "Nghị định 255/2026/NĐ-CP", { cur: currentPath.startsWith(ND255), title: "Nghị định 255/2026/NĐ-CP" })}</div></li>
  <li class="l2"><div class="row">${tw(false)}${treeA(TT95_GDLK, "Thông tư 95/2026/TT-BTC", { cur: currentPath.startsWith(TT95_GDLK), title: "Thông tư 95/2026/TT-BTC" })}</div></li>
    </ul></li>
    </ul></li>
</ul><p class="tree-filter-empty" hidden>Không có mục nào khớp.</p></div>`;
}

function dieuLinks(chapterPath, html) {
  const links = [];
  const re = /<h[23][^>]*id="([^"]+)"[^>]*>([\s\S]*?)<\/h[23]>/gi;
  let m;
  while ((m = re.exec(html || ""))) {
    const id = m[1];
    const text = dieuHeadingText(m[2]);
    if (text.includes("<") || /^&lt;a/i.test(text)) continue;
    if (!id.startsWith("dieu-")) continue;
    links.push({ id, text, href: `${chapterPath}#${id}` });
  }
  return links;
}

/**
 * @param {string} currentPath
 * @param {Map<string, object>} pagesByPath
 */
function sortLegalChildPaths(a, b) {
  const rank = (p) => {
    const mCh = p.match(/chuong-([a-z0-9]+)\//i);
    if (mCh) {
      const slug = mCh[1];
      const roman = { i: 1, ii: 2, iii: 3, iv: 4, v: 5, vi: 6, vii: 7, viii: 8, ix: 9, x: 10 };
      const n = roman[slug.toLowerCase()] ?? Number(slug) ?? 99;
      return [0, n, p];
    }
    const mPl = p.match(/phu-luc-(\d+)\//);
    if (mPl) return [1, Number(mPl[1]), p];
    return [2, 0, p];
  };
  const ra = rank(a);
  const rb = rank(b);
  return ra[0] - rb[0] || ra[1] - rb[1] || ra[2].localeCompare(rb[2], "vi");
}

/**
 * @param {string} currentPath
 * @param {Map<string, object>} pagesByPath
 */
export function buildLegalDocTree(currentPath, pagesByPath) {
  const docRoot = legalDocRoot(currentPath);
  if (!docRoot) return buildLibraryTree(currentPath);
  const parts = docRoot.split("/").filter(Boolean);
  const hubPath = `/${parts[0]}/${parts[1]}/`;
  const hubPage = pagesByPath.get(hubPath);
  const rootPage = pagesByPath.get(docRoot);
  const docName = rootPage?.title || docRoot;
  const backLabel = hubPage?.title || parts[1];

  const childPaths = [...pagesByPath.keys()]
    .filter((p) => p.startsWith(docRoot) && p !== docRoot)
    .sort(sortLegalChildPaths);

  let chUl = "";
  for (const chPath of childPaths) {
    const page = pagesByPath.get(chPath);
    if (!page) continue;
    const label = page.title || chPath;
    const onBranch = currentPath === chPath || currentPath.startsWith(chPath);
    const open = onBranch && /chuong-\d|chuong-[ivx]+/i.test(chPath);
    const dieu = /chuong-/i.test(chPath) ? dieuLinks(chPath, page.contentHtml) : [];
    let inner = "";
    for (const d of dieu) {
      inner += `<li class="l1" data-branch-id="${escAttr(d.id)}"><div class="row">${tw(false)}${treeA(d.href, esc(d.text), { title: d.text })}</div></li>`;
    }
    chUl += `<li class="l0${open ? " open acc" : " acc"}" data-branch-id="${escAttr(chPath)}"><div class="row">${tw(dieu.length > 0, open)}${treeA(chPath, esc(label), { cur: currentPath === chPath, title: label })}</div>${inner ? `<ul>${inner}</ul>` : ""}</li>`;
  }

  return `<a class="back tree-nav" href="${escAttr(hubPath)}">${icon("i-list")}${esc(backLabel)}${navGo()}</a>
    <div class="docname">${esc(docName)}</div>
    <div class="docmeta">Văn bản quy phạm · Crown Thư viện</div>
    <input class="flt" type="search" placeholder="Tìm Điều…" aria-label="Tìm Điều trong văn bản" autocomplete="off" id="treeFilter">
    <ul class="res" hidden></ul>
    <div class="nodes"><ul>${chUl}</ul><p class="tree-filter-empty" hidden>Không có mục nào khớp.</p></div>`;
}

export function buildIfrsDocTree(currentPath, pagesByPath) {
  const hub = IFRS_HUB;
  const standards = [...pagesByPath.keys()]
    .filter((p) => p.startsWith(hub) && p !== hub && !p.slice(hub.length).includes("/"))
    .sort();
  let ul = "";
  for (const p of standards) {
    const page = pagesByPath.get(p);
    if (!page) continue;
    ul += `<li class="l0 acc"><div class="row">${tw(false)}${treeA(p, esc(page.title), { cur: currentPath === p, title: page.title })}</div></li>`;
  }
  return `<a class="back tree-nav" href="/">${icon("i-home")}Thư viện${navGo()}</a>
    <div class="docname">IFRS / IAS</div>
    <div class="docmeta">Tóm tắt Crown · không phải bản chính thức IFRS Foundation</div>
    <input class="flt" type="search" placeholder="Lọc chuẩn mực…" aria-label="Lọc IFRS" autocomplete="off" id="treeFilter">
    <div class="nodes"><ul>${ul}</ul><p class="tree-filter-empty" hidden>Không có mục nào khớp.</p></div>`;
}

export function buildGdlkDocTree(currentPath, pagesByPath) {
  const onNd = currentPath.startsWith(ND255);
  const docRoot = onNd ? ND255 : TT95_GDLK;
  const docName = onNd ? "Nghị định 255/2026/NĐ-CP" : "Thông tư 95/2026/TT-BTC";
  const docMeta = onNd ? "Chính phủ · Giao dịch liên kết" : "Bộ Tài chính · Hướng dẫn giao dịch liên kết";

  const order = onNd
    ? [
        `${ND255}chuong-1/`,
        `${ND255}chuong-2/`,
        `${ND255}chuong-3/`,
        `${ND255}chuong-4/`,
        `${ND255}phu-luc-1/`,
        `${ND255}phu-luc-2/`,
        `${ND255}phu-luc-3/`,
        `${ND255}phu-luc-4/`,
        `${ND255}phu-luc-5/`,
        `${ND255}to-khai/phu-luc-1/`,
        `${ND255}to-khai/01-tb-bcln/`,
      ]
    : [
        `${TT95_GDLK}chuong-1/`,
        `${TT95_GDLK}chuong-2/`,
        `${TT95_GDLK}chuong-3/`,
        `${TT95_GDLK}chuong-4/`,
        `${TT95_GDLK}chuong-5/`,
        `${TT95_GDLK}phu-luc-1/`,
      ];

  let chUl = "";
  for (const chPath of order) {
    const page = pagesByPath.get(chPath);
    if (!page) continue;
    const label = page.title || chPath;
    const onBranch = currentPath === chPath || currentPath.startsWith(chPath);
    const open = onBranch && chPath.includes("chuong-");
    const dieu = chPath.includes("chuong-") ? dieuLinks(chPath, page.contentHtml) : [];
    let inner = "";
    for (const d of dieu) {
      inner += `<li class="l1" data-branch-id="${escAttr(d.id)}"><div class="row">${tw(false)}${treeA(d.href, esc(d.text), { title: d.text })}</div></li>`;
    }
    chUl += `<li class="l0${open ? " open acc" : " acc"}" data-branch-id="${escAttr(chPath)}"><div class="row">${tw(dieu.length > 0, open)}${treeA(chPath, esc(label), { cur: currentPath === chPath, title: label })}</div>${inner ? `<ul>${inner}</ul>` : ""}</li>`;
  }

  return `<a class="back tree-nav" href="${escAttr(GDLK_HUB)}">${icon("i-list")}Nghị định &amp; Thông tư${navGo()}</a>
    <div class="docname">${esc(docName)}</div>
    <div class="docmeta">${esc(docMeta)}</div>
    <input class="flt" type="search" placeholder="Tìm Điều…" aria-label="Tìm Điều trong văn bản" autocomplete="off" id="treeFilter">
    <ul class="res" hidden></ul>
    <div class="nodes"><ul>${chUl}</ul><p class="tree-filter-empty" hidden>Không có mục nào khớp.</p></div>`;
}

/**
 * @param {string} currentPath
 * @param {Map<string, object>} pagesByPath
 */
export function buildTt99DocTree(currentPath, pagesByPath) {
  const chapters = [
    { key: "c1", path: `${TT99}chuong-1/`, label: "Chương I - Quy định chung" },
    { key: "c2", path: `${TT99}chuong-2/`, label: "Chương II - Chứng từ kế toán" },
    { key: "c3", path: `${TT99}chuong-3/`, label: "Chương III - Tài khoản kế toán" },
    { key: "c4", path: `${TT99}chuong-4/`, label: "Chương IV - Sổ kế toán" },
    { key: "c5", path: `${TT99}chuong-5/`, label: "Chương V - Báo cáo tài chính" },
    { key: "c6", path: `${TT99}chuong-6/`, label: "Chương VI - Tổ chức thực hiện" },
  ];

  let chUl = "";
  for (const ch of chapters) {
    const onBranch = currentPath === ch.path || currentPath.startsWith(ch.path);
    const open = onBranch;
    const page = pagesByPath.get(ch.path);
    const dieu = dieuLinks(ch.path, page?.contentHtml);
    let inner = "";
    for (const d of dieu) {
      inner += `<li class="l1" data-branch-id="${escAttr(d.id)}"><div class="row">${tw(false)}${treeA(d.href, esc(d.text), { title: d.text })}</div></li>`;
    }
    chUl += `<li class="l0${open ? " open acc" : " acc"}" data-branch-id="${ch.key}"><div class="row">${tw(true, open)}${treeA(ch.path, esc(ch.label), { cur: currentPath === ch.path, title: ch.label })}</div>${inner ? `<ul>${inner}</ul>` : ""}</li>`;
  }

  const plOpen = currentPath.includes("phu-luc") || currentPath.includes("/bctc/") || currentPath.includes("so-sanh");
  const phuLuc = `
  <li class="l0${plOpen ? " open acc" : " acc"}" data-branch-id="phu-luc"><div class="row">${tw(true, plOpen)}<span class="lbl">Phụ lục</span></div><ul>
  <li class="l1"><div class="row">${tw(false)}${treeA(`${TT99}phu-luc-1/`, "Phụ lục I", { cur: currentPath.startsWith(`${TT99}phu-luc-1`) })}</div></li>
  <li class="l1"><div class="row">${tw(false)}${treeA(`${TT99}phu-luc-2/`, "Phụ lục II", { cur: currentPath.startsWith(`${TT99}phu-luc-2`) })}</div></li>
  <li class="l1"><div class="row">${tw(false)}${treeA(`${TT99}phu-luc-3/`, "Phụ lục III", { cur: currentPath.startsWith(`${TT99}phu-luc-3/`) })}</div></li>
  <li class="l1"><div class="row">${tw(false)}${treeA(`${TT99}phu-luc-4/`, "Phụ lục IV", { cur: currentPath.startsWith(`${TT99}phu-luc-4/`) })}</div></li>
  </ul></li>`;

  const bctcOpen = currentPath.includes("/bctc/");
  const bctc = `
  <li class="l0${bctcOpen ? " open acc" : " acc"}" data-branch-id="bctc"><div class="row">${tw(true, bctcOpen)}<span class="lbl">BCTC năm · DN hoạt động liên tục</span></div><ul>
  <li class="l1"><div class="row">${tw(false)}${treeA(`${TT99}bctc/b01-dn/`, "B01-DN", { cur: currentPath === `${TT99}bctc/b01-dn/` })}</div></li>
  <li class="l1"><div class="row">${tw(false)}${treeA(`${TT99}bctc/b02-dn/`, "B02-DN", { cur: currentPath === `${TT99}bctc/b02-dn/` })}</div></li>
  <li class="l1"><div class="row">${tw(false)}${treeA(`${TT99}bctc/b03-dn/`, "B03-DN", { cur: currentPath === `${TT99}bctc/b03-dn/` })}</div></li>
  <li class="l1"><div class="row">${tw(false)}${treeA(`${TT99}bctc/b03-dn-gian-tiep/`, "B03-DN gián tiếp", { cur: currentPath === `${TT99}bctc/b03-dn-gian-tiep/` })}</div></li>
  <li class="l1"><div class="row">${tw(false)}${treeA(`${TT99}bctc/b09-dn/`, "B09-DN", { cur: currentPath === `${TT99}bctc/b09-dn/` })}</div></li>
  </ul></li>`;

  const toolsOpen = currentPath.includes("so-sanh-tt200");
  const tools = `<li class="l0${toolsOpen ? " open acc" : " acc"}" data-branch-id="cong-cu"><div class="row">${tw(true, toolsOpen)}<span class="lbl">Công cụ</span></div><ul>
  <li class="l1"><div class="row">${tw(false)}${treeA(`${TT99}so-sanh-tt200/`, "So sánh TT200", { cur: currentPath === `${TT99}so-sanh-tt200/` })}</div></li>
  <li class="l1"><div class="row">${tw(false)}${treeA(`${TT99}so-sanh-tt200/chuyen-doi-ma-so/`, "Bảng chuyển đổi mã số", { cur: currentPath === `${TT99}so-sanh-tt200/chuyen-doi-ma-so/` })}</div></li>
  </ul></li>`;

  return `<a class="back tree-nav" href="/">${icon("i-home")}Thư viện${navGo()}</a>
    <div class="docname">Thông tư 99/2025/TT-BTC</div>
    <div class="docmeta">Chế độ kế toán doanh nghiệp · Hiệu lực 01/01/2026</div>
    <input class="flt" type="search" placeholder="Tìm Điều… (vd: ky lap)" aria-label="Tìm Điều trong văn bản" autocomplete="off" id="treeFilter">
    <ul class="res" hidden></ul>
    <div class="nodes"><ul>${chUl}${phuLuc}${bctc}${tools}</ul><p class="tree-filter-empty" hidden>Không có mục nào khớp.</p></div>`;
}

export function buildAccountTree(currentPath, level1) {
  const tt200 = loadTt200Level1();
  const byCode = new Map(tt200.map((a) => [a.code, a]));
  const loaiOpts = `<option value="">Tất cả các Loại</option>${KRESTON_LOAI.map(
    (l, i) => `<option value="${i}">${esc(l)}</option>`
  ).join("")}`;

  const byLoai = new Map();
  for (const row of level1) {
    if (!byLoai.has(row.loai)) byLoai.set(row.loai, []);
    byLoai.get(row.loai).push(row);
  }

  /** @type {{ type: 'p'|'a', n?: number, row?: typeof level1[0] }[]} */
  const order = [
    { type: "p", n: 1 },
    ...["111", "112", "113", "121", "128"].map((c) => ({ type: "a", code: c })),
    { type: "p", n: 2 },
    ...["131", "133", "136", "138", "141"].map((c) => ({ type: "a", code: c })),
    { type: "p", n: 3 },
    ...["151", "152", "153", "154", "155", "156", "157", "158", "171"].map((c) => ({ type: "a", code: c })),
    { type: "p", n: 4 },
    ...["211", "212", "213", "214", "215", "217", "241", "242", "243", "244"].map((c) => ({ type: "a", code: c })),
    { type: "p", n: 5 },
    ...["221", "222", "228", "229"].map((c) => ({ type: "a", code: c })),
    { type: "p", n: 6 },
    ...["331", "332", "333", "334", "335", "336", "337", "338", "341", "343", "344", "347", "352", "353", "356", "357"].map(
      (c) => ({ type: "a", code: c })
    ),
    { type: "p", n: 7 },
    ...["411", "412", "413", "414", "418", "419", "421"].map((c) => ({ type: "a", code: c })),
    { type: "p", n: 8 },
    ...["511", "515", "521"].map((c) => ({ type: "a", code: c })),
    { type: "p", n: 9 },
    ...["621", "622", "623", "627", "632", "635", "641", "642", "711", "811", "821", "911"].map((c) => ({
      type: "a",
      code: c,
    })),
  ];

  const codeMap = new Map(level1.map((r) => [r.code, r]));
  let nav = "";
  let currentLoai = null;
  let grpOpen = false;
  const closeGrp = () => {
    if (grpOpen) {
      nav += `</div>`;
      grpOpen = false;
    }
  };
  for (const item of order) {
    if (item.type === "p") {
      const p = PRINCIPLES.find((x) => x.n === item.n);
      if (!p) continue;
      nav += `<a class="it principle tree-nav" href="${TT99}phu-luc-2/nguyen-tac-${p.n}/" data-s="${escAttr(normSearch(p.short))}" title="${escAttr(p.short)}"><span class="principle-name"><i>${esc(p.short)}</i></span>${navGo()}</a>`;
      continue;
    }
    const row = codeMap.get(item.code);
    if (!row) continue;
    if (row.loai !== currentLoai) {
      closeGrp();
      currentLoai = row.loai;
      nav += `<div class="grp" data-loai="${row.loai - 1}"><div class="grp-h">${esc(KRESTON_LOAI[row.loai - 1])}</div>`;
      grpOpen = true;
    }
    const on = currentPath === row.href;
    const st = compareStatus(row.name, byCode.get(row.code));
    let pip = "";
    if (st.kind === "new") pip = '<span class="pip new" aria-hidden="true" title="Mới so với TT200"></span><span class="sr">Mới so với TT200</span>';
    if (st.kind === "renamed") pip = '<span class="pip ren" aria-hidden="true" title="Đổi tên so với TT200"></span><span class="sr">Đổi tên so với TT200</span>';
    nav += `<a class="it tree-nav${on ? " on" : ""}" href="${escAttr(row.href)}" data-s="${escAttr(normSearch(row.code + " " + row.name))}" title="${escAttr(row.code + " - " + row.name)}"${on ? ' aria-current="page"' : ""}><span class="n">${esc(row.code)}</span><span class="nm">${esc(row.name)}</span>${pip}${navGo()}</a>`;
  }
  closeGrp();

  return `<a class="back tree-nav" href="${TT99}">${icon("i-k")}TT 99/2025/TT-BTC${navGo()}</a>
    <div class="docname">${treeA(`${TT99}phu-luc-2/`, "Phụ lục II - Hệ thống tài khoản", { cur: currentPath.startsWith(`${TT99}phu-luc-2`) })}</div>
    <div class="docmeta">71 tài khoản cấp 1 · nguyên văn từng tài khoản</div>
    <input class="flt" type="search" placeholder="Lọc số hoặc tên TK… (vd: 331, phai tra)" aria-label="Lọc tài khoản" autocomplete="off" id="treeFilter">
    <select class="loai-flt" aria-label="Lọc theo Loại tài khoản" id="loaiFlt">${loaiOpts}</select>
    <p class="tree-legend"><span class="pip new" aria-hidden="true"></span> Mới so với TT200 · <span class="pip ren" aria-hidden="true"></span> Đổi tên so với TT200</p>
    <nav class="acc-list" aria-label="Tài khoản cấp 1">${nav}<p class="acc-empty" hidden>Không có tài khoản nào khớp.</p></nav>`;
}

function standardItem(slug, code, name, base, currentPath, customHref) {
  const href = customHref || `${base}${slug}/`;
  const on = currentPath === href;
  const ds = normSearch(`${code} ${name}`);
  return `<a class="it tree-nav${on ? " on" : ""}" href="${escAttr(href)}" data-s="${escAttr(ds)}" title="${escAttr(code + " - " + name)}"${on ? ' aria-current="page"' : ""}><span class="n">${esc(code)}</span><span class="nm">${esc(name)}</span>${navGo()}</a>`;
}

export function buildStandardTree(currentPath, mode) {
  const vas = currentPath.startsWith("/ke-toan/chuan-muc-ke-toan");
  const base = vas ? "/ke-toan/chuan-muc-ke-toan/" : "/kiem-toan/chuan-muc-kiem-toan/";
  const groups = vas ? VAS_GROUPS : VSA_GROUPS;
  const hub = vas ? "/ke-toan/chuan-muc-ke-toan/" : "/kiem-toan/chuan-muc-kiem-toan/";
  const title = vas ? "Chuẩn mực kế toán" : "Chuẩn mực kiểm toán";
  const count = vas ? "27 chuẩn mực" : "47 chuẩn mực";

  let nav = "";
  for (const g of groups) {
    nav += `<div class="grp"><div class="grp-h">${esc(g.h)}</div>`;
    for (const row of g.items) {
      const [slug, code, name, customHref] = row;
      nav += standardItem(slug, code, name, base, currentPath, customHref);
    }
    nav += `</div>`;
  }

  return `<a class="back tree-nav" href="${escAttr(hub)}">${icon("i-list")}Danh mục chuẩn mực${navGo()}</a>
    <div class="docname">${esc(title)}</div>
    <div class="docmeta">${esc(count)} · lọc theo số hoặc tên</div>
    <input class="flt" type="search" placeholder="Lọc số hoặc tên… (vd: 315, gian lan)" aria-label="Lọc chuẩn mực" autocomplete="off" id="treeFilter">
    <nav class="acc-list standard-tree" aria-label="Các chuẩn mực theo nhóm">${nav}<p class="acc-empty" hidden>Không có chuẩn mực nào khớp.</p></nav>`;
}

/**
 * @param {string} path
 * @param {Map<string, object>} pagesByPath
 * @param {import('./accounts-data.mjs').CoaRow[]} [level1]
 */
export function buildKrestonSidebar(path, pagesByPath, level1 = []) {
  const kind = treeKind(path);
  const classes = ["tree"];
  if (kind === "doc" || kind === "gdlk-doc" || kind === "legal-doc" || kind === "ifrs") classes.push("doc");
  if (kind === "tk") classes.push("doc", "tk");
  if (kind === "standard") classes.push("doc", "standard-tree");
  let inner = "";
  if (kind === "lib") inner = buildLibraryTree(path);
  else if (kind === "doc") inner = buildTt99DocTree(path, pagesByPath);
  else if (kind === "gdlk-doc") inner = buildGdlkDocTree(path, pagesByPath);
  else if (kind === "legal-doc") inner = buildLegalDocTree(path, pagesByPath);
  else if (kind === "ifrs") inner = buildIfrsDocTree(path, pagesByPath);
  else if (kind === "tk") inner = buildAccountTree(path, level1);
  else inner = buildStandardTree(path, kind);
  const labels = {
    lib: "Cây thư viện",
    doc: "Cây văn bản Thông tư 99/2025/TT-BTC",
    "gdlk-doc": "Cây văn bản giao dịch liên kết",
    "legal-doc": "Cây văn bản pháp luật",
    ifrs: "Danh mục IFRS / IAS",
    tk: "Danh sách tài khoản Phụ lục II",
    standard: "Danh sách chuẩn mực",
  };
  return `<aside class="${classes.join(" ")}" id="tree" aria-label="${escAttr(labels[kind])}">${inner}</aside>`;
}