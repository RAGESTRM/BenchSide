"""Random data sets with the answers of SciPy and statsmodels, for tests/js/stats_ref.test.mjs. Run again: python3 tools/checks/stats_ref.py"""
import json, os, numpy as np
from scipy import stats
from statsmodels.stats.multitest import multipletests
from statsmodels.stats.oneway import anova_oneway
r = np.random.default_rng(30); out = []
for k in range(160):
    scale = 10.0 ** r.integers(-9, 9); base = r.uniform(0, 50); eff = r.choice([0, 0, .5, 2, 8]); g = [np.array([float("%.5g" % x) for x in (base + eff * i + r.normal(0, r.uniform(.3, 4), r.integers(2, 25 if k % 9 else 400))) * scale]) for i in range(int(r.integers(2, 7)))]
    a, b = g[0], g[1]; n = min(len(a), len(b)); w = stats.ttest_ind(a, b, equal_var=False); ci = w.confidence_interval(.95); p = stats.ttest_rel(a[:n], b[:n]); pc = p.confidence_interval(.95); an = stats.f_oneway(*g); wa = anova_oneway(g, use_var="unequal", welch_correction=True)
    prs = [stats.ttest_ind(g[i], g[j], equal_var=False).pvalue for i in range(len(g)) for j in range(i + 1, len(g))]; lr = stats.linregress(a[:n], b[:n])
    out.append(dict(g=[list(map(float, x)) for x in g], welch=[w.statistic, w.df, w.pvalue, ci.low, ci.high], paired=[p.statistic, p.pvalue, pc.low, pc.high], anova=[an.statistic, an.pvalue], welchAnova=[wa.statistic, wa.df[1], wa.pvalue], holm=list(multipletests(prs, method="holm")[1]), lin=[lr.slope, lr.intercept, lr.rvalue ** 2] if n > 2 else None, desc=[a.mean(), a.std(ddof=1), stats.sem(a), float(np.median(a))]))
out = json.loads(json.dumps(out, default=float)); json.dump(out, open(os.path.join(os.path.dirname(__file__), "../../tests/js/stats_ref.json"), "w"))
print(len(out), "data sets")
