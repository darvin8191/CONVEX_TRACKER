// v1.6.1 through the screen: what મુનિમજી stores, and how he may lose or spoil it (audit A1, findings 2-5, 8-12, 14, 15).
// The build of DIST (or dist/) on 127.0.0.1:8361, the Sheet's real script on the Google mock behind POST /exec, clock 22 Dec 2026.
// Run: DIST=<build> node test/e2e-161-safe.js      SHOT=<folder>: pictures of the changed screens at 360x740 and 390x844
'use strict';
const http = require('http');
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');
const { makeEnv } = require('./gas-mock');
const DIST = process.env.DIST ? path.resolve(process.env.DIST) : path.join(__dirname, '..', 'dist');
const SHOT = process.env.SHOT || '';
const SEED = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'munim', 'tests', 'seed.json'), 'utf8'));
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.json': 'application/json', '.png': 'image/png', '.woff2': 'font/woff2' };
const S1 = 'mxo6yu9v9rqpbo';
const PORT = 8361;
let pass = 0;
const bad = [];
const ok = (name, cond, extra) => {
  if (cond) pass++;
  else bad.push(name);
  console.log((cond ? '  ok  ' : '  BAD ') + name + (cond || extra === undefined ? '' : ' — ' + JSON.stringify(extra).slice(0, 700)));
};
/* eslint-disable no-undef */
(async () => {
  const env = makeEnv();
  const OFF = Date.now() - Date.parse('2026-12-22T10:30:00+05:30');
  env.run('(function(){var RD=Date,OFF=' + OFF + ';function FD(){var a=Array.prototype.slice.call(arguments);if(!(this instanceof FD))return new RD(RD.now()-OFF).toString();return a.length?new(Function.prototype.bind.apply(RD,[null].concat(a)))():new RD(RD.now()-OFF);}FD.now=function(){return RD.now()-OFF;};FD.UTC=RD.UTC;FD.parse=RD.parse;FD.prototype=RD.prototype;globalThis.Date=FD;})()');
  const KEY = /sh_[0-9a-f]{40}/.exec(env.run('setup_()'))[0];
  const srv = http.createServer((req, res) => {
    if (req.method === 'POST') {
      const q = [];
      req.on('data', (c) => q.push(c));
      req.on('end', () => {
        const a = env.ctx.doPost({ postData: { contents: Buffer.concat(q).toString('utf8') } }).getContent();
        res.writeHead(200, { 'Content-Type': 'text/plain; charset=utf-8', 'Access-Control-Allow-Origin': '*' }).end(a);
      });
      return;
    }
    let p = decodeURIComponent(req.url.split('?')[0]);
    if (p.endsWith('/')) p += 'index.html';
    const f = path.join(DIST, p);
    if (!f.startsWith(DIST) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) return res.writeHead(404).end('no');
    res.writeHead(200, { 'Content-Type': MIME[path.extname(f)] || 'application/octet-stream', 'Cache-Control': 'no-store' }).end(fs.readFileSync(f));
  });
  await new Promise((r) => srv.listen(PORT, '127.0.0.1', r));
  const U = 'http://127.0.0.1:' + PORT;
  const more = [
    { id: 'site2', t: 'site', n: 'TEST Khoraj 220kV S/S', code: 'KHR', col: 2, st: 'active', cl: '' },
    { id: 'lfK9', t: 'lab', n: 'TEST Chhagan', k: 'L', s: S1, act: true, ph: '', rates: [{ f: '2000-01-01', r: 500 }], g: 'lfGK' },
    { id: 'zzP', t: 'party', n: 'TEST Zed Traders', k: 'vendor', ph: '' },
  ].concat(
    [['L1', '2026-12-08', 5], ['L2', '2026-12-10', 5.5], ['L3', '2026-12-15', 6]].map(([i, d, q]) => ({ id: 'zz' + i, t: 'bill', d, a: 0, s: S1, n: '', p: '', m: '', c: 'mat', pt: 'lfV3', l: '', it: 'snd', q, qu: 'brass' })),
  );
  const recs = SEED.concat(more.map((r) => Object.assign({ u: 1766000000000, by: 'owner', w: 'owner' }, r)));
  for (let i = 0; i < recs.length; i += 400) env.call({ k: KEY, op: 'sync', recs: recs.slice(i, i + 400), since: {} });
  const browser = await chromium.launch({ executablePath: fs.existsSync('/usr/bin/google-chrome') ? '/usr/bin/google-chrome' : undefined, args: ['--no-sandbox'] });
  const errors = [];
  const synced = (p) => p.waitForFunction(() => Sync.state === 'ok' && !Sync.dirty.size && !Sync.busy, null, { timeout: 60000 });
  const sync = async (p) => {
    await p.evaluate(() => Sync.run());
    await synced(p);
  };
  async function device(name) {
    const c = await browser.newContext({ viewport: { width: 390, height: 844 }, timezoneId: 'Asia/Kolkata', locale: 'en-IN', serviceWorkers: 'block', isMobile: true, hasTouch: true });
    await c.route((u) => /^https?:$/.test(u.protocol) && u.hostname !== '127.0.0.1', (r) => r.abort().catch(() => {}));
    await c.addInitScript(() => {
      try {
        if (!localStorage.getItem('mj3')) localStorage.setItem('mj3', JSON.stringify({ set: { wel: 'off' } }));
      } catch (e) {}
    });
    const p = await c.newPage();
    await p.clock.install({ time: Date.now() - OFF });
    p.on('pageerror', (e) => errors.push(name + ': ' + e.message));
    await p.goto(U + '/index.html');
    await p.waitForFunction(() => typeof S !== 'undefined' && S.loaded);
    await p.evaluate(() => sheetCloud());
    await p.fill('#c-url', U + '/exec');
    await p.fill('#c-key', KEY);
    await p.tap('[data-act="cloud-connect"]');
    await p.waitForFunction(() => Sync.state === 'ok' && !Sync.dirty.size && !Sync.busy && S.rec.size > 2000, null, { timeout: 120000 });
    await p.evaluate((s) => {
      closeAllSheets();
      setSite(s);
      window.B = {
        // the entries (his papers left out), to see what a Save wrote and to put it back
        snap: () => Object.fromEntries([...S.rec.values()].filter((r) => r.t !== 'mud').map((r) => [r.id, JSON.stringify(r)])),
        mark: () => (B.s0 = B.snap()),
        since: () => Object.entries(B.snap()).filter(([k, v]) => B.s0[k] !== v).map(([, v]) => JSON.parse(v)),
        back: () => {
          for (const r of B.since()) {
            if (B.s0[r.id]) S.rec.set(r.id, JSON.parse(B.s0[r.id]));
            else S.rec.delete(r.id);
            Sync.dirty.delete(r.id);
          }
        },
      };
    }, S1);
    return p;
  }
  const a = await device('phone');
  const ev = (f, x) => a.evaluate(f, x);
  /** The line in his box, on a clean sheet; what is there is put back to the books as they were. */
  const say = async (line, pre) => {
    await ev((pre) => {
      if (B.s0) B.back();
      closeAllSheets();
      munimClear(null);
      B.mark();
      if (pre) (0, eval)(pre);
      render();
    }, pre || '');
    await a.waitForTimeout(60);
    await a.locator('.mj-fab').first().tap();
    await a.waitForSelector('#mu-t');
    await a.waitForTimeout(300);
    await a.fill('#mu-t', line);
    await a.waitForTimeout(450);
  };
  const chip = async (k, v) => {
    const x = a.locator('[data-mu="pick"][data-k="' + k + '"]' + (v ? '[data-v^="' + v + '"]' : ''));
    if (!(await x.count())) return false;
    await x.first().scrollIntoViewIfNeeded();
    await x.first().tap();
    await a.waitForTimeout(200);
    return true;
  };
  const box = async (k, v) => {
    if (!(await a.locator('#mu-r [data-mf="' + k + '"]').count())) await a.locator('[data-mu="more"]').first().tap();
    const f = a.locator('#mu-r [data-mf="' + k + '"]').first();
    await f.fill(v);
    await f.dispatchEvent('change');
    await a.waitForTimeout(150);
  };
  const save = async () => {
    await a.tap('#mu-s', { force: true });
    await a.waitForTimeout(750);
  };
  const saved = () => ev(() => B.since().filter((r) => !r.x));
  const sheet = () => ev(() => (topSheet() ? topSheet().innerText : ''));
  const toastT = () => ev(() => (document.querySelector('#toasts .toast span') || {}).textContent || '');
  const shot = async (n) => {
    if (!SHOT) return;
    for (const [w, h] of [[360, 740], [390, 844]]) {
      await a.setViewportSize({ width: w, height: h });
      await a.waitForTimeout(250);
      await a.screenshot({ path: path.join(SHOT, n + '_' + w + '.png') });
    }
  };
  const block = async (name, f) => {
    try {
      await f();
    } catch (e) {
      ok(name + ': ran to the end', false, String(e.message).split('\n')[0]);
    }
  };

  // ---------- A1-2
  await block('A1-2', async () => {
    await say('');
    // an example put where the foot comes: two taps on one spot
    const at = async () => {
      await ev(() => {
        const c = document.querySelector('#mu-r [data-mu="ex"]').cloneNode(true);
        c.dataset.x = 'ડીઝલ 2000';
        c.id = 'zzc';
        c.style.cssText = 'position:fixed;left:40px;bottom:20px;z-index:9';
        document.querySelector('#mu-r').appendChild(c);
      });
      const r = await a.locator('#zzc').boundingBox();
      return [r.x + r.width / 2, r.y + r.height / 2];
    };
    const [x, y] = await at();
    await a.touchscreen.tap(x, y);
    await a.waitForTimeout(250);
    ok('A1-2 the first tap made a card that is ready, Save is under the finger', await ev(([x, y]) => MuS.res && MuS.res.drafts.length === 1 && muReady(MuS.res.drafts[0]) && !!document.elementFromPoint(x, y).closest('#mu-s'), [x, y]));
    await a.touchscreen.tap(x, y);
    await a.waitForTimeout(300);
    ok('A1-2 the second tap 250 ms later saves nothing', (await saved()).length === 0, await saved());
    await a.waitForTimeout(500);
    await save();
    ok('A1-2 a tap after that moment saves', (await saved()).length === 1);
    await say('ડીઝલ 2000');
    await ev(() => document.querySelector('#mu-s').click());
    ok('A1-2 a click made by a script saves nothing', (await saved()).length === 0);
    await save();
    ok('A1-2 what he typed is saved by the first tap', (await saved()).length === 1);
  });
  // ---------- A1-3
  await block('A1-3', async () => {
    const T = await ev(() => [CH_T.undoNow, CH_T.noSaved]).catch(() => ev(() => Array.from({ length: 40 }, () => [chatSay('undoNow'), chatSay('noSaved')])));
    ok('A1-3 his sentences say where UNDO is', !/નીચે UNDO/.test(JSON.stringify(T)) && /ઉપર UNDO દબાવો/.test(JSON.stringify(T)), T.slice(0, 2));
  });
  // ---------- A1-4
  await block('A1-4', async () => {
    await say('');
    await ev(() => {
      closeAllSheets();
      mudPut('tn', { name: 'ZZ tender', est: 100, res: 'pending' }, { id: 'zzT', d: '2027-01-15' });
      mudPut('dt', { label: 'ZZ તારીખ', d: '2027-02-01', s: UI.site, note: '' }, { id: 'zzD', s: UI.site, d: '2027-02-01' });
      mudPut('firm', { n: 'ZZ Firm', def: true }, { id: 'zzF' });
      mudPut('fday', { n: 'ZZ દિવસ', md: '03-04', y: 0 }, { id: 'zzE' });
      mudPut('norm', { use: 1, n: { zz: 1 }, t: {} }, { id: 'zzN' });
      mudPut('lt', { firm: 'zzF', site: UI.site, tpl: 1, lang: 'en', ref: 'ZZ/1', d: '2026-12-20', to: 'ZZ', sub: 'ZZ letter', body: 'x', encl: '', x: { f: {}, rs: [] } }, { id: 'zzL', s: UI.site });
      mudPut('hmr', { mc: 'JCB', d: '2026-12-20', a: 1, b: 5 }, { id: 'zzH', s: UI.site, d: '2026-12-20' });
      mudPut('inv', { no: 'ZZ/1', d: '2026-12-20', cn: 'ZZ', taxable: 100, gstp: 18, kind: 'cs', site: UI.site }, { id: 'zzI', s: UI.site });
      muMuSave(Object.assign(muMu(), { yad: [{ id: 'zzY', x: 'ZZ વીમો', d: addDays(todayISO(), 5), n: 2 }] }));
    });
    const gone = (id) => ev((id) => (id === 'zzY' ? !muMu().yad.some((y) => y.id === id) : !!(S.rec.get(id) || {}).x), id);
    const L = [
      ['tender', 'zzT', "sheetTn('zzT')", '[data-of="tenders:del"]'],
      ['date', 'zzD', "MO.open('dts')", '[data-of="dts:del"][data-v="zzD"]'],
      ['firm', 'zzF', "sheetFirm('zzF')", '[data-of="firm:del"]'],
      ['own festival day', 'zzE', "MO.open('fest')", '[data-of="fest:del"][data-v="zzE"]'],
      ['norms', 'zzN', 'sheetUseNorm()', '[data-of="use:nreset"]'],
      ['letter', 'zzL', "MO.open('ltr')", '[data-of="ltr:del"][data-v="zzL"]'],
      ['meter note', 'zzH', "camHmSheet('zzH')", '[data-of="cam:hdel"]'],
      ['invoice', 'zzI', "MO.open('inv')", '[data-of="inv:del"][data-v="zzI"]'],
      ['reminder', 'zzY', "sheetYaadEdit(muMu().yad.find((y) => y.id === 'zzY'))", '[data-mh="ydel"]'],
    ];
    for (const [n, id, open, sel] of L) {
      await ev((o) => {
        closeAllSheets();
        (0, eval)(o);
      }, open);
      await a.waitForTimeout(350);
      const b = a.locator(sel).first();
      if (!(await b.count())) {
        ok('A1-4 ' + n + ': its button', false, (await sheet()).slice(0, 200));
        continue;
      }
      const t0 = await b.textContent();
      await b.scrollIntoViewIfNeeded();
      await b.tap();
      await a.waitForTimeout(100);
      const asked = !(await gone(id)) && (await b.count()) && (await b.textContent()) === 'ચોક્કસ કાઢવું?';
      ok('A1-4 ' + n + ': the first tap only asks', asked);
      if (!asked) continue;
      await shot('del_' + id);
      await ev(() => topSheet().querySelector('.sh-h h3').click());
      ok('A1-4 ' + n + ': a tap elsewhere puts the button back', (await b.textContent()) === t0, await b.textContent());
      await b.evaluate((x) => (x.click(), x.click())); // a double tap
      ok('A1-4 ' + n + ': a double tap does not remove', !(await gone(id)));
      await a.waitForTimeout(450);
      await b.tap();
      await a.waitForTimeout(150);
      ok('A1-4 ' + n + ': the second tap removes', await gone(id));
    }
    // the RA bill's button (a bill needs a BOQ and measurements first): by the same rule
    ok('A1-4 RA bill too', await ev(() => typeof MUD_DEL === 'string' && /ra:del/.test(MUD_DEL)).catch(() => false));
  });
  // ---------- A1-5
  await block('A1-5', async () => {
    const no = [];
    for (const [line, pick] of [['ડીઝલ 2000'], ['Mukesh હાજર'], ['મનુભાઈને 500 ફૂટ 45 ના ભાવે આપ્યા'], ['ગોવિંદની ગેંગમાં દરેકને 500 આપ્યા'], ['Banas Sand નું બિલ 45600 આવ્યું', 'all']])
      for (const d of ['', '0026-12-22']) {
        await say(line);
        if (pick) await chip('into', pick);
        await box('d', d);
        const t = await sheet();
        if (line === 'ડીઝલ 2000') await shot('date_' + (d || 'empty'));
        await save();
        if ((await saved()).length || !t.includes(d ? 'તારીખ ખોટી છે — વર્ષ 4 આંકડામાં લખો (દા.ત. 2026)' : 'તારીખ લખો')) no.push([line, d, (await saved()).map((r) => r.d)]);
      }
    ok('A1-5 no card is saved without a real date, and it says so', !no.length, no);
    await say('ડીઝલ 2000');
    await box('d', '');
    await box('d', '2026-12-20');
    await save();
    ok('A1-5 the date written again: saved', (await saved())[0] && (await saved())[0].d === '2026-12-20');
  });
  // ---------- A1-8
  await block('A1-8', async () => {
    await say('કાળુની ગેંગ 5 મજૂર\nChhagan હાજર');
    await save();
    const r = await saved(),
      t = await sheet();
    ok('A1-8 one gang, one day, two ways: only the first is written', r.length === 1 && r[0].g === 'lfGK', r);
    ok('A1-8 the other stays on the screen with its stop', /બીજી રીતે પણ ભરો તો એ દિવસ બે વાર ગણાય/.test(t), t.slice(-300));
    await shot('two_ways');
    await say('મનુભાઈની ગેંગ બધા હાજર\nMukesh હાજર');
    await save();
    const q = await saved();
    ok('A1-8 two different gangs go through in one Save', q.length > 2 && q.some((x) => x.l === 'lfLH'), q.map((x) => x.id));
  });
  // ---------- A1-9
  await block('A1-9', async () => {
    await say('Banas Sand નું બિલ 9000 આવ્યું');
    await chip('into', 'zzL2');
    await a.locator('[data-mu="edit"]').first().tap();
    await a.waitForTimeout(300);
    ok('A1-9 the pencil opens that load, the amount in it', await ev(() => !!document.querySelector('[data-act="tx-save"][data-id="zzL2"],[data-act="tx-del"][data-id="zzL2"]') && $('#t-a', topSheet()).value === '9000'), (await sheet()).slice(0, 200));
    await shot('pencil');
    await a.locator('[data-act="tx-save"]').first().tap();
    await a.waitForTimeout(500);
    if (await a.locator('[data-act="tx-save"]').count()) await a.locator('[data-act="tx-save"]').first().tap();
    await a.waitForTimeout(500);
    const r = await saved();
    ok('A1-9 saved there: the load has its amount, no new entry', r.length === 1 && r[0].id === 'zzL2' && r[0].a === 9000, r);
    ok('A1-9 and the card is gone', await ev(() => !MuS.res || !MuS.res.drafts.length));
    await say('Banas Sand નું બિલ 9000 આવ્યું');
    await chip('into', 'zzL2');
    await a.locator('[data-mu="edit"]').first().tap();
    await a.waitForTimeout(300);
    await ev(() => closeSheet());
    await a.waitForTimeout(200);
    ok('A1-9 closed without Save: the card stays', await ev(() => MuS.res && MuS.res.drafts.length === 1));
  });
  // ---------- A1-11
  await block('A1-11', async () => {
    const no = [];
    for (const [line, d, pick] of [['મનુભાઈને 500 ફૂટ 45 ના ભાવે આપ્યા', '2027-03-05'], ['ગોવિંદની ગેંગમાં દરેકને 500 આપ્યા', '2012-01-05'], ['Banas Sand નું બિલ 45600 આવ્યું', '2027-03-05', 'all']]) {
      await say(line);
      if (pick) await chip('into', pick);
      await box('d', d);
      const t = await sheet();
      if (!/હજી આવી નથી|બહુ જૂની તારીખ/.test(t)) no.push(line);
    }
    ok('A1-11 an odd date is told on measured work, an advance to each man, a bill for loads', !no.length, no);
  });
  // ---------- A1-12
  await block('A1-12', async () => {
    await say('અંબુજા પાસેથી 50000 ઉછીના લીધા');
    let t = await sheet();
    ok('A1-12a a loan from a supplier is asked about first', /ઉછીના આપનારની યાદીમાં નથી. એ જ છે\?/.test(t) && !(await ev(() => muReady(MuS.res.drafts[0]))), t.slice(0, 300));
    await shot('lender');
    await chip('lend', 'y');
    await a.waitForTimeout(500);
    await save();
    ok('A1-12a yes: saved on him', (await saved()).length === 1 && (await saved())[0].pt === 'lfV1', await saved());
    await say('અંબુજા પાસેથી 50000 ઉછીના લીધા');
    await chip('lend', 'y');
    await a.fill('#mu-t', 'અંબુજા પાસેથી 50000 ઉછીના લીધા\nડીઝલ 300');
    await a.waitForTimeout(450);
    ok('A1-12a his answer stays when more is said', await ev(() => MuS.res.drafts.length === 2 && MuS.res.drafts.every(muReady)));
    await say('અંબુજા પાસેથી 50000 ઉછીના લીધા');
    await chip('lend', 'n');
    ok('A1-12a another one: the lenders are offered', await ev(() => !muReady(MuS.res.drafts[0]) && MuS.res.drafts[0].ask.some((x) => x.k === 'who' && !x.soft && x.o.some((o) => o.v === 'pt|lfL1'))));
    await chip('who', 'pt|lfL1');
    await a.waitForTimeout(500);
    await save();
    ok('A1-12a and it is saved on the lender he picked', (await saved()).length === 1 && (await saved())[0].pt === 'lfL1', await saved());
    await say('નરસિંહ દાદા પાસેથી 15000 ઉછીના લીધા');
    ok('A1-12a a lender is not asked about', await ev(() => muReady(MuS.res.drafts[0])));

    const pool = SEED.find((r) => r.sv);
    await say('ડીઝલ 2000 રોકડા', 'S.meta.us = [{ uid: "zz", name: "Z", role: "member", active: true, payer: "' + pool.id + '", sites: ["site2"] }]');
    await ev((id) => {
      const d = MuS.res.drafts[0];
      MU.fill(d, 'p', id);
      MU.review(d);
      munimShow(topSheet());
    }, pool.id);
    ok('A1-12b a pocket of a user who is not on this site: one line on the card', (await sheet()).includes(pool.n + ' આ site પર નથી'), (await sheet()).slice(0, 300));
    await shot('pocket');
    await ev(() => (S.meta.us[0].sites = [UI.site], MU.review(MuS.res.drafts[0]), munimShow(topSheet())));
    ok('A1-12b no line when he is on it', !/આ site પર નથી/.test(await sheet()));

    await say('Jaga ને 500 ઉપાડ');
    t = await sheet();
    ok('A1-12c an advance to one man of a gang paid through its head is asked about', t.includes('આ ગેંગનો ઉપાડ ગેંગના ખાતે લખાય છે. ગેંગના ખાતે લખું?'), t.slice(0, 300));
    await shot('gang');
    await chip('glp', 'y');
    await a.waitForTimeout(500);
    await save();
    ok('A1-12c yes: on the gang', (await saved()).length === 1 && (await saved())[0].g === 'lfGS' && !(await saved())[0].l, await saved());
    await say('Jaga ને 500 ઉપાડ');
    await chip('glp', 'n');
    await save();
    ok('A1-12c no: nothing is saved, the card waits to be corrected', !(await saved()).length && (await ev(() => MuS.res.drafts.length === 1 && !muReady(MuS.res.drafts[0]))));
    await say('Mukesh ને 700 ઉપાડ');
    ok('A1-12c a man in no such gang is not asked about', await ev(() => muReady(MuS.res.drafts[0])), await sheet());
  });
  // ---------- A1-14
  await block('A1-14', async () => {
    const DUP = "putLocal({ id: 'zzdup', t: 'exp', d: todayISO(), a: 2000, s: UI.site, n: '', p: 'darvin', m: 'cash', c: 'dsl', pt: '', l: '' }, { silent: true })";
    const mid = async (line, js, pick) => {
      await say(line);
      if (pick) await chip('into', pick), await a.waitForTimeout(500);
      await ev((js) => {
        (0, eval)(js);
        B.mark2 = B.snap();
      }, js);
      await save();
      return ev(() => Object.entries(B.snap()).filter(([k, v]) => B.mark2[k] !== v).map(([, v]) => JSON.parse(v)));
    };
    let r = await mid('ડીઝલ 2000 રોકડા', DUP);
    ok('A1-14 the same entry came in meanwhile: nothing is written, the card says so', !r.length && /આવી જ entry આ તારીખે પહેલેથી છે/.test(await sheet()) && (await toastT()) === 'નોંધાયું નથી. ફરી જોઈ લો.', [r, await toastT()]);
    await shot('look_again');
    await save();
    ok('A1-14 he has read it and presses again: saved', (await saved()).length === 2);
    r = await mid('Zed Traders ને 700 ચૂકવ્યા', "putLocal(Object.assign({}, S.rec.get('zzP'), { x: true }), { silent: true })");
    ok('A1-14 the party was deleted meanwhile: not saved on it, another name is asked for', !r.length && /હવે યાદીમાં નથી/.test(await sheet()), [r, (await sheet()).slice(0, 300)]);
    await shot('party_gone');
    r = await mid('ડીઝલ 900 રોકડા\nકાળુની ગેંગ 5 મજૂર 2 બાઈ', "putLocal(Object.assign({}, S.rec.get('lfGK'), { x: true }), { silent: true })");
    ok('A1-14 two cards, the gang of one was deleted: neither is written, and he is told', !r.length && (await toastT()) === 'નોંધાયું નથી. ફરી જોઈ લો.' && (await ev(() => MuS.res.drafts.length === 2)), [r, await toastT()]);
    r = await mid('Banas Sand નું બિલ 9000 આવ્યું', "putLocal(Object.assign({}, S.rec.get('zzL2'), { a: 8000 }), { silent: true })", 'zzL2');
    ok('A1-14 the load got an amount meanwhile: it is not written over', !r.length && /આ માલની રકમ ₹8,000 લખાઈ ગઈ છે/.test(await sheet()), [r, (await sheet()).slice(0, 300)]);
    // a record that cannot be made
    await say('ડીઝલ 900 રોકડા\nચા નાસ્તો 350');
    await ev(() => {
      const f = MU.toRec;
      let n = 0;
      window.zzf = f;
      MU.toRec = (d) => {
        if (d.t === 'exp' && ++n === 2) throw new Error('zz');
        return f(d);
      };
    });
    await save();
    await ev(() => (MU.toRec = window.zzf));
    ok('A1-14 one of two cannot be made: none is written', !(await saved()).length && (await toastT()) === 'નોંધાયું નથી. ફરી જોઈ લો.', [await saved(), await toastT()]);
    await say('ડીઝલ 2000 રોકડા');
    await a.locator('[data-mu="edit"]').first().tap();
    await a.waitForTimeout(250);
    await ev(() => {
      S.rec.set('zzfar', { id: 'zzfar', t: 'exp', d: todayISO(), a: 77, s: UI.site, n: 'from the laptop', p: 'darvin', m: 'cash', c: 'oth', pt: '', l: '', u: nowMs() });
      closeSheet();
    });
    await a.waitForTimeout(250);
    ok('A1-14 an entry of another device came in while the form was open: his card is still there', await ev(() => MuS.res && MuS.res.drafts.length === 1));
    await a.locator('[data-mu="edit"]').first().tap();
    await a.waitForTimeout(250);
    await a.locator('[data-act="tx-save"]').first().tap();
    await a.waitForTimeout(500);
    ok('A1-14 saved in the form: the card goes', await ev(() => !MuS.res || !MuS.res.drafts.length), (await sheet()).slice(0, 200));
  });
  // ---------- the amount box
  await block('-500', async () => {
    const no = [];
    for (const v of ['-500', '−500', '500-1000']) {
      await say('ડીઝલ 2000');
      await box('a', v);
      await save();
      if ((await saved()).length) no.push([v, (await saved())[0].a]);
    }
    ok('"-500" in the amount box is not ₹500', !no.length, no);
    await say('ડીઝલ 2000');
    await box('a', '4000+5500-500');
    await save();
    ok('a sum in the box still works', (await saved()).length === 1 && (await saved())[0].a === 9000, await saved());
  });
  // ---------- A1-10
  await say('');
  await ev(() => (B.back(), closeAllSheets()));
  await block('A1-10', async () => {
    await sync(a);
    const b = await device('laptop');
    const be = (f, x) => b.evaluate(f, x);
    await sync(a);
    await sync(b);
    const add = (id) => {
      const m = muMu();
      m.yad.push({ id, x: id, d: addDays(todayISO(), 3), n: 2 });
      muMuSave(m);
    };
    const ids = (p) => p.evaluate(() => muMu().yad.map((y) => y.id).filter((x) => /^q/.test(x)).sort().join());
    const both = async () => {
      for (let i = 0; i < 3; i++) await sync(a), await sync(b);
      return [await ids(a), await ids(b)];
    };
    await ev(add, 'q0');
    await both();
    await ev(add, 'qA');
    await sync(a);
    await be(add, 'qB');
    await be(() => {
      const m = muMu();
      m.idle[todayISO() + '|zz'] = 'વરસાદ';
      m.cyc.zzg = { dow: 6 };
      muMuSave(m);
    });
    await sync(b);
    let z = await both();
    ok('A1-10 a reminder of each device, made without hearing of the other: both stay on both', z[0] === 'q0,qA,qB' && z[1] === z[0], z);
    ok('A1-10 the idle day and the kharchi day too', await ev(() => muMu().idle[todayISO() + '|zz'] === 'વરસાદ' && muMu().cyc.zzg && muMu().cyc.zzg.dow === 6));
    // taken out on one, another put in on the other
    const del = (id) => {
      const m = muMu();
      m.yad = m.yad.filter((y) => y.id !== id);
      muMuSave(m);
    };
    await ev(del, 'qA');
    await sync(a);
    await be(add, 'qC');
    z = await both();
    ok('A1-10 what one device took out stays out', z[0] === 'q0,qB,qC' && z[1] === z[0], z);
    // the phone had no net; its change is the older one, then the newer one
    await a.context().setOffline(true);
    await ev(add, 'qD');
    await a.waitForTimeout(50);
    await be(add, 'qE');
    await be(del, 'q0');
    await sync(b);
    await a.waitForTimeout(50);
    await a.context().setOffline(false);
    z = await both();
    ok('A1-10 a phone that had no net', z[0] === 'qB,qC,qD,qE' && z[1] === z[0], z);
    // a device that is still on 1.6.0: it copies the paper as it is and changes its lists only
    await be(() => {
      const m = muMu();
      m.yad = m.yad.filter((y) => y.id !== 'qC');
      m.yad.push({ id: 'qF', x: 'old build', d: addDays(todayISO(), 3), n: 2 });
      mudPut('mu', m, { id: 'mudmu' });
    });
    z = await both();
    ok('A1-10 a device on 1.6.0 that took one out and put one in: so it stands', z[0] === 'qB,qD,qE,qF' && z[1] === z[0], z);
    ok('A1-10 the paper is read by 1.6.0 as before (yad is a list of {id, x, d, n})', await ev(() => Array.isArray(S.rec.get('mudmu').v.yad) && S.rec.get('mudmu').v.yad.every((y) => y.id && y.x && y.d)));
    ok('A1-10 all is quiet afterwards', (await ev(() => Sync.dirty.size)) === 0 && (await ev(() => S.rec.get('mudmu').u)) === (await be(() => S.rec.get('mudmu').u)));
    await b.context().close();
  });
  // ---------- A1-15
  await block('A1-15', async () => {
    const line = '1 નોંધ બહુ મોટી છે: આ phone માં જ છે, Sheet માં ગઈ નથી';
    await ev(() => mudPut('ra', { no: 99, big: 'x'.repeat(50000) }, { id: 'zzbig', s: 'zz' }));
    await sync(a);
    const page = async () => {
      await ev(() => (closeAllSheets(), munimClear(null)));
      await a.locator('.mj-fab').first().tap();
      await a.waitForTimeout(350);
      return sheet();
    };
    ok('A1-15 a paper too big for the Sheet: his page says so', (await page()).includes(line));
    if (SHOT) {
      await a.setViewportSize({ width: 360, height: 740 });
      await a.waitForTimeout(500);
      await ev(() => ($('.sh-b', topSheet()).scrollTop = 1e6));
      await shot('too_big');
    }
    await ev(() => mudPut('ra', { no: 99, big: 'small' }, { id: 'zzbig', s: 'zz' }));
    await sync(a);
    ok('A1-15 made smaller, it went: the line is gone', !(await page()).includes('બહુ મોટી'));
  });
  ok('no script error on the pages', !errors.length, errors);
  await browser.close();
  srv.close();
  console.log(pass + ' checks passed' + (bad.length ? ', ' + bad.length + ' FAILED' : ''));
  process.exit(bad.length ? 1 : 0);
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
