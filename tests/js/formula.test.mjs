// Molar mass from a typed formula: ions, hydrates, decimals, and what has to be refused. Right values: IUPAC weights added by hand.
import test from "node:test"; import assert from "node:assert/strict"; import { createRequire } from "node:module";
const require = createRequire(import.meta.url); globalThis.window = globalThis; let C = require("../../docs/js/core.js"); C = C.formulaMass ? C : globalThis.BenchCore;
const W = Object.fromEntries(C.ELEMENTS.map(e => [e.symbol, e.mass])), sum = o => Object.entries(o).reduce((a, [k, n]) => a + W[k] * n, 0);
const is = (typed, atoms) => { const r = C.formulaMass(typed); assert.ok(Math.abs(r.mass - sum(atoms)) < 1e-6, `${typed}: ${r.mass}, right ${sum(atoms)}`); return r; };
const no = (typed, re) => assert.throws(() => C.formulaMass(typed), re || /./, typed + " must be refused");
const Aq = (o, n) => ({ ...o, H: (o.H || 0) + 2 * n, O: (o.O || 0) + n });

test("a charge never takes atoms away", () => {
  for (const s of ["NH4+", "NH4 +", "NH4(+)", "NH4^+", "NH₄⁺", "NH4⁺", "[NH4]+"]) is(s, { N: 1, H: 4 });
  for (const s of ["NO3-", "NO3−", "NO3–", "NO₃⁻", "NO3 -"]) is(s, { N: 1, O: 3 });
  is("HCO3-", { H: 1, C: 1, O: 3 }); is("H3O+", { H: 3, O: 1 }); is("H2PO4-", { H: 2, P: 1, O: 4 }); is("MnO4-", { Mn: 1, O: 4 }); is("PF6-", { P: 1, F: 6 }); is("C2H3O2-", { C: 2, H: 3, O: 2 });
  for (const s of ["SO42-", "SO4 2-", "SO4-2", "SO4--", "SO4(2-)", "SO4^2-", "SO4^{2-}", "SO₄²⁻", "[SO4]2-", "SO4 2−"]) is(s, { S: 1, O: 4 });
  is("PO43-", { P: 1, O: 4 }); is("PO4 3-", { P: 1, O: 4 }); is("CO32-", { C: 1, O: 3 }); is("HPO42-", { H: 1, P: 1, O: 4 }); is("Cr2O72-", { Cr: 2, O: 7 }); is("S2O32-", { S: 2, O: 3 }); is("P2O74-", { P: 2, O: 7 }); is("C6H5O73-", { C: 6, H: 5, O: 7 });
  for (const s of ["Ca2+", "Ca 2+", "Ca+2", "Ca++", "Ca²⁺"]) is(s, { Ca: 1 });
  is("Fe3+", { Fe: 1 }); is("Al3+", { Al: 1 }); is("S2-", { S: 1 }); is("Na+", { Na: 1 }); is("Cl-", { Cl: 1 }); is("OH-", { O: 1, H: 1 }); is("CH3COO-", { C: 2, H: 3, O: 2 });
  is("[Fe(CN)6]3-", { Fe: 1, C: 6, N: 6 }); is("Fe(CN)63-", { Fe: 1, C: 6, N: 6 }); is("[Co(NH3)6]3+", { Co: 1, N: 6, H: 18 }); is("(CH3)4N+", { C: 4, H: 12, N: 1 });
  is("Hg2 2+", { Hg: 2 }); is("I3 -", { I: 3 }); is("N3 -", { N: 3 }); is("I 3-", { I: 1 });
  is("C12H21O11-", { C: 12, H: 21, O: 11 }); is("C60-", { C: 60 });
});
test("what can be read two ways is asked, not guessed", () => { for (const s of ["I3-", "N3-", "O2-", "O22-", "Hg22+", "C14H25O12-", "C18H33-", "VO2+", "FeOH2+"]) no(s, /two ways/); });
test("hydrates, also typed with a space", () => {
  for (const s of ["MgCl2 6H2O", "MgCl2  6H2O", "MgCl2 6 H2O", "MgCl2.6H2O", "MgCl2·6H2O", "MgCl2*6H2O", "MgCl2•6H2O", "MgCl2⋅6H2O", "MgCl2∙6H2O", "MgCl2 . 6H2O", "MgCl2 · 6 H2O", "MgCl2x6H2O", "MgCl2 x 6H2O", "MgCl2×6H2O", "MgCl2(H2O)6", "MgCl2*(H2O)6"]) is(s, Aq({ Mg: 1, Cl: 2 }, 6));
  is("CuSO4 5H2O", Aq({ Cu: 1, S: 1, O: 4 }, 5)); is("Na2HPO4 12H2O", Aq({ Na: 2, H: 1, P: 1, O: 4 }, 12)); is("NaH2PO4 H2O", Aq({ Na: 1, H: 2, P: 1, O: 4 }, 1)); is("Al2(SO4)3 18H2O", Aq({ Al: 2, S: 3, O: 12 }, 18));
  is("CaSO4*0.5H2O", Aq({ Ca: 1, S: 1, O: 4 }, .5)); is("CaSO4·½H2O", Aq({ Ca: 1, S: 1, O: 4 }, .5)); is("CdCl2 2.5H2O", Aq({ Cd: 1, Cl: 2 }, 2.5)); is("CdCl2.2.5H2O", Aq({ Cd: 1, Cl: 2 }, 2.5));
  is("C4H11NO3.HCl", { C: 4, H: 12, N: 1, O: 3, Cl: 1 }); is("C4H11NO3 HCl", { C: 4, H: 12, N: 1, O: 3, Cl: 1 }); is("C12H14N4.4HCl", { C: 12, H: 18, N: 4, Cl: 4 }); is("C12H14N4.4HCl.2H2O", { C: 12, H: 22, N: 4, Cl: 4, O: 2 });
  is("NaCl.", { Na: 1, Cl: 1 }); is(" Na Cl ", { Na: 1, Cl: 1 });
});
test("decimal counts", () => {
  is("LiNi0.8Co0.2O2", { Li: 1, Ni: .8, Co: .2, O: 2 }); is("Fe0.95O", { Fe: .95, O: 1 }); is("CH1.8O0.5N0.2", { C: 1, H: 1.8, O: .5, N: .2 }); is("La0.7Sr0.3MnO3", { La: .7, Sr: .3, Mn: 1, O: 3 }); is("Ce0.8Gd0.2O1.9", { Ce: .8, Gd: .2, O: 1.9 });
  assert.match(C.formulaMass("Na2SO4.3CuSO4").note, /decimal/);
});
test("refused with a reason", () => {
  no("NaOAc", /CH3COO/); no("KOAc", /CH3COO/); no("AcOH", /CH3COO/); no("13C6H12O6", /[Ii]sotope/); no("15NH4Cl", /[Ii]sotope/); no("H2 18O", /[Ii]sotope/); no("H218O", /[Ii]sotope/); no("32PO4", /[Ii]sotope/); no("C-13");
  no("Na0H", /letter O/); no("C0", /letter O/); no("Na 2SO4"); no("Na+Cl-"); no("CuSO4-5H2O"); no("CuSO4,5H2O"); no("Ca(OH2", /closing bracket/); no("Xx2", /Unknown element/); no("nacl"); no(""); no("+");
  is("Ac", { Ac: 1 }); is("Ac2O3", { Ac: 2, O: 3 });
});
test("the reading is shown when it was not plain", () => {
  assert.equal(C.formulaMass("NaCl").note, ""); assert.equal(C.formulaMass("CuSO4·5H2O").note, "");
  assert.match(C.formulaMass("SO42-").note, /SO4.*2-/); assert.match(C.formulaMass("NH4+").note, /NH4/); assert.match(C.formulaMass("MgCl2 6H2O").note, /MgCl2·6H2O/); assert.match(C.formulaMass("2H2O").note, /2 ×/); assert.match(C.formulaMass("CUSO4").note, /Cu/);
});
test("the periodic table and the assistant read the same way and use the same weights", () => {
  const { X, c } = require("./board.cjs")("Ptable");
  for (const e of X.EL) assert.equal(C.ELEMENTS[e.z - 1].mass, e.mass, e.sym);
  c.state.view = "mass"; c.state.formula = "NH4+"; let v = c.renderVals(); assert.equal(v.massVal, "18.039"); assert.match(v.massNote, /NH4/);
  c.state.formula = "I3-"; v = c.renderVals(); assert.equal(v.massOk, false); assert.match(v.massErr, /two ways/);
});
