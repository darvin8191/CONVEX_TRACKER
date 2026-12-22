// v1.6.0 through the phones: the papers of the owner's helper (tenders, BOQ, dates, reminders: records of type `mud`) and
// the Sheet's script.
//  - with the script of 1.5.0 they stay on the phone, and nothing of them is seen in the sync
//  - the script of 1.6.0 says that it keeps them: they go by themselves, in a round of their own, and reach the owner's
//    other device; changes, deletions and changes made with no net on both devices come out as for any other record
//  - no screen, paper, figure or file of the app changes by it (munim/tests/dump.js reads them all, before and after)
//  - a supervisor's phone gets nothing of them, not even in what travels on the wire
//  - a script that breaks on them, or the older one put back, never holds up an entry
// Run: NODE_OPTIONS="--require $PWD/munim/tests/nowelcome.js" node test/e2e-160.js
const http = require('http');
const fs = require('fs');
const path = require('path');
const assert = require('assert');
const { chromium } = require('playwright');
const { makeEnv, loadCode } = require('./gas-mock');

const DIST = process.env.DIST ? path.resolve(process.env.DIST) : path.join(__dirname, '..', 'dist');
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.json': 'application/json', '.png': 'image/png', '.txt': 'text/plain', '.woff2': 'font/woff2' };
const DUMP = ((s) => s.slice(s.indexOf('async (opt)')).trim())(fs.readFileSync(path.join(__dirname, '..', 'munim', 'tests', 'dump.js'), 'utf8'));
// a script from before: it does not know the type, says nothing of it, and keeps no place for it
const BEFORE = `var tabNow = tabOf_, syncNow = opSync_;
tabOf_ = function (t) { return t === 'mud' ? null : tabNow(t); };
opSync_ = function (me, req) { var o = syncNow(me, req); delete o.mud; if (o.cp && typeof o.cp === 'object') delete o.cp.mud; if (o.recs) o.recs = o.recs.filter(function (r) { return r.t !== 'mud'; }); return o; };`;
let pass = 0;
const ok = (name, cond, extra) => {
  assert.ok(cond, name + (extra !== undefined ? ' — ' + JSON.stringify(extra).slice(0, 900) : ''));
  pass++;
  console.log('  ok  ' + name);
};

(async () => {
  const env = makeEnv();
  if (process.env.OLD_GS) env.run(fs.readFileSync(process.env.OLD_GS, 'utf8'));
  else env.run(BEFORE);
  const OWNER_KEY = /sh_[0-9a-f]{40}/.exec(env.run('setup_()'))[0];
  const wire = []; // [key, request, answer]: everything that travels
  const api = http
    .createServer((req, res) => {
      res.setHeader('Access-Control-Allow-Origin', '*');
      if (req.method !== 'POST') return res.writeHead(req.method === 'OPTIONS' ? 405 : 200).end('ok');
      const chunks = [];
      req.on('data', (c) => chunks.push(c));
      req.on('end', () =>
        setTimeout(() => {
          const q = Buffer.concat(chunks).toString('utf8'),
            a = env.ctx.doPost({ postData: { contents: q } }).getContent();
          wire.push([JSON.parse(q).k, q, a]);
          res.end(a);
        }, 30),
      );
    })
    .listen(8795);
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
    .listen(8095);
  const API = 'http://localhost:8795/exec',
    APP = 'http://localhost:8095/CONVEX_TRACKER/';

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
  const synced = (page) => page.waitForFunction(() => Sync.state === 'ok' && Sync.dirty.size === 0 && !Sync.busy, null, { timeout: 40000 });
  const sync = async (page) => {
    await page.evaluate(() => Sync.run());
    await synced(page);
  };
  const join = async (page) => {
    await page.click('[data-act="settings"]');
    await page.click('[data-act="cloud"]');
    await page.fill('#c-url', API);
    await page.fill('#c-key', OWNER_KEY);
    await page.click('[data-act="cloud-connect"]');
    await synced(page);
    await page.evaluate(() => closeAllSheets());
  };
  /** Everything the app shows, prints and exports, as fingerprints; the clock is held still for it. */
  const dump = (page) =>
    page.evaluate(
      async ([src, T0]) => {
        const RD = window.Date,
          fn = (0, eval)('(' + src + ')');
        class FD extends RD {
          constructor(...a) {
            if (a.length) super(...a);
            else super(T0);
          }
          static now() {
            return T0;
          }
        }
        const was = Sync.lastOk;
        window.Date = FD;
        Sync.lastOk = T0 - 60000; // "last sync" on the settings screen is the one thing that changes by itself
        try {
          return (await fn({})).out;
        } finally {
          window.Date = RD;
          Sync.lastOk = was;
        }
      },
      [DUMP, clock],
    );
  const clock = Date.now();
  const differ = (x, y) => [...new Set([...Object.keys(x), ...Object.keys(y)])].filter((k) => x[k] !== y[k]);
  const papers = (page) =>
    page.evaluate(() =>
      [...S.rec.values()]
        .filter((r) => r.t === 'mud')
        .sort((a, b) => (a.id < b.id ? -1 : 1))
        .map((r) => [r.id, r.k, r.s || '', r.d, !!r.x, r.u, JSON.stringify(r.v)].join('|')),
    );
  const mudTab = () => (env.sheet('_mud') ? env.sheet('_mud').rows.slice(1).filter((r) => r[2]) : []);
  const entryLogs = () => JSON.stringify(['_m', '_tx', '_att'].map((t) => env.sheet(t).rows));

  // ================= the owner's phone, on the script of before =================
  const A = await open(APP),
    a = A.page;
  await a.evaluate(() => {
    const d = (n) => addDays(todayISO(), n);
    const put = (r) => putLocal(r, { silent: true });
    put({ id: 'zzA', t: 'site', n: 'TEST Unjha A', code: 'TA', st: 'active' });
    put({ id: 'zzB', t: 'site', n: 'TEST Patan B', code: 'TB', st: 'active' });
    ensureDefaults();
    const pool = payers()[0].id;
    put({ id: 'zzV', t: 'party', n: 'TEST Giriraj Sand', k: 'vendor' });
    put({ id: 'zzC', t: 'party', n: 'TEST GETCO', k: 'client' });
    put({ id: 'zzG', t: 'gang', n: 'TEST gang', wk: 'sent', s: 'zzA', md: 'names', pm: 'member', act: true, bsl: [{ f: '2000-01-01', b: 'att' }] });
    for (const i of [1, 2, 3]) put({ id: 'zzM' + i, t: 'lab', n: 'TEST Majur ' + i, k: 'L', s: 'zzA', g: 'zzG', act: true, rates: [{ f: '2000-01-01', r: 500 + i * 50 }] });
    for (let k = 0; k < 40; k++) {
      put({ id: 'zzE' + k, t: 'exp', s: k % 3 ? 'zzA' : 'zzB', d: d(-k), a: 100 + k * 37, p: pool, m: k % 2 ? 'cash' : 'upi', c: 'dsl', n: 'diesel ' + k });
      for (const i of [1, 2, 3]) if ((k + i) % 4) put({ id: 'zzM' + i + '_' + d(-k), t: 'att', l: 'zzM' + i, s: 'zzA', d: d(-k), v: k % 5 ? 1 : 1.5 });
    }
    put({ id: 'zzU', t: 'upad', s: 'zzA', d: d(-2), a: 900, p: pool, m: 'cash', l: 'zzM1' });
    put({ id: 'zzI', t: 'inc', s: 'zzA', d: d(-6), a: 250000, p: pool, m: 'bank', pt: 'zzC', gs: 260000, dd: { tds: 5200 }, ra: 'RA-1' });
    UI.site = 'zzA';
    S.meta.site = 'zzA';
    render();
  });
  await join(a);
  ok('the phone is joined; this script says nothing of the papers', (await a.evaluate(() => !S.meta.mudok && !S.meta.cp.mud)) && !env.sheet('_mud'));
  // the helper's own ways of writing his papers
  await a.evaluate(() => {
    mudPut('tn', { name: 'ZZTENDER 66kV Vijapur', est: 12345678, pct: -7.77, res: 'pending' }, { d: '2027-01-15' });
    mudPut('dt', { label: 'ZZDATE bank guarantee', d: '2027-02-01', s: 'zzA', note: '' }, { id: 'mudzzdate', s: 'zzA', d: '2027-02-01' });
    muMuSave(Object.assign(muMu(), { yad: [{ id: 'y1', t: 'ZZYAD cube test', d: addDays(todayISO(), 5) }] }));
    cloPut('zzA', todayISO(), (v) => void (v.s.hajri = 1));
    camDayPut('zzA', todayISO(), { slots: { '09:00': { n: 14, tm: '9:02', by: 'x', pics: ['p1'], px: { p1: { n: 14, tm: '9:02' } } } }, extra: [] });
    boqSave(
      'zzA',
      Array.from({ length: 430 }, (_, i) => ({ k: 'i' + i, no: String(i + 1), d: 'ZZBOQ item ' + i + ' ખોદકામ અને કોન્ક્રીટ કામ, સાઇટ પર, બધા સામાન સાથે', u: 'cum', q: 10 + i, r: 123.45 + i, amount: Math.round((10 + i) * (123.45 + i) * 100) / 100 })),
    );
  });
  const mine = await papers(a);
  ok('he has tenders, dates, reminders, a day\'s closing, camera counts and a BOQ in several parts', mine.length >= 9 && mine.some((x) => /\|bq\|/.test(x)), mine.length);
  await a.evaluate(() => putLocal({ id: 'zzNew1', t: 'exp', s: 'zzA', d: todayISO(), a: 11, p: payers()[0].id, m: 'cash', c: 'oth' }));
  await sync(a);
  ok('with the older script they stay on the phone, no paper travels, and the sync says "all sent"', wire.every(([, q]) => !/"t":"mud"/.test(q)) && (await a.evaluate(() => Sync.state === 'ok' && Sync.dirty.size === 0)) && (await a.evaluate(() => /આ phone માં જ/.test(mudNote()))));
  const was = await dump(a);
  const tabsBefore = (() => {
    env.call({ k: OWNER_KEY, op: 'mirror' });
    return JSON.stringify(['Transactions', 'Material', 'Attendance', 'Sites', 'Labourers', 'Gangs', 'Parties', 'Payers'].map((t) => env.sheet(t).rows));
  })();
  const logs = entryLogs();

  // ================= the new script =================
  env.run(loadCode());
  const w0 = wire.length;
  await sync(a);
  ok('the new script says that it keeps them: they go by themselves', (await a.evaluate(() => S.meta.mudok === 1 && Sync.dirty.size === 0 && mudNote() === '')) && mudTab().length === mine.length, [mudTab().length, mine.length]);
  ok('in rounds of their own, none together with an entry', wire.slice(w0).every(([, q]) => { const t = JSON.parse(q).recs || []; return !t.some((r) => r.t === 'mud') || t.every((r) => r.t === 'mud'); }));
  ok('in the hidden tab; the logs of the entries have not one row more', env.sheet('_mud').hidden && entryLogs() === logs);
  ok('they are on the phone as they were', (await papers(a)).join('\n') === mine.join('\n'));
  let d1 = differ(was, await dump(a));
  ok('not one screen, paper, figure or file of the app has changed (' + Object.keys(was).length + ' read)', d1.length === 0, d1.slice(0, 12));
  env.call({ k: OWNER_KEY, op: 'mirror' });
  ok('nor one letter in the readable tabs', JSON.stringify(['Transactions', 'Material', 'Attendance', 'Sites', 'Labourers', 'Gangs', 'Parties', 'Payers'].map((t) => env.sheet(t).rows)) === tabsBefore);
  const w1 = wire.length;
  await sync(a);
  ok('nothing new: the next sync carries no paper either way', wire.slice(w1).every(([, q, x]) => !/"t":"mud"/.test(q) && !/"t":"mud"/.test(x)) && wire.length > w1);

  // ================= his other device =================
  const B = await open(APP),
    b = B.page;
  await join(b);
  ok('his other device has them all, exactly as they are', (await papers(b)).join('\n') === mine.join('\n'), [(await papers(b)).length, mine.length]);
  ok('the BOQ there is whole: 430 items, the same total', await b.evaluate(() => boqItems('zzA').length === 430) && (await b.evaluate(() => boqTotal(boqItems('zzA')))) === (await a.evaluate(() => boqTotal(boqItems('zzA')))));
  await b.evaluate(() => {
    UI.site = 'zzA';
    S.meta.site = 'zzA';
    render();
  });
  ok('and the same books', differ(was, await dump(b)).length === 0, differ(was, await dump(b)).slice(0, 8));
  await b.evaluate(() => {
    const t = mudOne('tn');
    mudPut('tn', Object.assign({}, t.v, { res: 'won', note: 'ZZWON' }), { id: t.id, d: t.d });
    mudDel('mudzzdate');
  });
  await sync(b);
  await sync(a);
  ok('a change and a deletion on it reach the phone', await a.evaluate(() => mudOne('tn').v.res === 'won' && S.rec.get('mudzzdate').x === true && !mudAll('dt').length));
  ok('and both hold the same', (await papers(a)).join('\n') === (await papers(b)).join('\n'));

  // ---------- both change the same paper with no net: the later change stays, on both
  await A.ctx.setOffline(true);
  await B.ctx.setOffline(true);
  await a.evaluate(() => muMuSave(Object.assign(muMu(), { yad: [{ id: 'y1', t: 'from the phone', d: '2027-03-01' }] })));
  await a.waitForTimeout(60);
  await b.evaluate(() => muMuSave(Object.assign(muMu(), { yad: [{ id: 'y1', t: 'from the laptop, later', d: '2027-03-01' }] })));
  await b.evaluate(() => putLocal({ id: 'zzNew2', t: 'exp', s: 'zzA', d: todayISO(), a: 22, p: payers()[0].id, m: 'cash', c: 'oth' }));
  await B.ctx.setOffline(false);
  await sync(b);
  await A.ctx.setOffline(false);
  await sync(a);
  await sync(b);
  ok('changed on both with no net: the later one stays, on both', (await a.evaluate(() => muMu().yad[0].t)) === 'from the laptop, later' && (await b.evaluate(() => muMu().yad[0].t)) === 'from the laptop, later');
  ok('and the entry made with no net is on both', (await a.evaluate(() => S.rec.has('zzNew2'))) && (await b.evaluate(() => S.rec.has('zzNew2'))));

  // ================= a supervisor =================
  await a.click('[data-act="settings"]');
  await a.click('[data-act="users"]');
  await a.waitForSelector('[data-act="user-new"]');
  await a.click('[data-act="user-new"]');
  await a.fill('#u-n', 'TEST Manager');
  for (const p of ['upad', 'pay', 'inc', 'rep', 'loan']) await a.click('[data-uperm="' + p + '"]');
  await a.click('[data-act="user-save"]');
  await a.waitForSelector('#inv-link');
  const link = await a.inputValue('#inv-link');
  await a.evaluate(() => closeAllSheets());
  await synced(a);
  const M = await open(link),
    m = M.page;
  await m.click('[data-act="join-yes"]');
  await synced(m);
  await m.evaluate(() => Sync.run({ full: true }));
  await synced(m);
  const his = wire.filter(([k]) => k !== OWNER_KEY);
  ok('a manager with every permission: no paper on his phone', await m.evaluate(() => isMember() && [...S.rec.values()].every((r) => r.t !== 'mud') && S.rec.size > 60 && !S.meta.mudok));
  ok('and nothing of them on the wire to him', his.length >= 3 && his.every(([, q, x]) => !/mud|ZZTENDER|ZZYAD|ZZBOQ|ZZDATE|ZZWON|clo_zzA|laptop, later/.test(x)), his.map((x) => x[2]).find((x) => /mud|ZZ[A-Z]{3}|clo_zzA/.test(x)));
  await m.evaluate(() => putLocal({ id: 'mudforged', t: 'mud', k: 'tn', d: todayISO(), v: { name: 'forged' } }, { silent: true }));
  await m.evaluate(() => Sync.run());
  await m.waitForTimeout(1500);
  ok('a paper forged on his phone never reaches the Sheet', !mudTab().some((r) => r[3] === 'mudforged'));

  // ================= a script that breaks on them; the older one put back =================
  env.run('var storeNow = storeMud_; storeMud_ = function () { throw new Error("Service Spreadsheets failed while accessing document"); };');
  await a.evaluate(() => {
    mudPut('tn', { name: 'ZZSECOND tender' }, { id: 'mudzz2', d: '2027-04-01' });
    putLocal({ id: 'zzNew3', t: 'exp', s: 'zzA', d: todayISO(), a: 33, p: payers()[0].id, m: 'cash', c: 'oth' });
  });
  await a.waitForFunction(() => !Sync.dirty.has('zzNew3'), null, { timeout: 20000 });
  ok('the papers\' tab cannot be written: the entry has gone all the same', env.sheet('_tx').rows.some((r) => /"zzNew3"/.test(r[2])));
  await a.evaluate(() => Sync.run({ force: true }));
  await a.waitForFunction(() => Sync.state === 'ok' && !Sync.busy && !S.meta.mudok, null, { timeout: 30000 });
  ok('they wait for six hours, the sync is at rest and says "all sent"', await a.evaluate(() => S.meta.mudt > Date.now() + 5 * 36e5 && Sync.dirty.size === 0 && S.rec.get('mudzz2').v.name === 'ZZSECOND tender'));
  env.run('storeMud_ = storeNow;');
  await a.evaluate(() => {
    S.meta.mudt = 0; // six hours later
  });
  await sync(a);
  ok('then they go', mudTab().some((r) => r[3] === 'mudzz2'));

  env.run(BEFORE);
  await a.evaluate(() => {
    mudPut('tn', { name: 'ZZTHIRD tender' }, { id: 'mudzz3', d: '2027-05-01' });
    putLocal({ id: 'zzNew4', t: 'exp', s: 'zzA', d: todayISO(), a: 44, p: payers()[0].id, m: 'cash', c: 'oth' });
  });
  await a.waitForFunction(() => Sync.state === 'ok' && !Sync.busy && Sync.dirty.size === 0 && !S.meta.mudok, null, { timeout: 30000 });
  ok('the older script put back: entries go on, the papers stay on the phone, nothing is shown as refused', env.sheet('_tx').rows.some((r) => /"zzNew4"/.test(r[2])) && !mudTab().some((r) => r[3] === 'mudzz3') && (await a.evaluate(() => S.rec.get('mudzz3').v.name === 'ZZTHIRD tender' && ![...S.rec.values()].some((r) => r.rj))));
  env.run(loadCode());
  await sync(a);
  await sync(b);
  ok('and with the new one again they are on the other device too', (await b.evaluate(() => (S.rec.get('mudzz3') || { v: {} }).v.name)) === 'ZZTHIRD tender' && (await papers(a)).join('\n') === (await papers(b)).join('\n'));

  // ================= the whole Sheet read again; a paper too big =================
  await a.evaluate(() => Sync.run({ full: true }));
  await synced(a);
  ok('"read the whole Sheet again": nothing is lost, nothing sent twice', (await papers(a)).join('\n') === (await papers(b)).join('\n') && (await a.evaluate(() => Sync.dirty.size === 0)));
  const n0 = mudTab().length;
  await a.evaluate(() => mudPut('bq', { i: 99, items: ['ક'.repeat(46000)] }, { id: 'mudzzbig', s: 'zzB' }));
  await a.evaluate(() => putLocal({ id: 'zzNew5', t: 'exp', s: 'zzA', d: todayISO(), a: 55, p: payers()[0].id, m: 'cash', c: 'oth' }));
  await synced(a);
  ok('a paper no cell can hold stays on the phone, without a word, and the entries go on', mudTab().length === n0 && (await a.evaluate(() => S.rec.has('mudzzbig') && !S.rec.get('mudzzbig').rj)) && env.sheet('_tx').rows.some((r) => /"zzNew5"/.test(r[2])));
  ok('no script error on any phone', errors.length === 0, errors);

  await browser.close();
  api.close();
  site.close();
  console.log('\ne2e-160: ' + pass + ' checks passed');
  process.exit(0);
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
