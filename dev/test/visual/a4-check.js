// Do the A4 papers say what the app says? Every paper is built for the whole lifecycle TEST site (every month, tab,
// party, gang, labourer and cash account) and its figures are compared with the screen it belongs to and with the app's
// own account functions. The app's screens themselves are checked against an independent calculation by test/life.
//   node test/visual/a4-check.js            (MUT=1 spoils one figure on purpose: the check must then fail)
'use strict';
const http = require('http');
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');
const PWA = path.resolve(__dirname, '..', '..');
const DIST = path.join(PWA, 'dist');
const A = JSON.parse(fs.readFileSync(path.join(PWA, 'test', 'life', 'actuals.json'), 'utf8'));
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.json': 'application/json', '.png': 'image/png', '.woff2': 'font/woff2' };
const srv = http
  .createServer((req, res) => {
    let p = decodeURIComponent(req.url.split('?')[0]).replace('/CONVEX_TRACKER', '');
    if (p.endsWith('/')) p += 'index.html';
    const f = path.join(DIST, p);
    if (!f.startsWith(DIST) || !fs.existsSync(f)) return res.writeHead(404).end();
    res.writeHead(200, { 'Content-Type': MIME[path.extname(f)] || 'application/octet-stream' }).end(fs.readFileSync(f));
  })
  .listen(8194);

/* runs inside the page */
function inPage(SITE, MUT) {
  const out = { n: 0, bad: [], parts: {} };
  let part = '';
  const eq = (what, a, b) => {
    out.n++;
    out.parts[part] = (out.parts[part] || 0) + 1;
    if (a !== b && out.bad.length < 60) out.bad.push(part + ' | ' + what + ' | paper: ' + JSON.stringify(a) + ' | app: ' + JSON.stringify(b));
  };
  const near = (what, a, b) => eq(what, Math.round(a * 100), Math.round(b * 100)); // to the paisa
  /** hajri is shown with two decimals (1 + 2.5 h of OT = 1.3125 shows as 1.31), so `lines` shown figures may add up to
   *  half a hundredth each beside the exact total: that much is allowed, not more */
  const about = (what, a, b, lines) => eq(what, Math.abs(a - b) <= 0.005 * lines + 0.0051, true);
  const txt = (el) => (el ? el.textContent.replace(/\s+/g, ' ').trim() : '');
  /** a printed amount ("−₹20,47,426.56", "+1,234", "ગણી 13,893.00", "આપવાના 2,19,000") → a number, signed */
  const num1 = (s) => {
    s = String(s).replace(/,/g, '');
    const m = s.match(/([−-])?\s*[+]?\s*₹?\s*(\d+(?:\.\d+)?)/);
    return m ? (m[1] ? -1 : 1) * Number(m[2]) : null;
  };
  /** the way the screens round an amount to the rupee, as text without a + */
  const scr = (n) => money(n);
  const scrNorm = (s) => String(s).replace(/\+/g, '').replace(/\s+/g, ' ').trim();
  /** a paper's text with every amount rounded as the screen rounds it */
  const paperNorm = (s, onlyRs) =>
    scrNorm(
      String(s).replace(/([−-])?([+])?(₹)?(\d[\d,]*(?:\.\d+)?)/g, (m, neg, plus, rs, d) => {
        if (onlyRs && !rs) return m; // a count of hajri is not money: it is not rounded
        const v = (neg ? -1 : 1) * Number(d.replace(/,/g, ''));
        return rs ? money(v) : (neg ? '−' : '') + NF.format(Math.round(Math.abs(r2(v))));
      }),
    );
  const kvOf = (doc) => (doc.blocks.find((b) => b.k === 'kv') || { items: [] }).items;
  const tables = (doc) => doc.blocks.filter((b) => b.k === 'table');
  const cellText = (c) => (c == null ? '' : typeof c === 'object' ? (c.t != null ? String(c.t) : String(c.h || '').replace(/<[^>]+>/g, '')) : String(c));
  const months = [];
  for (let ym = '2025-01'; ym <= '2026-12'; ym = addMonths(ym, 1)) months.push(ym);
  const go = (view, ui) => {
    closeAllSheets();
    UI.view = view;
    Object.assign(UI, ui || {});
    render();
  };

  /* ---- ખર્ચ: every month and every tab, and the whole period ---- */
  part = 'kharch';
  const kharchOne = (label) => {
    const doc = docKharch();
    const tiles = Array.from(document.querySelectorAll('#vc > .kpis .kpi')).map((k) => [txt(k.querySelector('.l')), scrNorm(txt(k.querySelector('.v')))]);
    const kv = kvOf(doc);
    eq(label + ' tiles', kv.length, tiles.length);
    kv.forEach((it, i) => {
      if (!tiles[i]) return;
      eq(label + ' tile label ' + i, it[0], tiles[i][0]);
      eq(label + ' tile ' + it[0], paperNorm(it[1]), tiles[i][1]);
    });
    const tb = tables(doc)[0];
    const rows = tb ? tb.rows.filter((r) => r.cls !== 'grp') : [];
    const grp = tb ? tb.rows.filter((r) => r.cls === 'grp') : [];
    const its = Array.from(document.querySelectorAll('#vc .list .it'));
    const all = kharchSel().rows.length;
    eq(label + ' entries', rows.length, all);
    if (all <= 400) {
      eq(label + ' entries on screen', rows.length, its.length);
      const sAmt = its.map((it) => scrNorm(txt(it.querySelector('.amt'))).replace(/₹/g, '')).reverse(); // the screen lists newest first
      rows.forEach((r, i) => eq(label + ' amount ' + i, paperNorm(cellText(r.c[3])), sAmt[i]));
      const sDay = Array.from(document.querySelectorAll('#vc .dayhdr')).map((d) => scrNorm(Array.from(d.querySelectorAll('.num')).map(txt).join(' '))).reverse();
      eq(label + ' days', grp.length, sDay.length);
      // a day line on paper: "+in   −out"; on the screen: "+₹in −₹out"
      grp.forEach((g, i) => eq(label + ' day total ' + i, paperNorm(cellText(g.c[1])).replace(/\s+/g, ' '), String(sDay[i] || '').replace(/₹/g, '')));
    }
  };
  for (const ym of months)
    for (const kt of ['', 'exp', 'mat', 'lab', 'pay', 'inc', 'loan', 'dep', 'oth']) {
      go('kharch', { site: SITE, rym: ym, kt, kc: '' });
      UI.f.range = 'month';
      UI.f.q = '';
      UI.f.unv = false;
      render();
      if (UI.kt !== kt) continue;
      kharchOne(ym + '/' + (kt || 'all'));
    }
  for (const kt of ['', 'exp', 'mat', 'lab', 'pay', 'inc', 'loan', 'dep', 'oth']) {
    go('kharch', { site: SITE, kt, kc: '' });
    UI.f.range = 'all';
    render();
    kharchOne('all/' + (kt || 'all'));
  }
  go('kharch', { site: '', kt: '', kc: '' }); // all sites together
  UI.f.range = 'all';
  render();
  kharchOne('every site');
  UI.f.range = 'month';

  /* ---- પાર્ટી: every party's account, and the list ---- */
  part = 'ledger';
  for (const p of parties()) {
    go('party', { site: SITE, party: p.id, pk: '' });
    const doc = docLedger(p.id);
    const b = partyBal(p.id);
    const tb = tables(doc).slice(-1)[0];
    const its = Array.from(document.querySelectorAll('#vc > .list > .it')).reverse(); // the screen lists newest first
    const rows = tb && tb.cols[0].l === 'તારીખ' ? tb.rows : [];
    eq(p.n + ' entries', rows.length, its.length);
    rows.forEach((r, i) => {
      const it = its[i];
      if (!it) return;
      eq(p.n + ' amount ' + i, paperNorm(cellText(r.c[3])), scrNorm(txt(it.querySelector('.amt'))).replace('₹', ''));
      if (p.k !== 'client') eq(p.n + ' balance ' + i, paperNorm(cellText(r.c[4])), scrNorm(txt(it.lastElementChild.querySelector('.small'))).replace('₹', ''));
    });
    if (p.k !== 'client' && rows.length) {
      const last = num1(cellText(rows[rows.length - 1].c[4])) * (/લેવાના/.test(cellText(rows[rows.length - 1].c[4])) ? -1 : 1);
      near(p.n + ' closing balance', last, r2(b.bill + b.lin - b.pay - b.lrep - b.lout - b.dep + b.lrec + b.depr));
    }
    eq(p.n + ' status', doc.blocks[0].items[3][1], partyBalText(p).t);
    const kv = kvOf(doc);
    if (p.k === 'vendor' || p.k === 'mukadam') {
      near(p.n + ' bills', num1(kv[0][1]), b.bill);
      near(p.n + ' paid', num1(kv[1][1]), b.pay);
      near(p.n + ' cash', num1(kv[2][1]), b.exp);
      near(p.n + ' due', num1(kv[3][1]), Math.abs(b.owe));
    } else if (p.k === 'lender') {
      near(p.n + ' lin', num1(kv[0][1]), b.lin);
      near(p.n + ' lrep', num1(kv[1][1]), b.lrep);
      near(p.n + ' lout', num1(kv[2][1]), b.lout);
      near(p.n + ' lrec', num1(kv[3][1]), b.lrec);
    } else {
      const c = clientSummary(p.id);
      near(p.n + ' gross', num1(kv[0][1]), c.gross);
      near(p.n + ' net', num1(kv[1][1]), c.net);
      const tiles = Array.from(document.querySelectorAll('#vc .card .kpis .kpi')).map((k) => [txt(k.querySelector('.l')), scrNorm(txt(k.querySelector('.v')))]);
      for (const t of tiles) {
        const m = kv.find((x) => x[0] === t[0]);
        eq(p.n + ' tile ' + t[0], m ? paperNorm(m[1]) : null, t[1]);
      }
    }
  }
  part = 'parties';
  for (const pk of ['', 'vendor', 'mukadam', 'client', 'lender']) {
    go('party', { party: '', pk });
    UI.f.pq = '';
    render();
    if (UI.pk !== pk) continue;
    const doc = docParties();
    const tiles = Array.from(document.querySelectorAll('#vc > .kpis .kpi .v')).map((v) => scrNorm(txt(v)));
    kvOf(doc)
      .slice(0, 3)
      .forEach((it, i) => eq(pk + ' tile ' + it[0], paperNorm(it[1]), tiles[i]));
    const its = Array.from(document.querySelectorAll('#vc > .list > .it'));
    const tb = tables(doc)[0];
    eq(pk + ' parties', tb ? tb.rows.length : 0, its.length);
    (tb ? tb.rows : []).forEach((r, i) => its[i] && eq(pk + ' line ' + i, cellText(r[3]), txt(its[i].querySelector('.t2'))));
  }

  /* ---- હાજરી: the month register of every month, a day sheet of every 3rd day ---- */
  part = 'grid';
  for (const ym of months) {
    go('hajri', { site: SITE, ym, hw: '', hg: '', grid: true });
    const doc = docGrid();
    const G = gridRows(curSite(), ym, '');
    const tb = tables(doc)[0];
    const trs = Array.from(document.querySelectorAll('#vc table.grid tbody tr:not(.grp):not(.gsum)'));
    const rows = tb ? tb.rows.filter((r) => !['tot', 'grp', 'sub'].includes(r.cls)) : []; // a gang's heading, its total and its balance line are not rows of a name
    eq(ym + ' lines', rows.length, trs.length);
    rows.forEach((r, i) => {
      const tds = Array.from(trs[i].children).map(txt);
      const mine = r.c.map(cellText);
      eq(ym + ' name ' + i, mine[0], tds[0]);
      for (let d = 1; d <= G.days.length; d++) eq(ym + ' ' + mine[0] + ' day ' + d, mine[d], tds[d]);
      eq(ym + ' ' + mine[0] + ' days', mine[G.days.length + 1], tds[G.days.length + 1]);
      const g = G.rows[i];
      near(ym + ' ' + mine[0] + ' earned', r.c[G.days.length + 2], g.earned);
      if (g.paid != null) {
        near(ym + ' ' + mine[0] + ' paid', r.c[G.days.length + 3], g.paid);
        near(ym + ' ' + mine[0] + ' baki', r.c[G.days.length + 4], g.baki);
      } else eq(ym + ' ' + mine[0] + ' in gang', cellText(r.c[G.days.length + 3]), 'ગેંગ ખાતામાં');
    });
    const tiles = Array.from(document.querySelectorAll('#vc > .kpis .kpi .v')).map((v) => scrNorm(txt(v)));
    kvOf(doc)
      .slice(0, tiles.length) // the paper of one gang also has its balance before and after the month
      .forEach((it, i) => eq(ym + ' tile ' + it[0], paperNorm(it[1], true), tiles[i]));
    // the gangs, one after another: each gang's lines together, its account line last
    if (G.groups) {
      eq(ym + ' groups cover the rows', G.groups.reduce((s, g) => s + g.to - g.from, 0), G.rows.length);
      for (const gr of G.groups) {
        const part = G.rows.slice(gr.from, gr.to);
        if (gr.id !== LOOSE) eq(ym + ' ' + gr.label + ' only its own', part.every((r) => (r.kind === 'gang' ? r.id === gr.id : S.rec.get(r.id).g === gr.id)), true);
        if (gr.acct >= 0) eq(ym + ' ' + gr.label + ' account line last', gr.acct, gr.to - 1);
      }
    }
    if (rows.length) {
      const t = tb.rows[tb.rows.length - 1].c;
      eq(ym + ' total days', cellText(t[1]), num(G.tot.days));
      near(ym + ' total earned', t[2], G.tot.earned);
      near(ym + ' total paid', t[3], G.tot.paid);
    }
  }
  part = 'day';
  let dn = 0;
  for (let d = '2025-01-02'; d <= '2026-12-13'; d = addDays(d, 3)) {
    go('hajri', { site: SITE, date: d, hw: '', hg: '', grid: false });
    const doc = docHajriDay();
    const tiles = Array.from(document.querySelectorAll('#vc > .kpis .kpi .v')).map((v) => scrNorm(txt(v)));
    if (tiles.length) kvOf(doc).forEach((it, i) => eq(d + ' tile ' + it[0], paperNorm(it[1], true), tiles[i]));
    const tb = tables(doc)[0];
    if (!tb) continue;
    dn++;
    // the gang lines of the overview show each gang's hajri of the day
    const scrG = new Map(Array.from(document.querySelectorAll('#vc .list .it[data-act="hg"]')).map((it) => [txt(it.querySelector('.t1')).replace(/\s*બંધ$/, ''), txt(it.querySelector('.amt'))]));
    for (const r of tb.rows.filter((x) => x.cls === 'grp')) {
      const name = cellText(r.c[0]).split(' — ').slice(0, -1).join(' — ');
      if (scrG.has(name)) eq(d + ' ' + name + ' hajri', cellText(r.c[1]), scrG.get(name));
    }
    // the names add up to their gang, the gangs to the site
    let sumH = 0,
      sumE = 0,
      sumN = 0,
      gH = 0,
      gE = 0,
      gN = 0,
      cur = null;
    const close = () => {
      if (!cur) return;
      about(d + ' ' + cellText(cur.c[0]).slice(0, 30) + ' names add up (hajri)', gH, Number(cellText(cur.c[1])), gN);
      if (typeof cur.c[3] === 'number') near(d + ' ' + cellText(cur.c[0]).slice(0, 30) + ' names add up (wage)', gE, cur.c[3]);
    };
    for (const r of tb.rows) {
      if (r.cls === 'grp') {
        close();
        cur = r;
        gH = 0;
        gE = 0;
        gN = 0;
      } else if (r.cls === 'tot') {
        close();
        cur = null;
        about(d + ' site hajri', Number(cellText(r.c[1])), sumH, sumN);
        if (typeof r.c[3] === 'number') near(d + ' site wage is the tile', r.c[3], num1(kvOf(doc)[1][1]));
      } else {
        const h = Number(cellText(r.c[4])) || 0;
        gH += h;
        sumH += h;
        gN++;
        sumN++;
        if (typeof r.c[6] === 'number') {
          gE += r.c[6];
          sumE += r.c[6];
        }
      }
    }
    close();
  }
  eq('day sheets built (' + dn + ')', dn > 100, true);

  /* ---- ગેંગ, મજૂર, supervisor cash: the account on paper against the app's account ---- */
  part = 'gang';
  for (const g of gangsAll()) {
    const doc = docGang(g.id);
    const st = gangStats(g.id);
    const mt = tables(doc)[0];
    if (mt && mt.cols[0].l === 'મહિનો') {
      const rows = mt.rows.filter((r) => r.cls !== 'tot');
      const sum = (i) => rows.reduce((s, r) => s + r.c[i], 0);
      near(g.n + ' months: by hajri', sum(2), st.byAtt);
      near(g.n + ' months: by measure', sum(3), st.byMapa);
      near(g.n + ' months: earned', sum(4), st.earned);
      near(g.n + ' months: advances', sum(5), st.upad);
      near(g.n + ' months: settled', sum(6), st.settle);
      near(g.n + ' months: closing balance', rows[rows.length - 1].c[7], st.baki);
      about(g.n + ' months: hajri', rows.reduce((s, r) => s + Number(cellText(r.c[1]).replace(/,/g, '')), 0), st.days, rows.length);
    } else eq(g.n + ' has no account lines', !!(st.days || st.earned || st.paid || st.byMapa), false);
    const et = tables(doc).find((t) => t.cols[1] && t.cols[1].l === 'પ્રકાર' && t.cols[0].l === 'તારીખ');
    if (et) {
      const tot = et.rows.reduce((s, r) => s + num1(cellText(r.c[4])), 0);
      near(g.n + ' entries add up', tot, st.upad + st.settle + (function () {
        let m = 0;
        const mem = new Set(gangMembers(g.id).map((l) => l.id));
        for (const r of S.rec.values()) if (!r.x && r.t === 'mapa' && (r.g === g.id || (r.l && mem.has(r.l)))) m += r.a || 0;
        return m;
      })());
    }
    const kv = kvOf(doc);
    near(g.n + ' earned', num1(kv[1][1]), st.earned);
    near(g.n + ' advances', num1(kv[2][1]), st.upad);
    near(g.n + ' settled', num1(kv[3][1]), st.settle);
    near(g.n + ' balance', num1(kv[4][1]), Math.abs(st.baki));
    // and the gang's own screen
    go('hajri', { site: g.s, date: '2026-12-13', hw: g.wk || 'chut', hg: g.id, grid: false });
    const bk = Array.from(document.querySelectorAll('#vc .gcard .kpi')).find((k) => /બાકી \(કુલ\)/.test(txt(k.querySelector('.l'))));
    if (bk) eq(g.n + ' balance on its screen', scr(st.baki), scrNorm(txt(bk.querySelector('.v'))));
  }
  part = 'labourer';
  for (const l of labsAll()) {
    const doc = docLab(l.id);
    const a = labStats(l.id);
    const mt = tables(doc)[0];
    if (mt && mt.cols[0].l === 'મહિનો') {
      const rows = mt.rows.filter((r) => r.cls !== 'tot');
      const sum = (i) => rows.reduce((s, r) => s + r.c[i], 0);
      near(l.n + ' months: earned', sum(2), a.earned);
      near(l.n + ' months: advances', sum(3), a.upad);
      near(l.n + ' months: settled', sum(4), a.settle);
      near(l.n + ' months: closing balance', rows[rows.length - 1].c[5], a.baki);
    }
    const kv = kvOf(doc);
    eq(l.n + ' hajri', kv[0][1], num(a.days));
    near(l.n + ' earned', num1(kv[1][1]), a.earned);
    near(l.n + ' balance', num1(kv[4][1]), Math.abs(a.baki));
  }
  part = 'cash account';
  for (const p of payers()) {
    const doc = docPool(p.id);
    const st = poolStatement(p.id);
    const tb = tables(doc)[0];
    if (tb && tb.cols[0].l === 'તારીખ' && st.moves.length) {
      const rows = tb.rows.filter((r) => !r.cls);
      eq(p.n + ' lines', rows.length, st.moves.length);
      near(p.n + ' got', rows.reduce((s, r) => s + (num1(cellText(r.c[3])) || 0), 0), st.got);
      near(p.n + ' spent', rows.reduce((s, r) => s + (num1(cellText(r.c[4])) || 0), 0), st.spent);
      near(p.n + ' closing', num1(cellText(rows[rows.length - 1].c[5])), st.total);
    }
    closeAllSheets();
    sheetPool(p.id);
    const tiles = Array.from(document.querySelectorAll('#sheets .kpis .kpi')).map((k) => [txt(k.querySelector('.l')).replace(/ \(.*$/, ''), scrNorm(txt(k.querySelector('.v')))]);
    for (const t of tiles) {
      const m = kvOf(doc).find((x) => x[0] === t[0]);
      eq(p.n + ' tile ' + t[0], m ? paperNorm(m[1]) : null, t[1]);
    }
    closeAllSheets();
  }

  /* ---- રિપોર્ટ: read off the screen, so every figure and every table cell must be there, word for word ---- */
  part = 'report';
  for (const ym of months)
    for (const rs of ['', 'cash', 'lab', 'mat', 'party', 'ra']) {
      go('report', { site: SITE, rym: ym, rs });
      const doc = docReport();
      const kvAll = doc.blocks.filter((b) => b.k === 'kv').flatMap((b) => b.items.map((x) => x[0] + '=' + x[1]));
      for (const k of document.querySelectorAll('#vc .kpi')) eq(ym + '/' + rs + ' tile', kvAll.includes(txt(k.querySelector('.l')) + '=' + txt(k.querySelector('.v'))), true);
      const cells = new Set(tables(doc).flatMap((t) => t.rows.flatMap((r) => (r.c || r).flatMap((c) => (c && typeof c === 'object' ? [c.t, c.s] : [c])))).filter(Boolean));
      for (const td of document.querySelectorAll('#vc table.rep tbody td')) {
        const small = td.querySelector('.small');
        let main = '';
        for (const nd of td.childNodes) if (nd !== small) main += nd.textContent;
        main = pText(main.replace(/\s+/g, ' ').trim());
        if (main) eq(ym + '/' + rs + ' cell', cells.has(main), true);
      }
      eq(ym + '/' + rs + ' tables', tables(doc).filter((t) => t.cols[0].l !== 'વિગત').length, document.querySelectorAll('#vc table.rep').length);
    }
  if (MUT) {
    // spoil one figure of one paper on purpose
    part = 'self-test';
    go('kharch', { site: SITE, rym: '2025-06', kt: '', kc: '' });
    const real = window.pRs;
    window.pRs = (n, s) => real(n + 1, s);
    try {
      const tiles = Array.from(document.querySelectorAll('#vc > .kpis .kpi')).map((k) => scrNorm(txt(k.querySelector('.v'))));
      kvOf(docKharch()).forEach((it, i) => eq('spoiled tile ' + it[0], paperNorm(it[1]), tiles[i]));
    } finally {
      window.pRs = real;
    }
  }
  return out;
}

(async () => {
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, timezoneId: 'Asia/Kolkata', locale: 'en-IN' });
  const page = await ctx.newPage();
  const errs = [];
  page.on('pageerror', (e) => errs.push(e.message));
  await page.clock.install({ time: require('./now')(A) });
  await page.goto('http://localhost:8194/CONVEX_TRACKER/');
  await page.waitForFunction(() => typeof S !== 'undefined' && S.loaded);
  const recs = A.store.filter((r) => r.t !== 'pbal');
  for (let i = 0; i < recs.length; i += 400)
    await page.evaluate((rs) => {
      for (const r of rs) putLocal(r, { silent: true, u: r.u });
    }, recs.slice(i, i + 400));
  const res = await page.evaluate(([fn, site, mut]) => new Function('return (' + fn + ')')()(site, mut), [inPage.toString(), A.site, !!process.env.MUT]);
  console.log('A4 papers against the app:', res.n, 'comparisons,', res.bad.length, 'mismatches' + (res.bad.length >= 60 ? ' (first 60 shown)' : ''));
  console.log(
    '  ' +
      Object.entries(res.parts)
        .map(([k, v]) => k + ' ' + v)
        .join(' · '),
  );
  for (const b of res.bad.slice(0, 25)) console.log('  ✗', b);
  if (errs.length) console.log('page errors:', errs.slice(0, 5));
  await browser.close();
  srv.close();
  process.exit(res.bad.length || errs.length ? 1 : 0);
})();
