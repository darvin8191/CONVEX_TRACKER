/**
 * CONVEX_TRACKER — backend (Google Apps Script, bound to ONE Google Sheet)
 *
 * This script can only touch the spreadsheet it lives in:
 * @OnlyCurrentDoc
 *
 * How the data is kept
 *  - Three append-only log tabs: _m (sites, labourers, parties, payers, settings), _tx (money entries), _att (attendance).
 *    Every accepted record version is one row: [received time, user name, record JSON]. Nothing is ever edited in place.
 *  - A fourth hidden tab, _mud: the papers of the owner's helper (મુનિમજી: tenders, BOQ, dates, reminders). They are no
 *    entries: no total, no readable tab and no supervisor's phone ever gets them (see storeMud_ / pullMud_).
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
var VERSION = '1.6.3';
var TZ = 'Asia/Kolkata';
var LOGS = { m: '_m', tx: '_tx', att: '_att', mud: '_mud' };
/** A lookup table with no inherited keys, so that TABLE['constructor'] / TABLE['__proto__'] are simply undefined. */
function dict_(o) {
  var m = Object.create(null);
  for (var k in o) m[k] = o[k];
  return m;
}
var MASTER_T = dict_({ site: 1, lab: 1, gang: 1, party: 1, payer: 1, set: 1 });
/** What the owner can allow a user, one checkbox each. */
var PERM_KEYS = ['att', 'exp', 'mat', 'upad', 'pay', 'inc', 'rep', 'loan'];
/** Money entries a user may make, by type (see memberTypes_ for which checkbox opens which). */
var MEMBER_TX = dict_({ exp: 1, bill: 1, upad: 1, settle: 1, mapa: 1, pay: 1, inc: 1, cnt: 1, lin: 1, lrep: 1, lout: 1, lrec: 1 });
/** Money borrowed and lent: no site's, an account of its own; members see and note it only with "ઉછીના" (perm loan). */
var LOAN_T_ = dict_({ lin: 1, lrep: 1, lout: 1, lrec: 1 });
/** Entry types a user with "રિપોર્ટ" receives for his sites (loans, transfers and openings stay the owner's). */
var REP_T = dict_({ exp: 1, inc: 1, bill: 1, pay: 1, upad: 1, settle: 1, mapa: 1, cnt: 1 });
var RA_DED = ['tds', 'gst', 'ret', 'roy', 'oth'];
var TX_T = dict_({ exp: 1, inc: 1, bill: 1, pay: 1, upad: 1, settle: 1, mapa: 1, lin: 1, lrep: 1, lout: 1, lrec: 1, xfer: 1, open: 1, cnt: 1, dep: 1, depr: 1 });
/** How each money entry moves the balance of the pool in its `p` (a transfer moves two pools; bills and cash counts move none). */
var POOL_SIGN = dict_({ exp: -1, inc: 1, pay: -1, upad: -1, settle: -1, lin: 1, lrep: -1, lout: -1, lrec: 1, open: 1, dep: -1, depr: 1 });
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
  ROLE = ''; // who is asking is found out anew for every call: Google keeps this script's variables between calls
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
    u.perms = {};
    PERM_KEYS.forEach(function (k) {
      u.perms[k] = !!p[k];
    });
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
  props_().deleteProperty('P_' + uid);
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
  var P = props_(),
    old = P.getProperty('S_' + me.uid);
  if (old) P.setProperty('P_' + me.uid, old); // the sitting before this one (see lastSitting_)
  P.setProperty('S_' + me.uid, String(Date.now()));
}
/**
 * When this member's phone last talked to the Sheet before the present sitting. Entries are judged by the day they were
 * made, never before this time. Within a sitting (30 minutes from its first call) the time of that first call does not
 * count: a phone that was offline for days, said hello or sent a first batch, and then sends its older entries used to
 * have them judged from today.
 */
function lastSitting_(me) {
  var P = props_(),
    s = Number(P.getProperty('S_' + me.uid)) || 0;
  return Date.now() - s < 1800000 ? Number(P.getProperty('P_' + me.uid)) || 0 : s;
}

/* ---------------- log tabs ---------------- */
function tabOf_(t) {
  return MASTER_T[t] ? 'm' : t === 'att' ? 'att' : TX_T[t] ? 'tx' : t === 'mud' ? 'mud' : null;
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
/** receipt id → the id of the live supplier bill ("બિલ આવ્યું") that lists it among its trips. */
function coverOf_(T) {
  var m = Object.create(null);
  Object.keys(T || {}).forEach(function (k) {
    var r = T[k];
    if (r && !r.x && r.t === 'bill' && Array.isArray(r.cov))
      r.cov.forEach(function (id) {
        if (typeof id === 'string' && !m[id]) m[id] = r.id;
      });
  });
  return m;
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
  if (JSON.stringify(r).length > (r.t === 'mud' ? MUD_MAX : 40000)) return { err: 'too_big' };
  if (r.u > Date.now() + 300000) r.u = Date.now();
  if (!r.by) r.by = me.uid;
  delete r.mb; // set by this script only, on a supervisor's change (see mergeLab_)
  var bu = r.bu; // "made on the version with this time stamp": read in push_, never stored
  delete r.bu;
  r.w = me.uid; // who wrote this version
  return { rec: r, bu: bu };
}
/**
 * Labourers are the one record both sides edit: the owner sets bhav / site, a supervisor may fix name / phone / active.
 * When the owner's change was made on a copy from before the supervisor's change, keep both instead of losing one.
 */
function mergeLab_(r, st) {
  if (!st || (st.t !== 'lab' && st.t !== 'gang') || st.t !== r.t || st.mb === undefined || r.x || st.x) return r;
  if (!(r.u <= st.u && r.u > st.mb)) return r;
  var m = JSON.parse(JSON.stringify(r));
  (st.t === 'lab' ? ['n', 'ph', 'act', 'g'] : ['n', 'act']).forEach(function (k) {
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
  if (p.upad) {
    t.upad = 1;
    t.settle = 1; // "ઉપાડ / હિસાબ": the advance and the final payment of the same labourer or gang
    t.mapa = 1; // and what a contractor earned by measurement (sqft x rate)
  }
  if (p.pay) t.pay = 1;
  if (p.inc) t.inc = 1;
  if ((p.exp || p.upad || p.pay || p.inc) && me.payer) t.cnt = 1; // whoever handles cash can note a cash count of his own pool
  if (p.loan) t.lin = t.lrep = t.lout = t.lrec = 1; // given by the owner to the users he chooses
  return t;
}
/** A labourer or gang of one of his sites (for attendance and for advances / payments). */
function crewOk_(me, M, x, t) {
  return !!(x && x.t === t && !x.x && inSites_(me, x.s));
}
function num_(v, max) {
  var n = Number(v);
  return v != null && v !== '' && isFinite(n) && n >= 0 && n <= max ? Math.round(n * 1000) / 1000 : null;
}
/** Head counts or OT hours by skill: {kar: 3, maj: 5}. Unknown shapes give null. */
function countMap_(o, max) {
  if (!o || typeof o !== 'object' || Array.isArray(o)) return null;
  var out = {},
    n = 0;
  for (var k in o) {
    if (!/^[a-z0-9_]{1,12}$/.test(k) || n >= 12) continue;
    var v = num_(o[k], max);
    if (v !== null) {
      out[k] = v;
      n++;
    }
  }
  return out;
}
/* ---------- how overtime counts (from app 1.6.3) ----------
 * `oh` = the hours that COUNT (÷ hours per hajri = hajri), as it always was. `om` = how they were made of the hours worked:
 * {h: 4, x: 2, o: 8} (4 hours, double) or {h: 5, f: 1, o: 8} (one whole hajri whatever the hours); `o` is the `oh` it belongs to,
 * else it is not believed. A gang counted by heads has both by skill. The rule for new overtime is the owner's: `otw` of the gang,
 * `otl` (labourers in no gang) and `otw` of the settings. */
function otWay_(w) {
  var f = Number(w && w.f),
    x = Number(w && w.x);
  if (f === 0.5 || f === 1) return { f: f };
  return { x: x > 0 && x <= 10 ? Math.round(x * 100) / 100 : 1 };
}
/** The note `m` of `oh` hours: {h, w}; null when there is none that fits. */
function otNote_(m, oh) {
  if (!m || typeof m !== 'object' || !(oh > 0) || Math.abs((Number(m.o) || 0) - oh) >= 0.0006) return null;
  var h = num_(m.h, 9999);
  return h > 0 ? { h: h, w: otWay_(m) } : null;
}
function otRule_(M, g, heads) {
  var st = M.settings || {},
    w = otWay_((g ? g.otw : st.otl) || st.otw);
  return w.f && heads ? { x: 1 } : w; // heads have no "one hajri whatever the hours"
}
/** Hours worked, counted the way `w` → [oh, om]; single has no note, but where the rule is another way (`sure`) it says so. */
function otKept_(h, w, M, sure) {
  if (!w.f && w.x === 1) return [h, sure ? { h: h, x: 1, o: h } : null];
  var o = Math.round((w.f ? w.f * hpd_(M) : h * w.x) * 1000) / 1000;
  return [o, w.f ? { h: h, f: w.f, o: o } : { h: h, x: w.x, o: o }];
}
/**
 * Overtime from a member's phone → [oh, om]. The way it counts is not his to say: an entry that holds overtime keeps its own way,
 * new overtime takes the owner's rule, whatever his phone knows of it (an older app sends the hours alone). Overtime he did not touch
 * stays as it is stored, with its note.
 */
function otMember_(oh, om, oldOh, oldOm, rule, M, max) {
  var said = otNote_(om, Number(oh)),
    was = Number(oldOh) || 0,
    kept = otNote_(oldOm, was),
    sure = !!rule.f || rule.x !== 1;
  if (was > 0 && Number(oh) === was) return kept ? [was, oldOm] : otKept_(was, { x: 1 }, M, sure);
  var h = said ? num_(said.h, max) : num_(oh, max);
  if (!(h > 0)) return [0, null];
  return otKept_(h, kept ? kept.w : was > 0 ? { x: 1 } : rule, M, sure);
}
/** Skills of a gang that works by head count: [{k, l, rates:[{f, r}]}]; the rates only when `withRates`. */
function skills_(a, withRates) {
  var out = [];
  (Array.isArray(a) ? a : []).slice(0, 8).forEach(function (x) {
    if (!x || !/^[a-z0-9_]{1,12}$/.test(String(x.k || ''))) return;
    var o = { k: String(x.k), l: str_(x.l, 20) };
    o.rates = withRates && Array.isArray(x.rates) ? x.rates.slice(0, 50) : [{ f: '2000-01-01', r: 0 }];
    out.push(o);
  });
  return out;
}
/** Gross, deductions and RA number of a client bill, cleaned. */
function raFields_(r, rec) {
  if (r.ra) rec.ra = str_(r.ra, 20);
  var g = num_(r.gs, 1e10);
  if (g) rec.gs = g;
  if (r.dd && typeof r.dd === 'object') {
    var dd = {},
      n = 0;
    RA_DED.forEach(function (k) {
      var v = num_(r.dd[k], 1e10);
      if (v) {
        dd[k] = v;
        n++;
      }
    });
    if (n) rec.dd = dd;
  }
  if (r.rel === true || r.rel === 1) rec.rel = true; // "retention / SD returned" (older app versions sent 1)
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
  if (r.t === 'mud') return { err: 'not_allowed' }; // the helper's papers are the owner's alone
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
  if (MEMBER_TX[r.t]) {
    if (!memberTypes_(me)[r.t]) return { err: 'not_allowed' };
    if (!memberIdOk_(me, r.id, 't')) return { err: 'not_yours' };
    // the version stored NOW must also be one he may touch: no re-dating, moving or re-typing of an entry that is locked for him
    var old = prev(r.id, 'tx'),
      loan = !!LOAN_T_[r.t];
    if (old && !memberTypes_(me)[old.t]) return { err: 'not_allowed' };
    if (old && !LOAN_T_[old.t] && !inSites_(me, old.s)) return { err: 'site' };
    if (old && !dateOk(old.d)) return { err: 'date' };
    if (se && !loan) return { err: se };
    if (!dateOk(r.d)) return { err: 'date' };
    var a = Number(r.a) || 0,
      q = Number(r.q) || 0;
    if (!isFinite(a) || a < 0 || a > 1e9 || !isFinite(q) || q < 0 || q > 1e9) return { err: 'amount' };
    rec = { id: r.id, t: r.t, s: loan ? '' : r.s, d: r.d, a: Math.round(a * 100) / 100, u: u, by: me.uid, w: me.uid };
    if (r.t !== 'bill' && r.t !== 'mapa') {
      rec.p = old && old.p ? old.p : me.payer || ''; // the pool the owner assigned to this member - or what the owner put on this entry since
      rec.m = r.t !== 'cnt' && (r.m === 'bank' || r.m === 'upi') ? r.m : 'cash'; // a count is of cash in hand
    }
    if (r.t === 'mapa') {
      // a measurement bill of a gang on contract: quantity x rate is what it earned (no cash moves)
      if (!r.g || !crewOk_(me, M, typeof r.g === 'string' ? M[r.g] : null, 'gang')) return { err: 'labourer' };
      var mq = num_(r.q, 1e9),
        mr = num_(r.rt, 1e7);
      if (!mq || mr === null) return { err: 'amount' };
      rec.g = r.g;
      rec.q = mq;
      rec.qu = str_(r.qu, 12);
      rec.rt = mr;
      rec.a = Math.round(mq * mr * 100) / 100;
      a = rec.a;
    } else if (r.t === 'upad' || r.t === 'settle') {
      // one labourer (paid one by one) or a whole gang (paid through its contractor)
      if (r.g) {
        if (!crewOk_(me, M, typeof r.g === 'string' ? M[r.g] : null, 'gang')) return { err: 'labourer' };
        rec.g = r.g;
      } else {
        lab = typeof r.l === 'string' ? M[r.l] : null;
        if (!crewOk_(me, M, lab, 'lab')) return { err: 'labourer' };
        rec.l = r.l;
      }
    } else if (r.t !== 'cnt') {
      rec.c = str_(r.c, 40);
      if (r.pt) {
        var pt = typeof r.pt === 'string' ? M[r.pt] : null,
          kinds = r.t === 'inc' ? { client: 1 } : loan || (r.t === 'exp' && p.loan && r.c === 'int') ? { lender: 1 } : { vendor: 1, mukadam: 1 };
        if (!pt || pt.t !== 'party' || pt.x || !kinds[pt.k]) return { err: 'party' };
        if (kinds.lender && !memberIdOk_(me, r.pt, 'p')) return { err: 'party' }; // his loans are with his own lenders only
        rec.pt = r.pt;
      } else if (r.t === 'pay' || loan) return { err: 'party' }; // a payment is always to somebody, a loan always with somebody
      if (q > 0 && (r.t === 'exp' || r.t === 'bill')) {
        rec.q = q;
        rec.qu = str_(r.qu, 12);
      }
      if (r.t === 'bill') matFields_(r, rec);
      if (r.t === 'inc') raFields_(r, rec);
    }
    // a material receipt needs some quantity (pieces, weight, bars...), an expense an amount; a cash count may be zero
    if (r.t === 'bill' ? !(a > 0 || q > 0 || rec.q2 > 0 || rec.wn > 0 || rec.br) : r.t !== 'cnt' && !(a > 0)) return { err: 'amount' };
    rec.n = str_(r.n, 500);
    if (r.x) rec.x = true;
    // checked by the owner, or inside a closed period: refused, unless it changes nothing (a repeat after a lost answer)
    var lockErr = old && old.vf ? 'verified' : old && old.t === 'bill' && prev(r.id, 'cov') ? 'billed' : (old && lockedOn_(M, old.s, old.d)) || lockedOn_(M, r.s, r.d) ? 'locked' : '';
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
    var gang = typeof r.g === 'string' && r.g ? M[r.g] : null;
    lab = !r.g && typeof r.l === 'string' ? M[r.l] : null;
    if (!(r.g ? crewOk_(me, M, gang, 'gang') : crewOk_(me, M, lab, 'lab'))) return { err: 'labourer' };
    if (r.id !== (r.g || r.l) + '_' + r.d) return { err: 'bad_id' };
    if (se) return { err: se };
    var oldA = prev(r.id, 'att');
    if (oldA && !inSites_(me, oldA.s)) return { err: 'elsewhere' }; // marked at a site that is not his: not his to replace
    rec = { id: r.id, t: 'att', s: r.s, d: r.d, u: u, by: me.uid, w: me.uid };
    if (r.g) {
      // a gang by head count: how many of each skill came that day, and their OT hours in all
      var cm = countMap_(r.c, 999);
      if (!cm) return { err: 'value' };
      rec.g = r.g;
      rec.c = cm;
      var hm = countMap_(r.oh, 9999) || {},
        was = oldA && !oldA.x && oldA.oh && typeof oldA.oh === 'object' ? oldA.oh : {},
        note = r.om && typeof r.om === 'object' ? r.om : {},
        oldN = (oldA && !oldA.x && oldA.om) || {},
        ohs = {},
        oms = {};
      Object.keys(hm).forEach(function (k) {
        var z = otMember_(hm[k], note[k], was[k], oldN[k], otRule_(M, gang, true), M, 9999);
        if (z[0] > 0) ohs[k] = z[0];
        if (z[0] > 0 && z[1]) oms[k] = z[1];
      });
      if (Object.keys(ohs).length) rec.oh = ohs;
      if (Object.keys(oms).length) rec.om = oms;
    } else {
      var v = Number(r.v);
      if (!isFinite(v) || v < 0 || v > 99) return { err: 'value' };
      rec.l = r.l;
      rec.v = v;
      var lg = lab.g && M[lab.g] && M[lab.g].t === 'gang' && !M[lab.g].x ? M[lab.g] : null,
        old1 = oldA && !oldA.x ? oldA : {},
        z1 = otMember_(r.oh, r.om, old1.oh, old1.om, otRule_(M, lg, false), M, 24);
      if (z1[0] > 0) rec.oh = z1[0];
      if (z1[0] > 0 && z1[1]) rec.om = z1[1];
    }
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
      if (r.g !== undefined) {
        var g2 = typeof r.g === 'string' && r.g ? M[r.g] : null;
        if (r.g && !(crewOk_(me, M, g2, 'gang') && g2.s === cur.s)) return { err: 'labourer' };
        if (r.g) rec.g = r.g;
        else delete rec.g;
      }
      rec.u = Math.max(u, (cur.u || 0) + 1);
      rec.mb = cur.mb !== undefined ? cur.mb : cur.u || 0; // the owner's version this change sits on
      rec.w = me.uid;
      return { rec: rec };
    }
    if (!memberIdOk_(me, r.id, 'l')) return { err: 'not_allowed' }; // same answer as for an existing foreign id
    if (!name) return { err: 'name' };
    if (se) return { err: se };
    var nl = { id: r.id, t: 'lab', n: name, k: r.k === 'G' ? 'G' : 'L', s: r.s, ph: str_(r.ph, 20), act: true, rates: [{ f: '2000-01-01', r: 0 }], u: u, by: me.uid, w: me.uid, mb: 0 };
    if (r.g) {
      var g1 = typeof r.g === 'string' ? M[r.g] : null;
      if (!(crewOk_(me, M, g1, 'gang') && g1.s === r.s)) return { err: 'labourer' };
      nl.g = r.g;
    }
    return { rec: nl };
  }
  if (r.t === 'gang') {
    // a contractor's gang at his site: he may start one and fix its name / active; rates, contractor and the way it is
    // counted or paid are the owner's
    if (!p.att) return { err: 'not_allowed' };
    var gnm = str_(r.n, 60).trim();
    if (cur) {
      if (cur.t !== 'gang' || !inSites_(me, cur.s)) return { err: 'not_allowed' };
      if (siteErr_(me, M, cur.s)) return { err: siteErr_(me, M, cur.s) };
      rec = JSON.parse(JSON.stringify(cur));
      if (gnm) rec.n = gnm;
      if (r.act !== undefined) rec.act = r.act !== false;
      rec.u = Math.max(u, (cur.u || 0) + 1);
      rec.mb = cur.mb !== undefined ? cur.mb : cur.u || 0;
      rec.w = me.uid;
      return { rec: rec };
    }
    if (!memberIdOk_(me, r.id, 'g')) return { err: 'not_allowed' };
    if (!gnm) return { err: 'name' };
    if (se) return { err: se };
    return {
      rec: { id: r.id, t: 'gang', n: gnm, wk: str_(r.wk, 20), s: r.s, md: r.md === 'count' ? 'count' : 'names', pm: r.pm === 'member' ? 'member' : 'gang', bsl: [{ f: '2000-01-01', b: 'att' }], sk: skills_(r.sk, false), act: true, u: u, by: me.uid, w: me.uid, mb: 0 }
    };
  }
  if (r.t === 'party') {
    var pk = r.k === 'lender' && p.loan ? 'lender' : 'vendor';
    if (pk === 'vendor' ? !p.mat && !p.exp && !p.pay : false) return { err: 'not_allowed' };
    if (!memberIdOk_(me, r.id, 'p')) return { err: 'not_yours' };
    if (cur && (cur.t !== 'party' || cur.k !== pk)) return { err: 'bad_id' };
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
    return { rec: { id: r.id, t: 'party', n: pn, k: pk, ph: str_(r.ph, 20), u: u, by: me.uid, w: me.uid } };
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
var OWN_F = ['id', 't', 's', 'd', 'a', 'p', 'm', 'c', 'pt', 'l', 'g', 'n', 'q', 'qu', 'rt', 'q2', 'qu2', 'it', 'veh', 'ch', 'roy', 'wg', 'wt', 'wn', 'br', 'gr', 'ok', 'rm', 'drv', 'ra', 'gs', 'dd', 'rel', 'u', 'by', 'x', 'vf', 'bn', 'cov', 'bq'];
/** Advances and payments to the labourers / gangs of his sites, by anybody: what he needs to show what each one is owed. */
var CREW_PAY_F = ['id', 't', 's', 'd', 'a', 'l', 'g', 'n', 'q', 'qu', 'rt', 'u', 'by', 'x'];
/** Fields of other entries on his cash pool (advances to him, what was noted as paid from his cash): the money only. */
var POOL_F = ['id', 't', 'd', 'a', 'p', 'm', 'p2', 'm2', 'n', 'c', 'u', 'x', 'ak', 'vf'];
/** Every field a member receives is named here. Whatever is not listed never leaves the Sheet for his phone. */
function viewFor_(me, r, minD) {
  if (me.role === 'owner') return r;
  var p = me.perms || {},
    money = p.exp || p.mat || p.upad || p.pay || p.inc || p.rep,
    rates = p.upad || p.rep, // whoever pays labour, or reads the reports, sees what labour earns
    crew = p.att || p.upad || p.rep;
  if (!(me.sites || []).length || !(money || p.att)) return null; // no site or no permission: nothing at all
  switch (r.t) {
    case 'site':
      return inSites_(me, r.id) ? pick_(r, ['id', 't', 'n', 'code', 'col', 'st', 'lk', 'u', 'x']) : null;
    case 'lab':
      // a labourer of his sites (one of no fixed site, from older versions, works at every site)
      return crew && (inSites_(me, r.s) || !r.s) ? pick_(r, rates ? ['id', 't', 'n', 'k', 's', 'g', 'ph', 'act', 'rates', 'u', 'x'] : ['id', 't', 'n', 'k', 's', 'g', 'ph', 'act', 'u', 'x']) : null;
    case 'gang':
      if (!crew || !inSites_(me, r.s)) return null;
      var gv = pick_(r, ['id', 't', 'n', 'wk', 's', 'md', 'pm', 'pt', 'bsl', 'otw', 'act', 'u', 'x']);
      gv.sk = skills_(r.sk, rates); // without rates the bhav of each skill reads 0
      return gv;
    case 'party':
      // names only, to pick one: suppliers / contractors for whoever enters or pays for material, labour or expenses,
      // clients for whoever notes income or reads reports. Lenders: a user with "ઉછીના" gets only the lenders he added
      // himself - his loans are an account of his own; the owner's lenders and loans never reach his phone.
      if ((r.k === 'vendor' || r.k === 'mukadam') && (p.exp || p.mat || p.pay || p.upad || p.rep)) return pick_(r, ['id', 't', 'n', 'k', 'u', 'x']);
      if (r.k === 'client' && (p.inc || p.rep)) return pick_(r, ['id', 't', 'n', 'k', 'u', 'x']);
      if (r.k === 'lender' && p.loan && memberIdOk_(me, r.id, 'p')) return pick_(r, ['id', 't', 'n', 'k', 'ph', 'u', 'x']);
      return null;
    case 'payer':
      return money && r.id === me.payer ? pick_(r, ['id', 't', 'n', 'u', 'x']) : null;
    case 'set':
      var sv = pick_(r, ['id', 't', 'cats', 'wk', 'hpd', 'otw', 'otl', 'u']); // (how overtime counts: no money)
      if (rates && r.div !== undefined) sv.div = r.div; // the advance limit is used by whoever gives advances
      return sv;
    case 'att':
      // whoever sees what labour earns gets all of it (a gang's બાકી goes back to its first day); others the last ~2 months
      return crew && inSites_(me, r.s) && typeof r.d === 'string' && (rates || r.d >= minD) ? pick_(r, ['id', 't', 's', 'd', 'l', 'g', 'v', 'c', 'oh', 'om', 'u', 'x']) : null;
    default:
      if (!TX_T[r.t] || typeof r.d !== 'string') return null;
      var mine = String(r.id).indexOf(me.uid + '-t') === 0;
      // "ઉછીના": the loans he noted himself and the interest he paid on them, from the start (his lenders' balances). The
      // owner's loans never reach him; a loan that moved his own pool still does (below), with the money fields only, so
      // his cash in hand is right
      if (p.loan && mine && (LOAN_T_[r.t] || (r.t === 'exp' && r.c === 'int'))) return pick_(r, OWN_F);
      var old = r.d < minD, // older than ~2 months
        onPool = !!(me.payer && money && (r.p === me.payer || r.p2 === me.payer));
      // "રિપોર્ટ": everything of his sites that makes the site's figures (no loans, transfers or openings), from the
      // start, so the report's "from the start" figures are the owner's figures. A cash count is about one pool, not a
      // site: only a count of his own pool (the owner's own cash in hand is not a site figure).
      if (p.rep && REP_T[r.t] && inSites_(me, r.s) && (r.t !== 'cnt' || (me.payer && r.p === me.payer))) {
        var rv = pick_(r, OWN_F);
        if (r.c === 'int' && !mine) delete rv.pt; // interest is a site's cost; whom the owner paid it to is not
        return rv;
      }
      // advances and payments to the labour of his sites, from the start, so what each one is owed is right on his phone;
      // one paid from his own pool also carries its pool and mode, so his "મારો હિસાબ" counts it
      if (rates && (r.t === 'upad' || r.t === 'settle' || r.t === 'mapa') && inSites_(me, r.s)) {
        var cp = pick_(r, CREW_PAY_F);
        if (onPool && r.t !== 'mapa') {
          cp.p = r.p;
          cp.m = r.m;
        }
        return cp;
      }
      // an advance into his pool that he never confirmed stays on his phone, however old, so he can still confirm it
      if (old && !(onPool && r.t === 'xfer' && r.p2 === me.payer && !r.ak && !r.x)) return null;
      // money entries: the ones he entered himself, of the kinds he is allowed, for his sites
      if (memberTypes_(me)[r.t] && String(r.id).indexOf(me.uid + '-t') === 0 && inSites_(me, r.s)) return pick_(r, OWN_F);
      // and whatever moves the money of his own pool, so he can see what he received and what he should have in hand
      if (me.payer && money && (r.p === me.payer || r.p2 === me.payer)) {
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
  var sh = name === 'mud' ? mudTab_(false) : log_(name),
    last = sh ? sh.getLastRow() : 0,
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
function push_(me, recs, cpRead) {
  var acc = [],
    rej = [],
    fix = [], // stored versions a supervisor's phone should take as they are, because nothing new was stored for what it sent
    rows = { m: [], tx: [], att: [], mud: [] },
    today = todayIST_(),
    M = me.role === 'owner' ? null : mastersState_(),
    OM = null, // masters, read only when an owner's batch holds a labourer
    since = M ? Math.max(lastSitting_(me), Number(me.created) || 0) : 0, // his previous sitting
    viewD = addDays_(today, -MEMBER_WINDOW_DAYS),
    X = {}, // latest stored tx / att versions, read only when a member's batch needs them
    prev = function (id, name) {
      if (name === 'cov') {
        // the owner's live supplier bill ("બિલ આવ્યું") this receipt is in, if any: a trip in a bill is locked for members
        if (!X.cov) {
          if (!X.tx) X.tx = tabState_('tx');
          X.cov = coverOf_(X.tx);
        }
        return X.cov[id] || null;
      }
      if (!X[name]) X[name] = tabState_(name);
      return X[name][id];
    },
    left = M ? rowsLeft_(me) : Infinity,
    renamed = false,
    NW = {}, // owner: what was stored after the rows his phone has read (the versions it has not seen yet)
    unseen = function (id, name) {
      if (!cpRead) return null; // what his phone has read is not known (another Sheet): nothing to compare with
      if (!NW[name]) {
        var sh = log_(name),
          last = sh.getLastRow(),
          from = Math.max(2, (Math.floor(Number(cpRead[name])) || 1) + 1);
        if (!(from <= last + 1)) from = 2;
        NW[name] = from <= last ? latest_(readJson_(sh, from, last)) : {};
      }
      return NW[name][id];
    };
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
        if (!v.err && (v.rec.t === 'lab' || v.rec.t === 'gang')) {
          OM = OM || mastersState_();
          v.was = OM[v.rec.id] || null; // the stored version, before this change (to see what changed)
          v.rec = mergeLab_(v.rec, v.was || undefined);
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
    if (!M && name !== 'm' && name !== 'mud' && typeof v.bu === 'number') {
      // The owner changed (or ticked ✔) an entry that was stored already; his phone says which version it showed him.
      // If somebody else changed or deleted that entry after the rows his phone had read — a supervisor's correction
      // that had not reached it yet — nothing is written over it blind: he gets the stored version back and makes his
      // change again on top of it. (Before, one ✔ on a copy two minutes old put a corrected or deleted entry back.)
      var nv = unseen(v.rec.id, name);
      if (nv && nv.u !== v.bu && nv.w && nv.w !== me.uid) {
        if (!same_(nv, v.rec)) return rej.push({ id: v.rec.id, why: 'changed', cur: nv });
        if (nv.ak && !v.rec.ak) v.rec.ak = nv.ak; // all he changed is his ✔: the supervisor's "મળ્યા ✔" he had not seen yet stays
      }
    }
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
    if (name === 'm') {
      // a renamed site / gang / labourer / party / payer, or a changed rate, way of counting or hours-per-hajri: these are
      // written into many rows of the readable tabs (names, earnings), so every row is read again
      var before = M ? M[v.rec.id] : v.was !== undefined ? v.was : (OM = OM || mastersState_())[v.rec.id];
      if (before && MIRROR_KEYS.some(function (k) { return JSON.stringify(before[k]) !== JSON.stringify(v.rec[k]); })) renamed = true;
      if (!M) OM[v.rec.id] = v.rec;
    }
    rows[name].push(v.rec);
    if (M && name === 'm') M[v.rec.id] = v.rec;
    if (X[name]) X[name][v.rec.id] = v.rec;
    if (NW[name]) NW[name][v.rec.id] = v.rec;
    acc.push(v.rec.id);
  });
  ['m', 'tx', 'att'].forEach(function (name) {
    if (rows[name].length) appendRecs_(name, rows[name], me.name);
  });
  if (rows.mud.length) storeMud_(rows.mud, me.name); // last: whatever happens here, the entries above are written
  if (M) rowsUsed_(me, rows.m.length + rows.tx.length + rows.att.length);
  if (renamed) props_().setProperty('MR', '1'); // the next mirror run reads every row again, so every tab shows the new name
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
  else pullMud_(since, out);
  return out;
}

/* ---------------- the helper's papers (મુનિમજીની નોંધ) ---------------- */
// Records of type `mud`, written and read by the owner's own devices only. They live in a hidden tab of their own, one row
// for each version: received, by, record, id, u. The id and the time stamp stand beside the record, so that finding the
// newest version of a paper does not mean reading papers of 45,000 characters.
var MUD_MAX = 45500; // characters of one paper: 45,000 of its own and the marks this script adds (a cell of a Sheet holds 50,000)
var MUD_KEEP = 3; // versions of a paper that stay in the tab; older ones are emptied, their rows stay (devices count rows)
var MUD_CHARS = 600000; // characters of papers in one answer (and in one write); the rest comes with the next one
var MUD_STEP = 20; // rows read at a time
var MUD_HEAD = ['received', 'by', 'record (app data — edit ન કરો)', 'id', 'u'];
/** The tab, or null while there is none yet: it is made when the first paper arrives (`make`: only while the lock is held). */
function mudTab_(make) {
  var ss = ss_(),
    sh = ss.getSheetByName(LOGS.mud);
  return sh || !make ? sh : ensureTab_(ss, LOGS.mud, MUD_HEAD, true);
}
/** Stores new versions; the newest `u` wins. One that is not newer than what is there (sent again after a lost answer, or an
 *  older one that arrived late) is acknowledged and not stored again. */
function storeMud_(recs, who) {
  var sh = mudTab_(true),
    last = sh.getLastRow(),
    now = new Date(),
    has = Object.create(null), // id → its rows: [{ n: row, u }]
    part = [],
    chars = 0,
    drop = [];
  var write = function () {
    if (part.length) appendRows_(sh, part, [2, 3, 4]);
    part = [];
    chars = 0;
  };
  if (last >= 2)
    sh.getRange(2, 4, last - 1, 2)
      .getValues()
      .forEach(function (x, i) {
        var id = String(x[0] || '');
        if (id) (has[id] = has[id] || []).push({ n: i + 2, u: Number(x[1]) || 0 });
      });
  recs.forEach(function (r) {
    var o = (has[r.id] = has[r.id] || []);
    if (
      o.some(function (x) {
        return x.u >= r.u;
      })
    )
      return;
    var js = JSON.stringify(r);
    if (chars + js.length > MUD_CHARS) write();
    part.push([now, safe_(who), js, r.id, r.u]);
    chars += js.length;
    o.push({ n: 0, u: r.u }); // its row is not known yet, and not needed: it is the newest
    o.sort(function (x, y) {
      return y.u - x.u || y.n - x.n;
    });
    o.splice(MUD_KEEP).forEach(function (x) {
      if (x.n) drop.push('B' + x.n + ':E' + x.n);
    });
  });
  write();
  // only after the new versions are written: an interruption here leaves an old version too many, never one too few
  try {
    for (var i = 0; i < drop.length; i += 100) sh.getRangeList(drop.slice(i, i + 100)).clearContent();
  } catch (e) {}
}
/**
 * Adds to an owner's answer the papers that are new since his place in the tab (`since.mud`): only the newest version of
 * each, and only once every entry has been read. Whatever goes wrong here is no matter of the entries: they are answered
 * as always, and the papers come with the next call.
 */
function pullMud_(since, out) {
  var was = Math.max(1, Math.floor(Number(since.mud)) || 1);
  try {
    var sh = mudTab_(false),
      last = sh ? sh.getLastRow() : 0,
      from = was + 1,
      recs = [],
      best = Object.create(null),
      size = 0,
      to,
      i,
      j;
    if (last < 2) {
      out.cp.mud = 1;
      return;
    }
    if (from > last + 1) from = 2; // the tab is shorter than this device's place in it: from the start
    if (out.more || from > last) {
      if (from <= last) out.more = true;
      out.cp.mud = from - 1;
      return;
    }
    var ix = sh.getRange(from, 4, last - from + 1, 2).getValues();
    for (i = 0; i < ix.length; i++) {
      var id = String(ix[i][0] || '');
      if (id && (best[id] === undefined || Number(ix[i][1]) >= Number(ix[best[id]][1]))) best[id] = i;
    }
    var need = function (k) {
      return !!ix[k][0] && best[String(ix[k][0])] === k;
    };
    for (i = 0; i < ix.length && size < MUD_CHARS; i += MUD_STEP) {
      var n = Math.min(MUD_STEP, ix.length - i),
        any = false;
      for (j = i; j < i + n; j++) if (need(j)) any = true;
      if (any) {
        var vals = sh.getRange(from + i, 3, n, 1).getValues();
        for (j = 0; j < n; j++) {
          if (!need(i + j) || !vals[j][0]) continue;
          try {
            var r = JSON.parse(vals[j][0]);
            if (r && r.id && r.t === 'mud') recs.push(r);
          } catch (e) {}
          size += vals[j][0].length;
        }
      }
      to = from + i + n - 1;
    }
    out.recs = out.recs.concat(recs);
    out.cp.mud = to;
    if (to < last) out.more = true;
  } catch (e2) {
    out.cp.mud = was;
  }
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
    if (name === 'tx' && me.payer && (pm.exp || pm.upad || pm.pay || pm.inc || pm.mat || pm.rep) && (me.sites || []).length)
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

/**
 * The hidden logs only ever grow. If one is shorter than this script last saw it — the Sheet was put back to an older
 * version (File → Version history → Restore), or rows of a log were deleted by hand — entries are missing from it while
 * every device believes it has sent them and keeps its place past the end. A new EPOCH tells each device "this is not
 * the Sheet you last talked to": an owner's device then sends everything it holds once more and reads the Sheet from
 * the first row, a supervisor's device takes a complete refresh, and the readable tabs are read again from the start.
 * `note` = only write down the heights (after rows were added).
 */
function logGuard_(note) {
  var P = props_(),
    hw = {},
    shrunk = false,
    moved = false;
  try {
    hw = JSON.parse(P.getProperty('HW') || '{}') || {};
  } catch (e) {
    hw = {};
  }
  ['m', 'tx', 'att', 'mud'].forEach(function (name) {
    var sh = name === 'mud' ? mudTab_(false) : log_(name), // no _mud tab before the first paper: height 0
      last = sh ? sh.getLastRow() : 0,
      was = Number(hw[name]) || 0;
    if (last < was) shrunk = true;
    if (last !== was) {
      hw[name] = last;
      moved = true;
    }
  });
  if (shrunk && !note) {
    P.setProperty('EPOCH', Utilities.getUuid().slice(0, 8));
    P.deleteProperty('MP');
  }
  if (moved) P.setProperty('HW', JSON.stringify(hw));
  return shrunk && !note;
}
function opSync_(me, req) {
  try {
    logGuard_(false);
  } catch (e) {} // "setup_needed" and the like are reported by the calls below
  var out = { ok: true, now: Date.now(), v: VERSION, me: pubUser_(me), epoch: props_().getProperty('EPOCH') || '' };
  if (me.role === 'owner') out.mud = 1; // this script keeps the helper's papers: the owner's app sends them from now on
  var recs = Array.isArray(req.recs) ? req.recs : [];
  if (recs.length > 500) return { ok: false, err: 'too_many' };
  var sameEpoch = !req.epoch || req.epoch === out.epoch;
  if (recs.length) {
    var lock = LockService.getScriptLock();
    if (!lock.tryLock(25000)) return { ok: false, err: 'busy' };
    try {
      // an owner's place in the logs (`since`) says which rows his phone has read; it means nothing for another Sheet
      out.res = push_(me, recs, me.role === 'owner' && sameEpoch && req.since && typeof req.since === 'object' ? req.since : null);
    } finally {
      SpreadsheetApp.flush(); // "call SpreadsheetApp.flush() prior to releasing the lock" (Lock.releaseLock docs)
      try {
        logGuard_(true); // the new heights, only once the rows are written: another call never sees a height above the log
      } catch (e) {}
      lock.releaseLock();
    }
  }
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
  if (me.role === 'owner')
    out.us = listUsers_().map(function (u) {
      return { uid: u.uid, name: u.name, role: u.role, sites: u.sites, perms: u.perms, payer: u.payer, active: u.active };
    });
  touchSeen_(me);
  try {
    maybeMirror_();
  } catch (e) {}
  return out;
}

/* ---------------- readable tabs (one-way mirror of the logs) ---------------- */
// `text`: columns (1-based) kept as plain text, so "0045" stays "0045" and "1-2" never becomes a date
var MIRROR = {
  tx: {
    tab: 'Transactions',
    head: ['id', 'તારીખ', 'Site', 'પ્રકાર', 'રકમ', 'Sign', 'ખાતું (કોણે)', 'Mode', 'Category', 'પાર્ટી', 'મજૂર / ગેંગ', 'જથ્થો', 'Unit', 'Note', 'RA નં.', 'Gross', 'TDS', 'GST-TDS', 'Retention / SD', 'Royalty', 'બીજી કપાત', 'Entry by', 'Status', 'Updated', 'Deleted'],
    text: [1, 2, 13, 14, 15]
  },
  att: { tab: 'Attendance', head: ['id', 'તારીખ', 'Site', 'ગેંગ', 'મજૂર', 'હાજરી', 'OT કલાક', 'ગણતરી', 'કુલ હાજરી', 'કમાણી ₹', 'Entry by', 'Updated', 'Deleted'], text: [1, 2, 8] },
  site: { tab: 'Sites', head: ['id', 'નામ', 'Code', 'Client', 'Status', 'હિસાબ બંધ તારીખ', 'Updated', 'Deleted'], text: [1, 3, 6] },
  lab: { tab: 'Labourers', head: ['id', 'નામ', 'પ્રકાર', 'Site', 'ગેંગ', 'Bhav (હાલ)', 'Active', 'Phone', 'Updated', 'Deleted'], text: [1, 8] },
  gang: { tab: 'Gangs', head: ['id', 'નામ', 'કામ', 'Site', 'હાજરીની રીત', 'પૈસા કોને', 'હિસાબ', 'ઠેકેદાર', 'ભાવ (હાલ)', 'Active', 'Updated', 'Deleted'], text: [1, 7, 9] },
  party: { tab: 'Parties', head: ['id', 'નામ', 'પ્રકાર', 'Phone', 'Updated', 'Deleted'], text: [1, 4] },
  payer: { tab: 'Payers', head: ['id', 'નામ', 'Updated', 'Deleted'], text: [1] },
  mat: {
    tab: 'Material',
    head: ['id', 'તારીખ', 'Site', 'માલ', 'પાર્ટી', 'જથ્થો', 'Unit', 'જથ્થો-2', 'Unit-2', 'ગાડી નંબર', 'ચલણ નંબર', 'રોયલ્ટી પાસ', 'કાંટો Gross kg', 'Tare kg', 'Net kg', 'સળિયા mm:નંગ', 'ગણતરી વજન kg', 'Grade / Brand', 'માલ બરાબર?', 'Remark', 'Note', 'રકમ', 'Entry by', 'Status', 'Updated', 'Deleted'],
    text: [1, 2, 7, 9, 10, 11, 12, 16, 18, 20, 21],
    row: matRow_
  }
};
var TYPE_L = { exp: 'ખર્ચ', inc: 'આવક', bill: 'ઉધાર બિલ / માલ', pay: 'પાર્ટીને ચૂકવ્યા', upad: 'ઉપાડ', settle: 'મજૂર હિસાબ ચૂકવ્યો', mapa: 'માપ બિલ (ઠેકો)', lin: 'ઉછીના લીધા', lrep: 'ઉછીના પાછા આપ્યા', lout: 'ઉછીના આપ્યા', lrec: 'ઉછીના પાછા મળ્યા', xfer: 'Transfer', open: 'Opening balance', cnt: 'રોકડ ગણતરી', dep: 'ડિપોઝિટ આપી (EMD / SD)', depr: 'ડિપોઝિટ પાછી મળી' };
var TYPE_SIGN = { exp: -1, inc: 1, bill: 0, pay: -1, upad: -1, settle: -1, mapa: 0, lin: 1, lrep: -1, lout: -1, lrec: 1, xfer: 0, open: 1, cnt: 0, dep: -1, depr: 1 };
var ITEM_L = { cem: 'સિમેન્ટ', stl: 'સળિયા (TMT)', snd: 'રેતી', kap: 'કપચી', grt: 'ગ્રીટ', met: 'મેટલ', mur: 'મુરમ', gsb: 'GSB', brk: 'ઈંટ', fab: 'Fly-ash ઈંટ', aac: 'AAC block', rmc: 'RMC', wat: 'પાણી ટેન્કર', dsl: 'ડીઝલ', shu: 'સેન્ટિંગ / plywood', hw: 'હાર્ડવેર', ele: 'ઇલેક્ટ્રિક', plm: 'પ્લમ્બિંગ' };
var CAT_L = { mat: 'મટીરીયલ', sent: 'સેન્ટિંગ', bhar: 'ભરાઈ', chan: 'ચણતર', lab: 'છૂટક મજૂરી', mach: 'JCB / હાઇડ્રા / મશીન', bhad: 'ગાડી ભાડું', dsl: 'ડીઝલ', hw: 'હાર્ડવેર / દુકાન', rep: 'રીપેરિંગ', food: 'ચા-નાસ્તો / જમવાનું', tool: 'ટૂલ્સ / સામાન', off: 'ઓફિસ / મોબાઇલ', int: 'વ્યાજ (ઉછીના)', oth: 'અન્ય' };
var KIND_L = { vendor: 'દુકાન / સપ્લાયર', mukadam: 'મુકાદમ / પેટા-કોન્ટ્રાક્ટર', client: 'ક્લાયન્ટ / આવક', lender: 'ઉછીના (લેણ-દેણ)' };
/** Kinds of work a gang does (the app's defaults; the owner can add his own in settings). */
var DEP_L = { emd: 'EMD', sd: 'Security Deposit', fdr: 'FDR / BG margin', oth: 'બીજી' };
var WK_L = { sent: 'સેન્ટિંગ', bhar: 'ભરાઈ', chan: 'ચણતર', sal: 'સળિયા', khod: 'ખોદકામ', plas: 'પ્લાસ્ટર', chut: 'છૂટક મજૂર' };
var SK_L = { kar: 'કારીગર', maj: 'મજૂર', bai: 'બાઈ' };
/** Fields of a master (or of the settings) that other rows of the readable tabs are made from: names, rates, a labourer's
 *  gang, a gang's skills and way of payment, hours per hajri, work and category names. A change re-reads every row. */
var MIRROR_KEYS = ['n', 'rates', 'g', 'sk', 'bsl', 'hpd', 'wk', 'cats'];

MIRROR = dict_(MIRROR);
ITEM_L = dict_(ITEM_L);
TYPE_L = dict_(TYPE_L);
TYPE_SIGN = dict_(TYPE_SIGN);
CAT_L = dict_(CAT_L);
KIND_L = dict_(KIND_L);
WK_L = dict_(WK_L);
DEP_L = dict_(DEP_L);
SK_L = dict_(SK_L);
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
/** Bhav on a day from an effective-dated list [{f, r}]. */
function rateOn_(rates, d) {
  var best = '',
    r = 0;
  (Array.isArray(rates) ? rates : []).forEach(function (e) {
    if (e && e.f <= d && e.f >= best) {
      best = e.f;
      r = Number(e.r) || 0;
    }
  });
  return r;
}
/** Hours that make one hajri (settings, 8 if not set). */
function hpd_(M) {
  var h = Number(M.settings && M.settings.hpd);
  return isFinite(h) && h > 0 && h <= 24 ? h : 8;
}
function wkName_(M, k) {
  if (!k) return '';
  var own = (M.settings && Array.isArray(M.settings.wk) && M.settings.wk) || [];
  for (var i = 0; i < own.length; i++) if (own[i] && own[i].k === k) return own[i].l || k;
  return WK_L[k] || k;
}
function skName_(g, k) {
  var sk = (g && Array.isArray(g.sk) && g.sk) || [];
  for (var i = 0; i < sk.length; i++) if (sk[i] && sk[i].k === k) return sk[i].l || SK_L[k] || k;
  return SK_L[k] || k;
}
/** How a gang is paid on a day: 'att' (hajri x bhav) or 'mapa' (measurement bills), from its dated list. */
function basisOn_(g, d) {
  var b = 'att',
    f = '';
  ((g && Array.isArray(g.bsl) && g.bsl) || []).forEach(function (x) {
    if (x && typeof x.f === 'string' && x.f <= d && x.f >= f) {
      f = x.f;
      b = x.b === 'mapa' ? 'mapa' : 'att';
    }
  });
  return b;
}
var OT_L = dict_({ '1.5': 'દોઢી', 2: 'ડબલ' });
/** Overtime as the app tells it: the hours worked, the name of the way ('' = single), the hajri it makes. */
function otOf_(oh, om, h) {
  oh = Number(oh) || 0;
  if (!(oh > 0)) return { h: 0, l: '', hj: 0 };
  var n = otNote_(om, oh);
  if (n && n.w.f) return { h: n.h, l: n.w.f === 1 ? 'આખી હાજરી' : 'અડધી હાજરી', hj: n.w.f };
  if (n && n.w.x !== 1) return { h: n.h, l: OT_L[n.w.x] || '×' + n.w.x, hj: oh / h };
  return { h: oh, l: '', hj: oh / h };
}
/** One attendance record: hajri (with OT hours turned into hajri), what it earns, and the head counts as text. */
function attCalc_(r, M) {
  var h = hpd_(M),
    out = { base: '', ot: '', cnt: '', tot: 0, earn: 0 };
  if (r.g && r.c && typeof r.c === 'object') {
    var g = M[r.g],
      parts = [],
      otAll = 0,
      keys = Object.keys(r.c);
    if (r.oh && typeof r.oh === 'object')
      Object.keys(r.oh).forEach(function (k) {
        if (keys.indexOf(k) < 0) keys.push(k);
      });
    keys.forEach(function (k) {
      var n = Number(r.c[k]) || 0,
        o = otOf_(r.oh && r.oh[k], r.om && r.om[k], h),
        rate = 0;
      ((g && g.sk) || []).forEach(function (x) {
        if (x && x.k === k) rate = rateOn_(x.rates, r.d || '');
      });
      out.tot += n + o.hj;
      out.earn += (n + o.hj) * rate;
      otAll += o.h;
      if (n || o.h) parts.push(skName_(g, k) + ' ' + n + (o.h ? ' + OT ' + o.h + ' ક.' + (o.l ? ' ' + o.l : '') : ''));
    });
    out.cnt = parts.join(' · ');
    out.ot = otAll || '';
  } else {
    var v = Number(r.v) || 0,
      o1 = otOf_(r.oh, r.om, h),
      lab = r.l ? M[r.l] : null;
    out.base = v;
    out.ot = o1.h || ''; // the hours worked; how they were counted stands beside them
    if (o1.l) out.cnt = 'OT ' + o1.h + ' ક. ' + o1.l + ' = ' + Math.round(o1.hj * 1000) / 1000 + ' હાજરી';
    out.tot = v + o1.hj;
    out.earn = out.tot * (lab ? rateOn_(lab.rates, r.d || '') : 0);
  }
  out.tot = Math.round(out.tot * 1e6) / 1e6; // as exact as the app keeps it (7.5 hours a hajri gives 1.133333): a month's column adds up to the app's total
  out.earn = Math.round(out.earn * 100) / 100;
  // a day its gang is paid by measurement: the hajri is kept to compare, and earns nothing here (the measurement bill does)
  var lb = r.l ? M[r.l] : null,
    gb = r.g ? M[r.g] : lb && lb.g ? M[lb.g] : null;
  if (gb && gb.t === 'gang' && basisOn_(gb, r.d || '') === 'mapa') {
    out.cnt = (out.cnt ? out.cnt + ' · ' : '') + 'માપ પ્રમાણે ઠેકો — હાજરીથી ₹' + out.earn + ' થાત, ગણાતું નથી';
    out.earn = '';
  }
  return out;
}
function catName_(M, id) {
  if (!id) return '';
  if (CAT_L[id]) return CAT_L[id];
  var cats = (M.settings && Array.isArray(M.settings.cats) && M.settings.cats) || [];
  for (var i = 0; i < cats.length; i++) if (cats[i] && cats[i].id === id) return cats[i].l || id;
  return id;
}
function status_(r) {
  return [r.vf ? '✔ ચકાસ્યું' : '', r.ak ? 'મળ્યા ✔' : '', r.rel ? 'Retention / SD પાછું' : ''].filter(String).join(' · ');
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
function matRow_(r, M, U, has) {
  if (!isMat_(r)) {
    // An entry that is not a material receipt. If it never had a row here, it gets none. If it has one, it WAS a receipt
    // and was changed into another kind of entry (or lost its material details): the row stays, without quantities and
    // amount and marked as taken out — before, it stayed as a live receipt with its amount for ever.
    if (!has) return null;
    var nq = function (id) {
      var x = typeof id === 'string' && id ? M[id] : null;
      return x ? x.n || '' : '';
    };
    return [r.id, r.d || '', nq(r.s), '', nq(r.pt), '', '', '', '', '', '', '', '', '', '', '', '', '', '', '', r.n || '', '', r.by ? U[r.by] || r.by : '', status_(r), new Date(r.u || 0), 'હા — હવે માલની entry નથી (' + (TYPE_L[r.t] || r.t) + ')'];
  }
  if (r.x) {
    var nx = function (id) {
      var x = typeof id === 'string' && id ? M[id] : null;
      return x ? x.n || '' : '';
    };
    return [r.id, r.d || '', nx(r.s), (r.it && ITEM_L[r.it]) || r.it || '', nx(r.pt), '', '', '', '', r.veh || '', r.ch || '', r.roy || '', '', '', '', '', '', r.gr || '', '', r.rm || '', r.n || '', '', r.by ? U[r.by] || r.by : '', status_(r), new Date(r.u || 0), 'હા' + (Number(r.a) ? ' — ₹' + Number(r.a) : '')];
  }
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
    upd = r.u > 1e12 ? new Date(r.u) : '', // a built-in record (u = 1) has no real "updated" time
    del = r.x ? 'હા' : '';
  switch (r.t) {
    case 'site':
      return [r.id, r.n || '', r.code || '', r.cl || '', r.st === 'closed' ? 'closed' : 'active', typeof r.lk === 'string' ? r.lk : '', upd, del];
    case 'lab':
      return [r.id, r.n || '', r.k === 'G' ? 'ગેંગ' : 'મજૂર', nm(r.s), nm(r.g), rateNow_(r), r.act === false ? 'ના' : 'હા', r.ph || '', upd, del];
    case 'gang':
      var today = todayIST_(),
        bhav =
          r.md === 'count'
            ? ((Array.isArray(r.sk) && r.sk) || [])
                .map(function (x) {
                  return (x.l || SK_L[x.k] || x.k) + ' ₹' + rateOn_(x.rates, today);
                })
                .join(' · ')
            : 'નામ પ્રમાણે';
      var bsl = (Array.isArray(r.bsl) && r.bsl.length ? r.bsl : [{ f: '2000-01-01', b: 'att' }])
        .slice()
        .sort(function (a, b) {
          return a.f < b.f ? -1 : 1;
        });
      var basis = bsl
        .map(function (x) {
          return (x.b === 'mapa' ? 'માપ પ્રમાણે' : 'હાજરી પ્રમાણે') + (x.f > '2000-01-01' ? ' (' + x.f + ' થી)' : '');
        })
        .join(' → ');
      return [r.id, r.n || '', wkName_(M, r.wk), nm(r.s), r.md === 'count' ? 'ગણતરી' : 'નામ', r.pm === 'member' ? 'દરેક મજૂરને' : 'ઠેકેદારને', basis, nm(r.pt), bhav, r.act === false ? 'ના' : 'હા', upd, del];
    case 'party':
      return [r.id, r.n || '', KIND_L[r.k] || r.k || '', r.ph || '', upd, del];
    case 'payer':
      return [r.id, r.n || '', upd, del];
    case 'att':
      var ac = attCalc_(r, M),
        lb = r.l ? M[r.l] : null;
      if (r.x) return [r.id, r.d || '', nm(r.s), nm(r.g || (lb && lb.g)), nm(r.l), '', '', ac.cnt, '', '', by, upd, 'હા — ' + ac.tot + ' હાજરી'];
      return [r.id, r.d || '', nm(r.s), nm(r.g || (lb && lb.g)), nm(r.l), ac.base, ac.ot, ac.cnt, ac.tot, ac.earn, by, upd, del];
    case 'set':
      return null;
    default:
      var x = r.t === 'xfer';
      return [
        r.id,
        r.d || '',
        LOAN_T_[r.t] ? '' : nm(r.s), // a loan is no site's (also one noted on a site before 1.5)
        TYPE_L[r.t] || r.t,
        r.x ? '' : Number(r.a) || 0,
        TYPE_SIGN[r.t] || 0,
        x ? nm(r.p) + ' → ' + nm(r.p2) : nm(r.p),
        x ? (r.m || '') + ' → ' + (r.m2 || '') : r.m || '',
        r.t === 'dep' || r.t === 'depr' ? DEP_L[r.c] || r.c || '' : catName_(M, r.c),
        nm(r.pt),
        r.g ? 'ગેંગ: ' + nm(r.g) : nm(r.l),
        r.q || '',
        (r.qu || '') + (r.t === 'mapa' && r.rt ? ' × ₹' + r.rt : ''),
        (r.bn || (Array.isArray(r.cov) && r.cov.length) ? 'બિલ ' + (r.bn || '') + (Array.isArray(r.cov) && r.cov.length ? ' · ' + r.cov.length + ' ફેરા' : '') + (r.n ? ' · ' : '') : '') + (r.n || ''), // a supplier's bill: its number and how many trips it covers
        r.ra || '',
        Number(r.gs) || '',
        Number(r.dd && r.dd.tds) || '',
        Number(r.dd && r.dd.gst) || '',
        Number(r.dd && r.dd.ret) || '',
        Number(r.dd && r.dd.roy) || '',
        Number(r.dd && r.dd.oth) || '',
        by,
        status_(r) + (r.t === 'mapa' && basisOn_(M[r.g], r.d || '') !== 'mapa' ? (r.vf || r.ak ? ' · ' : '') + 'ગણાતું નથી (એ દિવસે હાજરી પ્રમાણે)' : ''),
        upd,
        r.x ? 'હા — ₹' + (Number(r.a) || 0) : del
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
      row = (def.row || rowFor_)(lat[id], M, U, !!idRow[id]);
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
      vals[i] = nw && (isDate_(nw[uIdx]) ? nw[uIdx].getTime() : 0) >= oldU ? nw : vals[i].map(safe_); // untouched rows are re-escaped before writing back
    }
    rng.setValues(vals);
  }
  if (app.length) appendRows_(sh, app, def.text);
}
/** The columns of every readable tab, as one string: when a new version changes them, the tabs are rebuilt. */
function mirrorSig_() {
  var a = [];
  for (var k in MIRROR) a.push(MIRROR[k].tab + ':' + MIRROR[k].head.join('|'));
  return a.sort().join('\n');
}
/** A readable tab with the columns of this version: an old one is replaced (it holds no data of its own). */
function freshTab_(ss, def) {
  var sh = ss.getSheetByName(def.tab),
    idx = null;
  if (sh) {
    var w = sh.getLastColumn(),
      head = w ? sh.getRange(1, 1, 1, w).getValues()[0].map(String) : [];
    if (head.join('|') === def.head.map(safe_).join('|')) return false; // already this version
    idx = sh.getIndex();
    ss.deleteSheet(sh);
  }
  sh = idx ? ss.insertSheet(def.tab, idx - 1) : ss.insertSheet(def.tab);
  sh.getRange(1, 1, 1, def.head.length).setValues([def.head.map(safe_)]).setFontWeight('bold');
  sh.setFrozenRows(1);
  try {
    if (sh.getMaxColumns() > def.head.length) sh.deleteColumns(def.head.length + 1, sh.getMaxColumns() - def.head.length);
  } catch (e) {}
  (def.text || [1]).forEach(function (c) {
    try {
      sh.getRange(1, c, sh.getMaxRows(), 1).setNumberFormat('@');
    } catch (e) {}
  });
  try {
    sh.protect().setWarningOnly(true);
  } catch (e) {}
  return true;
}
/** Once after an update that changed columns: rebuild the readable tabs from the logs (the logs are never touched). */
function ensureMirrorSchema_() {
  var P = props_(),
    sig = mirrorSig_();
  if (P.getProperty('MS') === sig) return;
  var ss = ss_(),
    changed = false;
  for (var k in MIRROR) if (freshTab_(ss, MIRROR[k])) changed = true;
  if (changed) P.deleteProperty('MP'); // read every log row again into the new tabs
  P.setProperty('MS', sig);
}
function refreshMirror_(maxMs) {
  ensureMirrorSchema_();
  if (props_().getProperty('MV') !== VERSION) {
    props_().setProperty('MR', '1'); // a new version of this script: every row once more, written its way
    props_().setProperty('MV', VERSION);
  }
  if (props_().getProperty('MR')) {
    props_().deleteProperty('MP');
    props_().deleteProperty('MR');
  }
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
        // a material receipt also gets its own row with every detail; every other entry goes past that tab too, so that
        // a receipt changed into something else is marked there (matRow_ gives no row to what never was a receipt)
        if (TX_T[r.t]) (byTab.mat = byTab.mat || []).push(r);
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
        ['_m, _tx, _att, _mud (છુપાવેલા tabs) app નો અસલ data છે — એને ક્યારેય edit કે delete ન કરો.'],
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
