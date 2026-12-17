"""AI protocol scanner: PDF, photo or pasted text -> Benchside protocol."""

from __future__ import annotations

import hmac
import json
import uuid

import streamlit as st

from benchside.scanner import DEFAULT_MODEL, ScanError, Upload, build_content, scan_protocol

MAX_TOTAL_BYTES = 30 * 1024 * 1024


def secret(name: str, default=None):
    """Read a Streamlit secret without failing when no secrets file exists."""
    try:
        return st.secrets.get(name, default)
    except Exception:
        return default


def fmt_seconds(sec: int) -> str:
    h, rem = divmod(int(sec), 3600)
    m, s = divmod(rem, 60)
    return " ".join(p for p in (f"{h} h" if h else "", f"{m} min" if m else "", f"{s} s" if s else "") if p)


SERVER_KEY = secret("ANTHROPIC_API_KEY")
PASSCODE = secret("SCAN_PASSCODE")
MODEL = secret("ANTHROPIC_MODEL", DEFAULT_MODEL)
LIMIT = int(secret("SCANS_PER_SESSION", 10))

st.title("Scan a protocol")
st.caption(
    "Upload a protocol PDF or photos of a printed page, or paste the text. "
    "Claude turns it into steps, materials and timers, and the result opens in **Bench**."
)

# ---- access: which API key to use -------------------------------------------------
api_key = None
if SERVER_KEY and PASSCODE:
    entered = st.text_input("Scanner passcode", type="password", help="Ask the app owner for the passcode.")
    if entered and hmac.compare_digest(entered.encode(), str(PASSCODE).encode()):
        api_key = SERVER_KEY
    elif entered:
        st.error("That passcode is wrong.")
elif SERVER_KEY:
    api_key = SERVER_KEY

if api_key is None:
    with st.expander("Use your own Anthropic API key", expanded=not SERVER_KEY):
        own = st.text_input(
            "Anthropic API key",
            type="password",
            placeholder="sk-ant-…",
            help="Used for this browser session only. It is never saved or logged by the app.",
        )
        if own:
            api_key = own.strip()
        st.caption(
            "Get a key at [console.anthropic.com](https://console.anthropic.com/). Scans are billed to that key."
        )

# ---- input --------------------------------------------------------------------------
files = st.file_uploader(
    "Protocol PDF or photos",
    type=["pdf", "jpg", "jpeg", "png", "webp"],
    accept_multiple_files=True,
    help="On a phone, this also lets you take a photo. Shoot the page flat, in good light, with no glare.",
)
pasted = st.text_area("Or paste the protocol text", height=160, placeholder="1. Thaw cells at 37 °C for 2 min…")

used = st.session_state.get("scan_count", 0)
remaining = max(0, LIMIT - used)
go = st.button(
    "Read protocol",
    type="primary",
    disabled=api_key is None or remaining == 0,
    help=None if api_key else "Enter the passcode or an API key first.",
)
if remaining == 0:
    st.warning(f"This session has used its {LIMIT} scans. Reload the page later to scan more.")

if go:
    uploads = [Upload(f.name, f.type or "", f.getvalue()) for f in (files or [])]
    if sum(len(u.data) for u in uploads) > MAX_TOTAL_BYTES:
        st.error("Those files add up to more than 30 MB. Scan fewer pages at a time.")
    else:
        try:
            import anthropic

            content = build_content(uploads, pasted)
            with st.spinner("Claude is reading the protocol… this can take up to a minute."):
                protocol = scan_protocol(anthropic.Anthropic(api_key=api_key), content, model=MODEL)
            st.session_state.scan_count = used + 1
            st.session_state.scan_result = {
                "protocol": protocol,
                "sourceName": ", ".join(u.name for u in uploads) or "pasted text",
            }
        except ScanError as exc:
            st.error(str(exc))

# ---- review and hand over ------------------------------------------------------------
result = st.session_state.get("scan_result")
if result:
    p = result["protocol"]
    st.divider()
    st.subheader(p["title"])
    st.warning(
        "AI extraction can misread numbers. Check every volume, speed and time against the original before you run it.",
        icon=":material/fact_check:",
    )
    if p["notes"]:
        st.write(p["notes"])
    if p["materials"]:
        st.markdown("**Materials**")
        st.dataframe(
            [{"Material": m["name"], "Amount": m["amount"]} for m in p["materials"]],
            hide_index=True,
            width="stretch",
        )
    st.markdown(f"**Steps** ({len(p['steps'])})")
    for i, s in enumerate(p["steps"], 1):
        timers = " · ".join(f"⏱ {t['label']} {fmt_seconds(t['seconds'])}" for t in s["timers"])
        head = f"**{s['title']}** · " if s.get("title") else ""
        group = f"`{s['group']}` " if s.get("group") else ""
        todos = "".join(f"  \n   ☐ {t}" for t in s.get("todos", []))
        st.markdown(f"{i}. {group}{head}{s['text']}" + todos + (f"  \n   `{timers}`" if timers else ""))

    c1, c2, c3 = st.columns(3)
    if c1.button("Open in Bench", type="primary", width="stretch"):
        pending = st.session_state.setdefault("pending_imports", [])
        pending.append({"importId": uuid.uuid4().hex, "sourceName": result["sourceName"], "protocol": p})
        st.session_state.pending_imports = pending[-5:]
        del st.session_state["scan_result"]
        st.switch_page("app_pages/bench.py")
    c2.download_button(
        "Download JSON",
        data=json.dumps(p, ensure_ascii=False, indent=2),
        file_name="protocol.json",
        mime="application/json",
        width="stretch",
    )
    if c3.button("Discard", width="stretch"):
        del st.session_state["scan_result"]
        st.rerun()

left = max(0, LIMIT - st.session_state.get("scan_count", 0))
st.caption(f"Model: `{MODEL}` · scans left this session: {left}")
