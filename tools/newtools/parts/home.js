/* ---------- tool guide: the same card and questions as every other BenchSide tool ---------- */
    const LEAD = @LEAD, GUIDE = @GUIDE;
    function guide() {
      const h = window.BenchHost; if (h && h.guide) return h.guide(@TOOLID, LEAD, GUIDE);
      sheet(@GTITLE, s => {
        const rows = GUIDE.map((g, i) => { const a = el("p", { hidden: i > 0 }, g[1]), b = el("button", { "aria-expanded": String(i === 0), onclick: () => { const on = a.hidden; rows.forEach(r => { r.a.hidden = true; r.b.setAttribute("aria-expanded", "false"); }); a.hidden = !on; b.setAttribute("aria-expanded", String(on)); buzz(5); } }, el("span", null, g[0]), ic("down", 18)); return { a, b, n: el("div", { class: "@@-qa" }, b, a) }; });
        s.append(el("div", { class: "@@-lead" }, LEAD), ...rows.map(r => r.n));
      });
    }

    /* ---------- header ---------- */
    const tell = s => { const h = window.BenchHost; if (h && h.screen) h.screen(s); }; // lets the app hide its bottom bar while a project is open
    function header(title, onback, onmenu, icon, onname) {
      const h = window.BenchHost, can = onback || (h && h.close && (() => host("close")())), t = el("span", null, title);
      return el("header", { class: "@@-head" }, can ? el("button", { class: "@@-ib", "aria-label": "Back", onclick: can }, ic("back")) : el("span", { style: "width:44px" }),
        el("h1", { class: onname ? "item" : "" }, icon, onname ? el("button", { class: "name", "aria-label": "Rename project", onclick: onname }, t, ic("pencil", 16)) : t),
        h && h.switchTool ? el("button", { class: "@@-ib", "aria-label": "Switch tool", title: "Switch tool", onclick: e => { buzz(); host("switchTool")(e.currentTarget); } }, ic("swaptool", 24)) : null,
        onmenu ? el("button", { class: "@@-ib", "aria-label": "More options", "aria-haspopup": "menu", onclick: e => onmenu(e.currentTarget) }, ic("more")) : el("span", { style: "width:44px" }));
    }

    const HOME = { title: @TITLE, tint: "var(@HUE)", mark: () => { const m = ic(@MARK, 22); m.style.cssText = "color:var(@HUE)@MARKCSS"; return m; } };
    const SORT = [["edited", "Last edited"], ["created", "Newest first"], ["name", "Name A to Z"]];
    const homeMenu = a => menu(a, c => [
      mi(c, "guide", "Tool guide", guide),
      mi(c, "sort", "Sort: " + (SORT.find(s => s[0] === prefs.sort) || SORT[0])[1], () => menu(a, c2 => SORT.map(s => { const b = mi(c2, "check", s[1], () => { prefs.sort = s[0]; savePrefs(); }); if (prefs.sort !== s[0]) b.firstChild.style.visibility = "hidden"; return b; }))),
      prefs.view === "grid" ? mi(c, "list", "List view", () => { prefs.view = "list"; savePrefs(); }) : mi(c, "grid", "Grid view", () => { prefs.view = "grid"; savePrefs(); }),
      folder ? mi(c, "pencil", "Rename folder", () => folderEdit(folders.find(f => f.id === folder))) : null, folder ? mi(c, "trash", "Delete folder", () => folderDelete(folders.find(f => f.id === folder)), true) : null,
      !folder && window.BenchHost && window.BenchHost.quickAccess ? mi(c, "star", prefs.quick ? "Remove from bottom bar" : "Put in bottom bar", async () => { const on = !prefs.quick; if (await host("quickAccess")(@TOOLID, on) === false) return; prefs.quick = on; savePrefs(); }) : null@EXTRAMENU]);

    /* ---------- home: projects, folders and trash ---------- */
    let folder = null, picked = null, folders = [], turn = 0, warned = false; // folder: the one that is open, or null. picked: ids while selecting.
    const FCOL = [["Rose", "#F2C7D8"], ["Sky", "#BFDCF0"], ["Butter", "#F3E3A6"], ["Mint", "#BFE3CB"], ["Peach", "#F6D3BE"], ["Stone", "#D9DEDC"]];
    const day = t => new Date(t).setHours(0, 0, 0, 0), gone = t => { const d = Math.round((day(Date.now()) - day(t)) / 864e5); return "Deleted " + (d <= 0 ? "today" : d === 1 ? "yesterday" : d < 30 ? d + " days ago" : ago(t)); };
    const some = (n, one, many) => n + " " + (n === 1 ? one : many);
    // After a long press, lifting the finger must not press whatever the menu put under it.
    const eatClick = () => { const eat = c => { c.stopPropagation(); c.preventDefault(); }; root.addEventListener("click", eat, { capture: true, once: true }); root.addEventListener("pointerdown", () => root.removeEventListener("click", eat, true), { capture: true, once: true }); };
    async function everything() { const l = []; for (const k of await keys(K.p)) { const q = E.clean(await store().get(k)); if (q) l.push(q); } return l; }
    const folderArt = c => { const t = document.createElement("template"); t.innerHTML = `<svg width="96" height="74" viewBox="0 0 96 74" aria-hidden="true"><path d="M4 10a6 6 0 0 1 6-6h22l8 8h46a6 6 0 0 1 6 6v46a6 6 0 0 1-6 6H10a6 6 0 0 1-6-6z" stroke="var(--edge)" stroke-width="2"/><path d="M4 22h88" stroke="#16201C" stroke-width="2" opacity=".35"/></svg>`; const s = t.content.firstChild; s.firstElementChild.setAttribute("fill", c); return s; };
    async function home() {
      screen = "home"; tell("home"); root.style.setProperty("--step", HOME.tint); root.style.setProperty("--tb", "100px"); const me = ++turn; let all = [];
      try { prefs = Object.assign(prefs, await store().get(K.f)); folders = await store().get(K.d) || []; all = await everything(); } catch (e) { toast("Your saved projects could not be read."); }
      if (screen !== "home" || dead || me !== turn) return;
      if (folder && !folders.some(f => f.id === folder)) folder = null;
      const known = id => folders.some(f => f.id === id), live = all.filter(q => !q.trashed), bin = all.filter(q => q.trashed), list = live.filter(q => folder ? q.folder === folder : !known(q.folder)), old = app.querySelector(".@@-home"), y = old ? old.scrollTop : 0;
      list.sort((a, b) => prefs.sort === "name" ? a.name.localeCompare(b.name, undefined, { numeric: true }) : b[prefs.sort] - a[prefs.sort]);
      if (picked) { picked = new Set(Array.from(picked).filter(id => list.some(q => q.id === id))); if (!list.length) picked = null; }
      const box = el("div", { class: "@@-col" + (old ? " still" : "") }); if (old) box.style.animation = "none";
      if (picked) box.append(el("div", { class: "@@-picked" }));
      else box.append(el("div", { class: "@@-new" }, el("button", { class: "@@-btn main", onclick: camera }, ic("plus", 20), @NEWLABEL),
        folder ? null : el("button", { class: "@@-ib", "aria-label": "New folder", title: "New folder", onclick: () => folderEdit() }, ic("newfolder")),
        bin.length ? el("button", { class: "@@-ib @@-bin", "aria-label": "Trash, " + some(bin.length, "project", "projects"), title: "Trash", onclick: trashSheet }, ic("trash"), el("i", null, bin.length > 99 ? "99+" : bin.length)) : null));
      if (folder && !picked) box.append(el("div", { class: "@@-crumb" }, el("button", { onclick: () => { folder = null; home(); } }, ic("house", 18), "Home"), el("i", null, "›"), el("span", null, folders.find(f => f.id === folder).name)));
      if (!folder && !picked && folders.length) box.append(el("div", { class: "@@-folders" }, folders.map(f => { const n = live.filter(q => q.folder === f.id).length; return el("button", { "aria-label": "Folder " + f.name + ", " + some(n, "project", "projects"), onclick: () => { folder = f.id; buzz(); home(); } }, folderArt(f.color || FCOL[0][1]), el("b", null, f.name), el("span", null, some(n, "project", "projects"))); })));
      if (!live.length && !folder) box.append(el("div", { class: "@@-empty" }, art(), el("h2", null, @NONE), el("p", null, @BLURB)), el("button", { class: "@@-eg", onclick: example }, el("i", null, "Recommended"), ic("plus", 18), @EGLABEL));
      else if (!list.length && folder) box.append(el("p", { class: "@@-hint", style: "text-align:center;padding:36px 20px;font-size:16px" }, "This folder is empty. Open a project’s menu and choose Move to."));
      else {
        const grid = el("div", { class: "@@-grid" + (prefs.view === "list" ? " list" : "") });
        list.forEach((q, i) => {
          const pic = el("img", { class: "pic", alt: "" }), more = a => cardMenu(a, q); thumbInto(pic, q);
          let timer, held = false; const stop = () => clearTimeout(timer);
          const open = el("button", { class: "open", "aria-pressed": picked ? String(picked.has(q.id)) : null, onclick: () => { if (held) { held = false; return; } if (!picked) return openProject(q.id); buzz(5); if (picked.has(q.id)) picked.delete(q.id); else picked.add(q.id); open.setAttribute("aria-pressed", picked.has(q.id)); pickBar(); },
            onpointerdown: e => { held = false; if (picked) return; const x = e.clientX, y = e.clientY; stop(); timer = setTimeout(() => { held = true; buzz(15); more(dots); eatClick(); }, 520); open.onpointermove = m => { if (Math.hypot(m.clientX - x, m.clientY - y) > 8) stop(); }; },
            onpointerup: stop, onpointercancel: stop, onpointerleave: stop, oncontextmenu: e => { e.preventDefault(); if (!held && !picked) { stop(); more(dots); } } }, pic, el("span", { class: "t" }, el("b", null, q.name), el("small", null, SUB(q))), picked ? el("span", { class: "tick" }, ic("check", 16)) : null);
          const dots = el("button", { class: "@@-ib soft", "aria-label": "Options for " + q.name, onclick: e => more(e.currentTarget) }, ic("dots"));
          const card = el("div", { class: "@@-card" }, open, picked ? null : dots); card.style.animation = old ? "none" : ""; card.style.animationDelay = Math.min(i, 8) * 40 + "ms"; grid.append(card);
        });
        box.append(grid);
      }
      const main = el("main", { class: "@@-home" }, box); app.replaceChildren(header(HOME.title, null, homeMenu, HOME.mark()), main); layout(); main.scrollTop = y; pickBar();
      if (D.storeIsMemory && !warned && !(window.BenchHost && window.BenchHost.store)) { warned = true; toast("This browser blocks storage. Projects are lost when you close the page."); }
    }
    const SUB = @SUB;
    const thumbInto = (pic, q) => store().get(K.t + q.id).then(t => { if (typeof t === "string" && t.startsWith("data:image/")) pic.src = t; else pic.style.visibility = "hidden"; }).catch(() => {});
    const savePrefs = () => { store().set(K.f, prefs).catch(() => {}); home(); };
    const cardMenu = (a, q) => menu(a, c => [
      mi(c, "pencil", "Rename", async () => { const n = await ask({ title: "Rename project", input: q.name, ok: "Save" }); if (n) { q.name = n; q.edited = Date.now(); await put(q); home(); } }),
      mi(c, "copy", "Duplicate", () => duplicate([q.id])), mi(c, "select", "Select", () => { picked = new Set([q.id]); home(); }), mi(c, "moveto", "Move to…", () => moveSheet([q.id])), mi(c, "trash", "Delete", () => toTrash([q.id]), true)]);
    function pickBar() {
      const bar = app.querySelector(".@@-picked"); if (!bar || !picked) return; const n = picked.size, ids = () => Array.from(picked), done = () => { picked = null; home(); }, b = (text, fn, cls) => el("button", { class: "@@-btn " + (cls || ""), disabled: !n, onclick: fn }, text);
      const stopper = b("Cancel", done); stopper.disabled = false;
      bar.replaceChildren(el("span", { role: "status" }, n ? n + " selected" : "Tap projects to select"), el("div", null, stopper, b("Duplicate", async () => { await duplicate(ids(), true); done(); }), b("Move", () => moveSheet(ids(), () => { picked = null; })), b("Delete", async () => { const l = ids(); picked = null; await toTrash(l); }, "danger")));
    }
    const each = async (ids, f) => { for (const id of ids) { const q = E.clean(await store().get(K.p + id)); if (q) await f(q); } };
    async function duplicate(ids, quiet) { await each(ids, async q => { const t = await store().get(K.t + q.id); q.id = E.uid("d"); q.name = q.name.slice(0, 73) + " (copy)"; q.created = q.edited = Date.now(); await put(q); if (t) await store().set(K.t + q.id, t); }); if (!quiet) home(); }
    async function toTrash(ids) { await each(ids, async q => { q.trashed = Date.now(); await put(q); }); toast(ids.length === 1 ? "Moved to the trash" : ids.length + " projects moved to the trash"); home(); }
    // One sheet makes a folder or changes its name and colour. Resolves with the folder, or null.
    function folderEdit(f, back) {
      return new Promise(done => {
        let col = f && f.color || FCOL[folders.length % FCOL.length][1], made = null;
        sheet(f ? "Rename folder" : "New folder", (s, close) => {
          const inp = el("input", { class: "@@-in", value: f ? f.name : "", maxlength: 40, "aria-label": "Folder name", enterkeyhint: "done", autocomplete: "off" }), cols = el("div", { class: "@@-cols", role: "group", "aria-label": "Folder colour" }, FCOL.map(c => el("button", { "aria-label": c[0], "aria-pressed": String(c[1] === col), style: "background:" + c[1], onclick: e => { col = c[1]; Array.from(cols.children).forEach(b => b.setAttribute("aria-pressed", String(b === e.currentTarget))); buzz(5); } })));
          const go = async () => { const n = inp.value.trim(); if (!n) return inp.focus(); if (f) Object.assign(f, { name: n, color: col }); else { made = { id: E.uid("f"), name: n, color: col }; folders.push(made); } await store().set(K.d, folders).catch(() => toast("Could not save. Check the free space on this device.")); close(); done(f || made); if (!back) home(); };
          inp.onkeydown = e => { if (e.key === "Enter") { e.preventDefault(); go(); } };
          s.append(el("label", null, el("span", { class: "@@-cap" }, "Folder name"), inp), el("div", null, el("span", { class: "@@-cap" }, "Colour"), cols), el("button", { class: "@@-btn main wide", style: "min-height:58px;border-radius:18px;font-size:18px", onclick: go }, f ? "Save" : "Create folder")); setTimeout(() => inp.focus(), 60);
        }, () => done(f || made));
      });
    }
    async function folderDelete(f) {
      if (!await ask({ title: "Delete this folder?", text: "The folder goes away. The projects inside move back to Home.", ok: "Delete folder", danger: true })) return;
      folders = folders.filter(q => q.id !== f.id); await store().set(K.d, folders); for (const q of await everything()) if (q.folder === f.id) { q.folder = null; await put(q); } folder = null; home();
    }
    async function moveSheet(ids, after) {
      const now = []; await each(ids, async q => { now.push(folders.some(f => f.id === q.folder) ? q.folder : null); }); const same = now.every(f => f === now[0]) ? now[0] : undefined;
      sheet(ids.length === 1 ? "Move to…" : "Move " + ids.length + " projects to…", (s, close) => {
        const go = async f => { close(); await each(ids, async q => { q.folder = f; await put(q); }); if (after) after(); toast(f ? "Moved to " + folders.find(q => q.id === f).name : "Moved to Home"); home(); };
        const row = (f, on) => el("div", { class: "@@-pick" }, el("button", { "aria-pressed": String(on), onclick: () => go(f.id) }, el("i", { class: "@@-dot", style: "background:" + (f.color || "var(--surface)") }), el("b", null, f.name), on ? ic("check", 18) : null));
        s.append(row({ id: null, name: "Home" }, same === null), ...folders.map(f => row(f, same === f.id)), el("button", { class: "@@-add", onclick: async () => { const f = await folderEdit(null, true); if (f) go(f.id); } }, ic("plus", 20), "New folder"));
      });
    }
    async function trashSheet() {
      let bin = (await everything()).filter(q => q.trashed).sort((a, b) => b.trashed - a.trashed);
      sheet("Trash", s => {
        const fill = () => s.replaceChildren(...(bin.length ? [el("p", { class: "@@-hint" }, "Deleted projects stay here until you empty the trash."),
          el("button", { class: "@@-btn danger wide", onclick: async () => { if (!await ask({ title: "Empty the trash?", text: (bin.length === 1 ? "1 project and its photo" : bin.length + " projects and their photos") + " will be deleted from this device. This cannot be undone.", ok: "Empty trash", danger: true })) return; for (const q of bin) await wipe(q); bin = []; fill(); home(); } }, ic("trash", 18), "Empty trash"),
          ...bin.map(q => { const pic = el("img", { class: "pic", alt: "" }); thumbInto(pic, q); return el("div", { class: "@@-pick" }, pic, el("div", { class: "txt" }, el("b", null, q.name), el("span", null, gone(q.trashed))),
            el("button", { class: "@@-ib back", "aria-label": "Restore " + q.name, title: "Restore", onclick: async () => { q.trashed = null; if (!folders.some(f => f.id === q.folder)) q.folder = null; await put(q); bin = bin.filter(k => k !== q); fill(); home(); } }, ic("restore", 20)),
            el("button", { class: "@@-ib kill", "aria-label": "Delete " + q.name + " forever", title: "Delete forever", onclick: async () => { if (!await ask({ title: "Delete “" + q.name + "” forever?", text: "This deletes the project and its photo from this device. It cannot be undone.", ok: "Delete forever", danger: true })) return; await wipe(q); bin = bin.filter(k => k !== q); fill(); home(); } }, ic("trash", 20))); })]
          : [el("p", { class: "@@-hint", style: "text-align:center;padding:20px 0 10px;font-size:16px" }, "Nothing here. Deleted projects show up in this list.")]));
        fill();
      });
    }
