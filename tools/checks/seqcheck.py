# independent check of the sequence maths against Biopython on random sequences
import json, random, subprocess
from Bio.SeqUtils import MeltingTemp as mt, molecular_weight as mw, gc_fraction
from Bio.SeqUtils.ProtParam import ProteinAnalysis as PA, ProtParamData as PD
from Bio.Seq import Seq

random.seed(5)
D = []
P = []
for i in range(60):
    q = "".join(random.choice("ACGT") for _ in range(random.randint(10, 45)))
    na, mg, dn, pc = (
        random.choice([50, 100, 20]),
        random.choice([0, 1.5, 3]),
        random.choice([0, 0.2, 0.8]),
        random.choice([250, 500, 1000]),
    )
    D.append(
        dict(
            q=q,
            na=na,
            mg=mg,
            dn=dn,
            pc=pc,
            tm=mt.Tm_NN(q, nn_table=mt.DNA_NN3, Na=na, Mg=mg, dNTPs=dn, dnac1=pc, dnac2=pc, saltcorr=5),
            ss=mw(q, "DNA"),
            dd=mw(q, "DNA", double_stranded=True),
            rc=str(Seq(q).reverse_complement()),
        )
    )
for i in range(25):
    q = "".join(random.choice("ACGT") for _ in range(900))
    o = []
    for sgn, s in ((1, q), (-1, str(Seq(q).reverse_complement()))):
        for f in range(3):
            p = str(Seq(s[f : len(s) - (len(s) - f) % 3]).translate())
            k = 0
            while True:
                m = p.find("M", k)
                if m < 0:
                    break
                e = p.find("*", m)
                op = e < 0
                e = len(p) if op else e
                if e - m >= 20:
                    o.append([sgn * (f + 1), e - m, p[m:e]])
                k = e + 1
                if op:
                    break
    D.append(dict(orf=q, o=sorted(o, key=lambda x: (-x[1], x[2]))))
A = "ACDEFGHIKLMNPQRSTVWY"
for i in range(60):
    q = "".join(random.choice(A) for _ in range(random.randint(12, 300)))
    a = PA(q)
    P.append(
        dict(
            q=q,
            mw=a.molecular_weight(),
            pi=a.isoelectric_point(),
            ext=list(a.molar_extinction_coefficient()),
            ch=a.charge_at_pH(7),
            g=a.gravy(),
            pr=a.protein_scale(PD.kd, 9),
        )
    )
json.dump(dict(D=D, P=P), open("/tmp/seq.json", "w"))
print(
    subprocess.run(
        [
            "node",
            "-e",
            """
require("/home/claude/benchside/docs/js/core.js");const C=globalThis.BenchCore,R=JSON.parse(require("fs").readFileSync("/tmp/seq.json"));let bad=0,m={};const c=(k,a,b,t)=>{m[k]=Math.max(m[k]||0,Math.abs(a-b));if(!(Math.abs(a-b)<=t))bad++};
for(const d of R.D){if(d.orf){const o=C.findORFs(d.orf,20).map(x=>[x.frame,x.aa,x.protein]).sort((a,b)=>b[1]-a[1]||(a[2]<b[2]?-1:1));if(JSON.stringify(o)!==JSON.stringify(d.o)){bad++;m.orf=(m.orf||0)+1}
 for(const x of C.findORFs(d.orf,20)){const lo=Math.min(x.start,x.end),hi=Math.max(x.start,x.end),sub=d.orf.slice(lo-1,hi),p=C.translate(x.frame>0?sub:C.revComp(sub)).replace("*","");if(p!==x.protein){bad++;m.pos=1}}continue}
 c("tm",C.tmNN(d.q,{naMM:d.na,mgMM:d.mg,dntpMM:d.dn,primerNM:d.pc}),d.tm,1e-6);const s=C.dnaStats(d.q);c("ss",s.mwSingle,d.ss,1e-6);c("dd",s.mwDouble,d.dd,1e-6);if(C.revComp(d.q)!==d.rc)bad++}
for(const p of R.P){const s=C.proteinStats(p.q),h=C.hydropathy(p.q);c("mw",s.mw,p.mw,1e-6);c("pi",s.pi,p.pi,1e-6);c("ch",s.chargeAt7,p.ch,1e-6);c("e",s.ext280[0]-p.ext[0]+s.ext280[1]-p.ext[1],0,0);c("g",h.gravy,p.g,1e-9);h.profile.forEach((x,i)=>c("prof",x,p.pr[i],1e-9));if(h.profile.length!==p.pr.length)bad++}
console.log("mismatches",bad,m);console.log("dimer GAATTC",C.dimerRun("GAATTC","GAATTC"),"hairpin GGGGTTTTCCCC",C.hairpinStem("GGGGTTTTCCCC"),"3end AAAAGCGC",C.dimerRun("AAAAAGCGC","AAAAAGCGC"));""",
        ],
        capture_output=True,
        text=True,
    )
)
