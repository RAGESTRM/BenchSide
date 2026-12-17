// Reference values come from Biopython 1.89 (MeltingTemp.Tm_NN, ProtParam) and the periodictable package.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import "../../docs/js/core.js";
const C = globalThis.BenchCore;
const ref = JSON.parse(readFileSync(new URL("./library_ref.json", import.meta.url)));
const close = (a, b, tol, msg) => assert.ok(Math.abs(a - b) <= tol, `${msg}: ${a} vs ${b}`);

test("nearest-neighbour Tm matches Biopython Tm_NN", () => {
  for (const d of ref.dna) {
    close(C.tmNN(d.seq), d.tm, 1e-6, d.seq);
    close(C.tmNN(d.seq, { naMM: 100, primerNM: 250 }), d.tm2, 1e-6, d.seq + " 100 mM / 250 nM");
  }
});
test("DNA stats, reverse complement and translation", () => {
  for (const d of ref.dna) {
    const s = C.dnaStats(d.seq);
    close(s.gc, d.gc, 1e-12, "GC " + d.seq); close(s.mwSingle, d.mw, 1e-6, "MW " + d.seq);
    assert.equal(C.revComp(d.seq), d.rc); assert.equal(C.translate(d.seq), d.tr);
  }
  assert.equal(C.revComp(">x\nacg u"), "ACGT");
});
test("protein MW, pI, extinction and charge match ProtParam", () => {
  for (const p of ref.prot) {
    const s = C.proteinStats(p.seq);
    close(s.mw, p.mw, 1e-6, "MW"); close(s.pi, p.pi, 1e-9, "pI"); close(s.chargeAt7, p.ch7, 1e-9, "charge");
    assert.deepEqual(s.ext280, p.ext);
  }
  assert.deepEqual(C.proteinStats("MKXB").unknown, ["X", "B"]);
});
test("formula masses match periodictable", () => {
  for (const f of ref.formula) close(C.formulaMass(f.f).mass, f.mass, 0.01, f.f);
  assert.throws(() => C.formulaMass("Xx2"), /Unknown element/);
  assert.throws(() => C.formulaMass("Ca(OH2"), /closing bracket/);
});
test("periodic table layout puts every element in its own cell", () => {
  const cells = new Set(C.ELEMENTS.map(e => { const p = C.elementPosition(e.z); return `${p.row},${p.col}`; }));
  assert.equal(C.ELEMENTS.length, 118); assert.equal(cells.size, 118);
  const at = sym => C.elementPosition(C.ELEMENTS.find(e => e.symbol === sym).z);
  assert.deepEqual([at("Fe").row, at("Fe").col], [4, 8]); assert.deepEqual([at("Au").row, at("Au").col], [6, 11]);
  assert.deepEqual([at("Og").row, at("Og").col], [7, 18]); assert.equal(C.elementCategory(17), "halogen");
});
test("codon table, band sizing and equation variables", () => {
  assert.equal(C.CODONS.ATG, "M"); assert.equal(C.CODONS.TGA, "*"); assert.equal(Object.keys(C.CODONS).length, 64);
  const r = C.bandSize([{ size: 1000, distance: 30 }, { size: 500, distance: 40 }, { size: 250, distance: 50 }], 35);
  close(r.size, Math.sqrt(500 * 1000), 1e-6, "band"); assert.equal(r.outside, false);
  assert.deepEqual(C.equationVariables("C1*V1/C2 + pi*sqrt(x)"), ["C1", "V1", "C2", "x"]);
  assert.equal(C.evaluate("C1*V1/C2", { vars: { C1: 10, V1: 2, C2: 4 } }), 5);
  assert.throws(() => C.evaluate("a+1", { vars: { a: "" } }), /Give a value/);
});
