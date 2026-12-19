# Next build

The "Done" items shipped in **2.7.1**; everything else is the to-do for the following builds, taken from the Lab Laps screen recording
(17 Dec 2026, 38 s: Molarity, Dilution, Tools, Protocol edit, Calculator, Custom equation)
and the side-by-side Molarity screenshots.

Keep BenchSide's own look while borrowing these patterns: no purple, no Lab Laps artwork.

## Done (shipped in 2.7.1)

- **Haptics fixed.**
  - Taps now fire on `click`, not `pointerdown`, so starting a scroll on a button no longer buzzes.
  - A normal press plays a gentle click (Android `EFFECT_CLICK`).
  - A press held still for 450 ms plays a sharp click (`EFFECT_HEAVY_CLICK`), and the click that follows it is silent.
  - Holding a stepper ticks lightly while it repeats (`EFFECT_TICK`).
  - These effects come from a small native plugin, `scripts/android/java/BenchHapticsPlugin.java`, which `patch_android.py` registers in MainActivity. Phones older than Android 10 get a 10 ms or 30 ms one-shot vibration instead.
  - Cause of the old bug: `@capacitor/haptics` "LIGHT" is a 50 ms buzz at about 43% strength (amplitude 110 of 255), which feels mushy and is easy to miss.
  - **Check on the phone:** taps, scrolling over buttons, long press, holding a stepper, and the Settings switch.
- **New logo, in amber.**
  - `assets/logo-source.png` is the user's artwork. `scripts/make_icons.py` redraws it in cream on the app's amber (#A9660F) and builds every icon from it: the launcher icon, the adaptive icon foreground and background, the splash screens, the PWA icons, the favicon, and the header mark (`docs/js/brand.js`).
  - The manifest colours are amber.
  - **Check on the phone:** the launcher icon in round and squircle masks, and the splash screen.
- **Renamed to BenchSide** in every visible place: the app and launcher name, the page title, the header, Settings, Sync, PDFs, the assistant's prompt, Streamlit, the README, and the APK and Release names.
  - Internal names are unchanged (app id `com.benchside.app`, `benchside.*` storage keys, the Drive folder, the repo), so saved data, sync and updates carry on.
  - The in-app update check accepts any `.apk` name, so the renamed download is still found.
  - **Manual step:** the name on Google's sign-in consent screen is set in Google Cloud Console (OAuth consent screen > App name); change it there to match.

## UI elements to rebuild (Lab Laps pattern → BenchSide version)

1. **One page per calculator, with a mode switch inside it.**
   - The sideways chip row (Scientific · C₁V₁ · Serial · Molarity …) goes away; the ⇄ switcher moves between calculators.
   - Each calculator gets its own segmented control with icons:
     - Molarity: Mass / Molarity / Conc.
     - Dilution: a 2×2 grid of Dilution / Serial / Reverse / Make solution.
2. **"Tap what you want to calculate" formula row.**
   - Shows the formula as tappable tokens, e.g. `M = m / (M × V)`. The unknown sits in a highlighted pill; tapping another token makes it the unknown.
   - When the mode changes, the formula morphs: dropped terms fade, the rest slide into place.
3. **Input rows.**
   - The label sits on the left with its symbol, e.g. "Mass (m)".
   - On the right, one bordered capsule holds `‹ value ›` plus the unit dropdown. Today the value and the unit are separate boxes with the label above.
   - A focused field fills with the tool's tint.
   - Hints read "e.g. 0.5", never a bare number.
4. **Molar mass picker.** A list button beside MW opens common reagents plus "from formula", reusing the periodic-table calculator.
5. **Result card.**
   - A tinted panel showing a large value, or "—" while inputs are incomplete.
   - A ⚙ button sets significant figures and the output unit.
   - An amber hint names exactly which inputs are missing ("Enter start conc., target conc. and final vol.").
6. **Calculator card.** A strong ink outline (2 px) and a title strip ("Molarity (M)") above a divider.
7. **Custom number keypad that slides up** instead of the phone keyboard.
   - Keys: 0–9, ".", ⌫, ×10ˣ, and a Done button.
   - Equations get a scientific keypad (sin cos tan ln log √ exp π e % ( ) ^ ÷ × − +) with a "ABC keyboard" button to switch to the phone keyboard.
   - The focused field scrolls above the keypad.
8. **Equations.** A 🔒 lock per variable (keep the value when solving for another) and a ↺ reset on the Values card.
9. **Tool header.** Rounded bottom corners with a border in the tool's colour, and the icon and title centred.
10. **⇄ switcher as a popover.** A compact list anchored under the button over a dimmed backdrop, lighter than today's full sheet. Keep the grid sheet for "All tools".
11. **Bottom bar as a floating pill.**
    - Inset from the screen edges, with rounded corners and a shadow.
    - The active tab is a filled, tinted rounded square with an outline and a filled icon.
12. **Calculator keypad.**
    - Large rounded keys, with the operator column tinted.
    - The live answer ("= …") shows under the expression.
    - 🕑 history and ⚙ settings sit at the top.
13. **Tools grid.** Corner badges (Auto, New) and finer section labels (Image counters · Basic · Annotate · …).
14. **"What can we improve here?"** A link at the bottom of every tool that opens a GitHub issue named after that tool.

## Transitions and button animations

Durations are read from the recording at 20 fps, so treat them as approximate. All motion must switch off under `prefers-reduced-motion`.

- **Page push/pop.**
  - Opening a tool or a project slides the new page in from the right (about 250–300 ms, ease-out); Back slides it out to the right.
  - The header colour cross-fades between tools.
  - Switching bottom-bar tabs only cross-fades, with no slide.
- **Segmented controls.** The selected pill slides to the new option (about 150–200 ms).
- **Card content.** When the mode changes, rows that are removed fade out and the card's height animates (about 200 ms).
- **Keypad.** Slides up from the bottom; Done slides it down.
- **Button press.** About 0.96× scale and a slightly darker fill while pressed, springing back on release (about 120 ms). Calculator keys flash lighter on press.
- **Popover menus.** Fade in and scale up from their anchor.
- **Switches.** The thumb slides; the colour fades.

## From recordings 2 and 3 (17 Dec, 23:11 full tour, 4.4 min; 23:14 Molarity, 55 s)

Each item is tagged with the release it belongs in. Skipped on purpose: Pro paywalls, AI token counts, levels and XP, the mascot, ad carousels.

### Functionality to match or beat

**Molarity (2.8)**
- Three modes:
  - Mass: `M = m / (M × V)`
  - Molarity: `M = n / V`
  - Conc.: `c = M × MW` (mass concentration from molarity)
- Tapping any token in the formula makes it the unknown, and the formula is rewritten for it: `m = M × M × V`, `V = m / (M × M)`, `n = M × V`.
- The row for the unknown disappears, and the card title becomes its name ("Volume (V)").

**Molar mass library (2.8)**
- A tall bottom sheet in the tool's tint, with search by name or formula.
- Category chips: My presets (with "Create new preset"), Buffers & pH, Salts, Acids & bases, Sugars & polyols, Amino acids, Antibiotics, Molecular biology, Solvents & denaturants, Elements.
- Each compound card shows name, formula and g/mol, with a coloured outline by category. Tapping a card fills the MW field.
- **Ours:** build the list from PubChem and check every MW in tests. Their values spot-check correctly (NaCl 58.44, Tris 121.14, EDTA 292.24, ampicillin Na 371.39, kanamycin base 484.5). Also state free acid vs salt vs hydrate, since that is the classic weighing error.

**Result ⚙ popover (2.8)**
- Their popover has a decimal places stepper (− 3 +) and a "Show calculation" switch, which prints the formula with your numbers filled in.
- **Ours:** offer both decimal places and significant figures, labelled honestly.

**Dilution: four modes (2.8)**
- Dilution: C₁V₁ = C₂V₂.
- Serial:
  - "Dilution by: Steps / Target conc."
  - Start conc.
  - Fold per step, with a 1:n vs 1+n picker. **Ours:** spell the picker out ("1 in 10" vs "1 + 9"); the notation was ambiguous in the earlier screenshots.
  - A "Different dilution for every step" switch.
  - Number of steps and transfer volume.
- Reverse: start conc., stock vol. and solvent vol. give the final conc.
- Make solution: MW, target conc. and final volume.
- Placeholders name the symbol ("C1", "V2"), and an amber hint says what's missing.

**Unit converter (2.8)**
- Category segments: Volume, Mass, Conc., % / ppm, Temp, RPM / RCF.
- One value with ‹ ›, From and To unit pickers, and a "Converted" result card with ⚙.
- Unit pickers are small popovers with a ✓ on the current unit.

**Medium / Buffer builder (2.10)**
- A bottle drawing whose liquid is drawn in layers sized by each component's volume (for example an FBS band over DMEM), with the cap in the project colour. It redraws as the volume changes (500 → 510 → 540 mL).
- Medium summary: a tick box per component with its stock volume, a SOLVENT tag on the make-up liquid ("Fill up to 470 mL"), and the total volume.
- Each component card has a name, a note and a colour, plus a type switch:
  - Stock solution: desired conc. and stock conc. give a volume.
  - Solid: desired conc. and MW (with the library button) give a mass.
  - Fixed: an amount in the total volume.

**Plate labelling (2.10)**
- Projects with plate thumbnails, an "Add plate" button and a plate-size chip.
- Multi-select and auto-label. **Ours:** auto-label is free.
- The selected-well panel has the well name, a per-well timer, a colour picker, title and description fields, and Copy and Paste.
- Below it: a "Components" list, a Well / Title / Description table, and a red "Clear map" button.

**Calendar (2.10)**
- Three views (day with an hour grid, list, month) and a week strip with today ringed.
- The create sheet has four kinds: Event, Experiment, Booking and Prep. Each takes:
  - a title and colour, and notes
  - start and end dates, and a Time switch with start and end times
  - a Repeat setting
- "Plan experiment" has phases: link a protocol, then phases such as Setup 1 h, Incubation 10 h and Analysis 1 h. Each phase has a drag handle, a hands-on or incubation icon and a ⋯ menu, with "+ Hands-on" and "+ Incubation" to add more.
- A day card with "+ Add", a To-dos card with tick boxes and 🗑, and an empty state ("No experiments, bookings or prep this week").
- **Ours:** feed today's items into Home's "Today" row.

**Timer (2.9)**
- Their timer has Timer, Stopwatch and Alarm tabs.
  - Stopwatch: hundredths of a second, Start / Reset, then Stop / Lap.
  - Alarm: hour / minute / AM-PM wheels.
  - Timer: name, colour, H / M / S wheels and an "Add 1:00" button.
- We already have most of this. Missing: per-timer colour and "+1:00" while a timer runs.

**Counter (2.9)**
- Normal and multi counters, with project cards showing the big number.
- The count screen is one big "Tap anywhere to count +1" area, with a small − in the corner, a red reset button and "Focus mode".
- Multi counters are a grid of coloured tiles (e.g. a 100-cell differential with a total). The create sheet sets a colour per counter.
- ⋮ menu: Sort by last edited, List view.
- **Ours:** auto-stop and a beep at a chosen total for differentials.

**Calibration curve (2.9)**
- Linear, Exponential and Hill (4PL) fits, with "Log axes" and "Force through origin" switches.
- The chart marks the unknown sample, and has an export button.
- A results card shows the equation, R² and a "Fit strength" label, above a data-points table.
- **Ours, avoiding their bugs:**
  - R² 0.334 is shown as "Moderate fit"; we would call that poor.
  - The Hill equation prints a double minus.
  - Forcing through the origin gives R² = 1.
  - **Fix:** proper 4PL fitting, honest labels, residuals, and a warning when an unknown falls outside the standards.

**Ladders library (2.10)**
- Search, "New ladder", and chips for DNA, protein and RNA ladders.
- Each card has a band-pattern thumbnail, the vendor, the size range and the band count. All free in ours.

**Gel / Blot annotate (2.11)**
- Projects open an image with an example gel. Their loading spinner sat for 4 seconds, so ours should show a placeholder at once.

**Notes (2.10)**
- A formatting bar above the keyboard: Aa text styles, checklist, bullets, numbered list, image, and "Done".
- Checklist items have drag handles.

**Folders everywhere (2.10)**
- Every tool's project list has a 🗀 button. New folder is a sheet with a name, an icon and a colour.

**Quick tab**
- When their quick tab has no tool set, it shows "Set a tool for quick access" with a tool picker, and the ⋮ menu has "Remove from quick-access".
- **Ours** stays "last tool used". Optionally add "Pin this tool" to ⋮.

**Settings (2.7.x)**
- An account sheet:
  - display name with a save arrow
  - "Also sign in with email": change email, set password, and a warning that the Google email will be replaced
  - sign-in method and join date
  - Sign out all devices / Sign out
  - a Danger zone with Delete account
- Also: Language (follow device), timer completion sound, "Open device settings ↗", Manage privacy ›, Send us a message ›, and footer links (Privacy policy · Terms · Contact).

**Protocols (2.10)**
- Folder-shaped cards in the protocol colour (a tab on the top-left), with steps, "3/4 done" and a progress bar.
- In edit mode the header turns the protocol colour with a small "Edit mode" label, and has a collapsible description and a Materials chip.
- Step cards have a collapse chevron and a step-number badge. "Add ▾", "+ Add Step" and "Add Group" are dashed buttons.

### UI elements

- **Dashed "add" buttons** for every add action (+ Add, Add Step, Add Group, Add plate, Add Component, Create new preset).
- **Section headings with small icons** (⚗ Components, 📊 Data points).
- **Small popovers.**
  - Unit pickers and the tool menu anchored under ⇄: a white card with a shadow and a dimmed backdrop, the tool menu scrolling with icons.
  - The colour picker is 5 preset swatches plus a rainbow "custom" swatch.
- **Pill tags** (SOLVENT, PRO, New ✦) and a red count badge on the Bin.
- **Panels.**
  - Tinted green for results, tinted amber for hints, and a 2 px ink outline on the main card.
  - Bottom sheets tinted to the tool's colour, with a grab handle, an icon and title, and ✕.
- **"Done" pill above the keyboard** to close it.
- **Bugs of theirs to avoid:**
  - bottom-bar labels cut off ("Unit Con…", "Medium…")
  - "Vehicle" breaking as "Vehicl / e" inside wells
  - the MW placeholder cut off ("e.g. 1E")

### Motion (measured at 30–40 fps)

- **Formula re-solve:**
  - The highlight pill jumps to the tapped token first (about 50–75 ms).
  - The tokens then slide to their new places while cross-fading (about 150 ms).
  - The input rows cross-fade, with the outgoing row fading and the incoming row sliding in.
  - Total is about 250 ms.
- **Bottom sheet:** the backdrop dims while the sheet slides up in about 170 ms. It overshoots slightly, then settles in about 30 ms: a soft spring, not a linear slide.
- **Mode switch:** the selected pill slides; the formula and card change as above.
- **Number keypad:** slides up with the field kept in view. Text fields use the phone keyboard plus a "Done" pill.
- **Popover menus:** too fast to catch at 40 fps (they look effectively instant). We'll use a 120 ms fade plus scale from the anchor.
- **Medium bottle:** the liquid and layer heights move to their new values when volumes change.
- **Reduced motion:** all of the above switches off under `prefers-reduced-motion`.

## Still open from 2.7.0

- **Account sheet:** display name, sign out everywhere, delete account. Deleting an account needs a Supabase Edge Function.
- **Runs:** named samples and staggered timer starts.

## 2.8.0 (from the Dec 18 mockup review): shipped

Shipped everything below except: the custom number keypad (the phone keyboard stays for now), the ⇄ tool switcher as a popover (still a bottom sheet), per-sample timers and undo in the editor and the timer colour picker. Those move to 2.8.x.

- **App icon:** logo only, no "BenchSide" wordmark in the launcher icon or adaptive icon. Regenerate with `scripts/make_icons.py`.
- **Build from the approved mockup** (Design canvas "BenchSide UI redesign"):
  - Molarity: tap-a-letter solve, formula token morph, stretchy tabs, unit picker per field, molar-mass library sheet (search, categories, presets), answer settings (decimals, show calculation), ⋮ menu with tool guide, ⇄ tool switcher, custom keypad with live answer.
  - Navigation: push/back slide with parallax, header tint + title roll, quick tab label roll.
  - Liquids: master-mix tube (pipette tip, drop, splash, idle slosh), medium bottle (pour stream, splash, swirl to mix, 1 L scale), serial rack.
  - Protocol run (sample count sheet, step pager, per-sample timers, finish dialog, completion burst), protocol editor (add-block menu, undo).
  - Timers with draining tubes and colour picker; stopwatch with laps.
  - Cell culture (flask with confluence, growth curve, split time t = Td·log2(target/now)); hemocytometer (4 corner squares, live/dead, cells/mL, viability).
- **Motion rules:** see the motion spec (selection pill stretch ~300 ms with 80 ms trailing lag; title roll; sheets/keypad overshoot; popovers grow from anchor; everything off under Reduce Motion).

## 2.8.1 (Dec 18): shipped

The app now runs the approved boards as its screens (one runtime, js/boards.js; boards in design/). Fixed the 2.8.0 gripes: one font (Figtree), one flow, glove sizes, no calculator chip row, Lab Laps-style list → preset → page for Buffers and Master mix, tools linked in protocol steps open the tool. Dark mode maps every board colour the way the app's dark theme is built. Icon: flask 70% of the icon height.

Still to draw and build (2.8.x): protocol editor and "Tools for this step" cards wired to real protocols, plate-map list, Home / protocol list / Settings as boards, custom keypad on other calculators.

## 2.8.2 build notes (batch 4)

- **Protocols** (`design/Protocols.dc.html`, built by `build_proto.py`): data model `{id, kind:'protocol', name, folder, desc, col, mats, nodes, samples, ...}` with a flat `nodes` list (groups followed by their steps). On the canvas a tool link only shows a message; the build must open the linked tool/item. Add drag-to-reorder alongside the arrows.
- **Timer** (`design/Timer.dc.html`, built by `build_timer.py`): replaces `Timers.dc.html`. The board keeps timers, the stopwatch and alarms in its own state. The build needs bridge calls the app does not have yet: rename/recolour (`updTimer` only does colour), delete, reorder, duplicate, alarms (add / on-off / delete, using the existing `alarmAt` field), and the system notification for a finished timer or a ringing alarm (`notifyAt`).
- Long-press on a step or timer card should open the same menu as its ⋮ button.
- **Wheels** (`tools/wheel.py`): every time picker is a scroll-snapping column that the board checks every 110 ms (`syncWheels`), because the runtime has no scroll events. Board roots carry `data-bs-root="<board>"` so a board only reads its own wheels. In the app the build could add a real `scroll` event to `boards.js` instead of polling.
- **Timer sound**: synthesised with WebAudio (Chime / Beep / Pulse / Silent), rings until dismissed or 60 s. The build must also fire a system notification with sound when the app is closed.
- **Cell Culture** (`design/CellCulture.dc.html`, `build_cult.py`): replaces `Culture.dc.html`. Data `{kind:'culture', type, line, td, dens, maxP, startP, seedPct, seed:{conc, vol, vessels, ticks}, tStart, tTarget, timers, passages}`. Not drawn yet (need the app): Export as PDF, Share, the calendar buttons on a running split timer. Split timers need `notifyAt`. Preset cell-line values are starting values.
- **Plate Maps** (`design/PlateMaps.dc.html`, `build_plate.py`): replaces `FlowPlate.dc.html`. Data `{kind:'plate', plates:[{name, rows, cols, wells:{A1:{t, d, col, comps}}}]}`. The Master Mix / Medium-Buffer chips in the component summary must open those tools with the component filled in.
- Canvas runtime quirk: a `display:grid` element whose text mixes words and a `{{value}}` stacks the pieces on separate lines, and flex drops the space between them; wrap such text in its own `<span>`.
- Master Mix and Medium/Buffer still say "The counts inside move back to Home" in their delete-folder dialog (one-word fix each).

## 2.8.2 build (Dec 18): ready, not pushed

- **Every approved board is a screen.** `scripts/port_boards.py` now ports Main (Molarity), Dilution, CellCount, BloodCount, MasterMix, MediumBuffer, Protocols, Timer, CellCulture, PlateMaps and Nav. The 2.8.1 boards Serial, Culture, Hemo, Timers, FlowBuffer, FlowMix, FlowPlate, Run, Editor and FlowProtoTools are no longer ported; their files stay in `design/` for reference.
- **Routes:** `cells`, `blood` (new tile), `calc-dilution` (and `calc-serial`, which opens Dilution on Serial), `calc-mix`, `calc-buffer` (tile renamed Medium / buffer), `culture`, `plates`, `protocols`, `timer`. `p-<id>`, `run-<id>` and `pl-<id>` open that item in its board. The separate Serial dilution tile is gone (it is a mode of Dilution).
- **Data (index.html, "2.8.2" block after `window.BSApp`):**
  - Items live in Store and sync: kinds `cellcount`, `bloodcount`, `mix`, `recipe`, `culture`, `protocol`, `plate`; folders in one synced `boardmeta` item per board (`meta-<Board>`). `sync.js` SYNCED_KINDS has the new kinds.
  - Protocols and plate maps from earlier versions are converted on the way in (`protoToBoard`, `plateToBoard`) and saved with the old fields too (`protoLegacy`, `plateLegacy`), so a phone still on 2.8.1 keeps showing them. A protocol edited on an older phone after this one is rebuilt from its old fields (`nodesAt`).
  - Items in a folder this phone never saw show at the top level.
  - 2.8.1 timers (Store kind `timer`) move into the Timer board once (`benchside.timersMoved`).
- **Notifications:** after every board render, `notifyPlan` works out what is counting down (Timer: running timers and alarms; Cell Culture: split timers; Protocols: running step timers) and schedules or cancels system notifications to match (`benchside.notif.<Board>`). Android asks once for notification permission the first time something is scheduled.
- **Links:** `BSApp.openTool(tool, item, create)`: a protocol link opens the tool on the named item; a plate component chip opens Master Mix or Medium / Buffer on a new item named after the component. Shell boards have `bsOpen({open} | {create})`.
- **App-only menu items:** Cell Culture ⋮ → Export as PDF, Share; Protocols ⋮ → Export as PDF (uses the old protocol PDF via `protoLegacy`).
- **Figures:** `tools/figs.py` draws the moving tube, bottle and T-flask. Liquid and cap colours use `rgb()` (helper `KC`) so dark mode keeps them true; the app's dark mode only recolours hex values.
- **Cropping:** `tools/finish.py` turns one-line "…" cuts of names and summaries into two-line wraps on every board; `tools/cropcheck.py` checks every board, tab and button result in both runtimes.
- **Icon:** `make_icons.py` redone: white mark (`floor` 0.72), launcher, adaptive foreground and PWA icons at 0.80 of the canvas (capacitor-assets insets the adaptive layers by 16.7% itself).
- `boards.js`: `props.onRender(state)` runs after every render.
- Board build scripts are in `tools/` (see `tools/README.md`).
