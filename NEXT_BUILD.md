# Next build: saved, not released

Kept on the local `next` branch (not pushed). Items marked **done** are already in that branch;
the rest is the to-do for the next build, taken from the Lab Laps screen recording
(17 Dec 2026, 38 s: Molarity, Dilution, Tools, Protocol edit, Calculator, Custom equation)
and the side-by-side Molarity screenshots.

Keep BenchSide's own look while borrowing these patterns: no purple, no Lab Laps artwork.

## Done in this branch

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

## Still open from 2.7.0

- **Account sheet:** display name, sign out everywhere, delete account. Deleting an account needs a Supabase Edge Function.
- **Runs:** named samples and staggered timer starts.
