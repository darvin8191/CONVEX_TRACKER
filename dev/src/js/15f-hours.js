/* ---------- a machine's hours by the clock (JCB, hydra, any machine): from - to, as often as it ran that day ---------- */
/**
 * He tells from what time to what time the machine ran; the app works out the hours (and, with a price, the amount). No new
 * kind of data: the hours are the entry's quantity ("8 કલાક"), as they always were, and the times stand in its note in one
 * fixed way of writing:
 *     JCB 9:00 AM–1:00 PM, 2:00–6:00 PM                           on credit, the amount comes with the owner's bill
 *     JCB 9:00 AM–6:00 PM, રિસેસ 60 મિનિટ = 8 કલાક × ₹1,200        with a price
 * So they show wherever a note shows (lists, papers, Excel, the Sheet's tabs, a supervisor's phone, an older version of the
 * app), and they are read back from it when the entry is opened again. An entry that is opened and saved with nothing
 * changed keeps its note letter for letter.
 */
const HR_U = 'કલાક';
const HR_BR = [30, 60, 90, 120]; // the pauses offered as chips, in minutes
const HR_LONG = 12 * 60; // longer than this in one go: AM and PM are most likely mixed up, so it is asked
/** "09:30" → 570 minutes of the day; NaN when it is no time. */
function hrMin(x) {
  const m = /^(\d{1,2}):(\d{2})(?::\d{2})?$/.exec(String(x == null ? '' : x).trim());
  return m && +m[1] < 24 && +m[2] < 60 ? +m[1] * 60 + +m[2] : NaN;
}
/** 570 → "09:30", as a time box holds it. */
function hrVal(n) {
  n = ((Math.round(n) % 1440) + 1440) % 1440;
  return String(Math.floor(n / 60)).padStart(2, '0') + ':' + String(n % 60).padStart(2, '0');
}
/** 570 → "9:30 AM" (`bare`: "9:30"). */
function hrT(n, bare) {
  n = ((Math.round(n) % 1440) + 1440) % 1440;
  const h = Math.floor(n / 60);
  return (h % 12 || 12) + ':' + String(n % 60).padStart(2, '0') + (bare ? '' : h < 12 ? ' AM' : ' PM');
}
/** Minutes from - to; past midnight counts on. */
function hrLen([a, b]) {
  return (b - a + 1440) % 1440;
}
/** "9:00 AM–1:00 PM", "2:00–6:00 PM". */
function hrSpanT([a, b]) {
  return hrT(a, b > a && a < 720 === b < 720) + '–' + hrT(b);
}
/** All the times of a day in one line, and the pause that is taken off. */
function hrTimes(list, br) {
  return list.map(hrSpanT).join(', ') + (list.length && br > 0 ? ', રિસેસ ' + br + ' મિનિટ' : '');
}
/** ... as it is shown: the time and its AM / PM stay on one line. */
function hrShow(list, br) {
  return hrTimes(list, br).replace(/ (?=[AP]M)/g, '\u00A0');
}
/** The minutes it ran: every from - to, less the pause. */
function hrTotal(list, br) {
  return list.reduce((t, s) => t + hrLen(s), 0) - (list.length ? Number(br) || 0 : 0);
}
/** Minutes → hours, two decimals (3 h 20 min = 3.33). */
function hrHours(min) {
  return Math.round((min / 60) * 100) / 100;
}
/** Minutes in words: "8 કલાક", "3 કલાક 20 મિનિટ", "45 મિનિટ". */
function hrWords(min) {
  const h = Math.floor(min / 60),
    m = Math.round(min % 60);
  return [h ? h + ' ' + HR_U : '', m ? m + ' મિનિટ' : ''].filter(Boolean).join(' ') || '0 ' + HR_U;
}
/** Two of the times that lie over each other, or null: the same hour would be counted twice. */
function hrClash(list) {
  const lie = (p, q) => {
    const at = (q[0] - p[0] + 1440) % 1440; // where the second begins, seen from the first
    return at < hrLen(p) || (p[0] - q[0] + 1440) % 1440 < hrLen(q);
  };
  for (let i = 0; i < list.length; i++) for (let j = i + 1; j < list.length; j++) if (lie(list[i], list[j])) return [list[i], list[j]];
  return null;
}
/** A from - to that is most likely AM for PM ("9:00 AM–1:00 AM", "2:00–6:00 AM"): the same put right; or null. */
function hrOdd([a, b]) {
  const len = hrLen([a, b]),
    dawn = a < 5 * 60; // no machine starts at 2 in the morning
  if (len <= HR_LONG && !dawn && (b > a || (a >= 18 * 60 && b <= 10 * 60))) return null; // 9 at night to 2 in the morning is a night's work
  const o = [
    [a, (b + 720) % 1440],
    [(a + 720) % 1440, b],
    [(a + 720) % 1440, (b + 720) % 1440],
  ].filter((s) => s[1] > s[0] && hrLen(s) <= HR_LONG);
  return o.find((s) => s[0] >= 5 * 60 && s[1] <= 22 * 60) || (len > HR_LONG ? o[0] || null : null);
}
const HR_SP = '\\d{1,2}:\\d\\d(?: [AP]M)?–\\d{1,2}:\\d\\d [AP]M',
  HR_NO = '(\\d[\\d,]*(?:\\.\\d+)?)',
  HR_END = '(?=\\s|$|[·,;.])';
const HR_TIMES = new RegExp('(?:^|\\s)(' + HR_SP + '(?:, ' + HR_SP + ')*)(?:, રિસેસ (\\d{1,3}) મિનિટ)?(?: = ' + HR_NO + ' ' + HR_U + '(?: × ₹' + HR_NO + ')?)?' + HR_END);
const HR_CALC = new RegExp('(?:^|\\s)(?:(?<!થી )' + HR_NO + ' ' + HR_U + ' )?× ₹' + HR_NO + HR_END); // "8 કલાક × ₹1,200"; "3 થી 4 કલાક" are no hours to reckon with
const HR_BACK = new RegExp('(^|\\s)(× ₹' + HR_NO + ') ' + HR_NO + ' ' + HR_U + HR_END); // "JCB × ₹1,200 8 કલાક": the price was told before the hours
const HR_AT = /(?:^|\s)(?:· )?ભાવ ₹(\d[\d,]*(?:\.\d+)?)(?=\s|$|[·,;])/; // "JCB · ભાવ ₹1,200": how the price was written before 1.6.6
const HR_ONLY = new RegExp('(?:^|(?<!થી)\\s)' + HR_NO + ' ' + HR_U + HR_END); // "JCB 8 કલાક", a paid entry
/** What a note tells: { list: [[from, to]] in minutes, br: the pause, h: the hours written, rate, words: his own words }.
 *  `paid`: an expense, whose hours stand in the note alone. */
function hrRead(n, paid) {
  n = String(n || '').replace(HR_BACK, (m, a, b, c, h) => a + h + ' ' + HR_U + ' ' + b);
  const no = (x) => (x ? Number(x.replace(/,/g, '')) : 0);
  const cut = (m) => (n.slice(0, m.index).trim() + (/^\s*[,;.]/.test(n.slice(m.index + m[0].length)) ? '' : ' ') + n.slice(m.index + m[0].length).trim()).replace(/\s+/g, ' ').replace(/^\s*[·,;]\s*/, '').trim();
  const two = new RegExp('\\d ?' + HR_U); // "JCB 4 કલાક, હાઇડ્રા 3 કલાક": two of them in one note, which stays as it is
  let m = HR_TIMES.exec(n);
  if (m) {
    const list = m[1].split(', ').map((s) => {
      const p = /^(\d{1,2}):(\d\d)(?: ([AP])M)?–(\d{1,2}):(\d\d) ([AP])M$/.exec(s);
      const at = (h, mi, z) => ((Number(h) % 12) + (z === 'P' ? 12 : 0)) * 60 + Number(mi);
      return [at(p[1], p[2], p[3] || p[6]), at(p[4], p[5], p[6])];
    });
    return { list, br: Number(m[2]) || 0, h: no(m[3]), rate: no(m[4]), words: cut(m) };
  }
  if ((m = HR_CALC.exec(n))) return { list: [], br: 0, h: no(m[1]), rate: no(m[2]), words: cut(m) };
  if (!paid && (m = HR_AT.exec(n))) return { list: [], br: 0, h: 0, rate: no(m[1]), words: cut(m) };
  if (paid && (m = HR_ONLY.exec(n)) && !two.test(cut(m))) return { list: [], br: 0, h: no(m[1]), rate: 0, words: cut(m) };
  return { list: [], br: 0, h: 0, rate: 0, words: n.trim() };
}
/** The fixed way of writing: the times, and the reckoning where there is a price (or, for a paid entry, the hours). */
function hrPhrase(o) {
  const t = hrTimes(o.list || [], o.br),
    calc = o.h > 0 && (o.rate > 0 || o.paid) ? num(o.h) + ' ' + HR_U + (o.rate > 0 ? ' × ₹' + num(o.rate) : '') : '';
  return [t, calc].filter(Boolean).join(' = ');
}
function hrJoin(words, phrase) {
  return [String(words || '').trim(), phrase].filter(Boolean).join(' ');
}
/** The hours of an entry, whatever its kind: its quantity, else what its note says. 0: none told. */
function hoursOf(r) {
  if (r.qu === HR_U && Number(r.q) > 0) return Number(r.q);
  const p = hrRead(r.n, true);
  return p.list.length ? hrHours(hrTotal(p.list, p.br)) : p.h || 0;
}
/** What a supervisor's phone calls an entry: a machine's hours are no goods that came. */
function memberTL(r) {
  return r.t === 'bill' && r.c === 'mach' && !r.it ? 'મશીન ચાલ્યું' : MEMBER_TL[r.t];
}
/** A machine's entries, the latest first. */
function hourEntries(f) {
  const o = [];
  for (const r of S.rec.values()) if (!r.x && r.c === 'mach' && (r.t === 'bill' || r.t === 'exp') && (!f || f(r))) o.push(r);
  return o.sort((a, b) => (a.d < b.d ? 1 : a.d > b.d ? -1 : (b.u || 0) - (a.u || 0)));
}
/** The times that were noted last (of this owner's machine, else of any): the same hours come again and again. */
function hourLast(pt, notId) {
  const f = (r) => r.id !== notId && hrRead(r.n).list.length > 0;
  const r = (pt && hourEntries((x) => x.pt === pt && f(x))[0]) || hourEntries(f)[0];
  return r ? hrRead(r.n) : null;
}
/** The price of an hour that was noted last (of this owner's machine, else of any): as it was written, or from his bill's hours and amount. */
function hourLastRate(pt) {
  const of = (r) => {
    const v = hrRead(r.n, r.t === 'exp').rate || (r.a > 0 && hoursOf(r) > 0 && r.t === 'bill' ? r.a / hoursOf(r) : 0);
    return v > 0 && Math.abs(v - Math.round(v)) < 0.01 ? Math.round(v) : 0;
  };
  const r = hourEntries((x) => (!pt || x.pt === pt) && of(x) > 0)[0];
  return r ? of(r) : 0;
}
const HR_NAMES = ['JCB', 'હાઇડ્રા'];
/** The machines he notes, the latest first ("JCB", "હાઇડ્રા", "પોકલેન" ...): the first word of the note. */
function hourNames() {
  const o = [];
  for (const r of hourEntries()) {
    const w = (/^[A-Za-z\u0A80-\u0AFF]{2,12}/.exec(hrRead(r.n, r.t === 'exp').words) || [''])[0].replace(/^jcb$/i, 'JCB');
    if (w && HR_WORD.test(w) && !o.includes(w)) o.push(w);
    if (o.length >= 4) break;
  }
  for (const w of HR_NAMES) if (!o.some((x) => x.toLowerCase() === w.toLowerCase())) o.push(w);
  return o.slice(0, 5);
}
const HR_WORD = /^(?:jcb|જેસીબી|hydra|હાઇડ્રા|હાઈડ્રા|poclain|પોકલેન|પોકલેઈન|loader|લોડર|tractor|ટ્રેક્ટર|mixer|મિક્સર|crane|ક્રેન|roller|રોલર|dumper|ડમ્પર|breaker|બ્રેકર|vibrator|વાઇબ્રેટર|pump|પંપ|grader|ગ્રેડર|machine|મશીન)$/i;
/** Another entry of that day whose times lie over these (the same owner's machine at the same site): told once before Save. */
function hourDup(r) {
  const p = hrRead(r.n);
  if (!p.list.length) return '';
  const name = (x) => (/^\S+/.exec(hrRead(x.n, x.t === 'exp').words) || [''])[0].toLowerCase();
  for (const o of hourEntries((x) => x.id !== r.id && x.d === r.d && (x.s || '') === (r.s || '') && (x.pt || '') === (r.pt || ''))) {
    const q = hrRead(o.n);
    if (!q.list.length || (name(o) && name(r) && name(o) !== name(r))) continue;
    if (hrClash(p.list.concat(q.list))) return '⚠ ' + fmtD(r.d) + ' ના ' + hrTimes(q.list, 0) + (r.pt ? ' (' + nameOf(r.pt) + ')' : '') + ' પહેલેથી નોંધાયેલા છે';
  }
  return '';
}

/* ---------- in the entry form ---------- */
/** A machine's entry, on credit or paid, with no goods on it: it has the boxes for the time. */
function isHourForm(D) {
  if (D.c !== 'mach' || D.it || D.itOwn || (D.t !== 'bill' && D.t !== 'exp')) return false;
  return !(D.t === 'bill' && !D.hr && (D.veh || D.q2 || D.wn || D.wg || D.roy || steelBars(D.br) || (String(D.q || '').trim() && D.qu && D.qu !== HR_U)));
}
/** The form becomes one of hours: the times leave the note and stand in their boxes. */
function hourOpen(D) {
  const paid = D.t === 'exp',
    was = String(D.n || '');
  let p = hrRead(was, paid);
  // the hours were changed by an older version, which knows nothing of the times: the hours count, the note stays as it is
  if (p.list.length && !paid && evalAmt(D.q) > 0 && Math.abs(evalAmt(D.q) - hrHours(hrTotal(p.list, p.br))) > 0.011) p = { list: [], br: 0, h: 0, rate: 0, words: was.trim() };
  D.hr = {
    tm: D.hrTm ? D.hrTm.map((x) => x.slice()) : p.list.length ? p.list.map(([a, b]) => [hrVal(a), hrVal(b)]) : [['', '']], // hrTm: a card of the helper with a time still open
    br: p.br,
    h: p.list.length ? '' : paid ? (p.h ? String(p.h) : '') : String(D.q == null ? '' : D.q),
  };
  delete D.hrTm;
  D.rt = p.rate ? String(p.rate) : '';
  D.n = p.words;
  if (!was && !D.hr.h && !paid && !D.ed) D.n = D.hr.auto = hourNames()[0]; // a new entry: the machine he notes most lately
  Object.assign(D.hr, { was, w0: D.hr.auto ? '' : D.n, f0: hourPhrase(D) });
  const a = evalAmt(D.a);
  D.hr.hand = a > 0 && a !== hourAmt(D); // an amount of his own: the price does not write over it
}
/** ... and it stops being one (another category was tapped): the note is whole again. */
function hourClose(D) {
  const auto = D.hr.auto && D.n === D.hr.auto && !hourPhrase(D);
  const n = hourNote(D);
  if (D.t === 'bill') hourPut(D);
  delete D.hr;
  D.n = auto ? '' : n;
  D.rt = '';
}
const hourList = (D) => D.hr.tm.map(([a, b]) => [hrMin(a), hrMin(b)]).filter(([a, b]) => a >= 0 && b >= 0);
/** The hours of the form: from the times, else the ones that were typed. */
function hourH(D) {
  const L = hourList(D);
  return L.length ? hrHours(hrTotal(L, D.hr.br)) : evalAmt(D.hr.h) || 0;
}
/** Hours × price, by the minute; NaN without a price. */
function hourAmt(D) {
  const L = hourList(D),
    rt = evalAmt(D.rt),
    own = evalAmt(D.hr.h),
    h = L.length ? hrTotal(L, D.hr.br) / 60 : D.hr.min && hrHours(D.hr.min) === own ? D.hr.min / 60 : own; // min: "3 કલાક 20 મિનિટ", told to the helper
  return rt > 0 && h > 0 ? Math.round(h * rt * 100) / 100 : NaN;
}
function hourPhrase(D) {
  return hrPhrase({ list: hourList(D), br: D.hr.br, h: hourH(D), rate: evalAmt(D.rt) || 0, paid: D.t === 'exp' });
}
/** The note as it is kept. Nothing touched: letter for letter as it was. */
function hourNote(D) {
  const w = String(D.n || '').trim(),
    f = hourPhrase(D);
  return w === D.hr.w0 && f === D.hr.f0 ? D.hr.was : hrJoin(w.slice(0, Math.max(0, 480 - f.length)), f); // the Sheet takes 500 letters from a supervisor: never cut in the times
}
/** The hours become the quantity of an entry on credit. */
function hourPut(D) {
  const h = hourH(D);
  if (h > 0 && Math.abs(h - (evalAmt(D.q) || 0)) < 0.0005 && D.qu) return; // as it stands
  D.q = h > 0 ? String(h) : '';
  D.qu = h > 0 ? HR_U : '';
}
/** A row with only one of its two times, or undefined. */
const hourOpenRow = (D) => D.hr.tm.find(([a, b]) => !a !== !b);
const hourMiss = (own, other) => (!own && other ? ' hr-need' : ''); // the box that is still empty
/** The same mark, put right after every touch. */
function hourMark(root) {
  for (const el of $$('.hr-r', root)) {
    const [a, b] = $$('input', el);
    a.classList.toggle('hr-need', !a.value && !!b.value);
    b.classList.toggle('hr-need', !b.value && !!a.value);
  }
}
/** ... and what is asked about it. */
function hourOpenText(D) {
  const [a, b] = hourOpenRow(D) || ['', ''];
  return a ? hrT(hrMin(a)) + ' થી કેટલા વાગ્યા સુધી ચાલ્યું?' : 'કેટલા વાગ્યાથી ચાલ્યું?' + (b ? ' (' + hrT(hrMin(b)) + ' સુધી)' : '');
}
/** Why it cannot be saved, or ''. */
function hourErr(D) {
  const L = hourList(D);
  if (hourOpenRow(D)) return hourOpenText(D) + (hourOpenRow(D)[0] ? ' બીજો સમય લખો' : ' પહેલો સમય લખો');
  for (const s of L) if (s[0] === s[1]) return 'શરૂ અને અંતનો સમય સરખો છે: ' + hrT(s[0]);
  const c = hrClash(L);
  if (c) return 'એક જ સમય બે વાર ગણાય છે: ' + hrSpanT(c[0]) + ' અને ' + hrSpanT(c[1]) + '. સમય સુધારો.';
  if (L.length && hrTotal(L, D.hr.br) <= 0) return 'રિસેસ ચાલેલા સમય કરતાં વધારે છે';
  if (!L.length && String(D.hr.h).trim() !== '' && !(evalAmt(D.hr.h) >= 0)) return 'કલાક ખોટા છે — ફક્ત આંકડા લખો' + commaHint(D.hr.h);
  if (String(D.rt || '').trim() !== '' && !(evalAmt(D.rt) >= 0)) return 'ભાવ ખોટો છે — ફક્ત આંકડા લખો' + commaHint(D.rt);
  return '';
}
/** AM for PM, most likely: asked once before Save. */
function hourOddText(D) {
  const o = hourList(D).find((s) => hrOdd(s));
  return o ? hrT(o[0]) + ' થી ' + hrT(o[1]) + ' = ' + hrWords(hrLen(o)) + '. AM / PM જોઈ લો.' : '';
}
/** "9 થી 6" noted for today at ten in the morning: most likely yesterday's work, with today's date on it. */
function hourYet(D) {
  if (D.d !== todayISO()) return '';
  const t = new Date(),
    end = Math.max(0, ...hourList(D).map(([a, b]) => (b > a ? b : a)));
  return end > t.getHours() * 60 + t.getMinutes() + 15 ? 'આજે હજુ ' + hrT(end) + ' વાગ્યા નથી. ગઈકાલનું કામ હોય તો તારીખ બદલો.' : '';
}
/** The boxes for the time, the total right under them, and the pause. */
function hourSection(D) {
  const H = D.hr,
    any = H.tm.some(([a, b]) => a || b),
    last = any || String(H.h).trim() ? null : hourLast(D.pt);
  const chip = (on, act, v, l) => '<button class="chip sm' + (on ? ' on' : '') + '" data-act="' + act + '" data-v="' + esc(v) + '">' + l + '</button>';
  const first = (/^\S+/.exec(String(D.n || '')) || [''])[0].toLowerCase();
  return (
    '<div id="hrs" class="hrs"><div class="fld"><label>કયું મશીન</label><div class="chipwrap">' +
    hourNames().map((w) => chip(first === w.toLowerCase(), 'hr-name', w, esc(w))).join('') +
    '</div></div><div class="fld"><label>કેટલા વાગ્યાથી — કેટલા વાગ્યા સુધી</label>' +
    H.tm
      .map(
        ([a, b], i) =>
          '<div class="hr-r"><input class="inp' + hourMiss(a, b) + '" type="time" data-hra="' +
          i +
          '" aria-label="કેટલા વાગ્યાથી" value="' +
          esc(a) +
          '"><span>થી</span><input class="inp' + hourMiss(b, a) + '" type="time" data-hrb="' +
          i +
          '" aria-label="કેટલા વાગ્યા સુધી" value="' +
          esc(b) +
          '"><button class="btn" data-act="hr-del" data-v="' +
          i +
          '" aria-label="આ સમય કાઢો">✕</button></div>',
      )
      .join('') +
    '<div class="chipwrap"><button class="chip sm" data-act="hr-add">+ રિસેસ પછી ફરી ચાલ્યું</button>' +
    (last ? '<button class="chip sm" data-act="hr-last">↺ ગઈ વખત: ' + esc(hrShow(last.list, last.br)) + '</button>' : '') +
    '</div></div><div class="matcalc hr-t" id="h-calc" aria-live="polite">' +
    hourCalc(D) +
    '</div><div class="fld" id="h-brk"' +
    (hourPause(D) ? '' : ' hidden') +
    '><label>વચ્ચે રિસેસ (કુલમાંથી બાદ થશે)</label><div class="chipwrap">' +
    chip(!H.br, 'hr-br', 0, 'નથી') +
    HR_BR.concat(H.br && !HR_BR.includes(H.br) ? [H.br] : [])
      .map((x) => chip(H.br === x, 'hr-br', x, x === 90 ? '1½ ' + HR_U : hrWords(x)))
      .join('') +
    '</div></div><div class="fld" id="h-own"' +
    (any ? ' hidden' : '') +
    '><label>સમય યાદ ન હોય તો કુલ કલાક</label><input class="inp num" id="h-h" inputmode="decimal" value="' +
    esc(H.h) +
    '" placeholder="0"></div></div>'
  );
}
/** A pause is asked about once there is a time to take it from; told as two times, it needs no telling again. */
function hourPause(D) {
  return D.hr.br > 0 || (D.hr.tm.length === 1 && hourList(D).length === 1);
}
/** The price of an hour, where it is known: it makes the amount. */
function hourRate(D) {
  if (D.inBill || (isMember() && D.t === 'bill')) return ''; // a supervisor leaves the amount of goods to the owner
  const lr = isMember() ? 0 : hourLastRate(D.pt);
  return (
    '<div class="fld"><label>એક કલાકનો ભાવ ₹ (ખબર હોય તો)</label><div class="row"><input class="inp num grow" id="t-rt" inputmode="decimal" value="' +
    esc(D.rt || '') +
    '" placeholder="0">' +
    (lr && lr !== evalAmt(D.rt) ? '<button class="chip sm" data-act="hr-rate" data-v="' + lr + '">↺ ₹' + num(lr) + '</button>' : '') +
    '</div><div class="small num" id="h-amt">' +
    hourAmtText(D) +
    '</div></div>'
  );
}
/** Whose machines were noted lately: one tap in place of the long list. */
function hourOwners(D) {
  const o = [];
  for (const r of hourEntries((x) => x.t === 'bill' && x.pt)) if (!o.includes(r.pt) && nameOf(r.pt) && o.push(r.pt) >= 3) break;
  return o.length ? '<div class="chipwrap hr-pt">' + o.map((id) => '<button class="chip sm' + (D.pt === id ? ' on' : '') + '" data-act="hr-pt" data-v="' + id + '">' + esc(nameOf(id)) + '</button>').join('') + '</div>' : '';
}
/** The number of the operator's slip: an entry on credit can be found by it when the bill comes. */
function hourSlip(D) {
  if (!D.ch && !D.slip) return '<div class="fld"><div class="chipwrap"><button class="chip sm" data-act="hr-slip">+ સ્લિપ / ચલણ નંબર</button></div></div>';
  return '<div class="fld"><label>સ્લિપ / ચલણ નંબર</label><input class="inp" id="m-ch" value="' + esc(D.ch || '') + '" autocomplete="off"></div>';
}
/** Opened with the "+"'s own button: paid, or to be paid, in place of the long row of kinds. */
function hourKind(D) {
  const on = (t, l) => '<button class="chip' + (D.t === t ? ' on' : '') + '" data-act="hr-kind" data-v="' + t + '">' + l + '</button>';
  if (isMember() && !['bill', 'exp'].every((t) => memberTypes().includes(t))) return '';
  return '<div class="fld"><label>પૈસા</label><div class="chipwrap">' + on('bill', 'આપવાના બાકી') + on('exp', 'આપી દીધા') + '</div></div>';
}
/** The total, as it stands at every touch. `flip(row, [from, to], words)`: the button that puts AM and PM right. */
function hourCalc(D, flip) {
  const L = hourList(D),
    H = D.hr;
  const open = hourOpenRow(D);
  const btn = flip || ((i, f, l) => '<button class="chip sm" data-act="hr-flip" data-v="' + i + '|' + hrVal(f[0]) + '|' + hrVal(f[1]) + '">' + l + '</button>');
  const o = [];
  if (L.length) {
    const min = hrTotal(L, H.br);
    o.push('કુલ <b class="hr-b num">' + (min > 0 ? hrWords(min) : '—') + '</b>' + (min > 0 && min % 60 ? ' <span class="mut num">= ' + num(hrHours(min)) + ' ' + HR_U + '</span>' : ''));
    if (L.length > 1 || H.br) o.push('<span class="mut num">' + L.map((s) => hrSpanT(s) + ' = ' + hrWords(hrLen(s))).join('<br>') + (H.br ? '<br>રિસેસ − ' + hrWords(H.br) : '') + '</span>');
    const c = hrClash(L);
    if (c) o.push('<span class="exp">એક જ સમય બે વાર ગણાય છે: ' + hrSpanT(c[0]) + ' અને ' + hrSpanT(c[1]) + '</span>');
    H.tm.forEach(([a, b], i) => {
      const s = [hrMin(a), hrMin(b)],
        f = s[0] >= 0 && s[1] >= 0 && s[0] !== s[1] ? hrOdd(s) : null;
      if (f) o.push('<span class="hr-w">⚠ ' + hrT(s[0]) + ' થી ' + hrT(s[1]) + '? AM / PM જોઈ લો.</span> ' + btn(i, f, hrSpanT(f) + ' કરો'));
    });
    if (!flip && hourYet(D)) o.push('<span class="hr-w">⚠ ' + hourYet(D) + '</span>');
  } else if (evalAmt(H.h) > 0) o.push('કુલ <b class="hr-b num">' + num(evalAmt(H.h)) + ' ' + HR_U + '</b>');
  if (open) o.push('<span class="mut">' + (open[0] ? hrT(hrMin(open[0])) + ' થી … કેટલા વાગ્યા સુધી?' : 'કેટલા વાગ્યાથી?') + '</span>');
  return o.join('<br>') || '<span class="mut">સમય લખો: કુલ કલાક અહીં આપમેળે દેખાશે</span>';
}
function hourAmtText(D) {
  const a = hourAmt(D);
  if (!(a > 0)) return '';
  const own = D.hr.hand && evalAmt(D.a) > 0 && evalAmt(D.a) !== a;
  const l = hourList(D); // by the minute: "8 કલાક 20 મિનિટ × ₹1,200 = ₹10,000" (8.33 × 1,200 would be 9,996)
  return (l.length ? hrWords(hrTotal(l, D.hr.br)) : num(hourH(D)) + ' ' + HR_U) + ' × ₹' + num(evalAmt(D.rt)) + ' = <b>' + money(a) + '</b>' + (own ? '<br><span class="mut">રકમમાં તમે ' + money(evalAmt(D.a)) + ' લખ્યા છે, એ જ રહેશે</span>' : '');
}
function readHourForm(ov) {
  const D = ov.D,
    H = D.hr;
  if (!H || !$('#hrs', ov)) return;
  for (const el of $$('[data-hra]', ov)) if (H.tm[el.dataset.hra]) H.tm[el.dataset.hra][0] = hrMin(el.value) >= 0 ? el.value.slice(0, 5) : '';
  for (const el of $$('[data-hrb]', ov)) if (H.tm[el.dataset.hrb]) H.tm[el.dataset.hrb][1] = hrMin(el.value) >= 0 ? el.value.slice(0, 5) : '';
  const h = $('#h-h', ov);
  if (h) H.h = h.value.trim();
}
/** At every touch: the total, and the amount where there is a price and he wrote none of his own. */
function hourLive(ov, from) {
  const D = ov.D,
    H = D.hr;
  readTxForm(ov);
  const box = $('#t-a', ov);
  if (from && from.id === 't-a') H.hand = String(D.a).trim() !== '' && evalAmt(D.a) !== hourAmt(D);
  else if (box && !H.hand && !(from && ['t-n', 't-d', 't-s', 't-pt'].includes(from.id))) {
    const a = hourAmt(D);
    if (a > 0) box.value = D.a = String(a);
    else if (H.wrote) box.value = D.a = '';
    H.wrote = a > 0;
  }
  const put = (id, f) => {
    const el = $(id, ov);
    if (el) f(el);
  };
  hourMark(ov);
  put('#h-own', (el) => (el.hidden = H.tm.some(([a, b]) => a || b)));
  put('#h-brk', (el) => (el.hidden = !hourPause(D)));
  put('#h-calc', (el) => (el.innerHTML = hourCalc(D)));
  put('#h-amt', (el) => (el.innerHTML = hourAmtText(D)));
}
/** The chips and buttons of the time boxes. */
function hourAct(ov, act, v) {
  const D = ov && ov.D,
    H = D && D.hr;
  if (!H) return;
  readTxForm(ov);
  let at = -1;
  if (act === 'hr-add') {
    H.tm.push(['', '']);
    at = H.tm.length - 1;
  } else if (act === 'hr-del') {
    H.tm.splice(Number(v), 1);
    if (!H.tm.length) H.tm.push(['', '']);
  } else if (act === 'hr-br') H.br = Number(v) || 0;
  else if (act === 'hr-last') {
    const p = hourLast(D.pt);
    if (p) Object.assign(H, { tm: p.list.map(([a, b]) => [hrVal(a), hrVal(b)]), br: p.br });
  } else if (act === 'hr-flip') {
    const [i, a, b] = String(v).split('|');
    if (H.tm[i]) H.tm[i] = [a, b];
  } else if (act === 'hr-rate') D.rt = String(v);
  else if (act === 'hr-kind') D.t = v === 'exp' ? 'exp' : 'bill';
  else if (act === 'hr-slip') D.slip = true;
  else if (act === 'hr-pt') D.pt = D.pt === v ? '' : v;
  else if (act === 'hr-name') {
    const w = String(D.n || '').trim(),
      f = (/^\S+/.exec(w) || [''])[0];
    D.n = f && (HR_WORD.test(f) || hourNames().includes(f)) ? hrJoin(v, w.slice(f.length)).replace(/\s+/g, ' ') : hrJoin(v, w);
    H.auto = '';
  }
  renderTxBody(ov);
  hourLive(ov);
  const f = at >= 0 ? $('[data-hra="' + at + '"]', ov) : act === 'hr-slip' ? $('#m-ch', ov) : null;
  if (f) f.focus({ preventScroll: true });
}
