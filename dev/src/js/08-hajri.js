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
function viewHajri() {
  const site = curSite();
  if (!site)
    return sites().length
      ? '<div class="card"><div class="empty"><b>હાજરી માટે એક site પસંદ કરો</b><button class="btn pri" data-act="sites">Site પસંદ કરો</button></div></div>'
      : needSite();
  if (UI.grid) return viewGrid(site);
  const d = UI.date;
  const labs = labsForSite(site.id);
  const others = isMember() ? [] : labsAll().filter((l) => l.act !== false && l.s && l.s !== site.id);
  const mem = isMember(),
    cAtt = can('att'),
    cUp = can('upad');
  let present = 0,
    headDays = 0,
    upToday = 0,
    marked = 0;
  for (const r of S.rec.values()) if (!r.x && r.t === 'upad' && r.d === d && r.s === site.id) upToday += r.a || 0;
  const rows = labs
    .map((l) => {
      const a = attOn(l.id, d);
      const v = a ? a.v : null;
      if (v != null) marked++;
      if (v > 0) {
        present++;
        headDays += v;
      }
      let up = 0;
      for (const r of S.rec.values()) if (!r.x && r.t === 'upad' && r.d === d && r.l === l.id) up += r.a || 0;
      const rate = rateOn(l, d);
      let ctl;
      if (!cAtt) ctl = '<div class="pill" style="background:var(--soft)">' + (v == null ? '–' : num(v)) + '</div>';
      else if (l.k === 'G')
        ctl =
          '<div class="step"><button data-act="attstep" data-l="' +
          l.id +
          '" data-dv="-0.5" aria-label="ઘટાડો">−</button><button class="v' +
          (v ? '' : ' z') +
          '" data-act="attnum" data-l="' +
          l.id +
          '">' +
          (v == null ? '–' : num(v)) +
          '</button><button data-act="attstep" data-l="' +
          l.id +
          '" data-dv="0.5" aria-label="વધારો">+</button></div>';
      else
        ctl =
          '<div class="seg"><button class="' +
          (v === 0 ? 'a' : '') +
          '" data-act="att" data-l="' +
          l.id +
          '" data-v="0">A</button><button class="' +
          (v === 0.5 ? 'h' : '') +
          '" data-act="att" data-l="' +
          l.id +
          '" data-v="0.5">½</button><button class="' +
          (v === 1 ? 'p' : '') +
          '" data-act="att" data-l="' +
          l.id +
          '" data-v="1">P</button><button class="' +
          (v > 1 ? 'o' : '') +
          '" data-act="attot" data-l="' +
          l.id +
          '">' +
          (v > 1 ? 'OT ' + num(v) : 'OT') +
          '</button></div>';
      return (
        '<div class="lab"><button class="nm" data-act="lab-detail" data-l="' +
        l.id +
        '"><b>' +
        esc(l.n) +
        '</b><span class="num">' +
        (mem
          ? l.k === 'G'
            ? 'ગેંગ (head-count)'
            : 'મજૂર'
          : (l.k === 'G' ? 'ગેંગ · ' : '') + (rate ? '₹' + NF.format(rate) + (l.k === 'G' ? '/head' : '/દિવસ') : '<b class="exp">⚠ bhav બાકી</b>')) +
        (a && a.s !== site.id ? ' · બીજી site' : '') +
        (a && a.rj ? ' · <b class="exp">⚠ cloud માં ગઈ નથી: ' + esc(REJ_WHY[a.rj] || a.rj) + '</b>' : '') +
        '</span></button>' +
        (cUp ? '<button class="upbtn' + (up ? ' has' : '') + '" data-act="upad" data-l="' + l.id + '">' + (up ? 'ઉપાડ<br>' + money(up) : 'ઉપાડ') + '</button>' : '') +
        ctl +
        '</div>'
      );
    })
    .join('');
  const dt = parseISO(d);
  const isToday = d === todayISO();
  return (
    '<div class="datebar"><button class="nav" data-act="date" data-n="-1" aria-label="આગલો દિવસ">‹</button><button class="d" data-act="datepick">' +
    GDAY[dt.getDay()] +
    ' ' +
    fmtD(d, { year: true }) +
    '</button><button class="nav" data-act="date" data-n="1" aria-label="પછીનો દિવસ">›</button></div>' +
    (isLockedDay(site.id, d) ? '<div class="note">🔒 આ દિવસનો હિસાબ બંધ છે' + (mem ? ' — ફેરફાર owner જ કરી શકે' : ' — supervisor બદલી નહીં શકે') + '</div>' : '') +
    '<div class="chips">' +
    (isToday ? '' : '<button class="chip" data-act="datetoday">આજે</button>') +
    (cAtt ? '<button class="chip" data-act="allpresent">✓ બધા હાજર</button>' : '') +
    (cUp ? '<button class="chip" data-act="kharchi">બધાને kharchi</button>' : '') +
    '<button class="chip" data-act="grid">▦ મહિનાનું grid</button></div>' +
    '<div class="kpis"><div class="kpi"><div class="l">હાજર / કુલ</div><div class="v num">' +
    present +
    ' / ' +
    labs.length +
    '</div></div><div class="kpi"><div class="l">હાજરી (head-days)</div><div class="v num">' +
    num(headDays) +
    '</div></div>' +
    (cUp ? '<div class="kpi"><div class="l">આજનો ઉપાડ</div><div class="v num upad">' + money(upToday) + '</div></div>' : '') +
    '</div>' +
    (labs.length
      ? '<div class="list">' + rows + '</div>'
      : '<div class="card"><div class="empty"><b>હજી કોઈ મજૂર નથી</b><div>' +
        (mem ? 'નામ નાખો' : 'નામ અને bhav નાખો') +
        ' — પછી રોજ A / ½ / P tap કરો.</div>' +
        (cAtt ? '<button class="btn pri" data-act="lab-new">+ મજૂર ઉમેરો</button>' : '') +
        '</div></div>') +
    (labs.length && cAtt ? '<button class="btn wide" data-act="lab-new">+ મજૂર ઉમેરો</button>' : '') +
    (others.length
      ? '<details class="card"><summary style="cursor:pointer;font-weight:600">બીજી site ના મજૂરો (' +
        others.length +
        ')</summary><div class="list" style="margin-top:8px">' +
        others
          .map(
            (l) =>
              '<button class="it" data-act="lab-detail" data-l="' +
              l.id +
              '"><div class="main"><div class="t1">' +
              esc(l.n) +
              '</div><div class="t2">' +
              esc(nameOf(l.s)) +
              '</div></div><span class="small mut">edit →</span></button>',
          )
          .join('') +
        '</div></details>'
      : '')
  );
}
function viewGrid(site) {
  const ym = UI.ym;
  const n = daysInMonth(ym);
  const labs = labsAll().filter((l) => l.act !== false && (!l.s || l.s === site.id));
  const extra = new Set();
  for (const r of S.rec.values()) if (!r.x && r.t === 'att' && r.s === site.id && r.d.startsWith(ym)) extra.add(r.l);
  const all = labs.slice();
  for (const id of extra) if (!all.find((l) => l.id === id) && S.rec.get(id)) all.push(S.rec.get(id));
  let head = '<tr><th class="nm">મજૂર</th>';
  for (let i = 1; i <= n; i++) {
    const dow = parseISO(ym + '-' + String(i).padStart(2, '0')).getDay();
    head += '<th' + (dow === 0 ? ' class="sun"' : '') + '>' + i + '</th>';
  }
  const mem = isMember();
  head += '<th>દિવસ</th>' + (mem ? '' : '<th>કમાણી</th><th>ઉપાડ</th><th>બાકી</th>') + '</tr>';
  let body = '',
    tDays = 0,
    tE = 0,
    tU = 0;
  for (const l of all) {
    const st = labStats(l.id, ym);
    tDays += st.days;
    tE += st.earned;
    tU += st.paid;
    let row =
      '<tr><td class="nm"><button data-act="lab-detail" data-l="' + l.id + '" style="font-weight:600;text-align:left">' + esc(l.n) + '</button></td>';
    for (let i = 1; i <= n; i++) {
      const d = ym + '-' + String(i).padStart(2, '0');
      const a = attOn(l.id, d);
      const v = a ? a.v : null;
      const dow = parseISO(d).getDay();
      let cls = v == null ? (dow === 0 ? 'sun' : '') : v === 0 ? 'a' : v === 0.5 ? 'h' : v > 1 ? 'o' : 'p';
      row +=
        '<td class="' +
        cls +
        '"><button data-act="gridday" data-d="' +
        d +
        '" style="width:100%;min-height:28px">' +
        (v == null ? '·' : v === 0 ? '0' : v === 0.5 ? '½' : num(v)) +
        '</button></td>';
    }
    if (mem) {
      body += row + '<td class="num">' + num(st.days) + '</td></tr>';
      continue;
    }
    row +=
      '<td class="num">' +
      num(st.days) +
      '</td><td class="num">' +
      money(st.earned) +
      '</td><td class="num upad">' +
      money(st.paid) +
      '</td><td class="num ' +
      (st.baki >= 0 ? 'inc' : 'exp') +
      '">' +
      money(st.baki) +
      '</td></tr>';
    body += row;
  }
  return (
    '<div class="datebar"><button class="nav" data-act="ym" data-n="-1">‹</button><div class="d">' +
    fmtYM(ym) +
    ' · ' +
    esc(site.n) +
    '</div><button class="nav" data-act="ym" data-n="1">›</button></div>' +
    '<div class="chips"><button class="chip on" data-act="grid">✓ દિવસ view</button>' +
    (mem ? '' : '<button class="chip" data-act="export-grid">Excel</button>') +
    '</div>' +
    '<div class="kpis"><div class="kpi"><div class="l">કુલ હાજરી</div><div class="v num">' +
    num(tDays) +
    '</div></div>' +
    (mem
      ? ''
      : '<div class="kpi"><div class="l">કમાણી</div><div class="v num">' +
        money(tE) +
        '</div></div><div class="kpi"><div class="l">ચૂકવ્યું</div><div class="v num upad">' +
        money(tU) +
        '</div></div><div class="kpi"><div class="l">બાકી</div><div class="v num ' +
        (tE - tU >= 0 ? 'inc' : 'exp') +
        '">' +
        money(tE - tU) +
        '</div></div>') +
    '</div>' +
    '<div class="scrollx"><table class="grid"><thead>' +
    head +
    '</thead><tbody>' +
    body +
    '</tbody></table></div><div class="note">cell tap → તે દિવસ ખુલે. P = 1, ½ = અડધો, OT = 1.5 / 2, 0 = ગેરહાજર, · = ભરાયું નથી.</div>'
  );
}
