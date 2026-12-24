"""Two devices, one pretend Google Drive: the move out of the hidden folder, gels and photos, Docs copies, deletions, lost storage."""

import sys, json

sys.path.insert(0, "/home/claude/tap")
sys.path.insert(0, "/home/claude/benchside/tools/checks")
from harness import H
from fake_drive import FakeDrive

ok = []
bad = []


def ck(n, c, d=""):
    (ok if c else bad).append((n, str(d)[:400]))


fd = FakeDrive()
ME = "tok2"
h = H("/tmp/x")
errs = []
STUB = "window.BENCHSIDE_TEST_GOOGLE={signIn:async()=>({email:'a@x.com',accessToken:'tok2'}),authorize:async()=>'tok2'};window.supabase={createClient:()=>({auth:{getSession:async()=>({data:{session:null}}),onAuthStateChange(){},signOut:async()=>{}},from:()=>({select:()=>({maybeSingle:async()=>({data:null})}),upsert:async()=>({})})})}"


def device():
    c = h.b.new_context(viewport={"width": 390, "height": 844}, service_workers="block")
    c.route("**://www.googleapis.com/**", fd.route)
    c.add_init_script("try{localStorage.setItem('benchside.welcomed','true')}catch(e){}" + STUB)
    p = c.new_page()
    p.set_default_timeout(6000)
    p.on("pageerror", lambda e: errs.append(str(e)[:200]))
    p.goto(h.base + "#home")
    p.wait_for_timeout(900)
    p.evaluate("window.BSSplash&&BSSplash.end()")
    return p


def sync(p):
    p.evaluate(
        "async()=>{Drive.needsReconnect=false; while(Drive.state==='syncing') await new Promise(r=>setTimeout(r,50)); await Drive.run(true); return Drive.state}"
    )
    return p.evaluate("[Drive.state,Drive.error,(pref(Drive.key('last'),{})||{}).msg]")


put = lambda p, o: p.evaluate("o=>Store.put(o,true)", o)
names = lambda: fd.tree(ME)
# before 2.12: everything in the hidden folder; device A knows one item, a second item only ever reached Drive from another phone
A = device()
old = lambda i, k, d, t: fd.add(
    ME,
    f"item-{i}.json",
    {"bs": "item", "id": i, "kind": k, "updatedAt": str(t), "deleted": "0"},
    json.dumps({**d, "id": i, "kind": k, "updatedAt": t, "createdAt": 1}),
)
old(
    "pX",
    "protocol",
    {"title": "Only on the other phone", "steps": [{"id": "s", "text": "Spin"}], "materials": []},
    1000,
)
put(
    A,
    {
        "id": "pA",
        "kind": "protocol",
        "title": 'Mini: prep / "A"',
        "steps": [
            {"id": "s1", "title": "Lyse", "text": "Add <P2>", "timers": [{"id": "t", "label": "Lyse", "seconds": 300}]}
        ],
        "materials": [{"name": "P1", "amount": "250 µL"}],
        "createdAt": 1,
    },
)
put(
    A,
    {
        "id": "d1",
        "kind": "dataset",
        "name": "BSA curve",
        "columns": ["x", "y"],
        "rows": [["1", "=1+1"], ["2", "-3.5"]],
        "createdAt": 1,
    },
)
A.evaluate(
    "()=>{setPref('drive',{email:'a@x.com',at:1});setPref('driveTok',{t:'tok1',exp:Date.now()+9e5});setPref('drive.a@x.com.syncCursor','2026-01-01T00:00:00.000Z');setPref('drive.a@x.com.merged',true);setPref('ai',{provider:'gemini',apiKey:'SECRET-KEY',model:'',baseUrl:''});setPref('aiAt',Date.now())}"
)
A.reload()
A.wait_for_timeout(2600)
ck("says why before Google asks", "folder you can open" in A.inner_text("#sheetBg"))
A.screenshot(path="/tmp/dr0.png")
A.click("[data-da=no]")
A.wait_for_timeout(400)
ck("an updated phone asks once, and says the work is safe", A.evaluate("Drive.mustAllow()"))
A.evaluate("go('sync')")
A.wait_for_timeout(500)
ck("with a button", "Allow the BenchSide folder" in A.inner_text("#syncDrive"), A.inner_text("#syncDrive"))
A.screenshot(path="/tmp/dr1.png")
ck("nothing written before that", names() == [], names())
A.click("[data-sact=reconnect]")
A.wait_for_timeout(2500)
st = sync(A)
ck("sync finishes", st[0] == "ok" and "not everything" not in st[2], st)
t = names()
ck(
    "item only in the hidden folder is not lost",
    A.evaluate("!!Store.get('pX')") and any("Only on the other phone" in x for x in t),
    t,
)
ck(
    "files have readable names in folders",
    "BenchSide/App data/BSA curve.json" in t
    and "BenchSide/Protocols/Mini prep A" in t
    and "BenchSide/Tables/BSA curve" in t,
    t,
)
vis = b"".join(f["body"] for f in fd.of(ME).values() if f["parents"][0] != "appDataFolder")
hid = b"".join(f["body"] for f in fd.of(ME).values() if f["parents"][0] == "appDataFolder")
ck("the AI key is only in the hidden place", b"SECRET-KEY" not in vis and b"SECRET-KEY" in hid)
ck("old hidden copy kept", any(f["name"] == "item-pX.json" for f in fd.of(ME).values()))
doc = next(f for f in fd.of(ME).values() if f["name"] == "Mini prep A" and "document" in f.get("mimeType", ""))
ck(
    "the Doc is readable and safe",
    b"Add &lt;P2&gt;" in doc["body"] and "250 µL".encode() in doc["body"],
    doc["body"][:300],
)
sh = next(f for f in fd.of(ME).values() if "spreadsheet" in f.get("mimeType", ""))
ck(
    "a cell cannot become a formula, a negative number stays one",
    b"'=1+1" in sh["body"] and b"'-3.5" not in sh["body"],
    sh["body"],
)
ck("link to the folder", "drive.google.com/drive/folders/" in (A.evaluate("Drive.folderUrl()") or ""))
A.evaluate("render()")
A.wait_for_timeout(500)
A.screenshot(path="/tmp/dr2.png")
# gels: three projects, two sharing one photo
MK = """async([id,name,key])=>{const c=document.createElement('canvas');c.width=60;c.height=40;c.getContext('2d').fillRect(5,5,20,8);const b=await new Promise(r=>c.toBlob(r,'image/png'));
 const p=GelEngine.newProject?GelEngine.newProject(name):{}; Object.assign(p,{id,name,edited:Date.now(),image:{key,w:60,h:40,name:'x.png'}}); return await BenchProjects.host('gel').put({project:p,folder:null,thumb:null},key,b)}"""
for a in (["g1", "Colony PCR", "k1"], ["g2", "Colony PCR copy", "k1"], ["g3", "Digest", "k3"]):
    r = A.evaluate(MK, a)
    ck("stored " + a[0], bool(r), r)
st = sync(A)
t = names()
ck(
    "gels and photos reach Drive, a shared photo once",
    sum(x.startswith("BenchSide/Gels/App data/") for x in t) == 3
    and sum(x.startswith("BenchSide/Gels/") and x.endswith(".png") for x in t) == 2,
    [t, st],
)
B = device()
B.evaluate("()=>{setPref('welcomed',true)}")
B.evaluate("Account.googleSignIn()")
B.wait_for_timeout(2500)
st = sync(B)
cnt = lambda p: p.evaluate("BenchProjects.host('gel').list().then(l=>l.map(x=>x.id).sort().join())")
ck(
    "a new phone gets everything",
    B.evaluate("['pA','pX','d1'].every(i=>Store.get(i))")
    and cnt(B) == "g1,g2,g3"
    and B.evaluate("BenchProjects.host('gel').photo('k3').then(b=>b&&b.size>50)"),
    [st, cnt(B)],
)
ck("and the AI key", B.evaluate("aiSettings().apiKey") == "SECRET-KEY")
n = len(fd.of(ME))
sync(B)
sync(A)
ck("syncing again writes nothing", len(fd.of(ME)) == n, [n, len(fd.of(ME))])
B.evaluate("BenchProjects.host('gel').del('g3')")
sync(B)
sync(A)
ck("deleting a gel reaches the other phone", cnt(A) == "g1,g2", cnt(A))
A.evaluate("Store.remove?Store.remove('d1'):null")
sync(A)
sync(B)
ck(
    "deleting a table does too",
    not B.evaluate("!!Store.get('d1')") and "BenchSide/Tables/BSA curve" not in names(),
    names(),
)
A.evaluate("BenchProjects.host('gel').clear()")
sync(A)
sync(B)
ck(
    "a phone that lost its gels gets them back, and nobody else loses them",
    cnt(A) == "g1,g2" and cnt(B) == "g1,g2",
    [cnt(A), cnt(B)],
)
f = next(f for f in fd.of(ME).values() if f["appProperties"].get("id") == "pA" and f["parents"][0] != "appDataFolder")
f["trashed"] = True
f["modifiedTime"] = fd.tick()
sync(A)
ck(
    "a file binned by hand in Drive is put back",
    any(
        x["appProperties"].get("id") == "pA"
        and not fd.pub(fd.of(ME), x)["trashed"]
        and x["appProperties"].get("bs") == "item"
        and x["parents"][0] != "appDataFolder"
        for x in fd.of(ME).values()
    )
    and A.evaluate("!!Store.get('pA')"),
    names(),
)
root = next(f for f in fd.of(ME).values() if f["appProperties"].get("path") == "BenchSide")
root["trashed"] = True
root["modifiedTime"] = fd.tick()
st = sync(A)
sync(A)
t = names()
ck(
    "the whole folder binned: built again from the phone",
    any("Only on the other phone" in x for x in t)
    and any("Gels/App data" in x for x in t)
    and A.evaluate("!!Store.get('pX')"),
    [st, t],
)
sync(B)
ck("and the other phone keeps its work", B.evaluate("['pA','pX'].every(i=>Store.get(i))") and cnt(B) == "g1,g2", cnt(B))
# backup file and back
A.evaluate("()=>{setPref('syncPhotos',false); clearTimeout(Drive.timer)}")
A.wait_for_timeout(300)
r = A.evaluate(
    "async()=>{const d=await BenchProjects.pack(); await BenchProjects.clear(); const n=await BenchProjects.unpack(JSON.parse(JSON.stringify(d))); return [d.projects.length,Object.keys(d.photos).length,n]}"
)
ck("a backup file holds gels and photos", r == [2, 1, 2] and cnt(A) == "g1,g2", r)
fd.deny = lambda t: True
st = sync(A)
ck("no permission: says what to do, work stays", st[0] == "reconnect" and A.evaluate("!!Store.get('pA')"), st)
print(len(ok), "of", len(ok) + len(bad))
[print("FAIL", *b) for b in bad]
print(errs[:4], h.errs[:3])
h.close()
