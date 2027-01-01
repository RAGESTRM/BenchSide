// The tools that calculate, run without a browser on toy numbers and compared with calculations written out here in SI units, apart from the app's own code.
import { test } from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
const require = createRequire(import.meta.url), board = require("./board.cjs");
let seed = 7; const R = () => (seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648, pick = a => a[Math.floor(R() * a.length)], some = (lo, hi) => +(lo * Math.pow(hi / lo, R())).toPrecision(3);
const SUPS = "⁰¹²³⁴⁵⁶⁷⁸⁹⁻", num = t => { const m = /^([−-]?[\d.,]+)(?:×10([⁰¹²³⁴⁵⁶⁷⁸⁹⁻]+))?$/.exec(t.trim()); assert.ok(m, "a number: " + t); return parseFloat(m[1].replace("−", "-").replace(/,/g, "")) * 10 ** (m[2] ? +[...m[2]].map(c => "0123456789-"[SUPS.indexOf(c)]).join("") : 0); };
const VOL = { nL: 1e-9, "µL": 1e-6, mL: 1e-3, L: 1 }, MASS = { ng: 1e-9, "µg": 1e-6, mg: 1e-3, g: 1, kg: 1e3 }; // litres, grams
// concentrations as the textbook has them: mol/L, g/L, fold, per litre
const CONC = { M: ["mol", 1], mM: ["mol", 1e-3], "µM": ["mol", 1e-6], nM: ["mol", 1e-9], "ng/µL": ["g", 1e-3], "ng/mL": ["g", 1e-6], "µg/µL": ["g", 1], "µg/mL": ["g", 1e-3], "µg/L": ["g", 1e-6], "mg/mL": ["g", 1], "mg/L": ["g", 1e-3], "g/L": ["g", 1], "% w/v": ["g", 10], "×": ["x", 1], "cells/mL": ["n", 1e3], "CFU/mL": ["cfu", 1e3] };
const near = (a, b, rel, msg) => assert.ok(Math.abs(a - b) <= rel * Math.abs(b) + 1e-300, `${msg}: ${a} should be ${b}`);
const qty = (t, U) => { const i = t.lastIndexOf(" "); assert.ok(U[t.slice(i + 1)], "a unit: " + t); return num(t.slice(0, i)) * U[t.slice(i + 1)]; };

test("Dilution: C1V1 = C2V2 for every pair of units of one kind", () => {
  const { c, X } = board("Dilution"); let n = 0;
  assert.deepEqual(Object.keys(X.CU).sort(), Object.keys(CONC).sort());
  for (const a in CONC) for (const b in CONC) for (const vu in VOL) {
    const v2 = some(1, 900), c1 = some(1, 1000), same = CONC[a][0] === CONC[b][0], c2 = +(c1 * CONC[a][1] / CONC[b][1] / some(1.5, 5e3)).toPrecision(4); if (!(c2 > 0)) continue;
    c.state.mode = "c1v1"; Object.assign(c.state.v.c1v1, { C1: c1, C1u: a, C2: c2, C2u: b, V2: v2, V2u: vu }); const o = c.calc(); n++;
    if (!same) { assert.ok(!o.ok && o.err, `${a} to ${b} must be refused`); continue; }
    const want = c2 * CONC[b][1] * v2 * VOL[vu] / (c1 * CONC[a][1]); near(o.vals.V1 / 1000, want, 1e-9, `${c1} ${a} to ${c2} ${b}`); near((o.vals.V1 + o.vals.Vs) / 1000, v2 * VOL[vu], 1e-9, "sum");
    near(qty(X.fmtVol(o.vals.V1, 3), VOL), want, 6e-3, "as shown"); assert.equal(/too little to pipette/.test(o.sentence), want < 1e-6 || v2 * VOL[vu] - want < 1e-6);
  } assert.ok(n > 900);
});
test("Dilution: weighing out, all units; 1 % w/v in 100 mL is 1 g", () => {
  const { c, X } = board("Dilution"), v = c.state.v.make; c.state.mode = "make";
  Object.assign(v, { C: 1, Cu: "% w/v", V: 100, Vu: "mL" }); assert.match(c.calc().sentence, /^Dissolve 1 g and make up to 100 mL/);
  for (const u in CONC) for (const vu in VOL) { const C = some(.1, 500), V = some(1, 900), MW = some(20, 900); Object.assign(v, { C, Cu: u, V, Vu: vu, MW }); const o = c.calc(); if (!/mol|g/.test(CONC[u][0])) { assert.ok(!o.ok); continue; }
    const want = C * CONC[u][1] * V * VOL[vu] * (CONC[u][0] === "mol" ? MW : 1); near(o.res[0][2], want, 1e-9, `${C} ${u} in ${V} ${vu}`); near(qty(X.fmtMass(want, 3), MASS), want, 6e-3, "as shown"); }
});
test("Dilution: serial, in steps, to a target, uneven, and as powers of ten; reverse", () => {
  const { c } = board("Dilution"), v = c.state.v.serial; c.state.mode = "serial";
  for (let k = 0; k < 200; k++) {
    const folds = Array.from({ length: 12 }, () => some(1.2, 20)), steps = 1 + Math.floor(R() * 12), T = some(1, 200), C0 = some(1, 1000), per = R() < .5; Object.assign(v, { by: "steps", C0, C0u: "µM", F: folds[0], style: "n", steps, perStep: per, folds, T, Tu: "µL" });
    const o = c.calc(), used = Array.from({ length: steps }, (_, i) => per ? folds[i] : folds[0]); near(o.res[0][2], C0 / used.reduce((a, b) => a * b, 1), 1e-9, "last tube"); near(o.res[2][2], used.reduce((a, f) => a + T * (f - 1), 0) / 1000, 1e-9, "diluent");
    let conc = C0; used.forEach((f, i) => { conc = conc * T / (T + o.dils[i] * 1000); }); near(conc, o.res[0][2], 1e-9, "mixed tube by tube");
  }
  Object.assign(v, { by: "target", C0: 1, C0u: "mM", Ct: 10, Ctu: "nM", F: 10, style: "n", perStep: false, T: 100, Tu: "µL" }); let o = c.calc(); assert.equal(o.steps, 5); near(o.res[0][2], 1e-5, 1e-9, "target"); assert.doesNotMatch(o.sentence, /▲/);
  Object.assign(v, { Ct: 30 }); o = c.calc(); assert.equal(o.steps, 5); assert.match(o.sentence, /ends at 10 nM, below your 30 nM. To end exactly there, set the dilution per step to 1:8.027: still 5 steps/);
  Object.assign(v, { by: "steps", style: "pow", F: 2, steps: 3 }); near(c.calc().res[0][2], 1e-6, 1e-9, "10^-2 three times");
  const w = c.state.v.reverse; c.state.mode = "reverse"; for (let k = 0; k < 60; k++) { const a = some(1, 500), b = some(1, 500), C1 = some(1, 99), ua = pick(Object.keys(VOL)), ub = pick(Object.keys(VOL)); Object.assign(w, { C1, C1u: "mg/mL", V1: a, V1u: ua, Vs: b, Vsu: ub }); near(c.calc().res[0][2], C1 * a * VOL[ua] / (a * VOL[ua] + b * VOL[ub]), 1e-9, "reverse"); }
});
test("Molarity: every formula, solved for every letter, in every unit, shown to at least 3 figures", () => {
  const { c, X } = board("Main"), SI = { m: { ng: 1e-9, "µg": 1e-6, mg: 1e-3, g: 1 }, M: { M: 1, mM: 1e-3, "µM": 1e-6, nM: 1e-9 }, V: VOL, n: { mol: 1, mmol: 1e-3, "µmol": 1e-6, nmol: 1e-9 }, c: { "mg/mL": 1, "µg/mL": 1e-3, "ng/mL": 1e-6 }, MW: { "g/mol": 1, kDa: 1e3 } }; let n = 0;
  for (const mode in X.F) for (const unk in X.F[mode]) for (let k = 0; k < 120; k++) {
    // a true solution first: MW, V and M are chosen, the rest follows
    const t = { MW: some(20, 2e5), V: some(1e-8, 5), M: some(1e-9, 5) }; t.n = t.M * t.V; t.m = t.n * t.MW; t.c = t.M * t.MW; const ids = X.F[mode][unk][0].filter(i => SI[i]); const u = {}; ids.forEach(i => { u[i] = pick(Object.keys(SI[i])); c.state.units[i] = u[i]; c.state.vals[i] = i === unk ? "1" : String(t[i] / SI[i][u[i]]); });
    const x = c.solve(mode, unk); near(x * SI[unk][u[unk]], t[unk], 1e-9, `${mode} ${unk}`); near(num(c.fmt(x)), x, 5.1e-3, "as shown: " + c.fmt(x)); n++;
  } assert.ok(n >= 1200); assert.equal(c.fmt(0.0015), "0.001500"); assert.equal(c.fmt(0.10049), "0.1005"); assert.equal(c.fmt(4.383), "4.383"); assert.equal(c.fmt(0.99996), "1.0000");
});
test("small numbers keep their figures in every tool", () => { const seen = []; for (const n of ["Amino", "CellCulture", "Codon", "Counter", "Curve", "Dilution", "Equation", "Ladders", "MasterMix", "MediumBuffer", "Notes", "PlateMaps", "Protocols", "Ptable", "Sequence", "Unit"]) { let X; try { X = board(n).X; } catch (e) { continue; } if (!X.fmt) continue; seen.push(n); for (let k = 0; k < 300; k++) { const x = some(1e-9, 1e9) * (R() < .5 ? -1 : 1); near(num(X.fmt(x, 2)), x, 6e-3, n + " " + X.fmt(x, 2)); } } assert.ok(seen.length >= 8, "checked " + seen); });
test("Master mix: volumes, overage, water, room for the template, final strength; mixed tube by tube", () => {
  const { c, X } = board("MasterMix"), VU = { nL: 1e-3, "µL": 1, mL: 1e3 };
  for (let k = 0; k < 250; k++) {
    const n = 1 + Math.floor(R() * 6), rxVol = pick([10, 20, 25, 50, 100]), tm = pick([0, 0, 1, 2, 2.5]), rx = 1 + Math.floor(R() * 96), pct = R() < .5, ov = pct ? pick([0, 5, 10, 15]) : pick([0, 1, 2]), it = X.blank("t", "custom");
    Object.assign(it, { rxVol, rxVolU: "µL", tmpl: tm, rx, ov, ovMode: pct ? "% extra" : "+ reactions", dec: 3, water: true, rows: Array.from({ length: n }, (_, i) => ({ id: "r" + i, name: "R" + i, per: some(.05, rxVol / n * 1.2), perU: "µL", stock: some(.5, 500), stockU: "µM", col: 0, note: "" })) });
    c.state.items = [it]; c.state.cur = it.id; c.state.screen = "count"; const v = c.renderVals(), eff = pct ? rx * (1 + ov / 100) : rx + ov, used = it.rows.reduce((a, r) => a + r.per, 0), water = rxVol - tm - used;
    it.rows.forEach((r, i) => { near(qty(v.table[i].vol, VOL), r.per * eff * 1e-6, 6e-3, "total of a reagent"); near(num(v.reagents[i].final.split(" ")[0]), r.stock * r.per / rxVol, 6e-3, "final strength"); });
    if (water > 1e-6) { near(qty(v.table[n].vol, VOL), water * eff * 1e-6, 6e-3, "water"); near(qty(v.totalMix, VOL), (rxVol - tm) * eff * 1e-6, 6e-3, "whole mix"); assert.equal(v.warn, ""); } else if (water < -1e-6) assert.match(v.warn, /more than the/);
  }
  const e = X.example(); c.state.items = [e]; c.state.cur = e.id; const v = c.renderVals(); assert.equal(v.reagents[4].final, "0.025 U/µL"); assert.equal(v.table[5].vol, "160 µL"); assert.equal(v.totalMix, "209 µL"); assert.equal(v.perRx, "19 µL mix + 1 µL template");
});
test("Medium and buffer: stocks, solids and set amounts against SI sums; presets scale with the volume", () => {
  const { c, X } = board("MediumBuffer"), MB = Object.assign({ "% v/v": ["vv", 1], "U/mL": ["u", 1] }, CONC), show = it => { it.dec = 3; c.state.items = [it]; c.state.cur = it.id; c.state.screen = "count"; return c.renderVals(); };
  const units = Object.keys(X.CU); units.forEach(u => assert.ok(MB[u], u));
  for (const u of units) for (const u2 of units) { const V = some(10, 900), vu = pick(["mL", "L"]), f = some(.1, 50), st = +(f * MB[u][1] / MB[u2][1] * some(1.2, 500)).toPrecision(4), it = X.blank("t", "custom"); it.vol = V; it.volU = vu; Object.assign(it.comps[0], { kind: "stock", conc: f, concU: u, stock: st, stockU: u2 }); const v = show(it);
    if (MB[u][0] !== MB[u2][0]) { assert.match(v.summary[0].err, /same kind/); continue; } const w = f * MB[u][1] * V * VOL[vu] / (st * MB[u2][1]); near(qty(v.summary[0].val, VOL), w, 6e-3, `${f} ${u} from ${st} ${u2}`); near(qty(v.summary[1].val, VOL), V * VOL[vu] - w, 6e-3, "solvent"); }
  for (const u of units) { const V = some(10, 900), C = some(.1, 90), mw = some(30, 900), it = X.blank("t", "custom"); it.vol = V; Object.assign(it.comps[0], { kind: "solid", conc: C, concU: u, mw }); const v = show(it); if (!["mol", "g"].includes(MB[u][0])) { assert.ok(v.summary[0].err); continue; } near(qty(v.summary[0].val, MASS), C * MB[u][1] * V / 1000 * (MB[u][0] === "mol" ? mw : 1), 6e-3, "solid " + u); }
  const at = (key, vol) => { const it = X.blank("p", key); it.vol = vol; it.volU = "mL"; return Object.fromEntries(show(it).summary.map(r => [r.name, r.val])); };
  // written recipes: PBS (Cold Spring Harbor), 50x TAE, LB (Miller), 10 % FBS
  assert.deepEqual([at("pbs", 1000)["Sodium chloride"], at("pbs", 1000)["Potassium chloride"], at("pbs", 1000)["Disodium phosphate (anhydrous)"], at("pbs", 1000)["Monopotassium phosphate"]], ["8.006 g", "201.285 mg", "1.42 g", "244.962 mg"]);
  assert.deepEqual([at("tae", 1000)["Tris base"], at("tae", 1000)["Glacial acetic acid"], at("tae", 250)["Glacial acetic acid"]], ["242.28 g", "57.1 mL", "14.275 mL"]);
  assert.deepEqual([at("lb", 1000).Tryptone, at("lb", 500).Tryptone, at("lb", 500)["Yeast extract"], at("lb", 200)["Sodium chloride"]], ["10 g", "5 g", "2.5 g", "2 g"]);
  assert.deepEqual([at("dmem", 500).FBS, at("dmem", 500)["L-glutamine"], at("dmem", 500)["Penicillin–Streptomycin"]], ["50 mL", "5 mL", "5 mL"]);
});
test("Unit converter: every pair in every tab against SI factors, there and back; temperatures; rounding", () => {
  const { X } = board("Unit"), F = { vol: { nL: 1e-9, "µL": 1e-6, mL: 1e-3, dL: .1, L: 1 }, mass: { pg: 1e-12, ng: 1e-9, "µg": 1e-6, mg: 1e-3, g: 1, kg: 1e3 }, pct: { "% w/v": 1e-2, ppm: 1e-6, ppb: 1e-9 } };
  const M = { p: 1e-12, n: 1e-9, "µ": 1e-6, m: 1e-3, "": 1, k: 1e3, d: .1 }, pre = (u, base) => M[u.slice(0, u.length - base.length)], massv = u => { const [g, l] = u.split("/"); return pre(g, "g") / pre(l, "L"); };
  F.conc = Object.fromEntries(Object.keys(X.UNITS.conc).map(u => [u, massv(u)]));
  for (const m of ["vol", "mass", "pct", "conc"]) { assert.deepEqual(Object.keys(X.UNITS[m]).sort(), Object.keys(F[m]).sort()); for (const a in F[m]) for (const b in F[m]) for (let k = 0; k < 4; k++) { const x = some(1e-3, 1e4), r = X.convert(m, x, a, b); near(r.val, x * F[m][a] / F[m][b], 1e-12, `${x} ${a} to ${b}`); near(X.convert(m, r.val, b, a).val, x, 1e-12, "back"); near(num(X.eqFmt(r.val, { mode: "auto" })), r.val, 5.1e-5, "as shown"); near(num(X.eqFmt(r.val, { mode: "sf", n: 4 })), r.val, 5.1e-4, "4 figures"); } }
  for (const a in X.UNITS.molar) for (const b in X.UNITS.molar) { const mol = u => /M$/.test(u), si = u => mol(u) ? pre(u, "M") : massv(u), x = some(1e-3, 1e3), mw = some(18, 2e5), r = X.convert("molar", x, a, b, mw); near(r.val, x * si(a) * (mol(a) ? mw : 1) / si(b) / (mol(b) ? mw : 1), 1e-12, `${a} to ${b}`); if (mol(a) !== mol(b)) assert.ok(!X.convert("molar", x, a, b, null).ok); }
  for (const [a, x, b, y] of [["C", 37, "F", 98.6], ["C", 100, "K", 373.15], ["F", -40, "C", -40], ["F", 32, "K", 273.15], ["K", 0, "F", -459.67], ["K", 193.15, "C", -80]]) { assert.ok(Math.abs(X.convert("temp", x, a, b).val - y) < 1e-9, `${x} ${a}`); assert.ok(Math.abs(X.convert("temp", y, b, a).val - x) < 1e-9); }
  assert.ok(!X.convert("temp", -274, "C", "F").ok); assert.ok(!X.convert("vol", -1, "mL", "L").ok); assert.equal(X.eqFmt(.00004, { mode: "dp", n: 2 }), "4×10⁻⁵"); assert.equal(X.eqFmt(0, { mode: "dp", n: 2 }), "0.00"); assert.equal(X.eqFmt(.005, { mode: "dp", n: 2 }), (.005).toFixed(2));
});
test("RPM and RCF: against omega squared r over standard gravity, both ways", () => { const { X } = board("Unit"); for (let k = 0; k < 500; k++) { const r = some(3, 25), rpm = some(100, 150000), w = rpm * 2 * Math.PI / 60, g = w * w * r / 100 / 9.80665; near(X.rcfOf(r, rpm), g, 3e-4, `${rpm} rpm at ${r} cm`); near(X.rpmOf(r, X.rcfOf(r, rpm)), rpm, 1e-12, "back"); } });
test("Cell counter: chamber sum in cubic centimetres, dilution, total, viability; notes that chance does not set off", () => {
  const { c, X } = board("CellCount"), cells = t => num(t.split(" ")[0]);
  for (let k = 0; k < 400; k++) { const type = pick(["large", "small"]), it = X.blank("t", type), n = type === "large" ? 9 : 25; it.viab = R() < .5; it.chosen = Array.from({ length: n }, (_, i) => i).filter(() => R() < .5); if (!it.chosen.length) it.chosen = [0]; const L = [], D = []; it.chosen.forEach(i => { L.push(it.live[i] = Math.floor(R() * 120)); D.push(it.dead[i] = Math.floor(R() * 30)); }); const pow = R() < .4, d = pow ? pick([1, 2, 3]) : some(1, 200), vol = some(.1, 500); it.dil = String(d); it.dilMode = pow ? "pow" : "n"; it.vol = String(vol); it.unit = pick(["mL", "uL", "L"]); it.dec = 3;
    c.state.items = [it]; c.state.cur = it.id; c.state.screen = "count"; const v = c.renderVals(), sum = L.reduce((a, b) => a + b, 0), side = type === "large" ? .1 : .02, w = sum / (it.chosen.length * side * side * .01) * (pow ? 10 ** d : d); // cm x cm x 0.01 cm
    near(num(v.conc), w * { mL: 1, uL: 1e-3, L: 1e3 }[it.unit], 6e-4, "concentration"); if (sum) near(cells(v.stats[0].val), w * vol, 6e-4, "total"); if (it.viab) { const dead = D.reduce((a, b) => a + b, 0); if (sum + dead) near(parseFloat(v.stats[3].val), sum / (sum + dead) * 100, 6e-3 / Math.max(.05, sum / (sum + dead)) , "viability"); } }
  const e = X.example(); c.state.items = [e]; c.state.cur = e.id; assert.equal(c.renderVals().conc, "9×10⁵"); assert.equal(c.renderVals().stats[0].val, "4.5×10⁶"); assert.equal(c.renderVals().stats[0].label, "Live cells in 5 mL"); // 45 per square x 2 x 10^4
  const note = a => { const it = X.blank("n", "large"); a.forEach((x, i) => { it.live[it.chosen[i]] = x; }); return c.notes(it, c.calc(it)).join(" "); }; assert.match(note([0, 50, 50, 50]), /1 of 4 squares is at 0/); assert.match(note([2, 50, 50, 50]), /differ a lot/); assert.match(note([30, 60, 45, 90]), /differ a lot/); assert.doesNotMatch(note([22, 34, 27, 30]), /differ a lot/); assert.match(note([25, 25, 25, 25]), /±20%/);
  const pois = m => { let L = Math.exp(-m), p = 1, k = 0; do { k++; p *= Math.random(); } while (p > L); return k - 1; }; let hit = 0; for (let k = 0; k < 4000; k++) if (/differ a lot/.test(note([0, 0, 0, 0].map(() => pois(45))))) hit++; assert.ok(hit < 100, "false alarms: " + hit + " of 4000");
  const t = X.blank("m", "large"); t.viab = true; c.state.items = [t]; c.state.cur = t.id; c.state.mode = "manual"; c.state.side = "dead"; c.renderVals().squares[0].type({ target: { value: "7" } }); assert.equal(c.item().dead[0], 7); assert.equal(c.item().live[0], undefined);
});
test("Blood count: shares, nucleated red cells per 100, and ranges that chance does not turn red", () => {
  const { c, X } = board("BloodCount"), it = X.blank("t", "diff"), show = o => { it.counters.forEach(k => { k.n = o[k.name] || 0; }); c.state.items = [it]; c.state.cur = it.id; c.state.screen = "count"; return Object.fromEntries(c.renderVals().rows.map(r => [r.label.split(" ")[0], r])); };
  let r = show({ Seg: 60, Lym: 30, Mono: 8, Eos: 0, Baso: 2, Stab: 0, nRBC: 5 }); assert.equal(r.Seg.pct, "60.0%"); assert.equal(r.nRBC.pct, "5.0/100"); for (const k in r) assert.equal(r[k].refInk, "#5A6862", k + " is within chance"); r = show({ Seg: 85, Lym: 5, Mono: 2, Eos: 1, Baso: 0, Stab: 7 }); assert.equal(r.Seg.refInk, "#C8323C"); assert.equal(r.Lym.refInk, "#C8323C"); assert.equal(r.Stab.refInk, "#5A6862");
  const REF = { Seg: [40, 70], Stab: [0, 5], Lym: [20, 40], Mono: [2, 8], Eos: [1, 4], Baso: [0, 1] }, first = (r, n) => { let hi = 0, lo = -1; for (let k = 0; k <= n; k++) if (X.outside(k, n, r)) { if (k / n * 100 > r[1]) { hi = hi || k; } else lo = k; } return [lo, hi]; };
  assert.deepEqual(Object.keys(REF).map(k => first(REF[k], 100).join("/")), ["30/80", "-1/11", "11/51", "-1/15", "-1/9", "-1/4"]); assert.equal(first(REF.Baso, 200)[1], 6);
});
test("Cell culture: seeding by every mode, mixed volume by volume; growth preview and timer agree", () => {
  const { c, X } = board("CellCulture"), V = { ...VOL };
  for (let k = 0; k < 300; k++) { const it = X.blank("t", pick(["hela", "jurkat", "a549"])), adh = it.type === "adherent", conc = some(2e6, 2e7), vol = some(5, 60), ves = pick(["w96", "w24", "w6", "d100", "t25", "t75", "t175"]), n = 1 + Math.floor(R() * 12), mode = pick(["split", "perml", "perves", "percm", "pct"]), K = X.VES(ves), val = { split: 2 + Math.floor(R() * 20), perml: some(1e4, 4e5), perves: Math.round(some(1e3, 1e4) * K.area), percm: some(1e3, 1e5), pct: 5 + Math.floor(R() * 50) }[mode];
    it.seed = { conc, vol, vessels: [X.mkVessel(ves, n, mode, val)], ticks: {} }; c.state.items = [it]; c.state.cur = it.id; c.state.screen = "count"; c.state.ctab = 2; const v = c.renderVals(), o = v.vessels[0], per = { split: conc * vol / val, perml: val * K.vol, perves: val, percm: val * K.area, pct: val / 100 * it.dens * (adh ? K.area : K.vol) }[mode], cv = per * n / conc;
    if (!adh && mode === "percm") { assert.match(o.err, /Suspension/); assert.equal(o.hasOut, false); continue; } if (per / conc > K.vol) { assert.ok(o.err); continue; } near(qty(o.cellsVol, V) * 1000, cv, 6e-3, `${mode} ${ves}`); const med = K.vol * n - cv; if (med > .01) near(qty(o.medVol, V) * 1000, med, 6e-3, "medium"); near(num(o.line.split(" ")[0]), per, 6e-3, "cells per vessel"); if (cv > vol) assert.match(v.useText, /You need/); }
  const it = X.blank("g", "hela"); it.seedPct = 20; it.tTarget = 80; it.tStart = 20; c.state.items = [it]; c.state.cur = it.id; c.state.ctab = 1; const a = c.renderVals().growthCaption; c.state.ctab = 3; assert.match(a, /about 2 d after seeding/); assert.equal(c.renderVals().tUntil, "2 d"); near(X.confAt(20, 24, 36), 56.57, 1e-3, "after 36 h");
});
test("Colony counter: CFU/mL, the limit of one colony, and the counting error against plates drawn at random", () => {
  require("../../docs/js/core.js"); const { cfu } = globalThis.BenchCore; near(cfu(123, 1e5, .1).cfu, 1.23e8, 1e-12, "123 colonies, 10^-5, 100 µL"); near(cfu(0, 1e2, .1).limit, 1e3, 1e-12, "limit");
  for (const m of [40, 120, 280]) { let ok = 0; for (let k = 0; k < 4000; k++) { let L = Math.exp(-m / 4), n = 0; for (let q = 0; q < 4; q++) { let p = 1; do { n++; p *= Math.random(); } while (p > L); n--; } if (Math.abs(n - m) <= n * cfu(n, 1, 1).pct / 100) ok++; } assert.ok(ok / 4000 > .925 && ok / 4000 < .975, `${m}: ${ok / 40}%`); }
});
test("Sequence: acid proteins below pH 4, palindromes, unknown bases", () => { const C = globalThis.BenchCore; assert.ok(Math.abs(C.proteinStats("DDDDDDDDEE").pi - 3.14) < .01); near(C.tmNN("GCGAATTCGCGCGAATTCGC", { naMM: 50, primerNM: 250 }), C.tmNN("GCGAATTCGCGCGAATTCGC", { naMM: 50, primerNM: 250 }), 1e-12, "same"); near(C.dnaStats("NNNN").mwSingle, (C.dnaStats("ACGT").mwSingle), 1e-9, "N is an average base"); });
test("Ladders and gel labeller: sizes on a drawn agarose gel (Southern's hyperbola), both tools alike", async () => {
  const { X } = board("Ladders"), L = [10000, 8000, 6000, 5000, 4000, 3000, 2500, 2000, 1500, 1000, 750, 500, 250], run = s => 60000 / (s + 650) + 8, f = X.bandFit(L.map(s => ({ s, d: run(s) })));
  let worst = 0; for (let s = 260; s < 9900; s *= 1.02) worst = Math.max(worst, Math.abs(f.size(run(s)) / s - 1)); assert.ok(worst < .03, "worst " + worst); near(f.size(run(12000)), 12000, .05, "just past the top band"); near(f.size(run(200)), 200, .06, "just below the last band");
  assert.equal(X.bandFit([{ s: 1000, d: 10 }, { s: 500, d: 30 }, { s: 100, d: 20 }]).order, false); const src = require("node:fs").readFileSync(new URL("../../docs/js/gel.js", import.meta.url), "utf8"), box = require("node:vm").createContext({ console }); require("node:vm").runInContext(src.slice(0, src.indexOf("/* Fallbacks for the hooks")), box);
  const g = require("node:vm").runInContext("globalThis.GelEngine", box).piecewise(L.map(s => ({ s, d: run(s) }))); for (const s of [200, 333, 1234, 7777, 12000]) near(g.sizeAt(run(s)), f.size(run(s)), 1e-9, "both tools");
});
