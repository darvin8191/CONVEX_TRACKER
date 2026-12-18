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
/* ---------- app shortcuts: a long press on the home-screen icon (manifest.json "shortcuts") ----------
 * Each one opens the app at "./?do=<what>". The address is cleaned at once, so a reload or the back button does not do it
 * again. The same shortcuts reach every phone (owner, manager, supervisor), so each one asks what this person may do: what
 * they may not, or what cannot be done yet, opens the app as usual with a word on why. Nothing is saved by a shortcut:
 * a form opens and waits for Save, like the one under "+". */
const SHORTCUTS = ['exp', 'hajri', 'mat', 'check'];
function runShortcut(what) {
  const views = allowedViews();
  const show = (v) => {
    if (!views.includes(v)) return false;
    UI.view = v;
    S.meta.view = v;
    persistMeta();
    return true;
  };
  let form = null; // the entry form to open once the screen behind it is drawn
  let say = ''; // a word on why the app opened as usual
  if (what === 'hajri') {
    if (show('hajri')) {
      UI.date = todayISO(); // today, whatever day was open last time
      UI.grid = false; // the day itself, not the month's grid
    } else say = 'હાજરી ભરવાની છૂટ નથી';
  } else if (what === 'exp' || what === 'mat') {
    const label = what === 'exp' ? 'ખર્ચ' : 'માલ';
    if (!can(what)) say = label + ' નોંધવાની છૂટ નથી';
    else if (!sites().length) say = isOwner() ? 'પહેલા એક site બનાવો' : 'હજી કોઈ site નથી';
    else {
      show('kharch'); // after Save the new entry shows at the top of the list behind the form
      UI.kt = '';
      UI.kc = '';
      form = { t: what === 'exp' ? 'exp' : 'bill', pt: '' }; // "માલ આવ્યો" is the bill type, as under "+"
    }
  } else if (what === 'check') {
    show('kharch');
    UI.kt = '';
    UI.kc = '';
    if (isMember()) say = 'ચકાસણી owner કરે છે — અહીં તમારી entries';
    else {
      let all = 0,
        here = 0;
      for (const r of S.rec.values())
        if (needsCheck(r)) {
          all++;
          if (UI.site && r.s === UI.site) here++;
        }
      if (!all) say = 'ચકાસવાની કંઈ બાકી નથી ✓';
      else {
        if (UI.site && !here) UI.site = ''; // they wait on other sites: all sites, for this time only (not saved)
        UI.f.unv = true;
        UI.f.range = 'all';
        UI.f.q = '';
      }
    }
  }
  history.replaceState(null, '', location.pathname + '#' + UI.view);
  render();
  if (UI.f.unv) {
    // the chosen "ચકાસવાની" chip is the last of its row: bring it into sight, the page itself does not move
    const chip = document.querySelector('#vc [data-act="unv"]');
    if (chip && chip.scrollIntoView) chip.scrollIntoView({ block: 'nearest', inline: 'center' });
  }
  if (form) sheetTx(form);
  if (say) toast(say);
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
  } else {
    const sc = new URLSearchParams(location.search).get('do');
    if (sc !== null) {
      if (SHORTCUTS.includes(sc)) runShortcut(sc);
      else history.replaceState(null, '', location.pathname + '#' + UI.view); // an old or mistyped shortcut: just the app
    }
  }
  try {
    if (navigator.storage && navigator.storage.persist) navigator.storage.persist();
  } catch (e) {}
  registerSW();
})();
