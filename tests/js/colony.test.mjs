import test from "node:test";
import assert from "node:assert/strict";
await import("../../docs/js/colony.js");
const { findDish, count, fitCircle } = globalThis.BSColony;

// a drawn plate: bench, dish and n spots on a sunflower spiral, so the right answer is known
function plate({ W = 600, H = 600, cx, cy, r, n, bench = [24, 28, 32], agar = [222, 196, 132], spot = [250, 244, 222], q = 0.028 }) {
  const px = new Uint8ClampedArray(W * H * 4), at = [];
  for (let i = 0; i < n; i++) { const R = r * 0.84 * Math.sqrt((i + 0.5) / n), t = i * 2.39996; at.push([cx + R * Math.cos(t), cy + R * Math.sin(t)]); }
  let seed = 7; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647 * 6 - 3;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    let c = (x - cx) ** 2 + (y - cy) ** 2 < r * r ? agar : bench;
    if (c === agar) for (const [u, v] of at) if ((x - u) ** 2 + (y - v) ** 2 < (r * q) ** 2) { c = spot; break; }
    const k = (y * W + x) * 4; for (let j = 0; j < 3; j++) px[k + j] = c[j] + rnd(); px[k + 3] = 255;
  }
  return { px, W, H, at };
}
const total = a => a.reduce((s, c) => s + c.n, 0), set = { pol: "auto", sens: 6, minA: 12 };

test("the dish is found wherever it is in the photo, and every colony is counted", () => {
  for (const p of [{ cx: 300, cy: 300, r: 285, n: 46 }, { cx: 300, cy: 300, r: 200, n: 46 }, { W: 800, cx: 340, cy: 330, r: 220, n: 60 }, { cx: 280, cy: 310, r: 230, n: 40, agar: [140, 28, 30], spot: [222, 214, 206] }, { cx: 310, cy: 290, r: 230, n: 40, agar: [236, 226, 196], spot: [120, 60, 70] }, { cx: 300, cy: 280, r: 220, n: 35, bench: [236, 236, 232] }]) {
    const { px, W, H } = plate(p), d = findDish(px, W, H); assert.ok(d, "no dish"); assert.ok(Math.hypot(d.cx - p.cx, d.cy - p.cy) < 4 && Math.abs(d.r / p.r - 1) < 0.05, JSON.stringify(d));
    assert.equal(total(count(px, W, H, { ...set, cx: d.cx, cy: d.cy, r: d.r * 0.92 })), p.n);
  }
});

test("a blank plate has no colonies, and a photo without a plate edge gives no dish", () => {
  const b = plate({ cx: 300, cy: 300, r: 220, n: 0 }), d = findDish(b.px, 600, 600); assert.equal(count(b.px, 600, 600, { ...set, cx: d.cx, cy: d.cy, r: d.r * 0.92 }).length, 0);
  const all = plate({ cx: 300, cy: 300, r: 900, n: 0 }); assert.equal(findDish(all.px, 600, 600), null);
});

test("circle fit", () => { const c = fitCircle([[5, 0], [0, 5], [-5, 0], [0, -5]].map(([x, y]) => [x + 3, y - 2])); assert.ok(Math.abs(c.cx - 3) < 1e-9 && Math.abs(c.cy + 2) < 1e-9 && Math.abs(c.r - 5) < 1e-9); });

const C = globalThis.BSColony, ink = (p, x0, y0, w, h) => { for (let y = y0; y < y0 + h; y++) for (let x = x0; x < x0 + w; x++) { const k = (y * p.W + x) * 4; p.px[k] = p.px[k + 1] = p.px[k + 2] = 70; } };
test("black writing does not turn the choice of light or dark colonies round", () => { const p = plate({ cx: 300, cy: 300, r: 260, n: 60 }); for (let i = 0; i < 6; i++) { ink(p, 190 + i * 28, 480, 3, 20); ink(p, 190 + i * 28, 490, 10, 3); } const s = count(p.px, 600, 600, { ...set, cx: 300, cy: 300, r: 240 }); assert.equal(s.pol, 1); assert.ok(Math.abs(total(s) - 60) <= 5, String(total(s))); assert.equal(count(plate({ cx: 300, cy: 300, r: 260, n: 40, spot: [120, 30, 40] }).px, 600, 600, { ...set, cx: 300, cy: 300, r: 240 }).pol, -1); });
test("a crowded plate is told from a countable one", () => { const cover = (n, q) => count(plate({ cx: 300, cy: 300, r: 260, n, q }).px, 600, 600, { ...set, cx: 300, cy: 300, r: 240 }).cover; assert.ok(cover(60, .02) < .06); assert.ok(cover(0, .02) < .02); assert.ok(cover(300, .024) > C.CROWDED); });
test("colonies cut by the ring count when their middle is inside; what lies outside the photo is told", () => {
  let right = 0, cut = 0, wrong = 0; for (let k = 0; k < 6; k++) { const p = plate({ cx: 300, cy: 300, r: 260, n: 90 + k * 7, q: .03 }), r = 150 + k * 9, got = total(count(p.px, 600, 600, { ...set, cx: 300, cy: 300, r })), d = p.at.map(a => Math.hypot(a[0] - 300, a[1] - 300)), want = d.filter(x => x <= r).length; cut += d.filter(x => Math.abs(x - r) < 7.8).length; right += want; wrong += Math.abs(got - want); }
  assert.ok(cut > 20, cut); assert.ok(wrong <= cut * .15, `${wrong} wrong of ${cut} cut, ${right} in all`);
  const q = C.shares({ cx: 300, cy: 300, r: 260 }, { r: 260 * .92 }, 600, 600); assert.ok(Math.abs(q.part - .89) < .005); assert.equal(q.off, 0); assert.ok(C.shares({ cx: 300, cy: 300, r: 260 }, { r: 240 }, 480, 600).off > .08);
});
test("advice under CFU/mL", () => { const a = o => C.advice({ n: 100, df: 1e5, pct: 20, part: .85, dish: true, cover: .03, auto: true, ...o }); assert.match(a({}), /usual countable range/); assert.match(a({ cover: .2 }), /crowded.*may be wrong/); assert.doesNotMatch(a({ cover: .2, n: 2 }), /less diluted/); assert.doesNotMatch(a({ dish: false }), /countable range/); assert.match(a({ n: 0 }), /lawn/); assert.match(a({ n: 12 }), /less diluted/); assert.match(a({ n: 12, df: 1 }), /larger volume/); assert.match(a({ n: 2, range: "2.4 × 10⁴ to 7.2 × 10⁵" }), /anything from 2\.4/); assert.doesNotMatch(a({ n: 2, range: "x to y" }), /±/); assert.match(a({ n: 261, part: .55 }), /Above 300/); });
test("marks: what the person did survives a new count, and nothing counts twice", () => {
  const p = plate({ cx: 300, cy: 300, r: 260, n: 50 }), W = 600, big = { ...set, cx: 300, cy: 300, r: 250 }, small = { ...big, r: 150 }, st = { marks: [], removed: [], spots: null }, run = o => C.recount(st, count(p.px, W, W, o), 3, W), sum = () => total(st.marks);
  run(small); const inside = sum(); assert.ok(inside < 50); p.at.forEach(([x, y]) => { if (C.spotAt(st.spots, x, y, 0, W) < 0 && !st.marks.some(m => Math.hypot(m.x - x, m.y - y) < 9)) C.tap(st, x, y, 9, 3, W); }); assert.equal(sum(), 50); run(big); assert.equal(sum(), 50); run(small); run({ ...big, sens: 7 }); assert.equal(sum(), 50);
  C.tap(st, p.at[0][0], p.at[0][1], 9, 3, W); assert.equal(sum(), 49); run(big); run({ ...big, sens: 5 }); assert.equal(sum(), 49); C.tap(st, p.at[0][0], p.at[0][1], 9, 3, W); run(big); assert.equal(sum(), 50);
  const q = st.marks.find(m => !m.manual) || st.marks[1]; C.tap(st, q.x + 12, q.y, 9, 9, W); const now = sum(); assert.equal(now, 51); run(big); assert.equal(sum(), 51); // a second colony hidden in the same spot
  const f = st.marks.find(m => !m.manual); if (f) { f.n = 3; f.manual = f.fixed = true; run(big); assert.equal(sum(), 53); }
});
