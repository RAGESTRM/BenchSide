// Counting tools: a tile only ever adds one, minus has its own bar, and Undo takes back exactly the last thing done.
import test from "node:test"; import assert from "node:assert/strict"; import { createRequire } from "node:module"; import { readFileSync } from "node:fs";
const board = createRequire(import.meta.url)("./board.cjs");
const open = (c, it) => { c.state.items = [it]; c.state.cur = it.id; c.state.screen = "count"; }, ns = c => Array.from(c.item().counters, x => x.n);
const make = name => { const { X, c } = board(name); open(c, name === "Counter" ? X.example() : X.blank("t", "diff")); return c; };

test("no minus button inside a tile", () => { for (const n of ["Counter", "BloodCount", "CellCount"]) assert.doesNotMatch(readFileSync(new URL(`../../design/${n}.dc.html`, import.meta.url), "utf8"), /\{\{[tq]\.minus/); });
for (const name of ["Counter", "BloodCount"]) {
  test(name + ": random taps, minus, arrows and Undo against a list of what happened", () => {
    let seed = 7; const rnd = n => (seed = (seed * 48271) % 2147483647) % n;
    const c = make(name); c.edit(n => { n.limit = 40; }); const k = ns(c).length, past = [];
    for (let i = 0; i < 1500; i++) { const v = c.renderVals(), was = ns(c), r = rnd(10);
      if (r < 5) { const t = rnd(k), sum = was.reduce((a, b) => a + b, 0); v.tiles[t].tap(); const now = ns(c); if (now.join() !== was.join()) { past.push(was); assert.equal(now[t], was[t] + 1); } else assert.ok(sum >= 40 || c.item().counters[t].excl); }
      else if (r < 7) { v.corMinus(); const now = ns(c); if (now.join() !== was.join()) { past.push(was); assert.equal(now.reduce((a, b) => a + b), was.reduce((a, b) => a + b) - 1); } }
      else if (r < 8) { (rnd(2) ? v.corPrev : v.corNext)(); assert.deepEqual(ns(c), was); }
      else { v.undo(); if (past.length) assert.deepEqual(ns(c), past.pop(), "step " + i); }
    }
  });
  test(name + ": minus goes to the tile tapped last, or to the one picked", () => {
    const c = make(name); c.renderVals().tiles[1].tap(); c.renderVals().tiles[2].tap(); c.renderVals().tiles[2].tap();
    assert.match(c.renderVals().corAria, new RegExp(c.item().counters[2].label || c.item().counters[2].name)); c.renderVals().corMinus(); assert.deepEqual(ns(c).slice(0, 3), [0, 1, 1]);
    c.renderVals().corPrev(); c.renderVals().corMinus(); assert.deepEqual(ns(c).slice(0, 3), [0, 0, 1]); c.renderVals().corMinus(); assert.deepEqual(ns(c).slice(0, 3), [0, 0, 1]); c.renderVals().undo(); assert.deepEqual(ns(c).slice(0, 3), [0, 1, 1]);
  });
}
test("Counters: a typed count is one step for Undo, and a removed counter leaves no steps behind", () => {
  const c = make("Counter"); for (const t of [0, 1, 1]) c.renderVals().tiles[t].tap(); const save = f => { c.state.sheet = "edit"; c.state.draft = c.item().counters.map(x => ({ ...x })); f(c.state.draft); c.renderVals().saveDraft(); };
  save(d => { d[0].n = 45; }); assert.deepEqual(ns(c), [45, 2, 0]); c.renderVals().undo(); assert.deepEqual(ns(c), [1, 2, 0]); c.renderVals().undo(); assert.deepEqual(ns(c), [1, 1, 0]);
  save(d => { d.splice(1, 1); }); c.renderVals().undo(); assert.deepEqual(ns(c), [0, 0]);
});
test("Cell counter: minus works on the last square, side by side for live and dead", () => {
  const { X, c } = board("CellCount"); const it = X.blank("t", "large"); open(c, it); c.edit(n => { n.viab = true; }); const q = c.item().chosen;
  c.renderVals().squares[q[1]].tap(); c.renderVals().squares[q[1]].tap(); c.state.side = "dead"; c.renderVals().squares[q[1]].tap(); c.renderVals().corMinus(); assert.equal(c.item().dead[q[1]], 0); assert.equal(c.item().live[q[1]], 2);
  c.renderVals().corMinus(); assert.equal(c.item().dead[q[1]], 0); c.state.side = "live"; c.renderVals().corMinus(); assert.equal(c.item().live[q[1]], 1);
  c.edit(n => { n.chosen = [q[0]]; }); assert.match(c.renderVals().corAria, /now 0/); c.edit(n => { n.chosen = []; }); assert.equal(c.renderVals().showCor, false);
});
