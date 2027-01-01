import json, re, subprocess
from Bio.Data import CodonTable as CT, IUPACData as I
from Bio.SeqUtils import ProtParamData as PD

import os

B = os.path.abspath(os.path.join(os.path.dirname(__file__), "../parts")) + "/"
js = (
    """const fs=require("fs");const W={};const src=f=>fs.readFileSync("%s"+f,"utf8");
const c=src("codon_head.js");const A=eval("(()=>{"+c.slice(0,c.indexOf("const SELBG"))+c.match(/const codonMap = .*/)[0]+";return CODES.map(x=>({id:x.id,map:codonMap(x),starts:x.starts,alt:x.alt}))})()");
const a=src("aa_head.js");const D=eval("(()=>{"+a.slice(a.indexOf("const AAD"),a.indexOf("const GRP"))+";return [AAD,E280]})()");
const p=src("pt_data.js");const E=eval("(()=>{"+p.slice(p.indexOf("const ELD"),p.indexOf("];",p.indexOf("const ELD"))+2)+";return ELD})()");
console.log(JSON.stringify({A,D,E}))"""
    % B
)
R = json.loads(subprocess.run(["node", "-e", js], capture_output=True, text=True, check=True).stdout)
bad = []
for c in R["A"]:
    t = CT.unambiguous_rna_by_id[int(c["id"])]
    for k, v in c["map"].items():
        w = "*" if k in t.stop_codons else t.forward_table[k]
        if v != w:
            bad.append((c["id"], k, v, w))
    if set(c["starts"] + c["alt"]) != set(t.start_codons):
        bad.append(("starts", c["id"], sorted(set(c["starts"] + c["alt"]) ^ set(t.start_codons))))
print("codon tables", len(R["A"]) * 64, "codons;", bad or "all match NCBI (Biopython)")
import periodictable as P

sub = str.maketrans("₀₁₂₃₄₅₆₇₈₉", "0123456789")
n = 0
for a in R["D"][0]:
    one, three, name, grp, f, m, pi, k1, k2, kr, kd, note = a
    if abs(P.formula(f.translate(sub)).mass - m) > 0.02:
        print("mass", name, m, P.formula(f.translate(sub)).mass)
    if abs(I.protein_weights[one] - m) > 0.001 or abs(PD.kd[one] - kd) > 1e-9:
        print("ref", name)
    ks = [k1, k2] + ([kr] if kr else [])
    q = (k1 + kr) / 2 if one in "DE" else (k2 + kr) / 2 if one in "KRH" else (k1 + min(k2, kr or 99)) / 2
    if abs(q - pi) > 0.02:
        print("pI", name, pi, "computed", round(q, 3))
print("amino acids checked", len(R["D"][0]))
from mendeleev import element

out = {"mass": [], "en": [], "mp": [], "bp": [], "grp": [], "cfg": []}
for e in R["E"]:
    z, sym, name, g, per, blk, cat, m, rad, cfg, en, mp, bp = e
    x = element(z)
    if x.symbol != sym or x.period != per or x.block != blk:
        out["grp"].append((sym, per, x.period, blk, x.block))
    if g and x.group_id and x.group_id != g:
        out["grp"].append((sym, g, x.group_id))
    if not rad and abs(P.elements[z].mass - m) > 0.006:
        out["mass"].append((sym, m, P.elements[z].mass))
    y = x.en_pauling
    if (en is None) != (y is None) or (en is not None and abs(en - y) > 0.03):
        out["en"].append((sym, en, y))
    for k, v, w in (("mp", mp, x.melting_point), ("bp", bp, x.boiling_point)):
        w = w if not isinstance(w, dict) else None
        if v and w and abs(v - w) > max(4, 0.02 * w):
            out[k].append((sym, v, round(w, 1)))
    ec = x.ec.get_valence and x.econf.replace(" ", "")
    s = "".join(
        {"¹": "1", "²": "2", "³": "3", "⁴": "4", "⁵": "5", "⁶": "6", "⁷": "7", "⁸": "8", "⁹": "9", "⁰": "0"}.get(ch, ch)
        for ch in cfg
    ).replace(" ", "")

    def norm(q):
        return sorted(
            (re.sub(r"([spdf])$", r"\g<1>1", o) if re.search(r"[spdf]$", o) else o)
            for o in re.findall(r"\d[spdf]\d*", q)
        )

    if norm(s) != norm(ec):
        out["cfg"].append((sym, cfg, x.econf))
for k, v in out.items():
    print(k, len(v), v[:16])
