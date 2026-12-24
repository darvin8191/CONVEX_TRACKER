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
      .map((k) => (gangSkills(g).find((x) => x.k === k) || { l: k }).l + ' ' + num((a.c || {})[k] || 0) + (otOf(a, k) ? ' + OT ' + otTxt(otOf(a, k)) : ''))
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
/** `oh` = OT hours as worked and `way` = how they count (08c-ot.js); without them the day's OT stays as it was. */
function setAtt(labId, v, oh, way) {
  const site = curSite();
  if (!site) return;
  const d = UI.date;
  const again = () => setAtt(labId, v, oh, way);
  if (attClosed(site, d, again)) return;
  const lab = S.rec.get(labId);
  const g = lab && lab.g ? gangOf(lab.g) : null;
  const o = (Number(v) || 0) > 0 || (oh !== undefined && oh > 0) ? otherKindOn(g, d, 'names') : null;
  if (o) return kindClash(g, d, o, again);
  const id = labId + '_' + d;
  const ex = S.rec.get(id);
  const r = Object.assign({}, ex && ex.t === 'att' ? ex : { id, t: 'att', l: labId }, { s: site.id, d, v, x: false });
  if (ex && ex.x) {
    delete r.oh; // a line taken out earlier and filled again does not bring back its old OT hours
    delete r.om;
  }
  if (oh !== undefined) otPut(r, oh, way, otSure(way, g)); // OT hours stay as they were when only P / ½ changes
  putLocal(r);
}
/** A gang counted by heads: how many of each skill came, and their OT hours in all as they count, with the note of how
 *  ({kar: 3}, {kar: 6}, {}); see 08c-ot.js. */
function setGangAtt(gid, c, oh, om) {
  const site = curSite();
  if (!site) return;
  const d = UI.date;
  const again = () => setGangAtt(gid, c, oh, om);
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
  if (om && Object.keys(om).length) r.om = om;
  else delete r.om;
  putLocal(r);
}
function gangAttOn(gid, d) {
  const r = S.rec.get(gid + '_' + d);
  return r && r.t === 'att' && !r.x ? r : null;
}
/** How far back "the last time" is looked for: a month, so a gang that was off for a week or two still finds its day. */
const LAST_DAYS = 31;
/**
 * Fills the open gang's day in one tap. Nothing already marked on this day is changed, and the toast can undo it.
 *  - "✓ બધા P" (no `mode`): P for every labourer of the gang (or of the site) not marked yet.
 *  - "↺ ગઈ વખત જેવી" (`mode` 'last'): each of them as he was on the gang's last day with hajri before this one: P, ½,
 *    1½ or 2. OT hours are not copied (they belong to one day). Who was not present on that day (absent, or not in
 *    the gang yet) stays unmarked, which is A.
 * A head-count gang gets the counts of its last day with heads either way ("↺ ગઈ વખત જેટલા").
 */
function allPresent(scope, mode) {
  const site = curSite();
  if (!site) return;
  const d = UI.date;
  const last = mode === 'last';
  if (attClosed(site, d, () => allPresent(scope, mode))) return;
  const made = [];
  let mixed = 0, // gangs / labourers left out: that day is filled the other way already (one kind a day)
    gone = 0, // "as last time": not present on the day copied from, so left unmarked
    from = '', // the day copied from
    noPrev = 0; // a gang with nothing to copy from within LAST_DAYS
  const gangs = scope === LOOSE ? [] : gangsForSite(site.id).filter((g) => g.act !== false && (!scope || g.id === scope));
  const labs = labsForSite(site.id).filter((l) => (scope === LOOSE ? !l.g || !gangOf(l.g) : !scope ? true : l.g === scope));
  for (const g of gangs) {
    if (g.md !== 'count' || gangAttOn(g.id, d)) continue;
    if (otherKindOn(g, d, 'count')) {
      mixed++;
      continue;
    }
    let prev = null;
    for (let i = 1; i <= LAST_DAYS && !prev; i++) {
      const a = gangAttOn(g.id, addDays(d, -i));
      if (a && a.c && Object.keys(a.c).some((k) => Number(a.c[k]) > 0)) prev = a; // a day it came (a day of 0 heads is skipped)
    }
    if (!prev) {
      noPrev++;
      continue;
    }
    if (!from || prev.d > from) from = prev.d;
    const id = g.id + '_' + d;
    const ex = S.rec.get(id);
    made.push({ id, prev: ex ? Object.assign({}, ex) : null });
    const r = Object.assign({}, ex && ex.t === 'att' ? ex : { id, t: 'att', g: g.id }, { s: site.id, d, c: Object.assign({}, prev.c), x: false });
    delete r.oh; // a line taken out earlier and filled again does not bring back its old OT hours
    delete r.om;
    putLocal(r, { silent: true });
  }
  const named = labs.filter((l) => !(l.g && gangOf(l.g) && (gangOf(l.g).md === 'count' || gangOf(l.g).act === false))); // not counted by heads, not a stopped gang
  // "as last time": the last day before this one on which any of them had hajri here
  let src = '';
  if (last && named.length)
    for (let i = 1; i <= LAST_DAYS && !src; i++) {
      const dd = addDays(d, -i);
      if (
        named.some((l) => {
          const a = attOn(l.id, dd);
          return !!a && a.s === site.id && a.v > 0;
        })
      )
        src = dd;
    }
  if (last && named.length && !src) noPrev++;
  for (const l of named) {
    if (attOn(l.id, d)) continue;
    if (l.g && otherKindOn(gangOf(l.g), d, 'names')) {
      mixed++;
      continue;
    }
    let v = 1;
    if (last) {
      if (!src) continue;
      const p = attOn(l.id, src);
      if (!p || p.s !== site.id || !(p.v > 0)) {
        gone++;
        continue;
      }
      v = p.v;
      from = src;
    } else if (l.k === 'G') {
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
    const r = Object.assign({}, ex && ex.t === 'att' ? ex : { id, t: 'att', l: l.id }, { s: site.id, d, v, x: false });
    delete r.oh; // a line taken out earlier and filled again does not bring back its old OT hours
    delete r.om;
    putLocal(r, { silent: true });
  }
  render();
  const heads = made.length && !made.some((m) => S.rec.get(m.id) && S.rec.get(m.id).l); // only head counts were written
  const said = !made.length
    ? ''
    : heads
      ? fmtD(from) + ' જેટલા માણસ ભર્યા'
      : last
        ? fmtD(from) + ' જેવી હાજરી: ' + made.length + ' ભરાઈ' + (gone ? ' · ' + gone + ' ત્યારે ગેરહાજર' : '')
        : made.length + ' હાજરી ભરાઈ';
  if (made.length)
    toast(said + (mixed ? ' (બીજી રીતે ભરેલી ' + mixed + ' ગેંગ / મજૂર છોડ્યા)' : ''), () => {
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
  else
    toast(
      mixed
        ? 'આ દિવસે બીજી રીતે ભરેલી હાજરી છે — એક દિવસે એક જ રીત'
        : noPrev
          ? 'આ દિવસ પહેલાંના ' + LAST_DAYS + ' દિવસમાં હાજરી મળી નથી' + (last ? ' — "✓ બધા P" વાપરો' : ' — માણસ ગણીને ભરો')
          : 'બધાની હાજરી પહેલેથી ભરેલી છે',
    );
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
