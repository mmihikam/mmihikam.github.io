# Generates js/figures.js: exploded technical drawings for each project,
# drawn as retro product spec sheets (ink lines, callouts, condensed labels).
# Run from the site folder:  python3 tools/make-figures.py js/figures.js
import math, json, sys

# Palette (blue): ink, paper and slate from the site's colors
INK = "#29353C"
TOP, LEFT, RIGHT, DARK = "#DFEBF6", "#BFD4E3", "#9DB8CA", "#768A96"
HI, MID, CHIP = "#EAF2F9", "#C6D8E5", "#44576D"
C = math.cos(math.radians(30))
NS = ' vector-effect="non-scaling-stroke"'


class Fig:
    """Isometric drawing helper. x→right-down, y→left-down, z→up."""

    def __init__(self, s=1.0, fs=19):
        self.S, self.fs, self.out, self.pts = s, fs, [], []

    # ---- projection
    def P(self, x, y, z):
        p = ((x - y) * C * self.S, ((x + y) * 0.5 - z) * self.S)
        self.pts.append(p)
        return p

    @staticmethod
    def f(ps):
        return " ".join(f"{a:.1f},{b:.1f}" for a, b in ps)

    # ---- primitives
    def poly(self, ps, fill, sw=1.5):
        self.out.append(f'<polygon points="{self.f(ps)}" fill="{fill}" stroke="{INK}" stroke-width="{sw}" stroke-linejoin="round"/>')

    def line(self, ps, sw=1.4, dash=None):
        d = f' stroke-dasharray="{dash}"' if dash else ""
        self.out.append(f'<polyline points="{self.f(ps)}" fill="none" stroke="{INK}" stroke-width="{sw}" stroke-linecap="round" stroke-linejoin="round"{d}/>')

    def ring(self, cx, cy, z, r, a0=0, a1=360, n=36):
        return [self.P(cx + r * math.cos(math.radians(a0 + (a1 - a0) * i / n)), cy + r * math.sin(math.radians(a0 + (a1 - a0) * i / n)), z) for i in range(n + 1)]

    def box(self, x0, x1, y0, y1, z0, z1, top=TOP, left=LEFT, right="url(#hatch)", sw=1.5):
        P = self.P
        self.poly([P(x0, y1, z0), P(x1, y1, z0), P(x1, y1, z1), P(x0, y1, z1)], left, sw)
        self.poly([P(x1, y0, z0), P(x1, y1, z0), P(x1, y1, z1), P(x1, y0, z1)], right, sw)
        self.poly([P(x0, y0, z1), P(x1, y0, z1), P(x1, y1, z1), P(x0, y1, z1)], top, sw)

    def tray(self, x0, x1, y0, y1, z0, z1, t=10, depth=34):
        self.box(x0, x1, y0, y1, z0, z1)
        P, zi = self.P, z1 - depth
        self.poly([P(x0 + t, y0 + t, z1), P(x1 - t, y0 + t, z1), P(x1 - t, y1 - t, z1), P(x0 + t, y1 - t, z1)], DARK)
        self.poly([P(x0 + t, y0 + t, zi), P(x1 - t, y0 + t, zi), P(x1 - t, y0 + t, z1), P(x0 + t, y0 + t, z1)], RIGHT, 1.1)
        self.poly([P(x0 + t, y0 + t, zi), P(x0 + t, y1 - t, zi), P(x0 + t, y1 - t, z1), P(x0 + t, y0 + t, z1)], LEFT, 1.1)
        self.poly([P(x0 + t, y0 + t, zi), P(x1 - t, y0 + t, zi), P(x1 - t, y1 - t, zi), P(x0 + t, y1 - t, zi)], TOP, 1.1)

    def cyl(self, cx, cy, z0, z1, r, side=LEFT, top=TOP, sw=1.5):
        front = self.ring(cx, cy, z0, r, -45, 135, 24)
        back = list(reversed(self.ring(cx, cy, z1, r, -45, 135, 24)))
        self.poly(front + back, side, sw)
        self.poly(self.ring(cx, cy, z1, r), top, sw)

    def hole(self, cx, cy, z, r, fill=DARK, sw=1.2):
        self.poly(self.ring(cx, cy, z, r, n=20), fill, sw)

    # ---- draw flat 2D content onto a horizontal plane (z) or the front face (y = y1)
    def on_top(self, z, svg):
        e, f = self.P(0, 0, z)
        a, b, c, d = C * self.S, 0.5 * self.S, -C * self.S, 0.5 * self.S
        self.out.append(f'<g transform="matrix({a:.4f} {b:.4f} {c:.4f} {d:.4f} {e:.1f} {f:.1f})">{svg}</g>')

    def on_front(self, y1, svg):
        # plane coords: u = x, v = -z
        e, f = self.P(0, y1, 0)
        self.out.append(f'<g transform="matrix({C*self.S:.4f} {0.5*self.S:.4f} 0 {self.S:.4f} {e:.1f} {f:.1f})">{svg}</g>')

    # ---- callouts
    def callout(self, anchor, text, side, dx=120, dy=0, size=None):
        size = size or self.fs
        ax, ay = self.P(*anchor)
        lx = ax + dx if side == "r" else ax - dx
        ly = ay + dy
        mid = ax + (24 if side == "r" else -24)
        self.out.append(f'<circle cx="{ax:.1f}" cy="{ay:.1f}" r="4" fill="{INK}"/>')
        self.line([(ax, ay), (mid, ay), (mid, ly), (lx, ly)], 1.8)
        self.out.append(f'<circle cx="{lx:.1f}" cy="{ly:.1f}" r="5" fill="{INK}"/>')
        tx = lx + 14 if side == "r" else lx - 14
        anchor_attr = "start" if side == "r" else "end"
        self.out.append(f'<text x="{tx:.1f}" y="{ly + 7:.1f}" font-size="{size}" font-weight="500" text-anchor="{anchor_attr}" fill="{INK}" class="fig-t">{text}</text>')
        w = len(text) * size * 0.54
        self.pts += [(tx + (w if side == "r" else -w), ly - 14), (tx, ly + 12)]

    def flat(self, svg, pts):
        """Raw 2D SVG in screen coordinates (for non-isometric drawings)."""
        self.out.append(svg)
        self.pts += pts

    def svg(self, label, pad=24):
        xs = [p[0] for p in self.pts]; ys = [p[1] for p in self.pts]
        x0, y0 = min(xs) - pad, min(ys) - pad
        w, h = max(xs) - x0 + pad, max(ys) - y0 + pad
        return (f'<svg class="fig" viewBox="{x0:.0f} {y0:.0f} {w:.0f} {h:.0f}" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="{label}">'
                f'<defs><pattern id="hatch" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(-30)">'
                f'<rect width="6" height="6" fill="{RIGHT}"/><line x1="0" y1="0" x2="0" y2="6" stroke="{INK}" stroke-width=".7" opacity=".45"/></pattern></defs>'
                + "".join(self.out) + "</svg>")


def T(x, y, s, size=10, anchor="start", weight=600, rot=0):
    r = f' transform="rotate({rot} {x} {y})"' if rot else ""
    return f'<text x="{x}" y="{y}" font-size="{size}" font-weight="{weight}" text-anchor="{anchor}" fill="{INK}" class="fig-t"{r}>{s}</text>'


def L(x1, y1, x2, y2, sw=1.2, dash=""):
    d = f' stroke-dasharray="{dash}"' if dash else ""
    return f'<line x1="{x1}" y1="{y1}" x2="{x2}" y2="{y2}" stroke="{INK}" stroke-width="{sw}"{d}{NS}/>'


def R(x, y, w, h, fill="none", sw=1.2, rx=0):
    return f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="{rx}" fill="{fill}" stroke="{INK}" stroke-width="{sw}"{NS}/>'


def Ci(cx, cy, r, fill="none", sw=1.2):
    return f'<circle cx="{cx}" cy="{cy}" r="{r}" fill="{fill}" stroke="{INK}" stroke-width="{sw}"{NS}/>'


# =============================================================== digital theremin
def theremin():
    F = Fig(1.5, fs=33)
    P = F.P
    # speaker (lowest)
    F.cyl(250, 120, -190, -168, 40)
    for r, fill in [(33, TOP), (24, LEFT), (14, TOP), (6, DARK)]:
        F.poly(F.ring(250, 120, -168, r), fill, 1.1)
    # NeoPixel strip
    F.box(10, 330, 246, 260, -90, -86, top=TOP, right=RIGHT)
    F.on_top(-86, "".join(R(18 + i * 26, 248, 10, 10, DARK) for i in range(12)))
    # breadboard
    F.box(0, 340, 0, 230, 0, 16, top=HI)
    holes = []
    for row in range(5):
        for col in range(30):
            holes.append(Ci(30 + col * 10, 60 + row * 10, 1.4, INK, 0))
            holes.append(Ci(30 + col * 10, 128 + row * 10, 1.4, INK, 0))
    rails = L(22, 18, 320, 18) + L(22, 30, 320, 30) + L(22, 200, 320, 200) + L(22, 212, 320, 212)
    rails += "".join(Ci(30 + c * 10, 24, 1.2, INK, 0) + Ci(30 + c * 10, 206, 1.2, INK, 0) for c in range(30))
    channel = R(24, 112, 300, 6, DARK, 1)
    wires = (f'<path d="M60 70 C 90 150, 140 160, 180 135" fill="none" stroke="{INK}" stroke-width="2.4"{NS}/>'
             f'<path d="M70 70 C 110 120, 200 40, 250 80" fill="none" stroke="{INK}" stroke-width="2.4"{NS}/>'
             f'<path d="M290 150 C 300 190, 240 200, 200 170" fill="none" stroke="{INK}" stroke-width="2.4"{NS}/>'
             f'<path d="M120 180 C 140 210, 260 210, 300 180" fill="none" stroke="{INK}" stroke-width="2.4"{NS}/>')
    F.on_top(16, rails + "".join(holes) + channel + wires
             + T(26, 46, "+", 12) + T(26, 226, "−", 12))
    # amplifier module + microSD socket (sit on the board)
    F.box(40, 76, 150, 186, 70, 74, top=MID, right=RIGHT)
    F.box(46, 62, 156, 170, 74, 84, top=DARK, right=RIGHT)
    F.on_top(74, T(48, 183, "AMP", 7))
    F.box(280, 312, 150, 182, 70, 76, top=TOP, right=RIGHT)
    F.on_top(76, R(286, 156, 20, 4, DARK, 1) + T(286, 176, "SD", 8))
    # microcontroller board
    F.box(90, 260, 120, 156, 110, 116, top=CHIP, right=RIGHT)
    F.on_top(116, "".join(Ci(96 + i * 7.6, 124, 1.4, TOP, 0) + Ci(96 + i * 7.6, 152, 1.4, TOP, 0) for i in range(22))
             + R(160, 130, 22, 16, TOP, 1) + R(196, 132, 12, 12, TOP, 1) + T(226, 144, "MCU", 8.5, "middle", 700).replace(INK, TOP))
    F.box(84, 94, 132, 144, 114, 120, top=TOP, right=RIGHT)      # USB-C
    # TFT screen
    F.box(150, 214, 20, 104, 220, 226, top=MID, right=RIGHT)
    F.on_top(226, R(158, 28, 48, 62, CHIP, 1) + "".join(Ci(160 + i * 6, 98, 1.2, INK, 0) for i in range(8)))
    # keypad
    F.box(230, 316, 14, 104, 220, 230, top=TOP)
    keys = "1 2 3 A 4 5 6 B 7 8 9 C * 0 # D".split()
    for i, k in enumerate(keys):
        r, c = divmod(i, 4)
        x, y = 236 + c * 20, 20 + r * 21
        F.box(x, x + 14, y, y + 15, 230, 235, top=CHIP, right=RIGHT, left=LEFT, sw=1)
    F.on_top(235, "".join(T(243 + (i % 4) * 20, 31 + (i // 4) * 21, k, 7, "middle", 700).replace(INK, TOP) for i, k in enumerate(keys)))
    # two ultrasonic sensors (hands move above them)
    for x0, y0 in [(16, 56), (16, 196)]:
        z = 330 if y0 < 100 else 170
        F.box(x0, x0 + 40, y0 - 50, y0 + 20, z, z + 5, top=MID, right=RIGHT)
        for dy in (-32, 4):
            F.cyl(x0 + 20, y0 + dy, z + 5, z + 24, 13)
            F.poly(F.ring(x0 + 20, y0 + dy, z + 24, 7), DARK, 1)
    # callouts
    F.callout((16, 46, 340), "ULTRASONIC SENSOR, PITCH", "l", 80, 0)
    F.callout((16, 190, 180), "ULTRASONIC SENSOR, VOLUME", "l", 80, 0)
    F.callout((214, 60, 223), "TFT SCREEN, NOTE + VOLUME", "r", 330, -90)
    F.callout((316, 60, 230), "4×4 KEYPAD", "r", 150, -10)
    F.callout((260, 138, 113), "MICROCONTROLLER", "r", 140, 0)
    F.callout((312, 166, 73), "MICROSD, MIDI RECORDING", "r", 90, 20)
    F.callout((40, 168, 72), "AMPLIFIER", "l", 80, 10)
    F.callout((0, 115, 8), "BREADBOARD", "l", 80, 30)
    F.callout((10, 253, -88), "NEOPIXEL LED STRIP", "l", 70, 10)
    F.callout((290, 120, -179), "SPEAKER", "r", 100, 0)
    return F.svg("Exploded drawing of the digital theremin: two ultrasonic sensors, TFT screen, keypad, microcontroller, amplifier, microSD socket, breadboard, LED strip and speaker")


# =============================================================== audio equalizer circuit
def equalizer():
    """Breadboard build from the lab: RC filters split the signal into three bands,
    each band has an LF356 gain stage with a pot, an LF356 sums them, an LM386 drives the speaker."""
    F = Fig(1.15, fs=27)
    P = F.P
    W, D, ZB = 480, 250, 14            # board size and top surface height
    RB, RM, RT = 52, 125, 198          # rows: bass, mid, treble
    Z = ZB + 150                       # height the parts float at
    CW, CD = 56, 26                    # DIP-8 size
    dash = lambda svg: svg.replace('stroke-width="1"', 'stroke-width="1" stroke-dasharray="4 3"')
    # base plate and breadboard
    F.box(-16, W + 16, -16, D + 16, -18, -4, top=CHIP, left=CHIP, right=DARK)
    F.box(0, W, 0, D, -4, ZB, top=HI)
    g = ""
    for y0 in (24, 97, 170):           # three terminal strips of 5 rows
        for r in range(5):
            g += "".join(Ci(16 + c * 12, y0 + r * 12, 1.5, INK, 0) for c in range(38))
    for y in (85, 158):                # channels
        g += R(12, y, W - 24, 6, DARK, .8)
    for y in (10, 240):                # power rails
        g += L(12, y - 3, W - 12, y - 3, .9) + L(12, y + 3, W - 12, y + 3, .9)
    def res(x, y, n=44):
        return L(x, y, x + n, y, 2) + R(x + 9, y - 6, n - 18, 12, LEFT, 1.3, 4)
    def cap(x, y):
        return R(x, y - 10, 20, 20, DARK, 1.3, 6)
    g += res(28, RB - 12) + cap(80, RB + 8)                    # low-pass R1 + C1
    g += res(28, RM - 12) + cap(80, RM + 8)                    # band-pass R3 + C3, then U6, C4, R4
    g += cap(28, RT + 8) + res(56, RT - 12)                    # high-pass C2 + R2
    g += cap(168, RM + 20)
    for y in (RB, RM, RT):
        g += res(156, y - 16)                                   # R5, R6, R7
    g += res(316, RM + 24) + cap(452, RB + 4)
    curves = ["M20 125 C 20 80, 22 52, 28 40", "M20 125 C 20 170, 22 196, 28 206",
              "M112 60 C 140 60, 150 52, 196 52", "M74 186 C 130 186, 160 198, 196 198",
              "M308 52 C 330 52, 320 116, 340 118", "M308 198 C 330 198, 320 134, 340 132",
              "M396 125 C 420 125, 420 160, 410 198", "M466 198 C 476 198, 478 140, 480 125"]
    g += "".join(f'<path d="{d}" fill="none" stroke="{INK}" stroke-width="2.4" stroke-linecap="round"{NS}/>' for d in curves)
    chips = [("LF356", 112, RM), ("LF356", 196, RB), ("LF356", 196, RM), ("LF356", 196, RT), ("LF356", 340, RM), ("LM386", 404, RT)]
    pots = [(266, RB), (266, RM), (266, RT)]
    g += "".join(dash(R(x, y - CD / 2, CW, CD, "none", 1)) for _, x, y in chips)
    g += "".join(dash(R(x, y - 18, 36, 36, "none", 1)) for x, y in pots)
    F.on_top(ZB, g)
    # parts float above the board, drawn back to front
    parts = [("chip", n, x, y) for n, x, y in chips] + [("pot", "", x, y) for x, y in pots] + [("jack", "", -6, RM), ("cap", "", 424, RB - 20)]
    parts.sort(key=lambda t: t[2] + t[3])
    for kind, name, x, y in parts:
        if kind == "chip":
            y0, y1 = y - CD / 2, y + CD / 2
            for cx, cy in [(x, y1), (x + CW, y1), (x + CW, y0)]:
                F.line([P(cx, cy, ZB), P(cx, cy, Z)], 1, "4 5")
            F.box(x, x + CW, y0, y1, Z, Z + 12, top=CHIP, sw=1.3)
            for k in range(4):
                F.line([P(x + 8 + k * 13, y1, Z + 5), P(x + 8 + k * 13, y1 + 5, Z - 4)], 1.2)
            F.on_top(Z + 12, Ci(x + 7, y0 + 7, 2.4, TOP, 0) + T(x + CW / 2, y + 4, name, 10, "middle", 700).replace(INK, TOP))
        elif kind == "pot":
            for cx, cy in [(x, y + 18), (x + 36, y + 18), (x + 36, y - 18)]:
                F.line([P(cx, cy, ZB), P(cx, cy, Z)], 1, "4 5")
            F.box(x, x + 36, y - 18, y + 18, Z, Z + 20, top=LEFT, sw=1.3)
            F.cyl(x + 18, y, Z + 20, Z + 32, 11, side=TOP, top=TOP, sw=1.2)
            F.line([P(x + 12, y - 6, Z + 32), P(x + 24, y + 6, Z + 32)], 2)
        elif kind == "jack":
            F.line([P(x + 30, y + 16, ZB), P(x + 30, y + 16, Z)], 1, "4 5")
            F.box(x, x + 36, y - 16, y + 16, Z, Z + 30, top=MID, sw=1.3)
            F.poly([P(x, y + 9 * math.cos(math.radians(a)), Z + 15 + 9 * math.sin(math.radians(a))) for a in range(0, 361, 15)], INK, 1)
        else:                                     # output capacitor C5
            F.line([P(x + 14, y + 14, ZB), P(x + 14, y + 14, Z)], 1, "4 5")
            F.cyl(x + 14, y + 14, Z, Z + 44, 14, side=MID, top=TOP, sw=1.3)
            F.poly(F.ring(x + 14, y + 14, Z + 44, 5), DARK, 1)
    # speaker below the board's front corner, with its lead
    F.line([P(W, RM, ZB), P(W + 80, RM, ZB), P(W + 80, RM, -124)], 2)
    F.cyl(W + 80, RM, -150, -124, 56)
    for r, fill in [(46, TOP), (34, LEFT), (20, TOP), (8, DARK)]:
        F.poly(F.ring(W + 80, RM, -124, r), fill, 1.1)
    # callouts
    F.callout((-6, RM + 8, Z + 15), "AUDIO IN", "l", 90, 0)
    F.callout((50, RB - 12, ZB), "LOW-PASS FILTER, BASS UNDER 320 HZ", "l", 160, 0)
    F.callout((112, RM + 13, Z + 6), "BAND-PASS FILTER, MIDS", "l", 220, 0)
    F.callout((38, RT + 8, ZB), "HIGH-PASS FILTER, TREBLE OVER 3,200 HZ", "l", 60, 0)
    F.callout((252, RB - 13, Z + 6), "LF356 GAIN STAGE FOR EACH BAND", "r", 190, -150)
    F.callout((302, RB, Z + 10), "VOLUME POT", "r", 220, -60)
    F.callout((396, RM, Z + 6), "SUMMING AMPLIFIER", "r", 150, 12)
    F.callout((460, RT, Z + 6), "LM386 POWER AMP", "r", 110, 0)
    F.callout((W + 136, RM, -137), "SPEAKER", "r", 70, 0)
    F.callout((240, D, 4), "BREADBOARD", "l", 210, 80)
    return F.svg("Exploded drawing of the audio equalizer circuit: audio input, low-pass, band-pass and high-pass filters, an LF356 gain stage and volume pot for each band, a summing amplifier, an LM386 power amplifier and a speaker, all on a breadboard")


# =============================================================== value stream map tool
def vsm():
    F = Fig(1.25, fs=30)
    P = F.P
    W, D = 360, 220
    # layer 1: the step list
    F.box(0, W, 0, D, 0, 5, top=HI, right=RIGHT)
    rows = "".join(R(20, 20 + i * 30, 320, 22, "none", 1) + R(26, 26 + i * 30, 10, 10, DARK, 1) + L(46, 31 + i * 30, 160 + (i * 37) % 90, 31 + i * 30, 2.2) for i in range(6))
    F.on_top(5, rows + T(20, 206, "WORKFLOW STEPS", 11, weight=700))
    # layer 2: the map (process boxes, wait triangles, timeline)
    F.box(0, W, 0, D, 170, 175, top=HI, right=RIGHT)
    m = ""
    for i in range(4):
        x = 20 + i * 86
        m += R(x, 40, 58, 46, "none", 1.2) + L(x, 54, x + 58, 54, 1)
        if i < 3:
            m += f'<path d="M{x + 64} 63 l 18 0 m -5 -4 l 5 4 l -5 4" fill="none" stroke="{INK}" stroke-width="1.2"{NS}/>'
            m += f'<path d="M{x + 72} 110 l 7 -12 l 7 12 z" fill="{DARK}" stroke="{INK}" stroke-width="1"{NS}/>'
    ladder = "M20 150 " + " ".join(f"h 58 v -14 h 28 v 14" for _ in range(3)) + " h 58"
    m += f'<path d="{ladder}" fill="none" stroke="{INK}" stroke-width="1.4"{NS}/>'
    F.on_top(175, m + T(20, 200, "VALUE STREAM MAP", 11, weight=700))
    # layer 3: totals
    F.box(40, W - 40, 30, D - 30, 330, 335, top=HI, right=RIGHT)
    bars = R(60, 60, 220, 16, "none", 1) + R(60, 60, 30, 16, DARK, 1) + R(60, 92, 220, 16, "none", 1) + R(60, 92, 190, 16, CHIP, 1)
    F.on_top(335, bars + T(60, 54, "WORK TIME", 9) + T(60, 86, "WAIT TIME", 9) + T(60, 150, "LEAD TIME", 11, weight=700))
    # PDF sheet
    F.box(250, 330, 120, 220, 460, 463, top=HI, right=RIGHT)
    F.on_top(463, "".join(L(262, 140 + i * 10, 318 - (i % 3) * 12, 140 + i * 10, 1) for i in range(6)) + T(262, 210, "PDF", 12, weight=700))
    F.callout((W, 80, 3), "STEPS: TASK, WAIT, DECISION, HANDOFF", "r", 110, 10)
    F.callout((W, 60, 173), "THE GENERATED MAP", "r", 110, 0)
    F.callout((W - 40, 90, 333), "LEAD, WORK + WAIT TIME", "r", 140, -20)
    F.callout((330, 170, 462), "ONE-CLICK PDF EXPORT", "r", 90, -30)
    return F.svg("Exploded drawing of the value stream map tool: the list of workflow steps, the generated map, the time totals and the PDF export")


# =============================================================== leaf bottle (front view)
def bottle():
    F = Fig(1.0)
    s = ""
    cx = 0
    # pump head
    s += f'<path d="M-46 -330 h 92 a 8 8 0 0 1 8 8 v 14 h -108 v -14 a 8 8 0 0 1 8 -8 z" fill="{TOP}" stroke="{INK}" stroke-width="1.8"/>'
    s += f'<path d="M46 -322 h 54 a 6 6 0 0 1 0 12 h -54" fill="{LEFT}" stroke="{INK}" stroke-width="1.8"/>'
    s += f'<rect x="-10" y="-308" width="20" height="40" fill="{LEFT}" stroke="{INK}" stroke-width="1.8"/>'
    # collar
    s += f'<rect x="-40" y="-236" width="80" height="34" rx="6" fill="{TOP}" stroke="{INK}" stroke-width="1.8"/>'
    s += "".join(f'<line x1="{x}" y1="-232" x2="{x}" y2="-206" stroke="{INK}" stroke-width="1.2"/>' for x in range(-32, 36, 8))
    # dip tube
    s += f'<line x1="0" y1="-196" x2="0" y2="-150" stroke="{INK}" stroke-width="5"/><line x1="0" y1="-196" x2="0" y2="-150" stroke="{TOP}" stroke-width="2"/>'
    # leaf-shaped body: a neck, then a leaf outline that narrows to a point at the bottom
    body = "M-26 -130 L-26 -110 C -120 -80, -150 40, -60 150 C -30 186, -8 200, 0 214 C 8 200, 30 186, 60 150 C 150 40, 120 -80, 26 -110 L 26 -130 Z"
    s += f'<path d="{body}" fill="{TOP}" stroke="{INK}" stroke-width="2"/>'
    s += f'<path d="M0 -100 C -6 0, -4 120, 0 200" fill="none" stroke="{INK}" stroke-width="1.4"/>'   # midrib
    for y, d in [(-40, 1), (10, 1), (60, 1), (110, 1)]:
        for sgn in (-1, 1):
            s += f'<path d="M{-2 * sgn if sgn < 0 else 2} {y} C {sgn * 30} {y - 10}, {sgn * 60} {y - 30}, {sgn * 80} {y - 60}" fill="none" stroke="{INK}" stroke-width="1" opacity=".7"/>'
    # dip tube inside the body (dashed) and product level
    s += f'<line x1="0" y1="-120" x2="0" y2="196" stroke="{INK}" stroke-width="1.2" stroke-dasharray="4 4"/>'
    s += f'<path d="M-96 70 C -40 60, 40 60, 96 70" fill="none" stroke="{INK}" stroke-width="1.2" stroke-dasharray="2 5"/>'
    # center axis
    s += f'<line x1="0" y1="-350" x2="0" y2="240" stroke="{INK}" stroke-width=".8" stroke-dasharray="10 4 2 4" opacity=".6"/>'
    F.flat(s, [(-160, -350), (160, 240)])
    for (ax, ay), text, side, lx, ly in [
        ((-46, -318), "PUMP HEAD", "l", -200, -318),
        ((40, -219), "COLLAR", "r", 200, -219),
        ((0, -170), "DIP TUBE", "l", -200, -170),
        ((-120, -10), "LEAF-SHAPED BODY", "l", -220, 20),
        ((0, 205), "TAPERED BASE, PUMP REACHES THE LAST DROP", "r", 140, 240),
        ((96, 70), "10 OZ", "r", 200, 70),
    ]:
        mid = ax + (20 if side == "r" else -20)
        F.flat(f'<circle cx="{ax}" cy="{ay}" r="4" fill="{INK}"/><polyline points="{ax},{ay} {mid},{ay} {mid},{ly} {lx},{ly}" fill="none" stroke="{INK}" stroke-width="1.8"/>'
               f'<circle cx="{lx}" cy="{ly}" r="5" fill="{INK}"/>'
               f'<text x="{lx + (14 if side == "r" else -14)}" y="{ly + 7}" font-size="19" font-weight="500" text-anchor="{"start" if side == "r" else "end"}" fill="{INK}" class="fig-t">{text}</text>',
               [(lx + (len(text) * 12.5 + 14 if side == "r" else -len(text) * 12.5 - 14), ly)])
    return F.svg("Exploded drawing of the leaf bottle: pump head, collar, dip tube and a leaf-shaped body that narrows so the pump reaches the last of the moisturizer")


# =============================================================== CAD assembly (marquee object)
def cad_part():
    """An exploded gear assembly, the kind you'd build in CAD: a spur gear meshing with a pinion,
    over a bearing housing, shaft and collar, on a dashed centerline. Graphic only, no labels."""
    F = Fig(1.25)
    P = F.P
    def outline(cx, cy, n, ro, rr, phase):
        pts, p = [], 2 * math.pi / n
        for i in range(n):
            a0 = phase + i * p
            for f, r in ((0, rr), (.25, ro), (.5, ro), (.75, rr)):
                pts.append((cx + r * math.cos(a0 + f * p), cy + r * math.sin(a0 + f * p)))
        return pts
    def prism(pts, z0, z1, top=TOP):
        """Extrude a closed outline: visible side faces back to front, then the top."""
        cx = sum(x for x, _ in pts) / len(pts); cy = sum(y for _, y in pts) / len(pts)
        sides = []
        for (x0, y0), (x1, y1) in zip(pts, pts[1:] + pts[:1]):
            nx, ny = y1 - y0, -(x1 - x0)                      # outward normal (points listed counter-clockwise)
            mx, my = (x0 + x1) / 2, (y0 + y1) / 2
            if (mx - cx) * nx + (my - cy) * ny < 0:
                nx, ny = -nx, -ny
            if nx + ny > 0:
                sides.append((mx + my, [P(x0, y0, z0), P(x1, y1, z0), P(x1, y1, z1), P(x0, y0, z1)], RIGHT if nx > ny else LEFT))
        for _, q, fill in sorted(sides):
            F.poly(q, fill, 1.1)
        F.poly([P(x, y, z1) for x, y in pts], top, 1.6)
    def holes(cx, cy, z, ring_r, r, k, start=0):
        for i in range(k):
            a = math.radians(start + 360 * i / k)
            F.hole(cx + ring_r * math.cos(a), cy + ring_r * math.sin(a), z, r, DARK, 1.1)
    def axis(cx, cy, z0, z1):
        F.line([P(cx, cy, z0), P(cx, cy, z1)], .9, "14 5 3 5")
    G, PIN = (0, 0), (0, -100)
    p24, p12 = 2 * math.pi / 24, 2 * math.pi / 12
    zg0, zg1 = 110, 130
    # pinion (behind the main gear), with its own short shaft
    axis(*PIN, zg0 - 60, zg1 + 90)
    prism(outline(*PIN, 12, 38, 28, math.pi / 2 - .375 * p12), zg0, zg1)
    F.cyl(*PIN, zg1, zg1 + 12, 15, side=LEFT, top=TOP, sw=1.3)
    F.cyl(*PIN, zg1 + 12, zg1 + 46, 7, side=MID, top=TOP, sw=1.2)
    # shaft below the bearing housing
    axis(*G, -90, 330)
    F.cyl(*G, -60, 0, 10, side=MID, top=TOP, sw=1.3)
    # bearing housing: a flange with four bolt holes and the bearing race
    F.cyl(*G, 0, 18, 50, side=LEFT, top=TOP)
    F.cyl(*G, 18, 30, 30, side=LEFT, top=TOP, sw=1.3)
    holes(*G, 18, 41, 4.5, 4, 45)
    F.poly(F.ring(*G, 30, 20), MID, 1.2)
    F.poly(F.ring(*G, 30, 11), DARK, 1.1)
    # shaft between housing and gear, the gear itself, then hub
    F.cyl(*G, 30, zg0, 10, side=MID, top=TOP, sw=1.3)
    prism(outline(*G, 24, 72, 62, -math.pi / 2 - .875 * p24), zg0, zg1)
    F.poly(F.ring(*G, zg1, 50), HI, 1)
    holes(*G, zg1, 36, 8, 6, 30)
    F.cyl(*G, zg1, zg1 + 16, 22, side=LEFT, top=TOP, sw=1.3)
    F.poly(F.ring(*G, zg1 + 16, 10), DARK, 1.1)
    F.on_top(zg1 + 16, R(-3, 7, 6, 6, DARK, 1))                  # keyway
    # shaft above the gear, then the retaining collar and the shaft end
    F.cyl(*G, zg1 + 16, 230, 10, side=MID, top=TOP, sw=1.3)
    F.cyl(*G, 230, 244, 20, side=LEFT, top=TOP, sw=1.3)
    F.poly(F.ring(*G, 244, 10), MID, 1.1)
    F.cyl(*G, 244, 290, 10, side=MID, top=TOP, sw=1.3)
    F.poly(F.ring(*G, 290, 6), TOP, 1)
    return F.svg("An exploded CAD view of a gear assembly: a spur gear meshing with a pinion, over a bearing housing with four bolt holes, a shaft and a retaining collar", pad=16)


# =============================================================== equalizer schematic (window)
def eq_schematic():
    """The lab's LTspice schematic, redrawn: filters, volume stages, summing amp, LM386 output."""
    o = []
    st = f' stroke="{INK}" stroke-width="1.8" fill="none" stroke-linecap="round" stroke-linejoin="round"'
    def w(*pts):
        o.append(f'<polyline points="{" ".join(f"{x},{y}" for x, y in pts)}"{st}/>')
    def dot(x, y):
        o.append(f'<circle cx="{x}" cy="{y}" r="3.6" fill="{INK}"/>')
    def txt(x, y, t, size=14, anchor="middle", weight=500):
        o.append(T(x, y, t, size, anchor, weight))
    def zig(n=6, amp=6):
        return n, amp
    def res_h(x0, x1, y, label="", below=True, pot=False):
        n, a = 6, 7
        L = x1 - x0 - 16
        pts = [(x0, y), (x0 + 8, y)] + [(x0 + 8 + L * (k + .5) / n, y + (a if k % 2 else -a)) for k in range(n)] + [(x1 - 8, y), (x1, y)]
        w(*pts)
        if pot:
            cx = (x0 + x1) / 2
            o.append(f'<path d="M{cx - 16} {y + 14} L {cx + 16} {y - 14} M{cx + 16} {y - 14} l -9 1 M{cx + 16} {y - 14} l -2 9"{st}/>')
        if label:
            txt((x0 + x1) / 2, y + (26 if below else -16), label, 13)
    def res_v(x, y0, y1, label="", left=False):
        n, a = 6, 7
        L = y1 - y0 - 16
        pts = [(x, y0), (x, y0 + 8)] + [(x + (a if k % 2 else -a), y0 + 8 + L * (k + .5) / n) for k in range(n)] + [(x, y1 - 8), (x, y1)]
        w(*pts)
        if label:
            txt(x + (-14 if left else 14), (y0 + y1) / 2 + 5, label, 13, "end" if left else "start")
    def cap_h(x, y, label="", below=True):
        w((x - 14, y), (x - 4, y)); w((x + 4, y), (x + 14, y))
        w((x - 4, y - 12), (x - 4, y + 12)); w((x + 4, y - 12), (x + 4, y + 12))
        if label:
            txt(x, y + (30 if below else -18), label, 13)
    def cap_v(x, y, label="", left=False):
        w((x, y - 14), (x, y - 4)); w((x, y + 4), (x, y + 14))
        w((x - 12, y - 4), (x + 12, y - 4)); w((x - 12, y + 4), (x + 12, y + 4))
        if label:
            txt(x + (-18 if left else 18), y + 5, label, 13, "end" if left else "start")
    def gnd(x, y):
        w((x, y - 6), (x, y)); w((x - 11, y), (x + 11, y)); w((x - 7, y + 5), (x + 7, y + 5)); w((x - 3, y + 10), (x + 3, y + 10))
    def amp(x, y, name, wd=64, plus_top=False):
        o.append(f'<polygon points="{x},{y - 32} {x},{y + 32} {x + wd},{y}" fill="{TOP}" stroke="{INK}" stroke-width="1.8" stroke-linejoin="round"/>')
        txt(x + 9, y - 6 if not plus_top else y + 14, "−", 15, "middle", 700)
        txt(x + 9, y + 14 if not plus_top else y - 6, "+", 15, "middle", 700)
        txt(x + wd / 2 - 6, y + 50, name, 12, "middle", 700)
    yB, yM, yT = 110, 250, 390
    # section headings and dividers
    for x0, x1, t in [(20, 372, "FILTERS"), (372, 668, "VOLUME, ONE POT PER BAND"), (668, 800, "RECOMBINE"), (800, 1050, "OUTPUT")]:
        txt((x0 + x1) / 2, 30, t, 15, "middle", 700)
    for x in (372, 668, 800):
        o.append(f'<line x1="{x}" y1="16" x2="{x}" y2="470" stroke="{INK}" stroke-width="1" stroke-dasharray="5 5" opacity=".5"/>')
    # source
    o.append(f'<circle cx="50" cy="300" r="18" fill="{TOP}" stroke="{INK}" stroke-width="1.8"/>')
    o.append(f'<path d="M40 300 q 5 -10 10 0 t 10 0"{st}/>')
    w((50, 282), (50, yM), (100, yM)); w((50, 318), (50, 336)); gnd(50, 342)
    txt(50, 378, "AUDIO IN", 13, "middle", 700)
    w((100, yB), (100, yT)); dot(100, yM)
    # bass: low-pass
    txt(120, yB - 40, "LOW-PASS, BASS", 13, "start", 700)
    w((100, yB), (120, yB)); res_h(120, 190, yB, "R1 1,047 Ω", below=False)
    w((190, yB), (380, yB)); dot(220, yB); w((220, yB), (220, yB + 16)); cap_v(220, yB + 30, "C1 470 nF"); gnd(220, yB + 56)
    # mids: low-pass, buffer, high-pass
    txt(120, yM - 54, "BAND-PASS, MIDS", 13, "start", 700)
    w((100, yM), (120, yM)); res_h(120, 190, yM, "R3 1,047 Ω", below=False)
    w((190, yM), (206, yM), (206, yM + 10), (232, yM + 10)); dot(206, yM + 10)
    w((206, yM + 10), (206, yM + 26)); cap_v(206, yM + 40, "C3 470 nF", left=True); gnd(206, yM + 66)
    amp(232, yM, "U6 LF356", 56)
    w((232, yM - 10), (222, yM - 10), (222, yM - 44), (300, yM - 44), (300, yM)); w((288, yM), (300, yM)); dot(300, yM)
    w((300, yM), (312, yM)); cap_h(326, yM, "C4 0.1 µF", below=False); w((340, yM), (380, yM))
    dot(352, yM); res_v(352, yM, yM + 62, "R4 492 Ω", left=True); gnd(352, yM + 70)
    # treble: high-pass
    txt(120, yT - 40, "HIGH-PASS, TREBLE", 13, "start", 700)
    w((100, yT), (136, yT)); cap_h(150, yT, "C2 0.1 µF", below=False); w((164, yT), (380, yT))
    dot(214, yT); res_v(214, yT, yT + 52, "R2 492 Ω"); gnd(214, yT + 60)
    # volume stages: inverting amps with a 10k pot in the feedback
    for y, rin, rf, u, rout in [(yB, "R5 24.2 kΩ", "R8 10 kΩ", "U1", "R11 33 kΩ"), (yM, "R6 27.6 kΩ", "R9 10 kΩ", "U2", "R12 33 kΩ"), (yT, "R7 24.2 kΩ", "R10 10 kΩ", "U3", "R13 25.2 kΩ")]:
        res_h(380, 450, y, rin)
        w((450, y), (480, y)); dot(464, y)
        w((464, y), (464, y - 42)); res_h(474, 544, y - 42, rf, below=False, pot=True); w((464, y - 42), (474, y - 42)); w((544, y - 42), (562, y - 42), (562, y + 10))
        amp(480, y + 10, u + " LF356")
        w((480, y + 20), (472, y + 20), (472, y + 36)); gnd(472, y + 42)
        w((544, y + 10), (580, y + 10)); dot(562, y + 10)
        res_h(580, 650, y + 10, rout)
        w((650, y + 10), (684, y + 10))
    # summing amplifier
    w((684, yB + 10), (684, yT + 10)); dot(684, yM + 10)
    w((684, yM + 10), (700, yM + 10)); dot(692, yM + 10)
    w((692, yM + 10), (692, yM - 40)); res_h(700, 770, yM - 40, "R14 10 kΩ", below=False); w((692, yM - 40), (700, yM - 40)); w((770, yM - 40), (782, yM - 40), (782, yM + 20))
    amp(700, yM + 20, "U4 LF356", 66)
    w((700, yM + 30), (692, yM + 30), (692, yM + 48)); gnd(692, yM + 54)
    w((766, yM + 20), (782, yM + 20)); dot(782, yM + 20)
    # LM386 power amp, output cap, Zobel network, speaker
    w((782, yM + 20), (812, yM + 20), (812, yM + 10), (822, yM + 10))
    amp(822, yM + 20, "U5 LM386", 66, plus_top=True)
    w((822, yM + 30), (814, yM + 30), (814, yM + 48)); gnd(814, yM + 54)
    w((888, yM + 20), (900, yM + 20)); cap_h(914, yM + 20, "C5 250 µF", below=False); w((928, yM + 20), (990, yM + 20))
    dot(950, yM + 20); w((950, yM + 20), (950, yM + 40)); cap_v(950, yM + 54, "C6 0.05 µF", left=True); res_v(950, yM + 68, yM + 120, "R15 100 Ω", left=True); gnd(950, yM + 128)
    o.append(f'<rect x="990" y="{yM + 8}" width="12" height="24" fill="{TOP}" stroke="{INK}" stroke-width="1.8"/>'
             f'<polygon points="1002,{yM + 8} 1024,{yM - 10} 1024,{yM + 50} 1002,{yM + 32}" fill="{LEFT}" stroke="{INK}" stroke-width="1.8" stroke-linejoin="round"/>')
    txt(1008, yM + 76, "SPEAKER", 13, "middle", 700)
    txt(1048, 462, "SUPPLY ±5 V, LM386 AT 10 V", 12, "end", 500)
    return (f'<svg class="fig fig--schem" viewBox="0 0 1060 476" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Schematic of the audio equalizer: low-pass, band-pass and high-pass filters, three inverting LF356 stages with 10 kilo-ohm potentiometers, an LF356 summing amplifier and an LM386 power amplifier driving a speaker">'
            + "".join(o) + "</svg>")


figs = {
    "theremin": theremin(),
    "equalizer": equalizer(),
    "vsm": vsm(),
    "bottle": bottle(),
    "cadPart": cad_part(),
    "eqSchematic": eq_schematic(),
}
js = ("/**\n * TECHNICAL DRAWINGS (generated by tools/make-figures.py; edit that, not this)\n */\nwindow.FIGURES = "
      + json.dumps(figs, indent=1) + ";\n")
open(sys.argv[1], "w").write(js)
print("ok", {k: len(v) for k, v in figs.items()})
