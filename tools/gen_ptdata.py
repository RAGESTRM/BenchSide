"""Builds parts/pt_data.js: 118 elements from Gemini's table (configs, EN, mp, bp) with the app's own atomic weights."""
import re, json
s = open('/home/claude/gem/ptable.html').read()
a = s.index("const EL = ["); b = s.index("];", a)
rows = re.findall(r"\[(\d+),'(\w+)','(\w+)',(\d+),(\d+),'(\w)','(\w+)','([^']*)','([^']*)',([\d.]+|null),([\d.]+|null),([\d.]+|null)\]", s[a:b])
core = open('/home/claude/benchside/docs/js/core.js').read()
cm = [r.split(',') for r in re.search(r'const ELEMENTS = "([^"]+)"', core).group(1).split(';')]
out = []
for r, c in zip(rows, cm):
    z = int(r[0]); assert r[1] == c[0]
    rad = r[7].startswith('[')
    mass = float(r[7].strip('[]')) if rad else float(c[2])
    n = lambda x: None if x == 'null' else float(x)
    out.append([z, r[1], r[2], int(r[3]), int(r[4]), r[5], r[6], mass, rad, r[8], n(r[9]), n(r[10]), n(r[11])])
open('parts/pt_data.js', 'w').write('// [Z, symbol, name, group (0 = f-block), period, block, category, mass, mass is a mass number, configuration, electronegativity, melting K, boiling K]\nconst ELD = ' + json.dumps(out, ensure_ascii=False, separators=(',', ':')) + ';\n')
print(len(out), sum(1 for o in out if o[8]))
