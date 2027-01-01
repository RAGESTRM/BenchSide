/* BenchSide assays: the maths behind qPCR, growth curves, enzyme kinetics, restriction digests and plate-reader files.
 * Pure functions, no DOM. Needs js/core.js first. Exposes window.BenchAssays. */
(function (root) {
  "use strict";
  const C = root.BenchCore;
  const num = v => (v === null || v === undefined || v === "" ? NaN : typeof v === "number" ? v : C.toNumber(v));
  const mean = v => v.reduce((a, b) => a + b, 0) / v.length;
  const sd = v => { if (v.length < 2) return NaN; const m = mean(v); return Math.sqrt(v.reduce((a, x) => a + (x - m) ** 2, 0) / (v.length - 1)); };
  const uniq = v => [...new Set(v)];

  /* ---------- qPCR: relative expression ----------
   * rows: [{sample, group, target, ct}], one per well. Technical replicates are averaged first, so n is the number of samples.
   * Each Ct is weighted by log2(efficiency), so 2 for every target is the usual delta-delta-Ct and measured
   * efficiencies give the Pfaffl ratio. Several reference genes are averaged (the geometric mean of their amounts). */
  const dec = v => (typeof v === "number" ? v : v === null || v === undefined || String(v).trim() === "" ? NaN : C.toNumber(C.plainNumber(v, true))); // a Ct, an OD: never in the thousands, so 27,113 is 27.113
  /** Primer efficiency as typed: 1.94, 1,94 or 94%. NaN when it is anything else. */
  function readEff(v) { const m = /^(\d+(?:[.,]\d+)?)\s*%$/.exec(String(v ?? "").trim()); return m ? 1 + dec(m[1]) / 100 : dec(v); }
  function qpcr({ rows, refs, control, eff = {} }) {
    refs = (Array.isArray(refs) ? refs : [refs]).filter(Boolean);
    if (!refs.length) throw new Error("Choose a reference gene");
    const warn = [], cells = Object.create(null), groupOf = Object.create(null), order = [];
    let blank = 0; const high = [];
    for (const r of rows) {
      const s = String(r.sample || "").trim(), t = String(r.target || "").trim(), g = String(r.group || r.sample || "").trim(), ct = dec(r.ct);
      if (!s || !t) continue;
      if (groupOf[s] === undefined) { groupOf[s] = g; order.push(s); } else if (groupOf[s] !== g) throw new Error(`${s} is in two groups: ${groupOf[s]} and ${g}`);
      if (!Number.isFinite(ct) || ct <= 0) { blank++; continue; }
      if (ct > 60) { high.push(`${s}, ${t}: ${String(r.ct).trim()}`); continue; }
      ((cells[s] = cells[s] || {})[t] = cells[s][t] || []).push(ct);
    }
    if (blank) warn.push(`${blank} well${blank === 1 ? " has" : "s have"} no Ct and ${blank === 1 ? "is" : "are"} left out. A target that did not amplify has no fold change. If there was too little of it to detect, leaving wells out makes the expression look higher than it is.`);
    if (high.length) warn.push(`A Ct is never above 60, so ${high.length === 1 ? "this well is" : "these wells are"} left out: ${high.slice(0, 4).join("; ")}${high.length > 4 ? ` and ${high.length - 4} more` : ""}.`);
    const targets = uniq(rows.map(r => String(r.target || "").trim()).filter(Boolean)), missing = refs.filter(r => !targets.includes(r));
    if (missing.length) throw new Error(`No wells for the reference gene ${missing.join(", ")}`);
    const E = t => { if (String(eff[t] ?? "").trim() === "") return 2; const e = readEff(eff[t]); if (!Number.isFinite(e)) throw new Error(`The efficiency for ${t}, “${eff[t]}”, cannot be read. Type it as 1.94 or as 94%`); if (e <= 1 || e > 2.2) throw new Error(`Efficiency for ${t} should be above 1 and not more than 2.2 (2 is perfect doubling)`); return e; };
    const wells = [];
    for (const s of order) for (const t of targets) {
      const v = (cells[s] || {})[t]; if (!v) continue;
      const w = { sample: s, group: groupOf[s], target: t, n: v.length, ct: mean(v), sd: sd(v) }; wells.push(w);
      if (w.sd > 0.5) warn.push(`${s}, ${t}: the replicates spread by ${w.sd.toFixed(2)} Ct (SD). Over 0.5 often means a pipetting error, or very few copies.`);
      if (w.ct > 35) warn.push(`${s}, ${t}: a mean Ct of ${w.ct.toFixed(1)} is late. Above about 35 the amount is unreliable.`);
    }
    const L = (s, t) => { const v = (cells[s] || {})[t]; return v ? mean(v) * Math.log2(E(t)) : NaN; };
    const groups = uniq(order.map(s => groupOf[s]));
    if (control === undefined || control === "") control = groups[0];
    if (!groups.includes(control)) throw new Error(`No samples in the control group ${control}`);
    // a sample without every reference gene cannot be used: said by name, because its group may be gone from the table with it
    { const no = order.filter(s => cells[s] && refs.some(r => !cells[s][r])), g0 = groups.filter(g => order.filter(s => groupOf[s] === g).every(s => !cells[s] || no.includes(s)) && order.some(s => groupOf[s] === g && no.includes(s)));
      if (no.length) warn.push(`${no.slice(0, 4).join(", ")}${no.length > 4 ? ` and ${no.length - 4} more` : ""}: no Ct for ${uniq(no.flatMap(s => refs.filter(r => !cells[s][r]))).join(", ")}, so ${no.length === 1 ? "this sample is" : "these samples are"} left out.${g0.length ? ` That leaves nothing of ${g0.join(" and ")}.` : ""}`); }
    const out = [];
    for (const t of targets.filter(x => !refs.includes(x))) {
      const d = Object.create(null); // delta per sample
      for (const s of order) { const rf = refs.map(r => L(s, r)), x = L(s, t); if (Number.isFinite(x) && rf.every(Number.isFinite)) (d[groupOf[s]] = d[groupOf[s]] || []).push({ sample: s, dct: x - mean(rf) }); }
      if (!d[control]) { warn.push(`${t}: no complete sample in ${control}, so there is nothing to compare with.`); continue; }
      { const gone = groups.filter(g => !d[g] && order.some(s => groupOf[s] === g && cells[s] && refs.every(r => cells[s][r]))); if (gone.length) warn.push(`${t}: no Ct in ${gone.join(" and ")}, so ${gone.length === 1 ? "that group is" : "those groups are"} not in its table.`); }
      const base = d[control].map(x => x.dct), m0 = mean(base);
      for (const g of groups) {
        if (!d[g]) continue; const v = d[g].map(x => x.dct), dd = mean(v) - m0;
        const r = { target: t, group: g, n: v.length, dct: mean(v), sd: sd(v), ddct: dd, fold: 2 ** -dd, control: g === control, samples: d[g].map(x => ({ sample: x.sample, dct: x.dct, fold: 2 ** -(x.dct - m0) })), p: NaN, ci95: null };
        if (g !== control && v.length > 1 && base.length > 1) { try { const w = C.welchT(v, base); r.p = w.p; r.ci95 = [2 ** -w.ci95[1], 2 ** -w.ci95[0]]; } catch { /* no spread to test */ } }
        out.push(r);
      }
      if (Object.values(d).some(x => x.length < 3)) warn.push(`${t}: fewer than 3 samples in a group. Technical replicates do not count, so treat the p value and interval with care.`);
    }
    return { results: out, wells, control, groups, targets, warn: uniq(warn) };
  }
  /** Efficiency from a dilution series: amounts (any unit) against Ct. */
  /** The lines of a dilution series, amount first, then one or more Ct values. A Ct is never in the thousands, so its comma is a decimal one;
   * the amounts are judged together. -> { amounts, cts, pairs, left: lines that could not be used } */
  function readSeries(text) {
    const dot = v => v.replace(",", "."), left = [], rows = [], lines = String(text || "").split(/\r?\n/).map(l => l.trim().replace(/\u2212/g, "-"));
    const cut = l => {
      if (/[\t;]/.test(l)) return l.split(/\s*[\t;]\s*/);
      l = l.replace(/^(\d{1,3})((?: \d{3})+)(?=[\s,]+\S)/, (m, a, b) => a + b.replace(/ /g, "")); // 1 000 000
      if (/,\s|\s,/.test(l)) return l.split(/\s*,\s+|\s+,\s*|\s+/); if (/\s/.test(l)) return l.split(/\s+/);
      const p = l.split(","); if (p.length < 3 || l.includes(".")) return p; // 1000,17.2,17.4
      return p.length === 3 ? (/^0$/.test(p[0]) ? [p[0] + "." + p[1], p[2]] : [p[0], p[1] + "." + p[2]]) : null; // 0,1,20 and 1000,17,9
    };
    const last = lines.reduce((a, l, i) => (l ? i : a), -1);
    lines.forEach((l, i) => { if (!l) return; const c = cut(l), v = c && c.filter(x => x !== ""); if (!v || v.length < 2) { if (v && i === last) return; if (i || /\d/.test(l)) left.push(l); return; } rows.push({ l, i, a: v[0], c: v.slice(1).map(x => C.toNumber(dot(x))) }); });
    const thousand = /^[1-9]\d{0,2},\d{3}$/, dec = !rows.some(r => /\.\d/.test(r.a)) && rows.some(r => /^\d*,\d+$/.test(r.a) && !thousand.test(r.a)), pairs = [];
    rows.forEach(r => {
      const a = C.toNumber(thousand.test(r.a) ? (dec ? dot(r.a) : r.a.replace(",", "")) : C.plainNumber(r.a, true)), ct = r.c.filter(x => x > 0 && x <= 60);
      if (!(a > 0) && !ct.length && r === rows[0] && !/^[\d.,-]+$/.test(r.a)) return; // the column names
      if (!(a > 0) || ct.length < r.c.length) left.push(r.l); if (a > 0 && ct.length) pairs.push([a, ct]);
    });
    return { pairs, left, amounts: pairs.flatMap(p => p[1].map(() => p[0])), cts: pairs.flatMap(p => p[1]) };
  }
  function qpcrEfficiency(amounts, cts) {
    const p = amounts.map((a, i) => [Math.log10(num(a)), num(cts[i])]).filter(([a, b]) => Number.isFinite(a) && Number.isFinite(b));
    if (uniq(p.map(x => x[0])).length < 3) throw new Error("Needs at least 3 different amounts");
    const f = C.linearFit(p.map(x => x[0]), p.map(x => x[1])); if (f.slope >= 0) throw new Error("Ct should fall as the amount rises");
    const e = 10 ** (-1 / f.slope); return { slope: f.slope, intercept: f.intercept, r2: f.r2, eff: e, percent: (e - 1) * 100, ok: e >= 1.9 && e <= 2.1 && f.r2 >= 0.98 };
  }

  /* ---------- growth curves ----------
   * mu is read from a straight stretch of ln(OD) against time, at least `win` readings long. The steepest five readings
   * in a row are mostly the luckiest noise (a reader every 5 minutes made cultures look up to 35 % faster than they were),
   * so every stretch of every length is tried and the one whose rate is surely highest wins: slope minus its margin of error. */
  // weighted straight line, with the standard error of its slope
  function lineW(x, y, w) {
    const S = w.reduce((a, b) => a + b, 0), mx = x.reduce((a, v, i) => a + w[i] * v, 0) / S, my = y.reduce((a, v, i) => a + w[i] * v, 0) / S; let xx = 0, xy = 0, yy = 0;
    x.forEach((v, i) => { xx += w[i] * (v - mx) ** 2; xy += w[i] * (v - mx) * (y[i] - my); yy += w[i] * (y[i] - my) ** 2; });
    const slope = xy / xx; return { slope, intercept: my - slope * mx, r2: yy ? xy * xy / (xx * yy) : 0, se: x.length > 2 ? Math.sqrt(Math.max(0, yy - slope * xy) / (x.length - 2) / xx) : NaN };
  }
  const TC = []; const tc = df => (df > 60 ? 1.96 + 2.4 / df : (TC[df] = TC[df] || C.tCritical(df)));
  function growth(times, ods, { blank = 0, win = 5, min = 0.01, max = Infinity } = {}) {
    const p = times.map((t, i) => [num(t), num(ods[i]) - blank]).filter(([t, y]) => Number.isFinite(t) && Number.isFinite(y)).sort((a, b) => a[0] - b[0]);
    const use = p.filter(([, y]) => y >= min && y <= max), warn = [], n = use.length;
    if (p.length - n) warn.push(`${p.length - n} point${p.length - n === 1 ? " is" : "s are"} outside the range used for the fit.`);
    if (n < 3) throw new Error("Needs at least 3 readings above the blank");
    win = Math.max(3, Math.min(win, n));
    // How noisy each reading is, from how far it lies off the line between its two neighbours, pooled over the readings of about the same OD.
    // Near the blank a small wobble is a big step in ln(OD), so those readings weigh less.
    const L = use.map(q => Math.log(q[1])), rough = use.map((q, i) => { if (!i || i === n - 1) return null; const a = use[i - 1], b = use[i + 1], u = (q[0] - a[0]) / (b[0] - a[0]); return b[0] > a[0] ? (L[i] - L[i - 1] * (1 - u) - L[i + 1] * u) ** 2 / (1 + u * u + (1 - u) ** 2) : null; });
    const wide = n >= 12 ? 4 : 0, vars = use.map((q, i) => { const v = []; for (let d = 0; v.length < 2 * wide + 1 && d < n; d++) for (const k of d ? [i - d, i + d] : [i]) if (k > 0 && k < n - 1 && rough[k] != null) v.push(rough[k]); v.sort((a, b) => a - b); return v.length ? v[v.length >> 1] / 0.455 : 0; }), floor = 1e-8, W = vars.map(v => (wide ? 1 / (v + floor) : 1));
    // the stretch should cover a fair part of the whole rise: 2.5 doublings, or a third of a short one
    const third = q => q.sort((a, b) => a - b)[q.length >> 1], rise = third(L.slice(-3)) - third(L.slice(0, 3)), span = Math.min(2.5 * Math.LN2, 0.36 * Math.max(rise, Math.max(...L) - third(L.slice(0, 3))));
    let best = null; const x0 = use[0][0];
    for (let i = 0; i + 3 <= n; i++) { let k = 0, sw = 0, sx = 0, sy = 0, xx = 0, xy = 0, yy = 0;
      for (let j = i; j < n && k < 400; j++) { const x = use[j][0] - x0, y = L[j], w = W[j]; k++; sw += w; sx += w * x; sy += w * y; xx += w * x * x; xy += w * x * y; yy += w * y * y; if (k < win) continue;
        const Sx = xx - sx * sx / sw, Sy = yy - sy * sy / sw, Sxy = xy - sx * sy / sw; if (!(Sx > 0)) continue; const m = Sxy / Sx, own = Math.max(0, Sy - m * Sxy) / (k - 2), low = m - (wide ? 3 * Math.sqrt(Math.max(1, own) / Sx) : tc(k - 2) * Math.sqrt(own / Sx));
        const far = m * (x - (use[i][0] - x0)) >= span;
        if (!best || (far && !best.far) || (far === best.far && low > best.low + 1e-9 * Math.abs(best.low))) best = { low, mu: m, i, j, n: k, far }; } }
    if (best && best.low <= 0) { const f = C.linearFit(use.map(q => q[0]), use.map(q => Math.log(q[1]))); if (f && f.slope > 0 && best.mu > 0) warn.push("The rise is not clear of the noise, so take this rate as a rough guide."); }
    if (!best || best.mu <= 0) throw new Error("These readings do not rise");
    const sx = use.slice(best.i, best.j + 1), f = lineW(sx.map(q => q[0]), L.slice(best.i, best.j + 1), W.slice(best.i, best.j + 1)), from = sx[0][0], to = sx[sx.length - 1][0], top = Math.max(...p.map(q => q[1]));
    const se = f.se, td = Math.LN2 / f.slope;
    // the lag ends where the fitted line meets the starting OD: the mean of the readings that come before it
    let y0 = NaN, lag = 0; for (let k = 0; k < 4 && !Number.isNaN(lag); k++) { y0 = mean(p.filter(q => q[0] <= p[0][0] + Math.max(td / 4, 0.7 * lag)).map(q => q[1])); lag = y0 > 0 ? Math.max(0, (Math.log(y0) - f.intercept) / f.slope - p[0][0]) : NaN; }
    if (!(y0 > 0)) warn.push("The first readings are no higher than the blank, so there is no lag to give.");
    if (f.r2 < 0.98) warn.push(`The straight stretch is not very straight (R² ${f.r2.toFixed(3)}), so the rate is rough. Check the blank and the lowest OD used.`);
    if (top > 0.8 && max === Infinity) warn.push("Readings above an OD of 0.8 are often too low, depending on the reader and the volume. Check yours with a dilution series, and dilute dense samples or leave high readings out of the fit.");
    return { mu: f.slope, se, td, r2: f.r2, from, to, n: best.n, lag, top, start: y0, line: t => Math.exp(f.intercept + f.slope * t), weighted: !!wide, warn };
  }
  /* One time cell: { h } elapsed hours or a time of day, or { h, day: [d1, d2] } with the date read both ways (day first, month first). */
  function timeCell(s) {
    s = String(s ?? "").trim().replace(/[\u00a0\u202f]/g, " "); if (!s) return null;
    const m = /^(?:(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})|(\d{1,2})[-/.](\d{1,2})[-/.](\d{4}|\d{2}))?(?:(?:^|[T ,]+)(\d+):(\d\d)(?::(\d\d(?:[.,]\d+)?))?\s*([ap]\.?m\.?)?)?(?:Z|[+-]\d\d:?\d\d)?$/i.exec(s);
    if (m && (m[7] !== undefined || m[1] || m[4])) {
      let h = +(m[7] || 0); if (m[10]) { if (h < 1 || h > 12) return null; h = h % 12 + (/^p/i.test(m[10]) ? 12 : 0); } if (+(m[8] || 0) > 59 || Number((m[9] || "0").replace(",", ".")) >= 60) return null;
      h += +(m[8] || 0) / 60 + Number((m[9] || "0").replace(",", ".")) / 3600; const day = (y, mo, d) => { const t = Date.UTC(y, mo - 1, d); return mo >= 1 && mo <= 12 && new Date(t).getUTCDate() === d ? t / 864e5 : NaN; };
      if (m[1]) { const d = day(+m[1], +m[2], +m[3]); return Number.isFinite(d) ? { h, day: [d, d] } : null; }
      if (m[4]) { const y = +m[6] < 100 ? 2000 + +m[6] : +m[6], a = day(y, +m[5], +m[4]), b = day(y, +m[4], +m[5]); return Number.isFinite(a) || Number.isFinite(b) ? { h, day: [a, b] } : null; }
      return { h, clock: true };
    }
    const u = /^(?:(\d+)\s*h(?:ours?|rs?)?)?\s*(?:(\d+)\s*m(?:in(?:utes?)?)?)?\s*(?:(\d+)\s*s(?:ec(?:onds?)?)?)?$/i.exec(s); return u ? { h: +(u[1] || 0) + (u[2] || 0) / 60 + (u[3] || 0) / 3600, text: true } : null;
  }
  /** A time column as hours. -> null when it holds plain numbers, else { hours, said, bad } or { ask: { from, to, row } }: the clock went back a
   * little, and only the person knows whether it is the next day or a row in the wrong place. opt.back: "day" or "sort". */
  function readTimes(cells, opt = {}) {
    const t = cells.map(timeCell), some = t.filter(Boolean); if (!some.length || some.length < cells.filter(c => String(c ?? "").trim()).length / 2) return null;
    const said = [], bad = cells.filter((c, i) => String(c ?? "").trim() && !t[i]).length; let h = t.map(x => (x ? x.h : NaN)), dated = some.every(x => x.day);
    if (dated) { // the way of reading the date that gives the shorter run
      const way = [0, 1].map(k => t.map(x => (x ? x.day[k] * 24 + x.h : NaN))), span = way.map(w => { const f = w.filter((v, i) => t[i]); return f.every(Number.isFinite) ? Math.max(...f) - Math.min(...f) : Infinity; });
      if (!Number.isFinite(Math.min(...span))) return { hours: h.map(() => NaN), said, bad: cells.length }; h = way[span[1] < span[0] ? 1 : 0];
      const two = some.some(x => x.day[0] !== x.day[1]); if (two && span[0] !== span[1] && span.every(Number.isFinite)) said.push(`The dates are read as ${span[1] < span[0] ? "month" : "day"} first, because that gives the shorter run.`);
    } else if (some.every(x => x.clock) && !some.some(x => x.h >= 24)) {
      let add = 0, prev = NaN, days = 0, was = 0;
      for (let i = 0; i < h.length; i++) { if (!Number.isFinite(h[i])) continue; const back = prev - h[i];
        if (back > 0) { if (back <= 12 && !opt.back) return { ask: { from: cells[was], to: cells[i], row: i + 1 } }; if (back > 12 || opt.back === "day") { add += 24; days++; } }
        prev = h[i]; was = i; h[i] += add; }
      if (days) { dated = true; said.push(`The clock passes midnight${days > 1 ? ` ${days} times` : ""}, so the readings after it count as the next day.`); }
    }
    if (dated) { const h0 = Math.min(...h.filter(Number.isFinite)); h = h.map(v => v - h0); said.push(`Times are now hours since the first reading.`); }
    if (bad) said.push(`${bad} ${bad === 1 ? "time" : "times"} could not be read, so ${bad === 1 ? "that reading is" : "those readings are"} left out.`);
    return { hours: h.map(v => (Number.isFinite(v) ? +v.toFixed(6) : NaN)), said, bad };
  }
  /** Doubling time from two counts. */
  function doubling(n0, n1, hours) {
    n0 = num(n0); n1 = num(n1); hours = num(hours);
    if (!(n0 > 0 && n1 > 0 && hours > 0)) throw new Error("Enter two counts and the time between them");
    if (n1 <= n0) throw new Error("The second count is not higher, so there is no doubling time");
    const d = Math.log2(n1 / n0); return { doublings: d, td: hours / d, mu: Math.LN2 * d / hours };
  }

  /* ---------- enzyme kinetics: v = Vmax S / (Km + S) ----------
   * Least squares on the curve itself, not on a double-reciprocal line, which gives small rates too much weight.
   * For any Km the best Vmax follows directly, so only Km is searched. */
  function michaelis(S, V, { enzyme } = {}) {
    const p = S.map((s, i) => [num(s), num(V[i])]).filter(([s, v]) => Number.isFinite(s) && Number.isFinite(v) && s >= 0), warn = [];
    const pos = uniq(p.filter(x => x[0] > 0).map(x => x[0])).sort((a, b) => a - b);
    if (pos.length < 3 || p.length < 4) throw new Error("Needs at least 4 readings at 3 different concentrations");
    const at = K => { let a = 0, b = 0; for (const [s, v] of p) { const x = s / (K + s); a += x * v; b += x * x; } const Vm = a / b; let q = 0; for (const [s, v] of p) q += (v - Vm * s / (K + s)) ** 2; return { Vm, q }; };
    const lo = Math.log(pos[0] / 1000), hi = Math.log(pos[pos.length - 1] * 1000), N = 400; let k = 0, bq = Infinity;
    for (let i = 0; i <= N; i++) { const q = at(Math.exp(lo + (hi - lo) * i / N)).q; if (q < bq) { bq = q; k = i; } }
    if (k === 0) { const by = pos.map(s => mean(p.filter(x => x[0] === s).map(x => x[1]))); if (by[by.length - 1] < 0.9 * by[0]) throw new Error("The rates fall as the substrate rises, and this curve cannot describe that. Check the order of the columns, or think of substrate inhibition."); }
    if (k === 0 || k === N) throw new Error(k ? "The rates never level off, so Km and Vmax cannot be told apart. Add higher concentrations." : "The rates are already at their maximum. Add lower concentrations.");
    let a = lo + (hi - lo) * (k - 1) / N, b = lo + (hi - lo) * (k + 1) / N; const g = (Math.sqrt(5) - 1) / 2;
    for (let i = 0; i < 90; i++) { const c = b - g * (b - a), d = a + g * (b - a); if (at(Math.exp(c)).q < at(Math.exp(d)).q) b = d; else a = c; }
    const Km = Math.exp((a + b) / 2), { Vm, q } = at(Km); if (!(Vm > 0)) throw new Error("The rates do not rise with the substrate");
    const df = p.length - 2, s2 = q / df; let A = 0, B = 0, D = 0; // J'J for (Vmax, Km)
    for (const [s] of p) { const j = s / (Km + s), h = -Vm * s / (Km + s) ** 2; A += j * j; B += j * h; D += h * h; }
    const det = A * D - B * B, seV = Math.sqrt(s2 * D / det), seK = Math.sqrt(s2 * A / det), t = C.tCritical(df), m = mean(p.map(x => x[1])), tot = p.reduce((z, x) => z + (x[1] - m) ** 2, 0);
    if (pos[pos.length - 1] < 2 * Km) warn.push("The highest concentration is under 2 × Km, so Vmax is a guess beyond your data. Try to reach 5 × Km.");
    if (pos[0] > Km) warn.push("Every concentration is above Km, so Km is poorly pinned down. Add some below it.");
    const hiV = p.filter(x => x[0] === pos[pos.length - 1]).map(x => x[1]), peak = Math.max(...pos.map(s => mean(p.filter(x => x[0] === s).map(x => x[1]))));
    if (mean(hiV) < 0.85 * peak) warn.push("The rate falls at the highest concentration. That can be substrate inhibition, which this curve does not describe.");
    if (seK / Km > 0.3) warn.push("Km is uncertain by more than 30%. More concentrations around it would help.");
    const z = p.filter(x => x[0] === 0).map(x => x[1]); if (z.length && Math.abs(mean(z)) > 0.03 * Vm) warn.push(`Without substrate the rate is ${+mean(z).toPrecision(3)}, ${Math.round(Math.abs(mean(z)) / Vm * 100)}% of Vmax. Take that blank off every rate first, because the curve starts at 0. Left in, it gives a wrong Km.`);
    // Km ± t·SE can reach below 0, which no Km can. Then the limits are where the fit gets worse by as much (the profile of the curve).
    let ciKm = [Km - t * seK, Km + t * seK], profile = false;
    if (ciKm[0] <= 0) { profile = true; const lim = q + s2 * t * t, edge = up => { let a = Math.log(Km), b = a + (up ? 1 : -1) * Math.log(1e6); if (at(Math.exp(b)).q <= lim) return up ? Infinity : 0; for (let i = 0; i < 80; i++) { const m = (a + b) / 2; if (at(Math.exp(m)).q <= lim) a = m; else b = m; } return Math.exp(a); }; ciKm = [edge(false), edge(true)]; }
    const E = num(enzyme), kcat = E > 0 ? Vm / E : NaN;
    return { Km, Vmax: Vm, seKm: seK, seVmax: seV, ciKm, profile, ciVmax: [Vm - t * seV, Vm + t * seV], r2: tot ? 1 - q / tot : NaN, sy: Math.sqrt(s2), df, kcat, kcatKm: kcat / Km, curve: s => Vm * s / (Km + s), warn };
  }

  /* ---------- restriction digests ----------
   * name, site, where the top strand is cut and where the bottom strand is cut, counted from the start of the site (REBASE). */
  const ENZYMES = [
    ["AatII","GACGTC",5,1], ["AccI","GTMKAC",2,4], ["AflII","CTTAAG",1,5], ["AgeI","ACCGGT",1,5], ["AluI","AGCT",2,2], ["ApaI","GGGCCC",5,1],
    ["ApaLI","GTGCAC",1,5], ["AscI","GGCGCGCC",2,6], ["AvaI","CYCGRG",1,5], ["AvrII","CCTAGG",1,5], ["BamHI","GGATCC",1,5], ["BbsI","GAAGAC",8,12],
    ["BbvCI","CCTCAGC",2,5], ["BclI","TGATCA",1,5], ["BglI","GCCNNNNNGGC",7,4], ["BglII","AGATCT",1,5], ["BsaI","GGTCTC",7,11],
    ["BseYI","CCCAGC",1,5], ["BsgI","GTGCAG",22,20], ["BsiWI","CGTACG",1,5], ["BsmBI","CGTCTC",7,11], ["BspEI","TCCGGA",1,5], ["BspHI","TCATGA",1,5],
    ["BspQI","GCTCTTC",8,11], ["BsrGI","TGTACA",1,5], ["BssHII","GCGCGC",1,5], ["BstBI","TTCGAA",2,4], ["BstEII","GGTNACC",1,6],
    ["BstXI","CCANNNNNNTGG",8,4], ["ClaI","ATCGAT",2,4], ["DpnI","GATC",2,2], ["DpnII","GATC",0,4], ["DraI","TTTAAA",3,3], ["DraIII","CACNNNGTG",6,3],
    ["EagI","CGGCCG",1,5], ["Ecl136II","GAGCTC",3,3], ["Eco53kI","GAGCTC",3,3], ["EcoO109I","RGGNCCY",2,5], ["EcoRI","GAATTC",1,5],
    ["EcoRV","GATATC",3,3], ["FseI","GGCCGGCC",6,2], ["FspI","TGCGCA",3,3], ["HaeII","RGCGCY",5,1], ["HaeIII","GGCC",2,2], ["HhaI","GCGC",3,1],
    ["HincII","GTYRAC",3,3], ["HindIII","AAGCTT",1,5], ["HinfI","GANTC",1,4], ["HpaI","GTTAAC",3,3], ["HpaII","CCGG",1,3], ["KpnI","GGTACC",5,1],
    ["MboI","GATC",0,4], ["MfeI","CAATTG",1,5], ["MluI","ACGCGT",1,5], ["MscI","TGGCCA",3,3], ["MseI","TTAA",1,3], ["MspI","CCGG",1,3],
    ["NaeI","GCCGGC",3,3], ["NarI","GGCGCC",2,4], ["NcoI","CCATGG",1,5], ["NdeI","CATATG",2,4], ["NheI","GCTAGC",1,5], ["NotI","GCGGCCGC",2,6],
    ["NruI","TCGCGA",3,3], ["NsiI","ATGCAT",5,1], ["PacI","TTAATTAA",5,3], ["PciI","ACATGT",1,5], ["PmeI","GTTTAAAC",4,4], ["PmlI","CACGTG",3,3],
    ["PsiI","TTATAA",3,3], ["PstI","CTGCAG",5,1], ["PvuI","CGATCG",4,2], ["PvuII","CAGCTG",3,3], ["RsaI","GTAC",2,2], ["SacI","GAGCTC",5,1],
    ["SacII","CCGCGG",4,2], ["SalI","GTCGAC",1,5], ["SapI","GCTCTTC",8,11], ["SbfI","CCTGCAGG",6,2], ["ScaI","AGTACT",3,3],
    ["SfiI","GGCCNNNNNGGCC",8,5], ["SmaI","CCCGGG",3,3], ["SnaBI","TACGTA",3,3], ["SpeI","ACTAGT",1,5], ["SphI","GCATGC",5,1], ["SspI","AATATT",3,3],
    ["StuI","AGGCCT",3,3], ["StyI","CCWWGG",1,5], ["SwaI","ATTTAAAT",4,4], ["TaqI","TCGA",1,3], ["XbaI","TCTAGA",1,5], ["XcmI","CCANNNNNNNNNTGG",8,7],
    ["XhoI","CTCGAG",1,5], ["XmaI","CCCGGG",1,5], ["XmnI","GAANNNNTTC",5,5], ["ZraI","GACGTC",3,3]
  ].map(([name, site, top, bottom]) => ({ name, site, top, bottom, end: top === bottom ? "blunt" : top < bottom ? "5′" : "3′", over: Math.abs(top - bottom) }));
  const IU = { A: "A", C: "C", G: "G", T: "T", U: "T", R: "AG", Y: "CT", S: "CG", W: "AT", K: "GT", M: "AC", B: "CGT", D: "AGT", H: "ACT", V: "ACG", N: "ACGT" };
  const COMP = { A: "T", C: "G", G: "C", T: "A", R: "Y", Y: "R", S: "S", W: "W", K: "M", M: "K", B: "V", V: "B", D: "H", H: "D", N: "N" };
  const rc = s => [...s].reverse().map(c => COMP[c] || "N").join("");
  // A letter in the sequence may itself stand for several bases (N, R, Y). sure: every base it may be fits the site, so the free part of BglI takes an N.
  // may: one of them fits, so the enzyme may cut there.
  const CODE = Object.keys(IU).filter(c => c !== "U"), sure = (x, y) => [...IU[x]].every(c => IU[y].includes(c)), may = (x, y) => [...IU[x]].some(c => IU[y].includes(c));
  const siteRe = (s, fits = sure) => new RegExp("(?=" + [...s].map(c => "[" + CODE.filter(k => fits(k, c)).join("") + "]").join("") + ")", "g");
  /** Where one enzyme cuts: 0-based index of the base after the cut on the top strand, with the site and the overhang. */
  function cuts(seq, enz, circular = false) {
    const e = typeof enz === "string" ? ENZYMES.find(x => x.name === enz) : enz; if (!e) throw new Error(`${enz} is not in the list`);
    seq = String(seq).toUpperCase().replace(/U/g, "T"); const n = seq.length, L = e.site.length, out = [], r = rc(e.site); if (n < L) return out;
    const text = circular ? seq + seq.slice(0, L - 1) : seq;
    const add = (i, strand) => {
      let t = strand > 0 ? i + e.top : i + L - e.bottom, b = strand > 0 ? i + e.bottom : i + L - e.top;
      if (!circular && (t <= 0 || b <= 0 || t >= n || b >= n)) return; // too close to the end to cut
      const lo = Math.min(t, b), at = k => seq[((k % n) + n) % n]; let over = ""; for (let k = lo; k < Math.max(t, b); k++) over += at(k);
      out.push({ at: ((t % n) + n) % n, bottom: ((b % n) + n) % n, site: i, strand, over, end: e.end });
    };
    const scan = (site, strand) => { for (const m of text.matchAll(siteRe(site))) if (m.index < n) add(m.index, strand); };
    scan(e.site, 1); if (r !== e.site) scan(r, -1);
    return out.sort((a, b) => a.at - b.at || a.strand - b.strand);
  }
  /** Places where an enzyme may cut, because a letter there is not certain: 0-based starts of the site. A site that is mostly N is no information and is left out. */
  function maybe(seq, enz, circular = false) {
    const e = typeof enz === "string" ? ENZYMES.find(x => x.name === enz) : enz; seq = String(seq).toUpperCase().replace(/U/g, "T"); const n = seq.length, L = e.site.length, out = new Set(); if (n < L || !/[^ACGT]/.test(seq)) return [];
    const text = circular ? seq + seq.slice(0, L - 1) : seq, r = rc(e.site);
    (r === e.site ? [[r, 1]] : [[e.site, 1], [r, -1]]).forEach(([s, strand]) => { const fixed = [...s].map((c, i) => (c === "N" ? -1 : i)).filter(i => i >= 0);
      for (const m of text.matchAll(siteRe(s, may))) { const i = m.index; if (i >= n || fixed.every(k => sure(text[i + k], s[k])) || fixed.filter(k => text[i + k] === "N").length * 2 > fixed.length) continue;
        const t = strand > 0 ? [i + e.top, i + e.bottom] : [i + L - e.bottom, i + L - e.top]; if (!circular && t.some(v => v <= 0 || v >= n)) continue; out.add(i); } });
    return [...out].sort((a, b) => a - b);
  }
  /** One digest with one or more enzymes: fragment lengths on the top strand, longest first. */
  function digest(seq, names, circular = false) {
    seq = String(seq).toUpperCase(); const n = seq.length, at = {};
    for (const k of names) for (const c of cuts(seq, k, circular)) (at[c.at] = at[c.at] || []).push(k);
    const pos = Object.keys(at).map(Number).sort((a, b) => a - b), frag = [], piece = (from, to, len, l, r) => frag.push({ from, to, len, left: l, right: r });
    if (!pos.length) return { cuts: [], fragments: [{ from: 0, to: n, len: n, left: null, right: null }], circular, uncut: true };
    if (circular) pos.forEach((p, i) => { const q = pos[(i + 1) % pos.length], len = i + 1 < pos.length ? q - p : n - p + q; piece(p, q, len, at[p], at[q]); });
    else [0, ...pos].forEach((p, i, all) => { const q = i + 1 < all.length ? all[i + 1] : n; piece(p, q, q - p, i ? at[p] : null, i + 1 < all.length ? at[q] : null); });
    return { cuts: pos.map(p => ({ at: p, by: at[p] })), fragments: frag.sort((a, b) => b.len - a.len), circular, uncut: false };
  }
  /** Every enzyme in the list against a sequence: {name, n, at[]}. */
  const survey = (seq, circular = false) => ENZYMES.map(e => { const c = cuts(seq, e, circular); return { name: e.name, site: e.site, end: e.end, n: uniq(c.map(x => x.at)).length, at: uniq(c.map(x => x.at)), may: maybe(seq, e, circular).length }; });
  /** Can two cut ends be joined? Same kind of end and the same overhang. */
  function compatible(a, b) {
    const A = ENZYMES.find(x => x.name === a), B = ENZYMES.find(x => x.name === b); if (!A || !B) return null;
    if (A.end === "blunt" && B.end === "blunt") return true; if (A.end !== B.end || A.over !== B.over) return false;
    const o = e => { const lo = Math.min(e.top, e.bottom), hi = Math.max(e.top, e.bottom); return Array.from({ length: hi - lo }, (_, i) => (lo + i < e.site.length ? e.site[lo + i] : "N")).join(""); };
    const x = o(A), y = o(B); if (!/[^ACGT]/.test(x + y)) return x === y;
    const fits = (p, q) => [...p].every((c, i) => may(c, q[i])); return fits(x, y) || fits(x, rc(y)) ? null : false; // null: depends on the sequence; false: no base makes them fit
  }

  /* ---------- plate-reader files ----------
   * Finds every plate in pasted text or a CSV: a block of rows A, B, C... with one value per column (BioTek, Tecan, CLARIOstar),
   * a bare block under a row of column numbers (SpectraMax), or a list of wells with values. */
  const SIZES = { 6: [2, 3], 12: [3, 4], 24: [4, 6], 48: [6, 8], 96: [8, 12], 384: [16, 24] };
  const READ = /^[-+]?(\d+\.?\d*|\.\d+)(e[-+]?\d+)?$/i, UNSURE = /^-?[1-9]\d{0,2},\d{3}$/;
  /* One line, cut at the separator; a separator inside quotes belongs to the cell. */
  function cutLine(l, d) {
    if (!l.includes('"')) return l.split(d).map(c => c.trim());
    const out = []; let cell = "", q = false;
    for (let i = 0; i < l.length; i++) { const ch = l[i]; if (q) { if (ch !== '"') cell += ch; else if (l[i + 1] === '"') { cell += '"'; i++; } else q = false; } else if (ch === '"' && !cell.trim()) { q = true; cell = ""; } else if (ch === d) { out.push(cell.trim()); cell = ""; } else cell += ch; }
    out.push(cell.trim()); return out;
  }
  /* A cell as a number, null (empty), or a word: over, under (outside the reader's range), none (the reader's own "no value"), bad (unknown).
   * how: "dec" when a comma is a decimal one, "th" when it groups thousands; seen notes what the file itself says about that. */
  function readCell(s, how, seen) {
    s = String(s === undefined ? "" : s).trim().replace(/\u2212/g, "-").replace(/[\u00a0\u202f\u2009]/g, ""); if (!s) return null;
    if (/^(o\.?vr?r?flw|overflow|over|high|\*+|#+|#*sat\.?|saturated|[>≥]+\s*[\d.,]*)$/i.test(s)) return "over";
    if (/^(u\.?n?drflw|underflow|under|low|[<≤]+\s*[\d.,]*)$/i.test(s)) return "under";
    if (/^([-–—.?]+|nan|n\/?a|#n\/a|none|null|empty|masked|error|err)$/i.test(s)) return "none";
    if (READ.test(s)) { if (/\.\d/.test(s)) seen.point = true; return Number(s); }
    if (/^-?\d{1,3}(,\d{3})+\.\d+$/.test(s) || /^-?\d{1,3}(,\d{3}){2,}$/.test(s)) { seen.point = true; return Number(s.replace(/,/g, "")); }
    if (UNSURE.test(s)) { seen.unsure = seen.unsure || s; return Number(s.replace(",", how === "th" ? "" : ".")); }
    if (/^-?\d*,\d+(e[-+]?\d+)?$/i.test(s)) { seen.comma = true; return Number(s.replace(",", ".")); }
    return "bad";
  }
  /** opt.comma: the answer to "12,345: is it 12.345 or 12345?" ("dec" or "th"). Without it the result is { ask } when the file does not say. */
  function plateReader(text, opt = {}) {
    if (opt.comma) return readPlates(text, opt.comma, {});
    const seen = {}, r = readPlates(text, "dec", seen); if (!seen.unsure || (seen.comma && !seen.point)) return r;
    if (seen.point && !seen.comma) return readPlates(text, "th", {});
    return { ask: seen.unsure };
  }
  function readPlates(text, how, seen) {
    const raw = String(text || "").replace(/^\uFEFF/, "").replace(/\r\n?/g, "\n").split("\n"), letter = s => (/^[A-P]$/i.test(s || "") ? s.toUpperCase().charCodeAt(0) - 65 : -1);
    const WELL = /^([A-P])0?(\d{1,2})$/i, cell = v => readCell(v, how, seen), said = v => v !== null && v !== "bad", isNum = v => typeof v === "number";
    // every run of column numbers 1, 2, 3... in a line: two of them are two readings side by side
    const heads = (rows, i) => { const c = rows[i], out = []; for (let k = 0; k < c.length; k++) { if (c[k] !== "1") continue; let n = 1; while (c[k + n] === String(n + 1)) n++; const under = rows.slice(i + 1).find(r => r.some(Boolean)); if (n <= 24 && (n > 2 || (k && under && letter(under[k - 1]) === 0))) out.push({ col: k, n }); k += n - 1; } return out; };
    // the separator is the one that shows a plate; a stray ; or tab in a title says nothing
    const cut = ["\t", ";", ","].filter(d => raw.some(l => l.includes(d))).map(d => ({ d, rows: raw.map(l => cutLine(l, d)) }));
    const best = cut.find(x => x.rows.some((r, i) => heads(x.rows, i).length)) || cut.find(x => x.rows.filter(r => r.some(c => WELL.test(c))).length > 2) || cut[0] || { d: ",", rows: raw.map(l => [l.trim()]) }, rows = best.rows;
    const twoWays = () => new Error("This file has commas between the wells and also inside the numbers, so the wells cannot be told apart. Save it with tabs or as an Excel file and open that.");
    const plates = [], lost = { over: [], under: [], none: [] }; let last = "", cutOff = 0;
    const name = (r, c) => String.fromCharCode(65 + r) + (c + 1);
    const make = ([nr, nc], label, get) => {
      const v = [], out = { over: [], under: [], none: [] }; let got = 0, bad = 0, any = 0;
      for (let r = 0; r < nr; r++) for (let c = 0; c < nc; c++) { let x = get(r, c); if (x === undefined) x = null; if (x !== null) any++; if (x === "bad") bad++; if (typeof x === "string") { out[x === "bad" ? "none" : x].push(name(r, c)); x = null; } if (x !== null) got++; v.push(x); }
      if (!any || any - bad <= bad || (!got && !out.over.length && !out.under.length)) return; // the names of the samples, or nothing at all
      Object.keys(out).forEach(k => lost[k].push(...out[k])); plates.push({ rows: nr, cols: nc, wells: nr * nc, label, values: v, over: out.over.length, overAt: out.over, underAt: out.under, got });
    };
    const fit = (nr, nc) => { const all = Object.values(SIZES), s = all.find(([r, c]) => c === nc && r >= nr) || all.find(([r, c]) => c >= nc && r >= nr); if (!s) throw new Error(`${nr} rows and ${nc} columns do not fit a plate of 6 to 384 wells.`); return s; };
    const block = (i, h, L0, tails) => {
      const body = [], nc = h.n; let j = i + 1, lettered = false, top = -1;
      while (j < rows.length && body.length < 16 * 24) {
        const c = rows[j], k = L0 >= 0 ? letter(c[L0]) : -1, vals = c.slice(h.col, h.col + nc).map(cell); while (vals.length < nc) vals.push(null);
        if (heads(rows, j).length) break;
        const ok = vals.filter(said).length, bad = vals.filter(v => v === "bad").length;
        if (k >= 0) { if (k < top || (k === top && ok <= bad) || (!ok && bad === 1)) break; lettered = true; top = k; } // a letter that was already read, or one remark: a note under the plate
        else if (!ok || ok <= bad) break;
        if (tails && best.d === "," && c.slice(h.col + nc).filter(x => isNum(cell(x))).length > 1) throw twoWays();
        body.push({ k, vals, tail: tails ? (c[h.col + nc] || "").trim() : "" }); j++;
      }
      if (body.length && lettered) {
        const layers = []; let row = -1, layer = 0;
        for (const b of body) { if (b.k >= 0 && b.k !== row) { row = b.k; layer = 0; } else layer++; (layers[layer] = layers[layer] || { tail: "", at: {} }).at[row] = b.vals; if (b.tail) layers[layer].tail = b.tail; }
        const size = fit(top + 1, nc); layers.forEach(l => make(size, l.tail || last, (r, c) => (l.at[r] ? l.at[r][c] : null)));
      } else if (body.length) { // no letters: whole plates under each other, or one plate that is not full
        const s = Object.values(SIZES).find(([, c]) => c === nc), many = s && body.length % s[0] === 0 && !(body.length === 8 && s[0] < 8), size = many ? s : fit(body.length, nc);
        for (let q = 0; q < (many ? body.length : 1); q += size[0]) make(size, last, (r, c) => (body[q + r] ? body[q + r].vals[c] : null));
      }
      return body.length ? j : 0;
    };
    for (let i = 0; i < rows.length; i++) {
      const H = heads(rows, i), text1 = rows[i].filter(Boolean);
      if (!H.length) { const t = text1.join(" "); if (text1.length && text1.length <= 3 && letter(rows[i][0]) < 0 && (!/^[\d.,\s:-]+$/.test(t) || /^([2-9]\d\d|1[01]\d\d)$/.test(t))) last = t; continue; }
      let end = 0; const L1 = H[0].col - 1, keep = last;
      H.forEach((h, q) => { const own = q && rows.slice(i + 1, i + 3).some(r => letter(r[h.col - 1]) >= 0); if (H.length > 1) { const above = i ? rows[i - 1] : []; last = above[h.col] || above[h.col - 1] || (q ? "" : keep); } end = Math.max(end, block(i, h, q && !own ? L1 : h.col - 1, H.length === 1)); });
      if (end) { last = ""; i = end - 1; } else last = keep;
    }
    if (!plates.length) { // a list: some column holds well names, the columns after it hold readings
      for (let c = 0; c < 8 && !plates.length; c++) {
        const W = rows.map(r => WELL.exec(r[c] || "")), idx = W.map((m, i) => (m ? i : -1)).filter(i => i >= 0); if (idx.length < 3) continue;
        const wn = i => letter(W[i][1]) + "," + (+W[i][2] - 1), mr = Math.max(...idx.map(i => letter(W[i][1]))) + 1, mc = Math.max(...idx.map(i => +W[i][2])), size = Object.values(SIZES).find(([r, k]) => mr <= r && mc <= k); if (!size) continue;
        const first = idx[0], head = first ? rows[first - 1] : [], width = Math.max(...idx.map(i => rows[i].length)), filled = r => { let n = r.length; while (n && !r[n - 1]) n--; return n; };
        if (best.d === "," && filled(head) > 1 && idx.every(i => filled(rows[i]) > filled(head))) throw twoWays();
        // a well that comes more than once: another plate, time or wavelength, named by one of the columns
        const count = {}; idx.forEach(i => { count[wn(i)] = (count[wn(i)] || 0) + 1; }); const most = Math.max(...Object.values(count)); let key = -1, groups = [["", idx]];
        if (most > 1) {
          const part = q => { const g = new Map(); idx.forEach(i => { const v = rows[i][q] || ""; if (!g.has(v)) g.set(v, []); g.get(v).push(i); }); return g; };
          for (let pass = 0; pass < 2 && key < 0; pass++) for (let q = 0; q < width && key < 0; q++) { if (q === c || (pass === 0) !== /plate|time|cycle|read|scan|filter|wave|kinetic/i.test(head[q] || "")) continue; const g = part(q); if ((pass ? g.size === most : g.size >= most) && [...g.values()].every(l => new Set(l.map(wn)).size === l.length)) key = q; }
          if (key >= 0) groups = [...part(key)].map(([v, l]) => [`${/^[\d.,:]+$/.test(v) ? (head[key] || "Reading") + " " : ""}${v}`.trim(), l]);
          else if (Object.values(count).every(n => n === most)) { const at = {}; const g = Array.from({ length: most }, () => []); idx.forEach(i => { const k = wn(i); at[k] = at[k] || 0; g[at[k]++].push(i); }); groups = g.map((l, q) => [`Reading ${q + 1}`, l]); }
          else { const k = Object.keys(count).find(x => count[x] > 1).split(","); throw new Error(`${name(+k[0], +k[1])} is in this list more than once, and no column says which plate or time each line belongs to. Open one plate at a time.`); }
        }
        for (let v = c + 1; v < width; v++) {
          if (v === key) continue; const all = idx.map(i => cell(rows[i][v])), good = all.filter(x => isNum(x) || x === "over" || x === "under").length, bad = all.filter(x => x === "bad").length;
          if (!good || (good < 3 && bad) || (bad && (bad * 10 > good || /sample|name|group|content|\bid\b|type|label/i.test(head[v] || "")))) continue;
          groups.forEach(([label, l]) => { const at = {}; l.forEach(i => { at[wn(i)] = cell(rows[i][v]); }); make(size, [head[v], label].filter(Boolean).join(", "), (r, k) => at[r + "," + k]); });
        }
      }
    }
    if (!plates.length) throw new Error("No plate found. Paste the block with column numbers across the top and rows A, B, C, or a list with a well column.");
    if (plates.length > 200) { cutOff = plates.length - 200; plates.length = 200; }
    const warn = [], what = plates.length > 1 ? ["reading", "readings"] : ["well", "wells"], tell = (l, t) => { if (l.length) warn.push(`${l.length} ${what[l.length === 1 ? 0 : 1]} ${l.length === 1 ? t[0] + (t[0].startsWith("is") ? " and" : " and is") : t[1] + (t[1].startsWith("are") ? " and" : " and are")} left empty: ${[...new Set(l)].slice(0, 6).join(", ")}${new Set(l).size > 6 ? " and more" : ""}.`); };
    tell(lost.none, ["could not be read", "could not be read"]); tell(lost.over, ["is above the reader's range", "are above the reader's range"]); tell(lost.under, ["is below the reader's range", "are below the reader's range"]);
    if (cutOff) warn.push(`Only the first 200 readings are kept; ${cutOff} more are in the file.`);
    return { plates, warn };
  }

  root.BenchAssays = { dec, readEff, qpcr, qpcrEfficiency, readSeries, readTimes, timeCell, growth, doubling, michaelis, ENZYMES, cuts, maybe, digest, survey, compatible, plateReader };
})(typeof window !== "undefined" ? window : globalThis);
