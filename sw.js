/* ===== MUNIMJI OCR BEGIN ===== */
// the photo reader's files (one core of 4 MB, two small scripts) are kept when they are first used, not at the install
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || !/\/ocr\/[^/]+\.js$/.test(new URL(e.request.url).pathname)) return;
  e.stopImmediatePropagation();
  e.respondWith(caches.open('munimji-ocr-1').then(async (c) => (await c.match(e.request)) || fetch(e.request).then((r) => (r.ok && c.put(e.request, r.clone()), r))));
});
/* ===== MUNIMJI OCR END ===== */
// CONVEX_TRACKER service worker: keeps the app itself on the device so it opens with no internet, and sends entries the
// Sheet has not received yet when the app is closed or in the background (the last part of this file).
// The page's own sync calls never pass through here: they go straight to the network.
const VERSION = 'convex-tracker-7d02fd9145';
const ASSETS = [
  './index.html', // kept under './' too (below)
  './manifest.json',
  './xlsx.full.min.js',
  './qrcode.js',
  './cb-app-icon-192.png',
  './cb-app-icon-512.png',
  './cb-app-icon-maskable-512.png',
  './cb-app-icon-apple-180.png',
  // the brand's own fonts, kept on the device: the app looks the same with no internet, and a printed page too
  './inter-400.woff2',
  './inter-500.woff2',
  './inter-600.woff2',
  './inter-700.woff2',
  './notosansgujarati.woff2',
];
self.addEventListener('install', (e) => {
  e.waitUntil(
    (async () => {
      // straight from the server (not the browser's copy), and only when the page really is this version: right after
      // an upload GitHub can serve the new sw.js before the new index.html for a few minutes. A failed install is tried
      // again the next time the app opens; the old version keeps working meanwhile.
      const got = await Promise.all(
        ASSETS.map(async (u) => {
          const r = await fetch(new Request(u, { cache: 'reload' }));
          if (!r.ok) throw new Error(u + ' ' + r.status);
          return [u, r];
        }),
      );
      for (const [u, r] of got) if ((u === './' || u === './index.html') && !(await r.clone().text()).includes(VERSION)) throw new Error(u + ' is not ' + VERSION + ' yet');
      const c = await caches.open(VERSION);
      const page = got.find(([u]) => u === './index.html')[1].clone();
      await Promise.all(got.concat([['./', page]]).map(([u, r]) => c.put(u, r)));
    })(),
  );
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== VERSION && k !== 'munimji-ocr-1').map((k) => caches.delete(k)))));
});
self.addEventListener('message', (e) => {
  if (e.data === 'skipWaiting') self.skipWaiting();
});
self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin) return; // sync calls and fonts are not ours to answer
  e.respondWith(
    caches.match(e.request, { ignoreSearch: true }).then((hit) => {
      if (hit) return hit;
      return fetch(e.request).catch(() => (e.request.mode === 'navigate' ? caches.match('./index.html') : Response.error()));
    }),
  );
});

/* ---------- unsent entries, sent with the app closed (Background Sync: Chrome on Android and on a computer) ----------
 * When the app goes to the background, or has no net, while entries are still unsent, the page asks the browser for a
 * 'ct-push' sync. The browser then wakes this worker as soon as it can reach the net — also when the app is closed.
 * The worker sends exactly what the page would send (the same 'sync' call to the owner's Sheet, with the key the page
 * stored) and writes down which entries the Sheet took, as [id, u] pairs in a record of its own ('bg'). It never changes
 * an entry and never touches the page's own state. The page reads that list the next time it runs and takes those
 * entries off its unsent list. Whatever goes wrong here, nothing is lost or changed: the entries go when the app is
 * opened, as they always did. */
const BG_TAG = 'ct-push';
const BG_MASTER = new Set(["site", "lab", "party", "payer", "set"]); // the same "names first" order the page uses (01-constants.js), filled in by build.py
function bgReq(rq) {
  return new Promise((res, rej) => {
    rq.onsuccess = () => res(rq.result);
    rq.onerror = () => rej(rq.error);
  });
}
function bgDone(tx) {
  return new Promise((res, rej) => {
    tx.oncomplete = () => res();
    tx.onerror = () => rej(tx.error);
    tx.onabort = () => rej(tx.error);
  });
}
function bgDb() {
  return new Promise((res, rej) => {
    const rq = indexedDB.open('convex_tracker', 1);
    rq.onupgradeneeded = (e) => {
      // the same two stores the page makes (02-idb.js), in case the worker opens the storage before the page ever did
      const d = e.target.result;
      if (!d.objectStoreNames.contains('rec')) d.createObjectStore('rec', { keyPath: 'id' });
      if (!d.objectStoreNames.contains('meta')) d.createObjectStore('meta', { keyPath: 'k' });
    };
    rq.onsuccess = () => res(rq.result);
    rq.onerror = () => rej(rq.error);
    rq.onblocked = () => rej(new Error('blocked'));
  });
}
async function bgPost(cfg, payload) {
  const ctl = new AbortController();
  const t = setTimeout(() => ctl.abort(), 45000);
  try {
    // a plain string body, like the page: Apps Script cannot answer a CORS preflight
    const res = await fetch(cfg.url, { method: 'POST', redirect: 'follow', body: JSON.stringify(Object.assign({ k: cfg.key, op: 'sync' }, payload)), signal: ctl.signal });
    return JSON.parse(await res.text());
  } finally {
    clearTimeout(t);
  }
}
/** Sends the unsent entries in rounds of 250. Returns 'done', or 'more' when the browser should call again later. */
async function bgSend() {
  const t0 = Date.now();
  const db = await bgDb();
  db.onversionchange = () => db.close();
  const skip = new Set(); // refused, or answered in a way only the page can deal with: left on the unsent list for the page
  try {
    for (let round = 0; round < 40; round++) {
      const metaOs = db.transaction('meta', 'readonly').objectStore('meta');
      const [meta, bg0] = await Promise.all([bgReq(metaOs.get('meta')), bgReq(metaOs.get('bg'))]);
      const cfg = meta && meta.cfg;
      if (!cfg || !cfg.url || !cfg.key || !Array.isArray(meta.dirty) || !meta.dirty.length) return 'done';
      const uid = (meta.me && meta.me.uid) || '';
      const ep = meta.epoch || '';
      const mine = !!bg0 && bg0.url === cfg.url && bg0.uid === uid && bg0.ep === ep && Array.isArray(bg0.sent);
      const dirty = new Set(meta.dirty);
      const sent = new Map(mine ? bg0.sent.filter((p) => dirty.has(p[0])) : []); // id → the version already delivered from here
      const os = db.transaction('rec', 'readonly').objectStore('rec');
      let recs;
      if (meta.dirty.length <= 300) recs = await Promise.all(meta.dirty.map((id) => bgReq(os.get(id))));
      else {
        const byId = new Map((await bgReq(os.getAll())).map((r) => [r.id, r]));
        recs = meta.dirty.map((id) => byId.get(id)); // in the order they were made, as the page sends them
      }
      const todo = recs.filter((r) => r && r.id && r.t && r.t !== 'mud' && !r.rj && sent.get(r.id) !== r.u && !skip.has(r.id));
      if (!todo.length) return 'done';
      // the page's own order (sendRank in 05-sync.js): a site, other names, a gang, its labourers, then entries —
      // nothing arrives before the thing it points to
      const rank = (t) => (t === 'site' ? 0 : t === 'gang' ? 2 : t === 'lab' ? 3 : BG_MASTER.has(t) ? 1 : 4);
      todo.sort((a, b) => rank(a.t) - rank(b.t));
      const batch = todo.slice(0, 250);
      const j = await bgPost(cfg, { epoch: ep, recs: batch, since: meta.cp || {} });
      if (!j || !j.ok) return j && j.err === 'busy' ? 'more' : 'done'; // key withdrawn or the like: the app shows it when it is opened
      if (j.reset || (j.epoch || '') !== ep) return 'done'; // another Sheet than the app last talked to: the page sorts that out itself
      const acc = new Set((j.res && j.res.acc) || []);
      const fix = new Set(((j.res && j.res.fix) || []).map((f) => f && f.id));
      const took = [];
      for (const r of batch) {
        if (acc.has(r.id) && !fix.has(r.id) && !(r.u > j.now + 300000)) took.push([r.id, r.u]);
        else skip.add(r.id);
      }
      if (took.length) {
        const tx = db.transaction('meta', 'readwrite');
        const mo = tx.objectStore('meta');
        const rq = mo.get('bg'); // read again inside the write: the page may have taken pairs off meanwhile
        rq.onsuccess = () => {
          const cur = rq.result;
          const ours = !!cur && cur.url === cfg.url && cur.uid === uid && cur.ep === ep && Array.isArray(cur.sent);
          const m = new Map(ours ? cur.sent.filter((p) => dirty.has(p[0])) : []); // what the page has noted is not on its unsent list any more
          for (const p of took) m.set(p[0], p[1]);
          mo.put({ k: 'bg', url: cfg.url, uid, ep, sent: [...m], t: Date.now() });
        };
        await bgDone(tx);
        const wins = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
        for (const c of wins) c.postMessage({ ct: 'bg', n: took.length }); // a page asleep in the background notes it when it wakes
      }
      if (Date.now() - t0 > 90000) return 'more';
    }
    return 'more';
  } finally {
    db.close();
  }
}
async function bgPush() {
  const wins = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
  const mine = wins.filter((c) => c.url.indexOf(self.registration.scope) === 0);
  if (mine.some((c) => c.visibilityState === 'visible')) return; // the app is open in front of the user: it syncs by itself
  const L = self.navigator && self.navigator.locks;
  let out;
  if (L && L.request) {
    // one sync at a time on this device (the page takes the same lock). A page in the middle of its own sync gets 20
    // seconds to finish — after that there is usually nothing left to send; a page that was closed in the middle of
    // one has let go of the lock already.
    const ctl = new AbortController();
    const t = setTimeout(() => ctl.abort(), 20000);
    try {
      out = await L.request('ct-sync', { signal: ctl.signal }, () => (clearTimeout(t), bgSend()));
    } catch (e) {
      if (!ctl.signal.aborted) throw e;
      out = 'more';
    } finally {
      clearTimeout(t);
    }
  } else if (mine.length) return; // no way to keep out of a page's way: leave it to the page
  else out = await bgSend();
  if (out === 'more') throw new Error('not finished'); // the browser calls once more, later
}
self.addEventListener('sync', (e) => {
  if (e.tag === BG_TAG) e.waitUntil(bgPush());
});
