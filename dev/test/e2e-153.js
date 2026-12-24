// v1.5.3: app shortcuts (a long press on the home-screen icon; manifest.json "shortcuts") through the screens:
//  - each shortcut opens the app at "./?do=<what>": નવો ખર્ચ and માલ આવ્યો open their form (nothing saved), આજની હાજરી
//    opens today's attendance, ચકાસવાની entries opens the owner's list of entries still to be checked
//  - the address is cleaned at once: a reload does not do it again; an unknown shortcut just opens the app
//  - the same shortcuts reach every phone: what a person may not do opens the app as usual with a word on why
//  - with no internet the shortcut still opens (the offline copy answers "./?do=…" with the app)
//  - the manifest's shortcuts stay inside the app, with their icons in place
// Run: node test/e2e-153.js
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
const pngSize = (f) => {
  const b = fs.readFileSync(f);
  return b.slice(1, 4).toString() === 'PNG' ? [b.readUInt32BE(16), b.readUInt32BE(20)] : null;
};

(async () => {
  // ---------- the manifest ----------
  const man = JSON.parse(fs.readFileSync(path.join(DIST, 'manifest.json'), 'utf8'));
  const sc = man.shortcuts || [];
  ok('4 shortcuts in the manifest, in the chosen order', sc.map((s) => s.name).join('|') === 'નવો ખર્ચ|આજની હાજરી|માલ આવ્યો|ચકાસવાની entries', sc.map((s) => s.name));
  ok('each opens inside the app ("./?do=…") and has a short name', sc.every((s) => /^\.\/\?do=[a-z]+$/.test(s.url) && s.short_name && s.short_name.length <= 12), sc.map((s) => [s.url, s.short_name]));
  const icons = sc.flatMap((s) => s.icons || []);
  ok('each has a plain and a maskable 192 px icon, all in dist', sc.every((s) => (s.icons || []).length === 2 && s.icons.some((i) => i.purpose === 'maskable')) && icons.every((i) => i.sizes === '192x192' && JSON.stringify(pngSize(path.join(DIST, i.src))) === '[192,192]'), icons);
  ok('the app\'s icon is the brand kit\'s App Icon under new file names (so Chrome takes it), the name and start unchanged', man.name === 'CONVEX_TRACKER' && man.icons.map((i) => i.src).join() === 'cb-app-icon-192.png,cb-app-icon-512.png,cb-app-icon-maskable-512.png' && man.icons.every((i) => JSON.stringify(pngSize(path.join(DIST, i.src))) === JSON.stringify(i.sizes.split('x').map(Number))) && man.start_url === './' && !('id' in man), man.icons);
  const html = fs.readFileSync(path.join(DIST, 'index.html'), 'utf8');
  const sw = fs.readFileSync(path.join(DIST, 'sw.js'), 'utf8');
  ok('the page and the offline copy name only the new icons', /rel="icon" href="cb-app-icon-192.png"/.test(html) && /rel="apple-touch-icon" href="cb-app-icon-apple-180.png"/.test(html) && !/cb-icon-/.test(html + sw) && ['cb-app-icon-192.png', 'cb-app-icon-512.png', 'cb-app-icon-maskable-512.png', 'cb-app-icon-apple-180.png'].every((f) => sw.includes("'./" + f + "'") && fs.existsSync(path.join(DIST, f))));

  // ---------- a Sheet, the app, an owner and a supervisor ----------
  const env = makeEnv();
  const OWNER_KEY = /sh_[0-9a-f]{40}/.exec(env.run('setup_()'))[0];
  const api = http
    .createServer((req, res) => {
      res.setHeader('Access-Control-Allow-Origin', '*');
      if (req.method !== 'POST') return res.writeHead(req.method === 'OPTIONS' ? 405 : 200).end('ok');
      const chunks = [];
      req.on('data', (c) => chunks.push(c));
      req.on('end', () => setTimeout(() => res.end(env.ctx.doPost({ postData: { contents: Buffer.concat(chunks).toString('utf8') } }).getContent()), 30));
    })
    .listen(8794);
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
    .listen(8094);
  const API = 'http://localhost:8794/exec';
  const APP = 'http://localhost:8094/CONVEX_TRACKER/';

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
  const pause = (p, ms) => p.waitForTimeout(ms || 700);
  const synced = (page) => page.waitForFunction(() => Sync.state === 'ok' && Sync.dirty.size === 0 && !Sync.busy, null, { timeout: 20000 });
  const sync = async (page) => {
    await page.evaluate(() => Sync.run());
    await synced(page);
  };
  // a shortcut: the launcher opens the app at that address (a fresh page load, as on the phone)
  const shortcut = async (page, what) => {
    await page.goto(APP + '?do=' + what);
    await page.waitForFunction(() => typeof S !== 'undefined' && S.loaded);
    await pause(page, 500);
    return page.evaluate(() => ({
      view: UI.view,
      site: UI.site,
      savedSite: S.meta.site || '',
      date: UI.date,
      today: todayISO(),
      grid: UI.grid,
      unv: !!UI.f.unv,
      sheets: UI.sheets.length,
      t: topSheet() && topSheet().D ? topSheet().D.t : null,
      a: topSheet() && topSheet().D ? topSheet().D.a : null,
      search: location.search,
      hash: location.hash,
      toast: (document.getElementById('toasts') || {}).innerText || '',
      recs: S.rec.size,
      dirty: Sync.dirty.size,
    }));
  };

  const A = await open(APP);
  const a = A.page;
  await a.evaluate(() => {
    putLocal({ id: 'zzA', t: 'site', n: 'TEST Unjha A', code: 'TA', st: 'active' }, { silent: true });
    putLocal({ id: 'zzB', t: 'site', n: 'TEST Patan B', code: 'TB', st: 'active' }, { silent: true });
    ensureDefaults();
    setSite('zzA');
  });
  await a.click('[data-act="settings"]');
  await a.click('[data-act="cloud"]');
  await a.fill('#c-url', API);
  await a.fill('#c-key', OWNER_KEY);
  await a.click('[data-act="cloud-connect"]');
  await synced(a);
  await a.evaluate(() => closeAllSheets());
  await a.click('[data-act="settings"]');
  await a.click('[data-act="users"]');
  await a.waitForSelector('[data-act="user-new"]');
  await a.click('[data-act="user-new"]');
  await a.fill('#u-n', 'TEST Supervisor');
  await a.click('[data-act="user-preset"][data-set="sup"]');
  await a.click('[data-act="user-save"]');
  await a.waitForSelector('#inv-link');
  const link = await a.inputValue('#inv-link');
  await a.evaluate(() => closeAllSheets());
  await synced(a);

  // ---------- the owner ----------
  let r = await shortcut(a, 'exp');
  ok('નવો ખર્ચ: the expense form is open, empty, over the ખર્ચ tab', r.t === 'exp' && r.sheets === 1 && !r.a && r.view === 'kharch', r);
  ok('…the address is cleaned at once (no "?do=", the tab in the hash)', r.search === '' && r.hash === '#kharch', r);
  ok('…nothing is saved by the shortcut', r.dirty === 0, r);
  await a.reload();
  await a.waitForFunction(() => typeof S !== 'undefined' && S.loaded);
  await pause(a, 500);
  ok('a reload after it opens no form again', (await a.evaluate(() => UI.sheets.length)) === 0);

  r = await shortcut(a, 'mat');
  ok('માલ આવ્યો: the material form ("bill" type, as under "+") is open', r.t === 'bill' && r.sheets === 1 && r.view === 'kharch' && r.search === '', r);

  await a.evaluate(() => {
    UI.view = 'kharch';
    S.meta.view = 'kharch';
    persistMeta();
  });
  r = await shortcut(a, 'hajri');
  ok('આજની હાજરી: the હાજરી tab, on today, the day itself (not the month grid)', r.view === 'hajri' && r.date === r.today && r.grid === false && r.sheets === 0 && r.hash === '#hajri' && r.search === '', r);

  r = await shortcut(a, 'check');
  ok('ચકાસવાની entries with nothing to check: the ખર્ચ tab and "ચકાસવાની કંઈ બાકી નથી ✓"', r.view === 'kharch' && !r.unv && /ચકાસવાની કંઈ બાકી નથી ✓/.test(r.toast), r);

  r = await shortcut(a, 'nonsense');
  ok('an unknown shortcut just opens the app, address cleaned, no form', r.sheets === 0 && r.search === '' && /^#(kharch|hajri|party|report)$/.test(r.hash), r);

  // ---------- the supervisor ----------
  const Sv = await open(link);
  const s = Sv.page;
  await s.click('[data-act="join-yes"]');
  await synced(s);
  await pause(s, 400); // the join sheet has closed: its step is taken out of the Back list some ms later (history.go), which would stop a page load begun in that instant
  r = await shortcut(s, 'exp');
  ok('supervisor, નવો ખર્ચ: his expense form opens, on his site', r.t === 'exp' && r.sheets === 1 && (await s.evaluate(() => topSheet().D.s)) === 'zzA', r);
  await s.fill('#t-a', '420');
  await s.evaluate(() => {
    const c = document.querySelector('.ov [data-c]');
    if (c) c.click();
  });
  await s.click('[data-act="tx-save"]:not([data-more])');
  await pause(s);
  if (await s.evaluate(() => UI.sheets.length)) {
    await s.click('[data-act="tx-save"]:not([data-more])'); // a warning that asks for a second Save
    await pause(s);
  }
  await sync(s);
  ok('…he saves it: one entry, sent to the Sheet', (await s.evaluate(() => recs('exp').filter((x) => x.a === 420).length)) === 1);

  r = await shortcut(s, 'check');
  ok('supervisor, ચકાસવાની entries: his ખર્ચ list, with a word that the owner checks', r.view === 'kharch' && !r.unv && r.sheets === 0 && /ચકાસણી owner કરે છે/.test(r.toast), r);
  r = await shortcut(s, 'hajri');
  ok('supervisor, આજની હાજરી: today\'s attendance', r.view === 'hajri' && r.date === r.today, r);
  // a person without the right to note material (taken away on this phone, as the owner would in Users)
  await s.evaluate(() => {
    S.meta.me.perms = Object.assign({}, S.meta.me.perms, { mat: false });
    persistMeta();
  });
  await pause(s, 400);
  r = await shortcut(s, 'mat');
  ok('without "માલ": no form, the app as usual, "માલ નોંધવાની છૂટ નથી"', r.sheets === 0 && /માલ નોંધવાની છૂટ નથી/.test(r.toast) && r.search === '', r);

  // ---------- the owner again: an entry to check ----------
  await sync(a);
  await a.evaluate(() => setSite('zzA'));
  r = await shortcut(a, 'check');
  const listed = await a.evaluate(() => [...document.querySelectorAll('#vc button.it[data-act="tx-edit"]')].map((b) => S.rec.get(b.dataset.id)).filter(Boolean).map((x) => x.a));
  ok('owner, ચકાસવાની entries: only the supervisor\'s unchecked entry, on site A', r.unv && r.site === 'zzA' && listed.join() === '420', { r, listed });
  await a.evaluate(() => setSite('zzB'));
  r = await shortcut(a, 'check');
  ok('…opened while site B (nothing to check there) was chosen: all sites for this time, B still the saved choice', r.unv && r.site === '' && r.savedSite === 'zzB', r);
  await a.goto(APP);
  await a.waitForFunction(() => typeof S !== 'undefined' && S.loaded);
  ok('…and the next normal opening is on site B again', (await a.evaluate(() => UI.site)) === 'zzB');

  // ---------- with no internet ----------
  await a.evaluate(() => navigator.serviceWorker.ready);
  await a.reload();
  await a.waitForFunction(() => typeof S !== 'undefined' && S.loaded);
  await a.waitForFunction(() => navigator.serviceWorker.controller !== null, null, { timeout: 15000 });
  await A.ctx.setOffline(true);
  r = await shortcut(a, 'exp');
  ok('offline: the shortcut still opens the app and its expense form', r.t === 'exp' && r.sheets === 1 && r.search === '', r);
  await A.ctx.setOffline(false);

  ok('no script errors on any screen', errors.length === 0, errors);
  console.log('\n' + pass + ' checks passed');
  await browser.close();
  api.close();
  site.close();
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
