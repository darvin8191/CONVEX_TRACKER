/* ---------- views: party ---------- */
function viewParty() {
  if (!sites().length) return needSite();
  if (UI.party) return viewLedger(UI.party);
  const mem = isMember();
  const q = (UI.f.pq || '').toLowerCase();
  // a user with "ઉછીના" has this tab for his own lenders only (the loans he noted himself: nobody else's reach his phone)
  const all = mem ? parties().filter((p) => p.k === 'lender') : parties();
  // tabs by kind: suppliers, contractors, clients, lenders — and, for the owner, what is to be paid and what is unbilled
  const kinds = PKINDS.filter((k) => all.some((p) => p.k === k[0]));
  const due = !mem && all.some((p) => p.k === 'vendor' || p.k === 'mukadam');
  if (UI.pk === 'due' ? !due : UI.pk && !kinds.some((k) => k[0] === UI.pk)) UI.pk = '';
  const st = due ? supplierStatus() : null;
  const chip = (k, l, n) => '<button class="chip' + (UI.pk === k ? ' on' : '') + '" data-act="pk" data-k="' + k + '">' + l + ' <span class="cnt">' + n + '</span></button>';
  const tabs =
    kinds.length > 1 || due
      ? '<div class="chips tabs1">' +
        chip('', 'બધી', all.length) +
        (due ? chip('due', 'બિલ / ચૂકવણી', st.length) : '') +
        (kinds.length > 1 ? kinds.map((k) => chip(k[0], esc(k[1].split(' /')[0]), all.filter((p) => p.k === k[0]).length)).join('') : '') +
        '</div>'
      : '';
  if (UI.pk === 'due') return tabs + viewDue(st);
  const ps = all.filter((p) => (!q || p.n.toLowerCase().includes(q)) && (!UI.pk || p.k === UI.pk));
  const rows = ps
    .map((p) => {
      const b = partyBalText(p);
      // a lender a user added: his loans, not the owner's (the owner sees whose account it is)
      const who = !mem && p.k === 'lender' && p.by && p.by !== myUid() && userName(p.by) ? ' <span class="small mut">✍ ' + esc(userName(p.by)) + '</span>' : '';
      return (
        '<button class="it" data-act="party-open" data-id="' +
        p.id +
        '"><div class="main"><div class="t1">' +
        esc(p.n) +
        ' <span class="tag neu" style="font-weight:600">' +
        esc((PKINDS.find((k) => k[0] === p.k) || ['', '?'])[1]) +
        '</span>' +
        who +
        '</div><div class="t2 ' +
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
    '<div class="kpis">' +
    (mem ? '' : '<div class="kpi"><div class="l">પાર્ટીને આપવાના બાકી</div><div class="v num exp">' + money(owe) + '</div></div>') +
    // loans: the owner's (all), and a user's with "ઉછીના" (his own); nobody else ever receives them, so ₹0 would mislead
    (can('loan')
      ? '<div class="kpi"><div class="l">ઉછીના આપવાના</div><div class="v num lin">' +
        money(ls.weOwe) +
        '</div></div><div class="kpi"><div class="l">ઉછીના લેવાના</div><div class="v num lout">' +
        money(ls.theyOwe) +
        '</div></div>'
      : '') +
    '</div>' +
    '<div class="srch"><input class="inp" type="search" placeholder="' +
    (mem ? 'ધીરનાર શોધો' : 'પાર્ટી શોધો') +
    '" value="' +
    esc(UI.f.pq || '') +
    '" data-act="pq"></div>' +
    (ps.length
      ? '<div class="list">' + rows + '</div>'
      : mem
        ? '<div class="card"><div class="empty"><b>હજી કોઈ ધીરનાર નથી</b><div>તમે site માટે ઉછીના લીધા / આપ્યા હોય એ અહીં — દરેક ધીરનારનું ખાતું આપમેળે બનશે. Owner ના ઉછીના અહીં દેખાતા નથી.</div><button class="btn pri" data-act="party-new" data-k="lender">+ ધીરનાર ઉમેરો</button></div></div>'
        : '<div class="card"><div class="empty"><b>હજી કોઈ પાર્ટી નથી</b><div>દુકાન, મુકાદમ, ક્લાયન્ટ કે ઉછીના આપનાર — બધા અહીં. દરેકનું ખાતું આપમેળે બનશે.</div><button class="btn pri" data-act="party-new" data-k="' + (UI.pk || 'vendor') + '">+ પાર્ટી ઉમેરો</button></div></div>')
  );
}
function viewLedger(pid) {
  const p = S.rec.get(pid);
  const mem = isMember();
  if (!p || p.x || (mem && p.k !== 'lender')) {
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
        esc(r.t === 'exp' && r.c === 'int' ? 'વ્યાજ ચૂકવ્યું' : TYPES[r.t].l) + // interest on a lender's account says so
        '</span><span class="small mut num">' +
        fmtD(r.d, { year: true }) +
        '</span></div><div class="t2">' +
        [
          r.ra ? esc(r.ra) : '',
          r.gs ? 'Gross ' + money(r.gs) + ' − કપાત ' + money(dedSum(r)) : '',
          r.rel ? 'Retention / SD પાછું' : '',
          isMatRec(r) ? matBits(r).join(' · ') + (billOf(r) ? ' · <b>બિલ ' + esc(billOf(r).bn || '') + ' માં</b>' : '') : '',
          isBillIn(r) ? billInBits(r).join(' · ') : '',
          esc(r.n || ''),
          r.s && !UI.site ? esc(nameOf(r.s)) : '',
          TYPES[r.t].cash ? esc(nameOf(r.p)) + ' ' + (r.m || '') : '',
        ]
          .filter(Boolean)
          .join(' · ') +
        '</div></div><div style="text-align:right"><div class="amt num ' +
        (eff > 0 ? 'exp' : eff < 0 ? 'inc' : 'neu') +
        '">' +
        (isMatRec(r) && !r.a ? (billOf(r) ? 'બિલમાં' : 'રકમ બાકી') : money(r.a)) +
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
          ['exp', '+ વ્યાજ ચૂકવ્યું', 'int'], // a site's expense with category વ્યાજ, naming him
        ].filter((a) => !mem || memberTypes().includes(a[0]))
      : p.k === 'client'
        ? [['inc', '+ આવક']].concat(depOk() ? [['dep', '+ ડિપોઝિટ આપી'], ['depr', 'ડિપોઝિટ પાછી મળી']] : [])
        : [
            ['bill', '+ ઉધાર બિલ'],
            ['pay', '+ ચૂકવણી'],
            ['exp', '+ રોકડ ખરીદી'],
          ];
  return (
    '<div class="row"><button class="btn sm" data-act="party-back">‹ પાછા</button><div class="grow"></div>' +
    // a user edits only a lender he added himself (the Sheet refuses any other)
    (!mem || String(p.id).indexOf(myUid() + '-p') === 0 ? '<button class="btn sm" data-act="party-edit" data-id="' + p.id + '">Edit</button>' : '') +
    '</div>' +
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
    (p.k === 'vendor' || p.k === 'mukadam' ? waitCard(p.id) : '') +
    '<div class="chipwrap">' +
    acts.map((a) => '<button class="chip" data-act="tx-new" data-t="' + a[0] + '" data-pt="' + p.id + '"' + (a[2] ? ' data-c="' + a[2] + '"' : '') + '>' + a[1] + '</button>').join('') +
    // the supplier's bill for the material noted trip by trip (quantity only): one entry, matched to its trips
    ((p.k === 'vendor' || p.k === 'mukadam') && isOwner() ? '<button class="chip" data-act="billin" data-pt="' + p.id + '">+ બિલ આવ્યું</button>' : '') +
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
