// Drive backend + sync engine against an in-memory fake of the Drive v3 REST API (appDataFolder only).
import { test } from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
require("../../docs/js/sync.js");
require("../../docs/js/drive.js");
const { createEngine } = globalThis.BenchSync;
const { driveBackend, backups, settings } = globalThis.BenchDrive;

function fakeDrive() {
  const files = new Map(); let n = 0, clock = Date.parse("2026-12-17T10:00:00Z");
  const stats = { reads: 0, writes: 0, lists: 0 };
  const tick = () => new Date((clock += 1000)).toISOString();
  const json = (body, status = 200) => ({ ok: status < 300, status, json: async () => body, text: async () => (typeof body === "string" ? body : JSON.stringify(body)) });
  function parseMultipart(body) {
    const parts = body.split(/--bs[a-z0-9]+/).filter(p => p.includes("\r\n\r\n"));
    const pick = p => p.slice(p.indexOf("\r\n\r\n") + 4).replace(/\r\n$/, "");
    return { meta: JSON.parse(pick(parts[0])), content: pick(parts[1]) };
  }
  async function fetch(url, init = {}) {
    if (!/^Bearer tok/.test(init.headers.Authorization)) return json({ error: { message: "Invalid Credentials" } }, 401);
    const u = new URL(url), method = init.method || "GET";
    const idm = u.pathname.match(/\/files\/([^/]+)$/);
    if (method === "GET" && !idm) {
      stats.lists++;
      const q = u.searchParams.get("q");
      let out = [...files.values()];
      const bs = q.match(/value='(\w+)'/); if (bs) out = out.filter(f => f.appProperties.bs === bs[1]);
      const mt = q.match(/modifiedTime > '([^']+)'/); if (mt) out = out.filter(f => f.modifiedTime > mt[1]);
      const nm = q.match(/name = '([^']+)'/); if (nm) out = out.filter(f => f.name === nm[1]);
      return json({ files: out.map(({ content, ...m }) => m) });
    }
    if (method === "GET" && u.searchParams.get("alt") === "media") { stats.reads++; const f = files.get(idm[1]); return f ? json(f.content) : json({ error: { message: "nf" } }, 404); }
    if (method === "POST") { stats.writes++; const { meta, content } = parseMultipart(init.body); assert.deepEqual(meta.parents, ["appDataFolder"]); const f = { id: "f" + ++n, name: meta.name, appProperties: meta.appProperties, modifiedTime: tick(), content }; files.set(f.id, f); const { content: _, ...m } = f; return json(m); }
    if (method === "PATCH") { stats.writes++; const f = files.get(idm[1]); if (!f) return json({ error: { message: "nf" } }, 404); const { meta, content } = parseMultipart(init.body); Object.assign(f, { appProperties: meta.appProperties, content, modifiedTime: tick() }); const { content: _, ...m } = f; return json(m); }
    if (method === "DELETE") { files.delete(idm[1]); return json({}, 204); }
    return json({ error: { message: "bad" } }, 400);
  }
  return { files, stats, fetch };
}
function device(drive, tokenOk = () => true) {
  const items = {}, store = {};
  const storage = { get: k => (k in store ? JSON.parse(JSON.stringify(store[k])) : null), set: (k, v) => { store[k] = JSON.parse(JSON.stringify(v)); } };
  const backend = driveBackend({ token: async () => (tokenOk() ? "tok" : "expired"), storage, fetch: drive.fetch });
  const eng = createEngine({ items: () => items, apply: ch => ch.forEach(c => { if (c.deleted) delete items[c.id]; else items[c.id] = c.item; }), storage }, backend);
  return { items, eng, storage, put(it, at) { items[it.id] = { ...it, updatedAt: at }; eng.markDirty(it.id); }, del(id, at) { const k = items[id].kind; delete items[id]; eng.markDeleted(id, k); const t = store.syncTombs; t[id].at = at; store.syncTombs = t; } };
}

test("items travel through Drive between devices, one file per item", async () => {
  const d = fakeDrive(), A = device(d), B = device(d);
  A.put({ id: "p1", kind: "protocol", title: "Miniprep" }, 100);
  A.put({ id: "n1", kind: "note", title: "Lot" }, 101);
  assert.deepEqual(await A.eng.sync(), { pulled: 0, pushed: 2 });
  assert.equal(d.files.size, 2);
  const f = [...d.files.values()].find(x => x.appProperties.id === "p1");
  assert.equal(f.name, "item-p1.json"); assert.equal(f.appProperties.kind, "protocol"); assert.equal(f.appProperties.updatedAt, "100");
  await B.eng.sync();
  assert.equal(B.items.p1.title, "Miniprep"); assert.equal(B.items.n1.updatedAt, 101);
});
test("edits update the same file; newest edit wins; own uploads aren't re-downloaded", async () => {
  const d = fakeDrive(), A = device(d), B = device(d);
  A.put({ id: "p1", kind: "protocol", title: "v1" }, 100); await A.eng.sync(); await B.eng.sync();
  const reads = d.stats.reads;
  await A.eng.sync(); // nothing new for A: its own file must not be downloaded again
  assert.equal(d.stats.reads, reads);
  B.put({ id: "p1", kind: "protocol", title: "v2 from B" }, 200);
  A.put({ id: "p1", kind: "protocol", title: "older A edit" }, 150);
  await B.eng.sync(); await A.eng.sync(); await B.eng.sync();
  assert.equal(A.items.p1.title, "v2 from B"); assert.equal(B.items.p1.title, "v2 from B");
  assert.equal(d.files.size, 1);
});
test("deletions sync as tombstone files", async () => {
  const d = fakeDrive(), A = device(d), B = device(d);
  A.put({ id: "t1", kind: "dataset", name: "MTT" }, 100); await A.eng.sync(); await B.eng.sync();
  A.del("t1", 300); await A.eng.sync(); await B.eng.sync();
  assert.equal(B.items.t1, undefined);
  assert.equal([...d.files.values()][0].appProperties.deleted, "1");
});
test("duplicate files for one item are cleaned up, newest kept", async () => {
  const d = fakeDrive(), A = device(d);
  A.put({ id: "x", kind: "note", title: "A" }, 100); await A.eng.sync();
  // Two devices created the same item at the same moment: a second file with a newer edit.
  d.files.set("dup", { id: "dup", name: "item-x.json", appProperties: { bs: "item", id: "x", kind: "note", updatedAt: "200", deleted: "0" }, modifiedTime: "2026-12-17T11:00:00.000Z", content: JSON.stringify({ id: "x", kind: "note", title: "B newer" }) });
  assert.equal(d.files.size, 2);
  const C = device(d); await C.eng.sync(); await new Promise(r => setTimeout(r, 10));
  assert.equal(C.items.x.title, "B newer"); assert.equal(d.files.size, 1); assert.ok(d.files.has("dup"));
  await A.eng.sync(); assert.equal(A.items.x.title, "B newer");
});
test("an expired token surfaces as an auth error", async () => {
  const d = fakeDrive(); let ok = false; const A = device(d, () => ok);
  A.put({ id: "p", kind: "protocol", title: "x" }, 1);
  await assert.rejects(A.eng.sync(), e => e.auth === true && /expired/i.test(e.message));
  ok = true; assert.deepEqual(await A.eng.sync(), { pulled: 0, pushed: 1 });
});
test("backups: create, list newest first with counts, prune old automatic ones", async () => {
  const d = fakeDrive(), store = {};
  const bk = backups({ token: async () => "tok", storage: { get: k => store[k], set: (k, v) => (store[k] = v) }, fetch: d.fetch });
  const m = await bk.create({ items: [{ id: "a" }, { id: "b" }] }, { auto: false });
  for (let i = 0; i < 16; i++) await bk.create({ items: [{ id: "a" }] }, { auto: true });
  let list = await bk.list(); assert.equal(list.length, 17);
  assert.equal(list.find(b => b.fileId === m.fileId).count, 2);
  assert.equal(await bk.prune(14), 2);
  list = await bk.list(); assert.equal(list.filter(b => b.auto).length, 14); assert.ok(list.some(b => !b.auto));
  assert.deepEqual((await bk.read(m.fileId)).items.length, 2);
});

test("AI settings live in one settings file; newest write wins and duplicates are cleaned", async () => {
  const d = fakeDrive(), tok = async () => "tok";
  const A = settings({ token: tok, fetch: d.fetch }), B = settings({ token: tok, fetch: d.fetch });
  assert.equal(await A.read(), null);
  const w = await A.write({ ai: { provider: "gemini", apiKey: "k1", model: "m1", baseUrl: "" } }, 500);
  assert.equal(d.files.size, 1);
  assert.equal([...d.files.values()][0].appProperties.bs, "settings");
  const r = await B.read();
  assert.equal(r.updatedAt, 500); assert.equal(r.data.ai.apiKey, "k1"); assert.equal(r.fileId, w.fileId);
  await B.write({ ai: { provider: "gemini", apiKey: "k2", model: "m2", baseUrl: "" } }, 900, r.fileId);
  assert.equal(d.files.size, 1);
  assert.equal((await A.read()).data.ai.model, "m2");
  // two devices that both created a file before seeing each other's
  await A.write({ ai: { apiKey: "old" } }, 100);
  assert.equal(d.files.size, 2);
  const n = await A.read();
  assert.equal(n.data.ai.apiKey, "k2");
  await new Promise(res => setTimeout(res, 0));
  assert.equal(d.files.size, 1);
  // a file deleted elsewhere is recreated
  d.files.clear();
  const again = await A.write({ ai: { apiKey: "k3" } }, 1000, n.fileId);
  assert.ok(again.fileId); assert.equal((await B.read()).data.ai.apiKey, "k3");
});
