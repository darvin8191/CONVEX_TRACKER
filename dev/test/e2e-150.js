// v1.5.0 through the screens:
//  - material that came before its price: trips noted with quantity only, then ONE supplier's bill ("બિલ આવ્યું") that
//    lists its trips, with the site's quantity against the bill's; the "બિલ / ચૂકવણી" tab (what is to be paid, what has no
//    bill yet); a trip in a bill can never get an amount of its own (it would count twice)
//  - loans (ઉછીના) in no site's list; interest paid from a site, shown on the lender's account
//  - a manager with "ઉછીના" sees and notes only his own loans; the owner sees everything; a supervisor's trip that the
//    owner has put in a bill is locked for him
// Run: node test/e2e-150.js
const http = require('http');
const fs = require('fs');
const path = require('path');
const assert = require('assert');
const { chromium } = require('playwright');
const { makeEnv } = require('./gas-mock');

const DIST = process.env.DIST ? path.resolve(process.env.DIST) : path.join(__dirname, '..', 'dist');
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.json': 'application/json', '.png': 'image/png', '.txt': 'text/plain', '.woff2': 'font/woff2' };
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
      const chunks = [];
      req.on('data', (c) => chunks.push(c));
      req.on('end', () => setTimeout(() => res.end(env.ctx.doPost({ postData: { contents: Buffer.concat(chunks).toString('utf8') } }).getContent()), 30));
    })
    .listen(8793);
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
    .listen(8093);
  const API = 'http://localhost:8793/exec';
  const APP = 'http://localhost:8093/CONVEX_TRACKER/';

  const browser = await chromium.launch();
  const errors = [];
  const open = async (url) => {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1 });
    const page = await ctx.newPage();
    page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
    page.on('console', (m) => {
      if (m.type() === 'error' && !/Failed to load resource|net::ERR/.test(m.text())) errors.push('console: ' + m.text());
    });
    await page.goto(url);
    await page.waitForFunction(() => typeof S !== 'undefined' && S.loaded);
    return { ctx, page };
  };
  const pause = (p, ms) => p.waitForTimeout(ms || 700); // a person looks at what opened before the next tap (and a second tap on Save is not a double tap)
  const synced = (page) => page.waitForFunction(() => Sync.state === 'ok' && Sync.dirty.size === 0 && !Sync.busy, null, { timeout: 20000 });
  const sync = async (page) => {
    await page.evaluate(() => Sync.run());
    await synced(page);
  };
  const vc = (p) => p.innerText('#vc');
  const topText = (p) => p.evaluate(() => (topSheet() ? topSheet().innerText : ''));
  const sheets = (p) => p.evaluate(() => UI.sheets.length);
  const err = (p, id) => p.evaluate((id) => (document.getElementById(id) || {}).textContent || '', id);
  const view = async (p, v, setup) => {
    await p.evaluate(
      ([v, setup]) => {
        closeAllSheets();
        Object.assign(UI, setup || {});
        UI.view = v;
        render();
      },
      [v, setup],
    );
    await pause(p, 300);
  };

  // ================= the owner's phone: two sites, a sand supplier, his lender =================
  const A = await open(APP);
  const a = A.page;
  const T = await a.evaluate(() => todayISO());
  const W = await a.evaluate(() => {
    const d = (n) => addDays(todayISO(), n);
    putLocal({ id: 'zzA', t: 'site', n: 'TEST Unjha A', code: 'TA', st: 'active' }, { silent: true });
    putLocal({ id: 'zzB', t: 'site', n: 'TEST Patan B', code: 'TB', st: 'active' }, { silent: true });
    ensureDefaults();
    const pool = payers()[0].id;
    putLocal({ id: 'zzV', t: 'party', n: 'TEST Giriraj Sand', k: 'vendor' }, { silent: true });
    putLocal({ id: 'zzV2', t: 'party', n: 'TEST Other Supplier', k: 'vendor' }, { silent: true });
    putLocal({ id: 'zzLN', t: 'party', n: 'TEST Narshihdada', k: 'lender' }, { silent: true });
    // trips noted with quantity only (the price is not settled): three at A, one at B
    putLocal({ id: 'zzT1', t: 'bill', s: 'zzA', d: d(-3), it: 'snd', q: 7, qu: 'brass', pt: 'zzV', veh: 'GJ02AB1001', a: 0 }, { silent: true });
    putLocal({ id: 'zzT2', t: 'bill', s: 'zzA', d: d(-2), it: 'snd', q: 7, qu: 'brass', q2: 21500, qu2: 'kg', pt: 'zzV', veh: 'GJ02AB1002', a: 0 }, { silent: true });
    putLocal({ id: 'zzT3', t: 'bill', s: 'zzA', d: d(-1), it: 'snd', q: 6, qu: 'brass', pt: 'zzV', veh: 'GJ02AB1003', a: 0 }, { silent: true });
    putLocal({ id: 'zzT4', t: 'bill', s: 'zzB', d: d(-1), it: 'snd', q: 5, qu: 'brass', pt: 'zzV', veh: 'GJ02AB1004', a: 0 }, { silent: true });
    // a trip whose amount was written on it (the old way): owed, but not waiting for a bill
    putLocal({ id: 'zzT5', t: 'bill', s: 'zzA', d: d(-1), it: 'snd', q: 3, qu: 'brass', pt: 'zzV', a: 4500 }, { silent: true });
    // loans: one as 1.5 notes it (no site), one noted on a site before 1.5
    putLocal({ id: 'zzL1', t: 'lin', s: '', d: d(-5), a: 2000000, p: pool, m: 'bank', pt: 'zzLN' }, { silent: true });
    putLocal({ id: 'zzL2', t: 'lin', s: 'zzA', d: d(-4), a: 100000, p: pool, m: 'bank', pt: 'zzLN' }, { silent: true });
    UI.site = '';
    S.meta.site = '';
    UI.f.range = 'all';
    render();
    return { pool };
  });

  // ================= the "બિલ / ચૂકવણી" tab =================
  await view(a, 'party', { party: '', pk: '' });
  const ptabs = await a.$$eval('.tabs1 .chip', (els) => els.map((e) => e.textContent.trim()));
  ok('the પાર્ટી tab has "બિલ / ચૂકવણી" next to "બધી"', ptabs[1] && /^બિલ \/ ચૂકવણી/.test(ptabs[1]), ptabs);
  await a.click('[data-act="pk"][data-k="due"]');
  await pause(a, 300);
  let due = await vc(a);
  ok('what is to be paid: Giriraj ₹4,500 (the trip that has its amount)', /બિલ આવ્યું — ચૂકવણી બાકી \(1\)/.test(due) && /TEST Giriraj Sand[\s\S]*₹4,500/.test(due), due.slice(0, 600));
  ok('what has no bill yet: 4 trips, sand 25 brass, both sites named (by code)', /માલ આવ્યો — બિલ બાકી\s*4 ફેરા/.test(due) && /રેતી\s*25\s*brass/.test(due) && / · TA, TB/.test(due), due.slice(0, 900));

  // ================= the bill comes: + બિલ આવ્યું =================
  await a.click('[data-act="billin"][data-pt="zzV"]');
  await pause(a);
  ok('the bill form opens for Giriraj at the site with most of his waiting trips (A)', (await a.inputValue('#bi-s')) === 'zzA' && /બિલ આવ્યું — TEST Giriraj Sand/.test(await topText(a)));
  const ticks = await a.$$eval('[data-trip]', (els) => els.map((e) => e.dataset.trip + ':' + e.checked));
  ok('A\'s three waiting trips are listed and ticked (not B\'s, not the one with an amount)', ticks.join() === 'zzT1:true,zzT2:true,zzT3:true', ticks);
  const cmp0 = await a.innerText('#bi-cmp');
  ok('the site\'s quantities: sand 20 brass from 3 trips, and the weighed 21,500 kg', /રેતી\s*brass[\s\S]*3 ફેરા[\s\S]*20/.test(cmp0) && /21,500/.test(cmp0), cmp0);
  await a.fill('#bi-bn', 'GT/118');
  await a.fill('#bi-a', '29400+1470');
  ok('the amount can be written as a sum: = ₹30,870', (await a.textContent('#bi-aeq')) === '= ₹30,870', await a.textContent('#bi-aeq'));
  await a.fill('[data-bq="snd|brass"]', '21');
  const dcell = await a.$$eval('[data-diff]', (els) => els.map((e) => e.dataset.diff + '=' + e.textContent.trim()));
  ok('the bill says 21 brass: the difference shows at once (+1)', dcell.includes('snd|brass=+1') && dcell.includes('snd|kg=—'), dcell);
  await a.click('[data-act="billin-save"]');
  await pause(a, 900);
  ok('Save first asks about the difference', (await sheets(a)) === 1 && /ફરક: રેતી \+1 brass/.test(await err(a, 'bi-err')), await err(a, 'bi-err'));
  await a.click('[data-act="billin-save"]');
  await pause(a, 500);
  const b1 = await a.evaluate(() => [...S.rec.values()].find((r) => isBillIn(r) && !r.x));
  ok('…and a second Save notes ONE bill: ₹30,870, site A, its 3 trips, the bill\'s 21 brass', (await sheets(a)) === 0 && b1 && b1.a === 30870 && b1.s === 'zzA' && b1.pt === 'zzV' && b1.bn === 'GT/118' && b1.cov.join() === 'zzT1,zzT2,zzT3' && JSON.stringify(b1.bq) === '[{"it":"snd","qu":"brass","q":21}]', b1);
  ok('the trips stay without an amount', await a.evaluate(() => ['zzT1', 'zzT2', 'zzT3'].every((id) => !S.rec.get(id).a)));
  ok('Giriraj owes the bill and the old trip: ₹35,370', await a.evaluate(() => partyBal('zzV').owe === 35370));
  due = await vc(a);
  ok('the tab now: ₹35,370 to pay, 1 trip (B) without a bill', /₹35,370/.test(due) && /માલ આવ્યો — બિલ બાકી\s*1 ફેરા/.test(due) && /છેલ્લું બિલ GT\/118/.test(due), due.slice(0, 700));

  // ================= the lists =================
  await view(a, 'kharch', { kt: 'mat', kc: '' });
  const list = await vc(a);
  ok('the ખર્ચ → માલ list: a trip says "બિલ GT/118 માં" and "બિલમાં" where its amount would be', /બિલ GT\/118 માં/.test(list) && /બિલમાં/.test(list), list.slice(0, 900));
  ok('…the bill shows its number, its 3 trips and the difference', /બિલ નં\. GT\/118/.test(list) && /3 ફેરા/.test(list) && /જથ્થામાં ફરક \(બિલ − site\): રેતી \+1 brass/.test(list), list.slice(0, 1400));
  const subs = await a.$$eval('.tabs2 .chip', (els) => els.map((e) => e.textContent.trim()));
  ok('…and has its own second tab, "સપ્લાયર બિલ"', subs.some((x) => /^સપ્લાયર બિલ/.test(x)), subs);

  // ================= a trip in the bill is guarded =================
  await a.evaluate(() => sheetTx(null, 'zzT1'));
  await pause(a);
  const tf = await topText(a);
  ok('a trip in the bill: its form has no amount box, it says which bill holds its amount', !(await a.$('#t-a')) && /TEST Giriraj Sand ના બિલ GT\/118/.test(tf) && /એની રકમ એ બિલમાં છે/.test(tf), tf.slice(0, 500));
  await a.selectOption('#t-pt', 'zzV2');
  await pause(a, 300);
  await a.click('[data-act="tx-save"]');
  await pause(a, 400);
  ok('…its party cannot be changed while it is in the bill', /પાર્ટી કે site બદલવી હોય તો પહેલાં એ બિલ ખોલી/.test(await err(a, 't-err')) && (await a.evaluate(() => S.rec.get('zzT1').pt)) === 'zzV', await err(a, 't-err'));
  await a.evaluate(() => {
    const o = topSheet();
    o.D.pt = 'zzV';
    o.D.a = '9000'; // an amount from before (a trip of an older version)
    renderTxBody(o);
  });
  await pause(a, 300);
  await a.click('[data-act="tx-save"]');
  await pause(a, 400);
  ok('…and an amount on it is refused (it would count twice)', /અહીં રકમ ખાલી રાખો/.test(await err(a, 't-err')) && !(await a.evaluate(() => S.rec.get('zzT1').a)), await err(a, 't-err'));
  await a.evaluate(() => closeAllSheets());

  // ================= the bill corrected: a trip taken out =================
  await view(a, 'kharch', { kt: 'mat', kc: '_bill' });
  await a.click('#vc [data-act="tx-edit"]');
  await pause(a);
  ok('a bill opens in its own form with its trips ticked', /બિલ — TEST Giriraj Sand/.test(await topText(a)) && (await a.$$eval('[data-trip]', (els) => els.filter((e) => e.checked).length)) === 3);
  await a.click('[data-trip="zzT3"]');
  await pause(a, 300);
  const cmp1 = await a.$$eval('[data-diff]', (els) => els.map((e) => e.dataset.diff + '=' + e.textContent.trim()));
  ok('taking a trip out changes the site\'s quantity (14) and the difference (+7)', cmp1.includes('snd|brass=+7') && /14/.test(await a.innerText('#bi-cmp')), cmp1);
  await a.click('[data-act="billin-save"]');
  await pause(a, 900);
  await a.click('[data-act="billin-save"]');
  await pause(a, 500);
  ok('…saved: the bill has 2 trips; the third waits for a bill again', (await a.evaluate(() => S.rec.get(billCover().get('zzT1').id).cov.join())) === 'zzT1,zzT2' && (await a.evaluate(() => unbilledTrips('zzV').map((r) => r.id).join())) === 'zzT3,zzT4');

  // ================= the same bill number for the other site =================
  await view(a, 'party', { pk: 'due' });
  await a.click('[data-act="billin"][data-pt="zzV"]');
  await pause(a);
  await a.selectOption('#bi-s', 'zzB');
  await pause(a, 400);
  ok('site B chosen: its one trip is listed', (await a.$$eval('[data-trip]', (els) => els.map((e) => e.dataset.trip + ':' + e.checked))).join() === 'zzT4:true');
  await a.fill('#bi-bn', 'gt/118');
  await a.fill('#bi-a', '7350');
  await a.click('[data-act="billin-save"]');
  await pause(a, 900);
  ok('the same number again asks once, saying it is noted for site A', /GT\/118|gt\/118/.test(await err(a, 'bi-err')) && /TEST Unjha A માટે/.test(await err(a, 'bi-err')) && /આ site નો ભાગ/.test(await err(a, 'bi-err')), await err(a, 'bi-err'));
  await a.click('[data-act="billin-save"]');
  await pause(a, 500);
  ok('…and is noted for B on a second Save', (await sheets(a)) === 0 && (await a.evaluate(() => [...S.rec.values()].filter((r) => isBillIn(r) && !r.x).map((r) => r.s).sort().join())) === 'zzA,zzB');

  // ================= his page =================
  await view(a, 'party', { party: 'zzV', pk: '' });
  const pg = await vc(a);
  ok('the supplier\'s page: what waits for a bill (1 trip, sand 6 brass) and "+ બિલ આવ્યું"', /માલ આવ્યો — બિલ બાકી: 1 ફેરા/.test(pg) && /રેતી\s*6\s*brass/.test(pg) && !!(await a.$('[data-act="billin"][data-pt="zzV"]')), pg.slice(0, 700));
  ok('…its lines say "બિલમાં" for a trip in a bill and "રકમ બાકી" for one without', /બિલમાં/.test(pg) && /રકમ બાકી/.test(pg));

  // ================= a bill deleted frees its trips; UNDO brings it back =================
  await a.evaluate(() => sheetBillIn('zzV', billCover().get('zzT1').id));
  await pause(a);
  await a.click('[data-act="tx-del"]');
  await pause(a, 400);
  ok('the bill deleted: its 2 trips wait for a bill again', (await a.evaluate(() => unbilledTrips('zzV').length)) === 3 && /Delete/.test(await a.innerText('#toasts')));
  await a.click('[data-act="toast-undo"]');
  await pause(a, 400);
  ok('…UNDO puts it back with its trips', (await a.evaluate(() => unbilledTrips('zzV').map((r) => r.id).join())) === 'zzT3');

  // ================= loans: in no site's list =================
  await view(a, 'kharch', { site: 'zzA', kt: '', kc: '' });
  const ktA = await a.$$eval('.tabs1 .chip', (els) => els.map((e) => e.dataset.k));
  ok('site A open: no "ઉછીના" tab, and neither loan in its list (also the one noted on A before 1.5)', !ktA.includes('loan') && (await a.evaluate(() => !txRows().some((r) => r.id === 'zzL1' || r.id === 'zzL2'))), ktA);
  await view(a, 'kharch', { site: '', kt: 'loan', kc: '' });
  ok('"બધી sites": the ઉછીના tab has both loans', (await a.evaluate(() => txRows().filter((r) => LOAN_T.includes(r.t)).length)) === 2);

  // ================= interest: a site's expense on the lender's account =================
  await view(a, 'party', { site: 'zzA', party: 'zzLN' });
  await a.click('[data-act="tx-new"][data-t="exp"][data-c="int"]');
  await pause(a);
  const ptOpts = await a.$$eval('#t-pt option', (els) => els.map((e) => e.value).filter(Boolean));
  ok('"+ વ્યાજ ચૂકવ્યું": category વ્યાજ, the lender chosen, only lenders offered', (await a.evaluate(() => topSheet().D.c)) === 'int' && (await a.inputValue('#t-pt')) === 'zzLN' && ptOpts.join() === 'zzLN', ptOpts);
  await a.fill('#t-a', '30000');
  await a.click('#txb [data-m="bank"]'); // over ₹10,000 to one person: by bank (cash would ask about the income-tax rule)
  await pause(a, 300);
  await a.click('[data-act="tx-save"]');
  await pause(a, 500);
  const it = await a.evaluate(() => recs('exp').find((r) => r.c === 'int'));
  ok('…saved as site A\'s expense naming the lender', (await sheets(a)) === 0 && it && it.s === 'zzA' && it.pt === 'zzLN' && it.a === 30000, it);
  ok('…the lender\'s account says "વ્યાજ ચૂકવ્યું ₹30,000" (not part of the loan)', /આપવાના ₹21,00,000 · વ્યાજ ચૂકવ્યું ₹30,000/.test(await vc(a)), (await vc(a)).slice(0, 300));

  // ================= "મારી મૂડી" (1.5.2): the owner's own cash and bank, net of what came in =================
  await a.evaluate((pool) => {
    putLocal({ id: 'zzE1', t: 'exp', s: 'zzA', d: todayISO(), a: 5000, p: pool, m: 'cash', c: 'oth' }, { silent: true });
    putLocal({ id: 'zzX1', t: 'xfer', d: todayISO(), a: 1000, p: pool, m: 'cash', p2: pool, m2: 'bank' }, { silent: true }); // his own cash into his own bank
  }, W.pool);
  await view(a, 'report', { site: '', party: '', rs: '' });
  const cap = await vc(a);
  ok('રિપોર્ટ → સારાંશ has "મારી મૂડી — Darvin"; Cash: ₹6,000 of his own (ગયા ₹6,000 · આવ્યા ₹0)', /મારી મૂડી — Darvin/.test(cap) && /Cash\s*₹6,000\s*ગયા ₹6,000\s*આવ્યા ₹0/.test(cap), cap.slice(0, 1600));
  ok('…Bank (UPI સહિત): the loans are still in it — "ખાતામાં બાકી ₹20,71,000" (ગયા ₹30,000 · આવ્યા ₹21,01,000)', /Bank \(UPI સહિત\) — ખાતામાં બાકી\s*₹20,71,000\s*ગયા ₹30,000\s*આવ્યા ₹21,01,000/.test(cap), cap.slice(0, 1600));
  ok('…the total leaves out his own cash → bank move: ખાતામાં બાકી ₹20,65,000 (ગયા ₹35,000 · આવ્યા ₹21,00,000)', /કુલ મૂડી — ખાતામાં બાકી\s*₹20,65,000\s*ગયા ₹35,000\s*આવ્યા ₹21,00,000/.test(cap), cap.slice(0, 1600));
  const paper = await a.evaluate(() => {
    const d = docReport();
    const kv = d.blocks.find((b) => b.k === 'kv' && b.items.some((x) => /^Cash/.test(x[0])));
    const other = d.blocks.filter((b) => b.k === 'kv' && b !== kv).every((b) => b.items.every((x) => x.length === 2));
    return { kv, other, html: kv ? blockHtml(kv) : '' };
  });
  ok('…the A4 paper of the summary has the same three tiles with their ગયા / આવ્યા lines (other tiles unchanged)', paper.kv && paper.kv.items.length === 3 && paper.other && /<span class="s">ગયા ₹30,000<br>આવ્યા ₹21,01,000<\/span>/.test(paper.html), paper);
  await view(a, 'report', { rs: 'cash' });
  const ptab = await vc(a);
  const where = await a.$eval('#vc table.rep', (t) => ({ text: t.innerText, red: t.querySelectorAll('td.exp').length })); // the first table: "પૈસા ક્યાં છે"
  ok('"પૈસા ક્યાં છે": his own cash below zero reads "મૂડીમાંથી ₹6,000", not a red minus', /Darvin\s*Cash\s*મૂડીમાંથી ₹6,000/.test(where.text) && !/−/.test(where.text) && where.red === 0, where);
  ok('…his bank shows what is in it: ₹20,71,000', /Darvin\s*Bank\s*₹20,71,000/.test(ptab), ptab.slice(0, 600));

  // ================= the cloud, and a manager with "ઉછીના" (and material) =================
  await a.evaluate(() => {
    closeAllSheets();
    UI.site = 'zzA';
    UI.party = '';
    render();
  });
  await a.click('[data-act="settings"]');
  await a.click('[data-act="cloud"]');
  await a.fill('#c-url', API);
  await a.fill('#c-key', OWNER_KEY);
  await a.click('[data-act="cloud-connect"]');
  await synced(a);
  await a.evaluate(() => closeAllSheets());
  await a.click('[data-act="settings"]');
  await a.click('[data-act="users"]');
  await a.waitForSelector('[data-act="user-new"]');
  await a.click('[data-act="user-new"]');
  await a.fill('#u-n', 'TEST Manager');
  await a.click('[data-uperm="loan"]');
  const perms = await a.$$eval('[data-uperm].on', (els) => els.map((e) => e.dataset.uperm));
  ok('the permission reads "own loans only"; ticked for him with હાજરી, ખર્ચ, માલ', perms.join() === 'att,exp,mat,loan' && /ઉછીના — પોતે લીધા \/ આપ્યા એ નોંધે અને જુએ \(owner ના નહીં\)/.test(await topText(a)), perms);
  await a.click('[data-act="user-save"]');
  await a.waitForSelector('#inv-link');
  const link = await a.inputValue('#inv-link');
  await a.evaluate(() => closeAllSheets());
  await synced(a);

  const M = await open(link);
  const m = M.page;
  await m.click('[data-act="join-yes"]');
  await synced(m);
  ok('the manager has the પાર્ટી tab (for his lenders)', (await m.evaluate(() => allowedViews())).includes('party'));
  await m.click('#fab');
  await pause(m, 600);
  const mp = await m.$$eval('.ov .pick button, .ov .chipwrap .chip', (els) => els.map((e) => e.textContent.trim()));
  ok('his "+" offers "ઉછીના લીધા / આપ્યા" and "+ ધીરનાર"', mp.some((x) => /ઉછીના લીધા \/ આપ્યા/.test(x)) && mp.includes('+ ધીરનાર'), mp);
  await m.evaluate(() => closeAllSheets());
  ok('none of the owner\'s lenders, loans or interest reach his phone', await m.evaluate(() => !S.rec.has('zzLN') && !S.rec.has('zzL1') && !S.rec.has('zzL2') && !recs('exp').some((r) => r.c === 'int')));
  await view(m, 'party', { party: '', pk: '' });
  ok('his પાર્ટી tab: no lender yet, and it says the owner\'s loans are not shown', /હજી કોઈ ધીરનાર નથી/.test(await vc(m)) && /Owner ના ઉછીના અહીં દેખાતા નથી/.test(await vc(m)));
  await m.click('[data-act="party-new"][data-k="lender"]');
  await pause(m);
  await m.fill('#p-n', 'TEST Kantibhai');
  await m.click('[data-act="party-save"]');
  await pause(m, 500);
  const kid = await m.evaluate(() => parties().find((p) => p.n === 'TEST Kantibhai').id);
  ok('he adds his own lender', /-p/.test(kid) && (await m.evaluate((k) => S.rec.get(k).k, kid)) === 'lender', kid);
  await m.click('[data-act="party-open"][data-id="' + kid + '"]');
  await pause(m, 300);
  const macts = await m.$$eval('#vc .chipwrap [data-act="tx-new"]', (els) => els.map((e) => e.textContent.trim()));
  ok('his lender\'s page offers the four loan entries and "+ વ્યાજ ચૂકવ્યું", and no Edit of anything but his own', macts.join('|') === 'ઉછીના લીધા|પાછા આપ્યા|ઉછીના આપ્યા|પાછા મળ્યા|+ વ્યાજ ચૂકવ્યું', macts);
  await m.click('[data-act="tx-new"][data-t="lin"]');
  await pause(m);
  ok('…a loan says it is no site\'s', /ઉછીના કોઈ site ના નથી/.test(await topText(m)));
  await m.fill('#t-a', '50000');
  await m.click('#txb [data-m="bank"]');
  await pause(m, 300);
  await m.click('[data-act="tx-save"]');
  await pause(m, 500);
  await m.click('[data-act="tx-new"][data-t="exp"][data-c="int"]');
  await pause(m);
  await m.fill('#t-a', '1500');
  await m.click('[data-act="tx-save"]');
  await pause(m, 500);
  ok('he notes ₹50,000 borrowed and ₹1,500 interest; his lender shows them', (await sheets(m)) === 0 && /આપવાના ₹50,000 · વ્યાજ ચૂકવ્યું ₹1,500/.test(await vc(m)), (await vc(m)).slice(0, 300));
  await sync(m);
  await sync(a);
  ok('the owner sees the manager\'s lender, loan and interest', await a.evaluate((k) => S.rec.has(k) && recs('lin').some((r) => r.pt === k && r.a === 50000) && recs('exp').some((r) => r.pt === k && r.c === 'int'), kid));
  await view(a, 'party', { site: '', party: '', pk: 'lender' });
  const olist = await vc(a);
  ok('…marked as the manager\'s account ("✍ TEST Manager")', /TEST Kantibhai[\s\S]{0,40}✍ TEST Manager/.test(olist) && /TEST Narshihdada/.test(olist), olist.slice(0, 500));
  ok('…and the owner\'s loan KPI counts both: ₹21,50,000 to give back', /ઉછીના આપવાના\s*₹21,50,000/.test(olist), olist.slice(0, 300));
  await sync(m);
  ok('after another sync the manager still has none of the owner\'s loans', await m.evaluate(() => !S.rec.has('zzL1') && !S.rec.has('zzLN') && recs('lin').length === 1));

  // ================= a trip of his in the owner's bill is locked for him =================
  const mt = await m.evaluate(() => putLocal({ id: newId('t'), t: 'bill', s: 'zzA', d: todayISO(), it: 'snd', q: 8, qu: 'brass', pt: 'zzV', a: 0, veh: 'GJ02AB2001' }, { silent: true }).id);
  await sync(m);
  await sync(a);
  await a.evaluate(() => sheetBillIn('zzV'));
  await pause(a);
  await a.selectOption('#bi-s', 'zzA');
  await pause(a, 400);
  ok('the owner\'s next bill offers the manager\'s trip too', (await a.$$eval('[data-trip]', (els) => els.map((e) => e.dataset.trip))).includes(mt));
  await a.fill('#bi-bn', 'GT/131');
  await a.fill('#bi-a', '12000');
  await a.click('[data-act="billin-save"]');
  await pause(a, 500);
  await sync(a);
  ok('…the bill is in the Sheet with his trip', env.run('JSON.stringify(tabState_("tx"))').includes(mt) && (await a.evaluate((t) => billCover().get(t).bn, mt)) === 'GT/131');
  await m.evaluate((t) => putLocal(Object.assign({}, S.rec.get(t), { n: 'ભીની રેતી' }), { silent: true }), mt);
  await sync(m);
  const after = await m.evaluate((t) => ({ n: S.rec.get(t).n || '', lost: (S.meta.lost || []).map((o) => o.why) }), mt);
  ok('his change of the trip is refused ("બિલમાં"), his phone shows the stored trip and says so', after.n === '' && after.lost.includes('billed'), after);

  ok('no script errors', errors.length === 0, errors);
  console.log('\n' + pass + ' v1.5.0 checks passed');
  await browser.close();
  api.close();
  site.close();
})().catch((e) => {
  console.error('\nFAILED:', e.message);
  process.exit(1);
});
