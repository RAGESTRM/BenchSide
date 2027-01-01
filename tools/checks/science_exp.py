"""Experimental tools against outside references: random toy data is pasted into the real screens, and what the
screens copy out is compared with SciPy, Biopython and NumPy. Run with a seed to repeat a failure."""

import sys, random, re, math

sys.path.insert(0, "/home/claude/tap")
import numpy as np
from scipy import stats, optimize
from Bio.Seq import Seq
from Bio.Restriction import RestrictionBatch, Analysis
import Bio.Restriction as BR
from harness import H

seed = int(sys.argv[1]) if len(sys.argv) > 1 else 7
rng = np.random.default_rng(seed)
random.seed(seed)
h = H("/tmp/x")
pg = h.pg
pg.set_default_timeout(8000)
good = bad = 0
worst = {}
pg.evaluate("()=>{window.__c=''; copyText=t=>{window.__c=t}; }")
pg.evaluate("()=>{BSExp._.X.copyText=t=>{window.__c=t}}")


def ok(n, c, x=""):
    global good, bad
    if c:
        good += 1
    else:
        bad += 1
        print("BAD", n, str(x)[:900])


def near(tool, n, got, want, rel=2e-4):
    if want is None or (isinstance(want, float) and math.isnan(want)):
        ok(f"{tool} {n}", got in ("", None), (got, want))
        return
    g = float(got)
    e = abs(g - want) / max(abs(want), 1e-9)
    worst[tool] = max(worst.get(tool, 0), e if abs(want) > 1e-6 else 0)
    ok(f"{tool} {n}", e < rel or abs(g - want) < 1e-9, (got, want, e))


def tap(s, n=0, w=250):
    pg.locator(s).nth(n).click()
    pg.wait_for_timeout(w)


def tab(i):
    tap(".dttabs button", i, 350)


def new(r, t):
    h.go(r, 300)
    tap("[data-x=new]", 0, 350)
    tap("[data-x=import]", 0, 250)
    pg.locator("#sheetBg textarea").fill(t)
    tap("#sheetBg [data-go]", 0, 450)


def copy():
    if not pg.locator("[data-x=copy]").count():
        print("no result:", pg.inner_text("#main")[:700])
        pg.screenshot(path="/home/claude/work/sci.png")
    return copy_()


def copy_():
    pg.evaluate("window.__c=''")
    tap("[data-x=copy]", 0, 150)
    return [l.split("\t") for l in pg.evaluate("window.__c").split("\n")]


sg = lambda v, n=3: float(f"{v:.{n}g}")

# ---------- qPCR: 3 conditions, 4 samples each, triplicates, two reference genes, some wells empty, measured efficiencies
for rep in range(4):
    groups = ["Vehicle", "Drug 1 µM", "Drug 10 µM"]
    refs = ["GAPDH", "ACTB"]
    tg = ["MYC", "TP53", "IL-6"]
    rows = []
    data = {}
    for g in groups:
        for s in range(4):
            sm = f"{g} #{s + 1}"
            for t in refs + tg:
                base = (
                    {"GAPDH": 17.5, "ACTB": 16.9, "MYC": 24.2, "TP53": 26.8, "IL-6": 29.4}[t]
                    - (groups.index(g) * {"MYC": 1.3, "TP53": -0.8, "IL-6": 2.6}.get(t, 0))
                    + rng.normal(0, 0.25)
                )
                cts = [round(base + rng.normal(0, 0.08), 3) for _ in range(3)]
                if rng.random() < 0.08:
                    cts[1] = None
                data[sm, g, t] = [c for c in cts if c is not None]
                rows += [(sm, g, t, "Undetermined" if c is None else c) for c in cts]
    random.shuffle(rows)
    new("qpcr", "Sample Name\tGroup\tTarget Name\tCq\n" + "\n".join("\t".join(map(str, r)) for r in rows))
    tab(1)
    eff = {t: (round(float(rng.uniform(1.82, 2.05)), 3) if rep % 2 else 2) for t in refs + tg}
    if rep % 2:
        tap("summary")
        for t, e in eff.items():
            pg.locator(f'[data-f="eff.{t}"]').fill(str(e).replace(".", "," if rep == 3 else "."))
            pg.wait_for_timeout(350)
    if pg.locator('[data-x=ctl][data-v="Vehicle"]').get_attribute("aria-pressed") != "true":
        tap('[data-x=ctl][data-v="Vehicle"]')
    for r in refs:
        if pg.locator(f'[data-x=ref][data-v="{r}"]').get_attribute("aria-pressed") != "true":
            tap(f'[data-x=ref][data-v="{r}"]')
    c = copy()
    H0 = c[0]
    tb = {(r[0], r[1]): dict(zip(H0, r)) for r in c[1:] if len(r) > 3}
    d = {
        t: {
            g: [
                np.mean(data[f"{g} #{s + 1}", g, t]) * np.log2(eff[t])
                - np.mean([np.mean(data[f"{g} #{s + 1}", g, r]) * np.log2(eff[r]) for r in refs])
                for s in range(4)
            ]
            for g in groups
        }
        for t in tg
    }
    for t in tg:
        for g in groups[1:]:
            a, b = d[t][g], d[t]["Vehicle"]
            w = stats.ttest_ind(a, b, equal_var=False)
            ci = w.confidence_interval()
            row = tb[t, g]
            k = {x.lower(): x for x in H0}
            near(
                "qPCR",
                f"fold {t} {g}",
                row[[x for x in H0 if x.lower().startswith("fold")][0]],
                2 ** -(np.mean(a) - np.mean(b)),
            )
            lo = [x for x in H0 if "low" in x.lower()][0]
            hi = [x for x in H0 if "high" in x.lower()][0]
            near("qPCR", f"low {t} {g}", row[lo], 2**-ci.high)
            near("qPCR", f"high {t} {g}", row[hi], 2**-ci.low)
            near("qPCR", f"p {t} {g}", row[k.get("p", "p")], w.pvalue, 2e-3)
# dilution series
for _ in range(4):
    amt = [1e5, 1e4, 1e3, 1e2, 10]
    e = rng.uniform(1.8, 2.1)
    ct = [round(float(38 - math.log(a) / math.log(e) + rng.normal(0, 0.06)), 3) for a in amt]
    tap("summary") if not pg.locator("[data-x=effm]").is_visible() else None
    tap("[data-x=effm]")
    pg.locator("#sheetBg textarea").fill("\n".join(f"{a:g}, {c}" for a, c in zip(amt, ct)))
    pg.wait_for_timeout(200)
    t = pg.locator("#sheetBg [data-o]").inner_text()
    s = stats.linregress(np.log10(amt), ct)
    E = 10 ** (-1 / s.slope)
    ok("efficiency", f"{E:.2f} per cycle" in t and f"{s.rvalue**2:.3f}"[:5] in t, (t, E, s.rvalue**2))
    pg.keyboard.press("Escape")
    pg.wait_for_timeout(150)


# ---------- growth: three cultures with noise; hours, minutes, clock times, decimal commas, a Blank column, OD limits
# The answer is the steepest stretch of the made-up culture before any noise was put on it, and the lag it was given.
# These cultures slow down as they fill up, so a fit from OD 0.05 to 0.6 is a little under the rate they start with.
TRUE = {}


for rep in range(5):
    step = [0.5, 30, 0.25, 0.5, 1 / 3][rep]
    t = np.arange(0, 12 if rep != 2 else 8, 0.5 if rep != 2 else 0.25) if rep != 4 else np.arange(0, 8, 1 / 3)
    cu = {}
    for n, (mu, lag, K) in {"WT": (1.2, 1.4, 1.3), "ΔrecA": (0.8, 2, 0.9), "Rescue 2": (1.05, 1.1, 1.6)}.items():
        A = np.where(t < lag, 0, (t - lag) * mu)
        y = 0.02 * np.exp(A) / (1 + 0.02 / K * (np.exp(A) - 1))
        TRUE[n] = (y.copy(), lag)
        cu[n] = np.round(y * (1 + rng.normal(0, 0.015, len(t))) + (0.045 if rep in (2, 3) else 0), 4)
    bl = np.round(0.045 + rng.normal(0, 0.0008, len(t)), 4)
    f = (lambda v: str(v).replace(".", ",")) if rep == 3 else str
    if rep == 4:
        tx = [f"{int(x)}:{round((x % 1) * 60):02d}" for x in t]
        tr = np.round([int(x) + round((x % 1) * 60) / 60 for x in t], 4)
    else:
        tx = [f(round(float(x) * (60 if rep == 1 else 1), 4)) for x in t]
        tr = np.round(t, 4)
    head = ["Time"] + list(cu) + (["Blank"] if rep == 2 else [])
    new(
        "growth",
        "\t".join(head)
        + "\n"
        + "\n".join(
            "\t".join([tx[i]] + [f(float(v[i])) for v in cu.values()] + ([f(float(bl[i]))] if rep == 2 else []))
            for i in range(len(t))
        ),
    )
    win, lo, hi = (5, 0.01, np.inf) if rep < 3 else (7, 0.05, 0.6)
    if rep == 1:
        tap('[data-x=unit][data-v="min"]')
    if rep == 3:
        pg.locator("[data-f=blank]").fill("0,045")
    if win == 7:
        pg.locator("[data-f=win]").fill("7")
        pg.locator("[data-f=lo]").fill(f(0.05))
        pg.locator("[data-f=hi]").fill(f(0.6))
    pg.wait_for_timeout(400)
    tab(1)
    c = copy()
    ok(f"growth {rep}: three cultures", len(c) == 4, c)
    for r in c[1:]:
        y = cu[r[0]] - (bl if rep == 2 else 0.045 if rep == 3 else 0)
        clean, lag = TRUE[r[0]]
        T, Y = tr[(clean >= lo) & (clean <= hi)], np.log(clean[(clean >= lo) & (clean <= hi)])
        w = min(win, len(T))
        mu = max(np.polyfit(T[i : i + w], Y[i : i + w], 1)[0] for i in range(len(T) - w + 1))
        ok("growth rate within 12% of the clean curve", abs(float(r[1]) / mu - 1) < 0.12, (rep, r[0], r[1], mu))
        ok("growth lag within half an hour of the true one", abs(float(r[4]) - lag) < 0.52, (rep, r[0], r[4], lag))
        near("growth", "td", r[3], math.log(2) / float(r[1]))
        near("growth", "top", r[5], y.max())
        ok("growth line is straight", float(r[6]) > 0.97, r)

# ---------- kinetics: curve_fit, all unit pairs for kcat
U = {"nM": 1e-9, "µM": 1e-6, "mM": 1e-3, "M": 1}
SEC = {"s": 1, "min": 60, "h": 3600}
for rep in range(8):
    Km, Vm = 10 ** rng.uniform(-1, 3), 10 ** rng.uniform(-1, 3)
    S = np.array([float(f"{Km * k:.4g}") for k in (0.1, 0.25, 0.5, 1, 2, 5, 10)])
    R = 1 + rep % 3
    V = np.array([[float(f"{Vm * s / (Km + s) * (1 + rng.normal(0, 0.04)):.4g}") for _ in range(R)] for s in S])
    new("kinetics", "\n".join("\t".join([f"{s:.4g}"] + [f"{v:.4g}" for v in r]) for s, r in zip(S, V)))
    su, vu, tu, eu = (
        random.choice(list(U)),
        random.choice(["nM", "µM", "mM"]),
        random.choice(list(SEC)),
        random.choice(["nM", "µM", "mM"]),
    )
    E = round(float(10 ** rng.uniform(-1, 2)), 3)
    for k, v in (("sUnit", su), ("vUnit", vu), ("tUnit", tu), ("enzUnit", eu)):
        pg.locator(f"select[data-f={k}]").select_option(v)
        pg.wait_for_timeout(120)
    pg.locator("[data-f=enz]").fill(str(E))
    pg.wait_for_timeout(400)
    tab(1)
    c = {r[0]: r for r in copy()}
    x, y = np.repeat(S, R), V.ravel()
    p, cov = optimize.curve_fit(
        lambda s, a, k: a * s / (k + s), x, y, p0=[Vm, Km], xtol=1e-14, ftol=1e-14, gtol=1e-14, maxfev=20000
    )
    se = np.sqrt(np.diag(cov))
    tc = stats.t.ppf(0.975, len(x) - 2)
    near("kinetics", "Km", c["Km"][1], p[1])
    near("kinetics", "Vmax", c["Vmax"][1], p[0])
    near("kinetics", "SE Km", c["Km"][2], se[1], 1e-3)
    near("kinetics", "SE Vmax", c["Vmax"][2], se[0], 1e-3)
    near("kinetics", "low", c["Km"][3], p[1] - tc * se[1], 2e-3)
    near("kinetics", "high", c["Km"][4], p[1] + tc * se[1], 1e-3)
    kc = p[0] * U[vu] / SEC[tu] / (E * U[eu])
    near("kinetics", f"kcat {vu}/{tu} {eu}", c["kcat"][1], kc, 1e-3)
    near("kinetics", f"kcat/Km {su}", c["kcat/Km"][1], kc / (p[1] * U[su]), 1e-3)
    near("kinetics", "R2", c["R2"][1], 1 - ((y - p[0] * x / (p[1] + x)) ** 2).sum() / ((y - y.mean()) ** 2).sum())

# ---------- digests: random plasmids and linear DNA, one or two enzymes, against Biopython
names = pg.evaluate("BenchAssays.ENZYMES.map(e=>e.name||e[0])")
for rep in range(14):
    n = random.choice([900, 3000, 5400, 12000])
    s = "".join(random.choice("ACGT") for _ in range(n))
    circ = bool(rep % 2)
    pick = random.sample(
        [
            "EcoRI",
            "BamHI",
            "HindIII",
            "PstI",
            "KpnI",
            "NcoI",
            "BsaI",
            "HaeII",
            "HincII",
            "AvaI",
            "SapI",
            "StyI",
            "BglI",
            "XmnI",
            "PvuII",
            "NdeI",
            "TaqI",
            "DraIII",
            "BsgI",
        ],
        1 + rep % 3,
    )
    for e in pick:
        site = next(x for x in pg.evaluate("BenchAssays.ENZYMES.map(e=>[e.name||e[0],e.site||e[1]])") if x[0] == e)[1]
        site = "".join(
            random.choice(
                {
                    "N": "ACGT",
                    "R": "AG",
                    "Y": "CT",
                    "W": "AT",
                    "K": "GT",
                    "M": "AC",
                    "S": "CG",
                    "B": "CGT",
                    "D": "AGT",
                    "H": "ACT",
                    "V": "ACG",
                }.get(q, q)
            )
            for q in site
        )
        k = random.randrange(60, n - 60)
        s = s[:k] + site + s[k + len(site) :]
    if rep == 1:
        s = s[-3:] + s[:-3] if s.find("GAATTC") < 0 else s
    new("digest", f">toy {rep}\n" + "\n".join(s[i : i + 70] for i in range(0, n, 70)))
    tab(0)
    tap(f'[data-x=circ][data-v="{1 if circ else 0}"]')
    tab(1)
    for e in pick:
        pg.locator("[data-q]").fill(e)
        pg.wait_for_timeout(200)
        tap(f'[data-x=pick][data-v="{e}"]')
    tab(2)
    shown = [
        int(r[0].replace(",", "").replace(" bp", ""))
        for r in pg.evaluate(
            "[...document.querySelectorAll('.xptab tbody tr')].map(r=>[...r.cells].map(c=>c.innerText.trim()))"
        )
        if r[0].endswith("bp")
    ]
    cuts = sorted({(x - 1) % n for e in pick for x in getattr(BR, e).search(Seq(s), linear=not circ)}) if True else []
    if circ:
        want = [n] if not cuts else [((cuts[(i + 1) % len(cuts)] - c) % n) or n for i, c in enumerate(cuts)]
    else:
        q = [0] + [c for c in cuts if 0 < c < n] + [n]
        want = [b - a for a, b in zip(q, q[1:])]
    if shown or cuts:
        ok(
            f"digest {pick} {'circular' if circ else 'linear'} {n}",
            sorted(shown) == sorted(sorted(want)[-60:]),
            (sorted(shown), sorted(want)),
        )


# ---------- plate reader: layouts from several machines
def matrix(P, sep="\t", dec=".", lead=""):
    R, C = P.shape
    q = lambda v: ("OVRFLW" if np.isnan(v) else f"{v:.4f}").replace(".", dec)
    return (
        lead
        + sep.join([""] + [str(i + 1) for i in range(C)])
        + "\n"
        + "\n".join(sep.join([chr(65 + r)] + [q(v) for v in P[r]]) for r in range(R))
        + "\n"
    )


wn = lambda r, c: f"{chr(65 + r)}{c + 1}"
for rep, (R, C) in enumerate([(8, 12), (16, 24), (8, 12), (6, 8), (8, 12)]):
    P = np.round(rng.uniform(0.05, 2.4, (R, C)), 4)
    if rep == 0:
        P[7, 11] = np.nan
    txt = [
        matrix(P, lead="Software Version\t3.11\nPlate Number\tPlate 1\nWavelength 450\n\n"),
        matrix(P, ";", ",", "Plate: 1\n"),
        "Well\tSample\tOD600\n"
        + "\n".join(f"{chr(65 + r)}{c + 1:02d}\tx\t{P[r, c]:.4f}" for r in range(R) for c in range(C)),
        matrix(P, ","),
        matrix(P),
    ][rep]
    new("reader", txt)
    reps = {"Std A": [(0, 0), (0, 1), (0, 2)], "Sample µ1": [(1, 0), (1, 1)], "S <b>2": [(2, c) for c in range(5)]}
    blanks = [(3, 0), (3, 1), (3, 2)]
    pg.evaluate(
        "([l,b])=>{const it=Store.get(location.hash.slice(3)); it.labels=l; it.blanks=b; Store.put(it)}",
        [{wn(*w): n for n, ws in reps.items() for w in ws}, [wn(*w) for w in blanks]],
    )
    pg.wait_for_timeout(400)
    tab(1)
    c = {r[0]: r for r in copy()}
    B = np.mean([P[w] for w in blanks])
    for n, ws in reps.items():
        v = np.array([P[w] for w in ws]) - B
        near("reader", f"{rep} mean {n}", c[n][1], v.mean(), 1e-3)
        near("reader", f"{rep} sd {n}", c[n][2], v.std(ddof=1), 1e-3)
        ok("reader n", c[n][4] == str(len(ws)), c[n])
print(
    f"seed {seed}: {good} ok, {bad} bad; largest relative difference:",
    {k: f"{v:.1e}" for k, v in worst.items()},
    h.errs[:3],
)
h.close()
sys.exit(bool(bad))
