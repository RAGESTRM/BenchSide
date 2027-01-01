/* BenchSide core: pure functions with no DOM access, shared by the app UI, the assistant's tools and the tests.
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
  // round(4.383, 2) = 4.38: worked on the decimal digits, so that round(1.005, 2) is 1.01
  function roundTo(x, n) {
    if (n === undefined) return Math.round(x); if (!Number.isInteger(n) || n < -15 || n > 15) throw new Error("round(x, n) needs a whole number of places, from -15 to 15"); if (!isFinite(x)) return x;
    const move = (v, k) => { const [m, e = "0"] = String(v).split("e"); return Number(m + "e" + (Number(e) + k)); }; return Math.sign(x) * move(Math.round(move(Math.abs(x), n)), -n);
  }
  const FUNCS = {
    sqrt: Math.sqrt, cbrt: Math.cbrt, abs: Math.abs, exp: Math.exp,
    ln: Math.log, log: Math.log10, log10: Math.log10, log2: Math.log2,
    floor: Math.floor, ceil: Math.ceil, round: roundTo,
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
    const deg = !!opts.degrees, ans = opts.ans, vars = opts.vars || {};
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
    // a number written against a name or bracket stays with it: 1/2pi is 1/(2pi), as in the scientific calculator
    function tied() { let v = unary(); while (startsOperand(peek())) v *= unary(); return v; }
    function term() {
      let v = tied();
      for (;;) {
        if (isOp(peek(), "*")) { next(); v *= tied(); }
        else if (isOp(peek(), "/")) { next(); const d = tied(); v /= d; }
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
        if (isOp(peek(), "%")) { next(); v /= 100; const n = peek(); if (n && (n.t === "num" || isOp(n, "("))) throw new Error("After % write an operator, such as 5%*3. % means per cent here, not a remainder"); }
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
        if (name in TRIG || name in ITRIG || name in FUNCS) {
          const a = args(), most = name === "min" || name === "max" ? Infinity : name === "round" ? 2 : 1, x = a[0]; if (a.length > most) throw new Error(`${name} takes ${most === 1 ? "one number" : "two numbers at most"}, not ${a.length}`);
          if (name in TRIG) return TRIG[name](deg ? x * Math.PI / 180 : x);
          if (name in ITRIG) { const r = ITRIG[name](x); return deg ? r * 180 / Math.PI : r; }
          return FUNCS[name](...a);
        }
        if (Object.prototype.hasOwnProperty.call(vars, name)) { const raw = vars[name], v = raw === "" || raw == null ? NaN : Number(raw); if (!Number.isFinite(v)) throw new Error(`Give a value for “${name}”`); return v; }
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
  /** The bytes of a text file as text: UTF-16 and UTF-8 by their mark, UTF-8 when it is valid, else the coding of older Windows files, in which µ and ° are one byte. */
  function decodeText(buf) {
    const u = new Uint8Array(buf); if (u[0] === 0xFF && u[1] === 0xFE) return new TextDecoder("utf-16le").decode(u); if (u[0] === 0xFE && u[1] === 0xFF) return new TextDecoder("utf-16be").decode(u);
    try { return new TextDecoder("utf-8", { fatal: true }).decode(u); } catch (e) { return new TextDecoder("windows-1252").decode(u); }
  }
  const SEP = /^\uFEFF?"?sep=(.)"?[^\S\r\n]*(\r\n?|\n)/i; // Excel's own first line: it names the separator and is no data
  const PAIR = /^[-+\u2212]?\d+,\d+$/;
  const pairLines = text => { const l = String(text || "").replace(/^\uFEFF/, "").split(/[\r\n]+/).map(x => x.trim()).filter(Boolean); return { head: l.length > 1 && !PAIR.test(l[0]) ? l[0] : "", body: l.length > 1 && !PAIR.test(l[0]) ? l.slice(1) : l }; };
  /** Every line is like 12,34: "one" number with a decimal comma, "two" numbers, "" when nobody can tell, null when it is not such a list. */
  function onePerLine(text) {
    if (SEP.test(String(text || ""))) return null;
    const { head, body } = pairLines(text); if (!body.length || !body.every(x => PAIR.test(x))) return null;
    if (head) return /[,;\t]/.test(head) ? "two" : "one";
    const p = body.map(x => x.split(",")); if (p.some(x => /^0\d/.test(x[1])) || (p.length > 1 && p.every(x => /^[-+\u2212]?0$/.test(x[0])))) return "one"; // 1,05 and 0,12 0,34
    return "";
  }
  /** The separator that cuts most lines into the same number of columns: a title above the table or a comma in a name says nothing. "" is one column. */
  function detectDelimiter(text) {
    text = String(text || ""); const sep = SEP.exec(text); if (sep) return sep[1] === " " ? "\t" : sep[1]; if (onePerLine(text) === "one") return "";
    let best = { d: ",", lines: 0, nums: 0, n: 0 };
    for (const d of ["\t", ";", ","]) {
      if (!text.includes(d)) continue; const rows = parseDelimited(text, d, true).slice(0, 500), by = {}; rows.forEach(r => { if (r.length > 1) by[r.length] = (by[r.length] || 0) + 1; });
      const width = +Object.keys(by).sort((x, y) => by[y] - by[x] || y - x)[0]; if (!width) continue;
      const cells = rows.filter(r => r.length === width).flat().filter(Boolean), nums = cells.filter(c => !isNaN(toNumber(c))).length / (cells.length || 1), n = text.split(d).length;
      if (by[width] > best.lines || (by[width] === best.lines && best.d !== "\t" && (nums > best.nums + 1e-9 || (Math.abs(nums - best.nums) < 1e-9 && n > best.n)))) best = { d, lines: by[width], nums, n };
    }
    return best.d;
  }
  function parseDelimited(text, delim, uneven) {
    text = String(text || "").replace(/^\uFEFF/, "");
    if (delim === undefined) delim = detectDelimiter(text); text = text.replace(SEP, "");
    let rows = [], row = [], cell = "", q = false, open = -1, tries = 0; const plain = new Set(); // quotes that are never closed stand for themselves
    for (let i = 0; i <= text.length; i++) {
      if (i === text.length) { if (q && tries++ < 50) { plain.add(open); rows = []; row = []; cell = ""; q = false; i = -1; continue; } break; }
      const ch = text[i];
      if (q) {
        if (ch === '"') { if (text[i + 1] === '"') { cell += '"'; i++; } else q = false; }
        else cell += ch;
      } else if (ch === '"' && cell.trim() === "" && !plain.has(i)) { q = true; open = i; cell = ""; }
      else if (ch === delim) { row.push(cell); cell = ""; }
      else if (ch === "\n" || ch === "\r") {
        if (ch === "\r" && text[i + 1] === "\n") i++;
        row.push(cell); rows.push(row); row = []; cell = "";
      } else cell += ch;
    }
    if (cell !== "" || row.length) { row.push(cell); rows.push(row); }
    const clean = rows.map(r => r.map(c => c.trim())).filter(r => r.some(c => c !== "")); if (uneven) return clean;
    const width = Math.max(0, ...clean.map(r => r.length));
    return clean.map(r => r.concat(Array(width - r.length).fill("")));
  }
  /* Numbers as people type them: 0.045 and 0,045, 1,234.5 and 1.234,5, 1 000. Only "1,234" can mean two things: then the
   * device's own language decides, unless the table around it settles it (settleCommas). */
  const COMMA = (() => { try { return new Intl.NumberFormat().formatToParts(1.5).some(p => p.type === "decimal" && p.value === ","); } catch (e) { return false; } })();
  function plainNumber(v, comma = COMMA) {
    let s = String(v ?? "").trim().replace(/\u2212/g, "-"); if (/^[-+]?\d{1,3}([ \u00a0\u2009\u202f]\d{3})+([.,]\d*)?$/.test(s)) s = s.replace(/[ \u00a0\u2009\u202f]/g, "");
    if (!s.includes(",")) return s;
    if (s.includes(".")) return s.lastIndexOf(".") > s.lastIndexOf(",") ? (/^[-+]?\d{1,3}(,\d{3})+\./.test(s) ? s.replace(/,/g, "") : s) : /^[-+]?\d{1,3}(\.\d{3})+,\d*([eE][-+]?\d+)?$/.test(s) ? s.replace(/\./g, "").replace(",", ".") : s;
    if (s.indexOf(",") !== s.lastIndexOf(",")) return /^[-+]?\d{1,3}(,\d{2,3})*,\d{3}$/.test(s) ? s.replace(/,/g, "") : s; // 1,234,567 and 12,34,567
    return !comma && /^[-+]?[1-9]\d{0,2},\d{3}(\D|$)/.test(s) ? s.replace(",", "") : s.replace(",", ".");
  }
  /** A typed number, all of it: null for an empty box, NaN when anything else stands there ("1:20", "500 uL", "45+3"). whole: digits only, so 1.200 and 6 0 are refused. */
  function readNumber(v, whole) {
    const t = String(v ?? "").trim(); if (!t) return null; if (whole) return /^\d{1,9}$/.test(t) ? +t : NaN;
    const q = plainNumber(t); return /^[-+]?(\d+\.?\d*|\.\d+)([eE][-+]?\d{1,3})?$/.test(q) ? Number(q) : NaN;
  }
  /** Rows where some number can only be a decimal comma (0,12 or 3,5) and none has a decimal point: every comma in them is a decimal one. */
  function settleCommas(rows) {
    let yes = false; const one = /^[-+\u2212]?\d*,\d+([eE][-+]?\d+)?$/;
    for (const r of rows) for (const v of r) { const s = String(v ?? "").trim(); if (/^[-+\u2212]?\d*\.\d+([eE][-+]?\d+)?$/.test(s)) return rows; if (one.test(s) && !/^[-+\u2212]?[1-9]\d{0,2},\d{3}$/.test(s)) yes = true; }
    return yes ? rows.map(r => r.map(v => (one.test(String(v ?? "").trim()) ? String(v).trim().replace(",", ".") : v))) : rows;
  }
  /** Cells from a file or the clipboard (text, or rows from Excel) with their commas settled: { rows }, or { ask } when two readings are possible.
   * ask: { cell, options: [[label, opt]] }; call again with that opt. opt.comma "dec" or "th", opt.one "one" or "two". */
  function readCells(src, opt = {}) {
    let rows = src, delim; const thousand = /^[-+\u2212]?[1-9]\d{0,2},\d{3}$/, dot = v => v.replace(",", ".");
    if (typeof src === "string") {
      const one = opt.one || onePerLine(src);
      if (one === "") { const c = pairLines(src).body[0], [x, y] = c.split(","); return { ask: { cell: c, options: [[`One number, ${x}.${y}`, { ...opt, one: "one", comma: "dec" }], ...(pairLines(src).body.every(l => thousand.test(l)) ? [[`One number, ${x + y}`, { ...opt, one: "one", comma: "th" }]] : []), [`Two columns, ${x} and ${y}`, { ...opt, one: "two" }]] } }; }
      delim = one === "one" ? "" : one === "two" ? "," : detectDelimiter(src); rows = parseDelimited(src, delim);
    }
    const cells = rows.flat().map(v => String(v ?? "").trim()), unsure = cells.find(v => thousand.test(v)); if (!unsure) return { rows: settleCommas(rows) };
    const point = cells.some(v => /^[-+\u2212]?\d*\.\d+([eE][-+]?\d+)?$/.test(v) || /^[-+\u2212]?\d{1,3}(,\d{3})+\.\d+$/.test(v) || /^[-+\u2212]?\d{1,3}(,\d{3}){2,}$/.test(v)), comma = cells.some(v => /^[-+\u2212]?\d*,\d+([eE][-+]?\d+)?$/.test(v) && !thousand.test(v));
    const how = opt.comma || (point && !comma ? "th" : !point && (comma || delim === ";") ? "dec" : "");
    if (!how) return { ask: { cell: unsure, options: [[dot(unsure), { ...opt, comma: "dec" }], [unsure.replace(",", ""), { ...opt, comma: "th" }]] } };
    return { rows: settleCommas(rows.map(r => r.map(v => { const t = String(v ?? "").trim(); return thousand.test(t) ? (how === "dec" ? dot(t) : t.replace(",", "")) : v; }))) };
  }
  function toNumber(v) {
    if (typeof v === "number") return isFinite(v) ? v : NaN;
    const s = plainNumber(v);
    if (!s || !/^[-+]?(\d+\.?\d*|\.\d+)([eE][-+]?\d+)?$/.test(s)) return NaN;
    return Number(s);
  }
  // Treat row 0 as a header unless it looks like data (mostly numeric where the column below is numeric).
  function looksLikeHeader(rows) {
    if (rows.length < 2) return false;
    const h = rows[0];
    const numericHeader = h.filter(c => !isNaN(toNumber(c))).length, sure = headerSure(rows); if (sure !== null) return sure;
    return numericHeader < Math.ceil(h.length / 2);
  }
  /** Is row 0 a row of names? true, false, or null when it could be either: "Strain 0 10 100" over rows of a strain and its readings, or a first row "WT 12.1 11.8" without names. */
  function headerSure(rows) {
    if (rows.length < 2) return false; const s = v => String(v ?? "").trim(), isN = v => !isNaN(toNumber(v)), h = rows[0].map(s), body = rows.slice(1, 40);
    const cols = h.map((_, i) => { const v = body.map(r => s(r[i])).filter(Boolean); return !v.length ? "" : v.filter(isN).length >= v.length * 0.8 ? "n" : "t"; }), nums = cols.map((t, i) => (t === "n" ? i : -1)).filter(i => i >= 0);
    if (!nums.length) return null; const numsUp = nums.filter(i => isN(h[i])), words = nums.filter(i => h[i] && !isN(h[i])); if (words.length && words.length >= numsUp.length) return true; if (!numsUp.length) return h.some(Boolean) ? true : null;
    const texts = cols.map((t, i) => (t === "t" ? i : -1)).filter(i => i >= 0); if (!texts.length) return words.length ? null : false; // all numbers, as the rows below
    if (texts.every(i => !h[i])) return true; // an empty corner over the names of the rows
    if (texts.some(i => /^(strains?|samples?|names?|time|conc(entration)?\b.*|doses?|groups?|genes?|ids?|wells?|type|treatments?|conditions?|cells?|cell lines?|labels?|compounds?|drugs?|mutants?|genotypes?|replicates?|days?|hours?|mouse|animals?|patients?|plasmids?|targets?)$/i.test(h[i]))) return true;
    const stem = v => v.toLowerCase().replace(/[\s_.#-]*\d+$/, ""); if (texts.some(i => body.some(r => s(r[i]) && (s(r[i]).toLowerCase() === h[i].toLowerCase() || (/\d$/.test(h[i]) && stem(s(r[i])) === stem(h[i])))))) return false; // the same name again, or S1 over S2
    return null;
  }
  function toDataset(rows, hasHeader) {
    const full = r => r.filter(c => String(c ?? "").trim()).length; let title = "";
    if (hasHeader === undefined) { while (rows.length > 2 && full(rows[0]) === 1 && rows[0][0] && full(rows[1]) > 1 && looksLikeHeader(rows.slice(1))) { title = title || rows[0][0]; rows = rows.slice(1); } hasHeader = looksLikeHeader(rows); } // a title above the column names
    const width = rows.length ? rows[0].length : 0;
    const columns = hasHeader ? rows[0].map((c, i) => c || `Column ${i + 1}`) : Array.from({ length: width }, (_, i) => `Column ${i + 1}`);
    return { columns: dedupeNames(columns), rows: hasHeader ? rows.slice(1) : rows, title };
  }
  function dedupeNames(names) {
    const seen = Object.create(null);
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
    const same = v.every(x => x === v[0]), mean = same ? v[0] : v.reduce((a, b) => a + b, 0) / n; // three times 0.1 has an SD of 0, not of 1e-17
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
    const flat = pts.every(p => p[1] === pts[0][1]); // no rise or fall to explain
    if (flat) return { slope: 0, intercept: pts[0][1], r2: 0, n };
    const r2 = (sxy * sxy) / (sxx * syy);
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
  const clean = v => v.map(x => (x === "" || x == null ? NaN : Number(x))).filter(x => Number.isFinite(x)); // an empty cell is not a 0
  function meanVar(v) { const n = v.length; if (v.every(x => x === v[0])) return { n, mean: v[0], var: n > 1 ? 0 : NaN }; const m = v.reduce((a, b) => a + b, 0) / n; return { n, mean: m, var: n > 1 ? v.reduce((a, b) => a + (b - m) ** 2, 0) / (n - 1) : NaN }; }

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
    for (let i = 0; i < Math.min(a.length, b.length); i++) { const [x, y] = [a[i], b[i]].map(q => (q === "" || q == null ? NaN : Number(q))); if (Number.isFinite(x) && Number.isFinite(y)) d.push(+(x - y).toPrecision(14)); }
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
    if (all.every(x => x === all[0])) throw new Error("All values are the same, so there is nothing to compare");
    let ssb = 0, ssw = 0;
    gs.forEach(g => { const m = meanVar(g.v).mean; ssb += g.v.length * (m - grand) ** 2; g.v.forEach(x => { ssw += (x - m) ** 2; }); });
    const df1 = k - 1, df2 = N - k, F = (ssb / df1) / (ssw / df2);
    if (ssw <= 1e-26 * all.reduce((a, x) => a + x * x, 0)) throw new Error("The values inside each group are all the same, so there is no spread to test against");
    return { test: "One-way ANOVA", F, df1, df2, p: fUpperP(F, df1, df2), etaSquared: ssb / (ssb + ssw), groups: gs.map(g => ({ label: g.label, n: g.v.length, mean: meanVar(g.v).mean })) };
  }
  /** Welch's ANOVA: one-way, for groups whose spread differs (Welch 1951). null when a group has fewer than 2 values or no spread. */
  function welchAnova(groups) {
    const gs = groups.map(g => meanVar(clean(g.values))).filter(g => g.n); if (gs.length < 2 || gs.some(g => g.n < 2 || !(g.var > 0))) return null;
    const k = gs.length, w = gs.map(g => g.n / g.var), W = w.reduce((a, b) => a + b, 0), m = gs.reduce((a, g, i) => a + w[i] * g.mean, 0) / W;
    const h = gs.reduce((a, g, i) => a + (1 - w[i] / W) ** 2 / (g.n - 1), 0), F = gs.reduce((a, g, i) => a + w[i] * (g.mean - m) ** 2, 0) / (k - 1) / (1 + 2 * (k - 2) / (k * k - 1) * h), df2 = (k * k - 1) / (3 * h);
    return { test: "Welch's ANOVA", F, df1: k - 1, df2, p: fUpperP(F, k - 1, df2), sdRatio: Math.sqrt(Math.max(...gs.map(g => g.var)) / Math.min(...gs.map(g => g.var))) };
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
    if (new Set(pts.map(p => p[0])).size < 3) return null;
    // worked out on x moved to its middle and scaled to about 1, so that 1e-9 M and 1e8 cells fit alike
    const x0 = pts.reduce((s, p) => s + p[0], 0) / pts.length, k0 = Math.max(...pts.map(p => Math.abs(p[0] - x0)));
    let S = [0, 0, 0, 0, 0], T = [0, 0, 0];
    pts.forEach(([X, y]) => { const x = (X - x0) / k0; for (let k = 0; k < 5; k++) S[k] += x ** k; for (let k = 0; k < 3; k++) T[k] += y * x ** k; });
    const M = [[S[0], S[1], S[2], T[0]], [S[1], S[2], S[3], T[1]], [S[2], S[3], S[4], T[2]]];
    for (let c = 0; c < 3; c++) { // Gauss-Jordan
      let piv = c; for (let r = c + 1; r < 3; r++) if (Math.abs(M[r][c]) > Math.abs(M[piv][c])) piv = r;
      [M[c], M[piv]] = [M[piv], M[c]]; if (Math.abs(M[c][c]) < 1e-15) return null;
      for (let r = 0; r < 3; r++) if (r !== c) { const f = M[r][c] / M[c][c]; for (let k = c; k < 4; k++) M[r][k] -= f * M[c][k]; }
    }
    const A = M[0][3] / M[0][0], B = M[1][3] / M[1][1], Q = M[2][3] / M[2][2], c = Q / (k0 * k0), b = B / k0 - 2 * c * x0, a = A - B * x0 / k0 + c * x0 * x0;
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
    let fit, invert, turn = null, both = () => null;
    if (model === "quadratic") {
      fit = quadFit(pts.map(p => p[0]), pts.map(p => p[1]));
      if (!fit) throw new Error("A quadratic curve needs at least 3 standards");
      // a curve that turns inside the standards gives some signals at two amounts
      { const { a, b, c } = fit, top = -b / (2 * c), span = xMax - xMin; if (c && Math.abs(c) * span >= 1e-9 * Math.abs(b) && top > xMin + 1e-9 * span && top < xMax - 1e-9 * span) { turn = top; both = y => { const d = b * b - 4 * c * (a - y); if (!(d >= 0)) return null; const r = [(-b + Math.sqrt(d)) / (2 * c), (-b - Math.sqrt(d)) / (2 * c)].sort((m, n) => m - n); return r[0] >= xMin && r[1] <= xMax && r[1] - r[0] > 0.02 * span ? r : null; }; } }
      invert = y => {
        const { a, b, c } = fit;
        if (Math.abs(c) * (xMax - xMin) < 1e-9 * Math.abs(b)) return (y - a) / b; // as good as straight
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
      const two = both(y); if (two) { const k = Number(dilution) || 1, f = v => String(+(v * k).toPrecision(4)); return { label: u.label, signal: y, conc: NaN, two: two.map(v => v * k), note: `this signal fits two amounts, ${f(two[0])} and ${f(two[1])}, because the curve turns at ${String(+turn.toPrecision(3))}: dilute and measure again` }; }
      const x = invert(y), conc = x * (Number(dilution) || 1);
      const outside = y < yMin || y > yMax;
      return { label: u.label, signal: y, conc, note: !isFinite(x) ? "no solution on this curve" : outside ? (y < yMin ? "below lowest standard: extrapolated" : "above highest standard: extrapolated, dilute and re-run") : "" };
    });
    return { model, fit, turn, range: { yMin, yMax, xMin, xMax }, results };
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
    if (Number(vals.c2) > Number(vals.c1) * (1 + 1e-9)) throw new Error(`c2 (${+Number(vals.c2).toPrecision(6)}) is higher than c1 (${+Number(vals.c1).toPrecision(6)}): diluting cannot raise a concentration. Check which one is the stock, and the units`);
    return { ...Object.fromEntries(Object.entries(vals).map(([k, v]) => [k, Number(v)])), solved: m, diluent: Number(vals.v2) - Number(vals.v1) };
  }
  function solveMolarity({ mw, mass_g, concentration_M, volume_L }) {
    if (!(Number(mw) > 0)) throw new Error("mw (g/mol) must be a positive number");
    const vals = { mass_g, concentration_M, volume_L }, missing = Object.keys(vals).filter(k => vals[k] === undefined || vals[k] === null || vals[k] === "");
    if (missing.length !== 1) throw new Error("Give exactly two of mass_g, concentration_M, volume_L");
    for (const k in vals) if (k !== missing[0] && !(Number(vals[k]) > 0 && isFinite(Number(vals[k])))) throw new Error(`${k} must be a positive number without a unit, not ${vals[k]}`);
    const W = Number(mw), m = Number(mass_g), c = Number(concentration_M), v = Number(volume_L);
    if (missing[0] === "mass_g") return { mass_g: c * v * W, solved: "mass_g" };
    if (missing[0] === "concentration_M") return { concentration_M: m / W / v, solved: "concentration_M" };
    return { volume_L: m / W / c, solved: "volume_L" };
  }


  /* ---------------- reference library: elements, formulas, sequences ---------------- */
  // Standard atomic weights (IUPAC, via the periodictable package). Elements with no stable isotope use the
  // mass number of the longest-lived isotope; NO_STD_WEIGHT marks them.
  const ELEMENTS = "H,Hydrogen,1.008;He,Helium,4.0026;Li,Lithium,6.94;Be,Beryllium,9.0122;B,Boron,10.81;C,Carbon,12.011;N,Nitrogen,14.007;O,Oxygen,15.999;F,Fluorine,18.9984;Ne,Neon,20.1797;Na,Sodium,22.9898;Mg,Magnesium,24.305;Al,Aluminum,26.9815;Si,Silicon,28.085;P,Phosphorus,30.9738;S,Sulfur,32.06;Cl,Chlorine,35.45;Ar,Argon,39.95;K,Potassium,39.0983;Ca,Calcium,40.078;Sc,Scandium,44.9559;Ti,Titanium,47.867;V,Vanadium,50.9415;Cr,Chromium,51.9961;Mn,Manganese,54.938;Fe,Iron,55.845;Co,Cobalt,58.9332;Ni,Nickel,58.6934;Cu,Copper,63.546;Zn,Zinc,65.38;Ga,Gallium,69.723;Ge,Germanium,72.63;As,Arsenic,74.9216;Se,Selenium,78.971;Br,Bromine,79.904;Kr,Krypton,83.798;Rb,Rubidium,85.4678;Sr,Strontium,87.62;Y,Yttrium,88.9058;Zr,Zirconium,91.224;Nb,Niobium,92.9064;Mo,Molybdenum,95.95;Tc,Technetium,98;Ru,Ruthenium,101.07;Rh,Rhodium,102.905;Pd,Palladium,106.42;Ag,Silver,107.868;Cd,Cadmium,112.414;In,Indium,114.818;Sn,Tin,118.71;Sb,Antimony,121.76;Te,Tellurium,127.6;I,Iodine,126.904;Xe,Xenon,131.293;Cs,Cesium,132.905;Ba,Barium,137.327;La,Lanthanum,138.905;Ce,Cerium,140.116;Pr,Praseodymium,140.908;Nd,Neodymium,144.242;Pm,Promethium,145;Sm,Samarium,150.36;Eu,Europium,151.964;Gd,Gadolinium,157.25;Tb,Terbium,158.925;Dy,Dysprosium,162.5;Ho,Holmium,164.93;Er,Erbium,167.259;Tm,Thulium,168.934;Yb,Ytterbium,173.045;Lu,Lutetium,174.967;Hf,Hafnium,178.486;Ta,Tantalum,180.948;W,Tungsten,183.84;Re,Rhenium,186.207;Os,Osmium,190.23;Ir,Iridium,192.217;Pt,Platinum,195.084;Au,Gold,196.967;Hg,Mercury,200.592;Tl,Thallium,204.38;Pb,Lead,207.2;Bi,Bismuth,208.98;Po,Polonium,209;At,Astatine,210;Rn,Radon,222;Fr,Francium,223;Ra,Radium,226;Ac,Actinium,227;Th,Thorium,232.038;Pa,Protactinium,231.036;U,Uranium,238.029;Np,Neptunium,237;Pu,Plutonium,244;Am,Americium,243;Cm,Curium,247;Bk,Berkelium,247;Cf,Californium,251;Es,Einsteinium,252;Fm,Fermium,257;Md,Mendelevium,258;No,Nobelium,259;Lr,Lawrencium,266;Rf,Rutherfordium,267;Db,Dubnium,268;Sg,Seaborgium,269;Bh,Bohrium,270;Hs,Hassium,277;Mt,Meitnerium,278;Ds,Darmstadtium,281;Rg,Roentgenium,282;Cn,Copernicium,285;Nh,Nihonium,286;Fl,Flerovium,289;Mc,Moscovium,290;Lv,Livermorium,293;Ts,Tennessine,294;Og,Oganesson,294".split(";").map((r, i) => { const [symbol, name, mass] = r.split(","); return { z: i + 1, symbol, name, mass: Number(mass) }; });
  const NO_STD_WEIGHT = new Set([43, 61, 84, 85, 86, 87, 88, 89, ...Array.from({ length: 26 }, (_, k) => 93 + k)]);
  const EL = Object.fromEntries(ELEMENTS.map(e => [e.symbol, e]));
  function elementCategory(z) {
    if ([1, 6, 7, 8, 15, 16, 34].includes(z)) return "nonmetal";
    if ([9, 17, 35, 53, 85, 117].includes(z)) return "halogen";
    if ([2, 10, 18, 36, 54, 86, 118].includes(z)) return "noble gas";
    if ([3, 11, 19, 37, 55, 87].includes(z)) return "alkali metal";
    if ([4, 12, 20, 38, 56, 88].includes(z)) return "alkaline earth";
    if ([5, 14, 32, 33, 51, 52].includes(z)) return "metalloid";
    if (z >= 57 && z <= 71) return "lanthanide";
    if (z >= 89 && z <= 103) return "actinide";
    if ((z >= 21 && z <= 30) || (z >= 39 && z <= 48) || (z >= 72 && z <= 80) || (z >= 104 && z <= 112)) return "transition metal";
    return "post-transition metal";
  }
  // Row (period) and column (group, 1-18) in the standard 18-column layout; La-Lu and Ac-Lr sit in rows 8 and 9.
  function elementPosition(z) {
    if (z >= 57 && z <= 71) return { row: 8, col: z - 57 + 3, period: 6 };
    if (z >= 89 && z <= 103) return { row: 9, col: z - 89 + 3, period: 7 };
    const starts = [1, 3, 11, 19, 37, 55, 87, 119];
    let period = 1; while (z >= starts[period]) period++;
    const k = z - starts[period - 1];
    const col = period === 1 ? (z === 1 ? 1 : 18) : period <= 3 ? (k < 2 ? k + 1 : k + 11) : period <= 5 ? k + 1 : (k < 2 ? k + 1 : k - 13);
    return { row: period, col, period };
  }
  // Molar mass from a formula: NaCl, Ca(OH)2, CuSO4·5H2O, CuSO4 5H2O, NH4+, SO42-, [Fe(CN)6]3-. The one reader for the whole app.
  // `note` says how it was read whenever that was not plain. What can be read two ways is refused with both readings.
  const SOLV = "(?:\\(H2O\\)\\d*|H2O|HCl|HBr|NH3|H2SO4|HNO3|C2H5OH|CH3OH)(?=$|[·.\\s])";
  function readCharge(t) {
    const pack = s => s.replace(/\s+/g, ""), sg = c => c.replace(/[^\d+-]/g, "");
    const twoWays = (a, b) => { throw new Error(`“${pack(t)}” can be read two ways. With a space it is clear: “${a}” or “${b}”.`); };
    let m = /\s*(\^\{?[\d+-]+\}?|\((?:\d*[+-]|[+-]\d)\))$/.exec(t) || /\s+(\d*[+-]|[+-]\d|[+-]{2,})$/.exec(t) || /([+-]\d|[+-]{2,})$/.exec(t) ;
    if (!m && (m = /\](\d*[+-])$/.exec(t))) return { body: t.slice(0, m.index + 1), charge: m[1] };
    if (m) return { body: t.slice(0, m.index), charge: sg(m[1]) };
    m = /(\d*)([+-])$/.exec(t); if (!m) return { body: t, charge: "" };
    const [, n, sign] = m, front = t.slice(0, m.index), els = new Set(front.match(/[A-Z][a-z]?/g) || []), last = (/([A-Z][a-z]?|[)\]])$/.exec(front) || [])[1] || "";
    if (!n) return { body: front, charge: sign };
    const count = { body: front + n, charge: sign }, split = { body: front + n.slice(0, -1), charge: n.slice(-1) + sign };
    if (els.size === 1 && !/[()[\]]/.test(front)) { // one element: Ca2+ is a charge, C60- a count
      if (n.length > 1 && /[01]$/.test(n)) return count;
      if (n.length > 1 || ["H", "C", "N", "O", "I"].includes(last)) twoWays(front + n + " " + sign, n.length > 1 ? split.body + " " + split.charge : front + " " + n + sign);
      return { body: front, charge: n + sign };
    }
    if (sign === "+" && (/^(V|Ti|Zr|Hf)O$/.test(front) && n === "2" || /[A-Z][a-z]?\d*OH$/.test(front) && /^[23]$/.test(n))) twoWays(count.body + " +", front + " " + n + "+"); // VO2+, FeOH2+: both exist
    if (n.length === 1) return count; // NH4+, NO3-
    if (+n <= 20 ? /[01]$/.test(n) : /[05-9]$/.test(n)) return count; // C12H21O11-
    if (+n <= 20 || last === "H" || last === "C") twoWays(count.body + " " + sign, split.body + " " + split.charge);
    return split; // SO42-, PO43-
  }
  function formulaMass(src) {
    const notes = [], typed = String(src || "").trim().replace(/[₀-₉]/g, d => String("₀₁₂₃₄₅₆₇₈₉".indexOf(d))).replace(/[−–—]/g, "-");
    let t = typed.replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹]*[⁺⁻]$/, c => " " + c.replace(/./g, d => { const i = "⁰¹²³⁴⁵⁶⁷⁸⁹".indexOf(d); return i < 0 ? (d === "⁺" ? "+" : "-") : i; }));
    const isotope = () => { throw new Error("Isotopes such as 13C or 18O are not supported. This uses the average atomic weights."); };
    if (/[⁰¹²³⁴⁵⁶⁷⁸⁹]/.test(t)) isotope();
    t = t.replace(/½/g, "0.5"); const ch = readCharge(t); t = ch.body.trim();
    if (!t) throw new Error("Type a formula, e.g. NaCl or CuSO4·5H2O");
    if (ch.charge) notes.push(`Read as ${t.replace(/\s+/g, "")} with charge ${ch.charge}. A charge does not change the mass.`);
    // the parts of a hydrate or salt: a dot, a star, an x before a number, or a space before a number
    const spaced = /[A-Za-z0-9)\]]\s+\d/.test(t);
    t = t.replace(/\s*[·•*⋅∙]\s*/g, "·").replace(/\s+\.\s+/g, "·").replace(/\s*[x×]\s*(?=\d+(?:\.\d+)?\s*\(?H2O)/g, "·").replace(/\.+$/, "");
    t = t.replace(new RegExp("(\\d)\\.(?=\\d*(?:\\.\\d+)?\\s*" + SOLV + ")", "g"), (m, d, at, all) => (/(?:^|[^\d.])0$|[.·\s]\d+$/.test(all.slice(0, at + 1)) ? m : d + "·"));
    t = t.replace(/\.(?=[A-Z([])/g, "·").replace(/([A-Za-z)\]])\.(?=\d)/g, "$1·");
    t = t.replace(/(\S)\s+(\d+(?:\.\d+)?)\s*(?=(\S*))/g, (m, a, n, rest) => {
      if (a === "·") return a + n;
      if (/^[A-Z][a-z]?$/.test(rest)) isotope();
      if (!new RegExp("^" + SOLV).test(rest)) throw new Error(`Put a dot or * before “${n}${rest}” if it is a second part, as in CuSO4*5H2O. Take the space out if it is not.`);
      return a + "·" + n;
    }).replace(/\s+/g, "");
    if (/^H21[78]O$/.test(t)) isotope();
    const parts = t.split("·"); let total = 0; const counts = {};
    if (spaced && parts.length > 1) notes.push("Read as " + t + ".");
    parts.forEach((part, at) => {
      const m = /^(\d+(?:\.\d+)?)?(.+)$/.exec(part); if (!m) throw new Error("Couldn't read “" + part + "”");
      const mult = m[1] ? Number(m[1]) : 1, body = m[2];
      if (m[1] && (/^[A-Z][a-z]?$/.test(body) || (at === 0 && mult >= 10 && body !== "H2O"))) isotope();
      if (m[1] && !(mult > 0)) throw new Error("A part cannot be taken 0 times");
      if (m[1] && at === 0) notes.push(`Counted as ${m[1]} × ${body}.`);
      if (/Ac/.test(body) && !/^Ac(2O3|(F|Cl|Br|I)3)?$/.test(body)) throw new Error("Ac is actinium here. For acetate write CH3COO, for example CH3COONa.");
      if (/[A-Za-z)\]]\d*[1-9]\.\d+[A-Z(]/.test(body)) notes.push("A point between two numbers was read as a decimal count. For a second part type * instead.");
      let i = 0;
      const num = () => { const nm = /^\d+(?:\.\d+)?/.exec(body.slice(i)); if (!nm) return 1; i += nm[0].length; if (!(Number(nm[0]) > 0)) throw new Error("A count cannot be 0. Did you mean the letter O?"); return Number(nm[0]); };
      const group = () => {
        const c = {};
        while (i < body.length) {
          const q = body[i];
          if (q === "(" || q === "[") { i++; const inner = group(); const close = body[i]; if (close !== ")" && close !== "]") throw new Error("Missing closing bracket"); i++; const n = num(); for (const k in inner) c[k] = (c[k] || 0) + inner[k] * n; }
          else if (q === ")" || q === "]") return c;
          else { const em = /^[A-Z][a-z]?/.exec(body.slice(i)); if (!em || !EL[em[0]]) throw new Error("Unknown element at “" + body.slice(i, i + 3) + "”. Symbols start with a capital letter."); i += em[0].length; const n = num(); c[em[0]] = (c[em[0]] || 0) + n; }
        }
        return c;
      };
      const c = group(); if (i < body.length) throw new Error("Unexpected “" + body[i] + "”");
      for (const k in c) { counts[k] = (counts[k] || 0) + c[k] * mult; total += EL[k].mass * c[k] * mult; }
      const cap = /CU|^NI(?=[A-Z])|^PB|^SN(?=[A-Z])|^SIO|^COSO|^CS(?=OH|Cl|F|Br|I)/.exec(body); // CUSO4 is a real formula of carbon and uranium
      if (cap) { const two = cap[0].slice(0, 2); notes.push(`${two} was read as ${two[0]} and ${two[1]}. For ${EL[two[0] + two[1].toLowerCase()].name.toLowerCase()} write ${two[0] + two[1].toLowerCase()}.`); }
    });
    return { mass: total, counts, note: notes.join(" ") };
  }
  const AA = {
    A: ["Ala", "Alanine", "nonpolar"], R: ["Arg", "Arginine", "basic"], N: ["Asn", "Asparagine", "polar"], D: ["Asp", "Aspartic acid", "acidic"],
    C: ["Cys", "Cysteine", "polar"], E: ["Glu", "Glutamic acid", "acidic"], Q: ["Gln", "Glutamine", "polar"], G: ["Gly", "Glycine", "nonpolar"],
    H: ["His", "Histidine", "basic"], I: ["Ile", "Isoleucine", "nonpolar"], L: ["Leu", "Leucine", "nonpolar"], K: ["Lys", "Lysine", "basic"],
    M: ["Met", "Methionine", "nonpolar"], F: ["Phe", "Phenylalanine", "aromatic"], P: ["Pro", "Proline", "nonpolar"], S: ["Ser", "Serine", "polar"],
    T: ["Thr", "Threonine", "polar"], W: ["Trp", "Tryptophan", "aromatic"], Y: ["Tyr", "Tyrosine", "aromatic"], V: ["Val", "Valine", "nonpolar"]
  };
  // Free amino acid average masses (Biopython IUPACData.protein_weights).
  const AA_MW = { A: 89.0932, C: 121.1582, D: 133.1027, E: 147.1293, F: 165.1891, G: 75.0666, H: 155.1546, I: 131.1729, K: 146.1876, L: 131.1729, M: 149.2113, N: 132.1179, P: 115.1305, Q: 146.1445, R: 174.201, S: 105.0926, T: 119.1192, V: 117.1463, W: 204.2252, Y: 181.1885 };
  // Kyte-Doolittle hydropathy and side-chain pKa (Lehninger) for the reference card.
  const AA_KD = { A: 1.8, R: -4.5, N: -3.5, D: -3.5, C: 2.5, E: -3.5, Q: -3.5, G: -0.4, H: -3.2, I: 4.5, L: 3.8, K: -3.9, M: 1.9, F: 2.8, P: -1.6, S: -0.8, T: -0.7, W: -0.9, Y: -1.3, V: 4.2 };
  const AA_PKR = { D: 3.65, E: 4.25, H: 6.0, C: 8.18, Y: 10.07, K: 10.53, R: 12.48 };
  const AA_PI = { A: 6.01, R: 10.76, N: 5.41, D: 2.77, C: 5.07, E: 3.22, Q: 5.65, G: 5.97, H: 7.59, I: 6.02, L: 5.98, K: 9.74, M: 5.74, F: 5.48, P: 6.48, S: 5.68, T: 5.87, W: 5.89, Y: 5.66, V: 5.97 };
  const BASES = "TCAG";
  const CODE = "FFLLSSSSYY**CC*WLLLLPPPPHHQQRRRRIIIMTTTTNNKKSSRRVVVVAAAADDEEGGGG";
  const CODONS = {}; let ci = 0;
  for (const a of BASES) for (const b of BASES) for (const c of BASES) CODONS[a + b + c] = CODE[ci++];
  // R, Y, S, W, K, M, B, D, H and V stand for two or three bases: they are kept as N, so that length and reading frame stay
  const cleanSeq = (s, alphabet) => String(s || "").replace(/^>.*$/gm, "").toUpperCase().replace(/U/g, alphabet === "dna" ? "T" : "U").replace(alphabet === "dna" ? /[RYSWKMBDHV]/g : /(?!)/g, "N").replace(alphabet === "dna" ? /[^ACGTN]/g : /[^A-Z]/g, "");
  const COMP = { A: "T", T: "A", G: "C", C: "G", N: "N" };
  const revComp = s => cleanSeq(s, "dna").split("").reverse().map(b => COMP[b]).join("");
  function translate(s, frame = 0) {
    const d = cleanSeq(s, "dna"); let out = "";
    for (let i = frame; i + 3 <= d.length; i += 3) out += CODONS[d.slice(i, i + 3)] || "X";
    return out;
  }
  const NN = { "AA/TT": [-7.9, -22.2], "AT/TA": [-7.2, -20.4], "TA/AT": [-7.2, -21.3], "CA/GT": [-8.5, -22.7], "GT/CA": [-8.4, -22.4], "CT/GA": [-7.8, -21.0], "GA/CT": [-8.2, -22.2], "CG/GC": [-10.6, -27.2], "GC/CG": [-9.8, -24.4], "GG/CC": [-8.0, -19.9] };
  // Nearest-neighbour Tm (Allawi & SantaLucia 1997 table, Na+ salt correction on ΔS), matching Biopython Tm_NN defaults.
  function tmNN(seq, { naMM = 50, primerNM = 25, mgMM = 0, dntpMM = 0 } = {}) {
    const s = cleanSeq(seq, "dna");
    if (s.length < 2 || /N/.test(s)) return NaN; // with an unknown base there is a range: tmRange
    const c = s.split("").map(b => COMP[b]).join("");
    let dh = 0, ds = 0;
    const ends = s[0] + s[s.length - 1], at = (ends.match(/[AT]/g) || []).length, gc = 2 - at;
    dh += 2.3 * at + 0.1 * gc; ds += 4.1 * at - 2.8 * gc;
    for (let i = 0; i < s.length - 1; i++) {
      const k = s.slice(i, i + 2) + "/" + c.slice(i, i + 2), r = k.split("").reverse().join("");
      const v = NN[k] || NN[r]; dh += v[0]; ds += v[1];
    }
    // free Mg2+ (dNTPs bind it one to one) counts as extra Na+: von Ahsen 2001, as in Biopython
    const mono = naMM + (mgMM > dntpMM ? 120 * Math.sqrt(mgMM - dntpMM) : 0);
    ds += 0.368 * (s.length - 1) * Math.log(mono / 1000);
    const self = s === revComp(s); if (self) ds -= 1.4; // a palindrome pairs with itself: symmetry term, and all of the strand counts
    const k = (self ? primerNM : primerNM - primerNM / 2) * 1e-9;
    return (1000 * dh) / (ds + 1.987 * Math.log(k)) - 273.15;
  }
  const IUPAC = { A: "A", C: "C", G: "G", T: "T", R: "AG", Y: "CT", S: "CG", W: "AT", K: "GT", M: "AC", B: "CGT", D: "AGT", H: "ACT", V: "ACG", N: "ACGT" };
  /** The lowest and the highest Tm among all the sequences that N, R, Y and the others can stand for (without the small term for palindromes). */
  function tmRange(codes, o = {}) {
    const s = String(codes || "").toUpperCase().replace(/U/g, "T").replace(/[^ACGTRYSWKMBDHVN]/g, ""), n = s.length; if (n < 2) return { lo: NaN, hi: NaN };
    if (!/[^ACGT]/.test(s)) { const t = tmNN(s, o); return { lo: t, hi: t }; }
    const { naMM = 50, primerNM = 25, mgMM = 0, dntpMM = 0 } = o, mono = naMM + (mgMM > dntpMM ? 120 * Math.sqrt(mgMM - dntpMM) : 0), salt = 0.368 * (n - 1) * Math.log(mono / 1000), k = 1.987 * Math.log(primerNM / 2 * 1e-9);
    const end = b => (/[AT]/.test(b) ? [2.3, 4.1] : [0.1, -2.8]), pair = (a, b) => { const q = a + b + "/" + COMP[a] + COMP[b]; return NN[q] || NN[q.split("").reverse().join("")]; };
    // a sequence melts at T or above when 1000 dH - T dS <= T k: the sum is smallest or largest along one path through the bases
    const best = (T, f) => { const g = v => 1000 * v[0] - T * v[1]; let at = {}; for (const a of IUPAC[s[0]]) at[a] = g(end(a)); for (let i = 1; i < n; i++) { const nx = {}; for (const b of IUPAC[s[i]]) nx[b] = f(...Object.keys(at).map(a => at[a] + g(pair(a, b)))); at = nx; } return f(...Object.keys(at).map(a => at[a] + g(end(a)))) - T * salt; };
    const find = f => { let lo = 150, hi = 420; for (let i = 0; i < 60; i++) { const m = (lo + hi) / 2; if (best(m, f) <= m * k) lo = m; else hi = m; } return lo - 273.15; };
    return { lo: find(Math.max), hi: find(Math.min) };
  }
  function dnaStats(seq) {
    const s = cleanSeq(seq, "dna"), n = s.length, cnt = { A: 0, C: 0, G: 0, T: 0, N: 0 };
    for (const b of s) cnt[b]++;
    const gc = n ? (cnt.G + cnt.C) / (n - cnt.N || 1) : NaN;
    // ssDNA MW (Biopython molecular_weight, linear single strand): sum of nucleotide weights − (n−1) × water.
    const W = { A: 331.2218, C: 307.1971, G: 347.2212, T: 322.2085 }, water = 18.0153; W.N = (W.A + W.C + W.G + W.T) / 4; // N counts as an average base
    let ss = 0; for (const b of "ACGTN") ss += W[b] * cnt[b];
    ss = n ? ss - (n - 1) * water : NaN;
    // The weights above carry a 5' phosphate (as after a restriction digest). Ordered primers end in 5'-OH: one HPO3 (79.98) lighter.
    const dd = n ? ss + W.A * cnt.T + W.T * cnt.A + W.C * cnt.G + W.G * cnt.C + W.N * cnt.N - (n - 1) * water : NaN;
    return { length: n, counts: cnt, gc, mwSingle: ss, mwOligo: ss - 79.9799, mwDouble: dd, tmWallace: 2 * (cnt.A + cnt.T) + 4 * (cnt.G + cnt.C) };
  }
  const PKPOS = { Nterm: 7.5, K: 10.0, R: 12.0, H: 5.98 }, PKNEG = { Cterm: 3.55, D: 4.05, E: 4.45, C: 9.0, Y: 10.0 };
  const PKN = { A: 7.59, M: 7.0, S: 6.93, P: 8.36, T: 6.82, V: 7.44, E: 7.7 }, PKC = { D: 4.55, E: 4.75 };
  function proteinStats(seq) {
    const s = cleanSeq(seq, "protein").replace(/\*/g, ""), n = s.length, cnt = {};
    for (const a of s) cnt[a] = (cnt[a] || 0) + 1;
    const unknown = Object.keys(cnt).filter(a => !AA_MW[a]);
    let mw = NaN, ext = [NaN, NaN], pi = NaN, charge7 = NaN;
    if (n && !unknown.length) {
      mw = s.split("").reduce((t, a) => t + AA_MW[a], 0) - (n - 1) * 18.0153;
      const W = cnt.W || 0, Y = cnt.Y || 0, C = cnt.C || 0;
      ext = [W * 5500 + Y * 1490, W * 5500 + Y * 1490 + Math.floor(C / 2) * 125];
      const pos = Object.assign({}, PKPOS), neg = Object.assign({}, PKNEG);
      if (PKN[s[0]]) pos.Nterm = PKN[s[0]];
      if (PKC[s[n - 1]]) neg.Cterm = PKC[s[n - 1]];
      const amt = k => (k === "Nterm" || k === "Cterm" ? 1 : cnt[k] || 0);
      const charge = pH => { let q = 0; for (const k in pos) q += amt(k) / (Math.pow(10, pH - pos[k]) + 1); for (const k in neg) q -= amt(k) / (Math.pow(10, neg[k] - pH) + 1); return q; };
      let lo = 0, hi = 14, pH = 7; // very acid proteins (pepsin) really are below 4
      while (hi - lo > 1e-9) { if (charge(pH) > 0) lo = pH; else hi = pH; pH = (lo + hi) / 2; }
      pi = pH; charge7 = charge(7);
    }
    return { length: n, counts: cnt, unknown, mw, ext280: ext, pi, chargeAt7: charge7 };
  }
  // Letters that cleanSeq had to leave out, so a tool can say so instead of quietly changing the sequence.
  function readSeq(raw, alphabet) {
    const text = String(raw || ""), recs = text.split(/^(?=>)/m).filter(r => r.trim()), first = recs[0] || "";
    const body = first.replace(/^>.*$/gm, ""), name = (/^>\s*(.*)$/m.exec(first) || [0, ""])[1].trim(), up = body.toUpperCase();
    const some = alphabet === "dna" ? up.match(/[RYSWKMBDHV]/g) || [] : []; // degenerate letters: read as N
    const bad = {}; for (const c of up.replace(/[\s\d*.\-]/g, "")) if (alphabet === "dna" ? !/[ACGTUNRYSWKMBDHV]/.test(c) : !/[A-Z]/.test(c)) bad[c] = (bad[c] || 0) + 1;
    return { seq: cleanSeq(body, alphabet), stops: alphabet === "dna" ? "" : up.replace(/[^A-Z*]/g, ""), name, records: recs.length, dropped: Object.keys(bad), droppedN: Object.values(bad).reduce((a, b) => a + b, 0), rna: alphabet === "dna" && /U/.test(up) && !/T/.test(up), mixed: alphabet === "dna" && /U/.test(up) && /T/.test(up),
      asN: [...new Set(some)], asNN: some.length, codes: alphabet === "dna" ? up.replace(/U/g, "T").replace(/[^ACGTNRYSWKMBDHV]/g, "") : "" };
  }
  /** Band sizes as typed: { sizes, bad }. "3 kb" is 3000 bp, "10,000" is ten thousand, "3000,2000,1000" is a list. unit: bp, nt, kb or kDa.
   *  A comma with three digits after it is a thousands comma only when the size could be one: 500,400 is two bands. bad: what could not be read. */
  function readSizes(text, unit = "bp", one = false) {
    const prot = /^k?da$/i.test(unit), out = [], bad = [], per = unit === "kb" ? 1e-3 : 1, most = prot ? 2000 : 60000 * per, t = String(text || "").replace(/[\u00a0\u202f]/g, " ").trim(); if (!t) return { sizes: [], bad };
    const factor = u => { u = (u || "").toLowerCase(); if (!u) return 1; if (prot) return u === "kda" || u === "k" ? 1 : u === "da" ? 1e-3 : NaN; return u === "kb" || u === "kbp" || u === "k" ? 1000 * per : u === "bp" || u === "nt" || u === "b" ? per : NaN; };
    const got = [], re = /(\d[\d.,]*\d|\d)\s*([a-zA-Z]+)?|[^\s,;]+/g; let m;
    while ((m = re.exec(t))) {
      if (!m[1]) { bad.push(m[0]); continue; } let n = m[1]; const f = factor(m[2]); if (!(f > 0)) { bad.push(m[0]); continue; }
      let list; const plain = n.replace(/,/g, "");
      if (/^[1-9]\d{0,2}(,\d{3})+(\.\d+)?$/.test(n) && +plain * f <= most) list = [plain]; else if (one && /^\d*,\d+$/.test(n)) list = [n.replace(",", ".")]; else if (m[2] && f > 1 && /^\d+,\d{1,2}$/.test(n)) { bad.push(m[0]); continue; } /* "1,5 kb": one and a half, or 1 and 5? */ else list = n.split(",");
      list.forEach((x, k) => { const v = Number(x); if (x === "" || !(v > 0) || !isFinite(v)) { bad.push(m[0]); return; } got.push({ v, f: k === list.length - 1 ? f : m[2] ? f : 1, u: k === list.length - 1 ? m[2] : m[2] || "" }); });
    }
    // "10, 8, 6 kb": the unit at the end belongs to all of them, when they are all that small
    const last = got[got.length - 1]; if (last && last.u && !prot && last.f > 1 && got.slice(0, -1).every(x => !x.u && x.v <= 100)) got.forEach(x => { x.f = last.f; });
    const sizes = [...new Set(got.map(x => +(x.v * x.f).toPrecision(8)))].sort((a, b) => b - a); return { sizes, bad: [...new Set(bad)] };
  }
  // Longest run of base pairs between two strands lying head to tail (a dimer), and the longest run that uses a 3' end.
  function dimerRun(a, b) {
    const x = cleanSeq(a, "dna"), y = cleanSeq(b, "dna").split("").reverse().join(""); let best = 0, end3 = 0;
    for (let sh = -(y.length - 1); sh < x.length; sh++) { let run = 0;
      for (let i = Math.max(0, sh); i < Math.min(x.length, sh + y.length); i++) { const ok = x[i] !== "N" && COMP[x[i]] === y[i - sh]; run = ok ? run + 1 : 0; if (run > best) best = run;
        if (ok && i === x.length - 1 && run > end3) end3 = run; if (ok && i - run + 1 === sh && run > end3) end3 = run; } }
    return { run: best, end3 };
  }
  // Longest stem the strand can fold into, with at least 3 bases in the loop.
  function hairpinStem(a) {
    const x = cleanSeq(a, "dna"), n = x.length; let best = 0;
    for (let i = 0; i < n; i++) for (let j = i + 4; j < n; j++) { let k = 0; while (j - k - (i + k) > 3 && x[i + k] !== "N" && COMP[x[i + k]] === x[j - k]) k++; if (k > best) best = k; }
    return best;
  }
  // Open reading frames, ATG to stop, in all six frames. start and end are positions on the strand you pasted, counted from 1.
  function findORFs(seq, minAA = 30) {
    const d = cleanSeq(seq, "dna"), n = d.length, out = [];
    [[d, 1], [revComp(d), -1]].forEach(([s, dir]) => { for (let f = 0; f < 3; f++) { let from = -1;
      for (let i = f; i + 3 <= n; i += 3) { const c = s.slice(i, i + 3); if (from < 0 && c === "ATG") from = i;
        else if (from >= 0 && CODONS[c] === "*") { const aa = (i - from) / 3; if (aa >= minAA) out.push({ frame: dir * (f + 1), start: dir > 0 ? from + 1 : n - from, end: dir > 0 ? i + 3 : n - i - 2, aa, protein: translate(s.slice(from, i)) }); from = -1; } }
      if (from >= 0) { const p = translate(s.slice(from)); if (p.length >= minAA) out.push({ frame: dir * (f + 1), start: dir > 0 ? from + 1 : n - from, end: dir > 0 ? from + p.length * 3 : n - from - p.length * 3 + 1, aa: p.length, protein: p, open: true }); } } });
    return out.sort((a, b) => b.aa - a.aa);
  }
  // Kyte-Doolittle: the average (GRAVY) and a sliding-window profile.
  function hydropathy(seq, win = 9) {
    const v = cleanSeq(seq, "protein").replace(/\*/g, "").split("").map(a => AA_KD[a]); if (!v.length || v.some(x => x == null)) return { gravy: NaN, profile: [] };
    const profile = []; for (let i = 0; i + win <= v.length; i++) { let t = 0; for (let k = 0; k < win; k++) t += v[i + k]; profile.push(t / win); }
    return { gravy: v.reduce((a, b) => a + b, 0) / v.length, profile };
  }
  // Colonies on one plate: n colonies, diluted df-fold, mL plated. pct: 95% counting error (Poisson, 1.96 / √n); limit: what one colony would mean.
  function cfu(n, df, mL) { return { cfu: n * df / mL, limit: df / mL, pct: n ? Math.max(1, Math.round(196 / Math.sqrt(n))) : null }; }
  // Gel band sizing: fit log10(size) vs migration distance through the ladder bands you measured.
  function bandSize(points, distance) {
    const pts = points.filter(p => Number.isFinite(p.distance) && p.size > 0);
    if (pts.length < 2) return null;
    const f = linearFit(pts.map(p => p.distance), pts.map(p => Math.log10(p.size)));
    if (!f) return null;
    const ds = pts.map(p => p.distance);
    return { size: Math.pow(10, f.slope * distance + f.intercept), r2: f.r2, n: f.n, outside: distance < Math.min(...ds) || distance > Math.max(...ds) };
  }
  // Variables of a custom equation: identifiers that aren't functions, constants or "ans".
  function equationVariables(src) {
    const seen = [];
    for (const tk of tokenize(src)) if (tk.t === "id" && !(tk.v in FUNCS) && !(tk.v in TRIG) && !(tk.v in ITRIG) && !(tk.v in CONSTANTS) && tk.v !== "ans" && !seen.includes(tk.v)) seen.push(tk.v);
    return seen;
  }

  /* ---------- the number pad of every tool ----------
     Number and power of ten are kept apart, so deleting one sign of 1.5e-7 can never leave 1.5. Only Done stores; a tap beside the pad,
     Esc and the phone's Back leave everything as it was. Done without a change writes nothing. */
  const UP = { "0": "⁰", "1": "¹", "2": "²", "3": "³", "4": "⁴", "5": "⁵", "6": "⁶", "7": "⁷", "8": "⁸", "9": "⁹", "-": "⁻" };
  const Pad = {
    open(val) { const t = val == null ? "" : String(val), i = t.toLowerCase().indexOf("e"); return { padTxt: i < 0 ? t : t.slice(0, i), expTxt: i < 0 ? "" : t.slice(i + 1).replace("+", ""), padFresh: t !== "", expFresh: i >= 0, expOn: false, padWas: t, padDirty: false }; },
    show(s) { return (s.padTxt || "0") + (s.expOn || s.expTxt ? " ×10" + String(s.expTxt || "").split("").map(c => UP[c] || c).join("") : ""); },
    exp(s) { return { expOn: !s.expOn, expTxt: s.expOn && s.expTxt === "-" ? "" : s.expTxt || "" }; },
    // ± flips the number; a digit after it starts a new negative one
    sign(s) { const t = s.padTxt || ""; return { padTxt: t[0] === "-" ? t.slice(1) : "-" + t, padFresh: s.padFresh === "neg" ? true : "neg", padDirty: true }; },
    key(s, k) {
      if (s.expOn) {
        const cur = s.expFresh && k !== "⌫" ? "" : s.expTxt || "", nv = k === "⌫" ? cur.slice(0, -1) : k === "." ? cur : k === "±" ? (cur[0] === "-" ? cur.slice(1) : "-" + cur) : cur + k;
        return nv.length > (nv[0] === "-" ? 3 : 2) ? null : { expTxt: nv, expFresh: false, padDirty: true };
      }
      if (k === "±") return null;
      const fresh = s.padFresh && k !== "⌫", cur = fresh ? (s.padFresh === "neg" ? "-" : "") : s.padTxt || "", sg = cur[0] === "-" ? "-" : "", n = cur.slice(sg.length);
      const nv = k === "⌫" ? cur.slice(0, -1) : k === "." ? (n.includes(".") ? cur : sg + (n || "0") + ".") : sg + (n === "0" ? "" : n) + k;
      return nv.length > 12 && nv.length > cur.length ? null : Object.assign({ padTxt: nv, padFresh: false, padDirty: true }, fresh && s.expFresh ? { expTxt: "", expFresh: false } : {});
    },
    done(s) {
      const m = s.padTxt === "-" ? "" : s.padTxt || "", e = s.expTxt || "", was = s.padWas == null ? "" : s.padWas;
      if (e === "-" || (s.expOn && !e)) return { bad: "Finish the power of ten, or tap ×10ⁿ again to leave it out" };
      if (!m) return e && !s.expFresh ? { bad: "Type the number in front of ×10" } : was === "" ? { skip: true } : { val: null };
      const v = Number(m + (e ? "e" + e : "")); if (!isFinite(v)) return { bad: "That is not a number yet" };
      return was !== "" && v === Number(was) ? { skip: true } : { val: v };
    },
    wire(v, c, tint, hap) {
      const s = c.state; v.expOn = s.expOn; v.expBg = s.expOn ? tint : "#FFFFFF"; v.padShow = Pad.show(s); v.padSelBg = s.padFresh ? tint : "transparent";
      v.toggleExp = () => { hap(6); c.setState(Pad.exp(c.state)); }; v.toggleSign = () => { hap(6); c.setState(Pad.sign(c.state)); };
      v.keys = ["1", "2", "3", "4", "5", "6", "7", "8", "9", s.expOn ? "±" : ".", "0", "⌫"].map(k => ({ label: k, aria: k === "⌫" ? "Delete" : k === "." ? "Decimal point" : k === "±" ? "Negative exponent" : k, press: () => { hap(5); const q = Pad.key(c.state, k); if (q) c.setState(q); else if (k !== "±") { hap(30); c.say(c.state.expOn ? "Two figures at most in the power of ten" : "12 characters at most. Use ×10ⁿ for longer numbers"); } } }));
      Pad.on = { c, hap };
      v.padDone = () => { const r = Pad.done(c.state); if (r.bad) { hap(30); c.say(r.bad); return; } hap(8); if (r.skip) c.setState({ pad: null }); else c.padWrite(c.state.pad, r.val); };
      v.padCancel = () => { const typed = c.state.padDirty; c.setState({ pad: null }); if (typed) c.say("Not changed. Tap Done to keep a number."); };
    }
  };
  /* With a computer keyboard: digits, point or comma, minus, e for ×10ⁿ, Backspace and Enter do what the pad's keys do. Without this, Enter pressed the last
     button that was clicked (5, then a click on 0, then Enter gave 500). */
  if (typeof document !== "undefined" && document.addEventListener) document.addEventListener("keydown", e => {
    const cur = root.BSBoards && root.BSBoards.current && root.BSBoards.current(); if (cur && cur.typed && !e.ctrlKey && !e.metaKey && !e.altKey && !e.isComposing) { const t = (e.composedPath && e.composedPath()[0]) || e.target; if (!/^(INPUT|TEXTAREA|SELECT)$/.test((t && t.tagName) || "") && cur.typed(e.key)) { e.preventDefault(); e.stopPropagation(); return; } }
    const p = Pad.on, c = p && p.c; if (!c || !c.state.pad || e.ctrlKey || e.metaKey || e.altKey || e.isComposing || (root.BSBoards && root.BSBoards.current && root.BSBoards.current() !== c)) return;
    const t = (e.composedPath && e.composedPath()[0]) || e.target; if (t && /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName || "")) return;
    const v = {}; Pad.wire(v, c, "", p.hap); const press = k => { const b = v.keys.find(x => x.label === k); if (b) b.press(); };
    if (/^[0-9]$/.test(e.key)) press(e.key); else if (e.key === "." || e.key === ",") press("."); else if (e.key === "Backspace" || e.key === "Delete") press("⌫"); else if (e.key === "-" && c.state.expOn) press("±");
    else if (e.key === "e" || e.key === "E") { if (!c.state.expOn) v.toggleExp(); } else if (e.key === "Enter") v.padDone(); else return;
    e.preventDefault(); e.stopPropagation();
  }, true);
  /* ---------- ticks that belong to an amount ----------
     A tick remembers the exact amount it was set for (a) and what it was made from (k). When either changes, the row is open again. */
  const Tick = {
    near: (a, b) => a === b || (typeof a === "number" && typeof b === "number" && Math.abs(a - b) <= 1e-9 * Math.max(Math.abs(a), Math.abs(b))),
    on(t, now) { if (!t) return false; if (t === true) return true; return !!now && !now.bad && t.k === now.k && Tick.near(t.a, now.a); }, // true: a tick from before 2.14
    was(t, now) { return t && t !== true && !Tick.on(t, now) ? "Amount changed: was " + t.t + " when ticked" : ""; },
    flip(done, id, now) { const d = Object.assign({}, done); if (Tick.on(d[id], now)) delete d[id]; else d[id] = { a: now.a, k: now.k, t: now.t }; return d; },
    stamp(done, nows) { Object.keys(done || {}).forEach(id => { if (done[id] === true && nows[id] && !nows[id].bad) done[id] = { a: nows[id].a, k: nows[id].k, t: nows[id].t }; }); }
  };
  root.BSPad = Pad; root.BSTick = Tick;
  /* ---------- how a converted or solved number is written (Unit converter, My equations) ----------
     Works on the digits of the number's text with 15 figures, never on a number read back: 0.15 at one decimal is 0.2, not 0.1. rnd: { mode: 'auto' | 'dp' | 'sf', n, keep }.
     auto: up to 10 figures (keep), end zeros cut. sf: n figures, end zeros kept (2.50). dp: n decimals; when nothing would be left, three figures in exponent form. */
  const supText = e => String(e).replace(/-/g, "⁻").replace(/\d/g, d => "⁰¹²³⁴⁵⁶⁷⁸⁹"[d]);
  function roundDigits(y, keep) { // figures (as text) and exponent of ten after rounding to `keep` figures; null when nothing is left
    const [m, x] = Math.abs(y).toExponential(14).split("e"), all = m.replace(".", ""); let e = Number(x);
    if (keep < 0) return null; if (keep >= 15) return { d: all, e };
    let d = all.slice(0, keep); if (all.charCodeAt(keep) >= 53) { let i = keep - 1, a = d.split(""); while (i >= 0 && a[i] === "9") a[i--] = "0"; if (i >= 0) a[i] = String(Number(a[i]) + 1); else { a.unshift("1"); e++; if (keep > 0) a.pop(); } d = a.join(""); }
    return d && /[1-9]/.test(d) ? { d, e } : null;
  }
  function showNumber(y, rnd) {
    if (y === null || y === undefined || !isFinite(y)) return "—";
    let mode = (rnd && rnd.mode) || "auto"; const n = rnd && rnd.n, dp = Math.max(0, Math.min(10, n || 0));
    if (y === 0) return mode === "dp" ? (0).toFixed(dp) : "0";
    if (mode === "dp" && Math.abs(y) >= 1e15) mode = "auto";
    const sign = y < 0 ? "-" : "", cut = t => t.replace(/0+$/, ""), power = (d, e) => sign + d[0] + (d.length > 1 ? "." + d.slice(1) : "") + "×10" + supText(e);
    const plain = (d, e) => e < 0 ? "0." + "0".repeat(-e - 1) + d : d.length > e + 1 ? d.slice(0, e + 1) + "." + d.slice(e + 1) : d + "0".repeat(e + 1 - d.length);
    if (mode === "dp") {
      const e0 = Number(Math.abs(y).toExponential(14).split("e")[1]), r = roundDigits(y, e0 + 1 + dp);
      if (!r) { const q = roundDigits(y, 3); return q.e >= -4 ? sign + plain(cut(q.d), q.e) : power(cut(q.d), q.e); }
      const t = plain(r.d, r.e), [w, f = ""] = t.split("."); return sign + w + (dp ? "." + (f + "0".repeat(dp)).slice(0, dp) : "");
    }
    const r = roundDigits(y, mode === "sf" ? Math.max(1, Math.min(10, n)) : (rnd && rnd.keep) || 10), d = mode === "sf" ? r.d : cut(r.d);
    return r.e >= 9 || r.e < -5 ? power(d, r.e) : sign + plain(d, r.e);
  }
  // the number behind such a text, and the text as a spreadsheet reads it (1.5×10⁻⁶ -> 1.5e-6)
  const plainShown = t => String(t).replace(/×10([⁰¹²³⁴⁵⁶⁷⁸⁹⁻]+)/, (a, g) => "e" + g.replace(/./g, ch => "0123456789-"["⁰¹²³⁴⁵⁶⁷⁸⁹⁻".indexOf(ch)]));
  // the next free number: after "Sample 1" and "Sample 3" comes "Sample 4", also when one was deleted or renamed
  function nextName(base, items) { const re = new RegExp("^" + base.replace(/[^\w ]/g, "\\$&") + " (\\d+)$"); return base + " " + (1 + Math.max(0, ...(items || []).map(x => { const m = re.exec(String((x && (x.name || x.title)) || "").trim()); return m ? Number(m[1]) : 0; }))); }
  // ---------- what a count can say ----------
  const logFact = (() => { const t = [0]; return n => { for (let i = t.length; i <= n; i++) t[i] = t[i - 1] + Math.log(i); return t[n]; }; })();
  const poisCdf = (k, m) => { let s = 0; for (let i = 0; i <= k; i++) s += Math.exp(i * Math.log(m) - m - logFact(i)); return Math.min(1, s); };
  const bisect = (f, a, b) => { for (let i = 0; i < 80; i++) { const m = (a + b) / 2; if (f(m)) a = m; else b = m; } return (a + b) / 2; };
  // 95% range of the expected number when k cells were counted, exact (Garwood): [low, high]
  function countRange(k) { return [k > 0 ? bisect(m => 1 - poisCdf(k - 1, m) < 0.025, 0, k) : 0, bisect(m => poisCdf(k, m) > 0.025, k, k + 10 + 6 * Math.sqrt(k + 1))]; }
  // chance of k or more (up) or k or fewer of n when the true share is p
  function binomTail(k, n, p, up) { if (p <= 0) return up ? (k <= 0 ? 1 : 0) : 1; if (p >= 1) return up ? 1 : k >= n ? 1 : 0; let s = 0; const a = up ? k : 0, b = up ? n : k; for (let i = Math.max(0, a); i <= Math.min(n, b); i++) s += Math.exp(logFact(n) - logFact(i) - logFact(n - i) + i * Math.log(p) + (n - i) * Math.log(1 - p)); return Math.min(1, s); }
  // copies a text and says so only when the device has really taken it
  function copyText(text, say, done) { const no = () => say("Could not copy. Select the text and copy it by hand."); try { navigator.clipboard.writeText(text).then(() => say(done), no); } catch (e) { no(); } }
  root.BenchCore = {
    showNumber, plainShown, copyText, roundTo, nextName, countRange, binomTail,
    evaluate, CONSTANTS, tokenize,
    detectDelimiter, parseDelimited, onePerLine, readCells, plainNumber, readNumber, settleCommas, toNumber, looksLikeHeader, headerSure, toDataset, toDelimited, dedupeNames,
    columnValues, isNumericColumn, describe, linearFit, groupMeans, autoChart,
    solveDilution, solveMolarity,
    betaInc, tTwoSidedP, fUpperP, tCritical, welchT, pairedT, anova1, welchAnova, pairwiseWelchHolm, quadFit, standardCurve,
    ELEMENTS, NO_STD_WEIGHT, elementCategory, elementPosition, formulaMass, AA, AA_MW, AA_KD, AA_PKR, AA_PI, CODONS,
    decodeText, cleanSeq, readSeq, readSizes, dimerRun, hairpinStem, findORFs, hydropathy, revComp, translate, tmNN, tmRange, dnaStats, proteinStats, bandSize, cfu, equationVariables
  };
})(typeof window !== "undefined" ? window : globalThis);
