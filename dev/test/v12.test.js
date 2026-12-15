// v1.2 backend rules: gangs (by name / by head count), OT hours, advances to a gang, one checkbox per permission
// (att, exp, mat, upad, pay, inc, rep), what each user receives, the users list for the owner, the new readable
// tabs (Gangs, Attendance with hajri and earnings, Transactions with RA columns) and their one-time rebuild.
// Run: node test/v12.test.js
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
const daysAgo = (n) => {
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

// ---- the owner's world: two sites, three gangs
const SK = [
  { k: 'kar', l: 'કારીગર', rates: [{ f: '2000-01-01', r: 800 }] },
  { k: 'maj', l: 'મજૂર', rates: [{ f: '2000-01-01', r: 500 }, { f: daysAgo(1), r: 550 }] }
];
let r = own([
  { id: 'settings', t: 'set', div: 2.5, cats: [], wk: [{ k: 'w_kalar', l: 'કલર' }], hpd: 8, u: u() },
  { id: 'S1', t: 'site', n: 'Sankhari 66kV', code: 'SNK', st: 'active', u: u() },
  { id: 'S2', t: 'site', n: 'Khoraj 220kV', code: 'KHJ', st: 'active', u: u() },
  { id: 'darvin', t: 'payer', n: 'Darvin', o: 1, u: u() },
  { id: 'poolA', t: 'payer', n: 'Ankur', o: 2, u: u() },
  { id: 'poolB', t: 'payer', n: 'Ramesh', o: 3, u: u() },
  { id: 'MANU', t: 'party', n: 'મનુભાઈ', k: 'mukadam', u: u() },
  { id: 'V1', t: 'party', n: 'Steel Traders', k: 'vendor', u: u() },
  { id: 'C1', t: 'party', n: 'GETCO', k: 'client', u: u() },
  { id: 'LEND', t: 'party', n: 'Narsinh', k: 'lender', u: u() },
  { id: 'G1', t: 'gang', n: 'મનુભાઈ', wk: 'sent', s: 'S1', md: 'count', pm: 'gang', pt: 'MANU', sk: SK, act: true, u: u() },
  { id: 'G2', t: 'gang', n: 'વિનોદ', wk: 'sent', s: 'S1', md: 'names', pm: 'member', act: true, u: u() },
  { id: 'G3', t: 'gang', n: 'હરેશ', wk: 'bhar', s: 'S2', md: 'count', pm: 'gang', sk: SK, act: true, u: u() },
  { id: 'L1', t: 'lab', n: 'Pintu', k: 'L', s: 'S1', g: 'G2', act: true, rates: [{ f: '2000-01-01', r: 700 }], u: u() },
  { id: 'L9', t: 'lab', n: 'Far away', k: 'L', s: 'S2', act: true, rates: [{ f: '2000-01-01', r: 600 }], u: u() },
  { id: 'O1', t: 'exp', s: 'S1', d: today, a: 1200, p: 'darvin', m: 'cash', c: 'dsl', n: 'diesel', u: u() },
  { id: 'O2', t: 'exp', s: 'S2', d: today, a: 99999, p: 'darvin', m: 'cash', n: 'other site', u: u() },
  { id: 'O3', t: 'lin', s: 'S1', d: today, a: 50000, p: 'darvin', m: 'bank', pt: 'LEND', u: u() },
  { id: 'O4', t: 'upad', s: 'S1', d: today, a: 2000, p: 'darvin', m: 'cash', g: 'G1', u: u() },
  { id: 'O5', t: 'inc', s: 'S1', d: today, a: 452000, p: 'darvin', m: 'bank', pt: 'C1', ra: 'RA-1', gs: 500000, dd: { tds: 10000, gst: 10000, ret: 25000, roy: 3000 }, u: u() }
]);
ok('owner world accepted (gangs, gang advance, RA income)', r.res.rej.length === 0, r.res.rej);
ok('owner sync carries the users list', Array.isArray(r.us) && r.us.length === 1 && r.us[0].role === 'owner');

// ---- users: one checkbox each
const ca = call({ k: OWNER, op: 'userSave', user: { name: 'Ankur', sites: ['S1'], perms: { att: true, exp: true, mat: true, upad: true, pay: true, inc: true, rep: true, junk: true }, payer: 'poolA', days: 30 } });
const cb = call({ k: OWNER, op: 'userSave', user: { name: 'Ramesh', sites: ['S1'], perms: { att: true, exp: true, mat: true }, payer: 'poolB', days: 7 } });
// (v1.5: an eighth, "ઉછીના", off unless the owner ticks it)
ok('user perms keep exactly the eight checkboxes', JSON.stringify(Object.keys(ca.user.perms).sort()) === JSON.stringify(['att', 'exp', 'inc', 'loan', 'mat', 'pay', 'rep', 'upad']) && ca.user.perms.junk === undefined && cb.user.perms.pay === false && ca.user.perms.loan === false);
const AK = ca.key,
  AU = ca.user.uid,
  BK = cb.key,
  BU = cb.user.uid;
const us = own([]).us;
ok('users list: name, sites, perms and pool of each', us.length === 3 && us.find((x) => x.uid === AU).sites[0] === 'S1' && us.find((x) => x.uid === AU).payer === 'poolA' && us.find((x) => x.uid === BU).perms.att === true);
const mid = (uid, kind, tail) => uid + '-' + kind + tail;

// ---- supervisor B: attendance by head count and by name, with OT hours
const bsync = (recs) => call({ k: BK, op: 'sync', epoch: EPOCH, full: true, recs });
const g2u = stored('G2').u; // his phone shows this version when he renames the gang
r = bsync([
  { id: 'G1_' + today, t: 'att', s: 'S1', d: today, g: 'G1', c: { kar: 3, maj: 5, 'bad key': 9, x: -1 }, oh: { kar: 6 }, u: u() },
  { id: 'L1_' + today, t: 'att', s: 'S1', d: today, l: 'L1', v: 1, oh: 3, u: u() },
  { id: 'G3_' + today, t: 'att', s: 'S2', d: today, g: 'G3', c: { kar: 1 }, u: u() },
  { id: 'G1_x' + today, t: 'att', s: 'S1', d: today, g: 'G1', c: { kar: 1 }, u: u() },
  { id: mid(BU, 'g', 'newgang01'), t: 'gang', n: 'ભરત', wk: 'bhar', s: 'S1', md: 'count', pm: 'gang', sk: [{ k: 'kar', l: 'કારીગર', rates: [{ f: '2000-01-01', r: 999 }] }], u: u() },
  { id: 'G2', t: 'gang', n: 'વિનોદ ભાઈ', md: 'count', pm: 'gang', act: true, bu: g2u, u: u() },
  { id: mid(BU, 't', 'upad00001'), t: 'upad', s: 'S1', d: today, a: 500, g: 'G1', u: u() },
  { id: mid(BU, 'l', 'newlab001'), t: 'lab', n: 'Raju', s: 'S1', g: 'G2', u: u() },
  { id: mid(BU, 'l', 'newlab002'), t: 'lab', n: 'Other', s: 'S1', g: 'G3', u: u() }
]);
const why = (id) => (r.res.rej.find((x) => x.id === id) || {}).why;
ok('head count accepted, odd keys and negatives dropped', r.res.acc.includes('G1_' + today) && JSON.stringify(stored('G1_' + today).c) === JSON.stringify({ kar: 3, maj: 5 }) && stored('G1_' + today).oh.kar === 6);
ok('attendance by name keeps OT hours', stored('L1_' + today).v === 1 && stored('L1_' + today).oh === 3);
ok('a gang of another site is refused', why('G3_' + today) === 'labourer');
ok('a head-count id must be gang_date', why('G1_x' + today) === 'bad_id');
const ng = stored(mid(BU, 'g', 'newgang01'));
ok('a supervisor can start a gang at his site, with bhav 0 (the owner sets bhav)', !!ng && ng.md === 'count' && ng.sk[0].rates[0].r === 0 && ng.s === 'S1');
const g2 = stored('G2');
ok('on the owner\'s gang he may change the name only, not how it is counted or paid', g2.n === 'વિનોદ ભાઈ' && g2.md === 'names' && g2.pm === 'member');
ok('no advances without the ઉપાડ checkbox', why(mid(BU, 't', 'upad00001')) === 'not_allowed');
ok('his new labourer can join a gang of the same site, not of another', stored(mid(BU, 'l', 'newlab001')).g === 'G2' && why(mid(BU, 'l', 'newlab002')) === 'labourer');

// ---- what B (att, exp, mat) receives
let rb = call({ k: BK, op: 'sync', epoch: EPOCH, full: true });
const gotB = (id) => rb.recs.find((x) => x.id === id);
ok('B sees the gangs of his site, without bhav', !!gotB('G1') && gotB('G1').sk.every((x) => x.rates.length === 1 && x.rates[0].r === 0) && !gotB('G3'));
ok('B sees labourers without bhav, with their gang', !!gotB('L1') && gotB('L1').rates === undefined && gotB('L1').g === 'G2' && !gotB('L9'));
ok('B sees head-count attendance of his site', gotB('G1_' + today) && gotB('G1_' + today).c.kar === 3);
ok('B does not see the owner\'s money entries or the gang advance', !gotB('O1') && !gotB('O4') && !gotB('O5') && !gotB('O3'));
ok('B gets work kinds and hours per hajri, not the advance divisor', gotB('settings').wk[0].l === 'કલર' && gotB('settings').hpd === 8 && gotB('settings').div === undefined);
ok('B sees suppliers / contractors but no client or lender', !!gotB('V1') && !!gotB('MANU') && !gotB('C1') && !gotB('LEND'));

// ---- manager A (every checkbox, site S1)
const asy = (recs) => call({ k: AK, op: 'sync', epoch: EPOCH, full: true, recs });
r = asy([
  { id: mid(AU, 't', 'upad00001'), t: 'upad', s: 'S1', d: today, a: 1500, g: 'G1', m: 'upi', u: u() },
  { id: mid(AU, 't', 'sett00001'), t: 'settle', s: 'S1', d: today, a: 700, l: 'L1', u: u() },
  { id: mid(AU, 't', 'pay000001'), t: 'pay', s: 'S1', d: today, a: 20000, pt: 'V1', m: 'bank', u: u() },
  { id: mid(AU, 't', 'pay000002'), t: 'pay', s: 'S1', d: today, a: 100, m: 'cash', u: u() },
  { id: mid(AU, 't', 'pay000003'), t: 'pay', s: 'S1', d: today, a: 100, pt: 'LEND', m: 'cash', u: u() },
  { id: mid(AU, 't', 'inc000001'), t: 'inc', s: 'S1', d: today, a: 95000, pt: 'C1', m: 'bank', ra: 'RA-2', gs: '100000', dd: { tds: 2000, ret: 3000, bad: 5, oth: -1 }, rel: true, u: u() },
  { id: mid(AU, 't', 'inc000002'), t: 'inc', s: 'S2', d: today, a: 1, pt: 'C1', u: u() },
  { id: mid(AU, 't', 'upad00002'), t: 'upad', s: 'S1', d: today, a: 100, g: 'G3', u: u() }
]);
const whyA = (id) => (r.res.rej.find((x) => x.id === id) || {}).why;
const ua = stored(mid(AU, 't', 'upad00001'));
ok('A: advance to a whole gang, from his own pool', !!ua && ua.g === 'G1' && ua.l === undefined && ua.p === 'poolA' && ua.m === 'upi');
ok('A: final payment to a labourer', stored(mid(AU, 't', 'sett00001')).l === 'L1');
ok('A: payment to a supplier; refused without a party or to a lender', stored(mid(AU, 't', 'pay000001')).pt === 'V1' && whyA(mid(AU, 't', 'pay000002')) === 'party' && whyA(mid(AU, 't', 'pay000003')) === 'party');
const ia = stored(mid(AU, 't', 'inc000001'));
ok('A: income with RA details, cleaned', ia.ra === 'RA-2' && ia.gs === 100000 && JSON.stringify(ia.dd) === JSON.stringify({ tds: 2000, ret: 3000 }) && ia.rel === true && ia.pt === 'C1');
ok('A: nothing at a site that is not his, no gang of another site', whyA(mid(AU, 't', 'inc000002')) === 'site' && whyA(mid(AU, 't', 'upad00002')) === 'labourer');

let ra = call({ k: AK, op: 'sync', epoch: EPOCH, full: true });
const gotA = (id) => ra.recs.find((x) => x.id === id);
ok('A (રિપોર્ટ) sees the site\'s money entries of everybody', !!gotA('O1') && gotA('O1').a === 1200 && !!gotA('O4') && gotA('O4').g === 'G1' && !!gotA('O5') && gotA('O5').dd.ret === 25000);
ok('A does not see the other site or the owner\'s loan', !gotA('O2') && !gotA('O3'));
ok('A sees bhav of gangs and labourers (to show what is owed)', gotA('G1').sk.find((x) => x.k === 'maj').rates.length === 2 && gotA('L1').rates[0].r === 700);
ok('A sees clients and the advance divisor, never the lender', !!gotA('C1') && gotA('settings').div === 2.5 && !gotA('LEND'));
ok('A sees B\'s attendance at his site', !!gotA('G1_' + today) && !!gotA('L1_' + today));

// ---- a supervisor with ઉપાડ only sees every advance / payment of his site's labour (not other money)
const cc = call({ k: OWNER, op: 'userSave', user: { name: 'Mukesh', sites: ['S1'], perms: { att: true, upad: true }, payer: '', days: 7 } });
const rc = call({ k: cc.key, op: 'sync', epoch: EPOCH, full: true });
const gotC = (id) => rc.recs.find((x) => x.id === id);
ok('ઉપાડ user: sees all advances of his site\'s gangs and labourers, with bhav, but no expenses or income', !!gotC('O4') && !!gotC(mid(AU, 't', 'sett00001')) && gotC('O4').p === undefined && !gotC('O1') && !gotC('O5') && gotC('G1').sk[0].rates[0].r === 800);

// ---- the owner's later change of a gang keeps the supervisor's name fix
const g2now = stored('G2');
r = own([Object.assign({}, g2now, { md: 'count', sk: SK, n: 'old name', u: g2now.mb + 1 })]);
const g2m = stored('G2');
ok('owner edit made on an older copy keeps the supervisor\'s name, takes the owner\'s mode', g2m.n === 'વિનોદ ભાઈ' && g2m.md === 'count');

// ---- readable tabs
let mr;
do mr = call({ k: OWNER, op: 'mirror' });
while (mr.ok && !mr.done);
const att = env.sheet('Attendance').rows.slice(1);
const ga = att.find((x) => x[0] === 'G1_' + today),
  la = att.find((x) => x[0] === 'L1_' + today);
ok('Attendance tab: head count row with OT, total hajri and earnings', ga[3] === 'મનુભાઈ' && /કારીગર 3 \+ OT 6 ક\./.test(ga[7]) && /મજૂર 5/.test(ga[7]) && ga[8] === 8.75 && ga[9] === (3 + 6 / 8) * 800 + 5 * 550, ga);
ok('Attendance tab: by-name row with gang, OT hours, hajri and earnings', la[3] === 'વિનોદ ભાઈ' && la[4] === 'Pintu' && la[5] === 1 && la[6] === 3 && la[8] === 1.375 && la[9] === 962.5, la);
const gtab = env.sheet('Gangs').rows.slice(1);
const g1row = gtab.find((x) => x[0] === 'G1');
ok('Gangs tab: work, mode, who is paid, contractor and today\'s bhav', g1row[2] === 'સેન્ટિંગ' && g1row[4] === 'ગણતરી' && g1row[5] === 'ઠેકેદારને' && g1row[6] === 'હાજરી પ્રમાણે' && g1row[7] === 'મનુભાઈ' && g1row[8] === 'કારીગર ₹800 · મજૂર ₹550', g1row);
const tx = env.sheet('Transactions').rows.slice(1);
const t4 = tx.find((x) => x[0] === 'O4'),
  t5 = tx.find((x) => x[0] === 'O5');
ok('Transactions tab: an advance to a gang names the gang', t4[10] === 'ગેંગ: મનુભાઈ', t4);
ok('Transactions tab: RA no., gross and each deduction', t5[14] === 'RA-1' && t5[15] === 500000 && t5[16] === 10000 && t5[17] === 10000 && t5[18] === 25000 && t5[19] === 3000 && t5[20] === '', t5);
ok('Labourers tab shows the gang', env.sheet('Labourers').rows.slice(1).find((x) => x[0] === 'L1')[4] === 'વિનોદ ભાઈ', env.sheet('Labourers').rows.slice(1).find((x) => x[0] === 'L1'));
const py = env.sheet('Payers').rows.slice(1);
ok('Payers tab: a real updated time is a date, never 1970', py.length === 3 && py.every((x) => x[2] === '' || (Object.prototype.toString.call(x[2]) === '[object Date]' && x[2].getFullYear() > 2020)));

// ---- one-time rebuild of a readable tab whose columns changed (an older version's tab)
const sh = env.sheet('Transactions');
const idx = env.sheets.indexOf(sh);
sh.rows[0] = ['id', 'તારીખ', 'Site', 'પ્રકાર', 'રકમ', 'Sign', 'ખાતું (કોણે)', 'Mode', 'Category', 'પાર્ટી', 'મજૂર', 'જથ્થો', 'Unit', 'Note', 'Entry by', 'Status', 'Updated', 'Deleted'];
sh.rows.splice(1); // as if the old tab had only its header and whatever rows
env.props.delete('MS');
do mr = call({ k: OWNER, op: 'mirror' });
while (mr.ok && !mr.done);
const nsh = env.sheet('Transactions');
ok('an old Transactions tab is rebuilt with the new columns, at the same place, every row back', nsh !== sh && nsh.rows[0].length === 25 && env.sheets.indexOf(nsh) === idx && nsh.rows.slice(1).filter((x) => x[0]).length === tx.length, { len: nsh.rows[0].length, at: env.sheets.indexOf(nsh), idx });
const before = env.sheets.length;
do mr = call({ k: OWNER, op: 'mirror' });
while (mr.ok && !mr.done);
ok('the rebuild happens once (no new tab the next time)', env.sheet('Transactions') === nsh && env.sheets.length === before);

console.log('\n' + pass + ' v1.2 checks passed');
