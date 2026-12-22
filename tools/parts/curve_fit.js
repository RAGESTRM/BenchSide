// ---------- calibration curve: fitting engine (pure functions, no page access; tested in tests/js) ----------
const CF_FUNCS = { sin: Math.sin, cos: Math.cos, tan: Math.tan, ln: Math.log, log: x => Math.log10(x), sqrt: Math.sqrt, exp: Math.exp, abs: Math.abs };
const CF_CONSTS = { pi: Math.PI, e: Math.E };
// Names are case-sensitive: only lower-case pi, e and x are special, so E, Pi and X are ordinary parameters.
function cfCompile(raw) {
  const s = String(raw || '').replace(/×/g, '*').replace(/÷/g, '/').replace(/−/g, '-').replace(/π/g, 'pi').replace(/√/g, 'sqrt').trim();
  if (!s) return { error: 'Enter a formula in x.' };
  const toks = []; let i = 0;
  while (i < s.length) {
    const c = s[i];
    if (/\s/.test(c)) { i++; continue; }
    if (/[0-9.]/.test(c)) {
      let n = ''; while (i < s.length && /[0-9.]/.test(s[i])) n += s[i++];
      if (i < s.length && (s[i] === 'e' || s[i] === 'E') && /[0-9]|[+-][0-9]/.test(s.slice(i + 1, i + 3))) { n += s[i++]; if (s[i] === '+' || s[i] === '-') n += s[i++]; while (i < s.length && /[0-9]/.test(s[i])) n += s[i++]; }
      const v = Number(n); if (!isFinite(v)) return { error: 'Check the number ' + n + '.' };
      toks.push({ t: 'num', v }); continue;
    }
    if (/[A-Za-z_]/.test(c)) { let id = ''; while (i < s.length && /[A-Za-z0-9_]/.test(s[i])) id += s[i++]; toks.push({ t: 'id', v: id }); continue; }
    if ('+-*/^()'.includes(c)) { toks.push({ t: c }); i++; continue; }
    return { error: 'Unexpected “' + c + '”.' };
  }
  // implicit multiplication: 2x, 2(x+1), (x+1)(x-1), x(2) when x is not a function
  const out = [];
  for (let k = 0; k < toks.length; k++) {
    const a = toks[k], b = toks[k + 1]; out.push(a); if (!b) break;
    const aVal = a.t === 'num' || a.t === ')' || (a.t === 'id' && !(b.t === '(' && CF_FUNCS[a.v]));
    const bVal = b.t === 'num' || b.t === 'id' || b.t === '(';
    if (aVal && bVal && !(a.t === 'id' && b.t === '(' && CF_FUNCS[a.v])) out.push({ t: '*' });
  }
  const params = [];
  out.forEach((t, k) => { if (t.t !== 'id') return; const nx = out[k + 1]; if (nx && nx.t === '(' && CF_FUNCS[t.v]) return; if (t.v === 'x' || CF_CONSTS[t.v] !== undefined) return; if (!params.includes(t.v)) params.push(t.v); });
  let p = 0; const pk = () => out[p], eat = () => out[p++];
  const err = m => { throw new Error(m); };
  const add = () => { let v = mul(); while (pk() && (pk().t === '+' || pk().t === '-')) { const op = eat().t, r = mul(); v = (e => op === '+' ? v(e) + r(e) : v(e) - r(e)); const l = v; } return v; };
  // build closures so the same tree is evaluated many times
  const A = () => { let l = M(); while (pk() && (pk().t === '+' || pk().t === '-')) { const op = eat().t, r = M(), a = l; l = op === '+' ? e => a(e) + r(e) : e => a(e) - r(e); } return l; };
  const M = () => { let l = U(); while (pk() && (pk().t === '*' || pk().t === '/')) { const op = eat().t, r = U(), a = l; l = op === '*' ? e => a(e) * r(e) : e => a(e) / r(e); } return l; };
  const U = () => { if (pk() && pk().t === '+') { eat(); return U(); } if (pk() && pk().t === '-') { eat(); const u = U(); return e => -u(e); } return W(); };
  const W = () => { const b = Q(); if (pk() && pk().t === '^') { eat(); const x = U(); return e => Math.pow(b(e), x(e)); } return b; };
  const Q = () => {
    const t = pk(); if (!t) err('The formula ends too soon.');
    if (t.t === 'num') { eat(); const v = t.v; return () => v; }
    if (t.t === '(') { eat(); const v = A(); if (!pk() || pk().t !== ')') err('A bracket is not closed.'); eat(); return v; }
    if (t.t === 'id') {
      eat();
      if (pk() && pk().t === '(' && CF_FUNCS[t.v]) { eat(); const a = A(); if (!pk() || pk().t !== ')') err('A bracket is not closed.'); eat(); const f = CF_FUNCS[t.v]; return e => f(a(e)); }
      if (t.v === 'x') return e => e.x;
      if (CF_CONSTS[t.v] !== undefined) { const v = CF_CONSTS[t.v]; return () => v; }
      const nm = t.v; return e => e[nm];
    }
    err('Unexpected “' + (t.t === 'id' ? t.v : t.t) + '”.');
  };
  let fn;
  try { fn = A(); if (p < out.length) err('Something is out of place near “' + (out[p].v != null ? out[p].v : out[p].t) + '”.'); } catch (e) { return { error: e.message }; }
  return { params, evalFn: fn };
}

// Gauss-Jordan solve of A·x = b with partial pivoting (the pivot row is divided by the pivot as it was, not as it changes).
function cfSolve(A, b) {
  const n = A.length, M = A.map((r, i) => r.slice().concat([b[i]]));
  for (let i = 0; i < n; i++) {
    let piv = i; for (let k = i + 1; k < n; k++) if (Math.abs(M[k][i]) > Math.abs(M[piv][i])) piv = k;
    [M[i], M[piv]] = [M[piv], M[i]];
    const d = M[i][i]; if (Math.abs(d) < 1e-300) return null;
    for (let j = i; j <= n; j++) M[i][j] /= d;
    for (let k = 0; k < n; k++) if (k !== i) { const f = M[k][i]; if (f !== 0) for (let j = i; j <= n; j++) M[k][j] -= f * M[i][j]; }
  }
  return M.map(r => r[n]);
}
function cfInvert(A) {
  const n = A.length, M = A.map((r, i) => r.slice().concat(Array.from({ length: n }, (_, j) => i === j ? 1 : 0)));
  for (let i = 0; i < n; i++) {
    let piv = i; for (let k = i + 1; k < n; k++) if (Math.abs(M[k][i]) > Math.abs(M[piv][i])) piv = k;
    [M[i], M[piv]] = [M[piv], M[i]];
    const d = M[i][i]; if (Math.abs(d) < 1e-300) return null;
    for (let j = 0; j < 2 * n; j++) M[i][j] /= d;
    for (let k = 0; k < n; k++) if (k !== i) { const f = M[k][i]; if (f !== 0) for (let j = 0; j < 2 * n; j++) M[k][j] -= f * M[i][j]; }
  }
  return M.map(r => r.slice(n));
}
// two-sided 95% Student t: exact table to 30 degrees of freedom, then 40, 60, 120 and the normal value
function cfT95(df) {
  const tbl = [0, 12.706, 4.303, 3.182, 2.776, 2.571, 2.447, 2.365, 2.306, 2.262, 2.228, 2.201, 2.179, 2.160, 2.145, 2.131, 2.120, 2.110, 2.101, 2.093, 2.086, 2.080, 2.074, 2.069, 2.064, 2.060, 2.056, 2.052, 2.048, 2.045, 2.042];
  if (!(df >= 1)) return NaN; df = Math.floor(df);
  if (df <= 30) return tbl[df];
  if (df <= 40) return 2.042 + (2.021 - 2.042) * (df - 30) / 10;
  if (df <= 60) return 2.021 + (2.000 - 2.021) * (df - 40) / 20;
  if (df <= 120) return 2.000 + (1.980 - 2.000) * (df - 60) / 60;
  return 1.96;
}
// Levenberg-Marquardt least squares with a numeric Jacobian. Returns {p, sse, cov (parameter covariance or null), conv}.
function cfLM(xs, ys, f, p0, bounds, w) {
  const n = xs.length, m = p0.length; w = w || xs.map(() => 1);
  const clamp = a => bounds ? a.map((v, i) => bounds[i] ? Math.max(bounds[i][0], Math.min(bounds[i][1], v)) : v) : a;
  const sseOf = pp => { let s = 0; for (let i = 0; i < n; i++) { const y = f(xs[i], pp); if (!isFinite(y)) return Infinity; const r = ys[i] - y; s += w[i] * r * r; } return s; };
  const jac = pp => { const J = [], R = []; for (let i = 0; i < n; i++) { const y0 = f(xs[i], pp); R.push(ys[i] - y0); const row = []; for (let j = 0; j < m; j++) { const h = Math.max(1e-7, Math.abs(pp[j]) * 1e-6); const q = pp.slice(); q[j] += h; const y1 = f(xs[i], q); row.push(isFinite(y1) && isFinite(y0) ? (y1 - y0) / h : 0); } J.push(row); } return { J, R }; };
  let p = clamp(p0.slice()), lam = 1e-3, cur = sseOf(p), conv = false;
  for (let it = 0; it < 200; it++) {
    const { J, R } = jac(p);
    const JtJ = Array.from({ length: m }, () => Array(m).fill(0)), g = Array(m).fill(0);
    for (let i = 0; i < n; i++) for (let a = 0; a < m; a++) { g[a] += w[i] * J[i][a] * R[i]; for (let b = 0; b < m; b++) JtJ[a][b] += w[i] * J[i][a] * J[i][b]; }
    let improved = false;
    for (let tries = 0; tries < 12; tries++) {
      const A = JtJ.map((row, a) => row.map((v, b) => a === b ? v + lam * Math.max(1e-9, v) : v));
      const step = cfSolve(A, g);
      if (step && step.every(isFinite)) {
        const cand = clamp(p.map((v, j) => v + step[j])), cs = sseOf(cand);
        if (cs < cur) { const rel = (cur - cs) / Math.max(1e-300, cur); p = cand; cur = cs; lam = Math.max(1e-9, lam / 4); improved = true; if (rel < 1e-12) conv = true; break; }
      }
      lam *= 6; if (lam > 1e12) break;
    }
    if (!improved || conv) { conv = true; break; }
  }
  const cov = cfCov(xs, f, p, cur, n, m, w);
  return { p, sse: cur, cov, conv };
}
function cfCov(xs, f, p, sse, n, m, w) {
  w = w || xs.map(() => 1);
  if (n <= m) return null;
  const JtJ = Array.from({ length: m }, () => Array(m).fill(0));
  for (let i = 0; i < n; i++) {
    const y0 = f(xs[i], p), row = [];
    for (let j = 0; j < m; j++) { const h = Math.max(1e-7, Math.abs(p[j]) * 1e-6), q = p.slice(); q[j] += h; row.push((f(xs[i], q) - y0) / h); }
    for (let a = 0; a < m; a++) for (let b = 0; b < m; b++) JtJ[a][b] += w[i] * row[a] * row[b];
  }
  const inv = cfInvert(JtJ); if (!inv) return null;
  const s2 = sse / (n - m); return inv.map(r => r.map(v => v * s2));
}
const cfSE = cov => cov ? cov.map((r, j) => r[j] >= 0 ? Math.sqrt(r[j]) : null) : null;

const cfHill = (x, pp) => { const bt = pp[0], tp = pp[1], ec = pp[2], h = pp[3]; if (x <= 0) return h >= 0 ? bt : tp; const r = Math.pow(ec / x, h); if (!isFinite(r)) return bt; return bt + (tp - bt) / (1 + r); };
const cfExp = (x, pp) => pp[0] * Math.exp(Math.max(-60, Math.min(60, pp[1] * x)));

// Fit one item: { model:'linear'|'exp'|'hill'|'custom', forceOrigin, pts:[{x,y,off}], customExpr, customParams, fitted }.
// Points marked off are drawn but left out of the fit. Returns { ok, ... } with f (the curve), inv (y -> x), parameters with SE,
// R², adjusted R², RMSE, residuals and `unc(y)` (an approximate 95% half-width on x read back from a signal y, or null).
function cfFit(item) {
  const all = item.pts.filter(pt => pt.x != null && pt.y != null && isFinite(pt.x) && isFinite(pt.y));
  const valid = all.filter(p => !p.off), xs = valid.map(p => p.x), ys = valid.map(p => p.y), n = valid.length;
  const mean = a => a.reduce((s, v) => s + v, 0) / a.length;
  const base = { all, valid, n };
  const finish = (o, pCount, k) => {
    const my = n ? mean(ys) : 0, syy = ys.reduce((a, y) => a + (y - my) ** 2, 0);
    const resids = valid.map(pt => pt.y - o.f(pt.x)), sse = resids.reduce((a, r) => a + r * r, 0);
    const bad = resids.some(r => !isFinite(r));
    const r2 = bad ? null : syy > 0 ? 1 - sse / syy : (sse < 1e-18 ? 1 : 0);
    const df = n - pCount;
    return Object.assign(base, o, { ok: true, p: pCount, df, sse, rmse: n ? Math.sqrt(sse / n) : null, mae: n ? resids.reduce((a, r) => a + Math.abs(r), 0) / n : null, resids,
      r2, adjR2: r2 != null && df > 0 ? 1 - (1 - r2) * (n - 1) / df : null, s: df > 0 ? Math.sqrt(sse / df) : null, tooFew: df < 1, fewPts: df >= 1 && df < 3, residOf: pt => pt.y - o.f(pt.x), model: item.model });
  };
  const uncFrom = (f, inv, pp, cov, df, s) => {
    if (!cov || df < 1) return null;
    const t = cfT95(df);
    return y => {
      const x0 = inv(y); if (!isFinite(x0)) return null;
      const h = Math.max(1e-6, Math.abs(x0) * 1e-5), fp = (f(x0 + h) - f(x0 - h)) / (2 * h);
      if (!isFinite(fp) || Math.abs(fp) < 1e-300) return null;
      // sensitivity of x0 to each parameter at fixed y: dx/dp = -(df/dp)/(df/dx)
      const g = pp.map((v, j) => { const hh = Math.max(1e-7, Math.abs(v) * 1e-6), q = pp.slice(); q[j] += hh; return -((f(x0, q) - f(x0, pp)) / hh) / fp; });
      let quad = 0; for (let a = 0; a < g.length; a++) for (let b = 0; b < g.length; b++) quad += g[a] * cov[a][b] * g[b];
      const v = (s * s) / (fp * fp) + quad; return v >= 0 ? t * Math.sqrt(v) : null;
    };
  };
  if (item.model === 'custom') {
    const comp = cfCompile(item.customExpr);
    if (comp.error) return { ok: false, err: comp.error, all, valid, n };
    const names = comp.params, cp = item.customParams || {};
    const pv = names.map(nm => (cp[nm] != null && isFinite(cp[nm]) ? +cp[nm] : 1));
    const fw = (x, pp) => { const env = { x }; names.forEach((nm, i) => { env[nm] = pp[i]; }); return comp.evalFn(env); };
    const f = x => fw(x, pv);
    const inv = yT => cfRoot(f, yT, n ? Math.min(...xs) : (item.customMinX || 0), n ? Math.max(...xs) : (item.customMaxX || 100));
    const o = finish({ eq: 'y = ' + item.customExpr, f, inv, comp, names, fw }, names.length);
    let cov = null; if (item.fitted && names.length && o.df >= 1) cov = cfCov(xs, fw, pv, o.sse, n, names.length);
    const se = cfSE(cov);
    o.paramList = names.map((nm, i) => ({ name: nm, val: pv[i], se: se ? se[i] : null }));
    o.unc = uncFrom(f, inv, pv, cov, o.df, o.s);
    o.unfitted = names.length > 0 && !item.fitted;
    return o;
  }
  if (n < 2) return { ok: false, err: 'Add at least 2 points with both x and y.', all, valid, n };
  const mx = mean(xs), my = mean(ys);
  if (item.model === 'linear') {
    const sxx = xs.reduce((a, x) => a + (x - mx) ** 2, 0), sxy = xs.reduce((a, x, i) => a + (x - mx) * (ys[i] - my), 0), sx2 = xs.reduce((a, x) => a + x * x, 0);
    let m, b;
    if (item.forceOrigin) { if (sx2 === 0) return { ok: false, err: 'Need at least one x that is not 0.', all, valid, n }; m = xs.reduce((a, x, i) => a + x * ys[i], 0) / sx2; b = 0; }
    else { if (sxx === 0) return { ok: false, err: 'The x values cannot all be the same.', all, valid, n }; m = sxy / sxx; b = my - m * mx; }
    const f = x => m * x + b, inv = y => (m === 0 ? NaN : (y - b) / m);
    const pc = item.forceOrigin ? 1 : 2;
    const o = finish({ f, inv, eq: item.forceOrigin ? 'y = ' + cfNum(m, 4) + '·x' : 'y = ' + cfNum(m, 4) + '·x ' + (b < 0 ? '− ' + cfNum(-b, 4) : '+ ' + cfNum(b, 4)), slope: m, intercept: b }, pc);
    const sd = o.s;
    o.paramList = [{ name: 'Slope (m)', val: m, se: sd != null ? (item.forceOrigin ? sd / Math.sqrt(sx2) : sd / Math.sqrt(sxx)) : null }];
    if (!item.forceOrigin) o.paramList.push({ name: 'Intercept (b)', val: b, se: sd != null ? sd * Math.sqrt(1 / n + mx * mx / sxx) : null });
    const t = o.df >= 1 ? cfT95(o.df) : null;
    // confidence band of the line, and an approximate 95% interval on x read back from a signal (one measurement)
    o.ci = t && sd != null ? (x0 => t * sd * Math.sqrt(item.forceOrigin ? x0 * x0 / sx2 : 1 / n + (x0 - mx) ** 2 / sxx)) : null;
    o.unc = t && sd != null && m !== 0 ? (y => { const x0 = inv(y); return t * sd / Math.abs(m) * Math.sqrt(item.forceOrigin ? 1 + x0 * x0 / sx2 : 1 + 1 / n + (x0 - mx) ** 2 / sxx); }) : null;
    return o;
  }
  if (item.model === 'exp') {
    const pos = valid.filter(p => p.y > 0); let a0 = my || 1, b0 = 0.01;
    if (pos.length >= 2) { const lx = pos.map(p => p.x), ly = pos.map(p => Math.log(p.y)), lmx = mean(lx), lmy = mean(ly), sxx = lx.reduce((a, x) => a + (x - lmx) ** 2, 0); if (sxx > 0) { b0 = lx.reduce((a, x, i) => a + (x - lmx) * (ly[i] - lmy), 0) / sxx; a0 = Math.exp(lmy - b0 * lmx); } }
    const r = cfLM(xs, ys, cfExp, [a0, b0]), [a, b] = r.p, f = x => cfExp(x, r.p);
    const inv = y => (a !== 0 && b !== 0 && y / a > 0 ? Math.log(y / a) / b : NaN);
    const se = cfSE(r.cov);
    const o = finish({ f, inv, eq: 'y = ' + cfNum(a, 4) + ' · e^(' + cfNum(b, 4) + '·x)', conv: r.conv }, 2);
    o.paramList = [{ name: 'Scale (a)', val: a, se: se ? se[0] : null }, { name: 'Rate (b)', val: b, se: se ? se[1] : null }];
    o.unc = uncFrom(f, inv, r.p, r.cov, o.df, o.s);
    return o;
  }
  // 4-parameter logistic: y = bottom + (top - bottom) / (1 + (EC50 / x)^slope)
  if (n < 4) return { ok: false, err: 'A 4-parameter Hill fit needs at least 4 points.', all, valid, n };
  const posX = xs.filter(x => x > 0).sort((a, b) => a - b); if (!posX.length) return { ok: false, err: 'A Hill fit needs some x values above 0.', all, valid, n };
  const sorted = valid.slice().sort((a, b) => a.x - b.x), asc = sorted[sorted.length - 1].y >= sorted[0].y;
  const minY = Math.min(...ys), maxY = Math.max(...ys), bot0 = asc ? minY : maxY, top0 = asc ? maxY : minY, mid = posX[Math.floor(posX.length / 2)];
  let best = null;
  for (const h0 of [0.8, 1.5, 3.0]) { const c = cfLM(xs, ys, cfHill, [bot0, top0, mid, asc ? h0 : -h0].map((v, i) => i === 3 ? Math.abs(v) : v), [null, null, [1e-12, 1e12], [0.05, 25]]); if (!best || c.sse < best.sse) best = c; }
  const [bt, tp, ec, hl] = best.p, f = x => cfHill(x, best.p);
  const inv = y => { const lo = Math.min(bt, tp), hi = Math.max(bt, tp); if (!(y > lo && y < hi) || hl === 0) return NaN; return ec * Math.pow((y - bt) / (tp - y), 1 / hl); };
  const se = cfSE(best.cov);
  const o = finish({ f, inv, eq: 'y = ' + cfNum(bt, 3) + ' + (' + cfNum(tp, 3) + ' − ' + cfNum(bt, 3) + ') / (1 + (' + cfNum(ec, 3) + '/x)^' + cfNum(hl, 3) + ')', conv: best.conv, lo: Math.min(bt, tp), hi: Math.max(bt, tp) }, 4);
  o.paramList = [{ name: 'Bottom', val: bt, se: se ? se[0] : null }, { name: 'Top', val: tp, se: se ? se[1] : null }, { name: 'EC₅₀', val: ec, se: se ? se[2] : null }, { name: 'Hill slope', val: hl, se: se ? se[3] : null }];
  o.unc = uncFrom(f, inv, best.p, best.cov, o.df, o.s);
  return o;
}
// Fit a custom formula's parameters: tries the start values and scaled copies of them, keeps the lowest error.
function cfAutoFit(item) {
  const comp = cfCompile(item.customExpr);
  if (comp.error) return { ok: false, err: comp.error };
  const names = comp.params; if (!names.length) return { ok: false, err: 'This formula has no parameters to fit. Add a name such as a or Km.' };
  const v = (item.pts || []).filter(pt => !pt.off && pt.x != null && pt.y != null && isFinite(pt.x) && isFinite(pt.y));
  if (v.length < names.length) return { ok: false, err: 'You need at least ' + names.length + ' points to fit ' + names.length + ' parameter' + (names.length > 1 ? 's' : '') + '.' };
  const xs = v.map(p => p.x), ys = v.map(p => p.y), cp = item.customParams || {};
  const fw = (x, pp) => { const env = { x }; names.forEach((nm, i) => { env[nm] = pp[i]; }); return comp.evalFn(env); };
  const start = names.map(nm => (cp[nm] != null && isFinite(cp[nm]) && cp[nm] !== 0 ? +cp[nm] : 1));
  const ymax = Math.max(...ys.map(Math.abs), 1e-9), xmax = Math.max(...xs.map(Math.abs), 1e-9);
  const seeds = [start]; [0.1, 10, 0.01, 100, -1].forEach(k => seeds.push(start.map(a => a * k)));
  seeds.push(names.map(() => ymax), names.map(() => xmax / 2), names.map(() => 0.1));
  let best = null;
  for (const s0 of seeds) { let r; try { r = cfLM(xs, ys, fw, s0); } catch (e) { continue; } if (isFinite(r.sse) && (!best || r.sse < best.sse - 1e-12)) best = r; }
  if (!best || !best.p.every(isFinite)) return { ok: false, err: 'The fit did not settle. Try better starting values.' };
  const params = {}; names.forEach((nm, i) => { params[nm] = +best.p[i].toPrecision(10); });
  return { ok: true, params, sse: best.sse, conv: best.conv };
}
// y -> x for a curve with no formula for its inverse: scan, then bisect
function cfRoot(f, yT, x0, x1) {
  const span = Math.max(1e-9, x1 - x0), lo = x0 - span * 0.25, hi = x1 + span * 0.25;
  let px = lo, pd = f(lo) - yT;
  for (let k = 1; k <= 240; k++) {
    const cx = lo + (hi - lo) * k / 240, cd = f(cx) - yT;
    if (isFinite(pd) && isFinite(cd) && pd * cd <= 0) { let a = px, b = cx, da = pd; for (let i = 0; i < 60; i++) { const mid = (a + b) / 2, dm = f(mid) - yT; if (!isFinite(dm)) break; if (da * dm <= 0) b = mid; else { a = mid; da = dm; } } return (a + b) / 2; }
    px = cx; pd = cd;
  }
  return NaN;
}
// number to n significant figures, without trailing zeros, in plain or ×10 form
function cfNum(v, sf) {
  if (v == null || !isFinite(v)) return '—';
  if (v === 0) return '0';
  const a = Math.abs(v), s = +v.toPrecision(sf || 4);
  if (a >= 1e6 || a < 1e-3) { const [m, e] = s.toExponential(Math.max(0, (sf || 4) - 1)).split('e'); return String(+m) + '×10' + String(+e).replace(/[0-9-]/g, c => '⁰¹²³⁴⁵⁶⁷⁸⁹⁻'['0123456789-'.indexOf(c)]); }
  return String(s);
}
// how much weight an R² can carry, given how many points were fitted
function cfQuality(fit) {
  if (!fit || !fit.ok || fit.r2 == null) return { label: 'No fit yet', tone: 'none', note: '' };
  if (fit.tooFew) return { label: 'Too few points to judge the fit', tone: 'warn', note: 'Every point is matched exactly, so R² says nothing. Add more standards.' };
  const r = fit.r2, lab = r >= 0.99 ? 'Very strong fit (R² ≥ 0.99)' : r >= 0.95 ? 'Good fit (0.95–0.99)' : r >= 0.85 ? 'Moderate fit (0.85–0.95)' : 'Weak fit (R² < 0.85)';
  return { label: lab, tone: r >= 0.95 ? 'good' : r >= 0.85 ? 'mid' : 'bad', note: fit.fewPts ? 'Only ' + fit.n + ' points for ' + fit.p + ' fitted values: treat R² with care.' : '' };
}
if (typeof module !== 'undefined') module.exports = { cfAutoFit, cfCompile, cfSolve, cfInvert, cfT95, cfLM, cfFit, cfRoot, cfNum, cfQuality, cfHill, cfExp };
