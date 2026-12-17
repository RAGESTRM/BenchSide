# BenchSide

**A phone-first lab companion for the bench.** Run protocols with step timers, scan a printed protocol into the app with AI, do bench math, turn raw data into a table and a first graph in seconds, and ask an AI assistant that can actually calculate, read your data and write protocols into the app.

[![Tests](https://github.com/YOUR-USERNAME/benchside/actions/workflows/ci.yml/badge.svg)](https://github.com/YOUR-USERNAME/benchside/actions/workflows/ci.yml)
[![Android APK](https://github.com/YOUR-USERNAME/benchside/actions/workflows/android.yml/badge.svg)](https://github.com/YOUR-USERNAME/benchside/actions/workflows/android.yml)
[![Open in Streamlit](https://static.streamlit.io/badges/streamlit_badge_black_white.svg)](https://YOUR-APP.streamlit.app)

![BenchSide on a phone: protocol timers, data and chart, scientific calculator](screenshots/overview.png)

> Replace `YOUR-USERNAME` and `YOUR-APP` above after you publish.

---

## Features

| Area | What you get |
|---|---|
| **Layout** | Bottom bar: Home, Protocols, Tools, your **last-used tool** (reopens where you left it) and Settings. ✦ Ask button in every header; on a tool, ⇄ switches tools and ⋮ holds the tool guide, sharing and delete. Large, glove-friendly controls with ‹ › steppers. Light (default), black-and-grey Dark, or Auto theme. |
| **Home** | Search, what's running now (runs and timers with Resume), recent projects with thumbnails, tools, protocols, and a what's-new card when an update is ready. |
| **Protocols** | Colour-coded protocols with an icon. Each step can have a title, icon, colour, group (e.g. “Day 1”), to-do checklist, embedded table, links to a plate map, table, protocol or web page, and several named timers. Step-by-step **run mode** (swipe between steps), a running-timer strip and a run banner that follow you across tabs, duplicate/reset, an example miniprep. Materials carry catalogue number and location, and per-sample amounts scale with the sample count. Quick timer chips (1 min to 1 h). Export a protocol as a PDF or share it as a file. Deletes go to a **Bin** with Undo for 30 days. |
| **Import** | Scan a PDF or photo with AI into steps, materials and timers. Or paste text and split it into steps offline: numbered lines become steps, and “5 min” becomes a timer. |
| **Calculate** | Scientific calculator (DEG/RAD, ln/log, powers, factorial, `Ans`, history, lab constants Nₐ, R, F, k_B, h, c). Also C₁V₁, serial dilutions, molarity, buffer builder (PBS, TAE, LB presets), PCR/qPCR master mix, rpm ↔ × g, A260 → ng/µL, unit conversion. |
| **Data** | Upload CSV/TSV/Excel or paste cells from Excel or Sheets. The app picks a first chart (line, scatter, bar, or mean ± SD for repeated groups), and you can change the type, axis labels, log scale, error bars (SD or SEM) and linear fit. Replicate columns can be averaged into one series. You also get an editable table, summary stats and CSV/Excel/PNG export. |
| **Describe & plot** | Describe the table in plain words ("A is time in h, B–D are OD600 triplicates of WT…") and the assistant groups replicates, labels axes, reshapes raw tables if needed, and draws the chart. |
| **Statistics** | Welch or paired t-test, and one-way ANOVA with Holm-corrected pairwise post-hoc tests, with exact p-values (checked against SciPy). |
| **Standard curves** | Linear or quadratic fit of standards (Bradford, BCA, DNA…). Reads unknowns back to concentration with a dilution factor, and flags values outside the standards' range. |
| **Run log** | Start a run of a protocol; step and timer events are timestamped. Finishing opens a **Protocol complete** screen, then saves a run record: start and end, steps and to-dos done or skipped, timer durations, filled-in tables and deviations. Export it as a PDF (with a signature line) or CSV. |
| **Ask** | Chat with an AI model using your own API key. It uses tools for exact arithmetic, dilution and molarity, statistics, standard curves, reading your protocols and tables, creating protocols and tables, and redrawing charts. **Pin** a protocol or table so the assistant always has it in context. |
| **Timer** | Named standalone timers with a scroll-wheel picker, presets and +1:00; stopwatch with laps; clock-time alarms. Choose the alert sound, repeat and vibration in Settings. |
| **Tools** | Colony counter (photo auto-count, tap to correct, CFU/mL), hemocytometer cell counter (viability, seeding), 6–384-well plate maps, tally counters, saved custom equations, notes. |
| **Library** | Amino acids (MW, pI, pKa, hydropathy, codons), codon table, DNA/protein ladders with gel band sizing, periodic table with molar mass from a formula, and sequence tools: primer Tm (nearest-neighbour, matches Biopython), GC, reverse complement, translation, protein MW, pI, ε280 and A280 → concentration (matches ProtParam). |
| **Sync & backup** | Optional Google Drive sync of research data to a hidden folder in your own Drive, plus your AI provider, key and model so you type them once (can be turned off). Daily Drive backups, or export/restore everything as one JSON file. |
| **Settings** | Theme, haptic feedback, timer sound with ▶ preview, repeat, vibration, AI provider and key, updates, privacy, and links to request a feature or report a problem. |

---

## Three ways to run it

All three use the **same app files in [`docs/`](docs/)**.

| | Streamlit | GitHub Pages | Android APK |
|---|---|---|---|
| Install | Open a URL | Open a URL, then “Add to Home screen” | Install the `.apk` |
| Works offline | No | Partly (after first load) | **Yes**, fonts included (except AI and Excel import) |
| Timer alerts with phone locked | No | No | **Yes** (system notifications) |
| AI protocol scan | Server key (Scan page) or your own key | Your own key | Your own key |
| Cost | Free (Community Cloud) | Free | Free (GitHub Actions builds it) |
| Best for | Sharing with labmates | A quick, light install | Daily use at the bench |

### Run locally

```bash
git clone https://github.com/YOUR-USERNAME/benchside.git
cd benchside
python -m venv .venv && source .venv/bin/activate   # Windows: .venv\Scripts\activate
pip install -r requirements.txt
streamlit run streamlit_app.py
```

The static app alone runs without Python: `python -m http.server 8000 --directory docs`, then open http://localhost:8000.

---

## Deploy to Streamlit Community Cloud

1. Push this repo to GitHub.
2. Go to [share.streamlit.io](https://share.streamlit.io), then **Create app**, then **Deploy a public app from GitHub**.
3. Pick the repo, branch `main`, main file `streamlit_app.py`. Under **Advanced settings**, choose Python 3.12.
4. *(Optional, for the server-side Scan page)* Paste into **Secrets**:
   ```toml
   ANTHROPIC_API_KEY = "sk-ant-..."
   SCAN_PASSCODE = "a-long-passphrase"   # strongly recommended: otherwise anyone with the URL spends your credits
   ANTHROPIC_MODEL = "claude-sonnet-5-5" # optional
   SCANS_PER_SESSION = 10                # optional
   ```
5. Deploy. The app has three pages: **Bench** (the full app), **Scan protocol** (server-side AI scan) and **About**.

Without secrets, the Scan page asks each visitor for their own key. **Ask** (the ✦ button in every header) always uses the key the visitor saved in Settings.

## Publish on GitHub Pages

**Settings → Pages → Build and deployment → Deploy from a branch → `main` / `/docs`.** The app is then live at `https://YOUR-USERNAME.github.io/benchside/`. On Android, open it in Chrome and choose **Add to Home screen** (or **Install app**).

---

## Android app (APK)

The APK is built automatically by [GitHub Actions](.github/workflows/android.yml) with [Capacitor](https://capacitorjs.com). You don't need Android Studio.

1. Push to `main` (or open **Actions → Android APK → Run workflow**).
2. When the run finishes, download **benchside-apk** from the run's **Artifacts** and unzip it.
3. Copy the `.apk` to your phone and open it. Allow **Install unknown apps** for your file manager or browser when Android asks.
4. On first timer start, allow notifications. Timers then alert you even with the screen locked.

Pushing a tag such as `v2.0.0` also attaches the APK to a GitHub Release.

### Signing (do this once, before you rely on the app)

Without a release key, each build is a **debug build signed with a throwaway key**. Android then refuses to update one debug build over another, so you'd have to uninstall, which **deletes the app's data**. Set up a permanent key:

```bash
keytool -genkeypair -v -keystore benchside-release.jks -alias benchside \
  -keyalg RSA -keysize 2048 -validity 10000
# macOS/Linux:
base64 -w0 benchside-release.jks > keystore.b64        # macOS: base64 -i benchside-release.jks -o keystore.b64
# Windows PowerShell:
# [Convert]::ToBase64String([IO.File]::ReadAllBytes("benchside-release.jks")) | Out-File keystore.b64
```

Then add four repository secrets in **Settings → Secrets and variables → Actions**: `ANDROID_KEYSTORE_BASE64` (contents of `keystore.b64`), `ANDROID_KEYSTORE_PASSWORD`, `ANDROID_KEY_ALIAS` (`benchside`), `ANDROID_KEY_PASSWORD`. Keep the `.jks` file and passwords somewhere safe. Losing them means future builds can't update the installed app. Export a backup (**Settings → Export backup**) before switching from a debug to a signed build.

### Build locally (optional)

Requires Node 24+, JDK 21 and the Android SDK (Android Studio installs both):

```bash
npm ci
npm run android:init        # cap add android + permission/version patch
npx capacitor-assets generate --android
npm run android:debug       # APK in android/app/build/outputs/apk/debug/
```

### Why Capacitor (and not Flet, Kivy or Streamlit)

The app is HTML/JS, so Capacitor wraps it **as it is** into a native Android shell. It also adds the one thing a web page can't do: scheduled notifications that fire with the phone locked. Rewriting in Flet or Kivy would mean redoing every screen in Python. Streamlit can't be packaged at all, because it needs a running server.

---

## AI setup

Open **Settings** (last tab of the bottom bar) and choose a provider:

| Provider | Model field | Notes |
|---|---|---|
| Anthropic | defaults to `claude-haiku-5-5` | Fast and inexpensive; reads PDFs directly for scanning. |
| OpenAI, OpenRouter, Groq, Google Gemini, or any OpenAI-compatible API | enter the model name from the provider's docs | PDFs are sent as extracted text, or as page images for scanned PDFs. |

Use **Test connection** to check the key, model and URL. The assistant's tools are:

| Tool | What it does |
|---|---|
| `calculate`, `dilution`, `molarity` | Exact math, so the model never does arithmetic in its head. |
| `list_protocols`, `get_protocol`, `create_protocol` | Read your saved protocols, or write a new one. |
| `list_tables`, `get_table`, `create_table` | Read your data and its summary stats, or create a table. |
| `set_chart` | Change the chart type, axes, replicate series, error bars, log scale or linear fit, and return the fit results. |
| `run_test`, `standard_curve` | t-tests and ANOVA with exact p-values; read unknowns off a standard curve. Neither is ever computed by the model itself. |
| `formula_mass`, `sequence_stats` | Molar mass from a formula; primer Tm, GC and reverse complement, or protein MW, pI and ε280. |

**Key safety.** Your key is stored only on your device (browser or app storage) and sent only to the provider you pick. Anyone who can unlock the phone, or open developer tools on that browser, could read it. Use a key with a **monthly spending limit**.

---

## Sync, backup & restore

Optional, under **Settings → Sync, backup & restore** (layout modelled on ReadEra's sync screen).

| Where | What |
|---|---|
| **Your own Google Drive**, hidden app folder (`drive.appdata` scope) | Protocols, runs, tables, plate maps, notes, counters, equations (one small JSON file each) and backups |
| **Your own Google Drive**, same hidden folder | AI provider, API key, model and base URL (one `settings.json`), so you type them once. Turn off **Settings → Sync AI settings across my devices** to keep them on one device. |
| **Supabase** (project `ubtyixmazuaojujnoort`) | Account (email, sign-in times) and harmless preferences: theme, haptics, alert sound, sort order, calculator tab, sync switches |
| **Each device only** | Assistant chat history, running timers, the last-used tool |

- **Sign in with Google** connects Drive and the Supabase account in one step. On the website the first sign-in is a redirect; Google's Drive permission there lasts about an hour, after which one tap on "Reconnect Google Drive" renews it. The Android app renews it silently.
- An email code still signs in to the account (preferences only).
- Newest edit wins; deletions sync as tombstones; duplicate files from two devices are cleaned up.
- **Auto Backup** saves a snapshot to Drive once a day after a sync and keeps the last 14. Manual backups are kept until you delete them. Tap a backup to restore it (a safety backup of the current data is made first), save it to the device, or delete it. **Import file** merges a backup JSON from the device.
- Streamlit can't run Google sign-in inside its frame, so it links to the GitHub Pages site for syncing.

One-time setup:

1. **Google Cloud** (project with the Drive API enabled): OAuth consent screen with scopes `openid`, `email`, `profile`, `.../auth/drive.appdata`; a **Web** client (JavaScript origin `https://ragestrm.github.io`, redirect URI `https://ubtyixmazuaojujnoort.supabase.co/auth/v1/callback`) and an **Android** client (package `com.benchside.app`, SHA-1 of the release key). The web client ID is in `docs/index.html` (`GOOGLE.webClientId`); the Android client only has to exist.
2. **Supabase → Authentication → Sign In / Providers → Google**: enable; Client IDs = web ID, then Android ID; client secret = the web client's secret.
3. **Supabase → Authentication → URL Configuration**: Site URL and Redirect URLs `https://ragestrm.github.io/BenchSide/`.
4. **Supabase → SQL Editor**: run [`supabase/schema.sql`](supabase/schema.sql) (the `user_settings` table).
5. While the Google consent screen is in **Testing**, only listed test users can sign in and their permission lapses after 7 days; publish it once sync works.

The keep-alive workflow (`.github/workflows/keepalive.yml`) pings Supabase every three days so the free project doesn't pause. Never put a client secret, the Supabase `secret`/`service_role` key or the database password in this repo.

## Roadmap

More student-focused tools and attachment sync are tracked in [ROADMAP.md](ROADMAP.md).

## Privacy and data

- Everything lives in **local storage on your device** first. Nothing leaves it unless you sign in: then research data and AI settings go to a hidden folder in **your own Google Drive**, and only your email and app preferences go to the optional Supabase account. No ads, analytics or tracking.
- Deleted items wait in the **Bin** for 30 days, then are removed on every synced device.
- AI requests go **directly** from your device to the provider you choose. On Streamlit, the Scan page sends files from the Streamlit server to Anthropic.
- Clearing site data or uninstalling the app erases everything, so **export backups**.

## Limits and safety

- **Timers:** In the browser and on Streamlit, alarms sound only while the page is open and the screen is on. The APK uses system notifications; check that Android battery optimisation isn't restricting the app.
- **Colony auto-count:** This is a brightness-threshold detector. Validate it against manual counts for your plates before trusting it.
- **AI output** (scans, answers, generated protocols) can be wrong. Imported and generated protocols are flagged in the app. Check every volume, speed, time and concentration against the source.
- Calculators are aids, not validated software. Double-check anything that goes into a GLP, GMP or clinical record.

---

## Project structure

```
benchside/
├── docs/                    # the app: served by GitHub Pages, packaged into the APK, embedded by Streamlit
│   ├── index.html           # UI (all screens)
│   ├── js/core.js           # pure logic: expression evaluator, CSV parsing, stats, linear fit, auto-chart
│   ├── js/ai.js             # tool-using agent loop for Anthropic + OpenAI-compatible APIs
│   ├── js/sync.js           # sync engine (newest edit wins + tombstones); not wired up yet, see ROADMAP.md
│   ├── fonts/               # bundled IBM Plex and Bricolage Grotesque (OFL), so the APK works offline
│   ├── vendor/              # Chart.js 4.6.3, pdf.js 3.11.174, jsPDF 4.2.1 (offline copies)
│   ├── icons/, manifest.webmanifest
├── streamlit_app.py         # Streamlit entry point
├── app_pages/               # Bench (embedded app), Scan protocol, About
├── benchside/               # Python: embed.py (prepares the HTML for Streamlit), scanner.py (Claude API scan)
├── assets/                  # Android icon and splash sources
├── supabase/schema.sql      # account preferences table (research data lives in Google Drive)
├── capacitor.config.json, package.json
├── scripts/                 # check_js.py, android/patch_android.py
├── tests/                   # pytest + node:test suites
└── .github/workflows/       # ci.yml (tests), android.yml (APK)
```

## Development

```bash
pip install -r requirements-dev.txt
pytest -q                          # Python: scanner, embedding, Android patching
node --test tests/js/*.test.mjs    # JS: evaluator, CSV, stats, auto-chart, agent loop (mock APIs)
python scripts/check_js.py         # syntax-check every script in docs/
ruff check . && ruff format --check .
```

`benchside/embed.py` caches the HTML, so restart `streamlit run` after editing `docs/`.

## License

[MIT](LICENSE) © 2026 Kristen Cyril. Bundled third-party code: Chart.js (MIT), pdf.js (Apache-2.0), jsPDF (MIT), IBM Plex and Bricolage Grotesque fonts (SIL OFL 1.1); see [`docs/vendor/`](docs/vendor/) and [`docs/fonts/`](docs/fonts/).
