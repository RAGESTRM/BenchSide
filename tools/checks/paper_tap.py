"""The notebook paper belongs on pages only. Opens every tool and its example, and lists buttons and fields that carry the paper pattern."""

import ast
import os
import sys

sys.path.insert(0, os.environ.get("TAP", os.path.dirname(os.path.abspath(__file__))))
from harness import H  # noqa: E402

HERE = os.path.dirname(os.path.abspath(__file__))
ns = {}
for n in ast.parse(open(os.path.join(HERE, "back_tap.py")).read()).body:
    if isinstance(n, ast.Assign) and getattr(n.targets[0], "id", "") in ("ALL", "EX"):
        exec(ast.unparse(n), ns)
h = H("/tmp/paper")
pg, C = h.pg, h.check
BAD = (
    "()=>{"
    + ns["ALL"]
    + """return E.filter(e=>vis(e)&&e.matches('button,[role=button],input,select,textarea,a')&&/20px 20px/.test(getComputedStyle(e).backgroundSize)
  &&/linear-gradient/.test(getComputedStyle(e).backgroundImage)).map(e=>e.getAttribute('aria-label')||e.innerText||e.tagName)}"""
)
found, seen = {}, 0
for r in pg.evaluate("TOOLS.filter(t=>!t.hidden).map(t=>t.href)") + ["protocols", "tools", "settings", "home"]:
    h.go("#" + r.lstrip("#"), 500)
    for part in ("page", "example"):
        if part == "example":
            pg.evaluate(ns["EX"])
            pg.wait_for_timeout(700)
        seen += 1
        bad = pg.evaluate(BAD)
        if bad:
            found[f"{r} {part}"] = bad
C(f"{seen} screens: no button or field is painted as paper", not found, found)
C("no errors", not h.errs, h.errs[:3])
