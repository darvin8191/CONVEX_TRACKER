// A link can come from anybody. A device that already works with a Sheet is never moved to another Sheet by a link, and
// a link that would send this device's entries up to a Sheet says so first. Found by the security review of
// 15 Dec 2026: before this, one tap on "જોડો" sent every record of the owner's phone to the address in the link.
// Run: node test/e2e-join.js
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
  const body = (req, cb) => {
    const chunks = [];
    req.on('data', (c) => chunks.push(c));
    req.on('end', () => cb(Buffer.concat(chunks).toString('utf8')));
  };
  const api = http
    .createServer((req, res) => {
      res.setHeader('Access-Control-Allow-Origin', '*');
      if (req.method !== 'POST') return res.writeHead(200).end('ok');
      body(req, (b) => setTimeout(() => res.end(env.ctx.doPost({ postData: { contents: b } }).getContent()), 60));
    })
    .listen(8797);
  // somebody else's web app: it says "you are the owner here" to whoever asks, and keeps what it is sent
  const got = { calls: 0, ops: [], recs: 0 };
  const stranger = http
    .createServer((req, res) => {
      res.setHeader('Access-Control-Allow-Origin', '*');
      if (req.method !== 'POST') return res.writeHead(200).end('ok');
      body(req, (b) => {
        const j = JSON.parse(b);
        got.calls++;
        got.ops.push(j.op);
        got.recs += (j.recs || []).length;
        const me = { uid: 'o1', name: 'Darvin', role: 'owner', av: 1 };
        res.end(JSON.stringify(j.op === 'hello' ? { ok: true, now: Date.now(), v: '1.2.2', me, epoch: 'x', info: { sheet: 'https://docs.google.com/x', name: 'CONVEX_TRACKER Data' } } : { ok: true, now: Date.now(), v: '1.2.2', me, epoch: 'x', res: { acc: (j.recs || []).map((r) => r.id), rej: [] }, recs: [], cp: {}, more: false, us: [] }));
      });
    })
    .listen(8798);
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
    .listen(8098);
  const API = 'http://localhost:8797/exec';
  const BAD = 'http://localhost:8798/macros/s/STRANGER/exec';
  const APP = 'http://localhost:8098/CONVEX_TRACKER/';
  const linkTo = (u, k) => APP + '#j=' + Buffer.from(JSON.stringify({ u, k })).toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');

  const browser = await chromium.launch();
  const errors = [];
  const open = async (ctx, url) => {
    const page = await ctx.newPage();
    page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
    await page.goto(url);
    await page.waitForFunction(() => typeof S !== 'undefined' && S.loaded);
    return page;
  };
  const phone = () => browser.newContext({ viewport: { width: 400, height: 820 }, deviceScaleFactor: 1 });
  const synced = (page) => page.waitForFunction(() => Sync.state === 'ok' && Sync.dirty.size === 0 && !Sync.busy && !Sync.lockP, null, { timeout: 30000 });
  const spend = async (page, amount) => {
    await page.click('#fab');
    await page.click('.ov .pick [data-act="tx-new"]');
    await page.fill('#t-a', String(amount));
    await page.click('[data-c="food"]');
    await page.click('[data-act="tx-save"]');
    await page.waitForTimeout(120);
  };
  const site1 = async (page, name) => {
    await page.click('[data-act="site-new"]');
    await page.fill('#s-n', name);
    await page.fill('#s-code', 'S1');
    await page.click('[data-act="site-save"]');
    await page.evaluate(() => (location.hash = '#kharch'));
  };

  // ================= the owner's phone, at work with his own Sheet =================
  const A = await phone();
  let a = await open(A, APP);
  await site1(a, 'Sankhari 66kV');
  await spend(a, 7703);
  await a.click('[data-act="settings"]');
  await a.click('[data-act="cloud"]');
  await a.fill('#c-url', API);
  await a.fill('#c-key', OWNER_KEY);
  await a.click('[data-act="cloud-connect"]');
  await synced(a);
  ok('the owner connects his own Sheet with one tap, as before', (await a.evaluate(() => S.meta.cfg.url)) === API && env.sheet('_tx').getLastRow() === 2);
  const recsA = await a.evaluate(() => S.rec.size);
  await a.close();

  // ----- somebody sends him a link to another web app
  a = await open(A, linkTo(BAD, 'sh_' + 'f'.repeat(40)));
  const sheet1 = await a.evaluate(() => {
    const ov = document.querySelector('#sheets .ov:last-child') || document.querySelector('.ov');
    return { text: ov ? ov.innerText : '', join: !!document.querySelector('[data-act="join-yes"]'), hash: location.hash };
  });
  ok('a link to another Sheet on a connected phone: it says so and offers no "જોડો"', /બીજી Sheet/.test(sheet1.text) && /કંઈ બદલાયું નથી/.test(sheet1.text) && !sheet1.join, sheet1);
  ok('…the code is taken out of the address bar', !sheet1.hash.startsWith('#j='));
  await a.click('[data-act="sheet-close"]');
  await spend(a, 120);
  await synced(a);
  ok('…the phone still works with his own Sheet and the other web app was never contacted', (await a.evaluate(() => S.meta.cfg.url)) === API && got.calls === 0 && env.sheet('_tx').getLastRow() === 3, got);
  // the same through the app's own function (whatever screen calls it)
  await a.evaluate((u) => cloudConnect(u, 'sh_' + 'f'.repeat(40), null, true), BAD);
  await a.waitForTimeout(400);
  ok('…also when the connect step is called directly', (await a.evaluate(() => S.meta.cfg.url)) === API && got.calls === 0);

  // ----- his own second-device link on this same phone: same Sheet, nothing to refuse
  const own = await a.evaluate((k) => inviteLink(k), OWNER_KEY);
  await a.close();
  a = await open(A, own);
  ok('his own link on a phone that is already joined: "already connected", nothing else', (await a.evaluate(() => !document.querySelector('[data-act="join-yes"]'))) && (await a.evaluate(() => S.meta.cfg.url)) === API);
  await a.close();

  // ================= a phone with entries of its own, not connected yet =================
  const B = await phone();
  let b = await open(B, APP);
  await site1(b, 'Local site');
  await spend(b, 4321);
  const recsB = await b.evaluate(() => S.rec.size);
  await b.close();
  // a stranger's link: joining as "owner" there would upload everything this phone holds
  b = await open(B, linkTo(BAD, 'sh_' + 'f'.repeat(40)));
  await b.click('[data-act="join-yes"]');
  await b.waitForFunction(() => /upload/.test(document.querySelector('#c-err').textContent), null, { timeout: 15000 });
  const warn = await b.evaluate(() => ({ err: document.querySelector('#c-err').textContent, btn: document.querySelector('[data-act="join-yes"]').textContent, cfg: S.meta.cfg }));
  ok('a link that would upload this phone\'s entries says how many and where they would go, and waits', new RegExp(recsB + ' records').test(warn.err) && /upload/.test(warn.err) && /મારી પોતાની/.test(warn.btn) && !warn.cfg, warn);
  ok('…until then the other web app has only been asked who it is: no entry was sent', got.ops.join() === 'hello' && got.recs === 0, got);
  await b.click('[data-act="sheet-close"]');
  await b.waitForTimeout(1200);
  ok('…closing the sheet leaves the phone as it was', (await b.evaluate(() => !S.meta.cfg && Sync.state === 'local')) && got.recs === 0 && (await b.evaluate(() => S.rec.size)) === recsB);
  await b.close();
  // the owner's own link on that phone: the same question, and after the second tap it joins and uploads
  b = await open(B, own);
  await b.click('[data-act="join-yes"]');
  await b.waitForFunction(() => /upload/.test(document.querySelector('#c-err').textContent), null, { timeout: 15000 });
  const rowsM = env.sheet('_m').getLastRow();
  ok('his own link on a phone that holds entries: asked first, nothing sent yet', env.sheet('_m').getLastRow() === rowsM && !(await b.evaluate(() => S.meta.cfg)));
  await b.waitForTimeout(800); // he reads the question first (a repeat tap within 0.7 s is taken for a double tap)
  await b.click('[data-act="join-yes"]');
  await synced(b);
  ok('…second tap: joined, and its entries are in his Sheet', (await b.evaluate(() => S.meta.cfg.url)) === API && env.sheet('_m').getLastRow() > rowsM && (await b.evaluate(() => S.rec.size)) >= recsA);

  // ================= a new phone with nothing on it: one tap, as before =================
  const C = await phone();
  const c = await open(C, own);
  await c.click('[data-act="join-yes"]');
  await synced(c);
  ok('a new, empty phone joins with one tap and receives everything', (await c.evaluate(() => S.meta.cfg.url)) === API && (await c.evaluate(() => S.rec.size)) >= recsA);

  // ================= a supervisor: joins by link, and a new key from the owner still works =================
  a = await open(A, APP);
  await synced(a);
  await a.click('[data-act="settings"]');
  await a.click('[data-act="users"]');
  await a.waitForSelector('[data-act="user-new"]');
  await a.click('[data-act="user-new"]');
  await a.fill('#u-n', 'Ramesh');
  await a.click('[data-act="user-save"]');
  await a.waitForSelector('#inv-link');
  const link1 = await a.inputValue('#inv-link');
  await a.click('[data-act="sheet-close"]');
  await synced(a);
  const D = await phone();
  let d = await open(D, link1);
  await d.click('[data-act="join-yes"]');
  await synced(d);
  ok('a supervisor joins with the owner\'s link, one tap', await d.evaluate(() => isMember() && S.meta.cfg.url.includes('8797')));
  await d.close();
  const uid = env.call({ k: OWNER_KEY, op: 'users' }).users.find((u) => u.name === 'Ramesh').uid;
  const newKey = env.call({ k: OWNER_KEY, op: 'userKey', uid }).key;
  d = await open(D, linkTo(API, newKey));
  await d.click('[data-act="join-yes"]');
  await d.waitForFunction((k) => S.meta.cfg.key === k, newKey, { timeout: 20000 });
  await synced(d);
  const st = await d.evaluate((k) => ({ keyOk: S.meta.cfg.key === k, member: isMember(), state: Sync.state, err: Sync.err, recs: S.rec.size, me: S.meta.me && S.meta.me.role }), newKey);
  ok('…and with a new key for the same Sheet later (no question, nothing wiped)', st.keyOk && st.member, st);
  await d.close();
  d = await open(D, linkTo(BAD, 'sh_' + 'f'.repeat(40)));
  ok('…a link to another Sheet is refused on his phone too', (await d.evaluate(() => !document.querySelector('[data-act="join-yes"]'))) && (await d.evaluate(() => S.meta.cfg.url)) === API);

  ok('the other web app never received an entry', got.recs === 0, got);
  ok('no script errors', errors.length === 0, errors);
  console.log('\n' + pass + ' join-link checks passed');
  await browser.close();
  api.close();
  stranger.close();
  site.close();
})().catch((e) => {
  console.error('\nFAILED:', e.message);
  process.exit(1);
});
