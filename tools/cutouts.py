"""Cuts the photographed products out of brand/11 Product lineup.webp, the salt out of brand/12 and the other two flours out of brand/13.
The packaging is not redrawn: only the background is removed, and a flat shadow added
to match the other product pictures. Run by images.py. Needs opencv-python-headless and numpy."""
from concurrent.futures import ThreadPoolExecutor
from functools import cache
from pathlib import Path
import cv2
import numpy as np
from PIL import Image, ImageDraw

BRAND = Path(__file__).resolve().parent.parent / 'brand'
SRC, SALT, FLOUR = BRAND / '11 Product lineup.webp', BRAND / '12 Product lineup with salt.webp', BRAND / '13 Bread and all-purpose flour.webp'
CREAM, SHADE = (246, 228, 214), (221, 185, 152)
# rough outlines (x, y) on the lineup picture; GrabCut finds the true edge within a few pixels of them
LINES = {
    'pizza-flour': [(120, 90), (270, 97), (275, 95), (340, 99), (343, 107), (467, 116), (467, 170), (463, 172), (486, 262), (490, 300), (496, 738), (140, 754), (64, 738), (68, 550), (71, 268), (110, 160), (108, 146)],
}
def bottle(l, r, t, b, cap):  # body left, body right, cap top, base, cap left
    w = r - l
    return [(cap, 148), (cap + 25, 130), (cap + 58, 119), (cap + 81, 117), (cap + 85, 92), (cap + 100, 90), (cap + 106, 174), (cap + 104, 180), (cap + 103, 219),
            (r - 20, 254), (r, 278), (r, b - 28), (r - 15, b - 5), (r - 30, b), (l + 32, b), (l + 15, b - 8), (l, b - 36), (l, 280), (cap + 2, 219), (cap + 1, 180), (cap - 1, 174)]
LINES |= {'olive-oil': bottle(504, 710, 90, 794, 553), 'desert-lemon': bottle(731, 935, 90, 790, 779),
          'desert-heat': bottle(952, 1159, 90, 787, 1001), 'coastal-herb': bottle(1176, 1381, 90, 783, 1226)}
LINES['sauce'] = [(1412, 332), (1430, 327), (1655, 327), (1673, 332), (1674, 374), (1665, 380), (1664, 393), (1680, 412), (1681, 730), (1670, 755), (1640, 762), (1440, 762), (1412, 752), (1403, 735), (1402, 410), (1420, 392), (1418, 380), (1411, 375)]
LINES |= {
    'bread': [(250, 99), (254, 97), (426, 101), (431, 91), (518, 91), (521, 101), (707, 102), (712, 163), (707, 167), (716, 220), (725, 280), (724, 855), (264, 861), (212, 839), (214, 280), (244, 168), (238, 166)],
    'all-purpose': [(856, 104), (859, 101), (1043, 104), (1046, 96), (1132, 97), (1135, 107), (1318, 108), (1325, 168), (1318, 171), (1328, 220), (1338, 280), (1340, 850), (871, 854), (820, 836), (820, 420), (826, 280), (850, 171), (847, 168)],
}
# measured bottom edges, left to right: shadow and glass fool GrabCut there
BASES = {
    'pizza-flour': [(63.5, 730), (64, 736.5), (139.6, 754.8), (495.5, 736), (496, 730)],
    'bread': [(212, 828), (212, 839), (263.5, 860.6), (722.4, 855.4), (723, 828)],
    'all-purpose': [(820.6, 826), (821, 836), (871.5, 854), (1340, 849.6), (1339.6, 826)],
    'olive-oil': [(505.4, 760), (519.7, 786), (547, 793), (693, 789), (709.6, 760)],
    'desert-lemon': [(730.8, 757), (748, 782), (780, 788.6), (915, 785.6), (933.4, 757)],
    'desert-heat': [(953, 757), (969, 780), (997.4, 786.6), (1143.4, 782.8), (1159, 757)],
    'coastal-herb': [(1177.3, 751), (1194, 775.8), (1220, 782.6), (1362.5, 779.4), (1380.6, 751)],
    'sauce': [(1404, 706), (1404.6, 720), (1408, 736), (1417, 749), (1438, 758.6), (1486, 763.6), (1534, 764.8), (1599, 762.4), (1640, 757.8), (1662, 748), (1674, 734), (1679, 720), (1679.6, 706)],
}
# clear glass on a beige wall: traced by hand, five steps to a pixel from (1510, 395)
LINES['salt'] = [(1510 + x / 5, 395 + y / 5) for x, y in [
    (88, 112), (100, 94), (130, 82), (240, 70), (450, 62), (700, 59), (950, 62), (1160, 70), (1275, 82), (1306, 94), (1317, 112), (1319, 325), (1310, 335), (1284, 343),
    (1283, 372), (1255, 384), (1256, 420), (1272, 436), (1305, 452), (1325, 476), (1332, 510), (1333, 574), (1341, 578), (1344, 1465), (1338, 1476), (1332, 1540), (1318, 1582), (1290, 1608),
    (1220, 1626), (1080, 1640), (900, 1648), (700, 1650), (500, 1646), (330, 1636), (200, 1618), (130, 1596), (100, 1566), (87, 1520), (84, 1466), (76, 1456), (75, 578), (80, 572),
    (80, 500), (92, 470), (120, 448), (150, 432), (154, 418), (153, 384), (122, 374), (118, 346), (94, 338), (83, 326)]]
ORDER = ['pizza-flour', 'bread', 'all-purpose', 'olive-oil', 'desert-lemon', 'desert-heat', 'coastal-herb', 'sauce', 'salt']
SCALE = {'bread': 1.2, 'all-purpose': 1.2, 'sauce': 1.5, 'salt': 1.68}      # the salt picture is 1.12 times smaller
K = 4

def cut(im, pts, base, pad=14):
    xs, ys = zip(*pts); box = tuple(round(v) for v in (min(xs) - pad, min(ys) - pad, max(xs) + pad, max(ys) + pad))
    a = np.asarray(im.crop(box).resize(((box[2] - box[0]) * K, (box[3] - box[1]) * K), Image.LANCZOS))
    poly = np.zeros(a.shape[:2], np.uint8)
    cv2.fillPoly(poly, [((np.array(pts, float) - box[:2] + .5) * K).astype(int)], 255)
    if base is None:
        out = Image.fromarray(a).convert('RGBA'); out.putalpha(Image.fromarray(cv2.GaussianBlur(poly, (0, 0), .5 * K))); return out
    ring = lambda n: cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (2 * n * K + 1,) * 2)
    sure, maybe = cv2.erode(poly, ring(6)), cv2.dilate(poly, ring(5))
    m = np.where(sure > 0, cv2.GC_FGD, np.where(maybe == 0, cv2.GC_BGD, np.where(poly > 0, cv2.GC_PR_FGD, cv2.GC_PR_BGD))).astype(np.uint8)
    cv2.setRNGSeed(1)
    cv2.grabCut(a[:, :, ::-1].copy(), m, None, np.zeros((1, 65)), np.zeros((1, 65)), 6, cv2.GC_INIT_WITH_MASK)
    f = np.where((m == 1) | (m == 3), 255, 0).astype(np.uint8)
    f = cv2.morphologyEx(cv2.morphologyEx(f, cv2.MORPH_CLOSE, ring(3)), cv2.MORPH_OPEN, ring(3))
    n, lab, st, _ = cv2.connectedComponentsWithStats(f)
    f = np.where(lab == 1 + st[1:, 4].argmax(), 255, 0).astype(np.uint8)
    f[int((base[0][1] - box[1]) * K):] = 0
    cv2.fillPoly(f, [((np.array([(base[0][0], base[0][1] - 2), *base, (base[-1][0], base[-1][1] - 2)]) - box[:2] + .5) * K).astype(int)], 255)
    f = cv2.GaussianBlur(f, (0, 0), 1.2 * K)                          # smooth the outline
    f = np.clip((f.astype(float) - 160) * 4 + 128, 0, 255).astype(np.uint8)  # and pull it in off the background
    out = Image.fromarray(a).convert('RGBA'); out.putalpha(Image.fromarray(f))
    return out

@cache
def piece(pid):
    im = Image.open({'salt': SALT, 'bread': FLOUR, 'all-purpose': FLOUR}.get(pid, SRC)).convert('RGB')
    c = cut(im, LINES[pid], BASES.get(pid))
    return c.crop(c.getchannel('A').getbbox())

def product(pid, w=880, h=1060):
    c = piece(pid)
    s = SCALE.get(pid, 1.36) / K
    c = c.resize((round(c.width * s), round(c.height * s)), Image.LANCZOS)
    out = Image.new('RGB', (w * 2, h * 2), CREAM)
    x, y = 400 - c.width // 2, h - 66 - c.height
    b, r, l = (h - 66) * 2, (x + c.width) * 2, x * 2
    ImageDraw.Draw(out).polygon([(l + 40, b - 20), (l + 210, b + 80), (r + 230, b + 80), (r - 8, b - 90)], fill=SHADE)
    out = out.resize((w, h), Image.LANCZOS); out.paste(c, (x, y), c)
    return out

def products():
    with ThreadPoolExecutor(4) as pool: list(pool.map(piece, LINES))  # the slow part
    return {pid: product(pid) for pid in LINES}

def sized():
    cuts = []
    for pid in ORDER:
        s = .565 * SCALE.get(pid, 1.36) / (1.5 if pid == 'sauce' else 1.5 if pid == 'salt' else 1.36); c = piece(pid)
        cuts.append(c.resize((round(c.width * s / K), round(c.height * s / K)), Image.LANCZOS))
    return cuts

def row(gap=10):
    """All of them side by side on nothing, bases on the bottom edge."""
    cuts = [c.crop(c.getbbox()) for c in sized()]; h = max(c.height for c in cuts)
    out = Image.new('RGBA', (sum(c.width for c in cuts) + gap * (len(cuts) - 1), h)); x = 0
    for c in cuts: out.paste(c, (x, h - c.height)); x += c.width + gap
    return out

def lineup(w=1800, h=680):
    """All of them in the picture's own order and sizes, on flat colour."""
    floor = 500
    out = Image.new('RGB', (w * 2, h * 2), (191, 216, 242)); d = ImageDraw.Draw(out)
    d.rectangle((0, floor * 2, w * 2, h * 2), fill=(235, 207, 183))
    cuts = sized()
    gap = 14; x = (w - sum(c.width for c in cuts) - gap * (len(cuts) - 1)) // 2; base = 580; at = []
    for c in cuts:
        l, r, b = x * 2, (x + c.width) * 2, base * 2
        d.polygon([(l + 30, b - 12), (l + 130, b + 64), (r + 130, b + 64), (r - 8, b - 60)], fill=SHADE)
        at.append((c, (x, base - c.height))); x += c.width + gap
    out = out.resize((w, h), Image.LANCZOS)
    for c, p in at: out.paste(c, p, c)
    return out
