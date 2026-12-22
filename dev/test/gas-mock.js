// Minimal in-memory stand-ins for the Google services Code.gs uses, so the backend logic can run in Node.
const vm = require('vm');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

function loadCode() {
  const dir = path.join(__dirname, '..', 'apps-script');
  return fs.readFileSync(path.join(dir, 'part1.js'), 'utf8') + fs.readFileSync(path.join(dir, 'part2.js'), 'utf8');
}

class Sheet {
  constructor(name) {
    this.name = name;
    this.rows = [];
    this.maxRows = 1000;
    this.maxCols = 26;
    this.hidden = false;
    this.text = new Set(); // "row,col" of cells formatted as plain text ('@'); new rows do NOT inherit it (worst case)
  }
  getMaxColumns() {
    return this.maxCols;
  }
  getLastColumn() {
    let w = 0;
    for (const row of this.rows) if (row) for (let j = row.length - 1; j >= 0; j--) if (row[j] !== '' && row[j] != null) { w = Math.max(w, j + 1); break; }
    return w;
  }
  getIndex() {
    return this.index ? this.index() : 1;
  }
  deleteColumns(start, n) {
    if (start < 1 || start + n - 1 > this.maxCols || n >= this.maxCols) throw new Error('Those columns are out of bounds.');
    this.maxCols -= n;
  }
  getName() {
    return this.name;
  }
  getLastRow() {
    for (let i = this.rows.length - 1; i >= 0; i--) if ((this.rows[i] || []).some((c) => c !== '' && c != null)) return i + 1;
    return 0;
  }
  getMaxRows() {
    return this.maxRows;
  }
  insertRowsAfter(after, n) {
    this.maxRows += n;
  }
  getRange(r, c, nr = 1, nc = 1) {
    if (nr < 1 || nc < 1) throw new Error('The number of rows in the range must be at least 1.');
    if (!Number.isInteger(r) || !Number.isInteger(c) || r < 1 || c < 1) throw new Error('The starting row/column of the range is not valid.');
    if (r + nr - 1 > this.maxRows) throw new Error('Those rows are out of bounds.');
    if (c + nc - 1 > this.maxCols) throw new Error('Those columns are out of bounds.');
    const sh = this;
    const api = {
      getValues() {
        const out = [];
        for (let i = 0; i < nr; i++) {
          const row = [];
          for (let j = 0; j < nc; j++) {
            const v = (sh.rows[r - 1 + i] || [])[c - 1 + j];
            row.push(v === undefined || v === null ? '' : v);
          }
          out.push(row);
        }
        return out;
      },
      setValues(vals) {
        if (vals.length !== nr || vals.some((x) => x.length !== nc)) throw new Error('The data does not match the range size.');
        for (let i = 0; i < nr; i++) {
          const row = (sh.rows[r - 1 + i] = sh.rows[r - 1 + i] || []);
          for (let j = 0; j < nc; j++) {
            let v = vals[i][j];
            if (typeof v === 'string') {
              if (/^[=+\-@]/.test(v)) throw new Error('FORMULA INJECTION in ' + sh.name + ': ' + v.slice(0, 40));
              if (v.length > 50000) throw new Error('Cell exceeds 50000 characters');
              if (v[0] === "'") v = v.slice(1); // Sheets keeps a leading apostrophe as "text literal" and hides it
              else if (!sh.text.has(r + i + ',' + (c + j))) {
                // what Sheets does to text in a cell with the default "Automatic" format
                if (/^\d+(\.\d+)?$/.test(v)) v = Number(v); // "0045" -> 45
                else if (/^\d{4}-\d{1,2}-\d{1,2}$/.test(v) || /^\d{1,2}[-/]\d{1,2}([-/]\d{2,4})?$/.test(v)) v = new Date(2000, 0, 1); // "1-2" -> a date
              }
            }
            row[c - 1 + j] = v;
          }
        }
        if (sh.onWrite) sh.onWrite();
        return api;
      },
      setFontWeight() {
        return api;
      },
      setNumberFormat(f) {
        for (let i = 0; i < nr; i++)
          for (let j = 0; j < nc; j++) {
            if (f === '@') sh.text.add(r + i + ',' + (c + j));
            else sh.text.delete(r + i + ',' + (c + j));
          }
        return api;
      }
    };
    return api;
  }
  /** ['B5:E5', …]: only what Code.gs uses of a RangeList. */
  getRangeList(list) {
    const at = list.map((a) => {
      const m = /^([A-Z])(\d+):([A-Z])(\d+)$/.exec(a);
      if (!m || +m[2] < 1 || +m[4] > this.maxRows || m[3].charCodeAt(0) - 64 > this.maxCols) throw new Error('Range not found: ' + a);
      return [+m[2], m[1].charCodeAt(0) - 64, +m[4], m[3].charCodeAt(0) - 64];
    });
    return {
      clearContent: () => {
        for (const [r1, c1, r2, c2] of at) for (let r = r1; r <= r2; r++) for (let c = c1; c <= c2; c++) if (this.rows[r - 1]) this.rows[r - 1][c - 1] = '';
        if (this.onWrite) this.onWrite();
      }
    };
  }
  setFrozenRows() {}
  hideSheet() {
    this.hidden = true;
  }
  setColumnWidth() {}
  protect() {
    return { setWarningOnly() { return this; } };
  }
}

function makeEnv() {
  const props = new Map();
  const cache = new Map();
  const sheets = [];
  const logs = [];
  const alerts = [];
  const stats = { flushes: 0, locked: false, flushedBeforeRelease: true };
  const ui = {
    ButtonSet: { OK_CANCEL: 'OK_CANCEL' },
    Button: { OK: 'OK', CANCEL: 'CANCEL' },
    alert: (...a) => {
      alerts.push(a.filter((x) => typeof x === 'string').join('\n'));
      return 'OK';
    },
    createMenu: () => ({ addItem() { return this; }, addToUi() {} })
  };
  const ss = {
    getSheetByName: (n) => sheets.find((s) => s.name === n) || null,
    insertSheet: (n, at) => {
      if (sheets.some((x) => x.name === n)) throw new Error('A sheet with the name "' + n + '" already exists.');
      const s = new Sheet(n);
      s.onWrite = () => {
        stats.dirtySinceFlush = true;
      };
      s.index = () => sheets.indexOf(s) + 1;
      if (typeof at === 'number') sheets.splice(at, 0, s);
      else sheets.push(s);
      return s;
    },
    deleteSheet: (sh) => {
      const i = sheets.indexOf(sh);
      if (i < 0) throw new Error('no such sheet');
      sheets.splice(i, 1);
    },
    getUrl: () => 'https://docs.google.com/spreadsheets/d/MOCK/edit',
    getName: () => 'CONVEX_TRACKER Data',
    // a new Sheet takes the account's defaults, which for an Indian user are often the UK / US ones
    tz: 'Europe/London',
    locale: 'en_GB',
    getSpreadsheetTimeZone() {
      return this.tz;
    },
    setSpreadsheetTimeZone(z) {
      this.tz = z;
    },
    getSpreadsheetLocale() {
      return this.locale;
    },
    setSpreadsheetLocale(l) {
      this.locale = l;
    }
  };
  const ctx = {
    console,
    PropertiesService: {
      getScriptProperties: () => ({
        getProperty: (k) => (props.has(k) ? props.get(k) : null),
        setProperty: (k, v) => {
          if (String(v).length > 9000) throw new Error('Property value too large');
          props.set(k, String(v));
        },
        deleteProperty: (k) => props.delete(k),
        getProperties: () => Object.fromEntries(props)
      })
    },
    CacheService: { getScriptCache: () => ({ get: (k) => (cache.has(k) ? cache.get(k) : null), put: (k, v) => cache.set(k, String(v)), remove: (k) => cache.delete(k) }) },
    LockService: {
      getScriptLock: () => ({
        tryLock: () => {
          if (stats.locked) return false;
          stats.locked = true;
          stats.dirtySinceFlush = false;
          return true;
        },
        releaseLock() {
          if (stats.dirtySinceFlush) stats.flushedBeforeRelease = false; // writes must be flushed while the lock is still held
          stats.locked = false;
        }
      })
    },
    Utilities: {
      DigestAlgorithm: { SHA_256: 'sha256' },
      Charset: { UTF_8: 'utf8' },
      computeDigest: (alg, s) => Array.from(crypto.createHash('sha256').update(s, 'utf8').digest()).map((b) => (b > 127 ? b - 256 : b)),
      computeHmacSha256Signature: (v, k) => Array.from(crypto.createHmac('sha256', Buffer.from(String(k), 'utf8')).update(String(v), 'utf8').digest()).map((b) => (b > 127 ? b - 256 : b)),
      getUuid: () => crypto.randomUUID(),
      sleep() {},
      formatDate: (d, tz) => new Intl.DateTimeFormat('en-CA', { timeZone: tz, year: 'numeric', month: '2-digit', day: '2-digit' }).format(d)
    },
    ContentService: {
      MimeType: { JSON: 'json', TEXT: 'text' },
      createTextOutput: (s) => ({ _s: s, setMimeType() { return this; }, getContent() { return this._s; } })
    },
    SpreadsheetApp: {
      getActiveSpreadsheet: () => ss,
      flush: () => {
        stats.flushes++;
        stats.dirtySinceFlush = false;
      },
      getUi: () => ui
    },
    Logger: { log: (m) => logs.push(String(m)) }
  };
  vm.createContext(ctx);
  vm.runInContext(loadCode(), ctx, { filename: 'Code.gs' });
  const call = (req) => JSON.parse(ctx.doPost({ postData: { contents: JSON.stringify(req) } }).getContent());
  const run = (src) => vm.runInContext(src, ctx);
  const sheet = (n) => sheets.find((s) => s.name === n);
  return { ctx, call, run, sheet, sheets, props, logs, alerts, stats, cache, ss };
}

module.exports = { makeEnv, loadCode };
