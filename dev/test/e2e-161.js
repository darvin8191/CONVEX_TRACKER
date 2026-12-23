// v1.6.1 through the screen: small faults of મુનિમજી found after 1.6.0 went live.
//  - the day's summary card ("ગઈકાલનો સાર") is about the last day with an entry in the past six days; with none (a new site, a week
//    away) there is no card — 1.6.0 showed a week-old day full of zeros; his own notes are no entries
// Run: NODE_OPTIONS="--require $PWD/munim/tests/nowelcome.js" node test/e2e-161.js
const http = require('http');
const fs = require('fs');
const path = require('path');
const assert = require('assert');
const { chromium } = require('playwright');

const DIST = process.env.DIST ? path.resolve(process.env.DIST) : path.join(__dirname, '..', 'dist');
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.json': 'application/json', '.png': 'image/png', '.txt': 'text/plain', '.woff2': 'font/woff2' };
let pass = 0;
const ok = (name, cond, extra) => {
  assert.ok(cond, name + (extra !== undefined ? ' — ' + JSON.stringify(extra).slice(0, 900) : ''));
  pass++;
  console.log('  ok  ' + name);
};

(async () => {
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
    .listen(8096);
  const browser = await chromium.launch();
  const errors = [];
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: 'block' });
  const page = await ctx.newPage();
  page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
  await page.goto('http://localhost:8096/CONVEX_TRACKER/');
  await page.waitForFunction(() => typeof S !== 'undefined' && S.loaded);
  ok('the build is 1.6.1 or newer', /^1\.6\.[1-9]|^1\.[7-9]|^[2-9]\./.test(await page.evaluate(() => APP_VER)), await page.evaluate(() => APP_VER));

  // ---------- the day's summary card
  /** The card as his panel would show it now (as on the first opening of the day). */
  const card = () =>
    page.evaluate(() => {
      try {
        localStorage.removeItem('mu-sum');
      } catch (e) {}
      MH.sumOff = '';
      MH.sumKey = '';
      const h = mhDaySum();
      const d = document.createElement('div');
      d.innerHTML = h;
      return d.innerText.replace(/\s+/g, ' ').trim();
    });
  await page.evaluate(() => {
    putLocal({ id: 'zz1', t: 'site', n: 'TEST નવી site', code: 'TN', st: 'active' }, { silent: true });
    ensureDefaults();
    UI.site = 'zz1';
    S.meta.site = 'zz1';
    render();
  });
  ok('a new site with no entry: no summary card', (await card()) === '', await card());
  await page.evaluate(() => putLocal({ id: 'zzOld', t: 'exp', s: 'zz1', d: addDays(todayISO(), -8), a: 4321, p: payers()[0].id, m: 'cash', c: 'dsl' }, { silent: true }));
  ok('the last entry is eight days old: still no card (1.6.0 showed a week-old day of zeros)', (await card()) === '', await card());
  await page.evaluate(() => mudPut('dt', { label: 'ZZ note', d: todayISO() }, { id: 'mudzznote', d: addDays(todayISO(), -1) }));
  ok('a note of his own dated yesterday is no entry: no card', (await card()) === '', await card());
  await page.evaluate(() => putLocal({ id: 'zzToday', t: 'exp', s: 'zz1', d: todayISO(), a: 99, p: payers()[0].id, m: 'cash', c: 'dsl' }, { silent: true }));
  ok('an entry of today is not "the last day": no card', (await card()) === '', await card());
  await page.evaluate(() => putLocal({ id: 'zz3', t: 'exp', s: 'zz1', d: addDays(todayISO(), -3), a: 1250, p: payers()[0].id, m: 'cash', c: 'dsl' }, { silent: true }));
  let t = await card();
  ok('an entry three days ago: the card is about that day, by its date, with its figure', / નો સાર/.test(t) && !/ગઈકાલનો સાર/.test(t) && /1,250/.test(t) && !/4,321/.test(t), t);
  await page.evaluate(() => putLocal({ id: 'zzY', t: 'exp', s: 'zz1', d: addDays(todayISO(), -1), a: 700, p: payers()[0].id, m: 'upi', c: 'dsl' }, { silent: true }));
  t = await card();
  ok('an entry yesterday: "ગઈકાલનો સાર" with yesterday\'s figure only', /^ગઈકાલનો સાર/.test(t) && /700/.test(t) && !/1,250/.test(t), t);
  await page.evaluate(() => {
    putLocal({ id: 'zz2', t: 'site', n: 'TEST બીજી site', code: 'TB', st: 'active' }, { silent: true });
    UI.site = 'zz2';
    S.meta.site = 'zz2';
    render();
  });
  ok('another site with nothing of its own: no card there', (await card()) === '', await card());
  await page.evaluate(() => putLocal(Object.assign({}, S.rec.get('zzY'), { x: true }), { silent: true }));
  await page.evaluate(() => {
    UI.site = 'zz1';
    S.meta.site = 'zz1';
    render();
  });
  t = await card();
  ok('yesterday\'s entry deleted: the card goes back to the day before that had one', / નો સાર/.test(t) && !/ગઈકાલનો સાર/.test(t) && /1,250/.test(t), t);

  ok('no script error', errors.length === 0, errors);
  await browser.close();
  site.close();
  console.log('\ne2e-161: ' + pass + ' checks passed');
  process.exit(0);
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
