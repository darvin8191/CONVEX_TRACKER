// v1.5.0 backend: loans (ઉછીના) are an account of their own, and a user with "ઉછીના" sees only the loans he noted
// himself (never the owner's); a supplier's bill ("બિલ આવ્યું") lists the trips it is for, and a trip in a live bill is
// locked for the supervisor who noted it.
// Run: node test/v150.test.js
const assert = require('assert');
const { makeEnv } = require('./gas-mock');

const env = makeEnv();
const { call, run } = env;
let pass = 0;
const ok = (name, cond, extra) => {
  assert.ok(cond, name + (extra !== undefined ? ' — ' + JSON.stringify(extra) : ''));
  pass++;
  console.log('  ok  ' + name);
};
const today = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
const addDays = (iso, n) => {
  const d = new Date(iso + 'T12:00:00Z');
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
};
const old = addDays(today, -120); // far older than what a supervisor's phone keeps (about two months)
let T = Date.now() - 500000;
const u = () => ++T;
run('setup()');
const OWNER = /sh_[0-9a-f]{40}/.exec(env.logs.join('\n'))[0];
const EPOCH = call({ k: OWNER, op: 'hello' }).epoch;
ok('the script says 1.5.0 or newer', /^1\.([5-9]|\d\d)\./.test(call({ k: OWNER, op: 'hello' }).v), call({ k: OWNER, op: 'hello' }).v);
const sync = (recs) => call({ k: OWNER, op: 'sync', epoch: EPOCH, since: {}, recs: recs || [] });
const stored = (id) => sync([]).recs.find((x) => x.id === id);
const mirror = () => {
  let mr;
  do mr = call({ k: OWNER, op: 'mirror' });
  while (mr.ok && !mr.done);
};
const row = (tab, id) => env.sheet(tab).rows.slice(1).find((x) => x[0] === id);
const head = (tab) => env.sheet(tab).rows[0];

let r = sync([
  { id: 'settings', t: 'set', div: 2.5, cats: [], hpd: 8, u: u() },
  { id: 'S1', t: 'site', n: 'Site 1', code: 'S1', st: 'active', u: u() },
  { id: 'darvin', t: 'payer', n: 'Darvin', o: 1, u: u() },
  { id: 'poolM', t: 'payer', n: 'Manager', o: 2, u: u() },
  { id: 'V1', t: 'party', n: 'Sand Supplier', k: 'vendor', u: u() },
  { id: 'LN_O', t: 'party', n: 'Narshihdada', k: 'lender', u: u() },
  // the owner's loan, an old one too, and the interest he paid on it from the site
  { id: 'LIN_O', t: 'lin', s: '', d: old, a: 2000000, p: 'darvin', m: 'bank', pt: 'LN_O', u: u() },
  { id: 'LREP_O', t: 'lrep', s: '', d: today, a: 100000, p: 'darvin', m: 'bank', pt: 'LN_O', u: u() },
  { id: 'INT_O', t: 'exp', s: 'S1', d: today, a: 30000, p: 'darvin', m: 'bank', c: 'int', pt: 'LN_O', u: u() },
  // the owner gives the manager cash from a loan straight into his pool: it moves his cash, so it reaches him (money only)
  { id: 'LIN_POOL', t: 'lin', s: '', d: today, a: 40000, p: 'poolM', m: 'cash', pt: 'LN_O', u: u() },
]);
ok('owner world accepted', r.res.rej.length === 0, r.res.rej);

// ---------- a manager WITHOUT "ઉછીના"
const NV = call({ k: OWNER, op: 'userSave', user: { name: 'No Loan', sites: ['S1'], perms: { exp: 1, mat: 1 }, payer: 'poolM', days: 30 } });
const nid = NV.user.uid;
let got = call({ k: NV.key, op: 'sync', epoch: EPOCH, full: true, recs: [] });
let ids = new Set((got.recs || []).map((x) => x.id));
ok('without "ઉછીના": no lender, no loan of the owner, no interest entry of his', !ids.has('LN_O') && !ids.has('LIN_O') && !ids.has('LREP_O') && !ids.has('INT_O'), [...ids]);
const pl = (got.recs || []).find((x) => x.id === 'LIN_POOL');
ok('…but the loan money put into his own pool reaches him, without the lender', pl && pl.a === 40000 && !pl.pt, pl);
r = call({ k: NV.key, op: 'sync', epoch: EPOCH, full: true, recs: [{ id: nid + '-tlin0000001', t: 'lin', s: '', d: today, a: 5000, pt: 'LN_O', u: u() }] });
ok('without "ઉછીના" he cannot note a loan', r.res.rej.length === 1 && r.res.rej[0].why === 'not_allowed', r.res);

// ---------- a manager WITH "ઉછીના" (and expenses, so he can pay interest)
const MV = call({ k: OWNER, op: 'userSave', user: { name: 'Manager', sites: ['S1'], perms: { exp: 1, mat: 1, loan: 1 }, payer: 'poolM', days: 30 } });
const mid = MV.user.uid;
const mgr = (recs) => call({ k: MV.key, op: 'sync', epoch: EPOCH, full: true, recs: recs || [] });
got = mgr();
ids = new Set((got.recs || []).map((x) => x.id));
ok('with "ઉછીના": still none of the owner\'s lenders or loans', !ids.has('LN_O') && !ids.has('LIN_O') && !ids.has('LREP_O'), [...ids]);
ok('…nor the owner\'s interest entry', !ids.has('INT_O'), [...ids]);
ok('…nor their amounts anywhere in the answer', !JSON.stringify(got).includes('2000000') && !JSON.stringify(got).includes('Narshihdada'));

// he adds his own lender and notes what he borrowed for the site, an old loan too, and interest he paid from the site
const LN_M = mid + '-pkanti0001';
r = mgr([
  { id: LN_M, t: 'party', n: 'Kantibhai', k: 'lender', u: u() },
  { id: mid + '-tlin0000001', t: 'lin', s: 'S1', d: today, a: 50000, pt: LN_M, m: 'cash', u: u() },
  { id: mid + '-tint0000001', t: 'exp', s: 'S1', d: today, a: 1500, pt: LN_M, c: 'int', m: 'cash', u: u() },
]);
ok('his lender, his loan and his interest are stored', r.res.rej.length === 0 && r.res.acc.length === 3, r.res);
const lp = stored(LN_M);
ok('his lender is a lender', lp && lp.k === 'lender', lp);
const ml = stored(mid + '-tlin0000001');
ok('a loan is no site\'s: the Sheet keeps it without a site even when the phone sent one', ml && ml.s === '' && ml.p === 'poolM', ml);
r = mgr([{ id: mid + '-tlin0000002', t: 'lin', s: '', d: today, a: 7000, pt: 'LN_O', m: 'cash', u: u() }]);
ok('a loan with the owner\'s lender is refused (his loans are with his own lenders only)', r.res.rej.length === 1 && r.res.rej[0].why === 'party', r.res);
r = mgr([{ id: mid + '-tint0000002', t: 'exp', s: 'S1', d: today, a: 700, pt: 'LN_O', c: 'int', m: 'cash', u: u() }]);
ok('…and so is interest named to the owner\'s lender', r.res.rej.length === 1 && r.res.rej[0].why === 'party', r.res);
r = mgr([{ id: mid + '-tlrep000001', t: 'lrep', s: '', d: today, a: 10000, u: u() }]);
ok('a loan always names a lender', r.res.rej.length === 1 && r.res.rej[0].why === 'party', r.res);
// an old loan of his: the owner dates it back (a supervisor may not), and it must still reach his phone
sync([{ id: mid + '-tlin0000009', t: 'lin', s: '', d: old, a: 25000, pt: LN_M, p: 'poolM', m: 'cash', u: u(), by: mid }]);
got = mgr();
ids = new Set((got.recs || []).map((x) => x.id));
ok('he gets his own lender', ids.has(LN_M), [...ids]);
ok('…his own loans, the old one too (a lender\'s balance goes back to the first loan)', ids.has(mid + '-tlin0000001') && ids.has(mid + '-tlin0000009'), [...ids]);
ok('…and his own interest entry', ids.has(mid + '-tint0000001'));
ok('…but still nothing of the owner\'s loans', !ids.has('LIN_O') && !ids.has('LREP_O') && !ids.has('LN_O') && !ids.has('INT_O'));
// the owner sees all of it
const all = new Set(sync([]).recs.map((x) => x.id));
ok('the owner sees his own loans and the manager\'s', all.has('LIN_O') && all.has(mid + '-tlin0000001') && all.has(LN_M) && all.has(mid + '-tint0000001'));

// ---------- a report reader of the site: the interest is a site cost, whom the owner paid it to is not his business
const RV = call({ k: OWNER, op: 'userSave', user: { name: 'Reader', sites: ['S1'], perms: { rep: 1 }, payer: '', days: 7 } });
got = call({ k: RV.key, op: 'sync', epoch: EPOCH, full: true, recs: [] });
const ri = (got.recs || []).find((x) => x.id === 'INT_O');
ok('a report reader gets the owner\'s interest as a site expense, without the lender', ri && ri.a === 30000 && ri.c === 'int' && !ri.pt, ri);
ok('…and no loan at all', !(got.recs || []).some((x) => ['lin', 'lrep', 'lout', 'lrec'].includes(x.t)));

// ---------- supplier bills: trips, one bill for them, and the lock on a trip that is in a bill
const SV = call({ k: OWNER, op: 'userSave', user: { name: 'Sup', sites: ['S1'], perms: { mat: 1, exp: 1 }, payer: '', days: 30 } });
const sid = SV.user.uid;
const sup = (recs) => call({ k: SV.key, op: 'sync', epoch: EPOCH, full: true, recs: recs || [] });
const T1 = sid + '-ttrip000001',
  T2 = sid + '-ttrip000002',
  T3 = sid + '-ttrip000003';
r = sup([
  { id: T1, t: 'bill', s: 'S1', d: today, it: 'snd', q: 7, qu: 'brass', pt: 'V1', a: 0, veh: 'GJ02AB1234', u: u() },
  { id: T2, t: 'bill', s: 'S1', d: today, it: 'snd', q: 7, qu: 'brass', pt: 'V1', a: 0, veh: 'GJ02AB1235', u: u() },
  { id: T3, t: 'bill', s: 'S1', d: today, it: 'snd', q: 6, qu: 'brass', pt: 'V1', a: 0, veh: 'GJ02AB1236', u: u() },
]);
ok('three trips with quantity only are stored', r.res.acc.length === 3 && r.res.rej.length === 0, r.res);
r = sync([{ id: 'BILL1', t: 'bill', s: 'S1', d: today, pt: 'V1', a: 31185, c: 'mat', bn: 'GT/118', cov: [T1, T2], bq: [{ it: 'snd', qu: 'brass', q: 14 }], n: '', u: u() }]);
ok('the owner\'s bill with its trips is stored as sent', r.res.rej.length === 0 && JSON.stringify(stored('BILL1').cov) === JSON.stringify([T1, T2]) && stored('BILL1').bn === 'GT/118');
const t1 = stored(T1);
r = sup([Object.assign({}, t1, { a: 15000, u: u(), bu: t1.u })]);
ok('the supervisor cannot put an amount on a trip that is in the bill', r.res.rej.length === 1 && r.res.rej[0].why === 'billed' && r.res.rej[0].cur && r.res.rej[0].cur.a === 0, r.res);
r = sup([Object.assign({}, t1, { x: true, u: u(), bu: t1.u })]);
ok('…nor delete it', r.res.rej.length === 1 && r.res.rej[0].why === 'billed', r.res);
r = sup([Object.assign({}, t1)]);
ok('…a repeat of the stored version is simply acknowledged', r.res.rej.length === 0 && r.res.acc.includes(T1), r.res);
const t3 = stored(T3);
r = sup([Object.assign({}, t3, { q: 6.5, u: u(), bu: t3.u })]);
ok('a trip that is in no bill can still be corrected', r.res.rej.length === 0 && stored(T3).q === 6.5, r.res);
// the bill deleted: the trips are free again
sync([Object.assign({}, stored('BILL1'), { x: true, u: u() })]);
const t2 = stored(T2);
r = sup([Object.assign({}, t2, { n: 'ભીની રેતી', u: u(), bu: t2.u })]);
ok('once the bill is deleted its trips can be changed again', r.res.rej.length === 0 && stored(T2).n === 'ભીની રેતી', r.res);
sync([Object.assign({}, stored('BILL1'), { x: false, u: u() })]);
// a report reader sees the bill with its trips and quantities (the status of the material)
got = call({ k: RV.key, op: 'sync', epoch: EPOCH, full: true, recs: [] });
const rb = (got.recs || []).find((x) => x.id === 'BILL1');
ok('a report reader gets the bill with its number, trips and bill quantities', rb && rb.bn === 'GT/118' && rb.cov.length === 2 && rb.bq[0].q === 14, rb);
// a supervisor cannot make a bill with trips (fields he may not send are dropped)
r = sup([{ id: sid + '-tbillx00001', t: 'bill', s: 'S1', d: today, pt: 'V1', a: 500, bn: 'X1', cov: [T3], q: 1, qu: 'nos', u: u() }]);
const sb = stored(sid + '-tbillx00001');
ok('a supervisor\'s bill never carries a trip list or bill number', r.res.rej.length === 0 && sb && sb.cov === undefined && sb.bn === undefined, sb);

// ---------- the readable tabs
mirror();
const th = head('Transactions');
const ni = th.indexOf('Note'),
  si = th.indexOf('Site'),
  ci = th.indexOf('Category');
ok('the Transactions tab names the bill and its trips in the Note column', /^બિલ GT\/118 · 2 ફેરા/.test(row('Transactions', 'BILL1')[ni]), row('Transactions', 'BILL1'));
ok('a loan has no site in the Transactions tab', row('Transactions', mid + '-tlin0000001')[si] === '', row('Transactions', mid + '-tlin0000001'));
ok('interest shows as the category "વ્યાજ (ઉછીના)"', row('Transactions', 'INT_O')[ci] === 'વ્યાજ (ઉછીના)', row('Transactions', 'INT_O'));

console.log('\n' + pass + ' v1.5.0 backend checks passed');
