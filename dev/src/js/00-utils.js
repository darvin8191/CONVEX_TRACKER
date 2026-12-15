'use strict';
/* ============================================================
   CONVEX_TRACKER — local-first site money + hajri tracker.
   Data: records in IndexedDB (instant, offline reads/writes) mirrored to the
   artifact db in bucketed documents (m/<type>, tx/<site>_<date>, att/<site>_<ym>).
   Merge rule everywhere: per record id, newest `u` (updated ms) wins.
   ============================================================ */
const APP_VER = '1.4.0';
// the Sheet script this app asks for. 1.4.0 works with a 1.2.2 script too; the new script adds the checks of 15 Dec 2026
// (an owner's change made on a copy that had not seen a supervisor's correction, a Sheet put back to an older version,
// the Material tab of a receipt that became another entry), so the Cloud screen asks the owner to put it in
const SHEET_VER = '1.4.0';
const BUILD = '__BUILD__'; // build.py puts the service-worker version here (the same name as the app's offline copy)
const $ = (s, el) => (el || document).querySelector(s);
const $$ = (s, el) => Array.from((el || document).querySelectorAll(s));
const esc = (s) =>
  String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const NF = new Intl.NumberFormat('en-IN', { maximumFractionDigits: 0 });
const NF2 = new Intl.NumberFormat('en-IN', { maximumFractionDigits: 2 }); // hajri with OT: 3 + 6/8 = 8.75, not "8.8"
const NF3 = new Intl.NumberFormat('en-IN', { maximumFractionDigits: 3 }); // tons: 1,980 kg is 1.98 ton, not "2"
/** Round to paise (sums of paise amounts carry float noise: 4061.4999999 is 4061.50). */
function r2(n) {
  return Math.round((Number(n) || 0) * 100) / 100;
}
function money(n, sign) {
  const a = Math.round(Math.abs(r2(n))); // to paise first, then to the rupee, half away from zero (−5,66,655.50 → −₹5,66,656)
  const v = n < 0 ? -a : a;
  return (v < 0 ? '−' : sign && v > 0 ? '+' : '') + '₹' + NF.format(Math.abs(v));
}
function num(n) {
  return NF2.format(n || 0);
}
function newId(kind) {
  // a member's ids carry his uid and a kind letter (t = entry, l = labourer, p = party): the server accepts nothing else from him
  const core = Date.now().toString(36) + Math.random().toString(36).slice(2, 8).padEnd(6, '0');
  return typeof isMember === 'function' && isMember() ? myUid() + '-' + (kind || 't') + core : core;
}
function toISO(dt) {
  return dt.getFullYear() + '-' + String(dt.getMonth() + 1).padStart(2, '0') + '-' + String(dt.getDate()).padStart(2, '0');
}
function todayISO() {
  return toISO(new Date());
}
function parseISO(iso) {
  const p = iso.split('-').map(Number);
  return new Date(p[0], p[1] - 1, p[2]);
}
function addDays(iso, n) {
  const d = parseISO(iso);
  d.setDate(d.getDate() + n);
  return toISO(d);
}
function addMonths(ym, n) {
  let [y, m] = ym.split('-').map(Number);
  m += n;
  while (m > 12) {
    m -= 12;
    y++;
  }
  while (m < 1) {
    m += 12;
    y--;
  }
  return y + '-' + String(m).padStart(2, '0');
}
function daysInMonth(ym) {
  const [y, m] = ym.split('-').map(Number);
  return new Date(y, m, 0).getDate();
}
const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const GDAY = ['રવિ', 'સોમ', 'મંગળ', 'બુધ', 'ગુરુ', 'શુક્ર', 'શનિ'];
function fmtD(iso, o) {
  o = o || {};
  if (!iso) return '';
  const d = parseISO(iso);
  let s = String(d.getDate()).padStart(2, '0') + ' ' + MON[d.getMonth()];
  if (o.year) s += ' ' + d.getFullYear();
  if (o.day) s = GDAY[d.getDay()] + ' ' + s;
  return s;
}
function fmtYM(ym) {
  const [y, m] = ym.split('-').map(Number);
  return MON[m - 1] + ' ' + y;
}
/** Gujarati and Devanagari figures as typed on an Indian keyboard → 0-9. */
function asciiDigits(s) {
  return String(s == null ? '' : s).replace(/[\u0ae6-\u0aef\u0966-\u096f]/g, (c) => String(c.charCodeAt(0) - (c >= '\u0ae6' ? 0x0ae6 : 0x0966)));
}
/** A word more for the "write the amount" message when the reason is a comma in the wrong place. */
function commaHint(t) {
  return /,/.test(String(t == null ? '' : t)) && isNaN(evalAmt(t)) ? ' — comma ની જગ્યા ખોટી છે; પૈસા માટે . (point) વાપરો' : '';
}
function evalAmt(s) {
  // "4000+5500-150", "2*650" → number (no eval: CSP-safe)
  s = asciiDigits(s)
    .trim()
    .replace(/^(rs\.?|₹)\s*/i, '') // "Rs 1,250/-", "₹ 1250": the way amounts are written on a bill
    .replace(/\/-$/, '');
  // A comma only where figures are grouped (1,25,000 or 1,250,000). Anywhere else it is refused: a comma typed for the
  // decimal point ("27176,58") used to be dropped, which stored an amount a hundred times too big.
  for (const num of s.match(/[0-9.,]+/g) || []) if (num.includes(',') && !/^\d{1,3}(,\d{2,3})*,\d{3}(\.\d+)?$/.test(num)) return NaN;
  if (/[\d.]\s+[\d.]/.test(s)) return NaN; // "4000 5500" is two numbers, not 40005500
  s = s
    .replace(/[,₹\s]/g, '')
    .replace(/[−–]/g, '-')
    .replace(/[xX×]/g, '*')
    .replace(/÷/g, '/');
  if (!s || !/^[0-9.+\-*/]+$/.test(s)) return NaN;
  let i = 0;
  const number = () => {
    const m = /^-?\d*\.?\d+/.exec(s.slice(i));
    if (!m) return NaN;
    i += m[0].length;
    return parseFloat(m[0]);
  };
  const term = () => {
    let v = number();
    while (i < s.length && (s[i] === '*' || s[i] === '/')) {
      const op = s[i++];
      const n = number();
      if (isNaN(n)) return NaN;
      v = op === '*' ? v * n : v / n;
    }
    return v;
  };
  let v = term();
  while (i < s.length && (s[i] === '+' || s[i] === '-')) {
    const op = s[i++];
    const n = term();
    if (isNaN(n)) return NaN;
    v = op === '+' ? v + n : v - n;
  }
  return i === s.length && isFinite(v) ? v : NaN;
}
function withTimeout(p, ms) {
  return new Promise((res, rej) => {
    const t = setTimeout(() => rej(new Error('timeout')), ms);
    p.then(
      (v) => {
        clearTimeout(t);
        res(v);
      },
      (e) => {
        clearTimeout(t);
        rej(e);
      },
    );
  });
}
function debounce(fn, ms) {
  let t;
  return (...a) => {
    clearTimeout(t);
    t = setTimeout(() => fn(...a), ms);
  };
}
