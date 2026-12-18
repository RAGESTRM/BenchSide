"""The app's drawn screens come from the approved boards in design/: the generated file must be up to date."""

import importlib.util
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]


def _port():
    spec = importlib.util.spec_from_file_location("port_boards", ROOT / "scripts" / "port_boards.py")
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    return mod


def test_every_board_exists():
    mod = _port()
    for name in mod.BOARDS:
        assert (ROOT / "design" / f"{name}.dc.html").exists(), name


def test_generated_screens_match_the_boards():
    mod = _port()
    gen = (ROOT / "docs" / "js" / "boards-gen.js").read_text(encoding="utf-8")
    for name in mod.BOARDS:
        b = mod.convert(name)
        assert f'BSBoards.register("{name}"' in gen
        assert b["js"].strip()[:200] in gen, f"{name}: run python scripts/port_boards.py"


def test_boards_drop_their_own_bottom_bar():
    mod = _port()
    for name in mod.BOARDS:
        assert 'aria-label="Sections"' not in mod.convert(name)["html"], name
