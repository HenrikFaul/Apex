"""Lelátók, boxépület, tornyok, rajtkapu, óriáskerék."""
import sys, os; sys.path.insert(0, os.path.dirname(__file__))
from kit import *
bpy.ops.wm.read_factory_settings(use_empty=True); R = random.Random(9)
mat('ules', (.80, .80, .80), .45, tint=1, dirt=0, noise=.15); mat('acel', (.42, .44, .46), .42, dirt=.2, noise=.18); mat('beton', (.42, .41, .385), .9, 'concrete_wall_008', .25, dirt=.35); mat('panel', (.56, .55, .53), .7, 'concrete_wall_008', .16, dirt=.3)
mat('feher', (.78, .79, .80), .4, dirt=.15); mat('sotet', (.035, .038, .042), .45, dirt=.1); mat('szin', (.80, .80, .80), .45, tint=1, dirt=.2); mat('uveg', (.03, .045, .055), .07, dirt=0, noise=0, emit=.35); mat('belso', (.16, .17, .18), .8, dirt=0, emit=.5); mat('membran', (.84, .85, .86), .55, dirt=0, noise=.08)
mat('korlat', (.35, .45, .5), .1, dirt=0, noise=0); mat('padlo', (.30, .295, .28), .85, 'concrete_floor_02', .3, dirt=0); mat('fa', (.30, .22, .15), .8, 'brown_planks_03', .5, dirt=.1); mat('lampa', (.8, .8, .74), .2, dirt=0, emit=1.); mat('fekete', (.02, .02, .022), .5, dirt=0); mat('hullam', (.36, .38, .40), .5, 'corrugated_iron_02', .3, dirt=.2); mat('kabin', (.8, .8, .8), .3, tint=1, dirt=0, emit=.25)
mat('led', (.05, .05, .06), .3, dirt=0, emit=.8); mat('kamion', (.82, .82, .82), .3, tint=1, dirt=.35); mat('gumi', (.022, .022, .024), .88, dirt=0); mat('felni', (.4, .41, .43), .35, dirt=0); mat('piros', (.5, .02, .015), .4, dirt=0)

def seat(p, x, y, z): # héjülés: ülőlap + ívelt háttámla
    a = .205; p.add([(x-a, y-.40, z+.42), (x+a, y-.40, z+.42), (x+a, y-.04, z+.38), (x-a, y-.04, z+.38), (x+a, y+.05, z+.78), (x-a, y+.05, z+.78)], [(0, 1, 2, 3), (3, 2, 4, 5), (5, 4, 2, 3)], 'ules')
def rows(p, w, n, d, h, z0, m, y0=0, seats=True, step=.5, gap=0):
    for r in range(n):
        y, z = y0 + r * d, z0 + r * h; p.box((0, y + d / 2, z - h / 2 - .05), (w, d, h + .1), m)
        if seats:
            k = int((w - gap) / step)
            for i in range(k): seat(p, -w / 2 + gap + (i + .5) * (w - gap) / k, y + d * .62, z)
        if gap: p.box((-w / 2 + gap * .5, y + d * .25, z + h * .25), (gap * .9, d * .5, h * .5), 'padlo')
def rail(p, pts, h=1.05, n=3, m='acel'):
    for k in range(n): p.tube([(x, y, z + h * (k + 1) / n) for x, y, z in pts], .022, m, 5)
    for x, y, z in pts: p.tube([(x, y, z), (x, y, z + h)], .024, m, 5)
# A: acélvázas ideiglenes lelátó, 8 m-es elem, 12 sor
p = P('lelato_a', 384); n, d, h = 12, .8, .42; rows(p, 8, n, d, h, 1.3, 'fa', gap=1.1)
for x in (-3.95, 0, 3.95):
    for r in range(0, n + 1, 3): y, z = r * d, 1.25 + max(r - 1, 0) * h; p.tube([(x, y, 0), (x, y, z)], .035, 'acel', 6); p.tube([(x, y, .1), (x, min(y + 3 * d, n * d), min(z + 3 * h, 1.2 + (n - 1) * h))], .025, 'acel', 5) if r < n else None
for r in range(0, n, 3): p.tube([(-3.95, n * d, .2 + r * .35), (3.95, n * d, 1.2 + r * .35)], .025, 'acel', 5)
T = 1.3 + (n - 1) * h; rail(p, [(x, n * d, T) for x in (-4, -2, 0, 2, 4)], 1.3); rail(p, [(x, -.05, 1.25) for x in (-4, -2, 0, 2, 4)], 1.0); p.box((0, -.10, .72), (8, .04, .95), 'szin')
# B: fedett beton lelátó, 10 m-es elem, 14 sor, konzolos tető
p = P('lelato_b', 448); n, d, h = 14, .82, .46; rows(p, 10, n, d, h, 1.8, 'beton', gap=1.2); Y, T = n * d, 1.8 + (n - 1) * h
p.box((0, -.12, 1.15), (10, .22, 2.3), 'szin'); rail(p, [(x, -.1, 2.3) for x in (-5, -2.5, 0, 2.5, 5)], .5, 2); p.box((0, Y + .9, T / 2), (10, .3, T), 'panel'); p.box((0, Y + .45, T - .1), (10, .95, .2), 'beton')
for x in (-3.3, 0, 3.3): p.box((x, Y + 1.07, T * .62), (2.3, .06, 1.5), 'uveg'); p.box((x, Y + 1.07, 1.3), (1.9, .06, 2.4), 'sotet')
RZ = T + 4.6
for x in (-5, 5): p.box((x, Y + 1.0, (T + 5) / 2), (.42, .75, T + 5), 'beton'); p.tube([(x, Y + 1.0, RZ + .9), (x, -1.6, RZ + .55)], .13, 'acel', 6); p.tube([(x, Y + 1, RZ - .2), (x, Y * .55, RZ + .5), (x, -1.6, RZ + .4)], .09, 'acel', 6); [p.tube([(x, Y + 1 - k * 1.5, RZ + .85 - k * .04), (x, Y + .3 - k * 1.5, RZ + .1 + k * .06)], .04, 'acel', 4) for k in range(8)]; p.tube([(x, Y + 1.3, RZ + 2.6), (x, 1.5, RZ + .7)], .035, 'acel', 5); p.tube([(x, Y + 1.1, RZ), (x, Y + 1.3, RZ + 2.6)], .11, 'acel', 6)
for k in range(9): y = -1.5 + k * (Y + 2.4) / 8; p.tube([(-5, y, RZ + .62 + k * .03), (5, y, RZ + .62 + k * .03)], .045, 'acel', 4)
p.sheet(lambda u, v: ((u - .5) * 10, -1.9 + v * (Y + 3.4), RZ + .72 + .3 * v), 10, 1, 'hullam', smooth=False); p.sheet(lambda u, v: ((u - .5) * 10, -1.9 + v * (Y + 3.4), RZ + .68 + .3 * v), 1, 1, 'membran', flip=True, smooth=False); p.box((0, -1.95, RZ + .65), (10, .08, 1.0), 'szin')
for x in (-2.5, 2.5): p.box((x, -1.4, RZ + .3), (.9, .3, .2), 'lampa')
# C: korszerű, íves membrántetős, üveges páholysorral, 12 m
p = P('lelato_c', 512); n, d, h = 11, .84, .44; rows(p, 12, n, d, h, 1.8, 'beton', gap=1.2); Y, T = n * d, 1.8 + (n - 1) * h
p.box((0, -.12, 1.15), (12, .22, 2.3), 'szin'); p.box((0, Y + 1.6, T + 1.7), (12, 3.0, .25), 'feher'); p.box((0, Y + 1.7, T + .3), (12, 2.4, .2), 'padlo'); p.box((0, Y + .75, T + 1.05), (12, .06, 1.35), 'uveg'); [p.box((x, Y + .72, T + 1.05), (.08, .1, 1.35), 'sotet') for x in np.linspace(-6, 6, 9)]
rows(p, 12, 7, .84, .5, T + 2.4, 'beton', Y + .4, gap=1.2); Y2, T2 = Y + .4 + 7 * .84, T + 2.4 + 6 * .5; p.box((0, Y + .32, T + 2.35), (12, .15, 1.2), 'szin'); p.box((0, Y2 + .3, T2 / 2), (12, .4, T2), 'panel'); [p.box((x, Y2 + .53, z), (2.4, .05, 1.7), 'uveg') for x in (-4, 0, 4) for z in (1.5, 4.5, 7.5)]
def roofc(u, v): return ((u - .5) * 12, Y2 + 1.2 - v * (Y2 + 3.6), T2 + 3.6 + 2.6 * math.sin(v * 2.1 + .25) + .55 * math.cos((u - .5) * 2 * PI))
p.sheet(roofc, 12, 12, 'membran'); p.sheet(lambda u, v: tuple(Vector(roofc(u, v)) - Vector((0, 0, .06))), 12, 12, 'membran', flip=True)
for x, u in ((-6, 0), (6, 1)): p.tube([(x, Y2 + .5, 0), (x, Y2 + .9, T2 + 4.2)], .2, 'feher', 8); p.tube([Vector(roofc(u, v)) + Vector((0, 0, -.12)) for v in np.linspace(0, 1, 11)], .11, 'feher', 6); p.tube([(x, Y2 + .8, T2 + 2), roofc(u, .5)], .08, 'feher', 6)
# boxépület-elem 8 m: nyitott garázs, terasz, üveges emelet
p = P('box_a', 512)
def garage(p, w, m):
    p.box((0, 5.9, 2.1), (w, .2, 4.2), 'belso'); [p.box((s * w / 2, 3, 2.1), (.3, 6, 4.2), m) for s in (-1, 1)]; p.box((0, 3, .02), (w, 6, .04), 'padlo'); p.box((0, .1, 3.75), (w - .3, .16, .85), 'szin'); [p.box((x, 3, 4.05), (.2, 4.5, .06), 'lampa') for x in (-1.6, 1.6)]
    p.box((-2.6, 5.4, .6), (1.6, .7, 1.2), 'piros'); p.box((-.4, 5.4, .6), (1.8, .7, 1.2), 'sotet'); p.box((2.4, 5.6, 1.9), (1.8, .1, 1.1), 'led'); p.box((3.0, 4.6, .5), (.8, 1.4, 1.0), 'acel')
    p.box((0, 8, 2.1), (w, 4, 4.2), m)
garage(p, 8, 'panel'); p.box((0, 4.2, 4.35), (8, 11.6, .3), 'feher'); p.box((0, -1.55, 5.0), (7.95, .04, 1.0), 'korlat'); p.tube([(-4, -1.55, 5.55), (4, -1.55, 5.55)], .035, 'acel', 6)
p.box((0, 5.2, 6.1), (8, 9, 3.2), 'uveg'); [p.box((x, .68, 6.1), (.09, .14, 3.2), 'sotet') for x in (-4, -2, 0, 2, 4)]; p.box((0, .68, 5.2), (8, .1, .08), 'sotet'); p.box((0, 4.3, 7.95), (8, 12.8, .32), 'feher'); p.box((0, 4.3, 7.76), (8, 12.4, .06), 'fa')
for x in (-4, 4): p.tube([(x, -1.4, 4.4), (x, -1.9, 7.8)], .07, 'acel', 6)
p.box((-2, 5, 8.7), (2.2, 2.2, 1.1), 'hullam'); p.box((2, 7, 8.6), (1.4, 1.4, .9), 'hullam'); p.box((0, -2.12, 7.95), (8, .06, .5), 'szin')
# hagyományos, betonos box 8 m
p = P('box_b', 448); garage(p, 8, 'beton'); p.box((0, 4.6, 4.4), (8, 10.4, .4), 'beton'); p.box((0, -.5, 5.05), (8, .14, .9), 'szin'); rail(p, [(x, -.5, 5.45) for x in (-4, -2, 0, 2, 4)], .35, 1); p.box((0, 6.2, 6.0), (8, 7, 2.9), 'panel'); [p.box((x, 2.68, 6.1), (1.5, .08, 1.5), 'uveg') for x in (-3, -1, 1, 3)]
rows(p, 8, 5, .8, .42, 7.9, 'beton', 2.8, gap=1.0); [p.box((x, 7.4, 8.8), (.22, .22, 4), 'acel') for x in (-4, 4)]; p.box((0, 4.2, 11.6), (8, 8.6, .18), 'hullam', rot=(-.07, 0, 0)); p.box((0, -.12, 11.8), (8, .1, .7), 'szin')
# irányítótornyok
p = P('torony_a', 448); p.lathe([(3.2, 0), (3.2, 19)], 'panel', 20); [p.lathe([(3.24, z), (3.24, z + 1.5)], 'uveg', 20) for z in (3, 6.5, 10, 13.5)]; p.lathe([(3.2, 17.5), (5.6, 19), (5.7, 19.3)], 'feher', 24); p.lathe([(5.5, 19.3), (6.1, 22.4)], 'uveg', 24); [p.box((5.8 * math.cos(a), 5.8 * math.sin(a), 20.85), (.12, .12, 3.2), 'sotet', rot=(0, .19, a)) for a in np.linspace(0, 2 * PI, 12, False)]; p.lathe([(6.6, 22.4), (6.8, 22.55), (6.8, 23.0), (6.2, 23.2), (.01, 23.6)], 'feher', 24); p.lathe([(6.84, 22.5), (6.84, 23.0)], 'szin', 24); p.tube([(0, 0, 23), (0, 0, 29)], .09, 'acel', 6); p.lathe([(.01, 24.6), (.8, 24.7), (.9, 25.2), (.01, 25.6)], 'feher', 10)
p = P('torony_b', 384); p.box((0, 0, 7.5), (7, 7, 15), 'panel'); [p.box((x, -3.52, z), (1.6, .1, 1.5), 'uveg') for x in (-2.1, 0, 2.1) for z in (2.5, 5.7, 8.9, 12.1)]; [p.box((3.52, x, z), (.1, 1.6, 1.5), 'uveg') for x in (-2.1, 0, 2.1) for z in (2.5, 5.7, 8.9, 12.1)]; p.box((0, -.4, 15.2), (9.4, 9.2, .4), 'feher'); p.box((0, -.4, 17), (8.8, 8.6, 3.2), 'uveg', taper=1.06); [p.box((s * 4.55, q * 4.3 - .4, 17), (.16, .16, 3.2), 'sotet') for s in (-1, 0, 1) for q in (-1, 1)]; p.box((0, -.4, 18.9), (10.2, 10, .5), 'feher'); p.box((0, -5.42, 18.9), (10.2, .06, .5), 'szin'); rail(p, [(-4.6, -5, 15.4), (0, -5, 15.4), (4.6, -5, 15.4)], 1.05); p.box((1, 1, 20), (2.5, 2, 1.6), 'hullam'); p.tube([(-2, 0, 19), (-2, 0, 25)], .07, 'acel', 6)
# rácsos rajtkapu (16 m, X-ben nyújtható)
p = P('kapu', 384)
def truss(p, a, b, s, m, nseg, r=.05, up=Vector((0, 0, 1))):
    a, b = Vector(a), Vector(b); d = (b - a).normalized(); u = up; w = d.cross(u).normalized(); u = w.cross(d); C = [(s/2)*(i*w + j*u) for i, j in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
    for c in C: p.tube([a + c, b + c], r, m, 6)
    for k in range(nseg):
        t0, t1 = k / nseg, (k + 1) / nseg
        for i in range(4): p.tube([a.lerp(b, t0) + C[i], a.lerp(b, t1) + C[(i + 1) % 4]], r * .5, m, 4)
for s in (-1, 1): truss(p, (s * 9.6, 0, 0), (s * 9.6, 0, 8.6), .9, 'acel', 8, up=Vector((0, 1, 0))); p.box((s * 9.6, 0, .25), (1.6, 1.6, .5), 'beton')
truss(p, (-10.05, 0, 8.6), (10.05, 0, 8.6), 1.1, 'acel', 18); p.box((0, -.62, 8.7), (18, .06, 1.5), 'szin'); p.box((0, .62, 8.7), (18, .06, 1.5), 'szin'); p.box((0, -.5, 7.35), (4.6, .3, .95), 'fekete', bev=.05)
# gyalogos híd (24 m)
p = P('hid', 384); p.box((0, 0, 6.6), (26, 3.2, .35), 'beton'); [truss(p, (-13, s * 1.55, 7.9), (13, s * 1.55, 7.9), 2.1 if False else .2, 'acel', 2) for s in (-1, 1)]
for s in (-1, 1):
    p.tube([(-13, s * 1.6, 9.4), (13, s * 1.6, 9.4)], .1, 'acel', 6); [p.tube([(-13 + k * 2, s * 1.6, 6.7), (-12 + k * 2, s * 1.6, 9.4), (-11 + k * 2, s * 1.6, 6.7)], .06, 'acel', 5) for k in range(13)]; p.box((0, s * 1.7, 7.35), (22, .05, 1.5), 'szin')
    truss(p, (s * 12.4, 0, 0), (s * 12.4, 0, 6.5), 1.6, 'acel', 5, .08, up=Vector((0, 1, 0))); p.box((s * 14.6, 0, 3.3), (3.2, 2.4, 6.6), 'hullam')
p.sheet(lambda u, v: ((u - .5) * 27, (v - .5) * 3.8, 9.5 + .55 * math.sin(PI * v)), 1, 8, 'membran', two=True)
# óriáskerék 56 m
p = P('kerek', 512); RR, H = 26, 30
for s in (-1, 1):
    for r in (RR, RR - 1.6): p.tube([(r * math.cos(a), s * 1.1, H + r * math.sin(a)) for a in np.linspace(0, 2 * PI, 49)], .13, 'feher', 6, cap=False)
    for k in range(48): a, b = 2 * PI * k / 48, 2 * PI * (k + 1) / 48; q = (RR, RR - 1.6) if k % 2 else (RR - 1.6, RR); p.tube([(q[0] * math.cos(a), s * 1.1, H + q[0] * math.sin(a)), (q[1] * math.cos(b), s * 1.1, H + q[1] * math.sin(b))], .055, 'feher', 4)
    for k in range(24): a = 2 * PI * k / 24; p.tube([(1.1 * math.cos(a), s * 1.6, H + 1.1 * math.sin(a)), ((RR - 1.6) * math.cos(a), s * 1.1, H + (RR - 1.6) * math.sin(a))], .035, 'acel', 4)
for k in range(48): a = 2 * PI * k / 48; p.tube([(RR * math.cos(a), -1.1, H + RR * math.sin(a)), (RR * math.cos(a), 1.1, H + RR * math.sin(a))], .06, 'feher', 4)
p.lathe([(.01, -2.6), (1.1, -2.6), (1.3, -1.2), (1.3, 1.2), (1.1, 2.6), (.01, 2.6)], 'szin', 16, Matrix.Translation((0, 0, H)) @ Matrix.Rotation(PI / 2, 4, 'X'))
p = P('kabin', 192); x, z = 0, 3.2
p.lathe([(.01, -2.5), (.85, -2.4), (1.1, -1.8), (1.1, -1.1), (.8, -.5), (.01, -.35)], 'kabin', 12, Matrix.Translation((0, 0, z))); p.lathe([(1.13, -1.75), (1.13, -1.05)], 'uveg', 12, Matrix.Translation((0, 0, z))); p.tube([(0, 0, z - .4), (0, 0, z)], .06, 'acel', 4)
p = P('keretlab', 384); p.box((0, 0, .4), (26, 15, .8), 'padlo'); p.box((0, -5.5, 2.2), (9, 3, 3), 'szin'); p.box((0, -7.05, 2.0), (8, .1, 2), 'uveg')
for s in (-1, 1):
    for x in (-10, 10): p.tube([(x, s * 6, 0), (0, s * 2.2, H)], .55, 'feher', 12, r2=.35)
    p.tube([(-5, s * 4.1, H / 2), (5, s * 4.1, H / 2)], .22, 'feher', 8)
# jacht 24 m, vitorlás 13 m (z=0 a vízvonal)
p = P('jacht', 448)
p.loft([(-12, 1.5, 3.0, .12, 1.5), (-10.5, .5, 2.95, 1.2, 1.7), (-8, -.4, 2.8, 2.2, 1.35), (-4, -.7, 2.6, 2.75, 1.15), (4, -.7, 2.4, 2.85, 1.08), (11.2, -.5, 2.3, 2.7, 1.05), (11.5, -.3, 1.2, 2.6, 1.05)], 'feher', 24, p=4); p.sheet(lambda u, v: ((u - .5) * 5.2, 11.5 + v * 1.4, .55), 1, 1, 'fa', two=True, smooth=False)
for s in (-1, 1): p.box((s * 2.93, 1, 1.35), (.06, 7, .42), 'sotet', rot=(0, s * .06, 0), bev=.02); p.tube([(s * .5, -11.4, 3.7), (s * 2.0, -8, 3.6), (s * 2.7, -3, 3.4)], .03, 'acel', 5); [p.tube([(s * x, y, 2.7), (s * x, y, 3.6)], .025, 'acel', 4) for x, y in ((1.0, -10.4), (2.0, -8), (2.4, -5.5))]
p.loft([(-5.6, 2.5, 2.9, 1.5, .9), (-4.0, 2.5, 4.4, 2.2, .86), (5.5, 2.4, 4.5, 2.4, .9), (6, 2.4, 4.4, 2.35, .9)], 'feher', 20, p=6); p.loft([(-5.0, 2.95, 3.3, 1.7, .9), (-3.9, 2.95, 4.05, 2.24, .92), (4.8, 2.95, 4.05, 2.42, .95)], 'uveg', 20, p=7)
p.box((0, 3.5, 4.6), (4.9, 11.6, .2), 'feher', bev=.08); p.loft([(-2.6, 4.7, 5.0, 1.2, .9), (-1.2, 4.7, 6.3, 1.75, .85), (3.4, 4.7, 6.4, 1.85, .88)], 'uveg', 18, p=6); p.box((0, 1.8, 6.5), (4.2, 7.6, .18), 'feher', bev=.08); [p.box((s * 1.8, y, 5.6), (.1, .25, 1.8), 'feher') for s in (-1, 1) for y in (-.4, 1.7, 3.4, 5.4)]
p.tube([(0, 2.4, 6.5), (0, 3.1, 9.2)], .1, 'feher', 6); p.lathe([(.01, 0), (.45, .1), (.5, .5), (.01, .85)], 'feher', 12, Matrix.Translation((0, 2.2, 6.7))); p.box((0, 2.8, 8.2), (1.8, .15, .15), 'feher'); p.box((0, 8.5, 2.75), (3.6, 1.2, .5), 'szin', bev=.12); p.box((0, -7, 2.95), (2.2, 2.0, .25), 'szin', bev=.1)
p = P('vitorlas', 256)
p.loft([(-6.5, .6, 1.25, .08, 1.5), (-5, .0, 1.2, .8, 1.5), (-1.5, -.5, 1.05, 1.6, 1.25), (3, -.4, 1.0, 1.65, 1.15), (6, .1, 1.05, 1.35, 1.1)], 'feher', 18, p=3); p.box((0, .3, 1.12), (2.6, 9, .05), 'fa'); p.loft([(-3, 1.0, 1.2, .6, .9), (-1.8, 1.0, 1.65, .95, .85), (1.6, 1.0, 1.7, 1.05, .9)], 'feher', 14, p=5); [p.box((s * .98, -.2, 1.42), (.05, 2.2, .18), 'uveg') for s in (-1, 1)]
p.tube([(0, -1, 1), (0, -.9, 16)], .09, 'acel', 8, r2=.05); p.tube([(0, -.9, 2.6), (0, 4.6, 2.5)], .06, 'acel', 6); p.tube([(0, -.6, 2.8), (0, 1.5, 2.86), (0, 4.4, 2.72)], .17, 'szin', 8); p.tube([(0, -6.3, 1.25), (0, -.92, 15.4)], .07, 'feher', 5); p.tube([(0, 5.9, 1.1), (0, -.9, 15.9)], .012, 'acel', 4); [p.tube([(s * 1.5, -.5, 1.05), (0, -.9, 15.2)], .012, 'acel', 4) for s in (-1, 1)]
# vendéglátóház, kamion, kivetítő
p = P('vendeghaz', 384); W = 18; p.box((0, 0, 1.9), (W, 9, 3.6), 'uveg'); p.box((0, 0, 3.85), (W + 1.5, 11.5, .35), 'feher'); p.box((0, 1, 5.6), (W - 3, 7, 3.2), 'uveg'); p.box((0, .4, 7.35), (W + .5, 10.4, .3), 'feher'); p.box((0, -4.85, 7.35), (W + .5, .06, .7), 'szin'); [p.box((x, -4.52, 1.9), (.1, .1, 3.6), 'sotet') for x in np.linspace(-9, 9, 10)]; [p.box((x, -2.52, 5.6), (.1, .1, 3.2), 'sotet') for x in np.linspace(-7.5, 7.5, 8)]; p.box((0, -5.7, 4.5), (W + 1.4, .04, 1), 'korlat'); [p.tube([(x, -5.5, 0), (x, -5.5, 7.2)], .09, 'feher', 8) for x in (-9, -3, 3, 9)]; p.box((0, 0, .06), (W + 3, 13, .12), 'fa')
p = P('kamion', 320); p.box((0, 1.6, 2.55), (2.5, 12.6, 2.9), 'kamion', bev=.06); p.box((0, 1.6, .85), (2.3, 11.5, .5), 'sotet'); p.loft([(-7.5, .5, 2.2, 1.05, .95), (-7.35, .45, 3.3, 1.2, .92), (-6.9, .45, 3.75, 1.24, .9), (-5.3, .45, 3.85, 1.24, .9)], 'kamion', 24, p=8); p.box((0, -7.38, 2.75), (2.1, .1, .95), 'uveg', rot=(-.18, 0, 0)); [p.box((s * 1.225, -6.3, 2.7), (.04, .95, .8), 'uveg') for s in (-1, 1)]; [p.wheel(s * 1.08, y, .5, .32) for s in (-1, 1) for y in (-6.4, -3.6, 4.2, 5.4, 6.6)]; [p.box((s * .85, -7.5, .95), (.4, .1, .22), 'lampa', bev=.03) for s in (-1, 1)]; p.box((0, -7.52, 1.5), (1.6, .05, .5), 'fekete')
p = P('kivetito', 256); truss(p, (-3.4, 0, 0), (-3.4, 0, 9), .5, 'acel', 8, .035, up=Vector((0, 1, 0))); truss(p, (3.4, 0, 0), (3.4, 0, 9), .5, 'acel', 8, .035, up=Vector((0, 1, 0))); p.box((0, -.35, 6.4), (8, .35, 4.6), 'fekete', bev=.05); p.box((0, .3, .5), (8, 2.4, .9), 'beton')
o = finish(sys.argv[1], 2048)
if len(sys.argv) > 2: preview(o, sys.argv[2], 5)
