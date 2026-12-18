// Things a person cannot see because they are cut: a row of action chips that runs off the screen (its scrollbar is
// hidden, so nothing says there is more), and a figure ending in "…" because it is a fraction of a pixel too wide
// (scrollWidth is a whole number, so fit.js does not see it). Every state of fit.js, on 360 / 390 / 412 px.
//   node test/visual/clip.js            (run test/life first: it leaves actuals.json)
'use strict';
const http = require('http');
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');
const PWA = path.resolve(__dirname, '..', '..');
const DIST = process.env.DIST ? path.resolve(process.env.DIST) : path.join(PWA, 'dist');
const A = JSON.parse(fs.readFileSync(path.join(PWA, 'test/life/actuals.json'), 'utf8'));
const NOW = require('./now')(A);
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.json': 'application/json', '.png': 'image/png', '.woff2': 'font/woff2' };
const src = fs.readFileSync(path.join(__dirname, 'fit.js'), 'utf8');
// the states of fit.js, word for word
const STATES = new Function('A', 'NOW', src.slice(src.indexOf('const SITE = A.site;'), src.indexOf('];', src.indexOf('const STATES = [')) + 2) + '\nreturn STATES;')(A, NOW);
const srv = http
  .createServer((req, res) => {
    let p = decodeURIComponent(req.url.split('?')[0]).replace('/CONVEX_TRACKER', '');
    if (p.endsWith('/')) p += 'index.html';
    const f = path.join(DIST, p);
    if (!f.startsWith(DIST) || !fs.existsSync(f)) return res.writeHead(404).end();
    res.writeHead(200, { 'Content-Type': MIME[path.extname(f)] || 'application/octet-stream' }).end(fs.readFileSync(f));
  })
  .listen(8293);
const probe = () => {
  const top = [...document.querySelectorAll('.ov')].pop();
  const root = top || document.querySelector('#vc');
  const out = { chips: [], figs: [] };
  for (const el of root.querySelectorAll('.chips:not(.tabs1):not(.tabs2)')) {
    if (el.closest('[hidden]') || getComputedStyle(el).display === 'none') continue;
    if (el.scrollWidth > el.clientWidth + 1) {
      const cut = [...el.children].filter((c) => c.getBoundingClientRect().right > el.getBoundingClientRect().right + 1).map((c) => c.textContent.trim().slice(0, 24));
      out.chips.push((el.className || '') + (el.id ? '#' + el.id : '') + ' [' + cut.join(' / ') + ']');
    }
  }
  const rg = document.createRange();
  for (const el of root.querySelectorAll('*')) {
    if (!el.firstChild) continue;
    const cs = getComputedStyle(el);
    if (cs.textOverflow !== 'ellipsis' || cs.display === 'none') continue;
    const b = el.getBoundingClientRect();
    if (!b.width) continue;
    rg.selectNodeContents(el);
    const over = rg.getBoundingClientRect().width - (b.width - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight));
    // a figure: an amount, a count, a KPI (a line of details may end in "…" by design: the entry opens on a tap)
    const fig = el.matches('.amt, .amt *, .kpi .v, .num, td.r, .badge, .chip') || /^[₹−+\-]?\s?[₹\d][\d,.]*( \/ [₹\d][\d,.]*)?$/.test(el.textContent.trim());
    if (over > 0.05 && fig) out.figs.push(el.className + ': ' + el.textContent.trim().slice(0, 30) + ' +' + over.toFixed(2));
  }
  return out;
};
(async () => {
  const browser = await chromium.launch();
  let bad = 0;
  for (const W of [360, 390, 412]) {
    const ctx = await browser.newContext({ viewport: { width: W, height: 800 }, deviceScaleFactor: 2, timezoneId: 'Asia/Kolkata', locale: 'en-IN', serviceWorkers: 'block' });
    const page = await ctx.newPage();
    await page.clock.install({ time: NOW });
    await page.goto('http://localhost:8293/CONVEX_TRACKER/');
    await page.waitForFunction(() => typeof S !== 'undefined' && S.loaded);
    const recs = A.store.filter((r) => r.t !== 'pbal');
    for (let i = 0; i < recs.length; i += 400) await page.evaluate((rs) => rs.forEach((r) => putLocal(r, { silent: true, u: r.u })), recs.slice(i, i + 400));
    await page.evaluate(() => document.fonts.ready);
    for (const [name, js] of STATES) {
      try {
        await page.evaluate(js);
        await page.waitForTimeout(120);
        const r = await page.evaluate(probe);
        if (r.chips.length || r.figs.length) {
          bad++;
          console.log(W, name.padEnd(24), r.chips.length ? 'CHIPS CUT: ' + r.chips.join(' ; ') : '', r.figs.length ? 'FIGURES "…": ' + r.figs.join(' ; ') : '');
        }
      } catch (e) {
        console.log(W, name, 'FAILED', e.message.split('\n')[0]);
      }
    }
    await ctx.close();
  }
  console.log(bad ? bad + ' state-widths with something cut' : 'nothing cut');
  await browser.close();
  srv.close();
})();
