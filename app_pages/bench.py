"""The Benchside web app, embedded full-height."""

import streamlit as st

from benchside.embed import build_app_html

# Let the embedded app use the whole screen: trim Streamlit's page padding and
# size the frame to the viewport so the app's own header and tab bar stay put.
st.markdown(
    """
    <style>
      .block-container { padding: 0.25rem 0 0 !important; max-width: 100% !important; }
      [data-testid="stMainBlockContainer"] { padding: 0.25rem 0 0 !important; }
      /* Pin the app under Streamlit's 3.75rem header so the outer page never scrolls
         (outer scrolling would push the app's own header and timer strip off screen). */
      iframe[srcdoc] {
        position: fixed; top: 3.75rem; left: 0; z-index: 1;
        width: 100vw !important; height: calc(100dvh - 3.75rem) !important; border: 0;
      }
      [data-testid="stMain"] { overflow: hidden; }
      footer { display: none; }
    </style>
    """,
    unsafe_allow_html=True,
)

# Protocols scanned on the Scan page wait here until the app imports them.
# The page remembers which importIds it already took, so the list can stay.
imports = st.session_state.get("pending_imports", [])

# The page is our own file; scanned protocols reach it only as escaped JSON data
# (see benchside/embed.py), and the app escapes every string it renders.
st.iframe(build_app_html(imports), height=820)
