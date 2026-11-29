#!/usr/bin/env python3
"""Render the Small Deeds, Big Rewards logo family in HD.

The Arabic calligraphy is hand-drawn artwork, so it is never re-generated: the
original (source/logo-original.png, 948x1060) is lifted off its background,
up-scaled and re-tinted, which keeps every letterform exactly as drawn. Only the
Latin wordmark under the mark is re-typeset, so it stays crisp at any size.

Outputs (public/logo/):
  small-deeds-logo-silver.png    faithful monochrome, silver on near-black
  small-deeds-logo-coffee.png    coffee ink on light beige (brand colourway)
  small-deeds-logo-color.png     gold / copper on deep espresso
  small-deeds-mark-*.png         the mark alone, transparent background

    pip install pillow numpy fonttools brotli
    npm install                      # supplies the Inter variable font
    python3 scripts/make-logo.py
"""

from __future__ import annotations

import sys
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / "source" / "logo-original.png"
OUT = ROOT / "public" / "logo"
FONT_SRC = (
    ROOT / "node_modules" / "@fontsource-variable" / "inter" / "files" / "inter-latin-wght-normal.woff2"
)
FONT_TMP = Path("/tmp/sdbr-fonts/Inter-Variable.ttf")

WIDTH = 2048
HEIGHT = 2250
MARK_SCALE = 2.05
# measured on the source artwork
MARK_BOX = (194, 73, 786, 921)
MARK_BOTTOM = 921 * MARK_SCALE
WORDMARK = "SMALL DEEDS BIG REWARDS"
WORD_TARGET = 1180  # px wide
WORD_CAP = 46  # cap height
WORD_TRACK = 0.25  # em
WORD_GAP = 120  # between mark and cap line

SILVER_LIGHT, SILVER_DARK = (19, 19, 24), (6, 6, 8)
BEIGE_LIGHT, BEIGE_DARK = (253, 247, 236), (231, 216, 199)
ESPRESSO_LIGHT, ESPRESSO_DARK = (48, 30, 18), (16, 11, 8)


# --------------------------------------------------------------------------- utils


def font(weight: int = 300, size: int = 100) -> ImageFont.FreeTypeFont:
    """Inter variable TTF, converted out of the npm package on first use.

    The size has to be baked in at load time, Pillow ignores later writes to
    Font.size, so every call returns a freshly loaded face.
    """
    if not FONT_TMP.exists():
        if not FONT_SRC.exists():
            sys.exit("Inter font missing, run `npm install` first.")
        FONT_TMP.parent.mkdir(parents=True, exist_ok=True)
        from fontTools.ttLib import TTFont

        f = TTFont(str(FONT_SRC))
        f.flavor = None
        f.save(str(FONT_TMP))
    f = ImageFont.truetype(str(FONT_TMP), size)
    f.set_variation_by_axes([weight])
    return f


def solve_size(text: str, target: float, track: float, weight: int) -> float:
    """Font size (px per em) so letter-spaced `text` spans `target`."""
    f = font(weight, 1000)
    natural = sum(f.getlength(ch) for ch in text) / 1000  # in em
    return target / (natural + track * (len(text) - 1))


def wordmark_layer(color, weight: int = 300) -> Image.Image:
    """Crisp letter-spaced wordmark, centred, cap line at WORD_CAP_Y."""
    size = solve_size(WORDMARK, WORD_TARGET, WORD_TRACK, weight)
    f = font(weight, round(size))
    gap = WORD_TRACK * size
    layer = Image.new("RGBA", (WIDTH, HEIGHT), (0, 0, 0, 0))
    d = ImageDraw.Draw(layer)
    x = (WIDTH - WORD_TARGET) / 2
    baseline = MARK_BOTTOM + WORD_GAP + WORD_CAP
    for ch in WORDMARK:
        d.text((x, baseline), ch, font=f, fill=(255, 255, 255, 255), anchor="ls")
        x += f.getlength(ch) + gap
    out = Image.new("RGBA", (WIDTH, HEIGHT), (0, 0, 0, 0))
    out.paste(Image.new("RGBA", (WIDTH, HEIGHT), color), (0, 0), layer.getchannel("A"))
    return out


def vertical_gradient(stops, top: float, bottom: float) -> np.ndarray:
    ys = np.arange(HEIGHT, dtype=np.float32)
    t = np.clip((ys - top) / max(1.0, bottom - top), 0, 1)
    a, b, c = (np.array(s, dtype=np.float32) for s in stops)
    first = t < 0.5
    tt = np.where(first, t / 0.5, (t - 0.5) / 0.5)[:, None, None]
    ramp = np.where(first[:, None, None], a + (b - a) * tt, b + (c - b) * tt)
    return np.repeat(ramp, WIDTH, axis=1)


def radial_bg(inner, outer, cy: float = 0.40, radius: float = 0.80) -> Image.Image:
    ys, xs = np.mgrid[0:HEIGHT, 0:WIDTH].astype(np.float32)
    d = np.hypot((xs - WIDTH / 2) / WIDTH, (ys - cy * HEIGHT) / HEIGHT)
    t = np.clip(d / radius, 0, 1)[..., None]
    a = np.array(inner, dtype=np.float32)
    b = np.array(outer, dtype=np.float32)
    return Image.fromarray((a + (b - a) * t).astype(np.uint8), "RGB")


# ------------------------------------------------------------------ source prep


def mark_art() -> tuple[Image.Image, Image.Image, Image.Image]:
    """Scaled calligraphy (RGB) and a solid, antialiased alpha for it.

    The artwork already carries its own carved shadows, so the alpha is a filled
    silhouette (dilated), that keeps crevices from turning into holes once the
    mark is tinted, while the RGB still supplies the relief.
    """
    src = Image.open(SRC).convert("RGB").crop((0, 0, 948, 935))  # drop the old wordmark
    big = src.resize((round(948 * MARK_SCALE), round(935 * MARK_SCALE)), Image.LANCZOS)
    big = big.filter(ImageFilter.UnsharpMask(radius=3.0, percent=110, threshold=2))

    # median first: the source is a compressed JPEG and its grain would otherwise
    # survive the silhouette and speckle the recoloured mark
    smoothed = big.convert("L").filter(ImageFilter.MedianFilter(5))
    luma = np.asarray(smoothed).astype(np.float32) / 255.0
    solid = (luma > 0.13).astype(np.uint8) * 255
    mask = Image.fromarray(solid, "L").filter(ImageFilter.MaxFilter(9))
    # close the silhouette over the carved crevices, then take back the halo the
    # compressed source leaves around every stroke
    mask = mask.filter(ImageFilter.MinFilter(5)).filter(ImageFilter.GaussianBlur(1.6))
    # the faithful version keeps the artwork's own soft edge
    soft = np.clip((luma - 0.07) / (0.55 - 0.07), 0, 1) ** 0.9
    soft_mask = Image.fromarray((soft * 255).astype(np.uint8), "L")

    # centre the mark on the canvas
    offset = round(WIDTH / 2 - (MARK_BOX[0] + MARK_BOX[2]) / 2 * MARK_SCALE)
    art = Image.new("RGB", (WIDTH, HEIGHT), (0, 0, 0))
    art.paste(big, (offset, 0))
    mask_full = Image.new("L", (WIDTH, HEIGHT), 0)
    mask_full.paste(mask, (offset, 0))
    soft_full = Image.new("L", (WIDTH, HEIGHT), 0)
    soft_full.paste(soft_mask, (offset, 0))
    return art, mask_full, soft_full


def place(img: Image.Image, src: Image.Image, mask: Image.Image, box=None) -> Image.Image:
    out = img.convert("RGBA")
    out.paste(src if src.mode == "RGB" else src.convert("RGB"), (0, 0), mask)
    return out


# ----------------------------------------------------------------------- variants


def build_silver(art: Image.Image, mask: Image.Image) -> Image.Image:
    bg = radial_bg(SILVER_LIGHT, SILVER_DARK, cy=0.42, radius=0.85).convert("RGBA")
    letters = art.filter(ImageFilter.UnsharpMask(radius=5, percent=45, threshold=1)).convert("RGBA")
    bg.alpha_composite(Image.composite(letters, Image.new("RGBA", letters.size, (0, 0, 0, 0)), mask))
    wm = wordmark_layer((236, 236, 242, 255))
    shadow = wm.filter(ImageFilter.GaussianBlur(10)).point(lambda v: int(v * 0.55))
    bg = Image.alpha_composite(bg, shadow)
    return Image.alpha_composite(bg, wm).convert("RGB")


def tinted(art: Image.Image, dark, light) -> Image.Image:
    """Recolour the mark, carrying the original carving over as a light map.

    The artwork's depth lives in its narrow highlights and crevices, so a flat
    tint or a plain luma ramp both read as a silhouette. Instead the source is
    split into broad tone (luma) and local detail (high pass); the tint supplies
    the hue and both shape the metal.
    """
    clean = art.convert("L").filter(ImageFilter.MedianFilter(3)).filter(ImageFilter.GaussianBlur(1.4))
    luma = np.asarray(clean).astype(np.float32) / 255.0
    broad = np.asarray(clean.filter(ImageFilter.GaussianBlur(18))).astype(np.float32) / 255.0
    detail = luma - broad  # -1..1, carries the bevels

    a = np.array(dark, dtype=np.float32)
    b = np.array(light, dtype=np.float32)
    base = a + (b - a) * np.clip(broad * 1.15, 0, 1)[..., None]

    lit = 0.72 + 0.38 * np.clip(luma, 0, 1)[..., None] + 1.45 * detail[..., None]
    letters = np.clip(base * np.clip(lit, 0.25, 1.65), 0, 255).astype(np.uint8)
    return Image.fromarray(letters, "RGB")


def build_coffee(art: Image.Image, mask: Image.Image) -> Image.Image:
    letters = tinted(art, (54, 33, 21), (150, 110, 76))
    bg = radial_bg(BEIGE_LIGHT, BEIGE_DARK, cy=0.38, radius=0.90).convert("RGBA")
    bg = place(bg, letters, mask)
    return Image.alpha_composite(bg, wordmark_layer((88, 56, 38, 255))).convert("RGB")


def build_color(art: Image.Image, mask: Image.Image) -> Image.Image:
    letters = tinted(art, (112, 66, 24), (244, 216, 164))
    bg = radial_bg(ESPRESSO_LIGHT, ESPRESSO_DARK, cy=0.38, radius=0.80).convert("RGBA")
    halo = Image.new("RGBA", (WIDTH, HEIGHT), (0, 0, 0, 0))
    halo.paste(letters.convert("RGBA").point(lambda v: int(v * 0.34)), (0, 0), mask)
    bg = Image.alpha_composite(bg, halo.filter(ImageFilter.GaussianBlur(58)))
    bg = place(bg, letters, mask)
    return Image.alpha_composite(bg, wordmark_layer((242, 216, 170, 255))).convert("RGB")


def build_mark(art: Image.Image, mask: Image.Image, dark, light) -> Image.Image:
    letters = tinted(art, dark, light)
    out = Image.new("RGBA", (WIDTH, HEIGHT), (0, 0, 0, 0))
    out.paste(letters, (0, 0), mask)
    out = out.crop(out.getbbox())
    out.thumbnail((1200, 1200), Image.LANCZOS)
    return out


def family_sheet(lockups: list[Image.Image]) -> Image.Image:
    """One image showing the three colourways side by side (for brand pages)."""
    h = 680
    panels = []
    for img in lockups:
        w = round(img.width * h / img.height)
        panels.append(img.resize((w, h), Image.LANCZOS))
    gap, margin = 34, 40
    width = margin * 2 + sum(p.width for p in panels) + gap * (len(panels) - 1)
    sheet = Image.new("RGB", (width, h + margin * 2), (230, 221, 209))
    x = margin
    for panel in panels:
        sheet.paste(panel, (x, margin))
        x += panel.width + gap
    return sheet


def main() -> None:
    OUT.mkdir(parents=True, exist_ok=True)
    art, mask, soft = mark_art()
    lockups = [build_silver(art, soft), build_coffee(art, mask), build_color(art, mask)]
    for name, img in zip(
        ["small-deeds-logo-silver.png", "small-deeds-logo-coffee.png", "small-deeds-logo-color.png"],
        lockups,
    ):
        img.save(OUT / name, optimize=True)
        print(f"wrote public/logo/{name}  {img.width}x{img.height}")

    sheet = family_sheet(lockups)
    sheet.save(OUT / "small-deeds-logo-family.png", optimize=True)
    print(f"wrote public/logo/small-deeds-logo-family.png  {sheet.width}x{sheet.height}")

    marks = {
        "silver": ((150, 150, 162), (255, 255, 255)),
        "coffee": ((58, 35, 22), (170, 128, 92)),
        "color": ((110, 66, 26), (250, 230, 186)),
    }
    for name, (dark, light) in marks.items():
        m = build_mark(art, mask, dark, light)
        m.save(OUT / f"small-deeds-mark-{name}.png", optimize=True)
        print(f"wrote public/logo/small-deeds-mark-{name}.png  {m.width}x{m.height}")

    # light-weight marks for the splash screen
    # WebP: the same mark as a 30 KB file instead of a 300 KB PNG
    for src, dst in [("coffee", "splash-coffee.webp"), ("color", "splash-gold.webp")]:
        m = build_mark(art, mask, *marks[src])
        m.thumbnail((300, 430), Image.LANCZOS)
        m.save(OUT / dst, format="WEBP", quality=90, method=6)
        print(f"wrote public/logo/{dst}  {m.width}x{m.height}")


if __name__ == "__main__":
    main()
