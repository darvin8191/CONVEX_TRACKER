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
  fab.classList.toggle('hid', UI.view === 'report' || !sites().length || (isMember() && UI.view === 'hajri' && !can('att')));
  renderBadge();
  afterRender();
}
/** A KPI value never hides digits behind "…": a long one gets a smaller font; two amounts ("₹8,325 / ₹1,800") that
 *  still do not fit go on two lines (the break is only at the spaces, never inside a number). */
function fitKpis(root) {
  for (const el of $$('.kpi .v', root || document)) {
    el.style.fontSize = '';
    el.style.whiteSpace = '';
    const big = parseFloat(getComputedStyle(el).fontSize) || 22;
    const over = () => el.scrollWidth > el.clientWidth; // even 1 px more shows "…"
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
      '</span><span class="car">▾</span>';
  } else
    el.innerHTML =
      '<span class="code" style="background:var(--neu-bg)">ALL</span><span class="nm">' +
      (sites().length ? 'બધી sites' : isMember() ? 'Site મળી નથી' : 'Site ઉમેરો') +
      '</span><span class="car">▾</span>';
  $('#outbtn').classList.toggle('on', !!UI.outdoor);
}
function renderTabs() {
  const allowed = allowedViews();
  $$('#tabs a').forEach((a) => {
    a.classList.toggle('on', a.dataset.v === UI.view);
    a.hidden = !allowed.includes(a.dataset.v);
  });
}
function renderBadge() {
  const b = $('#badge');
  if (!b) return;
  const n = Sync.dirty.size;
  if (storageBad) {
    b.className = 'badge off';
    b.textContent = '⚠ save થતું નથી';
    return;
  }
  let rjN = 0;
  for (const r of S.rec.values()) if (r.rj) rjN++;
  if (rjN && (Sync.state === 'ok' || Sync.state === 'pending')) {
    b.className = 'badge off';
    b.textContent = '⚠ ' + rjN + ' ગઈ નથી';
    return;
  }
  const map = {
    init: ['…', 'local'],
    local: ['☁ જોડો', 'local'],
    sync: ['⟳ sync', 'pend'],
    pending: ['⏳ ' + n, 'pend'],
    ok: ['✓ sync', 'ok'],
    offline: ['⚠ ' + (n ? n + ' બાકી' : 'offline'), 'off'],
    auth: ['⚠ key', 'off'],
  };
  const m = map[Sync.state] || map.init;
  b.className = 'badge ' + m[1];
  b.textContent = m[0];
}
