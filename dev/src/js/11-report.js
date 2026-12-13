/* ---------- views: report ---------- */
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
          (v < 0 ? 'exp' : '') +
          '" style="font-weight:700">' +
          money(v) +
          '</td></tr>';
    }
  for (const [k, v] of pools) {
    const [p] = k.split('|');
    if (!ps.find((x) => x.id === p)) {
      total += v;
      poolRows += '<tr><td class="mut">(' + esc(p) + ')</td><td></td><td class="r num">' + money(v) + '</td></tr>';
    }
  }
  const labs = labsAll().filter((l) => l.act !== false || labStats(l.id).baki !== 0);
  let labRows = '',
    tBaki = 0,
    tE = 0,
    tP = 0;
  for (const l of labs) {
    const m = labStats(l.id, ym);
    const a = labStats(l.id);
    tBaki += a.baki;
    tE += m.earned;
    tP += m.paid;
    if (!m.days && !m.paid && !a.baki) continue;
    labRows +=
      '<tr><td>' +
      esc(l.n) +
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
  }
  const ls = loansSummary();
  const cl = clientSummary('');
  const fy = fyOf(todayISO());
  const clFy = clientSummary('', fy);
  let owe = 0;
  for (const p of parties()) if (p.k !== 'lender' && p.k !== 'client') owe += Math.max(0, partyBal(p.id).owe);
  // cash book (રોજમેળ) for selected pool
  const poolKeys = [];
  for (const p of ps) for (const m of MODES) poolKeys.push([p.id + '|' + m[0], p.n + ' · ' + m[1]]);
  if (!UI.rpool && poolKeys.length) UI.rpool = poolKeys[0][0];
  const [rp, rm] = (UI.rpool || '|').split('|');
  const cb = [];
  for (const r of S.rec.values()) {
    if (r.x) continue;
    const T = TYPES[r.t];
    if (!T || !T.cash) continue;
    if (!r.d.startsWith(ym)) continue;
    let v = 0;
    if (r.t === 'xfer') {
      if (r.p === rp && r.m === rm) v -= r.a;
      if (r.p2 === rp && r.m2 === rm) v += r.a;
    } else if (r.p === rp && r.m === rm) v = T.sign * r.a;
    if (v) cb.push({ r, v });
  }
  cb.sort((a, b) => (a.r.d < b.r.d ? -1 : a.r.d > b.r.d ? 1 : a.r.u - b.r.u));
  let open = pools.get(UI.rpool) || 0;
  for (const x of cb) open -= x.v;
  let run = open;
  const cbRows = cb
    .map((x) => {
      run += x.v;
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
  return (
    '<div class="datebar"><button class="nav" data-act="rym" data-n="-1">‹</button><div class="d">' +
    fmtYM(ym) +
    (sid ? ' · ' + esc(curSite().n) : ' · બધી sites') +
    '</div><button class="nav" data-act="rym" data-n="1">›</button></div>' +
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
    '</div></div><div class="kpi"><div class="l">પાર્ટી બાકી</div><div class="v num exp">' +
    money(owe) +
    '</div></div><div class="kpi"><div class="l">ઉછીના આપવાના / લેવાના</div><div class="v num"><span class="lin">' +
    money(ls.weOwe) +
    '</span> / <span class="lout">' +
    money(ls.theyOwe) +
    '</span></div></div>' +
    (Math.round(cl.retDue) ? '<div class="kpi"><div class="l">Client પાસે Retention / SD બાકી</div><div class="v num upad">' + money(cl.retDue) + '</div></div>' : '') +
    (Math.round(clFy.ded.tds + clFy.ded.gst)
      ? '<div class="kpi"><div class="l">TDS / GST-TDS કપાયા (FY ' + fy + ')</div><div class="v num">' + money(clFy.ded.tds) + ' / ' + money(clFy.ded.gst) + '</div></div>'
      : '') +
    '</div></div>' +
    '<div class="card"><h2>પૈસા ક્યાં છે (બધી sites, કોના · ક્યાં)</h2><div class="scrollx" style="border:0"><table class="rep"><thead><tr><th>કોના</th><th>ક્યાં</th><th class="r">Balance</th></tr></thead><tbody>' +
    poolRows +
    '<tr><td colspan="2" style="font-weight:700">કુલ</td><td class="r num" style="font-weight:700">' +
    money(total) +
    '</td></tr></tbody></table></div><div class="note">Opening balance નાખવા: + → Opening balance. Transfer = Darvin → Ankur કે cash → bank.</div></div>' +
    supervisorCard() +
    matRegisterCard(sid, ym) +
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
    '</div>' +
    '<div class="card"><h2>Export / Backup</h2><div class="chipwrap"><button class="btn" data-act="export-xlsx">⬇ Excel (બધું)</button><button class="btn" data-act="export-json">⬇ JSON backup</button><button class="btn" data-act="import-json">⬆ JSON import</button></div><div class="note">રોજ સાંજે JSON backup લઈ Google Drive માં મૂકો — cloud sync હોય તોય. Excel export માં Transactions, Material, Attendance, Labour, Parties, Pools sheets છે.</div></div>'
  );
}
