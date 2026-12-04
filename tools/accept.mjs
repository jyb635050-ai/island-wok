// 岛厨 Island Wok 验收脚本 —— 判卷标准，冻结，任何人不许改（改了就算不合格）。
// 用法（在 D:\blender\IslandWok 下）：
//   node tools/accept.mjs                 本地全量：自带静态服务器，站点挂在 /island-wok/ 子路径（和 GitHub Pages 一样）；photos 组要联网
//   node tools/accept.mjs --url https://jyb635050-ai.github.io/island-wok/
//                                         线上：除 photos 外全套，另加：线上 data/*.json 与本地逐字节相同、所有照片线上取得到
//   node tools/accept.mjs --prove         反向验证：逐个注入破坏，对应检查必须变红。全部抓到退出码 0；有漏抓退出码 2；样板本身不过退出码 3
//   --only 组名,组名                       只跑某几组（调试用）：data photos nav apple parallax hover lang theme picker pantry detail ingredient layout health。交付必须跑全量
// 全部 PASS 退出码 0，任一 FAIL 退出码 1。
//
// ───── 数据契约（三个文件，UTF-8 JSON）─────
// data/ingredients.json  数组，恰好 40 项＝菲律宾菜市场／超市常见、做中国菜用得上的生鲜食材：
//   id     小写字母数字短横线，唯一，且不许和 pantry 的 id 重名
//   name   {zh 含汉字, en 无汉字, tl 菲律宾菜场叫法（无汉字，如 Kangkong、Pechay）}
//   cat    "veg"|"meat"|"seafood"|"egg-tofu"|"other"；至少用到 4 类，veg ≥ 15 项
//   unit   "g"|"pc"（菜谱里按克还是按个算）
//   da     null | {name, price}：菲律宾农业部 DA Bantay Presyo《NCR 市场每周均价》2026-11-23～29 那期（下面 DA 表）里的一行；
//          name 与 DA 表逐字相同、price 与表中数值完全相等；DA 单位 kg ↔ unit "g"，pc ↔ unit "pc"；两种食材不许指同一行；≥ 25 项 da 非 null
//   tip    {zh 15–150 字, en 30–500 字符}：怎么挑、怎么处理、相当于国内的什么菜
//   photo  null | {file:"img/…(jpg|jpeg|webp|png)", commons:"File:…", author, license}：Wikimedia Commons 原图的缩小版，单张 ≤ 300 KB、宽 ≤ 1200px；
//          license＝Commons 的 LicenseShortName，只收 CC BY / CC BY-SA / CC0 / Public domain；≥ 30 项有照片
// data/pantry.json  数组，≥ 20 项＝用户家里的中国调料柜：
//   id 唯一；name {zh, en}；unit "g"|"ml"|"pc"；cn 布尔（菲律宾普通超市买不到、要从中国带或去中国超市＝true），cn=true 的 ≥ 15 项；
//   saltPct  每 100 g/ml 含盐克数（0–100）；必须有 salt/light-soy/dark-soy/oyster-sauce/doubanjiang 五项，中文名分别是 盐/生抽/老抽/蚝油/豆瓣酱，saltPct 不低于下面 SALT_MIN；
//   alt  null | {zh, en}：用完了在菲律宾能拿什么顶
// data/recipes.json  数组，恰好 60 项中国菜：
//   id 唯一；name {zh 含汉字, en 无汉字}，两种名字都不许重复；style ∈ STYLES，至少用到 5 种
//   servings 1–6 整数；time 5–240 分钟整数；level 1|2|3
//   main   [{id 食材id, qty}] ≥ 1 项、id 不重复；unit g 的 qty 5–2000，pc 的 1–20
//   season [{id 调料id, amt}] ≥ 2 项、id 不重复；amt > 0 且 ≤ 100（id 含 "oil" 的 ≤ 1000）
//   每人份含盐量＝Σ amt×saltPct/100 ÷ servings，必须在 0.3–4.5 g
//   steps  4–12 条 {zh 8–150 字, en ≥ 15 字符}；每个主料的 name.zh、每个调料的 name.zh 都要在中文步骤里出现；英文同理用 name.en（不分大小写）
//   idea   {zh 30–200 字, en 60–800 字符}＝做菜思路（为什么这么做、能换成什么）
//   所有 en 字段不许有汉字；40 种食材每种至少被 1 道菜用到；每种调料至少被 1 道菜用到；≥ 45 道菜至少用 1 种 cn=true 的调料
// 参考成本（页面显示，不存进数据）＝Σ 有 da 的主料：unit g → qty/1000×price；unit pc → qty×price；调料不计（家里有）
//
// ───── 页面契约 ─────
// 一个页面 index.html，数据从 data/*.json 读。window.__wok.ready 在数据渲染完后置 true。路由：#/ 首页、#/r/<菜id> 菜谱、#/i/<食材id> 食材。
// 吸顶导航 [data-testid=nav]：页面滚到 3000px 仍贴在顶上（top 0–2px、高 30–100px），backdrop-filter 含 blur(≥10px)
// 苹果风：body 字体栈含 -apple-system 或 system-ui，且含 PingFang SC；1440 宽下 [data-testid=hero-title] 字号 ≥ 48px；菜卡圆角 ≥ 12px
// 视差：首页顶部 ≥ 2 个 [data-parallax] 元素，靠 transform/translate 移动：页面滚 400px 时它们移动量与 400 相差 ≥ 60px；
//   系统开了「减少动态效果」(prefers-reduced-motion) 时视差关掉（移动量与 400 相差 ≤ 4px）
// 悬停：菜卡、食材筛选按钮、导航里的链接/按钮、[data-testid=lang] 鼠标移上去后计算样式（transform/box-shadow/背景色/文字色/opacity/filter/scale/translate）有变化；菜卡有 transition
// 语言 [data-testid=lang]：默认 <html lang="zh-CN">（不看浏览器语言），点了变 "en"，刷新保持；英文模式下首页、菜谱页、食材页的文字（lang 按钮自己除外）不许有汉字
// 主题 [data-testid=theme]：<html data-theme="light|dark">，没存过偏好时一律 light（系统是深色也一样）；切换后刷新保持；深浅两种下正文与卡片文字对比度 ≥ 4.5
// 首页筛选：[data-testid=recipe-card][data-id] 60 张（全部在 DOM 里），显示当前语言菜名；[data-testid=ing-chip][data-id] 40 个，点一下选中/再点取消；
//   选了食材 → 只显示用到任一所选食材的菜，同时用到更多所选食材的排前面；[data-testid=clear] 清空所有筛选回到 60 张；
//   [data-testid=search] 输入框：菜名 zh/en 或主料 zh/en/tl 名含关键词（不分大小写）的菜；
//   调料柜 [data-testid=pantry-item][data-id] 在首页直接可见，每项 aria-pressed="true|false"（默认全 true＝家里有），点击切换；
//   [data-testid=only-mine]（aria-pressed）打开后只显示调料全部是 true 的菜；调料柜状态与 only-mine 刷新保持
// 菜谱页 [data-testid=detail][data-id]：[data-testid=d-name]；每个主料与调料一个 [data-testid=amt][data-id=食材或调料id]，文字里第一个数字＝当前份数下的用量；
//   每个主料有链接 href 以 #/i/<食材id> 结尾；[data-testid=step] 按顺序每条含该步文字；[data-testid=d-idea] 含思路；
//   [data-testid=d-cost] 含 ₱ 和参考成本（±1）及 "2026"；页面有 href 等于 DA_PDF 的链接；
//   [data-testid=servings-value] 显示份数，[data-testid=servings-plus]/[servings-minus] 加减 1，所有用量按比例变；
//   [data-testid=close] 回到 #/；从首页点菜卡进来后浏览器后退也关掉菜谱页
// 食材页 [data-testid=ing-detail][data-id]：含 name.zh（英文模式 name.en）与 name.tl；[data-testid=d-price] 有 da 时含 ₱ 价格，没有时非空说明；
//   [data-testid=ing-recipe][data-id] 恰好是用到它的全部菜；有照片时 [data-testid=d-photo]（img，src 以 photo.file 结尾）＋[data-testid=d-credit]（含 author、license，链接到 commons.wikimedia.org）
// 390×844、768×1024、1440×900 下首页、菜谱页、食材页不许横向滚动；手机宽度下 lang 与 theme 按钮在屏内
// 不许请求本站以外的任何地址；控制台不许报错；不许弹浏览器原生对话框；同一时刻每个 data-testid 只许出现一次（列表类 recipe-card ing-chip pantry-item amt step ing-recipe 除外）
// 首页 ready ≤ 8 秒；首屏 6 秒内总下载 ≤ 4 MB
import { createRequire } from 'node:module';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const NM = 'C:/Users/73405/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright/package.json';
const require = createRequire(NM);
const { chromium } = require('playwright');
const sharp = require('sharp');
const CHROME = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const BOT_UA = 'IslandWokAcceptance/1.0 (static site check; low volume)';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);
const PROVE = args.includes('--prove');
const URL_ARG = args.includes('--url') ? args[args.indexOf('--url') + 1] : null;
const ONLY = args.includes('--only') ? args[args.indexOf('--only') + 1].split(',') : null;
const SUB = '/island-wok/';
const DA_PDF = 'https://www.da.gov.ph/wp-content/uploads/2026/12/Weekly-Average-Prices-November-23-29-2026.pdf';
const STYLES = ['川菜', '粤菜', '湘菜', '鲁菜', '苏浙菜', '东北菜', '西北菜', '闽菜', '家常菜'];
const SALT_MIN = { salt: 99, 'light-soy': 14, 'dark-soy': 12, 'oyster-sauce': 9, doubanjiang: 14 };
const PANTRY_REQ = { salt: '盐', 'light-soy': '生抽', 'dark-soy': '老抽', 'oyster-sauce': '蚝油', doubanjiang: '豆瓣酱' };
const LIC_OK = /^(cc[- ]by(-sa)?[- ]\d\.\d|cc[- ]by(-sa)?[- ]\d\.\d[- ]\w+|cc0|public domain|pd)$/i;
const LIST_IDS = new Set(['recipe-card', 'ing-chip', 'pantry-item', 'amt', 'step', 'ing-recipe']);
// DA Bantay Presyo, Weekly Average Retail Price of Selected Agri-Fishery Commodities in NCR Markets, November 23-29, 2026（米与饲料级玉米未收）
const DA = {
  'Corn (White) Cob, Glutinous': ['kg', 104.82], 'Corn (Yellow) Cob, Sweet Corn': ['kg', 92.73], 'Mungbean Dried, Green': ['kg', 145.64],
  'Indian Mackerel (Alumahan), Local Fresh, Whole Round (4-6 pcs/kg)': ['kg', 339.75], 'Milkfish (Bangus) Large (1-2 pcs/kg)': ['kg', 269.49],
  'Milkfish (Bangus) Medium (3-4 pcs/kg)': ['kg', 242.99], 'Roundscad (Galunggong), Local Male, Medium (12-14 pcs/kg), Fresh or Chilled': ['kg', 300.63],
  'Roundscad (Galunggong), Imported Male, Medium (12-14 pcs/kg), Frozen': ['kg', 283.94], 'Salmon Head, Imported Frozen': ['kg', 227.52],
  'Sardines (Tamban), Local Medium, Fresh or Chilled': ['kg', 254.11], 'Squid (Pusit Bisaya), Local Medium, Fresh or Chilled': ['kg', 495.9],
  'Tilapia Medium (5-6 pcs/kg), Fresh': ['kg', 156.86], 'Yellow-Fin Tuna (Tambakol), Local Medium, Fresh or Chilled': ['kg', 289.98],
  'Brisket (Punta y Pecho), Local Meat with Bones, Fresh or Chilled': ['kg', 449.46], 'Rump (Tapadera), Imported Frozen': ['kg', 424.04],
  'Belly (Liempo), Local Fresh or Chilled': ['kg', 368.87], 'Belly (Liempo), Imported Frozen': ['kg', 306.89],
  'Picnic Shoulder (Kasim), Local Fresh or Chilled': ['kg', 311.87], 'Picnic Shoulder (Kasim), Imported Frozen': ['kg', 249.5],
  'Whole Chicken, Unbranded Fresh or Chilled, Unbranded': ['kg', 200.16],
  'Chicken Egg (White, Pewee) 41-45 grams/pc': ['pc', 6.62], 'Chicken Egg (White, Extra Small) 46-50 grams/pc': ['pc', 6.84],
  'Chicken Egg (White, Small) 51-55 grams/pc': ['pc', 7.53], 'Chicken Egg (White, Medium) 56-60 grams/pc': ['pc', 8.18],
  'Chicken Egg (White, Large) 61-65 grams/pc': ['pc', 8.8], 'Chicken Egg (White, Extra Large) 66-70 grams/pc': ['pc', 9.51],
  'Chicken Egg (White, Jumbo) 71> grams/pc': ['pc', 10.12], 'Chicken Egg (Brown, Medium) Medium': ['pc', 11.17],
  'Chicken Egg (Brown, Large) Large': ['pc', 10.78], 'Chicken Egg (Brown, Extra Large) Extra Large': ['pc', 11.13],
  'Bitter Gourd (Ampalaya) 4-5 pcs/kg': ['kg', 100.69], 'Chilli (Green), Local Haba/Panigang': ['kg', 129.97],
  'Eggplant 3-4 Small Bundles': ['kg', 103.18], 'Native Pechay 3-4 Small Bundles': ['kg', 83.99], 'Pole Sitao 3-4 Small Bundles': ['kg', 109.84],
  'Squash Flat-round and regularly ridged': ['kg', 61.34], 'Tomato Ripe, 15-18 pcs/kg': ['kg', 107.58],
  'Bell Pepper (Green), Local Medium (151-250 gm/pc)': ['kg', 219.22], 'Bell Pepper (Red), Local Medium (151-250 gm/pc)': ['kg', 211.04],
  'Broccoli, Local Medium (8-10 cm diam./bunch hd)': ['kg', 128.33], 'Broccoli, Imported Medium (8-10 cm diam./bunch hd)': ['kg', 218.69],
  'Cabbage (Rare Ball), Local 510 gm - 1 kg/head': ['kg', 102.11], 'Cabbage (Scorpio), Local 750 gm - 1 kg/head': ['kg', 107.82],
  'Cabbage (Wonder Ball), Local 510 gm - 1 kg/head': ['kg', 103.83], 'Carrots, Local Medium (8-10 pcs/kg)': ['kg', 144.64],
  'Cauliflower, Local Medium (8-10 cm diam./bunch hd)': ['kg', 212.93], 'Celery, Local Medium (501-800 gm)': ['kg', 187.06],
  'Chayote, Local Medium (301-400 gm)': ['kg', 50.64], 'Habichuelas/Baguio Beans, Local': ['kg', 113.99], 'Lettuce (Green Ice), Local': ['kg', 154.14],
  'Lettuce (Iceberg), Local Medium (301-450 cm diam./bunch hd)': ['kg', 170.26], 'Lettuce (Romaine), Local': ['kg', 146.22],
  'Pechay Baguio, Local': ['kg', 83.8], 'White Potato, Local Medium (10-12 pcs/kg)': ['kg', 160.49], 'Chilli (Red), Local Tingala': ['kg', 211.74],
  'Garlic, Native/Local Whole, covered with outer skin, 3.0 cm and 3.9 cm in diam.': ['kg', 387.21],
  'Garlic, Imported Whole, covered with outer skin, 3.0 cm and 3.9 cm in diam.': ['kg', 150.3], 'Ginger, Local Fresh, Loose, Medium (150-300 gm)': ['kg', 182.43],
  'Red Onion, Local Medium (13-15 pcs/kg)': ['kg', 145.88], 'Red Onion, Imported Medium (13-15 pcs/kg)': ['kg', 120],
  'White Onion, Imported Medium (13-15 pcs/kg)': ['kg', 143.13], 'Banana (Saba) Saba Variety, Ripe (7-10 pcs/kg)': ['kg', 66.75], 'Calamansi': ['kg', 123.89],
  'Mango Carabao Variety, Ripe (3-4 pcs/kg)': ['kg', 249.53], 'Papaya Solo Variety, Ripe (2-3 pcs/kg)': ['kg', 80.01], 'Pomelo Ripe': ['kg', 177.76],
};

const HAN = /[\u3400-\u9fff\uf900-\ufaff]/;
const hanCount = (s) => (String(s).match(/[\u3400-\u9fff]/g) || []).length;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const withTimeout = (p, ms, what) => Promise.race([p, sleep(ms).then(() => { throw new Error(`超时 ${ms}ms：${what}`); })]);
const norm = (s) => String(s ?? '').replace(/\s+/g, ' ').trim().toLowerCase();

function loadData(root = ROOT) {
  const rd = (f) => JSON.parse(fs.readFileSync(path.join(root, 'data', f), 'utf8'));
  return { ingredients: rd('ingredients.json'), pantry: rd('pantry.json'), recipes: rd('recipes.json') };
}
function costOf(r, d) {
  const ing = Object.fromEntries(d.ingredients.map((i) => [i.id, i]));
  let c = 0;
  for (const m of r.main) { const i = ing[m.id]; if (i?.da) c += i.unit === 'pc' ? m.qty * i.da.price : (m.qty / 1000) * i.da.price; }
  return Math.round(c * 100) / 100;
}
const usesIng = (d, iid) => d.recipes.filter((r) => r.main.some((m) => m.id === iid)).map((r) => r.id);

// ───────── data 组（纯函数，--prove 也用它）─────────
function checkData(d, root = ROOT, withFiles = true) {
  const out = [];
  const T = (name, ok, info = '') => out.push([name, !!ok, info]);
  const { ingredients: I, pantry: P, recipes: R } = d;
  const bad = [];
  // ingredients
  T('食材恰好 40 项', Array.isArray(I) && I.length === 40, `实际 ${I?.length}`);
  const iIds = new Set(); const daUsed = new Set();
  let photos = 0, daN = 0; const cats = {};
  for (const i of I) {
    const e = [];
    if (!/^[a-z0-9-]+$/.test(i.id || '') || iIds.has(i.id)) e.push('id');
    iIds.add(i.id);
    if (!HAN.test(i.name?.zh || '')) e.push('name.zh');
    for (const k of ['en', 'tl']) if (!i.name?.[k] || HAN.test(i.name[k])) e.push('name.' + k);
    if (!['veg', 'meat', 'seafood', 'egg-tofu', 'other'].includes(i.cat)) e.push('cat'); else cats[i.cat] = (cats[i.cat] || 0) + 1;
    if (!['g', 'pc'].includes(i.unit)) e.push('unit');
    if (i.da !== null) {
      const row = DA[i.da?.name];
      if (!row) e.push('da.name 不在 DA 表');
      else {
        if (i.da.price !== row[1]) e.push(`da.price ${i.da.price}≠${row[1]}`);
        if ((row[0] === 'kg') !== (i.unit === 'g')) e.push('da 单位与 unit 不符');
        if (daUsed.has(i.da.name)) e.push('da 行重复'); daUsed.add(i.da.name); daN++;
      }
    }
    const tz = hanCount(i.tip?.zh || ''); const te = (i.tip?.en || '').length;
    if (tz < 15 || (i.tip?.zh || '').length > 150) e.push('tip.zh 长度'); if (te < 30 || te > 500 || HAN.test(i.tip?.en)) e.push('tip.en');
    if (i.photo !== null) {
      const p = i.photo || {};
      if (!/^img\/[^/]+\.(jpe?g|webp|png)$/i.test(p.file || '')) e.push('photo.file');
      if (!/^File:/.test(p.commons || '')) e.push('photo.commons');
      if (!p.author) e.push('photo.author');
      if (!LIC_OK.test(String(p.license || '').trim())) e.push('photo.license ' + p.license);
      if (withFiles && p.file) {
        const f = path.join(root, p.file);
        if (!fs.existsSync(f)) e.push('照片文件不存在'); else if (fs.statSync(f).size > 300 * 1024) e.push('照片 >300KB');
      }
      photos++;
    }
    if (e.length) bad.push(`${i.id}:${e.join(',')}`);
  }
  T('食材字段全部合格', bad.length === 0, bad.slice(0, 6).join(' | '));
  T('食材至少 4 类且蔬菜 ≥ 15', Object.keys(cats).length >= 4 && (cats.veg || 0) >= 15, JSON.stringify(cats));
  T('≥ 25 种食材挂 DA 官方均价', daN >= 25, `实际 ${daN}`);
  T('≥ 30 种食材有照片', photos >= 30, `实际 ${photos}`);
  // pantry
  const pb = []; const pIds = new Set(); let cnN = 0;
  T('调料柜 ≥ 20 项', Array.isArray(P) && P.length >= 20, `实际 ${P?.length}`);
  for (const p of P) {
    const e = [];
    if (!/^[a-z0-9-]+$/.test(p.id || '') || pIds.has(p.id) || iIds.has(p.id)) e.push('id');
    pIds.add(p.id);
    if (!HAN.test(p.name?.zh || '')) e.push('name.zh'); if (!p.name?.en || HAN.test(p.name.en)) e.push('name.en');
    if (!['g', 'ml', 'pc'].includes(p.unit)) e.push('unit');
    if (typeof p.cn !== 'boolean') e.push('cn'); else if (p.cn) cnN++;
    if (typeof p.saltPct !== 'number' || p.saltPct < 0 || p.saltPct > 100) e.push('saltPct');
    if (p.alt !== null && (!HAN.test(p.alt?.zh || '') || !p.alt?.en || HAN.test(p.alt.en))) e.push('alt');
    if (e.length) pb.push(`${p.id}:${e.join(',')}`);
  }
  T('调料字段全部合格', pb.length === 0, pb.slice(0, 6).join(' | '));
  T('cn=true 的调料 ≥ 15', cnN >= 15, `实际 ${cnN}`);
  const pById = Object.fromEntries(P.map((p) => [p.id, p]));
  const reqBad = Object.entries(PANTRY_REQ).filter(([id, zh]) => pById[id]?.name?.zh !== zh || !(pById[id]?.saltPct >= SALT_MIN[id]));
  T('必备五味（盐/生抽/老抽/蚝油/豆瓣酱）存在且含盐量不低于下限', reqBad.length === 0, reqBad.map((x) => x[0]).join(','));
  // recipes
  T('菜谱恰好 60 道', Array.isArray(R) && R.length === 60, `实际 ${R?.length}`);
  const iById = Object.fromEntries(I.map((i) => [i.id, i]));
  const rb = []; const rIds = new Set(); const zhN = new Set(); const enN = new Set(); const styles = new Set();
  const usedI = new Set(); const usedP = new Set(); let cnRecipes = 0; const salts = [];
  for (const r of R) {
    const e = [];
    if (!/^[a-z0-9-]+$/.test(r.id || '') || rIds.has(r.id)) e.push('id'); rIds.add(r.id);
    if (!HAN.test(r.name?.zh || '') || zhN.has(r.name.zh)) e.push('name.zh'); zhN.add(r.name?.zh);
    if (!r.name?.en || HAN.test(r.name.en) || enN.has(norm(r.name.en))) e.push('name.en'); enN.add(norm(r.name?.en));
    if (!STYLES.includes(r.style)) e.push('style'); else styles.add(r.style);
    if (!Number.isInteger(r.servings) || r.servings < 1 || r.servings > 6) e.push('servings');
    if (!Number.isInteger(r.time) || r.time < 5 || r.time > 240) e.push('time');
    if (![1, 2, 3].includes(r.level)) e.push('level');
    const zhSteps = (r.steps || []).map((s) => s.zh || '').join('\n'); const enSteps = norm((r.steps || []).map((s) => s.en || '').join('\n'));
    if (!Array.isArray(r.main) || !r.main.length || new Set(r.main.map((m) => m.id)).size !== r.main.length) e.push('main');
    for (const m of r.main || []) {
      const i = iById[m.id];
      if (!i) { e.push('main 未知食材 ' + m.id); continue; }
      usedI.add(m.id);
      const [lo, hi] = i.unit === 'pc' ? [1, 20] : [5, 2000];
      if (typeof m.qty !== 'number' || m.qty < lo || m.qty > hi) e.push('qty ' + m.id);
      if (!zhSteps.includes(i.name.zh)) e.push('中文步骤没提到 ' + i.name.zh);
      if (!enSteps.includes(norm(i.name.en))) e.push('英文步骤没提到 ' + i.name.en);
    }
    if (!Array.isArray(r.season) || r.season.length < 2 || new Set(r.season.map((s) => s.id)).size !== r.season.length) e.push('season');
    let salt = 0; let hasCn = false;
    for (const s of r.season || []) {
      const p = pById[s.id];
      if (!p) { e.push('season 未知调料 ' + s.id); continue; }
      usedP.add(s.id); if (p.cn) hasCn = true;
      const max = /oil/.test(s.id) ? 1000 : 100;
      if (typeof s.amt !== 'number' || s.amt <= 0 || s.amt > max) e.push('amt ' + s.id);
      salt += (s.amt * p.saltPct) / 100;
      if (!zhSteps.includes(p.name.zh)) e.push('中文步骤没提到 ' + p.name.zh);
      if (!enSteps.includes(norm(p.name.en))) e.push('英文步骤没提到 ' + p.name.en);
    }
    if (hasCn) cnRecipes++;
    const per = salt / (r.servings || 1); salts.push(per);
    if (!(per >= 0.3 && per <= 4.5)) e.push(`每人份盐 ${per.toFixed(2)}g`);
    if (!Array.isArray(r.steps) || r.steps.length < 4 || r.steps.length > 12) e.push('steps 条数');
    for (const s of r.steps || []) {
      if ((s.zh || '').length < 8 || (s.zh || '').length > 150 || !HAN.test(s.zh)) e.push('step.zh');
      if ((s.en || '').length < 15 || HAN.test(s.en)) e.push('step.en');
    }
    const iz = (r.idea?.zh || '').length; const ie = (r.idea?.en || '').length;
    if (iz < 30 || iz > 200 || hanCount(r.idea?.zh) < 20) e.push('idea.zh'); if (ie < 60 || ie > 800 || HAN.test(r.idea?.en)) e.push('idea.en');
    if (e.length) rb.push(`${r.id}:${[...new Set(e)].slice(0, 4).join(',')}`);
  }
  T('菜谱字段、用量、步骤提及、每人份含盐全部合格', rb.length === 0, `${rb.length} 道不合格：` + rb.slice(0, 5).join(' | '));
  T('菜系至少 5 种', styles.size >= 5, [...styles].join(','));
  const unusedI = I.map((i) => i.id).filter((id) => !usedI.has(id)); const unusedP = P.map((p) => p.id).filter((id) => !usedP.has(id));
  T('40 种食材都至少被 1 道菜用到', unusedI.length === 0, unusedI.join(','));
  T('每种调料都至少被 1 道菜用到', unusedP.length === 0, unusedP.join(','));
  T('≥ 45 道菜用到中国专有调料（cn=true）', cnRecipes >= 45, `实际 ${cnRecipes}`);
  return out;
}

// ───────── 静态服务器 ─────────
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.png': 'image/png', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.ico': 'image/x-icon', '.woff2': 'font/woff2' };
function startServer() {
  return new Promise((res) => {
    const srv = http.createServer((req, rsp) => {
      let u = decodeURIComponent(req.url.split('?')[0]);
      if (!u.startsWith(SUB)) { rsp.writeHead(404); return rsp.end(); }
      u = u.slice(SUB.length) || 'index.html'; if (u.endsWith('/')) u += 'index.html';
      const f = path.join(ROOT, u);
      if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { rsp.writeHead(404); return rsp.end(); }
      rsp.writeHead(200, { 'content-type': MIME[path.extname(f).toLowerCase()] || 'application/octet-stream' });
      fs.createReadStream(f).pipe(rsp);
    });
    srv.listen(0, '127.0.0.1', () => res(srv));
  });
}

// ───────── 浏览器工具 ─────────
let browser, BASE, BASE_HOST;
let INJECT = null; // {html?:string, json?:(file,obj)=>obj}
const health = { errors: [], external: [], dialogs: [] };
async function newCtx(opts = {}) {
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, locale: 'en-US', ...opts });
  await ctx.route('**/*', async (route) => {
    const req = route.request(); const u = new URL(req.url());
    if (u.host !== BASE_HOST) { health.external.push(u.href); return route.abort(); }
    if (INJECT?.html && req.resourceType() === 'document') {
      const r = await route.fetch(); let body = await r.text();
      body = body.includes('</head>') ? body.replace('</head>', INJECT.html + '</head>') : INJECT.html + body;
      return route.fulfill({ response: r, body, headers: { ...r.headers(), 'content-type': 'text/html; charset=utf-8' } });
    }
    if (INJECT?.json && /\/data\/[^/]+\.json$/.test(u.pathname)) {
      const r = await route.fetch(); const name = u.pathname.split('/').pop();
      const obj = INJECT.json(name, await r.json());
      return route.fulfill({ response: r, body: JSON.stringify(obj), headers: { ...r.headers(), 'content-type': 'application/json; charset=utf-8' } });
    }
    return route.continue();
  });
  ctx.on('page', (p) => watch(p));
  return ctx;
}
function watch(p) {
  p.on('console', (m) => { if (m.type() === 'error' && !/net::ERR_FAILED|ERR_BLOCKED/.test(m.text())) health.errors.push(m.text().slice(0, 160)); });
  p.on('pageerror', (e) => health.errors.push('pageerror ' + String(e).slice(0, 160)));
  p.on('dialog', (d) => { health.dialogs.push(d.message()); d.dismiss().catch(() => {}); });
}
async function open(ctx, hash = '#/') {
  const p = await ctx.newPage();
  await withTimeout(p.goto(BASE + hash, { waitUntil: 'domcontentloaded' }), 20000, 'goto');
  await p.waitForFunction(() => window.__wok && window.__wok.ready === true, null, { timeout: 8000 });
  await p.waitForTimeout(300);
  return p;
}
const visibleIds = (p, tid) => p.$$eval(`[data-testid=${tid}]`, (els) => els.filter((e) => e.checkVisibility()).map((e) => e.dataset.id));
const sameSet = (a, b) => a.length === b.length && new Set(a).size === new Set(b).size && a.every((x) => b.includes(x));
async function lum(p, sel) {
  return p.evaluate((sel) => {
    const el = document.querySelector(sel);
    const parse = (c) => { const m = c.match(/[\d.]+/g) || []; return { r: +m[0], g: +m[1], b: +m[2], a: m[3] === undefined ? 1 : +m[3] }; };
    const L = ({ r, g, b }) => { const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b); };
    let bg = null; for (let n = el; n; n = n.parentElement) { const c = parse(getComputedStyle(n).backgroundColor); if (c.a > 0.5) { bg = c; break; } }
    if (!bg) bg = parse(getComputedStyle(document.documentElement).backgroundColor); if (!(bg.a > 0.5)) bg = { r: 255, g: 255, b: 255 };
    const fg = parse(getComputedStyle(el).color); const a = L(fg), b = L(bg);
    return { bg: b, contrast: (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05) };
  }, sel);
}

// ───────── 页面各组 ─────────
const G = {};
G.nav = async (d, T) => {
  const ctx = await newCtx(); const p = await open(ctx);
  await p.evaluate(() => window.scrollTo({ top: 3000, behavior: 'instant' })); await p.waitForTimeout(500);
  const r = await p.evaluate(() => { const n = document.querySelector('[data-testid=nav]'); if (!n) return null; const b = n.getBoundingClientRect(); const cs = getComputedStyle(n); return { top: b.top, h: b.height, vis: n.checkVisibility(), y: scrollY, bf: cs.backdropFilter || cs.webkitBackdropFilter || '' }; });
  T('页面能滚到 3000px', r && r.y >= 2900, `scrollY=${r?.y}`);
  T('滚到 3000px 导航仍贴顶', r && r.vis && r.top >= -1 && r.top <= 2 && r.h >= 30 && r.h <= 100, JSON.stringify(r));
  const blur = +((r?.bf || '').match(/blur\(([\d.]+)px\)/) || [])[1] || 0;
  T('导航有毛玻璃 blur ≥ 10px', blur >= 10, r?.bf);
  const p2 = await open(ctx, '#/r/' + d.recipes[0].id);
  T('菜谱页上导航可见', await p2.evaluate(() => { const n = document.querySelector('[data-testid=nav]'); return !!n && n.checkVisibility() && n.getBoundingClientRect().top <= 2; }));
  await ctx.close();
};
G.apple = async (d, T) => {
  const ctx = await newCtx(); const p = await open(ctx);
  const r = await p.evaluate(() => {
    const ff = getComputedStyle(document.body).fontFamily; const h = document.querySelector('[data-testid=hero-title]');
    const c = document.querySelector('[data-testid=recipe-card]');
    return { ff, hs: h ? parseFloat(getComputedStyle(h).fontSize) : 0, rad: c ? parseFloat(getComputedStyle(c).borderTopLeftRadius) : 0 };
  });
  T('字体栈含 -apple-system/system-ui 与 PingFang SC', /-apple-system|system-ui/i.test(r.ff) && /PingFang SC/i.test(r.ff), r.ff);
  T('大标题字号 ≥ 48px', r.hs >= 48, `${r.hs}px`);
  T('菜卡圆角 ≥ 12px', r.rad >= 12, `${r.rad}px`);
  await ctx.close();
};
async function parallaxDeltas(p) {
  const tops = () => p.$$eval('[data-parallax]', (els) => els.map((e) => e.getBoundingClientRect().top));
  await p.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' })); await p.waitForTimeout(400);
  const a = await tops();
  await p.evaluate(() => window.scrollTo({ top: 400, behavior: 'instant' })); await p.waitForTimeout(600);
  const b = await tops(); const y = await p.evaluate(() => scrollY);
  return { y, deltas: a.map((t, i) => Math.round(t - b[i])) };
}
G.parallax = async (d, T) => {
  let ctx = await newCtx(); let p = await open(ctx);
  const n = await p.$$eval('[data-parallax]', (els) => els.filter((e) => e.checkVisibility() && e.getBoundingClientRect().top < innerHeight).length);
  T('首屏 ≥ 2 个视差层', n >= 2, `实际 ${n}`);
  const r = await parallaxDeltas(p);
  const diff = r.deltas.filter((x) => Math.abs(x - 400) >= 60).length;
  T('滚 400px 时 ≥ 2 个视差层移动量与页面差 ≥ 60px', r.y === 400 && diff >= 2, JSON.stringify(r));
  await ctx.close();
  ctx = await newCtx({ reducedMotion: 'reduce' }); p = await open(ctx);
  const r2 = await parallaxDeltas(p);
  T('减少动态效果时视差关闭', r2.y === 400 && r2.deltas.length >= 2 && r2.deltas.every((x) => Math.abs(x - 400) <= 4), JSON.stringify(r2));
  await ctx.close();
};
G.hover = async (d, T) => {
  const ctx = await newCtx(); const p = await open(ctx);
  const targets = [['菜卡', '[data-testid=recipe-card]'], ['食材按钮', '[data-testid=ing-chip]'], ['导航链接', '[data-testid=nav] a:not([data-testid]), [data-testid=nav] button:not([data-testid])'], ['语言按钮', '[data-testid=lang]']];
  const snap = (el) => el.evaluate((e) => { const c = getComputedStyle(e); return [c.transform, c.boxShadow, c.backgroundColor, c.color, c.opacity, c.filter, c.scale, c.translate].join('|'); });
  for (const [name, sel] of targets) {
    const el = await p.$(sel);
    if (!el) { T(`${name}悬停有反馈`, false, '找不到元素'); continue; }
    await el.evaluate((e) => e.scrollIntoView({ block: 'center', behavior: 'instant' })); await p.mouse.move(2, 898); await p.waitForTimeout(500);
    const before = await snap(el);
    const box = await el.boundingBox(); await p.mouse.move(box.x + box.width / 2, box.y + box.height / 2); await p.waitForTimeout(700);
    const after = await snap(el);
    T(`${name}悬停有反馈`, before !== after, before === after ? '样式没变' : '');
  }
  const tr = await p.$eval('[data-testid=recipe-card]', (e) => getComputedStyle(e).transitionDuration);
  T('菜卡有过渡动画', tr.split(',').some((x) => parseFloat(x) > 0), tr);
  await ctx.close();
};
const pageText = (p) => p.evaluate(() => { let t = document.body.innerText; const l = document.querySelector('[data-testid=lang]'); if (l) t = t.split(l.innerText).join(''); return t; });
G.lang = async (d, T) => {
  const ctx = await newCtx({ locale: 'en-US' }); let p = await open(ctx);
  T('默认中文（浏览器是英文也一样）', (await p.evaluate(() => document.documentElement.lang)) === 'zh-CN');
  const card0 = await p.$eval(`[data-testid=recipe-card][data-id="${d.recipes[0].id}"]`, (e) => e.innerText).catch(() => '');
  T('中文模式菜卡显示中文菜名', card0.includes(d.recipes[0].name.zh), card0.slice(0, 40));
  await p.click('[data-testid=lang]'); await p.waitForTimeout(500);
  T('点语言按钮变英文', (await p.evaluate(() => document.documentElement.lang)) === 'en');
  await p.reload({ waitUntil: 'domcontentloaded' }); await p.waitForFunction(() => window.__wok?.ready === true, null, { timeout: 8000 }); await p.waitForTimeout(300);
  T('刷新后保持英文', (await p.evaluate(() => document.documentElement.lang)) === 'en');
  const card1 = await p.$eval(`[data-testid=recipe-card][data-id="${d.recipes[0].id}"]`, (e) => e.innerText).catch(() => '');
  T('英文模式菜卡显示英文菜名', norm(card1).includes(norm(d.recipes[0].name.en)), card1.slice(0, 40));
  for (const [nm, hash] of [['首页', '#/'], ['菜谱页', '#/r/' + d.recipes[1].id], ['食材页', '#/i/' + d.ingredients[1].id]]) {
    const q = await open(ctx, hash); const t = await pageText(q);
    const m = t.match(/.{0,8}[\u3400-\u9fff].{0,8}/);
    T(`英文模式${nm}无汉字`, !m, m ? JSON.stringify(m[0]) : '');
    await q.close();
  }
  await ctx.close();
};
G.theme = async (d, T) => {
  const ctx = await newCtx({ colorScheme: 'dark' }); const p = await open(ctx);
  const th = () => p.evaluate(() => document.documentElement.dataset.theme);
  T('没存偏好时默认浅色（系统深色也一样）', (await th()) === 'light');
  let b = await lum(p, 'body'); let c = await lum(p, '[data-testid=recipe-card]');
  T('浅色：背景亮、正文与菜卡对比度 ≥ 4.5', b.bg > 0.8 && b.contrast >= 4.5 && c.contrast >= 4.5, JSON.stringify({ b, c }));
  await p.click('[data-testid=theme]'); await p.waitForTimeout(700);
  T('点主题按钮变深色', (await th()) === 'dark');
  b = await lum(p, 'body'); c = await lum(p, '[data-testid=recipe-card]');
  T('深色：背景暗、正文与菜卡对比度 ≥ 4.5', b.bg < 0.2 && b.contrast >= 4.5 && c.contrast >= 4.5, JSON.stringify({ b, c }));
  await p.reload({ waitUntil: 'domcontentloaded' }); await p.waitForFunction(() => window.__wok?.ready === true, null, { timeout: 8000 });
  T('刷新后保持深色', (await th()) === 'dark');
  await ctx.close();
};
G.picker = async (d, T) => {
  const ctx = await newCtx(); const p = await open(ctx);
  const all = d.recipes.map((r) => r.id);
  T('首页 60 张菜卡全部显示', sameSet(await visibleIds(p, 'recipe-card'), all));
  T('食材按钮数＝食材数', sameSet(await visibleIds(p, 'ing-chip'), d.ingredients.map((i) => i.id)));
  const ranked = [...d.ingredients].sort((a, b) => usesIng(d, b.id).length - usesIng(d, a.id).length || a.id.localeCompare(b.id));
  const A = ranked[2].id, B = ranked[5].id;
  await p.click(`[data-testid=ing-chip][data-id="${A}"]`); await p.waitForTimeout(500);
  T(`选「${A}」只剩用到它的菜`, sameSet(await visibleIds(p, 'recipe-card'), usesIng(d, A)), `期望 ${usesIng(d, A).length}`);
  await p.click(`[data-testid=ing-chip][data-id="${B}"]`); await p.waitForTimeout(500);
  const both = new Set(usesIng(d, A).filter((x) => usesIng(d, B).includes(x)));
  const exp = [...new Set([...usesIng(d, A), ...usesIng(d, B)])];
  const got = await visibleIds(p, 'recipe-card');
  T('再选第二种：显示用到任一的菜', sameSet(got, exp), `期望 ${exp.length} 实际 ${got.length}`);
  const lastBoth = Math.max(-1, ...got.map((id, k) => (both.has(id) ? k : -1)));
  const firstOne = got.findIndex((id) => !both.has(id));
  T('两种都用到的排前面', firstOne === -1 || lastBoth < firstOne, `both=${[...both]} 顺序=${got.slice(0, 6)}`);
  await p.click('[data-testid=clear]'); await p.waitForTimeout(500);
  T('清空后回到 60 张', sameSet(await visibleIds(p, 'recipe-card'), all));
  const ing = d.ingredients[4];
  const q = ing.name.tl.slice(0, Math.max(4, Math.ceil(ing.name.tl.length * 0.7)));
  const ql = q.toLowerCase(); const iById = Object.fromEntries(d.ingredients.map((i) => [i.id, i]));
  const expS = d.recipes.filter((r) => [r.name.zh, r.name.en, ...r.main.flatMap((m) => [iById[m.id].name.zh, iById[m.id].name.en, iById[m.id].name.tl])].some((s) => s.toLowerCase().includes(ql))).map((r) => r.id);
  await p.fill('[data-testid=search]', q.toUpperCase()); await p.waitForTimeout(600);
  T(`搜索「${q.toUpperCase()}」结果正确`, sameSet(await visibleIds(p, 'recipe-card'), expS), `期望 ${expS.length}`);
  const zq = d.recipes[7].name.zh.slice(0, 2);
  const expZ = d.recipes.filter((r) => [r.name.zh, ...r.main.map((m) => iById[m.id].name.zh)].some((s) => s.includes(zq))).map((r) => r.id);
  await p.fill('[data-testid=search]', zq); await p.waitForTimeout(600);
  T(`搜索「${zq}」结果正确`, sameSet(await visibleIds(p, 'recipe-card'), expZ), `期望 ${expZ.length}`);
  await p.fill('[data-testid=search]', ''); await p.waitForTimeout(600);
  T('清空搜索回到 60 张', sameSet(await visibleIds(p, 'recipe-card'), all));
  await ctx.close();
};
G.pantry = async (d, T) => {
  const ctx = await newCtx(); const p = await open(ctx);
  const states = () => p.$$eval('[data-testid=pantry-item]', (els) => Object.fromEntries(els.map((e) => [e.dataset.id, e.getAttribute('aria-pressed')])));
  let s = await states();
  T('调料柜项数＝调料数且首页可见', sameSet(await visibleIds(p, 'pantry-item'), d.pantry.map((x) => x.id)));
  T('默认全部「家里有」', Object.values(s).length === d.pantry.length && Object.values(s).every((v) => v === 'true'));
  const off = ['doubanjiang', d.pantry[d.pantry.length - 1].id];
  for (const id of off) await p.click(`[data-testid=pantry-item][data-id="${id}"]`);
  await p.click('[data-testid=only-mine]'); await p.waitForTimeout(600);
  const exp = d.recipes.filter((r) => r.season.every((x) => !off.includes(x.id))).map((r) => r.id);
  T('只看我家能做的：不显示用到已关调料的菜', sameSet(await visibleIds(p, 'recipe-card'), exp), `期望 ${exp.length}`);
  await p.reload({ waitUntil: 'domcontentloaded' }); await p.waitForFunction(() => window.__wok?.ready === true, null, { timeout: 8000 }); await p.waitForTimeout(400);
  s = await states();
  const mine = await p.$eval('[data-testid=only-mine]', (e) => e.getAttribute('aria-pressed')).catch(() => null);
  T('刷新后调料柜与开关保持', off.every((id) => s[id] === 'false') && mine === 'true' && sameSet(await visibleIds(p, 'recipe-card'), exp));
  await ctx.close();
};
const firstNum = (t) => { const m = String(t).replace(/,/g, '').match(/\d+(\.\d+)?/); return m ? +m[0] : NaN; };
const near = (a, b) => Math.abs(a - b) <= Math.max(0.5, Math.abs(b) * 0.05);
G.detail = async (d, T) => {
  const ctx = await newCtx();
  for (const r of [d.recipes[0], d.recipes[29], d.recipes[59]].filter(Boolean)) {
    const p = await open(ctx, '#/r/' + r.id);
    const ok = await p.waitForSelector(`[data-testid=detail][data-id="${r.id}"]`, { state: 'visible', timeout: 3000 }).then(() => true, () => false);
    T(`直接打开 #/r/${r.id} 出菜谱`, ok); if (!ok) { await p.close(); continue; }
    const txt = (sel) => p.$eval(sel, (e) => e.innerText).catch(() => '');
    T(`${r.id} 菜名`, (await txt('[data-testid=d-name]')).includes(r.name.zh));
    const amts = async () => Object.fromEntries(await p.$$eval('[data-testid=amt]', (els) => els.filter((e) => e.checkVisibility()).map((e) => [e.dataset.id, e.innerText])));
    let a = await amts(); const items = [...r.main.map((m) => [m.id, m.qty]), ...r.season.map((s) => [s.id, s.amt])];
    const badA = items.filter(([id, q]) => !near(firstNum(a[id]), q)).map(([id, q]) => `${id}:${a[id]}≠${q}`);
    T(`${r.id} 每样主料调料用量正确`, badA.length === 0, badA.slice(0, 4).join(' '));
    const links = await p.$$eval('a[href]', (els) => els.map((e) => e.getAttribute('href')));
    T(`${r.id} 主料都能点进食材页`, r.main.every((m) => links.some((h) => h.endsWith('#/i/' + m.id))));
    const steps = await p.$$eval('[data-testid=step]', (els) => els.filter((e) => e.checkVisibility()).map((e) => e.innerText.replace(/\s+/g, ' ')));
    T(`${r.id} 步骤齐全且按顺序`, steps.length === r.steps.length && r.steps.every((s, k) => steps[k].includes(s.zh.replace(/\s+/g, ' '))), `${steps.length}/${r.steps.length}`);
    T(`${r.id} 做菜思路`, (await txt('[data-testid=d-idea]')).replace(/\s+/g, ' ').includes(r.idea.zh.replace(/\s+/g, ' ')));
    const ct = await txt('[data-testid=d-cost]'); const cv = firstNum(ct.split('₱')[1] || '');
    T(`${r.id} 参考成本 ₱${costOf(r, d)}`, ct.includes('₱') && Math.abs(cv - costOf(r, d)) <= 1 && ct.includes('2026'), ct.slice(0, 80));
    T(`${r.id} 有 DA 价格出处链接`, links.includes(DA_PDF));
    T(`${r.id} 份数显示`, firstNum(await txt('[data-testid=servings-value]')) === r.servings);
    await p.click('[data-testid=servings-plus]'); await p.waitForTimeout(400);
    a = await amts(); const k = (r.servings + 1) / r.servings;
    const badS = items.filter(([id, q]) => !near(firstNum(a[id]), q * k)).map(([id, q]) => `${id}:${a[id]}≠${(q * k).toFixed(1)}`);
    T(`${r.id} 加 1 份用量按比例变`, firstNum(await txt('[data-testid=servings-value]')) === r.servings + 1 && badS.length === 0, badS.slice(0, 4).join(' '));
    await p.click('[data-testid=servings-minus]'); await p.waitForTimeout(400);
    await p.click('[data-testid=close]'); await p.waitForTimeout(600);
    const h = await p.evaluate(() => location.hash);
    T(`${r.id} 关闭回首页`, ['', '#', '#/'].includes(h) && !(await p.$(`[data-testid=detail][data-id="${r.id}"]`).then((e) => e && e.isVisible())), h);
    await p.close();
  }
  const p = await open(ctx); const r = d.recipes[3];
  await p.click(`[data-testid=recipe-card][data-id="${r.id}"]`); await p.waitForTimeout(800);
  T('点菜卡打开菜谱', (await p.evaluate(() => location.hash)) === '#/r/' + r.id && (await p.isVisible(`[data-testid=detail][data-id="${r.id}"]`)));
  await p.goBack(); await p.waitForTimeout(800);
  T('浏览器后退关掉菜谱', !(await p.$(`[data-testid=detail][data-id="${r.id}"]`).then((e) => e && e.isVisible())));
  await ctx.close();
};
G.ingredient = async (d, T) => {
  const ctx = await newCtx();
  const pick = [d.ingredients.find((i) => i.da && i.photo), d.ingredients.find((i) => !i.da), d.ingredients[d.ingredients.length - 1]].filter(Boolean);
  for (const i of pick) {
    const p = await open(ctx, '#/i/' + i.id);
    const ok = await p.waitForSelector(`[data-testid=ing-detail][data-id="${i.id}"]`, { state: 'visible', timeout: 3000 }).then(() => true, () => false);
    T(`直接打开 #/i/${i.id} 出食材页`, ok); if (!ok) { await p.close(); continue; }
    const t = await p.$eval('[data-testid=ing-detail]', (e) => e.innerText);
    T(`${i.id} 中文名与菲律宾叫法`, t.includes(i.name.zh) && t.includes(i.name.tl));
    const pr = await p.$eval('[data-testid=d-price]', (e) => e.innerText).catch(() => '');
    T(`${i.id} 价格`, i.da ? pr.includes('₱') && Math.abs(firstNum(pr.split('₱')[1]) - i.da.price) < 0.01 : pr.trim().length > 0, pr.slice(0, 60));
    T(`${i.id} 用到它的菜一个不差`, sameSet(await visibleIds(p, 'ing-recipe'), usesIng(d, i.id)));
    if (i.photo) {
      const ph = await p.$eval('[data-testid=d-photo]', (e) => ({ src: e.getAttribute('src') || '', w: e.naturalWidth })).catch(() => ({}));
      const cr = await p.$eval('[data-testid=d-credit]', (e) => ({ t: e.innerText, a: [...e.querySelectorAll('a')].map((x) => x.href) })).catch(() => ({ t: '', a: [] }));
      T(`${i.id} 照片显示`, (ph.src || '').endsWith(i.photo.file) && ph.w > 0, ph.src);
      T(`${i.id} 照片署名`, cr.t.includes(i.photo.author) && norm(cr.t).includes(norm(i.photo.license)) && cr.a.some((h) => h.includes('commons.wikimedia.org')), cr.t.slice(0, 80));
    }
    await p.close();
  }
  await ctx.close();
};
G.layout = async (d, T) => {
  for (const [w, h] of [[390, 844], [768, 1024], [1440, 900]]) {
    const ctx = await newCtx({ viewport: { width: w, height: h } });
    for (const hash of ['#/', '#/r/' + d.recipes[0].id, '#/i/' + d.ingredients[0].id]) {
      const p = await open(ctx, hash);
      const r = await p.evaluate(() => ({ sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth }));
      T(`${w}×${h} ${hash} 无横向滚动`, r.sw <= r.cw + 1, JSON.stringify(r));
      if (w === 390 && hash === '#/') {
        const inView = await p.evaluate(() => ['lang', 'theme'].every((t) => { const e = document.querySelector(`[data-testid=${t}]`); if (!e || !e.checkVisibility()) return false; const b = e.getBoundingClientRect(); return b.left >= 0 && b.right <= innerWidth && b.top >= 0 && b.bottom <= innerHeight; }));
        T('手机宽度下语言、主题按钮在屏内', inView);
      }
      await p.close();
    }
    await ctx.close();
  }
};
G.health = async (d, T) => {
  const ctx = await newCtx(); const p = await ctx.newPage(); let bytes = 0;
  p.on('response', async (r) => { try { bytes += (await r.body()).length; } catch {} });
  const t0 = Date.now(); await p.goto(BASE + '#/', { waitUntil: 'domcontentloaded' });
  const ok = await p.waitForFunction(() => window.__wok?.ready === true, null, { timeout: 8000 }).then(() => true, () => false);
  T('首页 8 秒内就绪', ok, `${Date.now() - t0}ms`);
  await p.waitForTimeout(Math.max(0, 6000 - (Date.now() - t0)));
  T('首屏 6 秒内总下载 ≤ 4 MB', bytes <= 4 * 1024 * 1024, `${(bytes / 1048576).toFixed(2)} MB`);
  for (const hash of ['#/r/' + d.recipes[0].id, '#/i/' + d.ingredients[0].id]) {
    await p.goto(BASE + hash); await p.waitForFunction(() => window.__wok?.ready === true, null, { timeout: 8000 }); await p.waitForTimeout(500);
    const dup = await p.evaluate((list) => { const c = {}; document.querySelectorAll('[data-testid]').forEach((e) => { const k = e.dataset.testid; if (!list.includes(k)) c[k] = (c[k] || 0) + 1; }); return Object.entries(c).filter(([, n]) => n > 1).map(([k, n]) => `${k}×${n}`); }, [...LIST_IDS]);
    T(`${hash} data-testid 不重复`, dup.length === 0, dup.join(','));
  }
  await ctx.close();
};

// ───────── photos 组（联网核对 Commons 许可与作者）─────────
async function commonsInfo(title) {
  const u = 'https://commons.wikimedia.org/w/api.php?action=query&format=json&prop=imageinfo&iiprop=extmetadata|size&titles=' + encodeURIComponent(title);
  for (let k = 0; k < 4; k++) {
    const r = await fetch(u, { headers: { 'user-agent': BOT_UA } });
    if (r.status === 429) { await sleep(5000 * (k + 1)); continue; }
    const j = await r.json(); const pg = Object.values(j.query.pages)[0];
    if (!pg.imageinfo) return null;
    const m = pg.imageinfo[0].extmetadata || {};
    return { license: m.LicenseShortName?.value || '', artist: (m.Artist?.value || '').replace(/<[^>]+>/g, '').trim() };
  }
  return { error: '429' };
}
G.photos = async (d, T) => {
  const bad = [];
  for (const i of d.ingredients.filter((x) => x.photo)) {
    const f = path.join(ROOT, i.photo.file);
    if (fs.existsSync(f)) { const m = await sharp(f).metadata(); if (m.width > 1200) bad.push(`${i.id} 宽 ${m.width}`); }
    const info = await commonsInfo(i.photo.commons); await sleep(800);
    if (!info) { bad.push(`${i.id} Commons 查无此图`); continue; }
    if (info.error) { bad.push(`${i.id} Commons 限流`); continue; }
    if (norm(info.license) !== norm(i.photo.license)) bad.push(`${i.id} 许可 ${info.license}≠${i.photo.license}`);
    const a = norm(info.artist), b = norm(i.photo.author);
    if (!a || !(a.includes(b) || b.includes(a))) bad.push(`${i.id} 作者 ${info.artist.slice(0, 30)}≠${i.photo.author}`);
  }
  T('照片：Commons 上存在、许可与作者一致、宽 ≤ 1200', bad.length === 0, bad.slice(0, 5).join(' | '));
};

// ───────── 运行 ─────────
async function runGroup(name, d) {
  const res = [];
  const T = (n, ok, info = '') => res.push([n, !!ok, info]);
  try {
    if (name === 'data') res.push(...checkData(d));
    else await withTimeout(G[name](d, T), 240000, name);
  } catch (e) { T(`${name} 组运行出错`, false, String(e.message || e).slice(0, 200)); }
  return res;
}
const PAGE_GROUPS = ['nav', 'apple', 'parallax', 'hover', 'lang', 'theme', 'picker', 'pantry', 'detail', 'ingredient', 'layout', 'health'];
const print = (g, rs) => { for (const [n, ok, info] of rs) console.log(`${ok ? 'PASS' : 'FAIL'} [${g}] ${n}${!ok && info ? '  — ' + info : ''}`); };

async function main() {
  let d;
  try { d = loadData(); } catch (e) { console.log('FAIL [data] 读不到 data/*.json —— ' + e.message); process.exit(1); }
  let srv = null;
  if (URL_ARG) { BASE = URL_ARG.endsWith('/') ? URL_ARG : URL_ARG + '/'; }
  else { srv = await startServer(); BASE = `http://127.0.0.1:${srv.address().port}${SUB}`; }
  BASE_HOST = new URL(BASE).host;
  browser = await chromium.launch({ executablePath: CHROME, headless: true });

  if (PROVE) {
    const dataMut = [
      ['菜谱引用不存在的食材', (x) => { x.recipes[0].main[0].id = 'no-such-thing'; }],
      ['DA 价格改了 1 比索', (x) => { const i = x.ingredients.find((i) => i.da); i.da.price += 1; }],
      ['一道菜盐放 20 倍', (x) => { const r = x.recipes.find((r) => r.season.some((s) => s.id === 'salt')) || x.recipes[0]; const s = r.season.find((s) => s.id === 'salt') || r.season[0]; s.amt = Math.min(100, s.amt * 20 + 30); }],
      ['步骤没提到主料', (x) => { const r = x.recipes[1]; const nm = x.ingredients.find((i) => i.id === r.main[0].id).name.zh; r.steps.forEach((s) => { s.zh = s.zh.split(nm).join('它'); }); }],
      ['英文步骤混进汉字', (x) => { x.recipes[2].steps[0].en += ' 加盐'; }],
      ['中国调料全标成非专有', (x) => { x.pantry.forEach((p) => { p.cn = false; }); }],
      ['少一种食材', (x) => { x.ingredients.pop(); }],
      ['照片许可不合规', (x) => { x.ingredients.find((i) => i.photo).photo.license = 'All rights reserved'; }],
      ['菜名重复', (x) => { x.recipes[5].name.zh = x.recipes[4].name.zh; }],
      ['豆瓣酱含盐量被压低', (x) => { x.pantry.find((p) => p.id === 'doubanjiang').saltPct = 1; }],
    ];
    const pageMut = [
      ['nav', '导航不吸顶', { html: '<style>[data-testid=nav]{position:static!important}</style>' }],
      ['parallax', '视差层不动', { html: '<style>[data-parallax]{transform:none!important;translate:none!important;scale:none!important}</style>' }],
      ['hover', '去掉所有过渡与悬停效果', { html: '<style>*,*::before,*::after{transition:none!important}</style>' }],
      ['lang', '英文模式漏汉字', { html: '<script>addEventListener("DOMContentLoaded",()=>{const p=document.createElement("p");p.textContent="漏网之鱼";document.body.appendChild(p)})</script>' }],
      ['lang', '偏好存不住', { html: '<script>Storage.prototype.setItem=function(){}</script>' }],
      ['theme', '深色下文字看不清', { html: '<style>html[data-theme=dark] body,html[data-theme=dark] [data-testid=recipe-card]{color:#333!important}</style>' }],
      ['layout', '页面被撑宽', { html: '<style>html,body{overflow:visible!important}body::after{content:"";display:block;width:2400px;height:1px}</style>' }],
      ['health', '控制台报错', { html: '<script>console.error("boom")</script>' }],
      ['health', '偷连外网', { html: '<script>fetch("https://example.com/x").catch(()=>{})</script>' }],
      ['detail', '页面数据与文件不符（用量）', { json: (f, o) => { if (f === 'recipes.json') o[0].main[0].qty *= 2; return o; } }],
      ['detail', '价格与文件不符', { json: (f, o) => { if (f === 'ingredients.json') o.forEach((i) => { if (i.da) i.da.price *= 1.5; }); return o; } }],
      ['picker', '筛选数据与文件不符', { json: (f, o) => { if (f === 'recipes.json') o.forEach((r) => { r.main = r.main.slice(0, 1); }); return o; } }],
      ['pantry', '调料柜状态存不住', { html: '<script>Storage.prototype.setItem=function(){}</script>' }],
      ['ingredient', '食材页数据与文件不符', { json: (f, o) => { if (f === 'recipes.json') o.forEach((r) => { r.main = r.main.slice(0, 1); }); return o; } }],
    ];
    let missed = 0;
    const base = checkData(d);
    if (base.some((x) => !x[1])) { print('data', base.filter((x) => !x[1])); console.log('基线 data 组不过，无法证明'); process.exit(3); }
    for (const [nm, fn] of dataMut) {
      const x = JSON.parse(JSON.stringify(d)); fn(x);
      const caught = checkData(x).some((r) => !r[1]); if (!caught) missed++;
      console.log(`${caught ? 'CAUGHT' : 'MISSED'} [data] ${nm}`);
    }
    const groups = [...new Set(pageMut.map((m) => m[0]))];
    for (const g of groups) {
      health.errors.length = 0; health.external.length = 0; health.dialogs.length = 0;
      const b = await runGroup(g, d);
      if (b.some((x) => !x[1]) || (g === 'health' && (health.errors.length || health.external.length))) { print(g, b.filter((x) => !x[1])); console.log(`基线 ${g} 组不过，无法证明`); process.exit(3); }
    }
    for (const [g, nm, inj] of pageMut) {
      health.errors.length = 0; health.external.length = 0; health.dialogs.length = 0;
      INJECT = inj; const rs = await runGroup(g, d); INJECT = null;
      const caught = rs.some((x) => !x[1]) || (g === 'health' && (health.errors.length > 0 || health.external.length > 0));
      if (!caught) missed++;
      console.log(`${caught ? 'CAUGHT' : 'MISSED'} [${g}] ${nm}`);
    }
    await browser.close(); srv?.close();
    console.log(missed ? `漏抓 ${missed} 项` : `全部 ${dataMut.length + pageMut.length} 种破坏都被抓到`);
    process.exit(missed ? 2 : 0);
  }

  const want = (g) => !ONLY || ONLY.includes(g);
  let fail = 0; let total = 0;
  const report = (g, rs) => { print(g, rs); total += rs.length; fail += rs.filter((x) => !x[1]).length; };
  if (want('data')) report('data', checkData(d));
  if (!URL_ARG && want('photos')) report('photos', await runGroup('photos', d));
  for (const g of PAGE_GROUPS) if (want(g)) report(g, await runGroup(g, d));
  if (want('health')) {
    report('health', [
      ['全程控制台无报错', health.errors.length === 0, health.errors.slice(0, 3).join(' | ')],
      ['全程没请求本站以外的地址', health.external.length === 0, [...new Set(health.external)].slice(0, 3).join(' | ')],
      ['全程没弹原生对话框', health.dialogs.length === 0, health.dialogs.slice(0, 2).join(' | ')],
    ]);
  }
  if (URL_ARG && want('online')) {
    const rs = [];
    for (const f of ['ingredients.json', 'pantry.json', 'recipes.json']) {
      const r = await fetch(BASE + 'data/' + f, { cache: 'no-store' }); const on = Buffer.from(await r.arrayBuffer());
      rs.push([`线上 data/${f} 与本地逐字节相同`, r.ok && on.equals(fs.readFileSync(path.join(ROOT, 'data', f))), `HTTP ${r.status}`]);
    }
    const miss = [];
    for (const i of d.ingredients.filter((x) => x.photo)) { const r = await fetch(BASE + i.photo.file, { method: 'HEAD' }); if (!r.ok) miss.push(i.photo.file); }
    rs.push(['所有照片线上取得到', miss.length === 0, miss.slice(0, 3).join(',')]);
    report('online', rs);
  }
  await browser.close(); srv?.close();
  console.log(`\n${total - fail}/${total} PASS${ONLY ? '（只跑了部分组，不算交付）' : ''}`);
  process.exit(fail ? 1 : 0);
}
main();
