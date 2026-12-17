"""Syntax-check docs/index.html inline scripts and docs/js/*.js with Node.

Usage: python scripts/check_js.py [path/to/index.html]
Exits non-zero if Node reports a syntax error.
"""

from __future__ import annotations

import re
import subprocess
import sys
import tempfile
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent


def main() -> int:
    page = Path(sys.argv[1]) if len(sys.argv) > 1 else ROOT / "docs" / "index.html"
    html = page.read_text(encoding="utf-8")
    scripts = re.findall(r"<script>(.*?)</script>", html, flags=re.S)
    if not scripts:
        print(f"No inline scripts found in {page}")
        return 1
    for i, code in enumerate(scripts, 1):
        with tempfile.NamedTemporaryFile("w", suffix=".js", delete=False, encoding="utf-8") as fh:
            fh.write(code)
        result = subprocess.run(["node", "--check", fh.name], capture_output=True, text=True)
        Path(fh.name).unlink(missing_ok=True)
        if result.returncode:
            print(f"Script {i} in {page.name} failed:\n{result.stderr}")
            return result.returncode
    for js in sorted((page.parent / "js").glob("*.js")):
        result = subprocess.run(["node", "--check", str(js)], capture_output=True, text=True)
        if result.returncode:
            print(f"{js.name} failed:\n{result.stderr}")
            return result.returncode
    print(f"OK: {len(scripts)} inline script(s) in {page.name} and docs/js/*.js parse cleanly")
    return 0


if __name__ == "__main__":
    sys.exit(main())
