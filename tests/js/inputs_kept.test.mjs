// A tap may change only what it names. Units, styles, tabs and picks must never change a number somewhere else.
import test from "node:test"; import assert from "node:assert/strict"; import { createRequire } from "node:module";
const board = createRequire(import.meta.url)("./board.cjs"), near = (a, b, m) => assert.ok(Math.abs(a / b - 1) < 1e-9, `${m}: ${a}, right ${b}`);

test("Dilution: the 1:n / 10^-n button never changes the dilution", () => {
  for (const F of [1.5, 2, 3, 5, 10, 25, 1000, 2.7]) for (const per of [false, true]) {
    const { c } = board("Dilution"); c.state.mode = "serial";
    const v = Object.assign({}, c.state.v.serial, { style: "n", F, C0: 100, C0u: "mM", T: 100, by: "steps", steps: 4, perStep: per, folds: Array.from({ length: 12 }, (_, i) => F + i) }); c.state.v = Object.assign({}, c.state.v, { serial: v });
    const end = () => c.calc().res[0][2], was = end();
    c.renderVals().toggleStyle(); near(end(), was, "10^-n of " + F); const r = c.renderVals(); assert.ok(r.foldText.length <= 6, r.foldText);
    if (per) { r.editFold(); assert.equal(c.state.pad, null); } else { r.editFold(); c.renderVals().padDone(); } near(end(), was, "opened and closed " + F);
    c.renderVals().toggleStyle(); near(end(), was, "back to 1:n of " + F); assert.equal(c.state.v.serial.F, F);
  }
  const { c } = board("Dilution"); c.state.mode = "serial"; c.state.v.serial.F = null; c.renderVals().toggleStyle(); assert.equal(c.state.v.serial.F, null);
});

test("Molarity: a new answer unit or another tab keeps every amount", () => {
  const { X, c: c0 } = board("Main"); const modes = X.MODES.map(m => m.id);
  for (const [mi, mode] of modes.entries()) for (const unk of Object.keys(X.F[mode])) for (const [u] of X.UNITS[unk]) for (let to = 0; to < modes.length; to++) if (to !== mi) {
    const { c } = board("Main"); c.setMode(mi); c.setUnknown(unk);
    const amount = k => Number(c.state.vals[k]) * c.factor(k, c.state.units[k]), was = c.solve(mode, unk) * c.factor(unk, c.state.units[unk]), others = Object.fromEntries(Object.keys(c.state.vals).filter(k => k !== unk).map(k => [k, amount(k)]));
    c.renderVals().resUnits.find(r => r.label === u).pick(); near(c.solve(mode, unk) * c.factor(unk, u), was, "answer in " + u);
    c.setMode(to); near(amount(unk), was, `${mode} ${unk} in ${u} to ${modes[to]}`); for (const k in others) near(amount(k), others[k], k);
  }
});
test("Molarity: no answer leaves no number behind", () => {
  const { c } = board("Main"); c.setMode(1); const unk = c.state.unknown.molarity, other = c.renderVals().tokens.length && ["n", "V"][0];
  c.state.vals = Object.assign({}, c.state.vals, { n: "" }); c.setUnknown(other); assert.equal(c.state.vals[unk], "");
  assert.ok(c.renderVals().rows.every(r => r.display.length < 10));
});

const pick = (c, id, name) => { c.state.sheet = "lib"; c.state.libFor = id; c.state.libQ = name; c.renderVals().lib.find(l => l.name === name).pick(); };
test("Medium / buffer: a second pick renames the row, an own name stays", () => {
  const { X, c } = board("MediumBuffer"); const it = X.blank("t", "custom"); c.state.items = [it]; c.state.cur = it.id; c.state.screen = "count";
  const id = it.comps[0].id, now = () => c.item().comps[0]; c.edit(n => { n.comps[0].kind = "solid"; n.comps[0].conc = 100; });
  pick(c, id, "Sodium chloride"); pick(c, id, "Potassium chloride"); assert.equal(now().name, "Potassium chloride"); assert.equal(c.renderVals().summary[0].name, "Potassium chloride");
  c.renderVals().comps[0].rename({ target: { value: "My salt" } }); pick(c, id, "Sodium chloride"); assert.equal(now().name, "My salt"); assert.match(c.renderVals().summary[0].sub, /Sodium chloride/);
  c.padWrite("mw" + id, 268.07); assert.match(c.renderVals().summary[0].sub, /268\.07/);
  const p = X.blank("p", "pbs"); delete p.comps[2].autoName; c.state.items = [p]; c.state.cur = p.id; const lib = X.REAG.find("disodium", null)[0][0]; pick(c, p.comps[2].id, lib); assert.equal(c.item().comps[2].name, lib); // a recipe saved before this version
});
test("Medium / buffer: the wanted unit never touches a stock that has a value or a unit of its own", () => {
  const { X, c } = board("MediumBuffer"); const units = Object.keys(X.CU);
  const setUnit = (field, u) => { c.state.sheet = "unit"; c.state.unitFor = { cid: c.item().comps[0].id, field, kind: "conc" }; c.renderVals().unitGroups.flatMap(g => g.units).find(b => b.label === u).pick(); };
  const start = o => { const it = X.blank("t", "custom"); Object.assign(it.comps[0], o); c.state.items = [it]; c.state.cur = it.id; c.state.screen = "count"; };
  for (const a of units) for (const b of units) { start({ conc: 10, concU: "mM", stock: 100, stockU: a }); setUnit("concU", b); assert.equal(c.item().comps[0].stockU, a); setUnit("concU", b); assert.equal(c.item().comps[0].stockU, a); }
  start({ conc: 10, concU: "mM", stock: 100, stockU: "mM" }); setUnit("concU", "µM"); near(parseFloat(c.renderVals().summary[0].val), 50, "µL");
  start({ conc: .5, concU: "mM", stock: null, stockU: "mM" }); setUnit("stockU", "M"); setUnit("concU", "µM"); assert.equal(c.item().comps[0].stockU, "M");
  start({ conc: null, concU: "mM", stock: null, stockU: "mM" }); setUnit("concU", "mg/mL"); assert.equal(c.item().comps[0].stockU, "mg/mL"); // untouched: it follows
});
test("Medium / buffer: what a recipe is filled up with", () => {
  const { X, c } = board("MediumBuffer");
  for (const k of Object.keys(X.PRESETS)) assert.match(X.blank("x", k).solvent, k === "dmem" ? /^DMEM/ : /^Deionised water$/);
  const show = it => { c.state.items = [it]; c.state.cur = it.id; c.state.screen = "count"; return c.renderVals(); };
  assert.equal(show(X.blank("x", "dmem")).askSolvent, false);
  const old = Object.assign(X.blank("x", "dmem"), { solvent: "Deionised water" }); let v = show(old); assert.equal(v.askSolvent, true); assert.equal(c.item().solvent, "Deionised water"); v.solventDmem(); assert.match(c.item().solvent, /^DMEM/); assert.equal(c.renderVals().askSolvent, false);
  v = show(Object.assign(X.blank("x", "dmem"), { solvent: "Deionised water" })); v.solventKeep(); assert.equal(c.item().solvent, "Deionised water"); assert.equal(c.renderVals().askSolvent, false);
  v = show(X.blank("x", "pbs")); assert.equal(v.askSolvent, false); v.setSolvent({ target: { value: "Milli-Q" } }); assert.equal(c.renderVals().summary.at(-1).name, "Milli-Q"); c.renderVals().setSolvent({ target: { value: "" } }); assert.equal(c.renderVals().summary.at(-1).name, "Solvent");
});
test("Medium / buffer: every preset row opens as every kind, and a recipe broken by that opens again", () => {
  const { X, c } = board("MediumBuffer");
  for (const k of Object.keys(X.PRESETS)) for (let i = 0; i < X.PRESETS[k].comps.length; i++) for (const kind of ["stock", "solid", "fixed"]) for (const bad of [false, true]) {
    const it = X.blank("x", k); it.comps[i].kind = kind; if (bad) { it.comps[i].concU = "g"; it.comps[i].stockU = "mL"; it.comps[i].conc = 10; it.comps[i].stock = 20; } c.state.items = [it]; c.state.cur = it.id; c.state.screen = "count"; const v = c.renderVals();
    if (bad && kind !== "fixed") assert.match(v.summary[i].err, /[Cc]hoose a unit/);
  }
});
