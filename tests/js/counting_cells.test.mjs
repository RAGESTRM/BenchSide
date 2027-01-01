// Cell culture, cell and blood counters, colony shapes and plate maps: what is typed is read whole, and saved work stays
import { test } from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
const require = createRequire(import.meta.url), load = require("./board.cjs"), plain = v => JSON.parse(JSON.stringify(v));
require("../../docs/js/core.js"); require("../../docs/js/colony.js");
const R = globalThis.BenchCore.readNumber, C = globalThis.BSColony;
const open = (name, create = "Mine") => { const q = load(name), puts = []; q.win.BSApp = { put: o => puts.push(plain(o)) }; q.c.bsOpen({ create }); return Object.assign(q, { puts, it: () => q.c.state.items.find(i => i.id === q.c.state.cur) }); };
const type = (c, t) => { for (const k of t) c.renderVals().keys.find(x => x.label === k).press(); c.renderVals().padDone(); }, ev = v => ({ target: { value: v } });

test("a typed number is read whole or not at all", () => {
  assert.equal(R(""), null); assert.equal(R("12,5"), 12.5); assert.equal(R("-2"), -2); assert.equal(R("1e6"), 1e6); assert.equal(R(".5"), .5); for (const t of ["1:20", "500 µL", "45+3", "abc", "1-2", "--3", "2x"]) assert.ok(Number.isNaN(R(t)), t);
  assert.equal(R("45", true), 45); for (const t of ["45+3", "-5", "2.5", "1.200", "6 0", "abc"]) assert.ok(Number.isNaN(R(t, true)), t);
});
/* ---- cell counter ---- */
const cc = () => { const q = open("CellCount"); q.c.edit(n => { n.live = { 0: 50, 2: 50, 6: 50, 8: 50 }; }); return q; };
test("Cell counter: no number from half-read or missing fields", () => {
  const { c, it } = cc(); assert.equal(it().vol, ""); assert.equal(c.renderVals().stats[0].val, "Type its volume"); assert.equal(c.renderVals().conc, "5×10⁵");
  const bad = (k, v) => { const was = it()[k]; c.edit(n => { n[k] = v; }); const r = c.renderVals(); c.edit(n => { n[k] = was; }); return [r.conc, r.warnsC.join(" ")]; };
  for (const [k, v, re] of [["dil", "1:20", /For 1:20 type 20/], ["dil", "", /Type the dilution/], ["dil", "0.5", /below 1/], ["area", "", /square area/], ["depth", "0", /chamber depth/], ["vol", "500 µL", /number of mL/], ["dil", "1e99", /below 1|type|dilution/i]]) { const [conc, note] = bad(k, v); assert.equal(conc, "—", k + v); assert.match(note, re); }
  c.edit(n => { n.dilMode = "pow"; n.dil = "0"; }); assert.equal(c.renderVals().conc, "5×10⁵"); c.edit(n => { n.dil = "-2"; }); assert.equal(c.renderVals().conc, "5×10⁷"); assert.equal(c.renderVals().dilPrefix, "10⁻"); assert.equal(bad("dil", "20")[0], "—");
});
test("Cell counter: a count typed as 45+3 stays visible and gives no result", () => {
  const { c, it } = cc(); c.state.mode = "manual"; c.renderVals().squares[0].type(ev("45+3")); let v = c.renderVals(); assert.equal(v.squares[0].count, "45+3"); assert.equal(v.conc, "—"); assert.match(v.warnsC[0], /C1.*45\+3/); v.squares[0].type(ev("48")); assert.equal(it().live[0], 48); assert.notEqual(c.renderVals().conc, "—");
});
test("Cell counter: changing the style of the dilution never changes the dilution", () => {
  const { c, it } = cc(), to = i => c.renderVals().dilModes[i].pick(); c.edit(n => { n.dil = "100"; }); const was = c.renderVals().conc; to(1); assert.equal(it().dil, "2"); assert.equal(c.renderVals().conc, was); to(0); assert.equal(it().dil, "100"); assert.equal(c.renderVals().conc, was);
  c.edit(n => { n.dil = "2"; }); to(1); assert.equal(it().dilMode, "n"); assert.equal(c.renderVals().conc, "—"); assert.equal(c.renderVals().dilTxt, ""); c.renderVals().setDil(ev("3")); assert.equal(it().dilMode, "pow"); assert.equal(it().dil, "3"); assert.equal(c.renderVals().conc, "5×10⁸");
  c.edit(n => { n.dilMode = "n"; n.dil = "20"; }); to(1); to(0); assert.equal(it().dil, "20"); assert.equal(it().dilMode, "n");
});
/* ---- blood cell counter ---- */
test("Blood cell counter: counts are whole numbers, and the sheet stays open until they are", () => {
  const { c, it } = open("BloodCount"); c.edit(n => { n.counters[0].n = 7; }); const sheet = () => c.setState({ sheet: "edit", limOn: false, draft: it().counters.map(k => Object.assign({}, k)) });
  for (const t of ["45+3", "-5", "abc", "2.5", ""]) { sheet(); c.renderVals().draft[0].setN(ev(t)); assert.equal(c.renderVals().draft[0].n, t); c.renderVals().saveDraft(); assert.equal(c.state.sheet, "edit", t); assert.equal(it().counters[0].n, 7); }
  sheet(); c.renderVals().draft[0].setN(ev("12")); c.renderVals().saveDraft(); assert.equal(it().counters[0].n, 12); assert.ok(!("nTxt" in it().counters[0]));
});
test("Blood cell counter: what is not a white cell is a switch, not a name", () => {
  const { c, it } = open("BloodCount"); c.setState({ sheet: "edit", limOn: false, draft: [{ id: "a", name: "Blasts", type: "nrbc", col: 0, n: 4, excl: true }, { id: "b", name: "nRBC", type: "custom", col: 1, n: 2, excl: false }] });
  c.renderVals().draft[0].flip(); c.renderVals().saveDraft(); assert.match(c.state.dlg.title, /nRBC/); c.setState({ dlg: null }); c.renderVals().draft[1].flip(); c.renderVals().saveDraft(); assert.deepEqual(plain(it().counters.map(k => k.excl)), [false, true]); assert.equal(c.renderVals().total, 4);
  c.setState({ sheet: "edit", draft: it().counters.map(k => Object.assign({}, k, { excl: true })) }); c.renderVals().saveDraft(); assert.equal(c.state.sheet, "edit");
});
/* ---- cell culture ---- */
test("Cell culture: a copy has no timers; the split timer keeps its doubling time", () => {
  const { c, it } = open("CellCulture"), h = 3.6e6, now = Date.now(); c.edit(n => { n.td = 24; n.timers = [{ id: "t1", kind: "split", name: "S", start: now - 22 * h, endAt: now + 16 * h, c0: 30, target: 90 }]; }); const pc = () => +/≈ (\d+)%/.exec(c.renderVals().runTimers[0].sub)[1], was = pc(); c.edit(n => { n.td = 60; }); assert.equal(pc(), was);
  c.state.menuFor = it().id; c.state.screen = "list"; c.renderVals().menu.find(m => m.label === "Duplicate").go(); assert.equal(c.state.items[0].timers.length, 0);
});
test("Cell culture: passages start from the vial, can be renumbered once and removed", () => {
  const { c, it } = open("CellCulture"); assert.equal(it().startP, null); assert.equal(c.renderVals().tiles[2].value, "—"); c.state.ctab = 4; c.renderVals().addPassage(); assert.equal(c.state.pad, "startP"); assert.equal(it().passages.length, 0);
  c.edit(n => { n.startP = 1; }); c.state.pad = null; c.renderVals().addPassage(); c.renderVals().addPassage(); c.state.dlg.ok(); c.setState({ dlg: null }); assert.deepEqual(plain(it().passages.map(p => p.n)), [1, 2]);
  c.state.ctab = 1; for (let k = 0; k < 24; k++) c.renderVals().proFields[3].inc(); assert.equal(c.state.dlg, null); c.renderVals().ctabs[4].pick(null); assert.match(c.state.dlg.title, /P25/); c.state.dlg.ok(); c.setState({ dlg: null }); assert.deepEqual(plain(it().passages.map(p => p.n)), [25, 26]);
  c.state.ctab = 1; c.renderVals().ctabs[4].pick(null); assert.equal(c.state.dlg, null); c.renderVals().passages[0].drop(); c.state.dlg.ok(); assert.deepEqual(plain(it().passages.map(p => [p.n, p.locked])), [[25, false]]);
});
test("Cell culture: own volumes stay with their vessel, and a split may be 1:2.5", () => {
  const { c, it } = open("CellCulture"), id = it().seed.vessels[0].id, v = () => it().seed.vessels[0]; c.edit(n => { Object.assign(n.seed.vessels[0], { vol: 3, area: 30 }); }); const pick = k => { c.setState({ sheet: "ves", sheetFor: id }); c.renderVals().vesOpts[k].pick(); };
  pick(9); assert.equal(v().vol, 3); pick(10); assert.equal(v().vol, null); pick(9); assert.deepEqual([v().vol, v().area], [3, 30]);
  c.openPad("vx:" + id, v().val, "N"); type(c, "2.5"); assert.equal(v().val, 2.5); c.openPad("vx:" + id, v().val, "N"); type(c, "0.5"); assert.equal(v().val, 2.5); assert.ok(c.state.pad); c.setState({ pad: null });
  c.openPad("vn:" + id, v().n, "n"); type(c, "2.5"); assert.equal(v().n, 1); c.setState({ pad: null }); c.edit(n => { n.seed.vessels[0].mode = "pct"; n.seed.vessels[0].val = 20; }); c.openPad("vx:" + id, 20, "%"); type(c, "150"); assert.equal(v().val, 20);
});
/* ---- plate maps ---- */
const map = () => { const q = open("PlateMaps"); q.c.state.items = q.c.state.items.filter(i => i.id === q.c.state.cur); q.c.edit(n => { n.plates = [q.X.mkPlate("One", 8, 12), q.X.mkPlate("Two", 4, 6), q.X.mkPlate("Three", 4, 6)]; }); q.c.setState({ wsel: ["A1"], pl: 0 }); return q; };
test("Plate maps: any component name works", () => { const { c, X } = map(); c.edit(n => { ["constructor", "toString", "__proto__", "hasOwnProperty"].forEach((nm, i) => { n.plates[0].wells["A" + (i + 1)] = { t: "x", d: "", col: null, comps: [X.comp(nm, 200)] }; }); }); c.state.wsel = ["A1", "A2", "A3"]; const v = c.renderVals(); assert.equal(v.comps.length, 3); assert.deepEqual(plain(v.sum.map(q => q.total)), ["200 µL", "200 µL", "200 µL", "200 µL"]); });
test("Plate maps: the open plate stays open when another is copied or removed", () => {
  const { c, it } = map(), cur = () => it().plates[c.state.pl].name; c.setState({ pl: 2, wsel: ["B2"] }); c.renderVals().managed[0].copy(); assert.equal(cur(), "Three"); c.renderVals().managed[0].copy(); assert.equal(cur(), "Three"); c.renderVals().managed[1].del(); c.state.dlg.ok(); assert.equal(cur(), "Three"); assert.deepEqual(plain(c.state.wsel), ["B2"]);
  c.setState({ pl: 0, wsel: ["H12"] }); c.renderVals().managed[0].del(); c.state.dlg.ok(); assert.deepEqual(plain(c.state.wsel), ["A1"]);
});
test("Plate maps: Auto-label asks before it replaces, and Undo puts back only its own labels", () => {
  const { c, it, win } = map(); let undo; win.BSApp.toast = (a, b, f) => { undo = f; }; const W = () => it().plates[0].wells; c.edit(n => { n.plates[0].wells = { A1: { t: "Blank", d: "keep", col: 3, comps: [] } }; }); Object.assign(c.state, { sheet: "auto", alMode: "dil", alScope: "all", alPrefix: "X" });
  c.renderVals().applyAuto(); assert.match(c.state.dlg.title, /1 well says/); assert.equal(W().A1.t, "Blank"); c.state.dlg.ok(); c.setState({ dlg: null }); assert.notEqual(W().A1.t, "Blank"); c.edit(n => { n.plates[0].wells.B2.t = "mine now"; }); undo(); assert.deepEqual(plain(W().A1), { t: "Blank", d: "keep", col: 3, comps: [] }); assert.deepEqual(Object.keys(W()).sort(), ["A1", "B2"]); assert.equal(W().B2.t, "mine now");
});
test("Plate maps: pipetting marks stay, and a changed well is open again", () => {
  const { c, it, X } = map(); c.edit(n => { for (const k of ["A1", "A2", "A3"]) n.plates[0].wells[k] = { t: k, d: "", col: 1, comps: [X.comp("Drug", 5)] }; }); const ed = it().edited; c.renderVals().openPip(null); c.renderVals().pipDone(); c.markedAt = 0; c.renderVals().pipDone(); assert.equal(it().edited, ed); c.setState({ pip: null }); const pips = plain(c.state.pips);
  c.state.pips = pips; assert.match(c.renderVals().pipAria, /2 of 3/); c.renderVals().openPip(null); assert.equal(c.renderVals().pipWell, "A3"); assert.equal(c.renderVals().pipCount, "2 of 3 done"); c.setState({ pip: null }); c.edit(n => { n.plates[0].wells.A1.comps[0].amt = 9; }); c.renderVals().openPip(null); assert.equal(c.renderVals().pipWell, "A1"); c.renderVals().pipRestart(); assert.deepEqual(Object.keys(c.state.pips), []);
});
/* ---- colonies, drawn ---- */
function photo(discs, { slope = 0, lines = [], W = 600, agar = 120, spot = 200, pen = 30 } = {}) {
  const px = new Uint8ClampedArray(W * W * 4); let seed = 11; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647 * 8 - 4;
  for (let y = 0; y < W; y++) for (let x = 0; x < W; x++) { let v = (x - 300) ** 2 + (y - 300) ** 2 < 280 * 280 ? agar : 30; for (const [a, b, r] of discs) if ((x - a) ** 2 + (y - b) ** 2 < r * r) v = spot; for (const [a, b, c, d] of lines) if (x >= a && x < c && y >= b && y < d) v = pen; v = v * (1 + slope * (x - 300) / 300) + rnd(); const k = (y * W + x) * 4; px[k] = px[k + 1] = px[k + 2] = v; px[k + 3] = 255; }
  return C.count(px, W, W, { cx: 300, cy: 300, r: 250, pol: "auto", sens: 6, minA: 12 });
}
const sum = l => l.reduce((a, q) => a + q.n, 0), grid = (n, r) => Array.from({ length: n }, (_, i) => [150 + i % 7 * 50, 150 + Math.floor(i / 7) * 50, r]);
test("Colony counter: a large round colony is one, two touching ones are two", () => {
  assert.equal(sum(photo(grid(30, 5).concat([[420, 420, 20]]))), 31); assert.equal(sum(photo(grid(20, 6).flatMap(([x, y, r]) => [[x - 5, y, r], [x + 5, y, r]]))), 40); assert.equal(sum(photo(grid(20, 8).flatMap(([x, y, r]) => [[x - 7, y, r], [x + 7, y, r]]))), 40);
});
test("Colony counter: writing is left out, and an empty plate in side light is empty", () => {
  const lines = [[200, 430, 204, 470], [200, 430, 230, 434], [250, 430, 254, 470], [290, 448, 330, 452], [350, 430, 354, 470]], l = photo(grid(28, 6), { lines, spot: 40, pen: 20 }); assert.equal(sum(l), 28); assert.ok(l.left >= 4); for (const slope of [0, .2, .4, .6]) assert.equal(photo([], { slope }).length, 0, slope);
});
