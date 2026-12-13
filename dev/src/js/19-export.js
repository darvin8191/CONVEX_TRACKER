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
        Site: sn(r.s),
        Type: TYPES[r.t].l,
        Amount: r.a,
        Sign: TYPES[r.t].sign,
        Payer: nameOf(r.p),
        Mode: md(r.m),
        ToPayer: r.p2 ? nameOf(r.p2) : '',
        ToMode: r.m2 ? md(r.m2) : '',
        Category: r.c ? catLabel(r.c) : '',
        Party: r.pt ? nameOf(r.pt) : '',
        Labourer: r.l ? nameOf(r.l) : '',
        Qty: r.q || '',
        Unit: r.qu || '',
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
        const l = S.rec.get(r.l);
        const rt = rateOn(l, r.d);
        return { Date: r.d, Site: sn(r.s), Labourer: nameOf(r.l), Hajri: r.v, Rate: rt, Earned: Math.round((r.v || 0) * rt) };
      }),
    ),
    'Attendance',
  );
  X.utils.book_append_sheet(
    wb,
    X.utils.json_to_sheet(
      labsAll().map((l) => {
        const a = labStats(l.id);
        return {
          Name: l.n,
          Kind: l.k === 'G' ? 'Gang' : 'Labour',
          Site: sn(l.s),
          Rate: curRate(l),
          Active: l.act !== false ? 'Y' : 'N',
          Days: a.days,
          Earned: Math.round(a.earned),
          Upad: Math.round(a.upad),
          Settled: Math.round(a.settle),
          Baki: Math.round(a.baki),
          Phone: l.ph || '',
        };
      }),
    ),
    'Labour',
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
    pr.push({ Payer: nameOf(p) || p, Mode: md(m), Balance: Math.round(v) });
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
  const n = daysInMonth(ym);
  const rows = [];
  const labs = labsAll().filter((l) => l.act !== false && (!l.s || l.s === site.id));
  for (const l of labs) {
    const row = { Name: l.n, Rate: curRate(l) };
    for (let i = 1; i <= n; i++) {
      const a = attOn(l.id, ym + '-' + String(i).padStart(2, '0'));
      row[String(i)] = a ? a.v : '';
    }
    const st = labStats(l.id, ym);
    row.Days = st.days;
    row.Earned = Math.round(st.earned);
    row.Upad = Math.round(st.paid);
    row.Baki = Math.round(labStats(l.id).baki);
    rows.push(row);
  }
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
        let n = 0;
        for (const r of list) {
          if (!r || !r.id || !r.t || r.t === 'pbal') continue;
          const loc = S.rec.get(r.id);
          if (loc && loc.u >= (r.u || 0)) continue;
          delete r.rj;
          S.rec.set(r.id, r);
          idbQueue.push(r);
          Sync.markDirty(r.id);
          n++;
        }
        flushIdb();
        render();
        toast(n + ' records import થયા (નવા/newer)');
      } catch (e) {
        toast('Import fail: ' + e.message);
      }
    };
    rd.readAsText(f);
  };
  inp.click();
}
