/* BenchSide Google Drive storage. Everything lives in the user's hidden app-data folder
 * (scope drive.appdata): one small JSON file per item, plus backup snapshots.
 *   item-<id>.json     appProperties {bs:"item", id, kind, updatedAt, deleted}
 *   backup-<time>.json appProperties {bs:"backup", auto, count, createdAt}
 * driveBackend() plugs into BenchSync.createEngine(). No DOM access. Exposes window.BenchDrive. */
(function (root) {
  "use strict";
  const API = "https://www.googleapis.com/drive/v3/files";
  const UPLOAD = "https://www.googleapis.com/upload/drive/v3/files";
  const FIELDS = "id,name,modifiedTime,appProperties";

  class DriveError extends Error {
    constructor(message, status) { super(message); this.status = status; this.auth = status === 401 || status === 403; }
  }

  /**
   * opts: {
   *   token(): Promise<string>     a valid OAuth access token with the drive.appdata scope
   *   storage: {get(k), set(k,v)}  small persistent state (item id -> Drive file id)
   *   fetch?                       fetch implementation (tests)
   * }
   */
  function createClient(opts) {
    const f = opts.fetch || ((...a) => root.fetch(...a));
    async function call(url, init = {}, signal) {
      const tok = await opts.token();
      const res = await f(url, Object.assign({}, init, { signal, headers: Object.assign({ Authorization: "Bearer " + tok }, init.headers || {}) }));
      if (!res.ok) {
        let msg = res.status + "";
        try { const j = await res.json(); msg = (j.error && (j.error.message || j.error)) || msg; } catch {}
        throw new DriveError(res.status === 401 ? "Google Drive access expired. Reconnect to continue syncing." : res.status === 403 ? "Google Drive refused access: " + msg : "Google Drive error: " + msg, res.status);
      }
      return res;
    }
    async function list(q, signal) {
      const out = []; let page = "";
      do {
        const url = `${API}?spaces=appDataFolder&pageSize=1000&fields=nextPageToken,files(${FIELDS})&q=${encodeURIComponent(q + " and trashed=false")}${page ? "&pageToken=" + encodeURIComponent(page) : ""}`;
        const j = await (await call(url, {}, signal)).json();
        out.push(...(j.files || [])); page = j.nextPageToken || "";
      } while (page);
      return out;
    }
    function multipart(meta, body) {
      const b = "bs" + Math.random().toString(36).slice(2);
      return { headers: { "Content-Type": "multipart/related; boundary=" + b },
        body: `--${b}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${JSON.stringify(meta)}\r\n--${b}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${body}\r\n--${b}--` };
    }
    async function create(name, appProperties, body, signal) {
      const m = multipart({ name, parents: ["appDataFolder"], mimeType: "application/json", appProperties }, body);
      return (await call(`${UPLOAD}?uploadType=multipart&fields=${FIELDS}`, { method: "POST", headers: m.headers, body: m.body }, signal)).json();
    }
    async function update(id, appProperties, body, signal) {
      const m = multipart({ appProperties }, body);
      return (await call(`${UPLOAD}/${encodeURIComponent(id)}?uploadType=multipart&fields=${FIELDS}`, { method: "PATCH", headers: m.headers, body: m.body }, signal)).json();
    }
    async function read(id, signal) { return (await call(`${API}/${encodeURIComponent(id)}?alt=media`, {}, signal)).text(); }
    async function remove(id, signal) { await call(`${API}/${encodeURIComponent(id)}`, { method: "DELETE" }, signal); }
    return { list, create, update, read, remove };
  }

  async function pool(items, n, fn) {
    let i = 0;
    const workers = Array.from({ length: Math.min(n, items.length) }, async () => { while (i < items.length) { const k = i++; await fn(items[k], k); } });
    await Promise.all(workers);
  }

  /** Sync backend for BenchSync.createEngine. */
  function driveBackend(opts) {
    const c = createClient(opts);
    const ids = () => opts.storage.get("driveFileIds") || {};
    const saveIds = m => opts.storage.set("driveFileIds", m);
    const props = r => ({ bs: "item", id: r.id, kind: r.kind, updatedAt: String(r.updated_at), deleted: r.deleted ? "1" : "0" });
    return {
      async pull(cursor, wants, o = {}) {
        // 5 s overlap so a file written in the same instant as the last listing is not missed.
        const since = cursor ? new Date(Date.parse(cursor) - 5000).toISOString() : null;
        const files = await c.list(`appProperties has { key='bs' and value='item' }${since ? ` and modifiedTime > '${since}'` : ""}`, o.signal);
        const map = ids(), best = {};
        let last = cursor;
        for (const fl of files) {
          const a = fl.appProperties || {}; if (!a.id) continue;
          if (!last || fl.modifiedTime > last) last = fl.modifiedTime;
          const cur = best[a.id];
          const better = !cur || Number(a.updatedAt) > Number(cur.appProperties.updatedAt) || (Number(a.updatedAt) === Number(cur.appProperties.updatedAt) && fl.modifiedTime > cur.modifiedTime);
          if (better) { if (cur) c.remove(cur.id).catch(() => {}); best[a.id] = fl; }
          else c.remove(fl.id).catch(() => {}); // duplicate written by two devices at once
        }
        const rows = Object.values(best).map(fl => { const a = fl.appProperties; map[a.id] = fl.id; return { id: a.id, kind: a.kind, updated_at: Number(a.updatedAt) || 0, deleted: a.deleted === "1", data: null, fileId: fl.id }; });
        saveIds(map);
        const need = rows.filter(r => !r.deleted && (!wants || wants(r.id, r.updated_at)));
        let done = 0;
        await pool(need, 4, async r => {
          try { r.data = JSON.parse(await c.read(r.fileId, o.signal)); } catch (e) { if (e instanceof DriveError) throw e; r.data = null; }
          if (o.progress) o.progress("down", ++done, need.length);
        });
        return { rows, cursor: last };
      },
      async push(rows, o = {}) {
        const map = ids(); let done = 0;
        await pool(rows, 4, async r => {
          const body = r.deleted ? "{}" : JSON.stringify(r.data);
          let fid = map[r.id];
          if (!fid) { const found = await c.list(`name = 'item-${r.id}.json'`, o.signal); if (found[0]) fid = found[0].id; }
          let res;
          try { res = fid ? await c.update(fid, props(r), body, o.signal) : await c.create(`item-${r.id}.json`, props(r), body, o.signal); }
          catch (e) { if (e.status === 404 && fid) res = await c.create(`item-${r.id}.json`, props(r), body, o.signal); else throw e; }
          map[r.id] = res.id;
          if (o.progress) o.progress("up", ++done, rows.length);
        });
        saveIds(map);
      },
      client: c
    };
  }

  /** Backups: whole-library snapshots in the same app folder. */
  function backups(opts) {
    const c = createClient(opts);
    return {
      async list(signal) {
        const files = await c.list("appProperties has { key='bs' and value='backup' }", signal);
        return files.map(fl => ({ fileId: fl.id, name: fl.name, auto: (fl.appProperties || {}).auto === "1", count: Number((fl.appProperties || {}).count) || 0, createdAt: Number((fl.appProperties || {}).createdAt) || Date.parse(fl.modifiedTime) }))
          .sort((a, b) => b.createdAt - a.createdAt);
      },
      async create(payload, { auto = false, signal } = {}) {
        const at = Date.now(), count = (payload.items || []).length;
        const name = `backup-${new Date(at).toISOString().replace(/[:.]/g, "-")}${auto ? "-auto" : ""}.json`;
        const f = await c.create(name, { bs: "backup", auto: auto ? "1" : "0", count: String(count), createdAt: String(at) }, JSON.stringify(payload), signal);
        return { fileId: f.id, name, auto, count, createdAt: at };
      },
      async read(fileId, signal) { return JSON.parse(await c.read(fileId, signal)); },
      async remove(fileId, signal) { await c.remove(fileId, signal); },
      /** Keep the newest `keep` automatic backups; manual backups are never pruned. */
      async prune(keep = 14, signal) {
        const auto = (await this.list(signal)).filter(b => b.auto);
        for (const b of auto.slice(keep)) await c.remove(b.fileId, signal).catch(() => {});
        return Math.max(0, auto.length - keep);
      }
    };
  }

  /** One small settings document (AI provider, key, model, base URL) in the same hidden folder.
   *  settings.json appProperties {bs:"settings", updatedAt}. Newest updatedAt wins; extra copies
   *  written by two devices at once are cleaned up on read. */
  function settings(opts) {
    const c = createClient(opts);
    const NAME = "settings.json";
    async function newest(signal) {
      const files = await c.list("appProperties has { key='bs' and value='settings' }", signal);
      const at = f => Number((f.appProperties || {}).updatedAt) || 0;
      files.sort((a, b) => at(b) - at(a) || (b.modifiedTime > a.modifiedTime ? 1 : -1));
      for (const extra of files.slice(1)) c.remove(extra.id).catch(() => {});
      return files[0] ? { fileId: files[0].id, updatedAt: at(files[0]) } : null;
    }
    return {
      /** -> {fileId, updatedAt, data} or null when nothing has been saved yet. */
      async read(signal) {
        const f = await newest(signal); if (!f) return null;
        let data = {};
        try { data = JSON.parse(await c.read(f.fileId, signal)) || {}; } catch (e) { if (e instanceof DriveError) throw e; }
        return Object.assign(f, { data });
      },
      async write(data, updatedAt, fileId, signal) {
        const props = { bs: "settings", updatedAt: String(updatedAt) }, body = JSON.stringify(data);
        if (fileId) {
          try { const r = await c.update(fileId, props, body, signal); return { fileId: r.id, updatedAt }; }
          catch (e) { if (e.status !== 404) throw e; }
        }
        const r = await c.create(NAME, props, body, signal);
        return { fileId: r.id, updatedAt };
      }
    };
  }

  root.BenchDrive = { driveBackend, backups, settings, createClient, DriveError };
})(typeof window !== "undefined" ? window : globalThis);
