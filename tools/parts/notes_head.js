// ---------- notes ----------
const NCOL = [['Ink', '#16201C'], ['Green', '#2C7547'], ['Amber', '#B4690E'], ['Rose', '#C2415A'], ['Blue', '#2F7FB0'], ['Plum', '#7A4FA3']];
const BT = [['text', 'Aa', 'Text'], ['h1', 'H1', 'Heading 1'], ['h2', 'H2', 'Heading 2'], ['h3', 'H3', 'Heading 3'], ['todo', '☑', 'To-do'], ['bullet', '•', 'Bullets'], ['number', '1.', 'Numbered'], ['table', '⊞', 'Table']];
const T_MAXC = 5, T_MAXR = 12;
const mkB = (type, text, extra) => Object.assign({ id: nid('b'), type: type || 'text', text: text || '', done: false, bold: false, italic: false, under: false, strike: false, color: '#16201C' },
  type === 'table' ? { rows: 3, cols: 3, cells: ['', '', '', '', '', '', '', '', ''] } : {}, extra || {});
const blank = name => ({ id: nid('n'), kind: 'note', name, folder: null, blocks: [mkB('text', '')], edited: Date.now() });
const example = () => ({ id: nid('n'), kind: 'note', name: 'Western blot, run 3', folder: null, edited: Date.now(), blocks: [
  mkB('h2', 'Transfer'), mkB('text', 'Wet transfer at 100 V for 60 min on ice. Ponceau looked even across the membrane.'),
  mkB('todo', 'Block in 5% milk for 1 h'), mkB('todo', 'Primary antibody overnight at 4 °C'), mkB('todo', 'Wash 3 × 10 min', { done: true }),
  mkB('h3', 'Loading'), mkB('table', '', { rows: 3, cols: 3, cells: ['Lane', 'Sample', 'µg', '1', 'Control', '20', '2', 'Treated', '20'] }),
  mkB('bullet', 'Ladder in lane 1 of the next gel'), mkB('bullet', 'Re-probe for the loading control')] });
const GUIDE = [
  ['What is this tool for?', 'Quick bench notes, checklists and small tables in one place. Each note is a stack of lines, and every line can be text, a heading, a to-do, a bullet, a numbered step or a table.'],
  ['How do I format a line?', 'Tap a line, then use the bar at the bottom. Aa opens the style sheet with the line type, bold, italic, underline, strike-through and colour. Formatting applies to the whole line, not to selected words.'],
  ['How do lines work?', 'Press Enter to start a new line. On a list line, Enter on an empty item turns it back into plain text. Pasting several lines splits them into separate lines.'],
  ['What about mistakes?', 'Undo and redo in the bar bring back typing, formatting, moves and deleted lines or tables, for as long as the note is open.'],
  ['How do tables work?', 'A table goes up to 5 columns and 12 rows. Tap a table to show the buttons that add or remove a row or column. The first row is styled as the header.'],
  ['How do I keep notes organised?', 'Tap the title to rename a note, put notes in folders from the list, and share a note as plain text from the ⋮ menu.']
];
const bPlain = b => { if (b.type === 'table') { const out = []; for (let r = 0; r < b.rows; r++) out.push(b.cells.slice(r * b.cols, (r + 1) * b.cols).join('\t')); return out.join('\n'); }
  return (b.type === 'todo' ? (b.done ? '[x] ' : '[ ] ') : b.type === 'bullet' ? '• ' : '') + b.text; };
const noteText = it => { let n = 0; return (it.blocks || []).map(b => { n = b.type === 'number' ? n + 1 : 0; return (b.type === 'number' ? n + '. ' : '') + bPlain(b); }).join('\n'); };
const noteSnippet = it => { const b = (it.blocks || []).find(x => x.type !== 'table' && (x.text || '').trim()) || (it.blocks || []).find(x => x.type === 'table'); return b ? (b.type === 'table' ? 'Table' : b.text.trim().slice(0, 70)) : 'Empty note'; };
