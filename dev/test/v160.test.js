// v1.6.0 backend: the papers of the owner's helper (મુનિમજી: records of type `mud`) are kept in a hidden tab of their own.
// The owner alone writes and reads them; no supervisor's phone, no readable tab and no total ever gets one; and whatever
// happens to them, the entries go on as before.
// Run: node test/v160.test.js      (OLD_GS=<Code.gs of 1.5.0>: also the change from that version and back to it)
const assert = require('assert');
const fs = require('fs');
const { makeEnv, loadCode } = require('./gas-mock');

const env = makeEnv();
const { call, run } = env;
let pass = 0;
const ok = (name, cond, extra) => {
  assert.ok(cond, name + (extra !== undefined ? ' — ' + JSON.stringify(extra).slice(0, 600) : ''));
  pass++;
  console.log('  ok  ' + name);
};
const today = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
let T = Date.now() - 900000;
const u = () => ++T;
run('setup()');
const OWNER = /sh_[0-9a-f]{40}/.exec(env.logs.join('\n'))[0];
const hello = () => call({ k: OWNER, op: 'hello' });
let EPOCH = hello().epoch;
ok('the script says 1.6', /^1\.6\.\d+$/.test(hello().v), hello().v);

/** One device of the owner: its place in the logs and what it holds (the newest `u` of each record wins, as in the app). */
class Device {
  constructor() {
    this.cp = {};
    this.rec = new Map();
    this.epoch = '';
  }
  sync(recs, opts) {
    const answers = [];
    let send = recs || [];
    for (let i = 0; i < 400; i++) {
      const j = call({ k: OWNER, op: 'sync', epoch: this.epoch, since: this.cp, recs: send });
      answers.push(j);
      if (!j.ok) return { j, answers };
      send = [];
      for (const r of j.recs) if (!this.rec.has(r.id) || this.rec.get(r.id).u <= r.u) this.rec.set(r.id, r);
      this.cp = j.cp;
      this.epoch = j.epoch;
      if (!j.more || (opts && opts.once)) break;
    }
    return { j: answers[0], last: answers[answers.length - 1], answers };
  }
  papers() {
    return [...this.rec.values()].filter((r) => r.t === 'mud').sort((a, b) => (a.id < b.id ? -1 : 1));
  }
}
const mirror = () => {
  let mr;
  do mr = call({ k: OWNER, op: 'mirror' });
  while (mr.ok && !mr.done);
  return mr;
};
const mudRows = () => (env.sheet('_mud') ? env.sheet('_mud').rows.slice(1) : []);
const live = () => mudRows().filter((r) => r && r[2]);
const inLog = (t, id) => env.sheet(t).rows.slice(1).some((r) => JSON.parse(r[2]).id === id);
const plain = (r) => {
  const c = Object.assign({}, r);
  delete c.w;
  delete c.by;
  return JSON.stringify(c, Object.keys(c).sort());
};

// ---------- a small world: two sites, a supervisor, entries
const A = new Device();
let r = A.sync([
  { id: 'settings', t: 'set', div: 2.5, cats: [], hpd: 8, u: u() },
  { id: 'S1', t: 'site', n: 'Site 1', code: 'S1', st: 'active', u: u() },
  { id: 'S2', t: 'site', n: 'Site 2', code: 'S2', st: 'active', u: u() },
  { id: 'darvin', t: 'payer', n: 'Darvin', o: 1, u: u() },
  { id: 'poolM', t: 'payer', n: 'Manager', o: 2, u: u() },
  { id: 'V1', t: 'party', n: 'Sand Supplier', k: 'vendor', u: u() },
  { id: 'E1', t: 'exp', s: 'S1', d: today, a: 1500, p: 'darvin', m: 'cash', c: 'dsl', n: 'diesel', u: u() },
  { id: 'B1', t: 'bill', s: 'S1', d: today, a: 0, pt: 'V1', it: 'snd', q: 5, qu: 'બ્રાસ', u: u() },
]);
ok('the owner world is accepted', r.j.res.rej.length === 0, r.j.res.rej);
ok('every answer to the owner says that this script keeps the papers (mud: 1)', r.answers.every((j) => j.mud === 1) && call({ k: OWNER, op: 'sync', epoch: EPOCH, since: {}, recs: [] }).mud === 1);
ok('no tab for them before the first one; the owner\'s place in it is 1', !env.sheet('_mud') && A.cp.mud === 1, A.cp);
mirror();
const tabs = ['Transactions', 'Material', 'Attendance', 'Sites', 'Labourers', 'Gangs', 'Parties', 'Payers'];
const tabText = () => JSON.stringify(tabs.map((t) => env.sheet(t).rows));
const before = tabText();
const logText = () => JSON.stringify(['_m', '_tx', '_att'].map((t) => env.sheet(t).rows));
const logsBefore = logText();

// ---------- the first papers
const P1 = { id: 'mudabc111', t: 'mud', k: 'tn', d: today, v: { name: 'ZZTENDER 66kV Vijapur', est: 12345678, pct: -7.77 }, u: u() };
const P2 = { id: 'mudmu', t: 'mud', k: 'mu', d: today, v: { yad: [{ t: 'ZZYAD cube test', d: today }], cyc: {} }, u: u() };
const P3 = { id: 'clo_S1_' + today, t: 'mud', k: 'clo', s: 'S1', d: today, v: { s: { hajri: 1 }, at: 5 }, u: u() };
r = A.sync([P1, P2, P3]);
ok('three papers are accepted', r.j.res.rej.length === 0 && r.j.res.acc.join() === 'mudabc111,mudmu,clo_S1_' + today, r.j.res);
const tab = env.sheet('_mud');
ok('they are in a hidden tab of their own, one row each: received, by, record, id, u', tab && tab.hidden && tab.rows.length === 4 && tab.rows[0].length === 5 && live().every((x) => JSON.parse(x[2]).id === x[3] && JSON.parse(x[2]).u === x[4] && x[1] === 'Owner'), tab && tab.rows);
ok('ids and records stay plain text', [2, 3, 4].every((c) => [2, 3, 4].every((row) => tab.text.has(row + ',' + c))));
ok('the three logs of entries are untouched by them', logText() === logsBefore);
ok('nothing is written after the lock is given back', env.stats.flushedBeforeRelease === true && env.stats.locked === false);
const B = new Device();
B.sync();
ok('another device of the owner gets them exactly as they were sent', B.papers().map(plain).join() === [P3, P1, P2].map(plain).join(), B.papers());
ok('and all the entries as before', ['settings', 'S1', 'S2', 'darvin', 'poolM', 'V1', 'E1', 'B1'].every((id) => B.rec.has(id)) && B.rec.size === 11, B.rec.size);
ok('nothing new: the next answer holds no paper', B.sync().j.recs.length === 0);

// ---------- the newest version wins
const P1b = Object.assign({}, P1, { v: Object.assign({}, P1.v, { res: 'won' }), u: u() });
B.sync([P1b]);
A.sync();
ok('a change on one device reaches the other', A.rec.get('mudabc111').v.res === 'won' && A.rec.get('mudabc111').u === P1b.u);
let n0 = live().length;
r = A.sync([P1]);
ok('an older version that arrives late is acknowledged, not stored, and changes nothing', r.j.res.acc.join() === 'mudabc111' && live().length === n0 && A.rec.get('mudabc111').v.res === 'won');
r = A.sync([P1b]);
ok('the same version again (its answer was lost) is acknowledged and not stored twice', r.j.res.acc.join() === 'mudabc111' && live().length === n0);
const P2x = Object.assign({}, P2, { x: true, u: u() });
B.sync([P2x]);
A.sync();
ok('one that was taken out is taken out on the other device too', A.rec.get('mudmu').x === true);
B.sync([Object.assign({}, P2, { u: u() })]);
A.sync();
ok('and can be put back', !A.rec.get('mudmu').x);

// ---------- the tab does not grow without end
const C = new Device(); // a device that stays away meanwhile, with its place in the middle of the tab
C.sync();
const place = C.cp.mud;
for (let i = 1; i <= 12; i++) A.sync([Object.assign({}, P1, { v: { name: 'version ' + i, big: 'x'.repeat(2000) }, u: u() })]);
const mine = live().filter((x) => x[3] === 'mudabc111');
ok('of a paper changed twelve times the newest three versions stay', mine.length === 3 && mine.map((x) => JSON.parse(x[2]).v.name).join() === 'version 10,version 11,version 12', mine.map((x) => x[4]));
ok('the older ones are emptied, their rows stay (the devices count rows)', env.sheet('_mud').rows.length === place + 12 && mudRows().every((x) => x[0] !== '' && x[0] != null), [env.sheet('_mud').rows.length, place]);
C.sync();
ok('the device that was away gets the newest one and loses nothing', C.rec.get('mudabc111').v.name === 'version 12' && C.papers().length === 3 && C.cp.mud === env.sheet('_mud').rows.length, C.cp);
const D = new Device();
const dj = D.sync();
ok('a new device gets each paper once, the newest version only', D.papers().length === 3 && dj.answers.reduce((n, j) => n + j.recs.filter((x) => x.t === 'mud').length, 0) === 3 && D.rec.get('mudabc111').v.name === 'version 12');
ok('the history of a paper can still be read by the owner', call({ k: OWNER, op: 'hist', id: 'mudabc111', t: 'mud' }).list.length === 3);

// ---------- size
const sized = (id, n) => {
  const x = { id, t: 'mud', k: 'bq', s: 'S1', d: today, v: { i: 0, items: '' }, u: u() };
  x.v.items = 'ક'.repeat(n - JSON.stringify(x).length);
  return x;
};
const big = sized('mudbig1', 45000);
r = A.sync([big, sized('mudbig2', 45501)]);
ok('a paper of 45,000 characters is kept, one that a cell could not hold with its marks refused', JSON.stringify(big).length === 45000 && r.j.res.acc.join() === 'mudbig1' && r.j.res.rej.length === 1 && r.j.res.rej[0].why === 'too_big', r.j.res);
B.sync();
ok('and arrives whole', B.rec.get('mudbig1').v.items === big.v.items);
r = B.sync([Object.assign({}, B.rec.get('mudbig1'), { u: u() })]);
ok('sent again with the marks the script put on it, it is still taken', r.j.res.acc.join() === 'mudbig1' && live().every((x) => x[2].length < 46000), r.j.res);
r = A.sync([Object.assign({}, { id: 'E9', t: 'exp', s: 'S1', d: today, a: 1, p: 'darvin', m: 'cash', n: 'y'.repeat(41000), u: u() })]);
ok('the limit of an entry stays what it was', r.j.res.rej.length === 1 && r.j.res.rej[0].why === 'too_big');

// ---------- supervisors
const perms = { att: 1, exp: 1, mat: 1, upad: 1, pay: 1, inc: 1, rep: 1, loan: 1 };
const SV = call({ k: OWNER, op: 'userSave', user: { name: 'All Rights', sites: ['S1', 'S2'], perms, payer: 'poolM', days: 30 } });
const S0 = call({ k: OWNER, op: 'userSave', user: { name: 'Few Rights', sites: ['S1'], perms: { exp: 1 }, payer: '', days: 7 } });
for (const [who, key, uid] of [['a manager with every permission', SV.key, SV.user.uid], ['a supervisor', S0.key, S0.user.uid]]) {
  const texts = [];
  let j = call({ k: key, op: 'sync', epoch: EPOCH, full: true, off: 0, recs: [] });
  texts.push(JSON.stringify(j));
  const cp = j.cp;
  j = call({ k: key, op: 'sync', epoch: EPOCH, since: cp, recs: [] });
  texts.push(JSON.stringify(j));
  for (const since of [{}, { m: 1, tx: 1, att: 1, mud: 1 }, { mud: 1 }, 'x', null, cp]) texts.push(JSON.stringify(call({ k: key, op: 'sync', epoch: EPOCH, since, recs: [] })));
  texts.push(JSON.stringify(call({ k: key, op: 'sync', epoch: 'other', since: {}, recs: [] })));
  texts.push(JSON.stringify(call({ k: key, op: 'hello' })));
  ok(who + ' gets no paper, no word of one and no sign that there are any', texts.every((t) => !/mud|ZZTENDER|ZZYAD|clo_S1|version 1|12345678/.test(t)) && typeof cp === 'string', texts.find((t) => /mud|ZZTENDER|ZZYAD|clo_S1|version 1|12345678/.test(t)));
  const n = live().length;
  const w = call({ k: key, op: 'sync', epoch: EPOCH, since: cp, recs: [{ id: 'mudabc111', t: 'mud', k: 'tn', d: today, v: { name: 'hacked' }, u: Date.now() }, { id: uid + '-tabcdef1', t: 'mud', k: 'tn', s: 'S1', d: today, v: {}, u: Date.now() }, { id: 'mudnew1', t: 'mud', k: 'tn', v: {}, u: Date.now() }] });
  ok(who + ' cannot write one either', w.res.acc.length === 0 && w.res.rej.length === 3 && w.res.rej.every((x) => x.why === 'not_allowed' && !x.cur) && live().length === n, w.res);
  ok(who + ' cannot ask for the history of one', call({ k: key, op: 'hist', id: 'mudabc111', t: 'mud' }).err === 'forbidden');
}

// ---------- readable tabs and totals
mirror();
ok('the readable tabs hold no paper and are, letter for letter, what they were', tabText() === before && !/mud|ZZTENDER|clo_S1/.test(tabText()));
ok('no note of trouble from the readable tabs', !env.props.get('ME'));

// ---------- a paper can never hold up an entry
r = A.sync([
  { id: 'E2', t: 'exp', s: 'S1', d: today, a: 777, p: 'darvin', m: 'cash', c: 'oth', u: u() },
  { id: 'mudmix', t: 'mud', k: 'dt', d: today, v: { label: 'mixed' }, u: u() },
  { id: 'V2', t: 'party', n: 'Cement Supplier', k: 'vendor', u: u() },
]);
ok('papers and entries in one round are each kept in their own place', r.j.res.acc.length === 3 && inLog('_tx', 'E2') && inLog('_m', 'V2') && !/mudmix/.test(logText()) && live().some((x) => x[3] === 'mudmix'), r.j.res);
run('var keepStore = storeMud_; storeMud_ = function () { throw new Error("Service Spreadsheets failed"); };');
r = A.sync([{ id: 'E3', t: 'exp', s: 'S1', d: today, a: 888, p: 'darvin', m: 'cash', c: 'oth', u: u() }, { id: 'mudfail', t: 'mud', k: 'dt', d: today, v: {}, u: u() }]);
ok('if the papers\' tab cannot be written, the entries of that round are already written', !r.j.ok && inLog('_tx', 'E3'), r.j);
run('storeMud_ = keepStore;');
run('var keepTab = mudTab_; mudTab_ = function () { throw new Error("tab broken"); };');
const E = new Device();
r = E.sync([{ id: 'E4', t: 'exp', s: 'S1', d: today, a: 999, p: 'darvin', m: 'cash', c: 'oth', u: u() }]);
ok('if it cannot be read, the entries are answered as always, and the place in it stays', r.j.ok && !r.j.pullErr && r.j.res.acc.join() === 'E4' && E.rec.has('E1') && E.rec.has('E4') && E.papers().length === 0 && E.cp.mud === 1, [r.j.ok, r.j.pullErr, E.cp]);
run('mudTab_ = keepTab;');
E.sync();
ok('and the papers come as soon as it can be read again', E.papers().length === 5, E.papers().map((x) => x.id));
const rowBad = env.sheet('_mud').rows;
rowBad.push([new Date(), 'x', '{broken', 'mudbroken', 5], [new Date(), 'x', 'null', 'mudnull', 6]);
const F = new Device();
ok('a cell somebody spoiled by hand is passed over', F.sync().j.ok && F.papers().length === 5 && F.cp.mud === rowBad.length);

// ---------- many and large ones, in several answers; entries always first
const G = new Device();
const boq = [];
for (let i = 0; i < 250; i++) boq.push({ id: 'mudq' + String(i).padStart(4, '0'), t: 'mud', k: 'bq', s: 'S2', d: today, v: { i, items: 'ક'.repeat(18000) }, u: u() });
let t0 = Date.now();
r = A.sync(boq);
ok('250 parts of a BOQ (4.5 million characters) are taken in one round', r.j.res.acc.length === 250 && r.j.res.rej.length === 0, [r.j.res.acc.length, Date.now() - t0]);
r = G.sync();
const sizes = r.answers.map((j) => JSON.stringify(j).length);
ok('a new device gets them over several answers, none of them longer than a million characters', G.papers().length === 255 && r.answers.length >= 5 && Math.max(...sizes) < 1000000, sizes);
ok('every one of them once and whole', boq.every((x) => plain(G.rec.get(x.id)) === plain(x)) && r.answers.reduce((n, j) => n + j.recs.filter((x) => x.t === 'mud').length, 0) === 255);
const many = [];
for (let i = 0; i < 3500; i++) many.push({ id: 'X' + i, t: 'exp', s: 'S1', d: today, a: 1, p: 'darvin', m: 'cash', c: 'oth', u: u() });
for (let i = 0; i < many.length; i += 250) A.sync(many.slice(i, i + 250));
const H = new Device();
r = H.sync();
const firstMud = r.answers.findIndex((j) => j.recs.some((x) => x.t === 'mud')),
  lastEnt = r.answers.map((j) => j.recs.some((x) => x.t !== 'mud')).lastIndexOf(true);
ok('with thousands of entries to read, every entry comes before the papers', firstMud >= lastEnt && H.papers().length === 255 && [...H.rec.values()].filter((x) => x.id[0] === 'X').length === 3500, [firstMud, lastEnt]);

// ---------- the Sheet is put back to an older version, or the tab is thrown away
EPOCH = hello().epoch;
A.sync();
env.sheet('_mud').rows.length = 3;
r = A.sync([], { once: true });
ok('rows missing from the tab: a new epoch, so every device of the owner sends again what the Sheet lacks', r.j.epoch !== EPOCH && r.j.reset === true, [EPOCH, r.j.epoch]);
A.sync([...A.papers()]);
const I = new Device();
I.sync();
ok('and then everything is there again', I.papers().map(plain).join() === A.papers().map(plain).join() && I.papers().length === A.papers().length, [I.papers().length, A.papers().length]);
EPOCH = hello().epoch;
env.sheets.splice(env.sheets.indexOf(env.sheet('_mud')), 1);
r = A.sync([], { once: true });
ok('the whole tab deleted: the same', r.j.epoch !== EPOCH && r.j.reset === true && !env.sheet('_mud'));
A.sync([...A.papers()]);
ok('the tab is made again with the first paper', env.sheet('_mud') && env.sheet('_mud').hidden && live().length === A.papers().length);
EPOCH = hello().epoch;
A.sync();
B.sync();
ok('and it settles: the epoch stays', hello().epoch === EPOCH && A.sync().j.epoch === EPOCH);

// ---------- the change from the version before, and back to it
if (process.env.OLD_GS) {
  const env2 = makeEnv();
  const OLD = fs.readFileSync(process.env.OLD_GS, 'utf8');
  env2.run(OLD);
  env2.run('setup()');
  const K = /sh_[0-9a-f]{40}/.exec(env2.logs.join('\n'))[0];
  const c2 = (q) => env2.call(Object.assign({ k: K }, q));
  const ep = c2({ op: 'hello' }).epoch;
  let j = c2({ op: 'sync', epoch: ep, since: {}, recs: [{ id: 'S1', t: 'site', n: 'S', u: u() }, { id: 'E1', t: 'exp', s: 'S1', d: today, a: 5, p: 'darvin', m: 'cash', u: u() }] });
  ok('the version before: no sign of papers, and it refuses them', c2({ op: 'hello' }).v === '1.5.0' && j.mud === undefined && j.cp.mud === undefined && c2({ op: 'sync', epoch: ep, since: j.cp, recs: [P1] }).res.rej[0].why === 'bad_type');
  const cpOld = j.cp,
    rowsOld = JSON.stringify(['_m', '_tx', '_att'].map((t) => env2.sheet(t).rows));
  env2.run(loadCode());
  j = c2({ op: 'sync', epoch: ep, since: cpOld, recs: [] });
  ok('the new version on the same Sheet: same epoch, no entry sent again, papers from now on', j.epoch === ep && !j.reset && j.recs.length === 0 && j.mud === 1 && j.cp.mud === 1 && j.cp.tx === cpOld.tx && JSON.stringify(['_m', '_tx', '_att'].map((t) => env2.sheet(t).rows)) === rowsOld, j);
  j = c2({ op: 'sync', epoch: ep, since: j.cp, recs: [P1, P2] });
  ok('papers are kept', j.res.acc.length === 2 && j.recs.length === 2 && env2.sheet('_mud').rows.length === 3);
  env2.run('pullMud_ = undefined; storeMud_ = undefined; mudTab_ = undefined;');
  env2.run(OLD);
  const cpNew = j.cp;
  j = c2({ op: 'sync', epoch: ep, since: cpNew, recs: [{ id: 'E2', t: 'exp', s: 'S1', d: today, a: 6, p: 'darvin', m: 'cash', u: u() }] });
  ok('back to the version before: the entries go on, same epoch, the papers\' tab is left alone', j.ok && j.epoch === ep && !j.reset && j.res.acc.join() === 'E2' && j.mud === undefined && j.recs.length === 1 && env2.sheet('_mud').rows.length === 3, j);
  env2.run(loadCode());
  j = c2({ op: 'sync', epoch: ep, since: j.cp, recs: [] });
  ok('and forward again: the papers are still there', j.epoch === ep && j.recs.filter((x) => x.t === 'mud').length === 2 && j.cp.mud === 3, j);
} else console.log('  --  (OLD_GS not given: the change from 1.5.0 and back was not tried)');

console.log('\nv160: ' + pass + ' checks passed');
