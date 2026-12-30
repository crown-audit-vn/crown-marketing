import { buildHeader, buildSearchDialog, buildFooter, buildAaPopover } from "./shell.mjs";
import { esc, escAttr } from "./escape.mjs";

const DOMAIN = "library.crown.com.vn";

export function render404Page() {
  const canon = `https://${DOMAIN}/`;
  const title = "Không tìm thấy trang | Thư viện Crown";
  const desc =
    "Trang không tồn tại trên Thư viện Crown. Tìm kiếm TT99, VAS, VSA, tài khoản và thuật ngữ.";
  const webPageLd = {
    "@context": "https://schema.org",
    "@type": "WebPage",
    name: title,
    inLanguage: "vi",
    url: canon,
  };
  return `<!DOCTYPE html>
<html lang="vi">
<head>
<meta charset="utf-8"/>
<meta name="viewport" content="width=device-width, initial-scale=1"/>
<title>${esc(title)}</title>
<meta name="description" content="${escAttr(desc)}"/>
<!-- crown-seo:start -->
<link rel="canonical" href="${escAttr(canon)}"/>
<link rel="alternate" hreflang="vi" href="${escAttr(canon)}"/>
<link rel="alternate" hreflang="x-default" href="${escAttr(canon)}"/>
<meta name="robots" content="noindex,follow"/>
<meta property="og:type" content="website"/>
<meta property="og:site_name" content="Thư viện Crown"/>
<meta property="og:locale" content="vi_VN"/>
<meta property="og:url" content="${escAttr(canon)}"/>
<meta property="og:title" content="${escAttr(title)}"/>
<meta property="og:description" content="${escAttr(desc)}"/>
<meta property="og:image" content="https://${DOMAIN}/assets/crown-og-share.jpg"/>
<meta property="og:image:width" content="1200"/>
<meta property="og:image:height" content="675"/>
<meta name="twitter:card" content="summary_large_image"/>
<meta name="twitter:title" content="${escAttr(title)}"/>
<meta name="twitter:description" content="${escAttr(desc)}"/>
<meta name="twitter:image" content="https://${DOMAIN}/assets/crown-og-share.jpg"/>
<script type="application/ld+json">${JSON.stringify(webPageLd)}</script>
<!-- crown-seo:end -->
<link href="/assets/crown-favicon.png" rel="icon" type="image/png"/>
<script src="/assets/runtime.js"></script>
<link href="https://fonts.googleapis.com/css2?family=Be+Vietnam+Pro:wght@400;500;600;700&amp;family=Inter:wght@400;500;600;700&amp;display=swap" rel="stylesheet"/>
<link rel="stylesheet" href="/assets/library.css"/>
</head>
<body data-tree="library" data-page="/404/">
<a class="skip" href="#main">Bỏ qua tới nội dung</a>
${buildHeader("/")}
<div class="shell no-rail">
<main class="main" id="main" tabindex="-1">
<section class="crown-block page-404">
<h1>Không tìm thấy trang</h1>
<p>Đường dẫn bạn mở không có trong Thư viện Crown. Dùng tìm kiếm hoặc chọn một trong các mục sau:</p>
<ul class="err-links">
<li><a href="/">Trang chủ Thư viện</a></li>
<li><a href="/ke-toan/che-do-ke-toan/tt99-2025/">Thông tư 99/2025/TT-BTC</a></li>
<li><a href="/ke-toan/chuan-muc-ke-toan/">Chuẩn mực kế toán (VAS)</a></li>
<li><a href="/kiem-toan/chuan-muc-kiem-toan/">Chuẩn mực kiểm toán (VSA)</a></li>
<li><a href="/ke-toan/thuat-ngu/">Thuật ngữ kế toán</a></li>
</ul>
<p><button type="button" class="btn-search-open" id="searchOpenBtn404">Mở tìm kiếm (Ctrl K)</button></p>
</section>
</main>
</div>
${buildAaPopover()}
${buildFooter()}
${buildSearchDialog()}
<script>window.CROWN_LIBRARY=window.CROWN_LIBRARY||{};</script>
<script defer src="/assets/glossary-boot.js"></script>
<script defer src="/assets/library-bridge.js"></script>
<script defer src="/assets/library.js"></script>
</body>
</html>`;
}