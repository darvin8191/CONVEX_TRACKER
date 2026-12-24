// v1.6.3 backend: how overtime counts. The owner's rule reaches a supervisor's phone; what comes from it is counted by that rule here,
// whatever the phone knows; an entry keeps the way it holds; the Attendance tab shows the hours worked and the way.
// Run: node test/v163.test.js      (OLD_GS=<Code.gs of 1.6.0>: also the change from that version and back to it)
const assert = require('assert');
const fs = require('fs');
const { makeEnv, loadCode } = require('./gas-mock');

const env = makeEnv();
const { call, run } = env;
let pass = 0;
const ok = (name, cond, extra) => {
  assert.ok(cond, name + (extra !== undefined ? ' — ' + JSON.stringify(extra).slice(0, 700) : ''));
  pass++;
  console.log('  ok  ' + name);
};
const day = (n) => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date(Date.now() + n * 86400000));
const T0 = day(0);
let T = Date.now() - 900000;
const u = () => ++T;
run('setup()');
const OWNER = /sh_[0-9a-f]{40}/.exec(env.logs.join('\n'))[0];
const EP = call({ k: OWNER, op: 'hello' }).epoch;
ok('the script says 1.6.3', call({ k: OWNER, op: 'hello' }).v === '1.6.3');
const push = (k, recs) => {
  const j = call({ k, op: 'sync', epoch: EP, since: {}, recs });
  assert.ok(j.ok, JSON.stringify(j));
  return j;
};
const own = (recs) => push(OWNER, recs);
const F = '2000-01-01';
own([
  { id: 'S1', t: 'site', n: 'Site', code: 'S1', u: u() },
  { id: 'settings', t: 'set', div: 2.5, hpd: 8, cats: [], u: u() },
  { id: 'GN', t: 'gang', n: 'Names', wk: 'sent', s: 'S1', md: 'names', pm: 'gang', act: true, bsl: [{ f: F, b: 'att' }], u: u() },
  { id: 'GH', t: 'gang', n: 'Heads', wk: 'bhar', s: 'S1', md: 'count', pm: 'gang', act: true, bsl: [{ f: F, b: 'att' }], sk: [{ k: 'kar', l: 'કારીગર', rates: [{ f: F, r: 900 }] }, { k: 'maj', l: 'મજૂર', rates: [{ f: F, r: 500 }] }], u: u() },
  { id: 'LA', t: 'lab', n: 'Anil', k: 'L', s: 'S1', g: 'GN', act: true, rates: [{ f: F, r: 800 }], u: u() },
  { id: 'LC', t: 'lab', n: 'Chagan', k: 'L', s: 'S1', act: true, rates: [{ f: F, r: 700 }], u: u() },
]);
const SUP = call({ k: OWNER, op: 'userSave', user: { name: 'Sup', sites: ['S1'], perms: { att: true }, payer: '', days: 0 } }).key;
const stored = (id) => own([]).recs.find((x) => x.id === id);
const seen = (id) => push(SUP, []).recs.find((x) => x.id === id);
const rule = (id, key, w) => {
  const r = Object.assign({}, stored(id), { u: u() });
  if (w) r[key] = w;
  else delete r[key];
  own([r]);
};
const att = (l, d, v, more) => Object.assign({ id: l + '_' + d, t: 'att', l, s: 'S1', d, v, u: u() }, more || {});
const heads = (d, c, more) => Object.assign({ id: 'GH_' + d, t: 'att', g: 'GH', s: 'S1', d, c, u: u() }, more || {});
const sup = (r) => {
  const was = stored(r.id);
  const j = push(SUP, [was ? Object.assign({ bu: was.u }, r) : r]); // his phone had seen what is stored
  assert.ok(j.res.acc.includes(r.id), JSON.stringify(j.res));
  return stored(r.id);
};
const ot = (r) => JSON.stringify([r.oh, r.om]);
const mirror = () => {
  let mr;
  do mr = call({ k: OWNER, op: 'mirror' });
  while (mr.ok && !mr.done);
};
const row = (id) => env.sheet('Attendance').rows.slice(1).find((x) => x[0] === id);

// ---- no rule: everything as before
let r = sup(att('LA', day(-9), 1, { oh: 4 }));
ok('no rule: 4 hours stay 4, no note', ot(r) === '[4,null]', r);
r = sup(att('LA', day(-9), 1, { oh: 8, om: { h: 4, x: 2, o: 8 } }));
ok('no rule: a way sent by a phone is not taken: the entry stays single, its 4 hours', ot(r) === '[4,null]', r);
r = sup(heads(day(-9), { kar: 2, maj: 5 }, { oh: { kar: 6 } }));
ok('no rule: heads as before', ot(r) === '[{"kar":6},null]', r);
ok('a supervisor sees neither rates nor a rule that is not there', !JSON.stringify(push(SUP, []).recs).match(/"rates":\[\{"f":"[^"]+","r":[1-9]/) && seen('GN').otw === undefined);

// ---- the owner's rule reaches his phone
rule('GN', 'otw', { x: 2, t: 5 });
rule('GH', 'otw', { x: 1.5, t: 5 });
rule('settings', 'otl', { f: 1, t: 5 });
rule('settings', 'otw', { x: 3, t: 5 });
ok('the rules are on his phone', seen('GN').otw.x === 2 && seen('GH').otw.x === 1.5 && seen('settings').otl.f === 1 && seen('settings').otw.x === 3);
ok('…and still no figure of money', !JSON.stringify([seen('GN'), seen('GH'), seen('settings')]).match(/"r":[1-9]|"div"/), [seen('GH'), seen('settings')]);

// ---- new overtime takes the rule, whatever his phone sends
r = sup(att('LA', day(-8), 1, { oh: 4 }));
ok('hours alone (an older app): counted double here', ot(r) === '[8,{"h":4,"x":2,"o":8}]', r);
r = sup(att('LA', day(-7), 1, { oh: 6, om: { h: 3, x: 2, o: 6 } }));
ok('a phone that knows the rule: the same, once', ot(r) === '[6,{"h":3,"x":2,"o":6}]', r);
r = sup(att('LA', day(-6), 1, { oh: 9, om: { h: 3, x: 3, o: 9 } }));
ok('a way that is not the owner’s: his hours, the owner’s way', ot(r) === '[6,{"h":3,"x":2,"o":6}]', r);
r = sup(att('LA', day(-5), 1, { oh: 7, om: { h: 3, x: 2, o: 6 } }));
ok('a note that does not fit is no note: 7 hours worked', ot(r) === '[14,{"h":7,"x":2,"o":14}]', r);
r = sup(att('LC', day(-8), 1, { oh: 5 }));
ok('a labourer in no gang: one hajri whatever the hours', ot(r) === '[8,{"h":5,"f":1,"o":8}]', r);
r = sup(heads(day(-8), { kar: 2, maj: 5 }, { oh: { kar: 6, maj: 10 } }));
ok('heads: each skill by the gang’s rule', ot(r) === '[{"kar":9,"maj":15},{"kar":{"h":6,"x":1.5,"o":9},"maj":{"h":10,"x":1.5,"o":15}}]', r);
ok('…his phone gets the note too', ot(seen('GH_' + day(-8))) === ot(r) && ot(seen('LA_' + day(-8))) === '[8,{"h":4,"x":2,"o":8}]');

// ---- an entry keeps its own way
r = sup(att('LA', day(-9), 0.5, { oh: 4 }));
ok('single from before the rule, ½ set now: still single, and said so', r.v === 0.5 && ot(r) === '[4,{"h":4,"x":1,"o":4}]', r);
r = sup(att('LA', day(-9), 0.5, { oh: 6 }));
ok('…its hours changed: still single', ot(r) === '[6,{"h":6,"x":1,"o":6}]', r);
own([Object.assign({}, stored('LA_' + day(-8)), { oh: 10, om: { h: 4, x: 2.5, o: 10 }, u: u() })]);
r = sup(att('LA', day(-8), 0.5, { oh: 10 }));
ok('the owner made it ×2.5; ½ from an older phone: hours and note stay', r.v === 0.5 && ot(r) === '[10,{"h":4,"x":2.5,"o":10}]', r);
r = sup(att('LA', day(-8), 0.5, { oh: 12.5, om: { h: 5, x: 2.5, o: 12.5 } }));
ok('…5 hours now, on a phone that knows its way', ot(r) === '[12.5,{"h":5,"x":2.5,"o":12.5}]', r);
own([Object.assign({}, stored('LA_' + day(-8)), { oh: 30, om: { h: 12, x: 2.5, o: 30 }, u: u() })]);
r = sup(att('LA', day(-8), 1, { oh: 30, om: { h: 12, x: 2.5, o: 30 } }));
ok('12 hours × 2.5 = 30: not cut at 24', ot(r) === '[30,{"h":12,"x":2.5,"o":30}]', r);
r = sup(att('LA', day(-8), 1));
ok('overtime taken out by him: gone, note and all', ot(r) === '[null,null]', r);
r = sup(att('LA', day(-8), 1, { oh: 2 }));
ok('…and new overtime on that day takes the rule', ot(r) === '[4,{"h":2,"x":2,"o":4}]', r);
r = sup(att('LA', day(-8), 1, { oh: 4, om: { h: 2, x: 2, o: 4 }, x: true }));
r = sup(att('LA', day(-8), 1, { oh: 3 }));
ok('a day taken out and filled again: new overtime, by the rule', ot(r) === '[6,{"h":3,"x":2,"o":6}]', r);
for (const [oh, om] of [[25, null], [-1, null], ['x', null], [1e9, { h: 1e9, x: 1, o: 1e9 }], [60, { h: 30, x: 2, o: 60 }], [null, { h: 4, x: 2, o: 8 }]]) {
  r = sup(att('LA', day(-4), 1, { oh, om }));
  ok('hours that cannot be: ' + JSON.stringify([oh, om]) + ' → none', ot(r) === '[null,null]', r);
}
r = sup(heads(day(-7), { kar: 2 }, { oh: { kar: 6, toolongskillname: 4, 'A B': 3 }, om: { kar: 'x', maj: { h: 1, x: 2, o: 2 } } }));
ok('heads: strange keys and notes are left out', ot(r) === '[{"kar":9},{"kar":{"h":6,"x":1.5,"o":9}}]', r);
rule('GH', 'otw', { f: 1, t: 6 });
r = sup(heads(day(-6), { kar: 2 }, { oh: { kar: 6 } }));
ok('heads never take "one hajri whatever the hours"', ot(r) === '[{"kar":6},null]', r);
rule('GH', 'otw', null);
r = sup(heads(day(-5), { kar: 2 }, { oh: { kar: 6 } }));
ok('…no rule of its own: the settings’ (×3)', ot(r) === '[{"kar":18},{"kar":{"h":6,"x":3,"o":18}}]', r);
rule('GN', 'otw', { x: 1, t: 7 });
r = sup(att('LA', day(-3), 1, { oh: 4 }));
ok('the gang’s own rule "single" stands against ×3 of the settings', ot(r) === '[4,null]', r);

// ---- the owner's records are kept as they come
own([att('LA', day(-2), 1, { oh: 8, om: { h: 4, x: 2, o: 8 } })]);
ok('the owner’s record is kept whole', ot(stored('LA_' + day(-2))) === '[8,{"h":4,"x":2,"o":8}]');

// ---- the readable tab: head = id, date, site, gang, labourer, hajri, OT hours, how, total, wage
mirror();
let x = row('LA_' + day(-2));
ok('tab: 4 hours worked, double, 2 hajri, 1600', x[5] === 1 && x[6] === 4 && x[7] === 'OT 4 ક. ડબલ = 1 હાજરી' && x[8] === 2 && x[9] === 1600, x);
x = row('LC_' + day(-8));
ok('tab: 5 hours, one hajri whatever the hours, 1400', x[6] === 5 && x[7] === 'OT 5 ક. આખી હાજરી = 1 હાજરી' && x[8] === 2 && x[9] === 1400, x);
x = row('LA_' + day(-3));
ok('tab: single reads as it always did', x[6] === 4 && x[7] === '' && x[8] === 1.5 && x[9] === 1200, x);
x = row('GH_' + day(-8));
ok('tab: heads', x[6] === 16 && x[7] === 'કારીગર 2 + OT 6 ક. દોઢી · મજૂર 5 + OT 10 ક. દોઢી' && x[8] === 10 && x[9] === 1800 + 2500 + (9 / 8) * 900 + (15 / 8) * 500, x);

// ---- from the version that is live, and back
if (process.env.OLD_GS) {
  const old = fs.readFileSync(process.env.OLD_GS, 'utf8');
  const vm = require('vm');
  const total = () => env.sheet('Attendance').rows.slice(1).filter((z) => z && z[0]).map((z) => [z[0], z[8], z[9]]).sort((p, q) => (p[0] < q[0] ? -1 : 1));
  const t1 = JSON.stringify(total());
  const logs = JSON.stringify(['_m', '_tx', '_att'].map((n) => env.sheet(n).rows));
  vm.runInContext(old, env.ctx, { filename: 'old.gs' });
  ok('the older script again: ' + call({ k: OWNER, op: 'hello' }).v, call({ k: OWNER, op: 'hello' }).v === '1.6.0');
  mirror();
  ok('it works out the same hajri and wage of every line', JSON.stringify(total()) === t1, [total().length]);
  ok('…and shows the hours that count', row('LA_' + day(-2))[6] === 8);
  r = sup(att('LA', day(-1), 1, { oh: 4 }));
  ok('…a supervisor’s overtime comes single there', ot(r) === '[4,null]', r);
  vm.runInContext(loadCode(), env.ctx, { filename: 'Code.gs' });
  ok('the new one once more', call({ k: OWNER, op: 'hello' }).v === '1.6.3');
  mirror();
  ok('the tab is written its way again', row('LA_' + day(-2))[6] === 4 && row('LA_' + day(-2))[7] === 'OT 4 ક. ડબલ = 1 હાજરી');
  ok('no log line was touched by either', JSON.stringify(['_m', '_tx', '_att'].map((n) => env.sheet(n).rows)).startsWith(logs.slice(0, logs.length - 400).slice(0, 2000)) && env.sheet('_att').rows.length >= JSON.parse(logs)[2].length);
}
console.log('\nv163: ' + pass + ' checks passed');
