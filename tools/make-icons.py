import sys, io, os
from PIL import Image, ImageDraw, ImageFont
from fontTools.ttLib import TTFont
site = sys.argv[1]; res = os.path.join(os.path.dirname(__file__), '..', 'android', 'app', 'src', 'main', 'res')
f = TTFont(os.path.join(site, 'fonts', 'forum-400.woff2')); f.flavor = None; buf = io.BytesIO(); f.save(buf); buf.seek(0)
font = lambda s: ImageFont.truetype(io.BytesIO(buf.getvalue()), s)
logo = Image.open(os.path.join(site, 'assets', 'satania-logo.webp')).convert('RGB')
W, H = 320, 180
b = Image.new('RGB', (W, H), (7, 7, 7)); d = ImageDraw.Draw(b)
sig = logo.crop((0, 0, logo.width, int(logo.height * 0.84)))
lg = sig.copy(); lg.thumbnail((118, 118)); b.paste(lg, (20, (H - lg.height) // 2))
x = 20 + lg.width + 18
d.text((x, 54), 'SATANIA', font=font(34), fill=(244, 242, 236))
d.text((x, 98), 'ARCHIVE', font=font(34), fill=(244, 242, 236))
d.line((x, 92, x + 126, 92), fill=(90, 90, 90), width=1)
os.makedirs(f'{res}/drawable-xhdpi', exist_ok=True); b.save(f'{res}/drawable-xhdpi/banner.png')
for name, px in [('mdpi', 48), ('hdpi', 72), ('xhdpi', 96), ('xxhdpi', 144), ('xxxhdpi', 192)]:
    ic = Image.new('RGB', (px, px), (7, 7, 7)); l = logo.copy(); l.thumbnail((int(px * .92), int(px * .92)))
    ic.paste(l, ((px - l.width) // 2, (px - l.height) // 2)); os.makedirs(f'{res}/mipmap-{name}', exist_ok=True); ic.save(f'{res}/mipmap-{name}/ic_launcher.png')
print('banner + icons written')
