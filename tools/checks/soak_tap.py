"""Left open and used all day: many trips through every tool, watching memory, leftover page parts and timers. usage: soak_tap.py [rounds]"""

import os
import sys

sys.path.insert(0, os.environ.get("TAP", os.path.dirname(os.path.abspath(__file__))))
from harness import H  # noqa: E402

N = int(sys.argv[1]) if len(sys.argv) > 1 else 8
h = H("/tmp/soak")
pg, C = h.pg, h.check
cdp = h.ctx.new_cdp_session(pg)
R = pg.evaluate("TOOLS.filter(t=>!t.hidden).map(t=>t.href)") + ["protocols", "tools", "settings", "home"]


def look():
    cdp.send("HeapProfiler.collectGarbage")
    cdp.send("HeapProfiler.collectGarbage")
    m = {x["name"]: x["value"] for x in cdp.send("Performance.getMetrics")["metrics"]}
    return (
        round(m["JSHeapUsedSize"] / 1e6, 1),
        int(m["Nodes"]),
        int(m["JSEventListeners"]),
        pg.evaluate("document.getAnimations().length"),
    )


cdp.send("Performance.enable")
seen = []
for n in range(N):
    for r in R:
        pg.evaluate("r=>{location.hash=r}", r)
        pg.wait_for_timeout(110)
    pg.wait_for_timeout(700)
    seen.append(look())
    print(n + 1, "MB, parts, listeners, animations:", seen[-1])
a, b = seen[1], seen[-1]
C(f"{N * len(R)} pages opened, memory settles", b[0] < a[0] * 1.35 + 4, (a, b))
C("no leftover page parts", b[1] < a[1] * 1.35 + 500, (a, b))
C("no piled-up listeners", b[2] < a[2] * 1.35 + 200, (a, b))
C("no piled-up animations", b[3] <= a[3] + 4, (a, b))
C("back depth is zero", pg.evaluate("BSBack.depth()") == 0)
C("no errors", not h.errs, h.errs[:3])
