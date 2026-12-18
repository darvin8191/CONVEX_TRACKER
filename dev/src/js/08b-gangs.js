/* ---------- હાજરી v1.2: કામ → ગેંગ (two rows of tabs), one page per gang ---------- */
const LOOSE = '_loose'; // labourers who are in no gang
function seeRates() {
  return !isMember() || can('upad') || can('rep');
}
/** A gang's or labourer's balance in words: "બાકી ₹…" (to be paid), or "વધારે અપાયા ₹…" when more was paid than earned. */
function bakiWords(v) {
  return v < 0 ? '<span class="exp">વધારે અપાયા ' + money(-v) + '</span>' : 'બાકી ' + money(v);
}
/** Work kinds with at least one gang at this site, each with its gangs; labourers in no gang as a last kind. A stopped
 *  gang (or labourer) still shows on the days it worked, so an old day reads the same as it did then. */
function hajriCats(site) {
  const d = UI.date;
  const gs = gangsForSite(site.id).filter((g) => g.act !== false || UI.hg === g.id || gangToday(g, d).marked);
  const used = new Map();
  for (const g of gs) {
    const k = g.wk || 'chut';
    used.set(k, (used.get(k) || []).concat(g));
  }
  const out = workCats()
    .filter((w) => used.has(w.k))
    .map((w) => ({ k: w.k, l: w.l, gs: used.get(w.k) }));
  for (const [k, list] of used) if (!out.some((x) => x.k === k)) out.push({ k, l: wkLabel(k), gs: list });
  const worked = (l) => {
    const a = attOn(l.id, d);
    return !!a && a.s === site.id;
  };
  const loose = labsAll().filter((l) => (!l.g || !gangOf(l.g)) && ((l.act !== false && (!l.s || l.s === site.id)) || worked(l)));
  if (loose.length) out.push({ k: LOOSE, l: 'ગેંગ વગરના', gs: [], loose });
  return out;
}
/** A gang on one day: hajri (heads + members, OT included), what that hajri makes (`e`), the part of it that counts
 *  (`ec`: nothing on a day the gang is paid by measurement), and whether anything was marked. */
function gangToday(g, d) {
  let h = 0,
    e = 0,
    marked = false;
  const ga = gangAttOn(g.id, d);
  if (ga) {
    marked = true;
    h += attHajri(ga);
    e += attEarn(ga);
  }
  for (const l of gangMembers(g.id)) {
    const a = attOn(l.id, d);
    if (a) {
      marked = true;
      h += attHajri(a);
      e += attEarn(a);
    }
  }
  e = Math.round(e * 100) / 100;
  return { h: Math.round(h * 1000) / 1000, e, ec: gangBasisOn(g, d) === 'mapa' ? 0 : e, marked };
}
/** The way a gang is paid, with its dated changes: "માપ પ્રમાણે → હાજરી પ્રમાણે (13 Dec થી)". */
function basisLabel(g) {
  const out = [];
  for (const x of ((g && g.bsl) || []).filter((y) => y && y.f).sort((a, b) => (a.f < b.f ? -1 : 1))) {
    const b = x.b === 'mapa' ? 'mapa' : 'att';
    if (!out.length || out[out.length - 1].b !== b) out.push({ f: x.f, b });
  }
  if (!out.length) return 'હાજરી પ્રમાણે';
  return out.map((x, i) => (x.b === 'mapa' ? 'માપ પ્રમાણે' : 'હાજરી પ્રમાણે') + (i && x.f > '2000-01-01' ? ' (' + fmtD(x.f) + ' થી)' : '')).join(' → ');
}
function tabChip(label, on, act, data) {
  return '<button class="chip' + (on ? ' on' : '') + '" data-act="' + act + '"' + Object.entries(data).map(([k, v]) => ' data-' + k + '="' + esc(v) + '"').join('') + '>' + label + '</button>';
}
function viewHajri() {
  const site = curSite();
  if (!site)
    return sites().length
      ? '<div class="card"><div class="empty"><b>હાજરી માટે એક site પસંદ કરો</b><button class="btn pri" data-act="sites">Site પસંદ કરો</button></div></div>'
      : needSite();
  if (UI.grid) return viewGrid(site);
  const d = UI.date,
    mem = isMember(),
    cAtt = can('att');
  const cats = hajriCats(site);
  if (UI.hw && !cats.some((c) => c.k === UI.hw)) UI.hw = '';
  const cat = cats.find((c) => c.k === UI.hw);
  if (cat && cat.k !== LOOSE && !cat.gs.some((g) => g.id === UI.hg)) UI.hg = cat.gs[0] ? cat.gs[0].id : '';
  const g = cat && cat.k !== LOOSE ? gangOf(UI.hg) : null;
  const dt = parseISO(d);
  let h =
    '<div class="datebar"><button class="nav" data-act="date" data-n="-1" aria-label="આગલો દિવસ">‹</button><button class="d" data-act="datepick">' +
    GDAY[dt.getDay()] +
    ' ' +
    fmtD(d, { year: true }) +
    '</button><button class="nav" data-act="date" data-n="1" aria-label="પછીનો દિવસ">›</button></div>' +
    (d !== todayISO() ? '<div class="chips" style="margin-top:6px"><button class="chip" data-act="datetoday">↩ આજે જાઓ</button>' + (d > todayISO() ? '<span class="small mut" style="align-self:center">આવતી તારીખ</span>' : '') + '</div>' : '') +
    (isLockedDay(site.id, d) ? '<div class="note">🔒 આ દિવસનો હિસાબ બંધ છે' + (mem ? ' — ફેરફાર owner જ કરી શકે' : ' — supervisor બદલી નહીં શકે') + '</div>' : '');
  // tabs: kind of work, then the gangs of that kind (with the day's hajri; nothing filled = absent = 0)
  h +=
    '<div class="chips tabs1">' +
    tabChip('બધા', !UI.hw, 'hw', { w: '' }) +
    cats.map((c) => tabChip(esc(c.l) + ' <span class="cnt">' + (c.k === LOOSE ? c.loose.length : c.gs.length) + '</span>', UI.hw === c.k, 'hw', { w: c.k })).join('') +
    (cAtt ? '<button class="chip add" data-act="gang-new" data-w="' + esc(UI.hw && UI.hw !== LOOSE ? UI.hw : '') + '">+ ગેંગ</button>' : '') +
    '</div>';
  if (cat && cat.k !== LOOSE)
    h +=
      '<div class="chips tabs2">' +
      cat.gs
        .map((x) => {
          const t = gangToday(x, d);
          return tabChip(esc(x.n) + ' · <span class="num">' + num(t.h) + '</span>', x.id === UI.hg, 'hg', { g: x.id, w: cat.k });
        })
        .join('') +
      '</div>';
  if (!cat) h += hajriOverview(site, cats, d);
  else if (cat.k === LOOSE) h += looseRows(site, cat.loose, d);
  else if (g) h += gangPage(g, d);
  return h;
}
function hajriOverview(site, cats, d) {
  const gangCats = cats.filter((c) => c.k !== LOOSE);
  const loose = cats.find((c) => c.k === LOOSE);
  const stopped = gangsForSite(site.id).filter((g) => g.act === false);
  if (!gangCats.length && !loose && stopped.length)
    // every gang of this site is stopped and nobody worked on this day: the gangs are still there, with their accounts
    return (
      dayKpis(site, d) +
      '<div class="card"><div class="note">આ દિવસે કોઈ હાજરી નથી. આ site ની બધી ગેંગ બંધ છે — જૂનો હિસાબ જોવા ગેંગ ખોલો (ફરી ચાલુ કરવા: ✏ → ચાલુ).</div><div class="list">' +
      stopped
        .map(
          (g) =>
            '<button class="it" data-act="hg" data-g="' +
            g.id +
            '" data-w="' +
            esc(g.wk || 'chut') +
            '"><div class="main"><div class="t1">' +
            esc(g.n) +
            ' <span class="tag exp">બંધ</span></div><div class="t2">' +
            esc(wkLabel(g.wk)) +
            (seeRates() ? ' · ' + bakiWords(gangStats(g.id).baki) : '') +
            '</div></div><span class="mut">›</span></button>',
        )
        .join('') +
      '</div></div>'
    );
  if (!gangCats.length && !loose)
    return (
      '<div class="card"><div class="empty"><b>હજી કોઈ ગેંગ નથી</b><div>દરેક ઠેકેદારની ગેંગ બનાવો (દા.ત. સેન્ટિંગ → મનુભાઈ). ગેંગ નામથી (દરેક મજૂર P / ½) કે ગણતરીથી (કારીગર 3, મજૂર 5) ભરાય.</div>' +
      (can('att') ? '<button class="btn pri" data-act="gang-new">+ ગેંગ બનાવો</button><button class="btn" data-act="lab-new">+ એકલો મજૂર</button>' : '') +
      '</div></div>'
    );
  if (!gangCats.length && !stopped.length) return looseRows(site, loose.loose, d); // no gang at this site yet: its labourers right here
  let n = 0;
  const listed = new Set(gangCats.flatMap((c) => c.gs.map((g) => g.id)));
  const hidden = stopped.filter((g) => !listed.has(g.id));
  const rows = gangCats
    .map((c) => {
      return (
        '<div class="sub">' +
        esc(c.l) +
        '</div><div class="list">' +
        c.gs
          .map((g) => {
            const t = gangToday(g, d);
            const st = seeRates() ? gangStats(g.id) : null;
            n++;
            return (
              '<button class="it" data-act="hg" data-g="' +
              g.id +
              '" data-w="' +
              esc(c.k) +
              '"><div class="main"><div class="t1">' +
              esc(g.n) +
              (g.act === false ? ' <span class="tag exp">બંધ</span>' : '') +
              '</div><div class="t2">' +
              (g.md === 'count' ? 'ગણતરીથી' : gangMembers(g.id).filter((l) => l.act !== false).length + ' મજૂર') +
              (g.pt && nameOf(g.pt) ? ' · ઠેકેદાર ' + esc(nameOf(g.pt)) : '') +
              (st ? ' · ' + bakiWords(st.baki) : '') +
              '</div></div><div class="amt num' +
              (t.h ? '' : ' mut') +
              '">' +
              num(t.h) +
              '</div></button>'
            );
          })
          .join('') +
        '</div>'
      );
    })
    .join('');
  return (
    dayKpis(site, d) +
    // no "fill every gang" here: a gang is filled on its own page, where its names are in sight
    (can('att') && n ? '<div class="chipwrap acts"><button class="chip" data-act="grid">▦ મહિનાનું grid</button></div>' : '') +
    rows +
    (loose
      ? '<div class="sub">ગેંગ વગરના</div><div class="list"><button class="it" data-act="hw" data-w="' +
        LOOSE +
        '"><div class="main"><div class="t1">એકલા મજૂર</div><div class="t2">' +
        loose.loose.length +
        ' મજૂર — કોઈ ગેંગમાં નથી</div></div><span class="small mut">ખોલો →</span></button></div>'
      : '') +
    (hidden.length
      ? '<div class="sub">બંધ ગેંગ</div><div class="chipwrap">' +
        hidden.map((g) => '<button class="chip" data-act="hg" data-g="' + g.id + '" data-w="' + esc(g.wk || 'chut') + '">' + esc(g.n) + '</button>').join('') +
        '</div>'
      : '')
  );
}
/** The whole site's day: every hajri marked here that day (stopped gangs, labourers in no gang included). */
function dayKpis(site, d) {
  let tH = 0,
    tE = 0;
  for (const r of S.rec.values())
    if (!r.x && r.t === 'att' && r.s === site.id && r.d === d) {
      tH += attHajri(r);
      if (earnCounts(r)) tE += attEarn(r);
    }
  tH = Math.round(tH * 1e6) / 1e6;
  tE = r2(tE);
  return (
    '<div class="kpis"><div class="kpi"><div class="l">હાજરી (માણસ-દિવસ)</div><div class="v num">' +
    num(tH) +
    '</div></div>' +
    (seeRates() ? '<div class="kpi"><div class="l">એ દિવસની મજૂરી</div><div class="v num">' + money(tE) + '</div></div>' : '') +
    '</div><div class="small mut" style="margin:-4px 2px 8px">જેની હાજરી ન ભરી હોય એ ગેરહાજર (A) ગણાય.</div>'
  );
}
function gangPage(g, d) {
  const mem = isMember(),
    cUp = can('upad'),
    rates = seeRates();
  const st = gangStats(g.id);
  const since = st.lastSettle ? gangStats(g.id, { from: addDays(st.lastSettle, 1) }) : null;
  const t = gangToday(g, d);
  const day = d === todayISO() ? 'આજની' : fmtD(d) + ' ની';
  let h =
    '<div class="card gcard"><div class="gh"><div class="grow"><b class="big">' +
    esc(g.n) +
    '</b>' +
    (g.act === false ? ' <span class="tag exp">બંધ</span>' : '') +
    '<div class="small mut">' +
    esc(wkLabel(g.wk)) +
    ' · ' +
    (g.md === 'count' ? 'ગણતરીથી' : 'નામથી') +
    ' · ' +
    (g.pm === 'member' ? 'પૈસા દરેક મજૂરને' : 'પૈસા ઠેકેદારને') +
    ' · હિસાબ ' +
    esc(basisLabel(g)) +
    (g.pt && nameOf(g.pt) ? ' · ઠેકેદાર ' + esc(nameOf(g.pt)) : '') +
    '</div></div>' +
    (can('att') ? '<button class="btn sm" data-act="gang-edit" data-g="' + g.id + '" aria-label="ગેંગ બદલો">✏</button>' : '') +
    '</div><div class="kpis"><div class="kpi"><div class="l">' +
    day +
    ' હાજરી</div><div class="v num">' +
    num(t.h) +
    '</div></div>' +
    (rates
      ? '<div class="kpi"><div class="l">' +
        day +
        (gangBasisOn(g, d) === 'mapa' ? ' હાજરીથી (ફક્ત સરખામણી)' : ' મજૂરી') +
        '</div><div class="v num">' +
        money(t.e) +
        '</div></div><div class="kpi"><div class="l">' +
        (since ? 'છેલ્લા હિસાબ (' + fmtD(st.lastSettle) + ') પછી કમાણી / ઉપાડ' : 'કુલ કમાણી / ઉપાડ') +
        '</div><div class="v num">' +
        money((since || st).earned) +
        ' / <span class="upad">' +
        money((since || st).upad) +
        '</span></div></div><div class="kpi"><div class="l">' +
        (st.baki < 0 ? 'વધારે અપાયા (કુલ)' : 'બાકી (કુલ)') +
        '</div><div class="v num ' +
        (st.baki >= 0 ? 'inc' : 'exp') +
        '">' +
        money(Math.abs(st.baki)) +
        '</div></div>'
      : '') +
    '</div>' +
    // both ways side by side once a measurement bill exists or the gang is on measurement: only the gang's way is in બાકી
    (rates && (st.byMapa || st.basis === 'mapa')
      ? '<div class="note">માપ પ્રમાણે ' +
        money(st.byMapa) +
        ' · હાજરી પ્રમાણે થાય ' +
        money(st.byAtt) +
        ' — ' +
        (/→/.test(basisLabel(g)) ? 'બાકીમાં દરેક દિવસ એ દિવસની રીત પ્રમાણે ગણાયો છે' : 'બાકી ' + (st.basis === 'mapa' ? 'માપ' : 'હાજરી') + ' પ્રમાણે ગણ્યું છે') +
        (st.byAtt > st.byMapa && st.basis === 'mapa' ? '. ઠેકેદારને ભાવમાં નુકસાન છે — ✏ → હિસાબ "હાજરી પ્રમાણે" (તારીખથી) કરી શકાય.' : '.') +
        '</div>'
      : '') +
    (cUp && g.pm !== 'member'
      ? '<div class="row"><button class="btn grow" data-act="gupad" data-g="' +
        g.id +
        '">ઉપાડ / ખર્ચી</button>' +
        (st.basis === 'mapa' || st.byMapa ? '<button class="btn grow" data-act="gmapa" data-g="' + g.id + '">+ માપ બિલ</button>' : '') +
        '<button class="btn grow" data-act="gsettle" data-g="' +
        g.id +
        '">હિસાબ ચૂકવ્યો</button></div>'
      : '') +
    // every advance / kharchi of the gang in one list (also those given to its members one by one)
    (rates ? '<button class="btn wide" style="margin-top:8px" data-act="gang-list" data-g="' + g.id + '">ઉપાડ યાદી · ' + gangMoney(g.id).length + '</button>' : '') +
    '</div>';
  h += kindWarn(g, d) + (g.md === 'count' ? countRows(g, d) : memberRows(g, d));
  return h;
}
/**
 * A gang's day filled the other way (before the gang was switched between names and heads): said, so the page does not
 * look empty. Filled both ways (on two phones, or before "one kind a day" was the rule): counted twice — said, with the fix.
 */
function kindWarn(g, d) {
  const cur = g.md === 'count' ? 'count' : 'names';
  const other = otherKindOn(g, d, cur); // the lines of the other kind
  if (!other) return '';
  const mine = otherKindOn(g, d, cur === 'count' ? 'names' : 'count'); // the lines of the gang's own kind
  const how = other.kind === 'names' ? 'નામથી' : 'ગણતરીથી';
  if (!mine) return '<div class="note" id="kindnote">આ દિવસની હાજરી ' + how + ' ભરેલી છે (' + esc(otherKindText(g, other)) + ') — એ ગણાય છે.</div>';
  return (
    '<div class="warn" id="kindwarn">⚠ આ દિવસે ' +
    esc(g.n) +
    ' ની હાજરી ' +
    how +
    ' પણ ભરેલી છે (' +
    esc(otherKindText(g, other)) +
    ') — બંને ગણાય છે, એટલે દિવસ બે વાર ગણાય. એક દિવસે એક જ રીત રાખો.' +
    (can('att') ? '<div class="chipwrap" style="margin-top:8px"><button class="btn sm danger" data-act="kind-fix" data-g="' + g.id + '">' + (other.kind === 'names' ? 'નામવાળી હાજરી કાઢો' : 'ગણતરીવાળી હાજરી કાઢો') + '</button></div>' : '') +
    '</div>'
  );
}
/** Advances, kharchi, final payments and measurement bills of a gang: on the gang and on its members; newest first. */
function gangMoney(gid) {
  const mem = new Set(gangMembers(gid).map((l) => l.id));
  const out = [];
  for (const r of S.rec.values()) if (!r.x && (r.t === 'upad' || r.t === 'settle' || r.t === 'mapa') && (r.g === gid || (r.l && mem.has(r.l)))) out.push(r);
  return out.sort((a, b) => (a.d < b.d ? 1 : a.d > b.d ? -1 : b.u - a.u));
}
/**
 * "ઉપાડ યાદી": the whole list of one gang's advances and kharchi (and final payments, measurement bills), month by month,
 * with the gang's totals on top — what the contractor's account is settled from. A row opens the entry; A4 gives the
 * gang's account on paper.
 */
function sheetGangList(gid) {
  const g = gangOf(gid);
  if (!g) return;
  const ov = openSheet('ઉપાડ યાદી — ' + g.n, gangListBody(gid), '', { a4: () => [['gang', 'ગેંગ ખાતું', () => docGang(gid)]] });
  ov.refresh = () => {
    if (gangOf(gid)) $('.sh-b', ov).innerHTML = gangListBody(gid); // an entry opened from the list and saved: the list follows
  };
}
function gangListBody(gid) {
  const ent = gangMoney(gid);
  const st = gangStats(gid);
  const mt = new Map();
  for (const r of ent) {
    const m = r.d.slice(0, 7);
    const t = mt.get(m) || { up: 0, se: 0 };
    if (r.t === 'upad') t.up = r2(t.up + r.a);
    else if (r.t === 'settle') t.se = r2(t.se + r.a);
    mt.set(m, t);
  }
  const chMap = challanCounts();
  let list = '',
    lastM = '';
  for (const r of ent) {
    const m = r.d.slice(0, 7);
    if (m !== lastM) {
      if (lastM) list += '</div>';
      lastM = m;
      const t = mt.get(m);
      list +=
        '<div class="dayhdr"><span>' +
        fmtYM(m) +
        '</span><span class="sp"></span>' +
        (t.up ? '<span class="upad num">ઉપાડ ' + money(t.up) + '</span>' : '') +
        (t.se ? '<span class="exp num">હિસાબ ' + money(t.se) + '</span>' : '') +
        '</div><div class="list">';
    }
    list += txLine(r, chMap);
  }
  if (lastM) list += '</div>';
  return (
    '<div class="kpis"><div class="kpi"><div class="l">કુલ ઉપાડ / ખર્ચી</div><div class="v num upad">' +
      money(st.upad) +
      '</div></div><div class="kpi"><div class="l">હિસાબ ચૂકવ્યો</div><div class="v num">' +
      money(st.settle) +
      '</div></div><div class="kpi"><div class="l">કમાણી</div><div class="v num">' +
      money(st.earned) +
      '</div></div><div class="kpi"><div class="l">' +
      (st.baki < 0 ? 'વધારે અપાયા (કુલ)' : 'બાકી (કુલ)') +
      '</div><div class="v num ' +
      (st.baki >= 0 ? 'inc' : 'exp') +
      '">' +
      money(Math.abs(st.baki)) +
      '</div></div></div>' +
      (ent.length ? list : '<div class="note">હજી કોઈ ઉપાડ / ખર્ચી નથી.</div>') +
      '<div class="small mut" style="margin-top:8px">' +
      ent.length +
      ' entries — entry પર tap કરી જોઈ / બદલી શકાય. ઉપર A4 માં આખું ગેંગ ખાતું (print / PDF, ઠેકેદારની સહી સાથે).</div>'
  );
}
/** One labourer's row: name and bhav, A / ½ / P / 1½ / 2, OT hours, and an advance button where he is paid himself. */
function labRow(l, d, withUpad) {
  const site = curSite();
  const a = attOn(l.id, d);
  const v = a ? a.v : null;
  const oh = a && a.oh ? a.oh : 0;
  const mem = isMember(),
    cAtt = can('att');
  const rate = rateOn(l, d);
  let up = 0;
  for (const r of S.rec.values()) if (!r.x && r.t === 'upad' && r.d === d && r.l === l.id) up += r.a || 0;
  let ctl;
  if (!cAtt) ctl = '<div class="pill" style="background:var(--soft)">' + (a ? num(attHajri(a)) : 'A') + '</div>';
  else if (l.k === 'G')
    ctl =
      '<div class="step"><button data-act="attstep" data-l="' +
      l.id +
      '" data-dv="-0.5" aria-label="ઘટાડો">−</button><button class="v' +
      (v ? '' : ' z') +
      '" data-act="attnum" data-l="' +
      l.id +
      '">' +
      num(v || 0) +
      '</button><button data-act="attstep" data-l="' +
      l.id +
      '" data-dv="0.5" aria-label="વધારો">+</button></div>';
  else
    ctl =
      '<div class="seg seg5">' +
      HAJRI_V.map(([x, tx]) => '<button class="' + (v === x ? (x === 0 ? 'a' : x === 0.5 ? 'h' : x === 1 ? 'p' : 'o') : v == null && x === 0 ? 'a0' : '') + '" data-act="att" data-l="' + l.id + '" data-v="' + x + '">' + tx + '</button>').join('') +
      '<button class="ot' + (oh ? ' on' : '') + '" data-act="atth" data-l="' + l.id + '">' + (oh ? '+' + num(oh) + ' ક.' : 'OT ક.') + '</button></div>';
  return (
    '<div class="lab"><button class="nm" data-act="lab-detail" data-l="' +
    l.id +
    '"><b>' +
    esc(l.n) +
    '</b><span class="num">' +
    (seeRates() ? (rate ? '₹' + NF.format(rate) + (l.k === 'G' ? '/head' : '/દિવસ') : mem ? '' : '<b class="exp">⚠ bhav બાકી</b>') : l.k === 'G' ? 'ગેંગ (head-count)' : 'મજૂર') +
    (a && oh ? ' · હાજરી ' + num(attHajri(a)) : '') +
    (a && site && a.s !== site.id ? ' · બીજી site' : '') +
    (a && a.rj ? ' · <b class="exp">⚠ cloud માં ગઈ નથી: ' + esc(REJ_WHY[a.rj] || a.rj) + '</b>' : '') +
    '</span></button>' +
    (withUpad && can('upad') ? '<button class="upbtn' + (up ? ' has' : '') + '" data-act="upad" data-l="' + l.id + '">' + (up ? 'ઉપાડ<br>' + money(up) : 'ઉપાડ') + '</button>' : '') +
    ctl +
    '</div>'
  );
}
function memberRows(g, d) {
  const ms = gangMembers(g.id).filter((l) => l.act !== false || attOn(l.id, d));
  const cAtt = can('att');
  return (
    (cAtt
      ? '<div class="chipwrap acts"><button class="chip" data-act="allpresent" data-scope="' +
        g.id +
        '">✓ બધા P</button>' +
        (ms.length ? '<button class="chip" data-act="aslast" data-scope="' + g.id + '">↺ ગઈ વખત જેવી</button>' : '') +
        (g.pm === 'member' && can('upad') && ms.length ? '<button class="chip" data-act="kharchi" data-scope="' + g.id + '">₹ બધાને ખર્ચી</button>' : '') +
        '<button class="chip" data-act="lab-new" data-g="' +
        g.id +
        '">+ મજૂર આ ગેંગમાં</button><button class="chip" data-act="grid">▦ મહિનાનું grid</button></div>'
      : '') +
    (ms.length
      ? '<div class="list">' + ms.map((l) => labRow(l, d, g.pm === 'member')).join('') + '</div>'
      : '<div class="card"><div class="empty"><b>આ ગેંગમાં હજી કોઈ મજૂર નથી</b><div>નામ ઉમેરો, પછી રોજ A / ½ / P / 1½ / 2 tap કરો. OT કલાકમાં લખો તો આપમેળે હાજરીમાં ઉમેરાય.</div>' +
        (cAtt ? '<button class="btn pri" data-act="lab-new" data-g="' + g.id + '">+ મજૂર ઉમેરો</button>' : '') +
        '</div></div>')
  );
}
function countRows(g, d) {
  const a = gangAttOn(g.id, d);
  const c = (a && a.c) || {},
    oh = (a && a.oh) || {};
  const cAtt = can('att');
  const rates = seeRates();
  const rows = gangSkills(g)
    .map((sk) => {
      const n = c[sk.k];
      const rate = skillRateOn(g, sk.k, d);
      return (
        '<div class="lab"><div class="nm"><b>' +
        esc(sk.l) +
        '</b><span class="num">' +
        (rates ? (rate ? '₹' + NF.format(rate) + '/દિવસ' : isMember() ? '' : '<b class="exp">⚠ bhav બાકી</b>') : '') +
        (oh[sk.k] ? ' · OT ' + num(oh[sk.k]) + ' કલાક' : '') +
        '</span></div>' +
        (cAtt
          ? '<div class="step"><button data-act="gcnt" data-g="' +
            g.id +
            '" data-k="' +
            sk.k +
            '" data-dv="-1" aria-label="ઘટાડો">−</button><button class="v' +
            (n ? '' : ' z') +
            '" data-act="gcntnum" data-g="' +
            g.id +
            '" data-k="' +
            sk.k +
            '">' +
            num(n || 0) +
            '</button><button data-act="gcnt" data-g="' +
            g.id +
            '" data-k="' +
            sk.k +
            '" data-dv="1" aria-label="વધારો">+</button><button class="ot' +
            (oh[sk.k] ? ' on' : '') +
            '" data-act="got" data-g="' +
            g.id +
            '" data-k="' +
            sk.k +
            '">' +
            (oh[sk.k] ? '+' + num(oh[sk.k]) + ' ક.' : 'OT ક.') +
            '</button></div>'
          : '<div class="pill" style="background:var(--soft)">' + num(n || 0) + '</div>') +
        '</div>'
      );
    })
    .join('');
  const t = gangToday(g, d);
  return (
    (cAtt ? '<div class="chipwrap acts"><button class="chip" data-act="allpresent" data-scope="' + g.id + '">↺ ગઈ વખત જેટલા</button><button class="chip" data-act="grid">▦ મહિનાનું grid</button></div>' : '') +
    '<div class="list">' +
    rows +
    '</div><div class="note">કુલ ' +
    num(t.h) +
    ' હાજરી' +
    (rates ? ' · ' + money(t.e) : '') +
    '. OT કલાક = બધાના મળીને (દા.ત. 2 જણ × 3 કલાક = 6). ' +
    hpd() +
    ' કલાક = 1 હાજરી.</div>'
  );
}
function looseRows(site, loose, d) {
  const cAtt = can('att');
  return (
    (cAtt || can('upad')
      ? '<div class="chipwrap acts">' +
        (cAtt ? '<button class="chip" data-act="allpresent" data-scope="' + LOOSE + '">✓ બધા P</button>' : '') +
        (cAtt && loose.length ? '<button class="chip" data-act="aslast" data-scope="' + LOOSE + '">↺ ગઈ વખત જેવી</button>' : '') +
        (can('upad') && loose.length ? '<button class="chip" data-act="kharchi" data-scope="' + LOOSE + '">₹ બધાને ખર્ચી</button>' : '') +
        (cAtt ? '<button class="chip" data-act="lab-new">+ મજૂર</button>' : '') +
        '</div>'
      : '') +
    '<div class="list">' +
    loose.map((l) => labRow(l, d, true)).join('') +
    '</div>'
  );
}
/** OT hours of one labourer on the open day (added to his hajri as hours ÷ hours per hajri). */
function sheetOt(labId) {
  const l = S.rec.get(labId);
  const a = attOn(labId, UI.date);
  openSheet(
    l.n + ' — OT કલાક',
    '<div class="fld"><label>' +
      fmtD(UI.date, { day: true }) +
      ' — વધારાના કલાક (' +
      hpd() +
      ' કલાક = 1 હાજરી)</label><input class="inp amt num" id="ot-h" inputmode="decimal" value="' +
      (a && a.oh ? a.oh : '') +
      '" placeholder="0" autofocus></div><div class="chips">' +
      [1, 2, 3, 4, 6, 8].map((x) => '<button class="chip" data-oth="' + x + '">' + x + '</button>').join('') +
      '</div><div class="note">' +
      (a ? 'હાજરી ' + num(a.v) + ' રહેશે, ઉપર OT ઉમેરાશે.' : 'હાજરી ભરેલી નથી — P (1) + OT નોંધાશે.') +
      ' 0 લખો તો OT નીકળી જશે.</div>',
    '<button class="btn pri grow" data-act="atth-save" data-l="' + labId + '">Save</button>',
    {
      onMount(ov) {
        ov.addEventListener('click', (e) => {
          const b = e.target.closest('[data-oth]');
          if (b) $('#ot-h', ov).value = b.dataset.oth;
        });
      },
    },
  );
}
/** Head count or OT hours of one skill of a gang on the open day. */
function sheetGangNum(gid, k, ot) {
  const g = gangOf(gid);
  const sk = gangSkills(g).find((x) => x.k === k) || { l: k };
  const a = gangAttOn(gid, UI.date);
  const cur = a ? (ot ? (a.oh || {})[k] : (a.c || {})[k]) : '';
  openSheet(
    g.n + ' — ' + sk.l + (ot ? ' OT' : ''),
    '<div class="fld"><label>' +
      fmtD(UI.date, { day: true }) +
      (ot ? ' — બધાના મળીને OT કલાક (' + hpd() + ' કલાક = 1 હાજરી)' : ' — કેટલા આવ્યા (6.5 ચાલે)') +
      '</label><input class="inp amt num" id="gn-v" inputmode="decimal" value="' +
      (cur == null ? '' : cur) +
      '" placeholder="0" autofocus></div>',
    '<button class="btn pri grow" data-act="gcnt-save" data-g="' + gid + '" data-k="' + esc(k) + '" data-ot="' + (ot ? 1 : '') + '">Save</button>',
  );
}
function stepGang(gid, k, dv, setTo, ot) {
  const a = gangAttOn(gid, UI.date);
  const c = Object.assign({}, (a && a.c) || {});
  const oh = Object.assign({}, (a && a.oh) || {});
  const box = ot ? oh : c;
  const v = setTo !== undefined ? setTo : Math.max(0, (Number(box[k]) || 0) + dv);
  if (ot && !(v > 0)) delete box[k];
  else box[k] = Math.round(v * 1000) / 1000;
  setGangAtt(gid, c, oh);
}

/* ---------- gang form ---------- */
function sheetGang(id, wk) {
  const own = isOwner();
  const ex = id ? gangOf(id) : null;
  const w0 = wk && wk !== LOOSE ? wk : UI.hw && UI.hw !== LOOSE ? UI.hw : 'sent';
  const G = ex
    ? { wk: ex.wk || 'chut', md: ex.md || 'names', pm: ex.pm || 'gang', bs: gangBasisOn(ex, todayISO()), act: ex.act !== false }
    : { wk: w0, md: 'names', pm: 'gang', bs: 'att', act: true };
  const sk = gangSkills(ex);
  const muk = parties().filter((p) => p.k === 'mukadam' || (ex && p.id === ex.pt));
  const chipRow = (key, opts) => '<div class="chipwrap" data-grp="' + key + '">' + opts.map(([v, l]) => '<button class="chip' + (G[key] === v ? ' on' : '') + '" data-v="' + esc(v) + '">' + l + '</button>').join('') + '</div>';
  const canWay = own || !ex; // how a gang is counted: the owner, or a supervisor when he starts it
  const body =
    '<div class="fld"><label>ગેંગ / ઠેકેદારનું નામ</label><input class="inp" id="g-n" value="' +
    esc(ex ? ex.n : '') +
    '" placeholder="દા.ત. મનુભાઈ" autofocus></div>' +
    '<div class="fld"><label>કામ</label>' +
    chipRow('wk', workCats().map((x) => [x.k, esc(x.l)])) +
    (own ? '<div class="row" style="margin-top:6px"><input class="inp grow" id="g-wknew" placeholder="નવું કામ (દા.ત. કલર)"><button class="btn sm" data-act="gang-wk-add">+</button></div>' : '') +
    '</div>' +
    (canWay
      ? '<div class="fld"><label>હાજરી કેવી રીતે</label>' +
        chipRow('md', [
          ['names', 'નામથી (દરેક મજૂર A / ½ / P)'],
          ['count', 'ગણતરીથી (કારીગર / મજૂર / બાઈ)'],
        ]) +
        (ex ? '<div class="small mut">બદલશો તો જૂની હાજરી એમની એમ રહેશે.</div>' : '') +
        '</div>'
      : '') +
    (own
      ? '<div class="fld"><label>હિસાબ કેવી રીતે</label>' +
        chipRow('bs', [
          ['att', 'હાજરી પ્રમાણે (હાજરી × ભાવ)'],
          ['mapa', 'માપ પ્રમાણે ઠેકો (sqft × ભાવ)'],
        ]) +
        '<div class="small mut">માપ પ્રમાણે હોય તો પણ હાજરી, ખર્ચી, ઉપાડ નોંધી શકાય; બંને આંકડા સામે દેખાય, બાકીમાં એક જ ગણાય.</div>' +
        (ex
          ? '<div class="small mut" style="margin-top:8px">રીત બદલો તો ક્યારથી</div><div class="row" style="margin-top:4px"><button class="chip sm" data-bf="' +
            gangFirstDay(ex.id) +
            '">શરૂઆતથી</button><button class="chip sm" data-bf="' +
            todayISO() +
            '">આજથી</button><input class="inp grow" id="g-bf" type="date" value="' +
            todayISO() +
            '"></div><div class="small mut">શરૂઆતથી = આખો હિસાબ નવી રીતે (દા.ત. ઠેકેદારને ભાવમાં નુકસાન હોય તો આખો હિસાબ હાજરી પ્રમાણે).</div>'
          : '') +
        '</div><div class="fld" id="g-pmf"' +
        (G.md === 'count' || G.bs === 'mapa' ? ' hidden' : '') +
        '><label>ઉપાડ / હિસાબ કોને</label>' +
        chipRow('pm', [
          ['gang', 'ઠેકેદારને (ગેંગનું એક ખાતું)'],
          ['member', 'દરેક મજૂરને અલગ'],
        ]) +
        '</div><div class="fld"><label>ઠેકેદાર (પાર્ટી, optional)</label><div class="row"><select class="inp grow" id="g-pt"><option value="">— કોઈ નહીં —</option>' +
        muk.map((p) => '<option value="' + p.id + '"' + (ex && ex.pt === p.id ? ' selected' : '') + '>' + esc(p.n) + '</option>').join('') +
        '</select></div></div>' +
        '<div class="fld" id="g-skf"' +
        (G.md === 'count' ? '' : ' hidden') +
        '><label>ગણતરી ના પ્રકાર અને ભાવ ₹ / દિવસ</label><div id="g-sk">' +
        sk
          .map(
            (x) =>
              '<div class="row skrow" data-k="' +
              esc(x.k) +
              '"><input class="inp grow" data-skl value="' +
              esc(x.l) +
              '"><input class="inp num" data-skr inputmode="decimal" style="max-width:110px" value="' +
              (curRateList(x.rates) || '') +
              '" placeholder="ભાવ"></div>',
          )
          .join('') +
        '</div><button class="btn sm" data-act="gang-sk-add">+ પ્રકાર</button>' +
        (ex ? '<div class="small mut" style="margin-top:8px">ભાવ બદલો તો ક્યારથી</div><input class="inp" id="g-rf" type="date" value="' + todayISO() + '">' : '') +
        '</div>'
      : '') +
    (ex
      ? '<div class="tog"><span>ગેંગ ચાલુ છે</span><button class="sw' + (G.act ? ' on' : '') + '" id="g-act" data-on="' + (G.act ? 1 : 0) + '" aria-label="ચાલુ"></button></div>'
      : '') +
    '<div class="err" id="g-err"></div>';
  openSheet(
    ex ? 'ગેંગ બદલો' : 'નવી ગેંગ',
    body,
    '<button class="btn pri grow" data-act="gang-save" data-g="' + (id || '') + '">Save</button>' + (ex && own ? '<button class="btn danger" data-act="gang-del" data-g="' + id + '">Delete</button>' : ''),
    {
      onMount(ov) {
        ov.G = G;
        ov.addEventListener('click', (e) => {
          const b = e.target.closest('[data-grp] [data-v]');
          if (b) {
            const key = b.closest('[data-grp]').dataset.grp;
            G[key] = b.dataset.v;
            $$('[data-grp="' + key + '"] .chip', ov).forEach((x) => x.classList.toggle('on', x === b));
            const f = $('#g-skf', ov);
            if (key === 'md' && f) f.hidden = G.md !== 'count';
            const pf = $('#g-pmf', ov); // heads without names, or a contract by measurement: always paid to the contractor
            if (pf) pf.hidden = G.md === 'count' || G.bs === 'mapa';
          }
          if (b && b.closest('[data-grp]').dataset.grp === 'bs') G.bsTouched = true;
          const bf = e.target.closest('[data-bf]');
          if (bf) {
            $('#g-bf', ov).value = bf.dataset.bf;
            G.bsTouched = true;
          }
          const sw = e.target.closest('#g-act');
          if (sw) {
            const on = sw.dataset.on === '1' ? 0 : 1;
            sw.dataset.on = on;
            sw.classList.toggle('on', !!on);
          }
        });
        const bfBox = $('#g-bf', ov);
        if (bfBox) bfBox.addEventListener('input', () => (G.bsTouched = true)); // the day a change of the way of payment starts
      },
    },
  );
}
/** The first day anything was written for a gang (its own records and its members'), or 2000-01-01. */
function gangFirstDay(gid) {
  const mem = new Set(gangMembers(gid).map((l) => l.id));
  let f = '';
  for (const r of S.rec.values()) {
    if (r.x || !r.d || !(r.g === gid || (r.l && mem.has(r.l)))) continue;
    if (!f || r.d < f) f = r.d;
  }
  return f || '2000-01-01';
}
function curRateList(rates) {
  return rateOnList(rates, todayISO());
}
/** Does any hajri of this gang hold heads or OT hours of that skill? */
function skillUsed(gid, k) {
  for (const r of S.rec.values()) if (r.t === 'att' && !r.x && r.g === gid && ((Number((r.c || {})[k]) || 0) > 0 || (Number((r.oh || {})[k]) || 0) > 0)) return true;
  return false;
}
function saveGang(id) {
  const ov = topSheet();
  const G = ov.G;
  const err = $('#g-err', ov);
  const n = $('#g-n', ov).value.trim();
  if (!n) return void (err.textContent = 'નામ લખો');
  const ex = id ? gangOf(id) : null;
  if (!ex && !UI.site && sites().length > 1) return void (err.textContent = 'ઉપર "બધી sites" છે — ગેંગ કઈ site ની છે તે માટે પહેલા ઉપરથી site પસંદ કરો');
  const sid = ex ? ex.s : UI.site || (sites()[0] || {}).id;
  if (!sid) return void (err.textContent = 'પહેલા site પસંદ કરો');
  const dup = sameName(gangsForSite(sid), n, id);
  if (dup && ov.dataset.dupOk !== n) {
    ov.dataset.dupOk = n;
    err.textContent = '"' + dup.n + '" નામની ગેંગ આ site પર પહેલેથી છે. છતાં બનાવવી હોય તો ફરી Save દબાવો.';
    return;
  }
  const r = Object.assign({}, ex || { id: newId('g'), t: 'gang', s: sid, act: true }, { n, wk: G.wk });
  if (isOwner() || !ex) r.md = G.md;
  if (isOwner()) {
    r.pm = G.bs === 'mapa' || r.md === 'count' ? 'gang' : G.pm; // a contract by measurement, or heads without names: paid to the contractor
    let bf = ex ? ($('#g-bf', ov) || {}).value || todayISO() : '2000-01-01';
    if (bf <= gangFirstDay(ex ? ex.id : '')) bf = '2000-01-01'; // from its first day = the whole account
    let bsl = ((ex && ex.bsl) || []).slice();
    if (!bsl.length) bsl = [{ f: '2000-01-01', b: 'att' }];
    // from that day on, this way only (later changes are replaced); days before keep the way they were settled.
    // Only when the way or its day was touched in this form: a Save for another reason (the name, a bhav, stop / start)
    // must not replace a change that was entered for a day still to come.
    if ((!ex || G.bsTouched) && (gangBasisOn({ bsl }, bf) !== G.bs || bsl.some((x) => x.f > bf && (x.b === 'mapa' ? 'mapa' : 'att') !== G.bs))) {
      bsl = bsl.filter((x) => x.f < bf);
      bsl.push({ f: bf, b: G.bs });
      bsl.sort((a, b) => (a.f < b.f ? -1 : 1));
    }
    r.bsl = bsl;
    const pt = $('#g-pt', ov);
    r.pt = pt ? pt.value : r.pt || '';
    const rf = ($('#g-rf', ov) || {}).value || todayISO();
    const old = new Map(gangSkills(ex).map((x) => [x.k, x]));
    const sk = [];
    let i = 0;
    for (const row of $$('.skrow', ov)) {
      const l = $('[data-skl]', row).value.trim();
      let k = row.dataset.k;
      const prev = old.get(k);
      if (!l) {
        // a name made empty takes the skill out of the gang — not one that has hajri: its heads of past days would
        // still count as hajri but earn nothing any more, and would have no line on their day's page
        if (ex && k && skillUsed(ex.id, k)) return void (err.textContent = '"' + ((prev && prev.l) || k) + '" ની હાજરી ભરેલી છે — એ કાઢી શકાય નહીં. નામ પાછું લખો; હવે ન વપરાતો હોય તો ફક્ત હાજરી 0 રાખો.');
        continue;
      }
      const rt = $('[data-skr]', row).value.trim();
      // an empty bhav box on a skill that has a bhav = no change (as in the labourer's form), never "0 from that day"
      const rv = rt === '' ? (prev ? rateOnList(prev.rates, rf) : 0) : evalAmt(rt);
      if (!(rv >= 0)) return void (err.textContent = l + ' નો ભાવ ખોટો છે');
      if (!k) k = 's' + Date.now().toString(36).slice(-4) + i++;
      let rates = prev && prev.rates && prev.rates.length ? prev.rates.slice() : [];
      // the first real bhav of a skill is for all its days (as for a labourer): a gang a supervisor started, or one
      // saved without a bhav, holds "0 from the start", and hajri filled before the bhav was typed must not earn ₹0
      if (!rates.some((x) => Number(x.r) > 0)) rates = [{ f: '2000-01-01', r: rv }];
      else if (rateOnList(rates, rf) !== rv) {
        rates = rates.filter((x) => x.f !== rf);
        rates.push({ f: rf, r: rv });
        rates.sort((a, b) => (a.f < b.f ? -1 : 1));
      }
      sk.push({ k, l, rates });
    }
    r.sk = sk;
  } else if (!ex) {
    r.pm = 'gang';
    r.bsl = [{ f: '2000-01-01', b: 'att' }];
    r.sk = gangSkills(null).map((x) => ({ k: x.k, l: x.l, rates: [{ f: '2000-01-01', r: 0 }] }));
  }
  const sw = $('#g-act', ov);
  if (sw) r.act = sw.dataset.on === '1';
  putLocal(r, { silent: true });
  closeSheet();
  UI.hw = r.wk || 'chut';
  UI.hg = r.id;
  render();
  toast(ex ? 'ગેંગ update' : 'ગેંગ બની: ' + n);
}
/** A kind of work of the owner's own, kept in settings (the same list on every phone). */
function addWorkKind(ov) {
  const i = $('#g-wknew', ov);
  const l = i.value.trim();
  if (!l) return;
  const st = Object.assign({}, settings());
  const wk = (st.wk || []).slice();
  if (workCats().some((x) => x.l === l)) return void toast('આ કામ પહેલેથી છે');
  const k = 'w_' + Date.now().toString(36);
  wk.push({ k, l });
  st.wk = wk;
  putLocal(st, { silent: true });
  ov.G.wk = k;
  const grp = $('[data-grp="wk"]', ov);
  grp.insertAdjacentHTML('beforeend', '<button class="chip" data-v="' + k + '">' + esc(l) + '</button>');
  $$('.chip', grp).forEach((x) => x.classList.toggle('on', x.dataset.v === k));
  i.value = '';
}
function delGang(id, btn) {
  const g = gangOf(id);
  if (!g) return;
  const n = usedBy(id) + gangMembers(id).length;
  if (n) {
    $('#g-err', topSheet()).textContent = 'આ ગેંગમાં ' + gangMembers(id).length + ' મજૂર અને ' + usedBy(id) + ' entry છે — Delete ને બદલે "ગેંગ ચાલુ છે" બંધ કરો; હિસાબ સચવાઈ રહેશે.';
    return;
  }
  if (!btn.dataset.sure) {
    btn.dataset.sure = '1';
    btn.textContent = 'ચોક્કસ delete?';
    return;
  }
  putLocal(Object.assign({}, g, { x: true }), { silent: true });
  closeAllSheets();
  UI.hg = '';
  render();
  toast('ગેંગ delete');
}
