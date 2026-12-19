"""Run cropcheck over every board. usage: python cc_all.py app|canvas [--deep] [Board ...]"""
import json, sys, subprocess
from concurrent.futures import ThreadPoolExecutor
rt = sys.argv[1]; deep = '--deep' in sys.argv; only = [a for a in sys.argv[2:] if not a.startswith('--')]
bases = json.load(open('/home/claude/tools/cc_bases.json'))
def run(b):
    cmd = ['python3', '/home/claude/tools/cropcheck.py', '/home/claude/design/project/%s.dc.html' % b, rt, '/home/claude/cc/%s_%s.json' % (b, rt), json.dumps(bases[b])] + (['--deep'] if deep else [])
    r = subprocess.run(cmd, capture_output=True, text=True); return (r.stdout.strip() or r.stderr[-400:])
import os; os.makedirs('/home/claude/cc', exist_ok=True)
with ThreadPoolExecutor(2) as ex:
    for line in ex.map(run, [b for b in bases if not only or b in only]): print(line, flush=True)
