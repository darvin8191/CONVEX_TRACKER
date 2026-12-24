/* ---------- views: report ---------- */
/** "મારી મૂડી": the owner's own cash and bank (UPI with it) — what went out, what came in, and the capital left in. */
function capitalCard() {
  const C = ownCapital();
  if (!C.all.out && !C.all.in && !C.cash.out && !C.bank.out && !C.cash.in && !C.bank.in) return '';
  const own = payers().filter((p) => !p.sv);
  const tile = (l, x) =>
    '<div class="kpi"><div class="l">' +
    l +
    (x.net < 0 ? ' — ખાતામાં બાકી' : '') +
    '</div><div class="v num' +
    (x.net < 0 ? ' inc' : '') +
    '">' +
    money(Math.abs(x.net)) +
    '</div><div class="small mut num">ગયા ' +
    money(x.out) +
    '<br>આવ્યા ' +
    money(x.in) +
    '</div></div>';
  return (
    '<div class="card"><h2>મારી મૂડી — ' +
    esc(own.length === 1 ? own[0].n : 'તમારા ખાતાં') +
    (UI.site && sites(true).length > 1 ? ' (બધી sites)' : '') +
    '</h2><div class="kpis">' +
    tile('Cash', C.cash) +
    tile('Bank (UPI સહિત)', C.bank) +
    tile('કુલ મૂડી', C.all) +
    '</div><div class="note">મૂડી = તમારા ખાતામાંથી ગયા − એમાં આવ્યા (ઉછીના, આવક, પાછા મળ્યા). Supervisor ને આપેલા "ગયા" માં, એણે પાછા આપેલા "આવ્યા" માં. Cash ↔ Bank ફેરબદલી કુલ માં ગણાતી નથી.</div></div>'
  );
}
function viewReport() {
  if (!sites().length) return needSite();
  const ym = UI.rym;
  const sid = UI.site;
  const sm = siteSummary(sid, ym);
  const sa = siteSummary(sid, '');
  const pools = poolBalances();
  const ps = payers();
  let poolRows = '';
  let total = 0;
  // the owner's own pool below zero is money from his own pocket: "મૂડીમાંથી ₹…", not a red minus
  const capTxt = (v) => (v < 0 ? 'મૂડીમાંથી ' + money(-v) : money(v));
  for (const p of ps)
    for (const m of MODES) {
      const v = pools.get(p.id + '|' + m[0]) || 0;
      total += v;
      if (v || m[0] === 'cash')
        poolRows +=
          '<tr><td>' +
          esc(p.n) +
          '</td><td><span class="tag ' +
          m[0] +
          '">' +
          m[1] +
          '</span></td><td class="r num ' +
          (v < 0 && p.sv ? 'exp' : '') +
          '" style="font-weight:700">' +
          (p.sv ? money(v) : capTxt(v)) +
          '</td></tr>';
    }
  for (const [k, v] of pools) {
    const [p] = k.split('|');
    if (!ps.find((x) => x.id === p)) {
      total += v;
      poolRows += '<tr><td class="mut">(' + esc(p) + ')</td><td></td><td class="r num">' + money(v) + '</td></tr>';
    }
  }
  // labour: each gang as one line (its earnings follow its own basis), then labourers in no gang
  const inSite = (x) => !sid || !x.s || x.s === sid;
  const gangs = gangsAll().filter((g) => inSite(g));
  // labourers in no gang: this site's figures only (one who worked at two sites shows each site its own part)
  const busyL = new Set();
  for (const r of S.rec.values()) if (!r.x && r.l && (!sid || r.s === sid) && (r.t === 'att' || r.t === 'upad' || r.t === 'settle')) busyL.add(r.l);
  const labs = labsAll().filter((l) => (!l.g || !gangOf(l.g)) && ((inSite(l) && l.act !== false) || busyL.has(l.id)));
  let labRows = '',
    tBaki = 0,
    tE = 0,
    tP = 0;
  const labLine = (name, sub, m, a) =>
    '<tr><td>' +
    name +
    (sub ? '<div class="small mut">' + sub + '</div>' : '') +
    '</td><td class="r num">' +
    num(m.days) +
    '</td><td class="r num">' +
    money(m.earned) +
    '</td><td class="r num upad">' +
    money(m.paid) +
    '</td><td class="r num ' +
    (a.baki >= 0 ? 'inc' : 'exp') +
    '" style="font-weight:700">' +
    money(a.baki) +
    '</td></tr>';
  for (const g of gangs) {
    const m = gangStats(g.id, { ym });
    const a = gangStats(g.id);
    tBaki += a.baki;
    tE += m.earned;
    tP += m.paid;
    if (!m.days && !m.paid && !a.baki && !m.byMapa) continue;
    labRows += labLine(
      esc(g.n),
      esc(wkLabel(g.wk)) + ' · ' + esc(basisLabel(g)) + (m.byMapa || a.basis === 'mapa' ? ' (માપથી ' + money(m.byMapa) + ', હાજરીથી ' + money(m.byAtt) + ')' : ''),
      m,
      a,
    );
  }
  for (const l of labs) {
    // a site's own figures (they add up across sites, and a manager of this site sees the same); one who also worked
    // at another site (a labourer of no fixed site, from older versions) shows his whole balance below his name
    const m = labStats(l.id, ym, sid);
    const a = labStats(l.id, '', sid);
    let other = false;
    if (sid) for (const r of S.rec.values()) if (!r.x && r.l === l.id && r.s !== sid && (r.t === 'att' || r.t === 'upad' || r.t === 'settle')) other = true;
    tBaki += a.baki;
    tE += m.earned;
    tP += m.paid;
    if (!m.days && !m.paid && !a.baki) continue;
    labRows += labLine(esc(l.n), other ? 'બધી sites નું બાકી ' + money(labStats(l.id).baki) : '', m, a);
  }
  const ls = loansSummary();
  // a site's report: its retention, deposits and TDS are its own (each RA bill and deposit names its site); party dues
  // and loans are of the whole business and say so (with one site there is nothing to tell apart)
  const cl = clientSummary('', '', sid);
  const fy = fyOf(ym + '-01'); // the financial year of the month chosen above (March of last year shows that year)
  const clFy = clientSummary('', fy, sid);
  const dpS = depositsSummary(sid);
  const allS = sid && sites(true).length > 1 ? ' (બધી sites)' : '';
  let owe = 0;
  for (const p of parties()) if (p.k !== 'lender' && p.k !== 'client') owe += Math.max(0, partyBal(p.id).owe);
  // cash book (રોજમેળ) for selected pool
  const poolKeys = [];
  for (const p of ps) for (const m of MODES) poolKeys.push([p.id + '|' + m[0], p.n + ' · ' + m[1]]);
  if (!UI.rpool && poolKeys.length) UI.rpool = poolKeys[0][0];
  const [rp, rm] = (UI.rpool || '|').split('|');
  const cb = [];
  let open = 0; // everything of this pool and mode dated before the month
  for (const r of S.rec.values()) {
    if (r.x) continue;
    const T = TYPES[r.t];
    if (!T || !T.cash) continue;
    let v = 0;
    if (r.t === 'xfer') {
      if (r.p === rp && (r.m || 'cash') === rm) v -= r.a || 0;
      if (r.p2 === rp && (r.m2 || 'cash') === rm) v += r.a || 0;
    } else if (r.p === rp && (r.m || 'cash') === rm) v = T.sign * (r.a || 0);
    if (!v) continue;
    if (r.d < ym + '-01') open += v;
    else if (r.d.startsWith(ym)) cb.push({ r, v });
  }
  cb.sort((a, b) => (a.r.d < b.r.d ? -1 : a.r.d > b.r.d ? 1 : a.r.u - b.r.u));
  open = r2(open);
  let run = open;
  const cbRows = cb
    .map((x) => {
      run = r2(run + x.v);
      return (
        '<tr><td class="num">' +
        fmtD(x.r.d) +
        '</td><td>' +
        esc(x.r.n || (x.r.l ? nameOf(x.r.l) : x.r.pt ? nameOf(x.r.pt) : catLabel(x.r.c) || TYPES[x.r.t].l)) +
        '<div class="small mut">' +
        esc(TYPES[x.r.t].l) +
        (x.r.s && !sid ? ' · ' + esc(siteOf(x.r.s) ? siteOf(x.r.s).code : '') : '') +
        '</div></td><td class="r num ' +
        (x.v > 0 ? 'inc' : 'exp') +
        '">' +
        money(x.v, true) +
        '</td><td class="r num">' +
        money(run) +
        '</td></tr>'
      );
    })
    .join('');
  const RS = [
    ['', 'સારાંશ'],
    ['cash', 'પૈસા / રોજમેળ'],
    ['lab', 'મજૂરી'],
    ['mat', 'માલ'],
    ['party', 'પાર્ટી'],
    ['ra', 'RA / TDS'],
  ];
  if (isMember()) RS.splice(1, 1); // a member's own money: the "મારો હિસાબ" card on the ખર્ચ tab (older moves come as one opening)
  if (!RS.some((x) => x[0] === UI.rs)) UI.rs = '';
  const tabs = '<div class="chips tabs1">' + RS.map(([k, l]) => '<button class="chip' + (UI.rs === k ? ' on' : '') + '" data-act="rs" data-k="' + k + '">' + l + '</button>').join('') + '</div>';
  const part = {
    '': () =>
    '<div class="card"><h2>આ મહિનો</h2><div class="kpis"><div class="kpi"><div class="l">આવક</div><div class="v num inc">' +
    money(sm.inc) +
    '</div></div><div class="kpi"><div class="l">રોકડ ખર્ચ (ઉપાડ સહિત)</div><div class="v num exp">' +
    money(sm.out) +
    '</div></div><div class="kpi"><div class="l">ઉધાર બિલ</div><div class="v num">' +
    money(sm.bill) +
    '</div></div><div class="kpi"><div class="l">મજૂરી કમાણી / ચૂકવી</div><div class="v num">' +
    money(sm.labE) +
    ' / ' +
    money(sm.labP) +
    '</div></div></div></div>' +
    '<div class="card"><h2>કુલ (શરૂઆતથી)</h2><div class="kpis"><div class="kpi"><div class="l">આવક</div><div class="v num inc">' +
    money(sa.inc) +
    '</div></div><div class="kpi"><div class="l">રોકડ ખર્ચ</div><div class="v num exp">' +
    money(sa.out) +
    '</div></div><div class="kpi"><div class="l">Net</div><div class="v num ' +
    (sa.inc - sa.out >= 0 ? 'inc' : 'exp') +
    '">' +
    money(sa.inc - sa.out, true) +
    '</div></div><div class="kpi"><div class="l">મજૂર બાકી (બધા)</div><div class="v num ' +
    (tBaki > 0 ? 'upad' : 'inc') +
    '">' +
    money(tBaki) +
    '</div></div><div class="kpi"><div class="l">પાર્ટી બાકી' +
    (isMember() ? ' (તમારી sites ની entries)' : allS) +
    '</div><div class="v num exp">' +
    money(owe) +
    '</div></div>' +
    // loans are the owner's, and of the users he gave "ઉછીના" (they never reach anybody else, so "₹0" would mislead)
    (can('loan')
      ? '<div class="kpi"><div class="l">ઉછીના આપવાના / લેવાના' + allS + '</div><div class="v num"><span class="lin">' +
        money(ls.weOwe) +
        '</span> / <span class="lout">' +
        money(ls.theyOwe) +
        '</span></div></div>'
      : '') +
    (Math.round(Math.abs(cl.retDue)) ? '<div class="kpi"><div class="l">Client પાસે Retention (RA કપાત) બાકી</div><div class="v num upad">' + money(cl.retDue) + '</div></div>' : '') +
    (isOwner() && Math.round(Math.abs(dpS.due)) ? '<div class="kpi"><div class="l">ડિપોઝિટ (EMD / SD) પાછી લેવાની</div><div class="v num lout">' + money(dpS.due) + '</div></div>' : '') +
    (Math.round(clFy.ded.tds + clFy.ded.gst)
      ? '<div class="kpi"><div class="l">TDS / GST-TDS કપાયા (FY ' + fy + ')</div><div class="v num">' + money(clFy.ded.tds) + ' / ' + money(clFy.ded.gst) + '</div></div>'
      : '') +
    '</div></div>' +
    (isOwner() ? capitalCard() : '') +
    (isOwner()
      ? '<div class="card"><h2>Export / Backup</h2><div class="chipwrap"><button class="btn" data-act="export-xlsx">⬇ Excel (બધું)</button><button class="btn" data-act="export-json">⬇ JSON backup</button><button class="btn" data-act="import-json">⬆ JSON import</button></div><div class="note">રોજ સાંજે JSON backup લઈ Google Drive માં મૂકો — cloud sync હોય તોય. Excel export માં Transactions, Material, Attendance, Labour, Gangs, Parties, Pools sheets છે.</div></div>'
      : ''),
    cash: () =>
    '<div class="card"><h2>પૈસા ક્યાં છે (બધી sites, કોના · ક્યાં)</h2><div class="scrollx" style="border:0"><table class="rep"><thead><tr><th>કોના</th><th>ક્યાં</th><th class="r">Balance</th></tr></thead><tbody>' +
    poolRows +
    '<tr><td colspan="2" style="font-weight:700">કુલ</td><td class="r num" style="font-weight:700">' +
    capTxt(total) +
    '</td></tr></tbody></table></div><div class="note">Opening balance નાખવા: + → Opening balance. Transfer = તમે → supervisor ને રોકડા, કે cash → bank.</div></div>' +
      (isOwner() ? supervisorCard() : '') +
    '<div class="card"><h2>રોજમેળ (cash book)</h2><select class="inp" data-act="rpool" style="margin-bottom:8px">' +
    poolKeys.map((k) => '<option value="' + k[0] + '"' + (k[0] === UI.rpool ? ' selected' : '') + '>' + esc(k[1]) + '</option>').join('') +
    '</select>' +
    (cb.length
      ? '<div class="scrollx" style="border:0"><table class="rep"><thead><tr><th>તારીખ</th><th>વિગત</th><th class="r">રકમ</th><th class="r">Balance</th></tr></thead><tbody><tr><td></td><td class="mut">Opening</td><td></td><td class="r num">' +
        money(open) +
        '</td></tr>' +
        cbRows +
        '</tbody></table></div>'
      : '<div class="note">આ મહિને આ ખાતામાં entry નથી.</div>') +
    '</div>',
    lab: () =>
    '<div class="card"><h2>મજૂર હિસાબ — ' +
    fmtYM(ym) +
    ' (બાકી = કુલ)</h2>' +
    (labRows
      ? '<div class="scrollx" style="border:0"><table class="rep"><thead><tr><th>નામ</th><th class="r">દિવસ</th><th class="r">કમાણી</th><th class="r">ચૂકવ્યું</th><th class="r">કુલ બાકી</th></tr></thead><tbody>' +
        labRows +
        '<tr><td style="font-weight:700">કુલ</td><td></td><td class="r num" style="font-weight:700">' +
        money(tE) +
        '</td><td class="r num" style="font-weight:700">' +
        money(tP) +
        '</td><td class="r num" style="font-weight:700">' +
        money(tBaki) +
        '</td></tr></tbody></table></div>'
      : '<div class="note">આ મહિને હાજરી નથી.</div>') +
    '</div>' +
    otReportCard(sid, ym),
    mat: () => matRegisterCard(sid, ym),
    party: () => partyDuesCard(sid),
    ra: () => raCard(),
  };
  return (
    '<div class="datebar"><button class="nav" data-act="rym" data-n="-1">‹</button><div class="d">' +
    fmtYM(ym) +
    (sid ? ' · ' + esc(curSite().n) : ' · બધી sites') +
    '</div><button class="nav" data-act="rym" data-n="1">›</button></div>' +
    tabs +
    part[UI.rs]()
  );
}

/** Who is owed what: suppliers and contractors (bills − payments), with the ones owed most first. */
function partyDuesCard(sid) {
  const rows = parties()
    .filter((p) => p.k === 'vendor' || p.k === 'mukadam')
    .map((p) => ({ p, b: partyBal(p.id) }))
    .filter((x) => x.b.n)
    .sort((a, b) => b.b.owe - a.b.owe);
  let t = 0;
  const body = rows
    .map((x) => {
      t += Math.max(0, x.b.owe);
      return (
        '<tr><td>' +
        esc(x.p.n) +
        '</td><td class="r num">' +
        money(x.b.bill) +
        '</td><td class="r num upad">' +
        money(x.b.pay) +
        '</td><td class="r num ' +
        (x.b.owe > 0 ? 'exp' : 'inc') +
        '" style="font-weight:700">' +
        money(x.b.owe) +
        '</td></tr>'
      );
    })
    .join('');
  return (
    '<div class="card"><h2>પાર્ટી બાકી (બધી sites)</h2>' +
    (rows.length
      ? '<div class="scrollx" style="border:0"><table class="rep"><thead><tr><th>પાર્ટી</th><th class="r">બિલ</th><th class="r">ચૂકવ્યા</th><th class="r">બાકી</th></tr></thead><tbody>' +
        body +
        '<tr><td style="font-weight:700">કુલ આપવાના</td><td></td><td></td><td class="r num exp" style="font-weight:700">' +
        money(t) +
        '</td></tr></tbody></table></div><div class="note">દરેક પાર્ટીનું પૂરું ખાતું: પાર્ટી tab → નામ.</div>'
      : '<div class="note">હજી કોઈ પાર્ટીનું બિલ કે ચૂકવણી નથી.</div>') +
    '</div>'
  );
}
/** Client bills: gross, deductions, received, retention still with the client; TDS of the financial year of the month
 *  chosen above (from April the year just ended — the one Form 26AS needs — is one tap on a March away). A site's report
 *  shows that site's bills. */
function raCard() {
  const sid = UI.site;
  const fy = fyOf(UI.rym + '-01');
  const all = clientSummary('', '', sid);
  const yr = clientSummary('', fy, sid);
  const dp = depositsSummary(sid);
  return (
    '<div class="card"><h2>RA બિલ / કપાત' +
    (sid && sites(true).length > 1 && siteOf(sid) ? ' — ' + esc(siteOf(sid).n) : '') +
    '</h2><div class="kpis"><div class="kpi"><div class="l">Retention (RA કપાત) client પાસે બાકી</div><div class="v num upad">' +
    money(all.retDue || 0) +
    '</div></div>' +
    (isOwner() && Math.round(Math.abs(dp.due))
      ? '<div class="kpi"><div class="l">ડિપોઝિટ (EMD / SD) પાછી લેવાની</div><div class="v num lout">' + money(dp.due) + '</div></div>'
      : '') +
    '<div class="kpi"><div class="l">TDS (FY ' +
    fy +
    ')</div><div class="v num">' +
    money(yr.ded.tds || 0) +
    '</div></div><div class="kpi"><div class="l">GST-TDS (FY ' +
    fy +
    ')</div><div class="v num">' +
    money(yr.ded.gst || 0) +
    '</div></div></div><div class="note">બીજા વર્ષનો TDS: ઉપર એ વર્ષનો કોઈ મહિનો પસંદ કરો (FY = April–March). દરેક client નો હિસાબ: પાર્ટી tab → ક્લાયન્ટ. TDS નો મેળ Form 26AS સાથે CA પાસે કરાવો.</div></div>'
  );
}
