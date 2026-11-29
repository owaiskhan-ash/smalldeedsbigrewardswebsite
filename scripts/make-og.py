#!/usr/bin/env python3
"""Render the 1200x630 social share cards.

Four options, all built from the real logo artwork (never an AI redraw, which
would scramble the calligraphy):

  og-coffee.png   beige editorial, coffee mark on the left
  og-gold.png     espresso and gold, same layout
  og-lockup.png   minimal, just the full lockup on beige
  og-quote.png    a line from the collection, serif italic

    pip install pillow numpy fonttools brotli
    npm install
    python3 scripts/make-og.py
"""

from __future__ import annotations

import sys
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "public" / "og"
LOGO = ROOT / "public" / "logo"
TMP = Path("/tmp/sdbr-fonts")

W, H = 1200, 630
SITE = "sdbr.justsimpleapps.online"

BEIGE = (243, 233, 220)
BEIGE_LIGHT = (252, 246, 236)
COFFEE = (111, 78, 55)
COFFEE_DEEP = (74, 48, 34)
INK = (43, 29, 21)
INK_SOFT = (91, 67, 52)
MUTED = (130, 106, 90)
ESPRESSO = (18, 13, 9)
ESPRESSO_LIGHT = (46, 29, 18)
CREAM = (243, 233, 220)
GOLD = (216, 176, 122)


# --------------------------------------------------------------------------- fonts


def ttf(pkg: str, name: str) -> Path:
    """Unpack a Fontsource woff2 into a TTF once."""
    dst = TMP / f"{name}.ttf"
    if not dst.exists():
        src = ROOT / "node_modules" / "@fontsource-variable" / pkg / "files" / f"{name}.woff2"
        if not src.exists():
            sys.exit(f"{name} missing, run `npm install` first.")
        TMP.mkdir(parents=True, exist_ok=True)
        from fontTools.ttLib import TTFont

        f = TTFont(str(src))
        f.flavor = None
        f.save(str(dst))
    return dst


def face(kind: str, size: int, weight: int = 400) -> ImageFont.FreeTypeFont:
    match kind:
        case "display":
            f = ImageFont.truetype(str(ttf("fraunces", "fraunces-latin-wght-normal")), size)
        case "italic":
            f = ImageFont.truetype(str(ttf("fraunces", "fraunces-latin-wght-italic")), size)
        case _:
            f = ImageFont.truetype(str(ttf("inter", "inter-latin-wght-normal")), size)
    f.set_variation_by_axes([weight])
    return f


# --------------------------------------------------------------------------- drawing


def bg_radial(inner, outer, cx=0.5, cy=0.42, radius=0.85) -> Image.Image:
    ys, xs = np.mgrid[0:H, 0:W].astype(np.float32)
    d = np.hypot((xs - cx * W) / W, (ys - cy * H) / H) / radius
    t = np.clip(d, 0, 1)[..., None]
    a = np.array(inner, dtype=np.float32)
    b = np.array(outer, dtype=np.float32)
    return Image.fromarray((a + (b - a) * t).astype(np.uint8), "RGB")


def tracked(draw, text, font, x, y, tracking, fill, anchor="ls"):
    """Letter-spaced text, returns the width used."""
    for ch in text:
        draw.text((x, y), ch, font=font, fill=fill, anchor=anchor)
        x += font.getlength(ch) + tracking
    return x - tracking


def tracked_width(text, font, tracking):
    return float(sum(font.getlength(c) for c in text) + tracking * (len(text) - 1))


def wrap(text: str, font, max_w: float) -> list[str]:
    words, lines, line = text.split(), [], ""
    for w in words:
        trial = f"{line} {w}".strip()
        if font.getlength(trial) <= max_w or not line:
            line = trial
        else:
            lines.append(line)
            line = w
    if line:
        lines.append(line)
    return lines


def paste_mark(base: Image.Image, name: str, height: int, x: int, y: int) -> None:
    mark = Image.open(LOGO / name)
    width = round(mark.width * height / mark.height)
    mark = mark.resize((width, height), Image.LANCZOS)
    base.paste(mark, (x, y), mark)


# --------------------------------------------------------------------------- cards


def card_editorial(dark: bool) -> Image.Image:
    if dark:
        img = bg_radial(ESPRESSO_LIGHT, ESPRESSO, cy=0.45, radius=0.95)
        mark, accent, title_c, sub_c, rule = "small-deeds-mark-color.png", GOLD, CREAM, (196, 176, 152), (255, 255, 255, 40)
        mark_x, mark_h = 92, 400
    else:
        img = bg_radial(BEIGE_LIGHT, BEIGE, cy=0.40, radius=0.95)
        mark, accent, title_c, sub_c, rule = "small-deeds-mark-coffee.png", COFFEE, INK, INK_SOFT, (43, 29, 21, 38)
        mark_x, mark_h = 92, 400

    d = ImageDraw.Draw(img, "RGBA")
    paste_mark(img, mark, mark_h, mark_x, (H - mark_h) // 2)

    # hairline divider
    rule_layer = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    ImageDraw.Draw(rule_layer).line([(452, 150), (452, 480)], fill=rule, width=1)
    img = Image.alpha_composite(img.convert("RGBA"), rule_layer)
    d = ImageDraw.Draw(img, "RGBA")

    x = 512
    eyebrow = face("ui", 17, 600)
    tracked(d, "100 AHADITH  ·  8 CHAPTERS", eyebrow, x, 168, 2.6, accent + (255,))

    l1, l2 = face("display", 82, 560), face("italic", 82, 520)
    d.text((x - 3, 214), "Small deeds,", font=l1, fill=title_c + (255,), anchor="la")
    d.text((x - 3, 296), "big rewards.", font=l2, fill=(accent if not dark else GOLD) + (255,), anchor="la")

    sub = face("ui", 21, 400)
    body = "Authentic narrations on the quiet, everyday acts that carry an immense reward."
    y = 420
    for line in wrap(body, sub, W - x - 74)[:2]:
        d.text((x, y), line, font=sub, fill=sub_c + (255,), anchor="la")
        y += 31

    small = face("ui", 16, 500)
    d.text((x, 552), SITE, font=small, fill=(MUTED if not dark else (150, 134, 116)) + (255,), anchor="la")
    return img.convert("RGB")


def card_lockup() -> Image.Image:
    """Minimal: the mark alone, the wordmark typeset under it, one thin frame."""
    img = bg_radial(BEIGE_LIGHT, BEIGE, cy=0.42, radius=1.05).convert("RGBA")
    d = ImageDraw.Draw(img, "RGBA")
    d.rectangle([26, 26, W - 27, H - 27], outline=(111, 78, 55, 42), width=1)

    mark_h = 356
    mark_w = round(840 * mark_h / 1200)
    paste_mark(img, "small-deeds-mark-coffee.png", mark_h, (W - mark_w) // 2, 60)

    wm = face("ui", 34, 300)
    text = "SMALL DEEDS BIG REWARDS"
    tw = tracked_width(text, wm, 34 * 0.24)
    tracked(d, text, wm, (W - tw) / 2, 496, 34 * 0.24, COFFEE + (255,))

    small = face("ui", 14, 500)
    label = "100 AHADITH  ·  OFFLINE-FIRST  ·  " + SITE
    tw = tracked_width(label, small, 2.2)
    tracked(d, label, small, (W - tw) / 2, 566, 2.2, (138, 114, 96, 255))
    return img.convert("RGB")


def card_quote() -> Image.Image:
    img = bg_radial((252, 245, 234), (238, 226, 210), cy=0.34, radius=0.95).convert("RGBA")
    d = ImageDraw.Draw(img, "RGBA")

    paste_mark(img, "small-deeds-mark-coffee.png", 168, (W - round(840 * 168 / 1200)) // 2, 44)

    quote = "In every step he takes, the reward of a year of fasting and standing in prayer."
    qf = face("italic", 46, 470)
    lines = wrap(quote, qf, 920)[:2]
    y = 268 if len(lines) == 2 else 290
    for line in lines:
        tw = qf.getlength(line)
        d.text(((W - tw) / 2, y), line, font=qf, fill=INK + (255,), anchor="la")
        y += 58

    rule_y = y + 22
    d.line([(W / 2 - 26, rule_y), (W / 2 + 26, rule_y)], fill=(111, 78, 55, 90), width=1)

    credit = face("ui", 17, 500)
    line = "Hadith 1 of 100  ·  Jami' at-Tirmidhi 496"
    tw = tracked_width(line, credit, 1.4)
    tracked(d, line, credit, (W - tw) / 2, rule_y + 46, 1.4, COFFEE + (255,))

    small = face("ui", 15, 500)
    tw = tracked_width(SITE, small, 2.0)
    tracked(d, SITE, small, (W - tw) / 2, 572, 2.0, (150, 128, 112, 255))
    return img.convert("RGB")


def contact_sheet(cards: list[tuple[str, Image.Image]]) -> Image.Image:
    """All four cards on one sheet, for choosing between them."""
    gap, pad, label_h = 22, 26, 46
    cw, ch = W, H
    cols, rows = 2, 2
    sheet = Image.new(
        "RGB",
        (pad * 2 + cw * cols + gap * (cols - 1), pad * 2 + (ch + label_h) * rows + gap * (rows - 1)),
        (238, 230, 218),
    )
    d = ImageDraw.Draw(sheet)
    small = face("ui", 19, 600)
    for i, (label, img) in enumerate(cards):
        x = pad + (i % cols) * (cw + gap)
        y = pad + (i // cols) * (ch + label_h + gap)
        sheet.paste(img, (x, y))
        d.text((x + 2, y + ch + 26), label.upper(), font=small, fill=(120, 96, 80))
    return sheet


def main() -> None:
    OUT.mkdir(parents=True, exist_ok=True)
    cards = [
        ("og-coffee.png", card_editorial(dark=False)),
        ("og-gold.png", card_editorial(dark=True)),
        ("og-lockup.png", card_lockup()),
        ("og-quote.png", card_quote()),
    ]
    for name, img in cards:
        img.save(OUT / name, optimize=True)
        print(f"wrote public/og/{name}  {img.width}x{img.height}")

    sheet = contact_sheet([(n.removesuffix(".png").removeprefix("og-"), i) for n, i in cards])
    sheet.save(OUT / "og-options.png", optimize=True)
    print(f"wrote public/og/og-options.png  {sheet.width}x{sheet.height}")


if __name__ == "__main__":
    main()
