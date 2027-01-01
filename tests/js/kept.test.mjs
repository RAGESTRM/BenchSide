// Saved work stays saved: folder moves, notes, runs, two devices
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { createRequire } from "node:module";
const require = createRequire(import.meta.url), load = require("./board.cjs");
require("../../docs/js/sync.js");
const { createEngine } = globalThis.BenchSync, plain = v => JSON.parse(JSON.stringify(v));
const ALL = ["BloodCount", "CellCount", "CellCulture", "Counter", "Curve", "Equation", "MasterMix", "MediumBuffer", "Notes", "PlateMaps", "Protocols"];
const withApp = (win, c) => { const puts = []; win.BSApp = new Proxy({ put: o => puts.push(plain(o)) }, { get: (t, k) => (k in t ? t[k] : undefined) }); return puts; };

for (const name of ALL) test(`${name}: an item moved into a folder, or out of a deleted one, is stored`, () => {
  const { c, win } = load(name); c.bsOpen({ create: "Mine" }); const base = c.state.items[0]; assert.ok(base, "made one");
  const two = [Object.assign({}, base, { id: "a1", folder: null }), Object.assign({}, base, { id: "a2", folder: null }), Object.assign({}, base, { id: "a3", folder: null })];
  Object.assign(c.state, { screen: "list", items: two, folders: [{ id: "f1", name: "Week 1", color: "#fff" }], moveIds: ["a1", "a3"], sheet: "move" });
  const puts = withApp(win, c); c.renderVals().moveTargets.find(t => t.name === "Week 1").go();
  assert.deepEqual(puts.map(p => [p.id, p.folder]), [["a1", "f1"], ["a3", "f1"]]);
  assert.deepEqual(plain(c.state.items.map(i => i.folder)), ["f1", null, "f1"]);
  puts.length = 0; c.state.moveIds = ["a1"]; c.renderVals().moveTargets[0].go(); assert.deepEqual(puts.map(p => [p.id, p.folder]), [["a1", null]]);
  puts.length = 0; Object.assign(c.state, { folder: "f1", menuFor: null, kebab: true }); const v = c.renderVals();
  const find = o => { let hit = null; const seen = new Set(), go = x => { if (hit || !x || typeof x !== "object" || seen.has(x)) return; seen.add(x); if (x.label === "Delete folder" && x.go) { hit = x; return; } Object.values(x).forEach(go); }; go(o); return hit; };
  const del = find(v); assert.ok(del, "menu"); del.go(); c.state.dlg.ok(); assert.deepEqual(puts.map(p => [p.id, p.folder]), [["a3", null]]);
});

test("Notes: Enter in the middle of a line leaves only the first part in the field", () => {
  const { c, win } = load("Notes"); withApp(win, c); c.bsOpen({ create: "Mine" }); const n = c.state.items[0]; Object.assign(c.state, { screen: "count", cur: n.id });
  const list = c.renderVals(), rows = Object.values(list).find(v => Array.isArray(v) && v.some(x => x && x.set && "rows" in x)), i = rows.findIndex(r => r.set && r.rows), t = { value: "first\nsecond\nthird" }, before = n.blocks.length;
  rows[i].set({ target: t }); assert.equal(t.value, "first"); const now = c.state.items[0].blocks; assert.equal(now.length, before + 2);
  assert.equal(now.filter(b => b.text === "second").length, 1); assert.equal(now.filter(b => /\n/.test(b.text || "")).length, 0);
});

function running() {
  const { c, win } = load("Protocols"); const puts = [], runs = [];
  win.BSApp = { put: o => puts.push(plain(o)), saveRun: r => { runs.push(plain(r)); return "r1"; } };
  c.renderVals().makeExample(); const p = c.state.items[0], q = Object.assign({}, plain(p), { id: "other", name: "Other" }); c.state.items = [p, q];
  const steps = p.nodes.filter(n => n.kind === "step" || n.kind !== "group").length;
  Object.assign(c.state, { screen: "count", cur: p.id, pmode: "run", runIdx: steps - 1, runStart: Date.now() - 6e4, clocks: { "x#0": { run: true, ms: 6e5, acc: 0, t0: Date.now(), label: "Spin" } }, runLog: [{ type: "timer" }] });
  return { c, p, q, runs };
}
test("Protocols: a link to another protocol asks before it ends the run, and carries nothing over", () => {
  const { c, p, q } = running(); c.bsOpen({ open: "other" });
  assert.equal(c.state.cur, p.id); assert.equal(c.state.pmode, "run"); assert.ok(c.state.dlg); c.state.dlg.ok();
  assert.equal(c.state.cur, q.id); assert.equal(c.state.pmode, "edit"); assert.deepEqual(plain(c.state.clocks), {}); assert.deepEqual(plain(c.state.runLog), []);
});
test("Protocols: Finish asks while a timer is running", () => {
  const { c, runs } = running(); const v = c.renderVals(); if (v.nextLabel !== "Finish") { c.state.runIdx = 999; } const w = c.renderVals(); assert.equal(w.nextLabel, "Finish");
  w.nextStep({ target: null }); assert.equal(runs.length, 0); assert.ok(c.state.dlg && /still running/.test(c.state.dlg.title)); c.state.dlg.ok(); assert.equal(runs.length, 1); assert.equal(c.state.pmode, "done"); assert.ok(!c.state.endOk);
});

/* two devices */
function server() { const rows = new Map(); let clock = 0; return { rows, pull: async cur => { const out = [...rows.values()].filter(r => cur == null || r.s > cur).sort((a, b) => a.s - b.s); return { rows: out.map(r => ({ ...r })), cursor: out.length ? out[out.length - 1].s : cur }; }, push: async l => { for (const r of l) { const o = rows.get(r.id); if (o && r.updated_at < o.updated_at) continue; rows.set(r.id, { ...r, s: ++clock }); } } }; }
function device(s, tag) { const items = {}, st = {}, told = []; let n = 0; const eng = createEngine({ items: () => items, apply: ch => ch.forEach(c => { if (c.deleted) delete items[c.id]; else items[c.id] = c.item; }), copy: i => ({ ...plain(i), id: `${tag}-copy${++n}`, name: i.name + " (other device)", updatedAt: 9000 + n }), kept: k => told.push(k), storage: { get: k => st[k], set: (k, v) => { st[k] = plain(v); } } }, s); return { items, eng, told, put(i, at) { items[i.id] = { ...i, updatedAt: at }; eng.markDirty(i.id); } }; }
const names = d => Object.values(d.items).map(i => `${i.name}:${i.v}`).sort();
for (const [a, b] of [[200, 300], [300, 200]]) test(`sync: changed on two devices (${a}, ${b}), both versions stay, once`, async () => {
  const s = server(), A = device(s, "A"), B = device(s, "B"); A.put({ id: "m", kind: "mix", name: "PCR", v: 0 }, 100); await A.eng.sync(); await B.eng.sync();
  A.put({ id: "m", kind: "mix", name: "PCR", v: "a" }, a); B.put({ id: "m", kind: "mix", name: "PCR", v: "b" }, b);
  await A.eng.sync(); await B.eng.sync(); await A.eng.sync(); await B.eng.sync(); await A.eng.sync();
  assert.deepEqual(names(A), names(B)); assert.equal(names(A).length, 2); assert.equal(new Set(Object.values(A.items).map(i => i.v)).size, 2); assert.equal(A.told.length + B.told.length, 1);
});
test("sync: no copy for a change on one device, the same change on both, or a to-do list", async () => {
  const s = server(), A = device(s, "A"), B = device(s, "B"); for (const [id, kind] of [["m", "mix"], ["d", "daylist"], ["o", "mix"]]) A.put({ id, kind, name: id, v: 0 }, 100); await A.eng.sync(); await B.eng.sync();
  A.put({ id: "m", kind: "mix", name: "m", v: 5 }, 200); B.put({ id: "m", kind: "mix", name: "m", v: 5 }, 210); A.put({ id: "d", kind: "daylist", name: "d", v: 1 }, 200); B.put({ id: "d", kind: "daylist", name: "d", v: 2 }, 220); A.put({ id: "o", kind: "mix", name: "o", v: 7 }, 200);
  await A.eng.sync(); await B.eng.sync(); await A.eng.sync(); assert.equal(Object.keys(A.items).length, 3); assert.equal(Object.keys(B.items).length, 3); assert.equal(B.items.o.v, 7); assert.equal(A.items.d.v, 2);
});
test("the page being swiped is a layer of its own only while it moves", () => { const css = fs.readFileSync(new URL("../../docs/js/swipe.js", import.meta.url), "utf8"); assert.ok(!/html\.ready [^{]*\{will-change/.test(css)); });
test("Protocols: fewer samples in a run asks before it stops running timers", () => {
  const { c } = running(); c.state.clocks = { "x#0": { run: true, ms: 6e5, acc: 0, t0: Date.now(), label: "Spin" }, "x#1": { run: true, ms: 6e5, acc: 0, t0: Date.now(), label: "Spin" } }; c.state.items[0].samples = 2; c.state.sampDraft = 1; c.state.sheet = "samples";
  c.renderVals().startRun({ target: null }); assert.equal(Object.keys(c.state.clocks).length, 2); assert.ok(c.state.dlg && /running timer/.test(c.state.dlg.title)); c.state.dlg.ok(); assert.deepEqual(Object.keys(c.state.clocks), ["x#0"]); assert.ok(!c.state.fewerOk);
});
