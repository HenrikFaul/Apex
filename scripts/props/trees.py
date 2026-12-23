"""16 fafaj és bokor képe (4x4 cella), saját generált növényekből. trees.py KI.png"""
import bpy, math, random, sys
import numpy as np
from mathutils import Vector
PI = math.pi; bpy.ops.wm.read_factory_settings(use_empty=True); R = random.Random(12); G = np.random.default_rng(12); PX = 512; S = 20.0
def mat(n, c, trans=.0, rough=.7, var=.35):
    m = bpy.data.materials.new(n); m.use_nodes = True; N, L = m.node_tree.nodes, m.node_tree.links; b = N['Principled BSDF']; b.inputs['Roughness'].default_value = rough
    g = N.new('ShaderNodeNewGeometry'); r = N.new('ShaderNodeValToRGB'); e = r.color_ramp.elements; e[0].color = (*[x * (1 - var) for x in c], 1); e[1].color = (c[0] * (1 + var * 1.5), c[1] * (1 + var), c[2] * (1 + var * .6), 1)
    nz = N.new('ShaderNodeTexNoise'); nz.inputs['Scale'].default_value = .9; L.new(g.outputs['Position'], nz.inputs['Vector'])
    ad = N.new('ShaderNodeMath'); ad.operation = 'MULTIPLY_ADD'; ad.inputs[1].default_value = .5; L.new(g.outputs['Random Per Island'], ad.inputs[0]); mm = N.new('ShaderNodeMath'); mm.inputs[1].default_value = .55; mm.operation = 'MULTIPLY'; L.new(nz.outputs[0], mm.inputs[0]); L.new(mm.outputs[0], ad.inputs[2]); L.new(ad.outputs[0], r.inputs[0])
    if trans:
        t = N.new('ShaderNodeBsdfTranslucent'); mx = N.new('ShaderNodeMixShader'); mx.inputs[0].default_value = trans; L.new(r.outputs[0], b.inputs['Base Color']); L.new(r.outputs[0], t.inputs[0]); L.new(b.outputs[0], mx.inputs[1]); L.new(t.outputs[0], mx.inputs[2]); L.new(mx.outputs[0], N['Material Output'].inputs[0])
    else: L.new(r.outputs[0], b.inputs['Base Color'])
    return m
def mesh(v, f, m, o, smooth=False):
    me = bpy.data.meshes.new('x'); me.from_pydata([tuple(p) for p in v], [], f); me.materials.append(m); ob = bpy.data.objects.new('x', me); ob.location = o; bpy.context.collection.objects.link(ob)
    if smooth: me.shade_smooth()
def quads(P, U, V, l, w, m, o): # levélkék: rombusz, P: tő, U: hossztengely, V: szélesség
    l = np.asarray(l).reshape(-1, 1) if np.ndim(l) else l; w = np.asarray(w).reshape(-1, 1) if np.ndim(w) else w; n = len(P)
    a = np.stack([P, P + U * l * .45 + V * w, P + U * l, P + U * l * .45 - V * w], 1).reshape(-1, 3); me = bpy.data.meshes.new('l'); me.vertices.add(4 * n); me.vertices.foreach_set('co', a.ravel()); me.loops.add(4 * n); me.loops.foreach_set('vertex_index', np.arange(4 * n)); me.polygons.add(n); me.polygons.foreach_set('loop_start', np.arange(n) * 4); me.update(); me.validate(); me.materials.append(m)
    ob = bpy.data.objects.new('l', me); ob.location = o; bpy.context.collection.objects.link(ob)
unit = lambda a: a / np.maximum(np.linalg.norm(a, axis=1, keepdims=True), 1e-9)
def limb(pts, r0, r1, m, o, n=9):
    pts = [Vector(p) for p in pts]; K = len(pts); v = []; f = []
    for i, p in enumerate(pts):
        d = (pts[min(i+1, K-1)] - pts[max(i-1, 0)]).normalized(); a = d.orthogonal().normalized(); b = d.cross(a); r = r0 + (r1 - r0) * i / (K - 1)
        for k in range(n): t = 2 * PI * k / n; v.append(p + (a * math.cos(t) + b * math.sin(t)) * r * R.uniform(.88, 1.12))
    for i in range(K - 1):
        for k in range(n): q = (k + 1) % n; f.append((i*n+k, i*n+q, (i+1)*n+q, (i+1)*n+k))
    mesh(v, f, m, o, True)
def bend(a, b, k, n=7, sag=0): a, b = Vector(a), Vector(b); j = Vector([R.uniform(-k, k) for _ in range(3)]); return [a.lerp(b, t) + j * math.sin(PI * t) + Vector((0, 0, sag * math.sin(PI * t))) for t in np.linspace(0, 1, n)]
def blob(c, r, n, m, o, l=.32, w=.1, shell=.55, droop=0.): # lombgömb: levelek a héjban, kifelé-felfelé álló
    d = unit(G.normal(size=(n, 3))); d[:, 2] = np.where(d[:, 2] < -.35, -d[:, 2] * .5, d[:, 2]); q = G.uniform(shell, 1.06, (n, 1)); P = np.array(c) + d * q * np.array(r); U = unit(d + G.normal(size=(n, 3)) * .8 + (0, 0, .25 - droop)); V = unit(np.cross(U, G.normal(size=(n, 3)))); quads(P, U, V, l * G.uniform(.7, 1.25, n), w * G.uniform(.7, 1.2, n), m, o)
def crown(o, H, top, blobs, br, r0, bark, leaf, l=.32, w=.1, dens=230, droop=0., shell=.5, lean=0):
    tp = (lean, 0, top); limb(bend((0, 0, 0), tp, .25, 9), r0, r0 * .55, bark, o)
    for c, r in blobs:
        if br: limb(bend((lean * .8, 0, top * R.uniform(.72, 1.)), (c[0], c[1], c[2] - r[2] * .2), .35, 7, -.2), r0 * .42, r0 * .1, bark, o, 7)
        for _ in range(15): d = Vector((R.gauss(0, 1), R.gauss(0, 1), R.gauss(.4, .8))).normalized(); s = R.uniform(.22, .5); cc = [c[i] + d[i] * r[i] * .9 for i in range(3)]; rr = [x * s * R.uniform(.7, 1.1) for x in r]; blob(cc, rr, int(dens * rr[0] * max(rr[2], .3) * 4.6 + 90), leaf, o, l * .62, w * .62, shell * .5, droop); br and limb(bend(c, cc, .1, 4), r0 * .1, r0 * .03, bark, o, 5)
def rb(n, X, Z0, Z1, rmin, rmax, fz=.75, prof=None):
    out = []
    for i in range(n): a = 2 * PI * i / n * 2.4 + R.uniform(-.4, .4); t = (i + .5) / n; z = Z0 + (Z1 - Z0) * t; q = X * (prof(t) if prof else math.sqrt(max(.05, 1 - (2 * t - .9) ** 2 * .75))) * R.uniform(.55, 1); r = R.uniform(rmin, rmax); out.append(((q * math.cos(a), q * math.sin(a), z), (r, r, r * fz)))
    return out
b1 = mat('b1', (.10, .075, .055)); b2 = mat('b2', (.20, .165, .13)); b3 = mat('b3', (.42, .39, .34), var=.5); bp = mat('bp', (.17, .125, .085), var=.5); trk = mat('dry', (.26, .19, .10), .2)
g1 = mat('g1', (.055, .115, .022), .35); g2 = mat('g2', (.09, .155, .03), .4); gd = mat('gd', (.026, .058, .018), .2); gp = mat('gp', (.075, .125, .035), .3, .45); ge = mat('ge', (.10, .135, .07), .35); gs = mat('gs', (.62, .33, .38), .45, var=.3); gb = mat('gb', (.12, .20, .035), .45); gy = mat('gy', (.30, .27, .12), .3); gn = mat('gn', (.032, .075, .028), .2)
def frond(o, base, az, el, L, m, kind):
    n = 26; pts = []; p = np.array(base, float); e = el; h = np.array((math.cos(az), math.sin(az), 0)); dirs = []
    for i in range(n): d = h * math.cos(e) + np.array((0, 0, math.sin(e))); dirs.append(d); pts.append(p.copy()); p = p + d * L / n; e -= (1.55 if kind != 'fan' else .3) / n * (1 + i / n * .9) * (1.1 if el > .2 else .75)
    limb([tuple(q) for q in pts], .045, .012, m, o, 4); side = np.array((-math.sin(az), math.cos(az), 0)); P, U, W, l = [], [], [], []
    for i in range(4, n):
        for s in (-1, 1):
            for k in range(3): t = (i + k / 3) / n; ln = L * .20 * math.sin(PI * min(t * .92 + .1, 1)) ** .7 + .1; dd = dirs[i]; up = np.cross(side, dd); u = side * s * .85 + dd * .62 - np.array((0, 0, 1)) * (.35 + R.random() * .35) + up * .12; P.append(pts[i] + dd * L / n * k / 3); U.append(u); W.append(dd); l.append(ln)
    U = unit(np.array(U)); quads(np.array(P), U, unit(np.array(W)), np.array(l), .034, m, o)
def palm(o, H, r, kind, lean=0):
    limb([(lean * (z / H) ** 2, 0, z) for z in np.linspace(0, H, 24)], r * 1.25, r * .8, bp, o, 12); T = (lean, 0, H)
    if kind == 'fan':
        for i in range(46):
            az = R.uniform(0, 2 * PI); el = R.uniform(-.75, 1.45); d = np.array((math.cos(az) * math.cos(el), math.sin(az) * math.cos(el), math.sin(el))); q = np.array(T) + d * 1.5; limb([T, tuple(q)], .03, .015, gp, o, 4); sd = unit(np.cross(d, (0, 0, 1.))[None])[0]; an = np.linspace(-1.35, 1.35, 26)[:, None]; U = unit(np.cos(an) * d + np.sin(an) * sd - np.array((0, 0, .22 + .2 * R.random()))); quads(np.repeat(q[None], 26, 0), U, unit(np.cross(U, np.cross(d, sd))), 1.05, .055, gp if el > -.35 else trk, o)
        for i in range(500 // 12): z = H - R.uniform(.3, 2.6); a = R.uniform(0, 6.3); quads(np.repeat([[lean + r * math.cos(a), r * math.sin(a), z]], 9, 0), unit(np.c_[G.normal(math.cos(a) * .5, .25, 9), G.normal(math.sin(a) * .5, .25, 9), np.full(9, -1.)]), unit(G.normal(size=(9, 3))), 1.0, .07, trk, o)
    else:
        N = 54 if kind == 'date' else 30
        for i in range(N): t = i / N; frond(o, T, i * 2.39996, 1.45 - t * (1.95 if kind == 'date' else 1.75), R.uniform(3.6, 4.4) if kind == 'date' else R.uniform(4.6, 5.6), gp if t < .93 else trk, kind)
cells = []
def cell(i): return (i % 4 * S, 0, -(i // 4 + 1) * S)
palm(cell(0), 9.5, .30, 'date'); palm(cell(1), 15, .26, 'fan'); palm(cell(2), 11.5, .17, 'coco', 1.7)
o = cell(3) # ciprus
limb([(0, 0, 0), (0, 0, 13)], .22, .05, b1, o)
for i in range(70): t = i / 70; r = 1.35 * math.sin(PI * min(.12 + t * .93, 1)) ** .75 * (1 - t * .25); a = i * 2.4; blob((math.cos(a) * r * .45, math.sin(a) * r * .45, .6 + t * 13.6), (r * .62 + .12, r * .62 + .12, 1.0), 700, gn, o, .28, .045, .3, -.9)
o = cell(4); crown(o, 13, 9.5, [((x, y, 11.3 + R.uniform(-.5, .5)), (2.1, 2.1, .85)) for x, y in ((-3.4, 0), (-1.5, 1.5), (0, -1.6), (1.6, 1.2), (3.5, -.2), (0, 0))], 1, .36, b2, gd, .34, .035, 560) # mandulafenyő
o = cell(5); crown(o, 12, 6, rb(13, 3.7, 4.2, 10.6, 1.9, 2.5, .85), 1, .42, b1, g1, .30, .11, 250) # tölgy
o = cell(6); crown(o, 14, 11, rb(17, 1.5, 3, 14.5, 1.1, 1.6, 1.2, lambda t: math.sin(PI * (.2 + t * .75))), 1, .2, b3, g2, .22, .08, 330) # nyír
o = cell(7); crown(o, 15, 9, rb(11, 3.6, 7.5, 14, 1.4, 2.0, .7), 1, .34, b3, ge, .42, .055, 250, .9, .35, .5) # eukaliptusz
o = cell(8); crown(o, 8, 3, rb(12, 3.3, 3.2, 7.2, 1.4, 1.9, .7), 1, .26, b1, gs, .17, .10, 520) # cseresznye
o = cell(9); crown(o, 12, 6.5, rb(12, 3.0, 4.5, 11.5, 1.7, 2.3, .95), 1, .34, b3, gb, .34, .15, 220) # platán/juhar
o = cell(10); crown(o, 8, 4.6, [((x, y, 6.6 + R.uniform(-.4, .4)), (1.9, 1.9, .5)) for x, y in ((-3.3, 0), (-1.2, 1.2), (.8, -1.3), (2.4, .8), (4, -.2))], 1, .26, b2, ge, .16, .05, 700) # akácia
o = cell(11) # sűrű bozót, sövénysor
for i in range(26): x = R.uniform(-3.6, 3.6); h = R.uniform(1., 2.3); blob((x, R.uniform(-.6, .6), h * .55), (.95, .8, h * .55), 1100, g1 if i % 3 else g2, o, .17, .07, .35)
o = cell(12) # homoki fű
for i in range(60): x, y = R.gauss(0, 1.3), R.gauss(0, .5); n = 60; quads(np.c_[np.full(n, x) + G.normal(0, .1, n), np.full(n, y), np.zeros(n)], unit(np.c_[G.normal(.12, .32, n), G.normal(0, .3, n), np.ones(n)]), unit(np.c_[np.ones(n), G.normal(0, .5, (n, 2))]), G.uniform(.7, 1.5, n), .014, gy if i % 3 else ge, o)
o = cell(13) # trópusi, dús lomb
crown(o, 14, 8, rb(15, 4.2, 3.6, 12.5, 2.0, 2.8, .8), 1, .5, b2, gn, .5, .2, 130)
o = cell(14) # bambusz
for i in range(48): x, y = R.gauss(0, 1.), R.gauss(0, .6); h = R.uniform(6.5, 10); tx = x + R.uniform(-1, 1) * h * .22; P = bend((x, y, 0), (tx, y, h), .2, 9); limb(P, .055, .02, g2, o, 5); [blob(tuple(P[k]), (.75, .6, .55), 90, gb, o, .42, .04, .1, 1.1) for k in range(3, 9)]
o = cell(15) # sivatagi bokor
for i in range(30): x = R.gauss(0, 1.); h = R.uniform(.6, 1.6); limb(bend((x * .3, 0, 0), (x * 1.3, R.uniform(-.5, .5), h), .1, 5), .035, .01, b2, o, 4); blob((x * 1.3, R.uniform(-.5, .5), h), (.5, .5, .36), 420, ge if i % 3 else gy, o, .12, .035, .2)
sc = bpy.context.scene; sc.render.engine = 'CYCLES'; sc.cycles.samples = 24; sc.cycles.use_denoising = False; sc.render.film_transparent = True; sc.cycles.max_bounces = 4
c = bpy.data.objects.new('c', bpy.data.cameras.new('c')); sc.collection.objects.link(c); sc.camera = c; c.data.type = 'ORTHO'; c.data.ortho_scale = 4 * S; c.location = (1.5 * S, -150, -2 * S + .0); c.rotation_euler = (PI / 2, 0, 0); c.data.clip_end = 400
for e, ro, a in ((3.4, (.85, .15, -.6), .12), (.6, (1.2, 0, .9), 1)): l = bpy.data.objects.new('s', bpy.data.lights.new('s', 'SUN')); l.data.energy = e; l.data.angle = a; l.rotation_euler = ro; sc.collection.objects.link(l)
w = sc.world = bpy.data.worlds.new('w'); w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (.62, .75, .95, 1); w.node_tree.nodes['Background'].inputs[1].default_value = .9
sc.view_settings.view_transform = 'Standard'; sc.render.image_settings.color_mode = 'RGBA'; K = 720; sc.render.resolution_x = sc.render.resolution_y = 4 * K; sc.render.filepath = sys.argv[1]; bpy.ops.render.render(write_still=True)
from PIL import Image
im = Image.open(sys.argv[1]).convert('RGBA'); A = np.asarray(im).astype(np.float32); out = np.zeros((PX * 4, PX * 4, 4), np.uint8); asp = []; hs = []
for i in range(16):
    y, x = i // 4 * K, i % 4 * K; a = A[y:y+K, x:x+K]; a[:int(K * .03)] = 0; ys, xs = np.where(a[..., 3] > 40); cx = K // 2; h = max(cx - xs.min(), xs.max() - cx) + 2; t = max(ys.min() - 2, 0); q = a[t:, max(cx - h, 0):cx + h]; asp.append(round(q.shape[1] / q.shape[0], 3)); hs.append(round(q.shape[0] / K * S, 1))
    p = q.copy(); p[..., :3] *= p[..., 3:] / 255; p = np.stack([np.asarray(Image.fromarray(p[..., k]).resize((PX - 8, PX - 4), 1)) for k in range(4)], -1); al = p[..., 3:]; rgb = p[..., :3] / np.maximum(al / 255, .02); solid = al[..., 0] > 60; mean = rgb[solid].mean(0); rgb = np.where(al > 12, rgb, mean); al = np.clip(al * 1.25, 0, 255)
    Y, X = i // 4 * PX + 4, i % 4 * PX + 4; out[i // 4 * PX:(i // 4 + 1) * PX, i % 4 * PX:(i % 4 + 1) * PX, :3] = np.clip(mean, 0, 255); out[Y:Y + PX - 4, X:X + PX - 8] = np.clip(np.concatenate([rgb, al], -1), 0, 255)
Image.fromarray(out).save(sys.argv[1].replace('.png', '.webp'), quality=80, alpha_quality=85, method=6, exact=True); b = Image.new('RGB', (2048, 2048), (150, 170, 190)); f = Image.fromarray(out); b.paste(f, (0, 0), f); b.resize((1400, 1400)).save(sys.argv[1]); print('arány', asp, 'magasság', hs)
