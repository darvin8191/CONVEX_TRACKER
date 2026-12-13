// The app's offline copy (service worker) is never installed half-updated: right after an upload GitHub can serve the
// new sw.js while an old index.html is still on its way. Such a version must not install (the old one keeps working);
// once the matching page is there, it installs and the "UPDATE" banner shows. Run: node test/e2e-sw.js
const http = require('http');
const fs = require('fs');
const path = require('path');
const assert = require('assert');
const { chromium } = require('playwright');

const DIST = path.join(__dirname, '..', 'dist');
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.json': 'application/json', '.png': 'image/png' };
let pass = 0;
const ok = (name, cond, extra) => {
  assert.ok(cond, name + (extra !== undefined ? ' — ' + JSON.stringify(extra) : ''));
  pass++;
  console.log('  ok  ' + name);
};

(async () => {
  const A = /convex-tracker-[0-9a-f]{10}/.exec(fs.readFileSync(path.join(DIST, 'sw.js'), 'utf8'))[0];
  const B = 'convex-tracker-bbbbbbbbbb';
  let swVer = A,
    pageVer = A;
  const server = http
    .createServer((req, res) => {
      let p = decodeURIComponent(req.url.split('?')[0]).slice('/CONVEX_TRACKER'.length);
      if (p.endsWith('/')) p += 'index.html';
      const f = path.join(DIST, p);
      if (!fs.existsSync(f)) return res.writeHead(404).end('no');
      let body = fs.readFileSync(f);
      if (p === '/sw.js') body = Buffer.from(body.toString('utf8').split(A).join(swVer));
      if (p === '/index.html') body = Buffer.from(body.toString('utf8').split(A).join(pageVer));
      res.writeHead(200, { 'Content-Type': MIME[path.extname(f)] || 'application/octet-stream', 'Cache-Control': 'max-age=600' }).end(body);
    })
    .listen(8087);
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ viewport: { width: 360, height: 780 } });
  const a = await ctx.newPage();
  const errors = [];
  a.on('pageerror', (e) => errors.push(e.message));
  await a.goto('http://localhost:8087/CONVEX_TRACKER/');
  await a.waitForFunction(() => typeof S !== 'undefined' && S.loaded);
  await a.evaluate(() => navigator.serviceWorker.ready);
  await a.reload(); // a service worker takes over from the next page load
  await a.waitForFunction(() => typeof S !== 'undefined' && S.loaded);
  await a.waitForFunction(() => navigator.serviceWorker.controller !== null, null, { timeout: 15000 });
  ok('version A installed and in control', (await a.evaluate(() => caches.keys())).join() === A);

  // the new sw.js is out, the page is still the old one
  swVer = B;
  const half = await a.evaluate(async () => {
    const reg = await navigator.serviceWorker.getRegistration();
    await reg.update().catch(() => {});
    await new Promise((r) => setTimeout(r, 2500));
    return { waiting: !!reg.waiting, banner: !!document.getElementById('upd'), caches: await caches.keys() };
  });
  ok('half-updated server: the new version is not installed, no banner, the old copy stays', !half.waiting && !half.banner && half.caches.join() === A, half);
  await a.reload();
  await a.waitForFunction(() => typeof S !== 'undefined' && S.loaded);
  ok('…and the app still opens as version A', (await a.evaluate(() => BUILD)) === A);

  // the matching page arrives: the next check installs it and offers UPDATE
  pageVer = B;
  const full = await a.evaluate(async () => {
    const reg = await navigator.serviceWorker.getRegistration();
    await reg.update().catch(() => {});
    for (let i = 0; i < 30 && !document.getElementById('upd'); i++) await new Promise((r) => setTimeout(r, 200));
    return { waiting: !!reg.waiting, banner: !!document.getElementById('upd') };
  });
  ok('whole version on the server: installed and "UPDATE" offered', full.waiting && full.banner, full);
  await a.click('#upd button');
  await a.waitForFunction((b) => typeof BUILD !== 'undefined' && BUILD === b, B, { timeout: 15000 });
  ok('after UPDATE the page is version B and only B is kept offline', (await a.evaluate(() => caches.keys())).join() === B);
  ok('no script errors', errors.length === 0, errors);
  console.log('\n' + pass + ' offline-update checks passed');
  await browser.close();
  server.close();
})().catch((e) => {
  console.error('\nFAILED:', e.message);
  process.exit(1);
});
