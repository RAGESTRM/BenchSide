"""Copy the browser app, and optionally a released APK, into a checkout of the website repo.

usage: python3 scripts/publish_site.py SITE_FOLDER [APK_FILE BUILD_NUMBER "What is new"]

SITE/app/       the browser version (docs/, minus the build stamp that belongs in the APK)
SITE/download/  the newest APK and latest.json, which the app's update check and the download buttons read
"""

import datetime
import hashlib
import json
import pathlib
import re
import shutil
import sys

ROOT = pathlib.Path(__file__).resolve().parent.parent


def stamp(app):
    """Put a stamp of each file's content in its address, so a browser never runs a new page with a script it saved earlier."""
    page, count = app / "index.html", 0

    def one(m):
        nonlocal count
        file = app / m[2]
        if not file.is_file():
            return m[0]
        count += 1
        return f'{m[1]}{m[2]}?v={hashlib.sha256(file.read_bytes()).hexdigest()[:10]}"'

    text = re.sub(
        r'(<(?:script|link)\b[^>]*?\b(?:src|href)=")([\w./-]+\.(?:js|css))"', one, page.read_text(encoding="utf-8")
    )
    page.write_text(text, encoding="utf-8")
    return count


def main(argv):
    site = pathlib.Path(argv[0]).resolve()
    if not (site / "index.html").exists():
        raise SystemExit(f"{site} does not look like the website")
    app = site / "app"
    if app.exists():
        shutil.rmtree(app)
    shutil.copytree(ROOT / "docs", app, ignore=shutil.ignore_patterns("build.json", "README.md"))
    print("stamped", stamp(app), "scripts and styles")
    version = json.loads((ROOT / "package.json").read_text())["version"]
    print("app", version, sum(1 for p in app.rglob("*") if p.is_file()), "files")
    if len(argv) < 4:
        return
    apk, build, notes = pathlib.Path(argv[1]), int(argv[2]), argv[3]
    out = site / "download"
    out.mkdir(exist_ok=True)
    for old in out.glob("*.apk"):
        old.unlink()
    name = f"BenchSide-{version}.apk"
    shutil.copy(apk, out / name)
    info = {
        "version": version,
        "build": build,
        "file": name,
        "size": apk.stat().st_size,
        "notes": notes,
        "published": datetime.datetime.now(datetime.timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"),
    }
    (out / "latest.json").write_text(json.dumps(info, indent=1) + "\n")
    page = out / "index.html"  # the update page names a file too, for when latest.json can't be read
    if page.exists():
        page.write_text(
            re.sub(r'href="BenchSide-[\w.-]+\.apk"', f'href="{name}"', page.read_text(encoding="utf-8")),
            encoding="utf-8",
        )
    print("download", name, info["size"])


if __name__ == "__main__":
    main(sys.argv[1:])
