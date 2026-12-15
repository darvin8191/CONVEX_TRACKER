// v1.4: the fixes from the whole-project review of 15 Dec 2026, through the screens (and two phones on the real backend
// code). Each check is a case a reviewer showed going wrong in v1.3.0.
// Run: node test/e2e-review.js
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
  const OWNER_KEY = /sh_[0-9a-f]{40}/.exec(env.run('setup_()'))[0];
  const api = http
    .createServer((req, res) => {
      res.setHeader('Access-Control-Allow-Origin', '*');
      if (req.method !== 'POST') return res.writeHead(200).end('ok');
      const chunks = [];
      req.on('data', (c) => chunks.push(c));
      req.on('end', () => setTimeout(() => res.end(env.ctx.doPost({ postData: { contents: Buffer.concat(chunks).toString('utf8') } }).getContent()), 40));
    })
    .listen(8799);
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
    .listen(8099);
  const API = 'http://localhost:8799/exec';
  const APP = 'http://localhost:8099/CONVEX_TRACKER/';

  const browser = await chromium.launch();
  const errors = [];
  const open = async (url, vp, clock) => {
    const ctx = await browser.newContext({ viewport: vp || { width: 390, height: 844 }, deviceScaleFactor: 1 });
    const page = await ctx.newPage();
    if (clock) await page.clock.install({ time: clock });
    page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
    page.on('console', (m) => {
      if (m.type() === 'error' && !/Failed to load resource|net::ERR/.test(m.text())) errors.push('console: ' + m.text());
    });
    await page.goto(url || APP);
    await page.waitForFunction(() => typeof S !== 'undefined' && S.loaded);
    return { ctx, page };
  };
  const newSite = async (page, n, code) => {
    await page.evaluate(
      ([n, code]) => {
        const s = putLocal({ id: newId(), t: 'site', n, code, st: 'active' }, { silent: true });
        ensureDefaults();
        UI.site = s.id;
        S.meta.site = s.id;
        render();
        return s.id;
      },
      [n, code],
    );
    return page.evaluate(() => UI.site);
  };
  const plus = async (page) => {
    await page.click('#fab');
    await page.waitForTimeout(500); // a person looks at the picker before choosing (a tap at once is taken for a double tap)
    await page.click('.ov .pick [data-act="tx-new"]');
    await page.waitForTimeout(500);
  };
  const err = (page, sel) => page.textContent(sel || '#t-err');
  const sheets = (page) => page.evaluate(() => UI.sheets.length);

  // ================= amounts as they are typed =================
  const A = await open();
  let a = A.page;
  await newSite(a, 'TEST Sankhari', 'SNK');
  const amt = await a.evaluate(() =>
    ['27176,58', '12,5', '1,25,000.50', '1,250,000', '૧૨૫૦', 'Rs 1,250/-', '₹ 500', '4000 5500', '4000 + 5500', '2x650', '1,25,000', '100/3'].map((s) => [s, evalAmt(s)]),
  );
  const am = Object.fromEntries(amt);
  ok('a comma typed for the decimal point is refused ("27176,58", "12,5")', isNaN(am['27176,58']) && isNaN(am['12,5']), amt);
  ok('…figures grouped with commas are read as before (1,25,000.50 · 1,250,000 · 1,25,000)', am['1,25,000.50'] === 125000.5 && am['1,250,000'] === 1250000 && am['1,25,000'] === 125000);
  ok('Gujarati figures and the way a bill writes an amount are read (૧૨૫૦ · Rs 1,250/- · ₹ 500)', am['૧૨૫૦'] === 1250 && am['Rs 1,250/-'] === 1250 && am['₹ 500'] === 500);
  ok('a space between two figures is refused; sums and products work as before', isNaN(am['4000 5500']) && am['4000 + 5500'] === 9500 && am['2x650'] === 1300 && Math.abs(am['100/3'] - 33.333) < 0.001);
  await plus(a);
  await a.fill('#t-a', '2717,58');
  await a.click('[data-c="hw"]');
  await a.click('[data-act="tx-save"]');
  ok('the entry form says what is wrong with "2717,58" and saves nothing', /comma/.test(await err(a)) && (await a.evaluate(() => recs('exp').length)) === 0, await err(a));
  await a.waitForTimeout(200);
  const seen = await a.evaluate(() => {
    const b = topSheet().querySelector('.sh-b').getBoundingClientRect();
    const e = document.getElementById('t-err').getBoundingClientRect();
    const inl = topSheet().querySelector('#t-a').parentElement.querySelector('.err');
    return { inView: e.top >= b.top - 1 && e.bottom <= b.bottom + 1, inline: inl ? inl.textContent : '' };
  });
  ok('…and the message is brought into view on the phone (it stands at the end of the form, below the fold)', seen.inView, seen);
  ok('…the line under the amount says why too', /comma/.test(seen.inline), seen);
  await a.fill('#t-a', '2717.58');
  await a.click('[data-act="tx-save"]');
  await a.waitForTimeout(300);
  ok('…with a point it is saved as 2,717.58', (await a.evaluate(() => recs('exp').map((r) => r.a))).join() === '2717.58');

  // ================= the message of the last save never lies on the next form (laptop) =================
  const L = await open(APP, { width: 1366, height: 768 });
  const l = L.page;
  await newSite(l, 'TEST Laptop', 'LAP');
  await plus(l);
  await l.fill('#t-a', '700');
  await l.click('[data-c="food"]');
  await l.click('[data-act="tx-save"]');
  await l.waitForTimeout(300);
  await plus(l);
  await l.fill('#t-a', '900');
  await l.click('[data-c="food"]');
  const hit = await l.evaluate(() => {
    const b = document.querySelector('.ov [data-act="tx-save"]:not([data-more])').getBoundingClientRect();
    const pts = [
      [b.left + b.width / 2, b.top + b.height / 2],
      [b.left + b.width * 0.8, b.top + b.height / 2],
    ];
    return { toast: !!document.querySelector('#toasts .toast'), hits: pts.map(([x, y]) => (document.elementFromPoint(x, y) || {}).closest && !!document.elementFromPoint(x, y).closest('[data-act="tx-save"]')) };
  });
  ok('laptop: the "નોંધાયું … UNDO" message is up while the next form is open, and the middle and the right of Save are Save', hit.toast && hit.hits.every(Boolean), hit);
  const undoShown = await l.evaluate(() => {
    const b = document.querySelector('#toasts .toast button');
    return !!b && getComputedStyle(b).display !== 'none';
  });
  ok('…while a form is open the message carries no UNDO', !undoShown);
  await l.click('.ov [data-act="tx-save"]:not([data-more])');
  await l.waitForTimeout(300);
  ok('…so the second entry is saved and the first is still there', (await l.evaluate(() => recs('exp').map((r) => r.a).sort((x, y) => x - y))).join() === '700,900');
  await L.ctx.close();

  // ================= a double tap is not an answer =================
  const labId = await a.evaluate(() => putLocal({ id: newId('l'), t: 'lab', n: 'Mohan', k: 'L', s: UI.site, rates: [{ f: '2000-01-01', r: 600 }], act: true }, { silent: true }).id);
  await a.evaluate((id) => putLocal({ id: id + '_' + todayISO(), t: 'att', l: id, s: UI.site, d: todayISO(), v: 1 }, { silent: true }), labId); // due 600, limit 240
  await a.evaluate((id) => sheetTx({ t: 'upad', l: id, s: UI.site }), labId);
  await a.waitForTimeout(500);
  await a.fill('#t-a', '5000');
  const sv = await a.evaluate(() => {
    const b = document.querySelector('.ov [data-act="tx-save"]').getBoundingClientRect();
    return [b.left + b.width / 2, b.top + b.height / 2];
  });
  await a.mouse.click(sv[0], sv[1]);
  await a.waitForTimeout(150);
  await a.mouse.click(sv[0], sv[1]);
  await a.waitForTimeout(300);
  ok('an advance above the limit, Save tapped twice in 0.15 s: the warning stays, nothing is saved', /Limit/.test(await err(a)) && (await a.evaluate(() => recs('upad').length)) === 0, await err(a));
  await a.waitForTimeout(800);
  await a.click('.ov [data-act="tx-save"]');
  await a.waitForTimeout(300);
  ok('…a second tap after the warning was seen saves it', (await a.evaluate(() => recs('upad').length)) === 1);
  // the tap that opens a form does not also press what appears under the finger
  const fab = await a.evaluate(() => {
    const b = document.querySelector('#fab').getBoundingClientRect();
    return [b.left + b.width / 2, b.top + b.height / 2];
  });
  await a.mouse.click(fab[0], fab[1]);
  await a.waitForTimeout(120);
  await a.mouse.click(fab[0], fab[1]);
  await a.waitForTimeout(400);
  const pk = await a.evaluate(() => ({ n: UI.sheets.length, kind: (topSheet() || {}).kind }));
  ok('a double tap on "+" opens the picker and nothing in it', pk.n === 1 && pk.kind === 'pick', pk);
  await a.evaluate(() => closeAllSheets());
  // a cash count needs a figure
  await a.evaluate(() => sheetCount());
  await a.waitForTimeout(500);
  await a.click('.ov [data-act="cnt-save"]');
  await a.waitForTimeout(200);
  ok('a cash count with an empty box is not saved as ₹0', (await a.evaluate(() => recs('cnt').length)) === 0 && (await sheets(a)) === 1);
  await a.evaluate(() => closeAllSheets());

  // ================= a date typed far off asks once =================
  await plus(a);
  await a.fill('#t-a', '250');
  await a.click('[data-c="food"]');
  await a.fill('#t-d', '0026-12-15');
  await a.click('[data-act="tx-save"]');
  await a.waitForTimeout(200);
  ok('a date typed with a two-digit year (0026) is refused and says how to write it', /વર્ષ 4 આંકડામાં/.test(await err(a)) && (await a.evaluate(() => recs('exp').filter((r) => r.a === 250).length)) === 0, await err(a));
  await a.fill('#t-d', '2062-12-15');
  await a.waitForTimeout(800);
  await a.click('[data-act="tx-save"]');
  await a.waitForTimeout(200);
  ok('a date years ahead asks once before it is saved', /આવતી કાલ પછીની/.test(await err(a)) && (await a.evaluate(() => recs('exp').filter((r) => r.a === 250).length)) === 0, await err(a));
  await a.fill('#t-d', await a.evaluate(() => todayISO()));
  await a.waitForTimeout(800);
  await a.click('[data-act="tx-save"]');
  await a.waitForTimeout(300);
  ok('…corrected to today it is saved at once', (await a.evaluate(() => recs('exp').filter((r) => r.a === 250 && r.d === todayISO()).length)) === 1);

  // ================= RA bill boxes =================
  const inc = async () => {
    await plus(a);
    await a.click('[data-t="inc"]');
    await a.click('[data-act="mat-tog"][data-v="showRa"]');
  };
  await inc();
  await a.fill('#t-a', '98000');
  await a.fill('[data-ded="tds"]', '2000');
  await a.click('[data-act="tx-save"]');
  await a.waitForTimeout(200);
  ok('RA: a deduction without the Gross is not dropped: it is asked for', /Gross/.test(await err(a)) && (await a.evaluate(() => recs('inc').length)) === 0, await err(a));
  await a.fill('#t-a', '');
  await a.fill('#r-gs', '100000');
  await a.fill('[data-ded="tds"]', '2%');
  await a.click('[data-act="tx-save"]');
  await a.waitForTimeout(200);
  ok('RA: "2%" in a deduction box is refused (it used to record the whole gross as received)', /TDS/.test(await err(a)) && (await a.evaluate(() => recs('inc').length)) === 0, await err(a));
  await a.fill('[data-ded="tds"]', '2,000');
  await a.click('[data-act="tx-save"]');
  await a.waitForTimeout(300);
  const ra = await a.evaluate(() => recs('inc').map((r) => ({ a: r.a, gs: r.gs, dd: r.dd, id: r.id })));
  ok('RA: Gross 1,00,000 − TDS 2,000 → 98,000 received', ra.length === 1 && ra[0].a === 98000 && ra[0].gs === 100000 && ra[0].dd.tds === 2000, ra);
  await a.evaluate((id) => sheetTx({}, id), ra[0].id);
  await a.waitForTimeout(500);
  await a.fill('[data-ded="tds"]', '3000');
  await a.click('[data-act="tx-save"]');
  await a.waitForTimeout(200);
  ok('RA edited later: received ≠ gross − deductions is asked once', /સરખા નથી/.test(await err(a)) && (await a.evaluate(() => recs('inc')[0].dd.tds)) === 2000, await err(a));
  await a.waitForTimeout(800);
  await a.click('[data-act="tx-save"]');
  await a.waitForTimeout(300);
  ok('…and saved as typed on the second tap', (await a.evaluate(() => recs('inc')[0].dd.tds)) === 3000 && (await a.evaluate(() => recs('inc')[0].a)) === 98000);

  // ================= a cash purchase keeps its supplier =================
  const ptId = await a.evaluate(() => putLocal({ id: newId('p'), t: 'party', n: 'Steel Traders', k: 'vendor' }, { silent: true }).id);
  await a.evaluate((id) => {
    location.hash = '#party';
    UI.party = id;
    render();
  }, ptId);
  await a.waitForTimeout(300);
  await a.click('[data-act="tx-new"][data-t="exp"]');
  await a.waitForTimeout(500);
  ok('"+ રોકડ ખરીદી" opens with the supplier in the form', (await a.inputValue('#t-pt')) === ptId);
  await a.fill('#t-a', '4500');
  await a.click('[data-c="hw"]');
  await a.click('[data-act="tx-save"]');
  await a.waitForTimeout(300);
  const cp = await a.evaluate((id) => ({ rec: recs('exp').filter((r) => r.pt === id).map((r) => r.a), bal: partyBal(id) }), ptId);
  ok('the cash purchase is stored with the supplier; nothing is owed for it', cp.rec.join() === '4500' && cp.bal.exp === 4500 && Math.abs(cp.bal.owe || 0) < 0.005, cp);
  const cpId = await a.evaluate((id) => recs('exp').find((r) => r.pt === id).id, ptId);
  await a.evaluate((id) => sheetTx({}, id), cpId);
  await a.waitForTimeout(500);
  await a.click('[data-act="tx-save"]');
  await a.waitForTimeout(300);
  ok('…opened and saved again, it keeps him', (await a.evaluate((id) => S.rec.get(id).pt, cpId)) === ptId);
  await a.evaluate((id) => sheetTx({}, id), cpId);
  await a.waitForTimeout(500);
  await a.click('[data-t="lin"]');
  ok('…turned into a loan, the supplier is not carried along (a loan names a lender)', (await a.evaluate(() => topSheet().D.pt)) === '');
  await a.evaluate(() => closeAllSheets());

  // ================= gangs =================
  const T = await a.evaluate(() => todayISO());
  const ym = T.slice(0, 7);
  const d1 = ym + '-01',
    d2 = ym + '-02';
  // a head-count gang started without a bhav (as a supervisor starts one), counted on two days
  const GC = await a.evaluate(
    ([d1, d2]) => {
      const g = putLocal({ id: newId('g'), t: 'gang', n: 'Haresh khodkam', wk: 'khod', s: UI.site, md: 'count', pm: 'gang', bsl: [{ f: '2000-01-01', b: 'att' }], sk: gangSkills(null).map((x) => ({ k: x.k, l: x.l, rates: [{ f: '2000-01-01', r: 0 }] })), act: true }, { silent: true });
      for (const d of [d1, d2]) putLocal({ id: g.id + '_' + d, t: 'att', g: g.id, s: UI.site, d, c: { maj: 4 } }, { silent: true });
      return g.id;
    },
    [d1, d2],
  );
  await a.evaluate((id) => sheetGang(id), GC);
  await a.waitForTimeout(500);
  await a.fill('.skrow[data-k="maj"] [data-skr]', '450');
  await a.click('[data-act="gang-save"]');
  await a.waitForTimeout(300);
  const g1 = await a.evaluate((id) => ({ earned: gangStats(id).earned, rates: gangOf(id).sk.find((x) => x.k === 'maj').rates }), GC);
  ok('a head-count gang\'s first bhav counts for the days already filled (2 days × 4 × 450)', g1.earned === 3600 && g1.rates.length === 1 && g1.rates[0].r === 450, g1);
  await a.evaluate((id) => sheetGang(id), GC);
  await a.waitForTimeout(500);
  await a.fill('.skrow[data-k="maj"] [data-skr]', '');
  await a.click('[data-act="gang-save"]');
  await a.waitForTimeout(300);
  ok('an emptied bhav box changes nothing (it used to mean "0 from today")', (await a.evaluate((id) => gangStats(id).earned, GC)) === 3600);
  await a.evaluate((id) => sheetGang(id), GC);
  await a.waitForTimeout(500);
  await a.fill('.skrow[data-k="maj"] [data-skl]', '');
  await a.click('[data-act="gang-save"]');
  await a.waitForTimeout(300);
  ok('a skill that has hajri cannot be taken out of the gang', /હાજરી ભરેલી છે/.test(await err(a, '#g-err')) && (await a.evaluate((id) => gangOf(id).sk.some((x) => x.k === 'maj'), GC)), await err(a, '#g-err'));
  await a.evaluate(() => closeAllSheets());
  // a change of the way of payment dated in the future survives a later Save of the form
  const GF = await a.evaluate(() => putLocal({ id: newId('g'), t: 'gang', n: 'Vinod centering', wk: 'sent', s: UI.site, md: 'names', pm: 'gang', bsl: [{ f: '2000-01-01', b: 'mapa' }], act: true }, { silent: true }).id);
  const fut = await a.evaluate(() => addDays(todayISO(), 17));
  await a.evaluate((id) => sheetGang(id), GF);
  await a.waitForTimeout(500);
  await a.click('[data-grp="bs"] [data-v="att"]');
  await a.fill('#g-bf', fut);
  await a.click('[data-act="gang-save"]');
  await a.waitForTimeout(300);
  const b1 = await a.evaluate((id) => gangOf(id).bsl, GF);
  ok('"hajri from a day to come" is stored', b1.length === 2 && b1[1].f === fut && b1[1].b === 'att', b1);
  await a.evaluate((id) => sheetGang(id), GF);
  await a.waitForTimeout(500);
  await a.fill('#g-n', 'Vinod centering (Manu)');
  await a.click('[data-act="gang-save"]');
  await a.waitForTimeout(300);
  const b2 = await a.evaluate((id) => ({ n: gangOf(id).n, bsl: gangOf(id).bsl }), GF);
  ok('…and stays when the form is saved later for another reason (the name)', b2.n === 'Vinod centering (Manu)' && JSON.stringify(b2.bsl) === JSON.stringify(b1), b2);
  // a gang by names switched to heads: its members keep their gang, and the month's total hajri counts each day once
  const GN = await a.evaluate(
    ([d1, d2]) => {
      const g = putLocal({ id: newId('g'), t: 'gang', n: 'Manu senting', wk: 'sent', s: UI.site, md: 'names', pm: 'gang', bsl: [{ f: '2000-01-01', b: 'att' }], act: true }, { silent: true });
      for (const n of ['Raju', 'Sita']) {
        const lb = putLocal({ id: newId('l'), t: 'lab', n, k: 'L', s: UI.site, g: g.id, rates: [{ f: '2000-01-01', r: 500 }], act: true }, { silent: true });
        putLocal({ id: lb.id + '_' + d1, t: 'att', l: lb.id, s: UI.site, d: d1, v: 1 }, { silent: true });
      }
      putLocal(Object.assign({}, gangOf(g.id), { md: 'count', sk: gangSkills(null).map((x) => ({ k: x.k, l: x.l, rates: [{ f: '2000-01-01', r: 400 }] })) }), { silent: true });
      putLocal({ id: g.id + '_' + d2, t: 'att', g: g.id, s: UI.site, d: d2, c: { maj: 3 } }, { silent: true });
      return g.id;
    },
    [d1, d2],
  );
  const raju = await a.evaluate((g) => gangMembers(g).find((x) => x.n === 'Raju').id, GN);
  await a.evaluate((id) => sheetLab(id), raju);
  await a.waitForTimeout(500);
  ok('the form of a member of a gang now counted by heads shows his gang', (await a.inputValue('#l-g')) === GN);
  await a.click('[data-act="lab-save"]');
  await a.waitForTimeout(300);
  ok('…and a Save keeps him in it', (await a.evaluate((id) => S.rec.get(id).g, raju)) === GN && (await sheets(a)) === 0);
  const grid = await a.evaluate(
    ([ym, gn]) => {
      const gr = gridRows(curSite(), ym);
      let own = 0;
      for (const r of S.rec.values()) if (r.t === 'att' && !r.x && r.s === UI.site && r.d.startsWith(ym)) own += attHajri(r);
      return { tot: gr.tot.days, marked: Math.round(own * 1e6) / 1e6 };
    },
    [ym, GN],
  );
  ok('the month grid\'s total hajri = the hajri marked at the site (each day once, both kinds)', Math.abs(grid.tot - grid.marked) < 1e-9, grid);

  // ================= a gang's whole list of advances and kharchi, from its page =================
  const GL = await a.evaluate(
    ([d1, d2]) => {
      const g = putLocal({ id: newId('g'), t: 'gang', n: 'Kanu chantar', wk: 'chan', s: UI.site, md: 'names', pm: 'gang', bsl: [{ f: '2000-01-01', b: 'att' }], act: true }, { silent: true });
      const lb = putLocal({ id: newId('l'), t: 'lab', n: 'Bhavesh', k: 'L', s: UI.site, g: g.id, rates: [{ f: '2000-01-01', r: 700 }], act: true }, { silent: true });
      putLocal({ id: lb.id + '_' + d1, t: 'att', l: lb.id, s: UI.site, d: d1, v: 1 }, { silent: true });
      putLocal({ id: newId('t'), t: 'upad', s: UI.site, d: d1, a: 2000, p: 'darvin', m: 'cash', g: g.id }, { silent: true }); // to the contractor
      putLocal({ id: newId('t'), t: 'upad', s: UI.site, d: d2, a: 300, p: 'darvin', m: 'cash', l: lb.id, n: 'ખર્ચી' }, { silent: true }); // kharchi to a member
      putLocal({ id: newId('t'), t: 'upad', s: UI.site, d: d2, a: 999, p: 'darvin', m: 'cash', g: 'someOtherGang' }, { silent: true }); // another gang's: not in this list
      location.hash = '#hajri';
      UI.hw = 'chan';
      UI.hg = g.id;
      UI.grid = false;
      render();
      return g.id;
    },
    [d1, d2],
  );
  await a.waitForTimeout(300);
  const glBtn = await a.textContent('[data-act="gang-list"][data-g="' + GL + '"]');
  ok('the gang page has "ઉપાડ યાદી" with the number of entries', /ઉપાડ યાદી · 2/.test(glBtn), glBtn);
  await a.click('[data-act="gang-list"][data-g="' + GL + '"]');
  await a.waitForSelector('.ov .sh-b .list');
  const gl = await a.evaluate(() => ({ rows: [...topSheet().querySelectorAll('.list [data-act="tx-edit"]')].map((b) => b.innerText.replace(/\s+/g, ' ')), text: topSheet().innerText }));
  ok('…it lists the advance to the contractor and the kharchi to a member, newest first, nothing of another gang', gl.rows.length === 2 && /300/.test(gl.rows[0]) && /ખર્ચી/.test(gl.rows[0]) && /2,000/.test(gl.rows[1]) && !/999/.test(gl.text), gl.rows);
  ok('…with the gang\'s totals on top (advances ₹2,300)', /કુલ ઉપાડ \/ ખર્ચી\s*₹2,300/.test(gl.text), gl.text.slice(0, 200));
  ok('…and A4 offers the gang\'s account paper', (await a.evaluate(() => a4Docs().map((x) => x[0]))).join() === 'gang');
  await a.click('.ov .list [data-act="tx-edit"]');
  await a.waitForTimeout(500);
  await a.fill('#t-a', '250');
  await a.click('[data-act="tx-save"]');
  await a.waitForTimeout(300);
  ok('an entry opened from the list and changed shows at once in the list', /250/.test(await a.evaluate(() => topSheet().innerText)) && /₹2,250/.test(await a.evaluate(() => topSheet().innerText)));
  await a.evaluate(() => closeAllSheets());

  // ================= a long list in a sheet is scrolled, never squeezed =================
  // (1.3.0: the list shrank to what fitted, its rows were pressed together and the last ones could not be reached)
  const longLab = await a.evaluate((T) => {
    const lb = putLocal({ id: newId('l'), t: 'lab', n: 'Long list', k: 'L', s: UI.site, rates: [{ f: '2000-01-01', r: 600 }], act: true }, { silent: true });
    for (let i = 0; i < 16; i++) putLocal({ id: newId('t'), t: 'upad', s: UI.site, d: T.slice(0, 8) + String(1 + (i % 9)).padStart(2, '0'), a: 100 + i, p: 'darvin', m: 'cash', l: lb.id, n: 'ખર્ચી' }, { silent: true });
    return lb.id;
  }, T);
  const sq = async () =>
    a.evaluate(() => {
      const body = topSheet().querySelector('.sh-b');
      let rows = 0,
        hidden = 0,
        pressed = 0;
      for (const l of body.querySelectorAll('.list')) {
        const lb = l.getBoundingClientRect();
        for (const r of l.children) {
          rows++;
          if (r.getBoundingClientRect().bottom > lb.bottom + 1) hidden++;
          if (r.scrollHeight > r.clientHeight + 1) pressed++;
        }
      }
      return { rows, hidden, pressed, scrolls: body.scrollHeight > body.clientHeight + 1 };
    });
  await a.evaluate((id) => sheetLabDetail(id), longLab);
  await a.waitForTimeout(400);
  const sq1 = await sq();
  ok('a labourer card with 16 advances shows every row (the sheet scrolls, no row hidden or pressed)', sq1.rows === 16 && sq1.hidden === 0 && sq1.pressed === 0 && sq1.scrolls, sq1);
  await a.evaluate(() => closeAllSheets());
  await a.evaluate((id) => {
    const g = putLocal({ id: newId('g'), t: 'gang', n: 'Long list gang', wk: 'chan', s: UI.site, md: 'names', pm: 'gang', bsl: [{ f: '2000-01-01', b: 'att' }], act: true }, { silent: true });
    putLocal(Object.assign({}, S.rec.get(id), { g: g.id }), { silent: true });
    sheetGangList(g.id);
  }, longLab);
  await a.waitForTimeout(400);
  const sq2 = await sq();
  ok('…and so does "ઉપાડ યાદી" of a gang with 16 entries', sq2.rows === 16 && sq2.hidden === 0 && sq2.pressed === 0 && sq2.scrolls, sq2);
  await a.evaluate(() => closeAllSheets());

  // ================= a category in use is not deleted =================
  await a.evaluate(() => {
    const st = Object.assign({}, settings());
    st.cats = (st.cats || []).concat([{ id: 'cTEN', l: 'ટેન્ડર ફી' }]);
    putLocal(st, { silent: true });
    putLocal({ id: newId('t'), t: 'exp', s: UI.site, d: todayISO(), a: 1180, p: 'darvin', m: 'bank', c: 'cTEN' }, { silent: true });
    sheetCats();
  });
  await a.waitForTimeout(500);
  const ci = await a.evaluate(() => (settings().cats || []).findIndex((c) => c.id === 'cTEN'));
  await a.click('[data-act="cat-rm"][data-ci="' + ci + '"]');
  await a.waitForTimeout(300);
  ok('a category that entries use is not deleted', await a.evaluate(() => settings().cats.some((c) => c.id === 'cTEN')));
  await a.evaluate(() => closeAllSheets());

  // ================= a backup file is shown before anything of it is merged =================
  const other = [
    { id: 'zzSITE1', t: 'site', n: 'Another site of another man', code: 'X', st: 'active', u: Date.now() },
    { id: 'zzEXP1', t: 'exp', s: 'zzSITE1', d: T, a: 123, p: 'darvin', m: 'cash', c: 'oth', u: Date.now() },
    { id: 5, t: 'exp', a: 1 }, // an id that is not text: would break every later write of the store
  ];
  await a.click('[data-act="settings"]');
  await a.waitForTimeout(500);
  const fc = a.waitForEvent('filechooser');
  await a.click('[data-act="import-json"]');
  await (await fc).setFiles({ name: 'other.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(other)) });
  await a.waitForSelector('[data-act="import-yes"]');
  const imp = await a.evaluate(() => ({ text: topSheet().innerText, has: S.rec.has('zzEXP1') }));
  ok('a backup file is shown before anything is merged: how many, which new site, what could not be read', /2 નવા records/.test(imp.text) && /Another site/.test(imp.text) && /1 વાંચી શકાયા નહીં/.test(imp.text) && !imp.has, imp);
  await a.waitForTimeout(600);
  await a.click('[data-act="import-yes"]');
  await a.waitForTimeout(300);
  ok('…and merged after "હા, import કરો"; the unreadable record is left out', await a.evaluate(() => S.rec.has('zzEXP1') && S.rec.has('zzSITE1') && !S.rec.has(5) && !S.rec.has('5')));
  await a.evaluate(() => {
    for (const id of ['zzEXP1', 'zzSITE1']) putLocal(Object.assign({}, S.rec.get(id), { x: true }), { silent: true }); // out of the way of the checks below
    closeAllSheets();
  });

  // ================= the save queue: saves while the disk refuses to write =================
  const q = await a.evaluate(async () => {
    await new Promise((r) => setTimeout(r, 300)); // what was saved before is on the disk
    const real = IDB.putBoth.bind(IDB);
    let calls = 0,
      recs = 0;
    IDB.putBoth = (r) => (calls++, (recs += r.length), Promise.resolve(false)); // every write fails until the disk is back
    const ids = [1, 2, 3].map((i) => putLocal({ id: newId('t'), t: 'exp', s: UI.site, d: todayISO(), a: 10 * i, p: 'darvin', m: 'cash', c: 'oth' }, { silent: true }).id);
    await new Promise((r) => setTimeout(r, 400));
    const badge = document.getElementById('badge').textContent;
    IDB.putBoth = real;
    const left = idbQueue.map((r) => r.id);
    await persistMetaNow(); // the next write of the app
    return { ids, left, calls, recs, badge };
  });
  ok('three saves in one go are one write, not one each', q.calls === 1 && q.recs === 3, q);
  ok('…while it fails the strip says "save થતું નથી" and the three stay queued', /save થતું નથી/.test(q.badge) && q.ids.every((id) => q.left.includes(id)), q);
  await a.reload();
  await a.waitForFunction(() => typeof S !== 'undefined' && S.loaded);
  const kept = await a.evaluate((ids) => ids.map((id) => !!S.rec.get(id)), q.ids);
  ok('…and the next write puts all three on the disk: they are there after a restart', kept.every(Boolean), kept);

  // ================= the app left open overnight =================
  const N = await open(APP, null, new Date('2026-12-14T23:50:00+05:30'));
  const n = N.page;
  await newSite(n, 'TEST Night', 'NGT');
  const lab = await n.evaluate(() => putLocal({ id: newId('l'), t: 'lab', n: 'Ramesh', k: 'L', s: UI.site, rates: [{ f: '2000-01-01', r: 600 }], act: true }, { silent: true }).id);
  await n.evaluate(() => {
    location.hash = '#hajri';
  });
  await n.waitForTimeout(300);
  await n.evaluate((id) => setAtt(id, 1), lab);
  ok('23:50 on 14 Dec: P is marked on the 14th', (await n.evaluate((id) => !!attOn(id, '2026-12-14'), lab)) && (await n.evaluate(() => UI.date)) === '2026-12-14');
  await n.evaluate(() => sheetTx({ t: 'exp' }));
  await n.clock.fastForward('00:20:00'); // 00:10 on the 15th, a form is open
  await n.waitForTimeout(200);
  ok('past midnight with a form open, the day does not move under the form', (await n.evaluate(() => UI.date)) === '2026-12-14');
  await n.evaluate(() => closeAllSheets());
  await n.clock.fastForward('08:00:00'); // 08:10 on the 15th
  await n.waitForTimeout(300);
  ok('next morning the hajri day is the 15th', (await n.evaluate(() => UI.date)) === '2026-12-15', await n.evaluate(() => UI.date));
  await n.evaluate((id) => setAtt(id, 0.5), lab);
  const att = await n.evaluate((id) => [attOn(id, '2026-12-14') && attOn(id, '2026-12-14').v, attOn(id, '2026-12-15') && attOn(id, '2026-12-15').v], lab);
  ok('…the morning\'s ½ goes on the 15th and the 14th keeps its P', att[0] === 1 && att[1] === 0.5, att);
  await N.ctx.close();

  // ================= two phones, through the Sheet =================
  await a.evaluate(
    ([url, key]) => cloudConnect(url, key, null),
    [API, OWNER_KEY],
  );
  await a.waitForFunction(() => Sync.cfg() && Sync.state === 'ok' && !Sync.dirty.size, null, { timeout: 30000 });
  await a.evaluate(() => closeAllSheets());
  await a.click('[data-act="settings"]');
  await a.click('[data-act="users"]');
  await a.waitForSelector('[data-act="user-new"]');
  await a.click('[data-act="user-new"]');
  await a.fill('#u-n', 'Ramesh');
  await a.click('[data-act="user-save"]');
  await a.waitForSelector('#inv-link');
  const link = await a.inputValue('#inv-link');
  await a.evaluate(() => closeAllSheets());
  await a.waitForFunction(() => Sync.state === 'ok' && !Sync.dirty.size && !Sync.busy, null, { timeout: 30000 });
  const B = await open(link);
  const b = B.page;
  await b.click('[data-act="join-yes"]');
  await b.waitForFunction(() => isMember() && Sync.state === 'ok' && !Sync.dirty.size && !Sync.busy, null, { timeout: 30000 });

  // a supervisor with no net starts a gang and adds its labourers and their hajri
  await B.ctx.setOffline(true);
  const made = await b.evaluate(() => {
    const g = putLocal({ id: newId('g'), t: 'gang', n: 'TEST Manubhai', wk: 'sent', s: UI.site || sites()[0].id, md: 'names', pm: 'gang', bsl: [{ f: '2000-01-01', b: 'att' }], sk: gangSkills(null).map((x) => ({ k: x.k, l: x.l, rates: [{ f: '2000-01-01', r: 0 }] })), act: true }, { silent: true });
    const ls = ['Kalu', 'Somo'].map((n) => putLocal({ id: newId('l'), t: 'lab', n, k: 'L', s: g.s, g: g.id, rates: [], act: true }, { silent: true }));
    for (const lb of ls) putLocal({ id: lb.id + '_' + todayISO(), t: 'att', l: lb.id, s: g.s, d: todayISO(), v: 1 }, { silent: true });
    return { g: g.id, labs: ls.map((x) => x.id) };
  });
  await B.ctx.setOffline(false);
  await b.evaluate(() => Sync.run({ force: true }));
  await b.waitForFunction(() => !Sync.busy && !Sync.lockP, null, { timeout: 30000 });
  const rjB = await b.evaluate(() => [...S.rec.values()].filter((r) => r.rj).map((r) => r.t + ':' + r.rj));
  ok('supervisor, no net: a new gang, its two labourers and their hajri all reach the Sheet when the net is back', rjB.length === 0 && (await b.evaluate(() => Sync.dirty.size)) === 0, rjB);
  await a.evaluate(() => Sync.run({ force: true }));
  await a.waitForFunction((labs) => labs.every((id) => S.rec.has(id)), made.labs, { timeout: 20000 });
  ok('…and the owner\'s phone has the gang\'s labourers', true);

  // the owner ticks ✔ on a copy that has not seen the supervisor's correction
  const ex = await b.evaluate(() => putLocal({ id: newId('t'), t: 'exp', s: UI.site || sites()[0].id, d: todayISO(), a: 900, c: 'food', m: 'cash', n: 'cha' }, { silent: true }).id);
  await b.evaluate(() => Sync.run({ force: true }));
  await b.waitForFunction(() => !Sync.busy && !Sync.lockP && !Sync.dirty.size, null, { timeout: 20000 });
  await a.evaluate(() => Sync.run({ force: true }));
  await a.waitForFunction((id) => S.rec.has(id), ex, { timeout: 20000 });
  await a.evaluate(() => {
    clearTimeout(Sync.timer);
    Sync.held = Sync.run;
    Sync.run = () => Promise.resolve(false); // the owner's phone does not sync for a moment
  });
  await b.evaluate((id) => putLocal(Object.assign({}, S.rec.get(id), { a: 950 }), { silent: true }), ex);
  await b.evaluate(() => Sync.run({ force: true }));
  await b.waitForFunction(() => !Sync.busy && !Sync.lockP && !Sync.dirty.size, null, { timeout: 20000 });
  await a.evaluate((id) => verifyIds([id], true), ex);
  await a.evaluate(() => {
    Sync.run = Sync.held;
    return Sync.run({ force: true });
  });
  await a.waitForFunction(() => !Sync.busy && !Sync.lockP, null, { timeout: 20000 });
  const st = await a.evaluate((id) => ({ a: S.rec.get(id).a, vf: !!S.rec.get(id).vf, badge: document.getElementById('badge').textContent, lost: (S.meta.lost || []).length }), ex);
  ok('the owner\'s ✔ on the old copy does not undo the correction: his phone now shows ₹950, not ticked', st.a === 950 && !st.vf, st);
  ok('…and says so until he has looked', /ફેરફાર ગયો નથી/.test(st.badge) && st.lost === 1, st);
  const stored = JSON.parse(env.sheet('_tx').rows.slice(1).map((x) => x[2]).filter((x) => x.includes(ex)).pop());
  ok('…the Sheet keeps the correction', stored.a === 950 && !stored.vf, stored);
  await a.click('#badge');
  await a.waitForSelector('#lostcard');
  ok('the Cloud sheet lists what did not go', /950|ખર્ચ/.test(await a.textContent('#lostcard')));
  await a.click('[data-act="lost-ok"]');
  await a.waitForTimeout(300);
  ok('…"બરાબર, જોઈ લીધું" clears it', (await a.evaluate(() => (S.meta.lost || []).length)) === 0 && !/ગયો નથી/.test(await a.textContent('#badge')));
  await a.evaluate(() => closeAllSheets());
  await a.evaluate((id) => verifyIds([id], true), ex);
  await a.evaluate(() => Sync.run({ force: true }));
  await a.waitForFunction(() => !Sync.busy && !Sync.lockP && !Sync.dirty.size, null, { timeout: 20000 });
  const st2 = JSON.parse(env.sheet('_tx').rows.slice(1).map((x) => x[2]).filter((x) => x.includes(ex)).pop());
  ok('…his ✔ on the version he has now seen goes through', st2.a === 950 && !!st2.vf, st2);

  ok('no script errors', errors.length === 0, errors);
  console.log('\n' + pass + ' review-fix checks passed');
  await browser.close();
  api.close();
  site.close();
})().catch((e) => {
  console.error('\nFAILED:', e.message);
  process.exit(1);
});
