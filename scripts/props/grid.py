"""Rajttáblás csapattagok: három felöltözött, tetovált nő a csapat fekete-piros ruhájában, fej fölé tartott kosos táblával; 512x1024-es képkártyák egymás mellett. A táblák végleges rajza: rajttabla.py.
Használat: grid.py <makehuman-data/package> <kimenet.png> <kos.webp> <zen-dots.ttf>"""
import sys, os; sys.path.insert(0, os.path.dirname(__file__))
from people import *
import glob, random
from PIL import Image, ImageDraw, ImageFont
from mathutils import Matrix
KOS, TTF = sys.argv[3:5]
bpy.ops.wm.read_factory_settings(use_empty=True)
S = lambda n: [p for p in glob.glob(P('skins', n, 'textures', '*.png')) if 'diffuse' in p][0]
C = 'clothes'
def q(ax, deg): a = math.radians(deg) / 2; s = math.sin(a); return (ax[0]*s, ax[1]*s, ax[2]*s, math.cos(a))
def mul(a, b): c = Quaternion((a[3], *a[:3])) @ Quaternion((b[3], *b[:3])); return (c.x, c.y, c.z, c.w)
X, Y, Z = (1, 0, 0), (0, 1, 0), (0, 0, 1)
def pose(base, up, bend, yaw):
    p = {k: v for k, v in base.items() if not any(k.startswith(n) for n in ('upperarm', 'lowerarm', 'shoulder', 'clavicle', 'wrist', 'hand'))}
    p['clavicle.L'] = q(Z, 14); p['clavicle.R'] = q(Z, -14); p['upperarm01.L'] = q(Z, up); p['upperarm01.R'] = q(Z, -up); p['lowerarm01.L'] = q(Z, bend); p['lowerarm01.R'] = q(Z, -bend); p['neck01'] = mul(q(Y, yaw), q(X, -4)); return p
st, st3 = POSES['standing01'], POSES['standing05']
W, H = 14.0, 28.0
BLK, RED = ((.012, .012, .015), .75), ((.55, .012, .014), .5)
girls = [('caucasian', 'long01', None, BLK, 0), ('caucasian', 'bob02', ((.62, .42, .2), .6), RED, 9), ('asian', 'long01', ((.05, .03, .03), .7), BLK, -9)]
words = ['RAJT', '27', '']  # a harmadik tábla nevét a játék írja rá (lib/marka-rajz.js)
def tattoo(o, v):
    at = o.data.attributes.new('kar', 'FLOAT', 'POINT'); at.data.foreach_set('value', np.clip((np.abs(v[:, 0]) - 2.35) * 3, 0, 1) * (v[:, 1] > 1))
    m = o.data.materials[0]; nt = m.node_tree; b = nt.nodes['Principled BSDF']; src = b.inputs['Base Color'].links[0].from_socket
    a = nt.nodes.new('ShaderNodeAttribute'); a.attribute_name = 'kar'; g = nt.nodes.new('ShaderNodeTexCoord'); vo = nt.nodes.new('ShaderNodeTexVoronoi'); vo.feature = 'DISTANCE_TO_EDGE'; vo.inputs['Scale'].default_value = 1.5
    no = nt.nodes.new('ShaderNodeTexNoise'); no.inputs['Scale'].default_value = 1.4; no.inputs['Distortion'].default_value = 3; nt.links.new(g.outputs['Object'], no.inputs[0]); nt.links.new(no.outputs[1], vo.inputs[0])
    r = nt.nodes.new('ShaderNodeMapRange'); r.inputs['From Min'].default_value = .02; r.inputs['From Max'].default_value = .06; r.inputs['To Min'].default_value = .8; r.inputs['To Max'].default_value = 0; nt.links.new(vo.outputs[0], r.inputs[0])
    k = nt.nodes.new('ShaderNodeMath'); k.operation = 'MULTIPLY'; nt.links.new(r.outputs[0], k.inputs[0]); nt.links.new(a.outputs['Fac'], k.inputs[1])
    x = nt.nodes.new('ShaderNodeMix'); x.data_type = 'RGBA'; nt.links.new(k.outputs[0], x.inputs[0]); nt.links.new(src, x.inputs[6]); x.inputs[7].default_value = (.03, .035, .05, 1); nt.links.new(x.outputs[2], b.inputs['Base Color'])
for i, (race, hair, ht, top, yaw) in enumerate(girls):
    x = (i + .5) * W; items = [(C, 'Tightjeans', BLK, False), (C, 'Rolled_neck_blouse', top, False), (C, 'shoes03', None, False), ('hair', hair, ht, True)]
    o, pv = person((x, 0, 0), 'f', race, pose([st, st3, st][i], [92, 88, 95][i], [38, 40, 36][i], yaw), items, S(f'young_{race}_female'))
    for a in o[:-1]: a.data.attributes['felso'].data.foreach_set('value', [1.] * len(a.data.vertices))
    tattoo(o[-1], V0); lo = pv[:13000, 1].min(); hand = pv[J['l-hand' if 'l-hand' in J else 'middlefinger1.L____head' if 'middlefinger1.L____head' in J else 'hand.L____head']][:, 1].mean() if any(k in J for k in ('l-hand', 'middlefinger1.L____head', 'hand.L____head')) else pv[:13000, 1].max()
    for a in o: a.location.z -= lo; a.scale.x *= .88
    top_z = pv[:13000, 1].max() - lo
    im = Image.new('RGB', (1024, 512), (6, 6, 9)); d = ImageDraw.Draw(im); d.rectangle([8, 8, 1015, 503], outline=(225, 24, 20), width=12); k = Image.open(KOS).convert('RGBA').resize((440, 440)); im.paste(k, (30, 36), k)
    f = ImageFont.truetype(TTF, 190 if len(words[i]) < 3 else 116); d.text((735, 225), words[i], (255, 255, 255), f, anchor='mm'); d.text((735, 400), 'HENRISLABS', (255, 0, 0), ImageFont.truetype(TTF, 46), anchor='mm'); fn = OUT + f'_t{i}.png'; im.save(fn)
    bm = bpy.data.meshes.new('tabla'); w2, h2 = 5.6, 2.8; zc = top_z + 2.6; bm.from_pydata([(x - w2, -1.0, zc - h2), (x + w2, -1.0, zc - h2), (x + w2, -1.0, zc + h2), (x - w2, -1.0, zc + h2)], [], [(0, 1, 2, 3)]); ul = bm.uv_layers.new()
    for n, uv in enumerate(((0, 0), (1, 0), (1, 1), (0, 1))): ul.data[n].uv = uv
    m = material('t%d' % i, fn, rough=.4); bm.materials.append(m); bpy.context.collection.objects.link(bpy.data.objects.new('tabla', bm)); print('magasság', top_z)
sc = bpy.context.scene; sc.render.engine = 'CYCLES'; sc.cycles.samples = 48; sc.render.film_transparent = True; sc.cycles.use_denoising = False; sc.cycles.transparent_max_bounces = 16
sc.render.resolution_x, sc.render.resolution_y = 1536, 1024
cam = bpy.data.objects.new('c', bpy.data.cameras.new('c')); sc.collection.objects.link(cam); cam.data.type = 'ORTHO'; cam.data.ortho_scale = 3 * W; cam.location = (1.5 * W, -90, H / 2 - .1); cam.rotation_euler = (math.pi / 2, 0, 0); cam.data.clip_end = 400; sc.camera = cam
for e, ro, a in ((1.9, (.8, .2, .5), .25), (.5, (1.2, 0, -.9), 1), (1.6, (-1.1, 0, 2.6), .3)):
    l = bpy.data.objects.new('s', bpy.data.lights.new('s', 'SUN')); l.data.energy = e; l.data.angle = a; l.rotation_euler = ro; sc.collection.objects.link(l)
w = sc.world = bpy.data.worlds.new('w'); w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (.75, .82, .95, 1); w.node_tree.nodes['Background'].inputs[1].default_value = .32
sc.view_settings.view_transform = 'Standard'; sc.render.image_settings.file_format = 'PNG'; sc.render.image_settings.color_mode = 'RGBA'; sc.render.filepath = OUT; bpy.ops.render.render(write_still=True)
for i in range(3): os.remove(OUT + f'_t{i}.png')
