# Tools for working on BenchSide

- `checks/`: opens the app in a phone-sized browser and taps through it, and compares its numbers with other software.
- `parts/`: data and formulas from the boards, as separate files that the tests can load.
- `reagents/`: the shared reagent list. Edit `reagents.txt`, then run `node tools/reagents/build.mjs`.

The screens are in `design/`. After changing one, run `python scripts/port_boards.py`.
