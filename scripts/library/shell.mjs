import { esc, escAttr } from "./escape.mjs";
import { icon } from "./icon.mjs";
import { formatIsoDateVi } from "./page-enhance.mjs";

export function buildHeader(pagePath) {
  const keOn = pagePath.startsWith("/ke-toan");
  const ktOn = pagePath.startsWith("/kiem-toan");
  const gdlkOn = pagePath.startsWith("/giao-dich-lien-ket");
  return `<header class="top">
  <div class="top-in">
    <button type="button" class="iconbtn menu-btn" aria-label="Mở cây thư viện" aria-controls="tree" aria-expanded="false">${icon("i-menu")}</button>
    <a class="brand" href="/"><img src="/assets/crown-logo-header.png" alt="Crown" width="26" height="26"><span>Thư viện Crown</span></a>
    <div class="library-picker" data-ui data-glossary>
      <button type="button" class="libbtn iconbtn" aria-expanded="false" aria-controls="library-pop">
        ${icon("i-lib")} Thư viện ${icon("i-chev")}
      </button>
      <nav class="mega" id="library-pop" aria-label="Các lĩnh vực trong thư viện" hidden>
        <div class="mega-cols">
          <section class="mega-field${keOn ? " on" : ""}">
            <h2><span class="ic">${icon("i-book")}</span><a href="/ke-toan/"${keOn ? ' aria-current="true"' : ""}>Kế toán</a></h2>
            <p>Luật, chế độ và chuẩn mực kế toán</p>
            <ul>
              <li><a href="/ke-toan/thuat-ngu/">Thuật ngữ</a></li>
              <li class="soon">Luật Kế toán 88/2015/QH13 <small>sắp có</small></li>
              <li><a href="/ke-toan/che-do-ke-toan/">Chế độ kế toán</a></li>
              <li><a href="/ke-toan/che-do-ke-toan/tt99-2025/">Thông tư 99/2025/TT-BTC</a></li>
              <li class="soon">Thông tư 200/2014/TT-BTC <small>sắp có</small></li>
              <li class="soon">Chế độ kế toán DNNVV <small>sắp có</small></li>
              <li><a href="/ke-toan/chuan-muc-ke-toan/">Chuẩn mực kế toán (VAS) <small>27 chuẩn mực</small></a></li>
            </ul>
          </section>
          <section class="mega-field${ktOn ? " on" : ""}">
            <h2><span class="ic">${icon("i-audit")}</span><a href="/kiem-toan/">Kiểm toán</a></h2>
            <p>Luật kiểm toán độc lập, chuẩn mực kiểm toán</p>
            <ul>
              <li><a href="/kiem-toan/thuat-ngu/">Thuật ngữ</a></li>
              <li class="soon">Luật Kiểm toán độc lập <small>sắp có</small></li>
              <li><a href="/kiem-toan/chuan-muc-kiem-toan/">Chuẩn mực kiểm toán (VSA) <small>47 chuẩn mực</small></a></li>
              <li><a href="/kiem-toan/chuan-muc-khac/">Chuẩn mực khác <small>9 chuẩn mực</small></a></li>
            </ul>
          </section>
          <section class="mega-field${gdlkOn ? " on" : ""}">
            <h2><span class="ic">${icon("i-swap")}</span><a href="/giao-dich-lien-ket/">Giao dịch liên kết</a></h2>
            <p>Quy định về xác định giá giao dịch liên kết</p>
            <ul>
              <li class="soon">Nghị định, thông tư hướng dẫn <small>sắp có</small></li>
              <li class="soon">Hồ sơ xác định giá <small>sắp có</small></li>
            </ul>
          </section>
        </div>
        <div class="mega-foot"><a href="https://crown.com.vn/" rel="noopener noreferrer">Hệ sinh thái Crown ›</a></div>
      </nav>
    </div>
    <button type="button" class="iconbtn search-mobile-btn" id="searchOpenBtn" aria-label="Mở tìm kiếm" aria-haspopup="dialog" aria-controls="kvn-search-dialog">${icon("i-search")}</button>
    <label class="search" data-ui id="searchTrigger">${icon("i-search")}<input type="search" placeholder="Tìm văn bản, Điều, số TK, mã số…" aria-label="Mở tìm kiếm" aria-haspopup="dialog" aria-controls="kvn-search-dialog" readonly tabindex="0"><kbd>Ctrl K · /</kbd></label>
    <button type="button" class="iconbtn aa" id="aa-btn" aria-haspopup="dialog" aria-expanded="false" aria-controls="aa-pop" title="Cỡ chữ, kiểu chữ, nền">Aa</button>
  </div>
</header>`;
}

export function buildAaPopover() {
  return `<div class="aa-pop" id="aa-pop" role="dialog" aria-label="Tùy chọn đọc" hidden>
  <p class="aa-h">Đọc thoải mái</p>
  <div class="aa-grp"><span>Cỡ chữ</span>
    <button type="button" data-fs="sm">A−</button>
    <button type="button" data-fs="" class="on">A</button>
    <button type="button" data-fs="lg">A+</button>
  </div>
  <div class="aa-grp"><span>Kiểu</span>
    <button type="button" data-font="sans" class="on">Sans</button>
    <button type="button" data-font="serif">Serif</button>
  </div>
  <div class="aa-grp"><span>Nền</span>
    <button type="button" data-bg="" class="on">Sáng</button>
    <button type="button" data-bg="ivory">Sepia</button>
    <button type="button" data-bg="dark">Tối</button>
  </div>
</div>`;
}

function footOffice(title, address, phone, tel) {
  return `<address class="crown-foot-col">
    <h2 class="crown-foot-h">${esc(title)}</h2>
    <p class="crown-foot-line">${icon("i-pin")}<span>${esc(address)}</span></p>
    <p class="crown-foot-line">${icon("i-phone")}<a href="${escAttr(tel)}">${esc(phone)}</a></p>
  </address>`;
}

export function buildFooter() {
  const y = new Date().getFullYear();
  return `<footer class="foot crown-foot">
  <div class="crown-foot-in">
    <div class="crown-foot-grid">
      <div class="crown-foot-col crown-foot-brand">
        <a class="crown-foot-logo" href="/">
          <img src="/assets/crown-logo-header.png" alt="" width="40" height="40" decoding="async">
          <span class="crown-foot-name">Thư viện Crown</span>
        </a>
        <p class="crown-foot-tag">Thư viện pháp luật kế toán &amp; kiểm toán — nguyên văn từ nguồn cơ quan ban hành.</p>
        <p class="crown-foot-line">${icon("i-mail")}<a href="mailto:info@crown.com.vn">info@crown.com.vn</a></p>
      </div>
      ${footOffice(
        "Trụ sở chính",
        "Số 7, ngõ 699 Trương Định, Phường Hoàng Mai, TP. Hà Nội",
        "0904 501 512",
        "tel:+84904501512",
      )}
      ${footOffice(
        "Văn phòng Hà Nội",
        "Tầng 7, VIC Building, 18 Ngụy Như Kon Tum, Phường Thanh Xuân, TP. Hà Nội",
        "0559 468 888",
        "tel:+84559468888",
      )}
      ${footOffice(
        "Văn phòng TP. Hồ Chí Minh",
        "13 Đường N2, KDC Jamona Golden Silk, 16/9 Bùi Văn Ba, Khu phố 10, Phường Tân Thuận, TP. Hồ Chí Minh",
        "0948 737 868",
        "tel:+84948737868",
      )}
      <nav class="crown-foot-col crown-foot-svc" aria-label="Dịch vụ Crown">
        <h2 class="crown-foot-h">Dịch vụ</h2>
        <ul class="crown-foot-svc-list">
          <li><a href="https://audit.crown.com.vn/" rel="noopener noreferrer">Crown Audit</a></li>
          <li><a href="https://acc.crown.com.vn/" rel="noopener noreferrer">Crown Accounting</a></li>
          <li><a href="https://tax.crown.com.vn/" rel="noopener noreferrer">Crown Tax</a></li>
        </ul>
      </nav>
    </div>
    <div class="crown-foot-bar">
      <p class="crown-foot-copy">© ${y} Crown Audit and Advisory Co., Ltd.</p>
      <nav class="crown-foot-legal" aria-label="Pháp lý">
        <a href="/dieu-khoan-su-dung/">Điều khoản sử dụng</a>
        <a href="/chinh-sach-quyen-rieng-tu/">Chính sách quyền riêng tư</a>
        <a href="https://crown.com.vn/" rel="noopener noreferrer">crown.com.vn</a>
      </nav>
    </div>
  </div>
</footer>`;
}

export function buildSearchDialog() {
  return `<dialog class="search-dlg" id="kvn-search-dialog" aria-label="Tìm kiếm thư viện">
  <div class="search-dlg-in">
    <div class="search-dlg-head">
      <label class="search-field" for="searchInput">${icon("i-search")}<span class="sr-only">Tìm kiếm</span>
        <input type="search" id="searchInput" placeholder="Tìm TT99, tài khoản, VAS, mã BCTC, thuật ngữ…" autocomplete="off" spellcheck="false"/>
      </label>
      <button type="button" class="search-clear-btn" id="searchClearBtn" hidden aria-label="Xóa từ khóa">${icon("i-x")}</button>
    </div>
    <div class="search-results" id="searchResults" role="presentation"></div>
    <div class="search-dlg-foot" aria-hidden="true">
      <span class="search-kbd-hint"><kbd class="search-kbd">↵</kbd> chọn</span>
      <span class="search-kbd-hint"><kbd class="search-kbd">↑</kbd><kbd class="search-kbd">↓</kbd> di chuyển</span>
      <span class="search-kbd-hint"><kbd class="search-kbd">esc</kbd> đóng</span>
    </div>
  </div>
</dialog>`;
}

/**
 * @param {{ titles: string[], paths: string[] }} bc
 * @param {object} page
 */
export function buildLocbar(bc, page, withTocBtn = false) {
  const md = page.metadata;
  const status = md?.status || (page.docType === "legal_full" ? "Còn hiệu lực" : "");
  const chips = [];
  if (status && !shellNoRailPage(page.path)) chips.push(`<span class="tag ok"><span class="dot" aria-hidden="true"></span>${esc(status)}</span>`);
  const steps = bc.paths
    .slice(0, -1)
    .map((p, i) => `<span class="crumb-step">${icon("i-sep")}<a href="${escAttr(p)}">${esc(bc.titles[i])}</a></span>`)
    .join("");
  const last = bc.titles[bc.titles.length - 1];
  const infoDl = md
    ? `<dl>${[
        md.documentNumber && ["Số hiệu", md.documentNumber],
        md.documentType && ["Loại", md.documentType],
        md.issuingAuthority && ["Cơ quan", md.issuingAuthority],
        md.issueDate && ["Ban hành", formatIsoDateVi(md.issueDate)],
        md.effectiveDate && ["Hiệu lực", formatIsoDateVi(md.effectiveDate)],
        md.status && ["Tình trạng", md.status],
      ]
        .filter(Boolean)
        .map(([k, v]) => `<dt>${esc(k)}</dt><dd>${esc(v)}</dd>`)
        .join("")}</dl>`
    : "";
  return `<div class="locbar">
  <nav class="crumb crumb-mobile" aria-label="Đường dẫn">
    <a class="crumb-home" href="/" aria-label="Thư viện">${icon("i-home")}</a>
    <span class="crumb-toggle">${icon("i-sep")}<button type="button" class="more" aria-label="Hiện đủ đường dẫn" aria-expanded="false" aria-controls="crumb-middle">…</button></span>
    <span class="crumb-middle" id="crumb-middle">${steps}</span>
    <span class="crumb-step">${icon("i-sep")}<span aria-current="page">${esc(last)}</span></span>
  </nav>
  <div class="doc-status">${chips.join("")}
    ${withTocBtn ? `<button type="button" class="iconbtn toc-locbar-btn toc-btn" data-drawer="toc" aria-label="Mục lục trang" aria-controls="pageTocRail" hidden>${icon("i-list")} Mục lục</button>` : ""}
    ${infoDl ? `<div class="info-picker" data-ui><button type="button" class="infobtn" aria-label="Thông tin văn bản" aria-expanded="false" aria-controls="info-pop">${icon("i-info")}</button><div class="infopop" id="info-pop" role="region" aria-label="Thông tin văn bản" hidden>${infoDl}</div></div>` : ""}
  </div>
</div>`;
}

function shellNoRailPage(path) {
  return (
    path === "/" ||
    ["/ke-toan/", "/kiem-toan/", "/giao-dich-lien-ket/", "/ke-toan/che-do-ke-toan/"].includes(path) ||
    path.startsWith("/ke-toan/che-do-ke-toan/tt99-2025/bctc/")
  );
}

export function buildRail(tocHtml, extraHtml = "") {
  if (!tocHtml && !extraHtml) return "";
  return `<aside class="rail" id="pageTocRail" aria-label="Mục lục trang">
  <nav class="ontoc" id="onPageToc" aria-label="Trên trang này">${tocHtml || '<p class="muted">—</p>'}</nav>
  ${extraHtml}
</aside>`;
}