// The statistics against SciPy and statsmodels on 160 random data sets, from 1e-9 to 1e8, 2 to 400 values a group (tools/checks/stats_ref.py wrote the answers).
import { test } from "node:test"; import assert from "node:assert/strict"; import fs from "node:fs"; import "../../docs/js/core.js";
const C = globalThis.BenchCore, ref = JSON.parse(fs.readFileSync(new URL("./stats_ref.json", import.meta.url)));
const near = (a, b, m, rel = 1e-7) => assert.ok(Math.abs(a - b) <= rel * Math.abs(b) + (b === 0 ? 1e-12 : 0) || (Math.abs(a) < 1e-250 && Math.abs(b) < 1e-250), `${m}: ${a} should be ${b}`);
test("Welch, paired, ANOVA, Welch's ANOVA, Holm, line and summary match SciPy on every data set", () => ref.forEach((d, i) => {
  const [a, b] = d.g, n = Math.min(a.length, b.length), gs = d.g.map((values, k) => ({ label: "g" + k, values })), size = Math.max(...a.concat(b).map(Math.abs)), abs = (x, y, m) => assert.ok(Math.abs(x - y) < 1e-7 * size, `${i} ${m}: ${x} should be ${y}`);
  const w = C.welchT(a, b); near(w.p, d.welch[2], i + " Welch p", 1e-6); near(w.df, d.welch[1], i + " df"); abs(w.ci95[0], d.welch[3], "CI"); abs(w.ci95[1], d.welch[4], "CI");
  const p = C.pairedT(a.slice(0, n), b.slice(0, n)); near(p.p, d.paired[1], i + " paired p", 1e-6); abs(p.ci95[0], d.paired[2], "paired CI");
  const an = C.anova1(gs); near(an.p, d.anova[1], i + " ANOVA p", 1e-6); near(an.F, d.anova[0], i + " F", 1e-6); const wa = C.welchAnova(gs); near(wa.F, d.welchAnova[0], i + " Welch F", 1e-6); near(wa.df2, d.welchAnova[1], i + " Welch df"); near(wa.p, d.welchAnova[2], i + " Welch's ANOVA p", 1e-6);
  C.pairwiseWelchHolm(gs).forEach((x, k) => near(x.pHolm, d.holm[k], i + " Holm", 1e-6)); if (d.lin) { const f = C.linearFit(a.slice(0, n), b.slice(0, n)); near(f.slope, d.lin[0], i + " slope", 1e-6); near(f.r2, d.lin[2], i + " R2", 1e-6); }
  const s = C.describe(a); near(s.mean, d.desc[0], "mean"); near(s.sd, d.desc[1], "SD"); near(s.sem, d.desc[2], "SEM"); near(s.median, d.desc[3], "median");
}));
test("data with no spread, gaps and equal values", () => {
  assert.equal(C.describe([.1, .1, .1]).sd, 0); assert.throws(() => C.welchT([.1, .1, .1], [.1, .1, .1, .1]), /variance/); assert.throws(() => C.anova1([.1, .1, .1].map((x, i) => ({ label: i, values: [x, x, x] }))), /same/); assert.throws(() => C.pairedT([.3, .4, .5], [.1, .2, .3]), /identical/);
  assert.equal(C.linearFit([1, 2, 3], [.1, .1, .1]).r2, 0); assert.equal(C.welchT([1, "", 2, null], [3, 4]).nA, 2); assert.equal(C.pairedT([1, "", 3, 9], [2, 5, 5, 8]).nPairs, 3); assert.equal(C.welchAnova([{ values: [1, 2] }, { values: [3] }]), null);
});
