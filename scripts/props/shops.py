"""Kivilágított üzletsor: 8 kirakat (12 x 5 m) Cycles-szel renderelve, 2x4 mezős kép. Használat: shops.py ki.webp"""
import bpy, sys, math, random; from mathutils import Vector; from PIL import Image; import os
random.seed(11); sc = bpy.context.scene
for o in list(bpy.data.objects): bpy.data.objects.remove(o)
def M(n, c, r=.5, e=0, met=0, tr=0):
    m = bpy.data.materials.new(n); m.use_nodes = True; b = m.node_tree.nodes['Principled BSDF']; b.inputs['Base Color'].default_value = (*c, 1); b.inputs['Roughness'].default_value = r; b.inputs['Metallic'].default_value = met
    b.inputs['Emission Color'].default_value = (*c, 1); b.inputs['Emission Strength'].default_value = e; return m
import bmesh
UNIT = {}
def unit(kind, *a):
    if (kind, a) not in UNIT:
        b = bmesh.new()
        if kind == 'box': bmesh.ops.create_cube(b, size=1)
        elif kind == 'ball': bmesh.ops.create_uvsphere(b, u_segments=20, v_segments=12, radius=1)
        else: bmesh.ops.create_cone(b, cap_ends=True, segments=a[0], radius1=1, radius2=a[1], depth=1)
        for f in b.faces: f.smooth = kind != 'box' and len(f.verts) < 5
        UNIT[kind, a] = b
    return UNIT[kind, a]
def put(kind, a, c, d, m):
    me = bpy.data.meshes.new('m'); unit(kind, *a).to_mesh(me); me.materials.append(m); o = bpy.data.objects.new('o', me); o.location = c; o.scale = d; sc.collection.objects.link(o); return o
def box(c, d, m, bev=0): return put('box', (), c, d, m)
def cyl(c, r, h, m, v=20, r2=None): return put('cyl', (v, round((r if r2 is None else r2) / r, 2)), c, (r, r, h), m)
def ball(c, r, m, s=(1, 1, 1)): return put('ball', (), c, tuple(r * q for q in s), m)
dark, steel, wood, white = M('d', (.02, .022, .026), .35, met=.6), M('s', (.5, .5, .52), .25, met=1), M('w', (.23, .12, .06), .5), M('f', (.8, .78, .74), .6)
rc = lambda s=.7, v=.7: __import__('colorsys').hsv_to_rgb(random.random(), s * random.uniform(.5, 1), v * random.uniform(.5, 1))
pool = [M('p%d' % i, rc(), .4) for i in range(28)]; P = lambda: random.choice(pool)
T = [((1, .72, .42), 'polc'), ((1, .86, .7), 'ruha'), ((1, .62, .3), 'bar'), ((.75, .9, 1), 'telefon'), ((1, .35, .75), 'jatek'), ((1, .6, .28), 'ramen'), ((.95, .95, 1), 'auto'), ((1, .78, .5), 'ekszer')]
def mannequin(x, y, m, m2): cyl((x, y, 1.25), .19, .7, m, r2=.24); cyl((x, y, .55), .17, .85, m2, r2=.2); ball((x, y, 1.86), .11, white, (1, 1, 1.25)); cyl((x, y, 1.7), .05, .2, white); [cyl((x + s * .26, y, 1.25), .05, .68, m) for s in (-1, 1)]; cyl((x, y, .06), .3, .05, steel)
for k, (lc, kind) in enumerate(T):
    X = k * 40; wall = M('fal%d' % k, tuple(c * .55 for c in lc), .8); acc = M('acc%d' % k, rc(.8, .8), .4); lamp = M('l%d' % k, lc, .5, 9); tube = M('t%d' % k, [(1, .2, .12), (.2, .9, 1), (1, .2, .7), (.3, 1, .5), (.5, .3, 1), (1, .5, .1), (1, .1, .08), (1, .8, .3)][k], .5, 14)
    box((X, 5, 2.4), (12, .1, 5), wall); box((X, 2.5, 0), (12, 5, .08), M('pad%d' % k, (.16, .13, .11), .15)); box((X, 2.5, 4.02), (12, 5, .08), white)
    for s in (-1, 1): box((X + s * 5.98, 2.5, 2.4), (.08, 5, 5), wall)
    # keret, eresz, fénycső
    box((X, -.02, 4.5), (12, .35, 1.0), dark, .03); box((X, -.25, 4.02), (11.8, .7, .1), dark, .02); box((X, -.6, 3.96), (11.6, .05, .05), tube); box((X, -.02, .2), (12, .3, .4), M('lab%d' % k, (.1, .1, .11), .4))
    for x in ([-5.9, -3, -.9, .9, 3, 5.9] if k % 2 else [-5.9, -3.6, -1.6, .2, 3.1, 5.9]): box((X + x, 0, 2.2), (.1, .16, 3.6), steel if k % 3 else dark)
    box((X, 0, 3.05), (11.9, .12, .07), steel if k % 3 else dark)
    for x in range(-5, 6, 2): box((X + x, 1.6, 3.95), (1.1, .16, .05), lamp); box((X + x, 3.6, 3.95), (1.1, .16, .05), lamp)
    if kind in ('polc', 'jatek', 'telefon'):
        for z in (.5, 1.1, 1.7, 2.3, 2.9):
            box((X, 4.5, z), (11.6, .7, .05), wood if kind == 'polc' else white); x = -5.6
            while x < 5.6: w = random.uniform(.12, .34); h = random.uniform(.2, .48); box((X + x, 4.4, z + .03 + h / 2), (w * .88, .3, h), P()); x += w
        for q in range(3): cx = X - 4 + q * 4 + random.uniform(-.4, .4); box((cx, 1.7, .5), (1.8, .8, 1), white if kind == 'telefon' else P(), .03); [box((cx - .7 + i * .28, 1.6, 1.13), (.2, .2, random.uniform(.14, .4)), P(), .01) for i in range(6)]
        if kind != 'polc': [box((X - 4.4 + q * 3, 3.2, 2.2), (1.5, .08, .9), M('kep%d%d' % (k, q), rc(.8, .9), .4, 3)) for q in range(4)]
    if kind == 'ruha':
        for q in range(7): mannequin(X - 5 + q * 1.65, 1.0 + (q % 2) * .5, P(), P())
        for q in range(4): cx = X - 4.4 + q * 2.9; box((cx, 4, 1.75), (2.1, .04, .04), steel); [box((cx - .95 + i * .13, 4, 1.25), (.07, .42, .9), P()) for i in range(15)]
    if kind in ('bar', 'ramen'):
        box((X, 3.2, .58), (10, .5, 1.15), wood, .03); box((X, 3.1, 1.18), (10.3, .8, .07), M('pult', (.35, .2, .1), .15)); [box((X, 4.7, z), (10, .35, .05), wood) for z in (1.6, 2.15, 2.7)]
        for z in (1.6, 2.15, 2.7):
            for i in range(44): h = random.uniform(.22, .4); cyl((X - 4.8 + i * .22, 4.65, z + h / 2 + .03), .045, h, P(), 10, .03)
        for i in range(8): cyl((X - 4.4 + i * 1.25, 2.4, .72), .19, .08, acc); cyl((X - 4.4 + i * 1.25, 2.4, .36), .03, .72, steel, 8)
        for i in (1, 2, 4, 6): x = X - 4.4 + i * 1.25; cyl((x, 2.42, 1.15), .2, .75, P(), 14, .17); ball((x, 2.45, 1.68), .13, M('haj', (.05, .035, .03), .6)); cyl((x, 2.45, 1.55), .06, .2, M('bor', (.6, .4, .3), .6), 10)
        for i in range(6): (ball((X - 5 + i * 2, .9, 3.35), .24, M('lampion', (1, .13, .05), .6, 5), (1, 1, 1.25)) if kind == 'ramen' else ball((X - 5 + i * 2, 2.9, 2.9), .13, lamp))
    if kind == 'auto':
        c = M('kasz', (.5, .01, .012), .12, met=.4); box((X, 2.6, .62), (4.7, 1.9, .5), c, .2); box((X - .1, 2.6, 1.05), (2.4, 1.6, .5), M('ablak', (.01, .012, .015), .05), .2)
        for x in (-1.45, 1.45): o = cyl((X + x, 1.7, .4), .38, .25, dark); o.rotation_euler = (math.pi / 2, 0, 0); o = cyl((X + x, 1.56, .4), .24, .05, steel, 8); o.rotation_euler = (math.pi / 2, 0, 0)
        box((X, 4.85, 2.7), (9, .05, 1.5), M('fkep', (.8, .05, .05), .5, 2.2)); [box((X + s * 4.3, 2.5, .55), (1, .8, 1.1), white, .03) for s in (-1, 1)]
    if kind == 'ekszer':
        for i in range(6): cx = X - 5 + i * 2; box((cx, 1.2, .55), (1.4, .8, 1.1), M('barsony', (.05, .008, .02), .8), .02); box((cx, 1.2, 1.3), (1.3, .7, .38), M('vitr', (.9, .85, .7), .1, .8), .01); [ball((cx - .5 + j * .2, .95, 1.28), .05, M('arany', (1, .7, .25), .15, 1.5)) for j in range(6)]
        [box((X - 4 + i * 4, 4.9, 2.3), (2.6, .05, 1.9), M('tuk%d' % i, (1, .75, .4), .4, 1.6)) for i in range(3)]
sc.render.engine = 'CYCLES'; sc.cycles.samples = 40; sc.cycles.use_denoising = True; sc.cycles.max_bounces = 5; sc.view_settings.view_transform = 'AgX'; sc.view_settings.exposure = .3
w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (.02, .03, .06, 1)
cam = bpy.data.objects.new('c', bpy.data.cameras.new('c')); sc.collection.objects.link(cam); sc.camera = cam; cam.data.type = 'PERSP'; cam.data.lens = 85; cam.data.clip_end = 200
sc.render.resolution_x, sc.render.resolution_y = 1024, 427; cam.data.sensor_width = 36; D = 12 / 36 * 85; A = Image.new('RGB', (2048, 2048))
for k in range(8):
    cam.location = (k * 40, -D, 2.5); cam.rotation_euler = (math.pi / 2, 0, 0); f = sys.argv[1] + '_t.png'; sc.render.filepath = f; bpy.ops.render.render(write_still=True)
    A.paste(Image.open(f).convert('RGB').resize((1024, 512), Image.LANCZOS), (k % 2 * 1024, k // 2 * 512)); os.remove(f)
from PIL import ImageEnhance as E
for k, v in ((E.Color, 1.45), (E.Contrast, 1.3), (E.Brightness, 1.12)): A = k(A).enhance(v)
A.save(sys.argv[1], quality=86, method=6)
