/* quick upad from hajri */
function sheetUpad(labId) {
  const l = S.rec.get(labId);
  if (!l) return;
  sheetTx({ t: 'upad', l: labId, d: UI.view === 'hajri' && !UI.grid ? UI.date : todayISO(), s: UI.site || l.s });
}
/** One amount of kharchi to many labourers at once: the members of a gang paid one by one, or the labourers in no gang. */
function sheetKharchi(scope) {
  const site = curSite();
  if (!site) return;
  const labs = (scope === LOOSE ? labsForSite(site.id).filter((l) => !l.g || !gangOf(l.g)) : gangMembers(scope)).filter((l) => l.act !== false);
  const d = UI.date;
  const ps = payersForSite(site.id);
  const p0 = myPool() || (ps[0] || {}).id;
  const anyIn = labs.some((l) => attHajri(attOn(l.id, d)) > 0);
  const body =
    '<div class="fld"><label>દરેકને રકમ ₹</label><input class="inp amt num" id="k-a" inputmode="decimal" value="" placeholder="500" autofocus></div>' +
    (isMember()
      ? ''
      : '<div class="fld"><label>કોણે આપ્યા</label><div class="chipwrap" id="k-p">' +
        ps.map((p) => '<button class="chip' + (p.id === p0 ? ' on' : '') + '" data-p="' + p.id + '">' + esc(p.n) + '</button>').join('') +
        '</div></div>') +
    '<div class="fld"><label>Cash / Bank / UPI</label><div class="chipwrap" id="k-m">' +
    MODES.map((m, i) => '<button class="chip' + (i === 0 ? ' on' : '') + '" data-m="' + m[0] + '">' + m[1] + '</button>').join('') +
    '</div></div>' +
    '<div class="fld"><label>કોને (' +
    fmtD(d) +
    ')</label><div class="list">' +
    labs
      .map((l) => {
        const h = attHajri(attOn(l.id, d));
        return (
          '<label class="it" style="cursor:pointer"><input type="checkbox" data-l="' +
          l.id +
          '"' +
          (h > 0 || !anyIn ? ' checked' : '') +
          ' style="width:24px;height:24px"><div class="main"><div class="t1">' +
          esc(l.n) +
          '</div><div class="t2">' +
          (h > 0 ? 'હાજરી ' + num(h) : 'ગેરહાજર') +
          '</div></div></label>'
        );
      })
      .join('') +
    '</div></div><div class="err" id="k-err"></div>';
  openSheet('બધાને ખર્ચી', body, '<button class="btn pri grow" data-act="kharchi-save">Save</button>', {
    onMount(ov) {
      ov.addEventListener('click', (e) => {
        const p = e.target.closest('[data-p]');
        if (p) $$('#k-p .chip', ov).forEach((x) => x.classList.toggle('on', x === p));
        const m = e.target.closest('[data-m]');
        if (m) $$('#k-m .chip', ov).forEach((x) => x.classList.toggle('on', x === m));
      });
    },
  });
}
function saveKharchi() {
  const ov = topSheet();
  if (isMember() && isLockedDay(UI.site, UI.date)) return void ($('#k-err', ov).textContent = BLOCK_WHY.locked);
  const a = Math.round(evalAmt($('#k-a', ov).value) * 100) / 100; // to the paisa, like every other amount
  if (!(a > 0)) {
    $('#k-err', ov).textContent = 'રકમ લખો' + commaHint($('#k-a', ov).value);
    return;
  }
  const p = isMember() ? me().payer || '' : ($('#k-p .on', ov) || { dataset: {} }).dataset.p;
  const m = ($('#k-m .on', ov) || { dataset: {} }).dataset.m || 'cash';
  if (!p && !isMember()) {
    $('#k-err', ov).textContent = 'કોણે આપ્યા — પસંદ કરો';
    return;
  }
  const ids = $$('input[type=checkbox]:checked', ov).map((x) => x.dataset.l);
  if (!ids.length) {
    $('#k-err', ov).textContent = 'કોઈ મજૂર પસંદ નથી';
    return;
  }
  if (!isMember() || can('upad')) {
    // above the advance limit of some of them: said once, saved on the second tap (as for a single advance)
    const over = ids.filter((l) => a > upadLimit(l).limit);
    const key = a + '|' + ids.join();
    if (over.length && ov.dataset.overOk !== key) {
      ov.dataset.overOk = key;
      $('#k-err', ov).textContent = over.length + ' મજૂરની limit થી વધારે (' + over.slice(0, 3).map((l) => nameOf(l)).join(', ') + (over.length > 3 ? '…' : '') + ') — છતાં નોંધવું હોય તો ફરી Save દબાવો.';
      return;
    }
  }
  const made = [];
  for (const l of ids) {
    const r = { id: newId('t'), t: 'upad', d: UI.date, a, s: UI.site, p, m, l, n: 'ખર્ચી' };
    putLocal(r, { silent: true });
    made.push(r);
  }
  closeSheet();
  render();
  toast(ids.length + ' મજૂરને ' + money(a) + ' ખર્ચી નોંધી', () => {
    for (const r of made) putLocal(Object.assign({}, r, { x: true }), { silent: true });
    render();
    toast('Undo થયું');
  });
}
function sheetSettle(labId) {
  const a = labStats(labId);
  sheetTx({ t: 'settle', l: labId, a: a.baki > 0 ? String(Math.round(a.baki)) : '', d: todayISO(), s: UI.site, n: 'Hisab puro' });
}
