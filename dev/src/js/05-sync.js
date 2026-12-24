/* ---------- Sync: this device ⇄ the owner's Google Sheet (through his Apps Script web app) ---------- */
// One call does both directions: it sends the records changed here and receives what changed in the Sheet.
// Nothing here is needed for entry: without a cloud, or without internet, records simply wait in `dirty`.
const REJ_WHY = {
  site: 'આ site ની છૂટ નથી',
  date: 'આ તારીખની entry ની છૂટ નથી (બહુ જૂની કે આવતી કાલ પછીની) — owner ને કહો',
  not_allowed: 'આ પ્રકારની entry ની છૂટ નથી',
  not_yours: 'આ entry તમારી નથી',
  amount: 'રકમ / જથ્થો ખોટો છે',
  labourer: 'મજૂર આ site નો નથી',
  party: 'પાર્ટી માન્ય નથી',
  value: 'હાજરી ખોટી છે',
  name: 'નામ ખાલી છે',
  closed: 'આ site બંધ કરેલી છે — owner ને કહો',
  elsewhere: 'આ મજૂરની એ દિવસની હાજરી બીજી site પર ભરાયેલી છે — owner ને કહો',
  changed: 'બીજાએ આ entry બદલી છે — owner ને કહો',
  verified: 'owner એ ચકાસી લીધી છે — હવે બદલાય નહીં',
  locked: 'આ દિવસનો હિસાબ owner એ બંધ કર્યો છે',
  billed: 'આ ફેરો owner ના બિલમાં ગણાઈ ગયો છે — બદલવો હોય તો owner ને કહો',
  too_big: 'entry બહુ મોટી છે (note ટૂંકી કરો)',
  invalid: 'entry માં ભૂલ છે',
};
/** The order records are sent in (the service worker sends in the same order: sw.js). */
function sendRank(t) {
  return t === 'site' ? 0 : t === 'gang' ? 2 : t === 'lab' ? 3 : MASTER.has(t) ? 1 : 4;
}
const Sync = {
  state: 'init', // init | local | sync | pending | ok | offline | auth
  dirty: new Set(), // ids the server has not accepted yet
  busy: false,
  gen: 0,
  again: false,
  timer: null,
  err: '',
  lastOk: 0,
  fails: 0,
  quotaTold: false,
  lockP: null, // the sync that is waiting for its turn (see run)
  lockOpts: null,
  bgBusy: null,
  bgReg: null, // the service worker's registration, once it is there

  cfg() {
    const c = S.meta.cfg;
    return c && c.url && c.key ? c : null;
  },
  markDirty(id) {
    this.dirty.add(id);
    persistMeta();
    if (this.cfg()) {
      if (this.state === 'ok') this.state = 'pending';
      this.schedule(1500);
      if (!navigator.onLine || this.state === 'offline') this.bgAsk(); // no net now: the browser sends it when there is, also if the app is closed by then
    }
    renderBadge();
  },
  schedule(ms) {
    clearTimeout(this.timer);
    this.timer = setTimeout(() => this.run(), ms == null ? 1500 : ms);
  },
  init() {
    for (const id of S.meta.dirty || []) this.dirty.add(id);
    this.lastOk = Number(S.meta.lastOk) || 0; // when this device last synced: kept, so it is still known after the app was closed
    window.addEventListener('online', () => this.schedule(500));
    // leaving the app: the browser is asked first (a page that is being closed may not get to a second step)
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) {
        this.bgAsk();
        flushNow();
      } else this.schedule(800);
    });
    window.addEventListener('pagehide', () => {
      this.bgAsk();
      flushNow();
    });
    if (this.bgOn()) {
      navigator.serviceWorker.addEventListener('message', (e) => {
        if (e.data && e.data.ct === 'bg') this.adoptBg(); // the service worker has just delivered entries in the background
      });
      // kept at hand: while the app is being left there is no time to wait for it (see bgAsk)
      navigator.serviceWorker.ready.then((reg) => (this.bgReg = reg)).catch(() => {});
    }
    setInterval(() => {
      if (!document.hidden && this.cfg()) this.run();
    }, 120000);
    if (!this.cfg()) {
      this.state = 'local';
      renderBadge();
      return;
    }
    this.state = this.dirty.size ? 'pending' : 'ok';
    renderBadge();
    this.schedule(400);
    this.adoptBg(); // what went to the Sheet while the app was closed is not "unsent" any more
  },
  /** Can this browser send unsent entries with the app closed? (Background Sync: Chrome on Android and on a computer.) */
  bgOn() {
    return typeof navigator !== 'undefined' && 'serviceWorker' in navigator && typeof window.SyncManager !== 'undefined' && location.protocol !== 'file:';
  },
  /**
   * Unsent entries while the app goes to the background, or while there is no net: ask the browser to wake the service
   * worker as soon as it can reach the net. The worker then sends them, also with the app closed (sw.js). Where the
   * browser cannot do that, nothing changes: they go the next time the app is opened.
   */
  bgAsk() {
    if (!this.dirty.size || !this.cfg() || S.stale || !this.bgOn()) return;
    try {
      // asked for at once, in the same turn: a page that is being closed does not get another one
      if (this.bgReg && this.bgReg.sync) this.bgReg.sync.register('ct-push').catch(() => {});
      else navigator.serviceWorker.ready.then((reg) => reg.sync && reg.sync.register('ct-push')).catch(() => {});
    } catch (e) {}
  },
  /**
   * Entries the service worker delivered while the app was closed or in the background. It writes each one down as an
   * [id, u] pair in a record of its own ('bg'), together with the Sheet and the person it sent them for. An entry comes
   * off the unsent list here only if this device still holds exactly that version and the list is for this same
   * connection; anything else simply goes again with the next sync.
   */
  adoptBg() {
    if (this.bgBusy) return this.bgBusy;
    const done = (n) => {
      this.bgBusy = null;
      return n;
    };
    this.bgBusy = this.adoptBg1().then(done, () => done(0));
    return this.bgBusy;
  },
  async adoptBg1() {
    const c = this.cfg();
    if (!c || !S.loaded || S.stale || !this.bgOn()) return 0;
    const bg = await IDB.get('meta', 'bg');
    if (!bg || !Array.isArray(bg.sent) || !bg.sent.length) return 0;
    let n = 0;
    if (this.cfg() === c && !S.stale && bg.url === c.url && bg.uid === myUid() && bg.ep === (S.meta.epoch || ''))
      for (const p of bg.sent) {
        const r = S.rec.get(p[0]);
        if (r && r.u === p[1] && !r.rj && this.dirty.delete(p[0])) n++;
      }
    if (n) {
      S.meta.bgl = { t: Number(bg.t) || Date.now(), n }; // shown in the Cloud sheet: when, and how many
      if (!this.dirty.size) {
        if (S.meta.bgl.t > this.lastOk) {
          this.lastOk = S.meta.bgl.t; // everything this device holds was in the Sheet at that moment
          S.meta.lastOk = this.lastOk;
        }
        if (this.state === 'pending') this.state = 'ok';
      }
      await persistMetaNow();
      renderBadge();
    }
    await IDB.bgTake(bg.sent); // noted (or not for this connection): off the worker's list
    return n;
  },
  async call(op, payload, ms, cfg) {
    cfg = cfg || this.cfg();
    if (!cfg) throw Object.assign(new Error('Cloud જોડાયેલું નથી'), { code: 'no_cfg' });
    const ctl = new AbortController();
    const t = setTimeout(() => ctl.abort(), ms || 60000);
    try {
      // a plain string body keeps this a "simple" request: Apps Script cannot answer a CORS preflight
      const res = await fetch(cfg.url, { method: 'POST', redirect: 'follow', body: JSON.stringify(Object.assign({ k: cfg.key, op }, payload || {})), signal: ctl.signal });
      const txt = await res.text();
      let j;
      try {
        j = JSON.parse(txt);
      } catch (e) {
        throw Object.assign(new Error('Server નો જવાબ સમજાયો નહીં — URL /exec વાળો છે? Deploy "Anyone" છે?'), { code: 'non_json' });
      }
      if (!j.ok) throw Object.assign(new Error(j.msg || j.err || 'server'), { code: j.err || 'server' });
      return j;
    } finally {
      clearTimeout(t);
    }
  },
  nextBatch(tried, max) {
    const out = [];
    for (const id of [...this.dirty]) {
      if (tried.has(id)) continue;
      const r = S.rec.get(id);
      if (!r) this.dirty.delete(id);
      else out.push(r);
    }
    // names before the entries that point to them, and in the order they point to each other: a site, then parties /
    // pools / settings, then a gang, then its labourers, then entries. (A gang used to go with the entries, after its
    // own labourers: a supervisor who started a gang with no net had them and their hajri refused.)
    out.sort((a, b) => sendRank(a.t) - sendRank(b.t));
    const batch = out.slice(0, max);
    for (const r of batch) tried.set(r.id, r.u);
    return batch.map((r) => {
      const c = Object.assign({}, r);
      delete c.rj;
      return c;
    });
  },
  needFull() {
    const m = me();
    return isMember() && (S.meta.fullAv !== m.av || Date.now() - (S.meta.lastFull || 0) > 12 * 3600000);
  },
  /**
   * One sync at a time on this device. The page and the service worker (which sends the unsent entries while the app is
   * closed or in the background) take the same lock, so neither sends what the other is sending; and before each sync
   * of its own the page first notes what the worker has delivered. Calls that arrive while one is waiting for its turn
   * join it.
   */
  run(opts) {
    const L = typeof navigator !== 'undefined' && navigator.locks;
    if (!L || !L.request || !this.cfg() || S.stale || this.busy) return this.sync1(opts);
    if (this.lockP) {
      if (opts) this.lockOpts = Object.assign(this.lockOpts || {}, opts);
      return this.lockP;
    }
    this.lockOpts = opts ? Object.assign({}, opts) : null;
    let started = false;
    const p = L.request('ct-sync', async () => {
      started = true;
      const o = this.lockOpts;
      this.lockP = null;
      this.lockOpts = null;
      await this.adoptBg();
      return this.sync1(o || undefined);
    }).catch((e) => {
      if (started) throw e;
      const o = this.lockOpts; // the lock itself could not be asked for: sync as before
      this.lockP = null;
      this.lockOpts = null;
      return this.sync1(o || undefined);
    });
    this.lockP = p;
    return p;
  },
  async sync1(opts) {
    opts = opts || {};
    if (!this.cfg()) {
      this.state = 'local';
      renderBadge();
      return false;
    }
    if (S.stale || !isWriter()) return goStale(), false;
    if (this.busy) {
      this.again = true;
      return false;
    }
    if (!navigator.onLine && !opts.force) {
      this.state = 'offline';
      this.err = 'Internet નથી';
      renderBadge();
      this.bgAsk(); // the browser wakes the service worker when the net is back, also with the app closed
      return false;
    }
    this.busy = true;
    this.again = false;
    this.state = 'sync';
    renderBadge();
    let changed = false,
      okRun = false,
      pullFailed = false,
      quotaHit = false,
      conflicts = 0,
      closedN = 0,
      rejected = [];
    const tried = new Map(); // id → `u` when it was sent
    const gen = this.gen;
    try {
      const have = opts.full && isOwner() ? new Map() : null; // id → newest `u` the Sheet showed us in this complete re-read
      if (have) S.meta.cp = {}; // owner: read the whole Sheet again from the first row
      let full = isMember() && (!!opts.full || this.needFull()); // member: ask for "everything I may see" and drop the rest
      let fullDone = false;
      let seen = full ? new Set() : null,
        off = 0,
        firstCp = null,
        loops = 0,
        more = true;
      while (more && loops++ < 400) {
        const recs = this.nextBatch(tried, 250);
        const req = { epoch: S.meta.epoch || '', recs };
        if (full && !fullDone) {
          req.full = true;
          req.off = off;
        } else req.since = full ? firstCp || {} : S.meta.cp || {};
        const j = await this.call('sync', req, 120000);
        if (gen !== this.gen) throw Object.assign(new Error('superseded'), { code: 'superseded' }); // attach/detach happened meanwhile: this answer is for the old connection
        S.meta.off = j.now - Date.now();
        S.meta.bv = j.v || '1.0'; // version of the Sheet's script
        const old = S.meta.me;
        S.meta.me = j.me;
        if (Array.isArray(j.us)) S.meta.us = j.us; // owner: every user's sites and pool ("કોણે આપ્યા" shows only the people of a site)
        const accNow = new Set((j.res && j.res.acc) || []);
        for (const id of accNow) {
          const r = S.rec.get(id);
          if (!r || r.u === tried.get(id)) this.dirty.delete(id);
          else this.again = true; // changed again while it was travelling: goes in the next round
        }
        for (const f of (j.res && j.res.fix) || []) {
          // the Sheet stored nothing new for this one (it already says the same, or holds a newer version of ours):
          // take its version as it is, so both sides hold the same thing — unless it was changed here again meanwhile
          const r = f && S.rec.get(f.id);
          if (r && f.t && r.u === tried.get(f.id)) {
            S.rec.set(f.id, otKeepNote(f, r));
            idbQueue.push(f);
            changed = true;
          }
        }
        for (const x of (j.res && j.res.rej) || []) {
          const r = S.rec.get(x.id);
          if (r && r.u !== tried.get(x.id)) {
            this.again = true; // changed while the refused version was travelling: the new version goes in the next round
            continue;
          }
          if (x.why === 'quota' || x.why === 'busy') {
            quotaHit = true; // not a refusal of the entry itself: it stays unsent and is tried again later
            continue;
          }
          this.dirty.delete(x.id);
          if ((x.why === 'changed' || x.why === 'verified' || x.why === 'locked' || x.why === 'billed') && x.cur && x.cur.id === x.id && x.cur.t) {
            // somebody changed this entry and this phone had not seen it, or the owner checked / closed it meanwhile:
            // the stored version is shown, ours is not sent over it
            S.rec.set(x.id, otKeepNote(x.cur, r));
            idbQueue.push(x.cur);
            if (x.why === 'changed') conflicts++;
            else closedN++;
            // kept until he has looked: a message that is gone after seven seconds is no sign that his change did not go
            S.meta.lost = (S.meta.lost || []).filter((o) => o.id !== x.id).concat([{ id: x.id, why: x.why, t: Date.now() }]).slice(-30);
            changed = true;
            continue;
          }
          if (r) {
            r.rj = x.why || 'rejected';
            idbQueue.push(r);
            rejected.push(x);
            changed = true;
          }
        }
        if (j.pullErr) {
          // the Sheet took what we sent but could not be read back: keep our place in it, send what is left, then report
          pullFailed = true;
          if (old) S.meta.me = old; // so that a change of access is still noticed by the next complete answer
          more = false;
          for (const id of this.dirty) if (!tried.has(id)) more = true;
          continue;
        }
        if (j.reset && isOwner()) {
          // this device last talked to a different Sheet: send it everything we hold
          for (const id of S.rec.keys()) if (!tried.has(id)) this.dirty.add(id);
        }
        const avChanged = !!(old && old.av !== j.me.av && isMember());
        if (avChanged)
          for (const r of S.rec.values())
            if (r.rj) {
              delete r.rj; // the owner changed sites / permissions / days: what was refused before may be accepted now
              this.dirty.add(r.id);
              idbQueue.push(r);
            }
        if (avChanged || (j.full && !full)) {
          full = true;
          fullDone = false;
          seen = new Set();
          firstCp = null;
          off = 0;
          if (avChanged || !j.full) {
            more = true;
            S.meta.epoch = j.epoch || '';
            continue; // access changed: redo this round as a full refresh
          }
        }
        for (const r of j.recs || []) {
          if (!r || !r.id || !r.t) continue;
          if (seen) seen.add(r.id);
          if (have && !(have.get(r.id) >= r.u)) have.set(r.id, r.u);
          const loc = S.rec.get(r.id);
          const echo = loc && accNow.has(r.id) && loc.u === tried.get(r.id); // exactly what we just sent, unchanged since
          if (!loc || loc.u < r.u || (echo && (loc.u === r.u || loc.u > j.now + 300000))) {
            S.rec.set(r.id, otKeepNote(r, loc));
            idbQueue.push(r);
            changed = true;
          }
        }
        S.meta.epoch = j.epoch || '';
        if (full) {
          if (fullDone) firstCp = j.cp || firstCp; // an ordinary round after the complete set: the checkpoint simply moves on
          else {
            if (!firstCp) firstCp = j.cp || {};
            if (!j.more) fullDone = true; // the last page of the complete set has arrived
          }
          off = j.off || 0;
        } else S.meta.cp = j.cp || {};
        let untried = false;
        for (const id of this.dirty) if (!tried.has(id)) untried = true;
        more = !!j.more || untried;
      }
      if (pullFailed) throw Object.assign(new Error('Sheet વાંચી શકાઈ નહીં — આપમેળે ફરી પ્રયત્ન થશે'), { code: 'pull' });
      if (more) throw Object.assign(new Error('Sync અધૂરું રહ્યું — આપમેળે ફરી ચાલુ થશે'), { code: 'long' }); // 400 rounds were not enough: nothing may be concluded from a half-read Sheet
      if (have) for (const [id, r] of S.rec) if (!(have.get(id) >= r.u)) this.dirty.add(id); // the Sheet lacks it: send it again
      if (full) {
        // forget whatever the owner no longer shares with this device (never an unsent or a refused entry)
        const gone = [];
        const mine = myUid() + '-t',
          from = addDays(todayISO(), -60);
        for (const [id, r] of S.rec)
          if (!seen.has(id) && !this.dirty.has(id) && !r.rj && !tried.has(id) && id.indexOf(mine) === 0 && r.d >= from && seen.has(r.s) && memberTypes().includes(r.t)) this.dirty.add(id);
        for (const [id, r] of S.rec) if (!seen.has(id) && !this.dirty.has(id) && !r.rj && !tried.has(id)) gone.push(id);
        if (gone.length) {
          dropLocal(gone);
          changed = true;
        }
        S.meta.cp = firstCp || {};
        S.meta.lastFull = Date.now();
        S.meta.fullAv = S.meta.me.av;
      }
      okRun = true;
    } catch (e) {
      this.err = e.message || String(e);
      if (gen !== this.gen) {
        this.err = '';
        this.state = this.cfg() ? 'pending' : 'local';
        if (this.cfg()) this.schedule(100);
      } else if (e.code === 'auth') this.state = 'auth';
      else if (e.code === 'busy') {
        this.state = 'pending';
        this.schedule(5000);
      } else {
        this.fails++;
        this.state = 'offline';
        this.schedule(Math.min(300000, 5000 * Math.pow(2, this.fails - 1)));
        this.bgAsk(); // no answer from the Sheet: should the app be closed before the next try, the browser sends them
      }
    }
    this.busy = false;
    if (okRun) {
      this.fails = 0;
      this.err = '';
      this.lastOk = Date.now();
      S.meta.lastOk = this.lastOk; // goes to disk with the checkpoint, in the flush just below
      this.state = this.dirty.size ? 'pending' : 'ok';
    }
    flushNow();
    if (this.dirty.size && document.hidden) this.bgAsk(); // still unsent and the app is not in front: the worker tries when the net allows
    renderBadge();
    if (changed) render();
    const told = []; // in one message: three in a row covered each other
    if (conflicts) told.push(conflicts + ' entry બીજાએ બદલી હતી — એમની વિગત મૂકી છે. તમારો ફેરફાર જોઈતો હોય તો ફરી કરો');
    if (closedN) told.push(closedN + ' entry owner એ ચકાસી / બંધ કરી / બિલમાં લીધી હતી — તમારો ફેરફાર ગયો નથી, owner ને કહો');
    if (rejected.length) told.push(rejected.length + ' entry cloud એ સ્વીકારી નહીં: ' + (REJ_WHY[rejected[0].why] || rejected[0].why) + ' (લાલ નિશાની વાળી)');
    if (told.length) toast(told.join(' · '));
    let fresh = false; // something saved during this run that this run did not send
    for (const id of this.dirty) if (!tried.has(id) || (S.rec.get(id) || {}).u !== tried.get(id)) fresh = true;
    if (okRun && quotaHit && !fresh && !this.again) {
      // the Sheet's daily limit for one user is used up: the entries are safe here and go later, so do not knock every 20 seconds
      this.err = 'આજની મર્યાદા પૂરી — બાકીની entries પછી આપમેળે જશે';
      if (!this.quotaTold) toast(this.err);
      this.quotaTold = true;
      this.schedule(900000);
    } else if (okRun && (this.again || this.dirty.size)) this.schedule(this.again || fresh ? 600 : 20000);
    return okRun;
  },
  /** Check a URL + key without changing anything. */
  async hello(url, key) {
    url = String(url || '').trim();
    key = String(key || '').trim();
    if (!/^https:\/\/script\.google\.com\/.+\/exec$/.test(url) && !/^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?\//.test(url))
      throw new Error('Web app URL "https://script.google.com/macros/s/…/exec" જેવો હોવો જોઈએ');
    if (key.length < 20) throw new Error('Key ખોટી લાગે છે');
    const j = await this.call('hello', {}, 60000, { url, key });
    return { j, url, key };
  },
  /** Bind this device to that Sheet. A member's device starts empty; an owner's device sends up what it already has. */
  async attach(h) {
    const member = h.j.me.role === 'member';
    const same = !!(S.meta.me && S.meta.cfg && S.meta.me.uid === h.j.me.uid && S.meta.cfg.url === h.url); // same person, same Sheet, new key
    const wasMember = isMember(); // this phone holds a supervisor's cut-down copies: never upload those as the owner
    this.gen++;
    if ((member || wasMember) && !same) await wipeLocal();
    if (!same) this.lastOk = 0; // another Sheet or another person: this connection has not synced yet
    if (!same) {
      S.meta.bgl = null;
      S.meta.lost = [];
      await IDB.del('meta', ['bg']); // what the service worker delivered was for the other connection
    }
    Object.assign(S.meta, { cfg: { url: h.url, key: h.key }, me: h.j.me, epoch: '', cp: {}, lastFull: 0, fullAv: 0, info: h.j.info || null, off: h.j.now - Date.now(), users: {}, lastOk: this.lastOk });
    if (!member) for (const id of S.rec.keys()) this.dirty.add(id);
    this.state = 'pending';
    persistMeta();
    render();
    return this.run({ full: member });
  },
  async detach() {
    const member = isMember();
    this.gen++;
    this.lastOk = 0;
    Object.assign(S.meta, { cfg: null, me: null, epoch: '', cp: {}, lastFull: 0, fullAv: 0, info: null, users: {}, lastOk: 0, bgl: null, lost: [] });
    await IDB.del('meta', ['bg']);
    if (member) await wipeLocal();
    this.state = 'local';
    this.err = '';
    persistMeta();
    render();
  },
  async loadUsers() {
    const j = await this.call('users', {}, 60000);
    const map = Object.assign({}, j.names); // also the names of users who were removed: their entries stay
    for (const u of j.users) map[u.uid] = u.name;
    S.meta.users = map;
    persistMeta();
    return j.users;
  },
};
function inviteLink(key) {
  const cfg = Sync.cfg();
  const code = btoa(unescape(encodeURIComponent(JSON.stringify({ u: cfg.url, k: key }))))
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');
  return location.origin + location.pathname + '#j=' + code;
}
function parseInvite(hash) {
  const m = /^#j=([A-Za-z0-9_-]+)$/.exec(hash || '');
  if (!m) return null;
  try {
    const o = JSON.parse(decodeURIComponent(escape(atob(m[1].replace(/-/g, '+').replace(/_/g, '/')))));
    return o && o.u && o.k ? { url: String(o.u), key: String(o.k) } : null;
  } catch (e) {
    return null;
  }
}
