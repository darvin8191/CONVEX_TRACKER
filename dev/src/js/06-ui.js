/* ---------- UI state ---------- */
const UI = {
  view: 'kharch',
  site: '',
  date: todayISO(),
  ym: todayISO().slice(0, 7),
  grid: false,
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
