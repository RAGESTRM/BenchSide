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
