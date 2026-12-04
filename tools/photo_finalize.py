"""第二步：按人工挑选结果（tools/cache/pick.json：{食材id: 候选序号}）下载宽 1000 的缩略图，压到 ≤300KB，写 tools/photos.json。
作者名取 Commons Artist 字段去标签后的文字，只做去前缀/去 (talk) 这种清理，保证仍是原文的一部分。
"""
import io, json, os, re, time, urllib.parse, urllib.request
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(HERE)
UA = 'IslandWokBuilder/1.0 (static recipe site; low volume)'
cand = json.load(open(os.path.join(HERE, 'cache', 'cand.json'), encoding='utf-8'))
pick = json.load(open(os.path.join(HERE, 'cache', 'pick.json'), encoding='utf-8'))
os.makedirs(os.path.join(ROOT, 'img'), exist_ok=True)


def fetch(url):
    for k in range(5):
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers={'User-Agent': UA}), timeout=60) as r:
                return r.read()
        except urllib.error.HTTPError as e:
            if e.code == 429: time.sleep(8 * (k + 1)); continue
            raise
    raise RuntimeError('429')


def clean_author(a):
    a = re.sub(r'\s+', ' ', a).strip(' —-')
    a = re.sub(r'\s*\(talk\)\s*$', '', a)
    a = a.split('&amp;')[0].strip(' ,')
    return a


prev_f = os.path.join(HERE, 'photos.json')
prev = json.load(open(prev_f, encoding='utf-8')) if os.path.exists(prev_f) else {}
out = {}
for iid, k in pick.items():
    c = cand[iid][k]
    if prev.get(iid, {}).get('commons') == c['title'] and os.path.exists(os.path.join(ROOT, 'img', iid + '.jpg')):
        out[iid] = prev[iid]; continue
    q = urllib.parse.urlencode({'action': 'query', 'format': 'json', 'titles': c['title'], 'prop': 'imageinfo', 'iiprop': 'url', 'iiurlwidth': 1000})
    j = json.loads(fetch('https://commons.wikimedia.org/w/api.php?' + q))
    url = list(j['query']['pages'].values())[0]['imageinfo'][0]['thumburl']
    im = Image.open(io.BytesIO(fetch(url))).convert('RGB')
    im.thumbnail((1000, 1000))
    path = os.path.join(ROOT, 'img', iid + '.jpg')
    for qual in (82, 75, 68, 60, 52):
        im.save(path, 'JPEG', quality=qual, optimize=True, progressive=True)
        if os.path.getsize(path) <= 280 * 1024: break
    out[iid] = {'file': f'img/{iid}.jpg', 'commons': c['title'], 'author': clean_author(c['author']), 'license': c['license']}
    print(iid, im.size, os.path.getsize(path) // 1024, 'KB', out[iid]['author'])
    time.sleep(1.2)
json.dump(out, open(os.path.join(HERE, 'photos.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
