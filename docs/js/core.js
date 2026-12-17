/* Benchside core: pure functions with no DOM access, shared by the app UI, the assistant's tools and the tests.
 * Exposes window.BenchCore (or globalThis.BenchCore under Node). */
(function (root) {
  "use strict";

  /* ---------------- scientific expression evaluator ----------------
   * Safe recursive-descent parser (no eval). Supports + - * / ^, unary minus, postfix % and !,
   * implicit multiplication (2pi, 3(4+1), (1+2)(3+4)), functions and lab constants. */
  const CONSTANTS = {
    pi: Math.PI, e: Math.E,
    NA: 6.02214076e23,   // Avogadro, 1/mol
    R: 8.314462618,      // gas constant, J/(mol·K)
    F: 96485.33212,      // Faraday, C/mol
    kB: 1.380649e-23,    // Boltzmann, J/K
    h: 6.62607015e-34,   // Planck, J·s
    c: 299792458         // speed of light, m/s
  };
  const FUNCS = {
    sqrt: Math.sqrt, cbrt: Math.cbrt, abs: Math.abs, exp: Math.exp,
    ln: Math.log, log: Math.log10, log10: Math.log10, log2: Math.log2,
    floor: Math.floor, ceil: Math.ceil, round: Math.round,
    sinh: Math.sinh, cosh: Math.cosh, tanh: Math.tanh,
    min: Math.min, max: Math.max
  };
  const TRIG = { sin: Math.sin, cos: Math.cos, tan: Math.tan };
  const ITRIG = { asin: Math.asin, acos: Math.acos, atan: Math.atan };

  function tokenize(src) {
    const s = String(src)
      .replace(/×/g, "*").replace(/÷/g, "/").replace(/[−–]/g, "-")
      .replace(/π/g, "pi").replace(/²/g, "^2").replace(/³/g, "^3");
    const out = [];
    let i = 0;
    while (i < s.length) {
      const ch = s[i];
      if (/\s/.test(ch)) { i++; continue; }
      const num = /^(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?/.exec(s.slice(i));
      if (num) { out.push({ t: "num", v: parseFloat(num[0]) }); i += num[0].length; continue; }
      const id = /^[A-Za-z_][A-Za-z0-9_]*/.exec(s.slice(i));
      if (id) { out.push({ t: "id", v: id[0] }); i += id[0].length; continue; }
      if ("+-*/^(),%!√".includes(ch)) { out.push({ t: "op", v: ch }); i++; continue; }
      throw new Error(`Unexpected “${ch}”`);
    }
    return out;
  }

  function evaluate(src, opts = {}) {
    const deg = !!opts.degrees, ans = opts.ans;
    const toks = tokenize(src);
    if (!toks.length) throw new Error("Empty expression");
    let p = 0;
    const peek = () => toks[p], next = () => toks[p++];
    const isOp = (tk, v) => tk && tk.t === "op" && tk.v === v;
    const startsOperand = tk => tk && (tk.t === "num" || tk.t === "id" || isOp(tk, "(") || isOp(tk, "√"));

    function expr() {
      let v = term();
      while (isOp(peek(), "+") || isOp(peek(), "-")) { const o = next().v; const r = term(); v = o === "+" ? v + r : v - r; }
      return v;
    }
    function term() {
      let v = unary();
      for (;;) {
        if (isOp(peek(), "*")) { next(); v *= unary(); }
        else if (isOp(peek(), "/")) { next(); const d = unary(); v /= d; }
        else if (startsOperand(peek())) v *= unary(); // implicit multiplication
        else return v;
      }
    }
    function unary() {
      if (isOp(peek(), "-")) { next(); return -unary(); }
      if (isOp(peek(), "+")) { next(); return unary(); }
      if (isOp(peek(), "√")) { next(); return Math.sqrt(power()); } // √9×2 = 6
      return power();
    }
    function power() {
      const b = postfix();
      if (isOp(peek(), "^")) { next(); return Math.pow(b, unary()); } // right-assoc, allows 2^-3
      return b;
    }
    function postfix() {
      let v = primary();
      for (;;) {
        if (isOp(peek(), "%")) { next(); v /= 100; }
        else if (isOp(peek(), "!")) { next(); v = factorial(v); }
        else return v;
      }
    }
    function args() {
      if (!isOp(peek(), "(")) throw new Error("Expected “(” after function");
      next();
      const a = [expr()];
      while (isOp(peek(), ",")) { next(); a.push(expr()); }
      if (!isOp(next(), ")")) throw new Error("Missing “)”");
      return a;
    }
    function primary() {
      const tk = next();
      if (!tk) throw new Error("Expression ends too early");
      if (tk.t === "num") return tk.v;
      if (isOp(tk, "(")) { const v = expr(); if (!isOp(next(), ")")) throw new Error("Missing “)”"); return v; }
      if (tk.t === "id") {
        const name = tk.v;
        if (name in TRIG) { const [x] = args(); return TRIG[name](deg ? x * Math.PI / 180 : x); }
        if (name in ITRIG) { const [x] = args(); const r = ITRIG[name](x); return deg ? r * 180 / Math.PI : r; }
        if (name in FUNCS) return FUNCS[name](...args());
        if (name === "ans") { if (ans === undefined || !isFinite(ans)) throw new Error("No previous answer"); return ans; }
        if (name in CONSTANTS) return CONSTANTS[name];
        throw new Error(`Unknown name “${name}”`);
      }
      throw new Error(`Unexpected “${tk.v}”`);
    }
    function factorial(n) {
      if (n < 0 || !Number.isInteger(n)) throw new Error("Factorial needs a whole number ≥ 0");
      if (n > 170) return Infinity;
      let r = 1; for (let k = 2; k <= n; k++) r *= k; return r;
    }

    const v = expr();
    if (p < toks.length) throw new Error(`Unexpected “${toks[p].v}”`);
    if (Number.isNaN(v)) throw new Error("Not a number (check the domain, e.g. sqrt of a negative)");
    return v;
  }

  /* ---------------- delimited text (CSV / TSV / pasted cells) ---------------- */
  function detectDelimiter(text) {
    const first = String(text).split(/\r?\n/).find(l => l.trim()) || "";
    if (first.includes("\t")) return "\t";
    const semi = (first.match(/;/g) || []).length, comma = (first.match(/,/g) || []).length;
    return semi > comma ? ";" : ",";
  }
  function parseDelimited(text, delim) {
    text = String(text || "").replace(/^\uFEFF/, "");
    delim = delim || detectDelimiter(text);
    const rows = []; let row = [], cell = "", q = false;
    for (let i = 0; i < text.length; i++) {
      const ch = text[i];
      if (q) {
        if (ch === '"') { if (text[i + 1] === '"') { cell += '"'; i++; } else q = false; }
        else cell += ch;
      } else if (ch === '"' && cell === "") q = true;
      else if (ch === delim) { row.push(cell); cell = ""; }
      else if (ch === "\n" || ch === "\r") {
        if (ch === "\r" && text[i + 1] === "\n") i++;
        row.push(cell); rows.push(row); row = []; cell = "";
      } else cell += ch;
    }
    if (cell !== "" || row.length) { row.push(cell); rows.push(row); }
    const clean = rows.map(r => r.map(c => c.trim())).filter(r => r.some(c => c !== ""));
    const width = Math.max(0, ...clean.map(r => r.length));
    return clean.map(r => r.concat(Array(width - r.length).fill("")));
  }
  function toNumber(v) {
    if (typeof v === "number") return isFinite(v) ? v : NaN;
    const s = String(v ?? "").trim().replace(/\u2212/g, "-").replace(/,(?=\d{3}(\D|$))/g, "");
    if (!s || !/^[-+]?(\d+\.?\d*|\.\d+)([eE][-+]?\d+)?$/.test(s)) return NaN;
    return Number(s);
  }
  // Treat row 0 as a header unless it looks like data (mostly numeric where the column below is numeric).
  function looksLikeHeader(rows) {
    if (rows.length < 2) return false;
    const h = rows[0];
    const numericHeader = h.filter(c => !isNaN(toNumber(c))).length;
    return numericHeader < Math.ceil(h.length / 2);
  }
  function toDataset(rows, hasHeader) {
    if (hasHeader === undefined) hasHeader = looksLikeHeader(rows);
    const width = rows.length ? rows[0].length : 0;
    const columns = hasHeader ? rows[0].map((c, i) => c || `Column ${i + 1}`) : Array.from({ length: width }, (_, i) => `Column ${i + 1}`);
    return { columns: dedupeNames(columns), rows: hasHeader ? rows.slice(1) : rows };
  }
  function dedupeNames(names) {
    const seen = {};
    return names.map(n => { const k = String(n).trim() || "Column"; seen[k] = (seen[k] || 0) + 1; return seen[k] > 1 ? `${k} (${seen[k]})` : k; });
  }
  function toDelimited(columns, rows, delim = ",") {
    const q = v => { const s = String(v ?? ""); return /[",\n\r\t;]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; };
    return [columns, ...rows].map(r => r.map(q).join(delim)).join("\n");
  }

  /* ---------------- statistics ---------------- */
  function columnValues(ds, col) {
    const i = typeof col === "number" ? col : ds.columns.indexOf(col);
    return i < 0 ? [] : ds.rows.map(r => toNumber(r[i]));
  }
  function isNumericColumn(ds, col) {
    const vals = columnValues(ds, col), filled = ds.rows.filter(r => String(r[typeof col === "number" ? col : ds.columns.indexOf(col)] ?? "").trim() !== "").length;
    const nums = vals.filter(v => !isNaN(v)).length;
    return filled > 0 && nums / filled >= 0.8;
  }
  function describe(values) {
    const v = values.filter(x => typeof x === "number" && !isNaN(x));
    const n = v.length;
    if (!n) return { n: 0 };
    const mean = v.reduce((a, b) => a + b, 0) / n;
    const sd = n > 1 ? Math.sqrt(v.reduce((a, b) => a + (b - mean) ** 2, 0) / (n - 1)) : NaN;
    const sorted = [...v].sort((a, b) => a - b);
    const q = f => { const pos = (n - 1) * f, lo = Math.floor(pos), hi = Math.ceil(pos); return sorted[lo] + (sorted[hi] - sorted[lo]) * (pos - lo); };
    return { n, mean, sd, sem: n > 1 ? sd / Math.sqrt(n) : NaN, min: sorted[0], max: sorted[n - 1], median: q(0.5), cv: mean !== 0 && n > 1 ? 100 * sd / Math.abs(mean) : NaN };
  }
  function linearFit(xs, ys) {
    const pts = xs.map((x, i) => [x, ys[i]]).filter(([x, y]) => isFinite(x) && isFinite(y));
    const n = pts.length;
    if (n < 2) return null;
    const mx = pts.reduce((a, p) => a + p[0], 0) / n, my = pts.reduce((a, p) => a + p[1], 0) / n;
    let sxx = 0, sxy = 0, syy = 0;
    pts.forEach(([x, y]) => { sxx += (x - mx) ** 2; sxy += (x - mx) * (y - my); syy += (y - my) ** 2; });
    if (sxx === 0) return null;
    const slope = sxy / sxx, intercept = my - slope * mx;
    const r2 = syy === 0 ? 1 : (sxy * sxy) / (sxx * syy);
    return { slope, intercept, r2, n };
  }
  function groupMeans(ds, xCol, yCol) {
    const xi = ds.columns.indexOf(xCol), yi = ds.columns.indexOf(yCol);
    const groups = new Map();
    ds.rows.forEach(r => { const k = String(r[xi] ?? "").trim(); const v = toNumber(r[yi]); if (!k || isNaN(v)) return; if (!groups.has(k)) groups.set(k, []); groups.get(k).push(v); });
    return [...groups.entries()].map(([label, vals]) => ({ label, ...describe(vals) }));
  }

  /* ---------------- first-guess chart for a dataset ---------------- */
  function autoChart(ds) {
    const cols = ds.columns, numeric = cols.filter(c => isNumericColumn(ds, c));
    if (!cols.length || !ds.rows.length) return { type: "none", x: null, ys: [] };
    const x = cols[0];
    if (numeric.includes(x)) {
      const ys = numeric.filter(c => c !== x).slice(0, 6);
      if (!ys.length) return { type: "line", x: "#", ys: [x], reason: "One numeric column: plotted against row number." };
      const xv = columnValues(ds, x).filter(v => !isNaN(v));
      const mono = xv.every((v, i) => i === 0 || v > xv[i - 1]) || xv.every((v, i) => i === 0 || v < xv[i - 1]);
      return mono
        ? { type: "line", x, ys, reason: `${x} increases steadily, so this is a line chart of ${ys.join(", ")} against it.` }
        : { type: "scatter", x, ys, reason: `${x} is numeric but not ordered, so this is a scatter plot.` };
    }
    const ys = numeric.slice(0, 6);
    if (!ys.length) return { type: "none", x, ys: [], reason: "No numeric columns to plot." };
    const labels = ds.rows.map(r => String(r[0] ?? "").trim()).filter(Boolean);
    const repeats = new Set(labels).size < labels.length;
    return repeats
      ? { type: "meansd", x, ys: ys.slice(0, 3), reason: `${x} has repeated groups, so this shows the mean ± SD of each group.` }
      : { type: "bar", x, ys, reason: `${x} names categories, so this is a bar chart.` };
  }


  /* ---------------- hypothesis tests ----------------
   * Exact p-values via the regularized incomplete beta function (Numerical Recipes, Lentz continued fraction). */
  function logGamma(x) {
    const g = 7, c = [0.99999999999980993, 676.5203681218851, -1259.1392167224028, 771.32342877765313, -176.61502916214059, 12.507343278686905, -0.13857109526572012, 9.9843695780195716e-6, 1.5056327351493116e-7];
    if (x < 0.5) return Math.log(Math.PI / Math.abs(Math.sin(Math.PI * x))) - logGamma(1 - x);
    x -= 1; let a = c[0]; const t = x + g + 0.5;
    for (let i = 1; i < g + 2; i++) a += c[i] / (x + i);
    return 0.5 * Math.log(2 * Math.PI) + (x + 0.5) * Math.log(t) - t + Math.log(a);
  }
  function betacf(x, a, b) {
    const FPMIN = 1e-300; let qab = a + b, qap = a + 1, qam = a - 1, c = 1, d = 1 - qab * x / qap;
    if (Math.abs(d) < FPMIN) d = FPMIN; d = 1 / d; let h = d;
    for (let m = 1; m <= 300; m++) {
      const m2 = 2 * m; let aa = m * (b - m) * x / ((qam + m2) * (a + m2));
      d = 1 + aa * d; if (Math.abs(d) < FPMIN) d = FPMIN; c = 1 + aa / c; if (Math.abs(c) < FPMIN) c = FPMIN; d = 1 / d; h *= d * c;
      aa = -(a + m) * (qab + m) * x / ((a + m2) * (qap + m2));
      d = 1 + aa * d; if (Math.abs(d) < FPMIN) d = FPMIN; c = 1 + aa / c; if (Math.abs(c) < FPMIN) c = FPMIN; d = 1 / d;
      const del = d * c; h *= del; if (Math.abs(del - 1) < 1e-15) break;
    }
    return h;
  }
  function betaInc(x, a, b) { // regularized I_x(a, b)
    if (x <= 0) return 0; if (x >= 1) return 1;
    const bt = Math.exp(logGamma(a + b) - logGamma(a) - logGamma(b) + a * Math.log(x) + b * Math.log(1 - x));
    return x < (a + 1) / (a + b + 2) ? bt * betacf(x, a, b) / a : 1 - bt * betacf(1 - x, b, a) / b;
  }
  const tTwoSidedP = (t, df) => betaInc(df / (df + t * t), df / 2, 0.5);
  const fUpperP = (F, d1, d2) => F <= 0 ? 1 : betaInc(d2 / (d2 + d1 * F), d2 / 2, d1 / 2);
  function tCritical(df, alpha = 0.05) { // two-sided critical value by bisection
    let lo = 0, hi = 1000;
    for (let i = 0; i < 200; i++) { const mid = (lo + hi) / 2; if (tTwoSidedP(mid, df) > alpha) lo = mid; else hi = mid; }
    return (lo + hi) / 2;
  }
  const clean = v => v.map(Number).filter(x => Number.isFinite(x));
  function meanVar(v) { const n = v.length, m = v.reduce((a, b) => a + b, 0) / n; return { n, mean: m, var: n > 1 ? v.reduce((a, b) => a + (b - m) ** 2, 0) / (n - 1) : NaN }; }

  /** Welch's two-sample t-test (unequal variances). */
  function welchT(a, b) {
    a = clean(a); b = clean(b);
    if (a.length < 2 || b.length < 2) throw new Error("Each group needs at least 2 values");
    const A = meanVar(a), B = meanVar(b), sa = A.var / A.n, sb = B.var / B.n, se = Math.sqrt(sa + sb);
    if (se === 0) throw new Error("Both groups have zero variance");
    const t = (A.mean - B.mean) / se, df = (sa + sb) ** 2 / (sa ** 2 / (A.n - 1) + sb ** 2 / (B.n - 1));
    const p = tTwoSidedP(t, df), tc = tCritical(df), diff = A.mean - B.mean;
    return { test: "Welch t-test", t, df, p, meanA: A.mean, meanB: B.mean, nA: A.n, nB: B.n, diff, ci95: [diff - tc * se, diff + tc * se] };
  }
  /** Paired t-test on equal-length samples (pairs with a missing value are dropped). */
  function pairedT(a, b) {
    const d = [];
    for (let i = 0; i < Math.min(a.length, b.length); i++) { const x = Number(a[i]), y = Number(b[i]); if (Number.isFinite(x) && Number.isFinite(y)) d.push(x - y); }
    if (d.length < 2) throw new Error("Need at least 2 complete pairs");
    const D = meanVar(d), se = Math.sqrt(D.var / D.n);
    if (se === 0) throw new Error("All differences are identical");
    const t = D.mean / se, df = D.n - 1, tc = tCritical(df);
    return { test: "Paired t-test", t, df, p: tTwoSidedP(t, df), nPairs: D.n, diff: D.mean, ci95: [D.mean - tc * se, D.mean + tc * se] };
  }
  /** One-way ANOVA. groups: [{label, values}] */
  function anova1(groups) {
    const gs = groups.map(g => ({ label: g.label, v: clean(g.values) })).filter(g => g.v.length);
    if (gs.length < 2) throw new Error("ANOVA needs at least 2 groups");
    const all = gs.flatMap(g => g.v), N = all.length, k = gs.length, grand = all.reduce((a, b) => a + b, 0) / N;
    if (N - k < 1) throw new Error("Not enough replicates for ANOVA");
    let ssb = 0, ssw = 0;
    gs.forEach(g => { const m = g.v.reduce((a, b) => a + b, 0) / g.v.length; ssb += g.v.length * (m - grand) ** 2; g.v.forEach(x => { ssw += (x - m) ** 2; }); });
    const df1 = k - 1, df2 = N - k, F = (ssb / df1) / (ssw / df2);
    return { test: "One-way ANOVA", F, df1, df2, p: ssw === 0 ? 0 : fUpperP(F, df1, df2), etaSquared: ssb / (ssb + ssw), groups: gs.map(g => ({ label: g.label, n: g.v.length, mean: g.v.reduce((a, b) => a + b, 0) / g.v.length })) };
  }
  /** All pairwise Welch t-tests with Holm-adjusted p-values (a post-hoc for ANOVA). */
  function pairwiseWelchHolm(groups) {
    const pairs = [];
    for (let i = 0; i < groups.length; i++) for (let j = i + 1; j < groups.length; j++) {
      try { const r = welchT(groups[i].values, groups[j].values); pairs.push({ a: groups[i].label, b: groups[j].label, diff: r.diff, p: r.p }); } catch { /* skip pairs without 2 values each */ }
    }
    const order = pairs.map((x, i) => i).sort((i, j) => pairs[i].p - pairs[j].p);
    let running = 0;
    order.forEach((idx, rank) => { running = Math.max(running, Math.min(1, (pairs.length - rank) * pairs[idx].p)); pairs[idx].pHolm = running; });
    return pairs;
  }

  /* ---------------- standard curves ---------------- */
  function quadFit(xs, ys) { // y = a + b x + c x^2 by least squares
    const pts = xs.map((x, i) => [x, ys[i]]).filter(([x, y]) => isFinite(x) && isFinite(y));
    if (pts.length < 3) return null;
    let S = [0, 0, 0, 0, 0], T = [0, 0, 0];
    pts.forEach(([x, y]) => { for (let k = 0; k < 5; k++) S[k] += x ** k; for (let k = 0; k < 3; k++) T[k] += y * x ** k; });
    const M = [[S[0], S[1], S[2], T[0]], [S[1], S[2], S[3], T[1]], [S[2], S[3], S[4], T[2]]];
    for (let c = 0; c < 3; c++) { // Gauss-Jordan
      let piv = c; for (let r = c + 1; r < 3; r++) if (Math.abs(M[r][c]) > Math.abs(M[piv][c])) piv = r;
      [M[c], M[piv]] = [M[piv], M[c]]; if (Math.abs(M[c][c]) < 1e-15) return null;
      for (let r = 0; r < 3; r++) if (r !== c) { const f = M[r][c] / M[c][c]; for (let k = c; k < 4; k++) M[r][k] -= f * M[c][k]; }
    }
    const a = M[0][3] / M[0][0], b = M[1][3] / M[1][1], c = M[2][3] / M[2][2];
    const my = pts.reduce((s, p) => s + p[1], 0) / pts.length;
    const ssr = pts.reduce((s, [x, y]) => s + (y - (a + b * x + c * x * x)) ** 2, 0), sst = pts.reduce((s, p) => s + (p[1] - my) ** 2, 0);
    return { a, b, c, r2: sst ? 1 - ssr / sst : 1, n: pts.length };
  }
  /**
   * Fit a standard curve (x = known concentration, y = signal) and read unknown signals back to concentration.
   * model: "linear" | "quadratic". Unknowns outside the standards' signal range are flagged as extrapolated.
   */
  function standardCurve(xs, ys, unknowns, model = "linear", dilution = 1) {
    const pts = xs.map((x, i) => [Number(x), Number(ys[i])]).filter(([x, y]) => isFinite(x) && isFinite(y));
    const yMin = Math.min(...pts.map(p => p[1])), yMax = Math.max(...pts.map(p => p[1]));
    const xMin = Math.min(...pts.map(p => p[0])), xMax = Math.max(...pts.map(p => p[0]));
    let fit, invert;
    if (model === "quadratic") {
      fit = quadFit(pts.map(p => p[0]), pts.map(p => p[1]));
      if (!fit) throw new Error("A quadratic curve needs at least 3 standards");
      invert = y => {
        const { a, b, c } = fit;
        if (Math.abs(c) < 1e-14) return (y - a) / b;
        const disc = b * b - 4 * c * (a - y); if (disc < 0) return NaN;
        const r1 = (-b + Math.sqrt(disc)) / (2 * c), r2 = (-b - Math.sqrt(disc)) / (2 * c);
        const span = xMax - xMin, inR = r => r >= xMin - span && r <= xMax + span; // prefer the root near the standards
        const c1 = inR(r1), c2 = inR(r2);
        if (c1 && !c2) return r1; if (c2 && !c1) return r2;
        const mid = (xMin + xMax) / 2; return Math.abs(r1 - mid) <= Math.abs(r2 - mid) ? r1 : r2;
      };
    } else {
      fit = linearFit(pts.map(p => p[0]), pts.map(p => p[1]));
      if (!fit) throw new Error("A linear curve needs at least 2 standards with different concentrations");
      if (fit.slope === 0) throw new Error("The standards' signal doesn't change with concentration");
      invert = y => (y - fit.intercept) / fit.slope;
    }
    const results = (unknowns || []).map(u => {
      const y = Number(u.signal);
      if (!isFinite(y)) return { label: u.label, signal: u.signal, conc: NaN, note: "not a number" };
      const x = invert(y), conc = x * (Number(dilution) || 1);
      const outside = y < yMin || y > yMax;
      return { label: u.label, signal: y, conc, note: !isFinite(x) ? "no solution on this curve" : outside ? (y < yMin ? "below lowest standard: extrapolated" : "above highest standard: extrapolated, dilute and re-run") : "" };
    });
    return { model, fit, range: { yMin, yMax, xMin, xMax }, results };
  }

  /* ---------------- bench math used by the assistant ---------------- */
  function solveDilution({ c1, c2, v1, v2 }) {
    const vals = { c1, c2, v1, v2 }, missing = Object.keys(vals).filter(k => vals[k] === undefined || vals[k] === null || vals[k] === "");
    if (missing.length !== 1) throw new Error("Give exactly three of c1, c2, v1, v2");
    const n = k => { const x = Number(vals[k]); if (!(x > 0)) throw new Error(`${k} must be a positive number`); return x; };
    const m = missing[0];
    if (m === "v1") vals.v1 = n("c2") * n("v2") / n("c1");
    if (m === "v2") vals.v2 = n("c1") * n("v1") / n("c2");
    if (m === "c1") vals.c1 = n("c2") * n("v2") / n("v1");
    if (m === "c2") vals.c2 = n("c1") * n("v1") / n("v2");
    return { ...Object.fromEntries(Object.entries(vals).map(([k, v]) => [k, Number(v)])), solved: m, diluent: Number(vals.v2) - Number(vals.v1) };
  }
  function solveMolarity({ mw, mass_g, concentration_M, volume_L }) {
    if (!(Number(mw) > 0)) throw new Error("mw (g/mol) must be a positive number");
    const vals = { mass_g, concentration_M, volume_L }, missing = Object.keys(vals).filter(k => vals[k] === undefined || vals[k] === null || vals[k] === "");
    if (missing.length !== 1) throw new Error("Give exactly two of mass_g, concentration_M, volume_L");
    const W = Number(mw), m = Number(mass_g), c = Number(concentration_M), v = Number(volume_L);
    if (missing[0] === "mass_g") return { mass_g: c * v * W, solved: "mass_g" };
    if (missing[0] === "concentration_M") return { concentration_M: m / W / v, solved: "concentration_M" };
    return { volume_L: m / W / c, solved: "volume_L" };
  }

  root.BenchCore = {
    evaluate, CONSTANTS, tokenize,
    detectDelimiter, parseDelimited, toNumber, looksLikeHeader, toDataset, toDelimited, dedupeNames,
    columnValues, isNumericColumn, describe, linearFit, groupMeans, autoChart,
    solveDilution, solveMolarity,
    betaInc, tTwoSidedP, fUpperP, tCritical, welchT, pairedT, anova1, pairwiseWelchHolm, quadFit, standardCurve
  };
})(typeof window !== "undefined" ? window : globalThis);
