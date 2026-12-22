// ---------- counters ----------
const TCOLS = [['#DCCDF0', 'Lilac'], ['#E3F0A6', 'Lime'], ['#BFDCF0', 'Sky'], ['#F6D3BE', 'Peach'], ['#F2C7D8', 'Rose'], ['#F3E3A6', 'Butter'], ['#BFE3CB', 'Mint'], ['#DEE4EC', 'Slate']];
const INKC = 'rgb(22,32,28)', SOFTC = 'rgb(61,73,68)';
const beep = () => { try { const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return; const c = new AC(), o = c.createOscillator(), g = c.createGain(); o.frequency.value = 880; g.gain.value = 0.08; o.connect(g); g.connect(c.destination); o.start(); o.stop(c.currentTime + 0.2); setTimeout(() => { try { c.close(); } catch (e) {} }, 500); } catch (e) {} };
const mkC = (label, col) => ({ id: nid('k'), label, col, n: 0 });
const blank = (name, ctype) => ({ id: nid('ct'), kind: 'counter', name, folder: null, ctype: ctype || 'multi', limit: 0, hist: [], edited: Date.now(),
  counters: ctype === 'normal' ? [mkC('Count', 0)] : [mkC('Counter 1', 0), mkC('Counter 2', 1)] });
const example = () => { const b = blank('Multi counter · 3', 'multi'); b.counters = [mkC('Counter 1', 0), mkC('Counter 2', 1), mkC('Counter 3', 2)]; return b; };
const sumN = it => it.counters.reduce((a, c) => a + c.n, 0);
// a 6-column grid: the last row stretches to fill, so odd counts never leave a grey hole
const spans = (n, cols) => { const out = [], rem = n % cols, full = n - rem; for (let i = 0; i < n; i++) out.push(i < full || rem === 0 ? 6 / cols : 6 / rem); return out; };
const GUIDE = [
  ['What is this tool for?', 'Tally anything you count by hand: colonies, phenotypes, microscope fields, embryos. One big counter, or several colour-coded ones that keep a running total.'],
  ['Normal or Multi?', 'A normal counter is one huge tap target. A multi counter gives 2 to 12 tiles, each with its own name, colour, count and share of the total.'],
  ['What does “Stop at a total” do?', 'Set a total (say 100) and BenchSide beeps, buzzes and stops adding once the tiles add up to it. Undo, or raise the total in Edit counters, to carry on.'],
  ['How does Focus mode work?', 'Focus mode hides everything except the tiles, so you can count without looking down. Drag the knob at the bottom all the way right to leave.'],
  ['Which counter should I use?', 'Use Cell counter for hemocytometer squares, Blood cell counter for smear differentials, and this one for everything else you tally.']
];
