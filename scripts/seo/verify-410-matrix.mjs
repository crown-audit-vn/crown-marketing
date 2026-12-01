#!/usr/bin/env node
/**
 * Build a URL matrix and compare local middleware+static status codes
 * against live production. Usage:
 *   node scripts/seo/verify-410-matrix.mjs
 *   node scripts/seo/verify-410-matrix.mjs --live-only
 */
import { existsSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { sites } from "../sites.mjs";
import { resolveLocaleRedirect } from "./locale-redirect.mjs";
import { REMOVED_SERVICE_SLUGS, resolveRemovedService } from "./removed-services.mjs";

const __dirname = dirname(fileURLToPath(import.meta.url));
const root = resolve(__dirname, "../..");
const UA = "Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)";
const liveOnly = process.argv.includes("--live-only");

function originFor(folder) {
  const site = sites.find((s) => s.folder === folder);
  return `https://${site.domain}`;
}

function staticStatus(folder, pathname) {
  const path = pathname === "/" ? "/" : pathname.replace(/\/+$/, "") || "/";
  const rel =
    path === "/"
      ? "index.html"
      : existsSync(join(root, "sites", folder, path, "index.html"))
        ? join(path, "index.html")
        : path.startsWith("/")
          ? path.slice(1)
          : path;
  const file = join(root, "sites", folder, rel);
  return existsSync(file) ? 200 : 404;
}

/**
 * Simulate Vercel trailingSlash:false, cleanUrls, then Edge Middleware.
 * @returns {{ status: number, location: string | null, source: string }}
 */
function localResolve(hostname, pathname, search = "") {
  // cleanUrls: /foo.html -> /foo
  if (/\.html$/i.test(pathname) && pathname !== "/index.html" && pathname !== "/vi/index.html") {
    const next = pathname.replace(/\.html$/i, "") || "/";
    const dest = resolveLocaleRedirect({ hostname, pathname: next, search });
    // Platform 308 first, like production cleanUrls.
    const loc = dest ? dest.location : next + (search || "");
    // If the only change is .html and search stays, return the cleaned path.
    const absHost = hostname.replace(/^www\./, hostname === "www.crown.com.vn" ? "www." : "");
    return { status: 308, location: loc, source: "cleanUrls" };
  }
  // trailingSlash: false
  if (pathname.length > 1 && pathname.endsWith("/")) {
    const next = pathname.replace(/\/+$/, "") || "/";
    return { status: 308, location: next + (search || ""), source: "trailingSlash" };
  }

  const redirect = resolveLocaleRedirect({ hostname, pathname, search });
  if (redirect) {
    return { status: 308, location: redirect.location, source: "middleware-308" };
  }
  const gone = resolveRemovedService({ hostname, pathname });
  if (gone) {
    return { status: 410, location: null, source: "middleware-410" };
  }
  const folder =
    hostname === "crown.com.vn" || hostname === "www.crown.com.vn"
      ? "www"
      : hostname.replace(/\.crown\.com\.vn$/, "").replace(/^www\./, "");
  return { status: staticStatus(folder, pathname), location: null, source: "static" };
}

function add(list, rec) {
  list.push(rec);
}

function buildMatrix() {
  /** @type {{ group: string, folder: string, host: string, path: string, search: string, expect?: number }[]} */
  const rows = [];

  // Removed service URLs
  for (const [folder, slugs] of Object.entries(REMOVED_SERVICE_SLUGS)) {
    const host = `${folder}.crown.com.vn`;
    for (const slug of slugs) {
      add(rows, { group: "removed", folder, host, path: `/services/${slug}`, search: "", expect: 410 });
      add(rows, { group: "removed", folder, host, path: `/vi/services/${slug}`, search: "", expect: 410 });
      add(rows, { group: "removed-slash", folder, host, path: `/services/${slug}/`, search: "", expect: 308 });
      add(rows, { group: "removed-query", folder, host, path: `/services/${slug}`, search: "?utm_source=gsc", expect: 410 });
    }
    // representative html / lang hops
    const sample = slugs[0];
    add(rows, { group: "removed-html", folder, host, path: `/services/${sample}.html`, search: "", expect: 308 });
    add(rows, { group: "removed-lang", folder, host, path: `/services/${sample}`, search: "?lang=vi", expect: 308 });
    add(rows, { group: "removed-en", folder, host, path: `/en/services/${sample}`, search: "", expect: 308 });
    add(rows, { group: "unknown-slug", folder, host, path: "/services/not-a-published-slug", search: "", expect: 404 });
  }

  // Sitemap + core pages
  const wwwPages = [
    "/", "/about", "/career", "/insights",
    "/insights/capital-construction-audit",
    "/insights/cit-finalization",
    "/insights/esg-green-finance",
    "/insights/fdi-financial-statement-audit",
    "/insights/fdi-tax-compliance",
    "/insights/financial-scenario-planning",
    "/insights/financial-statement-audit",
    "/insights/ma-due-diligence",
    "/insights/preparing-financial-records",
    "/insights/two-ring-defense-accounting",
    "/vi", "/vi/about", "/vi/career", "/vi/insights",
    "/vi/insights/capital-construction-audit",
    "/vi/insights/cit-finalization",
    "/vi/insights/esg-green-finance",
    "/vi/insights/fdi-financial-statement-audit",
    "/vi/insights/fdi-tax-compliance",
    "/vi/insights/financial-scenario-planning",
    "/vi/insights/financial-statement-audit",
    "/vi/insights/ma-due-diligence",
    "/vi/insights/preparing-financial-records",
    "/vi/insights/two-ring-defense-accounting",
  ];
  for (const path of wwwPages) {
    add(rows, { group: "sitemap-www", folder: "www", host: "crown.com.vn", path, search: "", expect: 200 });
  }
  for (const folder of ["audit", "acc", "tax", "esg", "cons", "fas", "up"]) {
    add(rows, { group: "sitemap-hub", folder, host: `${folder}.crown.com.vn`, path: "/", search: "", expect: 200 });
    add(rows, { group: "sitemap-hub", folder, host: `${folder}.crown.com.vn`, path: "/vi", search: "", expect: 200 });
  }

  // lang and /en, should stay single 308
  for (const folder of ["www", "audit", "tax", "up"]) {
    const host = folder === "www" ? "crown.com.vn" : `${folder}.crown.com.vn`;
    add(rows, { group: "lang", folder, host, path: "/", search: "?lang=en", expect: 308 });
    add(rows, { group: "lang", folder, host, path: "/", search: "?lang=vi", expect: 308 });
    add(rows, { group: "en-prefix", folder, host, path: "/en", search: "", expect: 308 });
  }
  add(rows, { group: "lang", folder: "www", host: "crown.com.vn", path: "/about", search: "?lang=vi", expect: 308 });
  add(rows, { group: "en-prefix", folder: "www", host: "crown.com.vn", path: "/en/about", search: "", expect: 308 });
  add(rows, { group: "www-host", folder: "www", host: "www.crown.com.vn", path: "/", search: "", expect: 308 });
  add(rows, { group: "www-legacy", folder: "www", host: "crown.com.vn", path: "/services/tax-advisory", search: "", expect: 308 });
  add(rows, { group: "www-legacy", folder: "www", host: "crown.com.vn", path: "/news", search: "", expect: 308 });
  add(rows, { group: "trailing", folder: "www", host: "crown.com.vn", path: "/vi/", search: "", expect: 308 });
  add(rows, { group: "trailing", folder: "audit", host: "audit.crown.com.vn", path: "/vi/", search: "", expect: 308 });

  // assets
  add(rows, { group: "asset", folder: "www", host: "crown.com.vn", path: "/assets/crown-logo-header.png", search: "", expect: 200 });
  add(rows, { group: "asset", folder: "audit", host: "audit.crown.com.vn", path: "/assets/crown-favicon.png", search: "", expect: 200 });
  add(rows, { group: "asset", folder: "up", host: "up.crown.com.vn", path: "/assets/crown-logo-header.png", search: "", expect: 200 });

  return rows;
}

async function liveStatus(url) {
  const res = await fetch(url, { method: "GET", redirect: "manual", headers: { "user-agent": UA } });
  return { status: res.status, location: res.headers.get("location") };
}

function absLocation(host, path, search, location) {
  if (!location) return null;
  if (location.startsWith("http://") || location.startsWith("https://")) return location;
  return `https://${host}${location}`;
}

async function main() {
  const rows = buildMatrix();
  let fail = 0;
  const diffs = [];
  console.log(`matrix size ${rows.length}`);

  for (const row of rows) {
    const local = localResolve(row.host, row.path, row.search);
    if (row.expect != null && local.status !== row.expect) {
      fail++;
      console.error(`LOCAL FAIL ${row.group} https://${row.host}${row.path}${row.search} got ${local.status} expected ${row.expect} (${local.source} ${local.location || ""})`);
    }
  }

  if (liveOnly || process.argv.includes("--vs-prod")) {
    console.log("fetching production for comparison...");
    for (const row of rows) {
      const url = `https://${row.host}${row.path}${row.search}`;
      try {
        const live = await liveStatus(url);
        const local = localResolve(row.host, row.path, row.search);
        const removedWillChange = row.group === "removed" || row.group === "removed-query";
        const expectedLive = removedWillChange ? 404 : local.status;
        // Before deploy, removed URLs are 404 on prod; after, 410.
        if (live.status !== expectedLive && live.status !== local.status) {
          // report unexpected differences
          diffs.push({ url, group: row.group, local: local.status, live: live.status, expectLive: expectedLive, locLive: live.location, locLocal: local.location });
        }
        row.live = live;
        row.local = local;
      } catch (err) {
        diffs.push({ url, error: String(err) });
      }
    }
    const unexpected = diffs;
    console.log(`vs-prod unexpected ${unexpected.length}`);
    for (const d of unexpected.slice(0, 40)) console.log(JSON.stringify(d));
  }

  if (fail) {
    console.error(`local failures: ${fail}`);
    process.exit(1);
  }
  console.log("local matrix PASS");
}

main();
