// v1.2.1 backend: fixes from two independent audits.
//  - whoever sees what labour earns (ઉપાડ / રિપોર્ટ) gets labour entries from the start, so a gang's બાકી is the owner's;
//    "રિપોર્ટ" gets the site's money entries from the start; a supervisor still gets only ~2 months
//  - a labour payment made from a user's own pool carries pool and mode, so his "મારો હિસાબ" counts it
//  - "retention returned" from a user's phone is kept; the Sheet shows it
//  - deleted rows in the readable tabs keep their line but count in no column sum; a new script version rewrites every row once
// Run: node test/v12c.test.js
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
const ago = (n) => {
  const d = new Date(today + 'T00:00:00Z');
  d.setUTCDate(d.getUTCDate() - n);
  return d.toISOString().slice(0, 10);
};
let T = Date.now() - 500000;
const u = () => ++T;
run('setup()');
const OWNER = /sh_[0-9a-f]{40}/.exec(env.logs.join('\n'))[0];
const EPOCH = call({ k: OWNER, op: 'hello' }).epoch;
const own = (recs) => call({ k: OWNER, op: 'sync', epoch: EPOCH, since: {}, recs });
const stored = (id) => own([]).recs.find((x) => x.id === id);
const mirror = () => {
  let mr;
  do mr = call({ k: OWNER, op: 'mirror' });
  while (mr.ok && !mr.done);
};
const row = (tab, id) => env.sheet(tab).rows.slice(1).find((x) => x[0] === id);

let r = own([
  { id: 'settings', t: 'set', div: 2.5, cats: [], hpd: 8, u: u() },
  { id: 'S1', t: 'site', n: 'Site 1', code: 'S1', st: 'active', u: u() },
  { id: 'S2', t: 'site', n: 'Site 2', code: 'S2', st: 'active', u: u() },
  { id: 'darvin', t: 'payer', n: 'Darvin', o: 1, u: u() },
  { id: 'poolM', t: 'payer', n: 'Manager', o: 2, u: u() },
  { id: 'poolU', t: 'payer', n: 'Upad man', o: 3, u: u() },
  { id: 'poolS', t: 'payer', n: 'Sup', o: 4, u: u() },
  { id: 'CL', t: 'party', n: 'GETCO', k: 'client', u: u() },
  { id: 'V1', t: 'party', n: 'Steel', k: 'vendor', u: u() },
  { id: 'G', t: 'gang', n: 'Gang', wk: 'sent', s: 'S1', md: 'names', pm: 'gang', bsl: [{ f: '2000-01-01', b: 'att' }], act: true, u: u() },
  { id: 'L', t: 'lab', n: 'Member', k: 'L', s: 'S1', g: 'G', act: true, rates: [{ f: '2000-01-01', r: 600 }], u: u() },
  { id: 'LX', t: 'lab', n: 'Roaming (no site)', k: 'L', act: true, rates: [{ f: '2000-01-01', r: 500 }], u: u() },
  ...[90, 70, 10].map((n) => ({ id: 'L_' + ago(n), t: 'att', l: 'L', s: 'S1', d: ago(n), v: 1, u: u() })),
  { id: 'UP_OLD', t: 'upad', s: 'S1', d: ago(80), a: 1000, p: 'darvin', m: 'cash', g: 'G', u: u() },
  { id: 'MP_OLD', t: 'mapa', s: 'S1', d: ago(75), g: 'G', q: 100, qu: 'sqft', rt: 10, a: 1000, u: u() },
  { id: 'EX_OLD', t: 'exp', s: 'S1', d: ago(85), a: 777.25, p: 'darvin', m: 'cash', n: 'old diesel', u: u() },
  { id: 'IN_OLD', t: 'inc', s: 'S1', d: ago(100), a: 452000, p: 'darvin', m: 'bank', pt: 'CL', ra: 'RA-1', gs: 500000, dd: { tds: 10000, gst: 10000, ret: 25000, roy: 3000 }, u: u() },
  { id: 'BL_OLD', t: 'bill', s: 'S1', d: ago(95), a: 120000, pt: 'V1', u: u() },
  { id: 'EX_S2', t: 'exp', s: 'S2', d: ago(85), a: 5555, p: 'darvin', m: 'cash', u: u() },
  { id: 'XU', t: 'xfer', d: ago(5), a: 5000, p: 'darvin', m: 'cash', p2: 'poolU', m2: 'cash', u: u() },
  { id: 'UP_U', t: 'upad', s: 'S1', d: ago(2), a: 1234.5, p: 'poolU', m: 'cash', g: 'G', u: u() },
  { id: 'UP_D', t: 'upad', s: 'S1', d: ago(2), a: 400, p: 'darvin', m: 'upi', g: 'G', u: u() }
]);
ok('owner world accepted', r.res.rej.length === 0, r.res.rej);
const user = (name, perms, payer) => call({ k: OWNER, op: 'userSave', user: { name, sites: ['S1'], perms, payer, days: 30 } });
const M = user('Manager', { att: 1, exp: 1, mat: 1, upad: 1, pay: 1, inc: 1, rep: 1 }, 'poolM');
const U = user('Upad man', { att: 1, upad: 1 }, 'poolU');
const SV = user('Sup', { att: 1, exp: 1, mat: 1 }, 'poolS');
const full = (k) => call({ k, op: 'sync', epoch: EPOCH, full: true }).recs;
const rm = full(M.key),
  ru = full(U.key),
  rs = full(SV.key);
const has = (rs0, id) => rs0.find((x) => x.id === id);

// ---- labour from the start for whoever sees what labour earns
ok('manager gets every hajri, advance and measurement bill of his site, however old', ['L_' + ago(90), 'L_' + ago(70), 'L_' + ago(10), 'UP_OLD', 'MP_OLD'].every((id) => has(rm, id)));
const bakiM = rm.filter((x) => x.t === 'att' && !x.x).length * 600 + rm.filter((x) => x.t === 'mapa').length * 0 - rm.filter((x) => (x.t === 'upad' || x.t === 'settle') && x.g === 'G').reduce((t, x) => t + x.a, 0);
ok('…so the gang\'s બાકી on his phone is the owner\'s (3 × 600 − 1,000 − 1,234.50 − 400)', bakiM === 3 * 600 - 1000 - 1234.5 - 400, bakiM);
ok('the ઉપાડ user (no રિપોર્ટ) gets labour from the start too', ['L_' + ago(90), 'UP_OLD', 'MP_OLD'].every((id) => has(ru, id)));
ok('a supervisor (હાજરી only) still gets ~2 months of hajri', !has(rs, 'L_' + ago(90)) && !has(rs, 'L_' + ago(70)) && !!has(rs, 'L_' + ago(10)));

// ---- "રિપોર્ટ" from the start, his sites only
ok('manager (રિપોર્ટ) gets old income, expenses and bills of his site', !!has(rm, 'IN_OLD') && has(rm, 'IN_OLD').dd.ret === 25000 && !!has(rm, 'EX_OLD') && !!has(rm, 'BL_OLD'));
ok('…never another site\'s', !has(rm, 'EX_S2'));
ok('the ઉપાડ user without રિપોર્ટ gets no expenses or income', !has(ru, 'EX_OLD') && !has(ru, 'IN_OLD'));

// ---- a labour payment from a user's own pool keeps pool and mode on his phone
ok('an advance paid from his own pool comes with its pool and mode', has(ru, 'UP_U') && has(ru, 'UP_U').p === 'poolU' && has(ru, 'UP_U').m === 'cash');
ok('…one paid from the owner\'s pool does not (no peek into other pools)', has(ru, 'UP_D') && has(ru, 'UP_D').p === undefined && has(ru, 'UP_D').m === undefined);

// ---- a labourer of no fixed site reaches the crew of every site
ok('a labourer of no fixed site is on every crew member\'s phone (bhav only with ઉપાડ / રિપોર્ટ)', !!has(rs, 'LX') && has(rs, 'LX').rates === undefined && has(rm, 'LX').rates[0].r === 500);

// ---- retention returned, sent by a user as 1 (older app) or true
r = call({ k: M.key, op: 'sync', epoch: EPOCH, full: true, recs: [
  { id: M.user.uid + '-tret00001', t: 'inc', s: 'S1', d: today, a: 25000, pt: 'CL', m: 'bank', rel: 1, u: u() },
  { id: M.user.uid + '-tret00002', t: 'inc', s: 'S1', d: today, a: 1000, pt: 'CL', m: 'bank', rel: true, u: u() },
  { id: M.user.uid + '-tret00003', t: 'inc', s: 'S1', d: today, a: 500, pt: 'CL', m: 'bank', rel: 'yes', u: u() }
] });
ok('"retention returned" from a user is kept (1 or true), nothing else is', stored(M.user.uid + '-tret00001').rel === true && stored(M.user.uid + '-tret00002').rel === true && stored(M.user.uid + '-tret00003').rel === undefined);

// ---- readable tabs: deleted rows count in no sum; a new script version rewrites every row once
own([
  Object.assign({}, stored('EX_OLD'), { x: true, u: u() }),
  Object.assign({}, stored('L_' + ago(10)), { x: true, u: u() }),
  { id: 'BL_M', t: 'bill', s: 'S1', d: today, a: 98765.4, pt: 'V1', it: 'stl', q: 100, qu: 'નંગ', q2: 1980, qu2: 'kg', wg: 12450, wt: 10470, wn: 1980, br: { 12: 100 }, u: u() }
]);
own([Object.assign({}, stored('BL_M'), { x: true, u: u() })]);
mirror();
const tx = row('Transactions', 'EX_OLD');
ok('a deleted entry keeps its line; its amount only in "Deleted"', tx[4] === '' && tx[24] === 'હા — ₹777.25', tx);
const at = row('Attendance', 'L_' + ago(10));
ok('a deleted hajri keeps its line, without hajri or earnings', at[5] === '' && at[8] === '' && at[9] === '' && /^હા — 1 હાજરી$/.test(at[12]), at);
const mt = row('Material', 'BL_M');
ok('a deleted material receipt keeps its line, without quantities or amount', mt[5] === '' && mt[7] === '' && mt[14] === '' && mt[21] === '' && /^હા — ₹98765.4$/.test(mt[25]), mt);
ok('a live entry is unchanged', row('Transactions', 'UP_U')[4] === 1234.5 && row('Transactions', 'UP_U')[24] === '');
ok('"retention returned" shows in the Status column', /Retention \/ SD પાછું/.test(row('Transactions', M.user.uid + '-tret00001')[22]), row('Transactions', M.user.uid + '-tret00001'));
// an old row written the old way is rewritten once when the script's version changes
const sh = env.sheet('Transactions');
const idx = sh.rows.findIndex((x) => x[0] === 'UP_D');
sh.rows[idx][13] = 'written by an older version';
mirror();
ok('same version: rows are not read again', sh.rows[idx][13] === 'written by an older version');
env.props.set('MV', '1.2');
mirror();
ok('a new script version rewrites every row once', env.sheet('Transactions').rows.find((x) => x[0] === 'UP_D')[13] === '');

// ---- v1.2.2: deposits (EMD / security deposit) - the owner's alone, out of the pool, never income or expense
r = own([
  { id: 'DEP1', t: 'dep', s: 'S1', d: ago(30), a: 150000, p: 'darvin', m: 'bank', pt: 'CL', c: 'emd', n: 'EMD', u: u() },
  { id: 'DEP2', t: 'dep', s: 'S1', d: ago(20), a: 1200000, p: 'darvin', m: 'bank', pt: 'CL', c: 'sd', u: u() },
  { id: 'DEPR1', t: 'depr', s: 'S1', d: ago(5), a: 150000, p: 'darvin', m: 'bank', pt: 'CL', c: 'emd', u: u() }
]);
ok('deposits given and returned are stored for the owner', r.res.rej.length === 0 && stored('DEP2').c === 'sd' && stored('DEPR1').t === 'depr', r.res.rej);
r = call({ k: M.key, op: 'sync', epoch: EPOCH, full: true, recs: [{ id: M.user.uid + '-tdep00001', t: 'dep', s: 'S1', d: today, a: 1000, pt: 'CL', m: 'bank', u: u() }] });
ok('a user (even a manager) cannot write a deposit', (r.res.rej[0] || {}).why === 'not_allowed', r.res.rej);
ok('…and never receives the owner\'s deposits', !full(M.key).some((x) => x.t === 'dep' || x.t === 'depr'));
mirror();
const d1 = row('Transactions', 'DEP2'),
  d2 = row('Transactions', 'DEPR1');
ok('Sheet: a deposit given is money out (sign −1) with its kind; returned is in (+1)', d1[3] === 'ડિપોઝિટ આપી (EMD / SD)' && d1[4] === 1200000 && d1[5] === -1 && d1[8] === 'Security Deposit' && d2[3] === 'ડિપોઝિટ પાછી મળી' && d2[5] === 1 && d2[8] === 'EMD', [d1, d2]);

console.log('\n' + pass + ' v1.2.1 / 1.2.2 audit-fix and deposit checks passed');
