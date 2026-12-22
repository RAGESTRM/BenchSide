// ---------- amino acids ----------
// [one, three, name, group, formula, free mass, pI, pKa COOH, pKa NH3+, side-chain pKa, Kyte-Doolittle, note]
const AAD = [
  ['A', 'Ala', 'Alanine', 'nonpolar', 'C₃H₇NO₂', 89.0932, 6.01, 2.34, 9.69, null, 1.8, 'The smallest chiral side chain, a single methyl group.'],
  ['G', 'Gly', 'Glycine', 'nonpolar', 'C₂H₅NO₂', 75.0666, 5.97, 2.34, 9.60, null, -0.4, 'No side chain (R = H). Achiral, and it gives a backbone extra flexibility.'],
  ['V', 'Val', 'Valine', 'nonpolar', 'C₅H₁₁NO₂', 117.1463, 5.97, 2.32, 9.62, null, 4.2, 'Isopropyl side chain, branched at the β-carbon.'],
  ['L', 'Leu', 'Leucine', 'nonpolar', 'C₆H₁₃NO₂', 131.1729, 5.98, 2.36, 9.60, null, 3.8, 'Isobutyl side chain. It has the same mass as isoleucine.'],
  ['I', 'Ile', 'Isoleucine', 'nonpolar', 'C₆H₁₃NO₂', 131.1729, 6.02, 2.36, 9.68, null, 4.5, 'Branched side chain with a second chiral centre. Same mass as leucine.'],
  ['M', 'Met', 'Methionine', 'nonpolar', 'C₅H₁₁NO₂S', 149.2113, 5.74, 2.28, 9.21, null, 1.9, 'Thioether side chain. AUG, its codon, is the usual start codon.'],
  ['P', 'Pro', 'Proline', 'nonpolar', 'C₅H₉NO₂', 115.1305, 6.48, 1.99, 10.96, null, -1.6, 'The side chain loops back onto the backbone nitrogen, which fixes the backbone angle.'],
  ['F', 'Phe', 'Phenylalanine', 'aromatic', 'C₉H₁₁NO₂', 165.1891, 5.48, 1.83, 9.13, null, 2.8, 'Phenyl ring. It absorbs only weakly near 257 nm.'],
  ['Y', 'Tyr', 'Tyrosine', 'aromatic', 'C₉H₁₁NO₃', 181.1885, 5.66, 2.20, 9.11, 10.07, -1.3, 'Phenol ring with a hydroxyl group. It can be phosphorylated, and it adds to A280.'],
  ['W', 'Trp', 'Tryptophan', 'aromatic', 'C₁₁H₁₂N₂O₂', 204.2252, 5.89, 2.38, 9.39, null, -0.9, 'Indole ring. The largest contributor to a protein’s absorbance at 280 nm.'],
  ['S', 'Ser', 'Serine', 'polar', 'C₃H₇NO₃', 105.0926, 5.68, 2.21, 9.15, null, -0.8, 'Primary hydroxyl group. A common phosphorylation site.'],
  ['T', 'Thr', 'Threonine', 'polar', 'C₄H₉NO₃', 119.1192, 5.87, 2.11, 9.62, null, -0.7, 'Secondary hydroxyl group and a second chiral centre.'],
  ['C', 'Cys', 'Cysteine', 'polar', 'C₃H₇NO₂S', 121.1582, 5.07, 1.96, 10.28, 8.18, 2.5, 'Thiol group. Pairs of cysteines can form disulfide bonds. Some tables class it as nonpolar.'],
  ['N', 'Asn', 'Asparagine', 'polar', 'C₄H₈N₂O₃', 132.1179, 5.41, 2.02, 8.80, null, -3.5, 'Amide of aspartic acid. Polar and uncharged.'],
  ['Q', 'Gln', 'Glutamine', 'polar', 'C₅H₁₀N₂O₃', 146.1445, 5.65, 2.17, 9.13, null, -3.5, 'Amide of glutamic acid. Polar and uncharged.'],
  ['D', 'Asp', 'Aspartic acid', 'acidic', 'C₄H₇NO₄', 133.1027, 2.77, 1.88, 9.60, 3.65, -3.5, 'Carboxylate side chain. It carries a negative charge at neutral pH.'],
  ['E', 'Glu', 'Glutamic acid', 'acidic', 'C₅H₉NO₄', 147.1293, 3.22, 2.19, 9.67, 4.25, -3.5, 'Carboxylate side chain, one carbon longer than Asp. Negative at neutral pH.'],
  ['K', 'Lys', 'Lysine', 'basic', 'C₆H₁₄N₂O₂', 146.1876, 9.74, 2.18, 8.95, 10.53, -3.9, 'Primary amine on a four-carbon chain. Positive at neutral pH.'],
  ['R', 'Arg', 'Arginine', 'basic', 'C₆H₁₄N₄O₂', 174.2010, 10.76, 2.17, 9.04, 12.48, -4.5, 'Guanidinium group. Positive across nearly all physiological pH.'],
  ['H', 'His', 'Histidine', 'basic', 'C₆H₉N₃O₂', 155.1546, 7.59, 1.82, 9.17, 6.00, -3.2, 'Imidazole ring with a side-chain pKa near 6, so it is mostly neutral at pH 7.4. Often found in active sites and His-tags.']
];
const E280 = { W: [5500, 'Trp'], Y: [1490, 'Tyr'], C: [125, 'cystine (a disulfide pair)'] };
const GRP = [
  { id: 'nonpolar', title: 'Nonpolar, aliphatic', bg: '#F3E3A6', ink: '#6A5410' },
  { id: 'aromatic', title: 'Aromatic', bg: '#DCCDF0', ink: '#5E3A80' },
  { id: 'polar', title: 'Polar, uncharged', bg: '#BFDCF0', ink: '#1F5F86' },
  { id: 'acidic', title: 'Acidic side chain', bg: '#F6C2C6', ink: '#8E1F27' },
  { id: 'basic', title: 'Basic side chain', bg: '#BFE3CB', ink: '#1F6A3E' }
];
const KEYW = { C: 'sulfur thiol disulfide', M: 'sulfur thioether start', Y: 'hydroxyl phenol', S: 'hydroxyl', T: 'hydroxyl', N: 'amide', Q: 'amide', D: 'charged negative', E: 'charged negative', K: 'charged positive', R: 'charged positive', H: 'charged imidazole partly', G: 'smallest achiral', P: 'cyclic', W: 'indole', F: 'phenyl' };
// codons from the standard genetic code (NCBI table 1), DNA letters
const CODE = 'FFLLSSSSYY**CC*WLLLLPPPPHHQQRRRRIIIMTTTTNNKKSSRRVVVVAAAADDEEGGGG', BASES = 'TCAG';
const codonsOf = a => { const out = []; for (let i = 0; i < 64; i++) if (CODE[i] === a) out.push(BASES[i >> 4] + BASES[(i >> 2) & 3] + BASES[i & 3]); return out; };
const GUIDE = [
  ['What is this tool for?', 'An offline reference for the 20 standard amino acids: names, one- and three-letter codes, groups, masses, pI and pKa values, hydropathy, codons and a skeletal drawing of each.'],
  ['How do I find one?', 'Type a name, a code, or a property such as aromatic, sulfur, charged, hydroxyl or amide. Matching groups open by themselves. Tap a group title to fold or unfold it.'],
  ['What is residue mass?', 'The free amino acid mass minus 18.02 (one water). It is the mass an amino acid adds to a chain, so add up residue masses and then add 18.02 once for the whole peptide.'],
  ['Why is histidine under Basic?', 'Its side chain has a pKa near 6, so it is mostly neutral at pH 7.4 and only partly positive. It sits with the basic residues because it can take a proton, but it is not charged in the way Lys and Arg are. Tyr is listed with the aromatics.'],
  ['Where do the numbers come from?', 'Masses are the average free amino acid values. pI and pKa values are textbook (Lehninger) values. Hydropathy is Kyte–Doolittle. ε₂₈₀ is from Pace et al. (1995), per residue. pKa values shift inside folded proteins.'],
  ['What do the drawings show?', 'The neutral L-amino acid as a skeletal formula. The charge on a real molecule depends on pH.']
];
function TOOL_STATE() { return { q: '', closed: {}, aa: null }; }
