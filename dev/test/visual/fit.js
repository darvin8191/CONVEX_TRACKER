// Every screen and form of the lifecycle TEST site on three phone widths (run test/life first: it leaves actuals.json).
//   node test/visual/fit.js [folder of the live version]      (in a clone: the repo root, before to_root.py replaces it)
// By itself this build must hold: no page slides sideways; from 390px up every report table shows all its columns;
// boxes that share a row stand on one line, boxes of one kind in a row are one height, and a form's fields stand clear
// of each other.
// Against the other version it must not be worse anywhere: a table that needs more sideways scrolling, something off
// the screen, more labels cut short, a row of boxes out of line.
// (v1.3.0 was first built with a first-column width that pushed the balance column of four report tables off a 390px
// screen. Every figure was right, so no other test saw it.) ALL=1 lists every state with anything to show, W=360,390 the widths,
// DIST=<folder> another build to test in place of dist/.
'use strict';
const http = require('http');
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');
const PWA = path.resolve(__dirname, '..', '..');
const BASE = process.argv[2] ? path.resolve(process.argv[2]) : '';
if (BASE && !fs.existsSync(path.join(BASE, 'index.html'))) {
  console.error('the folder of the version to compare with must hold its index.html');
  process.exit(2);
}
const A = JSON.parse(fs.readFileSync(path.join(PWA, 'test/life/actuals.json'), 'utf8'));
const NOW = require('./now')(A);
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.json': 'application/json', '.png': 'image/png', '.woff2': 'font/woff2', '.css': 'text/css' };
const serve = (dir, port) =>
  http
    .createServer((req, res) => {
      let p = decodeURIComponent(req.url.split('?')[0]).replace('/CONVEX_TRACKER', '');
      if (p.endsWith('/')) p += 'index.html';
      const f = path.join(dir, p);
      if (!f.startsWith(dir) || !fs.existsSync(f)) return res.writeHead(404).end();
      res.writeHead(200, { 'Content-Type': MIME[path.extname(f)] || 'application/octet-stream' }).end(fs.readFileSync(f));
    })
    .listen(port);
const SITE = A.site;
const go = (view, ui) => `if (typeof closeA4 === 'function') closeA4(true); closeAllSheets(); location.hash='#${view}'; UI.view='${view}'; Object.assign(UI, ${JSON.stringify(ui || {})}); render();`;
const K = go('kharch', { site: SITE, rym: '2025-06', kt: '', kc: '' }) + `UI.f.range='month'; UI.f.q=''; render();`;
const H = go('hajri', { site: SITE, date: '2025-06-18', hw: '', hg: '', grid: false });
const LOOSE = `[...S.rec.values()].find(r=>r.t==='lab'&&!r.g&&!r.x&&r.act!==0).id`;
const GLAB = `[...S.rec.values()].find(r=>r.t==='lab'&&r.g==='lfGS'&&!r.x).id`;
const STATES = [
  ['hajri-day', H],
  ['hajri-gang-names', go('hajri', { site: SITE, date: '2025-06-18', hw: 'sent', hg: 'lfGS', grid: false })],
  ['hajri-gang-count', go('hajri', { site: SITE, date: '2025-05-31', hw: 'bhar', hg: 'lfGB', grid: false })],
  ['hajri-loose', go('hajri', { site: SITE, date: '2025-06-18', hw: '_loose', hg: '', grid: false })],
  ['hajri-grid', go('hajri', { site: SITE, ym: '2025-06', hw: '', hg: '', grid: true })],
  ['kharch', K],
  // loans with "બધી sites": from v1.5.0 a site has no ઉછીના tab (it would show every entry of the site instead)
  ...['exp', 'mat', 'lab', 'pay', 'inc', 'loan', 'xfer', 'dep'].map((kt) => ['kharch-' + kt, go('kharch', { site: kt === 'loan' ? '' : SITE, rym: '2025-06', kt, kc: '' }) + `UI.f.range='all'; render();`]),
  ['kharch-all-sites', go('kharch', { site: '', rym: '2025-06', kt: '', kc: '' }) + `UI.f.range='month'; render();`],
  ['party', go('party', { party: '', pk: '' })],
  ...['shop', 'muk', 'client', 'lend'].map((pk) => ['party-' + pk, go('party', { party: '', pk })]),
  ['ledger-vendor', go('party', { party: 'lfV1', pk: '' })],
  // v1.5.0: what is to be paid / what has no bill yet, a lender's account, a supplier's bill and interest paid
  ['party-due', go('party', { party: '', pk: 'due' })],
  ['ledger-lender', go('party', { party: 'lfL1', pk: '' })],
  ['ledger-client', go('party', { party: 'lfC1', pk: '' })],
  ...['', 'cash', 'lab', 'mat', 'party', 'ra'].map((rs) => ['report-' + (rs || 'sum'), go('report', { site: SITE, rym: '2025-06', rs, rpool: 'darvin|bank' })]),
  ...['', 'cash', 'lab', 'mat', 'party', 'ra'].map((rs) => ['report-allsites-' + (rs || 'sum'), go('report', { site: '', rym: '2026-01', rs, rpool: 'darvin|cash' })]),
  ['sh-new', K + `sheetNew();`],
  ...['exp', 'inc', 'upad', 'bill', 'pay', 'lin', 'lrep', 'lout', 'settle', 'mapa', 'xfer', 'dep', 'depr'].map((t) => ['sh-tx-' + t, K + `sheetTx({t:'${t}'});`]),
  ['sh-tx-edit-steel', K + `sheetTx(null, ${JSON.stringify(A.ids.steel4)});`],
  ['sh-tx-interest', K + `sheetTx({ t: 'exp', c: 'int', pt: 'lfL1' });`],
  ['sh-billin', K + `typeof sheetBillIn === 'function' && sheetBillIn('lfV1');`],
  ['sh-tx-edit-ra', K + `sheetTx(null, ${JSON.stringify(A.ids['ra_RA-1'])});`],
  ['sh-sites', K + `sheetSites();`],
  ['sh-site-edit', K + `sheetSite(${JSON.stringify(SITE)});`],
  ['sh-site-new', K + `sheetSite();`],
  ['sh-lab-edit', H + `sheetLab(${LOOSE});`],
  ['sh-lab-new', H + `sheetLab();`],
  ['sh-lab-detail', H + `sheetLabDetail(${LOOSE});`],
  ['sh-lab-detail-gang', H + `sheetLabDetail(${GLAB});`],
  ['sh-gang-edit', H + `sheetGang('lfGS');`],
  ['sh-gang-new', H + `sheetGang();`],
  ['sh-gang-count-edit', H + `sheetGang('lfGB');`],
  ['sh-ot', H + `sheetOt(${GLAB});`],
  // v1.6.3: how overtime counts
  ['sh-ot-other', H + `sheetOt(${GLAB}); { const b = document.querySelector('#sheets .ov:last-child [data-otx="o"]'); if (b) { document.querySelector('#ot-h').value = '7.25'; b.click(); document.querySelector('#ot-x').value = '2.25'; document.querySelector('#ot-x').dispatchEvent(new Event('input')); } }`],
  ['sh-ot-heads', H + `sheetGangNum('lfGB', 'kar', true); { const b = document.querySelector('#sheets .ov:last-child [data-otx="2"]'); if (b) { document.querySelector('#gn-v').value = '12'; b.click(); } }`],
  ['sh-ot-way', H + `typeof sheetOtWay === 'function' && sheetOtWay('lfGB'); { const b = document.querySelector('#sheets .ov:last-child [data-otx="2"]'), c = document.querySelector('[data-otd="2000-01-01"]'); if (b && c) { b.click(); c.click(); } }`],
  ['sh-ot-way-all', H + `typeof sheetOtWay === 'function' && sheetOtWay('');`],
  ['sh-attnum', H + `sheetAttNum(${LOOSE});`],
  ['sh-upad', H + `sheetUpad(${LOOSE});`],
  ['sh-kharchi', H + `sheetKharchi('all');`],
  ['sh-settle', H + `sheetSettle(${LOOSE});`],
  ['sh-party-edit', K + `sheetParty('lfV1');`],
  ['sh-party-new', K + `sheetParty();`],
  ['sh-pool', go('report', { site: SITE, rym: '2025-06', rs: 'cash' }) + `document.querySelector('[data-act="pool-open"]').click();`],
  ['sh-count', K + `sheetCount();`],
  ['sh-settings', K + `sheetSettings();`],
  ['sh-works', K + `sheetWorks();`],
  ['sh-cats', K + `sheetCats();`],
  ['sh-cloud', K + `sheetCloud();`],
  ['sh-user-new', K + `sheetUser();`],
];
const probe = () => {
  const vw = document.documentElement.clientWidth;
  const top = [...document.querySelectorAll('.ov')].pop();
  const root = top || document.body;
  const scrollers = new Set();
  const res = { pageOver: document.documentElement.scrollWidth - vw, tables: [], rep: [], off: [], cut: [], rows: [], line: [] };
  for (const el of root.querySelectorAll('*')) {
    const cs = getComputedStyle(el);
    if (cs.display === 'none' || cs.visibility === 'hidden') continue;
    const r = el.getBoundingClientRect();
    if (!r.width || !r.height) continue;
    if (cs.overflowX === 'auto' || cs.overflowX === 'scroll') {
      scrollers.add(el);
      const t = el.querySelector('table');
      if (t && el.scrollWidth > el.clientWidth + 1) {
        res.tables.push((t.querySelector('th') || {}).textContent + ':' + (el.scrollWidth - el.clientWidth));
        // a report table (not the month register, which is meant to slide): how many columns, how far it runs over
        if (t.classList.contains('rep')) res.rep.push({ head: (t.querySelector('th') || {}).textContent, cols: t.querySelectorAll('thead th').length, over: el.scrollWidth - el.clientWidth });
      }
    }
  }
  const inScroller = (el) => { for (let p = el.parentElement; p; p = p.parentElement) if (scrollers.has(p)) return true; return false; };
  for (const el of root.querySelectorAll('button, input, select, textarea, label, .chip, .kpi, .card, .tx, td, th, h1, h2, h3, .v, .l, .nm, .small, span, b, div')) {
    const cs = getComputedStyle(el);
    if (cs.display === 'none' || cs.visibility === 'hidden' || cs.position === 'fixed') continue;
    const r = el.getBoundingClientRect();
    if (!r.width || !r.height || r.bottom < 0 || r.top > innerHeight * 6) continue;
    if ((r.right > vw + 0.75 || r.left < -0.75) && !inScroller(el) && !scrollers.has(el)) res.off.push((el.className || el.tagName).toString().slice(0, 18) + ':' + Math.round(r.right - vw) + ':' + el.textContent.trim().slice(0, 14));
    if (el.children.length === 0 && el.scrollWidth > el.clientWidth + 1 && (cs.overflow === 'hidden' || cs.overflowX === 'hidden') && el.textContent.trim()) res.cut.push(el.textContent.trim().slice(0, 22) + ':' + (el.scrollWidth - el.clientWidth));
  }
  // rows of boxes that should stand on one line: inputs inside one grid / flex row
  for (const g of root.querySelectorAll('.steel, .row, .kpis, .sh-f')) {
    const ins = [...g.querySelectorAll(':scope > label > .inp, :scope > .inp, :scope > button, :scope > .btn')].filter((x) => x.getBoundingClientRect().height > 0);
    if (ins.length < 2) continue;
    const byRow = {};
    for (const x of ins) { const r = x.getBoundingClientRect(); const key = Math.round(r.top / 30); (byRow[key] = byRow[key] || []).push(r); }
    const tops = ins.map((x) => Math.round(x.getBoundingClientRect().top));
    const uniq = [...new Set(tops)].sort((a, b) => a - b);
    // boxes within 30 px of each other vertically but not on the same line
    for (let i = 1; i < uniq.length; i++) if (uniq[i] - uniq[i - 1] > 0 && uniq[i] - uniq[i - 1] < 30) res.rows.push((g.className || '').toString().slice(0, 12) + ':' + (uniq[i] - uniq[i - 1]));
    // the stricter, absolute reading: boxes that overlap by more than half their height are one visual line; on it
    // their centres must agree, boxes of one kind must be one height, and no two boxes may differ by a hair (1 to 3 px)
    const bx = ins.map((x) => { const r = x.getBoundingClientRect(); return { t: r.top, b: r.bottom, h: r.height, c: (r.top + r.bottom) / 2, k: x.tagName + ' ' + x.className.replace(/\bon\b/g, '').replace(/\s+/g, ' ').trim() }; });
    const tag = (g.className || '').toString().slice(0, 12);
    for (let i = 0; i < bx.length; i++)
      for (let j = i + 1; j < bx.length; j++) {
        const A1 = bx[i], B1 = bx[j];
        const over = Math.min(A1.b, B1.b) - Math.max(A1.t, B1.t);
        if (over <= 0.5 * Math.min(A1.h, B1.h)) continue;
        const dc = Math.abs(A1.c - B1.c), dh = Math.abs(A1.h - B1.h);
        if (dc > 0.75) res.line.push(tag + ' centres ' + dc.toFixed(1));
        else if (A1.k === B1.k && dh > 0.75) res.line.push(tag + ' one kind, heights ' + A1.h.toFixed(1) + '/' + B1.h.toFixed(1));
        else if (dh > 0.75 && dh < 3.5) res.line.push(tag + ' heights a hair apart ' + A1.h.toFixed(1) + '/' + B1.h.toFixed(1));
      }
  }
  // a field must stand clear of the one above it (its label belongs to its own box), and rows of boxes must not touch
  for (const el of root.querySelectorAll('.fld, .skrow')) {
    const prev = el.previousElementSibling;
    if (!prev) continue;
    const r = el.getBoundingClientRect(), p = prev.getBoundingClientRect();
    if (!r.height || !p.height) continue;
    const gap = r.top - p.bottom, rowsOfBoxes = el.classList.contains('skrow');
    if (gap >= 0 && gap < (rowsOfBoxes ? 4 : 8)) res.line.push((rowsOfBoxes ? 'rows of boxes ' : 'fields ') + gap.toFixed(1) + 'px apart');
  }
  res.off = [...new Set(res.off)].slice(0, 6); res.cut = [...new Set(res.cut)].slice(0, 8); res.rows = [...new Set(res.rows)]; res.line = [...new Set(res.line)];
  return res;
};
(async () => {
  const builds = [['new', process.env.DIST ? path.resolve(process.env.DIST) : path.join(PWA, 'dist'), 8192]].concat(BASE ? [['old', BASE, 8191]] : []);
  const servers = builds.map(([, d, p]) => serve(d, p));
  const browser = await chromium.launch();
  const res = {};
  const widths = (process.env.W || '360,390,412').split(',').map(Number);
  for (const [tag, , port] of builds) {
    for (const w of widths) {
      const ctx = await browser.newContext({ viewport: { width: w, height: 800 }, deviceScaleFactor: 1, timezoneId: 'Asia/Kolkata', locale: 'en-IN' });
      const page = await ctx.newPage();
      const errs = [];
      page.on('pageerror', (e) => errs.push(e.message));
      await page.clock.install({ time: NOW });
      await page.goto(`http://localhost:${port}/CONVEX_TRACKER/`);
      await page.waitForFunction(() => typeof S !== 'undefined' && S.loaded);
      const recs = A.store.filter((r) => r.t !== 'pbal');
      for (let i = 0; i < recs.length; i += 400) await page.evaluate((rs) => { for (const r of rs) putLocal(r, { silent: true, u: r.u }); }, recs.slice(i, i + 400));
      await page.evaluate(() => {
        S.meta.cfg = { url: 'https://script.google.com/macros/s/x/exec', key: 'k'.repeat(24) };
        S.meta.bv = '1.2.2'; Sync.run = async () => false; Sync.schedule = () => {}; Sync.dirty.clear(); Sync.state = 'ok'; Sync.lastOk = Date.now() - 65000;
        render(); renderBadge();
        return document.fonts.ready;
      });
      for (const [name, js] of STATES) {
        try {
          await page.evaluate(js);
          await page.clock.runFor(400);
          await page.waitForTimeout(120);
          (res[name] = res[name] || {})[tag + w] = await page.evaluate(probe);
        } catch (e) {
          (res[name] = res[name] || {})[tag + w] = { err: e.message.split('\n')[0].slice(0, 90) };
        }
      }
      if (errs.length) console.log(tag + w, 'PAGE ERRORS', errs.slice(0, 3));
      await ctx.close();
    }
  }
  await browser.close();
  servers.forEach((s) => s.close());
  // 1. this build by itself
  let broken = 0;
  for (const [name, r] of Object.entries(res)) {
    for (const w of widths) {
      const n = r['new' + w];
      if (n.err) { console.log(`ERR   ${name} @${w}: ${n.err}`); broken++; continue; }
      const why = [];
      if (n.pageOver > 0) why.push('the page slides sideways by ' + n.pageOver + 'px');
      if (n.off.length) why.push('off the screen: ' + n.off.join(' ; '));
      if (n.line.length) why.push('a row out of line: ' + n.line.join(' ; '));
      // the right padding of the last column may hide (8px); a figure may not
      for (const t of n.rep) if (w >= 390 && t.over > 8) why.push(`table "${t.head}" (${t.cols} columns) runs ${t.over}px past its box`);
      for (const t of n.rep) if (w < 390 && t.cols <= 4 && t.over > 8) why.push(`table "${t.head}" (${t.cols} columns) runs ${t.over}px past its box`);
      if (why.length) { broken++; console.log(`BAD   ${name} @${w}\n    ${why.join('\n    ')}`); }
    }
  }
  console.log(`${Object.keys(res).length} screens and forms x ${widths.length} widths; this build out of order in ${broken}`);
  // 2. against the other version
  let worse = 0;
  if (BASE) {
    for (const [name, r] of Object.entries(res)) {
      for (const w of widths) {
        const o = r['old' + w], n = r['new' + w];
        if (o.err || n.err) { console.log(`${name} @${w}: ${o.err ? 'other ERR ' + o.err : ''} ${n.err ? 'this ERR ' + n.err : ''}`); continue; }
        const line = (x) => `pageOver ${x.pageOver} | tables [${x.tables.join(', ')}] | off [${x.off.join(' ; ')}] | cut [${x.cut.join(' ; ')}] | rows [${x.rows.join(', ')}]`;
        const bad = n.pageOver > Math.max(0, o.pageOver) || n.tables.length > o.tables.length || n.off.length > o.off.length || n.cut.length > o.cut.length || n.rows.length > o.rows.length;
        const any = n.pageOver > 0 || n.tables.length || n.off.length || n.cut.length || n.rows.length || o.rows.length;
        if (bad) worse++;
        if (bad || (process.env.ALL && any)) console.log(`${bad ? 'WORSE ' : 'same  '}${name} @${w}\n    other: ${line(o)}\n    this:  ${line(n)}`);
      }
    }
    console.log(`against ${BASE}: this build worse in ${worse}`);
  }
  process.exit(broken || worse ? 1 : 0);
})();
