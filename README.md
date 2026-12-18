# BenchSide

A phone-first lab companion: run protocols with timers, do bench maths, count cells and colonies, map plates, plot data, and ask an AI assistant that uses your own key. Built for gloved hands at the bench.

[![Tests](https://github.com/RAGESTRM/BenchSide/actions/workflows/ci.yml/badge.svg)](https://github.com/RAGESTRM/BenchSide/actions/workflows/ci.yml)
[![Android APK](https://github.com/RAGESTRM/BenchSide/actions/workflows/android.yml/badge.svg)](https://github.com/RAGESTRM/BenchSide/releases/latest)

![BenchSide on a phone](screenshots/overview.png)

## Get it

- **Android:** download the latest `.apk` from [Releases](https://github.com/RAGESTRM/BenchSide/releases/latest) and install it. The app checks for updates itself.
- **Web:** [ragestrm.github.io/BenchSide](https://ragestrm.github.io/BenchSide/). In Chrome, choose **Add to Home screen**.
- **Streamlit:** deploy `streamlit_app.py` (see [Development](#development)).

All three run the same app from [`docs/`](docs/). Only the APK can sound timer alarms with the phone locked.

## What it does

- **Protocols:** steps with timers, to-dos, tables, groups and links; materials that scale with the sample count; step-by-step run mode; run records exported as PDF or CSV; import from a PDF or photo with AI.
- **Calculators:** scientific, C₁V₁, serial dilution (with a tube rack), molarity (tap a letter to solve; molar-mass library), buffers and media (PBS, TAE, LB, Complete DMEM) with a bottle that fills as you tick, PCR master mix with a filling tube, rpm ↔ × g, A260, unit conversion.
- **Lab tools:** timers (draining tubes), stopwatch and alarms; colony counter (CFU/mL); hemocytometer (tap squares, viability, seeding); cell culture (confluence, growth curve, when to split); 6–384-well plate maps; tally counters; saved equations; notes.
- **Data:** paste or import CSV/Excel, get a first chart, then t-tests, ANOVA and standard curves (p-values checked against SciPy).
- **Library:** amino acids, codon table, DNA/protein ladders with band sizing, periodic table with molar mass from a formula, primer Tm and protein MW/pI (checked against Biopython and ProtParam).
- **Assistant:** chat with Anthropic, OpenAI, Gemini, Groq, OpenRouter or any OpenAI-compatible API. It uses tools for exact maths and can read and write your protocols and tables.

## Your data

- Everything is stored on your device first. No ads, analytics or tracking.
- **Sign in with Google** (optional) to sync protocols, runs, tables, plate maps, notes and your AI settings through a hidden folder in your own Google Drive, with daily backups. AI-settings sync can be turned off in Settings.
- The optional account (Supabase) holds only your email and app preferences.
- AI requests go straight from your device to the provider you pick. Use a key with a spending limit.
- Deleted items stay in the Bin for 30 days.

## Limits

- Calculators and AI answers are aids, not validated software. Check anything that goes into a GLP, GMP or clinical record.
- The colony auto-count is a brightness threshold; compare it with a manual count first.
- In a browser, alarms sound only while the page is open.

## Development

```bash
pip install -r requirements-dev.txt
python -m http.server 8000 --directory docs   # the app alone
streamlit run streamlit_app.py                # the Streamlit version
pytest -q && node --test tests/js/*.test.mjs && python scripts/check_js.py && ruff check .
```

- **APK:** every push to `main` that touches the app builds a signed APK with Capacitor in [GitHub Actions](.github/workflows/android.yml) and publishes it as a Release. Signing needs four repository secrets: `ANDROID_KEYSTORE_BASE64`, `ANDROID_KEYSTORE_PASSWORD`, `ANDROID_KEY_ALIAS`, `ANDROID_KEY_PASSWORD`.
- **Streamlit:** deploy `streamlit_app.py` on Community Cloud. An optional `ANTHROPIC_API_KEY` secret (with `SCAN_PASSCODE`) enables server-side protocol scanning.
- **Sync setup:** a Google Cloud OAuth client with the `drive.appdata` scope, Google sign-in enabled in Supabase, and [`supabase/schema.sql`](supabase/schema.sql) run once. A [keep-alive workflow](.github/workflows/keepalive.yml) stops the free Supabase project pausing.
- **Screens:** the approved mockup boards live in [`design/`](design/). `python scripts/port_boards.py` turns them into the app's screens (`docs/js/boards-gen.js`), so a drawn screen in the app is the board itself; a test fails if the two drift apart.
- **Icons:** `python scripts/make_icons.py` rebuilds every icon from `assets/logo-source.png`.
- Plans: [ROADMAP.md](ROADMAP.md) and [NEXT_BUILD.md](NEXT_BUILD.md).

## License

[MIT](LICENSE) © 2026 Kristen Cyril. Bundled: Chart.js (MIT), pdf.js (Apache-2.0), jsPDF (MIT), Figtree (SIL OFL 1.1).
