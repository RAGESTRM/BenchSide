"""The Calibration curve tool on the screen, with random toy standards: what it shows is compared with SciPy. Lines, S-curves up and down,
exponentials and an own formula, weighted or not, in small and large units; replicate columns from a table; warnings. usage: curve_tap.py [seed]"""

import json
import re
import sys
import warnings

import numpy as np
from scipy import stats
from scipy.optimize import brentq, curve_fit

sys.path.insert(0, "/home/claude/tap")
from harness import H

warnings.filterwarnings("ignore")
R = np.random.default_rng(int(sys.argv[1]) if len(sys.argv) > 1 else 5)
h = H()
pg = h.pg
bad = n = 0


def ok(what, good, more=""):
    global bad, n
    n += 1
    if not good:
        bad += 1
        print("  FAIL", what, str(more)[:420], flush=True)


SUP = str.maketrans("⁰¹²³⁴⁵⁶⁷⁸⁹⁻", "0123456789-")
N = r"([−-]?[\d.]+(?:×10[⁰¹²³⁴⁵⁶⁷⁸⁹⁻]+)?)"


def num(t):
    m = re.fullmatch(r"([−-]?[\d.]+)(?:×10([⁰¹²³⁴⁵⁶⁷⁸⁹⁻]+))?", t)
    return float(m[1].replace("−", "-")) * 10.0 ** int((m[2] or "⁰").translate(SUP))


same = lambda a, b, t=6e-4: abs(a - b) <= t * abs(b) + 1e-300
hill = lambda x, b, t, e, s: b + (t - b) / (1 + (e / np.where(x > 0, x, 1e-300)) ** s)
KIND = {
    "linear": (lambda x, m, b: m * x + b, [0.013, 0.05], [(1, -1), (1, 0)], ["Slope (m)", "Intercept (b)"], [0, 5, 10, 25, 50, 100]),
    "exp": (lambda x, a, b: a * np.exp(b * x), [1.2, 0.35], [(1, 0), (0, -1)], ["Scale (a)", "Rate (b)"], [0, 1, 2, 3, 4, 5, 6, 7]),
    "hill": (hill, [0.08, 2.4, 14, 1.3], [(1, 0), (1, 0), (0, 1), (0, 0)], ["Bottom", "Top", "EC₅₀", "Hill slope"], [0, 0.5, 2, 6, 15, 40, 120, 300]),
    "fall": (hill, [2.4, 0.08, 14, 1.3], [(1, 0), (1, 0), (0, 1), (0, 0)], ["Top", "Bottom", "EC₅₀", "Hill slope"], [0, 0.5, 2, 6, 15, 40, 120, 300]),
    "custom": (lambda x, v, k: v * x / (k + x), [120, 16], [(1, 0), (0, 1)], ["Vmax", "Km"], [2, 5, 10, 25, 50, 100]),
}
READ = "()=>document.querySelector('#bsScreen>.bs-board').shadowRoot.querySelector('.dc-root').innerText.replace(/\\s+/g,' ')"
SET = "f=>{const c=BSBoards.current(),o=(c.__host.comp||c);return 1}"
h.go("#curve", 900)
pg.evaluate("[...document.querySelector('#bsScreen>.bs-board').shadowRoot.querySelectorAll('button')].find(b=>/Example curve/.test(b.textContent)).click()")
pg.wait_for_timeout(700)
T = pg.evaluate(READ)
ok("the example", "y = 0.006446·x + 0.02048" in T and "43.37" in T and "± 2.48" in T, T[:600])
ok("the example has no warnings", "▲" not in T, T[:900])
STATE = "()=>JSON.parse(JSON.stringify(BSBoards.current().state))"
key = pg.evaluate("()=>{const s=BSBoards.current().state;return Object.keys(s).find(k=>Array.isArray(s[k])&&s[k].some&&s[k].some(x=>x&&x.kind==='curve'))}")


def show(it):
    pg.evaluate("([k,it])=>{const c=BSBoards.current(),l=c.state[k].slice(),i=l.findIndex(x=>x.kind==='curve');l[i]=Object.assign({},l[i],it);c.setState({[k]:l,sheet:null})}", [key, it])
    pg.wait_for_timeout(120)
    a = pg.evaluate(READ)
    pg.evaluate("()=>BSBoards.current().setState({sheet:'details'})")
    pg.wait_for_timeout(120)
    b = pg.evaluate(READ)
    pg.evaluate("()=>BSBoards.current().setState({sheet:null})")
    return a, b


for kind, (f, p0, un, names, x0) in KIND.items():
    for xs, ys in ((0, 0), (-9, 0), (6, 3), (0, -6)):
        for how in ("", "x", "x2"):
            p = [v * R.uniform(0.8, 1.25) for v in p0]
            x = np.repeat(np.array(x0, float), 2)
            y = f(x, *p)
            y = y + R.normal(0, 0.01, len(x)) * np.ptp(y) * (0.4 + y / y.max())
            x, y = np.array([float(f"{v:.6g}") for v in x]), np.array([float(f"{v:.6g}") for v in y])
            low = x[x > 0].min()
            q = p
            for k in range(60 if how and kind != "linear" else 1):  # lines: 1/x of the standard; curves: 1/y of the fitted curve, until settled
                g = list(q)
                z = (lambda v: np.maximum(v, low)) if kind == "linear" else (lambda v, g=g: np.maximum(np.abs(f(v, *g)), np.abs(y).max() * 1e-3)) if k else (lambda v: 1.0 + 0 * v)
                wt = {"": lambda v: 1.0 + 0 * v, "x": lambda v, z=z: 1 / z(v), "x2": lambda v, z=z: 1 / z(v) ** 2}[how]
                mw = wt(x).mean()
                w = wt(x) / mw
                q, c = curve_fit(f, x, y, p0=q, sigma=1 / np.sqrt(w), method="lm", ftol=1e-15, xtol=1e-15, gtol=1e-15, maxfev=99999)
            s = np.sqrt((w * (y - f(x, *q)) ** 2).sum() / (len(x) - len(q)))
            xt = float(np.median(x) * 1.2)
            sig = float(f"{f(np.array([xt]), *q)[0]:.5g}")
            inv = brentq(lambda v: float(f(np.array([v]), *q)[0]) - sig, x[x > 0].min() * 0.01, x.max() * 1.2, xtol=1e-14)

            def sd(v):
                g = np.array([(f(np.array([v]), *[a + (d if i == j else 0) for i, a in enumerate(q)])[0] - f(np.array([v]), *[a - (d if i == j else 0) for i, a in enumerate(q)])[0]) / (2 * d) for j, d in enumerate(np.abs(q) * 1e-5)])
                return np.sqrt(s**2 / (wt(np.array([v]))[0] / mw) + g @ c @ g)

            t = stats.t.ppf(0.975, len(x) - len(q))
            gap = lambda v: abs(f(np.array([v]), *q)[0] - sig) - t * sd(v)

            def edge(way):  # walk away from the reading until the band no longer holds the signal
                a = inv
                for k in range(4000):
                    b = a * 1.01**way if f is hill else a + way * np.ptp(x) / 2000
                    if gap(b) > 0:
                        return brentq(gap, min(a, b), max(a, b), xtol=1e-14)
                    a = b

            lo, hi = edge(-1), edge(1)
            if lo is None or hi is None:
                print("  no edge", kind, xs, ys, how, sig, inv, lo, hi, [float(gap(inv * k)) for k in (0.1, 0.5, 1, 2, 5)], q, t * sd(inv), flush=True)
                lo, hi = lo or np.nan, hi or np.nan
            U, V = 10.0**xs, 10.0**ys
            pts = [dict(x=float(f"{a*U:.10g}"), y=float(f"{b*V:.10g}")) for a, b in zip(x, y)]
            it = dict(model="hill" if kind == "fall" else kind, weight=how, forceOrigin=False, sig=5, pts=pts, xLabel="", yLabel="", customExpr="Vmax*x/(Km+x)", customParams={"Vmax": 1, "Km": 1}, fitted=False, samples=[dict(id="s1", name="U", dir="yx", val=sig * V, dil=2)])
            a, b = show(it)
            if kind == "custom":
                pg.evaluate("[...document.querySelector('#bsScreen>.bs-board').shadowRoot.querySelectorAll('button')].find(b=>/^Fit (parameters|again)/.test(b.textContent.trim())).click()")
                pg.wait_for_timeout(250)
                a, b = show({})
            tag = f"{kind} weight {how or 'none'} units {xs},{ys}"
            for i, nm in enumerate(names):
                m = re.search(re.escape(nm) + " " + N + " ± " + N, b)
                want = q[i] * V ** un[i][0] * U ** un[i][1] * (-1 if kind == "fall" and nm == "Hill slope" else 1)
                err = np.sqrt(c[i, i]) * V ** un[i][0] * U ** un[i][1]
                ok(f"{tag}: {nm}", m and same(num(m[1]), want) and same(num(m[2]), err, 1.5e-3), (m and m[0], want, err))
            m = re.search(r"× 2 " + N + " amount · (?:± " + N + r" \(95%\)|95%: " + N + " to " + N + ")", a)
            good = m and same(num(m[1]), 2 * inv * U)
            if good and m[2]:
                good = same(num(m[2]), (hi - lo) / 2 * 2 * U, 3e-3)
            elif good:
                good = same(num(m[3]), 2 * lo * U, 2e-3) and same(num(m[4]), 2 * hi * U, 2e-3)
            ok(f"{tag}: unknown and its interval", good, (m and m[0], 2 * inv * U, 2 * lo * U, 2 * hi * U, a[-700:]))
            m = re.search("R² " + N + " Adjusted", b)
            my = np.average(y, weights=w)
            ok(f"{tag}: R²", m and same(num(m[1]), 1 - (w * (y - f(x, *q)) ** 2).sum() / (w * (y - my) ** 2).sum(), 2e-5), m and m[0])
print("models done", n - bad, "of", n, flush=True)
# a low standard that a high R² hides, and weighting that repairs it
x = [1, 2, 5, 10, 50, 100, 250, 500]
y = [0.0049, 0.0092, 0.0215, 0.0412, 0.207, 0.391, 1.06, 1.97]
a, b = show(dict(model="linear", weight="", forceOrigin=False, sig=4, pts=[dict(x=p, y=q) for p, q in zip(x, y)], samples=[]))
m = np.polyfit(x, y, 1)
first = (y[0] - m[1]) / m[0]
ok("R² looks perfect", "R² 0.998" in a or "R² 0.999" in a, a[:500])
ok("but the low end is caught, with advice", "read back more than 15% off" in a and "try Weighting 1/x" in a, a[:900])
g = re.search(r"1 reads back as " + N + r" \(([−+])" + N + r"%\)", b)
ok("read-back value", g and same(num(g[1]), first, 1e-3), (g and g[0], first))
ok("limits by ICH Q2", same(num(re.search(r"Detection limit \(3.3 s ÷ slope\) " + N, b)[1]), 3.3 * np.sqrt(((np.array(y) - np.polyval(m, x)) ** 2).sum() / 6) / m[0], 1e-3))
a, b = show(dict(weight="x2"))
ok("1/x² repairs it", "read back more" not in a and "reads back more" not in a, a[:900])
# warnings on unknowns
S = lambda v, **k: dict(id="q" + str(v), name="U" + str(v), dir="yx", val=v, dil=1)
a, b = show(dict(model="linear", weight="", pts=[dict(x=p, y=0.02 + 0.0065 * p + e) for p, e in zip([0, 25, 50, 75, 100, 125], [0.002, -0.003, 0.001, 0.003, -0.002, 0.0005])], samples=[S(0.005), S(0.0225), S(0.4), S(1.4)]))
for w in ("Below zero, so there is no measurable amount", "Below the detection limit", "Above your highest standard (125). Dilute"):
    ok("warning: " + w, w in a, a[-900:])
a, b = show(dict(model="custom", customExpr="4*x-x^2", customParams={}, fitted=False, pts=[dict(x=p, y=4 * p - p * p) for p in range(5)], samples=[S(3)]))
ok("two amounts for one signal", "fits 2 amounts on your curve: 1, 3" in a, a[-600:])
# a falling curve: more signal means less sample
a, b = show(dict(model="hill", pts=[dict(x=p, y=float(hill(np.array([p]), 2.4, 0.1, 14, 1.2)[0]) + e) for p, e in zip([0.5, 2, 6, 15, 40, 120, 300], [0.01, -0.02, 0.01, 0.02, -0.01, 0.01, -0.01])], samples=[S(0.115), S(2.39)]))
ok("falling curve: a low signal is a high amount", "Above your highest standard" in a or "beyond the curve" in a, a[-700:])
# an edited standard: the fitted formula follows
a, b = show(dict(model="custom", customExpr="a*x", customParams={"a": 2}, fitted=True, pts=[dict(x=1, y=2), dict(x=2, y=4), dict(x=3, y=6)], samples=[]))
pg.evaluate("()=>BSBoards.current().edit(n=>{n.pts=n.pts.map(p=>({x:p.x,y:p.y*3}))},{})")
pg.wait_for_timeout(250)
a, b = show({})
ok("an edited standard is refitted", re.search(r"\ba 6\b", a) and "Fitted by least squares" in a, a[300:1200])
ok("no script errors", not h.errs, h.errs[:3])
print(f"calibration curve: {n - bad} of {n}")
h.close()
sys.exit(bad > 0)
