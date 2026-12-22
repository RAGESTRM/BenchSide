#!/usr/bin/env python3
"""Builds the improved gel labeller and photo measure from the two uploads: engine fixes, new features, BenchSide skin."""
import json, pathlib, re
H = pathlib.Path(__file__).resolve().parent; P = H / 'parts'
REPO = H.parent.parent if (H.parent.parent / 'docs' / 'js').is_dir() else pathlib.Path('/home/claude/benchside')
R = lambda n: (P / n).read_text()

ICONS = '''guide: "M4 5h7a2 2 0 0 1 2 2v13a2 2 0 0 0-2-2H4zM20 5h-7a2 2 0 0 0-2 2v13a2 2 0 0 1 2-2h7z", swaptool: "M7 4L3 8l4 4M3 8h13M17 12l4 4-4 4M21 16H8", newfolder: "M3 6h6l2 2h10v11H3zM12 11v5M9.5 13.5h5", moveto: "M3 6h6l2 2h10v11H3zM10 13.500h6M13.500 11l2.500 2.500-2.500 2.500", select: "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM8 12l3 3 5-6", house: "M3.500 11L12 4l8.500 7M5.500 9.500V20h13V9.500", dots: "M5 12v.01M12 12v.01M19 12v.01", sort: "M7 4v16M4 17l3 3 3-3M17 20V4M14 7l3-3 3 3", star: "M12 3l2.700 5.700 6.300.8-4.600 4.300 1.200 6.200L12 17l-5.600 3 1.200-6.200L3 9.500l6.300-.8z",
    '''

class Doc:
    def __init__(s, name): s.t = (H / 'src' / (name + '.orig.html')).read_text(); s.name = name
    def sub(s, a, b, n=1):
        assert s.t.count(a) == n, (s.name, s.t.count(a), a[:110]); s.t = s.t.replace(a, b)
    def cut(s, a, z, b):
        i = s.t.index(a); j = s.t.index(z, i); s.t = s.t[:i] + b + s.t[j:]

def common(d, pre, root, hue, home):
    css = (R('skin.css') + R(d.name + '.css')).replace('@@', pre).replace('@R', root.lstrip('#')).replace('@HUE', hue)
    i = d.t.index('</style>'); d.t = d.t[:i] + css + d.t[i:]
    d.sub('/* One rule per line. The build adds "#gelRoot" in front of every selector; "&" stands for #gelRoot itself. */\n', '')
    j = R('home.js').replace('@@', pre)
    for k in sorted(home, key=len, reverse=True): j = j.replace('@' + k, home[k])
    j = j.replace('@HUE', hue); assert not re.search(r'@[A-Z]{3}', j), re.search(r'@[A-Z]{3}\w*', j)
    d.cut('    function guide() {', '    const put = async q =>', '    ' + j)
    d.sub('  const I = {\n', '  const I = {\n    ' + ICONS.strip() + '\n')
    d.sub('const ic = (n, s) => { const t = document.createElement("template"); t.innerHTML = n === "bracket" ? "" : svg(I[n], s || 22, n === "more" ? 3 : 2);', 'const ic = (n, s) => { const t = document.createElement("template"); t.innerHTML = n === "bracket" ? "" : svg(I[n], s || 22, n === "more" || n === "dots" ? 4 : 2);')
    d.sub('function sheet(title, make) {', 'function sheet(title, make, done) {')
    d.sub('const close = layer(box);\n      make(scroll, close, top);', 'const close = layer(box, { done });\n      make(scroll, close, top);')
    d.sub('screen = "camera";', 'screen = "camera"; tell("camera"); root.style.setProperty("--tb", "100px");')
    d.sub('screen = "edit";', 'screen = "edit"; tell("edit");')
    # the toast sits just above the panel, clear of the photo's top and the export button
    d.sub('panel.style.height = sheetPx + "px";', 'panel.style.height = sheetPx + "px"; root.style.setProperty("--tb", sheetPx + 12 + "px");')
    d.sub('ok: "Rename"', 'ok: "Save"')
    # leaving saves the photo first: no taps on the project while that runs, and no menu without a project
    d.sub('async function leave() {', '// a tap that lands while a project is closing, or on its screen after it has closed, does nothing\n    ["pointerdown", "click", "input", "change"].forEach(k => root.addEventListener(k, e => { if (root.inert || (!p && edit && edit.contains(e.target))) { e.stopImmediatePropagation(); if (e.cancelable) e.preventDefault(); } }, true));\n    async function leave() { root.inert = true; try { await leaveNow(); } finally { root.inert = false; } }\n    async function leaveNow() {')
    d.sub('sheetPx - 14)', 'sheetPx)') # the panel has no tab above it any more, so the picture must end where the panel starts
    d.sub('layers.push(me); root.append(back);', 'layers.push(me); root.append(back); tell("sheet");')
    d.sub('layers.splice(i, 1); back.remove();', 'layers.splice(i, 1); back.remove(); tell(layers.length ? "sheet" : screen);')
    d.sub('if (e.target.isConnected) e.target.scrollIntoView', 'if (e.target && e.target.isConnected) e.target.scrollIntoView')
    d.sub('if (dead || !root.isConnected) return;', 'if (dead || !root.isConnected || !root.clientWidth) return; // hidden behind another tool: leave its keys alone\n     ')
    d.sub('toastTimer = setTimeout(() => { t.hidden = true; }, 3200);', 'toastTimer = setTimeout(() => { t.hidden = true; }, 2600);')
    d.sub('    root.tabIndex = -1; root.replaceChildren();', '    root.addEventListener("pointerdown", () => { const t = root.querySelector(".%s-toast"); if (t) t.hidden = true; }, true); // a message never stays in the way of the next touch\n    root.tabIndex = -1; root.replaceChildren();' % pre)

# ------------------------------------------------------------------ gel
def gel():
    d = Doc('gel')
    guide = [
        ["What is this tool for?", "Turning a gel or blot photo into a labelled figure: crop and straighten it, name the lanes, draw the size axis from your ladder, add arrows and boxes, and save a PNG."],
        ["Does it change my photo?", "No. The original stays untouched. Crop, rotation, brightness, contrast and invert are applied when the picture is drawn, and the same setting always covers the whole gel."],
        ["My lane names are cut off or too close. What can I do?", "In Lanes, open Lane names. Pick 0°, 45° or 90°, change the size, and use Up, down and Side to side to move every name. Drag one name on the picture to move only that one. The page grows so names are never cut off in the saved picture."],
        ["How do I add lanes?", "Tap Find lanes in the photo, or pick the number yourself. Drag a round handle to move one lane, the arrows on the first lane to change the width and height, and set the top edge at the bottom of the wells."],
        ["How does the ladder work?", "Pick your ladder. BenchSide looks for its bands in the marker lane and puts a marker on each one it finds. A filled marker is in place, and an empty one is only a guess, so drag it onto its band or tap it if it is already right."],
        ["What does R² tell me?", "How well log size against distance fits a straight line, using only the markers that are in place. Below 0.98, or with fewer than four markers, check the markers before you trust a size."],
        ["Can I trust a measured size?", "Treat it as an estimate. It depends on the gel, the buffer and how the protein or DNA runs. A band outside the ladder is marked as extrapolated."],
        ["Where do the ladders come from?", "From the Ladders tool, including any you saved there. A list you type here can be saved back to it. Lots differ, so check the sheet that came with yours."],
        ["Is it fine to adjust a figure for a paper?", "Even changes to the whole image are usually accepted if you say so in the legend. Do not hide bands, and keep the original file. Check the journal’s image rules."]]
    common(d, 'gl', '#gelRoot', '--g6', dict(
        LEAD=json.dumps("Label a gel or blot in five steps: straighten the photo, mark the lanes, place the ladder, point things out, and save the figure."),
        GUIDE=json.dumps(guide, ensure_ascii=False), TOOLID='"gel"', GTITLE='"Gel labeller guide"', TITLE='"Gel / Blot"', MARK='"lanes"', MARKCSS=';transform:rotate(90deg)',
        NEWLABEL='"New gel"', NONE='"No gels yet"', BLURB='"Label lanes, draw the size axis from your ladder, add arrows and boxes, and save a figure."', EGLABEL='"Example gel"',
        EXTRAMENU=', mi(c, "file", "Open a project file", importFile)',
        SUB='q => { const n = q.lanes.list.length, l = q.ladders.find(k => k.bands.length); return n ? some(n, "lane", "lanes") + (l && l.preset ? " · " + l.name.replace(/( Prestained)?( Protein| DNA| RNA)?( Ladder| Standard.*)$/, "") : l ? " · own ladder" : "") : q.image ? "No lanes yet" : "Plan without a photo"; }'))
    d.sub('ladder: "M7 4v16', 'ladderic: "M7 4v16'); d.t = d.t.replace('icon: "ladder"', 'icon: "ladderic"').replace('ic("ladder"', 'ic("ladderic"')
    # --- engine: true sizes on the axis
    d.sub('  // Bands in a one-dimensional lane profile.', '''  // A ladder band is printed exactly as the maker lists it. Only estimates are rounded.
  const fmtBand = s => String(+(+s).toPrecision(6));

  // Bands in a one-dimensional lane profile.''')
    d.sub('measure(fmtSize(b.s, l.unit), 11, !!b.ref)', 'measure(fmtBand(b.s), 11, !!b.ref)')
    d.sub('const text = fmtSize(q.s, lad.unit), moved', 'const text = fmtBand(q.s), moved')
    d.sub('E.fmtSize(b.s, l.unit), b.ref ?', 'E.fmtBand(b.s), b.ref ?')
    d.sub('checkLadder, fmtSize, findPeaks,', 'checkLadder, fmtSize, fmtBand, findLanes, setLanes, unplace, findPeaks,')
    # --- engine: a marker that was spaced by calculation is a guess, never evidence
    d.sub('  function refit(lad) { sortBands(lad); const b = lad.bands; return b.length < 2 ? lad : spaceBands(lad, b[0].y, b[b.length - 1].y); }',
          '''  // Only the two end bands stay "in place": the rest were put on the line by calculation, so they must not count towards the fit.
  function refit(lad) { sortBands(lad); const b = lad.bands; if (b.length < 2) return lad; spaceBands(lad, b[0].y, b[b.length - 1].y); b.forEach((q, i) => { if (i && i < b.length - 1) q.set = false; }); return lad; }
  const unplace = lad => { lad.bands.forEach(b => { b.set = false; }); return lad; };''')
    d.sub('p.ladders.forEach((l, i) => l.bands.forEach((q, j) => { q.y = d.y + bands[i][j] * d.h; }));', 'p.ladders.forEach((l, i) => l.bands.forEach((q, j) => { q.y = d.y + bands[i][j] * d.h; q.set = false; })); // the bands now run another way')
    # --- engine: find the lanes
    d.sub('  // TODO(unclear): whether the first and last lanes are anchors.', R('lanes.js') + '  // TODO(unclear): whether the first and last lanes are anchors.')
    d.sub('    t("moving the last lane re-spaces', '''    t("ladder sizes are printed exactly", () => fmtBand(1517) === "1517" && fmtBand(23130) === "23130" && fmtBand(1.517) === "1.517" && fmtBand(75) === "75");
    t("spacing markers by calculation never counts as evidence", () => { const p = makeLanes(P(), 3), l = presetBands(newLadder(p, p.lanes.list[0].id), { id: "x", name: "x", cat: "protein", unit: "kDa", bands: LAD.map(s => [s]) }); l.bands.forEach((b, i) => { b.y = 120 + i * 17 + (i % 2) * 9; b.set = true; }); refit(l); p.ladders = [l]; const a = checkLadder(p, l); rotate90(p); return a.n === 2 && a.warn.includes("few") && checkLadder(p, l).n === 0; });
    t("lanes are found in a gel with margins, gaps and faint lanes", () => { let ok = true; [[7, 60, 330, 1], [10, 30, 370, 1], [4, 90, 300, -1], [12, 20, 380, 1], [15, 14, 386, -1]].forEach(([n, a, b, sign], v) => { const W = 400, H = 300, st = (b - a) / n, d = new Float32Array(W * H); let r = 9 + v; const R = () => (r = (r * 16807) % 2147483647) / 2147483647; for (let i = 0; i < W * H; i++) d[i] = 128 + (R() - 0.5) * 12 + (i % W) * 0.05; for (let k = 0; k < n; k++) { const c = a + st * (k + 0.5), m = 2 + Math.floor(R() * 4); for (let q = 0; q < m; q++) { const y = 50 + R() * 220, h = (k % 3 === 1 ? 26 : 70) * sign; for (let j = -6; j <= 6; j++) for (let x = Math.round(c - st * 0.36); x <= c + st * 0.36; x++) { const i = (Math.round(y) + j) * W + x; if (i >= 0 && i < W * H) d[i] += h * Math.exp(-j * j / 8); } } } const f = findLanes(d, W, H); ok = ok && !!f && f.n === n && f.at.every((x, k) => Math.abs(x - (a + st * (k + 0.5))) < st * 0.15); }); return ok; });
    t("a photo without lanes is turned down", () => { const W = 200, H = 150, d = new Float32Array(W * H); let r = 5; for (let i = 0; i < d.length; i++) { r = (r * 16807) % 2147483647; d[i] = 90 + (r / 2147483647) * 10; } return findLanes(d, W, H) === null; });
    t("moving the last lane re-spaces''')
    # --- ladder library: the app's own
    a = '{ id: "neb1k", cat: "dna"'; i = d.t.index(a); j = d.t.index('    ];\n    const all = ()', i)
    d.t = d.t[:i].rstrip() + '\n' + R('ladders.json') + '\n' + d.t[j:]
    d.sub('/* A small stand-in for the Ladders tool. Sizes are copied from the BenchSide ladder list. */', "/* Stand-in for the Ladders tool: the same list the app's Ladders tool uses, copied at build time. */")
    d.sub('''    const TG = "Sizes for Tris-Glycine gels. Prestained standards run differently in Bis-Tris gels, so check the sheet that came with your lot.";\n''', '')
    d.sub('name: preset.name, cat: preset.cat, unit: preset.unit });', 'name: preset.name, cat: preset.unit === "kDa" ? "protein" : preset.cat === "rna" ? "rna" : "dna", unit: preset.unit }); // digests and native standards sit under "Other" in the list')
    # --- ui
    d.sub('const editMenu = a => menu(a, c => [', 'const editMenu = a => p && menu(a, c => [mi(c, "guide", "Tool guide", guide), ')
    d.sub('header(p.name, leave, editMenu)', 'header(p.name, leave, editMenu, null, rename)')
    d.sub('stage.append(busyBox, fPen, fLeft, fRight);', 'stage.append(busyBox, fLeft, fRight);')
    d.cut('    // TODO(unclear): the round pencil also floats', '    const fPen = ', '')
    d.t = re.sub(r'const fPen = el\("div".*?ic\("pencil"\)\)\), fLeft', 'const fLeft', d.t, count=1)
    d.sub('fRight.style.right = fPen.style.right = r + 12', 'fRight.style.right = r + 12')
    d.sub('const roomy = EH - sheetPx > 116; fLeft', 'fLeft'); d.sub(' fPen.style.visibility = roomy ? "" : "hidden";', '')
    d.sub('      fPen.style.opacity = loupe ? 0 : 1;\n', '')
    d.cut('      if (to.y + b.y * k < 60', '      cancelAnimationFrame(glide);\n      if (!soft', '')
    d.sub('else { const h = L.bottom - L.top; E.spaceBands(l, L.top + h * 0.08, L.bottom - h * 0.06);', 'else { const h = L.bottom - L.top; E.unplace(E.spaceBands(l, L.top + h * 0.08, L.bottom - h * 0.06));')
    d.sub('rot: 0, invert: false, bright: 0, contrast: 0 };\n        } else E.placePhoto', 'rot: 0, invert: false, bright: 0, contrast: 0 }; q.ladders.forEach(E.unplace); // markers set on another photo prove nothing here\n        } else E.placePhoto')
    # bands the search picked were picked BECAUSE they fit a line, so their R2 proves nothing about the ladder: ask for a check
    d.sub('unit: "kDa", side: side || "left", bands: [] }', 'unit: "kDa", side: side || "left", auto: false, bands: [] }')
    d.sub('side: O(l.side, ["left", "right"]),', 'side: O(l.side, ["left", "right"]), auto: !!l.auto,')
    d.sub('b.set = m.hit[i]; });', 'b.set = m.hit[i]; }); l.auto = true;')
    d.sub('E.unplace(E.spaceBands(', 'l.auto = false; E.unplace(E.spaceBands(')
    d.sub('st.r2 != null ? el("div", { class: "gl-note"', 'st.r2 != null && l.auto ? el("div", { class: "gl-note warn" }, ic("warn", 20), el("div", null, el("b", null, "Check the ladder before you use the sizes."), el("div", null, `BenchSide found ${st.n} of ${l.bands.length} bands by looking for a pattern that fits, so R² (${(Math.floor(st.r2 * 1e4) / 1e4).toFixed(4)}) cannot tell you if this is the right ladder. Make sure the bright reference bands match your lane.`), el("button", { class: "gl-btn", style: "margin-top:10px;width:100%", onclick: () => { l.auto = false; changed(); render(); toast("Ladder marked as checked"); } }, ic("check", 18), "The markers are right"))) : st.r2 != null ? el("div", { class: "gl-note"')
    d.sub('extra: e.extrapolated };', 'extra: e.extrapolated, raw: !!use.auto };')
    d.sub('(reading.extra ? " This band is outside the ladder." : "")', '(reading.extra ? " This band is outside the ladder." : "") + (reading.raw ? " The ladder has not been checked yet." : "")')
    d.sub('`Found all ${m.hits} bands. Check each marker.`', '`Found ${m.hits} bands. Check them against your ladder.`')
    # turning the photo after the ladder was placed: look for the bands again
    d.sub('      if (step === "image" && id !== "image" && !whole()', '''      if (step === "image" && id !== "image" && p.photo.rot !== rot0) { const l = p.ladders.filter(q => E.placed(q).length); if (l.length) { l.forEach(q => q.lane && p.image ? place(q, true) : E.unplace(q)); hist.commit(p); save(); toast("The photo was turned. Check the ladder markers."); } }
      if (id === "image") rot0 = p.photo.rot;
      if (step === "image" && id !== "image" && !whole()''')
    d.sub('live = false, busy = false, wide = false;', 'live = false, busy = false, wide = false, rot0 = 0;')
    # find lanes button
    d.sub('el("button", { class: "gl-btn wide", onclick: () => layouts(false) }', 'p.image ? el("button", { class: "gl-btn wide", onclick: findLanes }, ic("wand", 20), "Find lanes in the photo") : null,\n            el("button", { class: "gl-btn wide", onclick: () => layouts(false) }')
    d.sub('    // Brightness down a lane, read from the untouched photo.', '''    // Reads the cropped gel from the untouched photo, small, and asks the engine where the lanes are.
    function findLanes() {
      if (!img || !p.image) return toast("The photo is still opening.");
      const r = p.crop, W = 480, H = Math.round(E.clamp(W * r.h / r.w, 200, 700)), c = canvas(W, H), x = c.getContext("2d", { willReadFrequently: true });
      x.scale(W / r.w, H / r.h); x.translate(-r.x, -r.y); putPhoto(x, img.work); const d = x.getImageData(0, 0, W, H).data, v = new Float32Array(W * H); free(c);
      for (let i = 0; i < v.length; i++) v[i] = d[i * 4 + 3] < 200 ? NaN : 0.3 * d[i * 4] + 0.59 * d[i * 4 + 1] + 0.11 * d[i * 4 + 2];
      const f = E.findLanes(v, W, H);
      if (!f) return toast("The lanes could not be found. Pick the number instead.");
      wheelN = E.clamp(f.n, 2, 20); E.setLanes(p, f.at.map(q => r.x + q / W * r.w), f.width / W * r.w); if (f.top != null) { p.lanes.top = r.y + f.top / H * r.h; p.lanes.bottom = r.y + f.bottom / H * r.h; } buzz(12); changed(); render(true); fit(true); toast("Found " + f.n + " lanes. Drag any that are off.");
    }
    // Brightness down a lane, read from the untouched photo.''')
    d.sub('const spec = E.exampleSpec(', 'wheelN = 7; const spec = E.exampleSpec(')
    d.sub('lad = all.find(l => l.cat === "protein") || all[0];', 'lad = all.find(l => l.cat === "protein" && !l.custom) || all[0];')
    d.sub('toast("A made-up gel. The first lane is " + lad.name + ".")', 'toast("A made-up gel, with " + lad.name.split(" ")[0] + " in lane 1")')
    d.sub('"Ladder presets")))),', '"Choose a ladder")))),')
    d.cut('    function presets(l) {', '    function read(q) {', R('presets.js'))
    d.sub('header("New gel", home2)', 'header("New gel", home2, null)')

    # ---- lane labels: own offsets, a lock for angle and size, and a page that always holds them
    d.sub('font: 14, bold: true, rot: 0 },\n      ladders', 'font: 14, bold: true, rot: 0, dx: 0, dy: 0, lock: false },\n      ladders')
    d.sub('if (rot === 0 && l.length > 1) {', 'if (rot === 0 && !L.lock && l.length > 1) { // locked: exactly the angle and size that were chosen')
    d.sub('text: q.name, x: q.x, y: rot === 0 ? y : y - 1,', 'text: q.name, x: q.x + (L.dx || 0) + (q.ox || 0), y: (rot === 0 ? y : y - 1) - (L.dy || 0) - (q.oy || 0),')
    d.cut('  function labelHeight(p, measure) {', '  // A saved layout keeps', """  // The space a label really takes on the page, whatever its angle and wherever it was moved.
  function labelBox(i, size, rot) {
    const h = size * 0.6, k = 0.7072;
    return rot === 0 ? { x: i.x - i.w / 2, y: i.y - size * 1.1, w: i.w, h: size * 1.25 } : rot === 45 ? { x: i.x - h * k, y: i.y - (i.w + h) * k, w: (i.w + 2 * h) * k, h: (i.w + 2 * h) * k } : { x: i.x - h, y: i.y - i.w, w: 2 * h, h: i.w + 1 };
  }
  const labelBoxes = (p, measure) => { const o = layoutLabels(p, measure); return o.items.map(i => Object.assign(labelBox(i, o.size, o.rot), { id: i.id })); };
  // Grows the page, even one the user sized by hand, until every lane label is on it. Labels are never cut off in the picture.
  function holdLabels(p, measure) {
    const g = p.page, m = 8; let x = g.x, y = g.y, x1 = g.x + g.w, y1 = g.y + g.h;
    if (p.lanes.list.length) labelBoxes(p, measure).forEach(b => { x = Math.min(x, b.x - m); y = Math.min(y, b.y - m); x1 = Math.max(x1, b.x + b.w + m); y1 = Math.max(y1, b.y + b.h + m); });
    Object.assign(g, { x, y, w: x1 - x, h: y1 - y }); return p;
  }
  const resetLabels = p => { p.lanes.dx = p.lanes.dy = 0; p.lanes.list.forEach(l => { delete l.ox; delete l.oy; }); return p; };
""")
    d.cut('      const L = p.lanes.list.length ? layoutLabels(p, measure) : null;', '      const wl = axisWidth(p, "left", measure)', '      if (p.lanes.list.length) labelBoxes(p, measure).forEach(add);\n')
    d.sub('font: L.font, bold: L.bold, rot: L.rot,\n', 'font: L.font, bold: L.bold, rot: L.rot, dx: L.dx, dy: L.dy, lock: L.lock,\n')
    d.sub('x: (l.x - c.x) / c.w, pinned: l.pinned })) };', 'x: (l.x - c.x) / c.w, pinned: l.pinned, ox: l.ox || 0, oy: l.oy || 0 })) };')
    d.sub('font: y.font, bold: y.bold, rot: y.rot,\n', 'font: y.font, bold: y.bold, rot: y.rot, dx: y.dx || 0, dy: y.dy || 0, lock: !!y.lock,\n')
    d.sub('x: c.x + l.x * c.w, pinned: l.pinned })) };', 'x: c.x + l.x * c.w, pinned: l.pinned, ox: l.ox || 0, oy: l.oy || 0 })) };')
    d.sub('rot: O(L.rot, [0, 45, 90]),', 'rot: O(L.rot, [0, 45, 90]), dx: N(L.dx, 0, -400, 400), dy: N(L.dy, 0, -400, 400), lock: !!L.lock,')
    d.sub('x: N(l.x, 0), pinned: !!l.pinned }; }) };', 'x: N(l.x, 0), pinned: !!l.pinned, ox: N(l.ox, 0, -2000, 2000), oy: N(l.oy, 0, -2000, 2000) }; }) };')
    d.sub('contrast: N(q.contrast, 0, -100, 100) };', 'contrast: N(q.contrast, 0, -100, 100), lock: !!q.lock };')
    d.sub('laneRect, layoutLabels,', 'laneRect, layoutLabels, labelBoxes, holdLabels, resetLabels,')
    d.sub('    t("axis labels keep their distance', """    t("locked labels keep the angle and size that were chosen", () => { const p = makeLanes(P(), 7); p.lanes.list.forEach(l => { l.name = "Knockout 24 h"; }); const a = layoutLabels(p, M); p.lanes.lock = true; const b = layoutLabels(p, M); return a.rot === 45 && b.rot === 0 && b.size === 14 && b.adjusted === null; });
    t("labels move together and one by one, and survive a save", () => { const p = makeLanes(P(), 3), y = layoutLabels(p, M).items; p.lanes.dx = 5; p.lanes.dy = 9; p.lanes.list[1].ox = -3; p.lanes.list[1].oy = 4; const q = layoutLabels(clean(copy(p)), M).items; resetLabels(p); const z = layoutLabels(p, M).items; return near(q[0].x, y[0].x + 5) && near(q[0].y, y[0].y - 9) && near(q[1].x, y[1].x + 2) && near(q[1].y, y[1].y - 13) && near(z[1].x, y[1].x); });
    t("the page always holds every label, at any angle, even when sized by hand", () => [0, 45, 90].every(rot => { const p = makeLanes(P(), 7); p.lanes.list.forEach((l, i) => { l.name = "Knockout sample number " + i; }); Object.assign(p.lanes, { rot, lock: true, font: 22, dy: 30, dx: 20 }); Object.assign(p.page, { x: p.crop.x, y: p.crop.y, w: p.crop.w, h: p.crop.h, auto: false }); holdLabels(p, M); const g = p.page; return labelBoxes(p, M).every(b => b.x >= g.x && b.y >= g.y && b.x + b.w <= g.x + g.w && b.y + b.h <= g.y + g.h); }));
    t("axis labels keep their distance""")
    # ---- ui: label position, drag a name, 0 degrees, lock
    d.sub('E.autoPage(p, measure); if (hist.commit(p)) save();', 'E.autoPage(p, measure); if (step === "lanes") E.holdLabels(p, measure); if (hist.commit(p)) save();')
    d.sub("""p.lanes.rot, v => { p.lanes.rot = v; hintBox(); })], true);""", """p.lanes.rot, v => { p.lanes.rot = v; view.auto = true; hintBox(); }),
      toggle("Lock size and angle", !!p.lanes.lock, v => { p.lanes.lock = v; view.auto = true; hintBox(); }, "lock"), el("p", { class: "gl-hint", style: "max-width:300px;margin-bottom:6px" }, "Unlocked, long names shrink or slant so they do not touch."),
      slider({ label: "Up, down", min: -60, max: 120, def: 0, snap: 180, get: () => p.lanes.dy || 0, set: v => { p.lanes.dy = v; view.auto = true; } }), slider({ label: "Side to side", min: -60, max: 60, def: 0, snap: 180, get: () => p.lanes.dx || 0, set: v => { p.lanes.dx = v; view.auto = true; } }),
      el("button", { class: "gl-btn wide", style: "margin:6px 0 4px", onclick: () => { E.resetLabels(p); view.auto = true; buzz(); changed(); layers[layers.length - 1].close(null); } }, ic("restore", 18), "Put labels back")], true);""")
    d.sub('laneHint(L), el("div", { class: "gl-list" }', 'laneHint(L), el("p", { class: "gl-hint" }, "Drag a name on the picture to move just that one. The settings button above moves them all."), el("div", { class: "gl-list" }')
    d.sub('const n = !hidden && nearest(laneKnobs(), q, 24); if (!n) return', """const n = !hidden && nearest(laneKnobs(), q, 24);
        if (!n && p.lanes.list.length) { // a lane name: drag it anywhere
          const pad = b => ({ dx: Math.max(0, (34 / view.k - b.w) / 2), dy: Math.max(0, (34 / view.k - b.h) / 2) }), far = b => Math.hypot(b.x + b.w / 2 - q.x, b.y + b.h / 2 - q.y);
          const b = E.labelBoxes(p, measure).filter(b => { const m = pad(b); return q.x >= b.x - m.dx && q.x <= b.x + b.w + m.dx && q.y >= b.y - m.dy && q.y <= b.y + b.h + m.dy; }).sort((u, v) => far(u) - far(v))[0];
          if (b) { const l = lane(b.id), ox = l.ox || 0, oy = l.oy || 0; laneSel = l.id; buzz(); return { tap: () => render(), end: () => { view.auto = true; render(); }, move: (m, dx, dy) => { l.ox = ox + dx; l.oy = oy - dy; if (Math.abs(l.ox) < 3 / view.k) l.ox = 0; if (Math.abs(l.oy) < 3 / view.k) l.oy = 0; } }; }
        }
        if (!n) return""")
    d.sub('  const I = {\n', '  const I = {\n    lock: "M6 11h12v9H6zM8.500 11V8a3.500 3.500 0 0 1 7 0v3",\n')
    d.sub('        const nudge = d => el("button"', """        const fixed = !!p.photo.lock, still = n => { if (fixed) { n.style.opacity = 0.45; n.querySelectorAll("input,button").forEach(k => { k.disabled = true; }); } return n; };
        const zero = el("button", { class: "gl-btn", style: "flex:1;padding:6px", "aria-label": "Set the turn to 0 degrees", "aria-pressed": String(p.photo.rot === 0), onclick: () => { E.rotatePhoto(p, 0); buzz(); changed(); render(); } }, "0°");
        const nudge = d => el("button\"""")
    d.sub('return [slider({ label: "Rotate"', 'return [still(slider({ label: "Rotate"')
    d.sub('set: v => E.rotatePhoto(p, v) }), el("div", { class: "gl-row" }, nudge(-1), nudge(-0.2), nudge(0.2), nudge(1)),', 'set: v => E.rotatePhoto(p, v) })), still(el("div", { class: "gl-row", style: "gap:6px" }, nudge(-1), nudge(-0.2), zero, nudge(0.2), nudge(1))),\n          toggle("Lock photo", fixed, v => { p.photo.lock = v; setTimeout(render, 0); }, "lock"), fixed ? el("p", { class: "gl-hint" }, "The turn, crop and position stay as they are. Pinch and drag now only move your view.") : null,')
    d.sub('"Double-tap a name to reset it. Drag or pinch the photo to move or resize it."', 'fixed ? "Double-tap a name to reset it." : "Double-tap a name to reset it. Drag or pinch the photo to move or resize it."')
    d.sub('        if (!p.image) return pan();\n', '        if (!p.image || p.photo.lock) return pan();\n')
    d.sub('photo: step === "image" && !!p.image && inside', 'photo: step === "image" && !!p.image && !p.photo.lock && inside')
    d.sub('if (step === "image" && p.image) frame(c, p.crop, "#1F6FB2", 13);', 'if (step === "image" && p.image) { if (p.photo.lock) line(c, [[sx(p.crop.x), sy(p.crop.y)], [sx(p.crop.x + p.crop.w), sy(p.crop.y)], [sx(p.crop.x + p.crop.w), sy(p.crop.y + p.crop.h)], [sx(p.crop.x), sy(p.crop.y + p.crop.h)], [sx(p.crop.x), sy(p.crop.y)]], "#1F6FB2", 2); else frame(c, p.crop, "#1F6FB2", 13); }')
    d.sub('onclick: () => { E.rotate90(p);', 'onclick: () => { if (p.photo.lock) return toast("The photo is locked. Unlock it in the Image step."); E.rotate90(p);')
    # the label controls live in the panel, not in a pop-up: a pop-up would hide the very labels being moved
    d.sub('const laneSettings = a => menu(a, () => [slider({ label: "Font size"', """let namesOpen = false;
    const laneSettings = () => { namesOpen = !namesOpen; sheetH = null; render(namesOpen); };
    const nameCard = () => el("div", { class: "gl-box" + (namesOpen ? " open" : " shut") }, el("button", { class: "gl-namehead", "aria-expanded": String(namesOpen), onclick: laneSettings }, el("b", null, "Lane names"), el("span", null, p.lanes.rot + "°, size " + p.lanes.font + (p.lanes.lock ? ", locked" : "")), ic(namesOpen ? "up" : "down", 20)), !namesOpen ? null : [slider({ label: "Font size\"""")
    d.sub('layers[layers.length - 1].close(null); } }, ic("restore", 18), "Put labels back")], true);', 'render(); } }, ic("restore", 18), "Put names back")]);')
    d.sub('laneHint(L), el("p", { class: "gl-hint" }, "Drag a name on the picture to move just that one. The settings button above moves them all."),', 'nameCard(), laneHint(L), el("p", { class: "gl-hint" }, "Drag a name on the picture to move just that one."),')
    d.sub('const hintBox = () => {', 'const hintBox = () => { const h = body.querySelector(".gl-namehead span"); if (h) h.textContent = p.lanes.rot + "°, size " + p.lanes.font + (p.lanes.lock ? ", locked" : "");')
    d.sub('style: "max-width:300px;margin-bottom:6px" }', 'style: "margin-top:-6px" }')
    d.sub('el("span", { class: "gl-cap", style: "margin:6px 0" }, "Label rotation"), seg("Label rotation"', 'el("div", { class: "gl-row" }, el("span", { class: "lab" }, "Angle"), el("span", { class: "sp" }), seg("Label rotation"')
    d.sub('p.lanes.rot = v; view.auto = true; hintBox(); }),', 'p.lanes.rot = v; view.auto = true; hintBox(); })),')
    (H / 'out').mkdir(exist_ok=True); (H / 'out' / 'benchside-gel-labeller.html').write_text(d.t); return d

# ------------------------------------------------------------------ measure
def measure():
    d = Doc('measure')
    guide = [
        ["What is this tool for?", "Measuring things in a photo: lengths, areas and colour regions, in real units, with a scale bar for the figure. Seedlings, colonies, wounds, gels and micrographs all work."],
        ["How do I take a good photo?", "Lay a ruler, or anything whose size you know, flat beside the object. Hold the phone straight above it, not at an angle, and fill the frame."],
        ["How do I set the scale?", "Drag the two ends of the line onto marks a known distance apart, then type that distance. Use the longest stretch you can. For microscope images, type the pixel size instead."],
        ["What can I measure?", "A line, a rectangle, an ellipse, an outline you draw with a finger, or every pixel of one colour. Drag the round handles to fit a shape, and drag its middle to move it."],
        ["What does “not placed yet” mean?", "The shape is still where it first appeared. It is left out of the saved picture and the copied table until you move it, so a made-up number cannot slip into your results."],
        ["How exact is it?", "Tap How exact is this? under a line. It counts about one pixel at each end, plus the same for the reference line. Tilt and lens distortion are not corrected, so things at another height than the ruler read wrong."],
        ["What does colour region do?", "It selects every pixel close to the colour you tap. Tolerance sets how close, and Connected only keeps the patch you tapped. Even lighting matters more than anything else here."],
        ["How do I get my numbers out?", "Copy results puts a table on the clipboard, with six figures, for a spreadsheet. Export image saves the picture with the measurements and scale bar."]]
    common(d, 'pm', '#measureRoot', '--g14', dict(
        LEAD=json.dumps("Set the scale once from something you know the length of, then measure anything lying flat beside it."),
        GUIDE=json.dumps(guide, ensure_ascii=False), TOOLID='"photo-measure"', GTITLE='"Photo Measure guide"', TITLE='"Photo Measure"', MARK='"ruler"', MARKCSS='',
        NEWLABEL='"New measurement"', NONE='"No measurements yet"', BLURB='"Photograph something beside a ruler, set the scale, and measure lengths, areas and colours."', EGLABEL='"Example measurement"', EXTRAMENU='',
        SUB='q => !q.scale.set ? "Scale not set" : some(q.shapes.filter(s => !s.fresh).length, "measurement", "measurements")'))
    # icons that were already in this file win over the shared ones
    for k in ('sort', 'star'): d.t = re.sub(r' ' + k + r': "[^"]*",', '', d.t, count=1)
    d.sub('const editMenu = a => menu(a, c => [', 'const editMenu = a => p && menu(a, c => [mi(c, "guide", "Tool guide", guide), ')
    d.sub(': t.width + " × " + t.height + " · " + t.area; }', ': (t.width.split(" ").pop() === t.height.split(" ").pop() ? t.width.split(" ").slice(0, -1).join(" ") : t.width) + " × " + t.height + " · " + t.area; }')
    # a shape nobody has placed is not a result
    d.sub('p.shapes.forEach(s => {\n      const t = texts(p, s), nm', 'p.shapes.forEach(s => {\n      if (o.placed && s.fresh) return;\n      const t = texts(p, s), nm')
    d.sub('.concat(p.shapes.map((s, i) => { const v = values(p, s);', '.concat(p.shapes.map((s, i) => { if (s.fresh) return null; const v = values(p, s);')
    d.sub('n(v.share * 100)].join(","); })).join("\\r\\n")', 'n(v.share * 100)].join(","); }).filter(Boolean)).join("\\r\\n")')
    d.sub('measure, { labels: p.out.labels, bar: p.out.bar })', 'measure, { labels: p.out.labels, bar: p.out.bar, placed: true })')
    d.sub('el("small", null, nm), el("b", { "data-v": s.id }', 'el("small", null, nm, s.fresh ? el("span", { class: "pm-wait-tag" }, "not placed yet") : null), el("b", { "data-v": s.id }')
    d.sub('p.shapes.length ? el("button", { class: "pm-btn wide", onclick: copyResults }', 'p.shapes.some(s => !s.fresh) ? el("button", { class: "pm-btn wide", onclick: copyResults }')
    d.sub('          el("button", { class: "pm-btn main wide", onclick: () => { close(); exportPNG(); } }', '          ...(p.show && p.shapes.some(q => q.fresh) ? [note("info", some(p.shapes.filter(q => q.fresh).length, "shape has", "shapes have") + " not been placed yet and will be left out.")] : []),\n          el("button", { class: "pm-btn main wide", onclick: () => { close(); exportPNG(); } }')
    d.sub('    t("undo and redo"', '''    t("a shape nobody placed stays out of the table and the picture", () => { const p = P(1000, 800, 0.05); p.bar.on = false; p.shapes = [defaultShape("line", { x: 0, y: 0, w: 900, h: 700 }), newShape("line", { x1: 0, y1: 0, x2: 100, y2: 0 })]; return csv(p).split("\\r\\n").length === 3 && scene(p, 1, W, { placed: true }).filter(o => o.t === "text").length === 1 && scene(p, 1, W).filter(o => o.t === "text").length === 2; });
    t("undo and redo"''')
    # the reference line is only drawn while the scale is being set
    d.cut('refLine(c, true); else if (p.tool === "scale"', '\n      const a = p.tool === "measure"', 'refLine(c, true);')
    # a crop can leave no room for the scale bar: shorten it to a round length instead of dropping it silently
    d.sub('const b = E.barGeometry(p, E.exportUnit(p)); if (!b.fits || b.length < E.visible(p).w * 0.06) { const t = E.visible(p).w * 0.25 * p.scale.upp, e = Math.pow(10, Math.floor(Math.log10(t))); p.bar.length = +((t / e >= 5 ? 5 : t / e >= 2 ? 2 : 1) * e).toPrecision(6); } }', 'const b = E.barGeometry(p, E.exportUnit(p)); if (!b.fits || b.length < E.visible(p).w * 0.06) roundBar(); }')
    d.sub('    function finish() {', '''    function roundBar() { // about a quarter of the picture, as 1, 2 or 5 times a power of ten
      const t = E.convert(E.visible(p).w * 0.25 * p.scale.upp, p.scale.unit, p.bar.unit), e = Math.pow(10, Math.floor(Math.log10(t))); p.bar.length = +((t / e >= 5 ? 5 : t / e >= 2 ? 2 : 1) * e).toPrecision(6);
    }
    function finish() {''')
    d.sub('buzz(12); const q = p; await settle(); if (p !== q) return; changed(); go("crop"); render();', 'buzz(12); const q = p; await settle(); if (p !== q) return; let cutBar = ""; if (p.bar.on && !E.barGeometry(p, E.exportUnit(p)).fits) { roundBar(); p.bar.corner = calmCorner(); cutBar = " The scale bar is now " + E.fmt(p.bar.length, 6) + " " + p.bar.unit + "."; } changed(); go("crop"); render();')
    d.sub(' back." : "Cropped. The scale is unchanged.");', ' back." : "Cropped. The scale is unchanged." + cutBar);')
    # the scale bar starts in the calmest corner, not on top of the ruler
    d.sub('      p.tool = "scale"; go("measure"); changed();', '      if (first) p.bar.corner = calmCorner();\n      p.tool = "scale"; go("measure"); changed();')
    d.sub('    const PANES = {', '''    function calmCorner() { // the corner where the photo varies least under the bar
      if (!img) return "br"; const s = img.sel, keep = p.bar.corner, d = s.data; let best = null;
      ["br", "bl", "tl", "tr"].forEach(k => { p.bar.corner = k; const g = E.barGeometry(p, E.exportUnit(p)), u = E.exportUnit(p), x0 = Math.max(0, Math.floor((g.x1 - 8 * u) * s.q)), x1 = Math.min(s.w, Math.ceil((g.x2 + 8 * u) * s.q)), y0 = Math.max(0, Math.floor((g.ty - 12 * u) * s.q)), y1 = Math.min(s.h, Math.ceil((g.y + 8 * u) * s.q)); let n = 0, a = 0, b = 0;
        for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) { const i = (y * s.w + x) * 4, v = 0.3 * d[i] + 0.59 * d[i + 1] + 0.11 * d[i + 2]; n++; a += v; b += v * v; }
        const sd = n ? Math.sqrt(Math.max(0, b / n - (a / n) * (a / n))) : 1e9; if (!best || sd < best.sd * 0.8) best = { k, sd }; });
      p.bar.corner = keep; return best.k;
    }
    const PANES = {''')
    d.sub('"Example seedling")) toast("A drawn example. The ruler is marked in centimetres.")', '"Example seedling")) toast("A drawn example with a centimetre ruler")')
    d.sub('"Export image"), el("span"', '"Export image"), el("span"', 0) if False else None
    (H / 'out').mkdir(exist_ok=True); (H / 'out' / 'benchside-photo-measure.html').write_text(d.t); return d

def finish(name):
    # Figtree itself, and only the four weights BenchSide uses (the uploads asked for 650, 750 and 800, which the app has no files for)
    import base64
    f = H / 'out' / name; t = f.read_text(); i, j = t.index('<style id="skin">'), t.index('</style>')
    css = re.sub(r'font-weight:(650)', 'font-weight:600', t[i:j]); css = re.sub(r'font-weight:(750|800)', 'font-weight:700', css); t = t[:i] + css + t[j:]
    t = t.replace('font-weight:" + (b.ref ? 800 : 600)', 'font-weight:" + (b.ref ? 700 : 600)')
    faces = ''.join('@font-face{font-family:Figtree;font-style:normal;font-weight:%s;font-display:swap;src:url(data:font/woff2;base64,%s) format("woff2")}\n' % (w, base64.b64encode((REPO / 'docs' / 'fonts' / ('figtree-latin-%s-normal.woff2' % w)).read_bytes()).decode()) for w in (400, 500, 600, 700))
    t = t.replace('<!-- ===== 1. skin', '<!-- ===== 0. fonts: only for running this file alone; the app already has Figtree ===== -->\n<style id="fonts">\n' + faces + '</style>\n<!-- ===== 1. skin', 1)
    f.write_text(t)

gel(); measure(); finish('benchside-gel-labeller.html'); finish('benchside-photo-measure.html'); 
# ------------------------------------------------------------------ the preview page: both tools in one place, split into files
V = H / 'preview'; (V / 'tools').mkdir(parents=True, exist_ok=True)
for name, short in (('benchside-gel-labeller.html', 'gel'), ('benchside-photo-measure.html', 'measure')):
    t = (H / 'out' / name).read_text(); block = lambda tag, i: re.search(r'<%s id="%s">\n(.*?)</%s>' % (tag, i, tag), t, re.S).group(1)
    (V / 'tools' / (short + '.css')).write_text(block('style', 'skin'))
    (V / 'tools' / (short + '.js')).write_text('\n'.join(block('script', i) for i in ('engine', 'host-defaults', 'ui')))
    (V / 'tools' / 'fonts.css').write_text(block('style', 'fonts'))
(V / 'index.html').write_text(R('preview.html'))

# ------------------------------------------------------------------ the app: one script per tool, styles inside, no ladder stand-in (js/labtools.js supplies the real list)
APP = REPO / 'docs' / 'js'
def app(short, out, css, note):
    js = (V / 'tools' / (short + '.js')).read_text()
    if short == 'gel':
        i = js.index("  /* Stand-in for the Ladders tool"); j = js.index('})();', i); js = js[:i].rstrip() + '\n' + js[j:]
        js += '\n/* The ready-made ladders, copied from tools/parts/ladders_head.js so both tools show the same list. */\nwindow.BENCH_LADDERS = [\n' + R('ladders.json') + '\n];\n'
    style = (V / 'tools' / (short + '.css')).read_text(); assert '`' not in style and '${' not in style and '\\' not in style
    (APP / out).write_text('/* BenchSide: %s. Built by tools/newtools/build.py; edit the parts there, not this file. */\n' % note + js + '\nwindow.%s = `\n%s`;\n' % (css, style))
app('gel', 'gel.js', 'BENCH_GEL_CSS', 'Gel / Blot labeller'); app('measure', 'photo-measure.js', 'BENCH_MEASURE_CSS', 'Photo Measure')
print('built')
