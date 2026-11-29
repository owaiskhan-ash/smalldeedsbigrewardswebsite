#!/usr/bin/env python3
"""Build the small brand assets from the real logo mark.

Everything here is cut from `public/logo/smalldeeds-mark-*.png`, so the
calligraphy is never redrawn:

  public/brand/mark-{coffee,gold}-300.webp   splash screen
  public/brand/mark-{coffee,gold}-96.webp    header
  public/icons/*.png, public/favicon.ico     app icons and favicon

The icons are the mark set on a warm beige tile, drawn at 4x and downsampled so
the curls stay clean at 16 px.

    pip install pillow brotli
    python3 scripts/make-logo.py && python3 scripts/make-brand.py
"""

from __future__ import annotations

import struct
from pathlib import Path

from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parent.parent
LOGO = ROOT / "public" / "logo"
BRAND = ROOT / "public" / "brand"
ICONS = ROOT / "public" / "icons"

SS = 4  # supersampling factor

TILE_TOP = (253, 248, 240)  # #fdf8f0
TILE_BOTTOM = (238, 223, 203)  # warm paper, a shade under the page

MARKS = {
    "coffee": LOGO / "small-deeds-mark-coffee.png",
    "gold": LOGO / "small-deeds-mark-color.png",
}


def trimmed(path: Path) -> Image.Image:
    img = Image.open(path).convert("RGBA")
    return img.crop(img.getbbox())


def flat(mark: Image.Image, rgb: tuple[int, int, int]) -> Image.Image:
    """One solid ink colour, alpha kept: the header mark at 27 px stays crisp."""
    out = Image.new("RGBA", mark.size, rgb + (0,))
    out.putalpha(mark.getchannel("A"))
    return out


def paper(size: int, radius_ratio: float, bleed: bool) -> Image.Image:
    """The beige tile, optionally square-cornered for maskable icons."""
    img = Image.new("RGB", (1, size))
    px = img.load()
    for y in range(size):
        t = y / max(1, size - 1)
        px[0, y] = tuple(round(TILE_TOP[i] + (TILE_BOTTOM[i] - TILE_TOP[i]) * t) for i in range(3))
    img = img.resize((size, size), Image.BILINEAR).convert("RGBA")
    if bleed:
        return img
    mask = Image.new("L", (size, size), 0)
    ImageDraw.Draw(mask).rounded_rectangle(
        [0, 0, size - 1, size - 1], radius=round(size * radius_ratio), fill=255
    )
    out = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    out.paste(img, (0, 0), mask)
    return out


def icon(mark: Image.Image, px: int, ink: float, bleed: bool, radius: float = 0.22) -> Image.Image:
    """One square icon: the mark centred on paper at `ink` of the height."""
    size = px * SS
    canvas = paper(size, radius, bleed)
    h = round(size * ink)
    w = max(1, round(h * mark.width / mark.height))
    scaled = mark.resize((w, h), Image.LANCZOS)
    canvas.alpha_composite(scaled, ((size - w) // 2, (size - h) // 2))
    return canvas.resize((px, px), Image.LANCZOS)


def write_ico(images: list[Image.Image], path: Path) -> None:
    """A multi-size .ico holding PNG entries, one per rendered size."""
    entries, offset = [], 6 + 16 * len(images)
    blobs = []
    for img in images:
        from io import BytesIO

        buf = BytesIO()
        img.save(buf, format="PNG", optimize=True)
        data = buf.getvalue()
        blobs.append(data)
        entries.append(
            struct.pack(
                "<BBBBHHII",
                0 if img.width >= 256 else img.width,
                0 if img.height >= 256 else img.height,
                0,
                0,
                1,
                32,
                len(data),
                offset,
            )
        )
        offset += len(data)
    path.write_bytes(struct.pack("<HHH", 0, 1, len(images)) + b"".join(entries) + b"".join(blobs))


def main() -> None:
    BRAND.mkdir(parents=True, exist_ok=True)
    ICONS.mkdir(parents=True, exist_ok=True)

    coffee = trimmed(MARKS["coffee"])
    gold = trimmed(MARKS["gold"])

    # splash and header marks
    inks = {"coffee": (43, 29, 21), "gold": (211, 162, 116)}
    for name, mark in (("coffee", coffee), ("gold", gold)):
        for w in (300, 80):
            # the splash keeps the original two-tone tint, the header uses one flat ink
            out = mark if w == 300 else flat(mark, inks[name])
            h = round(w * mark.height / mark.width)
            out = out.resize((w, h), Image.LANCZOS)
            out.save(BRAND / f"mark-{name}-{w}.webp", format="WEBP", quality=90, method=6)
            print(f"wrote public/brand/mark-{name}-{w}.webp  {w}x{h}")

    # app icons and the favicon, all from the coffee mark
    targets = [
        ("icon-512.png", 512, 0.70, False),
        ("icon-192.png", 192, 0.70, False),
        ("icon-maskable-512.png", 512, 0.54, True),
        ("apple-touch-icon.png", 180, 0.70, False),
        ("favicon-64.png", 64, 0.74, False),
        ("favicon-32.png", 32, 0.74, False),
        ("favicon-16.png", 16, 0.76, False),
    ]
    for name, px, ink, bleed in targets:
        icon(coffee, px, ink, bleed).save(ICONS / name, optimize=True)
        print(f"wrote public/icons/{name} ({px}x{px})")

    write_ico([icon(coffee, px, 0.74 if px < 64 else 0.70, False) for px in (16, 32, 48)],
              ROOT / "public" / "favicon.ico")
    print("wrote public/favicon.ico (16, 32, 48)")


if __name__ == "__main__":
    main()
