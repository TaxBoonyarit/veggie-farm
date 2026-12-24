from playwright.sync_api import sync_playwright
html = '''<link rel="stylesheet" href="style.css"><style>
html,body{overflow:visible;background:#bde8f7}
.s{position:relative;width:1200px;height:630px;overflow:hidden;background:#bde8f7;font-family:Mali}
.s img{position:absolute}
.bg{left:0;bottom:-70px;width:1200px}
h1{position:absolute;left:56px;top:84px;font-size:92px;line-height:1.25;color:#17402b;-webkit-text-stroke:0;text-shadow:0 0 0 #fff}
.t{position:absolute;left:44px;top:62px;padding:22px 34px 26px;border:7px solid #17402b;border-radius:44px;background:#fff;box-shadow:0 10px 0 #17402b}
.t b{display:block;font-size:84px;line-height:1.35;color:#17402b}.t i{display:block;font-style:normal;font-weight:600;font-size:34px;line-height:1.5;color:#17402b}
.man{position:absolute!important;left:640px;bottom:14px;width:330px}.pet{position:absolute!important;left:905px;bottom:10px;width:270px}
.stack img{inset:0;width:100%;height:100%}
.v{bottom:6px;height:230px}
</style><div class="s"><img class="bg" src="art/scene-hero.svg"><div class="t"><b>ไร่ผักบ้านทุ่ง</b><i>ปลูกผัก แต่งตัว สะสมสัตว์เลี้ยง</i><i>เล่นฟรีบนมือถือ</i></div>
<span class="aura S" style="left:855px;bottom:-60px;width:370px"><img src="art/aura-S-1.svg"><img src="art/aura-S-2.svg"><img src="art/aura-S-3.svg"></span>
<span class="stack pet">@PET</span><span class="stack man">@MAN</span>
<img class="v" style="left:40px" src="art/icon-tomato.svg"><img class="v" style="left:232px;height:205px" src="art/icon-pumpkin.svg"><img class="v" style="left:420px" src="art/icon-corn.svg"></div>'''
pet = ''.join(f'<img src="art/{x}.svg">' for x in ('p-shade', 'p-body4', 'p-neck4', 'p-head4'))
man = ''.join(f'<img src="art/{x}.svg">' for x in ('f-shade', 'f-hairback', 'f-arms', 'f-shirt2', 'f-shoes2', 'f-head', 'f-cord', 'f-hat2'))
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
    g = b.new_page(viewport={'width': 1200, 'height': 630})
    g.route('**/share.html', lambda r: r.fulfill(body='<!doctype html><meta charset="utf-8">' + html.replace('@PET', pet).replace('@MAN', man), content_type='text/html; charset=utf-8'))
    g.goto('http://127.0.0.1:4174/share.html'); g.wait_for_timeout(900)
    g.screenshot(path='/tmp/ic/share.png'); b.close()
