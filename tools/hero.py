"""Draws the home page hero: Phoenix on the left, the Pacific on the right, the headline on the horizon between them.
The landmarks (landmarks.json) and the pizza are traced from brand/01 Phoenix to the Pacific.png. As on the labels, landmarks
swap colour where they cross something; the letters stay whole. Camelback Mountain is drawn here.
Run: python3 tools/hero.py   (needs fonttools, brotli, shapely)"""
import json
from shapely.affinity import affine_transform
from shapely.geometry import LineString, Point, Polygon, box
from shapely.ops import unary_union
from words import R, d, place, ripples

MARKS = {k: Polygon(v[0], v[1:]) for k, v in json.loads((R / 'tools/landmarks.json').read_text()).items()}
# a clean trunk, without the seams left by the letters it crossed
TRUNK = Polygon([(-24, 0), (24, 0), (42, -760), (12, -760)])
MARKS['palm'] = MARKS['palm'].difference(TRUNK.buffer(9)).union(TRUNK).union(MARKS['palm'].intersection(box(-400, -1100, 400, -715))).buffer(5).buffer(-5)
# the poster's saguaro, from its measured widths and corners
MARKS['saguaro'] = unary_union([LineString([(0, -654), (0, 80)]).buffer(54, 32), LineString([(-164, -483), (-164, -257), (0, -257)]).buffer(39, 32),
                                LineString([(157, -399), (157, -185), (0, -185)]).buffer(39, 32)]).intersection(box(-400, -900, 400, 0))
# the poster crops the pier; finish its house and deck
MARKS['pier'] = unary_union([MARKS['pier'], Polygon([(302, -389), (345, -424), (503, -294), (465, -294), (465, -199), (302, -199)]),
                             box(302, -240, 1400, -200), *[box(x, -201, x + 34, 0) for x in range(412, 1400, 144)]])
# Camelback from the south: head, neck, hump. y up, 0 to 1
CAMEL = [(-3, 0), (-3, .05), (-2.2, .12), (-1.7, .08), (-1.2, .10), (-.9, .16), (-.62, .13), (-.40, .24), (-.22, .33), (-.10, .47), (-.03, .50), (.03, .62), (.10, .66), (.155, .63), (.185, .55), (.215, .56), (.25, .43), (.29, .40),
         (.33, .46), (.37, .60), (.41, .70), (.44, .86), (.50, .93), (.545, 1), (.60, .98), (.64, .91), (.69, .88), (.73, .74), (.80, .66), (.86, .50), (.95, .42), (1.05, .28), (1.2, .22), (1.36, .10), (1.6, .06), (1.75, 0)]

def pizza(cx, cy, r):
    k = r / 232
    c = lambda x, y, q, f: f'<circle cx="{x}" cy="{y}" r="{q}" fill="{f}"/>'
    return (f'<g class="turn slow" style="transform-origin:{cx:.1f}px {cy:.1f}px"><g transform="translate({cx - 252 * k:.1f} {cy - 252 * k:.1f}) scale({k:.4f})">' + c(252, 252, 232, '#E0964A') + c(252, 252, 194, '#D43714') + c(252, 252, 177, '#FDD00A')
        + ''.join(c(x, y, 37, '#D43714') for x, y in [(192, 159), (321.5, 158), (141, 279.5), (237.5, 267), (352, 287), (261.5, 365.5)])
        + '<path d="M286 57L217.5 446M437.5 184.5L67 319M101.5 125L403 379" stroke="#C97A2E" stroke-width="10" stroke-linecap="round"/></g></g>')

def scene(name, W, base, depth, lines, marks, sun, camel, pad=8):
    """marks: (landmark, x, foot y, height, hide below y). Landmarks are cream, and page blue where they cross the sun."""
    word = unary_union([place(*l) for l in lines]).buffer(0)
    art = Polygon()
    for m, x, y, h, *hide in marks:
        g = MARKS[m]; k = h / -g.bounds[1]; g = affine_transform(g, [k, 0, 0, k, x, y])
        art = art.union(g.intersection(box(-W, -W, 3 * W, hide[0])) if hide else g)
    gap = word.buffer(7, join_style=1)                    # letters stay whole: art stops just short of them
    disc = Point(sun[0], sun[1]).buffer(sun[2], 128)
    cx, cw, ch = camel; hill = Polygon([(cx + x * cw, base - y * ch) for x, y in CAMEL])
    art = art.difference(gap)
    low = unary_union([word, art]).intersection(box(-W, base - lines[-1][5] * 1.02, 2.4 * W, base))
    rip = ''.join(f'<path class="r r{i+1}" d="{d(b, .4)}"/>' for i, b in enumerate(ripples(low, base, depth)))
    glow = ''.join(f'<path class="r" d="{d(b, .5)}"/>' for b in ripples(hill, base, depth * .8, 4))
    (R / 'src/words' / f'{name}.svg').write_text(
        f'<svg class="horizon {name}" viewBox="0 0 {W} {base + depth + pad}" fill-rule="evenodd" aria-hidden="true" focusable="false">'
        f'<path class="hill" d="{d(hill)}"/><g class="rip hill">{glow}</g>{pizza(*sun)}<path class="cut" d="{d(art.intersection(disc), .08)}"/>'
        f'<path class="word" d="{d(unary_union([word, art.difference(disc)]), .08)}"/><g class="rip">{rip}</g></svg>')

if __name__ == '__main__':
    scene('hero-wide', 1600, 640, 190, [('cond', 'PREHEAT TO', 212, 250, 850, 222), ('cond', 'PHOENIX.', 196, 640, 1010, 352)],
          [('saguaro', 68, 640, 420), ('palm', 1330, 640, 600), ('palm', 1452, 640, 415), ('pier', 1592, 640, 172)], (1372, 236, 228), (-40, 860, 430))
    scene('hero-tall', 720, 900, 250, [('cond', 'PREHEAT', 14, 262, 692, 250), ('cond', 'TO', 14, 548, 230, 262), ('cond', 'PHOENIX.', 132, 900, 574, 316)],
          [('saguaro', 52, 900, 262), ('palm', 478, 860, 556, 577)], (500, 423, 157), (-90, 560, 330))
    scene('hero-mid', 720, 640, 180, [('cond', 'PREHEAT', 14, 188, 692, 178), ('cond', 'TO', 14, 390, 210, 184), ('cond', 'PHOENIX.', 132, 640, 574, 226)],
          [('saguaro', 56, 640, 205), ('palm', 484, 600, 382, 407)], (500, 302, 110), (-90, 560, 240))
