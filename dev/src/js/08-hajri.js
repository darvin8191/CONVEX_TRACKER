/* ---------- views: hajri ---------- */
function needSite() {
  if (isMember())
    return '<div class="card"><div class="empty"><b>હજી કોઈ site મળી નથી</b><div>Owner તમને site આપે એટલે અહીં દેખાશે. Net ચાલુ રાખીને ઉપરનું ☁ દબાવો.</div><button class="btn pri" data-act="syncnow">⟳ ફરી તપાસો</button></div></div>';
  return (
    '<div class="card"><div class="empty"><b>પહેલા એક site બનાવો</b><div>દરેક site નો ખર્ચ, હાજરી અને પાર્ટી અલગ રહેશે. ઉપર site chip થી ગમે ત્યારે switch કરી શકાશે.</div><button class="btn pri" data-act="site-new">+ નવી site</button>' +
    (Sync.state === 'sync' ? '<div class="small mut">☁ cloud data ખેંચાઈ રહ્યો છે…</div>' : '') +
    '</div></div>'
  );
}
function labsForSite(sid) {
  return labsAll().filter((l) => l.act !== false && (!l.s || l.s === sid));
}
/**
 * The month grid of one site, as rows: every labourer (his hajri day by day) and every gang that has one account (paid
 * through its contractor, or counted by heads). Money is counted once: a labourer of such a gang shows what his hajri
 * makes, and the gang row carries the account (with measurement bills and the contractor's advances).
 */
function gridRows(site, ym, scope) {
  const n = daysInMonth(ym);
  const days = [];
  for (let i = 1; i <= n; i++) days.push(ym + '-' + String(i).padStart(2, '0'));
  const inScope = (l) => (scope === LOOSE ? !l.g || !gangOf(l.g) : !scope || l.g === scope);
  const labs = labsAll().filter((l) => l.act !== false && (!l.s || l.s === site.id) && inScope(l));
  for (const r of S.rec.values())
    if (!r.x && r.t === 'att' && r.l && r.s === site.id && r.d.startsWith(ym) && !labs.some((l) => l.id === r.l)) {
      const l = S.rec.get(r.l);
      if (l && inScope(l)) labs.push(l);
    }
  const rows = [];
  for (const l of labs) {
    const g = l.g ? gangOf(l.g) : null;
    const st = labStats(l.id, ym);
    const own = !(g && g.pm !== 'member'); // paid himself (no gang, or a gang paid one by one)
    rows.push({ kind: 'lab', id: l.id, n: l.n, cells: days.map((d) => (attOn(l.id, d) ? attHajri(attOn(l.id, d)) : null)), days: st.days, earned: st.earned, paid: own ? st.paid : null, baki: own ? st.baki : null, sum: own, sumDays: true });
  }
  const gs = gangsForSite(site.id).filter((g) => (g.md === 'count' || g.pm !== 'member') && scope !== LOOSE && (!scope || g.id === scope) && (g.act !== false || gangStats(g.id, { ym }).days));
  for (const g of gs) {
    const st = gangStats(g.id, { ym });
    const cnt = g.md === 'count';
    rows.push({
      kind: 'gang',
      id: g.id,
      wk: g.wk || 'chut',
      n: g.n + (cnt ? ' (ગેંગ)' : ' — ગેંગ ખાતું'),
      cells: days.map((d) => {
        const t = gangToday(g, d);
        return t.marked ? t.h : null;
      }),
      days: st.days,
      earned: st.earned,
      paid: st.paid,
      baki: st.baki,
      sum: true,
      sumDays: cnt, // a gang by names: its days are already in its members' rows
      mapa: st.byMapa,
    });
  }
  const tot = { days: 0, earned: 0, paid: 0 };
  for (const r of rows) {
    if (r.sumDays) tot.days += r.days;
    if (r.sum) {
      tot.earned += r.earned;
      tot.paid += r.paid;
    }
  }
  tot.days = Math.round(tot.days * 1000) / 1000;
  tot.earned = Math.round(tot.earned * 100) / 100;
  return { days, rows, tot };
}
function viewGrid(site) {
  const ym = UI.ym;
  // the open gang only (its members, or its head counts), else every labourer and gang of the site
  const scope = UI.hw === LOOSE ? LOOSE : UI.hw && UI.hg ? UI.hg : '';
  const G = gridRows(site, ym, scope);
  const mem = isMember();
  let head = '<tr><th class="nm">મજૂર</th>';
  for (const d of G.days) head += '<th' + (parseISO(d).getDay() === 0 ? ' class="sun"' : '') + '>' + Number(d.slice(8)) + '</th>';
  head += '<th>દિવસ</th>' + (mem ? '' : '<th>કમાણી</th><th>ઉપાડ</th><th>બાકી</th>') + '</tr>';
  let body = '';
  for (const r of G.rows) {
    let row =
      '<tr><td class="nm"><button ' +
      (r.kind === 'lab' ? 'data-act="lab-detail" data-l="' + r.id + '"' : 'data-act="hg" data-g="' + r.id + '" data-w="' + esc(r.wk) + '"') +
      ' style="font-weight:600;text-align:left">' +
      esc(r.n) +
      '</button></td>';
    r.cells.forEach((v, i) => {
      const dow = parseISO(G.days[i]).getDay();
      const cls = v == null ? (dow === 0 ? 'sun' : '') : v === 0 ? 'a' : v === 0.5 ? 'h' : v > 1 && r.kind === 'lab' ? 'o' : 'p';
      row +=
        '<td class="' +
        cls +
        '"><button data-act="gridday" data-d="' +
        G.days[i] +
        '" style="width:100%;min-height:28px">' +
        (v == null ? '·' : v === 0.5 ? '½' : num(v)) +
        '</button></td>';
    });
    row += '<td class="num">' + num(r.days) + '</td>';
    if (!mem)
      row +=
        '<td class="num' +
        (r.sum ? '' : ' mut') +
        '">' +
        money(r.earned) +
        '</td>' +
        (r.paid == null
          ? '<td class="mut" colspan="2">ગેંગ ખાતામાં</td>'
          : '<td class="num upad">' + money(r.paid) + '</td><td class="num ' + (r.baki >= 0 ? 'inc' : 'exp') + '">' + money(r.baki) + '</td>');
    body += row + '</tr>';
  }
  const T = G.tot;
  return (
    '<div class="datebar"><button class="nav" data-act="ym" data-n="-1">‹</button><div class="d">' +
    fmtYM(ym) +
    ' · ' +
    esc(scope && scope !== LOOSE && gangOf(scope) ? gangOf(scope).n : site.n) +
    '</div><button class="nav" data-act="ym" data-n="1">›</button></div>' +
    '<div class="chips"><button class="chip on" data-act="grid">✓ દિવસ view</button>' +
    (mem ? '' : '<button class="chip" data-act="export-grid">Excel</button>') +
    '</div>' +
    '<div class="kpis"><div class="kpi"><div class="l">કુલ હાજરી</div><div class="v num">' +
    num(T.days) +
    '</div></div>' +
    (mem
      ? ''
      : '<div class="kpi"><div class="l">કમાણી</div><div class="v num">' +
        money(T.earned) +
        '</div></div><div class="kpi"><div class="l">ચૂકવ્યું</div><div class="v num upad">' +
        money(T.paid) +
        '</div></div><div class="kpi"><div class="l">આ મહિનાનું બાકી</div><div class="v num ' +
        (T.earned - T.paid >= 0 ? 'inc' : 'exp') +
        '">' +
        money(T.earned - T.paid) +
        '</div></div>') +
    '</div>' +
    '<div class="scrollx"><table class="grid"><thead>' +
    head +
    '</thead><tbody>' +
    body +
    '</tbody></table></div><div class="note">cell tap → તે દિવસ ખુલે. P = 1, ½ = અડધો, 1½ / 2 = વધારે (OT કલાક ઉમેરાઈને), · = ભરી નથી = ગેરહાજર. ઠેકેદારને પૈસા જતા હોય એ ગેંગના મજૂરની કમાણી ફક્ત જોવા માટે — ગણતરી "ગેંગ ખાતું" લાઇનમાં (માપ બિલ સાથે).</div>'
  );
}
