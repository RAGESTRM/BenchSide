"""Build every app icon from the logo artwork in assets/logo-source.png.

Usage: python scripts/make_icons.py

The source is a flat navy tile with a cream flask, a check mark and the word
"BenchSide". The artwork is lifted off the navy, redrawn in cream and placed on
the app's amber accent for each target:

* assets/icon-only.png         legacy launcher icon (full-bleed amber, white flask mark only, flask 80% of the height)
* assets/icon-foreground.png   adaptive icon foreground (capacitor-assets insets it by 16.7%)
* assets/icon-background.png   adaptive icon background (amber)
* assets/splash.png, splash-dark.png
* docs/icons/icon-192.png, icon-512.png (PWA, flask mark only), icon.svg (favicon)
* docs/icons/mark.png          the flask mark alone on a rounded amber tile (favicon)
* docs/js/brand.js             the same mark as a 64 px data URI for the in-app header

Needs numpy and Pillow (pip install numpy pillow). `npx capacitor-assets generate --android` (run in CI) turns the assets/ files into
Android mipmaps.
"""

from __future__ import annotations

import base64
import io
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parents[1]
SRC = ROOT / "assets" / "logo-source.png"
NAVY = (1, 19, 58)  # background of the source artwork
AMBER = (169, 102, 15)  # app accent (--accent): the icons' background
CREAM = (255, 248, 236)  # artwork colour on amber (splash)
WHITE = (255, 255, 255)  # launcher and PWA mark: white for contrast on amber


def lift(img: Image.Image, box: tuple[int, int, int, int], colour=CREAM, floor: float = 0.45) -> Image.Image:
    """Crop `box`, drop the navy background and redraw the artwork in one colour (cream by default).

    Edges keep their anti-aliasing (alpha from the distance to navy). The source's
    tones survive as opacity: the white outline and check stay solid, the pale flask
    contents become slightly see-through, and the slate "text lines" go to about half
    strength, so they read as amber-tinted cream on the amber tile. `floor` raises the faintest tones
    (0.72 keeps the mark close to solid white).
    """
    a = np.asarray(img.convert("RGB").crop(box)).astype(float)
    navy = np.array(NAVY, float)
    edge = np.clip((np.abs(a - navy).max(axis=2) - 12) / 110, 0, 1)
    safe = np.where(edge > 0, edge, 1)[..., None]
    rgb = np.clip(navy + (a - navy) / safe, 0, 255)  # un-premultiplied source colour
    lum = rgb @ np.array([0.299, 0.587, 0.114])
    tone = np.clip((lum - 60) / 190, floor, 1.0)
    alpha = edge * tone
    out = np.dstack([np.broadcast_to(np.array(colour, float), rgb.shape), alpha * 255]).astype(np.uint8)
    return Image.fromarray(out, "RGBA")


def bbox(img: Image.Image, top: int = 0, bottom: int | None = None) -> tuple[int, int, int, int]:
    a = np.asarray(img.convert("RGB")).astype(int)[top:bottom]
    ys, xs = np.where(a.sum(2) > 200)
    pad = 6
    return (xs.min() - pad, ys.min() + top - pad, xs.max() + pad + 1, ys.max() + top + pad + 1)


def place(art: Image.Image, size: int, frac: float, bg=AMBER, radius: int = 0, by_height: bool = False) -> Image.Image:
    """Centre `art` so its larger side (or, with by_height, its height) spans `frac` of a `size` square."""
    s = frac * size / (art.height if by_height else max(art.size))
    a = art.resize((max(1, round(art.width * s)), max(1, round(art.height * s))), Image.LANCZOS)
    canvas = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    if bg is not None:
        if radius:  # draw the tile 4x larger and shrink it so the corners are smooth
            big = Image.new("L", (size * 4, size * 4), 0)
            ImageDraw.Draw(big).rounded_rectangle((0, 0, size * 4 - 1, size * 4 - 1), radius * 4, fill=255)
            canvas.paste(bg + (255,), (0, 0, size, size), big.resize((size, size), Image.LANCZOS))
        else:
            canvas.paste(bg + (255,), (0, 0, size, size))
    canvas.alpha_composite(a, ((size - a.width) // 2, (size - a.height) // 2))
    return canvas


def main() -> None:
    src = Image.open(SRC)
    full = lift(src, bbox(src))
    mark = lift(src, bbox(src, 0, 840), WHITE, 0.72)
    assets, icons = ROOT / "assets", ROOT / "docs" / "icons"

    # 2.8.2: the launcher and PWA icons show the flask mark alone (no wordmark) at 80% of the icon's height;
    # the splash keeps the full logo. capacitor-assets already insets the adaptive foreground (and background)
    # by 16.7%, so the canvas maps onto the visible icon and no 72/108 factor is needed (with it, build 16's
    # mark came out at about 47% of the visible icon).
    place(mark, 1024, 0.80, by_height=True).convert("RGB").save(assets / "icon-only.png")
    place(mark, 1024, 0.80, bg=None, by_height=True).save(assets / "icon-foreground.png")
    Image.new("RGB", (1024, 1024), AMBER).save(assets / "icon-background.png")
    splash = place(full, 2732, 0.30).convert("RGB")
    splash.save(assets / "splash.png")
    splash.save(assets / "splash-dark.png")
    for n in (192, 512):
        place(mark, n, 0.80, by_height=True).save(icons / f"icon-{n}.png")
    place(mark, 128, 0.70, radius=30).save(icons / "mark.png")
    small = io.BytesIO()
    place(mark, 64, 0.70, radius=15).save(small, "PNG", optimize=True)
    (ROOT / "docs" / "js" / "brand.js").write_text(
        "/* Generated by scripts/make_icons.py: the logo mark for the header, inlined so it also shows in Streamlit's frame. */\n"
        f'window.BENCHSIDE_MARK = "data:image/png;base64,{base64.b64encode(small.getvalue()).decode()}";\n',
        encoding="utf-8",
    )
    buf = io.BytesIO()
    place(mark, 256, 0.70, radius=60).save(buf, "PNG")
    b64 = base64.b64encode(buf.getvalue()).decode()
    (icons / "icon.svg").write_text(
        '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 256 256">'
        f'<image width="256" height="256" href="data:image/png;base64,{b64}"/></svg>\n',
        encoding="utf-8",
    )
    print("icons written")


if __name__ == "__main__":
    main()
