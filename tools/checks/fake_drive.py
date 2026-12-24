"""A stand-in for the Google Drive v3 API, one Drive per access token, for the browser checks."""

import json, re
from urllib.parse import urlparse, parse_qs

CORS = {"access-control-allow-origin": "*", "access-control-allow-headers": "*", "access-control-allow-methods": "*"}
FOLDER = "application/vnd.google-apps.folder"


class FakeDrive:
    def __init__(s):
        s.d = {}
        s.n = 0
        s.t = 0
        s.deny = None

    def tick(s):
        s.t += 1
        return "2026-12-23T%02d:%02d:%02d.000Z" % (s.t // 3600, s.t // 60 % 60, s.t % 60)

    def of(s, tok):
        return s.d.setdefault(tok, {})

    def pub(s, D, f):
        return {
            **{k: v for k, v in f.items() if k != "body"},
            "trashed": bool(f.get("trashed")) or any(p in D and s.pub(D, D[p])["trashed"] for p in f["parents"]),
        }

    def path(s, D, f):
        p = D.get(f["parents"][0])
        return (s.path(D, p) + "/" if p else "") + f["name"]

    def tree(s, tok):
        D = s.of(tok)
        return sorted(
            s.path(D, f)
            for f in D.values()
            if f["parents"][0] != "appDataFolder" and f.get("mimeType") != FOLDER and not s.pub(D, f)["trashed"]
        )

    def add(s, tok, name, props, body, parent="appDataFolder"):
        s.n += 1
        now = s.tick()
        s.of(tok)["f%d" % s.n] = {
            "id": "f%d" % s.n,
            "name": name,
            "parents": [parent],
            "appProperties": props,
            "createdTime": now,
            "modifiedTime": now,
            "body": body.encode(),
        }

    def route(s, route):
        r = route.request
        tok = r.headers.get("authorization", "")[7:]
        D = s.of(tok)
        u = urlparse(r.url)
        qs = parse_qs(u.query)
        J = lambda o, st=200: route.fulfill(
            status=st, content_type="application/json", body=json.dumps(o), headers=CORS
        )
        if r.method == "OPTIONS":
            return route.fulfill(status=204, headers=CORS)
        if s.deny and s.deny(tok):
            return J({"error": {"message": "Request had insufficient authentication scopes."}}, 403)
        m = re.search(r"/files/([^/]+)$", u.path)
        f = D.get(m[1]) if m else None
        if m and not f:
            return J({"error": {"message": "File not found"}}, 404)
        if r.method == "GET" and m:
            return route.fulfill(status=200, body=f["body"], headers=CORS)
        if r.method == "DELETE":
            del D[m[1]]
            return route.fulfill(status=204, headers=CORS)
        if r.method == "GET":
            q = qs["q"][0]
            fs = [
                s.pub(D, x)
                for x in D.values()
                if (x["parents"][0] == "appDataFolder") == (qs["spaces"][0] == "appDataFolder")
            ]
            for k, v in re.findall(r"appProperties has \{ key='(\w+)' and value='([^']+)' \}", q):
                fs = [x for x in fs if x["appProperties"].get(k) == v]
            nm = re.search(r"name = '([^']+)'", q)
            mt = re.search(r"modifiedTime > '([^']+)'", q)
            if nm:
                fs = [x for x in fs if x["name"] == nm[1]]
            if mt:
                fs = [x for x in fs if x["modifiedTime"] > mt[1]]
            if "trashed=false" in q:
                fs = [x for x in fs if not x["trashed"]]
            return J({"files": fs})
        b = r.post_data_buffer or b""
        body = None
        if "/upload/" in u.path:
            sep = b[: b.index(b"\r\n")]
            ps = b.split(b"\r\n" + sep)
            meta = json.loads(ps[0][len(sep) :].split(b"\r\n\r\n", 1)[1])
            body = ps[1].split(b"\r\n\r\n", 1)[1]
        else:
            meta = json.loads(b)
        if not f:
            s.n += 1
            f = D["f%d" % s.n] = {
                "id": "f%d" % s.n,
                "appProperties": {},
                "createdTime": s.tick(),
                "body": b"",
                "modifiedTime": s.tick(),
            }
        props = {**f["appProperties"], **meta.pop("appProperties", {})}
        f.update(meta)
        f["appProperties"] = props
        if body is not None:
            f["body"] = body
            f["modifiedTime"] = s.tick()
        J(s.pub(D, f))
