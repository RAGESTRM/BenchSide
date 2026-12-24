"""The back gesture reaches the page, and the app only steps aside when the page has nowhere left to go."""

import re
import shutil
import subprocess
from pathlib import Path

import pytest
from test_android_patch import patch_android

ROOT = Path(__file__).resolve().parent.parent


@pytest.mark.skipif(not shutil.which("javac"), reason="needs a Java compiler")
def test_back_gesture(tmp_path):
    src = tmp_path / "src"
    src.mkdir()
    plugins = patch_android.PLUGINS
    register = "\n".join(f"        registerPlugin({p}.class);" for p in plugins)
    (src / "BenchActivity.java").write_text(patch_android.ACTIVITY.format(pkg="com.benchside.app", register=register))
    for p in plugins:
        (src / f"{p}.java").write_text(f"package com.benchside.app;\n\nclass {p} {{}}\n")
    files = [str(p) for p in src.glob("*.java")] + [
        str(p) for p in (ROOT / "tests" / "android_fakes_back").rglob("*.java")
    ]
    out = tmp_path / "out"
    built = subprocess.run(["javac", "-Xlint:all", "-d", str(out), *files], capture_output=True, text=True)
    assert built.returncode == 0, built.stderr
    ran = subprocess.run(["java", "-cp", str(out), "com.benchside.app.BackTest"], capture_output=True, text=True)
    lines = ran.stdout.strip().splitlines()
    assert lines[:3] == ["true 0", "false 1", "null 2"], ran.stdout + ran.stderr
    # the page has the function Android asks for
    name = re.search(r"BSApp\.(\w+)\(\)", lines[3]).group(1)
    assert f"\n  {name}() {{" in (ROOT / "docs" / "index.html").read_text(encoding="utf-8")
