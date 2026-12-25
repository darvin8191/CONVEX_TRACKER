/* transaction add / edit */
const ITEM_CAT = { dsl: 'dsl', hw: 'hw', ele: 'hw', plm: 'hw', shu: 'sent' };
function sheetTx(init, editId) {
  const ex = editId ? S.rec.get(editId) : null;
  if (ex && isMember() && memberBlock(ex)) return sheetTxView(ex, memberBlock(ex));
  const fs = sites();
  const ps = payers();
  const D = Object.assign(
    {
      t: 'exp',
      d: UI.view === 'hajri' ? UI.date : todayISO(),
      a: '',
      p: (ps[0] || {}).id || '',
      m: 'cash',
      c: '',
      pt: '',
      l: '',
      g: '',
      rt: '',
      n: '',
      s: UI.site || (fs.length === 1 ? fs[0].id : ''),
      p2: (ps[1] || ps[0] || {}).id || '',
      m2: 'cash',
      q: '',
      qu: '',
      it: '',
      q2: '',
      qu2: '',
      veh: '',
      ch: '',
      roy: '',
      wg: '',
      wt: '',
      wn: '',
      br: {},
      gr: '',
      ok: undefined,
      rm: [],
      drv: '',
      ra: '',
      gs: '',
      dd: {},
      rel: false,
      confirm: false,
    },
    ex
      ? {
          t: ex.t,
          d: ex.d,
          a: ex.a,
          p: ex.p,
          m: ex.m || 'cash',
          c: ex.c || '',
          pt: ex.pt || '',
          l: ex.l || '',
          g: ex.g || '',
          rt: ex.rt != null ? String(ex.rt) : '',
          n: ex.n || '',
          s: ex.s || '',
          p2: ex.p2 || '',
          m2: ex.m2 || 'cash',
          q: ex.br ? '' : ex.q != null && ex.q !== '' ? String(ex.q) : '',
          qu: ex.br ? '' : ex.qu || '',
          it: ex.it || '',
          q2: ex.q2 && !(ex.qu2 === 'kg' && ex.q2 === ex.wn) ? ex.q2 : '',
          qu2: ex.q2 && !(ex.qu2 === 'kg' && ex.q2 === ex.wn) ? ex.qu2 || '' : '',
          veh: ex.veh || '',
          ch: ex.ch || '',
          roy: ex.roy || '',
          wg: ex.wg || '',
          wt: ex.wt || '',
          wn: ex.wg && ex.wt ? '' : ex.wn || '',
          br: Object.assign({}, ex.br || {}),
          gr: ex.gr || '',
          ok: ex.ok,
          rm: ex.rm ? String(ex.rm).split(', ').filter(Boolean) : [],
          drv: ex.drv || '',
          ra: ex.ra || '',
          gs: ex.gs || '',
          dd: Object.assign({}, ex.dd || {}),
          rel: !!ex.rel,
        }
      : {},
    init || {},
  );
  if (D.a === 0) D.a = '';
  D.ed = !!ex;
  const inBill = ex ? billOf(ex) : null; // a trip in a supplier's bill: its amount is in the bill, never here
  if (inBill) D.inBill = inBill.id;
  if (isMember()) {
    const mt = memberTypes();
    if (!mt.includes(D.t)) D.t = mt[0] || 'exp';
    D.s = (ex && ex.s) || UI.site || (fs.length === 1 ? fs[0].id : '');
    D.p = me().payer || '';
  }
  // "બધી sites" at the top and more than one site: a new entry of a kind that belongs to a site waits for one to be
  // picked (it used to take the first site of the list without a word); a crew's own site is taken when one is picked
  if (!ex && !D.s && fs.length > 1 && !(init && init.s)) D.s = '?';
  if (D.s === '?' && (TYPES[D.t] || {}).lab) {
    const c = D.g ? gangOf(D.g) : D.l ? S.rec.get(D.l) : null;
    if (c && c.s) D.s = c.s; // labour money opened from a crew: the crew's site
  }
  const own = ex && isOwner() && TYPES[ex.t] && ex.by && ex.by !== myUid();
  const ov = openSheet(
    ex ? 'Entry edit' : 'નવી entry',
    '<div id="txb"></div>',
    '<button class="btn pri grow" data-act="tx-save" data-id="' +
      (editId || '') +
      '">Save</button>' +
      (ex
        ? (own ? '<button class="btn' + (ex.vf ? ' on' : '') + '" data-act="tx-verify" data-id="' + editId + '">' + (ex.vf ? '✔ ચકાસ્યું' : 'ચકાસ્યું?') + '</button>' : '') +
          (isOwner() && Sync.cfg() ? '<button class="btn sm" data-act="tx-hist" data-id="' + editId + '" aria-label="ઇતિહાસ">🕘</button>' : '') +
          '<button class="btn danger" data-act="tx-del" data-id="' +
          editId +
          '">Delete</button>'
        : '<button class="btn" data-act="tx-save" data-id="" data-more="1">Save + બીજી</button>'),
    {
      onMount(o) {
        o.D = D;
        renderTxBody(o);
        o.addEventListener('input', (e) => {
          if (o.D.hr && e.target.closest('#txb')) return hourLive(o, e.target); // a machine's hours: the total at every touch
          if (e.target.id === 't-pt' && o.D.t === 'pay') {
            readTxForm(o);
            const w = $('#pt-warn', o);
            if (w) w.innerHTML = ptWarn(o.D);
          }
          if ((o.D.t !== 'bill' && o.D.t !== 'inc' && o.D.t !== 'mapa') || !e.target.closest('#txb')) return;
          readTxForm(o);
          const mc = $('#mp-calc', o);
          if (mc) mc.innerHTML = mapaCalc(o.D);
          const c = $('#m-calc', o);
          if (c) c.innerHTML = matCalcHtml(o.D);
          const rc = $('#r-calc', o);
          if (rc) rc.innerHTML = raCalcHtml(o.D);
        });
        o.addEventListener('change', (e) => {
          if (e.target.id === 't-s') {
            // another site: its crews and its supervisors' pools
            readTxForm(o);
            renderTxBody(o);
            return;
          }
          if (e.target.id === 't-d') {
            // a day picked in the calendar: "આજે" and "ગઈકાલે" follow it
            for (const b of $$('.chip[data-d]', e.target.parentNode)) b.classList.toggle('on', b.dataset.d === e.target.value);
            return;
          }
          if (e.target.id !== 'm-itsel') return;
          readTxForm(o);
          if (e.target.value === '__own') {
            o.D.itOwn = true;
            if (matItem(o.D.it)) o.D.it = '';
          } else setMatItem(o.D, e.target.value);
          renderTxBody(o);
        });
      },
    },
  );
  return ov;
}
function setMatItem(D, k) {
  const old = matItem(D.it),
    it = matItem(k);
  D.it = k;
  D.itOwn = false;
  if (!it) return;
  if (!D.qu || (old && D.qu === old.u1)) D.qu = it.u1;
  if (!D.qu2 || (old && D.qu2 === old.u2)) D.qu2 = it.u2 || '';
}
/** A supervisor opening an entry he may not change: what it says, and why it is closed for him. */
function sheetTxView(r, why) {
  const T = TYPES[r.t] || { l: r.t };
  const rows = [
    ['પ્રકાર', esc(r.t === 'xfer' && r.p2 === myPool() ? 'Advance મળ્યા' : T.l)],
    ['તારીખ', fmtD(r.d, { day: true, year: true })],
    ['રકમ', r.a ? money(r.a) : '—'],
  ];
  if (r.c) rows.push(['Category', esc(catLabel(r.c))]);
  if (r.it || r.q || r.veh) rows.push([goodsWord(r), matBits(r).concat(r.it ? [esc(matLabel(r))] : []).join(' · ')]);
  if (r.pt && nameOf(r.pt)) rows.push(['પાર્ટી', esc(nameOf(r.pt))]);
  if (r.l && nameOf(r.l)) rows.push(['મજૂર', esc(nameOf(r.l))]);
  if (r.n) rows.push(['Note', esc(r.n)]);
  if (r.t === 'xfer') rows.push(['સ્વીકાર', r.ak ? '<span class="inc">✔ મળ્યા</span>' : '<span class="upad">⏳ બાકી</span>']);
  openSheet(
    'Entry',
    '<div class="note">' +
      esc(BLOCK_WHY[why] || '') +
      '</div><table class="rep">' +
      rows.map((x) => '<tr><td class="mut">' + x[0] + '</td><td>' + x[1] + '</td></tr>').join('') +
      '</table>',
    r.t === 'xfer' && r.p2 === myPool() && !r.ak ? '<button class="btn pri grow" data-act="pool-ack" data-id="' + esc(r.id) + '">✔ હા, મળ્યા</button>' : '',
  );
}
function renderTxBody(ov) {
  const D = ov.D;
  const hrs = isHourForm(D); // JCB, hydra ...: from what time to what time it ran (15f-hours.js)
  if (hrs && !D.hr) hourOpen(D);
  else if (!hrs && D.hr) hourClose(D);
  const T = TYPES[D.t];
  const ps = payersForSite(D.s === '?' ? '' : D.s, D.p);
  const pts = parties();
  const labs = labsAll().filter((l) => l.act !== false || l.id === D.l);
  const amtN = evalAmt(D.a);
  const bill = D.t === 'bill',
    cnt = D.t === 'cnt';
  const types = isMember() ? [memberTypes().filter((k) => k !== 'cnt' || D.t === 'cnt')] : TYPE_GROUPS.map((g) => g.filter((k) => !TYPES[k].dk || depOk() || D.t === k)).filter((g) => g.length);
  const sec = {};
  sec.type =
    '<div class="fld"><label>પ્રકાર</label>' +
    types
      .map(
        (g) =>
          '<div class="chips" style="margin-bottom:6px">' +
          g.map((k) => '<button class="chip' + (D.t === k ? ' on' : '') + '" data-t="' + k + '">' + (isMember() ? MEMBER_TL[k] : TYPES[k].l) + '</button>').join('') +
          '</div>',
      )
      .join('') +
    '</div>';
  sec.amt =
    '<div class="fld"><label>' +
    (bill && isHourForm(D) && !isMember() ? 'રકમ ₹ (ખાલી રાખો તો બિલ આવે ત્યારે)' : bill ? 'રકમ ₹ (ખબર હોય તો — નહીં તો owner પછી ભરશે)' : cnt ? 'હાથ પર ગણેલી રોકડ ₹' : 'રકમ ₹ (4000+5500 પણ ચાલે)') +
    '</label><input class="inp amt num" id="t-a" inputmode="decimal" value="' +
    esc(D.a) +
    '" placeholder="0"' +
    (bill ? '' : ' autofocus') +
    '>' +
    (D.a && isNaN(amtN)
      ? '<div class="err">રકમ ખોટી છે' + esc(commaHint(D.a)) + '</div>'
      : D.a && String(amtN) !== String(D.a).trim() && !isNaN(amtN)
        ? '<div class="small mut num">= ' + money(amtN) + '</div>'
        : '') +
    '</div>';
  if (D.t === 'mapa')
    sec.amt =
      '<div class="fld"><label>માપ (કેટલું કામ) · unit</label><div class="row"><input class="inp amt num grow" id="t-q" inputmode="decimal" value="' +
      esc(D.q) +
      '" placeholder="1200" autofocus><select class="inp" id="t-qu" style="max-width:110px">' +
      MAPA_U.map((u) => '<option' + ((D.qu || 'sqft') === u ? ' selected' : '') + '>' + u + '</option>').join('') +
      '</select></div></div><div class="fld"><label>ભાવ ₹ / unit</label><input class="inp num" id="t-rt" inputmode="decimal" value="' +
      esc(D.rt || '') +
      '" placeholder="18"></div><div class="matcalc" id="mp-calc">' +
      mapaCalc(D) +
      '</div>';
  sec.hrs = hrs ? hourSection(D) : '';
  sec.rate = hrs ? hourRate(D) : '';
  sec.slip = hrs && bill ? hourSlip(D) : '';
  sec.mat = bill && !hrs ? matSection(D) : '';
  const ib = bill && D.inBill ? S.rec.get(D.inBill) : null;
  if (ib && !ib.x && !(evalAmt(D.a) > 0)) sec.amt = '<div class="note">' + inBillNote(ib) + '</div>';
  sec.ra = D.t === 'inc' ? raSection(D) : '';
  sec.date =
    '<div class="fld"><label>તારીખ</label><div class="row"><button class="chip' +
    (D.d === todayISO() ? ' on' : '') +
    '" data-d="' +
    todayISO() +
    '">આજે</button><button class="chip' +
    (D.d === addDays(todayISO(), -1) ? ' on' : '') +
    '" data-d="' +
    addDays(todayISO(), -1) +
    '">ગઈકાલે</button><input class="inp grow" id="t-d" type="date" value="' +
    D.d +
    '" max="' +
    addDays(todayISO(), 1) +
    '"' +
    (isMember() && me().days ? ' min="' + addDays(todayISO(), -me().days) + '"' : '') +
    '></div>' +
    (isMember() && isLockedDay(D.s, D.d) ? '<div class="err">' + BLOCK_WHY.locked + '</div>' : '') +
    '</div>';
  sec.lab = '';
  if (T.lab) {
    // a gang paid through its contractor gets the money as one; a labourer of a gang paid one by one, or of no gang, his own
    const sid = D.s === '?' ? '' : D.s;
    const crewSite = (x) => !sid || !x.s || x.s === sid;
    const gs = gangsAll().filter((g) => crewSite(g) && g.pm !== 'member' && (g.act !== false || D.g === g.id));
    const ls = D.t === 'mapa' ? [] : labs.filter((l) => crewSite(l) && (!l.g || !gangOf(l.g) || gangOf(l.g).pm === 'member' || D.l === l.id));
    const who = D.g ? 'g:' + D.g : D.l ? 'l:' + D.l : '';
    const lim = (D.g || D.l) && D.t !== 'mapa' && (isOwner() || can('upad')) ? upadLimit(D.g || D.l) : null;
    sec.lab =
      '<div class="fld"><label>' +
      (gs.length ? 'ગેંગ / મજૂર' : 'મજૂર') +
      '</label><select class="inp" id="t-l"><option value="">— પસંદ કરો —</option>' +
      (gs.length
        ? '<optgroup label="ગેંગ (ઠેકેદારને)">' +
          gs.map((g) => '<option value="g:' + g.id + '"' + (who === 'g:' + g.id ? ' selected' : '') + '>' + esc(g.n) + ' · ' + esc(wkLabel(g.wk)) + '</option>').join('') +
          '</optgroup><optgroup label="મજૂર">'
        : '') +
      ls.map((l) => '<option value="l:' + l.id + '"' + (who === 'l:' + l.id ? ' selected' : '') + '>' + esc(l.n) + (l.g && gangOf(l.g) ? ' · ' + esc(gangOf(l.g).n) : '') + '</option>').join('') +
      (gs.length ? '</optgroup>' : '') +
      '</select>' +
      (lim ? '<div class="small mut num">કુલ બાકી ' + money(lim.baki) + ' · ઉપાડ limit ' + money(lim.limit) + '</div>' : '') +
      (lim && D.t === 'upad' && amtN > lim.limit
        ? '<div class="warn">⚠ limit ' + money(lim.limit) + ' થી વધારે ઉપાડ (' + money(amtN) + '). Save બે વાર દબાવો તો પણ નોંધાશે.</div>'
        : '') +
      '</div>';
  }
  sec.cat = '';
  if (T.cat && !(bill && D.it))
    sec.cat =
      '<div class="fld"><label>Category</label><div class="chipwrap">' +
      allCats()
        .filter((c) => c.id !== 'int' || !isMember() || can('loan') || D.c === 'int') // interest names a lender: only with "ઉછીના"
        .map((c) => '<button class="chip sm' + (D.c === c.id ? ' on' : '') + '" data-c="' + esc(c.id) + '">' + esc(c.l) + '</button>')
        .join('') +
      (isMember() ? '' : '<button class="chip sm" data-act="cat-new">+ નવી</button>') +
      '</div></div>';
  sec.dep = T.dk
    ? '<div class="fld"><label>શેની ડિપોઝિટ</label><div class="chipwrap">' +
      DEP_KINDS.map(([k, l]) => '<button class="chip sm' + ((D.c || 'emd') === k ? ' on' : '') + '" data-c="' + k + '">' + l + '</button>').join('') +
      '</div></div>'
    : '';
  sec.party = '';
  // a cash purchase from a supplier ("+ રોકડ ખરીદી" on his page) is an expense that names him: the box is shown for an
  // expense that has a party, so he can be seen, changed or taken off — and is kept on Save
  // interest ("વ્યાજ") is an expense that names the lender it was paid to: it shows on his account, not on his loan
  const interest = D.t === 'exp' && D.c === 'int';
  const cashBuy = D.t === 'exp' && !!D.pt && !interest;
  if (T.party || cashBuy || interest) {
    const kinds = partyKinds(D.t, D.c);
    const popt = !interest && (T.party === 'opt' || cashBuy || (isMember() && D.t !== 'pay' && !LOAN_T.includes(D.t)));
    const list = pts.filter((p) => !kinds || kinds.includes(p.k) || p.id === D.pt);
    sec.party =
      '<div class="fld"><label>' +
      (hrs && bill ? 'કોનું મશીન (પાર્ટી)' : bill ? 'પાર્ટી (supplier)' : interest ? 'ધીરનાર (વ્યાજ કોને ચૂકવ્યું)' : cashBuy ? 'પાર્ટી (રોકડ ખરીદી)' : 'પાર્ટી') +
      (popt ? ' (optional)' : '') +
      '</label><div class="row"><select class="inp grow" id="t-pt"><option value="">' +
      (popt ? '— કોઈ નહીં —' : '— પસંદ કરો —') +
      '</option>' +
      list.map((p) => '<option value="' + p.id + '"' + (D.pt === p.id ? ' selected' : '') + '>' + esc(p.n) + '</option>').join('') +
      (list.length < pts.length && !LOAN_T.includes(D.t) && !interest
        ? '<optgroup label="બીજી">' +
          pts
            .filter((p) => !list.includes(p))
            .map((p) => '<option value="' + p.id + '">' + esc(p.n) + '</option>')
            .join('') +
          '</optgroup>'
        : '') +
      '</select>' +
      (!isMember() || (kinds && kinds.includes('vendor')) || (kinds && kinds.includes('lender') && can('loan')) ? '<button class="btn sm" data-act="party-new" data-k="' + (kinds ? kinds[0] : 'client') + '">+ નવી</button>' : '') +
      '</div>' +
      (hrs && bill ? hourOwners(D) : '') +
      '<div id="pt-warn">' +
      ptWarn(D) +
      '</div></div>';
  }
  sec.site = '';
  // a site picked at the top is not asked again; only an entry of another site (or with none) shows the list
  // not picked yet: a new entry with "બધી sites" at the top, or labour money that has no site (it always needs one; the
  // browser would otherwise show — and save — the first site of the list)
  const pickS = D.s === '?' || (!D.s && T.lab) ? '<option value="?" selected>— site પસંદ કરો —</option>' : '';
  if (LOAN_T.includes(D.t)) sec.site = '<div class="note">ઉછીના કોઈ site ના નથી — એનો હિસાબ ધીરનારના ખાતામાં (પાર્ટી → ઉછીના) રહે છે.</div>';
  else if (UI.site && D.s === UI.site) sec.site = '';
  else if (!isMember())
    sec.site =
      '<div class="fld"><label>Site' +
      (T.site || T.lab || (D.s && D.s !== '?') ? '' : ' (optional)') +
      '</label><select class="inp" id="t-s">' +
      pickS +
      (T.lab ? '' : '<option value="">— general (site વગર) —</option>') + // labour money always has its site (a site's report counts it)
      sites(true)
        .map((s) => '<option value="' + s.id + '"' + (D.s === s.id ? ' selected' : '') + '>' + esc(s.n) + '</option>')
        .join('') +
      '</select></div>';
  else if (D.s === '?' || !D.s)
    sec.site =
      '<div class="fld"><label>Site</label><select class="inp" id="t-s">' +
      '<option value="?" selected>— site પસંદ કરો —</option>' +
      sites()
        .map((s) => '<option value="' + s.id + '">' + esc(s.n) + '</option>')
        .join('') +
      '</select></div>';
  sec.pay = '';
  if (cnt && !isMember())
    sec.pay =
      '<div class="fld"><label>કોની રોકડ ગણી</label><div class="chipwrap">' +
      ps.map((p) => '<button class="chip' + (D.p === p.id ? ' on' : '') + '" data-p="' + p.id + '">' + esc(p.n) + '</button>').join('') +
      '</div></div>';
  else if (T.cash) {
    if (D.t === 'xfer') {
      sec.pay =
        '<div class="fld"><label>ક્યાંથી (કોના · ક્યાં)</label><div class="chipwrap">' +
        ps.map((p) => '<button class="chip' + (D.p === p.id ? ' on' : '') + '" data-p="' + p.id + '">' + esc(p.n) + '</button>').join('') +
        '</div><div class="chipwrap" style="margin-top:6px">' +
        MODES.map((m) => '<button class="chip' + (D.m === m[0] ? ' on' : '') + '" data-m="' + m[0] + '">' + m[1] + '</button>').join('') +
        '</div></div><div class="fld"><label>ક્યાં (કોના · ક્યાં)</label><div class="chipwrap">' +
        ps.map((p) => '<button class="chip' + (D.p2 === p.id ? ' on' : '') + '" data-p2="' + p.id + '">' + esc(p.n) + '</button>').join('') +
        '</div><div class="chipwrap" style="margin-top:6px">' +
        MODES.map((m) => '<button class="chip' + (D.m2 === m[0] ? ' on' : '') + '" data-m2="' + m[0] + '">' + m[1] + '</button>').join('') +
        '</div></div>';
    } else if (isMember())
      sec.pay =
        '<div class="fld"><label>' + (T.sign > 0 ? 'કેવી રીતે મળ્યા' : 'કેવી રીતે ચૂકવ્યા') + '</label><div class="chipwrap">' +
        MODES.map((m) => '<button class="chip' + (D.m === m[0] ? ' on' : '') + '" data-m="' + m[0] + '">' + m[1] + '</button>').join('') +
        '</div></div>';
    else
      sec.pay =
        '<div class="fld"><label>' +
        (T.sign < 0 ? 'કોણે આપ્યા' : 'કોના ખાતે') +
        '</label><div class="chipwrap">' +
        ps.map((p) => '<button class="chip' + (D.p === p.id ? ' on' : '') + '" data-p="' + p.id + '">' + esc(p.n) + '</button>').join('') +
        '</div></div><div class="fld"><label>Cash / Bank / UPI</label><div class="chipwrap">' +
        MODES.map((m) => '<button class="chip' + (D.m === m[0] ? ' on' : '') + '" data-m="' + m[0] + '">' + m[1] + '</button>').join('') +
        '</div></div>';
  }
  sec.note =
    '<div class="fld"><label>Note (optional)</label><input class="inp" id="t-n" list="notes" value="' +
    esc(D.n) +
    '" placeholder="' +
    (hrs ? 'દા.ત. JCB, પાયા ખોદકામ' : bill ? 'દા.ત. રાત્રે ઉતર્યો, 2 બંડલ ખુલ્લા' : cnt ? 'દા.ત. શનિવાર હિસાબ' : 'દા.ત. JCB 2 કલાક, Gadi bhadu') +
    '"><datalist id="notes">' +
    recentNotes()
      .map((n) => '<option value="' + esc(n) + '">')
      .join('') +
    '</datalist></div><div class="err" id="t-err"></div>';
  let order = bill ? ['type', 'hrs', 'mat', 'party', 'rate', 'amt', 'date', 'site', 'cat', 'slip', 'note'] : ['type', 'amt', 'ra', 'date', 'lab', 'cat', 'hrs', 'rate', 'dep', 'party', 'site', 'pay', 'note'];
  if (hrs && D.hrBtn) {
    // the "+"'s own button for a machine's hours: only what they need, the day and the times first
    sec.kind = hourKind(D);
    order = ['date', 'hrs', 'party', 'kind', 'rate', 'amt', 'pay', 'site', 'slip', 'note'];
    $('.sh-h h3', ov).textContent = 'JCB / મશીનના કલાક';
  }
  $('#txb', ov).innerHTML = order.map((k) => sec[k] || '').join('');
}
function readTxForm(ov) {
  const D = ov.D;
  const a = $('#t-a', ov);
  if (a) D.a = a.value;
  const d = $('#t-d', ov);
  if (d && d.value) D.d = d.value;
  const n = $('#t-n', ov);
  if (n) D.n = n.value.trim();
  const l = $('#t-l', ov);
  if (l) {
    const v = l.value || '';
    D.g = v.startsWith('g:') ? v.slice(2) : '';
    D.l = v.startsWith('l:') ? v.slice(2) : v && !v.includes(':') ? v : '';
  }
  const pt = $('#t-pt', ov);
  if (pt) D.pt = pt.value;
  const s = $('#t-s', ov);
  if (s) D.s = s.value;
  if ((TYPES[D.t] || {}).lab && (!D.s || D.s === '?')) {
    const c = D.g ? gangOf(D.g) : D.l ? S.rec.get(D.l) : null;
    if (c && c.s) D.s = c.s; // labour money is the crew's site's
  }
  const q = $('#t-q', ov);
  if (q) D.q = q.value;
  const qu = $('#t-qu', ov);
  if (qu) D.qu = qu.value.trim();
  const rt = $('#t-rt', ov);
  if (rt) D.rt = rt.value;
  if (D.t === 'bill') readMatForm(ov);
  if (D.t === 'inc') readRaForm(ov);
  if (D.hr) readHourForm(ov);
}
/** A second tap on Save goes through: used for limits and warnings that should be seen, never for hard rules. */
function confirmFirst(ov, key, msg) {
  const D = ov.D;
  if (!msg || D[key]) return false;
  D[key] = true;
  renderTxBody(ov);
  $('#t-err', ov).innerHTML = esc(msg) + '<br>છતાં નોંધવું હોય તો ફરી Save દબાવો.';
  return true;
}
function saveTx(editId, more) {
  const ov = topSheet();
  readTxForm(ov);
  const D = ov.D;
  const T = TYPES[D.t];
  const err = $('#t-err', ov);
  const mem = isMember();
  const bill = D.t === 'bill',
    cnt = D.t === 'cnt';
  const prev = editId ? Object.assign({}, S.rec.get(editId)) : null;
  if (mem && prev && memberBlock(prev)) return void (err.textContent = BLOCK_WHY[memberBlock(prev)]);
  if (D.hr) {
    const e = hourErr(D);
    if (e) return void (err.textContent = e);
    if (bill) hourPut(D); // the hours are its quantity
  }
  const mapa = D.t === 'mapa';
  let mq = 0,
    mr = 0;
  if (mapa) {
    mq = evalAmt(D.q);
    mr = evalAmt(D.rt);
    if (!(mq > 0)) return void (err.textContent = 'માપ (જથ્થો) લખો');
    if (!(mr >= 0)) return void (err.textContent = 'ભાવ લખો');
    D.a = String(Math.round(mq * mr * 100) / 100);
  }
  if (bill && String(D.q == null ? '' : D.q).trim() !== '' && !(evalAmt(D.q) >= 0)) return void (err.textContent = 'જથ્થો ખોટો છે — ફક્ત આંકડા લખો' + commaHint(D.q));
  const q = bill ? evalAmt(D.q) || 0 : 0;
  if (D.t === 'inc') {
    const raErr = raCheck(D); // a Gross or a deduction that cannot be read is said, never skipped
    if (raErr) return void (err.textContent = raErr);
  }
  if (D.t === 'inc' && raNet(D) && String(D.a).trim() === '') D.a = String(raNet(D).net); // gross − deductions = what came in
  const a = bill && String(D.a).trim() === '' ? 0 : evalAmt(D.a); // a cash count needs a figure, 0 too: an empty box is not a count
  if (!(a >= 0) || (!bill && !cnt && !(a > 0))) {
    err.textContent = (cnt ? 'ગણેલી રકમ લખો (0 પણ ચાલે)' : 'રકમ લખો (0 થી વધારે)') + commaHint(D.a);
    return;
  }
  if (D.t === 'inc' && raNet(D)) {
    // the amount received and gross − deductions do not agree (an RA bill changed later keeps the amount typed before):
    // the bank credit may well be right, so it is asked once and then saved as it stands
    const net = raNet(D).net,
      key = a + '|' + net;
    if (Math.abs(a - net) >= 1 && D.raAsk !== key) {
      D.raAsk = key;
      return void (err.textContent = 'મળેલી રકમ ' + money(a) + ' અને Gross − કપાત ' + money(net) + ' સરખા નથી — બરાબર હોય તો ફરી Save દબાવો.');
    }
  }
  if (mem && me().days && D.d < addDays(todayISO(), -me().days)) {
    err.textContent = me().days + ' દિવસથી જૂની તારીખની entry owner જ કરી શકે';
    return;
  }
  if (!D.d) {
    err.textContent = 'તારીખ લખો';
    return;
  }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(D.d) || D.d < '1900' || parseISO(D.d).getFullYear() !== Number(D.d.slice(0, 4)))
    return void (err.textContent = 'તારીખ ખોટી છે — વર્ષ 4 આંકડામાં લખો (દા.ત. ' + todayISO().slice(0, 4) + ')'); // a year typed "26" comes as 0026
  // a year typed short ("26"), or a day after tomorrow: such an entry is in no month anybody opens, yet it moves the cash
  if ((D.d < '2015-01-01' || D.d > addDays(todayISO(), 1)) && D.dAsk !== D.d) {
    D.dAsk = D.d;
    return void (err.textContent = 'તારીખ ' + fmtD(D.d, { year: true }) + (D.d < '2015-01-01' ? ' બહુ જૂની' : ' આવતી કાલ પછીની') + ' છે — બરાબર હોય તો ફરી Save દબાવો.');
  }
  if (LOAN_T.includes(D.t)) D.s = ''; // money borrowed or lent is nobody's site's: its own account
  if (D.s === '?' || (!D.s && (T.lab || (mem && !LOAN_T.includes(D.t))))) {
    if (T.site || T.lab || mem) return void (err.textContent = 'Site પસંદ કરો — ઉપર "બધી sites" પસંદ છે, એટલે આ entry કઈ site ની છે તે લખો');
    D.s = ''; // a transfer or opening balance needs no site
  }
  if (D.t === 'exp' && D.c === 'int' && !D.pt) return void (err.textContent = 'વ્યાજ કોને ચૂકવ્યું — ધીરનાર પસંદ કરો (એના ખાતામાં "વ્યાજ ચૂકવ્યું" દેખાશે)');
  const inBill = D.inBill ? S.rec.get(D.inBill) : null;
  if (inBill && !inBill.x) {
    const bt = 'બિલ' + (inBill.bn ? ' ' + inBill.bn : '') + ' (' + fmtD(inBill.d) + ')';
    if (!bill) return void (err.textContent = 'આ ફેરો ' + bt + ' માં છે — પ્રકાર બદલવો હોય તો પહેલાં એ બિલ ખોલી એમાંથી આ ફેરો કાઢો.');
    if (a > 0) return void (err.textContent = 'આ ફેરો ' + bt + ' માં છે — એની રકમ બિલમાં નોંધાયેલી છે. અહીં રકમ ખાલી રાખો, નહીં તો બે વાર ગણાશે.');
    if ((D.pt || '') !== (inBill.pt || '') || (D.s || '') !== (inBill.s || ''))
      return void (err.textContent = 'આ ફેરો ' + nameOf(inBill.pt) + ' ના ' + bt + ' માં છે — પાર્ટી કે site બદલવી હોય તો પહેલાં એ બિલ ખોલી એમાંથી આ ફેરો કાઢો.');
  }
  if (mem && isLockedDay(D.s, D.d)) return void (err.textContent = BLOCK_WHY.locked);
  if (T.lab && !D.l && !D.g) {
    err.textContent = 'ગેંગ કે મજૂર પસંદ કરો';
    return;
  }
  if (T.party === true && !D.pt && (!mem || D.t === 'pay')) {
    err.textContent = 'પાર્ટી પસંદ કરો';
    return;
  }
  if ((T.cash || cnt) && !D.p && !mem) {
    err.textContent = cnt ? 'કોની રોકડ — પસંદ કરો' : 'કોના ખાતે — પસંદ કરો';
    return;
  }
  if (D.t === 'xfer' && (!D.p2 || (D.p === D.p2 && D.m === D.m2))) {
    err.textContent = 'ક્યાંથી અને ક્યાં અલગ હોવા જોઈએ';
    return;
  }
  if (D.t === 'upad' && !D.confirm && (!mem || can('upad'))) {
    const mine = prev && prev.t === 'upad' && !prev.x && (prev.g || prev.l) === (D.g || D.l) ? Number(prev.a) || 0 : 0;
    const lim = upadLimit(D.g || D.l, mine);
    if (a > lim.limit) {
      D.confirm = true;
      renderTxBody(ov);
      $('#t-err', ov).textContent = 'Limit ' + money(lim.limit) + ' થી વધારે — છતાં નોંધવું હોય તો ફરી Save દબાવો.';
      $('#t-a', ov).value = D.a;
      return;
    }
  }
  const r = Object.assign({}, prev || { id: newId('t') }, { t: D.t, d: D.d, a: Math.round(a * 100) / 100, s: D.s || '', n: D.hr ? hourNote(D) : D.n || '' });
  delete r.q;
  delete r.qu;
  if (q > 0) {
    r.q = q;
    r.qu = D.qu || '';
  }
  r.p = T.cash || cnt ? D.p : '';
  r.m = T.cash ? D.m : cnt ? 'cash' : '';
  r.c = T.cat ? D.c : T.dk ? D.c || 'emd' : '';
  r.pt = T.party || D.t === 'exp' ? D.pt || '' : ''; // an expense keeps the supplier it was bought from (cash purchase)
  r.l = T.lab && !D.g ? D.l : '';
  if (T.lab && D.g) r.g = D.g;
  else delete r.g;
  if (mapa) {
    r.q = mq;
    r.qu = D.qu || 'sqft';
    r.rt = mr;
    if (!r.g) return void (err.textContent = 'ગેંગ પસંદ કરો');
  } else delete r.rt;
  if (D.t === 'xfer') {
    r.p2 = D.p2;
    r.m2 = D.m2;
  } else {
    delete r.p2;
    delete r.m2;
  }
  if (bill) {
    const e = applyMat(D, r);
    if (e) return void (err.textContent = e);
    if (r.it && !D.c) r.c = ITEM_CAT[r.it] || 'mat';
    if (!(r.a > 0 || r.q > 0 || r.q2 > 0 || r.wn > 0 || r.br)) return void (err.textContent = D.hr ? 'કેટલા વાગ્યાથી કેટલા વાગ્યા સુધી ચાલ્યું તે લખો (કે કુલ કલાક)' : 'જથ્થો / વજન / સળિયા અથવા રકમ લખો');
  } else for (const k of MAT_KEYS) delete r[k];
  applyRa(D, r);
  // a confirmed advance whose amount, date or pools change must be confirmed again
  if (prev && prev.ak && (r.t !== 'xfer' || ['a', 'd', 'p', 'p2', 'm', 'm2'].some((k) => r[k] !== prev[k]))) delete r.ak;
  if (D.hr && hourPhrase(D) !== D.hr.f0) {
    // new or changed times: AM for PM, a time that is still to come, or the same hours noted before, are asked once
    if (confirmFirst(ov, 'hrOdd ' + hourPhrase(D) + r.d, hourOddText(D) || hourYet(D))) return;
    if (confirmFirst(ov, 'hrDup ' + hourPhrase(D) + r.d + r.pt, hourDup(r))) return;
  }
  if (bill && confirmFirst(ov, 'dupOk', matDupWarn(r))) return;
  if (confirmFirst(ov, 'lawOk', cashLawWarn(r))) return;
  putLocal(r, { silent: true });
  const saved = Object.assign({}, r);
  closeSheet();
  render();
  const below = topSheet(); // a list the form was opened from (a gang's ઉપાડ યાદી) shows the change at once
  if (below && below.refresh) below.refresh();
  const what = bill && (r.it || r.q || r.br) ? (matLabel(r) || goodsWord(r)) + ' ' + (r.br ? steelBars(r.br) + ' સળિયા' : r.q ? num(r.q) + ' ' + (r.qu || '') : '') : '';
  toast((editId ? 'Update: ' : 'નોંધાયું: ') + (mem ? memberTL(r) : T.l) + ' ' + (what || (a || cnt ? money(a) : num(q) + ' ' + (D.qu || ''))), () => {
    if (prev) putLocal(prev);
    else {
      saved.x = true;
      putLocal(saved);
    }
    toast('Undo થયું');
  });
  if (more) sheetTx({ t: D.t, d: D.d, p: D.p, m: D.m, s: D.s, pt: bill ? D.pt : '', it: bill ? r.it || '' : '', qu: bill && !D.hr ? D.qu : '', qu2: bill ? D.qu2 : '', c: D.hr ? 'mach' : '', hrBtn: !!D.hrBtn });
}
function delTx(id) {
  const r = S.rec.get(id);
  if (!r) return;
  if (isMember() && memberBlock(r)) return toast(BLOCK_WHY[memberBlock(r)]);
  const prev = Object.assign({}, r);
  const inBill = billOf(r);
  const d = Object.assign({}, r, { x: true });
  putLocal(d, { silent: true });
  closeAllSheets();
  render();
  toast(inBill ? 'Delete થયું — બિલ' + (inBill.bn ? ' ' + inBill.bn : '') + ' ના ફેરામાંથી પણ નીકળ્યો' : 'Delete થયું', () => {
    putLocal(prev);
    toast('પાછું આવ્યું');
  });
}

/** A payment to the contractor of a gang: labour money belongs on the gang, or its બાકી never goes down (paid twice). */
function ptWarn(D) {
  if (D.t !== 'pay' || !D.pt) return '';
  const gs = gangsAll().filter((g) => g.pt === D.pt);
  if (!gs.length) return '';
  return (
    '<div class="warn">⚠ આ ' +
    esc(gs.map((g) => g.n).join(', ')) +
    ' ગેંગનો ઠેકેદાર છે. મજૂરીના પૈસા ગેંગ પર જ નોંધો (+ → ઉપાડ / ખર્ચી કે મજૂર હિસાબ ચૂકવ્યો) — અહીં નોંધશો તો ગેંગનું બાકી ઘટશે નહીં અને બે વાર ચૂકવાઈ શકે. આ ચૂકવણી એના માલ / બિલ સામે જ હોય તો બરાબર.</div>'
  );
}
function mapaCalc(D) {
  const q = evalAmt(D.q),
    r = evalAmt(D.rt);
  const g = D.g ? gangOf(D.g) : null;
  // a bill on a day the gang is paid by hajri is kept to compare, never added (one way per day)
  const note = g && D.d && gangBasisOn(g, D.d) !== 'mapa' ? '<div class="warn">' + esc(g.n) + ' નો હિસાબ આ તારીખે હાજરી પ્રમાણે છે — આ માપ બિલ ફક્ત સરખામણી માટે, બાકીમાં નહીં ગણાય.</div>' : '';
  if (!(q > 0) || !(r >= 0)) return '<span class="mut">માપ × ભાવ = રકમ</span>' + note;
  return num(q) + ' ' + esc(D.qu || 'sqft') + ' × ₹' + num(r) + ' = <b>' + money(Math.round(q * r * 100) / 100) + '</b>' + note;
}
