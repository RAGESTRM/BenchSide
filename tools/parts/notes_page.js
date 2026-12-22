    // ---------- note page ----------
    v.popScrim = false; v.closePops = () => {};
    v.isStyleSheet = sh === 'style'; v.navShow = !(isCount && s.act && !sh);
    Object.assign(v, { blocks: [], barOpen: false, bar: [], typeTiles: [], fmtBtns: [], colBtns: [], lineBtns: [], addEnd: () => {} });
    if (!isCount) return v;
    v.curName = it.name;
    const bl = it.blocks || [], act = s.act, ai = bl.findIndex(b => b.id === act), AB = ai >= 0 ? bl[ai] : null;
    const mut = (f, extra, key) => { const now = Date.now(), co = !!key && s.tkey === key && now - (s.tt || 0) < 1500;
      this.edit(n => { f(n.blocks); }, Object.assign({ undo: co ? s.undo : (s.undo || []).concat([JSON.stringify(bl)]).slice(-60), redo: co ? s.redo : [], tkey: key || null, tt: now }, extra || {})); };
    const where = (afterIdx, blocks, extra) => mut(b => { b.splice.apply(b, [afterIdx + 1, 0].concat(blocks)); }, Object.assign({ act: blocks[blocks.length - 1].id, focusId: blocks[blocks.length - 1].id, focusAt: 'end' }, extra || {}));
    const CPL = { h1: 17, h2: 22, h3: 27, text: 30, todo: 27, bullet: 28, number: 27 }, FS = { h1: 26, h2: 21, h3: 18 }, LISTY = ['todo', 'bullet', 'number'];
    let numc = 0;
    v.blocks = bl.map((b, i) => {
      numc = b.type === 'number' ? numc + 1 : 0;
      const isT = b.type === 'table', fs = FS[b.type] || 17, fw = FS[b.type] ? 700 : 400;
      const dec = [b.under ? 'underline' : '', (b.strike || (b.type === 'todo' && b.done)) ? 'line-through' : ''].join(' ').trim() || 'none';
      const lines = (b.text || '').split('\n').reduce((a, t) => a + Math.max(1, Math.ceil(t.length / (CPL[b.type] || 30))), 0);
      const base = { rowBg: b.id === act ? '#F5F1EA' : 'transparent', isTodo: b.type === 'todo', isBullet: b.type === 'bullet', isNumber: b.type === 'number', num: numc + '.', isTable: isT, isText: !isT,
        done: !!b.done, todoAria: (b.done ? 'Mark not done: ' : 'Mark done: ') + (b.text || 'empty item'), todoBg: b.done ? '#54442C' : '#FFFFFF', todoOp: b.done ? 1 : 0,
        toggle: () => { hap(8); mut(x => { x[i].done = !x[i].done; }); },
        focus: () => { if (s.act !== b.id || s.focusId) this.setState({ act: b.id, focusId: null }); } };
      if (isT) {
        const R = b.rows, C = b.cols, ctl = b.id === act;
        const reshape = (nr, nc, msg) => () => { if (nr < 1 || nc < 1) { hap(30); this.say('A table needs at least one row and one column'); return; } if (nr > T_MAXR || nc > T_MAXC) { hap(30); this.say(nc > T_MAXC ? 'Up to ' + T_MAXC + ' columns' : 'Up to ' + T_MAXR + ' rows'); return; }
          hap(8); mut(x => { const t = x[i], cells = []; for (let r = 0; r < nr; r++) for (let c = 0; c < nc; c++) cells.push(r < t.rows && c < t.cols ? t.cells[r * t.cols + c] : ''); t.rows = nr; t.cols = nc; t.cells = cells; }); };
        return Object.assign(base, { cols: C, ctl, aria: '',
          cells: b.cells.map((txt, k) => ({ v: txt, aria: 'Row ' + (Math.floor(k / C) + 1) + ', column ' + (k % C + 1), focus: base.focus,
            st: 'width:100%;box-sizing:border-box;min-height:48px;border:0;border-right:1.5px solid #C4CDC9;border-bottom:1.5px solid #C4CDC9;padding:0 10px;font:inherit;font-size:16px;color:#16201C;outline:0;background:' + (k < C ? '#DED4C3' : '#FFFFFF') + ';font-weight:' + (k < C ? 700 : 500),
            set: e => { const val = e.target.value; mut(x => { x[i].cells[k] = val; }, {}, 'c' + b.id + k); } })),
          ctls: [['− Column', 'Remove a column', reshape(R, C - 1), C <= 1], ['+ Column', 'Add a column', reshape(R, C + 1), C >= T_MAXC], ['− Row', 'Remove a row', reshape(R - 1, C), R <= 1], ['+ Row', 'Add a row', reshape(R + 1, C), R >= T_MAXR]].map(k => ({ label: k[0], aria: k[1], go: k[2], op: k[3] ? .4 : 1 })) });
      }
      return Object.assign(base, { rows: Math.max(1, lines), ph: bl.length === 1 && !b.text ? 'Write a note…' : b.type[0] === 'h' ? 'Heading' : b.type === 'todo' ? 'To-do' : LISTY.includes(b.type) ? 'List item' : '', text: b.text, aria: BT.find(t => t[0] === b.type)[2] + ' ' + (i + 1),
        af: s.focusId === b.id && !sh ? (s.focusAt || 'end') : '',
        ta: 'flex:1;min-width:0;border:0;outline:0;background:transparent;resize:none;padding:10px 4px;font:inherit;font-size:' + fs + 'px;font-weight:' + fw + ';font-style:' + (b.italic ? 'italic' : 'normal') + ';text-decoration:' + dec + ';color:' + (b.type === 'todo' && b.done ? '#7C8782' : b.color) + ';line-height:1.35;overflow:hidden;box-sizing:border-box;field-sizing:content',
        set: e => { const val = e.target.value;
          if (val.indexOf('\n') < 0) { mut(x => { x[i].text = val; }, {}, 'k' + b.id); return; }
          const parts = val.split('\n'), rest = parts.slice(1), listy = LISTY.includes(b.type);
          if (listy && parts[0] === '' && rest.length === 1 && rest[0] === '') { hap(8); mut(x => { x[i].type = 'text'; x[i].done = false; }, { act: b.id, focusId: b.id, focusAt: 'end' }); return; }
          const nt = listy || b.type === 'text' ? b.type : 'text', news = rest.map(t => mkB(nt, t, { bold: b.bold, italic: b.italic, under: b.under, strike: b.strike, color: b.color }));
          mut(x => { x[i].text = parts[0]; x.splice.apply(x, [i + 1, 0].concat(news)); }, { act: news[news.length - 1].id, focusId: news[news.length - 1].id, focusAt: rest.length === 1 ? 'start' : 'end' }); } });
    });
    v.addEnd = () => { hap(8); where(bl.length - 1, [mkB('text', '')]); };
    // ---------- bottom bar ----------
    v.barOpen = !!AB && !sh;
    const setT = t => () => { hap(8); mut(x => { const b = x[ai]; if (b.type === t) b.type = 'text'; else if (b.type !== 'table') { b.type = t; b.done = false; } }); };
    const tbtn = (aria, path, go, on, op, glyph) => ({ aria, path: path || '', glyph: glyph || '', svgShow: path ? 'block' : 'none', go, on: !!on, line: on ? '#16201C' : 'transparent', bg: on ? '#DED4C3' : 'transparent', op: op == null ? 1 : op });
    v.bar = AB ? [
      tbtn('Undo', 'M9 14L4 9l5-5M4 9h10a6 6 0 0 1 0 12h-3', () => { if (!(s.undo || []).length) { hap(30); return; } hap(8); const prev = JSON.parse(s.undo[s.undo.length - 1]); this.edit(n => { n.blocks = prev; }, { undo: s.undo.slice(0, -1), redo: (s.redo || []).concat([JSON.stringify(bl)]).slice(-60), tkey: null, act: prev.some(b => b.id === act) ? act : null, focusId: null }); }, false, (s.undo || []).length ? 1 : .4),
      tbtn('Redo', 'M15 14l5-5-5-5M20 9H10a6 6 0 0 0 0 12h3', () => { if (!(s.redo || []).length) { hap(30); return; } hap(8); const nx = JSON.parse(s.redo[s.redo.length - 1]); this.edit(n => { n.blocks = nx; }, { redo: s.redo.slice(0, -1), undo: (s.undo || []).concat([JSON.stringify(bl)]).slice(-60), tkey: null, act: nx.some(b => b.id === act) ? act : null, focusId: null }); }, false, (s.redo || []).length ? 1 : .4),
      tbtn('Style, line type and colour', '', () => { hap(8); this.setState({ sheet: 'style', focusId: null }); }, false, 1, 'Aa'),
      tbtn('To-do list', 'M4 5h16v14H4zM8 12l3 3 5-6', setT('todo'), AB.type === 'todo'),
      tbtn('Bulleted list', 'M9 7h11M9 12h11M9 17h11M4.5 7h.01M4.5 12h.01M4.5 17h.01', setT('bullet'), AB.type === 'bullet'),
      tbtn('Insert a table', 'M4 5h16v14H4zM4 10h16M4 14.5h16M9.5 5v14M15 5v14', () => { hap(10); where(ai, [mkB('table', '')]); }, false),
      tbtn('Add a line below', 'M12 5v14M5 12h14', () => { hap(8); where(ai, [mkB('text', '')]); }, false),
      tbtn('Done editing', 'M5 12.5l4.5 4.5L19 7', () => { hap(8); try { const a = this.__host.root.activeElement; if (a && a.blur) a.blur(); } catch (e) {} this.setState({ act: null, focusId: null }); }, false)
    ] : [];
    // ---------- style sheet ----------
    if (AB) {
      const isTbl = AB.type === 'table';
      v.typeTiles = BT.map(t => { const on = AB.type === t[0]; return { glyph: t[1], label: t[2], on, line: on ? '#16201C' : '#C4CDC9', bg: on ? '#DED4C3' : '#FFFFFF', pick: () => { hap(8);
        mut(x => { const b = x[ai]; if (t[0] === 'table') { if (b.type !== 'table') { const txt = b.text; b.type = 'table'; b.rows = 3; b.cols = 3; b.cells = ['', '', '', '', '', '', '', '', '']; b.cells[0] = txt; b.text = ''; b.done = false; } }
          else { if (b.type === 'table') { b.text = b.cells.find(c => c) || ''; delete b.rows; delete b.cols; delete b.cells; } b.type = t[0]; if (t[0] !== 'todo') b.done = false; } }); } }; });
      const F = [['bold', 'B', 'Bold', 'font-weight:800'], ['italic', 'I', 'Italic', 'font-style:italic;font-weight:600'], ['under', 'U', 'Underline', 'text-decoration:underline;font-weight:600'], ['strike', 'S', 'Strike-through', 'text-decoration:line-through;font-weight:600']];
      v.fmtBtns = F.map(f => { const on = !!AB[f[0]]; return { glyph: f[1], label: f[2], on, st: f[3], line: on ? '#16201C' : '#C4CDC9', bg: on ? '#DED4C3' : '#FFFFFF', go: () => { hap(8); mut(x => { x[ai][f[0]] = !x[ai][f[0]]; }); } }; });
      v.colBtns = NCOL.map(c => { const on = AB.color === c[1]; return { name: c[0], hex: c[1], on, ring: on ? '3px solid #16201C' : '2px solid #C4CDC9', go: () => { hap(8); mut(x => { x[ai].color = c[1]; }); } }; });
      v.lineBtns = [
        { label: 'Move up', aria: 'Move this line up', op: ai === 0 ? .4 : 1, line: '#C4CDC9', ink: '#16201C', go: () => { if (ai === 0) { hap(30); return; } hap(8); mut(x => { const t = x[ai]; x[ai] = x[ai - 1]; x[ai - 1] = t; }); } },
        { label: 'Move down', aria: 'Move this line down', op: ai === bl.length - 1 ? .4 : 1, line: '#C4CDC9', ink: '#16201C', go: () => { if (ai === bl.length - 1) { hap(30); return; } hap(8); mut(x => { const t = x[ai]; x[ai] = x[ai + 1]; x[ai + 1] = t; }); } },
        { label: isTbl ? 'Delete table' : 'Delete line', aria: isTbl ? 'Delete this table' : 'Delete this line', op: 1, line: '#C8323C', ink: '#C8323C', go: () => { hap(14); const keep = bl.length > 1; const nxt = keep ? (bl[ai - 1] || bl[ai + 1]).id : null;
          mut(x => { if (x.length > 1) x.splice(ai, 1); else x[0] = mkB('text', ''); }, { sheet: null, act: nxt || bl[0].id, focusId: null }); this.say(isTbl ? 'Table deleted. Undo brings it back' : 'Line deleted. Undo brings it back'); } }
      ];
    }
    return v;
