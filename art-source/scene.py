from ink import *
from house import tuft, jar, pot, post

G, AU, BR, RD, BL, PU = '#17452B', '#6B3E06', '#43210F', '#6E1412', '#123E63', '#3B2163'
CI = '#4E9DBD'

def cloud(x, y, s, f='#FFFFFF'):
    m = mat(x, y, 0, s)
    d = 'M-30 8C-40 8 -41 -5 -30 -6C-30 -17 -13 -21 -7 -12C-1 -21 17 -18 18 -7C29 -9 34 7 23 8Z'
    return sh(xf(d, m), f, CI, 1.6, '#D9F1FA', (x - 5 * s, y - 6 * s), .9, (.3, .8)) + P(xf(lens3(-24, 1, -20, -5, -14, -6, -10, -4, 1.2) + lens3(-2, -8, 3, -12, 9, -11, 12, -7, 1.2), m), CI, 'opacity="0.6"')

def sun(x, y, r):
    o = P(' '.join(lens(x + math.cos(a) * r * 1.28, y + math.sin(a) * r * 1.28, x + math.cos(a) * r * 1.5, y + math.sin(a) * r * 1.5, x + math.cos(a) * r * (1.86 if i % 2 else 1.64), y + math.sin(a) * r * (1.86 if i % 2 else 1.64), 1.7) for i, a in enumerate([k * math.pi / 6 for k in range(12)])), '#F2A51E')
    return o + sh(ell(x, y, r), '#FFD94F', AU, 1.8, '#F9B52E', (x - r * .25, y - r * .3), .88, (.4, .9)) + P(lens3(x - r * .7, y, x - r * .7, y - r * .4, x - r * .35, y - r * .72, x, y - r * .76, 1.7), '#FFFFFF', 'opacity="0.9"')

def palm(x, y, s=1):
    """ต้นมะพร้าว"""
    m = mat(x, y, 0, s)
    o = tube(xf('M0 0C3 -20 -4 -40 4 -62', m), 6 * s, '#C98A45', BR, 1.5, '#EBB873') + P(' '.join(xf(lens(-3 + k * .1, -8 - k * 9, 1, -6.500 - k * 9, 5 - k * .1, -8.500 - k * 9, 1), m) for k in range(6)), BR)
    for a, L, c in ((-100, 34, 1), (92, 34, 1), (-66, 36, 0), (60, 36, 0), (-128, 26, 1), (124, 26, 1), (-30, 32, 0), (24, 32, 0)):
        q = mat(*_p(m, 4, -62), a, s)
        d = f'M0 0C-5 {-L * .3} -7 {-L * .7} 3 {-L}C4 {-L * .8} 9 {-L * .5} 0 0Z' if a < 0 else f'M0 0C5 {-L * .3} 7 {-L * .7} -3 {-L}C-4 {-L * .8} -9 {-L * .5} 0 0Z'
        o += sh(xf(d, q), '#6DBB3F' if c else '#8ED45B', G, 1.500, '#3F9A3C' if c else '#5CB040', _p(q, 0, -L * .6), .84, (.3, .7)) + P(xf(lens(0, -1, -2 if a < 0 else 2, -L * .5, 1.500 if a < 0 else -1.500, -L * .9, .900), q), G)
    return o + ''.join(sh(ell(*_p(m, a, b), 3.600 * s), '#A9693A', BR, 1.300, '#7A4524', _p(m, a - 1, b - 1), .78, (.2, .5)) for a, b in ((0, -57), (8, -57), (4, -54)))

def _p(m, x, y):
    a, b, c, e, tx, ty = m
    return (a * x + c * y + tx, b * x + e * y + ty)

def banana(x, y, s=1):
    m = mat(x, y, 0, s)
    o = tube(xf('M0 0C1 -10 0 -20 1 -28', m), 8 * s, '#B9D86A', G, 1.500, '#DDF2A0')
    for a, L in ((-78, 30), (76, 30), (-46, 36), (44, 36), (-14, 38), (16, 34)):
        q = mat(*_p(m, 1, -27), a, s)
        d = f'M0 0C-8 {-L * .2} -9 {-L * .7} 0 {-L}C9 {-L * .7} 8 {-L * .2} 0 0Z'
        o += sh(xf(d, q), '#7CC94F', G, 1.500, '#4FA23E', _p(q, -1.500, -L * .6), .85, (.3, .7))
        o += P(' '.join(xf(t, q) for t in [lens(0, 0, .6, -L * .5, 0, -L * .92, 1)] + [lens(0, -L * t, k * 3, -L * (t + .04), k * 6.400, -L * (t + .1), .600) for t in (.25, .45, .65) for k in (-1, 1)]), G)
    return o

def bush(x, y, s, f='#6DBB3F', d='#4C9A33'):
    m = mat(x, y, 0, s)
    return sh(xf('M-22 0C-30 -8 -22 -18 -14 -16C-12 -26 4 -28 8 -19C18 -23 27 -12 21 0Z', m), f, G, 1.600, d, (x - 4 * s, y - 13 * s), .88, (.3, .8)) + P(xf(lens(-14, -8, -10, -12, -5, -10, 1) + lens(2, -10, 7, -14, 12, -11, 1) + lens(-4, -4, 0, -7, 5, -5, .900), m), G, 'opacity="0.7"')

def fence(x0, x1, y, step=17):
    o = ''
    for yy in (y - 13, y - 6):
        o += sh(rrect(x0, yy, x1 - x0, 3.600, 1), '#EBB873', BR, 1.300, None, None, 1, (.2, .6))
    x = x0 + 4
    while x < x1 - 4:
        o += sh(f'M{x} {y}V{y - 16}L{x + 3} {y - 20}L{x + 6} {y - 16}V{y}Z', '#F7D59B', BR, 1.300, '#D9A45B', (x + 2, y - 12), .8, (.3, .6))
        x += step
    return o

def hills(w, y, far, near, h):
    o = sh(far, '#8CCFA8', '#3F8A68', 1.500, '#6FB891', (w * .4, y - 30), .97, (0, .6))
    o += P(' '.join(lens3(a, b, a + 14, b - 6, a + 30, b - 8, a + 46, b - 5, 1) for a, b in ((20, y - 14), (118, y - 9), (236, y - 18), (318, y - 13))), '#3F8A68', 'opacity="0.55"')
    return o + sh(near, '#A5D964', G, 1.600, None, None, 1, (0, 0))

def farm():
    o = '<rect width="390" height="142" fill="#BDE8F7"></rect>'
    o += sun(246, 60, 11.500) + cloud(101, 68, .44) + cloud(289, 75, .36)
    o += hills(390, 122, 'M-60 132C-34 128 -18 120 -4 112C40 80 92 84 140 104C196 78 270 74 394 104C412 109 432 118 450 128V176H-60Z', 'M-4 124C70 104 170 118 236 114C300 108 350 112 394 120V146H-4Z', 142)
    for i in range(4):
        o += P(lens3(150 + i * 8, 121 + i * 4, 210, 117 + i * 5, 268, 117 + i * 5, 316 + i * 6, 121 + i * 4, .900), G, 'opacity="0.35"')
    o += palm(28, 129, .98) + bush(8, 130, .72) + banana(62, 130, .74) + tuft(35, 133, .70) + tuft(56, 133, .62) + tuft(68.500, 133, .66)
    return o + tuft(98, 131, .72) + tuft(268, 130, .72) + bush(386, 130, .7)

def hero():
    o = '<rect width="390" height="216" fill="#BDE8F7"></rect>'
    o += sun(80, 74, 17) + cloud(322, 76, .80) + cloud(146, 56, .42) + cloud(262, 54, .38)
    o += hills(390, 190, 'M-60 196C-38 186 -20 170 -4 156C60 104 124 112 184 142C246 104 318 102 394 146C412 157 430 172 450 184V250H-60Z', 'M-4 184C90 160 300 160 394 184V220H-4Z', 216)
    o += palm(34, 196, 1.12) + banana(352, 196, .98) + bush(8, 198, .8) + bush(386, 198, .8) + tuft(42, 200, .85) + tuft(344, 200, .80) + tuft(360, 200.500, .85)
    return o + P(' '.join(lens3(60 + i * 14, 200 + i * 5, 140, 194 + i * 6, 250, 194 + i * 6, 330 - i * 14, 200 + i * 5, 1) for i in range(3)), G, 'opacity="0.35"') + tuft(64, 206, .9) + tuft(326, 207, .9)

def star(x, y, r):
    q = [(x + math.cos(-math.pi / 2 + math.pi * i / 5) * r * (1 if i % 2 == 0 else .48), y + math.sin(-math.pi / 2 + math.pi * i / 5) * r * (1 if i % 2 == 0 else .48)) for i in range(10)]
    return 'M' + 'L'.join(f'{n(a)} {n(b)}' for a, b in q) + 'Z'

def room():
    SLT = '#2E3742'
    WL, WD, WI = '#DCCBF7', '#CDB8F0', '#5E458C'
    o = f'<rect width="390" height="236" fill="{WL}"></rect>'
    o += ''.join(f'<rect x="{x}" width="15" height="186" fill="{WD}"></rect>' for x in range(8, 390, 30))
    # ราวแขวนเสื้อ: ราวยึดผนังสองจุด ไม้แขวนสามอัน ห่างกันไม่ซ้อน
    T = 'M-3.600 0C-2 2.600 2 2.600 3.600 0L7.200 1.400L11.400 8L7.600 11.200L6 9.400V26.500C2 27.900 -2 27.900 -6 26.500V9.400L-7.600 11.200L-11.400 8L-7.200 1.400Z'
    D = 'M-4.200 0C-2.400 3.400 2.400 3.400 4.200 0L6.600 1L6 10.500L10.600 29.500C4 31.800 -4 31.800 -10.600 29.500L-6 10.500L-6.600 1Z'
    o += tube('M9 70H81', 3.200, '#EBB873', BR, 1.400) + ''.join(sh(ell(x, 70, 3.400), '#FFD94F', AU, 1.300, '#EBA31F', 1, (-.700, -.700), (.200, .500)) for x in (9, 81))
    for x, q, c, d, i in ((22, T, '#FF9FC0', '#E0708F', '#8E2A4E'), (45, D, '#8FD8F7', '#4DAEE5', BL), (68, T, '#FFE07A', '#EBB13C', AU)):
        o += S(f'M{x} 80V77.200C{x} 75.400 {x + 2.800} 75.200 {x + 2.800} 72.600C{x + 2.800} 70.600 {x + 1.200} 69.400 {x - .600} 69.600', SLT, 1.700)
        o += sh(xf(q, mat(x, 79.500)), c, i, 1.500, d, 1, (-1.300, -1.500), (.300, .700))
        o += sh(star(x, 93.500, 4.200), '#FFFFFF', i, 1, None, None, 1, (0, 0)) if q is T and x < 50 else P(' '.join(ell(x + a, y, 1.200) for a, y in ((-3, 97), (3, 99), (-5, 104), (1, 105), (6, 106))), '#FFFFFF') if q is D else S(f'M{x - 6} 91H{x + 6}M{x - 6} 96H{x + 6}', '#FFFFFF', 1.800)
    # หน้าต่าง (อยู่ต่ำพอให้จอเตี้ยเห็นเกือบทั้งบาน)
    v = sh(rrect(268, 12, 92, 74, 6), '#F7D59B', BR, 2, '#DDA45E', (300, 34), .94) + sh(rrect(276, 20, 76, 58, 3), '#BDE8F7', BR, 1.500, None, None, 1, (0, 0))
    v += cloud(300, 38, .42) + sh('M277 66C292 54 308 58 318 64C330 54 342 56 351 62V77H277Z', '#A5D964', G, 1.200, None, None, 1, (0, 0)) + sh(rrect(311, 20, 5, 58, 1), '#F7D59B', BR, 1.300, None, None, 1, (.2, .4))
    for d, x in ((f'M262 10C264 40 268 64 260 92C272 92 284 84 286 60C288 40 290 22 296 10Z', 270), (f'M366 10C364 40 360 64 368 92C356 92 344 84 342 60C340 40 338 22 332 10Z', 356)):
        v += sh(d, '#FF9FB6', '#8E2A4E', 1.700, '#E06F90', (x, 34), .88, (.3, .8))
    v += P(' '.join([lens3(272, 14, 274, 40, 276, 60, 270, 86, 1.200), lens3(282, 14, 283, 36, 282, 56, 278, 76, 1), lens3(356, 14, 354, 40, 352, 60, 358, 86, 1.200), lens3(346, 14, 345, 36, 346, 56, 350, 76, 1)]), '#8E2A4E', 'opacity="0.7"')
    v += tube('M254 10H374', 3.600, '#EBB873', BR, 1.500) + ''.join(sh(ell(x, 10, 3.600), '#FFD94F', AU, 1.300, '#EBA31F', (x - 1, 9), .76, (.2, .5)) for x in (252, 376))
    o += f'<g transform="translate(0 24)">{v}</g>'
    # พื้น + พรม
    o += sh('M-4 184H394V240H-4Z', '#E0A468', BR, 1.900, None, None, 1, (0, 0)) + sh('M-4 178H394V186H-4Z', '#FFF3DF', BR, 1.500, None, None, 1, (0, 0))
    o += P(' '.join([lens(-4, y, 190, y + .600, 394, y, .900) for y in (198, 213, 228)] + [lens(x, y, x + .6, y + 7, x, y + 14, .900) for x, y in ((60, 199), (190, 199), (330, 199), (120, 214), (260, 214), (40, 229), (210, 229), (350, 229))]), BR, 'opacity="0.55"')
    o += sh(ell(214, 217, 156, 17), '#FF8FAB', '#6B0F2A', 1.900, None, None, 1, (.3, 1.200)) + S(ell(214, 216.500, 144, 13), '#FFE3EA', 2.200, 'stroke-dasharray="7 6"')
    return o

def awning():
    o, w = '', 39
    for i in range(10):
        a = i % 2 == 0
        x = i * w
        o += sh(f'M{x} 0H{x + w}V36C{x + w} 62 {x} 62 {x} 36Z', '#F2604A' if a else '#FFFFFF', RD if a else '#5B4636', 1.900, '#CF3D2F' if a else '#E1D9CC', (x + w * .4, 14), .9, (.3, 1.300))
        o += P(lens3(x + 7, 4, x + 6, 18, x + 6, 28, x + 8, 40, 1.500), '#FFFFFF' if a else '#F1EADF', 'opacity="0.55"')
    return o + sh('M-4 -4H394V6H-4Z', '#B9783A', BR, 1.800, None, None, 1, (0, .8))

def field():
    """พื้นสวนรอบแปลง: หญ้าและดอกไม้"""
    o = '<rect width="390" height="560" fill="#A5D964"></rect>'
    o += ''.join(f'<path d="M-10 {y}C90 {y - 16} 300 {y - 16} 400 {y}V{y + 34}C300 {y + 18} 90 {y + 18} -10 {y + 34}Z" fill="#98CF55"></path>' for y in range(26, 560, 68))
    r = lambda i, k: ((i * 73 + k * 37) % 101) / 101
    for i in range(30):
        x = (6 if i % 2 else 380) + (r(i, 1) - .5) * 14
        y = 22 + i * 15.5
        o += P(' '.join(lens(x + d, y, x + d * 1.500, y - 4, x + d * 2.100, y - 7 - r(i, 2) * 3, .9) for d in (-2, 0, 2)), '#4C9A33')
    for i, (x, y, c) in enumerate(((8, 66, '#FFFFFF'), (381, 98, '#FFE07A'), (9, 176, '#FF9FC0'), (382, 214, '#FFFFFF'), (8, 292, '#FFE07A'), (381, 330, '#FF9FC0'), (10, 402, '#FFFFFF'), (380, 424, '#FFE07A'))):
        o += tube(f'M{x} {y + 9}V{y + 2}', 1.200, '#6DBB3F', G, .800) + _flower(x, y, c)
    return o

def _flower(x, y, c):
    from ink import flower
    return flower(x, y, 4.400, c, '#FFB03C' if c != '#FFE07A' else '#E8741A', '#5B4636', 5, 10, 1, None)

SCENE = dict(field=(field, '0 0 390 560'), farm=(farm, '0 0 390 142'), hero=(hero, '0 0 390 216'), room=(room, '0 0 390 236'), awning=(awning, '0 0 390 62'))
