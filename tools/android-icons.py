#!/usr/bin/env python3
"""Makes the Android launcher icons and splash backgrounds from www/icon-512.png into android-res/ (committed, so CI needs no image tools).
Run again only when the icon changes:  python3 tools/android-icons.py
Adaptive icon = dark background colour (sampled from the icon) + the glyph kept inside the safe zone; legacy icons = the full icon, square and round."""
import os, sys
from PIL import Image, ImageDraw
src = Image.open('www/icon-512.png').convert('RGBA')
bg = src.getpixel((30, 30))[:3]
out = 'android-res'
RES = 'res'
def sv(im, path):
    os.makedirs(os.path.dirname(path), exist_ok=True); im.save(path, optimize=False)
dens = {'mdpi': 1, 'hdpi': 1.5, 'xhdpi': 2, 'xxhdpi': 3, 'xxxhdpi': 4}
inner = src.crop((60, 60, 452, 452))
for d, k in dens.items():
    fg = round(108 * k); legacy = round(48 * k)
    canvas = Image.new('RGBA', (fg, fg), (0, 0, 0, 0))
    g = inner.resize((round(fg * .76), round(fg * .76)), Image.LANCZOS)
    canvas.paste(g, ((fg - g.width) // 2, (fg - g.height) // 2), g)
    sv(canvas, f'{out}/{RES}/mipmap-{d}/ic_launcher_foreground.png')
    sq = src.resize((legacy, legacy), Image.LANCZOS)
    mask = Image.new('L', (legacy * 4, legacy * 4), 0)
    ImageDraw.Draw(mask).rounded_rectangle((0, 0, legacy * 4 - 1, legacy * 4 - 1), radius=legacy * 4 // 6, fill=255)
    sq.putalpha(mask.resize((legacy, legacy), Image.LANCZOS)); sv(sq, f'{out}/{RES}/mipmap-{d}/ic_launcher.png')
    rd = src.resize((legacy, legacy), Image.LANCZOS)
    m2 = Image.new('L', (legacy * 4, legacy * 4), 0); ImageDraw.Draw(m2).ellipse((0, 0, legacy * 4 - 1, legacy * 4 - 1), fill=255)
    rd.putalpha(m2.resize((legacy, legacy), Image.LANCZOS)); sv(rd, f'{out}/{RES}/mipmap-{d}/ic_launcher_round.png')
hexbg = '#%02X%02X%02X' % bg
os.makedirs(f'{out}/{RES}/values', exist_ok=True)
open(f'{out}/{RES}/values/ic_launcher_background.xml', 'w').write(f'<?xml version="1.0" encoding="utf-8"?>\n<resources>\n    <color name="ic_launcher_background">{hexbg}</color>\n</resources>\n')
for d, (w, h) in {'drawable': (480, 320), 'drawable-land-hdpi': (800, 480), 'drawable-land-mdpi': (480, 320), 'drawable-land-xhdpi': (1280, 720),
                  'drawable-land-xxhdpi': (1600, 960), 'drawable-land-xxxhdpi': (1920, 1280), 'drawable-port-hdpi': (480, 800), 'drawable-port-mdpi': (320, 480),
                  'drawable-port-xhdpi': (720, 1280), 'drawable-port-xxhdpi': (960, 1600), 'drawable-port-xxxhdpi': (1280, 1920)}.items():
    im = Image.new('RGB', (w, h), bg); s = round(min(w, h) * .3); g = inner.resize((s, s), Image.LANCZOS)
    im.paste(g, ((w - s) // 2, (h - s) // 2), g); sv(im, f'{out}/{RES}/{d}/splash.png')
print('icons ready, background', hexbg)
