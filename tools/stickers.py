"""Draws the landmarks that stand on the video tiles, with the turning parts split out so they can turn.
Run: python3 tools/stickers.py   (needs fonttools, brotli, shapely)"""
from math import cos, pi, sin
from shapely.affinity import affine_transform
from shapely.geometry import LineString, Point, Polygon, box
from shapely.ops import unary_union
from hero import MARKS
from words import R, d

def sticker(name, still, turn=None, hub=None):
    a, b, c, e = unary_union([still, *([Point(hub[:2]).buffer(hub[2])] if hub else [])]).bounds
    k = 300 / (e - b); T = lambda g: d(affine_transform(g, [k, 0, 0, k, -a * k + 6, -b * k + 6]), .15)
    out = f'<path d="{T(still)}"/>'
    if hub: out += f'<path class="turn" style="transform-origin:{(hub[0] - a) * k + 6:.1f}px {(hub[1] - b) * k + 6:.1f}px" d="{T(turn)}"/>'
    (R / 'src/words' / f's-{name}.svg').write_text(f'<svg class="sticker s-{name}" viewBox="0 0 {(c - a) * k + 12:.0f} 306" fill-rule="evenodd" aria-hidden="true" focusable="false">{out}</svg>')

for n in ('saguaro', 'joshua', 'palm'): sticker(n, MARKS[n])
hub = (1, -566); tower = Polygon([(-24, 0), (24, 0), (11, -566), (-11, -566)])
sticker('turbine', tower, MARKS['turbine'].difference(tower.buffer(3)).union(Point(hub).buffer(24)).buffer(-1).buffer(1), (*hub, 340))
W = (-55, -468); ring = lambda r, w: Point(W).buffer(r, 48).difference(Point(W).buffer(r - w, 48))
wheel = unary_union([ring(194, 26), Point(W).buffer(30), *[LineString([W, (W[0] + 182 * cos(i * pi / 6), W[1] + 182 * sin(i * pi / 6))]).buffer(7) for i in range(12)]])
legs = [LineString([W, (W[0] + s * 96, -200)]).buffer(15).intersection(box(-400, -900, 400, -200)) for s in (-1, 1)]
pier = unary_union([box(-342, -240, 232, -200), *[box(x, -201, x + 34, 0) for x in range(-304, 200, 122)], *legs])
sticker('pier', pier, wheel, (*W, 194))
