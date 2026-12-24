// v1.6.2: faults of the app's own code, mended by edits at the build (munim/app_edits.json).
//  1 the Cloud screen names a manager "manager" (it said supervisor for every member)   2 the loan types have names on a member's phone
//  3 "N બાકી" counts entries; the helper's papers that wait are named apart; what is sent, and when, stays the same
//  4 an update downloads the page once, and keeps it under both of its names             5 ✎ and × stay on the first line of a card
// Run: DIST=<build> node test/e2e-162-appx.js   (port 8451; SHOTS=<folder> also takes pictures)
const http = require('http');
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');
const { makeEnv } = require('./gas-mock');

const DIST = process.env.DIST ? path.resolve(process.env.DIST) : path.join(__dirname, '..', 'dist');
const PORT = Number(process.env.PORT) || 8451;
const SEED = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'munim', 'tests', 'seed.json'), 'utf8'));
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.json': 'application/json', '.png': 'image/png', '.txt': 'text/plain', '.woff2': 'font/woff2' };
let pass = 0,
  fail = 0;
const ok = (name, cond, extra) => {
  cond ? pass++ : fail++;
  console.log((cond ? '  ok    ' : '  FAIL  ') + name + (cond || extra === undefined ? '' : ' — ' + JSON.stringify(extra).slice(0, 500)));
};

(async () => {
  const env = makeEnv();
  const OWNER = /sh_[0-9a-f]{40}/.exec(env.run('setup_()'))[0];
  const call = (o) => {
    const j = env.call(Object.assign({ k: OWNER }, o));
    if (!j.ok) throw new Error(JSON.stringify(j));
    return j.res || j;
  };
  const S1 = SEED.find((r) => r.t === 'site').id;
  const who = { man: ['att', 'exp', 'mat', 'upad', 'pay', 'inc', 'rep'], sup: ['att', 'exp', 'mat'], haj: ['att'], loan: ['exp', 'loan'] };
  const recs = SEED.concat(Object.keys(who).map((n) => ({ id: 'pool' + n, t: 'payer', n: 'P ' + n, o: 9, u: 1797308351558, by: 'owner', w: 'owner' })));
  for (let i = 0; i < recs.length; i += 400) call({ op: 'sync', recs: recs.slice(i, i + 400), since: {} });

  const A = /convex-tracker-[0-9a-f]{10}/.exec(fs.readFileSync(path.join(DIST, 'sw.js'), 'utf8'))[0];
  const B = 'convex-tracker-bbbbbbbbbb';
  let ver = A,
    down = false,
    pages = []; // the page's downloads, by address
  const wire = [];
  const srv = http.createServer((req, res) => {
    if (req.method === 'POST') {
      const ch = [];
      req.on('data', (c) => ch.push(c));
      return void req.on('end', () => {
        if (down) return req.socket.destroy();
        const q = Buffer.concat(ch).toString('utf8');
        wire.push(q);
        res.writeHead(200, { 'Content-Type': 'text/plain; charset=utf-8' }).end(env.ctx.doPost({ postData: { contents: q } }).getContent());
      });
    }
    const p0 = decodeURIComponent(req.url.split('?')[0]);
    const p = p0.endsWith('/') ? p0 + 'index.html' : p0;
    const f = path.join(DIST, p);
    if (!f.startsWith(DIST) || !fs.existsSync(f)) return res.writeHead(404).end('no');
    let body = fs.readFileSync(f);
    if (p === '/index.html') pages.push(p0);
    if (p === '/index.html' || p === '/sw.js') body = Buffer.from(body.toString('utf8').split(A).join(ver));
    res.writeHead(200, { 'Content-Type': MIME[path.extname(f)] || 'application/octet-stream', 'Cache-Control': 'max-age=600' }).end(body);
  });
  await new Promise((r) => srv.listen(PORT, '127.0.0.1', r));
  const U = 'http://127.0.0.1:' + PORT;
  const browser = await chromium.launch();
  const errors = [];
  const open = async (name, sw) => {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, timezoneId: 'Asia/Kolkata', locale: 'en-IN', serviceWorkers: sw ? 'allow' : 'block', isMobile: true, hasTouch: true });
    await ctx.addInitScript(() => {
      try {
        if (!localStorage.getItem('mj3')) localStorage.setItem('mj3', JSON.stringify({ set: { wel: 'off' } }));
      } catch (e) {}
    });
    const p = await ctx.newPage();
    p.on('pageerror', (e) => errors.push(name + ': ' + e.message));
    await p.goto(U + '/');
    await p.waitForFunction(() => typeof S !== 'undefined' && S.loaded);
    return p;
  };
  const join = async (name, key) => {
    const p = await open(name);
    await p.evaluate(() => sheetCloud());
    await p.fill('#c-url', U + '/exec');
    await p.fill('#c-key', key);
    await p.tap('[data-act="cloud-connect"]');
    await p.waitForFunction(() => S.meta.me && Sync.state === 'ok' && !Sync.busy, null, { timeout: 60000 });
    await p.evaluate(() => closeAllSheets());
    return p;
  };
  const shot = async (p, n) => {
    if (!process.env.SHOTS) return;
    await p.evaluate(() => document.querySelectorAll('#toasts > *').forEach((x) => x.remove()));
    await p.screenshot({ path: path.join(process.env.SHOTS, n + '.png') });
  };
  const sheetText = (p) => p.evaluate(() => topSheet().innerText.replace(/\s+/g, ' '));

  try {
    // ---------- 1, 2: members ----------
    for (const [n, word] of [['man', 'manager'], ['sup', 'supervisor'], ['haj', 'user'], ['loan', 'user']]) {
      const key = call({ op: 'userSave', user: { name: 'M ' + n, sites: [S1], perms: Object.fromEntries(who[n].map((p) => [p, true])), payer: 'pool' + n, days: 0 } }).key;
      const p = await join(n, key);
      await p.evaluate(() => sheetCloud());
      const tag = await p.evaluate(() => topSheet().querySelector('h2 .tag').textContent);
      ok('Cloud: a member with the rights ' + who[n].join(' ') + ' is "' + word + '"', tag === word, tag);
      if (n === 'man') {
        await shot(p, 'cloud-man');
        await p.evaluate(() => (closeAllSheets(), sheetJoin({ url: 'https://script.google.com/macros/s/OTHER/exec', key: 'sh_x' })));
        const t = await sheetText(p);
        ok('the link of another Sheet: "manager તરીકે"', /પહેલેથી manager તરીકે/.test(t), t);
      }
      if (n === 'loan') {
        await p.evaluate(() => (closeAllSheets(), sheetTx(null, { t: 'lin' })));
        await p.waitForSelector('#txb .chip[data-t]');
        const chips = await p.evaluate(() => [...document.querySelectorAll('#txb .chip[data-t]')].map((c) => c.textContent));
        ok('no chip reads "undefined"', chips.length > 1 && !chips.some((c) => /undefined/.test(c)), chips);
        ok('the four loan types have the names of the owner’s form', ['ઉછીના લીધા', 'ઉછીના પાછા આપ્યા', 'ઉછીના આપ્યા', 'ઉછીના પાછા મળ્યા'].every((c) => chips.includes(c)), chips);
        ok('the other chips are as they were', chips.includes('ખર્ચ'), chips);
        await shot(p, 'loan-chips');
      }
      await p.context().close();
    }

    // ---------- 3: what waits ----------
    const a = await join('owner', OWNER);
    ok('the owner is "owner"', (await a.evaluate(() => (sheetCloud(), topSheet().querySelector('h2 .tag').textContent))) === 'owner');
    await a.evaluate(() => closeAllSheets());
    ok('the Sheet’s script keeps the papers', await a.evaluate(() => !!S.meta.mudok));
    down = true;
    const paper = (id) => a.evaluate((id) => void mudPut('tn', { name: 'ZZ ' + id }, { id, d: '2027-01-15' }), id);
    const at = (st) =>
      a.evaluate((st) => {
        Sync.state = st;
        renderBadge();
        const b = document.querySelector('#badge .b1').textContent;
        sheetCloud();
        const c = topSheet().innerText.replace(/\s+/g, ' ');
        const off = topSheet().querySelector('[data-act="cloud-off"]');
        off.click();
        return new Promise((r) => setTimeout(() => {
          const o = off.textContent;
          closeAllSheets();
          setTimeout(() => {
            sheetSettings();
            const s = topSheet().querySelector('[data-act="cloud"] .sub').textContent;
            closeAllSheets();
            r({ b, c, o, s });
          }, 400);
        }, 100));
      }, st);
    await paper('mudzz1');
    await paper('mudzz2');
    await a.waitForFunction(() => Sync.state === 'offline' && !Sync.busy, null, { timeout: 30000 });
    let x = await at('pending');
    ok('two papers wait, no entry: the strip shows no number of entries', x.b === 'નોંધ બાકી', x.b);
    if (process.env.SHOTS) {
      await a.setViewportSize({ width: 360, height: 740 });
      await a.evaluate(() => ((Sync.state = 'pending'), renderBadge()));
      await shot(a, 'strip-notes-360');
      await a.setViewportSize({ width: 390, height: 844 });
      await shot(a, 'strip-notes-390');
    }
    ok('…Cloud names them', /મુનિમજીની 2 નોંધ મોકલવાની બાકી/.test(x.c) && !/2 entry/.test(x.c), x.c);
    ok('…"disconnect" too', x.o === 'મુનિમજીની 2 નોંધ હજી ગઈ નથી — છતાં છૂટું કરવું?', x.o);
    ok('…and Settings', / · નોંધ બાકી$/.test(x.s), x.s);
    x = await at('offline');
    ok('…no net: "Offline", not "2 બાકી"', x.b === 'Offline', x.b);
    await a.evaluate((s) => void putLocal({ id: newId('t'), t: 'exp', s, d: todayISO(), a: 777, c: 'oth', p: 'darvin', m: 'cash', n: 'ZZwait', w: 'owner' }), S1);
    await a.waitForTimeout(1500);
    x = await at('offline');
    ok('one entry and two papers: "1 બાકી"', x.b === '1 બાકી', x.b);
    await shot(a, 'strip');
    x = await at('pending');
    ok('…Cloud says both', /1 entry અને મુનિમજીની 2 નોંધ મોકલવાની બાકી/.test(x.c), x.c);
    ok('…and "disconnect"', x.o === '1 entry અને મુનિમજીની 2 નોંધ હજી ગઈ નથી — છતાં છૂટું કરવું?', x.o);
    ok('…Settings: 1', / · 1 બાકી$/.test(x.s), x.s);
    ok('nothing went off the unsent list', (await a.evaluate(() => Sync.dirty.size)) === 3);
    if (process.env.SHOTS) {
      for (const [w, h] of [[360, 740], [390, 844]]) {
        await a.setViewportSize({ width: w, height: h });
        await a.evaluate(() => ((Sync.state = 'pending'), sheetCloud()));
        await a.waitForTimeout(400);
        await shot(a, 'cloud-wait-' + w);
        await a.evaluate(() => closeAllSheets());
        await a.waitForTimeout(400);
      }
    }
    down = false;
    const w0 = wire.length;
    await a.evaluate(() => Sync.run({ force: true }));
    await a.waitForFunction(() => Sync.state === 'ok' && !Sync.busy && !Sync.dirty.size, null, { timeout: 30000 });
    const sent = wire.slice(w0).map((q) => (JSON.parse(q).recs || []).map((r) => r.t)).filter((r) => r.length);
    ok('the net is back: the entry goes first, the papers in a round of their own (as before)', JSON.stringify(sent) === '[["exp"],["mud","mud"]]', sent);
    ok('the strip is at rest', /✓/.test(await a.textContent('#badge')));
    // entries alone: every word as before
    down = true;
    await a.evaluate((s) => void putLocal({ id: newId('t'), t: 'exp', s, d: todayISO(), a: 778, c: 'oth', p: 'darvin', m: 'cash', n: 'ZZwait2', w: 'owner' }), S1);
    await a.waitForFunction(() => Sync.state === 'offline' && !Sync.busy, null, { timeout: 30000 });
    x = await at('pending');
    ok('entries alone: the same words as before', x.b === '1 બાકી' && /[^\d]1 entry મોકલવાની બાકી/.test(x.c) && x.o === '1 entry હજી ગઈ નથી — છતાં છૂટું કરવું?' && / · 1 બાકી$/.test(x.s), x);
    down = false;
    await a.evaluate(() => Sync.run({ force: true }));
    await a.waitForFunction(() => Sync.state === 'ok' && !Sync.busy, null, { timeout: 30000 });

    // ---------- 5: the card's first line ----------
    const card = async (line, w, h) => {
      await a.setViewportSize({ width: w, height: h });
      await a.evaluate(() => closeAllSheets());
      await a.waitForTimeout(400);
      await a.locator('.mj-fab').first().tap();
      await a.waitForSelector('#mu-t');
      await a.fill('#mu-t', line);
      await a.waitForSelector('#mu-r .mu-h', { timeout: 8000 });
      await a.waitForTimeout(500);
      return a.evaluate(() =>
        [...document.querySelectorAll('#mu-r .mu-h')].map((H) => {
          const R = (e) => e.getBoundingClientRect();
          const mid = (e) => (R(e).top + R(e).bottom) / 2;
          const hit = (p, q) => R(p).left < R(q).right - 0.5 && R(q).left < R(p).right - 0.5 && R(p).top < R(q).bottom - 0.5 && R(q).top < R(p).bottom - 0.5;
          const tag = H.querySelector('.tag'),
            xs = [...H.querySelectorAll('.mu-x')],
            rest = [...H.children].filter((e) => !e.classList.contains('mu-hx')),
            C = R(H.closest('.mu-d') || H.parentElement);
          return { tag: tag.textContent, n: xs.length, off: Math.max(...xs.map((b) => Math.abs(mid(b) - mid(tag)))), clash: rest.some((e) => xs.some((b) => hit(e, b))), out: xs.some((b) => R(b).right > C.right + 0.5 || R(b).width < 44) || rest.some((e) => R(e).right > C.right), h: R(H).height };
        }),
      );
    };
    const LINES = ['સિમેન્ટ 50 થેલી આવી અંબુજા', 'ડીઝલ 2000', '15/12/2025 રેતી 2 ટ્રીપ આવી', 'બધા હાજર'];
    for (const [w, h] of [[360, 740], [390, 844]])
      for (const [i, l] of LINES.entries()) {
        const c = await card(l, w, h);
        if (i === 0) ok('it is the card with the long name', c[0].tag === 'માલ આવ્યો (ઉધાર)', c);
        ok(w + ' px, “' + l + '”: ✎ × beside the type name, over nothing, inside the card', c.length > 0 && c.every((q) => q.off <= 1.5 && !q.clash && !q.out), c);
        await shot(a, 'card-' + i + '-' + w);
      }
    ok('a short card keeps its one line', (await card('ડીઝલ 2000', 390, 844)).every((q) => q.h <= 45));
    await a.context().close();

    // ---------- 4: the update ----------
    const s = await open('sw', true);
    await s.evaluate(() => navigator.serviceWorker.ready);
    await s.reload();
    await s.waitForFunction(() => navigator.serviceWorker.controller !== null && typeof S !== 'undefined' && S.loaded, null, { timeout: 15000 });
    pages = [];
    ver = B;
    await s.evaluate(async () => {
      const reg = await navigator.serviceWorker.getRegistration();
      await reg.update().catch(() => {});
      for (let i = 0; i < 60 && !document.getElementById('upd'); i++) await new Promise((r) => setTimeout(r, 200));
    });
    ok('the update is ready, and the page came down once', (await s.locator('#upd button').count()) === 1 && pages.length === 1, pages);
    await s.tap('#upd button');
    await s.waitForFunction((b) => typeof BUILD !== 'undefined' && BUILD === b && S.loaded, B, { timeout: 15000 });
    const kept = await s.evaluate(async () => {
      const c = await caches.open((await caches.keys())[0]);
      const t = async (u) => (await (await c.match(u)).text());
      return { n: (await c.keys()).length, same: (await t('./')) === (await t('./index.html')), keys: await caches.keys() };
    });
    ok('kept whole under both names, 14 files as before, only the new version', kept.n === 14 && kept.same && kept.keys.join() === B, kept);
    await s.context().setOffline(true);
    pages = [];
    for (const q of ['/', '/index.html', '/?do=exp']) {
      await s.goto(U + q);
      await s.waitForFunction(() => typeof S !== 'undefined' && S.loaded);
      const r = await s.evaluate(() => ({ b: BUILD, u: location.pathname, s: !!navigator.serviceWorker.controller }));
      ok('no net: ' + q + ' opens as the new version, at its own address', r.b === B && r.s && r.u === q.split('?')[0], r);
    }
    ok('…without the server', pages.length === 0, pages);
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
