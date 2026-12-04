"""成品菜与调料照片：在 Wikimedia Commons 按中文名＋英文名搜候选（只留许可合规的），下载小图，拼对照图供人工挑。
用法：python tools/photo_extra.py [id ...]      （不给 id＝全部菜和调料）
输出：tools/cache/xcand.json、tools/cache/xthumb/、tools/cache/xsheet_<n>.jpg（每行一项，格子上标序号、许可、作者是否含汉字）
挑好后写 tools/cache/xpick.json：{id: 序号}，再跑 python tools/photo_extra_finalize.py
"""
import json, os, re, sys, time, urllib.parse, urllib.request
from PIL import Image, ImageDraw, ImageFont

HERE = os.path.dirname(os.path.abspath(__file__))
CACHE = os.path.join(HERE, 'cache'); os.makedirs(os.path.join(CACHE, 'xthumb'), exist_ok=True)
UA = 'IslandWokBuilder/1.0 (static recipe site; low volume)'
LIC = re.compile(r'^(cc[- ]by(-sa)?[- ]\d\.\d|cc[- ]by(-sa)?[- ]\d\.\d[- ]\w+|cc0|public domain|pd)$', re.I)
HAN = re.compile(r'[\u3400-\u9fff]')

DISH = {
    'tomato-egg': ['番茄炒蛋', '西红柿炒鸡蛋', 'tomato egg stir fry'], 'mapo-tofu': ['麻婆豆腐', 'mapo tofu'],
    'hongshao-pork': ['红烧肉', 'hong shao rou'], 'sour-spicy-potato': ["hot and sour shredded potato", "fried shredded potato chinese", "炒土豆丝"],
    'steamed-tilapia': ['清蒸鱼', 'steamed fish ginger scallion'], 'furu-kangkong': ['腐乳通菜', '炒空心菜', 'stir fried water spinach'],
    'yuxiang-eggplant': ['鱼香茄子', 'yuxiang eggplant'], 'dry-fried-beans': ['干煸四季豆', 'dry fried green beans'],
    'sesame-yardlong': ["long beans salad chinese", "cold yardlong beans", "凉拌长豆角"], 'bittermelon-egg': ["bitter gourd egg", "苦瓜煎蛋", "bitter melon scrambled egg"],
    'chili-pork-shreds': ['青椒肉丝', '尖椒肉丝', 'shredded pork green pepper'], 'tiger-skin-chili': ["hupi qingjiao", "blistered peppers chinese", "虎皮辣椒"],
    'disanxian': ['地三鲜', 'di san xian'], 'laziji': ['辣子鸡', 'laziji chicken'],
    'braised-beef-potato': ['土豆烧牛肉', '土豆炖牛肉', 'braised beef potato chinese'], 'radish-beef': ['萝卜牛腩', '萝卜炖牛肉', 'beef brisket radish'],
    'tomato-beef': ["tomato beef stew chinese", "番茄炖牛腩", "beef tomato soup chinese"], 'cabbage-twice-cooked': ['回锅肉', 'twice cooked pork'],
    'torn-cabbage': ["stir-fried cabbage", "包菜", "fried cabbage chinese restaurant"], 'vinegar-napa': ["醋溜大白菜", "stir fried napa cabbage", "炒白菜"],
    'napa-tofu-stew': ['白菜炖豆腐', '白菜豆腐', 'napa cabbage tofu stew'], 'oyster-bokchoy': ["choy sum oyster sauce", "gai lan oyster sauce", "蚝油生菜"],
    'broccoli-shrimp': ['西兰花虾仁', '西兰花炒虾', 'broccoli shrimp stir fry'], 'drypot-cauliflower': ["griddle cooked cauliflower", "stir fried cauliflower chinese", "花菜"],
    'celery-squid': ["squid stir fry", "炒鱿鱼", "stir-fried squid celery"], 'jiangbao-squid': ["sauteed squid chinese", "鱿鱼", "squid stir fried with peppers"],
    'braised-roundscad': ['红烧鱼', '红烧黄鱼', 'braised fish soy sauce chinese'], 'douchi-bangus': ['豆豉蒸鱼', '豉汁蒸鱼', 'steamed fish black bean sauce'],
    'boiled-fish': ['水煮鱼', 'shuizhuyu'], 'sweet-sour-ribs': ['糖醋排骨', 'sweet and sour spare ribs'],
    'corn-rib-soup': ["pork rib soup corn", "排骨汤", "玉米汤"], 'loofah-egg-soup': ["luffa egg", "丝瓜炒蛋", "loofah soup"],
    'upo-pork': ["upo guisado", "bottle gourd pork", "sauteed upo"], 'upo-shrimp-soup': ["upo soup shrimp", "bottle gourd soup", "calabash soup"],
    'vinegar-sprouts': ["bean sprouts stir fry", "炒绿豆芽", "sauteed bean sprouts"], 'chili-oil-radish': ["radish salad chinese", "凉拌萝卜", "shredded daikon salad"],
    'squash-ribs': ['南瓜蒸排骨', '豉汁蒸排骨', 'steamed spare ribs black bean'], 'chayote-pork': ["sauteed chayote", "chayote pork", "sayote guisado"],
    'dapanji': ['大盘鸡', 'dapanji'], 'white-cut-chicken': ['白切鸡', 'white cut chicken'],
    'three-cup-chicken': ['三杯鸡', 'three cup chicken'], 'tomato-egg-soup': ['西红柿鸡蛋汤', '番茄蛋花汤', 'tomato egg drop soup'],
    'steamed-egg': ['蒸水蛋', '鸡蛋羹', 'chinese steamed egg'], 'lu-rou': ['滷肉飯', '卤肉饭', 'lu rou fan'],
    'yuxiang-pork': ['鱼香肉丝', 'yuxiang shredded pork'], 'jingjiang-pork': ['京酱肉丝', 'jingjiang rousi'],
    'hot-sour-soup': ['酸辣汤', 'hot and sour soup'], 'hunan-pork': ['辣椒炒肉', '小炒肉', 'hunan stir fried pork'],
    'scallion-tofu': ["braised tofu scallion", "红烧豆腐", "braised bean curd"], 'homestyle-tofu': ['家常豆腐', 'home style tofu'],
    'braised-prawns': ['油焖大虾', '红烧大虾', 'braised prawns chinese'], 'blanched-shrimp': ['白灼虾', 'poached shrimp cantonese'],
    'borscht': ["Shanghai borscht", "luosong tang", "罗宋汤"], 'lions-head': ["lion head meatball", "shizitou", "红烧狮子头"],
    'guobaorou': ['锅包肉', 'guobaorou'], 'dongbei-stew': ["luandun", "东北炖菜", "northeastern chinese stew"],
    'bokchoy-meatball-soup': ['丸子汤', 'meatball soup bok choy'], 'stuffed-bittermelon': ['苦瓜酿肉', '酿苦瓜', 'stuffed bitter melon'],
    'salt-pepper-squid': ['椒盐鱿鱼', 'salt and pepper squid'], 'shanghai-smoked-fish': ['熏鱼', 'shanghai smoked fish'],
}
PANTRY = {
    'salt': ['table salt', '食盐'], 'light-soy': ['soy sauce bottle', '生抽'], 'dark-soy': ['dark soy sauce', '老抽'],
    'oyster-sauce': ['oyster sauce', '蚝油'], 'doubanjiang': ['doubanjiang', '郫县豆瓣'], 'shaoxing-wine': ['Shaoxing wine', '绍兴酒'],
    'chinkiang-vinegar': ['Chinkiang vinegar', '镇江香醋'], 'sichuan-pepper': ['Sichuan pepper dried', '花椒'],
    'star-anise': ['star anise Illicium verum', '八角'], 'dried-chili': ['dried red chili peppers', '干辣椒'],
    'douchi': ['fermented black beans douchi', '豆豉'], 'rock-sugar': ['rock sugar', '冰糖'], 'five-spice': ['five spice powder', '五香粉'],
    'sesame-oil': ['sesame oil', '香油'], 'chili-oil': ['chili oil', '辣椒油'], 'cassia': ['cassia bark cinnamon', '桂皮'],
    'bay-leaf': ['bay leaves dried', '香叶'], 'white-pepper': ['white pepper ground', '白胡椒'], 'starch': ["corn starch", "cornstarch", "potato starch powder"],
    'chicken-powder': ['chicken powder seasoning', '鸡精'], 'sweet-bean-sauce': ["tianmianjiang", "sweet bean paste sauce", "甜面酱 jar"],
    'fermented-tofu': ['fermented bean curd', '腐乳'], 'sesame-paste': ['Chinese sesame paste', '芝麻酱'],
    'fish-soy': ["seasoned soy sauce for seafood", "Lee Kum Kee seasoned soy sauce", "蒸鱼豉油"], 'sugar': ['white sugar granulated', '白糖'], 'cooking-oil': ['cooking oil bottle', '食用油'],
}
QUERIES = {**DISH, **PANTRY}
N = 8


def fetch(url, binary=False):
    for k in range(5):
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers={'User-Agent': UA}), timeout=60) as r:
                b = r.read(); return b if binary else json.loads(b)
        except urllib.error.HTTPError as e:
            if e.code == 429: time.sleep(10 * (k + 1)); continue
            raise
    raise RuntimeError('429 too many times')


def search(q):
    j = fetch('https://commons.wikimedia.org/w/api.php?' + urllib.parse.urlencode({
        'format': 'json', 'action': 'query', 'generator': 'search', 'gsrsearch': f'{q} filetype:bitmap', 'gsrnamespace': 6, 'gsrlimit': 15,
        'prop': 'imageinfo', 'iiprop': 'url|extmetadata|size|mime', 'iiurlwidth': 300}))
    out = []
    for p in sorted((j.get('query') or {}).get('pages', {}).values(), key=lambda p: p.get('index', 99)):
        ii = (p.get('imageinfo') or [{}])[0]; m = ii.get('extmetadata', {})
        lic = (m.get('LicenseShortName') or {}).get('value', '').strip()
        artist = re.sub(r'<[^>]+>', '', (m.get('Artist') or {}).get('value', '')).strip()
        if not LIC.match(lic) or not artist or ii.get('mime') not in ('image/jpeg', 'image/png') or ii.get('width', 0) < 500: continue
        out.append({'title': p['title'], 'license': lic, 'author': artist, 'thumb': ii['thumburl'], 'w': ii['width'], 'h': ii['height'], 'q': q})
    return out


def main():
    ids = sys.argv[1:] or list(QUERIES)
    cf = os.path.join(CACHE, 'xcand.json')
    cand = json.load(open(cf, encoding='utf-8')) if os.path.exists(cf) else {}
    for iid in ids:
        if not cand.get(iid):
            seen, lst = set(), []
            for q in QUERIES[iid]:
                for c in search(q):
                    if c['title'] not in seen: seen.add(c['title']); lst.append(c)
                time.sleep(1)
            cand[iid] = lst[:N]
            json.dump(cand, open(cf, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
        for k, c in enumerate(cand[iid]):
            f = os.path.join(CACHE, 'xthumb', f'{iid}_{k}.jpg')
            if not os.path.exists(f): open(f, 'wb').write(fetch(c['thumb'], True)); time.sleep(0.6)
        print(iid, len(cand[iid]), flush=True)
    font = ImageFont.truetype('C:/Windows/Fonts/msyh.ttc', 15)
    allids = [i for i in QUERIES if i in cand]
    for s in range(0, len(allids), 6):
        chunk = allids[s:s + 6]
        sheet = Image.new('RGB', (150 + N * 230, 200 * len(chunk)), 'white'); d = ImageDraw.Draw(sheet)
        for r, iid in enumerate(chunk):
            d.text((5, 200 * r + 70), iid, fill='black', font=font); d.text((5, 200 * r + 92), QUERIES[iid][0], fill='black', font=font)
            for k, c in enumerate(cand[iid]):
                try:
                    im = Image.open(os.path.join(CACHE, 'xthumb', f'{iid}_{k}.jpg')).convert('RGB'); im.thumbnail((220, 165))
                    sheet.paste(im, (150 + 230 * k, 200 * r))
                except Exception:
                    d.text((150 + 230 * k, 200 * r + 60), 'ERR', fill='red', font=font)
                tag = f"{k} {c['license'][:10]}{' 汉' if HAN.search(c['author']) else ''}"
                d.text((150 + 230 * k, 200 * r + 168), tag, fill='red', font=font)
        sheet.save(os.path.join(CACHE, f'xsheet_{s // 6}.jpg'), quality=80)
    print('sheets', (len(allids) + 5) // 6)


main()
