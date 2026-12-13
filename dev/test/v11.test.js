// v1.1 backend rules: supervisor cash pool, advance confirmation, cash count, material details,
// verified entries, closed periods, entry history, readable Material tab. Run: node test/v11.test.js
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
const uNow = () => (T = Math.max(T + 1, Date.now() + 1)); // an owner change made now, after the member's

run('setup()');
const OWNER = /sh_[0-9a-f]{40}/.exec(env.logs.join('\n'))[0];
const EPOCH = call({ k: OWNER, op: 'hello' }).epoch;
let ocp = {};
const own = (recs) => {
  const r = call({ k: OWNER, op: 'sync', epoch: EPOCH, since: ocp, recs });
  ocp = r.cp;
  return r;
};
const stored = (id) => {
  const r = call({ k: OWNER, op: 'sync', epoch: EPOCH, since: {} });
  return r.recs.find((x) => x.id === id);
};

// ---- the world
let r = own([
  { id: 'S1', t: 'site', n: 'Sankhari 66kV', code: 'SNK', col: 0, st: 'active', u: u() },
  { id: 'S2', t: 'site', n: 'Khoraj 220kV', code: 'KHJ', col: 3, st: 'active', u: u() },
  { id: 'darvin', t: 'payer', n: 'Darvin', o: 1, u: u() },
  { id: 'ankur', t: 'payer', n: 'Ankur', o: 2, u: u() },
  { id: 'pool1', t: 'payer', n: 'Ramesh site cash', o: 3, u: u() },
  { id: 'L1', t: 'lab', n: 'Vinod', k: 'L', s: 'S1', act: true, rates: [{ f: '2000-01-01', r: 650 }], u: u() },
  { id: 'V1', t: 'party', n: 'Steel Traders', k: 'vendor', u: u() },
  { id: 'X0', t: 'xfer', d: daysAgo(100), a: 5000, p: 'darvin', m: 'cash', p2: 'pool1', m2: 'cash', n: 'old advance', u: u() },
  { id: 'O2', t: 'exp', s: 'S1', d: daysAgo(90), a: 1000, p: 'pool1', m: 'cash', n: 'old exp from his cash', u: u() },
  { id: 'X1', t: 'xfer', d: today, a: 10000, p: 'darvin', m: 'cash', p2: 'pool1', m2: 'cash', n: 'advance', u: u() },
  { id: 'O1', t: 'exp', s: 'S1', d: today, a: 300, p: 'pool1', m: 'cash', c: 'food', n: 'owner noted', u: u() },
  { id: 'O3', t: 'exp', s: 'S2', d: today, a: 450, p: 'pool1', m: 'cash', n: 'at the other site', u: u() },
  { id: 'O4', t: 'exp', s: 'S1', d: today, a: 99999, p: 'darvin', m: 'cash', n: 'owner own cash', u: u() },
  { id: 'X9', t: 'xfer', d: today, a: 77777, p: 'darvin', m: 'cash', p2: 'ankur', m2: 'bank', u: u() },
  { id: 'X8', t: 'xfer', d: today, a: 1500, p: 'pool1', m: 'cash', p2: 'darvin', m2: 'cash', n: 'returned', u: u() }
]);
ok('owner world accepted', r.res.rej.length === 0, r.res.rej);

const cu = call({ k: OWNER, op: 'userSave', user: { name: 'Ramesh', sites: ['S1'], perms: { exp: true, mat: true, att: true }, payer: 'pool1', days: 7 } });
const MK = cu.key,
  UID = cu.user.uid;
const mid = (k, s) => UID + '-' + k + s;
let mcp = null;
const mem = (recs, full) => {
  const req = { k: MK, op: 'sync', epoch: EPOCH, recs: recs || [] };
  if (full || !mcp) req.full = true;
  else req.since = mcp;
  const x = call(req);
  if (x.cp) mcp = x.cp;
  return x;
};

// ---- 1. his cash pool
r = mem(null, true);
const got = (id) => r.recs.find((x) => x.id === id);
ok('member sees the advance into his pool, amounts only', !!got('X1') && got('X1').a === 10000 && got('X1').by === undefined && got('X1').w === undefined && got('X1').s === undefined);
ok('member sees what the owner noted as paid from his cash (his site keeps its id)', !!got('O1') && got('O1').s === 'S1' && got('O1').a === 300);
ok('…also at a site that is not his, without the site', !!got('O3') && got('O3').s === undefined && got('O3').n === 'at the other site');
ok('cash he returned is visible', !!got('X8') && got('X8').p === 'pool1');
ok('nothing of other pools', !got('O4') && !got('X9') && !/Khoraj|[:,[](?:99999|77777)[,\]}]/.test(JSON.stringify(r.recs)));
ok('old entries are not sent one by one', !got('O2'));
ok('…except an advance into his pool he never confirmed: it stays, so he can still confirm it', !!got('X0') && got('X0').ak === undefined && got('X0').p2 === 'pool1');
const pb = got('pb_' + UID);
ok('…they arrive as one opening figure of his pool', !!pb && pb.t === 'pbal' && pb.p === 'pool1' && pb.pb.cash === 4000 && pb.pb.bank === 0 && pb.d === daysAgo(62), pb);
const POOL = { cash: 0, bank: 0, upi: 0 };
const bal = () => {
  const b = Object.assign({}, pb.pb);
  for (const x of r.recs) {
    if (x.x || x.d < pb.d) continue;
    if (x.t === 'xfer') {
      if (x.p === 'pool1') b[x.m || 'cash'] -= x.a;
      if (x.p2 === 'pool1') b[x.m2 || 'cash'] += x.a;
    } else if (x.p === 'pool1' && { exp: 1, upad: 1, pay: 1, settle: 1 }[x.t]) b[x.m || 'cash'] -= x.a;
  }
  return b;
};
ok('his cash in hand adds up: 4000 + 10000 − 300 − 450 − 1500', bal().cash === 11750, bal());
void POOL;

// ---- 2. "I received this advance"
const X1 = got('X1');
let res = mem([Object.assign({}, X1, { a: 1, p2: 'pool1', n: 'tampered', bu: X1.u, u: Date.now() })]).res;
ok('advance confirmed', res.acc[0] === 'X1' && res.rej.length === 0, res);
let s1 = stored('X1');
ok('only the confirmation is stored: amount, note and author unchanged', s1.ak > 0 && s1.a === 10000 && s1.n === 'advance' && s1.by === 'owner' && s1.w === UID, s1);
const rows0 = env.sheet('_tx').getLastRow();
res = mem([Object.assign({}, X1, { bu: s1.u, u: Date.now() })]).res;
ok('confirming again adds no row and hands back the stored version', res.acc[0] === 'X1' && env.sheet('_tx').getLastRow() === rows0 && res.fix && res.fix[0].ak === s1.ak, res);
res = mem([{ id: 'X9', t: 'xfer', u: Date.now() }, { id: 'X8', t: 'xfer', bu: got('X8').u, u: Date.now() }, { id: 'ZZ', t: 'xfer', u: Date.now() }]).res;
ok('no confirming of transfers into other pools, out of his pool, or unknown ones', res.acc.length === 0 && res.rej.length === 3 && res.rej.every((x) => x.why === 'not_allowed'), res);
own([{ id: 'X2', t: 'xfer', d: today, a: 2000, p: 'darvin', m: 'cash', p2: 'pool1', m2: 'cash', u: u() }]);
r = mem();
const X2seen = r.recs.find((x) => x.id === 'X2');
ok('a new advance reaches his phone with the next sync', !!X2seen && X2seen.a === 2000);
own([Object.assign({}, stored('X2'), { a: 2500, u: uNow() })]); // owner corrects the amount meanwhile
res = mem([Object.assign({}, X2seen, { bu: X2seen.u, u: Date.now() })]).res;
ok('confirming an amount he has not seen is refused and the current one handed back', res.rej[0] && res.rej[0].why === 'changed' && res.rej[0].cur.a === 2500 && !stored('X2').ak, res);
res = mem([Object.assign({}, res.rej[0].cur, { bu: res.rej[0].cur.u, u: Date.now() })]).res;
ok('…then confirming the amount he sees works', res.acc[0] === 'X2' && stored('X2').ak > 0 && stored('X2').a === 2500);

// ---- 3. cash count
res = mem([
  { id: mid('t', 'cnt0001'), t: 'cnt', s: 'S1', d: today, a: 11000, p: 'darvin', m: 'upi', n: 'ગણ્યા', u: Date.now() },
  { id: mid('t', 'cnt0002'), t: 'cnt', s: 'S1', d: today, a: 0, u: Date.now() },
  { id: mid('t', 'cnt0003'), t: 'cnt', s: 'S2', d: today, a: 5, u: Date.now() },
  { id: mid('t', 'cnt0004'), t: 'cnt', s: 'S1', d: today, a: -5, u: Date.now() }
]).res;
ok('cash counts accepted (zero too), other site / negative refused', res.acc.length === 2 && res.rej.find((x) => x.id === mid('t', 'cnt0003')).why === 'site' && res.rej.find((x) => x.id === mid('t', 'cnt0004')).why === 'amount', res);
s1 = stored(mid('t', 'cnt0001'));
ok('a count is always of his own pool, in cash', s1.p === 'pool1' && s1.m === 'cash' && s1.a === 11000);
const cu2 = call({ k: OWNER, op: 'userSave', user: { name: 'Hajri only', sites: ['S1'], perms: { att: true }, days: 7 } });
const r2 = call({ k: cu2.key, op: 'sync', epoch: EPOCH, full: true, recs: [{ id: cu2.user.uid + '-tcnt0009', t: 'cnt', s: 'S1', d: today, a: 1, u: Date.now() }] });
ok('a user without cash work: no count, no pool, no opening figure', r2.res.rej[0].why === 'not_allowed' && !r2.recs.some((x) => x.t === 'xfer' || x.t === 'pbal' || x.t === 'exp'), r2.res);

// ---- 4. material receipt details
const big = 'x'.repeat(300);
res = mem([
  {
    id: mid('t', 'mat0001'),
    t: 'bill',
    s: 'S1',
    d: today,
    a: 0,
    it: 'stl',
    q: 120,
    qu: 'નંગ',
    br: { 12: 100, 16: 20, 99: 5, 8: -3, 10: 'abc' },
    wg: 25000,
    wt: 23560,
    wn: 1440,
    veh: 'GJ02AB1234',
    ch: '0045',
    roy: '',
    gr: 'Fe500D Kamdhenu',
    ok: 1,
    rm: 'ઓછો',
    drv: big,
    zz: 'junk',
    pt: 'V1',
    n: '1-2',
    u: Date.now()
  },
  { id: mid('t', 'mat0002'), t: 'bill', s: 'S1', d: today, it: 'stl', br: { 8: 50 }, u: Date.now() },
  { id: mid('t', 'mat0003'), t: 'bill', s: 'S1', d: today, it: 'snd', veh: 'GJ 02 X 9', u: Date.now() },
  { id: mid('t', 'mat0004'), t: 'bill', s: 'S1', d: today, it: 'snd', q2: 3, qu2: 'brass', roy: 'R-77', ok: 'yes', wg: -5, u: Date.now() }
]).res;
ok('receipts with a quantity, bars or weight accepted; one with no quantity refused', res.acc.length === 3 && res.rej.length === 1 && res.rej[0].id === mid('t', 'mat0003') && res.rej[0].why === 'amount', res);
s1 = stored(mid('t', 'mat0001'));
ok('material details stored, cleaned', s1.it === 'stl' && s1.veh === 'GJ02AB1234' && s1.ch === '0045' && s1.gr === 'Fe500D Kamdhenu' && s1.ok === 1 && s1.rm === 'ઓછો' && s1.wg === 25000 && s1.wn === 1440 && s1.pt === 'V1', s1);
ok('bars: only real diameters and counts', JSON.stringify(s1.br) === JSON.stringify({ 12: 100, 16: 20 }), s1.br);
ok('unknown fields dropped, long text cut, empty royalty not stored', s1.zz === undefined && s1.drv.length === 40 && s1.roy === undefined);
s1 = stored(mid('t', 'mat0004'));
ok('bad values dropped (ok must be 1/0, weights positive)', s1.ok === undefined && s1.wg === undefined && s1.q2 === 3 && s1.qu2 === 'brass' && s1.roy === 'R-77', s1);
r = mem(null, true);
ok('his receipts come back to him with every detail', r.recs.find((x) => x.id === mid('t', 'mat0001')).veh === 'GJ02AB1234' && r.recs.find((x) => x.id === mid('t', 'mat0001')).br[12] === 100);

// ---- 5. entries the owner verified
res = mem([{ id: mid('t', 'exp0001'), t: 'exp', s: 'S1', d: today, a: 250, c: 'food', u: Date.now() }]).res;
ok('member expense accepted', res.acc.length === 1);
const e1 = stored(mid('t', 'exp0001'));
own([Object.assign({}, e1, { vf: Date.now(), u: uNow() })]);
r = mem();
const e1m = r.recs.find((x) => x.id === mid('t', 'exp0001'));
ok('he sees that it was verified', e1m && e1m.vf > 0);
res = mem([Object.assign({}, e1m, { a: 260, bu: e1m.u, u: Date.now() })]).res;
ok('a verified entry cannot be changed by him', res.rej[0] && res.rej[0].why === 'verified' && stored(mid('t', 'exp0001')).a === 250, res);
res = mem([Object.assign({}, e1m, { x: true, bu: e1m.u, u: Date.now() })]).res;
ok('…nor deleted', res.rej[0] && res.rej[0].why === 'verified' && !stored(mid('t', 'exp0001')).x);
const e1old = Object.assign({}, e1m);
delete e1old.vf;
res = mem([Object.assign(e1old, { bu: e1.u, u: Date.now() })]).res;
ok('sending the same content again is fine (a repeat after a lost answer)', res.acc[0] === mid('t', 'exp0001') && res.fix && res.fix[0].vf > 0, res);

// ---- 6. closed period ("હિસાબ બંધ")
res = mem([
  { id: mid('t', 'exp0002'), t: 'exp', s: 'S1', d: daysAgo(2), a: 100, u: Date.now() },
  { id: 'L1_' + daysAgo(2), t: 'att', s: 'S1', d: daysAgo(2), l: 'L1', v: 1, u: Date.now() }
]).res;
ok('entries two days back accepted before the close', res.acc.length === 2, res);
own([Object.assign({}, stored('S1'), { lk: daysAgo(1), u: uNow() })]);
r = mem();
ok('he sees the closing date of his site', (r.recs.find((x) => x.id === 'S1') || {}).lk === daysAgo(1));
res = mem([
  { id: mid('t', 'exp0003'), t: 'exp', s: 'S1', d: daysAgo(1), a: 100, u: Date.now() },
  { id: mid('t', 'exp0004'), t: 'exp', s: 'S1', d: today, a: 100, u: Date.now() },
  { id: mid('t', 'exp0002'), t: 'exp', s: 'S1', d: today, a: 100, u: Date.now() },
  { id: 'L1_' + daysAgo(1), t: 'att', s: 'S1', d: daysAgo(1), l: 'L1', v: 1, u: Date.now() },
  { id: 'L1_' + daysAgo(2), t: 'att', s: 'S1', d: daysAgo(2), l: 'L1', v: 0.5, u: Date.now() },
  { id: 'L1_' + today, t: 'att', s: 'S1', d: today, l: 'L1', v: 1, u: Date.now() }
]).res;
const why = (id) => (res.rej.find((x) => x.id === id) || {}).why;
ok('closed days: no new entry, no moving an old one out, no attendance', why(mid('t', 'exp0003')) === 'locked' && why(mid('t', 'exp0002')) === 'locked' && why('L1_' + daysAgo(1)) === 'locked' && why('L1_' + daysAgo(2)) === 'locked', res);
ok('open days still work', res.acc.includes(mid('t', 'exp0004')) && res.acc.includes('L1_' + today));
ok('the owner is not bound by it', own([{ id: 'O9', t: 'exp', s: 'S1', d: daysAgo(3), a: 5, p: 'darvin', m: 'cash', u: uNow() }]).res.acc[0] === 'O9');

// ---- 7. history of an entry
const h = call({ k: OWNER, op: 'hist', id: mid('t', 'exp0001'), t: 'exp' });
ok('history lists every stored version, oldest first, with who sent it', h.ok && h.list.length === 2 && h.list[0].by === 'Ramesh' && !h.list[0].r.vf && h.list[1].r.vf > 0 && h.list[0].at > 0, h);
ok('history of attendance and masters too', call({ k: OWNER, op: 'hist', id: 'S1', t: 'site' }).list.length === 2 && call({ k: OWNER, op: 'hist', id: 'L1_' + daysAgo(2), t: 'att' }).list.length === 1);
ok('history: bad requests and members refused', call({ k: OWNER, op: 'hist', id: 'x', t: 'zzz' }).err === 'bad_request' && call({ k: MK, op: 'hist', id: mid('t', 'exp0001'), t: 'exp' }).err === 'forbidden');

// ---- 8. readable tabs
ok('mirror runs', call({ k: OWNER, op: 'mirror' }).done === true);
const mat = env.sheet('Material').rows.slice(1);
const m1 = mat.find((x) => x[0] === mid('t', 'mat0001'));
ok('Material tab: one row per receipt with every detail', mat.length === 3 && m1[3] === 'સળિયા (TMT)' && m1[4] === 'Steel Traders' && m1[9] === 'GJ02AB1234' && m1[15] === '12:100 16:20' && m1[16] === 1444.8 && m1[18] === 'હા' && m1[22] === 'Ramesh', m1);
ok('challan "0045" and note "1-2" stay text, not 45 / a date', m1[10] === '0045' && m1[20] === '1-2', [m1[10], m1[20]]);
const tx = env.sheet('Transactions').rows.slice(1);
ok('Transactions tab: status of verified / confirmed entries', tx.find((x) => x[0] === mid('t', 'exp0001'))[22] === '✔ ચકાસ્યું' && tx.find((x) => x[0] === 'X1')[22] === 'મળ્યા ✔', tx.find((x) => x[0] === 'X1'));
ok('cash count listed with its name and no effect sign', tx.find((x) => x[0] === mid('t', 'cnt0001'))[3] === 'રોકડ ગણતરી' && tx.find((x) => x[0] === mid('t', 'cnt0001'))[5] === 0);
ok('Sites tab shows the closing date', env.sheet('Sites').rows.slice(1).find((x) => x[0] === 'S1')[5] === daysAgo(1));
ok('mirror idempotent', call({ k: OWNER, op: 'mirror' }).done === true && env.sheet('Material').rows.slice(1).length === 3);

// ---- 9. delta pulls keep his pool up to date; another member never sees it
own([{ id: 'X3', t: 'xfer', d: today, a: 700, p: 'darvin', m: 'cash', p2: 'pool1', m2: 'upi', u: uNow() }]);
r = mem();
ok('delta brings a new advance (to his UPI)', (r.recs.find((x) => x.id === 'X3') || {}).m2 === 'upi');
const cu3 = call({ k: OWNER, op: 'userSave', user: { name: 'Other', sites: ['S1'], perms: { exp: true }, payer: 'darvin2', days: 7 } });
const r3 = call({ k: cu3.key, op: 'sync', epoch: EPOCH, full: true });
ok('another supervisor sees neither Ramesh entries nor his pool', !r3.recs.some((x) => x.p === 'pool1' || String(x.id).indexOf(UID) === 0) && !!r3.recs.find((x) => x.t === 'pbal' && x.p === 'darvin2' && x.pb.cash === 0), r3.recs.map((x) => x.id));
ok('locks released only after flush', env.stats.flushedBeforeRelease && !env.stats.locked);

console.log('\n' + pass + ' v1.1 checks passed');
