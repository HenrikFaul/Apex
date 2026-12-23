"""Kivilágított üzletsor: 12 kirakat (12 x 5 m) Cycles-szel, valódi (Poly Haven, CC0) bútorokkal és felöltöztetett emberekkel (MakeHuman, CC0); 2x6 mezős kép.
Használat: shops.py <makehuman-data/package> <ki.webp> <modellek mappája> <textúrák mappája> [csak ezek, pl. 0,3]"""
import sys, os; sys.path.insert(0, os.path.dirname(__file__))
import bpy
bpy.ops.wm.read_factory_settings(use_empty=True)
from people import *
import glob, random, colorsys
from mathutils import Matrix, Vector
from PIL import Image
MOD, TEX = sys.argv[3:5]; ONLY = [int(i) for i in sys.argv[5].split(',')] if len(sys.argv) > 5 and sys.argv[5][0] != '-' else ([] if '--ossze' in sys.argv else range(12))
rnd = random.Random(5); sc = bpy.context.scene; COLL = sc.collection; CUR = None
def mat(n, c=(.5, .5, .5), r=.5, e=0, met=0, tex=None, scale=1, tint=None):
    m = bpy.data.materials.new(n); m.use_nodes = True; nt = m.node_tree; b = nt.nodes['Principled BSDF']; b.inputs['Base Color'].default_value = (*c, 1); b.inputs['Roughness'].default_value = r; b.inputs['Metallic'].default_value = met
    if e: b.inputs['Emission Color'].default_value = (*c, 1); b.inputs['Emission Strength'].default_value = e
    if tex:
        t = nt.nodes.new('ShaderNodeTexImage'); t.image = bpy.data.images.load(f'{TEX}/{tex}.jpg', check_existing=True); t.projection = 'BOX'; t.projection_blend = .1
        g = nt.nodes.new('ShaderNodeTexCoord'); mp = nt.nodes.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = (scale,) * 3; nt.links.new(g.outputs['Object'], mp.inputs[0]); nt.links.new(mp.outputs[0], t.inputs[0]); o = t.outputs[0]
        if tint: x = nt.nodes.new('ShaderNodeMix'); x.data_type = 'RGBA'; x.blend_type = 'MULTIPLY'; x.inputs[0].default_value = 1; nt.links.new(o, x.inputs[6]); x.inputs[7].default_value = (*tint, 1); o = x.outputs[2]
        nt.links.new(o, b.inputs['Base Color'])
    return m
def link(o): COLL.objects.link(o); o['k'] = CUR; return o
def box(c, d, m, bev=.01):
    h = [q / 2 for q in d]; v = [(c[0] + sx * h[0], c[1] + sy * h[1], c[2] + sz * h[2]) for sx in (-1, 1) for sy in (-1, 1) for sz in (-1, 1)]
    me = bpy.data.meshes.new('b'); me.from_pydata(v, [], [(0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)]); me.materials.append(m); o = link(bpy.data.objects.new('b', me))
    if bev: q = o.modifiers.new('b', 'BEVEL'); q.width = min(bev, min(d) * .3); q.segments = 2
    return o
def tube(c, d, m): return box(c, d, m, 0)
CACHE = {}
def lib(n):
    if n not in CACHE:
        old = set(bpy.data.objects); bpy.ops.import_scene.gltf(filepath=f'{MOD}/{n}/{n}.gltf'); new = [o for o in bpy.data.objects if o not in old]; co = bpy.data.collections.new(n)
        for o in new:
            for c in list(o.users_collection): c.objects.unlink(o)
            co.objects.link(o)
        CACHE[n] = co
    return CACHE[n]
def put(n, x, y, z=0, rot=0, s=1):
    o = bpy.data.objects.new(n, None); o.instance_type = 'COLLECTION'; o.instance_collection = lib(n); o.location = (x, y, z); o.rotation_euler = (0, 0, math.radians(rot)); o.scale = (s,) * 3; return link(o)
def area(x, y, z, w, h, e, c=(1, .8, .6), rx=0):
    l = bpy.data.lights.new('a', 'AREA'); l.shape = 'RECTANGLE'; l.size = w; l.size_y = h; l.energy = e; l.color = c; o = bpy.data.objects.new('a', l); o.location = (x, y, z); o.rotation_euler = (rx, 0, 0); return link(o)
def spot(x, y, z, tx, ty, tz, e, c=(1, .82, .62), a=48):
    l = bpy.data.lights.new('s', 'SPOT'); l.energy = e; l.color = c; l.spot_size = math.radians(a); l.spot_blend = .7; l.shadow_soft_size = .05; o = bpy.data.objects.new('s', l); o.location = (x, y, z); o.rotation_euler = Vector((tx - x, ty - y, tz - z)).to_track_quat('-Z', 'Y').to_euler(); return link(o)
# emberek
def q(ax, deg): a = math.radians(deg) / 2; s = math.sin(a); return (ax[0]*s, ax[1]*s, ax[2]*s, math.cos(a))
def mul(a, b): c = Quaternion((a[3], *a[:3])) @ Quaternion((b[3], *b[:3])); return (c.x, c.y, c.z, c.w)
X, Y, Z = (1, 0, 0), (0, 1, 0), (0, 0, 1); C = 'clothes'
def arms(p, l, r, fl=0, fr=0, fwd=0, yaw=0):
    p = {k: v for k, v in p.items() if not any(k.startswith(n) for n in ('upperarm', 'lowerarm', 'shoulder', 'clavicle'))}
    p['upperarm01.L'] = mul(q(X, -fwd), q(Z, l)); p['upperarm01.R'] = mul(q(X, -fwd), q(Z, -r)); p['lowerarm01.L'] = mul(q(X, -fl * .4), q(Z, fl)); p['lowerarm01.R'] = mul(q(X, -fr * .4), q(Z, -fr)); p['neck01'] = q(Y, yaw); return p
SK = lambda n: [p for p in glob.glob(P('skins', n, 'textures', '*.png')) if 'diffuse' in p][0]
sit, st, st3 = POSES['sitting'], POSES['standing01'], POSES['standing05']
BLK, WHT, RED, NAV, TAN = ((.02, .02, .025), .7), ((.8, .78, .74), .6), ((.5, .02, .03), .6), ((.03, .05, .14), .6), ((.45, .3, .17), .6)
CAST = [('f', 'caucasian', st, 'female_elegantsuit01', None, 'long01'), ('m', 'caucasian', st3, 'male_elegantsuit01', None, 'short02'), ('f', 'asian', st3, 'female_casualsuit02', None, 'bob01'), ('m', 'african', st, 'male_casualsuit04', NAV, 'afro01'),
        ('f', 'caucasian', sit, 'female_elegantsuit01', None, 'ponytail01'), ('m', 'asian', sit, 'male_casualsuit03', WHT, 'short01'), ('m', 'caucasian', sit, 'male_elegantsuit01', None, 'short04'), ('f', 'african', sit, 'female_casualsuit01', RED, 'long01')]
PEOPLE = {}
def human(i, x, y, z=0, rot=0, s=1):
    if i not in PEOPLE:
        g, race, po, suit, tint, hair = CAST[i]; seated = po is sit; pose = arms(po, -34, -34, 30 if seated else 25 * (i % 2), 30 if seated else 10, 35 if seated else 8, (i * 37 % 40) - 20)
        o, pv = person((0, 0, 0), g, race, pose, [(C, suit, tint, False), (C, 'shoes0%d' % (1 + i % 4), None, False), ('hair', hair, None, True)], SK(f'young_{race}_' + ('female' if g == 'f' else 'male')))
        lo = pv[:13000, 1].min(); co = bpy.data.collections.new('ember%d' % i)
        for a in o:
            for c in list(a.users_collection): c.objects.unlink(a)
            a.location.z -= lo; co.objects.link(a)
        PEOPLE[i] = co
    o = bpy.data.objects.new('ember', None); o.instance_type = 'COLLECTION'; o.instance_collection = PEOPLE[i]; o.location = (x, y, z); o.rotation_euler = (0, 0, math.radians(rot)); o.scale = (.104 * s,) * 3; return link(o)
steel, black, gold = mat('acel', (.55, .55, .57), .25, met=1), mat('fekete', (.012, .013, .016), .3, met=.3), mat('arany', (.8, .52, .2), .25, met=1)
glow = lambda n, c, e: mat(n, c, .5, e)
def shell(X, wall, wt, floor, front, ftint, mull=black, awn=None, led=None, ceil=(.6, .57, .52), ws=.5):
    w = mat('fal', r=.8, tex=wall, scale=ws, tint=wt); f = mat('pad', r=.22, tex=floor, scale=.6); fr = mat('elo', r=.45, tex=front, scale=.6, tint=ftint)
    box((X, 5, 2.3), (12, .1, 4.8), w); box((X, 2.4, .1), (12, 5.2, .1), f, 0); box((X, 2.5, 4.05), (12, 5, .1), mat('menny', ceil, .8), 0)
    for s in (-1, 1): box((X + s * 5.75, 2.5, 2.4), (.1, 5, 5), w); box((X + s * 5.8, -.1, 2.5), (.42, .4, 5), fr, .03)
    box((X, -.1, 4.55), (12, .42, .95), fr, .03); box((X, -.12, 4.06), (11.3, .3, .1), mull); box((X, -.1, .14), (12, .42, .5), fr, .03)
    n = [-5.55, -3.3, -1.1, 1.1, 3.3, 5.55]
    for x in n: box((X + x, 0, 2.2), (.07, .12, 3.7), mull)
    box((X, 0, 3.2), (11.2, .1, .055), mull)
    for x in (-.25, .25): box((X + x, -.09, 1.5), (.03, .05, .9), gold)      # ajtófogantyúk
    area(X, 1.9, 3.95, 10.5, 2.2, 420, FILL[CUR]); area(X, -3.2, 2.6, 11, 3, 150, FILL[CUR], math.pi / 2); area(X, -2.6, 5.6, 11, 1, 110, (1, .85, .7), math.radians(35))
    if led: tube((X, -.36, 4.02), (11.3, .04, .05), glow('led', led, 5)); area(X, -.5, 3.95, 11, .3, 60, led)
    if awn:
        a = [mat('ern%d' % i, c, .85) for i, c in enumerate(awn)]
        for i in range(24): o = box((X - 5.75 + i * .5, -.75, 3.72), (.5, 1.35, .03), a[i % 2], 0); o.rotation_euler = (0, 0, 0); o.location = (0, 0, 0); me = o.data; [setattr(v, 'co', Vector((v.co.x, v.co.y, v.co.z + (v.co.y + .1) * .42))) for v in me.vertices]; box((X - 5.75 + i * .5, -1.43, 3.02 + .05), (.5, .02, .22), a[i % 2], 0)
    for s in (-1, 1): put('potted_plant_01', X + s * 5.15, -.75, 0, s * 40, 1.0) if not awn else put('potted_plant_02', X + s * 5.2, -.7, 0, 30 * s, 1.3)
FILL = [(1, .74, .46), (1, .86, .7), (1, .62, .36), (.95, .95, 1), (1, .8, .55), (1, .45, .25), (.6, .62, 1), (1, .8, .56), (.95, 1, .8), (1, .74, .45), (1, .84, .68), (.8, .9, 1)]
def wash(X, e, c, n=5):
    for i in range(n): x = X - 4.6 + i * 9.2 / (n - 1); spot(x, 3.2, 3.95, x, 4.9, 1.6, e, c, 70)
def ceilspots(X, e, c, y=1.3, n=6):
    for i in range(n): x = X - 4.8 + i * 9.6 / (n - 1); spot(x, y, 3.95, x, y + .3, 0, e, c, 62); box((X - 4.8 + i * 9.6 / (n - 1), y, 3.98), (.14, .14, .05), glow('sp', c, 18), 0)
W1, W2, CO = (1, .72, .42), (1, .84, .64), (.78, .9, 1)
def books(X):
    shell(X, 'dark_paneled_wood', (1, .9, .8), 'herringbone_parquet', 'dark_wood', (.35, .6, .45), awn=((.02, .12, .07), (.75, .7, .58)))
    for i in range(7): put('wooden_bookshelf_worn', X - 4.6 + i * 1.53, 4.6, .15, 0, 1.12)
    for i in range(7):
        for z in (.45, .92, 1.4, 1.86): [put(rnd.choice(['decorative_book_set_01', 'book_encyclopedia_set_01']) if os.path.exists(MOD + '/decorative_book_set_01/ok') else 'book_encyclopedia_set_01', X - 5.15 + i * 1.53 + k * .55, 4.45, .15 + z, 0, 1.0) for k in range(2)]
    put('mid_century_lounge_chair', X - 3.6, 1.8, .15, 25); put('ArmChair_01', X + 3.4, 1.7, .15, -30, 1.1); put('round_wooden_table_02', X - 2.3, 1.4, .15); put('round_wooden_table_01', X + .9, 2.4, .15, 0, .9)
    for i in range(3): put('book_encyclopedia_set_01', X + .45 + i * .3, 2.2 + i * .15, 1.05, 20 * i); put('tea_set_01', X - 2.3, 1.4, .9, 0, .7)
    for i in range(4): put('hanging_industrial_lamp', X - 4 + i * 2.7, 2.2, 4.0, 0, 1.1); spot(X - 4 + i * 2.7, 2.2, 2.6, X - 4 + i * 2.7, 2.3, 0, 130, W1, 100)
    human(2, X + 2.0, 3.6, .15, 170); human(4, X - 3.6, 1.75, .1, 25); wash(X, 160, W1, 7)
def boutique(X, men=False):
    shell(X, 'beige_wall_001' if not men else 'dark_paneled_wood', (1, .95, .9) if not men else (.9, .8, .75), 'marble_tiles' if not men else 'herringbone_parquet', 'marble_01', (.9, .88, .85) if not men else (.12, .12, .13), gold if not men else black, led=None if men else (1, .8, .55))
    o = [0, 2, 0, 2] if not men else [1, 1, 3, 1]
    for i, k in enumerate(o): x = X - 4.3 + i * 2.85; box((x, 1.05, .28), (1.5, 1.0, .26), mat('dob', (.75, .72, .68) if not men else (.05, .05, .055), .3), .02); human(k, x, 1.05, .41, -12 + i * 9); spot(x, .4, 3.95, x, 1.1, 1.2, 230, W2, 50)
    fab = [mat('szov%d' % i, r=.9, tex=rnd.choice(['denim_fabric', 'knitted_fleece', 'crepe_satin', 'floral_jacquard']), scale=2, tint=colorsys.hsv_to_rgb(rnd.random(), .5 if not men else .2, .9 if not men else .35)) for i in range(12)]
    for i in range(4):
        x = X - 4.3 + i * 2.85; box((x, 4.2, 1.95), (2.2, .04, .04), steel if not men else gold); [box((x - 1 + k * .1, 4.2 + rnd.uniform(-.03, .03), 1.4 + rnd.uniform(-.06, .04)), (.055, .46, 1.0), fab[(i * 3 + k // 5) % 12], .02) for k in range(21)]
        box((x, 4.55, 2.55), (2.3, .5, .05), mat('polc', (.3, .18, .1), .4)); put(rnd.choice(['vintage_suitcase', 'ceramic_vase_01', 'marble_bust_01', 'brass_vase_01']), x - .5, 4.5, 2.58); put('vintage_suitcase', x + .5, 4.55, 2.58, 0, .7)
    put('Chandelier_03' if not men else 'modern_ceiling_lamp_01', X, 2.3, 3.95 if not men else 2.8, 0, 1.4); area(X, 2.3, 3.4, 3, 1, 90, W2); put('modern_arm_chair_01', X - 1.5, 2.9, .15, 30); put('Ottoman_01', X + 1.4, 2.8, .15, 0); put('ornate_mirror_01', X, 4.92, 1.6, 0, 1.8); wash(X, 170, W2, 5)
def bar(X):
    shell(X, 'factory_brick', (.8, .55, .45), 'dark_wood', 'dark_wood', (.3, .2, .16), led=(1, .12, .2)); wd = mat('pult', r=.18, tex='black_walnut_veneer_01', scale=.8); amb = glow('hatfeny', (1, .42, .1), 1.3)
    box((X, 3.2, .7), (9.4, .55, 1.1), wd, .03); box((X, 3.1, 1.28), (9.8, .85, .07), mat('ko', r=.08, tex='marble_01', scale=.6, tint=(.25, .22, .2)), .02); tube((X, 2.9, .2), (9.2, .03, .03), amb)
    for z in (1.6, 2.15, 2.7):
        box((X, 4.75, z), (9.8, .35, .05), wd); tube((X, 4.88, z + .24), (9.6, .02, .4), amb)
        for i in range(13): put('wine_bottles_01', X - 4.75 + i * .74, 4.68, z + .025, 0, 1.0 if i % 3 else 1.08)
    for i in range(3): put('brass_goblets', X - 3 + i * 3, 3.1, 1.32)
    for i in range(8): put('bar_chair_round_01', X - 4.2 + i * 1.2, 2.35, .15, i * 40, 1.05)
    for i, (k, d) in enumerate(((3, 170), (0, 200), (1, 150), (2, 185))): human(k, X - 3.6 + i * 2.4, 2.35 - .3 * (i % 2), .15, d)
    human(1, X + .4, 3.95, .15, 0)
    for i in range(6): put('hanging_industrial_lamp', X - 4.5 + i * 1.8, 3.0, 4.0, 0, .9); spot(X - 4.5 + i * 1.8, 3.0, 2.8, X - 4.5 + i * 1.8, 2.8, 0, 120, W1, 110)
    for i in range(3): put('round_wooden_table_02', X - 3.8 + i * 3.6, .95, .15); put('dining_chair_02', X - 4.5 + i * 3.6, .95, .15, 90); put('dining_chair_02', X - 3.1 + i * 3.6, .95, .15, -90)
    human(6, X - 4.45, .95, .15, 90); human(4, X + 4.05, .95, .15, -90); area(X, 1.2, 3.8, 9, .4, 120, W1)
def gallery(X):
    shell(X, 'painted_plaster_wall', (.95, .95, .96), 'large_grey_tiles', 'concrete_wall_008', (.9, .9, .92), steel, led=(.7, .85, 1))
    for i, n in enumerate(['hanging_picture_frame_01', 'fancy_picture_frame_02', 'hanging_picture_frame_02', 'hanging_picture_frame_03', 'fancy_picture_frame_01']): x = X - 4.5 + i * 2.25; put(n, x, 4.9, 2.1, 0, 2.3); spot(x, 3.4, 3.95, x, 4.95, 2.0, 230, W2, 46)
    for i, (n, s) in enumerate((('marble_bust_01', 1.7), ('bronze_whale_statue', .85), ('horse_statue_01', 4), ('antique_ceramic_vase_01', 1.9), ('brass_vase_01', 1.4))): x = X - 4.6 + i * 2.3; box((x, 1.3, .65), (.7, .7, 1.0), mat('talp', (.8, .8, .8), .5), .01); put(n, x, 1.3, 1.15, 20 * i - 30, s); spot(x, .5, 3.95, x, 1.3, 1.4, 260, W2, 34)
    put('sofa_03', X, 3.2, .15, 0); human(2, X + 2.6, 3.4, .15, 165); human(1, X - 2.8, 3.3, .15, 200); area(X, 2.6, 3.9, 9, 1.5, 200, CO)
def lobby(X):
    shell(X, 'marble_01', (1, .9, .78), 'marble_tiles', 'marble_01', (.95, .85, .7), gold, led=(1, .7, .35), ws=.35)
    for i in range(3): put('Chandelier_0%d' % (1 + i % 3 if i != 1 else 3), X - 3.6 + i * 3.6, 2.6, 4.0 if i != 1 else 4.0, 0, 1.7); l = area(X - 3.6 + i * 3.6, 2.6, 2.9, 1.0, 1.0, 170, W1)
    for s in (-1, 1): put('sofa_03', X + s * 3.3, 2.2, .15, 0, .95); put('modern_coffee_table_01', X + s * 3.3, 1.25, .15, 90, 1.1); put('ceramic_vase_02', X + s * 3.3, 1.25, .58); put('potted_plant_01', X + s * 5.1, 3.9, .15, 60, 1.6); put('ornate_mirror_01', X + s * 3.3, 4.9, 2.2, 0, 2.6)
    box((X, 4.1, .75), (2.8, .6, 1.2), mat('rec', r=.2, tex='black_walnut_veneer_01', scale=.8), .02); tube((X, 3.78, .25), (2.7, .03, .03), glow('rl', W1, 8)); human(0, X - .3, 4.45, .15, 0); human(1, X + .8, 3.2, .15, 175); human(4, X - 3.7, 2.15, .15, 5); human(6, X + 3.8, 2.15, .15, -10); wash(X, 260, W1, 6); area(X, 1.4, 3.9, 9, .6, 160, W1)
def china(X):
    shell(X, 'dark_paneled_wood', (1, .5, .4), 'dark_wood', 'dark_wood', (.65, .1, .07), mat('vor', (.4, .02, .015), .3), led=(1, .16, .06))
    for i in range(4): put('chinese_screen_panels', X - 4 + i * 2.7, 4.5, .15, 0, 1.5)
    for s in (-1, 1): put('chinese_cabinet', X + s * 5, 4.3, .15, 0, .95)
    lam = glow('lampion', (.95, .05, .015), 1.3)
    for i in range(7): put('chinese_chandelier' if i % 2 else 'lantern_chandelier_01', X - 4.8 + i * 1.6, 1.1 + (i % 2) * 1.4, 4.0, 0, 1.05); spot(X - 4.8 + i * 1.6, 1.1 + (i % 2) * 1.4, 3.0, X - 4.8 + i * 1.6, 1.3 + (i % 2), 0, 130, (1, .5, .25), 120)
    for i in range(8): o = bpy.data.objects.new('l', None); x = X - 4.9 + i * 1.4; bpy.ops.mesh.primitive_uv_sphere_add(radius=.21, location=(x, .45, 3.45), segments=20, ring_count=12); o = bpy.context.object; o.data.materials.append(lam); o['k'] = CUR; o.scale.z = 1.15
    for i in range(3): x = X - 3.7 + i * 3.7; put('chinese_tea_table', x, 1.9, .15, 0, 1.5); put('chinese_armchair', x - 1.0, 1.9, .15, 90, .9); put('chinese_armchair', x + 1.0, 1.9, .15, -90, .9); put('tea_set_01', x, 1.9, .9, 0, .9); human([5, 4, 6][i], x - .95, 1.9, .2, 90); human([7, 5, 4][i], x + .95, 1.9, .2, -90)
    human(2, X + 1.9, 3.5, .15, 20); area(X, 2.4, 3.9, 9, 1, 160, (1, .5, .28)); wash(X, 120, (1, .4, .2))
def retro(X):
    shell(X, 'concrete_wall_008', (.35, .35, .45), 'large_grey_tiles', 'concrete_wall_008', (.18, .18, .22), led=(.15, .8, 1)); pink, cy = glow('pn', (1, .08, .55), 4), glow('cy', (.05, .7, 1), 4)
    for s, m, c in ((-1, pink, (1, .15, .6)), (1, cy, (.12, .8, 1))): tube((X + s * 2.9, 4.9, 3.5), (5, .04, .05), m); area(X + s * 3.0, 4.5, 3.4, 4.5, .4, 160, c); tube((X + s * 5.6, 2.6, 2.2), (.04, .04, 3.6), m); area(X + s * 3, 1.0, 3.9, 5, .6, 110, c)
    wd = mat('polc', (.1, .1, .11), .4)
    for z in (.75, 1.45, 2.15, 2.8):
        box((X, 4.55, z), (10.6, .6, .05), wd)
        for i in range(13): n = rnd.choice(['Television_01', 'television_02', 'boombox', 'boombox', 'gaming_console', 'Camera_01', 'classic_laptop', 'Television_01']); put(n, X - 5 + i * .83, 4.5, z + .025, rnd.uniform(-12, 12), 1.0 if n not in ('gaming_console', 'Camera_01') else 1.6)
    for i in range(4): x = X - 4.2 + i * 2.8; box((x, 1.5, .55), (1.8, .8, .85), mat('dob2', (.03, .03, .035), .25), .02); [put(n, x - .5 + j * .5, 1.45, .98, 15 * j - 15, s) for j, (n, s) in enumerate((('gamepad', 1.2), ('Camera_01', 1.6), ('gaming_console', 1.2)))]; spot(x, .6, 3.95, x, 1.5, 1, 170, CO, 46)
    human(5, X - .2, 2.8, .15, 175); human(3, X - 1.6, 2.7, .15, 160); human(2, X + 2.9, 2.7, .15, 190)
def cafe(X):
    shell(X, 'white_stucco' if os.path.exists(TEX + '/white_stucco.jpg') else 'beige_wall_001', (1, .92, .8), 'herringbone_parquet', 'oak_veneer_01', (.75, .8, .72), mat('zold', (.05, .16, .12), .4), awn=((.55, .05, .04), (.8, .76, .68))); wd = mat('p', r=.35, tex='oak_veneer_01', scale=.7)
    box((X + 2.2, 3.4, .65), (6, .7, 1.0), wd, .02); box((X + 2.2, 3.4, 1.18), (6.2, .8, .06), mat('k', r=.1, tex='marble_01', scale=.6), .01); put('CashRegister_01', X + 4.6, 3.4, 1.2, 0, .8)
    for i in range(7): put(['carrot_cake', 'croissant', 'strawberry_chocolate_cake'][i % 3], X - .3 + i * .55, 3.25, 1.22, 30 * i, 2.0)
    [box((X + 2.2, 4.8, z), (6, .3, .05), wd) for z in (1.9, 2.5)]; [put(rnd.choice(['ceramic_vase_02', 'potted_plant_04', 'tea_set_01', 'brass_vase_02', 'potted_plant_04']), X - .5 + i * .8, 4.78, z + .03, 0, .9) for z in (1.9, 2.5) for i in range(7)]
    for i in range(4): x = X - 4.4 + i * 2.9; put('round_wooden_table_02', x, 1.3, .15); put('dining_chair_02', x - .75, 1.3, .15, 90); put('dining_chair_02', x + .75, 1.3, .15, -90); put('croissant', x, 1.3, .9, 0, 1.6); human([4, 6, 7, 5][i], x - .7, 1.3, .15, 90); (human([5, 0, 4, 7][i], x + .7, 1.3, .15, -90) if i % 2 == 0 else None)
    human(0, X + 1.2, 4.05, .15, 0); human(3, X + 3.2, 2.5, .15, 185)
    for i in range(5): put('modern_ceiling_lamp_01', X - 4.4 + i * 2.2, 2.0, 2.85, 0, 1.1); spot(X - 4.4 + i * 2.2, 2.0, 2.9, X - 4.4 + i * 2.2, 1.9, 0, 150, W1, 120)
    for i in range(4): put('hanging_picture_frame_0%d' % (1 + i % 3), X - 4.8 + i * 1.1, 4.9, 2.2, 0, 1.3)
    wash(X, 170, W1); area(X, 1.2, 3.9, 9, .5, 120, W1)
def plants(X):
    shell(X, 'brick_wall_04', (1, .95, .9), 'concrete_wall_008', 'dark_wood', (.2, .26, .22), led=(.6, 1, .6)); wd = mat('p', r=.5, tex='dark_wood', scale=.7)
    for r, (y, z) in enumerate(((1.0, .45), (2.0, .85), (3.0, 1.25), (4.0, 1.7))):
        box((X, y, z / 2 + .08), (10.4, .8, z - .1), wd, .01)
        for i in range(12): n = rnd.choice(['potted_plant_01', 'potted_plant_02', 'potted_plant_04', 'potted_plant_02', 'potted_plant_01']); put(n, X - 5 + i * .9 + rnd.uniform(-.1, .1), y, z + .03, rnd.uniform(0, 360), {'potted_plant_04': 2.2}.get(n, .8) * rnd.uniform(.8, 1.1))
    for i in range(5): put('hanging_industrial_lamp', X - 4.4 + i * 2.2, 1.8, 4.0, 0, 1); spot(X - 4.4 + i * 2.2, 1.6, 2.9, X - 4.4 + i * 2.2, 2.4, .6, 230, W2, 120)
    wash(X, 260, W2); area(X, .8, 3.9, 10, .5, 160, W2)
def antik(X):
    shell(X, 'floral_jacquard', (.35, .12, .12), 'herringbone_parquet', 'marble_01', (.13, .1, .1), gold, led=(1, .62, .25), ws=.7); wd = mat('p', r=.25, tex='black_walnut_veneer_01', scale=.8); vel = mat('barsony', (.12, .01, .025), .95)
    for i in range(6): x = X - 4.8 + i * 1.92; box((x, 1.2, .65), (1.5, .75, 1.0), wd, .02); box((x, 1.2, 1.17), (1.4, .65, .05), vel, .01); [put(n, x - .42 + j * .42, 1.2, 1.2, 25 * j - 20, s) for j, (n, s) in enumerate((('mantel_clock_01', 1.3), ('brass_goblets', .9), ('horse_statue_01', 1.5)) if i % 2 else (('brass_vase_02', .8), ('chess_set', .75), ('antique_ceramic_vase_01', .9)))]; spot(x, .6, 3.95, x, 1.2, 1.2, 210, W1, 40)
    for i in range(5): x = X - 4.4 + i * 2.2; put(['fancy_picture_frame_02', 'ornate_mirror_01'][i % 2], x, 4.9, 2.4, 0, 2.0); spot(x, 3.2, 3.95, x, 4.9, 2.3, 200, W1, 50); put('side_table_tall_01', x, 4.2, .15); put('marble_bust_01', x, 4.2, .92)
    for s in (-1, 0, 1): put('Chandelier_01', X + s * 3.4, 2.6, 4.0, 0, 1.4); area(X + s * 3.4, 2.6, 2.9, .8, .8, 80, W1)
    human(1, X + .9, 3.1, .15, 10); human(0, X - 2.4, 2.4, .15, 170)
def garage(X):
    shell(X, 'concrete_wall_008', (.6, .6, .63), 'large_grey_tiles', 'concrete_wall_008', (.12, .12, .13), led=(1, .06, .05)); tubes = glow('neoncso', (.95, .97, 1), 12)
    put('covered_car', X - .2, 2.6, .15, 90, 1.0)
    for i in range(4): tube((X, 1.0 + i * 1.05, 3.9), (10, .07, .05), tubes); area(X, 1.0 + i * 1.05, 3.85, 10, .1, 130, CO)
    tube((X, 4.92, 3.0), (9, .04, .05), glow('voros', (1, .05, .03), 12)); area(X, 4.6, 2.9, 9, .3, 120, (1, .1, .06)); human(3, X + 3.9, 2.0, .15, 40); human(1, X - 4.4, 1.6, .15, -30); put('Ottoman_01', X + 4.6, 3.6, .15); put('modern_arm_chair_01', X - 4.6, 3.8, .15, 40)
SHOPS = [books, boutique, bar, gallery, lobby, china, retro, cafe, plants, antik, lambda X: boutique(X, True), garage]
sc.render.engine = 'CYCLES'; sc.cycles.samples = int(os.environ.get('SPP', 48)); sc.cycles.use_denoising = True; sc.cycles.max_bounces = 5; sc.cycles.transparent_max_bounces = 12; sc.view_settings.view_transform = 'Filmic'; sc.view_settings.look = 'Medium High Contrast'; sc.view_settings.exposure = .35
w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (.05, .05, .06, 1)
cam = bpy.data.objects.new('c', bpy.data.cameras.new('c')); COLL.objects.link(cam); sc.camera = cam; cam.data.lens = 60; cam.data.sensor_width = 36; cam.data.clip_end = 200
sc.render.resolution_x, sc.render.resolution_y = 1024, 427; A = Image.new('RGB', (2048, 3072))
if os.path.basename(sys.argv[0]) == 'shops.py':
    for k in ONLY:
        CUR = k; SHOPS[k](0); cam.location = (0, -20, 2.5); cam.rotation_euler = (math.pi / 2, 0, 0); f = OUT + '_%d.png' % k; sc.render.filepath = f; bpy.ops.render.render(write_still=True); print('KESZ', k, flush=True)
        for o in list(COLL.objects):
            if o is not cam: bpy.data.objects.remove(o)
    if '--ossze' in sys.argv or len(ONLY) == 12:
        for k in range(12): f = OUT + '_%d.png' % k; A.paste(Image.open(f).convert('RGB').resize((1024, 512), Image.LANCZOS), (k % 2 * 1024, k // 2 * 512)); os.remove(f)
        A.save(OUT, quality=88, method=6)
