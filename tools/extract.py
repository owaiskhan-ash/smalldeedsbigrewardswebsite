#!/usr/bin/env python3
"""Extract "Small Deeds With Big Rewards" (PDF) into structured JSON for the reader app.

The source PDF is an Apple Pages export. Arabic runs are stored glyph-by-glyph in
visual order, so a naive text dump shuffles the words.  We rebuild them by sorting
each line's Arabic glyphs right-to-left by x position and converting the Arabic
presentation forms (NFKC) back into normal letters.

Usage: python3 tools/extract.py [input.pdf] [output.json]
"""
from __future__ import annotations

import json
import os
import re
import sys
import unicodedata

import pymupdf

DEFAULT_SRC = os.path.join(os.path.dirname(__file__), "..", "source", "small-deeds-with-big-rewards.pdf")
SRC = sys.argv[1] if len(sys.argv) > 1 else os.path.normpath(DEFAULT_SRC)
DST = sys.argv[2] if len(sys.argv) > 2 else "data/hadiths.json"

MARKS = "\u064B-\u0655\u0670\u06D6-\u06ED"
ARABIC_RANGES = ((0x0600, 0x06FF), (0xFB50, 0xFDFF), (0xFE70, 0xFEFF))


def is_ar(ch: str) -> bool:
    o = ord(ch)
    return any(a <= o <= b for a, b in ARABIC_RANGES)


def is_salawat_symbol(ch: str) -> bool:
    return ch == "\ufdfa"


def is_mark(ch: str) -> bool:
    return re.match(f"[{MARKS}\ufe70-\ufe7f]", ch) is not None


def clean_arabic(s: str) -> str:
    s = unicodedata.normalize("NFKC", s)
    s = s.replace("\u200e", " ").replace("\u200f", " ")
    s = re.sub(r"\s+", " ", s).strip()
    # a space wedged between a letter and its own vowel mark is an extraction artifact
    for _ in range(3):
        s = re.sub(rf" (?=[{MARKS}])", "", s)
    s = re.sub(rf"^[{MARKS}\s]+", "", s)
    s = re.sub(rf"[{MARKS}\s]+$", "", s)
    # tatweel + alef wasla noise
    s = s.replace("\u0640", "").replace("\u0671", "\u0627")
    # normalise the Persian/Urdu letter forms used by the source document
    s = s.replace("\u06cc", "\u064a").replace("\u06a9", "\u0643").replace("\u06be", "\u0647")
    # rebuild the Allah ligature broken over two glyphs
    s = re.sub(r"الل\s*[\u0651\u064e]?\s*ه", "\u0627\u0644\u0644\u0647", s)
    s = re.sub(r"\s+", " ", s).strip()
    return s


def clean_english(s: str) -> str:
    s = s.replace("\xa0", " ").replace("\u200e", "").replace("\u200f", "")
    s = "".join(ch for ch in s if (not is_ar(ch) or ch == "\ufdfa") and not is_mark(ch))
    s = re.sub(r"[ \t]+", " ", s)
    s = re.sub(r"\s+([,.;:!?)\]])", r"\1", s)
    s = re.sub(r"\(\s+", "(", s)
    return s.strip()


def arabic_run(chars) -> str:
    """Rebuild logical-order Arabic from glyphs that the PDF stores in visual order."""
    marks = [c for c in chars if is_mark(c["c"]) or c["c"] in "\u0653\u0654\u0655"]
    bases = [c for c in chars if c not in marks]
    bases.sort(key=lambda c: -c["bbox"][0])  # right-to-left == logical order
    if not bases:
        return ""
    attached: dict[int, list] = {i: [] for i in range(len(bases))}
    for m in marks:
        mx = m["bbox"][0]
        best, best_d = None, 1e9
        for i, b in enumerate(bases):
            x0, x1 = b["bbox"][0], b["bbox"][2]
            d = 0 if x0 - 0.5 <= mx <= x1 + 0.5 else min(abs(mx - x0), abs(mx - x1))
            if d < best_d:
                best, best_d = i, d
        if best is not None and best_d < 4:
            attached[best].append(m["c"])

    out: list[str] = []
    prev_x0 = None
    for i, b in enumerate(bases):
        if prev_x0 is not None and prev_x0 - b["bbox"][2] > 2.5:
            out.append(" ")
        out.append(b["c"])
        for mk in attached[i]:
            out.append(mk)
        prev_x0 = b["bbox"][0]
    return "".join(out)


def read_lines(page):
    """Return visual lines with rebuilt Arabic + English text."""
    out = []
    for block in page.get_text("rawdict")["blocks"]:
        if block["type"] != 0:
            continue
        for line in block["lines"]:
            chars = [c for sp in line["spans"] for c in sp["chars"]]
            if not chars:
                continue
            fonts = {sp["font"] for sp in line["spans"]}
            sizes = {round(sp["size"], 1) for sp in line["spans"]}
            bold = any("Bold" in f for f in fonts)
            ar_all = [c for c in chars if is_ar(c["c"])]
            n_ar = len([c for c in ar_all if not is_salawat_symbol(c["c"])])
            n_en = len([c for c in chars if not is_ar(c["c"]) and not c["c"].isspace()])
            # the salawat glyph belongs with whichever script dominates the line
            keep_salawat_in_ar = n_ar >= n_en
            ar = [c for c in ar_all if keep_salawat_in_ar or not is_salawat_symbol(c["c"])]
            en_chars = [c for c in chars if (not is_ar(c["c"]) or (not keep_salawat_in_ar and is_salawat_symbol(c["c"])))]
            ar_raw = arabic_run(ar) if ar else ""
            en = "".join(c["c"] for c in sorted(en_chars, key=lambda c: c["bbox"][0]))
            out.append(
                {
                    "page": page.number,
                    "block": block["number"],
                    "y": round(line["bbox"][1], 1),
                    "ar_raw": ar_raw,
                    "en": " ".join(clean_english(en).split()),
                    "bold": bold,
                    "size": max(sizes) if sizes else 0,
                    "n_ar": n_ar,
                    "n_en": n_en,
                }
            )
    return out


HEAD_RE = re.compile(r"^\s*(\d{1,3})\s*[.:)\u2013-]+\s*(.+)$")
CHAP_RE = re.compile(r"^\s*CHAPTER\s+(\d+)\s*[:\-\u2013]+\s*(.+)$", re.I)
REF_RE = re.compile(r"^\s*ref(?:e|r)+ence[s]?\s*[:\-\u2013]*\s*", re.I)
BULLET_INLINE_RE = re.compile(r"^\s*(?:\(?([a-z]{1,2}|[ivxIVX]{1,4})[.)]|\u2022|[-*])\s+(?=\S)")
BULLET_MARK_RE = re.compile(r"^\s*(?:\(?([a-z]{1,2}|[ivxIVX]{1,4})[.)]?|\u2022)\s*$")


def is_bullet_marker(line) -> bool:
    en = line["en"]
    if line["n_ar"] or len(en) > 4:
        return False
    return bool(BULLET_MARK_RE.match(en))


def is_uppercase_heading(line) -> bool:
    en = line["en"]
    letters = [c for c in en if c.isalpha()]
    if len(letters) < 8:
        return False
    up = sum(1 for c in letters if c.isupper())
    return up / len(letters) > 0.85 and line["bold"]


def main() -> None:
    doc = pymupdf.open(SRC)
    # content begins on the page that carries the first CHAPTER heading together with
    # the first numbered hadith heading (the front matter pages are the table of contents)
    # The front matter repeats every chapter + hadith title as a plain table of
    # contents, so the body starts at the *last* page that opens with "CHAPTER 1".
    start = 0
    for i, page in enumerate(doc):
        for line in page.get_text().splitlines():
            if CHAP_RE.match(line) and int(CHAP_RE.match(line).group(1)) == 1:
                start = i
                break

    entries: list[dict] = []
    chapters: dict[int, dict] = {}
    cur: dict | None = None
    last_kind: str | None = None
    pending_bullet = False
    prev_y = prev_page = None

    TERMINAL = (".", ":", ";", "!", "?", "\u201d", "\u2019", ")'", '"')

    def add_block(kind: str, text: str, force_new: bool = False):
        nonlocal last_kind
        if not text:
            return
        assert cur is not None
        bs = cur["content"]
        joined = " ".join(bs[-1].get("text", "") for _ in [0]) if bs else ""
        if (
            bs
            and not force_new
            and kind in ("p", "h")
            and bs[-1]["t"] == kind
            and not joined.rstrip().endswith(TERMINAL)
        ):
            bs[-1]["text"] += " " + text
        else:
            bs.append({"t": kind, "text": text})
        last_kind = kind

    for pno in range(start, len(doc)):
        for line in read_lines(doc[pno]):
            en = line["en"].strip()
            ar = line["ar_raw"]
            if not en and not ar:
                continue
            if re.fullmatch(r"\d{1,3}", en) and not ar:
                continue  # page number

            m = CHAP_RE.match(en)
            if m:
                n = int(m.group(1))
                chapters[n] = {"number": n, "title": m.group(2).strip(), "subtitle": ""}
                cur = None
                last_kind = "chapter"
                continue

            def looks_like_heading(text: str, line) -> bool:
                letters = [c for c in text if c.isalpha()]
                if not letters:
                    return False
                return sum(1 for c in letters if c.isupper()) / len(letters) > 0.75

            if (
                last_kind == "chapter"
                and en and not ar
                and looks_like_heading(en, line)
                and not HEAD_RE.match(en)
            ):
                ch = chapters[max(chapters)]
                if en.startswith("(") and not ch["subtitle"]:
                    ch["subtitle"] = en.strip("() ")
                else:
                    ch["title"] += " " + en
                continue

            if last_kind in ("chapter", "heading") and cur is not None and en and not ar:
                if last_kind == "chapter":
                    ch = chapters[max(chapters)]
                    # continuation of the chapter heading ("... & ETERNAL" / "REWARDS")
                    if line["bold"] and not HEAD_RE.match(en):
                        if en.startswith("(") and not ch["subtitle"]:
                            ch["subtitle"] = en.strip("() ")
                        else:
                            ch["title"] += " " + en
                        continue
                # title wrap for the current hadith heading
                if (
                    last_kind == "heading"
                    and cur is not None
                    and looks_like_heading(en, line)
                    and not HEAD_RE.match(en)
                    and not REF_RE.match(en)
                    and not cur["title"].rstrip().endswith((".", "!", "?"))
                ):
                    cur["title"] += " " + en
                    continue

            m = HEAD_RE.match(en)
            if m and (line["bold"] or line["size"] >= 11.5) and not ar:
                num = int(m.group(1))
                if 1 <= num <= 130:
                    title = m.group(2).strip()
                    title = re.sub(r"^[.:;\s]+", "", title)
                    cur = {
                        "number": num,
                        "title": title,
                        "chapter": max(chapters) if chapters else 1,
                        "content": [],
                    }
                    entries.append(cur)
                    last_kind = "heading"
                    pending_bullet = False
                    continue

            if cur is None:
                continue

            # --- Arabic paragraph -------------------------------------------------
            if ar and (line["n_ar"] >= max(3, line["n_en"] * 0.7)):
                cur["content"].append({"t": "ar_raw", "text": ar})
                last_kind = "ar"
                pending_bullet = False
                continue

            # --- reference --------------------------------------------------------
            if REF_RE.match(en):
                text = REF_RE.sub("", en).strip()
                text = re.sub(r"^[-\u2013:,\s]+", "", text)
                cur["content"].append({"t": "ref", "text": text})
                last_kind = "ref"
                prev_y = line["y"]
                prev_page = line["page"]
                continue
            if last_kind == "ref" and en and not is_uppercase_heading(line):
                prev = cur["content"][-1]
                close = (
                    line["page"] == prev_page
                    and 0 <= line["y"] - prev_y <= 20
                    and not prev["text"].rstrip().endswith((".", "]"))
                )
                if close or en.startswith("("):
                    prev["text"] += " " + en
                    prev_y = line["y"]
                    continue

            if ar:  # inline Arabic inside an English line (salawat, short duas)
                inline = clean_arabic(ar)
                if re.search(r"\(\s*\)", en):
                    en = re.sub(r"\(\s*\)", "(\ufdfa)", en, count=1)
                elif inline and "\ufdfa" not in en:
                    cur["content"].append({"t": "ar_raw", "text": ar})

            if not en:
                continue

            # --- bullets ----------------------------------------------------------
            if is_bullet_marker(line):
                pending_bullet = True
                continue
            bm = BULLET_INLINE_RE.match(en)
            if bm and len(en) > len(bm.group(0)) + 2:
                text = en[bm.end():].strip()
                if cur["content"] and cur["content"][-1]["t"] == "list":
                    cur["content"][-1]["items"].append(text)
                else:
                    cur["content"].append({"t": "list", "items": [text]})
                last_kind = "list"
                continue
            if pending_bullet:
                pending_bullet = False
                if cur["content"] and cur["content"][-1]["t"] == "list":
                    cur["content"][-1]["items"].append(en)
                else:
                    cur["content"].append({"t": "list", "items": [en]})
                last_kind = "list"
                continue
            if cur["content"] and cur["content"][-1]["t"] == "list":
                last_item = cur["content"][-1]["items"][-1]
                if not last_item.rstrip().endswith((".", ";", "!", "?", "\u201d")):
                    cur["content"][-1]["items"][-1] += " " + en
                    continue

            if is_uppercase_heading(line):
                if cur["content"] and cur["content"][-1]["t"] == "h" and len(en) < 30:
                    cur["content"][-1]["text"] += " " + en
                else:
                    cur["content"].append({"t": "h", "text": en})
                last_kind = "h"
                continue

            add_block("p", en)


    # ------------------------------------------------------------------ finalise
    result = []
    seen: set[int] = set()
    for e in entries:
        if e["number"] in seen:
            continue
        seen.add(e["number"])
        content = []
        arabic_parts = []
        for b in e["content"]:
            if b["t"] == "ar_raw":
                arabic_parts.append(b["text"])
                txt = clean_arabic(b["text"])
                if txt:
                    if content and content[-1]["t"] == "ar":
                        content[-1]["text"] = clean_arabic(content[-1]["text"] + " " + txt)
                    else:
                        content.append({"t": "ar", "text": txt})
                continue
            if b["t"] == "list":
                b["items"] = [" ".join(i.split()) for i in b["items"] if re.search(r"[A-Za-z]{2}", i)]
                if b["items"]:
                    content.append(b)
                continue
            if re.search(r"[A-Za-z]{2}", b.get("text", "")):
                content.append(b)
        arabic = clean_arabic(" ".join(arabic_parts))
        title = re.sub(r"\s+", " ", e["title"]).strip(" .:")
        title = re.sub(r"^[.:;\s]+", "", title)
        # capitalise smartly, keep existing acronyms
        refs = [b["text"] for b in content if b["t"] == "ref"]
        plain = " ".join(
            ([title] + [b.get("text", "") for b in content] + [" ".join(b.get("items", [])) for b in content])
        )
        result.append(
            {
                "id": e["number"],
                "chapter": e["chapter"],
                "title": title,
                "arabic": arabic,
                "references": refs,
                "content": content,
                "search": re.sub(r"[\ufdfa\u064b-\u0652]", "", plain).lower(),
            }
        )
    typo_fix = {
        "sitntig": "sitting",
        "blotetd": "blotted",
        "ofefr": "offer",
        "afetr": "after",
        "fifeten": "fifteen",
        "Refrence": "Reference",
        "says says": "says",
    }

    def proofread(text: str) -> str:
        for bad, good in typo_fix.items():
            text = re.sub(rf"\b{bad}\b", good, text)
        # house style: the book text carries no em dashes
        text = re.sub(r"\s*\u2014\s*", ", ", text)
        return text

    for r in result:
        r["title"] = proofread(r["title"])
        for b in r["content"]:
            if b["t"] == "list":
                b["items"] = [proofread(i) for i in b["items"]]
            elif "text" in b:
                b["text"] = proofread(b["text"])

    result.sort(key=lambda x: x["id"])

    chapter_list = []
    for n in sorted(chapters):
        chapter_list.append(
            {
                "number": n,
                "title": re.sub(r"\s+", " ", chapters[n]["title"]).strip(),
                "subtitle": chapters[n]["subtitle"].strip(),
                "count": sum(1 for r in result if r["chapter"] == n),
            }
        )

    os.makedirs(os.path.dirname(DST) or ".", exist_ok=True)
    payload = {
        "meta": {
            "title": "Small Deeds With Big Rewards",
            "subtitle": "100 authentic deeds that carry immense reward",
            "chapters": chapter_list,
            "total": len(result),
        },
        "hadiths": result,
    }
    with open(DST, "w", encoding="utf-8") as fh:
        json.dump(payload, fh, ensure_ascii=False, indent=1)
    print(f"wrote {DST}: {len(result)} hadiths, {len(chapter_list)} chapters")
    for c in chapter_list:
        print("  ", c["number"], c["title"], "|", c["subtitle"], "->", c["count"])
    missing = [i for i in range(1, 101) if i not in seen]
    print("missing ids:", missing)
    print("arabic:", sum(1 for r in result if r["arabic"]), "refs:", sum(1 for r in result if r["references"]))


if __name__ == "__main__":
    main()
