// v1.2 backend, part 2: measurement bills (માપ બિલ) of a gang on contract, the dated way a gang is paid (by hajri or by
// measurement - one way per day, never both), and the readable tabs following every change that alters other rows
// (way of payment, hours per hajri, bhav, work names).
// Run: node test/v12b.test.js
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
const mirror = () => {
  let mr;
  do mr = call({ k: OWNER, op: 'mirror' });
  while (mr.ok && !mr.done);
};
const row = (tab, id) => env.sheet(tab).rows.slice(1).find((x) => x[0] === id);

// a contractor's gang by names on a measurement contract, and a head-count gang paid by hajri
let r = own([
  { id: 'settings', t: 'set', div: 2.5, cats: [], hpd: 8, u: u() },
  { id: 'S1', t: 'site', n: 'Sankhari', code: 'SNK', st: 'active', u: u() },
  { id: 'darvin', t: 'payer', n: 'Darvin', o: 1, u: u() },
  { id: 'poolM', t: 'payer', n: 'Manager', o: 2, u: u() },
  { id: 'MANU', t: 'party', n: 'મનુભાઈ', k: 'mukadam', u: u() },
  { id: 'GM', t: 'gang', n: 'મનુભાઈ', wk: 'sent', s: 'S1', md: 'names', pm: 'gang', pt: 'MANU', bsl: [{ f: '2000-01-01', b: 'mapa' }], act: true, u: u() },
  { id: 'GC', t: 'gang', n: 'હરેશ', wk: 'bhar', s: 'S1', md: 'count', pm: 'gang', bsl: [{ f: '2000-01-01', b: 'att' }], sk: [{ k: 'kar', l: 'કારીગર', rates: [{ f: '2000-01-01', r: 800 }] }], act: true, u: u() },
  { id: 'L1', t: 'lab', n: 'Pintu', k: 'L', s: 'S1', g: 'GM', act: true, rates: [{ f: '2000-01-01', r: 700 }], u: u() },
  { id: 'L2', t: 'lab', n: 'Raju', k: 'L', s: 'S1', g: 'GM', act: true, rates: [{ f: '2000-01-01', r: 600 }], u: u() },
  { id: 'O1', t: 'mapa', s: 'S1', d: daysAgo(1), g: 'GM', q: 500, qu: 'sqft', rt: 18, a: 9000, u: u() },
  { id: 'O2', t: 'mapa', s: 'S1', d: daysAgo(1), g: 'GC', q: 100, qu: 'sqft', rt: 20, a: 2000, u: u() }
]);
ok('owner world accepted (measurement bills of both gangs)', r.res.rej.length === 0, r.res.rej);
const cm = call({ k: OWNER, op: 'userSave', user: { name: 'Manager', sites: ['S1'], perms: { att: true, upad: true, rep: true }, payer: 'poolM', days: 30 } });
const cs = call({ k: OWNER, op: 'userSave', user: { name: 'Sup', sites: ['S1'], perms: { att: true, exp: true, mat: true }, payer: '', days: 7 } });
const MK = cm.key,
  MU = cm.user.uid,
  SKY = cs.key,
  SU = cs.user.uid;
const mid = (uid, kind, tail) => uid + '-' + kind + tail;

// ---- supervisor: hajri of the contract gang yes, a measurement bill no
r = call({ k: SKY, op: 'sync', epoch: EPOCH, full: true, recs: [
  { id: 'L1_' + today, t: 'att', s: 'S1', d: today, l: 'L1', v: 1, u: u() },
  { id: 'L2_' + today, t: 'att', s: 'S1', d: today, l: 'L2', v: 1, oh: 2, u: u() },
  { id: mid(SU, 't', 'mapa00001'), t: 'mapa', s: 'S1', d: today, g: 'GM', q: 10, rt: 18, u: u() }
] });
const whyS = (id) => (r.res.rej.find((x) => x.id === id) || {}).why;
ok('supervisor: hajri of a measurement gang is kept', r.res.acc.includes('L1_' + today) && stored('L2_' + today).oh === 2);
ok('supervisor without ઉપાડ cannot write a measurement bill', whyS(mid(SU, 't', 'mapa00001')) === 'not_allowed');
const rs = call({ k: SKY, op: 'sync', epoch: EPOCH, full: true });
const gotS = (id) => rs.recs.find((x) => x.id === id);
ok('supervisor receives no measurement bill and no bhav (the way a gang is paid, yes)', !gotS('O1') && !gotS('O2') && gotS('GM').bsl[0].b === 'mapa' && gotS('L1').rates === undefined && gotS('GC').sk[0].rates[0].r === 0);

// ---- manager with ઉપાડ: measurement bills, checked and worked out by the Sheet
r = call({ k: MK, op: 'sync', epoch: EPOCH, full: true, recs: [
  { id: mid(MU, 't', 'mapa00001'), t: 'mapa', s: 'S1', d: today, g: 'GM', q: 1000, qu: 'sqft', rt: 18, a: 5, p: 'darvin', m: 'bank', u: u() },
  { id: mid(MU, 't', 'mapa00002'), t: 'mapa', s: 'S1', d: today, l: 'L1', q: 10, rt: 18, u: u() },
  { id: mid(MU, 't', 'mapa00003'), t: 'mapa', s: 'S1', d: today, g: 'GM', q: 0, rt: 18, u: u() },
  { id: mid(MU, 't', 'mapa00004'), t: 'mapa', s: 'S1', d: today, g: 'GM', q: 10, rt: -2, u: u() },
  { id: mid(MU, 't', 'mapa00005'), t: 'mapa', s: 'S1', d: daysAgo(40), g: 'GM', q: 10, rt: 18, u: u() },
  { id: mid(MU, 't', 'mapa00006'), t: 'mapa', s: 'S1', d: today, g: 'NOPE', q: 10, rt: 18, u: u() },
  { id: mid(MU, 't', 'upad00001'), t: 'upad', s: 'S1', d: today, a: 3000, g: 'GM', u: u() }
] });
const whyM = (id) => (r.res.rej.find((x) => x.id === id) || {}).why;
const b1 = stored(mid(MU, 't', 'mapa00001'));
ok('measurement bill: amount = quantity x rate, whatever the phone sent', b1.a === 18000 && b1.q === 1000 && b1.rt === 18 && b1.qu === 'sqft' && b1.g === 'GM');
ok('measurement bill moves no cash: no pool, no mode', b1.p === undefined && b1.m === undefined);
ok('measurement bill needs a gang, a quantity, a rate of 0 or more, a date within his days', whyM(mid(MU, 't', 'mapa00002')) === 'labourer' && whyM(mid(MU, 't', 'mapa00003')) === 'amount' && whyM(mid(MU, 't', 'mapa00004')) === 'amount' && whyM(mid(MU, 't', 'mapa00005')) === 'date' && whyM(mid(MU, 't', 'mapa00006')) === 'labourer');
ok('advance to the contract gang from the manager\'s pool', stored(mid(MU, 't', 'upad00001')).p === 'poolM' && stored(mid(MU, 't', 'upad00001')).g === 'GM');
// his own bill, changed later: worked out again
r = call({ k: MK, op: 'sync', epoch: EPOCH, full: true, recs: [Object.assign({}, b1, { q: 1100, a: 1, u: u() })] });
ok('his own bill changed: amount worked out again', stored(mid(MU, 't', 'mapa00001')).a === 19800 && stored(mid(MU, 't', 'mapa00001')).q === 1100);
const rm = call({ k: MK, op: 'sync', epoch: EPOCH, full: true });
const gotM = (id) => rm.recs.find((x) => x.id === id);
ok('manager receives every measurement bill of his site with quantity and rate, and the way each gang is paid', gotM('O1').rt === 18 && gotM('O1').q === 500 && JSON.stringify(gotM('GM').bsl) === JSON.stringify([{ f: '2000-01-01', b: 'mapa' }]) && gotM('L1').rates[0].r === 700);

// ---- readable tabs: one way per day
mirror();
let a1 = row('Attendance', 'L1_' + today),
  a2 = row('Attendance', 'L2_' + today),
  t1 = row('Transactions', 'O1'),
  t2 = row('Transactions', 'O2'),
  tb = row('Transactions', mid(MU, 't', 'mapa00001'));
ok('measurement day: hajri is shown, earns nothing, says what it would have been', a1[8] === 1 && a1[9] === '' && /માપ પ્રમાણે ઠેકો — હાજરીથી ₹700 થાત/.test(a1[7]), a1);
ok('OT hours on a measurement day: hajri with OT, still nothing earned', a2[6] === 2 && a2[8] === 1.25 && a2[9] === '' && /₹750 થાત/.test(a2[7]), a2);
ok('measurement bill row: amount, no cash sign, quantity x rate, counted', t1[4] === 9000 && t1[5] === 0 && t1[11] === 500 && t1[12] === 'sqft × ₹18' && t1[10] === 'ગેંગ: મનુભાઈ' && t1[22] === '', t1);
ok('a bill of a gang paid by hajri is marked "not counted"', t2[22] === 'ગણાતું નથી (એ દિવસે હાજરી પ્રમાણે)', t2);
ok('the manager\'s bill shows his name and the worked-out amount', tb[4] === 19800 && tb[21] === 'Manager', tb);

// ---- the contractor lost on the rate: the owner pays the whole account by hajri, from its first day
const gm = stored('GM');
r = own([Object.assign({}, gm, { bsl: [{ f: '2000-01-01', b: 'att' }], u: u() })]);
ok('way of payment changed', r.res.rej.length === 0 && stored('GM').bsl[0].b === 'att');
mirror();
a1 = row('Attendance', 'L1_' + today);
t1 = row('Transactions', 'O1');
tb = row('Transactions', mid(MU, 't', 'mapa00001'));
ok('every row follows: hajri earns again, no note', a1[9] === 700 && a1[7] === '', a1);
ok('every row follows: the measurement bills are now "not counted"', t1[22] === 'ગણાતું નથી (એ દિવસે હાજરી પ્રમાણે)' && tb[22] === 'ગણાતું નથી (એ દિવસે હાજરી પ્રમાણે)', [t1[22], tb[22]]);
ok('Gangs tab shows the way of payment', row('Gangs', 'GM')[6] === 'હાજરી પ્રમાણે', row('Gangs', 'GM'));

// ---- from a date: by measurement from today on, by hajri before
r = own([Object.assign({}, stored('GM'), { bsl: [{ f: '2000-01-01', b: 'att' }, { f: today, b: 'mapa' }], u: u() })]);
mirror();
a1 = row('Attendance', 'L1_' + today);
t1 = row('Transactions', 'O1');
tb = row('Transactions', mid(MU, 't', 'mapa00001'));
ok('dated change: today by measurement (hajri not counted), yesterday by hajri (bill not counted)', a1[9] === '' && tb[22] === '' && t1[22] === 'ગણાતું નથી (એ દિવસે હાજરી પ્રમાણે)', [a1[9], tb[22], t1[22]]);
ok('Gangs tab shows both periods', row('Gangs', 'GM')[6] === 'હાજરી પ્રમાણે → માપ પ્રમાણે (' + today + ' થી)', row('Gangs', 'GM'));

// ---- back to hajri for good; then hours per hajri, bhav and work names change: every row follows
r = own([Object.assign({}, stored('GM'), { bsl: [{ f: '2000-01-01', b: 'att' }], u: u() })]);
mirror();
ok('hajri with OT at 8 hours', row('Attendance', 'L2_' + today)[8] === 1.25 && row('Attendance', 'L2_' + today)[9] === 750);
r = own([Object.assign({}, stored('settings'), { hpd: 10, u: u() })]);
mirror();
a2 = row('Attendance', 'L2_' + today);
ok('hours per hajri 8 → 10: OT re-worked in every row', a2[8] === 1.2 && a2[9] === 720, a2);
r = own([Object.assign({}, stored('L1'), { rates: [{ f: '2000-01-01', r: 700 }, { f: today, r: 750 }], u: u() })]);
mirror();
ok('new bhav from today: today\'s row follows', row('Attendance', 'L1_' + today)[9] === 750, row('Attendance', 'L1_' + today));
r = own([Object.assign({}, stored('settings'), { wk: [{ k: 'sent', l: 'સેન્ટીંગ કામ' }], u: u() })]);
mirror();
ok('a built-in work renamed: Gangs tab follows', row('Gangs', 'GM')[2] === 'સેન્ટીંગ કામ' && row('Gangs', 'GC')[2] === 'ભરાઈ', row('Gangs', 'GM'));
const before = JSON.stringify(env.props.get('MP') || '');
r = own([Object.assign({}, stored('settings'), { div: 3, u: u() })]);
ok('a change nothing else is made from (advance divisor) does not re-read every row', !env.props.get('MR'));

console.log('\n' + pass + ' v1.2 measurement / way-of-payment checks passed');
