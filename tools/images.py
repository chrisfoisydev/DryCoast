"""Crops the supplied artwork in brand/ into web sizes in src/img/.
One label change: the all-purpose flour says ALL (see relabel.py). Otherwise only cropped, resized, and (flour bags) the neighbouring
bag masked out with the sheet's own flat background colour.
Run: python3 tools/images.py   (needs Pillow, fonttools, brotli, shapely)"""
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from PIL import Image, ImageDraw
from relabel import relabel_sheet, relabel_shop, write_svg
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

sheet = relabel_sheet(Image.open(B / '02 All eight products.png').convert('RGB'))  # DOUGH -> ALL
write_svg()
FL = dict(lossless=True, quality=100)

# id: (body left, body right, top, bottom) on the sheet
packs = {
    '00': (144, 735), 'bread': (824, 1415), 'all-purpose': (1504, 2095),
    'olive-oil': (196, 687), 'desert-lemon': (876, 1367), 'desert-heat': (1556, 2047), 'coastal-herb': (2236, 2727),
    'salt': (2956, 3585)}
words = {'00': (208, 428, 728, 900), 'bread': (890, 428, 1408, 900), 'all-purpose': (1570, 428, 2088, 900),
    'olive-oil': (212, 1506, 676, 1916), 'desert-lemon': (892, 1506, 1356, 1916), 'desert-heat': (1572, 1506, 2036, 1916),
    'coastal-herb': (2252, 1506, 2716, 1916), 'salt': (3190, 1636, 3572, 1938)}
suns = {'00': (617, 337), 'bread': (1297, 337), 'all-purpose': (1977, 337), 'olive-oil': (588, 1422), 'desert-lemon': (1268, 1422),
    'desert-heat': (1949, 1422), 'coastal-herb': (2629, 1422), 'salt': (3076, 1843)}

for pid, (l, r) in packs.items():
    flour = r - l == 591
    top, bot = (80, 1092) if flour else (1125, 2152)
    x0 = l - (400 - (r - l) // 2)
    im = Image.new('RGB', (880, 1060), CREAM)
    src = sheet.copy()
    d = ImageDraw.Draw(src)
    if flour:  # mask the neighbours
        d.polygon([(r + 3, 0), (r + 200, 0), (r + 200, 1100), (r + 147, 1086), (r + 3, 1014)], fill=CREAM)
        d.polygon([(l - 200, 0), (l - 2, 0), (l - 2, 1028), (l + 140, 1087), (l - 200, 1087)], fill=CREAM)
    a, b = max(0, x0), min(sheet.width, x0 + 880)
    if not flour and pid != 'salt':
        a, b = l - 20, r + 160
    if pid == 'salt': a = l - 20
    im.paste(src.crop((a, top, b, bot)), (a - x0, 1060 - (bot - top) - 10))
    save(im, pid, (880,), **FL)  # native size: flat art compresses best unscaled
    w = sheet.crop(words[pid])
    save(w, 'word-' + pid, (w.width,), **FL)

def sun(im, cx, cy, rad, out, size):
    c = im.crop((cx - rad, cy - rad, cx + rad, cy + rad)).resize((size, size), L).convert('RGBA')
    m = Image.new('L', (size * 4,) * 2)
    ImageDraw.Draw(m).ellipse((8, 8, size * 4 - 9, size * 4 - 9), fill=255)
    c.putalpha(m.resize((size, size), L))
    c.save(OUT / f'{out}.webp', lossless=True, method=6)

poster = Image.open(B / '01 Phoenix to the Pacific.png').convert('RGB')
sun(poster, 3432, 352, 231, 'sun-pizza', 462)
save(poster.crop((0, 0, 3840, 2150)), 'pizza-poster', (960, 1920), quality=90)
save(relabel_shop(Image.open(B / '04 The shop.png').convert('RGB'), sheet), 'the-shop', (900, 1800), quality=84)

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
