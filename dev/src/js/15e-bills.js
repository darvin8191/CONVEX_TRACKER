/* ---------- supplier bills ("બિલ આવ્યું"): one bill entry for the trips it is for ---------- */
// Sand, grit or cement often come before the price is settled: each trip is noted with its quantity only (a receipt with
// no amount, "માલ આવ્યો — રકમ નાખવાની બાકી"). When the supplier's bill comes — at the month's end, or once the price is
// fixed — it is noted ONCE: its total (GST included) is what is owed to him, and `cov` lists the trips it is for. A trip in
// a live bill is "in the bill" from then on and never gets an amount of its own (that would count it twice). `bq` keeps
// the quantities the bill states, item by item, so the site's quantities and the bill's can be compared.
// One bill entry is for one site: a bill for two sites is noted once for each (that site's trips and amount, same number).

const q3 = (x) => Math.round((Number(x) || 0) * 1000) / 1000;
const qn = (x) => NF3.format(x || 0);
const byDayU = (a, b) => (a.d < b.d ? -1 : a.d > b.d ? 1 : (a.u || 0) - (b.u || 0));

/** A supplier's bill noted with "બિલ આવ્યું" (it lists its trips, or carries a bill number). */
function isBillIn(r) {
  return !!r && r.t === 'bill' && !isMatRec(r) && (Array.isArray(r.cov) || !!r.bn);
}
let coverMemo = { rev: -1, m: null };
/** trip id → the live bill it is in (worked out again only after a record changed). */
function billCover() {
  const rev = S.rec.rev;
  if (coverMemo.m && rev !== undefined && coverMemo.rev === rev) return coverMemo.m;
  const m = new Map();
  for (const r of S.rec.values()) if (!r.x && r.t === 'bill' && Array.isArray(r.cov)) for (const id of r.cov) if (!m.has(id)) m.set(id, r);
  coverMemo = { rev, m };
  return m;
}
/** The live bill a trip is in, or null. */
function billOf(r) {
  return r && r.t === 'bill' && isMatRec(r) ? billCover().get(r.id) || null : null;
}
/** The live trips of a bill (a trip deleted since is no longer in it). */
function billTrips(b) {
  return (Array.isArray(b.cov) ? b.cov : []).map((id) => S.rec.get(id)).filter((t) => t && !t.x && isMatRec(t));
}
/** Trips that are in no bill and have no amount of their own, oldest first: of one party ('' = noted without one, null =
 *  any) at one site (undefined = any, '' = noted without a site). */
function unbilledTrips(pid, sid) {
  const cov = billCover();
  const out = [];
  for (const r of S.rec.values())
    if (!r.x && isMatRec(r) && !(r.a > 0) && !cov.has(r.id) && (pid == null || (r.pt || '') === pid) && (sid === undefined || (r.s || '') === sid)) out.push(r);
  return out.sort(byDayU);
}
function unitKey(u) {
  return String(u || '')
    .trim()
    .toLowerCase();
}
function qtyKey(it, qu) {
  return (it || '') + '|' + unitKey(qu);
}
/** What some trips brought, by item and unit: key → {k, it, l, qu, q, n}. A trip counts in each unit it was noted in
 *  (sand in brass and in kg from the weighbridge); with `one`, only in its first. */
function tripQty(list, one) {
  const m = new Map();
  const add = (r, q, qu) => {
    if (!(q > 0)) return false;
    const k = qtyKey(r.it, qu);
    let x = m.get(k);
    if (!x) m.set(k, (x = { k, it: r.it || '', l: matLabel(r) || goodsWord(r), qu: String(qu || '').trim(), q: 0, n: 0 }));
    x.q = q3(x.q + q);
    x.n++;
    return true;
  };
  for (const r of list) {
    const a = add(r, Number(r.q) || 0, r.qu);
    if (!(one && a)) add(r, Number(r.q2) || 0, r.qu2);
  }
  return m;
}
/** The bill's quantities against the site's, item by item: [{k, it, l, qu, site, n, bill, diff}]; bill and diff are null
 *  where the bill's quantity was not written (and bill is NaN where it cannot be read). */
function billRows(trips, bq) {
  const rows = [...tripQty(trips).values()].map((x) => ({ k: x.k, it: x.it, l: x.l, qu: x.qu, site: x.q, n: x.n, bill: null, diff: null }));
  for (const b of bq || []) {
    const k = qtyKey(b.it, b.qu);
    let y = rows.find((z) => z.k === k);
    if (!y) rows.push((y = { k, it: b.it || '', l: (matItem(b.it) || {}).l || b.it || (b.qu === HR_U ? 'મશીન' : 'માલ'), qu: b.qu || '', site: 0, n: 0, bill: null, diff: null }));
    y.bill = b.q;
    y.diff = b.q >= 0 ? q3(b.q - y.site) : null;
  }
  return rows;
}
/** Items whose quantity on a bill is not what the site noted: "રેતી +2 brass, કપચી −1.5 ton". */
function billDiffText(r) {
  if (!isBillIn(r) || !Array.isArray(r.bq) || !r.bq.length) return '';
  return billRows(billTrips(r), r.bq)
    .filter((y) => y.diff)
    .map((y) => y.l + ' ' + (y.diff > 0 ? '+' : '−') + qn(Math.abs(y.diff)) + ' ' + y.qu)
    .join(', ');
}
/** A supplier's bill in the lists: its number and its trips. */
function billInBits(r) {
  const b = [];
  if (r.bn) b.push('બિલ નં. <b>' + esc(r.bn) + '</b>');
  if (Array.isArray(r.cov)) b.push(billTrips(r).length + ' ફેરા');
  return b;
}
/** "રેતી 84 brass · કપચી 21 ton": what some trips brought (each trip in its first unit). */
function qtyLine(list) {
  return [...tripQty(list, true).values()].map((x) => esc(x.l) + ' <b class="num">' + qn(x.q) + '</b> ' + esc(x.qu)).join(' · ');
}
function tripSpan(list) {
  if (!list.length) return '';
  const a = list[0].d,
    b = list[list.length - 1].d;
  return a === b ? fmtD(a) : fmtD(a) + ' – ' + fmtD(b);
}

/* ---------- owner: what is to be paid, and what came without its bill ---------- */
/** Suppliers and contractors with a bill to pay, or with material whose bill has not come ('' = trips noted without a
 *  party): [{pid, p, bill, pay, owe, last, trips}]. */
function supplierStatus() {
  const cov = billCover();
  const P = new Map();
  const get = (pid) => {
    let x = P.get(pid);
    if (!x) P.set(pid, (x = { pid, bill: 0, pay: 0, last: null, trips: [] }));
    return x;
  };
  for (const r of S.rec.values()) {
    if (r.x || (r.t !== 'bill' && r.t !== 'pay')) continue;
    if (r.t === 'pay') {
      if (r.pt) get(r.pt).pay += r.a || 0;
      continue;
    }
    const x = get(r.pt || '');
    x.bill += r.a || 0;
    if (r.a > 0 && (!x.last || r.d > x.last.d || (r.d === x.last.d && r.u > x.last.u))) x.last = r;
    if (isMatRec(r) && !(r.a > 0) && !cov.has(r.id)) x.trips.push(r);
  }
  const out = [];
  for (const x of P.values()) {
    const p = x.pid ? S.rec.get(x.pid) : null;
    if (x.pid && (!p || p.x || p.t !== 'party' || p.k === 'client' || p.k === 'lender')) continue;
    x.p = p;
    x.owe = x.pid ? r2(x.bill - x.pay) : 0; // the same figure as his account ("આપવાના બાકી")
    x.trips.sort(byDayU);
    if (x.owe > 0 || x.trips.length) out.push(x);
  }
  return out;
}
function viewDue(st) {
  st = st || supplierStatus();
  const owe = st.filter((x) => x.owe > 0).sort((a, b) => b.owe - a.owe);
  const wait = st.filter((x) => x.trips.length).sort((a, b) => byDayU(a.trips[0], b.trips[0])); // the longest waiting first
  const tot = r2(owe.reduce((s, x) => s + x.owe, 0));
  const nt = wait.reduce((s, x) => s + x.trips.length, 0);
  const many = sites(true).length > 1;
  const kp =
    '<div class="kpis"><div class="kpi"><div class="l">બિલ / ઉધાર — ચૂકવવાના બાકી</div><div class="v num exp">' +
    money(tot) +
    '</div></div><div class="kpi"><div class="l">માલ આવ્યો — બિલ બાકી</div><div class="v num upad">' +
    nt +
    ' ફેરા</div></div></div>';
  const oweRows = owe
    .map(
      (x) =>
        '<button class="it" data-act="party-open" data-id="' +
        x.pid +
        '"><div class="main"><div class="t1">' +
        esc(x.p.n) +
        '</div><div class="t2">ઉધાર ' +
        money(x.bill) +
        ' − ચૂકવ્યા ' +
        money(x.pay) +
        '</div>' +
        (x.last ? '<div class="t2">છેલ્લું ' + (isBillIn(x.last) ? 'બિલ' + (x.last.bn ? ' ' + esc(x.last.bn) : '') : 'ઉધાર') + ' · ' + fmtD(x.last.d) + '</div>' : '') +
        '</div><div class="amt num exp">' +
        money(x.owe) +
        '</div></button>',
    )
    .join('');
  const waitRows = wait
    .map((x) => {
      const ss = [...new Set(x.trips.map((r) => r.s || ''))];
      const det =
        '<div class="t1">' +
        (x.p ? esc(x.p.n) : '(પાર્ટી વગર)') +
        ' <span class="tag upad">' +
        x.trips.length +
        ' ફેરા</span></div><div class="t2">' +
        (qtyLine(x.trips) || 'જથ્થો લખ્યો નથી') +
        '</div><div class="t2">' +
        tripSpan(x.trips) +
        (many ? ' · ' + ss.map((s) => (s ? esc((siteOf(s) || {}).code || nameOf(s)) : 'site વગર')).join(', ') : '') +
        '</div>' +
        (x.p ? '' : '<div class="t2 upad">પાર્ટી લખ્યા વગરના ફેરા: ખર્ચ → માલ માં ખોલી પાર્ટી લખો, પછી બિલ સાથે મેળવાશે.</div>');
      return x.p
        ? '<div class="it"><button class="main" data-act="party-open" data-id="' +
            x.pid +
            '">' +
            det +
            '</button>' +
            (isOwner() ? '<button class="btn sm" data-act="billin" data-pt="' + x.pid + '">+ બિલ આવ્યું</button>' : '') +
            '</div>'
        : '<div class="it"><div class="main">' + det + '</div></div>';
    })
    .join('');
  return (
    kp +
    (owe.length ? '<div class="card"><h2>બિલ આવ્યું — ચૂકવણી બાકી (' + owe.length + ')</h2><div class="list">' + oweRows + '</div></div>' : '') +
    (wait.length ? '<div class="card"><h2>માલ આવ્યો — બિલ બાકી (' + wait.length + ')</h2><div class="list">' + waitRows + '</div></div>' : '') +
    (!owe.length && !wait.length ? '<div class="card"><div class="empty"><b>✔ કોઈ ચૂકવણી કે બિલ બાકી નથી</b></div></div>' : '') +
    '<div class="note">ભાવ નક્કી ન હોય ત્યારે: દરેક ફેરો "માલ આવ્યો" માં ફક્ત જથ્થા સાથે નોંધો (રકમ ખાલી). બિલ આવે ત્યારે પાર્ટી ખોલી <b>+ બિલ આવ્યું</b> — બિલની કુલ રકમ, અને કયા ફેરા એ બિલમાં છે તે પસંદ કરો; site નો અને બિલનો જથ્થો સામસામે દેખાશે.</div>'
  );
}
/** On a supplier's page: the trips that wait for his bill. */
function waitCard(pid) {
  const ts = unbilledTrips(pid);
  if (!ts.length) return '';
  return (
    '<div class="card"><h3 style="font-size:15px;margin:0 0 4px">માલ આવ્યો — બિલ બાકી: ' +
    ts.length +
    ' ફેરા</h3><div class="small">' +
    (qtyLine(ts) || 'જથ્થો લખ્યો નથી') +
    '</div><div class="small mut">' +
    tripSpan(ts) +
    '</div>' +
    (isOwner() ? '<div class="small mut" style="margin-top:4px">બિલ આવે ત્યારે નીચે <b>+ બિલ આવ્યું</b> દબાવો.</div>' : '') +
    '</div>'
  );
}
/** The line a trip's form shows when the trip is in a bill. */
function inBillNote(b) {
  return (
    'આ ફેરો ' +
    esc(nameOf(b.pt)) +
    ' ના બિલ' +
    (b.bn ? ' ' + esc(b.bn) : '') +
    ' (' +
    fmtD(b.d, { year: true }) +
    ', ' +
    money(b.a) +
    ') માં ગણાયો છે — એની રકમ એ બિલમાં છે, અહીં નહીં.'
  );
}

/* ---------- the "બિલ આવ્યું" form ---------- */
function sheetBillIn(pid, editId) {
  if (!isOwner()) return toast('સપ્લાયરનું બિલ owner નોંધે છે');
  const ex = editId ? S.rec.get(editId) : null;
  const p = S.rec.get(pid || (ex && ex.pt) || '');
  if (!p || p.t !== 'party') return toast('પાર્ટી મળી નહીં');
  // the site: the bill's own; for a new one, the site at the top if it has his trips, else the site with most of them
  let s = ex ? ex.s || '-' : '';
  if (!ex) {
    const n = new Map();
    for (const r of unbilledTrips(p.id)) n.set(r.s || '-', (n.get(r.s || '-') || 0) + 1);
    if (UI.site && (n.has(UI.site) || !n.size)) s = UI.site;
    else if (n.size) s = [...n.entries()].sort((a, b) => b[1] - a[1])[0][0];
    else if (sites().length === 1) s = sites()[0].id;
  }
  const B = {
    pid: p.id,
    id: editId || '',
    s,
    d: ex ? ex.d : todayISO(),
    bn: ex ? ex.bn || '' : '',
    a: ex && ex.a ? String(ex.a) : '',
    n: ex ? ex.n || '' : '',
    from: '',
    to: '',
    auto: !ex, // a new bill takes every waiting trip (of the dates given); an old one keeps its own until something changes
    cov: new Set(ex && Array.isArray(ex.cov) ? ex.cov : []),
    man: new Map(), // trips ticked or unticked by hand
    bq: {},
  };
  if (ex && Array.isArray(ex.bq)) for (const b of ex.bq) B.bq[qtyKey(b.it, b.qu)] = { it: b.it || '', qu: b.qu || '', v: String(b.q) };
  openSheet(
    (ex ? 'બિલ — ' : 'બિલ આવ્યું — ') + p.n,
    '<div id="bib"></div>',
    '<button class="btn pri grow" data-act="billin-save">Save</button>' + (ex ? '<button class="btn danger" data-act="tx-del" data-id="' + ex.id + '">Delete</button>' : ''),
    {
      onMount(o) {
        o.B = B;
        renderBillIn(o);
        o.addEventListener('change', (e) => {
          const t = e.target;
          if (t.matches('[data-trip]')) {
            readBillIn(o);
            o.B.man.set(t.dataset.trip, t.checked);
            renderBillCmp(o);
          } else if (t.id === 'bi-from' || t.id === 'bi-to' || t.id === 'bi-s') {
            readBillIn(o);
            if (t.id === 'bi-s') o.B.s = t.value;
            o.B.auto = true; // the ticks follow the site and the dates again
            o.B.man.clear();
            renderBillIn(o);
          }
        });
        o.addEventListener('input', (e) => {
          if (e.target.matches('[data-bq]') || e.target.id === 'bi-a') updBillCalc(o);
        });
      },
    },
  );
}
/** The trips the form offers: his trips at the bill's site that wait for a bill, and (editing) the bill's own. */
function billCands(B) {
  if (!B.s) return [];
  const sid = B.s === '-' ? '' : B.s;
  const list = unbilledTrips(B.pid, sid);
  const ex = B.id ? S.rec.get(B.id) : null;
  if (ex) {
    const have = new Set(list.map((r) => r.id));
    for (const t of billTrips(ex)) if (!have.has(t.id) && (t.s || '') === sid && (t.pt || '') === B.pid) list.push(t);
    list.sort(byDayU);
  }
  return list;
}
function biOn(B, r) {
  if (B.man.has(r.id)) return B.man.get(r.id);
  if (B.auto) return (!B.from || r.d >= B.from) && (!B.to || r.d <= B.to);
  return B.cov.has(r.id);
}
function renderBillIn(o) {
  const B = o.B;
  const p = S.rec.get(B.pid);
  const cands = billCands(B);
  const wait = new Map();
  for (const r of unbilledTrips(B.pid)) wait.set(r.s || '-', (wait.get(r.s || '-') || 0) + 1);
  const ss = sites(true);
  const bal = partyBalText(p);
  let h = '<div class="note">' + esc(p.n) + ' · <b class="' + bal.c + '">' + esc(bal.t) + '</b></div>';
  h +=
    '<div class="fld"><label>Site (આ બિલ કઈ site નું)</label><select class="inp" id="bi-s">' +
    (B.s ? '' : '<option value="" selected>— site પસંદ કરો —</option>') +
    ss.map((s) => '<option value="' + s.id + '"' + (B.s === s.id ? ' selected' : '') + '>' + esc(s.n) + (wait.get(s.id) ? ' — ' + wait.get(s.id) + ' ફેરા બાકી' : '') + '</option>').join('') +
    (wait.has('-') || B.s === '-' ? '<option value="-"' + (B.s === '-' ? ' selected' : '') + '>— site વગર —' + (wait.get('-') ? ' ' + wait.get('-') + ' ફેરા બાકી' : '') + '</option>' : '') +
    '</select>' +
    ([...wait.keys()].filter((k) => k !== B.s).length
      ? '<div class="small mut">બીજી site ના ફેરા પણ બાકી છે. બિલ બે sites નું હોય તો દરેક site માટે અલગ નોંધો — એ site ના ફેરા અને એ site ની રકમ, બિલ નંબર એ જ.</div>'
      : '') +
    '</div>';
  h +=
    '<div class="fld"><label>બિલ નંબર · બિલની તારીખ</label><div class="row"><input class="inp grow" id="bi-bn" value="' +
    esc(B.bn) +
    '" placeholder="બિલ નં." autocapitalize="characters"><input class="inp grow" id="bi-d" type="date" value="' +
    esc(B.d) +
    '" max="' +
    addDays(todayISO(), 1) +
    '"></div></div>';
  h +=
    '<div class="fld"><label>બિલની કુલ રકમ ₹ (GST સાથે)</label><input class="inp amt num" id="bi-a" inputmode="decimal" value="' +
    esc(B.a) +
    '" placeholder="0"><div class="small mut num" id="bi-aeq"></div></div>';
  if (!B.s) h += '<div class="note">ઉપર site પસંદ કરો — એ site ના બિલ બાકી ફેરા અહીં દેખાશે.</div>';
  else if (!cands.length)
    h += '<div class="note">આ site પર ' + esc(p.n) + ' ના બિલ વગરના ફેરા નથી. ફેરા નોંધ્યા ન હોય તો પણ બિલ નોંધી શકાય — ફક્ત રકમ ગણાશે, જથ્થો મેળવાશે નહીં.</div>';
  else
    h +=
      '<div class="fld"><label id="bi-cnt"></label><div class="row"><div class="grow"><div class="small mut">ફેરા — આ તારીખથી</div><input class="inp" id="bi-from" type="date" value="' +
      esc(B.from) +
      '"></div><div class="grow"><div class="small mut">આ તારીખ સુધી</div><input class="inp" id="bi-to" type="date" value="' +
      esc(B.to) +
      '"></div></div><div class="chipwrap"><button class="chip sm" data-act="bi-all">બધા ✔</button><button class="chip sm" data-act="bi-none">એકેય નહીં</button></div><div class="list" id="bi-trips">' +
      cands
        .map(
          (r) =>
            '<label class="it" style="cursor:pointer;min-height:52px"><input type="checkbox" data-trip="' +
            r.id +
            '"' +
            (biOn(B, r) ? ' checked' : '') +
            ' style="width:24px;height:24px;flex:none"><div class="main"><div class="t1">' +
            esc(matLabel(r) || goodsWord(r)) +
            ' <span class="small mut num">' +
            fmtD(r.d) +
            '</span></div><div class="t2"' +
            (r.c === 'mach' ? ' style="white-space:normal"' : '') + // from what time to what time: read whole
            '>' +
            (matBits(r).join(' · ') || '—') +
            (r.n ? ' · ' + esc(r.n) : '') +
            '</div></div></label>',
        )
        .join('') +
      '</div></div>';
  h += '<div id="bi-cmp"></div>';
  // trips noted the old way, with their own amount: if the bill counts them too, its total holds them twice
  if (B.s) {
    const sid = B.s === '-' ? '' : B.s;
    let n = 0,
      sum = 0;
    for (const r of S.rec.values())
      if (!r.x && isMatRec(r) && r.a > 0 && (r.pt || '') === B.pid && (r.s || '') === sid && (!B.from || r.d >= B.from) && (!B.to || r.d <= B.to)) {
        n++;
        sum += r.a;
      }
    if (n)
      h +=
        '<div class="warn">આ site પર આ પાર્ટીના ' +
        n +
        ' ફેરા પર રકમ પહેલેથી લખેલી છે (' +
        money(sum) +
        ') — એ ખાતામાં ગણાઈ ગઈ છે. આ બિલમાં એ ફેરા પણ હોય તો ઉપરની રકમમાંથી એટલું બાદ કરીને લખો, નહીં તો બે વાર ગણાશે.</div>';
  }
  h +=
    '<div class="fld"><label>Note (optional)</label><input class="inp" id="bi-n" value="' +
    esc(B.n) +
    '" placeholder="દા.ત. ભાવ ₹1,450 / brass, GST 5%"></div><div class="err" id="bi-err"></div>';
  $('#bib', o).innerHTML = h;
  renderBillCmp(o);
  updBillCalc(o);
}
/** The count of ticked trips and the table: what the site noted, what the bill says, the difference. */
function renderBillCmp(o) {
  const B = o.B;
  const cands = billCands(B);
  const trips = cands.filter((r) => biOn(B, r));
  const cnt = $('#bi-cnt', o);
  if (cnt) cnt.textContent = 'આ બિલના ફેરા — ' + trips.length + ' પસંદ (' + cands.length + ' માંથી)';
  const stated = Object.values(B.bq)
    .filter((b) => String(b.v).trim() !== '')
    .map((b) => ({ it: b.it, qu: b.qu, q: evalAmt(b.v) }));
  const rows = billRows(trips, stated);
  o.biRows = new Map(rows.map((y) => [y.k, y]));
  const box = $('#bi-cmp', o);
  if (!box) return;
  if (!rows.length) {
    box.innerHTML = trips.length ? '<div class="note">પસંદ કરેલા ફેરામાં જથ્થો લખ્યો નથી — સરખામણી થશે નહીં.</div>' : '';
    return;
  }
  box.innerHTML =
    '<div class="fld"><label>જથ્થો — site પર નોંધાયેલો અને બિલમાં લખેલો</label><div class="scrollx" style="border:0"><table class="rep"><thead><tr><th>માલ</th><th class="r">Site પર</th><th class="r">બિલમાં</th><th class="r">ફરક</th></tr></thead><tbody>' +
    rows
      .map(
        (y) =>
          '<tr><td>' +
          esc(y.l) +
          ' <span class="small mut">' +
          esc(y.qu) +
          '</span>' +
          (y.n ? '<div class="small mut">' + y.n + (!y.it && y.qu === HR_U ? ' entry' : ' ફેરા') + '</div>' : '') +
          '</td><td class="r num">' +
          qn(y.site) +
          '</td><td class="r"><input class="inp num" data-bq="' +
          esc(y.k) +
          '" inputmode="decimal" value="' +
          esc((B.bq[y.k] || {}).v || '') +
          '" placeholder="—" aria-label="બિલમાં ' +
          esc(y.l + ' ' + y.qu) +
          '" style="width:96px;min-height:40px;text-align:right;padding:6px 8px"></td><td class="r num" data-diff="' +
          esc(y.k) +
          '">' +
          biDiff(y) +
          '</td></tr>',
      )
      .join('') +
    '</tbody></table></div><div class="small mut">બિલમાં લખેલો જથ્થો "બિલમાં" ખાનામાં લખો — ફરક તરત દેખાશે (+ = બિલમાં વધારે). ખાલી રાખો તો એની સરખામણી નહીં થાય.</div></div>';
}
function biDiff(y) {
  if (y.bill == null) return '<span class="mut">—</span>';
  if (!(y.bill >= 0)) return '<span class="exp">?</span>';
  if (!y.diff) return '<span class="inc">✔ સરખું</span>';
  return '<span class="exp" style="font-weight:700">' + (y.diff > 0 ? '+' : '−') + qn(Math.abs(y.diff)) + '</span>';
}
function updBillCalc(o) {
  readBillIn(o);
  const B = o.B;
  const eq = $('#bi-aeq', o);
  if (eq) {
    const t = String(B.a).trim(),
      v = evalAmt(t);
    eq.textContent = !t ? '' : isNaN(v) ? 'રકમ ખોટી છે' + commaHint(t) : String(v) !== t ? '= ' + money(v) : '';
  }
  const rows = o.biRows || new Map();
  for (const el of $$('[data-diff]', o)) {
    const y = rows.get(el.dataset.diff);
    if (!y) continue;
    const b = B.bq[y.k];
    const v = b && String(b.v).trim() !== '' ? evalAmt(b.v) : null;
    el.innerHTML = biDiff({ bill: v, diff: v != null && v >= 0 ? q3(v - y.site) : null });
  }
}
function readBillIn(o) {
  const B = o.B;
  for (const [id, k] of [
    ['bi-bn', 'bn'],
    ['bi-d', 'd'],
    ['bi-a', 'a'],
    ['bi-n', 'n'],
    ['bi-from', 'from'],
    ['bi-to', 'to'],
  ]) {
    const el = $('#' + id, o);
    if (el) B[k] = el.value;
  }
  const rows = o.biRows || new Map();
  for (const el of $$('[data-bq]', o)) {
    const y = rows.get(el.dataset.bq);
    if (y) B.bq[y.k] = { it: y.it, qu: y.qu, v: el.value };
  }
}
function saveBillIn() {
  const o = topSheet();
  if (!o || !o.B) return;
  readBillIn(o);
  const B = o.B;
  const say = (m) => void ($('#bi-err', o).textContent = m);
  const prev = B.id ? S.rec.get(B.id) : null;
  if (!B.s) return say('Site પસંદ કરો — આ બિલ કઈ site નું છે');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(B.d || '') || B.d < '1900' || parseISO(B.d).getFullYear() !== Number(B.d.slice(0, 4)))
    return say('બિલની તારીખ લખો (વર્ષ 4 આંકડામાં, દા.ત. ' + todayISO().slice(0, 4) + ')');
  if ((B.d < '2015-01-01' || B.d > addDays(todayISO(), 1)) && B.dAsk !== B.d) {
    B.dAsk = B.d;
    return say('તારીખ ' + fmtD(B.d, { year: true }) + (B.d < '2015-01-01' ? ' બહુ જૂની' : ' આવતી કાલ પછીની') + ' છે — બરાબર હોય તો ફરી Save દબાવો.');
  }
  const a = String(B.a).trim() === '' ? NaN : evalAmt(B.a);
  if (!(a > 0)) return say('બિલની કુલ રકમ લખો (GST સાથે)' + commaHint(B.a));
  const trips = billCands(B).filter((r) => biOn(B, r));
  const bq = [];
  for (const b of Object.values(B.bq)) {
    if (String(b.v).trim() === '') continue;
    const q = evalAmt(b.v);
    if (!(q >= 0)) return say('બિલનો જથ્થો ખોટો છે (' + ((matItem(b.it) || {}).l || b.it || (b.qu === HR_U ? 'મશીન' : 'માલ')) + ' ' + b.qu + ') — ફક્ત આંકડા લખો' + commaHint(b.v));
    if (q > 0) bq.push({ it: b.it, qu: b.qu, q: q3(q) });
  }
  if (!trips.length && !B.noneOk) {
    B.noneOk = true;
    return say('એક પણ ફેરો પસંદ નથી — તો site પર આવેલો માલ આ બિલ સાથે મેળવાશે નહીં (ફક્ત રકમ નોંધાશે). બરાબર હોય તો ફરી Save દબાવો.');
  }
  const bn = String(B.bn || '')
    .trim()
    .replace(/\s+/g, ' ')
    .slice(0, 30);
  const sid = B.s === '-' ? '' : B.s;
  if (bn && B.bnAsk !== bn) {
    // the same bill noted twice is the commonest way to pay twice; one bill for two sites is noted once for each
    for (const r of S.rec.values())
      if (!r.x && r.id !== B.id && isBillIn(r) && r.pt === B.pid && r.bn && normTxt(r.bn) === normTxt(bn)) {
        B.bnAsk = bn;
        return say(
          'બિલ ' +
            bn +
            ' ' +
            fmtD(r.d, { year: true }) +
            ' એ ' +
            ((r.s || '') === sid ? 'આ જ site માટે' : (nameOf(r.s) || 'site વગર') + ' માટે') +
            ' નોંધાયેલું છે (' +
            money(r.a) +
            ')' +
            ((r.s || '') === sid ? ' — બે વાર તો નથી ને?' : ' — આ એ બિલનો આ site નો ભાગ હોય તો બરાબર.') +
            ' છતાં નોંધવું હોય તો ફરી Save દબાવો.',
        );
      }
  }
  // the bill's quantity and the site's do not agree: seen before it is saved (then kept on the bill, and shown on it)
  const df = billRows(trips, bq).filter((y) => y.diff);
  const dkey = df.map((y) => y.k + ':' + y.diff).join(';');
  if (df.length && B.dfAsk !== dkey) {
    B.dfAsk = dkey;
    return say(
      'બિલ અને site ના જથ્થામાં ફરક: ' +
        df.map((y) => y.l + ' ' + (y.diff > 0 ? '+' : '−') + qn(Math.abs(y.diff)) + ' ' + y.qu).join(', ') +
        ' (+ = બિલમાં વધારે). Supplier સાથે મેળવી લો — બરાબર હોય તો ફરી Save દબાવો.',
    );
  }
  const cats = new Set(trips.map((r) => r.c || ITEM_CAT[r.it] || 'mat'));
  const r = Object.assign({}, prev || { id: newId('t') }, {
    t: 'bill',
    d: B.d,
    s: sid,
    pt: B.pid,
    a: r2(a),
    c: cats.size === 1 ? [...cats][0] : 'mat',
    cov: trips.map((x) => x.id),
    n: String(B.n || '')
      .trim()
      .slice(0, 500),
  });
  if (bn) r.bn = bn;
  else delete r.bn;
  if (bq.length) r.bq = bq;
  else delete r.bq;
  for (const k of MAT_KEYS.concat(['q', 'qu', 'p', 'm', 'p2', 'm2', 'l', 'g', 'rt'])) delete r[k];
  putLocal(r, { silent: true });
  const saved = Object.assign({}, r);
  closeSheet();
  render();
  const below = topSheet();
  if (below && below.refresh) below.refresh();
  toast((prev ? 'Update: ' : 'નોંધાયું: ') + 'બિલ ' + (bn ? bn + ' · ' : '') + trips.length + ' ફેરા · ' + money(r.a), () => {
    if (prev) putLocal(prev);
    else {
      saved.x = true;
      putLocal(saved);
    }
    toast('Undo થયું');
  });
}
