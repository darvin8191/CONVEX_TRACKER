// End-to-end for the fixes found while checking the live app with a dummy site (2026-12-13):
// report KPI values are never cut off with "…", steel net weight shows tons with decimals, history shows the mode
// label, and a second party / labourer with the same name needs a second tap on Save. Run: node test/e2e-fixes.js
const http = require('http');
const fs = require('fs');
const path = require('path');
const assert = require('assert');
const { chromium } = require('playwright');
const { makeEnv } = require('./gas-mock');

const DIST = path.join(__dirname, '..', 'dist');
const SHOTS = process.env.SHOTS || '';
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.json': 'application/json', '.png': 'image/png', '.txt': 'text/plain' };
let pass = 0;
const ok = (name, cond, extra) => {
  assert.ok(cond, name + (extra !== undefined ? ' — ' + JSON.stringify(extra) : ''));
  pass++;
  console.log('  ok  ' + name);
};

(async () => {
  const env = makeEnv();
  const OWNER_KEY = /sh_[0-9a-f]{40}/.exec(env.run('setup_()'))[0];
  const api = http
    .createServer((req, res) => {
      res.setHeader('Access-Control-Allow-Origin', '*');
      if (req.method !== 'POST') return res.writeHead(req.method === 'OPTIONS' ? 405 : 200).end('ok');
      const chunks = []; // whole bytes first: a Gujarati letter can be split between two network chunks
      req.on('data', (c) => chunks.push(c));
      req.on('end', () => setTimeout(() => res.end(env.ctx.doPost({ postData: { contents: Buffer.concat(chunks).toString('utf8') } }).getContent()), 40));
    })
    .listen(8790);
  const site = http
    .createServer((req, res) => {
      let p = decodeURIComponent(req.url.split('?')[0]);
      if (!p.startsWith('/CONVEX_TRACKER/')) return res.writeHead(404).end('no');
      p = p.slice('/CONVEX_TRACKER'.length);
      if (p.endsWith('/')) p += 'index.html';
      const f = path.join(DIST, p);
      if (!f.startsWith(DIST) || !fs.existsSync(f)) return res.writeHead(404).end('no');
      res.writeHead(200, { 'Content-Type': MIME[path.extname(f)] || 'application/octet-stream' }).end(fs.readFileSync(f));
    })
    .listen(8083);
  const API = 'http://localhost:8790/exec';
  const APP = 'http://localhost:8083/CONVEX_TRACKER/';

  const browser = await chromium.launch();
  const errors = [];
  const ctx = await browser.newContext({ viewport: { width: 360, height: 780 }, deviceScaleFactor: 1 });
  const a = await ctx.newPage();
  a.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
  a.on('console', (m) => {
    if (m.type() === 'error' && !/Failed to load resource|net::ERR/.test(m.text())) errors.push('console: ' + m.text());
  });
  await a.goto(APP);
  await a.waitForFunction(() => typeof S !== 'undefined' && S.loaded);
  const synced = () => a.waitForFunction(() => Sync.state === 'ok' && Sync.dirty.size === 0 && !Sync.busy, null, { timeout: 20000 });

  await a.click('[data-act="site-new"]');
  await a.fill('#s-n', 'TEST ડમી સાઇટ');
  await a.fill('#s-code', 'TST');
  await a.click('[data-act="site-save"]');
  await a.click('[data-act="settings"]');
  await a.click('[data-act="cloud"]');
  await a.fill('#c-url', API);
  await a.fill('#c-key', OWNER_KEY);
  await a.click('[data-act="cloud-connect"]');
  await synced();

  // ---- the same dummy month as on the live Sheet: big amounts, two amounts in one tile
  await a.evaluate(() => {
    const s = UI.site;
    const L = putLocal({ id: newId('l'), t: 'lab', n: 'TEST Ramesh', k: 'L', s, act: true, rates: [{ f: '2000-01-01', r: 650 }] }, { silent: true });
    const P = putLocal({ id: newId('p'), t: 'party', n: 'TEST Steel Traders', k: 'vendor' }, { silent: true });
    const C = putLocal({ id: newId('p'), t: 'party', n: 'TEST Client', k: 'client' }, { silent: true });
    for (const d of ['2026-12-08', '2026-12-09', '2026-12-10']) putLocal({ id: L.id + '_' + d, t: 'att', l: L.id, s, d, v: 1 }, { silent: true });
    putLocal({ id: newId(), t: 'upad', s, d: '2026-12-09', l: L.id, a: 1800, p: 'darvin', m: 'cash' }, { silent: true });
    putLocal({ id: newId(), t: 'bill', s, d: '2026-12-09', pt: P.id, a: 19568000, c: 'mat', it: 'stl', br: { 12: 100 }, wn: 1980, q: 100, qu: 'નંગ', q2: 1980, qu2: 'kg' }, { silent: true });
    putLocal({ id: newId(), t: 'inc', s, d: '2026-12-12', pt: C.id, a: 45200000, p: 'darvin', m: 'bank', ra: 'RA-1', gs: 50000000, dd: { tds: 1000000, gst: 1000000, ret: 2500000, roy: 300000 } }, { silent: true });
    putLocal({ id: newId(), t: 'exp', s, d: '2026-12-10', a: 1240, p: 'darvin', m: 'upi', c: 'hw', n: 'TEST hardware' }, { silent: true });
    UI.ym = '2026-12';
    render();
  });
  await a.evaluate(() => (location.hash = '#report'));
  await a.waitForTimeout(300);
  const cut = await a.$$eval('.kpi .v', (els) => els.filter((e) => e.scrollWidth > e.clientWidth).map((e) => e.textContent));
  const tiles = await a.$$eval('.kpi .v', (els) => els.map((e) => e.textContent));
  ok('report: no KPI value is cut off at 360 px', cut.length === 0 && tiles.some((t) => / \/ /.test(t)), { cut, tiles });
  const lab = await a.$$eval('.kpi', (els) => (els.find((k) => /મજૂરી કમાણી/.test(k.textContent)) || {}).textContent || '');
  ok('report: both labour amounts are visible', /₹1,950 \/ ₹1,800/.test(lab), lab);
  if (SHOTS) await a.screenshot({ path: path.join(SHOTS, 'fix-report-360.png'), fullPage: false });
  await a.setViewportSize({ width: 1280, height: 800 });
  await a.waitForTimeout(400);
  const cutWide = await a.$$eval('.kpi .v', (els) => els.filter((e) => e.scrollWidth > e.clientWidth).map((e) => e.textContent));
  ok('report: no KPI value is cut off on a laptop either (refit on resize)', cutWide.length === 0, cutWide);
  await a.setViewportSize({ width: 360, height: 780 });

  // ---- ખર્ચ tab: a loan is not "આવક"; Net matches the report
  await a.evaluate(() => {
    const L = parties().find((p) => p.n === 'TEST Steel Traders');
    putLocal({ id: newId('p'), t: 'party', n: 'TEST Lender', k: 'lender' }, { silent: true });
    const ld = parties().find((p) => p.n === 'TEST Lender');
    putLocal({ id: newId(), t: 'lin', d: '2026-12-09', pt: ld.id, a: 50000, p: 'darvin', m: 'bank', s: UI.site }, { silent: true });
    putLocal({ id: newId(), t: 'lrep', d: '2026-12-13', pt: ld.id, a: 20000, p: 'darvin', m: 'bank', s: UI.site }, { silent: true });
    UI.f.range = 'month';
    location.hash = '#kharch';
    render();
    return !!L;
  });
  await a.waitForTimeout(300);
  const kt = await a.$$eval('.kpi', (els) => els.map((k) => k.textContent));
  const rep = await a.evaluate(() => {
    const s = siteSummary(UI.site, '2026-12');
    return { inc: s.inc, out: s.out };
  });
  ok(
    'ખર્ચ tab of a site: આવક excludes the loan, Net = report Net; loans are no site\'s (1.5): no loan tile here',
    kt.some((t) => t === 'આવક₹4,52,00,000') && kt.some((t) => t === 'Net+' + '₹4,51,96,960') && !kt.some((t) => /ઉછીના/.test(t)) && rep.inc - rep.out === 45196960,
    { kt, rep },
  );
  const ktAll = await a.evaluate(() => {
    const s = UI.site;
    UI.site = '';
    render();
    const out = [...document.querySelectorAll('.kpi')].map((k) => k.textContent);
    UI.site = s;
    render();
    return out;
  });
  ok('…with "બધી sites" the loans are in their own tile', ktAll.some((t) => /ઉછીના આવ્યા \/ ગયા₹50,000 \/ ₹20,000/.test(t)), ktAll);

  // ---- steel: 1,980 kg is 1.98 ton
  const calc = await a.evaluate(async () => {
    sheetTx({ t: 'bill', s: UI.site, d: '2026-12-09', it: 'stl', qu: 'નંગ', qu2: 'kg', br: { 12: '100', 16: '50' }, wg: '12450', wt: '10470' });
    await new Promise((r) => setTimeout(r, 200));
    const t = ($('#m-calc', topSheet()) || {}).textContent || '';
    closeAllSheets();
    return t;
  });
  ok('material: net weight shows 1.98 ton, not 2', /1,980 kg \(1\.98 ton\)/.test(calc), calc);

  // ---- same-name party and labourer need a second tap
  await a.evaluate(() => (location.hash = '#party'));
  await a.waitForTimeout(200);
  await a.click('#fab'); // the one "+" opens the picker; a new party is one of its small buttons
  await a.click('.ov [data-act="party-new"]');
  await a.fill('#p-n', '  test steel   TRADERS ');
  await a.click('[data-act="party-save"]');
  const pErr = await a.textContent('#p-err');
  const nP1 = await a.evaluate(() => parties().length);
  ok('party: a second "TEST Steel Traders" is stopped once with a warning', /પહેલેથી છે/.test(pErr) && nP1 === 3, { pErr, nP1 });
  await a.waitForTimeout(800); // a person reads the warning first (since 1.4 a repeat tap within 0.7 s is taken for a double tap)
  await a.click('[data-act="party-save"]');
  const nP2 = await a.evaluate(() => parties().length);
  ok('party: the second tap saves it anyway', nP2 === 4, nP2);
  await a.click('#fab');
  await a.click('.ov [data-act="party-new"]');
  await a.fill('#p-n', 'TEST Sand Supplier');
  await a.click('[data-act="party-save"]');
  ok('party: a new name saves at once', (await a.evaluate(() => parties().length)) === 5);

  await a.evaluate(() => (location.hash = '#hajri'));
  await a.waitForTimeout(200);
  await a.click('#fab');
  await a.click('.ov [data-act="lab-new"]');
  await a.fill('#l-n', 'TEST Ramesh');
  await a.fill('#l-r', '600');
  await a.click('[data-act="lab-save"]');
  const lErr = await a.textContent('#l-err');
  ok('labourer: a second "TEST Ramesh" is stopped once and names the site', /પહેલેથી છે/.test(lErr) && /TEST ડમી સાઇટ/.test(lErr), lErr);
  await a.click('[data-act="sheet-close"]');
  // editing the existing one is not a duplicate of itself
  const self = await a.evaluate(async () => {
    const l = labsAll().find((x) => x.n === 'TEST Ramesh');
    sheetLab(l.id);
    await new Promise((r) => setTimeout(r, 150));
    $('#l-ph', topSheet()).value = '9000000001';
    saveLab(l.id);
    await new Promise((r) => setTimeout(r, 150));
    return { open: UI.sheets.length, ph: S.rec.get(l.id).ph };
  });
  ok('labourer: saving the same one again is not a duplicate', self.open === 0 && self.ph === '9000000001', self);

  // ---- history shows the mode label
  await synced();
  const hist = await a.evaluate(async () => {
    const e = [...S.rec.values()].find((r) => r.t === 'exp' && r.n === 'TEST hardware');
    putLocal(Object.assign({}, e, { a: 1250 }), { silent: true });
    await Sync.run();
    await sheetHist(e.id);
    await new Promise((r) => setTimeout(r, 400));
    const t = topSheet() ? topSheet().textContent : '';
    closeAllSheets();
    return t;
  });
  ok('history: mode shows as "UPI", amounts as ₹', /Mode: UPI/.test(hist) && /₹1,240 → ₹1,250/.test(hist), hist.slice(0, 300));

  ok('no script errors', errors.length === 0, errors);
  console.log('\n' + pass + ' fix checks passed');
  await browser.close();
  api.close();
  site.close();
})().catch((e) => {
  console.error('\nFAILED:', e.message);
  process.exit(1);
});
