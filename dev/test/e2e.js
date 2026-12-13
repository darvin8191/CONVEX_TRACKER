// End-to-end: an owner phone and a supervisor phone against the real backend code (run on mocked Google services).
// Run: node test/e2e.js   (needs Playwright + Chromium; builds are read from dist/)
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
  // --- the "Google Sheet" backend and the static site
  const env = makeEnv();
  const OWNER_KEY = /sh_[0-9a-f]{40}/.exec(env.run('setup_()'))[0];
  const api = http
    .createServer((req, res) => {
      res.setHeader('Access-Control-Allow-Origin', '*');
      if (req.method !== 'POST') return res.writeHead(req.method === 'OPTIONS' ? 405 : 200).end('ok'); // like Apps Script: no preflight
      const chunks = []; // whole bytes first: a Gujarati letter can be split between two network chunks
      req.on('data', (c) => chunks.push(c));
      req.on('end', () => setTimeout(() => res.end(env.ctx.doPost({ postData: { contents: Buffer.concat(chunks).toString('utf8') } }).getContent()), 80));
    })
    .listen(8787);
  const site = http
    .createServer((req, res) => {
      // served below /CONVEX_TRACKER/, exactly like a GitHub Pages project site
      let p = decodeURIComponent(req.url.split('?')[0]);
      if (p === '/CONVEX_TRACKER') return res.writeHead(301, { Location: '/CONVEX_TRACKER/' }).end();
      if (!p.startsWith('/CONVEX_TRACKER/')) return res.writeHead(404).end('no');
      p = p.slice('/CONVEX_TRACKER'.length);
      if (p.endsWith('/')) p += 'index.html';
      const f = path.join(DIST, p);
      if (!f.startsWith(DIST) || !fs.existsSync(f)) return res.writeHead(404).end('no');
      res.writeHead(200, { 'Content-Type': MIME[path.extname(f)] || 'application/octet-stream' }).end(fs.readFileSync(f));
    })
    .listen(8080);
  const API = 'http://localhost:8787/exec';
  const APP = 'http://localhost:8080/CONVEX_TRACKER/';

  const browser = await chromium.launch();
  const errors = [];
  const open = async (url) => {
    const ctx = await browser.newContext({ viewport: { width: 400, height: 820 }, deviceScaleFactor: 1 });
    const page = await ctx.newPage();
    page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
    page.on('console', (m) => {
      if (m.type() === 'error' && !/Failed to load resource|net::ERR/.test(m.text())) errors.push('console: ' + m.text());
    });
    await page.goto(url);
    await page.waitForFunction(() => typeof S !== 'undefined' && S.loaded);
    return { ctx, page };
  };
  // the one "+" opens the picker; its first money button (ખર્ચ, or માલ આવ્યો) opens the entry form with every type chip
  const plus = async (page) => {
    await page.click('#fab');
    await page.click('.ov .pick [data-act="tx-new"]');
  };
  const synced = (page) => page.waitForFunction(() => Sync.state === 'ok' && Sync.dirty.size === 0 && !Sync.busy, null, { timeout: 20000 });
  const go = async (page, v) => {
    await page.evaluate((x) => (location.hash = '#' + x), v);
    await page.waitForTimeout(150);
  };
  const shot = async (page, name) => SHOTS && page.screenshot({ path: path.join(SHOTS, name + '.png') });

  // ================= owner: works with no cloud at all =================
  const A = await open(APP);
  const a = A.page;
  ok('fresh install starts local-only', (await a.evaluate(() => Sync.state)) === 'local' && (await a.textContent('#badge')).includes('જોડો'));
  await a.click('[data-act="site-new"]');
  await a.fill('#s-n', 'Sankhari 66kV');
  await a.fill('#s-code', 'SNK');
  await a.click('[data-act="site-save"]');
  await go(a, 'hajri');
  await a.click('[data-act="lab-new"]');
  await a.fill('#l-n', 'Vinod');
  await a.fill('#l-r', '650');
  await a.click('[data-act="lab-save"]');
  await a.click('[data-act="allpresent"]');
  await go(a, 'kharch');
  await plus(a);
  await a.fill('#t-a', '2000');
  await a.click('[data-c="lab"]');
  await a.fill('#t-n', 'steel utarai');
  await a.click('[data-act="tx-save"]');
  await plus(a);
  await a.click('[data-t="inc"]');
  await a.fill('#t-a', '500000');
  await a.click('[data-m="bank"]');
  await a.click('[data-act="tx-save"]');
  await plus(a);
  await a.click('[data-t="lin"]');
  await a.click('[data-act="party-new"]');
  await a.fill('#p-n', 'Narsinh dada');
  await a.click('[data-act="party-save"]');
  await a.fill('#t-a', '2000000');
  await a.click('[data-m="bank"]');
  await a.click('[data-act="tx-save"]');
  await plus(a);
  await a.click('[data-t="bill"]');
  await a.click('[data-act="party-new"]');
  await a.fill('#p-n', 'Steel Traders');
  await a.click('[data-act="party-save"]');
  await a.fill('#t-a', '1676128');
  await a.fill('#t-q', '20');
  await a.fill('#t-qu', 'ton');
  await a.click('[data-c="mat"]');
  await a.click('[data-act="tx-save"]');
  const localCount = await a.evaluate(() => S.rec.size);
  ok('owner entered data offline-first (nothing sent anywhere)', localCount >= 10 && env.sheet('_tx').getLastRow() === 1, localCount);

  // ================= owner: connect his Sheet =================
  await a.click('[data-act="settings"]');
  await a.click('[data-act="cloud"]');
  await a.fill('#c-url', API);
  await a.fill('#c-key', 'sh_' + '1'.repeat(40));
  await a.click('[data-act="cloud-connect"]');
  await a.waitForFunction(() => /Key ખોટી/.test(document.querySelector('#c-err').textContent));
  ok('wrong key is refused with a clear message', true);
  await a.fill('#c-key', OWNER_KEY);
  await a.click('[data-act="cloud-connect"]');
  await synced(a);
  ok('after connecting, everything local went up to the Sheet', env.sheet('_tx').getLastRow() === 5 && env.sheet('_m').getLastRow() >= 6 && env.sheet('_att').getLastRow() === 2, [env.sheet('_tx').getLastRow(), env.sheet('_m').getLastRow()]);
  ok('badge shows synced', (await a.textContent('#badge')).includes('✓'));

  // ================= owner: create a supervisor for this site =================
  await a.click('[data-act="settings"]');
  await a.click('[data-act="users"]');
  await a.waitForSelector('[data-act="user-edit"]');
  await a.click('[data-act="user-new"]');
  await a.fill('#u-n', 'Ramesh');
  await shot(a, 'owner-user-form');
  await a.click('[data-act="user-save"]');
  await a.waitForSelector('#inv-link');
  const link = await a.inputValue('#inv-link');
  ok('invite link created', link.startsWith(APP + '#j='));
  await a.click('[data-act="sheet-close"]');
  await synced(a);

  // ================= supervisor phone =================
  const B = await open(link);
  const b = B.page;
  ok('invite code is removed from the address bar', !(await b.evaluate(() => location.hash)).startsWith('#j='));
  await b.click('[data-act="join-yes"]');
  await synced(b);
  await b.waitForTimeout(200);
  const vis = await b.evaluate(() => [...document.querySelectorAll('#tabs a')].filter((x) => !x.hidden).map((x) => x.dataset.v));
  ok('supervisor sees only હાજરી and ખર્ચ tabs', vis.join() === 'hajri,kharch', vis);
  const held = await b.evaluate(() => JSON.stringify([...S.rec.values()]));
  ok('his phone holds no income / loan / other party / rate / owner entry', !/Narsinh|500000|2000000|1676128|"rates"|steel utarai|"inc"|"lin"/.test(held), held.slice(0, 300));
  ok('his phone does hold his site, labourer and the supplier name', /Sankhari/.test(held) && /Vinod/.test(held) && /Steel Traders/.test(held));
  await go(b, 'hajri');
  const hajriText = await b.innerText('#vc');
  ok('attendance screen shows the labourer without any money', /Vinod/.test(hajriText) && !/₹|650|ઉપાડ|kharchi/.test(hajriText), hajriText.slice(0, 200));
  await shot(b, 'member-hajri');
  await b.click('[data-act="att"][data-v="0.5"]');
  await b.click('[data-act="lab-new"]');
  ok('labourer form has no bhav field for him', (await b.$('#l-r')) === null);
  await b.fill('#l-n', 'Navo majur');
  await b.click('[data-act="lab-save"]');
  await go(b, 'kharch');
  await plus(b);
  const chips = await b.$$eval('#txb [data-t]', (els) => els.map((e) => e.dataset.t));
  ok('entry sheet offers only ખર્ચ and માલ આવ્યો', chips.join() === 'exp,bill', chips);
  ok('no payer / site / income controls for him', (await b.$('#txb [data-p]')) === null && (await b.$('#t-s')) === null);
  await b.fill('#t-a', '350');
  await b.click('[data-c="food"]');
  await b.fill('#t-n', 'cha nasto');
  await b.click('[data-act="tx-save"]');
  await plus(b);
  await b.click('[data-t="bill"]');
  await b.fill('#t-q', '12.5');
  await b.fill('#t-qu', 'ton');
  await b.selectOption('#t-pt', { label: 'Steel Traders' });
  await b.fill('#t-n', 'steel challan 114');
  await b.click('[data-act="tx-save"]');
  await synced(b);
  await shot(b, 'member-kharch');
  ok('his entries reached the Sheet', env.sheet('_tx').getLastRow() === 7);

  // ---- offline on site: app still opens, entry waits, then goes
  await b.reload();
  await b.waitForFunction(() => typeof S !== 'undefined' && S.loaded);
  await b.waitForFunction(() => navigator.serviceWorker.controller !== null, null, { timeout: 10000 });
  await B.ctx.setOffline(true);
  await b.reload();
  await b.waitForFunction(() => typeof S !== 'undefined' && S.loaded);
  ok('app opens with no internet (service worker)', (await b.evaluate(() => S.rec.size)) > 3);
  await go(b, 'kharch');
  await plus(b);
  await b.fill('#t-a', '100');
  await b.fill('#t-n', 'offline entry');
  await b.click('[data-act="tx-save"]');
  await b.waitForTimeout(2500);
  const offSt = await b.evaluate(() => ({ dirty: [...Sync.dirty], state: Sync.state, online: navigator.onLine, err: Sync.err }));
  ok('offline entry is kept and marked as waiting', offSt.dirty.length === 1 && env.sheet('_tx').getLastRow() === 7, [offSt, env.sheet('_tx').getLastRow()]);
  await B.ctx.setOffline(false);
  await b.evaluate(() => window.dispatchEvent(new Event('online')));
  await synced(b);
  ok('it syncs by itself when the net returns', env.sheet('_tx').getLastRow() === 8);

  // ================= back on the owner phone =================
  await a.evaluate(() => Sync.run());
  await synced(a);
  await a.waitForTimeout(200);
  await go(a, 'kharch');
  const ownerList = await a.innerText('#vc');
  ok('owner sees the supervisor entries with his name', /cha nasto/.test(ownerList) && /✍ Ramesh/.test(ownerList) && /12.5 ton/.test(ownerList) && /offline entry/.test(ownerList));
  await shot(a, 'owner-kharch');
  await go(a, 'hajri');
  const ownerHajri = await a.innerText('#vc');
  ok('owner sees his attendance change and the new labourer flagged for a rate', /Navo majur/.test(ownerHajri) && /bhav બાકી/.test(ownerHajri) && (await a.evaluate(() => attOn(labsAll().find((l) => l.n === 'Vinod').id, todayISO()).v)) === 0.5);
  await go(a, 'report');
  await a.click('[data-act="rs"][data-k="cash"]'); // report sections are tabs: money is under પૈસા / રોજમેળ
  const rep = await a.innerText('#vc');
  ok('report shows the supervisor cash pool (−450)', /Ramesh/.test(rep) && /−₹450/.test(rep), rep.slice(0, 2500));
  await a.click('[data-act="rs"][data-k=""]');
  await a.click('[data-act="settings"]');
  await a.click('[data-act="cloud"]');
  await a.click('[data-act="mirror"]');
  await a.waitForFunction(() => /update થઈ ગઈ/.test(document.querySelector('#toasts').textContent), null, { timeout: 15000 });
  const tabRows = env.sheet('Transactions').rows.slice(1);
  ok('readable Sheet tab has every entry once, with names', tabRows.length === 7 && tabRows.some((r) => r[21] === 'Ramesh' && r[11] === 12.5) && tabRows.some((r) => r[9] === 'Narsinh dada'), tabRows.length);

  // ---- both change the same material entry while the supervisor's phone is offline
  await a.evaluate(() => closeAllSheets());
  const latest = (id) => env.sheet('_tx').rows.slice(1).map((x) => JSON.parse(x[2])).filter((x) => x.id === id).sort((x, y) => x.u - y.u).pop();
  ok('a supervisor keeps his place in the Sheet as a sealed token, the owner as row numbers', (await b.evaluate(() => typeof S.meta.cp)) === 'string' && (await a.evaluate(() => typeof S.meta.cp.tx)) === 'number');
  await B.ctx.setOffline(true);
  const billId = await b.evaluate(() => {
    const r = [...S.rec.values()].find((x) => x.t === 'bill');
    putLocal(Object.assign({}, r, { q: 13 }), { silent: true }); // supervisor corrects the quantity, no network
    return r.id;
  });
  await a.evaluate((id) => putLocal(Object.assign({}, S.rec.get(id), { a: 812500 }), { silent: true }), billId); // owner fills in the bill amount
  await synced(a);
  await B.ctx.setOffline(false);
  await b.evaluate(() => window.dispatchEvent(new Event('online')));
  await synced(b);
  const afterConflict = await b.evaluate((id) => ({ q: S.rec.get(id).q, a: S.rec.get(id).a, rj: S.rec.get(id).rj || '', toast: document.querySelector('#toasts').textContent }), billId);
  ok('the owner amount is not overwritten by the older copy; the supervisor phone now shows it', latest(billId).a === 812500 && latest(billId).q === 12.5 && afterConflict.a === 812500 && afterConflict.q === 12.5 && !afterConflict.rj && /બીજાએ બદલી/.test(afterConflict.toast), [latest(billId), afterConflict]);
  await b.evaluate((id) => putLocal(Object.assign({}, S.rec.get(id), { q: 13 }), { silent: true }), billId); // he makes his correction again, on the current version
  await synced(b);
  await a.evaluate(() => Sync.run());
  await synced(a);
  ok('made again on the current version it goes through, and both phones agree', latest(billId).q === 13 && latest(billId).a === 812500 && (await a.evaluate((id) => S.rec.get(id).q + '/' + S.rec.get(id).a, billId)) === '13/812500' && (await b.evaluate((id) => S.rec.get(id).q + '/' + S.rec.get(id).a, billId)) === '13/812500');

  const rowsBefore = env.sheet('_tx').getLastRow();
  await b.evaluate((id) => putLocal(Object.assign({}, S.rec.get(id)), { silent: true }), billId); // Save pressed without changing anything
  await synced(b);
  ok('a save without a change adds no row, and the phone ends on the stored version', env.sheet('_tx').getLastRow() === rowsBefore && (await b.evaluate((id) => S.rec.get(id).u, billId)) === latest(billId).u);

  // ---- owner removes the site from the supervisor → his phone forgets it
  await a.evaluate(() => closeAllSheets());
  await a.click('[data-act="settings"]');
  await a.click('[data-act="users"]');
  await a.click('[data-act="user-edit"] >> text=Ramesh');
  await a.click('#u-act');
  await a.click('[data-act="user-save"]');
  await a.waitForSelector('[data-act="user-edit"]');
  await b.evaluate(() => Sync.run());
  await b.waitForFunction(() => Sync.state === 'auth');
  ok('a switched-off supervisor is locked out immediately', (await b.textContent('#badge')).includes('key'));

  ok('no script errors in either app', errors.length === 0, errors);
  console.log('\n' + pass + ' end-to-end checks passed');
  await browser.close();
  api.close();
  site.close();
})().catch((e) => {
  console.error('\nFAILED:', e.message);
  process.exit(1);
});
