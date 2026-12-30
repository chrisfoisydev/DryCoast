"""Builds the giant rippled words in src/words/ from the Barlow outlines.
Each word stands on a horizon; its mirror image below is cut into wavy bands.
Run: python3 tools/words.py   (needs fonttools, brotli, shapely)"""
from math import sin, pi
from pathlib import Path
from fontTools.ttLib import TTFont
from fontTools.pens.recordingPen import DecomposingRecordingPen
from shapely.geometry import Polygon
from shapely.affinity import affine_transform
from shapely.ops import transform, unary_union

R = Path(__file__).resolve().parent.parent
FONTS = {'barlow': TTFont(R / 'src/fonts/barlow-latin-900-italic.woff2'),
         'cond': TTFont(R / 'src/fonts/barlow-condensed-latin-800-italic.woff2')}

def outline(font, text):
    """text -> one shapely geometry, y up, font units"""
    f = FONTS[font]; gs = f.getGlyphSet(); cmap = f.getBestCmap(); x = 0; shapes = []
    for ch in text:
        g = cmap[ord(ch)]; pen = DecomposingRecordingPen(gs); gs[g].draw(pen)
        rings, cur = [], []
        for op, a in pen.value:
            if op == 'moveTo': cur = [a[0]]
            elif op == 'lineTo': cur.append(a[0])
            elif op == 'qCurveTo':
                pts = list(a); p0 = cur[-1]
                for i in range(len(pts) - 1):
                    c = pts[i]; e = pts[-1] if i == len(pts) - 2 else ((c[0] + pts[i+1][0]) / 2, (c[1] + pts[i+1][1]) / 2)
                    for t in range(1, 11):
                        t /= 10; cur.append(tuple((1-t)**2*p0[k] + 2*t*(1-t)*c[k] + t*t*e[k] for k in (0, 1)))
                    p0 = e
            elif op == 'curveTo':
                p0, (c1, c2, e) = cur[-1], a
                for t in range(1, 15):
                    t /= 14; cur.append(tuple((1-t)**3*p0[k] + 3*t*(1-t)**2*c1[k] + 3*t*t*(1-t)*c2[k] + t**3*e[k] for k in (0, 1)))
            elif op in ('closePath', 'endPath'): rings.append(cur)
        shape = Polygon()
        for r in sorted((Polygon(r).buffer(0) for r in rings), key=lambda p: -p.area):
            shape = shape.symmetric_difference(r) if shape.contains(r.representative_point()) else shape.union(r)
        shapes.append(affine_transform(shape, [1, 0, 0, 1, x, 0])); x += gs[g].width * .985
    return unary_union(shapes)

def place(font, text, x, base, w, h):
    """fit to box; caps sit on the baseline (y down)"""
    g = outline(font, text); a, b, c, d = g.bounds; cap = outline(font, 'H').bounds[3]
    sx, sy = w / (c - a), h / cap
    return affine_transform(g, [sx, 0, 0, -sy, x - a * sx, base])

def d(g, tol=.25):
    out = ''
    for p in getattr(g, 'geoms', [g]):
        if p.geom_type != 'Polygon' or p.area < 3: continue
        p = p.simplify(tol)
        for r in [p.exterior, *p.interiors]:
            c = [(round(x, 1), round(y, 1)) for x, y in r.coords[:-1]]
            out += 'M' + 'L'.join(f'{x:g} {y:g}' for x, y in c) + 'Z'
    return out

def ripples(g, horizon, depth, n=5):
    """mirror, squash, wobble, slice"""
    a, top, c, _ = g.bounds
    k = depth / (horizon - top)
    m = affine_transform(g.intersection(Polygon([(a-9, top-9), (c+9, top-9), (c+9, horizon), (a-9, horizon)])), [1, 0, 0, -k, 0, horizon + k * horizon])
    m = m.segmentize(4)
    W = c - a; amp = W * .008
    def wob(xs, ys):
        X, Y = [], []
        for x, y in zip(xs, ys):
            t = (y - horizon) / depth
            X.append(x + amp * (.5 + 1.6 * t) * sin(t * n * 2 * pi * 1.0 + 1.2)); Y.append(y)
        return X, Y
    m = transform(lambda x, y: wob(x, y), m).buffer(0)
    bands = []
    step = depth / n
    for i in range(n):
        y0 = horizon + i * step + (step * .07 if i else 1.5)
        y1 = y0 + step * (.93 - .13 * i)
        v = step * .09
        up = [(x, y0 + v * sin(x / W * 17 + i * 2.1) * (1 if i else .3)) for x in [a - 40 + j * (W + 80) / 90 for j in range(91)]]
        lo = [(x, y1 + v * sin(x / W * 14 + i * 1.3 + 2)) for x, _ in up]
        bands.append(m.intersection(Polygon(up + lo[::-1])))
    return bands

def svg(name, W, lines, horizon, depth, pad=6):
    gs = [place(*l) for l in lines]
    H = round(horizon + depth + pad)
    word = ''.join(f'<path class="word" d="{d(g)}"/>' for g in gs)
    rip = ''.join(f'<path class="r r{i+1}" d="{d(b, .35)}"/>' for i, b in enumerate(ripples(gs[-1], horizon, depth)))
    (R / 'src/words' / f'{name}.svg').write_text(
        f'<svg class="horizon {name}" viewBox="0 0 {W} {H}" aria-hidden="true" focusable="false">{word}<g class="rip">{rip}</g></svg>')

if __name__ == '__main__':
    (R / 'src/words').mkdir(exist_ok=True)
    # hero: three stacked lines on phones (mid = short screens), two on wide screens. The gap is for the pizza sun.
    svg('hero-tall', 720, [('cond', 'PREHEAT', 14, 262, 692, 250), ('cond', 'TO', 14, 532, 214, 250), ('cond', 'PHOENIX.', 14, 832, 692, 280)], 832, 270)
    svg('hero-mid', 720, [('cond', 'PREHEAT', 14, 188, 692, 178), ('cond', 'TO', 14, 384, 200, 178), ('cond', 'PHOENIX.', 14, 600, 692, 198)], 600, 190)
    svg('hero-wide', 1400, [('barlow', 'PREHEAT TO', 20, 202, 1080, 190), ('barlow', 'PHOENIX.', 20, 452, 1360, 232)], 452, 180)
    for name, text, h, dep in [('shop', 'SHOP', 360, 170), ('pacific', 'PACIFIC', 270, 130), ('markets', 'MARKETS', 270, 130),
                               ('help', 'HELP', 380, 170), ('order', 'ORDER', 330, 160), ('canceled', 'CANCELED', 240, 120), ('ocean', 'OCEAN', 330, 200), ('lost', 'LOST', 380, 170)]:
        svg(name, 1000, [('cond', text, 14, h + 6, 972, h)], h + 6, dep)
