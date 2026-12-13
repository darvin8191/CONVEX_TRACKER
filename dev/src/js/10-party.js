/* ---------- views: party ---------- */
function viewParty() {
  if (!sites().length) return needSite();
  if (UI.party) return viewLedger(UI.party);
  const q = (UI.f.pq || '').toLowerCase();
  // tabs by kind: suppliers, contractors, clients, lenders
  const kinds = PKINDS.filter((k) => parties().some((p) => p.k === k[0]));
  if (UI.pk && !kinds.some((k) => k[0] === UI.pk)) UI.pk = '';
  const ps = parties().filter((p) => (!q || p.n.toLowerCase().includes(q)) && (!UI.pk || p.k === UI.pk));
  const tabs =
    kinds.length > 1
      ? '<div class="chips tabs1"><button class="chip' +
        (!UI.pk ? ' on' : '') +
        '" data-act="pk" data-k="">બધી <span class="cnt">' +
        parties().length +
        '</span></button>' +
        kinds
          .map((k) => '<button class="chip' + (UI.pk === k[0] ? ' on' : '') + '" data-act="pk" data-k="' + k[0] + '">' + esc(k[1].split(' /')[0]) + ' <span class="cnt">' + parties().filter((p) => p.k === k[0]).length + '</span></button>')
          .join('') +
        '</div>'
      : '';
  const rows = ps
    .map((p) => {
      const b = partyBalText(p);
      return (
        '<button class="it" data-act="party-open" data-id="' +
        p.id +
        '"><div class="main"><div class="t1">' +
        esc(p.n) +
        ' <span class="tag neu" style="font-weight:600">' +
        esc((PKINDS.find((k) => k[0] === p.k) || ['', '?'])[1]) +
        '</span></div><div class="t2 ' +
        b.c +
        '" style="font-weight:600">' +
        b.t +
        '</div></div><span class="mut">›</span></button>'
      );
    })
    .join('');
  let owe = 0;
  for (const p of ps) {
    const b = partyBal(p.id);
    if (p.k !== 'lender' && p.k !== 'client') owe += Math.max(0, b.owe);
  }
  const ls = loansSummary();
  return (
    tabs +
    '<div class="kpis"><div class="kpi"><div class="l">પાર્ટીને આપવાના બાકી</div><div class="v num exp">' +
    money(owe) +
    '</div></div><div class="kpi"><div class="l">ઉછીના આપવાના</div><div class="v num lin">' +
    money(ls.weOwe) +
    '</div></div><div class="kpi"><div class="l">ઉછીના લેવાના</div><div class="v num lout">' +
    money(ls.theyOwe) +
    '</div></div></div>' +
    '<div class="srch"><input class="inp" type="search" placeholder="પાર્ટી શોધો" value="' +
    esc(UI.f.pq || '') +
    '" data-act="pq"></div>' +
    (ps.length
      ? '<div class="list">' + rows + '</div>'
      : '<div class="card"><div class="empty"><b>હજી કોઈ પાર્ટી નથી</b><div>દુકાન, મુકાદમ, ક્લાયન્ટ કે ઉછીના આપનાર — બધા અહીં. દરેકનું ખાતું આપમેળે બનશે.</div><button class="btn pri" data-act="party-new" data-k="' + (UI.pk || 'vendor') + '">+ પાર્ટી ઉમેરો</button></div></div>')
  );
}
function viewLedger(pid) {
  const p = S.rec.get(pid);
  if (!p) {
    UI.party = '';
    return viewParty();
  }
  const rows = [];
  for (const r of S.rec.values()) if (!r.x && r.pt === pid && TYPES[r.t]) rows.push(r);
  rows.sort((a, b) => (a.d < b.d ? -1 : a.d > b.d ? 1 : a.u - b.u));
  let bal = 0;
  const lines = rows
    .map((r) => {
      let eff = 0; // +ve = we owe more
      if (r.t === 'bill' || r.t === 'lin') eff = r.a;
      else if (r.t === 'pay' || r.t === 'lrep') eff = -r.a;
      else if (r.t === 'lout' || r.t === 'dep') eff = -r.a; // they hold our money
      else if (r.t === 'lrec' || r.t === 'depr') eff = r.a;
      bal = r2(bal + eff); // paise, so 100.10 + 200.20 − 300.30 is ₹0, not "લેવાના ₹0"
      return (
        '<button class="it" data-act="tx-edit" data-id="' +
        r.id +
        '"><div class="main"><div class="t1"><span class="tag ' +
        TYPES[r.t].cls +
        '">' +
        esc(TYPES[r.t].l) +
        '</span><span class="small mut num">' +
        fmtD(r.d, { year: true }) +
        '</span></div><div class="t2">' +
        [
          r.ra ? esc(r.ra) : '',
          r.gs ? 'Gross ' + money(r.gs) + ' − કપાત ' + money(dedSum(r)) : '',
          r.rel ? 'Retention / SD પાછું' : '',
          isMatRec(r) ? matBits(r).join(' · ') : '',
          esc(r.n || ''),
          r.s && !UI.site ? esc(nameOf(r.s)) : '',
          TYPES[r.t].cash ? esc(nameOf(r.p)) + ' ' + (r.m || '') : '',
        ]
          .filter(Boolean)
          .join(' · ') +
        '</div></div><div style="text-align:right"><div class="amt num ' +
        (eff > 0 ? 'exp' : eff < 0 ? 'inc' : 'neu') +
        '">' +
        money(r.a) +
        '</div>' +
        (p.k === 'client' ? '' : '<div class="small mut num">' + (bal > 0 ? 'આપવાના ' : bal < 0 ? 'લેવાના ' : '') + money(Math.abs(bal)) + '</div>') +
        '</div></button>'
      );
    })
    .reverse()
    .join('');
  const b = partyBalText(p);
  const acts =
    p.k === 'lender'
      ? [
          ['lin', 'ઉછીના લીધા'],
          ['lrep', 'પાછા આપ્યા'],
          ['lout', 'ઉછીના આપ્યા'],
          ['lrec', 'પાછા મળ્યા'],
        ]
      : p.k === 'client'
        ? [['inc', '+ આવક']].concat(depOk() ? [['dep', '+ ડિપોઝિટ આપી'], ['depr', 'ડિપોઝિટ પાછી મળી']] : [])
        : [
            ['bill', '+ ઉધાર બિલ'],
            ['pay', '+ ચૂકવણી'],
            ['exp', '+ રોકડ ખરીદી'],
          ];
  return (
    '<div class="row"><button class="btn sm" data-act="party-back">‹ પાછા</button><div class="grow"></div><button class="btn sm" data-act="party-edit" data-id="' +
    p.id +
    '">Edit</button></div>' +
    '<div class="card"><h2 class="big">' +
    esc(p.n) +
    '</h2><div class="' +
    b.c +
    '" style="font-size:22px;font-weight:700">' +
    b.t +
    '</div><div class="small mut">' +
    esc((PKINDS.find((k) => k[0] === p.k) || ['', ''])[1]) +
    (p.ph ? ' · ' + esc(p.ph) : '') +
    '</div></div>' +
    (p.k === 'client' ? clientCard(p.id) : '') +
    contractorGangs(p.id) +
    '<div class="chipwrap">' +
    acts.map((a) => '<button class="chip" data-act="tx-new" data-t="' + a[0] + '" data-pt="' + p.id + '">' + a[1] + '</button>').join('') +
    '</div>' +
    (rows.length ? '<div class="list">' + lines + '</div>' : '<div class="note">હજી કોઈ entry નથી.</div>')
  );
}

/** A contractor's gangs: their labour account lives on the gang (hajri / measurement, advances, બાકી), not here. */
function contractorGangs(pid) {
  const gs = gangsAll().filter((g) => g.pt === pid);
  if (!gs.length) return '';
  return (
    '<div class="card"><h3 style="font-size:15px;margin:0 0 6px">એની ગેંગ — મજૂરીનો હિસાબ</h3><div class="list">' +
    gs
      .map((g) => {
        const st = gangStats(g.id);
        return (
          '<button class="it" data-act="hg" data-g="' +
          g.id +
          '" data-w="' +
          esc(g.wk || 'chut') +
          '" data-site="' +
          g.s +
          '"><div class="main"><div class="t1">' +
          esc(g.n) +
          '</div><div class="t2">' +
          esc(nameOf(g.s)) +
          ' · કમાણી ' +
          money(st.earned) +
          ' · ચૂકવ્યા ' +
          money(st.paid) +
          '</div></div><div class="amt num ' +
          (st.baki >= 0 ? 'inc' : 'exp') +
          '">' +
          money(st.baki) +
          '</div></button>'
        );
      })
      .join('') +
    '</div><div class="note">ઉપરનું બાકી ફક્ત એના માલ / બિલ નું છે. મજૂરીના પૈસા ગેંગ પર નોંધો.</div></div>'
  );
}
