/* ---------- attendance actions ---------- */
function attClosed(site, d) {
  if (isMember() && isLockedDay(site.id, d)) return toast(BLOCK_WHY.locked), true;
  return false;
}
function setAtt(labId, v, oh) {
  const site = curSite();
  if (!site) return;
  const d = UI.date;
  if (attClosed(site, d)) return;
  const id = labId + '_' + d;
  const ex = S.rec.get(id);
  const r = Object.assign({}, ex && ex.t === 'att' ? ex : { id, t: 'att', l: labId }, { s: site.id, d, v, x: false });
  if (oh !== undefined) {
    if (oh > 0) r.oh = oh;
    else delete r.oh; // OT hours stay as they were when only P / ½ changes
  }
  putLocal(r);
}
/** A gang counted by heads: how many of each skill came, and their OT hours in all ({kar: 3}, {kar: 6}). */
function setGangAtt(gid, c, oh) {
  const site = curSite();
  if (!site) return;
  const d = UI.date;
  if (attClosed(site, d)) return;
  const id = gid + '_' + d;
  const ex = S.rec.get(id);
  const r = Object.assign({}, ex && ex.t === 'att' ? ex : { id, t: 'att', g: gid }, { s: site.id, d, c, x: false });
  if (oh && Object.keys(oh).length) r.oh = oh;
  else delete r.oh;
  putLocal(r);
}
function gangAttOn(gid, d) {
  const r = S.rec.get(gid + '_' + d);
  return r && r.t === 'att' && !r.x ? r : null;
}
/** "✓ બધા હાજર": P for every labourer of the open gang (or of the site) not marked yet; a head-count gang gets the
 *  counts of its last day (within a week). */
function allPresent(scope) {
  const site = curSite();
  if (!site) return;
  const d = UI.date;
  if (attClosed(site, d)) return;
  const made = [];
  const gangs = scope === '_loose' ? [] : gangsForSite(site.id).filter((g) => g.act !== false && (!scope || g.id === scope));
  const labs = labsForSite(site.id).filter((l) => (scope === '_loose' ? !l.g || !gangOf(l.g) : !scope ? true : l.g === scope));
  for (const g of gangs) {
    if (g.md !== 'count' || gangAttOn(g.id, d)) continue;
    let last = null;
    for (let i = 1; i <= 7 && !last; i++) last = gangAttOn(g.id, addDays(d, -i));
    if (!last || !last.c) continue;
    const id = g.id + '_' + d;
    const ex = S.rec.get(id);
    made.push({ id, prev: ex ? Object.assign({}, ex) : null });
    putLocal(Object.assign({}, ex && ex.t === 'att' ? ex : { id, t: 'att', g: g.id }, { s: site.id, d, c: Object.assign({}, last.c), x: false }), { silent: true });
  }
  for (const l of labs) {
    if (attOn(l.id, d)) continue;
    if (l.g && gangOf(l.g) && (gangOf(l.g).md === 'count' || gangOf(l.g).act === false)) continue; // counted by heads, or a gang that is not working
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
    toast(made.length + ' હાજરી ભરાઈ', () => {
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
