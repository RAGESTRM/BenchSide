    this.wheelDefs = {};
    // ---------- new-protocol sheet ----------
    v.newDesc = s.newDesc; v.setNewDesc = e => this.setState({ newDesc: e.target.value });
    v.newCols = SCOL.map((c, i) => ({ aria: c[0] + (s.newCol === i ? ', chosen' : ''), on: s.newCol === i, bw: s.newCol === i ? 3 : 2, bg: c[1], op: s.newCol === i ? 1 : 0, pick: () => { hap(8); this.setState({ newCol: i }); } }));
    v.createNew = () => { const pr = blankProto(s.newName.trim() || 'Protocol ' + (s.items.length + s.trash.length + 1)); pr.desc = s.newDesc.trim(); pr.col = s.newCol; pr.folder = s.folder;
      if (APP()) APP().put(pr); hap(14); this.go('count', { items: [pr].concat(s.items), cur: pr.id, sheet: null, pmode: 'edit', descOpen: false }); };
    if (!isCount) return v;

    // ---------- protocol ----------
    const p = it, nodes = p.nodes, seqAll = nodes.filter(n => n.kind === 'step'), pm = s.pmode || 'edit', ns = p.samples || 1;
    const col = n => SCOL[(n.col || 0) % SCOL.length];
    const stepNo = {}; seqAll.forEach((n, i) => { stepNo[n.id] = i + 1; });
    const editItem = (sid, iid, f) => this.edit(m => { const t = m.nodes.find(y => y.id === sid); const y = t && t.items.find(z => z.id === iid); if (y) f(y); });
    const pushItem = (sid, x, msg) => { this.edit(m => { const t = m.nodes.find(y => y.id === sid); t.items.push(x); t.open = true; }, { sheet: null }); hap(14); if (msg) this.say(msg); };
    const openLink = (L, item, id) => { hap(8); if (APP() && APP().openTool) { APP().openTool(L.id, item || null, null, id || null); return; } this.say('Opens ' + (item ? '“' + item + '” in ' : '') + L.name); };
    v.curName = p.name;
    v.isEdit = pm === 'edit'; v.isReorder = pm === 'reorder'; v.isRun = pm === 'run'; v.isDone = pm === 'done';
    v.toastPos = s.sheet ? 'top:88px' : 'bottom:178px';

    // description + materials
    v.desc = p.desc; v.descOpen = s.descOpen; v.descRot = s.descOpen ? 180 : 0;
    v.descLabel = p.desc ? p.desc.slice(0, 40) + (p.desc.length > 40 ? '…' : '') : 'Add a description';
    v.toggleDesc = () => { hap(6); this.setState({ descOpen: !s.descOpen }); };
    v.setDesc = e => this.edit(n => { n.desc = e.target.value; });
    const md = p.mats.filter(m => m.done).length;
    v.matsSub = p.mats.length ? md + ' of ' + p.mats.length + ' ready' : 'Nothing listed yet';
    v.hasMats = p.mats.length > 0;
    v.openMats = () => { hap(8); this.setState({ sheet: 'mats' }); };
    v.isMatsSheet = sh === 'mats';
    v.mats = p.mats.map((m, i) => { const nm = m.t || 'material ' + (i + 1);
      return { t: m.t, done: m.done, aria: (m.done ? 'Untick ' : 'Tick ') + nm, fieldAria: 'Material ' + (i + 1), delAria: 'Remove ' + nm,
        box: m.done ? '#C2415A' : '#FFFFFF', border: m.done ? '#8A2740' : '#16201C', op: m.done ? 1 : 0, strike: m.done ? 'line-through' : 'none',
        toggle: () => { hap(m.done ? 8 : 12); this.edit(n => { const x = n.mats.find(y => y.id === m.id); x.done = !x.done; }); },
        set: e => this.edit(n => { n.mats.find(y => y.id === m.id).t = e.target.value; }),
        del: () => { hap(12); this.edit(n => { n.mats = n.mats.filter(y => y.id !== m.id); }); this.say('Removed'); } }; });
    v.addMat = () => { hap(8); this.edit(n => { n.mats.push({ id: nid('m'), t: '', done: false }); }); };

    // ---------- step / group sheet ----------
    const openNode = nf => { hap(8); let name = '', desc = '', c = seqAll.length % SCOL.length;
      if (nf.mode === 'edit') { const n = nodes.find(y => y.id === nf.id); nf = Object.assign({}, nf, { kind: n.kind }); name = n.name; desc = n.desc; c = n.col || 0; }
      this.setState({ sheet: 'node', nodeFor: nf, nodeName: name, nodeDesc: desc, nodeCol: c, stepMenu: null }); };
    const askDel = id => { const n = nodes.find(y => y.id === id); if (!n) return; const kids = nodes.filter(y => y.parent === id), g = n.kind === 'group';
      this.ask(g ? 'Delete this group?' : 'Delete this step?', '“' + n.name + '”' + (g && kids.length ? ' and its ' + kids.length + (kids.length === 1 ? ' step are' : ' steps are') : ' is') + ' removed from the protocol.', 'Delete',
        () => { this.edit(m => { m.nodes = m.nodes.filter(y => y.id !== id && y.parent !== id); }, { sheet: null, nodeFor: null, stepMenu: null }); hap(20); this.say(g ? 'Group deleted' : 'Step deleted'); }); };
    v.isNodeSheet = sh === 'node';
    if (sh === 'node' && s.nodeFor) {
      const nf = s.nodeFor, isStep = nf.kind === 'step', isNew = nf.mode === 'new', word = isStep ? 'step' : 'group', ngr = nodes.filter(g => g.kind === 'group').length;
      v.sheetTitle = (isNew ? 'New ' : 'Edit ') + word + (isNew && nf.parent ? ' in “' + ((nodes.find(g => g.id === nf.parent) || {}).name || '') + '”' : '');
      v.nodeName = s.nodeName; v.nodeDesc = s.nodeDesc; v.nodeDescRows = Math.max(2, (s.nodeDesc || '').split('\n').reduce((a, l) => a + Math.max(1, Math.ceil(l.length / 33)), 0)); v.nodeNameAria = isStep ? 'Step name' : 'Group name'; v.nodeDescAria = isStep ? 'Step description' : 'Group description';
      v.nodeDescPh = isStep ? 'What happens in this step?' : 'What do these steps have in common?';
      v.setNodeName = e => this.setState({ nodeName: e.target.value }); v.setNodeDesc = e => this.setState({ nodeDesc: e.target.value });
      v.nodeIsStep = isStep;
      v.nodeCols = SCOL.map((c, i) => ({ aria: c[0] + (s.nodeCol === i ? ', chosen' : ''), on: s.nodeCol === i, bw: s.nodeCol === i ? 3 : 2, bg: c[1], op: s.nodeCol === i ? 1 : 0, pick: () => { hap(8); this.setState({ nodeCol: i }); } }));
      v.nodeBtn = isNew ? 'Add ' + word : 'Save'; v.nodeCanDel = !isNew; v.nodeDelLabel = 'Delete ' + word;
      v.saveNode = () => { const nm = s.nodeName.trim() || (isStep ? 'Step ' + (seqAll.length + (isNew ? 1 : 0)) : 'Group ' + (ngr + (isNew ? 1 : 0)));
        this.edit(m => {
          if (isNew) { const n = isStep ? mkStep(nm, s.nodeCol) : mkGroup(nm); n.desc = s.nodeDesc.trim(); n.parent = nf.parent || null; m.nodes.push(n);
            if (n.parent) m.nodes.find(g => g.id === n.parent).open = true; m.nodes = pF(pS(m.nodes)); }
          else { const n = m.nodes.find(y => y.id === nf.id); n.name = nm; n.desc = s.nodeDesc; if (isStep) n.col = s.nodeCol; }
        }, { sheet: null, nodeFor: null });
        hap(14); this.say(isNew ? (isStep ? 'Step added' : 'Group added') : 'Saved'); };
      v.delNode = () => askDel(nf.id);
    }

    // ---------- edit mode: the step tree ----------
    const openTimer = (sid, x) => { hap(8); const t = Math.round((x ? x.ms : 300000) / 1000);
      this.setState({ sheet: 'timer', timerFor: { sid, iid: x ? x.id : null }, tName: x ? x.label : '', tH: Math.floor(t / 3600), tM: Math.floor(t % 3600 / 60), tS: t % 60 }); };
    const iv = (n, x) => {
      const K = KINDS[x.k] || KINDS.timer, tint = col(n)[1], kl = K.label.toLowerCase();
      const o = { isTimer: x.k === 'timer', isWatch: x.k === 'watch', isTable: x.k === 'table', isTodo: x.k === 'todo', isSamples: x.k === 'samples', isLink: x.k === 'link', tint, delAria: 'Remove ' + kl + ' from ' + n.name,
        del: () => { const go = () => { this.edit(m => { const t = m.nodes.find(y => y.id === n.id); t.items = t.items.filter(y => y.id !== x.id); }); hap(12); this.say(K.label + ' removed'); };
          const typed = (x.k === 'table' && x.cells.some((c, ci) => ci >= x.c && c)) || (x.k === 'todo' && x.rows.some(r => r.t));
          if (typed) this.ask('Remove this ' + kl + '?', 'What you typed in it goes too.', 'Remove', go); else go(); } };
      if (x.k === 'timer') Object.assign(o, { label: x.label || 'Timer', sub: 'Timer · tap to change', time: fmtMs(x.ms), aria: 'Timer ' + (x.label || '') + ', ' + fmtLong(x.ms) + '. Change', edit: () => openTimer(n.id, x) });
      if (x.k === 'watch') Object.assign(o, { label: x.label, aria: 'Stopwatch name', setLabel: e => editItem(n.id, x.id, y => { y.label = e.target.value; }) });
      if (x.k === 'table') Object.assign(o, { sub: 'Table · ' + x.r + ' × ' + x.c, c: x.c, cells: x.cells.map((cv, ci) => ({ v: cv, fw: ci < x.c ? 700 : 500, bg: ci < x.c ? tint : '#FFFFFF',
        aria: (ci < x.c ? 'Header, column ' : 'Row ' + Math.floor(ci / x.c) + ', column ') + (ci % x.c + 1), set: e => editItem(n.id, x.id, y => { y.cells[ci] = e.target.value; }) })) });
      if (x.k === 'todo') Object.assign(o, { sub: 'To-do · ' + x.rows.length + (x.rows.length === 1 ? ' item' : ' items'),
        rows: x.rows.map((r, ri) => ({ t: r.t, box: '#FFFFFF', op: 0, aria: 'To-do ' + (ri + 1), delAria: 'Remove to-do ' + (ri + 1),
          set: e => editItem(n.id, x.id, y => { y.rows.find(z => z.id === r.id).t = e.target.value; }),
          del: () => { hap(10); editItem(n.id, x.id, y => { y.rows = y.rows.filter(z => z.id !== r.id); }); } })),
        addRow: () => { hap(8); editItem(n.id, x.id, y => { y.rows.push({ id: nid('t'), t: '', done: false }); }); } });
      if (x.k === 'samples') Object.assign(o, { sub: 'One tick per sample in the run (' + ns + (ns === 1 ? ' sample' : ' samples') + ')' });
      if (x.k === 'link') { const L = LTOOLS.find(t => t.id === x.tool) || LTOOLS[0];
        const nm = linkNm(x), inf = linkIn(x); Object.assign(o, { label: nm || L.name, sub: nm ? L.name + (inf ? ' · ' + inf : ' · saved item') : 'Opens ' + L.name, icon: L.icon, hue: L.hue, tint: L.tint, aria: 'Open ' + (nm || L.name), open: () => openLink(L, x.item, x.itemId) }); }
      return o;
    };
    const openMenu = (e, id) => { this.grab(e); hap(10); let y = 220;
      try { const b = e.target.closest('button'), root = b.closest('main').parentElement, rr = root.getBoundingClientRect(), k = rr.height / 844 || 1; y = (b.getBoundingClientRect().bottom - rr.top) / k + 6; } catch (er) { /* keep the default */ }
      this.setState({ stepMenu: id, menuY: Math.round(y), kebab: false, menuFor: null }); };
    const sv = n => { const open = n.open !== false;
      return { isStep: true, isGroup: false, name: n.name, no: stepNo[n.id], bg: col(n)[1], open, rot: open ? 180 : 0, foldAria: (open ? 'Collapse ' : 'Expand ') + n.name,
        desc: n.desc, descRows: Math.max(1, (n.desc || '').split('\n').reduce((a, l) => a + Math.max(1, Math.ceil(l.length / 33)), 0)), descAria: 'Description of ' + n.name, setDesc: e => this.edit(m => { m.nodes.find(y => y.id === n.id).desc = e.target.value; }),
        toggle: () => { hap(6); this.edit(m => { const y = m.nodes.find(z => z.id === n.id); y.open = !open; }); },
        rename: () => openNode({ mode: 'edit', id: n.id }), more: e => openMenu(e, n.id), moreAria: 'Options for ' + n.name,
        add: () => { hap(8); this.setState({ sheet: 'add', addFor: n.id }); }, items: n.items.map(x => iv(n, x)) }; };
    const tr = pS(nodes), ngroups = nodes.length - seqAll.length;
    v.tree = tr.top.map(n => { if (n.kind !== 'group') return sv(n);
      const kids = tr.kids[n.id] || [], open = n.open !== false;
      return { isGroup: true, isStep: false, name: n.name, open, rot: open ? 180 : 0, foldAria: (open ? 'Collapse group ' : 'Expand group ') + n.name, sub: kids.length + (kids.length === 1 ? ' step' : ' steps'),
        toggle: () => { hap(6); this.edit(m => { const y = m.nodes.find(z => z.id === n.id); y.open = !open; }); },
        rename: () => openNode({ mode: 'edit', id: n.id }), more: e => openMenu(e, n.id), moreAria: 'Options for group ' + n.name,
        kids: kids.map(sv), addStep: () => openNode({ mode: 'new', kind: 'step', parent: n.id }) }; });
    v.stepCount = seqAll.length + (seqAll.length === 1 ? ' step' : ' steps'); v.groupCount = ngroups + (ngroups === 1 ? ' group' : ' groups');
    v.noSteps = !nodes.length; v.hasSteps = seqAll.length > 0;
    v.addStep = () => openNode({ mode: 'new', kind: 'step', parent: null });
    v.addGroup = () => openNode({ mode: 'new', kind: 'group', parent: null });

    // per-step / per-group ⋮ menu (drawn in the shared popover)
    if (s.stepMenu) { const n = nodes.find(y => y.id === s.stepMenu);
      if (n) { const close = { stepMenu: null }, mi = (label, icon, go, color) => ({ label, icon, color: color || '#16201C', go });
        const mv = d => moveN(nodes, n.id, d) ? () => { hap(10); this.edit(m => { m.nodes = moveN(m.nodes, n.id, d); }, close); this.say(d < 0 ? 'Moved up' : 'Moved down'); } : null;
        const up = mv(-1), dn = mv(1);
        v.menu = (n.kind === 'group' ? [
          mi('Edit group', IC.pen, () => openNode({ mode: 'edit', id: n.id })),
          mi('Add step here', PIC.add, () => openNode({ mode: 'new', kind: 'step', parent: n.id })),
          up && mi('Move up', PIC.up, up), dn && mi('Move down', PIC.down, dn),
          mi('Ungroup', PIC.ungroup, () => { hap(12); this.edit(m => { m.nodes = m.nodes.filter(y => y.id !== n.id).map(y => y.parent === n.id ? Object.assign({}, y, { parent: null }) : y); }, close); this.say('Ungrouped'); }),
          mi('Delete group', IC.del, () => { this.setState(close); askDel(n.id); }, '#C8323C')
        ] : [
          mi('Edit step', IC.pen, () => openNode({ mode: 'edit', id: n.id })),
          mi('Duplicate', IC.dup, () => { hap(14); this.edit(m => { const i = m.nodes.findIndex(y => y.id === n.id), d = JSON.parse(JSON.stringify(m.nodes[i]));
            d.id = nid('s'); d.name = n.name + ' (copy)'; d.items.forEach(x => { x.id = nid('i'); (x.rows || []).forEach(r => { r.id = nid('t'); }); }); m.nodes.splice(i + 1, 0, d); }, close); this.say('Step duplicated'); }),
          up && mi('Move up', PIC.up, up), dn && mi('Move down', PIC.down, dn),
          n.parent ? mi('Move out of group', PIC.out, () => { hap(10); this.edit(m => { m.nodes = outdentN(m.nodes, n.id); }, close); this.say('Moved out of the group'); }) : null,
          mi('Delete step', IC.del, () => { this.setState(close); askDel(n.id); }, '#C8323C')
        ]).filter(Boolean);
        v.menuOpen = true; v.menuTop = Math.max(90, Math.min(s.menuY, 844 - 100 - v.menu.length * 50)); } }

    // ---------- Add ▾ sheet ----------
    v.isAddSheet = sh === 'add';
    if (sh === 'add' && s.addFor) { const n = nodes.find(y => y.id === s.addFor);
      if (n) { v.sheetTitle = 'Add to step ' + stepNo[n.id];
        const hasS = n.items.some(x => x.k === 'samples');
        v.addKinds = ['timer', 'watch', 'table', 'todo', 'samples', 'link'].map(k => { const off = k === 'samples' && hasS;
          return { label: KINDS[k].label, icon: KINDS[k].icon, off, opacity: off ? .45 : 1, bg: off ? '#F2F2F0' : col(n)[1], aria: 'Add ' + KINDS[k].label.toLowerCase() + (off ? ', already in this step' : ''),
            go: () => {
              if (k === 'timer') return openTimer(n.id, null);
              if (k === 'watch') return pushItem(n.id, { id: nid('i'), k: 'watch', label: 'Stopwatch' }, 'Stopwatch added');
              if (k === 'table') { hap(8); return this.setState({ sheet: 'table', tblFor: n.id, tblR: 3, tblC: 3 }); }
              if (k === 'todo') return pushItem(n.id, { id: nid('i'), k: 'todo', rows: [{ id: nid('t'), t: '', done: false }] }, 'To-do list added');
              if (k === 'samples') { if (off) { hap(20); return this.say('This step already has one'); } return pushItem(n.id, { id: nid('i'), k: 'samples' }, 'Sample checklist added'); }
              hap(8); this.setState({ sheet: 'link', linkFor: n.id, linkQ: '' }); } }; }); } }

    // ---------- timer sheet ----------
    v.isTimerSheet = sh === 'timer';
    if (sh === 'timer' && s.timerFor) { const tf = s.timerFor, tot = (s.tH * 3600 + s.tM * 60 + s.tS) * 1000;
      v.sheetTitle = tf.iid ? 'Change timer' : 'New timer';
      v.tName = s.tName; v.setTName = e => this.setState({ tName: e.target.value });
      const rng = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => a + i);
      v.tWheels = [mkWheel(this, 'pro-th', 'Hours', rng(0, 23), s.tH, x => this.setState({ tH: x })), mkWheel(this, 'pro-tm', 'Minutes', rng(0, 59), s.tM, x => this.setState({ tM: x })), mkWheel(this, 'pro-ts', 'Seconds', rng(0, 59), s.tS, x => this.setState({ tS: x }))]; v.tWheelsN = 3;
      v.tQuick = [[30, '30 s'], [60, '1 min'], [300, '5 min'], [600, '10 min'], [900, '15 min'], [1800, '30 min']].map(q => ({ label: q[1],
        go: () => { hap(8); this.setState({ tH: Math.floor(q[0] / 3600), tM: Math.floor(q[0] % 3600 / 60), tS: q[0] % 60 }); } }));
      v.tTotal = tot ? fmtLong(tot) : 'Set a time'; v.tBtnOp = tot ? 1 : .45; v.tBtnBg = '#965A0B'; v.tBtn = tf.iid ? 'Save timer' : 'Add timer';
      v.saveTimer = () => { if (!tot) { hap(20); this.say('Set a time first'); return; } const nm = s.tName.trim() || 'Timer';
        if (tf.iid) { editItem(tf.sid, tf.iid, y => { y.label = nm; y.ms = tot; }); this.setState({ sheet: null, timerFor: null }); hap(14); this.say('Timer saved'); }
        else pushItem(tf.sid, { id: nid('i'), k: 'timer', label: nm, ms: tot }, 'Timer added'); }; }

    // ---------- table sheet ----------
    v.isTableSheet = sh === 'table';
    const dim = (key, label, note, lo, hi) => ({ label, note, val: s[key], decAria: 'Fewer ' + label.toLowerCase(), incAria: 'More ' + label.toLowerCase(),
      decOp: s[key] > lo ? 1 : .35, incOp: s[key] < hi ? 1 : .35,
      dec: () => { if (s[key] > lo) { hap(6); this.setState({ [key]: s[key] - 1 }); } else { hap(20); this.say('At least ' + lo); } },
      inc: () => { if (s[key] < hi) { hap(6); this.setState({ [key]: s[key] + 1 }); } else { hap(20); this.say('At most ' + hi); } } });
    v.tblDims = [dim('tblR', 'Rows', 'Header row included', 2, 12), dim('tblC', 'Columns', '', 1, 6)];
    v.saveTable = () => { const r = s.tblR, c = s.tblC;
      pushItem(s.tblFor, { id: nid('i'), k: 'table', r, c, cells: Array.from({ length: r * c }, (_, i) => i < c ? (c <= 3 ? 'Column ' : c === 4 ? 'Col ' : '') + (i + 1) : '') }, 'Table added'); };

    // ---------- tool-link sheet ----------
    v.isLinkSheet = sh === 'link'; v.linkQ = s.linkQ; v.setLinkQ = e => this.setState({ linkQ: e.target.value });
    if (sh === 'link') { const q = (s.linkQ || '').trim().toLowerCase();
      const addLink = (t, item) => pushItem(s.linkFor, { id: nid('i'), k: 'link', tool: t.id, item: item || null, itemId: item && APP() && APP().linkId ? APP().linkId(t.id, item) : null }, 'Linked to ' + (item || t.name));
      v.linkGroups = ['Lab', 'Calculators', 'General', 'Library'].map(g => ({ name: g, tools: LTOOLS.filter(t => t.g === g).map(t => { const tm = !q || t.name.toLowerCase().includes(q), its = t.items.filter(i => tm || i.toLowerCase().includes(q));
        return tm || its.length ? { name: t.name, sub: t.items.length ? 'Link the tool, or one saved item below' : 'Link the tool', tint: t.tint, hue: t.hue, icon: t.icon, aria: 'Link ' + t.name,
          pick: () => addLink(t), items: its.map(i => ({ name: i, aria: 'Link “' + i + '” in ' + t.name, pick: () => addLink(t, i) })) } : null; }).filter(Boolean) })).filter(g => g.tools.length);
      v.linkNone = !v.linkGroups.length; }

    // ---------- samples sheet (before a run, or during one) ----------
    v.isSamplesSheet = sh === 'samples'; v.sampVal = s.sampDraft;
    v.sampDecOp = s.sampDraft > 1 ? 1 : .35; v.sampIncOp = s.sampDraft < 24 ? 1 : .35;
    v.sampDec = () => { if (s.sampDraft > 1) { hap(6); this.setState({ sampDraft: s.sampDraft - 1 }); } else { hap(20); this.say('At least 1 sample'); } };
    v.sampInc = () => { if (s.sampDraft < 24) { hap(6); this.setState({ sampDraft: s.sampDraft + 1 }); } else { hap(20); this.say('Up to 24 samples'); } };
    v.startLabel = pm === 'run' ? 'Apply' : 'Start run';
    v.openRun = () => { hap(8); this.setState({ sheet: 'samples', sampDraft: ns }); };
    v.openSamples = v.openRun;
    v.startRun = e => { const k = s.sampDraft; if (pm !== 'run') this.toTop(e);
      if (pm === 'run') { this.edit(m => { m.samples = k; }, { sheet: null }); hap(12); this.say(k + (k === 1 ? ' sample' : ' samples')); return; }
      hap(14); this.edit(m => { m.samples = k; m.nodes.forEach(y => y.items.forEach(x => { if (x.k === 'todo') x.rows.forEach(r => { r.done = false; }); })); },
        { sheet: null, pmode: 'run', runIdx: 0, runStart: Date.now(), runEnd: 0, clocks: {}, sampTicks: {}, runDir: 1, runGen: s.runGen + 1 }); };

    // ---------- reorder ----------
    v.openReorder = e => { this.toTop(e); hap(8); this.setState({ pmode: 'reorder', ord: JSON.parse(JSON.stringify(nodes)), ordDirty: false, gen: s.gen + 1, dir: 1 }); };
    if (v.isReorder) { const od = s.ord || nodes, ost = pS(od), rows = [];
      const setOrd = nn => { if (!nn) { hap(20); return; } hap(8); this.setState({ ord: nn, ordDirty: true }); };
      const row = (n, depth) => { const isG = n.kind === 'group', inn = indentN(od, n.id), outn = depth ? outdentN(od, n.id) : null, up = moveN(od, n.id, -1), dn = moveN(od, n.id, 1);
        const kids = isG ? (ost.kids[n.id] || []) : [];
        rows.push({ name: n.name, sub: isG ? 'Group · ' + kids.length + (kids.length === 1 ? ' step' : ' steps') : depth ? 'Step in a group' : 'Step', indent: depth ? 26 : 0,
          bg: isG ? '#EDEFEE' : col(n)[1], icon: isG ? PIC.group : PIC.step,
          indentIcon: outn ? PIC.outdent : PIC.indent, indentOp: inn || outn ? 1 : .3,
          indentAria: outn ? 'Take ' + n.name + ' out of the group' : inn ? 'Put ' + n.name + ' in the group above' : 'No group above ' + n.name,
          indentFn: () => setOrd(outn || inn), up: () => setOrd(up), down: () => setOrd(dn), upOp: up ? 1 : .3, downOp: dn ? 1 : .3,
          upAria: 'Move ' + n.name + ' up', downAria: 'Move ' + n.name + ' down', delAria: 'Delete ' + n.name,
          del: () => this.ask(isG ? 'Delete this group?' : 'Delete this step?', '“' + n.name + '”' + (kids.length ? ' and its ' + kids.length + (kids.length === 1 ? ' step' : ' steps') : '') + ' will be removed when you tap Save order.', 'Delete',
            () => { hap(20); this.setState({ ord: od.filter(y => y.id !== n.id && y.parent !== n.id), ordDirty: true }); }) });
        kids.forEach(k => row(k, 1)); };
      ost.top.forEach(n => row(n, 0));
      v.rows = rows;
      v.saveOrder = e => { this.toTop(e); const dirty = s.ordDirty; this.edit(m => { m.nodes = pF(pS(s.ord || m.nodes)); }, { pmode: 'edit', ord: null, ordDirty: false, gen: s.gen + 1, dir: -1 }); hap(14); this.say(dirty ? 'Order saved' : 'No changes'); }; }

    // ---------- run mode ----------
    if (v.isRun) {
      if (!seqAll.length) { v.isRun = false; v.isEdit = true; return v; }
      const i = Math.min(s.runIdx, seqAll.length - 1), n = seqAll[i], now = Date.now(), last = i === seqAll.length - 1;
      const grp = n.parent ? nodes.find(g => g.id === n.parent) : null;
      v.samplePill = ns + (ns === 1 ? ' sample' : ' samples');
      v.stepNo = i + 1; v.stepTotal = seqAll.length; v.progPct = Math.round(i / seqAll.length * 100);
      v.inGroup = !!grp; if (grp) { const gk = seqAll.filter(y => y.parent === grp.id); v.groupName = grp.name; v.groupPos = (gk.indexOf(n) + 1) + ' of ' + gk.length; }
      v.runBg = col(n)[1]; v.runName = n.name; v.runDesc = n.desc; v.hasRunDesc = !!n.desc;
      v.runAnim = (s.runDir > 0 ? 'inR' : 'inL') + (s.runGen % 2 ? 'B' : 'A');
      v.runTables = n.items.filter(x => x.k === 'table').map(x => ({ sub: 'Table · type as you go', c: x.c, cells: x.cells.map((cv, ci) => ({ v: cv, fw: ci < x.c ? 700 : 500, bg: ci < x.c ? col(n)[1] : '#FFFFFF',
        aria: (ci < x.c ? 'Header, column ' : 'Row ' + Math.floor(ci / x.c) + ', column ') + (ci % x.c + 1), set: e => editItem(n.id, x.id, y => { y.cells[ci] = e.target.value; }) })) }));
      const tick = (t, done, fn) => ({ t, done, bg: done ? '#F2F2F0' : '#FFFFFF', box: done ? '#C2415A' : '#FFFFFF', border: done ? '#8A2740' : '#16201C', op: done ? 1 : 0, sc: 1, strike: done ? 'line-through' : 'none', toggle: () => { hap(done ? 8 : 12); fn(); } });
      let tot = 0, dnN = 0;
      v.runTodos = n.items.filter(x => x.k === 'todo' || x.k === 'samples').map(x => {
        if (x.k === 'todo') { const rows = x.rows.filter(r => r.t.trim()); tot += rows.length; dnN += rows.filter(r => r.done).length;
          return rows.length ? { sub: 'To-do', rows: rows.map(r => tick(r.t, r.done, () => editItem(n.id, x.id, y => { const z = y.rows.find(q => q.id === r.id); z.done = !z.done; }))) } : null; }
        return { sub: 'Sample checklist', rows: Array.from({ length: ns }, (_, k) => { const key = x.id + '#' + k, d = !!s.sampTicks[key]; tot++; if (d) dnN++;
          return tick('Sample ' + (k + 1), d, () => this.setState({ sampTicks: Object.assign({}, s.sampTicks, { [key]: !d }) })); }) };
      }).filter(Boolean);
      v.tickSub = tot ? dnN + ' of ' + tot + ' ticked' : '';
      // timers and stopwatches: one per sample
      const el = c => c ? c.acc + (c.run ? now - c.t0 : 0) : 0, keys = [];
      const setClock = (key, c) => { const cl = Object.assign({}, this.state.clocks); if (c) cl[key] = c; else delete cl[key]; this.setState({ clocks: cl }); };
      v.clocks = [];
      n.items.filter(x => x.k === 'timer' || x.k === 'watch').forEach(x => { for (let k = 0; k < ns; k++) {
        const key = x.id + '#' + k, c = s.clocks[key], e = el(c), isT = x.k === 'timer', run = !!(c && c.run), fin = isT && e >= x.ms, name = (x.label || KINDS[x.k].label) + (ns > 1 ? ' · Sample ' + (k + 1) : '');
        keys.push({ key, x, run, fin, e, name });
        v.clocks.push({ name, sub: isT ? (fin ? 'Done · ' : 'Timer · ') + fmtLong(x.ms) : 'Stopwatch', icon: KINDS[x.k].icon,
          time: isT ? fmtMs(Math.ceil(Math.max(0, x.ms - e) / 1000) * 1000) : fmtMs(Math.floor(e / 1000) * 1000),
          ink: fin ? '#C8323C' : '#16201C', bg: fin ? '#F3E3A6' : '#FFFFFF', pct: isT ? Math.min(100, e / x.ms * 100) : (e % 60000) / 600, fill: fin ? '#C8323C' : '#C2415A',
          btn: fin ? 'Restart' : run ? 'Pause' : e > 0 ? 'Resume' : 'Start', btnBg: run ? '#FFFFFF' : '#C2415A', btnInk: run ? '#16201C' : '#FFFFFF', resetAria: 'Reset ' + name,
          main: () => { const t = Date.now(); hap(run ? 8 : 12);
            setClock(key, fin ? { acc: 0, t0: t, run: true, ms: isT ? x.ms : 0, label: name } : run ? Object.assign({}, c, { acc: c.acc + t - c.t0, t0: 0, run: false }) : { acc: c ? c.acc : 0, t0: t, run: true, ms: isT ? x.ms : 0, label: name }); },
          reset: () => { hap(10); setClock(key, null); } }); } });
      const anyRun = keys.some(k => k.run);
      v.hasClocks = v.clocks.length > 0; v.showResetAll = keys.some(k => k.e > 0);
      const canStart = keys.some(k => !k.fin), restartAll = !anyRun && !canStart;
      v.allLabel = anyRun ? 'Pause all' : restartAll ? 'Restart all' : 'Start all'; v.allBg = anyRun ? '#FFFFFF' : '#C2415A'; v.allInk = anyRun ? '#16201C' : '#FFFFFF';
      v.allClocks = () => { const t = Date.now(), cl = Object.assign({}, s.clocks); hap(14);
        keys.forEach(k => { const c = cl[k.key];
          if (anyRun) { if (k.run) cl[k.key] = Object.assign({}, c, { acc: c.acc + t - c.t0, t0: 0, run: false }); }
          else if (restartAll || !k.fin) cl[k.key] = { acc: restartAll ? 0 : (c ? c.acc : 0), t0: t, run: true, ms: k.x.k === 'timer' ? k.x.ms : 0, label: k.name }; });
        this.setState({ clocks: cl }); };
      v.resetClocks = () => { const cl = Object.assign({}, s.clocks); keys.forEach(k => { delete cl[k.key]; }); hap(12); this.setState({ clocks: cl }); this.say('Timers reset'); };
      v.runLinks = n.items.filter(x => x.k === 'link').map(x => { const L = LTOOLS.find(t => t.id === x.tool) || LTOOLS[0];
        const nm = linkNm(x), inf = linkIn(x); return { label: nm || L.name, sub: nm ? L.name + (inf ? ' · ' + inf : '') : 'Open the tool', tint: L.tint, hue: L.hue, icon: L.icon, aria: 'Open ' + (nm || L.name), open: () => openLink(L, x.item, x.itemId) }; });
      v.hasRunLinks = v.runLinks.length > 0;
      v.prevOp = i ? 1 : .35;
      v.prevStep = e => { if (!i) { hap(20); this.say('This is the first step'); return; } hap(8); this.toTop(e); this.setState({ runIdx: i - 1, runDir: -1, runGen: s.runGen + 1 }); };
      v.nextLabel = last ? 'Finish' : 'Next step'; v.nextIcon = last ? 'M5 12.5l4.5 4.5L19 7' : 'M9 6l6 6-6 6'; v.nextBg = last ? '#2F7A4A' : '#C2415A';
      v.nextStep = e => { hap(14); this.toTop(e);
        if (last) { this.setState({ pmode: 'done', runEnd: Date.now(), clocks: {}, gen: s.gen + 1, dir: 1 }); return; }
        this.setState({ runIdx: i + 1, runDir: 1, runGen: s.runGen + 1 }); };
    }

    // ---------- run complete ----------
    if (v.isDone) {
      v.runTitle = '“' + p.name + '”'; v.doneSteps = seqAll.length + ' of ' + seqAll.length;
      let t = 0, d = 0;
      nodes.forEach(y => y.items.forEach(x => {
        if (x.k === 'todo') x.rows.forEach(r => { if (r.t.trim()) { t++; if (r.done) d++; } });
        if (x.k === 'samples') for (let k = 0; k < ns; k++) { t++; if (s.sampTicks[x.id + '#' + k]) d++; } }));
      v.doneTicks = t ? d + ' of ' + t : 'None in this protocol';
      v.runTook = fmtLong(Math.round(((s.runEnd || Date.now()) - s.runStart) / 1000) * 1000);
      v.confetti = Array.from({ length: 14 }, (_, k) => { const a = k / 14 * Math.PI * 2, r = 64 + (k % 3) * 7;
        return { x: Math.round(85 + Math.cos(a) * r - 4), y: Math.round(75 + Math.sin(a) * r * .78 - 4), w: k % 2 ? 9 : 13, h: k % 2 ? 9 : 6, bg: SCOL[k % SCOL.length][1], rot: k * 37, delay: 120 + k * 25 }; });
      v.backToProto = e => { hap(8); this.toTop(e); this.setState({ pmode: 'edit', gen: s.gen + 1, dir: -1 }); };
    }
    return v;
