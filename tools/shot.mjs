// 截图自查：node tools/shot.mjs [基础URL]；不给 URL 就起本地服务器。输出到 shots/self/
import { createRequire } from 'node:module';
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const require = createRequire('C:/Users/73405/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright/package.json');
const { chromium } = require('playwright');
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT = path.join(ROOT, 'shots', 'self'); fs.mkdirSync(OUT, { recursive: true });
let base = process.argv[2]; let srv;
if (!base) {
  srv = http.createServer((q, s) => { let u = decodeURIComponent(q.url.split('?')[0]).replace(/^\/island-wok\//, '') || 'index.html'; const f = path.join(ROOT, u); if (!fs.existsSync(f) || fs.statSync(f).isDirectory()) { s.writeHead(404); return s.end(); } s.end(fs.readFileSync(f)); }).listen(0);
  await new Promise((r) => setTimeout(r, 100)); base = `http://127.0.0.1:${srv.address().port}/island-wok/`;
}
const b = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe' });
for (const [w, h] of [[1440, 900], [390, 844]]) for (const theme of ['light', 'dark']) {
  const ctx = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1 });
  await ctx.addInitScript((t) => localStorage.setItem('wok.theme', t), theme);
  const p = await ctx.newPage();
  for (const [name, hash, y] of [['home', '#/', 0], ['pick', '#/', 'cook'], ['grid', '#/', 'recipes'], ['recipe', '#/r/mapo-tofu', 0], ['ing', '#/i/kangkong', 0]]) {
    await p.goto(base + hash); await p.waitForFunction(() => window.__wok?.ready);
    if (typeof y === 'string') await p.evaluate((id) => document.getElementById(id).scrollIntoView(), y);
    await p.waitForTimeout(700);
    await p.screenshot({ path: path.join(OUT, `${w}-${theme}-${name}.png`) });
  }
  await ctx.close();
}
await b.close(); srv?.close(); console.log('shots in', OUT);
