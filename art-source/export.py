"""ส่งออกลายเส้นทั้งหมดเป็นไฟล์ SVG ของเกม: python3 export.py <โฟลเดอร์ art>"""
import os, sys, re, glob
import veg, more, items, house, farmer as F, pet as Pz, fx, scene, face, helper as H
from ink import *
OUT = sys.argv[1]
os.makedirs(OUT, exist_ok=True)
for f in glob.glob(OUT + '/*.svg'):
    os.remove(f)
total = 0

def put(name, vb, inner):
    global total
    x, y, w, h = map(float, vb.split())
    k = 2 if max(w, h) < 160 else 1
    inner = re.sub(r'></(path|circle|ellipse|rect)>', '/>', inner)
    s = f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{vb}" width="{w * k:g}" height="{h * k:g}" stroke-linejoin="round" stroke-linecap="round">{inner}</svg>'
    assert '{{' not in s, name
    open(f'{OUT}/{name}.svg', 'w').write(s)
    total += len(s)

def tone(s, ripe):
    t = {'tc': ('#F0503A', '#B9DB5C'), 'ts': ('#C92C22', '#8DB83F'), 'ti': ('#6E1412', '#3E5A17'), 'pc': ('#FF9D3C', '#8CC152'), 'ps': ('#E8741A', '#5F9A3A'), 'pi': ('#7A3606', '#28501F')}
    for k, v in t.items():
        s = s.replace('{{ ' + k + ' }}', v[0 if ripe else 1])
    return s

SH = '<ellipse cx="50" cy="81" rx="31" ry="5" fill="#2B1710" opacity="0.3"/>'
VB = '-6 -10 112 100'
put('veg-sprout', VB, SH + veg.sprout())
crops = {k: (lambda r, f=veg.VEG[k]: tone(f(), r)) for k in ('tomato', 'pumpkin')}
crops = dict(bung=veg.bung, kad=veg.kad, **crops, **more.NEWVEG)
SHIFT = dict(tomato=(0, 4), corn=(0, 4.5), eggplant=(0, 2), pumpkin=(3, 0), melon=(3.5, 0))  # ขยับไอคอนไม่ให้ยอดหรือมือเกาะโดนตัดขอบ
for k, f in crops.items():
    put(f'veg-{k}-2', VB, SH + f'<g transform="translate(17.5 28) scale(0.65)">{f(False)}</g>')
    put(f'veg-{k}-3', VB, SH + f'<g transform="translate(2 3.400) scale(0.96)">{f(True)}</g>')
    x, y = SHIFT.get(k, (0, 0))
    g = veg.bung(True, True) if k == 'bung' else f(True)
    put(f'icon-{k}', '-4 -8 108 100', f'<g transform="translate({x} {y})">{g}</g>' if x or y else g)
for lv in (1, 2, 3, 4):
    for dry in ((0,) if lv == 4 else (0, 1)):  # ระบบน้ำหยดไม่มีวันแห้ง
        o = house.soil(bool(dry)) + (house.cracks() if lv == 1 and dry else '') + (house.humus() if lv >= 2 else '') + (house.frame() if lv >= 3 else '') + (house.pipe() if lv == 4 else '')
        put(f'plot-{lv}-{"dry" if dry else "wet"}', '0 0 112 98', o)
for k, f in {**items.ITEM, **more.NEWUI}.items():
    put(f'item-{k}', '-2 -2 104 104', f())
for k, f in house.HOUSE.items():
    put(f'house-{k}', '0 -4 200 144', '<ellipse cx="100" cy="132" rx="90" ry="7" fill="#17402B" opacity="0.22"/>' + f())
for k, (f, vb) in scene.SCENE.items():
    put(f'scene-{k}', vb, f())
for k, f in face.FACE.items():
    put(f'face-{k}', '20 8 120 124', f())
# ตัวละครเป็นชั้น ๆ ซ้อนกัน
FB = '0 -14 160 234'
SHD = '<ellipse cx="80" cy="211" rx="50" ry="7" fill="#17402B" opacity="0.22"/>'
put('f-shade', FB, SHD); put('f-cape', FB, F.cape_back()); put('f-hairback', FB, F.hair_back()); put('f-legs', FB, F.legs()); put('f-feet', FB, F.feet()); put('f-arms', FB, F.arms())
put('f-head', FB, F.head() + F.hair_front()); put('f-ahoge', FB, F.ahoge()); put('f-cord', FB, F.cord())
for i, f in enumerate(F.SHIRT): put(f'f-shirt{i}', FB, f())
for i in range(1, 6):
    put(f'f-shoes{i}', FB, F.SHOE[i]()); put(f'f-hat{i}', FB, F.HAT[i]())
    put(f'gear-hat{i}', '12 -16 136 88', F.HAT[i]()); put(f'gear-shoes{i}', '26 154 108 66', F.flipflop() if i == 1 else F.SHOE[i]())
    F.WORN = False
    put(f'gear-shirt{i}', '16 92 128 118', f'<g transform="translate(2.4 2) scale(.97)">{F.cape_back()}{F.SHIRT[5]()}</g>' if i == 5 else F.SHIRT[i]())
    F.WORN = True
PB = '-4 -10 128 130'
put('p-shade', PB, '<ellipse cx="60" cy="113" rx="40" ry="6" fill="#17402B" opacity="0.22"/>')
for i, (k, f) in enumerate(Pz.PET.items(), 1):
    b, h = f()
    put(f'p-body{i}', PB, b); put(f'p-head{i}', PB, h); put(f'gear-pet{i}', PB, b + h)
for i in range(1, 6):
    b, f = Pz.WEAR[i]()
    if b: put(f'p-neck{i}b', PB, b)
    put(f'p-neck{i}', PB, f); put(f'gear-neck{i}', '4 58 112 62' if i == 5 else '24 56 72 54', b + f)
for r, a in fx.AURA.items():
    put(f'aura-{r}-1', '0 0 200 200', a['a']); put(f'aura-{r}-2', '0 0 200 200', a['b']); put(f'aura-{r}-3', '0 0 200 200', a['s'])
for r in fx.RC: put(f'rank-{r}', '-10 -10 68 58', fx.badge(r))
for k, f in fx.STAT.items(): put(f'stat-{k}', '-1 -1 42 42', f())

from items import drop
put('ui-drop', '-10 -12 20 26', drop(0, 0, 1))
put('ui-star', '-10 -10 20 20', __import__('ink').P(star4(0, 0, 9), '#FFFFFF', 'stroke="#6B3E06" stroke-width="1.2"'))
# คนสวนรายวันและสมุดนับผัก (อยู่ท้ายสุด เลข id ในไฟล์ก่อนหน้าจะได้ไม่ขยับ)
put('helper', FB, H.helper()); put('face-h', '20 8 120 124', H.portrait())
put('item-helper', '-2 -2 104 104', H.icon()); put('item-book', '-2 -2 104 104', H.book())
print(len(os.listdir(OUT)), 'files', total // 1024, 'KB')
