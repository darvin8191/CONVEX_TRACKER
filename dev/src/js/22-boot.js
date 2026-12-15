/* ---------- boot ---------- */
function showUpdate(worker) {
  if (document.getElementById('upd')) return;
  const el = document.createElement('div');
  el.id = 'upd';
  el.className = 'toast';
  el.innerHTML = '<span>નવું version આવ્યું છે</span><button>UPDATE</button>';
  el.querySelector('button').onclick = async () => {
    // the version waiting NOW: when two releases came while the app stayed open, the first one is gone already
    let w = worker;
    try {
      const reg = await navigator.serviceWorker.getRegistration();
      if (reg && reg.waiting) w = reg.waiting;
    } catch (e) {}
    w.postMessage('skipWaiting');
  };
  document.body.appendChild(el);
}
function registerSW() {
  if (!('serviceWorker' in navigator) || location.protocol === 'file:') return;
  let reloaded = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (reloaded) return;
    reloaded = true;
    location.reload();
  });
  navigator.serviceWorker
    .register('./sw.js')
    .then((reg) => {
      if (reg.waiting && navigator.serviceWorker.controller) showUpdate(reg.waiting);
      reg.addEventListener('updatefound', () => {
        const w = reg.installing;
        if (w)
          w.addEventListener('statechange', () => {
            if (w.state === 'installed' && navigator.serviceWorker.controller) showUpdate(w);
          });
      });
      setInterval(() => reg.update().catch(() => {}), 3600000);
    })
    .catch(() => {});
}
(async function boot() {
  try {
    UI.outdoor = localStorage.getItem('sh-outdoor') === '1';
  } catch (e) {}
  applyOutdoor();
  await loadStore();
  if (S.failed) {
    $('#vc').innerHTML = '<div class="card"><div class="err"><b>Phone નું storage ખૂલ્યું નહીં.</b><br>App બંધ કરી ફરી ખોલો. આ screen હોય ત્યાં સુધી entry કરશો નહીં — data ભૂંસાયો નથી.</div><button class="btn pri" onclick="location.reload()">ફરી પ્રયત્ન</button></div>';
    $('#fab').classList.add('hid');
    return;
  }
  UI.site = S.meta.site || '';
  UI.view = S.meta.view || 'kharch';
  const inv = parseInvite(location.hash);
  const hv = location.hash.replace('#', '');
  if (allowedViews().includes(hv)) UI.view = hv;
  else history.replaceState(null, '', location.pathname + location.search + '#' + UI.view); // also takes an invite code out of the address bar
  if (UI.site && !siteOf(UI.site)) UI.site = '';
  if (sites().length && isOwner()) ensureDefaults();
  render();
  Sync.init();
  if (inv) {
    const c = Sync.cfg();
    if (c && c.url === inv.url && c.key === inv.key) toast('આ device પહેલેથી જોડાયેલું છે');
    else sheetJoin(inv);
  }
  try {
    if (navigator.storage && navigator.storage.persist) navigator.storage.persist();
  } catch (e) {}
  registerSW();
})();
