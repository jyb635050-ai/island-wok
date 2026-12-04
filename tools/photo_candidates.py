"""第一步：按食材在 Wikimedia Commons 搜候选照片（只留许可合规的），下载小缩略图，拼成对照图供人工挑选。
用法：python tools/photo_candidates.py [食材id ...]
输出：tools/cache/cand.json（候选元数据）、tools/cache/sheet_<n>.jpg（对照图，每行一种食材）
"""
import json, os, re, sys, time, urllib.parse, urllib.request
from PIL import Image, ImageDraw, ImageFont

HERE = os.path.dirname(os.path.abspath(__file__))
CACHE = os.path.join(HERE, 'cache'); os.makedirs(os.path.join(CACHE, 'thumb'), exist_ok=True)
UA = 'IslandWokBuilder/1.0 (static recipe site; low volume)'
LIC = re.compile(r'^(cc[- ]by(-sa)?[- ]\d\.\d|cc[- ]by(-sa)?[- ]\d\.\d[- ]\w+|cc0|public domain|pd)$', re.I)
QUERIES = {
    'pechay': 'pechay bok choy', 'pechay-baguio': 'napa cabbage', 'cabbage': 'cabbage head vegetable', 'kangkong': 'Ipomoea aquatica vegetable',
    'ampalaya': 'ampalaya bitter gourd', 'eggplant': 'long eggplant purple', 'sitaw': 'yardlong bean', 'baguio-beans': 'green beans Phaseolus vulgaris pods',
    'tomato': 'tomatoes market', 'potato': 'potatoes', 'carrot': 'carrots', 'squash': 'Cucurbita moschata fruit cut', 'chayote': 'chayote Sechium edule fruit',
    'broccoli': 'fresh broccoli vegetable market', 'cauliflower': 'cauliflower head', 'celery': 'celery stalks', 'bell-pepper': 'green bell pepper',
    'upo': 'bottle gourd Lagenaria siceraria fruit', 'patola': 'Luffa acutangula fruit', 'togue': 'mung bean sprouts', 'labanos': 'daikon radish',
    'corn': 'sweet corn cob', 'garlic': 'garlic bulbs', 'ginger': 'ginger rhizome', 'onion': 'red onions', 'scallion': 'spring onions scallions',
    'green-chili': 'green chili peppers Capsicum', 'pork-belly': 'samgyeopsal raw pork', 'pork-shoulder': 'raw pork meat', 'ground-pork': 'ground meat raw pork',
    'pork-ribs': 'raw pork ribs', 'chicken': 'whole raw chicken', 'beef': 'raw beef meat cubes', 'egg': 'chicken eggs', 'tokwa': 'tofu blocks',
    'tilapia': 'tilapia fish market', 'bangus': 'bangus milkfish', 'squid': 'squid market', 'shrimp': 'shrimp market', 'galunggong': 'Decapterus macrosoma',
}


def api(params):
    url = 'https://commons.wikimedia.org/w/api.php?' + urllib.parse.urlencode({'format': 'json', **params})
    for k in range(4):
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers={'User-Agent': UA}), timeout=30) as r:
                return json.load(r)
        except urllib.error.HTTPError as e:
            if e.code == 429: time.sleep(6 * (k + 1)); continue
            raise
    raise RuntimeError('429 too many times')


def get(url, path):
    if os.path.exists(path): return
    for k in range(4):
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers={'User-Agent': UA}), timeout=60) as r:
                open(path, 'wb').write(r.read()); return
        except urllib.error.HTTPError as e:
            if e.code == 429: time.sleep(6 * (k + 1)); continue
            raise


def candidates(iid, q, n=6):
    j = api({'action': 'query', 'generator': 'search', 'gsrsearch': f'{q} filetype:bitmap', 'gsrnamespace': 6, 'gsrlimit': 20,
             'prop': 'imageinfo', 'iiprop': 'url|extmetadata|size|mime', 'iiurlwidth': 300})
    pages = sorted((j.get('query') or {}).get('pages', {}).values(), key=lambda p: p.get('index', 99))
    out = []
    for p in pages:
        ii = (p.get('imageinfo') or [{}])[0]; m = ii.get('extmetadata', {})
        lic = (m.get('LicenseShortName') or {}).get('value', '').strip()
        artist = re.sub(r'<[^>]+>', '', (m.get('Artist') or {}).get('value', '')).strip()
        if not LIC.match(lic) or not artist or ii.get('mime') not in ('image/jpeg', 'image/png') or ii.get('width', 0) < 600: continue
        out.append({'title': p['title'], 'license': lic, 'author': artist, 'thumb': ii['thumburl'], 'w': ii['width'], 'h': ii['height']})
        if len(out) >= n: break
    return out


def main():
    ids = sys.argv[1:] or list(QUERIES)
    cf = os.path.join(CACHE, 'cand.json')
    cand = json.load(open(cf, encoding='utf-8')) if os.path.exists(cf) else {}
    for iid in ids:
        if iid not in cand or not cand[iid]:
            cand[iid] = candidates(iid, QUERIES[iid]); time.sleep(1)
            json.dump(cand, open(cf, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
        for k, c in enumerate(cand[iid]):
            get(c['thumb'], os.path.join(CACHE, 'thumb', f'{iid}_{k}.jpg')); time.sleep(0.5)
        print(iid, len(cand[iid]))
    # 对照图：每张 8 种食材，每行 6 个候选
    font = ImageFont.truetype('C:/Windows/Fonts/arial.ttf', 16)
    for s in range(0, len(ids), 8):
        chunk = ids[s:s + 8]
        sheet = Image.new('RGB', (160 + 6 * 210, 170 * len(chunk)), 'white'); d = ImageDraw.Draw(sheet)
        for r, iid in enumerate(chunk):
            d.text((5, 170 * r + 70), iid, fill='black', font=font)
            for k in range(len(cand[iid])):
                f = os.path.join(CACHE, 'thumb', f'{iid}_{k}.jpg')
                try:
                    im = Image.open(f).convert('RGB'); im.thumbnail((200, 150))
                    sheet.paste(im, (160 + 210 * k, 170 * r)); d.text((160 + 210 * k, 170 * r + 150), str(k), fill='red', font=font)
                except Exception as e:
                    d.text((160 + 210 * k, 170 * r + 60), 'ERR', fill='red', font=font)
        sheet.save(os.path.join(CACHE, f'sheet_{s // 8}.jpg'), quality=80)


main()
