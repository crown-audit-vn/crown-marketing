#!/usr/bin/env node
/**
 * Generate Crown-authored Vietnamese summary JSON from catalog metadata.
 * Original text only — not extracted from IFRS Foundation publications.
 */
import { writeFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { allIfrsEntries } from "./ifrs-catalog.mjs";

const out = join(dirname(fileURLToPath(import.meta.url)), "..", "..", "data/library/sources/ifrs-batch-f/summaries.json");

function vasLine(entry) {
  if (!entry.vasHref) return `Việt Nam chưa có VAS riêng tương đương trực tiếp; doanh nghiệp áp dụng VAS liên quan theo từng giao dịch và ngành.`;
  return `Tham chiếu ${entry.vasLabel} trên Thư viện Crown: ${entry.vasHref}.`;
}

function build(entry) {
  const en = entry.nameEn;
  const vi = entry.nameVi;
  const code = entry.code;
  const vas = vasLine(entry);
  const rep = entry.superseded
    ? `${code} không còn áp dụng cho các báo cáo tài chính mới; chuẩn mực thay thế là ${entry.replacedByLabel}.`
    : entry.statusNote || "";

  return {
    sections: {
      mucTieu: [
        `Chuẩn mực ${code} — ${vi} (${en}) — thiết lập khung báo cáo cho các chủ thể áp dụng IFRS khi ghi nhận, đo lường và trình bày (cùng công bố thông tin liên quan) các giao dịch và hiện tượng kinh tế thuộc phạm vi chuẩn mực.`,
        `Mục tiêu của chuẩn mực là tăng tính so sánh và minh bạch giữa các báo cáo tài chính, đồng thời giảm khoảng trống diễn giải bằng cách gom các yêu cầu cốt lõi về nguyên tắc, bằng chứng đầu vào và cách trình bày.`,
      ],
      phamVi: [
        `${code} áp dụng cho các báo cáo tài chính được lập theo IFRS của những đơn vị nằm trong phạm vi chuẩn mực. Các giao dịch đặc thù ngoài phạm vi thường được xử lý tại chuẩn mực khác hoặc diễn giải liên quan (IFRIC/SIC).`,
        `Khi xác định phạm vi thực tế, đơn vị cần đọc định nghĩa thuật ngữ trong chuẩn mực, các ngoại lệ và tham chiếu chéo tới IFRS/IAS khác — đặc biệt các chuẩn mực về công cụ tài chính, thuê tài sản, doanh thu và hợp nhất.`,
      ],
      noiDung: {
        recognition: [
          `Về ghi nhận, ${code} quy định điều kiện ghi nhận tài sản, nợ phải trả, doanh thu, chi phí hoặc các khoản mục khác tùy chủ đề. Thời điểm ghi nhận thường gắn với việc đáp ứng tiêu chí kiểm soát lợi ích kinh tế, nghĩa vụ hiện tại hoặc hoàn thành nghĩa vụ thực hiện đối với khách hàng.`,
          `Các giao dịch liên quan (ví dụ thành phần hợp đồng, biến đổi tỷ giá, điều chỉnh giá trị hợp lý) phải được tách bạch để tránh ghi nhận trước hoặc trễ so với bản chất kinh tế.`,
        ],
        measurement: [
          `Đo lường ban đầu và sau ghi nhận theo ${code} có thể dựa trên giá gốc, giá trị hợp lý, giá trị hiện tại hoặc phương pháp chuyên biệt (tùy loại tài sản/nợ). Chuẩn mực IFRS thường mở rộng phạm vi đo lường giá trị hợp lý so với nhiều VAS.`,
          `Ước tính kế toán, chi phí đi vay vốn hóa, phân bổ và kiểm tra suy giảm giá trị là các chủ đề đo lường thường gặp. Đơn vị phải cập nhật ước tính khi có thông tin mới và trình bày thay đổi theo IAS 8/IFRS (cơ sở lập báo cáo tài chính).`,
        ],
        presentation: [
          `Trình bày trên báo cáo tài chính phải giúp người đọc phân biệt các khoản mục material và hiểu mối quan hệ giữa tài sản, nợ phải trả, doanh thu và chi phí. Từ năm tài chính bắt đầu từ hoặc sau 01/01/2027, nhiều yêu cầu trình bày và công bố trong BCTC chuyển sang IFRS 18.`,
          `${code} có thể yêu cầu trình bày riêng hoặc phân loại lại các khoản mục trong báo cáo kết quả, bảng cân đối hoặc thuyết minh (ví dụ tách dòng doanh thu, chi phí tài chính, thành phần tích lũy, hoặc khoản mục không lưu chuyển).`,
        ],
        disclosure: [
          `Công bố thông tin nhằm bổ sung cho các số liệu trên báo cáo: chính sách kế toán trọng yếu, phán đoán và rủi ro, phân tích nhạy cảm, bảng đối chiếu và thông tin theo địa lý/bộ phận khi có yêu cầu.`,
          `IFRS nhấn mạnh thuyết minh đủ chi tiết để người đọc đánh giá được ảnh hưởng của các khoản mục tài chính lớn hoặc phức tạp; đơn vị không được bù đắp bằng thông tin chung chung.`,
        ],
      },
      soSanhVas: [
        `${vas} IFRS/${code} thường chi tiết và theo hướng nguyên tắc hơn VAS; các khác biệt hay gặp gồm phạm vi áp dụng giá trị hợp lý, mức độ thuyết minh, xử lý biến động tỷ giá, công cụ phái sinh và các giao dịch phức tạp.`,
        `Doanh nghiệp Việt Nam áp dụng VAS vẫn có thể dùng trang tóm tắt này để định hướng chuẩn bị chuyển đổi hoặc đối chiếu báo cáo hợp nhất với công ty mẹ áp dụng IFRS, nhưng không thể thay thế việc đọc văn bản chuẩn mực chính thức.`,
        entry.vasHref
          ? `Khi cùng chủ đề, nên đối chiếu song song ${code} với ${entry.vasLabel} về ghi nhận doanh thu/chi phí, trình bày báo cáo và thuật ngữ (fair value, other comprehensive income, performance obligation…).`
          : `Chủ đề này ở Việt Nam có thể được điều chỉnh bằng chế độ kế toán, thông tư hướng dẫn hoặc chuẩn mực lân cận; cần phân tích cụ thể theo ngành.`,
      ],
      hieuLuc: [
        `Theo hồ sơ Drive (bản hợp nhất EU 2023/1803) và thông tin công bố của IFRS Foundation, ngày hiệu lực/chu kỳ áp dụng chính: ${entry.effectiveDate}. ${rep}`,
        `Đơn vị báo cáo theo lịch năm dương cần xem thêm hướng dẫn chuyển tiếp (transitional provisions) trong văn bản chuẩn mực gốc và các sửa đổi sau ngày ban hành.`,
      ],
      suaDoi: [
        `Các sửa đổi quan trọng gần đây trong hệ thống IFRS (ví dụ IFRS 15, IFRS 16, IFRS 9, IFRS 17, IFRS 18) có thể tác động gián tiếp tới cách đọc ${code}. Tóm tắt này không liệt kê từng đoạn sửa đổi — xem mục Amendments trên ifrs.org.`,
        `Quy định EU 2026/2706 (có trong thư mục Drive 2027) sửa IAS 21, IFRS 19 và IAS 29; nếu đơn vị áp dụng bản EU, cần theo dõi bản hợp nhất cập nhật sau 08/03/2026.`,
      ],
    },
  };
}

const data = {};
for (const entry of allIfrsEntries()) {
  data[entry.slug] = build(entry);
}

writeFileSync(out, JSON.stringify(data, null, 2) + "\n");
console.log("Wrote", out, Object.keys(data).length, "standards");