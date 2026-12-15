/* party */
function sheetParty(id, kind, after) {
  const p = id ? S.rec.get(id) : { n: '', k: kind || 'vendor', ph: '', note: '' };
  const isNew = !id;
  const body =
    '<div class="fld"><label>નામ</label><input class="inp" id="p-n" value="' +
    esc(p.n) +
    '" placeholder="દા.ત. Meman NS Enterprise" autofocus></div>' +
    (isMember()
      ? '<input type="hidden" id="p-mk" value="' + (p.k === 'lender' && can('loan') ? 'lender' : 'vendor') + '">' // a user adds suppliers, and lenders if he has "ઉછીના"
      : '<div class="fld"><label>પ્રકાર</label><div class="chipwrap" id="p-k">' +
        PKINDS.map((k) => '<button class="chip' + (p.k === k[0] ? ' on' : '') + '" data-k="' + k[0] + '">' + k[1] + '</button>').join('') +
        '</div></div>') +
    '<div class="fld"><label>Phone (optional)</label><input class="inp" id="p-ph" inputmode="tel" value="' +
    esc(p.ph || '') +
    '"></div><div class="err" id="p-err"></div>';
  openSheet(
    isNew ? 'નવી પાર્ટી' : 'પાર્ટી edit',
    body,
    '<button class="btn pri grow" data-act="party-save" data-id="' +
      (id || '') +
      '">Save</button>' +
      (!isNew && !isMember() ? '<button class="btn danger" data-act="party-del" data-id="' + id + '">Delete</button>' : ''),
    {
      onMount(ov) {
        ov.after = after;
        ov.addEventListener('click', (e) => {
          const b = e.target.closest('[data-k]');
          if (b) $$('#p-k .chip', ov).forEach((x) => x.classList.toggle('on', x === b));
        });
      },
    },
  );
}
function saveParty(id) {
  const ov = topSheet();
  const n = $('#p-n', ov).value.trim();
  if (!n) {
    $('#p-err', ov).textContent = 'નામ લખો';
    return;
  }
  const dup = sameName(parties(), n, id);
  if (dup && ov.dataset.dupOk !== n) {
    ov.dataset.dupOk = n; // a second tap on Save with the same name goes through
    $('#p-err', ov).textContent = '"' + dup.n + '" નામની પાર્ટી પહેલેથી છે — બીજી બનાવશો તો હિસાબ બે ખાતામાં વહેંચાશે. એ જ પાર્ટી હોય તો આ બંધ કરી જૂની વાપરો; અલગ હોય તો નામમાં ગામ / નંબર ઉમેરો. છતાં નોંધવી હોય તો ફરી Save દબાવો.';
    return;
  }
  const k = ($('#p-k .on', ov) || { dataset: { k: 'vendor' } }).dataset.k;
  const mk = $('#p-mk', ov) ? $('#p-mk', ov).value : 'vendor';
  const r = Object.assign({}, id ? S.rec.get(id) : { id: newId('p'), t: 'party' }, { n, k: isMember() ? (id ? S.rec.get(id).k : mk) : k, ph: $('#p-ph', ov).value.trim() });
  putLocal(r, { silent: true });
  const after = ov.after;
  closeSheet();
  if (after) after(r);
  else render();
  toast(id ? 'પાર્ટી update' : 'પાર્ટી ઉમેરાઈ');
}
