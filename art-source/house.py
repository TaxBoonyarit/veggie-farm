from ink import *

G, AU, BR, RD, BL, SL = '#17452B', '#6B3E06', '#43210F', '#6E1412', '#123E63', '#2E3742'

def tuft(x, y, s=1, f='#6DBB3F'):
    o = ''
    for r, h in ((-34, 8), (-12, 11), (12, 11.5), (34, 8)):
        m = mat(x, y, r, s)
        o += sh(xf(f'M-1.6 0C-2.4 -4 -1 -8 0 {-h}C1 -8 2.4 -4 1.6 0Z', m), f, G, .9, None, None, 1, (.2, .5))
    return o

def jar(x, y, s=1):
    """โอ่งน้ำ"""
    m = mat(x, y, 0, s)
    o = sh(xf('M-9 -18C-15 -12 -14 -2 -8 0L8 0C14 -2 15 -12 9 -18Z', m), '#C9743C', BR, 1.6, '#9A4F22', (x - 4 * s, y - 11 * s), .8)
    o += sh(xf(ell(0, -18, 10, 3), m), '#E39A5C', BR, 1.5, None, None, 1, (.2, .4)) + P(xf(ell(0, -18, 6.8, 1.6), m), '#4DAEE5')
    return o + P(xf(lens(-12, -10, 0, -7.4, 12, -10, .8), m), BR) + P(xf(lens(-8.6, -14, -11, -10, -9.4, -5, 1.1), m), '#FFFFFF', 'opacity="0.7"')

def pot(x, y, s=1, c='#FF7FA8'):
    m = mat(x, y, 0, s)
    o = ''
    for r in (-38, -8, 26):
        o += leaf(x, y - 9 * s, r, 14 * s, 4.4 * s, '#55B14A', G, '#2F8A3E', 1.1, None, 0)
    o += flower(x - 6 * s, y - 20 * s, 4.2 * s, c, '#FFD24A', '#8E2A4E', 5, 10, .9) + flower(x + 6 * s, y - 21 * s, 4.4 * s, c, '#FFD24A', '#8E2A4E', 5, 40, .9)
    o += sh(xf('M-7 -10H7L5 0H-5Z', m), '#D9743C', BR, 1.4, '#A9501F', (x - 2, y - 6 * s), .78) + sh(xf(rrect(-8.4, -12.6, 16.8, 4, 1.4), m), '#EE955A', BR, 1.3, None, None, 1, (.2, .4))
    return o

def windowx(x, y, w, h, frame='#F3C27F', ink=BR, lit='#FFE9A8'):
    o = sh(rrect(x, y, w, h, 1.2), frame, ink, 1.4, None, None, 1, (.3, .7)) + P(rrect(x + 2, y + 2, w - 4, h - 4, .6), lit, f'stroke="{ink}" stroke-width="0.9"')
    o += P(lens(x + w / 2, y + 2, x + w / 2 + .2, y + h / 2, x + w / 2, y + h - 2, .8) + lens(x + 2, y + h / 2, x + w / 2, y + h / 2 + .2, x + w - 2, y + h / 2, .8), ink)
    return o + P(lens(x + 3.4, y + h / 2 - 1.4, x + 4.4, y + 4, x + w / 2 - 1.6, y + 3.2, .9), '#FFFFFF')

def post(x, y0, y1, w=5.4, f='#A9693A', d='#7A4524'):
    return sh(rrect(x - w / 2, y0, w, y1 - y0, 1), f, BR, 1.5, d, (x - 1, y0 + 6), .82, (.4, .7)) + P(lens(x + .4, y0 + 4, x + .9, (y0 + y1) / 2, x + .3, y1 - 4, .6), BR, 'opacity="0.6"')

def planks(x0, x1, ys, w=.8, op=.6):
    return P(' '.join(lens(x0, y, (x0 + x1) / 2, y + .6, x1, y, w) for y in ys), BR, f'opacity="{op}"')

def steps(cx, y0, y1, k, w0, w1, f='#D99A5B', d='#A9693A'):
    o = ''
    for i in range(k):
        t = i / k
        h = (y1 - y0) / k
        w = w0 + (w1 - w0) * t
        o += sh(rrect(cx - w / 2, y0 + i * h, w, h + .6, .9), f, BR, 1.3, d, (cx - w * .2, y0 + i * h), .84, (.3, .6))
    return o

def h1():
    """กระท่อมไม้ไผ่มุงจาก"""
    o = jar(148, 130, .95) + tuft(46, 131, .9)
    o += sh('M64 78H136V130H64Z', '#E9C27A', BR, 2, '#C99A4C', (88, 96), .9)
    for i, x in enumerate(range(71, 134, 9)):
        o += P(lens(x, 82, x + .7, 105, x, 129, .9), BR, 'opacity="0.75"') + P(lens(x - 7, 92 + (i % 3) * 9, x - 3.5, 93.4 + (i % 3) * 9, x, 92 + (i % 3) * 9, .7), BR, 'opacity="0.75"')
    o += sh('M88 92C88 86 112 86 112 92V130H88Z', '#6B3A20', BR, 1.8, '#4A2514', (96, 104), .84)
    o += sh('M88 91C90 88 98 87 100 88C99 98 95 105 88 109Z', '#F2604A', RD, 1.4, '#C93327', (92, 93), .8) + sh('M112 91C110 88 102 87 100 88C101 98 105 105 112 109Z', '#F2604A', RD, 1.4, '#C93327', (107, 93), .8)
    o += windowx(68, 96, 14, 14) + windowx(118, 96, 14, 14)
    o += steps(100, 126, 134, 2, 28, 36)
    # หลังคาจาก: ซ้อนสามชั้น ชายเป็นริ้ว
    def tier(xl, xr, y, tl, tr, ty, k, f, d):
        pts = []
        for i in range(k * 2 + 1):
            t = i / (2 * k)
            j = ((i * 37 + k * 11) % 17) / 16  # ปอยหญ้ายาวสั้นไม่เท่ากัน เหมือนมุงมือ
            pts.append((xr + (xl - xr) * t + (j - .5) * (1.600 if 0 < i < 2 * k else 0), y + ((3.400 + 2.600 * j) if i % 2 else j * .900) + 3 * math.sin(math.pi * t)))
        p = f'M{tl} {ty}Q{(tl + tr) / 2} {ty - 3} {tr} {ty}L' + 'L'.join(f'{n(a)} {n(b)}' for a, b in pts) + 'Z'
        q = sh(p, f, AU, 1.9, d, ((tl + tr) / 2 - 8, ty + 2), .9)
        v = []
        for i in range(1, k * 2):
            t = i / (2 * k)
            a, b = tr + (tl - tr) * t, xr + (xl - xr) * t
            v.append(lens(a, ty + 3 + (i % 3) * 2, (a + b) / 2 + 1, (ty + y) / 2, b, y - 1 + (i % 2) * 3, .95 if i % 2 else .6))
        return q + P(' '.join(v), AU, 'opacity="0.8"')
    o += tier(48, 152, 86, 62, 138, 66, 13, '#E3B54A', '#B98A24')
    o += tier(58, 142, 70, 72, 128, 50, 11, '#EFC65E', '#C99A30')
    o += tier(68, 132, 54, 84, 116, 36, 8, '#F7D574', '#D9AC3C')
    o += tube('M82 36C90 33 110 33 118 36', 4.4, '#D99A5B', BR, 1.4, '#F7D59B')
    return o + tuft(60, 132, .8) + tuft(138, 133, .7)

def h2():
    """บ้านไม้หลังคาแดง"""
    o = ''.join(post(x, 104, 130, 7) for x in (56, 144))
    o += sh(rrect(44, 104, 112, 7, 1.6), '#A9693A', BR, 1.8, '#7A4524', (80, 106), .92)
    o += sh('M50 62H150V104H50Z', '#EBAE6C', BR, 2, '#C98645', (84, 78), .92) + planks(51, 149, (71, 80, 89, 97))
    o += sh('M88 76H112V104H88Z', '#8A5228', BR, 1.9, '#643817', (96, 86), .84) + P(lens(100, 77, 100.6, 90, 100, 103, .9), BR) + P(ell(107, 91, 1.5), '#FFD24A', f'stroke="{BR}" stroke-width="0.7"')
    o += windowx(60, 74, 19, 18) + windowx(121, 74, 19, 18)
    for x in (56, 80, 117, 141):
        o += sh(rrect(x - 1, 73, 5, 20, .8), '#3F9A87', '#0F3F3A', 1.2, '#2A7466', (x, 78), .8, (.2, .5)) + P(' '.join(lens(x - .4, y, x + 1.5, y + .3, x + 3.4, y, .5) for y in (77, 80, 83, 86, 89)), '#0F3F3A')
    o += steps(100, 104, 133, 4, 26, 38)
    o += sh('M100 16L166 66H34Z', '#E0523E', RD, 2.3, '#B4352A', (92, 38), .9)
    o += P(' '.join(lens(100 - 11.5 * i - 4, 24 + 8.7 * i, 100, 27.5 + 8.9 * i, 100 + 11.5 * i + 4, 24 + 8.7 * i, 1.1) for i in range(1, 5)), RD, 'opacity="0.8"')
    o += P(' '.join(lens(100 + (j - i / 2 + .0) * 14, 26 + 8.6 * i, 100 + (j - i / 2) * 14 + .4, 30 + 8.6 * i, 100 + (j - i / 2) * 14, 33.6 + 8.6 * i, .8) for i in range(1, 5) for j in range(i + 1)), RD, 'opacity="0.7"')
    o += tube('M31 67L100 14L169 67', 4.8, '#F3C27F', BR, 1.5, '#FFE9B8')
    o += sh(ell(100, 47, 7.4), '#FFE9A8', BR, 1.7, '#F5CE66', (98, 45), .8, (.3, .7)) + P(lens(100, 40, 100.2, 47, 100, 54, .8) + lens(93, 47, 100, 47.2, 107, 47, .8), BR)
    return o + pot(76, 132, .82) + pot(125, 132, .82, '#FFD24A') + tuft(42, 131, .9) + tuft(160, 131, .9)

def tiles(d_top, d_bot, rows, k, c, op=.65):
    """แนวกระเบื้องโค้งระหว่างขอบบนกับขอบล่าง: (x0,x1,y)"""
    (a0, a1, ay), (b0, b1, by) = d_top, d_bot
    v = []
    for i in range(1, rows + 1):
        t = i / (rows + 1)
        x0, x1, y = a0 + (b0 - a0) * t, a1 + (b1 - a1) * t, ay + (by - ay) * t
        m = k
        for j in range(m):
            u0, u1 = x0 + (x1 - x0) * j / m, x0 + (x1 - x0) * (j + 1) / m
            v.append(lens(u0, y, (u0 + u1) / 2, y + 3.4, u1, y, .75))
    return P(' '.join(v), c, f'opacity="{op}"')

def h3():
    """บ้านใต้ถุนสูง มีชาน"""
    o = ''.join(post(x, 90, 130, 6.4) for x in (32, 74, 118, 166))
    for x0, x1 in ((34.500, 42), (71.500, 64)):
        o += P(brush([(x0, 97), ((x0 + x1) / 2, 101), (x1, 106)], 3, 1, 1), BR) + P(brush([(x0, 97), ((x0 + x1) / 2, 101), (x1, 106)], 1.400, 1, 1), '#E8C48A')
    o += sh('M41 104C45 112 61 112 65 104C67 107 66 111 63 114C57 119 49 119 43 114C40 111 39 107 41 104Z', '#7CC0F7', BL, 1.500, '#4A94DB', (50, 109), .84) + P(' '.join(lens(x, 110, x + .4, 113.500, x, 117 - abs(53 - x) * .2, 1.100) for x in (46, 53, 60)), '#FFFFFF') + P(lens3(42, 106, 47, 111.500, 59, 111.500, 64, 106, 1), BL)
    o += jar(96, 130, .92)
    o += sh(rrect(20, 84, 158, 7.4, 1.6), '#A9693A', BR, 1.9, '#7A4524', (80, 86), .94) + planks(22, 176, (87.6,), .9)
    o += sh('M32 46H126V84H32Z', '#EBAE6C', BR, 2, '#C98645', (64, 62), .92) + planks(33, 125, (54, 62, 70, 77))
    o += windowx(40, 54, 20, 18) + windowx(98, 54, 20, 18)
    o += sh('M69 54H89V84H69Z', '#8A5228', BR, 1.8, '#643817', (76, 64), .84) + P(lens(79, 55, 79.6, 70, 79, 83, .9), BR)
    o += sh(rrect(39, 72, 22, 5, 1.2), '#D9743C', BR, 1.3, None, None, 1, (.2, .5)) + ''.join(flower(x, 69.5, 3.5, c, '#FFD24A', '#8E2A4E', 5, 10, .8) for x, c in ((43, '#FF8FA8'), (50, '#FFFFFF'), (57, '#FF8FA8')))
    o += post(172, 58, 85, 5) + ''.join(sh(rrect(x - 1.5, 70, 3, 15, .7), '#D99A5B', BR, 1.1, None, None, 1, (.2, .4)) for x in (161, 168)) + sh(rrect(156, 67, 19, 4.4, 1.2), '#E3A35C', BR, 1.5, '#BE7A38', (162, 68), .9, (.3, .6)) + post(157, 66, 85, 4) + post(131, 66, 85, 4) + sh(rrect(126, 67, 7, 4.4, 1.2), '#E3A35C', BR, 1.4, None, None, 1, (.2, .5))
    a = 'M58 8H102L142 50H16Z'
    b = 'M134 42H176L188 62H120Z'
    o += sh(b, '#5CB7A4', '#0F3F3A', 2, '#3A8F7E', (148, 48), .9) + tiles((134, 176, 42), (120, 188, 62), 2, 7, '#0F3F3A') + tube('M133 41H177', 3.6, '#F3C27F', BR, 1.3, '#FFE9B8')
    o += sh(a, '#46A591', '#0F3F3A', 2.3, '#2C7C6C', (70, 22), .92) + tiles((58, 102, 8), (16, 142, 50), 4, 10, '#0F3F3A')
    o += tube('M56 7H104', 4.6, '#F3C27F', BR, 1.5, '#FFE9B8')
    o += tube('M135 88L146 131', 3.6, '#D99A5B', BR, 1.4) + tube('M153 88L164 131', 3.6, '#D99A5B', BR, 1.4)
    o += ''.join(sh(rrect(135.5 + i * 2.3, 94 + i * 8.6, 20, 4, .9), '#EBB873', BR, 1.2, None, None, 1, (.3, .6)) for i in range(4))
    return o + tuft(24, 131, .9) + tuft(124, 132, .8) + pot(186, 132, .72)

def gable(cx, top, bot, half, hook):
    """จั่วเรือนไทย: หน้าจั่วไม้ ปั้นลมไม้สักเรียบ ปลายงอนเฉพาะด้านนอก (hook = -1 ซ้าย, 1 ขวา)"""
    x0, x1 = cx - half, cx + half
    side = lambda k: f'C{cx - half * k * 1.0} {top + (bot - top) * .5} {cx - half * (k + .38)} {bot - 9} {x0} {bot}'
    d = f'M{cx} {top}C{cx - half * .2} {top + (bot - top) * .5} {cx - half * .58} {bot - 9} {x0} {bot}H{x1}C{cx + half * .58} {bot - 9} {cx + half * .2} {top + (bot - top) * .5} {cx} {top}Z'
    o = sh(d, '#D98650', BR, 2, '#B5622F', (cx - 6, bot - 14), .88)
    v = [lens(cx, top + 8, cx + .4, (top + bot) / 2, cx, bot - 1, 1.100)]
    for k in (.16, .34, .52, .7):
        for q in (-1, 1):
            v.append(lens(cx + q * half * k, bot - (bot - top) * (1 - k) ** 1.900 * .94, cx + q * half * k + .3, bot - 6, cx + q * half * k, bot - 1, .800))
    v += [lens(cx - half * .3, bot - 14, cx, bot - 13.600, cx + half * .3, bot - 14, 1), lens(cx - half * .66, bot - 5.500, cx, bot - 5, cx + half * .66, bot - 5.500, 1)]
    o += P(' '.join(v), BR, 'opacity="0.7"')
    for q in (-1, 1):
        p = bez((cx, top - 2), (cx + q * half * .2, top + (bot - top) * .5), (cx + q * half * .58, bot - 9), (cx + q * (half + 1), bot), 9)
        if q == hook:
            p += [(cx + q * (half + 6), bot - 2), (cx + q * (half + 9), bot - 7)]
        # แนวกระเบื้องโผล่เหนือปั้นลม + ไม้ปั้นลม
        o += P(brush([(x, y - 2.200) for x, y in p[:10]], 7.600, .6, .7), BR) + P(brush([(x, y - 2.400) for x, y in p[:10]], 4.400, .6, .7), '#F07A3C')
        o += P(brush(p, 7.200, .75, .14 if q == hook else .8), BR) + P(brush(p, 4, .8, .14 if q == hook else .8), '#8A4A28') + P(brush([(x - .3, y - .9) for x, y in p[1:9]], 1.300), '#D99A5B')
    return o + sh(f'M{cx - 3.600} {top + 5}C{cx - 3} {top - .5} {cx - 1.300} {top - 4} {cx} {top - 10}C{cx + 1.300} {top - 4} {cx + 3} {top - .5} {cx + 3.600} {top + 5}C{cx + 1.500} {top + 6.500} {cx - 1.500} {top + 6.500} {cx - 3.600} {top + 5}Z', '#A85C32', BR, 1.400, '#5F2E16', 1, (-.700, -.600), (.3, .6))

def h4():
    """เรือนไทยหมู่"""
    o = ''.join(post(x, 92, 130, 6.4, '#9A4A2A', '#6B2F1C') for x in (22, 62, 138, 178))
    o += pot(42, 132, .92) + pot(158, 132, .92) + jar(16, 131, .7)
    o += sh(rrect(8, 86, 184, 7.6, 1.8), '#9A4A2A', BR, 1.9, '#6B2F1C', (80, 88), .95) + planks(10, 190, (89.6,), .9)
    o += sh('M84 50H116V86H84Z', '#8E3D22', BR, 1.8, '#6B2A16', (96, 68), .9) + sh('M92 64H108V86H92Z', '#FFE9A8', BR, 1.4, '#F5CE66', (98, 72), .84, (0, 0)) + P(lens(100, 65, 100.4, 76, 100, 86, .9), BR)
    for cx in (54, 146):
        o += sh(f'M{cx - 32} 50H{cx + 32}V86H{cx - 32}Z', '#C9603A', BR, 2, '#9A4326', (cx - 8, 64), .92)
        v = [lens(cx - 31, y, cx, y + .4, cx + 31, y, .8) for y in (59, 77)] + [lens(x, 51, x + .4, 68, x, 85, .7) for x in (cx - 21, cx - 10.6, cx + 10.6, cx + 21)]
        o += P(' '.join(v), BR, 'opacity="0.7"')
        o += windowx(cx - 9.4, 59, 18.8, 19, '#FFD24A') + ''.join(sh(rrect(x, 58, 7, 21, .8), '#E3863C', BR, 1.2, '#B9601F', (x + 2, 64), .8, (.2, .5)) for x in (cx - 18, cx + 11))
    # หลังคาเชื่อมสองเรือน
    o += sh('M88 38H112L118 56H82Z', '#F07A3C', BR, 1.8, '#C9501F', (96, 42), .9) + tiles((88, 112, 38), (82, 118, 56), 2, 5, BR) + tube('M87 37H113', 3, '#8A4A28', BR, 1.200)
    o += gable(54, 8, 54, 44, -1) + gable(146, 8, 54, 44, 1)
    # รางน้ำไม้ตรงที่ชายคาสองเรือนมาบรรจบ
    o += sh('M94 48.500H106L104.600 56.500H95.400Z', '#8A4A28', BR, 1.600, '#5F2E16', 1, (-.800, -1), (.300, .600)) + P(lens(96, 51, 100, 51.500, 104, 51, .8), '#D99A5B')
    o += ''.join(sh(rrect(x - 1.5, 76, 3, 11, .7), '#FFD24A', AU, 1.1, None, None, 1, (.2, .4)) for x in (88, 112)) + sh(rrect(85, 73, 8, 3.4, 1), '#FFD24A', AU, 1.2, None, None, 1, (.2, .4)) + sh(rrect(107, 73, 8, 3.4, 1), '#FFD24A', AU, 1.2, None, None, 1, (.2, .4))
    o += steps(100, 93, 133, 5, 24, 42, '#D9743C', '#A9501F')
    return o + tuft(74, 133, .8) + tuft(126, 133, .8)

HOUSE = {1: h1, 2: h2, 3: h3, 4: h4}

SO = '#2A130A'

def soil(dry):
    top, side, ln, hi = ('#BD7E4F', '#8E5631', '#6B3A1E', '#DBA778') if dry else ('#6B3F27', '#46261A', '#2F160D', '#8F5A39')
    # ฐานเริ่มใต้ผิวดิน ข้างแปลงจึงเป็นเส้นเดียวต่อเนื่อง ไม่มีบ่าโผล่
    o = sh('M3.300 30V78C3.300 88 10.500 94 19 94H93C101.500 94 108.700 88 108.700 78V30Z', side, SO, 2.4, None, None, 1, (0, 1)) + sh(rrect(2.5, 2.5, 107, 82, 15), top, SO, 2.2, None, None, 1, (0, 0))
    for y in (19, 38, 57, 75):
        o += P(brush([(12, y), (26, y - 2.4), (42, y + .6), (58, y - 2), (75, y + .8), (90, y - 1.6), (100, y)], 5.4, .3, .3), ln, 'opacity="0.55"')
        o += P(brush([(14, y - 4), (28, y - 6.2), (43, y - 3.4), (58, y - 6), (74, y - 3.6), (89, y - 5.8), (98, y - 4.4)], 1.7), hi, 'opacity="0.8"')
    return o

def cracks():
    ln = '#6B3A1E'
    o = P(' '.join([brush([(30, 24), (34, 29), (31, 33), (36, 38)], 1.6), brush([(78, 44), (74, 49), (79, 53), (76, 58)], 1.6), brush([(52, 62), (57, 66), (55, 71)], 1.4)]), ln)
    return o + ''.join(sh(ell(x, y, a, b, r), '#E9D3B4', '#5A3018', 1, '#B99B78', (x - .8, y - .7), .76, (.2, .4)) for x, y, a, b, r in ((22, 47, 4, 2.9, 10), (89, 28, 3.4, 2.5, -15), (66, 29, 2.6, 2, 0)))

def humus():
    """เศษฟางและดินร่วน"""
    v = [(22, 30, 18), (55, 13, -14), (90, 29, 28), (38, 50, -28), (74, 66, 12), (28, 68, -8), (63, 32, 40), (92, 52, -30)]
    o = ''
    for i, (x, y, r) in enumerate(v):
        m = mat(x, y, r)
        o += P(xf(lens(-4.600, 0, 0, -1.300, 4.600, .3, 1.500), m), '#D9B476', f'stroke="{SO}" stroke-width="0.7"') + (P(xf(lens(-2, 2.600, 1, 1.600, 4, 3, 1.100), m), '#B98F52') if i % 2 else '')
    return o

def worm():
    w = [(76, 50), (80, 44), (85, 49), (90, 43), (95, 47)]
    return P(brush(w, 7, .9, .7), '#7A2E3E') + P(brush(w, 4.2, .85, .6), '#FF9FAE') + P(ell(77.2, 48.6, .8), '#3A1420')

def frame():
    """กรอบไม้: ขอบนอกตรงกับแปลง ช่องในเป็นสี่เหลี่ยมตรง เข้ามุม 45 องศา มีเงาตกบนดิน"""
    f, d = '#EBB873', '#C98A45'
    o = P('M15 14H97V72H93.500V19H19V72H15Z', '#1E0D06', 'opacity="0.38"')
    o += sh('M2.500 84H109.500V90C109.500 92 108 93.500 106 93.500H6C4 93.500 2.500 92 2.500 90Z', '#C98A45', BR, 1.900, '#A96A2C', 1, (0, -2.600), (.3, .8)) + P(lens(12, 88.200, 56, 89.300, 100, 87.900, .9), BR, 'opacity="0.6"')
    for q, c, e in (('M2.500 1.500L15 14V72L2.500 84.500Z', '#E3AC64', (-1.600, 0)), ('M109.500 1.500L97 14V72L109.500 84.500Z', '#D99C52', (-1.600, 0)), ('M2.500 1.500H109.500L97 14H15Z', '#F5CB8B', (0, -1.800)), ('M2.500 84.500H109.500L97 72H15Z', f, (0, -1.800))):
        o += sh(q, c, BR, 1.900, d, 1, e, (0, 0))
    o += P(' '.join([lens(20, 5.500, 56, 6.900, 93, 5.200, .8), lens(28, 9.500, 60, 10.500, 84, 9.500, .6), lens(20, 78.500, 56, 77.200, 94, 78.900, .8), lens(7.500, 20, 8.300, 44, 7.500, 66, .8), lens(104.500, 20, 103.700, 44, 104.500, 66, .8)]), BR, 'opacity="0.6"')
    return o + ''.join(sh(ell(x, y, 2.300), '#DCE4EA', SL, 1.100, '#8997A3', 1, (-.700, -.700), (.2, .4)) for x, y in ((8.500, 7.500), (103.500, 7.500), (8.500, 78.500), (103.500, 78.500)))

def pipe():
    """ท่อน้ำหยดบนไม้ขอบหลัง"""
    o = tube('M10 8.500H102', 5, '#4DB5EE', BL, 1.700, '#BFE8FB')
    for x in (28, 56, 84):
        o += sh(rrect(x - 4.600, 4, 9.200, 9.400, 2), '#2F95D6', BL, 1.600, '#1F74AE', (x - 1, 7), .78, (.3, .7)) + tube(f'M{x} 13.500V17.500', 2.400, '#4DB5EE', BL, 1.200)
        m = mat(x, 26.500, 0, .56)
        o += sh(xf('M0 -9C4 -3 7 1 7 5C7 9 4 12 0 12C-4 12 -7 9 -7 5C-7 1 -4 -3 0 -9Z', m), '#8ADAFA', BL, 1.400, '#4DB5EE', (x - 1, 26), .78, (.3, .7))
    return o

def plot(l):
    return soil(l == 1) + (cracks() if l == 1 else humus()) + (worm() if l == 2 else '') + (frame() if l >= 3 else '') + (pipe() if l == 4 else '')

if __name__ == '__main__':
    from draft import sheet
    sheet([(k, f(), '-4 -4 208 148') for k, f in HOUSE.items()] + [(k, plot(k), '0 0 112 98') for k in (1, 2, 3, 4)], 'house.png', 4, 390, '#9CD05A')
    print([len(f()) for f in HOUSE.values()], [len(plot(k)) for k in (1, 2, 3, 4)])
