<div align="center">

<img src="docs/icons/icon-192.png" alt="" width="96">

# BenchSide

**Your lab bench, in your pocket.** Protocols with timers, bench maths, counting, plate maps, gels and statistics in one free app, made for gloved hands.

**[benchsideapp.github.io](https://benchsideapp.github.io/)**: try some tools, see all of them, and get install and AI setup help.

[![Download for Android](https://img.shields.io/badge/Download-Android_APK-965A0B?style=for-the-badge&logo=android&logoColor=white)](https://github.com/RAGESTRM/BenchSide/releases/latest)
[![Open the web app](https://img.shields.io/badge/Open-Web_app-3A9C9A?style=for-the-badge&logo=googlechrome&logoColor=white)](https://ragestrm.github.io/BenchSide/)

[![Tests](https://github.com/RAGESTRM/BenchSide/actions/workflows/ci.yml/badge.svg)](https://github.com/RAGESTRM/BenchSide/actions/workflows/ci.yml)
[![Android APK](https://github.com/RAGESTRM/BenchSide/actions/workflows/android.yml/badge.svg)](https://github.com/RAGESTRM/BenchSide/actions/workflows/android.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-5A6862)](LICENSE)

</div>

![Five BenchSide screens: a plate map, a protocol run, Home, the Tools page and a labelled gel](screenshots/overview.jpg)

## Get it

| | |
|---|---|
| **Android** | Open the [latest release](https://github.com/RAGESTRM/BenchSide/releases/latest), download the `.apk` file and tap it. Android asks once whether to allow apps from your browser. The app tells you when a newer version is out. |
| **Browser** | Open [ragestrm.github.io/BenchSide](https://ragestrm.github.io/BenchSide/). In Chrome, choose **Add to Home screen**. |

You can use everything without an account. Both versions are the same app; only the Android one can sound an alarm while the phone is locked.

## A look inside

<table>
<tr>
<td align="center" width="25%"><img src="screenshots/protocol-run.png" alt="Run a protocol" width="200"><br><b>Run a protocol</b><br><sub>One step at a time, a timer per sample</sub></td>
<td align="center" width="25%"><img src="screenshots/plate-map.png" alt="Plate maps" width="200"><br><b>Plate maps</b><br><sub>Colours, volumes and totals</sub></td>
<td align="center" width="25%"><img src="screenshots/gel.png" alt="Gel / Blot" width="200"><br><b>Gel / Blot</b><br><sub>Lanes, ladder axis, save a figure</sub></td>
<td align="center" width="25%"><img src="screenshots/calibration-curve.png" alt="Calibration curve" width="200"><br><b>Calibration curve</b><br><sub>Lines, 4PL and unknowns</sub></td>
</tr>
<tr>
<td align="center" width="25%"><img src="screenshots/statistics.png" alt="Tables & stats" width="200"><br><b>Tables & stats</b><br><sub>t-test, ANOVA, graphs</sub></td>
<td align="center" width="25%"><img src="screenshots/cell-counter.png" alt="Cell counter" width="200"><br><b>Cell counter</b><br><sub>Hemocytometer squares, live and dead</sub></td>
<td align="center" width="25%"><img src="screenshots/cell-culture.png" alt="Cell culture" width="200"><br><b>Cell culture</b><br><sub>Passages, seeding, split timer</sub></td>
<td align="center" width="25%"><img src="screenshots/rpm-rcf.png" alt="RPM and × g" width="200"><br><b>RPM and × g</b><br><sub>Common rotors or your own</sub></td>
</tr>
<tr>
<td align="center" width="25%"><img src="screenshots/master-mix.png" alt="Master mix" width="200"><br><b>Master mix</b><br><sub>Scales with your reactions</sub></td>
<td align="center" width="25%"><img src="screenshots/medium.png" alt="Medium / buffer" width="200"><br><b>Medium / buffer</b><br><sub>A bottle that fills as you add</sub></td>
<td align="center" width="25%"><img src="screenshots/sequence.png" alt="Sequence" width="200"><br><b>Sequence</b><br><sub>Primer Tm, DNA and protein</sub></td>
<td align="center" width="25%"><img src="screenshots/dark.png" alt="Dark mode" width="200"><br><b>Dark mode</b><br><sub>For dim rooms</sub></td>
</tr>
</table>

On a tablet, or with two apps side by side, your list stays next to the open item:

![A plate map on a tablet](screenshots/tablet.jpg)

## 25 tools

**At the bench**

- **Protocols:** steps with timers, to-dos, tables and links to any tool; materials that scale with the samples; a run mode; run records as PDF or CSV. Import one from a PDF, a photo or pasted text.
- **Plate maps:** 6 to 384 wells with labels, colours, volumes and totals.
- **Gel / Blot:** straighten the photo, find the lanes, mark the ladder, add arrows, save the figure.
- **Photo Measure:** lengths, areas and colours in a photo, to scale.
- **Counting:** cells on a hemocytometer, colonies in a photo, blood smears, and plain tally counters.
- **Cell culture:** seeding, passages, doubling time and when to split.
- **Timers, Calendar and Notes:** several timers at once, bookings and to-dos linked to your protocols.

**Calculations**

- **Molarity, Dilution, Master mix, Medium / buffer:** tap the value you want and it is worked out from the others.
- **Unit converter:** includes rpm to × g, with common rotors built in.
- **Calculator and My equations:** a scientific calculator, and formulas you save and solve for any variable.
- **Calibration curve:** straight line, exponential, 4PL or your own formula, with the uncertainty on each unknown.
- **Tables, stats and graphs:** paste cells or open CSV and Excel files, then plot, run t-tests or ANOVA, and read unknowns off a curve.

**Reference**

- 48 DNA, protein and RNA ladders, five genetic codes, amino acids, the periodic table, 409 molar masses, and a sequence tool for primer Tm, reading frames and protein mass.

**Assistant (optional)**

- Ask in plain words, with your own key for Anthropic, OpenAI, Gemini, Groq, OpenRouter or any OpenAI-compatible service. It uses the app's own calculators for the maths. With Gemini, Groq or Claude you only paste the key; the model is filled in.

## Can I trust the numbers?

The maths is tested on every change against published values and standard software:

- t-tests, ANOVA, post-hoc tests and line fits against **SciPy**
- primer Tm and protein mass and pI against **Biopython** and **ProtParam**
- rotor radii against the maker's published speed and force

BenchSide is an aid, not validated software. Check anything that goes into a GLP, GMP or clinical record, compare the colony auto-count with a manual count first, and use the radius printed on your own rotor.

## Your data

- Everything is saved on your device first. No ads and no tracking.
- **Sign in with Google** (optional) keeps your devices in step through a hidden folder in your own Google Drive, with daily backups.
- The account holds your email, name, photo and app preferences. Your research data never goes there.
- Assistant questions go straight from your device to the service you pick. Use a key with a spending limit.
- Deleted items wait in the Bin for 30 days.

## Something not working?

- **The APK will not install:** allow installs from your browser or file manager when Android asks, then tap the file again.
- **An alarm did not sound:** allow notifications for BenchSide. In a browser, alarms sound only while the page is open.
- **More answers,** and a step-by-step guide to setting up the AI assistant, are on [the website](https://benchsideapp.github.io/#help).
- **Anything else, or an idea for a tool:** [open an issue](https://github.com/RAGESTRM/BenchSide/issues/new) and say which screen you were on.

<details>
<summary><b>For developers</b></summary>

The app is plain HTML and JavaScript in [`docs/`](docs/), packaged for Android with Capacitor.

```bash
pip install -r requirements-dev.txt
python -m http.server 8000 --directory docs   # the app on its own
npm test && pytest -q && python scripts/check_js.py && ruff check .
```

- **APK:** a push to `main` that touches the app builds a signed APK in [GitHub Actions](.github/workflows/android.yml) and publishes it as a release. Signing needs the secrets `ANDROID_KEYSTORE_BASE64`, `ANDROID_KEYSTORE_PASSWORD`, `ANDROID_KEY_ALIAS` and `ANDROID_KEY_PASSWORD`.
- **Screens:** most tools are boards in [`design/`](design/). `python scripts/port_boards.py` turns them into `docs/js/boards-gen.js`; a test fails if the two drift apart.
- **Pictures:** tool icons are in `docs/js/icons.js` and drawings in `docs/js/art.js`. `scripts/make_icons.py` draws the app icon and `scripts/make_screenshots.py` composes the pictures on this page.
- **Tap tests:** `tools/checks/` opens the app in a phone-sized browser and taps through it.
- **Sync setup:** a Google Cloud OAuth client with the `drive.appdata` scope, Google sign-in enabled in Supabase, and [`supabase/schema.sql`](supabase/schema.sql) run once. A [keep-alive workflow](.github/workflows/keepalive.yml) stops the free project pausing.
- **Streamlit:** `streamlit_app.py` runs the same app. An optional `ANTHROPIC_API_KEY` secret, with `SCAN_PASSCODE`, turns on server-side protocol scanning.
- **Plans and changes:** [ROADMAP.md](ROADMAP.md) and [CHANGELOG.md](CHANGELOG.md).

</details>

## License

[MIT](LICENSE) © 2026 Kristen Cyril. Bundled: Chart.js (MIT), pdf.js (Apache-2.0), jsPDF (MIT), Figtree (SIL OFL 1.1).
