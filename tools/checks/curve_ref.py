"""Makes tests/js/curve_ref.json: random toy standards with the answers of SciPy (curve_fit, linregress formulas), in units from 1e-9 to 1e8,
with and without weighting. Run again only to add cases: python3 tools/checks/curve_ref.py"""

import json
import warnings
from pathlib import Path

import numpy as np
from scipy import stats
from scipy.optimize import curve_fit

warnings.filterwarnings("ignore")
R = np.random.default_rng(2026)
hill = lambda x, b, t, e, h: b + (t - b) / (1 + (e / np.where(x > 0, x, 1e-300)) ** h)
FORM = {
    "linear": (lambda x, m, b: m * x + b, [(1, -1), (1, 0)], [0.013, 0.05], [0, 5, 10, 25, 50, 100]),
    "exp": (lambda x, a, b: a * np.exp(b * x), [(1, 0), (0, -1)], [1.2, 0.35], [0, 1, 2, 3, 4, 5, 6, 7]),
    "hill": (hill, [(1, 0), (1, 0), (0, 1), (0, 0)], [0.08, 2.4, 14, 1.3], [0, 0.5, 2, 6, 15, 40, 120, 300]),
    "hill-": (hill, [(1, 0), (1, 0), (0, 1), (0, 0)], [2.4, 0.08, 14, 1.3], [0, 0.5, 2, 6, 15, 40, 120, 300]),
    "custom": (lambda x, v, k: v * x / (k + x), [(1, 0), (0, 1)], [120, 16], [2, 5, 10, 25, 50, 100]),
}
out = []
for kind, (f, units, p0, x0) in FORM.items():
    for xs, ys in ((0, 0), (-9, 0), (-6, 3), (6, 0), (8, 5), (0, -6)):
        for how in ("", "x", "x2"):
            x = np.repeat(np.array(x0, float), 2)
            y = f(x, *p0)
            y = y + R.normal(0, 0.015 * np.ptp(y), len(x)) * (0.3 + y / y.max())
            low = x[x > 0].min()
            q = p0
            for _ in range(60 if how and kind != "linear" else 1):  # lines: 1/x of the standard; curves: 1/y of the fitted curve, until settled
                z = np.maximum(x, low) if kind == "linear" else np.maximum(np.abs(f(x, *q)), np.abs(y).max() * 1e-3)
                if kind != "linear" and _ == 0:
                    z = np.ones(len(x))
                w = {"": 1 + 0 * x, "x": 1 / z, "x2": 1 / z**2}[how]
                w = w / w.mean()
                q, c = curve_fit(f, x, y, p0=q, sigma=1 / np.sqrt(w), method="lm", ftol=1e-15, xtol=1e-15, gtol=1e-15, maxfev=99999)
            U = np.array([10.0 ** (ys * a + xs * b) for a, b in units])
            q, se = q * U, np.sqrt(np.diag(c)) * U
            if kind == "hill-":  # the app writes a falling curve with its lower plateau first and a negative slope
                q, se = np.array([q[1], q[0], q[2], -q[3]]), se[[1, 0, 2, 3]]
            out.append(dict(model=kind.strip("-"), weight=how, x=(x * 10.0**xs).tolist(), y=(y * 10.0**ys).tolist(), val=q.tolist(), se=se.tolist()))
t = {str(d): float(stats.t.ppf(0.975, d)) for d in (1, 2, 3, 5, 10, 20, 30, 31, 45, 80, 200, 1000)}
Path(__file__).resolve().parents[2].joinpath("tests/js/curve_ref.json").write_text(json.dumps({"t95": t, "fits": out}))
print(len(out), "cases")
