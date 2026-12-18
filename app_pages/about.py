"""About BenchSide."""

import streamlit as st

from benchside import __version__

st.title("About BenchSide")
st.markdown(
    """
BenchSide is a phone-first lab companion for the bench.

| Section | What it does |
|---|---|
| **Layout** | Bottom bar: Home, Protocols, Tools, your last-used tool and Settings. ✦ Ask in every header; ⇄ switches tools; ⋮ holds the tool guide, sharing and delete. Light, dark or auto theme; large, glove-friendly controls. |
| **Home** | Search, what's running now, recent projects, tools and protocols. |
| **Protocols** | Colour-coded steps with groups, to-dos, tables, links and timers; materials that scale with the sample count; step-by-step run mode; run records exported as PDF or CSV; a Bin with Undo. |
| **Scan protocol** | Claude reads a PDF, photo or pasted text and turns it into steps, materials and timers. |
| **Calculators** | Scientific calculator, C₁V₁, serial dilutions, molarity, buffers, master mix, rpm ↔ × g, A260 and units. |
| **Data** | Paste or upload CSV/Excel: editable table, summary stats, automatic first chart, error bars, t-tests, ANOVA and standard curves. |
| **Tools** | Timers and alarms, colony and cell counters, cell culture split planner, 6- to 384-well plate maps, tally counters, custom equations and notes. |
| **Library** | Amino acids, codon table, ladders and gel sizing, periodic table and molar mass, primer and protein tools. |
| **Ask** | An AI assistant (your own API key) that calculates exactly, reads your protocols and tables, and can create new ones. |

#### Where your data lives
On Streamlit, protocols, tables, plate maps, chat history and settings stay in **your browser** (localStorage). Google Drive sync runs on the website and the Android app.
Files you scan on the Scan page go to the Anthropic API; Ask sends messages straight from your browser to the AI provider you choose.
Use **Settings → Export backup** to save or restore your data.

#### Limits worth knowing
- The timer alarm sounds only while the page is open and the screen is on. Do not rely on it alone for time-critical steps.
- The colony auto-count is a brightness-threshold detector. Check it against a manual count before trusting it.
- Calculators are aids, not validated software. Double-check anything that goes into a GLP, GMP or clinical record.
"""
)
st.caption(f"BenchSide v{__version__} · MIT licence")
