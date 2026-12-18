/* ---------- rendering ---------- */
function render() {
  if (!S.loaded) return;
  if (!allowedViews().includes(UI.view)) UI.view = allowedViews()[0];
  if (UI.site && !siteOf(UI.site)) UI.site = '';
  if (isMember() && !UI.site && sites(true)[0]) UI.site = sites(true)[0].id; // a member always works inside one of his sites
  renderTop();
  renderTabs();
  const vc = $('#vc');
  let html = '';
  try {
    html = ({ hajri: viewHajri, kharch: viewKharch, party: viewParty, report: viewReport }[UI.view] || viewKharch)();
  } catch (e) {
    html = '<div class="card"><div class="err">Render error: ' + esc(e.message) + '</div></div>';
    console.error(e);
  }
  vc.innerHTML = html;
  const fab = $('#fab');
  fab.classList.toggle('hid', !sites().length || (isMember() && ((UI.view === 'hajri' && !can('att')) || (UI.view === 'report' && !memberTypes().length && !can('att')))));
  renderBadge();
  afterRender();
}
/** A KPI value never hides digits behind "…": a long one gets a smaller font; two amounts ("₹8,325 / ₹1,800") that
 *  still do not fit go on two lines (the break is only at the spaces, never inside a number). */
function fitKpis(root) {
  const rg = document.createRange();
  for (const el of $$('.kpi .v', root || document)) {
    el.style.fontSize = '';
    el.style.whiteSpace = '';
    const big = parseFloat(getComputedStyle(el).fontSize) || 22;
    // even a fraction of a pixel more shows "…": scrollWidth is a whole number and misses it ("₹30,500 / ₹35,0…"), so the
    // letters themselves are measured against the box
    const over = () => {
      if (el.scrollWidth > el.clientWidth) return true;
      rg.selectNodeContents(el);
      return rg.getBoundingClientRect().width > el.getBoundingClientRect().width + 0.05;
    };
    let fs = big;
    while (over() && fs > 16) el.style.fontSize = --fs + 'px';
    if (over() && /\s/.test(el.textContent.trim())) {
      el.style.whiteSpace = 'normal';
      fs = Math.min(fs, big - 4);
      el.style.fontSize = fs + 'px';
    }
    while (over() && fs > 12) el.style.fontSize = --fs + 'px';
  }
}
let fitT = 0;
window.addEventListener('resize', () => {
  clearTimeout(fitT);
  fitT = setTimeout(() => fitKpis(), 150);
});
function afterRender() {
  fitKpis($('#vc'));
  const q = $('#q');
  if (q && UI.fq) {
    q.value = UI.f.q;
    q.focus();
    const l = q.value.length;
    try {
      q.setSelectionRange(l, l);
    } catch (e) {}
  }
}
function renderTop() {
  const s = curSite();
  const el = $('#sitechip');
  if (s) {
    const c = siteCol(s);
    el.innerHTML =
      '<span class="code" style="background:' +
      c.bg +
      ';color:' +
      c.fg +
      '">' +
      esc(s.code || '•') +
      '</span><span class="nm">' +
      esc(s.n) +
      '</span><span class="car">' +
      icon('caret') +
      '</span>';
  } else
    el.innerHTML =
      '<span class="code" style="background:var(--neu-bg)">ALL</span><span class="nm">' +
      (sites().length ? 'બધી sites' : isMember() ? 'Site મળી નથી' : 'Site ઉમેરો') +
      '</span><span class="car">' +
      icon('caret') +
      '</span>';
}
function renderTabs() {
  const allowed = allowedViews();
  let n = 0;
  $$('#tabs a').forEach((a) => {
    const show = allowed.includes(a.dataset.v);
    a.classList.toggle('on', a.dataset.v === UI.view);
    a.hidden = !show;
    if (show) a.style.order = 2 * n++;
  });
  // the "+" stands in the middle of an even number of tabs (2 + 2, 1 + 1), else at the end, under the right thumb
  const fab = $('#fab');
  if (fab) fab.style.order = n % 2 === 0 && n ? n - 1 : 2 * n;
}
/** The sync cell of the strip: what state it is in, and under it when this device last synced. */
function renderBadge() {
  const b = $('#badge');
  if (!b) return;
  const n = Sync.dirty.size;
  const set = (cls, ic, txt) => {
    const cloud = !!Sync.cfg();
    const last = !cloud ? '' : Sync.lastOk ? 'છેલ્લે ' + fmtWhen(Sync.lastOk) : 'હજી sync બાકી';
    b.className = 'badge ' + cls;
    b.innerHTML = '<span class="b1">' + (ic ? icon(ic) : '') + '<span>' + txt + '</span></span>' + (last ? '<span class="b2">' + last + '</span>' : '');
    b.title = cloud && Sync.lastOk ? 'છેલ્લું sync: ' + fmtWhenFull(Sync.lastOk) : '';
  };
  if (storageBad) return set('off', 'alert', 'save થતું નથી');
  let rjN = 0;
  for (const r of S.rec.values()) if (r.rj) rjN++;
  if (rjN && (Sync.state === 'ok' || Sync.state === 'pending')) return set('off', 'alert', rjN + ' ગઈ નથી');
  const lostN = (S.meta.lost || []).length; // changes of his the Sheet did not take (somebody else had changed / checked the entry): shown until he has looked
  if (lostN && (Sync.state === 'ok' || Sync.state === 'pending')) return set('off', 'alert', lostN + ' ફેરફાર ગયો નથી');
  switch (Sync.state) {
    case 'local':
      return set('local', 'cloud', 'Cloud જોડો');
    case 'sync':
      return set('pend spin', 'sync', 'Sync ચાલુ');
    case 'pending':
      return set('pend', 'clock', n + ' બાકી');
    case 'ok':
      return set('ok', '', '✓ Sync');
    case 'offline':
      return set('off', 'alert', n ? n + ' બાકી' : 'Offline');
    case 'auth':
      return set('off', 'alert', 'key બંધ');
    default:
      return set('local', '', '…');
  }
}
