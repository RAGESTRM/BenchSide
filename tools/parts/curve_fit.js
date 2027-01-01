// ---------- calibration curve: fitting engine (pure functions, no page access; tested in tests/js) ----------
const CF_FUNCS = { sin: Math.sin, cos: Math.cos, tan: Math.tan, ln: Math.log, log: x => Math.log10(x), sqrt: Math.sqrt, exp: Math.exp, abs: Math.abs };
const CF_CONSTS = { pi: Math.PI, e: Math.E };
// Names are case-sensitive: only lower-case pi, e and x are special, so E, Pi and X are ordinary parameters.
function cfCompile(raw, strict) {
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
  if (strict) for (let k = 0; k < toks.length; k++) { const t = toks[k], nx = toks[k + 1]; if (t.t !== 'id' || t.v === 'x') continue; const low = t.v.toLowerCase(), open = nx && nx.t === '(';
    if (CF_FUNCS[low] && !(open && CF_FUNCS[t.v])) return { error: 'Write ' + low + ' in small letters and with brackets, such as ' + low + '(x).' };
    if (open && !CF_FUNCS[t.v] && CF_CONSTS[t.v] === undefined && t.v.length > 1) return { error: '“' + t.v + '(” is not a function here. The functions are ln, log, exp, sqrt, sin, cos, tan and abs. For a product write ' + t.v + '*(…).' }; }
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
// two-sided 95% Student t: the table to 30 degrees of freedom, then the series around the normal value (right to 4 decimals)
function cfT95(df) {
  const tbl = [0, 12.7062, 4.30265, 3.18245, 2.77645, 2.57058, 2.44691, 2.36462, 2.306, 2.26216, 2.22814, 2.20099, 2.17881, 2.16037, 2.14479, 2.13145, 2.11991, 2.10982, 2.10092, 2.09302, 2.08596, 2.07961, 2.07387, 2.06866, 2.0639, 2.05954, 2.05553, 2.05183, 2.04841, 2.04523, 2.04227];
  if (!(df >= 1)) return NaN; df = Math.floor(df);
  if (df <= 30) return tbl[df];
  const z = 1.959964, z3 = z * z * z, z5 = z3 * z * z;
  return z + (z3 + z) / (4 * df) + (5 * z5 + 16 * z3 + 3 * z) / (96 * df * df);
}
// How much each standard of a straight line counts. 'x' = 1/x, 'x2' = 1/x²; a blank (x = 0) counts as much as the lowest standard above it. The mean weight is 1.
function cfWeights(xs, how) {
  if (how !== 'x' && how !== 'x2') return { w: xs.map(() => 1), at: () => 1, k: 0, c: 1, low: 0 };
  const pos = xs.map(Math.abs).filter(x => x > 0), low = pos.length ? Math.min(...pos) : 1, raw = x => { const a = Math.max(Math.abs(x), low); return how === 'x' ? 1 / a : 1 / (a * a); };
  const m = xs.reduce((s, x) => s + raw(x), 0) / Math.max(1, xs.length); return { w: xs.map(x => raw(x) / m), at: x => raw(x) / m, k: how === 'x' ? 1 : 2, c: m, low };
}
// Curves are weighted by the signal, 'x' = 1/y and 'x2' = 1/y², where y is the height of the fitted curve (so it is fitted, weighted and fitted
// again until nothing changes). In ELISA-like assays the scatter follows the signal; 1/x would be wrong for a falling curve.
function cfReweigh(xs, ys, f, r, bounds, how) {
  if ((how !== 'x' && how !== 'x2') || !r || !isFinite(r.sse)) return { r, W: cfWeights(xs, '') };
  const big = Math.max(...ys.map(Math.abs)) || 1;
  // a blank whose signal cannot be told from 0 (blank-subtracted plates) has no height of its own to be weighted by: it counts like the lowest standard above it, as for lines
  const B = ys.filter((y, i) => xs[i] === 0), mB = B.reduce((s, y) => s + y, 0) / (B.length || 1), sdB = B.length > 1 ? Math.sqrt(B.reduce((s, y) => s + (y - mB) ** 2, 0) / (B.length - 1)) : 0, above = xs.filter(x => x > 0), zero = B.length > 0 && above.length > 0 && (Math.min(...B) <= 0 || mB < 2 * sdB), lowX = zero ? Math.min(...above) : 0;
  let floor = big * 1e-3; const setFloor = p => { if (!zero) return; const h = Math.abs(f(lowX, p)); if (isFinite(h)) floor = Math.max(big * 1e-3, h); };
  const raw = y => { const a = Math.max(Math.abs(y), floor); return how === 'x' ? 1 / a : 1 / (a * a); };
  let W = null, calm = false;
  for (let k = 0; k < 60 && !calm; k++) {
    const p = r.p; setFloor(p); const fl = floor, m = xs.reduce((s, x) => s + raw(f(x, p)), 0) / xs.length, w = xs.map(x => raw(f(x, p)) / m); if (w.some(v => !isFinite(v))) return { r, W: cfWeights(xs, '') };
    W = { w, at: x => { floor = fl; return raw(f(x, p)) / m; } }; const q = cfLM(xs, ys, f, p, bounds, w); if (!isFinite(q.sse)) break; calm = xs.every(x => Math.abs(f(x, q.p) - f(x, p)) <= big * 1e-9); r = q;
  }
  return { r: Object.assign({}, r, { conv: r.conv && calm }), W };
}
// Slopes of the curve with respect to each fitted value, at every x. The step is chosen so that the curve moves by about a millionth of the
// signal, whatever the units: 1e-9 M and 1e8 cells are treated alike. st keeps the steps between calls.
function cfJac(xs, f, p, ysc, st) {
  const n = xs.length, m = p.length, J = Array.from({ length: n }, () => Array(m).fill(0));
  for (let j = 0; j < m; j++) {
    let h = st[j] || Math.abs(p[j]) * 1e-5 || 1e-6, col = null;
    for (let k = 0; k < 60; k++) {
      const a = p.slice(), b = p.slice(); a[j] += h; b[j] -= h; const d = xs.map(x => (f(x, a) - f(x, b)) / 2), big = Math.max(...d.map(v => isFinite(v) ? Math.abs(v) : 0)), bad = d.some(v => !isFinite(v));
      if (bad) { h /= 7; continue; } col = d.map(v => v / h); if (big < ysc * 1e-7 && h < Math.max(1e6, Math.abs(p[j]) * 1e3)) { h *= 10; continue; } if (big > ysc * 1e-4) { h /= 10; continue; } break;
    }
    st[j] = h; if (col) for (let i = 0; i < n; i++) J[i][j] = isFinite(col[i]) ? col[i] : 0;
  }
  return J;
}
// The same slopes for errors and intervals, where they must be right at every single x: exact for the S-curve, and with fresh steps for the others.
// (Steps kept from one x to the next ran away at a signal near a plateau, and the interval of the next unknown with them.)
function cfSlopes(xs, f, p, ysc) {
  if (f !== cfHill) return cfJac(xs, f, p, ysc, []);
  const [d, a, c, b] = p; return xs.map(x => { if (x <= 0) return b >= 0 ? [1, 0, 0, 0] : [0, 1, 0, 0]; const L = Math.log(x / c), g = 1 / (1 + Math.exp(-b * L)), q = (a - d) * g * (1 - g); return [1 - g, g, -q * b / c, q * L]; });
}
// Levenberg-Marquardt least squares, weighted, on scaled equations so that the units of x and y make no difference.
// Returns {p, sse (weighted), cov (parameter covariance or null), conv}.
function cfLM(xs, ys, f, p0, bounds, w, maxIt) {
  const n = xs.length, m = p0.length, ysc = Math.max(...ys.map(Math.abs)) || 1; w = w || xs.map(() => 1);
  const clamp = a => bounds ? a.map((v, i) => bounds[i] ? Math.max(bounds[i][0], Math.min(bounds[i][1], v)) : v) : a;
  const sseOf = pp => { let s = 0; for (let i = 0; i < n; i++) { const y = f(xs[i], pp); if (!isFinite(y)) return Infinity; const r = ys[i] - y; s += w[i] * r * r; } return s; };
  let p = clamp(p0.slice()), lam = 1e-3, cur = sseOf(p), conv = false, calm = 0; const st = [];
  if (!isFinite(cur)) return { p, sse: Infinity, cov: null, conv: false };
  for (let it = 0; it < (maxIt || 400); it++) {
    const J = cfJac(xs, f, p, ysc, st), A0 = Array.from({ length: m }, () => Array(m).fill(0)), g = Array(m).fill(0);
    for (let i = 0; i < n; i++) { const r = ys[i] - f(xs[i], p); for (let a = 0; a < m; a++) { g[a] += w[i] * J[i][a] * r; for (let b = 0; b < m; b++) A0[a][b] += w[i] * J[i][a] * J[i][b]; } }
    const D = A0.map((r, a) => r[a] > 0 ? Math.sqrt(r[a]) : 0); let better = false;
    for (let tries = 0; tries < 16; tries++) {
      const A = A0.map((row, a) => row.map((v, b) => (D[a] && D[b] ? v / (D[a] * D[b]) : a === b ? 1 : 0) + (a === b ? lam : 0))), z = cfSolve(A, g.map((v, a) => D[a] ? v / D[a] : 0));
      if (z && z.every(isFinite)) {
        const cand = clamp(p.map((v, j) => D[j] ? v + z[j] / D[j] : v)), cs = sseOf(cand);
        if (cs < cur) { calm = (cur - cs) / cur < 1e-11 ? calm + 1 : 0; p = cand; cur = cs; lam = Math.max(1e-12, lam / 5); better = true; break; }
      }
      lam *= 5; if (lam > 1e14) break;
    }
    if (!better || calm >= 2 || cur === 0) { conv = true; break; }
  }
  return { p, sse: cur, cov: cfCov(xs, f, p, cur, n, m, w, ysc), conv };
}
function cfCov(xs, f, p, sse, n, m, w, ysc) {
  w = w || xs.map(() => 1); if (n <= m) return null; if (!ysc) ysc = Math.max(...xs.map(x => Math.abs(f(x, p)))) || 1;
  const J = cfSlopes(xs, f, p, ysc), A = Array.from({ length: m }, () => Array(m).fill(0));
  for (let i = 0; i < n; i++) for (let a = 0; a < m; a++) for (let b = 0; b < m; b++) A[a][b] += w[i] * J[i][a] * J[i][b];
  const D = A.map((r, a) => Math.sqrt(r[a])); if (D.some(d => !(d > 0))) return null;
  const inv = cfInvert(A.map((r, a) => r.map((v, b) => v / (D[a] * D[b])))); if (!inv || inv.some((r, a) => !(r[a] > 0) || r[a] > 1e12)) return null; // a value that the points say nothing about has no error to show
  const s2 = sse / (n - m); return inv.map((r, a) => r.map((v, b) => v * s2 / (D[a] * D[b])));
}
const cfSE = cov => cov ? cov.map((r, j) => r[j] >= 0 ? Math.sqrt(r[j]) : null) : null;

const cfHill = (x, pp) => { const bt = pp[0], tp = pp[1], ec = pp[2], h = pp[3]; if (x <= 0) return h >= 0 ? bt : tp; const r = Math.pow(ec / x, h); if (!isFinite(r)) return bt; return bt + (tp - bt) / (1 + r); };
const cfExp = (x, pp) => pp[0] * Math.exp(Math.max(-60, Math.min(60, pp[1] * x)));

// Which amounts could have given the signal y? Every x whose 95% prediction interval holds y: the band around the curve, read sideways.
// Returns [low, high]; null on a side means the data set no limit there. log: walk in ratios, not in steps (S-curves).
function cfLimits(f, sdAt, t, y, x0, span, log, floor) {
  const u = x => log ? Math.log(x) : x, X = v => log ? Math.exp(v) : v, sc = log ? 1 : span, inside = v => { const x = X(v), s = sdAt(x), d = Math.abs(f(x) - y); return isFinite(s) && isFinite(d) ? d <= t * s : null; };
  const side = dir => {
    let a = u(x0), step = 1e-3 * sc; for (let k = 0; k < 90; k++) {
      let b = a + dir * step; if (log && Math.abs(b - u(x0)) > 14) return null; if (!log && Math.abs(b - u(x0)) > 60 * span) return null; let q = inside(b);
      if (q === null) return null;
      if (!q) { let lo = a, hi = b; for (let i = 0; i < 50; i++) { const mid = (lo + hi) / 2; if (inside(mid)) lo = mid; else hi = mid; } return X((lo + hi) / 2); }
      a = b; step *= 1.15;
    } return null;
  };
  const r = [side(-1), side(1)]; if (r[0] == null && floor != null) r[0] = floor; return r;
}

// The same for a straight line, solved exactly. (y - b - mx)² <= t²s²(v(x) + line(x)) is a quadratic in x on each side of the lowest standard (v, the scatter of one
// signal, is constant below it when the line is weighted). A line that is nearly flat for its scatter has two far ranges or none: then tooFlat is set and there are no limits to give.
function cfQuad(A, B, C) { // all x with A x² + B x + C <= 0
  const I = Infinity; if (Math.abs(A) < 1e-14 * Math.abs(B * B / (Math.abs(C) || 1e-300)) && B !== 0) return B > 0 ? [[-I, -C / B]] : [[-C / B, I]];
  const D = B * B - 4 * A * C, r = () => { const q = -(B + (B < 0 ? -1 : 1) * Math.sqrt(D)) / 2; return [q / A, q !== 0 ? C / q : 0].sort((a, b) => a - b); };
  if (A > 0) return D < 0 ? [] : [r()]; if (D <= 0) return [[-I, I]]; const z = r(); return [[-I, z[0]], [z[1], I]];
}
function cfLineLimits(o) { // { y, m, b, t, s, L0, L1, mx, W, pos }: the scatter of the line is L0 + L1 (x - mx)²; pos: amounts below 0 do not exist
  const { y, m, b, t, s, L0, L1, mx, W, pos } = o, I = Infinity, q = t * t * s * s, d = y - b - m * mx, c = W.c, low = W.low;
  const Q = (v0, v1, v2) => cfQuad(m * m - q * (L1 + v2), -2 * m * d - q * v1, d * d - q * (L0 + v0)).map(p => [p[0] + mx, p[1] + mx]), cut = (P, a, z) => P.map(p => [Math.max(p[0], a), Math.min(p[1], z)]).filter(p => p[0] <= p[1]);
  const far = sg => W.k === 1 ? Q(sg * c * mx, sg * c, 0) : Q(c * mx * mx, 2 * c * mx, c); let P = W.k ? cut(Q(c * Math.pow(low, W.k), 0, 0), -low, low).concat(cut(far(1), low, I), cut(far(-1), -I, -low)) : Q(c, 0, 0);
  P.sort((a, z) => a[0] - z[0]); P = P.reduce((l, p) => { const e = l[l.length - 1]; if (e && p[0] <= e[1] + 1e-12 * Math.abs(e[1])) e[1] = Math.max(e[1], p[1]); else l.push(p.slice()); return l; }, []); if (pos) P = cut(P, 0, I);
  const r = P.length === 1 ? [P[0][0], P[0][1]].map(v => isFinite(v) ? v : null) : [null, null]; if (P.length !== 1) r.tooFlat = true; return r;
}

// Fit one item: { model:'linear'|'exp'|'hill'|'custom', forceOrigin, weight:''|'x'|'x2', pts:[{x,y,off}], customExpr, customParams, fitted }.
// Points marked off are drawn but left out of the fit. Returns { ok, ... } with f (the curve), inv (y -> x), parameters with SE,
// R², adjusted R², RMSE, residuals, unc(y) (an approximate 95% half-width on x read back from one signal y, or null) and
// lim(y) ([low, high]: the same interval read off the prediction band, which need not be symmetric).
function cfFit(item) {
  const all = item.pts.filter(pt => pt.x != null && pt.y != null && isFinite(pt.x) && isFinite(pt.y));
  const valid = all.filter(p => !p.off), xs = valid.map(p => p.x), ys = valid.map(p => p.y), n = valid.length;
  const mean = a => a.reduce((s, v) => s + v, 0) / a.length;
  let W = cfWeights(xs, item.model === 'linear' ? item.weight : ''), w = W.w; const use = q => { W = q.W; w = W.w; return q.r; }, wsum = w.reduce((a, b) => a + b, 0), wmean = a => a.reduce((s, v, i) => s + w[i] * v, 0) / w.reduce((s, v) => s + v, 0);
  const span = n ? (Math.max(...xs) - Math.min(...xs)) || Math.abs(xs[0]) || 1 : 1;
  const nonNeg = !item.logAmt && n > 0 && xs.every(x => x >= 0); // amounts below 0 do not exist: intervals stop at 0
  const base = { all, valid, n, nonNeg, weight: item.weight === 'x' || item.weight === 'x2' ? item.weight : '' };
  const finish = (o, pCount) => {
    const my = n ? wmean(ys) : 0, syy = ys.reduce((a, y, i) => a + w[i] * (y - my) ** 2, 0);
    const resids = valid.map(pt => pt.y - o.f(pt.x)), sse = resids.reduce((a, r) => a + r * r, 0), wsse = resids.reduce((a, r, i) => a + w[i] * r * r, 0);
    const bad = resids.some(r => !isFinite(r)), tiny = 1e-24 * n * (Math.max(...ys.map(Math.abs), 0) || 1) ** 2;
    const r2 = bad || !(syy > tiny) ? null : 1 - wsse / syy; // equal signals leave nothing for R² to explain
    const df = n - pCount;
    // each standard read back through the curve, as a percentage of what it should be
    const back = valid.map(pt => { const x = o.inv ? o.inv(pt.y) : NaN; return { x: pt.x, y: pt.y, xb: x, pct: pt.x !== 0 && isFinite(x) ? 100 * (x - pt.x) / Math.abs(pt.x) : null }; });
    return Object.assign(base, o, { ok: true, p: pCount, df, sse, wsse, rmse: df > 0 ? Math.sqrt(sse / df) : null, sameY: !bad && !(syy > tiny), mae: n ? resids.reduce((a, r) => a + Math.abs(r), 0) / n : null, resids, back,
      r2, adjR2: r2 != null && df > 0 ? 1 - (1 - r2) * (n - 1) / df : null, s: df > 0 ? Math.sqrt(wsse / df) : null, tooFew: df < 1, fewPts: df >= 1 && df < 3, residOf: pt => pt.y - o.f(pt.x), model: item.model });
  };
  // spread of one new signal at x: its own scatter plus the uncertainty of the curve there
  const spread = (fw, pp, cov, s) => { const ysc = Math.max(...ys.map(Math.abs)) || 1; return x => { const J = cfSlopes([x], fw, pp, ysc)[0]; let q = 0; for (let a = 0; a < pp.length; a++) for (let b = 0; b < pp.length; b++) q += J[a] * cov[a][b] * J[b]; return Math.sqrt(s * s / W.at(x) + Math.max(0, q)); }; };
  const uncFrom = (o, fw, pp, cov, log) => {
    o.unc = o.lim = null; if (!cov || o.df < 1) return; const t = cfT95(o.df), sd = spread(fw, pp, cov, o.s), pos = xs.filter(x => x > 0);
    o.unc = y => { const x0 = o.inv(y); if (!isFinite(x0) || (nonNeg && x0 < 0)) return null; const h = log ? x0 * 1e-4 : span * 1e-5, fp = (o.f(x0 + h) - o.f(x0 - h)) / (2 * h); return isFinite(fp) && fp !== 0 ? t * sd(x0) / Math.abs(fp) : null; };
    o.lim = y => { const x0 = o.inv(y); if (!isFinite(x0) || (nonNeg && x0 < 0)) return null; const r = cfLimits(o.f, sd, t, y, x0, span, log && x0 > 0, log && pos.length ? 0 : null); if (nonNeg && (r[0] == null || r[0] < 0)) r[0] = 0; return r; };
  };
  if (item.model === 'custom') {
    const comp = cfCompile(item.customExpr);
    if (comp.error) return { ok: false, err: comp.error, all, valid, n };
    const names = comp.params, cp = item.customParams || {};
    let pv = names.map(nm => (cp[nm] != null && isFinite(cp[nm]) ? +cp[nm] : 1));
    const fw = (x, pp) => { const env = { x }; names.forEach((nm, i) => { env[nm] = pp[i]; }); return comp.evalFn(env); };
    // "fitted" always means fitted to the standards as they are now, also after one of them was changed
    let conv; if (item.fitted && names.length && n >= names.length) { const r = use(cfReweigh(xs, ys, fw, cfLM(xs, ys, fw, pv), null, item.weight)); if (isFinite(r.sse) && r.p.every(isFinite)) { pv = r.p; conv = r.conv; } }
    const f = x => fw(x, pv), x0 = n ? Math.min(...xs) : (item.customMinX || 0), x1 = n ? Math.max(...xs) : (item.customMaxX || 100);
    const inv = yT => cfRoot(f, yT, x0, x1, nonNeg);
    const o = finish({ eq: 'y = ' + item.customExpr, f, inv, comp, names, fw, conv, many: yT => cfRoots(f, yT, x0, x1, nonNeg) }, names.length);
    let cov = null; if (item.fitted && names.length && o.df >= 1) cov = cfCov(xs, fw, pv, o.wsse, n, names.length, w);
    const se = cfSE(cov);
    o.paramList = names.map((nm, i) => ({ name: nm, val: pv[i], se: se ? se[i] : null }));
    uncFrom(o, fw, pv, cov, false);
    o.unfitted = names.length > 0 && !item.fitted; o.noParams = !names.length; o.undet = !!item.fitted && names.length > 0 && o.df >= 1 && !cov;
    return o;
  }
  if (n < 2) return { ok: false, err: 'Add at least 2 points with both x and y.', all, valid, n };
  const mx = wmean(xs), my = wmean(ys);
  if (item.model === 'linear') {
    const sxx = xs.reduce((a, x, i) => a + w[i] * (x - mx) ** 2, 0), sxy = xs.reduce((a, x, i) => a + w[i] * (x - mx) * (ys[i] - my), 0), sx2 = xs.reduce((a, x, i) => a + w[i] * x * x, 0);
    let m, b;
    if (item.forceOrigin) { if (sx2 === 0) return { ok: false, err: 'Need at least one x that is not 0.', all, valid, n }; m = xs.reduce((a, x, i) => a + w[i] * x * ys[i], 0) / sx2; b = 0; }
    else { if (sxx === 0 || Math.max(...xs) === Math.min(...xs)) return { ok: false, err: 'The x values cannot all be the same.', all, valid, n }; m = sxy / sxx; b = my - m * mx; }
    const f = x => m * x + b, inv = y => (m === 0 ? NaN : (y - b) / m);
    const pc = item.forceOrigin ? 1 : 2;
    const o = finish({ f, inv, eq: item.forceOrigin ? 'y = ' + cfNum(m, 4) + '·x' : 'y = ' + cfNum(m, 4) + '·x ' + (b < 0 ? '− ' + cfNum(-b, 4) : '+ ' + cfNum(b, 4)), slope: m, intercept: b }, pc);
    const sd = o.s;
    o.paramList = [{ name: 'Slope (m)', val: m, se: sd != null ? (item.forceOrigin ? sd / Math.sqrt(sx2) : sd / Math.sqrt(sxx)) : null }];
    if (!item.forceOrigin) o.paramList.push({ name: 'Intercept (b)', val: b, se: sd != null ? sd * Math.sqrt(1 / wsum + mx * mx / sxx) : null });
    const t = o.df >= 1 ? cfT95(o.df) : null, line = x0 => item.forceOrigin ? x0 * x0 / sx2 : 1 / wsum + (x0 - mx) ** 2 / sxx; // spread of the line itself at x0, in units of s²
    // confidence band of the line, and the 95% interval on x read back from one signal
    o.ci = t && sd != null ? (x0 => t * sd * Math.sqrt(line(x0))) : null;
    o.unc = t && sd != null && m !== 0 ? (y => { const x0 = inv(y); if (nonNeg && x0 < 0) return null; return t * sd / Math.abs(m) * Math.sqrt(1 / W.at(x0) + line(x0)); }) : null;
    o.lim = o.unc && sd > 0 ? (y => nonNeg && inv(y) < 0 ? null : cfLineLimits({ y, m, b, t, s: sd, L0: item.forceOrigin ? 0 : 1 / wsum, L1: 1 / (item.forceOrigin ? sx2 : sxx), mx: item.forceOrigin ? 0 : mx, W, pos: nonNeg })) : null;
    // smallest amount that stands out from the scatter, and smallest that can be given as a number (ICH Q2: 3.3 and 10 times s over the slope)
    // Only for an unweighted line with real scatter: on a weighted one the scatter near 0 is not known, and on exact points it is rounding dust.
    if (sd != null && m !== 0 && !W.k && sd > 1e-9 * (Math.max(...ys.map(Math.abs)) || 1)) { o.lod = 3.3 * sd / Math.abs(m); o.loq = 10 * sd / Math.abs(m); }
    return o;
  }
  if (item.model === 'exp') {
    if (Math.max(...xs) === Math.min(...xs)) return { ok: false, err: 'The x values cannot all be the same.', all, valid, n };
    // fitted around the middle of the amounts, so that years such as 2000 to 2010 work as well as 0 to 10: y = a'·e^(b(x - c)), a = a'·e^(-bc)
    const c0 = mean(xs), fe = (x, p) => cfExp(x - c0, p), sgn = ys.filter(y => y < 0).length > n / 2 ? -1 : 1, pos = valid.filter(p => sgn * p.y > 0), starts = [[my || sgn, 1 / span], [my || sgn, -1 / span]];
    if (pos.length >= 2) { const lx = pos.map(p => p.x - c0), ly = pos.map(p => Math.log(sgn * p.y)), lmx = mean(lx), lmy = mean(ly), sxx = lx.reduce((a, x) => a + (x - lmx) ** 2, 0); if (sxx > 0) { const b0 = lx.reduce((a, x, i) => a + (x - lmx) * (ly[i] - lmy), 0) / sxx; starts.unshift([sgn * Math.exp(lmy - b0 * lmx), b0]); } }
    let r = null; for (const s0 of starts) { const c = cfLM(xs, ys, fe, s0, null, w); if (isFinite(c.sse) && (!r || c.sse < r.sse * (1 - 1e-9))) r = c; } if (!r) return { ok: false, err: 'An exponential could not be fitted to these points.', all, valid, n };
    r = use(cfReweigh(xs, ys, fe, r, null, item.weight)); const [am, b] = r.p, f = x => fe(x, r.p), plain = Math.abs(b * c0) <= 30, k0 = plain ? Math.exp(-b * c0) : 1, a = am * k0;
    const inv = y => (am !== 0 && b !== 0 && y / am > 0 ? c0 + Math.log(y / am) / b : NaN);
    const se = cfSE(r.cov), V = r.cov, seA = V ? (plain ? k0 * Math.sqrt(Math.max(0, V[0][0] - 2 * c0 * am * V[0][1] + (c0 * am) ** 2 * V[1][1])) : se[0]) : null;
    const o = finish({ f, inv, eq: 'y = ' + cfNum(a, 4) + ' · e^(' + cfNum(b, 4) + (plain ? '·x)' : '·(x − ' + cfNum(c0, 6) + '))'), conv: r.conv }, 2);
    o.paramList = [{ name: plain ? 'Scale (a)' : 'Value at x = ' + cfNum(c0, 6), val: a, se: seA }, { name: 'Rate (b)', val: b, se: se ? se[1] : null }];
    uncFrom(o, fe, r.p, r.cov, false);
    return o;
  }
  // 4-parameter logistic: y = bottom + (top - bottom) / (1 + (EC50 / x)^slope)
  if (n < 4) return { ok: false, err: 'A 4-parameter Hill fit needs at least 4 points.', all, valid, n };
  if (xs.some(x => x < 0)) return { ok: false, err: 'An S-curve needs amounts of 0 or more. For log values, type the amounts themselves.', all, valid, n };
  const posX = [...new Set(xs.filter(x => x > 0))].sort((a, b) => a - b); if (posX.length < 3) return { ok: false, err: 'A Hill fit needs at least 3 different x values above 0.', all, valid, n };
  const lev = [...new Set(xs)].sort((a, b) => a - b).map(x => ({ x, y: mean(valid.filter(p => p.x === x).map(p => p.y)) })), asc = lev[lev.length - 1].y >= lev[0].y;
  const minY = Math.min(...ys), maxY = Math.max(...ys), bot0 = asc ? minY : maxY, top0 = asc ? maxY : minY, half = (minY + maxY) / 2, mid = posX[Math.floor(posX.length / 2)];
  let cross = mid; for (let i = 1; i < lev.length; i++) if (lev[i - 1].x > 0 && (lev[i - 1].y - half) * (lev[i].y - half) <= 0) { cross = Math.sqrt(lev[i - 1].x * lev[i].x); break; }
  let best = null; const lim = [null, null, [posX[0] * 1e-6, posX[posX.length - 1] * 1e6], [0.05, 25]];
  for (const e0 of [...new Set([cross, mid])]) for (const h0 of [0.7, 1.2, 3]) { const c = cfLM(xs, ys, cfHill, [bot0, top0, e0, h0], lim); if (isFinite(c.sse) && (!best || c.sse < best.sse * (1 - 1e-9))) best = c; }
  if (!best) return { ok: false, err: 'An S-curve could not be fitted to these points.', all, valid, n };
  best = use(cfReweigh(xs, ys, cfHill, best, lim, item.weight));
  const [y0, y1, ec, hl] = best.p, up = y1 >= y0, bt = up ? y0 : y1, tp = up ? y1 : y0, slope = up ? hl : -hl, f = x => cfHill(x, best.p); // bottom is always the lower plateau; a falling curve has a negative slope
  const inv = y => { if (!(y > bt && y < tp) || hl === 0) return NaN; return ec * Math.pow((y - y0) / (y1 - y), 1 / hl); };
  const se = cfSE(best.cov);
  const o = finish({ f, inv, eq: 'y = ' + cfNum(bt, 3) + ' + (' + cfNum(tp, 3) + ' − ' + cfNum(bt, 3) + ') / (1 + (' + cfNum(ec, 3) + '/x)^' + cfNum(slope, 3) + ')', conv: best.conv, lo: bt, hi: tp, undet: n > 4 && (!se || !(se[2] < ec) || !(se[3] < Math.abs(hl)) || !(Math.max(se[0], se[1]) < (tp - bt) / 2)) }, 4); // an error as big as the value itself: the points do not fix it
  o.paramList = [{ name: 'Bottom', val: bt, se: se ? se[up ? 0 : 1] : null }, { name: 'Top', val: tp, se: se ? se[up ? 1 : 0] : null }, { name: 'EC₅₀', val: ec, se: se ? se[2] : null }, { name: 'Hill slope', val: slope, se: se ? se[3] : null }];
  uncFrom(o, cfHill, best.p, best.cov, true);
  return o;
}
// Fit a custom formula's parameters. Starting values are tried in many sizes, built from the size of the standards themselves (a Km is about as
// big as x, a Vmax about as big as y, a rate about 1/x), the most promising are fitted, and the lowest error wins.
function cfAutoFit(item) {
  const comp = cfCompile(item.customExpr);
  if (comp.error) return { ok: false, err: comp.error };
  const names = comp.params, m = names.length; if (!m) return { ok: false, err: 'This formula has no parameters to fit. Add a name such as a or Km.' };
  const v = (item.pts || []).filter(pt => !pt.off && pt.x != null && pt.y != null && isFinite(pt.x) && isFinite(pt.y));
  if (v.length < m) return { ok: false, err: 'You need at least ' + m + ' points to fit ' + m + ' parameter' + (m > 1 ? 's' : '') + '.' };
  const xs = v.map(p => p.x), ys = v.map(p => p.y), cp = item.customParams || {}, w = xs.map(() => 1);
  const fw = (x, pp) => { const env = { x }; names.forEach((nm, i) => { env[nm] = pp[i]; }); return comp.evalFn(env); };
  const err = pp => { let s = 0; for (let i = 0; i < xs.length; i++) { const r = ys[i] - fw(xs[i], pp); s += w[i] * r * r; } return isFinite(s) ? s : Infinity; };
  const start = names.map(nm => (cp[nm] != null && isFinite(cp[nm]) && cp[nm] !== 0 ? +cp[nm] : 1));
  const Y = Math.max(...ys.map(Math.abs)) || 1, X = Math.max(...xs.map(Math.abs)) || 1, y0 = Math.min(...ys.map(Math.abs)) || Y / 100, S = [1, Y, X / 3, X / 20, 1 / X, 3 / X, Y / X, Y / (X * X), -1, -1 / X, -Y, y0];
  const tries = [start]; [0.1, 10, 0.01, 100, -1].forEach(k => tries.push(start.map(a => a * k)));
  const total = Math.pow(S.length, m), cap = 3000; let seed = 12345; const rnd = () => (seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648;
  for (let k = 0; k < Math.min(total, cap); k++) { let c = k; tries.push(names.map(() => { const i = total <= cap ? c % S.length : Math.floor(rnd() * S.length); c = Math.floor(c / S.length); return S[i]; })); }
  const short = tries.slice(1).map(p => [err(p), p]).filter(a => isFinite(a[0])).sort((a, b) => a[0] - b[0]).slice(0, 10).map(a => a[1]); let best = null;
  for (const s0 of [start, ...tries.slice(1, 6), ...short]) { let r; try { r = cfLM(xs, ys, fw, s0, null, w, 120); } catch (e) { continue; } if (isFinite(r.sse) && r.p.every(isFinite) && (!best || r.sse < best.sse * (1 - 1e-9))) best = r; }
  if (best && !best.conv) best = cfLM(xs, ys, fw, best.p, null, w, 1000);
  if (best) best = cfReweigh(xs, ys, fw, best, null, item.weight).r;
  if (!best || !best.p.every(isFinite)) return { ok: false, err: 'The fit did not settle. Try better starting values.' };
  const params = {}; names.forEach((nm, i) => { params[nm] = +best.p[i].toPrecision(10); });
  return { ok: true, params, sse: best.sse, conv: best.conv };
}
// y -> x for a curve with no formula for its inverse: scan, then bisect. All the crossings, the ones among the standards first. pos: the standards are 0 or more, so
// amounts below 0 do not count, and when nothing is found near the standards the search goes on in ratios to 10,000 times the highest (a signal close to a plateau).
function cfRoots(f, yT, x0, x1, pos) {
  const span = (x1 - x0) || Math.abs(x0) || 1, lo = pos ? Math.max(0, x0 - span * 0.25) : x0 - span * 0.25, hi = x1 + span * 0.25, near = [], far = [];
  if (pos) { near.push(0); const a = (x0 > 0 ? x0 : span) * 1e-6; for (let k = 0; k <= 60; k++) near.push(a * Math.pow(10, k / 10)); }
  for (let k = 0; k <= 480; k++) near.push(lo + (hi - lo) * k / 480); if (pos && hi > 0) for (let k = 0; k <= 200; k++) far.push(hi * Math.pow(10, k / 50));
  const scan = L => { const out = []; let px = null, pd = NaN;
    for (const cx of L) { if (cx === px) continue; const cd = f(cx) - yT;
      if (px != null && isFinite(pd) && isFinite(cd) && (pd === 0 || pd * cd < 0)) { let a = px, b = cx, da = pd; if (pd !== 0) for (let i = 0; i < 60; i++) { const mid = (a + b) / 2, dm = f(mid) - yT; if (!isFinite(dm)) break; if (da * dm <= 0) b = mid; else { a = mid; da = dm; } } else b = a; const r = (a + b) / 2, e = Math.abs(f(r) - yT), big = Math.max(Math.abs(yT), Math.abs(pd), Math.abs(cd)); if (e <= big * 1e-3) out.push(r); } // a jump through a pole is not a crossing
      px = cx; pd = cd; }
    if (pd === 0) out.push(px); return out; };
  let out = scan(near.sort((a, b) => a - b)).filter((r, i, a) => !i || Math.abs(r - a[i - 1]) > span * 1e-9); if (!out.length && far.length) out = scan(far);
  const inn = r => r >= x0 - span * 1e-9 && r <= x1 + span * 1e-9; return out.filter(inn).concat(out.filter(r => !inn(r)));
}
function cfRoot(f, yT, x0, x1, pos) { const r = cfRoots(f, yT, x0, x1, pos); return r.length ? r[0] : NaN; }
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
  if (!fit || !fit.ok) return { label: 'No fit yet', tone: 'none', note: '' };
  if (fit.unfitted) return { label: 'Not fitted yet', tone: 'warn', note: 'The curve uses the values you typed. Tap Fit parameters.' };
  if (fit.noParams) return { label: 'Drawn as written, nothing was fitted', tone: 'none', note: '' };
  if (fit.sameY) return { label: 'All signals are the same', tone: 'warn', note: 'There is no curve to read from, and no R².' };
  if (fit.r2 == null) return { label: 'No fit yet', tone: 'none', note: '' };
  if (fit.tooFew) return { label: 'Too few points to judge the fit', tone: 'warn', note: 'Every point is matched exactly, so R² says nothing. Add more standards.' };
  if (fit.undet) return { label: 'The points do not fix this curve', tone: 'warn', note: 'The line passes close to them, but at least one fitted value could be very different. Do not judge it by R².' };
  const r = fit.r2, lab = r >= 0.99 ? 'Very strong fit (R² ≥ 0.99)' : r >= 0.98 ? 'Good fit (0.98–0.99)' : r >= 0.95 ? 'Points scatter (R² 0.95–0.98)' : r >= 0.85 ? 'Poor fit (R² 0.85–0.95)' : 'Weak fit (R² < 0.85)';
  return { label: lab, tone: r >= 0.98 ? 'good' : r >= 0.95 ? 'mid' : 'bad', note: fit.fewPts ? 'Only ' + fit.n + ' points for ' + fit.p + ' fitted values: treat R² with care.' : '' };
}
if (typeof module !== 'undefined') module.exports = { cfAutoFit, cfCompile, cfSolve, cfInvert, cfT95, cfLM, cfFit, cfRoot, cfRoots, cfWeights, cfReweigh, cfLimits, cfNum, cfQuality, cfHill, cfExp };
