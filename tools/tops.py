"""Draws the top of every page except home and the product pages. Each page has its own picture, wide and tall.
Run: python3 tools/tops.py   (needs fonttools, brotli, shapely)"""
from numpy import array
from shapely.affinity import affine_transform, rotate, translate
from shapely.geometry import LineString, Polygon, box
from shapely import transform
from shapely.ops import unary_union
from hero import MARKS, pizza
from words import R, d, outline, place

BLUE, YELLOW, RED, BLACK, ORANGE, CREAM = '#12309A', '#FDD00A', '#D43714', '#1C1A18', '#FB6A1E', '#F6E4D6'
P = lambda g, fill: f'<path fill="{fill}" d="{d(g, .1)}"/>'
rect = lambda x0, y0, x1, y1, fill: f'<path fill="{fill}" d="M{x0} {y0}H{x1}V{y1}H{x0}Z"/>'

def mark(name, x, y, h):
    g = MARKS[name]; k = h / -g.bounds[1]
    return affine_transform(g, [k, 0, 0, k, x, y])

def save(name, wide, tall):
    out = ''.join(f'<svg class="scene {c}" viewBox="0 0 {w} {h}" fill-rule="evenodd" aria-hidden="true" focusable="false">{body}</svg>' for c, (w, h, body) in (('wide', wide), ('tall', tall)))
    (R / 'src/words' / f'{name}.svg').write_text(out)

def shop(W, H, x, y, h):
    return W, H, P(place('cond', 'SHOP', x, y, W - 2 * x, h), BLACK)

def road(W, H, hz, near, far, words, marks, sea):
    """The drive: desert, a road to the water, and the word painted on it"""
    cx = W / 2
    half = lambda y: far + (near - far) * (y - hz) / (H - hz)
    lane = lambda y0, y1, a, b: Polygon([(cx + a * half(y0), y0), (cx + b * half(y0), y0), (cx + b * half(y1), y1), (cx + a * half(y1), y1)])
    out = rect(0, 0, W, hz, BLUE) + rect(0, hz - sea, W, hz, YELLOW) + rect(0, hz, W, H, RED) + P(lane(hz, H, -1, 1), BLACK)
    out += P(unary_union([lane(hz, H, s * .955 - .014, s * .955 + .014) for s in (-1, 1)]), YELLOW)
    for text, y0, y1 in words:
        g = place('cond', text, -.84, 1, 1.68, 1).segmentize(.03)
        out += P(transform(g, lambda c: array([(cx + u * half(y0 + (y1 - y0) * v), y0 + (y1 - y0) * v) for u, v in c])), CREAM)
    return W, H, out + ''.join(P(mark(*m), c) for *m, c in marks)

def tent(W, H, x0, x1, top, eave, drop, n, word, pole):
    """A market canopy and the shade under it"""
    inset = (x1 - x0) * .13; q = (x1 - x0) / n; out = ''
    shade = Polygon([(x0 + pole, eave), (x1 - pole, eave), (x1 + W * .05, H), (x0 + W * .05, H)])
    out += P(shade, BLACK)
    for i in range(n):
        a, b = i / n, (i + 1) / n; T = lambda t: x0 + inset + t * (x1 - x0 - 2 * inset); B = lambda t: x0 + t * (x1 - x0)
        out += P(Polygon([(T(a), top), (T(b), top), (B(b), eave), (B(b), eave + drop * .6), (B(a) + q / 2, eave + drop), (B(a), eave + drop * .6), (B(a), eave)]), [BLUE, CREAM][i % 2])
    out += rect(x0 + pole * .4, eave + drop * .5, x0 + pole * 1.4, H, CREAM) + rect(x1 - pole * 1.4, eave + drop * .5, x1 - pole * .4, H, CREAM)
    return W, H, out + ''.join(P(place('cond', *w), CREAM) for w in word)

def question(W, H, x, y, h, r):
    """One question mark. The dot is dinner."""
    g = outline('barlow', '?'); parts = sorted(g.geoms, key=lambda p: p.bounds[1]); hook = parts[-1]
    a, b, c, e = hook.bounds; k = h / (e - b); hook = affine_transform(hook, [k, 0, 0, -k, x - a * k, y + e * k])
    return W, H, P(hook, ORANGE) + pizza(x + (c - a) * k * .36, y + h + r * 1.16, r)

def oven(W, H, x0, x1, top):
    """A home oven. Electric."""
    ph = (x1 - x0) * (.15 if W > H else .24); m = (x1 - x0) * .06; y = top + ph; cx = (x0 + x1) / 2
    out = rect(x0, top, x1, H, CREAM) + P(place('cond', 'ORDER', x0 + m, top + ph * .84, (x1 - x0) * .46, ph * .66), BLUE)
    for i in range(3 if W > H else 2):
        kx, ky, kr = x1 - m - ph * .3 - i * ph * .82, top + ph * .52, ph * .3
        out += f'<circle cx="{kx:.1f}" cy="{ky:.1f}" r="{kr:.1f}" fill="{BLACK}"/>' + P(rotate(box(kx - kr * .1, ky - kr * .9, kx + kr * .1, ky), [130, 0, 0][i], origin=(kx, ky)), YELLOW)
    out += rect(x0 + m, y + m * .2, x1 - m, y + m * .75, BLACK)
    wy = y + m * 1.5; out += rect(x0 + m, wy, x1 - m, H, BLACK)
    a, b = x0 + m * 2, x1 - m * 2; n = 13 if W > H else 9; w = (b - a) / n; hi, lo = wy + m * .5, wy + m * (.95 if W > H else 1.5)
    coil = [(a, hi)] + [(a + i * w, t) for i in range(1, n) for t in ((hi, lo) if i % 2 else (lo, hi))] + [(b, hi)]
    out += P(LineString(coil).buffer(m * .11), ORANGE)
    r = min((H - lo - m * .7) * .5, (b - a) * .42); py = (lo + H) / 2 + m * .05
    return W, H, out + pizza(cx, py, r)

def topple(W, m, top, rows):
    """The word, falling over"""
    out, y = '', top
    for text, angles in rows:
        gs = [rotate(affine_transform(outline('cond', ch), [1, 0, 0, -1, 0, 0]), a, origin=(0, 0)) for ch, a in zip(text, angles)]
        wide = sum(g.bounds[2] - g.bounds[0] for g in gs) + 25 * (len(gs) - 1); k = (W - 2 * m) / wide; x = m
        y += k * max(g.bounds[3] - g.bounds[1] for g in gs)
        for g in gs:
            g = affine_transform(g, [k, 0, 0, k, 0, 0]); b = g.bounds
            out += P(translate(g, x - b[0], y - b[3]), BLACK); x += b[2] - b[0] + 25 * k
        out += rect(0, round(y), W, round(y) + 6, BLACK); y += top
    return W, round(y - top + 6), out

def lost(W, H, hz, word, marks):
    return W, H, rect(0, hz, W, H, BLACK) + P(place('cond', 'LOST', *word), CREAM) + ''.join(P(mark(*m), CREAM) for m in marks)

if __name__ == '__main__':
    save('shop', shop(1600, 640, 40, 610, 560), shop(390, 400, 12, 330, 300))
    save('story', road(1600, 760, 150, 760, 70, [('TO THE', 205, 330), ('PACIFIC', 365, 735)],
                       [('turbine', 1330, 330, 270, CREAM), ('turbine', 1130, 210, 130, CREAM), ('turbine', 1490, 230, 150, CREAM), ('saguaro', 150, 430, 360, BLACK), ('saguaro', 420, 240, 120, BLACK), ('joshua', 1500, 560, 210, BLACK)], 26),
         road(390, 560, 150, 250, 26, [('TO THE', 196, 290), ('PACIFIC', 318, 520)],
              [('turbine', 318, 250, 190, CREAM), ('turbine', 262, 170, 84, CREAM), ('saguaro', 50, 262, 160, BLACK), ('saguaro', 118, 184, 56, BLACK)], 14))
    save('find', tent(1600, 760, 90, 1400, 20, 190, 64, 13, [('FIND US', 225, 700, 1050, 390)], 34),
         tent(390, 560, 12, 378, 12, 96, 34, 9, [('FIND', 52, 330, 288, 176), ('US', 52, 530, 288, 176)], 14))
    save('help', question(700, 760, 60, 0, 520, 105), question(390, 430, 52, 0, 292, 62))
    save('order', oven(1600, 760, 200, 1400, 20), oven(390, 480, 16, 374, 12))
    save('canceled', topple(1600, 62, 30, [('CANCELED', [0, 0, 0, 4, 11, 24, 52, 90])]), topple(390, 14, 24, [('CANC', [0, 0, 0, 0]), ('ELED', [4, 16, 40, 90])]))
    save('lost', lost(1600, 700, 560, (1120, 560, 150, 74), [('saguaro', 300, 560, 330)]), lost(390, 480, 390, (268, 390, 74, 40), [('saguaro', 90, 390, 190)]))
