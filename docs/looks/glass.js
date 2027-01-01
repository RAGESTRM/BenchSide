BSLook.add({
  id: "glass", name: "Glass", say: "Clear, rounded and shiny", round: 1.35,
  light: {
    bg: "#EDF1F1", line: "#BFCBC9",
    edge: "rgba(22,32,28,.09)", card: "rgba(255,255,255,.74)", "card-sh": "inset 0 1.5px 0 #FFFFFF,0 14px 30px -18px rgba(22,32,28,.35)", inset: "rgba(255,255,255,.72)",
    btn: "linear-gradient(180deg,#FFFFFF,rgba(255,255,255,.62))", "btn-edge": "rgba(22,32,28,.13)", "btn-sh": "inset 0 1.5px 1px #FFFFFF,inset 0 -8px 10px -9px rgba(22,32,28,.22),0 5px 12px -6px rgba(22,32,28,.3)", press: "scale(1.04)",
    main: "linear-gradient(180deg,color-mix(in srgb,var(--accent) 90%,#FFFFFF),var(--accent))", "main-sh": "inset 0 1.5px 1px rgba(255,255,255,.55),inset 0 -10px 12px -10px rgba(255,255,255,.35),0 10px 18px -10px var(--accent)",
    on: "linear-gradient(180deg,color-mix(in srgb,var(--chosen) 72%,#FFFFFF),var(--chosen) 60%)", pour: "linear-gradient(180deg,color-mix(in srgb,var(--amb) 72%,#FFFFFF),var(--amb) 60%)", "on-edge": "rgba(22,32,28,.14)", "on-sh": "inset 0 1.5px 1px rgba(255,255,255,.9),inset 0 -8px 10px -9px rgba(255,255,255,.8),0 4px 10px -5px rgba(22,32,28,.35)",
    field: "rgba(22,32,28,.045)", "field-edge": "rgba(22,32,28,.10)", track: "rgba(22,32,28,.05)", "track-sh": "inset 0 1px 3px rgba(22,32,28,.14)",
    "tint-edge": "rgba(22,32,28,.10)", "tint-sh": "inset 0 1.5px 1px rgba(255,255,255,.85),0 4px 10px -6px rgba(22,32,28,.35)", dash: "#93A19D",
    sheet: "rgba(248,250,250,.86)", "sheet-edge": "rgba(255,255,255,.9)", "sheet-sh": "0 -14px 44px rgba(22,32,28,.24)", blur: "blur(22px) saturate(1.5)"
  },
  dark: {
    bg: "#24282A", line: "#5C6568", edge: "rgba(255,255,255,.12)", card: "rgba(255,255,255,.075)", "card-sh": "inset 0 1px 0 rgba(255,255,255,.12)", inset: "rgba(0,0,0,.18)",
    btn: "linear-gradient(180deg,rgba(255,255,255,.15),rgba(255,255,255,.06))", "btn-edge": "rgba(255,255,255,.18)", "btn-sh": "inset 0 1.5px 1px rgba(255,255,255,.2),0 5px 12px -6px rgba(0,0,0,.6)",
    main: "linear-gradient(180deg,color-mix(in srgb,var(--accent) 88%,#FFFFFF),var(--accent))", "main-sh": "inset 0 1.5px 1px rgba(255,255,255,.6)",
    on: "linear-gradient(180deg,color-mix(in srgb,var(--chosen) 86%,#FFFFFF),var(--chosen))", "on-edge": "rgba(255,255,255,.2)", "on-sh": "inset 0 1.5px 1px rgba(255,255,255,.28)",
    field: "rgba(0,0,0,.18)", "field-edge": "rgba(255,255,255,.12)", track: "rgba(0,0,0,.24)", "track-sh": "inset 0 1px 3px rgba(0,0,0,.4)", "tint-edge": "rgba(255,255,255,.14)", "tint-sh": "inset 0 1.5px 1px rgba(255,255,255,.18)", dash: "#8A9598",
    sheet: "rgba(46,52,55,.88)", "sheet-edge": "rgba(255,255,255,.16)", "sheet-sh": "0 -14px 44px rgba(0,0,0,.55)"
  }
});
