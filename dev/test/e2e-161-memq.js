// v1.6.1: the reader's questions on a MEMBER's phone (manager, supervisor). Real keys from the Sheet's script.
// A member's card may show the figures he typed himself and what follows from them alone, never a figure of the books
// (a last rate, a balance, a share worked out by the helper). The questions the reader asks about a guess (a day, a figure,
// two figures, hours, GST, a cut in percent) are shown to him as words; this test types such lines and reads every rupee figure on his card.
// Run: DIST=<build> node test/e2e-161-memq.js   (port 8381)
const http = require('http');
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');
const { makeEnv } = require('./gas-mock');

const DIST = process.env.DIST ? path.resolve(process.env.DIST) : path.join(__dirname, '..', 'dist');
const PORT = Number(process.env.PORT) || 8381;
const SEED = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'munim', 'tests', 'seed.json'), 'utf8'));
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.json': 'application/json', '.png': 'image/png', '.txt': 'text/plain', '.woff2': 'font/woff2' };
let pass = 0,
  fail = 0;
const ok = (name, cond, extra) => {
  cond ? pass++ : fail++;
  console.log((cond ? '  ok    ' : '  FAIL  ') + name + (cond || extra === undefined ? '' : ' — ' + JSON.stringify(extra).slice(0, 500)));
};
const ANSW = /હિસાબના જવાબ અને યાદી માલિક માટે છે/,
  HUH = /આમાં નોંધવા જેવું કંઈ સમજાયું નથી/;

(async () => {
  const env = makeEnv();
  const OWNER = /sh_[0-9a-f]{40}/.exec(env.run('setup_()'))[0];
  const call = (o) => {
    const j = env.call(Object.assign({ k: OWNER }, o));
    if (!j.ok) throw new Error(JSON.stringify(j));
    return j.res || j;
  };
  const S1 = SEED.find((r) => r.t === 'site').id;
  const pools = ['man', 'sup', 'haj', 'up', 'loan', 'rep'];
  const recs = SEED.concat(pools.map((n) => ({ id: 'pool' + n, t: 'payer', n: 'P ' + n, o: 9, u: 1797308351558, by: 'owner', w: 'owner' })));
  for (let i = 0; i < recs.length; i += 400) call({ op: 'sync', recs: recs.slice(i, i + 400), since: {} });
  const srv = http.createServer((req, res) => {
    if (req.method === 'POST') {
      const ch = [];
      req.on('data', (c) => ch.push(c));
      return void req.on('end', () => {
        const a = env.ctx.doPost({ postData: { contents: Buffer.concat(ch).toString('utf8') } }).getContent();
        res.writeHead(200, { 'Content-Type': 'text/plain; charset=utf-8' }).end(a);
      });
    }
    let p = decodeURIComponent(req.url.split('?')[0]);
    if (p.endsWith('/')) p += 'index.html';
    const f = path.join(DIST, p);
    if (!f.startsWith(DIST) || !fs.existsSync(f)) return res.writeHead(404).end('no');
    res.writeHead(200, { 'Content-Type': MIME[path.extname(f)] || 'application/octet-stream', 'Cache-Control': 'no-store' }).end(fs.readFileSync(f));
  });
  await new Promise((r) => srv.listen(PORT, '127.0.0.1', r));
  const U = 'http://127.0.0.1:' + PORT;
  const browser = await chromium.launch();
  const errors = [];
  const phone = async (who, perms) => {
    const key = call({ op: 'userSave', user: { name: 'M ' + who, sites: [S1], perms: Object.fromEntries(perms.map((p) => [p, true])), payer: 'pool' + who, days: 0 } }).key;
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, timezoneId: 'Asia/Kolkata', locale: 'en-IN', serviceWorkers: 'block', isMobile: true, hasTouch: true });
    await ctx.route((u) => /^https?:$/.test(u.protocol) && u.hostname !== '127.0.0.1', (r) => r.abort());
    await ctx.addInitScript(() => {
      try {
        if (!localStorage.getItem('mj3')) localStorage.setItem('mj3', JSON.stringify({ set: { wel: 'off' } }));
      } catch (e) {}
      window.__SR = [];
      class SR {
        constructor() {
          window.__SR.push(this);
        }
        start() {}
        stop() {
          setTimeout(() => this.onend && this.onend({}), 5);
        }
        abort() {}
      }
      window.SpeechRecognition = window.webkitSpeechRecognition = SR;
      window.__hear = (t) => window.__SR[window.__SR.length - 1].onresult({ results: [Object.assign([{ transcript: t }], { isFinal: true })], resultIndex: 0 });
    });
    const p = await ctx.newPage();
    p.on('pageerror', (e) => errors.push(who + ': ' + e.message));
    p.on('console', (m) => m.type() === 'error' && !/Failed to load resource|net::ERR|serviceWorker|ServiceWorker/.test(m.text()) && errors.push(who + ': ' + m.text()));
    p.on('dialog', (d) => d.dismiss().catch(() => {}));
    await p.goto(U + '/index.html');
    await p.waitForFunction(() => typeof S !== 'undefined' && S.loaded);
    await p.evaluate(() => sheetCloud());
    await p.fill('#c-url', U + '/exec');
    await p.fill('#c-key', key);
    await p.tap('[data-act="cloud-connect"]');
    await p.waitForFunction(() => isMember() && Sync.state === 'ok' && !Sync.busy, null, { timeout: 60000 });
    p.who = who;
    p.open = async () => {
      await p.evaluate(() => closeAllSheets());
      await p.locator('.mj-fab').first().tap();
      await p.waitForSelector('#mu-t');
      await p.waitForTimeout(150);
    };
    p.see = () => p.evaluate(() => $('#su-r').innerText.replace(/\n+/g, ' | '));
    p.say = async (l) => {
      await p.fill('#mu-t', l);
      await p.waitForTimeout(330);
      return p.see();
    };
    p.btns = () => p.locator('#su-r [data-sup="form"]').count();
    p.mine = () => p.evaluate(() => [...S.rec.values()].filter((r) => !r.x && String(r.id).startsWith(myUid() + '-t')).map((r) => [r.t, r.a, r.c, r.it || '', r.q || 0, r.qu || '']));
    await p.evaluate(() => closeAllSheets());
    await p.open();
    return p;
  };
  const shot = async (p, n) => {
    if (!process.env.SHOTS) return;
    for (const [w, h] of [[360, 740], [390, 844]]) {
      await p.setViewportSize({ width: w, height: h });
      await p.waitForTimeout(250);
      await p.screenshot({ path: path.join(process.env.SHOTS, n + '-' + w + '.png') });
    }
  };
  /** the form over the helper's sheet: what it holds */
  const form = (p) => p.evaluate(() => { const D = topSheet().D; return D ? { t: D.t, a: String(D.a), it: D.it, q: D.q, qu: D.qu, pt: nameOf(D.pt), br: D.br, wn: D.wn, rt: D.rt } : null; });
  const openForm = async (p, i) => {
    await p.locator('#su-r [data-sup="form"]').nth(i || 0).tap();
    await p.waitForSelector('#txb');
    await p.waitForTimeout(150);
    return form(p);
  };
  const save = async (p) => {
    await p.locator('[data-act="tx-save"]').first().tap();
    await p.waitForTimeout(900);
    if (await p.locator('#txb').count()) {
      await p.locator('[data-act="tx-save"]').first().tap(); // "press Save once more"
      await p.waitForTimeout(900);
    }
  };
  const shut = async (p) => {
    await p.evaluate(() => closeSheet());
    await p.waitForTimeout(900);
  };

  try {
    const money = (t) => (t.match(/₹\s?[\d,]+(?:\.\d+)?/g) || []).map((x) => Number(x.replace(/[₹,\s]/g, '')));
    // [the line, the rupee figures that may stand on his card: his own words, and what follows from them alone]
    const LINES = [
      ['ગઈ વખતના ભાવે રેતી 5 બ્રાસ Banas Sand', []],
      ['ગઈ વખતના ભાવે રેતી 5 બ્રાસ Banas Sand 18% GST', []],
      ['સિમેન્ટ 50 થેલી છેલ્લા ભાવે + 18% GST', []],
      ['રેતી 5 બ્રાસ Banas Sand + GST', []],
      ['રેતી 5 બ્રાસ Banas Sand 12000 + GST', [12000]],
      ['સિમેન્ટ 50 થેલી અંબુજા 19000 18% GST', [19000]],
      ['જેસીબી 3 થી 4 કલાક ચાલ્યું', []],
      ['જેસીબી 3 થી 4 કલાક 1200 લેખે', [1200, 3600, 4800]],
      ['કાળુના 10 થી 15 મજૂર', []],
      ['કાળુ 9 3', []],
      ['12 માણસ 3 બાઈ કાળુ', []],
      ['હીરા 4 કલાક કામ કર્યું', []],
      ['અંબુજા સિમેન્ટ 50 થેલી 19000 માંથી 5000 આપ્યા', [19000, 5000]],
      ['ડીઝલ 2000 500', [2000, 500, 2500]],
      ['ગયા અઠવાડિયે ડીઝલ 2000', [2000]],
      ['ડીઝલ 92 નું થયું', [92]],
      ['કાળુને 5000 ઉપાડ ના ભીખાને 3000', [5000, 3000]],
      ['GETCO ને 5000 આપ્યા', [5000]],
      ['GETCO 850000 આવ્યા 2% TDS', [850000]],
      ['GETCO 850000 આવ્યા TDS 2% 17000', [850000, 17000, 867000]],
      ['GETCO નું બિલ 5 લાખનું, 2% TDS કપાયા, 490000 આવ્યા', [500000, 490000, 10000]],
    ];
    for (const [who, perms] of [['sup', ['att', 'exp', 'mat']], ['man', ['att', 'exp', 'mat', 'upad', 'pay', 'inc', 'rep']]]) {
      const p = await phone(who, perms);
      for (const [l, may] of LINES) {
        const t = await p.say(l);
        const got = money(t);
        ok(who + ': only the figures he typed: ' + l, got.every((x) => may.includes(x)), [got, t]);
      }
      await p.say('');
    }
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
