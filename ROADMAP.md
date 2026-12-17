# Benchside roadmap

## Sync between the Android app and the web app

**2.6.0: research data in each user's Google Drive (hidden app folder); Supabase for the account and preferences only.**
- [x] Drive backend (`docs/js/drive.js`): one file per item, newest edit wins, tombstones, duplicate clean-up; tests against a fake Drive API
- [x] Sign in with Google: native Credential Manager plugin in the APK; Supabase OAuth redirect + Google Identity Services on the website
- [x] Sync and backup screen: Autostart, status line, Synchronize now with progress and Cancel, Auto Backup (daily, keep 14), Create / Import / Save / Restore / Delete backups
- [x] Preferences sync through Supabase `user_settings`; email-code sign-in kept for the account
- [ ] **2.7.0 attachments**: original scanned PDF/photo kept with imported protocols; gel and plate photos on steps; File synchronization Full / Partial (pinned protocols) / Manual; Wi-Fi only (APK)
- [ ] Publish the Google consent screen (removes the 7-day re-sign-in of Testing mode)
- [ ] Custom SMTP for email-code sign-in outside the Supabase organisation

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
