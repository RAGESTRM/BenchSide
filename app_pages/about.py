"""About BenchSide."""

import streamlit as st

from benchside import __version__

st.title("About BenchSide")
st.markdown(
    """
BenchSide is a phone-first lab companion for the bench.

| Section | What it does |
|---|---|
| **Home** | Search, runs in progress, recent protocols and quick tools. |
| **Protocols** | Colour-coded steps with titles, groups, to-dos, tables, links and timers, plus a step-by-step run mode. |
| **Timer** | Named timers, stopwatch and alarms. |
| **Scan protocol** | Claude reads a PDF, photo or pasted text and turns it into steps, materials and timers. |
| **Calculate** | Scientific calculator plus C₁V₁, serial dilutions, molarity, buffers, master mix, rpm ↔ × g, A260, units. |
| **Data** | Paste or upload CSV/Excel: editable table, summary stats, automatic first chart, replicate error bars, and Describe & plot with AI. |
| **Statistics** | Welch/paired t-tests and one-way ANOVA with post-hoc tests; standard curves that read unknowns back to concentration. |
| **Run log** | Timestamped protocol runs with deviations, exportable as CSV. |
| **Ask** | An AI assistant (your own API key) that calculates exactly, reads your protocols and tables, and can create new ones. |
| **Tools** | Colony counter with CFU/mL, hemocytometer cell counter, 6- to 384-well plate maps, counters, custom equations, notes. |
| **Library** | Amino acids, codon table, ladders and gel sizing, periodic table and molar mass, primer and protein sequence tools. |

#### Where your data lives
Protocols, tables, plate maps, chat history and settings are stored in **your browser** (localStorage) on the device you use.
Files you scan on the Scan page go to the Anthropic API; the Ask tab sends messages straight from your browser to the AI provider you choose.
Use **Settings → Export backup** to save or restore your data.

#### Limits worth knowing
- The timer alarm sounds only while the page is open and the screen is on. Do not rely on it alone for time-critical steps.
- The colony auto-count is a brightness-threshold detector. Check it against a manual count before trusting it.
- Calculators are aids, not validated software. Double-check anything that goes into a GLP, GMP or clinical record.
"""
)
st.caption(f"BenchSide v{__version__} · MIT licence")
