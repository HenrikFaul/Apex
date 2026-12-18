#!/usr/bin/env python3
"""APEX Motorsport app-ikonok generálása Vale referencia-képéből.

Forrás: workspace/user/files/1000098630_0_oaty.jpg (zöld GT3 autó aranyórában).
A zöld autó köré vágunk négyzetes részletet, sötét alsó sávval és APEX
felirattal, majd minden mipmap-sűrűségre kiírjuk a hagyományos és a kerek
(round) ikont.
"""
import os
from PIL import Image, ImageDraw, ImageFont

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.expanduser("~/workspace/user/files/1000098630_0_oaty.jpg")

# sűrűség -> ikonméret px (48dp alap)
DENSITIES = {
    "mdpi": 48,
    "hdpi": 72,
    "xhdpi": 96,
    "xxhdpi": 144,
    "xxxhdpi": 192,
}


def load_font(size):
    for path in (
        "/usr/share/fonts/truetype/dejavu/DejaVuSans-BoldOblique.ttf",
        "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf",
    ):
        if os.path.exists(path):
            return ImageFont.truetype(path, size)
    return ImageFont.load_default()


def make_master():
    img = Image.open(SRC).convert("RGB")
    w, h = img.size
    # Négyzetes vágás a zöld GT3 autóra (bal-közép rész).
    side = int(h * 0.92)
    left = int(w * 0.02)
    top = int(h * 0.06)
    crop = img.crop((left, top, left + side, top + side)).resize(
        (1024, 1024), Image.LANCZOS
    )
    # Sötét alsó sáv + APEX felirat.
    overlay = Image.new("RGBA", (1024, 1024), (0, 0, 0, 0))
    d = ImageDraw.Draw(overlay)
    for y in range(1024):
        if y > 760:
            alpha = int(215 * (y - 760) / 264)
            d.line([(0, y), (1024, y)], fill=(5, 7, 10, alpha))
    d.rectangle([0, 1006, 1024, 1024], fill=(255, 59, 31, 255))
    base = Image.alpha_composite(crop.convert("RGBA"), overlay)
    d = ImageDraw.Draw(base)
    font = load_font(150)
    text = "APEX"
    bbox = d.textbbox((0, 0), text, font=font)
    tw = bbox[2] - bbox[0]
    d.text(((1024 - tw) / 2 - bbox[0], 828), text, font=font, fill=(255, 255, 255, 255))
    return base


def round_mask(size):
    mask = Image.new("L", (size * 4, size * 4), 0)
    d = ImageDraw.Draw(mask)
    d.ellipse([0, 0, size * 4, size * 4], fill=255)
    return mask.resize((size, size), Image.LANCZOS)


def main():
    master = make_master()
    master.save(os.path.join(ROOT, "tools", "icon_master_1024.png"))
    for density, size in DENSITIES.items():
        outdir = os.path.join(ROOT, "res", f"mipmap-{density}")
        os.makedirs(outdir, exist_ok=True)
        icon = master.resize((size, size), Image.LANCZOS)
        icon.save(os.path.join(outdir, "ic_launcher.png"))
        rounded = icon.copy()
        rounded.putalpha(round_mask(size))
        rounded.save(os.path.join(outdir, "ic_launcher_round.png"))
        print(f"mipmap-{density}: {size}x{size}")
    print("Ikonok kész.")


if __name__ == "__main__":
    main()
