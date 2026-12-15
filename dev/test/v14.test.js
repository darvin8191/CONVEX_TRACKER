// v1.4 backend: fixes from the review of 15 Dec 2026.
//  - an owner's change (or ✔) made on a copy that had not seen a supervisor's correction or delete is not written over
//    it blind: the stored version comes back, as for a supervisor; a ✔ on a copy that only lacks the supervisor's
//    "મળ્યા ✔" keeps that confirmation
//  - a hidden log that got shorter (Sheet put back to an older version, rows deleted by hand) gives a new EPOCH, so every
//    device sends again / reads again from the start
//  - the Material tab marks a receipt that became another entry, and gives no row to what never was a receipt
//  - a request that cannot be read gets no error text, whoever asked before it on the same instance
//  - the Attendance tab keeps hajri as exact as the app (7.5 hours a hajri: 1.133333)
// Run: node test/v14.test.js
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
let T = Date.now() - 500000;
const u = () => ++T;
run('setup()');
const OWNER = /sh_[0-9a-f]{40}/.exec(env.logs.join('\n'))[0];
let EPOCH = call({ k: OWNER, op: 'hello' }).epoch;
const sync = (recs, since) => call({ k: OWNER, op: 'sync', epoch: EPOCH, since: since || {}, recs: recs || [] });
const stored = (id) => sync([]).recs.find((x) => x.id === id);
const mirror = () => {
  let mr;
  do mr = call({ k: OWNER, op: 'mirror' });
  while (mr.ok && !mr.done);
};
const row = (tab, id) => env.sheet(tab).rows.slice(1).find((x) => x[0] === id);

let r = sync([
  { id: 'settings', t: 'set', div: 2.5, cats: [], hpd: 7.5, u: u() },
  { id: 'S1', t: 'site', n: 'Site 1', code: 'S1', st: 'active', u: u() },
  { id: 'darvin', t: 'payer', n: 'Darvin', o: 1, u: u() },
  { id: 'poolS', t: 'payer', n: 'Sup', o: 2, u: u() },
  { id: 'V1', t: 'party', n: 'Cement Depot', k: 'vendor', u: u() },
  { id: 'L1', t: 'lab', n: 'Ramesh', k: 'L', s: 'S1', act: true, rates: [{ f: '2000-01-01', r: 600 }], u: u() },
  { id: 'XF', t: 'xfer', d: today, a: 5000, p: 'darvin', m: 'cash', p2: 'poolS', m2: 'cash', u: u() },
]);
ok('owner world accepted', r.res.rej.length === 0, r.res.rej);
const SV = call({ k: OWNER, op: 'userSave', user: { name: 'Sup', sites: ['S1'], perms: { att: 1, exp: 1, mat: 1 }, payer: 'poolS', days: 30 } });
const sid = SV.user.uid;
const sup = (recs) => call({ k: SV.key, op: 'sync', epoch: EPOCH, full: true, recs });
const BILL = sid + '-tbill00001',
  EXP = sid + '-texp000001';
r = sup([
  { id: BILL, t: 'bill', s: 'S1', d: today, it: 'cem', q: 12.5, qu: 'ton', pt: 'V1', a: 0, u: u() },
  { id: EXP, t: 'exp', s: 'S1', d: today, a: 900, c: 'food', m: 'cash', n: 'cha', u: u() },
]);
ok('the supervisor\'s receipt and expense are stored', r.res.acc.length === 2, r.res);

// ---- the owner's phone reads them (its place in the Sheet: cp1)
const o1 = sync([]);
const cp1 = o1.cp;
const billV1 = o1.recs.find((x) => x.id === BILL),
  expV1 = o1.recs.find((x) => x.id === EXP);
ok('the owner\'s phone has both', billV1.q === 12.5 && expV1.a === 900);

// ---- the supervisor corrects the receipt and deletes the expense; the owner's phone has not read that yet
r = sup([Object.assign({}, billV1, { q: 13, u: u(), bu: billV1.u }), Object.assign({}, expV1, { x: true, u: u(), bu: expV1.u })]);
ok('supervisor: corrected 12.5 → 13 ton, expense deleted', r.res.acc.length === 2 && stored(BILL).q === 13 && stored(EXP).x === true, r.res);
const billV2 = stored(BILL);

// ---- the owner ticks ✔ on both, from the copy of cp1
r = sync([Object.assign({}, billV1, { vf: true, u: u(), bu: billV1.u }), Object.assign({}, expV1, { vf: true, u: u(), bu: expV1.u })], cp1);
const rj = r.res.rej;
ok('the owner\'s ✔ on a copy that had not seen the correction is refused as "changed"', rj.length === 2 && rj.every((x) => x.why === 'changed'), rj);
ok('…with the stored versions, for his phone to show', rj.find((x) => x.id === BILL).cur.q === 13 && rj.find((x) => x.id === EXP).cur.x === true);
ok('…and the Sheet still holds the supervisor\'s correction and delete, not ticked', stored(BILL).q === 13 && !stored(BILL).vf && stored(EXP).x === true && !stored(EXP).vf);

// ---- after reading them, his ✔ goes through
const cp2 = sync([]).cp;
r = sync([Object.assign({}, billV2, { vf: true, u: u(), bu: billV2.u })], cp2);
ok('a ✔ on the version he has seen is stored', r.res.acc.includes(BILL) && stored(BILL).vf === true && stored(BILL).q === 13, r.res);

// ---- the same change from a phone that read past the correction (its place is after it) is not refused either
const EXP2 = sid + '-texp000002';
sup([{ id: EXP2, t: 'exp', s: 'S1', d: today, a: 450, c: 'food', m: 'cash', u: u() }]);
const cp3 = sync([]).cp;
const e2 = stored(EXP2);
r = sync([Object.assign({}, e2, { a: 500, u: u(), bu: e2.u })], cp3);
ok('the owner corrects an entry he has seen: stored as he made it', r.res.acc.includes(EXP2) && stored(EXP2).a === 500);

// ---- his own other device changed it meanwhile: the last change wins between his own devices (as before)
const e2b = stored(EXP2);
sync([Object.assign({}, e2b, { a: 510, u: u(), bu: e2b.u })], cp3); // "device 2"
r = sync([Object.assign({}, e2b, { a: 520, u: u(), bu: e2b.u })], cp3); // device 1, from the same old copy
ok('between his own devices the later change wins (unchanged rule)', r.res.acc.includes(EXP2) && stored(EXP2).a === 520);

// ---- "મળ્યા ✔": the supervisor confirms the advance; the owner ticks ✔ on a copy without it
const cp4 = sync([]).cp;
const xf0 = stored('XF');
r = sup([Object.assign({}, xf0, { ak: 1, u: u(), bu: xf0.u })]);
ok('the supervisor confirms the transfer into his pool', r.res.acc.includes('XF') && !!stored('XF').ak, r.res);
r = sync([Object.assign({}, xf0, { vf: true, u: u(), bu: xf0.u })], cp4);
ok('the owner\'s ✔ on the copy without "મળ્યા ✔" is stored, and the confirmation stays', r.res.acc.includes('XF') && stored('XF').vf === true && !!stored('XF').ak, stored('XF'));

// ---- an owner's change without a base (a new entry, or a phone that does not know its place) is never refused
r = sync([{ id: 'NEW1', t: 'exp', s: 'S1', d: today, a: 100, p: 'darvin', m: 'cash', c: 'oth', u: u() }], cp1);
ok('a new entry of the owner is stored', r.res.acc.includes('NEW1'));

// ---- the Material tab: a receipt that became an expense is marked, not kept as a receipt
const MB = 'MB1';
sync([{ id: MB, t: 'bill', s: 'S1', d: today, it: 'cem', q: 100, qu: 'bag', pt: 'V1', a: 35000, u: u() }]);
mirror();
ok('a receipt has its Material row with its amount', row('Material', MB) && row('Material', MB)[21] === 35000 && row('Material', MB)[25] === '', row('Material', MB));
const mb = stored(MB);
sync([Object.assign({}, mb, { t: 'exp', p: 'darvin', m: 'cash', c: 'mat', it: undefined, q: undefined, qu: undefined, u: u() })]);
mirror();
const mr1 = row('Material', MB);
ok('changed into an expense: its Material row has no amount or quantity and says so', mr1[5] === '' && mr1[21] === '' && /હવે માલની entry નથી/.test(mr1[25]), mr1);
ok('…and the Transactions tab shows the expense', row('Transactions', MB)[3] === 'ખર્ચ' && row('Transactions', MB)[4] === 35000);
ok('an entry that never was a receipt gets no Material row', !row('Material', 'NEW1') && !row('Material', EXP2));
env.props.set('MR', '1'); // the whole log read again (as after a new version or a rename)
mirror();
const mr2 = row('Material', MB);
ok('…also after every row was read again', /હવે માલની entry નથી/.test(mr2[25]) && mr2[21] === '' && env.sheet('Material').rows.filter((x) => x[0] === MB).length === 1, mr2);

// ---- hajri kept as exactly as the app keeps it
sync([{ id: 'L1_' + today, t: 'att', l: 'L1', s: 'S1', d: today, v: 1, oh: 1, u: u() }]);
mirror();
const at = row('Attendance', 'L1_' + today);
ok('7.5 hours a hajri: 1 + 1 hour OT = 1.133333 hajri in the Attendance tab, earnings 680', at[8] === 1.133333 && at[9] === 680, at);

// ---- a request that cannot be read: no error text to anybody, after an owner's call too
call({ k: OWNER, op: 'hello' });
const bad = JSON.parse(env.ctx.doPost({ postData: { contents: '{"k":' } }).getContent());
ok('a body that cannot be read, sent with no key after the owner\'s call: no error text', bad.ok === false && bad.err === 'server' && bad.msg === undefined, bad);

// ---- a hidden log that got shorter: a new EPOCH
const cpA = sync([]).cp;
const tx = env.sheet('_tx');
const h0 = tx.getLastRow();
tx.rows.splice(h0 - 2, 2); // File → Version history → Restore of a version without the last two entries
env.props.set('MP', '{"tx":99}');
r = call({ k: OWNER, op: 'sync', epoch: EPOCH, since: cpA, recs: [] });
ok('the money log is shorter than it was: the Sheet answers with a new EPOCH and "reset"', r.epoch !== EPOCH && r.reset === true, { epoch: r.epoch, reset: r.reset });
ok('…the readable tabs are read again from the first row', !env.props.has('MP'));
ok('…and the answer starts from the first row (a full read for this phone)', r.recs.length >= 8, r.recs.length);
const EP2 = r.epoch;
r = call({ k: OWNER, op: 'sync', epoch: EP2, since: r.cp, recs: [] });
ok('the next call with the new EPOCH is an ordinary one', r.epoch === EP2 && !r.reset);
// a supervisor's phone gets a complete refresh
r = call({ k: SV.key, op: 'sync', epoch: EPOCH, since: {}, recs: [] });
ok('a supervisor\'s phone that still holds the old EPOCH is reset too', r.reset === true && r.full === true);
// entries added normally never trigger it
EPOCH = EP2;
sync([{ id: 'NEW2', t: 'exp', s: 'S1', d: today, a: 100, p: 'darvin', m: 'cash', c: 'oth', u: u() }]);
r = sync([]);
ok('rows added by syncs never look like a restore', r.epoch === EP2 && !r.reset);

console.log('\n' + pass + ' v1.4 backend checks passed');
