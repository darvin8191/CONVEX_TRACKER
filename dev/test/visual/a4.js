// A4 papers of every kind, from the lifecycle test's TEST site (run test/life first: it leaves actuals.json).
//   node test/visual/a4.js <out-dir> [name filter]
// For each paper: the system-print PDF (what "Print / PDF સાચવો" saves), the picture-PDF ("PDF મોકલો"), a picture of the
// A4 view on a phone, and the paper's own figures as JSON (checked against the app's by test/visual/a4-check.js).
'use strict';
const http = require('http');
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');
const PWA = path.resolve(__dirname, '..', '..');
const DIST = path.join(PWA, 'dist');
const OUT = path.resolve(process.argv[2] || path.join(__dirname, 'a4-out'));
const ONLY = process.argv[3] ? new RegExp(process.argv[3]) : null;
const A = JSON.parse(fs.readFileSync(path.join(PWA, 'test', 'life', 'actuals.json'), 'utf8'));
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.json': 'application/json', '.png': 'image/png', '.woff2': 'font/woff2' };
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
  .listen(8198);
const SITE = A.site;
const go = (view, ui) => `closeA4(true); closeAllSheets(); location.hash='#${view}'; UI.view='${view}'; Object.assign(UI, ${JSON.stringify(ui || {})}); render();`;
// [name, how to get there, which paper (id) to open]
const DOCS = [
  ['kharch-month', go('kharch', { site: SITE, rym: '2025-06', kt: '', kc: '' }) + `UI.f.range='month'; UI.f.q=''; render();`, 'kharch'],
  ['kharch-mat', go('kharch', { site: SITE, rym: '2025-06', kt: 'mat', kc: '' }) + `UI.f.range='month'; render();`, 'kharch'],
  ['kharch-all', go('kharch', { site: SITE, kt: '', kc: '' }) + `UI.f.range='all'; UI.f.q=''; render();`, 'kharch'],
  ['ledger-vendor', go('party', { party: 'lfV1', pk: '' }), 'ledger'],
  ['ledger-client', go('party', { party: 'lfC1', pk: '' }), 'ledger'],
  ['parties', go('party', { party: '', pk: '' }), 'parties'],
  ['hajri-day', go('hajri', { site: SITE, date: '2025-06-18', hw: '', hg: '', grid: false }), 'day'],
  ['hajri-gang-day', go('hajri', { site: SITE, date: '2025-06-18', hw: 'sent', hg: 'lfGS', grid: false }), 'day'],
  ['grid', go('hajri', { site: SITE, ym: '2025-06', hw: '', hg: '', grid: true }), 'grid'],
  ['gang', go('hajri', { site: SITE, date: '2025-06-18', hw: 'sent', hg: 'lfGS', grid: false }), 'gang'],
  ['report-summary', go('report', { site: SITE, rym: '2025-06', rs: '' }), 'report'],
  ['report-cash', go('report', { site: SITE, rym: '2025-06', rs: 'cash', rpool: 'darvin|bank' }), 'report'],
  ['report-lab', go('report', { site: SITE, rym: '2025-06', rs: 'lab' }), 'report'],
  ['report-mat', go('report', { site: SITE, rym: '2025-06', rs: 'mat' }), 'report'],
  ['report-party', go('report', { site: SITE, rym: '2025-06', rs: 'party' }), 'report'],
  ['labourer', go('hajri', { site: SITE, date: '2025-06-18', hw: '_loose', hg: '', grid: false }) + `document.querySelector('.lab .nm').click();`, 'lab'],
  ['pool', go('report', { site: SITE, rym: '2025-06', rs: 'cash' }) + `document.querySelector('[data-act="pool-open"]').click();`, 'pool'],
];
(async () => {
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, timezoneId: 'Asia/Kolkata', locale: 'en-IN' });
  const page = await ctx.newPage();
  const errs = [];
  page.on('pageerror', (e) => errs.push(e.message));
  page.on('console', (m) => m.type() === 'error' && errs.push('console: ' + m.text()));
  await page.clock.install({ time: NOW });
  await page.goto('http://localhost:8198/CONVEX_TRACKER/');
  await page.waitForFunction(() => typeof S !== 'undefined' && S.loaded);
  const recs = A.store.filter((r) => r.t !== 'pbal');
  for (let i = 0; i < recs.length; i += 400)
    await page.evaluate((rs) => {
      for (const r of rs) putLocal(r, { silent: true, u: r.u });
    }, recs.slice(i, i + 400));
  await page.evaluate(() => document.fonts.ready);
  const report = {};
  for (const [name, js, id] of DOCS) {
    if (ONLY && !ONLY.test(name)) continue;
    try {
      await page.evaluate(js);
      await page.waitForTimeout(150);
      await page.evaluate((k) => openA4(k), id);
      await page.waitForSelector('#prt .pg');
      const info = await page.evaluate(() => ({ id: Prt.doc.id, title: Prt.doc.title, sub: Prt.doc.sub, orient: Prt.doc.orient || 'p', pages: Prt.pages.length, file: a4FileName(), blocks: Prt.doc.blocks }));
      if (info.id !== id) throw new Error('opened ' + info.id + ' instead of ' + id);
      report[name] = info;
      await page.screenshot({ path: path.join(OUT, name + '-view.png') });
      // the system's print → PDF (Chromium's own, the same engine as "Save as PDF" on the phone and the laptop)
      await page.emulateMedia({ media: 'print' });
      await page.pdf({ path: path.join(OUT, name + '.pdf'), preferCSSPageSize: true, printBackground: true });
      await page.emulateMedia({ media: 'screen' });
      // the picture-PDF that "PDF મોકલો" shares (first 3 pages are enough to look at; all pages for small papers)
      if (info.pages <= 6) {
        const b64 = await page.evaluate(async () => {
          const blob = await a4Blob();
          const u = new Uint8Array(await blob.arrayBuffer());
          let s = '';
          for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode.apply(null, u.subarray(i, i + 0x8000));
          return btoa(s);
        });
        fs.writeFileSync(path.join(OUT, name + '-share.pdf'), Buffer.from(b64, 'base64'));
      }
      console.log('ok', name.padEnd(16), info.orient, String(info.pages).padStart(2), 'page(s)', info.file);
    } catch (e) {
      console.log('FAILED', name, e.message.split('\n')[0]);
    }
  }
  fs.writeFileSync(path.join(OUT, 'docs.json'), JSON.stringify(report));
  if (errs.length) console.log('page errors:', errs.slice(0, 8));
  await browser.close();
  srv.close();
})();
