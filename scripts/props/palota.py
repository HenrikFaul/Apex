"""Díszkivilágított Duna-parti paloták (18 x 20,57 m) nappali színképpel és esti fényképpel; 2x3 mező. Használata, mint a deco.py-é."""
import deco
from deco import *
import shops
sc.render.resolution_x = 896
STY = [((.86, .74, .55), 2, 0), ((.9, .84, .72), 1, 1), ((.78, .62, .46), 0, 2), ((.88, .8, .62), 1, 0), ((.72, .72, .68), 0, 1), ((.92, .82, .66), 2, 2)]
def cyl(x, y, z0, z1, r, m, r2=None):
    bpy.ops.mesh.primitive_cone_add(vertices=20, radius1=r, radius2=r2 or r, depth=z1 - z0, location=(x, y, (z0 + z1) / 2)); o = bpy.context.object; o.data.materials.append(m); o['k'] = shops.CUR; [setattr(p, 'use_smooth', abs(p.normal.z) < .5) for p in o.data.polygons]; return o
def arch(x, y, z, r, t, d, m, n=13):
    for i in range(n): a = math.pi * (i + .5) / n; o = box((0, 0, 0), (t, d, math.pi * (r + t) / n * 1.04), m, .015); o.location = (x + math.cos(a) * (r + t / 2), y, z + math.sin(a) * (r + t / 2)); o.rotation_euler = (0, -a, 0)
def pane(x, z0, z1, w, lit, ar):
    box((x, .75, (z0 + z1) / 2 + ar * w / 4), (w + .5, .04, z1 - z0 + .5 + ar * w / 2), mat('szoba', (.95, .78, .52) if lit else (.1, .1, .11), .9), 0); g = mat('uveg', (.1, .14, .16), .06, met=.2); g.node_tree.nodes['Principled BSDF'].inputs['Alpha'].default_value = .35; box((x, .4, (z0 + z1) / 2 + ar * w / 4), (w, .02, z1 - z0 + ar * w / 2), g, 0); fr = mat('ker', (.32, .22, .14), .5)
    for q in (-.5, 0, .5): box((x + q * w * .97, .37, (z0 + z1) / 2 + ar * w / 4 * (q == 0)), (.07, .09, z1 - z0 + ar * w / 2 * (q == 0)), fr, 0)
    for z in (z0, z0 + (z1 - z0) * .68, z1): box((x, .37, z), (w, .09, .07), fr, 0)
    cu = mat('fug', (.85, .78, .66), .95)
    for s in (-1, 1): [box((x + s * (w / 2 - .06 - i * .09), .55 + .03 * (i % 2), (z0 + z1) / 2), (.08, .05, z1 - z0), cu, .02) for i in range(int(w * 2.4 * rnd.uniform(.5, 1.2)))]
    if lit: NIGHT.append((area(x, .6, z1 - .05, w, .25, 60 * rnd.uniform(.6, 1.3), rnd.choice([W1, W1, (1, .62, .32)])), 1)); (put('Chandelier_0%d' % rnd.choice([1, 3]), x, .95, z1 + .1, 0, .7) if rnd.random() < .5 else None)
def palace(k):
    c, top, gf = STY[k]; m = st('ko', c, .4); m2 = st('disz', tuple(min(1, q * 1.12) for q in c), .7); rust = mat('kvader', r=.8, tex='beige_wall_001', scale=.3, tint=tuple(min(1, q * 1.1) for q in c)); iron = mat('vas', (.015, .015, .017), .4, met=.6); dark = mat('retesz', (.05, .04, .035), .6)
    X = [-7.5, -4.5, -1.5, 1.5, 4.5, 7.5]; w = 1.45; F = [(5.9, 8.9, 1), (10.7, 13.0, 0), (14.6, 16.4, 0)]
    holes = [(x - w / 2, x + w / 2, a, b) for x in X for a, b, r in F]; ar = {(x, a) for x in X for a, b, r in F if r and k % 2 == 0}
    def wal(mm, hs, z0, z1):
        xs = sorted({-9, 9, *[q for h in hs for q in h[:2]]}); zs = sorted({z0, z1, *[q for h in hs for q in h[2:]]})
        for a, b in zip(xs, xs[1:]):
            for q, d in zip(zs, zs[1:]):
                if not any(h[0] <= (a + b) / 2 <= h[1] and h[2] <= (q + d) / 2 <= h[3] for h in hs): box(((a + b) / 2, .3, (q + d) / 2), (b - a + .002, .6, d - q + .002), mm, 0)
    wal(m, holes, 5, 17.3)
    for x in X:
        for i, (a, b, r) in enumerate(F):
            pane(x, a, b, w, rnd.random() < .6, 0)
            for s in (-1, 1): box((x + s * (w / 2 + .14), -.06, (a + b) / 2), (.24, .2, b - a + .1), m2, .03)
            box((x, -.14, a - .12), (w + .8, .38, .2), m2, .04); [box((x + s * .7, -.1, a - .35), (.16, .26, .34), m2, .04) for s in (-1, 1)]; box((x, -.08, b + .16), (w + .6, .24, .28), m2, .03)
            if i == 0:
                box((x, -.2, b + .48), (w + 1.0, .5, .12), m2, .03)
                if k % 2 == 0: arch(x, -.12, b + .54, .82, .16, .36, m2, 11)
                else:
                    for s in (-1, 1): o = box((0, 0, 0), (1.35, .42, .13), m2, .02); o.location = (x + s * .6, -.15, b + .86); o.rotation_euler = (0, s * .5, 0)
                put('marble_bust_01' if k % 3 == 0 else 'brass_vase_01', x, -.2, b + .52, 0, .8)
            if i == 1: box((x, -.2, b + .4), (w + .8, .44, .11), m2, .03); box((x, -.14, b + .2), (.3, .32, .5), m2, .05)
        for i in range(5): (box((x, -.05, 9.95 + i * .001), (.5 - i * .08, .12 + i * .03, .5 - i * .06), m2, .1) if i < 2 else None)
    P_ = [-9, -6, -3, 0, 3, 6, 9]
    for x in P_:                                                                       # óriásfélpillérek fejezettel
        if k % 3 != 1: cyl(x, -.1, 6.0, 13.3, .36, m2, .31); [box((x, -.12, z), (d, .85, h), m2, .04) for z, d, h in ((5.6, .95, .5), (5.93, .86, .14), (13.45, .8, .14), (14.0, 1.0, .16))]; [box((x + math.sin(a) * .36, -.12 - math.cos(a) * .36, 13.72), (.16, .1, .46), m2, .05) for a in (-1.2, -.6, 0, .6, 1.2)]
        else: box((x, -.08, 9.7), (.72, .34, 8.6), m2, .04); [box((x + q * .2, -.27, 9.6), (.09, .06, 7.6), m2, .02) for q in (-1, 0, 1)]; box((x, -.14, 13.85), (.95, .5, .42), m2, .06)
        box((x, -.1, 15.7), (.6, .3, 2.6), m2, .04)
    for z, d, h in ((5.15, .55, .3), (10.25, .4, .2), (14.2, .6, .2), (17.3, .5, .25), (17.62, 1.0, .2), (17.85, 1.25, .16)): box((0, .1 - d / 2, z), (18, d, h), m2, .04)
    for i in range(45): box((-8.8 + i * .4, -.55, 17.44), (.2, .5, .22), m2, .02)
    if top == 0: [cyl(-8.8 + i * .4, -.3, 18.0, 18.75, .1, m2, .07) for i in range(45)]; box((0, -.3, 18.85), (18, .4, .16), m2, .03); [box((x, -.3, 18.4), (.5, .45, 1.0), m2, .04) for x in P_]; [put('antique_ceramic_vase_01', x, -.3, 18.95, 0, 2) for x in P_]
    if top == 1:
        rf = mat('teto', (.12, .17, .16), .5, met=.3); box((0, 1.0, 19.1), (18, 1.6, 2.3), rf, .1); box((0, .1, 20.25), (18, .3, .14), m2, .03)
        for x in X: box((x, -.05, 19.0), (1.5, .8, 1.9), m2, .06); box((x, -.48, 18.95), (.85, .03, 1.2), mat('uv', (.12, .14, .16), .1), 0); arch(x, -.45, 19.6, .45, .22, .2, m2, 9); NIGHT.append((spot(x, -2.2, 18.2, x, -.4, 19.2, 40, W1, 60), 1))
    if top == 2:
        for s in (-1, 1): o = box((0, 0, 0), (5.2, .8, .3), m2, .04); o.location = (s * 2.35, -.3, 19.0); o.rotation_euler = (0, s * .36, 0)
        box((0, .2, 18.6), (8.6, .3, 1.2), m, .02); arch(0, -.1, 18.35, .4, .2, .3, m2, 11); [box((s * 6.8, -.2, 18.35), (4.4, .4, .9), m2, .05) for s in (-1, 1)]; put('horse_statue_01', -6.8, -.2, 18.8, 0, 7); put('horse_statue_01', 6.8, -.2, 18.8, 180, 7)
    # földszint: árkádos kávéház, bolt vagy szálloda
    wal(rust, [(x - 1.05, x + 1.05, .2, 4.1) for x in X], 0, 5)
    for x in X:
        arch(x, -.05, 3.15, 1.0, .3, .3, m2, 13)
        for s in (-1, 1): o = box((x + s * .82, .1, 3.98), (.46, .5, .5), rust, .02)
        box((x, .35, 3.12), (2.1, .1, .1), iron, 0); [box((x + q, .35, 2.1), (.06, .09, 3.9), iron, 0) for q in (-1, 0, 1)]
    wn = st('bent', [(.5, .28, .16), (.8, .68, .5), (.35, .42, .36)][gf]); box((0, 4.6, 2.3), (18, .1, 4.6), wn, 0); box((0, 2.4, .1), (18, 4.6, .12), mat('pad', r=.25, tex='marble_tiles', scale=.6), 0); box((0, 2.6, 4.5), (18, 4.2, .1), st('mny', (.8, .74, .66)), 0)
    for i, x in enumerate(X):
        put('Chandelier_0%d' % (1 + 2 * (i % 2)), x, 2.0, 4.3, 0, 1.2); NIGHT.append((area(x, 2, 4.2, 1.8, 2.5, 230, W1), 1))
        if gf != 1: put('round_wooden_table_02', x, 1.1, .15); put('dining_chair_02', x - .72, 1.1, .15, 90); put('dining_chair_02', x + .72, 1.1, .15, -90); human([4, 6, 7, 5][(i + k) % 4], x - .68, 1.1, .12, 90); (human([5, 7, 4, 6][i % 4], x + .68, 1.1, .12, -90) if i % 2 else None); put(rnd.choice(['fancy_picture_frame_02', 'ornate_mirror_01']), x, 4.5, 2.5, 0, 1.7)
        else: put('sofa_02', x, 2.2, .15, 0, .95); put('ceramic_vase_01', x + .8, 1.2, .15, 0, 2); human([0, 1, 2, 3][i % 4], x - .3, 1.2, .15, 170 if i % 2 else 10); put('hanging_picture_frame_01', x, 4.5, 2.4, 0, 1.6)
        for s in (-1, 1): put('potted_plant_02' if s < 0 else 'potted_plant_01', x + s * 1.5, -.7, 0, 50 * i, 1.0) if (i + s) % 2 else None
    for x in P_:                                                                       # díszvilágítás: talajból és a párkányokról felfelé
        for z, t, e in ((.3, 4.6, 520), (5.4, 13.5, 1500), (14.4, 17.4, 420), (17.9, 20.2, 110)): NIGHT.append((spot(max(-8.8, min(8.8, x)), -1.25, z, x, -.1, t, e, rnd.choice([(1, .66, .3), (1, .7, .36)]), 50), 1))
    for x in X: NIGHT.append((spot(x, -1.0, 5.45, x, .2, 9.4, 380, (1, .72, .4), 62), 1)); NIGHT.append((area(x, -1.1, 17.0, 2.2, .1, 30, (1, .68, .34), math.radians(-160)), 1))
if __name__ == '__main__':
    BASE = shops.OUT; sc.cycles.samples = int(os.environ.get('SPP', 40)); sc.render.resolution_y = 1024; sc.view_settings.look = 'High Contrast'; sc.view_settings.exposure = .1; cam.data.sensor_fit = 'VERTICAL'; cam.location = (0, -80, 10.285); cam.rotation_euler = (math.pi / 2, 0, 0); cam.data.type = 'ORTHO'; cam.data.ortho_scale = 20.57
    if sys.argv[5] == '--ossze': deco.merge(BASE)
    else: deco.shoot(BASE, palace)
