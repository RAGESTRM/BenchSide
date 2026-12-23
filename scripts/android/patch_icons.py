"""Finish the launcher icon after `capacitor-assets generate --android`.

capacitor-assets shrinks the adaptive icon's background as well as its art, which leaves an empty rim that shows while a
launcher animates the icon, and its 192 px art is soft on sharp screens. This draws the amber glow edge to edge, uses the
432 px art (assets/launcher-flask.png) and adds the one-colour layer Android 13+ uses for themed icons.

Every other colour in docs/js/theme.js gets the same icon in its own colour (assets/launcher/<id>.png), as
ic_launcher_<id>, for the launcher entries that patch_android.py writes.

Usage: python3 scripts/android/patch_icons.py android
"""

from __future__ import annotations

import shutil
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from patch_android import themes  # noqa: E402

THEMED = Path(__file__).resolve().parents[2] / "assets" / "launcher"
ART = Path(__file__).resolve().parents[2] / "assets" / "launcher-flask.png"
GLOW = """<?xml version="1.0" encoding="utf-8"?>
<shape xmlns:android="http://schemas.android.com/apk/res/android" android:shape="rectangle">
    <gradient android:type="linear" android:angle="315" android:startColor="#C67C1A" android:centerColor="#A9660F" android:endColor="#8A4F08" />
</shape>
"""
ICON = """<?xml version="1.0" encoding="utf-8"?>
<adaptive-icon xmlns:android="http://schemas.android.com/apk/res/android">
    <background android:drawable="@drawable/ic_benchside_glow" />
    <foreground>
        <inset android:drawable="@drawable/ic_benchside_flask" android:inset="16.7%" />
    </foreground>
    <monochrome>
        <inset android:drawable="@drawable/ic_benchside_flask" android:inset="16.7%" />
    </monochrome>
</adaptive-icon>
"""


def patch(android: Path) -> list[str]:
    res = android / "app" / "src" / "main" / "res"
    if not list(res.glob("mipmap-*/ic_launcher_foreground.png")):
        raise SystemExit("No ic_launcher_foreground.png: run capacitor-assets generate --android first")
    (res / "drawable").mkdir(parents=True, exist_ok=True)
    (res / "drawable" / "ic_benchside_glow.xml").write_text(GLOW, encoding="utf-8")
    (res / "drawable-nodpi").mkdir(exist_ok=True)
    shutil.copyfile(ART, res / "drawable-nodpi" / "ic_benchside_flask.png")
    folder = res / "mipmap-anydpi-v26"
    folder.mkdir(parents=True, exist_ok=True)
    names = ["ic_launcher.xml", "ic_launcher_round.xml"]
    for name in names:
        (folder / name).write_text(ICON, encoding="utf-8")
    old = res / "mipmap-xxxhdpi"  # Android 7 and older: one flat picture
    old.mkdir(parents=True, exist_ok=True)
    for t in themes()[1:]:
        k = t["id"]
        glow = GLOW
        for was, now in zip(("#C67C1A", "#A9660F", "#8A4F08"), t["glow"], strict=True):
            glow = glow.replace(was, now)
        (res / "drawable" / f"ic_benchside_glow_{k}.xml").write_text(glow, encoding="utf-8")
        shutil.copyfile(THEMED / f"{k}.png", res / "drawable-nodpi" / f"ic_benchside_flask_{k}.png")
        icon = ICON.replace("ic_benchside_glow", f"ic_benchside_glow_{k}").replace(
            "ic_benchside_flask", f"ic_benchside_flask_{k}"
        )
        (folder / f"ic_launcher_{k}.xml").write_text(icon, encoding="utf-8")
        shutil.copyfile(THEMED / f"{k}-flat.png", old / f"ic_launcher_{k}.png")
        names.append(f"ic_launcher_{k}.xml")
    return names


if __name__ == "__main__":
    print("patched", ", ".join(patch(Path(sys.argv[1] if len(sys.argv) > 1 else "android"))))
