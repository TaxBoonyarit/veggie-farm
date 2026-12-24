"""ตัวช่วยวาดลายเส้น: เส้นหนา-บางแบบหมึก, เส้นปลายเรียว, แรเงาแบบเซลล์"""
import math, re

def n(v):
    s = f'{v:.1f}'.rstrip('0').rstrip('.')
    return '0' if s in ('-0', '') else s

TOK = re.compile(r'([MLCQZHV])|(-?\d*\.?\d+)')

def parse(d):
    out, cmd, args, cur, start = [], None, [], (0, 0), (0, 0)
    need = {'M': 2, 'L': 2, 'C': 6, 'Q': 4, 'H': 1, 'V': 1}
    for c, num in TOK.findall(d):
        if c:
            if c == 'Z':
                out.append(('Z', []))
                cur, cmd = start, None
            else:
                cmd = c
            args = []
            continue
        args.append(float(num))
        if len(args) == need[cmd]:
            if cmd == 'H':
                args = [args[0], cur[1]]
            elif cmd == 'V':
                args = [cur[0], args[0]]
            out.append(('L' if cmd in 'HV' else cmd, args))
            cur = (args[-2], args[-1])
            if cmd == 'M':
                start, cmd = cur, 'L'
            args = []
    return out

def ser(p):
    s, last = [], None
    for c, a in p:
        body = ''
        for i, v in enumerate(a):
            t = n(v)
            body += ('' if (i == 0 and c != last) or t.startswith('-') else ' ') + t
        s.append((c if c != last or c in 'MZ' else '') + body)
        last = c
    return ''.join(s)

def mat(tx=0, ty=0, rot=0, sx=1, sy=None):
    sy = sx if sy is None else sy
    r = math.radians(rot)
    return (math.cos(r) * sx, math.sin(r) * sx, -math.sin(r) * sy, math.cos(r) * sy, tx, ty)

def xf(d, m):
    a, b, c, e, tx, ty = m
    out = []
    for cmd, v in parse(d):
        w = []
        for i in range(0, len(v), 2):
            x, y = v[i], v[i + 1]
            w += [a * x + c * y + tx, b * x + e * y + ty]
        out.append((cmd, w))
    return ser(out)

def mir(d, ax):
    """กลับซ้ายขวารอบแกน x = ax"""
    return ser([(c, [2 * ax - v if i % 2 == 0 else v for i, v in enumerate(a)]) for c, a in parse(d)])

def cl(d):
    return ser(parse(d))

def spline(pts, closed=True, k=1 / 6):
    m = len(pts)
    g = lambda i: pts[i % m] if closed else pts[max(0, min(m - 1, i))]
    out = [('M', list(pts[0]))]
    for i in range(m if closed else m - 1):
        p0, p1, p2, p3 = g(i - 1), g(i), g(i + 1), g(i + 2)
        out.append(('C', [p1[0] + (p2[0] - p0[0]) * k, p1[1] + (p2[1] - p0[1]) * k,
                          p2[0] - (p3[0] - p1[0]) * k, p2[1] - (p3[1] - p1[1]) * k, p2[0], p2[1]]))
    if closed:
        out.append(('Z', []))
    return ser(out)

def lens(x0, y0, cx, cy, x1, y1, w=1.4):
    """เส้นปลายเรียวสองข้าง"""
    dx, dy = x1 - x0, y1 - y0
    L = math.hypot(dx, dy) or 1
    nx, ny = -dy / L * w, dx / L * w
    return ser([('M', [x0, y0]), ('Q', [cx + nx, cy + ny, x1, y1]), ('Q', [cx - nx, cy - ny, x0, y0]), ('Z', [])])

def lens3(x0, y0, ax, ay, bx, by, x1, y1, w=1.4):
    dx, dy = x1 - x0, y1 - y0
    L = math.hypot(dx, dy) or 1
    nx, ny = -dy / L * w * .7, dx / L * w * .7
    return ser([('M', [x0, y0]), ('C', [ax + nx, ay + ny, bx + nx, by + ny, x1, y1]),
                ('C', [bx - nx, by - ny, ax - nx, ay - ny, x0, y0]), ('Z', [])])

def brush(pts, w=2.4, a=.0, b=.0):
    """เส้นพู่กันตามจุด หนากลาง ปลายเรียว (a, b = ความหนาที่หัวและท้าย เทียบกับ w)"""
    N = len(pts)
    L, R = [], []
    for i, (x, y) in enumerate(pts):
        p, q = pts[max(0, i - 1)], pts[min(N - 1, i + 1)]
        dx, dy = q[0] - p[0], q[1] - p[1]
        h = math.hypot(dx, dy) or 1
        t = i / (N - 1)
        k = math.sin(math.pi * t) ** .7
        k = max(k, a * (1 - t) if t < .5 else b * t)
        nx, ny = -dy / h * w * k / 2, dx / h * w * k / 2
        L.append((x + nx, y + ny))
        R.append((x - nx, y - ny))
    return spline(L + R[::-1])

def bez(p0, p1, p2, p3, N=10):
    r = []
    for i in range(N + 1):
        t = i / N
        u = 1 - t
        r.append(tuple(u ** 3 * p0[k] + 3 * u * u * t * p1[k] + 3 * u * t * t * p2[k] + t ** 3 * p3[k] for k in (0, 1)))
    return r

def P(d, fill, extra=''):
    return f'<path d="{d}" fill="{fill}"{(" " + extra) if extra else ""}></path>'

def S(d, stroke, w, extra=''):
    return f'<path d="{d}" fill="none" stroke="{stroke}" stroke-width="{n(w)}"{(" " + extra) if extra else ""}></path>'

def sh(d, fill, ink, lw=2, shade=None, at=None, s=.88, off=(.5, 1), more=''):
    """รูปทรงหนึ่งชิ้น: เงาหมึกใต้ (ทำให้เส้นขวาล่างหนา) + พื้นสีเงา + พื้นสีสว่าง + รายละเอียด"""
    d = cl(d)
    o = ''
    if off:
        o += f'<path d="{d}" transform="translate({n(off[0])} {n(off[1])})" fill="{ink}" stroke="{ink}" stroke-width="{n(lw)}"></path>'
    if shade and at:
        m = (s, 0, 0, s, at[0] * (1 - s), at[1] * (1 - s))
        o += P(d, shade) + P(xf(d, m), fill)
        if lw:
            o += S(d, ink, lw * .92)
    else:
        o += f'<path d="{d}" fill="{shade or fill}" stroke="{ink}" stroke-width="{n(lw)}"></path>'
    return o + more

def tube(d, w, fill, ink, lw=1.3, hi=None, off=(.4, .9)):
    d = cl(d)
    o = ''
    if off:
        o += f'<path d="{d}" transform="translate({n(off[0])} {n(off[1])})" fill="none" stroke="{ink}" stroke-width="{n(w + 2 * lw)}"></path>'
    o += S(d, ink, w + 2 * lw) + S(d, fill, w)
    if hi:
        o += f'<path d="{d}" transform="translate({n(-w * .18)} {n(-w * .12)})" fill="none" stroke="{hi}" stroke-width="{n(w * .32)}"></path>'
    return o

def ell(cx, cy, rx, ry=None, rot=0):
    ry = rx if ry is None else ry
    k = .5523
    d = [('M', [-rx, 0]), ('C', [-rx, -ry * k, -rx * k, -ry, 0, -ry]), ('C', [rx * k, -ry, rx, -ry * k, rx, 0]),
         ('C', [rx, ry * k, rx * k, ry, 0, ry]), ('C', [-rx * k, ry, -rx, ry * k, -rx, 0]), ('Z', [])]
    return xf(ser(d), mat(cx, cy, rot))

def rrect(x, y, w, h, r):
    k = r * .45
    return ser([('M', [x + r, y]), ('L', [x + w - r, y]), ('C', [x + w - k, y, x + w, y + k, x + w, y + r]), ('L', [x + w, y + h - r]),
                ('C', [x + w, y + h - k, x + w - k, y + h, x + w - r, y + h]), ('L', [x + r, y + h]),
                ('C', [x + k, y + h, x, y + h - k, x, y + h - r]), ('L', [x, y + r]), ('C', [x, y + k, x + k, y, x + r, y]), ('Z', [])])

def ruffle(base, tip, W, waves=5, amp=1.6, N=16, pw=.75, sk=.9, phase=0):
    """ใบขอบหยัก"""
    bx, by = base
    tx, ty = tip
    dx, dy = tx - bx, ty - by
    L = math.hypot(dx, dy)
    nx, ny = -dy / L, dx / L
    l, r = [], []
    for i in range(N + 1):
        t = i / N
        w = W * math.sin(math.pi * t ** sk) ** pw if 0 < t < 1 else 0
        e = amp * math.sin(2 * math.pi * waves * t + phase) * min(1, 4 * t * (1 - t) + .2)
        cx, cy = bx + dx * t, by + dy * t
        if 0 < t < 1:
            l.append((cx - nx * (w + e), cy - ny * (w + e)))
            r.append((cx + nx * (w - e), cy + ny * (w - e)))
    return spline([(bx, by)] + l + [(tx, ty)] + r[::-1])

def star4(x, y, r, k=.18):
    """ประกายสี่แฉก"""
    q = r * k
    return ser([('M', [x, y - r]), ('Q', [x + q * .5, y - q * .5, x + r, y]), ('Q', [x + q * .5, y + q * .5, x, y + r]),
                ('Q', [x - q * .5, y + q * .5, x - r, y]), ('Q', [x - q * .5, y - q * .5, x, y - r]), ('Z', [])])

def flower(x, y, r, petal, core, ink, k=5, rot=0, lw=1.1, shade=None):
    """ดอกไม้กลีบมน"""
    pts = []
    for i in range(k):
        a = math.radians(rot + 360 / k * i)
        a0, a1 = a - math.pi / k, a + math.pi / k
        pts.append((a, a0, a1))
    o = [('M', [x + math.cos(pts[0][1]) * r * .42, y + math.sin(pts[0][1]) * r * .42])]
    for a, a0, a1 in pts:
        o.append(('C', [x + math.cos(a0 + .12) * r * 1.22, y + math.sin(a0 + .12) * r * 1.22,
                        x + math.cos(a1 - .12) * r * 1.22, y + math.sin(a1 - .12) * r * 1.22,
                        x + math.cos(a1) * r * .42, y + math.sin(a1) * r * .42]))
    o.append(('Z', []))
    d = ser(o)
    out = sh(d, petal, ink, lw, shade, (x - r * .3, y - r * .3), .86, (.3, .6))
    v = ' '.join(lens(x + math.cos(a) * r * .34, y + math.sin(a) * r * .34, x + math.cos(a + .1) * r * .55, y + math.sin(a + .1) * r * .55,
                      x + math.cos(a) * r * .8, y + math.sin(a) * r * .8, lw * .45) for a, _, _ in pts) if r > 4.5 else ''
    if v:
        out += P(v, ink, 'opacity="0.55"')
    return out + f'<circle cx="{n(x)}" cy="{n(y)}" r="{n(r * .3)}" fill="{core}" stroke="{ink}" stroke-width="{n(lw * .8)}"></circle>'

def leaf(x, y, rot, L, W, fill, ink, shade=None, lw=1.5, vein=None, veins=3):
    """ใบเรียวมีเส้นกลางใบ ชี้ขึ้นเมื่อ rot = 0"""
    d = f'M0 0C{-W * .9} {-L * .16} {-W} {-L * .58} 0 {-L}C{W} {-L * .58} {W * .9} {-L * .16} 0 0Z'
    m = mat(x, y, rot)
    out = sh(xf(d, m), fill, ink, lw, shade, _pt(m, -W * .2, -L * .62), .86, (.4, .8))
    v = [lens(0, -L * .04, W * .08, -L * .5, 0, -L * .86, lw * .55)]
    for i in range(veins):
        t = .24 + i * .2
        v.append(lens(0, -L * t, -W * .25, -L * (t + .08), -W * .46, -L * (t + .17), lw * .3))
        v.append(lens(0, -L * t, W * .25, -L * (t + .08), W * .46, -L * (t + .17), lw * .3))
    return out + P(' '.join(xf(q, m) for q in v), vein or ink)

def _pt(m, x, y):
    a, b, c, e, tx, ty = m
    return (a * x + c * y + tx, b * x + e * y + ty)
