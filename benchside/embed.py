"""Prepare docs/index.html for embedding inside Streamlit.

The web app is plain HTML/JS in ``docs/``. GitHub Pages and the Android build
serve those files as they are. Streamlit embeds the page with ``st.iframe``,
which renders an HTML string in a ``srcdoc`` iframe. There, relative URLs
would resolve against the Streamlit app, so this module:

* inlines the app's own scripts (``docs/js/*.js``),
* points heavy libraries at a CDN instead of ``docs/vendor/``,
* drops the PWA manifest and icon links, swaps bundled fonts for Google Fonts, and
* injects a boot script that marks the host as Streamlit and hands over any
  protocols scanned on the Scan page.
"""

from __future__ import annotations

import json
import re
from functools import lru_cache
from pathlib import Path

DOCS = Path(__file__).resolve().parent.parent / "docs"
APP_HTML = DOCS / "index.html"

BOOT_MARKER = "<!--BENCHSIDE:BOOT-->"
_PWA_BLOCK = re.compile(r"<!--BENCHSIDE:PWA-->.*?<!--/BENCHSIDE:PWA-->", re.S)
_FONTS_BLOCK = re.compile(r"<!--BENCHSIDE:FONTS-->.*?<!--/BENCHSIDE:FONTS-->", re.S)
GOOGLE_FONTS = (
    '<link rel="preconnect" href="https://fonts.googleapis.com">'
    '<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:opsz,wght@12..96,600;12..96,700&family=IBM+Plex+Mono:wght@400;500&family=IBM+Plex+Sans:wght@400;500;600&display=swap">'
)
_LOCAL_SCRIPT = re.compile(r'<script src="(js/[\w.-]+\.js)"></script>')

# Same versions as the files in docs/vendor/.
CDN_LIBS = {
    "chart": "https://cdn.jsdelivr.net/npm/chart.js@4.6.3/dist/chart.umd.min.js",
    "pdf": "https://cdn.jsdelivr.net/npm/pdfjs-dist@3.11.174/build/pdf.min.js",
    "pdfWorker": "https://cdn.jsdelivr.net/npm/pdfjs-dist@3.11.174/build/pdf.worker.min.js",
    "supabase": "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.120.1/dist/umd/supabase.js",
    "jspdf": "https://cdn.jsdelivr.net/npm/jspdf@4.2.1/dist/jspdf.umd.min.js",
}


def _inline_script(match: re.Match) -> str:
    code = (DOCS / match.group(1)).read_text(encoding="utf-8")
    if "</script" in code.lower():
        raise RuntimeError(f"{match.group(1)} contains '</script' and cannot be inlined")
    return f"<script>/* {match.group(1)} */\n{code}\n</script>"


@lru_cache(maxsize=1)
def _template() -> str:
    html = APP_HTML.read_text(encoding="utf-8")
    if BOOT_MARKER not in html:
        raise RuntimeError(f"{APP_HTML} is missing the {BOOT_MARKER} marker")
    html = _PWA_BLOCK.sub("", html)
    # Bundled fonts live at a relative URL, which a srcdoc iframe can't resolve: use Google Fonts instead.
    html = _FONTS_BLOCK.sub(lambda _: GOOGLE_FONTS, html)
    return _LOCAL_SCRIPT.sub(_inline_script, html)


def _json_for_script(value: object) -> str:
    """Serialise to JSON that is safe inside an inline <script> element."""
    text = json.dumps(value, ensure_ascii=False)
    # Prevent "</script>" or "<!--" in user data from ending the script block.
    return text.replace("<", "\\u003c").replace(">", "\\u003e").replace("&", "\\u0026")


def build_app_html(imports: list[dict] | None = None, host: str = "streamlit") -> str:
    """Return the app document with the Streamlit boot script injected.

    ``imports`` is a list of ``{"importId", "sourceName", "protocol"}`` dicts.
    The page imports each ``importId`` once and remembers it in localStorage,
    so passing the same list on every rerun is safe.
    """
    boot = (
        "<script>"
        f"window.BENCHSIDE_HOST={_json_for_script(host)};"
        f"window.BENCHSIDE_LIBS={_json_for_script(CDN_LIBS)};"
        f"window.BENCHSIDE_IMPORTS={_json_for_script(imports or [])};"
        "</script>"
    )
    return _template().replace(BOOT_MARKER, boot, 1)
