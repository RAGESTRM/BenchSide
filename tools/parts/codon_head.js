// ---- genetic codes (translations checked against the NCBI tables; starts per NCBI) ----
const BASES = ['U', 'C', 'A', 'G'];
const STD = 'FFLLSSSSYY**CC*WLLLLPPPPHHQQRRRRIIIMTTTTNNKKSSRRVVVVAAAADDEEGGGG'; // codons in U C A G order
const AAI = { F: ['Phe', 'Phenylalanine'], L: ['Leu', 'Leucine'], S: ['Ser', 'Serine'], Y: ['Tyr', 'Tyrosine'], '*': ['Stop', 'Stop'], C: ['Cys', 'Cysteine'], W: ['Trp', 'Tryptophan'], P: ['Pro', 'Proline'],
  H: ['His', 'Histidine'], Q: ['Gln', 'Glutamine'], R: ['Arg', 'Arginine'], I: ['Ile', 'Isoleucine'], M: ['Met', 'Methionine'], T: ['Thr', 'Threonine'], N: ['Asn', 'Asparagine'], K: ['Lys', 'Lysine'],
  V: ['Val', 'Valine'], A: ['Ala', 'Alanine'], D: ['Asp', 'Aspartic acid'], E: ['Glu', 'Glutamic acid'], G: ['Gly', 'Glycine'] };
const CODES = [
  { id: '1', name: 'Standard', note: 'Nuclear genes of most eukaryotes.', over: {}, starts: ['AUG'], alt: ['CUG', 'UUG'] },
  { id: '2', name: 'Vertebrate mitochondrial', note: 'AGA and AGG are stops, AUA is Met, UGA is Trp.', over: { AGA: '*', AGG: '*', AUA: 'M', UGA: 'W' }, starts: ['AUG'], alt: ['AUU', 'AUC', 'AUA', 'GUG'] },
  { id: '4', name: 'Mold, protozoan and coelenterate mitochondrial; Mycoplasma', note: 'UGA is Trp.', over: { UGA: 'W' }, starts: ['AUG'], alt: ['UUA', 'UUG', 'CUG', 'AUU', 'AUC', 'AUA', 'GUG'] },
  { id: '5', name: 'Invertebrate mitochondrial', note: 'AGA and AGG are Ser, AUA is Met, UGA is Trp.', over: { AGA: 'S', AGG: 'S', AUA: 'M', UGA: 'W' }, starts: ['AUG'], alt: ['UUG', 'AUU', 'AUC', 'AUA', 'GUG'] },
  { id: '11', name: 'Bacterial, archaeal and plant plastid', note: 'Same amino acids as the standard code, with more start codons.', over: {}, starts: ['AUG'], alt: ['UUG', 'CUG', 'AUU', 'AUC', 'AUA', 'GUG'] }
];
// pastel base colours and ink are rgb() on purpose: dark mode only recolours hex values
const BCOL = { U: 'rgb(214,234,248)', C: 'rgb(249,231,159)', A: 'rgb(245,183,177)', G: 'rgb(200,230,201)' };
const SELBG = 'rgb(94,58,128)', INK = 'rgb(22,32,28)', INK2 = 'rgb(90,104,98)', WHITE = 'rgb(255,255,255)';
const GOK = 'rgb(37,118,74)', GBG = 'rgb(206,236,214)', ABG = 'rgb(250,232,190)', AINK = 'rgb(125,82,8)', SBG = 'rgb(250,214,216)', SINK = 'rgb(200,50,60)';
const codeOf = id => CODES.find(c => c.id === id) || CODES[0];
const codonMap = code => { const m = {}; let i = 0; for (const a of BASES) for (const b of BASES) for (const c of BASES) { const k = a + b + c; m[k] = code.over[k] || STD[i]; i++; } return m; };
const roleOf = (code, map, k) => (map[k] === '*' ? 'stop' : code.starts.includes(k) ? 'start' : code.alt.includes(k) ? 'alt' : 'plain');
const dnaOf = (na, t) => (na === 'dna' ? String(t).replace(/U/g, 'T') : String(t));
// a search box: codon prefix (AUG, aug, ATG), one-letter code, three-letter code or name
function codonHit(q, k, aa) {
  q = (q || '').trim().toUpperCase().replace(/\s+/g, ''); if (!q) return true;
  const u = q.replace(/T/g, 'U'), info = AAI[aa];
  if (/^[ACGU]{1,3}$/.test(u) && k.startsWith(u)) return true;
  if (aa !== '*' && q === aa) return true;
  if (q.length >= 3 && (info[0].toUpperCase() === q || info[1].toUpperCase().includes(q))) return true;
  if (aa === '*' && (q === 'STOP' || q === '*' || 'STOP'.startsWith(q) && q.length >= 2)) return true;
  return false;
}
const polar = (r, deg) => { const a = (deg - 90) * Math.PI / 180; return [210 + r * Math.cos(a), 210 + r * Math.sin(a)]; };
const arc = (r0, r1, a0, a1) => { const p = (r, a) => polar(r, a).map(n => n.toFixed(1)), A = p(r1, a0), B = p(r1, a1), C = p(r0, a1), D = p(r0, a0), big = a1 - a0 > 180 ? 1 : 0;
  return 'M' + A + 'A' + r1 + ',' + r1 + ' 0 ' + big + ' 1 ' + B + 'L' + C + 'A' + r0 + ',' + r0 + ' 0 ' + big + ' 0 ' + D + 'Z'; };
// the wheel as plain lists of shapes and labels, so the board can draw it
function wheelShapes(code, map, st) {
  const sel = st.b; let prefix = ''; for (const x of sel) { if (!x) break; prefix += x; } const full = prefix.length === 3 ? prefix : '';
  const paths = [], texts = [], q = st.q, na = st.na, R0 = 24, R1 = 70, R2 = 108, R3 = 150, R4 = 205;
  const live = (k, aa) => codonHit(q, k, aa) && (!prefix || k.startsWith(prefix));
  const tap = b => () => { hap(8); st.pick(b); };
  BASES.forEach((b1, i) => {
    const a0 = i * 90, on1 = !prefix || prefix[0] === b1;
    paths.push({ d: arc(R0, R1, a0, a0 + 90), fill: BCOL[b1], stroke: WHITE, sw: 1.6, op: on1 ? 1 : 0.35, dash: '', tap: tap([b1, '', '']) });
    const [x, y] = polar((R0 + R1) / 2, a0 + 45); texts.push({ x: x.toFixed(1), y: (y + 7.5).toFixed(1), t: dnaOf(na, b1), fs: 22, fill: INK, fw: 700, tr: '', op: on1 ? 1 : 0.5 });
    BASES.forEach((b2, j) => {
      const s0 = a0 + j * 22.5, on2 = on1 && (prefix.length < 2 || prefix[1] === b2);
      paths.push({ d: arc(R1, R2, s0, s0 + 22.5), fill: BCOL[b2], stroke: WHITE, sw: 1.2, op: on2 ? 1 : 0.35, dash: '', tap: tap([b1, b2, '']) });
      const [bx, by] = polar((R1 + R2) / 2, s0 + 11.25); texts.push({ x: bx.toFixed(1), y: (by + 5.2).toFixed(1), t: dnaOf(na, b2), fs: 15, fill: INK, fw: 700, tr: '', op: on2 ? 1 : 0.5 });
      let run = null;
      const flush = () => { if (!run) return; const mid = (run.a0 + run.a1) / 2, aa = run.aa, wide = run.a1 - run.a0 > 8, flip = mid > 180;
        const any = run.ks.some(k => live(k, aa)), isStop = aa === '*', hasSel = run.ks.includes(full);
        paths.push({ d: arc(R3, R4, run.a0, run.a1), fill: hasSel ? WHITE : isStop ? SBG : WHITE, stroke: INK, sw: hasSel ? 2.4 : 0.7, op: any ? 1 : 0.3, dash: '', tap: tap(run.ks[0].split('')) });
        const [ox, oy] = polar((R3 + R4) / 2, mid), rot = 'rotate(' + (mid - 90 + (flip ? 180 : 0)).toFixed(1) + ' ' + ox.toFixed(1) + ' ' + oy.toFixed(1) + ')';
        const lab = isStop ? 'Stop' : AAI[aa][0];
        texts.push({ x: ox.toFixed(1), y: (oy + (wide && !isStop ? -1 : 4)).toFixed(1), t: lab, fs: wide ? 13 : 11.5, fill: isStop ? SINK : run.ks.includes('AUG') && code.starts.includes('AUG') ? GOK : INK, fw: 700, tr: rot, op: any ? 1 : 0.4 });
        if (wide && !isStop) texts.push({ x: ox.toFixed(1), y: (oy + 11).toFixed(1), t: '(' + aa + ')', fs: 10, fill: INK2, fw: 600, tr: rot, op: any ? 1 : 0.4 });
        run = null; };
      BASES.forEach((b3, k) => {
        const kd = b1 + b2 + b3, aa = map[kd], c0 = s0 + k * 5.625, role = roleOf(code, map, kd), isSel = kd === full, ok = live(kd, aa);
        const fill = isSel ? SELBG : role === 'start' ? GBG : role === 'alt' ? ABG : role === 'stop' ? SBG : BCOL[b3];
        paths.push({ d: arc(R2, R3, c0, c0 + 5.625), fill, stroke: isSel ? SELBG : role === 'start' ? GOK : role === 'alt' ? AINK : WHITE, sw: role === 'start' ? 2.2 : role === 'alt' ? 1.6 : 0.9, dash: role === 'alt' ? '3 2' : '', op: ok ? 1 : 0.3, tap: tap([b1, b2, b3]) });
        const [kx, ky] = polar((R2 + R3) / 2, c0 + 2.81); texts.push({ x: kx.toFixed(1), y: (ky + 4.6).toFixed(1), t: dnaOf(na, b3), fs: 13, fill: isSel ? WHITE : role === 'start' ? GOK : role === 'alt' ? AINK : role === 'stop' ? SINK : INK, fw: 700, tr: '', op: ok ? 1 : 0.4 });
        if (run && run.aa === aa) { run.a1 = c0 + 5.625; run.ks.push(kd); } else { flush(); run = { aa, a0: c0, a1: c0 + 5.625, ks: [kd] }; }
      });
      flush();
    });
  });
  paths.push({ d: 'M186,210A24,24 0 1 1 234,210A24,24 0 1 1 186,210Z', fill: WHITE, stroke: INK, sw: 1.4, op: 1, dash: '', tap: () => { hap(8); st.pick(['', '', '']); } });
  texts.push({ x: 210, y: 215, t: '5′', fs: 15, fill: INK, fw: 700, tr: '', op: 1 });
  return { paths, texts };
}
// where the zoomed view looks: the selection, or the centre
function wheelBox(zoom, b) {
  if (zoom <= 1) return '0 0 420 420';
  let p = ''; for (const x of b) { if (!x) break; p += x; }
  const w = 420 / zoom; let cx = 210, cy = 210;
  if (p.length) { const i = BASES.indexOf(p[0]), j = p.length > 1 ? BASES.indexOf(p[1]) : -1, k = p.length > 2 ? BASES.indexOf(p[2]) : -1;
    let ang = i * 90 + 45, r = 70; if (j >= 0) { ang = i * 90 + j * 22.5 + 11.25; r = 108; } if (k >= 0) { ang = i * 90 + j * 22.5 + k * 5.625 + 2.8; r = 130; }
    [cx, cy] = polar(r, ang); }
  const x = Math.max(0, Math.min(420 - w, cx - w / 2)), y = Math.max(0, Math.min(420 - w, cy - w / 2));
  return x.toFixed(1) + ' ' + y.toFixed(1) + ' ' + w.toFixed(1) + ' ' + w.toFixed(1);
}
const CGUIDE = [
  ['Wheel or table?', 'The wheel reads from the centre outward: first base, second base, third base, then the amino acid. The table lists every codon in a block, which is quicker when you already know the triplet.'],
  ['How do I look up a codon?', 'Tap the first, second and third base in the picker under the wheel, or tap the wheel itself. In the table, tap a block. The card below shows the amino acid and every codon that codes for it.'],
  ['What do the colours and outlines mean?', 'Green with a heavy outline marks the usual start codon, AUG. Amber with a dashed outline marks an alternative start codon. Red marks a stop. Alternative starts only start translation at the beginning of a gene.'],
  ['RNA or DNA letters?', 'Switch the letters at any time. RNA shows U and DNA shows T. The code underneath does not change.'],
  ['Which genetic codes are here?', 'Five of the codes you meet most: standard, vertebrate mitochondrial, mold and protozoan mitochondrial, invertebrate mitochondrial, and bacterial and plastid. NCBI lists many more, such as ciliate and yeast mitochondrial, which are not included.']
];

const TOOL_STATE = () => ({ view: 'wheel', na: 'rna', code: '1', zoom: 1, b: ['', '', ''], q: '' });
