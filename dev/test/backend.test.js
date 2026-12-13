// Backend logic tests: who can write what, who receives what. Run: node test/backend.test.js
const assert = require('assert');
const { makeEnv } = require('./gas-mock');

const env = makeEnv();
const { call, run } = env;
let pass = 0;
const ok = (name, cond, extra) => {
  assert.ok(cond, name + (extra ? ' — ' + JSON.stringify(extra) : ''));
  pass++;
  console.log('  ok  ' + name);
};
const today = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
const daysAgo = (n) => {
  const d = new Date(today + 'T00:00:00Z');
  d.setUTCDate(d.getUTCDate() - n);
  return d.toISOString().slice(0, 10);
};
let T = Date.now() - 100000;
const u = () => ++T;

// ---- setup
run('setup()'); // as run from the script editor: the answer goes to the execution log
const OWNER = /sh_[0-9a-f]{40}/.exec(env.logs.join('\n'))[0];
ok('setup prints an owner key', !!OWNER && env.alerts.length === 0);
env.logs.length = 0;
run('setup()');
ok('setup is idempotent (no second key)', env.logs.length === 1 && !/sh_[0-9a-f]{40}/.test(env.logs[0]));
ok('setup puts the Sheet on India time and locale', env.ss.tz === 'Asia/Kolkata' && env.ss.locale === 'en_IN', { tz: env.ss.tz, locale: env.ss.locale });
ok('log tabs are hidden, readable tabs exist', env.sheet('_tx').hidden && !!env.sheet('Transactions') && !!env.sheet('Attendance'));
ok('tabs are trimmed to the columns they use', env.sheet('_tx').maxCols === 3 && env.sheet('Transactions').maxCols === 25 && env.sheet('Material').maxCols === 26 && env.sheet('Attendance').maxCols === 13 && env.sheet('Gangs').maxCols === 12);

// ---- auth
ok('wrong key is refused', call({ k: 'sh_' + '0'.repeat(40), op: 'hello' }).err === 'auth');
ok('missing key is refused', call({ op: 'hello' }).err === 'auth');
const hello = call({ k: OWNER, op: 'hello' });
ok('owner hello', hello.ok && hello.me.role === 'owner' && !!hello.info.sheet && !!hello.epoch);
const EPOCH = hello.epoch;

// ---- owner pushes a small world
const ownerRecs = [
  { id: 'S1', t: 'site', n: 'Sankhari 66kV', code: 'SNK', col: 0, st: 'active', u: u() },
  { id: 'S2', t: 'site', n: 'Khoraj 220kV', code: 'KHJ', col: 3, st: 'active', u: u() },
  { id: 'darvin', t: 'payer', n: 'Darvin', o: 1, u: u() },
  { id: 'pool1', t: 'payer', n: 'Ramesh site cash', o: 3, u: u() },
  { id: 'settings', t: 'set', div: 2.5, cats: [{ id: 'c1', l: 'વ્યાજ' }], u: u() },
  { id: 'L1', t: 'lab', n: 'Vinod', k: 'L', s: 'S1', act: true, rates: [{ f: '2000-01-01', r: 650 }], u: u() },
  { id: 'L2', t: 'lab', n: 'Kalu', k: 'L', s: 'S2', act: true, rates: [{ f: '2000-01-01', r: 700 }], u: u() },
  { id: 'V1', t: 'party', n: 'Steel Traders', k: 'vendor', ph: '99', u: u() },
  { id: 'N1', t: 'party', n: 'Narsinh dada', k: 'lender', u: u() },
  { id: 'o-exp1', t: 'exp', s: 'S1', d: today, a: 2000, p: 'darvin', m: 'cash', c: 'lab', n: 'steel utarai', u: u() },
  { id: 'o-inc1', t: 'inc', s: 'S1', d: today, a: 500000, p: 'darvin', m: 'bank', n: 'RA bill', u: u() },
  { id: 'o-lin1', t: 'lin', s: '', d: today, a: 2000000, p: 'darvin', m: 'bank', pt: 'N1', n: 'loan', u: u() },
  { id: 'o-bill1', t: 'bill', s: 'S1', d: today, a: 1676128, c: 'mat', pt: 'V1', n: 'steel', u: u() },
  { id: 'L1_' + today, t: 'att', s: 'S1', d: today, l: 'L1', v: 1, u: u() },
  { id: 'L2_' + today, t: 'att', s: 'S2', d: today, l: 'L2', v: 1, u: u() }
];
let r = call({ k: OWNER, op: 'sync', epoch: EPOCH, since: {}, recs: ownerRecs });
ok('owner push accepted', r.ok && r.res.acc.length === ownerRecs.length && r.res.rej.length === 0, r.res);
ok('owner pull returns everything', r.recs.length === ownerRecs.length && !r.more);
const ownerCp = r.cp;
ok('owner bad records are rejected individually', call({ k: OWNER, op: 'sync', epoch: EPOCH, since: ownerCp, recs: [{ id: 'x', t: 'nope', u: u() }, { t: 'exp', u: 1 }] }).res.rej.length === 2);

// ---- owner creates a member limited to S1
ok('member cannot be created without a name', call({ k: OWNER, op: 'userSave', user: { sites: ['S1'] } }).err === 'name');
const cu = call({ k: OWNER, op: 'userSave', user: { name: 'Ramesh', sites: ['S1'], perms: { exp: true, mat: true, att: true }, payer: 'pool1', days: 7 } });
ok('member created with a key', cu.ok && /^sh_/.test(cu.key) && cu.user.role === 'member');
const MK = cu.key,
  UID = cu.user.uid;
ok('key is stored only as a hash', ![...env.props.values()].some((v) => v.includes(MK)));
ok('member cannot use admin ops', ['users', 'userSave', 'userKey', 'userDel', 'mirror'].every((op) => call({ k: MK, op, user: { name: 'x' }, uid: 'owner' }).err === 'forbidden'));

// ---- what the member receives
r = call({ k: MK, op: 'sync', epoch: EPOCH, full: true });
const got = (id) => r.recs.find((x) => x.id === id);
ok('member full pull flagged', r.ok && r.full === true && r.me.uid === UID);
ok('member sees only his site', !!got('S1') && !got('S2'));
ok('member sees his-site labourer WITHOUT rates', !!got('L1') && got('L1').rates === undefined && !got('L2'));
ok('member sees vendor name only, not lender', !!got('V1') && got('V1').ph === undefined && !got('N1'));
ok('member sees only his own payer pool', !!got('pool1') && !got('darvin'));
ok('member gets categories but not the upad divisor', !!got('settings') && got('settings').div === undefined);
ok('member sees site attendance, not other site', !!got('L1_' + today) && !got('L2_' + today));
ok('member sees NO money entries of the owner', !got('o-exp1') && !got('o-inc1') && !got('o-lin1') && !got('o-bill1'));
// amounts are matched only as whole JSON numbers, so a timestamp or random id that happens to contain "650" is not a leak
ok('nothing leaks in the whole payload', !/Narsinh|Khoraj|Kalu|[:,[](?:500000|2000000|1676128|650)[,\]}]/.test(JSON.stringify(r.recs)));
const memberCp = r.cp;
ok('a member gets his place in the logs as a sealed token, never as row numbers', typeof memberCp === 'string' && /^c1\.[0-9a-f]{16}\.[0-9a-f]{64}\.[0-9a-f]{24}$/.test(memberCp));
ok('the same place is sealed differently every time', call({ k: MK, op: 'sync', epoch: EPOCH, since: memberCp }).cp !== call({ k: MK, op: 'sync', epoch: EPOCH, since: memberCp }).cp);
ok('a sealed token brings only what is new', call({ k: MK, op: 'sync', epoch: EPOCH, since: memberCp }).recs.length === 0);
const probe = (since) => JSON.stringify(call({ k: MK, op: 'sync', epoch: EPOCH, since }).recs.map((x) => x.id).sort());
ok('row numbers typed by a member are ignored (no probing of the log length)', probe({ m: 99999, tx: 99999, att: 99999 }) === probe({}) && probe({ m: 3, tx: 3, att: 1 }) === probe({}) && probe('c1.' + '0'.repeat(16) + '.' + '0'.repeat(64) + '.' + '0'.repeat(24)) === probe({}) && probe({}) !== '[]');

// ---- what the member may write
const mid = (k, s) => UID + '-' + k + s;
const tries = [
  [{ id: mid('t', 'aaaaaa1'), t: 'exp', s: 'S1', d: today, a: 500, p: 'darvin', m: 'upi', c: 'food', n: '=HYPERLINK("http://x","y")', u: u() }, null],
  [{ id: mid('t', 'aaaaaa2'), t: 'bill', s: 'S1', d: today, a: 0, q: 12.5, qu: 'ton', c: 'mat', pt: 'V1', n: 'steel aavyu', u: u() }, null],
  [{ id: mid('t', 'aaaaaa3'), t: 'exp', s: 'S2', d: today, a: 500, u: u() }, 'site'],
  [{ id: mid('t', 'aaaaaa4'), t: 'inc', s: 'S1', d: today, a: 500, u: u() }, 'not_allowed'],
  [{ id: mid('t', 'aaaaaa5'), t: 'lin', s: 'S1', d: today, a: 500, u: u() }, 'not_allowed'],
  [{ id: mid('t', 'aaaaaa6'), t: 'upad', s: 'S1', d: today, a: 500, l: 'L1', u: u() }, 'not_allowed'],
  [{ id: 'o-exp1', t: 'exp', s: 'S1', d: today, a: 1, u: u() }, 'not_yours'],
  [{ id: mid('t', 'aaaaaa7'), t: 'exp', s: 'S1', d: daysAgo(30), a: 500, u: u() }, 'date'],
  [{ id: mid('t', 'aaaaaa8'), t: 'exp', s: 'S1', d: today, a: 0, u: u() }, 'amount'],
  [{ id: mid('t', 'aaaaaa9'), t: 'bill', s: 'S1', d: today, a: 100, pt: 'N1', u: u() }, 'party'],
  [{ id: 'L1_' + today, t: 'att', s: 'S1', d: today, l: 'L1', v: 0.5, bu: got('L1_' + today).u, u: u() }, null],
  [{ id: 'L2_' + today, t: 'att', s: 'S2', d: today, l: 'L2', v: 1, u: u() }, 'labourer'],
  [{ id: 'L2_' + today, t: 'att', s: 'S1', d: today, l: 'L2', v: 1, u: u() }, 'labourer'],
  [{ id: 'L1_' + daysAgo(20), t: 'att', s: 'S1', d: daysAgo(20), l: 'L1', v: 1, u: u() }, 'date'],
  [{ id: mid('l', 'bbbbbb1'), t: 'lab', n: 'Navo majur', k: 'L', s: 'S1', rates: [{ f: '2000-01-01', r: 9999 }], u: u() }, null],
  [{ id: mid('l', 'bbbbbb1') + '_' + today, t: 'att', s: 'S1', d: today, l: mid('l', 'bbbbbb1'), v: 1, u: u() }, null],
  [{ id: mid('l', 'bbbbbb2'), t: 'lab', n: 'Other site', k: 'L', s: 'S2', u: u() }, 'site'],
  [{ id: 'L1', t: 'lab', n: 'Vinod Meena', act: true, rates: [{ f: '2000-01-01', r: 1 }], s: 'S2', bu: got('L1').u, u: u() }, null],
  [{ id: 'L2', t: 'lab', n: 'hack', u: u() }, 'not_allowed'],
  [{ id: 'S1', t: 'site', n: 'hack', u: u() }, 'not_allowed'],
  [{ id: 'darvin', t: 'payer', n: 'hack', u: u() }, 'not_allowed'],
  [{ id: 'settings', t: 'set', div: 1, u: u() }, 'not_allowed'],
  [{ id: 'S1', t: 'lab', n: 'type confusion', s: 'S1', u: u() }, 'not_allowed'],
  [{ id: 'V1', t: 'party', n: 'hack', u: u() }, 'not_yours'],
  [{ id: mid('p', 'cccccc1'), t: 'party', n: 'Navi dukan', k: 'lender', u: u() }, null],
  [{ id: mid('t', 'aaaaaa1') + '_x', t: 'lab', n: 'collide', s: 'S1', u: u() }, 'not_allowed'],
  [{ id: mid('l', 'bbbbbb1'), t: 'exp', s: 'S1', d: today, a: 5, u: u() }, 'not_yours']
];
r = call({ k: MK, op: 'sync', epoch: EPOCH, since: memberCp, recs: tries.map((x) => x[0]) });
tries.forEach(([rec, why]) => {
  const rj = r.res.rej.find((x) => x.id === rec.id && (why ? x.why === why : true));
  if (why) ok(`member ${rec.t} ${rec.id.slice(0, 14)} rejected: ${why}`, !!rj && !r.res.acc.includes(rec.id) === !tries.some(([o, w]) => o.id === rec.id && !w), r.res.rej.filter((x) => x.id === rec.id));
  else ok(`member ${rec.t} ${rec.id.slice(0, 14)} accepted`, r.res.acc.includes(rec.id), r.res.rej.filter((x) => x.id === rec.id));
});

// ---- what was actually stored for the member's entries
r = call({ k: OWNER, op: 'sync', epoch: EPOCH, since: ownerCp });
const og = (id) => r.recs.find((x) => x.id === id);
ok('owner receives the member entries', !!og(mid('t', 'aaaaaa1')) && !!og(mid('t', 'aaaaaa2')) && !!og(mid('l', 'bbbbbb1')));
ok('member expense is forced onto his pool and stamped with his uid', og(mid('t', 'aaaaaa1')).p === 'pool1' && og(mid('t', 'aaaaaa1')).by === UID && og(mid('t', 'aaaaaa1')).m === 'upi');
ok('material receipt keeps quantity, no payer', og(mid('t', 'aaaaaa2')).q === 12.5 && og(mid('t', 'aaaaaa2')).qu === 'ton' && og(mid('t', 'aaaaaa2')).p === undefined);
ok('labourer created by member has rate 0 (owner sets it)', og(mid('l', 'bbbbbb1')).rates[0].r === 0);
ok('member edit of labourer keeps owner rates and site', og('L1').n === 'Vinod Meena' && og('L1').rates[0].r === 650 && og('L1').s === 'S1');
ok('party created by member is always a vendor', og(mid('p', 'cccccc1')).k === 'vendor');
ok('attendance changed by member', og('L1_' + today).v === 0.5 && og('L1_' + today).by === UID);

ok('a supervisor change is marked for merging, an owner record is not', og('L1').mb > 0 && og(mid('l', 'bbbbbb1')).mb === 0 && og(mid('p', 'cccccc1')).mb === undefined);

// ---- owner changes a bhav on a copy from before the supervisor's rename: both must survive
let ownerCp2 = r.cp;
const stL1 = og('L1');
r = call({ k: OWNER, op: 'sync', epoch: EPOCH, since: ownerCp2, recs: [{ id: 'L1', t: 'lab', n: 'Vinod', k: 'L', s: 'S1', act: true, rates: [{ f: '2000-01-01', r: 650 }, { f: today, r: 800 }], u: stL1.u - 1 }] });
ownerCp2 = r.cp;
ok('owner bhav change and supervisor rename are merged', og('L1') && og('L1').n === 'Vinod Meena' && og('L1').rates.length === 2 && og('L1').rates[1].r === 800 && og('L1').u > stL1.u && og('L1').mb === undefined, og('L1'));
r = call({ k: MK, op: 'sync', epoch: EPOCH, full: true });
ok('the member still gets no bhav and no merge marker', !!got('L1') && got('L1').n === 'Vinod Meena' && got('L1').rates === undefined && got('L1').mb === undefined && got(mid('l', 'bbbbbb1')).mb === undefined);
ok('attendance and own entries reach the member with listed fields only', got('L1_' + today).by === undefined && got('L1_' + today).v === 0.5 && Object.keys(got(mid('t', 'aaaaaa1'))).every((k) => 'id t s d a p m c pt l n q qu u by x'.split(' ').includes(k)));

// ---- closed / deleted site: frozen for the supervisor
const tryExp = (sfx) => call({ k: MK, op: 'sync', epoch: EPOCH, since: memberCp, recs: [{ id: mid('t', sfx), t: 'exp', s: 'S1', d: today, a: 10, u: u() }] }).res;
call({ k: OWNER, op: 'sync', epoch: EPOCH, since: ownerCp2, recs: [{ id: 'S1', t: 'site', n: 'Sankhari 66kV', code: 'SNK', col: 0, st: 'closed', u: u() }] });
let res = tryExp('dddddd1');
ok('closed site: a new entry is refused', res.acc.length === 0 && res.rej[0].why === 'closed', res);
res = call({ k: MK, op: 'sync', epoch: EPOCH, since: memberCp, recs: [{ id: 'L1_' + today, t: 'att', s: 'S1', d: today, l: 'L1', v: 2, u: u() }, { id: mid('t', 'aaaaaa1'), t: 'exp', s: 'S1', d: today, a: 1, x: true, u: u() }, { id: 'L1', t: 'lab', n: 'x', u: u() }] }).res;
ok('closed site: attendance, edits and deletes are refused too', res.acc.length === 0 && res.rej.length === 3 && res.rej.every((x) => x.why === 'closed'), res);
call({ k: OWNER, op: 'sync', epoch: EPOCH, since: ownerCp2, recs: [{ id: 'S1', t: 'site', n: 'Sankhari 66kV', code: 'SNK', col: 0, st: 'active', x: true, u: u() }] });
ok('deleted site: refused', tryExp('dddddd2').rej[0].why === 'site');
call({ k: OWNER, op: 'sync', epoch: EPOCH, since: ownerCp2, recs: [{ id: 'S1', t: 'site', n: 'Sankhari 66kV', code: 'SNK', col: 0, st: 'active', u: u() }] });
ok('site open again: accepted', tryExp('dddddd3').acc.length === 1);

// ---- a supervisor never overwrites blind what somebody changed and his phone has not seen yet
const logLen = (n) => env.sheet(n).rows.length;
const bill = mid('t', 'aaaaaa2');
r = call({ k: MK, op: 'sync', epoch: EPOCH, full: true });
const seenBill = got(bill); // his phone's copy: 12.5 ton, no amount
call({ k: OWNER, op: 'sync', epoch: EPOCH, since: ownerCp2, recs: [Object.assign({}, seenBill, { a: 812500, pt: 'V1', n: 'steel aavyu - bill 4411', u: u() })] }); // owner fills in the amount
let n0 = logLen('_tx');
res = call({ k: MK, op: 'sync', epoch: EPOCH, since: memberCp, recs: [Object.assign({}, seenBill, { q: 13, bu: seenBill.u, u: u() })] }).res; // supervisor corrects the quantity on his old copy
ok('a change made on an older copy is refused, and the stored version is handed back', res.acc.length === 0 && res.rej[0].why === 'changed' && res.rej[0].cur.a === 812500 && res.rej[0].cur.q === 12.5 && res.rej[0].cur.w === undefined && logLen('_tx') === n0, res);
const curBill = res.rej[0].cur;
res = call({ k: MK, op: 'sync', epoch: EPOCH, since: memberCp, recs: [Object.assign({}, curBill, { q: 13, bu: curBill.u, u: curBill.u - 5 })] }).res; // made again on the fresh copy (phone clock a little behind)
r = call({ k: OWNER, op: 'sync', epoch: EPOCH, since: ownerCp2 });
ok('the same change made on the current version is accepted and is the newest', res.acc[0] === bill && og(bill).q === 13 && og(bill).a === 812500 && og(bill).u > curBill.u && og(bill).w === UID, og(bill));
n0 = logLen('_tx');
const mine2 = og(bill);
res = call({ k: MK, op: 'sync', epoch: EPOCH, since: memberCp, recs: [Object.assign({}, curBill, { q: 13, bu: curBill.u, u: curBill.u - 5 })] }).res; // the answer was lost, the phone sends it again
ok('sending the same change again is acknowledged without a new row; the phone is handed the stored version', res.acc[0] === bill && res.rej.length === 0 && logLen('_tx') === n0 && res.fix.length === 1 && res.fix[0].u === mine2.u && res.fix[0].q === 13 && res.fix[0].w === undefined, res);
const nm0 = logLen('_m');
res = call({ k: MK, op: 'sync', epoch: EPOCH, since: memberCp, recs: [{ id: 'L1', t: 'lab', n: 'Vinod Meena', k: 'L', s: 'S1', act: true, bu: 1, u: u() }, { id: 'L1', t: 'lab', n: 'Vinod Meena', k: 'L', s: 'S1', act: true, u: Date.now() + 99 }] }).res; // labourer form saved without a change, twice
ok('a save without a change stores nothing and aligns the phone', res.acc.length === 2 && res.rej.length === 0 && logLen('_m') === nm0 && res.fix[0].id === 'L1' && res.fix[0].rates === undefined, res);
res = call({ k: MK, op: 'sync', epoch: EPOCH, since: memberCp, recs: [Object.assign({}, curBill, { q: 14, bu: curBill.u, u: u() })] }).res; // a further change before the phone saw its own answer
ok('his own stored version never blocks him', res.acc[0] === bill && logLen('_tx') === n0 + 1);
const attId = 'L1_' + daysAgo(2);
call({ k: OWNER, op: 'sync', epoch: EPOCH, since: ownerCp2, recs: [{ id: attId, t: 'att', s: 'S1', d: daysAgo(2), l: 'L1', v: 0.5, u: u() }] }); // owner marks a half day
res = call({ k: MK, op: 'sync', epoch: EPOCH, since: memberCp, recs: [{ id: attId, t: 'att', s: 'S1', d: daysAgo(2), l: 'L1', v: 1, u: u() }] }).res; // supervisor's phone has not seen it and marks a full day
ok('attendance: the owner mark he has not seen is not overwritten', res.rej[0].why === 'changed' && res.rej[0].cur.v === 0.5 && res.rej[0].cur.by === undefined, res);
res = call({ k: MK, op: 'sync', epoch: EPOCH, since: memberCp, recs: [{ id: attId, t: 'att', s: 'S1', d: daysAgo(2), l: 'L1', v: 1, bu: res.rej[0].cur.u, u: u() }] }).res;
ok('attendance: after seeing it he may change it', res.acc[0] === attId);
call({ k: OWNER, op: 'sync', epoch: EPOCH, since: ownerCp2, recs: [Object.assign({}, og('L1') || {}, { id: 'L1', t: 'lab', n: 'Vinod Meena (left)', k: 'L', s: 'S1', act: false, rates: [{ f: '2000-01-01', r: 650 }, { f: today, r: 800 }], u: u() })] }); // owner switches the labourer off
res = call({ k: MK, op: 'sync', epoch: EPOCH, since: memberCp, recs: [{ id: 'L1', t: 'lab', n: 'Vinod Meena', k: 'L', s: 'S1', ph: '9999900000', act: true, bu: 5, u: u() }] }).res; // supervisor adds a phone number on his old copy
ok('labourer: an old copy cannot undo the owner rename / switch-off', res.rej[0].why === 'changed' && res.rej[0].cur.n === 'Vinod Meena (left)' && res.rej[0].cur.act === false && res.rej[0].cur.rates === undefined, res);
res = call({ k: MK, op: 'sync', epoch: EPOCH, since: memberCp, recs: [Object.assign({}, res.rej[0].cur, { ph: '9999900000', bu: res.rej[0].cur.u, u: u() })] }).res;
r = call({ k: OWNER, op: 'sync', epoch: EPOCH, since: ownerCp2 });
ok('labourer: made again on the current version it is merged in', res.acc[0] === 'L1' && og('L1').ph === '9999900000' && og('L1').act === false && og('L1').n === 'Vinod Meena (left)' && og('L1').rates.length === 2, og('L1'));
call({ k: OWNER, op: 'sync', epoch: EPOCH, since: ownerCp2, recs: [Object.assign({}, og('L1'), { n: 'Vinod Meena', act: true, u: u() })] });

// ---- "how many days back" counts from the day the entry was made on the phone, bounded by his previous sync
const cu5 = call({ k: OWNER, op: 'userSave', user: { name: 'Remote site', sites: ['S1'], perms: { exp: true, att: true }, payer: 'pool1', days: 3 } });
const uid5 = cu5.user.uid;
const setSeen = (uid, daysBack) => (env.props.set('S_' + uid, String(Date.now() - daysBack * 86400000)), env.props.set('U_' + uid, JSON.stringify(Object.assign(JSON.parse(env.props.get('U_' + uid)), { created: Date.now() - 30 * 86400000 }))));
setSeen(uid5, 6); // his phone last reached the Sheet 6 days ago
const made = (daysBack) => Date.now() - daysBack * 86400000;
res = call({ k: cu5.key, op: 'sync', epoch: EPOCH, full: true, recs: [
  { id: uid5 + '-tffffff1', t: 'exp', s: 'S1', d: daysAgo(5), a: 2500, m: 'cash', c: 'dsl', n: 'diesel, entered the same day, no network for 5 days', u: made(5) },
  { id: uid5 + '-tffffff2', t: 'exp', s: 'S1', d: daysAgo(7), a: 100, m: 'cash', u: made(5) + 1 }, // 2 days back at the time: inside his 3 days
  { id: uid5 + '-tffffff3', t: 'exp', s: 'S1', d: daysAgo(9), a: 100, m: 'cash', u: made(5) + 2 } // 4 days back at the time: outside
] }).res;
ok('entries made on time are accepted when the phone finds network days later', res.acc.length === 2 && res.rej.length === 1 && res.rej[0].id === uid5 + '-tffffff3' && res.rej[0].why === 'date', res);
env.cache.clear();
setSeen(uid5, 1); // now he was in touch yesterday
res = call({ k: cu5.key, op: 'sync', epoch: EPOCH, full: true, recs: [{ id: uid5 + '-tffffff4', t: 'exp', s: 'S1', d: daysAgo(8), a: 100, m: 'cash', u: made(6) }] }).res;
ok('a made-up old time stamp cannot open the window beyond his previous sync', res.acc.length === 0 && res.rej[0].why === 'date', res);
setSeen(uid5, 1); // (the call above was a sync too and moved "previous sync" to now)
res = call({ k: cu5.key, op: 'sync', epoch: EPOCH, full: true, recs: [{ id: uid5 + '-tffffff5', t: 'exp', s: 'S1', d: daysAgo(4), a: 100, m: 'cash', u: made(6) }] }).res;
ok('…and inside "his days before his previous sync" it is accepted', res.acc.length === 1, res);
call({ k: OWNER, op: 'userDel', uid: uid5 });

// ---- a supervisor may not touch what is stored outside his reach
const oldDay = daysAgo(20);
call({ k: OWNER, op: 'sync', epoch: EPOCH, since: ownerCp2, recs: [
  { id: mid('t', 'eeeeee1'), t: 'exp', s: 'S1', d: oldDay, a: 900, p: 'pool1', m: 'cash', u: u() }, // his id, but dated outside his 7 days
  { id: mid('t', 'eeeeee2'), t: 'pay', s: 'S1', d: today, a: 900, p: 'darvin', pt: 'V1', u: u() }, // his id, but a kind he may not enter
  { id: mid('t', 'eeeeee3'), t: 'exp', s: 'S2', d: today, a: 900, p: 'pool1', u: u() }, // his id, other site
  { id: 'L1_' + daysAgo(1), t: 'att', s: 'S2', d: daysAgo(1), l: 'L1', v: 1, u: u() } // his labourer worked at another site that day
] });
res = call({ k: MK, op: 'sync', epoch: EPOCH, since: memberCp, recs: [
  { id: mid('t', 'eeeeee1'), t: 'exp', s: 'S1', d: today, a: 1, u: u() },
  { id: mid('t', 'eeeeee2'), t: 'exp', s: 'S1', d: today, a: 1, u: u() },
  { id: mid('t', 'eeeeee3'), t: 'exp', s: 'S1', d: today, a: 1, x: true, u: u() },
  { id: 'L1_' + daysAgo(1), t: 'att', s: 'S1', d: daysAgo(1), l: 'L1', v: 0, u: u() }
] }).res;
ok('stored entry outside his days / kinds / sites cannot be re-dated, re-typed, moved or deleted', res.acc.length === 0 && ['date', 'not_allowed', 'site', 'elsewhere'].every((w, i) => res.rej[i] && res.rej[i].why === w), res);

// ---- nothing at all without a site or without a permission
const cu3 = call({ k: OWNER, op: 'userSave', user: { name: 'No rights', sites: ['S1'], perms: {}, days: 7 } });
const cu4 = call({ k: OWNER, op: 'userSave', user: { name: 'No site', sites: [], perms: { exp: true, mat: true, att: true, upad: true }, payer: 'pool1', days: 7 } });
ok('a user without permissions or without a site receives nothing', call({ k: cu3.key, op: 'sync', epoch: EPOCH, full: true }).recs.length === 0 && call({ k: cu4.key, op: 'sync', epoch: EPOCH, full: true }).recs.length === 0 && call({ k: cu4.key, op: 'sync', epoch: EPOCH, since: {} }).recs.length === 0);
ok('user ids are long and unique', /^u[0-9a-f]{8}$/.test(cu3.user.uid) && cu3.user.uid !== cu4.user.uid);
call({ k: OWNER, op: 'userDel', uid: cu3.user.uid });
call({ k: OWNER, op: 'userDel', uid: cu4.user.uid });

// ---- a failed read does not hide what was accepted
run('var pullReal_ = pull_; pull_ = function () { throw new Error("boom"); };');
r = call({ k: OWNER, op: 'sync', epoch: EPOCH, since: ownerCp2, recs: [{ id: 'o-exp9', t: 'exp', s: 'S1', d: today, a: 9, p: 'darvin', m: 'cash', u: u() }] });
ok('push is acknowledged even when reading fails', r.ok && r.res.acc[0] === 'o-exp9' && !!r.pullErr && r.recs.length === 0 && r.cp === undefined);
run('pull_ = pullReal_;');
ok('locks are released only after the writes are flushed', env.stats.flushedBeforeRelease && env.stats.flushes > 5 && !env.stats.locked);

// ---- member delta: his own entries come back, owner entries still do not
call({ k: OWNER, op: 'sync', epoch: EPOCH, since: r.cp, recs: [{ id: 'o-exp2', t: 'exp', s: 'S1', d: today, a: 777, p: 'darvin', m: 'cash', u: u() }] });
r = call({ k: MK, op: 'sync', epoch: EPOCH, since: memberCp });
ok('member delta has his own entries', !!r.recs.find((x) => x.id === mid('t', 'aaaaaa1')));
ok('member delta has no owner money entry', !r.recs.find((x) => x.id === 'o-exp2') && !/[:,[]777[,\]}]/.test(JSON.stringify(r.recs))); // a whole number, not digits inside a time stamp

// ---- readable tabs
ok('mirror runs', call({ k: OWNER, op: 'mirror' }).done === true);
const txRows = env.sheet('Transactions').rows.slice(1);
ok('Transactions tab filled with names', txRows.some((x) => x[2] === 'Sankhari 66kV' && x[9] === 'Steel Traders'), txRows.length);
ok('formula text was neutralised, not executed', txRows.some((x) => String(x[13]).startsWith('=HYPERLINK')));
ok('Entry by shows the member name', txRows.some((x) => x[21] === 'Ramesh'));
ok('Attendance tab has one row per labourer-day (updated in place)', env.sheet('Attendance').rows.slice(1).filter((x) => x[0] === 'L1_' + today).length === 1 && env.sheet('Attendance').rows.slice(1).find((x) => x[0] === 'L1_' + today)[5] === 0.5);
ok('Labourers tab shows current bhav', env.sheet('Labourers').rows.slice(1).find((x) => x[0] === 'L1')[5] === 800 && env.sheet('Labourers').rows.slice(1).find((x) => x[0] === 'L1')[1] === 'Vinod Meena');
ok('mirror is idempotent', call({ k: OWNER, op: 'mirror' }).done === true && env.sheet('Transactions').rows.slice(1).filter((x) => x[0] === 'o-exp1').length === 1);

// ---- access change, paging, epoch, removal
const av0 = call({ k: MK, op: 'hello' }).me.av;
call({ k: OWNER, op: 'userSave', user: { uid: UID, name: 'Ramesh', sites: ['S2'], perms: { att: true }, payer: 'pool1', days: 7 } });
r = call({ k: MK, op: 'sync', epoch: EPOCH, full: true });
ok('access change bumps av', r.me.av !== av0);
ok('after moving to S2 he sees only S2 and loses his old entries', !!r.recs.find((x) => x.id === 'S2') && !r.recs.find((x) => x.id === 'S1') && !r.recs.find((x) => x.t === 'exp' || x.t === 'bill') && !r.recs.find((x) => x.id === 'L1'));
run('PULL_ROWS = 4');
let cp = {},
  n = 0,
  loops = 0,
  more = true;
while (more && loops++ < 50) {
  const pg = call({ k: OWNER, op: 'sync', epoch: EPOCH, since: cp });
  n += pg.recs.length;
  cp = pg.cp;
  more = pg.more;
}
ok('owner paged pull terminates and returns data', !more && loops > 3 && n >= ownerRecs.length);
run('PULL_ROWS = 3000');
r = call({ k: OWNER, op: 'sync', epoch: 'other', since: cp });
ok('different epoch forces a restart', r.reset === true && r.recs.length > 10);
const k2 = call({ k: OWNER, op: 'userKey', uid: UID });
ok('key regeneration invalidates the old key', k2.ok && call({ k: MK, op: 'hello' }).err === 'auth' && call({ k: k2.key, op: 'hello' }).ok);
ok('owner cannot be deleted', call({ k: OWNER, op: 'userDel', uid: 'owner' }).err === 'owner');
ok('deleted member loses access', call({ k: OWNER, op: 'userDel', uid: UID }).ok && call({ k: k2.key, op: 'hello' }).err === 'auth');
const ul = call({ k: OWNER, op: 'users' });
ok('his name stays known for his old entries', !ul.users.find((x) => x.uid === UID) && ul.names[UID] === 'Ramesh' && ul.names.owner === 'Owner');
ok('no key entry is left behind', [...env.props.keys()].filter((k) => k.startsWith('K_')).length === 1);
env.logs.length = 0;
run('resetOwnerKey()');
const nk = /sh_[0-9a-f]{40}/.exec(env.logs.join('\n'))[0];
ok('owner key reset works', call({ k: OWNER, op: 'hello' }).err === 'auth' && call({ k: nk, op: 'hello' }).ok);
env.logs.length = 0;
run('menuResetKey()');
const nk2 = /sh_[0-9a-f]{40}/.exec(env.alerts.join('\n'))[0];
ok('from the Sheet menu the key is shown in a dialog and not logged', env.logs.length === 0 && call({ k: nk, op: 'hello' }).err === 'auth' && call({ k: nk2, op: 'hello' }).ok);
run('menuMirror(); menuSetup(); onOpen();');
ok('menu actions run', env.alerts.length >= 4 && !env.stats.locked);

console.log('\n' + pass + ' checks passed');
