from ink import *

G, AU, BR, RD, BL, PU = '#17452B', '#6B3E06', '#43210F', '#6E1412', '#123E63', '#3B2163'
pol = lambda a, r, c=100: (c + math.cos(a) * r, c + math.sin(a) * r)

def spark(pts, fill='#FFFFFF', ink=AU):
    return P(' '.join(star4(x, y, r) for x, y, r in pts), fill, f'stroke="{ink}" stroke-width="1.6"')

def beams(k, r0, r1, r2, w1, w2, rot=0, mid=.42):
    """ลำแสงปลายแหลมสองข้าง ไม่มีโคนตัดตรงให้เห็นเมื่อของข้างหน้าเล็ก"""
    d = []
    for i in range(k):
        a = 2 * math.pi * i / k + rot
        R, w = (r1, w1) if i % 2 == 0 else (r2, w2)
        q = lambda r, t: [100 + math.cos(a) * r - math.sin(a) * t, 100 + math.sin(a) * r + math.cos(a) * t]
        m = r0 + (R - r0) * mid
        d.append(ser([('M', q(r0, 0)), ('C', q(r0 + (m - r0) * .5, w * .55) + q(m, w) + q(R, 0)), ('C', q(m, -w) + q(r0 + (m - r0) * .5, -w * .55) + q(r0, 0)), ('Z', [])]))
    return ''.join(d)

def corona(R, amp, k, rot=0, lean=.62, alt=1.0):
    """วงเปลวไฟ: ลิ้นไฟโค้งพลิ้วไปทางเดียวกัน ร่องระหว่างลิ้นมน"""
    st = 2 * math.pi / k
    o = [('M', list(pol(rot, R)))]
    for j in range(k):
        a0 = rot + st * j
        am = amp * (1 if j % 2 == 0 else alt)
        t = a0 + st * (.5 + lean)
        o.append(('C', [*pol(a0 + st * .16, R + am * .10), *pol(a0 + st * .56, R + am * .52), *pol(t, R + am)]))
        o.append(('C', [*pol(a0 + st * (.80 + lean * .22), R + am * .60), *pol(a0 + st * .82, R + am * .06), *pol(a0 + st, R)]))
    return ser(o + [('Z', [])])

def comet(r, a0, span, w, dr=0):
    """ริ้วพลังโค้งรอบตัว หัวมนหนา หางเรียวแหลม"""
    a0, span = math.radians(a0), math.radians(span)
    L, Q = [], []
    for i in range(11):
        t = i / 10
        a, k = a0 + span * t, w / 2 * t ** .85
        x, y = pol(a, r + dr * t)
        L.append((x + math.cos(a) * k, y + math.sin(a) * k))
        Q.append((x - math.cos(a) * k, y - math.sin(a) * k))
    return ser(parse(spline(Q, False)) + cap(x, y, -math.sin(a), math.cos(a), w / 2) + parse(spline(L[::-1], False))[1:] + [('Z', [])])

def glow(i, c, stops):
    return f'<radialGradient id="g{i}"><stop offset="0" stop-color="{c}"/>' + ''.join(f'<stop offset="{o}" stop-color="{c}" stop-opacity="{a}"/>' for o, a in stops) + f'</radialGradient>'

AURA = {
    # A ม่วง: ริ้วพลังวน 2 ชั้น ลำแสงเรียว
    'A': dict(glow='radial-gradient(closest-side, rgba(190,140,255,0.95), rgba(176,122,240,0.5) 58%, rgba(176,122,240,0))',
              a=P(' '.join(comet(r, a, s, w, d) for r, a, s, w, d in ((80, -30, 128, 6.500, 7), (80, 150, 128, 6.500, 7))), '#8F4DE0') + P(' '.join(comet(r, a, s, w, d) for r, a, s, w, d in ((67, 60, 92, 4.500, 5), (67, 240, 92, 4.500, 5))), '#B98BF5') + P(' '.join(ell(*pol(math.radians(a), r), q) for a, r, q in ((104, 88, 3.200), (284, 88, 3.200), (158, 73, 2.400), (338, 73, 2.400))), '#FFFFFF'),
              b=P(beams(12, 34, 92, 74, 5, 3.400, .15), '#F6ECFF', 'opacity="0.85"'),
              s=spark([(36, 44, 12), (166, 66, 9), (152, 160, 11), (42, 150, 7)], '#FFFFFF', '#7F48C2')),
    # S ทอง: รัศมีอาทิตย์ แกนกลางสว่างให้ของทองเด่น
    'S': dict(glow='radial-gradient(closest-side, #FFD25A, rgba(246,160,22,0.98) 44%, rgba(236,126,8,0.6) 72%, rgba(236,126,8,0))',
              a=glow(1, '#FFFBE3', ((.45, .95), (1, 0))) + P(beams(16, 26, 99, 80, 9.500, 6.500, 0, .5), '#FFF3B8', 'opacity="0.95"') + '<circle cx="100" cy="100" r="58" fill="url(#g1)"></circle>',
              b=P(' '.join(comet(86, a, 100, 7.500, 6) for a in (0, 120, 240)), '#E87A00') + P(' '.join(comet(74, a, 70, 4.600, 4) for a in (56, 176, 296)), '#FFB52E') + P(' '.join(ell(*pol(math.radians(a), 93), 3.400) for a in (104, 224, 344)), '#FFFFFF', 'stroke="#E87A00" stroke-width="1.6"'),
              s=spark([(30, 52, 13), (168, 40, 10), (176, 132, 13), (44, 164, 9), (100, 12, 8)])),
    # SS รุ้ง: เปลวสามชั้นพลิ้วทางเดียวกัน แกนกลางขาวนวล ริ้วรุ้งล้อมนอก
    'SS': dict(glow='radial-gradient(closest-side, #FFFFFF, rgba(255,245,200,0.96) 38%, rgba(255,120,160,0.75) 68%, rgba(255,80,140,0))',
               a=glow(2, '#FFFDF0', ((.55, 1), (1, 0))) + P(corona(60, 37, 12, 0, .62, .8), '#FF5C93') + P(corona(56, 29, 12, .15, .62, .8), '#FFA13D') + P(corona(52, 21, 12, .30, .62, .8), '#FFE46B') + '<circle cx="100" cy="100" r="66" fill="url(#g2)"></circle>',
               b=P(beams(12, 40, 90, 72, 4.200, 3, .13), '#FFFFFF', 'opacity="0.85"') + ''.join(P(' '.join(comet(90, a + q, 66, 7.500, 4) for q in (0, 180)), c) for a, c in ((0, '#23B5EA'), (60, '#8F4DE0'), (120, '#2DBD73'))) + P(' '.join(ell(*pol(math.radians(a + 69), 94.500), 3) for a in range(0, 360, 60)), '#FFFFFF', 'stroke="#C8234F" stroke-width="1.5"'),
               s=spark([(26, 60, 14), (164, 30, 12), (182, 118, 14), (150, 176, 10), (36, 156, 12), (92, 13, 10)], '#FFFFFF', '#C8234F')),
}

SHIELD = 'M24 3C30 6 37 7.500 43 7C44.500 22 41 35.800 24 44.900C7 35.800 3.500 22 5 7C11 7.500 18 6 24 3Z'
RC = {'C': ('#B4C4B8', '#849889', '#2F4237'), 'B': ('#63BEEB', '#2C86C4', BL), 'A': ('#B787F0', '#8247C4', PU), 'S': ('#FFD94F', '#EE9A14', AU), 'SS': ('#FF6F96', '#D92A5B', '#5A0B22')}

def badge(r):
    f, d, i = RC[r]
    o = ''
    if r == 'SS':
        for q in ('M9 14C1 11 -4 5 -6 -2C2 -1 9 1 13 6Z', 'M39 14C47 11 52 5 54 -2C46 -1 39 1 35 6Z', 'M7 24C-1 23 -6 18 -9 12C-1 12 5 14 9 18Z', 'M41 24C48.500 23 53.300 18 56.200 12.300C48.500 12 43 14 39 18Z'):
            o += sh(q, '#FFE07A', AU, 1.700, '#EE9A14', (10 if q[1] in '97' else 40, 8), .8, (.3, .7))
    if r in ('S', 'SS'):
        o += sh('M12 7L10 -5L18 0L24 -9L30 0L38 -5L36 7Z', '#FFE07A', AU, 1.800, '#EE9A14', (22, 0), .82, (.3, .6))
    o += sh(SHIELD, f, i, 2.600, d, (21, 18), .86, (.6, 1.400))
    if r in ('S', 'SS'):
        o += S(cl('M24 7.500C29 10 34.500 11 39.500 10.800C40 23 37 33.500 24 41C11 33.500 8 23 8.500 10.800C13.500 11 19 10 24 7.500Z'), '#FFF3BF' if r == 'S' else '#FFE07A', 1.500)
    o += P(lens3(9.500, 25, 8.500, 20, 8.500, 14, 10, 11, 2.200), '#FFFFFF', 'opacity="0.8"')
    # ตัวอักษรวาดด้วยพู่กัน
    def glyph(pts, w):
        return [brush(dense(p, 3), w, .92, .92) for p in pts]
    L = {'C': [[(31, 17), (27, 13.500), (22, 13.500), (17.500, 18), (16.500, 24), (18, 30), (22.500, 34), (27.500, 33.500), (31.500, 30)]],
         'B': [[(18, 14), (17.700, 24), (18, 34)], [(19.500, 14), (25, 13.800), (28.500, 17.300), (26.500, 22), (20, 23.600)], [(20, 23.600), (27, 23.800), (30.500, 28.500), (26.500, 33.500), (19.500, 34)]],
         'A': [[(16.800, 33), (20.500, 23.500), (24, 13.500)], [(24, 13.500), (27.500, 23.500), (31.200, 33)], [(20.800, 27), (24, 26.700), (27.200, 27)]],
         'S': [[(30.500, 17), (26, 13.300), (20, 14), (17.500, 18.500), (21, 22.500), (27, 25), (30.500, 29), (27.500, 34), (21.500, 34.700), (16.500, 31)]]}
    if r == 'SS':
        base = [[((x - 24) * .74 + c, (y - 24) * .92 + 24) for x, y in L['S'][0]] for c in (16.700, 31.300)]
        g, w = base, 4.700
    else:
        g, w = L[r], 5.400
    ds = ' '.join(glyph(g, w))
    return o + P(ds, i, f'stroke="{i}" stroke-width="3.400"') + P(ds, '#FFFFFF')

def st_grow():
    o = tube('M20 37C21 31 19 27 20 21', 3.200, '#7CC34A', G, 1.200)
    o += sh('M20 23C12 24 4 19 3 9C12 7 20 13 20 23Z', '#A5E36B', G, 1.5, '#6DBB3F', (10, 13), .82) + sh('M20 22C28 22 36 15 37 4C27 4 19 11 20 22Z', '#6DBB3F', G, 1.5, '#3F9A3C', (28, 11), .82)
    return o + P(lens(18, 21, 13, 15, 6, 11.500, 1.100) + lens(22, 20, 27, 13, 34, 7, 1.100), G)

def st_sell():
    o = sh(ell(20, 20, 16.500), '#FFC83A', AU, 1.700, '#E08E12', (17, 16), .88) + sh(ell(20, 19.600, 11), '#FFE07A', '#B9770C', 1.400, None, None, 1, (0, 0))
    k = 'M20 12L26.800 19.600H22.800V26.800H17.200V19.600H13.200Z'
    return o + S(k, '#A9670A', 1.800) + P(k, '#A9670A') + P(lens3(6.500, 19, 7, 13, 11, 8, 17, 6.500, 1.600), '#FFFFFF')

def st_luck():
    """โคลเวอร์สี่แฉก: เส้นขอบทุกใบอยู่ชั้นเดียวกัน ไม่ทับกันสลับชั้น"""
    k = [(22, 21), (27, 26.500), (31.500, 31), (35, 37)]
    o = P(brush(k, 5.400, .9, .9), G) + P(brush(k, 2.600, .9, .9), '#5CB84F')
    H = 'M0 0C-2.200 -3.600 -9 -5 -9.200 -10.800C-9.300 -15.600 -3 -17.200 0 -12.900C3 -17.200 9.300 -15.600 9.200 -10.800C9 -5 2.200 -3.600 0 0Z'
    ms = [mat(20, 19.500, r, 1.050) for r in (0, 90, 180, 270)]
    o += ''.join(under(xf(H, m), G, 1.500, (.300, .900)) for m in ms) + ''.join(P(xf(H, m), '#1F7F45') + clip(xf(H, m), P(xf(xf(H, m), mat(-1.300, -1.500)), '#46BE6C')) for m in ms)
    o += S(''.join(xf(H, m) for m in ms), G, 1.450) + P(' '.join(xf(lens(0, -1, 0, -7, 0, -12.500, 1.600), mat(20, 19.500, r)) for r in (45, 135, 225, 315)), G)
    return o + P(' '.join(xf(lens(0, -2.500, .7, -7, 0, -11, 1.100), m) for m in ms), '#D6F7C9')

def st_seed():
    """เมล็ดในลูกศรวนกลับ"""
    m = mat(19.500, 22.500, -10, .56)
    q = lambda d: xf(xf(d, mat(-20, -20)), m)
    at = lambda a, r=14.800: (20 + math.cos(math.radians(a)) * r, 21 + math.sin(math.radians(a)) * r)
    arc = spline([at(a) for a in range(80, -146, -25)], False)
    x, y = at(-146)
    ux, uy = math.sin(math.radians(-146)), -math.cos(math.radians(-146))
    p = lambda f, g: f'{x + ux * f - uy * g:.2f} {y + uy * f + ux * g:.2f}'
    hd = cl(f'M{p(8.500, 0)}L{p(-1.500, -6.800)}L{p(-1.500, 6.800)}Z')
    o = S(arc, G, 7.800) + S(hd, G, 3.400) + S(arc, '#6DBB3F', 4.400) + P(hd, '#6DBB3F')
    o += sh(q('M20 3C29 10 35 19 34 27C33 34 27 37.500 20 37.500C13 37.500 7 34 6 27C5 19 11 10 20 3Z'), '#EBB873', BR, 1.600, '#C07F3E', 1, (-1.300, -1.300), (.300, .700))
    return o + P(q(lens3(20, 7, 22.500, 15, 22.500, 26, 20, 35, 2)), BR) + P(q(lens3(10.500, 27, 10, 21, 12.500, 16, 15.500, 12, 3)), '#FFFFFF', 'opacity="0.9"')

def st_all():
    p = []
    for i in range(10):
        a = -math.pi / 2 + math.pi * i / 5
        r = 18 if i % 2 == 0 else 8.600
        p.append((20 + math.cos(a) * r, 21 + math.sin(a) * r))
    d = 'M' + 'L'.join(f'{n(x)} {n(y)}' for x, y in p) + 'Z'
    return sh(d, '#FFE15A', AU, 1.700, '#FF9D3C', 1, (-1.400, -1.700)) + P(lens(12, 17, 15, 15.500, 18, 10, 1.700), '#FFFFFF')

STAT = dict(grow=st_grow, sell=st_sell, luck=st_luck, seed=st_seed, all=st_all)

if __name__ == '__main__':
    from items import ITEM
    from farmer import full as F
    from pet import full as Pt
    import subprocess, os
    tint = {'C': '#E6ECE3', 'B': '#D3EBFB', 'A': '#F1E8FC', 'S': '#FFF7E0', 'SS': '#FFE9EF'}
    svg = lambda inner, vb, st: f'<svg viewBox="{vb}" style="position:absolute;overflow:visible;{st}" stroke-linejoin="round" stroke-linecap="round">{inner}</svg>'
    c = ''
    for i, r in enumerate('C B A S SS'.split()):
        a = AURA.get(r)
        au = (f'<div style="position:absolute;inset:0;background:{a["glow"]}"></div>' + ''.join(svg(a[k], '0 0 200 200', 'inset:0') for k in 'abs')) if a else ''
        c += f'<div style="position:relative;width:300px;height:360px;background:{tint[r]};border-radius:20px;overflow:hidden"><div style="position:absolute;left:0;top:30px;width:300px;height:300px">{au}</div>{svg(F(i+1,i+1,i+1), "0 -10 160 230", "left:40px;top:20px;width:225px")}{svg(badge(r), "-10 -12 68 62", "left:8px;top:8px;width:64px")}</div>'
    for i, (r, k) in enumerate(zip('C B A S SS'.split(), 'chick dog cat buff eleph'.split())):
        a = AURA.get(r)
        au = (f'<div style="position:absolute;inset:0;background:{a["glow"]}"></div>' + ''.join(svg(a[q], '0 0 200 200', 'inset:0') for q in 'abs')) if a else ''
        c += f'<div style="position:relative;width:300px;height:170px;background:{tint[r]};border-radius:20px;overflow:hidden"><div style="position:absolute;left:10px;top:10px;width:150px;height:150px">{au}</div>{svg(Pt(k, i+1), "-4 -8 128 128", "left:25px;top:25px;width:120px")}{svg(list(STAT.values())[i](), "0 0 40 40", "left:180px;top:20px;width:60px")}{svg(badge(r), "-10 -12 68 62", "left:180px;top:95px;width:52px")}{svg(list(STAT.values())[i](), "0 0 40 40", "left:250px;top:110px;width:22px")}</div>'
    open('fx.html', 'w').write(f'<!doctype html><meta charset=utf-8><body style="margin:0;padding:14px;background:#fff"><div style="display:grid;grid-template-columns:repeat(5,300px);gap:14px">{c}</div>')
    subprocess.run(['google-chrome', '--headless=new', '--no-sandbox', '--hide-scrollbars', '--window-size=1584,572', '--screenshot=' + os.path.abspath('fx.png'), 'file://' + os.path.abspath('fx.html')], capture_output=True, timeout=60)
    print('ok', {k: sum(len(v[q]) for q in 'abs') for k, v in AURA.items()})
