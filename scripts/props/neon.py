"""Neontáblák közös képe: 16 függőleges (128x768) és 20 fekvő (512x256) tábla. Használat: neon.py jp.ttf irott.ttf betu.ttf kos.webp ki.webp
Betűk: Noto Sans JP, Pacifico, Zen Dots (mind OFL). Csak saját nevek és köznevek."""
import sys, random
from PIL import Image, ImageDraw, ImageFont, ImageFilter, ImageChops
JP, PA, ZD, KOS, OUT = sys.argv[1:6]; K = 2; random.seed(4)
R, G, B, C, M, Y, O, W = (255, 46, 40), (60, 255, 140), (70, 120, 255), (50, 230, 255), (255, 60, 190), (255, 205, 60), (255, 130, 40), (255, 244, 225)
A = Image.new('RGB', (2048, 2048)); NEV = (255, 0, 0)
def glow(base, layer, col, w=(3, 9, 26), k=(1, .8, .75)):
    """layer: L maszk; fehéres mag, színes udvar; a csapatnév magja is tiszta #FF0000"""
    for r, a in zip(w[::-1], k[::-1]): base = ImageChops.add(base, Image.composite(Image.new('RGB', base.size, tuple(int(c * a) for c in col)), Image.new('RGB', base.size), layer.filter(ImageFilter.GaussianBlur(r * K))))
    core = col if col == NEV else tuple(int(c * .45 + 255 * .55) for c in col); return Image.composite(Image.new('RGB', base.size, core), base, layer)
def panel(w, h, bg):
    im = Image.new('RGB', (w * K, h * K), bg); d = ImageDraw.Draw(im); d.rectangle([0, 0, w * K - 1, h * K - 1], outline=(46, 48, 54), width=5 * K); return im
def fit(path, s, w, h):
    n = 400
    while True:
        f = ImageFont.truetype(path, n); b = f.getbbox(s)
        if (b[2] - b[0] <= w and b[3] - b[1] <= h) or n < 12: return f, b
        n = int(n * .94)
def mask(size): m = Image.new('L', size); return m, ImageDraw.Draw(m)
def vert(s, col, edge, lit=False, bg=(7, 7, 12)):
    w, h = 128, 768; im = panel(w, h, bg)
    if lit:   # belülről világító doboz sötét betűkkel
        im = Image.new('RGB', (w * K, h * K), tuple(int(c * .9) for c in col)); d = ImageDraw.Draw(im); d.rectangle([0, 0, w * K - 1, h * K - 1], outline=(30, 30, 34), width=7 * K)
    else:
        m, d = mask(im.size); d.rounded_rectangle([12 * K, 12 * K, (w - 12) * K, (h - 12) * K], 18 * K, outline=255, width=4 * K); im = glow(im, m, edge, (2, 7, 18))
    m, d = mask(im.size); n = len(s); step = (h - 60) / n; f, b = fit(JP if ord(s[0]) > 255 else ZD, max(s, key=lambda c: ImageFont.truetype(JP if ord(c) > 255 else ZD, 100).getlength(c)), 84 * K, min(step * (.86 if n < 9 else .68), 110) * K)
    for i, c in enumerate(s):
        if c == 'ー': t = Image.new('L', im.size); ImageDraw.Draw(t).text((w * K / 2, h * K / 2), c, 255, f, anchor='mm'); t = t.rotate(90).transpose(Image.FLIP_LEFT_RIGHT); m.paste(255, (0, int((30 + step * (i + .5) - h / 2) * K)), t); continue
        d.text((w * K / 2, (30 + step * (i + .5)) * K), c, 255, f, anchor='mm')
    im = Image.composite(Image.new('RGB', im.size, edge), im, m) if lit else glow(im, m, col); return im.resize((w, h), Image.LANCZOS)
def horiz(s, col, edge, font=ZD, sub='', lit=False, bg=(7, 7, 12), pic=None):
    w, h = 512, 256; im = panel(w, h, bg)
    if lit: im = Image.new('RGB', (w * K, h * K), tuple(int(c * .92) for c in col)); d = ImageDraw.Draw(im); d.rectangle([0, 0, w * K - 1, h * K - 1], outline=(30, 30, 34), width=9 * K)
    else:
        m, d = mask(im.size); d.rounded_rectangle([16 * K, 16 * K, (w - 16) * K, (h - 16) * K], 26 * K, outline=255, width=5 * K); im = glow(im, m, edge, (2, 8, 22))
        if sub == '*':
            for x in range(26, w - 20, 22):
                for y in (30, h - 30): m, d = mask(im.size); d.ellipse([(x - 4) * K, (y - 4) * K, (x + 4) * K, (y + 4) * K], fill=255); im = glow(im, m, Y, (1, 4, 8))
    x0 = 0
    if pic: p = Image.open(pic).convert('RGBA'); p.thumbnail((210 * K, 210 * K)); q = Image.new('RGBA', im.size); q.paste(p, (22 * K, (h * K - p.height) // 2)); im = Image.alpha_composite(im.convert('RGBA'), q).convert('RGB'); im = ImageChops.add(im, q.convert('RGB').filter(ImageFilter.GaussianBlur(8 * K))); x0 = 200
    L = s.split('|'); m, d = mask(im.size); hh = (h - 70) / len(L)
    for i, t in enumerate(L):
        f, b = fit(font, t, (w - 70 - x0) * K, hh * .8 * K); d.text(((w + x0) * K / 2 - (b[0] + b[2]) / 2, (35 + hh * (i + .5)) * K - (b[1] + b[3]) / 2), t, 255, f)
    im = Image.composite(Image.new('RGB', im.size, edge), im, m) if lit else glow(im, m, col); return im.resize((w, h), Image.LANCZOS)
V = [('ラーメン', R, Y), ('居酒屋', O, R), ('カラオケ', M, C), ('寿司', W, R), ('ホテル', C, M), ('夜市', Y, G), ('東京', G, C), ('喫茶店', R, W, 1),
     ('HOTEL', C, B), ('CASINO', Y, R), ('CLUB27', M, C), ('BAR', R, O), ('VELTRA', O, Y), ('APEX', W, R), ('MIRAGE', M, B), ('HENRISLABS', NEV, W)]
for i, v in enumerate(V): A.paste(vert(*v), (i * 128, 0))
H = [('HENRISLABS', NEV, W), ('VELTRA', O, Y), ('JACKPOT', Y, R, ZD, '*'), ('Night Club', M, C, PA), ('拉麺市場', R, Y, JP), ('APEX|RACING', W, R), ('Casino Royal', Y, M, PA, '*'), ('OPEN 24', G, C),
     ('MIRAGE', C, M), ('Lounge', B, C, PA), ('薬局', W, (20, 120, 60), JP, '', 1), ('NORDWALD', C, B), ('Diner', R, W, PA), ('新麺龍', Y, R, JP), ('PIT STOP|BURGER', O, R, ZD), ('ALPENRING', W, G),
     ('Paradise', M, Y, PA), ('RAM|SPIRIT', R, W, ZD), ('ゲーム', C, M, JP), ('LAGUNA|BEACH', C, O, ZD)]
for i, v in enumerate(H): A.paste(horiz(*v), (i % 4 * 512, 768 + i // 4 * 256))
A.save(OUT, quality=88, method=6)
