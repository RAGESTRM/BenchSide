# Looks

A look is the paint of the app, like a wallpaper. The app underneath never knows which one is on.

| Layer | Where | Knows about |
|---|---|---|
| The app | everything else | what is on a screen, where it sits, what a tap does |
| The parts | `js/look.js` | what counts as a card, a button, a field, a track |
| A look | one file in this folder | colours, outlines, corners and shadows for those parts |

**The one rule: a look may never move, hide, resize or add a control.** `js/look.js` refuses a look that tries, and
`tools/checks/looks_tap.py` compares every screen with the default look.

## Make one

1. Copy `soft.js`, give it a new `id` (small letters), `name` and `say`.
2. Change the values. Anything left out of `dark` is taken from `light`.
3. Add its `<script>` next to the others in `index.html`. It appears in Settings by itself.
4. Run `DOCS=docs python3 tools/checks/looks_tap.py yourid`.

| Value | Paints |
|---|---|
| `bg`, `paper` | the page and the pattern on it |
| `line` | lines that carry meaning: tables, wells, the note's edge |
| `edge`, `card`, `card-sh`, `inset` | cards: outline, fill, shadow, and a panel inside a card |
| `btn`, `btn-edge`, `btn-sh`, `press`, `press-sh` | plain buttons, and how any button moves while it is pressed |
| `main`, `main-edge`, `main-sh` | the one main button on a screen |
| `on`, `on-edge`, `on-sh`, `pour` | what is chosen, and liquid-coloured buttons |
| `field`, `field-edge` | things you type in |
| `track`, `track-sh` | the groove behind a row of choices |
| `tint-edge`, `tint-sh` | coloured tiles and chips; their colour stays |
| `dash`, `sheet`, `sheet-edge`, `sheet-sh`, `blur` | dashed boxes, sheets and menus |
| `round` | corners: 1 is as drawn, 0.5 squarer, 1.4 rounder |

The liquid colour (`--amb`, `--chosen`, `--accent`) comes from Settings > Colour, so use those names instead of an amber.
