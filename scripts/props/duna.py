"""A Duna túlpartja és a lánchíd: Országház (268 x 100 m), hídelevnézet (300 x 50 m), hídkapu (24 x 48 m) átlátszó háttérrel, nappal és este.
Használata, mint a deco.py-é, a sorszám: 0 Országház, 1 híd oldalról, 2 hídkapu; --ossze: 2048 x 1408-as kép."""
from deco import *
import deco, shops
def cone(x, y, z0, z1, r, r2, m, n=16, sm=True):
    bpy.ops.mesh.primitive_cone_add(vertices=n, radius1=r, radius2=r2, depth=z1 - z0, location=(x, y, (z0 + z1) / 2)); o = bpy.context.object; o.data.materials.append(m); o['k'] = shops.CUR; [setattr(p, 'use_smooth', sm and abs(p.normal.z) < .9) for p in o.data.polygons]; return o
def spire(x, y, z, h, r, m, dk): box((x, y, z + h * .2), (r * 2, r * 2, h * .4), m, .1); cone(x, y, z + h * .4, z + h, r * 1.15, .03, dk or m, 8, False); [cone(x + a * r, y + b * r, z + h * .38, z + h * .6, r * .28, .02, m, 6) for a in (-1, 1) for b in (-1, 1)]
def lancet(x, y, z0, z1, w, m, g):                                                     # csúcsíves ablak kőráccsal
    box((x, y - .05, (z0 + z1) / 2), (w, .3, z1 - z0), g, 0)
    for s in (-1, 1): box((x + s * w * .54, y - .25, (z0 + z1) / 2), (w * .16, .6, z1 - z0), m, .03); o = box((0, 0, 0), (w * .75, .6, w * .16), m, .02); o.location = (x + s * w * .27, y - .25, z1 + w * .22); o.rotation_euler = (0, s * .85, 0)
    box((x, y - .22, (z0 + z1) / 2), (w * .09, .3, z1 - z0), m, 0); box((x, y - .22, z0 + (z1 - z0) * .6), (w, .3, w * .09), m, 0)
def roof(x0, x1, y0, y1, z0, z1, m, i=0):
    ym = (y0 + y1) / 2; me = bpy.data.meshes.new('r'); me.from_pydata([(x0, y0, z0), (x1, y0, z0), (x1, y1, z0), (x0, y1, z0), (x0 + i, ym, z1), (x1 - i, ym, z1)], [], [(0, 1, 5, 4), (2, 3, 4, 5), (1, 2, 5), (3, 0, 4)]); me.materials.append(m); link(bpy.data.objects.new('r', me))
def parliament():
    ko = st('ko', (.9, .82, .68), .08); dk = mat('teto', (.17, .075, .05), .6, tex='large_grey_tiles', scale=.5, tint=(.45, .2, .13)); g = mat('abl', (.07, .06, .05), .1); lit = [glow('ab%d' % i, c, e) for i, (c, e) in enumerate((((1, .62, .25), 1.6), ((1, .72, .4), 1.1)))]; NIGHT_M.extend(lit)
    rw = lambda: rnd.choice([g, g, lit[0], lit[1]]); box((0, 4, 1), (272, 12, 6), ko, .2); box((0, -4, -1), (272, 6, 3), ko, .2)
    def bays(x0, x1, y, zt, step=5.2, rows=((5, 9.6), (11.6, 18.6), (20.4, 23.2))):
        n = round((x1 - x0) / step); box(((x0 + x1) / 2, y + 7, zt / 2), (x1 - x0, 14, zt), ko, 0)
        for z in (4.2, 10.6, 19.6, zt - .4): box(((x0 + x1) / 2, y - .2, z), (x1 - x0, .9, .5), ko, .05)
        for i in range(n + 1): x = x0 + (x1 - x0) * i / n; box((x, y - .7, zt * .47), (1.0, 1.5, zt * .94), ko, .1); box((x, y - 1.1, zt * .25), (1.2, 1.7, zt * .5), ko, .1); spire(x, y - .7, zt - 1, 9.5, .62, ko, ko)
        for i in range(n):
            x = x0 + (x1 - x0) * (i + .5) / n
            for a, b in rows:
                if b < zt: [lancet(x + q * 1.05, y, a, b, 1.35, ko, rw()) for q in (-1, 1)]
            box((x, y - .35, zt + .9), (step - 1, .3, .16), ko, 0); [box((x - 1.8 + q * .6, y - .35, zt + .45), (.16, .2, .9), ko, 0) for q in range(7)]
    for s in (-1, 1):
        a, b = sorted((s * 29.5, s * 116)); bays(a, b, 0, 25); roof(a, b, 0, 15, 25, 38, dk); [spire(a + (b - a) * (i + .5) / 9, 5.5, 31, 9, .8, ko, dk) for i in range(9)]; box(((a + b) / 2, 7.5, 38.1), (b - a, .3, .5), ko, 0)
        for c in (47, 125): x = s * c; bays(x - 9, x + 9, -2.5, 31, 4.5, ((5, 9.6), (11.6, 18.6), (21, 28))); roof(x - 9, x + 9, -2.5, 15, 31, 50, dk, 6); [spire(x + q * 9, -2.2, 29, 20, 1.35, ko, dk) for q in (-1, 1)]
        x = s * 25; bays(x - 5, x + 5, -4, 44, 5, ((5, 9.6), (11.6, 18.6), (21, 29), (32, 41))); spire(x, 1, 44, 28, 3.6, ko, dk); [spire(x + q * 5, -3.8, 42, 13, .9, ko, ko) for q in (-1, 1)]
    bays(-20, 20, -3, 34, 5, ((5, 9.6), (11.6, 18.6), (21, 31))); roof(-20, 20, -3, 14, 34, 45, dk, 4)
    for z0, z1, r in ((34, 41, 14.5), (41, 57, 11.5)):
        cone(0, 8, z0, z1, r, r, ko, 16, False)
        for i in range(16): a = i / 16 * 6.2832; X_, Y_ = math.sin(a) * r, 8 - math.cos(a) * r; spire(X_, Y_, z1 - 5, 14 if r > 12 else 10, .75, ko, ko); box((X_, Y_, (z0 + z1) / 2), (1.3, 1.3, z1 - z0), ko, .1)
    for i in range(-3, 4): a = (i + .5) / 16 * 6.2832; lancet(math.sin(a) * 11.4, 8 - math.cos(a) * 11.6, 44, 53, 1.9 * math.cos(a) + .1, ko, lit[0])
    bpy.ops.mesh.primitive_uv_sphere_add(segments=32, ring_count=20, radius=1, location=(0, 8, 57)); o = bpy.context.object; o.scale = (11.2, 11.2, 19); o.data.materials.append(dk); o['k'] = shops.CUR
    for i in range(16):
        a = (i + .5) / 16 * 6.2832; pr = [(11.6 * math.cos(t), 57 + 19.4 * math.sin(t)) for t in np.linspace(0, 1.45, 9)]
        for (r0, z0), (r1, z1) in zip(pr, pr[1:]): c = bpy.data.curves.new('b', 'CURVE'); c.dimensions = '3D'; c.bevel_depth = .28; sp = c.splines.new('POLY'); sp.points.add(1); sp.points[0].co = (math.sin(a) * r0, 8 - math.cos(a) * r0, z0, 1); sp.points[1].co = (math.sin(a) * r1, 8 - math.cos(a) * r1, z1, 1); o = bpy.data.objects.new('b', c); c.materials.append(ko); link(o)
    cone(0, 8, 75, 82, 2.4, 2.1, ko, 12); [spire(math.sin(a) * 2.6, 8 - math.cos(a) * 2.6, 78, 6, .35, ko, ko) for a in np.linspace(0, 6.28, 9)]; cone(0, 8, 82, 97, 2.2, .05, dk, 12)
    for x in range(-132, 133, 6): NIGHT.append((spot(x, -13, 0, x, 0, 17, 30000, (1, .62, .27), 70), 1))
    for x in (-125, -47, 47, 125): NIGHT.append((spot(x, -26, 20, x, 2, 40, 60000, (1, .66, .32), 45), 1))
    for x in range(-114, 115, 9): NIGHT.append((spot(x, -8, 26, x, 6, 34, 5000, (1, .55, .28), 80), 1))
    for x in (-40, -14, 14, 40): NIGHT.append((spot(x, -45, 34, x * .1, 8, 62, 200000, (1, .68, .35), 36), 1))
    for s in (-1, 1): NIGHT.append((spot(s * 25, -24, 32, s * 25, 0, 54, 90000, (1, .66, .32), 40), 1))
def lamp(x, y, z, h=5): cone(x, y, z, z + h, .14, .09, IR, 8); g = GL; [bpy.ops.mesh.primitive_uv_sphere_add(segments=12, ring_count=8, radius=.34, location=(x + q * .7, y, z + h + (.5 if q == 0 else 0))) or (bpy.context.object.data.materials.append(g), bpy.context.object.__setitem__('k', shops.CUR)) for q in (-1, 0, 1)]
def chain(p0, p1, sag, r, m, y, n=26, hang=None):
    pts = [(p0[0] + (p1[0] - p0[0]) * t, p0[1] + (p1[1] - p0[1]) * t - sag * 4 * t * (1 - t)) for t in np.linspace(0, 1, n + 1)]
    for q in (0, 1.3): c = bpy.data.curves.new('l', 'CURVE'); c.dimensions = '3D'; c.bevel_depth = r; sp = c.splines.new('POLY'); sp.points.add(n); [setattr(sp.points[i], 'co', (x, y, z + q, 1)) for i, (x, z) in enumerate(pts)]; c.materials.append(m); link(bpy.data.objects.new('l', c))
    for i, (x, z) in enumerate(pts): box((x, y, z + .65), (.5, .5, 2.0), m, 0); (box((x, y, (z + hang) / 2), (.14, .14, max(.1, z - hang)), m, 0) if hang is not None and z > hang else None); (box((x, y - .3, z + 2.0), (.3, .3, .3), GL, 0))
def tower(x, side):
    ko = st('kko', (.88, .82, .7), .12); ru = mat('kv', r=.85, tex='beige_wall_001', scale=.12, tint=(.95, .88, .74)); w = 11 if side else 20
    if side: box((x, 0, 14), (w, 14, 60), ru, .3)
    else:
        for s in (-1, 1): box((x + s * 7.2, 0, 14), (5.6, 10, 60), ru, .3)
        box((x, 0, 37), (19.8, 10.3, 14), ru, .3); [setattr(o := box((0, 0, 0), (1.5, 10.4, 1.8), ko, .05), 'location', (x + math.cos(a) * 5.1, 0, 27 + math.sin(a) * 5.1)) or setattr(o, 'rotation_euler', (0, -a, 0)) for a in np.linspace(.12, math.pi - .12, 11)]; box((x, 0, 33.6), (2.4, 11, 4.2), ko, .15)
    for z, d, h in ((14, 1.4, 1.0), (26 if side else 36.4, .9, .7), (41.6, 1.6, .9), (42.8, 2.6, .8), (44.6, 1.2, 1.6)): box((x, 0, z), (w + d, (14 if side else 10) + d, h), ko, .12)
    for s in (-1, 1): box((x + s * (w / 2 - .9), -(7 if side else 5) - .1, 27), (1.6, .5, 26), ko, .1)
    if side: arch_ = box((x, -7.1, 24), (3.4, .4, 9), mat('mely', (.3, .27, .22), .9), .1)
def bridge(kind):
    global IR, GL
    IR = mat('vas', (.10, .13, .12), .5, met=.4); GL = glow('gomb', (1, .74, .42), 9); GL['neon'] = 0; NIGHT_M.append(GL)
    if kind == 1:
        for x in (-75, 75): tower(x, True); [NIGHT.append((spot(x + q, -30, 9, x, -6, 30, 120000, (1, .66, .3), 50), 1)) for q in (-9, 9)]
        for y in (-7,): chain((-75, 38), (75, 38), 24, .32, IR, y, 34, 12); chain((-150, 14), (-75, 38), 5, .32, IR, y, 17, 12); chain((75, 38), (150, 14), 5, .32, IR, y, 17, 12)
        box((0, 0, 11), (300, 14, 1.6), IR, 0); box((0, -7.2, 11.2), (300, .5, 2.2), IR, 0); [box((-150 + i * 2.5, -7.4, 13), (.12, .12, 1.5), IR, 0) for i in range(121)]; box((0, -7.4, 13.8), (300, .16, .16), IR, 0); [lamp(-144 + i * 18, -7.2, 12.2) for i in range(17) if abs(abs(-144 + i * 18) - 75) > 7]
        for i in range(60): x = -147.5 + i * 5; box((x, -7.5, 10.1), (.5, .3, .3), GL, 0)
        for i in range(12): NIGHT.append((area(-137 + i * 25, -10, 8.5, 20, 1, 2500, (1, .66, .32), math.radians(150)), 1))
    else: tower(0, False); [NIGHT.append((spot(q, -24, 13, q * .7, -4, 30, 90000, (1, .66, .3), 60), 1)) for q in (-9, 9)]; NIGHT.append((area(0, 0, 25, 8, 6, 1500, W1), 1))
NIGHT_M = []
FRAME = [(268, 100, 46, 1), (300, 50, 21, 2), (24, 48, 22, 0)]                          # szélesség, magasság, középmagasság
def build(k):
    NIGHT_M.clear(); W_, H_, zc, _ = FRAME[k]; cam.data.ortho_scale = W_; cam.data.sensor_fit = 'HORIZONTAL'; cam.location = (0, -200, zc); cam.data.clip_end = 600; sc.render.resolution_x = 2048 if k < 2 else 512; sc.render.resolution_y = round(sc.render.resolution_x * H_ / W_)
    parliament() if k == 0 else bridge(k); [(m.__setitem__('neon', 1), m.__setitem__('este', 1.6 if k == 0 else 6)) for m in NIGHT_M]; a = bpy.data.lights.new('nap', 'SUN'); a.energy = 1.6; a.angle = .6; o = bpy.data.objects.new('nap', a); o.rotation_euler = (.9, .25, .3); link(o); DAY.append(o)
DAY = deco.DAY
if __name__ == '__main__':
    BASE = shops.OUT; sc.cycles.samples = int(os.environ.get('SPP', 40)); sc.view_settings.look = 'High Contrast'; sc.view_settings.exposure = .1; cam.rotation_euler = (math.pi / 2, 0, 0); cam.data.type = 'ORTHO'
    if sys.argv[5] == '--ossze':
        for suf, z in (('', 1), ('-n', 2)):
            M = 'RGBA'; A = Image.new(M, (2048 // z, 2048 // z))
            for k, b in ((0, (0, 0, 2048, 764)), (1, (0, 768, 2048, 1109)), (2, (0, 1112, 468, 2048))): A.paste(Image.open(f'{BASE}{suf}_{k}.png').convert(M).resize(((b[2] - b[0]) // z, (b[3] - b[1]) // z), Image.LANCZOS), (b[0] // z, b[1] // z))
            (A if not suf else A.convert('RGB')).save(f'{BASE}{suf}.webp', quality=90, method=6)
    else: shoot(BASE, build)
