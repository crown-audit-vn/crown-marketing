/**
 * Fetch official digital text from vanban.chinhphu.vn, congbao, or vbpl detail pages.
 */
import { spawnSync } from "node:child_process";
import { mkdirSync, readFileSync, existsSync } from "node:fs";
import { dirname, join, extname } from "node:path";
import { fileURLToPath } from "node:url";

const UA =
  "Mozilla/5.0 (compatible; CrownLibraryBot/1.0; +https://crown-audit.vn)";

export function normalizeDocNumber(s) {
  return String(s || "")
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .replace(/\s+/g, "")
    .toUpperCase()
    .replace(/Đ/g, "D");
}

/** @param {string} haystack @param {string} documentNumber */
export function assertDocumentNumberOnPage(html, documentNumber) {
  const norm = normalizeDocNumber(documentNumber);
  const compact = normalizeDocNumber(
    String(html || "")
      .replace(/<[^>]+>/g, " ")
      .replace(/\s+/g, " ")
  );
  if (compact.includes(norm)) return true;
  const core = documentNumber.split("/")[0];
  const alt = normalizeDocNumber(documentNumber.replace(/-/g, " "));
  if (core && compact.includes(normalizeDocNumber(`${core}/`))) return true;
  return alt.length > 4 && compact.includes(alt);
}

export function fetchHtml(url) {
  const r = spawnSync(
    "curl",
    ["-sfL", "-A", UA, "--max-time", "120", url],
    { encoding: "utf8", maxBuffer: 16 * 1024 * 1024 }
  );
  if (r.status !== 0 || !r.stdout) {
    throw new Error(`fetch failed ${url}: ${r.stderr?.slice(0, 200) || r.status}`);
  }
  return r.stdout;
}

/** Primary signed attachment from vanban / congbao HTML. */
export function findAttachmentUrls(html) {
  const urls = [];
  for (const m of String(html).matchAll(
    /href="(https?:\/\/[^"]+\.(?:pdf|docx?|PDF|DOCX?)[^"]*)"/g
  )) {
    urls.push(m[1].replace(/&amp;/g, "&"));
  }
  const seen = new Set();
  const out = [];
  for (const u of urls) {
    if (seen.has(u)) continue;
    seen.add(u);
    out.push(u);
  }
  return rankAttachments(out);
}

function rankAttachments(urls) {
  const scored = urls.map((u) => {
    const low = u.toLowerCase();
    let score = 0;
    if (/\.docx?$/i.test(low)) score += 20;
    if (low.endsWith(".pdf")) score += 10;
    if (/signed|\.signed\./i.test(low)) score += 5;
    if (/dinh-chinh|dinhchinh|pl\.pdf|phu-luc/i.test(low)) score -= 8;
    if (/hd-|huong-dan/i.test(low)) score -= 3;
    return { u, score };
  });
  scored.sort((a, b) => b.score - a.score);
  return scored.map((s) => s.u);
}

export function parseVanbanSoKyHieu(html) {
  const m = String(html).match(
    /Số ký hiệu<\/td>\s*<td[^>]*>\s*([^<]+)/i
  );
  return m?.[1]?.trim().replace(/&#(\d+);/g, (_, n) => String.fromCharCode(Number(n))) || null;
}

export function downloadBinary(url, dest) {
  mkdirSync(dirname(dest), { recursive: true });
  const r = spawnSync("curl", ["-sfL", "-A", UA, "--max-time", "300", url, "-o", dest], {
    encoding: "utf8",
  });
  if (r.status !== 0 || !existsSync(dest)) {
    throw new Error(`download failed ${url}`);
  }
}

function pdfEmbeddedText(pdfPath) {
  const r = spawnSync("pdftotext", ["-layout", pdfPath, "-"], {
    encoding: "utf8",
    maxBuffer: 48 * 1024 * 1024,
  });
  if (r.status !== 0) return "";
  return r.stdout || "";
}

function extractPdfPlain(pdfPath) {
  const embedded = pdfEmbeddedText(pdfPath);
  const compact = embedded.replace(/\s/g, "");
  if (compact.length >= 800) return embedded;
  throw new Error(`PDF has no embedded text (${compact.length} chars): ${pdfPath}`);
}

function extractDocPlain(binPath) {
  const ext = extname(binPath).toLowerCase();
  if (ext === ".doc") {
    const r = spawnSync("antiword", [binPath], { encoding: "utf8", maxBuffer: 48 * 1024 * 1024 });
    if (r.stdout?.trim()) return r.stdout.replace(/\r/g, "");
  }
  if (ext === ".docx") {
    const r = spawnSync(
      "python3",
      [
        "-c",
        `import zipfile,re,sys; z=zipfile.ZipFile(sys.argv[1]); xml=z.read("word/document.xml").decode("utf8","replace"); print(re.sub(r"<[^>]+>"," ",xml))`,
        binPath,
      ],
      { encoding: "utf8", maxBuffer: 48 * 1024 * 1024 }
    );
    if (r.stdout?.trim()) return r.stdout;
  }
  if (ext === ".pdf") return extractPdfPlain(binPath);
  throw new Error(`unsupported ${ext}`);
}

/** @returns {{ text: string, attachmentUrl: string | null, officialDigital: boolean }} */
export function plainTextFromPortalPage(html, sourceUrl, workDir, section) {
  mkdirSync(workDir, { recursive: true });
  const attachments = findAttachmentUrls(html);
  if (!attachments.length && /congbao\.chinhphu\.vn/i.test(sourceUrl)) {
    const m = html.match(/href="([^"]+\.(?:pdf|docx))"/i);
    if (m?.[1]) attachments.push(m[1]);
  }
  if (!attachments.length) {
    throw new Error(`${section}: no attachment on ${sourceUrl}`);
  }
  let lastErr = null;
  for (const attachmentUrl of attachments) {
    try {
      const ext = extname(attachmentUrl.split("?")[0]).toLowerCase() || ".pdf";
      const bin = join(workDir, `${section}${ext}`);
      downloadBinary(attachmentUrl, bin);
      const text = extractDocPlain(bin);
      const compact = text.replace(/\s/g, "");
      if (compact.length < 400) {
        throw new Error(`${section}: attachment too short`);
      }
      const embeddedOnly =
        ext === ".pdf" && pdfEmbeddedText(bin).replace(/\s/g, "").length >= 1200;
      return {
        text,
        attachmentUrl,
        officialDigital: embeddedOnly || ext !== ".pdf",
      };
    } catch (err) {
      lastErr = err;
    }
  }
  throw lastErr || new Error(`${section}: no usable attachment`);
}