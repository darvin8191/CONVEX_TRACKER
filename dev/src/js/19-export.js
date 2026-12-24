/* ---------- export / import ---------- */
function loadXLSX() {
  return new Promise((res, rej) => {
    if (window.XLSX) return res(window.XLSX);
    const s = document.createElement('script');
    s.src = './xlsx.full.min.js'; // shipped with the app, so Excel export works offline
    s.onload = () => res(window.XLSX);
    s.onerror = () => rej(new Error('XLSX library load થઈ નહીં'));
    document.head.appendChild(s);
  });
}
async function saveFile(name, data, mime) {
  const blob = data instanceof Blob ? data : new Blob([data], { type: mime || 'application/octet-stream' });
  try {
    // on a phone the share sheet can drop the file straight into Drive or WhatsApp (only for file types the phone allows)
    const file = new File([blob], name, { type: blob.type });
    if (matchMedia('(pointer: coarse)').matches && navigator.canShare && navigator.canShare({ files: [file] })) {
      await navigator.share({ files: [file], title: name });
      return;
    }
  } catch (e) {
    if (e && e.name === 'AbortError') return;
  }
  try {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = name;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 5000);
    toast('Download: ' + name);
  } catch (e) {
    toast('Download થયું નહીં');
  }
}
function allRows() {
  const tx = [],
    att = [];
  for (const r of S.rec.values()) {
    if (r.x) continue;
    if (TYPES[r.t]) tx.push(r);
    else if (r.t === 'att') att.push(r);
  }
  tx.sort((a, b) => (a.d < b.d ? -1 : a.d > b.d ? 1 : a.u - b.u));
  att.sort((a, b) => (a.d < b.d ? -1 : a.d > b.d ? 1 : 0));
  return { tx, att };
}
async function exportXlsx() {
  let X;
  try {
    X = await loadXLSX();
  } catch (e) {
    toast(e.message);
    return;
  }
  const { tx, att } = allRows();
  const wb = X.utils.book_new();
  const sn = (id) => (siteOf(id) || {}).n || '';
  const md = (m) => (MODES.find((x) => x[0] === m) || ['', ''])[1];
  X.utils.book_append_sheet(
    wb,
    X.utils.json_to_sheet(
      tx.map((r) => ({
        Date: r.d,
        Site: LOAN_T.includes(r.t) ? '' : sn(r.s), // a loan is no site's
        Type: TYPES[r.t].l,
        Amount: r.a,
        Sign: TYPES[r.t].sign,
        Payer: nameOf(r.p),
        Mode: md(r.m),
        ToPayer: r.p2 ? nameOf(r.p2) : '',
        ToMode: r.m2 ? md(r.m2) : '',
        Category: TYPES[r.t].dk ? (DEP_KINDS.find((x) => x[0] === r.c) || ['', r.c || ''])[1] : r.c ? catLabel(r.c) : '',
        Party: r.pt ? nameOf(r.pt) : '',
        Labourer: r.g ? 'ગેંગ: ' + nameOf(r.g) : r.l ? nameOf(r.l) : '',
        Qty: r.q || '',
        Unit: r.qu || '',
        Rate: r.t === 'mapa' ? r.rt || 0 : '',
        Counted: r.t === 'mapa' ? (earnCounts(r) ? 'Y' : 'N (એ દિવસે હાજરી પ્રમાણે)') : '',
        Note: r.n || '',
        EntryBy: userName(r.by) || r.by || '',
        Status: [r.vf ? 'Verified' : '', r.ak ? 'Received' : '', r.rel ? 'Retention back' : ''].filter(Boolean).join(', '),
        RA: r.ra || '',
        Gross: r.gs || '',
        TDS: (r.dd || {}).tds || '',
        GSTTDS: (r.dd || {}).gst || '',
        Retention: (r.dd || {}).ret || '',
        Royalty: (r.dd || {}).roy || '',
        OtherDed: (r.dd || {}).oth || '',
        BillNo: r.bn || '', // a supplier's bill ("બિલ આવ્યું"): its number and how many trips it covers
        BillTrips: Array.isArray(r.cov) ? billTrips(r).length : '',
        Id: r.id,
      })),
    ),
    'Transactions',
  );
  const chMap = challanCounts();
  const mats = tx.filter(isMatRec);
  if (mats.length)
    X.utils.book_append_sheet(
      wb,
      X.utils.json_to_sheet(
        mats.map((r) => {
          const sc = r.br ? steelCheck(r.br, r.wn) : null;
          return {
            Date: r.d,
            Site: sn(r.s),
            Item: matLabel(r),
            Party: r.pt ? nameOf(r.pt) : '',
            Qty: r.q || '',
            Unit: r.qu || '',
            Qty2: r.q2 || '',
            Unit2: r.qu2 || '',
            Vehicle: r.veh || '',
            Challan: r.ch || '',
            Royalty: r.roy || '',
            GrossKg: r.wg || '',
            TareKg: r.wt || '',
            NetKg: r.wn || '',
            Bars: r.br ? DIAS.filter((d) => r.br[d]).map((d) => d + 'mm:' + r.br[d]).join(' ') : '',
            ExpectedKg: r.br ? steelKg(r.br) : '',
            WeightDiffPct: sc ? Math.round(sc.dev * 10) / 10 : '',
            Grade: r.gr || '',
            OK: r.ok === 1 ? 'Y' : r.ok === 0 ? 'N' : '',
            Remark: r.rm || '',
            Note: r.n || '',
            Amount: r.a || '',
            Flags: matFlags(r, chMap)
              .map((f) => f[1])
              .join('; '),
            EntryBy: userName(r.by) || r.by || '',
            InBill: billOf(r) ? billOf(r).bn || 'હા' : '', // the supplier's bill this trip is in
            Id: r.id,
          };
        }),
      ),
      'Material',
    );
  X.utils.book_append_sheet(
    wb,
    X.utils.json_to_sheet(
      att.map((r) => {
        const g = crewGang(r);
        const cnt = r.g && r.c;
        return {
          Date: r.d,
          Site: sn(r.s),
          Gang: g ? g.n : '',
          Labourer: r.l ? nameOf(r.l) : '',
          Hajri: cnt ? '' : r.v,
          OTHours: otsOf(r).reduce((t, o) => Math.round((t + o.h) * 1000) / 1000, 0) || '',
          OTCounted: [...new Set(otsOf(r).map((o) => otWayL(o.w)))].join(', '), // સિંગલ, ડબલ ...
          OTHajri: Math.round(otsOf(r).reduce((t, o) => t + o.hj, 0) * 1e6) / 1e6 || '',
          Heads: cnt
            ? attKeys(r)
                .map((k) => (gangSkills(g).find((x) => x.k === k) || { l: k }).l + ' ' + (r.c[k] || 0))
                .join(', ')
            : '',
          TotalHajri: attHajri(r),
          Rate: cnt ? '' : rateOn(S.rec.get(r.l), r.d),
          Earned: attEarn(r),
          Counted: earnCounts(r) ? 'Y' : 'N (એ દિવસે માપ પ્રમાણે)',
        };
      }),
    ),
    'Attendance',
  );
  X.utils.book_append_sheet(
    wb,
    X.utils.json_to_sheet(
      labsAll().map((l) => {
        const a = labStats(l.id);
        const g = l.g ? gangOf(l.g) : null;
        const viaGang = g && g.pm !== 'member'; // his hajri money is in the gang's account (Gangs sheet), not owed to him
        return {
          Name: l.n,
          Kind: l.k === 'G' ? 'Gang' : 'Labour',
          Gang: g ? g.n + (g.pm !== 'member' ? ' (પૈસા ઠેકેદારને)' : '') : '',
          Site: sn(l.s),
          Rate: curRate(l),
          Active: l.act !== false ? 'Y' : 'N',
          Days: a.days,
          // exact to the paisa (like the Gangs sheet), so a column's sum in Excel equals the app's total
          Earned: a.earned,
          Upad: viaGang ? '' : a.upad,
          Settled: viaGang ? '' : a.settle,
          Baki: viaGang ? 'ગેંગ ખાતામાં' : a.baki,
          Phone: l.ph || '',
        };
      }),
    ),
    'Labour',
  );
  const gangs = gangsAll();
  if (gangs.length)
    X.utils.book_append_sheet(
      wb,
      X.utils.json_to_sheet(
        gangs.map((g) => {
          const a = gangStats(g.id);
          return {
            Name: g.n,
            Work: wkLabel(g.wk),
            Site: sn(g.s),
            Counted: g.md === 'count' ? 'ગણતરીથી' : 'નામથી',
            PaidTo: g.pm === 'member' ? 'દરેક મજૂરને' : 'ઠેકેદારને',
            Basis: basisLabel(g),
            Contractor: g.pt ? nameOf(g.pt) : '',
            Hajri: a.days,
            Earned: a.earned,
            ByHajri: a.byAtt,
            ByMeasure: a.byMapa,
            Upad: a.upad,
            Settled: a.settle,
            Baki: a.baki,
            LastSettled: a.lastSettle,
            Active: g.act !== false ? 'Y' : 'N',
          };
        }),
      ),
      'Gangs',
    );
  X.utils.book_append_sheet(
    wb,
    X.utils.json_to_sheet(
      parties().map((p) => {
        const b = partyBal(p.id);
        return {
          Name: p.n,
          Kind: (PKINDS.find((k) => k[0] === p.k) || ['', ''])[1],
          Bills: b.bill,
          Paid: b.pay,
          CashPurchases: b.exp,
          Owe: b.owe,
          LoanTaken: b.lin,
          LoanRepaid: b.lrep,
          LoanGiven: b.lout,
          LoanRecovered: b.lrec,
          DepositGiven: b.dep,
          DepositBack: b.depr,
          DepositDue: b.depDue,
          Income: b.inc,
          Phone: p.ph || '',
        };
      }),
    ),
    'Parties',
  );
  const pools = poolBalances();
  const pr = [];
  for (const [k, v] of pools) {
    const [p, m] = k.split('|');
    pr.push({ Payer: nameOf(p) || p, Mode: md(m), Balance: v }); // exact (poolBalances is paise-rounded)
  }
  X.utils.book_append_sheet(wb, X.utils.json_to_sheet(pr), 'Pools');
  const out = X.write(wb, { type: 'array', bookType: 'xlsx' });
  await saveFile('CONVEX_TRACKER-' + todayISO() + '.xlsx', out);
}
async function exportGrid() {
  let X;
  try {
    X = await loadXLSX();
  } catch (e) {
    toast(e.message);
    return;
  }
  const site = curSite();
  const ym = UI.ym;
  const scope = UI.hw === LOOSE ? LOOSE : UI.hw && UI.hg ? UI.hg : '';
  const G = gridRows(site, ym, scope);
  const gangOfRow = (i) => (G.groups.find((g) => i >= g.from && i < g.to) || { label: '' }).label; // the rows come gang by gang
  const rows = G.rows.map((r, i) => {
    const row = { Name: r.n, Gang: gangOfRow(i) };
    r.cells.forEach((v, i) => (row[String(i + 1)] = v == null ? '' : v));
    row.Days = r.days;
    row.Earned = r.earned;
    row.Paid = r.paid == null ? 'ગેંગ ખાતામાં' : r.paid;
    row.Baki = r.baki == null ? '' : r.baki;
    return row;
  });
  rows.push({ Name: 'કુલ', Days: G.tot.days, Earned: G.tot.earned, Paid: G.tot.paid, Baki: Math.round((G.tot.earned - G.tot.paid) * 100) / 100 });
  const wb = X.utils.book_new();
  X.utils.book_append_sheet(wb, X.utils.json_to_sheet(rows), ym);
  const out = X.write(wb, { type: 'array', bookType: 'xlsx' });
  await saveFile('hajri-' + (site.code || 'site') + '-' + ym + '.xlsx', out);
}
async function exportJson() {
  const recs = [...S.rec.values()].filter((r) => r.t !== 'pbal'); // the Sheet's opening figure for a supervisor is not data of its own
  const txt = JSON.stringify({ app: 'convex-tracker', v: 1, exported: new Date().toISOString(), count: recs.length, records: recs });
  await saveFile('CONVEX_TRACKER-backup-' + todayISO() + '.json', txt);
}
/** The kinds of record a backup can hold. */
const TYPE_OK = new Set(['site', 'lab', 'party', 'payer', 'set', 'gang', 'att'].concat(Object.keys(TYPES)));
/** What a backup file held, once the user said yes. */
function applyImport(ov) {
  const list = (ov && ov.imp) || [];
  let n = 0;
  for (const r of list) {
    const loc = S.rec.get(r.id);
    if (loc && loc.u >= (Number(r.u) || 0)) continue; // changed here meanwhile
    delete r.rj;
    S.rec.set(r.id, r);
    idbQueue.push(r);
    Sync.markDirty(r.id);
    n++;
  }
  closeSheet();
  flushIdb();
  render();
  toast(n + ' records import થયા (નવા / newer)');
}
function importJson() {
  const inp = document.createElement('input');
  inp.type = 'file';
  inp.accept = '.json,application/json';
  inp.onchange = () => {
    const f = inp.files[0];
    if (!f) return;
    const rd = new FileReader();
    rd.onload = () => {
      try {
        const j = JSON.parse(rd.result);
        const list = Array.isArray(j) ? j : j.records;
        if (!Array.isArray(list)) throw new Error('format');
        // nothing is merged before the user has seen what the file holds: a wrong file (another person's books) used
        // to be merged at once and queued for the Sheet
        let nNew = 0,
          nNewer = 0,
          nOld = 0,
          bad = 0;
        const take = [],
          siteN = [];
        for (const r of list) {
          if (!r || typeof r.id !== 'string' || !r.id || r.id.length > 80 || typeof r.t !== 'string' || !TYPE_OK.has(r.t) || r.t === 'pbal') {
            bad++;
            continue;
          }
          const loc = S.rec.get(r.id);
          if (loc && loc.u >= (Number(r.u) || 0)) {
            nOld++;
            continue;
          }
          if (loc) nNewer++;
          else nNew++;
          if (r.t === 'site' && !r.x && !loc) siteN.push(String(r.n || ''));
          take.push(r);
        }
        if (!take.length) return toast('આ file માં નવું કંઈ નથી' + (nOld ? ' (' + nOld + ' records આ device માં પહેલેથી છે)' : ''));
        openSheet(
          'Backup import કરવું?',
          '<div class="card"><div>' +
            nNew +
            ' નવા records' +
            (nNewer ? ' · ' + nNewer + ' આ device કરતાં નવા' : '') +
            (nOld ? ' · ' + nOld + ' જૂના (લેવાશે નહીં)' : '') +
            (bad ? ' · ' + bad + ' વાંચી શકાયા નહીં' : '') +
            '</div>' +
            (siteN.length ? '<div class="small" style="margin-top:6px">નવી sites: <b>' + siteN.slice(0, 6).map(esc).join(', ') + (siteN.length > 6 ? '…' : '') + '</b></div>' : '') +
            '</div><div class="warn">Import પછી આ records ' +
            (Sync.cfg() ? 'તમારી Google Sheet માં પણ જશે.' : 'આ device ના હિસાબમાં ગણાશે.') +
            ' File તમારા પોતાના backup ની જ હોય તો આગળ વધો.</div>',
          '<button class="btn pri grow" data-act="import-yes">હા, import કરો</button>',
          {
            onMount(ov) {
              ov.imp = take;
            },
          },
        );
      } catch (e) {
        toast('Import fail: ' + e.message);
      }
    };
    rd.readAsText(f);
  };
  inp.click();
}
