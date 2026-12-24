"""The rotor picker in the Unit converter: common rotors, my own, a typed radius."""

import os
import re
import sys

sys.path.insert(0, os.environ.get("TAP", os.path.dirname(os.path.abspath(__file__))))
from harness import H  # noqa: E402

h = H()
C = h.check
h.go("calc-convert", 900)
h.click("RPM and RCF")
C("starts by asking for a rotor", "Choose a rotor" in h.text())
h.shot("rot0")
h.click("Rotor: *")
h.shot("rot1")
C(
    "nine common rotors",
    h.text().count("Like Eppendorf") + h.text().count("like Eppendorf") + h.text().count("with 15 mL adapter") == 9,
    h.text()[:300],
)
h.click("24 × 1.5/2 mL tubes*")
h.click("RPM (*")
h.pad("15000")
h.shot("pad")
h.click("Done")
h.click("Set")
t = h.text()
m = re.search(r"RCF \(× g\)\s*([\d ,.]+?)\s*calculated", t)
C(
    "24-tube rotor at 15 000 rpm gives the maker's 21,130 x g",
    m and abs(float(re.sub(r"[ ,]", "", m[1])) - 21130) < 5,
    t[-500:],
)
h.click("Rotor radius: *")
h.pad("10")
h.click("Done")
h.click("Set")
C(
    "editing a preset's radius becomes my own radius",
    "My own radius" in h.text() and "10 cm" in h.text(),
    h.text()[-500:],
)
h.click("Rotor: *")
h.click("+ Save my own rotor")
C("the save form keeps the typed radius", "10 cm" in h.text())
h.setval("Rotor name", "Lab 5 spin")
h.click("Save rotor")
C("saved and chosen", "Lab 5 spin" in h.text())
h.pg.reload()
h.pg.wait_for_timeout(1200)
C("still there after a restart", "Lab 5 spin" in h.text(), h.text()[:400])
h.click("Rotor: *")
h.shot("rot2")
C("listed under My rotors", "My rotors" in h.text())
h.click("Delete Lab 5 spin")
C("deleted, radius kept", h.text().count("Lab 5 spin") == 0)
h.pg.click("#toastBtn")
h.pg.wait_for_timeout(400)
C("undo", "Lab 5 spin" in h.text())
h.click("Type a radius")
C(
    "type a radius opens the keypad",
    h.pg.evaluate(
        "[...document.querySelectorAll('*')].map(e=>e.shadowRoot).filter(Boolean)[0].querySelector('[role=dialog]')!==null"
    ),
)
C("no page errors", not h.errs, h.errs)
n = sum(1 for r in h.results if r[1])
print(f"{n}/{len(h.results)} passed")
h.close()
sys.exit(n != len(h.results))
