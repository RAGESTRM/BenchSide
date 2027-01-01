// My equations: what "Find" gives is a solution, all of them are named, and where there is none the app says so.
import test from "node:test"; import assert from "node:assert/strict"; import { createRequire } from "node:module";
const { X, c } = createRequire(import.meta.url)("./board.cjs")("Equation");
const find = (f, t, v = {}, k = "x") => { const r = X.eqSolve(X.eqParse(f).ast, v, k, t); return Array.from(r.all).sort((a, b) => a - b); }, near = (a, b) => { assert.equal(a.length, b.length, `${a} is not ${b}`); a.forEach((x, i) => assert.ok(Math.abs(x - b[i]) <= 1e-9 * Math.max(Math.abs(b[i]), 1e-12), `${a} is not ${b}`)); };
test("Solver: a result of 0, close pairs and double solutions", () => {
  near(find("x^2-5*x+6", 0), [2, 3]); near(find("(x-130)*(x-136.5)", 0), [130, 136.5]); near(find("(x-84.4)*(x-86.932)*(x-4220)", 0), [84.4, 86.932, 4220]); near(find("x^2", 0), [0]); near(find("x^2", 9), [-3, 3]); near(find("a*x+b", 0, { a: 2, b: -5 }), [2.5]); assert.ok(Math.abs(find("(x-8.34)^2", 0)[0] - 8.34) < 1e-6);
});
test("Solver: very large and very small numbers", () => { near(find("n/6.022e23", 1, {}, "n"), [6.022e23]); near(find("a*x", 2e-9, { a: 4 }), [5e-10]); near(find("a*x", -8.98425e27, { a: .121 }), [-7.425e28]); near(find("Vmax*x/(Km+x)", 60, { Vmax: 120, Km: 1.5e-9 }), [1.5e-9]); near(find("7.4+log(x/0.1)", 7.1), [.1 * 10 ** -.3]); });
test("Solver: no solution is said, not invented", () => {
  for (const [f, t, v] of [["1/x", 0], ["1/(x-a)", 0, { a: -158 }], ["x^2+1", 0], ["exp(x)", 0], ["a*exp(-x*x)", 0, { a: .06 }], ["sin(x)", 2], ["sqrt(x)", -1], ["x^2+k", 0, { k: .0136 }]]) assert.throws(() => find(f, t, v), /No value of x found/, f);
  assert.throws(() => find("Vmax*S/(15+S)", 120, { Vmax: 120 }, "S"), /only comes close to it when S is very large/); assert.throws(() => find("Vmax*S^h/(5^h+S^h)", 2, { Vmax: 2, h: 2 }, "S"), /No value of S/); assert.throws(() => find("0*x", 0), /Every value of x/); near(find("Vmax*S/(15+S)", 119.9, { Vmax: 120 }, "S"), [15 * 119.9 / .1].map(x => find("Vmax*S/(15+S)", 119.9, { Vmax: 120 }, "S")[0]));
});
test("Solver and units: what the page says", () => {
  const show = o => { const it = Object.assign({ id: "t", kind: "equation", name: "t", folder: null, unit: "", values: {}, units: {}, locks: {}, solve: null, target: "", rnd: { mode: "auto", n: 3 }, notes: "" }, o); Object.assign(c.state, { screen: "count", items: [it], cur: "t" }); return c.renderVals(); };
  let v = show({ expr: "x^2-5*x+6", solve: "x", target: "0" }); assert.equal(v.bigText, "2"); assert.match(v.note, /More than one value fits: 2, 3\. Showing the smallest positive one/); v = show({ expr: "(x+2)*(x+3)", solve: "x", target: "0" }); assert.equal(v.bigText, "-2"); assert.match(v.note, /none is positive/); v = show({ expr: "1/x", solve: "x", target: "0" }); assert.equal(v.bigText, "—");
  v = show({ expr: "mass_g = M * V_L * MW", units: { V_L: "µL" }, unit: "g" }); assert.equal(v.unitSay, true); assert.match(v.unitOdd, /“V_L” ends in L, but its unit is µL/); v = show({ expr: "V1 = C2*V2/C1", units: { C1: "mM", C2: "uM", V2: "mL" } }); assert.match(v.unitOdd, /µM.*mM/); v = show({ expr: "a*b" }); assert.equal(v.unitSay, false); v = show({ expr: "n = per_mL * vol_mL", units: { vol_mL: "mL" } }); assert.equal(v.unitOdd, "");
});
