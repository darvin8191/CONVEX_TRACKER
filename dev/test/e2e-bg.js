// Unsent entries reach the Sheet with the app closed: the service worker sends them when the browser wakes it
// (Background Sync), the page notes it the next time it runs, and nothing is sent twice, lost or changed on the way.
// The real backend code runs on mocked Google services; the browser's "sync" event is fired through DevTools, the
// way Chrome fires it when the net comes back. Run: node test/e2e-bg.js
const http = require('http');
const fs = require('fs');
const path = require('path');
const assert = require('assert');
const { chromium } = require('playwright');
const { makeEnv } = require('./gas-mock');

const DIST = process.env.DIST ? path.resolve(process.env.DIST) : path.join(__dirname, '..', 'dist');
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.json': 'application/json', '.png': 'image/png', '.txt': 'text/plain', '.woff2': 'font/woff2' };
const PORT_API = 8795,
  PORT_SITE = 8095;
let pass = 0;
const ok = (name, cond, extra) => {
  assert.ok(cond, name + (extra !== undefined ? ' — ' + JSON.stringify(extra) : ''));
  pass++;
  console.log('  ok  ' + name);
};
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const until = async (fn, what, ms) => {
  const end = Date.now() + (ms || 20000);
  for (;;) {
    const v = await fn();
    if (v) return v;
    if (Date.now() > end) throw new Error('timed out: ' + what);
    await sleep(100);
  }
};

(async () => {
  const env = makeEnv();
  const OWNER_KEY = /sh_[0-9a-f]{40}/.exec(env.run('setup_()'))[0];
  let down = false, // the "net" between the phones and Google
    hits = 0, // calls that reached the Sheet
    tries = 0, // calls that were attempted at all
    slow = 0;
  const bodies = [];
  const api = http
    .createServer((req, res) => {
      res.setHeader('Access-Control-Allow-Origin', '*');
      if (req.method !== 'POST') return res.writeHead(req.method === 'OPTIONS' ? 405 : 200).end('ok');
      tries++;
      if (down) return req.socket.destroy();
      const chunks = [];
      req.on('data', (c) => chunks.push(c));
      req.on('end', () => {
        hits++;
        const body = Buffer.concat(chunks).toString('utf8');
        bodies.push(body);
        setTimeout(() => res.end(env.ctx.doPost({ postData: { contents: body } }).getContent()), 60 + slow);
      });
    })
    .listen(PORT_API);
  const site = http
    .createServer((req, res) => {
      let p = decodeURIComponent(req.url.split('?')[0]);
      if (p === '/blank.html') return res.writeHead(200, { 'Content-Type': 'text/html' }).end('<!doctype html><title>blank</title>'); // same origin, outside the app's folder
      if (!p.startsWith('/CONVEX_TRACKER/')) return res.writeHead(404).end('no');
      p = p.slice('/CONVEX_TRACKER'.length);
      if (p.endsWith('/')) p += 'index.html';
      const f = path.join(DIST, p);
      if (!f.startsWith(DIST) || !fs.existsSync(f)) return res.writeHead(404).end('no');
      res.writeHead(200, { 'Content-Type': MIME[path.extname(f)] || 'application/octet-stream' }).end(fs.readFileSync(f));
    })
    .listen(PORT_SITE);
  const ORIGIN = 'http://localhost:' + PORT_SITE;
  const API = 'http://localhost:' + PORT_API + '/exec';
  const APP = ORIGIN + '/CONVEX_TRACKER/';

  const browser = await chromium.launch({ headless: !process.env.HEADED }); // HEADED=1 (under xvfb-run): a windowed Chrome fires the sync by itself, see check 11
  const errors = [];
  /** One phone: its own storage and service worker, a helper page outside the app (to look into the storage and to fire the sync event). */
  const phone = async () => {
    const ctx = await browser.newContext({ viewport: { width: 400, height: 820 }, deviceScaleFactor: 1 });
    const h = await ctx.newPage();
    await h.goto(ORIGIN + '/blank.html');
    const cdp = await ctx.newCDPSession(h);
    let regId = null;
    cdp.on('ServiceWorker.workerRegistrationUpdated', (e) => {
      for (const r of e.registrations) if (!r.isDeleted && r.scopeURL === APP) regId = r.registrationId;
    });
    await cdp.send('ServiceWorker.enable');
    const P = { ctx, h, page: null };
    P.open = async (url) => {
      const page = await ctx.newPage();
      page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
      page.on('console', (m) => {
        if (m.type() === 'error' && !/Failed to load resource|net::ERR/.test(m.text())) errors.push('console: ' + m.text());
      });
      await page.goto(url || APP);
      await page.waitForFunction(() => typeof S !== 'undefined' && S.loaded);
      P.page = page;
      return page;
    };
    P.close = async () => {
      // like a user who leaves the app a moment after his last tap: everything he saved is on the phone's disk
      await P.page.evaluate(() => {
        Sync.bgAsk = () => {}; // in these steps the test itself wakes the worker (P.wake), so each can be looked at by itself; step 11 leaves it to the browser
        return persistMetaNow(); // a write made now is finished only after every earlier one
      });
      await P.page.waitForTimeout(150);
      await P.page.close();
      P.page = null;
    };
    /** Chrome's "the net is back" call to the service worker. */
    P.wake = async () => {
      await until(() => regId, 'service worker registration');
      await cdp.send('ServiceWorker.dispatchSyncEvent', { origin: ORIGIN, registrationId: regId, tag: 'ct-push', lastChance: false });
    };
    /** A record of the 'meta' store, read from outside the app (never creates the storage). */
    P.meta = (key) =>
      h.evaluate(async (k) => {
        const dbs = await indexedDB.databases();
        if (!dbs.some((d) => d.name === 'convex_tracker')) return null;
        return new Promise((res) => {
          const rq = indexedDB.open('convex_tracker');
          rq.onsuccess = () => {
            const db = rq.result;
            if (!db.objectStoreNames.contains('meta')) return db.close(), res('NO_STORE');
            const g = db.transaction('meta').objectStore('meta').get(k);
            g.onsuccess = () => (db.close(), res(g.result || null));
          };
          rq.onerror = () => res('ERR');
        });
      }, key);
    P.putMeta = (val) =>
      h.evaluate(
        (v) =>
          new Promise((res) => {
            const rq = indexedDB.open('convex_tracker');
            rq.onsuccess = () => {
              const db = rq.result;
              const t = db.transaction('meta', 'readwrite');
              t.objectStore('meta').put(v);
              t.oncomplete = () => (db.close(), res(true));
            };
          }),
        val,
      );
    return P;
  };
  const synced = (page) => page.waitForFunction(() => Sync.state === 'ok' && Sync.dirty.size === 0 && !Sync.busy && !Sync.lockP, null, { timeout: 30000 });
  const controlled = async (P) => {
    await P.page.evaluate(() => navigator.serviceWorker.ready);
    await P.page.reload();
    await P.page.waitForFunction(() => typeof S !== 'undefined' && S.loaded);
    await P.page.waitForFunction(() => navigator.serviceWorker.controller !== null, null, { timeout: 20000 });
  };
  const plus = async (page) => {
    await page.click('#fab');
    await page.click('.ov .pick [data-act="tx-new"]');
  };
  const spend = async (page, amount, note) => {
    await plus(page);
    await page.fill('#t-a', String(amount));
    await page.click('[data-c="food"]');
    if (note) await page.fill('#t-n', note);
    await page.click('[data-act="tx-save"]');
    await page.waitForTimeout(120);
  };
  /** Log rows of the Sheet that hold this record id (every stored version is one row). */
  const rowsOf = (tab, id) => {
    const sh = env.sheet(tab);
    let n = 0;
    for (let r = 2; r <= sh.getLastRow(); r++) {
      const v = sh.getRange(r, 3).getValues()[0][0];
      if (typeof v === 'string' && v.includes('"id":"' + id + '"')) n++;
    }
    return n;
  };
  const txRows = () => env.sheet('_tx').getLastRow() - 1;

  // ================= owner's phone: a site, connected to his Sheet =================
  const A = await phone();
  let a = await A.open();
  await a.click('[data-act="site-new"]');
  await a.fill('#s-n', 'Sankhari 66kV');
  await a.fill('#s-code', 'SNK');
  await a.click('[data-act="site-save"]');
  await a.evaluate(() => (location.hash = '#kharch'));
  await a.click('[data-act="settings"]');
  await a.click('[data-act="cloud"]');
  await a.fill('#c-url', API);
  await a.fill('#c-key', OWNER_KEY);
  await a.click('[data-act="cloud-connect"]');
  await synced(a);
  await controlled(A);
  a = A.page;
  await synced(a);
  ok('this browser can send with the app closed (Background Sync is there) and the page says so', await a.evaluate(() => Sync.bgOn()));
  await spend(a, 100, 'first');
  await synced(a);
  const row0 = txRows();
  ok('an entry made with the app open goes up as before', row0 >= 1, row0);

  // ----- 1. no net, an entry, the app is closed, the net comes back
  down = true;
  await spend(a, 250, 'cha nasto offline');
  const id1 = await a.evaluate(() => [...Sync.dirty][0]);
  const u1 = await a.evaluate((id) => S.rec.get(id).u, id1);
  ok('with no net the entry waits on the phone', (await a.evaluate(() => Sync.dirty.size)) === 1 && rowsOf('_tx', id1) === 0);
  // the page asks the browser for a background sync when it is left
  const asked = await a.evaluate(async () => {
    const reg = await navigator.serviceWorker.ready;
    let n = 0;
    const real = reg.sync.register.bind(reg.sync);
    reg.sync.register = (t) => (n++, (window.__tag = t), real(t).catch(() => {}));
    Object.defineProperty(document, 'hidden', { configurable: true, get: () => true });
    document.dispatchEvent(new Event('visibilitychange'));
    await new Promise((r) => setTimeout(r, 200));
    delete document.hidden;
    return { n, tag: window.__tag };
  });
  ok('leaving the app with an unsent entry asks the browser for a background sync', asked.n >= 1 && asked.tag === 'ct-push', asked);
  await A.close();
  const before = { hits, tries };
  down = false;
  await A.wake();
  await until(async () => rowsOf('_tx', id1) === 1, 'the worker to deliver the entry');
  ok('app closed, net back: the service worker delivered the entry to the Sheet', rowsOf('_tx', id1) === 1 && hits === before.hits + 1, { hits, before });
  const sentBody = JSON.parse(bodies[bodies.length - 1]);
  ok('…with the same call the page makes (sync, this entry, the page\'s own place in the Sheet)', sentBody.op === 'sync' && sentBody.recs.length === 1 && sentBody.recs[0].id === id1 && sentBody.recs[0].u === u1 && typeof sentBody.since === 'object' && sentBody.k === OWNER_KEY);
  const bg1 = await until(() => A.meta('bg'), 'the worker to write its list');
  ok('…and wrote down exactly that version as delivered', bg1.sent.length === 1 && bg1.sent[0][0] === id1 && bg1.sent[0][1] === u1 && bg1.url === API && bg1.t > 0, bg1);
  const m1 = await A.meta('meta');
  ok('…without touching the page\'s own state (its unsent list and its place in the Sheet are as the page left them)', m1.dirty.length === 1 && m1.dirty[0] === id1);
  // waking again changes nothing: it is not sent a second time
  await A.wake();
  await sleep(700);
  ok('woken again: nothing is sent twice', hits === before.hits + 1 && rowsOf('_tx', id1) === 1, hits - before.hits);

  // the app is opened again
  const hitsOpen = hits;
  a = await A.open();
  await a.waitForFunction(() => Sync.dirty.size === 0, null, { timeout: 10000 });
  await synced(a);
  ok('opened again: the entry is not "unsent" any more and was not sent again', rowsOf('_tx', id1) === 1 && (await a.evaluate(() => Sync.dirty.size)) === 0);
  const pagePush = bodies.slice(hitsOpen).map((b) => JSON.parse(b).recs.length);
  ok('…the page\'s own sync after that sends nothing', pagePush.every((n) => n === 0), pagePush);
  const st1 = await a.evaluate(() => ({ bgl: S.meta.bgl, lastOk: Sync.lastOk, badge: document.getElementById('badge').textContent }));
  ok('…the app knows when that happened and how many went', st1.bgl && st1.bgl.n === 1 && st1.bgl.t === bg1.t && st1.lastOk >= bg1.t && st1.badge.includes('✓'), st1);
  ok('…and the worker\'s list is empty again', ((await A.meta('bg')) || { sent: [] }).sent.length === 0);
  await a.click('#badge');
  const line = await a.textContent('#bgline');
  ok('the Cloud sheet says so in words', /App બંધ હોય તો પણ/.test(line) && /છેલ્લે એ રીતે 1 entry/.test(line), line);
  await a.click('[data-act="sheet-close"]');

  // ----- 2. the app is open in front of the user: the worker leaves it alone
  down = true;
  await a.evaluate(() => {
    clearTimeout(Sync.timer);
    Sync.schedule = () => {}; // the page's own retries are held back, to see what the worker does by itself
  });
  await spend(a, 75, 'page open');
  await a.waitForTimeout(300);
  const t2 = tries;
  await A.wake();
  await sleep(900);
  ok('app open in front: the worker sends nothing (the page does it)', tries === t2 && (await a.evaluate(() => Sync.dirty.size)) === 1, tries - t2);

  // ----- 3. a sync is running elsewhere on this device: the worker waits its turn
  const id3 = await a.evaluate(() => [...Sync.dirty][0]);
  await A.close();
  down = false;
  await A.h.evaluate(() => {
    navigator.locks.request('ct-sync', () => new Promise((res) => (window.__rel = res))); // stands for a page in the middle of its own sync
  });
  await sleep(200);
  const t3 = tries;
  await A.wake();
  await sleep(900);
  ok('a sync is already running on this device: the worker sends nothing meanwhile', tries === t3 && rowsOf('_tx', id3) === 0, tries - t3);
  await A.h.evaluate(() => window.__rel());
  await until(async () => rowsOf('_tx', id3) === 1, 'the worker to deliver after the lock was free');
  ok('…and delivers as soon as that one is over', rowsOf('_tx', id3) === 1);
  a = await A.open();
  await synced(a);
  ok('…once, also after the app is opened', rowsOf('_tx', id3) === 1);

  // ----- 4. an entry changed on the phone after the worker sent it: the newer version still goes
  down = true;
  await a.evaluate(() => {
    clearTimeout(Sync.timer);
    Sync.realSchedule = Sync.schedule;
    Sync.schedule = () => {};
  });
  await spend(a, 500, 'to be corrected');
  const id4 = await a.evaluate(() => [...Sync.dirty][0]);
  const u4 = await a.evaluate((id) => S.rec.get(id).u, id4);
  // the worker's note says: version u4 was delivered. Meanwhile the amount was corrected here (a newer version).
  await a.evaluate((id) => putLocal(Object.assign({}, S.rec.get(id), { a: 550 }), { silent: true }), id4);
  await a.evaluate(() => flushNow());
  const cfg4 = await a.evaluate(() => ({ url: S.meta.cfg.url, uid: myUid(), ep: S.meta.epoch || '' }));
  await A.putMeta({ k: 'bg', url: cfg4.url, uid: cfg4.uid, ep: cfg4.ep, sent: [[id4, u4]], t: Date.now() });
  const n4 = await a.evaluate(() => Sync.adoptBg());
  ok('a note about an older version does not take the corrected entry off the unsent list', n4 === 0 && (await a.evaluate((id) => Sync.dirty.has(id), id4)));
  ok('…and the note is cleared', ((await A.meta('bg')) || { sent: [] }).sent.length === 0);
  // notes made for another Sheet, another person or an earlier state of the Sheet are never used
  const u4b = await a.evaluate((id) => S.rec.get(id).u, id4);
  for (const [what, patch] of [
    ['another Sheet', { url: cfg4.url + 'x' }],
    ['another person', { uid: 'someone' }],
    ['a Sheet that was set up again since', { ep: 'other-epoch' }],
  ]) {
    await A.putMeta(Object.assign({ k: 'bg', url: cfg4.url, uid: cfg4.uid, ep: cfg4.ep, sent: [[id4, u4b]], t: Date.now() }, patch));
    const n = await a.evaluate(() => Sync.adoptBg());
    ok('a note made for ' + what + ' is not used', n === 0 && (await a.evaluate((id) => Sync.dirty.has(id), id4)));
  }
  await a.evaluate(() => {
    Sync.schedule = Sync.realSchedule;
  });
  down = false;
  await a.evaluate(() => Sync.run({ force: true }));
  await synced(a);
  const stored4 = JSON.parse(env.sheet('_tx').getRange(env.sheet('_tx').getLastRow(), 3).getValues()[0][0]);
  ok('the corrected amount is what the Sheet holds', stored4.id === id4 && stored4.a === 550, stored4);

  // ----- 5. many unsent entries: rounds of 250, names before the entries that point to them, each exactly once
  down = true;
  await a.evaluate(() => {
    clearTimeout(Sync.timer);
    Sync.schedule = () => {};
  });
  const made = await a.evaluate(() => {
    const base = [...S.rec.values()].find((r) => r.t === 'exp' && !r.x);
    const ids = [];
    for (let i = 0; i < 620; i++) {
      const r = putLocal(Object.assign({}, base, { id: newId('t'), a: 10 + i, n: 'bulk ' + i }), { silent: true });
      ids.push(r.id);
    }
    const p = putLocal({ id: newId('p'), t: 'party', n: 'Late Supplier', kind: 'vendor' }, { silent: true }); // a name made after 620 entries
    const last = putLocal(Object.assign({}, base, { id: newId('t'), t: 'bill', pt: p.id, a: 999, n: 'bill of the late supplier' }), { silent: true });
    flushNow();
    return { ids, party: p.id, last: last.id };
  });
  await a.evaluate(() => persistMetaNow());
  ok('622 entries wait on the phone', (await a.evaluate(() => Sync.dirty.size)) === 622 && (await a.evaluate(() => idbQueue.length)) === 0);
  await A.close();
  const rows5 = txRows(),
    hits5 = hits;
  down = false;
  await A.wake();
  await until(async () => ((await A.meta('bg')) || { sent: [] }).sent.length === 622, 'the worker to deliver 622 entries', 60000);
  const rounds = bodies.slice(hits5).map((b) => JSON.parse(b).recs);
  ok('the worker sent them in rounds of at most 250', rounds.length === 3 && rounds[0].length === 250 && rounds[1].length === 250 && rounds[2].length === 122, rounds.map((r) => r.length));
  ok('…the new supplier went in the first round, before the bill that names him', rounds[0][0].id === made.party && rounds[2].some((r) => r.id === made.last));
  ok('…and the Sheet got each entry exactly once', txRows() === rows5 + 621 && rowsOf('_m', made.party) === 1 && made.ids.every((id) => rowsOf('_tx', id) === 1) && rowsOf('_tx', made.last) === 1, txRows() - rows5);
  a = await A.open();
  await a.waitForFunction(() => Sync.dirty.size === 0, null, { timeout: 15000 });
  await synced(a);
  ok('opened again: nothing unsent, nothing sent twice', txRows() === rows5 + 621 && (await a.evaluate(() => S.meta.bgl.n)) === 622, txRows() - rows5);

  // ================= a supervisor's phone =================
  await a.click('[data-act="settings"]');
  await a.click('[data-act="users"]');
  await a.waitForSelector('[data-act="user-new"]');
  await a.click('[data-act="user-new"]');
  await a.fill('#u-n', 'Ramesh');
  await a.click('[data-act="user-save"]');
  await a.waitForSelector('#inv-link');
  const link = await a.inputValue('#inv-link');
  await a.click('[data-act="sheet-close"]');
  await synced(a);
  const B = await phone();
  let b = await B.open(link);
  await b.click('[data-act="join-yes"]');
  await synced(b);
  await controlled(B);
  b = B.page;
  await synced(b);

  // ----- 6. his entry, made with no net, goes while his app is closed; the owner receives it
  down = true;
  await spend(b, 350, 'supervisor offline');
  const id6 = await b.evaluate(() => [...Sync.dirty][0]);
  await B.close();
  down = false;
  await B.wake();
  await until(async () => rowsOf('_tx', id6) === 1, 'the worker to deliver the supervisor entry');
  ok('a supervisor\'s unsent entry is delivered with his app closed', rowsOf('_tx', id6) === 1);
  const sentB = JSON.parse(bodies[bodies.length - 1]);
  ok('…with his own key and his own sealed place in the Sheet', sentB.k !== OWNER_KEY && typeof sentB.since === 'string' && /^c1\./.test(sentB.since), typeof sentB.since);
  await a.evaluate(() => Sync.run({ force: true }));
  await a.waitForFunction((id) => S.rec.has(id), id6, { timeout: 15000 });
  ok('…and the owner\'s phone receives it', (await a.evaluate((id) => S.rec.get(id).a, id6)) === 350);

  // ----- 7. the note is lost (phone switched off at the wrong moment): the Sheet does not store it twice
  await h7();
  async function h7() {
    await B.h.evaluate(
      () =>
        new Promise((res) => {
          const rq = indexedDB.open('convex_tracker');
          rq.onsuccess = () => {
            const db = rq.result;
            const t = db.transaction('meta', 'readwrite');
            t.objectStore('meta').delete('bg');
            t.oncomplete = () => (db.close(), res(true));
          };
        }),
    );
  }
  const hits7 = hits;
  await B.wake();
  await until(async () => hits > hits7, 'the worker to send again');
  await sleep(400);
  ok('sent again after a lost note: the Sheet keeps one row', rowsOf('_tx', id6) === 1);
  const bg7 = await B.meta('bg');
  ok('…and the worker leaves the entry to the page (the Sheet answered "I have this already")', !bg7 || bg7.sent.length === 0, bg7);
  b = await B.open();
  await synced(b);
  ok('…the page settles it on the next open, still one row', rowsOf('_tx', id6) === 1 && (await b.evaluate(() => Sync.dirty.size)) === 0);

  // ----- 8. an entry the Sheet refuses stays for the page, which shows it as refused
  down = true;
  await b.evaluate(() => {
    clearTimeout(Sync.timer);
    Sync.schedule = () => {};
  });
  const id8 = await b.evaluate(() => {
    const base = [...S.rec.values()].find((r) => r.t === 'exp' && !r.x && r.id.indexOf(myUid() + '-t') === 0);
    return putLocal(Object.assign({}, base, { id: newId('t'), d: addDays(todayISO(), -40), n: 'too old' }), { silent: true }).id; // older than his 7 days
  });
  await b.evaluate(() => flushNow());
  await B.close();
  down = false;
  const hits8 = hits;
  await B.wake();
  await until(async () => hits > hits8, 'the worker to try the old entry');
  await sleep(400);
  const bg8 = await B.meta('bg');
  ok('a refused entry is not written down as delivered', rowsOf('_tx', id8) === 0 && (!bg8 || !bg8.sent.some((p) => p[0] === id8)), bg8);
  b = await B.open();
  await b.waitForFunction((id) => (S.rec.get(id) || {}).rj === 'date', id8, { timeout: 20000 });
  ok('…the page shows it as refused when the app is opened (as before)', (await b.textContent('#badge')).includes('ગઈ નથી'));

  // ----- 9. his key is withdrawn: the worker stops quietly, nothing is marked as sent
  await b.evaluate((id) => {
    const r = S.rec.get(id);
    r.x = true; // he deletes the refused entry
    putLocal(r, { silent: true });
  }, id8);
  await b.evaluate(() => Sync.run({ force: true }));
  await b.waitForFunction(() => !Sync.busy && !Sync.lockP);
  down = true;
  await b.evaluate(() => {
    clearTimeout(Sync.timer);
    Sync.schedule = () => {};
  });
  await spend(b, 60, 'after the key is gone');
  const id9 = await b.evaluate(() => [...Sync.dirty].pop());
  await B.close();
  const users = env.call({ k: OWNER_KEY, op: 'users' }).users;
  const ram = users.find((u) => u.name === 'Ramesh');
  env.call({ k: OWNER_KEY, op: 'userDel', uid: ram.uid });
  down = false;
  const hits9 = hits;
  await B.wake();
  await until(async () => hits > hits9, 'the worker to try with the withdrawn key');
  await sleep(400);
  const bg9 = await B.meta('bg');
  ok('key withdrawn: nothing is stored, nothing is marked as delivered', rowsOf('_tx', id9) === 0 && (!bg9 || !bg9.sent.some((p) => p[0] === id9)));

  // ----- 10. the worker is woken on a phone whose storage does not exist yet: the app still opens
  const C = await phone();
  let c = await C.open();
  await controlled(C);
  await C.close();
  await C.h.evaluate(
    () =>
      new Promise((res) => {
        const rq = indexedDB.deleteDatabase('convex_tracker');
        rq.onsuccess = rq.onerror = rq.onblocked = () => res(true);
      }),
  );
  await C.wake();
  await sleep(800);
  c = await C.open();
  ok('storage made by the worker first: the app opens and can save', await c.evaluate(() => S.loaded && !S.failed && IDB.ok));
  await c.click('[data-act="site-new"]');
  await c.fill('#s-n', 'After worker');
  await c.click('[data-act="site-save"]');
  await c.waitForTimeout(300);
  await c.reload();
  await c.waitForFunction(() => typeof S !== 'undefined' && S.loaded);
  ok('…and what is saved there is still there after a restart', await c.evaluate(() => [...S.rec.values()].some((r) => r.t === 'site' && r.n === 'After worker')));

  // ----- 11. the whole chain with no help from the test, as it happens on a site: no net when the entry is saved (the page
  // asks the browser right then, while it is open), the app is closed, the net comes back, the browser wakes the worker,
  // the worker delivers. A windowed Chrome does this (HEADED=1 under xvfb-run); the headless test browser has Background
  // Sync switched off, so there the worker is woken through DevTools instead.
  await a.evaluate(() => {
    clearTimeout(Sync.timer);
    Sync.schedule = () => {}; // the page itself is kept from sending, so only the worker can deliver this one
    Sync.run = () => Promise.resolve(false);
  });
  await A.ctx.setOffline(true);
  await spend(a, 45, 'real path');
  const id11 = await a.evaluate(() => [...Sync.dirty].pop());
  const asked11 = await a.evaluate(async () => {
    await persistMetaNow();
    try {
      return (await (await navigator.serviceWorker.ready).sync.getTags()).join();
    } catch (e) {
      return 'n/a';
    }
  });
  await a.close(); // the app is closed while there is no net
  A.page = null;
  const t11 = Date.now();
  await A.ctx.setOffline(false); // the net comes back
  let self11 = false;
  try {
    await until(async () => rowsOf('_tx', id11) === 1, 'the browser to fire the sync by itself', process.env.HEADED ? 30000 : 3000);
    self11 = true;
  } catch (e) {}
  console.log('  ..  saved with no net (asked: ' + asked11 + '), app closed, net back: the browser itself woke the worker and the entry went: ' + (self11 ? 'yes, after ' + (Date.now() - t11) + ' ms' : 'no'));
  if (process.env.HEADED) ok('a windowed Chrome delivers by itself an entry saved with no net, after the app was closed and the net came back', self11 && asked11 === 'ct-push', asked11);
  if (!self11) {
    await A.wake();
    await until(async () => rowsOf('_tx', id11) === 1, 'the worker to deliver');
  }
  ok('the entry of the last check is in the Sheet once', rowsOf('_tx', id11) === 1);

  ok('no script errors on any phone', errors.length === 0, errors);
  console.log('\n' + pass + ' background-sync checks passed');
  await browser.close();
  api.close();
  site.close();
})().catch((e) => {
  console.error('\nFAILED:', e.message);
  process.exit(1);
});
