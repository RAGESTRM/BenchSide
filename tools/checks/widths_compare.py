import json, collections, re

D = {w: json.load(open(f"w{w}.json")) for w in (360, 384, 390, 432)}
for w, d in D.items():
    print(
        w,
        len(d["res"]),
        "screens",
        sum(len(v) for v in d["res"].values() if isinstance(v, list)),
        "texts",
        "errs",
        len(d["errs"]),
        [k for k in d["res"] if "ERROR" in k],
    )
common = [k for k in D[360]["res"] if all(k in D[w]["res"] and isinstance(D[w]["res"][k], list) for w in D)]
print("in all four", len(common))
wrap = collections.defaultdict(dict)
for k in common:
    m = {w: {} for w in D}
    for w in D:
        for x in D[w]["res"][k]:
            m[w].setdefault(x["t"], x)
    for t in m[390]:
        if t[0] == "[":
            continue
        n = {w: m[w][t]["n"] for w in D if t in m[w]}
        if len(n) > 1 and len(set(n.values())) > 1:
            wrap[t][k] = n
sc = set(k for t in wrap for k in wrap[t])
print("texts that break differently", len(wrap), "on screens", len(sc), "of", len(common))
short = [(t, list(v.items())[0]) for t, v in wrap.items() if len(t) <= 26]
print("short labels", len(short))
[print("  ", t, "|", k[0], k[1]) for t, k in short[:60]]
print("CUTS")
for w in D:
    c = collections.defaultdict(list)
    for k, v in D[w]["res"].items():
        if isinstance(v, list):
            for x in v:
                if x["cut"]:
                    c[(x["cut"], x["t"][:44])].append(k)
    print(w, len(c), collections.Counter(a for a, _ in c))
    D[w]["c"] = c
only = [x for x in D[360]["c"] if x not in D[432]["c"]]
print("only on narrow", len(only))
[print("  ", x, D[360]["c"][x][0]) for x in only[:45]]
al = [x for x in D[360]["c"] if x in D[432]["c"]]
print("at all widths", len(al))
[print("  ", x, D[360]["c"][x][0]) for x in al[:50]]
