import sys, asyncio
from playwright.sync_api import sync_playwright
def open_(pw, path, w=390, h=844, dark=False, scale=2):
    b = pw.chromium.launch(); c = b.new_context(viewport=dict(width=w,height=h), device_scale_factor=scale, has_touch=True)
    p = c.new_page(); p.errs=[]
    p.on('console', lambda m: p.errs.append(m.text) if m.type=='error' else None); p.on('pageerror', lambda e: p.errs.append('PE '+str(e)))
    pass
    p.goto('file://'+path); dark and p.evaluate("document.documentElement.dataset.theme='dark'"); p.wait_for_timeout(500); return b,p
