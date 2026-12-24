// v1.6.3: how overtime counts (single, one and a half, double, any ×, half / one hajri whatever the hours): src/js/08c-ot.js.
//  A one device, its own books: every way, the rule of a gang / of the labourers in no gang / of the settings, the recount and its
//    UNDO, heads, papers, Excel, the helper            B the Sheet, an older app, and a supervisor's phone
// Every figure is worked out here again from the hours, the × and the rate; nothing is taken from the app's own functions.
// Run: DIST=<build> [OLD=<build of 1.6.1>] node test/e2e-163-ot.js   (port 8452; SHOTS=<folder> also takes pictures)
const http = require('http');
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');
const { makeEnv } = require('./gas-mock');

const DIST = process.env.DIST ? path.resolve(process.env.DIST) : path.join(__dirname, '..', 'dist');
const OLD = process.env.OLD && fs.existsSync(path.join(process.env.OLD, 'index.html')) ? path.resolve(process.env.OLD) : '';
const PORT = Number(process.env.PORT) || 8452;
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.json': 'application/json', '.png': 'image/png', '.txt': 'text/plain', '.woff2': 'font/woff2' };
let pass = 0,
  fail = 0;
const ok = (name, cond, extra) => {
  cond ? pass++ : fail++;
  console.log((cond ? '  ok    ' : '  FAIL  ') + name + (cond || extra === undefined ? '' : ' — ' + JSON.stringify(extra).slice(0, 600)));
};
const same = (a, b) => Math.abs(a - b) < 0.0051;
const T0 = new Date(Date.now() + 5.5 * 3600000).toISOString().slice(0, 10); // today in India
const day = (n) => new Date(Date.parse(T0 + 'T00:00:00Z') + n * 86400000).toISOString().slice(0, 10);

// a small set of books: one site, a gang by names (800 / 600 a day), one by heads (900 / 500), a labourer in no gang (700)
const U0 = Date.now() - 40 * 86400000;
const F = '2000-01-01';
const BASE = [
  { id: 'otS', t: 'site', n: 'OT Site', c: 'OTS', o: 1, act: true },
  { id: 'otN', t: 'gang', n: 'Ramdev', s: 'otS', wk: 'sent', md: 'names', pm: 'gang', act: true, bsl: [{ f: F, b: 'att' }], sk: [{ k: 'kar', l: 'કારીગર', rates: [{ f: F, r: 0 }] }, { k: 'maj', l: 'મજૂર', rates: [{ f: F, r: 0 }] }] },
  { id: 'otH', t: 'gang', n: 'Bajrang', s: 'otS', wk: 'bhar', md: 'count', pm: 'gang', act: true, bsl: [{ f: F, b: 'att' }], sk: [{ k: 'kar', l: 'કારીગર', rates: [{ f: F, r: 900 }] }, { k: 'maj', l: 'મજૂર', rates: [{ f: F, r: 500 }] }] },
  { id: 'otA', t: 'lab', n: 'Anil', s: 'otS', g: 'otN', k: 'L', act: true, ph: '', rates: [{ f: F, r: 800 }] },
  { id: 'otB', t: 'lab', n: 'Bharat', s: 'otS', g: 'otN', k: 'L', act: true, ph: '', rates: [{ f: F, r: 600 }] },
  { id: 'otC', t: 'lab', n: 'Chagan', s: 'otS', k: 'L', act: true, ph: '', rates: [{ f: F, r: 700 }] },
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
  const open = async (name, base) => {
    const ctx = await browser.newContext({ viewport: { width: 360, height: 740 }, timezoneId: 'Asia/Kolkata', locale: 'en-IN', serviceWorkers: 'block', isMobile: true, hasTouch: true, deviceScaleFactor: 2 });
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
    await p.evaluate(() => sheetCloud());
    await p.fill('#c-url', (base || U) + '/exec');
    await p.fill('#c-key', key);
    await p.tap('[data-act="cloud-connect"]');
    await p.waitForFunction(() => S.meta.me && Sync.state === 'ok' && !Sync.busy, null, { timeout: 60000 });
    await p.evaluate(() => closeAllSheets());
    return p;
  };
  const sync = async (p) => {
    await p.evaluate(() => Sync.run({ force: true }));
    await p.waitForFunction(() => Sync.state === 'ok' && !Sync.busy && !Sync.dirty.size, null, { timeout: 30000 });
  };
  const shot = async (p, n) => {
    if (!process.env.SHOTS) return;
    await p.evaluate(() => document.querySelectorAll('#toasts > *').forEach((x) => x.remove()));
    await p.waitForTimeout(300);
    await p.screenshot({ path: path.join(process.env.SHOTS, n + '.png') });
  };
  /** The page of a gang (or 'loose') on a day. */
  const page = (p, g, d) =>
    p.evaluate(
      ([g, d]) => {
        closeAllSheets();
        UI.site = 'otS';
        UI.view = 'hajri';
        UI.grid = false;
        UI.date = d;
        const G = gangOf(g);
        UI.hw = G ? G.wk : 'chut';
        UI.hg = G ? G.id : '';
        render();
      },
      [g, d],
    );
  const rec = (p, id) => p.evaluate((id) => JSON.parse(JSON.stringify(S.rec.get(id) || null)), id);
  const hj = (p, id) => p.evaluate((id) => { const r = S.rec.get(id); return r && !r.x ? [attHajri(r), attEarn(r)] : [0, 0]; }, id);
  const text = (p, sel) => p.evaluate((s) => { const e = s ? document.querySelector(s) : topSheet(); return e ? e.innerText.replace(/\s+/g, ' ').trim() : ''; }, sel || '');
  const top = '#sheets .ov:last-child ';
  /** OT of one labourer through the form: hours, the chip of the way ('1', '1.5', '2', 'o:2.5', 'f:1'), keep it for the gang? */
  const setOt = async (p, l, h, way, keep) => {
    await p.tap('[data-act="atth"][data-l="' + l + '"]');
    await p.waitForSelector(top + '#ot-h');
    if (h !== null) await p.fill(top + '#ot-h', String(h));
    await pick(p, way);
    if (keep) await p.tap(top + '#ot-ks');
    const said = await text(p, top + '#ot-calc');
    await p.tap(top + '[data-act="atth-save"]');
    await p.waitForTimeout(350);
    return said;
  };
  const pick = async (p, way) => {
    if (!way) return;
    if (/^o:/.test(way)) {
      await p.tap(top + '[data-otx="o"]');
      await p.fill(top + '#ot-x', way.slice(2));
    } else if (/^f:/.test(way)) {
      if (!(await p.evaluate(() => topSheet().querySelector('[data-otx="o"]').classList.contains('on')))) await p.tap(top + '[data-otx="o"]');
      await p.tap(top + '[data-otf="' + way.slice(2) + '"]');
    } else await p.tap(top + '[data-otx="' + way + '"]');
  };
  const lit = (p) => p.evaluate(() => [...topSheet().querySelectorAll('#ot-w .chip.on')].map((x) => x.dataset.otx).join() + '|' + [...topSheet().querySelectorAll('[data-otf].on')].map((x) => x.dataset.otf).join() + '|' + ((topSheet().querySelector('#ot-more') || {}).hidden === false ? topSheet().querySelector('#ot-x').value : ''));

  try {
    // ================= A. one device =================
    const a = await open('one');
    await a.evaluate((recs) => {
      typeof mjwEnd === 'function' && mjwEnd();
      for (const r of recs) putLocal(r, { silent: true });
      setSite('otS');
    }, BASE);
    await page(a, 'otN', T0);
    await a.tap('[data-act="allpresent"]');
    await a.waitForTimeout(200);
    const A0 = 'otA_' + T0,
      B0 = 'otB_' + T0;

    // --- nothing set: single, stored as it always was
    let said = await setOt(a, 'otA', 4, '');
    let r = await rec(a, A0);
    ok('single: stored as before, 4 hours and no note', r.oh === 4 && !('om' in r) && r.v === 1, r);
    ok('single: 1½ hajri, 1200', JSON.stringify(await hj(a, A0)) === '[1.5,1200]', await hj(a, A0));
    ok('the sum is told: 4 ÷ 8 = ½, 1 + ½ = 1½, ₹1,200', /4 કલાક ÷ 8 = ½ હાજરી/.test(said) && /1 \+ ½ = 1½/.test(said) && /₹1,200/.test(said), said);
    ok('the row says it', /હાજરી 1.5 \(OT 4 ક. સિંગલ = ½\)/.test(await text(a, '#view')), await text(a, '#view'));

    // --- every way
    for (const [way, o, om, h, words] of [
      ['1.5', 6, { h: 4, x: 1.5, o: 6 }, 1.75, /4 કલાક × 1.5 = 6 કલાક; 6 ÷ 8 = 0.75 હાજરી/],
      ['2', 8, { h: 4, x: 2, o: 8 }, 2, /4 કલાક × 2 = 8 કલાક; 8 ÷ 8 = 1 હાજરી/],
      ['o:2.5', 10, { h: 4, x: 2.5, o: 10 }, 2.25, /4 કલાક × 2.5 = 10 કલાક; 10 ÷ 8 = 1.25 હાજરી/],
      ['f:1', 8, { h: 4, f: 1, o: 8 }, 2, /4 કલાક, આખી હાજરી = 1 હાજરી/],
      ['f:0.5', 4, { h: 4, f: 0.5, o: 4 }, 1.5, /4 કલાક, અડધી હાજરી = ½ હાજરી/],
    ]) {
      said = await setOt(a, 'otA', null, way);
      r = await rec(a, A0);
      const z = await hj(a, A0);
      ok('way ' + way + ': ' + o + ' hours count, the 4 worked are kept', r.oh === o && JSON.stringify(r.om) === JSON.stringify(om), r);
      ok('way ' + way + ': ' + h + ' hajri, ' + h * 800, same(z[0], h) && same(z[1], h * 800), z);
      ok('way ' + way + ': the sum is told', words.test(said) && said.includes('₹' + (h * 800).toLocaleString('en-IN')), said);
      await a.tap('[data-act="atth"][data-l="otA"]');
      await a.waitForSelector(top + '#ot-h');
      const back = [await a.inputValue(top + '#ot-h'), await lit(a)];
      ok('way ' + way + ': opens again as it was written', back[0] === '4' && back[1] === (way[0] === 'o' ? 'o||' + way.slice(2) : way[0] === 'f' ? 'o|' + way.slice(2) + '|' : way + '||'), back);
      await a.evaluate(() => closeAllSheets());
      await a.waitForTimeout(350);
    }
    ok('nobody else was touched', (await rec(a, B0)).oh === undefined && (await hj(a, B0))[0] === 1);

    // --- wrong input is refused, nothing is written
    const before = JSON.stringify(await rec(a, A0));
    await a.tap('[data-act="atth"][data-l="otA"]');
    await a.waitForSelector(top + '#ot-h');
    await a.tap(top + '[data-otx="o"]');
    await a.evaluate(() => topSheet().querySelectorAll('[data-otf].on').forEach((x) => x.classList.remove('on')));
    for (const [v, re] of [['', /કેટલા ગણી/], ['0', /ખોટું/], ['11', /ખોટું/], ['abc', /ખોટું|કેટલા/]]) {
      await a.fill(top + '#ot-x', v);
      await a.tap(top + '[data-act="atth-save"]');
      ok('× "' + v + '" is refused with a reason', re.test(await text(a, top + '#ot-err')) && JSON.stringify(await rec(a, A0)) === before, await text(a, top + '#ot-err'));
    }
    await a.fill(top + '#ot-x', '2');
    await a.fill(top + '#ot-h', '25');
    await a.tap(top + '[data-act="atth-save"]');
    ok('25 hours are refused', JSON.stringify(await rec(a, A0)) === before);
    await a.evaluate(() => closeAllSheets());
    await a.waitForTimeout(300);

    // --- P / ½ / A keep the OT; 0 hours take it out
    await setOt(a, 'otA', 4, '2');
    await a.tap('[data-act="att"][data-l="otA"][data-v="0.5"]');
    r = await rec(a, A0);
    ok('P → ½ keeps OT 4 × 2: 1½ hajri', r.v === 0.5 && r.oh === 8 && r.om && r.om.h === 4 && same((await hj(a, A0))[0], 1.5), r);
    await a.tap('[data-act="att"][data-l="otA"][data-v="1"]');
    await setOt(a, 'otA', 0, '');
    r = await rec(a, A0);
    ok('0 hours: hours and note both gone', !('oh' in r) && !('om' in r) && same((await hj(a, A0))[0], 1), r);

    // --- the rule of the gang, from the same form
    await setOt(a, 'otA', 3, '2', true);
    ok('"હવેથી આ જ રીતે": the gang holds the rule', (await rec(a, 'otN')).otw.x === 2, await rec(a, 'otN'));
    ok('…and its chip tells it', /OT: ડબલ/.test(await text(a, '.acts')), await text(a, '.acts'));
    await a.tap('[data-act="atth"][data-l="otB"]');
    await a.waitForSelector(top + '#ot-h');
    ok('…the next man opens with double lit', (await lit(a)) === '2||', await lit(a));
    ok('…and nothing to keep is asked', await a.evaluate(() => topSheet().querySelector('#ot-keep').hidden));
    await a.fill(top + '#ot-h', '2');
    await a.tap(top + '[data-act="atth-save"]');
    await a.waitForTimeout(350);
    r = await rec(a, B0);
    ok('…2 hours: 4 count, 1.5 hajri, 900', r.oh === 4 && r.om.h === 2 && same((await hj(a, B0))[0], 1.5) && same((await hj(a, B0))[1], 900), r);
    await setOt(a, 'otB', 2, '1');
    r = await rec(a, B0);
    ok('single against the rule is noted as meant', r.oh === 2 && JSON.stringify(r.om) === '{"h":2,"x":1,"o":2}' && same((await hj(a, B0))[0], 1.25), r);
    ok('…and reads as single', /OT 2 ક. સિંગલ = 0.25/.test(await text(a, '#view')));
    await shot(a, 'gang');

    // --- who follows which rule
    await page(a, 'loose', T0);
    const defs = () => a.evaluate(() => [otDefault(gangOf('otN')), otDefault(gangOf('otH')), otDefault(null)].map((w) => (w.f ? 'f' + w.f : 'x' + w.x)).join());
    ok('only that gang: the others are single', (await defs()) === 'x2,x1,x1', await defs());
    await a.evaluate(() => otSetDefault('', { x: 1.5 }));
    ok('the settings’ rule goes to those with none of their own', (await defs()) === 'x2,x1.5,x1.5', await defs());
    await a.evaluate(() => otSetDefault('_loose', { f: 1 }));
    ok('labourers in no gang have their own', (await defs()) === 'x2,x1.5,f1', await defs());
    await a.evaluate(() => otSetDefault('', { f: 1 }));
    ok('heads never take "one hajri whatever the hours"', (await defs()) === 'x2,x1,f1', await defs());
    await a.evaluate(() => (otSetDefault('_loose', null), otSetDefault('', null)));
    ok('taken back: single again', (await defs()) === 'x2,x1,x1' && !('otw' in (await a.evaluate(() => JSON.parse(JSON.stringify(settings()))))), await defs());

    // --- heads
    await page(a, 'otH', T0);
    const step = async (k, n) => {
      await a.tap('[data-act="gn"][data-k="' + k + '"], [data-act="gnum"][data-k="' + k + '"], .cnt[data-k="' + k + '"]').catch(() => {});
      await a.evaluate(([k, n]) => (topSheet() && closeAllSheets(), stepGang('otH', k, 0, n)), [k, n]);
      await a.waitForTimeout(250);
    };
    await step('kar', 2);
    await step('maj', 5);
    const H0 = 'otH_' + T0;
    const headOt = async (k, h, way) => {
      await a.tap('[data-act="got"][data-k="' + k + '"]');
      await a.waitForSelector(top + '#gn-v');
      const fixed = await a.evaluate(() => topSheet().querySelectorAll('[data-otf]').length);
      await a.fill(top + '#gn-v', String(h));
      await pick(a, way);
      const s = await text(a, top + '#ot-calc');
      await a.tap(top + '[data-act="gcnt-save"]');
      await a.waitForTimeout(350);
      return [s, fixed];
    };
    let z = await headOt('kar', 6, '2');
    r = await rec(a, H0);
    ok('heads: 6 hours of the mason double', r.oh.kar === 12 && JSON.stringify(r.om) === '{"kar":{"h":6,"x":2,"o":12}}' && z[1] === 0, [r, z]);
    z = await headOt('maj', 10, '1.5');
    r = await rec(a, H0);
    ok('heads: 10 hours of the labourers one and a half; the mason’s stay', r.oh.kar === 12 && r.oh.maj === 15 && r.om.kar.h === 6 && r.om.maj.h === 10, r);
    // 2 + 5 heads, 12/8 + 15/8 of OT
    ok('heads: 7 + 1.5 + 1.875 = 10.375 hajri', same((await hj(a, H0))[0], 10.375), await hj(a, H0));
    ok('heads: wage 2×900 + 5×500 + 1.5×900 + 1.875×500', same((await hj(a, H0))[1], 1800 + 2500 + 1350 + 937.5), await hj(a, H0));
    await step('maj', 6);
    r = await rec(a, H0);
    ok('one head more: both notes stay', r.c.maj === 6 && r.om.kar.o === 12 && r.om.maj.o === 15 && same((await hj(a, H0))[0], 11.375), r);
    ok('the rows tell it', /OT 6 ક. ડબલ = 1½/.test(await text(a, '#view')) && /OT 10 ક. દોઢી = 1.88/.test(await text(a, '#view')), await text(a, '#view'));
    await shot(a, 'heads');

    // --- an older app changes the hours and leaves the note: the note is not believed
    await a.evaluate((id) => putLocal(Object.assign({}, S.rec.get(id), { oh: 5, om: { h: 4, x: 2, o: 8 } }), { silent: true }), A0);
    ok('a note that no longer fits is not believed: 5 hours, single', same((await hj(a, A0))[0], 1 + 5 / 8) && (await a.evaluate((id) => otTxt(otOf(S.rec.get(id))), A0)) === '5 ક. સિંગલ = 0.63');
    // broken notes must never break the page
    for (const om of [null, 7, 'x', [], {}, { h: 0, x: 2, o: 5 }, { h: 'a', x: 'b', o: 5 }, { h: 4, x: -2, o: 5 }, { h: 4, x: 99, o: 5 }]) {
      const v = await a.evaluate(([id, om]) => { const r = Object.assign({}, S.rec.get(id), { oh: 5, om }); return [attHajri(r), attEarn(r), otsOf(r).length]; }, [A0, om]);
      ok('a broken note ' + JSON.stringify(om) + ' changes nothing', same(v[0], 1.625) && same(v[1], 1300) && v[2] === 1, v);
    }

    // --- the gang's form is saved: its rule stays
    await a.evaluate(() => (closeAllSheets(), sheetGang('otN')));
    await a.waitForTimeout(500);
    await a.tap(top + '[data-act="gang-save"]');
    await a.waitForTimeout(400);
    ok('a gang edited and saved keeps its OT rule', ((await rec(a, 'otN')).otw || {}).x === 2, await rec(a, 'otN'));
    await a.evaluate(() => closeAllSheets());

    // --- the recount of what is filled: days with single OT, a settlement in between
    await a.evaluate(
      ([T, days]) => {
        const put = (r) => putLocal(Object.assign({ w: 'owner' }, r), { silent: true });
        for (const [l, d, v, oh] of days) put({ id: l + '_' + d, t: 'att', l, s: 'otS', d, v, ...(oh ? { oh } : {}) });
        put({ id: 'otSet', t: 'settle', g: 'otN', s: 'otS', d: T[0], a: 0, p: '', m: 'cash' });
        put({ id: 'otC_' + T[1], t: 'att', l: 'otC', s: 'otS', d: T[1], v: 1, oh: 8 });
      },
      [[day(-5), day(-3)], [['otA', day(-8), 1, 4], ['otB', day(-8), 1, 2], ['otA', day(-3), 1, 4], ['otB', day(-3), 1, 0], ['otA', day(-2), 0.5, 6], ['otB', day(-2), 1, 3]]],
    );
    const all = () => a.evaluate(() => JSON.stringify([...S.rec.values()].filter((r) => r.t === 'att').sort((x, y) => (x.id < y.id ? -1 : 1)).map((r) => [r.id, r.v, r.c, r.oh, r.om])));
    await page(a, 'otN', T0);
    const was = JSON.parse(await all());
    const sum = (list, f) => list.reduce((t, x) => t + f(x), 0);
    const N = [['otA', day(-3), 1, 4, 800], ['otA', day(-2), 0.5, 6, 800], ['otB', day(-2), 1, 3, 600]]; // after the settlement, single
    await a.tap('.acts [data-act="ot-way"]');
    await a.waitForSelector(top + '#ot-old');
    ok('the rule’s form: double is lit, old OT stays as it is', (await lit(a)) === '2||' && (await text(a, top + '#ot-old .on')) === 'એમ ના એમ રહે' && (await text(a, top + '#ot-go')) === 'Save');
    await a.tap(top + '[data-otd="' + day(-4) + '"]');
    let pv = await text(a, top + '#ot-prev');
    // today: Anil has the 5 hours of the "older app" above, Bharat 2 hours single on purpose
    const M = N.concat([['otA', T0, 1, 5, 800], ['otB', T0, 1, 2, 600]]);
    const h1 = sum(M, (x) => x[2] + x[3] / 8),
      h2 = sum(M, (x) => x[2] + x[3] / 4),
      e1 = sum(M, (x) => (x[2] + x[3] / 8) * x[4]),
      e2 = sum(M, (x) => (x[2] + x[3] / 4) * x[4]);
    const inr = (n) => '₹' + n.toLocaleString('en-IN', { maximumFractionDigits: 2 });
    const f2 = (n) => String(Math.round(n * 100) / 100);
    ok('since the last account: 5 OT, ' + sum(M, (x) => x[3]) + ' hours', pv.includes('5 OT (' + sum(M, (x) => x[3]) + ' કલાક) ફરી ગણાશે'), pv);
    ok('…hajri ' + f2(h1) + ' → ' + f2(h2) + ', wage ' + inr(e1) + ' → ' + inr(e2), pv.includes(f2(h1) + ' → ' + f2(h2)) && pv.includes(inr(e1) + ' → ' + inr(e2)), pv);
    ok('…no warning: the settled days are not in it', !/⚠/.test(pv), pv);
    await shot(a, 'rule');
    await a.tap(top + '[data-otd="2000-01-01"]');
    pv = await text(a, top + '#ot-prev');
    ok('from the start: 7 OT, and the settled account is named', /7 OT/.test(pv) && /⚠/.test(pv) && /હિસાબ ચૂકવ્યો છે/.test(pv), pv);
    ok('…the button says how many', (await text(a, top + '#ot-go')) === 'Save અને 7 OT ફરી ગણો', await text(a, top + '#ot-go'));
    await a.tap(top + '[data-otd="' + day(-4) + '"]');
    ok('nothing was written while looking', (await all()) === JSON.stringify(was));
    await a.tap(top + '#ot-go');
    await a.waitForTimeout(400);
    const now = JSON.parse(await all());
    const chg = now.filter((x, i) => JSON.stringify(x) !== JSON.stringify(was[i])).map((x) => x[0]).sort();
    ok('exactly those five changed', JSON.stringify(chg) === JSON.stringify(M.map((x) => x[0] + '_' + x[1]).sort()), chg);
    ok('…each: hours kept, × 2', M.every(([l, d, v, h]) => { const x = now.find((y) => y[0] === l + '_' + d); return x[1] === v && x[3] === h * 2 && x[4] && x[4].h === h && x[4].x === 2; }), now);
    ok('…and the total is what was shown', same(sum(await Promise.all(M.map((x) => hj(a, x[0] + '_' + x[1]))), (x) => x[1]), e2));
    await a.tap('#toasts button');
    await a.waitForTimeout(400);
    ok('UNDO: every record as it was', (await all()) === JSON.stringify(was), await all());
    ok('…the rule too', (await rec(a, 'otN')).otw.x === 2);

    // the rule itself changed and undone
    await a.tap('.acts [data-act="ot-way"]');
    await a.waitForSelector(top + '#ot-old');
    await a.tap(top + '[data-otx="s"]');
    await a.tap(top + '#ot-go');
    await a.waitForTimeout(350);
    ok('"as the settings": the gang has no rule of its own', !('otw' in (await rec(a, 'otN'))) && /OT: સિંગલ/.test(await text(a, '.acts')));
    ok('…old OT was left alone', (await all()) === JSON.stringify(was));
    await a.tap('#toasts button');
    await a.waitForTimeout(350);
    ok('…UNDO brings the rule back', (await rec(a, 'otN')).otw.x === 2);

    // --- a day copied from the last one, and a day taken out and filled again: no old OT
    await page(a, 'otN', day(1) > T0 ? T0 : T0);
    await a.evaluate((id) => putLocal(Object.assign({}, S.rec.get(id), { x: true }), { silent: true }), A0);
    await page(a, 'otN', T0);
    await a.tap('[data-act="att"][data-l="otA"][data-v="1"]');
    r = await rec(a, A0);
    ok('a day taken out and filled again has no old OT', !('oh' in r) && !('om' in r) && same((await hj(a, A0))[0], 1), r);

    // --- accounts, report, grid, papers, Excel
    await setOt(a, 'otA', 4, '2');
    await setOt(a, 'otB', 3, 'f:1');
    const acc = await a.evaluate(() => ({ A: labStats('otA').earned, g: gangStats('otN').earned }));
    const days = JSON.parse(await all()).filter((x) => /^ot[AB]_/.test(x[0]));
    const wage = (x) => { const om = x[4] && Math.abs(x[4].o - x[3]) < 0.001 ? x[4] : null; return ((x[1] || 0) + (om && om.f ? om.f : (x[3] || 0) / 8)) * (x[0][2] === 'A' ? 800 : 600); };
    ok('Anil’s account = the sum of his days', same(acc.A, sum(days.filter((x) => x[0][2] === 'A'), wage)), [acc, sum(days.filter((x) => x[0][2] === 'A'), wage)]);
    ok('the gang’s account = the sum of both', same(acc.g, sum(days, wage)), [acc, sum(days, wage)]);
    await a.evaluate(() => { UI.grid = true; UI.ym = todayISO().slice(0, 7); render(); });
    let v = await text(a, '#ot-note');
    ok('under the month grid: how the OT was counted', /OT કેવી રીતે ગણાઈ/.test(v) && /ડબલ/.test(v) && /આખી હાજરી/.test(v), v);
    await a.evaluate(() => { UI.grid = false; UI.view = 'report'; UI.rs = 'lab'; render(); });
    v = await text(a, '#ot-rep');
    ok('the report’s card: each gang and way, and its sum', /Ramdev/.test(v) && /Bajrang/.test(v) && /ડબલ/.test(v) && /કુલ/.test(v), v);
    const rep = await a.evaluate(() => { const s = otSum([...S.rec.values()].filter((r) => !r.x && r.t === 'att' && r.d.startsWith(todayISO().slice(0, 7)))); return [s.h, s.hj, s.e]; });
    const mon = JSON.parse(await all()).filter((x) => x[0].slice(4, 11) === T0.slice(0, 7));
    const RT = { A: 800, B: 600, C: 700 };
    let hh = 0, jj = 0, ee = 0;
    for (const x of mon) {
      const L = x[0][2];
      if (L === 'H') for (const k of ['kar', 'maj']) { if (x[3] && x[3][k]) { hh += x[4] && x[4][k] ? x[4][k].h : x[3][k]; jj += x[3][k] / 8; ee += (x[3][k] / 8) * (k === 'kar' ? 900 : 500); } }
      else if (x[3]) { const om = x[4] && Math.abs(x[4].o - x[3]) < 0.001 ? x[4] : null, j = om && om.f ? om.f : x[3] / 8; hh += om ? om.h : x[3]; jj += j; ee += j * RT[L]; }
    }
    ok('hours, hajri and wage of the month’s OT', same(rep[0], hh) && same(rep[1], jj) && same(rep[2], ee), [rep, hh, jj, ee]);
    await shot(a, 'report');
    const papers = await a.evaluate(() => {
      const out = {};
      const get = (k, f) => { try { out[k] = f(); } catch (e) { out[k] = 'ERR ' + e.message; } };
      get('fns', () => Object.keys(window).filter((x) => /^pr[A-Z]/.test(x)).join());
      return out;
    });
    void papers;
    // Excel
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
      return X.utils.sheet_to_json(keep.wb.Sheets.Attendance).filter((r) => /Anil|Bharat/.test(r.Labourer || ''));
    }).catch((e) => String(e));
    const xa = Array.isArray(x1) ? x1.find((r) => r.Labourer === 'Anil' && r.Date === T0) : null,
      xb = Array.isArray(x1) ? x1.find((r) => r.Labourer === 'Bharat' && r.Date === T0) : null;
    ok('Excel: hours worked, the way, the hajri', xa && xa.OTHours === 4 && xa.OTCounted === 'ડબલ' && xa.OTHajri === 1 && xb && xb.OTHours === 3 && xb.OTCounted === 'આખી હાજરી' && xb.OTHajri === 1, [xa, xb, typeof x1 === 'string' ? x1 : '']);

    // --- 1 hajri = 9 hours
    await a.evaluate(() => { UI.view = 'hajri'; render(); sheetSettings(); });
    await a.fill(top + '#st-hpd', '9');
    await a.tap(top + '[data-act="settings-save"]');
    await a.waitForTimeout(350);
    r = await rec(a, A0);
    ok('9 hours a day: double 4 = 8/9', r.oh === 8 && same((await hj(a, A0))[0], 1 + 8 / 9), [r, await hj(a, A0)]);
    r = await rec(a, B0);
    ok('…"one hajri" stays one: its hours that count follow', r.oh === 9 && r.om.h === 3 && r.om.o === 9 && same((await hj(a, B0))[0], 2), r);
    await a.evaluate(() => sheetSettings());
    ok('the settings show the rule', /OT: સિંગલ/.test(await text(a, top + '[data-otlab]')));
    await a.fill(top + '#st-hpd', '8');
    await a.tap(top + '[data-act="settings-save"]');
    await a.waitForTimeout(350);
    ok('back to 8: as before', (await rec(a, B0)).oh === 8 && same((await hj(a, B0))[0], 2));

    // --- 300 days at random, worked out beside the app
    {
      let seed = 162;
      const rnd = (n) => ((seed = (seed * 1103515245 + 12345) % 2147483648), Math.floor((seed / 2147483648) * n));
      const from = (l) => l[rnd(l.length)];
      const WAYS = [{ x: 1 }, { x: 1 }, { x: 1.5 }, { x: 2 }, { x: 2.5 }, { x: 1.25 }, { x: 3 }, { f: 0.5 }, { f: 1 }],
        HRS = [0, 0.5, 1, 1.5, 2, 2.5, 3, 4, 5.5, 7.25, 12],
        VS = [0, 0.5, 1, 1, 1, 1.5, 2];
      const list = [];
      for (let i = 62; i > 21; i--) {
        for (const l of ['otA', 'otB', 'otC']) list.push({ l, d: day(-i), v: from(VS), h: from(HRS), w: from(WAYS) });
        for (const k of ['kar', 'maj']) list.push({ k, d: day(-i), v: rnd(9), h: from(HRS) * 2, w: from(WAYS.filter((z) => z.x)) });
      }
      const base0 = await a.evaluate(() => ({ A: labStats('otA').earned, B: labStats('otB').earned, C: labStats('otC').earned, H: gangStats('otH').earned, dA: labStats('otA').days, dH: gangStats('otH').days, s: otSum([...S.rec.values()].filter((r) => r.t === 'att' && !r.x)) }));
      await a.evaluate((list) => {
        const keep = [UI.date, window.render];
        window.render = () => {};
        for (const z of list) {
          UI.date = z.d;
          if (z.l) setAtt(z.l, z.v, z.h, z.w);
          else {
            stepGang('otH', z.k, 0, z.v);
            stepGang('otH', z.k, 0, z.h, true, z.w);
          }
        }
        UI.date = keep[0];
        window.render = keep[1];
        render();
      }, list);
      const RT2 = { otA: 800, otB: 600, otC: 700, kar: 900, maj: 500 };
      const cnt = (z) => (!z.h ? 0 : z.w.f ? z.w.f * 8 : Math.round(z.h * z.w.x * 1000) / 1000); // hours that count
      const hajri = (z) => z.v + cnt(z) / 8;
      const p2 = (n) => Math.round((n + 1e-9) * 100) / 100;
      const earn = { otA: 0, otB: 0, otC: 0, H: 0 };
      for (const z of list) if (z.l) earn[z.l] = p2(earn[z.l] + p2(hajri(z) * RT2[z.l]));
      const byDay = {};
      for (const z of list) if (z.k) byDay[z.d] = (byDay[z.d] || 0) + hajri(z) * RT2[z.k];
      for (const d of Object.keys(byDay)) earn.H = p2(earn.H + p2(byDay[d]));
      const now2 = await a.evaluate(() => ({ A: labStats('otA').earned, B: labStats('otB').earned, C: labStats('otC').earned, H: gangStats('otH').earned, dA: labStats('otA').days, dH: gangStats('otH').days, s: otSum([...S.rec.values()].filter((r) => r.t === 'att' && !r.x)) }));
      ok('at random: Anil, Bharat, Chagan: every rupee', same(now2.A - base0.A, earn.otA) && same(now2.B - base0.B, earn.otB) && same(now2.C - base0.C, earn.otC), [now2, base0, earn]);
      ok('at random: the gang by heads: every rupee', same(now2.H - base0.H, earn.H), [now2.H - base0.H, earn.H]);
      ok('at random: hajri', same(now2.dA - base0.dA, sum(list.filter((z) => z.l === 'otA'), hajri)) && same(now2.dH - base0.dH, sum(list.filter((z) => z.k), hajri)), [now2, base0]);
      const h3 = sum(list, (z) => z.h),
        j3 = sum(list, (z) => cnt(z) / 8),
        e3 = sum(list, (z) => (cnt(z) / 8) * RT2[z.l || z.k]);
      ok('at random: hours worked, hajri and wage of the OT', same(now2.s.h - base0.s.h, h3) && same(now2.s.hj - base0.s.hj, j3) && Math.abs(now2.s.e - base0.s.e - e3) < 0.02, [now2.s, base0.s, h3, j3, e3]);
      ok('at random: the ways add up to the whole', same(sum(now2.s.ways, (w) => w.h), now2.s.h) && same(sum(now2.s.ways, (w) => w.hj), now2.s.hj) && Math.abs(sum(now2.s.ways, (w) => w.e) - now2.s.e) < 0.06, now2.s);
      const bad = await a.evaluate((list) => list.filter((z) => { const o = otOf(z.l ? attOnRaw(z.l, z.d) : S.rec.get('otH_' + z.d), z.k); function attOnRaw(l, d) { return S.rec.get(l + '_' + d); } return z.h ? !o || Math.abs(o.h - z.h) > 1e-9 || !otSame(o.w, z.w) : !!o; }).length, list);
      ok('at random: each reads back as it was filled', bad === 0, bad);
      // a recount of a part, by the date box: only that gang, only from that day
      await page(a, 'otN', T0);
      const all0 = JSON.parse(await all());
      await a.tap('.acts [data-act="ot-way"]');
      await a.waitForSelector(top + '#ot-old');
      await a.waitForTimeout(480);
      await pick(a, 'o:1.75');
      await a.tap(top + '[data-otd="?"]');
      await a.fill(top + '#ot-from', day(-40));
      const want = list.filter((z) => (z.l === 'otA' || z.l === 'otB') && z.d >= day(-40) && z.h);
      const t5 = await text(a, top + '#ot-prev');
      await a.tap(top + '#ot-go');
      await a.waitForTimeout(500);
      const all1 = JSON.parse(await all());
      const moved = all1.filter((x, i) => JSON.stringify(x) !== JSON.stringify(all0[i]));
      const inOld = moved.filter((x) => /^ot[AB]_/.test(x[0]) && x[0].slice(4) >= day(-40));
      ok('a recount from a date: nothing before it, nobody else', moved.length === inOld.length && moved.length >= want.length, [moved.length, inOld.length, want.length]);
      ok('…every one of them: its hours × 1.75', inOld.every((x) => x[4] && x[4].x === 1.75 && same(x[3], x[4].h * 1.75)) && want.every((z) => inOld.some((x) => x[0] === z.l + '_' + z.d && x[4].h === z.h)), inOld.slice(0, 4));
      ok('…as many as the form said', t5.includes(moved.length + ' OT ('), [t5, moved.length]);
      await a.tap('#toasts button');
      await a.waitForTimeout(500);
      ok('…UNDO: all as before', (await all()) === JSON.stringify(all0));
    }

    // --- the helper
    const line = async (t) => {
      await a.evaluate(() => closeAllSheets());
      await a.waitForTimeout(300);
      await a.evaluate(() => sheetMunim(''));
      await a.waitForSelector('#mu-t');
      await a.fill('#mu-t', t);
      await a.waitForTimeout(700);
      return a.evaluate(() => ({ d: MuS.res.drafts.map((d) => ({ stop: d.stop || '', need: d.need, ask: d.ask.length, r: (MU.attRecs ? MU.attRecs(d) : []).map((r) => [r.id, r.v, r.oh, r.om || null]) })), a: MuS.res.answers.map((x) => [x.title, x.big]), t: topSheet().querySelector('.sh-b').innerText.replace(/\s+/g, ' ') }));
    };
    await page(a, 'otN', T0);
    let q = await line('અનિલનો 3 કલાક ઓવરટાઇમ દોઢો ગણવો');
    ok('helper: "દોઢો" is the way of this OT', q.d.length === 1 && JSON.stringify(q.d[0].r[0].slice(1)) === '[1,4.5,{"h":3,"x":1.5,"o":4.5}]', q);
    ok('helper: nothing is written before Save', (await rec(a, A0)).oh === 8);
    q = await line('Anil 3 hours overtime');
    ok('helper: hours alone: the way of that day stays', q.d.length === 1 && JSON.stringify(q.d[0].r[0].slice(1)) === '[1,6,{"h":3,"x":2,"o":6}]', q);
    await a.evaluate(() => { const b = [...topSheet().querySelectorAll('button')].find((x) => /એક એક/.test(x.innerText)); if (b) b.click(); });
    await a.waitForTimeout(300);
    const chips = () => a.evaluate(() => [...topSheet().querySelectorAll('.mu-otw .chip')].map((x) => x.innerText.trim() + (x.classList.contains('on') ? '*' : '')).join('|'));
    await a.evaluate((id) => void 0, 0);
    ok('helper: the three ways under it, the one that counts lit', /ડબલ ×2\*/.test(await chips()) && /સિંગલ ×1\|/.test(await chips()), await chips());
    await a.tap('[data-mu="otw"][data-v="1"]');
    await a.waitForTimeout(300);
    ok('helper: a tap changes the way', /સિંગલ ×1\*/.test(await chips()), await chips());
    await shot(a, 'helper');
    await a.tap('[data-act="munim-save"], [data-mu="save"]').catch(() => {});
    await a.waitForTimeout(600);
    r = await rec(a, A0);
    ok('helper: Save writes that', r.oh === 3 && r.v === 1 && same((await hj(a, A0))[0], 1.375), r);
    q = await line('બજરંગની ગેંગનો OT ડબલ ગણવો');
    ok('helper: no hours, but that day holds OT: the same hours, counted so', q.d.length === 1 && !q.d[0].stop && JSON.stringify(q.d[0].r[0][2]) === '{"kar":12,"maj":20}' && q.d[0].r[0][3].maj.h === 10, q);
    q = await line('હવેથી બધાનો OT ડબલ ગણવો');
    ok('helper: a rule is no entry', q.d.length === 1 && /હવેથી OT ડબલ/.test(q.d[0].stop) && !('otw' in (await rec(a, 'settings') || {})), q);
    await a.tap('[data-go="ot"]');
    await a.waitForSelector(top + '#ot-old');
    ok('…it opens the rule’s form with double lit; Save there sets it', (await lit(a)) === '2||' && !('otw' in (await rec(a, 'settings') || {})), await lit(a));
    await a.tap(top + '#ot-go');
    await a.waitForTimeout(400);
    ok('…set', ((await rec(a, 'settings')).otw || {}).x === 2, await rec(a, 'settings'));
    await a.evaluate(() => (closeAllSheets(), otSetDefault('', null)));
    q = await line('OT કેવી રીતે ગણાય છે');
    ok('helper: "how does OT count" is answered', q.a.length === 1 && q.a[0][0] === 'OT ગણવાની રીત' && q.a[0][1] === 'સિંગલ', q);
    q = await line('આ મહિને OT કેટલો થયો');
    const mm = await a.evaluate(() => { const s = otSum([...S.rec.values()].filter((r) => !r.x && r.t === 'att' && r.d.startsWith(todayISO().slice(0, 7)))); return num(s.h) + ' ક. = '; });
    ok('helper: this month’s OT', q.a.length === 1 && q.a[0][1].startsWith(mm), [q.a, mm]);
    await a.context().close();

    // ================= B. the Sheet, an older app, a supervisor =================
    call({ op: 'sync', recs: BASE, since: {} });
    const o = await join('owner', OWNER);
    await o.evaluate(() => (typeof mjwEnd === 'function' && mjwEnd(), setSite('otS')));
    await page(o, 'otN', T0);
    await o.tap('[data-act="allpresent"]');
    await o.waitForTimeout(200);
    await setOt(o, 'otA', 4, '2', true);
    await sync(o);
    const stored = call({ op: 'sync', recs: [], since: {}, full: true });
    const sr = (stored.recs || []).find((x) => x.id === A0);
    ok('the Sheet keeps the whole record, note and all', sr && sr.oh === 8 && sr.om && sr.om.h === 4, sr);
    if (OLD) {
      const p0 = await join('older', OWNER, UO);
      const w = await p0.evaluate((id) => { const r = S.rec.get(id); return [attHajri(r), attEarn(r), labStats('otA').earned, gangStats('otN').earned, r.om]; }, A0);
      ok('an app of 1.6.1 works out the same hajri and wage', same(w[0], 2) && same(w[1], 1600) && same(w[2], 1600) && same(w[3], 2200), w);
      // it changes the day and sends it back: the note travels with it
      await p0.evaluate(() => { UI.site = 'otS'; UI.view = 'hajri'; UI.date = todayISO(); UI.hw = 'sent'; UI.hg = 'otN'; render(); setAtt('otA', 0.5); });
      await sync(p0);
      await sync(o);
      r = await rec(o, A0);
      ok('…½ day set there: here 1½ hajri, still 4 × 2', r.v === 0.5 && r.om && r.om.h === 4 && same((await hj(o, A0))[0], 1.5), r);
      await p0.evaluate(() => setAtt('otA', 1, 5));
      await sync(p0);
      await sync(o);
      r = await rec(o, A0);
      ok('…5 hours typed there: 5 single here, the old note is not believed', r.oh === 5 && same((await hj(o, A0))[0], 1.625) && /OT 5 ક. સિંગલ = 0.63/.test(await o.evaluate(() => (render(), document.querySelector('#view').innerText.replace(/\s+/g, ' ')))), r);
      await p0.context().close();
      await setOt(o, 'otA', 4, '2');
      await sync(o);
    }
    // a supervisor who fills attendance
    const key = call({ op: 'userSave', user: { name: 'Sup OT', sites: ['otS'], perms: { att: true }, payer: '', days: 0 } }).key;
    const m = await join('member', key);
    await m.evaluate(() => (typeof mjwEnd === 'function' && mjwEnd(), void 0));
    const leak = await m.evaluate(() => { const g = JSON.stringify([...S.rec.values()].filter((r) => ['gang', 'lab', 'set', 'settings'].includes(r.t))); return [/"a":\d/.test(g), (g.match(/"ot[wl]"/g) || []).length, [...S.rec.values()].filter((r) => r.om).length]; });
    ok('his phone gets no wage', leak[0] === false, leak);
    await page(m, 'otN', T0);
    await m.tap('[data-act="atth"][data-l="otB"]');
    await m.waitForSelector(top + '#ot-h');
    ok('his form asks the hours only: no way, no rupees', (await m.evaluate(() => !topSheet().querySelector('#ot-w') && !topSheet().querySelector('#ot-ks'))) && !/₹/.test(await text(m)), await text(m));
    const newGs = await m.evaluate(() => verGE(S.meta.bv || '0', '1.6.3'));
    ok(newGs ? 'his phone knows the rule and tells the sum' : 'his phone does not know the rule: it says whose it is', (newGs ? /OT ડબલ ગણાશે/ : /તે માલિક નક્કી કરે છે/).test(await text(m, top + '#ot-calc')), await text(m, top + '#ot-calc'));
    await shot(m, 'member');
    await m.fill(top + '#ot-h', '3');
    await m.tap(top + '[data-act="atth-save"]');
    await m.waitForTimeout(300);
    ok(newGs ? 'the row tells hours and way' : 'the row tells the hours alone', (newGs ? /OT 3 ક. ડબલ = 0.75/ : /હાજરી 1.38 \(OT 3 ક.\)/).test(await text(m, '#view')), await text(m, '#view'));
    ok('and nowhere a rupee', !/₹/.test(await text(m, '#view')));
    await page(m, 'otH', T0);
    await m.tap('[data-act="got"][data-k="maj"]');
    await m.waitForSelector(top + '#gn-v');
    await m.waitForTimeout(480);
    await m.fill(top + '#gn-v', '6');
    await m.tap(top + '[data-act="gcnt-save"]');
    await m.waitForTimeout(300);
    ok('heads: the same there', /OT 6 ક.(?! ડબલ)/.test(await text(m, '#view')) && (newGs || !/6 ક. હાજરી/.test(await text(m, '#view'))), await text(m, '#view'));
    await page(m, 'otN', T0);
    ok('his page has no chip of the rule', !/OT:/.test(await text(m, '.acts')), await text(m, '.acts'));
    await sync(m);
    await sync(o);
    await page(o, 'otN', T0);
    r = await rec(o, B0);
    const knows = r.om && r.om.x === 2; // with a Sheet script that tells the rule, his phone writes it itself
    if (!knows) {
      ok('from his phone it comes single', r.oh === 3 && !r.om && same((await hj(o, B0))[0], 1.375), r);
      ok('the owner’s chip says so', /OT: ડબલ · ⚠ 1 સિંગલ/.test(await text(o, '.acts')), await text(o, '.acts'));
      await o.tap('.acts [data-act="ot-way"]');
      await o.waitForSelector(top + '#ot-old');
      pv = await text(o, top + '#ot-prev');
      ok('…its form has that one ready: 3 hours, 600 more hajri-money told', /1 OT \(3 કલાક\)/.test(pv) && /₹825 → ₹1,050/.test(pv) && /Bharat: 3 ક. સિંગલ/.test(pv), pv);
      await shot(o, 'odd');
      await o.tap(top + '#ot-go');
      await o.waitForTimeout(350);
      r = await rec(o, B0);
      ok('…one tap: 3 × 2', r.oh === 6 && r.om.h === 3 && same((await hj(o, B0))[0], 1.75), r);
      ok('…and the chip is quiet', !/⚠/.test(await text(o, '.acts')), await text(o, '.acts'));
      await sync(o);
    } else ok('his phone knew the rule: 3 × 2', r.oh === 6 && r.om.h === 3 && same((await hj(o, B0))[0], 1.75), r);
    // he changes the day afterwards
    await sync(m);
    await page(m, 'otN', T0);
    await m.tap('[data-act="att"][data-l="otB"][data-v="0.5"]');
    await sync(m);
    await sync(o);
    r = await rec(o, B0);
    ok('he sets ½: the hours that count are the same, and the note is still there', r.v === 0.5 && r.oh === 6 && r.om && r.om.h === 3 && same((await hj(o, B0))[0], 1.25), r);
    await page(o, 'otN', T0);
    ok('…it is not taken for single OT again', !/⚠/.test(await text(o, '.acts')), await text(o, '.acts'));
    // the Sheet's own tab
    const tab = await o.evaluate(() => Sync.state);
    ok('all in step', tab === 'ok');
    for (let j = {}, n = 0; !j.done && n < 50; n++) j = call({ op: 'mirror' });
    const line1 = env.sheet('Attendance').rows.find((x) => x && x[0] === A0),
      line2 = env.sheet('Attendance').rows.find((x) => x && x[0] === B0);
    ok('the Sheet’s Attendance tab has the same hajri and wage', line1 && same(line1[8], 2) && same(line1[9], 1600) && line2 && same(line2[8], 1.25) && same(line2[9], 750), [line1, line2]);
    await m.context().close();
    await o.context().close();
  } catch (e) {
    ok('the test ran to its end', false, String((e && e.stack) || e).slice(0, 500));
  }
  ok('no error on any page', !errors.length, errors);
  await browser.close();
  srv.close();
  if (srvO) srvO.close();
  console.log('\n' + pass + ' ok, ' + fail + ' failed');
  process.exit(fail ? 1 : 0);
})();
