/**
 * Vietnamese glossary collation, letter grouping, and HTML assembly.
 */

/** @type {Intl.Collator} */
export const viCollator = new Intl.Collator("vi", { sensitivity: "base", usage: "sort" });

/** Vietnamese index letter order (tone marks fold into these base letters). */
export const VI_LETTER_ORDER = [
  "A",
  "Ă",
  "Â",
  "B",
  "C",
  "D",
  "Đ",
  "E",
  "Ê",
  "G",
  "H",
  "I",
  "K",
  "L",
  "M",
  "N",
  "O",
  "Ô",
  "Ơ",
  "P",
  "Q",
  "R",
  "S",
  "T",
  "U",
  "Ư",
  "V",
  "X",
  "Y",
];

const LETTER_ORDER_IDX = new Map(VI_LETTER_ORDER.map((l, i) => [l, i]));

const SLUG_BY_LETTER = {
  A: "a",
  Ă: "a-breve",
  Â: "a-circ",
  B: "b",
  C: "c",
  D: "d",
  Đ: "d-d",
  E: "e",
  Ê: "e-circ",
  G: "g",
  H: "h",
  I: "i",
  K: "k",
  L: "l",
  M: "m",
  N: "n",
  O: "o",
  Ô: "o-circ",
  Ơ: "o-horn",
  P: "p",
  Q: "q",
  R: "r",
  S: "s",
  T: "t",
  U: "u",
  Ư: "u-horn",
  V: "v",
  X: "x",
  Y: "y",
};

const FIRST_LETTER_RE = /[A-Za-zÀ-ỹĂăÂâĐđÊêÔôƠơƯư]/u;

/**
 * @param {string} ch single character
 */
function stripVietnameseTone(ch) {
  if (ch === "đ") return "đ";
  if (ch === "Đ") return "Đ";
  return ch
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .replace(/đ/g, "đ")
    .replace(/Đ/g, "Đ");
}

/**
 * Map first character of a term to index letter + URL slug.
 * @param {string} term
 * @returns {{ letter: string, slug: string, anchorId: string } | null}
 */
export function glossaryIndexLetter(term) {
  const m = (term || "").match(FIRST_LETTER_RE);
  if (!m) return null;
  let ch = m[0];
  if (ch === "đ") ch = "Đ";
  else ch = ch.toUpperCase();
  const base = stripVietnameseTone(ch);
  let letter = base;
  if (base === "D" && ch === "Đ") letter = "Đ";
  if (!LETTER_ORDER_IDX.has(letter)) {
    const folded = base.normalize("NFD").replace(/\p{M}/gu, "");
    if (LETTER_ORDER_IDX.has(folded)) letter = folded;
    else letter = folded.charAt(0).toUpperCase() || base;
  }
  const slug = SLUG_BY_LETTER[letter] || letter.toLowerCase();
  return { letter, slug, anchorId: `letter-${slug}` };
}

/**
 * @param {object[]} terms
 * @returns {object[]}
 */
export function sortGlossaryTerms(terms) {
  return [...(terms || [])].sort((a, b) => viCollator.compare(a.term || "", b.term || ""));
}

/**
 * @param {object[]} sortedTerms
 * @returns {{ letter: string, anchorId: string, terms: object[] }[]}
 */
export function groupGlossaryTermsByLetter(sortedTerms) {
  /** @type {{ letter: string, anchorId: string, terms: object[] }[]} */
  const groups = [];
  for (const t of sortedTerms) {
    const info = glossaryIndexLetter(t.term || "");
    if (!info) continue;
    const last = groups[groups.length - 1];
    if (last && last.letter === info.letter) {
      last.terms.push(t);
    } else {
      groups.push({ letter: info.letter, anchorId: info.anchorId, terms: [t] });
    }
  }
  return groups;
}

/**
 * @param {string} contentHtml
 * @returns {Map<string, string>}
 */
export function parseGlossarySections(contentHtml) {
  const map = new Map();
  const re = /<section class="glossary-term" id="term-([^"]+)">([\s\S]*?)<\/section>/g;
  let m;
  while ((m = re.exec(contentHtml || ""))) {
    map.set(m[1], m[0]);
  }
  return map;
}

/**
 * @param {string[]} chipLabels
 * @returns {boolean}
 */
export function glossaryAzLabelsValid(chipLabels) {
  const toned = /[àáảãạằắẳẵặầấẩẫậèéẻẽẹềếểễệìíỉĩịòóỏõọồốổỗộờớởỡợùúủũụừứửữựỳýỷỹỵ]/i;
  for (const l of chipLabels) {
    if (toned.test(l)) return false;
    if (!VI_LETTER_ORDER.includes(l)) return false;
  }
  for (let i = 1; i < chipLabels.length; i++) {
    const a = LETTER_ORDER_IDX.get(chipLabels[i - 1]) ?? 999;
    const b = LETTER_ORDER_IDX.get(chipLabels[i]) ?? 999;
    if (b < a) return false;
  }
  return true;
}