/**
 * CONVEX_TRACKER — backend (Google Apps Script, bound to ONE Google Sheet)
 *
 * This script can only touch the spreadsheet it lives in:
 * @OnlyCurrentDoc
 *
 * How the data is kept
 *  - Three append-only log tabs: _m (sites, labourers, parties, payers, settings), _tx (money entries), _att (attendance).
 *    Every accepted record version is one row: [received time, user name, record JSON]. Nothing is ever edited in place.
 *  - Readable tabs (Transactions, Attendance, Sites, Labourers, Parties, Payers) are rebuilt from the logs by refreshMirror_().
 *    They are for reading only — edits made there never reach the app.
 *  - Users and the SHA-256 hashes of their keys live in Script Properties, never in the sheet.
 *    Nobody's key is stored anywhere: a lost key is replaced, never looked up.
 *
 * Who can do what
 *  - owner : everything.
 *  - member: only expenses / material receipts / attendance (and advances if allowed), only for the sites the owner assigned,
 *            and receives only that data. All of it is enforced here on the server, not just hidden in the app.
 *            He also sees the money on his own cash pool (advances given to him, what was noted as paid from it), can
 *            confirm an advance as received and note a cash count. Entries the owner verified, and days the owner closed
 *            for a site, are no longer his to change.
 */
var VERSION = '1.1';
var TZ = 'Asia/Kolkata';
var LOGS = { m: '_m', tx: '_tx', att: '_att' };
/** A lookup table with no inherited keys, so that TABLE['constructor'] / TABLE['__proto__'] are simply undefined. */
function dict_(o) {
  var m = Object.create(null);
  for (var k in o) m[k] = o[k];
  return m;
}
var MASTER_T = dict_({ site: 1, lab: 1, party: 1, payer: 1, set: 1 });
var TX_T = dict_({ exp: 1, inc: 1, bill: 1, pay: 1, upad: 1, settle: 1, lin: 1, lrep: 1, lout: 1, lrec: 1, xfer: 1, open: 1, cnt: 1 });
/** How each money entry moves the balance of the pool in its `p` (a transfer moves two pools; bills and cash counts move none). */
var POOL_SIGN = dict_({ exp: -1, inc: 1, pay: -1, upad: -1, settle: -1, lin: 1, lrep: -1, lout: -1, lrec: 1, open: 1 });
/** Nominal mass of TMT bars, kg per metre (IS 1786), for the "bars x 12 m" weight check. */
var KGM = dict_({ 8: 0.395, 10: 0.617, 12: 0.888, 16: 1.58, 20: 2.47, 25: 3.85, 32: 6.31 });
var DIAS = ['8', '10', '12', '16', '20', '25', '32'];
/** Material receipt details a member may send: text fields with their length limits, numbers with their maxima. */
var MAT_STR = dict_({ it: 40, qu2: 12, veh: 20, ch: 30, roy: 40, gr: 40, rm: 100, drv: 40 });
var MAT_NUM = dict_({ q2: 1e9, wg: 1e7, wt: 1e7, wn: 1e7 });
var MEMBER_ROWS_DAY = 3000; // rows one member may append per day
var ROLE = ''; // role of the authenticated caller of this execution
var PULL_ROWS = 3000; // log rows scanned per sync call
var MEMBER_WINDOW_DAYS = 62; // members receive only the last ~2 months
var ISO_RE = /^\d{4}-\d{2}-\d{2}$/;

function props_() {
  return PropertiesService.getScriptProperties();
}
function ss_() {
  return SpreadsheetApp.getActiveSpreadsheet();
}

/* ---------------- web app entry points ---------------- */
function doGet() {
  return ContentService.createTextOutput('CONVEX_TRACKER backend v' + VERSION + ' - OK').setMimeType(ContentService.MimeType.TEXT);
}

function doPost(e) {
  var res;
  try {
    res = handle_(JSON.parse(e.postData.contents));
  } catch (err) {
    res = { ok: false, err: 'server' };
    if (ROLE === 'owner' || (err && err.message === 'setup_needed')) res.msg = String((err && err.message) || err);
  }
  return ContentService.createTextOutput(JSON.stringify(res)).setMimeType(ContentService.MimeType.JSON);
}

function handle_(req) {
  if (!req || typeof req !== 'object') return { ok: false, err: 'bad_request' };
  var me = auth_(String(req.k || ''));
  if (!me) return authFail_();
  ROLE = me.role;
  switch (req.op) {
    case 'hello':
      return opHello_(me);
    case 'sync':
      return opSync_(me, req);
    case 'users':
      return me.role === 'owner' ? { ok: true, users: listUsers_(), names: userNames_() } : { ok: false, err: 'forbidden' };
    case 'userSave':
      return me.role === 'owner' ? opUserSave_(req.user || {}) : { ok: false, err: 'forbidden' };
    case 'userKey':
      return me.role === 'owner' ? opUserKey_(String(req.uid || '')) : { ok: false, err: 'forbidden' };
    case 'userDel':
      return me.role === 'owner' ? opUserDel_(String(req.uid || '')) : { ok: false, err: 'forbidden' };
    case 'mirror':
      return me.role === 'owner' ? opMirror_() : { ok: false, err: 'forbidden' };
    case 'hist':
      return me.role === 'owner' ? opHist_(String(req.id || ''), String(req.t || '')) : { ok: false, err: 'forbidden' };
    default:
      return { ok: false, err: 'op' };
  }
}

/* ---------------- users and keys ---------------- */
function sha_(s) {
  var bytes = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, s, Utilities.Charset.UTF_8);
  var hex = '';
  for (var i = 0; i < bytes.length; i++) {
    var b = bytes[i];
    if (b < 0) b += 256;
    hex += (b < 16 ? '0' : '') + b.toString(16);
  }
  return hex;
}
function newKey_() {
  return 'sh_' + (Utilities.getUuid() + Utilities.getUuid()).replace(/-/g, '').slice(0, 40);
}
function getUser_(uid) {
  var raw = props_().getProperty('U_' + uid);
  return raw ? JSON.parse(raw) : null;
}
function putUser_(u) {
  props_().setProperty('U_' + u.uid, JSON.stringify(u));
}
function pubUser_(u) {
  return {
    uid: u.uid,
    name: u.name,
    role: u.role,
    sites: u.sites || [],
    perms: u.perms || {},
    payer: u.payer || '',
    days: u.days || 0,
    active: u.active !== false,
    av: u.av || 0,
    seen: u.seen || 0
  };
}
/** uid → name of every user there ever was (entries keep the name of a supervisor who was removed later). */
function userNames_() {
  var all = props_().getProperties(),
    m = Object.create(null),
    k;
  for (k in all) if (k.indexOf('N_') === 0) m[k.slice(2)] = all[k];
  for (k in all) if (k.indexOf('U_') === 0) m[k.slice(2)] = JSON.parse(all[k]).name || '';
  return m;
}
function listUsers_() {
  var all = props_().getProperties(),
    out = [];
  for (var k in all)
    if (k.indexOf('U_') === 0) {
      var pu = pubUser_(JSON.parse(all[k]));
      pu.seen = Number(all['S_' + pu.uid]) || 0;
      out.push(pu);
    }
  out.sort(function (a, b) {
    return a.role === b.role ? String(a.name).localeCompare(String(b.name)) : a.role === 'owner' ? -1 : 1;
  });
  return out;
}
/** Hashes of all valid keys, cached so that a wrong key never costs a Properties read (50,000 a day). */
function keyHashes_() {
  var c = CacheService.getScriptCache(),
    raw = c.get('KH');
  if (raw === null) {
    var all = props_().getProperties(),
      a = [];
    for (var k in all) if (k.indexOf('K_') === 0) a.push(k.slice(2));
    raw = a.join(',');
    c.put('KH', raw, 600);
  }
  return raw;
}
function auth_(key) {
  if (!/^sh_[0-9a-f]{40}$/.test(key)) return null;
  var h = sha_(key);
  if (keyHashes_().indexOf(h) < 0) return null;
  var uid = props_().getProperty('K_' + h);
  if (!uid) return null;
  var u = getUser_(uid);
  return u && u.active !== false && u.kh === h ? u : null; // the user record decides: a left-over K_ entry opens nothing
}
function authFail_() {
  return { ok: false, err: 'auth' }; // keys are 150+ random bits; sleeping here only holds execution slots
}
function cleanIds_(a) {
  var out = [];
  (Array.isArray(a) ? a : []).forEach(function (x) {
    x = String(x || '');
    if (x && x.length <= 80 && out.indexOf(x) < 0) out.push(x);
  });
  return out.slice(0, 50);
}
function opUserSave_(d) {
  var isNew = !d.uid,
    u;
  if (isNew) {
    var uid;
    do {
      uid = 'u' + Utilities.getUuid().replace(/-/g, '').slice(0, 8);
    } while (getUser_(uid) || props_().getProperty('N_' + uid)); // an id is never given out twice: entries are owned by it
    u = { uid: uid, role: 'member', created: Date.now(), active: true };
  } else {
    u = getUser_(String(d.uid));
    if (!u) return { ok: false, err: 'no_user' };
  }
  var name = String(d.name || u.name || '')
    .trim()
    .slice(0, 60);
  if (!name) return { ok: false, err: 'name' };
  u.name = name;
  if (u.role !== 'owner') {
    var p = d.perms || {};
    u.sites = cleanIds_(d.sites);
    u.perms = { exp: !!p.exp, mat: !!p.mat, att: !!p.att, upad: !!p.upad };
    u.payer = String(d.payer || '').slice(0, 80);
    var days = Math.floor(Number(d.days));
    u.days = isFinite(days) && days >= 0 && days <= 365 ? days : 7;
    if (d.active !== undefined) u.active = !!d.active;
  }
  u.av = Date.now(); // access version: the member's app does a full refresh when this changes
  var out = { ok: true };
  if (isNew) {
    var key = newKey_();
    u.kh = sha_(key);
    out.key = key; // shown once; only the hash is stored
  }
  putUser_(u); // the user first: a key entry without a user must never exist
  if (isNew) {
    props_().setProperty('K_' + u.kh, u.uid);
    CacheService.getScriptCache().remove('KH');
  }
  out.user = pubUser_(u);
  return out;
}
function opUserKey_(uid) {
  var u = getUser_(uid);
  if (!u) return { ok: false, err: 'no_user' };
  var key = newKey_();
  setKey_(u, key);
  return { ok: true, key: key, user: pubUser_(u) };
}
/** Replace a user's key. The old key stops working with the first write. */
function setKey_(u, key) {
  var oldKh = u.kh;
  u.kh = sha_(key);
  putUser_(u);
  props_().setProperty('K_' + u.kh, u.uid);
  if (oldKh) props_().deleteProperty('K_' + oldKh);
  CacheService.getScriptCache().remove('KH');
}
function opUserDel_(uid) {
  var u = getUser_(uid);
  if (!u) return { ok: false, err: 'no_user' };
  if (u.role === 'owner') return { ok: false, err: 'owner' };
  props_().deleteProperty('U_' + uid); // access ends here
  props_().setProperty('N_' + uid, String(u.name || '')); // his entries keep showing his name
  if (u.kh) props_().deleteProperty('K_' + u.kh);
  props_().deleteProperty('S_' + uid);
  CacheService.getScriptCache().remove('KH');
  return { ok: true };
}

/* ---------------- a member's place in the logs, as a sealed token ---------------- */
// Plain row numbers would tell a supervisor how much is being entered at the sites he cannot see.
function hex_(bytes) {
  var hex = '';
  for (var i = 0; i < bytes.length; i++) {
    var b = bytes[i] < 0 ? bytes[i] + 256 : bytes[i];
    hex += (b < 16 ? '0' : '') + b.toString(16);
  }
  return hex;
}
var SEAL = ''; // secret of this Sheet, read once per execution
function mac_(msg) {
  if (!SEAL) {
    var P = props_();
    SEAL = P.getProperty('SEAL') || '';
    if (!SEAL) {
      SEAL = Utilities.getUuid() + Utilities.getUuid();
      P.setProperty('SEAL', SEAL);
    }
  }
  return hex_(Utilities.computeHmacSha256Signature(msg, SEAL));
}
function xorHex_(hexIn, keyHex) {
  var out = '';
  for (var i = 0; i < hexIn.length; i += 2) {
    var v = parseInt(hexIn.substr(i, 2), 16) ^ parseInt(keyHex.substr(i, 2), 16);
    out += (v < 16 ? '0' : '') + v.toString(16);
  }
  return out;
}
function seal_(me, cp) {
  var plain = [cp.m, cp.tx, cp.att].join('.'),
    hexIn = '';
  while (plain.length < 32) plain += ' '; // always the same length
  for (var i = 0; i < 32; i++) hexIn += (plain.charCodeAt(i) < 16 ? '0' : '') + plain.charCodeAt(i).toString(16);
  var nonce = Utilities.getUuid().replace(/-/g, '').slice(0, 16),
    body = xorHex_(hexIn, mac_('ks|' + me.uid + '|' + nonce));
  return 'c1.' + nonce + '.' + body + '.' + mac_('ok|' + me.uid + '|' + nonce + '|' + body).slice(0, 24);
}
/** → {m, tx, att} row numbers, or null for anything that is not a token this script gave to this user. */
function unseal_(me, tok) {
  var m = typeof tok === 'string' ? /^c1\.([0-9a-f]{16})\.([0-9a-f]{64})\.([0-9a-f]{24})$/.exec(tok) : null;
  if (!m || mac_('ok|' + me.uid + '|' + m[1] + '|' + m[2]).slice(0, 24) !== m[3]) return null;
  var hexOut = xorHex_(m[2], mac_('ks|' + me.uid + '|' + m[1])),
    plain = '';
  for (var i = 0; i < 64; i += 2) plain += String.fromCharCode(parseInt(hexOut.substr(i, 2), 16));
  var p = /^(\d{1,9})\.(\d{1,9})\.(\d{1,9}) *$/.exec(plain);
  return p ? { m: +p[1], tx: +p[2], att: +p[3] } : null;
}
function touchSeen_(me) {
  // never putUser_(me) here: `me` was read when the request started and the owner may have changed the user since
  var c = CacheService.getScriptCache(),
    k = 'seen_' + me.uid;
  if (c.get(k)) return;
  c.put(k, '1', 1800);
  props_().setProperty('S_' + me.uid, String(Date.now()));
}

/* ---------------- log tabs ---------------- */
function tabOf_(t) {
  return MASTER_T[t] ? 'm' : t === 'att' ? 'att' : TX_T[t] ? 'tx' : null;
}
function log_(name) {
  var sh = ss_().getSheetByName(LOGS[name]);
  if (!sh) throw new Error('setup_needed');
  return sh;
}
function readJson_(sh, fromRow, toRow) {
  if (toRow < fromRow) return [];
  var vals = sh.getRange(fromRow, 3, toRow - fromRow + 1, 1).getValues(),
    out = [];
  for (var i = 0; i < vals.length; i++) {
    var r = null;
    if (vals[i][0]) {
      try {
        r = JSON.parse(vals[i][0]);
      } catch (e) {}
    }
    out.push(r);
  }
  return out;
}
/** `textCols`: columns of the new rows that must stay plain text whatever they look like (set before writing). */
function appendRows_(sh, rows, textCols) {
  var last = sh.getLastRow(),
    need = last + rows.length,
    max = sh.getMaxRows();
  if (need > max) sh.insertRowsAfter(max, need - max + 200);
  (textCols || []).forEach(function (c) {
    sh.getRange(last + 1, c, rows.length, 1).setNumberFormat('@');
  });
  sh.getRange(last + 1, 1, rows.length, rows[0].length).setValues(rows);
}
function appendRecs_(name, recs, who) {
  var now = new Date();
  appendRows_(
    log_(name),
    recs.map(function (r) {
      return [now, safe_(who), JSON.stringify(r)];
    }),
    [2, 3]
  );
}
function latest_(recs) {
  var m = Object.create(null);
  recs.forEach(function (r) {
    if (!r || !r.id) return;
    var o = m[r.id];
    if (!o || (r.u || 0) >= (o.u || 0)) m[r.id] = r;
  });
  return m;
}
function tabState_(name) {
  var sh = log_(name);
  return latest_(readJson_(sh, 2, sh.getLastRow()));
}
function mastersState_() {
  return tabState_('m');
}
/** Same content? (The time stamp and the marks this script adds itself do not count.) */
function same_(a, b) {
  if (!a || !b) return false;
  var x = JSON.parse(JSON.stringify(a)),
    y = JSON.parse(JSON.stringify(b)),
    ks = Object.keys(x).concat(Object.keys(y)),
    skip = { u: 1, w: 1, mb: 1, vf: 1, ak: 1, bu: 1 };
  for (var i = 0; i < ks.length; i++) if (!skip[ks[i]] && JSON.stringify(x[ks[i]]) !== JSON.stringify(y[ks[i]])) return false;
  return true;
}
function rowsKey_(me) {
  return 'w_' + me.uid + '_' + todayIST_();
}
function rowsLeft_(me) {
  return MEMBER_ROWS_DAY - Number(CacheService.getScriptCache().get(rowsKey_(me)) || 0);
}
function rowsUsed_(me, n) {
  var c = CacheService.getScriptCache();
  if (n) c.put(rowsKey_(me), String(Number(c.get(rowsKey_(me)) || 0) + n), 21600);
}
/** Text typed by users must never become a formula in the sheet. */
function safe_(v) {
  return typeof v === 'string' && /^[=+\-@\t\r]/.test(v) ? "'" + v : v;
}
function todayIST_() {
  return Utilities.formatDate(new Date(), TZ, 'yyyy-MM-dd');
}
function addDays_(iso, n) {
  var p = iso.split('-'),
    d = new Date(Date.UTC(+p[0], +p[1] - 1, +p[2]));
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

/* ---------------- what a member may write ---------------- */
function str_(v, max) {
  return (v == null ? '' : String(v)).slice(0, max);
}
function base_(r) {
  if (!r || typeof r !== 'object') return 'bad_record';
  if (typeof r.id !== 'string' || !r.id || r.id.length > 80) return 'bad_id';
  if (typeof r.t !== 'string' || !tabOf_(r.t)) return 'bad_type';
  if (typeof r.u !== 'number' || !isFinite(r.u) || r.u < 1) return 'bad_u';
  r.u = Math.floor(r.u); // whole milliseconds
  return '';
}
function checkOwner_(me, r) {
  var e = base_(r);
  if (e) return { err: e };
  if (JSON.stringify(r).length > 40000) return { err: 'too_big' };
  if (r.u > Date.now() + 300000) r.u = Date.now();
  if (!r.by) r.by = me.uid;
  delete r.mb; // set by this script only, on a supervisor's change (see mergeLab_)
  delete r.bu; // "made on the version with this time stamp": only read for a supervisor's change (see push_)
  r.w = me.uid; // who wrote this version
  return { rec: r };
}
/**
 * Labourers are the one record both sides edit: the owner sets bhav / site, a supervisor may fix name / phone / active.
 * When the owner's change was made on a copy from before the supervisor's change, keep both instead of losing one.
 */
function mergeLab_(r, st) {
  if (!st || st.t !== 'lab' || st.mb === undefined || r.x || st.x) return r;
  if (!(r.u <= st.u && r.u > st.mb)) return r;
  var m = JSON.parse(JSON.stringify(r));
  ['n', 'ph', 'act'].forEach(function (k) {
    if (st[k] !== undefined) m[k] = st[k];
  });
  m.u = st.u + 1;
  return m;
}
function memberTypes_(me) {
  var p = me.perms || {},
    t = Object.create(null);
  if (p.exp) t.exp = 1;
  if (p.mat) t.bill = 1;
  if (p.upad) t.upad = 1;
  if ((p.exp || p.upad) && me.payer) t.cnt = 1; // whoever handles cash can note a cash count of his own pool
  return t;
}
/** Has the owner closed this day for this site? Up to and including `lk`, a member changes nothing there. */
function lockedOn_(M, s, d) {
  var st = typeof s === 'string' && s ? M[s] : null;
  return !!(st && st.t === 'site' && typeof st.lk === 'string' && ISO_RE.test(st.lk) && typeof d === 'string' && d <= st.lk);
}
function mode_(m) {
  return m === 'bank' || m === 'upi' ? m : 'cash';
}
function addPool_(ob, x, pid) {
  var a = Number(x.a) || 0;
  if (x.t === 'xfer') {
    if (x.p === pid) ob[mode_(x.m)] -= a;
    if (x.p2 === pid) ob[mode_(x.m2)] += a;
    return;
  }
  if (POOL_SIGN[x.t] && x.p === pid) ob[mode_(x.m)] += POOL_SIGN[x.t] * a;
}
/** Copies the material details of a receipt, cleaned: only known fields, text cut to length, numbers in range. */
function matFields_(r, rec) {
  var k, v;
  for (k in MAT_STR) if (r[k] != null && r[k] !== '') rec[k] = str_(r[k], MAT_STR[k]);
  for (k in MAT_NUM) {
    v = Number(r[k]);
    if (r[k] != null && r[k] !== '' && isFinite(v) && v > 0 && v <= MAT_NUM[k]) rec[k] = Math.round(v * 1000) / 1000;
  }
  if (r.ok === 1 || r.ok === 0) rec.ok = r.ok;
  if (r.br && typeof r.br === 'object' && !Array.isArray(r.br)) {
    var b = {},
      n = 0;
    DIAS.forEach(function (d) {
      var x = Math.floor(Number(r.br[d]));
      if (isFinite(x) && x > 0 && x <= 100000) {
        b[d] = x;
        n++;
      }
    });
    if (n) rec.br = b;
  }
}
function inSites_(me, s) {
  return !!s && (me.sites || []).indexOf(s) >= 0;
}
/** '' when the member may enter for this site today: it is his, it exists, it is neither deleted nor closed. */
function siteErr_(me, M, s) {
  if (typeof s !== 'string' || !inSites_(me, s)) return 'site';
  var st = M[s];
  if (!st || st.t !== 'site' || st.x) return 'site';
  return st.st === 'closed' ? 'closed' : '';
}
/** Ids created by a member must carry his prefix and a kind letter, so he can never overwrite anyone else's record. */
function memberIdOk_(me, id, kind) {
  return new RegExp('^' + me.uid + '-' + kind + '[a-z0-9]{6,40}$').test(id);
}
/**
 * `since` = when this member's phone last reached the Sheet. A phone at a site can be without network for days, so the
 * "how many days back" rule counts from the day the entry was made on the phone - but never from before `since`, and never
 * from the future: a made-up time stamp cannot open the window further than "his days before his previous sync".
 */
function checkMember_(me, r, M, today, prev, since) {
  var e = base_(r);
  if (e) return { err: e };
  var now = Date.now(),
    u = r.u > now + 300000 ? now : r.u,
    p = me.perms || {},
    madeDay = Utilities.formatDate(new Date(Math.min(now, Math.max(u, since || 0))), TZ, 'yyyy-MM-dd'),
    minD = me.days ? addDays_(madeDay, -me.days) : '0000-00-00',
    maxD = addDays_(today, 1),
    cur = M[r.id],
    se = siteErr_(me, M, r.s),
    rec,
    lab;
  var dateOk = function (d) {
    return typeof d === 'string' && ISO_RE.test(d) && addDays_(d, 0) === d && d >= minD && d <= maxD; // a real calendar day
  };
  if (r.t === 'exp' || r.t === 'bill' || r.t === 'upad' || r.t === 'cnt') {
    if (!memberTypes_(me)[r.t]) return { err: 'not_allowed' };
    if (!memberIdOk_(me, r.id, 't')) return { err: 'not_yours' };
    // the version stored NOW must also be one he may touch: no re-dating, moving or re-typing of an entry that is locked for him
    var old = prev(r.id, 'tx');
    if (old && !memberTypes_(me)[old.t]) return { err: 'not_allowed' };
    if (old && !inSites_(me, old.s)) return { err: 'site' };
    if (old && !dateOk(old.d)) return { err: 'date' };
    if (se) return { err: se };
    if (!dateOk(r.d)) return { err: 'date' };
    var a = Number(r.a) || 0,
      q = Number(r.q) || 0;
    if (!isFinite(a) || a < 0 || a > 1e9 || !isFinite(q) || q < 0 || q > 1e9) return { err: 'amount' };
    rec = { id: r.id, t: r.t, s: r.s, d: r.d, a: Math.round(a * 100) / 100, u: u, by: me.uid, w: me.uid };
    if (r.t !== 'bill') {
      rec.p = old && old.p ? old.p : me.payer || ''; // the pool the owner assigned to this member - or what the owner put on this entry since
      rec.m = r.t !== 'cnt' && (r.m === 'bank' || r.m === 'upi') ? r.m : 'cash'; // a count is of cash in hand
    }
    if (r.t === 'upad') {
      lab = typeof r.l === 'string' ? M[r.l] : null;
      if (!lab || lab.t !== 'lab' || lab.x || !inSites_(me, lab.s)) return { err: 'labourer' };
      rec.l = r.l;
    } else if (r.t !== 'cnt') {
      rec.c = str_(r.c, 40);
      if (r.pt) {
        var pt = typeof r.pt === 'string' ? M[r.pt] : null;
        if (!pt || pt.t !== 'party' || (pt.k !== 'vendor' && pt.k !== 'mukadam')) return { err: 'party' };
        rec.pt = r.pt;
      }
      if (q > 0) {
        rec.q = q;
        rec.qu = str_(r.qu, 12);
      }
      if (r.t === 'bill') matFields_(r, rec);
    }
    // a material receipt needs some quantity (pieces, weight, bars...), an expense an amount; a cash count may be zero
    if (r.t === 'bill' ? !(a > 0 || q > 0 || rec.q2 > 0 || rec.wn > 0 || rec.br) : r.t !== 'cnt' && !(a > 0)) return { err: 'amount' };
    rec.n = str_(r.n, 500);
    if (r.x) rec.x = true;
    // checked by the owner, or inside a closed period: refused, unless it changes nothing (a repeat after a lost answer)
    var lockErr = old && old.vf ? 'verified' : (old && lockedOn_(M, old.s, old.d)) || lockedOn_(M, r.s, r.d) ? 'locked' : '';
    return lockErr ? { rec: rec, lockErr: lockErr } : { rec: rec };
  }
  if (r.t === 'xfer') {
    // the only change a member may make to a transfer: "I received this advance" on a transfer into his own pool
    if (!me.payer || !(p.exp || p.upad)) return { err: 'not_allowed' };
    var ox = prev(r.id, 'tx');
    if (!ox || ox.t !== 'xfer' || ox.x || ox.p2 !== me.payer) return { err: 'not_allowed' };
    rec = JSON.parse(JSON.stringify(ox));
    rec.ak = Date.now();
    rec.u = u;
    rec.w = me.uid;
    return { rec: rec, ack: true };
  }
  if (r.t === 'att') {
    if (!p.att) return { err: 'not_allowed' };
    if (!dateOk(r.d)) return { err: 'date' };
    lab = typeof r.l === 'string' ? M[r.l] : null;
    if (!lab || lab.t !== 'lab' || lab.x || !inSites_(me, lab.s)) return { err: 'labourer' };
    if (r.id !== r.l + '_' + r.d) return { err: 'bad_id' };
    if (se) return { err: se };
    var oldA = prev(r.id, 'att');
    if (oldA && !inSites_(me, oldA.s)) return { err: 'elsewhere' }; // marked at a site that is not his: not his to replace
    var v = Number(r.v);
    if (!isFinite(v) || v < 0 || v > 99) return { err: 'value' };
    rec = { id: r.id, t: 'att', s: r.s, d: r.d, l: r.l, v: v, u: u, by: me.uid, w: me.uid };
    if (r.x) rec.x = true;
    return (oldA && lockedOn_(M, oldA.s, oldA.d)) || lockedOn_(M, r.s, r.d) ? { rec: rec, lockErr: 'locked' } : { rec: rec };
  }
  if (r.t === 'lab') {
    if (!p.att) return { err: 'not_allowed' };
    var name = str_(r.n, 60).trim();
    if (cur) {
      // existing labourer of his site: he may change name / phone / active only — rates stay as the owner set them
      if (cur.t !== 'lab' || !inSites_(me, cur.s)) return { err: 'not_allowed' };
      if (siteErr_(me, M, cur.s)) return { err: siteErr_(me, M, cur.s) };
      rec = JSON.parse(JSON.stringify(cur));
      if (name) rec.n = name;
      if (r.ph !== undefined) rec.ph = str_(r.ph, 20);
      if (r.act !== undefined) rec.act = r.act !== false;
      rec.u = Math.max(u, (cur.u || 0) + 1);
      rec.mb = cur.mb !== undefined ? cur.mb : cur.u || 0; // the owner's version this change sits on
      rec.w = me.uid;
      return { rec: rec };
    }
    if (!memberIdOk_(me, r.id, 'l')) return { err: 'not_allowed' }; // same answer as for an existing foreign id
    if (!name) return { err: 'name' };
    if (se) return { err: se };
    return {
      rec: { id: r.id, t: 'lab', n: name, k: r.k === 'G' ? 'G' : 'L', s: r.s, ph: str_(r.ph, 20), act: true, rates: [{ f: '2000-01-01', r: 0 }], u: u, by: me.uid, w: me.uid, mb: 0 }
    };
  }
  if (r.t === 'party') {
    if (!p.mat && !p.exp) return { err: 'not_allowed' };
    if (!memberIdOk_(me, r.id, 'p')) return { err: 'not_yours' };
    if (cur && (cur.t !== 'party' || cur.k !== 'vendor')) return { err: 'bad_id' };
    var pn = str_(r.n, 80).trim();
    if (!pn) return { err: 'name' };
    if (cur) {
      // his own supplier: the name (and a phone number, if he typed one) - whatever else the owner keeps on it stays
      rec = JSON.parse(JSON.stringify(cur));
      rec.n = pn;
      if (r.ph) rec.ph = str_(r.ph, 20);
      rec.u = Math.max(u, (cur.u || 0) + 1);
      rec.w = me.uid;
      return { rec: rec };
    }
    return { rec: { id: r.id, t: 'party', n: pn, k: 'vendor', ph: str_(r.ph, 20), u: u, by: me.uid, w: me.uid } };
  }
  return { err: 'not_allowed' };
}

/* ---------------- what a member may read ---------------- */
function pick_(r, keys) {
  var o = {};
  keys.forEach(function (k) {
    if (r[k] !== undefined) o[k] = r[k];
  });
  return o;
}
/** Fields of his own money entries / material receipts that a member receives. */
var OWN_F = ['id', 't', 's', 'd', 'a', 'p', 'm', 'c', 'pt', 'l', 'n', 'q', 'qu', 'q2', 'qu2', 'it', 'veh', 'ch', 'roy', 'wg', 'wt', 'wn', 'br', 'gr', 'ok', 'rm', 'drv', 'u', 'by', 'x', 'vf'];
/** Fields of other entries on his cash pool (advances to him, what was noted as paid from his cash): the money only. */
var POOL_F = ['id', 't', 'd', 'a', 'p', 'm', 'p2', 'm2', 'n', 'c', 'u', 'x', 'ak', 'vf'];
/** Every field a member receives is named here. Whatever is not listed never leaves the Sheet for his phone. */
function viewFor_(me, r, minD) {
  if (me.role === 'owner') return r;
  var p = me.perms || {},
    money = p.exp || p.mat || p.upad;
  if (!(me.sites || []).length || !(money || p.att)) return null; // no site or no permission: nothing at all
  switch (r.t) {
    case 'site':
      return inSites_(me, r.id) ? pick_(r, ['id', 't', 'n', 'code', 'col', 'st', 'lk', 'u', 'x']) : null;
    case 'lab':
      return (p.att || p.upad) && inSites_(me, r.s) ? pick_(r, ['id', 't', 'n', 'k', 's', 'ph', 'act', 'u', 'x']) : null; // no rates
    case 'party':
      return (p.exp || p.mat) && (r.k === 'vendor' || r.k === 'mukadam') ? pick_(r, ['id', 't', 'n', 'k', 'u', 'x']) : null; // names only, to pick a supplier
    case 'payer':
      return (p.exp || p.upad) && r.id === me.payer ? pick_(r, ['id', 't', 'n', 'u', 'x']) : null;
    case 'set':
      return p.exp || p.mat ? pick_(r, ['id', 't', 'cats', 'u']) : null;
    case 'att':
      return p.att && inSites_(me, r.s) && typeof r.d === 'string' && r.d >= minD ? pick_(r, ['id', 't', 's', 'd', 'l', 'v', 'u', 'x']) : null;
    default:
      if (!TX_T[r.t] || typeof r.d !== 'string' || r.d < minD) return null;
      // money entries: the ones he entered himself, of the kinds he is allowed, for his sites
      if (memberTypes_(me)[r.t] && String(r.id).indexOf(me.uid + '-t') === 0 && inSites_(me, r.s)) return pick_(r, OWN_F);
      // and whatever moves the money of his own pool, so he can see what he received and what he should have in hand
      if (me.payer && (p.exp || p.upad) && (r.p === me.payer || r.p2 === me.payer)) {
        var o = pick_(r, POOL_F);
        if (inSites_(me, r.s)) o.s = r.s;
        return o;
      }
      return null;
  }
}
/** Balance of a member's pool from everything dated before `minD` (older entries are not sent to his phone). */
function poolOpening_(me, st, minD) {
  var ob = { cash: 0, bank: 0, upi: 0 };
  for (var id in st) {
    var x = st[id];
    if (x && !x.x && typeof x.d === 'string' && x.d < minD) addPool_(ob, x, me.payer);
  }
  for (var k in ob) ob[k] = Math.round(ob[k] * 100) / 100;
  return ob;
}
/** Every stored version of one record, oldest first (owner only): who sent what, and when the Sheet received it. */
function opHist_(id, t) {
  var name = tabOf_(t);
  if (!name || !id || id.length > 80) return { ok: false, err: 'bad_request' };
  var sh = log_(name),
    last = sh.getLastRow(),
    out = [];
  if (last < 2) return { ok: true, list: out };
  var vals = sh.getRange(2, 1, last - 1, 3).getValues(),
    needle = '"id":' + JSON.stringify(id);
  for (var i = 0; i < vals.length; i++) {
    var js = String(vals[i][2] || '');
    if (js.indexOf(needle) < 0) continue;
    try {
      var r = JSON.parse(js);
      if (r && r.id === id) out.push({ at: isDate_(vals[i][0]) ? vals[i][0].getTime() : 0, by: String(vals[i][1] || ''), r: r });
    } catch (e) {}
  }
  return { ok: true, list: out.slice(-60) };
}

/* ---------------- sync: push then pull, in one call ---------------- */
function push_(me, recs) {
  var acc = [],
    rej = [],
    fix = [], // stored versions a supervisor's phone should take as they are, because nothing new was stored for what it sent
    rows = { m: [], tx: [], att: [] },
    today = todayIST_(),
    M = me.role === 'owner' ? null : mastersState_(),
    OM = null, // masters, read only when an owner's batch holds a labourer
    since = M ? Math.max(Number(props_().getProperty('S_' + me.uid)) || 0, Number(me.created) || 0) : 0, // his previous sync
    viewD = addDays_(today, -MEMBER_WINDOW_DAYS),
    X = {}, // latest stored tx / att versions, read only when a member's batch needs them
    prev = function (id, name) {
      if (!X[name]) X[name] = tabState_(name);
      return X[name][id];
    },
    left = M ? rowsLeft_(me) : Infinity;
  // masters first, so a labourer created in this batch exists before his attendance is checked
  var sorted = recs.slice().sort(function (a, b) {
    return (a && MASTER_T[a.t] ? 0 : 1) - (b && MASTER_T[b.t] ? 0 : 1);
  });
  sorted.forEach(function (r) {
    var v;
    try {
      if (M) v = checkMember_(me, r, M, today, prev, since);
      else {
        v = checkOwner_(me, r);
        if (!v.err && v.rec.t === 'lab') {
          OM = OM || mastersState_();
          v.rec = mergeLab_(v.rec, OM[v.rec.id]);
          OM[v.rec.id] = v.rec;
        }
      }
    } catch (e) {
      v = { err: 'invalid' };
    }
    if (v.err) {
      rej.push({ id: r && r.id, why: v.err });
      return;
    }
    var name = tabOf_(v.rec.t),
      was = M ? (name === 'm' ? M[v.rec.id] : X[name] && X[name][v.rec.id]) : null;
    if (!was && v.lockErr) return rej.push({ id: v.rec.id, why: v.lockErr }); // a new entry in a closed period
    if (was) {
      // a supervisor changes something that is stored already
      var cur = null;
      try {
        cur = viewFor_(me, was, viewD); // the stored version, cut down to the fields he may see
      } catch (e2) {}
      var keep = function () {
        acc.push(v.rec.id); // acknowledged, no new row; his phone takes the stored version, so both sides hold the same thing
        if (cur) fix.push(cur);
      };
      if (v.ack) {
        if (was.ak) return keep(); // received already
      } else if (same_(was, v.rec)) return keep(); // says nothing new (a repeat after a lost answer, or a save without a change)
      if (v.lockErr) return rej.push(cur ? { id: v.rec.id, why: v.lockErr, cur: cur } : { id: v.rec.id, why: v.lockErr });
      var based = r.bu === was.u, // his phone was showing the stored version when he made the change…
        own = was.w === me.uid; // …or the stored version is his own
      // somebody changed it and his phone had not seen that yet: nothing is overwritten blind. He gets the stored
      // version back and can make his change again on top of it.
      if (!based && !own) return rej.push(cur ? { id: v.rec.id, why: 'changed', cur: cur } : { id: v.rec.id, why: 'changed' });
      if (!based && v.rec.u < was.u) return keep(); // an older version of his own that arrived late
      if (v.rec.u <= was.u) v.rec.u = was.u + 1; // made on the stored version, so it is the newer one - whatever the phone's clock said
    }
    if (left <= 0) return rej.push({ id: v.rec.id, why: 'quota' });
    left--;
    rows[name].push(v.rec);
    if (M && name === 'm') M[v.rec.id] = v.rec;
    if (X[name]) X[name][v.rec.id] = v.rec;
    acc.push(v.rec.id);
  });
  ['m', 'tx', 'att'].forEach(function (name) {
    if (rows[name].length) appendRecs_(name, rows[name], me.name);
  });
  if (M) rowsUsed_(me, rows.m.length + rows.tx.length + rows.att.length);
  return fix.length ? { acc: acc, rej: rej, fix: fix } : { acc: acc, rej: rej };
}

function pull_(me, req) {
  var minD = addDays_(todayIST_(), -MEMBER_WINDOW_DAYS);
  var member = me.role !== 'owner';
  if (member && req.full) return pullMemberFull_(me, req, minD);
  var since = req.full ? {} : (member ? unseal_(me, req.since) : req.since) || {},
    out = { recs: [], cp: {}, more: false },
    budget = PULL_ROWS,
    seen = Object.create(null);
  ['m', 'tx', 'att'].forEach(function (name) {
    var sh = log_(name),
      last = sh.getLastRow(),
      from = Math.max(2, (Math.floor(Number(since[name])) || 1) + 1);
    if (!(from <= last + 1)) from = 2; // not a row of this log (it is shorter than the checkpoint, or the number is nonsense): start over
    if (budget <= 0) {
      out.cp[name] = from - 1;
      if (from <= last) out.more = true;
      return;
    }
    var to = Math.min(last, from + budget - 1),
      rows = readJson_(sh, from, to);
    budget -= rows.length;
    rows.forEach(function (r) {
      if (!r) return;
      var v = null;
      try {
        v = viewFor_(me, r, minD);
      } catch (e) {}
      if (!v) return;
      var o = seen[v.id];
      if (!o || (v.u || 0) >= (o.u || 0)) seen[v.id] = v;
    });
    out.cp[name] = Math.max(1, to);
    if (to < last) out.more = true;
  });
  for (var id in seen) out.recs.push(seen[id]);
  if (member) out.cp = seal_(me, out.cp);
  return out;
}

/** A member's full refresh: the latest version of everything he may see (the app then drops whatever is not in it). */
function pullMemberFull_(me, req, minD) {
  var out = { recs: [], cp: {}, more: false, full: true },
    all = [],
    pm = me.perms || {};
  ['m', 'tx', 'att'].forEach(function (name) {
    var sh = log_(name),
      last = sh.getLastRow(),
      st = latest_(readJson_(sh, 2, last));
    out.cp[name] = Math.max(1, last);
    for (var id in st) {
      var v = null;
      try {
        v = viewFor_(me, st[id], minD);
      } catch (e) {}
      if (v) all.push(v);
    }
    // his phone receives only the last ~2 months: what his pool held before that arrives as one opening figure
    if (name === 'tx' && me.payer && (pm.exp || pm.upad) && (me.sites || []).length)
      all.push({ id: 'pb_' + me.uid, t: 'pbal', p: me.payer, d: minD, pb: poolOpening_(me, st, minD), u: Date.now() });
  });
  // pages are "after this id" in a fixed order: a numeric offset skips records when the list changes between two pages
  all.sort(function (a, b) {
    return a.id < b.id ? -1 : a.id > b.id ? 1 : 0;
  });
  var i = 0;
  if (typeof req.off === 'string') while (i < all.length && all[i].id <= req.off) i++;
  out.recs = all.slice(i, i + 2000);
  if (i + 2000 < all.length) {
    out.more = true;
    out.off = out.recs[out.recs.length - 1].id;
  }
  out.cp = seal_(me, out.cp);
  return out;
}

function opHello_(me) {
  log_('m'); // "setup_needed" right here, before a device is connected to a Sheet that is not ready
  var out = { ok: true, now: Date.now(), v: VERSION, me: pubUser_(me), epoch: props_().getProperty('EPOCH') || '' };
  if (me.role === 'owner') out.info = { sheet: ss_().getUrl(), name: ss_().getName() };
  touchSeen_(me);
  return out;
}

function opSync_(me, req) {
  var out = { ok: true, now: Date.now(), v: VERSION, me: pubUser_(me), epoch: props_().getProperty('EPOCH') || '' };
  var recs = Array.isArray(req.recs) ? req.recs : [];
  if (recs.length > 500) return { ok: false, err: 'too_many' };
  if (recs.length) {
    var lock = LockService.getScriptLock();
    if (!lock.tryLock(25000)) return { ok: false, err: 'busy' };
    try {
      out.res = push_(me, recs);
    } finally {
      SpreadsheetApp.flush(); // "call SpreadsheetApp.flush() prior to releasing the lock" (Lock.releaseLock docs)
      lock.releaseLock();
    }
  }
  var sameEpoch = !req.epoch || req.epoch === out.epoch;
  if (!sameEpoch) out.reset = true; // different backend than the app last talked to: start from the beginning
  try {
    var p = pull_(me, sameEpoch ? req : { full: true });
    out.recs = p.recs;
    out.cp = p.cp;
    out.more = p.more;
    if (p.full) out.full = true;
    if (p.off) out.off = p.off;
  } catch (e) {
    // what was accepted above stays accepted: the app must not send it again and again because reading failed
    out.recs = [];
    out.more = false;
    out.pullErr = me.role === 'owner' ? String((e && e.message) || e).slice(0, 200) : '1';
    delete out.reset;
  }
  touchSeen_(me);
  try {
    maybeMirror_();
  } catch (e) {}
  return out;
}

/* ---------------- readable tabs (one-way mirror of the logs) ---------------- */
// `text`: columns (1-based) kept as plain text, so "0045" stays "0045" and "1-2" never becomes a date
var MIRROR = {
  tx: { tab: 'Transactions', head: ['id', 'તારીખ', 'Site', 'પ્રકાર', 'રકમ', 'Sign', 'ખાતું (કોણે)', 'Mode', 'Category', 'પાર્ટી', 'મજૂર', 'જથ્થો', 'Unit', 'Note', 'Entry by', 'Status', 'Updated', 'Deleted'], text: [1, 2, 13, 14] },
  att: { tab: 'Attendance', head: ['id', 'તારીખ', 'Site', 'મજૂર', 'હાજરી', 'Entry by', 'Updated', 'Deleted'], text: [1, 2] },
  site: { tab: 'Sites', head: ['id', 'નામ', 'Code', 'Client', 'Status', 'હિસાબ બંધ તારીખ', 'Updated', 'Deleted'], text: [1, 3, 6] },
  lab: { tab: 'Labourers', head: ['id', 'નામ', 'પ્રકાર', 'Site', 'Bhav (હાલ)', 'Active', 'Phone', 'Updated', 'Deleted'], text: [1, 7] },
  party: { tab: 'Parties', head: ['id', 'નામ', 'પ્રકાર', 'Phone', 'Updated', 'Deleted'], text: [1, 4] },
  payer: { tab: 'Payers', head: ['id', 'નામ', 'Updated', 'Deleted'], text: [1] },
  mat: {
    tab: 'Material',
    head: ['id', 'તારીખ', 'Site', 'માલ', 'પાર્ટી', 'જથ્થો', 'Unit', 'જથ્થો-2', 'Unit-2', 'ગાડી નંબર', 'ચલણ નંબર', 'રોયલ્ટી પાસ', 'કાંટો Gross kg', 'Tare kg', 'Net kg', 'સળિયા mm:નંગ', 'ગણતરી વજન kg', 'Grade / Brand', 'માલ બરાબર?', 'Remark', 'Note', 'રકમ', 'Entry by', 'Status', 'Updated', 'Deleted'],
    text: [1, 2, 7, 9, 10, 11, 12, 16, 18, 20, 21],
    row: matRow_
  }
};
var TYPE_L = { exp: 'ખર્ચ', inc: 'આવક', bill: 'ઉધાર બિલ / માલ', pay: 'પાર્ટીને ચૂકવ્યા', upad: 'ઉપાડ', settle: 'મજૂર હિસાબ ચૂકવ્યો', lin: 'ઉછીના લીધા', lrep: 'ઉછીના પાછા આપ્યા', lout: 'ઉછીના આપ્યા', lrec: 'ઉછીના પાછા મળ્યા', xfer: 'Transfer', open: 'Opening balance', cnt: 'રોકડ ગણતરી' };
var TYPE_SIGN = { exp: -1, inc: 1, bill: 0, pay: -1, upad: -1, settle: -1, lin: 1, lrep: -1, lout: -1, lrec: 1, xfer: 0, open: 1, cnt: 0 };
var ITEM_L = { cem: 'સિમેન્ટ', stl: 'સળિયા (TMT)', snd: 'રેતી', kap: 'કપચી', grt: 'ગ્રીટ', met: 'મેટલ', mur: 'મુરમ', gsb: 'GSB', brk: 'ઈંટ', fab: 'Fly-ash ઈંટ', aac: 'AAC block', rmc: 'RMC', wat: 'પાણી ટેન્કર', dsl: 'ડીઝલ', shu: 'સેન્ટિંગ / plywood', hw: 'હાર્ડવેર', ele: 'ઇલેક્ટ્રિક', plm: 'પ્લમ્બિંગ' };
var CAT_L = { mat: 'મટીરીયલ', sent: 'સેન્ટિંગ', bhar: 'ભરાઈ', chan: 'ચણતર', lab: 'છૂટક મજૂરી', mach: 'JCB / હાઇડ્રા / મશીન', bhad: 'ગાડી ભાડું', dsl: 'ડીઝલ', hw: 'હાર્ડવેર / દુકાન', rep: 'રીપેરિંગ', food: 'ચા-નાસ્તો / જમવાનું', tool: 'ટૂલ્સ / સામાન', off: 'ઓફિસ / મોબાઇલ', oth: 'અન્ય' };
var KIND_L = { vendor: 'દુકાન / સપ્લાયર', mukadam: 'મુકાદમ / પેટા-કોન્ટ્રાક્ટર', client: 'ક્લાયન્ટ / આવક', lender: 'ઉછીના (લેણ-દેણ)' };

MIRROR = dict_(MIRROR);
ITEM_L = dict_(ITEM_L);
TYPE_L = dict_(TYPE_L);
TYPE_SIGN = dict_(TYPE_SIGN);
CAT_L = dict_(CAT_L);
KIND_L = dict_(KIND_L);
/** Only numbers, booleans, valid dates and escaped text ever reach a readable tab. */
function isDate_(v) {
  return Object.prototype.toString.call(v) === '[object Date]';
}
function cell_(v) {
  if (typeof v === 'string') return safe_(v);
  if (typeof v === 'number') return isFinite(v) ? v : '';
  if (typeof v === 'boolean') return v;
  if (isDate_(v)) return isNaN(v.getTime()) ? '' : v;
  return v == null ? '' : '[' + typeof v + ']';
}
function rateNow_(lab) {
  var today = todayIST_(),
    best = '',
    r = 0;
  (Array.isArray(lab.rates) ? lab.rates : []).forEach(function (e) {
    if (e && e.f <= today && e.f >= best) {
      best = e.f;
      r = Number(e.r) || 0;
    }
  });
  return r;
}
function catName_(M, id) {
  if (!id) return '';
  if (CAT_L[id]) return CAT_L[id];
  var cats = (M.settings && Array.isArray(M.settings.cats) && M.settings.cats) || [];
  for (var i = 0; i < cats.length; i++) if (cats[i] && cats[i].id === id) return cats[i].l || id;
  return id;
}
function status_(r) {
  return [r.vf ? '✔ ચકાસ્યું' : '', r.ak ? 'મળ્યા ✔' : ''].filter(String).join(' · ');
}
/** Bars x 12 m x nominal kg/m. */
function steelKg_(br) {
  var kg = 0;
  if (br && typeof br === 'object') DIAS.forEach(function (d) {
    kg += (Number(br[d]) || 0) * 12 * KGM[d];
  });
  return Math.round(kg * 10) / 10;
}
function isMat_(r) {
  return r.t === 'bill' && !!(r.it || r.q || r.q2 || r.veh || r.ch || r.wn || r.br);
}
function matRow_(r, M, U) {
  var nm = function (id) {
    var x = typeof id === 'string' && id ? M[id] : null;
    return x ? x.n || '' : '';
  };
  var br = r.br && typeof r.br === 'object' ? r.br : null,
    brTxt = br
      ? DIAS.filter(function (d) {
          return br[d];
        })
          .map(function (d) {
            return d + ':' + br[d];
          })
          .join(' ')
      : '';
  return [
    r.id,
    r.d || '',
    nm(r.s),
    (r.it && ITEM_L[r.it]) || r.it || '',
    nm(r.pt),
    Number(r.q) || '',
    r.qu || '',
    Number(r.q2) || '',
    r.qu2 || '',
    r.veh || '',
    r.ch || '',
    r.roy || '',
    Number(r.wg) || '',
    Number(r.wt) || '',
    Number(r.wn) || '',
    brTxt,
    br ? steelKg_(br) : '',
    r.gr || '',
    r.ok === 1 ? 'હા' : r.ok === 0 ? 'ના' : '',
    r.rm || '',
    r.n || '',
    Number(r.a) || '',
    r.by ? U[r.by] || r.by : '',
    status_(r),
    new Date(r.u || 0),
    r.x ? 'હા' : ''
  ];
}
function rowFor_(r, M, U) {
  var nm = function (id) {
    var x = typeof id === 'string' && id ? M[id] : null;
    return x ? x.n || '' : '';
  };
  var by = r.by ? U[r.by] || r.by : '',
    upd = new Date(r.u || 0),
    del = r.x ? 'હા' : '';
  switch (r.t) {
    case 'site':
      return [r.id, r.n || '', r.code || '', r.cl || '', r.st === 'closed' ? 'closed' : 'active', typeof r.lk === 'string' ? r.lk : '', upd, del];
    case 'lab':
      return [r.id, r.n || '', r.k === 'G' ? 'ગેંગ' : 'મજૂર', nm(r.s), rateNow_(r), r.act === false ? 'ના' : 'હા', r.ph || '', upd, del];
    case 'party':
      return [r.id, r.n || '', KIND_L[r.k] || r.k || '', r.ph || '', upd, del];
    case 'payer':
      return [r.id, r.n || '', upd, del];
    case 'att':
      return [r.id, r.d || '', nm(r.s), nm(r.l), Number(r.v) || 0, by, upd, del];
    case 'set':
      return null;
    default:
      var x = r.t === 'xfer';
      return [
        r.id,
        r.d || '',
        nm(r.s),
        TYPE_L[r.t] || r.t,
        Number(r.a) || 0,
        TYPE_SIGN[r.t] || 0,
        x ? nm(r.p) + ' → ' + nm(r.p2) : nm(r.p),
        x ? (r.m || '') + ' → ' + (r.m2 || '') : r.m || '',
        catName_(M, r.c),
        nm(r.pt),
        nm(r.l),
        r.q || '',
        r.qu || '',
        r.n || '',
        by,
        status_(r),
        upd,
        del
      ];
  }
}
function upsertMirror_(def, recs, M, U) {
  var sh = ss_().getSheetByName(def.tab);
  if (!sh) return;
  var W = def.head.length,
    uIdx = W - 2,
    last = sh.getLastRow(),
    idRow = Object.create(null),
    i;
  if (last >= 2) {
    var ids = sh.getRange(2, 1, last - 1, 1).getValues();
    for (i = 0; i < ids.length; i++) idRow[String(ids[i][0])] = i + 2;
  }
  var lat = latest_(recs),
    upd = Object.create(null),
    app = [],
    minR = 0,
    maxR = 0;
  for (var id in lat) {
    var row = null;
    try {
      row = (def.row || rowFor_)(lat[id], M, U);
    } catch (e) {} // one odd record must not stop the mirror for everybody
    if (!row) continue;
    row = row.map(cell_);
    var rn = idRow[id];
    if (rn) {
      upd[rn] = row;
      if (!minR || rn < minR) minR = rn;
      if (rn > maxR) maxR = rn;
    } else app.push(row);
  }
  if (minR) {
    var rng = sh.getRange(minR, 1, maxR - minR + 1, W),
      vals = rng.getValues();
    for (i = 0; i < vals.length; i++) {
      var nw = upd[minR + i];
      var oldU = isDate_(vals[i][uIdx]) ? vals[i][uIdx].getTime() : 0;
      vals[i] = nw && isDate_(nw[uIdx]) && nw[uIdx].getTime() >= oldU ? nw : vals[i].map(safe_); // untouched rows are re-escaped before writing back
    }
    rng.setValues(vals);
  }
  if (app.length) appendRows_(sh, app, def.text);
}
function refreshMirror_(maxMs) {
  var t0 = Date.now(),
    P = props_(),
    pos = JSON.parse(P.getProperty('MP') || '{}'),
    done = true,
    M = null,
    U = Object.create(null);
  var order = ['m', 'tx', 'att'];
  for (var i = 0; i < order.length && done; i++) {
    var name = order[i],
      sh = log_(name),
      last = sh.getLastRow(),
      from = Math.max(2, (pos[name] || 1) + 1);
    while (from <= last) {
      if (Date.now() - t0 > maxMs) {
        done = false;
        break;
      }
      if (!M) {
        M = mastersState_();
        U = userNames_();
      }
      var to = Math.min(last, from + 1999),
        byTab = Object.create(null);
      readJson_(sh, from, to).forEach(function (r) {
        if (!r) return;
        var key = MIRROR[r.t] && r.t !== 'mat' ? r.t : TX_T[r.t] ? 'tx' : null;
        if (key) (byTab[key] = byTab[key] || []).push(r);
        if (isMat_(r)) (byTab.mat = byTab.mat || []).push(r); // a material receipt also gets its own row with every detail
      });
      for (var key in byTab) {
        try {
          upsertMirror_(MIRROR[key], byTab[key], M, U);
        } catch (e) {
          // remembered for the owner; the mirror moves on instead of failing at this chunk for ever
          P.setProperty('ME', (new Date().toISOString() + ' ' + name + ' ' + from + '-' + to + ' ' + key + ': ' + ((e && e.message) || e)).slice(0, 500));
        }
      }
      pos[name] = to;
      P.setProperty('MP', JSON.stringify(pos));
      from = to + 1;
    }
  }
  P.setProperty('MT', String(Date.now()));
  return done;
}
function maybeMirror_() {
  if (Date.now() - Number(props_().getProperty('MT') || 0) < 120000) return; // at most every 2 minutes
  var lock = LockService.getScriptLock();
  if (!lock.tryLock(500)) return;
  props_().setProperty('MT', String(Date.now())); // a run that fails is throttled like any other
  try {
    refreshMirror_(8000);
  } finally {
    SpreadsheetApp.flush();
    lock.releaseLock();
  }
}
/** One short, locked piece of mirror work. Callers repeat it until it reports done, so entries never wait long for the lock. */
function mirrorStep_() {
  var lock = LockService.getScriptLock();
  if (!lock.tryLock(10000)) return null;
  try {
    return refreshMirror_(20000);
  } finally {
    SpreadsheetApp.flush();
    lock.releaseLock();
  }
}
function opMirror_() {
  var done = mirrorStep_();
  return done === null ? { ok: false, err: 'busy' } : { ok: true, done: done, note: props_().getProperty('ME') || '' };
}

/* ---------------- one-time setup and menu ---------------- */
function ensureTab_(ss, name, head, hide) {
  var sh = ss.getSheetByName(name);
  if (sh) return sh;
  sh = ss.insertSheet(name);
  if (head) {
    sh.getRange(1, 1, 1, head.length).setValues([head.map(safe_)]).setFontWeight('bold');
    sh.setFrozenRows(1);
    try {
      // a new tab has 26 columns; unused ones count against the 10 million cells a spreadsheet may hold
      if (sh.getMaxColumns() > head.length) sh.deleteColumns(head.length + 1, sh.getMaxColumns() - head.length);
    } catch (e) {}
  }
  if (hide) sh.hideSheet();
  return sh;
}
function findOwner_() {
  var all = props_().getProperties();
  for (var k in all) if (k.indexOf('U_') === 0 && JSON.parse(all[k]).role === 'owner') return JSON.parse(all[k]);
  return null;
}
/** Tabs and the owner's first key. Safe to run again: it never deletes data and never changes an existing key. */
function setup_() {
  var ss = ss_(),
    P = props_();
  var readme = ss.getSheetByName('README');
  if (!readme) {
    readme = ss.insertSheet('README', 0);
    readme
      .getRange(1, 1, 7, 1)
      .setValues([
        ['CONVEX_TRACKER — આ Google Sheet તમારા app નો data છે.'],
        ['Transactions, Material, Attendance, Sites, Labourers, Parties, Payers tabs ફક્ત વાંચવા માટે છે. App માંથી entry થયા પછી થોડી મિનિટમાં આપમેળે update થાય છે.'],
        ['આ tabs માં કરેલો ફેરફાર app માં જતો નથી અને ફરી overwrite થઈ શકે છે. સુધારો હંમેશા app માં કરો.'],
        ['_m, _tx, _att (છુપાવેલા tabs) app નો અસલ data છે — એને ક્યારેય edit કે delete ન કરો.'],
        ['Backup: File → Version history માં આ Sheet ની જૂની આવૃત્તિઓ મળે છે. મહિને એક વાર File → Download → Excel પણ લઈ લો.'],
        ['Menu: CONVEX_TRACKER → Readable tabs હમણાં update કરો.'],
        ['આ Sheet કોઈ સાથે share કરશો તો એને બધો હિસાબ દેખાશે. Supervisor ને Sheet નહીં, app ની invite link આપો.']
      ]);
    readme.setColumnWidth(1, 900);
  }
  ['m', 'tx', 'att'].forEach(function (n) {
    var lg = ensureTab_(ss, LOGS[n], ['received', 'by', 'record (app data — edit ન કરો)'], true);
    try {
      lg.getRange(1, 2, lg.getMaxRows(), 2).setNumberFormat('@'); // name and record stay text, whatever they look like
    } catch (e) {}
  });
  for (var k in MIRROR) {
    var sh = ensureTab_(ss, MIRROR[k].tab, MIRROR[k].head, false);
    (MIRROR[k].text || [1]).forEach(function (c) {
      try {
        sh.getRange(1, c, sh.getMaxRows(), 1).setNumberFormat('@'); // ids, challan / vehicle numbers, notes stay exactly as typed
      } catch (e) {}
    });
    try {
      sh.protect().setWarningOnly(true);
    } catch (e) {}
  }
  // A new Sheet takes the Google account's defaults (often UK / US). Times in the readable tabs must show in IST.
  try {
    if (ss.getSpreadsheetTimeZone() !== TZ) ss.setSpreadsheetTimeZone(TZ);
  } catch (e) {}
  try {
    if (!/_IN$|^gu|^hi/.test(ss.getSpreadsheetLocale() || '')) ss.setSpreadsheetLocale('en_IN');
  } catch (e) {}
  if (!P.getProperty('EPOCH')) P.setProperty('EPOCH', Utilities.getUuid().slice(0, 8));
  if (findOwner_()) return 'Setup પહેલેથી થયેલું છે — data ને કંઈ થયું નથી.\nOwner key ભૂલી ગયા હો તો "નવી owner key બનાવો" ચલાવો.';
  var key = newKey_(),
    u = { uid: 'owner', name: 'Owner', role: 'owner', active: true, created: Date.now(), av: Date.now() };
  setKey_(u, key);
  return 'Setup થઈ ગયું.\n\nOWNER KEY (એક જ વાર દેખાશે — હમણાં copy કરી લો):\n\n' + key + '\n\nહવે: Deploy → New deployment → Web app → Execute as: Me, Who has access: Anyone.';
}
function resetOwnerKey_() {
  var u = findOwner_();
  if (!u) return 'પહેલા setup ચલાવો.';
  var key = newKey_();
  setKey_(u, key);
  return 'નવી OWNER KEY (જૂની બંધ થઈ ગઈ):\n\n' + key + '\n\nApp → ⋮ → Cloud માં આ નવી key નાખો.';
}
/* Run from the script editor: the answer appears in the Execution log (it stays in this account's log for some days). */
function setup() {
  Logger.log(setup_());
}
function resetOwnerKey() {
  Logger.log(resetOwnerKey_());
}
/* Run from the Sheet's own menu: the answer appears in a dialog and is not logged anywhere. */
function menuSetup() {
  SpreadsheetApp.getUi().alert(setup_());
}
function menuResetKey() {
  var ui = SpreadsheetApp.getUi();
  if (ui.alert('નવી owner key બનાવવી છે?', 'જૂની key તરત બંધ થશે. તમારા દરેક device માં નવી key નાખવી પડશે. Supervisors ને અસર નથી.', ui.ButtonSet.OK_CANCEL) !== ui.Button.OK) return;
  ui.alert(resetOwnerKey_());
}
function menuMirror() {
  var done = false;
  for (var i = 0; i < 12 && !done; i++) done = mirrorStep_() === true;
  var note = props_().getProperty('ME');
  SpreadsheetApp.getUi().alert((done ? 'Readable tabs update થઈ ગયા.' : 'અડધું થયું — ફરી એક વાર ચલાવો.') + (note ? '\n\nછેલ્લી નોંધ: ' + note : ''));
}
function onOpen() {
  SpreadsheetApp.getUi()
    .createMenu('CONVEX_TRACKER')
    .addItem('Setup (tabs + owner key)', 'menuSetup')
    .addItem('Readable tabs હમણાં update કરો', 'menuMirror')
    .addItem('નવી owner key બનાવો', 'menuResetKey')
    .addToUi();
}
