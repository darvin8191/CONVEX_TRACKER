// Is the frame of the app set out by measure? On three screen sizes: the logo's stem line, the strip under it, the
// cards and the lists share the left gutter; the date's and the clock's last ink, the strip and the cards share the
// right one; the date stands on CONVEX's baseline and the clock on BUILD's. (In CSS px; 0.5 px is one physical dot or less.)
//   node test/visual/align.js
'use strict';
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
}).listen(8193);
function measure() {
  const r = (sel) => document.querySelector(sel).getBoundingClientRect();
  const logo = r('#brand .blogo'), top = r('#top'), card = r('#vc > .kpis, #vc > .card, #vc > .list, #vc > .datebar');
  const k = logo.width / 838.7;
  const base = (id) => {
    const el = document.getElementById(id);
    const pr = document.createElement('span');
    pr.style.cssText = 'display:inline-block;width:0;height:0;vertical-align:baseline';
    el.appendChild(pr);
    const y = pr.getBoundingClientRect().bottom;
    pr.remove();
    return y;
  };
  const ink = (id, probe) => {
    const el = document.getElementById(id), cs = getComputedStyle(el), b = el.getBoundingClientRect();
    const w = inkWhite(probe || el.textContent, cs.fontWeight + ' ' + cs.fontSize + ' ' + cs.fontFamily, parseFloat(cs.fontSize));
    return b.right - w.r;
  };
  if (innerWidth >= 1000) {
    // laptop: the rail's button and icons stand on the logo's stem line; the strip and the column under it share both edges
    const fab = r('#fab'), ic = r('#tabs a .ti .i');
    return {
      left: { 'logo stem line': logo.left + 9.74 * k, 'rail button': fab.left, 'rail icons': ic.left },
      right: { 'date ink': ink('ck-d'), 'clock ink (M)': ink('ck-t', 'M'), 'window gutter': innerWidth - 24 },
      column: { 'strip left': top.left, 'block left': card.left },
      column2: { 'strip right': top.right, 'block right': card.right },
      base1: { 'CONVEX baseline': logo.top + 120.37 * k, date: base('ck-d') },
      base2: { 'BUILD baseline': logo.top + 206.37 * k, clock: base('ck-t') },
      text: document.getElementById('ck-d').textContent + ' · ' + document.getElementById('ck-t').textContent,
    };
  }
  return {
    left: { 'logo stem line': logo.left + 9.74 * k, strip: top.left, 'first block': card.left },
    right: { 'date ink': ink('ck-d'), 'clock ink (M)': ink('ck-t', 'M'), strip: top.right, 'first block': card.right },
    base1: { 'CONVEX baseline': logo.top + 120.37 * k, date: base('ck-d') },
    base2: { 'BUILD baseline': logo.top + 206.37 * k, clock: base('ck-t') },
    text: document.getElementById('ck-d').textContent + ' · ' + document.getElementById('ck-t').textContent,
  };
}
(async () => {
  const browser = await chromium.launch();
  let bad = 0, n = 0;
  for (const [w, h, dsf] of [[360, 760, 3], [390, 844, 3], [412, 915, 2.625], [768, 1024, 2], [1366, 768, 1]]) {
    const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: dsf, timezoneId: 'Asia/Kolkata', locale: 'en-IN' });
    const page = await ctx.newPage();
    await page.clock.install({ time: new Date('2026-09-30T09:07:05+05:30') }); // the longest date there is: Wednesday, 30 September
    await page.goto('http://localhost:8193/CONVEX_TRACKER/');
    await page.waitForFunction(() => typeof S !== 'undefined' && S.loaded);
    const recs = A.store.filter((r) => r.t !== 'pbal').slice(0, 400);
    await page.evaluate((rs) => { for (const r of rs) putLocal(r, { silent: true, u: r.u }); }, recs);
    await page.evaluate((s) => { UI.site = s; UI.view = 'kharch'; render(); }, A.site);
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(1200); // one tick of the clock after the letters are in
    const m = await page.evaluate(measure);
    const tol = 0.5 / 1 + 0.01;
    const line = [w + 'x' + h + ' @' + dsf, m.text];
    for (const g of Object.keys(m).filter((x) => x !== 'text')) {
      const v = Object.values(m[g]);
      const spread = Math.max(...v) - Math.min(...v);
      n++;
      if (spread > tol) bad++;
      line.push(g + ' ' + Object.entries(m[g]).map(([a, b]) => a + ' ' + b.toFixed(2)).join(' | ') + '  → spread ' + spread.toFixed(2) + (spread > tol ? '  ✗' : ''));
    }
    // the date never runs into the logo
    const gapOk = await page.evaluate(() => document.getElementById('ck-d').getBoundingClientRect().left - document.querySelector('#brand .blogo').getBoundingClientRect().right);
    n++;
    if (gapOk < 6) bad++;
    line.push('room between logo and date ' + gapOk.toFixed(1) + ' px' + (gapOk < 6 ? '  ✗' : ''));
    console.log(line.join('\n   '));
    await ctx.close();
  }
  console.log(n + ' alignment checks, ' + bad + ' out of line');
  await browser.close(); srv.close();
  process.exit(bad ? 1 : 0);
})();
