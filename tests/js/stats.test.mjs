// Reference values computed with SciPy 1.18 (scipy.stats.ttest_ind / ttest_rel / f_oneway).
import { test } from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
require("../../docs/js/core.js");
const C = globalThis.BenchCore;
const REF = { welch: { t: -4.689333397801448, p: 0.002897176746747491 }, paired: { t: -5.525641164640886, p: 0.011677441452832895 }, anova: { F: 21.696682464455016, p: 0.0003608676738876541 } };
const close = (a, b, tol = 1e-9) => assert.ok(Math.abs(a - b) <= tol * Math.max(1, Math.abs(b)), `${a} ≉ ${b}`);
const A = [5.1, 4.9, 5.6, 5.8, 6.0], B = [6.9, 7.1, 6.4, 7.6], G3 = [5.0, 5.2, 4.8];

test("Welch t-test matches SciPy", () => {
  const r = C.welchT(A, B);
  close(r.t, REF.welch.t); close(r.p, REF.welch.p);
  assert.ok(r.ci95[0] < r.diff && r.diff < r.ci95[1]);
});
test("paired t-test matches SciPy", () => {
  const r = C.pairedT(A.slice(0, 4), B);
  close(r.t, REF.paired.t); close(r.p, REF.paired.p);
});
test("one-way ANOVA matches SciPy, Holm post-hoc is monotone", () => {
  const groups = [{ label: "A", values: A }, { label: "B", values: B }, { label: "C", values: G3 }];
  const r = C.anova1(groups);
  close(r.F, REF.anova.F); close(r.p, REF.anova.p); assert.equal(r.df1, 2); assert.equal(r.df2, 9);
  const ph = C.pairwiseWelchHolm(groups);
  assert.equal(ph.length, 3);
  ph.forEach(x => assert.ok(x.pHolm >= x.p && x.pHolm <= 1));
});
test("tests refuse data they can't handle", () => {
  assert.throws(() => C.welchT([1], [2, 3]));
  assert.throws(() => C.anova1([{ label: "x", values: [1, 2] }]));
});
test("t critical value", () => { close(C.tCritical(10), 2.2281388519649385, 1e-9); });

test("linear standard curve reads unknowns back and flags extrapolation", () => {
  const x = [0, 250, 500, 1000], y = [0.01, 0.135, 0.26, 0.51]; // y = 0.01 + 0.0005 x exactly
  const r = C.standardCurve(x, y, [{ label: "S1", signal: 0.21 }, { label: "S2", signal: 0.9 }, { label: "S3", signal: "x" }], "linear", 2);
  close(r.results[0].conc, 800); assert.equal(r.results[0].note, "");
  assert.match(r.results[1].note, /above highest standard/);
  assert.equal(r.results[2].note, "not a number");
});
test("quadratic standard curve picks the root inside the standards", () => {
  const x = [0, 1, 2, 3, 4], y = x.map(v => 0.1 + 0.5 * v - 0.05 * v * v);
  const r = C.standardCurve(x, y, [{ label: "u", signal: 0.1 + 0.5 * 2.5 - 0.05 * 6.25 }], "quadratic");
  close(r.fit.c, -0.05, 1e-8); close(r.results[0].conc, 2.5, 1e-8);
});
