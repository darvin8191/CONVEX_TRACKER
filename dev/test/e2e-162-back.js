// v1.6.2: the phone's Back key closes the sheet on top; a form with something typed in it stays; with no sheet open Back is what it was.
// Every press here is a true step of the browser's history (page.goBack() and history.back() in turn). The browser's own rule, that steps
// added without a touch are jumped over, holds only for its real Back button and is not seen here.
// Run: DIST=<build> node test/e2e-162-back.js   (port 8471; SEED=<n> other random steps, STEPS=<n> how many, ONLY_RANDOM=1 only those)
const http = require('http');
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');

const DIST = process.env.DIST ? path.resolve(process.env.DIST) : path.join(__dirname, '..', 'dist');
const PORT = Number(process.env.PORT) || 8471;
const STEPS = Number(process.env.STEPS) || 50;
const DATA = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'munim', 'tests', 'seed.json'), 'utf8')).filter((r) => r.t !== 'att');
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.json': 'application/json', '.png': 'image/png', '.txt': 'text/plain', '.woff2': 'font/woff2' };
const LINE = 'ભરેલું form બંધ કરવું હોય તો ઉપર ✕ દબાવો';
let pass = 0,
  fail = 0;
const ok = (name, cond, extra) => {
  cond ? pass++ : fail++;
  console.log((cond ? '  ok    ' : '  FAIL  ') + name + (cond || extra === undefined ? '' : ' — ' + JSON.stringify(extra).slice(0, 600)));
};

(async () => {
  let broken = false,
    noNav = false;
  const srv = http.createServer((req, res) => {
    const p0 = decodeURIComponent(req.url.split('?')[0]);
    const p = p0.endsWith('/') ? p0 + 'index.html' : p0;
    const f = path.join(DIST, p);
    if (!f.startsWith(DIST) || !fs.existsSync(f)) return res.writeHead(404).end('no');
    let body = fs.readFileSync(f);
    if (broken && p === '/index.html') body = Buffer.from(body.toString('utf8').replace('/* ===== MUNIMJI BEGIN ===== */', "throw new Error('TEST: the helper fails');"));
    res.writeHead(200, { 'Content-Type': MIME[path.extname(f)] || 'application/octet-stream', 'Cache-Control': 'max-age=600' }).end(body);
  });
  await new Promise((r) => srv.listen(PORT, '127.0.0.1', r));
  const U = 'http://127.0.0.1:' + PORT + '/';
  const browser = await chromium.launch();
  const errors = [];
  const open = async (o) => {
    o = o || {};
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, timezoneId: 'Asia/Kolkata', locale: 'en-IN', serviceWorkers: o.sw ? 'allow' : 'block', isMobile: true, hasTouch: true });
    await ctx.addInitScript(
      ({ wel, noNav }) => {
        try {
          if (!wel && !localStorage.getItem('mj3')) localStorage.setItem('mj3', JSON.stringify({ set: { wel: 'off' } }));
          // the app's suites run with nowelcome.js, which has switched his welcome off before this line: where a check wants it, on again
          if (wel && /"wel":"off"/.test(localStorage.getItem('mj3') || '')) localStorage.setItem('mj3', '{}');
        } catch (e) {}
        if (noNav) Object.defineProperty(window, 'navigation', { value: undefined });
        // every state that is ever put into the history
        window.STATES = [];
        for (const k of ['pushState', 'replaceState']) {
          const was = history[k];
          history[k] = function (s, ...r) {
            window.STATES.push(JSON.stringify(s));
            return was.call(this, s, ...r);
          };
        }
      },
      { wel: !!o.wel, noNav },
    );
    const p = await ctx.newPage();
    p.on('pageerror', (e) => /TEST: the helper fails/.test(e.message) || errors.push(e.message));
    p.on('console', (m) => /munim back/.test(m.text()) && errors.push(m.text()));
    await p.goto('about:blank'); // where Back ends up when the app is left
    await p.goto(U);
    await p.waitForFunction(() => typeof S !== 'undefined' && S.loaded);
    if (!o.empty)
      await p.evaluate(
        async ([recs, member]) => {
          for (const r of recs) putLocal(Object.assign({}, r), { silent: true });
          if (member) S.meta.me = { name: 'TEST', role: 'member', sites: [recs.find((r) => r.t === 'site').id], perms: { att: true, exp: true, mat: true }, payer: 'x' };
          setSite(recs.find((r) => r.t === 'site').id);
          await new Promise((r) => setTimeout(r, 300));
        },
        [DATA, !!o.member],
      );
    await p.waitForTimeout(700);
    return p;
  };
  const LEFT = 'left';
  const st = async (p) =>
    p.url() === 'about:blank'
      ? LEFT
      : p.evaluate(() => ({
          v: UI.view,
          h: location.hash,
          n: UI.sheets.length,
          dom: document.querySelectorAll('#sheets .ov').length,
          top: UI.sheets.length ? topSheet().querySelector('h3').innerText.trim() : '',
          a4: !!Prt.doc,
          amt: ($('#t-a') || {}).value,
          say: $('#toasts').innerText.trim(),
          s: JSON.stringify(history.state),
          rec: S.rec.size,
        }));
  let turn = 0;
  const back = async (p) => {
    if (turn++ % 2) await p.goBack({ timeout: 3000 }).catch(() => {});
    else await p.evaluate(() => history.back()).catch(() => {});
    await p.waitForTimeout(150);
    return st(p);
  };
  /** Presses until the app is left: what was seen on the way. */
  const out = async (p, max) => {
    const seen = [];
    for (let i = 0; i < (max || 14); i++) {
      const x = await back(p);
      seen.push(x === LEFT ? LEFT : x.v + x.n + (x.a4 ? 'A4' : ''));
      if (x === LEFT) break;
    }
    return seen;
  };
  const tab = async (p, v) => {
    await p.tap('nav a[data-v="' + v + '"], a[data-v="' + v + '"]');
    await p.waitForTimeout(120);
  };
  const plus = async (p) => {
    await p.tap('#fab');
    await p.waitForTimeout(500);
  };
  const exp = async (p, txt) => {
    await plus(p);
    await p.tap('#sheets .ov:last-child [data-act="tx-new"][data-t="exp"]');
    await p.waitForTimeout(550);
    if (txt) await p.locator('#t-a').pressSequentially(txt);
    await p.waitForTimeout(80);
  };
  const x = async (p) => {
    await p.locator('#sheets .ov:last-child [data-act="sheet-close"]').first().click();
    await p.waitForTimeout(200);
  };
  const run = async (p, f, a) => {
    await p.evaluate(f, a);
    await p.waitForTimeout(250);
    return st(p);
  };
  const end = (p) => p.context().close();

  let p = await open(),
    s = await st(p),
    r;
  const n0 = s.rec;
  const one = async () => {
    console.log('\n1 a fresh start');
    await exp(p, '4321');
    s = await back(p);
    ok('a form with a typed amount stays, nothing typed is lost', s !== LEFT && s.n === 1 && s.amt === '4321', s);
    ok('and the app says its own line about ✕', s.say === LINE, s);
    s = await back(p);
    ok('the same at the next press', s !== LEFT && s.n === 1 && s.amt === '4321' && s.say === LINE, s);
    await x(p);
    s = await st(p);
    ok('✕ closes it; no step of ours is left under him', s.n === 0 && s.s === 'null', s);
    ok('one press then leaves the app, as before', (await back(p)) === LEFT);
    await end(p);

    p = await open();
    await plus(p);
    s = await back(p);
    ok('the "+" sheet: Back closes it, the app stays', s !== LEFT && s.n === 0 && s.v === 'kharch', s);
    await exp(p);
    s = await back(p);
    ok('an empty form: Back closes it', s !== LEFT && s.n === 0, s);
    ok('and the next press leaves the app', (await back(p)) === LEFT);
    await end(p);

    console.log('\n2 after changing tabs');
    const plain = async (f) => {
      const q = await open();
      for (const v of ['hajri', 'party', 'report']) await tab(q, v);
      if (f) await f(q);
      const r = await out(q);
      await end(q);
      return r.join(' ');
    };
    const today = await plain();
    ok('no sheet open: the tabs one by one, then out', today === 'party0 hajri0 kharch0 left', today);
    r = await plain((q) => exp(q));
    ok('an empty form on top: one press more, the tab behind does not move', r === 'report0 ' + today, r);
    r = await plain(async (q) => {
      await exp(q);
      await x(q);
      await plus(q);
      await x(q);
    });
    ok('sheets opened and closed by ✕ leave nothing behind', r === today, r);
    p = await open();
    for (const v of ['hajri', 'party']) await tab(p, v);
    await exp(p, '4321');
    s = await back(p);
    s = await back(p);
    ok('a typed form after tabs: it stays, and the tab behind it too', s.n === 1 && s.amt === '4321' && s.v === 'party' && s.h === '#party' && s.say === LINE, s);
    // the browser may go further back than one step (a long press on Back; steps it jumps over)
    s = await run(p, () => history.go(-2));
    ok('two steps at once: the form and its tab stay all the same', s !== LEFT && s.n === 1 && s.amt === '4321' && s.v === 'party' && s.h === '#party', s);
    await x(p);
    s = await st(p);
    ok('✕ after that: the tab is still his', s.n === 0 && s.v === 'party' && s.h === '#party' && s.s === 'null', s);
    await end(p);

    console.log('\n3 a sheet from a sheet');
    p = await open();
    await tab(p, 'report');
    await run(p, () => sheetSettings());
    s = await run(p, () => sheetSites());
    const two = s.top;
    s = await run(p, () => sheetNew());
    ok('three sheets, three steps', s.n === 3 && s.s === '{"bk":3}', s);
    s = await back(p);
    ok('Back closes the top one only', s.n === 2 && s.top === two && s.dom === 2, s);
    s = await run(p, () => closeSheet());
    ok('✕ on the next: its step goes too', s.n === 1 && s.s === '{"bk":1}', s);
    s = await back(p);
    ok('Back closes the last', s.n === 0 && s.v === 'report' && s.s === 'null', s);
    await run(p, () => (sheetSettings(), sheetSites()));
    s = await run(p, () => closeAllSheets());
    ok('both closed at once: both steps go', s.n === 0 && s.s === 'null' && s.v === 'report', s);
    await run(p, () => sheetSettings());
    await exp2(p);
    s = await back(p);
    ok('a typed form over another sheet: both stay', s.n === 2 && s.amt === '77', s);
    await x(p);
    s = await back(p);
    ok('after ✕ on the form Back closes the sheet under it', s.n === 0 && s.v === 'report', s);
    // a sheet that hands over to another, at once, in the next task, and while our own step is on its way out
    for (const ms of [0, 5, 30, 41, 45, 60, 120]) {
      await run(p, () => sheetSettings());
      await p.evaluate((ms) => {
        closeSheet();
        setTimeout(() => sheetSites(), ms);
      }, ms);
      await p.waitForTimeout(400);
      s = await st(p);
      const s2 = await back(p);
      ok('one sheet hands over to the next after ' + ms + ' ms: it stands, and one Back closes it', s.n === 1 && s.s === '{"bk":1}' && s2.n === 0 && s2.v === 'report', [s, s2]);
    }
    for (const ms of [0, 5, 41, 45, 60]) {
      await run(p, () => (sheetSettings(), 0));
      await p.evaluate((ms) => {
        closeSheet();
        setTimeout(() => go('hajri'), ms);
      }, ms);
      await p.waitForTimeout(400);
      s = await st(p);
      const s2 = await back(p);
      ok('a tab chosen ' + ms + ' ms after a sheet closed: it opens, and Back goes to the one before', s.v === 'hajri' && s.h === '#hajri' && s2 !== LEFT && s2.v === 'report' && s2.n === 0, [s, s2]);
    }
    await plus(p);
    await p.tap('#sheets [data-act="new-hajri"]');
    await p.waitForTimeout(300);
    s = await st(p);
    const s3 = await back(p);
    ok('+ → હાજરી: the tab opens; one Back returns, no empty press', s.v === 'hajri' && s.n === 0 && s3.v === 'report', [s, s3]);
    await end(p);
    async function exp2(q) {
      await run(q, () => sheetTx({ t: 'exp' }));
      await q.waitForTimeout(300);
      await q.locator('#t-a').pressSequentially('77');
    }

    console.log('\n4 the helper');
    p = await open();
    await tab(p, 'party');
    for (const id of ['boq', 'ra', 'inv', 'cafile', 'close', 'dts', 'fest', 'ltr', 'g2b', 't26', 'stm', 'mj', 'pho', 'voice', 'tender', 'tenders', 'use', 'cam', 'smart', 'cloud', 'ai', 'talk']) {
      s = await run(p, (id) => MO.open(id), id);
      if (!s.n) {
        console.log('        (' + id + ' opens no sheet here)');
        continue;
      }
      const m = s.n;
      s = await back(p);
      ok('his "' + id + '": Back closes the top sheet, the tab stays', s !== LEFT && s.n === m - 1 && s.v === 'party', s);
      await run(p, () => closeAllSheets());
    }
    await run(p, () => sheetMunim(''));
    s = await back(p);
    ok('his box, empty: Back closes it', s.n === 0 && s.v === 'party', s);
    await run(p, () => sheetMunim(''));
    await p.locator('#mu-t').pressSequentially('રમેશ ને 500 આપ્યા');
    await p.waitForTimeout(600);
    s = await back(p);
    ok('his box with a line typed: it stays, with the line', s.n === 1 && s.say === LINE && (await p.inputValue('#mu-t')) === 'રમેશ ને 500 આપ્યા', s);
    await p.fill('#mu-t', '');
    await p.waitForTimeout(600);
    s = await back(p);
    ok('the line rubbed out: Back closes it', s.n === 0 && s.v === 'party', s);
    await run(p, () => MO.open('tender'));
    const inp = p.locator('#sheets .ov:last-child input.inp:visible').first();
    await inp.fill('5000000');
    s = await back(p);
    ok('an office tool with a figure typed: it stays', s.n === 1 && s.say === LINE && (await inp.inputValue()) === '5000000', s);
    await x(p);
    ok('then the tabs and out, as before', (r = (await out(p)).join(' ')) === 'kharch0 left', r);
    await end(p);

    console.log('\n5 the A4 view');
    p = await open();
    await tab(p, 'report');
    await run(p, () => openA4());
    await p.waitForFunction(() => Prt.doc);
    s = await st(p);
    ok('from a page: its own step', s.a4 && s.s === '{"a4":1}', s);
    s = await back(p);
    ok('Back closes it', !s.a4 && s.v === 'report' && s.s === 'null', s);
    await run(p, () => openA4());
    await p.waitForFunction(() => Prt.doc);
    await p.tap('[data-act="a4-close"]');
    await p.waitForTimeout(200);
    s = await st(p);
    ok('✕ closes it, its step is gone', !s.a4 && s.s === 'null', s);
    await run(p, () => MO.open('dts'));
    const over = async () => {
      await p.evaluate(() => ((topSheet().a4 = true), openA4()));
      await p.waitForFunction(() => Prt.doc);
      await p.waitForTimeout(100);
      return st(p);
    };
    s = await over();
    ok('over a sheet: both steps', s.a4 && s.n === 1 && s.s === '{"a4":1}', s);
    s = await back(p);
    ok('the first Back closes the A4 view only', !s.a4 && s.n === 1 && s.s === '{"bk":1}', s);
    await over();
    await p.tap('[data-act="a4-close"]');
    await p.waitForTimeout(250);
    s = await st(p);
    ok('✕ on it: the sheet is still there', !s.a4 && s.n === 1 && s.s === '{"bk":1}', s);
    s = await back(p);
    ok('the next Back closes the sheet', s.n === 0 && s.v === 'report', s);
    for (const ms of [0, 38, 41, 45, 60]) {
      await run(p, () => sheetSettings());
      await p.evaluate((ms) => {
        closeSheet();
        setTimeout(() => openA4(), ms);
      }, ms);
      await p.waitForTimeout(600);
      s = await st(p);
      const s2 = await back(p);
      ok('the A4 view ' + ms + ' ms after a sheet closed: it stays open until Back', s.a4 && !s2.a4 && s2.v === 'report' && s2.n === 0, [s, s2]);
    }
    ok('then the tabs and out, as before', (r = (await out(p)).join(' ')) === 'kharch0 left', r);
    await end(p);

    console.log('\n6 a member');
    p = await open({ member: true });
    ok('a member it is', await p.evaluate(() => isMember()));
    await tab(p, 'hajri');
    await exp(p, '250');
    s = await back(p);
    ok('his typed form stays', s.n === 1 && s.amt === '250' && s.v === 'hajri' && s.say === LINE, s);
    await x(p);
    await run(p, () => sheetMunim(''));
    s = await back(p);
    ok('the one-line helper: Back closes it', s.n === 0 && s.v === 'hajri', s);
    ok('then out as before', (r = (await out(p)).join(' ')) === 'kharch0 left', r);
    await end(p);

    console.log('\n7 a reload, a shortcut, an invite link, the welcome, no net');
    p = await open();
    await tab(p, 'party');
    await run(p, () => (sheetSettings(), sheetSites()));
    await p.reload();
    await p.waitForFunction(() => typeof S !== 'undefined' && S.loaded);
    await p.waitForTimeout(1100);
    s = await st(p);
    ok('a reload with two sheets open: the page alone, no step of ours', s.n === 0 && s.v === 'party' && s.s === 'null', s);
    ok('and Back is as before', (r = (await out(p)).join(' ')) === 'kharch0 left', r);
    await end(p);
    p = await open();
    await exp(p, '9');
    await p.reload();
    await p.waitForFunction(() => typeof S !== 'undefined' && S.loaded);
    await run(p, () => sheetSettings());
    await p.waitForTimeout(900);
    s = await st(p);
    const s4 = await back(p);
    ok('a sheet opened at once after a reload: it takes the old step over', s.n === 1 && s.s === '{"bk":1}' && s4.n === 0, [s, s4]);
    ok('and the next press leaves', (await back(p)) === LEFT);
    await end(p);
    p = await open();
    await p.goto(U + '?do=exp');
    await p.waitForFunction(() => typeof S !== 'undefined' && S.loaded && UI.sheets.length);
    await p.waitForTimeout(900);
    s = await st(p);
    ok('a shortcut: the form is open, the address clean', s.n === 1 && !/do=/.test(p.url()), [s, p.url()]);
    await p.locator('#t-a').pressSequentially('60');
    s = await back(p);
    ok('typed in it: it stays', s.n === 1 && s.amt === '60', s);
    await x(p);
    s = await st(p);
    ok('closed: no step left, the address clean', s.s === 'null' && s.n === 0 && !/do=/.test(p.url()), [s, p.url()]);
    await end(p);
    p = await open({ empty: true });
    await p.goto('about:blank');
    await p.goto(U + '#j=' + Buffer.from(JSON.stringify({ u: 'http://127.0.0.1:' + PORT + '/none', k: 'TEST' })).toString('base64').replace(/=+$/, ''));
    await p.waitForFunction(() => typeof S !== 'undefined' && S.loaded && UI.sheets.length);
    await p.waitForTimeout(900);
    s = await st(p);
    ok('an invite link: its sheet, the code out of the address bar', s.n === 1 && !/j=/.test(p.url()), [s, p.url()]);
    s = await back(p);
    ok('Back closes it; the code does not come back', s !== LEFT && s.n === 0 && !/j=/.test(p.url()), [s, p.url()]);
    ok('the next press leaves', (await back(p)) === LEFT);
    await end(p);
    p = await open({ wel: true });
    await p.reload();
    await p.waitForFunction(() => document.documentElement.classList.contains('mjw-on'), null, { timeout: 8000 }).catch(() => {});
    ok('the welcome is on; Back leaves, as before', (await p.evaluate(() => document.documentElement.classList.contains('mjw-on'))) && (await back(p)) === LEFT);
    await end(p);
    p = await open({ sw: true });
    await p.evaluate(() => navigator.serviceWorker.ready.then(() => 1));
    await p.reload(); // the worker takes over from the next load
    await p.waitForFunction(() => navigator.serviceWorker.controller && typeof S !== 'undefined' && S.loaded);
    await p.context().setOffline(true);
    await p.reload();
    await p.waitForFunction(() => typeof S !== 'undefined' && S.loaded);
    await p.waitForTimeout(700);
    await exp(p, '12');
    s = await back(p);
    ok('without net: the same', s.n === 1 && s.amt === '12' && s.say === LINE, s);
    await end(p);

    console.log('\n8 the helper does not start; a browser without the Navigation API');
    broken = true;
    p = await open();
    await tab(p, 'hajri');
    await exp(p, '5');
    s = await back(p);
    ok('the helper fails: the app as it was (Back changes the tab behind)', (await p.evaluate(() => {
        try {
          return !MO; // never filled
        } catch (e) {
          return true;
        }
      })) && s.n === 1 && s.v === 'kharch' && s.s === 'null', s);
    await end(p);
    broken = false;
    noNav = true;
    p = await open();
    await tab(p, 'hajri');
    await exp(p, '5');
    s = await back(p);
    ok('without that API: a typed form stays', s.n === 1 && s.amt === '5' && s.v === 'hajri', s);
    await x(p);
    await plus(p);
    s = await back(p);
    ok('an empty sheet closes', s.n === 0 && s.v === 'hajri' && s.s === 'null', s);
    ok('and out as before', (r = (await out(p)).join(' ')) === 'kharch0 left', r);
    await end(p);
    noNav = false;
  };
  if (!process.env.ONLY_RANDOM) await one().catch((e) => ok('sections 1 to 8 run to their end', false, String(e).slice(0, 300)));

  console.log('\n9 ' + STEPS + ' mixed steps at random');
  let seed = Number(process.env.SEED) || 162;
  const rnd = (n) => ((seed = (seed * 1103515245 + 12345) & 0x7fffffff), (seed >> 8) % n);
  p = await open();
  const start = await st(p);
  let txt = '', // what stands typed in the form on top
    bad = null,
    log = [],
    backs = 0;
  for (let i = 0; i < STEPS && !bad; i++) {
    const a = await st(p);
    let did;
    const k = rnd(10);
    if (k < 5) {
      did = 'back';
      if (!a.n && !a.a4 && (await p.evaluate(() => navigation.currentEntry.index)) <= 1) {
        did = 'tab'; // the next press would leave: tested above
        await tab(p, ['hajri', 'party', 'report', 'kharch'].filter((v) => v !== a.v)[rnd(3)]);
      } else {
        backs++;
        const b = await back(p);
        if (b === LEFT) bad = ['left', a];
        else if (a.a4) (b.a4 || b.n !== a.n || b.v !== a.v) && (bad = ['a4', a, b]);
        else if (a.n) {
          if (b.v !== a.v || b.h !== a.h) bad = ['tab moved behind a sheet', a, b];
          else if (txt && (b.n !== a.n || b.amt !== txt)) bad = ['typed text lost', a, b];
          else if (!txt && b.n !== a.n - 1) bad = ['not one sheet', a, b];
        } else if (b.n) bad = ['a sheet came', a, b];
      }
    } else if (a.a4) {
      did = 'a4 ✕';
      await p.tap('[data-act="a4-close"]');
    } else if (a.n && k === 5) {
      did = '✕';
      await x(p);
      txt = '';
    } else if (a.n && k === 6 && !txt) {
      did = 'all';
      await p.evaluate(() => closeAllSheets());
    } else if (a.n && k === 7) {
      did = 'a4';
      await p.evaluate(() => ((topSheet().a4 = true), openA4()));
    } else if (!a.n && k === 5) {
      did = 'tab';
      await tab(p, ['hajri', 'party', 'report', 'kharch'].filter((v) => v !== a.v)[rnd(3)]);
    } else if (!txt) {
      const f = ['sheetSettings()', 'sheetNew()', 'sheetSites()', "sheetMunim('')", "MO.open('tender')", 'form'][rnd(6)];
      did = f;
      if (f !== 'form') await p.evaluate(f);
      else {
        await p.evaluate(() => closeAllSheets());
        await p.evaluate(() => sheetTx({ t: 'exp' }));
        await p.waitForTimeout(500);
        txt = String(100 + rnd(900));
        await p.locator('#t-a').pressSequentially(txt);
      }
    } else did = '-';
    await p.waitForTimeout(rnd(3) * 60);
    log.push(did);
    const b = await st(p);
    if (!bad && b !== LEFT && (b.n !== b.dom || (txt && b.amt !== txt))) bad = ['sheets', did, b];
  }
  ok(backs + ' presses among them: never a sheet over a changed tab, never typed text lost, always one thing at a time', !bad, [bad, log.join(' · ')]);
  await run(p, () => (Prt.doc && closeA4(), closeAllSheets()));
  await p.waitForTimeout(400);
  s = await st(p);
  const list = await p.evaluate(() => navigation.entries().slice(0, navigation.currentEntry.index + 1).map((e) => e.url.split('#')[1] || ''));
  ok('all closed: no step of ours under him', s.s === 'null', s);
  const way = await out(p, 60);
  ok('out of the app in no more presses than the list has tabs', way[way.length - 1] === LEFT && way.length <= list.length && way.every((z) => z === LEFT || /0$/.test(z)), [way, list]);
  await end(p);

  console.log('\n10 what the steps carry');
  p = await open();
  await exp(p, '88');
  await back(p);
  await run(p, () => (closeAllSheets(), sheetMunim('')));
  await run(p, () => MO.open('ra'));
  await back(p);
  await back(p);
  const states = [...new Set(await p.evaluate(() => STATES))];
  ok('only null and our numbers were ever put into the history', states.every((z) => z === 'null' || /^\{"(bk|a4)":\d\}$/.test(z)) && states.some((z) => /bk/.test(z)), states);
  s = await st(p);
  ok('Back saved nothing', s.rec === n0 && start.rec === n0, [s.rec, start.rec, n0]);
  await end(p);
  ok('no script error', !errors.length, errors);

  await browser.close();
  srv.close();
  console.log(fail ? '\n' + fail + ' of ' + (pass + fail) + ' checks FAILED' : '\n' + pass + ' checks passed');
  process.exit(fail ? 1 : 0);
})().catch((e) => {
  console.log('FAIL', e);
  process.exit(1);
});
