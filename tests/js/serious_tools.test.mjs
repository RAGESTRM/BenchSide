import test from "node:test"; import assert from "node:assert/strict"; import fs from "node:fs"; import vm from "node:vm"; import { createRequire } from "node:module";
const require = createRequire(import.meta.url); ["core", "calc"].forEach(f => require("../../docs/js/" + f + ".js"));
const B = globalThis.BenchCalc, src = f => fs.readFileSync(new URL("../../docs/" + f, import.meta.url), "utf8");
const engine = (f, n) => { const s = src("js/" + f), b = vm.createContext({ console }); vm.runInContext(s.slice(0, s.indexOf("/* Fallbacks for the hooks")), b); return vm.runInContext("globalThis." + n, b); }, M = engine("photo-measure.js", "MeasureEngine"), G = engine("gel.js", "GelEngine");
test("CLC-1: a fixed number of places rounds the digits shown, half up", () => {
  const c = new B.Calc(), f = (e, o) => c.format(c.evaluate(e), { ...o, out: "dec" }).primary; for (const [e, d, w] of [["2.675", 2, "2.68"], ["1÷3", 2, "0.33"], ["0.995", 2, "1.00"], ["0.0004", 3, "4.000×10⁻⁴"], ["2.5", 0, "3"]]) assert.equal(f(e, { mode: "fix", digits: d }), w);
  assert.equal(f("2÷3", { mode: "sci", digits: 3 }), "6.67×10⁻¹"); assert.ok(src("js/calc-ui.js").includes('Object.assign({}, S.fmt, { out: "dec" })).primary'));
});
test("CLC-4: no slope where there is none, the right one elsewhere", () => {
  const c = new B.Calc(); for (const e of ["diff(1/x,0)", "diff(abs(x),0)", "diff(floor(x),2)", "diff(abs(x)+1000,0)", "diff2(abs(x),0)"]) assert.throws(() => c.evaluate(e), /not differentiable|ero/, e);
  const d = B.num.derivative, ok = (f, x, w) => assert.ok(Math.abs(d(f, x) - w) <= 1e-6 * Math.max(1, Math.abs(w)), [x, d(f, x), w].join());
  ok(Math.sqrt, 1, 0.5); ok(Math.abs, 3, 1); ok(x => x ** 3, 0, 0); ok(Math.log, 1e-3, 1e3); ok(Math.floor, 2.04, 0); ok(x => Math.sin(1000 * x), 0, 1000); ok(x => 1 / x, 1e-6, -1e12);
});
test("CLC-3, CLC-24: no statistics beside other data, no silent cut", () => { const s = src("js/calc-ui.js"); assert.ok(s.includes("= e.target.value; drop();")); assert.ok(!s.includes("rows.slice(0, 500)")); });
test("PHM-1: the ± of a line counts a screen point when that covers more than a pixel", () => {
  const p = M.newProject("a"); p.image = { w: 4000, h: 3000 }; M.moveRef(p, { x1: 0, y1: 0, x2: 2000, y2: 0, sa: 11, sb: 11 }); M.setLength(p, 100); const s = M.newShape("line", { x1: 0, y1: 0, x2: 400, y2: 0, sa: 11, sb: 1 }), u = M.uncertainty(p, s);
  assert.ok(Math.abs(u.ends - Math.hypot(11, 1) * 0.05) < 1e-9); assert.equal(u.coarse, 11); assert.ok(Math.abs(u.rel - Math.SQRT2 * 11 / 2000) < 1e-12); const o = M.newShape("line", { x1: 0, y1: 0, x2: 400, y2: 0 }); assert.ok(Math.abs(M.uncertainty(p, o).ends - Math.SQRT2 * 0.05) < 1e-9);
});
require("../../docs/js/assays.js"); const C = globalThis.BenchCore, A = globalThis.BenchAssays, load = require("./board.cjs");
test("DIG-1: a free place in a site takes every letter, and uncertain sites are named", () => {
  assert.equal(A.cuts("AAAAGCCNNNNNGGCTTTT", "BglI").length, 1); assert.equal(A.cuts("AAAGANTCTTT", "HinfI").length, 1); assert.equal(A.cuts("AAAAGCCARYSWGGCTTTT", "BglI").length, 1);
  assert.equal(A.cuts("AAAAGARTTCAAAA", "EcoRI").length, 0); assert.equal(A.maybe("AAAAGARTTCAAAA", "EcoRI").length, 1); assert.equal(A.maybe("AAAAGCGTTCAAAA", "EcoRI").length, 0); assert.equal(A.maybe("AAAAGAATTCAAAA", "EcoRI").length, 0);
  const gap = "ACGTTGCA".repeat(20) + "N".repeat(100) + "ACGTTGCA".repeat(20); assert.equal(A.ENZYMES.filter(e => A.cuts(gap, e).some(c => c.site > 150 && c.site < 250)).length, 0); assert.ok(A.survey(gap).filter(e => e.may).length < 30);
  let sd = 7; const rnd = () => (sd = sd * 16807 % 2147483647) / 2147483647, IU = { A: "A", C: "C", G: "G", T: "T", R: "AG", Y: "CT", S: "CG", W: "AT", K: "GT", M: "AC", N: "ACGT" }; // against trying out every base
  for (let i = 0; i < 1500; i++) { const e = A.ENZYMES[i % 96], q = "ACTG" + [...e.site].map(c => { const o = Object.keys(IU).filter(k => [...IU[k]].some(b => (IU[c] || "ACGT").includes(b))); return o[Math.floor(rnd() * o.length)]; }).join("") + "ACTGACTGACTGACTGACTGACTGACTGACTG";
    const all = [...e.site].every((c, k) => [...IU[q[4 + k]]].every(b => IU[c].includes(b))); assert.equal(A.cuts(q, e).some(c => c.site === 4 && c.strand === 1), all, e.name + " " + q); }
});
test("LAD-1: band sizes with kb and thousands commas", () => {
  const r = (t, u, o) => C.readSizes(t, u, o), s = (t, u, o) => JSON.stringify(r(t, u, o).sizes);
  assert.equal(s("3 kb, 2 kb, 1.5kb"), "[3000,2000,1500]"); assert.equal(s("10,000 8,000 6,000 500"), "[10000,8000,6000,500]"); assert.equal(s("3000,2000,1000,500"), "[3000,2000,1000,500]"); assert.equal(s("1000,500"), "[1000,500]"); assert.equal(s("500,400,300"), "[500,400,300]");
  assert.equal(s("1.5kb 1000bp 500bp"), "[1500,1000,500]"); assert.equal(s("10, 8, 6, 5 kb"), "[10000,8000,6000,5000]"); assert.equal(s("10,000, 8,000"), "[10000,8000]"); assert.equal(s("250,150,100,75", "kDa"), "[250,150,100,75]"); assert.equal(s("6500 Da 10 kDa", "kDa"), "[10,6.5]");
  assert.equal(r("3 kb abc").bad[0], "abc"); assert.equal(r("1,5 kb").bad.length, 1); assert.equal(r("10 kb", "kDa").bad.length, 1); assert.equal(s("1,200", "bp", true), "[1200]"); assert.equal(s("1,5", "kb", true), "[1.5]"); assert.equal(s("1,200", "kb", true), "[1.2]"); assert.equal(s("1500 bp", "kb", true), "[1.5]");
});
const seq = (tab, text, more) => { const { c } = load("Sequence"); c.state.tab = tab; c.state.seq = { primer: "", dna: "", protein: "", [tab]: text }; Object.assign(c.state, more || {}); return c; };
test("SEQ-1, SEQ-2: a stop ends the protein", () => {
  const c = seq("dna", "TAAGCTGCTTGGCATGAAACCTTAAGCT"); c.renderVals().trToProt(); assert.equal(c.state.tab, "dna");
  const d = seq("dna", "ATGGCTTGGTAAGCTGCT"); d.renderVals().trToProt(); assert.equal(d.state.tab, "protein"); assert.equal(d.state.seq.protein, "MAW");
  const p = seq("protein", "MKVW*LLAYK").renderVals(); assert.match(p.warn, /stop \(\*\) after 4 residues.*5 are left out/); assert.match(p.inCount, /^4 aa/); assert.equal(seq("protein", "MKVW*").renderVals().warn, "");
});
test("SEQ-3: the partner primer gets the same warnings", () => {
  const P = "ACGTTGCAAGCTTGCATGCC", v = m => seq("primer", P, { mate: m }).renderVals(); assert.ok(v("GGCATGCAAGCTTGCAACGA").mateOk); assert.ok(!v("MKWVTFISLLFLFSSAYS").mateOk); assert.match(v("MKWVTFISLLFLFSSAYS").mateWarn, /protein/); assert.ok(!v("NNNNNNNNNNNN").mateOk); assert.match(v("ACGTRACGTTGCAACGTAGC").mateWarn, /unknown bases, so its Tm is a range/); assert.doesNotMatch(v("ACGTRACGTTGCAACGTAGC").mateMsg, /good match/); assert.match(v("ACG").mateWarn, /Too short/); assert.equal(v("").mateWarn, "");
  for (const m of ["NNNNNNNNNNNN", "NNNNNNNNNNNNA", "MKWVTF"]) assert.doesNotMatch(JSON.stringify(v(m).mateTiles), /NaN/);
});
test("QPC-2, QPC-3: a Ct is never in the thousands, and an efficiency is read or refused", () => {
  const rows = []; [["c1", "ctl"], ["c2", "ctl"], ["t1", "trt"], ["t2", "trt"]].forEach(([s, g], i) => { rows.push({ sample: s, group: g, target: "IL6", ct: ["27,113", "27,213", "24,113", "24.213"][i] }, { sample: s, group: g, target: "GAPDH", ct: "18,100" }); });
  const r = eff => A.qpcr({ rows, refs: ["GAPDH"], control: "ctl", eff }), f = x => x.results.find(q => q.group === "trt" && q.target === "IL6").fold; assert.ok(Math.abs(f(r({})) - 8) < 1e-9);
  assert.ok(Math.abs(f(r({ IL6: "94%" })) - f(r({ IL6: "1.94" }))) < 1e-9); assert.ok(Math.abs(f(r({ IL6: "1,94" })) - f(r({ IL6: 1.94 }))) < 1e-9); assert.throws(() => r({ IL6: "1.94 (94%)" }), /cannot be read/); assert.doesNotThrow(() => r({ IL6: " " }));
  const hi = A.qpcr({ rows: rows.concat({ sample: "t2", group: "trt", target: "IL6", ct: "1,027.1" }), refs: ["GAPDH"], control: "ctl" }); assert.match(hi.warn.join(" "), /never above 60/); assert.ok(Math.abs(f(hi) - 8) < 1e-9);
});
test("TAB-2, TAB-5, ASS-2: no p without spread, no single answer where there are two, round with places", () => {
  assert.throws(() => C.anova1([[1, 1, 1], [2, 2, 2], [3, 3, 3]].map((v, i) => ({ label: "g" + i, values: v }))), /no spread/); assert.throws(() => C.anova1([[0.1, 0.1, 0.1], [0.3, 0.3, 0.3], [0.7, 0.7, 0.7]].map((v, i) => ({ label: "g" + i, values: v }))), /no spread/); assert.ok(C.anova1([[1, 1, 1], [2, 2, 2], [3, 3.1, 3]].map((v, i) => ({ label: "g" + i, values: v }))).p > 0);
  const X = [0, 1, 2, 3, 4, 5], q = C.standardCurve(X, X.map(x => 6 * x - x * x), [{ label: "a", signal: 8 }, { label: "b", signal: 4 }], "quadratic"); assert.ok(Math.abs(q.turn - 3) < 1e-6); assert.ok(Number.isNaN(q.results[0].conc)); assert.match(q.results[0].note, /two amounts, 2 and 4/); assert.ok(Math.abs(q.results[1].conc - (3 - Math.sqrt(5))) < 1e-6);
  const s = C.standardCurve([0, 1, 2, 3], [0, 5, 8, 9], [{ label: "a", signal: 8 }], "quadratic"); assert.equal(s.turn, null); assert.ok(Math.abs(s.results[0].conc - 2) < 1e-6);
  const e = x => C.evaluate(x); assert.equal(e("round(4.383, 2)"), 4.38); assert.equal(e("round(1.005, 2)"), 1.01); assert.equal(e("round(-2.345,2)"), -2.35); assert.equal(e("round(1234.5,-2)"), 1200); assert.equal(e("round(1e-7,2)"), 0); assert.equal(e("round(2.5)"), 3); assert.equal(e("max(1,2,3)"), 3); assert.throws(() => e("sqrt(4,2)"), /one number/); assert.throws(() => e("sin(1,2)"), /one number/);
});
test("TAB-15, TAB-16: names or data is read from the cells, and asked when both are possible", () => {
  const h = t => C.headerSure(t.split("\n").map(r => r.split(" ")));
  assert.equal(h("Strain 0 10 100\nWT 1 2 3\nA 1 2 4\nB 1 2 5"), true); assert.equal(h("WT 12.1 11.8\nMUT 9.1 8.8"), null); assert.equal(h("WT r1 12.1\nWT r2 11.8\nMUT r1 9.0\nMUT r2 9.3"), false); assert.equal(h("S1 2 3\nS2 3 4"), false); assert.equal(h("x y\n1 2\n2 3"), true); assert.equal(h("1 2\n2 3"), false); assert.equal(h("Conc A595\n0 0.1\n1 0.2"), true);
  assert.equal(C.toDataset([["Strain", "0", "10", "100"], ["WT", "1", "2", "3"], ["A", "1", "2", "4"]]).columns[1], "0");
});
const html = src("index.html"), cut = (a, b) => html.slice(html.indexOf(a), html.indexOf(b, html.indexOf(a)));
test("TAB-3: a signal with a decimal comma", () => {
  const f = vm.runInNewContext(cut("function parseUnknowns(", "function curveCalc(") + ";parseUnknowns"), g = (t, top) => f(t, top).map(x => x.label + "=" + x.signal).join("|");
  assert.equal(g("B, 0,415\nA,0,415\nC;0,2\nTube 1, rep 2, 0.4\nD\t1,5\n0,415\nE 0,3\nF, 0.5"), "B=0.415|A=0.415|C=0.2|Tube 1, rep 2=0.4|D=1.5|Sample 6=0.415|E=0.3|F=0.5"); assert.equal(g("S1, 1,234"), "S1=1.234"); assert.equal(g("S1, 1,234", 5000), "S1=1234"); assert.equal(g("A,1,2"), "A (mean of 1 and 2)=1.5");
});
test("ASS-4: an unknown table is an error, never another table", () => {
  const T = [{ id: "a", name: "First" }, { id: "b", name: "Second" }], f = vm.runInNewContext(cut("function findDataset(", "const ASSISTANT_TOOLS") + ";findDataset", { Store: { get: i => T.find(x => x.id === i), list: () => T }, state: { dataId: "b" }, String });
  assert.equal(f().id, "b"); assert.equal(f("a").id, "a"); assert.equal(f("first").id, "a"); assert.throws(() => f("nope"), /First \(a\), Second \(b\)/);
});
const exp = () => { const w = { BenchCore: C, BenchAssays: A, addEventListener() {} }, d = { addEventListener() {}, createElement: () => ({ style: {} }), head: { append() {}, appendChild() {} } }; vm.runInNewContext(src("js/exp.js").replace("  window.BSExp = {", "  window.__t = { gRun, gRead, kRun, unitIn, rRun, gBad };\n  window.BSExp = {"), { window: w, BenchCore: C, BenchAssays: A, document: d, Date, Math, console, setTimeout, setInterval() {}, getComputedStyle: () => ({ getPropertyValue: () => "" }) }); return w.__t; };
test("GRO-2, GRO-4, GRO-12: growth readings, boxes and blanks", () => {
  const t = exp(), od = [0.05, 0.1, 0.2, 0.4, 0.8, 1.234], rows = od.map((v, i) => [String(i), String(v)]), it = o => ({ heads: ["Time", "WT"], rows, unit: "h", blank: "", win: "5", lo: "", hi: "", ...o });
  const top = t.gRun(it({ rows: rows.map((r, i) => (i === 5 ? ["5", "1,234"] : r)) }))[0].fit.top; assert.ok(Math.abs(top - 1.234) < 1e-9, top);
  const n = t.gRun(it({ rows: [["0", "950"], ["1", "1,900"], ["2", "3,800"], ["3", "7,600"]] }))[0].fit; assert.ok(Math.abs(n.top - 7600) < 1e-6); assert.ok(Math.abs(n.mu - Math.LN2) < 1e-6);
  assert.throws(() => t.gRun(it({ blank: "0.05 OD" })), /0\.05 OD.*Blank OD/); assert.throws(() => t.gRun(it({ hi: "abc" })), /Highest OD/);
  const b = t.gRun(it({ heads: ["Time", "WT", "Blank 1", "Blank 2"], rows: od.map((v, i) => [String(i), String(0.02 * 2 ** i + 0.05), "0.04", "0.06"]) })); assert.equal(b.length, 1); assert.ok(Math.abs(b[0].fit.mu - Math.LN2) < 1e-6);
  assert.equal(t.gRun(it({ heads: ["Time", "Medium dose"] })).length, 1); const g = t.gRead("Time\tWT\n0\t0.5\n1,440\t1,234"); assert.ok(!g.ask); assert.equal(g.rows[1][1], "1.234");
});
test("KIN-5: the unit in the column name", () => {
  const { unitIn: u } = exp(), j = (...a) => JSON.stringify(u(...a)); assert.equal(j("Substrate (mM)"), '{"s":"mM"}'); assert.equal(j("[S] (μM)"), '{"s":"µM"}'); assert.equal(j("S, uM"), '{"s":"µM"}'); assert.equal(j("conc [mg/ml]"), '{"s":"mg/mL"}'); assert.equal(j("Substrate"), "null"); assert.match(j("Substrate (g/L)"), /other/); assert.equal(j("v (nM/min)", true), '{"v":"nM","t":"min"}'); assert.equal(j("Rate (µM s-1)", true), '{"v":"µM","t":"s"}'); assert.match(j("v (mol/kg/s)", true), /other/); assert.equal(j("Rate 1", true), "null");
});
test("RDR-2: a sample with wells above the range says so", () => {
  const t = exp(), p = A.plateReader("\t1\t2\t3\t4\t5\t6\nA\tOVER\t2.9\t3.1\t0.1\t0.1\t0.1\nB\tOVER\tOVER\t0.2\t0.1\t0.1\t0.1\nC\t0.1\t0.1\t0.1\t0.1\t0.1\t0.1\nD\t0.1\t0.1\t0.1\t0.1\t0.1\t0.1").plates[0];
  const R = t.rRun({ plates: [p], cur: 0, blanks: [], labels: { A1: "x", A2: "x", A3: "x", B1: "y", B2: "y", C1: "z" } }).rows, r = n => R.find(q => q.name === n); assert.equal(R.length, 3); assert.match(r("x").note, /1 of 3 above.*too low/); assert.equal(r("y").v.length, 0); assert.match(r("y").note, /2 of 2 above/); assert.equal(r("z").note, "");
});
test("IMP-4: a column of percentages", () => {
  const w = {}; vm.runInNewContext(src("js/xlsx-read.js"), { window: w, Date, Math, String, Number }); const P = (rows, l) => { const said = []; w.BSXlsx.percent(rows, new Set(l), said); return [JSON.stringify(rows), said.length]; };
  assert.deepEqual(P([["n", "Viab"], ["a", "0.98"], ["b", "0.05"]], ["1,1", "2,1"]), ['[["n","Viab (%)"],["a","98"],["b","5"]]', 0]); assert.deepEqual(P([["Viab %"], ["0.98"]], ["1,0"]), ['[["Viab %"],["98"]]', 0]); const m = P([["v"], ["0.98"], ["12"]], ["1,0"]); assert.equal(m[1], 1); assert.ok(m[0].includes('"0.98"')); assert.equal(w.BSXlsx.isPct('0.0"%"'), false); assert.equal(w.BSXlsx.isPct("0.00%"), true);
});
/* ---- chunk 27 ---- */
test("CLC-5, 8, 9, 10, 12, 13, 21: the calculator's engine", () => {
  const c = new B.Calc(), p = s => { const r = c.run(s); return r.ok ? r.display.primary : r.message; }, near = (s, x, t = 1e-9) => assert.ok(Math.abs(Number(globalThis.BenchCalc.core ? c.evaluate(s).n !== undefined ? Number(c.evaluate(s).n) / Number(c.evaluate(s).d) : c.evaluate(s) : c.evaluate(s)) - x) <= t * Math.abs(x), s);
  assert.equal(p("pi*10!"), "11400211.4213"); assert.equal(p("sqrt(8)"), "2√2"); assert.equal(p("pi/6"), "π/6"); assert.equal(p("sin(60)"), "√3/2"); assert.equal(p("normrange(8,9)"), "6.21983198587×10⁻¹⁶"); assert.equal(p("angle([1,2,3],[1,2,3])"), "0");
  assert.equal(c.format(c.evaluate("sqrt(2)*1000"), { mode: "fix", digits: 9, out: "dec" }).primary, "1414.213562373"); assert.equal(c.format(c.evaluate("2^60"), { mode: "fix", digits: 0, out: "dec" }).primary, "1152921504606846976");
  c.angle = "rad"; c._cache.clear(); assert.equal(p("lim(1E-9*(x+1),x,0)"), "1×10⁻⁹"); assert.match(p("lim((e^x-1-x)/x^2,x,0)"), /^0\.5/); assert.match(p("lim((1-cos(x))/x^2,x,0)"), /^0\.5/); assert.equal(p("lim(x*sin(1/x),x,0)"), "0"); assert.match(p("lim(abs(x)/x,x,0)"), /differ/); near("lim((x-sin(x))/x^3,x,0)", 1 / 6, 1e-6);
  const d = new B.Calc(); d.baseN = true; assert.equal(d.run("7/2").display.primary, "3"); assert.match(d.run("2147483647+1").message, /32-bit/); d.base = 16; d._cache.clear(); assert.equal(d.run("FFFFFFFF").base.dec, "−1");
});
test("EQN-7, 9, 11, 12, 13 and AMI-1", () => {
  const load = require("./board.cjs"), { X, c } = load("Equation"), ev = (e, v) => X.eqEval(X.eqParse(e).ast, v); assert.equal(ev("√x+1", { x: 9 }), 4); assert.equal(ev("√16", {}), 4); assert.equal(ev("√(x+7)", { x: 9 }), 4); assert.equal(ev("2√x^2", { x: 9 }), 18); assert.deepEqual([...X.eqParse("sqrtx + 1").vars], ["sqrtx"]); assert.match(X.eqParse("√sin(x)").err, /brackets/);
  const it = X.blank("N"); it.expr = "A / (e * c * constructor)"; it.values = { A: "1", c: "2" }; c.state.items = [it]; c.state.cur = it.id; c.state.screen = "count"; let said = ""; c.say = m => { said = m; }; const row = k => c.renderVals().vrows.find(r => r.name === k); assert.equal(row("constructor").val, "—"); row("constructor").lock(); assert.equal(row("constructor").locked, true); row("constructor").lock(); assert.equal(row("constructor").locked, false);
  c.item().values.constructor = "5"; assert.match(c.renderVals().note, /eps/); c.item().locks.A = true; c.renderVals().finds.find(f => f.label === "A").pick(); assert.match(said, /locked/); c.item().locks = {}; c.item().target = "99"; c.renderVals().finds.find(f => f.label === "A").pick(); assert.notEqual(c.item().target, "99");
  const a = load("Amino").c, n = q => { a.state.q = q; return a.renderVals().groups.reduce((t, g) => t + g.rows.length, 0); }; assert.equal(n("charged"), 5); assert.equal(n("uncharged") > 3, true); assert.equal(n("lys"), 1); assert.equal(n("sulfur"), 2);
});
test("PHM-2, 3, 7: corners stay, steps follow the last digit, a wrong unit can be put right", () => {
  const sq = k => { const p = []; for (const [x, y, dx, dy] of [[0, 0, 1, 0], [100, 0, 0, 1], [100, 100, -1, 0], [0, 100, 0, -1]]) for (let i = 0; i < k; i++) p.push([x + dx * 100 * i / k, y + dy * 100 * i / k]); return p; };
  for (const k of [6, 20, 60]) { const o = M.smooth(sq(k), 1.5); assert.ok(Math.abs(M.polyArea(o) - 1e4) < 30, k + " " + M.polyArea(o)); assert.ok(Math.abs(M.polyPerimeter(o) - 400) < 2, k + " " + M.polyPerimeter(o)); }
  let seed = 7; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647 - .5, c = []; for (let i = 0; i < 300; i++) { const a = i / 300 * 2 * Math.PI; c.push([(150 + rnd() * 1.5) * Math.cos(a), (150 + rnd() * 1.5) * Math.sin(a)]); } const o = M.smooth(c, 1.5); assert.ok(Math.abs(M.polyArea(o) / (Math.PI * 22500) - 1) < .006); assert.ok(Math.abs(M.polyPerimeter(o) / (300 * Math.PI) - 1) < .02, String(M.polyPerimeter(o) / (300 * Math.PI)));
  assert.equal(M.step(102.9, -1), 102.8); assert.equal(M.step(1.05, -1), 1.04); assert.equal(M.step(25.4, 1), 25.5); assert.equal(M.step(0.00012, 1), 0.00013);
});
/* ---- chunk 29 ---- */
test("SEQ-4 to 8: a range for unknown bases, degenerate letters stay, T with U is named", () => {
  const C = globalThis.BenchCore, o = { naMM: 50, mgMM: 1.5, dntpMM: .8, primerNM: 250 }, I = { N: "ACGT", R: "AG", Y: "CT" }, s = "ACGNTTRCAGGCTYACGT"; let L = [""]; for (const c of s) L = L.flatMap(p => [...(I[c] || c)].map(x => p + x)); const T = L.map(x => C.tmNN(x, o)), q = C.tmRange(s, o); assert.ok(Math.abs(q.lo - Math.min(...T)) < 1e-6 && Math.abs(q.hi - Math.max(...T)) < 1e-6); assert.ok(Number.isNaN(C.tmNN("ACGNTTTT")));
  const v = seq("primer", s).renderVals(); assert.match(v.tm, /^\d+\.\d–\d+\.\d$/); assert.match(v.warn, /R, Y stand for more than one base/); assert.match(v.inCount, /^18/); assert.match(seq("dna", "ACGUTACG").renderVals().warn, /both T and U/); assert.match(seq("dna", "MKWVTFISLLFLFSSAYS").renderVals().warn, /protein/); assert.doesNotMatch(seq("primer", "GGNRYWSKMACGTACGT").renderVals().warn, /protein/); assert.match(seq("primer", "ACGTTGCAAGCTTGCATGCC").renderVals().tm, /^\d+\.\d$/);
});
test("DIG-5, 6, LAD-2, 3, GEL-4, 6: ends that cannot meet, N in a site, fits of two bands", () => {
  require("../../docs/js/assays.js"); const A = globalThis.BenchAssays; assert.equal(A.compatible("AccI", "MseI"), false); assert.equal(A.compatible("EcoRI", "MfeI"), true); assert.equal(A.compatible("BsaI", "EcoRI"), null); assert.equal(A.compatible("EcoRI", "BamHI"), false); assert.equal(A.maybe("TTTTGANTTCTTTT", "EcoRI").length, 1);
  const { c, X } = require("./board.cjs")("Ladders"), set = d => { const cur = c.renderVals && c.state; return d; }; assert.ok(src("../design/Ladders.dc.html").includes("fit.r2 < 0.98")); set(0); assert.ok(X.bandFit([{ s: 1000, d: 10 }, { s: 500, d: 20 }]).n === 2);
  assert.ok(src("js/gel.js").includes("on > 2 && f.r2 < 0.98"));
});
/* ---- chunk 30 ---- */
test("QPC-5, KIN-1, 3, 6: what is missing is named, a Km has no limit below 0, falling rates and a blank are told", () => {
  require("../../docs/js/assays.js"); const A = globalThis.BenchAssays, rows = []; for (const [s, g] of [["C1", "Ctrl"], ["C2", "Ctrl"], ["D1", "Drug"], ["D2", "Drug"]]) for (const t of ["R1", "R2", "X"]) if (!(g === "Drug" && t === "R2")) rows.push({ sample: s, group: g, target: t, ct: 20 + t.length });
  const q = A.qpcr({ rows, refs: ["R1", "R2"], control: "Ctrl" }); assert.ok(q.warn.some(w => /D1, D2: no Ct for R2, so these samples are left out\. That leaves nothing of Drug/.test(w)), q.warn.join("|")); assert.ok(!A.qpcr({ rows, refs: ["R1"], control: "Ctrl" }).warn.some(w => /left out/.test(w)));
  const S = [10, 10, 20, 20, 40, 40, 80, 80], V = [8, 9.1, 9.6, 8.7, 9.1, 10.2, 10.3, 9.5], k = A.michaelis(S, V); assert.ok(k.profile && Math.abs(k.ciKm[0] - .065) < .01 && Math.abs(k.ciKm[1] - 4.14) < .05, k.ciKm.join()); assert.throws(() => A.michaelis([1, 2, 4, 8, 16], [50, 40, 30, 22, 15]), /fall as the substrate rises/); assert.throws(() => A.michaelis([1, 2, 4, 8, 16], [50, 50, 50, 50, 50]), /already at their maximum/);
  const s = [0, 5, 10, 20, 40, 80, 160], b = A.michaelis(s, s.map(x => 20 + 100 * x / (60 + x))); assert.ok(b.warn.some(w => /Without substrate the rate is 20/.test(w)), b.warn.join("|")); const z = A.michaelis(s, s.map(x => 100 * x / (60 + x))); assert.ok(!z.warn.some(w => /Without/.test(w)) && !z.profile && Math.abs(z.Km - 60) < 1e-4);
});
test("TAB-13, 18: names with a number, repeats of an unknown, a p beside 0.05", () => {
  const s = src("index.html"), cut = (a, b) => s.slice(s.indexOf(a), s.indexOf(b, s.indexOf(a))), f = vm.runInNewContext(cut("function parseUnknowns(", "function curveCalc(") + ";parseUnknowns"), g = (t, top) => f(t, top).map(x => x.label + "=" + x.signal).join("|");
  assert.equal(g("Tube 1, rep 2, 0.415"), "Tube 1, rep 2=0.415"); assert.equal(g("S2\t0.20\t0.40"), "S2 (mean of 0.20 and 0.40)=0.3"); assert.equal(g("S2 0.20 0.40"), "S2 (mean of 0.20 and 0.40)=0.3"); assert.equal(g("Lysate 2 0.231"), "Lysate 2=0.231"); assert.equal(g("S2; 0,20; 0,40"), "S2 (mean of 0.20 and 0.40)=0.3"); assert.equal(g("A, 1200, 1300", 2000), "A (mean of 1200 and 1300)=1250"); assert.equal(g("0.5"), "Sample 1=0.5"); assert.equal(g("1, 0.415"), "1=0.415"); assert.equal(g("A, OVER"), "A=OVER");
  const p = vm.runInNewContext(cut("const fmtP", "\n").replace("const fmtP =", "(").replace(/ \/\/.*$/, "").replace(/;\s*$/, ")")); assert.equal(p(.04996), "0.04996"); assert.equal(p(.0312), "0.0312"); assert.equal(p(.05001), "0.0500"); assert.equal(p(1e-6), "< 0.0001");
});
test("ASS-5, 12: no dilution upwards, no amounts at or below zero", () => {
  assert.throws(() => C.solveDilution({ c1: 1, c2: 5, v2: 10 }), /higher than c1/); assert.throws(() => C.solveDilution({ c1: 10, v1: 20, v2: 5 }), /higher than c1/); assert.equal(C.solveDilution({ c1: 10, c2: 1, v2: 100 }).v1, 10); assert.equal(C.solveDilution({ c1: 10, c2: 10, v2: 100 }).v1, 100);
  for (const v of [-0.5, 0, "0.5 M"]) assert.throws(() => C.solveMolarity({ mw: 58.44, concentration_M: v, volume_L: 1 }), /positive number/); assert.ok(Math.abs(C.solveMolarity({ mw: 58.44, concentration_M: 0.5, volume_L: 1 }).mass_g - 29.22) < 1e-9);
});
test("ASS-6: % is per cent, never a remainder", () => {
  for (const e of ["5%3", "5%(3)"]) assert.throws(() => C.evaluate(e), /per cent/); for (const [e, w] of [["200+10%", 200.1], ["5%*3", 0.15], ["2pi", 2 * Math.PI], ["(3+2)%", 0.05]]) assert.ok(Math.abs(C.evaluate(e) - w) < 1e-12, e);
});
test("ASS-7 to 11: the assistant's tools say what they left out", () => {
  const s = src("index.html"); assert.ok(s.includes("dilution: a.dilution_factor ?? 1,")); assert.ok(s.includes("not_calculated")); assert.ok(s.includes("tm_rule:")); assert.ok(s.includes("The same column is chosen twice")); assert.ok(s.includes("compares exactly two columns"));
  const at = s.indexOf("run: ({ expression, expressions, degrees }) =>"), code = s.slice(at + 5, s.indexOf("{ name: \"dilution\"", at)).trim().replace(/\},\s*$/, ""), run = vm.runInNewContext("(" + code + ")", { BenchCore: C, Number, Array, Error, String });
  for (const e of ["1/0", "171!", "150 mM"]) assert.throws(() => run({ expression: e }), undefined, e); const r = run({ expressions: Array(23).fill("1/0").concat() }); assert.equal(r.results.length, 20); assert.ok(r.results[0].error); assert.match(r.not_calculated, /^3 /); assert.equal(run({ expression: "2+2" }).result, 4);
});
test("IMP-6: files saved by older Windows programs keep µ, ° and ±", () => {
  const t = "a (µM),T (°C),±\n1,2,3", w = Uint8Array.from([...t].map(c => c.charCodeAt(0))); assert.equal(C.decodeText(w.buffer), t); assert.equal(C.decodeText(new TextEncoder().encode(t)), t);
  const u = new Uint16Array([0xFEFF, ...[...t].map(c => c.charCodeAt(0))]); assert.equal(C.decodeText(u.buffer), t);
});
test("IMP-9: sep= line, spaces before quotes, quotes that are never closed", () => {
  const r = t => JSON.stringify(C.parseDelimited(t)); assert.equal(r("sep=;\r\na;b\r\n1,5;2"), '[["a","b"],["1,5","2"]]'); assert.equal(r('sep=,\na,b\n"1;2",3'), '[["a","b"],["1;2","3"]]'); assert.equal(r('a, "b,c",d\n1,"2,3",4'), '[["a","b,c","d"],["1","2,3","4"]]');
  assert.equal(r('name,v\n"lone,1\nB,2\nC,3'), '[["name","v"],["\\"lone","1"],["B","2"],["C","3"]]'); assert.equal(r('a,b\n"x\ny",2'), '[["a","b"],["x\\ny","2"]]'); assert.equal(r("id,x\n00039,1"), '[["id","x"],["00039","1"]]');
});
test("an empty protein is no asparagine", () => { assert.equal(C.cleanSeq("", "protein"), ""); assert.equal(C.proteinStats("").length, 0); assert.equal(C.cleanSeq("mkw*", "protein"), "MKW"); assert.equal(C.cleanSeq("acryn", "dna"), "ACNNN"); });
test("fewer samples: the answer to the question is carried out, not asked again", () => {
  const { c } = load("Protocols"), now = Date.now(); c.state.items = []; c.state.screen = "list"; c.renderVals().makeExample(); c.state.sampDraft = 3; c.renderVals().startRun(); const id = c.item().nodes[0].items[0].id;
  c.state.clocks = { [id + "#0"]: { acc: 0, t0: now, run: true, ms: 9e5, label: "A" }, [id + "#2"]: { acc: 0, t0: now, run: true, ms: 9e5, label: "C" } }; c.setState({ sampDraft: 1 }); c.renderVals().startRun(); assert.match(c.state.dlg.title, /running timer/); c.renderVals().dlgOk();
  assert.ok(!c.state.dlg); assert.deepEqual(Object.keys(c.state.clocks), [id + "#0"]); assert.equal(c.item().samples, 1); assert.ok(!c.state.fewerOk);
});
test("a saved count without any counters still opens", () => {
  for (const [n, kind] of [["BloodCount", "bloodcount"], ["Counter", "counter"]]) { const { c } = load(n); c.state.items = [{ id: "o", kind, name: "Odd", counters: [], limit: 0, ctype: "normal", edited: 1 }]; c.state.cur = "o"; c.state.screen = "count"; const v = c.renderVals(); v.corNext(); v.corMinus(); assert.match(c.renderVals().corName, /^No c/); }
});
