/* ---------- views: kharch ---------- */
function txRange() {
  const t = todayISO();
  switch (UI.f.range) {
    case 'today':
      return [t, t];
    case 'week':
      return [addDays(t, -6), t];
    case 'month':
      return [UI.rym + '-01', UI.rym + '-31'];
    default:
      return ['', '9'];
  }
}
function txRows() {
  const [from, to] = txRange();
  const q = (UI.f.q || '').trim().toLowerCase();
  const out = [];
  for (const r of S.rec.values()) {
    if (r.x || !TYPES[r.t]) continue;
    if (UI.site && (r.s !== UI.site || LOAN_T.includes(r.t))) continue; // loans are no site's (also those noted on one before 1.5)
    if (r.d < from || r.d > to) continue;
    if (UI.f.type && r.t !== UI.f.type) continue;
    if (UI.f.unv && !needsCheck(r)) continue;
    if (q) {
      const hay = [r.n, nameOf(r.pt), nameOf(r.l), nameOf(r.g), catLabel(r.c), TYPES[r.t].l, String(r.a), nameOf(r.p), matLabel(r), r.veh, r.ch, r.roy].join(' ').toLowerCase();
      if (!hay.includes(q)) continue;
    }
    out.push(r);
  }
  out.sort((a, b) => (a.d < b.d ? 1 : a.d > b.d ? -1 : b.u - a.u));
  return out;
}
function txLine(r, chMap) {
  const T = TYPES[r.t];
  const mem = isMember();
  const inPool = mem && r.t === 'xfer' && r.p2 === myPool();
  const tl = inPool ? 'Advance મળ્યા' : mem && MEMBER_TL[r.t] ? memberTL(r) : T.l;
  const amt =
    r.t === 'xfer'
      ? money(r.a)
      : r.t === 'bill' || r.t === 'mapa'
        ? r.a
          ? money(r.a)
          : billOf(r)
            ? 'બિલમાં'
            : 'રકમ બાકી'
        : r.t === 'cnt'
          ? 'ગણી ' + money(r.a)
          : money(r.a * T.sign, true);
  const who = r.g && nameOf(r.g) ? 'ગેંગ: ' + nameOf(r.g) : r.l ? nameOf(r.l) : r.pt ? nameOf(r.pt) : '';
  const bits = [];
  const mat = r.t === 'bill' && isMatRec(r);
  if (mat) bits.push(...matBits(r));
  if (isBillIn(r)) bits.push(...billInBits(r));
  if (r.t === 'inc' && (r.gs || r.ra)) bits.push((r.ra ? esc(r.ra) + ' · ' : '') + (r.gs ? 'Gross ' + money(r.gs) + ' − કપાત ' + money(dedSum(r)) : ''));
  if (r.rel) bits.push('Retention / SD પાછું');
  if (T.dk) bits.push(esc((DEP_KINDS.find((x) => x[0] === (r.c || 'oth')) || ['', ''])[1]));
  if (r.n) bits.push(esc(r.n));
  if (r.t === 'mapa') bits.push('<b>' + num(r.q) + ' ' + esc(r.qu || '') + ' × ₹' + num(r.rt) + '</b>');
  else if (r.q && !mat) bits.push('<b>' + num(r.q) + ' ' + esc(r.qu || '') + '</b>');
  if (who) bits.push(esc(who));
  if (isOwner() && r.by && r.by !== myUid() && userName(r.by)) bits.push('✍ ' + esc(userName(r.by)));
  if (!UI.site && r.s) bits.push(esc(siteOf(r.s) ? siteOf(r.s).code || siteOf(r.s).n : ''));
  const marks = [];
  if (r.vf) marks.push('<span class="tag inc">✔ ચકાસ્યું</span>');
  else if (isOwner() && needsCheck(r)) marks.push('<span class="tag upad">ચકાસો</span>');
  if (mem && memberBlock(r) === 'not_yours') marks.push('<span class="tag neu">Owner</span>');
  if (r.t === 'xfer' && (inPool || (isOwner() && r.ak))) marks.push(r.ak ? '<span class="tag inc">મળ્યા ✔</span>' : '<span class="tag upad">⏳ સ્વીકાર બાકી</span>');
  if (mem && isLockedDay(r.s, r.d)) marks.push('<span class="tag neu">🔒</span>');
  if (r.t === 'mapa' && !earnCounts(r)) marks.push('<span class="tag neu">ફક્ત સરખામણી</span>'); // that day the gang is paid by hajri
  const flags = mat ? matFlags(r, chMap) : [];
  const pm =
    r.t === 'xfer'
      ? esc(nameOf(r.p) || 'Owner') + ' · ' + (MODE_L[r.m] || 'Cash') + ' → ' + esc(nameOf(r.p2) || 'Owner') + ' · ' + (MODE_L[r.m2] || 'Cash')
      : T.cash
        ? '<span class="tag ' +
          (r.m || 'cash') +
          '">' +
          (nameOf(r.p) ? esc(nameOf(r.p)) + ' · ' : isMember() ? '' : '? · ') +
          (MODES.find((m) => m[0] === r.m) || ['', 'Cash'])[1] +
          '</span>'
        : isMember()
          ? ''
          : '<span class="tag neu">' +
            (r.t === 'mapa'
              ? 'ઠેકાની કમાણી (ઉધાર)'
              : mat && !r.a
                ? billOf(r)
                  ? 'બિલ ' + esc(billOf(r).bn || '') + ' માં'
                  : (r.c === 'mach' && !r.it ? '' : 'માલ આવ્યો — ') + 'રકમ નાખવાની બાકી'
                : isBillIn(r)
                  ? 'સપ્લાયર બિલ (ઉધાર)'
                  : 'ઉધાર') +
            '</span>';
  const rj =
    (r.rj ? '<div class="t2 exp" style="font-weight:700">⚠ cloud માં ગઈ નથી: ' + esc(REJ_WHY[r.rj] || r.rj) + '</div>' : '') +
    (flags.length ? '<div class="t2 exp" style="font-weight:700">⚠ ' + flags.map((f) => esc(f[1])).join(' · ') + '</div>' : '') +
    (isBillIn(r) && billDiffText(r) ? '<div class="t2 exp" style="font-weight:700">⚠ જથ્થામાં ફરક (બિલ − site): ' + esc(billDiffText(r)) + '</div>' : '');
  return (
    '<button class="it" data-act="tx-edit" data-id="' +
    r.id +
    '"><div class="main"><div class="t1"><span class="tag ' +
    T.cls +
    '">' +
    esc(mat && r.it ? matLabel(r) : r.c && T.cat ? catLabel(r.c) : tl) +
    '</span>' +
    ((mat && r.it) || (r.c && T.cat) ? '<span class="small mut">' + tl + '</span>' : '') +
    marks.join('') +
    '</div><div class="t2"' +
    (r.c === 'mach' ? ' style="white-space:normal"' : '') + // from what time to what time: read whole
    '>' +
    bits.join(' · ') +
    '</div><div class="t2">' +
    pm +
    '</div>' +
    rj +
    '</div><div class="amt num ' +
    (r.t === 'bill' || r.t === 'mapa' ? 'mut' : T.sign < 0 ? T.cls : T.sign > 0 ? T.cls : 'neu') +
    '">' +
    amt +
    '</div></button>'
  );
}
/** ખર્ચ tab: the first row of tabs (by type) and what each one holds. */
const KTABS = [
  ['', 'બધું', null],
  ['exp', 'ખર્ચ', ['exp']],
  ['mat', 'માલ', ['bill']],
  ['lab', 'મજૂરી', ['upad', 'settle', 'mapa']],
  ['pay', 'ચૂકવણી', ['pay']],
  ['inc', 'આવક', ['inc']],
  ['loan', 'ઉછીના', ['lin', 'lrep', 'lout', 'lrec']],
  ['dep', 'ડિપોઝિટ', ['dep', 'depr']],
  ['oth', 'બીજું', ['xfer', 'open', 'cnt']],
];
/** The second row of tabs: category of an expense, item of material, gang of labour money, party of a payment. */
function kharchSub(kt, r) {
  switch (kt) {
    case 'exp':
      return [r.c || 'oth', catLabel(r.c) || 'અન્ય'];
    case 'mat':
      return isBillIn(r) ? ['_bill', 'સપ્લાયર બિલ'] : r.c === 'mach' && !r.it ? ['_mach', 'JCB / મશીન'] : [r.it || '_', matLabel(r) || 'બીજો માલ'];
    case 'lab': {
      const g = crewGang(r);
      return g ? [g.id, g.n] : ['_l', 'એકલા મજૂર'];
    }
    case 'pay':
    case 'inc':
    case 'loan':
      return [r.pt || '_', nameOf(r.pt) || '—'];
    case 'dep':
      return [r.c || 'oth', (DEP_KINDS.find((x) => x[0] === (r.c || 'oth')) || ['', 'બીજી'])[1]];
    case 'oth':
      return [r.t, TYPES[r.t].l];
  }
  return ['', ''];
}
function viewKharch() {
  if (!sites().length) return needSite();
  const mem = isMember();
  UI.f.type = '';
  const all = txRows();
  const mt = mem ? memberTypes() : null;
  const tabs = KTABS.filter(([k, , ts]) => !(k === 'loan' && UI.site) && (!ts || !mem || ts.some((t) => mt.includes(t) || (t === 'xfer' && myPool()))));
  if (!tabs.some((t) => t[0] === UI.kt)) UI.kt = '';
  const tdef = tabs.find((t) => t[0] === UI.kt);
  const inTab = tdef[2] ? all.filter((r) => tdef[2].includes(r.t)) : all;
  const subs = new Map();
  if (UI.kt)
    for (const r of inTab) {
      const [k, l] = kharchSub(UI.kt, r);
      const x = subs.get(k) || { k, l, n: 0 };
      x.n++;
      subs.set(k, x);
    }
  if (UI.kc && !subs.has(UI.kc)) UI.kc = '';
  const rows = UI.kc ? inTab.filter((r) => kharchSub(UI.kt, r)[0] === UI.kc) : inTab;
  const tabCount = (ts) => (ts ? all.filter((r) => ts.includes(r.t)).length : all.length);
  const tabsHtml =
    '<div class="chips tabs1">' +
    tabs.map(([k, l, ts]) => '<button class="chip' + (UI.kt === k ? ' on' : '') + '" data-act="kt" data-k="' + k + '">' + l + ' <span class="cnt">' + tabCount(ts) + '</span></button>').join('') +
    '</div>' +
    (subs.size > 1
      ? '<div class="chips tabs2"><button class="chip' +
        (!UI.kc ? ' on' : '') +
        '" data-act="kc" data-k="">બધા</button>' +
        [...subs.values()]
          .sort((a, b) => b.n - a.n)
          .map((x) => '<button class="chip' + (UI.kc === x.k ? ' on' : '') + '" data-act="kc" data-k="' + esc(x.k) + '">' + esc(x.l) + ' <span class="cnt">' + x.n + '</span></button>')
          .join('') +
        '</div>'
      : '');
  // Same meaning as the report: income is only "આવક"; money borrowed or repaid is not income or expense, so it gets
  // its own tile (a ₹50,000 loan once showed as ₹50,000 more "આવક" here than in the report).
  let inc = 0,
    out = 0,
    lIn = 0,
    lOut = 0,
    dOut = 0,
    dIn = 0;
  for (const r of rows) {
    const T = TYPES[r.t];
    if (mem && memberBlock(r) === 'not_yours') continue; // "my entries" figures count his own entries only
    if (r.t === 'inc') inc += r.a;
    else if (r.t === 'lin' || r.t === 'lrec') lIn += r.a;
    else if (r.t === 'lrep' || r.t === 'lout') lOut += r.a;
    else if (r.t === 'dep') dOut += r.a; // a deposit is held by the client: not spent
    else if (r.t === 'depr') dIn += r.a; // and it coming back is not income
    else if (T.sign < 0) out += r.a;
  }
  inc = r2(inc);
  out = r2(out);
  lIn = r2(lIn);
  lOut = r2(lOut);
  dOut = r2(dOut);
  dIn = r2(dIn);
  let unv = 0;
  if (!mem) for (const r of S.rec.values()) if (needsCheck(r) && (!UI.site || r.s === UI.site)) unv++;
  if (!unv) UI.f.unv = false;
  const chMap = challanCounts();
  const rc = UI.f.range;
  const chips =
    [
      ['today', 'આજે'],
      ['week', '7 દિવસ'],
      ['month', fmtYM(UI.rym)],
      ['all', 'બધું'],
    ]
      .map((c) => {
        const b = '<button class="chip' + (rc === c[0] ? ' on' : '') + '" data-act="range" data-r="' + c[0] + '">' + c[1] + '</button>';
        // the month's ‹ › stand on either side of it (at the end of the row they were off a phone's screen)
        return c[0] === 'month' && rc === 'month' ? '<span class="mnav"><button class="chip ar" data-act="rym" data-n="-1" aria-label="આગલો મહિનો">‹</button>' + b + '<button class="chip ar" data-act="rym" data-n="1" aria-label="પછીનો મહિનો">›</button></span>' : b;
      })
      .join('') + (unv ? '<button class="chip' + (UI.f.unv ? ' on' : ' warnchip') + '" data-act="unv">ચકાસવાની ' + unv + '</button>' : '');
  const typeSel = '';
  const dayTot = new Map();
  for (const x of rows) {
    const T = TYPES[x.t];
    const t = dayTot.get(x.d) || { i: 0, o: 0, c: 0 };
    if (!(mem && memberBlock(x) === 'not_yours')) {
      // same meaning as the tiles above: income, and money spent (exp, pay, upad, settle); loans and openings apart
      if (x.t === 'inc') t.i = r2(t.i + x.a);
      else if (T.sign < 0 && x.t !== 'lrep' && x.t !== 'lout' && x.t !== 'dep') t.o = r2(t.o + x.a);
    }
    if (!mem && needsCheck(x)) t.c++;
    dayTot.set(x.d, t);
  }
  let list = '',
    lastD = '';
  const shown = rows.slice(0, 400);
  shown.forEach((r, idx) => {
    if (r.d !== lastD) {
      lastD = r.d;
      const t = dayTot.get(r.d);
      list +=
        '<div class="dayhdr"><span>' +
        fmtD(r.d, { day: true, year: UI.f.range === 'all' }) +
        '</span><span class="sp"></span>' +
        (t.i ? '<span class="inc num">+' + money(t.i) + '</span>' : '') +
        (t.o ? '<span class="exp num">−' + money(t.o) + '</span>' : '') +
        (t.c ? '<button class="chip sm" data-act="day-verify" data-d="' + r.d + '">✔ ' + t.c + ' ચકાસ્યા</button>' : '') +
        '</div><div class="list">';
    }
    list += txLine(r, chMap);
    const nx = shown[idx + 1];
    if (!nx || nx.d !== r.d) list += '</div>';
  });
  return (
    (mem ? myPoolCard() : '') +
    tabsHtml +
    '<div class="chipwrap acts">' + // on two lines rather than off the screen
    chips +
    '</div>' +
    '<div class="srch"><input class="inp" id="q" type="search" placeholder="શોધો: note, પાર્ટી, રકમ…" value="' +
    esc(UI.f.q) +
    '" data-act="q">' +
    typeSel +
    '</div>' +
    (mem
      ? '<div class="kpis"><div class="kpi"><div class="l">મારી entry નો ખર્ચ</div><div class="v num exp">' +
        money(out) +
        '</div></div><div class="kpi"><div class="l">માલ ની entry</div><div class="v num">' +
        rows.filter((r) => r.t === 'bill').length +
        '</div></div></div>'
      : '<div class="kpis"><div class="kpi"><div class="l">આવક</div><div class="v num inc">' +
        money(inc) +
        '</div></div><div class="kpi"><div class="l">ખર્ચ / ચૂકવણી</div><div class="v num exp">' +
        money(out) +
        '</div></div><div class="kpi"><div class="l">Net</div><div class="v num ' +
        (inc - out >= 0 ? 'inc' : 'exp') +
        '">' +
        money(inc - out, true) +
        '</div></div>' +
        (lIn || lOut
          ? '<div class="kpi"><div class="l">ઉછીના આવ્યા / ગયા</div><div class="v num"><span class="lin">' +
            money(lIn) +
            '</span> / <span class="lout">' +
            money(lOut) +
            '</span></div></div>'
          : '') +
        (dOut || dIn
          ? '<div class="kpi"><div class="l">ડિપોઝિટ આપી / પાછી મળી</div><div class="v num"><span class="lout">' +
            money(dOut) +
            '</span> / <span class="lin">' +
            money(dIn) +
            '</span></div></div>'
          : '') +
        '</div>') +
    (rows.length
      ? list + (rows.length > 400 ? '<div class="note">પહેલી 400 entries બતાવી છે — filter કરો.</div>' : '')
      : '<div class="card"><div class="empty"><b>અહીં કોઈ entry નથી</b><div>' +
        (isMember() ? '+ બટનથી ખર્ચ કે આવેલો માલ નોંધો.' : '+ બટનથી ખર્ચ, આવક, ઉપાડ કે ઉછીના નોંધો. 10 સેકન્ડમાં entry.') +
        '</div><button class="btn pri" data-act="tx-new">+ નવી entry</button></div></div>')
  );
}
