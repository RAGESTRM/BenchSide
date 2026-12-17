"""Benchside on Streamlit.

Run locally:   streamlit run streamlit_app.py
Deploy:        Streamlit Community Cloud, main file = streamlit_app.py
"""

from pathlib import Path

import streamlit as st

ROOT = Path(__file__).resolve().parent

st.set_page_config(
    page_title="Benchside",
    page_icon=str(ROOT / "docs" / "icons" / "icon-192.png"),
    layout="wide",
    initial_sidebar_state="collapsed",
)

pages = [
    st.Page("app_pages/bench.py", title="Bench", icon=":material/science:", default=True),
    st.Page("app_pages/scan.py", title="Scan protocol", icon=":material/document_scanner:"),
    st.Page("app_pages/about.py", title="About", icon=":material/info:"),
]

st.navigation(pages, position="top").run()
