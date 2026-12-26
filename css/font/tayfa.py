# "Tayfa" yazı tipi üreteci (özgün, bu oyun için). Gerekli: pip install fonttools shapely brotli
# Kullanım: python3 tayfa.py çıktı.woff2  -> base64'ü css/font.css içine gömülür (bkz. sondaki kod)
import sys, math, base64, os
from shapely.geometry import Polygon, box
from shapely.ops import unary_union
from shapely import affinity
from fontTools.fontBuilder import FontBuilder
from fontTools.pens.ttGlyphPen import TTGlyphPen
H, V, B, W = 700, 168, 142, 500
def R(a, b, c, d): return box(a, b, c, d)
def P(*p): return Polygon(p)
def O(a, b, c, d, bl=0, br=0, tr=0, tl=0): # pahlı kutu
    return Polygon([(a + bl, b), (c - br, b), (c, b + br), (c, d - tr), (c - tr, d), (a + tl, d), (a, d - tl), (a, b + bl)])
def line(x0, y0, x1, y1, t): # yatay kesimli eğik kol
    return P((x0, y0), (x0 + t, y0), (x1 + t, y1), (x1, y1))
C = 118; I = 48
ring = lambda w=W: O(0, 0, w, H, C, C, C, C) - O(V, B, w - V, H - B, I, I, I, I)
dot2 = lambda w: R(w/2 - 165, 752, w/2 - 35, 872).union(R(w/2 + 35, 752, w/2 + 165, 872))
ced = lambda w: P((w/2 - 70, 10), (w/2 + 70, 10), (w/2 + 70, -120), (w/2 + 10, -185), (w/2 - 95, -185), (w/2 - 60, -105), (w/2 - 25, -90), (w/2 - 70, -60))
brv = lambda w: P((w/2 - 170, 880), (w/2 - 60, 880), (w/2 - 35, 845), (w/2 + 35, 845), (w/2 + 60, 880), (w/2 + 170, 880), (w/2 + 100, 745), (w/2 - 100, 745))
g = {}
g['A'] = O(0, 0, W, H, 0, 0, 150, 150) - O(V, 350, W - V, H - B, 0, 0, 40, 40) - R(V, -1, W - V, 212)
g['B'] = O(0, 0, W, H, 0, 105, 105, 0) - O(V, 428, W - V - 6, H - B + 8, 0, 25, 25, 0) - O(V, B - 8, W - V, 292, 0, 25, 25, 0) - P((W + 1, 420), (W - 52, 362), (W + 1, 304))
cc = ring() - R(W/2 + 20, 262, W + 1, 438)
g['C'] = cc - P((W - V - 60, 262), (W + 1, 262), (W + 1, 240), (W - V - 60, 262)); g['Ç'] = g['C'].union(ced(W))
g['D'] = O(0, 0, W, H, 0, 150, 150, 0) - O(V, B, W - V, H - B, 0, 62, 62, 0)
g['E'] = R(0, 0, 440, H) - R(V, B, 441, 284) - R(V, 420, 441, H - B); g['E'] = g['E'] - R(405, 280, 441, 424)
g['F'] = R(0, 0, 430, H) - R(V, -1, 441, 262) - R(V, 402, 441, H - B); g['F'] = g['F'] - R(395, 200, 441, 410)
g['G'] = (ring() - R(W/2 + 20, 380, W + 1, 455)).union(R(W/2 - 5, 250, W, 385)) - R(W/2 + 20, 380, W + 1, 455); g['Ğ'] = g['G'].union(brv(W))
g['H'] = R(0, 0, W, H) - R(V, -1, W - V, 278) - R(V, 422, W - V, H + 1)
g['I'] = R(0, 0, V + 6, H); g['İ'] = g['I'].union(R(12, 752, V - 6, 885))
g['J'] = (O(0, 0, 430, H, C, C, 0, 0) - O(V, B, 430 - V, H + 1, 30, 30, 0, 0)) - R(-1, 270, 430 - V, H + 1)
g['K'] = R(0, 0, V, H).union(line(140, 300, 330, H, 200)).union(line(335, 0, 150, 400, 200)) - R(531, -1, 999, 999)
g['L'] = R(0, 0, 420, H) - R(V, B + 6, 421, H + 1)
g['M'] = R(0, 0, V, H).union(R(660 - V, 0, 660, H)).union(P((0, H), (190, H), (330, 400), (470, H), (660, H), (660, 520), (420, 130), (240, 130), (0, 520)))
g['N'] = R(0, 0, V, H).union(R(530 - V, 0, 530, H)).union(P((0, H), (175, H), (530, 180), (530, 0), (355, 0), (0, 520)))
g['O'] = ring(520); g['Ö'] = g['O'].union(dot2(520))
g['P'] = O(0, 0, W, H, 0, 0, C, 0) - O(V, 352, W - V, H - B, 0, 30, I, 0) - P((V, -1), (V, 214), (W - 105, 214), (W + 1, 325), (W + 1, -1))
g['Q'] = ring(520).union(P((255, 250), (395, 250), (560, -40), (400, -40)))
g['R'] = g['P'].union(line(320, 0, 185, 300, 190))
sb = O(0, 0, W, H, 90, C, 90, C)
g['S'] = sb - O(V, 424, W + 1, H - B + 4, I, 0, 0, I) .difference(R(W - V + 20, 505, W + 2, H)) - O(-1, B - 4, W - V, 280, 0, I, I, 0).difference(R(-2, 0, V - 20, 195)) - R(W - V - 40, 424, W + 1, 505) - R(-1, 195, V + 40, 280)
g['S'] = g['S'] - P((W + 1, 440), (W - 75, 424), (W + 1, 350)) - P((-1, 264), (75, 280), (-1, 350)); g['Ş'] = g['S'].union(ced(W))
g['T'] = R(0, H - B - 8, 470, H).union(R(151, 0, 319, H))
g['U'] = O(0, 0, 510, H, C, C, 0, 0) - O(V, B, 510 - V, H + 1, I, I, 0, 0); g['Ü'] = g['U'].union(dot2(510))
g['V'] = P((0, H), (182, H), (270, 235), (358, H), (540, H), (360, 0), (180, 0))
g['W'] = P((0, H), (172, H), (228, 290), (300, 610), (460, 610), (532, 290), (588, H), (760, H), (640, 0), (448, 0), (380, 300), (312, 0), (120, 0))
g['X'] = line(0, 0, 330, H, 200).union(P((0, H), (200, H), (530, 0), (330, 0)))
g['Y'] = P((0, H), (190, H), (265, 460), (340, H), (530, H), (349, 265), (349, 0), (181, 0), (181, 265))
g['Z'] = P((0, H), (470, H), (470, 545), (210, B + 4), (470, B + 4), (470, 0), (0, 0), (0, 150), (255, H - B - 4), (0, H - B - 4))
D = 490
g['0'] = O(0, 0, D, H, C, C, C, C) - O(V, B, D - V, H - B, I, I, I, I)
g['1'] = R(150, 0, 320, H).union(P((0, 560), (150, H), (320, H), (320, 545), (170, 545), (60, 455))) .union(R(60, 0, 410, 128))
g['2'] = P((0, 480), (0, H - C), (C, H), (D - C, H), (D, H - C), (D, 400), (232, B), (D, B), (D, 0), (0, 0), (0, 128), (D - V, 435), (D - V, H - B - 40), (D - V - 40, H - B), (V + 40, H - B), (V, H - B - 40), (V, 480))
g['3'] = O(0, 0, D, H, C, C, C, C) - O(V, 424, D - V, H - B, 0, 25, I, 60) - O(V, B, D - V, 282, 60, I, 25, 0) - R(-1, 215, V + 1, 490) - R(-1, 282, 150, 424) - P((D + 1, 415), (D - 48, 354), (D + 1, 293))
g['4'] = P((190, H), (370, H), (180, 290), (290, 290), (290, 430), (450, 430), (450, 290), (510, 290), (510, 150), (450, 150), (450, 0), (290, 0), (290, 150), (0, 150), (0, 285))
g['5'] = P((20, H), (D - 20, H), (D - 20, H - B), (170, H - B), (165, 440), (D - C, 440), (D, 440 - C), (D, C), (D - C, 0), (C, 0), (0, C), (0, 205), (V, 205), (V, B + 38), (V + 40, B), (D - V - 40, B), (D - V, B + 38), (D - V, 270), (D - V - 35, 305), (0, 305))
six = O(0, 0, D, H, C, C, C, C) - O(V, B - 8, D - V, 290, 35, 35, 35, 35) - O(V, 425, D + 1, H - B, 0, 0, 0, I) .difference(R(D - V, 520, D + 1, H)) - P((D + 1, 520), (D + 1, 330), (D - 95, 425), (V, 425), (V, 520))
g['6'] = six; g['9'] = affinity.rotate(six, 180, origin=(D/2, H/2))
g['7'] = P((0, H), (470, H), (470, 540), (270, 0), (85, 0), (285, H - B - 4), (0, H - B - 4))
g['8'] = O(0, 0, D, H, C, C, C, C) - O(V, 422, D - V, H - B + 8, 28, 28, 34, 34) - O(V, B - 8, D - V, 290, 34, 34, 28, 28) - P((D + 1, 415), (D - 45, 356), (D + 1, 297)) - P((-1, 415), (45, 356), (-1, 297))
g['.'] = R(0, 0, 160, 150); g[','] = P((0, 150), (160, 150), (160, 20), (70, -120), (0, -120), (30, 0), (0, 0)); g[':'] = R(0, 60, 155, 215).union(R(0, 385, 155, 540)); g['·'] = R(0, 280, 150, 430)
g['!'] = P((0, H), (185, H), (155, 230), (30, 230)).union(R(12, 0, 173, 155)); g['-'] = R(0, 282, 290, 418); g['–'] = R(0, 282, 380, 418); g['−'] = R(0, 285, 360, 415)
g['+'] = R(0, 285, 400, 415).union(R(135, 150, 265, 550)); g['/'] = line(0, -40, 230, 740, 145); g["'"] = P((0, H), (150, H), (120, 450), (30, 450)); g['’'] = g["'"]
g['?'] = (O(0, 0, 460, H, 0, 90, C, C) - O(V, 430, 460 - V, H - B, 0, 25, I, I) - R(-1, 215, 145, 480) - R(-1, -1, 145, 480) - R(310, -1, 461, 290) - R(145, 160, 311, 215) - R(145, -1, 311, 0)) - P((461, 320), (380, 290), (461, 280)); g['?'] = g['?'] - R(-1, 0, 145, 480)
g['%'] = (O(0, 380, 290, H, 70, 70, 70, 70) - R(108, 478, 182, 602)).union(O(330, 0, 620, 320, 70, 70, 70, 70) - R(438, 98, 512, 222)).union(line(170, 0, 330, H, 120)); g['('] = P((190, 780), (260, 780), (150, 600), (150, 100), (260, -80), (120, -80), (0, 90), (0, 610), (120, 780)); g[')'] = affinity.scale(g['('], -1, 1, origin=(130, 0)); g['×'] = affinity.rotate(R(0, 285, 400, 415).union(R(135, 150, 265, 550)), 45, origin=(200, 350)); g['&'] = g['8'].union(P((300, 330), (560, 0), (380, 0), (240, 180)))
SL = math.tan(math.radians(9)); SB = 26; r = 16
def smooth(s): s = s.buffer(-r, join_style='mitre').buffer(r, quad_segs=3); return s.buffer(r, join_style='mitre').buffer(-r, quad_segs=3)
glyphs, adv, cmap = {'.notdef': TTGlyphPen(None).glyph(), 'space': TTGlyphPen(None).glyph()}, {'.notdef': (400, 0), 'space': (210, 0)}, {32: 'space', 160: 'space'}
def signed(c): return sum(a[0] * b[1] - b[0] * a[1] for a, b in zip(c, c[1:] + c[:1])) / 2
for ch, s in g.items():
    w = 0
    s = smooth(unary_union([s]).buffer(0)); x0, _, x1, _ = s.bounds; w = x1 - x0; s = affinity.translate(s, SB - x0, 0); s = affinity.affine_transform(s, [1, SL, 0, 1, -SL * 300, 0]); s = s.simplify(1.2)
    pen = TTGlyphPen(None)
    for poly in (s.geoms if hasattr(s, 'geoms') else [s]):
        for i, c in enumerate([poly.exterior, *poly.interiors]):
            p = [(round(x), round(y)) for x, y in c.coords[:-1]]
            if (signed(p) > 0) == (i == 0): p.reverse()
            pen.moveTo(p[0]); [pen.lineTo(q) for q in p[1:]]; pen.closePath()
    n = 'u%04X' % ord(ch); glyphs[n] = pen.glyph(); a = round(w + 2 * SB)
    if ch.isdigit(): a = round(D + 2 * SB) # rakamlar eşit genişlikte
    adv[n] = (a, 0); cmap[ord(ch)] = n
low = {'I': 'ı', 'İ': 'i'}
for ch in g:
    l = low.get(ch, ch.lower())
    if len(l) == 1 and l != ch: cmap[ord(l)] = 'u%04X' % ord(ch)
for a, b in {'Â': 'A', 'â': 'A', 'Î': 'İ', 'î': 'İ', 'Û': 'U', 'û': 'U'}.items(): cmap[ord(a)] = 'u%04X' % ord(b)
for d in '1': # dar rakamı ortala
    n = 'u%04X' % ord(d); gl = glyphs[n]; dx = round((D - 410) / 2); gl.coordinates.translate((dx, 0))
fb = FontBuilder(1000, isTTF=True); fb.setupGlyphOrder(list(glyphs)); fb.setupCharacterMap(cmap); fb.setupGlyf(glyphs)
for n in glyphs: adv[n] = (adv[n][0], getattr(fb.font['glyf'][n], 'xMin', 0) or 0)
fb.setupHorizontalMetrics(adv); fb.setupHorizontalHeader(ascent=900, descent=-200); fb.setupNameTable({'familyName': 'Tayfa', 'styleName': 'Heavy'}); fb.setupOS2(sTypoAscender=900, sTypoDescender=-200, sTypoLineGap=0, usWinAscent=900, usWinDescent=200, sCapHeight=700); fb.setupPost()
K = {('L', 'T'): -70, ('L', 'Y'): -70, ('L', 'V'): -60, ('T', 'A'): -40, ('A', 'T'): -40, ('Y', 'A'): -55, ('A', 'Y'): -55, ('F', 'A'): -45, ('P', 'A'): -45, ('V', 'A'): -45, ('A', 'V'): -45, ('T', 'R'): 0}
nm = lambda c: 'u%04X' % ord(c); fb.addOpenTypeFeatures('languagesystem DFLT dflt; languagesystem latn dflt; feature kern {' + ''.join(f'pos {nm(a)} {nm(b)} {v};' for (a, b), v in K.items()) + '} kern;')
out = sys.argv[1]; fb.font.flavor = 'woff2'; fb.save(out); b = open(out, 'rb').read(); print(len(b), 'bayt', len(glyphs), 'karakter')
css = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'font.css')
open(css, 'w').write("/* css/font/tayfa.py üretir */\n@font-face{font-family:Tayfa;font-weight:400 900;font-display:block;src:url(data:font/woff2;base64," + base64.b64encode(b).decode() + ") format('woff2')}\n")
