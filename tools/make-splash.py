import os, sys
from PIL import Image
site = sys.argv[1]; share = float(sys.argv[2]) if len(sys.argv) > 2 else 0.55
res = os.path.join(os.path.dirname(__file__), '..', 'android', 'app', 'src', 'main', 'res')
im = Image.open(os.path.join(site, 'assets', 'satania-logo.webp')).convert('RGB'); os.makedirs(f'{res}/drawable-nodpi', exist_ok=True); im.save(f'{res}/drawable-nodpi/splash_logo.png', optimize=True)
for q, h in [('', 360), ('-h480dp', 480), ('-h540dp', 540), ('-h600dp', 600), ('-h720dp', 720), ('-h810dp', 810), ('-h1000dp', 1000)]:
    L = round(h * share); W = round(L * im.width / im.height); S = max(28, round(L * 0.12)); G = round(L * 0.07)
    os.makedirs(f'{res}/values{q}', exist_ok=True)
    open(f'{res}/values{q}/dimens.xml', 'w').write(f'''<?xml version="1.0" encoding="utf-8"?>
<resources>
    <dimen name="splash_logo_h">{L}dp</dimen>
    <dimen name="splash_logo_w">{W}dp</dimen>
    <dimen name="splash_spinner">{S}dp</dimen>
    <dimen name="splash_gap">{G}dp</dimen>
    <dimen name="splash_shift">{G + S}dp</dimen>
</resources>
''')
print('splash resources written')
