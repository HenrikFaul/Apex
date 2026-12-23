"""Pasztell art deco szállodák homlokzata (14 x 16 m) nappali színképpel és esti fényképpel; 2x3 mező.
Használat: deco.py <makehuman-data/package> <ki (végződés nélkül)> <modellek> <textúrák> <sorszámok | --ossze> <zen-dots.ttf>  -> ki.webp, ki-n.webp"""
from shops import *
import shops
TTF = bpy.data.fonts.load(sys.argv[6]); W, FL = 14.0, [4.0, 7.1, 10.2, 13.3]; NIGHT = []   # NIGHT: csak az esti képen égő fények
STY = [('THE PALOMA', (.93, .55, .52), (.98, .93, .86), (1, .12, .45), (.05, .85, .9)), ('HOTEL AZUL', (.42, .72, .78), (.97, .96, .92), (.05, .75, 1), (1, .15, .5)), ('CASA MAR', (.96, .82, .52), (.99, .96, .9), (1, .35, .06), (1, .08, .4)),
       ('LAGUNA INN', (.55, .8, .68), (.98, .97, .93), (.05, 1, .6), (1, .3, .08)), ('EL FLAMENCO', (.94, .68, .74), (.6, .82, .82), (1, .08, .4), (.1, .6, 1)), ('OCEAN PEARL', (.93, .91, .86), (.4, .68, .74), (.25, .45, 1), (.05, .95, .85))]
def st(n, c, s=.55): return mat(n, r=.75, tex='painted_plaster_wall', scale=s, tint=c)
def text(t, x, y, z, size, m, rot=0, vert=False, ext=.05):
    for i, ch in enumerate(t if vert else [t]):
        c = bpy.data.curves.new('t', 'FONT'); c.body = ch; c.font = TTF; c.size = size; c.extrude = ext; c.align_x = 'CENTER'; c.align_y = 'CENTER'; o = bpy.data.objects.new('t', c); o.data.materials.append(m); o.location = (x, y, z - i * size * 1.08); o.rotation_euler = (math.pi / 2, 0, 0); link(o)
def neon(n, c): m = mat(n, tuple(.35 + .6 * q for q in c), .3, 4); m['neon'] = 1; m.node_tree.nodes['Principled BSDF'].inputs['Emission Color'].default_value = (*c, 1); return m
def bar(x0, x1, y, z, m, t=.05): box(((x0 + x1) / 2, y, z), (x1 - x0, t, t), m, .015)
def win(x0, x1, z0, z1, fr, lit, k):
    box(((x0+x1)/2, .62, (z0+z1)/2), (x1-x0+.4, .04, z1-z0+.4), mat('szoba', (.9, .8, .62) if lit else (.12, .13, .15), .9)); g = mat('uveg', (.12, .2, .24), .06, met=.2); g.node_tree.nodes['Principled BSDF'].inputs['Alpha'].default_value = .38
    box(((x0+x1)/2, .3, (z0+z1)/2), (x1-x0, .02, z1-z0), g, 0); n = max(2, round((x1-x0) / .75))
    for i in range(n + 1): box((x0 + (x1-x0) * i / n, .28, (z0+z1)/2), (.055, .08, z1-z0), fr, 0)
    for z in (z0, z1, z0 + (z1-z0) * .72): box(((x0+x1)/2, .28, z), (x1-x0, .08, .055), fr, 0)
    cu = mat('fuggony', rnd.choice([(.9, .86, .78), (.8, .5, .42), (.55, .7, .72)]), .95)
    for s in (-1, 1):
        w = (x1-x0) * rnd.uniform(.12, .34)
        for i in range(int(w / .09)): box(((x0 if s > 0 else x1) + s * (.05 + i * .09), .42 + .03 * (i % 2), (z0+z1)/2), (.08, .05, z1-z0), cu, .02)
    if lit: NIGHT.append((area((x0+x1)/2, .45, z1 - .05, x1-x0, .2, 44 * rnd.uniform(.6, 1.3), rnd.choice([W1, W2, W1, (1, .6, .4)])), 1)); (put(rnd.choice(['potted_plant_04', 'ceramic_vase_01', 'modern_ceiling_lamp_01']), (x0+x1)/2 + rnd.uniform(-.4, .4), .45, z0 + .05, 0, .8) if rnd.random() < .7 else None)
def wall(m, holes, z0, z1, x0=-W/2, x1=W/2):
    xs = sorted({x0, x1, *[q for h in holes for q in h[:2]]}); zs = sorted({z0, z1, *[q for h in holes for q in h[2:]]})
    for a, b in zip(xs, xs[1:]):
        for c, d in zip(zs, zs[1:]):
            if not any(h[0] <= (a+b)/2 <= h[1] and h[2] <= (c+d)/2 <= h[3] for h in holes): box(((a+b)/2, .25, (c+d)/2), (b-a+.002, .5, d-c+.002), m, 0)
def hotel(k):
    name, c1, c2, n1, n2 = STY[k]; m1, m2 = st('f1', c1), st('f2', c2); a, b = neon('n1', n1), neon('n2', n2); fr = mat('keret', (.95, .95, .93), .4)
    pat = [[(-6.3, -3.9), (-3.5, -1.7), (1.7, 3.5), (3.9, 6.3)], [(-6.6, -1.8), (1.8, 6.6)], [(-6.2, -4.6), (-4.0, -2.0), (2.0, 4.0), (4.6, 6.2)]][k % 3]; ho = [(x0, x1, z + .75, z + 2.35) for z in FL[:3] for x0, x1 in pat]
    wall(m1, ho, 4, 14.3)
    for x0, x1, z0, z1 in ho: win(x0, x1, z0, z1, fr, rnd.random() < .72, k)
    for z in FL[:3]:                                                                   # szemöldökpárkányok, sávok, neoncsövek
        for s in (-1, 1):
            box((s * 4.2, -.35, z + 2.55), (5.4, .75, .13), m2, .06); bar(s * 4.2 - 2.65, s * 4.2 + 2.65, -.75, z + 2.55, a if k % 2 else b)
            for i in range(3): box((s * 4.2, -.03, z + .55 - i * .14), (5.2, .1, .06), m2, .02)
    for i in range(3): box((0, .1, 13.55 + i * .28), (W - i * .5, .5 + .2 * i, .16), m2, .04)
    bar(-6.8, 6.8, -.3, 14.2, b)
    for s in (-1, 1): box((s * 6.85, -.05, 9.1), (.3, .4, 10.2), m2, .12); [box((s * (1.45 + i * .13), -.06, 9), (.05, .3, 9.6), m2, .02) for i in range(2)]
    box((0, -.35, 10), (2.3, .9, 12), m2, .3); box((0, -.6, 10.2), (1.5, .6, 11.6), m1, .2)                    # középső torony a felirattal
    for s in (-1, 1): box((s * .98, -.84, 9.9), (.05, .05, 11.2), a, .02)
    L = name.replace('THE ', '').replace('HOTEL ', '').replace('EL ', ''); sz = min(1.15, 9.6 / len(L) / 1.08); text(L, 0, -.98, 14.6 - sz / 2, sz, a, vert=True)
    if k % 2 == 0: [box((s * 5.0, -.6, z + .25), (3.0, 1.1, .1), m2, .05) for z in FL[:3] for s in (-1, 1)]; [box((s * 5.0, -1.12, z + .6 + j * .22), (3.0, .035, .035), fr, 0) for z in FL[:3] for s in (-1, 1) for j in range(3)]; [box((s * 5 - 1.5 + i * .5, -1.12, z + .7), (.035, .035, .9), fr, 0) for z in FL[:3] for s in (-1, 1) for i in range(7)]
    # földszint: kávéház terasszal
    wn = st('bent', (.95, .85, .7)); box((0, 4.2, 2), (14, .1, 4), wn, 0); box((0, 2, .05), (14, 5, .1), mat('pad', r=.25, tex='marble_tiles', scale=.6), 0); box((0, 2.4, 3.95), (14, 4.4, .1), wn, 0)
    for x in (-6.8, -4.1, -1.35, 1.35, 4.1, 6.8): box((x, .1, 1.95), (.42, .5, 3.9), m2, .14)
    box((0, .0, 3.75), (14, .6, .55), m1, .05); aw = [mat('p%d' % i, q, .9) for i, q in enumerate((c1 if k != 5 else c2, (.95, .94, .9)))]
    for s in (-1, 1):
        for i in range(12): o = box((s * 4.2 - 2.65 + i * .48, -.75, 3.25), (.48, 1.4, .03), aw[i % 2], 0); [setattr(v, 'co', Vector((v.co.x, v.co.y, v.co.z + (v.co.y + .1) * .4))) for v in o.data.vertices]; box((s * 4.2 - 2.65 + i * .48, -1.45, 2.62), (.48, .02, .2), aw[i % 2], 0)
    box((0, -.9, 3.5), (3.0, 2.0, .22), m2, .1); bar(-1.45, 1.45, -1.92, 3.5, a, .06); text(name, 0, -1.95, 3.85, .34, b)
    for i, x in enumerate((-5.6, -2.9, 2.9, 5.6)): put('round_wooden_table_02', x, -.75, .05, 0, .95); put('dining_chair_02', x - .7, -.75, .05, 90, .95); put('dining_chair_02', x + .7, -.75, .05, -90, .95); (human([4, 6, 7, 5][(i + k) % 4], x - .68, -.75, .02, 90, .97) if (i + k) % 3 else None); (human([5, 7, 4, 6][(i + k) % 4], x + .68, -.75, .02, -90, .97) if (i + k) % 2 else None); put('potted_plant_04', x, -.75, .76)
    human(k % 4, .35, -1.6, .02, 160 + k * 9); human((k + 1) % 4, -.5, 1.2, .1, 10); box((4.2, 3.6, .65), (4.6, .6, 1.1), mat('pult', r=.3, tex='oak_veneer_01', scale=.8), .03); [put('hanging_picture_frame_02', x, 4.12, 2.2, 0, 1.6) for x in (-5, -2.6)]; [put('wine_bottles_01', 2.6 + i * .7, 4.0, z) for i in range(5) for z in (1.6, 2.2)]
    for s in (-1, 1): put('potted_plant_01', s * 1.35, -1.6, 0, 40 * s, 1.15); put('potted_plant_02', s * 6.6, -1.3, 0, 40 * s, 1.3)
    for x in (-5.4, -2.7, 0, 2.7, 5.4): NIGHT.append((area(x, 2, 3.8, 1.8, 2.5, 150, W1), 1)); NIGHT.append((area(x, -.8, 2.95, 1.6, .5, 22, W1), 1))
    for x in (-6.7, -1.3, 1.3, 6.7): NIGHT.append((spot(x, -1.1, 4.1, x * .98, .3, 13, 900, tuple(.35 + .65 * q for q in (n2 if abs(x) > 3 else n1)), 42), 1))
def merge(BASE):
    for suf, z in (('', 1024), ('-n', 512)):
        M = 'RGB' if suf else 'RGBA'; A = Image.new(M, (2 * z, 3 * z)); [A.paste(Image.open(f'{BASE}{suf}_{k}.png').convert(M).resize((z, z), Image.LANCZOS), (k % 2 * z, k // 2 * z)) for k in range(6)]; A.save(f'{BASE}{suf}.webp', quality=88, method=6)
def shot(f): sc.render.filepath = f; bpy.ops.render.render(write_still=True)
DAY = []                                                                               # csak nappal világító fények
def shoot(BASE, build):
    for k in map(int, sys.argv[5].split(',')):
        shops.CUR = k; NIGHT.clear(); DAY.clear(); rnd.seed(k + 11); build(k); bg = w.node_tree.nodes['Background']
        sky = [] if DAY else [area(0, -14, 24, 28, 12, 6000, (1, .97, .93), math.radians(38)), area(0, -22, 5, 28, 12, 2300, (.95, .97, 1), math.pi / 2)]
        em = [m for m in bpy.data.materials if m.get('neon')]; bg.inputs[0].default_value = (.5, .52, .55, 1)
        for l, _ in NIGHT: l.hide_render = True
        for m in em: m.node_tree.nodes['Principled BSDF'].inputs['Emission Strength'].default_value = 0
        sc.render.film_transparent = True; sc.render.image_settings.color_mode = 'RGBA'; shot(f'{BASE}_{k}.png'); sc.render.film_transparent = False
        for l in sky + DAY: l.hide_render = True
        for l, _ in NIGHT: l.hide_render = False
        for m in em: m.node_tree.nodes['Principled BSDF'].inputs['Emission Strength'].default_value = m.get('este', 7); m['neon'] = 0
        bg.inputs[0].default_value = (.0, .0, .0, 1); shot(f'{BASE}-n_{k}.png'); print('KESZ', k, flush=True)
        for o in list(COLL.objects):
            if o is not cam: bpy.data.objects.remove(o)
if __name__ == '__main__':
    BASE = shops.OUT; sc.cycles.samples = int(os.environ.get('SPP', 40)); sc.render.resolution_x, sc.render.resolution_y = 896, 1024; sc.view_settings.exposure = .1; sc.view_settings.look = 'High Contrast'; cam.data.sensor_fit = 'VERTICAL'
    cam.location = (0, -70, 8); cam.rotation_euler = (math.pi / 2, 0, 0); cam.data.type = 'ORTHO'; cam.data.ortho_scale = 16
    merge(BASE) if sys.argv[5] == '--ossze' else shoot(BASE, hotel)
