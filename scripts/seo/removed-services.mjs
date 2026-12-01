/**
 * Exact allowlist of service slugs that were published on the hub sites
 * and later removed in 0b1e5cb. Taken from the 7b2254e / 11fdd72 (and
 * 4c14b96) sitemaps. www never published /services/* content pages;
 * its legacy /services/* paths still 308 to the hubs.
 *
 * Only these slugs return HTTP 410. An unknown /services/path stays a
 * normal 404 so a future real service page is not silently killed.
 */
import { normalizePath } from "./locale-path.mjs";

/** @type {Record<string, string[]>} */
export const REMOVED_SERVICE_SLUGS = {
  audit: [
    "board-oversight",
    "compliance-audit",
    "financial-statement-audit",
    "outsourced-internal-audit",
    "partner-assessment",
    "performance-audit",
    "review-and-aup",
    "special-purpose-audit",
  ],
  acc: [
    "accounting-system-setup",
    "competency-assessment",
    "crown-support-intelligence",
    "financial-controller",
    "management-accounting",
    "outsourced-accounting-payroll",
    "system-standardization",
  ],
  tax: [
    "fdi-tax-procedures",
    "ma-tax-advisory",
    "tax-representation",
    "tax-risk-review",
    "transfer-pricing",
    "vat-refunds",
  ],
  esg: [
    "cbam-compliance",
    "esg-strategy",
    "ghg-inventory",
    "green-factory",
    "sustainability-assurance",
    "sustainability-reporting",
  ],
  cons: ["budget-risk-control", "settlement-audit", "stalled-project-legal"],
  fas: [
    "business-valuation",
    "financial-due-diligence",
    "financial-planning-funding",
    "financial-restructuring",
    "ma-advisory",
    "virtual-cfo",
  ],
  up: ["capabilities", "four-stages", "three-systems", "who-it-is-for"],
};

/** @type {Record<string, string>} */
export const SITE_DISPLAY_NAME = {
  audit: "Crown Audit",
  acc: "Crown Accounting",
  tax: "Crown Tax",
  esg: "Crown ESG",
  cons: "Crown Construction",
  fas: "Crown FAS",
  up: "Crown Up",
};

/** @type {Record<string, string>} */
export const HOST_TO_FOLDER = {
  "audit.crown.com.vn": "audit",
  "acc.crown.com.vn": "acc",
  "tax.crown.com.vn": "tax",
  "esg.crown.com.vn": "esg",
  "cons.crown.com.vn": "cons",
  "fas.crown.com.vn": "fas",
  "up.crown.com.vn": "up",
  "crown.com.vn": "www",
  "www.crown.com.vn": "www",
};

/**
 * @param {string} hostname
 * @returns {string | null}
 */
export function folderFromHost(hostname) {
  const host = String(hostname || "")
    .replace(/:\d+$/, "")
    .toLowerCase();
  if (HOST_TO_FOLDER[host]) return HOST_TO_FOLDER[host];
  const bare = host.startsWith("www.") ? host.slice(4) : host;
  return HOST_TO_FOLDER[bare] || null;
}

/**
 * Strip trailing slash and an optional .html suffix for gone-slug matching only.
 * @param {string} pathname
 */
export function normalizeGonePath(pathname) {
  let p = normalizePath(pathname);
  if (p.toLowerCase().endsWith(".html")) {
    p = p.slice(0, -5);
    if (p === "") p = "/";
  }
  return p;
}

/**
 * @param {{ hostname?: string, pathname: string }} req
 * @returns {{ folder: string, slug: string, lang: "en" | "vi", homeHref: string, siteName: string } | null}
 */
export function resolveRemovedService(req) {
  const folder = folderFromHost(req.hostname || "");
  if (!folder || folder === "www") return null;
  const slugs = REMOVED_SERVICE_SLUGS[folder];
  if (!slugs) return null;

  const path = normalizeGonePath(req.pathname || "/");
  let lang = "en";
  let logical = path;
  if (path === "/vi" || path.startsWith("/vi/")) {
    lang = "vi";
    logical = path === "/vi" ? "/" : path.slice(3);
  } else if (path === "/en" || path.startsWith("/en/")) {
    // /en/services/* should 308 first via locale-redirect; this is a fallback
    // if that hop is skipped.
    logical = path === "/en" ? "/" : path.slice(3);
  }

  const match = logical.match(/^\/services\/([^/]+)$/);
  if (!match) return null;
  const slug = match[1];
  if (!slugs.includes(slug)) return null;

  return {
    folder,
    slug,
    lang,
    homeHref: lang === "vi" ? "/vi" : "/",
    siteName: SITE_DISPLAY_NAME[folder] || "Crown",
  };
}

/**
 * @param {{ lang: "en" | "vi", homeHref: string, siteName: string }} gone
 */
export function gonePageHtml(gone) {
  const lang = gone.lang === "vi" ? "vi" : "en";
  const siteName = gone.siteName;
  const homeHref = gone.homeHref === "/vi" ? "/vi" : "/";
  const title =
    lang === "vi" ? `Trang đã được gỡ | ${siteName}` : `Page removed | ${siteName}`;
  const heading = lang === "vi" ? "Trang này đã được gỡ" : "This page has been removed";
  const body =
    lang === "vi"
      ? `Trang bạn tìm không còn được đăng. Bạn có thể tiếp tục tại trang chủ ${siteName}.`
      : `The page you requested is no longer published. You can continue on the ${siteName} home page.`;
  const cta = lang === "vi" ? "Về trang chủ" : "Back to home";
  const logoAlt = siteName;

  return `<!DOCTYPE html>
<html lang="${lang}">
<head>
<meta charset="utf-8"/>
<meta name="viewport" content="width=device-width, initial-scale=1.0"/>
<meta name="robots" content="noindex,nofollow"/>
<title>${escapeHtml(title)}</title>
<link href="/assets/crown-favicon.png" rel="icon" type="image/png"/>
<link href="https://fonts.googleapis.com" rel="preconnect"/>
<link href="https://fonts.gstatic.com" rel="preconnect" crossorigin/>
<link href="https://fonts.googleapis.com/css2?family=Playfair+Display:wght@600;700&family=Inter:wght@400;500;600&display=swap" rel="stylesheet"/>
<style>
  :root { --ink:#141414; --muted:#5c615e; --green:#1e4e30; --green-2:#2f8c55; --bg:#f7f4ef; --card:#fff; }
  * { box-sizing:border-box; }
  html,body { margin:0; padding:0; background:var(--bg); color:var(--ink); }
  body { font-family: Inter, system-ui, sans-serif; min-height:100vh; display:flex; flex-direction:column; }
  header { padding:22px 28px; }
  header img { height:36px; width:auto; display:block; }
  main { flex:1; display:flex; align-items:center; justify-content:center; padding:24px; }
  .card { background:var(--card); max-width:640px; width:100%; padding:48px 40px; border-radius:18px;
    box-shadow:0 16px 40px rgba(20,40,28,.08); }
  .kicker { letter-spacing:.16em; text-transform:uppercase; font-size:12px; font-weight:600; color:var(--green-2); margin:0 0 14px; }
  h1 { font-family:"Playfair Display", Georgia, serif; font-weight:700; font-size:clamp(28px,4vw,40px);
    line-height:1.2; margin:0 0 16px; color:var(--green); }
  p { margin:0 0 28px; font-size:17px; line-height:1.65; color:var(--muted); }
  .btn { display:inline-block; background:var(--green); color:#fff; text-decoration:none; font-weight:600;
    font-size:15px; padding:12px 22px; border-radius:999px; }
  .btn:hover { background:var(--green-2); }
</style>
</head>
<body>
  <header>
    <a href="${homeHref}"><img src="/assets/crown-logo-header.png" alt="${escapeHtml(logoAlt)}" width="140" height="36"/></a>
  </header>
  <main>
    <div class="card">
      <p class="kicker">410</p>
      <h1>${escapeHtml(heading)}</h1>
      <p>${escapeHtml(body)}</p>
      <a class="btn" href="${homeHref}">${escapeHtml(cta)}</a>
    </div>
  </main>
</body>
</html>
`;
}

/**
 * @param {string} value
 */
function escapeHtml(value) {
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}
