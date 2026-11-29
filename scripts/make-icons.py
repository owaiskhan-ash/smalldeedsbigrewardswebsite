#!/usr/bin/env python3
"""Draw the app icons (coffee + beige) into public/icons.

Pure Pillow, no SVG renderer needed: the mark is a rounded square with a warm
coffee gradient, a thin gold ring, an eight-point star and a small centre
diamond — the same shape as public/icon.svg. Everything is drawn at 4x and
downsampled so the edges stay smooth.

    pip install pillow
    python3 scripts/make-icons.py
"""

from __future__ import annotations

import math
from pathlib import Path

from PIL import Image, ImageDraw

OUT = Path(__file__).resolve().parent.parent / "public" / "icons"
SS = 4  # supersampling factor

TOP = (111, 78, 55)  # #6f4e37 coffee
BOTTOM = (36, 19, 9)  # #241309 espresso
RING = (232, 201, 156)  # warm gold, stroked at low opacity
STAR = (233, 200, 148)  # #e9c894
CORE = (59, 36, 23)  # dark centre diamond


def gradient(size: int) -> Image.Image:
    img = Image.new("RGB", (1, size))
    px = img.load()
    for y in range(size):
        t = y / max(1, size - 1)
        px[0, y] = tuple(round(TOP[i] + (BOTTOM[i] - TOP[i]) * t) for i in range(3))
    return img.resize((size, size), Image.BILINEAR)


def star_points(cx: float, cy: float, outer: float, inner: float, points: int = 8):
    verts = []
    step = math.pi / points
    for i in range(points * 2):
        r = outer if i % 2 == 0 else inner
        a = -math.pi / 2 + i * step
        verts.append((cx + r * math.cos(a), cy + r * math.sin(a)))
    return verts


def draw_icon(px: int, radius_ratio: float = 14 / 64, bleed: bool = False) -> Image.Image:
    """Render one square icon at `px` pixels."""
    size = px * SS
    base = gradient(size).convert("RGBA")
    canvas = Image.new("RGBA", (size, size), (0, 0, 0, 0))

    if bleed:
        # maskable icons must survive any mask: full-bleed background, small mark
        canvas.alpha_composite(base)
    else:
        mask = Image.new("L", (size, size), 0)
        ImageDraw.Draw(mask).rounded_rectangle(
            [0, 0, size - 1, size - 1], radius=round(size * radius_ratio), fill=255
        )
        canvas.paste(base, (0, 0), mask)

    layer = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    d = ImageDraw.Draw(layer)
    scale = 0.78 if bleed else 1.0
    c = size / 2
    u = size / 64 * scale  # one SVG unit in device pixels

    # thin ring
    ring_r = 22 * u
    d.ellipse(
        [c - ring_r, c - ring_r, c + ring_r, c + ring_r],
        outline=RING + (90,),
        width=max(1, round(0.9 * u)),
    )

    # eight point star
    d.polygon(star_points(c, c, outer=20.4 * u, inner=8.1 * u), fill=STAR + (255,))

    # centre diamond
    h = 6.4 * u
    d.polygon([(c, c - h), (c + h, c), (c, c + h), (c - h, c)], fill=CORE + (255,))

    canvas.alpha_composite(layer)
    return canvas.resize((px, px), Image.LANCZOS)


def main() -> None:
    OUT.mkdir(parents=True, exist_ok=True)
    targets = [
        ("icon-192.png", 192, False),
        ("icon-512.png", 512, False),
        ("icon-maskable-512.png", 512, True),
        ("apple-touch-icon.png", 180, False),
        ("favicon-64.png", 64, False),
        ("favicon-32.png", 32, False),
    ]
    for name, px, bleed in targets:
        img = draw_icon(px, bleed=bleed)
        img.save(OUT / name, optimize=True)
        print(f"wrote public/icons/{name} ({px}x{px})")


if __name__ == "__main__":
    main()
