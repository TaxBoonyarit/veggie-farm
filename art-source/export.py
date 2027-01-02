"""ส่งออกลายเส้นทั้งหมดเป็นไฟล์ SVG ของเกม: python3 export.py <โฟลเดอร์ art>"""
import os, sys, re, glob
import people, sly, veg, more, items, house, farmer as F, pet as Pz, fx, scene, face, helper as H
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
for k, f in {**face.FACE, **people.PEOPLE}.items():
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
for i in range(5):
    put(f'f-shirt{i + 6}', FB, sly.SHIRT[i]()); put(f'f-hat{i + 6}', FB, sly.HAT[i]()); put(f'gear-hat{i + 6}', '12 -16 136 88', sly.HAT[i]())
    F.WORN = False
    put(f'gear-shirt{i + 6}', '16 92 128 118', sly.SHIRT[i]())
    F.WORN = True
PB = '-4 -10 128 130'
put('p-shade', PB, '<ellipse cx="60" cy="113" rx="40" ry="6" fill="#17402B" opacity="0.22"/>')
for i, f in enumerate([*Pz.PET.values(), *sly.PET], 1):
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

def worm():  # หนอนตัวอ้วน ปล้องสลับสี หันหน้าไปทางขวา
    ink, w = '#5A2A0C', 'stroke="#5A2A0C" stroke-width="3"'
    seg = ''.join(f'<path d="M{x - 4} {y + 9}V{y + 13}M{x + 4} {y + 9}V{y + 13}" {w} fill="none"/><circle cx="{x}" cy="{y}" r="10" fill="{c}" {w}/><path d="M{x - 5} {y - 4}Q{x - 1} {y - 8} {x + 4} {y - 6}" fill="none" stroke="#FFF3BF" stroke-width="2.4"/>'
                  for x, y, c in ((13, 38, '#FF9F45'), (25, 33, '#FFD45C'), (38, 34, '#FF9F45')))
    return (seg + f'<path d="M50 16Q48 7 42 6M59 16Q62 7 68 7" fill="none" {w}/><circle cx="42" cy="6" r="3" fill="#E5533D" {w}/><circle cx="68" cy="7" r="3" fill="#E5533D" {w}/>'
            f'<circle cx="55" cy="29" r="15" fill="#FFD45C" {w}/><path d="M45 23Q48 17 55 17" fill="none" stroke="#FFF3BF" stroke-width="2.6"/>'
            f'<circle cx="51" cy="28" r="2.7" fill="{ink}"/><circle cx="62" cy="28" r="2.7" fill="{ink}"/><circle cx="52" cy="27" r="1" fill="#fff"/><circle cx="63" cy="27" r="1" fill="#fff"/>'
            f'<path d="M52 34Q57 40 62 34Z" fill="#8E2F1C" stroke="{ink}" stroke-width="2"/><circle cx="46" cy="33" r="2.4" fill="#FF9F8A"/><circle cx="66" cy="33" r="2.2" fill="#FF9F8A"/>')
put('prank-worm', '0 0 74 54', worm())

def locust():  # ตั๊กแตนสีน้ำตาล ไม่กลืนกับใบผักหันขวา ขาหลังงอสูง
    w = 'stroke="#5A2A0C" stroke-width="3"'
    return (f'<path d="M24 38L13 49H6M40 40L38 50H44M50 39L52 50H58" fill="none" {w}/><path d="M8 30Q10 20 30 21L56 24Q62 34 54 40Q32 45 14 38Z" fill="#E8A24A" {w}/>'
            f'<path d="M7 27Q24 12 48 24Q34 34 12 33Z" fill="#F8DCA0" {w}/><path d="M18 27Q30 22 42 25" fill="none" stroke="#A5601F" stroke-width="2"/>'
            f'<path d="M36 37L23 14L12 44" fill="none" stroke="#5A2A0C" stroke-width="8"/><path d="M36 37L23 14" fill="none" stroke="#A5601F" stroke-width="3.6"/><path d="M23 14L12 44" fill="none" stroke="#D9822B" stroke-width="2.4"/>'
            f'<path d="M58 17Q58 6 48 3M65 17Q68 7 75 6" fill="none" {w}/><ellipse cx="61" cy="27" rx="12.5" ry="13" fill="#E8A24A" {w}/><circle cx="58" cy="25" r="4.6" fill="#fff" stroke="#5A2A0C" stroke-width="2"/><circle cx="68" cy="25" r="4.2" fill="#fff" stroke="#5A2A0C" stroke-width="2"/>'
            f'<circle cx="59" cy="26" r="2.1" fill="#5A2A0C"/><circle cx="68.500" cy="26" r="2.1" fill="#5A2A0C"/><path d="M59 34Q63 37 67 34" fill="none" stroke="#5A2A0C" stroke-width="2.2"/>')
def drought():  # แดดจ้าเหนือดินแตกระแหง
    w = 'stroke="#5A2A0C" stroke-width="3"'
    rays = ''.join(f'<path d="M37 -3L41 6H33Z" transform="rotate({a} 37 22)" fill="#FFB12E" stroke="#5A2A0C" stroke-width="2"/>' for a in range(-105, 106, 35))
    return (f'<g transform="translate(0 6)">{rays}<circle cx="37" cy="22" r="14" fill="#FFD84D" {w}/><circle cx="32" cy="21" r="2" fill="#5A2A0C"/><circle cx="42" cy="21" r="2" fill="#5A2A0C"/><path d="M28 16L34 18M46 16L40 18M32 29Q37 25 42 29" fill="none" stroke="#5A2A0C" stroke-width="2.2"/>'
            f'<path d="M4 42Q37 32 70 42V52Q37 60 4 52Z" fill="#D9955A" {w}/><path d="M22 38L27 45L20 50L23 55M27 45L37 47L42 38M37 47L36 56M52 39L49 47L56 55M49 47L37 47" fill="none" stroke="#7A4218" stroke-width="2.2"/></g>')
def storm():  # เมฆดำ ฟ้าผ่า ลมหมุน
    w = 'stroke="#26344F" stroke-width="3"'
    return (f'<path d="M12 47L8 55M24 48L20 57M58 47L54 56M68 45L65 52" fill="none" stroke="#4FA8E0" stroke-width="3.4"/>'
            f'<path d="M16 41Q3 41 4 30Q5 20 16 20Q18 6 32 6Q43 5 48 14Q62 10 66 22Q75 24 73 33Q71 41 61 41Z" fill="#7F93B8" {w}/><path d="M15 25Q19 23 22 25M25 14Q29 10 35 11M52 19Q57 18 60 22" fill="none" stroke="#C3D0E6" stroke-width="2.6"/>'
            f'<path d="M42 30L29 47H37L32 60L49 41H41L47 30Z" fill="#FFD84D" {w}/><path d="M24 26L30 28M52 26L46 28" stroke="#26344F" stroke-width="2.400" fill="none"/><circle cx="28" cy="31" r="2" fill="#26344F"/><circle cx="52" cy="31" r="2" fill="#26344F"/>')
def friends():  # เพื่อนชาวสวนสองคนยืนเคียงกัน
    def kid(x, shirt, hat, hair):
        w = 'stroke="#23110C" stroke-width="3"'
        return (f'<g transform="translate({x} 0)"><path d="M4 94Q4 64 28 64Q52 64 52 94Z" fill="{shirt}" {w}/><path d="M10 40Q8 66 14 68H42Q48 66 46 40Z" fill="{hair}" {w}/><circle cx="28" cy="47" r="17" fill="#F6C79B" {w}/>'
                f'<circle cx="22" cy="49" r="2.6" fill="#2A140D"/><circle cx="34" cy="49" r="2.6" fill="#2A140D"/><path d="M23 56Q28 61 33 56" fill="none" stroke="#6E1412" stroke-width="2.4"/><circle cx="17" cy="55" r="2.6" fill="#F58E7E"/><circle cx="39" cy="55" r="2.6" fill="#F58E7E"/>'
                f'<path d="M-1 40Q12 33 14 24Q20 12 28 12Q36 12 42 24Q44 33 57 40Q28 48 -1 40Z" fill="{hat}" {w}/><path d="M13 29Q28 35 43 29" fill="none" stroke="#B0462E" stroke-width="4"/></g>')
    return kid(42, '#7CC4F0', '#FFE07A', '#4A3A36') + kid(2, '#FF8A6B', '#F2C14E', '#6B4226')
def officer(cap, cap2, shirt, badge, extra):  # คนเฝ้าสวนกับตำรวจหมู่บ้าน หมวกแก๊ปมีตรา
    w = 'stroke="#23110C" stroke-width="3"'
    return (f'<path d="M10 98Q10 72 50 72Q90 72 90 98Z" fill="{shirt}" {w}/><path d="M40 73L50 84L60 73" fill="#fff" {w}/><circle cx="50" cy="50" r="25" fill="#E9B384" {w}/><path d="M26 46Q24 60 30 62M74 46Q76 60 70 62" fill="none" stroke="#3A2A24" stroke-width="5"/>'
            f'<circle cx="41" cy="53" r="3.2" fill="#2A140D"/><circle cx="59" cy="53" r="3.2" fill="#2A140D"/><path d="M34 45L45 47M66 45L55 47" stroke="#2A140D" stroke-width="3" fill="none"/><path d="M39 64Q44 60 50 63Q56 60 61 64Q56 68 50 66Q44 68 39 64Z" fill="#3A2A24"/>'
            f'<path d="M20 32Q22 10 50 9Q78 10 80 32Q50 24 20 32Z" fill="{cap}" {w}/><path d="M22 32Q50 23 78 32L82 41Q50 31 18 41Z" fill="{cap2}" {w}/><path d="M50 12L58 15V21Q57 26 50 29Q43 26 42 21V15Z" fill="{badge}" stroke="#23110C" stroke-width="2.2"/>{extra}')
def sack():  # ถุงผักที่ฉกมา
    w = 'stroke="#5A2A0C" stroke-width="3"'
    return (f'<path d="M28 22Q22 4 34 8Q38 2 42 10Q52 2 50 20" fill="#8CCB55" stroke="#17452B" stroke-width="3"/><circle cx="47" cy="18" r="8" fill="#F2503F" {w}/><path d="M22 22Q38 28 56 22L54 30Q72 42 66 54Q60 60 39 60Q16 60 11 53Q6 40 24 30Z" fill="#D9A566" {w}/><path d="M23 30Q39 35 55 30" fill="none" stroke="#8E2F1C" stroke-width="4"/>'
            f'<path d="M18 42Q17 48 20 52" fill="none" stroke="#F6D79A" stroke-width="3"/><path d="M32 39H47V52H32Z" fill="#F0C98C" stroke="#7A4218" stroke-width="2.4" stroke-dasharray="3 4"/>')
put('item-guard', '0 4 100 96', officer('#5E9E36', '#3F7A2E', '#6DB33F', '#FFD84D', ''))
put('item-police', '0 4 100 96', officer('#8A5A34', '#6B4226', '#C98F55', '#FFE27A', '<path d="M22 84L27 81L32 84V90L27 94L22 90Z" fill="#FFD84D" stroke="#23110C" stroke-width="2"/>'))
put('prank-steal', '2 0 72 64', sack())
put('item-tfriend', '-2 4 104 96', friends())
put('prank-locust', '0 0 78 54', locust())
put('prank-drought', '0 0 74 68', drought())
put('prank-storm', '0 0 78 62', storm())
put('ui-star', '-10 -10 20 20', __import__('ink').P(star4(0, 0, 9), '#FFFFFF', 'stroke="#6B3E06" stroke-width="1.2"'))
# คนสวนรายวันและสมุดนับผัก (อยู่ท้ายสุด เลข id ในไฟล์ก่อนหน้าจะได้ไม่ขยับ)
put('helper', FB, H.helper()); put('face-h', '20 8 120 124', H.portrait())
put('item-helper', '-2 -2 104 104', H.icon()); put('item-book', '-2 -2 104 104', H.book())
# คอกสัตว์
import animals as AN
AB = '-16 -4 160 122'
AS = '<ellipse cx="80" cy="111" rx="44" ry="6" fill="#17402B" opacity="0.22"></ellipse>'
put('pet-hen', AB, AS + AN.hen()); put('pet-sheep', AB, AS + AN.sheep()); put('pet-sheep-0', AB, AS + AN.sheep(False))
put('good-hen', '4 2 52 58', AN.PROD['hen']()); put('good-sheep', '2 2 58 58', AN.PROD['sheep']())
import ranch as RC
put('baby-hen', AB, AS + RC.chick()); put('baby-sheep', AB, AS + RC.lamb()); put('sick-hen', AB, AS + RC.sick_hen()); put('sick-sheep', AB, AS + RC.sick_sheep())
put('care-pellet', '-2 0 104 104', RC.feed()); put('care-med', '-2 0 104 104', RC.med()); put('care-vita', '-2 0 104 104', RC.vita())
put('face-vet', '20 8 120 124', RC.vet()); put('face-keeper', '20 8 120 124', RC.keeper()); put('pen-grave', '10 24 100 90', RC.grave())
AN.barn();  # วาดทิ้ง เลข id ของภาพถัดไปจะได้ไม่ขยับ
put('item-tpen', '-2 0 104 96', AN.pen())
# บ้านขั้น 5-6 สีหลังคา ลานบ้าน และชุดแฟชั่น
import manor as MN, season as SSN
HS = '<ellipse cx="100" cy="132" rx="94" ry="7" fill="#17402B" opacity="0.22"/>'
for k in (5, 6): put(f'house-{k}', '0 -4 200 144', HS + f'<g transform="translate(1 4) scale(.99 .97)">{MN.HOUSE[k]()}</g>')
for k in MN.TILE:
    for i in range(3): put(f'house-{k}-r{i + 1}', '0 -4 200 144', HS + (f'<g transform="translate(1 4) scale(.99 .97)">{MN.roofed(k, i)}</g>' if k > 4 else MN.roofed(k, i)))
for k, (vb, f) in SSN.ART.items(): put(k, vb, f())
for k in MN.YARD: put(f'yard-{k}', MN.LOT, MN.YARD[k]()); put(f'deco-{k}', '-4 -4 108 108', MN.ICON[k]())
for i, (h, s) in enumerate(MN.SUIT, 1): put(f'f-suit{i}', FB, s()); put(f'f-suithat{i}', '0 -14 160 234', h())
# ชิ้นที่ขยับในเกม: เปลือกตา เมฆลอย ผีเสื้อ
SK, LID = F.SK, '#2A140D'
put('f-blink', FB, ''.join(P(ell(x, 73.500, 8.800, 9.600), SK) + P(brush([(x - 7, 73), (x - 3, 76.500), (x + 3, 76.500), (x + 7, 73)], 2.800, .6, .6), LID) for x in (66, 94)))
# ทุ่งหญ้าและสัตว์ 0.19 (ท้ายสุด เลข id ในไฟล์ก่อนหน้าจะได้ไม่ขยับ)
import herd as HD
for k in HD.GROWN:
    for c in range(3):
        n = f'-c{c}' if c else ''
        for name, f in ((f'pet-{k}', HD.GROWN[k]), (f'baby-{k}', HD.YOUNG[k])) + (((f'pet-{k}-0', lambda: AN.sheep(False)),) if k == 'sheep' else ()):
            if not os.path.exists(f'{OUT}/{name}{n}.svg'): put(name + n, AB, AS + HD.coat(k, c, f))
            put(name + n + '-z', AB, AS + HD.coat(k, c, f, True))
    put(f'gold-{k}', '0 0 62 62', HD.golden(k))
for k in ('duck', 'cow', 'buffalo'): put(f'sick-{k}', AB, AS + HD.ill(k))
put('good-duck', '4 2 52 58', AN.PROD['duck']()); put('good-cow', '6 0 48 60', AN.PROD['cow']()); put('good-buffalo', '6 0 48 60', HD.bufmilk())
for k, (vb, f) in HD.MEADOW.items(): put(k, vb, f())
put('feed-mash', '-2 0 104 104', RC.mash()); put('feed-hay', '-2 0 104 104', RC.hay(crops['pumpkin'](True)))  # อาหารสัตว์ 0.20
print(len(os.listdir(OUT)), 'files', total // 1024, 'KB')
