"""ไอคอนแอปและภาพตอนแชร์: python3 icon.py ../dist/icon  แล้วแปลงเป็น PNG ด้วยเบราว์เซอร์"""
import sys, re, math
import farmer as F, pet as Pz, more, veg, house, scene
from ink import *
OUT = sys.argv[1]
tone = lambda s: re.sub(r'\{\{ (\w+) \}\}', lambda m: {'tc': '#F0503A', 'ts': '#C92C22', 'ti': '#6E1412', 'pc': '#FF9D3C', 'ps': '#E8741A', 'pi': '#7A3606'}[m[1]], s)

def rays(cx, cy, r, n, c, o=1):
    d = ''
    for i in range(n):
        a = i * 2 * math.pi / n
        d += f'M{cx} {cy}L{cx + r * math.cos(a):.1f} {cy + r * math.sin(a):.1f}L{cx + r * math.cos(a + math.pi / n):.1f} {cy + r * math.sin(a + math.pi / n):.1f}Z'
    return f'<path d="{d}" fill="{c}" opacity="{o}"></path>'

def girl(shirt=2, hat=2):
    return F.hair_back() + F.arms() + F.SHIRT[shirt]() + F.head() + F.hair_front() + (F.cord() if hat == 2 else '') + F.HAT[hat]()

def icon(k=1.0):
    g = lambda x, y, s, t: f'<g transform="translate({x} {y}) scale({s})">{t}</g>'
    o = '<rect width="512" height="512" fill="#7CCB4A"></rect>' + rays(256, 250, 420, 14, '#9ADB5F')
    body = g(-6, 40, 3.28, girl())
    body += g(16, 300, 2.05, tone(veg.VEG['tomato']())) + g(300, 292, 2.15, more.NEWVEG['corn'](True)) + g(168, 344, 1.75, tone(veg.VEG['kad']()))
    c = 256
    return o + f'<g transform="translate({c - c * k} {c - c * k}) scale({k})">{body}</g>'

def save(name, w, h, inner, extra=''):
    inner = re.sub(r'></(path|circle|ellipse|rect)>', '/>', inner)
    open(f'{OUT}/{name}.svg', 'w').write(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w} {h}" width="{w}" height="{h}" stroke-linejoin="round" stroke-linecap="round">{extra}{inner}</svg>')

save('full', 512, 512, icon())
save('mask', 512, 512, icon(.82))
save('icon', 512, 512, '<g clip-path="url(#r)">' + icon() + '</g>', '<clipPath id="r"><rect width="512" height="512" rx="112"/></clipPath>')
