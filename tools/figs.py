"""BenchSide's own shaded, gently moving vessel figures (tube, bottle, T-flask).

Each big figure is an SVG string with {{bindings}} the board fills in.
Motion: the vessel rocks; the liquid inside is counter-rotated so its surface
stays level, the surface sloshes a little behind the vessel, and the glass
highlight drifts as if the vessel were turning. The global reduced-motion rule
in every board already stops all of it.
"""

INK = '#16201C'

CSS = (
    '@keyframes figRock{0%,100%{transform:rotate(-2.6deg)}50%{transform:rotate(2.6deg)}}\n'
    '@keyframes figLevel{0%,100%{transform:rotate(2.6deg)}50%{transform:rotate(-2.6deg)}}\n'
    '@keyframes figWob{0%,100%{transform:rotate(-1.6deg)}50%{transform:rotate(1.6deg)}}\n'
    '@keyframes figWobL{0%,100%{transform:rotate(1.6deg)}50%{transform:rotate(-1.6deg)}}\n'
    '@keyframes figSlosh{0%,100%{transform:translateX(-3px)}50%{transform:translateX(3px)}}\n'
    '@keyframes figShine{0%,100%{transform:translateX(-2.5px)}50%{transform:translateX(2.5px)}}\n'
    '@keyframes figBob{0%,100%{transform:translateY(0) rotate(-1.8deg)}50%{transform:translateY(-3px) rotate(1.8deg)}}\n'
    '@keyframes figWave{0%{transform:translate(-14px,4px)}100%{transform:translate(14px,-4px)}}\n'
    '.figA{animation-duration:5.6s;animation-timing-function:ease-in-out;animation-iteration-count:infinite;transform-box:view-box}\n'
)


def _o(x, y):
    return 'transform-origin:%gpx %gpx' % (x, y)


def shade_defs(p):
    """Gradients shared by a figure: glass body and cylinder shading."""
    return (
        '<defs>'
        '<linearGradient id="%sGlass" x1="0" y1="0" x2="1" y2="0">'
        '<stop offset="0" stop-color="#DCE6EE"/><stop offset=".32" stop-color="#FFFFFF"/>'
        '<stop offset=".62" stop-color="#F2F6F9"/><stop offset="1" stop-color="#C9D5DF"/></linearGradient>'
        '<linearGradient id="%sShade" x1="0" y1="0" x2="1" y2="0">'
        '<stop offset="0" stop-color="#000" stop-opacity=".24"/><stop offset=".2" stop-color="#000" stop-opacity="0"/>'
        '<stop offset=".7" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".26"/></linearGradient>'
        '<linearGradient id="%sTop" x1="0" y1="0" x2="0" y2="1">'
        '<stop offset="0" stop-color="#FFF" stop-opacity=".55"/><stop offset="1" stop-color="#FFF" stop-opacity=".1"/></linearGradient>'
        '</defs>' % (p, p, p))


def tube(p='mx'):
    """Master Mix: a capped conical tube, tilted, liquid level. Binds liqY, fill, cap, tubeAria."""
    T = 'M52 38V124L71 162Q75 168 79 162L98 124V38Z'
    ridges = ''.join('M%d 19V38' % x for x in range(52, 101, 6))
    return f'''<svg width="150" height="196" viewBox="0 0 150 196" role="img" aria-label="{{{{tubeAria}}}}" style="overflow:visible">
          {shade_defs(p)}
          <clipPath id="{p}In"><path d="{T}"/></clipPath>
          <ellipse cx="75" cy="186" rx="30" ry="4.5" fill="{INK}" opacity=".10"/>
          <g transform="rotate(-10 75 100)">
            <g class="figA" style="animation-name:figRock;{_o(75, 100)}">
              <path d="{T}" fill="url(#{p}Glass)"/>
              <g clip-path="url(#{p}In)">
                <g transform="rotate(10 75 100)">
                  <g class="figA" style="animation-name:figLevel;{_o(75, 100)}">
                    <rect class="liq" x="0" y="{{{{liqY}}}}" width="150" height="200" fill="{{{{fill}}}}"/>
                    <g class="figA" style="animation-name:figSlosh;animation-delay:-.7s">
                      <ellipse class="liq" cx="75" cy="{{{{liqY}}}}" rx="40" ry="4.5" fill="rgb(255,255,255)" opacity=".42"/>
                    </g>
                  </g>
                </g>
                <rect x="40" y="30" width="70" height="150" fill="url(#{p}Shade)"/>
                <g class="figA" style="animation-name:figShine">
                  <rect x="58" y="44" width="5" height="96" rx="2.5" fill="rgb(255,255,255)" opacity=".75"/>
                  <rect x="66" y="44" width="2" height="80" rx="1" fill="rgb(255,255,255)" opacity=".55"/>
                </g>
              </g>
              <path d="M86 58h9M89 72h6M86 86h9M89 100h6M86 114h9" stroke="{INK}" stroke-width="1.5" stroke-linecap="round" opacity=".35"/>
              <path d="M52 38V124L71 162Q75 168 79 162L98 124V38" fill="none" stroke="{INK}" stroke-width="2.5" stroke-linejoin="round"/>
              <path d="M46 17V38A29 6 0 0 0 104 38V17Z" fill="{{{{cap}}}}"/>
              <path d="M46 17V38A29 6 0 0 0 104 38V17Z" fill="url(#{p}Shade)"/>
              <path d="{ridges}" stroke="{INK}" stroke-width="1.3" opacity=".22"/>
              <ellipse cx="75" cy="17" rx="29" ry="6" fill="{{{{cap}}}}"/>
              <ellipse cx="75" cy="17" rx="29" ry="6" fill="url(#{p}Top)"/>
              <path d="M46 17V38A29 6 0 0 0 104 38V17" fill="none" stroke="{INK}" stroke-width="2.5" stroke-linejoin="round"/>
              <ellipse cx="75" cy="17" rx="29" ry="6" fill="none" stroke="{INK}" stroke-width="2.5"/>
            </g>
          </g>
        </svg>'''


BOTTLE = 'M54 32V46C54 56 30 62 30 80V178A14 14 0 0 0 44 192H112A14 14 0 0 0 126 178V80C126 62 102 56 102 46V32Z'


def bottle(p='md'):
    """Medium/Buffer: a lab bottle on the bench with level component layers.
    Binds bands (y, h, col, name, ty, showLabel), cap, bottleAria."""
    ridges = ''.join('M%d 12V31' % x for x in range(56, 101, 5))
    return f'''<svg width="156" height="206" viewBox="0 0 156 206" role="img" aria-label="{{{{bottleAria}}}}" style="overflow:visible">
          {shade_defs(p)}
          <clipPath id="{p}In"><path d="{BOTTLE}"/></clipPath>
          <ellipse cx="78" cy="196" rx="52" ry="5" fill="{INK}" opacity=".10"/>
          <g class="figA" style="animation-name:figWob;{_o(78, 192)}">
            <path d="{BOTTLE}" fill="url(#{p}Glass)"/>
            <g clip-path="url(#{p}In)">
              <g class="figA" style="animation-name:figWobL;{_o(78, 192)}">
                <sc-for list="{{{{bands}}}}" as="b" hint-placeholder-count="3">
                  <rect class="liq" x="10" y="{{{{b.y}}}}" width="136" height="{{{{b.h}}}}" fill="{{{{b.col}}}}"/>
                </sc-for>
                <g class="figA" style="animation-name:figSlosh;animation-delay:-.7s">
                  <ellipse class="liq" cx="78" cy="{{{{surfY}}}}" rx="60" ry="5" fill="rgb(255,255,255)" opacity=".42"/>
                </g>
                <sc-for list="{{{{bands}}}}" as="b" hint-placeholder-count="3">
                  <sc-if value="{{{{b.showLabel}}}}" hint-placeholder-val="{{{{true}}}}">
                    <text x="78" y="{{{{b.ty}}}}" text-anchor="middle" font-size="11" font-weight="600" fill="rgb(22,32,28)" font-family="Figtree,sans-serif">{{{{b.name}}}}</text>
                  </sc-if>
                </sc-for>
              </g>
              <rect x="24" y="28" width="108" height="170" fill="url(#{p}Shade)"/>
              <g class="figA" style="animation-name:figShine">
                <rect x="35" y="84" width="5.5" height="92" rx="2.75" fill="rgb(255,255,255)" opacity=".7"/>
                <rect x="43.5" y="90" width="2" height="70" rx="1" fill="rgb(255,255,255)" opacity=".5"/>
              </g>
              <path d="M30 176A48 9 0 0 0 126 176" fill="none" stroke="{INK}" stroke-width="1.5" opacity=".18"/>
            </g>
            <path d="{BOTTLE}" fill="none" stroke="{INK}" stroke-width="2.5" stroke-linejoin="round"/>
            <path d="M51 12V31A27 5 0 0 0 105 31V12Z" fill="{{{{cap}}}}"/>
            <path d="M51 12V31A27 5 0 0 0 105 31V12Z" fill="url(#{p}Shade)"/>
            <path d="{ridges}" stroke="{INK}" stroke-width="1.3" opacity=".22"/>
            <ellipse cx="78" cy="12" rx="27" ry="5.5" fill="{{{{cap}}}}"/>
            <ellipse cx="78" cy="12" rx="27" ry="5.5" fill="url(#{p}Top)"/>
            <path d="M51 12V31A27 5 0 0 0 105 31V12" fill="none" stroke="{INK}" stroke-width="2.5" stroke-linejoin="round"/>
            <ellipse cx="78" cy="12" rx="27" ry="5.5" fill="none" stroke="{INK}" stroke-width="2.5"/>
          </g>
        </svg>'''


# ---------- T-flask: a small 3D projection, computed once ----------
EX, EZ = (0.96, -0.19), (0.40, -0.56)


def P(x, y, z, ox=60.0, oy=126.0, s=1.0):
    return (ox + s * (x * EX[0] + z * EZ[0]), oy + s * (x * EX[1] + z * EZ[1] - y))


def _poly(pts):
    return 'M' + 'L'.join('%.1f %.1f' % q for q in pts) + 'Z'


def flask_paths(ox=60.0, oy=126.0, s=1.0):
    L, W, H, M = 138, 70, 24, 9
    q = lambda x, y, z: P(x, y, z, ox, oy, s)
    A, B, C, D = q(0, 0, 0), q(L, 0, 0), q(L, 0, W), q(0, 0, W)
    A2, B2, C2, D2 = q(0, H, 0), q(L, H, 0), q(L, H, W), q(0, H, W)
    out = {}
    out['sil'] = _poly([A, B, C, C2, D2, A2])           # outline of the box as seen
    out['top'] = _poly([A2, B2, C2, D2])
    out['front'] = _poly([A, B, B2, A2])
    out['end'] = _poly([B, C, C2, B2])
    out['edges'] = 'M%.1f %.1fL%.1f %.1fL%.1f %.1fM%.1f %.1fL%.1f %.1f' % (A2 + B2 + C2 + B2 + B)
    i = 3
    out['medTop'] = _poly([q(i, M, i), q(L - i, M, i), q(L - i, M, W - i), q(i, M, W - i)])
    out['medFront'] = _poly([q(i, 1, i), q(L - i, 1, i), q(L - i, M, i), q(i, M, i)])
    out['medEnd'] = _poly([q(L - i, 1, i), q(L - i, 1, W - i), q(L - i, M, W - i), q(L - i, M, i)])
    out['inner'] = _poly([q(i, 1, i), q(L - i, 1, i), q(L - i, 1, W - i), q(L - i, H - 1, W - i), q(i, H - 1, W - i), q(i, H - 1, i)])
    # glint streaks on the top face
    g1 = [q(22, H, 10), q(70, H, 10), q(62, H, 18), q(14, H, 18)]
    g2 = [q(78, H, 10), q(92, H, 10), q(84, H, 18), q(70, H, 18)]
    out['glint'] = _poly(g1) + _poly(g2)
    # wave crests on the medium surface, drawn wider than the flask and clipped
    crest = []
    for k in range(-2, 8):
        x0 = k * 26
        crest.append('M%.1f %.1fL%.1f %.1f' % (q(x0, M, 8) + q(x0 + 10, M, W - 8)))
    out['waves'] = ''.join(crest)
    # neck and cap: a cylinder leaving the left end of the flask, angled up
    import math
    n0 = q(0, H * 0.5, W * 0.42)
    n1 = q(-24, H * 0.5 + 9, W * 0.42)
    n2 = q(-46, H * 0.5 + 17, W * 0.42)
    dx, dy = n1[0] - n0[0], n1[1] - n0[1]
    ln = math.hypot(dx, dy); ux, uy = dx / ln, dy / ln; nx, ny = -uy, ux
    r, rc = 11 * s, 13.5 * s
    ang = math.degrees(math.atan2(ny, nx))
    def quad(a, b, rr):
        return _poly([(a[0] + nx * rr, a[1] + ny * rr), (b[0] + nx * rr, b[1] + ny * rr), (b[0] - nx * rr, b[1] - ny * rr), (a[0] - nx * rr, a[1] - ny * rr)])
    out['neck'] = quad(n0, n1, r)
    out['cap'] = quad(n1, n2, rc)
    out['capEnd'] = (n2[0], n2[1], rc, rc * 0.42, ang)
    out['neckEnd'] = (n1[0], n1[1], r, r * 0.42, ang)
    rid = []
    for k in range(1, 6):
        f = k / 6.0
        a = (n1[0] + nx * rc * (2 * f - 1), n1[1] + ny * rc * (2 * f - 1))
        b = (a[0] + (n2[0] - n1[0]), a[1] + (n2[1] - n1[1]))
        rid.append('M%.1f %.1fL%.1f %.1f' % (a + b))
    out['capRidges'] = ''.join(rid)
    out['center'] = q(L / 2, H / 2, W / 2)
    out['shadow'] = (q(L / 2, 0, W / 2)[0], q(L / 2, 0, W / 2)[1] + 4 * s)
    return out


def _ell(e, extra):
    return '<ellipse cx="%.1f" cy="%.1f" rx="%.1f" ry="%.1f" transform="rotate(%.1f %.1f %.1f)" %s/>' % (e[0], e[1], e[2], e[3], e[4], e[0], e[1], extra)


def flask(p='cf', w=250, h=150, ox=60.0, oy=126.0, s=1.0, fill='{{flaskFill}}', cap='rgb(127,176,224)', aria='{{flaskAria}}', moving=True):
    f = flask_paths(ox, oy, s)
    cx, cy = f['center']
    sw = 2.6 if s >= 0.8 else 2
    anim = (lambda name, extra='': ' class="figA" style="animation-name:%s;%s"' % (name, extra)) if moving else (lambda name, extra='': '')
    role = 'role="img" aria-label="%s"' % aria if aria else 'aria-hidden="true"'
    ink = INK
    return f'''<svg width="{w}" height="{h}" viewBox="0 0 {w} {h}" {role} style="overflow:visible">
          <defs>
            <linearGradient id="{p}Glass" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="rgb(255,255,255)" stop-opacity=".95"/><stop offset=".5" stop-color="rgb(238,244,248)" stop-opacity=".7"/><stop offset="1" stop-color="rgb(207,220,230)" stop-opacity=".75"/></linearGradient>
            <linearGradient id="{p}Side" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="rgb(228,236,242)" stop-opacity=".5"/><stop offset="1" stop-color="rgb(185,200,212)" stop-opacity=".6"/></linearGradient>
            <linearGradient id="{p}Cyl" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFF" stop-opacity=".45"/><stop offset=".45" stop-color="#FFF" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".25"/></linearGradient>
            <clipPath id="{p}Med"><path d="{f['medTop']}"/></clipPath>
          </defs>
          <ellipse cx="{f['shadow'][0]:.1f}" cy="{f['shadow'][1]:.1f}" rx="{88 * s:.1f}" ry="{9 * s:.1f}" fill="{ink}" opacity=".09"/>
          <g{anim('figBob', _o(cx, cy))}>
            <path d="{f['inner']}" fill="rgb(244,247,250)"/>
            <path d="{f['medEnd']}" fill="{fill}"/><path d="{f['medEnd']}" fill="#000" opacity=".22"/>
            <path d="{f['medFront']}" fill="{fill}"/><path d="{f['medFront']}" fill="#000" opacity=".12"/>
            <path d="{f['medTop']}" fill="{fill}"/>
            <g clip-path="url(#{p}Med)"><g{anim('figWave', 'animation-direction:alternate;animation-duration:3.4s')}><path d="{f['waves']}" stroke="rgb(255,255,255)" stroke-width="{3.5 * s:.1f}" stroke-linecap="round" opacity=".22"/></g></g>
            <path d="{f['front']}" fill="url(#{p}Side)"/>
            <path d="{f['end']}" fill="url(#{p}Side)"/>
            <path d="{f['top']}" fill="url(#{p}Glass)"/>
            <g{anim('figShine')}><path d="{f['glint']}" fill="rgb(255,255,255)" opacity=".85"/></g>
            <path d="{f['edges']}" fill="none" stroke="{ink}" stroke-width="{sw * 0.6:.1f}" stroke-linejoin="round" opacity=".55"/>
            <path d="{f['sil']}" fill="none" stroke="{ink}" stroke-width="{sw}" stroke-linejoin="round"/>
            <path d="{f['neck']}" fill="rgb(233,240,245)"/><path d="{f['neck']}" fill="url(#{p}Cyl)"/>
            <path d="{f['neck']}" fill="none" stroke="{ink}" stroke-width="{sw}" stroke-linejoin="round"/>
            <path d="{f['cap']}" fill="{cap}"/><path d="{f['cap']}" fill="url(#{p}Cyl)"/>
            <path d="{f['capRidges']}" stroke="{ink}" stroke-width="{1.2 * s:.1f}" opacity=".3"/>
            <path d="{f['cap']}" fill="none" stroke="{ink}" stroke-width="{sw}" stroke-linejoin="round"/>
            {_ell(f['capEnd'], 'fill="%s" stroke="%s" stroke-width="%s"' % (cap, ink, sw))}
            {_ell(f['capEnd'], 'fill="rgb(255,255,255)" opacity=".3"')}
          </g>
        </svg>'''


def bottle_card():
    """Static small bottle for list cards. Binds it.clip, it.mini (y,h,bg), it.cap."""
    return '''<svg width="46" height="62" viewBox="0 0 156 206" aria-hidden="true">
                  <clipPath id="{{it.clip}}"><path d="%s"/></clipPath>
                  <path d="%s" fill="#F2F6F9"/>
                  <g clip-path="url(#{{it.clip}})">
                    <sc-for list="{{it.mini}}" as="m" hint-placeholder-count="3">
                      <rect x="10" y="{{m.y}}" width="136" height="{{m.h}}" fill="{{m.bg}}"/>
                    </sc-for>
                    <rect x="24" y="28" width="22" height="170" fill="#000" opacity=".12"/><rect x="112" y="28" width="20" height="170" fill="#000" opacity=".14"/>
                    <rect x="40" y="84" width="9" height="92" rx="4.5" fill="rgb(255,255,255)" opacity=".75"/>
                  </g>
                  <path d="%s" fill="none" stroke="#16201C" stroke-width="7" stroke-linejoin="round"/>
                  <path d="M51 12V31A27 5 0 0 0 105 31V12Z" fill="{{it.cap}}" stroke="#16201C" stroke-width="7" stroke-linejoin="round"/>
                  <ellipse cx="78" cy="12" rx="27" ry="5.5" fill="{{it.cap}}" stroke="#16201C" stroke-width="7"/>
                </svg>''' % (BOTTLE, BOTTLE, BOTTLE)


# ---------- Gemini bottle (22 Dec): 220x292 glass bottle with stacked, level liquid layers ----------
GB_OUT = 'M78,48 L142,48 L142,67 C142,80 186,96 186,118 L186,249 C186,267 171,278 153,278 L67,278 C49,278 34,267 34,249 L34,118 C34,96 78,80 78,67 Z'
GB_IN = 'M84,56 L136,56 L136,68 C136,81 178,96 178,116 L178,246 C178,260 166,269 151,269 L69,269 C54,269 42,260 42,246 L42,116 C42,96 84,81 84,68 Z'


def gem_bottle(p='gb', bound=True, w=196, h=266, cap='{{cap}}', collar='{{collar}}', aria='{{bottleAria}}', layers=None):
    """The Gemini Medium/Buffer bottle. bound=True fills layers from {{bands}} (see med_anim.js); otherwise `layers`
    is a list of (y, h, colour) drawn as flat bands (used for the empty list)."""
    if bound:
        liq = (
            '<sc-for list="{{bands}}" as="b" hint-placeholder-count="3">'
            '<sc-if value="{{b.isTop}}" hint-placeholder-val="{{true}}"><path d="{{b.d}}" fill="{{b.col}}" onClick="{{b.tap}}"/>'
            '<path d="{{b.edge}}" fill="none" stroke="rgb(35,35,38)" stroke-opacity=".45" stroke-width="1.2" pointer-events="none"/></sc-if>'
            '<sc-if value="{{b.flat}}" hint-placeholder-val="{{false}}"><rect x="40" y="{{b.y}}" width="140" height="{{b.h}}" fill="{{b.col}}" onClick="{{b.tap}}"/>'
            '<line x1="40" y1="{{b.y}}" x2="180" y2="{{b.y}}" stroke="rgb(35,35,38)" stroke-opacity="{{b.dop}}" stroke-width="1.1" pointer-events="none"/></sc-if>'
            '</sc-for>')
        lab = (
            '<sc-for list="{{bands}}" as="b" hint-placeholder-count="3"><sc-if value="{{b.showLabel}}" hint-placeholder-val="{{true}}">'
            '<text x="110" y="{{b.ty}}" text-anchor="middle" font-family="Figtree,sans-serif" font-size="{{b.fs}}" font-weight="700" fill="rgb(43,43,46)" opacity="{{b.lop}}" pointer-events="none">{{b.name}}</text>'
            '</sc-if></sc-for>'
            '<sc-if value="{{mixShow}}" hint-placeholder-val="{{false}}"><g opacity="{{mixOp}}"><text x="110" y="{{mixY1}}" text-anchor="middle" font-family="Figtree,sans-serif" font-size="11.5" font-weight="800" fill="rgb(35,35,38)">{{mixTitle}}</text>'
            '<text x="110" y="{{mixY2}}" text-anchor="middle" font-family="Figtree,sans-serif" font-size="9.5" font-weight="700" fill="rgb(90,90,94)">MIXED</text></g></sc-if>')
    else:
        liq = ''.join('<rect x="40" y="%s" width="140" height="%s" fill="%s"/><line x1="40" y1="%s" x2="180" y2="%s" stroke="rgb(35,35,38)" stroke-opacity=".42" stroke-width="1.1"/>' % (y, hh, c, y, y) for y, hh, c in (layers or []))
        lab = ''
    swirl = ('<sc-if value="{{swirlOn}}" hint-placeholder-val="{{false}}"><g opacity="{{swirlOp}}" fill="none" stroke="rgb(255,255,255)" stroke-linecap="round" pointer-events="none"><path d="{{sw1}}" stroke-width="5"/><path d="{{sw2}}" stroke-width="4"/></g></sc-if>' if bound else '')
    ribs = ''.join('<line x1="%s" y1="15" x2="%s" y2="34"/>' % (x, x) for x in (80, 87.5, 95, 102.5, 110, 117.5, 125, 132.5, 140))
    return f"""<svg width="{w}" height="{h}" viewBox="0 0 220 292" role="img" aria-label="{aria}" style="overflow:visible">
            <defs>
              <clipPath id="{p}In"><path d="{GB_IN}"/></clipPath>
              <linearGradient id="{p}Tint" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#E3EAF2"/><stop offset=".16" stop-color="#F5F8FC"/><stop offset=".5" stop-color="#FFFFFF"/><stop offset=".86" stop-color="#F2F6FA"/><stop offset="1" stop-color="#DCE4EE"/></linearGradient>
              <linearGradient id="{p}Cap" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="rgb(0,0,0)" stop-opacity=".06"/><stop offset=".26" stop-color="rgb(255,255,255)" stop-opacity=".22"/><stop offset=".42" stop-color="rgb(255,255,255)" stop-opacity=".05"/><stop offset="1" stop-color="rgb(0,0,0)" stop-opacity=".1"/></linearGradient>
            </defs>
            <ellipse cx="110" cy="284" rx="76" ry="5" fill="rgb(22,32,28)" opacity=".10"/>
            <path d="{GB_OUT}" fill="url(#{p}Tint)"/>
            <path d="{GB_IN}" fill="#F8FAFC"/>
            <g clip-path="url(#{p}In)">{liq}{swirl}</g>
            <g clip-path="url(#{p}In)" pointer-events="none">{lab}</g>
            <g pointer-events="none">
              <path d="M51,123 C51,107 69,96 81,82 C86,76 87,68 87,58" fill="none" stroke="rgb(255,255,255)" stroke-opacity=".72" stroke-width="6.5" stroke-linecap="round"/>
              <line x1="51" y1="126" x2="51" y2="245" stroke="rgb(255,255,255)" stroke-opacity=".68" stroke-width="6" stroke-linecap="round"/>
              <line x1="59" y1="130" x2="59" y2="236" stroke="rgb(255,255,255)" stroke-opacity=".34" stroke-width="2" stroke-linecap="round"/>
              <path d="M174,122 L174,244" fill="none" stroke="rgb(255,255,255)" stroke-opacity=".38" stroke-width="2.5" stroke-linecap="round"/>
              <path d="M44,263 C55,274 165,274 176,263" fill="none" stroke="rgb(255,255,255)" stroke-opacity=".6" stroke-width="2" stroke-linecap="round"/>
            </g>
            <path d="M77,51 Q110,54 143,51" fill="none" stroke="rgb(43,43,46)" stroke-width="1.4" opacity=".22"/>
            <path d="M78,58 Q110,61 142,58" fill="none" stroke="rgb(43,43,46)" stroke-width="1.2" opacity=".16"/>
            <path d="{GB_OUT}" fill="none" stroke="#232326" stroke-width="2.3" stroke-linejoin="round"/>
            <path d="{GB_IN}" fill="none" stroke="rgb(35,35,38)" stroke-opacity=".12" stroke-width="1.1" pointer-events="none"/>
            <rect x="72" y="10" width="76" height="32" rx="7" fill="{cap}"/>
            <rect x="72" y="10" width="76" height="32" rx="7" fill="url(#{p}Cap)"/>
            <g stroke="rgb(35,35,38)" stroke-width="1.25" stroke-linecap="round" opacity=".28">{ribs}</g>
            <rect x="72" y="10" width="76" height="32" rx="7" fill="none" stroke="#232326" stroke-width="2.3"/>
            <rect x="68" y="38" width="84" height="10" rx="4" fill="{collar}"/>
            <rect x="68" y="38" width="84" height="10" rx="4" fill="url(#{p}Cap)"/>
            <rect x="68" y="38" width="84" height="10" rx="4" fill="none" stroke="#232326" stroke-width="2.2"/>
        </svg>"""


def gem_bottle_card():
    """Small Gemini bottle for list cards. Binds it.clip, it.mini (y,h,bg), it.cap, it.collar."""
    return f"""<svg width="46" height="61" viewBox="0 0 220 292" aria-hidden="true">
                  <clipPath id="{{{{it.clip}}}}"><path d="{GB_IN}"/></clipPath>
                  <path d="{GB_OUT}" fill="#F2F6F9"/>
                  <g clip-path="url(#{{{{it.clip}}}})">
                    <sc-for list="{{{{it.mini}}}}" as="m" hint-placeholder-count="3"><rect x="40" y="{{{{m.y}}}}" width="140" height="{{{{m.h}}}}" fill="{{{{m.bg}}}}"/></sc-for>
                    <rect x="48" y="126" width="9" height="118" rx="4.5" fill="rgb(255,255,255)" opacity=".7"/>
                  </g>
                  <path d="{GB_OUT}" fill="none" stroke="#16201C" stroke-width="9" stroke-linejoin="round"/>
                  <rect x="72" y="10" width="76" height="32" rx="7" fill="{{{{it.cap}}}}" stroke="#16201C" stroke-width="9"/>
                  <rect x="68" y="38" width="84" height="10" rx="4" fill="{{{{it.collar}}}}" stroke="#16201C" stroke-width="8"/>
                </svg>"""


if __name__ == '__main__':
    import sys
    from pathlib import Path
    out = Path('/home/claude/figlab'); out.mkdir(exist_ok=True)
    data = {'{{liqY}}': '84', '{{fill}}': '#F3E6B5', '{{cap}}': '#E9C23A', '{{tubeAria}}': 'tube',
            '{{bottleAria}}': 'bottle', '{{surfY}}': '70', '{{flaskFill}}': '#E2574C', '{{flaskAria}}': 'flask'}
    def fill(sv):
        for k, v in data.items(): sv = sv.replace(k, v)
        bands = [(70, 18, '#F7D9A6', 'FBS'), (88, 14, '#F2B8C6', 'Pen/Strep'), (102, 88, '#F4C9C0', 'DMEM')]
        a, b = sv.split('<sc-for list="{{bands}}" as="b" hint-placeholder-count="3">', 1)[0], sv
        import re
        def rep(m):
            body = m.group(1)
            o = ''
            for y, hh, c, n in bands:
                t = body.replace('{{b.y}}', str(y)).replace('{{b.h}}', str(hh)).replace('{{b.col}}', c).replace('{{b.name}}', n).replace('{{b.ty}}', str(y + hh / 2 + 4))
                t = re.sub(r'<sc-if[^>]*>(.*?)</sc-if>', r'\1' if hh >= 17 else '', t, flags=re.S)
                o += t
            return o
        return re.sub(r'<sc-for list="\{\{bands\}\}"[^>]*>(.*?)</sc-for>', rep, sv, flags=re.S)
    html = '<!doctype html><style>body{margin:0;background:#F2F2F0;font-family:sans-serif}.r{display:flex;gap:30px;padding:20px;align-items:flex-end}' + CSS + '</style><div class=r>' + fill(tube()) + fill(bottle()) + fill(flask()) + flask('cs', 74, 54, 18, 48, 0.3, '#E2574C', '#7FB0E0', '', False) + '</div>'
    (out / 'lab.html').write_text(html)
    print('ok')


def _literal(svg, binds, w, h, prefix_from, prefix_to):
    for k, v in binds.items():
        svg = svg.replace('{{%s}}' % k, v)
    svg = svg.replace('id="%s' % prefix_from, 'id="%s' % prefix_to).replace('url(#%s' % prefix_from, 'url(#%s' % prefix_to)
    import re
    svg = re.sub(r'<svg width="\d+" height="\d+"', '<svg width="%d" height="%d"' % (w, h), svg, count=1)
    return svg.replace('role="img" aria-label=""', 'aria-hidden="true"')


def empty_tube(fill='rgb(246,238,216)', cap='rgb(201,154,30)'):
    """The Master Mix tube for the empty list, moving, about 2/3 full."""
    return _literal(tube('mxE'), {'tubeAria': '', 'liqY': '78', 'fill': fill, 'cap': cap}, 96, 124, 'mxE', 'mxE')


def empty_bottle(cap='rgb(140,91,181)'):
    """Empty-list bottle: two flat Gemini layers, no motion."""
    return gem_bottle('gbE', False, 92, 124, cap, 'rgb(118,74,155)', '', [(190, 79, 'rgb(191,227,240)'), (172, 18, 'rgb(244,199,184)')]).replace('role="img" aria-label=""', 'aria-hidden="true"')


def empty_flask():
    return flask('cfE', 170, 102, 41, 86, 0.68, 'rgb(226,87,76)', 'rgb(127,176,224)', '', True)


BOTTLE_CSS = (
    '@keyframes bottleShakeA{0%{transform:translate3d(0,0,0) rotate(0)}14%{transform:translate3d(-7px,-2px,0) rotate(-6deg)}28%{transform:translate3d(8px,1px,0) rotate(6.5deg)}44%{transform:translate3d(-6px,-1px,0) rotate(-4.5deg)}60%{transform:translate3d(5px,1px,0) rotate(3.5deg)}76%{transform:translate3d(-2px,0,0) rotate(-1.5deg)}100%{transform:translate3d(0,0,0) rotate(0)}}\n'
    '@keyframes bottleShakeB{0%{transform:translate3d(0,0,0) rotate(0)}14%{transform:translate3d(-7px,-2px,0) rotate(-6deg)}28%{transform:translate3d(8px,1px,0) rotate(6.5deg)}44%{transform:translate3d(-6px,-1px,0) rotate(-4.5deg)}60%{transform:translate3d(5px,1px,0) rotate(3.5deg)}76%{transform:translate3d(-2px,0,0) rotate(-1.5deg)}100%{transform:translate3d(0,0,0) rotate(0)}}\n'
    '.bwrap{width:196px;height:266px;transform-origin:50% 75%}\n'
    '.bwrap.shkA{animation:bottleShakeA .58s cubic-bezier(.36,.07,.19,.97) both}\n'
    '.bwrap.shkB{animation:bottleShakeB .58s cubic-bezier(.36,.07,.19,.97) both}\n'
)


def gem_bottle_block():
    """The bottle with its shake wrapper, the Shake-to-mix row and the overflow notice (Medium/Buffer page)."""
    return (
        '<div class="bwrap {{shakeCls}}">' + gem_bottle() + '</div>\n'
        '        <div style="display:flex;flex-wrap:wrap;gap:8px;justify-content:center;margin-top:8px">\n'
        '          <button class="press" onClick="{{doShake}}" aria-label="{{shakeAria}}" style="min-height:44px;padding:0 14px;border-radius:99px;border:2px solid #16201C;background:{{shakeBg}};font:inherit;font-size:14px;font-weight:700;color:#16201C;display:inline-flex;align-items:center;gap:8px">'
        '<span>{{shakeLabel}}</span><span style="display:inline-flex;gap:3px" aria-hidden="true"><sc-for list="{{pips}}" as="p" hint-placeholder-count="3"><span style="width:7px;height:7px;border-radius:50%;background:{{p.bg}};transform:scale({{p.sc}});transition:background .12s,transform .12s"></span></sc-for></span></button>\n'
        '          <sc-if value="{{canUnmix}}" hint-placeholder-val="{{false}}"><button class="press" onClick="{{doUnmix}}" style="min-height:44px;padding:0 14px;border-radius:99px;border:2px solid #16201C;background:#FFFFFF;font:inherit;font-size:14px;font-weight:700;color:#16201C">Separate layers</button></sc-if>\n'
        '          <sc-if value="{{needMotion}}" hint-placeholder-val="{{false}}"><button class="press" onClick="{{enableMotion}}" style="min-height:44px;padding:0 14px;border-radius:99px;border:2px solid #16201C;background:#FFFFFF;font:inherit;font-size:14px;font-weight:700;color:#16201C">Turn on shake sensor</button></sc-if>\n'
        '        </div>\n'
        '        <sc-if value="{{overflow}}" hint-placeholder-val="{{false}}"><div role="status" style="margin-top:6px;padding:6px 12px;border-radius:12px;border:2px solid #B0272F;background:#FBE7E8;color:#8E1F26;font-size:13.5px;font-weight:700;text-align:center">Component volumes exceed the final volume</div></sc-if>'
    )
