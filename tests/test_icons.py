import math
import sys
from pathlib import Path
from xml.dom import minidom

import pytest
from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "scripts" / "android"))
import patch_icons  # noqa: E402


def test_nothing_in_the_icon_can_be_cut_off():
    art = Image.open(ROOT / "assets" / "icon-foreground.png").getchannel("A")
    size, px = art.width, art.load()
    far = max(
        math.hypot(x - size / 2, y - size / 2) for y in range(0, size, 4) for x in range(0, size, 4) if px[x, y] > 40
    )
    assert far < size / 2 * 0.9  # inside the circle that round icons show


def test_icon_files_are_written(tmp_path):
    res = tmp_path / "app" / "src" / "main" / "res"
    with pytest.raises(SystemExit):
        patch_icons.patch(tmp_path)
    (res / "mipmap-xhdpi").mkdir(parents=True)
    (res / "mipmap-xhdpi" / "ic_launcher_foreground.png").write_bytes(b"x")
    patch_icons.patch(tmp_path)
    for name in (
        "mipmap-anydpi-v26/ic_launcher.xml",
        "mipmap-anydpi-v26/ic_launcher_round.xml",
        "drawable/ic_benchside_glow.xml",
    ):
        minidom.parse(str(res / name))
    assert Image.open(res / "drawable-nodpi" / "ic_benchside_flask.png").width == 432
    assert "monochrome" in (res / "mipmap-anydpi-v26" / "ic_launcher.xml").read_text()


def test_every_colour_has_its_icon(tmp_path):
    res = tmp_path / "app" / "src" / "main" / "res"
    (res / "mipmap-xhdpi").mkdir(parents=True)
    (res / "mipmap-xhdpi" / "ic_launcher_foreground.png").write_bytes(b"x")
    names = patch_icons.patch(tmp_path)
    for t in patch_icons.themes()[1:]:
        assert f"ic_launcher_{t['id']}.xml" in names
        text = (res / "mipmap-anydpi-v26" / f"ic_launcher_{t['id']}.xml").read_text()
        for kind in ("glow", "flask"):
            assert f"@drawable/ic_benchside_{kind}_{t['id']}" in text
        assert t["glow"][1] in (res / "drawable" / f"ic_benchside_glow_{t['id']}.xml").read_text()
        assert Image.open(res / "drawable-nodpi" / f"ic_benchside_flask_{t['id']}.png").width == 432
        assert Image.open(res / "mipmap-xxxhdpi" / f"ic_launcher_{t['id']}.png").width == 192
