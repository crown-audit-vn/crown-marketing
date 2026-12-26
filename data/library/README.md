# Crown Library dataset (library.crown.com.vn)

Clean dataset of official Vietnamese accounting / auditing legal texts, prepared for building the static site `sites/library/` in `crown-marketing`.

Contents are official legal texts only (public-domain legal documents): Thông tư 99/2025/TT-BTC (Chế độ kế toán doanh nghiệp) with its appendices, 26 VAS + Thông tư 210/2009/TT-BTC, VSA / VSQC 1, other standards (VSRE, VSRS, VSAE, framework, code of ethics), and glossary definitions quoted verbatim from those standards. No third-party branding, scripts, styles, editorial commentary, comparison notes or policy text is included.

## Layout

```
manifest.json          site tree, sections, and one entry per page (metadata, no HTML)
pages/<id>.json        one file per page (292 files)
glossary/terms.json    term id -> term, glossary page, definitions (for tooltips)
images/image1..7.png   diagrams used inside TT99 text (referenced as /images/imageN.png)
README.md              this file
```

Page id = URL path with leading/trailing "/" removed and "/" replaced by "__" (home = `home`). Example: `/ke-toan/che-do-ke-toan/tt99-2025/tai-khoan/111/` -> `pages/ke-toan__che-do-ke-toan__tt99-2025__tai-khoan__111.json`.

Keep the URL paths in `path` as the site URLs (they are the canonical paths used by every internal link).

## manifest.json

- `pageCount`, `countsByDocType`, `crownOriginalCount`
- `sections`: top-level sections with root path
- `tree`: navigation hierarchy (`path`, `title`, `docType`, `children`). One node, `/ke-toan/che-do-ke-toan/tt99-2025/tai-khoan/`, is a navigation group only (`"group": true`); there is no page for it.
- `pages[]`: `id`, `path`, `section`, `docType`, `title`, `metadata`, `wordCount`, `file`, plus `standardCode` for standards and `lineItemCount` for BCTC forms.

`docType`:
| docType | meaning |
|---|---|
| legal_full | full official text (TT99 body, chapters, appendices) |
| account | one account (TK) page, or general accounting principles of Phụ lục II |
| bctc | one financial-statement form (B01..B09 variants) + line-item guidance |
| voucher | one accounting voucher form + official filling guidance |
| book | one accounting book form + official recording guidance |
| standard | one VAS / VSA / other standard |
| glossary | glossary page (structured `terms`) |
| crown_original | page that has NO official legal text (home, section hubs, BCTC hub, TT99 vs TT200 comparison pages, related-party hub, terms, privacy). `contentHtml` is null: write 100% original Crown content. Do not recreate any third-party comparison tables from memory of the source; if a comparison is wanted, build it from the official texts. |

`metadata` (legal pages): `documentNumber`, `documentTitle`/`issuingDocument`, `documentType`, `issuingAuthority`, `issueDate`, `effectiveDate`, `status`, ... dates are ISO.

## pages/<id>.json

Common fields: `id`, `path`, `section`, `docType`, `title`, `metadata`, `contentHtml`, `wordCount`.

`contentHtml` is a clean semantic HTML fragment (no wrapper element): `h1-h4`, `p`, `table/thead/tbody/tr/th/td` (with `colspan`/`rowspan`), `strong`, `em`, `ul/ol`, `blockquote`, `img`, `a`, `span`, `div`. Allowed classes: `journal-entry` (debit/credit posting blocks), `term-ref`, `xref`, `glossary-term`, `glossary-definition`, and `bctc-*` (see below). No inline styles, no scripts.

### 1. Internal cross-links
All internal links are root-relative site paths, with anchors where the source had them, e.g. `/ke-toan/che-do-ke-toan/tt99-2025/tai-khoan/229/#tk-2292`, `#doan-a18`. External links were removed (link text kept).

Cross-reference links carry clean classification attributes:
- `<a class="xref" data-ref="account" data-account="242" href="...">` link to an account page
- `<a class="xref" data-ref="form" data-form="02-LĐTL" href="...">` link to a voucher/book/BCTC form
- `<a class="xref" data-ref="line" data-line="110" data-form="B01-DN" href="...#ms-110">` link to a BCTC line
- `<a class="xref" data-ref="paragraph" data-ref-ids="doan-a18 doan-a19 doan-a20" href="#doan-a18">` paragraph reference inside a standard (range: `data-ref-ids` lists every paragraph id in the range, useful for hover preview / highlight)
- `<a class="xref" data-ref="standard" ... href="/kiem-toan/chuan-muc-kiem-toan/vsa-315/#doan-23">` reference to another standard
- `<a class="xref" data-ref="column" href="#cot-a">` column symbol in a voucher/book form linking to its filling guidance

### 2. BCTC line-item mappings
For the 12 statement forms (B01, B01-DNKLT, B01a, B01b, B02, B02a, B02b, B03 direct, B03 indirect, B03a direct, B03a indirect, B03b):
- In the form table, each line row has `id="ms-<code>"` and `data-line="<code>"`, and the code cell is `<a class="bctc-line-link" data-line="<code>" href="#pp-ms-<code>">`. (One cell holds 411 / 411a / 411b; the extra codes get `<span id="ms-411a">` anchors.)
- After the form, `<section class="bctc-guidance" id="pp-store">` contains one `<section class="bctc-line-guidance" id="pp-ms-<code>" data-line="<code>">` per line: heading linked back to the row, optional formula (`p.bctc-formula` with linked codes), the official "Nội dung và phương pháp lập" text (from Phụ lục IV, Mục 2) with account links, related accounts list, and a link to the verbatim paragraph in `/ke-toan/che-do-ke-toan/tt99-2025/phu-luc-4/muc-2/#pp-<form>-<code>`.
- B01-DNKLT also has `<section class="bctc-general-guidance" id="pp-chung">`.
- Structured mapping in `lineItems[]`: `code`, `anchor` (row id), `label`, `level`, `isTotal`, `children[]`, `parent`, `accounts[{account, href, title}]`, `guidanceAnchor`, `formula` (text) + `formulaHtml`, `guidanceHtml`, `guidanceSourceHref`, `seeAlso` (interim forms: link to the same line on the annual form, `{href, code, form}`), `note` (`"general"` = see general guidance).
- Suggested UI: clicking a line code opens a popover/panel with that line's guidance section (`#pp-ms-<code>`), showing formula, guidance and account links. Each guidance section is also crawlable HTML (good for SEO).

For the notes forms B09-DN, B09-DNKLT, B09a-DN: headings/paragraphs keep ids (`tm-i`, `tm-v-1`, ...), part headings link to `#pp-<part>` guidance sections (`section.bctc-note-guidance`) holding the official guidance text; structured in `noteParts[]` (`anchor`, `title`, `guidance[{source, html}]`). B09a has `#can-cu`.

### 3. Glossary term references
Term occurrences in standards are marked:
`<span class="term-ref" data-term="kiem-toan-vien" data-term-href="/kiem-toan/thuat-ngu/#term-kiem-toan-vien">kiểm toán viên</span>`
Use `data-term` to look up `glossary/terms.json` and render Crown's own tooltip/popover; `data-term-href` is the link to the definition. Accounting terms resolve to `/ke-toan/thuat-ngu/`, auditing terms to `/kiem-toan/thuat-ngu/`.

Glossary pages: `terms[]` with `id`, `term`, `definitions[{definition, sources[{label, href}]}]` (sources link to the exact definition paragraph, e.g. `/ke-toan/chuan-muc-ke-toan/vas-07/#tn-anh-huong-dang-ke`), `usedIn[{label, href}]`. `contentHtml` renders each term as `<section class="glossary-term" id="term-<id>">`.

### 4. Anchors
Heading ids, paragraph ids (`doan-*`, `dieu-*`, ...), account ids (`tk-*`), column ids (`cot-*`), form ids (`mau-*`), appendix example ids (`mau-phu-luc-*`, `mau-vi-du-*`), BCTC line ids (`ms-*`, `pp-ms-*`) and glossary ids (`tn-*`, `term-*`) are preserved. Every internal link and fragment in the dataset resolves to an existing page and id.

## Images
`<img src="/images/imageN.png">`. Put `images/` at the site root (or rewrite the prefix).

## Build notes
- 292 pages total; 13 are `crown_original` (content must be written by Crown).
- Search: build an index from `title` + text of `contentHtml` (+ glossary terms).
- SEO: one URL per `path`, unique title/description from `title` + `metadata`, breadcrumbs from `tree`, Article/Legislation structured data from `metadata`, sitemap.xml of all paths.
`
