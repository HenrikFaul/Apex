"""Terméskő fal varratmentes képe és domborzata (assets/tex/kofal.webp, kofal-n.webp).
Futtatás: python3 scripts/props/kofal.py <célmappa>   — csak numpy, scipy és Pillow kell; minden kő számolt, nincs benne idegen kép.
Egy csempe 3,2 m széles és magas; a kövek 15-60 cm-esek, szabálytalan sorokban, a hézagokban apró ékelőkövekkel."""
import sys
import numpy as np
from scipy import ndimage as nd
from PIL import Image

S = 2048
rng = np.random.default_rng(1919)
Y, X = np.mgrid[0:S, 0:S].astype(np.float32)
fx = np.fft.fftfreq(S, 1 / S)[None, :]
fy = np.fft.fftfreq(S, 1 / S)[:, None]
FR = np.hypot(fx, fy)


def zaj(f0, f1, beta=1.0, sy=1.0):
    """ismétlődő zaj f0..f1 hullám/csempe között, 0 közép, 1 szórás; sy<1: függőlegesen nyúlt"""
    f = np.hypot(fx, fy / sy)
    a = np.where((f >= f0) & (f <= f1), 1 / np.maximum(f, 1) ** beta, 0)
    z = np.fft.ifft2(np.fft.fft2(rng.standard_normal((S, S))) * a).real
    return (z / z.std()).astype(np.float32)


def sm(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


# ---- kövek: elforgatott dobozok szabálytalan sorokban ----
kovek = []
y = 0.0
sorok = []
while y < S - 60:
    h = rng.choice([88, 112, 138, 165, 196], p=[.16, .26, .28, .2, .1]) * rng.uniform(.9, 1.1)
    sorok.append([y, h])
    y += h
k = S / y
sorok = [(a * k, h * k) for a, h in sorok]
for a, h in sorok:
    x = rng.uniform(0, S)
    veg = x + S
    while x < veg - 40:
        w = h * rng.choice([.9, 1.3, 1.7, 2.2, 2.9], p=[.16, .28, .28, .19, .09]) * rng.uniform(.88, 1.12)
        if veg - x - w < 70:
            w = veg - x
        cx, cy = x + w / 2, a + h / 2 + rng.normal(0, h * .07)
        if h > 140 and rng.random() < .3:                                  # két lapos kő egymáson
            q = rng.uniform(.38, .62)
            kovek.append((cx, a + h * q / 2, w * .5, h * q * .5, rng.normal(0, .035)))
            kovek.append((cx + rng.normal(0, 8), a + h * (q + 1) / 2, w * .5, h * (1 - q) * .5, rng.normal(0, .035)))
        else:
            kovek.append((cx, cy, w * .5, h * rng.uniform(.44, .53), rng.normal(0, .05)))
        x += w

W1, W2 = zaj(2, 9, 1.4), zaj(2, 9, 1.4)
w1, w2 = zaj(9, 46, 1.2), zaj(9, 46, 1.2)
XW = X + W1 * 9 + w1 * 4.2
YW = Y + W2 * 7 + w2 * 4.2


def mezok(kovek):
    d1 = np.full((S, S), 1e4, np.float32)
    d2 = d1.copy()
    lab = np.zeros((S, S), np.int32)
    for i, (cx, cy, hx, hy, ro) in enumerate(kovek):
        R = int(max(hx, hy) + 75)
        xi = np.arange(int(cx) - R, int(cx) + R) % S
        yi = np.arange(int(cy) - int(hy) - 75, int(cy) + int(hy) + 75) % S
        g = np.ix_(yi, xi)
        dx = (XW[g] - cx + S / 2) % S - S / 2
        dy = (YW[g] - cy + S / 2) % S - S / 2
        c, s = np.cos(ro), np.sin(ro)
        u, v = np.abs(dx * c + dy * s) - hx, np.abs(dy * c - dx * s) - hy
        r = min(hx, hy) * .42                                               # lekerekített sarok
        d = np.hypot(np.maximum(u + r, 0), np.maximum(v + r, 0)) + np.minimum(np.maximum(u + r, v + r), 0) - r
        a, b, l = d1[g], d2[g], lab[g]
        jobb = d < a
        d2[g] = np.where(jobb, a, np.minimum(b, d))
        d1[g] = np.where(jobb, d, a)
        lab[g] = np.where(jobb, i, l)
    return d1, d2, lab


for _ in range(3):                                                         # ékelőkövek a legnagyobb hézagokba
    d1, d2, lab = mezok(kovek)
    res = nd.maximum_filter(d1, 41, mode="wrap")
    ys, xs = np.where((d1 == res) & (d1 > 9))
    for yy, xx in list(zip(ys, xs))[:90]:
        r = d1[yy, xx]
        kovek.append((XW[yy, xx], YW[yy, xx], r * rng.uniform(1.1, 1.9), r * rng.uniform(.8, 1.1), rng.normal(0, .3)))
d1, d2, lab = mezok(kovek)
n = len(kovek)
print(n, "kő")

# ---- maszk: a fuga szélessége változó, a sarkok kopottak ----
e = np.minimum((d2 - d1) * .5, -d1 + 5) + zaj(20, 160, 1.0) * 1.5
fu = 3.0 + 2.0 * np.clip(zaj(3, 16, 1.2), -1, 2)
mk = nd.gaussian_filter(sm(0, 5, e - fu), 4.2, mode="wrap")
mk = sm(.40, .74, mk)
be = nd.distance_transform_edt(np.pad(mk > .5, 160, mode="wrap"))[160:-160, 160:-160].astype(np.float32)

# ---- kövenkénti véletlen eltolással más-más felület ----
ox, oy = rng.integers(0, S, n), rng.integers(0, S, n)
ix, iy = (X.astype(int) + ox[lab]) % S, (Y.astype(int) + oy[lab]) % S
fel = lambda z: z[iy, ix]
durva, finom, szem = fel(zaj(5, 40, 1.3)), fel(zaj(40, 260, 1.0)), fel(zaj(220, 900, .4))
bord = fel(1 - np.abs(zaj(8, 70, 1.25)) * 1.1)                              # éles vésésnyomok
lyuk = sm(1.7, 2.7, fel(zaj(60, 260, .7)))
rep = sm(.955, .995, fel(1 - np.abs(zaj(4, 40, 1.5)) * .55)) * sm(.2, 1.2, fel(zaj(3, 10, 1)))
dl = rng.normal(0, .035, (n, 2))
cx = np.array([q[0] for q in kovek])[lab]
cy = np.array([q[1] for q in kovek])[lab]
dx, dy = (X - cx + S / 2) % S - S / 2, (Y - cy + S / 2) % S - S / 2
al = rng.uniform(0, 1, n)[lab]
ho = mk * (15 + 9 * al + dl[lab, 0] * dx + dl[lab, 1] * dy + 11 * (1 - np.exp(-be / 13)) + 2.6 * durva + 3.4 * bord + 1.05 * finom + .30 * szem - 5 * lyuk - 4 * rep)
ho += (1 - mk) * (1.6 * zaj(30, 200, .8) + 1.5)
ho = nd.gaussian_filter(ho, .8, mode="wrap")

# ---- szín (sRGB) ----
pal = np.array([[164, 156, 141], [176, 163, 140], [156, 139, 112], [138, 132, 121], [118, 113, 104], [166, 148, 126], [187, 178, 160], [145, 131, 108]], np.float32) / 255
c = pal[rng.choice(len(pal), n, p=[.24, .21, .11, .15, .05, .08, .08, .08])] * rng.uniform(.88, 1.10, (n, 1))
c = c[lab]
folt, folt2 = fel(zaj(2, 14, 1.2)), fel(zaj(2, 20, 1.1))
c *= (1 + .085 * folt + .05 * finom + .055 * szem)[..., None]
c = c * (1 - .20 * sm(.4, 1.8, folt2)[..., None] * np.array([.55, .8, 1.15]))   # rozsdás-okkeres foltok
c = c * (1 - .34 * lyuk[..., None]) * (1 - .30 * rep[..., None])
z1 = zaj(3, 60, 1.0)
zuz = sm(.9, 1.9, z1) * sm(-.6, .6, finom)
c = c * (1 - zuz[..., None] * .42) + zuz[..., None] * .42 * np.array([.72, .72, .66])  # világos zuzmó
mo = sm(1.0, 2.2, zaj(3, 40, 1.1)) * sm(26, 4, be) * .55
c = c * (1 - mo[..., None]) + mo[..., None] * np.array([.27, .29, .17])               # moha a fugák mentén
c *= (1 + .13 * np.exp(-((be - 7) / 5) ** 2) * sm(-.4, 1, finom + durva * .5))[..., None]    # kopott, világos élek
ures = np.stack([.285 + 0 * X, .25 + 0 * X, .20 + 0 * X], -1) * (1 + .16 * zaj(60, 500, .6))[..., None]
hab = np.stack([.47 + 0 * X, .435 + 0 * X, .375 + 0 * X], -1) * (1 + .10 * zaj(60, 500, .6))[..., None]
hv = sm(-.1, 1.1, zaj(2, 9, 1.0))[..., None] * .8
c = c * mk[..., None] + (ures * (1 - hv) + hab * hv) * (1 - mk[..., None])
ao = np.clip(1 + (ho - nd.gaussian_filter(ho, 11, mode="wrap")) * .021, .45, 1.12) * np.clip(1 + (ho - nd.gaussian_filter(ho, 34, mode="wrap")) * .008, .7, 1.1)
c = c * ao[..., None] * (1 + .05 * zaj(1, 4, .5))[..., None]

ki = sys.argv[1] if len(sys.argv) > 1 else "."
kicsi = lambda a: a.reshape(S // 2, 2, S // 2, 2, -1).mean((1, 3))
im = Image.fromarray((np.clip(kicsi(c), 0, 1) * 255).astype(np.uint8))
im.save(ki + "/kofal.webp", quality=84, method=6)
gx = (np.roll(ho, -1, 1) - np.roll(ho, 1, 1)) * .5
gy = (np.roll(ho, -1, 0) - np.roll(ho, 1, 0)) * .5
no = kicsi(np.stack([-gx * .62, gy * .62, np.ones_like(gx)], -1))
no /= np.linalg.norm(no, axis=-1, keepdims=True)
Image.fromarray(((no * .5 + .5) * 255).astype(np.uint8)).save(ki + "/kofal-n.webp", quality=66, method=6)
lin = np.where(c <= .04045, c / 12.92, ((np.clip(c, 0, 1) + .055) / 1.055) ** 2.4)
print("átlag (lineáris):", lin.mean((0, 1)).round(3))
