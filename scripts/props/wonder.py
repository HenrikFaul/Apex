"""Nagy látványelemek: robotsárkány, szuperfa, hullámvasút, sziklafal, fénygyűrű, stadion. A világító részek a saját színükkel fénylenek."""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit import *
from mathutils import noise
random.seed(7); V3 = Vector
mat('acel', (.16, .17, .19), .35, dirt=0); mat('sotet', (.035, .037, .045), .4, dirt=0); mat('arany', (.62, .36, .10), .3, dirt=0); mat('piros', (.45, .02, .018), .3, dirt=0); mat('ezust', (.55, .57, .6), .28, dirt=0)
mat('n_piros', (1, .10, .03), .5, emit=1, dirt=0, noise=0); mat('n_cian', (.05, .75, 1), .5, emit=1, dirt=0, noise=0); mat('n_lila', (.72, .12, 1), .5, emit=1, dirt=0, noise=0); mat('n_arany', (1, .55, .12), .5, emit=1, dirt=0, noise=0); mat('n_feher', (1, .92, .8), .5, emit=1, dirt=0, noise=0)
mat('zold', (.06, .16, .035), .9, dirt=0, noise=.6); mat('feher', (.74, .75, .76), .5, dirt=0)
mat('szikla', (.52, .30, .17), .95, img=sys.argv[3], scale=.045, dirt=0, noise=.35, tint=1)
mat('beton', (.42, .41, .39), .85)
# --- robotsárkány: 64 m, az út fölött kígyózik át, a fej a pálya felé néz (-Y) ---
p = P('sarkany', 1024)
def path(t): # t 0..1 farok -> fej
    return V3((-31 + 58 * t + 3 * math.sin(t * 9), 7.5 * math.sin(t * 2 * PI * 1.25 + .4) * (1 - .3 * t) - (max(0, t - .78) / .22) ** 2 * 15, 17 + 5.2 * math.sin(t * 2 * PI * 1.5 + 2.2) + 2.5 * t))
def frame(t):
    a, b = path(max(t - .004, 0)), path(min(t + .004, 1)); d = (b - a).normalized(); r = d.cross(V3((0, 0, 1))).normalized(); u = r.cross(d); return path(t), d, r, u
NS = 58
for i in range(NS):
    t = i / NS * .94; c, d, r, u = frame(t); R = .35 + 1.55 * math.sin(min(t / .55, 1) * PI / 2) ** .8 * (1 - .25 * max(0, (t - .7) / .3)); L = 64 / NS * 1.18; n = 14
    M = Matrix((r, d, u)).transposed().to_4x4(); M.translation = c
    def ring(q, s, f=1): return [(s * R * math.cos(a) * f, q * L, s * R * (1.12 if math.sin(a) > 0 else .92) * math.sin(a)) for a in [2 * PI * (k + .5) / n for k in range(n)]]
    vs = ring(-.5, .80) + ring(-.42, 1.0) + ring(.18, 1.06) + ring(.42, .84); fs = [(j*n+k, j*n+(k+1) % n, (j+1)*n+(k+1) % n, (j+1)*n+k) for j in range(3) for k in range(n)]
    v, f = p.add(vs, [q[::-1] for q in fs], 'ezust' if i % 2 else 'acel', M, True)
    for q, g in enumerate(f):
        k = q % n
        if k in (9, 10, 11) or k in (2, 3, 4) and i % 2 == 0: g.material_index = p.mi('piros' if k < 6 else 'arany')
        if q // n == 0: g.material_index = p.mi('n_piros')
    h = R * (1.25 if t > .12 else .7)   # taraj
    p.add([(-.06, -.35 * L, R * 1.05), (.06, -.35 * L, R * 1.05), (.06, .4 * L, R * 1.05), (-.06, .4 * L, R * 1.05), (0, -.75 * L, R * 1.05 + h)], [(0, 1, 4), (1, 2, 4), (2, 3, 4), (3, 0, 4)], 'arany', M)
    if i % 2 and t > .1: [p.box((s * R * 1.02, 0, .1 * R), (.07, L * .55, .16 * R), 'n_piros', M=M) for s in (-1, 1)]
    if i in (22, 46):   # lábak
        for s in (-1, 1):
            q = lambda x, y, z: M @ V3((x, y, z)); a, b2, c2 = q(s * R * .8, 0, -R * .4), q(s * (R + 1.7), -.9, -R - .5), q(s * (R + 1.2), .9, -R - 2.6)
            p.tube([a, b2], .55, 'acel', 10, r2=.4); p.lathe([(.01, -.5), (.5, -.3), (.5, .3), (.01, .5)], 'arany', 10, Matrix.Translation(b2)); p.tube([b2, c2], .4, 'ezust', 10, r2=.26)
            for g in (-1, 0, 1): e = c2 + d * 1.2 + r * g * .7 - u * .2; p.tube([c2, e, e + d * .5 - u * .7], .17, 'arany', 7, r2=.02)
# fej
c, d, r, u = frame(.945); d = V3((-.1, -1, -.22)).normalized(); r = d.cross(V3((0, 0, 1))).normalized(); u = r.cross(d); M = Matrix((r, d, u)).transposed().to_4x4(); M.translation = c
def hbox(c, dd, m, rot=(0, 0, 0), bev=.12, taper=1): p.box(c, dd, m, rot, bev, 2, M, taper)
hbox((0, .6, .3), (3.0, 2.8, 2.3), 'ezust', bev=.45); hbox((0, 2.7, .45), (2.1, 3.0, 1.15), 'acel', (-.06, 0, 0), .3); hbox((0, 4.0, .75), (1.7, .9, .75), 'arany', bev=.25); hbox((0, 2.3, -.95), (1.7, 3.5, .5), 'acel', (-.26, 0, 0), .18); hbox((0, 1.3, 1.55), (1.0, 2.6, .5), 'piros', (-.12, 0, 0), .15)
hbox((0, 1.7, -.32), (1.3, 2.4, .5), 'n_piros', (-.14, 0, 0), .05)
for s in (-1, 1):
    hbox((s * 1.12, 1.75, .95), (.55, .85, .30), 'n_arany', (0, 0, s * -.3), .08); hbox((s * 1.05, 1.6, 1.35), (.9, 1.7, .28), 'arany', (.12, s * .25, s * -.25), .08); hbox((s * .55, 4.5, .85), (.28, .12, .2), 'n_piros', bev=.02); hbox((s * 1.55, .2, .0), (.35, 1.9, 1.5), 'piros', bev=.12)
    for k in range(6): p.tube([M @ V3((s * .8, 1.6 + k * .5, .0)), M @ V3((s * .84, 1.7 + k * .5, -.55 - (k == 5) * .3))], .12, 'feher', 6, r2=.01); p.tube([M @ V3((s * .66, 1.5 + k * .45, -.85)), M @ V3((s * .7, 1.55 + k * .45, -.35))], .1, 'feher', 6, r2=.01)
    p.tube([M @ V3(q) for q in ((s * .8, .2, 1.3), (s * 1.5, -1.0, 2.5), (s * 1.9, -2.6, 3.3), (s * 1.7, -4.2, 4.4))], .3, 'arany', 9, r2=.04); p.tube([M @ V3(q) for q in ((s * 1.2, -.8, 2.0), (s * 2.4, -1.5, 2.6), (s * 3.0, -2.3, 3.4))], .18, 'arany', 7, r2=.03)
    p.tube([M @ V3((s * (.8 + 2.6 * k / 9), 4.2 - 7 * (k / 9) ** 1.5, .5 - 1.8 * math.sin(k / 9 * 5))) for k in range(10)], .09, 'n_arany', 6, r2=.02)
    for k in range(5): a = -.9 + k * .45; p.add([M @ V3(q) for q in ((s * 1.5, -.3, a * .9), (s * 1.5, -.9, a * .9 + .5), (s * (2.6 + .5 * math.cos(a)), -2.6, a * 2.2 + .3), (s * 1.45, -.8, a * .9))], [(0, 1, 2), (1, 3, 2), (3, 0, 2)], 'piros')
# --- szuperfa 38 m ---
p = P('szuperfa', 640); prof = [(3.0, 0), (2.3, 4), (1.8, 12), (1.7, 22), (2.1, 27)]; p.lathe(prof, 'zold', 18)
for k in range(26):
    a = 2 * PI * k / 26; pts = [V3((R * math.cos(a), R * math.sin(a), z)) for R, z in ((3.3, 0), (2.6, 4), (2.1, 12), (2.0, 21), (2.6, 26), (4.6, 30), (8.2, 33.2), (12.2, 35.2))]; p.tube(pts, .11, 'n_lila' if k % 2 else 'piros', 6)
    for s in (-1, 1): b = a + s * .16; p.tube([pts[5], V3((8.6 * math.cos(b), 8.6 * math.sin(b), 33.6)), V3((12.6 * math.cos(b), 12.6 * math.sin(b), 35.6))], .06, 'n_lila', 5)
for R, z in ((4.6, 30), (8.4, 33.4), (10.4, 34.5), (12.4, 35.4)): p.tube([(R * math.cos(a), R * math.sin(a), z) for a in np.linspace(0, 2 * PI, 41)], .09, 'n_lila' if R != 12.4 else 'n_feher', 6, cap=False)
for z in range(3, 27, 3): R = 2.75 - z * .03; p.tube([(R * math.cos(a), R * math.sin(a), z) for a in np.linspace(0, 2 * PI, 25)], .07, 'n_lila', 5, cap=False)
for k in range(150): a, z = random.random() * 2 * PI, random.random() ** 1.2 * 26; R = 2.5 - z * .02; s = random.uniform(.5, 1.0); p.lathe([(.01, -.5 * s), (.6 * s, -.1 * s), (.45 * s, .35 * s), (.01, .5 * s)], 'zold', 5, Matrix.Translation((R * math.cos(a), R * math.sin(a), z)) @ Euler((random.random(), random.random(), 0)).to_matrix().to_4x4())
# --- hullámvasút: 190 x 60 m, hurokkal ---
p = P('hullamvasut', 1024)
K = [(-90, 0, 6), (-70, -14, 7), (-46, -16, 30), (-26, -12, 52), (-8, -6, 34), (2, -2, 8), (14, 0, 5)]
lo = [(14 + 13 * math.sin(a), 3 + a * 1.1, 18 - 13 * math.cos(a)) for a in np.linspace(.3, 2 * PI - .1, 12)]
K += lo + [(28, 10, 6), (46, 13, 16), (62, 9, 30), (78, 1, 22), (88, -9, 11), (84, -20, 9), (66, -26, 17), (44, -29, 25), (20, -31, 15), (-6, -31, 9), (-32, -34, 18), (-58, -33, 12), (-82, -24, 7), (-95, -10, 6)]
K = [V3(k) for k in K]; n = len(K)
def cr(t):
    i = int(t) % n; f = t - int(t); a, b, c, d = (K[(i + q) % n] for q in (-1, 0, 1, 2)); return .5 * ((2 * b) + (c - a) * f + (2 * a - 5 * b + 4 * c - d) * f * f + (3 * b - a - 3 * c + d) * f ** 3)
ts = np.linspace(0, n, 230, endpoint=False); pts = [cr(t) for t in ts]; mid = V3((14, 6, 18)); up = []
for i, q in enumerate(pts): loop = 7.0 <= ts[i] <= 18.5; up.append(((V3((mid.x, q.y, mid.z)) - q).normalized() if loop else V3((0, 0, 1))))
for _ in range(4): up = [(up[i - 1] + up[i] * 2 + up[(i + 1) % len(up)]).normalized() for i in range(len(up))]
side = [((pts[(i + 1) % len(pts)] - pts[i - 1]).cross(up[i])).normalized() for i in range(len(pts))]
for s in (-1, 1): p.tube([a + b * s * .75 for a, b in zip(pts, side)] + [pts[0] + side[0] * s * .75], .16, 'n_feher' if s < 0 else 'n_cian', 6, cap=False)
p.tube([a - b * .9 for a, b in zip(pts, up)] + [pts[0] - up[0] * .9], .3, 'piros', 7, cap=False)
for i in range(0, len(pts), 2): [p.tube([pts[i] + side[i] * s * .75, pts[i] - up[i] * .9], .07, 'acel', 4) for s in (-1, 1)]
for i in range(0, len(pts), 6):
    if up[i].z > .75 and pts[i].z > 4: q = pts[i] - up[i]; w = 1.2 + q.z * .1; [p.tube([q, (q.x + s * w * .4, q.y + s * w, 0)], .24, 'feher', 7) for s in (-1, 1)]; [p.tube([(q.x - (q.z - z) * w * .4 / q.z, q.y - (q.z - z) * w / q.z, z), (q.x + (q.z - z) * w * .4 / q.z, q.y + (q.z - z) * w / q.z, z)], .1, 'feher', 5) for z in range(8, int(q.z), 9)]
for j in range(6): i = 24 + j; b = pts[i]; M = Matrix((side[i], (pts[i + 1] - pts[i - 1]).normalized(), up[i])).transposed().to_4x4(); M.translation = b; p.box((0, 0, .75), (1.7, 1.5, .95), 'n_arany' if j == 5 else 'piros', bev=.18, M=M); p.box((0, 0, 1.3), (1.4, .9, .5), 'sotet', bev=.1, M=M)
# --- sziklafal 150 m széles, 84 m magas, rétegzett homokkő ---
for idx in (1, 2):
    p = P(f'szikla{idx}', 1024); NU, NV = 74, 34; o = idx * 37.7
    def cliff(a, b):
        x = (a - .5) * 150; edge = min(1, (1 - abs(a - .5) * 2) * 5.5); H = (62 + 24 * noise.noise((x * .021 + o, 0, 0)) + 10 * noise.noise((x * .07 + o, 3, 0))) * edge ** .5
        z = b * H; st = z / 9 + .7 * noise.noise((x * .03, z * .05, o)); f = st - math.floor(st); led = (math.floor(st) + max(0, (f - .72) / .28)) * 2.1
        col = abs(noise.noise((x * .075 + o, z * .012, 1))) * 15 + abs(noise.noise((x * .22 + o, z * .05, 2))) * 4.5 + noise.noise((x * .6, z * .5, o)) * 1.1
        return (x + 2 * noise.noise((z * .1, x * .05, 5)), -14 + led + col - (1 - edge) * 6 + max(0, b - .93) * 130, z - 3)
    p.sheet(cliff, NU, NV, 'szikla')
# --- fénygyűrű 78 m ---
p = P('gyuru', 768); R, H = 36, 40
for y in (-2.2, 2.2):
    for q, m, w in ((R, 'ezust', .35), (R + 4, 'ezust', .35)): p.tube([(q * math.cos(a), y, H + q * math.sin(a)) for a in np.linspace(0, 2 * PI, 73)], w, m, 6, cap=False)
    for k in range(72): a, b = 2 * PI * k / 72, 2 * PI * (k + 1) / 72; q = (R, R + 4) if k % 2 else (R + 4, R); p.tube([(q[0] * math.cos(a), y, H + q[0] * math.sin(a)), (q[1] * math.cos(b), y, H + q[1] * math.sin(b))], .12, 'acel', 4)
for q, m, w in ((R - .7, 'n_cian', .5), (R + 4.7, 'n_lila', .55), (R + 2, 'n_piros', .28)):
    for y in ((-2.3, 2.3) if q == R + 2 else (0,)): p.tube([(q * math.cos(a), y, H + q * math.sin(a)) for a in np.linspace(0, 2 * PI, 97)], w, m, 7, cap=False)
for k in range(48): a = 2 * PI * k / 48; p.box((0, 0, R + 2), (.5, 4.6, .5), 'n_feher' if k % 4 == 0 else 'acel', M=Matrix.Translation((0, 0, H)) @ Matrix.Rotation(a, 4, 'Y'))
for s in (-1, 1): p.box((s * 14, 0, 2.5), (12, 9, 5), 'beton', bev=.4, taper=.8); p.tube([(s * 22, 0, 0), (s * 27.5, 0, 14)], 1.1, 'acel', 10, r2=.7)
# --- stadion 130 m, rácsos héj, fényszalagok ---
p = P('stadion', 896); n = 60
def el(a, R, z): return V3((R * 1.0 * math.cos(a), R * .72 * math.sin(a), z))
def rim(a): return 27 + 5 * math.cos(2 * a)
p.sheet(lambda u, v: tuple(el(u * 2 * PI, 58 + 8 * math.sin(v * PI * .62), 1 + v * (rim(u * 2 * PI) - 3))), n, 6, 'sotet'); p.sheet(lambda u, v: tuple(el(u * 2 * PI, 62.5 - v * 20, rim(u * 2 * PI) + 1.6 * math.sin(v * PI * .6))), n, 4, 'feher', two=True)
for k in range(n):
    for s in (0, 1): a, b = 2 * PI * (k + s) / n, 2 * PI * (k + 1 - s) / n; am = (a + b) / 2; p.tube([el(a, 59.5, 0), el(am, 67.5, rim(am) * .5), el(b, 64.2, rim(b))], .32, 'feher', 5)
for f, m, w in ((.02, 'n_cian', .3), (.5, 'n_lila', .45), (1.02, 'n_cian', .6)): p.tube([el(a, 60 + 8.6 * math.sin(f * PI * .62), rim(a) * f + .6) for a in np.linspace(0, 2 * PI, 91)], w, m, 6, cap=False)
for k in range(24): a = 2 * PI * k / 24; p.box(tuple(el(a, 44, rim(a) + 2.6)), (2.6, 2.6, .5), 'n_feher')
o = finish(sys.argv[1], 3072, samples=12)
if len(sys.argv) > 2: preview(o, sys.argv[2], 3)
