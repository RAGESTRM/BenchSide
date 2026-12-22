// ---------- equation engine: parse once, evaluate, solve for any variable ----------
const EQ_FUNCS = { sin: Math.sin, cos: Math.cos, tan: Math.tan, ln: Math.log, log: Math.log10, log2: Math.log2, sqrt: Math.sqrt, exp: Math.exp, abs: Math.abs };
const eqNorm = raw => String(raw || '').replace(/×/g, '*').replace(/÷/g, '/').replace(/−/g, '-').replace(/√/g, 'sqrt').replace(/·/g, '*');
function eqTokens(src) {
  const out = []; let i = 0;
  while (i < src.length) {
    const ch = src[i];
    if (/\s/.test(ch)) { i++; continue; }
    if (/[0-9.]/.test(ch)) {
      let s = ''; while (i < src.length && /[0-9.]/.test(src[i])) s += src[i++];
      if ((src[i] === 'e' || src[i] === 'E') && (/[0-9]/.test(src[i + 1] || '') || (/[+-]/.test(src[i + 1] || '') && /[0-9]/.test(src[i + 2] || '')))) { s += src[i++]; if (/[+-]/.test(src[i])) s += src[i++]; while (/[0-9]/.test(src[i] || '')) s += src[i++]; }
      if (!isFinite(Number(s))) throw new Error('“' + s + '” is not a number.');
      out.push({ t: 'num', v: Number(s) }); continue;
    }
    if (/[A-Za-z_π\u00B5\u03BC]/.test(ch)) { let s = ''; while (i < src.length && /[A-Za-z0-9_π\u00B5\u03BC]/.test(src[i])) s += src[i++]; out.push({ t: 'id', v: s }); continue; }
    if ('+-*/^()%='.includes(ch)) { out.push({ t: ch }); i++; continue; }
    throw new Error('Unexpected symbol “' + ch + '”.');
  }
  return out;
}
function eqParse(raw) {
  try {
    const src = eqNorm(raw).trim();
    if (!src) return { ok: false, err: 'Type an equation.', vars: [], lhs: null };
    if ((src.match(/=/g) || []).length > 1) return { ok: false, err: 'Use at most one = sign.', vars: [], lhs: null };
    let lhs = null, rhs = src;
    if (src.includes('=')) { const p = src.split('='); lhs = p[0].trim(); rhs = p[1].trim(); if (!/^[A-Za-z_][A-Za-z0-9_]*$/.test(lhs)) return { ok: false, err: 'Put one output name before the = sign, or leave it out.', vars: [], lhs: null }; if (!rhs) return { ok: false, err: 'Type the formula after the = sign.', vars: [], lhs }; }
    const tk = eqTokens(rhs), toks = [], vars = [];
    const isFn = (t, nx) => t.t === 'id' && nx && nx.t === '(' && EQ_FUNCS[t.v.toLowerCase()];
    for (let i = 0; i < tk.length; i++) {
      const a = tk[i], b = tk[i + 1]; toks.push(a);
      if (!b) break;
      const aEnd = a.t === 'num' || a.t === ')' || a.t === '%' || (a.t === 'id' && !isFn(a, b)), bStart = b.t === 'num' || b.t === 'id' || b.t === '(';
      if (aEnd && bStart) {
        if (a.t === 'id' && (b.t === 'id' || b.t === 'num')) throw new Error('Missing operator between ' + a.v + ' and ' + (b.t === 'id' ? b.v : b.v) + '.');
        if (a.t === 'num' && b.t === 'num') throw new Error('Missing operator between ' + a.v + ' and ' + b.v + '.');
        if (a.t === ')' && b.t === 'num') throw new Error('Missing operator after ).');
        if (a.t === '%' && b.t === 'num') throw new Error('Missing operator after %.');
        toks.push({ t: '*' });
      }
    }
    let k = 0;
    const peek = () => toks[k], eat = () => toks[k++];
    const add = () => { let l = mul(); while (peek() && (peek().t === '+' || peek().t === '-')) { const o = eat().t; l = { b: o, l, r: mul() }; } return l; };
    const mul = () => { let l = un(); while (peek() && (peek().t === '*' || peek().t === '/')) { const o = eat().t; l = { b: o, l, r: un() }; } return l; };
    const un = () => { if (peek() && peek().t === '-') { eat(); return { u: un() }; } if (peek() && peek().t === '+') { eat(); return un(); } return pw(); };
    const pw = () => { const b = post(); if (peek() && peek().t === '^') { eat(); return { b: '^', l: b, r: un() }; } return b; };
    const post = () => { let v = atom(); while (peek() && peek().t === '%') { eat(); v = { p: v }; } return v; };
    const atom = () => {
      const t = eat();
      if (!t) throw new Error('The formula ends too soon.');
      if (t.t === 'num') return { n: t.v };
      if (t.t === '(') { const v = add(); if (!peek() || peek().t !== ')') throw new Error('Brackets do not match.'); eat(); return v; }
      if (t.t === 'id') {
        const nx = peek();
        if (isFn(t, nx)) { eat(); const a = add(); if (!peek() || peek().t !== ')') throw new Error('Brackets do not match.'); eat(); return { f: t.v.toLowerCase(), a }; }
        if (t.v === 'pi' || t.v === 'π') return { n: Math.PI };
        if (t.v === 'e') return { n: Math.E };
        if (!vars.includes(t.v)) vars.push(t.v);
        return { v: t.v };
      }
      throw new Error('The formula ends too soon.');
    };
    const ast = add();
    if (k < toks.length) throw new Error(toks[k].t === ')' ? 'Brackets do not match.' : 'Something is out of place after ' + (toks[k - 1].v != null ? toks[k - 1].v : toks[k - 1].t) + '.');
    return { ok: true, err: '', ast, vars: vars.filter(x => x !== lhs || true), lhs };
  } catch (e) { return { ok: false, err: e.message, vars: [], lhs: null }; }
}
function eqEval(n, vals) {
  if (n.n !== undefined) return n.n;
  if (n.v !== undefined) { const x = vals[n.v]; if (x === null || x === undefined || x === '' || !isFinite(x)) throw new Error('Enter “' + n.v + '”.'); return +x; }
  if (n.u) return -eqEval(n.u, vals);
  if (n.p) return eqEval(n.p, vals) / 100;
  if (n.f) { const r = EQ_FUNCS[n.f](eqEval(n.a, vals)); if (!isFinite(r)) throw new Error('That value is outside what ' + n.f + ' can take.'); return r; }
  const l = eqEval(n.l, vals), r = eqEval(n.r, vals);
  if (n.b === '+') return l + r; if (n.b === '-') return l - r; if (n.b === '*') return l * r;
  if (n.b === '/') { if (r === 0) throw new Error('Cannot divide by zero.'); return l / r; }
  const p = Math.pow(l, r); if (!isFinite(p)) throw new Error('That power is not a real number.'); return p;
}
// find x so that the formula equals target (other variables fixed): Newton first, then a sign-change scan with bisection
function eqSolve(ast, vals, name, target) {
  const g = x => { const o = Object.assign({}, vals); o[name] = x; try { const r = eqEval(ast, o) - target; return isFinite(r) ? r : NaN; } catch (e) { return NaN; } };
  const tol = 1e-12 * Math.max(Math.abs(target), 1e-3);
  const cur = vals[name] !== '' && vals[name] != null && isFinite(vals[name]) ? +vals[name] : null;
  const starts = [cur, 1, 0.1, 10, 100, 0.01, 1000].filter(x => x != null && x !== 0);
  const roots = [];
  const addRoot = x => { if (isFinite(x) && !roots.some(r => Math.abs(r - x) <= 1e-6 * Math.max(1e-9, Math.abs(x)))) roots.push(x); };
  for (const s of starts) {
    let x = s;
    for (let i = 0; i < 100; i++) { const y = g(x); if (!isFinite(y)) break; if (Math.abs(y) <= tol) { addRoot(x); break; } const h = Math.max(1e-7, Math.abs(x) * 1e-7), d = (g(x + h) - g(x - h)) / (2 * h); if (!isFinite(d) || d === 0) break; let st = y / d, nx = x - st; for (let q = 0; q < 30 && !isFinite(g(nx)); q++) { st /= 2; nx = x - st; } if (!isFinite(g(nx)) || nx === x) break; x = nx; }
    if (roots.length) break;
  }
  const grid = [0]; for (let k = -9; k <= 12; k += 0.05) { grid.push(Math.pow(10, k)); grid.push(-Math.pow(10, k)); }
  grid.sort((a, b) => a - b);
  let py = NaN, px = NaN;
  for (const x of grid) {
    const y = g(x);
    if (isFinite(y) && isFinite(py) && ((py < 0 && y > 0) || (py > 0 && y < 0))) { let lo = px, hi = x, flo = py; for (let i = 0; i < 100; i++) { const m = (lo + hi) / 2, fm = g(m); if (!isFinite(fm)) break; if ((flo < 0) === (fm < 0)) { lo = m; flo = fm; } else hi = m; } const mid = (lo + hi) / 2, gm = g(mid); if (isFinite(gm) && Math.abs(gm) <= 1e-6 * Math.max(Math.abs(target), 1e-3)) addRoot(mid); }
    else if (isFinite(y) && Math.abs(y) <= tol) addRoot(x);
    px = x; py = y;
  }
  if (!roots.length) throw new Error('No value of ' + name + ' gives that result.');
  roots.sort((a, b) => (Math.abs(a) - Math.abs(b)));
  const pos = roots.filter(r => r > 0), pick = pos.length ? pos[0] : roots[0];
  return { x: pick, many: roots.length > 1 };
}
// number formatting: auto keeps up to 10 significant digits, otherwise decimals or significant figures
function eqFmt(val, rnd) {
  if (val === null || val === undefined || !isFinite(val)) return '—';
  const a = Math.abs(val), m = rnd && rnd.mode, n = rnd && rnd.n;
  let s;
  if (m === 'dp') s = val.toFixed(Math.max(0, Math.min(10, n)));
  else if (m === 'sf') s = String(+val.toPrecision(Math.max(1, Math.min(10, n))));
  else s = String(+val.toPrecision(10));
  if (m !== 'dp' && a !== 0 && (a >= 1e9 || a < 1e-5)) { const [mm, ee] = val.toExponential(m === 'sf' ? Math.max(0, n - 1) : 4).split('e'); return (m === 'sf' ? mm : String(parseFloat(mm))) + '×10' + sup(parseInt(ee, 10)); }
  if (/e/.test(s)) { const [mm, ee] = Number(s).toExponential(4).split('e'); return String(parseFloat(mm)) + '×10' + sup(parseInt(ee, 10)); }
  return s;
}
