# Calendar source

`docs/js/calendar.js` is generated. Source pieces: `src.html` (the uploaded Gemini calendar page,
untouched), `css_final.css` (restyled to BenchSide tokens) and `gen.py` (cuts line ranges out of
`src.html`, applies exact-string patches and embeds the CSS). `gen.py` expects its inputs in
`/home/claude/calbuild/`; copy these three files there, run `python3 gen.py`, then copy
`calendar.js` to `docs/js/`. For small changes, editing `docs/js/calendar.js` directly is fine; then
mirror the change in `gen.py` so a regeneration does not undo it.

**22 Dec, build 2.9:** the files in `docs/js/` have been edited directly since (calendar.js version 2; calc-ui.js, calc-host.js and the constants in calc.js). Edit them there. Running the installer in this folder would undo that.
