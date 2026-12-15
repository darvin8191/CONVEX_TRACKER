// End-to-end for v1.1: supervisor cash (advance → "મળ્યા" → expenses → cash count), detailed material receipt with
// the steel weight check, duplicate challan, cash-rule warning, owner checks (✔), closed days, history, QR invite,
// material register and the Excel / Sheet Material tabs. Run: node test/e2e-v11.js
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
      req.on('end', () => setTimeout(() => res.end(env.ctx.doPost({ postData: { contents: Buffer.concat(chunks).toString('utf8') } }).getContent()), 60));
    })
    .listen(8788);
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
    .listen(8081);
  const API = 'http://localhost:8788/exec';
  const APP = 'http://localhost:8081/CONVEX_TRACKER/';

  const browser = await chromium.launch();
  const errors = [];
  const open = async (url) => {
    const ctx = await browser.newContext({ viewport: { width: 400, height: 860 }, deviceScaleFactor: 1, acceptDownloads: true });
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
  const sync = async (page) => {
    await page.evaluate(() => Sync.run());
    await synced(page);
    await page.waitForTimeout(150);
  };
  const go = async (page, v) => {
    await page.evaluate((x) => (location.hash = '#' + x), v);
    await page.waitForTimeout(150);
  };
  const shot = async (page, name) => SHOTS && page.screenshot({ path: path.join(SHOTS, name + '.png'), fullPage: true });
  const shotEl = async (page, sel, name) => SHOTS && page.locator(sel).first().screenshot({ path: path.join(SHOTS, name + '.png') });
  const stored = (id) => {
    let best = null;
    for (const name of ['_tx', '_m', '_att'])
      for (const row of env.sheet(name).rows.slice(1)) {
        const r = JSON.parse(row[2]);
        if (r.id === id && (!best || r.u >= best.u)) best = r;
      }
    return best;
  };

  // ================= owner: site, supplier, labourer, cloud =================
  const A = await open(APP);
  const a = A.page;
  await a.click('[data-act="site-new"]');
  await a.fill('#s-n', 'Sankhari 66kV');
  await a.fill('#s-code', 'SNK');
  await a.click('[data-act="site-save"]');
  await a.evaluate(() => {
    putLocal({ id: newId(), t: 'party', n: 'Steel Traders', k: 'vendor' }, { silent: true });
    putLocal({ id: newId(), t: 'party', n: 'Ambaji Sand', k: 'vendor' }, { silent: true });
    putLocal({ id: newId(), t: 'party', n: 'Narsinh dada', k: 'lender' }, { silent: true });
    putLocal({ id: newId(), t: 'lab', n: 'Vinod', k: 'L', s: UI.site, act: true, rates: [{ f: '2000-01-01', r: 650 }] }, { silent: true });
    render();
  });
  await a.click('[data-act="settings"]');
  await a.click('[data-act="cloud"]');
  await a.fill('#c-url', API);
  await a.fill('#c-key', OWNER_KEY);
  await a.click('[data-act="cloud-connect"]');
  await synced(a);

  // ---- a supervisor with his own "site cash"; the invite shows a QR code
  await a.click('[data-act="settings"]');
  await a.click('[data-act="users"]');
  await a.waitForSelector('[data-act="user-edit"]');
  await a.click('[data-act="user-new"]');
  await a.fill('#u-n', 'Ramesh');
  await a.click('[data-act="user-save"]');
  await a.waitForSelector('#inv-link');
  await a.waitForSelector('#inv-qr svg', { timeout: 10000 });
  const link = await a.inputValue('#inv-link');
  const qrBox = await a.$eval('#inv-qr svg', (s) => ({ w: s.getBoundingClientRect().width, paths: s.querySelectorAll('path').length }));
  ok('invite shows a scannable QR code (offline library)', qrBox.w > 150 && qrBox.paths === 1, qrBox);
  await shot(a, 'v11-owner-invite-qr');
  await a.click('[data-act="sheet-close"]');
  const pool = await a.evaluate(() => payers().find((p) => /Ramesh/.test(p.n)));
  ok('his pool is created and marked as a supervisor pool', !!pool && !!pool.sv);

  // ---- owner gives him ₹10,000 cash
  await go(a, 'kharch');
  await plus(a);
  await a.click('[data-t="xfer"]');
  await a.fill('#t-a', '10000');
  await a.click('[data-p="darvin"]');
  await a.click('[data-p2="' + pool.id + '"]');
  await a.fill('#t-n', 'site kharch advance');
  await a.click('[data-act="tx-save"]');
  await sync(a);

  // ================= supervisor =================
  const B = await open(link);
  const b = B.page;
  await b.click('[data-act="join-yes"]');
  await synced(b);
  await b.waitForTimeout(300);
  await go(b, 'kharch');
  let card = await b.innerText('.poolcard');
  ok('his card shows the advance as cash in hand', /મારો હિસાબ/.test(card) && /હાથ પર રોકડ/.test(card) && /₹10,000/.test(card) && /મળ્યા\?/.test(card), card);
  await shot(b, 'v11-member-card');
  await b.click('.poolcard [data-act="pool-ack"]');
  await synced(b);
  ok('"મળ્યા" is stored on the transfer in the Sheet, nothing else changed', (() => {
    const x = env.sheet('_tx').rows.slice(1).map((r) => JSON.parse(r[2])).filter((r) => r.t === 'xfer').sort((p, q) => p.u - q.u).pop();
    return x.ak > 0 && x.a === 10000 && x.n === 'site kharch advance' && x.by === 'owner';
  })());
  card = await b.innerText('.poolcard');
  ok('…and the question is gone from his card', !/મળ્યા\?/.test(card));

  // ---- a steel delivery with the full detail
  await plus(b);
  await b.click('[data-t="bill"]');
  await b.click('[data-act="mat-it"][data-v="stl"]');
  await b.fill('[data-dia="12"]', '100');
  await b.fill('[data-dia="16"]', '20');
  await b.fill('#m-wg', '25000');
  await b.fill('#m-wt', '23560');
  await b.fill('#m-veh', 'gj02ab1234');
  await b.fill('#m-ch', '0045');
  await b.selectOption('#t-pt', { label: 'Steel Traders' });
  await b.click('[data-act="mat-ok"][data-v="1"]');
  await shotEl(b, '#txb', 'v11-member-steel-form');
  const calc = await b.innerText('#m-calc');
  ok('live check: net weight, bars × standard weight, within tolerance', /1,440 kg/.test(calc) && /120 સળિયા/.test(calc) && /1,444.8 kg/.test(calc) && /વજન બરાબર/.test(calc), calc);
  await shot(b, 'v11-member-steel');
  await b.click('[data-act="tx-save"]');
  await synced(b);
  const steel = env.sheet('_tx').rows.slice(1).map((r) => JSON.parse(r[2])).find((r) => r.it === 'stl');
  ok('the receipt reached the Sheet with every detail', !!steel && steel.q === 120 && steel.wn === 1440 && steel.q2 === 1440 && steel.qu2 === 'kg' && steel.veh === 'GJ02AB1234' && steel.ch === '0045' && steel.ok === 1 && steel.br[12] === 100, steel);

  // ---- the same challan again: warned once, saved on the second tap
  await plus(b);
  await b.click('[data-t="bill"]');
  await b.click('[data-act="mat-it"][data-v="stl"]');
  await b.fill('[data-dia="8"]', '50');
  await b.fill('#m-ch', '45'); // same challan, typed differently? no: "45" ≠ "0045" — a different challan
  await b.fill('#m-ch', '0045');
  await b.selectOption('#t-pt', { label: 'Steel Traders' });
  await b.click('[data-act="tx-save"]');
  const dupMsg = await b.innerText('#t-err');
  ok('the same challan of the same supplier is caught before saving', /ચલણ 0045/.test(dupMsg) && /ફરી Save/.test(dupMsg), dupMsg);
  await b.waitForTimeout(800); // a person reads the warning first (since 1.4 a repeat tap within 0.7 s is taken for a double tap)
  await b.click('[data-act="tx-save"]');
  await synced(b);

  // ---- sand without a royalty pass
  await plus(b);
  await b.click('[data-t="bill"]');
  await b.click('[data-act="mat-it"][data-v="snd"]');
  await b.fill('#t-q', '1');
  await b.fill('#m-q2', '3');
  const conv = await b.innerText('#m-calc');
  ok('brass is converted for him (3 brass = 8.5 m³ = 300 cft)', /8.5 m³/.test(conv) && /300 cft/.test(conv), conv);
  await b.fill('#m-veh', 'GJ24T5566');
  await b.selectOption('#t-pt', { label: 'Ambaji Sand' });
  await b.click('[data-act="tx-save"]');
  await synced(b);

  // ---- an expense and a cash count
  await plus(b);
  await b.fill('#t-a', '300');
  await b.click('[data-c="food"]');
  await b.click('[data-act="tx-save"]');
  await synced(b);
  card = await b.innerText('.poolcard');
  ok('cash in hand goes down with his expense (₹9,700)', /₹9,700/.test(card), card);
  await b.click('[data-act="cnt-new"]');
  await b.fill('#cn-a', '9500');
  await b.click('[data-act="cnt-save"]');
  await synced(b);
  card = await b.innerText('.poolcard');
  ok('his count is compared with the books (ફરક −₹200)', /છેલ્લી ગણતરી/.test(card) && /−₹200/.test(card), card);
  await b.click('[data-act="pool-open"]');
  const stmt = await b.innerText('.sh-b');
  ok('his statement lists the advance (✔), expense and running balance', /Advance મળ્યા/.test(stmt) && /₹9,700/.test(stmt) && /ચા-નાસ્તો/.test(stmt), stmt.slice(0, 400));
  await shot(b, 'v11-member-statement');
  await b.click('[data-act="sheet-close"]');

  // ================= owner: warnings, review, register =================
  await sync(a);
  await go(a, 'kharch');
  await plus(a);
  await a.click('[data-t="lin"]');
  await a.selectOption('#t-pt', { label: 'Narsinh dada' });
  await a.fill('#t-a', '2000000');
  await a.click('[data-act="tx-save"]');
  const law = await a.innerText('#t-err');
  ok('a cash loan of ₹20 lakh is warned about (not blocked)', /₹20,000/.test(law) && /દંડ/.test(law) && /ફરી Save/.test(law), law);
  await a.click('[data-m="bank"]');
  await a.click('[data-act="tx-save"]');
  ok('…paid through bank it saves on the next tap', (await a.$('#t-a')) === null || !(await a.isVisible('#t-a')));
  await go(a, 'report');
  await a.click('[data-act="rs"][data-k="cash"]');
  let rep = await a.innerText('#vc');
  await a.click('[data-act="rs"][data-k="mat"]');
  rep += '\n' + (await a.innerText('#vc'));
  ok('report: supervisor pool with cash in hand and count difference', /Supervisor ખાતાં/.test(rep) && /Ramesh/.test(rep) && /₹9,700/.test(rep) && /ફરક −₹200/.test(rep), rep.match(/Supervisor ખાતાં[\s\S]{0,200}/));
  ok('report: material register with items, parties and flags', /માલ રજિસ્ટર/.test(rep) && /સળિયા \(TMT\)/.test(rep) && /રેતી/.test(rep) && /રોયલ્ટી પાસ નથી/.test(rep) && /ચલણ 0045 બે વાર/.test(rep), rep.match(/માલ રજિસ્ટર[\s\S]{0,600}/));
  await shot(a, 'v11-owner-report');
  await shotEl(a, '.card:has-text("Supervisor ખાતાં")', 'v11-owner-supervisors');
  await shotEl(a, '.card:has-text("માલ રજિસ્ટર")', 'v11-owner-register');

  // ---- review: one tap checks a day's supervisor entries
  await go(a, 'kharch');
  const before = await a.innerText('#vc');
  ok('owner sees which entries still need a check', /ચકાસવાની/.test(before) && /ચકાસો/.test(before));
  await a.click('[data-act="day-verify"]');
  await sync(a);
  const memberExp = env.sheet('_tx').rows.slice(1).map((r) => JSON.parse(r[2])).filter((r) => r.c === 'food').sort((p, q) => p.u - q.u).pop();
  ok('the day\'s supervisor entries are checked in the Sheet', memberExp.vf > 0);
  await sync(b);
  await b.click('[data-act="tx-edit"] >> text=ચા-નાસ્તો');
  const view = await b.innerText('.sh-b');
  ok('on his phone the checked entry opens read-only with the reason', /ચકાસી લીધી/.test(view) && (await b.$('[data-act="tx-save"]')) === null, view);
  await b.click('[data-act="sheet-close"]');

  // ---- history of that entry
  await a.click('[data-act="tx-edit"] >> text=ચા-નાસ્તો');
  await a.click('[data-act="tx-hist"]');
  await a.waitForSelector('.hist');
  const hist = await a.innerText('.sh-b >> nth=-1');
  ok('history shows who entered it and the check', /Ramesh/.test(hist) && /ચકાસ્યું/.test(hist), hist);
  await a.evaluate(() => closeAllSheets());

  // ---- closed days: owner closes up to yesterday
  await a.evaluate(() => {
    const s = sites()[0];
    putLocal(Object.assign({}, s, { lk: addDays(todayISO(), -1) }));
  });
  await sync(a);
  await sync(b);
  await go(b, 'hajri');
  await b.click('[data-act="date"][data-n="-1"]');
  const n0 = env.sheet('_att').getLastRow();
  await b.click('[data-act="att"][data-v="1"]');
  await b.waitForTimeout(300);
  ok('a closed day cannot be marked on his phone', /બંધ/.test(await b.innerText('#toasts')) && (await b.evaluate(() => Sync.dirty.size)) === 0 && env.sheet('_att').getLastRow() === n0);
  await b.click('[data-act="datetoday"]');
  await b.click('[data-act="att"][data-v="1"]');
  await synced(b);
  ok('today is still open', env.sheet('_att').getLastRow() === n0 + 1);

  // ---- a client RA bill: gross, deductions, net; later the retention comes back
  await a.evaluate(() => putLocal({ id: newId(), t: 'party', n: 'GETCO', k: 'client' }));
  await go(a, 'kharch');
  await plus(a);
  await a.click('[data-t="inc"]');
  await a.click('[data-act="mat-tog"][data-v="showRa"]');
  await a.fill('#r-ra', 'RA-3');
  await a.fill('#r-gs', '1000000');
  await a.fill('[data-ded="tds"]', '20000');
  await a.fill('[data-ded="gst"]', '20000');
  await a.fill('[data-ded="ret"]', '50000');
  const rc = await a.innerText('#r-calc');
  ok('RA bill: gross − deductions shown live (₹9,10,000)', /₹9,10,000/.test(rc), rc);
  await a.selectOption('#t-pt', { label: 'GETCO' });
  await a.click('[data-m="bank"]');
  await a.click('[data-act="tx-save"]');
  const inc = await a.evaluate(() => [...S.rec.values()].find((r) => r.t === 'inc' && r.ra === 'RA-3'));
  ok('…saved with net as the amount and every deduction', inc && inc.a === 910000 && inc.gs === 1000000 && inc.dd.ret === 50000 && inc.dd.tds === 20000, inc);
  await plus(a);
  await a.click('[data-t="inc"]');
  await a.fill('#t-a', '50000');
  await a.click('[data-act="mat-tog"][data-v="showRa"]');
  await a.check('#r-rel');
  await a.selectOption('#t-pt', { label: 'GETCO' });
  await a.click('[data-m="bank"]');
  await a.click('[data-act="tx-save"]');
  await go(a, 'party');
  await a.click('[data-act="party-open"] >> text=GETCO');
  const led = await a.innerText('#vc');
  await shotEl(a, '#vc', 'v11-owner-client-ledger');
  ok('client ledger: gross, net received, deductions; retention back to zero', /₹10,00,000/.test(led) && /₹9,60,000/.test(led) && /TDS ₹20,000/.test(led) && !/Retention \/ SD બાકી/.test(led), led.slice(0, 300));
  await a.click('[data-act="party-back"]');
  await go(a, 'report');
  await a.click('[data-act="rs"][data-k=""]');
  ok('report: TDS deducted this financial year', /TDS \/ GST-TDS કપાયા/.test(await a.innerText('#vc')));
  await sync(a);

  // ---- readable Sheet tab and Excel
  await a.click('[data-act="settings"]');
  await a.click('[data-act="cloud"]');
  await a.click('[data-act="mirror"]');
  await a.waitForFunction(() => /update થઈ ગઈ/.test(document.querySelector('#toasts').textContent), null, { timeout: 15000 });
  const mat = env.sheet('Material').rows.slice(1);
  ok('Sheet Material tab: one row per vehicle, challan kept as "0045"', mat.length === 3 && mat.some((r) => r[10] === '0045' && r[9] === 'GJ02AB1234' && r[16] === 1444.8), mat.map((r) => r.slice(3, 12)));
  await a.evaluate(() => closeAllSheets());
  await go(a, 'report');
  const [dl] = await Promise.all([a.waitForEvent('download'), a.click('[data-act="export-xlsx"]')]);
  const file = path.join(__dirname, '.download-' + Date.now() + '.xlsx');
  await dl.saveAs(file);
  const XLSX = require(path.join(DIST, 'xlsx.full.min.js'));
  const wb = XLSX.read(fs.readFileSync(file));
  const ms = XLSX.utils.sheet_to_json(wb.Sheets.Material);
  ok('Excel has a Material sheet with flags', wb.SheetNames.includes('Material') && ms.length === 3 && ms.some((r) => /રોયલ્ટી/.test(r.Flags || '')) && ms.some((r) => r.ExpectedKg === 1444.8), ms.map((r) => r.Flags));
  fs.unlinkSync(file);

  ok('no script errors in either app', errors.length === 0, errors);
  console.log('\n' + pass + ' v1.1 end-to-end checks passed');
  await browser.close();
  api.close();
  site.close();
})().catch((e) => {
  console.error('\nFAILED:', e.message);
  process.exit(1);
});
