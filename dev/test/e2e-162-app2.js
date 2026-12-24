// v1.6.2: faults of the app's own forms and lists, mended by edits at the build (munim/app_edits.json).
//  1 material form: a number that cannot be read stops the Save       2 OT 0 on a man with no hajri writes nothing
//  3 a warning that was answered is answered for that amount / person  4 cash over ₹10,000 a day: a gang's payments add up
//  5 party tab: the total is not the search's   6 Report, party: no figure cut   7 settings: an unreadable box stops the Save
//  8 search "1,250"   9 grid opens at today   10 the form is titled by its kind   11 balances not cut by "…"
// 12 "હાજરી ભરી નથી" is not "ગેરહાજર"   13 the owner's cash count says the difference   14 Users: "supervisor"
// 15 the party search keeps the cursor   16 heads: an unreadable number is said   17 a box that is not on the form stops nothing
// Run: DIST=<build> node test/e2e-162-app2.js   (port 8461; SHOTS=<folder> also takes pictures)
const http = require('http');
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');

const DIST = process.env.DIST ? path.resolve(process.env.DIST) : path.join(__dirname, '..', 'dist');
const PORT = Number(process.env.PORT) || 8461;
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.json': 'application/json', '.png': 'image/png', '.woff2': 'font/woff2' };
let pass = 0,
  fail = 0;
const ok = (name, cond, extra) => {
  cond ? pass++ : fail++;
  console.log((cond ? '  ok    ' : '  FAIL  ') + name + (cond || extra === undefined ? '' : ' — ' + JSON.stringify(extra).slice(0, 400)));
};
const D = '2026-12-15';
const R0 = (r) => [{ f: '2000-01-01', r }];
const att = (l, d, v) => ({ id: l + '_' + d, t: 'att', l, s: 's1', d, v });
const SEED = [
  { id: 's1', t: 'site', n: 'DEMO Unjha 66KV S/S', code: 'UNJ', col: 0, st: 'active' },
  { id: 'darvin', t: 'payer', n: 'Darvin', o: 1 },
  { id: 'pw', t: 'payer', n: 'Wallet', o: 2 },
  { id: 'psv', t: 'payer', n: 'Mahesh', o: 3, sv: 'u1' },
  { id: 'settings', t: 'set', div: 2.5, hpd: 8, cats: [], wk: [] },
  { id: 'gS', t: 'gang', n: 'DEMO સેન્ટિંગ ગેંગ', wk: 'cent', s: 's1', md: 'count', pm: 'gang', pt: 'pM', act: true, bsl: [{ f: '2000-01-01', b: 'att' }], sk: [{ k: 'kar', l: 'કારીગર', rates: R0(800) }] },
  { id: 'gK', t: 'gang', n: 'DEMO ખોદકામ', wk: 'khod', s: 's1', md: 'count', pm: 'gang', act: true, bsl: [{ f: '2000-01-01', b: 'att' }], sk: [{ k: 'maj', l: 'મજૂર', rates: R0(500) }] },
  { id: 'lA', t: 'lab', n: 'Arjun', k: 'L', s: 's1', act: true, rates: R0(450) },
  { id: 'lB', t: 'lab', n: 'Bharat', k: 'L', s: 's1', act: true, rates: R0(450) },
  { id: 'lC', t: 'lab', n: 'Chetan', k: 'L', s: 's1', act: true, rates: R0(450) },
  { id: 'lE', t: 'lab', n: 'Eklavya', k: 'L', s: 's1', act: true, rates: R0(450) },
  { id: 'pM', t: 'party', n: 'Manubhai Ramjibhai Prajapati', k: 'mukadam' },
  { id: 'pJ', t: 'party', n: 'Jay Cement Depot', k: 'vendor' },
  { id: 'pS', t: 'party', n: 'Shiv Steel Traders', k: 'vendor' },
  { id: 'pA', t: 'party', n: 'Ambika Sand Supply', k: 'vendor' },
  { id: 'pC', t: 'party', n: 'GETCO', k: 'client' },
  { id: 'b1', t: 'bill', s: 's1', d: '2026-12-02', a: 708800, pt: 'pJ', c: 'mat' },
  { id: 'y1', t: 'pay', s: 's1', d: '2026-12-05', a: 538000, pt: 'pJ', p: 'darvin', m: 'bank' },
  { id: 'b2', t: 'bill', s: 's1', d: '2026-12-02', a: 11512400, pt: 'pS', c: 'mat' },
  { id: 'y2', t: 'pay', s: 's1', d: '2026-12-06', a: 11400000, pt: 'pS', p: 'darvin', m: 'bank' },
  { id: 'b3', t: 'bill', s: 's1', d: '2026-12-03', a: 29400, pt: 'pA', c: 'mat' },
  { id: 'e1', t: 'exp', s: 's1', d: '2026-12-10', a: 1250, c: 'dsl', p: 'psv', m: 'cash', n: 'JCB' },
  { id: 'e2', t: 'exp', s: 's1', d: '2026-12-11', a: 640.5, c: 'dsl', p: 'psv', m: 'cash', n: 'ગાડી ભાડું' },
  { id: 'x1', t: 'xfer', d: '2026-12-01', a: 20000, p: 'darvin', m: 'bank', p2: 'psv', m2: 'cash' },
  { id: 'o1', t: 'open', d: '2026-12-01', a: 9000, p: 'pw', m: 'cash' },
  { id: 'e3', t: 'exp', s: 's1', d: '2026-12-12', a: 1000, c: 'dsl', p: 'pw', m: 'cash', n: 'wallet' },
  { id: 'e4', t: 'exp', s: 's1', d: '2026-12-14', a: 500, c: 'dsl', p: 'pw', m: 'cash', n: 'wallet' },
  { id: 'gS_2026-12-01', t: 'att', g: 'gS', s: 's1', d: '2026-12-01', c: { kar: 17 } },
  { id: 'gK_2026-12-01', t: 'att', g: 'gK', s: 's1', d: '2026-12-01', c: { maj: 100 } },
  att('lB', D, 1),
  Object.assign(att('lC', D, 1), { oh: 3 }),
  att('lE', D, 0),
];

(async () => {
  const srv = http.createServer((req, res) => {
    const p0 = decodeURIComponent(req.url.split('?')[0]);
    const f = path.join(DIST, p0.endsWith('/') ? p0 + 'index.html' : p0);
    if (!f.startsWith(DIST) || !fs.existsSync(f)) return res.writeHead(404).end('no');
    res.writeHead(200, { 'Content-Type': MIME[path.extname(f)] || 'application/octet-stream' }).end(fs.readFileSync(f));
  });
  await new Promise((r) => srv.listen(PORT, '127.0.0.1', r));
  const browser = await chromium.launch();
  const errors = [];
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, timezoneId: 'Asia/Kolkata', locale: 'en-IN', serviceWorkers: 'block', isMobile: true, hasTouch: true });
  await ctx.addInitScript(() => {
    try {
      if (!localStorage.getItem('mj3')) localStorage.setItem('mj3', JSON.stringify({ set: { wel: 'off' } }));
    } catch (e) {}
  });
  const p = await ctx.newPage();
  p.setDefaultTimeout(5000);
  await p.clock.install({ time: Date.parse(D + 'T10:20:00+05:30') });
  p.on('pageerror', (e) => errors.push(e.message));
  const L = '#sheets .ov:last-child ';
  const wait = (ms) => p.waitForTimeout(ms);
  const err = (id) => p.evaluate((id) => (document.getElementById(id) || {}).textContent || '', id || 't-err');
  const toastT = () => p.evaluate(() => document.querySelector('#toasts').innerText.replace(/\u2060/g, '').replace(/\s+/g, ' '));
  const open = () => p.evaluate(() => UI.sheets.length);
  const view = async (v, s) => {
    await p.evaluate(([v, s]) => {
      closeAllSheets();
      document.querySelector('#toasts').innerHTML = '';
      Object.assign(UI, { grid: false, hg: '', hw: '', party: '', pk: '', rs: '', kt: '', kc: '', site: 's1', date: todayISO(), ym: todayISO().slice(0, 7) }, s || {});
      Object.assign(UI.f, { q: '', pq: '' });
      UI.view = v;
      render();
      scrollTo(0, 0);
    }, [v, s]);
    await wait(150);
  };
  const form = async (init) => {
    await p.evaluate((i) => (closeAllSheets(), (document.querySelector('#toasts').innerHTML = ''), void sheetTx(i)), init);
    await wait(500);
  };
  const save = async (act) => {
    await wait(750); // no double tap
    await p.tap(L + '[data-act="' + (act || 'tx-save') + '"]:not([data-more])');
    await wait(250);
  };
  const last = (pred) => p.evaluate((src) => [...S.rec.values()].filter((r) => !r.x && new Function('r', 'return ' + src)(r)), pred);
  const undo = (pred) => p.evaluate((src) => [...S.rec.values()].filter((r) => !r.x && new Function('r', 'return ' + src)(r)).forEach((r) => putLocal(Object.assign({}, r, { x: true }), { silent: true })), pred);
  const size = async (w, h) => (await p.setViewportSize({ width: w, height: h }), await wait(200));
  const shot = async (n) => {
    if (process.env.SHOTS) await p.screenshot({ path: path.join(process.env.SHOTS, n + '.png'), caret: 'hide' });
  };
  const shots = async (n) => {
    if (!process.env.SHOTS) return;
    for (const [w, h] of [[360, 740], [390, 844]]) {
      await size(w, h);
      await shot(n + '-' + w);
    }
  };
  const part = async (n, f) => {
    try {
      await size(390, 844);
      await f();
    } catch (e) {
      ok(n + ': ran to its end', false, e.message.split('\n')[0]);
    }
  };

  try {
    await p.goto('http://127.0.0.1:' + PORT + '/');
    await p.waitForFunction(() => typeof S !== 'undefined' && S.loaded);
    await p.evaluate((rs) => {
      for (const r of rs) putLocal(Object.assign({}, r), { silent: true });
      render();
    }, SEED);

    await part('1 material', async () => {
      const load = async (init, fills) => {
        await form(Object.assign({ t: 'bill', pt: 'pA', s: 's1' }, init));
        for (const [k, v] of Object.entries(fills)) await p.fill(k, v);
        await save();
      };
      const bad = async (what, init, fills, re) => {
        await load(Object.assign({ ch: 'ZZ1' }, init), fills);
        const n = (await last("r.ch === 'ZZ1'")).length;
        const e = await err();
        ok('material, ' + what + ': not saved, and said', n === 0 && re.test(e) && (await open()) === 1, { n, e });
        await undo("r.ch === 'ZZ1'");
      };
      await bad('second quantity “7,5”', { it: 'snd', q: '1', qu: 'ટ્રીપ', qu2: 'ton' }, { '#m-q2': '7,5' }, /^બીજો જથ્થો ખોટો છે.*comma/);
      await shots('1-q2');
      await bad('second quantity “7 ટન”', { it: 'snd', q: '1', qu2: 'ton' }, { '#m-q2': '7 ટન' }, /^બીજો જથ્થો ખોટો છે/);
      await bad('second quantity “-7”', { it: 'snd', q: '1', qu2: 'ton' }, { '#m-q2': '-7' }, /^બીજો જથ્થો ખોટો છે/);
      await bad('full weight “12o40”', { it: 'snd', q: '1' }, { '#m-wg': '12o40', '#m-wt': '5000' }, /ભરેલું \(gross\) વજન ખોટું છે/);
      await bad('empty weight “50,00”', { it: 'snd', q: '1' }, { '#m-wg': '12040', '#m-wt': '50,00' }, /ખાલી \(tare\) વજન ખોટું છે.*comma/);
      await bad('net weight “7o40”', { it: 'snd', q: '1' }, { '#m-wn': '7o40' }, /ચોખ્ખું \(net\) વજન ખોટું છે/);
      await bad('steel, 8 mm “1,20” beside 10 mm “60”', { it: 'stl' }, { '[data-dia="8"]': '1,20', '[data-dia="10"]': '60' }, /^8 mm ના સળિયાનો આંકડો ખોટો છે/);
      await shots('1-steel');
      await bad('steel, 8 mm “1.20” (it was stored as one bar)', { it: 'stl' }, { '[data-dia="8"]': '1.20', '[data-dia="10"]': '60' }, /^8 mm ના સળિયાનો આંકડો ખોટો છે/);
      await bad('steel, net weight “5,00”', { it: 'stl' }, { '[data-dia="10"]': '60', '#m-wn': '5,00' }, /ચોખ્ખું \(net\) વજન ખોટું છે/);
      const inSight = (id) =>
        p.evaluate((id) => {
          const r = document.getElementById(id).getBoundingClientRect(),
            b = topSheet().querySelector('.sh-b').getBoundingClientRect();
          return r.height > 0 && r.top >= b.top - 1 && r.bottom <= b.bottom + 1;
        }, id);
      await size(360, 740);
      await load({ it: 'snd', q: '1', qu2: 'ton', ch: 'ZZ1' }, { '#m-q2': '7,5' });
      ok('360 px: the message is in sight after Save', (await open()) === 1 && (await inSight('t-err')));
      await shot('1-q2-save-360');
      await undo("r.ch === 'ZZ1'");
      await p.evaluate(() => (closeAllSheets(), sheetSettings()));
      await p.fill('#st-div', '2,5');
      await save('settings-save');
      ok('360 px: the message of Settings too', (await p.locator('#st-err').count()) === 1 && (await inSight('st-err')));
      await shot('7-settings-save-360');
      await size(390, 844);
      // the message is about a box he can see: mended, it goes through
      await load({ it: 'snd', q: '1', qu: 'ટ્રીપ', ch: 'ZZ2', qu2: 'ton' }, { '#m-q2': '7,5' });
      if (await open()) {
        await p.fill('#m-q2', '7.5');
        await save();
      }
      let r = (await last("r.ch === 'ZZ2'"))[0] || {};
      ok('mended, it is saved whole', r.q === 1 && r.q2 === 7.5 && r.qu2 === 'ton', r);
      await load({ it: 'snd', q: '1', qu: 'ટ્રીપ', ch: 'ZZ3' }, { '#m-wg': '૧૨,૦૪૦', '#m-wt': '5000' });
      r = (await last("r.ch === 'ZZ3'"))[0] || {};
      ok('right numbers are stored as before (weights, net as second quantity)', r.wg === 12040 && r.wt === 5000 && r.wn === 7040 && r.q2 === 7040 && r.qu2 === 'kg', r);
      await load({ it: 'stl', ch: 'ZZ4' }, { '[data-dia="8"]': '1,200', '[data-dia="10"]': '2*30' });
      r = (await last("r.ch === 'ZZ4'"))[0] || {};
      ok('…and the bars', r.br && r.br[8] === 1200 && r.br[10] === 60 && r.q === 1260, r);
      // a second quantity typed for sand, then steel is chosen: the box is gone, so nothing is said about it (as before)
      await form({ t: 'bill', pt: 'pA', s: 's1', it: 'snd', ch: 'ZZ5' });
      await p.fill('#m-q2', '7,5');
      await p.evaluate(() => (setMatItem(topSheet().D, 'stl'), (topSheet().D.q2 = '7,5'), renderTxBody(topSheet())));
      await p.fill('[data-dia="10"]', '60');
      await save();
      ok('a box that is no longer on the form stops nothing', (await last("r.ch === 'ZZ5'")).length === 1, await err());
      await undo("/^ZZ/.test(r.ch || '')");
    });

    await part('2 OT', async () => {
      const ot = async (l, h) => {
        await view('hajri', { hw: '_loose' });
        await p.tap('[data-act="atth"][data-l="' + l + '"]');
        await wait(500);
        if (h !== null) await p.fill('#ot-h', h);
        if (l === 'lA' && h === null) await shots('2-ot');
        await size(390, 844);
        await save('atth-save');
        return p.evaluate((l) => {
          const a = attOn(l, todayISO());
          return a && { v: a.v, oh: a.oh || 0 };
        }, l);
      };
      ok('OT, hajri not filled, box empty: nothing written', (await ot('lA', null)) === null && (await open()) === 0);
      await shot('2-after');
      await undo("r.id === 'lA_2026-12-15'");
      ok('OT, hajri not filled, 0: nothing written', (await ot('lA', '0')) === null);
      await undo("r.id === 'lA_2026-12-15'");
      ok('…and no record of him that day at all, deleted or not', await p.evaluate(() => ![...S.rec.values()].some((r) => r.l === 'lA' && r.t === 'att' && !r.x)));
      let a = await ot('lA', '2');
      ok('OT 2, hajri not filled: P (1) + 2, as before', a && a.v === 1 && a.oh === 2, a);
      await undo("r.id === 'lA_2026-12-15'");
      a = await ot('lC', '0');
      ok('0 on a man with OT takes the OT out, as before', a && a.v === 1 && a.oh === 0, a);
      a = await ot('lE', '0');
      ok('0 on a man marked A leaves him A', a && a.v === 0 && a.oh === 0, a);
      await p.evaluate(() => sheetOt('lA'));
      const n1 = await p.innerText(L + '.sh-b > .small.mut');
      await p.evaluate(() => (closeAllSheets(), sheetOt('lB')));
      const n2 = await p.innerText(L + '.sh-b > .small.mut');
      ok('the note says what 0 does, for both', /0 કે ખાલી રાખો તો કંઈ નહીં નોંધાય/.test(n1) && !/નીકળી જશે/.test(n1) && /0 લખો તો OT નીકળી જશે/.test(n2), [n1, n2]);
    });

    await part('3 answers', async () => {
      const N = async () => (await last("r.t === 'upad'")).length;
      // gang gS: 17 × 800 = 13,600 → limit 5,440
      await form({ t: 'upad', g: 'gS', s: 's1', m: 'bank' });
      await p.fill('#t-a', '6000');
      await save();
      ok('6,000 above the limit: asked', (await N()) === 0 && /Limit ₹5,440/.test(await err()), await err());
      await p.fill('#t-a', '60000');
      await save();
      ok('60,000 after it: asked again, not saved', (await N()) === 0 && /Limit ₹5,440/.test(await err()), await err());
      await save();
      const u = await last("r.t === 'upad'");
      ok('the same 60,000 once more: saved', u.length === 1 && u[0].a === 60000 && u[0].g === 'gS', u);
      await undo("r.t === 'upad'");
      // another man: gK's limit is 20,000; a labourer's is 0
      await form({ t: 'upad', g: 'gS', s: 's1', m: 'bank' });
      await p.fill('#t-a', '6000');
      await save();
      await p.selectOption('#t-l', 'l:lA');
      await save();
      ok('the same amount to another man: asked again', (await N()) === 0 && /Limit ₹0/.test(await err()), await err());
      await undo("r.t === 'upad'");
      // cash law: pay in cash 15,000 → 90,000
      const pays = async () => (await last("r.t === 'exp' && r.n === 'ZZlaw'")).length;
      await form({ t: 'exp', c: 'dsl', s: 's1', p: 'pw', m: 'cash', n: 'ZZlaw' });
      await p.fill('#t-a', '15000');
      await save();
      ok('15,000 in cash: warned', (await pays()) === 0 && /₹10,000/.test(await err()), await err());
      await p.fill('#t-a', '90000');
      await save();
      ok('90,000 after it: warned again', (await pays()) === 0 && /₹10,000/.test(await err()), await err());
      await save();
      ok('…and saved on the second tap', (await pays()) === 1);
      await undo("r.n === 'ZZlaw'");
      // the same challan, then another one that is noted too
      await p.evaluate(() => {
        for (const c of ['C1', 'C2']) putLocal({ id: 'zc' + c, t: 'bill', s: 's1', d: '2026-12-08', a: 0, it: 'snd', q: 1, qu: 'ટ્રીપ', pt: 'pA', ch: c }, { silent: true });
      });
      await form({ t: 'bill', it: 'snd', q: '1', qu: 'ટ્રીપ', pt: 'pA', s: 's1' });
      const loads = async () => (await last("r.t === 'bill' && r.d === '" + D + "'")).length;
      await p.fill('#m-ch', 'C1');
      await save();
      ok('challan C1 again: asked', (await loads()) === 0 && /ચલણ C1/.test(await err()), await err());
      await p.fill('#m-ch', 'C2');
      await save();
      ok('changed to C2, noted too: asked again', (await loads()) === 0 && /ચલણ C2/.test(await err()), await err());
      await save();
      ok('…and saved on the second tap', (await loads()) === 1);
      await undo("r.t === 'bill' && (r.d === '" + D + "' || /^zc/.test(r.id))");
    });

    await part('4 cash law', async () => {
      const w = await p.evaluate(() => {
        const mk = (id, o) => Object.assign({ id, t: 'upad', s: 's1', d: todayISO(), a: 6000, p: 'pw', m: 'cash' }, o);
        const two = (o, o2) => {
          putLocal(mk('zz1', o), { silent: true });
          const t = cashLawWarn(mk('zz2', o2 || o));
          putLocal(mk('zz1', Object.assign({ x: true }, o)), { silent: true });
          return t;
        };
        return { gang: two({ g: 'gK' }), lab: two({ l: 'lA' }), others: two({ g: 'gK' }, { g: 'gS' }), day: two({ g: 'gK', d: '2026-12-14' }, { g: 'gK' }), bank: two({ g: 'gK', m: 'bank' }, { g: 'gK' }), one: cashLawWarn(mk('zz3', { g: 'gK' })) };
      });
      ok('two cash advances of 6,000 to one gang on one day: warned', /₹10,000/.test(w.gang), w);
      ok('…to one labourer: warned, as before', /₹10,000/.test(w.lab), w);
      ok('two gangs, two days, or one by bank: no warning', !w.others && !w.day && !w.bank && !w.one, w);
    });

    await part('5 party tab', async () => {
      const tile = () => p.evaluate(() => document.querySelector('#vc .kpi .v').textContent);
      await view('party');
      await p.evaluate(() => (location.hash = '#party')); // as if he had tapped the tab
      await wait(300);
      const all = await tile();
      ok('the total of all', all === '₹3,12,600', all);
      await p.fill('[data-act="pq"]', 'Jay');
      await p.waitForFunction(() => document.querySelectorAll('#vc .list .it').length === 1);
      ok('search “Jay”: one in the list, the total stays', (await tile()) === all, await tile());
      await shots('5-search');
      await size(390, 844);
      await p.fill('[data-act="pq"]', 'અંબિકા');
      await p.waitForFunction(() => !document.querySelectorAll('#vc .list .it').length);
      const t = await p.innerText('#vc');
      ok('a search that finds nobody says so', /આ નામની પાર્ટી મળી નથી/.test(t) && !/હજી કોઈ પાર્ટી નથી/.test(t) && (await tile()) === all, t.slice(0, 300));
      await shots('5-none');
      await size(390, 844);
      await p.fill('[data-act="pq"]', 'Jay');
      await wait(500);
      await p.tap('#tabs a[data-v="kharch"]');
      await wait(300);
      await p.tap('#tabs a[data-v="party"]');
      await wait(300);
      ok('another tab and back: the search is gone', (await p.inputValue('[data-act="pq"]')) === '' && (await p.locator('#vc .list .it').count()) === 5);
      await p.fill('[data-act="pq"]', 'Jay');
      await wait(500);
      await p.tap('#vc .list .it');
      await wait(200);
      await p.tap('[data-act="party-back"]');
      await wait(200);
      ok('a party opened and back: the search is still there', (await p.inputValue('[data-act="pq"]')) === 'Jay');
      await p.evaluate(() => ((UI.f.pq = ''), (UI.pk = 'mukadam'), render()));
      ok('the total of a kind’s tab is of that kind, as before', (await tile()) === '₹0', await tile());
      const none = await p.evaluate(() => {
        const was = parties().map((x) => x.id);
        const rs = was.map((id) => S.rec.get(id));
        rs.forEach((r) => (r.x = true));
        UI.pk = '';
        UI.f.pq = 'zz';
        render();
        const t = document.querySelector('#vc').innerText;
        rs.forEach((r) => delete r.x);
        UI.f.pq = '';
        render();
        return t;
      });
      ok('no party at all: “હજી કોઈ પાર્ટી નથી”, as before', /હજી કોઈ પાર્ટી નથી/.test(none), none.slice(0, 200));
    });

    await part('15 party search, typed', async () => {
      const at = () => p.evaluate(() => { const e = document.activeElement; return { a: e.dataset.act || e.id || e.tagName, v: (document.querySelector('[data-act="pq"], #q') || {}).value, c: e.selectionStart }; });
      const type = async (sel) => {
        await p.tap(sel);
        await p.keyboard.type('Ja');
        await wait(600); // the list is drawn again 0.25 s after the last letter
        const one = await at();
        await p.keyboard.type('y');
        await wait(600);
        return [one, await at()];
      };
      await view('party');
      let [x, y] = await type('[data-act="pq"]');
      ok('party search: after a pause the cursor is still in the box, at the end', x.a === 'pq' && x.v === 'Ja' && x.c === 2, x);
      ok('…and the next letter goes into it', y.a === 'pq' && y.v === 'Jay' && (await p.locator('#vc .list .it').count()) === 1, y);
      await p.evaluate(() => (document.activeElement.blur(), render()));
      ok('drawn again when he is not typing: the box does not take the cursor', (await at()).a !== 'pq', await at());
      await view('kharch');
      [x, y] = await type('#q');
      ok('the search of ખર્ચ, as before', x.a === 'q' && y.a === 'q' && y.v === 'Jay', [x, y]);
    });

    await part('16 heads', async () => {
      await p.evaluate(() => (putLocal({ id: 'lG', t: 'lab', n: 'Tukdi', k: 'G', s: 's1', act: true, rates: [{ f: '2000-01-01', r: 400 }] }, { silent: true }), void 0));
      const set = async (v) => {
        await view('hajri', { hw: '_loose' });
        await p.tap('[data-act="attnum"][data-l="lG"]');
        await wait(400);
        await p.fill('#an-v', v);
        await save('attnum-save');
        return { n: await open(), e: await err('an-err'), a: await p.evaluate(() => (attOn('lG', todayISO()) || {}).v) };
      };
      let r = await set('6,5');
      ok('heads “6,5”: said, nothing written, the box stays', r.n === 1 && /ફક્ત આંકડા લખો.*comma/.test(r.e) && r.a === undefined, r);
      await shots('16-heads');
      await size(390, 844);
      r = await set('');
      ok('heads, empty: said too', r.n === 1 && /ફક્ત આંકડા લખો/.test(r.e) && r.a === undefined, r);
      r = await set('6.5');
      ok('6.5 is written as before', r.n === 0 && r.a === 6.5, r);
      r = await set('0');
      ok('0 too', r.n === 0 && r.a === 0, r);
      await undo("r.l === 'lG' || r.id === 'lG'");
    });

    await part('17 hidden box', async () => {
      await form({ t: 'bill', pt: 'pA', s: 's1', it: 'snd', ch: 'ZZ6' });
      await p.fill('#t-q', '7,5');
      await save();
      ok('first quantity “7,5” on the form: stopped, as before', (await last("r.ch === 'ZZ6'")).length === 0 && /^જથ્થો ખોટો છે/.test(await err()), await err());
      await p.tap(L + '[data-act="mat-it"][data-v="stl"]');
      await wait(200);
      ok('steel chosen: its box is gone', (await p.locator('#t-q').count()) === 0);
      await save();
      ok('no bars, no weight: still nothing to save, and that is said', (await last("r.ch === 'ZZ6'")).length === 0 && /^જથ્થો \/ વજન \/ સળિયા/.test(await err()), await err());
      await p.fill('[data-dia="10"]', '60');
      await save();
      const r = (await last("r.ch === 'ZZ6'"))[0] || {};
      ok('with bars it is saved: the bars, nothing of the hidden box', r.q === 60 && r.br && r.br[10] === 60 && !r.q2, r);
      await undo("r.ch === 'ZZ6'");
    });

    await part('6 report', async () => {
      for (const [w, h] of [[360, 740], [390, 844], [412, 900], [1366, 768]]) {
        await size(w, h);
        await view('report', { rs: 'party' });
        const q = await p.evaluate(() => {
          const box = document.querySelector('#vc .scrollx'),
            B = box.getBoundingClientRect(),
            rg = document.createRange();
          const cut = [...box.querySelectorAll('td')].filter((c) => {
            if (!c.textContent) return false;
            rg.selectNodeContents(c);
            const r = rg.getBoundingClientRect();
            return !r.width || r.right > B.right + 0.5 || r.left < B.left - 0.5;
          });
          const R = [...box.querySelectorAll('tbody tr')].map((tr) => [...tr.cells].filter((c) => c.textContent).map((c) => c.getBoundingClientRect()));
          const hit = R.some((cs) => cs.some((a, i) => cs.some((b, j) => i < j && a.left < b.right - 0.5 && b.left < a.right - 0.5 && a.top < b.bottom - 0.5 && b.top < a.bottom - 0.5)));
          return { cut: cut.map((c) => c.textContent), slide: box.scrollWidth - box.clientWidth, hit, txt: box.querySelector('tbody').textContent };
        });
        ok(w + ' px: every figure of the table whole, nothing on another, no sliding', !q.cut.length && q.slide <= 0 && !q.hit, q);
        ok(w + ' px: the figures are the same', /Jay Cement Depot₹7,08,800₹5,38,000₹1,70,800/.test(q.txt) && /₹1,15,12,400₹1,14,00,000₹1,12,400/.test(q.txt) && /કુલ આપવાના₹3,12,600/.test(q.txt), q.txt);
        await shot('6-party-' + w);
      }
    });

    await part('7 settings', async () => {
      const set = async (h, d) => {
        await p.evaluate(() => (closeAllSheets(), (document.querySelector('#toasts').innerHTML = ''), sheetSettings()));
        await wait(300);
        await p.fill('#st-hpd', h);
        await p.fill('#st-div', d);
        await save('settings-save');
        return { s: await p.evaluate(() => [settings().hpd, settings().div]), e: await err('st-err'), t: await toastT(), n: await open() };
      };
      let r = await set('8', '2,5');
      ok('limit “2,5”: stopped, and said', r.n === 1 && /divisor ખોટો છે.*comma/.test(r.e) && !/save/.test(r.t), r);
      await shots('7-settings');
      r = await set('9', '2,5');
      ok('…and nothing of the two is stored', r.s[0] === 8 && r.s[1] === 2.5, r);
      await p.evaluate(() => putLocal(Object.assign({}, settings(), { hpd: 8, div: 2.5 }), { silent: true }));
      r = await set('8', '0');
      ok('limit 0: stopped', r.n === 1 && /divisor ખોટો છે/.test(r.e), r);
      r = await set('8,5', '2.5');
      ok('hours “8,5”: stopped with an error line', r.n === 1 && /કલાક ખોટા છે/.test(r.e) && r.s[0] === 8, r);
      r = await set('૯', '3');
      ok('right numbers are saved', r.n === 0 && r.s[0] === 9 && r.s[1] === 3 && /Settings save/.test(r.t), r);
      await p.evaluate(() => putLocal(Object.assign({}, settings(), { hpd: 8, div: 2.5 }), { silent: true }));
    });

    await part('8 search', async () => {
      const find = async (q) => {
        await view('kharch');
        await p.fill('#q', q);
        await wait(600);
        return p.evaluate(() => [...document.querySelectorAll('#vc .it[data-act="tx-edit"]')].map((e) => e.dataset.id).join());
      };
      for (const q of ['1250', '1,250', '₹1,250', '₹ 1,250', '૧૨૫૦', '૧,૨૫૦', 'Rs 1,250/-', '1,250.00']) ok('ખર્ચ search “' + q + '” finds the entry of 1,250', (await find(q)) === 'e1', await find(q));
      ok('“૬૪૦.૫૦” finds 640.50', (await find('૬૪૦.૫૦')) === 'e2');
      ok('a word finds as before, a comma alone finds nothing', (await find('jcb')) === 'e1' && (await find(',')) === '');
    });

    await part('9 grid', async () => {
      const at = () =>
        p.evaluate(() => {
          const b = document.querySelector('#vc .scrollx'),
            th = [...b.querySelectorAll('thead th')],
            i = UI.ym === '2026-12' ? 15 : 1,
            r = th[i].getBoundingClientRect(),
            B = b.getBoundingClientRect();
          return { x: b.scrollLeft, d: th[i].textContent, seen: r.left >= th[0].getBoundingClientRect().right - 1 && r.right <= B.right + 1 };
        });
      for (const [w, h] of [[360, 740], [390, 844]]) {
        await size(w, h);
        await view('hajri', { grid: true });
        const a = await at();
        ok(w + ' px: the grid opens with today (15) in sight', a.d === '15' && a.seen, a);
        await shot('9-grid-' + w);
      }
      await p.evaluate(() => (document.querySelector('#vc .scrollx').scrollLeft = 40));
      await wait(200);
      await p.evaluate(() => render());
      ok('slid by hand, it stays there when the page is drawn again', (await at()).x === 40, await at());
      await view('hajri', { grid: true, ym: '2026-11' });
      ok('another month opens at its day 1, as before', (await at()).x === 0, await at());
      await size(1366, 768);
      await view('hajri', { grid: true });
      ok('a wide screen: today in sight too', (await at()).seen, await at());
    });

    await part('10 form', async () => {
      const at = () =>
        p.evaluate(() => {
          const c = document.querySelector('#txb .chip.on[data-t]'),
            r = c.getBoundingClientRect(),
            w = c.parentElement.getBoundingClientRect();
          return { h: topSheet().querySelector('.sh-h h3').textContent, c: c.textContent, seen: r.left >= w.left - 1 && r.right <= w.right + 1 };
        });
      await size(360, 740);
      for (const [t, l] of [['exp', 'ખર્ચ'], ['cnt', 'રોકડ ગણતરી'], ['open', 'Opening balance'], ['lrec', 'ઉછીના પાછા મળ્યા'], ['pay', null], ['xfer', 'Transfer']]) {
        await form({ t });
        const a = await at();
        ok('new “' + t + '”: the title is its kind, its chip is lit in sight', a.seen && a.h === a.c && (!l || a.h === l), a);
        if (t === 'cnt') await shots('10-form'), await size(360, 740);
      }
      await form({ t: 'exp' });
      await p.fill('#t-a', '77');
      await p.tap('#txb .chip[data-t="upad"]');
      const a = await at();
      ok('another kind chosen: the title follows, what was typed stays', a.h === a.c && a.c === 'ઉપાડ' && (await p.inputValue('#t-a')) === '77', a);
      await p.evaluate(() => (closeAllSheets(), sheetTx(null, 'e1')));
      ok('an entry opened to edit is “Entry edit”, as before', (await at()).h === 'Entry edit');
    });

    await part('11 lines', async () => {
      for (const [w, h] of [[360, 740], [390, 844]]) {
        await size(w, h);
        for (const [v, s, re] of [['hajri', {}, /ઠેકેદાર/], ['party', { pk: 'due' }, /ઉધાર ₹/]]) {
          await view(v, s);
          const q = await p.evaluate((src) => [...document.querySelectorAll('#vc .it .t2')].filter((e) => new RegExp(src).test(e.textContent)).map((e) => ({ t: e.textContent, cut: e.scrollWidth > e.clientWidth, ws: getComputedStyle(e).whiteSpace })), re.source);
          ok(w + ' px, ' + v + ': the line with the balance is not cut', q.length > 0 && q.every((x) => !x.cut && x.ws === 'normal'), q);
          if (v === 'hajri') ok(w + ' px: its words stand in the order of 1.6.1, the balance last', q.every((x) => / · બાકી ₹13,600$/.test(x.t)), q);
          await shot('11-' + v + '-' + w);
        }
      }
    });

    await part('12 kharchi', async () => {
      await view('hajri', { hw: '_loose' });
      await undo("r.id === 'lA_2026-12-15'");
      await p.evaluate(() => sheetKharchi('_loose'));
      await wait(300);
      const q = await p.evaluate(() => Object.fromEntries([...topSheet().querySelectorAll('.list .it')].map((e) => [e.querySelector('.t1').textContent, [e.querySelector('.t2').textContent, e.querySelector('input').checked]])));
      ok('not filled: “હાજરી ભરી નથી”', q.Arjun[0] === 'હાજરી ભરી નથી', q);
      ok('marked A: “ગેરહાજર”; present: his hajri; the ticks as before', q.Eklavya[0] === 'ગેરહાજર' && q.Bharat[0] === 'હાજરી 1' && !q.Arjun[1] && !q.Eklavya[1] && q.Bharat[1], q);
      await shots('12-kharchi');
    });

    await part('13 count', async () => {
      const cnt = async (pid, a, o) => {
        await view('kharch');
        await form(Object.assign({ t: 'cnt', p: pid, s: 's1' }, o));
        await p.fill('#t-a', a);
        await save();
        return toastT();
      };
      let t = await cnt('pw', '7000');
      ok('he counts 7,000, the books say 7,500: “ફરક −₹500”', /₹7,000 · ફરક −₹500/.test(t), t);
      await shots('13-diff');
      await size(390, 844);
      t = await cnt('pw', '7500');
      ok('7,500: “✔ મળે છે”', /₹7,500 · ✔ મળે છે/.test(t), t);
      t = await cnt('pw', '8000', { d: '2026-12-13' });
      ok('a count of an earlier day is held against that day', /₹8,000 · ✔ મળે છે/.test(t), t);
      t = await cnt('psv', '18109.5');
      ok('a supervisor’s pocket needs no opening balance', /✔ મળે છે/.test(t), t);
      t = await cnt('darvin', '49500');
      ok('no opening balance: that is said, no difference', /Opening balance નાખી નથી, એટલે ફરક કહી ન શકાય/.test(t) && !/ફરક [+−]/.test(t), t);
      await shots('13-none');
      await size(390, 844);
      await form({ t: 'exp', c: 'dsl', s: 's1', p: 'pw', m: 'cash', n: 'ZZt' });
      await p.fill('#t-a', '20');
      await save();
      t = await toastT();
      ok('other entries: the toast as before', /^નોંધાયું: ખર્ચ ₹20 UNDO$/.test(t), t);
      const c = await last("r.t === 'cnt' && r.a === 7000");
      ok('the count is stored as before, nothing else with it', c.length === 1 && Object.keys(c[0]).filter((k) => !['u', 'by', 'w'].includes(k)).sort().join() === 'a,c,d,id,l,m,n,p,pt,s,t', c);
      await undo("r.t === 'cnt' || r.n === 'ZZt'");
    });

    await part('14 users', async () => {
      const tags = await p.evaluate(async () => {
        const mk = (uid, ks, o) => Object.assign({ uid, name: uid, role: 'member', active: true, sites: ['s1'], perms: Object.fromEntries(ks.map((k) => [k, true])), seen: 0 }, o);
        const us = [mk('own', [], { role: 'owner' }), mk('man', PERM_SETS.man), mk('sup', PERM_SETS.sup), mk('supplus', PERM_SETS.sup.concat('upad')), mk('haj', ['att']), mk('off', PERM_SETS.sup, { active: false })];
        const was = Sync.loadUsers;
        Sync.loadUsers = async () => us;
        closeAllSheets();
        await sheetUsers();
        Sync.loadUsers = was;
        return [...topSheet().querySelectorAll('.it .tag')].map((e) => e.textContent).join();
      });
      ok('Users: owner, manager, supervisor, user — the words of the member’s own Cloud screen', tags === 'owner,manager,supervisor,supervisor,user,બંધ', tags);
      await shots('14-users');
    });
    ok('no script error', errors.length === 0, errors);
  } finally {
    await browser.close();
    srv.close();
  }
  console.log(fail ? fail + ' FAILED, ' + pass + ' passed' : pass + ' checks passed');
  process.exit(fail ? 1 : 0);
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
