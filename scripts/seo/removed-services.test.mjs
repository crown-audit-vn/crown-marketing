#!/usr/bin/env node
import { resolveLocaleRedirect } from "./locale-redirect.mjs";
import {
  REMOVED_SERVICE_SLUGS,
  resolveRemovedService,
  gonePageHtml,
} from "./removed-services.mjs";

/** @type {string[]} */
const fails = [];

function eq(name, got, expected) {
  if (got !== expected) {
    fails.push(`${name}: got ${JSON.stringify(got)}, expected ${JSON.stringify(expected)}`);
  }
}

function gone(hostname, pathname) {
  return resolveRemovedService({ hostname, pathname });
}

const audit = "audit.crown.com.vn";
const acc = "acc.crown.com.vn";
const tax = "tax.crown.com.vn";
const www = "crown.com.vn";
const wwwHost = "www.crown.com.vn";

eq("known audit slug en", gone(audit, "/services/special-purpose-audit")?.slug, "special-purpose-audit");
eq("known audit slug lang", gone(audit, "/services/special-purpose-audit")?.lang, "en");
eq("known audit slug home", gone(audit, "/services/special-purpose-audit")?.homeHref, "/");
eq("known audit vi", gone(audit, "/vi/services/special-purpose-audit")?.lang, "vi");
eq("known audit vi home", gone(audit, "/vi/services/special-purpose-audit")?.homeHref, "/vi");
eq("trailing slash", gone(audit, "/services/special-purpose-audit/")?.slug, "special-purpose-audit");
eq("vi trailing slash", gone(audit, "/vi/services/special-purpose-audit/")?.slug, "special-purpose-audit");
eq("html suffix", gone(audit, "/services/special-purpose-audit.html")?.slug, "special-purpose-audit");
eq("vi html suffix", gone(audit, "/vi/services/special-purpose-audit.html")?.lang, "vi");
eq("query ignored by matcher", gone(audit, "/services/special-purpose-audit")?.folder, "audit");
eq("unknown slug", gone(audit, "/services/not-a-real-page"), null);
eq("prefix only", gone(audit, "/services"), null);
eq("vi prefix only", gone(audit, "/vi/services"), null);
eq("extra path", gone(audit, "/services/special-purpose-audit/extra"), null);
eq("home not gone", gone(audit, "/"), null);
eq("vi home not gone", gone(audit, "/vi"), null);
eq("www legacy accounting not gone", gone(www, "/services/accounting"), null);
eq("www host not gone", gone(wwwHost, "/services/accounting"), null);
eq("www unknown not gone", gone(www, "/services/special-purpose-audit"), null);
eq("acc known", gone(acc, "/services/crown-support-intelligence")?.folder, "acc");
eq("tax known", gone(tax, "/vi/services/transfer-pricing")?.slug, "transfer-pricing");
eq("up known", gone("up.crown.com.vn", "/services/capabilities")?.slug, "capabilities");
eq("www.audit alias", gone("www.audit.crown.com.vn", "/services/board-oversight")?.folder, "audit");

// Locale /en and ?lang= still resolve as a single 308 and take precedence.
eq(
  "lang=vi still 308 before 410",
  resolveLocaleRedirect({ hostname: audit, pathname: "/services/special-purpose-audit", search: "?lang=vi" })?.location,
  "/vi/services/special-purpose-audit"
);
eq(
  "lang=en still 308 before 410",
  resolveLocaleRedirect({ hostname: audit, pathname: "/vi/services/special-purpose-audit", search: "?lang=en" })?.location,
  "/services/special-purpose-audit"
);
eq(
  "/en still 308 before 410",
  resolveLocaleRedirect({ hostname: audit, pathname: "/en/services/special-purpose-audit", search: "" })?.location,
  "/services/special-purpose-audit"
);
eq(
  "utm preserved on lang hop",
  resolveLocaleRedirect({
    hostname: audit,
    pathname: "/services/special-purpose-audit",
    search: "?lang=vi&utm_source=gsc",
  })?.location,
  "/vi/services/special-purpose-audit?utm_source=gsc"
);
eq(
  "www legacy still not 410 and still 308",
  resolveLocaleRedirect({ hostname: www, pathname: "/services/tax-advisory", search: "?lang=vi" })?.location,
  "https://tax.crown.com.vn/vi"
);
eq("existing lang tests not shadowed", resolveLocaleRedirect({ hostname: audit, pathname: "/", search: "?lang=vi" })?.location, "/vi");
eq("existing /en tests not shadowed", resolveLocaleRedirect({ hostname: audit, pathname: "/en", search: "" })?.location, "/");

const htmlEn = gonePageHtml({ lang: "en", homeHref: "/", siteName: "Crown Audit" });
const htmlVi = gonePageHtml({ lang: "vi", homeHref: "/vi", siteName: "Crown Audit" });
eq("en html lang", htmlEn.includes('lang="en"'), true);
eq("vi html lang", htmlVi.includes('lang="vi"'), true);
eq("en noindex meta", htmlEn.includes('noindex'), true);
eq("en has home link", htmlEn.includes('href="/"'), true);
eq("vi has home link", htmlVi.includes('href="/vi"'), true);
eq("vi copy", htmlVi.includes("Trang này đã được gỡ"), true);
eq("en copy", htmlEn.includes("This page has been removed"), true);

let slugCount = 0;
for (const [folder, slugs] of Object.entries(REMOVED_SERVICE_SLUGS)) {
  const unique = new Set(slugs);
  eq(`${folder} unique slugs`, unique.size, slugs.length);
  slugCount += slugs.length;
  for (const slug of slugs) {
    const host = `${folder}.crown.com.vn`;
    eq(`${folder} ${slug} en`, Boolean(gone(host, `/services/${slug}`)), true);
    eq(`${folder} ${slug} vi`, gone(host, `/vi/services/${slug}`)?.lang, "vi");
  }
}
eq("www not in allowlist", Object.prototype.hasOwnProperty.call(REMOVED_SERVICE_SLUGS, "www"), false);
eq("total published slugs", slugCount, 40);

if (fails.length) {
  console.error(fails.join("\n"));
  process.exit(1);
}
console.log("removed-services tests PASS");
