#!/usr/bin/env python3
"""Generate Louis XIV–style hero frame border (WebP + PNG) with transparent sight."""
from __future__ import annotations

import math
import os

try:
    from PIL import Image, ImageDraw, ImageFilter
except ImportError:
    raise SystemExit("pip install Pillow") from None

W, H = 800, 1060
# Gilt band thickness in asset pixels (~12% of width → ~88% sight for mat + art).
BORDER = 72
OUT = os.path.join(os.path.dirname(__file__), "..", "public", "images", "brand")


def lerp(a: float, b: float, t: float) -> float:
    return a + (b - a) * t


def gold_rgb(t: float) -> tuple[int, int, int]:
    t = max(0.0, min(1.0, t))
    if t < 0.25:
        return (int(lerp(255, 232, t / 0.25)), int(lerp(246, 200, t / 0.25)), int(lerp(208, 120, t / 0.25)))
    if t < 0.55:
        u = (t - 0.25) / 0.3
        return (int(lerp(232, 196, u)), int(lerp(200, 150, u)), int(lerp(120, 72, u)))
    u = (t - 0.55) / 0.45
    return (int(lerp(196, 140, u)), int(lerp(150, 100, u)), int(lerp(72, 42, u)))


def wood_rgb(t: float) -> tuple[int, int, int]:
    t = max(0.0, min(1.0, t))
    return (int(lerp(74, 34, t)), int(lerp(58, 28, t)), int(lerp(24, 12, t)))


def draw_frame() -> Image.Image:
    im = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    draw = ImageDraw.Draw(im)

    # Wood underlay band
    draw.rectangle((0, 0, W, H), fill=(34, 26, 12, 255))
    inner = (BORDER, BORDER, W - BORDER, H - BORDER)
    draw.rectangle(inner, fill=(0, 0, 0, 0))

    # Carved depth: inner shadow on sight edge
    for i in range(18):
        t = i / 17
        c = wood_rgb(0.35 + t * 0.4)
        alpha = int(220 - t * 120)
        draw.rectangle(
            (BORDER + i, BORDER + i, W - BORDER - i, H - BORDER - i),
            outline=(*c, alpha),
            width=1,
        )

    # Gilt moldings (concentric)
    rings = [
        (6, 0.12),
        (14, 0.28),
        (24, 0.48),
        (34, 0.72),
        (44, 0.88),
    ]
    for off, tone in rings:
        col = gold_rgb(tone)
        draw.rectangle(
            (off, off, W - off, H - off),
            outline=(*col, 235),
            width=3,
        )

    def corner_cartouche(cx: float, cy: float, flip_x: int, flip_y: int) -> None:
        pts = []
        for deg in range(0, 91, 4):
            rad = math.radians(deg)
            r = BORDER * 0.55 + math.sin(rad * 3) * 8
            x = cx + flip_x * r * math.cos(rad)
            y = cy + flip_y * r * math.sin(rad)
            pts.append((x, y))
        for i in range(1, len(pts)):
            t = i / len(pts)
            draw.line([pts[i - 1], pts[i]], fill=gold_rgb(0.2 + t * 0.5), width=4)
        # Shell / acanthus lobes
        for k, (ox, oy, sc) in enumerate([(18, 22, 1), (42, 12, 0.85), (12, 48, 0.75)]):
            bx = cx + flip_x * ox
            by = cy + flip_y * oy
            draw.ellipse(
                (bx - 14 * sc, by - 10 * sc, bx + 14 * sc, by + 10 * sc),
                fill=gold_rgb(0.35 + k * 0.15) + (210,),
                outline=gold_rgb(0.75) + (255,),
                width=2,
            )

    corner_cartouche(BORDER * 0.55, BORDER * 0.55, 1, 1)
    corner_cartouche(W - BORDER * 0.55, BORDER * 0.55, -1, 1)
    corner_cartouche(BORDER * 0.55, H - BORDER * 0.55, 1, -1)
    corner_cartouche(W - BORDER * 0.55, H - BORDER * 0.55, -1, -1)

    # Highlight stroke on outer lip
    draw.rectangle((2, 2, W - 2, H - 2), outline=gold_rgb(0.95) + (180,), width=2)

    im = im.filter(ImageFilter.GaussianBlur(radius=0.2))

    # Transparent sight (mask: opaque border band, clear center)
    mask = Image.new("L", (W, H), 255)
    md = ImageDraw.Draw(mask)
    md.rectangle(inner, fill=0)
    clear = Image.new("RGBA", im.size, (0, 0, 0, 0))
    im = Image.composite(im, clear, mask)
    return im


def main() -> None:
    os.makedirs(OUT, exist_ok=True)
    frame = draw_frame()
    png_path = os.path.join(OUT, "louis-xiv-hero-frame.png")
    webp_path = os.path.join(OUT, "louis-xiv-hero-frame.webp")
    frame.save(png_path, optimize=True)
    frame.save(webp_path, quality=92, method=6)
    print("wrote", png_path, webp_path)


if __name__ == "__main__":
    main()