    // The Ladders tool's list, drawn the way the Ladders tool draws it.
    const BANDCOL = { orange: "#D97A2B", green: "#3E9B5C", pink: "#C84B84", dna: "#1F5F86", protein: "#2F7FB0", rna: "#8A2F5B" };
    const num = n => (+n).toLocaleString("en-US", { maximumFractionDigits: 3 });
    function ladderHit(q, w) { // words in the name or maker, a catalogue number, or a band size ("500", "1 kb")
      if (!w) return true; const m = /^(\d+(?:[.,]\d+)?)\s*(kb|k|bp|nt|kda|da)?$/.exec(w);
      if (m) { let n = parseFloat(m[1].replace(",", ".")); if (m[2] === "kb" || m[2] === "k") n *= 1000; if (m[2] === "da") n /= 1000; if (q.bands.some(b => Math.abs(b[0] - n) < 1e-9)) return true; }
      const hay = [q.name, q.maker, q.no].join(" ").toLowerCase(); return w.split(/\s+/).every(k => hay.includes(k));
    }
    function thumbLane(q) { const s = q.bands.map(b => Math.log10(b[0])), hi = Math.max(...s), span = Math.max(0.01, hi - Math.min(...s)); return el("i", { "aria-hidden": "true" }, q.bands.map((b, i) => el("u", { style: `top:${(8 + (hi - s[i]) / span * 84).toFixed(1)}%;height:${b[1] ? 3.5 : 2}px;background:${BANDCOL[b[2]] || BANDCOL[q.cat === "other" ? (q.unit === "kDa" ? "protein" : "dna") : q.cat]}` }))); }
    function presets(l) {
      let cat = (l.preset && (ladders().get(l.preset) || {}).cat) || l.cat; const KIND = [["dna", "DNA"], ["protein", "Protein"], ["rna", "RNA"], ["other", "Other"]];
      sheet("Choose a ladder", (s, close, top) => {
        const inp = el("input", { class: "gl-in", type: "search", placeholder: "Name, maker or band size", "aria-label": "Search ladders", autocomplete: "off" }), cats = el("div", { class: "gl-cats", role: "group", "aria-label": "Kind of ladder" }); top.className = "find"; top.append(inp, cats);
        const fill = () => {
          const w = inp.value.trim().toLowerCase(), all = ladders().list().filter(q => ladderHit(q, w)), n = c => all.filter(q => q.cat === c).length; if (w && !n(cat)) cat = KIND.map(c => c[0]).find(n) || cat;
          cats.replaceChildren(...KIND.map(c => el("button", { "aria-pressed": String(cat === c[0]), onclick: () => { cat = c[0]; buzz(5); fill(); s.scrollTop = 0; } }, c[1] + " · " + n(c[0]))));
          const rows = all.filter(q => q.cat === cat).map(q => el("button", { class: "gl-lad" + (q.id === l.preset ? " on" : ""), "aria-pressed": String(q.id === l.preset), onclick: () => { close(); E.presetBands(l, q); place(l); changed(); render(); } }, thumbLane(q), el("span", null, el("b", null, q.name), el("small", null, [q.maker, q.no].filter(Boolean).join(" · ")), q.note ? el("small", null, q.note) : null, el("em", null, el("strong", null, num(q.bands[q.bands.length - 1][0]) + "–" + num(q.bands[0][0]) + " " + q.unit), q.bands.length + " bands", q.chk ? el("q", null, "Not confirmed") : null)), q.id === l.preset ? ic("check", 20) : ic("next", 18)));
          s.replaceChildren(...(rows.length ? rows : [el("p", { class: "gl-hint", style: "text-align:center;padding:20px 8px;font-size:16px" }, "No ladder matches. Try a maker, or a band size such as 500 or 1 kb. You can also type your own bands.")]), el("p", { class: "gl-hint", style: "font-size:13px" }, "This is your Ladders tool’s list. Lots differ, so check the sheet that came with yours."));
        };
        inp.oninput = fill; fill();
      });
    }
