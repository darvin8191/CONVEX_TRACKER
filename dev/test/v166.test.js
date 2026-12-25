// v1.6.6: a machine's hours by the clock (src/js/15f-hours.js), without a browser. Every figure is worked out here again from the
// minutes; the note is written and read back for thousands of days made at random.
// Run: node test/v166.test.js
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');

let pass = 0;
const ok = (name, cond, extra) => {
  assert.ok(cond, name + (extra !== undefined ? ' — ' + JSON.stringify(extra).slice(0, 700) : ''));
  pass++;
  console.log('  ok  ' + name);
};
const REC = new Map();
const nf = new Intl.NumberFormat('en-IN', { maximumFractionDigits: 2 });
const ctx = vm.createContext({
  console,
  num: (n) => nf.format(Number(n) || 0),
  evalAmt: (x) => {
    const t = String(x == null ? '' : x).replace(/[₹,\s]/g, '');
    return t === '' ? 0 : /^[\d.+\-*/()]+$/.test(t) ? Number(new Function('return (' + t + ')')()) : NaN;
  },
  S: { rec: REC },
  esc: (x) => String(x),
  nameOf: (id) => (REC.get(id) || {}).n || '',
  fmtD: (d) => d,
  isMember: () => false,
  MEMBER_TL: { bill: 'માલ આવ્યો', exp: 'ખર્ચ' },
  commaHint: () => '',
  steelBars: () => 0,
  todayISO: () => '2026-12-22',
  Date,
});
vm.runInContext(fs.readFileSync(path.join(__dirname, '..', 'src', 'js', '15f-hours.js'), 'utf8') + '\nthis.X = { hrRead, hrPhrase, hrJoin, hrTimes, hrTotal, hrHours, hrWords, hrClash, hrOdd, hrT, hrMin, hrVal, hoursOf, hourOpen, hourClose, hourNote, hourH, hourAmt, hourPut, hourErr, hourLast, hourLastRate, hourNames, hourDup, isHourForm, hourOpenRow, hourOpenText, memberTL };', ctx);
const X = ctx.X;

let seed = 166;
const rnd = () => ((seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648);
const int = (a, b) => a + Math.floor(rnd() * (b - a + 1));
const pick = (a) => a[int(0, a.length - 1)];
/** A day of a machine: one to four times that do not touch each other, by the step of `st` minutes. */
const day = (st) => {
  const n = int(1, 4),
    P = new Set();
  while (P.size < 2 * n) P.add(int(Math.ceil(300 / st), Math.floor(1435 / st)) * st);
  const p = [...P].sort((a, b) => a - b);
  return Array.from({ length: n }, (_, i) => [p[2 * i], p[2 * i + 1]]);
};
const two = (n) => String(n).padStart(2, '0');
const clock = (m) => two(Math.floor(m / 60)) + ':' + two(m % 60); // as a time box holds it
const say = (m) => (Math.floor(m / 60) % 12 || 12) + ':' + two(m % 60) + (m < 720 ? ' AM' : ' PM');
const WORDS = ['', 'JCB', 'હાઇડ્રા', 'JCB પાયા ખોદકામ', 'JCB, 2 ખાડા', 'રમેશભાઈનું JCB', 'JCB નં. 4521', 'poclain 210', 'મશીન 9 નંબરનો ખાડો', 'JCB · ડીઝલ આપણું', 'JCB (ભાડે)', 'લોડર = ભાડે'];

/* the note, written and read back */
let bad = [];
for (let i = 0; i < 30000 && bad.length < 5; i++) {
  const list = day(pick([1, 5, 15, 30])),
    all = list.reduce((t, [a, b]) => t + b - a, 0),
    br = rnd() < 0.3 && all > 40 ? int(1, Math.min(180, all - 10)) : 0,
    min = all - br,
    h = Math.round((min / 60) * 100) / 100,
    rate = rnd() < 0.5 ? pick([800, 900, 1100, 1200, 1250, 1450.5, 2500, 12500]) : 0,
    paid = rnd() < 0.5,
    w = pick(WORDS);
  const note = X.hrJoin(w, X.hrPhrase({ list, br, h, rate, paid }));
  const p = X.hrRead(note, paid);
  const calc = rate > 0 || paid;
  if (JSON.stringify(p.list) !== JSON.stringify(list) || p.br !== br || p.words !== w || (calc && Math.abs(p.h - h) > 0.0051) || p.rate !== rate) bad.push([note, p, w]);
  if (X.hrTotal(list, br) !== min || X.hrHours(min) !== h) bad.push(['sum', list, br]);
  // written with its AM and PM for each time, the note says the same
  const first = say(list[0][0]).replace(/ [AP]M$/, '');
  if (!note.includes(first)) bad.push(['first time', note, first]);
  for (const [, b] of list) if (!note.includes('–' + say(b))) bad.push(['end', note, say(b)]);
  const r = { t: paid ? 'exp' : 'bill', c: 'mach', n: note, q: paid ? undefined : h, qu: paid ? undefined : 'કલાક' };
  if (Math.abs(X.hoursOf(r) - h) > 0.0051) bad.push(['hoursOf', note, X.hoursOf(r), h]);
}
ok('30,000 days written into a note and read back: times, pause, hours, price and his own words', !bad.length, bad);

/* the form: opened, changed, closed */
bad = [];
for (let i = 0; i < 8000 && bad.length < 5; i++) {
  const list = day(5),
    paid = rnd() < 0.5,
    rate = rnd() < 0.6 ? pick([900, 1200, 1333]) : 0;
  const D = { t: paid ? 'exp' : 'bill', c: 'mach', n: pick(WORDS), q: '', qu: '', a: '' };
  if (!X.isHourForm(D)) bad.push(['no form', D]);
  X.hourOpen(D);
  if (D.hr.auto) D.hr.auto = '';
  D.hr.tm = list.map(([a, b]) => [clock(a), clock(b)]);
  D.rt = rate ? String(rate) : '';
  const min = list.reduce((t, [a, b]) => t + b - a, 0);
  if (X.hourErr(D)) bad.push(['err', X.hourErr(D), D.hr.tm]);
  if (rate && Math.abs(X.hourAmt(D) - Math.round((min / 60) * rate * 100) / 100) > 0.0051) bad.push(['amount', X.hourAmt(D), min, rate]);
  const n = X.hourNote(D);
  if (!paid) X.hourPut(D);
  if (!paid && (Number(D.q) !== Math.round((min / 60) * 100) / 100 || D.qu !== 'કલાક')) bad.push(['q', D.q, min]);
  // the entry opened again: the same boxes, and saved with nothing changed it stays letter for letter
  const E = { t: D.t, c: 'mach', n, q: D.q, qu: D.qu, a: '', ed: true };
  X.hourOpen(E);
  if (JSON.stringify(E.hr.tm) !== JSON.stringify(D.hr.tm) || X.hourNote(E) !== n || (rate && Number(E.rt) !== rate)) bad.push(['again', n, E]);
  // another kind of cost: the note is whole again
  X.hourClose(E);
  if (E.hr || E.n !== n) bad.push(['closed', n, E.n]);
}
ok('8,000 forms: hours, amount by the minute, opened again, turned into another kind', !bad.length, bad);

/* older notes stay as they are */
const OLD = ['JCB', '', 'JCB 8 કલાક', 'JCB 8 કલાક × ₹1,200', 'JCB · ભાવ ₹1,200', 'JCB, 4 kalak', 'jcb 4 કલાક, હાઇડ્રા 3 કલાક', 'JCB  8 કલાક  ખોદકામ', 'હાઇડ્રા 2 કલાક ₹1500', '9 થી 1 JCB', 'JCB 9-1', 'ડીઝલ 20 લિટર × ₹92', 'JCB 1,200 કલાક', 'JCB 9:00 થી 13:00', 'Hydra 3.5 કલાક · ચલણ 45', 'JCB 8 કલાકનું બિલ'];
bad = [];
for (const n of OLD)
  for (const t of ['bill', 'exp'])
    for (const q of [0, 3.5, 8]) {
      const D = { t, c: 'mach', n, q: t === 'bill' && q ? q : '', qu: t === 'bill' && q ? 'કલાક' : '', a: 9600, ed: true };
      if (!X.isHourForm(D)) continue;
      X.hourOpen(D);
      if (X.hourNote(D) !== n) bad.push([t, q, n, X.hourNote(D)]);
      if (t === 'bill') {
        X.hourPut(D);
        if ((Number(D.q) || 0) !== q) bad.push(['q', n, q, D.q]);
      }
    }
ok('notes of before 1.6.6, opened and saved: unchanged', !bad.length, bad);

/* what cannot be */
const err = (tm, br, more) => {
  const D = { t: 'bill', c: 'mach', n: 'JCB', q: '', a: '' };
  X.hourOpen(D);
  Object.assign(D.hr, { tm, br: br || 0 }, more || {});
  return X.hourErr(D);
};
{
  // the price told before the hours, and hours that he left open: as the helper of older versions wrote them
  const r = (n) => { const p = X.hrRead(n, true); return [p.h, p.rate, p.words, p.list.length]; };
  ok('"JCB × ₹1,200 4 કલાક": four hours', JSON.stringify(r('JCB × ₹1,200 4 કલાક')) === '[4,1200,"JCB",0]', r('JCB × ₹1,200 4 કલાક'));
  ok('"3 થી 4 કલાક": no hours to reckon with, his words stay', JSON.stringify([r('JCB 3 થી 4 કલાક'), r('JCB 3 થી 4 કલાક × ₹1,200')]) === '[[0,0,"JCB 3 થી 4 કલાક",0],[0,1200,"JCB 3 થી 4 કલાક",0]]', [r('JCB 3 થી 4 કલાક'), r('JCB 3 થી 4 કલાક × ₹1,200')]);
}
ok('a time without its end is asked for', /9:00 AM થી કેટલા વાગ્યા સુધી/.test(err([['09:00', '']])) && /કેટલા વાગ્યાથી/.test(err([['', '18:00']])), [err([['09:00', '']]), err([['', '18:00']])]);
ok('the same hour twice is refused', /બે વાર/.test(err([['09:00', '13:00'], ['12:30', '18:00']])) && !err([['09:00', '13:00'], ['13:00', '18:00']]));
ok('from and to alike are refused', /સરખો/.test(err([['09:00', '09:00']])));
ok('a pause longer than the work is refused', /રિસેસ/.test(err([['09:00', '10:00']], 60)) && !err([['09:00', '10:00']], 30));
ok('a night past midnight counts on', X.hrTotal([[21 * 60, 2 * 60]], 0) === 300 && !err([['21:00', '02:00']]) && !X.hrOdd([21 * 60, 2 * 60]));

/* AM for PM */
const odd = (a, b) => JSON.stringify(X.hrOdd([X.hrMin(a), X.hrMin(b)]));
ok('9 AM – 1 AM, 2 – 6 AM, 9 PM – 1 PM: put right', odd('09:00', '01:00') === '[540,780]' && odd('02:00', '06:00') === '[840,1080]' && odd('21:00', '13:00') === '[540,780]', [odd('09:00', '01:00'), odd('02:00', '06:00'), odd('21:00', '13:00')]);
bad = [];
for (let i = 0; i < 4000; i++) {
  const a = int(60, 200) * 5,
    b = a + int(1, 140) * 5;
  if (b < 1435 && a >= 300 && X.hrOdd([a, b])) bad.push([say(a), say(b)]);
}
ok('no ordinary day is taken for a mistake', !bad.length, bad.slice(0, 5));

/* two times that lie over each other, against a count minute by minute */
bad = [];
for (let i = 0; i < 6000; i++) {
  const L = Array.from({ length: int(2, 3) }, () => [int(0, 95) * 15, int(0, 95) * 15]).filter(([a, b]) => a !== b),
    seen = new Set();
  let hit = false;
  for (const [a, b] of L) for (let m = a; m !== b; m = (m + 15) % 1440) hit = seen.has(m) || (seen.add(m), hit);
  if (!!X.hrClash(L) !== hit) bad.push([L.map((s) => s.map(say)), hit]);
}
ok('6,000 sets of times: a shared hour is found, and only then', !bad.length, bad.slice(0, 5));

/* from the books: the last times, the last price, the names, the same hours twice */
REC.set('p1', { id: 'p1', t: 'party', n: 'Jigabhai' });
REC.set('p2', { id: 'p2', t: 'party', n: 'Shiv' });
const bill = (id, d, pt, n, q, a, u) => REC.set(id, { id, t: 'bill', c: 'mach', d, pt, n, q, qu: 'કલાક', a: a || 0, s: 's1', u: u || 1 });
bill('a', '2026-12-18', 'p1', 'JCB 9:00 AM–1:00 PM, 2:00–6:00 PM', 8, 9600);
bill('b', '2026-12-19', 'p2', 'હાઇડ્રા 10:00 AM–1:00 PM = 3 કલાક × ₹1,500', 3, 4500);
bill('c', '2026-12-20', 'p1', 'JCB', 5, 0);
ok('the times noted last: of this owner, else of any', X.hrTimes(X.hourLast('p1').list) === '9:00 AM–1:00 PM, 2:00–6:00 PM' && X.hrTimes(X.hourLast('').list) === '10:00 AM–1:00 PM');
ok('the price of an hour: as written, or from the amount', X.hourLastRate('p2') === 1500 && X.hourLastRate('p1') === 1200);
ok('the machines he notes', X.hourNames()[0] === 'JCB' && X.hourNames().includes('હાઇડ્રા'), X.hourNames());
const dup = (n, pt, d) => X.hourDup({ id: 'new', t: 'bill', c: 'mach', d: d || '2026-12-18', pt, s: 's1', n });
ok('the same hours of one machine twice on a day: told; another day, owner, machine or hour: not', !!dup('JCB 12:00–3:00 PM', 'p1') && !dup('JCB 1:00–2:00 PM', 'p1') && !dup('JCB 12:00–3:00 PM', 'p2') && !dup('JCB 12:00–3:00 PM', 'p1', '2026-12-17') && !dup('હાઇડ્રા 12:00–3:00 PM', 'p1'));
ok('a supervisor reads "મશીન ચાલ્યું", not "માલ આવ્યો"', X.memberTL({ t: 'bill', c: 'mach' }) === 'મશીન ચાલ્યું' && X.memberTL({ t: 'bill', c: 'mat', it: 'cem' }) === 'માલ આવ્યો' && X.memberTL({ t: 'exp', c: 'mach' }) === 'ખર્ચ');
const long = { t: 'bill', c: 'mach', n: '', q: '', a: '' };
X.hourOpen(long);
Object.assign(long.hr, { auto: '', tm: [['09:00', '13:00'], ['14:00', '18:20']] });
long.n = 'ખ'.repeat(700);
ok('a very long note is cut in his words, never in the times', X.hourNote(long).length <= 500 && X.hrRead(X.hourNote(long)).list.length === 2, X.hourNote(long).length);
console.log('\n' + pass + ' checks passed');
