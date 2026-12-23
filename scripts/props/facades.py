"""Homlokzat-csempék: 4x4 stílus, csempénként 2x2 ablakcella (7,2 x 6,4 m). facades.py KI  ->  KI.webp + KI-m.webp (üveg, lámpa, érdesség)"""
import sys, os; sys.path.insert(0, os.path.dirname(__file__))
from kit import *
bpy.ops.wm.read_factory_settings(use_empty=True); R = random.Random(3); W, H, S = 7.2, 6.4, 512
D = dict(noise=.12, dirt=0)
mat('uveg', (.035, .045, .055), .05, dirt=0, noise=0); mat('uvegkorlat', (.30, .38, .40), .1, dirt=0, noise=0); mat('alu', (.45, .47, .49), .35, **D); mat('sotet', (.05, .053, .06), .4, **D); mat('feher', (.74, .73, .70), .6, **D); mat('ko', (.52, .46, .37), .9, 'large_sandstone_blocks_01', .35, dirt=0); mat('vak', (.72, .56, .36), .92, 'white_plaster_02', .3, dirt=0); mat('tegla', (.33, .14, .085), .92, 'brick_wall_10', .5, dirt=0); mat('beton', (.42, .41, .385), .92, 'concrete_wall_008', .25, dirt=0); mat('csempe', (.55, .53, .47), .6, 'concrete_tile_facade', .5, dirt=0); mat('homok', (.62, .47, .31), .93, 'sandstone_blocks_05', .3, dirt=0); mat('pasztell', (.72, .60, .50), .85, 'painted_plaster_wall', .3, dirt=0); mat('arany', (.50, .33, .13), .25, **D); mat('zsalu', (.12, .22, .17), .7, **D); mat('fa', (.20, .115, .06), .8, 'brown_planks_03', .5, dirt=0); mat('redony', (.40, .41, .42), .6, 'painted_metal_shutter', .4, dirt=0); mat('piros', (.42, .06, .04), .8, **D); mat('kek', (.07, .14, .28), .8, **D); mat('lampa', (.8, .75, .6), .3, **D); mat('korlat', (.045, .045, .05), .5, **D); mat('gipsz', (.78, .76, .71), .85, 'white_plaster_02', .3, dirt=0)
CX, CZ = (-1.8, 1.8), (1.6, 4.8)
def wall(p, m, holes, d=.4): # fal, téglalap alakú nyílásokkal (x0,x1,z0,z1)
    xs = sorted({-W/2, W/2, *[h[0] for h in holes], *[h[1] for h in holes]}); zs = sorted({0, H, *[h[2] for h in holes], *[h[3] for h in holes]})
    for a, b in zip(xs, xs[1:]):
        for c, e in zip(zs, zs[1:]):
            if not any(h[0] <= (a+b)/2 <= h[1] and h[2] <= (c+e)/2 <= h[3] for h in holes): p.box(((a+b)/2, d/2, (c+e)/2), (b-a+.002, d, e-c+.002), m)
def glass(p, x0, x1, z0, z1, y=.26, fr='feher', nx=2, tz=.0, f=.07):
    p.box(((x0+x1)/2, y+.02, (z0+z1)/2), (x1-x0, .03, z1-z0), 'uveg')
    for x in np.linspace(x0, x1, nx + 1): p.box((x, y - .03, (z0+z1)/2), (f, .1, z1-z0), fr)
    for z in (z0, z1): p.box(((x0+x1)/2, y - .03, z), (x1-x0+f, .1, f), fr)
    if tz: p.box(((x0+x1)/2, y - .03, z0 + (z1-z0)*tz), (x1-x0, .08, f), fr)
def rails(p, x, z, w, d=1., slab='gipsz'):
    p.box((x, -d/2, z), (w, d, .16), slab); p.box((x, -d, z + 1.05), (w, .05, .06), 'korlat'); [p.box((x - w/2 + k * w / round(w * 8), -d, z + .55), (.022, .022, 1), 'korlat') for k in range(round(w * 8) + 1)]; [p.box((x + s*w/2, -d/2, z + 1.05), (.05, d, .06), 'korlat') for s in (-1, 1)]
def ac(p, x, z): p.box((x, -.22, z), (.85, .4, .6), 'gipsz', bev=.03); p.lathe([(.01, 0), (.22, 0), (.24, .02)], 'korlat', 14, Matrix.Translation((x - .12, -.43, z)) @ Matrix.Rotation(PI/2, 4, 'X'))
def s0(p): [ (p.box((0, .1, z - 1.6 + .55), (W, .5, 1.1), 'alu'), p.box((0, -.13, z - .5), (W, .12, .08), 'sotet'), glass(p, -W/2, W/2, z - .5, z + 1.6, .22, 'sotet', 6, .8, .06)) for z in CZ ]; [p.box((x, -.02, H/2), (.35, .5, H), 'alu') for x in (-3.6, 0)]
def s1(p): glass(p, -W/2, W/2, 0, H, .12, 'alu', 6, 0, .06); [p.box((0, .0, z), (W, .16, .62), 'sotet') for z in (0, 3.2)]; [p.box((x, -.12, H/2), (.05, .26, H), 'alu') for x in np.linspace(-3.6, 2.4, 6)]
def s2(p):
    wall(p, 'ko', [(x-.62, x+.62, z-1., z+1.05) for x in CX for z in CZ])
    for z in CZ:
        for x in CX: glass(p, x-.62, x+.62, z-1, z+1.05, .3, 'feher', 2, .7); [p.box((x + s*.75, -.05, z+.05), (.24, .16, 2.3), 'gipsz') for s in (-1, 1)]; p.box((x, -.14, z-1.1), (1.9, .34, .16), 'gipsz'); p.box((x, -.1, z+1.22), (1.9, .26, .2), 'gipsz'); p.box((x, -.17, z+1.36), (2.1, .4, .1), 'gipsz')
        p.box((0, -.06, z-1.55), (W, .2, .22), 'gipsz')
def s3(p):
    wall(p, 'vak', [(x-.5, x+.5, z-1.25, z+.95) for x in CX for z in CZ])
    for i, x in enumerate(CX):
        for j, z in enumerate(CZ): glass(p, x-.5, x+.5, z-1.25, z+.95, .3, 'feher', 2, .75); [p.box((x + s*.78, -.04, z-.15), (.5, .07, 2.2), 'zsalu') for s in (-1, 1)]; [p.box((x + s*.78, -.08, z - 1.1 + k*.2), (.42, .03, .05), 'zsalu') for s in (-1, 1) for k in range(10)]; rails(p, x, z-1.32, 2.3 if (i+j) % 2 else 1.3, .85 if (i+j) % 2 else .28); p.box((x, -.06, z+1.07), (1.3, .18, .14), 'gipsz')
def s4(p):
    wall(p, 'tegla', [(x-1.05, x+1.05, z-.9, z+.95) for x in CX for z in CZ])
    for z in CZ:
        for x in CX: glass(p, x-1.05, x+1.05, z-.9, z+.95, .28, 'korlat', 4, .66, .05); p.box((x, .2, z+.02), (2.1, .06, .05), 'korlat'); p.box((x, -.08, z-1), (2.4, .28, .15), 'beton'); p.box((x, -.03, z+1.07), (2.5, .12, .24), 'beton')
    [p.box((x, -.12, H/2), (.6, .24, H), 'tegla') for x in (-3.6, 0)]
def s5(p):
    for z in CZ:
        p.box((0, -.55, z-1.6), (W, 1.9, .22), 'beton'); p.box((0, -1.42, z-1.05), (W, .14, .9), 'beton'); p.box((0, .4, z), (W, .1, 3.2), 'beton'); [glass(p, x-1.2, x+1.2, z-1.35, z+.95, .28, 'alu', 3) for x in CX]
    [p.box((x, -.6, H/2), (.22, 1.9, H), 'beton') for x in (-3.6, 0)]; ac(p, 2.9, 5.0); p.box((-2.4, -1.35, 2.0), (.9, .04, .8), 'kek'); p.box((-1.4, -1.35, 2.05), (.6, .04, .7), 'feher')
def s6(p):
    wall(p, 'csempe', [(x-.95, x+.95, z-.65, z+.85) for x in CX for z in CZ])
    for i, x in enumerate(CX):
        for j, z in enumerate(CZ): glass(p, x-.95, x+.95, z-.65, z+.85, .22, 'alu', 3); p.box((x, -.3, z+1.02), (2.2, .6, .07), 'beton'); ac(p, x + (.5 if i else -.5), z-1.1) if (i+j) % 2 or j else None
    p.box((1.8, -.35, 4.3), (2.1, .7, .06), 'korlat'); [p.box((.8 + k*.13, -.7, 4.75), (.02, .02, .9), 'korlat') for k in range(16)]; [p.box((x, -.55, 1.15), (.5, .03, .6), m) for x, m in ((-2.4, 'piros'), (-1.8, 'feher'), (-1.2, 'kek'))]; p.tube([(-.05, -.12, 0), (-.05, -.12, H)], .06, 'beton', 6)
def s7(p):
    for z in CZ:
        p.box((0, -.6, z-1.6), (W, 2.0, .24), 'feher'); p.box((0, -1.5, z-.95), (W, .03, 1.0), 'uvegkorlat'); p.box((0, -1.5, z-.42), (W, .07, .06), 'alu'); p.box((0, .45, z), (W, .1, 3.2), 'gipsz'); [glass(p, x-1.45, x+1.45, z-1.4, z+1.1, .3, 'sotet', 3) for x in CX]
    [p.box((x, -.55, H/2), (.12, 1.8, H), 'gipsz') for x in (-3.6, 0)]; [p.box((x, -.8, .55), (.7, .6, .5), 'fa') for x in (-2.6, 1.2)]
def s8(p):
    wall(p, 'homok', [(x-.6, x+.6, z-1, z+.7) for x in CX for z in CZ])
    for i, x in enumerate(CX):
        for j, z in enumerate(CZ):
            glass(p, x-.6, x+.6, z-1, z+.7, .3, 'fa', 2); [p.box((x + math.cos(t)*.68, -.03, z+.7 + math.sin(t)*.75), (.2, .14, .26), 'gipsz', rot=(0, -t + PI/2, 0)) for t in np.linspace(0, PI, 9)]; p.box((x, .12, z+1.0), (1.05, .1, .6), 'fa')
            if (i+j) % 2: p.box((x, -.45, z-.15), (1.6, .8, 1.9), 'fa'); [p.box((x-.7+k*.2, -.88, z-.1), (.05, .05, 1.6), 'arany') for k in range(8)]; [p.box((x, -.88, z-.8+k*.23), (1.5, .04, .05), 'arany') for k in range(7)]
    [p.box((0, -.05, z), (W, .16, .18), 'gipsz') for z in (.06, 3.26)]
def s9(p): glass(p, -W/2, W/2, 0, H, .3, 'sotet', 4, 0, .05); [p.box((0, .12, z), (W, .4, .8), 'sotet') for z in (0, 3.2)]; [p.box((x, -.18, H/2), (.11, .75, H), 'gipsz') for x in np.linspace(-3.6, 3.0, 12)]
def s10(p):
    wall(p, 'pasztell', [(x-1.05, x+1.05, z-.75, z+.75) for x in CX for z in CZ])
    for z in CZ: [glass(p, x-1.05, x+1.05, z-.75, z+.75, .25, 'feher', 3, .5) for x in CX]; p.box((0, -.4, z+.92), (W, .8, .13), 'feher'); [p.box((0, -.03, z-1.05-k*.16), (W, .1, .06), 'feher') for k in range(3)]
    p.box((0, -.15, H/2), (.45, .3, H), 'feher')
def s11(p): glass(p, -W/2, W/2, 0, H, .15, 'arany', 8, 0, .05); [p.box((0, .02, z), (W, .22, .5), 'arany') for z in (0, 3.2)]; [p.box((x, -.1, H/2), (.42, .35, H), 'arany') for x in (-3.6, 0)]
def shop(p, m, aw):
    wall(p, m, [(x-1.5, x+1.5, .15, 2.6) for x in CX] + [(x-.62, x+.62, 3.9, 5.8) for x in CX]); [glass(p, x-1.5, x+1.5, .15, 2.6, .3, 'korlat', 3, .8) for x in CX]; [glass(p, x-.62, x+.62, 3.9, 5.8, .3, 'feher', 2, .7) for x in CX]; p.box((0, -.12, 3.1), (W, .3, .55), 'sotet'); p.box((0, -.2, 3.5), (W, .5, .14), 'gipsz'); [p.box((x, -.3, 3.1), (2.2, .06, .3), 'lampa') for x in CX]
    for x, c in zip(CX, aw): p.sheet(lambda u, v: (x + (u-.5)*3.1, -.1 - 1.2*v, 2.85 - .55*v), 8, 1, c, two=True, smooth=False)
def s12(p): shop(p, 'ko', ('piros', 'kek'))
def s13(p):
    wall(p, 'ko', [(x-1.2, x+1.2, 0, 3.0) for x in CX] + [(x-.62, x+.62, 3.9, 5.9) for x in CX], .5); [glass(p, x-1.2, x+1.2, 0, 3., 1.5, 'fa', 3, .75) for x in CX]; [p.box((x + math.cos(t)*1.3, -.04, 2.7 + math.sin(t)*.55), (.32, .16, .36), 'gipsz', rot=(0, -t + PI/2, 0)) for x in CX for t in np.linspace(.1, PI-.1, 11)]; [p.box((x, .2, 3.02), (2.0, .3, .36), 'ko') for x in CX]; [glass(p, x-.62, x+.62, 3.9, 5.9, .3, 'feher', 2, .7) for x in CX]; p.box((0, -.15, 3.55), (W, .4, .2), 'gipsz'); [p.box((x, .9, 2.4), (.25, .25, .35), 'lampa') for x in CX]
def s14(p): glass(p, -W/2, W/2, 0, 5.4, .8, 'sotet', 6, .5, .07); p.box((0, .2, 5.9), (W, 1.4, 1.), 'gipsz'); [p.lathe([(.33, 0), (.33, 5.5)], 'gipsz', 16, Matrix.Translation((x, -.2, 0))) for x in (-3.6, 0)]; p.box((0, -.9, 3.6), (W, 2, .2), 'sotet'); [p.lathe([(.01, 0), (.12, 0), (.12, .05)], 'lampa', 10, Matrix.Translation((x, -1.93, 3.58)) @ Matrix.Rotation(PI/2, 4, 'X')) for x in np.linspace(-3.2, 3.2, 9)]; p.box((0, -1.92, 3.6), (5, .05, .12), 'lampa')
def s15(p): wall(p, 'beton', [(x-1.4, x+1.4, 0, 2.8) for x in CX] + [(x-1.2, x+1.2, 4.2, 5.6) for x in CX]); p.box((-1.8, .25, 1.4), (2.8, .06, 2.8), 'redony'); glass(p, .4, 3.2, .1, 2.8, .25, 'alu', 3, .8); [glass(p, x-1.2, x+1.2, 4.2, 5.6, .25, 'alu', 3) for x in CX]; ac(p, -2.6, 3.4); p.box((1.8, -.2, 3.15), (3.0, .3, .5), 'piros'); p.box((1.8, -.37, 3.15), (2.6, .04, .3), 'lampa'); p.tube([(0, -.1, 0), (0, -.1, H)], .06, 'korlat', 6)
sc = bpy.context.scene; sc.render.engine = 'CYCLES'; sc.cycles.samples = 40; sc.cycles.use_denoising = False
for i in range(16):
    p = P('f%d' % i, 64); globals()['s%d' % i](p); bmesh.ops.recalc_face_normals(p.bm, faces=[]); me = bpy.data.meshes.new(p.name); p.bm.to_mesh(me); [me.materials.append(MATS[m]) for m in p.ms]
    for dx in (-1, 0, 1):
        for dz in (-1, 0, 1): o = bpy.data.objects.new('o', me); o.location = (i % 4 * 40 + dx * W, 0, -(i // 4) * 40 + dz * H); sc.collection.objects.link(o)
c = bpy.data.objects.new('c', bpy.data.cameras.new('c')); sc.collection.objects.link(c); sc.camera = c; c.data.type = 'ORTHO'; c.data.ortho_scale = W; c.rotation_euler = (PI/2, 0, 0); c.data.clip_end = 100; c.data.sensor_fit = 'HORIZONTAL'
w = sc.world = bpy.data.worlds.new('w'); w.use_nodes = True; N, L = w.node_tree.nodes, w.node_tree.links; tc = N.new('ShaderNodeTexCoord'); se = N.new('ShaderNodeSeparateXYZ'); mr = N.new('ShaderNodeMapRange'); mr.inputs['From Min'].default_value = -.5; mr.inputs['From Max'].default_value = .9; mr.inputs['To Min'].default_value = .35; mr.inputs['To Max'].default_value = 1.7; L.new(tc.outputs['Generated'], se.inputs[0]); L.new(se.outputs[2], mr.inputs[0]); L.new(mr.outputs[0], N['Background'].inputs[1]); N['Background'].inputs[0].default_value = (1, 1, 1, 1)
sc.render.resolution_x = S; sc.render.resolution_y = S; sc.render.pixel_aspect_x = H / W if H < W else 1; sc.render.pixel_aspect_x, sc.render.pixel_aspect_y = 1, 1; sc.render.resolution_y = round(S * H / W); sc.view_settings.view_transform = 'Standard'; sc.render.image_settings.color_mode = 'RGB'
from PIL import Image
out = sys.argv[1]
def shoot(fn, sz):
    A = Image.new('RGB', (4 * sz, 4 * sz))
    for i in range(16): c.location = (i % 4 * 40, -30, -(i // 4) * 40 + H / 2); sc.render.filepath = out + '_t.png'; bpy.ops.render.render(write_still=True); A.paste(Image.open(out + '_t.png').convert('RGB').resize((sz, sz), 1), (i % 4 * sz, i // 4 * sz))
    A.save(fn, quality=84, method=6); return A
a = shoot(out + '.webp', S)
for k, m in MATS.items():
    nt = m.node_tree; e = nt.nodes.new('ShaderNodeEmission'); r = nt.nodes['Principled BSDF'].inputs['Roughness'].default_value; e.inputs[0].default_value = (1. if k == 'uveg' else 0., 1. if k == 'lampa' else 0., r, 1); nt.links.new(e.outputs[0], nt.nodes['Material Output'].inputs[0])
sc.view_settings.view_transform = 'Raw'; sc.cycles.samples = 6; shoot(out + '-m.webp', S // 2); a.resize((1400, 1400)).save(out + '.png')
