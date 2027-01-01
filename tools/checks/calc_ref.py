"""Random sums worked out with mpmath and SciPy (30 figures) for tests/js/calc_ref.test.mjs. Run again: python3 tools/checks/calc_ref.py"""
import json, os, random, mpmath as mp
from scipy import stats
mp.mp.dps = 30; R = random.Random(4); out = []
F = {"sin": mp.sin, "cos": mp.cos, "tan": mp.tan, "ln": mp.log, "log": mp.log10, "log2": lambda x: mp.log(x, 2), "sqrt": mp.sqrt, "exp": mp.exp, "abs": abs}
def num():
    k = R.random(); return str(R.randint(1, 20)) if k < .5 else "%.3g" % R.uniform(.01, 90) if k < .9 else "%.2fe%d" % (R.uniform(1, 9), R.randint(-9, 6))
def gen(d):  # text, value, precedence (1 sum, 2 product, 3 minus, 4 power, 5 atom)
    k = R.random()
    if d == 0 or k < .1:
        t = num(); return t, mp.mpf(t), 5
    if k < .3:
        a, x, _ = gen(d - 1); f = R.choice(list(F))
        if isinstance(x, mp.mpc): raise ValueError
        if (f in ("sin", "cos", "tan") and abs(x) > 1e4) or (f in ("ln", "log", "log2", "sqrt") and x <= 0): raise ValueError  # no 16-figure calculator can do the first; the second is complex
        v = F[f](x); return f"{f}({a})", v, 5
    if k < .4: a, x, p = gen(d - 1); return "-" + (a if p >= 3 else f"({a})"), -x, 3
    if k < .52:
        a, x, p = gen(d - 1); e = R.choice(["2", "3", "0.5", "-1", "-2"]); return (a if p >= 5 else f"({a})") + "^" + e, mp.power(x, mp.mpf(e)), 4
    o = R.choice("+-*/"); (a, x, p), (b, y, q) = gen(d - 1), gen(d - 1); w = 1 if o in "+-" else 2
    a = a if p >= w else f"({a})"; b = b if q > w or (q == w and o in "+*") else f"({b})"
    return f"{a}{o}{b}", {"+": x + y, "-": x - y, "*": x * y, "/": x / y if y else mp.nan}[o], w
while len(out) < 1500:
    try: t, v, _ = gen(R.randint(1, 5))
    except (ZeroDivisionError, OverflowError, ValueError): continue
    if isinstance(v, mp.mpc) or not mp.isfinite(v) or not 1e-12 < abs(v) < 1e14 or len(t) > 90: continue
    out.append([t, float(v)])
D = []
for _ in range(150):
    n, p, k = R.randint(5, 200), round(R.uniform(.02, .98), 3), 0; k = min(n, max(0, int(n * p + R.uniform(-6, 6)))); l = round(R.uniform(.2, 40), 2); kk = max(0, int(l + R.uniform(-5, 5))); t = round(R.uniform(-5, 5), 3); df = R.randint(1, 120); q = round(R.uniform(.001, .999), 4); c = round(R.uniform(.05, 2.5) * df, 3); d2 = R.randint(1, 90); f = round(R.uniform(.1, 6), 3); m, s = round(R.uniform(-9, 9), 2), round(R.uniform(.1, 9), 2)
    D += [[f"binompdf({n},{p},{k})", stats.binom.pmf(k, n, p)], [f"binomcdf({n},{p},{k})", stats.binom.cdf(k, n, p)], [f"poissonpdf({l},{kk})", stats.poisson.pmf(kk, l)], [f"poissoncdf({l},{kk})", stats.poisson.cdf(kk, l)], [f"tcdf({t},{df})", stats.t.cdf(t, df)], [f"tinv({q},{df})", stats.t.ppf(q, df)], [f"chi2cdf({c},{df})", stats.chi2.cdf(c, df)], [f"chi2inv({q},{df})", stats.chi2.ppf(q, df)], [f"fcdf({f},{df},{d2})", stats.f.cdf(f, df, d2)], [f"finv({q},{df},{d2})", stats.f.ppf(q, df, d2)], [f"invnorm({q},{m},{s})", stats.norm.ppf(q, m, s)], [f"normcdf({t},{m},{s})", stats.norm.cdf(t, m, s)]]
json.dump({"sums": out, "dist": [[a, float(b)] for a, b in D]}, open(os.path.join(os.path.dirname(__file__), "../../tests/js/calc_ref.json"), "w")); print(len(out), len(D), out[:4])
