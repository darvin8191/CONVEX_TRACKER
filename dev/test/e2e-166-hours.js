// v1.6.6: a machine's hours by the clock (src/js/15f-hours.js) on the phone's screen: from what time to what time, the app adds up.
//  A the owner's phone: the form in every way, days at random, what is refused and what is asked, older entries, lists, papers, Excel
//  B the Sheet, an older app beside it, a supervisor's phone
// Every sum is worked out here again by the minute; nothing is taken from the app's own functions.
// Run: DIST=<build> [OLD=<build of 1.6.5>] node test/e2e-166-hours.js   (port 8481; SHOTS=<folder> also takes pictures)
const http = require('http');
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');
const { makeEnv } = require('./gas-mock');

const DIST = process.env.DIST ? path.resolve(process.env.DIST) : path.join(__dirname, '..', 'dist');
const OLD = process.env.OLD && fs.existsSync(path.join(process.env.OLD, 'index.html')) ? path.resolve(process.env.OLD) : '';
const PORT = Number(process.env.PORT) || 8481;
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.json': 'application/json', '.png': 'image/png', '.txt': 'text/plain', '.woff2': 'font/woff2' };
let pass = 0,
  fail = 0;
const ok = (name, cond, extra) => {
  cond ? pass++ : fail++;
  console.log((cond ? '  ok    ' : '  FAIL  ') + name + (cond || extra === undefined ? '' : ' — ' + JSON.stringify(extra).slice(0, 900)));
};
const same = (a, b) => Math.abs(a - b) < 0.0051;
const T0 = new Date(Date.now() + 5.5 * 3600000).toISOString().slice(0, 10); // today in India
const day = (n) => new Date(Date.parse(T0 + 'T00:00:00Z') + n * 86400000).toISOString().slice(0, 10);
const two = (n) => String(n).padStart(2, '0');
const box = (m) => two(Math.floor(m / 60)) + ':' + two(m % 60);
const clock = (m) => (Math.floor(m / 60) % 12 || 12) + ':' + two(m % 60) + (m < 720 ? ' AM' : ' PM');
const r2 = (x) => Math.round((x + 1e-9) * 100) / 100;
const inr = (n) => '₹' + n.toLocaleString('en-IN');

const U0 = Date.now() - 40 * 86400000;
const BASE = [
  { id: 'hS', t: 'site', n: 'Hour Site', c: 'HRS', o: 1, act: true },
  { id: 'darvin', t: 'payer', n: 'Darvin' },
  { id: 'pJ', t: 'party', n: 'Jigabhai', k: 'vendor' },
  { id: 'pM', t: 'party', n: 'Mansukh', k: 'vendor' },
  // entries of before this version, of every kind
  { id: 'o1', t: 'bill', c: 'mach', pt: 'pJ', n: 'JCB', q: 8, qu: 'કલાક', a: 0, d: day(-30), s: 'hS' },
  { id: 'o2', t: 'bill', c: 'mach', pt: 'pJ', n: 'JCB · ભાવ ₹1,200', q: 8, qu: 'કલાક', a: 9600, d: day(-29), s: 'hS' },
  { id: 'o3', t: 'bill', c: 'mach', pt: 'pJ', n: 'JCB  8 કલાક  ખોદકામ', q: 8, qu: 'કલાક', a: 9000, d: day(-28), s: 'hS' },
  { id: 'o4', t: 'bill', c: 'mach', pt: 'pJ', n: '', q: 3.5, qu: 'કલાક', a: 4200, ch: '77', d: day(-27), s: 'hS' },
  { id: 'o5', t: 'bill', c: 'mach', pt: 'pM', n: 'Hydra', q: 2, qu: 'ટ્રીપ', a: 3000, d: day(-26), s: 'hS' },
  { id: 'o6', t: 'exp', c: 'mach', n: 'JCB 8 કલાક × ₹1,100', a: 8800, m: 'cash', p: 'darvin', d: day(-25), s: 'hS' },
  { id: 'o7', t: 'exp', c: 'mach', n: 'jcb 4 કલાક, હાઇડ્રા 3 કલાક', a: 9000, m: 'cash', p: 'darvin', d: day(-24), s: 'hS' },
  { id: 'o8', t: 'exp', c: 'mach', n: '', a: 500, m: 'upi', p: 'darvin', d: day(-23), s: 'hS' },
].map((r) => Object.assign({ u: U0, by: 'owner', w: 'owner' }, r));

(async () => {
  const env = makeEnv();
  const OWNER = /sh_[0-9a-f]{40}/.exec(env.run('setup_()'))[0];
  const call = (o) => {
    const j = env.call(Object.assign({ k: OWNER }, o));
    if (!j.ok) throw new Error(JSON.stringify(j));
    return j.res || j;
  };
  const serve = (dir) =>
    http.createServer((req, res) => {
      if (req.method === 'POST') {
        const ch = [];
        req.on('data', (c) => ch.push(c));
        return void req.on('end', () => res.writeHead(200, { 'Content-Type': 'text/plain; charset=utf-8' }).end(env.ctx.doPost({ postData: { contents: Buffer.concat(ch).toString('utf8') } }).getContent()));
      }
      let p = decodeURIComponent(req.url.split('?')[0]);
      if (p.endsWith('/')) p += 'index.html';
      const f = path.join(dir, p);
      if (!f.startsWith(dir) || !fs.existsSync(f)) return res.writeHead(404).end('no');
      res.writeHead(200, { 'Content-Type': MIME[path.extname(f)] || 'application/octet-stream' }).end(fs.readFileSync(f));
    });
  const srv = serve(DIST);
  await new Promise((r) => srv.listen(PORT, '127.0.0.1', r));
  const srvO = OLD ? serve(OLD) : null;
  if (srvO) await new Promise((r) => srvO.listen(PORT + 1, '127.0.0.1', r));
  const U = 'http://127.0.0.1:' + PORT,
    UO = 'http://127.0.0.1:' + (PORT + 1);
  const browser = await chromium.launch();
  const errors = [];
  const open = async (name, base, w) => {
    const ctx = await browser.newContext({ viewport: { width: w || 360, height: 740 }, timezoneId: 'Asia/Kolkata', locale: 'en-IN', serviceWorkers: 'block', isMobile: true, hasTouch: true, deviceScaleFactor: 2 });
    await ctx.addInitScript(() => {
      try {
        if (!localStorage.getItem('mj3')) localStorage.setItem('mj3', JSON.stringify({ set: { wel: 'off' } }));
      } catch (e) {}
    });
    const p = await ctx.newPage();
    p.on('pageerror', (e) => errors.push(name + ': ' + e.message));
    await p.goto((base || U) + '/');
    await p.waitForFunction(() => typeof S !== 'undefined' && S.loaded);
    return p;
  };
  const join = async (name, key, base) => {
    const p = await open(name, base);
    await p.evaluate(() => (typeof mjwEnd === 'function' && mjwEnd(), sheetCloud()));
    await p.fill('#c-url', (base || U) + '/exec');
    await p.fill('#c-key', key);
    await p.tap('[data-act="cloud-connect"]');
    await p.waitForFunction(() => S.meta.me && Sync.state === 'ok' && !Sync.busy, null, { timeout: 60000 });
    await p.evaluate(() => (closeAllSheets(), setSite('hS')));
    return p;
  };
  const sync = async (p) => {
    await p.evaluate(() => Sync.run({ force: true }));
    await p.waitForFunction(() => Sync.state === 'ok' && !Sync.busy && !Sync.dirty.size, null, { timeout: 30000 });
  };
  const shot = async (p, n, h) => {
    if (!process.env.SHOTS) return;
    await p.evaluate(() => document.querySelectorAll('#toasts > *').forEach((x) => x.remove()));
    if (h) await p.setViewportSize({ width: 360, height: h });
    await p.waitForTimeout(250);
    await p.screenshot({ path: path.join(process.env.SHOTS, n + '.png') });
    if (h) await p.setViewportSize({ width: 360, height: 740 });
  };
  const top = '#sheets .ov:last-child ';
  const text = (p, sel) => p.evaluate((s) => { const e = s ? document.querySelector(s) : topSheet(); return e ? e.innerText.replace(/\s+/g, ' ').trim() : ''; }, sel || '');
  const rec = (p, id) => p.evaluate((id) => JSON.parse(JSON.stringify(S.rec.get(id) || null)), id);
  const newest = (p) => p.evaluate(() => JSON.parse(JSON.stringify([...S.rec.values()].sort((a, b) => b.u - a.u)[0])));
  const count = (p) => p.evaluate(() => [...S.rec.values()].filter((r) => !r.x).length);
  /** The form behind the "+"'s own button. */
  const hours = async (p) => {
    await p.evaluate(() => (closeAllSheets(), sheetNew()));
    await p.tap(top + '[data-act="tx-new"][data-c="mach"]');
    await p.waitForSelector(top + '#hrs');
  };
  const row = async (p, i, a, b) => {
    if (a !== null) await p.fill(top + '[data-hra="' + i + '"]', a);
    if (b !== null) await p.fill(top + '[data-hrb="' + i + '"]', b);
  };
  const act = async (p, a, v) => {
    await p.tap(top + '[data-act="' + a + '"]' + (v === undefined ? '' : '[data-v="' + v + '"]'));
    await p.waitForTimeout(40);
  };
  /** Save; what it says when it stays open. (Two taps within 0.7 s count as one.) */
  const save = async (p, sel) => {
    await p.waitForTimeout(760);
    await p.tap(top + (sel || '[data-act="tx-save"]:not([data-more])'));
    await p.waitForTimeout(120);
    return p.evaluate(() => { const o = topSheet(), e = o && o.querySelector('#t-err'); return o ? (e && e.innerText) || 'open' : ''; });
  };

  try {
    // ================= A. the owner's phone =================
    call({ op: 'sync', recs: BASE, since: {} });
    const a = await join('owner', OWNER);
    const F0 = await a.evaluate(() => ({ owe: partyBal('pJ').owe, pool: JSON.stringify(poolBalances()), site: JSON.stringify(siteSummary('hS', '')) }));

    // --- the button, the form
    await a.evaluate(() => sheetNew());
    ok('the "+" has a button of its own', /JCB \/ મશીનના કલાક/.test(await text(a)), await text(a));
    await shot(a, 'plus');
    await a.tap(top + '[data-act="tx-new"][data-c="mach"]');
    await a.waitForSelector(top + '#hrs');
    let t = await text(a);
    ok('the form: day, machine, from – to, whose, paid or not, and no long lists', /JCB \/ મશીનના કલાક/.test(t) && t.indexOf('તારીખ') < t.indexOf('કેટલા વાગ્યાથી') && t.indexOf('કેટલા વાગ્યાથી') < t.indexOf('કોનું મશીન') && /આપવાના બાકી/.test(t) && !/પ્રકાર|Category/.test(t), t);
    await a.fill(top + '#t-d', day(-1));
    ok('a day picked in the calendar lights its chip', await a.evaluate((d) => [...topSheet().querySelectorAll('.chip[data-d]')].every((b) => b.classList.contains('on') === (b.dataset.d === d)), day(-1)));
    await row(a, 0, '09:00', '13:00');
    ok('the total stands under the boxes', /કુલ 4 કલાક/.test(await text(a, top + '#h-calc')), await text(a, top + '#h-calc'));
    await act(a, 'hr-add');
    await row(a, 1, '14:00', '18:20');
    ok('two times: added up, each shown', /કુલ 8 કલાક 20 મિનિટ = 8.33 કલાક/.test(await text(a, top + '#h-calc')) && /9:00 AM–1:00 PM = 4 કલાક/.test(await text(a, top + '#h-calc')), await text(a, top + '#h-calc'));
    ok('…and no question about a pause', await a.evaluate(() => topSheet().querySelector('#h-brk').hidden));
    await a.selectOption(top + '#t-pt', 'pJ');
    await a.fill(top + '#t-rt', '1200');
    ok('a price: the amount by the minute', (await a.inputValue(top + '#t-a')) === '10000' && /= ₹10,000/.test(await text(a, top + '#h-amt')), [await a.inputValue(top + '#t-a'), await text(a, top + '#h-amt')]);
    await shot(a, 'form', 1500);
    let e = await save(a);
    let r = await newest(a);
    ok('saved: an entry on credit with its hours', e === '' && r.t === 'bill' && r.c === 'mach' && r.pt === 'pJ' && r.q === 8.33 && r.qu === 'કલાક' && r.a === 10000 && r.d === day(-1) && r.s === 'hS' && r.n === 'JCB 9:00 AM–1:00 PM, 2:00–6:20 PM = 8.33 કલાક × ₹1,200', [e, r]);
    ok('…his account grew by it', same((await a.evaluate(() => partyBal('pJ').owe)) - F0.owe, 10000));
    const first = r.id;
    await a.evaluate((id) => sheetTx(null, id), first);
    await a.waitForSelector(top + '#hrs');
    ok('opened again: the times in their boxes, the note without them', (await a.evaluate(() => JSON.stringify([topSheet().D.hr.tm, topSheet().D.n, topSheet().D.rt]))) === '[[["09:00","13:00"],["14:00","18:20"]],"JCB","1200"]', await a.evaluate(() => [topSheet().D.hr, topSheet().D.n]));
    e = await save(a);
    let z = await rec(a, first);
    ok('…saved with nothing changed: letter for letter', e === '' && ['n', 'q', 'qu', 'a', 'pt', 'c', 'd', 's', 't'].every((k) => z[k] === r[k]), z);

    // --- what is refused
    await hours(a);
    await a.fill(top + '#t-d', day(-2));
    await a.selectOption(top + '#t-pt', 'pJ');
    const n0 = await count(a);
    e = await save(a);
    ok('nothing told: it asks from when to when', /કેટલા વાગ્યાથી/.test(e), e);
    await row(a, 0, '09:00', null);
    ok('the empty box is marked', await a.evaluate(() => topSheet().querySelector('[data-hrb="0"]').classList.contains('hr-need')));
    e = await save(a);
    ok('a time without its end: it asks until when', /9:00 AM થી કેટલા વાગ્યા સુધી/.test(e), e);
    await row(a, 0, null, '13:00');
    await act(a, 'hr-add');
    await row(a, 1, '12:30', '18:00');
    e = await save(a);
    ok('the same hour twice: refused', /બે વાર/.test(e), e);
    await row(a, 1, '14:00', '14:00');
    e = await save(a);
    ok('from and to alike: refused', /સરખો/.test(e), e);
    await act(a, 'hr-del', 1);
    await row(a, 0, '09:00', '10:00');
    await act(a, 'hr-br', 60);
    e = await save(a);
    ok('a pause as long as the work: refused', /રિસેસ/.test(e), e);
    ok('nothing was written meanwhile', (await count(a)) === n0);

    // --- what is asked once
    await act(a, 'hr-br', 0);
    await row(a, 0, '09:00', '01:00');
    t = await text(a, top + '#h-calc');
    ok('9 AM – 1 AM: the form offers to put it right', /AM \/ PM જોઈ લો/.test(t) && /9:00 AM–1:00 PM કરો/.test(t), t);
    e = await save(a);
    ok('…and Save asks once', /AM \/ PM/.test(e), e);
    await a.tap(top + '[data-act="hr-flip"]');
    await a.waitForTimeout(50);
    ok('…one tap puts it right', (await a.evaluate(() => JSON.stringify(topSheet().D.hr.tm))) === '[["09:00","13:00"]]');
    ok('then it is saved', (await save(a)) === '' && (await newest(a)).n === 'JCB 9:00 AM–1:00 PM', await newest(a));
    await hours(a);
    await a.fill(top + '#t-d', day(-2));
    await a.selectOption(top + '#t-pt', 'pJ');
    await row(a, 0, '12:00', '15:00');
    e = await save(a);
    ok('the same hours of that day again: told', /પહેલેથી નોંધાયેલા/.test(e), e);
    ok('…a second Save goes through', (await save(a)) === '' && (await newest(a)).n === 'JCB 12:00–3:00 PM', await newest(a));
    await a.evaluate((id) => putLocal(Object.assign({}, S.rec.get(id), { x: true }), { silent: true }), (await newest(a)).id);
    // today, a time that is still to come: whatever the hour is now, a minute before midnight is
    await hours(a);
    await a.selectOption(top + '#t-pt', 'pJ');
    const nowM = await a.evaluate(() => new Date().getHours() * 60 + new Date().getMinutes());
    if (nowM < 23 * 60) {
      await row(a, 0, box(Math.max(300, nowM - 60)), '23:30');
      e = await save(a);
      ok('today, until a time still to come: asked once', /વાગ્યા નથી/.test(e) || /AM \/ PM/.test(e), e);
    } else await a.waitForTimeout(1100); // after 11 PM nothing is asked here: without a pause the next tap (same spot, within a second) is taken for the second half of a double tap

    // --- paid at once
    await hours(a);
    await a.fill(top + '#t-d', day(-3));
    await a.evaluate(() => topSheet().querySelector('[data-act="hr-kind"][data-v="exp"]').scrollIntoView());
    await act(a, 'hr-kind', 'exp');
    await row(a, 0, '08:30', '18:00');
    await act(a, 'hr-br', 90);
    ok('a pause is taken off', /કુલ 8 કલાક/.test(await text(a, top + '#h-calc')) && /રિસેસ − 1 કલાક 30 મિનિટ/.test(await text(a, top + '#h-calc')), await text(a, top + '#h-calc'));
    await a.fill(top + '#t-rt', '1100');
    const pool0 = await a.evaluate(() => { const b = poolBalances(); return b instanceof Map ? JSON.stringify([...b]) : JSON.stringify(b); });
    e = await save(a);
    r = await newest(a);
    ok('saved as a cost, the reckoning in its note', e === '' && r.t === 'exp' && r.c === 'mach' && r.a === 8800 && !r.q && r.n === 'JCB 8:30 AM–6:00 PM, રિસેસ 90 મિનિટ = 8 કલાક × ₹1,100', [e, r]);
    const spent = await a.evaluate(([id, was]) => { const now = poolBalances(); const f = (b) => JSON.stringify(b instanceof Map ? [...b] : b); const A = JSON.parse(was), B = JSON.parse(f(now)); const num = (x) => { let s = 0; const w = (y) => { if (typeof y === 'number') s += y; else if (y && typeof y === 'object') for (const v of Object.values(y)) w(v); }; w(x); return s; }; return num(A) - num(B); }, [r.id, pool0]);
    ok('…and the money left his purse', Math.abs(spent) % 8800 === 0 && spent !== 0, spent);
    await a.evaluate((id) => sheetTx(null, id), r.id);
    await a.waitForSelector(top + '#hrs');
    ok('opened again: times, pause and price', (await a.evaluate(() => JSON.stringify([topSheet().D.hr.tm, topSheet().D.hr.br, topSheet().D.rt]))) === '[[["08:30","18:00"]],90,"1100"]');
    // the category changed and changed back: nothing is lost
    await a.evaluate(() => topSheet().querySelector('#txb [data-c="dsl"]').click());
    ok('turned into diesel: the note is whole', (await a.evaluate(() => topSheet().D.n)) === r.n && !(await a.$(top + '#hrs')), await a.evaluate(() => topSheet().D.n));
    await a.evaluate(() => topSheet().querySelector('#txb [data-c="mach"]').click());
    ok('…and back: the times are in their boxes', (await a.evaluate(() => JSON.stringify(topSheet().D.hr.tm))) === '[["08:30","18:00"]]');
    e = await save(a);
    z = await rec(a, r.id);
    ok('…saved: as it was', e === '' && z.n === r.n && z.a === r.a && z.t === 'exp', z);

    // --- chips: the last times, the last price, the owner, the slip, the machine
    await hours(a);
    await a.fill(top + '#t-d', day(-4));
    ok('the owners noted lately: one tap', await a.evaluate(() => { const b = topSheet().querySelector('[data-act="hr-pt"][data-v="pJ"]'); return !!b; }));
    await act(a, 'hr-pt', 'pJ');
    await act(a, 'hr-last');
    ok('the last times of this owner', (await a.evaluate(() => JSON.stringify(topSheet().D.hr.tm))) === '[["09:00","13:00"],["14:00","18:20"]]', await a.evaluate(() => topSheet().D.hr.tm));
    await act(a, 'hr-rate');
    ok('his last price', (await a.inputValue(top + '#t-rt')) === '1200' && (await a.inputValue(top + '#t-a')) === '10000');
    await act(a, 'hr-name', 'હાઇડ્રા');
    await act(a, 'hr-slip');
    await a.fill(top + '#m-ch', '451');
    e = await save(a, '[data-act="tx-save"][data-more]');
    r = await newest(a);
    ok('saved with the slip’s number', r.ch === '451' && /^હાઇડ્રા 9:00 AM/.test(r.n) && r.a === 10000 && r.pt === 'pJ', r);
    ok('"Save + બીજી": the same day and owner, empty times', (await a.evaluate(() => { const D = topSheet().D; return JSON.stringify([D.d, D.pt, D.hr.tm, D.a, D.ch || '']); })) === JSON.stringify([day(-4), 'pJ', [['', '']], '', '']), await a.evaluate(() => { const D = topSheet().D; return [D.d, D.pt, D.hr, D.a, D.ch]; }));
    // hours alone
    await a.fill(top + '#h-h', '7.5');
    ok('hours alone, where the times are forgotten', /કુલ 7.5 કલાક/.test(await text(a, top + '#h-calc')));
    e = await save(a);
    r = await newest(a);
    ok('…saved', e === '' && r.q === 7.5 && r.qu === 'કલાક' && !/\d:\d\d/.test(r.n), r);

    // --- an amount of his own is not written over
    await hours(a);
    await a.fill(top + '#t-d', day(-5));
    await a.selectOption(top + '#t-pt', 'pM');
    await row(a, 0, '10:00', '12:00');
    await a.fill(top + '#t-a', '2500');
    await a.fill(top + '#t-rt', '1200');
    ok('an amount he wrote stays; the reckoning is told beside it', (await a.inputValue(top + '#t-a')) === '2500' && /એ જ રહેશે/.test(await text(a, top + '#h-amt')), await text(a, top + '#h-amt'));
    e = await save(a);
    ok('…saved so', e === '' && (await newest(a)).a === 2500, await newest(a));

    // --- 80 days at random through the boxes
    {
      let seed = 166;
      const rnd = (n) => ((seed = (seed * 1103515245 + 12345) % 2147483648), Math.floor((seed / 2147483648) * n));
      const list = [];
      for (let i = 0; i < (Number(process.env.DAYS) || 80); i++) {
        const n = 1 + rnd(3),
          P = new Set();
        while (P.size < 2 * n) P.add(300 + rnd(200) * 5);
        const q = [...P].sort((x, y) => x - y),
          tm = Array.from({ length: n }, (_, k) => [q[2 * k], q[2 * k + 1]]);
        const all = tm.reduce((s, [x, y]) => s + y - x, 0),
          br = n === 1 && all > 130 && rnd(3) === 0 ? [30, 60, 90, 120][rnd(4)] : 0;
        list.push({ d: day(-40 - i), tm, br, min: all - br, rate: [0, 900, 1200, 1350][rnd(4)], paid: rnd(2) === 0 });
      }
      const got = await a.evaluate(async (list) => {
        const out = [];
        const T2 = (m) => String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0');
        for (const x of list) {
          sheetTx({ t: x.paid ? 'exp' : 'bill', c: 'mach', hrBtn: true, d: x.d, pt: x.paid ? '' : 'pJ' });
          let o = topSheet();
          const put = (s, v) => { const el = topSheet().querySelector(s); el.value = v; el.dispatchEvent(new Event('input', { bubbles: true })); };
          x.tm.forEach(([p, q], i) => {
            if (i) topSheet().querySelector('[data-act="hr-add"]').click();
            put('[data-hra="' + i + '"]', T2(p));
            put('[data-hrb="' + i + '"]', T2(q));
          });
          if (x.br) topSheet().querySelector('[data-act="hr-br"][data-v="' + x.br + '"]').click();
          if (x.rate) put('#t-rt', x.rate);
          const calc = topSheet().querySelector('#h-calc').innerText,
            amt = topSheet().querySelector('#t-a').value;
          if (x.paid && !x.rate) put('#t-a', 777);
          const n1 = S.rec.size;
          let err = '';
          for (let k = 0; k < 4 && topSheet(); k++) {
            topSheet().querySelector('[data-act="tx-save"]:not([data-more])').click();
            await new Promise((f) => setTimeout(f, 40));
            if (topSheet()) { err += '|' + topSheet().querySelector('#t-err').innerText; await new Promise((f) => setTimeout(f, 720)); }
          }
          const r = [...S.rec.values()].sort((p, q) => q.u - p.u)[0];
          const first = JSON.stringify(r);
          // opened and saved with nothing changed
          sheetTx(null, r.id);
          const tm = JSON.stringify(topSheet().D.hr.tm);
          for (let k = 0; k < 4 && topSheet(); k++) { topSheet().querySelector('[data-act="tx-save"]').click(); await new Promise((f) => setTimeout(f, 40)); if (topSheet()) await new Promise((f) => setTimeout(f, 720)); }
          out.push({ grew: S.rec.size - n1, calc, amt, err, r: JSON.parse(first), again: JSON.parse(JSON.stringify(S.rec.get(r.id))), tm });
          o = null;
        }
        return out;
      }, list);
      const bad = [];
      list.forEach((x, i) => {
        const g = got[i],
          h = r2(x.min / 60),
          words = [Math.floor(x.min / 60) ? Math.floor(x.min / 60) + ' કલાક' : '', x.min % 60 ? (x.min % 60) + ' મિનિટ' : ''].filter(Boolean).join(' ');
        const amt = x.rate ? r2((x.min / 60) * x.rate) : x.paid ? 777 : 0;
        const times = x.tm.every(([p, q]) => g.r.n.includes('–' + clock(q)) && g.r.n.includes(clock(p).replace(/ [AP]M$/, '')));
        const okk = g.grew === 1 && g.calc.includes('કુલ ' + words) && same(g.r.a, amt) && g.r.t === (x.paid ? 'exp' : 'bill') && (x.paid ? new RegExp('= ' + String(h).replace('.', '\\.') + ' કલાક').test(g.r.n) : same(g.r.q, h) && g.r.qu === 'કલાક') && times && g.tm === JSON.stringify(x.tm.map((y) => y.map(box))) && ['n', 'q', 'a', 't', 'd', 'qu', 'c'].every((k) => g.again[k] === g.r[k]);
        if (!okk) bad.push([x, g]);
      });
      ok('80 days at random: total, amount, entry, and opened again', !bad.length, bad.slice(0, 2));
      const books = await a.evaluate(() => partyBal('pJ').owe);
      const want = await a.evaluate(() => [...S.rec.values()].filter((r) => !r.x && r.t === 'bill' && r.pt === 'pJ').reduce((s, r) => s + r.a, 0));
      ok('the owner’s account is the sum of his entries', same(books, want), [books, want]);
      await a.evaluate((ids) => ids.forEach((id) => putLocal(Object.assign({}, S.rec.get(id), { x: true }), { silent: true })), got.map((g) => g.r.id));
    }

    // --- entries of before: opened, saved, unchanged
    const bad = [];
    for (const b of BASE.filter((x) => /^o\d$/.test(x.id))) {
      await a.evaluate((id) => (closeAllSheets(), sheetTx(null, id)), b.id);
      await a.waitForTimeout(60);
      for (let k = 0; k < 3; k++) if ((await save(a)) === '') break;
      const now = await rec(a, b.id);
      const diff = Object.keys(Object.assign({}, b, now)).filter((k) => !['u', 'w', 'by', 'bu'].includes(k) && (b[k] || '') !== (now[k] || ''));
      if (diff.length || (await a.evaluate(() => !!topSheet()))) bad.push([b, now, diff]);
    }
    ok('eight entries of before, opened and saved: unchanged', !bad.length, bad);

    // --- where they show
    await a.evaluate((d) => { closeAllSheets(); UI.view = 'kharch'; UI.kt = ''; UI.ks = ''; UI.per = 'all'; UI.kper = 'all'; render(); }, day(-1));
    const li = await a.evaluate((id) => { const e = document.querySelector('#view [data-act="tx-edit"][data-id="' + id + '"]') || document.querySelector('#view [data-id="' + id + '"]'); return e ? e.innerText.replace(/\s+/g, ' ') : 'not in the list'; }, first);
    ok('the list tells the times', /9:00 AM–1:00 PM, 2:00–6:20 PM/.test(li) || li === 'not in the list', li);
    const ln = await a.evaluate((id) => txLine(S.rec.get(id), challanCounts()).replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' '), first);
    ok('…a line of an entry has them', /9:00 AM–1:00 PM, 2:00–6:20 PM = 8.33 કલાક × ₹1,200/.test(ln), ln);
    ok('notes to choose from hold no times', await a.evaluate(() => recentNotes().every((n) => !/\d:\d\d/.test(n)) && recentNotes().includes('JCB')), await a.evaluate(() => recentNotes()));
    const x1 = await a.evaluate(async () => {
      const keep = {};
      const X = await loadXLSX();
      const w = X.write;
      X.write = (wb, o) => ((keep.wb = wb), w(wb, o));
      const sv = window.saveFile;
      window.saveFile = async () => {};
      await exportXlsx();
      window.saveFile = sv;
      X.write = w;
      return X.utils.sheet_to_json(keep.wb.Sheets.Transactions);
    }).catch((e) => String(e));
    const xr = Array.isArray(x1) ? x1.find((y) => y.Id === first) : x1;
    ok('Excel: hours, unit and the note with the times', xr && xr.Qty === 8.33 && xr.Unit === 'કલાક' && xr.Note === 'JCB 9:00 AM–1:00 PM, 2:00–6:20 PM = 8.33 કલાક × ₹1,200', xr);
    // the owner's bill: his hours beside ours
    await a.evaluate(() => { closeAllSheets(); for (const r of [...S.rec.values()]) if (r.pt === 'pM' && r.t === 'bill' && !r.x) putLocal(Object.assign({}, r, { x: true }), { silent: true }); });
    for (const [d, tm, q] of [[day(-9), [['09:00', '13:00'], ['14:00', '18:00']], 8], [day(-8), [['10:00', '12:50']], 2.83]]) {
      await a.evaluate(([d]) => sheetTx({ t: 'bill', c: 'mach', hrBtn: true, d, pt: 'pM' }), [d]);
      for (let i = 0; i < tm.length; i++) {
        if (i) await act(a, 'hr-add');
        await row(a, i, ...tm[i]);
      }
      e = await save(a);
      ok('hours without an amount, for the bill: ' + q, e === '' && (await newest(a)).q === q && !(await newest(a)).a, [e, await newest(a)]);
    }
    await a.evaluate(() => sheetBillIn('pM'));
    await a.waitForTimeout(200);
    t = await text(a);
    ok('"બિલ આવ્યું": the hours added up, each with its times', /10.83/.test(t) && /9:00 AM–1:00 PM, 2:00–6:00 PM/.test(t) && /10:00 AM–12:50 PM/.test(t) && /મશીન/.test(t), t);
    await a.evaluate(() => closeAllSheets());

    // ================= B. the Sheet, an older app, a supervisor =================
    await sync(a);
    const st = (call({ op: 'sync', recs: [], since: {}, full: true }).recs || []).find((y) => y.id === first);
    ok('the Sheet keeps the entry as it is', st && st.n === 'JCB 9:00 AM–1:00 PM, 2:00–6:20 PM = 8.33 કલાક × ₹1,200' && st.q === 8.33 && st.qu === 'કલાક', st);
    let mr;
    do mr = call({ op: 'mirror' });
    while (!mr.done);
    const inTab = (n) => (env.sheet(n) ? env.sheet(n).rows.filter((r) => r && r.some((c) => String(c).includes('9:00 AM–1:00 PM, 2:00–6:20 PM = 8.33 કલાક'))).length : -1);
    ok('…and its readable tabs tell the times', inTab('Transactions') >= 1, [inTab('Transactions'), inTab('Material')]);
    if (OLD) {
      const o = await join('older', OWNER, UO);
      const w = await o.evaluate((id) => [S.rec.get(id).n, S.rec.get(id).q, partyBal('pJ').owe, JSON.stringify(siteSummary('hS', ''))], first);
      ok('an app of before: the same note, hours and accounts', w[0] === st.n && w[1] === 8.33 && same(w[2], await a.evaluate(() => partyBal('pJ').owe)) && w[3] === (await a.evaluate(() => JSON.stringify(siteSummary('hS', '')))), w);
      // the hours are changed there, where the times are only words
      await o.evaluate((id) => putLocal(Object.assign({}, S.rec.get(id), { q: 5 }), { silent: true }), first);
      await sync(o);
      await sync(a);
      await a.evaluate((id) => sheetTx(null, id), first);
      await a.waitForSelector(top + '#hrs');
      ok('…hours changed there: here they count, and no times are claimed', (await a.evaluate(() => JSON.stringify([topSheet().D.hr.tm, topSheet().D.hr.h]))) === '[[["",""]],"5"]', await a.evaluate(() => topSheet().D.hr));
      e = await save(a);
      z = await rec(a, first);
      ok('…opened and saved here: as it came', z.q === 5 && z.n === st.n, [e, z]);
      await o.context().close();
    }
    const key = call({ op: 'userSave', user: { name: 'Sup Hours', sites: ['hS'], perms: { mat: true, exp: true }, payer: '', days: 0 } }).key;
    const m = await join('member', key);
    await hours(m);
    t = await text(m);
    ok('a supervisor has the form too', /કેટલા વાગ્યાથી/.test(t) && /કોનું મશીન/.test(t), t);
    ok('…on credit with no price and no amounts of the books', !(await m.$(top + '#t-rt')) && !/↺ ₹/.test(t), t);
    await m.fill(top + '#t-d', day(-1));
    await row(m, 0, '09:30', '12:15');
    await shot(m, 'member', 1300);
    e = await save(m);
    r = await newest(m);
    ok('…he saves his hours', e === '' && r.t === 'bill' && r.q === 2.75 && r.n === 'JCB 9:30 AM–12:15 PM', [e, r]);
    await sync(m);
    await sync(a);
    z = await rec(a, r.id);
    ok('…and they reach the owner', z && z.q === 2.75 && z.n === 'JCB 9:30 AM–12:15 PM' && z.by !== 'owner', z);
    await m.evaluate(() => { closeAllSheets(); UI.view = 'kharch'; render(); });
    t = await m.evaluate((id) => txLine(S.rec.get(id), challanCounts()).replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' '), r.id);
    ok('his list says that a machine ran, not that goods came', /મશીન ચાલ્યું|JCB \/ હાઇડ્રા \/ મશીન/.test(t) && !/માલ આવ્યો/.test(t), t);
    ok('no error on any page', !errors.length, errors);
  } catch (e) {
    fail++;
    console.log('  FAIL  stopped: ' + e.stack);
  }
  await browser.close();
  srv.close();
  if (srvO) srvO.close();
  console.log('\n' + pass + ' ok, ' + fail + ' failed');
  process.exit(fail ? 1 : 0);
})();
