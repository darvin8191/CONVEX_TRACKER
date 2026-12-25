/* ---------- computations ---------- */
/** Skills that appear on a head-count attendance record (its counts and its OT hours). */
function attKeys(a) {
  const ks = Object.keys(a.c || {});
  for (const k of Object.keys(a.oh && typeof a.oh === 'object' ? a.oh : {})) if (!ks.includes(k)) ks.push(k);
  return ks;
}
/** The hajri a record's OT makes (of one skill, `k`, of a gang counted by heads): its hours ÷ hours per hajri; where the
 *  entry says how they were counted (08c-ot.js), as it says. */
function otHajri(a, k, h) {
  if (a.om) {
    const o = otOf(a, k);
    return o ? o.hj : 0;
  }
  return (Number(k === undefined ? a.oh : a.oh && a.oh[k]) || 0) / h;
}
/** Hajri of one attendance record: P / ½ / 1½ ... plus OT hours ÷ hours per hajri; a gang's heads and their OT. */
function attHajri(a) {
  if (!a || a.x) return 0;
  const h = hpd();
  if (a.g && a.c) {
    let t = 0;
    for (const k of attKeys(a)) t += (Number(a.c[k]) || 0) + otHajri(a, k, h);
    return Math.round(t * 1e6) / 1e6; // kept exact (2.5 h ÷ 8 = 0.3125); only totals are rounded, for display
  }
  return Math.round(((Number(a.v) || 0) + otHajri(a, undefined, h)) * 1e6) / 1e6;
}
/** What one attendance record earns, at the bhav of that day (paise rounded per record, as the Sheet does). */
function attEarn(a) {
  if (!a || a.x) return 0;
  const h = hpd();
  let e = 0;
  if (a.g && a.c) {
    const g = gangOf(a.g);
    for (const k of attKeys(a)) e += ((Number(a.c[k]) || 0) + otHajri(a, k, h)) * skillRateOn(g, k, a.d);
  } else e = ((Number(a.v) || 0) + otHajri(a, undefined, h)) * rateOn(S.rec.get(a.l), a.d);
  return Math.round(e * 100) / 100;
}
/** A labourer's account (`ym` = one month; `sid` = only what happened at that site, for a site's own figures). */
function labStats(labId, ym, sid) {
  let days = 0,
    earned = 0,
    upad = 0,
    settle = 0;
  for (const r of S.rec.values()) {
    if (r.x || r.l !== labId) continue;
    if (sid && r.s !== sid) continue;
    if (r.t === 'att') {
      if (ym && !r.d.startsWith(ym)) continue;
      days += attHajri(r);
      if (earnCounts(r)) earned += attEarn(r); // a day his gang is paid by measurement earns nothing by hajri
    } else if (r.t === 'upad') {
      if (ym && !r.d.startsWith(ym)) continue;
      upad += r.a || 0;
    } else if (r.t === 'settle') {
      if (ym && !r.d.startsWith(ym)) continue;
      settle += r.a || 0;
    }
  }
  return { days: Math.round(days * 1e6) / 1e6, earned: r2(earned), upad: r2(upad), settle: r2(settle), paid: r2(upad + settle), baki: r2(earned - upad - settle) };
}
/** How a gang's work is paid on a day: 'att' (hajri x bhav) or 'mapa' (measurement bills). Dated, so a change applies
 *  from its day on and never re-prices days that were settled before. */
function gangBasisOn(g, d) {
  let b = 'att',
    f = '';
  for (const x of (g && g.bsl) || []) if (x && x.f <= d && x.f >= f) {
    f = x.f;
    b = x.b === 'mapa' ? 'mapa' : 'att';
  }
  return b;
}
/** The gang an attendance or labour-money record belongs to (directly, or through its labourer). */
function crewGang(r) {
  if (r.g) return gangOf(r.g);
  const l = r.l ? S.rec.get(r.l) : null;
  return l && l.g ? gangOf(l.g) : null;
}
/**
 * Does this record make labour cost? Attendance counts on the days its gang is paid by hajri, a measurement bill on
 * the days it is paid by measurement - never both for one day, so nothing is counted twice.
 */
function earnCounts(r) {
  if (r.t !== 'att' && r.t !== 'mapa') return false;
  const g = crewGang(r);
  if (r.t === 'mapa') return !!g && gangBasisOn(g, r.d) === 'mapa';
  return !g || gangBasisOn(g, r.d) === 'att';
}
/**
 * A gang's account: what it earned against what was paid to the gang and to its members. Earned follows the gang's
 * basis day by day; the other way is worked out too (`byAtt`, `byMapa`), to compare, and is never added.
 * `from` limits to days from that date (e.g. after the last settlement); `ym` to one month.
 */
function gangStats(gid, opts) {
  opts = opts || {};
  const g = gangOf(gid);
  const mem = new Set(gangMembers(gid).map((l) => l.id));
  let days = 0,
    earned = 0,
    byAtt = 0,
    byMapa = 0,
    upad = 0,
    settle = 0,
    lastSettle = '';
  for (const r of S.rec.values()) {
    if (r.x) continue;
    const mine = r.g === gid || (r.l && mem.has(r.l));
    if (!mine) continue;
    if (r.t === 'settle' && r.d > lastSettle) lastSettle = r.d;
    if (opts.from && !(r.d >= opts.from)) continue;
    if (opts.ym && !(r.d || '').startsWith(opts.ym)) continue;
    const basis = gangBasisOn(g, r.d);
    if (r.t === 'att') {
      const e = attEarn(r);
      days += attHajri(r);
      byAtt += e;
      if (basis === 'att') earned += e;
    } else if (r.t === 'mapa') {
      byMapa += r.a || 0;
      if (basis === 'mapa') earned += r.a || 0;
    } else if (r.t === 'upad') upad += r.a || 0;
    else if (r.t === 'settle') settle += r.a || 0;
  }
  const r2 = (x) => Math.round(x * 100) / 100;
  return {
    days: Math.round(days * 1e6) / 1e6,
    earned: r2(earned),
    byAtt: r2(byAtt),
    byMapa: r2(byMapa),
    upad: r2(upad),
    settle: r2(settle),
    paid: r2(upad + settle),
    baki: r2(earned - upad - settle),
    lastSettle,
    basis: gangBasisOn(g, todayISO()),
  };
}
/** `back` = the amount of the advance that is being edited: it is in the paid total already and must not count twice. */
function upadLimit(labId, back) {
  const st = gangOf(labId) ? gangStats(labId) : labStats(labId);
  const div = Number(settings().div) || 2.5;
  return { limit: Math.max(0, Math.floor((st.baki + (Number(back) || 0)) / div)), baki: st.baki };
}
function poolBalances() {
  const m = new Map();
  const add = (p, mo, v) => {
    const k = (p || '?') + '|' + (mo || 'cash');
    m.set(k, (m.get(k) || 0) + v);
  };
  for (const r of S.rec.values()) {
    if (r.x) continue;
    const T = TYPES[r.t];
    if (!T || !T.cash) continue;
    if (r.t === 'xfer') {
      add(r.p, r.m, -r.a);
      add(r.p2, r.m2, r.a);
    } else add(r.p, r.m, T.sign * (r.a || 0));
  }
  for (const [k, v] of m) m.set(k, r2(v));
  return m;
}
/**
 * The owner's own money ("મારી મૂડી"): his pools are the payers that are no user's (no `sv`). For cash and for the bank
 * (UPI is paid from the bank) it adds what went out of them and what came in from outside (loans, income, money back,
 * cash a supervisor gave back); net = out − in = his own capital in the business (below zero: money left in the
 * account). Moves between his own pools are no capital: cash ↔ bank shows on both rows and cancels in the total, bank ↔
 * UPI on neither. An opening balance is his own money, not money from outside: not "in".
 */
function ownCapital() {
  const own = new Set(payers().filter((p) => !p.sv).map((p) => p.id));
  const grp = (m) => (m === 'bank' || m === 'upi' ? 'bank' : 'cash');
  const R = { cash: { out: 0, in: 0 }, bank: { out: 0, in: 0 }, all: { out: 0, in: 0 } };
  for (const r of S.rec.values()) {
    if (r.x) continue;
    const T = TYPES[r.t];
    if (!T || !T.cash) continue;
    const a = Number(r.a) || 0;
    if (r.t === 'xfer') {
      const f = own.has(r.p),
        t = own.has(r.p2),
        gf = grp(r.m),
        gt = grp(r.m2);
      if (f && t) {
        if (gf !== gt) {
          R[gf].out += a;
          R[gt].in += a;
        }
        continue;
      }
      if (f) {
        R[gf].out += a;
        R.all.out += a;
      }
      if (t) {
        R[gt].in += a;
        R.all.in += a;
      }
      continue;
    }
    if (!own.has(r.p) || !T.sign || r.t === 'open') continue;
    const g = grp(r.m);
    if (T.sign < 0) {
      R[g].out += a;
      R.all.out += a;
    } else {
      R[g].in += a;
      R.all.in += a;
    }
  }
  for (const x of Object.values(R)) {
    x.out = r2(x.out);
    x.in = r2(x.in);
    x.net = r2(x.out - x.in);
  }
  return R;
}
/** Money moving in or out of one pool, oldest first: [{ r, v: signed amount, m: mode }]. */
function poolMoves(pid, from) {
  const out = [];
  for (const r of S.rec.values()) {
    if (r.x || (from && !(r.d >= from))) continue;
    const T = TYPES[r.t];
    if (!T || !T.cash) continue;
    if (r.t === 'xfer') {
      if (r.p === pid) out.push({ r, v: -(r.a || 0), m: r.m || 'cash' });
      if (r.p2 === pid) out.push({ r, v: r.a || 0, m: r.m2 || 'cash' });
    } else if (r.p === pid && T.sign) out.push({ r, v: T.sign * (r.a || 0), m: r.m || 'cash' });
  }
  out.sort((a, b) => (a.r.d < b.r.d ? -1 : a.r.d > b.r.d ? 1 : a.r.u - b.r.u));
  return out;
}
/**
 * Statement of one cash pool (a supervisor's "site cash"). A supervisor's phone keeps only ~2 months: the Sheet sends
 * the total of everything older as one opening figure ('pbal' record) and only entries from its date on are added.
 */
function poolStatement(pid) {
  const pb = isMember() ? S.rec.get('pb_' + myUid()) : null;
  const from = pb && pb.p === pid ? pb.d : '';
  const open = { cash: 0, bank: 0, upi: 0 };
  if (from) for (const k of Object.keys(open)) open[k] = Number((pb.pb || {})[k]) || 0;
  const moves = poolMoves(pid, from);
  const bal = Object.assign({}, open);
  let got = 0,
    spent = 0;
  for (const x of moves) {
    bal[x.m] = (bal[x.m] || 0) + x.v;
    if (x.v > 0) got += x.v;
    else spent -= x.v;
  }
  for (const k of Object.keys(bal)) bal[k] = r2(bal[k]);
  got = r2(got);
  spent = r2(spent);
  const counts = [];
  for (const r of S.rec.values()) if (!r.x && r.t === 'cnt' && r.p === pid && (!from || r.d >= from)) counts.push(r);
  counts.sort((a, b) => (a.d < b.d ? 1 : a.d > b.d ? -1 : b.u - a.u));
  const cashUpTo = (d) => {
    let c = open.cash;
    for (const x of moves) if (x.m === 'cash' && x.r.d <= d) c += x.v;
    return r2(c);
  };
  const last = counts[0] || null;
  return {
    pid,
    from,
    open,
    moves,
    bal,
    got,
    spent,
    total: r2(bal.cash + bal.bank + bal.upi),
    counts,
    unacked: [...S.rec.values()].filter((r) => !r.x && r.t === 'xfer' && r.p2 === pid && r.a > 0 && !r.ak).sort((a, b) => (a.d < b.d ? -1 : 1)),
    last,
    lastCalc: last ? cashUpTo(last.d) : 0,
    lastDiff: last ? r2(last.a - cashUpTo(last.d)) : 0,
  };
}
/** Pools the owner hands to supervisors: marked when the supervisor was saved, or used by a supervisor's entries. */
function supervisorPools() {
  const ids = new Set();
  for (const p of payers()) if (p.sv) ids.add(p.id);
  for (const r of S.rec.values()) if (!r.x && r.by && r.by !== myUid() && r.p && TYPES[r.t] && TYPES[r.t].cash) ids.add(r.p);
  return payers().filter((p) => ids.has(p.id));
}
/**
 * Income-tax cash rules worth a warning before saving (a tracker, not tax software: never blocks). Limits as in the
 * Income-tax Act (unchanged by the 2025 Act, only the section numbers moved): cash expense to one person in a day
 * over ₹10,000 is disallowed; a loan taken or repaid in cash of ₹20,000 or more, and ₹2 lakh or more received in cash
 * from one person in a day, attract a penalty equal to the amount.
 */
function cashLawWarn(r) {
  const T = TYPES[r.t];
  if (!T || !T.cash || r.t === 'xfer' || r.t === 'open' || (r.m || 'cash') !== 'cash' || !(r.a > 0)) return '';
  const sameDay = (pred) => {
    let s = r.a;
    for (const o of S.rec.values()) if (o.id !== r.id && !o.x && o.d === r.d && (o.m || 'cash') === 'cash' && pred(o)) s += o.a || 0;
    return s;
  };
  if ((r.t === 'lin' || r.t === 'lrep') && r.a >= 20000)
    return '⚠ ₹20,000 કે વધુ ઉછીના રોકડમાં ' + (r.t === 'lin' ? 'લેવા' : 'પાછા આપવા') + ' પર income-tax માં એટલી જ રકમનો દંડ થઈ શકે. Bank / UPI થી કરો (CA ને પૂછો).';
  if (r.t === 'inc' || r.t === 'lin' || r.t === 'lrec') {
    const tot = r.pt ? sameDay((o) => o.pt === r.pt && (o.t === 'inc' || o.t === 'lin' || o.t === 'lrec')) : r.a;
    if (tot >= 200000) return '⚠ એક વ્યક્તિ પાસેથી એક દિવસમાં ₹2 લાખ કે વધુ રોકડ લેવા પર income-tax માં એટલી જ રકમનો દંડ થઈ શકે (CA ને પૂછો).';
  }
  if (r.t === 'exp' || r.t === 'pay' || r.t === 'upad' || r.t === 'settle') {
    const who = r.pt || r.l;
    const tot = who ? sameDay((o) => (o.pt || o.l) === who && ['exp', 'pay', 'upad', 'settle'].includes(o.t)) : r.a;
    if (tot > 10000)
      return '⚠ એક વ્યક્તિને એક દિવસમાં ₹10,000 થી વધુ રોકડ ચુકવણી income-tax માં ખર્ચ તરીકે માન્ય ન ગણાય (માલ-વાહક ગાડી ભાડામાં ₹35,000). Bank / UPI થી ચૂકવો (CA ને પૂછો).';
  }
  return '';
}
function siteSummary(siteId, ym) {
  const o = { inc: 0, out: 0, bill: 0, labE: 0, labP: 0, upad: 0, n: 0 };
  for (const r of S.rec.values()) {
    if (r.x) continue;
    if (siteId && r.s !== siteId) continue;
    if (ym && !(r.d || '').startsWith(ym)) continue;
    switch (r.t) {
      case 'inc':
        o.inc += r.a;
        o.n++;
        break;
      case 'exp':
      case 'pay':
        o.out += r.a;
        o.n++;
        break;
      case 'upad':
        o.out += r.a;
        o.labP += r.a;
        o.upad += r.a;
        o.n++;
        break;
      case 'settle':
        o.out += r.a;
        o.labP += r.a;
        o.n++;
        break;
      case 'bill':
        o.bill += r.a;
        o.n++;
        break;
      case 'att':
        if (earnCounts(r)) o.labE += attEarn(r);
        break;
      case 'mapa':
        if (earnCounts(r)) o.labE += r.a || 0;
        o.n++;
        break;
    }
  }
  for (const k of ['inc', 'out', 'bill', 'labE', 'labP', 'upad']) o[k] = Math.round(o[k] * 100) / 100; // no 0.1 + 0.2 tails
  return o;
}
function partyBal(pid) {
  const o = { bill: 0, pay: 0, exp: 0, inc: 0, lin: 0, lrep: 0, lout: 0, lrec: 0, dep: 0, depr: 0, n: 0 };
  for (const r of S.rec.values()) {
    if (r.x || r.pt !== pid) continue;
    if (o[r.t] !== undefined) {
      o[r.t] += r.a || 0;
      o.n++;
    }
  }
  for (const k of ['bill', 'pay', 'exp', 'inc', 'lin', 'lrep', 'lout', 'lrec', 'dep', 'depr']) o[k] = r2(o[k]);
  o.depDue = r2(o.dep - o.depr); // EMD / security deposit still with this party
  o.owe = r2(o.bill - o.pay);
  o.weOwe = r2(o.lin - o.lrep);
  o.theyOwe = r2(o.lout - o.lrec);
  return o;
}
function partyBalText(p) {
  const b = partyBal(p.id);
  if (p.k === 'lender') {
    const net = r2(b.weOwe - b.theyOwe);
    const it = b.exp ? ' · વ્યાજ ચૂકવ્યું ' + money(b.exp) : ''; // interest is paid as an expense naming him: not part of the loan
    if (net > 0) return { t: 'આપવાના ' + money(net) + it, c: 'lin' };
    if (net < 0) return { t: 'લેવાના ' + money(-net) + it, c: 'lout' };
    return { t: 'ચોખ્ખું' + it, c: 'mut' };
  }
  if (p.k === 'client') return { t: 'મળ્યા ' + money(b.inc) + (b.depDue ? ' · ડિપોઝિટ બાકી ' + money(b.depDue) : ''), c: 'inc' };
  if (b.depDue && !b.owe) return { t: 'ડિપોઝિટ પાછી લેવાની ' + money(b.depDue), c: 'lout' };
  if (b.owe > 0) return { t: 'આપવાના બાકી ' + money(b.owe), c: 'exp' };
  if (b.owe < 0) return { t: 'વધારે ચૂકવ્યા ' + money(-b.owe), c: 'inc' };
  return { t: 'ચોખ્ખું · કુલ ' + money(b.exp + b.bill), c: 'mut' };
}
function loansSummary() {
  let weOwe = 0,
    theyOwe = 0;
  for (const p of parties()) {
    const b = partyBal(p.id);
    weOwe += Math.max(0, b.weOwe);
    theyOwe += Math.max(0, b.theyOwe);
  }
  return { weOwe: r2(weOwe), theyOwe: r2(theyOwe) };
}
/** EMD / security deposits given and not yet back, in all (and by kind); `sid` = only that site's. */
function depositsSummary(sid) {
  const o = { given: 0, back: 0, due: 0, byKind: {} };
  for (const r of S.rec.values()) {
    if (r.x || (r.t !== 'dep' && r.t !== 'depr') || (sid && r.s !== sid)) continue;
    const k = r.c || 'oth';
    const v = r.t === 'dep' ? r.a || 0 : -(r.a || 0);
    if (r.t === 'dep') o.given += r.a || 0;
    else o.back += r.a || 0;
    o.byKind[k] = r2((o.byKind[k] || 0) + v);
  }
  o.given = r2(o.given);
  o.back = r2(o.back);
  o.due = r2(o.given - o.back);
  return o;
}
/** Deposits need the Sheet script that knows them (1.2.2); a device not connected to a Sheet keeps them itself. */
function verGE(a, b) {
  const x = String(a || '0').split('.').map(Number),
    y = String(b).split('.').map(Number);
  for (let i = 0; i < Math.max(x.length, y.length); i++) if ((x[i] || 0) !== (y[i] || 0)) return (x[i] || 0) > (y[i] || 0);
  return true;
}
function depOk() {
  return !isMember() && (!Sync.cfg() || verGE(S.meta.bv, '1.2.2'));
}
function recentNotes() {
  const seen = new Map();
  const rows = [];
  for (const r of S.rec.values()) if (!r.x && TYPES[r.t] && r.n) rows.push(r);
  rows.sort((a, b) => b.u - a.u);
  for (const r of rows) {
    const n = r.c === 'mach' ? hrRead(r.n, r.t === 'exp').words : r.n; // a machine's times are of that day alone
    if (n && !seen.has(n)) seen.set(n, 1);
    if (seen.size >= 40) break;
  }
  return [...seen.keys()];
}
