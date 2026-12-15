// v1.3 end-to-end: the frame every screen shares (logo, real-time clock, when it last synced), the A4 view, and the
// look that must not follow the phone's dark mode. Against the real backend code on mocked Google services.
// Run: node test/e2e-v13.js   (needs Playwright + Chromium; the build is read from dist/)
const http = require('http');
const fs = require('fs');
const path = require('path');
const assert = require('assert');
const { chromium } = require('playwright');
const { makeEnv } = require('./gas-mock');

const DIST = path.join(__dirname, '..', 'dist');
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
      if (req.method !== 'POST') return res.writeHead(req.method === 'OPTIONS' ? 405 : 200).end('ok');
      const chunks = [];
      req.on('data', (c) => chunks.push(c));
      req.on('end', () => setTimeout(() => res.end(env.ctx.doPost({ postData: { contents: Buffer.concat(chunks).toString('utf8') } }).getContent()), 60));
    })
    .listen(8788);
  const asked = []; // every address the app asks for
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
    .listen(8081);
  const API = 'http://localhost:8788/exec';
  const APP = 'http://localhost:8081/CONVEX_TRACKER/';
  const browser = await chromium.launch();
  const errors = [];
  // a phone whose own setting is dark mode: the app must stay white
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, timezoneId: 'Asia/Kolkata', locale: 'en-IN', colorScheme: 'dark' });
  const a = await ctx.newPage();
  a.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
  a.on('console', (m) => {
    if (m.type() === 'error' && !/Failed to load resource|net::ERR/.test(m.text())) errors.push('console: ' + m.text());
  });
  a.on('request', (r) => asked.push(r.url()));
  await a.clock.install({ time: new Date('2026-12-14T22:37:05+05:30') });
  await a.goto(APP);
  await a.waitForFunction(() => typeof S !== 'undefined' && S.loaded);
  await a.evaluate(() => document.fonts.ready);
  const synced = () => a.waitForFunction(() => Sync.state === 'ok' && Sync.dirty.size === 0 && !Sync.busy, null, { timeout: 20000 });
  const clock = () => a.evaluate(() => [document.getElementById('ck-d').textContent, document.getElementById('ck-t').textContent]);

  // ================= the clock =================
  let c = await clock();
  ok('the date is the English weekday and the full date', c[0] === 'Monday, 14 December 2026', c[0]);
  ok('the time is a 12-hour clock with seconds and AM / PM', /^10:37:0\d PM$/.test(c[1]), c[1]);
  const t0 = c[1];
  await a.clock.runFor(3000);
  c = await clock();
  const sec = (s) => Number(s.slice(6, 8));
  ok('it is a running clock: three seconds later it shows three seconds more', sec(c[1]) - sec(t0) === 3, [t0, c[1]]);
  await a.clock.setSystemTime(new Date('2026-12-14T23:59:58+05:30'));
  await a.clock.runFor(4000);
  c = await clock();
  ok('past midnight the weekday and the date move on', c[0] === 'Tuesday, 15 December 2026' && /^12:00:0\d AM$/.test(c[1]), c);
  await a.clock.setSystemTime(new Date('2026-12-15T12:00:00+05:30'));
  await a.clock.runFor(1500);
  ok('noon is 12 PM, not 00', /^12:00:0\d PM$/.test((await clock())[1]), (await clock())[1]);
  await a.clock.setSystemTime(new Date('2026-09-30T09:07:05+05:30'));
  await a.clock.runFor(1500);
  c = await clock();
  ok('the longest date of all fits beside the logo', c[0] === 'Wednesday, 30 September 2026' && (await a.evaluate(() => document.getElementById('ck-d').getBoundingClientRect().left - document.querySelector('#brand .blogo').getBoundingClientRect().right)) > 6, c[0]);
  await a.clock.setSystemTime(new Date('2026-12-14T22:37:05+05:30'));
  await a.clock.runFor(1500);

  // ================= the look =================
  ok('the logo is the brand kit\'s drawing: both versions, two paths each', await a.evaluate(() => ['lg-full', 'lg-small'].every((id) => document.querySelectorAll('#' + id + ' path').length === 2 && document.querySelector('#' + id + ' path:last-child').getAttribute('fill') === '#0E7C7B')));
  ok('white stays white on a phone set to dark mode', await a.evaluate(() => getComputedStyle(document.getElementById('brand')).backgroundColor === 'rgb(255, 255, 255)' && getComputedStyle(document.body).color === 'rgb(15, 17, 21)'));
  ok('the brand\'s own letters are in use (Inter, Noto Sans Gujarati), from the app\'s own files', await a.evaluate(() => document.fonts.check('600 14px Inter') && document.fonts.check('400 14px "Noto Sans Gujarati"', 'ક')));
  ok('nothing is fetched from another address (no web fonts, no trackers)', asked.every((u) => u.startsWith(APP) || u.startsWith('data:')), asked.filter((u) => !u.startsWith(APP)).slice(0, 3));

  // ================= a site, some entries =================
  await a.click('[data-act="site-new"]');
  await a.fill('#s-n', 'TEST Sankhari 66kV');
  await a.fill('#s-code', 'TSK');
  await a.click('[data-act="site-save"]');
  await a.evaluate(() => (location.hash = '#kharch'));
  await a.waitForTimeout(150);
  const add = async (amt, note) => {
    await a.click('#fab');
    await a.click('.ov .pick [data-act="tx-new"]');
    await a.fill('#t-a', String(amt));
    await a.fill('#t-n', note);
    await a.click('[data-act="tx-save"]');
  };
  await add(2500.5, 'TEST ચા-નાસ્તો');
  await add(1200, 'TEST diesel');
  const navOrder = await a.evaluate(() => {
    const els = Array.from(document.querySelectorAll('#tabs > *')).filter((e) => !e.hidden);
    els.sort((x, y) => x.getBoundingClientRect().left - y.getBoundingClientRect().left);
    return els.map((e) => e.id || e.dataset.v);
  });
  ok('the "+" stands in the middle of the bar, two tabs on each side', navOrder.join() === 'hajri,kharch,fab,party,report', navOrder);
  ok('…exactly in the middle', await a.evaluate(() => Math.abs((document.getElementById('fab').getBoundingClientRect().left + document.getElementById('fab').getBoundingClientRect().right) / 2 - innerWidth / 2) < 0.6));
  // a form opens under the brand bar: logo, date and time stay in sight and the clock keeps running
  await a.click('#fab');
  await a.click('.ov .pick [data-act="tx-new"]');
  const over = await a.evaluate(() => {
    const at = (sel) => {
      const r = document.querySelector(sel).getBoundingClientRect();
      const el = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
      return !!el && !!el.closest('#brand');
    };
    return at('#brand .blogo') && at('#ck-d') && at('#ck-t') && document.querySelector('.ov').getBoundingClientRect().top >= document.getElementById('brand').getBoundingClientRect().bottom - 0.5;
  });
  ok('with a form open the logo, date and time are still in sight', over);
  const tA = (await clock())[1];
  await a.clock.runFor(2000);
  ok('…and the clock keeps running behind the form', (await clock())[1] !== tA);
  await a.click('[data-act="sheet-close"]');

  // ================= sync: when did it last happen =================
  ok('not connected: the strip offers to connect, and claims no sync time', await a.evaluate(() => /જોડો/.test(document.getElementById('badge').textContent) && !document.querySelector('#badge .b2')));
  await a.click('[data-act="settings"]');
  await a.click('[data-act="cloud"]');
  await a.fill('#c-url', API);
  await a.fill('#c-key', OWNER_KEY);
  await a.click('[data-act="cloud-connect"]');
  await synced();
  await a.evaluate(() => closeAllSheets());
  const b = await a.evaluate(() => ({ t: document.getElementById('badge').textContent, b2: document.querySelector('#badge .b2').textContent, last: Sync.lastOk, kept: S.meta.lastOk, now: Date.now(), when: fmtWhen(Sync.lastOk) }));
  ok('synced: the strip says so and shows when', b.t.includes('✓') && b.b2 === 'છેલ્લે ' + b.when && /^\d\d:\d\d (AM|PM)$/.test(b.when), b);
  ok('the time of the last sync is kept on the device', b.kept === b.last && b.last > 0 && Math.abs(b.now - b.last) < 60000);
  await a.click('#badge');
  const full = await a.evaluate(() => document.getElementById('lastsync').innerText.replace(/\s+/g, ' ').trim());
  ok('the sync sheet gives the full date and the time to the second', /^Monday, 14 December 2026 \d\d:\d\d:\d\d (AM|PM)$/.test(full), full);
  await a.evaluate(() => closeAllSheets());
  // the app is closed and opened again, with no internet: it still knows when it last synced
  await a.waitForFunction(() => !Sync.busy);
  await a.waitForTimeout(400); // the last write reaches the disk
  await ctx.setOffline(true);
  await a.reload();
  await a.waitForFunction(() => typeof S !== 'undefined' && S.loaded && Sync.state !== 'init');
  const r = await a.evaluate(() => ({ last: Sync.lastOk, b2: (document.querySelector('#badge .b2') || {}).textContent || '', st: Sync.state }));
  ok('after closing and opening the app (no internet) the last sync time is still there', r.last === b.last && r.b2 === 'છેલ્લે ' + b.when, r);
  await add(900, 'TEST offline entry');
  await a.waitForFunction(() => Sync.dirty.size === 1);
  await a.waitForTimeout(2500);
  const p = await a.evaluate(() => ({ t: document.querySelector('#badge .b1').textContent, b2: document.querySelector('#badge .b2').textContent, cls: document.getElementById('badge').className }));
  ok('an unsent entry: the strip counts it and still shows the last sync time', /1 બાકી/.test(p.t) && p.b2 === 'છેલ્લે ' + b.when, p);
  await ctx.setOffline(false);
  await a.evaluate(() => Sync.run({ force: true }));
  await synced();
  ok('back online it goes up, and the time moves on', (await a.evaluate(() => Sync.lastOk)) >= b.last && (await a.textContent('#badge')).includes('✓'));

  // ================= A4 =================
  await a.click('#a4btn');
  await a.waitForSelector('#prt .pg');
  let v = await a.evaluate(() => ({ title: document.querySelector('#prt .pt1').textContent, pages: document.querySelectorAll('#prt .pg').length, n: Prt.pages.length, foot: document.querySelector('#prt .pf.fr').textContent, top: document.getElementById('prt').getBoundingClientRect().top, bh: document.getElementById('brand').getBoundingClientRect().bottom }));
  ok('A4 on the ખર્ચ tab opens the ખર્ચ યાદી', v.title === 'ખર્ચ યાદી' && v.pages === v.n && v.pages >= 1 && v.foot === 'Page 1 of ' + v.n, v);
  ok('the A4 view too leaves the logo and the clock in sight', v.top >= v.bh - 0.5);
  const paper = await a.evaluate(() => {
    const rows = Array.from(document.querySelectorAll('#prt table.pt tbody tr:not(.grp) td:last-child')).map((td) => td.textContent);
    const kv = Array.from(document.querySelectorAll('#prt table.pkv:not(.info) .v')).map((x) => x.textContent);
    return { rows, kv };
  });
  ok('the paper carries the entries to the paisa, and the same total as the screen', paper.rows.join('|') === '−2,500.50|−1,200.00|−900.00' && paper.kv[1] === '₹4,600.50' && (await a.evaluate(() => document.querySelectorAll('#vc > .kpis .kpi .v')[1].textContent)) === '₹4,601', paper);
  // its measures, on the sheet itself (mm from the sheet's top-left corner)
  const mm = await a.evaluate(() => {
    const pg = document.querySelector('#prt .pg');
    const box = pg.getBoundingClientRect();
    const k = 210 / box.width;
    const x = (el, side) => (el.getBoundingClientRect()[side] - box.left) * k;
    const y = (el, side) => (el.getBoundingClientRect()[side] - box.top) * k;
    const base = (el) => {
      const pr = document.createElement('span');
      pr.style.cssText = 'display:inline-block;width:0;height:0;vertical-align:baseline';
      el.appendChild(pr);
      const v = (pr.getBoundingClientRect().bottom - box.top) * k;
      pr.remove();
      return v;
    };
    const g = pg.querySelector('.plogo svg g').getAttribute('transform').match(/translate\(([\d.]+) ([\d.]+)\) scale\(([\d.]+)\)/).slice(1).map(Number);
    const px = 25.4 / 96;
    const t = pg.querySelector('table.pkv'),
      tb = pg.querySelector('table.pt');
    return {
      stem: (g[0] + 9.74 * g[2]) * px,
      logoTop: (g[1] - 120.37 * g[2]) * px,
      convex: g[1] * px,
      build: (g[1] + 86 * g[2]) * px,
      title: base(pg.querySelector('.pt1')),
      sub: base(pg.querySelector('.pt2')),
      foot: base(pg.querySelector('.pf.fr')),
      left: [x(t, 'left'), x(tb, 'left')],
      right: [x(t, 'right'), x(tb, 'right')],
      logoW: 838.7 * g[2] * px,
    };
  });
  const near = (x, y, tol) => Math.abs(x - y) <= (tol || 0.05);
  ok('A4: one 12 mm margin — the logo\'s stem line and the tables\' left edge', near(mm.stem, 12) && mm.left.every((x) => near(x, 12)), [mm.stem, mm.left]);
  ok('A4: the tables end on the right margin (198 mm)', mm.right.every((x) => near(x, 198)), mm.right);
  ok('A4: the logo is 48 mm wide (the Full version needs 40 or more), its top on the top margin', near(mm.logoW, 48) && near(mm.logoTop, 12), [mm.logoW, mm.logoTop]);
  ok('A4: the title stands on CONVEX\'s baseline and the line under it on BUILD\'s', near(mm.title, mm.convex) && near(mm.sub, mm.build), [mm.title, mm.convex, mm.sub, mm.build]);
  ok('A4: the foot line\'s baseline is 12 mm above the bottom edge', near(mm.foot, 285), mm.foot);
  // print: only the sheets, each on its own page
  await a.emulateMedia({ media: 'print' });
  const pr = await a.evaluate(() => ({ app: getComputedStyle(document.getElementById('app')).display, bar: getComputedStyle(document.querySelector('.prt-bar')).display, page: document.getElementById('pgsize').textContent }));
  const pdf = await a.pdf({ preferCSSPageSize: true, printBackground: true });
  await a.emulateMedia({ media: 'screen' });
  const pdfPages = (pdf.toString('latin1').match(/\/Type\s*\/Page[^s]/g) || []).length;
  ok('print: the app itself is left out, the paper is A4 upright with no browser margins', pr.app === 'none' && pr.bar === 'none' && pr.page === '@page{size:A4 portrait;margin:0}', pr);
  ok('print: the PDF has exactly the sheets of the view (no blank page)', pdfPages === v.n, [pdfPages, v.n]);
  // the file to send
  const share = await a.evaluate(async () => {
    const blob = await a4Blob();
    const u = new Uint8Array(await blob.arrayBuffer());
    const head = String.fromCharCode.apply(null, u.subarray(0, 8));
    let s = '';
    for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode.apply(null, u.subarray(i, i + 0x8000));
    return { type: blob.type, head, size: u.length, pages: (s.match(/\/Type \/Page /g) || []).length, a4: /MediaBox \[0 0 595\.28 841\.89\]/.test(s), name: a4FileName() };
  });
  ok('"PDF મોકલો" makes a real PDF file, A4, one page a sheet', share.type === 'application/pdf' && share.head.startsWith('%PDF-1.4') && share.pages === v.n && share.a4 && share.size > 20000 && /^ConvexBuild_Kharch_.*\.pdf$/.test(share.name), share);
  await a.keyboard.press('Escape');
  ok('Esc closes the A4 view', await a.evaluate(() => document.getElementById('prt').hidden && !Prt.doc));
  await a.click('#a4btn');
  await a.waitForSelector('#prt .pg');
  await a.goBack();
  await a.waitForFunction(() => document.getElementById('prt').hidden);
  ok('the phone\'s Back button closes it too, and stays on the same tab', await a.evaluate(() => UI.view === 'kharch' && location.hash === '#kharch'));
  // the month register is a landscape paper, offered next to the day sheet
  await a.evaluate(() => (location.hash = '#hajri'));
  await a.waitForTimeout(150);
  await a.click('[data-act="lab-new"]');
  await a.fill('#l-n', 'TEST Vinod');
  await a.fill('#l-r', '650');
  await a.click('[data-act="lab-save"]');
  await a.click('[data-act="allpresent"]');
  await a.click('#a4btn');
  await a.waitForSelector('#prt .pg');
  v = await a.evaluate(() => ({ title: document.querySelector('#prt .pt1').textContent, docs: Array.from(document.querySelectorAll('.prt-docs .chip')).map((x) => x.textContent), name: document.querySelector('#prt table.pt tbody tr:not(.grp) td:nth-child(2)').textContent }));
  ok('A4 on હાજરી: the day\'s sheet with every name, and the month register offered beside it', v.title === 'હાજરી પત્રક' && v.docs.join() === 'દિવસની હાજરી,મહિનાનું પત્રક' && v.name === 'TEST Vinod', v);
  await a.click('.prt-docs [data-k="grid"]');
  await a.waitForFunction(() => Prt.doc && Prt.doc.id === 'grid');
  v = await a.evaluate(() => ({ title: document.querySelector('#prt .pt1').textContent, land: document.querySelector('#prt .pg').classList.contains('l'), page: document.getElementById('pgsize').textContent, w: document.querySelector('#prt .pg').offsetWidth / document.querySelector('#prt .pg').offsetHeight }));
  ok('the month register lies on its side (A4 landscape)', v.title === 'માસિક હાજરી પત્રક' && v.land && v.page === '@page{size:A4 landscape;margin:0}' && Math.abs(v.w - 297 / 210) < 0.01, v);
  await a.click('[data-act="a4-close"]');
  // a statement sheet has its own A4
  await a.click('.lab .nm');
  await a.waitForSelector('.sh-h [data-act="a4"]');
  await a.click('.sh-h [data-act="a4"]');
  await a.waitForSelector('#prt .pg');
  ok('a labourer\'s sheet prints his account', (await a.evaluate(() => document.querySelector('#prt .pt1').textContent + '|' + document.querySelector('#prt .pt2').textContent)) === 'મજૂર ખાતું|TEST Vinod · TEST Sankhari 66kV');
  await a.click('[data-act="a4-close"]');
  await a.evaluate(() => closeAllSheets());
  // the report keeps its "+" in the bar now
  await a.evaluate(() => (location.hash = '#report'));
  await a.waitForTimeout(150);
  ok('the "+" is there on the report tab as well', await a.evaluate(() => getComputedStyle(document.getElementById('fab')).visibility === 'visible'));
  await a.click('#a4btn');
  await a.waitForSelector('#prt .pg');
  ok('A4 on રિપોર્ટ prints the open tab with the same figures', await a.evaluate(() => document.querySelector('#prt .pt1').textContent === 'રિપોર્ટ — સારાંશ' && Array.from(document.querySelectorAll('#vc .kpi .v')).every((k) => Array.from(document.querySelectorAll('#prt table.pkv .v')).some((x) => x.textContent === k.textContent.replace(/\s+/g, ' ').trim()))));
  await a.click('[data-act="a4-close"]');

  // ================= leaving the cloud forgets the time =================
  await a.click('[data-act="settings"]');
  await a.click('[data-act="cloud"]');
  await a.click('[data-act="cloud-off"]');
  const off2 = await a.$('[data-act="cloud-off"]');
  if (off2) await a.waitForTimeout(800); // a person reads "sure?" first
  if (off2) await off2.click(); // "sure?" second tap, where the app asks
  await a.waitForFunction(() => Sync.state === 'local');
  ok('a device set free of the cloud claims no sync time any more', await a.evaluate(() => Sync.lastOk === 0 && !S.meta.lastOk && !document.querySelector('#badge .b2')));

  ok('no script errors', errors.length === 0, errors.slice(0, 3));
  console.log('\n' + pass + ' v1.3 end-to-end checks passed');
  await browser.close();
  api.close();
  site.close();
})().catch((e) => {
  console.error('FAILED:', e.message);
  process.exit(1);
});
