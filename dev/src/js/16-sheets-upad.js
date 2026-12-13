/* quick upad from hajri */
function sheetUpad(labId) {
  const l = S.rec.get(labId);
  if (!l) return;
  sheetTx({ t: 'upad', l: labId, d: UI.view === 'hajri' && !UI.grid ? UI.date : todayISO(), s: UI.site || l.s });
}
function sheetKharchi() {
  const site = curSite();
  if (!site) return;
  const labs = labsForSite(site.id);
  const d = UI.date;
  const ps = payers();
  const body =
    '<div class="fld"><label>દરેકને રકમ ₹</label><input class="inp amt num" id="k-a" inputmode="decimal" value="1000" autofocus></div><div class="fld"><label>કોણે આપ્યા</label><div class="chipwrap" id="k-p">' +
    ps.map((p, i) => '<button class="chip' + (i === 0 ? ' on' : '') + '" data-p="' + p.id + '">' + esc(p.n) + '</button>').join('') +
    '</div></div><div class="fld"><label>Cash / Bank / UPI</label><div class="chipwrap" id="k-m">' +
    MODES.map((m, i) => '<button class="chip' + (i === 0 ? ' on' : '') + '" data-m="' + m[0] + '">' + m[1] + '</button>').join('') +
    '</div></div>' +
    '<div class="fld"><label>કોને (' +
    fmtD(d) +
    ')</label><div class="list">' +
    labs
      .map((l) => {
        const a = attOn(l.id, d);
        const on = a && a.v > 0;
        return (
          '<label class="it" style="cursor:pointer"><input type="checkbox" data-l="' +
          l.id +
          '"' +
          (on || !a ? ' checked' : '') +
          ' style="width:24px;height:24px"><div class="main"><div class="t1">' +
          esc(l.n) +
          '</div><div class="t2">' +
          (a ? 'હાજરી ' + num(a.v) : 'હાજરી ભરાઈ નથી') +
          '</div></div></label>'
        );
      })
      .join('') +
    '</div></div><div class="err" id="k-err"></div>';
  openSheet('બધાને kharchi', body, '<button class="btn pri grow" data-act="kharchi-save">Save</button>', {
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
  const a = evalAmt($('#k-a', ov).value);
  if (!(a > 0)) {
    $('#k-err', ov).textContent = 'રકમ લખો';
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
  const made = [];
  for (const l of ids) {
    const r = { id: newId('t'), t: 'upad', d: UI.date, a, s: UI.site, p, m, l, n: 'kharchi' };
    putLocal(r, { silent: true });
    made.push(r);
  }
  closeSheet();
  render();
  toast(ids.length + ' મજૂરને ' + money(a) + ' kharchi નોંધી', () => {
    for (const r of made) putLocal(Object.assign({}, r, { x: true }), { silent: true });
    render();
    toast('Undo થયું');
  });
}
function sheetSettle(labId) {
  const a = labStats(labId);
  sheetTx({ t: 'settle', l: labId, a: a.baki > 0 ? String(Math.round(a.baki)) : '', d: todayISO(), s: UI.site, n: 'Hisab puro' });
}
