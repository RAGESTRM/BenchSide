// Scientific calculator engine: exactness, precedence, modes, calculus, statistics, errors.
import { test } from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
require("../../docs/js/calc.js");
const B = globalThis.BenchCalc;

const mk = (o) => B.create(o);
const show = (c, s, opts) => {
  const r = c.run(s, opts);
  if (!r.ok) return "ERR:" + r.label;
  return r.display.primary;
};
const num = (c, s) => {
  const r = c.run(s);
  assert.ok(r.ok, s + " -> " + (r.message || ""));
  const v = r.value;
  if (typeof v === "number") return v;
  if (v && v.n !== undefined) return Number(v.n) / Number(v.d);
  throw new Error("not a real: " + s);
};
const close = (a, b, tol = 1e-9) => assert.ok(Math.abs(a - b) <= tol * Math.max(1, Math.abs(b)), a + " vs " + b);

test("exact arithmetic", () => {
  const c = mk();
  assert.equal(show(c, "0.1+0.2"), "0.3");
  assert.equal(show(c, "1/3+1/6"), "0.5");
  assert.equal(c.run("1/3+1/6").display.secondary, "1/2");
  assert.equal(show(c, "1/3"), "1/3");
  assert.equal(show(c, "5!"), "120");
  assert.equal(show(c, "20!"), "2.43290200818×10¹⁸");
  assert.equal(show(c, "52 nCr 5"), "2598960");
  assert.equal(show(c, "10 nPr 3"), "720");
  assert.equal(show(c, "2^10"), "1024");
  assert.equal(show(c, "2^-3"), "0.125");
  assert.equal(show(c, "(1/2)^10"), "0.0009765625");
  assert.equal(show(c, "123456789*987654321"), "1.21932631113×10¹⁷");
  assert.equal(c.run("123456789*987654321").display.secondary, "121932631112635269");
  assert.equal(c.run("25!").display.secondary, "15511210043330985984000000");
  assert.equal(show(c, "7 mod 3"), "1");
  assert.equal(show(c, "-7 mod 3"), "2");
  assert.equal(show(c, "gcd(48,18)"), "6");
  assert.equal(show(c, "lcm(4,6)"), "12");
  assert.equal(show(c, "factor(360)"), "2³ × 3² × 5");
});

test("operator precedence and implicit multiplication", () => {
  const c = mk();
  assert.equal(show(c, "2+3*4"), "14");
  assert.equal(show(c, "-2^2"), "−4");
  assert.equal(show(c, "2^3^2"), "512");
  assert.equal(show(c, "(-2)^2"), "4");
  assert.equal(show(c, "6÷2(1+2)"), "1");
  assert.equal(show(c, "1/2pi"), "0.159154943092");
  assert.equal(show(c, "2(3+4)"), "14");
  assert.equal(show(c, "3!+4%"), "6.04");
  assert.equal(show(c, "2^-1"), "0.5");
  assert.equal(show(c, "(2+3"), "5"); // unclosed bracket closes itself
  assert.equal(show(c, "√9+∛27"), "6");
});

test("trigonometry: exact special angles, three angle units", () => {
  const c = mk();
  assert.equal(show(c, "sin(30)"), "0.5");
  assert.equal(show(c, "cos(60)"), "0.5");
  assert.equal(show(c, "tan(45)"), "1");
  assert.equal(show(c, "sin(45)"), "√2/2");
  assert.equal(show(c, "cos(90)"), "0");
  assert.equal(show(c, "sin(180)"), "0");
  assert.equal(show(c, "sin(390)"), "0.5");
  assert.equal(show(c, "tan(90)"), "ERR:Math ERROR");
  assert.equal(show(c, "asin(0.5)"), "30");
  assert.equal(show(c, "atan(1)"), "45");
  c.angle = "rad";
  assert.equal(show(c, "sin(pi)"), "0");
  assert.equal(show(c, "cos(pi/3)"), "0.5");
  assert.equal(show(c, "tan(pi/4)"), "1");
  assert.equal(show(c, "tan(pi/2)"), "ERR:Math ERROR");
  close(num(c, "sin(1e10)"), -0.4875060250875107, 1e-12);
  close(num(c, "sin(1)"), Math.sin(1), 1e-14);
  assert.equal(show(c, "atan(1)*4"), "π");
  c.angle = "grad";
  assert.equal(show(c, "sin(100)"), "1");
  assert.equal(show(c, "cos(200)"), "−1");
  assert.equal(show(c, "atan(1)"), "50");
});

test("hyperbolic, logarithms and roots", () => {
  const c = mk();
  close(num(c, "sinh(1)"), Math.sinh(1));
  close(num(c, "cosh(2)"), Math.cosh(2));
  close(num(c, "atanh(0.5)"), Math.atanh(0.5));
  close(num(c, "acosh(2)"), Math.acosh(2));
  assert.equal(show(c, "log(1000)"), "3");
  assert.equal(show(c, "log(8,2)"), "3");
  assert.equal(show(c, "ln(1)"), "0");
  close(num(c, "ln(10)"), Math.LN10);
  assert.equal(show(c, "e^1"), "2.71828182846");
  assert.equal(show(c, "sqrt(8)"), "2√2");
  assert.equal(show(c, "root(3,27)"), "3");
  assert.equal(show(c, "(-8)^(1/3)"), "−2");
  assert.equal(show(c, "8^(2/3)"), "4");
  assert.equal(show(c, "ln(0)"), "ERR:Math ERROR");
  assert.equal(show(c, "sqrt(-1)"), "ERR:Math ERROR");
  assert.equal(show(c, "acosh(0.5)"), "ERR:Math ERROR");
});

test("complex numbers (CMPLX)", () => {
  const c = mk({ complex: true });
  assert.equal(show(c, "sqrt(-4)"), "2i");
  assert.equal(show(c, "(1+2i)(3-i)"), "5+5i");
  assert.equal(show(c, "(1+2i)/(3-i)"), "0.1+0.7i");
  assert.equal(show(c, "i^2"), "−1");
  assert.equal(show(c, "abs(3+4i)"), "5");
  assert.equal(show(c, "conj(2+3i)"), "2−3i");
  assert.equal(show(c, "(1+i)^10"), "32i");
  assert.equal(show(c, "e^(i*pi)"), "−1");
  assert.equal(show(c, "ln(-1)"), "πi");
  assert.equal(show(c, "2∠30"), "√3+i");
  assert.equal(show(c, "arg(1+i)"), "45");
  assert.equal(show(c, "(-8)^(1/3)"), "1+√3i");
  assert.equal(show(c, "Re(3+4i)"), "3");
  assert.equal(show(c, "Im(3+4i)"), "4");
  c.fmt.cplx = "polar";
  assert.equal(show(c, "3+4i"), "5∠53.1301023542");
  assert.equal(show(c, "(1+i)^2"), "2∠90");
  const r = mk();
  assert.equal(show(r, "sqrt(-4)"), "ERR:Math ERROR");
  assert.equal(show(r, "i"), "ERR:Syntax ERROR");
});

test("matrices and vectors", () => {
  const c = mk();
  assert.equal(show(c, "det([1,2;3,4])"), "−2");
  assert.equal(show(c, "[1,2;3,4]^-1"), "[−2  1; 1.5  −0.5]");
  assert.equal(show(c, "[1,2;3,4]*[5,6;7,8]"), "[19  22; 43  50]");
  assert.equal(show(c, "[1,2;3,4]^3"), "[37  54; 81  118]");
  assert.equal(show(c, "trn([1,2,3;4,5,6])"), "[1  4; 2  5; 3  6]");
  assert.equal(show(c, "rref([1,2,3;4,5,6])"), "[1  0  −1; 0  1  2]");
  assert.equal(show(c, "rank([1,2;2,4])"), "1");
  assert.equal(show(c, "det([1,2;2,4])"), "0");
  assert.equal(show(c, "trace([1,2;3,4])"), "5");
  assert.equal(show(c, "[1,2;3,4]^-1*[1,2;3,4]"), "[1  0; 0  1]");
  assert.equal(show(c, "eigval([2,0;0,3])"), "2,  3");
  assert.equal(show(c, "[1,2;3,4]+[1,2]"), "ERR:Dimension ERROR");
  assert.equal(show(c, "[1,2;3,4]*[1,2,3]"), "ERR:Dimension ERROR");
  assert.equal(show(c, "[1,2;2,4]^-1"), "ERR:Math ERROR");
  assert.equal(show(c, "[1,2,3]·[4,5,6]"), "32");
  assert.equal(show(c, "[1,0,0]*[0,1,0]"), "[0, 0, 1]");
  assert.equal(show(c, "abs([3,4])"), "5");
  assert.equal(show(c, "angle([1,0],[0,1])"), "90");
  assert.equal(show(c, "unit([3,4])"), "[0.6, 0.8]");
  assert.equal(show(c, "[1,2,3]+[4,5,6]"), "[5, 7, 9]");
  // stored matrices
  c.mats.A = c.evaluate("[2,1;1,3]");
  c.mats.B = c.evaluate("[1,0;0,1]");
  assert.equal(show(c, "MatA*MatB"), "[2  1; 1  3]");
  assert.equal(show(c, "det(MatA)"), "5");
  assert.equal(show(c, "MatC"), "ERR:Variable ERROR");
});

test("calculus: integrals, derivatives, limits, sums, products", () => {
  const c = mk();
  c.angle = "rad";
  assert.equal(show(c, "∫(x^2,0,1)"), "1/3");
  assert.equal(show(c, "∫(sin(x),x,0,pi)"), "2");
  close(num(c, "∫(e^(-x^2),-inf,inf)"), Math.sqrt(Math.PI), 1e-12);
  close(num(c, "∫(1/sqrt(x),0,1)"), 2, 1e-10);
  close(num(c, "∫(ln(x),0,1)"), -1, 1e-10);
  close(num(c, "∫(1/(1+x^2),0,inf)"), Math.PI / 2, 1e-10);
  assert.equal(show(c, "d/dx(x^3,2)"), "12");
  close(num(c, "d/dx(sin(x),0)"), 1, 1e-10);
  close(num(c, "d/dx(e^x,1)"), Math.E, 1e-9);
  close(num(c, "diff2(x^3,2)"), 12, 1e-6);
  assert.equal(show(c, "lim(sin(x)/x,x,0)"), "1");
  assert.equal(show(c, "lim((x^2-1)/(x-1),x,1)"), "2");
  assert.equal(show(c, "lim(1/x^2,x,0)"), "∞");
  assert.equal(show(c, "lim(1/x,x,0)"), "ERR:Math ERROR");
  close(num(c, "lim((1+1/x)^x,x,inf)"), Math.E, 1e-6);
  assert.equal(show(c, "nsum(k,k,1,100)"), "5050");
  assert.equal(show(c, "nsum(1/k,k,1,10)"), "7381/2520");
  assert.equal(show(c, "nprod(k,k,1,5)"), "120");
  close(num(c, "nsum(1/k,k,1,20000)"), 10.480728217229327, 1e-9); // switches to floats instead of stalling
  const t0 = Date.now();
  c.run("nsum(1/k,k,1,20000)");
  assert.ok(Date.now() - t0 < 2000);
  // in DEG mode x is a plain number of degrees: the integral of sin(x°) over 0..180 is 360/π
  const d = mk();
  close(num(d, "∫(sin(x),0,180)"), 360 / Math.PI, 1e-9);
});

test("equations: exact polynomials, numeric, unknown counts", () => {
  const c = mk();
  assert.equal(show(c, "x^2-4=0"), "−2,  2");
  assert.equal(show(c, "x^2-2=0"), "−√2,  √2");
  assert.equal(show(c, "2x+3=7"), "2");
  assert.equal(show(c, "x^3-6x^2+11x-6=0"), "1,  2,  3");
  assert.equal(show(c, "3x^2-5x-2=0"), "−1/3,  2");
  assert.equal(show(c, "(x-1)^2=0"), "1");
  assert.equal(show(c, "x^2+1=0"), "ERR:Math ERROR");
  assert.equal(show(c, "x=x"), "ERR:Math ERROR");
  c.angle = "rad";
  close(num(c, "cos(x)=x"), 0.7390851332151607, 1e-12);
  close(num(c, "e^x=5"), Math.log(5), 1e-12);
  const m = c.run("a x+b=0");
  assert.equal(m.ok, false);
  assert.deepEqual(m.missing, ["a", "x", "b"]);
  c.vars.a = c.evaluate("2"); c.vars.b = c.evaluate("-6");
  assert.equal(show(c, "a x+b=0"), "3");
  const z = mk({ complex: true });
  assert.equal(show(z, "x^2+2x+5=0"), "−1−2i,  −1+2i");
  assert.equal(show(z, "x^3-1=0"), "1,  −0.5−(√3/2)i,  −0.5+(√3/2)i");
  assert.equal(show(c, "solve(x^3-x,x,0.9)"), "1");
  assert.equal(show(c, "solveall(x^3-x,x,0)"), "0,  −1,  1");
});

test("EQN mode: simultaneous, polynomial, inequalities", () => {
  const c = mk();
  const f = (v) => c.format(v).primary;
  assert.equal(f(c.solveSimul([["2", "1", "5"], ["1", "-1", "1"]])), "2,  1");
  assert.equal(f(c.solveSimul([["1", "1", "1", "6"], ["0", "2", "5", "-4"], ["2", "5", "-1", "27"]])), "5,  3,  −2");
  assert.throws(() => c.solveSimul([["1", "1", "2"], ["2", "2", "5"]]), /contradict/);
  assert.throws(() => c.solveSimul([["1", "1", "2"], ["2", "2", "4"]]), /unique/);
  const p = c.solvePoly(["1", "-3", "2"]);
  assert.equal(f(p.roots), "1,  2");
  assert.equal(f(p.vertex.x), "1.5");
  assert.equal(f(p.vertex.y), "−0.25");
  assert.equal(f(c.solvePoly(["1", "0", "-5", "0", "4"]).roots), "−2,  −1,  1,  2");
  assert.equal(c.solveIneq(["1", "0", "-4"], "<").text, "−2 < x < 2");
  assert.equal(c.solveIneq(["1", "0", "-4"], ">=").text, "x ≤ −2  or  x ≥ 2");
  assert.equal(c.solveIneq(["1", "0", "1"], ">").all, true);
  assert.equal(c.solveIneq(["1", "0", "1"], "<").none, true);
  assert.equal(c.solveIneq(["1", "-6", "11", "-6"], ">").text, "1 < x < 2  or  x > 3");
  assert.equal(c.solveIneq(["1", "-2", "1"], "<=").text, "x = 1");
});

test("STAT: one variable, regressions, prediction", () => {
  const c = mk();
  c.setStat(["2", "4", "4", "4", "5", "5", "7", "9"]);
  const v = (n) => show(c, n);
  assert.equal(v("statn"), "8");
  assert.equal(v("xbar"), "5");
  assert.equal(v("sigx"), "2");
  assert.equal(v("sx"), "4√14/7");
  assert.equal(v("med"), "4.5");
  assert.equal(v("q1"), "4");
  assert.equal(v("q3"), "6");
  assert.equal(v("minx"), "2");
  assert.equal(v("maxx"), "9");
  c.setStat(["1", "2", "3", "4", "5"], ["2", "4", "5", "4", "5"], null, "lin");
  assert.equal(v("regA"), "2.2");
  assert.equal(v("regB"), "0.6");
  assert.equal(v("regR2"), "0.6");
  assert.equal(v("sumxy"), "66");
  assert.equal(c.format(c.statPredict("y", "6")).primary, "5.8");
  assert.equal(c.format(c.statPredict("x", "5")).primary, "14/3");
  c.setStat(["1", "2", "3", "4"], ["1", "4", "9", "16"], null, "quad");
  assert.equal(v("regA") + v("regB") + v("regC"), "001");
  assert.equal(c.format(c.statPredict("x", "25")).primary, "−5,  5");
  c.setStat(["1", "2", "3", "4"], ["3", "12", "27", "48"], null, "power");
  assert.equal(v("regA"), "3");
  assert.equal(v("regB"), "2");
  c.setStat(["1", "2", "3", "4"], ["2", "4", "8", "16"], null, "ab");
  assert.equal(v("regA"), "1");
  assert.equal(v("regB"), "2");
  c.setStat(["1", "2", "3"], ["2", "3", "4"], null, "lin");
  assert.equal(c.run("regR").display.primary, "1");
  assert.throws(() => c.setStat(["2", "2", "2"], ["1", "2", "3"], null, "lin"), /equal/);
  assert.throws(() => c.setStat(["1", "2"], ["1"], null, "lin"), /same length/);
  assert.throws(() => c.setStat(["-1", "2"], ["1", "2"], null, "log"), /x > 0/);
  // frequencies
  c.setStat(["1", "2", "3", "4", "5", "6", "7"], null, ["1", "1", "2", "2", "1", "1", "1"]);
  assert.equal(v("statn"), "9");
  assert.equal(v("xbar"), "35/9");
  assert.equal(v("med"), "4");
  // before data exists
  const e = mk();
  assert.equal(show(e, "xbar"), "ERR:Variable ERROR");
});

test("distributions match reference values", () => {
  const c = mk();
  close(num(c, "normcdf(1.96)"), 0.9750021048517795, 1e-10);
  close(num(c, "invnorm(0.975)"), 1.959963984540054, 1e-9);
  close(num(c, "normpdf(0)"), 0.3989422804014327, 1e-12);
  close(num(c, "binompdf(10,0.5,5)"), 0.24609375, 1e-12);
  close(num(c, "binomcdf(10,0.5,5)"), 0.623046875, 1e-12);
  close(num(c, "poissonpdf(3,2)"), 0.22404180765538775, 1e-12);
  close(num(c, "poissoncdf(3,2)"), 0.42319008112684353, 1e-12);
  close(num(c, "tcdf(2.228,10)"), 0.975, 1e-3);
  close(num(c, "chi2cdf(3.841,1)"), 0.95, 1e-3);
  close(num(c, "tinv(0.975,10)"), 2.2281388519649385, 1e-7);
  close(num(c, "erf(1)"), 0.8427007929497149, 1e-12);
  close(num(c, "gamma(0.5)"), Math.sqrt(Math.PI), 1e-12);
  assert.equal(show(c, "gamma(5)"), "24");
  assert.equal(show(c, "normcdf(1,0,0)"), "ERR:Math ERROR");
});

test("BASE-N: 32-bit signed, logic", () => {
  const c = mk();
  c.base = 16;
  assert.equal(show(c, "FF+1"), "100");
  assert.equal(show(c, "-1"), "FFFFFFFF");
  assert.equal(show(c, "7FFFFFFF+1"), "ERR:Math ERROR");
  assert.equal(show(c, "FF and 0F"), "F");
  assert.equal(show(c, "A xor 5"), "F");
  assert.equal(show(c, "not(0)"), "FFFFFFFF");
  const r = c.run("FF");
  assert.equal(r.base.dec, "255");
  assert.equal(r.base.bin, "1111 1111");
  assert.equal(r.base.oct, "377");
  c.base = 2;
  assert.equal(show(c, "1010+11"), "1101");
  assert.equal(show(c, "101 and 110"), "100");
  assert.equal(show(c, "2"), "ERR:Syntax ERROR");
  c.base = 8;
  assert.equal(show(c, "777+1"), "1000");
});

test("TABLE mode", () => {
  const c = mk();
  const rows = c.table("x^2+1", "2x", "0", "2", "1/2");
  assert.equal(rows.length, 5);
  assert.equal(c.format(rows[3].f).primary, "3.25");
  assert.equal(c.format(rows[4].g).primary, "4");
  assert.throws(() => c.table("x", null, "0", "10", "0"), /Step/);
  assert.throws(() => c.table("x", null, "0", "10", "-1"), /sign/);
  assert.throws(() => c.table("x", null, "0", "1000", "1"), /Too many/);
  const t = c.table("1/x", null, "-1", "1", "1");
  assert.equal(t[1].f.err, "Math ERROR"); // x = 0 shows an error in that row, not a crash
  assert.equal(c.format(t[2].f).primary, "1");
});

test("variables, memory, Ans and replay", () => {
  const c = mk();
  assert.equal(show(c, "5→A"), "5");
  assert.equal(show(c, "A^2+1"), "26");
  assert.equal(show(c, "B+1"), "ERR:Variable ERROR");
  assert.equal(show(c, "2Ans"), "52"); // the failed "B+1" left Ans at 26
  c.run("10");
  assert.equal(show(c, "+5"), "15"); // an operator first starts from Ans
  assert.equal(show(c, "Ans*2"), "30");
  assert.equal(show(c, "PreAns"), "15");
  c.memOp("plus", c.evaluate("7"));
  c.memOp("plus", c.evaluate("3"));
  c.memOp("minus", c.evaluate("2"));
  assert.equal(show(c, "M"), "8");
  c.memOp("clear");
  assert.equal(show(c, "M"), "0");
  // state survives a round trip through JSON
  c.run("1/3→C"); c.mats.A = c.evaluate("[1,2;3,4]");
  const saved = JSON.parse(JSON.stringify(c.exportState()));
  const d = mk(); d.importState(saved);
  assert.equal(show(d, "C"), "1/3");
  assert.equal(show(d, "det(MatA)"), "−2");
});

test("number formats", () => {
  const c = mk();
  const f = (mode, digits, expr) => { c.fmt = Object.assign({}, B.DEFAULT_FMT, { mode, digits }); return show(c, expr); };
  assert.equal(f("fix", 3, "pi"), "3.142");
  assert.equal(f("fix", 2, "1234.5678"), "1234.57");
  assert.equal(f("sci", 4, "12345.678"), "1.235×10⁴");
  assert.equal(f("eng", 3, "12345.678"), "12.3×10³");
  assert.equal(f("auto", 0, "1/3"), "1/3");
  assert.equal(f("auto", 0, "1e-12"), "1×10⁻¹²");
  assert.equal(f("auto", 0, "1e15"), "1×10¹⁵");
  c.fmt = Object.assign({}, B.DEFAULT_FMT, { out: "dec" });
  assert.equal(show(c, "1/3"), "0.333333333333");
  assert.equal(show(c, "sqrt(2)"), "1.41421356237");
  assert.equal(show(mk(), "123456789012"), "123456789012");
});

test("errors carry kind and position", () => {
  const c = mk();
  const e = (s) => c.run(s);
  assert.equal(e("1/0").label, "Math ERROR");
  assert.equal(e("2+").label, "Syntax ERROR");
  assert.equal(e("2+").pos, 2);
  assert.equal(e("@").label, "Syntax ERROR");
  assert.equal(e("1.2.3").label, "Syntax ERROR");
  assert.equal(e("foo(2)").label, "Syntax ERROR");
  assert.equal(e("sin").label, "Syntax ERROR");
  assert.equal(e("sin()").ok, false);
  assert.equal(e("100000!").label, "Math ERROR");
  assert.equal(e("(-1)!").label, "Math ERROR");
  assert.equal(e("0^0").ok, true);
  assert.equal(e("1e999").label, "Math ERROR");
  assert.equal(e("[1,2;3]").label, "Dimension ERROR");
  assert.equal(e("log(-1)").label, "Math ERROR");
  assert.equal(e("log(5,1)").label, "Math ERROR");
  assert.equal(e("10 nCr 11").label, "Math ERROR");
  assert.equal(e("2.5 nCr 1").label, "Argument ERROR");
  assert.equal(e("").empty, true);
  // an error never overwrites Ans
  c.run("42");
  c.run("1/0");
  assert.equal(show(c, "Ans"), "42");
});

test("rounding, integer parts and numeric safety", () => {
  const c = mk();
  assert.equal(show(c, "round(2.675,2)"), "2.68");
  assert.equal(show(c, "round(-2.5)"), "−3");
  assert.equal(show(c, "floor(-2.5)"), "−3");
  assert.equal(show(c, "ceil(-2.5)"), "−2");
  assert.equal(show(c, "Int(-3.7)"), "−3");
  assert.equal(show(c, "frac(2.75)"), "0.75");
  assert.equal(show(c, "abs(-5)"), "5");
  assert.equal(show(c, "hypot(3,4)"), "5");
  assert.equal(show(c, "1°30′45″"), "1.5125");
  const big = c.run("2^200");
  assert.equal(big.display.primary, "1.60693804426×10⁶⁰");
  assert.equal(show(c, "70!"), "1.197857167×10¹⁰⁰");
  assert.equal(show(c, "isprime(2^61-1)"), "1");
  assert.equal(show(c, "factor(600851475143)"), "71 × 839 × 1471 × 6857");
});

test("physical constants are exact SI values", () => {
  const c = mk();
  close(num(c, "NA"), 6.02214076e23, 1e-15);
  close(num(c, "kB"), 1.380649e-23, 1e-15);
  close(num(c, "Rgas"), 8.31446261815324, 1e-12);
  close(num(c, "Fcon"), 96485.33212331, 1e-10);
  close(num(c, "cL"), 299792458, 1e-15);
  close(num(c, "hbar"), 1.054571817646156e-34, 1e-10);
  assert.equal(show(c, "NA*kB/Rgas"), "1");
});
