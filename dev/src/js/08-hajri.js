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
 * The rows come gang by gang, in the order of the હાજરી tabs (kind of work, then gang): each gang's labourers and then
 * its own line, labourers in no gang last. `groups` tells where each gang's part starts and ends (`from`, `to`), with its
 * own totals (`tot`) and the place of its account line (`acct`, −1 when its labourers are paid one by one).
 */
function gridRows(site, ym, scope) {
  const n = daysInMonth(ym);
  const days = [];
  for (let i = 1; i <= n; i++) days.push(ym + '-' + String(i).padStart(2, '0'));
  const inScope = (l) => (scope === LOOSE ? !l.g || !gangOf(l.g) : !scope || l.g === scope);
  // what happened at this site this month: labourers with hajri or money here (also stopped ones, or of no fixed site)
  const busy = new Set();
  for (const r of S.rec.values())
    if (!r.x && r.l && r.s === site.id && (r.d || '').startsWith(ym) && (r.t === 'att' || r.t === 'upad' || r.t === 'settle')) busy.add(r.l);
  const labs = labsAll().filter((l) => inScope(l) && ((l.s === site.id && l.act !== false) || busy.has(l.id)));
  const labRow = (l) => {
    const g = l.g ? gangOf(l.g) : null;
    const st = labStats(l.id, ym, site.id);
    const own = !(g && g.pm !== 'member'); // paid himself (no gang, or a gang paid one by one)
    return { kind: 'lab', id: l.id, n: l.n, cells: days.map((d) => (attOn(l.id, d) && attOn(l.id, d).s === site.id ? attHajri(attOn(l.id, d)) : null)), days: st.days, earned: st.earned, paid: own ? st.paid : null, baki: own ? st.baki : null, sum: own, addDays: st.days };
  };
  const inMonth = (r) => !r.x && (r.d || '').startsWith(ym);
  // Hajri written on the gang itself (head counts) this month. The total of the grid adds every labourer's row and
  // these: a gang's days by name are in its members' rows already. By what is stored, not by how the gang is counted
  // today — a gang that was switched between "by name" and "by heads" holds both kinds.
  const headDays = (g) => {
    let t = 0;
    for (const r of S.rec.values()) if (r.t === 'att' && r.g === g.id && !r.l && inMonth(r)) t += attHajri(r);
    return t;
  };
  const gangRow = (g) => {
    const st = gangStats(g.id, { ym });
    const cnt = g.md === 'count';
    if (cnt || g.pm !== 'member') {
      if (g.act === false && !st.days && !st.paid && !st.byMapa) return null; // a stopped gang shows only in months it has something
      return {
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
        addDays: headDays(g), // its days by name are in its members' rows
        mapa: st.byMapa,
        acct: true, // the gang's one account (its labourers' money is in it)
      };
    }
    // paid one by one: the members carry their own money; only what was written on the gang itself is added here
    let earned = 0,
      paid = 0;
    for (const r of S.rec.values()) {
      if (r.g !== g.id || !inMonth(r)) continue;
      if (r.t === 'mapa' && earnCounts(r)) earned += r.a || 0;
      else if (r.t === 'upad' || r.t === 'settle') paid += r.a || 0;
    }
    const hd = headDays(g); // head counts from before it was switched to "by name"
    return earned || paid || hd ? { kind: 'gang', id: g.id, wk: g.wk || 'chut', n: g.n + ' — ગેંગ પર સીધું', cells: days.map(() => null), days: hd, earned: Math.round(earned * 100) / 100, paid, baki: Math.round((earned - paid) * 100) / 100, sum: true, addDays: hd } : null;
  };
  // gang by gang, in the order of the હાજરી tabs: kind of work, then the gangs of that kind
  const kinds = workCats().map((w) => w.k);
  const rank = (g) => {
    const i = kinds.indexOf(g.wk || 'chut');
    return i < 0 ? kinds.length : i;
  };
  const gs = gangsForSite(site.id)
    .filter((g) => !(scope === LOOSE || (scope && g.id !== scope)))
    .map((g, i) => ({ g, i }))
    .sort((a, b) => rank(a.g) - rank(b.g) || a.i - b.i)
    .map((x) => x.g);
  const rows = [],
    groups = [];
  const sumOf = (list) => {
    const t = { days: 0, earned: 0, paid: 0 };
    for (const r of list) {
      t.days += r.addDays || 0;
      if (r.sum) {
        t.earned += r.earned;
        t.paid += r.paid;
      }
    }
    t.days = Math.round(t.days * 1e6) / 1e6; // exact sum; shown with 2 decimals
    t.earned = Math.round(t.earned * 100) / 100;
    t.paid = Math.round(t.paid * 100) / 100;
    t.baki = Math.round((t.earned - t.paid) * 100) / 100;
    return t;
  };
  const group = (g, list) => {
    if (!list.length) return;
    const a = list.findIndex((r) => r.acct);
    const tot = sumOf(list);
    // the gang's day by day: its account line has it already (members and heads together); else its labourers added up
    tot.cells = a >= 0 ? list[a].cells.slice() : days.map((d, i) => list.reduce((s, r) => (r.cells[i] == null ? s : (s || 0) + r.cells[i]), null));
    tot.cells = tot.cells.map((v) => (v == null ? null : Math.round(v * 1000) / 1000));
    groups.push({
      id: g ? g.id : LOOSE,
      label: g ? wkLabel(g.wk) + ' — ' + g.n : 'ગેંગ વગરના મજૂર',
      sub: g ? (g.md === 'count' ? 'ગણતરીથી' : 'નામથી') + ' · ' + (g.md !== 'count' && g.pm === 'member' ? 'પૈસા દરેક મજૂરને' : 'પૈસા ઠેકેદારને') + (g.pt && nameOf(g.pt) ? ' · ઠેકેદાર ' + nameOf(g.pt) : '') + (g.act === false ? ' · બંધ' : '') : 'દરેકનો પોતાનો હિસાબ',
      wk: g ? g.wk || 'chut' : LOOSE,
      from: rows.length,
      to: rows.length + list.length,
      acct: a >= 0 ? rows.length + a : -1,
      tot,
    });
    rows.push(...list);
  };
  const left = new Set(labs.map((l) => l.id));
  for (const g of gs) {
    const mine = labs.filter((l) => l.g === g.id);
    mine.forEach((l) => left.delete(l.id));
    const gr = gangRow(g);
    group(g, mine.map(labRow).concat(gr ? [gr] : []));
  }
  // labourers whose gang is of another site: under that gang's name; labourers in no gang last
  const elsewhere = new Map();
  for (const l of labs) if (left.has(l.id) && l.g && gangOf(l.g)) elsewhere.set(l.g, (elsewhere.get(l.g) || []).concat(l));
  for (const [gid, ls] of elsewhere) {
    ls.forEach((l) => left.delete(l.id));
    group(gangOf(gid), ls.map(labRow));
  }
  group(
    null,
    labs.filter((l) => left.has(l.id)).map(labRow),
  );
  const tot = sumOf(rows);
  delete tot.baki;
  return { days, rows, tot, groups };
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
  const ncol = G.days.length + (mem ? 1 : 4); // the columns after the name
  const cellsHtml = (cells, lab) =>
    cells
      .map((v, i) => {
        const dow = parseISO(G.days[i]).getDay();
        const cls = v == null ? (dow === 0 ? 'sun' : '') : v === 0 ? 'a' : v === 0.5 ? 'h' : v > 1 && lab ? 'o' : 'p';
        return '<td class="' + cls + '"><button data-act="gridday" data-d="' + G.days[i] + '" style="width:100%;min-height:28px">' + (v == null ? '·' : v === 0.5 ? '½' : num(v)) + '</button></td>';
      })
      .join('');
  const many = G.groups.length > 1; // the whole site: each gang under its own heading
  for (const gr of G.groups) {
    // the heading runs the width of the table; its words stay in sight at the left while the days slide under them
    if (many) body += '<tr class="grp"><td colspan="' + (ncol + 1) + '"><span class="gl">' + esc(gr.label) + ' <span class="gsub">· ' + esc(gr.sub) + '</span></span></td></tr>';
    for (const r of G.rows.slice(gr.from, gr.to)) {
      let row =
        '<tr><td class="nm"><button ' +
        (r.kind === 'lab' ? 'data-act="lab-detail" data-l="' + r.id + '"' : 'data-act="hg" data-g="' + r.id + '" data-w="' + esc(r.wk) + '"') +
        ' style="font-weight:600;text-align:left">' +
        esc(r.n) +
        '</button></td>' +
        cellsHtml(r.cells, r.kind === 'lab') +
        '<td class="num">' +
        num(r.days) +
        '</td>';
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
    // a gang whose labourers are paid one by one (or those in no gang): their total under them
    if (many && gr.acct < 0 && gr.to - gr.from > 1) {
      const t = gr.tot;
      body +=
        '<tr class="gsum"><td class="nm">કુલ</td>' + // under the gang's own lines and heading: its name is above
        cellsHtml(t.cells, false) +
        '<td class="num">' +
        num(t.days) +
        '</td>' +
        (mem ? '' : '<td class="num">' + money(t.earned) + '</td><td class="num upad">' + money(t.paid) + '</td><td class="num ' + (t.baki >= 0 ? 'inc' : 'exp') + '">' + money(t.baki) + '</td>') +
        '</tr>';
    }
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
    '</tbody></table></div>' +
    otGridNote(site, ym, scope) +
    '<div class="note">cell tap → તે દિવસ ખુલે. P = 1, ½ = અડધો, 1½ / 2 = વધારે (OT કલાક ઉમેરાઈને), 0 = A ભરેલી, · = ભરી નથી — બંને ગેરહાજર. ઠેકેદારને પૈસા જતા હોય એ ગેંગના મજૂરની કમાણી ફક્ત જોવા માટે — ગણતરી "ગેંગ ખાતું" લાઇનમાં (માપ બિલ સાથે).</div>'
  );
}
