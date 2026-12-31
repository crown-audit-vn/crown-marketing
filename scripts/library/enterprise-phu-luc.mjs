/**
 * Luật Đầu tư phụ lục: short official titles + table HTML from line-preserved Công báo plain.
 */
import { esc } from "./legal-import-common.mjs";
import { vietnameseSentenceCase, isStructuralDieuLine } from "./legal-plain-text.mjs";

const ROMAN_N = {
  i: 1,
  ii: 2,
  iii: 3,
  iv: 4,
  v: 5,
  vi: 6,
  vii: 7,
  viii: 8,
  ix: 9,
  x: 10,
  1: 1,
  2: 2,
  3: 3,
  4: 4,
};

const SKIP_LINE =
  /^(?:CÔNG BÁO|Ký bởi:|Email:|Cơ quan:|Thời gian ký:|Print\b|QUỐC HỘI\b|CỘNG HÒA)/i;

/** Short official phụ lục names (143/61/67 — same annex set). */
export const DT_PHU_LUC_TOPICS = {
  I: "Danh mục các chất ma túy cấm đầu tư kinh doanh",
  II: "Danh mục hóa chất, khoáng vật cấm",
  III:
    "Danh mục loài thực vật rừng, động vật rừng, thủy sản nguy cấp, quý, hiếm nhóm I",
  IV: "Danh mục ngành, nghề đầu tư kinh doanh có điều kiện",
};

export function phuLucPageTitle(roman) {
  const r = String(roman).toUpperCase();
  const topic = DT_PHU_LUC_TOPICS[r] || "";
  return topic ? `Phụ lục ${r}. ${topic}` : `Phụ lục ${r}`;
}

function romanFromPlLine(line) {
  const m = String(line || "")
    .trim()
    .match(/^Phụ lục\s+([IVXLCDM\d]+)\s*$/i);
  if (!m) return null;
  const raw = m[1].toUpperCase();
  if (/^\d+$/.test(raw) && ROMAN_N[raw]) {
    const map = ["", "I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X"];
    return map[parseInt(raw, 10)] || raw;
  }
  return raw;
}

function lastDieuLineIndex(lines) {
  let last = -1;
  for (let i = 0; i < lines.length; i++) {
    if (isStructuralDieuLine(lines[i].trim())) last = i;
  }
  return last;
}

function findAppendixStart(lines) {
  const minFrom = Math.max(lastDieuLineIndex(lines), Math.floor(lines.length * 0.5));
  for (let i = minFrom; i < lines.length; i++) {
    const t = lines[i].trim();
    if (/^Phụ lục\s+[IVXLCDM\d]+\s*$/i.test(t)) return i;
    if (/^PHỤ LỤC\s*$/i.test(t) && i + 2 < lines.length && /^Phụ lục\s/i.test(lines[i + 2]?.trim() || "")) {
      return i;
    }
  }
  for (let i = minFrom; i < lines.length; i++) {
    if (/^Phụ lục\s+[IVXLCDM\d]+\s*$/i.test(lines[i].trim())) return i;
  }
  return -1;
}

/** Body + phụ lục chunks (line breaks kept). */
export function splitEnterprisePhuLuc(text) {
  const raw = String(text || "").replace(/\r/g, "").replace(/\f/g, "\n");
  const lines = raw.split("\n");
  const start = findAppendixStart(lines);
  if (start < 0) return { body: raw, phuLuc: [] };

  const body = lines.slice(0, start).join("\n");
  const tail = lines.slice(start);
  const chunks = [];
  let cur = null;
  for (const line of tail) {
    const r = romanFromPlLine(line);
    if (r) {
      if (cur) chunks.push(cur);
      cur = { roman: r, n: ROMAN_N[r.toLowerCase()] || ROMAN_N[r] || chunks.length + 1, lines: [] };
      continue;
    }
    if (!cur) continue;
    cur.lines.push(line);
  }
  if (cur) chunks.push(cur);

  const phuLuc = chunks.map((c) => {
    const title = phuLucPageTitle(c.roman);
    const rawText = c.lines.join("\n");
    const html = phuLucRawToHtml(c.lines, c.roman);
    return { n: c.n, roman: c.roman, title, raw: rawText, html };
  });
  return { body, phuLuc };
}

function isTableHeaderLine(t) {
  return (
    /^STT\b/i.test(t) ||
    /Tên chất.*Tên khoa học/i.test(t) ||
    /Tên Việt Nam.*Tên khoa học/i.test(t) ||
    /NGÀNH,\s*NGHỀ/i.test(t) ||
    /Tên hóa chất.*tiếng Anh/i.test(t)
  );
}

function isSectionLabel(t) {
  return /^[A-ZĐ]\.\s/.test(t) && t.length < 220;
}

function isTaxonomyLine(t) {
  return (
    /^(?:LỚP|Họ|Chi|Bộ|Phân)\s+/i.test(t) ||
    /^(?:IA|IB|IIA)\s*$/i.test(t) ||
    /^Các loài\b/i.test(t)
  );
}

const CAS_RE = /\b\d{2,7}-\d{2}-\d\b/;

function parseDrugTable(lines, startIdx) {
  const rows = [];
  let i = startIdx;
  let cur = null;
  const flush = () => {
    if (cur) rows.push(cur);
    cur = null;
  };
  for (; i < lines.length; i++) {
    const t = lines[i].trim();
    if (!t || SKIP_LINE.test(t)) continue;
    if (/^CÔNG BÁO/i.test(t)) continue;
    if (isSectionLabel(t) && rows.length) break;
    if (/^Phụ lục\s+[IVXLCDM]/i.test(t)) break;
    if (isTableHeaderLine(t)) continue;

    const row = t.match(/^(\d{1,3})\s+(.+)$/);
    if (row) {
      flush();
      const rest = row[2].trim();
      const cas = rest.match(CAS_RE)?.[0];
      cur = {
        stt: row[1],
        name: rest.replace(CAS_RE, "").trim(),
        sci: "",
        cas: cas || "",
      };
      if (!cas && rest.length > 0) cur.sci = rest;
      continue;
    }
    if (!cur) continue;
    const cas = t.match(CAS_RE)?.[0];
    if (cas && !cur.cas) cur.cas = cas;
    if (cas) {
      const before = t.replace(CAS_RE, "").trim();
      if (before) cur.sci = cur.sci ? `${cur.sci} ${before}` : before;
    } else {
      cur.sci = cur.sci ? `${cur.sci} ${t}` : t;
    }
  }
  flush();
  return { rows, next: i };
}

function parseTwoColSector(lines, startIdx) {
  const rows = [];
  let i = startIdx;
  let cur = null;
  const flush = () => {
    if (cur) rows.push(cur);
    cur = null;
  };
  for (; i < lines.length; i++) {
    const t = lines[i].trim();
    if (!t || SKIP_LINE.test(t)) continue;
    if (/^Phụ lục\s+[IVXLCDM]/i.test(t)) break;
    if (isTableHeaderLine(t)) continue;
    const row = t.match(/^(\d{1,3})\s+(.+)$/);
    if (row) {
      flush();
      cur = { stt: row[1], name: row[2].trim() };
      continue;
    }
    if (cur && !/^\d+\s/.test(t)) cur.name = `${cur.name} ${t}`.trim();
  }
  flush();
  return { rows, next: i };
}

function parseSpeciesTable(lines, startIdx) {
  const rows = [];
  let i = startIdx;
  let cur = null;
  const flush = () => {
    if (cur) rows.push(cur);
    cur = null;
  };
  for (; i < lines.length; i++) {
    const t = lines[i].trim();
    if (!t || SKIP_LINE.test(t)) continue;
    if (/^Phụ lục\s+[IVXLCDM]/i.test(t)) break;
    if (isTableHeaderLine(t) || isTaxonomyLine(t)) continue;
    if (/^DANH MỤC LOÀI/i.test(t)) continue;
    const row = t.match(/^(\d{1,3})\s+(.+)$/);
    if (row) {
      flush();
      cur = { stt: row[1], name: row[2].trim(), sci: "" };
      continue;
    }
    if (!cur) continue;
    if (/^[A-Z][a-z].*[a-z]$/.test(t) && /\s/.test(t)) {
      cur.sci = cur.sci ? `${cur.sci} ${t}` : t;
    } else {
      cur.name = `${cur.name} ${t}`.trim();
    }
  }
  flush();
  return { rows, next: i };
}

function renderDrugTable(rows) {
  if (!rows.length) return "";
  const tr = rows
    .map(
      (r) =>
        `<tr><td>${esc(r.stt)}</td><td>${esc(r.name)}</td><td>${esc(r.sci)}</td><td>${esc(r.cas)}</td></tr>`
    )
    .join("");
  return `<table class="legal-table"><thead><tr><th>STT</th><th>Tên chất</th><th>Tên khoa học</th><th>Mã CAS</th></tr></thead><tbody>${tr}</tbody></table>`;
}

function renderSpeciesTable(rows) {
  if (!rows.length) return "";
  const tr = rows
    .map((r) => `<tr><td>${esc(r.stt)}</td><td>${esc(r.name)}</td><td>${esc(r.sci)}</td></tr>`)
    .join("");
  return `<table class="legal-table"><thead><tr><th>STT</th><th>Tên Việt Nam</th><th>Tên khoa học</th></tr></thead><tbody>${tr}</tbody></table>`;
}

function renderSectorTable(rows) {
  if (!rows.length) return "";
  const tr = rows
    .map((r) => `<tr><td>${esc(r.stt)}</td><td>${esc(r.name)}</td></tr>`)
    .join("");
  return `<table class="legal-table"><thead><tr><th>STT</th><th>Ngành, nghề</th></tr></thead><tbody>${tr}</tbody></table>`;
}

/** Build phụ lục page HTML from raw appendix lines. */
export function phuLucRawToHtml(lines, roman) {
  const r = String(roman).toUpperCase();
  const title = phuLucPageTitle(r);
  const parts = [`<h2>${esc(title)}</h2>`];
  const clean = lines
    .map((l) => l.trim())
    .filter((l) => l && !SKIP_LINE.test(l) && !/^CÔNG BÁO/i.test(l));

  let i = 0;
  while (i < clean.length) {
    const t = clean[i];
    if (/^\(Ban hành kèm theo/i.test(t) || /^PHỤ LỤC\s*$/i.test(t)) {
      i += 1;
      continue;
    }
    if (/^(?:CÁC CHẤT|DANH MỤC)/i.test(t) && t.length < 120) {
      i += 1;
      continue;
    }
    if (isSectionLabel(t)) {
      const m = t.match(/^([A-ZĐ])\.\s*(.+)$/i);
      const label = m ? `${m[1].toUpperCase()}. ${vietnameseSentenceCase(m[2])}` : vietnameseSentenceCase(t);
      parts.push(`<h3>${esc(label)}</h3>`);
      i += 1;
      continue;
    }
    if (isTaxonomyLine(t)) {
      parts.push(`<p class="legal-taxonomy"><strong>${esc(t)}</strong></p>`);
      i += 1;
      continue;
    }
    if (isTableHeaderLine(t)) {
      i += 1;
      continue;
    }

    if (r === "IV") {
      const { rows, next } = parseTwoColSector(clean, i);
      if (rows.length) {
        parts.push(renderSectorTable(rows));
        i = next;
        continue;
      }
    }
    if (r === "III") {
      const { rows, next } = parseSpeciesTable(clean, i);
      if (rows.length) {
        parts.push(renderSpeciesTable(rows));
        i = next;
        continue;
      }
    }
    if (r === "I" || r === "II") {
      const { rows, next } = parseDrugTable(clean, i);
      if (rows.length) {
        parts.push(renderDrugTable(rows));
        i = next;
        continue;
      }
    }

    if (/^Danh mục này bao gồm/i.test(t)) {
      parts.push(`<p>${esc(t)}</p>`);
      i += 1;
      continue;
    }
    i += 1;
  }
  return parts.join("\n");
}