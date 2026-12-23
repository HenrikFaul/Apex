"""Kis modellező-készlet Blenderhez: elemek, anyagok, közös atlaszba sütés, tömör kivitel."""
import bpy, bmesh, math, json, struct, os, random
import numpy as np
from mathutils import Matrix, Vector, Euler
PI = math.pi
TEX = os.environ.get('PHTEX', '')
MATS = {}

def mat(name, col, rough=.7, img=None, scale=1., mul=1., tint=0, emit=0, dirt=.35, noise=.10, spec=.5):
    """tint: a játékban színezhető felület; emit: éjjel világít; dirt: talaj közeli szennyeződés"""
    m = bpy.data.materials.new(name); m.use_nodes = True; nt = m.node_tree; N, L = nt.nodes, nt.links; b = N['Principled BSDF']
    m['tint'] = tint; geo = N.new('ShaderNodeNewGeometry'); tc = N.new('ShaderNodeTexCoord')
    def mulc(a, fac_out=None, val=None):
        v = N.new('ShaderNodeVectorMath'); v.operation = 'MULTIPLY' if fac_out is None and val is not None else 'SCALE'; L.new(a, v.inputs[0])
        if val is not None: v.inputs[1].default_value = val
        else: L.new(fac_out, v.inputs['Scale'])
        return v.outputs[0]
    if img:
        t = N.new('ShaderNodeTexImage'); t.image = bpy.data.images.load(os.path.join(TEX, img + '_d.jpg'), check_existing=True); t.projection = 'BOX'; t.projection_blend = .15
        mp = N.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = (scale,) * 3; L.new(tc.outputs['Object'], mp.inputs[0]); L.new(mp.outputs[0], t.inputs[0])
        px = np.empty(len(t.image.pixels), np.float32); t.image.pixels.foreach_get(px); q = px.reshape(-1, 4)[::97, :3]; q = np.where(q < .04045, q / 12.92, ((q + .055) / 1.055) ** 2.4).mean(0)
        c = mulc(t.outputs[0], val=tuple(x * mul / max(float(a), .01) for x, a in zip(col, q)))  # a kép átlagszíne = col
    else:
        r = N.new('ShaderNodeRGB'); r.outputs[0].default_value = (*col, 1); c = r.outputs[0]
    n = N.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value = 2.3; n.inputs['Detail'].default_value = 6; L.new(tc.outputs['Object'], n.inputs['Vector'])
    mr = N.new('ShaderNodeMapRange'); mr.inputs['From Min'].default_value = .3; mr.inputs['From Max'].default_value = .7; mr.inputs['To Min'].default_value = 1 - noise; mr.inputs['To Max'].default_value = 1 + noise * .5
    L.new(n.outputs[0], mr.inputs[0]); c = mulc(c, mr.outputs[0])
    if dirt:
        s = N.new('ShaderNodeSeparateXYZ'); L.new(tc.outputs['Object'], s.inputs[0]); d = N.new('ShaderNodeMapRange')
        d.inputs['From Max'].default_value = .7; d.inputs['To Min'].default_value = 1 - dirt; L.new(s.outputs[2], d.inputs[0]); c = mulc(c, d.outputs[0])
    L.new(c, b.inputs['Base Color']); b.inputs['Roughness'].default_value = rough
    if emit: b.inputs['Emission Color'].default_value = (emit,) * 3 + (1,); b.inputs['Emission Strength'].default_value = 1
    else: b.inputs['Emission Strength'].default_value = 0
    MATS[name] = m; return m

class P:
    """Egy kellék; a talaj z=0, előre -Y néz (a játékban +Z)."""
    all = []
    def __init__(s, name, px=256): s.name, s.px, s.bm, s.ms = name, px, bmesh.new(), []; P.all.append(s)
    def mi(s, m):
        if m not in s.ms: s.ms.append(m)
        return s.ms.index(m)
    def add(s, vs, fs, m, M=None, smooth=False):
        M = M or Matrix(); v = [s.bm.verts.new(M @ Vector(p)) for p in vs]; i = s.mi(m); out = []
        for f in fs:
            try: g = s.bm.faces.new([v[k] for k in f])
            except ValueError: continue
            g.material_index = i; g.smooth = smooth; out.append(g)
        return v, out
    def box(s, c, d, m, rot=(0, 0, 0), bev=0, seg=1, M=None, taper=1):
        x, y, z = (k / 2 for k in d); t = taper
        vs = [(-x, -y, -z), (x, -y, -z), (x, y, -z), (-x, y, -z), (-x*t, -y*t, z), (x*t, -y*t, z), (x*t, y*t, z), (-x*t, y*t, z)]
        T = (M or Matrix()) @ Matrix.Translation(c) @ Euler(rot).to_matrix().to_4x4()
        v, f = s.add(vs, [(3, 2, 1, 0), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)], m, T)
        if bev:
            r = bmesh.ops.bevel(s.bm, geom=list({e for q in f for e in q.edges}), offset=bev, segments=seg, affect='EDGES', profile=.5)
            for q in r['faces']: q.material_index = s.mi(m); q.smooth = True
    def tube(s, pts, r, m, n=8, cap=True, r2=None):
        pts = [Vector(p) for p in pts]; vs = []; fs = []; K = len(pts)
        for i, p in enumerate(pts):
            d = (pts[min(i + 1, K - 1)] - pts[max(i - 1, 0)]).normalized(); a = d.orthogonal().normalized() if abs(d.z) > .99 else d.cross(Vector((0, 0, 1))).normalized(); b = d.cross(a)
            R = r if r2 is None else r + (r2 - r) * i / (K - 1)
            for k in range(n): t = 2 * PI * k / n; vs.append(p + a * math.cos(t) * R + b * math.sin(t) * R)
        for i in range(K - 1):
            for k in range(n): q = (k + 1) % n; fs.append((i*n+k, i*n+q, (i+1)*n+q, (i+1)*n+k))
        if cap: fs += [tuple(range(n))[::-1], tuple((K-1)*n + k for k in range(n))]
        s.add(vs, fs, m, smooth=n > 5)
    def lathe(s, prof, m, n=16, M=None, smooth=True, a0=0):
        vs = []; fs = []; K = len(prof)
        for r, z in prof:
            for k in range(n): t = a0 + 2 * PI * k / n; vs.append((r * math.cos(t), r * math.sin(t), z))
        for i in range(K - 1):
            for k in range(n): q = (k + 1) % n; fs.append((i*n+k, i*n+q, (i+1)*n+q, (i+1)*n+k))
        s.add(vs, fs, m, M, smooth)
    def sheet(s, fn, nu, nv, m, smooth=True, M=None, two=False, flip=False):
        vs = [fn(i / nu, j / nv) for j in range(nv + 1) for i in range(nu + 1)]; W = nu + 1
        fs = [(j*W+i, j*W+i+1, (j+1)*W+i+1, (j+1)*W+i) for j in range(nv) for i in range(nu)]
        if flip: fs = [f[::-1] for f in fs]
        s.add(vs, fs, m, M, smooth)
        if two: s.add([(x, y, z - .015) for x, y, z in vs], [f[::-1] for f in fs], m, M, smooth)
    def loft(s, secs, m, n=20, cap=True, smooth=True, p=4.5, pick=None):
        """secs: (y, x közép, z0, z1, félszélesség, felső szűkítés)  szuperellipszis-metszetek"""
        vs = []; fs = []; K = len(secs)
        for y, z0, z1, w, tp in secs:
            zc, h = (z0 + z1) / 2, (z1 - z0) / 2
            for k in range(n):
                t = 2 * PI * (k + .5) / n; c, q = math.cos(t), math.sin(t)
                x = math.copysign(abs(c) ** (2 / p), c); z = math.copysign(abs(q) ** (2 / p), q)
                vs.append((x * w * (1 - (1 - tp) * (z + 1) / 2), y, zc + z * h))
        for i in range(K - 1):
            for k in range(n): q = (k + 1) % n; fs.append((i*n+k, i*n+q, (i+1)*n+q, (i+1)*n+k))
        if cap: fs += [tuple(range(n))[::-1], tuple((K-1)*n + k for k in range(n))]
        v, f = s.add(vs, fs, m, smooth=smooth)
        if pick:
            for g in f:
                r = pick(g)
                if r: g.material_index = s.mi(r)
        return v, f
    def wheel(s, x, y, r, w, m='gumi', rim='felni'):
        M = Matrix.Translation((x, y, r)) @ Matrix.Rotation(PI / 2, 4, 'Y')
        s.lathe([(r*.62, -w/2), (r*.93, -w/2), (r, -w*.32), (r, w*.32), (r*.93, w/2), (r*.62, w/2)], m, 16, M)
        for q in (-1, 1): s.lathe([(r*.62, q*w*.48), (r*.55, q*w*.30), (r*.16, q*w*.42), (.001, q*w*.42)][::-q], rim, 12, M)

def finish(out, size=2048, samples=20, pad=6, ambient=.30):
    """UV + sütés egy atlaszba + props.bin/json"""
    sc = bpy.context.scene; sc.render.engine = 'CYCLES'; objs = []
    items = sorted(P.all, key=lambda p: -p.px); x = y = rowh = 0
    img = {k: bpy.data.images.new(k, size, size, float_buffer=False) for k in ('d', 'ao', 'r', 'e')}
    for m in MATS.values():
        t = m.node_tree.nodes.new('ShaderNodeTexImage'); t.name = 'BAKE'; m.node_tree.nodes.active = t
    for k, p in enumerate(items):
        if x + p.px > size: x = 0; y += rowh; rowh = 0
        if y + p.px > size: raise SystemExit('betelt az atlasz: ' + p.name)
        rowh = max(rowh, p.px); bmesh.ops.recalc_face_normals(p.bm, faces=[]) ; me = bpy.data.meshes.new(p.name); p.bm.to_mesh(me)
        for m in p.ms: me.materials.append(MATS[m])
        o = bpy.data.objects.new(p.name, me); bpy.context.collection.objects.link(o); o.location = (k % 8 * 60, k // 8 * 60, 0); objs.append((p, o, x, y)); x += p.px
        bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active = o
        bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT')
        bpy.ops.uv.smart_project(angle_limit=1.15, island_margin=0, area_weight=.3, scale_to_bounds=False)
        bpy.ops.uv.select_all(action='SELECT'); bpy.ops.uv.pack_islands(shape_method='CONVEX', margin_method='ADD', margin=1.2 / p.px, rotate=True, scale=True)
        bpy.ops.object.mode_set(mode='OBJECT')
        uv = me.uv_layers.active.data; a = np.empty(len(uv) * 2); uv.foreach_get('uv', a); a = a.reshape(-1, 2); lo, hi = a.min(0), a.max(0)
        a = (a - lo) / max((hi - lo).max(), 1e-6) * (p.px - 4) + 2 + (objs[-1][2], objs[-1][3]); uv.foreach_set('uv', (a / size).ravel())
    g = bpy.data.meshes.new('talaj'); g.from_pydata([(-60, -60, 0), (900, -60, 0), (900, 900, 0), (-60, 900, 0)], [], [(0, 1, 2, 3)]); bpy.context.collection.objects.link(bpy.data.objects.new('talaj', g))
    bpy.ops.object.select_all(action='DESELECT')
    cp = []
    for _, o, *_ in objs: c = o.copy(); c.data = o.data.copy(); bpy.context.collection.objects.link(c); c.select_set(True); cp.append(c); o.hide_render = True
    bpy.context.view_layer.objects.active = cp[0]; bpy.ops.object.join(); one = bpy.context.view_layer.objects.active; one.select_set(True)   # egy tárgyként gyorsabb
    sc.render.bake.margin = 4; sc.world = sc.world or bpy.data.worlds.new('w'); sc.world.light_settings.distance = 3.5
    for k, typ, sp in (('d', 'DIFFUSE', 1), ('ao', 'AO', samples), ('r', 'ROUGHNESS', 1), ('e', 'EMIT', 1)):
        for m in MATS.values(): m.node_tree.nodes['BAKE'].image = img[k]
        if k != 'd' and k != 'e': img[k].colorspace_settings.name = 'Non-Color'
        sc.cycles.samples = sp; bpy.ops.object.bake(type=typ, pass_filter={'COLOR'} if typ == 'DIFFUSE' else set(), use_clear=k == 'd' or True)
    bpy.data.objects.remove(one)
    for _, o, *_ in objs: o.hide_render = False
    A = {}
    for k, i in img.items(): a = np.empty(size * size * 4, np.float32); i.pixels.foreach_get(a); A[k] = a.reshape(size, size, 4)[::-1, :, :3]
    from PIL import Image
    col = A['d'] * (ambient + (1 - ambient) * A['ao']); Image.fromarray((np.clip(col, 0, 1) * 255).astype('u1')).save(out + '.webp', quality=88, method=6)
    Image.fromarray((np.clip(np.stack([A['ao'][..., 0], A['r'][..., 0], A['e'][..., 0]], -1), 0, 1) * 255).astype('u1')).resize((size // 2, size // 2), 1).save(out + '-m.webp', quality=82, method=6)
    J = {}; blob = b''
    for p, o, *_ in objs:
        me = o.data; me.calc_loop_triangles(); n = len(me.loops); V = np.empty(len(me.vertices) * 3, np.float32); me.vertices.foreach_get('co', V); V = V.reshape(-1, 3)
        li = np.empty(n, int); me.loops.foreach_get('vertex_index', li); nr = np.empty(n * 3, np.float32); me.corner_normals.foreach_get('vector', nr); nr = nr.reshape(-1, 3)
        uv = np.empty(n * 2, np.float32); me.uv_layers.active.data.foreach_get('uv', uv); uv = uv.reshape(-1, 2); tn = np.zeros(n)
        for q in me.polygons: tn[q.loop_start:q.loop_start + q.loop_total] = me.materials[q.material_index]['tint']
        tri = np.array([t.loops[:] for t in me.loop_triangles]); pv = V[li]; pv = np.c_[pv[:, 0], pv[:, 2], -pv[:, 1]]; nr = np.c_[nr[:, 0], nr[:, 2], -nr[:, 1]]
        key = np.c_[np.round(pv, 3), np.round(nr, 2), np.round(uv, 5), tn]; _, first, inv = np.unique(key, axis=0, return_index=True, return_inverse=True); inv = inv.ravel(); tri = inv[tri]
        pv, nr, uv2, tn = pv[first], nr[first], uv[first], tn[first]; ext = float(np.abs(pv).max()); c = len(first)
        rec = np.zeros(c, [('p', '<i2', 3), ('u', '<u2', 2), ('n', 'i1', 3), ('t', 'u1')])
        rec['p'] = np.round(pv / ext * 32767); rec['u'] = np.round(np.clip(uv2, 0, 1) * 65535); rec['n'] = np.round(nr * 127); rec['t'] = np.round(tn * 255)
        J[p.name] = dict(o=len(blob), v=c, i=int(tri.size), s=round(ext, 5)); blob += rec.tobytes() + tri.astype('<u2').tobytes(); blob += b'\0' * (-len(blob) % 4)
    h = json.dumps(J, separators=(',', ':')).encode(); h += b' ' * (-len(h) % 4); open(out + '.bin', 'wb').write(struct.pack('<I', len(h)) + h + blob)
    print('KÉSZ', len(objs), 'kellék', len(blob) // 1024, 'KB', {k: v['i'] // 3 for k, v in J.items()}); return [(p, o) for p, o, *_ in objs]

def preview(objs, path, cols=6, w=1800, cell=None, samples=10, night=False):
    """Ellenőrző kép a kész atlasszal"""
    sc = bpy.context.scene; n = len(objs); rows = -(-n // cols); cw = w // cols; from PIL import Image, ImageDraw
    sc.world.use_nodes = True; bg = sc.world.node_tree.nodes['Background']; bg.inputs[0].default_value = (.5, .62, .8, 1); bg.inputs[1].default_value = .7
    l = bpy.data.objects.new('nap', bpy.data.lights.new('nap', 'SUN')); l.data.energy = 2.6; l.rotation_euler = (.8, .2, .7); sc.collection.objects.link(l)
    c = bpy.data.objects.new('k', bpy.data.cameras.new('k')); sc.collection.objects.link(c); sc.camera = c; c.data.lens = 45; sc.cycles.samples = samples; sc.view_settings.view_transform = 'Standard'
    gm = bpy.data.materials.new('tal'); gm.use_nodes = True; gm.node_tree.nodes['Principled BSDF'].inputs[0].default_value = (.12, .14, .09, 1); bpy.data.meshes['talaj'].materials.append(gm)
    sc.render.resolution_x = cw; sc.render.resolution_y = cw * 3 // 4; sheet = Image.new('RGB', (cols * cw, rows * (cw * 3 // 4)))
    for i, (p, o) in enumerate(objs):
        bb = [o.matrix_world @ Vector(b) for b in o.bound_box]; mid = sum(bb, Vector()) / 8; R = max((b - mid).length for b in bb)
        c.location = mid + Vector((.62, -.9, .30)).normalized() * R * 2.75; c.rotation_euler = (mid - c.location).to_track_quat('-Z', 'Y').to_euler(); c.data.clip_end = 2000
        sc.render.filepath = path + '_t.png'; bpy.ops.render.render(write_still=True); t = Image.open(path + '_t.png').convert('RGB'); ImageDraw.Draw(t).text((6, 4), p.name, fill='black'); sheet.paste(t, (i % cols * cw, i // cols * (cw * 3 // 4)))
    sheet.save(path)
