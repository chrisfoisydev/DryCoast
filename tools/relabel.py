"""The all-purpose flour says ALL instead of DOUGH.
Same typeface, stretch, colours and horizon as the supplied label. The Joshua
tree is traced from it (joshua-tree.json) and moved to suit three letters. brand/ originals stay untouched."""
import json
from pathlib import Path
from PIL import Image, ImageDraw
from shapely.geometry import Polygon
from shapely.affinity import affine_transform
from shapely.ops import unary_union
from words import outline, place, ripples, d

R = Path(__file__).resolve().parent.parent
RED, CREAM = '#D43714', '#F6E4D6'
BANDS = ['#FDD00A', '#FFB02E', '#FF8F6B', '#FFA9B8']
X, Y, W, H = 1570, 428, 518, 472          # label area on the product sheet
HORIZON = 329
TREES = [(52, .54), (296, 1), (456, .54)]  # x, scale: the label's own two tree sizes
# (left, top, scale) of the product sheet laid over each all-purpose bag in the shop picture
SHOP = [(69.33, 949.91, .1833), (2341.54, 343.88, .1833), (2449.67, 343.91, .1833), (2557.73, 343.86, .1833),
        (2665.95, 343.87, .1833), (2544.22, 755.89, .1833), (2665.97, 755.88, .1833)]

def shapes():
    rings = json.loads((R / 'tools/joshua-tree.json').read_text())
    trees = unary_union([affine_transform(Polygon(rings[0], rings[1:]), [k, 0, 0, k, x, HORIZON - .3 * k]) for x, k in TREES])
    word = place('cond', 'ALL', 10, HORIZON, 488, 302.5).symmetric_difference(trees).buffer(-.05).buffer(.05)
    return [(word, CREAM), *zip(ripples(word, HORIZON, 115, 4), BANDS)]

def art(k=6):
    im = Image.new('RGB', (W * k, H * k), RED)
    for g, colour in shapes():
        m = Image.new('L', im.size); dr = ImageDraw.Draw(m)
        for p in getattr(g, 'geoms', [g]):
            if p.geom_type != 'Polygon': continue
            dr.polygon([(x * k, y * k) for x, y in p.exterior.coords], fill=255)
            for r in p.interiors: dr.polygon([(x * k, y * k) for x, y in r.coords], fill=0)
        im.paste(colour, mask=m)
    return im

def relabel_sheet(sheet):
    sheet = sheet.copy(); sheet.paste(art().resize((W, H), Image.BOX), (X, Y)); return sheet

def relabel_shop(shop, sheet):
    shop = shop.copy()
    for l, t, k in SHOP:
        r = [round(v) for v in (l + (X + 2) * k, t + (Y + 4) * k, l + (X + W - 2) * k, t + (Y + H - 4) * k)]
        box = ((r[0] - l) / k, (r[1] - t) / k, (r[2] - l) / k, (r[3] - t) / k)
        shop.paste(sheet.resize((r[2] - r[0], r[3] - r[1]), Image.BOX, box=box), r[:2])
    return shop

def write_svg():
    out = R / 'brand/label updates'; out.mkdir(exist_ok=True)
    (out / 'All-purpose - ALL.svg').write_text(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {H}"><path fill="{RED}" d="M0 0H{W}V{H}H0z"/>'
        + ''.join(f'<path fill="{c}" fill-rule="evenodd" d="{d(g, .05)}"/>' for g, c in shapes()) + '</svg>')
