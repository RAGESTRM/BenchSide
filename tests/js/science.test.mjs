// The reference data, held to outside sources: NCBI genetic codes, digests that must add up to the whole genome,
// masses computed from formulas, and sequence maths against Biopython (tests/js/sequence_ref.json).
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import "../../docs/js/core.js";
import "../../docs/js/reagents.js";
const C = globalThis.BenchCore, R = globalThis.BenchReagents, read = f => readFileSync(new URL("../../" + f, import.meta.url), "utf8");
const near = (a, b, t, m) => assert.ok(Math.abs(a - b) <= t, `${m}: ${a} vs ${b}`);
const grab = (src, a, b) => src.slice(src.indexOf(a), src.indexOf(b, src.indexOf(a)));

test("genetic codes match NCBI", () => { // NCBI order: TCAG, third base fastest
  const src = read("design/Codon.dc.html"), codes = Function(grab(src, "const BASES", "// pastel") + "return {CODES,STD,BASES}")();
  const NCBI = { 1: "FFLLSSSSYY**CC*WLLLLPPPPHHQQRRRRIIIMTTTTNNKKSSRRVVVVAAAADDEEGGGG", 2: "FFLLSSSSYY**CCWWLLLLPPPPHHQQRRRRIIMMTTTTNNKKSS**VVVVAAAADDEEGGGG", 4: "FFLLSSSSYY**CCWWLLLLPPPPHHQQRRRRIIIMTTTTNNKKSSRRVVVVAAAADDEEGGGG", 5: "FFLLSSSSYY**CCWWLLLLPPPPHHQQRRRRIIMMTTTTNNKKSSSSVVVVAAAADDEEGGGG", 11: "FFLLSSSSYY**CC*WLLLLPPPPHHQQRRRRIIIMTTTTNNKKSSRRVVVVAAAADDEEGGGG" };
  assert.equal(codes.CODES.length, 5);
  for (const c of codes.CODES) { const s = []; for (const a of codes.BASES) for (const b of codes.BASES) for (const d of codes.BASES) s.push(c.over[a + b + d] || codes.STD[s.length]); assert.equal(s.join(""), NCBI[c.id], "code " + c.id); }
});
const ladders = Function(grab(read("design/Ladders.dc.html"), "const LCOL", "const nf =") + "return LADDERS")();
test("ladders are well formed", () => {
  assert.ok(ladders.length >= 48); assert.equal(new Set(ladders.map(l => l.id)).size, ladders.length);
  for (const l of ladders) { const s = l.bands.map(b => b[0]); assert.ok(s.every((x, i) => x > 0 && (!i || x < s[i - 1])), l.id + " sizes run from large to small"); assert.ok(["bp", "kDa", "nt"].includes(l.unit), l.id); }
});
test("digests add up to the whole genome", () => {
  const sum = id => ladders.find(l => l.id === id).bands.reduce((a, b) => a + b[0], 0);
  for (const id of ["lhind", "leco", "lecohind", "lbste"]) assert.equal(sum(id), 48502, id);
  assert.equal(sum("phihae"), 5386); assert.equal(sum("pucmsp") + 34, 2686, "pUC19 has two 34 bp fragments, drawn as one band");
});
test("every reagent's mass follows from its formula", () => {
  assert.ok(R.list.length >= 400);
  for (const [name, f, mw, cat] of R.list) if (f[0] !== "≈") near(C.formulaMass(f).mass, mw, Math.max(0.025, mw * 5e-5), name);
  assert.equal(R.find("nacl")[0][0], "Sodium chloride"); assert.equal(R.find("tris hcl")[0][0], "Tris-HCl"); assert.equal(R.find("zzz").length, 0);
});
test("sequence maths matches Biopython", () => {
  const ref = JSON.parse(read("tests/js/sequence_ref.json"));
  for (const d of ref.D) {
    if (d.orf) { const o = C.findORFs(d.orf, 20); assert.deepEqual(o.map(x => x.frame + x.protein).sort(), d.o.map(x => x[0] + x[2]).sort());
      for (const x of o) { const s = d.orf.slice(Math.min(x.start, x.end) - 1, Math.max(x.start, x.end)); assert.equal(C.translate(x.frame > 0 ? s : C.revComp(s)).replace("*", ""), x.protein); } continue; }
    near(C.tmNN(d.q, { naMM: d.na, mgMM: d.mg, dntpMM: d.dn, primerNM: d.pc }), d.tm, 1e-6, "Tm"); const s = C.dnaStats(d.q);
    near(s.mwSingle, d.ss, 1e-6, "ssDNA"); near(s.mwDouble, d.dd, 1e-6, "dsDNA"); near(s.mwSingle - s.mwOligo, C.formulaMass("HPO3").mass, 0.01, "5' phosphate"); assert.equal(C.revComp(d.q), d.rc);
  }
  for (const p of ref.P) { const s = C.proteinStats(p.q), h = C.hydropathy(p.q); near(s.mw, p.mw, 1e-6, "MW"); near(s.pi, p.pi, 1e-4, "pI"); near(s.chargeAt7, p.ch, 1e-6, "charge"); near(h.gravy, p.g, 1e-9, "GRAVY"); assert.equal(h.profile.length, p.pr.length); h.profile.forEach((x, i) => near(x, p.pr[i], 1e-9, "profile")); }
});
test("a sequence is never changed quietly", () => {
  const r = C.readSeq(">one\nACGU ryk e\n>two\nGG", "dna"); assert.equal(r.seq, "ACGTNNN"); assert.equal(r.codes, "ACGTRYK"); assert.deepEqual(r.asN, ["R", "Y", "K"]); assert.equal(r.records, 2); assert.equal(r.name, "one"); assert.deepEqual(r.dropped, ["E"]);
  assert.deepEqual(C.dimerRun("GAATTC", "GAATTC"), { run: 6, end3: 6 }); assert.equal(C.hairpinStem("GGGGTTTTCCCC"), 4); assert.equal(C.hairpinStem("GGGGTTCCCC"), 3);
});

// Rotor radii: each preset must give back the maker's own top force at its top speed (Eppendorf operating manuals and selection guides).
test("common rotors agree with the makers' published speed and force", () => {
  const src = read("design/Unit.dc.html"), list = new Function(src.slice(src.indexOf("const ROTORS"), src.indexOf("const rcfOf")) + "return ROTORS;")(), r = Object.fromEntries(list.map(x => [x.id, x.r]));
  const pub = { k12: [13400, 12100], k18: [14000, 16873], k24: [15000, 21130], k30: [14000, 20817], f15: [12100, 19642], f50: [12100, 20133], pl: [3700, 2250], s62p: [4000, 2750], s62: [4000, 3220], s104: [3900, 3214] };
  assert.deepEqual(Object.keys(r).sort(), Object.keys(pub).sort());
  for (const [id, [rpm, g]] of Object.entries(pub)) assert.ok(Math.abs(1.118e-5 * r[id] * rpm * rpm / g - 1) < 0.006, id + " " + 1.118e-5 * r[id] * rpm * rpm);
});
