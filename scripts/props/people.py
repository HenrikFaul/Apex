"""Felöltöztetett embermodellek összerakása (MakeHuman-adat) és képkártyák renderelése Blenderrel.
Használat: python people.py <makehuman-data/package> <kimenet.png>
A játékba csak a kész képek kerülnek, a modell nem."""
import sys, json, os, math, numpy as np, bpy
from mathutils import Quaternion
D, OUT = sys.argv[1:3]
P = lambda *a: os.path.join(D, 'public/data', *a)
B = json.load(open(P('models/human_full_size.json')))
MD = B['metadata']; J = MD['joint_pos_idxs']
V0 = np.array(B['vertices'], float).reshape(-1, 3)
BN = [b['name'] for b in B['bones']]; PAR = [b['parent'] for b in B['bones']]
TL = json.load(open(os.path.join(D, 'src/json/targets/target-list.json')))['targets']
TL = list(TL) if isinstance(TL, list) else sorted(TL, key=lambda k: TL[k] if isinstance(TL[k], int) else 0)
TB = np.memmap(P('targets/targets.bin'), np.int16, 'r').reshape(len(TL), -1)
POSES = json.load(open(os.path.join(D, 'src/json/poses/poses.json')))

def faces(j):
    """three.js JSON v3 lapok -> (v, uv, mat); csak a használt bitek"""
    f = j['faces']; i = 0; vs = []; us = []; ms = []
    nuv = 1 if j.get('uvs') else 0
    while i < len(f):
        t = f[i]; i += 1; n = 4 if t & 1 else 3
        v = f[i:i+n]; i += n; m = 0; u = None
        if t & 2: m = f[i]; i += 1
        if t & 4: i += 1
        if t & 8: u = f[i:i+n]; i += n
        if t & 16: i += 1
        if t & 32: i += n
        if t & 64: i += 1
        if t & 128: i += n
        vs.append(v); us.append(u); ms.append(m)
    return vs, us, ms
BF = faces(B)
BUV = np.array(B['uvs'][0]).reshape(-1, 2)

def morph(w):
    v = V0.copy()
    for name, k in w.items():
        c = [i for i, t in enumerate(TL) if t.endswith('macrodetails/' + name + '.target')]
        if not c: print('nincs célalak', name); continue
        v += TB[c[0]].reshape(-1, 3) * 1e-3 * k
    return v

SEG = {}
def skin(v, pose, si, sw, pts):
    """A csont a saját feje körül forog (MakeHuman-szabály)."""
    K = len(si) // len(pts)
    names = [n for n in BN if not n.endswith('____head')]
    parent = {}
    for i, n in enumerate(BN):
        p = PAR[i]
        while p >= 0 and (BN[p].endswith('____head') or BN[p] == n): p = PAR[p]
        parent[n] = BN[p] if p >= 0 else None
    M = {}
    def mat(n):
        if n in M: return M[n]
        h = v[J[n + '____head']].mean(0) if n + '____head' in J else np.zeros(3)
        q = pose.get(n, (0, 0, 0, 1)); R = np.array(Quaternion((q[3], q[0], q[1], q[2])).to_matrix())
        A = np.eye(4); A[:3, :3] = R; A[:3, 3] = h - R @ h
        p = parent.get(n); M[n] = (mat(p) @ A) if p and p != n else A
        return M[n]
    idx = np.array(si).reshape(-1, K); wg = np.array(sw).reshape(-1, K)
    Ms = np.stack([mat(b.replace('____head', '')) for b in BN])
    ph = np.c_[pts, np.ones(len(pts))]
    o = np.zeros((len(pts), 3))
    for k in range(K): o += wg[:, k:k+1] * np.einsum('nij,nj->ni', Ms[idx[:, k]], ph)[:, :3]
    s = wg.sum(1, keepdims=True); return o / np.where(s < 1e-6, 1, s)

IM = {}
PLAIN = {'male_casualsuit02', 'male_casualsuit04', 'female_casualsuit01', 'male_casualsuit05'}   # mintás pólók: a felirat eltűnik
def material(name, img, tint=None, alpha=False, rough=.8, plain=False):
    m = bpy.data.materials.new(name); m.use_nodes = True; nt = m.node_tree; b = nt.nodes['Principled BSDF']
    b.inputs['Roughness'].default_value = rough
    t = nt.nodes.new('ShaderNodeTexImage')
    if img not in IM: IM[img] = bpy.data.images.load(img)
    t.image = IM[img]; c = t.outputs['Color']
    if tint:
        bw = nt.nodes.new('ShaderNodeRGBToBW'); nt.links.new(c, bw.inputs[0])
        mr = nt.nodes.new('ShaderNodeMapRange'); mr.inputs['To Min'].default_value = .85 if plain else .25; mr.inputs['To Max'].default_value = 1.0 if plain else 1.5
        mr.inputs['From Max'].default_value = tint[1]; nt.links.new(bw.outputs[0], mr.inputs[0])
        mx = nt.nodes.new('ShaderNodeVectorMath'); mx.operation = 'SCALE'; mx.inputs[0].default_value = tint[0]
        nt.links.new(mr.outputs[0], mx.inputs['Scale'])
        at = nt.nodes.new('ShaderNodeAttribute'); at.attribute_name = 'felso'; mi = nt.nodes.new('ShaderNodeMix'); mi.data_type = 'RGBA'
        nt.links.new(at.outputs['Fac'], mi.inputs[0]); nt.links.new(c, mi.inputs[6]); nt.links.new(mx.outputs[0], mi.inputs[7]); c = mi.outputs[2]
    nt.links.new(c, b.inputs['Base Color'])
    if alpha: nt.links.new(t.outputs['Alpha'], b.inputs['Alpha'])
    return m

def mesh(name, pts, fv, fu, uv, mat, loc):
    me = bpy.data.meshes.new(name)
    me.from_pydata([(p[0] + loc[0], -p[2] + loc[1], p[1] + loc[2]) for p in pts], [], fv)
    ul = me.uv_layers.new(); k = 0
    for u in fu:
        for a in u: ul.data[k].uv = uv[a]; k += 1
    me.polygons.foreach_set('use_smooth', [True] * len(me.polygons)); me.materials.append(mat)
    o = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(o); return o

def person(loc, sex, race, pose, items, skinimg, w=None):
    """items: [(mappa, fájl, tint|None, átlátszó)]"""
    g = 'male' if sex == 'm' else 'female'
    v = morph({f'{race}-{g}-young': 1, f'universal-{g}-young-averagemuscle-averageweight': 1, **(w or {})})
    pv = skin(v, pose, B['skinIndices'], B['skinWeights'], v)
    low = -min(pv[J['foot.L____tail'] + J['foot.R____tail']][:, 1]) if 'foot.L____tail' in J else 0
    keep = np.ones(len(V0), bool); objs = []
    for kind, it, tint, al in items:
        j = json.load(open(P('proxies', kind, it, it + '.json'))); md = j['metadata']
        r = np.array(md['ref_vIdxs']); ww = np.array(md['weights']); of = np.array(md['offsets'])
        cv = (v[r] * ww[..., None]).sum(1) + of
        if kind != 'hair':
            dv = md.get('deleteVerts') or []
            for a in range(min(len(dv), len(keep))):
                if dv[a]: keep[a] = False
        cp = skin(v, pose, j['skinIndices'], j['skinWeights'], cv)
        fv, fu, _ = faces(j); uv = np.array(j['uvs'][0]).reshape(-1, 2)
        im = j['materials'][0]['mapDiffuse']
        o = mesh(it, cp, fv, fu, uv, material(it, P('proxies', kind, it, im), tint, al, plain=it in PLAIN), loc)
        at = o.data.attributes.new('felso', 'FLOAT', 'POINT'); at.data.foreach_set('value', np.clip((cv[:, 1] - (.45 if kind != 'hair' else -99)) * 8, 0, 1)); objs.append(o)
    fv = []; fu = []
    for a, u, m in zip(*BF):
        if m == 0 and all(keep[x] for x in a): fv.append(a); fu.append(u)
    objs.append(mesh('body', pv, fv, fu, BUV, material('skin', skinimg, rough=.55), loc))
    return objs, pv
