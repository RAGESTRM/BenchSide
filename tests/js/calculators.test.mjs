// The number pad, ticks, rotors, liquids, log amounts and the other calculator repairs
import { test } from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
const require = createRequire(import.meta.url), load = require("./board.cjs");
require("../../docs/js/core.js"); require("../../docs/js/reagents.js");
const P = globalThis.BSPad, R = globalThis.BenchReagents, plain = v => JSON.parse(JSON.stringify(v));
const pad = (start, keys) => { let s = P.open(start); for (const k of keys) { const q = k === "x" ? P.exp(s) : k === "s" ? P.sign(s) : P.key(s, k === "<" ? "⌫" : k); if (q) s = Object.assign({}, s, q); } return P.done(s); };

test("pad: a power of ten is never lost by deleting", () => {
  assert.deepEqual(pad(1.5e-7, ""), { skip: true }); assert.deepEqual(pad(1.5e-7, "<<5"), { val: 15e-7 }); assert.ok(pad(1.5e-7, "x<").bad); assert.ok(pad(1.5e-7, "x<<").bad);
  assert.deepEqual(pad(1.5e-7, "x±3"), { val: 1.5e-3 }); assert.deepEqual(pad(1.5e-7, "2"), { val: 2 }); assert.deepEqual(pad(1.5e-7, "<<<"), { val: null }); assert.deepEqual(pad(null, "2x3"), { val: 2000 }); assert.ok(pad(null, "2x").bad); assert.deepEqual(pad(null, "2xx"), { val: 2 });
  for (const v of [1e-9, 2.5e-8, 6.02e23, -3e-12, 0.1, 14000, 0.30000000000000004]) assert.deepEqual(pad(v, ""), { skip: true });
});
test("pad: the sign key", () => {
  assert.deepEqual(pad(25, "s7"), { val: -7 }); assert.deepEqual(pad(null, "25s7"), { val: -7 }); assert.deepEqual(pad(-80, "s20"), { val: -20 }); assert.deepEqual(pad(25, "s"), { val: -25 }); assert.deepEqual(pad(37, "s460"), { val: -460 });
  assert.deepEqual(pad(null, "s"), { skip: true }); assert.deepEqual(pad(25, "ss"), { skip: true }); assert.deepEqual(pad(null, "s.5"), { val: -0.5 }); assert.deepEqual(pad(5, "s05"), { val: -5 });
});
const type = (c, t) => { for (const k of t) c.renderVals().keys.find(x => x.label === k).press(); };
test("pad: only Done stores, a tap beside it does not", () => {
  const { c } = load("Unit"); c.state.mode = "rpm"; Object.assign(c.state, { rpm: "14000", rot: "k24" }); c.renderVals().rboxes[0].pad(); type(c, "140"); c.renderVals().padCancel(); assert.equal(c.state.rpm, "14000"); assert.equal(c.state.pad, null);
});
test("RPM and RCF: an empty pad on the calculated box changes nothing", () => {
  const { c } = load("Unit"); c.state.mode = "rpm"; Object.assign(c.state, { rpm: "14000", rot: "k24" }); c.renderVals().rboxes[1].pad(); c.renderVals().padDone(); assert.equal(c.state.solve, "rcf"); assert.equal(c.state.rpm, "14000");
});
test("RPM and RCF: an old own radius never counts by itself", () => {
  const { c } = load("Unit"); c.state.mode = "rpm"; Object.assign(c.state, { rpm: "14000", rot: "k24", customR: "5" }); const pick = () => c.renderVals().rotGroups.at(-1).rows[0].pick();
  pick(); assert.equal(c.state.rot, "k24"); c.renderVals().padCancel(); assert.equal(c.state.rot, "k24"); pick(); type(c, "0"); c.renderVals().padDone(); assert.equal(c.state.rot, "k24"); pick(); c.renderVals().padDone(); assert.equal(c.state.rot, "k24");
  pick(); type(c, "9"); c.renderVals().padDone(); assert.equal(c.state.rot, "custom"); assert.equal(c.state.customR, "9");
});
test("RPM and RCF: Undo puts back only the deleted rotor", () => {
  const { c, win } = load("Unit"); let undo; win.BSApp = { toast: (a, b, f) => { undo = f; } }; c.state.mode = "rpm"; c.state.rotors = [{ id: "a", name: "A", r: 7 }, { id: "b", name: "B", r: 8 }]; c.state.rot = "a";
  c.renderVals().rotGroups[0].rows[0].del(); c.state.rotors = c.state.rotors.concat([{ id: "n", name: "New", r: 9 }]); c.state.rot = "n"; undo(); assert.deepEqual(plain(c.state.rotors.map(r => r.id)), ["a", "b", "n"]); assert.equal(c.state.rot, "n");
});
test("Unit converter: each tab rounds by itself, and never far off", () => {
  const { c } = load("Unit"); c.state.data.vol.val = "50"; c.state.data.vol.from = "µL"; c.state.data.vol.to = "mL"; c.renderVals().dpChips[1].pick(); let v = c.renderVals(); assert.equal(v.resText, "0.05"); assert.match(v.note, /5 % off/);
  c.state.data.vol.val = "1234"; assert.equal(c.renderVals().resText, "1.2"); c.state.mode = "mass"; assert.equal(c.renderVals().rndLabel, "Rounding: auto"); c.state.mode = "rpm"; Object.assign(c.state, { rot: "k24", rcf: "20000", solve: "rpm", rnds: { rpm: { mode: "sf", n: 1 } } }); assert.match(c.renderVals().rboxes[0].val, /^14[ ,]?593$/);
});
test("Dilution: equal start and target in any unit is refused, without a crash", () => {
  const { c } = load("Dilution"), U = [["M", 1], ["mM", 1e3], ["µM", 1e6], ["nM", 1e9]]; c.state.mode = "serial"; let n = 0;
  for (let k = 1; k < 1000; k++) for (const a of U) for (const b of U) { const v = c.state.v.serial; Object.assign(v, { by: "target", C0: +(k * a[1] / 1000).toPrecision(12), C0u: a[0], Ct: +(k * b[1] / 1000).toPrecision(12), Ctu: b[0], T: 10, F: 10, style: "n" }); const o = c.calc(); assert.ok(!o.ok && /same concentration/.test(o.hint), `${v.C0} ${a[0]} ${v.Ct} ${b[0]}`); n++; }
  c.renderVals(); assert.equal(n, 15984);
});
test("Dilution: another substance is another result", () => {
  const { c } = load("Dilution"); c.state.mode = "make"; Object.assign(c.state.v.make, { C: 100, Cu: "mM", V: 500, Vu: "mL", MW: 180.16, MWname: "Glucose" }); c.renderVals().saveResult(); c.state.v.make = Object.assign({}, c.state.v.make, { MWname: "Fructose" }); c.renderVals().saveResult();
  assert.equal(c.state.saved.length, 2); assert.match(c.state.saved[0].summary, /Fructose/); c.renderVals().saveResult(); assert.equal(c.state.saved.length, 2);
  Object.assign(c.state.v.make, { MW: 36.46, MWname: "Hydrochloric acid" }); assert.match(c.renderVals().sentence, /pure substance.*37 %.*4\.93 g.*4\.1[78] mL/);
});
test("liquids: the usual bottles have the molarity chemists know", () => {
  const M = n => { const [p, d] = R.liquids[n]; return d * 1000 * p / 100 / R.list.find(r => r[0] === n)[2]; };
  for (const [n, m] of [["Hydrochloric acid", 12], ["Sulfuric acid", 18], ["Nitric acid", 15.7], ["Phosphoric acid", 14.6], ["Perchloric acid", 11.6], ["Ammonia", 14.8], ["Acetic acid", 17.4], ["Formic acid", 26], ["Trifluoroacetic acid (TFA)", 13], ["2-Mercaptoethanol", 14.3], ["Formaldehyde", 13.4], ["Hydrogen peroxide", 9.8], ["DMSO", 14.1], ["Ethanol", 17.1]]) assert.ok(Math.abs(M(n) / m - 1) < 0.02, n + " " + M(n));
  for (const n in R.liquids) assert.ok(R.list.some(r => r[0] === n), n); assert.equal(R.liquidText("Sodium chloride", 1), ""); assert.equal(R.liquidText("constructor", 1), ""); assert.equal(R.list.find(r => /Myoglobin/.test(r[0]))[2], 17570);
});
test("Master mix: a tick belongs to its amount; old ticks too; a copy has none", () => {
  const { c } = load("MasterMix"); c.renderVals().makeExample(); let row = () => c.renderVals().table[0]; row().tick(); assert.ok(row().on); const was = row().vol; c.edit(n => { n.dec = 3; }); assert.ok(row().on);
  c.edit(n => { n.rx = 24; }); assert.ok(!row().on); assert.ok(row().sub.includes("was " + was), row().sub); c.edit(n => { n.rx = 10; }); assert.ok(row().on); c.edit(n => { n.rows[0].stock = 77; }); assert.ok(!row().on);
  const id = c.state.items[0].rows[1].id; c.state.items[0].done = { [id]: true, solv: true }; const r1 = () => c.renderVals().table[1]; assert.ok(r1().on); c.edit(n => { n.rx = 30; }); assert.ok(!r1().on); assert.ok(!c.renderVals().table.at(-1).on);
});
test("Master mix: another reaction size offers to scale, and only then scales", () => {
  const { c } = load("MasterMix"); c.renderVals().makeExample(); c.renderVals(); const per = c.state.items[0].rows.map(r => r.per), t = c.state.items[0].tmpl; c.renderVals().editRv(); type(c, "50"); c.renderVals().padDone();
  let v = c.renderVals(); assert.ok(v.askScale); assert.deepEqual(plain(c.state.items[0].rows.map(r => r.per)), plain(per)); v.scaleGo(); assert.deepEqual(plain(c.state.items[0].rows.map(r => r.per)), plain(per).map(x => +(x * 2.5).toPrecision(6))); assert.equal(c.state.items[0].tmpl, t * 2.5); assert.ok(!c.renderVals().askScale);
  c.renderVals().editRv(); type(c, "20"); c.renderVals().padDone(); assert.ok(c.renderVals().askScale); c.renderVals().scaleKeep(); assert.ok(!c.renderVals().askScale);
});
function recipe(o) { const { c, win } = load("MediumBuffer"); c.bsOpen({ create: "R" }); c.edit(n => { Object.assign(n, o); }); return { c, win }; }
const comp = o => Object.assign({ id: "c1", name: "NaCl", kind: "solid", conc: 20, concU: "mM", stock: null, stockU: "mM", mw: 58.44, mwName: "Sodium chloride", amt: null, amtU: "g", inVol: null, inVolU: "mL", col: 0, note: "" }, o);
test("Medium / buffer: units, typed volumes, over-full copies, ticks and liquids", () => {
  let { c, win } = recipe({ vol: 1500, volU: "mL", dec: 0, comps: [comp({ kind: "stock", stock: 1000, conc: 1.5 })] }); c.edit(n => { n.disp = { c1: "mL" }; }); assert.match(c.renderVals().summary[0].val, / mL$/); assert.match(c.renderVals().summary[0].sub, /to 1\.5 mM/);
  assert.match(c.renderVals().summary.at(-1).sub, /Fill up to 1500 mL/); assert.equal(c.renderVals().totalVol, "1500 mL"); c.edit(n => { n.comps[0].kind = "solid"; n.dec = 2; }); assert.match(c.renderVals().summary[0].val, / m?g$/);
  c.renderVals().summary[0].tick(); assert.ok(c.renderVals().summary[0].on); c.edit(n => { n.vol = 500; }); assert.ok(!c.renderVals().summary[0].on); assert.match(c.renderVals().summary[0].sub, /was .* m?g when ticked/);
  c.edit(n => { n.comps[0] = comp({ mw: 36.46, mwName: "Hydrochloric acid", conc: 100 }); }); assert.match(c.renderVals().summary[0].sub, /pure substance.*4\.93 g/);
  let text = ""; win.navigator.clipboard = { writeText: t => { text = t; } }; c.edit(n => { n.vol = 100; n.solvent = "Water"; n.comps = [comp({ kind: "fixed", amt: 150, amtU: "mL" })]; }); c.renderVals().copyRecipe(); assert.match(text, /^CHECK: .*150 mL.*100 mL/); assert.match(text, /Water\t—/); assert.ok(!/0 nL/.test(text));
});
test("Cell culture: a tick belongs to the cells it was set for", () => {
  const { c } = load("CellCulture"); c.renderVals().makeExample(); c.state.seedOpen = 3; c.state.screen = "count"; c.state.cur = c.state.items[0].id; c.state.ctab = 1; let v = c.renderVals(); if (!v.pip) { c.state.ctab = 2; v = c.renderVals(); } assert.ok(v.pip.length); v.pip[0].toggle(); assert.ok(c.renderVals().pip[0].done);
  c.edit(n => { n.seed.conc = n.seed.conc * 2; }); assert.ok(!c.renderVals().pip[0].done); assert.match(c.renderVals().pip[0].text, /^Amount changed: was/);
});
test("Calibration curve: log10 amounts", () => {
  const { X, c } = load("Curve"), it = { model: "linear", weight: "", sig: 5, xLabel: "log10 copies", yLabel: "Ct", pts: [[2, 30.47], [3, 27.13], [4, 23.81], [5, 20.49], [6, 17.17]].map(p => ({ x: p[0], y: p[1] })), samples: [], logAmt: true }, f = X.fitOf(it), x0 = f.inv(27.2), r = X.cvSample(it, f, { dir: "yx", val: 27.2, dil: 2 });
  assert.ok(Math.abs(+r.text - (x0 + Math.log10(2))) < 1e-4); assert.ok(r.sub.includes("amount " + X.sg(2 * 10 ** x0, it))); const low = X.cvSample(it, f, { dir: "yx", val: 38, dil: 1 }); assert.ok(+low.text < 0); assert.ok(!/no measurable/.test(low.warn)); assert.ok(X.fitOf(Object.assign({}, it, { weight: "x2" })).weight === "");
});
test("Calibration curve: looking at a fitted value or the formula keeps the fit", () => {
  const { X, c } = load("Curve"); const b = X.blank("MM", X.PRESETS.find(p => p.id === "mm")); c.state.items = [b]; c.state.cur = b.id; c.state.screen = "count"; assert.ok(b.fitted); let v = c.renderVals(); v.cparams[0].pad(); c.renderVals().padDone(); assert.ok(c.state.items[0].fitted);
  c.renderVals().openFormula(); c.renderVals().saveFm(); assert.ok(c.state.items[0].fitted); c.renderVals().cparams[0].pad(); type(c, "50"); c.renderVals().padDone(); assert.ok(!c.state.items[0].fitted); assert.match(c.renderVals().samples[0].warn, /not fitted/);
});
