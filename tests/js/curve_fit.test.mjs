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
test("a point switched off is left out of the fit", () => {
  const all = P([[0, 0], [1, 1], [2, 2], [3, 3], [4, 50]]);
  const withOut = all.map((p, i) => (i === 4 ? { ...p, off: true } : p));
  const f = cf.cfFit({ model: "linear", pts: withOut });
  near(f.paramList[0].val, 1, 1e-9);
});

const REF = require("./curve_ref.json");
test("t values match scipy to 4 decimals", () => { for (const d in REF.t95) assert.ok(Math.abs(cf.cfT95(+d) - REF.t95[d]) < 1e-4, `df ${d}: ${cf.cfT95(+d)} vs ${REF.t95[d]}`); });
test("every model matches scipy in any unit, weighted or not: values and standard errors", () => {
  for (const c of REF.fits) {
    const it = { model: c.model, weight: c.weight, pts: c.x.map((x, i) => ({ x, y: c.y[i] })) };
    if (c.model === "custom") { it.customExpr = "Vmax*x/(Km+x)"; const a = cf.cfAutoFit(it); assert.ok(a.ok); it.customParams = a.params; it.fitted = true; }
    const f = cf.cfFit(it); assert.ok(f.ok, f.err);
    f.paramList.forEach((p, i) => { assert.ok(Math.abs(p.val - c.val[i]) < 1e-4 * c.se[i] + 1e-9 * Math.abs(c.val[i]), `${c.model} ${p.name} ${p.val} vs ${c.val[i]}`); assert.ok(Math.abs(p.se / c.se[i] - 1) < 5e-4, `${c.model} ${p.name} se ${p.se} vs ${c.se[i]}`); });
  }
});
test("units change nothing: a molar S-curve is the micromolar one", () => {
  const X = [0, 0.1, 0.3, 1, 3, 10, 30], Y = [0.05, 0.11, 0.24, 0.62, 1.21, 1.84, 2.1], fit = k => cf.cfFit({ model: "hill", pts: X.map((x, i) => ({ x: x * k, y: Y[i] })) });
  const a = fit(1), b = fit(1e-6); assert.ok(Math.abs(b.paramList[2].val * 1e6 / a.paramList[2].val - 1) < 1e-6); assert.ok(Math.abs(b.inv(1) * 1e6 / a.inv(1) - 1) < 1e-6); assert.ok(Math.abs(b.lim(1)[1] * 1e6 / a.lim(1)[1] - 1) < 1e-5);
});
test("a fitted formula follows its standards", () => {
  const pts = P([[2, 14], [5, 29], [10, 47], [25, 74], [50, 92], [100, 105]]), f = cf.cfFit({ model: "custom", customExpr: "Vmax*x/(Km+x)", customParams: { Vmax: 120, Km: 15 }, fitted: true, pts });
  near(f.paramList[0].val, 121.4544834, 1e-5); near(f.paramList[1].val, 15.90133822, 1e-5);
});
test("a signal that two amounts give is reported as two", () => { const f = cf.cfFit({ model: "custom", customExpr: "4*x-x^2", pts: P([[0, 0], [1, 3], [2, 4], [3, 3], [4, 0]]) }); assert.deepEqual(f.many(3).map(v => +v.toFixed(6)), [1, 3]); });
test("the interval read off the band contains the reading, and is open where the data set no limit", () => {
  const f = cf.cfFit({ model: "linear", pts: P([[0, 0.02], [25, 0.18], [50, 0.34], [75, 0.51], [100, 0.67], [125, 0.82]]) }), l = f.lim(0.3); near(f.inv(0.3), 43.3658, 1e-5); near((l[1] - l[0]) / 2, 2.48, 5e-3); assert.ok(l[0] < f.inv(0.3) && f.inv(0.3) < l[1]);
  const flat = cf.cfFit({ model: "linear", pts: P([[0, 1], [1, 1.4], [2, 0.7], [3, 1.3], [4, 0.9], [5, 1.25]]) }).lim(1.2); assert.ok(flat.tooFlat || flat[0] === null || flat[1] === null);
});
test("S-curve: the interval of an unknown does not depend on the others, or on the units", () => {
  const P0 = [[0, .05806], [0, .05717], [7.8, .11], [7.8, .1187], [15.6, .1931], [15.6, .1996], [31.2, .3345], [31.2, .3551], [62.5, .6035], [62.5, .6266], [125, 1.08], [125, 1.081], [250, 1.398], [250, 1.481], [500, 2.027], [500, 1.957]];
  for (const k of [1, 1e-3, 1e-9]) { const f = cf.cfFit({ model: "hill", pts: P(P0.map(([x, y]) => [x * k, y])) }), a = f.lim(.8212); [.08686, 1.698, .1364, 2, .06].forEach(y => { f.lim(y); f.unc(y); }); const b = f.lim(.8212); assert.ok(Math.abs(a[0] - b[0]) < 1e-9 * b[0] && Math.abs(a[1] - b[1]) < 1e-9 * b[1]); assert.ok(Math.abs(b[0] / k - 75.069) < .02 && Math.abs(b[1] / k - 109.13) < .02, `${b}`); }
  const g = cf.cfFit({ model: "hill", pts: P([[1, .05], [2, .09], [4, .18], [8, .37], [16, .71], [32, 1.40]]) }).lim(.5); assert.ok(Math.abs(g[0] - 10.27) < .01 && Math.abs(g[1] - 11.97) < .01, `${g}`);
});
test("the engine tested here is the one in the app", async () => { const fs = await import("node:fs"), at = f => fs.readFileSync(new URL("../../" + f, import.meta.url), "utf8"); assert.ok(at("design/Curve.dc.html").includes(at("tools/parts/curve_fit.js").trim())); });
