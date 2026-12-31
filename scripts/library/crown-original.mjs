import { buildGroupedHubList, hubListRow, wrapHubList } from "./hub-list.mjs";
import { icon } from "./icon.mjs";

/** @typedef {{ html: string, faq?: { q: string, a: string }[] }} CrownBlock */

/**
 * Crown-authored Vietnamese content for docType crown_original and FAQ supplements.
 * @param {string} pageId
 * @param {object} pageMeta from manifest entry
 * @returns {{ bodyHtml: string, faq: { q: string, a: string }[] }}
 */
export function getCrownOriginalContent(pageId, pageMeta = {}) {
  const faq = [];
  let bodyHtml = "";

  switch (pageId) {
    case "home":
      bodyHtml = `
<section class="hero">
  <a class="hero-crown-link" href="https://crown.com.vn/">Trang chủ Crown</a>
  <h1>Thư viện Kế toán &amp; Kiểm toán Crown</h1>
  <p>Toàn văn văn bản và chuẩn mực kế toán, kiểm toán, giao dịch liên kết. Đọc theo cây thư mục, tra nhanh từng Điều và mã tài khoản.</p>
  <label class="big" data-ui><svg class="i" width="16" height="16" aria-hidden="true" focusable="false"><use href="/assets/img/icons.svg#i-search"></use></svg><input type="search" placeholder="Thử: 112, mã số 135, kỳ lập báo cáo…" aria-label="Tìm kiếm"></label>
</section>
<div class="sec-h"><h2>Bộ nổi bật</h2><small>Văn bản được biên soạn kèm công cụ tra cứu</small></div>
<div class="feat">
  <div class="feat-main">
    <div class="crumbs">Kế toán › Chế độ kế toán › Chế độ kế toán doanh nghiệp</div>
    <h3>Thông tư 99/2025/TT-BTC hướng dẫn Chế độ kế toán doanh nghiệp</h3>
    <div class="meta"><span class="tag ok">Còn hiệu lực</span> Hiệu lực 01/01/2026 · Thay thế TT 200/2014/TT-BTC, TT 75/2015/TT-BTC, TT 53/2016/TT-BTC, TT 195/2012/TT-BTC</div>
    ${wrapHubList({
      rowsHtml: [
        { href: "/ke-toan/che-do-ke-toan/tt99-2025/", title: "Đọc thông tư", subtitle: "6 chương, 31 điều, 4 phụ lục", standardCode: "TT99" },
        { href: "/ke-toan/che-do-ke-toan/tt99-2025/phu-luc-2/", title: "Hệ thống tài khoản", subtitle: "71 TK nguyên văn; danh mục tương tác", standardCode: "PL II" },
        { href: "/ke-toan/che-do-ke-toan/tt99-2025/bctc/", title: "BCTC tương tác", subtitle: "B01, B02, B03: mã số, công thức", standardCode: "BCTC" },
        { href: "/ke-toan/che-do-ke-toan/tt99-2025/so-sanh-tt200/", title: "Điểm mới so với TT200", subtitle: "TK mới, đổi tên, bỏ; mã số đổi", standardCode: "TT200" },
      ]
        .map((it) => hubListRow({ ...it, omitMeta: false, variant: "compact" }))
        .join(""),
      count: 4,
      countLabel: "lối vào TT99",
      variant: "compact",
    })}
  </div>
  <div class="side-list">
    <div class="mini"><h4>Mới cập nhật</h4><ul>
      <li><a href="/ke-toan/chuan-muc-ke-toan/">Chuẩn mực kế toán Việt Nam (26 chuẩn mực + TT 210)</a></li>
      <li><a href="/kiem-toan/chuan-muc-kiem-toan/">Chuẩn mực kiểm toán Việt Nam (47 chuẩn mực)</a></li>
      <li><a href="/ke-toan/che-do-ke-toan/tt99-2025/">Toàn văn TT 99/2025/TT-BTC</a></li>
      <li><a href="/ke-toan/che-do-ke-toan/tt99-2025/so-sanh-tt200/chuyen-doi-ma-so/">Bảng chuyển đổi mã số TT200 → TT99</a></li>
    </ul></div>
    <div class="mini"><h4>Lối tắt</h4><ul>
      <li><a href="/ke-toan/che-do-ke-toan/tt99-2025/chuong-5/#dieu-15">Kỳ lập Báo cáo tài chính</a></li>
    </ul></div>
  </div>
</div>
<div class="sec-h"><h2>Lĩnh vực</h2><small>Bấm thẳng vào nhóm, hoặc dùng cây bên trái</small></div>
${wrapHubList({
  rowsHtml: [
    { href: "/ke-toan/", title: "Kế toán", subtitle: "Chế độ TT99, VAS, hệ thống tài khoản, thuật ngữ", standardCode: "KT" },
    { href: "/kiem-toan/", title: "Kiểm toán", subtitle: "VSA, VSQC 1 và chuẩn mực liên quan", standardCode: "KTO" },
    { href: "/giao-dich-lien-ket/", title: "Giao dịch liên kết", subtitle: "Nghị định 255/2026, Thông tư 95/2026", standardCode: "GLK" },
    { href: "/ifrs/", title: "IFRS & IAS", subtitle: "Tóm tắt Crown · đối chiếu VAS", standardCode: "IFRS" },
  ]
    .map((it) => hubListRow({ ...it, omitMeta: false, variant: "compact" }))
    .join(""),
  count: 4,
  countLabel: "lĩnh vực",
  variant: "compact",
})}`;
      faq.push(
        {
          q: "Thư viện Crown có thay thế văn bản gốc của Bộ Tài chính không?",
          a: "Không. Các trang văn bản pháp luật hiển thị nguyên văn theo nguồn ban hành. Crown chỉ bổ sung phần điều hướng, SEO và tư vấn dịch vụ; không chỉnh sửa nội dung quy phạm.",
        },
        {
          q: "Thông tư 99/2025/TT-BTC có hiệu lực từ khi nào?",
          a: "Theo metadata trên trang Thông tư 99/2025, hiệu lực từ 01/01/2026, thay thế các Thông tư kế toán trước đây được nêu trong văn bản.",
        },
        {
          q: "Tôi có thể tìm mã số BCTC và công thức lập báo cáo ở đâu?",
          a: "Tại các trang biểu mẫu B01–B09: nhấp mã số dòng để xem hướng dẫn lập chỉ tiêu, công thức và tài khoản liên quan theo Phụ lục IV Thông tư 99.",
        }
      );
      break;

    case "ke-toan":
      bodyHtml = `<section class="crown-block hub-outline"><h1>Kế toán</h1>
<p class="muted">Tra cứu chế độ kế toán doanh nghiệp (Thông tư 99/2025), 26 chuẩn mực VAS, Thông tư 210, hệ thống tài khoản, biểu mẫu và thuật ngữ — nguyên văn kèm liên kết chéo.</p>
<nav class="outline-tree" aria-label="Cấu trúc nội dung kế toán">
<ul>
  <li><span class="badge-soon">Sắp có</span> Luật Kế toán</li>
  <li><strong>Chế độ kế toán</strong>
    <ul>
      <li><a href="/ke-toan/che-do-ke-toan/tt99-2025/">Chế độ kế toán doanh nghiệp (TT 99/2025)</a></li>
      <li><span class="badge-soon">Sắp có</span> Chế độ kế toán DNNVV</li>
    </ul>
  </li>
  <li><strong><a href="/ke-toan/chuan-muc-ke-toan/">Chuẩn mực kế toán (VAS)</a></strong> — 26 chuẩn mực + Thông tư 210</li>
  <li><strong><a href="/ke-toan/thuat-ngu/">Thuật ngữ kế toán</a></strong></li>
</ul>
</nav></section>`;
      break;

    case "kiem-toan":
      bodyHtml = `<section class="crown-block hub-outline"><h1>Kiểm toán</h1>
<p class="muted">Bộ chuẩn mực kiểm toán VSA, VSQC 1 và các chuẩn mực khác (VSRE, VSAE, VSRS…) — nguyên văn, có thuật ngữ liên kết.</p>
<nav class="outline-tree" aria-label="Cấu trúc nội dung kiểm toán">
<ul>
  <li><span class="badge-soon">Sắp có</span> Luật Kiểm toán độc lập</li>
  <li><strong><a href="/kiem-toan/chuan-muc-kiem-toan/">Chuẩn mực kiểm toán (VSA)</a></strong> — chuỗi 200–800, VSQC 1</li>
  <li><strong><a href="/kiem-toan/chuan-muc-khac/">Chuẩn mực khác</a></strong> — VSQC1, VSAE, VSRE, VSRS…</li>
  <li><strong><a href="/kiem-toan/thuat-ngu/">Thuật ngữ kiểm toán</a></strong></li>
</ul>
</nav></section>`;
      break;

    case "ke-toan__che-do-ke-toan":
      bodyHtml = `<section class="crown-block"><h1>Chế độ kế toán</h1>
<p>Chế độ kế toán doanh nghiệp hiện hành: <a href="/ke-toan/che-do-ke-toan/tt99-2025/">Thông tư 99/2025/TT-BTC</a> (hiệu lực 01/01/2026).</p>
<p><a href="/ke-toan/che-do-ke-toan/tt99-2025/so-sanh-tt200/">So sánh TT99 và TT200</a> · <a href="/ke-toan/che-do-ke-toan/tt99-2025/so-sanh-tt200/chuyen-doi-ma-so/">Chuyển đổi mã số</a></p></section>`;
      break;

    case "ke-toan__che-do-ke-toan__tt99-2025__bctc":
      bodyHtml = `<section class="crown-block"><h1>Biểu mẫu báo cáo tài chính (BCTC)</h1>
<p>Theo Phụ lục IV Thông tư 99/2025 — nhấp <strong>mã số</strong> trên từng biểu mẫu để xem công thức, hướng dẫn lập và tài khoản liên quan.</p>
${buildGroupedHubList([
  {
    title: "BCTC năm (doanh nghiệp)",
    items: [
      { code: "B01-DN", title: "Báo cáo tình hình tài chính", href: "/ke-toan/che-do-ke-toan/tt99-2025/bctc/b01-dn/" },
      { code: "B02-DN", title: "Kết quả hoạt động kinh doanh", href: "/ke-toan/che-do-ke-toan/tt99-2025/bctc/b02-dn/" },
      { code: "B03-DN", title: "Lưu chuyển tiền tệ (trực tiếp)", href: "/ke-toan/che-do-ke-toan/tt99-2025/bctc/b03-dn/" },
      { code: "B03-DN", title: "Lưu chuyển tiền tệ (gián tiếp)", href: "/ke-toan/che-do-ke-toan/tt99-2025/bctc/b03-dn-gian-tiep/" },
      { code: "B09-DN", title: "Thuyết minh báo cáo tài chính", href: "/ke-toan/che-do-ke-toan/tt99-2025/bctc/b09-dn/" },
    ],
  },
  {
    title: "BCTC giữa niên độ",
    items: [
      { code: "B01A-DN", title: "Báo cáo tình hình TC — dạng đầy đủ", href: "/ke-toan/che-do-ke-toan/tt99-2025/bctc/b01a-dn/" },
      { code: "B01B-DN", title: "Báo cáo tình hình TC — tóm lược", href: "/ke-toan/che-do-ke-toan/tt99-2025/bctc/b01b-dn/" },
      { code: "B02A-DN", title: "Kết quả HĐKD — dạng đầy đủ", href: "/ke-toan/che-do-ke-toan/tt99-2025/bctc/b02a-dn/" },
      { code: "B02B-DN", title: "Kết quả HĐKD — tóm lược", href: "/ke-toan/che-do-ke-toan/tt99-2025/bctc/b02b-dn/" },
      { code: "B03A-DN", title: "Lưu chuyển TT — trực tiếp", href: "/ke-toan/che-do-ke-toan/tt99-2025/bctc/b03a-dn/" },
      { code: "B03A-DN", title: "Lưu chuyển TT — gián tiếp", href: "/ke-toan/che-do-ke-toan/tt99-2025/bctc/b03a-dn-gian-tiep/" },
      { code: "B03B-DN", title: "Lưu chuyển TT — tóm lược", href: "/ke-toan/che-do-ke-toan/tt99-2025/bctc/b03b-dn/" },
    ],
  },
  {
    title: "DN không đáp ứng giả định hoạt động liên tục",
    items: [
      { code: "B01-DNKLT", title: "Báo cáo tình hình tài chính", href: "/ke-toan/che-do-ke-toan/tt99-2025/bctc/b01-dnklt/" },
      { code: "B09-DNKLT", title: "Thuyết minh báo cáo tài chính", href: "/ke-toan/che-do-ke-toan/tt99-2025/bctc/b09-dnklt/" },
    ],
  },
  {
    title: "Thuyết minh chọn lọc",
    items: [{ code: "B09A-DN", title: "Thuyết minh BCTC giữa niên độ", href: "/ke-toan/che-do-ke-toan/tt99-2025/bctc/b09a-dn/" }],
  },
])}</section>`;
      faq.push(
        {
          q: "Khác biệt B01-DN và B01-DNKLT là gì?",
          a: "B01-DNKLT dùng cho doanh nghiệp niêm yết theo quy định tại Thông tư 99; chi tiết cấu trúc chỉ tiêu xem từng mẫu biểu trong thư viện.",
        },
        {
          q: "Hướng dẫn lập từng chỉ tiêu nằm ở đâu?",
          a: "Tại trang từng biểu mẫu: nhấp mã số hoặc xem phần hướng dẫn dưới bảng (Phụ lục IV Mục 2).",
        }
      );
      break;

    case "ke-toan__chuan-muc-ke-toan":
      bodyHtml = `<section class="crown-block"><h1>Chuẩn mực kế toán Việt Nam (VAS)</h1>
<p>26 chuẩn mực kế toán và Thông tư 210/2009/TT-BTC — văn bản nguyên văn, có thuật ngữ liên kết và tham chiếu đoạn.</p>
<p>Bắt đầu: <a href="/ke-toan/chuan-muc-ke-toan/vas-01/">VAS 01 — Chuẩn mực chung</a></p></section>`;
      faq.push({
        q: "VAS và Chế độ kế toán TT99 quan hệ thế nào?",
        a: "Doanh nghiệp áp dụng Chế độ kế toán theo Thông tư 99 đồng thời tuân thủ các Chuẩn mực kế toán Việt Nam cho các nội dung được chuẩn mực hóa.",
      });
      break;

    case "kiem-toan__chuan-muc-kiem-toan":
      bodyHtml = `<section class="crown-block"><h1>Chuẩn mực kiểm toán Việt Nam (VSA)</h1>
<p>Bộ chuẩn mực kiểm toán và VSQC 1 theo Thông tư 214/2012/TT-BTC (và sửa đổi, bổ sung nếu có trong nguồn).</p>
<p><a href="/kiem-toan/chuan-muc-kiem-toan/vsa-200/">VSA 200 — Mục tiêu tổng quát và nguyên tắc chung</a></p></section>`;
      break;

    case "kiem-toan__chuan-muc-khac":
      bodyHtml = `<section class="crown-block"><h1>Chuẩn mực khác</h1>
<p>VSRE, VSRS, VSAE, khuôn khổ báo cáo tài chính, Chuẩn mực đạo đức nghề nghiệp kế toán kiểm toán — theo văn bản chính thức trong thư viện.</p></section>`;
      break;

    case "giao-dich-lien-ket":
      bodyHtml = `<section class="crown-block hub-outline"><h1>Giao dịch liên kết &amp; giá chuyển nhượng</h1>
<p class="muted">Tra cứu toàn văn Nghị định 255/2026/NĐ-CP và Thông tư 95/2026/TT-BTC về giao dịch liên kết, hồ sơ xác định giá và tờ khai kèm theo.</p>
<nav class="outline-tree"><ul>
  <li><a href="/giao-dich-lien-ket/nghi-dinh-thong-tu/">Nghị định &amp; Thông tư hướng dẫn</a> — NĐ 255/2026, TT 95/2026</li>
</ul></nav></section>`;
      break;

    case "giao-dich-lien-ket__nghi-dinh-thong-tu":
      bodyHtml = `<section class="crown-block"><h1>Nghị định &amp; Thông tư giao dịch liên kết</h1>
<p>Văn bản hiện hành về khai báo, hồ sơ và xác định giá giao dịch liên kết:</p>
${buildGroupedHubList([
        {
          title: "Văn bản quy phạm",
          items: [
            {
              code: "NĐ 255",
              title: "Nghị định 255/2026/NĐ-CP",
              href: "/giao-dich-lien-ket/nghi-dinh-thong-tu/nd255-2026/",
            },
            {
              code: "TT 95",
              title: "Thông tư 95/2026/TT-BTC",
              href: "/giao-dich-lien-ket/nghi-dinh-thong-tu/tt95-2026/",
            },
          ],
        },
      ])}</section>`;
      break;

    case "ke-toan__che-do-ke-toan__tt99-2025__so-sanh-tt200":
      bodyHtml = `<section class="crown-block"><h1>So sánh Thông tư 200/2014 và Thông tư 99/2025</h1>
<p>Đối chiếu <strong>hệ thống tài khoản cấp 1</strong> (Phụ lục I TT200 và Phụ lục II TT99) và thay đổi biểu mẫu BCTC. Mỗi mã TT99 liên kết tới trang nguyên văn trong thư viện.</p>
<p><a href="/ke-toan/che-do-ke-toan/tt99-2025/so-sanh-tt200/chuyen-doi-ma-so/">Bảng chuyển đổi mã số đầy đủ →</a></p></section>`;
      break;

    case "ke-toan__che-do-ke-toan__tt99-2025__so-sanh-tt200__chuyen-doi-ma-so":
      bodyHtml = "";
      break;

    case "dieu-khoan-su-dung":
      bodyHtml = `<section class="crown-block"><h1>Điều khoản sử dụng — Thư viện Crown</h1>
<p>Thư viện trực tuyến do Crown Audit and Advisory Co., Ltd. vận hành tại library.crown.com.vn. Bằng việc truy cập, bạn đồng ý các điều khoản sau.</p>
<h2>1. Mục đích</h2>
<p>Cung cấp tra cứu văn bản pháp luật kế toán, kiểm toán Việt Nam phục vụ tham khảo nội bộ doanh nghiệp. Không phải tư vấn pháp lý thay thế ý kiến chuyên gia.</p>
<h2>2. Nội dung pháp luật</h2>
<p>Phần văn bản quy phạm được công bố nguyên văn theo nguồn cơ quan ban hành. Crown không chịu trách nhiệm cho sai sót do thay đổi văn bản sau ngày cập nhật; người dùng nên đối chiếu văn bản gốc tại Công báo / cổng Bộ Tài chính.</p>
<h2>3. Bản quyền Crown</h2>
<p>Giao diện, cấu trúc liên kết, tóm tắt và nội dung do Crown soạn thảo thuộc quyền Crown. Không sao chép hàng loạt cho mục đích thương mại mà không có văn bản cho phép.</p>
<h2>4. Liên hệ</h2>
<p>Email: <a href="mailto:info@crown.com.vn">info@crown.com.vn</a> · Điện thoại: +84 904 501 512</p></section>`;
      break;

    case "chinh-sach-quyen-rieng-tu":
      bodyHtml = `<section class="crown-block"><h1>Chính sách quyền riêng tư</h1>
<p>Crown tôn trọng quyền riêng tư khi bạn sử dụng Thư viện Crown.</p>
<h2>Dữ liệu thu thập</h2>
<p>Trang tĩnh có thể ghi nhận nhật ký máy chủ/hosting (địa chỉ IP, trình duyệt) và cookie kỹ thuật cho tùy chọn hiển thị (cỡ chữ, giao diện) lưu trên trình duyệt của bạn (localStorage).</p>
<h2>Mục đích</h2>
<p>Vận hành website, cải thiện hiệu năng và bảo mật. Crown không bán dữ liệu cá nhân.</p>
<h2>Liên hệ</h2>
<p>Mọi yêu cầu về dữ liệu: <a href="mailto:info@crown.com.vn">info@crown.com.vn</a></p></section>`;
      break;

    default:
      bodyHtml = `<section class="crown-block"><h1>${escapeHtml(pageMeta.title || "")}</h1><p>Nội dung do Crown biên soạn cho Thư viện pháp luật kế toán kiểm toán.</p></section>`;
  }

  return { bodyHtml, faq };
}

/** FAQ blocks for high-intent non-crown pages (appended, not altering legal HTML). */
export function getSupplementFaq(pageId) {
  /** @type {{ q: string, a: string }[]} */
  const faq = [];
  if (pageId === "ke-toan__che-do-ke-toan__tt99-2025") {
    faq.push(
      {
        q: "Doanh nghiệp nào áp dụng Thông tư 99/2025?",
        a: "Xem Chương I và các điều quy định đối tượng áp dụng trong văn bản TT99 trên trang này.",
      },
      {
        q: "Thời điểm chuyển sang Chế độ kế toán mới?",
        a: "Theo Thông tư 99, hiệu lực từ 01/01/2026; doanh nghiệp cần chuẩn bị hệ thống tài khoản, biểu mẫu và BCTC theo Phụ lục.",
      }
    );
  }
  if (pageId === "ke-toan__che-do-ke-toan__tt99-2025__chuong-3") {
    faq.push({
      q: "Hệ thống tài khoản TT99 khác TT200 chỗ nào?",
      a: "Đối chiếu từng TK tại mục Tài khoản và Phụ lục II; Crown có trang tổng quan so sánh TT200–TT99.",
    });
  }
  if (pageId === "ke-toan__che-do-ke-toan__tt99-2025__bctc__b01-dn") {
    faq.push({
      q: "Mã số 110 trên B01 gồm những gì?",
      a: "Nhấp mã 110 trên bảng để xem công thức 110 = 111 + 112 và hướng dẫn lập theo Phụ lục IV.",
    });
  }
  if (pageId === "ke-toan__chuan-muc-ke-toan__vas-01") {
    faq.push({
      q: "VAS 01 quy định những nguyên tắc nào?",
      a: "Đọc nguyên văn VAS 01 trên trang; các thuật ngữ được liên kết sang mục Thuật ngữ chuẩn mực.",
    });
  }
  if (pageId === "kiem-toan__chuan-muc-kiem-toan__vsa-200") {
    faq.push({
      q: "VSA 200 dùng để làm gì?",
      a: "VSA 200 nêu mục tiêu tổng quát và nguyên tắc chung của cuộc kiểm toán theo chuẩn mực VSA.",
    });
  }
  return faq;
}

export function renderFaqSection(faq) {
  if (!faq?.length) return "";
  const items = faq
    .map(
      (f) =>
        `<details><summary>${escapeHtml(f.q)}</summary><p>${escapeHtml(f.a)}</p></details>`
    )
    .join("\n");
  return `<section class="crown-block faq" aria-labelledby="faq-heading">
<h2 id="faq-heading">Tóm tắt nhanh &amp; Câu hỏi thường gặp</h2>
${items}
</section>`;
}

function escapeHtml(s) {
  return String(s)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}