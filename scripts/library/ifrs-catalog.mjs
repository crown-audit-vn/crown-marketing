/**
 * IFRS batch F — catalog metadata (no IFRS Foundation verbatim text).
 */

export const IFRS_HUB = "/ifrs/";
export const IFRS_NOTICE =
  "Bản tóm tắt do Crown biên soạn, không thay thế chuẩn mực chính thức do IFRS Foundation ban hành.";

/** @typedef {{
 *  slug: string;
 *  code: string;
 *  nameEn: string;
 *  nameVi: string;
 *  driveFile: string;
 *  ifrsOrgPath: string;
 *  effectiveDate: string;
 *  status: "Hiện hành" | "Hết hiệu lực" | "Áp dụng từ 01/01/2027";
 *  statusNote?: string;
 *  vasHref?: string;
 *  vasLabel?: string;
 *  superseded?: boolean;
 *  replacedByHref?: string;
 *  replacedByLabel?: string;
 *  group: "IFRS" | "IAS" | "IFRIC" | "SIC";
 *  pack: "2026" | "2027";
 * }} IfrsEntry */

/** @type {IfrsEntry[]} */
export const IFRS_CATALOG = [
  // —— IFRS (bộ 2026) ——
  {
    slug: "ifrs-01",
    code: "IFRS 1",
    nameEn: "First-time Adoption of International Financial Reporting Standards",
    nameVi: "Lần đầu áp dụng IFRS",
    driveFile: "1. Áp dụng năm 2026/IFRS/IFRS 01 First-time Adoption of IFRS.pdf",
    ifrsOrgPath: "/issued-standards/list-of-standards/ifrs-1-first-time-adoption-of-international-financial-reporting-standards/",
    effectiveDate: "01/01/2004 (các phiên bản sửa đổi theo lịch IFRS)",
    status: "Hiện hành",
    group: "IFRS",
    pack: "2026",
  },
  {
    slug: "ifrs-02",
    code: "IFRS 2",
    nameEn: "Share-based Payment",
    nameVi: "Thanh toán bằng cổ phiếu",
    driveFile: "1. Áp dụng năm 2026/IFRS/IFRS 02 Share-based Payment.pdf",
    ifrsOrgPath: "/issued-standards/list-of-standards/ifrs-2-share-based-payment/",
    effectiveDate: "01/01/2005",
    status: "Hiện hành",
    vasHref: "/ke-toan/chuan-muc-ke-toan/",
    vasLabel: "Chưa có VAS tương đương riêng",
    group: "IFRS",
    pack: "2026",
  },
  {
    slug: "ifrs-03",
    code: "IFRS 3",
    nameEn: "Business Combinations",
    nameVi: "Hợp nhất kinh doanh",
    driveFile: "1. Áp dụng năm 2026/IFRS/IFRS 03 Business Combinations.pdf",
    ifrsOrgPath: "/issued-standards/list-of-standards/ifrs-3-business-combinations/",
    effectiveDate: "01/01/2010 (phiên bản hiện hành)",
    status: "Hiện hành",
    vasHref: "/ke-toan/chuan-muc-ke-toan/vas-11/",
    vasLabel: "VAS 11",
    group: "IFRS",
    pack: "2026",
  },
  {
    slug: "ifrs-05",
    code: "IFRS 5",
    nameEn: "Non-current Assets Held for Sale and Discontinued Operations",
    nameVi: "Tài sản không lưu chuyển giữ để bán và hoạt động ngừng kinh doanh",
    driveFile: "1. Áp dụng năm 2026/IFRS/IFRS 05 Non-current Assets Held for Sale and Discontinued Operations.pdf",
    ifrsOrgPath: "/issued-standards/list-of-standards/ifrs-5-non-current-assets-held-for-sale-and-discontinued-operations/",
    effectiveDate: "01/01/2005",
    status: "Hiện hành",
    group: "IFRS",
    pack: "2026",
  },
  {
    slug: "ifrs-06",
    code: "IFRS 6",
    nameEn: "Exploration for and Evaluation of Mineral Resources",
    nameVi: "Thăm dò và đánh giá khoáng sản",
    driveFile: "1. Áp dụng năm 2026/IFRS/IFRS 06 Exploration for and Evaluation of Mineral Resources.pdf",
    ifrsOrgPath: "/issued-standards/list-of-standards/ifrs-6-exploration-for-and-evaluation-of-mineral-resources/",
    effectiveDate: "01/01/2006",
    status: "Hiện hành",
    group: "IFRS",
    pack: "2026",
  },
  {
    slug: "ifrs-07",
    code: "IFRS 7",
    nameEn: "Financial Instruments: Disclosures",
    nameVi: "Công cụ tài chính: Công bố thông tin",
    driveFile: "1. Áp dụng năm 2026/IFRS/IFRS 07 Financial Instruments - Disclosures.pdf",
    ifrsOrgPath: "/issued-standards/list-of-standards/ifrs-7-financial-instruments-disclosures/",
    effectiveDate: "01/01/2007",
    status: "Hiện hành",
    vasHref: "/ke-toan/chuan-muc-ke-toan/thong-tu-210-2009-tt-btc/",
    vasLabel: "TT 210/2009 (một phần)",
    group: "IFRS",
    pack: "2026",
  },
  {
    slug: "ifrs-08",
    code: "IFRS 8",
    nameEn: "Operating Segments",
    nameVi: "Bộ phận hoạt động",
    driveFile: "1. Áp dụng năm 2026/IFRS/IFRS 08 Operating Segments.pdf",
    ifrsOrgPath: "/issued-standards/list-of-standards/ifrs-8-operating-segments/",
    effectiveDate: "01/01/2009",
    status: "Hiện hành",
    vasHref: "/ke-toan/chuan-muc-ke-toan/vas-28/",
    vasLabel: "VAS 28",
    group: "IFRS",
    pack: "2026",
  },
  {
    slug: "ifrs-09",
    code: "IFRS 9",
    nameEn: "Financial Instruments",
    nameVi: "Công cụ tài chính",
    driveFile: "1. Áp dụng năm 2026/IFRS/IFRS 09 Financial Instruments.pdf",
    ifrsOrgPath: "/issued-standards/list-of-standards/ifrs-9-financial-instruments/",
    effectiveDate: "01/01/2018",
    status: "Hiện hành",
    statusNote: "Thay thế IAS 39 về ghi nhận và đo lường",
    vasHref: "/ke-toan/chuan-muc-ke-toan/thong-tu-210-2009-tt-btc/",
    vasLabel: "TT 210/2009",
    group: "IFRS",
    pack: "2026",
  },
  {
    slug: "ifrs-10",
    code: "IFRS 10",
    nameEn: "Consolidated Financial Statements",
    nameVi: "Báo cáo tài chính hợp nhất",
    driveFile: "1. Áp dụng năm 2026/IFRS/IFRS 10 Consolidated Financial Statements.pdf",
    ifrsOrgPath: "/issued-standards/list-of-standards/ifrs-10-consolidated-financial-statements/",
    effectiveDate: "01/01/2013",
    status: "Hiện hành",
    vasHref: "/ke-toan/chuan-muc-ke-toan/vas-25/",
    vasLabel: "VAS 25",
    group: "IFRS",
    pack: "2026",
  },
  {
    slug: "ifrs-11",
    code: "IFRS 11",
    nameEn: "Joint Arrangements",
    nameVi: "Các thỏa thuận liên doanh",
    driveFile: "1. Áp dụng năm 2026/IFRS/IFRS 11 Joint Arrangements.pdf",
    ifrsOrgPath: "/issued-standards/list-of-standards/ifrs-11-joint-arrangements/",
    effectiveDate: "01/01/2013",
    status: "Hiện hành",
    vasHref: "/ke-toan/chuan-muc-ke-toan/vas-08/",
    vasLabel: "VAS 08",
    group: "IFRS",
    pack: "2026",
  },
  {
    slug: "ifrs-12",
    code: "IFRS 12",
    nameEn: "Disclosure of Interests in Other Entities",
    nameVi: "Công bố lợi ích tại các đơn vị khác",
    driveFile: "1. Áp dụng năm 2026/IFRS/IFRS 12 Disclosure of Interests in Other Entities.pdf",
    ifrsOrgPath: "/issued-standards/list-of-standards/ifrs-12-disclosure-of-interests-in-other-entities/",
    effectiveDate: "01/01/2013",
    status: "Hiện hành",
    vasHref: "/ke-toan/chuan-muc-ke-toan/vas-25/",
    vasLabel: "VAS 25 (một phần)",
    group: "IFRS",
    pack: "2026",
  },
  {
    slug: "ifrs-13",
    code: "IFRS 13",
    nameEn: "Fair Value Measurement",
    nameVi: "Đo lường giá trị hợp lý",
    driveFile: "1. Áp dụng năm 2026/IFRS/IFRS 13 Fair Value Measurement.pdf",
    ifrsOrgPath: "/issued-standards/list-of-standards/ifrs-13-fair-value-measurement/",
    effectiveDate: "01/01/2013",
    status: "Hiện hành",
    group: "IFRS",
    pack: "2026",
  },
  {
    slug: "ifrs-15",
    code: "IFRS 15",
    nameEn: "Revenue from Contracts with Customers",
    nameVi: "Doanh thu từ hợp đồng với khách hàng",
    driveFile: "1. Áp dụng năm 2026/IFRS/IFRS 15 Revenue from Contracts with Customers.pdf",
    ifrsOrgPath: "/issued-standards/list-of-standards/ifrs-15-revenue-from-contracts-with-customers/",
    effectiveDate: "01/01/2018",
    status: "Hiện hành",
    statusNote: "Thay thế IAS 18 và IAS 11",
    vasHref: "/ke-toan/chuan-muc-ke-toan/vas-14/",
    vasLabel: "VAS 14, VAS 15",
    group: "IFRS",
    pack: "2026",
  },
  {
    slug: "ifrs-16",
    code: "IFRS 16",
    nameEn: "Leases",
    nameVi: "Thuê tài sản",
    driveFile: "1. Áp dụng năm 2026/IFRS/IFRS 16 Leases.pdf",
    ifrsOrgPath: "/issued-standards/list-of-standards/ifrs-16-leases/",
    effectiveDate: "01/01/2019",
    status: "Hiện hành",
    statusNote: "Thay thế IAS 17",
    vasHref: "/ke-toan/chuan-muc-ke-toan/vas-06/",
    vasLabel: "VAS 06",
    group: "IFRS",
    pack: "2026",
  },
  {
    slug: "ifrs-17",
    code: "IFRS 17",
    nameEn: "Insurance Contracts",
    nameVi: "Hợp đồng bảo hiểm",
    driveFile: "1. Áp dụng năm 2026/IFRS/IFRS 17 Insurance Contracts.pdf",
    ifrsOrgPath: "/issued-standards/list-of-standards/ifrs-17-insurance-contracts/",
    effectiveDate: "01/01/2023",
    status: "Hiện hành",
    statusNote: "Thay thế IFRS 4",
    vasHref: "/ke-toan/chuan-muc-ke-toan/vas-19/",
    vasLabel: "VAS 19",
    group: "IFRS",
    pack: "2026",
  },
  // —— 2027 ——
  {
    slug: "ifrs-18",
    code: "IFRS 18",
    nameEn: "Presentation and Disclosure in Financial Statements",
    nameVi: "Trình bày và công bố trong báo cáo tài chính",
    driveFile: "2. Áp dụng từ 2027 (có IFRS 18)/IFRS 18 Presentation and Disclosure in Financial Statements.pdf",
    ifrsOrgPath: "/issued-standards/list-of-standards/ifrs-18-presentation-and-disclosure-in-financial-statements/",
    effectiveDate: "01/01/2027",
    status: "Áp dụng từ 01/01/2027",
    statusNote: "Thay thế các yêu cầu trình bày trong IAS 1",
    vasHref: "/ke-toan/chuan-muc-ke-toan/vas-21/",
    vasLabel: "VAS 21",
    group: "IFRS",
    pack: "2027",
  },
  {
    slug: "ias-08-basis",
    code: "IAS 8",
    nameEn: "Basis of Preparation of Financial Statements",
    nameVi: "Cơ sở lập báo cáo tài chính",
    driveFile: "2. Áp dụng từ 2027 (có IFRS 18)/IAS 8 Basis of Preparation of Financial Statements.pdf",
    ifrsOrgPath: "/issued-standards/list-of-standards/ias-8-accounting-policies-changes-in-accounting-estimates-and-errors/",
    effectiveDate: "01/01/2027 (tên mới khi áp dụng IFRS 18)",
    status: "Áp dụng từ 01/01/2027",
    statusNote: "Tiếp nối IAS 8 về chính sách kế toán, ước tính và sai sót",
    vasHref: "/ke-toan/chuan-muc-ke-toan/vas-29/",
    vasLabel: "VAS 29; IAS 8 (tên cũ)",
    group: "IAS",
    pack: "2027",
  },
];

// IAS 2026 — append in separate function for file size
export function iasCatalog2026() {
  const base = "1. Áp dụng năm 2026/IAS/";
  /** @type {Partial<IfrsEntry>[]} */
  const rows = [
    ["ias-01", "IAS 1", "Presentation of Financial Statements", "Trình bày báo cáo tài chính", "IAS 01 Presentation of Financial Statements.pdf", "/ke-toan/chuan-muc-ke-toan/vas-21/", "VAS 21", "01/01/2027 (phần trình bày → IFRS 18)"],
    ["ias-02", "IAS 2", "Inventories", "Hàng tồn kho", "IAS 02 Inventories.pdf", "/ke-toan/chuan-muc-ke-toan/vas-02/", "VAS 02", "01/01/2005"],
    ["ias-07", "IAS 7", "Statement of Cash Flows", "Báo cáo lưu chuyển tiền tệ", "IAS 07 Statement of Cash Flows.pdf", "/ke-toan/chuan-muc-ke-toan/vas-24/", "VAS 24", "01/01/1994"],
    ["ias-08", "IAS 8", "Accounting Policies, Changes in Accounting Estimates and Errors", "Chính sách kế toán, thay đổi ước tính và sai sót", "IAS 08 Accounting Policies, Changes in Accounting Estimates and Errors.pdf", "/ke-toan/chuan-muc-ke-toan/vas-29/", "VAS 29", "01/01/2005 (đến 31/12/2026; đổi tên từ 2027)"],
    ["ias-10", "IAS 10", "Events after the Reporting Period", "Sự kiện phát sinh sau ngày kết thúc kỳ báo cáo", "IAS 10 Events after the Reporting Period.pdf", "/ke-toan/chuan-muc-ke-toan/vas-23/", "VAS 23", "01/01/2005"],
    ["ias-12", "IAS 12", "Income Taxes", "Thuế thu nhập", "IAS 12 Income Taxes.pdf", "/ke-toan/chuan-muc-ke-toan/vas-17/", "VAS 17", "01/01/1998"],
    ["ias-16", "IAS 16", "Property, Plant and Equipment", "Tài sản cố định hữu hình", "IAS 16 Property, Plant and Equipment.pdf", "/ke-toan/chuan-muc-ke-toan/vas-03/", "VAS 03", "01/01/2005"],
    ["ias-19", "IAS 19", "Employee Benefits", "Phúc lợi nhân viên", "IAS 19 Employee Benefits.pdf", null, null, "01/01/2013"],
    ["ias-20", "IAS 20", "Government Grants and Disclosure of Government Assistance", "Trợ cấp của Nhà nước", "IAS 20 Government Grants and Disclosure of Government Assistance.pdf", null, null, "01/01/1984"],
    ["ias-21", "IAS 21", "The Effects of Changes in Foreign Exchange Rates", "Ảnh hưởng của thay đổi tỷ giá hối đoái", "IAS 21 The Effects of Changes in Foreign Exchange Rates.pdf", "/ke-toan/chuan-muc-ke-toan/vas-10/", "VAS 10", "01/01/2005"],
    ["ias-23", "IAS 23", "Borrowing Costs", "Chi phí đi vay", "IAS 23 Borrowing Costs.pdf", "/ke-toan/chuan-muc-ke-toan/vas-16/", "VAS 16", "01/01/2009"],
    ["ias-24", "IAS 24", "Related Party Disclosures", "Công bố các bên liên quan", "IAS 24 Related Party Disclosures.pdf", "/ke-toan/chuan-muc-ke-toan/vas-26/", "VAS 26", "01/01/1986"],
    ["ias-26", "IAS 26", "Accounting and Reporting by Retirement Benefit Plans", "Báo cáo của quỹ phúc lợi định cưỡng", "IAS 26 Accounting and Reporting by Retirement Benefit Plans.pdf", null, null, "01/01/1988"],
    ["ias-27", "IAS 27", "Separate Financial Statements", "Báo cáo tài chính riêng", "IAS 27 Separate Financial Statements.pdf", "/ke-toan/chuan-muc-ke-toan/vas-25/", "VAS 25 (một phần)", "01/01/2013"],
    ["ias-28", "IAS 28", "Investments in Associates and Joint Ventures", "Đầu tư vào công ty liên kết và liên doanh", "IAS 28 Investments in Associates and Joint Ventures.pdf", "/ke-toan/chuan-muc-ke-toan/vas-07/", "VAS 07", "01/01/2013"],
    ["ias-29", "IAS 29", "Financial Reporting in Hyperinflationary Economies", "Báo cáo tài chính trong nền kinh tế siêu lạm phát", "IAS 29 Financial Reporting in Hyperinflationary Economies.pdf", null, null, "01/01/1990"],
    ["ias-32", "IAS 32", "Financial Instruments: Presentation", "Công cụ tài chính: Trình bày", "IAS 32 Financial Instruments - Presentation.pdf", "/ke-toan/chuan-muc-ke-toan/thong-tu-210-2009-tt-btc/", "TT 210/2009", "01/01/2005"],
    ["ias-33", "IAS 33", "Earnings per Share", "Lãi cơ bản trên cổ phiếu", "IAS 33 Earnings per Share.pdf", "/ke-toan/chuan-muc-ke-toan/vas-30/", "VAS 30", "01/01/2005"],
    ["ias-34", "IAS 34", "Interim Financial Reporting", "Báo cáo tài chính giữa niên độ", "IAS 34 Interim Financial Reporting.pdf", "/ke-toan/chuan-muc-ke-toan/vas-27/", "VAS 27", "01/01/1999"],
    ["ias-36", "IAS 36", "Impairment of Assets", "Suy giảm giá trị tài sản", "IAS 36 Impairment of Assets.pdf", null, null, "01/01/2000"],
    ["ias-37", "IAS 37", "Provisions, Contingent Liabilities and Contingent Assets", "Dự phòng, nợ và tài sản tiềm tàng", "IAS 37 Provisions, Contingent Liabilities and Contingent Assets.pdf", "/ke-toan/chuan-muc-ke-toan/vas-18/", "VAS 18", "01/01/1999"],
    ["ias-38", "IAS 38", "Intangible Assets", "Tài sản cố định vô hình", "IAS 38 Intangible Assets.pdf", "/ke-toan/chuan-muc-ke-toan/vas-04/", "VAS 04", "01/01/2004"],
    [
      "ias-39",
      "IAS 39",
      "Financial Instruments: Recognition and Measurement",
      "Công cụ tài chính: Ghi nhận và đo lường",
      "IAS 39 Financial Instruments - Recognition and Measurement.pdf",
      "/ke-toan/chuan-muc-ke-toan/thong-tu-210-2009-tt-btc/",
      "TT 210/2009",
      "Đã hết hiệu lực (01/01/2018)",
      true,
      "/ifrs/ifrs-09/",
      "IFRS 9",
    ],
    ["ias-40", "IAS 40", "Investment Property", "Bất động sản đầu tư", "IAS 40 Investment Property.pdf", "/ke-toan/chuan-muc-ke-toan/vas-05/", "VAS 05", "01/01/2005"],
    ["ias-41", "IAS 41", "Agriculture", "Nông nghiệp", "IAS 41 Agriculture.pdf", null, null, "01/01/2003"],
  ];
  return rows.map((r) => {
    const superseded = r[8] === true;
    /** @type {IfrsEntry} */
    const e = {
      slug: r[0],
      code: r[1],
      nameEn: r[2],
      nameVi: r[3],
      driveFile: base + r[4],
      ifrsOrgPath: `/issued-standards/list-of-standards/${r[0].replace("-", "-")}/`,
      effectiveDate: r[7],
      status: superseded ? "Hết hiệu lực" : r[0] === "ias-01" ? "Áp dụng từ 01/01/2027" : "Hiện hành",
      statusNote: r[0] === "ias-01" ? "Yêu cầu trình bày chuyển sang IFRS 18 từ 01/01/2027" : undefined,
      vasHref: r[5] || undefined,
      vasLabel: r[6] || undefined,
      superseded,
      replacedByHref: superseded ? r[9] : r[0] === "ias-01" ? "/ifrs/ifrs-18/" : undefined,
      replacedByLabel: superseded ? r[10] : r[0] === "ias-01" ? "IFRS 18" : undefined,
      group: "IAS",
      pack: r[0] === "ias-08-basis" ? "2027" : "2026",
    };
    if (r[0] === "ias-08") {
      e.replacedByHref = "/ifrs/ias-08-basis/";
      e.replacedByLabel = "IAS 8 (Basis of Preparation, từ 2027)";
      e.statusNote = "Đổi tên khi áp dụng IFRS 18";
    }
    return e;
  });
}

export function ifricCatalog() {
  const base = "1. Áp dụng năm 2026/IFRIC và SIC/";
  const names = [
    ["ifric-01", "IFRIC 1", "Changes in Decommissioning, Restoration and Similar Liabilities"],
    ["ifric-02", "IFRIC 2", "Members' Shares in Cooperative Entities"],
    ["ifric-05", "IFRIC 5", "Rights to Interests arising from Decommissioning, Restoration and Environmental Rehabilitation Funds"],
    ["ifric-06", "IFRIC 6", "Liabilities arising from Participating in a Specific Market"],
    ["ifric-07", "IFRIC 7", "Applying the Restatement Approach under IAS 29"],
    ["ifric-10", "IFRIC 10", "Interim Financial Reporting and Impairment"],
    ["ifric-12", "IFRIC 12", "Service Concession Arrangements"],
    ["ifric-14", "IFRIC 14", "IAS 19 — The Limit on a Defined Benefit Asset"],
    ["ifric-16", "IFRIC 16", "Hedges of a Net Investment in a Foreign Operation"],
    ["ifric-17", "IFRIC 17", "Distributions of Non-cash Assets to Owners"],
    ["ifric-19", "IFRIC 19", "Extinguishing Financial Liabilities with Equity Instruments"],
    ["ifric-20", "IFRIC 20", "Stripping Costs in the Production Phase of a Surface Mine"],
    ["ifric-21", "IFRIC 21", "Levies"],
    ["ifric-22", "IFRIC 22", "Foreign Currency Transactions and Advance Consideration"],
    ["ifric-23", "IFRIC 23", "Uncertainty over Income Tax Treatments"],
  ];
  // Files use IFRIC 01, 02, 05... (no 03,04 in folder)
  const files = {
    "ifric-01": "IFRIC 01 Changes in Decommissioning, Restoration and Similar Liabilities.pdf",
    "ifric-02": "IFRIC 02 Members Shares in Cooperative Entities.pdf",
    "ifric-05": "IFRIC 05 Decommissioning, Restoration and Rehabilitation Funds.pdf",
    "ifric-06": "IFRIC 06 Liabilities from Participating in a Specific Market.pdf",
    "ifric-07": "IFRIC 07 Restatement Approach under IAS 29.pdf",
    "ifric-10": "IFRIC 10 Interim Financial Reporting and Impairment.pdf",
    "ifric-12": "IFRIC 12 Service Concession Arrangements.pdf",
    "ifric-14": "IFRIC 14 IAS 19 Limit on a Defined Benefit Asset.pdf",
    "ifric-16": "IFRIC 16 Hedges of a Net Investment in a Foreign Operation.pdf",
    "ifric-17": "IFRIC 17 Distributions of Non-cash Assets to Owners.pdf",
    "ifric-19": "IFRIC 19 Extinguishing Financial Liabilities with Equity Instruments.pdf",
    "ifric-20": "IFRIC 20 Stripping Costs in the Production Phase of a Surface Mine.pdf",
    "ifric-21": "IFRIC 21 Levies.pdf",
    "ifric-22": "IFRIC 22 Foreign Currency Transactions and Advance Consideration.pdf",
    "ifric-23": "IFRIC 23 Uncertainty over Income Tax Treatments.pdf",
  };
  return names.map(([slug, code, nameEn]) => ({
    slug,
    code,
    nameEn,
    nameVi: nameEn,
    driveFile: base + files[slug],
    ifrsOrgPath: "https://www.ifrs.org/issued-standards/ifric-interpretations/",
    effectiveDate: "Theo ngày ban hành từng diễn giải",
    status: "Hiện hành",
    group: "IFRIC",
    pack: "2026",
  }));
}

export function sicCatalog() {
  const base = "1. Áp dụng năm 2026/IFRIC và SIC/";
  const rows = [
    ["sic-07", "SIC 7", "Introduction of the Euro", "SIC 07 Introduction of the Euro.pdf"],
    ["sic-10", "SIC 10", "Government Assistance", "SIC 10 Government Assistance.pdf"],
    ["sic-25", "SIC 25", "Income Taxes — Changes in the Tax Status of an Entity", "SIC 25 Income Taxes - Changes in the Tax Status of an Entity.pdf"],
    ["sic-29", "SIC 29", "Service Concession Arrangements: Disclosures", "SIC 29 Service Concession Arrangements - Disclosures.pdf"],
    ["sic-32", "SIC 32", "Intangible Assets — Web Site Costs", "SIC 32 Intangible Assets - Web Site Costs.pdf"],
  ];
  return rows.map(([slug, code, nameEn, file]) => ({
    slug,
    code,
    nameEn,
    nameVi: nameEn,
    driveFile: base + file,
    ifrsOrgPath: "https://www.ifrs.org/issued-standards/sic-interpretations/",
    effectiveDate: "Theo ngày ban hành",
    status: "Hiện hành",
    group: "SIC",
    pack: "2026",
  }));
}

export function allIfrsEntries() {
  return [...IFRS_CATALOG, ...iasCatalog2026(), ...ifricCatalog(), ...sicCatalog()];
}

export const SKIPPED_DRIVE_FILES = [
  {
    file: "1. Áp dụng năm 2026/Trọn bộ IFRS IAS IFRIC SIC - bản EU 30.07.2025.pdf",
    reason: "Bản hợp nhất toàn bộ — chỉ đối chiếu, không đăng",
  },
  {
    file: "2. Áp dụng từ 2027 (có IFRS 18)/Trọn bộ IFRS IAS IFRIC SIC - bản EU 08.03.2026.pdf",
    reason: "Bản hợp nhất toàn bộ — chỉ đối chiếu, không đăng",
  },
  {
    file: "2. Áp dụng từ 2027 (có IFRS 18)/Sửa đổi IAS 21 IFRS 19 IAS 29 - EU 2026-2706.pdf",
    reason: "Quy định EU sửa đổi (2026/2706) — không phải chuẩn mực đơn lẻ; ghi nhận trong mục sửa đổi từng chuẩn mực",
  },
];