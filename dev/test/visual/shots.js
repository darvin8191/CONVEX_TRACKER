// Pictures of every main screen with the lifecycle test's TEST site loaded (run test/life first: it leaves actuals.json).
//   node test/visual/shots.js <out-dir> [phone|small|laptop|all] [name filter, e.g. '^(01|06)']
// "Before" pictures of another built version (a clone's root holds the live one):
//   DIST=<its folder> PLAIN=1 node test/visual/shots.js <out-dir> phone '^(01|06)'
'use strict';
const http = require('http');
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');
const PWA = path.resolve(__dirname, '..', '..');
const DIST = process.env.DIST ? path.resolve(process.env.DIST) : path.join(PWA, 'dist');
const OUT = path.resolve(process.argv[2] || path.join(__dirname, 'out'));
const WHAT = process.argv[3] || 'all';
const ONLY = process.argv[4] ? new RegExp(process.argv[4]) : null; // e.g. '^(01|06)'
const A = JSON.parse(fs.readFileSync(path.join(PWA, 'test', 'life', 'actuals.json'), 'utf8'));
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.json': 'application/json', '.png': 'image/png', '.woff2': 'font/woff2', '.svg': 'image/svg+xml' };
const NOW = require('./now')(A);
fs.mkdirSync(OUT, { recursive: true });
const srv = http
  .createServer((req, res) => {
    let p = decodeURIComponent(req.url.split('?')[0]).replace('/CONVEX_TRACKER', '');
    if (p.endsWith('/')) p += 'index.html';
    const f = path.join(DIST, p);
    if (!f.startsWith(DIST) || !fs.existsSync(f)) return res.writeHead(404).end();
    res.writeHead(200, { 'Content-Type': MIME[path.extname(f)] || 'application/octet-stream' }).end(fs.readFileSync(f));
  })
  .listen(8199);
const SITE = A.site,
  PS = A.PS;
// each shot: [name, setup(page) -> may open sheets]
const go = (view, ui) => `if (typeof closeA4 === 'function') closeA4(true); closeAllSheets(); location.hash='#${view}'; UI.view='${view}'; Object.assign(UI, ${JSON.stringify(ui || {})}); render();`;
const SHOTS = [
  ['01-hajri-day', go('hajri', { site: SITE, date: '2025-06-18', hw: '', hg: '', grid: false })],
  ['02-gang-names', go('hajri', { site: SITE, date: '2025-06-18', hw: 'sent', hg: 'lfGS', grid: false })],
  ['03-gang-count', go('hajri', { site: SITE, date: '2025-06-18', hw: 'bhar', hg: 'lfGB', grid: false }) + `(function(){const a=[...S.rec.values()].filter(r=>r.t==='att'&&r.g==='lfGB'&&!r.x).map(r=>r.d).sort(); UI.date=a[5]; render();})()`],
  ['04-loose', go('hajri', { site: SITE, date: '2025-06-18', hw: '_loose', hg: '', grid: false })],
  ['05-grid', go('hajri', { site: SITE, ym: '2025-06', hw: '', hg: '', grid: true })],
  ['06-kharch', go('kharch', { site: SITE, rym: '2025-06', kt: '', kc: '' }) + `UI.f.range='month'; UI.f.q=''; render();`],
  ['07-kharch-mat', go('kharch', { site: SITE, rym: '2025-06', kt: 'mat', kc: '' }) + `UI.f.range='month'; render();`],
  ['08-party', go('party', { party: '', pk: '' })],
  ['09-ledger-vendor', go('party', { party: 'lfV1', pk: '' })],
  ['10-ledger-client', go('party', { party: 'lfC1', pk: '' })],
  ['11-report', go('report', { site: SITE, rym: '2025-06', rs: '' })],
  ['12-report-cash', go('report', { site: SITE, rym: '2025-06', rs: 'cash', rpool: 'darvin|bank' })],
  ['13-report-lab', go('report', { site: SITE, rym: '2025-06', rs: 'lab' })],
  ['14-report-mat', go('report', { site: SITE, rym: '2025-06', rs: 'mat' })],
  ['15-report-party', go('report', { site: SITE, rym: '2025-06', rs: 'party' })],
  ['16-report-ra', go('report', { site: SITE, rym: '2025-06', rs: 'ra' })],
  ['17-picker', go('kharch', { site: SITE, rym: '2025-06', kt: '', kc: '' }) + `document.querySelector('#fab').click();`],
  ['18-form-exp', go('kharch', { site: SITE }) + `sheetTx({t:'exp'});`],
  ['19-form-steel', go('kharch', { site: SITE }) + `sheetTx(null, ${JSON.stringify(A.ids.steel4)});`],
  ['20-form-ra', go('kharch', { site: SITE }) + `sheetTx(null, ${JSON.stringify(A.ids['ra_RA-1'])});`],
  ['21-form-gang', go('hajri', { site: SITE, date: '2025-06-18', hw: 'sent', hg: 'lfGS', grid: false }) + `document.querySelector('[data-act="gang-edit"]').click();`],
  ['22-settings', go('kharch', { site: SITE }) + `document.querySelector('[data-act="settings"]').click();`],
  ['23-sites', go('kharch', { site: SITE }) + `document.querySelector('[data-act="sites"]').click();`],
  ['25-cloud', go('kharch', { site: SITE }) + `document.querySelector('#badge').click();`],
  ['26-a4-view', go('party', { party: 'lfV1', pk: '' }) + `openA4('ledger');`],
  ['27-a4-grid', go('hajri', { site: SITE, ym: '2025-06', hw: '', hg: '', grid: true }) + `openA4('grid');`],
  ['28-pending', go('kharch', { site: SITE, rym: '2025-06', kt: '', kc: '' }) + `closeA4(true); Sync.dirty.add('x1'); Sync.dirty.add('x2'); Sync.dirty.add('x3'); Sync.state='pending'; Sync.lastOk=Date.now()-26*3600000; renderBadge();`],
  ['29-offline', go('party', { party: '', pk: '' }) + `Sync.state='offline'; renderBadge();`],
  ['30-pool', go('report', { site: SITE, rym: '2025-06', rs: 'cash' }) + `Sync.dirty.clear(); Sync.state='ok'; Sync.lastOk=Date.now()-65000; renderBadge(); document.querySelector('[data-act="pool-open"]').click();`],
  ['24-labourer', go('hajri', { site: SITE, date: '2025-06-18', hw: '_loose', hg: '', grid: false }) + `(document.querySelector('[data-act="lab-open"]')||document.querySelector('.lab .nm')).click();`],
];
(async () => {
  const browser = await chromium.launch();
  const run = async (tag, viewport, dsf, list) => {
    const ctx = await browser.newContext({ viewport, deviceScaleFactor: dsf, timezoneId: 'Asia/Kolkata', locale: 'en-IN' });
    const page = await ctx.newPage();
    const errs = [];
    page.on('pageerror', (e) => errs.push(e.message));
    await page.clock.install({ time: NOW });
    await page.goto('http://localhost:8199/CONVEX_TRACKER/');
    await page.waitForFunction(() => typeof S !== 'undefined' && S.loaded);
    const recs = A.store.filter((r) => r.t !== 'pbal');
    for (let i = 0; i < recs.length; i += 400) {
      await page.evaluate((rs) => {
        for (const r of rs) putLocal(r, { silent: true, u: r.u });
      }, recs.slice(i, i + 400));
    }
    await page.evaluate(() => document.fonts && document.fonts.ready);
    // as on Darvin's phone: joined to the Sheet, last synced a minute ago (no server here, so sync itself is switched off).
    // PLAIN=1 leaves the app as it starts, not joined: an older version knows neither SHEET_VER nor a last-sync time.
    if (!process.env.PLAIN) await page.evaluate(() => {
      Sync.run = async () => false;
      Sync.schedule = () => {};
      S.meta.cfg = { url: 'https://script.google.com/macros/s/x/exec', key: 'k'.repeat(24) };
      S.meta.bv = SHEET_VER;
      Sync.dirty.clear();
      Sync.state = 'ok';
      Sync.lastOk = Date.now() - 65000;
      renderBadge();
    });
    for (const [name, js] of list) {
      if (ONLY && !ONLY.test(name)) continue;
      try {
        await page.evaluate(js);
        await page.waitForTimeout(250);
        await page.screenshot({ path: path.join(OUT, tag + '-' + name + '.png') });
      } catch (e) {
        console.log('shot failed', tag, name, e.message.split('\n')[0]);
      }
    }
    if (errs.length) console.log(tag, 'page errors:', errs.slice(0, 5));
    await ctx.close();
  };
  if (WHAT === 'all' || WHAT === 'phone') await run('p', { width: 390, height: 844 }, 2, SHOTS);
  if (WHAT === 'all' || WHAT === 'small') await run('s', { width: 360, height: 760 }, 2, SHOTS.filter((s) => /^(01|02|05|06|09|11|18|26)/.test(s[0])));
  if (WHAT === 'all' || WHAT === 'laptop') await run('l', { width: 1366, height: 768 }, 1, SHOTS.filter((s) => /^(01|02|05|06|09|11|12|13|17|18|26)/.test(s[0])));
  await browser.close();
  srv.close();
  console.log('shots in', OUT);
})();
