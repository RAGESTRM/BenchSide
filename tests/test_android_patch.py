import importlib.util
from pathlib import Path

import pytest

_spec = importlib.util.spec_from_file_location(
    "patch_android", Path(__file__).resolve().parent.parent / "scripts" / "android" / "patch_android.py"
)
patch_android = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(patch_android)

MANIFEST = """<manifest>
    <application />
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
    text = main.read_text()
    assert "registerPlugin(BenchHapticsPlugin.class);" in text
    assert text.index("registerPlugin") < text.index("super.onCreate")
    plugin = (pkg_dir / "BenchHapticsPlugin.java").read_text()
    assert plugin.startswith("package com.benchside.app;") and '@CapacitorPlugin(name = "BenchHaptics")' in plugin
    assert "VIBRATE" in patch_android.patch_manifest(MANIFEST)
