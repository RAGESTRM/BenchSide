# What changed

Newest first. Get the app from [benchsideapp.github.io](https://benchsideapp.github.io/).

## 2.13.0 (not released yet)

- **Alarms:** timers and alarms ring in full with the app closed or the phone locked, with Stop and Snooze on the notification. One place in Settings for sound, length and vibration.
- **More sounds:** four new ones made for BenchSide, any alarm tone already on your phone, and alarms can have a different sound from timers.
- **Type the time:** tap the wheel and type it, in timers, alarms, protocols and the calendar. An alarm shows how long until it rings, and picks the AM or PM that comes next.
- **One layout on every phone:** the same lines and spacing whatever the screen's size or shape.
- **Notebook paper and Tubi:** every page is squared paper with a red margin. Tubi, a tube with a face, keeps you company on Home and in the tools. How full he is shows your to-dos done or how far a protocol has got. You can switch him off in Settings.
- **The opening** runs down and becomes the bar at the bottom, which now keeps moving.
- **Text size and font:** four sizes and five fonts, in Settings under Appearance.
- **Tighter spacing on phones,** so more fits on a screen.
- **Paste a photo:** paste from the clipboard wherever a photo can be added. If you have just copied an image, BenchSide asks if you want to use it.
- **Home:** pause, resume, add a minute to or remove a running timer without opening it.
- **Back gesture:** works in every tool and menu of the Android app, one step at a time: the open menu, then the open item, then the tool, then Home. It also leaves Focus mode. During a protocol run it asks before leaving.
- **Save to this phone:** backups, tables, pictures and PDFs can be kept in a folder you pick. Before, the Android app could only share them.
- **Time format:** same as the phone, 12-hour or 24-hour, everywhere in the app.
- **Tablets and computers:** bigger tiles and cards that fill the screen, with three columns on wide monitors.
- **Greetings and notifications:** many more lines that fit the hour, the weekday, the season and the day. Holiday wishes, and a birthday wish if you tell the app the day. It stays on your device. Both can be turned off.
- **Notifications:** plain style, and an option to hide names.
- **Status bar** icons are visible in light and dark mode. New toggles throughout.
- **Updates** open a page on the website that shows what is new.
- **Fixed:** a short number in the freezer search no longer matches dates.
- **Fixed:** growth curves say so when the blank is above every reading, instead of showing an empty chart.
- Old Excel files (.xls) are read by the app itself, so one outside library is gone.

## 2.12.0 (23 Dec 2026)

- **New look:** white cards, bold outlines, big titles and a pool of liquid along the bottom, the same as the website. Dark mode is grey instead of black. Eight app colours, and the app icon follows the one you choose.
- **Experimental tools:** qPCR (ΔΔCt and measured efficiencies), growth curves, enzyme kinetics, restriction sites, plate reader files, reagent stock and a freezer map. Checked on random data against SciPy, Biopython and NumPy.
- **Protocols:** name your samples, start them a set time apart, and add photos and PDFs to steps. Imported protocols keep the original file. Every finished run is saved.
- **Reports:** the protocol, the run, photos, results and graphs in one PDF.
- **Sync** uses a visible BenchSide folder in your Google Drive, and now carries gels, photos and files. Google asks you to allow the folder once.
- **Account page:** sign out on every device, or delete the account.
- **Browser version** moved to [benchsideapp.github.io/app](https://benchsideapp.github.io/app/). The old address offers to bring your work along.
- **Assistant** answers faster, shows the answer as it is written, and recovers from a dropped connection.
- **Fixed:** decimal commas (0,045) in tables; calendar reminders after a restart; a double tap on Next skipping a step; the Next bar floating on tablets; buttons hidden behind the bottom bar.

## 2.11.0 (23 Dec 2026)

- **Opening animation** plays on every fresh launch, once the phone has cleared the app from memory, and never when the app comes back from the background. (In 2.10.0 it played only once a day.)
- **Tool tiles** on Home and the Tools page use the line icons from the page headers. The colour drawings stay on empty screens only.
- **Colony counter** finds the plate in the photo (`docs/js/colony.js`) and counts inside it, so the plate no longer has to fill a ring in the middle. The rim and the bench never count. If the edge of the plate is not a clear circle it falls back to the middle of the photo and says so. Tested on drawn plates with known counts; **check with real photos**.
- **AI settings:** Google Gemini and Groq need only a key, because the model is filled in. Each provider has a link to its key page. Changing the provider no longer carries the old key or model over. Google's error for a wrong key is explained. Groq says it cannot read photos.

## 2.10.0 (22 Dec 2026)

- **Sign in on first open:** a login page (Google or email, or skip) that sets up sync and the name in the greeting. An opening animation plays once a day, on a fresh start only.
- **New look:** a shaded drawing for every tool on the Tools page, Home and the empty screens (`docs/js/art.js`), one matching icon set for headers and menus (`docs/js/icons.js`), a new app icon, and a redesigned Assistant, Tables & graphs, Colony counter, Import, Sync, Search and Bin.
- **Tables & graphs:** a list of tables, then Table, Graph, Stats and Unknowns tabs. The statistics match SciPy on 300 random data sets. Fixed: the paired test's group table counted half-empty pairs.
- **Excel:** `.xlsx` files open offline at full precision (`docs/js/xlsx-read.js`).
- **RPM and RCF:** nine common rotors with radii checked against the maker's published figures, plus saved rotors.
- **Fixed:** two fingers no longer zoom the whole screen; the colony photo has its own pinch.

## 2.9.0 (22 Dec 2026)

- New tools: Gel / Blot labeller, Photo Measure, Calendar, scientific calculator, Notes, Counters, My equations, Unit converter, Calibration curve, and board versions of Amino acids, Codon wheel, Ladders, Periodic table and Sequence.
- 48 ladders, shared with Gel / Blot; 409 molar masses in one checked list (`tools/reagents`).
- Protocols link to any tool, the calendar links to protocols, and timers, alarms and calendar events send phone notifications.
- Tablet layouts, a safety net for saved data (`docs/js/safety.js`), page motion, new greetings.

## 2.8 (18 to 21 Dec 2026)

- One design for every tool: a single font, large controls for gloved hands, and the same path from a list to a page.
- Molarity: tap the letter you want to solve for; a searchable list of molar masses; decimal places and the working shown if you want them.
- Dilution with four modes in one tool, Master mix and Medium / buffer with moving figures, Protocols with a run mode and a timer per sample.
- Cell culture, cell and blood counters, plate maps, timers with a stopwatch and alarms, folders for saved items.

## 2.7 (17 Dec 2026)

- Named BenchSide, with the amber flask logo.
- Lighter vibration on taps, a sharper one on a long press, and none while scrolling.
- Light and dark themes, a Bin with undo, and AI settings that sync through your own Google Drive.
