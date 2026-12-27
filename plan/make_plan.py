#!/usr/bin/env python3
"""
Draws the sample electrical sheets for the website, the way a CAD set looks:
grey architectural background, black electrical work, single-line lettering.
The school, the rooms and the devices are made up.

Writes E1.01.svg (power), E1.02.svg (lighting) and plan.js (device positions).
The page shows only the top left rooms, so notes, title block and small numbers stay off (PAGE = False draws the full sheets, fire alarm too).
Run:  python3 make_plan.py      (needs: pip install Hershey-Fonts)
"""
import json, math, os
from HersheyFonts import HersheyFonts

HERE = os.path.dirname(os.path.abspath(__file__))
PAGE = True
W, H, FT = 2400, 1600, 16
BX, BY = 170, 236                      # top left corner of the building on the sheet
X = lambda ft: round(BX + ft * FT, 1)
Y = lambda ft: round(BY + ft * FT, 1)
INK, ARCH, FAINT = '#111', '#8b8b8b', '#c3c3c3'

FONTS = {}
for key, name in (('n', 'futural'), ('b', 'futuram')):
    FONTS[key] = HersheyFonts(); FONTS[key].load_default_font(name)

class Sheet:
    def __init__(self): self.o = []; self.dev = []
    def add(self, s): self.o.append(s)
    def path(self, d, c=INK, w=1.3, fill='none', extra=''): self.add(f'<path d="{d}" fill="{fill}" stroke="{c}" stroke-width="{w}"{extra}/>')
    def line(self, x1, y1, x2, y2, c=INK, w=1.3, extra=''): self.path(f'M{x1:.1f} {y1:.1f}L{x2:.1f} {y2:.1f}', c, w, extra=extra)
    def rect(self, x, y, w, h, c=INK, sw=1.3, fill='none', extra=''): self.add(f'<rect x="{x:.1f}" y="{y:.1f}" width="{w:.1f}" height="{h:.1f}" fill="{fill}" stroke="{c}" stroke-width="{sw}"{extra}/>')
    def circ(self, x, y, r, c=INK, sw=1.3, fill='none', extra=''): self.add(f'<circle cx="{x:.1f}" cy="{y:.1f}" r="{r}" fill="{fill}" stroke="{c}" stroke-width="{sw}"{extra}/>')
    def text(self, x, y, s, h=10, anchor='l', c=INK, w=None, font='n', mask=False):
        """Single-line lettering. h = capital height, y = middle of the capitals."""
        f = FONTS[font]; strokes = [list(st) for st in f.strokes_for_text(s)]
        pts = [p for st in strokes for p in st]
        if not pts: return
        cap = [p for st in f.strokes_for_text('H') for p in st]; top, bot = min(p[1] for p in cap), max(p[1] for p in cap)
        k = h / (bot - top); x0, x1 = min(p[0] for p in pts), max(p[0] for p in pts)
        dx = x - x0 * k - ((x1 - x0) * k * {'l': 0, 'm': .5, 'r': 1}[anchor]); dy = y - (top + bot) / 2 * k
        if mask: self.rect(x0 * k + dx - 2, y - h / 2 - 2, (x1 - x0) * k + 4, h + 4, 'none', 0, '#fff')
        d = ''.join('M' + 'L'.join(f'{px * k + dx:.1f} {py * k + dy:.1f}' for px, py in st) for st in strokes)
        self.path(d, c, w or round(max(.9, h * .1), 2), extra=' stroke-linecap="round" stroke-linejoin="round"')
    def para(self, x, y, lines, h=8, lead=16):
        for i, l in enumerate(lines): self.text(x, y + i * lead, l, h)
        return y + len(lines) * lead

# ------------------------------------------------------------------ the building (feet)
ROOMS = [   # number, name, x1, y1, x2, y2 (inside faces)
    ('100', 'CORRIDOR', 1, 28.25, 103, 35.75), ('101', 'CLASSROOM', 1, 1, 29.75, 27.75), ('102', 'CLASSROOM', 30.25, 1, 59.75, 27.75),
    ('103', 'ART ROOM', 60.25, 1, 85.75, 27.75), ('104', 'MAIN OFFICE', 86.25, 1, 103, 27.75), ('105', 'CLASSROOM', 1, 36.25, 29.75, 63),
    ('106', 'MEDIA CENTER', 30.25, 36.25, 63.75, 63), ('107', 'BOYS', 64.25, 36.25, 75.75, 63), ('108', 'GIRLS', 76.25, 36.25, 87.75, 63),
    ('109', 'ELEC', 88.25, 36.25, 95.75, 63), ('110', 'STORAGE', 96.25, 36.25, 103, 63)]
R = {r[0]: r for r in ROOMS}
DOORS_N = [(25, 28), (55, 58), (81, 84), (88, 91)]
DOORS_S = [(25, 28), (45, 51), (66, 69), (79, 82), (90, 93), (98, 101)]
WIN_N = [(3, 13), (17, 27), (33, 43), (47, 57), (63, 71), (75, 83), (89, 95), (97, 101)]
WIN_S = [(3, 13), (17, 27), (33, 43), (51, 61)]

def background(s):
    ext, inn = [], []
    def run(store, horiz, at, a, b, t, holes=(), ends=(0, 0)):
        cur = a
        for h1, h2 in list(holes) + [(b, b)]:
            if h1 > cur: store.append((horiz, at, cur, h1, t, 0 if cur == a and not ends[0] else 1, 0 if h1 == b and not ends[1] else 1))
            cur = h2
    run(ext, 1, .5, 0, 104, 1, WIN_N, (1, 1)); run(ext, 1, 63.5, 0, 104, 1, WIN_S, (1, 1))
    run(ext, 0, .5, 0, 64, 1, [(29, 35)], (1, 1)); run(ext, 0, 103.5, 0, 64, 1, [(29, 35)], (1, 1))
    run(inn, 1, 28, 1, 103, .5, DOORS_N); run(inn, 1, 36, 1, 103, .5, DOORS_S)
    for x in (30, 60, 86): run(inn, 0, x, 1, 28, .5)
    for x in (30, 64, 76, 88, 96): run(inn, 0, x, 36, 63, .5)
    def draw(store, inner, paint):
        for horiz, at, a, b, t, ca, cb in store:
            p, q = (a * FT + (1.4 * ca if inner else 0)), (b * FT - (1.4 * cb if inner else 0)); m = at * FT
            d = f'M{BX + p:.1f} {BY + m:.1f}H{BX + q:.1f}' if horiz else f'M{BX + m:.1f} {BY + p:.1f}V{BY + q:.1f}'
            s.path(d, paint, round(t * FT - (2.8 if inner else 0), 1))
    draw(ext, 0, '#6f6f6f'); draw(inn, 0, '#6f6f6f'); draw(inn, 1, '#fff'); draw(ext, 1, '#fff'); draw(ext, 1, 'url(#brick)')
    # windows
    for holes, y in ((WIN_N, 0), (WIN_S, 63)):
        for a, b in holes:
            for k in (0, .38, .62, 1): s.line(X(a), Y(y + k), X(b), Y(y + k), ARCH, 1)
            s.line(X((a + b) / 2), Y(y + .38), X((a + b) / 2), Y(y + .62), ARCH, 1)
    # doors: leaf and swing
    def leaf(hx, hy, wx, dy):
        r = abs(wx) * FT; s.line(X(hx), Y(hy), X(hx), Y(hy + dy), ARCH, 1.8)
        s.path(f'M{X(hx)} {Y(hy + dy)}A{r} {r} 0 0 {1 if (wx > 0) == (dy < 0) else 0} {X(hx + wx)} {Y(hy)}', ARCH, .9)
    for a, b in DOORS_N: leaf(b, 27.75, a - b, -3)
    for a, b in DOORS_S:
        if b - a > 3: leaf(a, 36.25, 3, 3); leaf(b, 36.25, -3, 3)
        else: leaf(b, 36.25, a - b, 3)
    for x, d in ((1, 1), (103, -1)):                      # exits at both ends of the corridor
        for hy, dy in ((29, 3), (35, -3)):
            s.line(X(x), Y(hy), X(x - 3 * d), Y(hy), ARCH, 1.8)
            s.path(f'M{X(x - 3 * d)} {Y(hy)}A48 48 0 0 {1 if (d > 0) == (dy < 0) else 0} {X(x)} {Y(hy + dy)}', ARCH, .9)

def furniture(s):
    def desk(x, y): s.rect(X(x), Y(y), 32, 22, FAINT, .9); s.path(f'M{X(x) + 9} {Y(y) + 26}h14v10q-7 4-14 0z', FAINT, .9)
    for n in ('101', '102', '105'):
        x0, y0 = R[n][2], R[n][3]
        for i in range(5):
            for j in range(3): desk(x0 + 4.2 + i * 4.4, y0 + 8.2 + j * 5.2)
        s.rect(X(x0 + 21), Y(y0 + 2.6), 80, 34, FAINT, .9)
    for i in range(3):
        for j in range(2):
            s.rect(X(64 + i * 7), Y(8 + j * 8), 72, 40, FAINT, .9)
            for k in (0, 1, 2): s.circ(X(64 + i * 7) + 14 + k * 22, Y(8 + j * 8) - 9, 6, FAINT, .9); s.circ(X(64 + i * 7) + 14 + k * 22, Y(8 + j * 8) + 49, 6, FAINT, .9)
    s.rect(X(60.25), Y(22), 32, 88, FAINT, .9); s.rect(X(60.6), Y(23), 20, 24, FAINT, .9)       # art room sink
    for x, y in ((90, 6), (97, 6), (90, 14), (97, 14)): s.rect(X(x), Y(y), 72, 34, FAINT, .9); s.circ(X(x) + 36, Y(y) + 46, 8, FAINT, .9)
    for x, y in ((37, 45), (47, 45), (57, 45), (37, 54), (47, 54), (57, 54)):
        s.circ(X(x), Y(y), 28, FAINT, .9)
        for a in range(4): s.circ(X(x) + 40 * math.cos(a * math.pi / 2 + .78), Y(y) + 40 * math.sin(a * math.pi / 2 + .78), 7, FAINT, .9)
    for x0 in (64.25, 76.25):                                                                  # toilet stalls and sinks
        for i in range(3):
            y = 46 + i * 5.4
            s.line(X(x0), Y(y), X(x0 + 5.2), Y(y), ARCH, 1.4); s.path(f'M{X(x0) + 2} {Y(y + 1.7)}h10v28h-10zM{X(x0) + 12} {Y(y + 1.9)}q26 0 26 11t-26 11z', ARCH, .9)
        s.line(X(x0 + 5.2), Y(46), X(x0 + 5.2), Y(62), ARCH, 1.4, ' stroke-dasharray="48 38"')
        for i in range(3): s.add(f'<ellipse cx="{X(x0 + 10.4):.1f}" cy="{Y(47 + i * 3.6):.1f}" rx="13" ry="16" fill="none" stroke="{ARCH}" stroke-width=".9"/>')
        s.rect(X(x0 + 9.4), Y(45), 34, 180, ARCH, .9)
    for y in (39, 44, 49, 54): s.rect(X(101), Y(y), 30, 72, FAINT, .9)

def names(s, spots):
    for n, nm, *_ in ROOMS:
        x, y = spots[n]; s.text(X(x), Y(y), nm, 11, 'm', '#444', 1.2, mask=True); w = 46
        s.rect(X(x) - w / 2, Y(y) + 11, w, 19, '#444', 1.1, '#fff'); s.text(X(x), Y(y) + 20.5, n, 10.5, 'm', '#444', 1.2)

def frame(s, no, title, notes, legend, keyed):
    s.rect(24, 24, W - 48, H - 48, INK, 5); s.rect(38, 38, W - 76, H - 76, INK, 1.2)
    # column grid and dimensions
    gx = [('1', 0), ('2', 30), ('3', 60), ('4', 86), ('5', 104)]; gy = [('A', 0), ('B', 28), ('C', 36), ('D', 64)]
    dash = ' stroke-dasharray="26 6 5 6"'
    for t, x in gx: s.line(X(x), 118, X(x), Y(64) + 16, FAINT, .9, dash); s.circ(X(x), 98, 19, INK, 1.3, '#fff'); s.text(X(x), 98, t, 14, 'm')
    for t, y in gy: s.line(104, Y(y), X(104) + 16, Y(y), FAINT, .9, dash); s.circ(84, Y(y), 19, INK, 1.3, '#fff'); s.text(84, Y(y), t, 14, 'm')
    def dim(a, b, at, horiz):
        lab = f"{b - a}'-0\""
        if horiz:
            s.line(X(a), at, X(b), at, INK, .8); s.text((X(a) + X(b)) / 2, at - 10, lab, 9, 'm')
            for v in (a, b): s.line(X(v) - 5, at + 5, X(v) + 5, at - 5, INK, 1.8)
        else:
            s.line(at, Y(a), at, Y(b), INK, .8); s.text(at - 5, (Y(a) + Y(b)) / 2, lab, 9, 'r', mask=True)
            for v in (a, b): s.line(at - 5, Y(v) + 5, at + 5, Y(v) - 5, INK, 1.8)
    for (_, a), (_, b) in zip(gx, gx[1:]): dim(a, b, 208, 1)
    dim(0, 104, 168, 1)
    for (_, a), (_, b) in zip(gy, gy[1:]): dim(a, b, 152, 0)
    # drawing title with scale bar
    y = Y(64) + 62
    s.circ(196, y, 25, INK, 1.6); s.line(171, y, 221, y, INK, 1.2); s.text(196, y - 11, '1', 13, 'm'); s.text(196, y + 11, no, 7.5, 'm')
    s.text(236, y - 13, title, 17, font='b', w=1.7); s.line(221, y, 700, y, INK, 2.6); s.text(236, y + 14, 'SCALE: 1/8" = 1\'-0"', 9)
    for i in range(4): s.rect(470 + i * 32, y + 10, 32, 7, INK, 1, INK if i % 2 == 0 else '#fff')
    for i, t in ((0, '0'), (2, "4'"), (4, "8'")): s.text(470 + i * 32, y + 27, t, 7.5, 'm')
    # keyed notes, legend, general notes
    y0 = y + 62; s.text(171, y0, 'KEYED NOTES', 11, font='b', w=1.3); s.line(171, y0 + 13, 640, y0 + 13, INK, 1.2)
    for i, t in enumerate(keyed): keynote(s, 184, y0 + 33 + i * 26, i + 1); s.text(206, y0 + 33 + i * 26, t, 8)
    s.text(720, y - 13, 'SYMBOLS', 11, font='b', w=1.3); s.line(720, y, 1270, y, INK, 1.2)
    for i, (fn, t) in enumerate(legend):
        cx, cy = 742 + (i // 5) * 285, y + 26 + (i % 5) * 34; fn(s, cx, cy); s.text(cx + 34, cy, t, 8)
    s.text(1340, y - 13, 'GENERAL NOTES', 11, font='b', w=1.3); s.line(1340, y, 1940, y, INK, 1.2); s.para(1340, y + 22, notes, 8, 17.5)
    # north arrow
    s.circ(1990, 150, 30, INK, 1.4); s.path('M1990 122L2001 172L1990 160L1979 172Z', INK, 1.2, INK); s.text(1990, 104, 'N', 14, 'm', font='b', w=1.5)
    # title block
    x = 2070; s.line(x, 38, x, H - 38, INK, 2.4); m = (x + W - 38) / 2
    def cell(y, c=1.6): s.line(x, y, W - 38, y, INK, c)
    s.text(m, 84, 'WESTFIELD', 21, 'm', font='b', w=2); s.text(m, 116, 'ELEMENTARY SCHOOL', 13, 'm', font='b', w=1.4); s.text(m, 142, 'CLASSROOM WING ADDITION', 9, 'm'); cell(176)
    s.text(x + 14, 196, 'CONSULTANTS', 7);
    for i, (a, b) in enumerate((('ARCHITECT', 'SAMPLE ARCHITECTS'), ('MEP ENGINEER', 'SAMPLE ENGINEERING'), ('FIRE PROTECTION', 'SAMPLE ENGINEERING'))): s.text(x + 14, 222 + i * 44, a, 6.5, c='#555'); s.text(x + 14, 239 + i * 44, b, 9)
    cell(366); s.text(x + 14, 386, 'KEY PLAN', 7)
    s.path(f'M{x + 40} 414h90v44h72v46h-162z', INK, 1.2, 'url(#key)'); s.path(f'M{x + 130} 414h72v44h-72z', INK, 1.2); s.text(x + 166, 436, 'EXISTING', 6, 'm'); cell(536)
    s.text(x + 14, 556, 'SEAL', 7); s.circ(m, 650, 66, '#999', 1.2, extra=' stroke-dasharray="7 5"'); s.text(m, 638, 'SAMPLE DRAWING', 9, 'm'); s.text(m, 660, 'NOT FOR CONSTRUCTION', 5.6, 'm'); cell(744)
    s.text(x + 14, 764, 'REVISIONS', 7); cell(780, 1)
    for i, (a, b, c) in enumerate((('NO.', 'DESCRIPTION', 'DATE'), ('3', 'ADDENDUM 2', '11/20/26'), ('2', 'ADDENDUM 1', '11/06/26'), ('1', 'ISSUED FOR BID', '10/16/26'), ('', '', ''), ('', '', ''))):
        yy = 794 + i * 28; s.text(x + 22, yy, a, 7, 'm') if a else 0; s.text(x + 48, yy, b, 7.5) if b else 0; s.text(W - 50, yy, c, 7.5, 'r') if c else 0; cell(yy + 14, .8)
    s.line(x + 38, 780, x + 38, 948, INK, .8); s.line(W - 118, 780, W - 118, 948, INK, .8)
    cell(1180); s.para(x + 14, 1202, ['PROJECT NO.    26-114', 'DRAWN BY       SAMPLE', 'CHECKED BY     SAMPLE', 'DATE           10/16/26', 'SCALE          AS NOTED'], 8, 21); cell(1310)
    s.text(x + 14, 1330, 'SHEET TITLE', 7)
    for i, t in enumerate(('FIRST FLOOR', title.replace('FIRST FLOOR ', ''))): s.text(x + 14, 1362 + i * 28, t, 14, font='b', w=1.5)
    cell(1424); s.text(x + 14, 1444, 'SHEET NO.', 7); s.text(m, 1502, no, 50, 'm', font='b', w=5)

def keynote(s, x, y, n):
    s.path('M' + 'L'.join(f'{x + 10.5 * math.cos(a * math.pi / 3):.1f} {y + 10.5 * math.sin(a * math.pi / 3):.1f}' for a in range(6)) + 'Z', INK, 1.1, '#fff'); s.text(x, y, str(n), 7.5, 'm')

# ------------------------------------------------------------------ symbols
def rec(s, x, y, side='N', quad=False):
    s.circ(x, y, 7, INK, 1.5, '#fff'); a = {'N': (0, -1), 'S': (0, 1), 'W': (-1, 0), 'E': (1, 0)}[side]; p = (a[1], a[0])
    for k in (-2.6, 2.6): s.line(x + p[0] * k - a[0] * 11, y + p[1] * k - a[1] * 11, x + p[0] * k + a[0] * 11, y + p[1] * k + a[1] * 11, INK, 1.4)
    if quad:
        for k in (-2.6, 2.6): s.line(x + a[0] * k - p[0] * 11, y + a[1] * k - p[1] * 11, x + a[0] * k + p[0] * 11, y + a[1] * k + p[1] * 11, INK, 1.4)
def box(s, x, y, t, r=8): s.rect(x - r, y - r, 2 * r, 2 * r, INK, 1.4, '#fff'); s.text(x, y, t, r, 'm')
def bub(s, x, y, t, r=9): s.circ(x, y, r, INK, 1.4, '#fff'); s.text(x, y, t, r * .95 if len(t) < 2 else r * .7, 'm')
def disc(s, x, y): s.rect(x - 9, y - 7, 18, 14, INK, 1.4, '#fff'); s.path(f'M{x - 9} {y + 7}L{x + 9} {y - 7}V{y + 7}Z', INK, 1.2, INK)
def panel(s, x, y): s.rect(x - 5, y - 20, 10, 40, INK, 1.4, INK)
def trof(s, x, y, em=False, turn=False):
    w, h = (32, 64) if turn else (64, 32)
    s.rect(x - w / 2, y - h / 2, w, h, INK, 1.5, '#fff'); s.path(f'M{x - w / 2} {y - h / 2}l{w} {h}M{x - w / 2} {y + h / 2}l{w} {-h}', INK, .8)
    if em: s.path(f'M{x - w / 2} {y - h / 2}h{w}l{-w} {h}z', INK, .8, '#111')
def strip(s, x, y, em=False): s.rect(x - 32, y - 7, 64, 14, INK, 1.5, INK if em else '#fff'); s.line(x - 32, y, x + 32, y, INK if not em else '#fff', .8)
def down(s, x, y): s.circ(x, y, 9, INK, 1.5, '#fff'); s.circ(x, y, 5, INK, 1)
def exitl(s, x, y): s.circ(x, y, 9, INK, 1.4, '#fff'); s.path(f'M{x} {y}L{x - 6.4} {y - 6.4}A9 9 0 0 1 {x + 6.4} {y - 6.4}ZM{x} {y}L{x - 6.4} {y + 6.4}A9 9 0 0 0 {x + 6.4} {y + 6.4}Z', INK, .8, INK)
def sw(s, x, y, sub=''): s.text(x, y, 'S', 14, 'm', w=1.6); s.text(x + 9, y + 6, sub, 6.5) if sub else 0
def horn(s, x, y): s.rect(x - 9, y - 9, 18, 18, INK, 1.4, '#fff'); s.path(f'M{x - 9} {y + 9}L{x} {y - 9}L{x + 9} {y + 9}', INK, 1.1); s.text(x, y + 3, 'F', 6.5, 'm')
def facp(s, x, y): s.rect(x - 24, y - 11, 48, 22, INK, 1.8, '#fff'); s.text(x, y, 'FACP', 8.5, 'm')

def wire(s, pts, bulge=.16, extra='', c=INK, trim=10):
    """Circuit arcs from device to device."""
    for i, ((x1, y1), (x2, y2)) in enumerate(zip(pts, pts[1:])):
        d = math.hypot(x2 - x1, y2 - y1) or 1; ux, uy = (x2 - x1) / d, (y2 - y1) / d; b = min(d * bulge, 46) * (1 if i % 2 == 0 or extra else 1)
        ax, ay, bx, by = x1 + ux * trim, y1 + uy * trim, x2 - ux * trim, y2 - uy * trim
        s.path(f'M{ax:.1f} {ay:.1f}Q{(x1 + x2) / 2 - uy * b:.1f} {(y1 + y2) / 2 + ux * b:.1f} {bx:.1f} {by:.1f}', c, 1.15, extra=extra)
def home(s, x, y, dx, dy, label, ticks=3, trim=10):
    """Home run: arrow toward the panel, with conductor ticks and circuit numbers."""
    d = math.hypot(dx, dy); ux, uy = dx / d, dy / d; ex, ey = x + dx, y + dy
    s.path(f'M{x + ux * trim:.1f} {y + uy * trim:.1f}L{ex:.1f} {ey:.1f}', INK, 1.15)
    s.path(f'M{ex:.1f} {ey:.1f}L{ex - ux * 13 - uy * 4.5:.1f} {ey - uy * 13 + ux * 4.5:.1f}L{ex - ux * 13 + uy * 4.5:.1f} {ey - uy * 13 - ux * 4.5:.1f}Z', INK, .8, INK)
    for i in range(ticks):
        k = .42 + i * .09; tx, ty = x + dx * k, y + dy * k; l = 7 if i else 4.5; s.line(tx - uy * l, ty + ux * l, tx + uy * l, ty - ux * l, INK, 1.1)
    if abs(dx) > abs(dy): s.text(ex + (6 if dx > 0 else -6), ey, label, 8, 'l' if dx > 0 else 'r', mask=True)
    else: s.text(ex, ey + (11 if dy > 0 else -11), label, 8, 'm', mask=True)

def put(s, kind, room, x, y): s.dev.append((kind, room, round(x), round(y)))

# ------------------------------------------------------------------ E1.01 power
def power(s):
    I = .72                                                                                   # distance from the wall face
    def r_(kind, room, x, y, side, ckt, note=''):
        px, py = X(x), Y(y); rec(s, px, py, side, kind == 'quad'); put(s, kind, room, px, py)
        off = {'N': (11, 13), 'S': (11, -13), 'W': (13, -12), 'E': (-13, -12)}[side]; 
        if not PAGE: s.text(px + off[0], py + off[1], ckt, 7, 'r' if side == 'E' else 'l')
        if note and not PAGE: s.text(px + (-11 if side in 'NS' else off[0]), py + (off[1] if side in 'NS' else 13), note, 6.5, 'r' if side in 'NSE' else 'l')
        return px, py
    def classroom(n, c, flip):
        _, _, x1, y1, x2, y2 = R[n]; t = 'S' if flip else 'N'; yw = y2 - I if flip else y1 + I; yd = y1 + I if flip else y2 - I; d = 'N' if flip else 'S'
        ya, yb = (y2 - 6.5, y2 - 17) if flip else (y1 + 6.5, y1 + 17)
        a = [r_('dup', n, x1 + I, yb, 'W', str(c)), r_('dup', n, x1 + I, ya, 'W', str(c)), r_('dup', n, x1 + 7, yw, t, str(c)), r_('quad', n, x1 + 14.2, yw, t, str(c + 2), '+18"'), r_('dup', n, x1 + 21.4, yw, t, str(c + 2)),
             r_('dup', n, x2 - I, ya, 'E', str(c + 2)), r_('dup', n, x2 - I, yb, 'E', str(c + 2))]
        wire(s, a, .13 if not flip else -.13); b = r_('dup', n, x1 + 6, yd, d, str(c)); wire(s, [a[0], b], -.16 if not flip else .16)
        home(s, *b, 66, -54 if d == 'S' else 54, f'LP1-{c},{c + 2}')
        jx, jy = X((x1 + x2) / 2), Y(y1 + (18.6 if flip else 7)); box(s, jx, jy, 'J'); put(s, 'jbox', n, jx, jy); None if PAGE else keynote(s, jx - 26, jy, 1); home(s, jx, jy, 86, 0, f'LP1-{c + 4}', 2)
    classroom('101', 1, False); classroom('102', 7, False); classroom('105', 13, True)
    # art room
    n = '103'; a = [r_('gfi', n, 60.25 + I, 19.5, 'W', '19', 'GFI'), r_('dup', n, 60.25 + I, 11, 'W', '19'), r_('dup', n, 67, 1 + I, 'N', '19'), r_('quad', n, 73, 1 + I, 'N', '21'), r_('dup', n, 79, 1 + I, 'N', '21'), r_('dup', n, 85.75 - I, 7, 'E', '21'), r_('dup', n, 85.75 - I, 17, 'E', '21')]
    wire(s, a, .13); home(s, *a[-1], -76, 62, 'LP1-19,21')
    k = r_('dup', n, 66.6, 27.75 - I, 'S', '23', 'KILN'); keynote(s, k[0] + 36, k[1] - 4, 2); home(s, *k, 78, -46, 'LP1-23,25', 4)
    # office
    n = '104'; a = [r_('dup', n, 86.25 + I, 17, 'W', '27'), r_('dup', n, 86.25 + I, 7, 'W', '27'), r_('quad', n, 92, 1 + I, 'N', '27'), r_('quad', n, 99, 1 + I, 'N', '29'), r_('dup', n, 103 - I, 9, 'E', '29'), r_('quad', n, 103 - I, 18, 'E', '29')]
    wire(s, a, .13); b = r_('dup', n, 97, 27.75 - I, 'S', '29'); wire(s, [a[-1], b], .16); home(s, *b, -70, -46, 'LP1-27,29')
    # media center
    n = '106'; a = [r_('dup', n, 30.25 + I, 43, 'W', '31'), r_('dup', n, 30.25 + I, 55, 'W', '31'), r_('dup', n, 38, 63 - I, 'S', '31'), r_('quad', n, 47, 63 - I, 'S', '33'), r_('dup', n, 56, 63 - I, 'S', '33'), r_('dup', n, 63.75 - I, 55, 'E', '33'), r_('dup', n, 63.75 - I, 43, 'E', '33')]
    wire(s, a, .16 * -1); home(s, *a[-1], -78, -50, 'LP1-31,33')
    f = []
    for x, y in ((42, 45), (52, 45), (42, 54), (52, 54)): px, py = X(x), Y(y); box(s, px, py, 'FB'); put(s, 'jbox', n, px, py); s.text(px + 12, py - 12, '35', 7); f.append((px, py))
    wire(s, [f[2], f[0], f[1], f[3]], .1); keynote(s, f[0][0] - 24, f[0][1] - 6, 3); home(s, *f[0], -36, -78, 'LP1-35', 2)
    # restrooms
    for n, x2, c in (('107', 75.75, '37'), ('108', 87.75, '39')):
        g = r_('gfi', n, x2 - I, 44, 'E', c, 'GFI'); q = r_('gfi', n, x2 - I, 58.6, 'E', c, 'GFI'); wire(s, [g, q], .1); home(s, *g, -60, 4, 'LP1-' + c, 2)
        ex, ey = X(x2 - 7), Y(60.6); bub(s, ex, ey, 'EF'); put(s, 'equip', n, ex, ey); dx, dy = ex + 38, ey; disc(s, dx, dy); put(s, 'equip', n, dx, dy); wire(s, [(ex, ey), (dx, dy)], 0)
    # electrical room
    n = '109'
    for i, t in enumerate(('LP-1', 'LP-2', 'EM-1')): px, py = X(88.75), Y(41 + i * 4.4) + 26; panel(s, px, py); put(s, 'equip', n, px, py); s.text(px + 13, py, t, 8.5)
    tx, ty = X(94.2), Y(56.5); s.rect(tx - 18, ty - 18, 36, 36, INK, 1.6, '#fff'); s.text(tx, ty - 4, 'T-1', 8.5, 'm'); s.text(tx, ty + 9, '45KVA', 5.5, 'm'); put(s, 'equip', n, tx, ty); keynote(s, tx - 34, ty, 4)
    dsx, dsy = X(94.8), Y(51); disc(s, dsx, dsy); put(s, 'equip', n, dsx, dsy); wire(s, [(dsx, dsy), (tx, ty)], .1)
    r_('dup', n, 92, 63 - I, 'S', '41')
    a = [r_('dup', '110', 96.25 + I, 43, 'W', '41'), r_('dup', '110', 99.6, 63 - I, 'S', '41')]; wire(s, a, -.08); home(s, *a[0], 34, 56, 'LP1-41', 2)
    # corridor
    c = [r_('dup', '100', x, 28.25 + I, 'N', '43') for x in (11, 34, 63, 93.5)]; wire(s, c, .05); home(s, *c[-1], 74, 34, 'LP1-43', 2)
    names(s, {'100': (52, 31.2), '101': (19.6, 23.4), '102': (49, 23.4), '103': (73, 21.4), '104': (95.6, 21.8), '105': (15.4, 58.2), '106': (47, 49.3), '107': (70, 40.6), '108': (82, 40.6), '109': (92, 48), '110': (98.7, 53)})

# ------------------------------------------------------------------ E1.02 lighting
def lighting(s):
    for n in ('101', '102', '103', '104', '105', '106'):                                      # ceiling grid
        _, _, x1, y1, x2, y2 = R[n]; d = ''.join(f'M{X(x1 + i)} {Y(y1)}V{Y(y2)}' for i in range(2, int(x2 - x1) + 1, 2)) + ''.join(f'M{X(x1)} {Y(y1 + i)}H{X(x2)}' for i in range(2, int(y2 - y1) + 1, 2)); s.path(d, '#dcdcdc', .8)
    def fix(room, x, y, tag, em=False, kind='trof'):
        px, py = X(x), Y(y)
        if kind == 'trof': trof(s, px, py, em); s.text(px + 36, py - 9, tag, 7.5); put(s, 'em' if em else 'light', room, px, py)
        elif kind == 'strip': strip(s, px, py, em); s.text(px + 36, py - 9, tag, 7.5); put(s, 'em' if em else 'light', room, px, py)
        else: down(s, px, py); s.text(px + 12, py - 9, tag, 7.5); put(s, 'light', room, px, py)
        return px, py
    def ctl(room, x, y, sub): px, py = X(x), Y(y); sw(s, px, py, sub); put(s, 'sw', room, px, py); return px, py
    def occ(room, x, y): px, py = X(x), Y(y); bub(s, px, py, 'OS'); put(s, 'sw', room, px, py); return px, py
    def classroom(n, c, flip):
        x0, y0 = R[n][2], R[n][3]; ys = (8, 14, 20) if flip else (5, 11, 17); g = [[fix(n, x0 + 5 + i * 9, y0 + yy, 'AE' if (i, j) == (2, 1) else 'A', (i, j) == (2, 1)) for i in range(3)] for j, yy in enumerate(ys)]
        for row in g: wire(s, row, 0, trim=33)
        for j in range(2): wire(s, [g[j][0], g[j + 1][0]], .22, trim=17)
        o = occ(n, x0 + 9.5, y0 + (ys[0] + ys[1]) / 2); d = ctl(n, x0 + 22.2, y0 + (1.2 if flip else 25.4), 'D'); d2 = ctl(n, x0 + 20.4, y0 + (1.2 if flip else 25.4), '3')
        near = g[0 if flip else 2][2]; wire(s, [near, d], .2, trim=17); wire(s, [o, g[0][0]], .1, ' stroke-dasharray="5 4"', trim=14); home(s, *(g[2][0] if flip else g[0][0]), -22, 44 if flip else -40, f'LP2-{c}', 3, 18)
    classroom('101', 1, False); classroom('102', 3, False); classroom('105', 5, True)
    g = [[fix('103', 65 + i * 8, 6 + j * 7, 'AE' if (i, j) == (1, 1) else 'A', (i, j) == (1, 1)) for i in range(3)] for j in range(3)]
    for row in g: wire(s, row, 0, trim=33)
    for j in range(2): wire(s, [g[j][0], g[j + 1][0]], .22, trim=17)
    d = ctl('103', 79.6, 26.6, 'D'); wire(s, [g[2][2], d], .15, trim=17); occ('103', 69, 9.5); home(s, *g[2][0], -44, 52, 'LP2-7', 3, 24)
    g = [fix('104', x, y, 'B', (x, y) == (99, 13.5)) for y in (6, 13.5) for x in (91, 99)]; wire(s, g[:2], 0, trim=33); wire(s, g[2:], 0, trim=33); wire(s, [g[0], g[2]], .2, trim=17); d = ctl('104', 92.6, 26.6, ''); wire(s, [g[2], d], .12, trim=17); home(s, *g[3], -10, 74, 'LP2-9', 2, 18)
    g = [[fix('106', 35 + i * 8, 46 + j * 7, 'CE' if (i, j) in ((3, 0), (0, 2)) else 'C', (i, j) in ((3, 0), (0, 2))) for i in range(4)] for j in range(3)]
    for row in g: wire(s, row, 0, trim=33)
    for j in range(2): wire(s, [g[j][0], g[j + 1][0]], .22, trim=17)
    d = ctl('106', 43.4, 37.3, 'D'); d2 = ctl('106', 41.6, 37.3, '3'); wire(s, [g[0][1], d], .1, trim=17); occ('106', 47, 49.5); home(s, *g[0][0], 8, -84, 'LP2-11,13', 4, 18)
    for n, x, c in (('107', 70, '15'), ('108', 82, '17')):
        a = [fix(n, x + dx, y, 'D', kind='down') for dx, y in ((-3, 44.5), (3, 44.5), (3.4, 51), (3.4, 57.5), (-3, 57.5), (-3, 51))]; wire(s, a, .06); o = occ(n, x, 54); home(s, *a[0], -14, -76, f'LP2-{c}', 2); ctl(n, x - .6, 37.4, '')
    a = [fix('109', 92, 41.5, 'F', True, 'strip'), fix('109', 92, 55, 'F', False, 'strip')]; wire(s, a, .1, trim=9); d = ctl('109', 89.2, 37.4, ''); wire(s, [a[0], d], .1, trim=12)
    a = [fix('110', 99.4, 43, 'F', False, 'strip'), fix('110', 99.4, 56, 'F', False, 'strip')]; wire(s, a, .1, trim=9); d = ctl('110', 97, 37.4, ''); wire(s, [a[0], d], .1, trim=12); home(s, *a[1], 0, 62, 'LP2-19', 2)
    a = [fix('100', 8 + i * 11, 32.6, 'GE' if i % 3 == 0 else 'G', i % 3 == 0, 'strip') for i in range(9)]; wire(s, a, 0, trim=33); home(s, *a[-1], 42, -36, 'EM1-2', 3, 20)
    for x, y in ((3, 32), (101, 32), (48, 34.7)): px, py = X(x), Y(y); exitl(s, px, py); put(s, 'exit', '100', px, py); s.text(px + 13, py + 10, 'X', 7.5)
    names(s, {'100': (57, 30.3), '101': (15.4, 24.4), '102': (45, 24.4), '103': (72, 25), '104': (96, 23), '105': (15.4, 38.4), '106': (56, 38.6), '107': (69, 41), '108': (81, 41), '109': (92, 49.5), '110': (99.6, 49.5)})

# ------------------------------------------------------------------ E1.03 fire alarm
def fire(s):
    def d_(kind, fn, room, x, y, lab='', *a):
        px, py = X(x), Y(y); fn(s, px, py, *a); put(s, kind, room, px, py)
        if lab: s.text(px + 13, py + 10, lab, 7)
        return px, py
    main = []
    for i, x in enumerate((8, 22, 36, 60, 74, 88)): main.append(d_('smoke', bub, '100', x, 32.6, f'S-{i + 1}', 'S'))
    f = [d_('pull', box, '100', 2.2, 34.6, '+48"', 'F'), d_('pull', box, '100', 101.8, 34.6, '', 'F')]; d_('pull', box, '100', 53, 29.3, '+48"', 'F')
    h = [d_('horn', horn, '100', 15, 29.3, '75CD'), d_('horn', horn, '100', 41, 34.7, '75CD'), d_('horn', horn, '100', 68, 29.3, '75CD'), d_('horn', horn, '100', 95, 34.7, '75CD')]
    wire(s, [f[0]] + main + [f[1]], .05); dash = ' stroke-dasharray="7 4"'
    for n, x, y in (('101', 15.4, 12), ('102', 45, 12), ('103', 73, 12), ('104', 95, 11), ('105', 15.4, 52), ('106', 40, 52)):
        p = d_('smoke', bub, n, x, y, '', 'S'); q = min(main, key=lambda m: abs(m[0] - p[0])); wire(s, [p, q], .12)
        up = y < 28; hx = {'101': 20.5, '102': 50.5, '103': 77, '104': 93.6, '105': 20.5, '106': 41}[n]; e = d_('horn', horn, n, hx, 27 if up else 37, '30CD'); w = min(h, key=lambda m: abs(m[0] - e[0])); wire(s, [e, w], .1, dash)
    p = d_('smoke', bub, '106', 56, 52, '', 'S'); wire(s, [p, main[3]], .1); e = d_('horn', horn, '106', 57, 37, '30CD'); wire(s, [e, h[1]], .08, dash)
    for n, x in (('107', 73.4), ('108', 85.2)): e = d_('horn', horn, n, x, 37.4, '15CD'); wire(s, [e, h[2] if n == '107' else h[3]], .08, dash)
    a = d_('heat', bub, '109', 92, 47, '', 'H'); b = d_('heat', bub, '110', 99.4, 44, '', 'H'); wire(s, [a, b], -.1); wire(s, [b, f[1]], .1)
    a = d_('panel', facp, '104', 89, 4); keynote(s, a[0] + 42, a[1], 1); wire(s, [a, (X(95), Y(11))], .15, trim=14); s.text(a[0] + 60, a[1], 'SLC-1, NAC-1', 7)
    b = d_('panel', box, '104', 101.8, 25, '', 'RA', 10); keynote(s, b[0] - 28, b[1], 2)
    names(s, {'100': (46, 31.4), '101': (15.4, 21.5), '102': (45, 21.5), '103': (73, 21.8), '104': (96, 20), '105': (15.4, 45), '106': (47, 49.3), '107': (70, 43), '108': (82, 43), '109': (92, 53), '110': (99.6, 49)})

L = lambda f, *a: (lambda s, x, y: f(s, x, y, *a))
SHEETS = [
    ('E1.01', 'Power', 'FIRST FLOOR POWER PLAN', power,
     ['1. PROVIDE ALL WORK PER NEC AND LOCAL AMENDMENTS.', '2. ALL RECEPTACLES 20A, 125V, TAMPER RESISTANT.', '3. MOUNT RECEPTACLES AT 18" AFF UNLESS NOTED OTHERWISE.', '4. MINIMUM CONDUIT SIZE 3/4". MINIMUM WIRE SIZE #12 AWG.', '5. HOME RUNS OVER 100 FT SHALL BE #10 AWG.', '6. COORDINATE ALL DEVICE LOCATIONS WITH CASEWORK.', '7. PROVIDE GROUND WIRE IN ALL RACEWAYS.', '8. SEE SHEET E5.01 FOR PANEL SCHEDULES.'],
     [(L(rec, 'N'), 'DUPLEX RECEPTACLE, 20A'), (L(rec, 'N', True), 'QUAD RECEPTACLE, 20A'), (L(box, 'J'), 'CEILING JUNCTION BOX'), (L(box, 'FB'), 'FLOOR BOX'), (L(disc), 'DISCONNECT SWITCH'), (L(bub, 'EF'), 'EXHAUST FAN CONNECTION'), (L(panel), 'PANELBOARD'), (lambda s, x, y: home(s, x - 18, y, 38, 0, '', 3, 0), 'HOME RUN TO PANEL')],
     ['JUNCTION BOX FOR CEILING PROJECTOR. COORDINATE WITH A/V.', 'KILN: 208V, 1PH. VERIFY LOAD WITH APPROVED EQUIPMENT.', 'FLOOR BOX WITH TWO DUPLEX AND TWO DATA. CORE DRILL SLAB.', 'TRANSFORMER ON 4" HOUSEKEEPING PAD.']),
    ('E1.02', 'Lighting', 'FIRST FLOOR LIGHTING PLAN', lighting,
     ['1. PROVIDE ALL WORK PER NEC AND LOCAL ENERGY CODE.', '2. COORDINATE FIXTURES WITH REFLECTED CEILING PLAN.', '3. MOUNT SWITCHES AT 46" AFF UNLESS NOTED OTHERWISE.', '4. SHADED FIXTURES ARE ON THE EMERGENCY CIRCUIT.', '5. SUPPORT ALL FIXTURES INDEPENDENT OF CEILING GRID.', '6. TEST OCCUPANCY SENSORS AFTER FURNITURE IS IN PLACE.', '7. SEE SHEET E6.01 FOR FIXTURE SCHEDULE.'],
     [(L(lambda s, x, y: (s.rect(x - 20, y - 10, 40, 20, INK, 1.4), s.path(f'M{x - 20} {y - 10}l40 20M{x - 20} {y + 10}l40 -20', INK, .8))), '2X4 LED TROFFER'), (L(lambda s, x, y: s.rect(x - 20, y - 5, 40, 10, INK, 1.4)), '1X4 LED LINEAR'), (L(down), 'RECESSED DOWNLIGHT'), (L(exitl), 'EXIT SIGN'), (L(bub, 'OS'), 'CEILING OCCUPANCY SENSOR'), (L(sw, 'D'), 'DIMMER SWITCH'), (L(sw, '3'), 'THREE-WAY SWITCH')],
     ['LETTER NEXT TO FIXTURE IS THE TYPE IN THE FIXTURE SCHEDULE.', '"E" AFTER THE TYPE MEANS EMERGENCY BATTERY OR CIRCUIT.', 'DASHED LINE IS LOW VOLTAGE CONTROL WIRING.']),
    ('E1.03', 'Fire alarm', 'FIRST FLOOR FIRE ALARM PLAN', fire,
     ['1. PROVIDE ALL WORK PER NFPA 72 AND LOCAL AMENDMENTS.', '2. MOUNT PULL STATIONS AT 48" AFF.', '3. MOUNT WALL STROBES AT 80" AFF TO BOTTOM OF LENS.', '4. KEEP SMOKE DETECTORS 3 FT FROM SUPPLY DIFFUSERS.', '5. ALL FIRE ALARM WIRING IN RED CONDUIT.', '6. TEST THE SYSTEM WITH THE FIRE MARSHAL PRESENT.'],
     [(L(bub, 'S'), 'SMOKE DETECTOR'), (L(bub, 'H'), 'HEAT DETECTOR'), (L(box, 'F'), 'MANUAL PULL STATION'), (L(horn), 'HORN / STROBE'), (L(facp), 'FIRE ALARM CONTROL PANEL')],
     ['FIRE ALARM CONTROL PANEL. DEDICATED CIRCUIT EM1-4.', 'REMOTE ANNUNCIATOR AT MAIN OFFICE ENTRANCE.']),
]
KINDS = {'dup': 'Duplex receptacle', 'quad': 'Quad receptacle', 'gfi': 'GFCI receptacle', 'jbox': 'Junction or floor box', 'equip': 'Panel or equipment', 'light': 'Light fixture', 'em': 'Emergency light', 'sw': 'Switch or sensor', 'exit': 'Exit sign',
         'smoke': 'Smoke detector', 'heat': 'Heat detector', 'pull': 'Pull station', 'horn': 'Horn / strobe', 'panel': 'Panel or annunciator'}
DEFS = ('<defs><pattern id="brick" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><path d="M0 0V7" stroke="#9a9a9a" stroke-width="1.6"/></pattern>'
        '<pattern id="key" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><path d="M0 0V6" stroke="#555" stroke-width="1.4"/></pattern></defs>')
out = []
for no, short, title, draw, notes, legend, keyed in SHEETS[:2] if PAGE else SHEETS:
    s = Sheet(); s.add(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {H}" width="{W}" height="{H}">{DEFS}<path fill="#fff" d="M0 0H{W}V{H}H0z"/>')
    background(s)
    if no != 'E1.02': furniture(s)
    None if PAGE else frame(s, no, title, notes, legend, keyed)
    draw(s); s.add('</svg>')
    open(os.path.join(HERE, no + '.svg'), 'w').write('\n'.join(s.o)); out.append({'no': no, 'name': short, 'dev': s.dev}); print(no, len(s.dev), 'devices', os.path.getsize(os.path.join(HERE, no + '.svg')) // 1024, 'KB')
rooms = [[n, nm.title(), round(X(a)), round(Y(b)), round((c - a) * FT), round((d - b) * FT)] for n, nm, a, b, c, d in ROOMS]
open(os.path.join(HERE, 'plan.js'), 'w').write('// Written by make_plan.py: rooms and device positions on the sample sheets.\nconst PLAN = ' + json.dumps({'w': W, 'h': H, 'kinds': KINDS, 'rooms': rooms, 'sheets': out}, separators=(',', ':')) + ';\n')
