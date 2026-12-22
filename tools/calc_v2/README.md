# Calculator (v2)

The Calculator tool is Kristen's v2 design (`orig/uploaded-v2.html`, one self-contained page) installed into the app.

- `orig/` holds the parts of that page: `engine.js`, `math.js` (equation editor), `ui.js` (screen), `v2_nofont.css`, `body.html`.
- `python3 tools/calc_v2/apply.py` installs them into `docs/js/`:
  - `calc.js` and `calc-math.js` are byte-for-byte copies;
  - `calc-ui.js` is `ui.js` plus four small host hooks (`H.layer`, `H.guide`, `modalOpen`, and the removed built-in guide card with its mascot drawing);
  - `calc-skin.js` is the stylesheet as a string for the shadow roots (`:root` becomes `:host`, the page chrome rules are dropped).
- `docs/js/calc-host.js` (hand-written) mounts the screen in an isolated shadow root and gives it its own sheet / pop-up / toast layer, so the app's CSS and the calculator's never meet.
- The guide is the app's standard tool guide: `TOOL_GUIDES.sci` in `docs/index.html`.
- `orig/uploaded-v2.html` still runs on its own and is the standalone page for further design work. After editing it, split it back into `orig/` and run `apply.py`.

**22 Dec, build 2.9:** the files in `docs/js/` have been edited directly since (calendar.js version 2; calc-ui.js, calc-host.js and the constants in calc.js). Edit them there. Running the installer in this folder would undo that.
