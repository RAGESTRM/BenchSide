/* Looks: the paint of the app, kept apart from the app itself, like a wallpaper.
 *
 * Three layers, and each only knows the one below it:
 *   1. the app      what is on a screen, where it sits, what a tap does. It never asks which look is on.
 *   2. the parts    this file. It says which things are a card, a button, a field, a track … (their "part").
 *   3. a look       docs/looks/NAME.js. A table of values for those parts: colours, outlines, corners, shadows.
 *
 * A look may never move, hide, resize or add anything. LAYOUT below refuses a look that tries, so a new look cannot
 * break a screen. "ink" is the app as it was drawn: with it on, nothing in this file touches a page.
 * Checked by tools/checks/looks_tap.py. How to make one: docs/looks/README.md. */
(function () {
  "use strict";
  const html = document.documentElement, looks = [], LS = "benchside.look";
  const LAYOUT = /(?:^|[;{\s])(?:display|visibility|pointer-events|position|z-index|inset|top|left|right|bottom|(?:min-|max-)?(?:width|height)|margin|padding|gap|flex|grid|order|float|overflow|clip|clip-path|content|font-size|line-height|letter-spacing|white-space|transform|translate|scale|zoom|touch-action|user-select|border-width|border)(?:-[a-z-]+)?\s*:/i;
  const PARTS = ["bg", "paper", "line", "edge", "card", "card-sh", "inset", "btn", "btn-edge", "btn-sh", "press", "main", "main-edge", "main-sh", "on", "pour", "on-edge", "on-sh", "field", "field-edge", "track", "track-sh",
    "tint-edge", "tint-sh", "dash", "sheet", "sheet-edge", "sheet-sh", "head", "blur"];

  /* What each part is called on the app's own pages, in the calculator, the calendar, the gel and photo tools. Tool screens
     carry their part on the element (data-k), written there by tag(). */
  const INPUTS = "input:is([type=text],[type=number],[type=email],[type=search],[type=password],[type=time],[type=date],:not([type])),select,textarea";
  const WHO = {
    card: { page: ".card,.tip,.goon,.pcardn,.recent a,.stat,.scard,.tcard,.counter,.minitable,.set2 .sgroup,.dtcard,.dtlink,.dtsec,.clipask,.ringcard,#runBanner a,.askbar,.xpplate,.xpt-w,.askpage .msg:not(.user)", calc: ".ans,.hc,.tbl,.sci .screen", cal: ".card", lab: ".gl-box,.gl-card,.gl-lad,.gl-meas,.pm-card" },
    btn: { page: ".btn:not(.primary,.ghost,.danger),.iconbtn,header.top .sync,.hi .heroshuf,.rbt button,.chip:not([aria-pressed=true]),.miniplay,.fonts button:not([aria-checked=true]),.xpenz button,.sbtn:not(.pri,.primary,.danger)", calc: ".k:not(.op,.eq,.fn,.f,.del,.sh,.al),.chips button,.ghost,.modechip,.seg button:not([aria-pressed=true],[aria-checked=true],.on),.shd .cl,.sq,.stp button,.ms button,.dec button,.tabs button:not([aria-selected=true],[aria-pressed=true],.on),.vgrid button", cal: ".shx", lab: ".gl-b,.gl-btn:not(.main,.on),.gl-ib,.gl-tools button:not([aria-pressed=true],.on),.gl-seg button:not([aria-pressed=true],[aria-checked=true],.on),.gl-cats button:not([aria-pressed=true],[aria-selected=true],.on),.gl-item,.gl-swatch,.pm-b,.pm-btn:not(.main,.on),.pm-ib,.pm-kinds button:not([aria-pressed=true],.on),.pm-seg button:not([aria-pressed=true],[aria-checked=true],.on),.pm-item,.pm-swatch,.pm-pad .bar button:not(.done),.pm-pad .keys button" },
    main: { page: ".btn.primary,.asksend,.askgo,.dtnew,.sbtn.pri", lab: ".gl-btn.main,.pm-btn.main" },
    on: { page: ".chip[aria-pressed=true],.segbtn[aria-checked=true],.seg-pill,.fonts [aria-checked=true],.set2 .profcard", calc: ".go,.nm", cal: ".vtoggle .ind,.today .n" },
    pour: { page: ".towel .stplus", calc: ".k.op,.k.eq" }, // liquid-coloured buttons that are not a choice
    field: { page: ":is(" + INPUTS + "):not(.towel input,.askbar textarea,.askbar input,table input,table select),.home .searchbar,.stepper button", calc: ".cv select,.find,textarea", lab: ".gl-in,.gl-sel select,.pm-in,.pm-sel select,.pm-num", board: ".fld" },
    track: { page: ".seg,.seg3", cal: ".vtoggle" },
    tint: { page: ".tgrid .tic,.pcardn .tic,.set2 .srow .sic,header.top .hdrcenter .hic,.tip .ticon,.betapill,.dtex i,.set2 .avatarbtn", calc: ".tile,.k:is(.fn,.f,.del,.sh,.al)", lab: ".gl-eg i,.pm-eg i" },
    dash: { page: ".tipn,.towel .stcarry", lab: ".gl-eg,.pm-eg" },
    sheet: { page: ".sheet,.swpop,.pm", calc: ".sheet,.pop", cal: ".sheet", lab: ".gl-dlg,.gl-menu,.gl-up,.pm-dlg,.pm-menu,.pm-up" },
    head: { page: "header.top" },
    here: { page: "nav.tabs a[aria-current=page] svg" } // the page you are on, floating in the liquid
  };
  const v = (n, d) => `var(--k-${n}${d ? "," + d : ""})`;
  /* What a look's values do to each part. Paint only; sizes stay as the app set them. */
  const DO = {
    card: `border-color:${v("edge")}!important;background:${v("card")}!important;box-shadow:${v("card-sh", "none")}!important`,
    btn: `border-color:${v("btn-edge", v("edge"))}!important;background:${v("btn")}!important;box-shadow:${v("btn-sh", "none")}!important`,
    main: `border-color:${v("main-edge", "transparent")}!important;background:${v("main", "var(--accent)")}!important;box-shadow:${v("main-sh", "none")}!important`,
    on: `border-color:${v("on-edge", "transparent")}!important;background:${v("on", "var(--chosen)")}!important;box-shadow:${v("on-sh", "none")}!important`,
    pour: `border-color:${v("on-edge", "transparent")}!important;background:${v("pour", "var(--amb)")}!important;box-shadow:${v("on-sh", "none")}!important`,
    field: `border-color:${v("field-edge", "transparent")}!important;background-color:${v("field")}!important;box-shadow:none!important`,
    track: `border-color:transparent!important;background:${v("track")}!important;box-shadow:${v("track-sh", "none")}!important`,
    tint: `border-color:${v("tint-edge", "transparent")}!important;box-shadow:${v("tint-sh", "none")}!important`,
    dash: `border-color:${v("dash", v("line"))}!important`,
    sheet: `border-color:${v("sheet-edge", "transparent")}!important;background:${v("sheet")}!important;box-shadow:${v("sheet-sh")}!important;-webkit-backdrop-filter:${v("blur", "none")};backdrop-filter:${v("blur", "none")}`,
    head: `border-color:transparent!important`,
    here: `border-color:${v("btn-edge", v("edge"))}!important;box-shadow:${v("btn-sh", "none")}`
  };
  const PRESS = ["btn", "main", "on", "pour"];
  function parts(place, pre) {
    let out = "";
    for (const k in DO) {
      const own = (WHO[k] || {})[place], who = place === "board" ? `[data-k=${k}]` + (own ? "," + own : "") : own; if (!who) continue; const sel = `${pre || ""}:is(${who})`;
      out += `${sel}{${DO[k]}}`; if (PRESS.includes(k)) out += `button${sel.replace(/^:root\[data-look\] /, "")}:active,${pre || ""}a:is(${who}):active{transform:${v("press", "none")};box-shadow:${v("press-sh", v((k === "pour" ? "on" : k) + "-sh", "none"))}!important}`;
    }
    // a card inside a card is a field you fill in or a panel, so it is set into the page and casts no shadow
    if (place === "board") out += `[data-k=card] [data-k=card],[data-k=sheet] [data-k=card]{background:${v("inset", v("field"))}!important;border-color:${v("field-edge", "transparent")}!important;box-shadow:none!important}`;
    return out;
  }
  const PAGE = parts("page", ":root[data-look] ") + ":root[data-look] .sbtn.pri{color:var(--accent-ink)!important}", VARS = { calc: `:host{--line:${v("line")}!important}`, lab: `#gelRoot,#measureRoot{--edge:${v("line")}!important;--line:${v("line")}!important}`, cal: "", board: "" };

  const get = id => looks.find(l => l.id === id) || looks[0];
  const saved = () => { try { return JSON.parse(localStorage.getItem(LS)); } catch (e) { return null; } };
  const on = () => now !== "ink";
  let now = "ink"; const dressed = new Set();
  const sheetFor = place => (on() ? VARS[place] + parts(place) : "");

  const NOTEBOOK = "linear-gradient(90deg,transparent 9px,var(--pmargin) 9px 10.5px,transparent 10.5px),linear-gradient(var(--pgrid) 1px,transparent 1px) 0 0/20px 20px,linear-gradient(90deg,var(--pgrid) 1px,transparent 1px) 0 0/20px 20px";
  function table(l, dark) {
    const t = Object.assign({ paper: NOTEBOOK }, l.light, dark ? l.dark : null); let s = "";
    for (const k in t) s += k === "bg" ? `--bg:${t[k]};` : k === "paper" ? `--paper:${t[k]};` : k === "line" ? `--k-line:${t[k]};--out:${t[k]};` : `--k-${k}:${t[k]};`;
    return s;
  }
  /* The values hang on [data-look=NAME], so a small picture in Settings can wear a look the page does not. */
  function compile() {
    // the first look is the app as drawn: a picture of it has to forget whatever look the page around it wears
    let s = `[data-look="ink"]{--bg:#F8F8F5;--out:#16201C;--paper:${NOTEBOOK};--k-r:1;${PARTS.concat("press-sh").map(k => `--k-${k}:initial`).join(";")}}:root[data-theme="dark"] [data-look="ink"]{--bg:#2A2C2E;--out:#959C99}`;
    for (const l of looks) if (l.id !== "ink") s += `[data-look="${l.id}"]{${table(l)}--k-r:${l.round || 1}}:root[data-theme="dark"][data-look="${l.id}"],:root[data-theme="dark"] [data-look="${l.id}"]{${table(l, true)}}`;
    return s + (on() ? PAGE : "");
  }
  let el = null;
  function paint() {
    if (!el) { el = document.createElement("style"); el.id = "bsLook"; } (document.head || html).appendChild(el); el.textContent = compile();
    dressed.forEach(d => { const st = d.ref.deref(); if (!st) dressed.delete(d); else st.textContent = sheetFor(d.place); });
  }
  function apply() { now = get(saved()).id; if (on()) html.setAttribute("data-look", now); else html.removeAttribute("data-look"); paint(); }
  /** Refuses a look that would do more than paint. Returns why, or "" when it is fine. */
  function wrong(l) {
    if (!/^[a-z]+$/.test(l.id || "")) return "needs an id in small letters";
    for (const t of [l.light, l.dark]) for (const k in t || {}) { if (!PARTS.includes(k) && k !== "press-sh") return `"${k}" is not a part`; if (/[;{}]/.test(t[k])) return `"${k}" holds more than one value`; if (k !== "press" && LAYOUT.test(";" + t[k])) return `"${k}" would change the layout`; }
    return "";
  }

  /* ---- tool screens: says what each thing on the finished screen is ---- */
  const INK = "(?:#16201C|rgb\\(22, ?32, ?28\\)|rgb\\(149, ?156, ?153\\))", TAG = /<(button|a|div|section|label|span|header|input|textarea|select|svg)\b((?:"[^"]*"|[^">])*)>/g;
  const LINE = new RegExp(`(^|;)border:2px (solid|dashed) ${INK}`), RING = new RegExp(`(^|;)box-shadow:0 0 0 2px ${INK}`), ANY = new RegExp(`(2px (?:solid|dashed) )(${INK})`, "g"), WHITE = /(?:^|;)background(?:-color)?:(?:#FFFFFF|#FFF|#F7F8F7|var\(--surface\))(?=;|$)/i;
  const bg = st => (/(?:^|;)background(?:-color)?:([^;]+)/.exec(st) || [])[1] || "";
  function part(tag, attrs, st) {
    if (tag === "header") return "head"; if (/role="(?:alert)?dialog"/.test(attrs) && WHITE.test(st)) return "sheet";
    if (RING.test(st)) return "track";
    const m = LINE.exec(st); if (!m) return ""; if (m[2] === "dashed") return "dash";
    if (tag === "svg") return "tint";
    const press = tag === "button" || tag === "label" || tag === "a", chosen = /aria-(?:pressed|selected|checked)="true"/.test(attrs), white = WHITE.test(st), b = bg(st).toUpperCase();
    if (/(?:^|;)transition:left/.test(st) || (chosen && (b === "#F2BE62" || (/^RGB/.test(b) && window.BSTheme && b.replace(/ /g, "") === "RGB(" + BSTheme.now(true).chosen.slice(1).match(/../g).map(x => parseInt(x, 16)).join(",") + ")")))) return "on";
    if (press && (b === "#965A0B")) return "main";
    if (press && b === "#F2BE62") return "pour";
    if (chosen) return ""; // a swatch that is picked keeps its strong outline
    if (press) return white ? "btn" : b && b !== "TRANSPARENT" ? "tint" : ""; 
    if (/role="radiogroup"/.test(attrs) && white) return "track";
    if (tag === "div" || tag === "section") return white ? "card" : b && b !== "TRANSPARENT" ? "tint" : "";
    return tag === "span" && b && !white ? "tint" : "";
  }
  const round = st => st.replace(/border-radius:([^;"]+)/g, (m, r) => (/%|99\d?px|calc|var/.test(r) ? m : "border-radius:" + r.replace(/(\d+(?:\.\d+)?)px/g, (_, n) => (+n ? `calc(${n}px*var(--k-r,1))` : "0"))));
  /** Called with a tool screen's finished markup, before its colours are turned for dark mode. Adds data-k; removes nothing. */
  function tag(s) {
    if (!on()) return s;
    return s.replace(TAG, (m, t, attrs) => {
      const q = / style="([^"]*)"/.exec(attrs), st = q ? q[1] : "", k = part(t, attrs, st); if (!q && !k) return m;
      return `<${t}${k ? ` data-k="${k}"` : ""}${q ? attrs.replace(q[0], () => ` style="${round(st).replace(ANY, "$1var(--k-line,$2)")}"`) : attrs}>`;
    });
  }
  /** A tool that draws in its own box asks for the sheet once; it is kept up to date when the look changes. */
  function dress(root, place) { const st = document.createElement("style"); st.setAttribute("data-look-sheet", place); st.textContent = sheetFor(place); root.appendChild(st); dressed.add({ ref: new WeakRef(st), place }); return st; }

  /* ---- "Yours": a look made from five choices in Settings. It goes through the same gate as every other look. ---- */
  const KNOBS = {
    lines: [["none", "None"], ["fine", "Fine"], ["ink", "Ink"]], depth: [["flat", "Flat"], ["soft", "Soft"], ["shine", "Shiny"], ["thick", "Chunky"]], paper: [["grid", "Grid"], ["dots", "Dots"], ["lined", "Lined"], ["plain", "Plain"]],
    page: [["bench", "Bench", "#F8F8F5", "#2A2C2E"], ["cream", "Cream", "#F7F1E4", "#2E2B26"], ["mint", "Mint", "#EAF3EC", "#262E2A"], ["sky", "Sky", "#E8F0F6", "#262C31"], ["blush", "Blush", "#F8ECEC", "#302A2B"], ["lilac", "Lilac", "#F0EDF7", "#2B2931"]]
  };
  const START = { lines: "fine", depth: "soft", paper: "dots", page: "sky", corners: 1.2 };
  const read = () => { let o = null; try { o = JSON.parse(localStorage.getItem("benchside.lookMine")); } catch (e) { /* storage is off */ } o = Object.assign({}, START, o); for (const k in KNOBS) if (!KNOBS[k].some(x => x[0] === o[k])) o[k] = START[k]; o.corners = Math.min(1.6, Math.max(0.2, +o.corners || 1)); return o; };
  function yours(o) {
    const pg = KNOBS.page.find(x => x[0] === o.page), PG = "var(--pgrid)";
    const paper = { grid: `linear-gradient(90deg,transparent 9px,var(--pmargin) 9px 10.5px,transparent 10.5px),linear-gradient(${PG} 1px,transparent 1px) 0 0/20px 20px,linear-gradient(90deg,${PG} 1px,transparent 1px) 0 0/20px 20px`,
      dots: `radial-gradient(circle,color-mix(in srgb,${PG} 82%,var(--ink)) 1.3px,transparent 1.6px) 0 0/22px 22px`, lined: `linear-gradient(90deg,transparent 9px,var(--pmargin) 9px 10.5px,transparent 10.5px),linear-gradient(transparent 27px,${PG} 27px) 0 0/28px 28px`, plain: "linear-gradient(transparent,transparent)" }[o.paper];
    const side = dark => {
      const ink = dark ? "#959C99" : "#16201C", fine = dark ? "rgba(255,255,255,.17)" : "rgba(22,32,28,.16)", e = { none: "transparent", fine, ink }[o.lines], sh = dark ? "0,0,0" : "22,32,28", white = dark ? "#383B3D" : "#FFFFFF", bare = o.lines === "none" && o.depth === "flat";
      const t = { bg: pg[dark ? 3 : 2], paper, line: o.lines === "ink" ? ink : dark ? "#5C6467" : "#BCC4C0", edge: e, card: white, inset: dark ? "rgba(255,255,255,.05)" : "rgba(22,32,28,.045)", btn: bare ? (dark ? "#4A4E51" : "#ECEFEC") : dark ? "#3F4346" : "#FFFFFF", "btn-edge": e, "main-edge": o.lines === "ink" ? ink : "transparent", "on-edge": o.lines === "none" ? "transparent" : e,
        field: dark ? "rgba(0,0,0,.18)" : "rgba(22,32,28,.045)", "field-edge": e, track: dark ? "rgba(0,0,0,.22)" : "rgba(22,32,28,.05)", "track-sh": o.lines === "ink" ? `0 0 0 2px ${ink}` : "none", "tint-edge": e, dash: dark ? "#8A9291" : "#8F9A95", sheet: white, "sheet-edge": e, "sheet-sh": `0 -10px 40px rgba(${sh},.25)`, press: "scale(.97)" };
      const d = {
        flat: {},
        soft: { "card-sh": `0 1px 2px rgba(${sh},.08),0 10px 24px -12px rgba(${sh},.3)`, "btn-sh": `0 1px 2px rgba(${sh},.12),0 5px 12px -6px rgba(${sh},.28)`, "main-sh": `0 8px 16px -9px rgba(${sh},.5)`, "on-sh": `0 1px 3px rgba(${sh},.18)` },
        shine: { "card-sh": `inset 0 1.5px 0 rgba(255,255,255,${dark ? 0.14 : 1}),0 12px 26px -16px rgba(${sh},.4)`, "btn-sh": `inset 0 1.5px 1px rgba(255,255,255,${dark ? 0.2 : 1}),inset 0 -8px 10px -9px rgba(${sh},.25),0 4px 10px -5px rgba(${sh},.35)`, "main-sh": `inset 0 1.5px 1px rgba(255,255,255,.5),0 8px 16px -9px rgba(${sh},.5)`, "on-sh": `inset 0 1.5px 1px rgba(255,255,255,${dark ? 0.3 : 0.9}),0 3px 8px -4px rgba(${sh},.35)`, "tint-sh": `inset 0 1.5px 1px rgba(255,255,255,${dark ? 0.2 : 0.8})`, press: "scale(1.04)" },
        thick: { "card-sh": `0 4px 0 ${dark ? "#1B1D1F" : "rgba(22,32,28,.15)"}`, "btn-sh": `0 3px 0 ${dark ? "#1B1D1F" : "#BFC7C2"}`, "main-sh": "0 4px 0 color-mix(in srgb,var(--accent) 60%,#000000)", "on-sh": "0 3px 0 color-mix(in srgb,var(--chosen) 66%,#5A3500)", "tint-sh": `0 3px 0 rgba(${sh},.2)`, press: "translateY(3px)", "press-sh": "0 0 0 transparent" }
      }[o.depth];
      return Object.assign(t, d);
    };
    return { id: "yours", name: "Yours", say: "Make it your own", round: o.corners, light: side(false), dark: side(true) };
  }

  window.BSLook = {
    KNOBS, START, mine: read,
    tweak(o) { const n = Object.assign(read(), o); try { localStorage.setItem("benchside.lookMine", JSON.stringify(n)); } catch (e) { /* storage is off */ } BSLook.add(yours(n)); return n; },
    add(l) { const w = l.id === "ink" ? "" : wrong(l); if (w) { console.warn("Look not added:", l.id, w); return false; } const i = looks.findIndex(x => x.id === l.id); if (i < 0) looks.push(l); else looks[i] = l; if (looks.length > 1) apply(); return true; }, yours: () => BSLook.add(yours(read())),
    get LOOKS() { return looks.slice(); }, id: () => now, wrong, tag, dress, apply, PARTS,
    set(id) { try { localStorage.setItem(LS, JSON.stringify(get(id).id)); } catch (e) { /* storage is off */ } apply(); window.dispatchEvent(new Event("bs-look")); }
  };
  BSLook.add({ id: "ink", name: "Ink", say: "Black outlines on notebook paper" });
})();
