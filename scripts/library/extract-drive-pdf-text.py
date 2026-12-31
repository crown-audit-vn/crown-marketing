#!/usr/bin/env python3
"""Extract plain text from PDFs under drive-batch2 (embedded text + OCR fallback)."""
from __future__ import annotations

import io
import sys
from pathlib import Path

import pymupdf

try:
    import pytesseract
    from PIL import Image
except ImportError:
    pytesseract = None

DRIVE = Path(
    sys.argv[1]
    if len(sys.argv) > 1
    else "/cursor/stores/bot/drive-batch2"
)
OUT = DRIVE / "extracted"


def page_text(page) -> str:
    t = page.get_text("text") or ""
    if len(t.strip()) >= 80 or pytesseract is None:
        return t
    pix = page.get_pixmap(dpi=96)
    img = Image.open(io.BytesIO(pix.tobytes("png"))).convert("L")
    return pytesseract.image_to_string(img, lang="vie", config="--psm 6 --oem 1")


def extract_pdf(pdf: Path, rel: str = "") -> str:
    doc = pymupdf.open(pdf)
    parts = []
    n = doc.page_count
    for i in range(n):
        if i == 0 or (i + 1) % 5 == 0 or i + 1 == n:
            print(f"  page {i + 1}/{n}", flush=True, file=sys.stderr)
        parts.append(page_text(doc[i]))
    doc.close()
    return "\n\n".join(parts)


def main() -> None:
    targets = list(DRIVE.rglob("*.pdf"))
    if len(sys.argv) > 2:
        sub = sys.argv[2]
        if sub.endswith(".pdf"):
            cand = DRIVE / sub
            targets = [cand] if cand.is_file() else [p for p in targets if str(p).endswith(sub)]
        else:
            targets = [p for p in targets if sub in str(p)]
    for pdf in sorted(targets):
        rel = pdf.relative_to(DRIVE)
        out = OUT / f"{rel}.plain.txt"
        if out.exists() and out.stat().st_size > 500:
            continue
        print("extract", rel, file=sys.stderr)
        text = extract_pdf(pdf, str(rel))
        if len(text.strip()) < 100:
            print("skip (empty)", rel, file=sys.stderr)
            continue
        out.parent.mkdir(parents=True, exist_ok=True)
        out.write_text(text, encoding="utf-8")
        print("wrote", rel, len(text), flush=True)


if __name__ == "__main__":
    main()