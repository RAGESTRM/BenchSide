from benchside.embed import APP_HTML, BOOT_MARKER, build_app_html


def test_app_html_has_marker():
    assert BOOT_MARKER in APP_HTML.read_text(encoding="utf-8")


def test_boot_script_injected_and_pwa_links_removed():
    html = build_app_html([{"importId": "abc", "sourceName": "p.pdf", "protocol": {"steps": []}}])
    assert BOOT_MARKER not in html
    assert 'window.BENCHSIDE_HOST="streamlit"' in html
    assert '"importId": "abc"' in html
    assert "manifest.webmanifest" not in html


def test_user_text_cannot_close_the_script():
    html = build_app_html([{"importId": "x", "protocol": {"title": "</script><img src=x onerror=alert(1)>"}}])
    boot = html[html.index("window.BENCHSIDE_HOST") :]
    boot = boot[: boot.index("</script>")]
    assert "<img" not in boot
    assert "\\u003c/script\\u003e" in boot


def test_local_scripts_are_inlined_and_libs_point_to_cdn():
    html = build_app_html()
    assert '<script src="js/' not in html
    assert "window.BenchCore" in html and "window.BenchAI" in html
    assert "cdn.jsdelivr.net/npm/chart.js@4.6.3" in html


def test_cdn_versions_match_vendored_files():
    from benchside.embed import CDN_LIBS, DOCS

    head = (DOCS / "vendor" / "chart.umd.min.js").read_text(encoding="utf-8")[:300]
    assert "4.6.3" in head and "4.6.3" in CDN_LIBS["chart"]
    pdf = (DOCS / "vendor" / "pdf.min.js").read_text(encoding="utf-8")
    assert "3.11.174" in pdf and "3.11.174" in CDN_LIBS["pdf"]


def test_versions_agree():
    from benchside import __version__

    assert f'window.BENCHSIDE_VERSION = "{__version__}"' in APP_HTML.read_text(encoding="utf-8")


def test_fonts_swapped_for_google_in_streamlit():
    html = build_app_html()
    assert "fonts/fonts.css" not in html
    assert "fonts.googleapis.com/css2" in html
    assert 'href="fonts/fonts.css"' in APP_HTML.read_text(encoding="utf-8")
