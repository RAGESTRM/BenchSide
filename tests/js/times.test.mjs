// Times and dilution series: a clock that passes midnight, Excel times over 24 h, and lines with decimal commas.
import test from "node:test"; import assert from "node:assert/strict"; import { createRequire } from "node:module"; import fs from "node:fs"; import vm from "node:vm";
const require = createRequire(import.meta.url); require("../../docs/js/core.js"); require("../../docs/js/assays.js");
const A = globalThis.BenchAssays, near = (a, b, e = 1e-5) => assert.ok(Math.abs(a - b) <= e, `${a} is not ${b}`), two = n => String(n).padStart(2, "0"), clk = min => `${two(Math.floor(min / 60) % 24)}:${two(min % 60)}`;
const hours = (c, o) => Array.from(A.readTimes(c, o).hours);
test("Times: past midnight the next day follows, and the growth rate stays right", () => {
  const n = 61, t = Array.from({ length: n }, (_, i) => i * 10), od = t.map(m => .05 * Math.exp(.871 * Math.max(0, m / 60 - 2))), use = od.map(v => Math.min(v, 1.2)), r = A.readTimes(t.map(m => clk(20 * 60 + m)));
  t.forEach((m, i) => near(r.hours[i], m / 60)); assert.match(r.said[0], /passes midnight/); const f = A.growth(Array.from(r.hours), use, { max: 1 }); near(f.mu, .871, 1e-3); near(f.lag, 2, .02);
  near(hours(Array.from({ length: 13 }, (_, i) => clk(20 * 60 + i * 300))).at(-1), 60); assert.deepEqual(hours(["0:00", "0:30", "26:00"]), [0, .5, 26]); assert.deepEqual(hours(["9:00", "9:30"]), [9, 9.5]);
});
test("Times: a small step back is asked about", () => {
  const c = ["18:00", "23:00", "11:30", "12:00"]; const q = A.readTimes(c).ask; assert.equal(q.from, "23:00"); assert.equal(q.to, "11:30"); assert.equal(q.row, 3);
  assert.deepEqual(hours(c, { back: "day" }), [0, 5, 17.5, 18]); assert.deepEqual(hours(["9:00", "9:20", "9:10"], { back: "sort" }), [9, 9.333333, 9.166667]);
});
test("Times: dates, seconds, AM and PM, and cells that are no time", () => {
  assert.deepEqual(hours(["2026-12-22 23:30", "2026-12-23 00:30", "2026-12-24 00:30"]), [0, 1, 25]); near(hours(["2026-12-31 23:59:30", "2027-01-01 00:00:00"])[1], 1 / 120);
  assert.deepEqual(hours(["02/01/2027 22:00", "03/01/2027 01:00"]), [0, 3]); assert.deepEqual(hours(["1/31/2027 10:00 PM", "2/1/2027 1:00 AM"]), [0, 3]); assert.deepEqual(hours(["31.01.27 22:00", "01.02.27 01:00"]), [0, 3]);
  assert.deepEqual(hours(["11:00 PM", "12:30 AM", "1:00 AM"]), [0, 1.5, 2]); assert.deepEqual(hours(["0 h 30 min", "1 h", "1 h 15 min"]), [.5, 1, 1.25]);
  const r = A.readTimes(["0:00", "x", "1:00"]); assert.equal(r.bad, 1); assert.match(r.said.join(), /1 time could not be read/); assert.equal(A.readTimes(["0", "10", "20"]), null); assert.equal(A.readTimes(["0.5", "1,5"]), null); assert.equal(A.timeCell("25:70"), null);
});
test("Excel: a time over 24 h stays a time", () => {
  const w = {}; vm.runInNewContext(fs.readFileSync(new URL("../../docs/js/xlsx-read.js", import.meta.url), "utf8"), { window: w, Date, Math, String }); const d = w.BSXlsx.dateText;
  assert.equal(d(26 / 24, false, true), "26:00"); assert.equal(d(24 / 24, false, false), "24:00"); assert.equal(d(100.5, false, true), "2412:00"); assert.equal(d(.5, false, true), "12:00"); assert.equal(d(26 / 24 + 30 / 86400, false, true), "26:00:30");
  assert.equal(d(46378.395833333336), "2026-12-22 09:30"); assert.equal(d(46378.395833333336 + 20 / 86400), "2026-12-22 09:30:20"); assert.equal(d(46378), "2026-12-22"); assert.equal(w.BSXlsx.isElapsed("[h]:mm:ss"), true); assert.equal(w.BSXlsx.isElapsed("[$-409]h:mm"), false);
});
test("Primer efficiency: every way to write amount and Ct", () => {
  const p = t => JSON.parse(JSON.stringify(A.readSeries(t))), eff = t => { const q = A.readSeries(t); return A.qpcrEfficiency(q.amounts, q.cts); };
  const want = [[1000, [17.9]], [100, [21]], [10, [24.1]]];
  for (const t of ["1000; 17,9\n100; 21,0\n10; 24,1", "1000, 17.9\n100, 21.0\n10, 24.1", "1000,17.9\n100,21.0\n10,24.1", "1000,17,9\n100,21,0\n10,24,1", "1000\t17,9\n100\t21,0\n10\t24,1", "1000 17,9\n100 21\n10 24,1", "1000, 17,9\n100, 21,0\n10, 24,1", "1 000 17,9\n100 21,0\n10 24,1", "1,000; 17,9\n100; 21\n10; 24,1", "Amount; Ct\n1000; 17,9\n100; 21\n10; 24,1"]) { const r = p(t); assert.deepEqual(r.pairs, want, t); assert.deepEqual(r.left, [], t); }
  const r = eff("1000; 17,9\n100; 21,0\n10; 24,1"); near(r.eff, 10 ** (1 / 3.1), 1e-9);
  assert.deepEqual(p("1000, 17.2, 17.4\n100, 20.6, 20.4").pairs, [[1000, [17.2, 17.4]], [100, [20.6, 20.4]]]); assert.deepEqual(p("1,234; 20,1\n0,5; 22,1").pairs[0], [1.234, [20.1]]); assert.deepEqual(p("0,1,20\n0,01,23,5").pairs, [[.1, [20]]]);
  assert.deepEqual(p("100, 20\n10, Undetermined\n1, 27\n0.1").left, ["10, Undetermined"]); assert.deepEqual(p("100, 20\n0, 35").left, ["0, 35"]); assert.deepEqual(p("100, 20113").left, ["100, 20113"]);
});
