"""Crops the supplied artwork in brand/ into web sizes in src/img/.
Nothing is redrawn: products are cut out of the lineup pictures (cutouts.py), the rest is cropped and resized.
Run: python3 tools/images.py   (needs Pillow, opencv-python-headless)"""
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from PIL import Image, ImageDraw
from cutouts import lineup, products
R = Path(__file__).resolve().parent.parent
B, OUT = R / 'brand', R / 'src/img'
CREAM = (0xF6, 0xE4, 0xD6)
L = Image.LANCZOS
POOL = ThreadPoolExecutor()
JOBS = []

def save(im, name, widths, **kw):
    for w in widths:
        r = im.resize((w, round(im.height * w / im.width)), L) if w != im.width else im
        JOBS.append(POOL.submit(r.save, OUT / f'{name}-{w}.webp', method=4, **kw))

def sun(im, cx, cy, rad, out, size):
    c = im.crop((cx - rad, cy - rad, cx + rad, cy + rad)).resize((size, size), L).convert('RGBA')
    m = Image.new('L', (size * 4,) * 2)
    ImageDraw.Draw(m).ellipse((8, 8, size * 4 - 9, size * 4 - 9), fill=255)
    c.putalpha(m.resize((size, size), L))
    c.save(OUT / f'{out}.webp', lossless=True, method=6)

poster = Image.open(B / '01 Phoenix to the Pacific.png').convert('RGB')
sun(poster, 3432, 352, 231, 'sun-pizza', 462)
save(poster.crop((0, 0, 3840, 2150)), 'pizza-poster', (960, 1920), quality=90)
# the photographed products
for pid, im in products().items():
    save(im, pid, (880,), quality=88)
save(lineup(), 'lineup', (900, 1800), quality=86)

shirts = {'dry-heat': '06 Shirt - Its a dry heat', 'preheat': '07 Shirt - Preheat to Phoenix', '110-out': '08 Shirt - 110 out 900 in',
    'knead-water': '09 Shirt - Knead water', 'thin-crust': '10 Shirt - Thin crust thick skin'}
for sid, f in shirts.items():
    im = Image.open(B / f'{f}.png').convert('RGB')
    save(im.crop((1610, 1190, 3040, 2240)), sid + '-back', (480, 1000), quality=86)
    save(im.crop((1610, 70, 3040, 1120)), sid + '-front', (480, 1000), quality=86)
    save(im.crop((0, 0, 1550, 1138 * 1550 // 1138 + 160)), sid + '-art', (480, 1000), quality=88)

for c in ('black', 'cream'):
    im = Image.open(B / f'Logo {c}.png')
    save(im, f'logo-{c}', (240,), lossless=True)
save(Image.open(B / 'Logo cream.png'), 'logo-cream', (480,), lossless=True)
# favicon: the cream logo on brand blue
ic = Image.new('RGB', (180, 180), (0x12, 0x30, 0x9A)); lg = Image.open(B / 'Logo cream.png').resize((148, 83), L)
ic.paste(lg, (16, 48), lg); ic.save(OUT / 'icon.png')
poster.crop((0, 60, 3840, 2076)).resize((1200, 630), L).save(OUT / 'share.png', optimize=True)
for j in JOBS:
    j.result()
