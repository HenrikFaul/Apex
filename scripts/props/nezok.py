"""Néző-képkártyák minden pályához: 16 ember x 8 sor, 128x256-os cellák.
Sorok: 0 ül, 1 ülve ünnepel A, 2 áll, 3 ünnepel A, 4 személyzet, 5 ülve ünnepel B, 6 ünnepel B, 7 fej fölött tapsol.
Használat: python nezok.py <makehuman-data/package> <kimenet.png> [méretarány %] ; a játékba csak a kész kép kerül."""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from people import *
import people, glob, random
from mathutils import Vector, Matrix
bpy.ops.wm.read_factory_settings(use_empty=True); people.IM.clear(); PLAIN.add('female_casualsuit02')
PCT = int(sys.argv[3]) if len(sys.argv) > 3 else 100
R = random.Random(11); C = 'clothes'
S = lambda n: [p for p in glob.glob(P('skins', n, 'textures', '*.png')) if 'diffuse' in p][0]
PM = {}
for i, n in enumerate(BN):
    p = PAR[i]
    while p >= 0 and (BN[p].endswith('____head') or BN[p] == n): p = PAR[p]
    PM[n] = BN[p] if p >= 0 else None
Q = lambda q: np.array(Quaternion((q[3], q[0], q[1], q[2])).to_matrix())
def turn(a, b): return np.array(Vector(a).rotation_difference(Vector(b)).to_matrix())
def ax(k, d): return np.array(Matrix.Rotation(math.radians(d), 3, k))
HEAD = lambda v, n: v[J[n + '____head']].mean(0)
def bones(v, pose, L, Rr, hy, hx, lean):
    """Csontmátrixok: a test a kész pózból, a karok célirányba állítva (ki, fel, előre)."""
    loc = {n: Q(q) for n, q in pose.items() if not n.startswith(('upperarm', 'lowerarm', 'shoulder', 'clavicle', 'wrist', 'neck', 'head'))}
    loc['neck01'] = ax('Y', hy * .5) @ ax('X', hx * .5); loc['head'] = ax('Y', hy * .5) @ ax('X', hx * .5)
    loc['spine03'] = ax('Z', lean) @ loc.get('spine03', np.eye(3))
    for s, sg, (u, l) in (('L', 1, L), ('R', -1, Rr)):
        up = max(0, u[1]) * 24; loc['clavicle.' + s] = ax('Z', sg * up)
    M = {}
    def mat(n):
        if n in M: return M[n]
        h = HEAD(v, n) if n + '____head' in J else np.zeros(3); p = PM.get(n); B_ = mat(p) if p and p != n else np.eye(4); A = np.eye(4); r = loc.get(n)
        for s, sg, (u, l) in (('L', 1, L), ('R', -1, Rr)):
            for b, e, d in (('upperarm01.', 'lowerarm01.', u), ('lowerarm01.', 'wrist.', l)):
                if n == b + s: r = turn(HEAD(v, e + s) - h, B_[:3, :3].T @ (np.array(d, float) * (sg, 1, 1)))
        if r is not None: A[:3, :3] = r; A[:3, 3] = h - r @ h
        M[n] = B_ @ A; return M[n]
    return np.stack([mat(b.replace('____head', '')) for b in BN]), mat('head')
def bor(Ms, si, sw, pts):
    K = len(si) // len(pts); ix = np.array(si).reshape(-1, K); w = np.array(sw).reshape(-1, K); ph = np.c_[pts, np.ones(len(pts))]
    o = sum(w[:, k:k+1] * np.einsum('nij,nj->ni', Ms[ix[:, k]], ph)[:, :3] for k in range(K)); s = w.sum(1, keepdims=True); return o / np.where(s < 1e-6, 1, s)
def anyag(img, fel=None, al=None, atl=False, rough=.8, sima=False):
    m = bpy.data.materials.new('a'); m.use_nodes = True; nt = m.node_tree; b = nt.nodes['Principled BSDF']; b.inputs['Roughness'].default_value = rough; N = nt.nodes.new; K = nt.links.new
    t = N('ShaderNodeTexImage'); t.image = IM.setdefault(img, None) or bpy.data.images.load(img); IM[img] = t.image; c = t.outputs['Color']; bw = N('ShaderNodeRGBToBW'); K(c, bw.inputs[0]); at = N('ShaderNodeAttribute'); at.attribute_name = 'felso'
    for tint, inv in ((fel, 0), (al, 1)):
        if not tint: continue
        mr = N('ShaderNodeMapRange'); p = sima == 2 or (sima and not inv); mr.inputs['From Max'].default_value = .6 if not inv else .42; mr.inputs['To Min'].default_value = .82 if p else .35; mr.inputs['To Max'].default_value = 1. if p else 1.35; K(bw.outputs[0], mr.inputs[0])
        sc = N('ShaderNodeVectorMath'); sc.operation = 'SCALE'; sc.inputs[0].default_value = tint; K(mr.outputs[0], sc.inputs['Scale']); mi = N('ShaderNodeMix'); mi.data_type = 'RGBA'; K(at.outputs['Fac'], mi.inputs[0]); a, z = (6, 7) if not inv else (7, 6); K(c, mi.inputs[a]); K(sc.outputs[0], mi.inputs[z]); c = mi.outputs[2]
    K(c, b.inputs['Base Color'])
    if atl: K(t.outputs['Alpha'], b.inputs['Alpha'])
    return m
def szin(c, r=.7):
    m = bpy.data.materials.new('s'); m.use_nodes = True; b = m.node_tree.nodes['Principled BSDF']; b.inputs['Base Color'].default_value = (*c, 1); b.inputs['Roughness'].default_value = r; return m
def ember(x, z, e, poz, L, Rr, hy=0, hx=0, lean=0, szog=0):
    g = 'male' if e['s'] == 'm' else 'female'; w = e.get('w', .5)
    v = morph({f'{e["r"]}-{g}-young': 1, f'universal-{g}-young-averagemuscle-averageweight': 1})
    Ms, Hm = bones(v, poz, L, Rr, hy, hx, lean); pv = bor(Ms, B['skinIndices'], B['skinWeights'], v); keep = np.ones(len(V0), bool); ob = []
    terd = HEAD(v, 'lowerleg01.L')[1]; agy = HEAD(v, 'upperleg01.L')[1]; cut = terd + .35
    def lap(pts, fv, fu, uv, mt, f=None):
        o = mesh('o', pts, fv, fu, uv, mt, (0, 0, 0)); ob.append(o)
        if f is not None: o.data.attributes.new('felso', 'FLOAT', 'POINT').data.foreach_set('value', f)
    for kind, it, fel, al, rovid in e['ruha']:
        d = [p for p in (P('proxies', kind, it, it + '.json'),) if os.path.exists(p)][0]; j = json.load(open(d)); md = j['metadata']; ww = np.array(md['weights'])
        cv = (v[np.array(md['ref_vIdxs'])] * ww[..., None]).sum(1) + np.array(md['offsets']); fv, fu, _ = faces(j)
        dv = md.get('deleteVerts') or []
        if kind != 'hair':
            for a in range(min(len(dv), len(keep))):
                if dv[a] and not (rovid and V0[a, 1] < 9e9 and v[a, 1] < cut + 1.6): keep[a] = False
        if rovid:   # hosszúnadrágból bő rövidnadrág
            ok = [cv[f_, 1].min() > cut for f_ in fv]; fv = [a for a, k in zip(fv, ok) if k]; fu = [a for a, k in zip(fu, ok) if k]
            t = np.clip((agy - cv[:, 1]) / (agy - cut), 0, 1); c0 = HEAD(v, 'upperleg01.L'); c1 = HEAD(v, 'lowerleg01.L'); sg = np.sign(cv[:, 0]); k = np.clip((agy - cv[:, 1]) / (agy - terd), 0, 1)
            cx = sg * abs(c0[0] + (c1[0] - c0[0]) * k); cz = c0[2] + (c1[2] - c0[2]) * k; q = 1 + .24 * t; cv[:, 0] = np.where(t > 0, cx + (cv[:, 0] - cx) * q, cv[:, 0]); cv[:, 2] = np.where(t > 0, cz + (cv[:, 2] - cz) * q, cv[:, 2])
        lap(bor(Ms, j['skinIndices'], j['skinWeights'], cv), fv, fu, np.array(j['uvs'][0]).reshape(-1, 2), anyag(P('proxies', kind, it, j['materials'][0]['mapDiffuse']), fel, al, kind == 'hair', sima=2 if it in ('shoes05', 'shoes06') else it in PLAIN), np.clip((cv[:, 1] - (.45 if kind != 'hair' else -99)) * 8, 0, 1))
    fv = []; fu = []
    for a, u, m in zip(*BF):
        if m == 0 and all(keep[q] for q in a): fv.append(a); fu.append(u)
    lap(pv, fv, fu, BUV, anyag(S(e['b']), rough=.55))
    if e.get('sapka'):   # baseballsapka: félgömb és ívelt ellenző a fej csontján
        hv = v[J['head____tail']].mean(0) if 'head____tail' in J else HEAD(v, 'head') + (0, 1.8, 0); test = v[:13000]; f_ = test[test[:, 1] > HEAD(v, 'head')[1] + .45]; top = f_[:, 1].max(); q = f_[f_[:, 1] > top - 1.05]; c = np.array([0, top - .95, (q[:, 2].min() + q[:, 2].max()) / 2]); rx = np.abs(q[:, 0]).max() + .13; rz = (q[:, 2].max() - q[:, 2].min()) / 2 + .14
        pt = []; fc = []; n = 20
        for a in range(7):
            t = a / 6 * math.pi / 2
            for b in range(n): u = b / n * 2 * math.pi; pt.append(c + (rx * math.cos(t) * math.cos(u), 1.16 * math.sin(t) ** .85, rz * math.cos(t) * math.sin(u)))
        for a in range(6):
            for b in range(n): fc.append((a * n + b, a * n + (b + 1) % n, (a + 1) * n + (b + 1) % n, (a + 1) * n + b))
        k0 = len(pt)
        for a in range(2):
            for b in range(9): u = math.pi * (.12 + .76 * b / 8); l = 1 + a * .62 * math.sin(u) ** .7; pt.append(c + (rx * math.cos(u) * (1 + .06 * a), .06 - .24 * a * (1 - .5 * math.sin(u)), rz * math.sin(u) * l))
        for b in range(8): fc.append((k0 + b, k0 + b + 1, k0 + 10 + b, k0 + 9 + b))
        pt = (np.c_[np.array(pt), np.ones(len(pt))] @ Hm.T)[:, :3]; lap(pt, fc, [(0,) * len(a) for a in fc], [(0, 0)], szin(e['sapka']))
    if e.get('tel') and poz is not SIT and L[1][1] > .5 and L[0][2] > .5:   # telefon a kézben
        h = bor(Ms, B['skinIndices'], B['skinWeights'], v)[J['wrist.L____head'] + J['wrist.R____head']].mean(0) + (0, .95, .15); pt = [h + (a * .72, b * .38, d_ * .05) for d_ in (-1, 1) for b in (-1, 1) for a in (-1, 1)]; lap(pt, [(0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)], [(0,) * 4] * 6, [(0, 0)], szin((.02, .02, .025), .3))
    lo = pv[:13000, 1].min(); m = Matrix.Translation((x, 0, z - lo * .94 + .12)) @ Matrix.Rotation(math.radians(szog), 4, 'Z') @ Matrix.Scale(.94 * e.get('m', 1), 4)
    for o in ob: o.matrix_world = m
SIT = POSES['sitting']; ST = [POSES['standing0%d' % k] for k in (1, 3, 5, 2, 4, 1)]
LE = ((.20, -1, .02), (.10, -1, .28)); CSIP = ((.72, -.70, -.12), (-.80, -.55, .38)); TEL = ((.22, -.50, .80), (-.38, .82, .55)); ZSEB = ((.32, -1, -.05), (-.10, -1, .30)); FOG = ((.12, -.92, .25), (-.62, -.10, .80))
FENT = ((.42, .90, .08), (.02, 1, .10)); VE = ((.75, .66, .05), (.55, .85, .05)); OKOL = ((.50, .62, .35), (-.30, .95, .25)); INT1 = ((.72, .38, .15), (.62, .85, .1)); INT2 = ((.72, .42, .15), (-.35, .95, .1)); TAPS = ((.55, .80, .25), (-.62, .80, .10)); COMB = ((.10, -.80, .50), (-.16, -.30, .92)); COMB2 = ((.16, -.88, .30), (-.55, -.18, .85)); MELL = ((.18, -.72, .62), (-.62, .30, .72))
sarga, zold, kek, feher, piros, fekete = (.86, .62, .02), (.01, .27, .10), (.02, .09, .40), (.82, .82, .80), (.62, .03, .03), (.03, .03, .035); homok, sotet, szurke, korall, vil, turk = (.50, .40, .27), (.03, .045, .09), (.30, .31, .33), (.78, .20, .14), (.30, .52, .75), (.02, .42, .42)
T4, T6, H2 = 'male_casualsuit04', 'male_casualsuit06', 'male_casualsuit02'; cipo = lambda k: (C, 'shoes0%d' % k, None, {5: (.72, .72, .70), 6: (.05, .10, .28)}.get(k), False); haj = lambda n, c=None: ('hair', n, c, None, False)
def F(r, b, fel, al, hj, c=5, rovid=True, ruha=T4, **k): return dict(s='m', r=r, b=f'{b}_{r}_male', ruha=[(C, ruha, fel, al, rovid), cipo(c)] + ([haj(hj)] if hj else []), **k)
def N(r, b, darab, hj, c=5, **k): return dict(s='f', r=r, b=f'{b}_{r}_female', ruha=[(C, *q) for q in darab] + [cipo(c), haj(hj)], **k)
rn = lambda n, f=None, a=None, r=False: (n, f, a, r)   # csak a MakeHuman CC0-s alapkészletéből: a közösségi ruhák joga tisztázatlan
EMB = [F('caucasian', 'young', sarga, sotet, 'short01', sapka=zold), N('african', 'young', [rn('female_casualsuit01', korall, korall, True)], 'afro01'), F('african', 'young', feher, homok, 'short02', 6), F('caucasian', 'middleage', vil, homok, 'short04', 2, sapka=feher), N('caucasian', 'young', [rn('female_casualsuit02', zold)], 'ponytail01', tel=1),
       F('caucasian', 'old', feher, szurke, 'short02', 2, ruha=T6, sapka=homok), F('african', 'young', sarga, kek, 'short01', 6, tel=1), N('caucasian', 'middleage', [rn('female_casualsuit01', (.55, .20, .42), feher, True)], 'bob01', 4), F('asian', 'young', fekete, homok, 'short04', 5), N('african', 'young', [rn('female_casualsuit02', sarga)], 'long01', 6),
       F('caucasian', 'young', piros, fekete, 'short02', 5, sapka=fekete), F('african', 'middleage', turk, homok, None, 2, sapka=sarga), N('asian', 'young', [rn('female_casualsuit01', vil, vil, True)], 'bob02', 5, tel=1), F('caucasian', 'young', zold, feher, 'afro01', 6), F('caucasian', 'young', None, None, 'short01', 1, False, 'male_casualsuit03'), N('caucasian', 'young', [rn('female_casualsuit01', feher)], 'ponytail01', 6, sapka=piros)]
BRG = [((.90, .24, .02), None), ((.03, .05, .11), 'male_casualsuit01'), ((.60, .03, .03), None), ((.75, .76, .78), 'male_casualsuit01')]
SZ = [F('caucasian', 'young', BRG[i % 4][0], sotet if BRG[i % 4][1] else None, 'short0' + '124'[i % 3], 2, False, BRG[i % 4][1] or 'male_worksuit01', sapka=(None, fekete, piros, None)[i % 4]) for i in range(16)]
u = lambda a, b: R.uniform(a, b); W, U = 9.5, 19.0; v_ = lambda l: l[R.randrange(len(l))]
nyug = [(LE, LE), (CSIP, LE), (LE, ZSEB), (CSIP, CSIP), (FOG, FOG), (MELL, LE)]; unn = [(FENT, FENT), (VE, VE), (OKOL, LE), (FENT, CSIP), (INT1, LE), (OKOL, OKOL)]; unb = [(VE, VE), (FENT, OKOL), (FENT, LE), (VE, CSIP), (INT2, LE), (FENT, FENT)]
for r in range(8):
    for i in range(16):
        e = EMB[i]; x, z = (i + .5) * W, -(r + 1) * U; k = (i * 5) % 6; st = ST[i % 6]; a = {}; irany = [-26, 14, 30, -10, 22, -32, 6, 18][(i * 3) % 8]
        if r == 0: ember(x, z, e, SIT, *v_([(COMB, COMB), (COMB2, COMB2), (COMB, MELL)]), u(-28, 28), u(-6, 6), 0, irany * .6)
        elif r in (1, 5): ember(x, z, e, SIT, *(unn if r == 1 else unb)[k], u(-12, 12), -10, u(-4, 4), irany * .6)
        elif r == 2: t = (TEL, TEL) if e.get('tel') else nyug[k]; ember(x, z, e, st, *t, u(-24, 24), u(-4, 5), 0, irany)
        elif r in (3, 6): ember(x, z, e, st, *(unn if r == 3 else unb)[k], u(-10, 10), -10, 5 if r == 3 else -5, irany)
        elif r == 7: ember(x, z, e, st, TAPS, TAPS, u(-10, 10), -8, 0, irany)
        else: ember(x, z, SZ[i], st, *[(LE, LE), (CSIP, LE), (FOG, FOG), (INT1, LE), (CSIP, CSIP), (LE, ZSEB)][i % 6], u(-25, 25), 0, 0, irany)
sc = bpy.context.scene; sc.render.engine = 'CYCLES'; sc.cycles.samples = 32; sc.render.film_transparent = True; sc.cycles.use_denoising = False; sc.cycles.transparent_max_bounces = 16; sc.cycles.max_bounces = 3
sc.render.resolution_x = sc.render.resolution_y = 2048; sc.render.resolution_percentage = PCT
cam = bpy.data.objects.new('c', bpy.data.cameras.new('c')); sc.collection.objects.link(cam); cam.data.type = 'ORTHO'; cam.data.ortho_scale = 16 * W; cam.location = (8 * W, -90, -4 * U); cam.rotation_euler = (math.pi / 2, 0, 0); cam.data.clip_end = 400; sc.camera = cam
for en, ro, an in ((3.0, (.80, .20, .55), .08), (.5, (1.2, 0, -.9), 1)):
    l = bpy.data.objects.new('s', bpy.data.lights.new('s', 'SUN')); l.data.energy = en; l.data.angle = an; l.rotation_euler = ro; sc.collection.objects.link(l)
w = sc.world = bpy.data.worlds.new('w'); w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (.75, .82, .95, 1); w.node_tree.nodes['Background'].inputs[1].default_value = .75
sc.view_settings.view_transform = 'Standard'; sc.render.image_settings.file_format = 'PNG'; sc.render.image_settings.color_mode = 'RGBA'; sc.render.filepath = OUT; bpy.ops.render.render(write_still=True)

from PIL import Image   # a szélek színe kifelé folytatódik, hogy ne legyen sötét szegély
a = np.asarray(Image.open(OUT).convert('RGBA')).astype(float); al = a[..., 3:] / 255; c = a[..., :3] * al; w_ = al.copy()
for q in (1, 2, 4, 8):
    def f(m):
        for k in (0, 1):
            s = np.cumsum(np.pad(m, [(q + 1, q) if x == k else (0, 0) for x in range(3)]), k); n = m.shape[k]; m = (np.take(s, np.arange(n) + 2 * q + 1, k) - np.take(s, np.arange(n), k)) / (2 * q + 1)
        return m
    c2, w2 = f(c), f(w_); u_ = w_ < .02; c = np.where(u_, c2, c); w_ = np.where(u_, w2, w_)
Image.fromarray(np.clip(np.concatenate([c / np.maximum(w_, 1e-4), a[..., 3:]], -1), 0, 255).astype('u1'), 'RGBA').save(OUT[:-4] + '.webp', quality=88, method=6, exact=True)
