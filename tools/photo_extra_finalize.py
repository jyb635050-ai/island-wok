"""成品菜/调料照片第二步：按 tools/cache/xpick.json（{id: 候选序号}）下载，重新向 Commons 核一次许可与作者，压缩并出小图。
菜：img/dish/<id>.jpg（宽 1000，≤200KB）＋ img/dish/card/<id>.jpg（640×440）
调料：img/season/<id>.jpg（宽 600）＋ img/season/thumb/<id>.jpg（96 方形）
写 tools/dish_photos.json、tools/season_photos.json，由 build_data.py 并进 data/。
"""
import io, json, os, re, time, urllib.parse, urllib.request
from PIL import Image, ImageOps

HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(HERE)
UA = 'IslandWokBuilder/1.0 (static recipe site; low volume)'
LIC = re.compile(r'^(cc[- ]by(-sa)?[- ]\d\.\d|cc[- ]by(-sa)?[- ]\d\.\d[- ]\w+|cc0|public domain|pd)$', re.I)
HAN = re.compile(r'[㐀-鿿]')
cand = json.load(open(os.path.join(HERE, 'cache', 'xcand.json'), encoding='utf-8'))
pick = json.load(open(os.path.join(HERE, 'cache', 'xpick.json'), encoding='utf-8'))
recipes = {r['id'] for r in json.load(open(os.path.join(ROOT, 'data', 'recipes.json'), encoding='utf-8'))}
pantry = {p['id'] for p in json.load(open(os.path.join(ROOT, 'data', 'pantry.json'), encoding='utf-8'))}


def fetch(url, binary=False):
    for k in range(5):
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers={'User-Agent': UA}), timeout=60) as r:
                b = r.read(); return b if binary else json.loads(b)
        except urllib.error.HTTPError as e:
            if e.code == 429: time.sleep(10 * (k + 1)); continue
            raise
    raise RuntimeError('429')


def clean_author(a):
    a = re.sub(r'\s+', ' ', a).strip(' —-')
    a = re.sub(r'\s*\(talk\)\s*$', '', a)
    return a.split('&amp;')[0].strip(' ,')


def save(im, path, limit_kb):
    for q in (80, 72, 64, 56, 48):
        im.save(path, 'JPEG', quality=q, optimize=True, progressive=True)
        if os.path.getsize(path) <= limit_kb * 1024: return


outs = {'dish': {}, 'season': {}}
for kind in outs:
    f = os.path.join(HERE, f'{kind}_photos.json')
    if os.path.exists(f): outs[kind] = json.load(open(f, encoding='utf-8'))
for iid, k in pick.items():
    kind = 'dish' if iid in recipes else 'season' if iid in pantry else None
    assert kind, iid
    c = cand[iid][k]
    d = os.path.join(ROOT, 'img', kind); small = os.path.join(d, 'card' if kind == 'dish' else 'thumb')
    os.makedirs(small, exist_ok=True)
    path = os.path.join(d, iid + '.jpg')
    if outs[kind].get(iid, {}).get('commons') == c['title'] and os.path.exists(path): continue
    j = fetch('https://commons.wikimedia.org/w/api.php?' + urllib.parse.urlencode({
        'action': 'query', 'format': 'json', 'titles': c['title'], 'prop': 'imageinfo', 'iiprop': 'url|extmetadata', 'iiurlwidth': 1000 if kind == 'dish' else 600}))
    ii = list(j['query']['pages'].values())[0]['imageinfo'][0]; m = ii['extmetadata']
    lic = m['LicenseShortName']['value'].strip(); artist = re.sub(r'<[^>]+>', '', m['Artist']['value']).strip()
    author = clean_author(artist)
    assert LIC.match(lic), (iid, lic)
    assert author and author in artist, (iid, artist)
    if HAN.search(author): print('!! 作者含汉字', iid, author)
    im = Image.open(io.BytesIO(fetch(ii['thumburl'], True))).convert('RGB')
    if kind == 'dish':
        im.thumbnail((1000, 1000)); save(im, path, 200)
        ImageOps.fit(im, (640, 440)).save(os.path.join(small, iid + '.jpg'), quality=74, optimize=True, progressive=True)
    else:
        im.thumbnail((600, 600)); save(im, path, 90)
        ImageOps.fit(im, (96, 96)).save(os.path.join(small, iid + '.jpg'), quality=78, optimize=True)
    outs[kind][iid] = {'file': f'img/{kind}/{iid}.jpg', 'commons': c['title'], 'author': author, 'license': lic}
    print(kind, iid, im.size, os.path.getsize(path) // 1024, 'KB', lic, author[:40], flush=True)
    time.sleep(1.2)
for kind, o in outs.items():
    o = {k: v for k, v in o.items() if k in pick}
    json.dump(o, open(os.path.join(HERE, f'{kind}_photos.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
print('dish', len(outs['dish']), 'season', len(outs['season']))
