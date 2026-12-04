# 岛厨 Island Wok

用菲律宾菜场买得到的菜，做家里的中国味道。40 种菲律宾菜场常见食材 × 家里带来的中国调料柜 × 60 道家常中国菜：调料精确到克/毫升、用量随份数换算、附做菜思路和按菲律宾农业部（DA）马尼拉菜市场周均价算的参考成本。中英双语，浅色/深色。

线上：https://jyb635050-ai.github.io/island-wok/

## 目录
- `index.html`、`css/site.css`、`js/app.js`：页面（纯原生，无外部依赖）
- `data/*.json`：由 `tools/build_data.py` 从 `tools/src_base.py`、`tools/src_recipes1.py`、`tools/src_recipes2.py` 生成，别手改
- `img/`：Wikimedia Commons 照片（作者与许可在 `data/*.json`、各页和站内「照片来源」页 `#/credits`）；`img/thumb`、`img/card` 由 `tools/make_thumbs.py` 生成；成品菜 `img/dish/`、调料 `img/season/` 由 `tools/photo_extra*.py` 生成
- `tools/accept.mjs`：验收脚本（冻结，SHA256 aacd7bd1047685c477897ee303bb2805a3582c0a3c9d37156371eb00fbb40937）

## 常用命令
```
python tools/build_data.py          # 改了菜谱/食材源文件后重新生成 data/ 并自检
python tools/photo_candidates.py id # 找某食材的 Commons 候选照片（tools/cache/sheet_*.jpg 人工挑）
python tools/photo_finalize.py      # 按 tools/cache/pick.json 下载并压缩
python tools/make_thumbs.py         # 生成小图
python tools/photo_extra.py [id]    # 成品菜/调料照片候选（tools/cache/xsheet_*.jpg 人工挑，写 tools/cache/xpick.json）
python tools/photo_extra_finalize.py # 下载、复核许可、压缩，写 tools/dish_photos.json、season_photos.json
node tools/accept.mjs               # 本地全量验收
node tools/accept.mjs --url https://jyb635050-ai.github.io/island-wok/
node tools/accept.mjs --prove       # 反向验证
node tools/shot.mjs                 # 截图自查到 shots/self/
```

## 数据说明
- 价格：DA Bantay Presyo《Weekly Average Retail Price of Selected Agri-Fishery Commodities in NCR Markets》2026-11-23～29，只算主料；没有官方价的主料不计入并在菜谱页列出。
- 照片：只用 Commons 上 CC BY / CC BY-SA / CC0 / 公有领域的图，人工逐张确认。食材 36 种有图（五花肉、牛腩、尖椒、肉末没找到对得上的）；成品菜 46 道有图，都是别人拍的示意图、页面上写明「非按本菜谱实拍」，其余 14 道显示主料照片并标「主料照片」；调料 24 种有图（甜面酱、蒸鱼豉油没找到）。
