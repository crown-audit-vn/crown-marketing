import { esc, escAttr } from "./escape.mjs";
import { icon } from "./icon.mjs";
import { compareStatus, loadTt200Level1 } from "./archetype-render.mjs";

const TT99 = "/ke-toan/che-do-ke-toan/tt99-2025/";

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
export function treeKind(path) {
  if (path.includes("/tai-khoan/") || path === `${TT99}phu-luc-2/` || path.startsWith(`${TT99}phu-luc-2/`)) {
    return "tk";
  }
  if (path.startsWith("/ke-toan/chuan-muc-ke-toan/") || path.startsWith("/kiem-toan/chuan-muc")) {
    return "standard";
  }
  if (path.startsWith(TT99)) return "doc";
  return "lib";
}

/** @param {string} path */
export function shellNoRail(path) {
  if (path === "/") return true;
  const hubs = [
    "/ke-toan/",
    "/kiem-toan/",
    "/giao-dich-lien-ket/",
    "/ke-toan/che-do-ke-toan/",
    TT99,
    `${TT99}bctc/`,
    "/ke-toan/chuan-muc-ke-toan/",
    "/kiem-toan/chuan-muc-kiem-toan/",
    "/kiem-toan/chuan-muc-khac/",
  ];
  if (hubs.includes(path)) return true;
  if (path.startsWith(`${TT99}bctc/`)) return true;
  return false;
}

function tw(open) {
  return `<button type="button" class="tw${open ? "" : " leaf"}" aria-label="Mở hoặc đóng nhánh" aria-expanded="${open ? "true" : "false"}${open ? "" : '" tabindex="-1" aria-hidden="true"'}">▶</button>`;
}

export function buildLibraryTree(currentPath) {
  const keOpen = currentPath === "/" || currentPath.startsWith("/ke-toan");
  const cdOpen = currentPath.startsWith("/ke-toan/che-do-ke-toan");
  const ttCur = currentPath.startsWith(TT99);
  return `<input class="flt" type="search" placeholder="Lọc thư viện… (vd: 99, kiểm toán)" aria-label="Lọc cây thư viện" autocomplete="off" id="treeFilter">
    <div class="tree-actions"><button type="button" data-a="open">Mở tất cả</button><button type="button" data-a="close">Thu gọn</button></div>
    <div class="nodes"><ul>
  <li class="l0${keOpen ? " open acc" : " acc"}" data-key="ke-toan">
    <div class="row">${tw(keOpen)}<a href="/ke-toan/"${currentPath === "/ke-toan/" ? ' class="cur"' : ""} title="Kế toán">Kế toán</a></div>
    <ul>
  <li class="l1 soon"><div class="row">${tw(false)}<span class="lbl" title="Sắp có">Luật kế toán</span></div>
    <ul><li class="l2 soon"><div class="row">${tw(false)}<span class="lbl" title="Sắp có">Luật Kế toán 88/2015/QH13</span></div></li></ul>
  </li>
  <li class="l1${cdOpen ? " open" : ""}"><div class="row">${tw(cdOpen)}<a href="/ke-toan/che-do-ke-toan/" title="Chế độ kế toán">Chế độ kế toán</a></div>
    <ul>
  <li class="l2${cdOpen ? " open" : ""}"><div class="row">${tw(cdOpen)}<span class="lbl" title="Chế độ kế toán doanh nghiệp">Chế độ kế toán doanh nghiệp</span></div>
    <ul>
  <li class="l3${ttCur ? " cur" : ""}"><div class="row">${tw(false)}<a href="${TT99}" title="Thông tư 99/2025/TT-BTC">Thông tư 99/2025/TT-BTC</a><span class="go" aria-hidden="true">mở ›</span></div></li>
  <li class="l3 soon expired"><div class="row">${tw(false)}<span class="lbl expired" title="Hết hiệu lực">Thông tư 200/2014/TT-BTC</span></div></li>
    </ul></li>
  <li class="l2 soon"><div class="row">${tw(false)}<span class="lbl" title="Sắp có">Chế độ kế toán doanh nghiệp nhỏ và vừa</span></div></li>
    </ul></li>
  <li class="l1"><div class="row">${tw(false)}<a href="/ke-toan/chuan-muc-ke-toan/" title="Chuẩn mực kế toán (VAS)">Chuẩn mực kế toán (VAS)</a></div></li>
  <li class="l1"><div class="row">${tw(false)}<a href="/ke-toan/thuat-ngu/" title="Thuật ngữ chuẩn mực kế toán">Thuật ngữ chuẩn mực kế toán</a></div></li>
    </ul></li>
  <li class="l0 acc" data-key="kiem-toan"><div class="row">${tw(false)}<a href="/kiem-toan/" title="Kiểm toán">Kiểm toán</a></div>
    <ul>
  <li class="l1 soon"><div class="row">${tw(false)}<span class="lbl" title="Sắp có">Luật Kiểm toán độc lập</span></div></li>
  <li class="l1"><div class="row">${tw(false)}<a href="/kiem-toan/chuan-muc-kiem-toan/" title="Chuẩn mực kiểm toán (VSA)">Chuẩn mực kiểm toán (VSA)</a></div></li>
  <li class="l1"><div class="row">${tw(false)}<a href="/kiem-toan/chuan-muc-khac/" title="Chuẩn mực khác">Chuẩn mực khác</a></div></li>
  <li class="l1"><div class="row">${tw(false)}<a href="/kiem-toan/thuat-ngu/" title="Thuật ngữ chuẩn mực kiểm toán">Thuật ngữ chuẩn mực kiểm toán</a></div></li>
    </ul></li>
  <li class="l0 acc" data-key="giao-dich-lien-ket"><div class="row">${tw(false)}<a href="/giao-dich-lien-ket/" title="Giao dịch liên kết">Giao dịch liên kết</a></div>
    <ul>
  <li class="l1 soon"><div class="row">${tw(false)}<span class="lbl" title="Sắp có">Nghị định, thông tư hướng dẫn</span></div></li>
  <li class="l1 soon"><div class="row">${tw(false)}<span class="lbl" title="Sắp có">Hồ sơ xác định giá</span></div></li>
    </ul></li>
</ul></div>`;
}

function dieuLinks(chapterPath, html) {
  const links = [];
  const re = /<h2[^>]*id="([^"]+)"[^>]*>([\s\S]*?)<\/h2>/gi;
  let m;
  while ((m = re.exec(html || ""))) {
    const id = m[1];
  const text = m[2].replace(/<[^>]+>/g, "").trim();
    if (!id.startsWith("dieu-")) continue;
    links.push({ id, text, href: `${chapterPath}#${id}` });
  }
  return links;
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
      const cur = currentPath === ch.path && currentPath.includes("#") ? false : false;
      inner += `<li class="l1" data-key="${escAttr(d.id)}"><div class="row">${tw(false)}<a href="${escAttr(d.href)}" title="${escAttr(d.text)}">${esc(d.text)}</a></div></li>`;
    }
    chUl += `<li class="l0${open ? " open acc" : " acc"}" data-key="${ch.key}"><div class="row">${tw(open)}<a href="${escAttr(ch.path)}" title="${escAttr(ch.label)}"${currentPath === ch.path ? ' class="cur"' : ""}>${esc(ch.label)}</a></div>${inner ? `<ul>${inner}</ul>` : ""}</li>`;
  }

  const plOpen = currentPath.includes("phu-luc") || currentPath.includes("/bctc/") || currentPath.includes("so-sanh");
  const phuLuc = `
  <li class="l0${plOpen ? " open acc" : " acc"}" data-key="phu-luc"><div class="row">${tw(plOpen)}<span class="lbl">Phụ lục</span></div><ul>
  <li class="l1"><div class="row">${tw(false)}<a href="${TT99}phu-luc-1/">Phụ lục I</a><span class="go">›</span></div></li>
  <li class="l1${currentPath.startsWith(`${TT99}phu-luc-2`) ? " cur" : ""}"><div class="row">${tw(false)}<a href="${TT99}phu-luc-2/">Phụ lục II</a><span class="go">›</span></div></li>
  <li class="l1"><div class="row">${tw(false)}<a href="${TT99}phu-luc-3/">Phụ lục III</a><span class="go">›</span></div></li>
  <li class="l1"><div class="row">${tw(false)}<a href="${TT99}phu-luc-4/">Phụ lục IV</a><span class="go">›</span></div></li>
  </ul></li>`;

  const bctcOpen = currentPath.includes("/bctc/");
  const bctc = `
  <li class="l0${bctcOpen ? " open acc" : " acc"}"><div class="row">${tw(bctcOpen)}<span class="lbl">BCTC năm · DN hoạt động liên tục</span></div><ul>
  <li class="l1"><div class="row">${tw(false)}<a href="${TT99}bctc/b01-dn/">B01-DN</a></div></li>
  <li class="l1"><div class="row">${tw(false)}<a href="${TT99}bctc/b02-dn/">B02-DN</a></div></li>
  <li class="l1"><div class="row">${tw(false)}<a href="${TT99}bctc/b03-dn/">B03-DN</a></div></li>
  <li class="l1"><div class="row">${tw(false)}<a href="${TT99}bctc/b03-dn-gian-tiep/">B03-DN gián tiếp</a></div></li>
  <li class="l1"><div class="row">${tw(false)}<a href="${TT99}bctc/b09-dn/">B09-DN</a></div></li>
  </ul></li>`;

  const toolsOpen = currentPath.includes("so-sanh-tt200");
  const tools = `<li class="l0${toolsOpen ? " open acc" : " acc"}"><div class="row">${tw(toolsOpen)}<span class="lbl">Công cụ</span></div><ul>
  <li class="l1"><div class="row">${tw(false)}<a href="${TT99}so-sanh-tt200/">So sánh TT200</a></div></li>
  <li class="l1"><div class="row">${tw(false)}<a href="${TT99}so-sanh-tt200/chuyen-doi-ma-so/">Bảng chuyển đổi mã số</a></div></li>
  </ul></li>`;

  return `<a class="back" href="/">${icon("i-home")}Thư viện</a>
    <div class="docname">Thông tư 99/2025/TT-BTC</div>
    <div class="docmeta">Chế độ kế toán doanh nghiệp · Hiệu lực 01/01/2026</div>
    <input class="flt" type="search" placeholder="Tìm Điều… (vd: ky lap)" aria-label="Tìm Điều trong văn bản" autocomplete="off" id="treeFilter">
    <ul class="res" hidden></ul>
    <div class="nodes"><ul>${chUl}${phuLuc}${bctc}${tools}</ul></div>`;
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
      nav += `<a class="it principle" href="${TT99}phu-luc-2/nguyen-tac-${p.n}/" data-s="${escAttr(normSearch(p.short))}" title="${escAttr(p.short)}"><span class="principle-name"><i>${esc(p.short)}</i></span></a>`;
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
    nav += `<a class="it${on ? " on" : ""}" href="${escAttr(row.href)}" data-s="${escAttr(normSearch(row.code + " " + row.name))}" title="${escAttr(row.code + " - " + row.name)}"${on ? ' aria-current="page"' : ""}><span class="n">${esc(row.code)}</span><span class="nm">${esc(row.name)}</span>${pip}</a>`;
  }
  closeGrp();

  return `<a class="back" href="${TT99}">${icon("i-k")}TT 99/2025/TT-BTC</a>
    <div class="docname"><a href="${TT99}phu-luc-2/">Phụ lục II - Hệ thống tài khoản</a></div>
    <div class="docmeta">71 tài khoản cấp 1 · nguyên văn từng tài khoản</div>
    <input class="flt" type="search" placeholder="Lọc số hoặc tên TK… (vd: 331, phai tra)" aria-label="Lọc tài khoản" autocomplete="off" id="treeFilter">
    <select class="loai-flt" aria-label="Lọc theo Loại tài khoản" id="loaiFlt">${loaiOpts}</select>
    <nav class="acc-list" aria-label="Tài khoản cấp 1">${nav}<p class="acc-empty" hidden>Không có tài khoản nào khớp.</p></nav>`;
}

function standardItem(slug, code, name, base, currentPath, customHref) {
  const href = customHref || `${base}${slug}/`;
  const on = currentPath === href;
  const ds = normSearch(`${code} ${name}`);
  return `<a class="it${on ? " on" : ""}" href="${escAttr(href)}" data-s="${escAttr(ds)}" title="${escAttr(code + " - " + name)}"${on ? ' aria-current="page"' : ""}><span class="n">${esc(code)}</span><span class="nm">${esc(name)}</span></a>`;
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

  return `<a class="back" href="${escAttr(hub)}">${icon("i-list")}Danh mục chuẩn mực</a>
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
  if (kind === "doc") classes.push("doc");
  if (kind === "tk") classes.push("doc", "tk");
  if (kind === "standard") classes.push("doc", "standard-tree");
  let inner = "";
  if (kind === "lib") inner = buildLibraryTree(path);
  else if (kind === "doc") inner = buildTt99DocTree(path, pagesByPath);
  else if (kind === "tk") inner = buildAccountTree(path, level1);
  else inner = buildStandardTree(path, kind);
  const labels = {
    lib: "Cây thư viện",
    doc: "Cây văn bản Thông tư 99/2025/TT-BTC",
    tk: "Danh sách tài khoản Phụ lục II",
    standard: "Danh sách chuẩn mực",
  };
  return `<aside class="${classes.join(" ")}" id="tree" aria-label="${escAttr(labels[kind])}">${inner}</aside>`;
}