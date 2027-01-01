"""Tables & graphs, checked by tapping it: every control, plus toy data compared with SciPy.
Run: python3 tools/checks/data_tap.py   (needs playwright, scipy, openpyxl)"""

import datetime as dt
import itertools
import json
import os
import re
import sys
import tempfile

import numpy as np
from openpyxl import Workbook
from scipy import stats

sys.path.insert(0, os.environ.get("TAP", os.path.dirname(os.path.abspath(__file__))))
from harness import H  # noqa: E402

h = H()
pg = h.pg
C = h.check


def near(a, b, tol=2e-3):
    if a is None or b is None:
        return False
    return abs(a - b) <= tol * max(1e-12, abs(b))


def num(t):
    t = t.replace(",", "").replace("−", "-").replace("< ", "").rstrip(".")
    m = re.match(r"(-?[\d.]+) × 10([⁻⁰¹²³⁴⁵⁶⁷⁸⁹]+)", t)
    if m:
        return float(m[1]) * 10 ** int(m[2].translate(str.maketrans("⁻⁰¹²³⁴⁵⁶⁷⁸⁹", "-0123456789")))
    return float(re.match(r"-?[\d.]+", t)[0])


def tab(k):
    pg.click(f'[data-tab-go="{k}"]')
    pg.wait_for_timeout(250)


def paste(text, name):
    h.go("data", 400)
    pg.click("[data-dt=new]")
    pg.fill("#dataPaste", text)
    pg.fill("#dataName", name)
    pg.click(".sheet [data-dt=paste]")
    pg.wait_for_timeout(900)


def cells(sel):
    return pg.evaluate(
        "s=>[...document.querySelectorAll(s+' tbody tr')].map(r=>[...r.cells].map(c=>c.innerText.trim()))", sel
    )


def ds():
    return pg.evaluate("Store.get(state.dataId)")


# 1. two groups of different size and spread, with blanks and a text cell
ctl = [4.1, 3.9, 4.4, 4.0, 4.6, 3.7]
trt = [5.2, 6.8, 4.9, 7.4, 6.1]
rows = "\n".join(f"{a}\t{b}" for a, b in itertools.zip_longest(ctl, trt, fillvalue="n.d."))
paste("Control\tTreated\n" + rows, "Toy two groups")
C(
    "paste opens the new table on its graph",
    pg.evaluate("location.hash").startswith("#ds-") and pg.locator(".p-graph").is_visible(),
)
C("text cell is not read as a number", ds()["rows"][5][1] == "n.d.")
tab("stats")
t = cells("#statsBox")
for row, v in zip(t, (ctl, trt)):
    want = [len(v), np.mean(v), np.std(v, ddof=1), stats.sem(v), 100 * np.std(v, ddof=1) / np.mean(v), min(v), max(v)]
    C(f"summary of {row[0]} matches numpy", all(near(num(a), b, 6e-3) for a, b in zip(row[1:], want)), (row, want))
pg.click('[data-act="cmp-run"]')
pg.wait_for_timeout(300)
C("too few groups gives a clear message", "at least two" in pg.inner_text("#cmpOut"))
pg.click('[data-cmpcol="0"]')
pg.click('[data-cmpcol="1"]')
pg.click('[data-act="cmp-run"]')
pg.wait_for_timeout(500)
o = pg.inner_text("#cmpOut")
r = stats.ttest_ind(ctl, trt, equal_var=False)
ci = r.confidence_interval()
m = re.search(r"t\(([\d.]+)\) = (\S+), p = (\S+?)\. Mean difference (\S+) \(95% CI (\S+) to (\S+)\)", o)
C(
    "Welch t-test on screen matches SciPy",
    m
    and near(num(m[1]), r.df, 5e-3)
    and near(num(m[2]), r.statistic)
    and near(num(m[3]), r.pvalue, 6e-3)
    and near(num(m[5]), ci.low)
    and near(num(m[6]), ci.high),
    (o, r, ci),
)
C("the verdict agrees with p", ("Significant difference" in o) == (r.pvalue < 0.05))

# 2. paired, with a missing pair
be, af = [10.1, 9.8, 11.2, 10.7, 9.9], [11.0, 10.9, 11.9, 11.1, 10.2]
paste("Before\tAfter\n" + "\n".join(f"{a}\t{b}" for a, b in zip(be, af)) + "\n12.5\t", "Toy paired")
tab("stats")
pg.click('[data-cmpcol="0"]')
pg.click('[data-cmpcol="1"]')
pg.check("#cmp-paired")
pg.click('[data-act="cmp-run"]')
pg.wait_for_timeout(300)
o = pg.inner_text("#cmpOut")
r = stats.ttest_rel(be, af)
m = re.search(r"t\(([\d.]+)\) = (\S+), p = (\S+?)\. ", o)
C(
    "paired t-test matches SciPy and skips the half pair",
    "Paired" in o and m and num(m[1]) == 4 and near(num(m[2]), r.statistic) and near(num(m[3]), r.pvalue, 6e-3),
    (o, r),
)
paired_n = [int(x[1]) for x in cells("#cmpOut .tablewrap")]
C("the paired group table counts only complete pairs", paired_n == [5, 5], paired_n)


def holm(ps):
    order = np.argsort(ps)
    out, hi = [0.0] * len(ps), 0.0
    for k, i in enumerate(order):
        hi = max(hi, min(1, (len(ps) - k) * ps[i]))
        out[i] = hi
    return out


# 3. three groups listed in one column (long format)
g = {"WT": [1.02, 0.98, 1.10, 0.95, 1.05], "KO": [0.41, 0.52, 0.47, 0.55], "Rescue": [0.93, 0.88, 1.01, 0.79, 0.97]}
paste("Genotype,Expression\n" + "\n".join(f"{k},{v}" for k, vs in g.items() for v in vs), "Toy ANOVA")
tab("stats")
pg.click('[data-cmpmode="group"]')
pg.select_option("#cmp-g", "0")
pg.select_option("#cmp-v", "1")
pg.click('[data-act="cmp-run"]')
pg.wait_for_timeout(300)
o = pg.inner_text("#cmpOut")
F = stats.f_oneway(*g.values())
m = re.search(r"F\((\d+), (\d+)\) = (\S+), p (?:= )?(.+?), η² = ([\d.]+)", o)
allv = np.concatenate(list(g.values()))
eta = sum(len(v) * (np.mean(v) - allv.mean()) ** 2 for v in g.values()) / ((allv - allv.mean()) ** 2).sum()
C(
    "one-way ANOVA matches SciPy",
    m
    and (m[1], m[2]) == ("2", "11")
    and near(num(m[3]), F.statistic)
    and (F.pvalue < 1e-4 or near(num(m[4]), F.pvalue, 6e-3))
    and near(num(m[5]), eta, 5e-3),
    (o, F, eta),
)
pairs = list(itertools.combinations(g, 2))
want = holm([stats.ttest_ind(g[a], g[b], equal_var=False).pvalue for a, b in pairs])
got = pg.evaluate(
    "compareGroups(Store.get(state.dataId), Store.get(state.dataId).compare).posthoc.map(x=>[x.a,x.b,x.pHolm])"
)
C(
    "pairwise p-values with Holm match SciPy",
    all(near(p, dict(zip(pairs, want)).get((a, b), dict(zip(pairs, want)).get((b, a))), 1e-6) for a, b, p in got),
    (got, want),
)
tab("graph")
pg.click('[data-type="meansd"]')
pg.wait_for_timeout(700)
c = pg.evaluate("({l:chartObj.data.labels,m:chartObj.data.datasets[0].data,e:chartObj.data.datasets[0].errs})")
C(
    "bars plot each group's mean and SD",
    c["l"] == list(g)
    and all(
        near(a, np.mean(v), 1e-9) and near(e, np.std(v, ddof=1), 1e-9) for a, e, v in zip(c["m"], c["e"], g.values())
    ),
    c,
)
pg.click('[data-err="sem"]')
pg.wait_for_timeout(600)
c = pg.evaluate("chartObj.data.datasets[0].errs")
C("SEM switch changes the error bars", all(near(e, stats.sem(v), 1e-9) for e, v in zip(c, g.values())), c)
C("the note names SEM", "SEM" in pg.inner_text("#fitText"))

# 4. 300 random toy tests against SciPy, straight through the app's own functions
rng = np.random.default_rng(7)
sets = []
for _ in range(300):
    k = int(rng.integers(2, 6))
    sets.append(
        [
            list(
                np.round(
                    rng.normal(rng.uniform(-50, 50), rng.uniform(0.1, 20), int(rng.integers(3, 15)))
                    * 10 ** float(rng.integers(-4, 5)),
                    9,
                )
            )
            for _ in range(k)
        ]
    )
got = pg.evaluate(
    """S=>S.map(s=>{const g=s.map((v,i)=>({label:'g'+i,values:v}));const w=BenchCore.welchT(s[0],s[1]),a=s.length>2?BenchCore.anova1(g):null,p=s.length>2?BenchCore.pairwiseWelchHolm(g):null,n=Math.min(s[0].length,s[1].length),q=BenchCore.pairedT(s[0].slice(0,n),s[1].slice(0,n)),f=BenchCore.linearFit(s[0].slice(0,n),s[1].slice(0,n));return{w:[w.t,w.df,w.p,...w.ci95],a:a&&[a.F,a.p],p:p&&p.map(x=>x.pHolm),q:[q.t,q.p],f:[f.slope,f.intercept,f.r2]}})""",
    json.loads(json.dumps(sets)),
)
bad = []
worst = 0


def cmp(kind, i, a, b, floor=1e-13):
    global worst
    e = abs(a - b) / max(abs(b), floor)
    worst = max(worst, e)
    if e > 1e-5:
        bad.append((kind, i, a, b))


for i, (s, o) in enumerate(zip(sets, got)):
    r = stats.ttest_ind(s[0], s[1], equal_var=False)
    ci = r.confidence_interval()
    for a, b in zip(o["w"], (r.statistic, r.df, r.pvalue, ci.low, ci.high)):
        cmp("welch", i, a, b)
    n = min(len(s[0]), len(s[1]))
    r = stats.ttest_rel(s[0][:n], s[1][:n])
    cmp("paired", i, o["q"][0], r.statistic)
    cmp("paired p", i, o["q"][1], r.pvalue)
    r = stats.linregress(s[0][:n], s[1][:n])
    for a, b in zip(o["f"], (r.slope, r.intercept, r.rvalue**2)):
        cmp("fit", i, a, b, 1e-9)
    if len(s) > 2:
        r = stats.f_oneway(*s)
        cmp("anova", i, o["a"][0], r.statistic)
        cmp("anova p", i, o["a"][1], r.pvalue)
        for a, b in zip(
            o["p"], holm([stats.ttest_ind(x, y, equal_var=False).pvalue for x, y in itertools.combinations(s, 2)])
        ):
            cmp("holm", i, a, b)
C(f"300 random toy sets agree with SciPy (worst relative gap {worst:.1e})", not bad, bad[:6])

# 5. unknowns off a standard curve
x = np.array([0, 125, 250, 500, 750, 1000.0])
y1 = 0.004 + 0.0006 * x + np.array([0.001, -0.003, 0.002, 0.004, -0.002, 0.001])
y2 = y1 + 0.006
paste("BSA;Rep 1;Rep 2\n" + "\n".join(f"{a:g};{b:.4f};{c:.4f}" for a, b, c in zip(x, y1, y2)), "Toy Bradford")
C("semicolon file is split into columns", ds()["columns"] == ["BSA", "Rep 1", "Rep 2"], ds()["columns"])
tab("curve")
C("curve tab says what to choose first", "first" in pg.inner_text("#cvOut"))
pg.select_option("#cv-x", "0")
pg.click('[data-cvy="1"]')
pg.click('[data-cvy="2"]')
pg.fill("#cv-unk", "Lysate A, 0.231\nLysate B, 0.9\n0.31")
pg.fill("#cv-dil", "5")
pg.wait_for_timeout(700)
ym = (np.round(y1, 4) + np.round(y2, 4)) / 2
f = stats.linregress(x, ym)
got = cells("#cvOut .tablewrap")
C(
    "unknowns match SciPy's line, times the dilution",
    all(near(num(r[2]), (s - f.intercept) / f.slope * 5) for r, s in zip(got, (0.231, 0.9, 0.31))),
    (got, [(s - f.intercept) / f.slope * 5 for s in (0.231, 0.9, 0.31)]),
)
C("a reading above the top standard is flagged", "Above highest" in got[1][0] and "Above" not in got[0][0], got)
C("an unnamed line gets a name", got[2][0].startswith("Sample 3"), got)
pg.click('[data-cvmodel="quadratic"]')
pg.wait_for_timeout(500)
q = np.polyfit(x, ym, 2)
got = cells("#cvOut .tablewrap")
root = min((r.real for r in np.roots([q[0], q[1], q[2] - 0.231]) if r.real > -50), key=lambda v: abs(v - 370))
C("the curved fit matches numpy", near(num(got[0][2]), root * 5), (got, root * 5))
pg.click('[data-act="curve-copy"]')
pg.wait_for_timeout(300)
C("copy results answers", pg.locator(".toast").count() == 1)

# 6. odd numbers people really paste
paste("A\tB\n1,234.5\t1e3\n2,000\t2.5E-2\n-3\t−4\n", "Toy odd numbers")
v = pg.evaluate("[0,1].map(i=>BenchCore.columnValues(Store.get(state.dataId),i))")
C("thousands commas, exponents and a real minus sign are read", v == [[1234.5, 2000, -3], [1000, 0.025, -4]], v)
paste("x\ty\n1\t5\n2\t5\n3\t5", "Toy flat")
tab("stats")
pg.click('[data-cmpcol="0"]')
pg.click('[data-cmpcol="1"]')
pg.click('[data-act="cmp-run"]')
pg.wait_for_timeout(200)
C(
    "a flat column does not crash the test",
    "NaN" not in pg.inner_text(".p-stats") and "Infinity" not in pg.inner_text(".p-stats"),
    pg.inner_text("#cmpOut"),
)
paste("x\ty\n1\t5\n2\t\n3\t", "Toy one value")
tab("stats")
pg.click('[data-cmpcol="0"]')
pg.click('[data-cmpcol="1"]')
pg.click('[data-act="cmp-run"]')
pg.wait_for_timeout(200)
C(
    "one value in a group gives a message, not a number",
    pg.locator("#cmpOut .dterr").count() == 1,
    pg.inner_text("#cmpOut"),
)

# 7. files
d = tempfile.mkdtemp()
wb = Workbook()
wb.active.append(["Time (h)", "OD600"])
for i in range(6):
    wb.active.append([i, round(0.05 * 2**i, 3)])
wb.save(d + "/growth.xlsx")
wb = Workbook()
wb.active.append(["When", "Mass", "Note", "Sum"])
wb.active.append([dt.date(2026, 12, 22), 0.123456789, "µg & <b>", "=1+1"])
wb.active.append([dt.datetime(2026, 12, 22, 9, 30), 1234.5, None, True])
wb.active["B2"].number_format = "0.00"
wb.save(d + "/typed.xlsx")
open(d + "/quoted.csv", "w").write('Sample,"Value, mg"\n"a ""x""",1.5\nb,2.5\n')
for fn, cols, n in (("growth.xlsx", ["Time (h)", "OD600"], 6), ("quoted.csv", ["Sample", "Value, mg"], 2)):
    h.go("data", 400)
    pg.click("[data-dt=new]")
    pg.set_input_files("#dataFile", d + "/" + fn)
    pg.wait_for_timeout(1500)
    x = ds()
    C(f"{fn} opens", x["columns"] == cols and len(x["rows"]) == n and x["name"] == fn.split(".")[0], x)
h.go("data", 400)
pg.click("[data-dt=new]")
pg.set_input_files("#dataFile", d + "/typed.xlsx")
pg.wait_for_timeout(1200)
C("a formula without a saved value is asked about", "formula" in pg.inner_text("#dataStatus"), pg.inner_text("#dataStatus"))
pg.click("#dataStatus button:has-text('Use it as it is')")
pg.wait_for_timeout(900)
y = ds()["rows"]
C(
    "Excel keeps full precision, dates and odd characters",
    y[0][:3] == ["2026-12-22", "0.123456789", "µg & <b>"] and y[1] == ["2026-12-22 09:30", "1234.5", "", "TRUE"],
    y,
)
open(d + "/fake.xlsx", "w").write("not a workbook")
h.go("data", 400)
pg.click("[data-dt=new]")
pg.set_input_files("#dataFile", d + "/fake.xlsx")
pg.wait_for_timeout(600)
C("a broken workbook says so", "isn't an .xlsx" in pg.inner_text("#dataStatus"), pg.inner_text("#dataStatus"))
pg.click(".sheet [data-sheet-close]")
C("quotes inside a CSV cell survive", x["rows"][0][0] == 'a "x"', x["rows"])

# 8. every control on the open table
h.go("data", 400)
pg.click('.dtcard:has-text("growth")')
pg.wait_for_timeout(700)
tab("graph")
for k in ("line", "scatter", "bar", "meansd", "auto"):
    pg.click(f'[data-type="{k}"]')
    pg.wait_for_timeout(350)
    C(
        f"chart type {k} draws",
        pg.locator("#chartCv").count() == 1 and pg.get_attribute(f'[data-type="{k}"]', "aria-checked") == "true",
    )
pg.check("#ch-log")
pg.wait_for_timeout(500)
C("log scale", pg.evaluate("chartObj.options.scales.y.type") == "logarithmic")
pg.uncheck("#ch-log")
pg.check("#ch-fit")
pg.wait_for_timeout(500)
C("fit line and equation", "R²" in pg.inner_text("#fitText"))
pg.fill("#ch-title", "Growth")
pg.fill("#ch-xl", "Hours")
pg.fill("#ch-yl", "OD")
pg.wait_for_timeout(600)
C(
    "title and labels reach the chart",
    pg.evaluate(
        "[chartObj.options.plugins.title.text,chartObj.options.scales.x.title.text,chartObj.options.scales.y.title.text].join()"
    )
    == "Growth,Hours,OD",
)
pg.select_option("#ch-x", "-1")
pg.wait_for_timeout(500)
C("X axis can be the row number", pg.evaluate("Store.get(state.dataId).chart.xi") == -1)
pg.select_option("#ch-x", "0")
pg.wait_for_timeout(400)
pg.evaluate("window.__f=[];saveFile=(...a)=>{window.__f.push(a);return Promise.resolve(true)};0")
pg.click('[data-act="png"]')
tab("table")
pg.click('[data-act="csv"]')
fs = pg.evaluate("window.__f.map(a=>[a[0],String(a[1]).slice(0,30),a[2]])")
C(
    "save image and save CSV make files",
    [f[0] for f in fs] == ["growth.png", "growth.csv"] and fs[1][1].startswith("Time (h),OD600"),
    fs,
)
pg.click('[data-act="add-row"]')
pg.wait_for_timeout(300)
C("add a row", len(ds()["rows"]) == 7 and pg.locator("#gridBox tbody tr").count() == 7)
pg.fill('[data-r="6"][data-c="1"]', "3.2")
pg.wait_for_timeout(500)
tab("stats")
C("a typed number reaches the summary", cells("#statsBox")[1][1] == "7", cells("#statsBox"))
tab("table")
pg.click('[data-delrow="6"]')
pg.wait_for_timeout(300)
a = len(ds()["rows"])
pg.click("#toastBtn")
pg.wait_for_timeout(300)
C("delete a row, then undo", a == 6 and len(ds()["rows"]) == 7 and ds()["rows"][6][1] == "3.2")
pg.click('[data-act="add-col"]')
pg.wait_for_timeout(300)
pg.fill('[data-h="2"]', "Mutant")
pg.press('[data-h="2"]', "Tab")
pg.wait_for_timeout(400)
tab("graph")
C("a new column's name shows on the graph tab", "Mutant" in pg.inner_text("#ch-ys"))
tab("table")
ch = ds()["chart"]
pg.click('[data-delcol="0"]')
pg.wait_for_timeout(400)
b = ds()["columns"]
pg.click("#toastBtn")
pg.wait_for_timeout(400)
C(
    "delete a column, then undo brings back data and chart",
    b == ["OD600", "Mutant"] and ds()["columns"][0] == "Time (h)" and ds()["chart"]["title"] == ch["title"],
    b,
)
pg.fill("#dsName", "Growth 2")
pg.click("#hdrMenu")
pg.wait_for_timeout(300)
pg.click("[data-mact=ds-dup]")
pg.wait_for_timeout(700)
C("duplicate opens the copy", pg.input_value("#dsName") == "Growth 2 (copy)")
pg.click("#hdrMenu")
pg.click("[data-mact=ds-pin]")
C("pin", ds()["pinned"] is True)
pg.click("#hdrMenu")
pg.click("[data-mact=bin-proj]")
pg.wait_for_timeout(700)
C("bin returns to the list", pg.evaluate("location.hash") == "#data" and "(copy)" not in pg.inner_text("#main"))
pg.click("#toastBtn")
pg.wait_for_timeout(300)
C("undo brings the table back", "(copy)" in pg.inner_text("#main"))
pg.click(".dtcard >> nth=0")
pg.wait_for_timeout(500)
pg.click("[data-hdr=back]")
pg.wait_for_timeout(500)
C("back goes to the list", pg.evaluate("location.hash") == "#data")

# 9. fit and size on every screen size, light and dark
h.go("data", 300)
pg.click('.dtcard:has-text("Toy Bradford")')
pg.wait_for_timeout(600)
JS = """()=>{const o=[],W=innerWidth;if(document.documentElement.scrollWidth>W+1)o.push('page scrolls sideways '+document.documentElement.scrollWidth);
for(const e of document.querySelectorAll('.dt button,.dt select,.dt a,.dt label.dtsw,.dt input:not(.sw2):not(.sr)')){const r=e.getBoundingClientRect();if(!r.width)continue;if(r.height<43.5*Math.min(1,window.BSFit?BSFit.scale():1))o.push('short '+Math.round(r.height)+' '+(e.id||e.textContent.trim().slice(0,20)));if(!e.closest('.grid-wrap')&&(r.right>W+1||r.left<-1))o.push('off '+(e.id||e.textContent.trim().slice(0,20)))}return o}"""
for w, hh in ((320, 640), (390, 844), (844, 390), (600, 900), (820, 1180), (1280, 800)):
    pg.set_viewport_size({"width": w, "height": hh})
    pg.wait_for_timeout(250)
    out = []
    for k in ("table", "graph", "stats", "curve"):
        tab(k)
        out += [k + ": " + z for z in pg.evaluate(JS)]
    C(f"{w}x{hh}: nothing cut off, targets big enough", not out, out[:6])
C("no page errors", not h.errs, h.errs[:4])
n = sum(1 for r in h.results if r[1])
print(f"{n}/{len(h.results)} passed")
h.close()
sys.exit(n != len(h.results))
