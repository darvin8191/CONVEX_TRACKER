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
