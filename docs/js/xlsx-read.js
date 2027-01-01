// BenchSide: reads one sheet of an .xlsx file on the device, with no download and no library. Which one: read(buf, k), the k-th that is not hidden or empty.
// The rows carry the names of all of those as rows.sheets, and the one that was read as rows.sheet, so that the reader can ask.
// Numbers keep their full stored value (not the rounded text that the cell shows). Dates become 2026-12-22 or 2026-12-22 09:30,
// with the seconds when there are any. A time that runs past 24 h ([h]:mm) stays a time: 26:00.
(() => {
  "use strict";
  const xml = t => new DOMParser().parseFromString(t, "application/xml");
  const all = (n, tag) => Array.from(n.getElementsByTagNameNS("*", tag));
  async function unzip(buf) {
    const v = new DataView(buf), u = new Uint8Array(buf), dec = new TextDecoder(), files = new Map();
    let e = buf.byteLength - 22; while (e >= 0 && v.getUint32(e, true) !== 0x06054b50) e--;
    if (e < 0) throw new Error("That isn't an .xlsx file. Save it again from Excel or as CSV.");
    let p = v.getUint32(e + 16, true);
    for (let n = v.getUint16(e + 10, true); n > 0 && v.getUint32(p, true) === 0x02014b50; n--) {
      const nl = v.getUint16(p + 28, true);
      files.set(dec.decode(u.subarray(p + 46, p + 46 + nl)), { method: v.getUint16(p + 10, true), size: v.getUint32(p + 20, true), full: v.getUint32(p + 24, true), at: v.getUint32(p + 42, true) });
      p += 46 + nl + v.getUint16(p + 30, true) + v.getUint16(p + 32, true);
    }
    return async name => {
      const f = files.get(name); if (!f) return null;
      if (f.full > 2e8) throw new Error("That workbook is too large. Save the sheet you need as CSV.");
      const s = f.at + 30 + v.getUint16(f.at + 26, true) + v.getUint16(f.at + 28, true), raw = u.subarray(s, s + f.size);
      if (f.method === 0) return dec.decode(raw);
      return new Response(new Blob([raw]).stream().pipeThrough(new DecompressionStream("deflate-raw"))).text();
    };
  }
  const isDateFmt = code => /[ymdhs]/i.test(String(code).replace(/"[^"]*"|\\.|\[(?!h|m|s)[^\]]*\]|_.|\*./gi, "")) && !/^general$/i.test(code);
  const isPct = code => /%/.test(String(code).replace(/"[^"]*"|\\./g, ""));
  const colName = c => { let s = ""; for (c++; c; c = Math.floor((c - 1) / 26)) s = String.fromCharCode(65 + (c - 1) % 26) + s; return s; };
  /* Cells that Excel shows as 98 % hold 0.98. A whole column of them is given as 98 under "Viab (%)"; a column that mixes them with plain numbers stays as stored, and that is said. */
  function percent(rows, pct, said) {
    const w = Math.max(0, ...rows.map(r => (r || []).length)), num = v => v !== undefined && String(v).trim() !== "" && !isNaN(Number(v));
    for (let c = 0; c < w; c++) {
      const at = rows.map((r, i) => i).filter(i => pct.has(i + "," + c)); if (!at.length) continue; const plain = rows.some((r, i) => i >= at[0] && r && num(r[c]) && !pct.has(i + "," + c)); let h = -1; for (let i = at[0] - 1; i >= 0 && h < 0; i--) if (rows[i] && String(rows[i][c] ?? "").trim()) h = i;
      if (plain) { said.push(`Column ${h >= 0 ? `“${rows[h][c]}”` : colName(c)} mixes percentages with plain numbers. The percentages come in as fractions: 5 % is 0.05.`); continue; }
      at.forEach(i => { rows[i][c] = String(+(Number(rows[i][c]) * 100).toPrecision(12)); }); if (h >= 0 && !/%|percent/i.test(rows[h][c])) rows[h][c] += " (%)"; else if (h < 0) said.push(`Column ${colName(c)} holds percentages: 98 % comes in as 98.`);
    }
  }
  const formulaNote = l => `${l.length === 1 ? "One cell holds a formula" : l.length + " cells hold formulas"} without a saved result, so ${l.length === 1 ? "it is" : "they are"} empty here: ${l.slice(0, 5).join(", ")}${l.length > 5 ? " and more" : ""}. Open the file in Excel, save it and try again to get the values.`;
  const isElapsed = code => /\[(h+|m+|s+)\]/i.test(String(code).replace(/"[^"]*"/g, ""));
  function dateText(serial, base1904, elapsed) {
    if (serial >= 1 && serial < (elapsed ? 3650 : 366)) { const t = Math.round(serial * 86400), two = n => String(n).padStart(2, "0"); return `${Math.floor(t / 3600)}:${two(Math.floor(t / 60) % 60)}${t % 60 ? ":" + two(t % 60) : ""}`; } // nobody dates a reading in 1900
    const d = new Date(Math.round((serial + (base1904 ? 1462 : 0) - 25569) * 86400) * 1000), iso = d.toISOString();
    if (serial < 1) return iso.slice(11, 19).replace(/:00$/, "");
    return serial % 1 ? iso.slice(0, 19).replace("T", " ").replace(/:00$/, "") : iso.slice(0, 10);
  }
  const colOf = ref => { let c = 0; for (const ch of ref) { const k = ch.charCodeAt(0) - 64; if (k < 1 || k > 26) break; c = c * 26 + k; } return c - 1; };
  const zeros = code => (/^0{2,}$/.test(String(code).split(";")[0]) ? String(code).split(";")[0].length : 0); // 39 in the format 00000 is the name 00039
  async function read(buf, pick = 0) {
    const get = await unzip(buf), wbT = await get("xl/workbook.xml"); if (!wbT) throw new Error("That isn't an .xlsx file. Save it again from Excel or as CSV.");
    const wb = xml(wbT), rels = xml(await get("xl/_rels/workbook.xml.rels") || "<r/>"), sheets = all(wb, "sheet");
    const textOf = async s => { const id = Array.from(s.attributes).find(a => a.localName === "id" && a.name !== "id" && a.name !== "sheetId"), rel = all(rels, "Relationship").find(r => id && r.getAttribute("Id") === id.value), target = rel ? rel.getAttribute("Target") : "worksheets/sheet1.xml"; return get(target.startsWith("/") ? target.slice(1) : "xl/" + target); };
    const seen = sheets.filter(s => !/hidden/i.test(s.getAttribute("state") || "")), list = []; if (!sheets.length) throw new Error("That workbook has no sheets.");
    for (const s of (seen.length ? seen : sheets.slice(0, 1)).slice(0, 30)) { const t = await textOf(s); if (t && /<(\w+:)?(v|t)[ >]/.test(t)) list.push([s.getAttribute("name") || "Sheet " + (list.length + 1), s]); }
    if (!list.length) list.push(["", seen[0] || sheets[0]]); const k = Math.min(Math.max(0, pick), list.length - 1), sheetT = await textOf(list[k][1]); if (!sheetT) throw new Error("The first sheet couldn't be read. Save it as CSV.");
    const sstT = await get("xl/sharedStrings.xml"), text = n => all(n, "t").filter(t => t.parentNode.localName !== "rPh").map(t => t.textContent).join(""), sst = sstT ? all(xml(sstT), "si").map(text) : [], pcts = new Set(), pads = new Map(), pct = new Set(), empty = [], said = [];
    const styT = await get("xl/styles.xml"), dates = new Map();
    if (styT) {
      const st = xml(styT), custom = new Map(all(st, "numFmt").map(f => [f.getAttribute("numFmtId"), f.getAttribute("formatCode") || ""])), xfs = all(st, "cellXfs")[0];
      if (xfs) all(xfs, "xf").forEach((x, i) => { const f = x.getAttribute("numFmtId") || "0"; if (custom.has(f) && zeros(custom.get(f))) pads.set(i, zeros(custom.get(f))); if (custom.has(f) ? isPct(custom.get(f)) : f === "9" || f === "10") pcts.add(i); if (custom.has(f) ? isDateFmt(custom.get(f)) : (+f >= 14 && +f <= 22) || (+f >= 45 && +f <= 47)) dates.set(i, f === "46" || isElapsed(custom.get(f) || "")); });
    }
    const pr = all(wb, "workbookPr")[0], b04 = !!pr && /^(1|true)$/.test(pr.getAttribute("date1904") || "");
    const rows = [];
    all(xml(sheetT), "row").forEach(r => {
      const out = []; let c = -1;
      all(r, "c").forEach(cell => {
        const ref = cell.getAttribute("r"); c = ref ? colOf(ref) : c + 1; if (c > 1023) return;
        const t = cell.getAttribute("t"), vn = all(cell, "v")[0], raw = vn ? vn.textContent : ""; if ((!vn || (raw === "" && t !== "str")) && all(cell, "f")[0]) empty.push(ref || colName(c) + (rows.length + 1)); if ((!t || t === "n") && raw !== "" && pcts.has(+(cell.getAttribute("s") || 0))) pct.add(rows.length + "," + c);
        out[c] = t === "s" ? sst[+raw] || "" : t === "inlineStr" ? text(cell) : t === "b" ? (raw === "1" ? "TRUE" : "FALSE") : t === "str" || t === "e" || t === "d" ? raw
          : raw === "" ? "" : dates.has(+(cell.getAttribute("s") || 0)) ? dateText(+raw, b04, dates.get(+(cell.getAttribute("s") || 0))) : pads.has(+(cell.getAttribute("s") || 0)) && /^\d+$/.test(raw) ? raw.padStart(pads.get(+cell.getAttribute("s")), "0") : String(+(+raw).toPrecision(15));
      });
      rows.push(Array.from(out, x => String(x === undefined ? "" : x).trim()));
    });
    const w = Math.max(0, ...rows.map(r => r.length)); rows.forEach(r => { while (r.length < w) r.push(""); });
    percent(rows, pct, said); if (empty.length) said.unshift(formulaNote(empty)); const got = rows.filter(r => r.some(Boolean)); if (said.length) got.said = said; got.sheets = list.map(s => s[0]); got.sheet = k; return got;
  }
  window.BSXlsx = { read, zeros, isPct, percent, isDateFmt, isElapsed, dateText };
})();
