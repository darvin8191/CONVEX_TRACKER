// CONVEX_TRACKER lifecycle test, part 2: enter the whole TEST site into the real app (owner's phone + the supervisor's
// phone, against the real Sheet script in a test Google environment), month by month, the way it happens on site;
// read every figure from the screens, the app's own functions, the Excel export and the Sheet's tabs.
// Run: python3 gen.py && node run.js && python3 compare.py   (build first: python3 build.py)
'use strict';
const http = require('http');
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');
const PWA = process.env.PWA || path.resolve(__dirname, '..', '..'); // the folder with src/, test/, apps-script/ and the built dist/
const { makeEnv } = require(PWA + '/test/gas-mock');
const XLSX = require(path.join(PWA, 'dist', 'xlsx.full.min.js'));
const DIST = PWA + '/dist';
const OUT = __dirname;
const E = JSON.parse(fs.readFileSync(path.join(OUT, 'entries.json'), 'utf8'));
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.json': 'application/json', '.png': 'image/png', '.txt': 'text/plain' };
const HELP = fs.readFileSync(path.join(OUT, 'page-helpers.js'), 'utf8');
const t0 = Date.now();
const log = (...a) => console.log(((Date.now() - t0) / 1000).toFixed(0).padStart(5) + 's', ...a);

const ACT = { ids: {}, probes: [], ui: {}, checkpoints: {}, errors: [], rejects: [] };

(async () => {
  const env = makeEnv();
  const OWNER_KEY = /sh_[0-9a-f]{40}/.exec(env.run('setup_()'))[0];
  const api = http
    .createServer((req, res) => {
      res.setHeader('Access-Control-Allow-Origin', '*');
      if (req.method !== 'POST') return res.writeHead(req.method === 'OPTIONS' ? 405 : 200).end('ok');
      const chunks = []; // whole bytes first: a Gujarati letter (3 bytes) can be split between two network chunks
      req.on('data', (c) => chunks.push(c));
      req.on('end', () => setTimeout(() => res.end(env.ctx.doPost({ postData: { contents: Buffer.concat(chunks).toString('utf8') } }).getContent()), 5));
    })
    .listen(8297);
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
    .listen(8197);
  const API = 'http://localhost:8297/exec';
  const APP = 'http://localhost:8197/CONVEX_TRACKER/';
  const browser = await chromium.launch();
  const open = async (url, who) => {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 860 }, timezoneId: 'Asia/Kolkata', acceptDownloads: true });
    const page = await ctx.newPage();
    page.on('pageerror', (e) => ACT.errors.push(who + ' pageerror: ' + e.message));
    page.on('console', (m) => {
      if (m.type() === 'error' && !/Failed to load resource|net::ERR/.test(m.text())) ACT.errors.push(who + ' console: ' + m.text());
    });
    await page.goto(url);
    await page.waitForFunction(() => typeof S !== 'undefined' && S.loaded);
    await page.addScriptTag({ content: HELP });
    return { ctx, page };
  };
  const sync = async (page) => {
    for (let i = 0; i < 600; i++) {
      const st = await page.evaluate(async () => {
        if (!Sync.busy) await Sync.run();
        return { busy: Sync.busy, dirty: Sync.dirty.size, state: Sync.state };
      });
      if (!st.busy && !st.dirty && st.state === 'ok') return;
      await page.waitForTimeout(150);
    }
    throw new Error('sync did not finish');
  };
  const save = async (page, act) => {
    const n0 = await page.evaluate(() => UI.sheets.length);
    await page.click('[data-act="' + act + '"]');
    await page.waitForTimeout(150);
    for (let i = 0; i < 2 && (await page.evaluate(() => UI.sheets.length)) >= n0; i++) {
      // a warning (advance limit, cash rule, duplicate) asks for a second tap
      await page.waitForTimeout(250);
      if ((await page.evaluate(() => UI.sheets.length)) >= n0) await page.click('[data-act="' + act + '"]');
    }
    await page.waitForFunction((n) => UI.sheets.length < n, n0, { timeout: 5000 });
  };
  const newIds = async (page, before) => page.evaluate((b) => [...S.rec.keys()].filter((k) => !b.includes(k)), before);
  const allIds = async (page) => page.evaluate(() => [...S.rec.keys()]);

  // ================= owner: site, cloud, masters =================
  const A = await open(APP, 'owner');
  const a = A.page;
  ACT.today = await a.evaluate(() => todayISO());
  await a.click('[data-act="site-new"]');
  await a.waitForSelector('#s-code');
  await a.fill('#s-n', E.site.n);
  await a.fill('#s-code', E.site.code);
  await save(a, 'site-save');
  const SITE = await a.evaluate(() => sites()[0].id);
  ACT.site = SITE;
  await a.evaluate((s) => {
    UI.site = s;
    render();
  }, SITE);
  await a.click('[data-act="settings"]');
  await a.click('[data-act="cloud"]');
  await a.fill('#c-url', API);
  await a.fill('#c-key', OWNER_KEY);
  await a.click('[data-act="cloud-connect"]');
  await a.waitForFunction(() => Sync.cfg() && Sync.state === 'ok', null, { timeout: 30000 });
  await a.evaluate(() => closeAllSheets());
  await sync(a);
  ACT.backendVersion = await a.evaluate(() => S.meta.bv || '');
  const fixRec = (r, PS) => {
    const x = JSON.parse(JSON.stringify(r));
    for (const k of ['s', 'p', 'p2']) if (x[k] === '@SITE') x[k] = SITE;
    for (const k of ['p', 'p2']) if (x[k] === '@PS') x[k] = PS;
    return x;
  };
  await a.evaluate(
    ([ms, SITE]) => {
      for (const m0 of ms) {
        const m = Object.assign({}, m0);
        if (m.s === '@SITE') m.s = SITE;
        if (m.id === 'settings') Object.assign(m, Object.assign({}, settings(), m));
        putLocal(m, { silent: true });
      }
      render();
    },
    [E.masters, SITE],
  );
  await sync(a);
  // ================= the supervisor: a user made with the form =================
  await a.click('[data-act="settings"]');
  await a.click('[data-act="users"]');
  await a.waitForSelector('[data-act="user-new"]');
  await a.click('[data-act="user-new"]');
  await a.click('[data-act="user-preset"][data-set="sup"]');
  await a.fill('#u-n', E.sup.name);
  for (const pm of E.sup.perms) {
    const on = await a.$eval('[data-uperm="' + pm + '"]', (e) => e.classList.contains('on'));
    if (!on) await a.click('[data-uperm="' + pm + '"]');
  }
  await a.click('[data-udays="0"]');
  const siteOn = await a.$eval('[data-usite="' + SITE + '"]', (e) => e.classList.contains('on'));
  if (!siteOn) await a.click('[data-usite="' + SITE + '"]');
  await a.click('[data-act="user-save"]');
  await a.waitForSelector('#inv-link');
  const LINK = await a.inputValue('#inv-link');
  await a.evaluate(() => closeAllSheets());
  await sync(a);
  const PS = await a.evaluate((n) => payers().find((p) => p.n === n).id, E.sup.name);
  ACT.PS = PS;
  ACT.supUser = await a.evaluate((n) => (S.meta.us || []).find((u) => u.name === n), E.sup.name);
  const B = await open(LINK, 'sup');
  const b = B.page;
  await b.click('[data-act="join-yes"]');
  await b.waitForFunction(() => Sync.cfg() && Sync.state === 'ok', null, { timeout: 60000 });
  await sync(b);
  ACT.supUid = await b.evaluate(() => myUid());
  log('setup done: site', SITE, 'pool', PS, 'backend', ACT.backendVersion);

  // ================= month by month =================
  const idOf = (key) => ACT.ids[key] || key;
  const putBatch = async (page, list, who) => {
    if (!list.length) return;
    const recs = list.map((e) => [e.key, fixRec(e.rec, PS)]);
    const ids = await page.evaluate(
      ([recs, who]) => {
        const out = {};
        for (const [key, r0] of recs) {
          const r = Object.assign({}, r0);
          if (String(r.id).startsWith('@')) r.id = newId('t');
          out[key] = putLocal(r, { silent: true }).id;
        }
        render();
        return out;
      },
      [recs, who],
    );
    Object.assign(ACT.ids, ids);
  };
  const ui = {};
  // ---------- the forms ----------
  ui['ui-dep'] = async (e) => {
    const r = fixRec(e.rec, PS);
    const before = await allIds(a);
    await a.evaluate(() => LF.go('kharch', {}));
    await a.click('#fab');
    await a.click('.ov .pick [data-act="tx-new"][data-t="dep"]');
    await a.click('#txb [data-c="' + r.c + '"]');
    await a.fill('#t-a', String(r.a));
    await a.fill('#t-d', r.d);
    await a.selectOption('#t-pt', r.pt);
    await a.click('#txb [data-p="' + r.p + '"]');
    await a.click('#txb [data-m="' + r.m + '"]');
    await a.fill('#t-n', r.n);
    await save(a, 'tx-save');
    const ids = await newIds(a, before);
    ACT.ids[e.key] = ids[0];
    ACT.ui[e.key] = { made: ids.length };
  };
  ui['ui-depr'] = async (e) => {
    const r = fixRec(e.rec, PS);
    const before = await allIds(a);
    await a.evaluate(() => LF.go('kharch', {}));
    await a.click('#fab');
    await a.click('.ov .pick [data-act="tx-new"][data-t="dep"]');
    await a.click('#txb [data-t="depr"]');
    await a.click('#txb [data-c="' + r.c + '"]');
    await a.fill('#t-a', String(r.a));
    await a.fill('#t-d', r.d);
    await a.selectOption('#t-pt', r.pt);
    await a.click('#txb [data-p="' + r.p + '"]');
    await a.click('#txb [data-m="' + r.m + '"]');
    await a.fill('#t-n', r.n);
    await save(a, 'tx-save');
    const ids = await newIds(a, before);
    ACT.ids[e.key] = ids[0];
    ACT.ui[e.key] = { made: ids.length };
  };
  ui['ui-ra'] = async (e) => {
    const r = fixRec(e.rec, PS);
    const before = await allIds(a);
    await a.evaluate(() => LF.go('kharch', {}));
    await a.click('#fab');
    await a.click('.ov .pick [data-act="tx-new"][data-t="inc"]');
    await a.fill('#t-d', r.d);
    await a.selectOption('#t-pt', r.pt);
    await a.click('#txb [data-p="' + r.p + '"]');
    await a.click('#txb [data-m="' + r.m + '"]');
    await a.click('#txb [data-act="mat-tog"][data-v="showRa"]');
    await a.fill('#r-ra', r.ra);
    await a.fill('#r-gs', String(r.gs));
    for (const [k, v] of Object.entries(r.dd)) await a.fill('#txb [data-ded="' + k + '"]', String(v));
    await a.fill('#t-n', r.n);
    ACT.ui[e.key] = { calc: await a.evaluate(() => (document.querySelector('#r-calc') || {}).textContent || '') };
    await save(a, 'tx-save');
    const ids = await newIds(a, before);
    ACT.ids[e.key] = ids[0];
    ACT.ui[e.key].made = ids.length;
  };
  ui['ui-steel'] = async (e) => {
    const r = fixRec(e.rec, PS);
    const before = await allIds(a);
    await a.evaluate(() => LF.go('kharch', {}));
    await a.click('#fab');
    await a.click('.ov .pick [data-act="tx-new"][data-t="bill"]');
    await a.fill('#t-d', r.d);
    await a.selectOption('#t-pt', r.pt);
    await a.click('#txb [data-act="mat-it"][data-v="stl"]');
    for (const [d, n] of Object.entries(r.br)) await a.fill('#txb [data-dia="' + d + '"]', String(n));
    if (!(await a.$('#m-wg'))) await a.click('#txb [data-act="mat-tog"][data-v="showKanta"]');
    await a.fill('#m-wg', String(r.wg));
    await a.fill('#m-wt', String(r.wt));
    await a.fill('#m-veh', r.veh);
    await a.fill('#m-ch', r.ch);
    if (!(await a.$('#m-gr'))) await a.click('#txb [data-act="mat-tog"][data-v="showMore"]');
    await a.fill('#m-gr', r.gr);
    await a.fill('#t-a', String(r.a));
    ACT.ui[e.key] = { calc: await a.evaluate(() => (document.querySelector('#m-calc') || {}).textContent || '') };
    await save(a, 'tx-save');
    const ids = await newIds(a, before);
    ACT.ids[e.key] = ids[0];
    ACT.ui[e.key].made = ids.length;
  };
  ui['ui-gsettle'] = async (e) => {
    const r = fixRec(e.rec, PS);
    const before = await allIds(a);
    await a.evaluate(([s, g, d]) => LF.go('hajri', { site: s, date: d, hw: gangOf(g).wk, hg: g, grid: false }), [SITE, r.g, r.d]);
    await a.click('[data-act="gsettle"][data-g="' + r.g + '"]');
    await a.waitForSelector('#t-a');
    const pre = await a.inputValue('#t-a');
    await a.fill('#t-d', r.d);
    await a.click('#txb [data-p="' + r.p + '"]');
    await a.click('#txb [data-m="' + r.m + '"]');
    await a.fill('#t-n', r.n);
    await save(a, 'tx-save');
    const ids = await newIds(a, before);
    ACT.ids[e.key] = ids[0];
    ACT.ui[e.key] = { prefill: pre, made: ids.length };
  };
  ui['ui-supexp'] = async (e) => {
    const r = fixRec(e.rec, PS);
    const before = await allIds(b);
    await b.evaluate(() => LF.go('kharch', {}));
    await b.click('#fab');
    await b.click('.ov .pick [data-act="tx-new"][data-t="exp"]');
    await b.click('#txb [data-c="' + r.c + '"]');
    await b.click('#txb [data-m="' + r.m + '"]');
    await b.fill('#t-a', String(r.a));
    await b.fill('#t-d', r.d);
    await b.fill('#t-n', r.n);
    await save(b, 'tx-save');
    const ids = await newIds(b, before);
    ACT.ids[e.key] = ids[0];
    ACT.ui[e.key] = { made: ids.length };
  };
  ui['ui-cnt'] = async (e) => {
    const before = await allIds(b);
    await b.evaluate(() => LF.go('kharch', {}));
    await b.click('.poolcard [data-act="cnt-new"]');
    await b.fill('#cn-a', String(e.rec.a));
    await b.click('[data-act="cnt-save"]');
    await b.waitForFunction(() => !UI.sheets.length);
    const ids = await newIds(b, before);
    ACT.ids[e.key] = ids[0];
    ACT.ui[e.key] = { made: ids.length, d: await b.evaluate((id) => (S.rec.get(id) || {}).d, ids[0]) };
  };
  // ---------- steps ----------
  const otPage = (g) => a.evaluate(([site, g]) => LF.go('hajri', { site, hw: gangOf(g).wk, hg: g, grid: false }), [SITE, g]);
  const stepRun = {
    edit: async (s) => {
      const page = s.who === 'sup' ? b : a;
      await page.evaluate(
        ([id, patch]) => {
          const r = S.rec.get(id);
          if (!r) throw new Error('edit: no record ' + id);
          putLocal(Object.assign({}, r, patch), { silent: true });
          render();
        },
        [idOf(s.key), s.patch],
      );
    },
    del: async (s) => {
      const page = s.who === 'sup' ? b : a;
      await page.evaluate((id) => {
        const r = S.rec.get(id);
        if (!r) throw new Error('del: no record ' + id);
        putLocal(Object.assign({}, r, { x: true }), { silent: true });
        render();
      }, idOf(s.key));
    },
    ack: async (s) => {
      const ok = await b.evaluate((id) => {
        const r = S.rec.get(id);
        if (!r || r.ak) return r ? 'already' : 'missing';
        ackAdvance(id);
        return 'ok';
      }, idOf(s.key));
      if (ok !== 'ok') ACT.errors.push('ack ' + s.key + ': ' + ok);
    },
    'ui-ack': async (s) => {
      await b.evaluate(() => LF.go('kharch', { kt: '', kc: '' }));
      const sel = '.poolcard [data-act="pool-ack"][data-id="' + idOf(s.key) + '"]';
      const btn = await b.$(sel);
      ACT.ui['ack:' + s.key] = { shown: !!btn };
      if (btn) await b.click(sel);
      else ACT.errors.push('ui-ack: no button for ' + s.key);
    },
    master: async (s) => {
      await a.evaluate(
        ([id, patch]) => {
          putLocal(Object.assign({}, S.rec.get(id), patch), { silent: true });
          render();
        },
        [s.id, s.patch],
      );
    },
    'ui-gang-basis': async (s) => {
      await a.evaluate(([site, g]) => LF.go('hajri', { site, date: todayISO(), hw: gangOf(g).wk, hg: g, grid: false }), [SITE, s.id]);
      await a.click('[data-act="gang-edit"][data-g="' + s.id + '"]');
      await a.waitForSelector('#g-n');
      await a.click('[data-grp="bs"] [data-v="' + s.bs + '"]');
      if (s.bf === 'start') await a.click('[data-bf]');
      else await a.fill('#g-bf', s.bf);
      await save(a, 'gang-save');
      ACT.ui['basis:' + s.id] = await a.evaluate((g) => gangOf(g).bsl, s.id);
    },
    'ui-edit': async (s) => {
      const id = idOf(s.key);
      await a.evaluate((id) => {
        closeAllSheets();
        sheetTx(null, id);
      }, id);
      await a.waitForSelector('#t-a');
      await a.fill('#t-a', String(s.a));
      if (s.n !== undefined) await a.fill('#t-n', s.n);
      await save(a, 'tx-save');
      ACT.ui['edit:' + s.key] = await a.evaluate((id) => {
        const r = S.rec.get(id);
        return { a: r.a, ak: r.ak || 0, n: r.n };
      }, id);
    },
    'ui-att': async (s) => {
      await a.evaluate(([site, l, d]) => {
        const g = gangOf(S.rec.get(l).g);
        LF.go('hajri', { site, date: d, hw: g.wk, hg: g.id, grid: false });
      }, [SITE, s.lab, s.d]);
      await a.click('[data-act="att"][data-l="' + s.lab + '"][data-v="' + s.v + '"]');
      ACT.ui['att:' + s.key] = await a.evaluate((id) => S.rec.get(id), s.key);
    },
    // how overtime counts (v1.6.3), through the owner's own forms
    'ui-ot-rule': async (s) => {
      await otPage(s.g);
      await a.click('.acts [data-act="ot-way"]');
      await a.waitForTimeout(480); // a tap at the same spot right after a form opened is not acted on (double tap)
      await a.click('#sheets .ov:last-child [data-otx="' + s.x + '"]');
      await save(a, 'ot-way-save');
      ACT.ui[s.kind + ':' + s.g + ':' + s.act] = await a.evaluate((g) => ({ rule: gangOf(g).otw }), s.g);
    },
    'ui-ot-odd': async (s) => {
      await otPage(s.g);
      const chip = () => a.evaluate(() => LF.txt(document.querySelector('.acts [data-act="ot-way"]')));
      const u = { chip: await chip() };
      await a.click('.acts [data-act="ot-way"]');
      await a.waitForTimeout(480); // a tap at the same spot right after a form opened is not acted on (double tap)
      u.prev = await a.evaluate(() => LF.txt(document.querySelector('#sheets .ov:last-child #ot-prev')));
      await save(a, 'ot-way-save');
      u.after = await chip();
      ACT.ui[s.kind + ':' + s.g + ':' + s.act] = u;
    },
    // script 1.6.3: what the supervisor wrote came counted by the gang's rule; the owner only looks
    'ot-auto': async (s) => {
      if (s.g !== 'lfGB') return;
      await otPage(s.g);
      ACT.ui[s.kind + ':' + s.g + ':' + s.act] = { chip: await a.evaluate(() => LF.txt(document.querySelector('.acts [data-act="ot-way"]'))) };
    },
    'ui-ot-range': async (s) => {
      await otPage(s.g);
      await a.click('.acts [data-act="ot-way"]');
      await a.waitForTimeout(480); // a tap at the same spot right after a form opened is not acted on (double tap)
      await a.click('#sheets .ov:last-child [data-otx="' + s.x + '"]');
      await a.click('#sheets .ov:last-child [data-otd="?"]');
      await a.fill('#sheets .ov:last-child #ot-from', s.frm);
      const prev = await a.evaluate(() => LF.txt(document.querySelector('#sheets .ov:last-child #ot-prev')));
      await save(a, 'ot-way-save');
      ACT.ui[s.kind + ':' + s.g + ':' + s.act] = { prev };
    },
    'ui-ot': async (s) => {
      await a.evaluate(([site, l, d]) => {
        const g = gangOf(S.rec.get(l).g);
        LF.go('hajri', { site, date: d, hw: g ? g.wk : LOOSE, hg: g ? g.id : '', grid: false });
      }, [SITE, s.lab, s.d]);
      await a.click('[data-act="atth"][data-l="' + s.lab + '"]');
      await a.waitForTimeout(480); // a tap at the same spot right after a form opened is not acted on (double tap)
      await a.fill('#sheets .ov:last-child #ot-h', String(s.h));
      if (s.way[1] === ':') {
        await a.click('#sheets .ov:last-child [data-otx="o"]');
        if (s.way[0] === 'o') await a.fill('#sheets .ov:last-child #ot-x', s.way.slice(2));
        else await a.click('#sheets .ov:last-child [data-otf="' + s.way.slice(2) + '"]');
      } else await a.click('#sheets .ov:last-child [data-otx="' + s.way + '"]');
      await save(a, 'atth-save');
      ACT.ui[s.kind + ':' + s.key + ':' + s.act] = { rec: await a.evaluate((id) => S.rec.get(id), s.key) };
    },
    'ui-site-lock': async (s) => {
      await a.evaluate((id) => {
        closeAllSheets();
        sheetSite(id);
      }, SITE);
      await a.waitForSelector('#s-lk');
      await a.fill('#s-lk', s.lk);
      await save(a, 'site-save');
      ACT.ui.siteLock = await a.evaluate((id) => siteOf(id).lk, SITE);
    },
    'ui-locked-try': async (s) => {
      const before = await allIds(b);
      await b.evaluate(() => LF.go('kharch', {}));
      await b.click('#fab');
      await b.click('.ov .pick [data-act="tx-new"][data-t="exp"]');
      await b.click('#txb [data-c="' + s.c + '"]');
      await b.fill('#t-a', String(s.a));
      await b.fill('#t-d', s.d);
      await b.click('[data-act="tx-save"]');
      await b.waitForTimeout(300);
      ACT.ui.lockedTry = { err: await b.evaluate(() => (document.querySelector('#t-err') || {}).textContent || ''), open: await b.evaluate(() => UI.sheets.length), made: (await newIds(b, before)).length };
      await b.evaluate(() => closeAllSheets());
    },
    probe: async (s) => {
      const card = await a.evaluate((PS) => {
        const cards = LF.report(UI.site, todayISO().slice(0, 7), 'cash');
        const c = cards.find((x) => /^Supervisor ખાતાં/.test(x.h2));
        const it = c && c.items.find((x) => x.id === PS);
        const st = poolStatement(PS);
        return { item: it || null, lastDiff: st.lastDiff, last: st.last ? { d: st.last.d, a: st.last.a } : null };
      }, PS);
      ACT.probes.push({ act: s.act, phase: s.phase, what: s.what, expect: s.expect, got: card });
    },
  };

  const months = [...new Set(E.events.map((e) => e.act.slice(0, 7)).concat(E.steps.map((s) => s.act.slice(0, 7))))].sort();
  const lastM = months[months.length - 1];
  const STOP = process.env.STOP_M || '';
  for (const M of months) {
    if (STOP && M > STOP) break;
    // a month of site work arrives in a few minutes here: the Sheet's per-day row limit for a member (3,000) is for one real day
    for (const k of [...env.cache.keys()]) if (k.startsWith('w_')) env.cache.delete(k);
    const evs = E.events.filter((e) => e.act.startsWith(M));
    const sts = E.steps.filter((s) => s.act.startsWith(M));
    // A. owner's own entries (and his forms)
    let batch = [];
    for (const e of evs.filter((e) => e.who === 'own' && !e.late)) {
      if (e.via === 'put') batch.push(e);
      else {
        await putBatch(a, batch, 'own');
        batch = [];
        await ui[e.via](e);
      }
    }
    await putBatch(a, batch, 'own');
    await sync(a);
    // B. the supervisor: hajri, his spending, material lorries, advances confirmed
    await sync(b);
    batch = [];
    for (const e of evs.filter((e) => e.who === 'sup')) {
      if (e.via === 'put') batch.push(e);
      else {
        await putBatch(b, batch, 'sup');
        batch = [];
        await ui[e.via](e);
      }
    }
    await putBatch(b, batch, 'sup');
    for (const s of sts.filter((s) => s.who === 'sup' && s.kind !== 'ui-locked-try')) await stepRun[s.kind](s);
    await sync(b);
    // C. owner again: what came from the supervisor, corrections, amounts on lorries, stopped gangs
    await sync(a);
    for (const s of sts.filter((s) => s.kind === 'probe' && s.phase === 'pre-late')) await stepRun.probe(s);
    await putBatch(a, evs.filter((e) => e.who === 'own' && e.late), 'own');
    for (const s of sts.filter((s) => s.who === 'own' && s.kind !== 'probe')) await stepRun[s.kind](s);
    for (const s of sts.filter((s) => s.kind === 'probe' && s.phase === 'post-late')) await stepRun.probe(s);
    await sync(a);
    // D. the supervisor sees the owner's changes
    await sync(b);
    for (const s of sts.filter((s) => s.kind === 'ui-locked-try')) await stepRun[s.kind](s);
    const rj = await b.evaluate(() => [...S.rec.values()].filter((r) => r.rj).map((r) => ({ id: r.id, t: r.t, d: r.d, rj: r.rj })));
    const rjo = await a.evaluate(() => [...S.rec.values()].filter((r) => r.rj).map((r) => ({ id: r.id, t: r.t, d: r.d, rj: r.rj })));
    if (rj.length || rjo.length) ACT.rejects.push({ M, sup: rj, own: rjo });
    // checkpoint: what the owner's phone shows at the end of this month
    ACT.checkpoints[M] = await checkpoint(a, SITE, PS, M);
    log('month', M, 'events', evs.length, 'steps', sts.length, 'records', await a.evaluate(() => S.rec.size));
  }

  if (STOP) {
    fs.writeFileSync(path.join(OUT, 'actuals.partial.json'), JSON.stringify(ACT));
    log('stopped after', STOP, 'errors', ACT.errors.slice(0, 20), 'rejects', JSON.stringify(ACT.rejects).slice(0, 2000));
    await browser.close();
    api.close();
    site.close();
    return;
  }
  // ================= final =================
  await sync(a);
  await sync(b);
  await sync(a);
  let mr;
  do mr = JSON.parse(env.ctx.doPost({ postData: { contents: JSON.stringify({ k: OWNER_KEY, op: 'mirror' }) } }).getContent());
  while (mr.ok && !mr.done);
  ACT.mirror = mr;
  ACT.store = await a.evaluate(() => [...S.rec.values()]);
  ACT.final = {};
  for (const M of months.filter((m) => m >= '2025-01')) ACT.final[M] = await checkpoint(a, SITE, PS, M, true);
  ACT.finalAll = await finalOwner(a, SITE, PS, months);
  log('final owner screens done');
  // Excel
  {
    await a.evaluate((s) => LF.go('report', { site: s, rs: '' }), SITE);
    const [dl] = await Promise.all([a.waitForEvent('download'), a.click('[data-act="export-xlsx"]')]);
    const file = path.join(OUT, 'export-owner.xlsx');
    await dl.saveAs(file);
    const wb = XLSX.read(fs.readFileSync(file));
    ACT.excel = {};
    for (const n of wb.SheetNames) ACT.excel[n] = XLSX.utils.sheet_to_json(wb.Sheets[n], { defval: '' });
  }
  // Sheet tabs
  ACT.sheet = {};
  for (const n of ['Transactions', 'Attendance', 'Material', 'Gangs', 'Labourers', 'Parties', 'Payers', 'Sites']) {
    try {
      ACT.sheet[n] = env.sheet(n).rows;
    } catch (e) {
      ACT.sheet[n] = null;
    }
  }
  // the supervisor's phone after a complete refresh (what he sees every day), and a brand-new phone of his
  await b.evaluate(() => Sync.run({ full: true }));
  await sync(b);
  ACT.sup = await supView(b, SITE, PS);
  const B2 = await open(LINK, 'sup2');
  await B2.page.click('[data-act="join-yes"]');
  await B2.page.waitForFunction(() => Sync.cfg() && Sync.state === 'ok', null, { timeout: 60000 });
  await sync(B2.page);
  ACT.supFresh = await supView(B2.page, SITE, PS);
  // the owner's second phone: everything back from the Sheet
  const A2 = await open(APP, 'owner2');
  await A2.page.evaluate(([u, k]) => cloudConnect(u, k), [API, OWNER_KEY]);
  await A2.page.waitForFunction(() => Sync.cfg() && Sync.state === 'ok', null, { timeout: 120000 });
  await sync(A2.page);
  ACT.ownFresh = await fnDump(A2.page, SITE, PS, months);
  ACT.ownMain = await fnDump(a, SITE, PS, months);
  ACT.errors.push(...[]);
  fs.writeFileSync(path.join(OUT, 'actuals.json'), JSON.stringify(ACT));
  log('done; errors', ACT.errors.length, 'rejects', ACT.rejects.length);
  await browser.close();
  api.close();
  site.close();
})().catch((e) => {
  console.error(e);
  fs.writeFileSync(path.join(OUT, 'actuals.partial.json'), JSON.stringify(ACT));
  process.exit(1);
});

// ---------------- what one month looks like on the owner's phone ----------------
async function checkpoint(a, SITE, PS, M, full) {
  return a.evaluate(
    ([SITE, PS, M, full]) => {
      const site = siteOf(SITE);
      const o = {};
      const sm = siteSummary(SITE, M),
        sa = siteSummary(SITE, '');
      o.fn = { sm, sa, pools: [...poolBalances()], gangs: {}, gangsM: {}, labs: {}, labsM: {}, parties: {}, loans: loansSummary(), cl: clientSummary(''), dep: depositsSummary(), grid: gridRows(site, M).tot, lim: {} };
      for (const g of gangsAll()) {
        o.fn.gangs[g.id] = gangStats(g.id);
        o.fn.gangsM[g.id] = gangStats(g.id, { ym: M });
        o.fn.lim[g.id] = upadLimit(g.id);
      }
      for (const l of labsAll()) {
        o.fn.labs[l.id] = labStats(l.id, '', SITE);
        o.fn.labsM[l.id] = labStats(l.id, M, SITE);
        if (!l.g) o.fn.lim[l.id] = upadLimit(l.id);
      }
      for (const p of parties()) o.fn.parties[p.id] = partyBal(p.id);
      const st = poolStatement(PS);
      o.fn.ps = { bal: st.bal, got: st.got, spent: st.spent, lastDiff: st.lastDiff, last: st.last ? { d: st.last.d, a: st.last.a } : null, unacked: st.unacked.map((r) => r.id) };
      o.rep = LF.report(SITE, M, '').filter((c) => /^આ મહિનો|^કુલ/.test(c.h2)).map((c) => ({ h2: c.h2, kpis: c.kpis }));
      o.lab = LF.labTable(SITE, M);
      const cash = LF.report(SITE, M, 'cash');
      o.pools = (cash.find((c) => /^પૈસા ક્યાં છે/.test(c.h2)) || { rows: [] }).rows;
      o.supCard = (cash.find((c) => /^Supervisor ખાતાં/.test(c.h2)) || { items: [] }).items;
      o.grid = LF.grid(SITE, M);
      o.kh = {};
      for (const kt of ['', 'exp', 'mat', 'lab', 'pay', 'inc', 'loan', 'dep', 'oth']) o.kh[kt] = LF.kharch(SITE, 'month', M, kt, '');
      o.mat = LF.matReg(SITE, M);
      // gang pages and the day overview: the gangs that worked this month, on their first marked day from the 15th
      o.gp = {};
      o.ov = {};
      const ds = new Set();
      for (const g of gangsForSite(SITE)) {
        const mem = new Set(gangMembers(g.id).map((l) => l.id));
        const dd = [...S.rec.values()].filter((r) => !r.x && r.t === 'att' && r.d.startsWith(M) && (r.g === g.id || mem.has(r.l))).map((r) => r.d).sort();
        if (!dd.length) continue;
        const d = dd.find((x) => x >= M + '-15') || dd[dd.length - 1];
        o.gp[g.id] = Object.assign({ d }, LF.gangPage(SITE, g.id, d));
        ds.add(d);
      }
      for (const d of ds) o.ov[d] = LF.overview(SITE, d);
      if (full) {
        // cash books of every pool with money this month
        o.cb = {};
        for (const p of payers())
          for (const mo of ['cash', 'bank', 'upi']) {
            const k = p.id + '|' + mo;
            const cb = LF.cashbook(k, M);
            if (cb.rows.length || cb.open) o.cb[k] = cb;
          }
      }
      LF.go('kharch', { site: SITE, kt: '', kc: '' });
      return o;
    },
    [SITE, PS, M, !!full],
  );
}
// ---------------- everything that is not by month ----------------
async function finalOwner(a, SITE, PS) {
  return a.evaluate(
    ([SITE, PS]) => {
      const o = {};
      o.rep = LF.report(SITE, todayISO().slice(0, 7), '').map((c) => ({ h2: c.h2, kpis: c.kpis }));
      o.ra = LF.report(SITE, todayISO().slice(0, 7), 'ra').map((c) => ({ h2: c.h2, kpis: c.kpis, rows: c.rows }));
      o.partyRep = LF.report(SITE, todayISO().slice(0, 7), 'party').map((c) => ({ h2: c.h2, rows: c.rows }));
      o.ptab = {};
      for (const k of ['', 'vendor', 'mukadam', 'client', 'lender']) o.ptab[k] = LF.partyTab(k);
      o.ledgers = {};
      for (const p of parties()) o.ledgers[p.id] = LF.ledger(p.id);
      o.khAll = {};
      for (const kt of ['', 'exp', 'mat', 'lab', 'pay', 'inc', 'loan', 'dep', 'oth']) {
        o.khAll[kt] = LF.kharch(SITE, 'all', todayISO().slice(0, 7), kt, '');
        o.khAll[kt].subs = {};
        if (kt) for (const kc of Object.keys(o.khAll[kt].t2).filter((k) => k)) o.khAll[kt].subs[kc] = LF.kharch(SITE, 'all', todayISO().slice(0, 7), kt, kc);
      }
      o.khAllSites = {};
      for (const kt of ['', 'loan', 'oth']) o.khAllSites[kt] = LF.kharch('', 'all', todayISO().slice(0, 7), kt, '');
      o.clFy = {};
      for (const fy of ['2024-25', '2025-26', '2026-27']) o.clFy[fy] = clientSummary('', fy);
      const mr = matRegister(SITE, '');
      o.matAll = { n: mr.rows.length, byItem: [...mr.byItem].map(([k, v]) => [k, v.n, [...v.q], [...v.q2], v.f]), flags: mr.flags.map((f) => [f.r.id, f.fl]) };
      o.basis = {};
      for (const g of gangsAll()) o.basis[g.id] = { label: basisLabel(g), bsl: g.bsl, act: g.act };
      LF.go('kharch', { site: SITE });
      return o;
    },
    [SITE, PS],
  );
}
async function fnDump(page, SITE, PS, months) {
  return page.evaluate(
    ([SITE, PS, months]) => {
      const o = { n: [...S.rec.values()].filter((r) => !r.x).length, sum: {}, gangs: {}, labs: {}, parties: {}, pools: [...poolBalances()].sort(), loans: loansSummary(), cl: clientSummary(''), dep: depositsSummary() };
      for (const m of months.concat([''])) o.sum[m] = siteSummary(SITE, m);
      for (const g of gangsAll()) o.gangs[g.id] = gangStats(g.id);
      for (const l of labsAll()) o.labs[l.id] = labStats(l.id);
      for (const p of parties()) o.parties[p.id] = partyBal(p.id);
      const st = poolStatement(PS);
      o.ps = { bal: st.bal, got: st.got, spent: st.spent, lastDiff: st.lastDiff };
      return o;
    },
    [SITE, PS, months],
  );
}
async function supView(b, SITE, PS) {
  return b.evaluate(
    ([SITE, PS]) => {
      const o = {};
      o.card = LF.poolcard();
      o.stmt = LF.statement();
      const st = poolStatement(PS);
      o.ps = { from: st.from, open: st.open, bal: st.bal, got: st.got, spent: st.spent, lastDiff: st.lastDiff, last: st.last ? { d: st.last.d, a: st.last.a } : null, unacked: st.unacked.map((r) => r.id) };
      o.gangs = {};
      for (const g of gangsAll()) o.gangs[g.id] = gangStats(g.id);
      o.labs = {};
      for (const l of labsAll()) o.labs[l.id] = labStats(l.id);
      o.kh = {};
      for (const r of ['month', 'all']) o.kh[r] = LF.kharch(UI.site, r, todayISO().slice(0, 7), '', '');
      o.store = [...S.rec.values()].map((r) => ({ id: r.id, t: r.t, d: r.d, a: r.a, x: r.x, by: r.by, p: r.p, m: r.m, l: r.l, g: r.g, pb: r.pb, ak: r.ak }));
      o.grid = {};
      const site = siteOf(SITE);
      for (const m of ['2025-06', '2025-11', '2026-01', '2026-10', '2026-11']) o.grid[m] = gridRows(site, m).rows.map((r) => ({ id: r.id, days: r.days, earned: r.earned }));
      return o;
    },
    [SITE, PS],
  );
}
