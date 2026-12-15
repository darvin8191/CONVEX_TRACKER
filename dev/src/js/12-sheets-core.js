/* ---------- sheets (modals) ---------- */
let sheetSeq = 0;
function openSheet(title, body, foot, opts) {
  opts = opts || {};
  const root = $('#sheets');
  const id = 'sh' + ++sheetSeq;
  const ov = document.createElement('div');
  ov.className = 'ov';
  ov.id = id;
  ov.innerHTML =
    '<div class="sh" role="dialog" aria-modal="true"><div class="sh-h"><h3>' +
    esc(title) +
    '</h3>' +
    (opts.a4 ? '<button class="ico a4" data-act="a4" aria-label="A4 માં જુઓ, print કે PDF" title="A4 — જુઓ / Print / PDF">' + icon('printer') + '<span>A4</span></button>' : '') +
    '<button class="ico" data-act="sheet-close" aria-label="બંધ કરો">' +
    icon('x') +
    '</button></div><div class="sh-b">' +
    body +
    '</div>' +
    (foot ? '<div class="sh-f">' + foot + '</div>' : '') +
    '</div>';
  // The second tap of a double tap lands in the form the first one opened: on a chip, the date, an account. A tap at the
  // same spot within 0.45 s of opening is not acted on (it used to change the type, item or account without a word).
  // (Anything typed in between makes the next tap a deliberate one.)
  const op = UI.tapAt && performance.now() - UI.tapAt.t < 1000 ? UI.tapAt : null;
  ov.addEventListener('input', () => (ov.typed = true), true);
  // A form's message line ("…-err", at the end of the form) is brought into view when something is written in it: on a
  // phone it is below the fold, and a Save that only wrote a message there looked as if nothing had happened (a second
  // tap then answered a question the user never saw).
  if (window.MutationObserver)
    new MutationObserver((ms) => {
      for (const m of ms) {
        const el = m.target.nodeType === 1 ? m.target : m.target.parentElement;
        if (el && el.matches('.err[id]') && el.textContent.trim()) {
          try {
            el.scrollIntoView({ block: 'nearest' });
          } catch (e) {}
          return;
        }
      }
    }).observe(ov, { childList: true, characterData: true, subtree: true });
  if (op) {
    const t0 = performance.now();
    let first = true; // only the first tap in the new form can be the second half of a double tap
    ov.addEventListener(
      'click',
      (e) => {
        if (!first) return;
        first = false;
        if (!ov.typed && performance.now() - t0 < 450 && Math.abs(e.clientX - op.x) < 32 && Math.abs(e.clientY - op.y) < 32) {
          e.stopImmediatePropagation();
          e.preventDefault();
        }
      },
      true,
    );
  }
  ov.addEventListener('click', (e) => {
    if (e.target !== ov || opts.noDismiss) return;
    // something typed in it is not thrown away by a tap beside the form (✕ closes it)
    if (ov.typed) return toast('ભરેલું form બંધ કરવું હોય તો ઉપર ✕ દબાવો');
    closeSheet();
  });
  root.appendChild(ov);
  if (opts.a4) ov.a4 = opts.a4; // true = print the sheet as it stands; a function = the papers it offers
  UI.sheets.push({ id, el: ov, opts });
  if (opts.onMount) opts.onMount(ov);
  fitKpis(ov);
  const f = $('[autofocus]', ov);
  if (f)
    setTimeout(() => {
      try {
        if (ov.contains(document.activeElement)) return; // already typing in another box of this sheet: keep it there
        f.focus();
      } catch (e) {}
    }, 50);
  return ov;
}
function closeSheet() {
  const s = UI.sheets.pop();
  if (!s) return;
  if (s.el) s.el.remove();
  if (s.opts.onClose) s.opts.onClose();
}
function closeAllSheets() {
  while (UI.sheets.length) closeSheet();
  $$('#sheets .ov').forEach((x) => x.remove());
}
function topSheet() {
  const s = UI.sheets[UI.sheets.length - 1];
  return s ? s.el : null;
}
let toastTimer = null;
function toast(msg, undo) {
  const root = $('#toasts');
  root.innerHTML = '<div class="toast" role="status"><span>' + esc(msg) + '</span>' + (undo ? '<button data-act="toast-undo">UNDO</button>' : '') + '</div>';
  clearTimeout(toastTimer);
  UI.undo = undo || null;
  toastTimer = setTimeout(
    () => {
      root.innerHTML = '';
      UI.undo = null;
    },
    undo ? 7000 : 3500,
  );
}
