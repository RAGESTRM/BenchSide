// The visible BenchSide folder, readable copies, and gel / photo projects, against a stand-in for the Drive v3 API.
import { test } from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
globalThis.window = globalThis; globalThis.addEventListener ??= () => {}; const blank = () => new Proxy(function () {}, { get: (t, k) => (k === Symbol.toPrimitive ? () => 0 : k === "then" ? undefined : blank()), set: () => true, apply: () => blank() });
globalThis.document ??= { readyState: "complete", getElementById: () => null, addEventListener() {}, createElement: blank };
require("../../docs/js/sync.js"); require("../../docs/js/drive.js"); require("../../docs/js/core.js");
require("../../docs/js/gel.js"); require("../../docs/js/photo-measure.js"); require("../../docs/js/drive-host.js");
const { createEngine } = globalThis.BenchSync, BD = globalThis.BenchDrive;

export function fakeDrive() {
  const files = new Map(); let n = 0, clock = Date.parse("2026-12-23T10:00:00Z");
  const stats = { calls: 0, writes: 0, photos: 0 }; let fail = [];
  const tick = () => new Date((clock += 1000)).toISOString();
  const res = (body, status = 200) => ({ ok: status < 300, status, json: async () => (typeof body === "string" ? JSON.parse(body) : body), text: async () => (body && body.text ? body.text() : typeof body === "string" ? body : JSON.stringify(body)), blob: async () => (body instanceof Blob ? body : new Blob([String(body)])) });
  const pub = ({ content, ...m }) => ({ ...m, trashed: !!m.trashed || (m.parents || []).some(p => files.has(p) && pub(files.get(p)).trashed) });
  async function parts(body) {
    const buf = Buffer.from(body instanceof Blob ? await body.arrayBuffer() : body, "utf8"), b = buf.subarray(0, buf.indexOf("\r\n")), out = []; let at = 0;
    for (;;) { const s = buf.indexOf("\r\n\r\n", at); if (s < 0) break; const e = buf.indexOf(Buffer.concat([Buffer.from("\r\n"), b]), s); out.push({ head: buf.subarray(at, s).toString(), data: buf.subarray(s + 4, e) }); at = e + 2; }
    return { meta: JSON.parse(out[0].data.toString()), type: /Content-Type: (.*)$/m.exec(out[1].head)[1].trim(), data: out[1].data };
  }
  async function fetch(url, init = {}) {
    stats.calls++; if (fail.length) { const x = fail.shift(); return res(x.body, x.status); }
    const u = new URL(url), method = init.method || "GET", id = (/\/files\/([^/]+)$/.exec(u.pathname) || [])[1];
    if (method === "GET" && !id) {
      const q = u.searchParams.get("q"), space = u.searchParams.get("spaces"); let out = [...files.values()].map(pub).filter(f => (space === "appDataFolder") === (f.parents[0] === "appDataFolder"));
      for (const m of q.matchAll(/appProperties has \{ key='(\w+)' and value='([^']+)' \}/g)) out = out.filter(f => (f.appProperties || {})[m[1]] === m[2]);
      if (/trashed=false/.test(q)) out = out.filter(f => !f.trashed);
      const mt = q.match(/modifiedTime > '([^']+)'/); if (mt) out = out.filter(f => f.modifiedTime > mt[1]);
      return res({ files: out });
    }
    const f = id && files.get(id); if (id && !f) return res({ error: { message: "File not found" } }, 404);
    if (method === "GET") return res(f.content);
    if (method === "DELETE") { files.delete(id); return res({}, 204); }
    stats.writes++;
    const up = /\/upload\//.test(u.pathname), p = up ? await parts(init.body) : { meta: JSON.parse(init.body) }, now = tick();
    if (p.meta.appProperties) for (const [k, v] of Object.entries(p.meta.appProperties)) assert.ok(typeof v === "string" && Buffer.byteLength(k + v) <= 124, "Drive allows 124 bytes for a property: " + k + v);
    const content = up ? (/^image\//.test(p.type) ? new Blob([p.data], { type: p.type }) : p.data.toString()) : undefined;
    if (method === "POST") {
      assert.ok(p.meta.parents[0] === "appDataFolder" || p.meta.parents[0] === "root" || files.has(p.meta.parents[0]), "parent exists");
      if (/^image\//.test(p.type || "")) stats.photos++;
      const g = { id: "f" + ++n, createdTime: now, ...p.meta, modifiedTime: now, content, mediaType: p.type }; files.set(g.id, g); return res(pub(g));
    }
    const moved = up ? { modifiedTime: now, content } : {}; // like the real one, putting a file in the bin does not move its date
    Object.assign(f, p.meta, { appProperties: Object.assign({}, f.appProperties, p.meta.appProperties) }, moved); return res(pub(f));
  }
  const path = f => { const p = files.get((f.parents || [])[0]); return (p ? path(p) + "/" : "") + f.name; };
  return { files, stats, fetch, failNext: (...l) => (fail = l), tree: () => [...files.values()].filter(f => !pub(f).trashed && f.parents[0] !== "appDataFolder" && f.mimeType !== "application/vnd.google-apps.folder").map(path).sort(), find: f => [...files.values()].find(f) };
}
const mem = () => { const s = {}; return { s, get: k => (k in s ? JSON.parse(JSON.stringify(s[k])) : null), set: (k, v) => { s[k] = JSON.parse(JSON.stringify(v)); } }; };
const opt = (d, storage) => ({ home: "mine", token: async () => "tok", storage, fetch: d.fetch, wait: async () => {} });
function device(d) {
  const items = {}, storage = mem(), eng = createEngine({ items: () => items, apply: ch => ch.forEach(c => { if (c.deleted) delete items[c.id]; else items[c.id] = c.item; }), storage }, BD.driveBackend(opt(d, storage)));
  return { items, eng, storage, put(it, at) { items[it.id] = { ...it, updatedAt: at }; eng.markDirty(it.id); }, del(id) { const k = items[id].kind; delete items[id]; eng.markDeleted(id, k); } };
}

test("work goes into a normal folder, under names people can read", async () => {
  const d = fakeDrive(), A = device(d), B = device(d);
  A.put({ id: "p1", kind: "protocol", title: "Miniprep: 5/10 mL?" }, 100); A.put({ id: "n1", kind: "note", name: "Lot numbers" }, 101); await A.eng.sync();
  assert.deepEqual(d.tree(), ["BenchSide/App data/Lot numbers.json", "BenchSide/App data/Miniprep 5 10 mL.json"]);
  await B.eng.sync(); assert.equal(B.items.p1.title, "Miniprep: 5/10 mL?");
  B.put({ id: "p1", kind: "protocol", title: "Midiprep" }, 200); await B.eng.sync(); await A.eng.sync();
  assert.equal(A.items.p1.title, "Midiprep"); assert.ok(d.tree().includes("BenchSide/App data/Midiprep.json")); assert.equal(d.tree().length, 2);
});
test("deleted in the app: goes to Drive's bin and leaves the other devices", async () => {
  const d = fakeDrive(), A = device(d), B = device(d);
  A.put({ id: "p1", kind: "protocol", title: "x" }, 100); await A.eng.sync(); await B.eng.sync(); assert.ok(B.items.p1);
  A.del("p1"); await A.eng.sync(); assert.deepEqual(d.tree(), []); await B.eng.sync(); assert.equal(B.items.p1, undefined);
  const C = device(d); await C.eng.sync(); assert.deepEqual(C.items, {});
});
test("deleted by hand in Drive: nothing is lost, the file comes back", async () => {
  const d = fakeDrive(), A = device(d);
  A.put({ id: "p1", kind: "protocol", title: "x" }, 100); await A.eng.sync();
  d.find(f => f.name === "x.json").trashed = true; A.put({ id: "p2", kind: "protocol", title: "y" }, 101); await A.eng.sync();
  assert.ok(A.items.p1); A.storage.set("syncCursor", null); await A.eng.sync(); assert.ok(A.items.p1); assert.equal(d.tree().length, 2);
});
test("a renamed or moved folder is still found; a new one is made when it is binned", async () => {
  const d = fakeDrive(), A = device(d), o = opt(d, mem()); A.put({ id: "p1", kind: "protocol", title: "x" }, 1); await A.eng.sync();
  const one = await BD.home(o); assert.equal(one.isNew, false); d.files.get(one.id).name = "My lab"; assert.equal((await BD.home(o)).id, one.id);
  d.files.get(one.id).trashed = true; const two = await BD.home(o); assert.notEqual(two.id, one.id); assert.equal(two.isNew, true);
  A.storage.set("syncCursor", null); A.storage.set("driveFileIds", {}); // what the app does when the id changes
  const again = createEngine({ items: () => A.items, apply() {}, storage: A.storage }, BD.driveBackend(opt(d, A.storage))); again.markAllDirty(); await again.sync();
  assert.deepEqual(d.tree(), ["BenchSide/App data/x.json"]);
});
test("busy answers are tried again; a missing permission says so", async () => {
  const d = fakeDrive(), A = device(d); A.put({ id: "p1", kind: "protocol", title: "x" }, 1);
  d.failNext({ status: 429, body: {} }, { status: 503, body: {} }, { status: 403, body: { error: { message: "Rate", errors: [{ reason: "userRateLimitExceeded" }] } } }); await A.eng.sync(); assert.equal(d.tree().length, 1);
  d.failNext({ status: 403, body: { error: { message: "Request had insufficient authentication scopes.", status: "PERMISSION_DENIED" } } }); await assert.rejects(A.eng.sync(), e => e.auth && e.scope && /Allow/.test(e.message));
  d.failNext({ status: 403, body: { error: { message: "full", errors: [{ reason: "storageQuotaExceeded" }] } } }); await assert.rejects(A.eng.sync(), e => !e.auth && /full/.test(e.message));
});
test("the AI key never lands in the folder that can be shared", async () => {
  const d = fakeDrive(), s = BD.settings({ token: async () => "tok", fetch: d.fetch }); await s.write({ ai: { apiKey: "sk-secret" } }, 1);
  const A = device(d); A.put({ id: "p", kind: "protocol", title: "x" }, 1); await A.eng.sync();
  for (const f of d.files.values()) if (f.parents[0] !== "appDataFolder") assert.doesNotMatch(String(f.content || ""), /sk-secret/);
  assert.equal((await s.read()).data.ai.apiKey, "sk-secret");
});

const X = { samples: p => p.n || 1, amount: m => m.amount, stepName: (s, i) => s.title || "Step " + (i + 1), durText: s => s / 60 + " min", csv: globalThis.BenchCore ? globalThis.BenchCore.toDelimited : (c, r) => [c, ...r].map(x => x.join(",")).join("\n") };
test("readable copies: Docs and Sheets, updated when the original changes, gone when it is", async () => {
  const d = fakeDrive(), items = [
    { id: "p1", kind: "protocol", title: "Lysis <b>", updatedAt: 5, notes: "Cold & quick", materials: [{ name: "RIPA", amount: "1 mL" }], steps: [{ title: "Spin", text: "13,000 g", timers: [{ label: "Spin", seconds: 600 }], todos: [{ text: "Ice" }] }] },
    { id: "n1", kind: "note", name: "Lots", updatedAt: 5, blocks: [{ type: "bullet", text: "A" }, { type: "bullet", text: "B" }, { type: "todo", text: "C", done: true }, { type: "text", text: "D", bold: true }] },
    { id: "t1", kind: "dataset", name: "BSA", updatedAt: 5, columns: ["c", "A"], rows: [["1", "=HYPERLINK(1)"], ["-2.5", "-x"]] }, { id: "old", kind: "note", name: "binned", binnedAt: 3 }, { id: "c", kind: "counter", name: "k" }];
  const c = BD.copies(opt(d, mem())); assert.equal(await c.sync(globalThis.BenchDocs.wanted(items, X)), 3);
  assert.deepEqual(d.tree(), ["BenchSide/Notes/Lots", "BenchSide/Protocols/Lysis b", "BenchSide/Tables/BSA"]);
  const doc = d.find(f => f.name === "Lysis b"); assert.equal(doc.mimeType, "application/vnd.google-apps.document"); assert.match(doc.mediaType, /text\/html/);
  assert.match(doc.content, /Lysis &lt;b&gt;/); assert.match(doc.content, /Cold &amp; quick/); assert.match(doc.content, /10 min/); assert.match(doc.content, /<li>Ice<\/li>/);
  assert.match(d.find(f => f.name === "Lots").content, /<ul><li>A<\/li><li>B<\/li><li>☑ C<\/li><\/ul><p><b>D<\/b><\/p>/);
  const csv = d.find(f => f.name === "BSA").content; assert.match(csv, /'=HYPERLINK/); assert.match(csv, /-2\.5/); assert.match(csv, /'-x/);
  assert.equal(await c.sync(globalThis.BenchDocs.wanted(items, X)), 0);
  items[0].title = "Lysis v2"; items[0].updatedAt = 9; items[1].binnedAt = 9; assert.equal(await c.sync(globalThis.BenchDocs.wanted(items, X)), 1);
  assert.deepEqual(d.tree(), ["BenchSide/Protocols/Lysis v2", "BenchSide/Tables/BSA"]);
});

function kv() { const m = new Map(); return { m, get: async k => m.get(k), set: async (k, v) => void m.set(k, v), del: async k => void m.delete(k), list: async p => [...m.keys()].filter(k => k.startsWith(p)) }; }
function lab(d, app = "gel") {
  const db = kv(), storage = mem(), host = globalThis.BenchProjects.host(app, db), E = globalThis.GelEngine, F = globalThis.MeasureEngine;
  return { db, host, run: () => BD.projects(Object.assign(opt(d, storage), { app, folder: "Gels" }), host).sync(), storage,
    async add(id, name, key, edited = 100) { const p = app === "gel" ? E.newProject(name) : F.newProject(name); p.id = id; p.edited = edited; p.image = { key, w: 40, h: 30, name: "a.png" }; const q = globalThis[app === "gel" ? "GelEngine" : "MeasureEngine"].clean(p); await db.set(`${app}/project/${id}`, q); await db.set(`${app}/blob/${key}`, new Blob([new Uint8Array([0, 255, 13, 10, 13, 10, 45, 45, 98, 115])], { type: "image/png" })); return q; },
    get: id => db.get(`${app}/project/${id}`), names: async () => (await host.list()).map(p => p.project.name).sort() };
}
test("gels travel with their photo, byte for byte, and only edits are sent again", async () => {
  const d = fakeDrive(), A = lab(d), B = lab(d); await A.add("g1", "Digest", "k1"); await A.db.set("gel/folders", [{ id: "fo", name: "Cloning", color: "#C1532C" }]); (await A.get("g1")).folder = "fo";
  assert.deepEqual(await A.run(), { down: 0, up: 1 }); assert.deepEqual(d.tree(), ["BenchSide/Gels/App data/Digest.json", "BenchSide/Gels/Digest.png"]);
  assert.deepEqual(await B.run(), { down: 1, up: 0 }); assert.deepEqual(await B.names(), ["Digest"]); assert.equal((await B.db.get("gel/folders"))[0].name, "Cloning");
  assert.deepEqual([...new Uint8Array(await (await B.db.get("gel/blob/k1")).arrayBuffer())], [0, 255, 13, 10, 13, 10, 45, 45, 98, 115]);
  assert.deepEqual(await B.run(), { down: 0, up: 0 }); assert.deepEqual(await A.run(), { down: 0, up: 0 });
  const q = await B.get("g1"); q.name = "Digest 2"; q.edited = 300; assert.deepEqual(await B.run(), { down: 0, up: 1 }); assert.equal(d.stats.photos, 1);
  await A.run(); assert.equal((await A.get("g1")).name, "Digest 2");
});
test("two devices edit one gel: the newer edit wins on both", async () => {
  const d = fakeDrive(), A = lab(d), B = lab(d); await A.add("g1", "v0", "k1"); await A.run(); await B.run();
  Object.assign(await A.get("g1"), { name: "from A", edited: 500 }); Object.assign(await B.get("g1"), { name: "from B", edited: 400 });
  await B.run(); await A.run(); await B.run(); await A.run(); assert.equal((await A.get("g1")).name, "from A"); assert.equal((await B.get("g1")).name, "from A");
});
test("a gel in the tool's trash, then deleted for good, follows on the other device", async () => {
  const d = fakeDrive(), A = lab(d), B = lab(d); await A.add("g1", "x", "k1"); await A.run(); await B.run();
  (await A.get("g1")).trashed = 999; await A.run(); await B.run(); assert.equal((await B.get("g1")).trashed, 999);
  await A.host.del("g1"); await A.run(); await B.run(); assert.deepEqual(await B.names(), []); assert.equal(await B.db.get("gel/blob/k1"), undefined); assert.deepEqual(d.tree(), []);
  const C = lab(d); assert.deepEqual(await C.run(), { down: 0, up: 0 });
});
test("a photo or project binned by hand in Drive is put back", async () => {
  const d = fakeDrive(), A = lab(d); await A.add("g1", "x", "k1"); await A.run();
  for (const f of d.files.values()) if (/^x\./.test(f.name)) f.trashed = true;
  const st = A.storage.get("proj.gel"); st.cursor = null; A.storage.set("proj.gel", st); await A.run(); assert.equal(d.tree().length, 2); assert.ok(await A.get("g1"));
});
test("photo measurements use their own files; a broken project from Drive is refused", async () => {
  const d = fakeDrive(), A = lab(d, "measure"), B = lab(d, "measure"); await A.add("m1", "Zone", "k9"); await A.run(); await B.run(); assert.deepEqual(await B.names(), ["Zone"]);
  const f = d.find(x => x.name === "Zone.json"); f.content = "{\"project\":{\"id\":\"../x\"}}"; f.appProperties.updatedAt = "99999999999999"; f.modifiedTime = "2027-01-01T00:00:00Z"; await B.run(); assert.deepEqual(await B.names(), ["Zone"]);
});
