import { esc, escAttr } from "./escape.mjs";

/** @returns {number | null} */
export function numericFromStandardCode(code) {
  if (!code) return null;
  const m = String(code).match(/(\d+(?:\.\d+)?)/);
  return m ? parseFloat(m[1]) : null;
}

/**
 * @param {object} a tree child
 * @param {object} b tree child
 * @param {Map<string, object>} pagesByPath
 */
export function sortHubChildren(a, b, pagesByPath) {
  const ma = pagesByPath.get(a.path);
  const mb = pagesByPath.get(b.path);
  const ca = ma?.standardCode || "";
  const cb = mb?.standardCode || "";
  const na = numericFromStandardCode(ca);
  const nb = numericFromStandardCode(cb);
  if (na != null && nb != null && na !== nb) return na - nb;
  if (ca && cb) return ca.localeCompare(cb, "vi", { numeric: true });
  return (a.title || "").localeCompare(b.title || "", "vi");
}

/**
 * @param {string} rawTitle
 * @param {string} [standardCode]
 * @returns {{ code: string, title: string }}
 */
export function splitHubCodeLabel(rawTitle, standardCode) {
  const t = (rawTitle || "").trim();
  const code = (standardCode || "").trim();
  if (code) {
    const normCode = code.replace(/\s+/g, " ");
    let rest = t;
    const re = new RegExp(`^${normCode.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\s*[:–—-]+\\s*`, "i");
    if (re.test(t)) rest = t.replace(re, "").trim();
    else {
      const m = t.match(/^((?:VAS|VSA|VSRE|VSRS|VSAE|VSQC|TT)\s*[\d.]+)\s*[:–—-]\s*(.+)$/i);
      if (m) return { code: m[1].replace(/\s+/g, " ").toUpperCase(), title: m[2].trim() };
    }
    return { code: normCode.toUpperCase(), title: rest || t };
  }
  const slugCode = t.match(/^((?:B\s*)?B\d+[A-Z]?-DN(?:KLT)?)\s*[-–—:]/i);
  if (slugCode) {
    return {
      code: slugCode[1].replace(/\s+/g, "").toUpperCase(),
      title: t.replace(/^[^:]+:\s*/, "").trim() || t,
    };
  }
  const colon = t.match(/^([^:]{2,28}):\s*(.+)$/);
  if (colon && /^(đạo đức|khuôn khổ|vsae|vsre|vsrs)/i.test(colon[1])) {
    return { code: colon[1].trim(), title: colon[2].trim() };
  }
  return { code: "", title: t };
}

/** @param {string} subtitle */
export function metaFromHubSubtitle(subtitle) {
  const s = (subtitle || "").trim();
  const m = s.match(/·\s*(.+)$/);
  return (m ? m[1] : s).trim();
}

/**
 * @param {{ href: string, title: string, subtitle: string, standardCode?: string, filterBlob?: string }} item
 */
export function hubItemHasCode(item) {
  const { code } = splitHubCodeLabel(item.title, item.standardCode);
  return Boolean(code);
}

export function hubListRow(item) {
  const { code, title } = splitHubCodeLabel(item.title, item.standardCode);
  const meta = metaFromHubSubtitle(item.subtitle);
  const subText = item.subtitle && !item.omitMeta ? metaFromHubSubtitle(item.subtitle) : meta;
  const showCode = Boolean(code) && !item.omitCodeColumn;
  const showMeta =
    !item.omitMetaColumn &&
    !item.omitMeta &&
    item.subtitle &&
    meta &&
    !/^nguyên văn$/i.test(meta);
  const blob =
    item.filterBlob ||
    `${item.title} ${item.subtitle} ${code}`.toLowerCase();
  if (item.variant === "compact") {
    const sub =
      subText && !/^nguyên văn$/i.test(subText)
        ? `<span class="hub-list-sub">${esc(subText)}</span>`
        : "";
    return `<a class="hub-list-row hub-list-row--compact hub-card" href="${escAttr(item.href)}" data-hub-filter="${escAttr(blob)}"><span class="hub-list-compact-text"><span class="hub-list-title">${esc(title || item.title)}</span>${sub}</span><span class="hub-list-arrow" aria-hidden="true">→</span></a>`;
  }
  const badge = showCode ? `<span class="hub-list-badge">${esc(code)}</span>` : "";
  const metaCell = showMeta ? `<span class="hub-list-meta">${esc(meta)}</span>` : "";
  return `<a class="hub-list-row hub-card" href="${escAttr(item.href)}" data-hub-filter="${escAttr(blob)}">${badge}<span class="hub-list-title">${esc(title)}</span>${metaCell}<span class="hub-list-arrow" aria-hidden="true">→</span></a>`;
}

/**
 * @param {object} opts
 * @param {string} opts.rowsHtml
 * @param {number} opts.count
 * @param {string} [opts.countLabel] e.g. "chuẩn mực"
 * @param {boolean} [opts.filterable]
 * @param {string} [opts.filterPlaceholder]
 * @param {string} [opts.colCode]
 * @param {string} [opts.colTitle]
 * @param {string} [opts.colMeta]
 * @param {boolean} [opts.omitMetaColumn]
 * @param {boolean} [opts.omitCodeColumn]
 */
export function wrapHubList(opts) {
  const {
    rowsHtml,
    count,
    countLabel = "mục",
    filterable = false,
    filterPlaceholder = "Lọc danh sách…",
    colCode = "Mã",
    colTitle = "Tên",
    colMeta = "Ghi chú",
    omitMetaColumn = false,
    omitCodeColumn = false,
    variant = "default",
  } = opts;
  const compact = variant === "compact";
  const mod = [
    compact ? "hub-list--compact" : "",
    omitMetaColumn ? "hub-list--no-meta" : "",
    omitCodeColumn ? "hub-list--no-code" : "",
  ]
    .filter(Boolean)
    .join(" ");
  const modClass = mod ? ` ${mod}` : "";
  const headCode =
    omitCodeColumn || compact
      ? ""
      : `<span class="hub-list-col hub-list-col-code">${esc(colCode)}</span>`;
  const headMeta = omitMetaColumn || compact
    ? ""
    : `<span class="hub-list-col hub-list-col-meta">${esc(colMeta)}</span>`;
  const head = compact
    ? ""
    : `<div class="hub-list-head" aria-hidden="true">${headCode}<span class="hub-list-col hub-list-col-title">${esc(colTitle)}</span>${headMeta}<span class="hub-list-col hub-list-col-action" aria-hidden="true"></span></div>`;
  const toolbar = `<div class="hub-list-toolbar">${
    filterable
      ? `<label class="hub-filter-wrap hub-list-filter"><span class="sr-only">Lọc danh sách</span>
<input type="search" id="hubFilter" placeholder="${escAttr(filterPlaceholder)}" autocomplete="off" aria-controls="hubCardGrid"/>
</label>`
      : ``
  }<span class="hub-list-count" id="hubListCount" data-count-label="${escAttr(countLabel)}">${count} ${esc(countLabel)}</span></div>`;
  const empty = filterable
    ? `<p class="hub-filter-empty" id="hubFilterEmpty" hidden>Không có mục nào khớp.</p>`
    : "";
  return `<div class="hub-list-panel${compact ? " hub-list-panel--compact" : ""}${filterable ? " hub-filter-panel" : ""}">${toolbar}${empty}<nav class="hub-list${modClass}" id="hubCardGrid" aria-label="Điều hướng con">${head}${rowsHtml}</nav></div>`;
}

/**
 * Grouped lists (BCTC hub).
 * @param {{ title: string, items: { href: string, code: string, title: string }[] }[]} groups
 */
export function buildGroupedHubList(groups) {
  const total = groups.reduce((n, g) => n + g.items.length, 0);
  const toolbar = `<div class="hub-list-toolbar"><span class="hub-list-count" data-count-label="biểu mẫu">${total} biểu mẫu</span></div>`;
  const body = groups
    .map((g) => {
      const rows = g.items
        .map((it) =>
          hubListRow({
            href: it.href,
            title: it.title,
            subtitle: "",
            standardCode: it.code,
            omitMetaColumn: true,
            filterBlob: `${it.code} ${it.title}`.toLowerCase(),
          })
        )
        .join("");
      return `<section class="hub-list-group"><h2 class="hub-list-group-title">${esc(g.title)}</h2><nav class="hub-list hub-list--no-meta hub-list--group" aria-label="${escAttr(g.title)}"><div class="hub-list-head" aria-hidden="true"><span class="hub-list-col hub-list-col-code">Mã</span><span class="hub-list-col hub-list-col-title">Biểu mẫu</span><span class="hub-list-col hub-list-col-action" aria-hidden="true"></span></div>${rows}</nav></section>`;
    })
    .join("");
  return `<div class="hub-list-stack">${toolbar}${body}</div>`;
}