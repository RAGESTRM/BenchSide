#!/usr/bin/env python3
"""Build docs/js/flask.js from the uploaded cell-culture-flask.html (the wave data is copied as is)."""
import json, re, subprocess, pathlib
HERE = pathlib.Path(__file__).parent; OUT = HERE.parent.parent / "docs" / "js" / "flask.js"
src = (HERE / "cell-culture-flask.html").read_text()
lit = re.search(r"const D = (\{.*?\});\s*\nconst N", src, re.S).group(1)
data = subprocess.run(["node", "-e", "const D=" + lit + ";console.log(JSON.stringify(D))"], capture_output=True, text=True, check=True).stdout.strip()
OUT.write_text((HERE / "flask.tpl.js").read_text().replace("@@DATA@@", data))
print("wrote", OUT, OUT.stat().st_size)
