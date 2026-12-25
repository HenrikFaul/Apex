"""Parkoló autók (márkajel nélkül): ferdehátú, szedán, riói taxi, terepes, kisbusz. Használat: python autok.py <repó gyökere>
Kimenet: assets/props/uj/autok.bin (alak) és assets/tex/autok.webp (rajz; az alfa az anyag: 255 fényezés, 153 fényes saját szín, 102 üveg, 51 lámpa, 20 matt)."""
import sys, json, math, numpy as np
from PIL import Image, ImageDraw
G = sys.argv[1]; K = 3; WX, RH = 1024, 256; NEV = ['ferde', 'szedan', 'taxi', 'terepes', 'busz']
sz = [(2.25,.60,.62,.58,.72),(2.14,.72,.75,.70,.82),(1.7,.80,.86,.73,.87),(1.1,.88,.94,.73,.88),(.92,.90,.98,.72,.88),(.2,.92,1.40,.57,.88),(-.2,.93,1.45,.57,.88),(-1.0,.95,1.42,.56,.88),(-1.62,.97,1.06,.68,.87),(-2.05,.97,1.03,.70,.85),(-2.2,.93,.97,.70,.82),(-2.25,.70,.74,.70,.80)]
# szelvények: (hossz, övvonal, tető, tetőfélszélesség, félszélesség); kerekek; ajtórések; első/hátsó üveg (alja, teteje); lámpák
A = dict(
 ferde=dict(P=[(1.97,.62,.64,.56,.70),(1.88,.74,.77,.66,.79),(1.5,.83,.88,.70,.83),(1.0,.90,.96,.70,.84),(.82,.92,1.0,.70,.84),(.1,.94,1.41,.56,.84),(-.3,.95,1.47,.56,.84),(-1.2,.98,1.44,.55,.84),(-1.62,1.0,1.36,.53,.83),(-1.9,1.0,1.05,.66,.81),(-1.97,.80,.84,.68,.79)], k=(1.22,-1.24), a=(.72,-.32,-1.12), e=(1.00,1.36), h=(1.07,1.35), l=(.58,.72), f=(.72,.98)),
 szedan=dict(P=sz, k=(1.38,-1.36), a=(.80,-.28,-1.20), e=(.985,1.36), h=(1.07,1.37), l=(.56,.69), f=(.70,.90)), taxi=dict(P=sz, k=(1.38,-1.36), a=(.80,-.28,-1.20), e=(.985,1.36), h=(1.07,1.37), l=(.56,.69), f=(.70,.90)),
 terepes=dict(P=[(2.17,.78,.80,.66,.76),(2.05,.92,.96,.74,.86),(1.6,.98,1.04,.76,.90),(1.0,1.04,1.10,.75,.91),(.85,1.05,1.14,.74,.91),(.25,1.07,1.58,.62,.91),(-.2,1.08,1.66,.62,.91),(-1.5,1.10,1.64,.61,.91),(-1.9,1.10,1.52,.60,.90),(-2.12,1.08,1.14,.72,.87),(-2.17,.85,.88,.74,.84)], k=(1.34,-1.33), a=(.78,-.30,-1.20), e=(1.14,1.55), h=(1.16,1.52), l=(.74,.89), f=(.82,1.08)),
 busz=dict(P=[(2.2,1.02,1.06,.66,.76),(2.14,1.08,1.25,.70,.82),(1.92,1.12,1.74,.68,.85),(1.6,1.12,1.90,.66,.86),(0,1.12,1.95,.66,.86),(-1.6,1.12,1.92,.66,.86),(-2.0,1.12,1.80,.65,.85),(-2.16,1.08,1.35,.67,.82),(-2.2,1.0,1.05,.70,.80)], k=(1.25,-1.20), a=(1.62,.72,-.42), e=(1.20,1.70), h=(1.28,1.70), l=(.70,.70), f=(.78,.98)))
R, WY = .315, .315
def gorbe(P, z):   # monoton köbös átmenet
    P = np.array(sorted(P)); x, y = P[:, 0], P[:, 1:]; h = np.diff(x)[:, None]; d = np.diff(y, axis=0) / h; m = np.zeros_like(y); m[0], m[-1] = d[0], d[-1]
    s = d[:-1] * d[1:] > 0; m[1:-1] = np.where(s, 2 * d[:-1] * d[1:] / np.where(s, d[:-1] + d[1:], 1), 0); i = np.clip(np.searchsorted(x, z) - 1, 0, len(h) - 1); t = ((z - x[i]) / h[i, 0])[:, None]
    return (2*t**3-3*t*t+1)*y[i] + (t**3-2*t*t+t)*h[i]*m[i] + (3*t*t-2*t**3)*y[i+1] + (t**3-t*t)*h[i]*m[i+1]
H = RH * 5 + 128; UV = lambda x, y: (x / WX, 1 - y / H)
def uv(k, mod, x, y, z):
    v = (k + 1 - min(y, 1.99) / 2) * RH
    return UV((z + 2.5) / 5 * 640, v) if mod == 's' else UV((736 if mod == 'e' else 928) + x * 94, v)
FEK = UV(144, RH * 5 + 64); LAMP = UV(400, RH * 5 + 64); FENY = lambda k: UV(176 + 32 * k, RH * 5 + 64); RIM = lambda x, y: UV(64 + x * 60, RH * 5 + 64 - y * 60)
def alak(k, n):
    c = A[n]; P = c['P']; z0, z1 = P[-1][0], P[0][0]; zz = set(np.round(np.linspace(z0, z1, 25), 3)) | {p[0] for p in P}; ra = R + .055
    for w in c['k']: zz |= {round(w + ra * math.cos(a * math.pi / 10), 3) for a in range(11)}
    zz = np.array(sorted(zz)); zz = zz[np.r_[True, np.diff(zz) > .012]]; Q = gorbe(P, zz); V, N_, T, I = [], [], [], []; ring = []
    for z, (B, t, r, W) in zip(zz, Q):
        lo = .25
        for w in c['k']:
            if abs(z - w) < ra: lo = max(lo, WY + math.sqrt(ra * ra - (z - w) ** 2))
        e = min(1, max(0, (abs(z - (z0 + z1) / 2) - (z1 - z0) / 2 + .5) / .5)); L = lambda q: lo + (B - lo) * q; te = max(B + .006, t - .07); W5 = W * .95
        h = [(W * .93, lo), (W * .985, L(.16)), (W, L(.45)), (W * .992, L(.80)), (W5, B), (W5 + (r + .03 - W5) * .5, (B + te) / 2), (r + .03, te), (r - .06, max(te + .004, t - .008)), (r * .5, t + .02), (0, t + .03)]
        ring.append([(x, y, z - np.sign(z - (z0 + z1) / 2) * .17 * e * (x / W) ** 2) for x, y in h] + [(-x, y, z - np.sign(z - (z0 + z1) / 2) * .17 * e * (x / W) ** 2) for x, y in h[-2::-1]])
    S = np.array(ring); m = S.shape[1]; F = []
    for i in range(len(S) - 1):
        for j in range(m - 1): F.append((i*m+j, (i+1)*m+j, (i+1)*m+j+1, i*m+j+1))
    p = S.reshape(-1, 3); p = [tuple(q) for q in p]
    for i, s in ((0, 1), (len(S) - 1, -1)):   # orr és far lezárása
        for j in range(9):
            a, b, a2, b2 = S[i, j], S[i, m-1-j], S[i, j+1], S[i, m-2-j]; row = []
            for q in range(5):
                f = q / 4; bow = (s * -1) * .17 * (1 - (2*f-1)**2)
                for u, w in ((a, b), (a2, b2)): r_ = u + (w - u) * f; row.append((r_[0], r_[1], r_[2] + bow * 1.0)); 
            o = len(p); p += row
            for q in range(4): g = (o+2*q, o+2*q+1, o+2*q+3, o+2*q+2); F.append(g if s > 0 else g[::-1])
    p = np.array(p); q_ = np.round(p, 3); _, inv = np.unique(q_, axis=0, return_inverse=True); inv = inv.ravel(); nn = np.zeros((inv.max() + 1, 3)); fn = []
    zk = (z0 + z1) / 2; hz = (z1 - z0) / 2 - .75
    for i, f in enumerate(F):   # minden lap kifelé nézzen
        q = p[list(f)].mean(0); a = np.cross(p[f[2]] - p[f[0]], p[f[3]] - p[f[1]])
        if a @ (q - (0, .72, zk + np.clip(q[2] - zk, -hz, hz))) < 0: F[i] = f[::-1]
    for f in F: a = np.cross(p[f[2]] - p[f[0]], p[f[3]] - p[f[1]]); fn.append(a / max(1e-9, np.linalg.norm(a))); [nn.__setitem__(inv[v], nn[inv[v]] + a) for v in f]
    nn /= np.maximum(np.linalg.norm(nn, axis=1, keepdims=True), 1e-9)
    def ad(P3, N3, U, tri): o = len(V); V.extend(P3); N_.extend(N3); T.extend(U); I.extend(o + t for t in tri)
    for f, a in zip(F, fn):
        if np.linalg.norm(a) < .5: continue
        P3 = [p[v] for v in f]; md = 's' if abs(a[0]) > .60 else 't' if a[1] > (.985 if n == 'busz' else .93) else 'e' if a[2] > 0 else 'h'
        ad(P3, [nn[inv[v]] for v in f], [FENY(k) if md == 't' else uv(k, md, *q) for q in P3], (0, 1, 2, 0, 2, 3))
    def doboz(a, b, U, hol='xyz'):
        for d in range(3):
            for s in (0, 1):
                e1, e2 = [q for q in range(3) if q != d]; Pq = []
                for u, w in ((0, 0), (1, 0), (1, 1), (0, 1)): q = [0, 0, 0]; q[d] = (a, b)[s][d]; q[e1] = (a, b)[u][e1]; q[e2] = (a, b)[w][e2]; Pq.append(q)
                nv = [0, 0, 0]; nv[d] = 1 if s else -1; x = np.cross(np.subtract(Pq[1], Pq[0]), np.subtract(Pq[2], Pq[0])); ad(Pq, [nv] * 4, [U] * 4, (0, 1, 2, 0, 2, 3) if np.dot(x, nv) > 0 else (0, 2, 1, 0, 3, 2))
    W = max(q[4] for q in P); doboz((-W * .86, .20, z0 + .22), (W * .86, .66, z1 - .22), FEK)
    zt = c['a'][0] + .02; B = gorbe(P, np.array([zt]))[0]
    for s in (-1, 1): x = sorted((s * (W * .86), s * (W + .13))); doboz((x[0], B[0] - .02, zt - .21), (x[1], B[0] + .11, zt - .11), FENY(k) if n != 'busz' else FEK)
    if n == 'taxi': doboz((-.17, 1.47, -.30), (.17, 1.60, -.18), LAMP)
    for w in c['k']:
        for s in (-1, 1):
            q = 20; xo, xi = s * W * .985, s * W * .74; C = [(math.cos(2*math.pi*a/q), math.sin(2*math.pi*a/q)) for a in range(q + 1)]
            ad([(x, WY + R * r * y, w + R * r * z) for y, z in C for x, r in ((xo - s * .025, 1), (xi, 1))], [(0, y, z) for y, z in C for _ in (0, 1)], [FEK] * (2 * q + 2), [t for a in range(q) for t in ((2*a, 2*a+2, 2*a+1, 2*a+1, 2*a+2, 2*a+3) if s > 0 else (2*a, 2*a+1, 2*a+2, 2*a+1, 2*a+3, 2*a+2))])
            ad([(xo - s * .05, WY, w)] + [(xo - s * .025, WY + R * y, w + R * z) for y, z in C] + [(xo, WY + R * .82 * y, w + R * .82 * z) for y, z in C], [(s, 0, 0)] + [(s * .7, y * .7, z * .7) for y, z in C] + [(s, 0, 0)] * (q + 1), [RIM(0, 0)] + [RIM(y, z) for y, z in C] + [RIM(.82 * y, .82 * z) for y, z in C],
               [t for a in range(q) for t in ((0, q+2+a+1, q+2+a, 1+a, q+2+a, q+3+a, 1+a, q+3+a, 2+a) if s < 0 else (0, q+2+a, q+2+a+1, 1+a, q+3+a, q+2+a, 1+a, 2+a, q+3+a))])
    V, N_, T, I = map(np.array, (V, N_, T, I)); t = I.reshape(-1, 3); nf = np.cross(V[t[:, 1]] - V[t[:, 0]], V[t[:, 2]] - V[t[:, 0]]); roszsz = (nf * N_[t].sum(1)).sum(1) < 0; t[roszsz] = t[roszsz][:, ::-1]
    q = np.c_[np.round(V * 1000), np.round(N_ * 40), np.round(T * 4096)]; _, el, ind = np.unique(q, axis=0, return_index=True, return_inverse=True); return V[el], N_[el], T[el], ind.ravel()[t.ravel()]
im = Image.new('RGBA', (WX * K, H * K), (255, 255, 255, 255)); D = ImageDraw.Draw(im)
UVEG = lambda v: (int(92*v), int(108*v), int(120*v), 102); RES, MATT, SOT = (46, 46, 48, 255), (26, 26, 28, 20), (14, 14, 16, 20); LA, PI, NAR = (226, 232, 238, 51), (150, 10, 12, 51), (214, 96, 14, 51)
for k, n in enumerate(NEV):
    c = A[n]; P = c['P']; sx = lambda z: (z + 2.5) / 5 * 640 * K; sy = lambda y: (k + 1 - y / 2) * RH * K; ex = lambda x: (736 + x * 94) * K; hx = lambda x: (928 + x * 94) * K; zs = np.linspace(P[-1][0], P[0][0], 240); g = gorbe(P, zs); z0, z1 = P[-1][0], P[0][0]; Wm = max(q[4] for q in P)
    sajat = {'taxi': (236, 160, 4, 153)}.get(n); D.rectangle((0, k * RH * K, WX * K, (k + 1) * RH * K), fill=sajat or (255, 255, 255, 255)); D.rectangle(((160 + 32 * k) * K, RH * 5 * K, (192 + 32 * k) * K, H * K), fill=sajat or ((224, 220, 206, 153) if n == 'busz' else (255, 255, 255, 255)))
    vk = lambda pts, col=(RES if not sajat else (70, 46, 6, 153)), w=1.6: D.line(pts, fill=col, width=int(w * K), joint='curve'); lk = lambda z, y: (sx(z), sy(y))
    if n == 'busz':   # kétszínű: felül törtfehér, elöl V alakban lefutó
        D.rectangle((0, sy(2), 640 * K, sy(1.02)), fill=(224, 220, 206, 153))
        for q in (ex, hx): D.rectangle((q(-1), sy(2), q(1), sy(1.06)), fill=(224, 220, 206, 153))
        D.polygon([(ex(-.86), sy(1.08)), (ex(.86), sy(1.08)), (ex(.10), sy(.52)), (ex(-.10), sy(.52))], fill=(224, 220, 206, 153)); vk([(0, sy(1.02)), (640 * K, sy(1.02))], (170, 172, 174, 153), 2.4)
    if n == 'taxi': D.rectangle((0, sy(.78), 640 * K, sy(.64)), fill=(10, 40, 130, 153))
    # oldalüvegek az övvonal és a tetővonal között, sötét oszlopokkal
    B, t = g[:, 0], g[:, 1]; ok = t - .10 > B + .05
    if n == 'busz': ok &= (zs < 1.86) & (zs > -1.95)
    zo = zs[ok]; y0, y1 = B[ok] + .045, t[ok] - .095
    for a, q0, q1 in [(0, 0, 0)]:
        D.polygon([lk(z + .0, y - .018) for z, y in zip(zo, y0)] + [lk(z, y + .018) for z, y in zip(zo[::-1], y1[::-1])], fill=(20, 20, 22, 153)); D.polygon([lk(z, y) for z, y in zip(zo, y0)] + [lk(z, y) for z, y in zip(zo[::-1], y1[::-1])], fill=UVEG(1))
        for z, a_, b_ in zip(zo, y0, y1):   # tükröződő ég és ferde fénycsík
            for f in range(40): D.rectangle((sx(z) - 2 * K, sy(a_ + (b_ - a_) * (f + 1) / 40), sx(z) + 2 * K, sy(a_ + (b_ - a_) * f / 40)), fill=UVEG(.62 + .75 * f / 40 + (.35 if ((z * 1.0 + f * .010) % 1.1) < .22 else 0)))
    oszl = c['a'][1:] if n != 'busz' else (.98, .10, -.78, -1.60)
    for z in oszl: D.polygon([lk(z + .035, 0.9), lk(z - .035, .9), lk(z - .02, 2), lk(z + .05, 2)], fill=(20, 20, 22, 153)) if False else D.rectangle((sx(z - .035), sy(np.interp(z, zs, t) - .085), sx(z + .035), sy(np.interp(z, zs, B) + .03)), fill=(22, 22, 24, 153))
    # ajtórések, kilincsek, küszöb, kerékjárat pereme
    for z in c['a']: w_ = min(c['k'], key=lambda q: abs(q - z)); ya = .34 if abs(z - w_) > .42 else WY + math.sqrt(max(.01, .44 ** 2 - (z - w_) ** 2)) + .02; vk([lk(z, ya), lk(z, np.interp(z, zs, B) + .03)])
    vk([lk(c['a'][0], .36), lk(c['a'][-1] + (.0 if n == 'busz' else .22), .36)]); yk = np.interp(0, zs, B) - .14
    for z in c['a'][1:]: D.rounded_rectangle((sx(z + .06), sy(yk + .02), sx(z + .22), sy(yk - .015)), 3 * K, fill=(150, 152, 156, 153)); vk([lk(z + .06, yk - .03), lk(z + .22, yk - .03)], w=1.2)
    D.rectangle((0, sy(.315), 640 * K, sy(0)), fill=MATT); vk([lk(z, np.interp(z, zs, B) - .05) for z in np.linspace(z0 + .3, z1 - .3, 30)], (205, 205, 208, 255) if not sajat else (255, 190, 40, 153), 1.2)
    for w in c['k']: D.arc((sx(w - .385), sy(WY + .385), sx(w + .385), sy(WY - .385)), 175, 365, fill=(60, 60, 62, 255) if not sajat else (90, 60, 8, 153), width=int(2.2 * K))
    l0, l1 = c['l']; f0, f1 = c['f']
    if n != 'busz':
        D.polygon([lk(z1 + .02, l0), lk(z1 + .02, l1 + .01), lk(z1 - .40, l1 + .045), lk(z1 - .28, l0 + .02)], fill=LA); D.polygon([lk(z0 - .02, f0), lk(z0 - .02, f1), lk(z0 + .24, f1 - .01), lk(z0 + .30, f0 + .04)], fill=PI)
        vk([lk(z1 - .02, l0 - .06), lk(z1 - .5, l0 - .06)]); vk([lk(z0 + .02, f0 - .07), lk(z0 + .52, f0 - .07)])
    # elölnézet
    for q, (a, b), al in ((ex, c['e'], 1), (hx, c['h'], 0)):
        w0, w1 = Wm * (.86 if n != 'busz' else .80), A[n]['P'][5 if n != 'busz' else 4][3] - .02
        if not al: w0 = w1 + .10
        D.polygon([(q(-w0 - .02), sy(a - .02)), (q(w0 + .02), sy(a - .02)), (q(w1 + .02), sy(b + .02)), (q(-w1 - .02), sy(b + .02))], fill=(20, 20, 22, 153))
        for f in range(14): u, v = f / 14, (f + 1) / 14; D.polygon([(q(s * (w0 + (w1 - w0) * h_)), sy(a + (b - a) * h_)) for s, h_ in ((-1, u), (1, u), (1, v), (-1, v))], fill=UVEG(.55 + .85 * u))
        D.polygon([(q(-.30), sy(a)), (q(-.12), sy(a)), (q(.10), sy(b)), (q(-.08), sy(b))], fill=UVEG(1.65))
        if n == 'busz' and al: D.rectangle((q(-.015), sy(b), q(.015), sy(a)), fill=(224, 220, 206, 153))
        if al: vk([(q(-.62), sy(a + .01)), (q(-.05), sy(a + .05))], SOT, 1.6); vk([(q(.02), sy(a + .01)), (q(.60), sy(a + .05))], SOT, 1.6)
    for s in (-1, 1):
        if n == 'busz':
            D.ellipse((ex(s * .56 - .13), sy(.83), ex(s * .56 + .13), sy(.55)), fill=(150, 152, 156, 153)); D.ellipse((ex(s * .56 - .105), sy(.805), ex(s * .56 + .105), sy(.575)), fill=LA); D.ellipse((ex(s * .60 - .05), sy(.96), ex(s * .60 + .05), sy(.88)), fill=NAR); D.rounded_rectangle((hx(s * .66 - .07), sy(.98), hx(s * .66 + .07), sy(.74)), 5 * K, fill=PI)
        else:
            D.polygon([(ex(s * .40), sy(l0 + .03)), (ex(s * .42), sy(l1 - .02)), (ex(s * 1.0), sy(l1 + .03)), (ex(s * 1.0), sy(l0))], fill=LA); D.ellipse((ex(s * .60 - .05), sy(l1 - .01), ex(s * .60 + .05), sy(l0 + .02)), fill=(120, 128, 136, 51)); D.rounded_rectangle((ex(s * .66 - .07), sy(.42), ex(s * .66 + .07), sy(.36)), 4 * K, fill=LA)
            D.polygon([(hx(s * .50), sy(f0 + .03)), (hx(s * .54), sy(f1)), (hx(s * 1.0), sy(f1)), (hx(s * 1.0), sy(f0))], fill=PI); D.rectangle((hx(s * .72 - .06), sy(f0 + .09), hx(s * .72 + .06), sy(f0 + .04)), fill=LA)
    if n != 'busz':
        D.rounded_rectangle((ex(-.38), sy(l1 - .02), ex(.38), sy(l0 + .02)), 4 * K, fill=SOT); [vk([(ex(-.37), sy(y)), (ex(.37), sy(y))], (96, 98, 102, 153), 1.1) for y in np.linspace(l0 + .035, l1 - .035, 4)]; D.rounded_rectangle((ex(-.56), sy(.46), ex(.56), sy(.32)), 5 * K, fill=SOT)
        vk([(ex(-1), sy(l0 - .06)), (ex(-.42), sy(l0 - .06))]); vk([(ex(1), sy(l0 - .06)), (ex(.42), sy(l0 - .06))]); vk([(hx(-1), sy(f0 - .07)), (hx(1), sy(f0 - .07))]); vk([(hx(-.62), sy(f0 - .05)), (hx(-.60), sy(f1 + .05))]); vk([(hx(.62), sy(f0 - .05)), (hx(.60), sy(f1 + .05))])
    else:
        for q in (ex, hx): D.rounded_rectangle((q(-.95), sy(.50), q(.95), sy(.36)), 5 * K, fill=(214, 210, 198, 153))
        vk([(hx(-.55), sy(.62)), (hx(.55), sy(.62)), (hx(.55), sy(1.04)), (hx(-.55), sy(1.04)), (hx(-.55), sy(.62))])
    for q, y in ((ex, .47), (hx, .60 if n != 'busz' else .70)): D.rounded_rectangle((q(-.21), sy(y + .065), q(.21), sy(y - .065)), 2 * K, fill=(206, 210, 214, 20)); D.rectangle((q(-.21), sy(y + .065), q(.21), sy(y + .035)), fill=(20, 50, 140, 20)); [D.rectangle((q(-.16 + .05 * u), sy(y + .02), q(-.13 + .05 * u), sy(y - .045)), fill=(30, 30, 34, 20)) for u in range(7) if u != 3]
    for q in (ex, hx): D.rectangle((q(-1), sy(.30), q(1), sy(0)), fill=MATT)
oy = RH * 5 * K; D.rectangle((0, oy, 160 * K, H * K), fill=(20, 20, 21, 20)); cx, cy = 64 * K, oy + 64 * K   # felni
D.ellipse((cx - 41*K, cy - 41*K, cx + 41*K, cy + 41*K), fill=(150, 153, 158, 153)); D.ellipse((cx - 37*K, cy - 37*K, cx + 37*K, cy + 37*K), fill=(22, 22, 24, 20)); D.ellipse((cx - 24*K, cy - 24*K, cx + 24*K, cy + 24*K), fill=(70, 72, 76, 20)); D.ellipse((cx - 21*K, cy - 21*K, cx + 21*K, cy + 21*K), fill=(34, 34, 36, 20))
for a in range(5):
    w = a * 2 * math.pi / 5; p = lambda r, d: (cx + r * K * math.sin(w + d), cy - r * K * math.cos(w + d)); D.polygon([p(6, -.9), p(38, -.24), p(38, -.08), p(12, 0), p(38, .08), p(38, .24), p(6, .9)], fill=(172, 175, 180, 153))
D.ellipse((cx - 8*K, cy - 8*K, cx + 8*K, cy + 8*K), fill=(120, 123, 128, 153)); D.rectangle((384 * K, oy, 416 * K, H * K), fill=(255, 236, 190, 51))
im.resize((WX, H), Image.BOX).save(G + '/assets/tex/autok.webp', quality=90, method=6, exact=True)
fej = {}; adat = b''
for k, n in enumerate(NEV):
    V, N_, T, I = alak(k, n); r = {'v': len(V), 'i': len(I)}
    for q, a in (('p', np.round(V * 1000).astype('<i2')), ('t', np.round(np.clip(T, 0, 1) * 65535).astype('<u2')), ('n', np.round(np.c_[N_, np.zeros(len(N_))] * 127).astype('i1')), ('x', I.astype('<u2'))): b = a.tobytes(); r[q] = len(adat); adat += b + b'\0' * (-len(b) % 4)
    fej[n] = r; print(n, len(V), len(I) // 3)
j = json.dumps(fej).encode(); j += b' ' * (-(len(j)) % 4); open(G + '/assets/props/uj/autok.bin', 'wb').write(len(j).to_bytes(4, 'little') + j + adat)
