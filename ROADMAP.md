# Benchside roadmap

## Sync between the Android app and the web app

**Supabase chosen and live in 2.5.0; Google Drive shelved.** The sync engine is built and tested for either: [`docs/js/sync.js`](docs/js/sync.js), tests in [`tests/js/sync.test.mjs`](tests/js/sync.test.mjs). Newest edit wins, deletions sync as tombstones, and AI keys and chat never leave the device.

### Option A: Google Drive (shelved)
Data lives in one JSON file in a `Benchside` folder in the owner's Google Drive. The app gets the `drive.file` scope, so it can only see files it created itself.
- [ ] Google Cloud project, Drive API enabled, OAuth consent screen (External, Testing, owner added as a test user)
- [ ] OAuth client: **Web** (origins: GitHub Pages URL, Streamlit URL, localhost)
- [ ] OAuth client: **Android** (package `com.benchside.app` + SHA-1 of the release signing key)
- [ ] Drive backend adapter for `sync.js` (download → merge → upload, with a revision check)
- [ ] Web sign-in with Google Identity Services (GitHub Pages; check that the popup works inside the Streamlit frame)
- [ ] APK sign-in with a native Google sign-in Capacitor plugin (Google blocks OAuth inside WebViews)

### Option B: Supabase (live)
Email-code sign-in that works the same in the APK, the browser and Streamlit, without OAuth workarounds. Useful later for shared lab spaces.
- [x] Schema with row-level security and server-side "newest edit wins": [`supabase/schema.sql`](supabase/schema.sql)
- [x] Backend adapter: `BenchSync.supabaseBackend()` in `docs/js/sync.js`
- [x] Settings → Account & sync (email code sign-in, sync now, sign out keeping local data)
- [x] Keep-alive workflow (free projects pause after 7 days without activity)
- [ ] Custom SMTP so people outside the Supabase organisation can sign in
- [ ] "Remove synced data from this device" on sign-out

## Ideas for biotech and life-science students
- [ ] 4-parameter logistic (4PL) curves for ELISA, plus IC50/EC50 dose–response fits
- [ ] Growth-curve analysis: doubling time and specific growth rate from the exponential phase
- [ ] Enzyme kinetics: Michaelis–Menten fit (Km, Vmax), with a Lineweaver–Burk view
- [ ] qPCR: ΔΔCt relative expression with reference-gene normalisation and primer efficiency
- [ ] Plate-reader import: 96-well grid → tidy table using a Plates layout map
- [x] Gel helper: estimate band sizes from a ladder (log bp vs migration distance)
- [x] Sequence tools: reverse complement, translation, GC%, primer Tm, restriction sites (restriction sites still to do)
- [x] Molar mass from a formula, sent to the molarity calculator (periodic table)
- [ ] Reagent and stock inventory with opened/expiry dates and low-stock reminders
- [ ] Freezer box map (−20 / −80 °C) linked to samples
- [ ] Biosafety and chemical hazard notes (GHS) on materials
- [ ] Lab notebook export: protocol + run log + data + charts as one dated PDF
- [ ] Figure export at journal settings (300 dpi, font sizes, colour-blind-safe palette)
- [ ] Exam mode: flashcards generated from your protocols and notes
