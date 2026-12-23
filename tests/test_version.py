import json
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]


def test_versions_agree():
    package = json.loads((ROOT / "package.json").read_text(encoding="utf-8"))["version"]
    lock = json.loads((ROOT / "package-lock.json").read_text(encoding="utf-8"))["version"]
    app = re.search(r'BENCHSIDE_VERSION\s*=\s*"([^"]+)"', (ROOT / "docs" / "index.html").read_text(encoding="utf-8"))
    assert app and app.group(1) == package == lock
