// v1.4.1: the six open questions of the review of 15 Dec 2026, as decided on Darvin's word ("decide them your way"):
//  1. a gang's day is of one kind: by names or by heads, never both (both counted the day twice)
//  2. the report of one site: its retention, deposits and TDS are its own; party dues and loans say "(બધી sites)"
//  3. the RA / TDS figures are of the financial year of the month chosen in the report
//  4. hajri of a day that has not come yet is asked once
//  5. (Sheet script) a "રિપોર્ટ" user gets no cash count but his own pool's — see v141.test.js
//  6. with "બધી sites" at the top and more than one site, a new entry waits for its site (no silent first site)
// Run: node test/e2e-141.js
const http = require('http');
const fs = require('fs');
const path = require('path');
const assert = require('assert');
const { chromium } = require('playwright');
const { makeEnv } = require('./gas-mock');

const DIST = process.env.DIST ? path.resolve(process.env.DIST) : path.join(__dirname, '..', 'dist');
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.json': 'application/json', '.png': 'image/png', '.txt': 'text/plain', '.woff2': 'font/woff2' };
let pass = 0;
const ok = (name, cond, extra) => {
  assert.ok(cond, name + (extra !== undefined ? ' — ' + JSON.stringify(extra) : ''));
  pass++;
  console.log('  ok  ' + name);
};

(async () => {
  const env = makeEnv();
  env.run('setup_()');
  const api = http
    .createServer((req, res) => {
      res.setHeader('Access-Control-Allow-Origin', '*');
      if (req.method !== 'POST') return res.writeHead(200).end('ok');
      const chunks = [];
      req.on('data', (c) => chunks.push(c));
      req.on('end', () => setTimeout(() => res.end(env.ctx.doPost({ postData: { contents: Buffer.concat(chunks).toString('utf8') } }).getContent()), 40));
    })
    .listen(8792);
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
    .listen(8092);
  const APP = 'http://localhost:8092/CONVEX_TRACKER/';

  const browser = await chromium.launch();
  const errors = [];
  const open = async () => {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1 });
    const page = await ctx.newPage();
    page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
    page.on('console', (m) => {
      if (m.type() === 'error' && !/Failed to load resource|net::ERR/.test(m.text())) errors.push('console: ' + m.text());
    });
    await page.goto(APP);
    await page.waitForFunction(() => typeof S !== 'undefined' && S.loaded);
    return { ctx, page };
  };
  const pause = (p, ms) => p.waitForTimeout(ms || 700); // a person looks at what opened before the next tap
  const topText = (p) => p.evaluate(() => (topSheet() ? topSheet().innerText : ''));
  const sheets = (p) => p.evaluate(() => UI.sheets.length);

  const A = await open();
  const a = A.page;
  const T = await a.evaluate(() => todayISO());
  const W = await a.evaluate(() => {
    const A1 = putLocal({ id: 'zzSA', t: 'site', n: 'TEST Unjha A', code: 'TA', st: 'active' }, { silent: true });
    const B1 = putLocal({ id: 'zzSB', t: 'site', n: 'TEST Patan B', code: 'TB', st: 'active' }, { silent: true });
    ensureDefaults();
    UI.site = '';
    S.meta.site = '';
    render();
    return { A: A1.id, B: B1.id, pool: payers()[0].id };
  });

  // ================= 6. "બધી sites" at the top: a new entry waits for its site =================
  const plus = async () => {
    await a.click('#fab');
    await pause(a, 600);
    await a.click('.ov .pick [data-act="tx-new"]');
    await pause(a, 600);
  };
  await plus();
  ok('with "બધી sites" and two sites the Site box starts at "— site પસંદ કરો —"', (await a.inputValue('#t-s')) === '?');
  await a.fill('#t-a', '500');
  await a.click('[data-c="food"]');
  await a.click('[data-act="tx-save"]');
  await pause(a, 300);
  ok('…Save without a site says so and saves nothing', /Site પસંદ કરો/.test(await a.textContent('#t-err')) && (await a.evaluate(() => recs('exp').length)) === 0, await a.textContent('#t-err'));
  ok('…and the message is in view', await a.evaluate(() => {
    const b = topSheet().querySelector('.sh-b').getBoundingClientRect(), e = document.getElementById('t-err').getBoundingClientRect();
    return e.top >= b.top - 1 && e.bottom <= b.bottom + 1;
  }));
  await a.selectOption('#t-s', W.B);
  await pause(a, 800);
  await a.click('[data-act="tx-save"]');
  await pause(a, 400);
  ok('…with site B picked it is saved on B', (await a.evaluate(() => recs('exp').map((r) => r.s + ':' + r.a))).join() === W.B + ':500');
  await plus();
  await a.fill('#t-a', '250');
  await a.click('[data-c="food"]');
  await a.selectOption('#t-s', '');
  await pause(a, 800);
  await a.click('[data-act="tx-save"]');
  await pause(a, 400);
  ok('"— general (site વગર) —" can still be chosen for an expense', (await a.evaluate(() => recs('exp').filter((r) => r.a === 250).map((r) => r.s))).join() === '');
  // labour money: the crew's own site, no general
  const labB = await a.evaluate((B) => putLocal({ id: 'zzLB', t: 'lab', n: 'Kalu (B)', k: 'L', s: B, rates: [{ f: '2000-01-01', r: 600 }], act: true }, { silent: true }).id, W.B);
  await a.evaluate((l) => sheetTx({ t: 'upad', l, d: todayISO() }), labB);
  await pause(a, 600);
  const up = await a.evaluate(() => ({ s: topSheet().D.s, opts: [...document.querySelectorAll('#t-s option')].map((o) => o.value) }));
  ok('an advance opened for a labourer of site B takes site B, and labour money offers no "general"', up.s === W.B && !up.opts.includes(''), up);
  await a.fill('#t-a', '300');
  await a.click('[data-act="tx-save"]');
  await pause(a, 900);
  const upErr = (await sheets(a)) ? await a.textContent('#t-err') : '';
  if (upErr) await a.click('[data-act="tx-save"]'); // he has earned nothing yet: the advance limit asks once
  await pause(a, 400);
  ok('…saved on B', (await a.evaluate(() => recs('upad').map((r) => r.s))).join() === W.B, upErr);
  // a loan needs no site: saved as general without a question
  const lender = await a.evaluate(() => putLocal({ id: 'zzLEN', t: 'party', n: 'TEST Lender', k: 'lender' }, { silent: true }).id);
  await a.evaluate((pt) => sheetTx({ t: 'lin', pt, d: todayISO() }), lender);
  await pause(a, 600);
  await a.fill('#t-a', '15000');
  await a.click('[data-act="tx-save"]');
  await pause(a, 400);
  const linErr = (await sheets(a)) ? await a.textContent('#t-err') : '';
  ok('a loan taken with "બધી sites" is saved with no site and no question', (await a.evaluate(() => recs('lin').map((r) => JSON.stringify(r.s)))).join() === '""' && (await sheets(a)) === 0, linErr);
  // one site only: nothing to choose
  const O = await open();
  const o = O.page;
  await o.evaluate(() => {
    putLocal({ id: 'zzONE', t: 'site', n: 'TEST Only', code: 'TO', st: 'active' }, { silent: true });
    ensureDefaults();
    UI.site = '';
    S.meta.site = '';
    render();
  });
  await o.click('#fab');
  await pause(o, 600);
  await o.click('.ov .pick [data-act="tx-new"]');
  await pause(o, 600);
  ok('with one site there is nothing to choose: the entry takes it', (await o.evaluate(() => topSheet().D.s)) === 'zzONE');
  await O.ctx.close();
  await a.evaluate(() => closeAllSheets());

  // ================= 2 and 3. the report of one site, and the year of the chosen month =================
  const lastFy = (() => {
    const y = Number(T.slice(0, 4)),
      m = Number(T.slice(5, 7));
    const s = m >= 4 ? y : y - 1; // this financial year starts in April of year s
    return { march: s + '-03', fyNow: s + '-' + String((s + 1) % 100).padStart(2, '0'), fyPrev: s - 1 + '-' + String(s % 100).padStart(2, '0') };
  })();
  await a.evaluate(
    ([W, T, march]) => {
      const client = putLocal({ id: 'zzCL', t: 'party', n: 'TEST GETCO', k: 'client' }, { silent: true }).id;
      const vendor = putLocal({ id: 'zzVE', t: 'party', n: 'TEST Steel', k: 'vendor' }, { silent: true }).id;
      const ra = (id, s, d, gs, tds, ret) => putLocal({ id, t: 'inc', s, d, a: gs - tds - ret, gs, dd: { tds, ret }, pt: client, p: W.pool, m: 'bank', ra: id }, { silent: true });
      ra('zzRA1', W.A, march + '-10', 100000, 2000, 5000); // last financial year, site A
      ra('zzRA2', W.A, T, 50000, 1000, 3000); // this year, site A
      ra('zzRA3', W.B, T, 25000, 500, 1000); // this year, site B
      putLocal({ id: 'zzDA', t: 'dep', s: W.A, d: T, a: 20000, c: 'emd', pt: client, p: W.pool, m: 'bank' }, { silent: true });
      putLocal({ id: 'zzDB', t: 'dep', s: W.B, d: T, a: 7000, c: 'emd', pt: client, p: W.pool, m: 'bank' }, { silent: true });
      putLocal({ id: 'zzBL', t: 'bill', s: W.B, d: T, a: 4000, pt: vendor, c: 'hw' }, { silent: true });
    },
    [W, T, lastFy.march],
  );
  const tiles = (site, ym, rs) =>
    a.evaluate(
      ([site, ym, rs]) => {
        UI.site = site;
        UI.rym = ym;
        UI.rs = rs;
        if (location.hash !== '#report') location.hash = '#report';
        UI.view = 'report'; // the address change is handled later; the screen is wanted now
        render();
        const o = {};
        for (const k of document.querySelectorAll('#view .kpi')) {
          const l = k.querySelector('.l'),
            v = k.querySelector('.v');
          if (l && v) o[l.innerText.trim()] = v.innerText.trim();
        }
        return o;
      },
      [site, ym, rs],
    );
  const ymNow = T.slice(0, 7);
  const tA = await tiles(W.A, ymNow, '');
  ok('site A\'s report: retention held is A\'s own (5,000 + 3,000)', tA['Client પાસે Retention (RA કપાત) બાકી'] === '₹8,000', tA);
  ok('…its deposits are A\'s own (20,000, not 27,000)', tA['ડિપોઝિટ (EMD / SD) પાછી લેવાની'] === '₹20,000', tA);
  ok('…its TDS of this year is A\'s own (1,000, not 1,500)', tA['TDS / GST-TDS કપાયા (FY ' + lastFy.fyNow + ')'] === '₹1,000 / ₹0', tA);
  ok('…party dues and loans are of all sites and say so', tA['પાર્ટી બાકી (બધી sites)'] === '₹4,000' && tA['ઉછીના આપવાના / લેવાના (બધી sites)'] === '₹15,000 / ₹0', tA);
  const tAll = await tiles('', ymNow, '');
  ok('"બધી sites": retention 9,000, deposits 27,000, TDS 1,500 — and no "(બધી sites)" label', tAll['Client પાસે Retention (RA કપાત) બાકી'] === '₹9,000' && tAll['ડિપોઝિટ (EMD / SD) પાછી લેવાની'] === '₹27,000' && tAll['TDS / GST-TDS કપાયા (FY ' + lastFy.fyNow + ')'] === '₹1,500 / ₹0' && tAll['પાર્ટી બાકી'] === '₹4,000', tAll);
  const tMar = await tiles(W.A, lastFy.march, '');
  ok('a March chosen above shows the financial year that ended then (FY ' + lastFy.fyPrev + ': ₹2,000)', tMar['TDS / GST-TDS કપાયા (FY ' + lastFy.fyPrev + ')'] === '₹2,000 / ₹0', tMar);
  const raMar = await tiles(W.A, lastFy.march, 'ra');
  ok('…and so does the RA / TDS tab', raMar['TDS (FY ' + lastFy.fyPrev + ')'] === '₹2,000', raMar);
  const raAll = await tiles('', ymNow, 'ra');
  ok('the RA / TDS tab of all sites, this year: TDS 1,500, retention 9,000', raAll['TDS (FY ' + lastFy.fyNow + ')'] === '₹1,500' && raAll['Retention (RA કપાત) client પાસે બાકી'] === '₹9,000', raAll);

  // ================= 4. hajri of a day that has not come yet =================
  const tmr = await a.evaluate(() => addDays(todayISO(), 1));
  const labs = await a.evaluate((S0) => ['zzF1', 'zzF2'].map((id, i) => putLocal({ id, t: 'lab', n: 'Future ' + (i + 1), k: 'L', s: S0, rates: [{ f: '2000-01-01', r: 500 }], act: true }, { silent: true }).id), W.A);
  await a.evaluate(
    ([S0, d]) => {
      UI.site = S0;
      S.meta.site = S0;
      UI.date = d;
      UI.hw = LOOSE;
      UI.hg = '';
      UI.grid = false;
      if (location.hash !== '#hajri') location.hash = '#hajri';
      UI.view = 'hajri';
      render();
    },
    [W.A, tmr],
  );
  await pause(a, 400);
  ok('the hajri page of tomorrow says "આવતી તારીખ"', /આવતી તારીખ/.test(await a.textContent('#view')));
  await a.click('[data-act="att"][data-l="' + labs[0] + '"][data-v="1"]');
  await pause(a, 400);
  ok('a P tapped for tomorrow asks first and saves nothing', /આવતી તારીખની હાજરી/.test(await topText(a)) && !(await a.evaluate((id) => attOn(id, addDays(todayISO(), 1)), labs[0])));
  await pause(a, 400);
  await a.click('[data-act="fut-yes"]');
  await pause(a, 400);
  ok('…"હા" saves that P', (await a.evaluate((id) => (attOn(id, addDays(todayISO(), 1)) || {}).v, labs[0])) === 1 && (await sheets(a)) === 0);
  await a.click('[data-act="att"][data-l="' + labs[1] + '"][data-v="1"]');
  await pause(a, 400);
  ok('…and that day is not asked again', (await a.evaluate((id) => (attOn(id, addDays(todayISO(), 1)) || {}).v, labs[1])) === 1 && (await sheets(a)) === 0);
  await a.evaluate(() => {
    UI.date = addDays(todayISO(), 2);
    render();
  });
  await a.click('[data-act="att"][data-l="' + labs[0] + '"][data-v="1"]');
  await pause(a, 700);
  await a.click('[data-act="fut-today"]');
  await pause(a, 400);
  ok('another day to come asks again; "↩ આજે જાઓ" goes to today and saves nothing', (await a.evaluate(() => UI.date === todayISO())) && !(await a.evaluate((id) => attOn(id, addDays(todayISO(), 2)), labs[0])));

  // ================= 1. one kind a day for a gang =================
  const G = await a.evaluate((S0) => {
    const g = putLocal({ id: 'zzG', t: 'gang', n: 'TEST Manu', wk: 'sent', s: S0, md: 'names', pm: 'gang', bsl: [{ f: '2000-01-01', b: 'att' }], act: true }, { silent: true });
    for (const n of ['Raju', 'Sita']) putLocal({ id: 'zzM' + n, t: 'lab', n, k: 'L', s: S0, g: g.id, rates: [{ f: '2000-01-01', r: 500 }], act: true }, { silent: true });
    UI.hw = 'sent';
    UI.hg = g.id;
    UI.date = todayISO();
    render();
    return g.id;
  }, W.A);
  await pause(a, 300);
  for (const n of ['Raju', 'Sita']) await a.click('[data-act="att"][data-l="zzM' + n + '"][data-v="1"]');
  await pause(a, 300);
  // the gang is switched to heads in the middle of the day (as its form does)
  await a.evaluate((G) => {
    putLocal(Object.assign({}, gangOf(G), { md: 'count', sk: gangSkills(null).map((x) => ({ k: x.k, l: x.l, rates: [{ f: '2000-01-01', r: 500 }] })) }), { silent: true });
    render();
  }, G);
  await pause(a, 300);
  ok('after the switch the gang\'s page says the day is filled by names (it does not look empty)', /નામથી ભરેલી છે/.test(await a.textContent('#kindnote')));
  await a.click('[data-act="gcnt"][data-g="' + G + '"][data-k="maj"][data-dv="1"]');
  await pause(a, 400);
  const clash = await topText(a);
  ok('a head counted on that day is not added on top: "એક દિવસે એક જ રીત", with the names of the day', /એક દિવસે એક જ રીત/.test(clash) && /Raju/.test(clash) && !(await a.evaluate((G) => gangAttOn(G, todayISO()), G)), clash.slice(0, 200));
  await pause(a, 400);
  await a.click('[data-act="kind-clear"]');
  await pause(a, 400);
  const after = await a.evaluate((G) => ({ heads: (gangAttOn(G, todayISO()) || {}).c, names: ['zzMRaju', 'zzMSita'].map((id) => !!attOn(id, todayISO())), day: gangStats(G, { from: todayISO() }).days }), G);
  ok('…"નામવાળી હાજરી કાઢો" takes the names out and counts the head: the day is 1 hajri, not 3', after.heads && after.heads.maj === 1 && !after.names[0] && !after.names[1] && after.day === 1, after);
  ok('…the names are in Recently deleted', await a.evaluate(() => S.rec.get('zzMRaju_' + todayISO()).x === true));
  // the same day filled both ways on two phones: said on the gang's page, with the fix
  await a.evaluate(() => {
    putLocal({ id: 'zzMRaju_' + todayISO(), t: 'att', l: 'zzMRaju', s: UI.site, d: todayISO(), v: 1, x: false }, { silent: true });
    render();
  });
  await pause(a, 300);
  ok('a day filled both ways (another phone) shows a warning on the gang\'s page', /બે વાર ગણાય/.test(await a.textContent('#kindwarn')));
  await a.click('[data-act="kind-fix"]');
  await pause(a, 300);
  ok('…its button takes the names out; the warning goes', !(await a.evaluate(() => attOn('zzMRaju', todayISO()))) && !(await a.$('#kindwarn')));
  // "✓ ગઈ વખત જેટલા" leaves out a day filled by names
  const yd = await a.evaluate(() => addDays(todayISO(), -1));
  await a.evaluate((yd) => {
    putLocal({ id: 'zzMSita_' + yd, t: 'att', l: 'zzMSita', s: UI.site, d: yd, v: 1 }, { silent: true });
    putLocal({ id: 'zzG_' + addDays(yd, -1), t: 'att', g: 'zzG', s: UI.site, d: addDays(yd, -1), c: { maj: 2 } }, { silent: true });
    UI.date = yd;
    render();
  }, yd);
  await pause(a, 300);
  await a.click('[data-act="allpresent"][data-scope="' + G + '"]');
  await pause(a, 300);
  ok('"✓ ગઈ વખત જેટલા" does not add heads to a day filled by names', !(await a.evaluate((G) => gangAttOn(G, addDays(todayISO(), -1)), G)));
  // back to names: a name tapped on a day counted by heads asks the other way round
  await a.evaluate((G) => {
    putLocal(Object.assign({}, gangOf(G), { md: 'names' }), { silent: true });
    UI.date = todayISO();
    render();
  }, G);
  await pause(a, 300);
  await a.click('[data-act="att"][data-l="zzMSita"][data-v="1"]');
  await pause(a, 400);
  ok('switched back to names: a name tapped on a day counted by heads asks first ("ગણતરીથી ભરેલી")', /ગણતરીથી/.test(await topText(a)) && !(await a.evaluate(() => attOn('zzMSita', todayISO()))));
  await a.evaluate(() => closeAllSheets());
  ok('an "A" (absent) is never stopped', await a.evaluate(() => {
    setAtt('zzMSita', 0);
    return !!attOn('zzMSita', todayISO()) && attOn('zzMSita', todayISO()).v === 0;
  }));

  ok('no script errors', errors.length === 0, errors);
  console.log('\n' + pass + ' v1.4.1 decision checks passed');
  await browser.close();
  api.close();
  site.close();
})().catch((e) => {
  console.error('\nFAILED:', e.message);
  process.exit(1);
});
