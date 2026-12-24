from ink import *

G, AU, BR, RD, BL, PU = '#17452B', '#6B3E06', '#43210F', '#6E1412', '#123E63', '#3B2163'
pol = lambda a, r, c=100: (c + math.cos(a) * r, c + math.sin(a) * r)

def rays(k, r0, r1, r2, w1, w2, rot=0):
    d = []
    for i in range(k):
        a = 2 * math.pi * i / k + rot
        R, w = (r1, w1) if i % 2 == 0 else (r2, w2)
        x0, y0 = pol(a, r0)
        x1, y1 = pol(a, R)
        nx, ny = -math.sin(a) * w, math.cos(a) * w
        d.append(ser([('M', [x0 - nx * .35, y0 - ny * .35]), ('Q', [(x0 + x1) / 2 - nx, (y0 + y1) / 2 - ny, x1, y1]), ('Q', [(x0 + x1) / 2 + nx, (y0 + y1) / 2 + ny, x0 + nx * .35, y0 + ny * .35]), ('Z', [])]))
    return ''.join(d)

def flame(R, amp, k, sk=.35, alt=.62, rot=0):
    st = 2 * math.pi / k
    o = [('M', list(pol(rot, R)))]
    for j in range(k):
        a0, a1 = rot + st * j, rot + st * (j + 1)
        am = amp * (1 if j % 2 == 0 else alt)
        t = a0 + st * (.5 + sk)
        o.append(('C', [*pol(a0 + st * .22, R + am * .02), *pol(t - st * .42, R + am * .5), *pol(t, R + am)]))
        o.append(('C', [*pol(t - st * .1, R + am * .5), *pol(a1 - st * .12, R + am * .16), *pol(a1, R)]))
    return ser(o + [('Z', [])])

def swirl(r, a0, span, w, dr=0):
    a0, span = math.radians(a0), math.radians(span)
    return brush([pol(a0 + span * i / 10, r + dr * i / 10) for i in range(11)], w, 0, 0)

def spark(pts, fill='#FFFFFF', ink=AU):
    return P(' '.join(star4(x, y, r) for x, y, r in pts), fill, f'stroke="{ink}" stroke-width="1.6"')

AURA = {
    'A': dict(glow='radial-gradient(closest-side, rgba(190,140,255,0.95), rgba(176,122,240,0.5) 58%, rgba(176,122,240,0))',
              a=P(' '.join(swirl(r, a, s, w, d) for r, a, s, w, d in ((80, -20, 120, 5, 8), (80, 160, 120, 5, 8), (66, 70, 80, 3, 6), (66, 250, 80, 3, 6))), '#9B5BE6'),
              b=P(rays(8, 40, 74, 60, 5, 3, .2), '#F3E6FF', 'opacity="0.75"'),
              s=spark([(36, 44, 11), (166, 70, 8), (150, 158, 10)], '#FFFFFF', '#7F48C2')),
    'S': dict(glow='radial-gradient(closest-side, #FFD25A, rgba(246,160,22,0.98) 44%, rgba(236,126,8,0.6) 72%, rgba(236,126,8,0))',
              a=P(rays(16, 30, 99, 80, 9, 6), '#FFF6C9', 'opacity="0.95"'),
              b=P(' '.join(swirl(r, a, s, w, d) for r, a, s, w, d in ((86, 0, 95, 6, 7), (86, 120, 95, 6, 7), (86, 240, 95, 6, 7), (70, 50, 60, 3.4, 5), (70, 170, 60, 3.4, 5), (70, 290, 60, 3.4, 5))), '#F08A00'),
              s=spark([(30, 52, 13), (168, 40, 10), (176, 132, 13), (44, 164, 9), (100, 10, 8)])),
    'SS': dict(glow='radial-gradient(closest-side, #FFFFFF, rgba(255,245,200,0.96) 38%, rgba(255,120,160,0.75) 68%, rgba(255,80,140,0))',
               a=P(flame(62, 36, 12, .3), '#FF4F8B', 'opacity="0.8"') + P(flame(56, 32, 12, .3, .62, .2), '#FF9D3C', 'opacity="0.95"') + P(flame(50, 26, 12, .3, .62, .35), '#FFE15A'),
               b=P(' '.join(swirl(90, a, 46, 7, 5) for a in (0, 180)), '#36C5F0') + P(' '.join(swirl(90, a, 46, 7, 5) for a in (60, 240)), '#9B5BE6') + P(' '.join(swirl(90, a, 46, 7, 5) for a in (120, 300)), '#3CCB7F') + P(rays(12, 30, 92, 70, 5, 3.4, .13), '#FFFFFF', 'opacity="0.7"'),
               s=spark([(26, 60, 14), (164, 30, 12), (182, 118, 14), (150, 176, 10), (36, 156, 12), (92, 8, 10)], '#FFFFFF', '#C8234F')),
}

SHIELD = 'M24 3C30 6 37 7.500 43 7C44.500 22 41 36 24 45.500C7 36 3.500 22 5 7C11 7.500 18 6 24 3Z'
RC = {'C': ('#B4C4B8', '#849889', '#2F4237'), 'B': ('#63BEEB', '#2C86C4', BL), 'A': ('#B787F0', '#8247C4', PU), 'S': ('#FFD94F', '#EE9A14', AU), 'SS': ('#FF6F96', '#D92A5B', '#5A0B22')}

def badge(r):
    f, d, i = RC[r]
    o = ''
    if r == 'SS':
        for q in ('M9 14C1 11 -4 5 -6 -2C2 -1 9 1 13 6Z', 'M39 14C47 11 52 5 54 -2C46 -1 39 1 35 6Z', 'M7 24C-1 23 -6 18 -9 12C-1 12 5 14 9 18Z', 'M41 24C49 23 54 18 57 12C49 12 43 14 39 18Z'):
            o += sh(q, '#FFE07A', AU, 1.700, '#EE9A14', (10 if q[1] in '97' else 40, 8), .8, (.3, .7))
    if r in ('S', 'SS'):
        o += sh('M12 7L10 -5L18 0L24 -9L30 0L38 -5L36 7Z', '#FFE07A', AU, 1.800, '#EE9A14', (22, 0), .82, (.3, .6))
    o += sh(SHIELD, f, i, 2.600, d, (21, 18), .86, (.6, 1.400))
    if r in ('S', 'SS'):
        o += S(cl('M24 7.500C29 10 34.500 11 39.500 10.800C40 23 37 33.500 24 41C11 33.500 8 23 8.500 10.800C13.500 11 19 10 24 7.500Z'), '#FFF3BF' if r == 'S' else '#FFE07A', 1.500)
    o += P(lens3(9.500, 25, 8.500, 20, 8.500, 14, 10, 11, 2.200), '#FFFFFF', 'opacity="0.8"')
    # ตัวอักษรวาดด้วยพู่กัน
    def glyph(pts, w):
        return [(brush(p, w, .92, .92)) for p in pts]
    L = {'C': [[(31, 17), (27, 13.500), (22, 13.500), (17.500, 18), (16.500, 24), (18, 30), (22.500, 34), (27.500, 33.500), (31.500, 30)]],
         'B': [[(18, 14), (17.700, 24), (18, 34)], [(18, 14.500), (25, 13.500), (29, 17), (27, 22), (19, 23.500)], [(19, 23.500), (28, 23.500), (31, 28.500), (27, 33.500), (18, 34)]],
         'A': [[(15.500, 34.500), (20, 24), (24, 13)], [(24, 13), (28, 24), (32.500, 34.500)], [(18.500, 27.500), (24, 27), (29.500, 27.500)]],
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
    return o + P(brush([(20, 27), (20, 20), (20, 12.500)], 3.600, .9, .9) + brush([(14.500, 17.500), (17, 14.500), (20, 12)], 3.400, .9, .8) + brush([(25.500, 17.500), (23, 14.500), (20, 12)], 3.400, .9, .8), '#A9670A') + P(lens3(6.500, 19, 7, 13, 11, 8, 17, 6.500, 1.600), '#FFFFFF')

def st_luck():
    o = P(brush([(21, 22), (24, 30), (30, 37)], 4.600, .8, .8), G) + P(brush([(21, 22), (24, 30), (30, 37)], 2.600, .8, .8), '#2F8A4A')
    H = 'M0 0C-3 -3 -9.500 -5 -9.500 -10.500C-9.500 -15.500 -3 -17 0 -12.500C3 -17 9.500 -15.500 9.500 -10.500C9.500 -5 3 -3 0 0Z'
    for r in (0, 90, 180, 270):
        m = mat(20, 19, r + 0, 1.02)
        o += sh(xf(H, m), '#3DAE62', G, 1.400, '#1F7F45', (m[2] * -10 + 18.500, m[3] * -10 + 17), .82, (.3, .8)) + P(xf(lens(0, -1, .6, -6, 0, -10.500, .900), m), '#C9F2C9')
    return o

def st_seed():
    """เมล็ดพร้อมลูกศรวนกลับ"""
    m = mat(16, 23, -8, .68)
    q = lambda d: xf(xf(d, mat(-20, -20)), m)
    arc = [(18.500 + math.cos(math.radians(a)) * 16.500, 21 + math.sin(math.radians(a)) * 15.500) for a in range(62, -92, -14)]
    x, y = arc[-1]
    hd = f'M{n(x - 9.500)} {n(y + 1.200)}L{n(x + 2)} {n(y - 6.500)}L{n(x + 2)} {n(y + 8.200)}Z'
    o = P(brush(arc, 7.400, .95, 1), G) + S(cl(hd), G, 3.200) + P(brush(arc, 4.200, .95, 1), '#6DBB3F') + P(hd, '#6DBB3F')
    o += sh(q('M20 3C29 10 35 19 34 27C33 34 27 37.500 20 37.500C13 37.500 7 34 6 27C5 19 11 10 20 3Z'), '#EBB873', BR, 1.500, '#C07F3E', (14, 21), .86)
    return o + P(q(lens3(20, 6, 22, 15, 22, 26, 20, 36, 1.300)), BR) + P(q(lens3(10, 27, 9.500, 21, 12, 16, 15, 12, 2.200)), '#FFFFFF', 'opacity="0.85"')

def st_all():
    p = []
    for i in range(10):
        a = -math.pi / 2 + math.pi * i / 5
        r = 18 if i % 2 == 0 else 8.600
        p.append((20 + math.cos(a) * r, 21 + math.sin(a) * r))
    d = 'M' + 'L'.join(f'{n(x)} {n(y)}' for x, y in p) + 'Z'
    return sh(d, '#FFE15A', AU, 1.700, '#FF9D3C', (18, 18), .84) + P(lens(12, 17, 15, 15.500, 18, 10, 1.700), '#FFFFFF')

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
