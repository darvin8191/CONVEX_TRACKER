/* ---------- attendance actions ---------- */
function attClosed(site, d) {
  if (isMember() && isLockedDay(site.id, d)) return toast(BLOCK_WHY.locked), true;
  return false;
}
function setAtt(labId, v) {
  const site = curSite();
  if (!site) return;
  const d = UI.date;
  if (attClosed(site, d)) return;
  const id = labId + '_' + d;
  const ex = S.rec.get(id);
  const r = Object.assign({}, ex && ex.t === 'att' ? ex : { id, t: 'att', l: labId }, { s: site.id, d, v, x: false });
  putLocal(r);
}
function allPresent() {
  const site = curSite();
  if (!site) return;
  const d = UI.date;
  if (attClosed(site, d)) return;
  const made = [];
  for (const l of labsForSite(site.id)) {
    if (attOn(l.id, d)) continue;
    let v = 1;
    if (l.k === 'G') {
      for (let i = 1; i <= 7; i++) {
        const p = attOn(l.id, addDays(d, -i));
        if (p && p.v > 0) {
          v = p.v;
          break;
        }
      }
    }
    const id = l.id + '_' + d;
    const ex = S.rec.get(id);
    made.push({ id, prev: ex ? Object.assign({}, ex) : null });
    putLocal(Object.assign({}, ex && ex.t === 'att' ? ex : { id, t: 'att', l: l.id }, { s: site.id, d, v, x: false }), { silent: true });
  }
  render();
  if (made.length)
    toast(made.length + ' મજૂર હાજર (P)', () => {
      for (const m of made) {
        if (m.prev) putLocal(m.prev, { silent: true });
        else {
          const r = S.rec.get(m.id);
          if (r) putLocal(Object.assign({}, r, { x: true }), { silent: true });
        }
      }
      render();
      toast('Undo થયું');
    });
  else toast('બધાની હાજરી પહેલેથી ભરેલી છે');
}
function sheetAttNum(labId) {
  const l = S.rec.get(labId);
  const a = attOn(labId, UI.date);
  openSheet(
    l.n + ' — head-count',
    '<div class="fld"><label>' +
      fmtD(UI.date, { day: true }) +
      ' — કેટલા માણસ (6.5 ચાલે)</label><input class="inp amt num" id="an-v" inputmode="decimal" value="' +
      (a ? a.v : '') +
      '" autofocus></div>',
    '<button class="btn pri grow" data-act="attnum-save" data-l="' + labId + '">Save</button>',
  );
}
