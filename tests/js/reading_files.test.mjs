// Files and pasted numbers: no well may go missing without a word, and a comma is asked about when it can mean two things.
import test from "node:test"; import assert from "node:assert/strict"; import { createRequire } from "node:module";
const require = createRequire(import.meta.url); require("../../docs/js/core.js"); require("../../docs/js/assays.js");
const C = globalThis.BenchCore, A = globalThis.BenchAssays, L = "ABCDEFGHIJKLMNOP", h = (n, d = "\t") => Array.from({ length: n }, (_, i) => i + 1).join(d);
const val = (r, c) => +(0.1 + r * 0.1 + c * 0.01).toFixed(3), plate = (R, N, f = val, d = "\t") => d + h(N, d) + "\n" + Array.from({ length: R }, (_, r) => L[r] + d + Array.from({ length: N }, (_, c) => f(r, c)).join(d)).join("\n");
const at = (p, w) => p.values[(w.charCodeAt(0) - 65) * p.cols + +w.slice(1) - 1];
test("Plate reader: a cell that is no number leaves one gap, is counted and named", () => {
  for (const w of ["-", "NaN", "n/a", "LOW", "OVFLW", "Sat", "<0.001", ">4", "???", "Error", "bubble"]) { const r = A.plateReader(plate(8, 12, (r, c) => (r === 2 && c === 3 ? w : val(r, c)))), p = r.plates[0]; assert.equal(p.got, 95, w); assert.equal(at(p, "C4"), null); assert.equal(at(p, "H12"), val(7, 11)); assert.match(r.warn.join(" "), /1 well .*C4/, w); }
  assert.match(A.plateReader(plate(8, 12, (r, c) => (c === 0 ? "OVFLW" : val(r, c)))).warn[0], /8 wells are above.*A1, B1.*and more/);
});
test("Plate reader: strips and part plates keep every well", () => {
  for (const [R, N, size] of [[8, 3, 96], [8, 4, 96], [8, 6, 96], [8, 8, 96], [8, 1, 96], [8, 2, 96], [8, 5, 96], [8, 11, 96], [2, 3, 6], [3, 4, 12], [4, 6, 24], [6, 8, 48], [2, 12, 96], [16, 12, 384], [4, 3, 24]]) { const p = A.plateReader(plate(R, N)).plates; assert.equal(p.length, 1, `${R}x${N}`); assert.equal(p[0].got, R * N, `${R}x${N}`); assert.equal(p[0].wells, size, `${R}x${N}`); assert.equal(at(p[0], L[R - 1] + N), val(R - 1, N - 1)); }
  const bare = (R, N) => "Temp\t" + h(N) + "\n" + Array.from({ length: R }, (_, r) => "\t" + Array.from({ length: N }, (_, c) => val(r, c)).join("\t")).join("\n"); for (const [R, N] of [[8, 3], [8, 6], [5, 12], [8, 12]]) { const p = A.plateReader(bare(R, N)).plates; assert.equal(p.length, 1); assert.equal(p[0].got, R * N); }
});
test("Plate reader: text under a plate, layout blocks and labels", () => {
  let r = A.plateReader(plate(8, 12) + "\nA, comment by me\nA\tcomment by me\nE\tnote"); assert.equal(r.plates.length, 1); assert.equal(r.plates[0].got, 96); assert.deepEqual([...r.warn], []);
  r = A.plateReader("Layout\n" + plate(8, 12, (r, c) => "SPL" + c) + "\n\n450\n" + plate(8, 12) + "\n\n570\n" + plate(8, 12)); assert.deepEqual(Array.from(r.plates, p => p.label), ["450", "570"]);
  r = A.plateReader("\t450" + "\t".repeat(13) + "570\n\t" + h(12) + "\t\t" + h(12) + "\n" + Array.from({ length: 8 }, (_, i) => L[i] + "\t" + Array.from({ length: 12 }, (_, c) => val(i, c)).join("\t") + "\t" + L[i] + "\t" + Array.from({ length: 12 }, (_, c) => val(i, c) + 1).join("\t")).join("\n")); assert.equal(r.plates.length, 2); assert.equal(at(r.plates[1], "H12"), val(7, 11) + 1); assert.deepEqual(Array.from(r.plates, p => p.label), ["450", "570"]);
});
test("Plate reader: a well named twice is another plate or time, or the file is refused", () => {
  const w = ["A1", "A2", "B1", "B2"]; let r = A.plateReader("Plate\tWell\tOD\n" + [1, 2].flatMap(p => w.map((x, i) => `${p}\t${x}\t${p + i / 10}`)).join("\n")); assert.deepEqual(Array.from(r.plates, p => p.label), ["OD, Plate 1", "OD, Plate 2"]); assert.equal(at(r.plates[0], "A2"), 1.1); assert.equal(at(r.plates[1], "A2"), 2.1);
  r = A.plateReader("Well\tOD\n" + [1, 2].flatMap(p => w.map((x, i) => `${x}\t${p + i / 10}`)).join("\n")); assert.equal(r.plates.length, 2); assert.equal(at(r.plates[0], "B2"), 1.3);
  assert.throws(() => A.plateReader("Well\tOD\nA1\t0.1\nA2\t0.2\nA3\t0.3\nA1\t0.4"), /A1 is in this list more than once/);
});
test("Plate reader: commas in the numbers", () => {
  const q = (r, c) => `"${String(val(r, c)).replace(".", ",")}"`; let r = A.plateReader(plate(8, 12, q, ",")); assert.equal(at(r.plates[0], "A2"), 0.11); assert.equal(r.plates[0].got, 96);
  assert.throws(() => A.plateReader(plate(8, 12, (r, c) => q(r, c).replace(/"/g, ""), ",")), /commas between the wells and also inside/); assert.throws(() => A.plateReader("Well,OD\nA1,0,125\nA2,0,130\nA3,0,140"), /commas between/);
  const f = (r, c) => (r + c ? 950 - r * 10 - c : "12,345"); assert.equal(A.plateReader(plate(8, 12, f)).ask, "12,345"); assert.equal(at(A.plateReader(plate(8, 12, f), { comma: "th" }).plates[0], "A1"), 12345); assert.equal(at(A.plateReader(plate(8, 12, f), { comma: "dec" }).plates[0], "A1"), 12.345);
  assert.equal(at(A.plateReader(plate(8, 12, (r, c) => (r + c ? "0,2" : "1,234"))).plates[0], "A1"), 1.234); assert.equal(at(A.plateReader(plate(8, 12, (r, c) => (r + c ? "9.5" : "1,234"))).plates[0], "A1"), 1234);
});
test("Cells: the separator, one column of decimal commas, and the question", () => {
  const rows = (t, o) => JSON.parse(JSON.stringify(C.readCells(t, o).rows ?? "asks"));
  assert.deepEqual(rows("My growth, strain A\nTime;OD\n0;0,1\n1;0,2").slice(1), [["Time", "OD"], ["0", "0.1"], ["1", "0.2"]]); assert.deepEqual(rows("Time, min;OD 600\n0;0,1\n5;0,2")[0], ["Time, min", "OD 600"]);
  assert.equal(C.detectDelimiter("* Block Type = 96, fast\n* Chemistry = X, Y\n\nSample\tTarget\tCt\nA\tB\t20.1\nA\tB\t20.2"), "\t");
  assert.deepEqual(rows("0,123\n0,145\n0,167"), [["0.123"], ["0.145"], ["0.167"]]); assert.deepEqual(rows("OD\n1,25\n1,5"), [["OD"], ["1.25"], ["1.5"]]); assert.deepEqual(rows("x,y\n1,2\n3,4"), [["x", "y"], ["1", "2"], ["3", "4"]]); assert.deepEqual(rows("1,05\n1,12"), [["1.05"], ["1.12"]]);
  const a = C.readCells("1,2\n3,4").ask; assert.deepEqual(Array.from(a.options, o => o[0]), ["One number, 1.2", "Two columns, 1 and 2"]); assert.deepEqual(rows("1,2\n3,4", a.options[0][1]), [["1.2"], ["3.4"]]); assert.deepEqual(rows("1,2\n3,4", a.options[1][1]), [["1", "2"], ["3", "4"]]);
  const b = C.readCells("1,234\n2,345").ask; assert.deepEqual(Array.from(b.options, o => rows("1,234\n2,345", o[1])), [[["1.234"], ["2.345"]], [["1234"], ["2345"]], [["1", "234"], ["2", "345"]]]);
  assert.deepEqual(rows("a;v\nx;1,234\ny;2,345"), [["a", "v"], ["x", "1.234"], ["y", "2.345"]]); assert.deepEqual(rows("v\tw\n1,234\t0.5\n2,345\t0.7"), [["v", "w"], ["1234", "0.5"], ["2345", "0.7"]]);
  const c = C.readCells("v\tw\n1,234\t5\n2,345\t7").ask; assert.equal(c.cell, "1,234"); assert.deepEqual(rows("v\tw\n1,234\t5", c.options[1][1])[1], ["1234", "5"]); assert.equal(C.readCells('v,w\n"1,234",5').ask.cell, "1,234");
  assert.deepEqual(Array.from(C.toDataset(rows("My title\nTime\tOD\n0\t0.1\n1\t0.2")).columns), ["Time", "OD"]); assert.deepEqual(rows("name,note\na,\"x, y\"\nb,z"), [["name", "note"], ["a", "x, y"], ["b", "z"]]);
});
