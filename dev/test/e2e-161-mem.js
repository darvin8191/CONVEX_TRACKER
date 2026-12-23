// v1.6.1: the helper on a MEMBER's phone (manager, supervisor, a user who only fills attendance ...). Real keys from the Sheet's script.
//  - the card is always that of what stands in the box (helper's mic, paste, typing)
//  - a line with two entries: the saved one is marked, the other one stays; closed without Save, both stay
//  - the examples are of the kinds this user may enter
//  - "not understood" and "answers are the owner's" are told apart
//  - goods and quantity on the card, as in the form; no amount he did not say
//  - Transfer, deposits, capital, opening balance, loans: refused in words, never made another kind of entry
// Run: DIST=<build> node test/e2e-161-mem.js   (port 8371; SHOTS=<folder> also takes pictures)
const http = require('http');
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');
const { makeEnv } = require('./gas-mock');

const DIST = process.env.DIST ? path.resolve(process.env.DIST) : path.join(__dirname, '..', 'dist');
const PORT = Number(process.env.PORT) || 8371;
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
    // ---------- supervisor: attendance, expense, goods ----------
    const s = await phone('sup', ['att', 'exp', 'mat']);
    let t = await s.see();
    ok('supervisor: hint names expense, attendance, goods', /“ડીઝલ 2000”.*“બધા હાજર”.*“સિમેન્ટ 50 થેલી આવી”/.test(t), t);
    ok('supervisor: hint does not offer ઉપાડ', !/ઉપાડ/.test(t), t);
    await shot(s, 'sup-hint');
    t = await s.say('જાજમ ફૂંક બરડો');
    ok('supervisor: "not understood" gives his own examples', HUH.test(t) && /“ડીઝલ 2000”/.test(t) && !/ઉપાડ/.test(t), t);
    for (const l of ['ડીઝલ 2000', 'સિમેન્ટ 50 થેલી આવી']) {
      t = await s.say(l);
      ok('supervisor: the example "' + l + '" opens a form', (await s.btns()) === 1 && !/છૂટ નથી/.test(t), t);
    }
    t = await s.say('બધા હાજર');
    ok('supervisor: the example "બધા હાજર" opens the attendance page', (await s.locator('[data-sup="haj"]').count()) === 1, t);

    // the mic
    await s.say('');
    await s.tap('[data-mu="mic"]');
    await s.waitForTimeout(100);
    await s.evaluate(() => __hear('ડીઝલ 3000'));
    await s.waitForTimeout(300);
    t = await s.see();
    ok('mic into an empty box: the card is of the words heard', /₹3,000/.test(t), t);
    await s.evaluate(() => munimStop());
    await s.say('ડીઝલ 2000');
    await s.tap('[data-mu="mic"]');
    await s.waitForTimeout(100);
    await s.evaluate(() => __hear('ચા 150'));
    await s.waitForTimeout(300);
    t = await s.see();
    ok('mic after a typed line: both cards', /₹2,000/.test(t) && /₹150/.test(t), t);
    await s.evaluate(() => munimStop());
    await s.say('ડીઝલ 2000');
    await s.evaluate(() => { const b = $('#mu-t'); b.value = 'ડીઝલ 4000'; $('#su-r [data-sup="form"]').click(); });
    await s.waitForTimeout(300);
    ok('a card older than the box opens no form, the card of the box comes', (await s.locator('#txb').count()) === 0 && /₹4,000/.test(await s.see()));
    await s.open();
    await s.evaluate(() => { const b = $('#mu-t'); b.value = 'ચા 170'; b.dispatchEvent(new Event('input', { bubbles: true })); });
    await s.waitForTimeout(330);
    ok('paste or keyboard mic (an input event): the card follows', /₹170/.test(await s.see()));

    // two entries in one line
    const n0 = (await s.mine()).length;
    await s.say('ડીઝલ 2000 અને ચા 150');
    ok('two entries: two forms offered', (await s.btns()) === 2);
    await openForm(s, 0);
    await shut(s);
    ok('closed without Save: both stay, the box too', (await s.btns()) === 2 && /ડીઝલ 2000/.test(await s.inputValue('#mu-t')));
    const f1 = await openForm(s, 0);
    ok('the first form is the diesel', f1 && f1.a === '2000', f1);
    await save(s);
    t = await s.see();
    ok('first saved: marked, the second keeps its form', /નોંધાઈ ગયું/.test(t) && /₹2,000/.test(t) && /₹150/.test(t) && (await s.btns()) === 1, t);
    ok('first saved: the words stay', /ચા 150/.test(await s.inputValue('#mu-t')));
    await shot(s, 'sup-one-saved');
    await s.open();
    ok('closed and opened again: still marked, still one form', (await s.btns()) === 1 && /નોંધાઈ ગયું/.test(await s.see()));
    await s.evaluate(() => { const r = [...S.rec.values()].filter((x) => String(x.id).startsWith(myUid() + '-t') && x.a === 2000).pop(); putLocal(Object.assign({}, r, { x: true })); });
    await s.say('ડીઝલ 2000 અને ચા  150');
    ok('the saved one taken back (Undo): its form is offered again', (await s.btns()) === 2);
    await openForm(s, 0);
    await s.fill('#t-a', '2500');
    await save(s);
    t = await s.see();
    ok('changed in the form: the mark shows what was saved', /નોંધાઈ ગયું/.test(t) && /₹2,500/.test(t) && !/₹2,000/.test(t), t);
    const f2 = (await s.btns()) ? await openForm(s, 0) : null;
    ok('the second form is the tea', f2 && f2.a === '150', f2);
    if (f2) await save(s);
    t = await s.see();
    ok('both saved: the box is empty, the hint is back', (await s.inputValue('#mu-t')) === '' && /એક લીટી બોલો/.test(t), t);
    const m1 = (await s.mine()).slice(n0);
    ok('exactly two entries were stored', m1.length === 2, m1);
    await s.say('ચા 90, ચા 90');
    if ((await s.btns()) === 2) {
      await openForm(s, 0);
      await save(s);
      ok('the same thing twice: one marked, one left', (await s.btns()) === 1, await s.see());
    }
    await s.say('');

    // goods
    const sup0 = await s.mine();
    t = await s.say('અંબુજા સિમેન્ટ 50 થેલી');
    ok('goods: name, quantity, unit and party on the card', /માલ આવ્યો/.test(t) && /સિમેન્ટ/.test(t) && /50 થેલી/.test(t) && /Ambuja/.test(t), t);
    ok('goods: no amount that he did not say', !/₹/.test(t), t);
    await shot(s, 'sup-goods');
    let f = await openForm(s);
    ok('goods: the form is filled as the card says', f && f.t === 'bill' && f.it === 'cem' && Number(f.q) === 50 && f.qu === 'થેલી' && /Ambuja/.test(f.pt) && !Number(f.a), f);
    await shut(s);
    t = await s.say('ગઈ વખતના ભાવે રેતી 5 બ્રાસ Banas Sand');
    ok('goods at the last rate: quantity, no amount', /5 brass/.test(t) && !/₹/.test(t), t);
    t = await s.say('રેતી 5 બ્રાસ Banas Sand 12000');
    ok('goods with his amount: shown', /5 brass/.test(t) && /₹12,000/.test(t), t);
    t = await s.say('સિમેન્ટ 50 થેલી ભાવ 350 અંબુજા');
    ok('goods with his rate: shown as he said it', /50 થેલી × ₹350 = ₹17,500/.test(t), t);
    t = await s.say('12mm 50 સળિયા આવ્યા');
    ok('steel: size and bars on the card', /12mm 50 સળિયા/.test(t), t);
    f = await openForm(s);
    ok('steel: the bars are in the form', f && f.br && Number(f.br[12]) === 50, f);
    await shut(s);
    t = await s.say('કપચી 2 ગાડી 10 બ્રાસ Banas Sand');
    ok('goods with two quantities: both', /2 ટ્રીપ/.test(t) && /10 brass/.test(t), t);
    ok('nothing was stored by looking', JSON.stringify(await s.mine()) === JSON.stringify(sup0));

    // kinds he may not enter, on a supervisor's phone
    for (const l of ['કાળુને 500 ઉપાડ', 'અંબુજાને 15000 ચૂકવ્યા']) {
      t = await s.say(l);
      ok('supervisor refused: ' + l, /છૂટ નથી/.test(t) && (await s.btns()) === 0, t);
    }

    // ---------- manager ----------
    const m = await phone('man', ['att', 'exp', 'mat', 'upad', 'pay', 'inc', 'rep']);
    const OWN = [
      ['ટ્રાન્સફર 5000 Suresh ને', /Transfer માલિક કરે છે/],
      ['Suresh ને 5000 ટ્રાન્સફર કર્યા', /Transfer માલિક કરે છે/],
      ['transfer 5000', /Transfer માલિક કરે છે/],
      ['બેંકમાંથી 20000 ઉપાડ્યા', /Transfer માલિક કરે છે/],
      ['માલિકને 5000 પાછા આપ્યા', /Transfer માલિક કરે છે/],
      ['શેઠે 5000 આપ્યા', /Transfer માલિક કરે છે/],
      ['EMD 50000 ભરી', /ડિપોઝિટની entry માલિક કરે છે/],
      ['સિક્યોરિટી ડિપોઝિટ 25000 પાછી આવી', /ડિપોઝિટની entry માલિક કરે છે/],
      ['5000 deposit', /ડિપોઝિટની entry માલિક કરે છે/],
      ['મૂડી 100000 નાખી', /મૂડીની entry માલિક કરે છે/],
      ['opening balance 50000', /Opening balance માલિક નાખે છે/],
      ['શરૂઆતની રોકડ 20000', /Opening balance માલિક નાખે છે/],
      ['નરસિંહ દાદા પાસેથી 50000 ઉછીના લીધા', /ઉછીના અને વ્યાજની entry માલિક કરે છે/],
      ['રમેશને 5000 ઉછીના આપ્યા', /ઉછીના અને વ્યાજની entry માલિક કરે છે/],
      ['બેંક લોનનો હપ્તો 12000 ભર્યો', /ઉછીના અને વ્યાજની entry માલિક કરે છે/],
      ['Suresh ને ઉધાર 5000 આપ્યા', /ઉછીના અને વ્યાજની entry માલિક કરે છે/],
      ['વ્યાજ 5000 આપ્યું', /ઉછીના અને વ્યાજની entry માલિક કરે છે/],
    ];
    for (const [l, re] of OWN) {
      t = await m.say(l);
      ok('manager, owner’s kind refused in words: ' + l, re.test(t) && (await m.btns()) === 0, t);
      if (l === OWN[0][0]) await shot(m, 'man-transfer');
    }
    // the word that only says how it was paid
    for (const [l, k, a] of [
      ['અંબુજાને 15000 transfer કર્યા', 'pay', '15000'],
      ['ડીઝલ 2000 બેંક ટ્રાન્સફર', 'exp', '2000'],
      ['કાળુને 5000 ટ્રાન્સફર કર્યા', 'upad', '5000'],
      ['GETCO ના 500000 transfer થી આવ્યા', 'inc', '500000'],
      ['ડીઝલ 2000 ઉધાર', 'bill', '2000'],
      ['મકાન માલિકને 5000 આપ્યા', '', '5000'],
      ['મહેશ શેઠને 5000 આપ્યા', '', '5000'],
    ]) {
      t = await m.say(l);
      f = (await m.btns()) ? await openForm(m) : null;
      ok('manager, his own kind still opens: ' + l, f && f.a === a && (!k || f.t === k), [t, f]);
      if (f) await shut(m);
    }
    t = await m.say('ડીઝલ 2000 અને transfer 5000 Suresh ને');
    ok('one line, one his and one the owner’s: one form, one refusal', (await m.btns()) === 1 && /Transfer માલિક કરે છે/.test(t), t);

    // not understood, or a question
    for (const l of ['માપ બિલ 1200 sqft ભાવ 18 ભીખાભાઈ', 'માપ બિલ 1200 sqft ભાવ 18 મનુભાઈ']) {
      t = await m.say(l);
      const n = await m.btns();
      if (n) f = await openForm(m), await shut(m);
      ok('manager: "' + l + '": ' + (n ? 'its own form' : 'not understood, with the hint'), n ? f.t === 'mapa' && Number(f.q) === 1200 : HUH.test(t) && /“ડીઝલ 2000”/.test(t) && !ANSW.test(t), t);
      if (l.endsWith('ભીખાભાઈ')) await shot(m, 'man-mapa');
    }
    for (const l of ['કાળુના કેટલા બાકી?', 'રોકડ કેટલી છે?', 'કોના કેટલા બાકી?', 'Darvin પાસે કેટલા છે?', 'GETCO પાસેથી કેટલા આવ્યા?', 'cash kitna hai', 'યાદી', 'આજની તપાસ', 'tender register', '25 તારીખનો હિસાબ']) {
      t = await m.say(l);
      ok('a question or a list: the owner’s, no figure: ' + l, ANSW.test(t) && !/₹|\d/.test(t), t);
    }

    // ---------- attendance only ----------
    const h = await phone('haj', ['att']);
    t = await h.see();
    ok('attendance only: hint is of attendance alone', /“બધા હાજર”/.test(t) && !/ડીઝલ|ઉપાડ|સિમેન્ટ|ફોર્મ/.test(t), t);
    t = await h.say('બધા હાજર');
    ok('attendance only: his example works', (await h.locator('[data-sup="haj"]').count()) === 1, t);
    t = await h.say('ડીઝલ 2000');
    ok('attendance only: an expense is refused', /છૂટ નથી/.test(t) && (await h.btns()) === 0, t);

    // ---------- ઉપાડ only ----------
    const u = await phone('up', ['upad']);
    t = await u.see();
    ok('ઉપાડ only: the example is an ઉપાડ', /ઉપાડ/.test(t) && !/ડીઝલ|હાજર|સિમેન્ટ/.test(t), t);
    t = await u.say('ગોવિંદને 500 ઉપાડ');
    ok('ઉપાડ only: it opens a form', (await u.btns()) === 1, t);
    t = await u.say('બધા હાજર');
    ok('ઉપાડ only: attendance is refused', /છૂટ નથી/.test(t) && (await u.locator('[data-sup="haj"]').count()) === 0, t);

    // ---------- a user to whom the owner gave the loans ----------
    const n = await phone('loan', ['exp', 'loan']);
    t = await n.say('રમેશ પાસેથી 5000 ઉછીના લીધા');
    f = (await n.btns()) ? await openForm(n) : null;
    ok('with the right for loans: the loan form, not a refusal', f && f.t === 'lin' && f.a === '5000', [t, f]);
    if (f) await shut(n);
    t = await n.say('ટ્રાન્સફર 5000 Suresh ને');
    ok('with the right for loans: a Transfer is still the owner’s', /Transfer માલિક કરે છે/.test(t) && (await n.btns()) === 0, t);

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
