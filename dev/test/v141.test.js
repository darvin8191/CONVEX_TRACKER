// v1.4.1 backend: a "રિપોર્ટ" user gets the figures of his sites, but a cash count only of his own pool — the owner's
// count of his own cash in hand is not a site figure (it used to reach every report reader of the site).
// Run: node test/v141.test.js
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
const EPOCH = call({ k: OWNER, op: 'hello' }).epoch;
const verGE_ = (v) => {
  const a = String(v).split('.').map(Number);
  return a[0] > 1 || (a[0] === 1 && (a[1] > 4 || (a[1] === 4 && a[2] >= 1)));
};
ok('the script says 1.4.1 or later', verGE_(call({ k: OWNER, op: 'hello' }).v));
const sync = (recs) => call({ k: OWNER, op: 'sync', epoch: EPOCH, since: {}, recs: recs || [] });

let r = sync([
  { id: 'settings', t: 'set', div: 2.5, cats: [], hpd: 8, u: u() },
  { id: 'S1', t: 'site', n: 'Site 1', code: 'S1', st: 'active', u: u() },
  { id: 'darvin', t: 'payer', n: 'Darvin', o: 1, u: u() },
  { id: 'poolR', t: 'payer', n: 'Reader', o: 2, u: u() },
  { id: 'EXP1', t: 'exp', s: 'S1', d: today, a: 1200, p: 'darvin', m: 'cash', c: 'food', u: u() },
  { id: 'INC1', t: 'inc', s: 'S1', d: today, a: 50000, p: 'darvin', m: 'bank', u: u() },
  // the owner counts his own cash, on a day the site was open on his phone (so the count names the site)
  { id: 'CNT_OWN', t: 'cnt', s: 'S1', d: today, a: 151426.24, p: 'darvin', m: 'cash', u: u() },
  // and he counts the cash of the reader's own pool (a supervisor who also reads reports)
  { id: 'CNT_R', t: 'cnt', s: 'S1', d: today, a: 2300, p: 'poolR', m: 'cash', u: u() },
]);
ok('owner world accepted', r.res.rej.length === 0, r.res.rej);

// a user with only "રિપોર્ટ" on Site 1, with his own pool
const RV = call({ k: OWNER, op: 'userSave', user: { name: 'Reader', sites: ['S1'], perms: { rep: 1 }, payer: 'poolR', days: 7 } });
const got = call({ k: RV.key, op: 'sync', epoch: EPOCH, full: true, recs: [] });
const ids = new Set((got.recs || []).map((x) => x.id));
ok('he gets the site\'s expense and income (the report\'s figures)', ids.has('EXP1') && ids.has('INC1'), [...ids]);
ok('he does not get the owner\'s count of his own cash in hand', !ids.has('CNT_OWN'), [...ids]);
ok('…nor its amount anywhere in the answer', !JSON.stringify(got).includes('151426'));
ok('a count of his own pool still reaches him', ids.has('CNT_R'), [...ids]);

// a user with "રિપોર્ટ" and no pool of his own: no count at all
const RV2 = call({ k: OWNER, op: 'userSave', user: { name: 'Reader 2', sites: ['S1'], perms: { rep: 1 }, payer: '', days: 7 } });
const got2 = call({ k: RV2.key, op: 'sync', epoch: EPOCH, full: true, recs: [] });
ok('a report reader with no pool of his own gets no count at all', RV2.ok !== false && !(got2.recs || []).some((x) => x.t === 'cnt'), { ok: RV2.ok, n: (got2.recs || []).length });

// the owner still has both
const mine = new Set(sync([]).recs.map((x) => x.id));
ok('the owner keeps both counts', mine.has('CNT_OWN') && mine.has('CNT_R'));

console.log('\n' + pass + ' v1.4.1 backend checks passed');
