// v1.6.2: the helper's voice. A played speechSynthesis stands in the page before it loads: it keeps what was spoken, drops a line that
// comes right after a cancel (as Android does), and never ends a line that would take longer than 15 seconds (as Chrome does).
// Run: DIST=<build> node test/e2e-162-voice.js [folder for pictures]   (port 8431)
const http = require('http');
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');
const DIST = process.env.DIST ? path.resolve(process.env.DIST) : path.join(__dirname, '..', 'dist');
const PORT = Number(process.env.PORT) || 8431;
const SHOT = process.argv[2] || '';
const SEED = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'munim', 'tests', 'seed.json'), 'utf8'));
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.json': 'application/json', '.png': 'image/png', '.txt': 'text/plain', '.woff2': 'font/woff2' };
let pass = 0,
  fail = 0;
const ok = (name, cond, extra) => {
  cond ? pass++ : fail++;
  if (!cond || process.env.V) console.log((cond ? '  ok    ' : '  FAIL  ') + name + (cond || extra === undefined ? '' : ' — ' + String(JSON.stringify(extra)).slice(0, 600)));
};
const V = (name, lang, localService) => ({ name, lang, localService, voiceURI: name });
const GU = V('Gujarati India', 'gu_IN', true),
  DH = V('Microsoft Dhwani Online (Natural) - Gujarati (India)', 'gu-IN', false),
  NI = V('Microsoft Niranjan Online (Natural) - Gujarati (India)', 'gu-IN', false),
  HI = V('Google हिन्दी', 'hi-IN', false),
  EN = V('Google US English', 'en-US', false);
const FAKE = (o) => {
  if (!localStorage.getItem('mj3')) localStorage.setItem('mj3', JSON.stringify({ set: { wel: 'off' } }));
  const W = (window.__w = { said: [], cancels: [], idle: 0, dropped: 0, dur: 30, voices: o.late ? [] : o.voices, cur: null, at: 0, ls: new Set() });
  window.SpeechRecognition = window.webkitSpeechRecognition = undefined;
  window.SpeechSynthesisUtterance = class {
    constructor(t) {
      this.text = t;
    }
  };
  const SS = {
    getVoices: () => W.voices,
    get speaking() {
      return !!W.cur;
    },
    pending: false,
    addEventListener: (k, f) => W.ls.add(f),
    removeEventListener: (k, f) => W.ls.delete(f),
    cancel() {
      if (!W.cur) W.idle++;
      W.at = Date.now();
      W.cancels.push(W.at);
      const c = W.cur;
      W.cur = null;
      if (c) {
        clearTimeout(c.tm);
        if (!W.mute) setTimeout(() => (W.endOnCancel ? c.u.onend && c.u.onend({}) : c.u.onerror && c.u.onerror({ error: 'interrupted' })), 0);
      }
    },
    speak(u) {
      const now = Date.now();
      if (now - W.at < 120) return void W.dropped++;
      W.said.push({ t: u.text, lang: u.lang, v: u.voice && u.voice.name, r: u.rate, p: u.pitch, vo: u.volume, at: now, over: !!W.cur });
      const c = (W.cur = { u });
      setTimeout(() => u.onstart && u.onstart({}), 0);
      if ((u.text.length * 85) / (u.rate || 1) > 15000) return; // cut off, and its end is never told
      c.tm = setTimeout(() => {
        if (W.cur === c) W.cur = null;
        u.onend && u.onend({});
      }, W.dur);
    },
  };
  Object.defineProperty(window, 'speechSynthesis', { configurable: true, value: SS });
  if (o.late) setTimeout(() => ((W.voices = o.voices), [...W.ls].forEach((f) => f({}))), o.late);
  if (o.claude) window.claude = { use: (k) => Promise.resolve(k === 'tts' ? { speak: (t, x) => (W.said.push({ t, x }), new Promise((r) => setTimeout(r, 20))), stop: () => Promise.resolve() } : null) };
};
const AND = 'Mozilla/5.0 (Linux; Android 14; SM-A546E) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Mobile Safari/537.36';

(async () => {
  const srv = http.createServer((req, res) => {
    let p = decodeURIComponent(req.url.split('?')[0]);
    if (p.endsWith('/')) p += 'index.html';
    const f = path.join(DIST, p);
    if (!f.startsWith(DIST) || !fs.existsSync(f)) return res.writeHead(404).end('no');
    res.writeHead(200, { 'Content-Type': MIME[path.extname(f)] || 'application/octet-stream', 'Cache-Control': 'no-store' }).end(fs.readFileSync(f));
  });
  await new Promise((r) => srv.listen(PORT, '127.0.0.1', r));
  const browser = await chromium.launch(),
    errors = [];
  const open = async (o, meta) => {
    const desk = o.desk;
    const ctx = await browser.newContext(Object.assign({ viewport: { width: 390, height: 844 }, timezoneId: 'Asia/Kolkata', locale: 'en-IN', serviceWorkers: 'block' }, desk ? {} : { isMobile: true, hasTouch: true, userAgent: AND }));
    await ctx.route((u) => /^https?:$/.test(u.protocol) && u.hostname !== '127.0.0.1', (r) => r.abort());
    await ctx.addInitScript(FAKE, o);
    const pg = await ctx.newPage();
    pg.on('pageerror', (e) => errors.push(String(e).slice(0, 300)));
    await pg.goto('http://127.0.0.1:' + PORT + '/index.html');
    await pg.waitForFunction("typeof S!=='undefined'&&S.loaded");
    await pg.evaluate(
      ([recs, m]) => {
        mjwEnd();
        for (const r of recs) putLocal(r, { silent: true });
        if (m) S.meta.mutalk = m;
      },
      [SEED, meta || null],
    );
    pg.ev = async (f, a) => {
      try {
        return await pg.evaluate(f, a);
      } catch (e) {
        return { err: String(e).slice(0, 200) };
      }
    };
    pg.said = (reset) => pg.ev((r) => { const s = __w.said.slice(); if (r) __w.said = []; return s; }, !!reset);
    pg.body = () => pg.ev(() => (topSheet() ? topSheet().querySelector('.sh-b').innerText : ''));
    pg.hit = async (sel) => {
      try {
        await pg.locator('#sheets .ov:last-child ' + sel).first().click({ timeout: 1500 });
        return true;
      } catch (e) {
        return false;
      }
    };
    pg.cfg = () => pg.ev(() => JSON.parse(JSON.stringify(S.meta.mutalk || {})));
    pg.speak = (t) => pg.ev((x) => tkSpeak(x), t);
    pg.rest = () => pg.waitForFunction('!tkBusy()', null, { timeout: 20000 }).catch(() => {});
    pg.say = async (t) => {
      await pg.said(true);
      await pg.fill('#tk-i', t).catch(() => {});
      await pg.locator('#tk-g').click({ timeout: 1500 }).catch(() => {});
      await pg.waitForTimeout(80);
      await pg.rest();
      const s = await pg.said();
      return { said: Array.isArray(s) ? s.map((x) => x.t).join(' ') : '', shown: await pg.ev(() => TK.lastSay && TK.lastSay.t), v: await pg.ev(() => chatVoice(TK.lastSay.t)) };
    };
    pg.talk = async () => {
      await pg.ev(() => (closeAllSheets(), void sheetMunim('')));
      await pg.waitForTimeout(500);
      await pg.locator('#tk-b').click({ timeout: 2000 }).catch(() => {});
      await pg.rest();
    };
    return pg;
  };

  // 1. a device that has only the old settings behaves as in 1.6.1
  for (const [rate, r] of [['s', 0.8], ['n', 1], ['f', 1.25]]) {
    const pg = await open({ voices: [EN, HI, GU] }, { say: 1, loop: 1, rate, hint: 0 });
    const a = await pg.speak('નમસ્તે.'),
      s = (await pg.said())[0] || {};
    ok('old settings, rate ' + rate, a.said === true && a.why === '' && s.t === 'નમસ્તે.' && s.lang === 'gu-IN' && s.v === GU.name && s.r === r && (s.p === undefined || s.p === 1) && (s.vo === undefined || s.vo === 1), [a, s]);
    if (rate === 'n') {
      ok('old settings are kept in the same shape', JSON.stringify(await pg.ev(() => tkCfg())) === '{"say":1,"loop":1,"rate":"n","hint":0}', await pg.cfg());
      ok('an amount is spoken in words', (await pg.ev(() => chatVoice('કુલ ₹2,500 બાકી'))) === 'કુલ બે હજાર પાંચસો રૂપિયા બાકી');
      await pg.talk();
      for (const [t, k] of [['રોકડ કેટલી છે?', 'an answer'], ['ડીઝલ 2000', 'a card'], ['ઘનશ્યામ અબકડ', 'not understood'], ['નમસ્તે', 'a greeting'], ['આજે શું છે', 'today'], ['ના', 'no']]) {
        const x = await pg.say(t);
        ok('everything is spoken, as today: ' + k, !!x.said && x.said === x.v, x);
      }
      await pg.say('ધીમે');
      ok('“ધીમે” steps the old way', (await pg.cfg()).rate === 's' && !('rt' in (await pg.cfg())), await pg.cfg());
    }
    await pg.context().close();
  }

  // 2. the engine
  {
    const pg = await open({ voices: [EN, GU] });
    const LONG = 'આજે ભીખાભાઈની ગેંગના બાર માણસ આવ્યા અને પાયાનું કામ પૂરું થયું. ડીઝલના બે હજાર પાંચસો રૂપિયા રોકડા આપ્યા છે, અને સિમેન્ટની પચાસ થેલી આવી. કપચીની બે ગાડી કાલે આવશે એમ પાર્ટીએ કહ્યું છે? મનુભાઈને પાંચ હજાર રૂપિયા આપવાના બાકી છે. બરાબર હોય તો Save દબાવો.';
    let a = await pg.speak(LONG),
      s = await pg.said(true);
    ok('a long line is spoken to its end', a.said === true && a.why === '', a);
    ok('in pieces, one after the other, nothing lost', s.length > 1 && !s.some((x) => x.over) && s.map((x) => x.t).join(' ') === LONG, s.map((x) => x.t));
    ok('each piece ends with its sentence', s.length > 1 && s.every((x) => /[.?]$/.test(x.t)) && s.every((x) => x.lang === 'gu-IN'), s.map((x) => x.t));
    const one = 'અને '.repeat(120).trim();
    const bits = await pg.ev((t) => tkBits(t, 0.7), one);
    ok('a sentence without a stop is cut between words', Array.isArray(bits) && bits.length > 3 && bits.join(' ') === one && bits.every((x) => x.length <= 90), bits);
    ok('nothing is cancelled while nothing is spoken', (await pg.ev(() => (tkQuiet(), tkCut(), __w.idle))) === 0);
    // quiet in the middle
    for (const how of ['error', 'end', 'none']) {
      const r = await pg.ev(
        async ([t, h]) => {
          Object.assign(__w, { dur: 300, said: [], endOnCancel: h === 'end', mute: h === 'none' });
          const p = tkSpeak(t);
          await new Promise((f) => setTimeout(f, 400));
          const n = __w.said.length,
            t0 = performance.now();
          tkQuiet();
          const a = await p,
            ms = performance.now() - t0;
          await new Promise((f) => setTimeout(f, 700));
          return { a, ms, n, m: __w.said.length, sp: TK.speaking };
        },
        [LONG, how],
      );
      ok('quiet stops it at once and for good (' + how + ')', r.a && r.a.said === false && r.ms < 60 && r.n >= 1 && r.n === r.m && !r.sp, r);
    }
    const g = await pg.ev(async () => {
      Object.assign(__w, { dur: 300, said: [], dropped: 0, mute: false, endOnCancel: false, cancels: [] });
      const p = tkSpeak('પહેલી વાત.');
      await new Promise((f) => setTimeout(f, 100));
      tkCut();
      const q = tkSpeak('બીજી વાત.');
      await p;
      const a = await Promise.race([q, new Promise((f) => setTimeout(() => f('late'), 3000))]);
      return { a, d: __w.dropped, s: __w.said.map((x) => x.t), gap: __w.said.length > 1 ? __w.said[1].at - __w.cancels[0] : 0 };
    });
    ok('after a cancel it waits before the next line', g.a && g.a.said === true && g.d === 0 && g.gap >= 145 && g.gap < 600 && g.s.length === 2, g);
    ok('the utterance is held', await pg.ev(() => !!TK.utt && TK.utt.text === 'બીજી વાત.'));
    await pg.context().close();
    const p2 = await open({ voices: [EN, GU], late: 900 });
    a = await p2.speak('નમસ્તે.');
    ok('the list of voices may come late', a.said === true, a);
    await p2.context().close();
  }

  // 3. no Gujarati voice: silent, unless he chooses the Hindi speaker himself
  {
    const pg = await open({ voices: [EN, HI], desk: 1 });
    let a = await pg.speak('નમસ્તે.');
    ok('no Gujarati voice: nothing is spoken', a.said === false && a.why === 'voice' && (await pg.said()).length === 0, a);
    await pg.ev(() => void sheetVoice());
    let b = await pg.body();
    ok('the sheet says that there is none', /ગુજરાતી અવાજ મળ્યો નથી, એટલે જવાબ લખીને બતાવું છું/.test(b) && /હિન્દી બોલનારનો અવાજ/.test(b) && /Google કે Microsoft પાસે જાય છે/.test(b), b);
    if (SHOT) await pg.screenshot({ path: path.join(SHOT, 'laptop-none.png') });
    await pg.hit('[data-of="voice:hi"]');
    ok('he chose the Hindi speaker', (await pg.cfg()).hi === 1 && (await pg.ev(() => TK.voice.name)) === HI.name, await pg.cfg());
    await pg.said(true);
    a = await pg.ev(() => tkSpeak(chatVoice('મનુભાઈના ₹2,500 બાકી છે, 19 Dec સુધી 12.5 કામ. ૩ થેલી, કાળો.')));
    const s = (await pg.said())[0] || {};
    ok('it speaks, as Hindi', a.said === true && s.lang === 'hi-IN' && s.v === HI.name, [a, s]);
    ok('in Devanagari, with no figure and no Gujarati letter', s.t && !/[\d\u0A80-\u0AFF\u0966-\u096F]/.test(s.t), s.t);
    ok('the words are Gujarati', s.t === 'मनुभाईना बे हजार पांचसो रूपिया बाकी छे, ओगणीस डिसेम्बर सुधी बार पोइन्ट पांच काम. त्रण थेली, कालो.', s.t);
    ok('long numbers are said digit by digit', (await pg.ev(() => tkHindi('0045'))) === 'शून्य शून्य चार पांच', await pg.ev(() => tkHindi('0045')));
    await pg.ev(() => tkSaveCfg({ amt: 'n' }));
    ok('figures too are Gujarati words there', !/\d/.test(await pg.ev(() => tkHindi(chatVoice('₹2,500')))));
    await pg.hit('[data-of="voice:v"]');
    a = await pg.speak('નમસ્તે.');
    ok('put back: silent again', a.said === false && a.why === 'voice' && !('hi' in (await pg.cfg())), [a, await pg.cfg()]);
    await pg.context().close();
    const p2 = await open({ voices: [EN, HI, GU] });
    await p2.speak('નમસ્તે.');
    ok('with both, the Gujarati one speaks', ((await p2.said())[0] || {}).lang === 'gu-IN');
    await p2.context().close();
  }

  // 4. Edge: two Gujarati voices
  {
    const pg = await open({ voices: [EN, DH, NI, HI], desk: 1 });
    await pg.ev(() => void sheetVoice());
    const n = await pg.ev(() => topSheet().querySelectorAll('[data-of="voice:v"]').length);
    ok('both are offered, and the default', n === 3, n);
    await pg.hit('[data-of="voice:v"][data-v="' + NI.name + '"]');
    await pg.speak('નમસ્તે.');
    ok('the chosen one speaks', ((await pg.said(true))[0] || {}).v === NI.name && (await pg.cfg()).vn === NI.name, await pg.cfg());
    await pg.ev((x) => ((__w.voices = x), __w.ls.forEach((f) => f({}))), [EN, DH]);
    await pg.speak('નમસ્તે.');
    ok('it is gone: the other Gujarati one', ((await pg.said(true))[0] || {}).v === DH.name && /પસંદ કરેલો અવાજ હાલ મળતો નથી/.test(await pg.body()), await pg.body());
    await pg.context().close();
  }

  // 5. the sheet on the phone
  {
    const pg = await open({ voices: [EN, HI, GU] }, { say: 1, loop: 0, rate: 'n', hint: 0, dl: 'gu' });
    await pg.ev(() => void sheetMj());
    ok('door in his settings', await pg.hit('[data-of="voice"]'));
    ok('it is the voice sheet', (await pg.ev(() => topSheet().querySelector('h3').textContent)) === 'મુનિમજીનો અવાજ');
    let b = await pg.body();
    ok('what a page cannot do is said', /Android phone માં પુરુષ કે સ્ત્રીનો અવાજ અહીંથી બદલાતો નથી/.test(b) && /એક જ ગુજરાતી અવાજ/.test(b) && /Text-to-speech output/.test(b), b);
    const want = [['સામાન્ય', 1, 1, 'n'], ['ધીમા અને સ્પષ્ટ', 0.8, 1, 's'], ['ઝડપી', 1.25, 1, 'f'], ['ભારે', 0.9, 0.8, 'n'], ['હળવો', 1, 1.2, 'n'], ['Site ના ઘોંઘાટમાં', 0.85, 1, 's']];
    for (const [i, w] of want.entries()) {
      await pg.hit('[data-of="voice:pre"][data-v="' + i + '"]');
      const c = await pg.cfg(),
        t = await pg.ev((q) => (topSheet().querySelector(q) || {}).textContent, '[data-of="voice:pre"].on');
      await pg.said(true);
      await pg.speak('નમસ્તે.');
      const s = (await pg.said())[0] || {};
      ok('type ' + w[0], s.r === w[1] && s.p === w[2] && s.vo === 1 && c.rate === w[3] && t === w[0] && c.loop === 0 && c.dl === 'gu' && c.say === 1, [s, c, t]);
    }
    for (const [v, r] of [[0.7, 's'], [0.85, 's'], [1, 'n'], [1.15, 'f'], [1.3, 'f']]) {
      await pg.hit('[data-of="voice:rt"][data-v="' + v + '"]');
      const c = await pg.cfg();
      ok('pace ' + v, c.rt === v && c.rate === r, c);
    }
    await pg.hit('[data-of="voice:pi"][data-v="0.7"]');
    await pg.hit('[data-of="voice:vo"][data-v="0.4"]');
    await pg.said(true);
    await pg.hit('[data-of="voice:try"]');
    await pg.waitForTimeout(600);
    let s = (await pg.said(true))[0] || {};
    ok('“સાંભળો” speaks with what stands on the sheet', s.r === 1.3 && s.p === 0.7 && s.vo === 0.4 && /બે હજાર પાંચસો રૂપિયા/.test(s.t), s);
    await pg.hit('[data-of="voice:amt"][data-v="n"]');
    ok('amounts as figures', (await pg.ev(() => chatVoice('કુલ ₹2,500 બાકી, -₹1,20,000.50'))) === 'કુલ 2500 રૂપિયા બાકી, માઇનસ 120000 રૂપિયા 50 પૈસા', await pg.ev(() => chatVoice('કુલ ₹2,500 બાકી, -₹1,20,000.50')));
    await pg.hit('[data-of="voice:amt"][data-v=""]');
    ok('and back in words', !('amt' in (await pg.cfg())) && (await pg.ev(() => chatVoice('₹2,500'))) === 'બે હજાર પાંચસો રૂપિયા');
    await pg.hit('[data-of="voice:all"]');
    b = await pg.body();
    ok('the list of the device', [EN, HI, GU].every((v) => b.includes(v.name)) && /online/.test(b) && /કુલ 3 અવાજ/.test(b), b);
    // the talk with a faster pace: by word
    await pg.ev(() => (closeAllSheets(), tkSaveCfg({ rt: 0.8, pi: undefined, vo: undefined })));
    await pg.talk();
    await pg.say('ધીમે');
    ok('“ધીમે” goes to the next step', (await pg.cfg()).rt === 0.7, await pg.cfg());
    let x = await pg.say('ધીમે');
    ok('and then says that it is the slowest', (await pg.cfg()).rt === 0.7 && !!x.said, x);
    await pg.ev(() => tkSaveCfg({ rate: 'n' }));
    ok('an old pace written anew takes the fine one away', !('rt' in (await pg.cfg())), await pg.cfg());

    // when he speaks
    const kinds = { ans: 'રોકડ કેટલી છે?', card: 'ડીઝલ 2000', talk: 'નમસ્તે', ask: 'ઘનશ્યામ અબકડ', done: 'રહેવા દો' };
    for (const k of Object.keys(kinds)) {
      await pg.ev((z) => (munimClear(TK.ov), tkSaveCfg({ off: [z] })), k);
      if (k === 'done') await pg.say('ડીઝલ 700');
      x = await pg.say(kinds[k]);
      ok('switched off, only shown: ' + k, !!x.shown && x.said === '', x);
      await pg.ev((z) => tkSaveCfg({ off: ['ans', 'card', 'ask', 'done', 'talk'].filter((q) => q !== z) }), k);
      if (k === 'done') await pg.say('ડીઝલ 700');
      else await pg.ev(() => munimClear(TK.ov));
      x = await pg.say(kinds[k]);
      ok('alone switched on, spoken: ' + k, x.said && x.said === x.v, x);
    }
    await pg.ev(() => (munimClear(TK.ov), tkSaveCfg({ off: ['card'] })));
    x = await pg.say('સિમેન્ટ આવી');
    ok('the card is not read, its question is asked', x.said && /\?/.test(x.said) && x.v.endsWith(x.said) && x.said !== x.v, x);
    await pg.ev(() => (munimClear(TK.ov), tkSaveCfg({ off: ['ask'] })));
    x = await pg.say('સિમેન્ટ આવી');
    ok('the card is read, its question is only shown', x.said && x.v.startsWith(x.said) && x.said !== x.v, x);

    // "ફરી બોલો"
    await pg.ev(() => tkSaveCfg({ off: ['card', 'ask'] }));
    await pg.said(true);
    ok('“ફરી બોલો” is there', await pg.hit('[data-tk="again"]'));
    await pg.rest();
    s = await pg.said(true);
    ok('the last line once more, whole', s.length && s.map((z) => z.t).join(' ') === x.v, [s, x.v]);
    ok('nothing was saved by any of it', (await pg.ev(() => [...S.rec.values()].filter((r) => r.a === 700 || r.a === 2000).length)) === SEED.filter((r) => r.a === 700 || r.a === 2000).length);

    // the silent hours
    await pg.ev(() => (munimClear(TK.ov), tkSaveCfg({ off: undefined })));
    const hush = (h, q) => pg.ev(([hh, qq]) => { const D = Date.prototype.getHours; Date.prototype.getHours = () => hh; const o = S.meta.mutalk; S.meta.mutalk = Object.assign({}, o, qq); const r = tkHush(); Date.prototype.getHours = D; S.meta.mutalk = o; return r; }, [h, q]);
    ok('silent from 10 to 7', (await hush(22, { qn: 1, qh: [22, 7] })) === true && (await hush(3, { qn: 1, qh: [22, 7] })) === true && (await hush(7, { qn: 1, qh: [22, 7] })) === false && (await hush(21, { qn: 1, qh: [22, 7] })) === false);
    ok('silent from 1 to 4', (await hush(13, { qn: 1, qh: [13, 16] })) === true && (await hush(16, { qn: 1, qh: [13, 16] })) === false);
    ok('off, or the same hour twice: never', (await hush(23, { qh: [22, 7] })) === false && (await hush(9, { qn: 1, qh: [9, 9] })) === false && (await hush(23, {})) === false);
    await pg.ev(() => { const h = new Date().getHours(); tkSaveCfg({ qn: 1, qh: [h, (h + 2) % 24] }); });
    x = await pg.say('નમસ્તે');
    ok('in those hours the answer is only shown, and it is said why', !!x.shown && x.said === '' && /શાંત સમય/.test(await pg.ev(() => document.querySelector('#tk-f').textContent)), x);
    await pg.ev(() => talkStop());
    ok('door on the talk screen', await pg.hit('#tk-s [data-of="voice"]'));
    await pg.said(true);
    await pg.hit('[data-of="voice:try"]');
    await pg.waitForTimeout(500);
    ok('“સાંભળો” speaks then too', (await pg.said(true)).length === 1);
    await pg.hit('[data-of="voice:qn"]');
    ok('silent hours off', !('qn' in (await pg.cfg())) && Array.isArray((await pg.cfg()).qh), await pg.cfg());
    await pg.hit('[data-of="voice:qn"]');
    await pg.locator('#tv-q0').selectOption('21').catch(() => {});
    ok('the hour he picks is kept', ((await pg.cfg()).qh || [])[0] === 21 && /રાતે 9 થી/.test(await pg.body()), await pg.cfg());
    // closing it in the middle of the line
    await pg.ev(() => (__w.dur = 2000));
    await pg.hit('[data-of="voice:try"]');
    await pg.waitForTimeout(400);
    ok('it speaks while the sheet is open', await pg.ev(() => speechSynthesis.speaking));
    await pg.ev(() => closeSheet());
    ok('and is quiet when it is closed', (await pg.ev(() => !speechSynthesis.speaking && !TK.speaking)) === true);
    // switched off as a whole
    await pg.ev(() => (__w.dur = 30, tkSaveCfg({ qn: undefined, say: 0 })));
    await pg.talk();
    x = await pg.say('નમસ્તે');
    ok('switched off: only shown', !!x.shown && x.said === '', x);
    // kept on the phone, and what 1.6.1 reads of it
    const c = await pg.cfg();
    ok('the fields of 1.6.1 are all there', c.say === 0 && c.loop === 0 && /^[snf]$/.test(c.rate) && 'hint' in c && c.dl === 'gu', c);
    await pg.ev(() => (tkSaveCfg({ rt: 1.15, vn: 'x', off: ['ans'] }), new Promise((f) => setTimeout(f, 700))));
    await pg.reload();
    await pg.waitForFunction("typeof S!=='undefined'&&S.loaded");
    const d = await pg.cfg();
    ok('it is there after a new start', d.rt === 1.15 && d.rate === 'f' && d.vn === 'x' && (d.off || [])[0] === 'ans', d);
    ok('rubbish in the settings does no harm', JSON.stringify(await pg.ev(() => { S.meta.mutalk = { rt: 'a', pi: 9, vo: -1, off: 'x', qh: [99, 'z'], amt: 5, vn: 7 }; return tkCfg(); })) === '{"say":1,"loop":1,"rate":"n","hint":0}');
    await pg.context().close();
  }

  // 6. it fits
  for (const [w, h] of [[360, 740], [390, 844]]) {
    const pg = await open({ voices: [EN, HI, GU, V('Gujarati India 2', 'gu_IN', true)] }, { say: 1, loop: 1, rate: 'n', hint: 0 });
    await pg.setViewportSize({ width: w, height: h });
    await pg.ev(() => void sheetVoice());
    if (SHOT) {
      await pg.waitForTimeout(400);
      await pg.screenshot({ path: path.join(SHOT, 'voice-' + w + '.png') });
      const n = w === 390 ? 'bcdef' : 'bcdef';
      for (let i = 0; i < 5; i++) {
        const end = await pg.ev((k) => { const b = topSheet().querySelector('.sh-b'); b.scrollTop = k * (b.clientHeight - 40); return b.scrollTop + b.clientHeight >= b.scrollHeight - 2; }, i + 1);
        await pg.waitForTimeout(150);
        await pg.screenshot({ path: path.join(SHOT, 'voice-' + w + n[i] + '.png') });
        if (end) break;
      }
    }
    await pg.ev(() => (tkSaveCfg({ qn: 1 }), (topSheet().tvAll = true), tvDraw(topSheet())));
    const m = await pg.ev(() => {
      const o = topSheet(),
        b = o.querySelector('.sh-b'),
        T = [...o.querySelectorAll('.tv button,.tv select,#tv-go')];
      return {
        n: T.length,
        low: T.filter((x) => x.getBoundingClientRect().height < 40).map((x) => x.textContent.slice(0, 30)),
        wide: [...o.querySelectorAll('.tv *')].filter((x) => x.scrollWidth > x.clientWidth + 1 && x.clientWidth > 0 && getComputedStyle(x).display !== 'inline' && x.tagName !== 'SELECT').map((x) => x.className + ':' + x.textContent.slice(0, 30)),
        out: [...o.querySelectorAll('.tv *')].filter((x) => x.getBoundingClientRect().right > innerWidth - 4).length,
        scroll: b.scrollHeight > b.clientHeight && b.scrollWidth <= b.clientWidth,
        go: o.querySelector('#tv-go').getBoundingClientRect().bottom <= innerHeight,
      };
    });
    ok('fits ' + w + '×' + h, m.n > 30 && !m.low.length && !m.wide.length && !m.out && m.scroll && m.go, m);
    if (SHOT && w === 360) {
      await pg.talk();
      await pg.say('રોકડ કેટલી છે?');
      await pg.screenshot({ path: path.join(SHOT, 'talk-360.png') });
      await pg.ev(() => talkStop());
      await pg.waitForTimeout(150);
      await pg.screenshot({ path: path.join(SHOT, 'talk-idle-360.png') });
      for (const f of ['sheetMj', 'sheetTalk']) {
        await pg.ev((q) => (closeAllSheets(), window.eval(q + '()'), 0), f);
        await pg.waitForTimeout(300);
        await pg.ev(() => { const x = topSheet().querySelector('[data-of="voice"]'); x && x.scrollIntoView({ block: 'center' }); });
        await pg.screenshot({ path: path.join(SHOT, f + '-360.png') });
      }
    }
    await pg.context().close();
  }

  // 7. inside the Claude viewer
  {
    const pg = await open({ voices: [], claude: 1 }, { say: 1, loop: 1, rate: 'f', hint: 0 });
    await pg.waitForTimeout(100);
    const a = await pg.speak('નમસ્તે.'),
      s = (await pg.said(true))[0] || {};
    ok('the viewer speaks as before', a.said === true && s.t === 'નમસ્તે.' && JSON.stringify(s.x) === '{"language":"gu"}', [a, s]);
    await pg.ev(() => void sheetVoice());
    const b = await pg.body();
    ok('no pace or voice is offered there', /Claude નો અવાજ/.test(b) && !(await pg.ev(() => !!topSheet().querySelector('[data-of="voice:rt"],[data-of="voice:v"],[data-of="voice:hi"]'))) && /ક્યારે બોલે/.test(b), b);
    await pg.context().close();
  }

  // 8. a member: nothing is spoken to him, and there is no door
  {
    const pg = await open({ voices: [GU] });
    const r = await pg.ev(async () => {
      S.meta.me = { uid: 'u1', role: 'member', name: 'M', perms: { exp: 1, mat: 1 }, sites: [] };
      if (!isMember()) throw new Error('not a member');
      closeAllSheets();
      const v = sheetVoice();
      MO.open('voice');
      const none = !topSheet();
      sheetMunim('ડીઝલ 2000');
      await new Promise((f) => setTimeout(f, 500));
      const o = topSheet(),
        out = { v, none, tk: !!o.querySelector('#tk-b'), door: !!o.querySelector('[data-of="voice"]'), said: __w.said.length };
      return out;
    });
    ok('a member hears nothing and sees no door', r.v === null && r.none && r.tk === false && r.door === false && r.said === 0, r);
    await pg.context().close();
  }
  ok('no script error', !errors.length, errors);
  await browser.close();
  srv.close();
  if (fail) console.log(fail + ' of ' + (pass + fail) + ' checks failed');
  else console.log(pass + ' checks passed');
  process.exit(fail ? 1 : 0);
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
