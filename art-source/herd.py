"""คอกสัตว์ 0.19: ลูกสัตว์ชนิดใหม่ สีหายาก ตัวที่หลับ และของในทุ่งหญ้า"""
import re
from ink import *
import animals as A, ranch as R, scene as SC, farmer as F
from animals import g, G, AU, BR, RD, W

def shut(dx, y, *a):  # ตาหลับ: เส้นโค้งคว่ำ
    return P(''.join(brush([(60 + s * dx - 5.5, y), (60 + s * dx, y + 3.4), (60 + s * dx + 5.5, y)], 2.8, .6, .6) for s in (-1, 1)), '#2A140D')
def duckling():
    C, D, I = '#FFE37A', '#F2BE3C', '#7A4A0C'; o = ''
    for x in (62, 76): o += sh(f'M{x + 2} 101C{x - 4} 101 {x - 10} 107 {x - 9} 110H{x + 5}C{x + 6} 107 {x + 4} 101 {x + 2} 101Z', '#FF9A3C', AU, 1.4, None, None, 1, (.2, .5))
    o += sh('M92 76C103 70 107 78 101 86C96 92 90 90 88 86Z', C, I, 1.9, D, (94, 80), .84) + sh('M46 80C46 68 58 64 72 64C88 64 97 73 96 86C95 97 82 102 70 102C56 102 46 94 46 80Z', C, I, 2.1, D, (64, 76), .9) + sh('M70 78C80 73 91 77 91 86C88 92 78 94 72 88Z', D, I, 1.7)
    h = sh('M54 22C49 12 54 6 60 10C63 3 71 5 70 12C68 14 68 17 69 21Z', C, I, 2, D, (58, 14), .84) + sh('M60 20C79 20 91 32 91 48C91 64 78 74 60 74C42 74 29 64 29 48C29 32 41 20 60 20Z', C, I, 2.5, D, (54, 38), .92)
    h += A.cheeks(21, 58, r=6) + R.eyes(14, 45, 5.2, 6.6, '#7A3E1C') + sh('M43 57C48 51 55 54 60 52C65 54 72 51 77 57C78 63 70 67 60 67C50 67 42 63 43 57Z', '#FF9F3C', AU, 2, '#E07A1C', (57, 55), .85)
    return o + A.face(50, 56, .76, h)
def small(f): return g(24, 34, .72, f())
YOUNG = dict(hen=R.chick, duck=duckling, sheep=R.lamb, cow=lambda: small(A.cow), buffalo=lambda: small(A.buffalo))
GROWN = dict(hen=A.hen, duck=A.duck, sheep=A.sheep, cow=A.cow, buffalo=A.buffalo)

def dye(s, m): return re.sub('|'.join(m), lambda k: m[k[0].upper()], s, flags=re.I)
GOLD = ('#FFD84D', '#E9A92B', '#FFF1B0', '#6B3E06')
# [สีพิเศษ, ทอง] ของแต่ละชนิด ลูกใช้สีเดียวกับตัวโต
COAT = dict(
  hen=[{'#E9853F': '#5A5468', '#B8511F': '#38334A', '#FFD9A0': '#8E88A3', '#4A1D0C': '#1E1A2A', '#FFDF5C': '#6A6478', '#F0B22A': '#454058', '#7A4A0C': '#1E1A2A'},
       {'#E9853F': GOLD[0], '#B8511F': GOLD[1], '#FFD9A0': GOLD[2], '#4A1D0C': GOLD[3], '#FFDF5C': '#FFE98A', '#F0B22A': GOLD[1], '#7A4A0C': GOLD[3]}],
  duck=[{'#FFFFFF': '#9ED4F2', '#DDE6EA': '#63AEDB', '#F3F8FA': '#CDEBFA', '#46525C': '#1F4A6B', '#FFE37A': '#B4DFF5', '#F2BE3C': '#74BCE3', '#7A4A0C': '#1F4A6B'},
        {'#FFFFFF': GOLD[0], '#DDE6EA': GOLD[1], '#F3F8FA': GOLD[2], '#46525C': GOLD[3], '#FFE37A': '#FFD23C', '#F2BE3C': '#E9A12B', '#7A4A0C': GOLD[3]}],
  sheep=[{'#FFFDF5': '#FFC9DC', '#E2D6C0': '#F096B8', '#54402F': '#6B2A45', '#FFEBD6': '#FFE3EC', '#EBC7A4': '#F0A9C2'},
         {'#FFFDF5': '#FFE27A', '#E2D6C0': GOLD[1], '#54402F': GOLD[3], '#FFEBD6': '#FFF0B8', '#EBC7A4': '#EDC05A'}],
  cow=[{'#FFFFFF': '#E9B07A', '#DFE0E6': '#C98A52', '#4A3F42': '#9A5528', '#322A2C': '#7A3E1A', '#33292B': '#4A2410'},
       {'#FFFFFF': '#FFF0B0', '#DFE0E6': '#EBCB6A', '#4A3F42': '#F2B72E', '#322A2C': '#D18E18', '#33292B': GOLD[3]}],
  buffalo=[{'#7C7A86': '#F6CFC2', '#57545F': '#DDA293', '#26232B': '#6B332B', '#A9A6B2': '#FFE3DA', '#8A8794': '#F0B9AB', '#38343E': '#A8685C', '#3A3642': '#C98A7C', '#5A5562': '#D9B8A6'},
           {'#7C7A86': '#FFD04A', '#57545F': '#DD9A22', '#26232B': '#5A3206', '#A9A6B2': '#FFEBA0', '#8A8794': '#EFC257', '#38343E': '#A8660F', '#3A3642': '#A8660F', '#5A5562': '#FFF1C4'}])
def coat(k, c, f, nap=False): # ย้อมเฉพาะสีตัว แววตาขาวไม่เปลี่ยน
    real, real2 = A.eyes, R.eyes
    A.eyes = R.eyes = shut if nap else lambda *a: real(*a).replace('#FFFFFF', '#FFFFFE')
    try: art = f()
    finally: A.eyes, R.eyes = real, real2
    return dye(art, COAT[k][c - 1]) if c else art
def ill(k):
    f, (x, y) = {'duck': (A.duck, (50, 58)), 'cow': (A.cow, (52, 68)), 'buffalo': (A.buffalo, (52, 68))}[k]
    top = {'duck': 'M20 22C26 12 56 11 64 22C64 28 60 31 56 30C46 25 36 25 28 30C23 31 19 28 20 22Z'}.get(k, 'M16 27C22 17 58 16 66 27C66 33 62 36 57 35C46 30 36 30 25 35C20 36 15 33 16 27Z')
    return R.sick(f(), x, y, .95) + sh(top, '#BFE6F7', '#2F5672', 2, '#8CC6E0', (38, 22), .88)
def bufmilk(): return dye(A.milk(), {'#E94B4B': '#4FA8E0', '#B82F35': '#2F83BB', '#6B0F1A': '#17456B'}) + P(ell(30, 43, 7, 5.5), '#7C7A86') + P(ell(27.5, 43, 1.1) + ell(32.5, 43, 1.1), '#26232B')
def golden(k): # ของทอง: รูปเดิมย้อมทอง มีประกาย
    s = A.PROD.get(k, bufmilk)() if k != 'buffalo' else bufmilk()
    s = re.sub(r'#[0-9A-Fa-f]{6}', gild, s)
    return s + P(star4(49, 12, 9) + star4(11, 45, 6), '#FFFFFF', f'stroke="{AU}" stroke-width="1.6"')
def gild(m):
    r, q, b = (int(m[0][i:i + 2], 16) for i in (1, 3, 5)); l = (r * .3 + q * .59 + b * .11) / 255
    ramp = [(0, (90, 50, 6)), (.35, (150, 92, 14)), (.65, (240, 172, 40)), (.85, (255, 217, 82)), (1, (255, 244, 190))]
    for (a, c), (z, d) in zip(ramp, ramp[1:]):
        if l <= z: t = (l - a) / (z - a); return '#%02X%02X%02X' % tuple(round(u + (v - u) * t) for u, v in zip(c, d))
    return '#FFF4BE'

# ---------- ทุ่งหญ้า ----------
def hillrow(): # เนินต่อกันได้ไม่มีรอย กว้าง 390
    return P('M0 60C40 34 90 30 140 44C200 20 280 22 330 46C356 58 376 60 390 60V110H0Z', '#8CCFA8') + S('M0 60C40 34 90 30 140 44C200 20 280 22 330 46C356 58 376 60 390 60', '#3F8A68', 1.5) + ''.join(SC.bush(x, 84, s) for x, s in ((40, .55), (208, .5), (330, .6)))
def fencerow(): return SC.fence(0, 390, 40)
def shed(): return g(0, 0, 1, '<ellipse cx="160" cy="133" rx="84" ry="6" fill="#17402B" opacity=".22"/>') + re.search(r'<g transform="translate\(20 2\) scale\(1\)">.*?</g>(?=<|$)', A.barn(), re.S)[0]
def hay():
    o = '<ellipse cx="50" cy="86" rx="42" ry="6" fill="#17402B" opacity=".22"/>'
    for x, y in ((8, 52), (50, 52), (29, 20)):
        o += sh(rrect(x, y, 42, 33, 7), '#F2CE5E', AU, 2.1, '#D9A234', (x + 18, y + 12), .92) + S(f'M{x + 12} {y + 1}V{y + 32}M{x + 30} {y + 1}V{y + 32}', '#B8471F', 2.2) + P(''.join(lens(x + a, y + b, x + a + 4, y + b + 1.5, x + a + 8, y + b, 1.1) for a, b in ((16, 9), (18, 19), (3, 14), (33, 22))), AU, 'opacity=".55"')
    return o
def pond():
    o = sh('M10 40C6 22 40 12 74 14C112 14 136 26 132 42C128 60 96 66 66 64C34 64 14 56 10 40Z', '#D9B98A', BR, 2, '#B98F5C', (60, 34), .96) + sh('M18 39C16 26 46 19 74 20C104 20 126 29 123 41C120 54 94 59 66 58C40 58 21 51 18 39Z', '#7CCBEA', '#2F7FA3', 1.8, '#55AED6', (64, 34), .92)
    o += P(brush([(40, 32), (56, 30), (72, 32)], 2.6, .3, .3) + brush([(78, 46), (92, 44), (104, 46)], 2.6, .3, .3), W, 'opacity=".8"')
    o += sh(ell(46, 46, 9, 4.4), '#5CB040', G, 1.5) + sh(ell(94, 32, 8, 3.8), '#6DBB3F', G, 1.5) + F.flower(94, 29, 4.6, '#FF9FC0', '#FFD24A', '#8E2A4E', 5)
    for x, y in ((14, 32), (18, 28), (128, 34)): o += S(f'M{x} {y + 14}C{x - 1} {y + 4} {x} {y - 4} {x + 1} {y - 10}', G, 2.2) + sh(ell(x + 1, y - 12, 2.4, 5.5), '#A5601F', BR, 1.3)
    return o
def trough():
    o = '<ellipse cx="60" cy="52" rx="52" ry="6" fill="#17402B" opacity=".22"/>' + ''.join(sh(rrect(x, 34, 9, 18, 2), '#A5601F', BR, 1.8) for x in (14, 97))
    o += P(''.join(lens3(x, 22, x + 4, 8 + (x % 3) * 2, x + 9, 10, x + 12, 22, 5) for x in range(12, 100, 9)), '#6DBB3F', f'stroke="{G}" stroke-width="1.3"')
    return o + sh('M4 18H116L108 44C107 47 105 48 102 48H18C15 48 13 47 12 44Z', '#D9955A', BR, 2.2, '#B56F38', (50, 26), .94) + S('M9 32H111', BR, 1.4)
def tree():
    o = '<ellipse cx="60" cy="134" rx="40" ry="6" fill="#17402B" opacity=".22"/>' + sh('M52 134C55 116 54 100 50 84H72C67 100 67 118 71 134Z', '#A5601F', BR, 2.2, '#7A4218', (58, 100), .88)
    o += sh(A.puff(60, 52, 40, 32, 9, 13), '#6DBB3F', G, 2.3, '#4C9A33', (50, 40), .93) + P(''.join(lens3(x, y, x + 2, y + 6, x + 8, y + 7, x + 11, y + 1, 1.5) for x, y in ((34, 40), (56, 28), (76, 46), (48, 62), (70, 68))), G, 'opacity=".45"')
    return o + ''.join(sh(ell(x, y, 5, 6.4), '#FFB43C', AU, 1.7, '#E0861C', (x - 1, y - 2), .82) for x, y in ((38, 56), (62, 44), (82, 60), (56, 72)))
MEADOW = {'m-hill': ('0 18 390 80', hillrow), 'm-fence': ('0 4 390 40', fencerow), 'm-shed': ('92 22 176 118', shed), 'm-hay': ('0 14 100 80', hay), 'm-pond': ('2 6 138 62', pond), 'm-trough': ('0 0 120 60', trough), 'm-tree': ('6 4 108 138', tree)}
