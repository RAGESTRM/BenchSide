// Calibration-curve engine: checked against scipy (linregress, curve_fit) and hand-worked parser cases.
import { test } from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
const cf = require("../../tools/parts/curve_fit.js");
const P = a => a.map(([x, y]) => ({ x, y }));
const near = (a, b, rel = 1e-6) => assert.ok(Math.abs(a - b) <= rel * Math.max(1, Math.abs(b)), `${a} vs ${b}`);

test("linear fit matches scipy linregress, with standard errors", () => {
  const f = cf.cfFit({ model: "linear", pts: P([[0, 0.02], [25, 0.18], [50, 0.34], [75, 0.51], [100, 0.67], [125, 0.82]]) });
  assert.ok(f.ok);
  near(f.paramList[0].val, 0.0064457142857, 1e-9); near(f.paramList[1].val, 0.0204761904762, 1e-9);
  near(f.paramList[0].se, 5.0251070e-5, 1e-6); near(f.r2, 0.99975694590, 1e-9);
});
test("4PL matches scipy curve_fit to 5 figures", () => {
  const f = cf.cfFit({ model: "hill", pts: P([[1, 0.09], [3, 0.12], [10, 0.55], [30, 1.3], [100, 2.2], [300, 2.45]]) });
  assert.ok(f.ok);
  const want = [0.05120886, 2.56116315, 29.25480244, 1.38160172], se = [0.04548408, 0.07135118, 2.07455024, 0.13507568];
  f.paramList.forEach((p, i) => { near(p.val, want[i], 1e-5); near(p.se, se[i], 1e-4); });
  near(f.sse, 0.0043591587, 1e-5);
});
test("custom Michaelis-Menten converges from any start", () => {
  for (const s of [{ Vmax: 1, Km: 1 }, { Vmax: 1000, Km: 1000 }, { Vmax: 0.001, Km: 1e5 }]) {
    const m = cf.cfAutoFit({ model: "custom", customExpr: "Vmax*x/(Km+x)", customParams: s, pts: P([[1, 7], [2, 12.5], [5, 25], [10, 43], [20, 64], [50, 87], [100, 104]]) });
    assert.ok(m.ok, JSON.stringify(m));
    near(m.params.Vmax, 122.02553203, 1e-4); near(m.params.Km, 18.61088844, 1e-4);
  }
});
test("a formula with no parameters is refused cleanly", () => {
  const m = cf.cfAutoFit({ model: "custom", customExpr: "2*x", customParams: {}, pts: P([[1, 2], [2, 4], [3, 6]]) });
  assert.equal(m.ok, false);
});
test("the linear solver keeps the pivot (the bug in the first draft)", () => {
  const s = cf.cfSolve([[2, 1], [1, 3]], [3, 5]);
  near(s[0], 0.8); near(s[1], 1.4);
});
test("parser is case-sensitive: only lowercase x, pi and e are special", () => {
  assert.deepEqual(cf.cfCompile("E*x").params, ["E"]);
  assert.deepEqual(cf.cfCompile("Pi*x").params, ["Pi"]);
  assert.deepEqual(cf.cfCompile("2x").params, []);
  assert.deepEqual(cf.cfCompile("x y").params, ["y"]);
});
test("parser precedence: right-associative power, unary minus, implicit multiplication", () => {
  assert.equal(cf.cfCompile("2^3^2").evalFn({}), 512);
  assert.equal(cf.cfCompile("-x^2").evalFn({ x: 2 }), -4);
  assert.equal(cf.cfCompile("2x").evalFn({ x: 2 }), 4);
  assert.equal(cf.cfCompile("2(x+1)").evalFn({ x: 2 }), 6);
});
test("t table: exact to df 30, then interpolated, then the normal limit", () => {
  near(cf.cfT95(5), 2.571, 1e-3); near(cf.cfT95(16), 2.12, 1e-3); near(cf.cfT95(500), 1.96, 1e-3);
  assert.ok(cf.cfT95(35) > 2.02 && cf.cfT95(35) < 2.04);
});
test("a point switched off is left out of the fit", () => {
  const all = P([[0, 0], [1, 1], [2, 2], [3, 3], [4, 50]]);
  const withOut = all.map((p, i) => (i === 4 ? { ...p, off: true } : p));
  const f = cf.cfFit({ model: "linear", pts: withOut });
  near(f.paramList[0].val, 1, 1e-9);
});
