"""Patch the Capacitor-generated Android project after `cap add android`.

Usage: python scripts/android/patch_android.py android [--version-code N] [--version-name X.Y.Z]

* Adds USE_EXACT_ALARM so protocol timers alert on time with the phone locked.
  (Play Store policy restricts this permission to alarm/clock apps; this app is
  sideloaded, so it applies. Remove it before any Play Store release.)
* Sets versionCode / versionName so each build installs as an update.
* Adds the plugins in scripts/android/java and registers them in the activity: BenchHaptics (crisp tap and
  long-press haptics), BenchIcon (the launcher icon follows the colour picked in Settings) and BenchAlarm (alarms and
  timers that ring in full with the app closed or the phone locked, with its receiver and its ring service).
* Hands the back gesture to the page, which goes back one step (BSApp.phoneBack in docs/index.html).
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
    "android.permission.WAKE_LOCK",
    "android.permission.RECEIVE_BOOT_COMPLETED",
    "android.permission.FOREGROUND_SERVICE",
    "android.permission.FOREGROUND_SERVICE_MEDIA_PLAYBACK",
    "android.permission.FOREGROUND_SERVICE_SYSTEM_EXEMPTED",
]
JAVA = Path(__file__).resolve().parent / "java"
PLUGINS = [
    "BenchHapticsPlugin",
    "BenchIconPlugin",
    "BenchAlarmPlugin",
    "BenchSavePlugin",
    "BenchTonePlugin",
    "BenchClipPlugin",
]
HELPERS = ["BenchAlarms", "BenchAlarmReceiver", "BenchRingService"]  # used by BenchAlarmPlugin
COMPONENTS = """
        <receiver android:name=".BenchAlarmReceiver" android:exported="false">
            <intent-filter>
                <action android:name="android.intent.action.BOOT_COMPLETED" />
                <action android:name="android.intent.action.MY_PACKAGE_REPLACED" />
            </intent-filter>
        </receiver>
        <service
            android:name=".BenchRingService"
            android:exported="false"
            android:foregroundServiceType="mediaPlayback|systemExempted" />
"""
# The flask, one colour, for the status bar (Android paints it).
STATUS_ICON = """<vector xmlns:android="http://schemas.android.com/apk/res/android" android:width="24dp" android:height="24dp" android:viewportWidth="24" android:viewportHeight="24">
    <path android:pathData="M9 3h6M10 3v6.2L4.6 18.4A1.8 1.8 0 0 0 6.2 21h11.6a1.8 1.8 0 0 0 1.6-2.6L14 9.2V3" android:strokeColor="#FFFFFFFF" android:strokeWidth="2" android:strokeLineCap="round" android:strokeLineJoin="round" />
    <path android:pathData="M8.2 15h7.6l2.2 4H6z" android:fillColor="#FFFFFFFF" />
</vector>
"""
THEME_JS = Path(__file__).resolve().parents[2] / "docs" / "js" / "theme.js"
ACTIVITY = """package {pkg};

import android.os.Bundle;
import android.webkit.WebSettings;
import androidx.activity.OnBackPressedCallback;
import com.getcapacitor.BridgeActivity;

public class BenchActivity extends BridgeActivity {{
    @Override
    public void onCreate(Bundle savedInstanceState) {{
{register}
        super.onCreate(savedInstanceState);
        // docs/js/fit.js draws the same page on every phone and fits it with the viewport tag, which a WebView only follows when told to.
        // The phone's own font size would break lines in other places, so it is left out: Settings, Text size does that job.
        WebSettings s = getBridge().getWebView().getSettings();
        s.setUseWideViewPort(true);
        s.setLoadWithOverviewMode(true);
        s.setTextZoom(100);
        // The back gesture and the back button. Android gives them to the activity, not to the page, and on its own the activity just closes.
        // So the page is asked first (BSApp.phoneBack in docs/index.html): it goes back one step and says true. When there is nowhere
        // left to go, on Home, the app steps aside but stays in memory, so timers carry on and it comes back where it was.
        getOnBackPressedDispatcher().addCallback(this, new OnBackPressedCallback(true) {{
            @Override
            public void handleOnBackPressed() {{
                getBridge().getWebView().evaluateJavascript(
                    "!!(window.BSApp && BSApp.phoneBack && BSApp.phoneBack())",
                    done -> {{
                        if (!"true".equals(done)) moveTaskToBack(true);
                    }}
                );
            }}
        }});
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
    for name in PLUGINS + HELPERS:
        code = (
            (JAVA / f"{name}.java")
            .read_text(encoding="utf-8")
            .replace("package com.benchside.app;", f"package {pkg};", 1)
        )
        (old.parent / f"{name}.java").write_text(code.replace("/*IDS*/", ids), encoding="utf-8")
    icon = app_dir / "src" / "main" / "res" / "drawable" / "ic_stat_bench.xml"
    icon.parent.mkdir(parents=True, exist_ok=True)
    icon.write_text(STATUS_ICON, encoding="utf-8")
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
    if ".BenchRingService" not in text:
        if text.count("</application>") != 1:
            raise ValueError("AndroidManifest.xml needs exactly one </application> tag")
        text = text.replace("</application>", COMPONENTS + "    </application>", 1)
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
