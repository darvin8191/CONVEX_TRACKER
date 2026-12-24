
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
