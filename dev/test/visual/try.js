'use strict';
// Open the app with the lifecycle TEST site loaded and run a snippet in it (a developer's helper):
//   node test/visual/try.js "<js that returns something>" [picture.png]      VP=1366x768 DSF=1 for a laptop
const http = require('http'), fs = require('fs'), path = require('path');
const { chromium } = require('playwright');
const PWA = path.resolve(__dirname, '..', '..'), DIST = path.join(PWA, 'dist');
const A = JSON.parse(fs.readFileSync(path.join(PWA, 'test', 'life', 'actuals.json'), 'utf8'));
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.json': 'application/json', '.png': 'image/png', '.woff2': 'font/woff2' };
const srv = http.createServer((req, res) => {
  let p = decodeURIComponent(req.url.split('?')[0]).replace('/CONVEX_TRACKER', '');
  if (p.endsWith('/')) p += 'index.html';
  const f = path.join(DIST, p);
  if (!f.startsWith(DIST) || !fs.existsSync(f)) return res.writeHead(404).end();
  res.writeHead(200, { 'Content-Type': MIME[path.extname(f)] || 'application/octet-stream' }).end(fs.readFileSync(f));
}).listen(8196);
(async () => {
  const browser = await chromium.launch();
  const vp = (process.env.VP || '390x844').split('x').map(Number);
  const ctx = await browser.newContext({ viewport: { width: vp[0], height: vp[1] }, deviceScaleFactor: Number(process.env.DSF || 2), timezoneId: 'Asia/Kolkata', locale: 'en-IN' });
  const page = await ctx.newPage();
  page.on('pageerror', (e) => console.log('PAGEERROR', e.message));
  await page.clock.install({ time: require('./now')(A) });
  await page.goto('http://localhost:8196/CONVEX_TRACKER/');
  await page.waitForFunction(() => typeof S !== 'undefined' && S.loaded);
  const recs = A.store.filter((r) => r.t !== 'pbal');
  for (let i = 0; i < recs.length; i += 400) await page.evaluate((rs) => { for (const r of rs) putLocal(r, { silent: true, u: r.u }); }, recs.slice(i, i + 400));
  await page.evaluate(() => document.fonts.ready);
  await page.evaluate((s) => { UI.site = s; render(); }, A.site);
  const out = await page.evaluate(process.argv[2]);
  console.log(typeof out === 'string' ? out : JSON.stringify(out, null, 1));
  if (process.argv[3]) await page.screenshot({ path: process.argv[3] });
  await browser.close(); srv.close();
})();
