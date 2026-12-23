"""Draw every app icon from one vector: the BenchSide flask with its tick, on amber.

Usage: python scripts/make_icons.py      (needs Pillow and playwright with chromium; run by hand, not in CI)

* assets/icon-only.png         legacy launcher icon
* assets/icon-foreground.png   adaptive icon foreground: the canvas is the visible icon, so the art stays inside the
                               circle every phone shape shows (nothing is cut off on round or rounded-square icons)
* assets/launcher-flask.png    the same art at the sharpest size Android draws (used by scripts/android/patch_icons.py)
* assets/icon-background.png   adaptive icon background (scripts/android/patch_icons.py draws the same glow edge to edge)
* assets/splash.png, splash-dark.png   the still picture Android shows before the animated opening (docs/js/splash.js)
* assets/launcher/<id>.png, <id>-flat.png   the launcher art and the flat icon for each other colour in docs/js/theme.js
* docs/icons/*, docs/js/brand.js       browser, header and login marks
"""

from __future__ import annotations

import base64
import io
import sys
from pathlib import Path

from PIL import Image
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "scripts" / "android"))
from patch_android import themes  # noqa: E402

CENTRE = (212, 250)  # the optical middle of the artwork, which is drawn on a 512 grid
TICK = '<path d="M245 356L284 396L393 288" fill="none" stroke="{c}" stroke-width="{w}" stroke-linecap="round" stroke-linejoin="round"/>'
ART = f"""<defs><mask id="cut" maskUnits="userSpaceOnUse" x="-200" y="-200" width="912" height="912">
<rect x="-200" y="-200" width="912" height="912" fill="#fff"/>{TICK.format(c="#000", w=80)}</mask>
<clipPath id="in"><path d="M179 100V172Q179 186 171 198L80 352C66 377 80 404 104 404H330C356 404 372 388 372 366L258 198Q250 186 250 172V100Z"/></clipPath>
<linearGradient id="lq" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FBE3B8"/><stop offset="1" stop-color="#F2BE62"/></linearGradient></defs>
<g mask="url(#cut)"><g clip-path="url(#in)">
<path d="M60 300C104 306 140 298 176 282 214 265 250 264 286 279 296 283 306 288 316 290V420H60Z" fill="url(#lq)"/></g>
<path fill="none" stroke="#fff" stroke-width="36" d="M162 98V170Q162 184 154 196L46 352C20 392 48 438 90 438H335C372 438 394 408 389 366C386 352 380 344 374 335L275 196Q267 184 267 170V98"/>
<rect x="108" y="55" width="213" height="53" rx="26.5" fill="#fff"/></g>{TICK.format(c="#fff", w=40)}"""
GLOW = """<defs><linearGradient id="bg" x1=".15" y1="0" x2=".85" y2="1"><stop offset="0" stop-color="#C67C1A"/>
<stop offset=".55" stop-color="#A9660F"/><stop offset="1" stop-color="#8A4F08"/></linearGradient></defs>"""


def svg(scale: float, bg: str = "glow", radius: int = 0) -> str:
    """The art at `scale` on a 512 tile. bg: glow (amber gradient), flat (splash amber), none, or only (no art)."""
    fill = {"glow": "url(#bg)", "only": "url(#bg)", "flat": "#A9660F"}.get(bg)
    tile = f'{GLOW}<rect width="512" height="512" rx="{radius}" fill="{fill}"/>' if fill else ""
    art = (
        ""
        if bg == "only"
        else f'<g transform="translate(256 256) scale({scale}) translate({-CENTRE[0]} {-CENTRE[1]})">{ART}</g>'
    )
    return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">{tile}{art}</svg>'


def tinted(markup: str, t: dict) -> str:
    """The same drawing in another colour of docs/js/theme.js."""
    top = "#" + "".join(f"{round(int(t['pale'][i : i + 2], 16) * 0.7 + 255 * 0.3):02X}" for i in (1, 3, 5))
    swaps = {
        "#C67C1A": t["glow"][0],
        "#A9660F": t["glow"][1],
        "#8A4F08": t["glow"][2],
        "#FBE3B8": top,
        "#F2BE62": t["amb"],
    }
    for a, b in swaps.items():
        markup = markup.replace(a, b)
    return markup


def main() -> None:
    assets, icons = ROOT / "assets", ROOT / "docs" / "icons"
    with sync_playwright() as p:
        browser = p.chromium.launch()

        def draw(markup: str, size: int) -> Image.Image:
            page = browser.new_page(viewport={"width": size, "height": size})
            page.set_content(
                f'<body style="margin:0;background:transparent"><style>svg{{display:block;width:{size}px;height:{size}px}}</style>{markup}'
            )
            shot = Image.open(io.BytesIO(page.screenshot(omit_background=True))).convert("RGBA")
            page.close()
            return shot

        draw(svg(0.8), 1024).convert("RGB").save(assets / "icon-only.png")
        draw(svg(0.8, "none"), 1024).save(assets / "icon-foreground.png")
        draw(svg(0.8, "none"), 432).save(assets / "launcher-flask.png")
        draw(svg(0, "only"), 1024).convert("RGB").save(assets / "icon-background.png")
        still = draw(svg(0.22, "flat"), 2732).convert("RGB")
        still.save(assets / "splash.png")
        still.save(assets / "splash-dark.png")
        (assets / "launcher").mkdir(exist_ok=True)
        for t in themes()[1:]:
            draw(tinted(svg(0.8, "none"), t), 432).save(assets / "launcher" / f"{t['id']}.png", optimize=True)
            draw(tinted(svg(0.8, radius=112), t), 192).save(assets / "launcher" / f"{t['id']}-flat.png", optimize=True)
        for n in (192, 512):
            draw(svg(0.8), n).save(icons / f"icon-{n}.png")
        draw(svg(0.92, radius=120), 128).save(icons / "mark.png")
        small = io.BytesIO()
        draw(svg(0.92, radius=120), 96).save(small, "PNG", optimize=True)
        browser.close()
    (icons / "icon.svg").write_text(svg(0.92, radius=120) + "\n", encoding="utf-8")
    (ROOT / "docs" / "js" / "brand.js").write_text(
        "/* Generated by scripts/make_icons.py: the logo mark for the header, inlined so it also shows in Streamlit's frame. */\n"
        f'window.BENCHSIDE_MARK = "data:image/png;base64,{base64.b64encode(small.getvalue()).decode()}";\n',
        encoding="utf-8",
    )
    print("icons written")


if __name__ == "__main__":
    main()
