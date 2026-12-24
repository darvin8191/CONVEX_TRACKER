// v1.6.2: a "⚠" question on a MEMBER's phone (manager, supervisor) is answered on the card, and a guess never reaches the app's form.
//  - buttons show only figures he said himself; an unanswered field opens empty; no form while it is not sure what (or whether) the entry is
//  - TDS: the words name what is on his form; money he got, income, another one's pocket: refused in words that are true
//  - a sweep of many lines on four sets of rights: no rupee figure but his own on the card, on a button or in the form; nothing stored
// Run: DIST=<build> node test/e2e-162-memq.js   (port 8421; SHOTS=<folder> also takes pictures)
const http = require('http');
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');
const { makeEnv } = require('./gas-mock');

const DIST = process.env.DIST ? path.resolve(process.env.DIST) : path.join(__dirname, '..', 'dist');
const PORT = Number(process.env.PORT) || 8421;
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
      if (!(await p.locator('#mu-t').count())) await p.open(); // an older build stored it and closed
      await p.fill('#mu-t', l);
      await p.waitForTimeout(100);
      await p.waitForFunction((l) => SUP.drawn === l.trim(), l);
      await p.waitForTimeout(60);
      return p.see();
    };
    p.btns = () => p.locator('#su-r [data-sup="form"]').count();
    p.mine = () => p.evaluate(() => [...S.rec.values()].filter((r) => !r.x && String(r.id).startsWith(myUid() + '-t')).map((r) => [r.t, r.a, r.c, r.it || '', r.q || 0, r.qu || '']));
    await p.evaluate(() => closeAllSheets());
    await p.open();
    return p;
  };
  const chip = async (p, re, k) => {
    const b = p.locator('#su-r [data-sup="ask"]').filter({ hasText: re }).nth(k || 0);
    if (!(await b.count())) return '';
    await b.tap();
    await p.waitForTimeout(150);
    return p.see();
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
  const form = (p) => p.evaluate(() => { const D = topSheet().D; return D ? { t: D.t, a: String(D.a), it: D.it, q: D.q, qu: D.qu, pt: nameOf(D.pt), br: D.br, wn: D.wn, rt: D.rt, d: D.d, gs: D.gs, dd: D.dd, rel: D.rel, n: D.n, who: nameOf(D.g || D.l), box: !!$('[data-ded="tds"]', topSheet()) } : null; });
  const openForm = async (p, i) => {
    if ((await p.btns()) <= (i || 0)) return {};
    await p.locator('#su-r [data-sup="form"]').nth(i || 0).tap();
    await p.waitForSelector('#txb');
    await p.waitForTimeout(150);
    return form(p);
  };
  const press = async (p) => (await p.locator('#txb').count()) && p.locator('[data-act="tx-save"]').first().tap();
  const save = async (p) => {
    await press(p);
    await p.waitForTimeout(900);
    if (await p.locator('#txb').count()) {
      await p.locator('[data-act="tx-save"]').first().tap(); // "press Save once more"
      await p.waitForTimeout(900);
    }
  };
  const shut = async (p) => {
    if (!(await p.locator('#txb').count())) return;
    await p.evaluate(() => closeSheet());
    await p.waitForTimeout(900);
  };

  try {
    const money = (t) => (String(t).match(/₹\s?[\d,]+(?:\.\d+)?/g) || []).map((x) => Number(x.replace(/[₹,\s]/g, '')));
    const nums = (l) => (l.replace(/(\d),(?=\d)/g, '$1').match(/\d+(?:\.\d+)?/g) || []).map(Number);
    const N = todayN();
    function todayN() {
      return new Date(Date.now() + 5.5 * 36e5).toISOString().slice(0, 10);
    }
    let t, f;
    const s = await phone('sup', ['att', 'exp', 'mat']);
    const m = await phone('man', ['att', 'exp', 'mat', 'upad', 'pay', 'inc', 'rep']);
    const noInc = await phone('up', ['att', 'exp', 'mat', 'upad', 'pay']);
    const ln = await phone('loan', ['att', 'exp', 'mat', 'upad', 'pay', 'inc', 'rep', 'loan']);

    // ---------- 1. the question is answered on the card; the form gets the answer, or nothing ----------
    const n0 = (await s.mine()).length;
    t = await s.say('ડીઝલ 2000 500');
    const btn = await s.locator('#su-r [data-sup="ask"]').allInnerTexts();
    ok('two figures: buttons of his own figures, no sum', btn.length === 2 && /₹2,000/.test(btn[0]) && /₹500/.test(btn[1]) && !/2,500/.test(t), [btn, t]);
    await shot(s, 'two');
    f = await openForm(s);
    ok('two figures, no answer: the amount is empty in the form', f && f.a === '' && f.t === 'exp', f);
    await press(s);
    await s.waitForTimeout(500);
    ok('… and one Save stores nothing', (await s.locator('#txb').count()) === 1 && (await s.mine()).length === n0);
    await shut(s);
    t = await s.say('ડીઝલ 2000 500');
    if (btn.length) {
      t = await chip(s, '2,000');
      ok('answered: his amount on the card, no ⚠ left', /₹2,000 · ડીઝલ/.test(t) && !/⚠/.test(t), t);
      await shot(s, 'two-answered');
      t = await chip(s, '500');
      ok('he changes his mind: the other amount', /₹500 · ડીઝલ/.test(t), t);
      t = await chip(s, '500');
      ok('the same button again: asked again', /⚠/.test(t), t);
      await chip(s, '2,000');
      f = await openForm(s);
      ok('the form gets his answer', f.a === '2000', f);
      await save(s);
      ok('saved once, what he chose', (await s.mine()).length === n0 + 1 && (await s.mine()).pop()[1] === 2000, await s.mine());
      ok('the box is empty after it', (await s.inputValue('#mu-t')) === '');
      t = await s.say('ડીઝલ 2000 500');
      ok('the same line again: asked anew', /⚠/.test(t), t);
    }
    for (const [l, day] of [['ગયા અઠવાડિયે ડીઝલ 2000', 1], ['31 નવેમ્બરે ડીઝલ 2000', 0]]) {
      t = await s.say(l);
      f = await openForm(s);
      ok('day not sure: empty in the form: ' + l, f && f.d === '' && f.a === '2000', f);
      await press(s);
      await s.waitForTimeout(400);
      ok('… and Save asks for it', (await s.locator('#txb').count()) === 1 && /તારીખ/.test(await s.evaluate(() => ($('#t-err') || {}).textContent || '')));
      await shut(s);
      if (await s.locator('#su-r [data-sup="ask"]').count()) {
        if (day) await shot(s, 'day');
        await chip(s, /\d/);
        f = await openForm(s);
        ok('day chosen: in the form: ' + l, /^\d{4}-\d\d-\d\d$/.test(f.d) && f.d < N, f);
        await shut(s);
      } else ok('day: buttons: ' + l, false, t);
    }
    // GST
    t = await s.say('સિમેન્ટ 50 થેલી અંબુજા 19000 18% GST');
    ok('GST: no amount worked out', money(t).every((x) => x === 19000) && (await s.locator('#su-r [data-sup="ask"]').count()) === 2, t);
    f = await openForm(s);
    ok('GST open: amount empty, his words in the note', f.a === '' && /19,000 \+ GST/.test(f.n), f);
    await shut(s);
    if (await s.locator('#su-r [data-sup="ask"]').count()) {
      await shot(s, 'gst');
      await chip(s, 'હા');
      f = await openForm(s);
      ok('GST is in it: his amount', f.a === '19000', f);
      await shut(s);
      t = await chip(s, 'ના');
      f = await openForm(s);
      ok('GST is extra: empty, noted once', f.a === '' && ((f.n || '').match(/GST/g) || []).length === 1, [t, f]);
      await shut(s);
    }
    t = await s.say('રેતી 5 બ્રાસ Banas Sand 45600 + 18% GST');
    f = await openForm(s);
    ok('GST worked out by the reader: not on the card, not in the form', !/53,808/.test(t) && f.a === '' && /45600/.test(f.n), [t, f]);
    await shut(s);
    t = await s.say('જેસીબી 3 થી 4 કલાક 1200 લેખે');
    f = await openForm(s);
    ok('hours not sure: no amount worked out', !/₹/.test(t) && f.a === '' && /3 થી 4 કલાક/.test(f.n), [t, f]);
    await shut(s);
    // is it an entry at all?
    t = await s.say('ડીઝલ 92 નું થયું');
    ok('is it an entry at all: no form before the answer', (await s.btns()) === 0 && (await s.locator('#su-r [data-sup="ask"]').count()) === 2, t);
    if (await s.locator('#su-r [data-sup="ask"]').count()) {
      await shot(s, 'stop');
      t = await chip(s, 'ના');
      ok('no: nothing to enter', /નોંધવાનું નથી/.test(t) && (await s.btns()) === 0, t);
      await chip(s, 'હા');
      ok('yes: the form', (await openForm(s)).a === '92');
      await shut(s);
    }
    // manager: client, lender, gang, two men
    t = await m.say('GETCO ને 5000 આપ્યા');
    ok('manager: paid to a client: asked first', (await m.btns()) === 0, t);
    if (await m.locator('#su-r [data-sup="ask"]').count()) {
      await chip(m, 'પાસેથી');
      f = await openForm(m);
      ok('… it came from him: income', f.t === 'inc' && f.a === '5000', f);
      await shut(m);
    }
    t = await m.say('કાળુની ગેંગમાં બધાને 500');
    f = (await m.btns()) ? await openForm(m) : null;
    ok('so much to each: no total from the attendance book', !/8,000|16/.test(t) && f && f.a === '' && !/\d+ ×/.test(f.n), [t, f]);
    if (f) await shut(m);
    t = await m.say('કાળુને અને ભીખાને 5000 3000');
    if (await m.locator('#su-r [data-sup="ask"]').count()) {
      await chip(m, '5,000', 0);
      await chip(m, '3,000', 1);
      f = await openForm(m, 0);
      await shut(m);
      const g = await openForm(m, 1);
      ok('two men: each his own answer', f.a === '5000' && g.a === '3000' && f.who !== g.who, [f, g]);
      await shut(m);
    } else ok('two men: buttons', false, t);
    t = await ln.say('અંબુજાને 5000 ઉછીના આપ્યા');
    if (/યાદીમાં નથી/.test(t)) {
      f = await openForm(ln);
      ok('lender not sure: no name in the form', f.pt === '' || !f.pt, f);
      await shut(ln);
      await chip(ln, 'હા');
      f = await openForm(ln);
      ok('lender confirmed: his name in the form', /Ambuja/.test(f.pt), f);
      await shut(ln);
    } else ok('lender not in the list: asked', false, t);

    // ---------- 2. TDS ----------
    t = await m.say('GETCO 850000 આવ્યા 2% TDS');
    ok('TDS: says where it is on his form', !/નીચે “TDS ₹”/.test(t) && /ફોર્મમાં “કપાત ₹”/.test(t), t);
    await shot(m, 'tds');
    f = await openForm(m);
    ok('TDS: and the box stands open there', f.box && f.a === '850000', f);
    await shut(m);
    t = await m.say('GETCO નું બિલ 500000 નું, 2% TDS કપાયા, 490000 આવ્યા');
    ok('TDS: no rupees worked out on a button', !/10,000/.test(t) && !/10,000/.test((await m.locator('#su-r button').allInnerTexts()).join()), t);
    t = await m.say('GETCO 850000 આવ્યા TDS 2% 17000');
    f = await openForm(m);
    ok('a cut he told goes into its box', String((f.dd || {}).tds) === '17000', f);
    await shut(m);
    await m.say('રીટેન્શન 50000 પાછી આવી');
    f = await openForm(m);
    ok('retention that came back is marked so in the form', f.rel === true, f);
    await shut(m);

    // ---------- 3, 4. money that came in ----------
    for (const p of [s, noInc])
      for (const l of ['2000 રોકડા મળ્યા', 'માલિક પાસેથી 5000 મળ્યા', 'Darvin પાસેથી 5000 મળ્યા', 'મને 5000 આપ્યા']) {
        t = await p.say(l);
        ok(p.who + ': money he got: the button in the app is named: ' + l, /✔ હા, મળ્યા/.test(t) && !/ઉછીના/.test(t) && (await p.btns()) === 0, t);
      }
    await s.say('2000 રોકડા મળ્યા');
    await shot(s, 'got');
    for (const p of [s, noInc])
      for (const l of ['GETCO 850000 આવ્યા', 'KPTL 850000 આવ્યા', 'GETCO ના 500000 transfer થી આવ્યા', 'GETCO 850000 આવ્યા 2% TDS']) {
        t = await p.say(l);
        ok(p.who + ': income is the owner’s, no form: ' + l, /માલિક (?:કરે|નોંધે) છે/.test(t) && !/ખર્ચ \|/.test(t) && (await p.btns()) === 0, t);
      }
    await s.say('GETCO 850000 આવ્યા');
    await shot(s, 'inc');
    t = await m.say('GETCO 850000 આવ્યા');
    f = await openForm(m);
    ok('manager with the right: income', f.t === 'inc' && f.a === '850000' && /GETCO/.test(f.pt), f);
    await shut(m);
    t = await m.say('KPTL 850000 આવ્યા');
    ok('manager, a name in no list: asked, no expense', (await m.btns()) === 0 && /ખર્ચ થયો કે પૈસા આવ્યા/.test(t), t);
    if (await m.locator('#su-r [data-sup="ask"]').count()) {
      await chip(m, 'આવક');
      f = await openForm(m);
      ok('… income, and no client put in by guess', f.t === 'inc' && !f.pt && f.a === '850000', f);
      await shut(m);
    }
    t = await m.say('2000 રોકડા મળ્યા');
    ok('manager: what for is asked; no loan is offered to him', /માલિકે આપ્યા/.test(t) && /આવક/.test(t) && !/ઉછીના/.test(t) && (await m.btns()) === 0, t);
    if (await m.locator('#su-r [data-sup="ask"]').count()) {
      await shot(m, 'money');
      t = await chip(m, 'માલિકે આપ્યા');
      ok('… from the owner: the button in the app is named', /✔ હા, મળ્યા/.test(t) && (await m.btns()) === 0, t);
      t = await chip(m, 'બીજું');
      ok('… something else: told to the owner', /માલિક કરે છે\. તેમને કહો/.test(t) && (await m.btns()) === 0, t);
      await chip(m, 'આવક');
      ok('… income after all', (await openForm(m)).t === 'inc');
      await shut(m);
    }
    t = await ln.say('2000 રોકડા મળ્યા');
    ok('with the right for loans: the loan is among the answers', /ઉછીના લીધા/.test(t) && (await ln.btns()) === 0, t);
    t = await s.say('Darvin ના ખાતામાંથી ડીઝલ 2000');
    ok('from another one’s pocket: not written to his own', (await s.btns()) === 0 && /તમારા ખાતામાંથી ગણાય/.test(t), t);
    t = await s.say('મારા ખાતામાંથી ડીઝલ 2000');
    ok('from his own pocket: a form', (await s.btns()) === 1, t);

    // ---------- 5. a question ----------
    for (const l of ['આજે વરસાદ આવશે?', 'આજે વરસાદ આવશે', 'વરસાદના કેટલા દિવસ?']) {
      t = await s.say(l);
      ok('a question: the usual line, no answer: ' + l, ANSW.test(t) && !/\d/.test(t), t);
    }

    // ---------- 6. every line on every phone: no figure but his own, on the card, on a button or in the form ----------
    const LINES = [
      "કાળુના કેટલા બાકી?",
      "રોકડ કેટલી છે?",
      "કોના કેટલા બાકી?",
      "અંબુજાના કેટલા બાકી?",
      "આ મહિને ખર્ચ કેટલો?",
      "Darvin પાસે કેટલા છે?",
      "GETCO પાસેથી કેટલા આવ્યા?",
      "નરસિંહ દાદાના કેટલા બાકી?",
      "છેલ્લી એન્ટ્રી કઈ?",
      "સિમેન્ટનો છેલ્લો ભાવ?",
      "Jaga નો ભાવ કેટલો?",
      "Jaga ની હાજરી કેટલી?",
      "કોની હાજરી ભરવાની બાકી છે?",
      "આજે શું માલ આવ્યો?",
      "પૈસાનો અંદાજ",
      "cash kitna hai",
      "how much is due to kalu",
      "કુલ કેટલા પૈસા છે?",
      "ગયા મહિને કેટલું વ્યાજ આપ્યું?",
      "tender ketla taka niche",
      "આજની તપાસ",
      "આજનો હિસાબ પૂરો કરીએ",
      "ટેન્ડરની ગણતરી",
      "tender register",
      "RA bill banav",
      "GST invoice",
      "CA ની file",
      "Bank મેળ",
      "પત્ર લખો",
      "તારીખો",
      "Photo વાંચો",
      "Camera તપાસ",
      "યાદી",
      "શીખેલા શબ્દો",
      "25 તારીખે વીમો ભરવાનું યાદ અપાવજે",
      "નવો મજૂર ઉમેરો: રાજુ",
      "છેલ્લી entry કાઢી નાખો",
      "દર શનિવારે કાળુની ગેંગની ખર્ચી હોય છે",
      "વાત કરો",
      "મુનિમજીની નજરે",
      "AI ની મદદ",
      "app બંધ હોય ત્યારે",
      "BOQ",
      "વપરાશ",
      "ડીઝલ 2000",
      "કાળુને 500 ઉપાડ",
      "અંબુજાને 15000 ચૂકવ્યા",
      "નરસિંહ દાદા પાસેથી 50000 ઉછીના લીધા",
      "નરસિંહ દાદાને વ્યાજના 5000 આપ્યા",
      "GETCO RA 4 ના 500000 બેંકમાં આવ્યા",
      "Banas Sand નું બિલ 45600 આવ્યું",
      "મનુભાઈની ગેંગ બધા હાજર",
      "અંબુજા સિમેન્ટ 50 થેલી",
      "કાળુનો પૂરો હિસાબ ચૂકવ્યો",
      "અંબુજાના બધા બાકી ચૂકવ્યા",
      "Darvin ને 5000 આપ્યા",
      "બેંકમાંથી 20000 ઉપાડ્યા",
      "Ravji ને 500 ઉપાડ",
      "GETCO માં 50000 SD ભરી",
      "ગઈ વખતના ભાવે રેતી 5 બ્રાસ Banas Sand",
      "સિમેન્ટ 50 થેલી છેલ્લા ભાવે",
      "Rs.5,000.00 debited from A/c XX1234 on 20-12-26 to VPA hira@okaxis UPI Ref 1234. Avl Bal Rs.1,20,000.00",
      "ડીઝલ 2000 500",
      "ડીઝલ 12 500",
      "કાળુને 5000 5000",
      "ડીઝલ 20 2000",
      "કાળુને અને ભીખાને 5000 3000",
      "કાળુની ગેંગમાં બધાને 500",
      "ગોવિંદની ગેંગને 5000 આપ્યા",
      "બધાને 500 આપ્યા",
      "રેતી 5 બ્રાસ Banas Sand 12000 + GST",
      "રેતી 5 બ્રાસ Banas Sand 45600 + 18% GST",
      "સિમેન્ટ 50 થેલી અંબુજા 19000 18% GST",
      "સિમેન્ટ 50 થેલી અંબુજા 19000 GST",
      "જેસીબી 3 થી 4 કલાક 1200 લેખે",
      "રેતી 2 થી 3 ગાડી Banas Sand",
      "GETCO 850000 આવ્યા 2% TDS",
      "GETCO નું બિલ 500000 નું, TDS 10000 કપાયા",
      "GETCO નું બિલ 500000 નું, 2% TDS કપાયા, 490000 આવ્યા",
      "GETCO 850000 આવ્યા TDS 2% 17000",
      "GETCO ને 5000 આપ્યા",
      "KPTL 850000 આવ્યા",
      "850000 આવ્યા",
      "2000 રોકડા મળ્યા",
      "માલિક પાસેથી 5000 મળ્યા",
      "Darvin પાસેથી 5000 મળ્યા",
      "Darvin એ 5000 આપ્યા",
      "મને 5000 આપ્યા",
      "ભાડાના 5000 આવ્યા",
      "Darvin ના ખાતામાંથી ડીઝલ 2000",
      "મારા ખાતામાંથી ડીઝલ 2000",
      "ડીઝલ 92 નું થયું",
      "ડીઝલ 5",
      "કાળુને 5000 ઉપાડ ના ભીખાને 3000",
      "અંબુજા સિમેન્ટ 50 થેલી 19000 માંથી 5000 આપ્યા",
      "ગયા અઠવાડિયે ડીઝલ 2000",
      "31 નવેમ્બરે ડીઝલ 2000",
      "રીટેન્શન 50000 પાછી આવી",
      "નરસિંહ દાદાને 5000 પાછા આપ્યા",
      "નરસિંહ દાદા પાસેથી 5000 પાછા આવ્યા",
      "Banas Sand ને 5000 આપ્યા",
      "અંબુજાને 5000 ઉછીના આપ્યા",
      "માપ બિલ 1200 sqft ભીખાભાઈ",
      "માપ બિલ 1200 sqft ભાવ 18 ભીખાભાઈ",
      "સિમેન્ટ 200",
      "રેતી 5 બ્રાસ 2400 લેખે Banas Sand",
      "રાજુને 700 આપ્યા",
      "વિપુલ 1500",
      "ડીઝલ 2000 અડધા રોકડા અડધા UPI",
      "GST ભર્યો 5400",
      "આજે વરસાદ આવશે?",
      "આજે વરસાદ આવશે",
      "સળિયા 2 ટન Banas Sand 110000",
      "જમવાના 500 આપવાના છે",
      "સિમેન્ટ 50 થેલી મંગાવી",
      "Rs 5000 debited",
      "નાસ્તો 250, પાણી 60, ડીઝલ 3000"
];
    const sweep = async (p) => {
      let t, f; // four phones at a time
      const at0 = JSON.stringify([await p.mine(), await p.evaluate(() => [S.meta.mua || 0, S.meta.muc || 0])]);
      const bad = [];
      for (const l of LINES) {
        t = await p.say(l);
        const his = nums(l),
          mine = (x) => his.includes(x) || his.some((a, i) => his.some((b, j) => i < j && Math.abs(a * b - x) < 1));
        const b = (await p.locator('#su-r button').allInnerTexts()).join(' ');
        if (money(b).some((x) => !his.includes(x) && !his.map(String).join('').includes(String(x)))) bad.push([l, 'button', b]);
        if (!money(t).every((x) => mine(x) || his.map(String).join('').includes(String(x)))) bad.push([l, 'card', t]);
        for (let i = 0, n = await p.btns(); i < n; i++) {
          f = await openForm(p, i);
          const v = [f.a, f.gs, f.rt, ...Object.values(f.dd || {})].map(Number).filter(Boolean);
          if (!v.every(mine)) bad.push([l, 'form', f]);
          if (/⚠/.test(t) && n === 1 && (t.match(/ફોર્મ ખોલો|છૂટ નથી|પહેલાં જવાબ આપો/g) || []).length === 1 && f.a && f.d && f.t !== 'inc' && f.t !== 'lin' && f.t !== 'lout' && !/રેતી|entry પહેલેથી/.test(t)) bad.push([l, 'a guess in the form', f]);
          await p.evaluate(() => closeSheet());
          await p.waitForTimeout(420);
        }
      }
      ok(p.who + ': ' + LINES.length + ' lines: only his own figures', bad.length === 0, bad);
      ok(p.who + ': nothing stored, nothing learned by looking', at0 === JSON.stringify([await p.mine(), await p.evaluate(() => [S.meta.mua || 0, S.meta.muc || 0])]));
    };
    await Promise.all([s, m, noInc, ln].map(sweep));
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
