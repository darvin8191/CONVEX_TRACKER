/* The opening intro (v1.5.4), style D: it starts where Android's own splash leaves off (the app icon's X, a third of the
   width, in the middle), grows to fill the screen, the teal line strikes across it, everything gathers into the Convex
   Build logo, then CONVEX_TRACKER and then "by DARVIN" come in one at a time in the middle, and the app shows through.
   It runs before the app's own script is even read: the overlay is the first thing on the page, and it moves only
   transform and opacity, which the phone draws on its own while the app loads underneath.
   When it plays:
   - only in the installed app (never in a browser tab, so the tests and a link opened in Chrome go straight in);
   - not when the app is opened by a shortcut (?do=…) or an invite link (#j=…): the person came to do something;
   - once a run of the app: coming back to it from another app, or the reload after UPDATE, does not play it again;
   - the whole intro (3.3 s) on the first open of the day and the first open after an update; 1 s on other opens;
   - with the phone's "remove animations" setting: no movement, the finished picture for a moment;
   - a tap anywhere ends it at once (0.15 s). */
(function () {
  var el = document.getElementById('intro');
  if (!el) return;
  var gone = function () {
    if (el.parentNode) el.parentNode.removeChild(el);
  };
  try {
    var mm = function (q) {
      return !!(window.matchMedia && window.matchMedia(q).matches);
    };
    var app = mm('(display-mode: standalone)') || mm('(display-mode: fullscreen)') || mm('(display-mode: minimal-ui)') || navigator.standalone === true;
    if (!app || /[?&]do=/.test(location.search) || /^#j=/.test(location.hash)) return gone();
    if (sessionStorage.getItem('ct_intro')) return gone();
    sessionStorage.setItem('ct_intro', '1');
    var d = new Date();
    var key = d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate() + '|' + '__BUILD__';
    var seen = localStorage.getItem('ct_intro');
    localStorage.setItem('ct_intro', key);
    var mode = mm('(prefers-reduced-motion: reduce)') ? 'reduced' : seen === key ? 'short' : 'full';
    var W = window.innerWidth,
      H = window.innerHeight;
    if (!(W > 0 && H > 0)) return gone();
    var lw = Math.min(0.55 * Math.min(W, H), 320); // the logo: 55 % of the shorter side, at most 320 px
    el.style.setProperty('--lw', lw.toFixed(1) + 'px');
    el.style.setProperty('--g1', (lw * 0.12).toFixed(1) + 'px');
    el.style.setProperty('--g2', (lw * 0.21).toFixed(1) + 'px');
    el.classList.add(mode); // shown from here: the layout below is measured on it
    var r = el.querySelector('.ib-logo').getBoundingClientRect();
    var u = r.width / 838.7; // px per unit of the logo's drawing
    // where the X with its line stands in the logo, and where it starts: in the middle of the screen
    el.style.setProperty('--dx', (W / 2 - (r.left + 0.8565 * r.width)).toFixed(1) + 'px');
    el.style.setProperty('--dy', (H * 0.48 - (r.top + 0.498 * r.height)).toFixed(1) + 'px');
    // as big as Android's splash shows it (a third of a phone's width; on a laptop window, of its height), then as big
    // as the screen allows
    var s1 = Math.min((0.8 * W) / (240.7 * u), (0.46 * H) / (206.1 * u));
    el.style.setProperty('--s0', ((0.31 * Math.min(W, H)) / (240.7 * u)).toFixed(3));
    el.style.setProperty('--s1', s1.toFixed(3));
    // the line, struck from edge to edge along its own slant
    var a = (42.59 * Math.PI) / 180,
      half = Math.min(W / 2 / Math.cos(a), H / 2 / Math.sin(a));
    el.style.setProperty('--k', ((2.3 * half) / (304.5 * u * s1)).toFixed(3));
    el.addEventListener('click', function () {
      el.classList.add('skip');
    });
    el.addEventListener('animationend', function (e) {
      if (e.target === el) gone();
    });
    // whatever happens to the animations (a page in the background does not run them), it never stays in the way
    setTimeout(gone, mode === 'full' ? 4500 : 2500);
  } catch (e) {
    gone();
  }
})();
