import sys
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
    for src, out, n in (('full','icon-192',192),('full','icon-512',512),('full','icon-180',180),('mask','icon-mask-512',512),('icon','round',256)):
        g = b.new_page(viewport={'width': n, 'height': n})
        g.set_content(f'<body style="margin:0;background:transparent"><img src="data:image/svg+xml;base64,{__import__("base64").b64encode(open(f"/tmp/ic/{src}.svg","rb").read()).decode()}" style="width:{n}px;height:{n}px;display:block">')
        g.wait_for_timeout(200)
        g.screenshot(path=f'/tmp/ic/{out}.png', omit_background=True)
    b.close()
