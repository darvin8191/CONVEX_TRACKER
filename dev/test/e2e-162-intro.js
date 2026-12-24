// v1.6.2: the opening screen says CONVEX_TRACKER again: the logo, under it the app's name, under that "by Darvin".
//  - in every form of the helper's welcome: each way he comes in, each festival look, the member's, "આવકાર ફરી જુઓ",
//    with less motion and with none; at six sizes; visible, in this order, on one axis, clear of the bubble and of him
//  - they come in one after the other, and the welcome is not longer than it was in 1.6.1
// Run: node test/e2e-162-intro.js        (DIST=<build folder>; port 8441)
const http = require('http');
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');

const DIST = process.env.DIST ? path.resolve(process.env.DIST) : path.join(__dirname, '..', 'dist');
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.json': 'application/json', '.png': 'image/png', '.txt': 'text/plain', '.woff2': 'font/woff2' };
const PORT = 8441;
const SIZES = [[360, 640], [360, 740], [390, 844], [412, 915], [768, 1024], [1366, 768]];
const DUE = 'સિમેન્ટ વાળા પટેલ ટ્રેડર્સને ₹1,25,000 આપવાના બાકી છે, આજે છેલ્લી તારીખ, ભૂલતા નહીં શેઠ (+12)'; // two full lines
// the length of each way in as 1.6.1 plays it (score time, with the double door and the two hops)
const T161 = { run: 3588, chute: 3588, cycle: 3588, ledger: 3588, peek: 3588, tractor: 3588, rope: 3588, barrow: 3588, logo: 3588, drum: 3588, balloon: 3588, scooter: 3588, ladder: 3588, swing: 3588, read: 3588, burst: 3588, plane: 3588, hoist: 3588, wheel: 3588, hole: 3588, digger: 3588 };
let pass = 0,
  fail = 0;
const ok = (name, cond, extra) => {
  cond ? pass++ : fail++;
  console.log((cond ? '  ok  ' : '  BAD ') + name + (cond || extra === undefined ? '' : ' — ' + JSON.stringify(extra).slice(0, 700)));
};
const site = http
  .createServer((req, res) => {
    let p = decodeURIComponent(req.url.split('?')[0]);
    if (p.endsWith('/')) p += 'index.html';
    const f = path.join(DIST, p);
    if (!f.startsWith(DIST) || !fs.existsSync(f)) return res.writeHead(404).end('no');
    res.writeHead(200, { 'Content-Type': MIME[path.extname(f)] || 'application/octet-stream' }).end(fs.readFileSync(f));
  })
  .listen(PORT);
const URL0 = 'http://localhost:' + PORT + '/';

/** In the page: what is wrong with the picture as it stands now ('' = nothing). */
const TOOLS = () => {
  window.__wrong = () => {
    const W = document.getElementById('mj-wel');
    if (!W) return 'no welcome';
    const lg = W.querySelector('.mjw-lg'),
      find = (t) => [...lg.querySelectorAll('div')].find((e) => !e.children.length && e.textContent === t),
      nm = find('CONVEX_TRACKER'),
      by = find('by Darvin');
    if (!nm) return 'no CONVEX_TRACKER';
    if (!by) return 'no "by Darvin"';
    const box = (e) => {
      const r = document.createRange();
      r.selectNodeContents(e);
      return r.getBoundingClientRect();
    };
    const L = lg.querySelector('.mjw-logo').getBoundingClientRect(),
      N = box(nm),
      B = box(by),
      say = W.querySelector('.mjw-say'),
      him = W.querySelector('.mjw-a:not(.mjw-sa):not(.mjw-b) .mjb'),
      bad = [];
    for (const [k, e] of [['name', nm], ['by', by]]) {
      let o = 1;
      for (let x = e; x && x !== document; x = x.parentElement) o *= Number(getComputedStyle(x).opacity);
      if (o < 0.99 || getComputedStyle(e).visibility !== 'visible') bad.push(k + ' not visible (' + o + ')');
    }
    const cs = getComputedStyle(nm);
    if (!/^Inter|"Inter"/.test(cs.fontFamily) || cs.fontWeight !== '600' || cs.color !== 'rgb(15, 17, 21)') bad.push('the look of the name: ' + cs.fontFamily + cs.fontWeight + cs.color);
    if (!(N.top >= L.bottom + 4)) bad.push('name on the logo');
    if (!(B.top >= N.bottom)) bad.push('by-line on the name');
    const mid = (r) => (r.left + r.right) / 2;
    for (const [k, r] of [['name', N], ['by', B], ['logo', L]]) {
      if (Math.abs(mid(r) - innerWidth / 2) > 1) bad.push(k + ' off the axis by ' + (mid(r) - innerWidth / 2).toFixed(2));
      if (r.left < 8 || r.right > innerWidth - 8 || r.top < 0 || r.bottom > innerHeight) bad.push(k + ' cut');
    }
    if (say) {
      const S = say.getBoundingClientRect();
      if (S.top < B.bottom + 4) bad.push('bubble on the by-line: ' + (S.top - B.bottom).toFixed(1));
      if (S.left < 0 || S.right > innerWidth) bad.push('bubble cut');
      if (him) {
        const H = him.getBoundingClientRect();
        if (H.top < S.bottom) bad.push('he is on the bubble: ' + (H.top - S.bottom).toFixed(1));
        if (H.bottom > innerHeight) bad.push('he is cut');
      } else bad.push('he is not there');
    }
    return bad.join('; ');
  };
  /** A welcome set to the moment when he stands at his place and the words are up. */
  window.__held = (o) => {
    const c = mjWelcome(Object.assign({ force: true, hold: true, side: 1, way: 'door', out: 'hop' }, o));
    c.seek(c.go.t1 + 500);
    const w = c.el.querySelector('.mjw-say') ? __wrong() : 'no bubble',
      T = Math.round(c.T);
    mjwEnd();
    return { w, T };
  };
  /** Plays one and notes, picture by picture, how much of each line is seen; then what is wrong while the bubble is up. */
  window.__live = async (start) => {
    const out = { name: null, by: null, wrong: 'never complete', ms: 0 },
      t0 = performance.now(),
      seen = (t) => {
        const e = [...document.querySelectorAll('#mj-wel .mjw-lg div')].find((x) => x.textContent === t);
        return e ? Number(getComputedStyle(e).opacity) : 0;
      };
    if (start) start();
    let had = false;
    for (;;) {
      await new Promise((r) => requestAnimationFrame(r));
      const now = performance.now() - t0,
        el = document.getElementById('mj-wel');
      if (el) {
        had = true;
        if (out.name === null && seen('CONVEX_TRACKER') > 0.5) out.name = now;
        if (out.by === null && seen('by Darvin') > 0.5) out.by = now;
        const s = el.querySelector('.mjw-say');
        if (s && out.wrong === 'never complete' && s.getAnimations().every((a) => a.playState !== 'running' || a.currentTime > 300)) out.wrong = __wrong();
      } else if (had || now > 9000) return (out.ms = now), out;
      if (now > 15000) return out;
    }
  };
};

(async () => {
  const browser = await chromium.launch();
  const errs = [];
  const open = async (w, h, more) => {
    const ctx = await browser.newContext(Object.assign({ viewport: { width: w, height: h }, serviceWorkers: 'block' }, more));
    await ctx.addInitScript(TOOLS);
    const p = await ctx.newPage();
    p.on('pageerror', (e) => errs.push(e.message));
    p.on('console', (m) => m.type() === 'error' && !/404/.test(m.text()) && errs.push(m.text()));
    await p.goto(URL0);
    await p.waitForFunction(() => typeof S !== 'undefined' && S.loaded);
    await p.evaluate(() => (mjwEnd(), document.fonts.ready.then(() => 1)));
    return p;
  };

  // ---------- every form, held at the moment all of it is on the screen, at the six sizes ----------
  for (const [w, h] of SIZES) {
    const p = await open(w, h);
    const r = await p.evaluate((due) => {
      const o = { ins: [], fest: [], mem: [], T: {}, n: 0 };
      const plain = { dress: null, fest: null };
      for (const id of Object.keys(MJW_IN)) {
        for (const side of [-1, 1]) {
          const x = __held(Object.assign({ in: id, side, words: { t: 'હજુ જાગો છો શેઠ?', s: due, p: 'namaste' } }, plain));
          if (x.w) o.ins.push(id + ': ' + x.w);
          o.T[id] = x.T;
          o.n++;
        }
      }
      for (const f of FEST.list) {
        if (!mjArt(f.id)) continue;
        o.n++;
        const greet = f.greet || f.name;
        const x = __held({ in: 'run', dress: f.id, fest: { id: f.id, name: f.name, greet, phase: 'on', n: 0 }, words: { t: greet, s: due, p: 'wave' } });
        if (x.w) o.fest.push(f.id + ': ' + x.w);
      }
      const was = S.meta.me;
      S.meta.me = { uid: 'u1', role: 'member', name: 'TEST Suresh', perms: {} };
      const x = __held(Object.assign({ in: 'run' }, plain));
      if (x.w) o.mem.push(x.w);
      S.meta.me = was;
      return o;
    }, DUE);
    const at = ' at ' + w + '×' + h;
    ok('each way he comes in, from both sides, with the longest words' + at, !r.ins.length, r.ins);
    ok('each festival look, with the longest words' + at, !r.fest.length, r.fest);
    ok("the member's welcome" + at, !r.mem.length, r.mem);
    if (w === 390) ok('no way in takes longer than in 1.6.1', JSON.stringify(r.T) === JSON.stringify(T161), r.T);
    // the still forms: the owner's settings, and the phone's own
    const st = [];
    for (const mo of ['less', 'off']) {
      st.push(await p.evaluate(async (m) => {
        mjPut('mo', m);
        mjWelcome({ force: true });
        const a = __wrong(); // at once, not a moment later
        mjwEnd();
        mjPut('mo', 'full');
        return a;
      }, mo));
    }
    await p.emulateMedia({ reducedMotion: 'reduce' });
    st.push(await p.evaluate(() => {
      mjWelcome({ force: true });
      const a = __wrong();
      mjwEnd();
      return a;
    }));
    ok('હલનચલન ઓછું, બંધ, and the phone\'s "remove animations": all of it at once' + at, st.every((x) => !x), st);
    await p.context().close();
  }

  // ---------- played ----------
  let p = await open(390, 844);
  await p.evaluate(async () => {
    putLocal({ id: 'site1', t: 'site', n: 'TEST Site', code: 'TST', col: 1, st: 'active', cl: '' }, { silent: true });
    render();
    await new Promise((r) => setTimeout(r, 400));
  });
  const inOrder = (v) => v.name !== null && v.by !== null && v.by > v.name;
  let v = await p.evaluate(async () => {
    sheetMj();
    await new Promise((r) => setTimeout(r, 400));
    const b = document.querySelector('[data-of="mj:again"]');
    return __live(() => b.click());
  });
  ok('"આવકાર ફરી જુઓ": the logo, then CONVEX_TRACKER, then by Darvin', inOrder(v), v);
  ok('…and all of it while he speaks', !v.wrong, v);
  v = await p.evaluate(() => __live(() => mjPreview('diwali')));
  ok('mjPreview(diwali): the name, then by Darvin, all of it while he speaks', inOrder(v) && !v.wrong, v);
  v = await p.evaluate(() => {
    mjWelcome({ force: true });
    const el = document.getElementById('mj-wel'),
      E = ['.mjw-lg .mjw-nm', '.mjw-lg .mjw-by'].map((q) => {
        const e = el.querySelector(q),
          a = e && e.getAnimations()[0];
        return a ? a.effect.getComputedTiming().endTime : null;
      });
    const back = [...el.querySelectorAll('.mjw-bk .mjw-nm, .mjw-bk .mjw-by')].map((e) => (e.getAnimations()[0] ? e.getAnimations()[0].effect.getComputedTiming().endTime : null));
    mjwEnd();
    return { E, back };
  });
  ok('the lines are there before he sets off (0.6 s at the earliest), and the page behind moves with them', v.E[0] !== null && v.E[0] < v.E[1] && v.E[1] <= 600 && v.back.join() === v.E.join(), v);
  // the app opened. His welcome is switched on here by name: nowelcome.js, with which the app's own suites are run, has it off
  await p.addInitScript(() => (window.__first = __live()));
  for (const start of ['first', 'later']) {
    await p.evaluate(async (first) => {
      if (first) localStorage.setItem('mj3', '{}'); // nothing remembered of an earlier start
      mjPut('wel', 'all');
      await persistMetaNow();
    }, start === 'first');
    await p.reload();
    v = await p.evaluate(() => window.__first);
    ok('the app is opened, a ' + start + ' start: CONVEX_TRACKER, then by Darvin, all of it while he speaks', inOrder(v) && !v.wrong, v);
  }
  // the picture before his script is read: the logo alone, where his own screen has it
  v = await p.evaluate(() => {
    mjWelcome({ force: true, hold: true });
    const a = document.querySelector('.mjw-lg .mjw-logo').getBoundingClientRect();
    mjwEnd();
    document.documentElement.classList.remove('mjw0');
    const b = document.querySelector('.blogo').getBoundingClientRect(),
      words = getComputedStyle(document.body, '::after').content;
    document.documentElement.classList.add('mjw0');
    return { words, off: ['left', 'top', 'width', 'height'].map((k) => Math.round(10 * (a[k] - b[k])) / 10) };
  });
  ok('the first picture is the logo alone, at the same place', v.words === '""' && v.off.every((x) => Math.abs(x) <= 1), v);
  // the pages that open afterwards carry the name too: it does not vanish when he opens the screen
  v = await p.evaluate(() => {
    const bad = [];
    for (const way of Object.keys(MJW_GO)) {
      const c = mjWelcome({ force: true, hold: true, in: 'run', way, side: 1, out: 'hop' });
      c.seek(c.go.tg + 5);
      const n = [...c.el.querySelectorAll('.mjw-door .mjw-lv')].filter((e) => !/CONVEX_TRACKER/.test(e.textContent) && e.querySelector('.mjw-logo'));
      if (n.length || !/CONVEX_TRACKER/.test(c.door.textContent)) bad.push(way);
      mjwEnd();
    }
    return bad;
  });
  ok('it is on the screen that he opens, whichever way', !v.length, v);
  ok('no script errors', !errs.length, errs);
  await browser.close();
  site.close();
  if (fail) {
    console.log('\n' + fail + ' of ' + (pass + fail) + ' checks failed');
    process.exit(1);
  }
  console.log('\n' + pass + ' checks passed');
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
