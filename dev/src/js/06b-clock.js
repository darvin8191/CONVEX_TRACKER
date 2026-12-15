/* ---------- brand bar: today's date and a real-time clock, in sight on every screen ---------- */
// English weekday and full date over a 12-hour clock with seconds. It is the phone's own clock, read again every second
// (never counted up, so it cannot drift), and it rests while the app is in the background.
const DAY_EN = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const MON_EN = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
/** "Monday, 14 December 2026" */
function fmtLongDate(d) {
  return DAY_EN[d.getDay()] + ', ' + d.getDate() + ' ' + MON_EN[d.getMonth()] + ' ' + d.getFullYear();
}
/** "10:37:05 PM" (or "10:37 PM") */
function fmtClock(d, secs) {
  const h = d.getHours();
  const p2 = (n) => String(n).padStart(2, '0');
  return p2(h % 12 || 12) + ':' + p2(d.getMinutes()) + (secs ? ':' + p2(d.getSeconds()) : '') + ' ' + (h >= 12 ? 'PM' : 'AM');
}
/** When something happened, short: "10:36 PM" today, "13 Dec, 10:36 PM" on another day, with the year when it is not this one. */
function fmtWhen(ms) {
  const d = new Date(ms),
    n = new Date();
  if (toISO(d) === toISO(n)) return fmtClock(d);
  return d.getDate() + ' ' + MON[d.getMonth()] + (d.getFullYear() !== n.getFullYear() ? ' ' + d.getFullYear() : '') + ', ' + fmtClock(d);
}
/** The same in full, for the sync details: "Monday, 14 December 2026 · 10:36:12 PM". */
function fmtWhenFull(ms) {
  const d = new Date(ms);
  return fmtLongDate(d) + ' · ' + fmtClock(d, true);
}
/**
 * The white a line keeps beside its ink: { l: before the first letter, r: after the last }, in CSS px. A font gives every
 * letter a little white on both sides, so a line "set on the margin" ends a hair inside it; the brand kit places its
 * lines by their ink. The browser's own text measures are too coarse for that (and wrong for Gujarati), so the line is
 * drawn 8 times enlarged and its first and last inked columns are looked for (an edge = half-covered, as the kit measures).
 */
function inkWhite(text, font, px) {
  try {
    const K = 8,
      pad = Math.ceil(px);
    const cv = inkWhite.cv || (inkWhite.cv = document.createElement('canvas'));
    const cx = cv.getContext('2d', { willReadFrequently: true });
    cx.font = font;
    const w = cx.measureText(text).width;
    cv.width = Math.ceil((w + 2 * pad) * K);
    cv.height = Math.ceil(px * 2.4 * K);
    cx.setTransform(K, 0, 0, K, 0, 0);
    cx.font = font;
    cx.fillStyle = '#000';
    cx.textBaseline = 'alphabetic';
    cx.fillText(text, pad, px * 1.5);
    const d = cx.getImageData(0, 0, cv.width, cv.height).data;
    const inked = (x) => {
      for (let y = 0; y < cv.height; y++) if (d[(y * cv.width + x) * 4 + 3] >= 128) return true;
      return false;
    };
    let a = 0,
      b = cv.width - 1;
    while (a < cv.width && !inked(a)) a++;
    while (b > a && !inked(b)) b--;
    if (a >= cv.width) return { l: 0, r: 0 };
    return { l: a / K - pad, r: pad + w - (b + 1) / K };
  } catch (e) {
    return { l: 0, r: 0 };
  }
}
const Clock = {
  t: 0,
  date: '',
  minute: -1,
  day: '', // the calendar day the screens stand on (see rollDay)
  tick() {
    clearTimeout(this.t);
    const dEl = document.getElementById('ck-d'),
      tEl = document.getElementById('ck-t');
    if (!dEl || !tEl) return;
    const now = new Date();
    const ds = fmtLongDate(now);
    if (ds !== this.date) {
      this.date = ds;
      dEl.textContent = ds;
      this.fitInk();
    }
    tEl.textContent = fmtClock(now, true);
    this.rollDay();
    if (now.getMinutes() !== this.minute) {
      this.minute = now.getMinutes();
      if (S.loaded) renderBadge(); // "છેલ્લે 10:36 PM" turns into "13 Dec, 10:36 PM" when the day changes
    }
    if (!document.hidden) this.t = setTimeout(() => this.tick(), 1000 - (Date.now() % 1000) + 4);
  },
  /**
   * The app stayed open and the calendar day changed (a phone that kept it in memory overnight, a laptop window left
   * open). The hajri tab writes on the day in UI.date, which is set when the app starts: without this the first taps of
   * the next morning went onto yesterday, over yesterday's hajri. The hajri day goes to today; the month of the grid
   * and of the report follow if they stood on the month that was current. While a form is open nothing moves (it was
   * opened for a day and says so): it is done as soon as the form is closed.
   */
  rollDay() {
    const t = todayISO();
    if (t === this.day) return;
    if (!this.day) return void (this.day = t);
    if (!S.loaded || S.failed || UI.sheets.length) return; // tried again with the next tick
    const prev = this.day;
    this.day = t;
    const jumped = UI.date !== prev && UI.date !== t; // it stood on another day, picked by hand
    UI.date = t;
    if (UI.ym === prev.slice(0, 7)) UI.ym = t.slice(0, 7);
    if (UI.rym === prev.slice(0, 7)) UI.rym = t.slice(0, 7);
    render();
    if (jumped) toast('નવો દિવસ — હાજરી આજની તારીખ પર: ' + fmtD(t, { day: true }));
  },
  /** The last letter's ink (the year's last figure, the M of AM / PM) stands on the right gutter, not its advance box:
   *  the white a font keeps beside each letter is measured and taken back. */
  fitInk() {
    const logo = document.querySelector('#brand .blogo');
    if (!logo) return;
    const lb = logo.getBoundingClientRect();
    const k = lb.width / 838.7; // px per logo unit
    for (const [id, probe, base] of [
      ['ck-d', null, 120.37], // on CONVEX's baseline
      ['ck-t', 'M', 206.37], // on BUILD's
    ]) {
      const el = document.getElementById(id);
      const cs = getComputedStyle(el);
      const r = inkWhite(probe || el.textContent || '0', cs.fontWeight + ' ' + cs.fontSize + ' ' + cs.fontFamily, parseFloat(cs.fontSize) || 12).r;
      el.style.right = Math.abs(r) < 4 ? (-r).toFixed(2) + 'px' : '';
      // a browser rounds a line's height to whole pixels: put the baseline where the logo's is, by measure
      el.style.marginTop = '';
      const pr = document.createElement('span');
      pr.style.cssText = 'display:inline-block;width:0;height:0;vertical-align:baseline';
      el.appendChild(pr);
      const d = lb.top + base * k - pr.getBoundingClientRect().bottom;
      pr.remove();
      if (isFinite(d) && Math.abs(d) < 3) el.style.marginTop = d.toFixed(2) + 'px';
    }
  },
  start() {
    this.tick();
    document.addEventListener('visibilitychange', () => (document.hidden ? clearTimeout(this.t) : this.tick()));
    window.addEventListener('pageshow', () => this.tick());
    window.addEventListener('resize', () => this.fitInk());
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => this.fitInk());
  },
};
Clock.start();
