"""Patch the Capacitor-generated Android project after `cap add android`.

Usage: python scripts/android/patch_android.py android [--version-code N] [--version-name X.Y.Z]

* Adds USE_EXACT_ALARM so protocol timers alert on time with the phone locked.
  (Play Store policy restricts this permission to alarm/clock apps; this app is
  sideloaded, so it applies. Remove it before any Play Store release.)
* Sets versionCode / versionName so each build installs as an update.
* Adds the BenchHaptics plugin (scripts/android/java/BenchHapticsPlugin.java) and
  registers it in MainActivity, for crisp tap / long-press haptics.
"""

from __future__ import annotations

import argparse
import re
import sys
from pathlib import Path

EXTRA_PERMISSIONS = [
    "android.permission.USE_EXACT_ALARM",
    "android.permission.POST_NOTIFICATIONS",
    "android.permission.VIBRATE",
]
PLUGIN_SRC = Path(__file__).resolve().parent / "java" / "BenchHapticsPlugin.java"
MAIN_ACTIVITY = """package {pkg};

import android.os.Bundle;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {{
    @Override
    public void onCreate(Bundle savedInstanceState) {{
        registerPlugin(BenchHapticsPlugin.class);
        super.onCreate(savedInstanceState);
    }}
}}
"""


def install_plugins(app_dir: Path) -> Path:
    """Copy the local plugin next to MainActivity and register it there."""
    mains = list((app_dir / "src" / "main" / "java").rglob("MainActivity.java"))
    if len(mains) != 1:
        raise ValueError(f"expected one MainActivity.java, found {len(mains)}")
    main = mains[0]
    pkg = re.search(r"^package\s+([\w.]+);", main.read_text(encoding="utf-8"), re.M).group(1)
    plugin = PLUGIN_SRC.read_text(encoding="utf-8").replace("package com.benchside.app;", f"package {pkg};", 1)
    (main.parent / "BenchHapticsPlugin.java").write_text(plugin, encoding="utf-8")
    main.write_text(MAIN_ACTIVITY.format(pkg=pkg), encoding="utf-8")
    return main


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
    main = install_plugins(args.android_dir / "app")
    print(f"Patched {manifest}, {gradle} and {main}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
