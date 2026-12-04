"""从 img/<id>.jpg 生成小图：img/thumb/<id>.jpg（160 方形，食材按钮用）、img/card/<id>.jpg（640×440，菜卡和首屏用）。"""
import os
from PIL import Image, ImageOps

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
for sub in ('thumb', 'card'):
    os.makedirs(os.path.join(ROOT, 'img', sub), exist_ok=True)
for f in sorted(os.listdir(os.path.join(ROOT, 'img'))):
    if not f.endswith('.jpg'): continue
    im = Image.open(os.path.join(ROOT, 'img', f)).convert('RGB')
    ImageOps.fit(im, (160, 160)).save(os.path.join(ROOT, 'img', 'thumb', f), quality=78, optimize=True)
    ImageOps.fit(im, (640, 440)).save(os.path.join(ROOT, 'img', 'card', f), quality=74, optimize=True, progressive=True)
print('ok')
