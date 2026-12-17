"""Patch the Capacitor-generated Android project after `cap add android`.

Usage: python scripts/android/patch_android.py android [--version-code N] [--version-name X.Y.Z]

* Adds USE_EXACT_ALARM so protocol timers alert on time with the phone locked.
  (Play Store policy restricts this permission to alarm/clock apps; this app is
  sideloaded, so it applies. Remove it before any Play Store release.)
* Sets versionCode / versionName so each build installs as an update.
"""

from __future__ import annotations

import argparse
import re
import sys
from pathlib import Path

EXTRA_PERMISSIONS = [
    "android.permission.USE_EXACT_ALARM",
    "android.permission.POST_NOTIFICATIONS",
]


def patch_manifest(text: str) -> str:
    for perm in EXTRA_PERMISSIONS:
        if f'android:name="{perm}"' in text:
            continue
        line = f'    <uses-permission android:name="{perm}" />\n'
        if "</manifest>" not in text:
            raise ValueError("AndroidManifest.xml has no closing </manifest> tag")
        text = text.replace("</manifest>", line + "</manifest>", 1)
    return text


def patch_gradle(text: str, version_code: int | None, version_name: str | None) -> str:
    if version_code is not None:
        text, n = re.subn(r"versionCode\s+\d+", f"versionCode {int(version_code)}", text, count=1)
        if not n:
            raise ValueError("versionCode not found in app/build.gradle")
    if version_name is not None:
        text, n = re.subn(r'versionName\s+"[^"]*"', f'versionName "{version_name}"', text, count=1)
        if not n:
            raise ValueError("versionName not found in app/build.gradle")
    return text


def main(argv: list[str] | None = None) -> int:
    ap = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    ap.add_argument("android_dir", type=Path)
    ap.add_argument("--version-code", type=int)
    ap.add_argument("--version-name")
    args = ap.parse_args(argv)

    manifest = args.android_dir / "app" / "src" / "main" / "AndroidManifest.xml"
    gradle = args.android_dir / "app" / "build.gradle"
    manifest.write_text(patch_manifest(manifest.read_text(encoding="utf-8")), encoding="utf-8")
    gradle.write_text(
        patch_gradle(gradle.read_text(encoding="utf-8"), args.version_code, args.version_name), encoding="utf-8"
    )
    print(f"Patched {manifest} and {gradle}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
