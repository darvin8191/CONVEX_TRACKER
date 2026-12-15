// End-to-end for v1.2, through the screens: હાજરી tabs (કામ → ગેંગ), gangs by name and by head count, OT hours, the one
// "+" picker, advances / kharchi / measurement bills per gang, the dated way of payment (never counted twice), "કોણે
// આપ્યા" per site, a supervisor's phone, the month grid, report, Excel and the readable Sheet tabs - every figure
// against a shadow calculation written out by hand here (not the app's own functions).
// Run: node test/e2e-v12.js            (SHOTS=/some/dir to keep screenshots)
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
const near = (a, b) => Math.abs(a - b) < 0.005;

(async () => {
  const env = makeEnv();
  const OWNER_KEY = /sh_[0-9a-f]{40}/.exec(env.run('setup_()'))[0];
  const api = http
    .createServer((req, res) => {
      res.setHeader('Access-Control-Allow-Origin', '*');
      if (req.method !== 'POST') return res.writeHead(req.method === 'OPTIONS' ? 405 : 200).end('ok');
      const chunks = []; // whole bytes first: a Gujarati letter can be split between two network chunks
      req.on('data', (c) => chunks.push(c));
      req.on('end', () => setTimeout(() => res.end(env.ctx.doPost({ postData: { contents: Buffer.concat(chunks).toString('utf8') } }).getContent()), 30));
    })
    .listen(8791);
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
    .listen(8084);
  const API = 'http://localhost:8791/exec';
  const APP = 'http://localhost:8084/CONVEX_TRACKER/';

  const browser = await chromium.launch();
  const errors = [];
  const open = async (url) => {
    const ctx = await browser.newContext({ viewport: { width: 360, height: 780 }, deviceScaleFactor: 1, acceptDownloads: true });
    const page = await ctx.newPage();
    page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
    page.on('console', (m) => {
      if (m.type() === 'error' && !/Failed to load resource|net::ERR/.test(m.text())) errors.push('console: ' + m.text());
    });
    await page.goto(url);
    await page.waitForFunction(() => typeof S !== 'undefined' && S.loaded);
    return { ctx, page };
  };
  const synced = (page) => page.waitForFunction(() => Sync.state === 'ok' && Sync.dirty.size === 0 && !Sync.busy, null, { timeout: 20000 });
  const sync = async (page) => {
    await page.evaluate(() => Sync.run());
    await synced(page);
  };
  const go = async (page, v) => {
    await page.evaluate((x) => (location.hash = '#' + x), v);
    await page.waitForTimeout(150);
  };
  const shot = async (page, name) => SHOTS && page.screenshot({ path: path.join(SHOTS, name + '.png') });
  const vc = (page) => page.innerText('#vc');
  // Save; a warning that asks for a second tap (e.g. more than the advance limit) gets it; then the sheet is closed
  const save = async (page, act) => {
    const n0 = await page.evaluate(() => UI.sheets.length);
    await page.click('[data-act="' + act + '"]');
    // closed by the first tap, or (a warning asked for a second tap) by the second; never a blind second click
    const closed = await page.waitForFunction((n) => UI.sheets.length < n, n0, { timeout: 2000 }).then(
      () => true,
      () => false,
    );
    if (!closed) {
      await page.click('[data-act="' + act + '"]');
      await page.waitForFunction((n) => UI.sheets.length < n, n0);
    }
  };
  const labId = (page, n) => page.evaluate((x) => labsAll().find((l) => l.n === x).id, n);
  const gangId = (page, n) => page.evaluate((x) => gangsAll().find((g) => g.n === x).id, n);

  const A = await open(APP);
  const a = A.page;
  const T = await a.evaluate(() => todayISO());
  const T1 = await a.evaluate(() => addDays(todayISO(), -1));
  const ym = T.slice(0, 7);
  const sameMonth = T1.slice(0, 7) === ym;

  // ---- two sites, connected to the Sheet
  for (const [n, c] of [
    ['TEST સાઇટ B', 'TSB'],
    ['TEST સાઇટ A', 'TSA'],
  ]) {
    await a.click(n === 'TEST સાઇટ B' ? '[data-act="site-new"]' : '#fab');
    if (n !== 'TEST સાઇટ B') await a.click('.ov [data-act="site-new"]');
    await a.fill('#s-n', n);
    await a.fill('#s-code', c);
    await save(a, 'site-save');
  }
  await a.waitForFunction(() => sites().length === 2 && !UI.sheets.length);
  const SA = await a.evaluate(() => sites().find((s) => s.code === 'TSA').id);
  const SB = await a.evaluate(() => sites().find((s) => s.code === 'TSB').id);
  await a.evaluate((s) => {
    UI.site = s;
    render();
  }, SA);
  await a.click('[data-act="settings"]');
  await a.click('[data-act="cloud"]');
  await a.fill('#c-url', API);
  await a.fill('#c-key', OWNER_KEY);
  await a.click('[data-act="cloud-connect"]');
  await synced(a);
  await a.evaluate(() => closeAllSheets());
  await a.evaluate(() => putLocal({ id: newId('p'), t: 'party', n: 'TEST મનુભાઈ મુકાદમ', k: 'mukadam' }));

  // ---- હાજરી with no gang yet: the empty page offers a gang
  await go(a, 'hajri');
  ok('no gang yet: the page says how and offers "+ ગેંગ"', /હજી કોઈ ગેંગ નથી/.test(await vc(a)) && !!(await a.$('[data-act="gang-new"]')));

  // ---- gang 1: સેન્ટિંગ → મનુભાઈ, by names, money to the contractor
  await a.click('.tabs1 [data-act="gang-new"]');
  await a.fill('#g-n', 'TEST મનુભાઈ');
  await a.click('[data-grp="wk"] [data-v="sent"]');
  await a.selectOption('#g-pt', { label: 'TEST મનુભાઈ મુકાદમ' });
  await save(a, 'gang-save');
  const GM = await gangId(a, 'TEST મનુભાઈ');
  ok('gang by names saved: work, contractor, paid to the contractor, by hajri', await a.evaluate((g) => {
    const x = gangOf(g);
    return x.wk === 'sent' && x.md === 'names' && x.pm === 'gang' && x.pt && gangBasisOn(x, todayISO()) === 'att' && UI.hg === g;
  }, GM));
  for (const [n, r] of [
    ['TEST Pintu', '700'],
    ['TEST Raju', '600'],
  ]) {
    await a.click('[data-act="lab-new"][data-g="' + GM + '"]');
    ok('new labourer form has the gang chosen', (await a.inputValue('#l-g')) === GM);
    await a.fill('#l-n', n);
    await a.fill('#l-r', r);
    await save(a, 'lab-save');
  }
  const PINTU = await labId(a, 'TEST Pintu'),
    RAJU = await labId(a, 'TEST Raju');

  // ---- gang 2: સેન્ટિંગ → વિનોદ, by head count with bhav per skill
  await a.click('.tabs1 [data-act="gang-new"]');
  await a.fill('#g-n', 'TEST વિનોદ');
  await a.click('[data-grp="md"] [data-v="count"]');
  const rIn = await a.$$('#g-sk .skrow [data-skr]');
  await rIn[0].fill('800'); // કારીગર
  await rIn[1].fill('500'); // મજૂર
  await save(a, 'gang-save');
  const GV = await gangId(a, 'TEST વિનોદ');
  ok('head-count gang saved with dated bhav per skill', await a.evaluate((g) => {
    const x = gangOf(g);
    return x.md === 'count' && skillRateOn(x, 'kar', todayISO()) === 800 && skillRateOn(x, 'maj', todayISO()) === 500 && skillRateOn(x, 'bai', todayISO()) === 0;
  }, GV));

  // ---- gang 3: ભરાઈ → હરેશ, by names, every member paid himself
  await a.click('.tabs1 [data-act="gang-new"]');
  await a.fill('#g-n', 'TEST હરેશ');
  await a.click('[data-grp="wk"] [data-v="bhar"]');
  await a.click('[data-grp="pm"] [data-v="member"]');
  await save(a, 'gang-save');
  const GH = await gangId(a, 'TEST હરેશ');
  await a.click('[data-act="lab-new"][data-g="' + GH + '"]');
  await a.fill('#l-n', 'TEST Kalu');
  await a.fill('#l-r', '550');
  await save(a, 'lab-save');
  const KALU = await labId(a, 'TEST Kalu');

  // ---- the tabs: કામ, then the gangs of that કામ
  await a.click('.tabs1 [data-act="hw"][data-w=""]');
  const t1 = await a.$$eval('.tabs1 .chip', (els) => els.map((e) => e.textContent.trim()));
  ok('first row of tabs: બધા, each કામ with its number of gangs, + ગેંગ', t1.join('|') === 'બધા|સેન્ટિંગ 2|ભરાઈ 1|+ ગેંગ', t1);
  await a.click('.tabs1 [data-act="hw"][data-w="sent"]');
  const t2 = await a.$$eval('.tabs2 .chip', (els) => els.map((e) => e.textContent.trim()));
  ok('second row: the gangs of સેન્ટિંગ only, each with the day\'s hajri (none filled = 0)', t2.length === 2 && /TEST મનુભાઈ · 0/.test(t2[0]) && /TEST વિનોદ · 0/.test(t2[1]), t2);

  // ---- yesterday: both by name P (one tap), head count kar 2 / maj 4
  await a.click('[data-act="date"][data-n="-1"]');
  await a.click('.tabs2 [data-act="hg"][data-g="' + GM + '"]');
  await a.click('[data-act="allpresent"][data-scope="' + GM + '"]');
  await a.click('.tabs2 [data-act="hg"][data-g="' + GV + '"]');
  await a.click('[data-act="gcntnum"][data-g="' + GV + '"][data-k="kar"]');
  await a.fill('#gn-v', '2');
  await save(a, 'gcnt-save');
  await a.click('[data-act="gcntnum"][data-g="' + GV + '"][data-k="maj"]');
  await a.fill('#gn-v', '4');
  await save(a, 'gcnt-save');

  // ---- today: Pintu P, Raju ½ + 4 OT hours; head count = yesterday's, then kar +1, maj +1, kar OT 6 hours
  await a.click('[data-act="datetoday"]');
  await a.click('.tabs2 [data-act="hg"][data-g="' + GM + '"]');
  await a.click('[data-act="att"][data-l="' + PINTU + '"][data-v="1"]');
  await a.click('[data-act="att"][data-l="' + RAJU + '"][data-v="0.5"]');
  await a.click('[data-act="atth"][data-l="' + RAJU + '"]');
  await a.fill('#ot-h', '4');
  await save(a, 'atth-save');
  const rajuRow = await a.innerText('.lab:has([data-l="' + RAJU + '"])');
  ok('OT hours turn into hajri (½ + 4/8 = 1)', /હાજરી 1\b/.test(rajuRow) && /\+4 ક\./.test(rajuRow), rajuRow);
  await a.click('.tabs2 [data-act="hg"][data-g="' + GV + '"]');
  await a.click('[data-act="allpresent"][data-scope="' + GV + '"]');
  await a.click('[data-act="gcnt"][data-g="' + GV + '"][data-k="kar"][data-dv="1"]');
  await a.click('[data-act="gcnt"][data-g="' + GV + '"][data-k="maj"][data-dv="1"]');
  await a.click('[data-act="got"][data-g="' + GV + '"][data-k="kar"]');
  await a.fill('#gn-v', '6');
  await save(a, 'gcnt-save');
  const vDay = await a.evaluate((g) => ({ c: gangAttOn(g, todayISO()).c, oh: gangAttOn(g, todayISO()).oh }), GV);
  ok('head count copied from the last day, then changed: kar 3, maj 5, kar OT 6', JSON.stringify(vDay) === JSON.stringify({ c: { kar: 3, maj: 5 }, oh: { kar: 6 } }), vDay);
  const vNote = await a.innerText('#vc .note:has-text("કુલ")');
  ok('head-count day: 3 + 6/8 + 5 = 8.75 hajri, ₹3,000 + ₹2,500', /કુલ 8\.75 હાજરી/.test(vNote) && /₹5,500/.test(vNote), vNote);
  await shot(a, 'v12-count');

  // ---- not filled = absent: no nagging
  await a.click('.tabs1 [data-act="hw"][data-w=""]');
  const ov0 = await vc(a);
  ok('overview: unfilled gang shows 0 and nobody is asked to fill', !/ભરવાની/.test(ov0) && /ગેરહાજર \(A\) ગણાય/.test(ov0) && /TEST હરેશ[\s\S]*?\n0\b/.test(ov0), ov0.slice(0, 600));
  const kp0 = await a.$$eval('#vc .kpi', (els) => els.map((e) => e.textContent));
  ok('overview: today 2 + 8.75 = 10.75 hajri, ₹1,300 + ₹5,500', kp0.some((t) => /10\.75/.test(t)) && kp0.some((t) => /₹6,800/.test(t)), kp0);
  await a.click('.tabs1 [data-act="hw"][data-w="bhar"]');
  const kaluA = await a.$eval('[data-act="att"][data-l="' + KALU + '"][data-v="0"]', (e) => e.className);
  ok('a labourer not marked shows A (dashed) by default', kaluA === 'a0', kaluA);

  // ---- money to the contractor's gang, from the gang page
  await a.click('.tabs1 [data-act="hw"][data-w="sent"]');
  await a.click('.tabs2 [data-act="hg"][data-g="' + GM + '"]');
  await a.click('[data-act="gupad"][data-g="' + GM + '"]');
  ok('advance form: the gang is chosen, the site is not asked again', (await a.inputValue('#t-l')) === 'g:' + GM && !(await a.isVisible('#t-s').catch(() => false)));
  const payA = await a.$$eval('#txb [data-p]', (els) => els.map((e) => e.textContent.trim()));
  ok('કોણે આપ્યા: only the owner while no user has this site', payA.join() === 'Darvin', payA);
  await a.fill('#t-a', '2000');
  const limWarn = await a.innerText('#txb');
  ok('advance above the limit (₹2,600 ÷ 2.5 = ₹1,040) is warned', /limit ₹1,040/.test(limWarn) || /ઉપાડ limit ₹1,040/.test(limWarn), limWarn.slice(0, 300));
  await save(a, 'tx-save');
  await a.click('.tabs2 [data-act="hg"][data-g="' + GV + '"]');
  await a.click('[data-act="gupad"][data-g="' + GV + '"]');
  await a.fill('#t-a', '3000');
  await save(a, 'tx-save');
  // a gang paid one by one: ખર્ચી to its members at once
  await a.click('.tabs1 [data-act="hw"][data-w="bhar"]');
  await a.click('[data-act="kharchi"][data-scope="' + GH + '"]');
  await a.fill('#k-a', '300');
  await save(a, 'kharchi-save');

  // ---- a measurement bill while the contract gang is paid by hajri: kept to compare, not counted
  await a.click('.tabs1 [data-act="hw"][data-w="sent"]');
  await a.click('.tabs2 [data-act="hg"][data-g="' + GM + '"]');
  await a.click('#fab');
  const pick = await a.$$eval('.ov .pick button', (els) => els.map((e) => e.textContent.trim()));
  ok('the one "+" offers every kind of entry', ['હાજરી', 'ખર્ચ', 'માલ આવ્યો', 'ઉપાડ / ખર્ચી', 'મજૂર હિસાબ ચૂકવ્યો', 'માપ બિલ (ઠેકો)', 'પાર્ટીને ચૂકવ્યા', 'આવક (RA)', 'ઉછીના લીધા / આપ્યા', 'Transfer', 'રોકડ ગણતરી'].every((x) => pick.some((p) => p.endsWith(x))), pick);
  await a.click('.ov [data-act="tx-new"][data-t="mapa"]');
  ok('measurement bill form: the open gang is chosen', (await a.inputValue('#t-l')) === 'g:' + GM);
  await a.fill('#t-q', '200');
  await a.fill('#t-rt', '15');
  await a.click('#txb [data-d="' + T1 + '"]');
  await a.fill('#t-q', '200'); // the input event refreshes the calculation for the new date
  const mc = await a.innerText('#mp-calc');
  ok('measurement bill: 200 sqft × ₹15 = ₹3,000, and it says it is only to compare', /₹3,000/.test(mc) && /ફક્ત સરખામણી/.test(mc), mc);
  await save(a, 'tx-save');
  let gs = await a.evaluate((g) => gangStats(g), GM);
  ok('gang by hajri: the bill is shown (₹3,000) but बाकी = ₹2,600 − ₹2,000', gs.earned === 2600 && gs.byMapa === 3000 && gs.byAtt === 2600 && gs.baki === 600, gs);
  const note1 = await a.innerText('#vc .gcard .note');
  ok('gang page shows both figures', /માપ પ્રમાણે ₹3,000/.test(note1) && /હાજરી પ્રમાણે થાય ₹2,600/.test(note1) && /હાજરી પ્રમાણે ગણ્યું/.test(note1), note1);

  // ---- the owner pays this contract by measurement, from its first day
  await a.click('[data-act="gang-edit"][data-g="' + GM + '"]');
  await a.click('[data-grp="bs"] [data-v="mapa"]');
  await a.click('[data-bf]:has-text("શરૂઆતથી")');
  await save(a, 'gang-save');
  gs = await a.evaluate((g) => gangStats(g), GM);
  ok('by measurement from the start: earned = the bill, hajri only to compare', gs.earned === 3000 && gs.byAtt === 2600 && gs.baki === 1000 && gs.basis === 'mapa', gs);
  ok('…stored as one dated entry from the start', JSON.stringify(await a.evaluate((g) => gangOf(g).bsl, GM)) === JSON.stringify([{ f: '2000-01-01', b: 'mapa' }]));
  const loss = await a.innerText('#vc .gcard .note');
  ok('no "loss on the rate" note while measurement pays more than hajri (₹3,000 > ₹2,600)', !/નુકસાન/.test(loss) && /માપ પ્રમાણે ગણ્યું/.test(loss), loss);
  // the same contract with a lower rate: hajri would pay more, and the page says so
  const lossNote = await a.evaluate((g) => {
    const b = [...S.rec.values()].find((r) => r.t === 'mapa' && r.g === g);
    const keep = Object.assign({}, b);
    putLocal(Object.assign({}, b, { rt: 10, a: 2000 }), { silent: true });
    render();
    const t = document.querySelector('#vc .gcard .note').textContent;
    putLocal(keep, { silent: true });
    render();
    return t;
  }, GM);
  ok('…with ₹10 / sqft (₹2,000 < ₹2,600) it points out the loss and how to pay by hajri', /નુકસાન/.test(lossNote) && /હાજરી પ્રમાણે/.test(lossNote), lossNote);
  // ---- …and by hajri again from today: yesterday stays measurement, today is hajri - each day one way
  await a.click('[data-act="gang-edit"][data-g="' + GM + '"]');
  await a.click('[data-grp="bs"] [data-v="att"]');
  await a.click('[data-bf]:has-text("આજથી")');
  await save(a, 'gang-save');
  gs = await a.evaluate((g) => gangStats(g), GM);
  // shadow: yesterday measurement ₹3,000 (yesterday's hajri ₹1,300 not counted) + today hajri 700 + 1.0 × 600 = ₹1,300
  ok('dated: yesterday by measurement + today by hajri = ₹4,300, never both for a day', gs.earned === 4300 && gs.byAtt === 2600 && gs.byMapa === 3000 && gs.baki === 2300 && gs.days === 4, gs);
  const mixed = await a.innerText('#vc .gcard');
  ok('a mixed account says so: the way of payment with its date, each day by its own way', /માપ પ્રમાણે → હાજરી પ્રમાણે \(.+ થી\)/.test(mixed) && /દરેક દિવસ એ દિવસની રીત પ્રમાણે/.test(mixed), mixed.slice(0, 400));
  const dayKpi = await a.$$eval('#vc .gcard .kpi', (els) => els.map((e) => e.textContent));
  ok('today\'s KPI is the counted labour', dayKpi.some((t) => /આજની મજૂરી₹1,300/.test(t)), dayKpi);

  // ---- a user for site A only: "કોણે આપ્યા" follows who has the site
  await a.click('[data-act="settings"]');
  ok('settings: no free-form payers menu any more; work kinds and hours per hajri instead', !(await a.$('[data-act="payers"]')) && !!(await a.$('[data-act="works"]')) && (await a.inputValue('#st-hpd')) === '8');
  await a.click('[data-act="users"]');
  await a.waitForSelector('[data-act="user-new"]');
  await a.click('[data-act="user-new"]');
  const defPerms = await a.$$eval('[data-uperm].on', (els) => els.map((e) => e.dataset.uperm));
  ok('a new user starts as a supervisor (હાજરી, ખર્ચ, માલ) - manager only when the owner picks it', defPerms.join() === 'att,exp,mat', defPerms);
  await a.click('[data-act="user-preset"][data-set="man"]');
  const manPerms = await a.$$eval('[data-uperm].on', (els) => els.map((e) => e.dataset.uperm));
  ok('the Manager preset ticks all seven', manPerms.length === 7, manPerms);
  await a.click('[data-act="user-preset"][data-set="sup"]');
  await a.fill('#u-n', 'TEST Ramesh');
  const siteChips = await a.$$eval('[data-usite].on', (els) => els.map((e) => e.dataset.usite));
  ok('the open site is chosen for him', siteChips.join() === SA, siteChips);
  await a.click('[data-act="user-save"]');
  await a.waitForSelector('#inv-link');
  const link = await a.inputValue('#inv-link');
  await a.evaluate(() => closeAllSheets());
  await synced(a);
  await a.evaluate(() => sheetTx({ t: 'exp' }));
  const payA2 = await a.$$eval('#txb [data-p]', (els) => els.map((e) => e.textContent.trim()));
  await a.evaluate(() => closeAllSheets());
  await a.evaluate((s) => {
    UI.site = s;
    render();
    sheetTx({ t: 'exp' });
  }, SB);
  const payB = await a.$$eval('#txb [data-p]', (els) => els.map((e) => e.textContent.trim()));
  await a.evaluate((s) => {
    closeAllSheets();
    UI.site = s;
    render();
  }, SA);
  ok('કોણે આપ્યા: site A = Darvin + TEST Ramesh; site B = Darvin only (no one else, no Ankur)', payA2.join() === 'Darvin,TEST Ramesh' && payB.join() === 'Darvin', { payA2, payB });

  // ---- the supervisor's phone
  const B = await open(link);
  const b = B.page;
  await b.click('[data-act="join-yes"]');
  await synced(b);
  await go(b, 'hajri');
  const bt1 = await b.$$eval('.tabs1 .chip', (els) => els.map((e) => e.textContent.trim()));
  ok('supervisor: the same tabs', bt1.join('|') === 'બધા|સેન્ટિંગ 2|ભરાઈ 1|+ ગેંગ', bt1);
  await b.click('.tabs1 [data-act="hw"][data-w="sent"]');
  const bPage = await vc(b);
  ok('supervisor: gang page without any money', /TEST Pintu/.test(bPage) && !/₹/.test(bPage), bPage.slice(0, 400));
  await b.click('.tabs1 [data-act="hw"][data-w="bhar"]');
  await b.click('[data-act="att"][data-l="' + KALU + '"][data-v="1"]');
  await b.click('#fab');
  const bPick = await b.$$eval('.ov .pick button', (els) => els.map((e) => e.textContent.trim()));
  ok('supervisor: the "+" offers only what he may do', bPick.some((x) => x.endsWith('હાજરી')) && bPick.some((x) => x.endsWith('ખર્ચ')) && bPick.some((x) => x.endsWith('માલ આવ્યો')) && !bPick.some((x) => /માપ બિલ|ઉપાડ|આવક|Transfer|ઉછીના/.test(x)), bPick);
  await b.evaluate(() => closeAllSheets());
  await synced(b);
  await sync(a);

  // ---- shadow figures for site A (hpd 8)
  const SH = {
    GM: { earned: 4300, byAtt: 2600, byMapa: 3000, paid: 2000, baki: 2300, days: 4 },
    GV: { earned: 3600 + 5500, paid: 3000, baki: 9100 - 3000, days: 6 + 8.75 },
    GH: { earned: 550, paid: 300, baki: 250, days: 1 },
  };
  const st = await a.evaluate(
    ([gm, gv, gh]) => ({ GM: gangStats(gm), GV: gangStats(gv), GH: gangStats(gh) }),
    [GM, GV, GH],
  );
  for (const k of ['GM', 'GV', 'GH'])
    ok('gang ' + k + ': earned / paid / બાકી / hajri match the shadow', Object.keys(SH[k]).every((f) => near(st[k][f], SH[k][f])), { app: st[k], shadow: SH[k] });
  if (sameMonth) {
    const sm = await a.evaluate(([s, m]) => siteSummary(s, m), [SA, ym]);
    ok('site month: labour earned ₹13,950, paid ₹5,300 (each day one way)', near(sm.labE, 13950) && near(sm.labP, 5300), { labE: sm.labE, labP: sm.labP });
  }

  // ---- month grid: one account per gang, nothing twice
  await go(a, 'hajri');
  await a.click('.tabs1 [data-act="hw"][data-w=""]');
  await a.evaluate((m) => {
    UI.ym = m;
  }, ym);
  await a.click('[data-act="grid"]');
  const grid = await a.evaluate(([s, m]) => gridRows(siteOf(s), m, '').tot, [SA, ym]);
  if (sameMonth) ok('grid totals: earned ₹13,950 / paid ₹5,300 / hajri 2 + 2 + 1 + 14.75', near(grid.earned, 13950) && near(grid.paid, 5300) && near(grid.days, 19.75), grid);
  const gridTxt = await vc(a);
  ok('grid: the contract gang\'s members say "ગેંગ ખાતામાં", the gang has its own line', /ગેંગ ખાતામાં/.test(gridTxt) && /TEST મનુભાઈ — ગેંગ ખાતું/.test(gridTxt), gridTxt.slice(0, 300));
  await a.click('[data-act="grid"]');

  // ---- ખર્ચ tab: type, then gang
  await go(a, 'kharch');
  await a.click('[data-act="range"][data-r="all"]');
  await a.click('.tabs1 [data-act="kt"][data-k="lab"]');
  const k2 = await a.$$eval('.tabs2 .chip', (els) => els.map((e) => e.textContent.trim()));
  ok('ખર્ચ → મજૂરી: second row has each gang', k2.some((x) => /^TEST મનુભાઈ 2$/.test(x)) && k2.some((x) => /^TEST વિનોદ 1$/.test(x)) && k2.some((x) => /^TEST હરેશ 1$/.test(x)), k2);
  await a.click('.tabs2 [data-act="kc"][data-k="' + GM + '"]');
  const kList = await vc(a);
  ok('…one gang: its advance and its measurement bill (counted)', /200 sqft × ₹15/.test(kList) && /ગેંગ: TEST મનુભાઈ/.test(kList) && !/ફક્ત સરખામણી/.test(kList), kList.slice(0, 500));

  // ---- report: labour by gang
  await go(a, 'report');
  await a.click('[data-act="rs"][data-k="lab"]');
  const rl = await vc(a);
  ok('report → મજૂરી: each gang one line, its way of payment named, total બાકી ₹8,650', /TEST મનુભાઈ/.test(rl) && /TEST વિનોદ/.test(rl) && /TEST હરેશ/.test(rl) && /₹8,650/.test(rl), rl.slice(0, 700));

  // ---- Excel
  await a.click('[data-act="rs"][data-k=""]');
  const [dl] = await Promise.all([a.waitForEvent('download'), a.click('[data-act="export-xlsx"]')]);
  const file = path.join(__dirname, '.download-v12-' + Date.now() + '.xlsx');
  await dl.saveAs(file);
  const XLSX = require(path.join(DIST, 'xlsx.full.min.js'));
  const wb = XLSX.read(fs.readFileSync(file));
  fs.unlinkSync(file);
  const xg = XLSX.utils.sheet_to_json(wb.Sheets.Gangs);
  const xm = xg.find((r) => r.Name === 'TEST મનુભાઈ');
  ok('Excel Gangs sheet: the contract gang with both figures and બાકી', xm && xm.Earned === 4300 && xm.ByHajri === 2600 && xm.ByMeasure === 3000 && xm.Baki === 2300 && /^માપ પ્રમાણે → હાજરી પ્રમાણે \(.+ થી\)$/.test(xm.Basis), xm);
  const xa = XLSX.utils.sheet_to_json(wb.Sheets.Attendance);
  const pY = xa.find((r) => r.Labourer === 'TEST Pintu' && r.Date === T1);
  const vT = xa.find((r) => r.Gang === 'TEST વિનોદ' && r.Date === T);
  ok('Excel Attendance: yesterday\'s hajri of the contract gang is "not counted"; head count with OT', pY && /^N/.test(pY.Counted) && vT && vT.TotalHajri === 8.75 && vT.Earned === 5500 && vT.OTHours === 6, { pY, vT });
  const xt = XLSX.utils.sheet_to_json(wb.Sheets.Transactions);
  const xb = xt.find((r) => r.Type === 'માપ બિલ (ઠેકો)');
  ok('Excel Transactions: measurement bill with quantity, rate and "counted"', xb && xb.Qty === 200 && xb.Rate === 15 && xb.Amount === 3000 && xb.Counted === 'Y' && xb.Labourer === 'ગેંગ: TEST મનુભાઈ', xb);

  // ---- the readable Sheet tabs
  await sync(a);
  let mr;
  do mr = env.ctx.doPost({ postData: { contents: JSON.stringify({ k: OWNER_KEY, op: 'mirror' }) } }).getContent();
  while (JSON.parse(mr).ok && !JSON.parse(mr).done);
  const row = (tab, id) => env.sheet(tab).rows.slice(1).find((x) => x[0] === id);
  const sPy = row('Attendance', PINTU + '_' + T1),
    sPt = row('Attendance', PINTU + '_' + T);
  ok('Sheet Attendance: yesterday (measurement) earns nothing and says so; today ₹700', sPy[9] === '' && /માપ પ્રમાણે ઠેકો/.test(sPy[7]) && sPt[9] === 700, { sPy, sPt });
  ok('Sheet Gangs: the dated way of payment', row('Gangs', GM)[6] === 'માપ પ્રમાણે → હાજરી પ્રમાણે (' + T + ' થી)', row('Gangs', GM));
  const kRow = row('Attendance', KALU + '_' + T);
  ok('Sheet Attendance: the supervisor\'s mark with his name', kRow && kRow[9] === 550 && kRow[10] === 'TEST Ramesh', kRow);

  // ---- hours per hajri 8 → 10: every OT figure follows
  await a.click('[data-act="settings"]');
  await a.fill('#st-hpd', '10');
  await a.click('[data-act="settings-save"]');
  const st10 = await a.evaluate(([gm, gv]) => ({ GM: gangStats(gm), GV: gangStats(gv) }), [GM, GV]);
  // shadow: વિનોદ today (3 + 6/10) × 800 + 5 × 500 = 5,380 + yesterday 3,600; મનુભાઈ today 700 + (0.5 + 0.4) × 600 = 1,240 + bill 3,000
  ok('10 hours = 1 hajri: head count and OT re-worked', near(st10.GV.earned, 8980) && near(st10.GM.earned, 4240) && near(st10.GM.byAtt, 2540), st10);
  await a.click('[data-act="settings"]');
  await a.fill('#st-hpd', '8');
  await a.click('[data-act="settings-save"]');

  // ---- work names: a built-in one renamed shows in the tabs
  await a.click('[data-act="settings"]');
  await a.click('[data-act="works"]');
  await a.fill('[data-wk="sent"]', 'TEST સેન્ટીંગ કામ');
  await a.click('[data-act="wk-save"]');
  await a.evaluate(() => closeAllSheets());
  await go(a, 'hajri');
  const t1b = await a.$$eval('.tabs1 .chip', (els) => els.map((e) => e.textContent.trim()));
  ok('renamed work shows in the first row of tabs', t1b.includes('TEST સેન્ટીંગ કામ 2'), t1b);

  // ---- moving a labourer to another gang asks once (his old hajri would move too)
  await a.evaluate((l) => sheetLab(l), PINTU);
  await a.selectOption('#l-g', GH);
  await a.click('[data-act="lab-save"]');
  const mv = await a.textContent('#l-err');
  ok('moving a labourer with hajri to another gang warns first', /ગેંગ બદલશો તો/.test(mv) && (await a.evaluate((l) => S.rec.get(l).g, PINTU)) === GM, mv);
  await a.evaluate(() => closeAllSheets());

  // ---- paying a gang's contractor as a party warns (his labour money belongs on the gang, or it is paid twice)
  const ptW = await a.evaluate((g) => {
    closeAllSheets();
    sheetTx({ t: 'pay', s: UI.site, pt: gangOf(g).pt });
    const t = (document.querySelector('#pt-warn') || {}).textContent || '';
    closeAllSheets();
    return t;
  }, GM);
  ok('a payment to a gang\'s contractor as a party warns that the gang\'s બાકી will not go down', /ગેંગનો ઠેકેદાર છે/.test(ptW) && /બે વાર/.test(ptW), ptW);
  const vendW = await a.evaluate(() => {
    const v = putLocal({ id: newId('p'), t: 'party', n: 'TEST Supplier', k: 'vendor' }, { silent: true });
    sheetTx({ t: 'pay', s: UI.site, pt: v.id });
    const t = (document.querySelector('#pt-warn') || {}).textContent || '';
    closeAllSheets();
    putLocal(Object.assign({}, v, { x: true }), { silent: true });
    return t;
  });
  ok('…a plain supplier gets no such warning', vendW === '', vendW);
  const ledger = await a.evaluate((g) => {
    UI.party = gangOf(g).pt;
    location.hash = '#party';
    render();
    return document.querySelector('#vc').innerText;
  }, GM);
  await a.waitForTimeout(200);
  const ledger2 = await a.innerText('#vc');
  ok('the contractor\'s party page shows his gang\'s labour account (બાકી ₹2,300)', /એની ગેંગ — મજૂરીનો હિસાબ/.test(ledger2) && /TEST મનુભાઈ/.test(ledger2) && /₹2,300/.test(ledger2), ledger2.slice(0, 500));
  await a.click('[data-act="hg"][data-g="' + GM + '"]');
  await a.waitForTimeout(200);
  ok('…and opens that gang\'s page in હાજરી', (await a.evaluate(() => UI.view + '|' + UI.hg)) === 'hajri|' + GM);

  // ---- a gang / labourer / party / site with entries is never deleted (switched off instead); an empty gang is
  await a.click('[data-act="gang-edit"][data-g="' + GM + '"]').catch(async () => a.evaluate((g) => sheetGang(g), GM));
  if (!(await a.$('[data-act="gang-del"]'))) await a.evaluate((g) => sheetGang(g), GM);
  await a.click('[data-act="gang-del"]');
  const gDel = await a.textContent('#g-err');
  ok('a gang with members and entries cannot be deleted - it says to switch it off', /મજૂર અને .* entry છે/.test(gDel) && !!(await a.evaluate((g) => gangOf(g), GM)), gDel);
  await a.evaluate(() => closeAllSheets());
  const blocked = await a.evaluate(
    async ([l, pt, s]) => {
      const out = {};
      const tryDel = async (act, id) => {
        const b = document.createElement('button');
        b.dataset.act = act;
        b.dataset.id = id;
        document.body.appendChild(b);
        b.click();
        await new Promise((r) => setTimeout(r, 80));
        b.click();
        await new Promise((r) => setTimeout(r, 80));
        b.remove();
        return !S.rec.get(id).x;
      };
      out.lab = await tryDel('lab-del', l);
      out.party = await tryDel('party-del', pt);
      out.site = await tryDel('site-del', s);
      return out;
    },
    [PINTU, await a.evaluate((g) => gangOf(g).pt, GM), SA],
  );
  ok('a labourer, a contractor and a site with entries stay (two taps change nothing)', blocked.lab && blocked.party && blocked.site, blocked);
  await a.evaluate(() => {
    const g = putLocal({ id: newId('g'), t: 'gang', n: 'TEST ખાલી ગેંગ', wk: 'chan', s: UI.site, md: 'names', pm: 'gang', bsl: [{ f: '2000-01-01', b: 'att' }], act: true }, { silent: true });
    closeAllSheets();
    sheetGang(g.id);
  });
  await a.waitForTimeout(500); // a person looks at the form first (a tap at the spot of the last tap, just after a form opens, is taken for a double tap)
  await a.click('[data-act="gang-del"]');
  await a.waitForTimeout(800); // a person reads the warning first (since 1.4 a repeat tap within 0.7 s is taken for a double tap)
  await a.click('[data-act="gang-del"]');
  ok('an empty gang deletes after a second tap', await a.evaluate(() => !gangsAll().some((g) => g.n === 'TEST ખાલી ગેંગ')));

  await shot(a, 'v12-end');
  ok('no script errors on either phone', errors.length === 0, errors);
  console.log('\n' + pass + ' v1.2 end-to-end checks passed');
  await browser.close();
  api.close();
  site.close();
})().catch((e) => {
  console.error('\nFAILED:', e.message);
  process.exit(1);
});
