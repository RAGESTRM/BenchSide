"""Compose the README pictures from plain app screenshots.

Usage: python scripts/make_screenshots.py FOLDER   (FOLDER holds 780 x 1688 phone shots and one tablet shot, tablet.png)
Writes screenshots/*.png and *.jpg. Run by hand, not in CI. Needs Pillow.
"""

from __future__ import annotations

import sys
from pathlib import Path

from PIL import Image, ImageDraw, ImageFilter

OUT = Path(__file__).resolve().parents[1] / "screenshots"
INK, PAPER = (22, 32, 28), (246, 238, 222)
SINGLES = {
    "protocol-run": "run",
    "plate-map": "plate",
    "gel": "gel",
    "calibration-curve": "curve",
    "statistics": "stats",
    "cell-culture": "culture",
    "cell-counter": "cells",
    "master-mix": "mix",
    "medium": "buffer",
    "rpm-rcf": "rcf",
    "sequence": "seq",
    "dark": "dark_tools",
}


def rounded(size: tuple[int, int], r: int) -> Image.Image:
    big = Image.new("L", (size[0] * 3, size[1] * 3))
    ImageDraw.Draw(big).rounded_rectangle((0, 0, big.width - 1, big.height - 1), r * 3, fill=255)
    return big.resize(size, Image.LANCZOS)


def framed(im: Image.Image, w: int, r: int, edge: int) -> Image.Image:
    """The screen with round corners inside a thin dark phone edge."""
    im = im.convert("RGB").resize((w, round(im.height * w / im.width)), Image.LANCZOS)
    out = Image.new("RGBA", (im.width + 2 * edge, im.height + 2 * edge), INK + (0,))
    out.paste(INK, (0, 0, *out.size), rounded(out.size, r + edge))
    out.paste(im, (edge, edge), rounded(im.size, r))
    return out


def drop(page: Image.Image, im: Image.Image, x: int, y: int, blur: int = 26, k: float = 0.28) -> None:
    a = Image.new("L", page.size)
    a.paste(im.getchannel("A"), (x, y + blur // 2))
    a = a.filter(ImageFilter.GaussianBlur(blur)).point(lambda v: int(v * k))
    page.paste(INK, (0, 0), a)
    page.paste(im, (x, y), im)


def backdrop(w: int, h: int) -> Image.Image:
    page = Image.new("RGB", (w, h), PAPER)
    glow = Image.new("L", (w // 8, h // 8))
    d = ImageDraw.Draw(glow)
    d.ellipse((-w // 40, -h // 20, w // 20, h // 9), fill=150)
    d.ellipse((w // 11, h // 22, w // 6, h // 6), fill=120)
    page.paste((236, 188, 120), (0, 0), glow.filter(ImageFilter.GaussianBlur(w // 70)).resize((w, h), Image.BICUBIC))
    return page


def save(im: Image.Image, name: str) -> None:
    """Full colour: a reduced palette turns the amber red."""
    path = OUT / (f"{name}.jpg" if im.mode == "RGB" else f"{name}.png")
    im.save(path, **({"quality": 92, "subsampling": 0, "optimize": True} if im.mode == "RGB" else {"optimize": True}))
    print(path.name, im.size, round(path.stat().st_size / 1024), "KB")


def main(src: Path) -> None:
    OUT.mkdir(exist_ok=True)
    for old in [*OUT.glob("*.png"), *OUT.glob("*.jpg")]:
        old.unlink()
    w, h = 2000, 950
    page = backdrop(w, h)
    row = [("plate", 326, 118), ("run", 356, 82), ("home", 390, 40), ("tools", 356, 82), ("gel", 326, 118)]
    gap = 34
    x = (w - sum(q + 14 for _, q, _ in row) - gap * (len(row) - 1)) // 2
    for name, q, y in row:
        ph = framed(Image.open(src / f"{name}.png"), q, 34, 7)
        drop(page, ph, x, y)
        x += ph.width + gap
    save(page, "overview")
    for name, shot in SINGLES.items():
        ph = framed(Image.open(src / f"{shot}.png"), 420, 36, 6)
        save(ph, name)
    tab = framed(Image.open(src / "tablet.png"), 1580, 26, 12)
    page = backdrop(1800, tab.height + 150)
    drop(page, tab, (page.width - tab.width) // 2, 66, 34)
    save(page, "tablet")


if __name__ == "__main__":
    main(Path(sys.argv[1]))
