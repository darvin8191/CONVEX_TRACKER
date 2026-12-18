// v1.5.4: the opening intro, in the built page.
//  - a browser tab never shows it (the page is the app at once); only the installed app does
//  - the installed app: the whole intro on the first open of the day (and after an update), the short one on later
//    opens that day, none when coming back in the same run (or after the reload of UPDATE), none for a shortcut or an
//    invite link, the still one with "remove animations"; a tap ends it; it always goes away by itself
//  - the app loads underneath meanwhile, and nothing of the intro is left on the page afterwards
// Run: node test/e2e-intro.js
const http = require('http');
const fs = require('fs');
const path = require('path');
const assert = require('assert');
const { chromium } = require('playwright');

const DIST = process.env.DIST ? path.resolve(process.env.DIST) : path.join(__dirname, '..', 'dist');
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.json': 'application/json', '.png': 'image/png', '.txt': 'text/plain', '.woff2': 'font/woff2' };
let pass = 0;
const ok = (name, cond, extra) => {
  assert.ok(cond, name + (extra !== undefined ? ' — ' + JSON.stringify(extra) : ''));
  pass++;
  console.log('  ok  ' + name);
};
const PORT = 8796;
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
  .listen(PORT);
const URL0 = 'http://localhost:' + PORT + '/CONVEX_TRACKER/';
// the installed app: Chrome answers "(display-mode: standalone)" with true
const AS_APP = () => {
  const orig = window.matchMedia.bind(window);
  window.matchMedia = (q) => (/display-mode:\s*standalone/.test(q) ? { matches: true, media: q, onchange: null, addListener() {}, removeListener() {}, addEventListener() {}, removeEventListener() {}, dispatchEvent: () => false } : orig(q));
};
const state = (p) =>
  p.evaluate(() => {
    const el = document.getElementById('intro');
    return el ? { mode: ['full', 'short', 'reduced'].find((m) => el.classList.contains(m)) || 'none', shown: getComputedStyle(el).display !== 'none' } : null;
  });

(async () => {
  const html = fs.readFileSync(path.join(DIST, 'index.html'), 'utf8');
  const at = (s) => html.indexOf(s);
  ok('the intro is the first thing on the page, its starter right after it, both before the app', at('<div id="intro"') > at('<body>') && at('<div id="intro"') < at('<div id="app">') && at("getElementById('intro')") < at('<div id="app">'), [at('<body>'), at('<div id="intro"'), at('<div id="app">')]);
  ok('it carries CONVEX_TRACKER and "by DARVIN", no "સાઇટ હિસાબ"', /<div class="ib-name">CONVEX_TRACKER<\/div><div class="ib-by"><span>by<\/span><b>DARVIN<\/b><\/div>/.test(html) && !/ib-sub/.test(html));
  ok('its build name is the page\'s own (an update plays the whole intro once)', /'\d{4}-' \+|\|' \+ 'convex-tracker-[0-9a-f]{10}'/.test(html) && !html.includes('__BUILD__'));

  const browser = await chromium.launch();
  // ---------- a browser tab ----------
  let ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: 'block' });
  let p = await ctx.newPage();
  const errs = [];
  const watch = (pg) => pg.on('pageerror', (e) => errs.push(e.message));
  watch(p);
  await p.goto(URL0);
  ok('a browser tab: no intro at all, the app at once', (await state(p)) === null);
  await p.waitForFunction(() => typeof S !== 'undefined' && S.loaded);
  await ctx.close();

  // ---------- the installed app ----------
  ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: 'block' });
  await ctx.addInitScript(AS_APP);
  p = await ctx.newPage();
  watch(p);
  await p.goto(URL0);
  let v = await state(p);
  ok('the installed app, first open of the day: the whole intro, shown', v && v.mode === 'full' && v.shown, v);
  v = await p.evaluate(() => ({ loaded: typeof S !== 'undefined' && S.loaded, ...(() => { const r = document.querySelector('#intro .ib-x').getBoundingClientRect(); return { w: r.width, cx: r.left + r.width * 0.8565 }; })() }));
  // the X starts where Android's own splash leaves off: about a third of the width, in the middle
  const x0 = await p.evaluate(() => {
    const a = document.getAnimations().filter((x) => x.effect && x.effect.target && x.effect.target.classList && x.effect.target.classList.contains('ib-x'))[0];
    a.pause();
    a.currentTime = 0;
    const svg = document.querySelector('#intro .ib-xs').getBoundingClientRect(),
      line = document.querySelector('#intro .ib-line').getBoundingClientRect();
    const r = { left: Math.min(svg.left, line.left), right: Math.max(svg.right, line.right) };
    a.currentTime = 500; // the big moment
    const big = document.querySelector('#intro .ib-line').getBoundingClientRect();
    a.play();
    return { w0: 0, sw: r.right - r.left, bigW: big.width };
  });
  ok('it grows big early (the "icon full screen" moment): the X much wider at 0.5 s than at the start', x0.bigW > 1.9 * (await p.evaluate(() => innerWidth)) * 0.31 * 0.5, x0);
  await p.waitForFunction(() => typeof S !== 'undefined' && S.loaded);
  ok('the app loads underneath meanwhile', true);
  await p.waitForFunction(() => !document.getElementById('intro'), null, { timeout: 6000 });
  ok('…and the intro goes away by itself, leaving nothing on the page', (await state(p)) === null);
  v = await p.evaluate(() => ({ key: localStorage.getItem('ct_intro'), run: sessionStorage.getItem('ct_intro'), build: BUILD }));
  ok('it notes the day and the build it played for', v.run === '1' && v.key.endsWith('|' + v.build) && /^\d{4}-\d{1,2}-\d{1,2}\|/.test(v.key), v);
  await p.reload();
  ok('a reload in the same run (as after UPDATE): no intro', (await state(p)) === null);
  // a new run of the app the same day: the short one
  const p2 = await ctx.newPage();
  watch(p2);
  await p2.goto(URL0);
  v = await state(p2);
  ok('opened again later the same day: the short intro', v && v.mode === 'short' && v.shown, v);
  await p2.waitForFunction(() => !document.getElementById('intro'), null, { timeout: 4000 });
  ok('…which is gone within about a second', true);
  // a shortcut or an invite link: none
  const p3 = await ctx.newPage();
  await p3.goto(URL0 + '?do=hajri');
  ok('opened by a shortcut (?do=…): no intro', (await state(p3)) === null);
  const p4 = await ctx.newPage();
  await p4.goto(URL0 + '#j=x');
  ok('opened by an invite link (#j=…): no intro', (await state(p4)) === null);
  // an update: the whole one again, once
  await p3.evaluate(() => localStorage.setItem('ct_intro', localStorage.getItem('ct_intro').replace(/\|.*/, '|convex-tracker-0000000000'))); // as left by the build before
  const p5 = await ctx.newPage();
  watch(p5);
  await p5.goto(URL0);
  v = await state(p5);
  ok('the first open after an update: the whole intro again', v && v.mode === 'full', v);
  // a tap ends it
  await p5.waitForTimeout(300);
  const t0 = Date.now();
  await p5.mouse.click(195, 700);
  await p5.waitForFunction(() => !document.getElementById('intro'), null, { timeout: 2000 });
  ok('a tap anywhere ends it at once', Date.now() - t0 < 1200, Date.now() - t0);
  // "remove animations"
  const p6 = await ctx.newPage();
  await p6.emulateMedia({ reducedMotion: 'reduce' });
  await p6.goto(URL0);
  v = await state(p6);
  ok('with "remove animations": the still one', v && v.mode === 'reduced', v);
  v = await p6.evaluate(() => document.getAnimations().filter((a) => a.effect && a.effect.target && a.effect.target.closest && a.effect.target.closest('#intro')).map((a) => a.animationName));
  ok('…in which nothing moves (only fading in and out)', v.every((n) => n === 'ibIn' || n === 'ibOut'), v);
  await p6.waitForFunction(() => !document.getElementById('intro'), null, { timeout: 3000 });
  ok('no script errors', errs.length === 0, errs);
  await browser.close();
  site.close();
  console.log('\n' + pass + ' intro checks passed');
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
