/* ---------- Store ---------- */
// Every record lives in S.rec (id → record) and in IndexedDB. `u` = last-changed time; the newest `u` wins everywhere.
const S = {
  rec: new Map(),
  meta: { k: 'meta', dirty: [], site: '', view: 'kharch', cfg: null, me: null, cp: {}, epoch: '', off: 0, lastFull: 0, avSeen: 0, users: {}, info: null },
  loaded: false,
};
let idbQueue = [];
const flushIdb = debounce(() => persistMetaNow(), 150);
let storageBad = false;
function storageTrouble() {
  const first = !storageBad;
  storageBad = true;
  renderBadge();
  if (first) toast('⚠ Phone માં save થતું નથી — app બંધ ન કરો, net ચાલુ રાખો');
}
function persistMetaNow() {
  if (!S.loaded || S.stale) return Promise.resolve(false); // never write a not-yet-loaded (default) or stale state over the stored one
  if (!isWriter()) {
    goStale();
    return Promise.resolve(false);
  }
  S.meta.dirty = [...Sync.dirty];
  const q = idbQueue; // entries stay queued until a write that contains them has committed,
  const n = q.length; // so no meta (checkpoint) write can ever go to disk without the records it stands for
  const ids = new Set(q.map((r) => r.id));
  const recs = [];
  for (const id of ids) {
    const r = S.rec.get(id); // always the newest copy, never the object that was queued earlier
    if (r) recs.push(r);
  }
  return IDB.putBoth(recs, S.meta).then((ok) => {
    if (ok) {
      if (idbQueue === q) q.splice(0, n);
      if (storageBad) {
        storageBad = false; // writing works again, and what was waiting is on disk now
        renderBadge();
      }
    } else storageTrouble();
    return ok;
  });
}
let metaTick = false;
function persistMeta() {
  // once per turn of the event loop: the list of unsent entries is on disk right after the entry itself
  if (metaTick) return;
  metaTick = true;
  Promise.resolve().then(() => {
    metaTick = false;
    persistMetaNow();
  });
}
function flushNow() {
  persistMetaNow();
}
async function loadStore() {
  await IDB.open();
  const all = await IDB.getAll('rec');
  const metas = all && (await IDB.getAll('meta'));
  if (!all || !metas) {
    S.failed = true; // S.loaded stays false: nothing will be shown as saved and nothing will be written over what is on disk
    return;
  }
  for (const r of all) S.rec.set(r.id, r);
  const m = metas.find((x) => x.k === 'meta');
  if (m) S.meta = Object.assign(S.meta, m);
  S.loaded = true;
  try {
    localStorage.setItem('sh-writer', INST);
    window.addEventListener('storage', (e) => {
      if (e.key === 'sh-writer' && e.newValue !== INST) goStale();
    });
  } catch (e) {}
}
const INST = Date.now().toString(36) + Math.random().toString(36).slice(2);
function isWriter() {
  try {
    return localStorage.getItem('sh-writer') === INST;
  } catch (e) {
    return true;
  }
}
function goStale() {
  if (S.stale) return;
  S.stale = true; // no more writes, no more sync from this copy
  clearTimeout(Sync.timer);
  const d = document.createElement('div');
  d.id = 'stale';
  d.style.cssText = 'position:fixed;inset:0;z-index:99;background:#fff;display:flex;align-items:center;justify-content:center;padding:24px;text-align:center';
  d.innerHTML = '<div><b>App બીજી window માં ખુલ્યું છે</b><br><button class="btn pri" onclick="location.reload()">અહીં વાપરો</button></div>';
  document.body.appendChild(d);
}
/* who is using this device */
function me() {
  return S.meta.me || null;
}
function isMember() {
  const m = me();
  return !!m && m.role === 'member';
}
function isOwner() {
  return !isMember(); // a device that is not connected to a cloud yet belongs to its owner
}
function myUid() {
  const m = me();
  return m ? m.uid : '';
}
function can(p) {
  const m = me();
  return !isMember() || !!(m.perms || {})[p];
}
function memberTypes() {
  const out = [];
  if (can('exp')) out.push('exp');
  if (can('mat')) out.push('bill');
  if (can('upad')) out.push('upad');
  if ((can('exp') || can('upad')) && myPool()) out.push('cnt');
  return out;
}
/** The cash pool a supervisor works from ('' for the owner). */
function myPool() {
  const m = me();
  return isMember() && m && m.payer ? m.payer : '';
}
/** Last day of the period the owner closed for this site ('' = open). */
function lockDate(sid) {
  const s = siteOf(sid);
  return s && typeof s.lk === 'string' ? s.lk : '';
}
function isLockedDay(sid, d) {
  const lk = lockDate(sid);
  return !!lk && !!d && d <= lk;
}
const BLOCK_WHY = {
  not_yours: 'આ entry owner એ નોંધી છે — બદલવી હોય તો owner ને કહો',
  verified: '✔ Owner એ ચકાસી લીધી છે — હવે બદલાય નહીં',
  locked: '🔒 આ દિવસનો હિસાબ owner એ બંધ કર્યો છે',
  date: 'આટલી જૂની entry owner જ બદલી શકે',
};
/** Why a supervisor may not change this record here ('' = he may). The Sheet checks the same rules again. */
function memberBlock(r) {
  if (!isMember() || !r) return '';
  if (r.t === 'att') return isLockedDay(r.s, r.d) ? 'locked' : '';
  if (String(r.id).indexOf(myUid() + '-t') !== 0) return 'not_yours';
  if (r.vf) return 'verified';
  if (isLockedDay(r.s, r.d)) return 'locked';
  if (me().days && r.d < addDays(todayISO(), -me().days)) return 'date';
  return '';
}
function userName(uid) {
  if (!uid) return '';
  if (uid === myUid()) return (me() && me().name) || '';
  return (S.meta.users || {})[uid] || '';
}
function nowMs() {
  return Date.now() + (S.meta.off || 0); // phone clock corrected by the server clock, so "newest wins" is fair across devices
}
function putLocal(r, opts) {
  // a change made on this device
  opts = opts || {};
  if (S.stale) throw new Error('stale instance');
  const prev = S.rec.get(r.id);
  // `bu` tells the Sheet which version this change was made on: the one last received from it. While an earlier change
  // of the same record is still waiting to go (or was refused), that first base stays.
  if (!prev) delete r.bu;
  else if (!Sync.dirty.has(r.id) && !prev.rj) r.bu = prev.u;
  else if (prev.bu === undefined) delete r.bu;
  else r.bu = prev.bu;
  r.u = opts.u || nowMs();
  if (prev && prev.u >= r.u) r.u = prev.u + 1;
  if (!r.by && myUid()) r.by = myUid();
  delete r.rj;
  S.rec.set(r.id, r);
  Sync.dirty.add(r.id);
  idbQueue.push(r);
  persistMetaNow(); // at once, and in ONE transaction: the entry and the list of unsent entries are saved together or not at all
  Sync.markDirty(r.id);
  if (!opts.silent) render();
  return r;
}
function adoptRemote(r) {
  // a version that came from the cloud; returns true if this device changed
  if (!r || !r.id || !r.t) return false;
  const loc = S.rec.get(r.id);
  if (loc && loc.u >= r.u) return false;
  S.rec.set(r.id, r);
  idbQueue.push(r);
  flushIdb();
  return true;
}
function dropLocal(ids) {
  for (const id of ids) {
    S.rec.delete(id);
    Sync.dirty.delete(id);
  }
  if (ids.length) IDB.del('rec', ids);
}
async function wipeLocal() {
  S.rec.clear();
  Sync.dirty.clear();
  idbQueue = [];
  await IDB.clear('rec');
}
function recs(t) {
  const out = [];
  for (const r of S.rec.values()) if (r.t === t && !r.x) out.push(r);
  return out;
}
/** Another live record in `list` with the same name (spaces and case ignored), or undefined. */
function sameName(list, n, id) {
  const k = String(n || '').replace(/\s+/g, ' ').trim().toLowerCase();
  return list.find((x) => x.id !== id && String(x.n || '').replace(/\s+/g, ' ').trim().toLowerCase() === k);
}
function byName(a, b) {
  return String(a.n || '').localeCompare(String(b.n || ''));
}
function sites(all) {
  return recs('site')
    .filter((s) => all || s.st !== 'closed')
    .sort(byName);
}
function payers() {
  return recs('payer').sort((a, b) => (a.o || 0) - (b.o || 0) || byName(a, b));
}
function parties() {
  return recs('party').sort(byName);
}
function labsAll() {
  return recs('lab').sort(byName);
}
function settings() {
  return S.rec.get('settings') || { id: 'settings', t: 'set', div: 2.5, cats: [] };
}
function allCats() {
  const c = CATS.map((x) => ({ id: x[0], l: x[1] }));
  for (const x of settings().cats || []) c.push(x);
  return c;
}
function catLabel(id) {
  const c = allCats().find((x) => x.id === id);
  return c ? c.l : id || '';
}
function siteOf(id) {
  const s = S.rec.get(id);
  return s && s.t === 'site' ? s : null;
}
function nameOf(id) {
  const r = S.rec.get(id);
  return r ? r.n || '' : '';
}
function rateOn(lab, iso) {
  if (!lab) return 0;
  let r = 0;
  const rs = (lab.rates || []).slice().sort((a, b) => (a.f < b.f ? -1 : 1));
  for (const e of rs) if (e.f <= iso) r = e.r;
  return r;
}
function curRate(lab) {
  return rateOn(lab, todayISO());
}
function attOn(l, d) {
  const r = S.rec.get(l + '_' + d);
  return r && r.t === 'att' && !r.x ? r : null;
}
