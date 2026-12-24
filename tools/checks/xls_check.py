"""Old .xls files read by docs/js/xls-read.js, cell by cell against xlrd. usage: xls_check.py FOLDER (of .xls files)"""

import base64, datetime, pathlib, subprocess, sys, time
import xlrd
from playwright.sync_api import sync_playwright

ROOT = pathlib.Path(__file__).resolve().parents[2]


def want(p):
    wb = xlrd.open_workbook(p)
    s = wb.sheet_by_index(0)
    out = []
    for r in range(s.nrows):
        row = []
        for c in s.row(r):
            if c.ctype == 3:
                y = xlrd.xldate_as_datetime(c.value, wb.datemode)
                y = (y + datetime.timedelta(milliseconds=500)).replace(microsecond=0)
                row.append(y.strftime("%Y-%m-%d %H:%M") if c.value % 1 else y.strftime("%Y-%m-%d"))
            elif c.ctype == 4:
                row.append("TRUE" if c.value else "FALSE")
            elif c.ctype == 5:
                row.append(xlrd.error_text_from_code[c.value])
            elif c.ctype == 2:
                row.append(float(c.value))
            else:
                row.append(str(c.value).strip())
        out.append(row)
    return [r for r in out if any(x != "" for x in r)]


srv = subprocess.Popen(
    [sys.executable, "-m", "http.server", "8781", "--directory", str(ROOT / "docs")],
    stdout=subprocess.DEVNULL,
    stderr=subprocess.DEVNULL,
)
time.sleep(1)
bad = 0
with sync_playwright() as pw:
    b = pw.chromium.launch()
    pg = b.new_page()
    pg.goto("http://127.0.0.1:8781/privacy-none.html")
    [pg.add_script_tag(path=str(ROOT / "docs/js" / f)) for f in ("core.js", "xlsx-read.js", "xls-read.js")]
    for p in sorted(pathlib.Path(sys.argv[1]).glob("*.xls")):
        got = pg.evaluate(
            "b=>BSXls.read(Uint8Array.from(atob(b),c=>c.charCodeAt(0)).buffer).catch(e=>'ERR '+e.message)",
            base64.b64encode(p.read_bytes()).decode(),
        )
        try:
            w = want(p)
        except Exception as e:
            print(p.name, "no reference:", str(got)[:160])
            continue
        diff = [] if isinstance(got, list) else [got]
        if not diff:
            if len(got) != len(w):
                diff.append(f"{len(got)} rows, expected {len(w)}")
            for i, (g, x) in enumerate(zip(got, w)):
                for j, y in enumerate(x):
                    ok = abs(float(g[j]) - y) <= 1e-12 * max(1, abs(y)) if isinstance(y, float) else g[j] == y
                    if not ok:
                        diff.append((i, j, g[j][:40], str(y)[:40]))
        bad += bool(diff)
        print(p.name, f"{len(w)} rows", "OK" if not diff else diff[:4])
    b.close()
srv.kill()
sys.exit(bad)
