"""把 tools/src_*.py 的可读源数据生成 data/*.json，并做自检（逐道菜报告问题，比判卷更细）。
用法：python tools/build_data.py
照片信息来自 tools/photos.json（食材）、dish_photos.json（成品菜）、season_photos.json（调料），格式 {id: {file, commons, author, license}}，没有就是 null。
"""
import json, os, re, sys
HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
sys.path.insert(0, HERE)
from src_base import INGREDIENTS, PANTRY, DA_PRICES  # noqa: E402
from src_recipes1 import R1  # noqa: E402
try:
    from src_recipes2 import R2  # noqa: E402
except ImportError:
    R2 = []

def load_photos(name):
    f = os.path.join(HERE, name)
    return json.load(open(f, encoding='utf-8')) if os.path.exists(f) else {}


photos = load_photos('photos.json')               # 食材
dish_photos = load_photos('dish_photos.json')     # 成品菜（photo_extra*.py）
season_photos = load_photos('season_photos.json') # 调料

ings = []
for (iid, zh, en, tl, cat, unit, da, tz, te) in INGREDIENTS:
    ings.append({'id': iid, 'name': {'zh': zh, 'en': en, 'tl': tl}, 'cat': cat, 'unit': unit,
                 'da': {'name': da, 'price': DA_PRICES[da]} if da else None,
                 'tip': {'zh': tz, 'en': te}, 'photo': photos.get(iid)})
pantry = [{'id': pid, 'name': {'zh': zh, 'en': en}, 'unit': u, 'cn': cn, 'saltPct': s,
           'alt': {'zh': a[0], 'en': a[1]} if a else None, 'photo': season_photos.get(pid)} for (pid, zh, en, u, cn, s, a) in PANTRY]
iby = {i['id']: i for i in ings}
pby = {p['id']: p for p in pantry}


def parse(s):
    out = []
    for tok in s.split():
        k, v = tok.split(':')
        out.append((k, float(v) if '.' in v else int(v)))
    return out


recipes, problems = [], []
for (rid, zh, en, style, serv, t, lvl, main, season, steps, idea) in R1 + R2:
    r = {'id': rid, 'name': {'zh': zh, 'en': en}, 'style': style, 'servings': serv, 'time': t, 'level': lvl,
         'main': [{'id': k, 'qty': v} for k, v in parse(main)],
         'season': [{'id': k, 'amt': v} for k, v in parse(season)],
         'steps': [{'zh': a, 'en': b} for a, b in steps], 'idea': {'zh': idea[0], 'en': idea[1]}, 'photo': dish_photos.get(rid)}
    recipes.append(r)
    zs = '\n'.join(s['zh'] for s in r['steps']); es = '\n'.join(s['en'] for s in r['steps']).lower()
    e = []
    for m in r['main']:
        i = iby.get(m['id'])
        if not i: e.append('未知食材 ' + m['id']); continue
        if i['name']['zh'] not in zs: e.append('中文步骤缺 ' + i['name']['zh'])
        if i['name']['en'].lower() not in es: e.append('英文步骤缺 ' + i['name']['en'])
    salt = 0
    for s in r['season']:
        p = pby.get(s['id'])
        if not p: e.append('未知调料 ' + s['id']); continue
        salt += s['amt'] * p['saltPct'] / 100
        if p['name']['zh'] not in zs: e.append('中文步骤缺 ' + p['name']['zh'])
        if p['name']['en'].lower() not in es: e.append('英文步骤缺 ' + p['name']['en'])
        if s['amt'] > (1000 if 'oil' in s['id'] else 100): e.append('用量超限 ' + s['id'])
    per = salt / serv
    if not 0.3 <= per <= 4.5: e.append(f'每人份盐 {per:.2f}')
    for s in r['steps']:
        if not 8 <= len(s['zh']) <= 150: e.append(f'步骤长度 {len(s["zh"])}')
    if not 30 <= len(idea[0]) <= 200: e.append(f'思路中文长度 {len(idea[0])}')
    if not 60 <= len(idea[1]) <= 800: e.append(f'思路英文长度 {len(idea[1])}')
    if not 4 <= len(steps) <= 12: e.append('步骤条数')
    if re.search(r'[㐀-鿿]', en + idea[1] + ''.join(b for _, b in steps)): e.append('英文里有汉字')
    if e: problems.append(f'{rid}: ' + '; '.join(e))
    print(f'{rid:24s} 每人份盐 {per:.2f} g  成本 ₱{sum((m["qty"] if iby[m["id"]]["unit"]=="pc" else m["qty"]/1000)*iby[m["id"]]["da"]["price"] for m in r["main"] if m["id"] in iby and iby[m["id"]]["da"]):.2f}')

for i in ings:
    if not 15 <= len(i['tip']['zh']) <= 150: problems.append(f'{i["id"]}: tip 中文长度 {len(i["tip"]["zh"])}')
    if not 30 <= len(i['tip']['en']) <= 500: problems.append(f'{i["id"]}: tip 英文长度 {len(i["tip"]["en"])}')
used_i = {m['id'] for r in recipes for m in r['main']}
used_p = {s['id'] for r in recipes for s in r['season']}
print('未用到的食材：', [i['id'] for i in ings if i['id'] not in used_i])
print('未用到的调料：', [p['id'] for p in pantry if p['id'] not in used_p])
print('用中国专有调料的菜：', sum(any(pby[s['id']]['cn'] for s in r['season'] if s['id'] in pby) for r in recipes), '/', len(recipes))
print('菜系：', {s: sum(r['style'] == s for r in recipes) for s in sorted({r['style'] for r in recipes})})
print('问题：' if problems else '问题：无', *problems, sep='\n  ')

os.makedirs(os.path.join(ROOT, 'data'), exist_ok=True)
for name, obj in (('ingredients', ings), ('pantry', pantry), ('recipes', recipes)):
    with open(os.path.join(ROOT, 'data', name + '.json'), 'w', encoding='utf-8', newline='\n') as f:
        json.dump(obj, f, ensure_ascii=False, indent=1)
sys.exit(1 if problems else 0)
