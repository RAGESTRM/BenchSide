const Ln = (x1, y1, x2, y2) => ({ x1: +x1.toFixed(1), y1: +y1.toFixed(1), x2: +x2.toFixed(1), y2: +y2.toFixed(1) });
const Dbl = (x1, y1, x2, y2, o = 1.7) => {
  const dx = x2 - x1, dy = y2 - y1, len = Math.hypot(dx, dy) || 1;
  const nx = -dy / len * o, ny = dx / len * o;
  return [Ln(x1 + nx, y1 + ny, x2 + nx, y2 + ny), Ln(x1 - nx, y1 - ny, x2 - nx, y2 - ny)];
};
const Wedge = (x1, y1, x2, y2, hw = 2.7) => {
  const dx = x2 - x1, dy = y2 - y1, len = Math.hypot(dx, dy) || 1;
  const nx = -dy / len * hw, ny = dx / len * hw;
  return `${x1.toFixed(1)},${y1.toFixed(1)} ${(x2 + nx).toFixed(1)},${(y2 + ny).toFixed(1)} ${(x2 - nx).toFixed(1)},${(y2 - ny).toFixed(1)}`;
};
const Dash = (x1, y1, x2, y2, cnt = 4, hw = 2.5) => {
  const dx = x2 - x1, dy = y2 - y1, len = Math.hypot(dx, dy) || 1;
  const nx = -dy / len, ny = dx / len, out = [];
  for (let i = 1; i <= cnt; i++) {
    const f = i / cnt, cx = x1 + dx * f, cy = y1 + dy * f, r = hw * f;
    out.push(Ln(cx - nx * r, cy - ny * r, cx + nx * r, cy + ny * r));
  }
  return out;
};
const Tx = (x, y, t, a = 'middle') => ({ x: +x.toFixed(1), y: +y.toFixed(1), t, a });
const BB = (ax = 118, ay = 48) => {
  const cx = ax + 14, cy = ay - 8;
  return {
    lines: Dbl(cx, cy - 2, cx, cy - 15).concat([Ln(ax, ay, cx, cy), Ln(cx, cy, cx + 11, cy + 6.5)]),
    polys: [Wedge(ax, ay, ax, ay + 13, 2.7)],
    labels: [Tx(cx, cy - 19, 'O'), Tx(cx + 13, cy + 10.5, 'OH', 'start'), Tx(ax, ay + 24, 'NH₂')]
  };
};
const withBB = (tx, extraL = [], extraP = [], extraT = [], ax = 118, ay = 48) => {
  const b = BB(ax, ay);
  return { tx, lines: b.lines.concat(extraL), polys: b.polys.concat(extraP), labels: b.labels.concat(extraT) };
};
const PHE_RING = [
  Ln(90, 48, 83, 35.9), Ln(83, 35.9, 69, 35.9), Ln(69, 35.9, 62, 48),
  Ln(62, 48, 69, 60.1), Ln(69, 60.1, 83, 60.1), Ln(83, 60.1, 90, 48),
  Ln(86.6, 48, 81.3, 38.8), Ln(70.7, 38.8, 65.4, 48), Ln(70.7, 57.2, 81.3, 57.2)
];

const STRUCT_SRC = [
  { g: 'basic', name: 'Arginine', c3: 'Arg', c1: 'R', formula: 'C₆H₁₄N₄O₂', mw: '174.20',
    s: withBB(-3, [Ln(118,48,104,40), Ln(104,40,90,48), Ln(90,48,76,40), Ln(76,40,67,45), Ln(57,45,48,40), Ln(48,40,36,47)].concat(Dbl(48,40,48,26)), [], [Tx(62,51,'N'), Tx(62,64.5,'H'), Tx(48,22,'NH'), Tx(34,51,'H₂N','end')]),
    note: 'Guanidinium side chain; positively charged at neutral pH.' },
  { g: 'basic', name: 'Histidine', c3: 'His', c1: 'H', formula: 'C₆H₉N₃O₂', mw: '155.15',
    s: withBB(-27, [Ln(118,48,104,40), Ln(104,40,90,48), Ln(90,48,84.5,40), Ln(76,36.8,66,40), Ln(66,40,66,51), Ln(71,57.6,81,61), Ln(81,61,90,48), Ln(86.5,48.3,79.8,57.5), Ln(76,39.8,69.5,42)], [], [Tx(81,39,'N'), Tx(66,60,'N'), Tx(66,70,'H')]),
    note: 'Imidazole ring; pKa near neutral pH, common in active sites and His-tags.' },
  { g: 'basic', name: 'Lysine', c3: 'Lys', c1: 'K', formula: 'C₆H₁₄N₂O₂', mw: '146.19',
    s: withBB(-10, [Ln(118,48,104,40), Ln(104,40,90,48), Ln(90,48,76,40), Ln(76,40,62,48), Ln(62,48,50,41)], [], [Tx(48,44,'H₂N','end')]),
    note: 'Primary ε-amine side chain; positively charged at neutral pH.' },
  { g: 'acidic', name: 'Aspartic acid', c3: 'Asp', c1: 'D', formula: 'C₄H₇NO₄', mw: '133.10',
    s: withBB(-26, [Ln(118,48,104,40), Ln(104,40,90,48), Ln(90,48,78,41)].concat(Dbl(90,48,90,62)), [], [Tx(90,72,'O'), Tx(76,44,'HO','end')]),
    note: 'β-Carboxyl side chain; negatively charged (aspartate) at neutral pH.' },
  { g: 'acidic', name: 'Glutamic acid', c3: 'Glu', c1: 'E', formula: 'C₅H₉NO₄', mw: '147.13',
    s: withBB(-19, [Ln(118,48,104,40), Ln(104,40,90,48), Ln(90,48,76,40), Ln(76,40,64,47)].concat(Dbl(76,40,76,26)), [], [Tx(76,22,'O'), Tx(62,51,'HO','end')]),
    note: 'γ-Carboxyl side chain; negatively charged (glutamate) at neutral pH.' },
  { g: 'polar', name: 'Serine', c3: 'Ser', c1: 'S', formula: 'C₃H₇NO₃', mw: '105.09',
    s: withBB(-33, [Ln(118,48,104,40), Ln(104,40,92,47)], [], [Tx(90,51,'HO','end')]),
    note: 'Primary hydroxyl side chain; polar and a common phosphorylation site.' },
  { g: 'polar', name: 'Threonine', c3: 'Thr', c1: 'T', formula: 'C₄H₉NO₃', mw: '119.12',
    s: withBB(-31, [Ln(118,48,104,40), Ln(104,40,92,47)], [Wedge(104,40,104,26,2.5)], [Tx(104,22,'OH'), Tx(90,51,'H₃C','end')]),
    note: 'Secondary hydroxyl side chain with a second chiral centre (2S,3R).' },
  { g: 'polar', name: 'Asparagine', c3: 'Asn', c1: 'N', formula: 'C₄H₈N₂O₃', mw: '132.12',
    s: withBB(-24, [Ln(118,48,104,40), Ln(104,40,90,48), Ln(90,48,78,41)].concat(Dbl(90,48,90,62)), [], [Tx(90,72,'O'), Tx(76,44,'H₂N','end')]),
    note: 'Amide derivative of aspartic acid; polar and uncharged.' },
  { g: 'polar', name: 'Glutamine', c3: 'Gln', c1: 'Q', formula: 'C₅H₁₀N₂O₃', mw: '146.15',
    s: withBB(-17, [Ln(118,48,104,40), Ln(104,40,90,48), Ln(90,48,76,40), Ln(76,40,64,47)].concat(Dbl(76,40,76,26)), [], [Tx(76,22,'O'), Tx(62,51,'H₂N','end')]),
    note: 'Amide derivative of glutamic acid; common media supplement.' },
  { g: 'special', name: 'Cysteine', c3: 'Cys', c1: 'C', formula: 'C₃H₇NO₂S', mw: '121.16',
    s: withBB(-34, [Ln(118,48,104,40), Ln(104,40,92,47)], [], [Tx(90,51,'HS','end')]),
    note: 'Thiol side chain; can form disulfide bonds between pairs of cysteines.' },
  { g: 'special', name: 'Glycine', c3: 'Gly', c1: 'G', formula: 'C₂H₅NO₂', mw: '75.07',
    s: { tx: -24, lines: Dbl(118,38,118,25).concat([Ln(104,48,118,40), Ln(118,40,129,46.5), Ln(104,48,92,41)]), polys: [], labels: [Tx(118,21,'O'), Tx(131,50.5,'OH','start'), Tx(90,44,'H₂N','end')] },
    note: 'No side chain (R = H); achiral and gives backbones extra flexibility.' },
  { g: 'special', name: 'Proline', c3: 'Pro', c1: 'P', formula: 'C₅H₉NO₂', mw: '115.13',
    s: { tx: -40, lines: Dbl(130,36,130,23).concat([Ln(116,46,130,38), Ln(130,38,141,44.5), Ln(116,46,111,31), Ln(111,31,95,31), Ln(95,31,90,46), Ln(90,46,98,53)]), polys: [Wedge(116,46,108,53,2.3)], labels: [Tx(130,19,'O'), Tx(143,48.5,'OH','start'), Tx(103,60,'N'), Tx(103,71,'H')] },
    note: 'Cyclic pyrrolidine ring locks the backbone angle; secondary amine.' },
  { g: 'hydrophobic', name: 'Alanine', c3: 'Ala', c1: 'A', formula: 'C₃H₇NO₂', mw: '89.09',
    s: withBB(-38, [Ln(118,48,106,41)], [], [Tx(104,44,'H₃C','end')]),
    note: 'Small methyl side chain; simple nonpolar residue.' },
  { g: 'hydrophobic', name: 'Valine', c3: 'Val', c1: 'V', formula: 'C₅H₁₁NO₂', mw: '117.15',
    s: withBB(-31, [Ln(118,48,104,40), Ln(104,40,104,26), Ln(104,40,92,47)], [], [Tx(104,22,'CH₃'), Tx(90,51,'H₃C','end')]),
    note: 'Branched β-carbon isopropyl side chain; hydrophobic.' },
  { g: 'hydrophobic', name: 'Isoleucine', c3: 'Ile', c1: 'I', formula: 'C₆H₁₃NO₂', mw: '131.17',
    s: withBB(-24, [Ln(118,48,104,40), Ln(104,40,90,48), Ln(90,48,78,41)].concat(Dash(104,40,104,26,4,2.5)), [], [Tx(104,22,'CH₃'), Tx(76,44,'H₃C','end')]),
    note: 'Branched sec-butyl side chain with a second chiral centre (2S,3S).' },
  { g: 'hydrophobic', name: 'Leucine', c3: 'Leu', c1: 'L', formula: 'C₆H₁₃NO₂', mw: '131.17',
    s: withBB(-24, [Ln(118,48,104,40), Ln(104,40,90,48), Ln(90,48,90,62), Ln(90,48,78,41)], [], [Tx(90,72,'CH₃'), Tx(76,44,'H₃C','end')]),
    note: 'Isobutyl side chain; isomer of isoleucine with the same molar mass.' },
  { g: 'hydrophobic', name: 'Methionine', c3: 'Met', c1: 'M', formula: 'C₅H₁₁NO₂S', mw: '149.21',
    s: withBB(-16, [Ln(118,48,104,40), Ln(104,40,90,48), Ln(90,48,81,43), Ln(71,43,62,48)], [], [Tx(76,44,'S'), Tx(60,51,'H₃C','end')]),
    note: 'Thioether side chain; encoded by the standard start codon (AUG).' },
  { g: 'hydrophobic', name: 'Phenylalanine', c3: 'Phe', c1: 'F', formula: 'C₉H₁₁NO₂', mw: '165.19',
    s: withBB(-27, [Ln(118,48,104,40), Ln(104,40,90,48)].concat(PHE_RING), [], []),
    note: 'Aromatic phenyl ring; hydrophobic and absorbs weakly at 257 nm.' },
  { g: 'hydrophobic', name: 'Tyrosine', c3: 'Tyr', c1: 'Y', formula: 'C₉H₁₁NO₃', mw: '181.19',
    s: withBB(-12, [Ln(118,48,104,40), Ln(104,40,90,48), Ln(62,48,49,48)].concat(PHE_RING), [], [Tx(47,52,'HO','end')]),
    note: 'Aromatic phenol ring; absorbs near 275 nm and can be phosphorylated.' },
  { g: 'hydrophobic', name: 'Tryptophan', c3: 'Trp', c1: 'W', formula: 'C₁₁H₁₂N₂O₂', mw: '204.23',
    s: withBB(-9, [
      Ln(106,42,92,32), Ln(92,32,74,36.7),
      Ln(60.7,41,48.6,34), Ln(48.6,34,36.5,41), Ln(36.5,41,36.5,55),
      Ln(36.5,55,48.6,62), Ln(48.6,62,60.7,55), Ln(60.7,55,60.7,41),
      Ln(48.6,37.4,39.5,42.7), Ln(39.5,53.3,48.6,58.6), Ln(57.7,42.7,57.7,53.3),
      Ln(60.7,41,74,36.7), Ln(74,36.7,82.2,48), Ln(82.2,48,77.5,54.5), Ln(60.7,55,69,57.7),
      Ln(72.8,40,78.6,48)
    ], [], [Tx(74,62.5,'N'), Tx(74,75.5,'H')], 106, 42),
    note: 'Aromatic indole ring; strongest contributor to protein A280 absorbance.' }
];


const STRUCT = {}; STRUCT_SRC.forEach(a => { STRUCT[a.c1] = a.s; });
