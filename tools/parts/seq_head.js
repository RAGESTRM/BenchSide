// ---- sequence tool: the maths lives in BenchCore (docs/js/core.js) and is tested against Biopython ----
const QC = () => window.BenchCore;
const BASE = { A: 'rgb(245,183,177)', C: 'rgb(249,231,159)', G: 'rgb(200,230,201)', T: 'rgb(214,234,248)', U: 'rgb(214,234,248)', N: 'rgb(228,230,229)' };
const AACLS = { D: 'rgb(200,75,75)', E: 'rgb(200,75,75)', K: 'rgb(47,127,176)', R: 'rgb(47,127,176)', H: 'rgb(47,127,176)', F: 'rgb(140,91,181)', W: 'rgb(140,91,181)', Y: 'rgb(140,91,181)', S: 'rgb(62,155,92)', T: 'rgb(62,155,92)', N: 'rgb(62,155,92)', Q: 'rgb(62,155,92)', C: 'rgb(62,155,92)' };
const HEN = 'KVFGRCELAAAMKRHGLDNYRGYSLGNWVCAAKFESNFNTQATNRNTDGSTDYGILQINSRWWCNDGRTPGSRNLCNIPCSALLSSDITASVNCAKKIVSDGNGMNAWVAWRNRCKGTDVQAWIRGCRL';
const EXAMPLES = {
  primer: [['M13 forward', 'GTAAAACGACGGCCAGT'], ['T7 promoter', 'TAATACGACTCACTATAGGG'], ['SP6 promoter', 'ATTTAGGTGACACTATAG']],
  dna: [['Aβ42 gene (made-up codons)', 'GGATCCATGGACGCGGAATTCCGTCACGACTCTGGTTACGAAGTTCACCACCAGAAACTGGTTTTCTTCGCGGAAGACGTTGGTTCTAACAAAGGTGCGATCATCGGTCTGATGGTTGGTGGTGTTGTTATCGCGTAACTCGAG']],
  protein: [['Hen egg lysozyme', HEN], ['Aβ42', 'DAEFRHDSGYEVHHQKLVFFAEDVGSNKGAIIGLMVGGVVIA']]
};
const f1 = (x, d) => (isFinite(x) ? x.toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d }) : '—');
const fs = (x, d) => { if (!isFinite(x)) return '—'; const a = Math.abs(x); if (a >= 1000) return Math.round(x).toLocaleString('en-US'); return String(+x.toPrecision(d || 4)); };
const blocks = t => t.replace(/(.{10})/g, '$1 ').trim();
const longestRun = t => { let b = 0, r = 0, ch = ''; for (let i = 0; i < t.length; i++) { r = t[i] === t[i - 1] ? r + 1 : 1; if (r > b) { b = r; ch = t[i]; } } return [b, ch]; };
const SGUIDE = [
  ['Which tab do I need?', 'Primer for a short oligo you will order or use in a PCR. DNA for a gene or a longer piece: strands, reading frames and translation. Protein for mass, pI, ε280 and concentration from A280. You can paste FASTA in any of them.'],
  ['How is Tm worked out?', 'With nearest-neighbour thermodynamics (Allawi and SantaLucia 1997) and a salt correction. Free magnesium counts as extra sodium, and dNTPs hold on to some of the magnesium. It matches Biopython. Other calculators can differ by a few degrees, so compare primers in the same one, and follow your polymerase’s own guide for annealing.'],
  ['What do the primer checks mean?', 'They are rules of thumb, not pass or fail: 18 to 30 bases, 40 to 60% GC, a G or C at the 3′ end but not a cluster of them, no long run of one base, and little chance of folding or pairing with itself. The dimer and hairpin checks count matching bases only. They do not work out energies.'],
  ['Why is my primer’s mass 80 g/mol lower than another tool’s?', 'Ordered primers end in 5′-OH, with no phosphate, so the Primer tab leaves it out. Biopython’s default, and a piece cut by an enzyme, carry a 5′ phosphate: that is the mass in the DNA tab.'],
  ['What counts as an open reading frame?', 'ATG to the next stop codon in the same frame, in all six frames, with the standard genetic code. One that runs off the end of your sequence is marked “no stop”.'],
  ['Where do pI and ε280 come from?', 'pI uses the Bjellqvist pKa set. ε280 uses 5500 for Trp, 1490 for Tyr and 125 for each cystine (Pace 1995). Both match ExPASy ProtParam. Take out signal peptides and tags that are not in your final protein.']
];
const TOOL_STATE = () => ({ tab: 'primer', seq: { primer: '', dna: '', protein: '' }, mate: '', na: 50, mg: 1.5, dntp: 0.8, oligo: 250, nmol: null, stock: 100, strand: 'rc', frame: 1, minAA: 30, a280: null, path: 1, cys: false, full: false, pad: null, padTxt: '', padFresh: false, padTitle: '', expOn: false, expTxt: '', padSign: false });
const GUIDE = SGUIDE;
