"""Néző-képkártyák: 16 ember x 5 sor (ül, ülve ujjong, áll, állva ujjong, személyzet), 128x256-os cellák."""
import sys, os; sys.path.insert(0, os.path.dirname(__file__))
from people import *
import glob, random
bpy.ops.wm.read_factory_settings(use_empty=True)
S = lambda n: [p for p in glob.glob(P('skins', n, 'textures', '*.png')) if 'diffuse' in p][0]
C = 'clothes'; R = random.Random(5)
def q(ax, deg):
    a = math.radians(deg) / 2; s = math.sin(a); return (ax[0]*s, ax[1]*s, ax[2]*s, math.cos(a))
def mul(a, b):
    c = Quaternion((a[3], *a[:3])) @ Quaternion((b[3], *b[:3])); return (c.x, c.y, c.z, c.w)
X, Y, Z = (1, 0, 0), (0, 1, 0), (0, 0, 1)
def arms(p, l, r, fl=0, fr=0, fwd=0):
    p = dict(p)
    for k in list(p):
        if any(k.startswith(n) for n in ('upperarm', 'lowerarm', 'shoulder', 'clavicle')): p.pop(k)
    p['upperarm01.L'] = mul(q(X, -fwd), q(Z, l)); p['upperarm01.R'] = mul(q(X, -fwd), q(Z, -r))
    p['lowerarm01.L'] = mul(q(X, -fl * .4), q(Z, fl)); p['lowerarm01.R'] = mul(q(X, -fr * .4), q(Z, -fr)); return p
def head(p, y, x=0):
    p = dict(p); p['neck01'] = mul(q(Y, y), q(X, x)); return p
sit, st = POSES['sitting'], POSES['standing01']; st2 = POSES['standing03']; st3 = POSES['standing05']
SUITM = ['male_casualsuit01', 'male_casualsuit02', 'male_casualsuit03', 'male_casualsuit04', 'male_casualsuit05', 'male_casualsuit06']
SUITF = ['female_casualsuit01', 'male_casualsuit06', 'female_casualsuit01']
HM, HF = ['short01', 'short02', 'short04', 'afro01'], ['ponytail01', 'bob01', 'ponytail01', 'long01']
COL = [(.75,.03,.03),(.03,.10,.45),(.85,.42,.02),(.9,.9,.9),(.04,.04,.05),(.02,.32,.14),(.85,.7,.05),(.35,.55,.8),(.5,.05,.2),(.6,.6,.62)]
ppl = []
for i in range(16):
    f = i % 5 in (1, 3); race = ['caucasian', 'caucasian', 'asian', 'african', 'caucasian'][(i * 3) % 5]
    g = 'female' if f else 'male'; suit = (SUITF if f else SUITM)[i % (3 if f else 6)]
    it = [(C, suit, None if i % 4 == 0 and suit not in PLAIN else (COL[i % 10], .6), False), (C, 'shoes0%d' % (1 + i % 4), None, False),
          ('hair', 'afro01' if race == 'african' and not f else (HF if f else HM[:3])[i % (4 if f else 3)], None, True)]
    if i % 6 == 2: it[2] = ('hair', 'short02', None, True); it.append((C, 'fedora', (COL[(i + 3) % 10], .7), False))
    ppl.append((g[0], race, it, S(f'{"middleage" if i % 3 == 0 else "young"}_{race}_{g}')))
crew = []
for i in range(16):
    tint = [((.95, .28, .02), .55), ((.95, .28, .02), .55), ((.05, .08, .16), .6), ((.7, .03, .03), .6), ((.03, .2, .45), .6), ((.85, .85, .85), .6)][i % 6]
    crew.append(('m', 'caucasian', [(C, ['male_worksuit01', 'male_casualsuit01'][i % 2], tint, False), (C, 'shoes02', None, False), ('hair', 'short0' + '124'[i % 3], None, True)], S('young_caucasian_male')))
CW, CH, U = 128, 256, 19.0   # U: a cella magassága modell-egységben (~1,9 m)
W = U * CW / CH
def rot(objs, x, y, a):
    from mathutils import Matrix
    m = Matrix.Translation((x, y, 0)) @ Matrix.Rotation(a, 4, 'Z') @ Matrix.Translation((-x, -y, 0))
    for o in objs: o.matrix_world = m
rows = [lambda i: arms(head(sit, R.uniform(-25, 25)), -36, -36, R.uniform(-15, 5), R.uniform(-15, 5), R.uniform(20, 45)),
        lambda i: arms(head(sit, R.uniform(-15, 15), -8), R.choice([95, 60, 80]), R.choice([95, -20, 75]), R.uniform(0, 30), R.uniform(0, 30), 10),
        lambda i: arms(head([st, st2, st3][i % 3], R.uniform(-25, 25)), -30, -30, R.uniform(0, 50), R.uniform(0, 50), R.choice([0, 25])),
        lambda i: arms(head(st, R.uniform(-15, 15), -10), R.choice([100, 80]), R.choice([100, 85, -30]), R.uniform(0, 30), R.uniform(0, 30), 6),
        lambda i: arms(head([st, st2, st3][i % 3], R.uniform(-30, 30)), [-32, 90, -20, -32][i % 4], -30, [0, 0, 60, 20][i % 4], [0, 0, 60, 20][i % 4], [0, 0, 30, 10][i % 4])]
for r, fn in enumerate(rows):
    for i in range(16):
        s, race, it, sk = (crew if r == 4 else ppl)[i]
        x, z = (i + .5) * W, -(r + 1) * U
        o, pv = person((x, 0, 0), s, race, fn(i), it, sk)
        lo = pv[:13000, 1].min()
        rot(o, x, 0, math.radians(R.uniform(-22, 22)))
        for a in o: a.location.z += z - lo + .12; a.scale = (.94, .94, .94); a.location.x += x * .06
sc = bpy.context.scene; sc.render.engine = 'CYCLES'; sc.cycles.samples = 40; sc.render.film_transparent = True
sc.cycles.use_denoising = False; sc.cycles.transparent_max_bounces = 16
sc.render.resolution_x, sc.render.resolution_y = CW * 16, CH * 5
cam = bpy.data.objects.new('c', bpy.data.cameras.new('c')); sc.collection.objects.link(cam); cam.data.type = 'ORTHO'
cam.data.ortho_scale = max(16 * W, 5 * U); cam.data.sensor_fit = 'HORIZONTAL'; cam.data.ortho_scale = 16 * W
cam.location = (8 * W, -90, -2.5 * U); cam.rotation_euler = (math.pi / 2, 0, 0); cam.data.clip_end = 400; sc.camera = cam
for e, ro, a in ((2.6, (.75, .25, .5), .2), (.7, (1.2, 0, -.9), 1)):
    l = bpy.data.objects.new('s', bpy.data.lights.new('s', 'SUN')); l.data.energy = e; l.data.angle = a; l.rotation_euler = ro; sc.collection.objects.link(l)
w = sc.world = bpy.data.worlds.new('w'); w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (.75, .82, .95, 1); w.node_tree.nodes['Background'].inputs[1].default_value = .8
sc.view_settings.view_transform = 'Standard'; sc.render.image_settings.file_format = 'PNG'; sc.render.image_settings.color_mode = 'RGBA'
sc.render.filepath = OUT; bpy.ops.render.render(write_still=True)
