"""The phone's alarm code (scripts/android/java) run against stand-ins for Android, and its sounds compared with the page's."""

import re
import shutil
import subprocess
from pathlib import Path

import pytest

ROOT = Path(__file__).resolve().parent.parent
JAVA = ROOT / "scripts" / "android" / "java"
FILES = ["BenchAlarms", "BenchAlarmReceiver", "BenchRingService", "BenchAlarmPlugin"]


@pytest.mark.skipif(not shutil.which("javac"), reason="needs a Java compiler")
def test_alarm_rules(tmp_path):
    sources = [str(JAVA / f"{f}.java") for f in FILES] + [
        str(p) for p in (ROOT / "tests" / "android_fakes").rglob("*.java")
    ]
    built = subprocess.run(["javac", "-nowarn", "-d", str(tmp_path), *sources], capture_output=True, text=True)
    assert built.returncode == 0, built.stderr
    ran = subprocess.run(["java", "-cp", str(tmp_path), "com.benchside.app.AlarmTest"], capture_output=True, text=True)
    lines = ran.stdout.strip().splitlines()
    assert ran.returncode == 0 and lines and lines[-1] == "0", ran.stdout + ran.stderr

    # the page and the phone must give a key the same number (notifId in docs/index.html)
    def number(key):
        h = 0
        for ch in key:
            h = (h * 31 + ord(ch)) & 0xFFFFFFFF
        return abs(h - (1 << 32) if h >> 31 else h) % 2147483646 + 1

    assert lines[-2].split()[1:] == [str(number(k)) for k in ("tim-t1abc", "alm-zzzzzzzz", "pro-i9#12")]


def test_same_sounds_in_page_and_phone():
    page = (ROOT / "docs" / "js" / "kit.js").read_text(encoding="utf-8")
    phone = (JAVA / "BenchRingService.java").read_text(encoding="utf-8")
    wave = {"sine": 0, "square": 1, "triangle": 2}
    for name in ("beeps", "chime", "pulse", "soft", "melody", "cheer", "rise", "siren"):
        row = re.search(rf"{name}: \{{ name:.*?notes: (\[\[.*?\]\]) \}}", page).group(1)
        web = [
            [float(a), float(b), float(c), wave[w], float(v)]
            for a, b, c, w, v in re.findall(r'\[([\d.]+), ([\d.]+), ([\d.]+), "(\w+)", ([\d.]+)\]', row)
        ]
        app = re.search(rf"{name.upper()} = \{{ (.*?) \}};", phone).group(1)
        assert web == [[float(x) for x in n.split(",")] for n in re.findall(r"\{ ([^{}]+) \}", app)], name
        loop = float(re.search(rf"{name}: \{{ name:.*?loop: ([\d.]+)", page).group(1))
        java = re.search(rf'case "{name}": notes = {name.upper()}; loop = ([\d.]+);', phone)
        assert loop == (float(java.group(1)) if java else 1.4), name
