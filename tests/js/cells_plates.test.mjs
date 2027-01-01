// Trypan blue, the two culture types, dilution series on a plate, and several wells at once.
import test from "node:test"; import assert from "node:assert/strict"; import { createRequire } from "node:module";
const board = createRequire(import.meta.url)("./board.cjs"), J = x => JSON.parse(JSON.stringify(x ?? null));
const open = (c, it) => { c.state.items = [it]; c.state.cur = it.id; c.state.screen = "count"; };

test("Cell counter: live / dead without a dilution says so under the result, and never changes it by itself", () => {
  const { X, c } = board("CellCount"); open(c, X.blank("t", "large")); const see = () => c.renderVals();
  assert.equal(see().dyeWarn, false); c.edit(n => { n.viab = true; n.live = { 0: 25, 2: 25, 6: 25, 8: 25 }; });
  assert.equal(see().dyeWarn, true); assert.equal(c.item().dil, "1"); assert.match(see().dilHelp, /equal volumes.*2/i); const a = c.calc(c.item()).perMl; assert.equal(a, 250000);
  see().dyeSet(); assert.equal(c.item().dil, "2"); assert.equal(see().dyeWarn, false); assert.equal(c.calc(c.item()).perMl, 500000);
  c.edit(n => { n.dil = "10"; }); assert.equal(see().dyeWarn, false); c.edit(n => { n.viab = false; n.dil = "1"; }); assert.equal(see().dyeWarn, false);
});

const type = (c, t) => c.renderVals().types.find(x => x.label === t).pick(), line = (c, n) => { c.state.sheet = "lines"; c.renderVals().lines.find(x => x.name.startsWith(n)).pick(); };
test("Cell culture: the density belongs to the culture type", () => {
  const { X, c } = board("CellCulture"); const it = X.blank("t", "hela"); it.seed = { conc: 1e6, vol: 10, vessels: [X.mkVessel("t75", 1, "percm", 4e4), X.mkVessel("t75", 1, "pct", 20)], ticks: {} }; open(c, it); c.state.seedOpen = 2;
  type(c, "Suspension"); assert.equal(c.item().dens, null); assert.equal(c.item().line, "custom"); assert.equal(c.item().seed.vessels[0].mode, "perml"); assert.equal(c.item().seed.vessels[0].val, null);
  assert.match(c.renderVals().vessels[1].err, /maximum density/); c.state.sheet = "mode"; c.state.sheetFor = c.item().seed.vessels[0].id; assert.ok(!c.renderVals().modeOpts.some(m => /cm²/.test(m.label)));
  type(c, "Adherent"); assert.equal(c.item().dens, 1e5); assert.deepEqual(J([c.item().seed.vessels[0].mode, c.item().seed.vessels[0].val]), ["percm", 4e4]);
  type(c, "Suspension"); c.padWrite("dens", 2e6); type(c, "Adherent"); type(c, "Suspension"); assert.equal(c.item().dens, 2e6);
  line(c, "MCF-7"); if (c.state.dlg) c.renderVals().dlgOk(); assert.equal(c.item().dens, 1.5e5); assert.equal(c.item().type, "adherent"); type(c, "Suspension"); assert.equal(c.item().dens, null, "HeLa's own 2e6 is not MCF-7's");
  line(c, "Jurkat"); assert.equal(c.item().dens, 3e6); type(c, "Adherent"); assert.equal(c.item().dens, null);
});
test("Cell culture: records switched by an earlier version are pointed out, not changed", () => {
  const { X, c } = board("CellCulture"); const it = X.blank("t", "hela"); it.type = "suspension"; it.seed.conc = 1e6; it.seed.vol = 5; it.seed.vessels = [X.mkVessel("t75", 1, "percm", 4e4)]; open(c, it); c.state.seedOpen = 2;
  const v = c.renderVals(); assert.match(v.proFields[1].hint, /per cm²/); assert.equal(c.item().dens, 1e5); assert.match(v.vessels[0].err, /[Ss]uspension/); assert.equal(v.vessels[0].hasOut, false);
  const ok = X.blank("t", "jurkat"); open(c, ok); assert.ok(!c.renderVals().proFields[1].hint);
});

const plate = () => { const { X, c } = board("PlateMaps"); open(c, X.blank("t", 4, 6)); return { X, c, W: () => c.item().plates[0].wells, comps: id => (c.item().plates[0].wells[id]?.comps || []).map(k => `${k.name} ${k.amt} ${k.unit}`).join("; ") }; };
test("Plate maps: a 1:N series starts at the first dilution", () => {
  const { c, W } = plate(); Object.assign(c.state, { sheet: "auto", alMode: "dil", alUnit: "x", alStart: 100, alFold: 3, alScope: "all", alPrefix: "Serum" });
  c.renderVals().applyAuto(); assert.deepEqual([1, 2, 3, 4].map(n => W()["A" + n].t), ["Serum 1:100", "Serum 1:300", "Serum 1:900", "Serum 1:2700"]);
  Object.assign(c.state, { sheet: "auto", alUnit: "x", alStart: 0.1 }); const was = JSON.stringify(W()); assert.equal(c.renderVals().alOp, .45); c.renderVals().applyAuto(); assert.equal(JSON.stringify(W()), was);
  Object.assign(c.state, { sheet: "auto", alUnit: "µM", alStart: 100 }); c.renderVals().applyAuto(); c.state.dlg.ok(); assert.equal(W().A2.t, "Serum 33.3 µM"); Object.assign(c.state, { sheet: "auto", alUnit: "x", alStart: 1, alFold: 10 }); c.renderVals().applyAuto(); c.state.dlg.ok(); assert.equal(W().A3.t, "Serum 1:100");
});
test("Plate maps: the next row replaces the first one, unless Multi-select is on", () => {
  const { c, W } = plate(); const row = n => c.renderVals().gridRows[n].pick(), well = (r, k) => c.renderVals().gridRows[r].wells[k].pick();
  row(0); c.renderVals().setWT({ target: { value: "Control" } }); row(1); c.renderVals().setWT({ target: { value: "Drug" } }); assert.equal(W().A3.t, "Control"); assert.equal(W().B3.t, "Drug");
  well(2, 2); assert.deepEqual(J(c.state.wsel), ["C3"]); c.renderVals().toggleMulti(); assert.deepEqual(J(c.state.wsel), []); row(0); row(1); assert.equal(c.state.wsel.length, 12); well(0, 0); assert.equal(c.state.wsel.length, 11);
});
const two = p => { const { c } = p; const put = (id, list) => c.edit(n => { n.plates[0].wells[id] = { t: "", d: "", col: null, comps: list.map(([a, b]) => p.X.comp(a, b)) }; }); put("A1", [["Medium", 90]]); put("A2", [["Drug", 5], ["Medium", 95]]); c.state.multi = true; c.state.wsel = ["A1", "A2"]; };
test("Plate maps: one change in several wells touches only that component", () => {
  for (const act of ["pad", "unit", "name", "add", "del", "drug", "type"]) { const p = plate(), { c, comps } = p; two(p); const row = n => c.renderVals().comps.find(k => k.name === n);
    if (act === "pad") { row("Medium").editAmt(); c.renderVals().padDone(); assert.equal(comps("A1"), "Medium 90 µL"); assert.equal(comps("A2"), "Drug 5 µL; Medium 95 µL"); }
    if (act === "type") { row("Medium").editAmt(); c.state.padTxt = "80"; c.state.padFresh = false; c.renderVals().padDone(); assert.equal(comps("A1"), "Medium 80 µL"); assert.equal(comps("A2"), "Drug 5 µL; Medium 80 µL"); }
    if (act === "drug") { row("Drug").editAmt(); c.state.padTxt = "7"; c.state.padFresh = false; c.renderVals().padDone(); assert.equal(comps("A1"), "Medium 90 µL"); assert.equal(comps("A2"), "Drug 7 µL; Medium 95 µL"); }
    if (act === "unit") { row("Medium").cycleUnit(); assert.equal(comps("A1"), "Medium 90 mL"); assert.equal(comps("A2"), "Drug 5 µL; Medium 95 mL"); }
    if (act === "name") { const i = c.renderVals().comps.findIndex(k => k.name === "Drug"); for (const t of ["M", "Medium", "Medium B"]) c.renderVals().comps[i].setName({ target: { value: t } }); assert.equal(comps("A1"), "Medium 90 µL"); assert.equal(comps("A2"), "Medium B 5 µL; Medium 95 µL"); }
    if (act === "add") { c.renderVals().addComp(); const i = c.renderVals().comps.length - 1; for (const t of ["D", "Dy", "Dye"]) c.renderVals().comps[i].setName({ target: { value: t } }); assert.equal(comps("A1"), "Medium 90 µL; Dye null µL"); assert.equal(comps("A2"), "Drug 5 µL; Medium 95 µL; Dye null µL"); }
    if (act === "del") { row("Medium").del(); assert.equal(comps("A1"), ""); assert.equal(comps("A2"), "Drug 5 µL"); } }
});
test("Plate maps: different lists are shown as different, equal ones as one; giving all wells one list is asked", () => {
  const p = plate(), { c, comps } = p; two(p); let v = c.renderVals(); assert.equal(v.comps.length, 2); assert.match(v.compNoteText, /different/); assert.equal(v.comps.find(k => k.name === "Medium").amt, "differs"); assert.match(v.comps.find(k => k.name === "Drug").where, /1 of 2/); assert.equal(v.canSame, true);
  v.giveSame(); assert.ok(c.state.dlg); c.renderVals().dlgOk(); assert.equal(comps("A2"), "Medium 90 µL"); v = c.renderVals(); assert.equal(v.canSame, false); assert.doesNotMatch(v.compNoteText, /different/);
  c.state.wsel = ["A1", "B1"]; c.renderVals().addComp(); assert.equal(comps("A1"), "Medium 90 µL;  null µL"); assert.equal(comps("B1"), " null µL"); // an empty well keeps nobody's list
});
