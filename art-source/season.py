"""ฉากฤดูกาล ฟ้าตามเวลา และของแต่งลานประจำฤดู"""
import math, re
from scene import *
from ink import *
import scene

def moon(x, y, r):
    d = f'M{x + r * .35} {y - r}A{r} {r} 0 1 0 {x + r * .95} {y + r * .5}A{r * .82} {r * .82} 0 0 1 {x + r * .35} {y - r}Z'
    return f'<circle cx="{x}" cy="{y}" r="{r * 1.9}" fill="#FFF3C4" opacity="0.12"/>' + f'<path d="{d}" fill="#FFE9A3" stroke="{AU}" stroke-width="1.8"/>'
def tiny(x, y, r): return P(star4(x, y, r), '#FFF3C4')
def rect(c): return f'<rect width="390" height="142" fill="{c}"/>'
SKY = dict(
  morn=rect('#FFE3C2') + '<path d="M0 74C120 62 270 62 390 74V142H0Z" fill="#FFD0A6"/>' + sun(246, 90, 12.5),
  day=rect('#BDE8F7') + sun(246, 60, 11.5),
  dusk=rect('#FFB98A') + '<path d="M0 70C120 60 270 60 390 70V142H0Z" fill="#FF9A76"/><path d="M0 92C120 84 270 84 390 92V142H0Z" fill="#F98468"/>' + sun(246, 98, 13).replace('#FFD94F', '#FFC247').replace('#F9B52E', '#F28A2E'),
  night=rect('#33457F') + '<path d="M0 78C120 66 270 66 390 78V142H0Z" fill="#40569A"/>' + moon(246, 62, 12.5) + ''.join(tiny(x, y, r) for x, y, r in ((22, 60, 3), (74, 74, 2.2), (118, 56, 3.2), (150, 78, 2), (190, 62, 2.6), (212, 88, 2), (284, 82, 2.6), (312, 58, 3.2), (352, 76, 2.4), (376, 58, 2.6), (46, 92, 1.8))))
FAR, NEAR = ('M-60 132C-34 128 -18 120 -4 112C40 80 92 84 140 104C196 78 270 74 394 104C412 109 432 118 450 128V176H-60Z', 'M-4 124C70 104 170 118 236 114C300 108 350 112 394 120V146H-4Z')
def land():
    o = hills(390, 122, FAR, NEAR, 142)
    for i in range(4): o += P(lens3(150 + i * 8, 121 + i * 4, 210, 117 + i * 5, 268, 117 + i * 5, 316 + i * 6, 121 + i * 4, .9), G, 'opacity="0.35"')
    o += palm(28, 129, .98) + bush(8, 130, .72) + banana(62, 130, .74) + tuft(35, 133, .7) + tuft(56, 133, .62) + tuft(68.5, 133, .66)
    return o + tuft(98, 131, .72) + tuft(268, 130, .72) + bush(386, 130, .7)
def dye(s, m): return re.sub('|'.join(m), lambda k: m[k[0].upper()], s, flags=re.I) if m else s
def mist(y, o): return f'<path d="M-10 {y}C60 {y-7} 110 {y+4} 190 {y-3}C260 {y-9} 330 {y+3} 400 {y-3}V{y+8}C320 {y+13} 250 {y+3} 180 {y+9}C110 {y+14} 60 {y+4} -10 {y+9}Z" fill="#FFFFFF" opacity="{o}"/>'
C = dict(
  cool={'#A5D964': '#C3DC84', '#98CF55': '#B4D274', '#8CCFA8': '#A9CFD6', '#6FB891': '#8DB9C6', '#3F8A68': '#4F7F92'},
  hot={'#A5D964': '#E3D26E', '#98CF55': '#D9C45C', '#8CCFA8': '#D5C57A', '#6FB891': '#BFAA5E', '#3F8A68': '#8C7434', '#6DBB3F': '#9DBB45', '#4C9A33': '#86912F', '#8ED45B': '#BCCB58', '#5CB040': '#94A83C', '#3F9A3C': '#7C9434', '#7CC94F': '#ADC04C', '#4FA23E': '#8A9A38'},
  rain={'#A5D964': '#86CB62', '#98CF55': '#76BE55', '#8CCFA8': '#74BC9C', '#6FB891': '#559F83', '#3F8A68': '#2F7159', '#6DBB3F': '#55AE42', '#8ED45B': '#6CC554'})
CL = dict(
  cool=cloud(101, 72, .34) + cloud(300, 70, .30),
  hot=cloud(110, 74, .26),
  rain=''.join(cloud(x, y, s, '#E3EDF3').replace('#D9F1FA', '#B9CBD8').replace('#4E9DBD', '#5E7F96') for x, y, s in ((92, 70, .62), (150, 62, .5), (232, 74, .56), (300, 66, .62), (360, 74, .5))))
def far(k):  # ดอกไม้ประจำฤดูบนเนิน
    pts = ((104, 134), (118, 137), (134, 134), (150, 138), (286, 136), (300, 133), (318, 137), (336, 134), (352, 138))
    if k == 'cool': return mist(108, .55) + ''.join(tube(f'M{x} {y+5}V{y}', 1, '#6DBB3F', G, .7) + flower(x, y - 1, 3.6, ('#FF9FC0', '#FFFFFF', '#E56AA0')[i % 3], '#FFB03C', '#5B4636', 5, 10, .9, None) for i, (x, y) in enumerate(pts))
    return ''
def puddle(x, y, r): return f'<ellipse cx="{x}" cy="{y}" rx="{r}" ry="{r*.34}" fill="#8FD3EA" stroke="#3F8FAF" stroke-width="1.4"/><path d="M{x-r*.5} {y-r*.05}C{x-r*.2} {y-r*.18} {x+r*.1} {y-r*.18} {x+r*.35} {y-r*.08}" stroke="#fff" stroke-width="1.3" fill="none" opacity=".8"/>'
F0 = scene.field()
def ground(k):
    s = dye(F0, C[k])
    if k == 'cool':
        for a in ('#FFE07A', '#FFFFFF'): s = s.replace(a, '#FF9FC0' if a == '#FFE07A' else a)
    if k == 'hot':
        crack = lambda x, y: S(f'M{x-7} {y}L{x-2} {y+3}L{x+1} {y-2}L{x+7} {y+1}M{x-2} {y+3}L{x-3} {y+8}', '#A8893A', 1.3)
        s += ''.join(crack(x, y) for x, y in ((382, 40), (9, 122), (381, 160), (9, 236), (381, 275), (9, 350), (381, 380)))
    if k == 'rain':
        s += ''.join(puddle(x, y, 9) for x, y in ((384, 46), (7, 124), (384, 160), (7, 238), (384, 276), (7, 352), (384, 382)))
    return s
# ของแต่งลานประจำฤดู
SHD = lambda rx=30: f'<ellipse cx="50" cy="88" rx="{rx}" ry="5" fill="#17402B" opacity=".22"/>'
def fire():
    o = SHD(32)
    for a in (-1, 1): o += tube(f'M{50 - a * 25} 86L{50 + a * 20} 72', 9, '#A9693A', BR, 1.8, '#D3955A') + sh(ell(50 - a * 25, 86, 4.6, 5), '#EBB873', BR, 1.6)
    o += sh('M50 14C54 28 72 36 70 56C69 70 60 77 50 77C39 77 30 69 30 57C30 46 37 43 38 32C43 36 45 40 45 44C50 36 52 26 50 14Z', '#FF8A2B', RD, 2, '#E8501F', (47, 50), .86, (.5, 1))
    o += P('M51 38C53 47 62 52 61 62C60 70 56 74 50 74C44 74 39 69 39 62C39 57 42 54 43 49C46 52 47 54 48 56C51 50 52 45 51 38Z', '#FFD94F') + P('M50 57C52 62 55 63 55 68C55 72 53 74 50 74C47 74 45 72 45 68C45 64 49 62 50 57Z', '#FFF7D6')
    for x, y, r in ((20, 85, 7), (34, 90, 7.5), (50, 91, 8), (66, 90, 7.5), (80, 85, 7)): o += sh(ell(x, y, r, r * .72), '#B9C0C4', '#3B474D', 1.7, '#8C979D', (x - 1, y - 2), .85)
    return o
def kite():
    q = '#E4572E'
    o = S('M52 50C60 66 40 78 50 92', '#5B4636', 1.6)
    d = 'M50 6C58 10 64 20 62 27C76 25 90 32 94 44C82 46 66 45 58 40C57 46 60 52 66 58C58 62 54 60 50 56C46 60 42 62 34 58C40 52 43 46 42 40C34 45 18 46 6 44C10 32 24 25 38 27C36 20 42 10 50 6Z'
    o += sh(d, '#FF7B54', RD, 2.2, q, (48, 26), .88, (.5, 1))
    o += P('M50 12C54 15 58 21 56 26C52 24 48 24 44 26C42 21 46 15 50 12Z', '#FFE07A') + P('M88 41C80 34 72 31 64 32C68 38 78 41 88 41ZM12 41C20 34 28 31 36 32C32 38 22 41 12 41Z', '#FFE07A')
    o += S('M50 26V55M40 30C46 27 54 27 60 30', RD, 1.5) + ''.join(P(lens(x, y, x + 2, y + 5, x, y + 10, 2), '#3D8BD4') for x, y in ((37, 60), (63, 60)))
    for y, c in ((68, '#FFE07A'), (80, '#6CC554')): o += sh(f'M50 {y}L42 {y-4}V{y+4}ZM50 {y}L58 {y-4}V{y+4}Z', c, BR, 1.4)
    return o
def frog():
    o = SHD(30)
    o += tube('M66 84C70 66 66 46 60 30', 4, '#6DBB3F', G, 1.6, '#A9DE6C')
    o += sh('M14 32C18 12 40 4 58 8C80 10 94 24 93 38C84 33 78 34 72 39C66 33 58 33 52 38C45 32 38 33 32 38C26 32 20 31 14 32Z', '#5DBB4A', G, 2.2, '#3F9A3C', (48, 18), .86, (.5, 1)) + S('M56 9C54 18 53 28 52 37M56 9C44 14 36 24 32 36M58 9C66 16 71 26 72 38M58 9C74 14 84 22 90 33', G, 1.1, 'opacity=".55"')
    o += sh('M22 86C16 78 22 68 31 70L30 86ZM74 86C80 78 74 68 65 70L66 86Z', '#6CC554', G, 2, '#4C9A33', (26, 76), .8)
    o += sh('M28 64C28 48 38 40 48 40C58 40 68 48 68 64C70 80 62 88 48 88C34 88 26 80 28 64Z', '#8EDB63', G, 2.2, '#5CB040', (45, 62), .88, (.5, 1))
    o += P('M36 74C37 67 59 67 60 74C61 82 56 86 48 86C40 86 35 82 36 74Z', '#F3F8CF')
    for x in (38, 58): o += f'<circle cx="{x}" cy="51" r="4.4" fill="#17352A"/><circle cx="{x-1.4}" cy="49.4" r="1.5" fill="#fff"/>'
    o += S('M42 58C45 62 51 62 54 58', G, 2) + ''.join(f'<ellipse cx="{x}" cy="59" rx="3.4" ry="2.2" fill="#FF9FA8"/>' for x in (32.5, 63.5))
    return o + sh('M60 70C65 66 70 68 71 73C70 77 65 77 61 76Z', '#8EDB63', G, 1.8)

YARD = dict(fire=fire, kite=kite, frog=frog)
ART = {**{f'sky-{k}': ('0 0 390 142', lambda v=v: v) for k, v in SKY.items()},
       **{f'field-{k}': ('0 0 390 560', lambda k=k: ground(k)) for k in C},
       **{f'land-{k}': ('0 0 390 142', lambda k=k: CL[k] + dye(land(), C[k]) + far(k) + (''.join(puddle(x, y, r) for x, y, r in ((122, 135, 11), (306, 136, 13))) if k == 'rain' else '')) for k in C}}
