// One look at the demo page as its host will show it (local.html = page.html inside the host's skeleton): it must load
// the TEST site, take an entry, act out a sync and open the A4 view, without an error on the page.
//   node preview/look.js [demo-dir]     (default: preview/out/demo; leaves look-1.png and look-2.png there)
const http = require('http'), fs = require('fs'), path = require('path');
const { chromium } = require('playwright');
const DIR = path.resolve(process.argv[2] || path.join(__dirname, 'out', 'demo'));
const srv = http.createServer((req, res) => {
  const f = path.join(DIR, decodeURIComponent(req.url.split('?')[0]).replace(/^\/$/, '/local.html'));
  if (!fs.existsSync(f)) return res.writeHead(404).end();
  res.writeHead(200, { 'Content-Type': f.endsWith('.json') ? 'application/json' : 'text/html; charset=utf-8' }).end(fs.readFileSync(f));
}).listen(8192);
(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, timezoneId: 'Asia/Kolkata' });
  const p = await ctx.newPage();
  const errs = [];
  p.on('pageerror', (e) => errs.push(e.message));
  p.on('console', (m) => m.type() === 'error' && errs.push(m.text()));
  await p.goto('http://localhost:8192/');
  await p.waitForSelector('#demo');
  await p.waitForTimeout(800);
  await p.screenshot({ path: path.join(DIR, 'look-1.png') });
  // an entry: the strip counts it, then shows the new sync time
  await p.click('#fab');
  await p.click('.ov .pick [data-act="tx-new"]');
  await p.fill('#t-a', '1500');
  await p.click('[data-act="tx-save"]');
  const seen = [];
  for (let i = 0; i < 40; i++) {
    const t = (await p.textContent('#badge')).replace(/\s+/g, ' ');
    if (seen[seen.length - 1] !== t) seen.push(t);
    await p.waitForTimeout(100);
  }
  const pending = seen.join(' → '), after = await p.textContent('#badge');
  await p.click('#a4btn');
  await p.waitForSelector('#prt .pg');
  await p.waitForTimeout(300);
  await p.screenshot({ path: path.join(DIR, 'look-2.png') });
  console.log(JSON.stringify({ recs: await p.evaluate(() => S.rec.size), pending, after, foot: await p.textContent('.prt-foot'), errs }));
  await b.close(); srv.close();
})();
