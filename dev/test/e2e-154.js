// v1.5.4: the review of Darvin's screenshots and month paper of 18 Dec, through the screens:
//  - હાજરી → બધા has no "fill every gang" button any more; a gang's own page has "↺ ગઈ વખત જેવી" (each labourer as on
//    the gang's last day with hajri: P / ½ / 1½ / 2, no OT, absent ones left A, nothing marked changed, UNDO)
//  - a head-count gang's "↺ ગઈ વખત જેટલા" finds its last day with heads within a month, and says so when there is none
//  - a balance below zero reads "વધારે અપાયા ₹…", not "બાકી −₹…"
//  - the month register comes gang by gang (a gang's labourers, then its account line; those in no gang last), with the
//    same totals as before; on paper each gang under its heading, with its balance before the month and at its end
//  - the A4 view asks "PDF માં શું બતાવવું" before printing / sending: gangs, each labourer's line, money, the balance
//    before the month, tiles, note, signatures; what is ticked is what prints; ticks are kept on the device
//  - paper lines with class "sub" keep the paper's letter size (the app's own ".sub" style leaked into them)
//  - a KPI figure that is a fraction of a pixel too wide gets a smaller font instead of "…"
// Run: node test/e2e-154.js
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
const PORT = 8795;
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

// a site shaped like his: Manubhai's gang by names (paid to the contractor), Arvind's by heads, one labourer in no gang
function seed() {
  const F0 = '2000-01-01';
  const put = (r) => putLocal(r, { silent: true });
  put({ id: 'sSNK', t: 'site', n: 'Sankhari 66KV', code: 'SNK', st: 'active', col: 0 });
  ensureDefaults();
  const P = payers()[0].id;
  put({ id: 'gM', t: 'gang', n: 'Manubhai', wk: 'sent', s: 'sSNK', md: 'names', pm: 'gang', act: true, bsl: [{ f: F0, b: 'att' }] });
  put({ id: 'gA', t: 'gang', n: 'Arvind', wk: 'bhar', s: 'sSNK', md: 'count', pm: 'gang', act: true, bsl: [{ f: F0, b: 'att' }], sk: [{ k: 'maj', l: 'મજૂર', rates: [{ f: F0, r: 500 }] }] });
  const L = [
    ['lAbh', 'Abhesingbhai', 850, [1, 1, 1, 1, 1, 1]],
    ['lBho', 'Bhopatbhai', 850, [1, 1, 1, 0, 0.5, 1]],
    ['lDin', 'Dineshbhai', 800, [1, 1, 1, 1, 1, 1]],
    ['lGir', 'Girishbhai', 850, [1, 1, 1, 0, 0.5, 1]],
    ['lHim', 'Himmatbhai', 750, [1, 1, 1, 1, 1, 1]],
    ['lKal', 'Kalpeshbhai', 700, [1, 1, 1, 1, 1, 1]],
    ['lKam', 'Kamleshbhai', 800, [1, 1, 1, 0, 0.5, 1]],
    ['lMan', 'Manharbhai', 850, [1, 1, 1, 1, 1, 1]],
    ['lMnu', 'Manubhai', 1000, [1, 1, 1, 1, 1, 1]],
    ['lVip', 'Vipulbhai', 700, [1, 1, 1, 0, 0.5, 1]],
  ];
  for (const [id, n, r, nov] of L) {
    put({ id, t: 'lab', n, k: 'L', s: 'sSNK', g: 'gM', act: true, ph: '', rates: [{ f: F0, r }] });
    nov.forEach((v, i) => put({ id: id + '_2026-11-' + (25 + i), t: 'att', l: id, s: 'sSNK', d: '2026-11-' + (25 + i), v }));
  }
  // one labourer in no gang, listed in the labourers BEFORE the gangs' (the old register put him among them)
  put({ id: 'lAAA', t: 'lab', n: 'Aakash (ચોકીદાર)', k: 'L', s: 'sSNK', act: true, ph: '', rates: [{ f: F0, r: 450 }] });
  put({ id: 'lAAA_2026-11-27', t: 'att', l: 'lAAA', s: 'sSNK', d: '2026-11-27', v: 1 });
  // 3 Dec: two absent, a half day, one and a half (with OT on the day); 4 Dec empty
  const d3 = { lGir: 0, lVip: 0, lKam: 0.5, lMnu: 1.5 };
  for (const [id] of L) put(Object.assign({ id: id + '_2026-12-03', t: 'att', l: id, s: 'sSNK', d: '2026-12-03', v: id in d3 ? d3[id] : 1 }, id === 'lAbh' ? { oh: 3 } : {}));
  // Arvind: heads on 20 Nov (11 days before 1 Dec: beyond the old 7-day look-back), 0 heads on 28 Nov (a day off)
  put({ id: 'gA_2026-11-20', t: 'att', g: 'gA', s: 'sSNK', d: '2026-11-20', c: { maj: 12 } });
  put({ id: 'gA_2026-11-28', t: 'att', g: 'gA', s: 'sSNK', d: '2026-11-28', c: { maj: 0 } });
  const tx = (id, r) => put(Object.assign({ id, p: P, m: 'cash', s: 'sSNK' }, r));
  tx('u1', { t: 'upad', d: '2026-11-26', a: 35000, g: 'gM', n: 'ઉપાડ' });
  tx('u2', { t: 'upad', d: '2026-11-28', a: 35000, g: 'gA', n: 'ઉપાડ' });
  UI.site = 'sSNK';
  S.meta.site = 'sSNK';
  render();
}
const go = (view, ui) => `if (typeof closeA4 === 'function') closeA4(true); closeAllSheets(); location.hash='#${view}'; UI.view='${view}'; Object.assign(UI, ${JSON.stringify(ui || {})}); render();`;

(async () => {
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, timezoneId: 'Asia/Kolkata', locale: 'en-IN', serviceWorkers: 'block' });
  const a = await ctx.newPage();
  const errs = [];
  a.on('pageerror', (e) => errs.push(e.message));
  a.on('console', (m) => m.type() === 'error' && !/Failed to load resource/.test(m.text()) && errs.push('console: ' + m.text()));
  await a.clock.install({ time: new Date('2026-12-18T19:01:30+05:30') });
  await a.goto('http://localhost:' + PORT + '/CONVEX_TRACKER/');
  await a.waitForFunction(() => typeof S !== 'undefined' && S.loaded);
  await a.evaluate(seed);
  await a.evaluate(() => document.fonts.ready);
  const toastText = () => a.evaluate(() => Array.from(document.querySelectorAll('.toast')).map((t) => t.textContent).join(' | '));
  const undo = async () => {
    await a.evaluate(() => {
      const b = Array.from(document.querySelectorAll('.toast button')).pop();
      if (b) b.click();
    });
    await a.waitForTimeout(200);
  };

  // ---------- હાજરી → બધા: no button that fills every gang ----------
  await a.evaluate(go('hajri', { date: '2026-12-04', hw: '', hg: '', grid: false }));
  let v = await a.evaluate(() => ({ fill: document.querySelectorAll('#vc [data-act="allpresent"], #vc [data-act="aslast"]').length, grid: !!document.querySelector('#vc [data-act="grid"]'), wraps: !!document.querySelector('#vc .chipwrap [data-act="grid"]') }));
  ok('બધા: no "fill every gang" button; the month grid stays, on a row that wraps (nothing cut at the edge)', v.fill === 0 && v.grid && v.wraps, v);

  // ---------- Manubhai's page on 4 Dec: "↺ ગઈ વખત જેવી" ----------
  await a.evaluate(go('hajri', { date: '2026-12-04', hw: 'sent', hg: 'gM', grid: false }));
  v = await a.evaluate(() => Array.from(document.querySelectorAll('#vc .chipwrap.acts .chip')).map((c) => c.textContent.trim()));
  ok('a gang by names: ✓ બધા P, ↺ ગઈ વખત જેવી, + મજૂર, how its OT counts (1.6.3), grid — on rows that wrap', v.join('|') === '✓ બધા P|↺ ગઈ વખત જેવી|+ મજૂર આ ગેંગમાં|OT: સિંગલ|▦ મહિનાનું grid', v);
  // one labourer already marked on 4 Dec: left as he is
  await a.evaluate(() => putLocal({ id: 'lDin_2026-12-04', t: 'att', l: 'lDin', s: 'sSNK', d: '2026-12-04', v: 0.5 }));
  await a.click('#vc [data-act="aslast"]');
  await a.waitForTimeout(250);
  v = await a.evaluate(() => Object.fromEntries(gangMembers('gM').map((l) => [l.n, attOn(l.id, '2026-12-04') ? [attOn(l.id, '2026-12-04').v, attOn(l.id, '2026-12-04').oh || 0] : null])));
  ok('each as on 3 Dec: P stays P, ½ stays ½, 1½ stays 1½; absent then = not marked (A)', v.Abhesingbhai[0] === 1 && v.Kamleshbhai[0] === 0.5 && v.Manubhai[0] === 1.5 && v.Girishbhai === null && v.Vipulbhai === null, v);
  ok('OT hours are not copied (3 Dec had 3 hours on Abhesingbhai)', v.Abhesingbhai[1] === 0, v.Abhesingbhai);
  ok('one already marked on the day is not changed', v.Dineshbhai[0] === 0.5, v.Dineshbhai);
  const t1 = await toastText();
  ok('the toast says from which day, how many, and who was absent then', /03 Dec જેવી હાજરી: 7 ભરાઈ · 2 ત્યારે ગેરહાજર/.test(t1), t1);
  await undo();
  v = await a.evaluate(() => gangMembers('gM').filter((l) => attOn(l.id, '2026-12-04')).map((l) => l.n));
  ok('UNDO takes back what it filled, and only that', v.join() === 'Dineshbhai', v);
  // a labourer taken out earlier on that day (with OT): filled again, his old OT does not come back
  await a.evaluate(() => {
    putLocal({ id: 'lHim_2026-12-04', t: 'att', l: 'lHim', s: 'sSNK', d: '2026-12-04', v: 1, oh: 4, x: true });
  });
  await a.click('#vc [data-act="allpresent"][data-scope="gM"]');
  await a.waitForTimeout(250);
  v = await a.evaluate(() => ({ him: attOn('lHim', '2026-12-04'), n: gangMembers('gM').filter((l) => attOn(l.id, '2026-12-04')).length }));
  ok('"✓ બધા P" marks the rest P; a line taken out before comes back without its old OT', v.n === 10 && v.him && v.him.v === 1 && !v.him.oh, v);
  await undo();
  // a day with nothing before it in a month
  await a.evaluate(go('hajri', { date: '2026-11-01', hw: 'sent', hg: 'gM', grid: false }));
  await a.click('#vc [data-act="aslast"]');
  await a.waitForTimeout(250);
  const t2 = await toastText();
  ok('nothing in the month before the day: says so, fills nothing', /31 દિવસમાં હાજરી મળી નથી/.test(t2) && !(await a.evaluate(() => gangMembers('gM').some((l) => attOn(l.id, '2026-11-01')))), t2);

  // ---------- Arvind (by heads): "↺ ગઈ વખત જેટલા" ----------
  await a.evaluate(go('hajri', { date: '2026-12-01', hw: 'bhar', hg: 'gA', grid: false }));
  await a.click('#vc [data-act="allpresent"][data-scope="gA"]');
  await a.waitForTimeout(250);
  v = await a.evaluate(() => gangAttOn('gA', '2026-12-01'));
  const t3 = await toastText();
  ok('a head-count gang takes its last day WITH heads (20 Nov, 11 days back; the day of 0 heads skipped)', v && v.c.maj === 12 && /20 Nov જેટલા માણસ ભર્યા/.test(t3), [v, t3]);
  await undo();
  await a.evaluate(go('hajri', { date: '2026-11-19', hw: 'bhar', hg: 'gA', grid: false }));
  await a.click('#vc [data-act="allpresent"][data-scope="gA"]');
  await a.waitForTimeout(250);
  const t4 = await toastText();
  ok('…and with none before it, says so instead of "already filled"', /હાજરી મળી નથી — માણસ ગણીને ભરો/.test(t4) && !(await a.evaluate(() => gangAttOn('gA', '2026-11-19'))), t4);

  // ---------- a balance below zero ----------
  await a.evaluate(go('hajri', { date: '2026-12-18', hw: '', hg: '', grid: false }));
  v = await a.evaluate(() => Array.from(document.querySelectorAll('#vc .list .it .t2')).map((x) => x.textContent));
  ok('the gang list: "બાકી ₹…" when owed, "વધારે અપાયા ₹29,000" when paid more than earned (₹6,000 − ₹35,000)', v.some((t) => /10 મજૂર · બાકી ₹16,519/.test(t)) && v.some((t) => /ગણતરીથી · વધારે અપાયા ₹29,000/.test(t)) && !v.some((t) => /બાકી −/.test(t)), v);
  await a.evaluate(go('hajri', { date: '2026-12-18', hw: 'bhar', hg: 'gA', grid: false }));
  v = await a.evaluate(() => Array.from(document.querySelectorAll('#vc .gcard .kpi')).map((k) => k.querySelector('.l').textContent + '=' + k.querySelector('.v').textContent));
  ok('the gang page: "વધારે અપાયા (કુલ) ₹29,000"', v.includes('વધારે અપાયા (કુલ)=₹29,000'), v);
  // every KPI figure fits its box (no "…"), measured by the letters themselves
  v = await a.evaluate(() => {
    const rg = document.createRange();
    return Array.from(document.querySelectorAll('#vc .kpi .v'))
      .map((el) => {
        rg.selectNodeContents(el);
        return [el.textContent, Math.round((rg.getBoundingClientRect().width - el.getBoundingClientRect().width) * 100) / 100];
      })
      .filter((x) => x[1] > 0.05);
  });
  ok('no KPI figure is wider than its box (would show "…")', v.length === 0, v);

  // ---------- the month register, gang by gang ----------
  v = await a.evaluate(() => {
    const G = gridRows(siteOf('sSNK'), '2026-11', '');
    // the old way of adding up: every line, in any order
    let d = 0,
      e = 0,
      p = 0;
    for (const r of G.rows) {
      d += r.addDays || 0;
      if (r.sum) {
        e += r.earned;
        p += r.paid;
      }
    }
    return { order: G.rows.map((r) => r.id), groups: G.groups.map((g) => [g.id, g.from, g.to, g.acct]), tot: G.tot, again: { days: Math.round(d * 1e6) / 1e6, earned: Math.round(e * 100) / 100, paid: Math.round(p * 100) / 100 } };
  });
  ok('rows: Manubhai\'s ten, then his account line; Arvind\'s line; the labourer in no gang last', v.order.join() === 'lAbh,lBho,lDin,lGir,lHim,lKal,lKam,lMan,lMnu,lVip,gM,gA,lAAA', v.order);
  ok('groups say where each gang starts and ends, and which line is its account', JSON.stringify(v.groups) === JSON.stringify([['gM', 0, 11, 10], ['gA', 11, 12, 11], ['_loose', 12, 13, -1]]), v.groups);
  ok('the totals are the same sums as before (54 + 12 heads + 1 hajri, ₹44,100 + ₹6,000 + ₹450, ₹70,000 paid)', JSON.stringify(v.tot) === JSON.stringify(v.again) && v.tot.days === 67 && v.tot.earned === 50550 && v.tot.paid === 70000, v);
  await a.evaluate(go('hajri', { ym: '2026-11', hw: '', hg: '', grid: true }));
  v = await a.evaluate(() => Array.from(document.querySelectorAll('#vc table.grid tbody tr')).map((tr) => (tr.className || 'row') + ':' + tr.children[0].textContent.trim()));
  ok('the screen grid: a heading line over each gang, names under it', /^grp:સેન્ટિંગ — Manubhai · નામથી/.test(v[0]) && v[11] === 'row:Manubhai — ગેંગ ખાતું' && /^grp:ભરાઈ — Arvind · ગણતરીથી/.test(v[12]) && v[13] === 'row:Arvind (ગેંગ)' && /^grp:ગેંગ વગરના મજૂર/.test(v[14]), v);
  // the heading's words stay in sight when the days are slid sideways
  v = await a.evaluate(async () => {
    const sx = document.querySelector('#vc .scrollx');
    sx.scrollLeft = 600;
    await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
    const gl = document.querySelector('#vc tr.grp .gl').getBoundingClientRect(), box = sx.getBoundingClientRect();
    const w = document.querySelector('#vc tr.grp .gl');
    sx.scrollLeft = 0;
    return { left: Math.round(gl.left - box.left), cut: w.scrollWidth > w.clientWidth + 1 };
  });
  ok('…its words stay at the left edge when the days are slid sideways, and are not cut', v.left >= 0 && v.left < 4 && !v.cut, v);

  // ---------- A4: "PDF માં શું બતાવવું" ----------
  await a.evaluate(() => localStorage.removeItem('ct_a4o'));
  await a.evaluate(() => openA4('grid'));
  await a.waitForSelector('#prt .pg');
  v = await a.evaluate(() => ({ head: document.querySelector('#prt .prt-oh').textContent, chips: Array.from(document.querySelectorAll('#prt .prt-opts .chip')).map((c) => (c.classList.contains('on') ? '✓' : '·') + c.dataset.k + (c.dataset.v ? '/' + c.dataset.v : '')) }));
  ok('the A4 view asks "PDF માં શું બતાવવું" above the paper, everything ticked', v.head === 'PDF માં શું બતાવવું' && v.chips.join() === '✓gangs/gM,✓gangs/gA,✓gangs/_loose,✓names,✓money,✓prev,✓kv,✓note,✓sign', v);
  const paper = () =>
    a.evaluate(() => ({
      rows: Array.from(document.querySelectorAll('#prt table.pt.mus tbody tr')).map((tr) => (tr.className || 'row') + ':' + tr.children[0].textContent.trim()),
      heads: Array.from(document.querySelectorAll('#prt table.pt.mus thead th')).map((th) => th.textContent.trim()),
      kv: Array.from(document.querySelectorAll('#prt table.pkv:not(.info) td')).map((td) => td.querySelector('.l').textContent + '=' + td.querySelector('.v').textContent),
      info: Array.from(document.querySelectorAll('#prt table.pkv.info td')).map((td) => td.querySelector('.v').textContent),
      file: a4FileName(),
      sign: Array.from(document.querySelectorAll('#prt .psign div')).map((x) => x.textContent),
      note: !!document.querySelector('#prt .pnote'),
    }));
  v = await paper();
  ok('the paper: each gang under its heading; Arvind no longer stands among Manubhai\'s men', v.rows.indexOf('grp:સેન્ટિંગ — Manubhai · નામથી · પૈસા ઠેકેદારને') === 0 && v.rows.indexOf('row:Manubhai — ગેંગ ખાતું') === 11 && v.rows.indexOf('grp:ભરાઈ — Arvind · ગણતરીથી · પૈસા ઠેકેદારને') === 13 && v.rows[v.rows.length - 1] === 'tot:કુલ (આખી site)', v.rows);
  ok('under each gang account: its balance before the month + this month = at the month\'s end', v.rows[12] === 'sub:ગયા મહિના સુધીનું બાકી ₹0   +   આ મહિનાનું ₹9,100   =   30 Nov સુધીનું કુલ બાકી ₹9,100' && /આ મહિનાનું −₹29,000   =   30 Nov સુધીનું કુલ બાકી −₹29,000 \(વધારે અપાયા\)$/.test(v.rows[15]), [v.rows[12], v.rows[15]]);
  // only Manubhai
  await a.click('#prt [data-act="a4-opt"][data-k="gangs"][data-v="gA"]');
  await a.click('#prt [data-act="a4-opt"][data-k="gangs"][data-v="_loose"]');
  v = await paper();
  ok('Arvind and the loose labourer unticked: only Manubhai\'s men and his account, no headings', !v.rows.some((r) => /Arvind|Aakash|^grp/.test(r)) && v.rows.length === 13 && v.info[2] === 'Manubhai', v.rows);
  ok('…tiles of his gang alone, with his balance before and at the month\'s end; his name under the signature; the file says Manubhai', v.kv.join('|') === 'કુલ હાજરી=54|કમાણી=₹44,100|ચૂકવ્યું=₹35,000|આ મહિનાનું બાકી=₹9,100|ગયા મહિના સુધીનું બાકી=₹0|30 Nov સુધીનું કુલ બાકી=₹9,100' && v.sign[1] === 'ઠેકેદાર — Manubhai' && /_Manubhai_2026-11_/.test(v.file), v);
  await a.click('#prt [data-act="a4-opt"][data-k="gangs"][data-v="gM"]');
  v = await a.evaluate(() => Array.from(document.querySelectorAll('#prt .prt-opts .chip.on')).filter((c) => c.dataset.k === 'gangs').length);
  ok('the last gang cannot be unticked (a paper of nothing)', v === 1, v);
  // hajri only
  await a.click('#prt [data-act="a4-opt"][data-k="money"]');
  v = await paper();
  ok('money unticked: no ₹ columns, no ₹ tiles, no balance lines', !v.heads.some((h) => /₹/.test(h)) && v.kv.join() === 'કુલ હાજરી=54' && !v.rows.some((r) => /^sub/.test(r)), v);
  await a.click('#prt [data-act="a4-opt"][data-k="names"]');
  v = await paper();
  ok('each labourer\'s line unticked: one line a gang', v.rows.join('|') === 'row:Manubhai — ગેંગ ખાતું|tot:કુલ', v.rows);
  for (const k of ['kv', 'note', 'sign']) await a.click('#prt [data-act="a4-opt"][data-k="' + k + '"]');
  v = await paper();
  ok('tiles, note and signatures can be left out', v.kv.length === 0 && !v.note && v.sign.length === 0, v);
  v = await a.evaluate(() => JSON.parse(localStorage.getItem('ct_a4o')).grid);
  ok('ticks are kept on this device (which gangs is not)', v.money === false && v.names === false && v.sign === false && !('gangs' in v), v);
  // what is printed: the paper alone (the choices are not on paper)
  await a.emulateMedia({ media: 'print' });
  v = await a.evaluate(() => getComputedStyle(document.querySelector('#prt .prt-opts')).display);
  await a.emulateMedia({ media: 'screen' });
  ok('the choices do not print', v === 'none', v);
  // opened again from the gang's own page: that gang only, the kept ticks
  await a.evaluate(() => closeA4(true));
  await a.evaluate(go('hajri', { date: '2026-12-04', hw: 'bhar', hg: 'gA', grid: false }));
  await a.evaluate(() => openA4('grid'));
  await a.waitForSelector('#prt .pg');
  v = await a.evaluate(() => ({ gangs: Array.from(document.querySelectorAll('#prt .prt-opts .chip.on[data-k="gangs"]')).map((c) => c.dataset.v), money: !!document.querySelector('#prt .prt-opts .chip.on[data-k="money"]') }));
  ok('opened from Arvind\'s page: Arvind ticked, money still off as left', v.gangs.join() === 'gA' && !v.money, v);
  await a.evaluate(() => {
    localStorage.removeItem('ct_a4o');
    closeA4(true);
  });

  // ---------- the day sheet ----------
  await a.evaluate(() => putLocal({ id: 'gA_2026-12-03', t: 'att', g: 'gA', s: 'sSNK', d: '2026-12-03', c: { maj: 14 } }));
  await a.evaluate(go('hajri', { date: '2026-12-03', hw: '', hg: '', grid: false }));
  await a.evaluate(() => openA4('day'));
  await a.waitForSelector('#prt .pg');
  const day = () => a.evaluate(() => ({ rows: Array.from(document.querySelectorAll('#prt table.pt tbody tr')).map((tr) => (tr.className || 'row') + ':' + Array.from(tr.children).map((td) => td.textContent.trim()).join('/')), heads: Array.from(document.querySelectorAll('#prt table.pt thead th')).map((th) => th.textContent.trim()) }));
  v = await day();
  ok('the day sheet as before: every name with A for the absent, ભાવ and મજૂરી, the site total', v.rows.some((r) => /^row:4\/Girishbhai\/A/.test(r)) && v.heads.includes('ભાવ ₹') && v.heads.includes('સહી / નોંધ') && /^tot:કુલ \(આખી site\)/.test(v.rows[v.rows.length - 1]), v);
  await a.click('#prt [data-act="a4-opt"][data-k="absent"]');
  await a.click('#prt [data-act="a4-opt"][data-k="money"]');
  await a.click('#prt [data-act="a4-opt"][data-k="signcol"]');
  v = await day();
  ok('absent names, money and the signature column unticked: only those who worked, numbered 1…, hajri columns only', !v.rows.some((r) => /Girishbhai|Vipulbhai/.test(r)) && v.rows.some((r) => /^row:8\/Manubhai\/1½/.test(r)) && !v.heads.some((h) => /₹|સહી/.test(h)), v);
  await a.click('#prt [data-act="a4-opt"][data-k="gangs"][data-v="gM"]');
  v = await day();
  ok('Arvind (and the loose labourer) alone: their lines and a total of the chosen', !v.rows.some((r) => /Abhesingbhai/.test(r)) && v.rows.some((r) => /^grp:Arvind — ભરાઈ/.test(r)) && /^tot:કુલ \(પસંદ કરેલી ગેંગ\)/.test(v.rows[v.rows.length - 1]), v.rows);
  await a.evaluate(() => {
    localStorage.removeItem('ct_a4o');
    closeA4(true);
  });

  // ---------- a paper line with class "sub" keeps the paper's letters ----------
  await a.evaluate(go('hajri', { ym: '2026-11', hw: '', hg: '', grid: true }));
  await a.evaluate(() => openA4('grid'));
  await a.waitForSelector('#prt .pg');
  v = await a.evaluate(() => {
    const cs = (sel) => getComputedStyle(document.querySelector(sel));
    return { sub: cs('#prt table.pt tr.sub td').fontSize, row: cs('#prt table.pt.mus tbody tr:not(.grp):not(.sub):not(.tot) td').fontSize, w: cs('#prt table.pt tr.sub td').fontWeight };
  });
  ok('a "sub" line is in the paper\'s letter size, not the app\'s 13 px bold', v.sub === v.row && v.w === '400', v);
  // the share-PDF picture is made from the same paper
  const pdf = await a.evaluate(async () => (await a4Blob()).size);
  ok('the PDF to send is made', pdf > 50000, pdf);
  await a.evaluate(() => closeA4(true));

  ok('no script errors', errs.length === 0, errs);
  await browser.close();
  site.close();
  console.log('\n' + pass + ' v1.5.4 checks passed');
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
