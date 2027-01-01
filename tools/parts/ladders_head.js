// ---- ladder catalogue: band sizes from the makers' product pages; lots can differ ----
// band = [size, ref?, colour?]. chk = true when a size or catalogue number could not be confirmed.
const LCOL = { blue: 'rgb(47,127,176)', orange: 'rgb(217,122,43)', green: 'rgb(62,155,92)', pink: 'rgb(200,75,132)', dna: 'rgb(31,95,134)', rna: 'rgb(138,47,91)' };
const LCAT = [['dna', 'DNA'], ['protein', 'Protein'], ['rna', 'RNA'], ['other', 'Other']], LUNIT = { dna: 'bp', protein: 'kDa', rna: 'nt', other: 'bp' }; // other = digests and native standards; a ladder can carry its own unit
const L = (id, cat, name, maker, cat_no, bands, extra) => Object.assign({ id, cat, name, maker, no: cat_no, unit: LUNIT[cat], bands }, extra || {});
const R_ = s => [s, 1]; // a bright reference band
const LADDERS = [
  L('neb1k', 'dna', '1 kb DNA Ladder', 'New England Biolabs', 'N3232', [[10000], [8000], [6000], [5000], [4000], R_(3000), [2000], [1500], [1000], [500]]),
  L('neb1kp', 'dna', '1 kb Plus DNA Ladder', 'New England Biolabs', 'N3200', [[10000], [8000], [6000], [5000], [4000], R_(3000), [2000], [1500], [1200], R_(1000), [900], [800], [700], [600], R_(500), [400], [300], [200], [100]]),
  L('neb100', 'dna', '100 bp DNA Ladder', 'New England Biolabs', 'N3231', [[1517], [1200], R_(1000), [900], [800], [700], [600], R_(500), [400], [300], [200], [100]]),
  L('neb50', 'dna', '50 bp DNA Ladder', 'New England Biolabs', 'N3236', [[1350], [916], [766], [700], [650], [600], [550], R_(500), [450], [400], [350], [300], [250], R_(200), [150], [100], [50]]),
  L('neblmw', 'dna', 'Low Molecular Weight DNA Ladder', 'New England Biolabs', 'N3233', [[766], [500], [350], [300], [250], R_(200), [150], [100], [75], [50], [25]]),
  L('gr1k', 'dna', 'GeneRuler 1 kb DNA Ladder', 'Thermo Scientific', 'SM0311', [[10000], [8000], R_(6000), [5000], [4000], [3500], R_(3000), [2500], [2000], [1500], R_(1000), [750], [500], [250]]),
  L('gr1kp', 'dna', 'GeneRuler 1 kb Plus DNA Ladder', 'Thermo Scientific', 'SM1331', [[20000], [10000], [7000], R_(5000), [4000], [3000], [2000], R_(1500), [1000], [700], R_(500), [400], [300], [200], [75]]),
  L('gr100', 'dna', 'GeneRuler 100 bp DNA Ladder', 'Thermo Scientific', 'SM0241', [[1000], [900], [800], [700], [600], R_(500), [400], [300], [200], [100]]),
  L('gr100p', 'dna', 'GeneRuler 100 bp Plus DNA Ladder', 'Thermo Scientific', 'SM0321', [[3000], [2000], [1500], [1200], R_(1000), [900], [800], [700], [600], R_(500), [400], [300], [200], [100]]),
  L('gr50', 'dna', 'GeneRuler 50 bp DNA Ladder', 'Thermo Scientific', 'SM0371', [[1000], [900], [800], [700], [600], R_(500), [400], [300], R_(250), [200], [150], [100], [50]]),
  L('grlow', 'dna', 'GeneRuler Low Range DNA Ladder', 'Thermo Scientific', 'SM1191', [[700], [500], [400], R_(300), [200], [150], R_(100), [75], [50], [25]], { note: 'For 2.5 to 3% agarose or 5 to 10% polyacrylamide gels.' }),
  L('grulow', 'dna', 'GeneRuler Ultra Low Range DNA Ladder', 'Thermo Scientific', 'SM1211', [[300], [200], [150], [100], [75], R_(50), [35], [25], [20], [15], [10]], { note: 'For 5% agarose or 8 to 10% polyacrylamide gels.' }),
  L('inv1kp', 'dna', '1 Kb Plus DNA Ladder', 'Invitrogen', '10787018', [[15000], [10000], [8000], [7000], [6000], [5000], [4000], [3000], [2000], R_(1500), [1000], [850], [650], [500], [400], [300], [200], [100]], { note: 'The current version. Older tubes have a 1650 bp reference band instead of 1500 bp: use the older version below.' }),
  L('inv1kpold', 'dna', '1 Kb Plus DNA Ladder (older version)', 'Invitrogen', '10787-018', [[12000], [11000], [10000], [9000], [8000], [7000], [6000], [5000], [4000], [3000], [2000], R_(1650), [1000], [850], [650], [500], [400], [300], [200], [100]], { note: 'The earlier version, with a 1650 bp reference band.' }),
  L('pm1k', 'dna', '1 kb DNA Ladder', 'Promega', 'G5711', [[10000], [8000], [6000], [5000], [4000], R_(3000), [2500], [2000], [1500], R_(1000), [750], [500], [250]], { note: 'The smallest band is two fragments, 253 and 250 bp, that run together.' }),
  L('pm100', 'dna', '100 bp DNA Ladder', 'Promega', 'G2101', [[1500], [1000], [900], [800], [700], [600], R_(500), [400], [300], [200], [100]]),
  L('pm50', 'dna', '50 bp DNA Step Ladder', 'Promega', 'G4521', [[1800], R_(800), [750], [700], [650], [600], [550], [500], [450], [400], [350], [300], [250], [200], [150], [100], [50]]),
  L('pm25', 'dna', '25 bp DNA Step Ladder', 'Promega', 'G4511', [[1800], R_(300), [275], [250], [225], [200], [175], [150], [125], [100], [75], [50], [25]]),
  L('pm10', 'dna', '10 bp DNA Step Ladder', 'Promega', 'G4471', [[100], [90], [80], [70], [60], [50], [40], [30], [20], [10]], { note: 'For polyacrylamide or very high percentage agarose gels.' }),
  L('pr', 'protein', 'PageRuler Prestained Protein Ladder', 'Thermo Scientific', '26616', [[180], [130], [100], [70, 1, 'orange'], [55], [40], [35], [25], [15], [10, 1, 'green']], { note: 'Apparent sizes in a Tris-glycine gel. They shift in other gel systems.' }),
  L('prplus', 'protein', 'PageRuler Plus Prestained Protein Ladder', 'Thermo Scientific', '26619', [[250], [130], [100], R_(70), [55], [35], R_(25), [15], [10]], { note: 'Apparent sizes shift between gel and buffer systems.' }),
  L('dual', 'protein', 'Precision Plus Protein Dual Color', 'Bio-Rad', '1610374', [[250], [150], [100], [75, 1, 'pink'], [50], [37], [25, 1, 'pink'], [20], [15], [10]], { note: 'Apparent sizes shift between gel and buffer systems.' }),
  L('nebblue', 'protein', 'Blue Prestained Protein Standard, Broad Range', 'New England Biolabs', 'P7718', [[250], [180], [130], [95], [72], [55], [43], [34], [26], [17], [11]], { note: 'Apparent sizes shift between gel and buffer systems.' }),
  L('prun', 'protein', 'PageRuler Unstained Protein Ladder', 'Thermo Scientific', '26614', [[200], [150], [120], [100], [85], [70], [60], [50], [40], [30], [25], [20], [15], [10]], { note: 'Unstained: it shows after you stain the gel.' }),
  L('prunlow', 'protein', 'PageRuler Unstained Low Range', 'Thermo Scientific', '26632', [[100], [30], [25], [20], [15], [10], [5], [3.4]], { chk: true, note: 'For small proteins and peptides on Tris-tricine gels. Unstained.' }),
  L('spbroad', 'protein', 'Spectra Multicolor Broad Range', 'Thermo Scientific', '26634', [[260], [140], [100], [70], [50], [40], [35], [25], [15], [10]], { note: 'Prestained in blue, orange, green and pink. Apparent sizes shift between gel and buffer systems.' }),
  L('sphigh', 'protein', 'Spectra Multicolor High Range', 'Thermo Scientific', '26625', [[300], [250], [180], [130], [100], [70], [50], [40]], { note: 'Prestained in blue, orange and green. For large proteins. Apparent sizes shift between gel and buffer systems.' }),
  L('ibright', 'protein', 'iBright Prestained Protein Ladder', 'Invitrogen', 'LC5615', [[250], [130], [95], [80], [70], [55], [43], [34], [30], [26], [15], [11]], { note: 'Apparent sizes shift between gel and buffer systems.' }),
  L('sharp', 'protein', 'Novex Sharp Prestained Protein Standard', 'Invitrogen', 'LC5800', [[260], [160], [110], [80], [60], [50], [40], [30], [20], [15], [10], [3.5]], { note: 'Apparent sizes shift between gel and buffer systems.' }),
  L('himark', 'protein', 'HiMark Prestained Protein Standard', 'Invitrogen', 'LC5699', [[460], [268], [238], [171], [117], [71], [55], [41], [31]], { note: 'For very large proteins on Tris-acetate gels. Sizes differ in other gels.' }),
  L('allblue', 'protein', 'Precision Plus Protein All Blue', 'Bio-Rad', '1610373', [[250], [150], [100], R_(75), R_(50), [37], R_(25), [20], [15], [10]], { note: 'Apparent sizes shift between gel and buffer systems.' }),
  L('kaleido', 'protein', 'Precision Plus Protein Kaleidoscope', 'Bio-Rad', '1610375', [[250], [150], [100], [75], [50], [37], [25], [20], [15], [10]], { note: 'Bands have different colours: match them with the card in your box. Apparent sizes shift between gel and buffer systems.' }),
  L('ppun', 'protein', 'Precision Plus Protein Unstained', 'Bio-Rad', '1610363', [[250], [150], [100], R_(75), R_(50), [37], R_(25), [20], [15], [10]], { note: 'Unstained: it shows after you stain the gel, or on a stain-free gel.' }),
  L('xtra', 'protein', 'Precision Plus Protein Dual Xtra', 'Bio-Rad', '1610377', [[250], [150], [100], [75, 1, 'pink'], [50], [37], [25, 1, 'pink'], [20], [15], [10], [5], [2, 1, 'pink']], { note: 'Adds 5 and 2 kDa bands for small proteins. Apparent sizes shift between gel and buffer systems.' }),
  L('ribo', 'rna', 'RiboRuler High Range RNA Ladder', 'Thermo Scientific', 'SM1821', [[6000], [4000], [3000], [2000], [1500], [1000], [500], [200]]),
  L('nebssrna', 'rna', 'ssRNA Ladder', 'New England Biolabs', 'N0362', [[9000], [7000], [5000], R_(3000), [2000], [1000], [500]]),
  L('ribolow', 'rna', 'RiboRuler Low Range RNA Ladder', 'Thermo Scientific', 'SM1831', [[1000], [800], [600], [400], [300], [200], [100]]),
  L('millen', 'rna', 'Millennium RNA Markers', 'Invitrogen', 'AM7150', [[9000], [6000], [5000], [4000], [3000], [2500], [2000], [1500], [1000], [500]]),
  L('neblowrna', 'rna', 'Low Range ssRNA Ladder', 'New England Biolabs', 'N0364', [[1000], [500], R_(300), [150], [80], [50]]),
  L('nebdsrna', 'rna', 'dsRNA Ladder', 'New England Biolabs', 'N0363', [[500], [300], [150], R_(80), [50], [30], [21]], { unit: 'bp', note: 'Double-stranded RNA, so sizes are in base pairs. Use native gels.' }),
  L('nebmirna', 'rna', 'microRNA Marker', 'New England Biolabs', 'N2102', [[25], [21], [17]], { note: 'For denaturing polyacrylamide gels.' }),
  L('lhind', 'other', 'Lambda DNA / HindIII digest', 'Several makers', '', [[23130], [9416], [6557], [4361], [2322], [2027], [564], [125]], { unit: 'bp', note: 'The fragments add up to the whole genome, 48,502 bp. The 125 bp band is faint and often missing. The 23,130 and 4,361 bp pieces can stick together: heat to 60 °C for 3 minutes before loading.' }),
  L('leco', 'other', 'Lambda DNA / EcoRI digest', 'Several makers', '', [[21226], [7421], [5804], [5643], [4878], [3530]], { unit: 'bp', note: 'The fragments add up to the whole genome, 48,502 bp. The 5,804 and 5,643 bp bands run close together.' }),
  L('lecohind', 'other', 'Lambda DNA / EcoRI + HindIII digest', 'Several makers', '', [[21226], [5148], [4973], [4268], [3530], [2027], [1904], [1584], [1375], [947], [831], [564], [125]], { unit: 'bp', note: 'The fragments add up to the whole genome, 48,502 bp. The 5,148 and 4,973 bp bands run close together.' }),
  L('lbste', 'other', 'Lambda DNA / BstEII digest', 'Several makers', '', [[8454], [7242], [6369], [5686], [4822], [4324], [3675], [2323], [1929], [1371], [1264], [702], [224], [117]], { unit: 'bp', note: 'The fragments add up to the whole genome, 48,502 bp. The 8,454 and 5,686 bp pieces can stick together: heat before loading.' }),
  L('phihae', 'other', 'φX174 DNA / HaeIII digest', 'Several makers', '', [[1353], [1078], [872], [603], [310], [281], [271], [234], [194], [118], [72]], { unit: 'bp', note: 'The fragments add up to the whole genome, 5,386 bp. The 281 and 271 bp bands often run as one.' }),
  L('pucmsp', 'other', 'pUC19 DNA / MspI digest', 'Several makers', '', [[501], [489], [404], [331], [242], [190], [147], [111], [110], [67], [34], [26]], { unit: 'bp', note: 'With its two 34 bp fragments, it adds up to the whole plasmid, 2,686 bp. The 501 and 489, and the 111 and 110 bp bands, often run as one.' }),
  L('natmark', 'other', 'NativeMark Unstained Protein Standard', 'Invitrogen', 'LC0725', [[1236], [1048], [720], [480], [242], [146], [66], [20]], { unit: 'kDa', note: 'For native gels only. Never use it on an SDS gel: the sizes would be wrong.' })
];
const nf = new Intl.NumberFormat('en-US', { maximumFractionDigits: 3 });
const fN = n => nf.format(n);
const fSig = (x, d) => { if (!isFinite(x)) return '—'; const a = Math.abs(x); if (a >= 100) return nf.format(Math.round(x)); return String(+x.toPrecision(d || 3)); };
// ladders you add yourself are stored as items of kind "ladder"
const fromItem = it => ({ id: it.id, cat: it.cat || 'dna', name: it.name || 'Custom ladder', maker: it.maker || 'Yours', no: '', unit: LUNIT[it.cat || 'dna'], custom: true, bands: (it.bands || []).map(b => [b.s, b.ref ? 1 : 0]) });
const parseSizes = t => { const seen = {}, out = []; String(t || '').split(/[\s,;]+/).forEach(x => { const n = parseFloat(x.replace(',', '.')); if (isFinite(n) && n > 0 && !seen[n]) { seen[n] = 1; out.push(n); } }); return out.sort((a, b) => b - a); };
const bandColour = (l, b) => (b[2] ? LCOL[b[2]] : l.cat === 'rna' ? LCOL.rna : l.unit === 'kDa' ? LCOL.blue : LCOL.dna);
const bandTag = b => (b[2] === 'orange' ? 'Orange reference band' : b[2] === 'green' ? 'Green reference band' : b[2] === 'pink' ? 'Pink reference band' : b[1] ? 'Bright reference band' : '');
const lrange = l => { const s = l.bands.map(b => b[0]); return fN(Math.min.apply(null, s)) + '–' + fN(Math.max.apply(null, s)) + ' ' + l.unit; };
// search: words in the name or maker, a catalogue number, or a band size ("500", "1 kb", "10kb")
function ladderHit(l, q) {
  q = (q || '').trim().toLowerCase(); if (!q) return true;
  const m = /^(\d+(?:[.,]\d+)?)\s*(kb|k|bp|nt|kda|da)?$/.exec(q);
  if (m) { let n = parseFloat(m[1].replace(',', '.')); if (m[2] === 'kb' || m[2] === 'k') n *= 1000; if (m[2] === 'da') n /= 1000; if (l.bands.some(b => Math.abs(b[0] - n) < 1e-9)) return true; }
  const hay = (l.name + ' ' + l.maker + ' ' + (l.no || '')).toLowerCase();
  return q.split(/\s+/).every(w => hay.includes(w));
}
// where a band sits on the schematic lane (top = largest)
const lanePos = (l, size) => { const s = l.bands.map(b => b[0]), hi = Math.log10(Math.max.apply(null, s)), lo = Math.log10(Math.min.apply(null, s)), span = Math.max(0.01, hi - lo); return (hi - Math.log10(size)) / span; };
// size an unknown band: log10(size) in a straight line between the two nearest ladder bands, carried on past the end bands.
// One line through all bands would be up to 30 % off on agarose, where long fragments crowd together (Southern 1979). The gel labeller does the same.
function bandFit(pts) {
  const p = pts.filter(q => isFinite(q.d) && q.d >= 0 && q.s > 0); if (p.length < 2) return null;
  const n = p.length, mx = p.reduce((a, q) => a + q.d, 0) / n, ys = p.map(q => Math.log10(q.s)), my = ys.reduce((a, y) => a + y, 0) / n;
  let sxx = 0, sxy = 0; p.forEach((q, i) => { sxx += (q.d - mx) * (q.d - mx); sxy += (q.d - mx) * (ys[i] - my); });
  if (sxx === 0) return null;
  const b = sxy / sxx, a = my - b * mx; let ssr = 0, sst = 0; p.forEach((q, i) => { const e = ys[i] - (a + b * q.d); ssr += e * e; sst += (ys[i] - my) * (ys[i] - my); });
  const dmin = Math.min.apply(null, p.map(q => q.d)), dmax = Math.max.apply(null, p.map(q => q.d));
  const z = p.slice().sort((u, w) => u.d - w.d || w.s - u.s), order = z.every((q, i) => !i || (q.s < z[i - 1].s && q.d > z[i - 1].d));
  const size = d => { let i = 1; while (i < z.length - 1 && z[i].d < d) i++; const u = z[i - 1], w = z[i], t = (d - u.d) / (w.d - u.d); return Math.pow(10, order ? Math.log10(u.s) + (Math.log10(w.s) - Math.log10(u.s)) * t : a + b * d); };
  return { a, b, n, r2: sst === 0 ? 1 : 1 - ssr / sst, dmin, dmax, order, size };
}
const LGUIDE = [
  ['What is this for?', 'Check which bands a ladder should show, compare it with your lane, and work out the size of an unknown band from how far it ran.'],
  ['Is the drawing a real gel?', 'No. The lane is a sketch. Bands are spread by the logarithm of their size across the ladder’s own range. On a real gel the spacing depends on the gel percentage, the buffer and the voltage.'],
  ['What are the bold bands?', 'Reference bands. Makers load them brighter, or in another colour, so you can find your place in the lane at a glance.'],
  ['How do I size an unknown band?', 'Measure how far each ladder band ran from the well, in any unit but the same for every band. Enter at least two, and always the ones on either side of your band, then enter the distance of your unknown band. BenchSide reads log size in a straight line between the two nearest ladder bands. One line through the whole ladder can be 30% off, because long fragments crowd together near the top.'],
  ['Can I add my own ladder?', 'Yes. Tap New ladder, name it, pick DNA, protein or RNA, type the band sizes and tap a size to mark it as a reference band. Your ladders are kept on this device and sync with your other data.'],
  ['Can I trust the sizes?', 'They come from each maker’s product page, but lots differ. Ladders marked as not confirmed could not be checked against the maker’s sheet. Always check the datasheet that came with your lot.']
];
const TOOL_STATE = () => ({ screen: 'list', cat: 'dna', q: '', cur: null, selB: null, dist: {}, unk: {}, pad: null, padTxt: '', padFresh: false, padTitle: '', expOn: false, expTxt: '', padSign: false, ed: null, rev: 0 });
const GUIDE = LGUIDE;
