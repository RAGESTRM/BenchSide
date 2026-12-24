import importlib.util
from pathlib import Path

import pytest

_spec = importlib.util.spec_from_file_location(
    "patch_android", Path(__file__).resolve().parent.parent / "scripts" / "android" / "patch_android.py"
)
patch_android = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(patch_android)

MANIFEST = """<manifest>
    <application>
    </application>
    <uses-permission android:name="android.permission.INTERNET" />
</manifest>
"""
GRADLE = """android {
    defaultConfig {
        versionCode 1
        versionName "1.0"
    }
}"""


def test_manifest_gets_permissions_once():
    once = patch_android.patch_manifest(MANIFEST)
    twice = patch_android.patch_manifest(once)
    assert once == twice
    assert once.count("USE_EXACT_ALARM") == 1 and "POST_NOTIFICATIONS" in once


def test_gradle_versions():
    out = patch_android.patch_gradle(GRADLE, 42, "2.0.0")
    assert "versionCode 42" in out and 'versionName "2.0.0"' in out


def test_gradle_missing_field_fails_loudly():
    with pytest.raises(ValueError):
        patch_android.patch_gradle("android {}", 3, None)


def test_haptics_plugin_installed_and_registered(tmp_path):
    pkg_dir = tmp_path / "app" / "src" / "main" / "java" / "com" / "benchside" / "app"
    pkg_dir.mkdir(parents=True)
    (pkg_dir / "MainActivity.java").write_text(
        "package com.benchside.app;\n\nimport com.getcapacitor.BridgeActivity;\n\npublic class MainActivity extends BridgeActivity {}\n"
    )
    main = patch_android.install_plugins(tmp_path / "app")
    assert main.name == "BenchActivity.java" and not (pkg_dir / "MainActivity.java").exists()
    text = main.read_text()
    assert "registerPlugin(BenchHapticsPlugin.class);" in text
    assert text.index("registerPlugin") < text.index("super.onCreate")
    # the page is fitted with the viewport tag (docs/js/fit.js)
    for call in ("setUseWideViewPort(true)", "setLoadWithOverviewMode(true)", "setTextZoom(100)"):
        assert text.index("super.onCreate") < text.index(call)
    for name in ("BenchSave", "BenchTone", "BenchClip"):
        assert (
            f"registerPlugin({name}Plugin.class);" in text
            and f'name = "{name}"' in (pkg_dir / f"{name}Plugin.java").read_text()
        )
    plugin = (pkg_dir / "BenchHapticsPlugin.java").read_text()
    assert plugin.startswith("package com.benchside.app;") and '@CapacitorPlugin(name = "BenchHaptics")' in plugin
    assert "VIBRATE" in patch_android.patch_manifest(MANIFEST)


REAL = """<manifest xmlns:android="http://schemas.android.com/apk/res/android">
    <application>
        <activity
            android:name=".MainActivity"
            android:exported="true">
            <intent-filter>
                <action android:name="android.intent.action.MAIN" />
                <category android:name="android.intent.category.LAUNCHER" />
            </intent-filter>
        </activity>
        <provider android:name="androidx.core.content.FileProvider" />
    </application>
</manifest>
"""


def test_one_launcher_entry_per_colour():
    from xml.dom import minidom

    out = patch_android.patch_launchers(REAL)
    assert patch_android.patch_launchers(out) == out
    doc = minidom.parseString(out)
    act = doc.getElementsByTagName("activity")
    assert [a.getAttribute("android:name") for a in act] == [".BenchActivity"]
    assert not act[0].getElementsByTagName("intent-filter")
    alias = doc.getElementsByTagName("activity-alias")
    ids = [t["id"] for t in patch_android.themes()]
    assert [a.getAttribute("android:name") for a in alias] == [".MainActivity"] + [f".Icon_{i}" for i in ids[1:]]
    assert [a.getAttribute("android:enabled") for a in alias] == ["true"] + ["false"] * (len(ids) - 1)
    assert all(a.getAttribute("android:targetActivity") == ".BenchActivity" for a in alias)


def test_icon_plugin_knows_every_colour(tmp_path):
    d = tmp_path / "app" / "src" / "main" / "java" / "a"
    d.mkdir(parents=True)
    (d / "MainActivity.java").write_text("package com.x.y;\nclass MainActivity {}\n")
    patch_android.install_plugins(tmp_path / "app")
    code = (d / "BenchIconPlugin.java").read_text()
    assert code.startswith("package com.x.y;") and "/*IDS*/" not in code
    assert all(f'"{t["id"]}"' in code for t in patch_android.themes())
