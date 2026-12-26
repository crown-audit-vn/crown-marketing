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
<section class="crown-hero crown-block">
  <p class="eyebrow" style="font-size:12px;text-transform:uppercase;letter-spacing:.08em;color:var(--green-600);font-weight:700">Crown Audit &amp; Advisory</p>
  <h1>Thư viện Kế toán &amp; Kiểm toán Crown</h1>
  <p>Tra cứu <strong>nguyên văn</strong> văn bản pháp luật kế toán và kiểm toán Việt Nam: Thông tư 99/2025/TT-BTC, hệ thống tài khoản, biểu mẫu BCTC, chuẩn mực VAS/VSA, thuật ngữ chính thức — tối ưu cho tra cứu nhanh, liên kết chéo và tìm kiếm.</p>
  <p><a href="/ke-toan/che-do-ke-toan/tt99-2025/">Bắt đầu với Thông tư 99/2025</a> · <a href="/ke-toan/chuan-muc-ke-toan/vas-01/">VAS 01</a> · <a href="/kiem-toan/chuan-muc-kiem-toan/vsa-200/">VSA 200</a></p>
</section>
<section class="crown-block">
  <h2>Danh mục chính</h2>
  <ul>
    <li><a href="/ke-toan/">Kế toán</a> — Chế độ kế toán DN, tài khoản, chứng từ, sổ, BCTC, VAS</li>
    <li><a href="/kiem-toan/">Kiểm toán</a> — Chuẩn mực VSA, VSQC 1 và chuẩn mực liên quan</li>
    <li><a href="/giao-dich-lien-ket/">Giao dịch liên kết &amp; giá chuyển nhượng</a></li>
  </ul>
</section>`;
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
      bodyHtml = `<section class="crown-block"><h1>Kế toán</h1>
<p>Tra cứu chế độ kế toán doanh nghiệp theo Thông tư 99/2025/TT-BTC, chuẩn mực kế toán Việt Nam (VAS) và thuật ngữ chính thức.</p>
<ul>
  <li><a href="/ke-toan/che-do-ke-toan/tt99-2025/">Thông tư 99/2025/TT-BTC</a></li>
  <li><a href="/ke-toan/che-do-ke-toan/tt99-2025/bctc/">Biểu mẫu BCTC</a></li>
  <li><a href="/ke-toan/chuan-muc-ke-toan/">Chuẩn mực VAS</a></li>
  <li><a href="/ke-toan/thuat-ngu/">Thuật ngữ kế toán</a></li>
</ul></section>`;
      break;

    case "kiem-toan":
      bodyHtml = `<section class="crown-block"><h1>Kiểm toán</h1>
<p>Chuẩn mực kiểm toán Việt Nam (VSA), VSQC 1 và các chuẩn mực liên quan do Bộ Tài chính ban hành.</p>
<ul>
  <li><a href="/kiem-toan/chuan-muc-kiem-toan/">Danh mục VSA / VSQC</a></li>
  <li><a href="/kiem-toan/chuan-muc-khac/">Chuẩn mực khác</a></li>
  <li><a href="/kiem-toan/thuat-ngu/">Thuật ngữ kiểm toán</a></li>
</ul></section>`;
      break;

    case "ke-toan__che-do-ke-toan":
      bodyHtml = `<section class="crown-block"><h1>Chế độ kế toán</h1>
<p>Chế độ kế toán doanh nghiệp hiện hành: <a href="/ke-toan/che-do-ke-toan/tt99-2025/">Thông tư 99/2025/TT-BTC</a> (hiệu lực 01/01/2026).</p>
<p><a href="/ke-toan/che-do-ke-toan/tt99-2025/so-sanh-tt200/">So sánh TT99 và TT200</a> · <a href="/ke-toan/che-do-ke-toan/tt99-2025/so-sanh-tt200/chuyen-doi-ma-so/">Chuyển đổi mã số</a></p></section>`;
      break;

    case "ke-toan__che-do-ke-toan__tt99-2025__bctc":
      bodyHtml = `<section class="crown-block"><h1>Biểu mẫu báo cáo tài chính (BCTC)</h1>
<p>12 biểu mẫu báo cáo và thuyết minh theo Phụ lục IV Thông tư 99/2025. Mỗi mã số dòng có hướng dẫn lập, công thức và liên kết tài khoản.</p>
<ul>
  <li><a href="/ke-toan/che-do-ke-toan/tt99-2025/bctc/b01-dn/">B01-DN — Bảng cân đối kế toán</a></li>
  <li><a href="/ke-toan/che-do-ke-toan/tt99-2025/bctc/b02-dn/">B02-DN — Kết quả kinh doanh</a></li>
  <li><a href="/ke-toan/che-do-ke-toan/tt99-2025/bctc/b03-dn/">B03-DN — Lưu chuyển tiền tệ</a></li>
</ul></section>`;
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
      bodyHtml = `<section class="crown-block"><h1>Giao dịch liên kết &amp; giá chuyển nhượng</h1>
<p>Crown tổng hợp điều hướng tra cứu các quy định liên quan giao dịch liên kết, giá giao dịch liên kết và nghĩa vụ kê khai trong hệ thống văn bản kế toán — thuế tại các trang pháp luật liên quan trong thư viện và dịch vụ <a href="https://tax.crown.com.vn/" rel="noopener noreferrer">Crown Tax</a>.</p>
<p>Đối với hồ sơ giá chuyển nhượng và rà soát tuân thủ, liên hệ Crown Tax hoặc <a href="https://audit.crown.com.vn/" rel="noopener noreferrer">Crown Audit</a>.</p></section>`;
      break;

    case "ke-toan__che-do-ke-toan__tt99-2025__so-sanh-tt200":
      bodyHtml = `<section class="crown-block"><h1>Tổng quan: Thông tư 99/2025 so với Thông tư 200/2014</h1>
<p>Bảng so sánh cấp cao dưới đây do Crown tổng hợp <strong>từ các quy định được nêu trong Thông tư 99/2025/TT-BTC</strong> (văn bản thay thế, phạm vi áp dụng, cấu trúc chương). Không sao chép bảng so sánh của bên thứ ba.</p>
<table>
<thead><tr><th>Nội dung</th><th>Thông tư 200/2014 (trước)</th><th>Thông tư 99/2025 (mới)</th></tr></thead>
<tbody>
<tr><td>Hiệu lực</td><td>Đã được thay thế theo TT99</td><td>Từ 01/01/2026 (theo TT99)</td></tr>
<tr><td>Phạm vi</td><td>Chế độ kế toán doanh nghiệp</td><td>Chế độ kế toán doanh nghiệp — cập nhật biểu mẫu, tài khoản, BCTC</td></tr>
<tr><td>Văn bản thay thế</td><td>—</td><td>TT99 thay thế TT200 và các văn bản được liệt kê tại TT99</td></tr>
</tbody>
</table>
<p>Chi tiết mã số: <a href="/ke-toan/che-do-ke-toan/tt99-2025/so-sanh-tt200/chuyen-doi-ma-so/">Bảng chuyển đổi mã số</a>. Văn bản gốc: <a href="/ke-toan/che-do-ke-toan/tt99-2025/">TT99</a>.</p></section>`;
      break;

    case "ke-toan__che-do-ke-toan__tt99-2025__so-sanh-tt200__chuyen-doi-ma-so":
      bodyHtml = `<section class="crown-block"><h1>Tham chiếu chuyển đổi mã số (TT200 → TT99)</h1>
<p>Trang tham chiếu do Crown xây dựng để đối chiếu nhanh <strong>các nhóm tài khoản và chỉ tiêu BCTC</strong> khi chuyển từ Chế độ theo Thông tư 200 sang Thông tư 99. Mỗi mã số cần đối chiếu với nguyên văn tại trang tài khoản/BCTC tương ứng trong thư viện.</p>
<p>Ví dụ liên kết: <a href="/ke-toan/che-do-ke-toan/tt99-2025/tai-khoan/111/">TK 111</a>, <a href="/ke-toan/che-do-ke-toan/tt99-2025/bctc/b01-dn/">B01-DN</a>, <a href="/ke-toan/che-do-ke-toan/tt99-2025/phu-luc-4/muc-2/">Phụ lục IV Mục 2</a>.</p>
<p><em>Lưu ý: Crown không thay thế việc đọc toàn văn Phụ lục và biểu mẫu khi thực hiện chuyển đổi hệ thống kế toán.</em></p></section>`;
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
  if (pageId === "ke-toan__che-do-ke-toan__tt99-2025__tai-khoan__111") {
    faq.push({
      q: "TK 111 phản ánh nội dung gì?",
      a: "Tài khoản 111 — Tiền mặt: xem mục Nguyên tắc và phương pháp kế toán trên trang nguyên văn TT99.",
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