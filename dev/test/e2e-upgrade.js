// A phone that holds a whole site entered with another (older) built version opens this build in its place:
// the stored entries must be the same, byte for byte, and every screen must show the same content.
//   node test/e2e-upgrade.js <folder of the older built version>     (in a clone: the repo root, before to_root.py)
// The site is the lifecycle test's TEST site (run test/life first: it leaves actuals.json).
'use strict';
const http = require('http');
const fs = require('fs');
const path = require('path');
const assert = require('assert');
const { chromium } = require('playwright');

const PWA = path.resolve(__dirname, '..');
const OLD = process.argv[2] ? path.resolve(process.argv[2]) : '';
const NEW = path.join(PWA, 'dist');
if (!OLD || !fs.existsSync(path.join(OLD, 'index.html'))) {
  console.error('give the folder of the older built version (it holds index.html)');
  process.exit(2);
}
const A = JSON.parse(fs.readFileSync(path.join(PWA, 'test', 'life', 'actuals.json'), 'utf8'));
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.json': 'application/json', '.png': 'image/png', '.woff2': 'font/woff2' };
let pass = 0;
const ok = (name, cond, extra) => {
  assert.ok(cond, name + (extra !== undefined ? ' — ' + JSON.stringify(extra).slice(0, 1200) : ''));
  pass++;
  console.log('  ok  ' + name);
};
const verOf = (dir) => (/convex-tracker-[0-9a-f]{10}/.exec(fs.readFileSync(path.join(dir, 'sw.js'), 'utf8')) || ['?'])[0];

// one address, as on the phone; what stands behind it is swapped in the middle of the test
let dist = OLD;
const srv = http
  .createServer((req, res) => {
    let p = decodeURIComponent(req.url.split('?')[0]).replace('/CONVEX_TRACKER', '');
    if (p.endsWith('/')) p += 'index.html';
    const f = path.join(dist, p);
    if (!f.startsWith(dist) || !fs.existsSync(f)) return res.writeHead(404).end();
    res.writeHead(200, { 'Content-Type': MIME[path.extname(f)] || 'application/octet-stream', 'Cache-Control': 'no-store' }).end(fs.readFileSync(f));
  })
  .listen(8171);

const SITE = A.site;
const go = (view, ui) => `if (typeof closeA4 === 'function') closeA4(true); closeAllSheets(); location.hash='#${view}'; UI.view='${view}'; Object.assign(UI, ${JSON.stringify(ui || {})}); render();`;
// every month the TEST site has an entry in
const months = [...new Set(A.store.map((r) => (typeof r.d === 'string' && /^\d{4}-\d\d-\d\d$/.test(r.d) ? r.d.slice(0, 7) : '')).filter(Boolean))].sort();
const STATES = [];
for (const ym of months) {
  for (const rs of ['', 'cash', 'lab', 'mat', 'party', 'ra']) STATES.push(['report ' + ym + ' ' + (rs || 'summary'), go('report', { site: SITE, rym: ym, rs, rpool: 'darvin|bank' })]);
  STATES.push(['entries ' + ym, go('kharch', { site: SITE, rym: ym, kt: '', kc: '' }) + `UI.f.range='month'; UI.f.q=''; render();`]);
  STATES.push(['month register ' + ym, go('hajri', { site: SITE, ym, hw: '', hg: '', grid: true })]);
  STATES.push(['attendance ' + ym + '-18', go('hajri', { site: SITE, date: ym + '-18', hw: '', hg: '', grid: false })]);
}
STATES.push(['all sites, report', go('report', { site: '', rym: '2025-12', rs: '' })]);
STATES.push(['all sites, labour', go('report', { site: '', rym: '2025-12', rs: 'lab' })]);
STATES.push(['parties', go('party', { party: '', pk: '' })]);
// loans are read with "બધી sites": from v1.5.0 they are no site's, and a site has no ઉછીના tab (e2e-150 checks that)
for (const kt of ['exp', 'mat', 'lab', 'pay', 'inc', 'loan', 'xfer', 'dep']) STATES.push(['all entries, tab ' + kt, go('kharch', { site: kt === 'loan' ? '' : SITE, rym: '2025-06', kt, kc: '' }) + `UI.f.range='all'; render();`]);

(async () => {
  const browser = await chromium.launch();
  // no service worker: the page comes straight from the address, the stored data stays in this browser profile
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, timezoneId: 'Asia/Kolkata', locale: 'en-IN', serviceWorkers: 'block' });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.clock.install({ time: require('./visual/now')(A) });
  const open = async () => {
    await page.goto('http://localhost:8171/CONVEX_TRACKER/');
    await page.waitForFunction(() => typeof S !== 'undefined' && S.loaded);
    return page.evaluate(() => ({ build: (/convex-tracker-[0-9a-f]{10}/.exec(document.documentElement.outerHTML) || ['?'])[0], ver: typeof APP_VER === 'undefined' ? '?' : APP_VER }));
  };
  const stored = () =>
    page.evaluate(async () => {
      const recs = await IDB.getAll('rec');
      return recs.sort((a, b) => (a.id < b.id ? -1 : 1)).map((r) => JSON.stringify(r, Object.keys(r).sort()));
    });
  const screens = async () => {
    const out = {};
    for (const [name, js] of STATES) {
      await page.evaluate(js);
      // what the screen says, whatever it looks like: the text of the content box, and each party's page. The month
      // register is read line by line, in any order (from v1.5.4 its lines come gang by gang, under a heading per gang)
      out[name] = await page.evaluate(() => {
        const grid = document.querySelector('#vc table.grid');
        if (!grid) return document.querySelector('#vc').textContent.replace(/\s+/g, ' ').trim();
        const t = (el) => el.textContent.replace(/\s+/g, ' ').trim();
        const rows = Array.from(grid.querySelectorAll('tbody tr:not(.grp):not(.gsum)')).map(t).sort();
        const rest = Array.from(document.querySelector('#vc').children).filter((c) => !c.contains(grid) && !c.classList.contains('mubar')).map(t); // મુનિમજી's own button (1.6) is no part of the app's screen
        return rest.join(' ') + ' | ' + t(grid.querySelector('thead')) + ' | ' + rows.join(' / ');
      });
    }
    const parties = await page.evaluate(() => [...S.rec.values()].filter((r) => r.t === 'party' && !r.x).map((r) => r.id).sort());
    for (const pid of parties) {
      await page.evaluate(go('party', { party: pid, pk: '' }));
      out['party ' + pid] = await page.evaluate(() => document.querySelector('#vc').textContent.replace(/\s+/g, ' ').trim());
    }
    return out;
  };

  // 1. the older version: a whole site is entered and saved on the device
  const v1 = await open();
  ok('the older version is open: ' + v1.ver + ' (' + verOf(OLD) + ')', v1.build === verOf(OLD), v1);
  const recs = A.store.filter((r) => r.t !== 'pbal');
  for (let i = 0; i < recs.length; i += 400)
    await page.evaluate((rs) => {
      for (const r of rs) putLocal(r, { silent: true, u: r.u });
    }, recs.slice(i, i + 400));
  await page.waitForFunction(async (n) => ((await IDB.getAll('rec')) || []).length === n, recs.length, { timeout: 60000 });
  // opened again, as on any later day: both versions then read the entries back from the device's storage
  // (entries of one day with the very same update time keep the order they were read in)
  await open();
  const before = { stored: await stored(), screens: await screens() };
  ok(before.stored.length + ' entries are saved on the device', before.stored.length === recs.length);

  // 2. the same address now serves this build; the phone opens it
  dist = NEW;
  const v2 = await open();
  ok('this build is open in its place: ' + v2.ver + ' (' + verOf(NEW) + ')', v2.build === verOf(NEW) && v2.build !== v1.build, v2);
  const after = { stored: await stored(), screens: await screens() };

  // 3. nothing moved
  const changed = before.stored.filter((s, i) => s !== after.stored[i]);
  ok('every stored entry is the same, byte for byte (' + after.stored.length + ')', after.stored.length === before.stored.length && !changed.length, changed.slice(0, 2));
  // what this build says differently on purpose, taken out of both sides before they are compared (everything else must
  // read the same): v1.4.1 — the TDS tiles show the financial year of the month chosen in the report (they showed
  // today's year), the RA / TDS tab has one more sentence saying so, and a hajri page of a day to come says so
  const INTENDED = [
    [/(TDS \/ GST-TDS કપાયા|GST-TDS|TDS) \(FY \d{4}-\d{2}\)₹[\d,.]+( \/ ₹[\d,.]+)?/g, ''],
    [/બીજા વર્ષનો TDS: ઉપર એ વર્ષનો કોઈ મહિનો પસંદ કરો \(FY = April–March\)\. /g, ''],
    [/↩ આજે જાઓઆવતી તારીખ/g, '↩ આજે જાઓ'],
    // v1.5.0 — the party tab has "બિલ / ચૂકવણી"; a supplier's page shows the trips that wait for a bill and "+ બિલ
    // આવ્યું"; a trip with no amount reads "રકમ બાકી" there (it read ₹0); a lender's page offers "+ વ્યાજ ચૂકવ્યું"
    [/બિલ \/ ચૂકવણી \d+/g, ''],
    [/માલ આવ્યો — બિલ બાકી: \d+ ફેરા.*?(?=\+ ઉધાર બિલ)/g, ''],
    [/\+ રોકડ ખરીદી\+ બિલ આવ્યું/g, '+ રોકડ ખરીદી'],
    [/પાછા મળ્યા\+ વ્યાજ ચૂકવ્યું/g, 'પાછા મળ્યા'],
    [/રકમ બાકી(?=((આપવાના|લેવાના) )?₹)/g, '₹0', /^party /],
    // v1.5.0 — a site's ખર્ચ tab has no ઉછીના tab (loans are no site's; the TEST site's loans never had one)
    [/ઉછીના \d+(?=ડિપોઝિટ|બીજું)/g, '', /^(entries |all entries)/],
    // v1.5.2 — the owner's summary has the card "મારી મૂડી"; "પૈસા ક્યાં છે" reads his own pool below zero (and such a
    // total) as "મૂડીમાંથી ₹…" where it read "−₹…"
    [/મારી મૂડી — [\s\S]*?ગણાતી નથી\./g, ''],
    [/મૂડીમાંથી ₹/g, '−₹'],
    // v1.5.4 — હાજરી → બધા has no button that fills every gang; a gang's page has "↺ ગઈ વખત જેવી" and the head-count
    // gang's button reads "↺ ગઈ વખત જેટલા"; a balance below zero reads "વધારે અપાયા ₹…"; the grid's note explains 0
    [/✓ બધી ગેંગ: ગઈ વખત જેવી \/ બધા P/g, ''],
    [/↺ ગઈ વખત જેવી/g, ''],
    [/[✓↺] ગઈ વખત જેટલા/g, 'ગઈ વખત જેટલા'],
    [/વધારે અપાયા \(કુલ\)₹/g, 'બાકી (કુલ)−₹'],
    [/વધારે અપાયા ₹/g, 'બાકી −₹'],
    [/, 0 = A ભરેલી, · = ભરી નથી — બંને ગેરહાજર\./g, ', · = ભરી નથી = ગેરહાજર.'],
    // …and the ખર્ચ tab's month ‹ › stand beside the month instead of at the end of the row
    [/[‹›]/g, '', /^entries /],
    // v1.6.3 — how the overtime was counted is told: a card in Report → મજૂરી, a line under the month register, a button on
    // a gang's page. Nothing else on those screens may differ (the new figures have their own test, e2e-162-ot.js)
    [/OT કેવી રીતે ગણાઈ — \w{3} \d{4}નામકલાકહાજરી(?:મજૂરી)?[\s\S]*?અહીં ફક્ત OT નો ભાગ છે\./g, '', /^(report .* lab|all sites, labour)$/],
    [/OT કેવી રીતે ગણાઈ \(ઉપરની હાજરીમાં આવી ગઈ છે\): [\s\S]*?હાજરી (?=cell tap)/g, '', /^month register /],
    [/OT: (?:સિંગલ|દોઢી|ડબલ)/g, '', /^attendance /],
    // v1.6.6 — a machine's hours have a tab of their own among the goods; they were counted under "બીજો માલ"
    [/JCB \/ મશીન (?=\d)/g, 'બીજો માલ ', /^(entries |all entries)/],
  ];
  const plain = (t, name) => INTENDED.reduce((x, [re, to, only]) => (!only || only.test(name) ? x.replace(re, to) : x), t);
  for (const k of Object.keys(before.screens)) before.screens[k] = plain(before.screens[k], k);
  for (const k of Object.keys(after.screens)) after.screens[k] = plain(after.screens[k], k);
  const names = Object.keys(before.screens);
  const diff = names.filter((n) => before.screens[n] !== after.screens[n]);
  const show = diff.slice(0, 3).map((n) => {
    const a = before.screens[n], b = after.screens[n];
    let i = 0;
    while (i < a.length && a[i] === b[i]) i++;
    return { screen: n, older: a.slice(Math.max(0, i - 40), i + 60), now: b.slice(Math.max(0, i - 40), i + 60) };
  });
  const chars = names.reduce((s, n) => s + before.screens[n].length, 0);
  ok(names.length + ' screens say the same as before (' + chars + ' characters of figures and words)', !diff.length, show);
  ok('each screen has something to say', names.every((n) => before.screens[n].length > 20), names.filter((n) => before.screens[n].length <= 20).slice(0, 5));
  ok('no script errors', !errors.length, errors.slice(0, 3));
  await browser.close();
  srv.close();
  console.log('\n' + pass + ' upgrade-in-place checks passed');
})().catch((e) => {
  console.error('\nFAILED: ' + e.message);
  process.exit(1);
});
