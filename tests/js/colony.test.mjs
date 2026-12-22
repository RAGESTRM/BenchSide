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
