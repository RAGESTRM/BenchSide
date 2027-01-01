// Checked against outside references: Biopython 1.89 (REBASE cut positions), SciPy 1.18, and the puromycin data of
// Treloar (1974), whose fit is published with R's nls: Vmax 212.7 (SE 6.95), Km 0.0641 (SE 0.0083).
import { test } from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
require("../../docs/js/core.js"); require("../../docs/js/assays.js");
const A = globalThis.BenchAssays, RE = require("./restriction_ref.json"), QP = require("./qpcr_ref.json");
const close = (a, b, tol = 1e-6) => assert.ok(Math.abs(a - b) <= tol * Math.max(1, Math.abs(b)), `${a} is not ${b}`);
const sorted = v => [...new Set(v)].sort((a, b) => a - b);

test("restriction: all enzymes cut where Biopython says, linear and circular", () => {
  assert.equal(A.ENZYMES.length, Object.keys(RE.linear).length);
  for (const e of A.ENZYMES) {
    assert.deepEqual(sorted(A.cuts(RE.seq, e, true).map(c => c.at)), sorted(RE.circular[e.name]), e.name + " circular");
    assert.deepEqual(sorted(A.cuts(RE.seq, e, false).map(c => c.at)), sorted(RE.linear[e.name]), e.name + " linear");
  }
});
test("restriction: fragments add up, a site over the join is found, ends are named", () => {
  const s = RE.seq;
  for (const circ of [true, false]) for (const k of [["EcoRI"], ["HinfI", "TaqI"], ["AluI", "BsaI"]]) { const d = A.digest(s, k, circ); assert.equal(d.fragments.reduce((a, f) => a + f.len, 0), s.length); assert.equal(d.fragments.length, d.uncut ? 1 : d.cuts.length + (circ ? 0 : 1)); }
  const join = "TTC" + "A".repeat(30) + "GAA"; assert.equal(A.cuts(join, "EcoRI", true).length, 1); assert.equal(A.cuts(join, "EcoRI").length, 0);
  assert.equal(A.digest(join, ["EcoRI"], true).fragments[0].len, 36); assert.ok(A.digest("ACGT", ["EcoRI"]).uncut);
  assert.equal(A.cuts("AAAAGGTCTCAGCTTAAAA", "BsaI")[0].over, "GCTT"); assert.equal(A.cuts("AAACTGCAGAAA", "PstI")[0].end, "3′"); assert.equal(A.cuts("AAACTGCAGAAA", "PstI")[0].over, "TGCA");
  assert.equal(A.compatible("BamHI", "BglII"), true); assert.equal(A.compatible("EcoRI", "BamHI"), false); assert.equal(A.compatible("KpnI", "Acc65I"), null); assert.equal(A.compatible("EcoRV", "SmaI"), true); assert.equal(A.compatible("BsaI", "BsmBI"), null); assert.equal(A.compatible("KpnI", "SacI"), false);
});
test("kinetics: puromycin data matches the published fit", () => {
  const S = [.02, .02, .06, .06, .11, .11, .22, .22, .56, .56, 1.1, 1.1], V = [76, 47, 97, 107, 123, 139, 159, 152, 191, 201, 207, 200], r = A.michaelis(S, V, { enzyme: 2 });
  close(r.Vmax, 212.68374, 1e-5); close(r.Km, 0.06412128, 1e-5); close(r.seVmax, 6.94715, 1e-3); close(r.seKm, 0.00828095, 1e-3); close(r.kcat, r.Vmax / 2); assert.deepEqual(r.warn, []);
});
test("kinetics: says when the data cannot answer", () => {
  assert.throws(() => A.michaelis([1, 2, 3, 4], [1, 2, 3, 4]), /never level off/); assert.throws(() => A.michaelis([1, 2], [1, 2]), /at least 4/);
  const s = [1, 2, 4, 8], v = s.map(x => 100 * x / (20 + x)); const r = A.michaelis(s, v); close(r.Km, 20, 1e-4); assert.match(r.warn.join(), /under 2 × Km/);
  assert.match(A.michaelis([1, 2, 4, 8, 16, 32], [30, 47, 62, 70, 66, 50]).warn.join(), /substrate inhibition/);
});
test("qPCR: matches a separate calculation, with and without measured efficiencies", () => {
  const rows = QP.rows.map(([sample, group, target, ct]) => ({ sample, group, target, ct }));
  for (const [eff, ref] of [[{}, QP.plain], [{ IL6: 1.95, GAPDH: 2.02, ACTB: 1.98 }, QP.eff]]) {
    const r = A.qpcr({ rows, refs: ["GAPDH", "ACTB"], control: "ctrl", eff }), x = r.results.find(q => q.group === "LPS");
    close(x.fold, ref[0]); close(x.p, ref[1], 1e-6); close(x.ci95[0], ref[2], 1e-5); close(x.ci95[1], ref[3], 1e-5); assert.equal(x.n, 3); close(r.results.find(q => q.control).fold, 1);
  }
});
test("qPCR: missing wells, bad replicates and wrong choices are said", () => {
  const w = (s, g, t, ct) => ({ sample: s, group: g, target: t, ct }), rows = [w("a", "c", "X", 25), w("a", "c", "R", 18), w("b", "t", "X", "Undetermined"), w("b", "t", "R", 18), w("d", "t", "X", 23), w("d", "t", "X", 25), w("d", "t", "R", 18)];
  const r = A.qpcr({ rows, refs: "R", control: "c" }); assert.match(r.warn.join(" "), /1 well has no Ct/); assert.match(r.warn.join(" "), /spread by 1\.41/); assert.match(r.warn.join(" "), /fewer than 3 samples/);
  const t = r.results.find(x => x.group === "t"); assert.equal(t.n, 1); close(t.fold, 2); assert.ok(Number.isNaN(t.p));
  assert.throws(() => A.qpcr({ rows, refs: "ACTB" }), /No wells for the reference gene ACTB/); assert.throws(() => A.qpcr({ rows, refs: "R", eff: { X: 95 } }), /above 1 and not more than 2\.2/); assert.throws(() => A.qpcr({ rows: [w("a", "c", "R", 1), w("a", "t", "R", 1)], refs: "R" }), /two groups/);
  const e = A.qpcrEfficiency([1, 10, 100, 1000], [30, 26.678, 23.356, 20.034]); close(e.percent, 100, 1e-3); assert.ok(e.ok);
});
test("growth: finds a known rate, lag and doubling time", () => {
  const t = Array.from({ length: 41 }, (_, i) => i * 0.25), od = t.map(x => 0.04 + (x < 2 ? 0.02 : Math.min(0.9, 0.02 * Math.exp(1.386294 * (x - 2))))), g = A.growth(t, od, { blank: 0.04 });
  close(g.mu, 1.386294, 1e-5); close(g.td, 0.5, 1e-5); close(g.lag, 2, 1e-5); close(g.top, 0.9); assert.match(g.warn.join(), /often too low/);
  assert.throws(() => A.growth([0, 1, 2, 3], [.5, .4, .3, .2]), /do not rise/); assert.throws(() => A.growth([0, 1], [.1, .2]), /at least 3/);
  const d = A.doubling(1e5, 8e5, 72); close(d.doublings, 3); close(d.td, 24); assert.throws(() => A.doubling(5, 4, 1), /not higher/);
});
const grid = (f, sep = "\t") => Array.from({ length: 8 }, (_, r) => Array.from({ length: 12 }, (_, c) => f(r, c)).join(sep));
const nums = sep => Array.from({ length: 12 }, (_, i) => i + 1).join(sep);
test("plate reader: lettered grids, two wavelengths, bare grids, lists", () => {
  const f = (r, c) => (r * 12 + c) / 100, L = "ABCDEFGH";
  let r = A.plateReader("Software Version\t3.1\n\nResults\n\t" + nums("\t") + "\n" + grid(f).map((l, i) => L[i] + "\t" + l + "\t570").join("\n") + "\n"); assert.equal(r.plates.length, 1); assert.equal(r.plates[0].values[13], 0.13); assert.equal(r.plates[0].label, "570"); assert.equal(r.plates[0].got, 96);
  r = A.plateReader("\t" + nums("\t") + "\n" + L.split("").map((l, i) => `${l}\t${grid(f)[i]}\tRead 1:570\n\t${grid((a, b) => f(a, b) + 1)[i]}\tRead 2:630`).join("\n")); assert.deepEqual(r.plates.map(p => p.label), ["Read 1:570", "Read 2:630"]); assert.equal(r.plates[1].values[95], 1.95); assert.equal(r.plates[0].values[95], 0.95);
  r = A.plateReader("Plate:\tPlate1\nTemperature(¡C)\t" + nums("\t") + "\n" + grid(f).map((l, i) => (i ? "" : "25.1") + "\t" + l).join("\n") + "\n\n~End"); assert.equal(r.plates[0].values[12], 0.12); assert.equal(r.plates[0].got, 96);
  r = A.plateReader("<>;" + nums(";") + "\n" + grid((a, b) => String(f(a, b).toFixed(2)).replace(".", ","), ";").map((l, i) => L[i] + ";" + l).join("\n")); assert.equal(r.plates[0].values[25], 0.25);
  r = A.plateReader("Well,Sample,OD600\nA1,x,0.1\nA2,y,OVRFLW\nB01,z,0.3\nH12,q,0.4"); assert.equal(r.plates[0].wells, 96); assert.equal(r.plates[0].label, "OD600"); assert.equal(r.plates[0].values[12], 0.3); assert.equal(r.plates[0].values[1], null); assert.match(r.warn[0], /1 well is above/);
  assert.throws(() => A.plateReader("hello\nworld"), /No plate found/);
});
test("plate reader: 24 and 384 wells, and a gap stays a gap", () => {
  const h = n => "\t" + Array.from({ length: n }, (_, i) => i + 1).join("\t"), g = (R, C) => Array.from({ length: R }, (_, r) => String.fromCharCode(65 + r) + "\t" + Array.from({ length: C }, (_, c) => r * C + c + 1).join("\t")).join("\n");
  let r = A.plateReader(h(24) + "\n" + g(16, 24)); assert.equal(r.plates[0].wells, 384); assert.equal(r.plates[0].values[383], 384);
  r = A.plateReader(h(6) + "\n" + g(4, 6)); assert.equal(r.plates[0].wells, 24);
  r = A.plateReader(h(12) + "\nA\t" + Array(12).fill("0.5").join("\t") + "\nB\t0.1\t\t0.3" + "\t".repeat(9) + "\nC" + "\t".repeat(12) + "\nD\t" + Array(12).fill("0.9").join("\t")); assert.equal(r.plates[0].values[12], 0.1); assert.equal(r.plates[0].values[13], null); assert.equal(r.plates[0].values[24], null); assert.equal(r.plates[0].values[36], 0.9);
});
test("growth: a noisy plate reader does not make cultures look faster", () => {
  let sd = 3; const R = () => (sd = (sd * 1103515245 + 12345) % 2147483648) / 2147483648, G = () => Math.sqrt(-2 * Math.log(1 - R())) * Math.cos(6.283185 * R());
  for (const [every, rel, add] of [[1 / 6, .02, .002], [1 / 12, .02, .002], [1 / 12, .05, .004]]) { const err = [], lag = []; for (let k = 0; k < 120; k++) { const T = [], Y = []; for (let t = 0; t <= 10; t += every) { const e = .008 * Math.exp(Math.LN2 / .5 * Math.max(0, t - 1)); T.push(t); Y.push(1.2 * e / (1.2 + e) * (1 + rel * G()) + add * G() + .1); } const g = A.growth(T, Y, { blank: .1 }); err.push(g.td / .5 - 1); if (Number.isFinite(g.lag)) lag.push(g.lag); }
    const mid = q => q.sort((a, b) => a - b)[q.length >> 1]; assert.ok(Math.abs(mid(err)) < .06, "median error " + mid(err)); assert.ok(err[6] > -.16 && err[113] < .16, "spread " + err[6] + " to " + err[113]); assert.ok(Math.abs(mid(lag) - 1) < .15, "lag " + mid(lag)); }
});
