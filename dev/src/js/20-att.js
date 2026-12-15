/* ---------- attendance actions ---------- */
/**
 * Hajri may not be written now: a closed day (supervisor), or a day that has not come yet and was not confirmed for
 * this session (`retry` is the tap that was asked about: it runs after "હા").
 */
function attClosed(site, d, retry) {
  if (isMember() && isLockedDay(site.id, d)) return toast(BLOCK_WHY.locked), true;
  if (d > todayISO() && !(UI.futOk && UI.futOk[d])) return askFutureAtt(d, retry), true;
  return false;
}
/** Hajri of a day that has not come yet: asked once (a day opened by mistake with ›), then allowed for that day. */
function askFutureAtt(d, retry) {
  const ov = openSheet(
    'આવતી તારીખની હાજરી?',
    '<div class="warn">' +
      GDAY[parseISO(d).getDay()] +
      ' ' +
      fmtD(d, { year: true }) +
      ' હજી આવી નથી (આજે ' +
      fmtD(todayISO()) +
      '). આ દિવસની હાજરી અત્યારે ભરવી છે?</div><div class="note">ભૂલથી આગળનો દિવસ ખૂલ્યો હોય તો "↩ આજે જાઓ". "હા" પછી આ દિવસ માટે ફરી નહીં પૂછે.</div>',
    '<button class="btn pri grow" data-act="fut-yes">હા, ' + fmtD(d) + ' ની ભરવી છે</button><button class="btn" data-act="fut-today">↩ આજે જાઓ</button>',
  );
  ov.futD = d;
  ov.retry = retry || null;
}
/**
 * A gang's hajri of one day is of one kind: by names (each member's own line) or by heads (one line for the gang).
 * Both on one day count that day twice — it happens on the day a gang is switched between the two, after part of the
 * day was filled the other way. Returns the other kind's lines of that day, if any, for `want` = the kind about to be
 * written ('names' or 'count').
 */
function otherKindOn(g, d, want) {
  if (!g) return null;
  if (want === 'count') {
    const recs = gangMembers(g.id)
      .map((l) => attOn(l.id, d))
      .filter((a) => a && attHajri(a) > 0);
    return recs.length ? { kind: 'names', recs } : null;
  }
  const a = gangAttOn(g.id, d);
  return a && attHajri(a) > 0 ? { kind: 'count', recs: [a] } : null;
}
function otherKindText(g, o) {
  if (o.kind === 'count') {
    const a = o.recs[0];
    return attKeys(a)
      .map((k) => (gangSkills(g).find((x) => x.k === k) || { l: k }).l + ' ' + num((a.c || {})[k] || 0) + ((a.oh || {})[k] ? ' + OT ' + num(a.oh[k]) + ' ક.' : ''))
      .join(', ');
  }
  const t = o.recs.map((a) => nameOf(a.l) + ' ' + num(attHajri(a)));
  return t.slice(0, 5).join(', ') + (t.length > 5 ? ' … (' + t.length + ')' : '');
}
/** The other kind is there already: say so, and offer to take it out (to Recently deleted) and then do the tap. */
function kindClash(g, d, o, retry) {
  const ov = openSheet(
    'એક દિવસે એક જ રીત',
    '<div class="warn">' +
      fmtD(d) +
      ' એ ' +
      esc(g.n) +
      ' ની હાજરી <b>' +
      (o.kind === 'names' ? 'નામથી' : 'ગણતરીથી') +
      '</b> ભરેલી છે: ' +
      esc(otherKindText(g, o)) +
      '. બીજી રીતે પણ ભરો તો એ દિવસ બે વાર ગણાય.</div><div class="note">' +
      (o.kind === 'names' ? 'આ દિવસે ગણતરીથી ભરવી હોય તો નામવાળી હાજરી કાઢો' : 'આ દિવસે નામથી ભરવી હોય તો ગણતરીવાળી હાજરી કાઢો') +
      ' — એ Settings → Recently deleted માં રહે છે.</div>',
    '<button class="btn danger grow" data-act="kind-clear">' + (o.kind === 'names' ? 'નામવાળી હાજરી કાઢો' : 'ગણતરીવાળી હાજરી કાઢો') + '</button><button class="btn" data-act="sheet-close">રહેવા દો</button>',
  );
  ov.kindRecs = o.recs.map((a) => a.id);
  ov.retry = retry || null;
}
/** Takes out the lines of the other kind of a day (soft delete). */
function clearKind(ids) {
  for (const id of ids || []) {
    const r = S.rec.get(id);
    if (r && r.t === 'att' && !r.x) putLocal(Object.assign({}, r, { x: true }), { silent: true });
  }
}
function setAtt(labId, v, oh) {
  const site = curSite();
  if (!site) return;
  const d = UI.date;
  const again = () => setAtt(labId, v, oh);
  if (attClosed(site, d, again)) return;
  const lab = S.rec.get(labId);
  const g = lab && lab.g ? gangOf(lab.g) : null;
  const o = (Number(v) || 0) > 0 || (oh !== undefined && oh > 0) ? otherKindOn(g, d, 'names') : null;
  if (o) return kindClash(g, d, o, again);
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
  const again = () => setGangAtt(gid, c, oh);
  if (attClosed(site, d, again)) return;
  let heads = 0;
  for (const k of Object.keys(c || {})) heads += Number(c[k]) || 0;
  for (const k of Object.keys(oh || {})) heads += Number(oh[k]) || 0;
  const o = heads > 0 ? otherKindOn(gangOf(gid), d, 'count') : null;
  if (o) return kindClash(gangOf(gid), d, o, again);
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
  if (attClosed(site, d, () => allPresent(scope))) return;
  const made = [];
  let mixed = 0; // gangs left out: that day is filled the other way already (one kind a day)
  const gangs = scope === '_loose' ? [] : gangsForSite(site.id).filter((g) => g.act !== false && (!scope || g.id === scope));
  const labs = labsForSite(site.id).filter((l) => (scope === '_loose' ? !l.g || !gangOf(l.g) : !scope ? true : l.g === scope));
  for (const g of gangs) {
    if (g.md !== 'count' || gangAttOn(g.id, d)) continue;
    if (otherKindOn(g, d, 'count')) {
      mixed++;
      continue;
    }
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
    if (l.g && otherKindOn(gangOf(l.g), d, 'names')) {
      mixed++;
      continue;
    }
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
    toast(made.length + ' હાજરી ભરાઈ' + (mixed ? ' (બીજી રીતે ભરેલી ' + mixed + ' ગેંગ / મજૂર છોડ્યા)' : ''), () => {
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
  else toast(mixed ? 'આ દિવસે બીજી રીતે ભરેલી હાજરી છે — એક દિવસે એક જ રીત' : 'બધાની હાજરી પહેલેથી ભરેલી છે');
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
