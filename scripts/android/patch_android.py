"""Patch the Capacitor-generated Android project after `cap add android`.

Usage: python scripts/android/patch_android.py android [--version-code N] [--version-name X.Y.Z]

* Adds USE_EXACT_ALARM so protocol timers alert on time with the phone locked.
  (Play Store policy restricts this permission to alarm/clock apps; this app is
  sideloaded, so it applies. Remove it before any Play Store release.)
* Sets versionCode / versionName so each build installs as an update.
* Adds the plugins in scripts/android/java and registers them in the activity: BenchHaptics (crisp tap and
  long-press haptics) and BenchIcon (the launcher icon follows the colour picked in Settings).
* Gives every colour in docs/js/theme.js a launcher entry of its own. The activity itself becomes BenchActivity and
  the first entry keeps the name MainActivity, so a shortcut already on someone's home screen survives the update.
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
JAVA = Path(__file__).resolve().parent / "java"
PLUGINS = ["BenchHapticsPlugin", "BenchIconPlugin"]
THEME_JS = Path(__file__).resolve().parents[2] / "docs" / "js" / "theme.js"
ACTIVITY = """package {pkg};

import android.os.Bundle;
import com.getcapacitor.BridgeActivity;

public class BenchActivity extends BridgeActivity {{
    @Override
    public void onCreate(Bundle savedInstanceState) {{
{register}
        super.onCreate(savedInstanceState);
    }}
}}
"""
LAUNCHER = re.compile(
    r"\s*<intent-filter>\s*<action android:name=\"android\.intent\.action\.MAIN\"\s*/>\s*"
    r"<category android:name=\"android\.intent\.category\.LAUNCHER\"\s*/>\s*</intent-filter>"
)
ALIAS = """        <activity-alias
            android:name="{name}"
            android:targetActivity=".BenchActivity"
            android:enabled="{enabled}"
            android:exported="true"
            android:icon="@mipmap/{icon}"
            android:roundIcon="@mipmap/{icon}"
            android:label="@string/title_activity_main">
            <intent-filter>
                <action android:name="android.intent.action.MAIN" />
                <category android:name="android.intent.category.LAUNCHER" />
            </intent-filter>
        </activity-alias>
"""


def themes(js: str | None = None) -> list[dict]:
    """The colours in docs/js/theme.js: [{id, amb, pale, glow: [3]}], the installed one first."""
    out = []
    for line in (js or THEME_JS.read_text(encoding="utf-8")).splitlines():
        m = re.match(
            r'\s*\{ id: "(\w+)", name: "[^"]+", amb: "(#\w{6})", pale: "(#\w{6})", acc: "#\w{6}", glow: \["(#\w{6})", "(#\w{6})", "(#\w{6})"\]',
            line,
        )
        if m:
            out.append({"id": m[1], "amb": m[2], "pale": m[3], "glow": [m[4], m[5], m[6]]})
    if len(out) < 2:
        raise ValueError("no colours found in docs/js/theme.js")
    return out


def install_plugins(app_dir: Path) -> Path:
    """Replace the generated MainActivity with BenchActivity and put the local plugins next to it."""
    mains = list((app_dir / "src" / "main" / "java").rglob("MainActivity.java"))
    if len(mains) != 1:
        raise ValueError(f"expected one MainActivity.java, found {len(mains)}")
    old = mains[0]
    pkg = re.search(r"^package\s+([\w.]+);", old.read_text(encoding="utf-8"), re.M).group(1)
    ids = ", ".join(f'"{t["id"]}"' for t in themes())
    for name in PLUGINS:
        code = (
            (JAVA / f"{name}.java")
            .read_text(encoding="utf-8")
            .replace("package com.benchside.app;", f"package {pkg};", 1)
        )
        (old.parent / f"{name}.java").write_text(code.replace("/*IDS*/", ids), encoding="utf-8")
    main = old.with_name("BenchActivity.java")
    register = "\n".join(f"        registerPlugin({name}.class);" for name in PLUGINS)
    main.write_text(ACTIVITY.format(pkg=pkg, register=register), encoding="utf-8")
    old.unlink()
    return main


def patch_launchers(text: str) -> str:
    """One launcher entry per colour; only the first is switched on."""
    if "<activity-alias" in text:
        return text
    text, n = re.subn(r'android:name="(?:[\w.]*\.)?MainActivity"', 'android:name=".BenchActivity"', text)
    if n != 1:
        raise ValueError(f"expected one MainActivity in AndroidManifest.xml, found {n}")
    text, n = LAUNCHER.subn("", text)
    if n != 1:
        raise ValueError(f"expected one launcher intent-filter, found {n}")
    entries = "".join(
        ALIAS.format(
            name=".MainActivity" if i == 0 else f".Icon_{t['id']}",
            enabled="false" if i else "true",
            icon="ic_launcher" if i == 0 else f"ic_launcher_{t['id']}",
        )
        for i, t in enumerate(themes())
    )
    at = text.index("</activity>") + len("</activity>")
    return text[:at] + "\n\n" + entries + text[at:]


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
    manifest.write_text(patch_launchers(patch_manifest(manifest.read_text(encoding="utf-8"))), encoding="utf-8")
    gradle.write_text(
        patch_gradle(gradle.read_text(encoding="utf-8"), args.version_code, args.version_name), encoding="utf-8"
    )
    main = install_plugins(args.android_dir / "app")
    print(f"Patched {manifest}, {gradle} and {main}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
