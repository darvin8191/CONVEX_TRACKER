/* ---------- UI state ---------- */
const UI = {
  view: 'kharch',
  site: '',
  date: todayISO(),
  ym: todayISO().slice(0, 7),
  grid: false,
  hw: '', // હાજરી: open kind of work ('' = all, '_loose' = labourers in no gang)
  hg: '', // હાજરી: open gang
  kt: '', // ખર્ચ: open type tab
  kc: '', // ખર્ચ: open category / item / work tab
  pk: '', // પાર્ટી: open kind tab
  rs: '', // રિપોર્ટ: open section
  f: { range: 'month', type: '', q: '' },
  rym: todayISO().slice(0, 7),
  rpool: '',
  party: '',
  outdoor: false,
  sheets: [],
};
function allowedViews() {
  if (!isMember()) return ['hajri', 'kharch', 'party', 'report'];
  const v = [];
  if (can('att') || can('upad')) v.push('hajri');
  if (memberTypes().length) v.push('kharch');
  if (can('loan')) v.push('party'); // his own lenders: the loans he noted himself, nobody else's
  if (can('rep')) v.push('report'); // the figures of his own sites only: nothing else reaches his phone
  return v.length ? v : ['kharch'];
}
function curSite() {
  return UI.site ? siteOf(UI.site) : null;
}
function siteCol(s) {
  const c = SITE_COLS[(s && s.col) || 0] || SITE_COLS[0];
  return { bg: c[0], fg: c[1] };
}
function setSite(id) {
  UI.site = id;
  S.meta.site = id;
  persistMeta();
  render();
}
function go(v) {
  if (location.hash !== '#' + v) location.hash = '#' + v;
  else {
    UI.view = v;
    render();
  }
}
window.addEventListener('hashchange', () => {
  const v = location.hash.replace('#', '');
  if (allowedViews().includes(v)) {
    UI.view = v;
    S.meta.view = v;
    persistMeta();
    render();
  }
});
