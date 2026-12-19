# Board tools

These scripts build the mockup boards in `design/*.dc.html` and check them. They were written in a
Claude workspace where the boards live in `/home/claude/design/project` and this repo in
`/home/claude/benchside`; the paths at the top of each script assume that layout.

- `build_*.py`: build one board from `shell.py` (the shared list / folders / trash shell, taken from
  `CellCount.dc.html`) and the pieces in `parts/`. `build_timer.py` builds the Timer board on its own.
- `figs.py`: the moving vessel drawings (Master Mix tube, Medium / Buffer bottle, Cell Culture flask).
- `wheel.py`: the scroll-wheel time pickers.
- `finish.py`: run after any build. Names and summaries wrap onto a second line instead of being cut.
- `shot.py` / `cshot.py`: screenshots of a board in the app's runtime / the canvas runtime.
- `cropcheck.py`, `cc_all.py`, `cc_bases.json`: find cut-off, off-screen or overlapping text in every
  board, every tab and every button's result, in both runtimes.
- `app.py`: runs the real app in `docs/` at phone size and plays scripted steps.

After changing a board: build it, run `finish.py`, copy it to `design/`, then
`python scripts/port_boards.py` to regenerate `docs/js/boards-gen.js`.
