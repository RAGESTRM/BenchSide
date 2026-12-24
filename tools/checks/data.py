"""Damaged, odd and huge data; full storage; back button; error card."""

import sys, json

sys.path.insert(0, "/home/claude/tap")
from harness import H

h = H("/home/claude/shots/dt")
pg = h.pg
BASE = h.base


def boot(js, r="home", wait=900):
    pg.goto("about:blank")
    pg.goto(BASE.replace("index.html", "manifest.webmanifest"))
    pg.evaluate(js)
    h.errs.clear()
    pg.goto(BASE + "#" + r)
    pg.wait_for_timeout(wait)


WIPE = "async()=>{localStorage.clear(); for(const d of ['benchside-vault','benchside-gel','benchside-measure']) await new Promise(r=>{const q=indexedDB.deleteDatabase(d); q.onsuccess=q.onerror=q.onblocked=r}); }"


def n():
    return pg.evaluate("Object.keys(Store.items).length")


boot(WIPE)
pg.evaluate("()=>{ for(let i=0;i<5;i++) Store.put({id:'n'+i,kind:'note',title:'N'+i,name:'N'+i,text:'x'}); }")
pg.wait_for_timeout(2500)
for name, js in [
    (
        "cut short",
        "()=>{const s=localStorage['benchside.items.v1']; localStorage['benchside.items.v1']=s.slice(0,s.length-30)}",
    ),
    ("not an object", "()=>{localStorage['benchside.items.v1']='[1,2]'}"),
    ("wiped by the phone", "()=>{localStorage.clear()}"),
]:
    boot(js)
    pg.wait_for_timeout(500)
    c = n()
    h.check("data comes back when localStorage is " + name, c >= 5, c)
    h.check("  no errors", not h.errs, h.errs[:2])
    pg.wait_for_timeout(1800)
boot(WIPE)
pg.evaluate(
    "()=>{ let k=0; try{ while(1){ localStorage['fill'+(k++)]='x'.repeat(200000)} }catch(e){}; try{ while(1){ localStorage['fil2'+(k++)]='x'.repeat(500)} }catch(e){} Store.put({id:'big1',kind:'note',name:'Kept',text:'y'.repeat(4000)}) }"
)
pg.wait_for_timeout(2500)
boot("()=>{}")
pg.wait_for_timeout(600)
h.check("a save with full storage is kept", pg.evaluate("!!Store.items.big1"))
h.check("  no errors", not h.errs, h.errs[:2])
KINDS = [
    "protocol",
    "cellcount",
    "bloodcount",
    "mix",
    "recipe",
    "culture",
    "plate",
    "counter",
    "equation",
    "curve",
    "note",
    "dataset",
    "run",
    "timer",
    "daylist",
    "ladder",
    "event",
    "calevent",
    "boardmeta",
    "colony",
    "standard",
]
ODD = [
    {},
    {"name": None, "title": None},
    {
        "name": 5,
        "title": {"a": 1},
        "steps": "x",
        "items": None,
        "rows": 5,
        "columns": None,
        "tasks": "no",
        "timers": 7,
        "counters": None,
        "nodes": None,
        "lines": 3,
        "wells": "z",
        "comps": None,
        "components": 5,
        "reagents": None,
        "updatedAt": "yesterday",
        "color": 12,
        "folder": 99,
        "bands": "q",
    },
    {
        "title": "<b>x</b>\"'",
        "name": "<img src=x onerror=boom()>",
        "steps": [None, 5, {}],
        "rows": [None, [1]],
        "columns": ["a"],
        "tasks": [None],
        "timers": [None],
        "counters": [None],
        "nodes": [None],
        "lines": [None],
        "wells": {"A1": None},
        "components": [None],
        "reagents": [None],
        "bands": [None],
    },
]
items = {}
for k in KINDS:
    for i, o in enumerate(ODD):
        items["odd-%s-%d" % (k, i)] = dict(o, id="odd-%s-%d" % (k, i), kind=k)
items["day-bad"] = 5
items["nul"] = None
ROUTES = [
    "home",
    "protocols",
    "settings",
    "tools",
    "search",
    "sync",
    "timer",
    "colonies",
    "data",
    "seq",
    "cells",
    "blood",
    "calc-mix",
    "calc-buffer",
    "culture",
    "plates",
    "counter",
    "eq",
    "curve",
    "notes",
    "calendar",
    "lib-ladder",
    "ask",
    "bin",
    "gel",
]


def sweep(tag):
    for r in ROUTES:
        h.errs.clear()
        pg.evaluate("r=>{location.hash='#'+r}", r)
        pg.wait_for_timeout(350)
        o = pg.evaluate("()=>!!document.querySelector('.bs-oops')")
        h.check(
            "%s %s" % (tag, r),
            not h.errs and not o,
            ("CARD " if o else "")
            + str(
                [
                    x.split("127.0.0.1")[0][:110]
                    + " @"
                    + "|".join(__import__("re").findall(r"[\w-]+\.(?:html|js):\d+", x)[:3])
                    for x in h.errs[:1]
                ]
            ),
        )


boot(WIPE)
boot("()=>{ localStorage['benchside.items.v1']=%s }" % json.dumps(json.dumps(items)))
sweep("odd")
M = {
    "protocols": "protocol",
    "cells": "cellcount",
    "blood": "bloodcount",
    "calc-mix": "mix",
    "calc-buffer": "recipe",
    "culture": "culture",
    "plates": "plate",
    "counter": "counter",
    "eq": "equation",
    "curve": "curve",
    "notes": "note",
}
for r, b in M.items():
    for i in range(4):
        pg.evaluate("()=>{location.hash='#tools'}")
        pg.wait_for_timeout(120)
        h.errs.clear()
        pg.evaluate("([r,id])=>{ boardOpen={open:id}; location.hash='#'+r }", [r, "odd-%s-%d" % (b, i)])
        pg.wait_for_timeout(300)
        o = pg.evaluate("()=>!!document.querySelector('.bs-oops')")
        h.check(
            "open odd %s %d" % (b, i),
            not h.errs and not o,
            (
                "CARD " if o else "-",
                [
                    " ".join(x.split())[:70] + "|".join(__import__("re").findall(r"([\w-]+\.js:\d+)", x)[:3])
                    for x in h.errs[:1]
                ],
            ),
        )
boot(WIPE, "cells")
pg.evaluate("BSApp.back()")
pg.wait_for_timeout(500)
h.check("back from the first screen stays in the app", pg.url.endswith("#tools"), pg.url)
pg.evaluate("go('counter')")
pg.wait_for_timeout(300)
pg.evaluate("BSApp.back()")
pg.wait_for_timeout(400)
h.check("back goes one screen up", pg.url.endswith("#tools"), pg.url)
pg.evaluate("renderSettings=()=>{throw new Error('boom')}; location.hash='#settings'")
pg.wait_for_timeout(400)
h.shot("card")
h.check("a broken screen shows the card", pg.evaluate("()=>!!document.querySelector('#oops')"))
pg.click("#oops [data-o=home]")
pg.wait_for_timeout(400)
h.check("  and Home works", pg.url.endswith("#home") and not pg.evaluate("()=>!!document.querySelector('#oops')"))
print(sum(r[1] for r in h.results), "of", len(h.results))
h.close()
