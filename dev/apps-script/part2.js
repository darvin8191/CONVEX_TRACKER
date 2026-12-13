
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
