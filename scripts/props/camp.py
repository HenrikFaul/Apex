"""Kemping, parkoló, pályaszéli kellékek."""
import sys, os; sys.path.insert(0, os.path.dirname(__file__))
from kit import *
bpy.ops.wm.read_factory_settings(use_empty=True); R = random.Random(3)
mat('ponyva', (.86, .86, .86), .85, tint=1, dirt=.3, noise=.14); mat('ponyvavil', (.80, .80, .77), .85, dirt=.3, noise=.12); mat('feher', (.83, .84, .84), .38, dirt=.3); mat('lakk', (.85, .85, .85), .28, tint=1, dirt=.35, noise=.04)
mat('uveg', (.018, .024, .032), .08, dirt=0, noise=0); mat('ablak', (.02, .028, .038), .10, dirt=0, noise=0, emit=.55); mat('gumi', (.022, .022, .024), .88, dirt=0, noise=.25); mat('felni', (.36, .37, .39), .35, dirt=0)
mat('fekete', (.03, .03, .033), .6, dirt=0); mat('szurke', (.30, .31, .32), .55); mat('acel', (.42, .44, .46), .42, dirt=.2, noise=.18); mat('piros', (.45, .02, .015), .4, dirt=.2); mat('lampa', (.8, .8, .74), .2, dirt=0, emit=1.); mat('narancs', (.75, .16, .01), .5)
mat('fa', (.26, .18, .115), .8, 'brown_planks_03', .6); mat('beton', (.42, .41, .385), .9, 'concrete_wall_008', .35, dirt=.5); mat('hullam', (.36, .38, .40), .5, 'corrugated_iron_02', .5); mat('csik', (.55, .55, .55), .4, tint=1); mat('szalma', (.55, .42, .18), .95, noise=.35); mat('zold', (.05, .12, .04), .9)
mat('hatso', (.35, .01, .01), .3, dirt=0); mat('kontener', (.62, .62, .62), .55, 'corrugated_iron_02', .8, tint=1); mat('fem', (.55, .57, .6), .4, dirt=.3)

def folds(k, a): return lambda t: a * math.sin(t * k)
# kupolasátor: feszített ponyva bordák közt
p = P('kupola', 192)
def dome(rx, ry, h, ribs, sag):
    def f(u, v):
        t = 2 * PI * u; q = v * PI / 2 * .985; r = math.cos(q) ** .8; s = 1 - sag * abs(math.sin(ribs * t / 2)) * math.sin(q * 1.6) * .5
        k = max(abs(math.cos(t)), abs(math.sin(t))) ** -.55
        return (rx * r * math.cos(t) * k * s, ry * r * math.sin(t) * k * s, h * math.sin(q) * (1 - sag * .25 * abs(math.sin(ribs * t / 2)) * math.cos(q)))
    return f
p.sheet(dome(1.25, 1.35, 1.32, 4, .16), 32, 9, 'ponyva'); p.sheet(lambda u, v: ((u - .5) * .95 * (1 - v * .55), -1.36 + v * .48, .04 + v * .93), 4, 4, 'ponyvavil')
for a in (PI / 4, 3 * PI / 4): p.tube([(1.3 * math.cos(a) * math.cos(t) * 1.17, 1.4 * math.sin(a) * math.cos(t) * 1.17, 1.36 * math.sin(t)) for t in np.linspace(0, PI, 15)], .012, 'fekete', 4)
# alagútsátor előtérrel
p = P('alagut', 256)
def tun(u, v):
    y = -2.6 + 5.2 * v; e = math.sin(PI * min(max((v + .04) / .3, 0), 1) / 2) * math.sin(PI * min((1.04 - v) / .22, 1) / 2); s = 1 - .05 * abs(math.sin(3 * PI * v)); t = PI * u
    return (-1.45 * math.cos(t) * (.55 + .45 * e) * s, y, max(0, 1.95 * math.sin(t) ** .8 * (.32 + .68 * e) * s))
p.sheet(tun, 16, 20, 'ponyva', flip=True); p.box((0, -2.55, .75), (1.2, .06, 1.3), 'ponyvavil', rot=(-.25, 0, 0))
for v in (.27, .55, .82): p.tube([Vector(tun(u, v)) * 1.006 for u in np.linspace(0, 1, 13)], .015, 'fekete', 4)
# összecsukható pavilon asztallal, székekkel
def cloth(w, d, z0, z1, val=.28):
    def f(u, v): # négyoldalú, homorú ívű tető
        x, y = (u - .5) * 2, (v - .5) * 2; r = max(abs(x), abs(y)); return (x * w / 2, y * d / 2, z0 + (z1 - z0) * (1 - r) ** 1.18 + .02 * math.sin(9 * x) * r)
    return f
def valance(p, w, d, z, h, m, n=10):
    for a, (l, o) in enumerate(((w, d), (d, w), (w, d), (d, w))): p.sheet(lambda u, v: ((u - .5) * l, -o / 2 - .015 * math.sin(u * 40) * (1 - v) - .01, z - h * (1 - v) + (.03 * abs(math.sin(u * n * PI)) if v < .01 else 0)), 20, 1, m, M=Matrix.Rotation(a * PI / 2, 4, 'Z'), two=False)
p = P('pavilon', 256); p.sheet(cloth(3, 3, 2.2, 3.05), 12, 12, 'ponyva'); p.sheet(lambda u, v: tuple(Vector(cloth(3, 3, 2.17, 3.02)(u, v))), 6, 6, 'ponyvavil', flip=True); valance(p, 3, 3, 2.2, .26, 'ponyva')
for x in (-1.43, 1.43):
    for y in (-1.43, 1.43): p.box((x, y, 1.1), (.05, .05, 2.2), 'fem')
p.box((0, .2, .72), (1.7, .75, .05), 'feher', bev=.01)
for x in (-.7, .7): p.box((x, .2, .36), (.05, .6, .7), 'fem')
for x, y in ((-.6, -.65), (.35, -.7), (.1, 1.05), (-.7, .95)): p.box((x, y, .43), (.46, .44, .04), 'csik'); p.box((x, y + (.22 if y > 0 else -.22), .68), (.46, .04, .42), 'csik'); [p.tube([(x + a, y + b, 0), (x + a * .9, y + b * .9, .43)], .013, 'fem', 4) for a in (-.2, .2) for b in (-.19, .19)]
p.box((.95, .95, .2), (.5, .36, .38), 'piros', bev=.03)
# hegyes tetejű vendégsátor (pagoda)
p = P('pagoda', 256); W = 5
def pag(u, v): x, y = (u - .5) * 2, (v - .5) * 2; r = max(abs(x), abs(y)); return (x * W / 2, y * W / 2, 2.55 + 2.7 * (1 - r) ** 2.1 + .55 * (1 - r))
p.sheet(pag, 20, 20, 'ponyva'); valance(p, W, W, 2.55, .32, 'ponyva', 12); p.lathe([(.05, 5.6), (.10, 5.75), (.03, 6.2), (.001, 6.25)], 'fem', 8)
for x in (-1, 1):
    for y in (-1, 1): p.box((x * 2.45, y * 2.45, 1.27), (.1, .1, 2.55), 'fem')
for a in (1, 2, 3):
    M = Matrix.Rotation(a * PI / 2, 4, 'Z'); p.sheet(lambda u, v: ((u - .5) * 4.8, -2.44 - .035 * math.sin(u * 52) , 2.5 * v), 26, 1, 'ponyvavil', M=M)
    p.box((0, -2.5, 1.45), (2.6, .02, 1.2), 'ablak', M=M)
p.box((0, .8, .55), (3.4, .7, 1.1), 'fa', bev=.02); p.box((0, .8, 1.13), (3.6, .85, .05), 'feher')
# lakókocsi
def side_windows(p, x, ws, m='ablak'):
    for y, z, l, h in ws:
        for s in (-1, 1): p.box((s * x, y, z), (.05, l, h), m, bev=.015); p.box((s * (x - .012), y, z), (.05, l + .09, h + .09), 'fekete', bev=.012)
p = P('lakokocsi', 384)
p.loft([(-2.75, .95, 2.05, .85, .97), (-2.68, .62, 2.35, 1.05, .97), (-2.35, .48, 2.55, 1.12, .97), (-1, .45, 2.62, 1.13, .97), (1.9, .45, 2.62, 1.13, .97), (2.5, .48, 2.52, 1.12, .97), (2.68, .6, 2.3, 1.05, .97), (2.74, .9, 2.0, .9, .97)], 'feher', 28, p=9)
for s in (-1, 1): p.box((s * 1.135, 0, .98), (.012, 4.9, .16), 'csik'); p.box((s * 1.135, -.1, .78), (.012, 4.7, .05), 'csik'); p.wheel(s * .98, .25, .33, .2); p.box((s * 1.10, .25, .62), (.1, 1.0, .1), 'szurke', bev=.03); p.box((s * .7, 2.76, .85), (.28, .05, .16), 'hatso')
side_windows(p, 1.12, [(-1.75, 1.75, 1.0, .62), (1.55, 1.75, 1.1, .62)]); p.box((0, -2.70, 1.8), (1.5, .08, .55), 'ablak', rot=(.22, 0, 0), bev=.02); p.box((0, 2.73, 1.75), (1.3, .06, .6), 'ablak', bev=.02)
p.box((1.13, .05, 1.38), (.05, .62, 1.75), 'fem', bev=.012); p.box((1.15, .05, 1.8), (.05, .4, .5), 'ablak'); p.tube([(-.5, -2.7, .52), (0, -3.7, .5)], .04, 'szurke', 6); p.tube([(.5, -2.7, .52), (0, -3.7, .5)], .04, 'szurke', 6); p.tube([(0, -3.65, 0), (0, -3.65, .55)], .03, 'szurke', 6)
p.box((0, .3, 2.68), (.7, .7, .12), 'szurke', bev=.03); p.box((0, -1.4, 2.66), (.5, .5, .1), 'szurke', bev=.03)
p.sheet(lambda u, v: (1.13 + 2.4 * v, (u - .5) * 4.2, 2.45 - .38 * v - .06 * math.sin(PI * v) + .01 * math.sin(u * 30)), 10, 5, 'ponyva', two=True)
for y in (-2.05, 2.05): p.tube([(3.5, y, 0), (3.5, y, 2.07)], .02, 'fem', 5)
# lakóautó
p = P('lakoauto', 384)
p.loft([(-1.55, .48, 2.95, 1.12, .96), (-1.45, .42, 3.02, 1.15, .96), (3.3, .42, 3.0, 1.15, .96), (3.45, .5, 2.9, 1.1, .96)], 'feher', 28, p=10)
p.loft([(-2.35, 2.05, 2.55, .8, .95), (-2.2, 1.95, 2.85, 1.05, .95), (-1.4, 1.95, 3.0, 1.14, .96)], 'feher', 24, p=7)
p.loft([(-3.62, .45, .85, .8, .95), (-3.5, .38, 1.08, .95, .95), (-2.75, .36, 1.28, 1.0, .95), (-1.5, .36, 1.34, 1.02, .95)], 'feher', 24, p=6); p.loft([(-2.85, 1.2, 1.3, .92, .9), (-2.05, 1.2, 2.02, .96, .88), (-1.5, 1.2, 2.06, 1.0, .88)], 'uveg', 20, p=7)
p.box((0, -3.64, .72), (1.0, .06, .22), 'fekete', bev=.02)
for s in (-1, 1): p.box((s * .74, -3.55, .82), (.3, .12, .2), 'lampa', bev=.03); p.wheel(s * .9, -2.75, .36, .24); p.wheel(s * .98, 2.0, .36, .24); p.box((s * 1.155, 1, 1.15), (.012, 4.7, .3), 'csik', rot=(.03, 0, 0)); p.box((s * 1.155, 1, 1.5), (.012, 4.7, .06), 'csik'); p.box((s * 1.2, -2.35, 1.5), (.14, .1, .3), 'fekete', bev=.03); p.box((s * .85, 3.47, .95), (.2, .05, .45), 'hatso')
side_windows(p, 1.15, [(-.5, 2.0, 1.1, .6), (2.4, 2.0, .9, .6)]); p.box((1.155, 1.0, 1.5), (.05, .68, 1.85), 'fem', bev=.012); p.box((0, 3.45, 2.1), (1.3, .06, .55), 'ablak', bev=.02); p.box((0, .8, 3.06), (.75, .75, .14), 'szurke', bev=.03); p.box((-.3, 2.3, 3.06), (1.0, 1.6, .05), 'uveg'); p.box((1.2, .7, 2.85), (.16, 3.6, .16), 'fem', bev=.04)
# parkoló autók
def car(name, L, w, h, bonnet, cab, tail, belt, wr, px=256):
    p = P(name, px); a, b = -L / 2, L / 2; c0, c1 = cab; g = .22
    p.loft([(a, .42, belt - .32, w * .80, .96), (a + .10, .30, belt - .22, w * .92, .96), (a + .45, g, belt - .12, w * .99, .95), (c0, g, belt, w, .95), (0, g - .02, belt + .02, w, .95), (c1 - .1, g, belt + .03, w, .95), (b - .3, .26, belt + tail, w * .97, .95), (b - .08, .34, belt + tail - .1, w * .90, .95), (b, .46, belt + tail - .22, w * .82, .95)], 'lakk', 24, p=5)
    top = [(c0 + .02, belt - .04, belt + .02, w * .86, .95), (c0 + .78, belt - .04, h - .05, w * .87, .80), (c0 + 1.15, belt - .04, h, w * .88, .78), ((c0 + c1) / 2 + .3, belt - .04, h, w * .88, .78), (c1 - (.55 if tail < .04 else .12), belt - .04, h - .05, w * .87, .79), (c1 + (.32 if tail < .04 else .10), belt - .04, belt + .1, w * .84, .9)]
    p.loft(top, 'uveg', 24, p=6, pick=lambda f: 'lakk' if f.normal.z > .86 and f.calc_center_median().z > h - .16 else None)
    for s in (-1, 1):
        for y in (c0 + 1.28, c1 - .85): p.box((s * w * .80, y, belt + (h - belt) * .42), (.03, .08, (h - belt) * .72), 'fekete', rot=(0, -s * .31, 0))
        for y in (a + .82, b - .78): p.wheel(s * (w - .075), y, wr, .21); p.lathe([(wr * 1.17, -.02), (wr * 1.17, .02), (.01, .02)], 'fekete', 18, Matrix.Translation((s * (w - .028), y, wr + .02)) @ Matrix.Rotation(s * PI / 2, 4, 'Y'))
        p.box((s * w * .72, a + .10, belt - .30), (.36, .16, .13), 'lampa', rot=(0, 0, s * .32), bev=.03); p.box((s * w * .74, b - .07, belt + tail - .22), (.32, .12, .16), 'hatso', rot=(0, 0, -s * .25), bev=.03); p.box((s * (w + .07), c0 + .62, belt + .08), (.17, .11, .12), 'lakk', bev=.03)
        for y in ((c0 + c1) / 2 - .42, (c0 + c1) / 2 + .55): p.box((s * (w - .004), y, belt - .14), (.02, .16, .03), 'fekete')
    p.box((0, a + .02, .52), (w * .95, .08, .17), 'fekete', bev=.03); p.box((0, a - .005, .46), (.5, .03, .11), 'feher'); p.box((0, b + .005, .58), (.5, .03, .11), 'feher'); p.box((0, 0, .24), (w * 1.75, L * .8, .1), 'fekete')
car('auto1', 4.05, .87, 1.46, 0, (-.98, 1.72), 0, .92, .315); car('auto2', 4.65, .90, 1.47, 0, (-1.05, 2.12), .05, .92, .325); car('auto3', 4.6, .93, 1.72, 0, (-1.02, 2.0), .07, 1.06, .37)
# kisbusz / büfékocsi
p = P('bufe', 256); p.loft([(-2.55, .45, 1.1, .85, .95), (-2.45, .35, 1.25, .95, .95), (-2.0, .32, 1.35, 1, .95), (-1.45, .32, 2.75, 1.05, .93), (2.4, .32, 2.8, 1.05, .95), (2.5, .4, 2.7, 1.0, .95)], 'lakk', 24, p=8); p.box((0, -1.86, 1.88), (1.7, .06, .95), 'uveg', rot=(-.33, 0, 0)); p.box((1.06, .55, 1.7), (.06, 2.3, 1.0), 'ablak'); p.box((1.35, .55, 1.16), (.5, 2.4, .05), 'fem'); p.sheet(lambda u, v: (1.05 + 1.2 * v, .55 + (u - .5) * 2.6, 2.3 + .35 * v), 8, 1, 'csik', two=True)
for s in (-1, 1): p.wheel(s * .92, -1.7, .34, .22); p.wheel(s * .92, 1.6, .34, .22); p.box((s * .7, -2.5, .85), (.3, .1, .2), 'lampa', bev=.03)
# gumiabroncs és hevederes gumifal (2 m)
p = P('gumi', 128); r = .33
for h in range(3): p.lathe([(.18, .01), (.26, 0), (.315, .025), (r, .06), (r, .085), (r - .012, .09), (r - .012, .10), (r, .105), (r, .14), (.315, .175), (.26, .2), (.18, .19), (.17, .10), (.18, .01)], 'gumi', 18, Matrix.Translation((R.uniform(-.02, .02), R.uniform(-.02, .02), h * .2)))
p = P('gumifal', 384)
for x in range(3):
    for y in range(2):
        for h in range(5 if y else 5): p.lathe([(.18, .01), (.30, .005), (r, .06), (r, .14), (.30, .195)], 'gumi', 8, Matrix.Translation(((x - 1) * .667 + R.uniform(-.012, .012), (y - .5) * .62 + R.uniform(-.012, .012), h * .2)))
p.sheet(lambda u, v: ((u - .5) * 2.0, -.66 + .022 * abs(math.sin(u * 3 * PI)), .10 + .80 * v), 12, 1, 'csik')
for z in (.22, .78): p.sheet(lambda u, v: ((u - .5) * 2.0, -.672 + .022 * abs(math.sin(u * 3 * PI)), z + .03 * v), 12, 1, 'fekete')
# pályabírói állás
p = P('biroi', 320); H = 1.5
for x in (-1.3, 1.3):
    for y in (-1, 1): p.box((x, y, H / 2 + .9), (.09, .09, H + 1.8), 'fem')
for x in (-1.3, 1.3): p.tube([(x, -1, .1), (x, 1, H)], .03, 'fem', 5)
p.box((0, 0, H), (2.9, 2.3, .1), 'fa'); p.box((0, 0, H + 2.42), (3.3, 2.8, .1), 'hullam', rot=(.07, 0, 0)); p.box((0, .97, H + 1.1), (2.6, .05, 2.1), 'narancs')
for x in (-1.28, 1.28): p.box((x, .1, H + .55), (.05, 1.8, 1.0), 'narancs')
p.box((0, -1.02, H + .5), (2.6, .04, .75), 'csik')
for z in (.95, 1.05): p.tube([(-1.3, -1.03, H + z), (1.3, -1.03, H + z)], .022, 'fem', 5)
for i in range(6): p.box((1.75 + i * .24, .3, H - .12 - i * .25), (.28, .9, .04), 'fem')
p.tube([(1.45, -.15, H + 1), (3.1, -.15, .95)], .02, 'fem', 5); p.tube([(3.1, -.15, 0), (3.1, -.15, .95)], .02, 'fem', 5); p.box((-1.0, -1.15, H + 1.7), (.55, .08, .9), 'fekete'); p.box((-1.0, -1.2, H + 1.7), (.45, .03, .8), 'lampa')
# rácsos reflektortorony
p = P('reflektor', 320); H = 24; b0, b1 = 1.1, .55
def leg(i, z): k = b0 + (b1 - b0) * z / H; return Vector((k * (-1, 1, 1, -1)[i % 4] / 2, k * (-1, -1, 1, 1)[i % 4] / 2, z))
for i in range(4):
    p.tube([leg(i, 0), leg(i, H)], .055, 'acel', 6)
    for k in range(14): z = k * H / 14; p.tube([leg(i, z), leg(i + 1, z + H / 14)], .022, 'acel', 4); p.tube([leg(i, z), leg(i + 1, z)], .022, 'acel', 4)
p.box((0, 0, .15), (1.9, 1.9, .3), 'beton'); p.box((0, 0, H - .2), (4.6, 1.2, .08), 'acel')
for r_ in range(3): p.box((0, -.55, H + .35 + r_ * .85), (4.8, .07, .07), 'acel'); [(p.box((-2 + c * .8, -.68, H + .35 + r_ * .85), (.66, .2, .56), 'fekete', rot=(.38, 0, 0), bev=.04), p.box((-2 + c * .8, -.79, H + .31 + r_ * .85), (.58, .02, .48), 'lampa', rot=(.38, 0, 0))) for c in range(6)]
for x in (-2.35, 0, 2.35): p.box((x, -.5, H + 1.1), (.07, .07, 2.4), 'acel')
# lámpaoszlop, kerti asztal, WC, aggregátor, konténer, zászlórúd, szalmabála
p = P('lampaoszlop', 160); p.tube([(0, 0, 0), (0, 0, 1.0)], .12, 'fekete', 10); p.tube([(0, 0, 1), (0, 0, 8.2)], .075, 'fekete', 10, r2=.05); p.tube([(0, 0, 8.2), (0, -.35, 8.75), (0, -1.0, 8.95), (0, -1.7, 8.95)], .04, 'fekete', 8); p.box((0, -1.95, 8.93), (.3, .85, .09), 'fekete', bev=.03, taper=.85); p.box((0, -1.98, 8.875), (.22, .6, .02), 'lampa')
p = P('pad', 160); p.box((0, 0, .75), (1.8, .75, .05), 'fa', bev=.01)
for s in (-1, 1): p.box((0, s * .72, .44), (1.8, .28, .05), 'fa', bev=.01); [p.tube([(x, s * .75, 0), (x, s * .2, .74)], .035, 'fa', 5) for x in (-.65, .65)]
for x in (-.65, .65): p.box((x, 0, .42), (.07, 1.6, .08), 'fa')
p = P('wc', 160); p.box((0, 0, 1.12), (1.1, 1.1, 2.1), 'lakk', bev=.05); p.lathe([(.62, 2.15), (.55, 2.3), (.25, 2.42), (.001, 2.43)], 'feher', 4, a0=PI / 4, smooth=False); p.box((0, -.56, 1.08), (.75, .03, 1.85), 'feher', bev=.01); p.box((.25, -.58, 1.1), (.08, .03, .12), 'fekete')
p = P('kontener', 256); p.box((0, 0, 1.35), (2.44, 6.06, 2.45), 'kontener'); p.box((0, 0, .1), (2.44, 6.06, .16), 'fekete')
for x in (-1.2, 1.2):
    for y in (-3, 3): p.box((x, y, 1.32), (.14, .14, 2.6), 'csik')
for y in (-3, 3): p.box((0, y, 2.55), (2.44, .14, .14), 'csik')
p = P('szalma', 128); p.lathe([(.001, -.6), (.6, -.6), (.68, -.52), (.68, .52), (.6, .6), (.001, .6)], 'szalma', 20, Matrix.Translation((0, 0, .66)) @ Matrix.Rotation(PI / 2, 4, 'Y'))
p = P('hangszoro', 96); p.tube([(0, 0, 0), (0, 0, 5)], .05, 'fem', 6); [p.lathe([(.05, 0), (.08, .15), (.24, .42)], 'szurke', 10, Matrix.Translation((0, 0, 4.7)) @ Matrix.Rotation(a, 4, 'Z') @ Matrix.Rotation(PI / 2 + .15, 4, 'X')) for a in (.5, 2.6)]
p = P('betonfal', 192); p.sheet(lambda u, v: ((u - .5) * 4, *[(-.30, 0), (-.30, .08), (-.17, .34), (-.10, 1.0), (.10, 1.0), (.17, .34), (.30, .08), (.30, 0)][round(v * 7)]), 1, 7, 'beton', smooth=False)
o = finish(sys.argv[1], 2048)
if len(sys.argv) > 2: preview(o, sys.argv[2])
