/* ---------- IndexedDB ---------- */
const IDB = {
  db: null,
  ok: false,
  open() {
    return new Promise((res) => {
      try {
        const rq = indexedDB.open('convex_tracker', 1);
        rq.onupgradeneeded = (e) => {
          const d = e.target.result;
          if (!d.objectStoreNames.contains('rec')) d.createObjectStore('rec', { keyPath: 'id' });
          if (!d.objectStoreNames.contains('meta')) d.createObjectStore('meta', { keyPath: 'k' });
        };
        rq.onsuccess = (e) => {
          this.db = e.target.result;
          this.ok = true;
          this.db.onversionchange = () => {
            // a newer version of the app wants to upgrade the storage: let go, this copy stops writing
            try {
              this.db.close();
            } catch (e2) {}
            this.ok = false;
          };
          res(true);
        };
        rq.onerror = () => res(false);
        rq.onblocked = () => res(false);
      } catch (e) {
        res(false);
      }
    });
  },
  getAll(store) {
    return new Promise((res) => {
      if (!this.ok) return res(null); // null = could not read (never confuse that with "empty")
      try {
        const rq = this.db.transaction(store, 'readonly').objectStore(store).getAll();
        rq.onsuccess = () => res(rq.result || []);
        rq.onerror = () => res(null);
      } catch (e) {
        res(null);
      }
    });
  },
  /** Everything, read at one moment: { rec, meta }, or null when it could not be read. */
  getBoth() {
    return new Promise((res) => {
      if (!this.ok) return res(null);
      try {
        const t = this.db.transaction(['rec', 'meta'], 'readonly');
        const a = t.objectStore('rec').getAll(),
          b = t.objectStore('meta').getAll();
        t.oncomplete = () => res({ rec: a.result || [], meta: b.result || [] });
        t.onerror = () => res(null);
        t.onabort = () => res(null);
      } catch (e) {
        res(null);
      }
    });
  },
  /** One record of a store: undefined when it is not there, null when it could not be read. */
  get(store, key) {
    return new Promise((res) => {
      if (!this.ok) return res(null);
      try {
        const rq = this.db.transaction(store, 'readonly').objectStore(store).get(key);
        rq.onsuccess = () => res(rq.result);
        rq.onerror = () => res(null);
      } catch (e) {
        res(null);
      }
    });
  },
  /**
   * Takes these [id, u] pairs out of the list the service worker keeps of entries it delivered in the background
   * (the 'bg' record). Read and written in one transaction, so a pair the worker adds at that moment is not lost.
   */
  bgTake(pairs) {
    return new Promise((res) => {
      if (!this.ok) return res(false);
      try {
        const t = this.db.transaction('meta', 'readwrite');
        const os = t.objectStore('meta');
        const rq = os.get('bg');
        rq.onsuccess = () => {
          const bg = rq.result;
          if (!bg || !Array.isArray(bg.sent)) return;
          const gone = new Set(pairs.map((p) => p[0] + '|' + p[1]));
          bg.sent = bg.sent.filter((p) => !gone.has(p[0] + '|' + p[1]));
          os.put(bg);
        };
        t.oncomplete = () => res(true);
        t.onerror = () => res(false);
        t.onabort = () => res(false);
      } catch (e) {
        res(false);
      }
    });
  },
  put(store, vals) {
    return new Promise((res) => {
      if (!this.ok) return res(false);
      try {
        const t = this.db.transaction(store, 'readwrite');
        const os = t.objectStore(store);
        (Array.isArray(vals) ? vals : [vals]).forEach((v) => os.put(v));
        t.oncomplete = () => res(true);
        t.onerror = () => res(false);
        t.onabort = () => res(false);
      } catch (e) {
        res(false);
      }
    });
  },
  putBoth(recs, meta) {
    return new Promise((res) => {
      if (!this.ok) return res(false);
      try {
        const t = this.db.transaction(['rec', 'meta'], 'readwrite');
        const os = t.objectStore('rec');
        recs.forEach((v) => os.put(v));
        if (meta) t.objectStore('meta').put(meta);
        if (t.commit) t.commit(); // do not wait for the (busy) main thread before committing
        t.oncomplete = () => res(true);
        t.onerror = () => res(false);
        t.onabort = () => res(false);
      } catch (e) {
        res(false);
      }
    });
  },
  del(store, keys) {
    return new Promise((res) => {
      if (!this.ok) return res(false);
      try {
        const t = this.db.transaction(store, 'readwrite');
        const os = t.objectStore(store);
        keys.forEach((k) => os.delete(k));
        t.oncomplete = () => res(true);
        t.onerror = () => res(false);
        t.onabort = () => res(false);
      } catch (e) {
        res(false);
      }
    });
  },
  clear(store) {
    return new Promise((res) => {
      if (!this.ok) return res(false);
      try {
        const t = this.db.transaction(store, 'readwrite');
        t.objectStore(store).clear();
        t.oncomplete = () => res(true);
        t.onerror = () => res(false);
        t.onabort = () => res(false);
      } catch (e) {
        res(false);
      }
    });
  },
};
