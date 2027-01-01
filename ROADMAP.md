# BenchSide roadmap

## Sync between the Android app and the web app

**2.6.0: research data in each user's Google Drive (hidden app folder); Supabase for the account and preferences only.**
- [x] Drive backend (`docs/js/drive.js`): one file per item, newest edit wins, tombstones, duplicate clean-up; tests against a fake Drive API
- [x] Sign in with Google: native Credential Manager plugin in the APK; Supabase OAuth redirect + Google Identity Services on the website
- [x] Sync and backup screen: Autostart, status line, Synchronize now with progress and Cancel, Auto Backup (daily, keep 14), Create / Import / Save / Restore / Delete backups
- [x] Preferences sync through Supabase `user_settings`; email-code sign-in kept for the account
- [x] **2.7.0**: AI provider, key, model and base URL sync through the same Drive folder (Settings switch)
- [x] **2.12.0** attachments: the original PDF or photo stays with an imported protocol; photos and PDFs on steps; gels and photos in sync and backups; a visible Drive folder
- [ ] File synchronization Full / Partial (pinned protocols) / Manual; Wi-Fi only (APK)
- [ ] Publish the Google consent screen (removes the 7-day re-sign-in of Testing mode)
- [ ] Custom SMTP for email-code sign-in outside the Supabase organisation

## Design and tools (2.7.0 → 2.14.0)
- [x] **2.7.0**: new bottom bar with last-used tool; ✦ Ask in every header; ⇄ tool switcher and ⋮ menus with tool guides; Light/Dark (black and grey)/Auto; haptics, sound preview, vibration; glove-sized controls and steppers; Home and Tools redesign; Bin with Undo; new-protocol sheet with icon and colour; materials with catalogue no., location and per-sample scaling; quick timer chips; swipe in run mode; Protocol complete screen and run records with PDF export; run banner
- [x] **2.7.1 and next** (what shipped is in [CHANGELOG.md](CHANGELOG.md)):
  - [x] 2.7.1 Haptics: click-based taps (no buzz when a scroll starts on a button), gentle click for taps, sharp click for long press, ticks while a stepper is held (native BenchHaptics plugin)
  - [x] 2.7.1 New app logo in amber and icons from the user's artwork (scripts/make_icons.py); app renamed BenchSide in all visible text
  - [x] Calculators: modes inside each tool, a formula you tap to solve, one row per value with its unit, a result card and a number keypad
  - [x] Floating pill bottom bar; tinted tool header with rounded bottom; ⇄ popover; "What can we improve here?" on every tool
  - [x] Motion: page push/pop slides, sliding segment pill, animated card height, keypad slide-up, press-scale on buttons; all off under reduced motion
- [x] **2.7.2** audit fixes: numbers never hidden by ‹ › steppers, calculator chips update the header and quick tab, Bin empties after 30 days, compact sync icon, readable header titles, e.g. hints, larger tap targets, styled file pickers, codon table fits a phone, stronger amber contrast, docs corrected, wheel files removed
- [x] **2.8.0** redesign from the approved mockup: Molarity rebuilt (tap a letter to solve, sliding formula, unit picker per field, molar-mass library with search, categories, formulas and presets, answer settings, calculation line); master-mix tube that fills as you tick; medium bottle with pour, swirl and a Complete DMEM preset; serial-dilution tube rack; draining timer tubes; hemocytometer squares with live/dead dots; new Cell culture tool (flask confluence, growth curve, split time, split timer); run-complete celebration; "Add to this step" menu in the editor; page slides, sliding tab pill and title roll (all off under Reduce Motion); logo-only app icon
- [x] **2.8.1** the app runs the approved mockup boards as its screens (design/ → scripts/port_boards.py → docs/js/boards-gen.js), so drawn screens match the canvas 1:1: Tools, Molarity, Buffers & media (saved recipes, presets, editable components), Master mix (saved mixes, presets, editable reagents), Serial dilution, Timers, Cell culture, Hemocytometer, Plate map, protocol overview and run. Figtree is the only font; calculator chip row removed; shared floating bottom bar; dark theme for every drawn screen; app icon flask at 70% of the icon
- [ ] 2.8.x: protocol editor and "Tools for this step" cards on the boards, plate-map list, Home / protocol list / Settings drawn as boards
- [x] **2.12.0** account page (sign out everywhere, delete account), named samples and staggered timers in runs, saved runs, one-PDF reports
- [x] **2.8.0** calculators: dilution, molarity, master mix, medium builder, equations with solve-for, unit converter (hints as "e.g.", honest significant figures)
- [x] **2.9.0** counting: calibration curves (linear, 4PL), cell / blood / colony counters, multi-counter, camera
- [x] **2.9.0** calendar, cell culture, plate labelling with auto-label, library fixes, gel labeller, photo measure
- [x] **2.10.0** login page, tool drawings and icons, tables remodel, offline Excel, common rotors
- [x] **2.12.0** new look, grey dark mode, eight colours with matching icons
- [x] **2.13.0** notebook paper and Tubi, alarms that ring in full with the app closed, the back gesture in every tool and menu, text size and font settings, one layout on every phone
- [x] **2.14.0** every tool checked against independent values and repaired, looks and taskbar styles to choose from, swiping between pages on a phone

## Ideas for biotech and life-science students
- [x] 4-parameter logistic (4PL) curves for ELISA (IC50/EC50 dose–response fits still to do)
- [x] Growth-curve analysis: doubling time and specific growth rate from the exponential phase
- [x] Enzyme kinetics: Michaelis–Menten fit (Km, Vmax), with a Lineweaver–Burk view
- [x] qPCR: ΔΔCt relative expression with reference-gene normalisation and primer efficiency
- [x] Plate-reader import: 96-well grid → tidy table using a Plates layout map
- [x] Gel helper: estimate band sizes from a ladder (log bp vs migration distance)
- [x] Sequence tools: reverse complement, translation, GC%, primer Tm, restriction sites (restriction sites still to do)
- [x] Molar mass from a formula, sent to the molarity calculator (periodic table)
- [ ] Reagent and stock inventory with opened/expiry dates and low-stock reminders
- [ ] Freezer box map (−20 / −80 °C) linked to samples
- [ ] Biosafety and chemical hazard notes (GHS) on materials
- [ ] Lab notebook export: protocol + run log + data + charts as one dated PDF (protocol and run-record PDFs done in 2.7.0)
- [ ] Figure export at journal settings (300 dpi, font sizes, colour-blind-safe palette)
- [ ] Exam mode: flashcards generated from your protocols and notes
