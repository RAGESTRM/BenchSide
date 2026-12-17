// Sync engine against an in-memory fake server that mimics supabase/schema.sql (newest edit wins, tombstones).
import { test } from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
require("../../docs/js/sync.js");
const { createEngine } = globalThis.BenchSync;

function fakeServer() {
  const rows = new Map(); let clock = 0;
  return {
    rows,
    pull: async cursor => { const out = [...rows.values()].filter(r => cursor == null || r.server_updated_at > cursor).sort((a, b) => a.server_updated_at - b.server_updated_at); return { rows: out.map(r => ({ ...r })), cursor: out.length ? out[out.length - 1].server_updated_at : cursor }; },
    push: async list => { for (const r of list) { const old = rows.get(r.id); if (old && r.updated_at < old.updated_at) continue; rows.set(r.id, { ...r, server_updated_at: ++clock }); } }
  };
}
function device(server) {
  const items = {}, store = {};
  const host = { items: () => items, apply: ch => ch.forEach(c => { if (c.deleted) delete items[c.id]; else items[c.id] = c.item; }), storage: { get: k => store[k], set: (k, v) => { store[k] = JSON.parse(JSON.stringify(v)); } } };
  const eng = createEngine(host, server);
  return {
    items, eng,
    put(item, at) { items[item.id] = { ...item, updatedAt: at }; eng.markDirty(item.id); },
    del(id, at) { const k = items[id].kind; delete items[id]; eng.markDeleted(id, k); const t = store.syncTombs; t[id].at = at; store.syncTombs = t; }
  };
}

test("an item created on one device appears on another", async () => {
  const s = fakeServer(), A = device(s), B = device(s);
  A.put({ id: "p1", kind: "protocol", title: "Miniprep" }, 100);
  assert.deepEqual(await A.eng.sync(), { pulled: 0, pushed: 1 });
  await B.eng.sync();
  assert.equal(B.items.p1.title, "Miniprep"); assert.equal(B.items.p1.updatedAt, 100);
});
test("newest edit wins in both directions, older edits never overwrite", async () => {
  const s = fakeServer(), A = device(s), B = device(s);
  A.put({ id: "p1", kind: "protocol", title: "v1" }, 100); await A.eng.sync(); await B.eng.sync();
  B.put({ id: "p1", kind: "protocol", title: "v2 (newer, from B)" }, 200);
  A.put({ id: "p1", kind: "protocol", title: "v1b (older, from A offline)" }, 150);
  await B.eng.sync(); await A.eng.sync(); await B.eng.sync();
  assert.equal(A.items.p1.title, "v2 (newer, from B)");
  assert.equal(B.items.p1.title, "v2 (newer, from B)");
  assert.equal(s.rows.get("p1").updated_at, 200);
});
test("deletions propagate as tombstones", async () => {
  const s = fakeServer(), A = device(s), B = device(s);
  A.put({ id: "d1", kind: "dataset", name: "MTT" }, 100); await A.eng.sync(); await B.eng.sync();
  assert.ok(B.items.d1);
  A.del("d1", 300); await A.eng.sync(); await B.eng.sync();
  assert.equal(B.items.d1, undefined); assert.equal(s.rows.get("d1").deleted, true);
});
test("a newer edit beats an older delete", async () => {
  const s = fakeServer(), A = device(s), B = device(s);
  A.put({ id: "x", kind: "plate", name: "P" }, 100); await A.eng.sync(); await B.eng.sync();
  A.del("x", 200); B.put({ id: "x", kind: "plate", name: "P edited" }, 300);
  await A.eng.sync(); await B.eng.sync(); await A.eng.sync();
  assert.equal(A.items.x.name, "P edited"); assert.equal(B.items.x.name, "P edited");
});
test("first sign-in merges existing local data; local-only state is not uploaded", async () => {
  const s = fakeServer(), A = device(s);
  A.items.old = { id: "old", kind: "protocol", title: "Made before sign-in", updatedAt: 50 };
  A.items.chat = { id: "chat", kind: "chatlog" };
  A.eng.markAllDirty();
  const r = await A.eng.sync();
  assert.equal(r.pushed, 1); assert.ok(s.rows.get("old")); assert.equal(s.rows.get("chat"), undefined);
  assert.equal(s.rows.get("old").data.updatedAt, undefined);
});
test("overlapping sync calls are coalesced", async () => {
  const s = fakeServer(), A = device(s);
  A.put({ id: "a", kind: "protocol" }, 1);
  const [r1, r2] = await Promise.all([A.eng.sync(), A.eng.sync()]);
  assert.deepEqual(r1, r2); assert.equal(A.eng.pending(), 0);
});

test("Supabase adapter sends the user id and keeps column defaults", async () => {
  const calls = [];
  const client = { from: () => ({ upsert: async (rows, opts) => { calls.push({ rows, opts }); return { error: null }; } }) };
  const be = globalThis.BenchSync.supabaseBackend(client, "user-1");
  await be.push([{ id: "n1", kind: "note", data: { title: "x" }, updated_at: 5, deleted: false }]);
  assert.equal(calls[0].rows[0].user_id, "user-1");
  assert.equal(calls[0].rows[0].kind, "note");
  assert.deepEqual(calls[0].opts, { onConflict: "user_id,id", defaultToNull: false });
  assert.ok(globalThis.BenchSync.SYNCED_KINDS.includes("equation"));
  assert.ok(!globalThis.BenchSync.SYNCED_KINDS.includes("timer"));
});
