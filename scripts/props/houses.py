"""Tájegységi házak."""
import sys, os; sys.path.insert(0, os.path.dirname(__file__))
from kit import *
bpy.ops.wm.read_factory_settings(use_empty=True); R = random.Random(4)
mat('vakolat', (.80, .78, .74), .9, 'painted_plaster_wall', .3, tint=1, dirt=.3); mat('tegla', (.30, .125, .075), .9, 'brick_wall_10', .45, dirt=.3); mat('ko', (.50, .45, .36), .92, 'large_sandstone_blocks_01', .35, dirt=.3); mat('homok', (.56, .42, .28), .92, 'beige_wall_001', .3, dirt=.3); mat('fa', (.21, .125, .07), .85, 'brown_planks_03', .45, dirt=.2); mat('gerenda', (.09, .055, .035), .85)
mat('cserep', (.34, .125, .06), .85, 'clay_roof_tiles_02', .45, dirt=0); mat('szurkecserep', (.13, .135, .145), .7, 'grey_roof_tiles_02', .45, dirt=0); mat('hullam', (.45, .47, .48), .55, 'corrugated_iron_02', .3, dirt=.3, tint=1); mat('ablak', (.02, .028, .038), .1, dirt=0, noise=0, emit=.7); mat('keret', (.78, .78, .76), .5, dirt=0); mat('zsalu', (.8, .8, .8), .6, tint=1, dirt=0); mat('sotet', (.05, .05, .055), .5); mat('beton', (.42, .41, .385), .9, 'concrete_wall_008', .3); mat('ajto', (.12, .06, .03), .6); mat('feher', (.78, .78, .77), .6, dirt=.2); mat('piros', (.45, .03, .02), .6); mat('korlat', (.06, .06, .065), .5, dirt=0); mat('ponyva', (.8, .8, .8), .8, tint=1, dirt=0)
def win(p, M, x, z, w=.95, h=1.35, sh=None, fr='keret', sill=True):
    p.box((x, .03, z), (w, .1, h), 'ablak', M=M)
    for s in (-1, 1): p.box((x + s * w / 2, -.03, z), (.08, .12, h + .1), fr, M=M); p.box((x, -.03, z + s * h / 2), (w + .1, .12, .08), fr, M=M)
    p.box((x, -.02, z), (.05, .1, h), fr, M=M); p.box((x, -.02, z + h * .16), (w, .1, .05), fr, M=M)
    if sill: p.box((x, -.1, z - h / 2 - .07), (w + .25, .28, .07), fr, M=M)
    if sh: [p.box((x + s * (w * .5 + .27), -.05, z), (.48, .06, h + .08), sh, M=M) for s in (-1, 1)]
def sides(w, d): return [(Matrix.Rotation(a * PI / 2, 4, 'Z') @ Matrix.Translation((0, -(d if a % 2 == 0 else w) / 2, 0)), (w if a % 2 == 0 else d)) for a in range(4)]
def gable(p, w, d, z, h, m, wall, ov=.45, th=.14, cz=0):
    L = math.hypot(d / 2 + ov, h * (d / 2 + ov) / (d / 2)); a = math.atan2(h, d / 2)
    for s in (-1, 1): p.box((0, s * (d / 2 + ov) / 2, z + h - h * (d / 2 + ov) / d + th / 2), (w + 2 * ov, L, th), m, rot=(-s * a, 0, 0))
    p.add([(-w/2, -d/2, z), (-w/2, d/2, z), (-w/2, 0, z + h), (w/2, -d/2, z), (w/2, d/2, z), (w/2, 0, z + h)], [(1, 0, 2), (3, 4, 5)], wall); p.tube([(-w/2 - ov, 0, z + h + th), (w/2 + ov, 0, z + h + th)], .09, m, 6)
def hip(p, w, d, z, h, m, ov=.5):
    W, D = w / 2 + ov, d / 2 + ov; q = max(W - D, .01); p.add([(-W, -D, z), (W, -D, z), (W, D, z), (-W, D, z), (-q, 0, z + h), (q, 0, z + h)], [(0, 1, 5, 4), (1, 2, 5), (2, 3, 4, 5), (3, 0, 4), (3, 2, 1, 0)], m); p.box((0, 0, z - .06), (2 * W, 2 * D, .14), 'keret')
def chimney(p, x, y, z, m='tegla'): p.box((x, y, z), (.6, .5, 1.7), m); p.box((x, y, z + .88), (.72, .62, .1), 'beton')
def balcony(p, M, x, z, w=2.2, m='korlat', d=1.0):
    p.box((x, -d / 2, z), (w, d, .14), 'feher', M=M); p.box((x, -d, z + 1.02), (w, .05, .05), m, M=M); [p.box((x + s * w / 2, -d / 2, z + 1.02), (.05, d, .05), m, M=M) for s in (-1, 1)]; [p.box((x - w / 2 + i * w / 12, -d, z + .55), (.025, .025, .95), m, M=M) for i in range(13)]
# mediterrán bérház
p = P('haz_med', 512); w, d, f = 14, 11, 4; H = 3.2 * f + .6; p.box((0, 0, H / 2), (w, d, H), 'vakolat')
for a, (M, l) in enumerate(sides(w, d)):
    n = int(l / 2.6)
    for k in range(f):
        for i in range(n): x = (i - (n - 1) / 2) * 2.6; z = 2.1 + 3.2 * k; (win(p, M, x, z, 1.0, 1.7, 'zsalu', sill=False), balcony(p, M, x, z - .95, 1.9, d=.7)) if k and (i + k + a) % 2 == 0 and a % 2 == 0 else win(p, M, x, z, .95, 1.5 if k else 1.9, 'zsalu' if k else None)
    p.box((0, -.08, 3.45), (l + .16, .2, .16), 'keret', M=M); p.box((0, -.1, H - .1), (l + .3, .35, .25), 'keret', M=M)
hip(p, w, d, H, 2.2, 'cserep'); chimney(p, 3, 1, H + 1.8, 'vakolat'); chimney(p, -4, -1, H + 1.4, 'vakolat')
# városi ház üzletekkel (nyugat-európai)
p = P('haz_varos', 512); w, d, f = 16, 12, 5; H = 3.3 * f + 1.2; p.box((0, 0, H / 2), (w, d, H), 'ko')
for a, (M, l) in enumerate(sides(w, d)):
    n = int(l / 2.3)
    for i in range(n):
        x = (i - (n - 1) / 2) * 2.3
        for k in range(1, f): win(p, M, x, 2.9 + 3.3 * k - .2, 1.1, 1.9, sill=k > 1); p.box((x, -.12, 3.9 + 3.3 * k), (1.5, .26, .14), 'keret', M=M)
        p.box((x, .02, 1.7), (1.9, .1, 2.6), 'ablak', M=M); p.box((x - 1.15, -.06, 1.8), (.28, .2, 3.6), 'keret', M=M)
        if a % 2 == 0 and i % 2 == 0: p.sheet(lambda u, v: (x + (u - .5) * 2.1, -1.2 * v, 3.2 - .55 * v), 6, 1, 'ponyva', two=True, M=M)
    p.box((0, -.15, 4.1), (l + .3, .35, .3), 'keret', M=M); p.box((0, -.2, H - .15), (l + .5, .5, .35), 'keret', M=M)
    if a % 2 == 0: [balcony(p, M, x, 7.1, 2.4, d=.8) for x in (-4.6, 0, 4.6)]
W, D = w / 2, d / 2; p.add([(-W, -D, H), (W, -D, H), (W, D, H), (-W, D, H), (-W + 1.1, -D + 1.1, H + 2.8), (W - 1.1, -D + 1.1, H + 2.8), (W - 1.1, D - 1.1, H + 2.8), (-W + 1.1, D - 1.1, H + 2.8)], [(0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7), (4, 5, 6, 7)], 'szurkecserep')
for s in (-1, 1): [(p.box((x, s * (D - .55), H + 1.35), (1.3, .9, 1.7), 'keret'), p.box((x, s * (D - .08), H + 1.35), (.9, .06, 1.3), 'ablak')) for x in (-5, -1.7, 1.7, 5)]
chimney(p, -5, 0, H + 3.3); chimney(p, 5, 1, H + 3.3)
# falusi ház
p = P('haz_falu', 384); w, d = 11, 8; p.box((0, 0, 2.6), (w, d, 5.2), 'vakolat')
for a, (M, l) in enumerate(sides(w, d)): n = int(l / 2.7); [win(p, M, (i - (n - 1) / 2) * 2.7, z, 1.0, 1.25, 'zsalu') for i in range(n) for z in (1.6, 4.1) if not (a == 0 and i == 1 and z < 2)]
gable(p, w, d, 5.2, 3.4, 'cserep', 'vakolat'); p.box((-1.35 if False else 0, -4.02, 1.1), (1.1, .1, 2.2), 'ajto'); p.box((0, -4.6, 2.5), (2, 1.3, .12), 'cserep', rot=(.25, 0, 0)); chimney(p, 3, .8, 8.2); p.box((7.6, .5, 1.5), (4.2, 6, 3), 'vakolat'); p.box((7.6, -2.52, 1.25), (2.8, .08, 2.3), 'fa'); p.box((7.6, .3, 3.2), (4.8, 6.9, .16), 'cserep', rot=(.12, 0, 0))
# angol téglaház
p = P('haz_angol', 384); w, d = 12, 8.5; p.box((0, 0, 2.9), (w, d, 5.8), 'tegla')
for a, (M, l) in enumerate(sides(w, d)): n = int(l / 2.9); [win(p, M, (i - (n - 1) / 2) * 2.9, z, 1.3, 1.4) for i in range(n) for z in (1.7, 4.5) if a % 2 == 0]
gable(p, w, d, 5.8, 3.6, 'szurkecserep', 'tegla', .3); p.box((-3.4, -4.7, 1.7), (2.8, 1.2, 3.3), 'feher'); p.box((-3.4, -5.32, 1.9), (2.4, .06, 1.6), 'ablak'); p.box((2.9, -4.3, 1.1), (1, .1, 2.2), 'piros'); chimney(p, -5.4, 0, 9.4); chimney(p, 5.4, 0, 9.4)
# alpesi faház
p = P('haz_alpesi', 384); w, d = 11, 10; p.box((0, 0, 1.5), (w, d, 3), 'vakolat'); p.box((0, 0, 4.4), (w + .1, d + .1, 2.9), 'fa')
M0 = Matrix.Rotation(PI / 2, 4, 'Z')
for a, (M, l) in enumerate(sides(w, d)): [win(p, M, x, z, 1.05, 1.2, 'zsalu' if z < 2 else None) for x in (-3.2, 0, 3.2) for z in (1.6, 4.5) if not (a == 3 and x == 0 and z < 2)]
gable(p, w, d, 5.85, 2.6, 'szurkecserep', 'fa', 1.5, .2)
for s in (-1, 1): p.box((s * (w / 2 + .65), 0, 3.1), (1.3, d, .14), 'fa'); p.box((s * (w / 2 + 1.25), 0, 3.75), (.06, d, .85), 'fa'); p.box((s * (w / 2 + 1.32), 0, 4.2), (.22, d * .9, .22), 'piros')
chimney(p, 1, 2, 8.4, 'ko')
# favázas ház
p = P('haz_favazas', 384); w, d = 10, 9; p.box((0, 0, 1.4), (w, d, 2.8), 'ko'); p.box((0, 0, 4.4), (w + .3, d + .3, 3.2), 'vakolat')
for a, (M, l) in enumerate(sides(w + .3, d + .3)):
    [p.box((x, -.04, 4.4), (.2, .12, 3.2), 'gerenda', M=M) for x in np.linspace(-l / 2 + .1, l / 2 - .1, 7)]; [p.box((0, -.05, z), (l, .12, .2), 'gerenda', M=M) for z in (2.9, 4.0, 5.9)]; [p.box((s * (l / 2 - .8), -.045, 4.9), (.16, .11, 2.2), 'gerenda', rot=(0, s * .6, 0), M=M) for s in (-1, 1)]; [win(p, M, x, 4.75, .9, 1.1) for x in (-2.3, 0, 2.3)]
[win(p, sides(w, d)[0][0], x, 1.6, 1, 1.2) for x in (-3, 3)]; p.box((0, -4.52, 1.1), (1.2, .1, 2.2), 'ajto'); gable(p, w + .3, d + .3, 6, 4.6, 'cserep', 'vakolat', .5); chimney(p, 2.4, 1, 10)
# japán ház
p = P('haz_japan', 384); w, d = 12, 8.5; p.box((0, 0, 1.6), (w, d, 3.2), 'vakolat'); p.box((-1, .3, 4.9), (w - 4, d - 2.4, 2.6), 'vakolat')
for a, (M, l) in enumerate(sides(w, d)): [win(p, M, x, 1.6, 2.1, 1.9, fr='gerenda') for x in ((-3.6, 0, 3.6) if a % 2 == 0 else (0,))]; [p.box((x, -.03, 1.6), (.16, .1, 3.2), 'gerenda', M=M) for x in np.linspace(-l / 2 + .1, l / 2 - .1, 5)]
hip(p, w, d, 3.3, 1.0, 'szurkecserep', 1.0); p.box((-1, .3, 4.95), (w - 3.9, d - 2.3, 2.3), 'vakolat'); [win(p, Matrix.Translation((-1, .3, 0)) @ M, x, 5.1, 1.5, 1.2, fr='gerenda') for a, (M, l) in enumerate(sides(w - 3.9, d - 2.3)) for x in ((-2.2, 1.6) if a % 2 == 0 else (0,))]
q = P('_', 64); P.all.remove(q); hip(q, w - 3.9, d - 2.3, 6.2, 1.9, 'szurkecserep', .9); q.bm.transform(Matrix.Translation((-1, .3, 0))); mt = bpy.data.meshes.new('t'); q.bm.to_mesh(mt); k0 = len(p.bm.faces); p.bm.from_mesh(mt); p.bm.faces.ensure_lookup_table()
for f in p.bm.faces[k0:]: f.material_index = p.mi(q.ms[f.material_index])
# arab lapostetős ház
p = P('haz_arab', 448)
for cx, cy, w, d, h in ((0, 0, 11, 10, 7), (6.8, 1.5, 6, 7, 4), (-1.5, 1, 5, 5, 10.2)):
    p.box((cx, cy, h / 2), (w, d, h), 'homok'); [p.box((cx + x * (w / 2 - .15), cy + y * (d / 2 - .15), h + .35), ((.3, d - .62, .7) if x else (w, .3, .7)), 'homok') for x, y in ((1, 0), (-1, 0), (0, 1), (0, -1))]
    for a, (M, l) in enumerate(sides(w, d)):
        n = max(int(l / 2.8), 1)
        for i in range(n):
            for z in np.arange(2, h - 1, 3.3): win(p, Matrix.Translation((cx, cy, 0)) @ M, (i - (n - 1) / 2) * 2.8, z, .8, 1.5, fr='fa', sill=False)
p.box((0, -5.05, 1.3), (1.5, .15, 2.6), 'fa'); p.lathe([(.7, 7.3), (.75, 7.6), (.75, 8.8), (.2, 9.2), (.01, 9.2)], 'feher', 12, Matrix.Translation((3.5, 2.5, 0)))
# hangár, pajta, világítótorony, gyárépület
p = P('hangar', 384); W, D = 26, 30
def arc(u, v): t = PI * u; return (-W / 2 * math.cos(t), (v - .5) * D, 3 + 7.5 * math.sin(t) ** .85)
p.sheet(arc, 24, 6, 'hullam', flip=True); [p.box((s * W / 2, 0, 1.5), (.25, D, 3), 'hullam') for s in (-1, 1)]
for s in (-1, 1): e = [arc(u, 0) for u in np.linspace(0, 1, 25)]; p.add([(x, s * D / 2 * .985, z) for x, _, z in e] + [(-W / 2, s * D / 2 * .985, 0), (W / 2, s * D / 2 * .985, 0)], [tuple(range(25)) + (26, 25)] if s > 0 else [(tuple(range(25)) + (26, 25))[::-1]], 'hullam'); [p.box((x, s * D / 2, 3), (4.6, .2, 6), 'feher') for x in (-7.2, -2.4, 2.4, 7.2)]; p.box((0, s * D / 2, 7.3), (15, .2, 1.3), 'ablak')
p = P('pajta', 256); p.box((0, 0, 2.5), (14, 9, 5), 'fa'); gable(p, 14, 9, 5, 3.2, 'hullam', 'fa', .5); p.box((0, -4.55, 2), (4, .12, 4), 'gerenda'); [p.box((x, -4.56, 2.4), (1, .1, 1), 'ablak') for x in (-4.5, 4.5)]
p = P('vilagitotorony', 256); [p.lathe([(3.1 - i * .27, i * 4), (3.1 - (i + 1) * .27, (i + 1) * 4)], 'feher' if i % 2 else 'piros', 20) for i in range(6)]; p.lathe([(1.5, 24), (2.3, 24.3), (2.3, 24.6), (.01, 24.6)], 'sotet', 20); p.lathe([(1.15, 24.6), (1.15, 26.8)], 'ablak', 12); p.lathe([(1.5, 26.8), (1.2, 27.3), (.3, 28.3), (.01, 28.9)], 'piros', 16); p.lathe([(2.25, 25.6), (2.3, 25.65), (2.25, 25.7)], 'sotet', 20)
p = P('uzem', 384); p.box((0, 0, 4), (30, 18, 8), 'beton')
for M, l in sides(30, 18): n = int(l / 4); [p.box(((i - (n - 1) / 2) * 4, .02, 5.2), (3.1, .1, 2.4), 'ablak', M=M) for i in range(n)]; [p.box(((i - (n - 1) / 2) * 4 + 2, -.1, 4), (.35, .3, 8), 'feher', M=M) for i in range(n - 1)]
[p.add([(-15, y, 8), (15, y, 8), (15, y + 4.4, 8), (-15, y + 4.4, 8), (-15, y + .2, 10.4), (15, y + .2, 10.4)], [(0, 1, 5, 4), (4, 5, 2, 3), (1, 2, 5), (3, 0, 4)], 'szurkecserep') for y in (-8.8, -4.4, 0, 4.4)]; p.box((0, -9.1, 2), (5, .2, 4), 'hullam')
o = finish(sys.argv[1], 2048)
if len(sys.argv) > 2: preview(o, sys.argv[2], 4)
