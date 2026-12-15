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
  ov.addEventListener('click', (e) => {
    if (e.target === ov && !opts.noDismiss) closeSheet();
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
