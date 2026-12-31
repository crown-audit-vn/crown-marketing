import { esc, escAttr, supersededBanner } from "./legal-import-common.mjs";
import { IFRS_NOTICE } from "./ifrs-catalog.mjs";

const IFRS_ORG = "https://www.ifrs.org";

/**
 * @param {import('./ifrs-catalog.mjs').IfrsEntry} entry
 * @param {object} sections from summaries.json
 */
export function composeIfrsSummaryHtml(entry, sections) {
  const parts = [];
  const officialUrl = entry.ifrsOrgPath.startsWith("http")
    ? entry.ifrsOrgPath
    : `${IFRS_ORG}${entry.ifrsOrgPath}`;

  parts.push(`<div class="crown-block ifrs-crown-notice"><p><strong>${esc(IFRS_NOTICE)}</strong> <a href="${escAttr(officialUrl)}" rel="noopener noreferrer">ifrs.org</a> · Nguồn đối chiếu Drive: <code>${esc(entry.driveFile)}</code></p></div>`);

  if (entry.superseded && entry.replacedByHref) {
    parts.push(
      supersededBanner(
        entry.replacedByHref,
        entry.replacedByLabel || "chuẩn mực thay thế"
      )
    );
  } else if (entry.status === "Áp dụng từ 01/01/2027") {
    parts.push(
      `<div class="crown-block legal-status-notice"><p><strong>Áp dụng từ 01/01/2027.</strong> ${esc(entry.statusNote || "")}</p></div>`
    );
  }

  const meta = `<p class="ifrs-meta"><span class="tag">${esc(entry.code)}</span> · ${esc(entry.status)} · Hiệu lực: ${esc(entry.effectiveDate)}${
    entry.vasLabel ? ` · VAS: ${entry.vasHref ? `<a href="${escAttr(entry.vasHref)}">${esc(entry.vasLabel)}</a>` : esc(entry.vasLabel)}` : ""
  }</p>`;
  parts.push(meta);

  parts.push(sectionParas("Mục tiêu", sections.mucTieu));
  parts.push(sectionParas("Phạm vi", sections.phamVi));

  parts.push(`<h2 id="noi-dung-chinh">Nội dung chính</h2>`);
  const nd = sections.noiDung || {};
  parts.push(subParas("Ghi nhận (Recognition)", nd.recognition));
  parts.push(subParas("Đo lường (Measurement)", nd.measurement));
  parts.push(subParas("Trình bày (Presentation)", nd.presentation));
  parts.push(subParas("Công bố thông tin (Disclosure)", nd.disclosure));

  parts.push(sectionParas("So sánh với VAS tương ứng", sections.soSanhVas));
  parts.push(sectionParas("Ngày hiệu lực và áp dụng", sections.hieuLuc));
  parts.push(sectionParas("Sửa đổi quan trọng", sections.suaDoi));

  return parts.join("\n");
}

function sectionParas(title, paras) {
  if (!paras?.length) return "";
  let html = `<h2 id="${slug(title)}">${esc(title)}</h2>\n`;
  for (const p of paras) html += `<p>${linkifyVas(esc(p))}</p>\n`;
  return html;
}

function subParas(title, paras) {
  if (!paras?.length) return "";
  let html = `<h3 id="${slug(title)}">${esc(title)}</h3>\n`;
  for (const p of paras) html += `<p>${linkifyVas(esc(p))}</p>\n`;
  return html;
}

function slug(s) {
  return s
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 48);
}

function linkifyVas(html) {
  return html.replace(
    /href="(\/ke-toan\/[^"]+)"/g,
  (m) => m
  );
}