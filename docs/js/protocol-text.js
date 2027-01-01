// BenchSide: pasted protocol text into steps, and the waiting times in a step into timers. Works offline, no screen code.
// Rule: a time that cannot be read for certain gets no timer and is named, so that nobody trusts a wrong clock.
(() => {
  "use strict";
  const WORDS = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12, fifteen: 15, twenty: 20, thirty: 30, forty: 40, "forty-five": 45, sixty: 60, ninety: 90 }, FRAC = { "½": .5, "¼": .25, "¾": .75, "⅓": 1 / 3, "⅔": 2 / 3 };
  const NUM = String.raw`(?:\d+(?:\s+|-)\d+\/\d+|\d+\/\d+|\d*\s?[½¼¾⅓⅔]|\d{1,3}(?:,\d{3})+(?![\d,])|\d{1,3}(?:[ \u00a0\u202f]\d{3})+(?!\d)|\d+[.,]\d+|\d+|\b(?:${Object.keys(WORDS).sort((a, b) => b.length - a.length).join("|")})\b)`;
  const H = "hours?|hrs?|h", M = "minutes?|mins?", S = "seconds?|secs?|s", UNIT = `(?:${H}|${M}|${S})(?![A-Za-zµ²³])`, GAP = String.raw`[\s\u00a0\u202f]*-?[\s\u00a0\u202f]*`;
  const per = u => (/^h/i.test(u) ? 3600 : /^m/i.test(u) ? 60 : 1);
  /* A number as written: 1.5  1,5  1/2  1 1/2  1½  1,000  1 200  thirty. NaN when two readings are possible. */
  function value(t, unit) {
    t = t.trim(); const w = WORDS[t.toLowerCase()]; if (w) return w; let m;
    if ((m = /^(?:(\d+)(?:\s+|-))?(\d+)\/(\d+)$/.exec(t))) return +m[3] ? +(m[1] || 0) + m[2] / m[3] : NaN;
    if ((m = /^(\d*)\s?([½¼¾⅓⅔])$/.exec(t))) return +(m[1] || 0) + FRAC[m[2]];
    if (/^\d{1,3}(,\d{3})+$/.test(t)) return per(unit) === 1 || /,.*,/.test(t) ? +t.replace(/,/g, "") : /^0,/.test(t) ? +t.replace(",", ".") : NaN; // 1,000 s is a thousand, 1,125 h nobody knows
    return +t.replace(/[\s\u00a0\u202f](?=\d{3})/g, "").replace(",", ".");
  }
  const NOT_TIME = /^\s*(?:⁻|\^|\u2212\s?1\b|-1(?![\d.,]|\s*(?:h|m|s)))|^[\s-]*(?:old\b|NMR|-?shaped)/i;
  /** -> { timers: [{ label, seconds }], left: times that were seen but got no timer } */
  function findTimes(text) {
    text = String(text || ""); const timers = [], left = [], seen = new Set(), note = t => { t = t.trim().replace(/\s+/g, " "); if (t && !left.includes(t)) left.push(t); };
    const push = (i, raw, sec) => {
      if (!(sec >= 1)) { note(raw); return; } sec = Math.round(sec); if (sec > 604800 || timers.length >= 12) { note(raw); return; }
      const before = text.slice(0, i), heat = (/(\d+)\s*°\s*C[^.;()°]{0,14}$/.exec(before) || [])[1] || "", again = /\(\s*(?:about|approx\.?|~|≈|ca\.?|=|i\.e\.)?\s*$/i.test(before);
      if (seen.has(sec + "|" + heat) || (again && timers.some(t => t.seconds === sec))) return; seen.add(sec + "|" + heat); timers.push({ label: heat && timers.some(t => t.seconds === sec) ? `${words(sec)}, ${heat} °C` : words(sec), seconds: sec });
    };
    const big = new RegExp([
      String.raw`(?<clock>\b\d+:[0-5]\d(?::[0-5]\d)?)(?:\s*(?<cu>${UNIT}))?`,
      String.raw`(?<half>\b(?:one|an?) and a half hours?\b|\b(?:an|one) hour and a half\b|\bhalf (?:an |a )?(?:hour|minute)\b|\ba quarter of an hour\b|\b(?:an|one) hour and a quarter\b|\b(?:an|one) hour\b(?! and \d)|\ba minute\b)`,
      String.raw`(?<vague>\bover ?night\b|\bo\/n\b|\b(?:a )?(?:few|several|couple of) (?:hours|minutes|seconds|min|h)\b|${NUM}(?:\s*(?:-|–|—|to)\s*${NUM})?[\s-]*(?:days?|weeks?|wks?)\b(?![\s-]*old))`,
      String.raw`\bbetween\s+(?<x>${NUM})\s+and\s+${NUM}${GAP}(?<ux>${UNIT})`,
      String.raw`(?<prime>\b\d+)\s?(?<pm>['′’]|["″”])(?![\w'′’])`,
      String.raw`(?<a>${NUM})(?:${GAP}(?<u1>${UNIT}))?(?:\s*(?<sep>-|–|—|to|or|±|\+\/-)\s*(?<b>${NUM}))?${GAP}(?<u>${UNIT})`
    ].join("|"), "gi");
    let m;
    while ((m = big.exec(text))) {
      const g = m.groups, i = m.index, at = i + m[0].length, prev = text[i - 1] || ""; let rest = text.slice(at);
      if (g.clock) { const p = g.clock.split(":").map(Number); if (!g.cu) { if (p.length === 3) push(i, m[0], p[0] * 3600 + p[1] * 60 + p[2]); continue; } const k = per(g.cu); if (k === 1 && p.length === 2) note(m[0]); else push(i, m[0], p.length === 3 ? p[0] * 3600 + p[1] * 60 + p[2] : p[0] * k + p[1] * k / 60); continue; }
      if (g.half) { if (/(?:times|once|twice|rev\w*|rotations?|beats|strokes|drops?)\s*$/i.test(text.slice(0, i))) continue; const h = g.half.toLowerCase(); push(i, m[0], /and a half/.test(h) ? 5400 : /^half/.test(h) ? (/minute/.test(h) ? 30 : 1800) : /quarter of/.test(h) ? 900 : /and a quarter/.test(h) ? 4500 : /minute/.test(h) ? 60 : 3600); continue; }
      if (g.vague) { note(m[0]); continue; }
      if (g.x) { push(i, m[0], value(g.x, g.ux) * per(g.ux)); continue; }
      if (g.prime) { // 5' is five minutes in "spin 5' at 300 g" and an end of DNA in "the 5' end"
        const sure = /^\s*(?:$|[.,;)]|(?:at|in|on|with|then|and|RT)\b)/i.test(rest) && !/\b(?:the|from|to|of|a)\s*$/i.test(text.slice(0, i)) && !(/\b3\s?['′’]/.test(text) && /\b5\s?['′’]/.test(text)), two = /^\d+$/.test(g.prime) && !/^[35]$/.test(g.prime);
        if (sure) push(i, m[0], +g.prime * (/['′’]/.test(g.pm) ? 60 : 1)); else if (two && !/^\s*(?:[-–]?\s?(?:end|OH|UTR))/i.test(rest)) note(m[0]); continue; }
      if (/[\d.,:/]/.test(prev) && /\d/.test(g.a[0]) && !(prev === "/" && /°\s*C\s*\/$/.test(text.slice(0, i))) && !/[,.]$/.test(text.slice(0, i).replace(/\d$/, ""))) { if (/[\d:]/.test(prev)) continue; }
      if (/[A-Za-z]/.test(prev) && /\d/.test(g.a[0]) && !/[x×]/i.test(prev)) continue; // P2 h, pH7 s
      if (NOT_TIME.test(rest)) continue;
      const lone = /^[HS]$/.test(g.u); // 35S and 3H are isotopes, 16S is a ribosome
      if (lone) { const glued = /\d$/.test(text.slice(0, at - 1)); if ((glued && (g.u === "S" || /^[1-3]$/.test(g.a))) || /^[\s-]*(?:r?RNA|rDNA|ribos|subunit|meth|label|cyst|particle|pellet|fraction|NMR|thym|uridine)/i.test(rest)) continue; if (glued || g.u === "S") { note(m[0]); continue; } }
      if (/(?:times|once|twice)\s+(?:per|in|every)\s*$/i.test(text.slice(0, i))) { /* "once in 5 min": still a wait */ }
      const u = g.u1 || g.u; let raw = m[0], sec = value(g.a, u) * per(u);
      if (g.b) { const hi = value(g.b, g.u) * per(g.u); if (!/±|\+/.test(g.sep) && !(hi > sec)) { if (g.u1) { big.lastIndex = i + g.a.length + 1; } else sec = hi; } } // "pH 10 - 5 min": the 10 is no time
      else if (!g.b && g.u1) sec = value(g.a, g.u1) * per(g.u1);
      if (!g.b) { // 1 h 30 min 10 s is one wait
        let k = per(u), end = at;
        for (;;) {
          const n = /^(\s*(?:,|and|&)?\s*)(\d{1,2})\s*-?\s*(minutes?|mins?|seconds?|secs?|s)(?![A-Za-zµ])/i.exec(rest);
          if (!n || per(n[3]) >= k || +n[2] >= 60 || /^S$/.test(n[3])) break;
          if (/,/.test(n[1]) && k === 60) { sec = NaN; raw = text.slice(i, end + n[0].length); end += n[0].length; break; } // "10 min, 30 s": one wait or two
          sec += +n[2] * per(n[3]); k = per(n[3]); end += n[0].length; raw = text.slice(i, end); rest = text.slice(end);
        }
        if (k === 3600) { const n = /^\s?([0-5]\d)(?=\s*(?:$|[.;)]|(?:at|in|on|with|and|then|RT)\b))/.exec(rest); if (n) { sec += +n[1] * 60; end += n[0].length; raw = text.slice(i, end); rest = text.slice(end); } }
        if (end > at) { const r = /^\s*(?:-|–|—|to)\s*\d+(?:[.,]\d+)?\s*(?:hours?|hrs?|h|minutes?|mins?)(?![A-Za-zµ])/i.exec(rest); if (r) end += r[0].length; }
        if (NOT_TIME.test(text.slice(end))) { big.lastIndex = end; continue; } big.lastIndex = end;
      }
      push(i, raw, sec);
    }
    return { timers, left };
  }
  function words(sec) { const h = Math.floor(sec / 3600), m = Math.floor(sec % 3600 / 60), s = sec % 60; return [h ? h + " h" : "", m ? m + " min" : "", s ? s + " s" : ""].filter(Boolean).join(" "); }

  const VERB = /^(?:add|aliquot|apply|aspirate|block|boil|centrifuge|chill|collect|combine|cool|count|decant|denature|dilute|discard|dissolve|dry|elute|equilibrate|filter|fix|freeze|grow|harvest|heat|image|incubate|inoculate|invert|keep|label|leave|load|lyse|measure|mix|mount|neutrali[sz]e|pellet|perform|pipette|place|plate|pool|pour|prepare|pre-?warm|put|quantify|re-?suspend|remove|repeat|rinse|rotate|run|seed|set|shake|spin|stain|sterili[sz]e|stir|store|take|thaw|transfer|transform|turn|vortex|wait|warm|wash|weigh)\b/i;
  /* A new sentence: a full stop, a space and a capital, but not after an initial (E. Coli) or a short form (No. 5, Cat. A). */
  const sentences = t => { const out = []; let from = 0; const re = /[.!?]\s+(?=[A-Z])/g; let m; while ((m = re.exec(t))) { if (/(?:^|[\s(])(?:[A-Z]|no|cat|fig|approx|ca|vs|e\.g|i\.e|dr|inc|ltd|co)$/i.test(t.slice(from, m.index)) && !/\d\s*[hsCM]$/.test(t.slice(0, m.index))) continue; out.push(t.slice(from, m.index + 1)); from = m.index + m[0].length; } out.push(t.slice(from)); return out.map(x => x.trim()).filter(Boolean); };
  const OPEN_END = /(?:\b(?:at|pH|for|to|of|with|and|or|by|than|step|steps|the|a|an|in|about|approximately|approx\.?|ca\.?|from|until|per|no\.?)|[=~≈±,+(/×x-])$/i;
  /** -> { title, notes, steps: [{ text, group?, timers }], left: times without a timer } */
  function split(raw) {
    const lines = String(raw || "").replace(/\r\n?/g, "\n").split("\n").map(s => s.trim()).filter(Boolean), pre = [], items = []; let heading = "";
    // what a line could begin with: a number, a letter or a bullet
    const mark = lines.map(l => { let m;
      if ((m = /^step\s*(\d{1,3})\s*[.:)\u2013-]?\s*(.*)$/i.exec(l)) && (!m[2] || !/^[a-z]/.test(m[2]))) return { k: "n", n: +m[1], t: m[2], step: true };
      if ((m = /^\(?(\d{1,3})\s*([.):])\s*(\S.*)$/.exec(l)) && !(/^\d/.test(m[3]) && /^\(?\d+\s*[.:]\d/.test(l))) return { k: "n", n: +m[1], t: m[3] };
      if ((m = /^(\d{1,2})\.(\d{1,2})[.)]?\s+([A-Z][a-z]{2,}.*)$/.exec(l))) return { k: "s", n: +m[2], major: +m[1], t: m[3] };
      if ((m = /^(\d{1,3})\s+[-–]\s+(\D.*)$/.exec(l))) return { k: "d", n: +m[1], t: m[2] };
      if ((m = /^\(?([a-z])[.)]\s+(\S.*)$/i.exec(l))) return { k: "l", n: m[1].toLowerCase().charCodeAt(0) - 96, t: m[2] };
      if ((m = /^[-•*–·▪◦‣●]\s+(.+)$/.exec(l))) return { k: "b", t: m[1] }; return null; });
    const rises = k => { let n = 0, c = 0; mark.forEach(x => { if (x && x.k === k && (x.n === n + 1 || x.n === 1)) { n = x.n; c++; } }); return c; };
    const has = { n: mark.some((x, i) => x && x.k === "n" && (x.n <= 1 || mark.some((y, j) => y && j > i && y.k === "n" && y.n === x.n + 1))), s: rises("s") > 1, d: rises("d") > 1, l: false, b: true }; has.l = !has.n && !has.s && !has.d && rises("l") > 1;
    let last = 0, major = 0, fresh = false;
    lines.forEach((l, i) => {
      const m = mark[i], prev = i ? lines[i - 1] : "", hangs = i > 0 && OPEN_END.test(prev), full = !prev || fresh || /[.!?:;)]$/.test(prev) || !!(mark[i - 1]); let ok = false;
      if (m && has[m.k]) {
        if (m.k === "b") ok = !hangs && !(/\d$/.test(prev) && /^\d/.test(m.t)) && !/^\d+\s*°/.test(m.t);
        else if (m.k === "s") ok = m.major !== major ? m.n <= 1 || full : m.n === last + 1;
        else if (m.n === last + 1 || (!last && !items.length)) ok = m.step || !hangs || !last;
        else if (m.n === 1) ok = !hangs && full; else ok = m.n > last && m.n <= last + 5 && full && /^[A-Z(]/.test(m.t || "A");
      }
      if (ok) { if (!items.length && pre.length > 1 && /^(?:day|part|section|phase)\b/i.test(prev)) heading = pre.pop().replace(/:$/, ""); fresh = false; if (m.k !== "b") last = m.n; if (m.k === "s") major = m.major; items.push({ text: m.t, group: heading }); return; }
      const next = mark[i + 1];
      if (items.length && next && has[next.k] && next.k !== "b" && l.length <= 60 && /^[A-Z0-9]/.test(l) && !/[.,;]$/.test(l) && /[.!?;:]$/.test(items[items.length - 1].text) && (next.n === 1 || next.n === last + 1)) { let h = l.replace(/:$/, ""), c = 2; const used = new Set(items.map(x => x.group)); const base = h; while (used.has(h)) h = `${base} (${c++})`; heading = h; fresh = true; return; }
      if (items.length) { const x = items[items.length - 1]; x.text = (x.text + " " + l).trim(); } else pre.push(l);
    });
    let title = "", notes = "", out = items.filter(x => x.text);
    if (out.length) { if (pre.length && pre[0].length <= 90) title = pre.shift().replace(/[:.]$/, ""); notes = pre.join(" "); }
    else {
      const logical = []; pre.forEach((l, i) => { const p = logical[logical.length - 1], before = pre[i - 1] || ""; if (p && ((!/[.!?:;]$/.test(before) && (/^[a-z(µ°×%]/.test(l) || (before.length > 55 && !/^[A-Z]/.test(l)))) || OPEN_END.test(before))) logical[logical.length - 1] = p + " " + l; else logical.push(l); });
      const f = logical[0] || ""; if (logical.length > 1 && f.length <= 90 && !/[.!?;,]$/.test(f) && !VERB.test(f) && !findTimes(f).timers.length && !/\d\s*(?:[µumn]?[lLgM]|°\s*C|%|rpm|×\s*g)\b/.test(f)) { title = f.replace(/:$/, ""); logical.shift(); }
      out = logical.flatMap(sentences).map(text => ({ text, group: "" }));
    }
    const left = []; const steps = out.map(x => { const t = findTimes(x.text); t.left.forEach(y => { if (!left.includes(y)) left.push(y); }); return Object.assign({ text: x.text, timers: t.timers }, x.group ? { group: x.group } : {}); });
    return { title: title || "Pasted protocol", notes, materials: [], steps, left };
  }
  (typeof globalThis !== "undefined" ? globalThis : window).BSProtoText = { split, findTimes, value };
})();
