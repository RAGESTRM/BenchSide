// Run with: node --test tests/js
import { test } from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
require("../../docs/js/core.js");
const C = globalThis.BenchCore;
const close = (a, b, tol = 1e-9) => assert.ok(Math.abs(a - b) <= tol * Math.max(1, Math.abs(b)), `${a} ≉ ${b}`);

test("evaluator: precedence, unary minus, powers", () => {
  close(C.evaluate("2+3*4"), 14);
  close(C.evaluate("-2^2"), -4);
  close(C.evaluate("2^-3"), 0.125);
  close(C.evaluate("2^3^2"), 512);
  close(C.evaluate("(1+2)(3+4)"), 21);
  close(C.evaluate("2pi"), 2 * Math.PI);
  close(C.evaluate("3e2"), 300);
  close(C.evaluate("3e"), 3 * Math.E);
  close(C.evaluate("50%"), 0.5);
  close(C.evaluate("5!"), 120);
  close(C.evaluate("1.5E-3*2"), 0.003);
});
test("evaluator: functions, constants, degrees, ans", () => {
  close(C.evaluate("sqrt(16)+ln(e)+log(1000)"), 8);
  close(C.evaluate("sin(30)", { degrees: true }), 0.5);
  close(C.evaluate("asin(1)", { degrees: true }), 90);
  close(C.evaluate("58.44*0.15*0.5"), 4.383);
  close(C.evaluate("max(1,7,3)"), 7);
  close(C.evaluate("ans*2", { ans: 21 }), 42);
  close(C.evaluate("0.5 NA"), 3.01107038e23);
  close(C.evaluate("√9 × 2 ÷ 3 − 1"), 1);
});
test("evaluator: clear errors", () => {
  for (const bad of ["", "2+", "(1+2", "foo(2)", "2 $ 3", "sqrt(-1)", "ans+1"]) assert.throws(() => C.evaluate(bad), Error, bad);
});

test("CSV/TSV parsing with quotes, BOM and header detection", () => {
  const rows = C.parseDelimited('\uFEFFSample,"Conc, mg/mL",A595\nS1,0.125,0.21\n"S ""2""",0.25,0.39\n\n');
  assert.deepEqual(rows[0], ["Sample", "Conc, mg/mL", "A595"]);
  assert.equal(rows[2][0], 'S "2"');
  assert.equal(C.detectDelimiter("a\tb\n1\t2"), "\t");
  assert.equal(C.detectDelimiter("a;b;c\n1,5;2;3"), ";");
  const ds = C.toDataset(rows);
  assert.deepEqual(ds.columns, ["Sample", "Conc, mg/mL", "A595"]);
  assert.equal(ds.rows.length, 2);
  assert.equal(C.toDataset([["1", "2"], ["3", "4"]]).columns[0], "Column 1");
  assert.equal(C.toNumber("1,234.5"), 1234.5);
  assert.ok(isNaN(C.toNumber("12 mg")));
  assert.equal(C.toDelimited(["a", "b"], [["x,y", '1"']]), 'a,b\n"x,y","1"""');
});

test("stats and linear fit", () => {
  const d = C.describe([2, 4, 4, 4, 5, 5, 7, 9]);
  close(d.mean, 5); close(d.sd, 2.138089935299395); assert.equal(d.n, 8); close(d.median, 4.5);
  const f = C.linearFit([0, 1, 2, 3], [1, 3, 5, 7]);
  close(f.slope, 2); close(f.intercept, 1); close(f.r2, 1);
  assert.equal(C.linearFit([1, 1], [2, 3]), null);
});

test("auto chart picks a sensible first plot", () => {
  const curve = { columns: ["BSA (µg/mL)", "A595 rep1", "A595 rep2"], rows: [["0", ".0", ".01"], ["125", ".1", ".11"], ["250", ".2", ".19"]] };
  assert.equal(C.autoChart(curve).type, "line");
  assert.deepEqual(C.autoChart(curve).ys, ["A595 rep1", "A595 rep2"]);
  const groups = { columns: ["Treatment", "Viability"], rows: [["Ctrl", "98"], ["Ctrl", "96"], ["Drug", "60"], ["Drug", "64"]] };
  assert.equal(C.autoChart(groups).type, "meansd");
  const g = C.groupMeans(groups, "Treatment", "Viability");
  assert.deepEqual(g.map(x => [x.label, x.mean]), [["Ctrl", 97], ["Drug", 62]]);
  const cats = { columns: ["Gene", "Fold"], rows: [["A", "1"], ["B", "2.5"]] };
  assert.equal(C.autoChart(cats).type, "bar");
  const scatter = { columns: ["x", "y"], rows: [["3", "1"], ["1", "2"], ["2", "3"]] };
  assert.equal(C.autoChart(scatter).type, "scatter");
});

test("bench solvers", () => {
  const d = C.solveDilution({ c1: 10, c2: 1, v2: 1 });
  close(d.v1, 0.1); close(d.diluent, 0.9);
  assert.throws(() => C.solveDilution({ c1: 10, c2: 1 }));
  close(C.solveMolarity({ mw: 58.44, concentration_M: 0.15, volume_L: 0.5 }).mass_g, 4.383);
  close(C.solveMolarity({ mw: 58.44, mass_g: 5.844, volume_L: 1 }).concentration_M, 0.1);
});

test("numbers the way people type them", () => {
  const cases = { "0,045": 0.045, "1,5": 1.5, "-3,25": -3.25, ",5": 0.5, "0.045": 0.045, "1,234.5": 1234.5, "1.234,5": 1234.5, "1,234,567": 1234567, "12,34,567": 1234567, "1 000": 1000, "12 500,5": 12500.5, "1\u202f000": 1000, "100,000": 100000, "12,3456": 12.3456, "1,2e-3": 0.0012, "−2,5": -2.5, "1e5": 1e5 };
  for (const [s, v] of Object.entries(cases)) assert.equal(C.toNumber(s), v, s);
  for (const s of ["1,2,3", "12 mg", "1.2.3", "", "1,23.4", "a,5"]) assert.ok(Number.isNaN(C.toNumber(s)), s);
  assert.equal(C.plainNumber("1,948", true), "1.948"); assert.equal(C.plainNumber("1,948", false), "1948");
  // a table settles it: 0,532 beside 1,948 means decimals; with a point anywhere, or nothing to go by, it is left alone
  assert.deepEqual(C.settleCommas([["a", "0,532"], ["b", "1,948"]]), [["a", "0.532"], ["b", "1.948"]]);
  assert.deepEqual(C.settleCommas([["1,948"], ["0.5"]]), [["1,948"], ["0.5"]]); assert.deepEqual(C.settleCommas([["1,948"], ["2,100"]]), [["1,948"], ["2,100"]]);
});
