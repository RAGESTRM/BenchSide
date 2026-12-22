"""The cell culture flask drawn from Kristen's cell-culture-flask.html (side view T-flask, blue cap, sloshing media).

The artwork's paths are copied as they are. Hex colours become rgb() so dark mode leaves the illustration alone (boards
recolour hex in dark mode, never rgb). The media is two paths (.fk-m and .fk-d) that BenchFlask (docs/js/flask.js) moves;
`live=False` bakes one still frame instead (list thumbnails). Media colour and cap colour are parameters.
"""
import re, json, subprocess
from pathlib import Path

REPO = Path('/home/claude/benchside')
SRC = (REPO / 'tools/flask_src/cell-culture-flask.html').read_text()
_ART = re.search(r'<svg id="flask".*?</svg>', SRC, re.S).group(0)


def _rgb(s):
    return re.sub(r'#([0-9a-fA-F]{6})\b', lambda m: 'rgb(%d,%d,%d)' % tuple(int(m.group(1)[i:i + 2], 16) for i in (0, 2, 4)), s)


def _piece(pat):
    return re.search(pat, _ART, re.S).group(0)


CLIP_D = re.search(r'<clipPath id="liquidClip"><path d="([^"]*)"', _ART).group(1)
BODY = _rgb(_piece(r'<path d="[^"]*" fill="#e4eef6"/>'))
RIM = _rgb(_piece(r'<path d="[^"]*" fill="#bac5d3" fill-rule="evenodd"/>'))
RIB = _rgb(_piece(r'<path d="M334,221[^>]*/>'))
CAP = _piece(r'<path d="[^"]*" fill="#a5bce3" fill-rule="evenodd"/>')
CAPD = _piece(r'<path d="[^"]*" fill="#6d8bc7"/>')
INK = _rgb(_piece(r'<path d="[^"]*" fill="#282828" fill-rule="evenodd"/>'))

_still = None
def still():
    global _still
    if _still is None:
        out = subprocess.run(['node', '-e', "const B=require('%s');console.log(JSON.stringify(B.frame(B.STILL)))" % (REPO / 'docs/js/flask.js')], capture_output=True, text=True, check=True).stdout
        _still = json.loads(out)
    return _still


MEDIA, DEEP, CAPC, CAPDC = 'rgb(240,110,92)', 'rgb(229,82,72)', 'rgb(165,188,227)', 'rgb(109,139,199)'


def flask(p='cf', w=272, h=150, fill='{{flaskFill}}', deep='{{flaskDeep}}', cap=CAPC, capd=CAPDC, aria='', live=True):
    f = still()
    role = 'role="img" aria-label="%s"' % aria if aria else 'aria-hidden="true"'
    cap_s = _rgb(CAP).replace('rgb(165,188,227)', cap)
    capd_s = _rgb(CAPD).replace('rgb(109,139,199)', capd)
    # no deep colour given (list thumbnails use one item colour): same colour, shaded with a black wash
    shade = '' if deep else f'<path class="fk-d" fill="rgb(0,0,0)" fill-opacity=".1" d="{f["d"]}"/>'
    deep_s = f'<path class="fk-d" fill="{deep}" d="{f["d"]}"/>' if deep else shade
    return (f'<svg width="{w}" height="{h}" viewBox="125 120 690 380" {role}{" data-flask=\"1\"" if live else ""} style="overflow:visible">'
            f'<defs><clipPath id="{p}Clip"><path d="{CLIP_D}"/></clipPath></defs>'
            f'{BODY}{RIM}{RIB}'
            f'<g clip-path="url(#{p}Clip)"><path class="fk-m" fill="{fill}" d="{f["m"]}"/>{deep_s}</g>'
            f'{cap_s}{capd_s}{INK}</svg>')
