// Read-only scrapers injected into the app page: they set the UI state the way the buttons do, render, and read the text.
window.LF = {
  txt(el) {
    return el ? el.textContent.replace(/\s+/g, ' ').trim() : '';
  },
  kpis(root) {
    const o = {};
    for (const k of (root || document).querySelectorAll('.kpi')) o[LF.txt(k.querySelector('.l'))] = LF.txt(k.querySelector('.v'));
    return o;
  },
  rows(root) {
    return [...root.querySelectorAll('tbody tr')].map((tr) => [...tr.children].map((td) => LF.txt(td)));
  },
  go(view, ui) {
    closeAllSheets();
    if (location.hash !== '#' + view) location.hash = '#' + view;
    UI.view = view;
    Object.assign(UI, ui || {});
    render();
  },
  report(site, ym, rs) {
    LF.go('report', { site, rym: ym, rs });
    return [...document.querySelectorAll('#vc .card')].map((c) => ({
      h2: LF.txt(c.querySelector('h2')),
      kpis: LF.kpis(c),
      rows: c.querySelector('table') ? LF.rows(c) : [],
      items: [...c.querySelectorAll('.it')].map((it) => ({ id: it.dataset.id || it.dataset.p || '', t1: LF.txt(it.querySelector('.t1')), t2: LF.txt(it.querySelector('.t2')), amt: LF.txt(it.querySelector('.amt')) })),
    }));
  },
  labTable(site, ym) {
    LF.go('report', { site, rym: ym, rs: 'lab' });
    const t = document.querySelector('#vc table.rep');
    return t ? [...t.querySelectorAll('tbody tr')].map((tr) => [...tr.children].map((td) => LF.txt(td))) : [];
  },
  cashbook(key, ym) {
    LF.go('report', { site: '', rym: ym, rs: 'cash', rpool: key });
    const card = [...document.querySelectorAll('#vc .card')].find((c) => /^રોજમેળ/.test(LF.txt(c.querySelector('h2'))));
    if (!card || !card.querySelector('table')) return { open: null, rows: [] };
    const rows = LF.rows(card);
    return { open: rows[0][3], rows: rows.slice(1).map((r) => ({ d: r[0], amt: r[2], run: r[3] })) };
  },
  kharch(site, range, ym, kt, kc) {
    LF.go('kharch', { site, rym: ym, kt, kc: kc || '' });
    UI.f.range = range;
    UI.f.q = '';
    UI.f.unv = false;
    render();
    const chips = (sel, act) => {
      const o = {};
      for (const c of document.querySelectorAll('#vc ' + sel + ' .chip[data-act="' + act + '"]')) o[c.dataset.k] = Number(LF.txt(c.querySelector('.cnt')) || NaN);
      return o;
    };
    return {
      t1: chips('.tabs1', 'kt'),
      t2: chips('.tabs2', 'kc'),
      kpis: LF.kpis(document.querySelector('#vc > .kpis') || document.createElement('div')),
      n: document.querySelectorAll('#vc .it[data-act="tx-edit"]').length,
      ids: [...document.querySelectorAll('#vc .it[data-act="tx-edit"]')].map((it) => it.dataset.id),
      kt: UI.kt,
      kc: UI.kc,
    };
  },
  partyTab(pk) {
    LF.go('party', { party: '', pk });
    UI.f.pq = '';
    render();
    return {
      items: [...document.querySelectorAll('#vc .it[data-act="party-open"]')].map((it) => ({ id: it.dataset.id, t2: LF.txt(it.querySelector('.t2')) })),
      kpis: LF.kpis(document.querySelector('#vc > .kpis') || document.createElement('div')),
    };
  },
  ledger(pid) {
    LF.go('party', { party: pid });
    const h = document.querySelector('#vc .card h2.big');
    const out = {
      head: LF.txt(h && h.nextElementSibling),
      kpis: LF.kpis(document.querySelector('#vc')),
      rows: [...document.querySelectorAll('#vc .list .it[data-act="tx-edit"]')].map((it) => ({ id: it.dataset.id, d: LF.txt(it.querySelector('.t1 .small')), amt: LF.txt(it.querySelector('.amt')), run: LF.txt(it.lastElementChild.querySelector('.small')) })),
      gangs: [...document.querySelectorAll('#vc [data-act="hg"]')].map((x) => LF.txt(x)).join(' | '),
    };
    UI.party = '';
    return out;
  },
  overview(site, d) {
    LF.go('hajri', { site, date: d, hw: '', hg: '', grid: false });
    return {
      kpis: LF.kpis(document.querySelector('#vc > .kpis') || document.createElement('div')),
      rows: [...document.querySelectorAll('#vc .list button.it[data-act="hg"]')].map((b) => ({ g: b.dataset.g, t2: LF.txt(b.querySelector('.t2')), amt: LF.txt(b.querySelector('.amt')) })),
    };
  },
  gangPage(site, g, d) {
    const gg = gangOf(g);
    LF.go('hajri', { site, date: d, hw: gg.wk, hg: g, grid: false });
    return {
      hg: UI.hg,
      kp: [...document.querySelectorAll('#vc .gcard .kpi')].map((k) => ({ l: LF.txt(k.querySelector('.l')), v: LF.txt(k.querySelector('.v')) })),
      note: LF.txt(document.querySelector('#vc .gcard .note')),
      chip: [...document.querySelectorAll('.tabs2 .chip')].map((c) => LF.txt(c)),
      sub: LF.txt(document.querySelector('#vc .gcard .gh .small')),
    };
  },
  grid(site, ym) {
    LF.go('hajri', { site, ym, hw: '', hg: '', grid: true });
    const out = {
      kpis: LF.kpis(document.querySelector('#vc > .kpis') || document.createElement('div')),
      rows: [...document.querySelectorAll('#vc table.grid tbody tr:not(.grp):not(.gsum)')].map((tr) => { // a gang's heading and total lines are not rows of a name
        const b = tr.querySelector('td.nm button');
        return { id: b.dataset.l || b.dataset.g, kind: b.dataset.l ? 'lab' : 'gang', tds: [...tr.children].map((td) => LF.txt(td)) };
      }),
    };
    UI.grid = false;
    return out;
  },
  matReg(site, ym) {
    LF.go('report', { site, rym: ym, rs: 'mat' });
    const card = document.querySelector('#vc .card');
    const t = card && card.querySelector('table');
    return { h2: LF.txt(card && card.querySelector('h2')), rows: t ? LF.rows(card) : [] };
  },
  poolcard() {
    LF.go('kharch', { kt: '', kc: '' });
    const c = document.querySelector('.poolcard');
    if (!c) return null;
    const smalls = [...c.querySelectorAll('.small')].map((e) => LF.txt(e));
    return {
      kpis: LF.kpis(c),
      other: smalls.find((s) => /^બીજે:/.test(s)) || '',
      count: smalls.find((s) => /^છેલ્લી ગણતરી/.test(s)) || '',
      unacked: [...c.querySelectorAll('[data-act="pool-ack"]')].map((b) => b.dataset.id),
      text: LF.txt(c),
    };
  },
  statement() {
    closeAllSheets();
    sheetPool(myPool());
    const b = topSheet().querySelector('.sh-b');
    const o = { kpis: LF.kpis(b), rows: LF.rows(b), text: LF.txt(b) };
    closeAllSheets();
    return o;
  },
};
