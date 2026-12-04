(async () => {
  'use strict';
  const DA_PDF = 'https://www.da.gov.ph/wp-content/uploads/2026/12/Weekly-Average-Prices-November-23-29-2026.pdf';
  const T = {
    zh: {
      brand: '岛厨', navCook: '挑菜', navPantry: '调料柜', navRecipes: '菜谱', navAbout: '价格说明',
      eyebrow: '给在菲律宾工作的中国人', hero: '菲律宾的菜场，\n家里的味道。', lede: '告诉我今天买了什么菜，我告诉你能做哪道中国菜——调料精确到克，花多少比索也算好了。', cta: '开始挑菜',
      how1: '挑今天买的菜', how1p: '40 种菲律宾菜场常见食材，写清本地叫法和对应的国内菜。', how2: '对一下调料柜', how2p: '从家里带来的中国调料，用完了的关掉，只看还能做的菜。', how3: '照着做', how3p: '60 道家常菜，用量随份数自动换算，附做菜思路。',
      pickTitle: '今天买了什么菜？', pickSub: '点选食材，用到越多的菜排得越前。', search: '搜菜名、食材或菲律宾叫法，如 Kangkong', clear: '清空筛选',
      pantryTitle: '家里的调料柜', pantrySub: '默认都有。哪样用完了就点掉它。', onlyMine: '只看我家调料能做的',
      recipesTitle: '菜谱', count: (n) => `共 ${n} 道`, empty: '没有符合条件的菜，换几样食材试试。',
      aboutTitle: '数据从哪来', about1: '食材选自菲律宾菜场和超市常见、做中国菜用得上的品种；菲律宾语叫法按菜场习惯写。',
      about2: '参考价格来自菲律宾农业部（DA）Bantay Presyo 马尼拉都会区市场 2026-11-23～29 周均价，只算主料，调料是家里带的不计；价格会变，仅供参考。', daLink: 'DA 价格表（PDF）',
      about3: '食材、成品菜和调料照片都来自 Wikimedia Commons，是别人拍的示意图，不是照本站菜谱做的；作者与许可见各页和「照片来源」。', credits: '照片来源',
      creditsSub: '本站所有照片都来自 Wikimedia Commons，按各自的许可使用。点 Wikimedia Commons 链接可看原图与完整许可。', secIng: '食材', secDish: '成品菜', secSeason: '调料',
      ingPhoto: '主料照片', dishNote: '成品示意图，非按本菜谱实拍', mainPhoto: '暂无成品图，这是主料照片。',
      cat: { veg: '蔬菜', meat: '肉', seafood: '海鲜河鲜', 'egg-tofu': '蛋和豆腐', other: '其他' },
      style: { 川菜: '川菜', 粤菜: '粤菜', 湘菜: '湘菜', 鲁菜: '鲁菜', 苏浙菜: '苏浙菜', 东北菜: '东北菜', 西北菜: '西北菜', 闽菜: '闽菜', 家常菜: '家常菜' },
      level: ['', '容易', '中等', '要点功夫'], min: '分钟', serv: '人份', unit: { g: '克', ml: '毫升', pc: '个' },
      back: '返回', main: '主料（菜场买）', season: '调料（家里有）', steps: '做法', idea: '做菜思路', hard: '菲律宾难买', alt: '没了可以用',
      cost: '参考成本', costNote: (n, m) => `按 DA 马尼拉菜市场 2026-11-23～29 周均价计算，${m} 样主料里 ${n} 样有官方价；调料不计。`,
      unpriced: (a) => `未计入（无官方价）：${a.join('、')}。`,
      noPrice: '暂无 DA 官方均价，菜场价格随时节浮动', perKg: '/ 公斤', perPc: '/ 个', priceNote: 'DA 马尼拉菜市场 2026-11-23～29 周均价', market: '菜场叫', tip: '怎么挑、怎么用', usedIn: '用到它的菜',
      photoBy: '照片', light: '深色', dark: '浅色', langBtn: 'EN', title: '岛厨 Island Wok',
    },
    en: {
      brand: 'Island Wok', navCook: 'Pick', navPantry: 'Pantry', navRecipes: 'Recipes', navAbout: 'Prices',
      eyebrow: 'For Chinese expats working in the Philippines', hero: 'Philippine market.\nTaste of home.', lede: 'Tell us what you bought today and we will show you the Chinese dishes you can cook, with seasonings to the gram and the cost in pesos.', cta: 'Start picking',
      how1: 'Pick what you bought', how1p: '40 common Philippine market ingredients with local names and their Chinese equivalents.', how2: 'Check your pantry', how2p: 'Switch off the Chinese seasonings you have run out of and see only what you can still cook.', how3: 'Cook', how3p: '60 home-style dishes; amounts scale with servings, with the idea behind each dish.',
      pickTitle: 'What did you buy today?', pickSub: 'Tap ingredients. Dishes using more of them come first.', search: 'Search a dish, ingredient or local name, e.g. Kangkong', clear: 'Clear filters',
      pantryTitle: 'Your Chinese pantry', pantrySub: 'Everything is on by default. Tap what you have run out of.', onlyMine: 'Only dishes my pantry can make',
      recipesTitle: 'Recipes', count: (n) => `${n} dishes`, empty: 'No dish matches. Try other ingredients.',
      aboutTitle: 'Where the data comes from', about1: 'Ingredients are everyday items from Philippine wet markets and supermarkets that suit Chinese cooking; Filipino names follow market usage.',
      about2: 'Reference prices are the Department of Agriculture (DA) Bantay Presyo weekly averages for Metro Manila markets, November 23 to 29, 2026. Only main ingredients are counted; prices change, so treat them as a guide.', daLink: 'DA price list (PDF)',
      about3: 'Ingredient, dish and pantry photos all come from Wikimedia Commons. They are illustrations taken by others, not made from these recipes; authors and licenses are on each page and under Photo credits.', credits: 'Photo credits',
      creditsSub: 'Every photo on this site comes from Wikimedia Commons and is used under its own license. Follow a Wikimedia Commons link to see the original and the full license.', secIng: 'Ingredients', secDish: 'Dishes', secSeason: 'Pantry',
      ingPhoto: 'Main ingredient', dishNote: 'illustration, not cooked from this recipe', mainPhoto: 'No dish photo yet; this shows the main ingredient. ',
      cat: { veg: 'Vegetables', meat: 'Meat', seafood: 'Fish and seafood', 'egg-tofu': 'Eggs and tofu', other: 'Other' },
      style: { 川菜: 'Sichuan', 粤菜: 'Cantonese', 湘菜: 'Hunan', 鲁菜: 'Shandong', 苏浙菜: 'Jiangsu and Zhejiang', 东北菜: 'Northeastern', 西北菜: 'Northwestern', 闽菜: 'Fujian', 家常菜: 'Home-style' },
      level: ['', 'Easy', 'Medium', 'Takes practice'], min: 'min', serv: 'servings', unit: { g: 'g', ml: 'ml', pc: 'pc' },
      back: 'Back', main: 'From the market', season: 'From your pantry', steps: 'Method', idea: 'The idea', hard: 'Hard to find in PH', alt: 'If you run out',
      cost: 'Estimated cost', costNote: (n, m) => `Based on DA Metro Manila market averages for November 23 to 29, 2026; ${n} of ${m} main ingredients have an official price. Pantry items are not counted.`,
      unpriced: (a) => `Not included (no official price): ${a.join(', ')}.`,
      noPrice: 'No official DA price; market prices vary by season', perKg: '/ kg', perPc: '/ pc', priceNote: 'DA Metro Manila weekly average, November 23 to 29, 2026', market: 'Market name', tip: 'Buying and handling', usedIn: 'Dishes that use it',
      photoBy: 'Photo', light: 'Dark', dark: 'Light', langBtn: '中文', title: 'Island Wok',
    },
  };
  const store = (k, v) => { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch (e) { return null; } return null; };
  const st = {
    lang: store('wok.lang') === 'en' ? 'en' : 'zh',
    theme: store('wok.theme') === 'dark' ? 'dark' : 'light',
    sel: new Set(), q: '', serv: {}, homeY: 0,
    off: new Set((() => { try { return JSON.parse(store('wok.off') || '[]'); } catch (e) { return []; } })()),
    only: store('wok.only') === '1',
  };
  const [I, P, R] = await Promise.all(['ingredients', 'pantry', 'recipes'].map((f) => fetch(`data/${f}.json`).then((r) => r.json())));
  const iById = Object.fromEntries(I.map((i) => [i.id, i]));
  const pById = Object.fromEntries(P.map((p) => [p.id, p]));
  const rById = Object.fromEntries(R.map((r) => [r.id, r]));
  const $ = (s) => document.querySelector(s);
  const t = (k) => T[st.lang][k];
  const nm = (o) => o.name[st.lang];
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const fmt = (v) => (v < 10 ? String(Math.round(v * 10) / 10) : String(Math.round(v)));
  const cost = (r) => r.main.reduce((c, m) => { const i = iById[m.id]; return i.da ? c + (i.unit === 'pc' ? m.qty * i.da.price : (m.qty / 1000) * i.da.price) : c; }, 0);
  const AROMA = new Set(['garlic', 'ginger', 'scallion', 'onion']);
  const grams = (m) => (iById[m.id].unit === 'pc' ? m.qty * 55 : m.qty);
  const coverage = (r) => { const tot = r.main.reduce((a, m) => a + grams(m), 0); return r.main.filter((m) => iById[m.id].da).reduce((a, m) => a + grams(m), 0) / tot; };
  const ph0 = (r) => `<div class="ph-type"><span>${esc(nm(r))}</span></div>`;
  const ingPhotoOf = (r) => { const m = r.main.find((x) => !AROMA.has(x.id) && iById[x.id].photo); return m ? iById[m.id].photo : null; };
  const commonsUrl = (ph) => `https://commons.wikimedia.org/wiki/${encodeURIComponent(ph.commons.replace(/ /g, '_'))}`;
  const credit = (ph, extra) => `${t('photoBy')}: ${esc(ph.author)} · ${esc(ph.license)} · <a href="${commonsUrl(ph)}" target="_blank" rel="noopener">Wikimedia Commons</a>${extra ? ` · ${extra}` : ''}`;
  const sThumb = (p) => (p.photo ? `<img class="s-thumb" src="img/season/thumb/${p.id}.jpg" alt="" loading="lazy" width="24" height="24">` : '');

  /* ---------- 外框：语言、主题 ---------- */
  function applyChrome() {
    const root = document.documentElement;
    root.lang = st.lang === 'zh' ? 'zh-CN' : 'en';
    root.dataset.theme = st.theme;
    document.title = t('title');
    document.querySelectorAll('[data-t]').forEach((e) => { const v = t(e.dataset.t); if (typeof v === 'string') e.textContent = v; });
    $('#langBtn').textContent = t('langBtn');
    $('#themeLabel').textContent = st.theme === 'light' ? t('light') : t('dark');
    $('#search').placeholder = t('search');
    $('#onlyMine').setAttribute('aria-pressed', String(st.only));
    $('#daLinkFoot').href = DA_PDF;
  }

  /* ---------- 首页 ---------- */
  function renderHome() {
    const cats = ['veg', 'meat', 'seafood', 'egg-tofu', 'other'];
    $('#chips').innerHTML = cats.filter((c) => I.some((i) => i.cat === c)).map((c) => `
      <div class="cat">${t('cat')[c]}</div>
      <div class="chips">${I.filter((i) => i.cat === c).map((i) => `
        <button type="button" class="chip" data-testid="ing-chip" data-id="${i.id}" aria-pressed="${st.sel.has(i.id)}">
          ${i.photo ? `<img src="${i.photo.file.replace('img/', 'img/thumb/')}" alt="" loading="lazy" width="30" height="30">` : '<span class="dot"></span>'}${esc(nm(i))}</button>`).join('')}
      </div>`).join('');
    $('#pantry').innerHTML = P.map((p) => `<button type="button" class="pill" data-testid="pantry-item" data-id="${p.id}" aria-pressed="${!st.off.has(p.id)}">${sThumb(p)}${esc(nm(p))}</button>`).join('');
    $('#grid').innerHTML = R.map((r) => {
      const ip = ingPhotoOf(r); const c = cost(r);
      const pic = r.photo ? `<img src="img/dish/card/${r.id}.jpg" alt="" loading="lazy" width="640" height="440">`
        : ip ? `<img src="${ip.file.replace('img/', 'img/card/')}" alt="" loading="lazy" width="640" height="440"><span class="ph-note">${t('ingPhoto')}</span>` : ph0(r);
      return `<article class="card" data-testid="recipe-card" data-id="${r.id}" tabindex="0" role="link">
        <div class="ph">${pic}</div>
        <div class="bd"><span class="tag">${esc(t('style')[r.style])}</span><h3>${esc(nm(r))}</h3>
        <p class="mains">${r.main.map((m) => esc(nm(iById[m.id]))).join(' · ')}</p>
        <div class="meta"><span>${r.time} ${t('min')}</span><span>${t('level')[r.level]}</span>${coverage(r) >= 0.8 ? `<span>≈ ₱${Math.round(c)}</span>` : ''}</div></div>
      </article>`;
    }).join('');
    filter();
  }
  function filter() {
    const q = st.q.trim().toLowerCase();
    const score = (r) => r.main.filter((m) => st.sel.has(m.id)).length;
    const show = R.filter((r) => {
      if (st.sel.size && !score(r)) return false;
      if (q && ![r.name.zh, r.name.en, ...r.main.flatMap((m) => Object.values(iById[m.id].name))].some((s) => s.toLowerCase().includes(q))) return false;
      if (st.only && r.season.some((s) => st.off.has(s.id))) return false;
      return true;
    });
    const keep = new Set(show.map((r) => r.id));
    const order = [...show].sort((a, b) => score(b) - score(a));
    const grid = $('#grid');
    grid.querySelectorAll('[data-testid=recipe-card]').forEach((el) => { el.hidden = !keep.has(el.dataset.id); });
    order.forEach((r) => grid.appendChild(grid.querySelector(`[data-id="${r.id}"]`)));
    R.filter((r) => !keep.has(r.id)).forEach((r) => grid.appendChild(grid.querySelector(`[data-id="${r.id}"]`)));
    $('#count').textContent = t('count')(show.length);
    $('#empty').hidden = show.length > 0;
  }

  /* ---------- 菜谱页 ---------- */
  function renderRecipe(r) {
    const s = st.serv[r.id] || r.servings; const k = s / r.servings;
    const u = t('unit'); const ip = ingPhotoOf(r); const c = cost(r);
    const priced = r.main.filter((m) => iById[m.id].da).length;
    const unpriced = r.main.filter((m) => !iById[m.id].da).map((m) => nm(iById[m.id]));
    const amt = (id, v, unit) => `<span class="amt" data-testid="amt" data-id="${id}">${fmt(v * k)} ${u[unit]}</span>`;
    return `<article class="fade-in" data-testid="detail" data-id="${r.id}">
      <button type="button" class="back" data-testid="close">‹ ${t('back')}</button>
      <div class="d-hero">
        <div>${r.photo ? `<div class="ph"><img src="${r.photo.file}" alt="${esc(r.name.en)}"></div><p class="credit">${credit(r.photo, t('dishNote'))}</p>`
          : ip ? `<div class="ph"><img src="${ip.file}" alt=""><span class="ph-note">${t('ingPhoto')}</span></div><p class="credit">${t('mainPhoto')}${credit(ip)}</p>` : `<div class="ph">${ph0(r)}</div>`}</div>
        <div>
          <span class="tag">${esc(t('style')[r.style])}</span>
          <h1 class="d-title" data-testid="d-name">${esc(nm(r))}</h1>
          <div class="facts"><span>${r.time} ${t('min')}</span><span>${t('level')[r.level]}</span></div>
          <div class="serv"><button type="button" data-testid="servings-minus" aria-label="-">−</button><span data-testid="servings-value">${s} ${t('serv')}</span><button type="button" data-testid="servings-plus" aria-label="+">+</button></div>
          <div class="cost" data-testid="d-cost"><b>${t('cost')} ₱${(c * k).toFixed(2)}</b>${t('costNote')(priced, r.main.length)}${unpriced.length ? ' ' + t('unpriced')(unpriced) : ''}</div>
          <p class="credit"><a href="${DA_PDF}" target="_blank" rel="noopener">${t('daLink')}</a></p>
        </div>
      </div>
      <div class="cols">
        <section class="panel"><h2>${t('main')}</h2><ul class="rows">${r.main.map((m) => { const i = iById[m.id]; return `<li><span class="nm"><a href="#/i/${i.id}">${esc(nm(i))}</a><small>${t('market')} ${esc(i.name.tl)}</small></span>${amt(i.id, m.qty, i.unit)}</li>`; }).join('')}</ul></section>
        <section class="panel"><h2>${t('season')}</h2><ul class="rows">${r.season.map((x) => { const p = pById[x.id]; return `<li>${sThumb(p)}<span class="nm">${esc(nm(p))}${p.cn ? `<span class="badge">${t('hard')}</span>` : ''}${p.alt ? `<small>${t('alt')}: ${esc(p.alt[st.lang])}</small>` : ''}</span>${amt(p.id, x.amt, p.unit)}</li>`; }).join('')}</ul></section>
      </div>
      <section class="panel" style="margin-top:24px"><h2>${t('steps')}</h2><ol class="steps">${r.steps.map((x) => `<li data-testid="step">${esc(x[st.lang])}</li>`).join('')}</ol></section>
      <section class="idea"><h2>${t('idea')}</h2><p data-testid="d-idea">${esc(r.idea[st.lang])}</p></section>
    </article>`;
  }

  /* ---------- 食材页 ---------- */
  function renderIng(i) {
    const used = R.filter((r) => r.main.some((m) => m.id === i.id));
    const ph = i.photo;
    return `<article class="fade-in" data-testid="ing-detail" data-id="${i.id}">
      <button type="button" class="back" data-testid="close">‹ ${t('back')}</button>
      <div class="d-hero">
        <div>${ph ? `<div class="ph"><img data-testid="d-photo" fetchpriority="high" src="${ph.file}" alt="${esc(i.name.en)}"></div>
          <p class="credit" data-testid="d-credit">${credit(ph)}</p>`
          : '<div class="ph"></div>'}</div>
        <div>
          <span class="tag">${t('cat')[i.cat]}</span>
          <h1 class="d-title ing-name">${esc(nm(i))}<small>${t('market')} ${esc(i.name.tl)}</small></h1>
          <div class="cost" data-testid="d-price">${i.da ? `<span class="price">₱${i.da.price.toFixed(2)}</span> ${i.unit === 'pc' ? t('perPc') : t('perKg')}<br>${t('priceNote')}` : t('noPrice')}</div>
          <h2 style="font-size:21px;margin:24px 0 6px">${t('tip')}</h2>
          <p style="margin:0">${esc(i.tip[st.lang])}</p>
        </div>
      </div>
      <section class="panel"><h2>${t('usedIn')}</h2><ul class="used">${used.map((r) => `<li><a data-testid="ing-recipe" data-id="${r.id}" href="#/r/${r.id}">${esc(nm(r))}</a></li>`).join('')}</ul></section>
    </article>`;
  }

  /* ---------- 照片来源 ---------- */
  function renderCredits() {
    const sec = (title, list) => `<section class="panel" style="margin-top:24px"><h2>${title}</h2><ul class="credits">${list.filter((x) => x.photo).map((x) =>
      `<li><img src="${x.photo.file}" alt="" loading="lazy" width="56" height="56"><span><b>${esc(nm(x))}</b><br>${esc(x.photo.author)} · ${esc(x.photo.license)} · <a href="${commonsUrl(x.photo)}" target="_blank" rel="noopener">Wikimedia Commons</a></span></li>`).join('')}</ul></section>`;
    return `<article class="fade-in" id="credits-page">
      <button type="button" class="back" data-testid="close">‹ ${t('back')}</button>
      <h1 class="d-title">${t('credits')}</h1><p class="sub">${t('creditsSub')}</p>
      ${sec(t('secDish'), R)}${sec(t('secSeason'), P)}${sec(t('secIng'), I)}
    </article>`;
  }

  /* ---------- 路由 ---------- */
  let current = 'home';
  // 食材页的大图先在后台载好再整页换上，免得先出空框再跳一下；网慢时最多等 2.5 秒
  const loaded = new Set();
  function whenPhoto(src, cb) {
    if (loaded.has(src)) return cb();
    const im = new Image(); let done = false;
    const fin = (ok) => { if (done) return; done = true; if (ok) loaded.add(src); cb(); };
    im.onload = () => fin(true); im.onerror = () => fin(false); setTimeout(() => fin(false), 2500);
    im.src = src;
  }
  function route() {
    const hash = location.hash;
    const m = hash.match(/^#\/(r|i)\/([a-z0-9-]+)$/);
    const view = $('#view'); const home = $('#home');
    const o = m && (m[1] === 'r' ? rById[m[2]] : iById[m[2]]);
    if (hash === '#/credits') {
      if (current === 'home') st.homeY = window.scrollY;
      view.innerHTML = renderCredits(); view.hidden = false; home.hidden = true; current = hash;
      window.scrollTo({ top: 0, behavior: 'instant' });
      return;
    }
    if (o) {
      const show = () => {
        if (location.hash !== hash) return;
        if (current === 'home') st.homeY = window.scrollY;
        view.innerHTML = m[1] === 'r' ? renderRecipe(o) : renderIng(o);
        view.hidden = false; home.hidden = true; current = hash;
        window.scrollTo({ top: 0, behavior: 'instant' });
      };
      if (m[1] === 'i' && o.photo) whenPhoto(o.photo.file, show); else show();
      return;
    }
    const wasDetail = current !== 'home';
    view.hidden = true; view.innerHTML = ''; home.hidden = false; current = 'home';
    if (wasDetail) window.scrollTo({ top: st.homeY, behavior: 'instant' });
  }
  function rerenderView() { if (current !== 'home') { const y = window.scrollY; current = 'home'; route(); window.scrollTo({ top: y, behavior: 'instant' }); } }

  /* ---------- 交互 ---------- */
  document.addEventListener('click', (e) => {
    const go = e.target.closest('[data-goto]');
    if (go) {
      e.preventDefault();
      if (location.hash !== '#/' && location.hash !== '') location.hash = '#/';
      requestAnimationFrame(() => document.getElementById(go.dataset.goto).scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }));
      return;
    }
    const b = e.target.closest('[data-testid]'); if (!b) return;
    const id = b.dataset.id;
    switch (b.dataset.testid) {
      case 'ing-chip': st.sel.has(id) ? st.sel.delete(id) : st.sel.add(id); b.setAttribute('aria-pressed', String(st.sel.has(id))); filter(); break;
      case 'pantry-item': st.off.has(id) ? st.off.delete(id) : st.off.add(id); b.setAttribute('aria-pressed', String(!st.off.has(id))); store('wok.off', JSON.stringify([...st.off])); filter(); break;
      case 'only-mine': st.only = !st.only; store('wok.only', st.only ? '1' : '0'); b.setAttribute('aria-pressed', String(st.only)); filter(); break;
      case 'clear': st.sel.clear(); st.q = ''; $('#search').value = ''; document.querySelectorAll('[data-testid=ing-chip]').forEach((c) => c.setAttribute('aria-pressed', 'false')); filter(); break;
      case 'recipe-card': location.hash = '#/r/' + id; break;
      case 'close': location.hash = '#/'; break;
      case 'lang': st.lang = st.lang === 'zh' ? 'en' : 'zh'; store('wok.lang', st.lang); applyChrome(); renderHome(); rerenderView(); break;
      case 'theme': st.theme = st.theme === 'light' ? 'dark' : 'light'; store('wok.theme', st.theme); applyChrome(); break;
      case 'servings-plus': case 'servings-minus': {
        const r = rById[current.split('/')[2]]; if (!r) break;
        st.serv[r.id] = Math.max(1, Math.min(12, (st.serv[r.id] || r.servings) + (b.dataset.testid === 'servings-plus' ? 1 : -1)));
        rerenderView(); break;
      }
      default: break;
    }
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && current !== 'home') location.hash = '#/';
    if (e.key === 'Enter' && e.target.matches && e.target.matches('[data-testid=recipe-card]')) location.hash = '#/r/' + e.target.dataset.id;
  });
  $('#search').addEventListener('input', (e) => { st.q = e.target.value; filter(); });
  window.addEventListener('hashchange', route);

  /* ---------- 视差 ---------- */
  const layers = [...document.querySelectorAll('[data-parallax]')];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  let ticking = false;
  const paint = () => {
    ticking = false;
    if (reduce.matches || current !== 'home') { layers.forEach((l) => { l.style.transform = ''; }); return; }
    const y = window.scrollY;
    layers.forEach((l) => { l.style.transform = `translate3d(0, ${(y * +l.dataset.parallax).toFixed(1)}px, 0)`; });
  };
  window.addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(paint); } }, { passive: true });
  reduce.addEventListener('change', paint);

  applyChrome(); renderHome(); route(); paint();
  window.__wok = { ready: true };
})();
