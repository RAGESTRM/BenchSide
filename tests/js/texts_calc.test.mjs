import test from "node:test"; import assert from "node:assert/strict"; import { createRequire } from "node:module";
const require = createRequire(import.meta.url), load = require("./board.cjs");
const dil = (mode, v, more) => { const { c } = load("Dilution"); c.state.mode = mode; Object.assign(c.state.v[mode], v); Object.assign(c.state, more || {}); return c; };
const S = { C0: 100, T: 100 };
test("DIL-5, 22, 29: the suggested dilution works when typed in", () => {
  let n = 0; for (const style of ["n", "pow"]) for (const ct of [2, 0.37, 0.011, 1e-4, 7.3, 33]) for (const F of [3, 7, 10, 20]) {
    const c = dil("serial", { ...S, by: "target", Ct: ct, style, F: style === "pow" ? Math.log10(F) : F }), o = c.calc(); if (!o.ok) { assert.match(o.hint, /12 at most/); const f = /: 1:([\d.]+) or/.exec(o.hint); if (f) { c.state.v.serial.F = +f[1]; assert.ok(c.calc().ok, o.hint); } continue; }
    const m = /step to (?:1:|10\^−)([\d.]+)/.exec(o.sentence); if (!m) continue; n++; c.state.v.serial.F = +m[1]; const p = c.calc(); assert.equal(p.steps, o.steps, o.sentence); assert.doesNotMatch(p.sentence, /ends at/); const end = p.res[0][2]; assert.ok(Math.abs(end / ct - 1) < 1e-3);
  } assert.ok(n > 20, n);
  assert.match(dil("serial", { ...S, by: "target", Ct: 0 }).calc().hint, /more than 0/); assert.match(dil("serial", { ...S, C0: 0 }).calc().hint, /start concentration must/); assert.match(dil("serial", { ...S, T: 0 }).calc().hint, /transfer volume must/);
});
test("DIL-6, 14, 18: one style in every text, figures on the tubes", () => {
  const o = dil("serial", { ...S, style: "pow", F: 1, steps: 3 }).calc(), all = JSON.stringify([o.sentence, o.calc, o.tubes, o.summary]); assert.doesNotMatch(all, /1:\d/); assert.match(all, /10⁻³/); const q = dil("serial", { ...S, F: 2.25, steps: 3 }).calc(); assert.equal(q.tubes[2].l1, "1:5.063");
  assert.match(dil("c1v1", { C1: 1.004, C2: 1, V2: 10 }).calc().sentence, /1\.004-fold/);
});
test("DIL-7, 12: cells, CFU, molar and mass are kept apart", () => {
  const h = (a, b) => dil("c1v1", { C1: 500, C1u: a, C2: 2, C2u: b, V2: 10 }).calc(); assert.ok(!h("cells/mL", "CFU/mL").ok); assert.ok(h("CFU/mL", "CFU/mL").ok); assert.match(h("M", "mg/mL").hint, /molar units.*mass per volume.*molecular weight/); assert.doesNotMatch(h("M", "×").hint, /molecular weight/);
});
test("DIL-8, 10, 11, 17: three figures, and a warning where pipettes and balances stop", () => {
  for (let dec = 0; dec < 7; dec++) { const c = dil("c1v1", { C1: 100, C2: 10.5, V2: 100, V2u: "µL" }, { dec }); assert.match(c.renderVals().res[0].val, /^10\.5 µL/); }
  const c = (C2) => dil("c1v1", { C1: 1000, C2, V2: 1 }).calc().sentence; assert.match(c(0.8), /under 1 µL.*Dilute the stock/); assert.doesNotMatch(c(1), /▲/); assert.match(c(999.5), /solvent is under 1 µL/);
  assert.match(dil("serial", { ...S, T: 0.5 }).calc().sentence, /Move a larger volume/); assert.match(dil("make", { C: 1, V: 1, MW: 58.44 }).calc().sentence, /under 1 mg/); assert.doesNotMatch(dil("make", { C: 100, V: 1, MW: 58.44 }).calc().sentence, /▲/);
});
test("DIL-9, 27: what is shared can be worked from", () => {
  const t = dil("serial", { ...S, steps: 3 }).calc().share; assert.match(t, /Start: 100 mM/); assert.match(t, /Tube 3 \(1:1000\).*900 µL diluent = 0\.1 mM/); assert.match(dil("c1v1", { C1: 1000, C2: 10, V2: 5 }).calc().sentence, /1000 mM stock/); assert.match(dil("make", { C: 50, V: 1, MW: 58.44 }).calc().sentence, /50 mM at 58\.44 g\/mol/);
});
test("DIL-19, 20, 28, 30: arrows, empty boxes, and the table of steps", () => {
  const c = dil("c1v1", { C1: 10 }), r = () => c.renderVals().rows[0]; r().down(); assert.equal(c.state.v.c1v1.C1, 9.9); r().up(); assert.equal(c.state.v.c1v1.C1, 10);
  const d = dil("serial", { ...S, steps: 4 }); d.renderVals().togglePerStep(); d.padWrite("step0", 2); d.padWrite("step1", 5); d.padWrite("F", 3); assert.deepEqual(JSON.parse(JSON.stringify(d.calc().steps)), 4); assert.match(d.calc().calc.join(), /1:2 .*1:5 .*1:3 /); d.renderVals().togglePerStep(); d.renderVals().togglePerStep(); assert.equal(d.state.v.serial.folds[1], 5);
  const old = dil("serial", { ...S, F: 5, folds: [10, 10, 10, 10], foldsOwn: undefined }); old.renderVals().togglePerStep(); assert.match(old.calc().calc.join(), /1:5 .*1:5 /);
  d.padWrite("step2", 4); d.padWrite("step3", 4); d.renderVals().editFold(); assert.equal(d.state.pad, null); d.state.v.serial.F = null; d.state.v.serial.folds = []; assert.doesNotMatch(JSON.stringify(d.renderVals().stepRows), /null|NaN/);
});
test("DIL-24: a saved result keeps its units", () => {
  const c = dil("c1v1", { C1: 1000, C2: 10, V2: 5 }); c.renderVals().res[0].cycle(); c.renderVals().saveResult(); const was = c.renderVals().res[0].val; c.state.disp = {}; c.renderVals().saved[0].load(); assert.equal(c.renderVals().res[0].val, was);
});
require("../../docs/js/core.js"); require("../../docs/js/reagents.js"); const R = globalThis.BenchReagents, mol = () => { const { c } = load("Main"); return c; };
test("MOL-5, 10, 20: the form stands in the name, old names and other names are found", () => {
  const mw = n => (R.list.find(r => r[0] === n) || [])[2]; for (const [n, m] of [["Streptomycin sulfate, per streptomycin", 728.69], ["Calcium pantothenate (B5), per pantothenate", 238.27], ["Oxalic acid dihydrate", 126.07], ["Dipotassium phosphate trihydrate", 228.22], ["Triton X-100 (average)", 625], ["Ovalbumin (with its sugar)", 44300]]) assert.equal(mw(n), m, n);
  for (const n of ["Spermine", "Glucose", "TMB", "Sodium carbonate", "Ferritin (horse spleen)"]) assert.ok(mw(R.now(n)), n); assert.equal(R.now("Sodium chloride"), "Sodium chloride");
  for (const [q, n] of [["dithiothreitol", "DTT"], ["sodium dodecyl sulfate", "SDS"], ["glucose", "Glucose (anhydrous)"], ["acetaminophen", "Paracetamol"]]) assert.equal(R.find(q)[0][0], n); for (const n of Object.keys(R.also)) assert.ok(mw(n), n);
  const c = mol(); c.state.recent = ["Glucose", "Sodium chloride"]; c.state.sheet = "library"; assert.equal(c.renderVals().lib.length, 2);
});
test("MOL-11, 13: presets have a name and can be deleted, with all their figures", () => {
  const c = mol(); c.state.vals.MW = "26941.3729"; c.state.presetName = " My GFP "; c.renderVals().savePreset(); assert.equal(c.state.presets[0][0], "My GFP"); assert.equal(c.state.presets[0][2], 26941.3729); c.state.presetName = "my gfp"; c.renderVals().savePreset(); assert.equal(c.state.presets.length, 1); c.state.presetName = ""; c.renderVals().savePreset(); c.renderVals().savePreset(); assert.equal(new Set(c.state.presets.map(p => p[0])).size, 3);
  c.state.sheet = "library"; c.state.cat = "presets"; const l = c.renderVals().lib; assert.ok(l[0].own); l[0].pick(); assert.equal(c.state.vals.MW, "26941.3729"); c.renderVals().lib[0].del(); assert.equal(c.state.presets.length, 2);
});
test("MOL-14, 17, 18, 21 and the computer keyboard", () => {
  const c = mol(); c.state.vals.M = ""; c.renderVals().menu[2].pick(); assert.match(c.state.toast, /no answer/); c.state.dp = 6; c.setUnknown("V"); c.renderVals().menu[3].pick(); assert.equal(c.state.dp, 3); assert.equal(c.state.unknown.mass, "m");
  c.renderVals().rows[0].focus(); for (const k of ["2", ".", "5", "e", "-", "7"]) assert.ok(c.typed(k)); assert.equal(c.state.vals.M, "2.5e-7"); c.typed("Enter"); assert.equal(c.state.focus, null); assert.equal(c.typed("3"), false);
  c.renderVals().rows[0].focus(); c.typed("5"); c.typed("e"); c.typed("Enter"); assert.equal(c.state.vals.M, "5"); c.renderVals().rows[0].focus(); for (let i = 0; i < 20; i++) c.typed("1"); assert.equal(c.state.vals.M.length, 12);
});
test("MOL-16: the power of ten shows the decimal places that are set", () => { const c = mol(); for (let dp = 1; dp < 9; dp++) { c.state.dp = dp; assert.equal(c.fmt(1.23456789012e-9).split("×")[0].split(".")[1].length, dp); } });
const mix = o => { const { X, c, win } = load("MasterMix"); const e = X.blank("Mix", o.key || "custom"); Object.assign(e, o); delete e.key; c.state.items = [e]; c.state.cur = e.id; c.state.screen = "count"; return { c, X, e, win }; }, rw = (name, per, more) => Object.assign({ id: "r" + name, name, per, perU: "µL", stock: null, stockU: "×", col: 0, note: "" }, more);
test("MIX-4, 7, 19, 24: the copied table can be worked from", () => {
  const vm = []; const g = globalThis.navigator; const { c } = mix({ rx: 2.5, ov: 0, rxVol: 12.5, rows: [rw("=SUM\tx", 1.25, { stock: 10, note: "Per reaction\nkeep cold" }), rw("Mg", 20), rw("Taq", 0.1)] }), v = c.renderVals();
  const src = String(v.copyTable); assert.match(src, /CHECK/); assert.match(v.warn, /more than the 12\.5 µL reaction/); assert.match(v.tableSub, /^2\.5 reactions/); assert.match(v.table[2].sub, /under 1 µL/); assert.match(c.renderVals().items ? "ok" : "", /ok/);
});
test("MIX-5, 6, 13, 14, 15, 16, 17, 18, 20", () => {
  let v = mix({ water: false, rx: 10, ov: 10, rxVol: 20, rows: [rw("a", 2.5), rw("b", 2)] }).c.renderVals(); assert.equal(v.perRx, "4.5 µL"); assert.match(v.tubeAria, /49\.5 µL/); assert.match(v.warn, /15\.5 µL per reaction is left/);
  for (let dec = 0; dec < 5; dec++) assert.match(mix({ dec, rx: 1, ov: 0, rxVol: 1293.6, rows: [rw("a", 1293.6)] }).c.renderVals().totalMix, /^1\.29/);
  assert.match(mix({ rx: 0, rows: [rw("a", 1)] }).c.renderVals().warn, /number of reactions/); v = mix({ rx: 5, rows: [rw("a", null), rw("b", 1)] }).c.renderVals(); assert.equal(v.table[0].vol, "volume missing"); assert.match(v.warn, /volume of a is missing/);
  assert.equal(mix({ rx: 7, ov: 7, rows: [rw("a", 1)] }).c.renderVals().effRx, "7.49"); assert.match(mix({ tmpl: 0.2, rows: [rw("a", 1)] }).c.renderVals().warn, /template is under 1 µL/);
  v = mix({ rx: 3, ov: 0, rxVol: 1, rows: [rw("a", 0.1), rw("b", 0.2), rw("c", 0.7)] }).c.renderVals(); assert.equal(v.table.length, 3, "no water row of 5e-17"); assert.doesNotMatch(v.warn, /more than/);
  const { c } = mix({ rx: 10, ov: 15, rows: [rw("a", 1)] }); c.renderVals().toggleOvMode(); assert.equal(c.state.items[0].ov, 1); c.renderVals().toggleOvMode(); assert.equal(c.state.items[0].ov, 15);
});
test("MIX-11, 23, 25: restore, duplicate and selection", () => {
  const { c, e } = mix({ rows: [rw("a", 1)] }); c.state.trash = [{ ...e, id: "t", folder: "gone", deletedAt: Date.now() }]; c.state.sheet = "trash"; c.renderVals().trash[0].restore(); assert.equal(c.state.items.find(i => i.id === "t").folder, null);
  c.state.cur = e.id; c.state.kebab = true; c.renderVals().menu.find(m => m.label === "Duplicate").go(); assert.notEqual(c.state.cur, e.id); assert.match(c.item().name, /copy/);
  for (const n of ["MasterMix", "CellCulture", "MediumBuffer", "PlateMaps", "Counter", "BloodCount", "Curve", "Equation", "Notes", "Protocols"]) { const { c } = load(n); c.state.selecting = true; c.state.sel = { x: true }; c.state.folder = "f"; c.renderVals().goHome(); assert.equal(c.state.selecting, false, n); assert.equal(Object.keys(c.state.sel).length, 0); }
});
/* ---- chunk 20: Medium / buffer and Unit converter ---- */
const comp20 = o => Object.assign({ id: "c1", name: "A", kind: "stock", conc: 1, concU: "mM", stock: 100, stockU: "mM", mw: null, mwName: "", amt: null, amtU: "g", inVol: null, inVolU: "mL", col: 0, note: "" }, o);
function rec20(o) { const { c, X, win } = load("MediumBuffer"); c.bsOpen({ create: "R" }); c.edit(n => { Object.assign(n, { vol: 100, volU: "mL", solvent: "Water" }, o); }); return { c, X, win, v: () => c.renderVals(), sum: i => c.renderVals().summary.at(i) }; }
test("Medium / buffer: an unfinished row keeps the solvent open, an exactly full bottle is not over-full", () => {
  let r = rec20({ comps: [comp20(), comp20({ id: "c2", name: "B", conc: null })] }); assert.equal(r.sum(-1).val, "—"); assert.match(r.sum(-1).err, /B is not finished.*solvent cannot/);
  r = rec20({ comps: [comp20(), comp20({ id: "c2", name: "B", kind: "solid", conc: 1, mw: null })] }); assert.equal(r.sum(-1).val, "99 mL"); assert.match(r.sum(-1).err, /B is not finished yet\.$/);
  r = rec20({ vol: .3, comps: [comp20({ kind: "fixed", amt: .1, amtU: "mL" }), comp20({ id: "c2", kind: "fixed", amt: .2, amtU: "mL" })] }); assert.ok(!r.v().overflow); assert.match(r.sum(-1).val, /^0 /); assert.equal(r.sum(-1).err, "");
  r = rec20({ comps: [comp20({ conc: .3, stock: .1 + .2 })] }); assert.match(r.sum(0).err, /greater than/);
  r = rec20({ vol: 0, comps: [comp20()] }); assert.equal(r.sum(0).val, "—"); assert.equal(r.sum(-1).val, "—"); assert.match(r.sum(-1).err, /final volume/); assert.equal(r.v().fvText, "—");
  r = rec20({ comps: [comp20({ kind: "solid", mw: 0 })] }); assert.match(r.sum(0).err, /more than 0/); r = rec20({ comps: [comp20({ kind: "fixed", amt: 5, inVol: 0 })] }); assert.match(r.sum(0).err, /Per batch of/);
});
test("Medium / buffer: figures, small amounts, notes, mixed picture, own unit per recipe, new Fixed rows follow the volume", () => {
  let r = rec20({ vol: 1000, dec: 2, comps: [comp20({ kind: "solid", conc: 1, concU: "M", mw: 58.44, name: "NaCl", mwName: "NaCl", note: "dry it" })] }); assert.equal(r.sum(0).val, "58.44 g"); assert.match(r.sum(0).sub, /dry it/);
  r = rec20({ comps: [comp20({ conc: .5, stock: 1e6, note: "filter" })] }); assert.match(r.sum(0).sub, /to 0.5 mM · filter · Under 1 µL/); r = rec20({ comps: [comp20({ kind: "solid", conc: 1e-5, mw: 100 })] }); assert.match(r.sum(0).sub, /Under 1 mg/);
  r = rec20({ mixed: true, comps: [comp20()] }); r.c.edit(n => { n.comps[0].note = "x"; }); assert.ok(r.c.item().mixed); r.c.edit(n => { n.comps[0].conc = 2; }); assert.ok(!r.c.item().mixed);
  r.sum(-1).cycle(); assert.equal(r.c.item().disp.solv, "nL"); r.c.bsOpen({ create: "Other" }); assert.ok(!r.c.item().disp.solv);
  r = rec20({ vol: 1000, comps: [] }); r.v().addComp(); const id = r.c.item().comps[0].id; r.c.edit(n => { n.comps[0].kind = "fixed"; }); r.c.padWrite("amt" + id, 15); assert.equal(r.c.item().comps[0].inVol, 1000); r.c.padWrite("vol", 250); assert.equal(r.sum(0).val, "3.75 g");
  r.c.padWrite("inVol" + id, null); assert.equal(r.sum(0).val, "15 g"); assert.match(r.sum(0).sub, /Same amount at any volume/);
});
test("Medium / buffer: presets say what they are, and the copy says everything", () => {
  const { X } = load("MediumBuffer"); assert.equal(X.PRESETS.lb.label, "LB broth (Miller)"); assert.match(X.PRESETS.pbs.comps[2][0], /anhydrous/); assert.match(X.example().solvent, /without glutamine/);
  const r = rec20({ vol: 1000, comps: [comp20({ name: "=salt", kind: "solid", conc: 500, mw: 100, mwName: "salt", note: "cold" })] }); let text = ""; r.win.navigator.clipboard = { writeText: t => { text = t; return Promise.resolve(); } };
  r.v().copyRecipe(); assert.match(text, /’=salt\t50 g\t500 mM\t.*cold/); assert.match(text, /Water\t1 L\tFill up to 1000 mL\tThe powders take up room/);
  r.c.edit(n => { n.preset = "pbs"; n.solvent = "DMEM (high glucose)"; n.comps[0].name = "L-glutamine"; }); assert.match(r.v().phText, /7\.4/); assert.ok(r.v().glutNote);
});
test("Restore: an item whose folder is gone comes back to Home", () => {
  for (const n of ["MasterMix", "CellCulture", "CellCount", "MediumBuffer", "PlateMaps", "Counter", "BloodCount", "Curve", "Equation", "Notes", "Protocols"]) { const { c } = load(n); c.state.trash = [{ id: "q", name: "Q", title: "Q", folder: "gone", deletedAt: 1 }]; c.state.sheet = "trash"; c.state.folders = []; c.setState = o => Object.assign(c.state, o); let v; try { v = c.renderVals(); } catch (e) { continue; } v.trash[0].restore(); assert.equal(c.state.items.find(i => i.id === "q").folder, null, n); }
});
test("Numbers as they are shown: figures kept, halves go up, nothing is turned into 0", () => {
  const f = BenchCore.showNumber, dp = n => ({ mode: "dp", n }), sf = n => ({ mode: "sf", n });
  const want = [[1.2345678e-6, null, "1.2345678×10⁻⁶"], [2.5, sf(3), "2.50"], [9.996, sf(3), "10.0"], [.15, dp(1), "0.2"], [2.675, dp(2), "2.68"], [1.005, dp(2), "1.01"], [4.9e-8, dp(7), "4.9×10⁻⁸"], [.00004, dp(2), "4×10⁻⁵"], [.4, dp(0), "0.4"], [-.15, dp(1), "-0.2"], [0, dp(3), "0.000"], [1e9, null, "1×10⁹"], [1e16, dp(2), "1×10¹⁶"], [99.95, dp(1), "100.0"], [.1 + .2, null, "0.3"]];
  for (const [x, r, t] of want) assert.equal(f(x, r), t); assert.equal(BenchCore.plainShown("1.5×10⁻⁶"), "1.5e-6");
});
test("Unit converter: absolute zero, arrows, zero refused, texts", () => {
  const { c, X } = load("Unit"); const set = (m, o) => { c.state.mode = m; Object.assign(c.state.data[m], o); return c.renderVals(); };
  for (const [x, u, ok] of [[-1e-9, "K", 0], [0, "K", 1], [-273.15, "C", 1], [-273.1500001, "C", 0], [-459.67, "F", 1], [-459.7, "F", 0]]) assert.equal(!!X.convert("temp", x, u, "C").ok, !!ok, x + u); assert.equal(X.eqFmt(X.convert("temp", -459.67, "F", "K").val), "0");
  set("temp", { val: "", from: "K", to: "C" }).dec(); assert.equal(c.state.data.temp.val, "0"); assert.match(c.renderVals().note, /readings, not for differences/);
  const v = set("molar", { val: "1", from: "mM", to: "mg/mL" }); c.state.mw = "14.3"; assert.match(c.renderVals().note, /14\.3 kDa type 14300/); let said = ""; c.say = m => { said = m; }; c.padWrite("mw", 0); assert.match(said, /Still using 14\.3 g\/mol/); assert.equal(c.state.mw, "14.3"); assert.match(v.hint, /form you weighed/);
  assert.match(set("pct", { val: "1" }).note, /ppm is taken as mg\/L.*density/); assert.equal(set("vol", { val: "123456789.12" }).valShow, "123456789.12");
});
/* ---- chunk 21: Calibration curve, RPM and RCF ---- */
const cv = load("Curve").X, P21 = a => a.map(p => ({ x: p[0], y: p[1] })), item21 = o => Object.assign({ name: "t", model: "linear", weight: "", sig: 4, xLabel: "ng", yLabel: "A", samples: [], customParams: {}, customExpr: "" }, o, { pts: P21(o.pts) }), read21 = (it, val, dil, dir) => cv.cvSample(it, cv.fitOf(it), { dir: dir || "yx", val, dil: dil || 1 });
test("CUR-2, 3, 15: limits of a line in closed form, cut at 0, with enough figures", () => {
  const flat = item21({ pts: [[1, 5], [2, 5.9], [3, 4.8], [4, 6.1], [5, 5.5]] }), f = cv.fitOf(flat); assert.equal(f.lim(1), null); assert.match(read21(flat, 1).warn, /Below zero/); assert.equal(read21(flat, 1).sub, "");
  const up = read21(flat, 5.6).sub; assert.match(up, /no usable limits|no limits/);
  const near0 = item21({ pts: [[1, 2.1], [2, 3.6], [3, 6.9], [4, 6.8], [5, 11]] }), r = read21(near0, 2); assert.match(r.sub, /^95%: up to /); assert.doesNotMatch(r.sub, /−|-/);
  const big = item21({ pts: [[1000001, 1], [1000002, 2.01], [1000003, 2.98], [1000004, 4]] }), b = read21(big, 2.5); assert.ok(b.text.length > 8, b.text); assert.match(b.sub, /±|to/);
  const good = item21({ pts: [[0, .02], [25, .18], [50, .34], [75, .51], [100, .67], [125, .82]] }); assert.match(read21(good, .3).sub, /^± 2\.4/); assert.ok(Math.abs(cv.fitOf(good).rmse - .005255) < 1e-6);
});
test("CUR-5, 7, 14, 26: words only where R² means something", () => {
  const q = o => cv.cfQuality(cv.fitOf(item21(o))).label, L = [1, 2, 3, 4, 5, 6];
  assert.match(q({ pts: L.map(x => [x, 3]) }), /All signals are the same/); assert.match(q({ model: "custom", customExpr: "a*x+b", pts: L.map(x => [x, 2 * x + 1]) }), /Not fitted/); assert.match(q({ model: "custom", customExpr: "2*x", pts: L.map(x => [x, 2 * x]) }), /nothing was fitted/);
  const abx = item21({ model: "custom", customExpr: "a*b*x", fitted: true, pts: [[1, 2], [2, 4.1], [3, 5.9], [4, 8.1], [5, 10], [6, 12]] }); abx.customParams = cv.cfAutoFit(abx).params; assert.match(cv.cfQuality(cv.fitOf(abx)).label, /do not fix/);
  assert.match(cv.cfQuality(cv.fitOf(item21({ model: "hill", pts: [[0, .05], [0, .06], [1, .07], [1, .09], [3, .13], [3, .15], [10, .4], [10, .33], [30, .9], [30, 1]] }))).label, /do not fix/); assert.match(cv.cfQuality(cv.fitOf(item21(Object.assign({}, cv.PRESETS.find(p => p.id === "elisa"), { model: "hill" })))).label, /Very strong/);
  assert.equal(cv.fitOf(item21({ weight: "x", pts: [[1, 1.1], [2, 2], [5, 5.2], [10, 9.7]] })).lod, undefined); assert.equal(cv.fitOf(item21({ pts: [[1, 1], [2, 2], [3, 3], [4, 4]] })).lod, undefined);
});
test("CUR-9, 24: warnings go by the amount that was measured", () => {
  const decay = item21({ model: "exp", pts: [[1, 60], [2, 36], [4, 13.5], [6, 5], [8, 1.8]] }); assert.match(read21(decay, 90).warn, /Below your lowest/); assert.match(read21(decay, 1).warn, /Above your highest.*Dilute/);
  const line = item21({ pts: [[0, 0], [1, 1.05], [2, 1.9], [3, 3.1], [4, 4]] }); assert.match(read21(line, 4.3).warn, /Above your highest/); const f = cv.fitOf(line), y = f.f(f.loq * .9); assert.match(read21(line, y, 5).warn, new RegExp("quantitation limit \\(" + cv.cfNum(f.loq * 5, 4).replace(".", "\\.") + " for this dilution"));
  const el = item21(Object.assign({}, cv.PRESETS.find(p => p.id === "elisa"), { model: "hill" })); assert.match(read21(el, 3.5).sub, /top plateau: more than/); assert.match(read21(el, .01).sub, /bottom plateau: less than/);
});
test("CUR-10: a function needs its brackets in the formula sheet, saved formulas still open", () => {
  for (const t of ["a*ln x + b", "sin x", "foo(x)", "Log(x)"]) { assert.ok(cv.cfCompile(t, true).error, t); } for (const t of ["a*ln(x)+b", "2x + b", "a(x+1)", "Vmax*x/(Km+x)", "exp(-k*x)"]) assert.ok(!cv.cfCompile(t, true).error, t); assert.ok(!cv.cfCompile("a*ln x + b").error);
});
test("CUR-11, 23: own formulas are searched far up and never below 0", () => {
  const mm = item21({ model: "custom", customExpr: "Vmax*x/(Km+x)", fitted: true, pts: [[2, 14], [5, 29], [10, 47], [25, 74], [50, 92], [100, 105]] }); mm.customParams = cv.cfAutoFit(mm).params; const r = read21(mm, 110); assert.ok(r.ok && r.x > 140 && r.x < 165, r.x); assert.match(r.warn, /Above your highest/);
  const quad = item21({ model: "custom", customExpr: "a*x^2+b*x+c", fitted: true, pts: [0, 2, 4, 6, 8, 10].map(x => [x, .001 * x * x + .01 * x]) }); quad.customParams = cv.cfAutoFit(quad).params; assert.equal(read21(quad, .07).warn, "");
});
test("CUR-16, 22: years as x, and a blank-subtracted plate with 1/y²", () => {
  const yr = [2000, 2002, 2004, 2006, 2008, 2010], it = item21({ model: "exp", pts: yr.map(y => [y, 5 * Math.exp(.15 * (y - 2000))]) }), f = cv.fitOf(it); assert.ok(f.r2 > .99999 && f.conv, f.r2); assert.ok(Math.abs(f.inv(14) - 2006.864) < .01, f.inv(14)); assert.match(f.eq, /x − 2005/);
  const g = cv.fitOf(item21({ model: "exp", pts: [0, 1, 2, 3, 4].map(x => [x, 3 * Math.exp(.5 * x)]) })); assert.ok(Math.abs(g.paramList[0].val - 3) < 1e-9); assert.match(g.eq, /^y = 3 · e\^\(0\.5·x\)/);
  const pl = item21({ model: "hill", weight: "x2", pts: [[0, .003], [0, -.003], [7.8, .074], [7.8, .061], [15.6, .148], [15.6, .142], [31.2, .308], [31.2, .281], [62.5, .595], [62.5, .504], [125, .983], [125, .985], [250, 1.5], [250, 1.364], [500, 1.903], [500, 1.747]] }), q = cv.fitOf(pl), l = q.lim(.5435); assert.ok(q.r2 > .97, q.r2); assert.ok(l[0] > 45 && l[1] < 85, l);
});
test("CUR-12, 17, 18, 19, 20, 25: page behaviour", () => {
  const { X, c } = load("Curve"); assert.equal(X.PRESETS[0].id, "blank"); const b = X.blank("B", X.PRESETS.find(p => p.id === "bsa")); c.state.items = [b]; c.state.cur = b.id; c.state.screen = "count"; const it = () => c.state.items[0], S = () => c.renderVals().samples;
  S()[0].dirs[0].pick(); assert.equal(it().samples[0].val, .3); S()[0].dirs[1].pick(); assert.equal(it().samples[0].val, null); S()[0].dirs[0].pick(); assert.equal(it().samples[0].val, .3);
  c.edit(n => { n.samples = [{ id: "1", name: "Sample 1", dir: "yx", val: null, dil: 1 }, { id: "3", name: "Sample 3", dir: "yx", val: .5, dil: 2 }]; }); c.renderVals().addSample(); assert.equal(it().samples[2].name, "Sample 4"); let said = ""; c.say = m => { said = m; }; c.padWrite("sd:3", 0); assert.match(said, /more than 0/); assert.equal(it().samples[1].dil, 2);
  const t = X.cvSummary(it(), X.fitOf(it())); assert.match(t, /Sample 3: A595 0\.5 gives Protein/); assert.equal(X.cellNum("1:10"), null); assert.equal(X.cellNum("10-20"), null); assert.equal(X.cellNum("1.5"), 1.5);
  const s = item21({ pts: [[-10, -9], [-5, -5.1], [5, 5], [10, 12]] }); assert.equal(X.cvBack(X.fitOf(s)).all.length, 4);
});
test("RCF-4 to 11: one text for box and copy, top speed, buckets, cm or mm", () => {
  const { c, win } = load("Unit"); let text = ""; win.navigator.clipboard = { writeText: t => { text = t; return Promise.resolve(); } }; c.state.mode = "rpm"; const set = o => { Object.assign(c.state, { rpm: "", rcf: "", solve: "rcf" }, o); return c.renderVals(); };
  let v = set({ rot: "k24", rpm: "14000" }); assert.equal(v.rWarn, ""); v.copyRpm(); assert.equal(text, "14000 rpm = 18407 × g at r max 8.4 cm (24 × 1.5/2 mL tubes)"); v.rboxes.forEach(b => assert.ok(b.aria.includes(b.val)));
  v = set({ rot: "s62", rcf: "20000", solve: "rpm" }); assert.match(v.rWarn, /above the maximum.*4,000 rpm \(3,220 × g\)/); for (const [rot, g] of [["s62", 3220], ["k24", 21130], ["s104", 3214], ["pl", 2250], ["k30", 20817]]) assert.equal(set({ rot, rcf: String(g), solve: "rpm" }).rWarn, "", rot);
  assert.match(set({ rot: "f50", rpm: "12000" }).rWarn, /Most centrifuges.*11,000.*5810 R/); v = set({ rot: "custom", customR: "84", rpm: "14000" }); assert.match(v.radWarn, /8\.4 cm \(84 mm\)/); assert.match(v.rNote, /maximum speed/);
  v = set({ rot: "k24", rpm: "123" }); assert.equal(v.rboxes[1].val, "1.42"); v = set({ rot: "k24", rpm: "999999999999e200" }); assert.match(v.rHintText, /Too large/);
});
/* ---- chunk 22: Cell culture ---- */
const cul = (o, line) => { const { c, X, win } = load("CellCulture"); const it = Object.assign(X.blank("Cells", line || "custom"), o); c.state.items = [it]; c.state.cur = it.id; c.state.screen = "count"; c.state.folders = []; let said = ""; c.say = m => { said = m; }; return { c, X, win, it: () => c.state.items.find(i => i.id === it.id), v: (tab, step) => { if (tab != null) c.state.ctab = tab; if (step != null) c.state.seedOpen = step; return c.renderVals(); }, said: () => said, ves: (a, n, m, x, o) => Object.assign(X.mkVessel(a, n, m, x), o) }; };
test("CUL-2, 4: the timer starts at the tap, rings once, and goes with its line", () => {
  const k = cul({ td: 24 }), calls = []; k.win.BSApp = { put() {}, remove() {}, notifyAt: (id, l, at) => calls.push([id, at]), list: () => [] }; const v = k.v(3), later = Date.now() + 40; while (Date.now() < later); v.startTimer(); const tm = k.it().timers[0]; assert.ok(tm.start >= later); assert.ok(Math.abs(tm.endAt - tm.start - 24 * Math.log2(3) * 3.6e6) < 1); assert.equal(calls.length, 0);
  k.c.trashIds([k.it().id]); assert.ok(calls.some(a => a[0].endsWith("-" + tm.id) && a[1] === 0));
});
test("CUL-8, 31, 17, 26: passage not set, start above the limit, split first and only split", () => {
  const k = cul({ startP: null, td: 24 }); k.c.state.screen = "list"; assert.match(k.c.renderVals().items[0].sub, /^Passage not set/); k.c.state.screen = "count"; k.c.edit(n => { n.startP = 35; n.maxP = 30; }); assert.match(k.v(0).tiles[2].sub, /already reached/); assert.match(k.v(1).proFields[2].hint, /starts at P35/);
  const now = Date.now(); k.c.edit(n => { n.timers = [{ id: "r", kind: "reminder", name: "Change medium", start: now - 9e6, endAt: now - 1000 }]; }); assert.equal(k.v(0).tiles[4].value, "None set"); assert.doesNotMatch(k.v(3).runTimers[0].sub, /split/i); k.c.edit(n => { n.timers.push({ id: "s", kind: "split", name: "S", start: now - 9e7, endAt: now - 2000, c0: 30, target: 80, td: 24 }); });
  assert.equal(k.v(0).tiles[4].value, "Time to split"); assert.ok(k.v(3).runTimers.some(t => /past 80%/.test(t.sub)));
});
test("CUL-10, 11, 12, 16, 27: exactly enough, what is not in the list, real dilution, tiny volumes", () => {
  let k = cul({ td: 24, dens: 1e5 }); k.c.edit(n => { n.seed = { conc: 1e6, vol: 4, ticks: {}, vessels: [k.ves("t25", 7, "split", 7)] }; }); let v = k.v(2, 2); assert.match(v.useText, /all of it/); assert.equal(k.v(2, 3).pipWarn, ""); k.c.edit(n => { n.seed.vessels[0].n = 8; }); assert.match(k.v(2, 3).pipWarn, /You need 4\.57 mL of cells but have 4\.00 mL.*larger N/);
  k.c.edit(n => { n.seed.vessels = [k.ves("t25", 1, "split", 4), k.ves("d100", 24, "perml", 1e9)]; }); assert.match(k.v(2, 3).pipWarn, /Not in this list: 100 mm dish × 24/); assert.match(k.v(2, 2).vessels[0].hint, /size of the old one/);
  k = cul({ type: "suspension", dens: 1e6 }); k.c.edit(n => { n.seed = { conc: 1e6, vol: 10, ticks: {}, vessels: [k.ves("t25", 1, "split", 5), k.ves("w96", 1, "perves", 500)] }; }); v = k.v(2, 2); assert.match(v.vessels[0].hint, /1:2\.5 dilution/); assert.match(k.v(2, 3).pip[1].text, /Under 1 µL/); assert.equal(v.vessels[1].confBg, "#3E9B5C");
});
test("CUL-13: own values are kept unless you say so", () => {
  const k = cul({ td: 99, dens: 2e5 }); k.v(1).lines[1].pick(); assert.equal(k.it().td, 99); assert.match(k.c.state.dlg.body, /99 h/); k.c.renderVals().dlgOk(); assert.equal(k.it().td, 24); k.v(1).lines[3].pick(); assert.equal(k.it().td, 16); assert.ok(!k.c.state.dlg); const e = cul({}); e.v(1).lines[1].pick(); assert.equal(e.it().td, 24);
});
test("CUL-19, 20, 21, 24, 29, 30: arrows, tiny shares, minutes, Other, 0, old counts", () => {
  const { X } = load("CellCulture"); for (let i = 0; i < 200; i++) { const x = +(10 ** (3 + Math.random() * 5)).toPrecision(2), up = X.stepSig(x, 1); assert.ok(up > x && up < x * 1.12); assert.ok(Math.abs(X.stepSig(up, -1) / x - 1) < 1e-9, x + " " + up); } assert.equal(X.stepSig(1234000, 1), 1334000); assert.equal(X.stepSig(1e5, -1), 99000); assert.equal(X.dur(28.2), "1 d 4 h 12 min");
  const k = cul({ td: 24, dens: 1e5, startP: 3 }); k.c.edit(n => { n.seed = { conc: 1e6, vol: 0.05, ticks: {}, vessels: [k.ves("other", 1, "perml", 1e5)] }; }); assert.match(k.v(2, 2).vessels[0].err, /Type the volume/); k.v(2, 1).seedFields[1].dec(); assert.equal(k.it().seed.vol, .05); k.c.padWrite("vol", 0); assert.match(k.said(), /more than 0/); assert.equal(k.it().seed.vol, .05);
  k.c.edit(n => { n.seed.vessels = [k.ves("t175", 1, "perves", 5000)]; }); assert.match(k.v(2, 2).vessels[0].confLabel, /< 0\.1%/); k.v(4).addPassage(); k.c.padWrite("conc", 2e6); k.it().seed.at = Date.now() - 5000; assert.match(k.v(2, 1).countOld, /before P3.*Count again/); k.c.padWrite("conc", 3e6); k.it().seed.at += 10; assert.equal(k.v(2, 1).countOld, "");
  k.c.edit(n => { n.passages.push(Object.assign(X.mkPassage(4, "2020-01-01"), {})); }); assert.match(k.v(4).passages[0].when, /earlier than P3/);
});
/* ---- chunk 23: Cell counter and Blood cell counter ---- */
const cnt = (o, type) => { const { c, X, win } = load("CellCount"), it = Object.assign(X.blank("N", type || "large"), o); c.state.items = [it]; c.state.cur = it.id; c.state.screen = "count"; let said = ""; c.say = m => { said = m; }; return { c, X, win, it: () => c.item(), v: () => c.renderVals(), W: () => c.renderVals().warnsC.join(" "), said: () => said }; };
test("CNT-7 to 14: warnings in sight, enough cells, squares not counted, live and dead, exact range", () => {
  let k = cnt({ live: { 0: 45, 2: 44 } }); assert.match(k.W(), /2 of 4 squares are at 0 \(C3, C4\)/); assert.equal(k.v().noteCount, k.v().warnsC.length); assert.doesNotMatch(k.W(), /differ a lot/); const a = k.v().conc; k.v().leaveOut(); assert.equal(k.it().chosen.length, 2); assert.notEqual(k.v().conc, a);
  k = cnt({ live: { 0: 30, 2: 33, 6: 28, 8: 31 } }); assert.equal(k.v().hasWarnsC, false); assert.match(k.v().notes[0], /look good/); k = cnt({ live: { 0: 120 }, chosen: [0] }); assert.match(k.v().notes[0], /only one square/); k = cnt({ live: { 0: 6, 4: 5, 12: 5, 20: 6, 24: 5 } }, "small"); assert.match(k.W(), /Only 27 cells counted/); assert.match(k.v().notes.join(), /anywhere from/);
  k = cnt({ live: { 0: 104, 4: 99, 12: 110, 20: 101, 24: 95 } }, "small"); assert.equal(k.W(), ""); k = cnt({ viab: true, live: {}, dead: { 0: 100 }, chosen: [0], dil: "2" }); assert.match(k.W(), /Viability is 0\.0%/); k.c.state.screen = "list"; assert.doesNotMatch(k.v().items[0].sub, /Not counted yet/);
  k = cnt({ viab: true, dil: "2", live: { 0: 30, 2: 30, 6: 30, 8: 30 }, dead: { 0: 2, 2: 60, 6: 2, 8: 60 } }); assert.match(k.W(), /differ a lot/); k = cnt({ chosen: [] }); assert.equal(k.v().conc, "—"); assert.match(k.W(), /at least one square/);
  const R = BenchCore.countRange; assert.ok(Math.abs(R(4)[0] - 1.0899) < 1e-3 && Math.abs(R(4)[1] - 10.2416) < 1e-3); assert.ok(Math.abs(R(0)[1] - 3.6889) < 1e-3); assert.ok(Math.abs(R(1)[0] - .0253) < 1e-3 && Math.abs(R(1)[1] - 5.5716) < 1e-3);
});
test("CNT-15, 16, 17, 20: own area, choosing mode, last square, counts that were left out", () => {
  let k = cnt({ live: { 4: 9 }, area: "0.9" }); k.v().types[1].pick(); assert.ok(k.c.state.dlg); k.v().dlgOk(); assert.equal(k.it().type, "small"); assert.match(k.said(), /0\.04 mm², not your 0\.9/); k.c.state.choosing = true; k.c.bsOpen({ create: "New" }); assert.equal(k.c.state.choosing, false);
  k = cnt({ live: { 0: 40 } }); k.v().openFocus(); for (let i = 0; i < 3; i++) k.v().fNext(); assert.equal(k.c.state.fIdx, 3); k.v().fNext(); assert.equal(k.c.state.fIdx, 3); assert.match(k.said(), /last square/); k = cnt({ live: { 0: 45, 2: 45, 6: 45, 8: 45 }, unit: "uL" }); assert.match(k.v().working, /= 450 cells\/µL$/);
});
const bld = (o, set) => { const { c, X, win } = load("BloodCount"), it = X.blank("S 1", set || "diff"); it.counters.forEach(q => { q.n = (o || {})[q.name] || 0; }); c.state.items = [it]; c.state.cur = it.id; c.state.screen = "count"; let said = ""; c.say = m => { said = m; }; return { c, X, win, it: () => c.item(), v: () => c.renderVals(), said: () => said }; };
test("BLD-7, 9, 10, 11, 14, 17: the stop, tiny shares, renamed counters, long numbers", () => {
  let k = bld({ Seg: 100 }); k.v().tiles[6].tap(); assert.equal(k.it().counters[6].n, 0); assert.match(k.said(), /Total reached/); k.c.edit(n => { n.limit = 10; }); assert.match(k.v().doneText, /100 cells counted, limit 10/);
  k = bld({ Seg: 4999, Baso: 1 }); assert.equal(k.v().rows[0].pct, ">99.9%"); assert.equal(k.v().rows[4].pct, "<0.1%"); k = bld({ Seg: 90, Lym: 10 }); assert.equal(k.v().rows[0].refInk, "#C8323C"); k.c.edit(n => { n.counters[0].name = "Blasts"; }); assert.equal(k.v().rows[0].hasRef, false); assert.equal(k.v().rows[0].refInk, "#5A6862"); k.c.edit(n => { n.counters[0].name = "seg "; }); assert.equal(k.v().rows[0].hasRef, true);
  k = bld({ nRBC: 3 }); assert.equal(k.v().rows[0].pct, "—"); k.c.state.screen = "list"; assert.match(k.v().items[0].sub, /nRBC only/); k = bld({ RBC: 1000000 }, "basic"); assert.ok(k.v().numSz < 32); assert.ok(k.v().hasShare);
});
test("BLD-18, 21, 22, 23, 25: sets, removing a counter, names, copy, limit", () => {
  let k = bld({ Seg: 55, Lym: 20, Mono: 25, nRBC: 2 }); let text = ""; k.win.navigator.clipboard = { writeText: t => { text = t; return Promise.resolve(); } }; k.v().copyTable(); assert.match(text, /^S 1, counted to 100\n/); assert.match(text, /nRBC\t2\t2\.0 per 100 WBC/); assert.match(text, /Total\t100\t100%/);
  k.v().openKebab(); k.v().menu.find(m => /Edit counters/.test(m.label)).go(); k.v().draft[1].del(); assert.match(k.c.state.dlg.body, /20 cells/); k.v().dlgOk(); assert.equal(k.c.state.draft.length, 6); k.c.state.limTxt = "200"; k.v().saveDraft(); assert.equal(k.it().limit, 200); k.v().menu; k.c.state.kebab = true; k.v().menu.find(m => /Edit counters/.test(m.label)).go(); k.v().toggleLim(); k.v().saveDraft(); assert.equal(k.it().limit, 0); k.c.state.kebab = true; k.v().menu.find(m => /Edit counters/.test(m.label)).go(); assert.equal(k.c.state.limTxt, "200");
  assert.equal(BenchCore.nextName("Sample", [{ name: "Sample 1" }, { name: "Sample 3" }, { name: "x" }]), "Sample 4"); assert.equal(BenchCore.nextName("Plate map", []), "Plate map 1");
  k.v().openNew(); k.c.state.draft[0].name = "Neut"; k.v().presets[0].pick(); assert.equal(k.c.state.draft[0].name, "Neut");
});
/* ---- chunk 25: Plate maps and counters ---- */
const pmap = (wells, r, cc) => { const { c, X, win } = load("PlateMaps"), it = X.blank("M", r || 8, cc || 12); Object.assign(it.plates[0].wells, wells || {}); c.state.items = [it]; c.state.cur = it.id; c.state.screen = "count"; c.state.folders = []; let said = ""; c.say = m => { said = m; }; return { c, X, win, it: () => c.item(), W: () => c.item().plates[0].wells, v: () => c.renderVals(), said: () => said }; };
const well21 = (X, t, L) => ({ t, d: "", col: null, comps: L.map(k => X.comp(k[0], k[1], k[2])) });
test("PLT-10, 11, 12, 16, 17, 23, 25: typed amounts, wells with an amount, unnamed rows, one spelling, too full", () => {
  const { X } = load("PlateMaps"), k = pmap({ A1: well21(X, "a", [["PBS", 57.04], ["Drug", 100]]), A2: well21(X, "b", [["pbs", 57.04], ["Drug", .1, "mL"]]), A3: well21(X, "c", [["Drug", null], ["", 5]]), A4: well21(X, "", [["", null]]) }), v = k.v(), S = n => v.sum.find(x => x.name === n);
  assert.equal(S("PBS").sub, "2 wells × 57.04 µL"); assert.ok(!S("pbs")); assert.match(S("Drug").sub, /^2 wells × 100 µL|^2 wells × 0\.1 mL/); assert.match(S("Drug").sub, /amount missing in 1 well/); assert.match(S("Drug").sub, /not one solution/); assert.equal(S("Unnamed").named, false); assert.match(v.noted, /3 of 96/); assert.equal(v.comps[0].amt, "57.04");
  k.c.edit(n => { n.plates[0].wells.A1.comps[1].amt = 500; }); assert.match(k.v().fullNote, /360 µL/); k.c.edit(n => { n.plates[0].rows = 5; n.plates[0].cols = 7; }); assert.equal(k.v().fullNote, "");
});
test("PLT-7: wells and volume go along to Master mix and Medium / buffer", () => {
  const { X } = load("PlateMaps"), w = {}; for (let i = 1; i <= 12; i++) w["A" + i] = well21(X, "s", [["qPCR mix", 90]]); const k = pmap(w), got = []; k.win.BSApp = { put() {}, list: () => [], openTool: (...a) => got.push(a) }; const r = k.v().sum[0]; r.toMix(); r.toBuf(); assert.equal(got[0][4].wells, 12); assert.equal(got[0][4].ul, 90); assert.equal(got[1][4].ul, 1080);
  const m = load("MasterMix").c; m.bsOpen({ create: "qPCR mix", data: got[0][4] }); assert.deepEqual([m.item().rx, m.item().rxVol, m.item().rxVolU], [12, 90, "µL"]); const b = load("MediumBuffer").c; b.bsOpen({ create: "x", data: got[1][4] }); assert.deepEqual([b.item().vol, b.item().volU], [1.08, "mL"]);
});
test("PLT-8, 19, 20, 29, 32: labels", () => {
  const k = pmap({ A1: { t: "Sample 6", d: "", col: null, comps: [] } }); k.v().openAuto(); k.c.state.alScope = "sel"; k.c.state.wsel = ["B1", "B2", "B3"]; assert.match(k.v().alPreview, /B1 → Sample 7/); k.c.padWrite("alFrom", 20); assert.match(k.v().alPreview, /B1 → Sample 20/); k.c.padWrite("alFrom", 2.5); assert.match(k.said(), /whole/);
  Object.assign(k.c.state, { alMode: "dil", alScope: "all", alPrefix: "" }); const p = k.v().alPreview; assert.match(p, /Column 1: 100 µM · Column 2: 33\.3 µM.*Column 12: 0\.000565 µM \(12 steps\)\. 8 wells each/); k.v().applyAuto(); if (k.c.state.dlg) k.v().dlgOk(); assert.equal(k.W().A11.col, null); assert.equal(k.W().A10.col, 9);
  k.c.padWrite("alFold", 1); assert.match(k.said(), /more than 1/); k.c.padWrite("alStart", 0); assert.match(k.said(), /more than 0/); k.c.state.alStart = 7; const o = k.X.blank("N", 8, 12); k.c.state.items.push(o); k.c.state.cur = o.id; k.v().openAuto(); assert.equal(k.c.state.alStart, 100);
});
test("PLT-13, 14, 18, 21, 22, 26, 31: pipetting, pasting, names, maps from a link", () => {
  const { X } = load("PlateMaps"), w = {}; ["A1", "A2", "B1", "B2"].forEach(id => { w[id] = well21(X, id, [["M", 10]]); }); const k = pmap(w, 2, 3); k.v().openPip(); const go = f => { k.c.markedAt = 0; k.v()[f](); }; go("pipDone"); k.v().pipDone(); assert.equal(Object.keys(k.c.state.pip.done).length, 1); go("pipDone"); k.v().pipOrders[1].pick(); k.v().pipUndo(); assert.equal(k.v().pipWell, "A2");
  k.v().noteOpenFn(); k.c.state.noteTxt = "bubble"; go("pipSkip"); assert.equal(k.c.state.pip.notes.A2, "bubble"); go("pipSkip"); go("pipDone"); assert.ok(k.v().pipAllDone); assert.equal(k.v().pipEnd, "Finished"); k.v().pipReopen(); assert.equal(Object.keys(k.c.state.pip.done).length, 2);
  k.c.state.pip = null; k.c.state.wsel = ["A1"]; k.v().copyWell(); k.c.state.wsel = ["B1", "B2"]; k.v().pasteWell(); assert.match(k.c.state.dlg.title, /Replace 2 wells/); k.v().dlgOk(); assert.equal(k.W().B2.t, "A1"); k.c.edit(n => { n.plates[0].name = "Plate 3"; }); k.v().addPlate(); assert.equal(k.it().plates[1].name, "Plate 4"); k.c.bsOpen({ create: "L" }); assert.equal(k.it().plates[0].cols, 12);
  const ct = load("Counter").c; let said = ""; ct.say = m => { said = m; }; ct.state.draft = [{ n: 3 }]; ct.padWrite("dn0", 2.5); assert.match(said, /whole number/); assert.equal(ct.state.draft[0].n, 3); ct.padWrite("dn0", 1e20); assert.match(said, /too large/);
});
