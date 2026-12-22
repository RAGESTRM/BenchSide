"""Finish the launcher icon after `capacitor-assets generate --android`.

capacitor-assets shrinks the adaptive icon's background as well as its art, which leaves an empty rim that shows while a
launcher animates the icon, and its 192 px art is soft on sharp screens. This draws the amber glow edge to edge, uses the
432 px art (assets/launcher-flask.png) and adds the one-colour layer Android 13+ uses for themed icons.

Usage: python3 scripts/android/patch_icons.py android
"""

from __future__ import annotations

import shutil
import sys
from pathlib import Path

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
    return names


if __name__ == "__main__":
    print("patched", ", ".join(patch(Path(sys.argv[1] if len(sys.argv) > 1 else "android"))))
