/* ---------- material receipts (માલ આવક): details, checks, register ---------- */
function matItem(k) {
  return MAT_ITEMS.find((x) => x.k === k) || null;
}
function matLabel(r) {
  const it = matItem(r.it);
  return it ? it.l : r.it || '';
}
/** The word for what came, where no item was named: a machine brings no goods. */
function goodsWord(r) {
  return r.c === 'mach' && !r.it ? 'મશીન' : 'માલ';
}
function isMatRec(r) {
  return r.t === 'bill' && !!(r.it || r.q || r.q2 || r.veh || r.ch || r.wn || r.br);
}
/** Bars × 12 m × nominal kg/m. */
function steelKg(br) {
  let kg = 0;
  for (const d of DIAS) kg += (Number((br || {})[d]) || 0) * BAR_M * KGM[d];
  return Math.round(kg * 10) / 10;
}
function steelBars(br) {
  let n = 0;
  for (const d of DIAS) n += Number((br || {})[d]) || 0;
  return n;
}
/** Tolerance (%) of a mixed load: each diameter's IS 1786 batch tolerance, weighted by its expected weight. */
function steelTol(br) {
  let kg = 0,
    t = 0;
  for (const d of DIAS) {
    const w = (Number((br || {})[d]) || 0) * BAR_M * KGM[d];
    kg += w;
    t += w * dTol(d);
  }
  return kg ? t / kg : 5;
}
/** {dev %, tol %, ok} of weighed net kg against bars × standard weight, or null if either is missing. */
function steelCheck(br, net) {
  const exp = steelKg(br);
  if (!exp || !(net > 0)) return null;
  const dev = ((net - exp) / exp) * 100;
  const tol = steelTol(br);
  return { exp, dev, tol, ok: Math.abs(dev) <= tol };
}
function normTxt(s) {
  return String(s || '')
    .toUpperCase()
    .replace(/[^0-9A-Z઀-૿]/g, '');
}
/** (party|challan) → how many live receipts carry it: a challan billed twice is the commonest leak. */
function challanCounts() {
  const m = new Map();
  for (const r of S.rec.values())
    if (!r.x && r.t === 'bill' && r.ch) {
      const k = (r.pt || '') + '|' + normTxt(r.ch);
      m.set(k, (m.get(k) || 0) + 1);
    }
  return m;
}
/** Things on a receipt worth the owner's eye: [[code, text]]. */
function matFlags(r, chMap) {
  const f = [];
  if (r.t !== 'bill' || r.x) return f;
  const it = matItem(r.it);
  if (it && it.roy && !r.roy) f.push(['roy', 'રોયલ્ટી પાસ નથી']);
  if (r.ok === 0) f.push(['ok', 'માલ બરાબર નથી' + (r.rm ? ': ' + r.rm : '')]);
  const sc = r.br ? steelCheck(r.br, r.wn) : null;
  if (sc && !sc.ok) f.push(['wt', 'વજન ' + (sc.dev < 0 ? 'ઓછું ' : 'વધુ ') + num(Math.abs(sc.dev)) + '%']);
  if (r.ch && (chMap || challanCounts()).get((r.pt || '') + '|' + normTxt(r.ch)) > 1) f.push(['dup', 'ચલણ ' + r.ch + ' બે વાર']);
  return f;
}
/** Before saving a receipt: the same challan of the same party, or the same vehicle of the same party that day. */
function matDupWarn(r) {
  for (const o of S.rec.values()) {
    if (o.x || o.id === r.id || o.t !== 'bill') continue;
    if (r.ch && o.ch && normTxt(o.ch) === normTxt(r.ch) && (o.pt || '') === (r.pt || ''))
      return '⚠ ' + (r.pt ? nameOf(r.pt) + ' નું ' : '') + 'ચલણ ' + o.ch + ' ' + fmtD(o.d) + ' એ નોંધાયેલું છે';
  }
  for (const o of S.rec.values()) {
    if (o.x || o.id === r.id || o.t !== 'bill') continue;
    if (r.veh && o.veh && normTxt(o.veh) === normTxt(r.veh) && o.d === r.d && (o.pt || '') === (r.pt || '') && (o.it || '') === (r.it || ''))
      return '⚠ ગાડી ' + o.veh + ' આ દિવસે પહેલેથી નોંધાઈ છે — બીજો ફેરો?';
  }
  return '';
}
function recentVehicles() {
  const seen = new Map();
  const rows = [];
  for (const r of S.rec.values()) if (!r.x && r.veh) rows.push(r);
  rows.sort((a, b) => b.u - a.u);
  for (const r of rows) {
    if (!seen.has(r.veh)) seen.set(r.veh, 1);
    if (seen.size >= 30) break;
  }
  return [...seen.keys()];
}
/** The material part of the entry sheet (for a receipt). Values live in ov.D; numbers are re-read by readMatForm(). */
function matSection(D) {
  const it = matItem(D.it);
  const custom = D.it && !it;
  const steel = it && it.steel;
  const roy = (it && it.roy) || D.roy || D.showRoy;
  const kanta = D.showKanta || steel || roy || D.wg || D.wt || D.wn;
  const more = D.showMore || D.gr || D.drv;
  const rest = MAT_ITEMS.filter((x) => !MAT_TOP.includes(x.k));
  let h =
    '<div class="fld"><label>કયો માલ</label><div class="chipwrap">' +
    MAT_TOP.map((k) => '<button class="chip' + (D.it === k ? ' on' : '') + '" data-act="mat-it" data-v="' + k + '">' + esc(matItem(k).l) + '</button>').join('') +
    '<select class="inp" id="m-itsel" style="min-height:40px;width:auto;max-width:180px;font-size:15px"><option value="">બીજો…</option>' +
    rest.map((x) => '<option value="' + x.k + '"' + (D.it === x.k ? ' selected' : '') + '>' + esc(x.l) + '</option>').join('') +
    '<option value="__own"' + (custom ? ' selected' : '') + '>અન્ય (લખો)</option></select></div>' +
    (custom || D.itOwn ? '<input class="inp" id="m-itx" value="' + esc(custom ? D.it : '') + '" placeholder="માલ નું નામ" style="margin-top:6px">' : '') +
    '</div>';
  if (steel) {
    h +=
      '<div class="fld"><label>સળિયા (' +
      BAR_M +
      ' m) — diameter પ્રમાણે નંગ</label><div class="steel">' +
      DIAS.map(
        (d) =>
          '<label><span>' +
          d +
          ' mm</span><input class="inp num" inputmode="numeric" data-dia="' +
          d +
          '" value="' +
          esc((D.br || {})[d] || '') +
          '" placeholder="0"></label>',
      ).join('') +
      '</div></div>';
  } else
    h +=
      '<div class="fld"><label>જથ્થો' +
      (it && it.u1 ? ' (' + esc(it.u1) + ')' : '') +
      '</label><div class="row"><input class="inp num grow" id="t-q" inputmode="decimal" value="' +
      esc(D.q) +
      '" placeholder="0"><input class="inp" id="t-qu" list="units" value="' +
      esc(D.qu) +
      '" placeholder="unit" style="max-width:110px"></div><div class="row" style="margin-top:6px"><input class="inp num grow" id="m-q2" inputmode="decimal" value="' +
      esc(D.q2) +
      '" placeholder="બીજો જથ્થો (optional)"><input class="inp" id="m-qu2" list="units" value="' +
      esc(D.qu2) +
      '" placeholder="unit" style="max-width:110px"></div><datalist id="units">' +
      UNITS.map((x) => '<option value="' + x + '">').join('') +
      '</datalist></div>';
  h +=
    '<div class="fld"><label>ગાડી નંબર · ચલણ નંબર</label><div class="row"><input class="inp grow" id="m-veh" list="vehs" value="' +
    esc(D.veh) +
    '" placeholder="GJ02AB1234" autocapitalize="characters" style="text-transform:uppercase"><input class="inp grow" id="m-ch" value="' +
    esc(D.ch) +
    '" placeholder="ચલણ નં."></div><datalist id="vehs">' +
    recentVehicles()
      .map((v) => '<option value="' + esc(v) + '">')
      .join('') +
    '</datalist></div>';
  if (roy)
    h +=
      '<div class="fld"><label>રોયલ્ટી પાસ નંબર' +
      (it && it.roy ? ' (રેતી / કપચી / મુરમ — પાસ વગર લાવવું ગેરકાયદે)' : '') +
      '</label><input class="inp" id="m-roy" value="' +
      esc(D.roy) +
      '" placeholder="e-Royalty pass no."></div>';
  if (kanta)
    h +=
      '<div class="fld"><label>કાંટા પાવતી (kg)</label><div class="row"><input class="inp num grow" id="m-wg" inputmode="decimal" value="' +
      esc(D.wg) +
      '" placeholder="ભરેલી (gross)"><input class="inp num grow" id="m-wt" inputmode="decimal" value="' +
      esc(D.wt) +
      '" placeholder="ખાલી (tare)"><input class="inp num grow" id="m-wn" inputmode="decimal" value="' +
      esc(D.wn) +
      '" placeholder="ચોખ્ખું (net)"></div></div>';
  h += '<div class="matcalc" id="m-calc">' + matCalcHtml(D) + '</div>';
  h +=
    '<div class="fld"><label>માલ બરાબર છે?</label><div class="chipwrap"><button class="chip' +
    (D.ok === 1 ? ' on' : '') +
    '" data-act="mat-ok" data-v="1">✔ બરાબર</button><button class="chip' +
    (D.ok === 0 ? ' on bad' : '') +
    '" data-act="mat-ok" data-v="0">✖ ખામી</button>' +
    QUAL_RM.map((x) => '<button class="chip sm' + ((D.rm || []).includes(x) ? ' on' : '') + '" data-act="mat-rm" data-v="' + esc(x) + '">' + esc(x) + '</button>').join('') +
    '</div></div>';
  if (more)
    h +=
      '<div class="fld"><label>Grade / brand · ડ્રાઇવર</label><div class="row"><input class="inp grow" id="m-gr" value="' +
      esc(D.gr) +
      '" placeholder="' +
      (steel ? 'Fe500D Kamdhenu' : it && it.k === 'cem' ? 'OPC 53 UltraTech, week 46' : it && it.rmc ? 'M25' : 'grade / brand') +
      '"><input class="inp grow" id="m-drv" value="' +
      esc(D.drv) +
      '" placeholder="ડ્રાઇવર નામ / mobile"></div></div>';
  const tog = [];
  if (!kanta) tog.push('<button class="chip sm" data-act="mat-tog" data-v="showKanta">+ કાંટા પાવતી</button>');
  if (!more) tog.push('<button class="chip sm" data-act="mat-tog" data-v="showMore">+ grade / ડ્રાઇવર</button>');
  if (!roy) tog.push('<button class="chip sm" data-act="mat-tog" data-v="showRoy">+ રોયલ્ટી પાસ</button>');
  if (tog.length) h += '<div class="chipwrap">' + tog.join('') + '</div>';
  return h;
}
/** Live figures under the material fields: net weight, bars × standard weight and the difference, brass ↔ m³, bags → ton. */
function matCalcHtml(D) {
  const it = matItem(D.it);
  const out = [];
  const wg = evalAmt(D.wg),
    wt = evalAmt(D.wt);
  let net = evalAmt(D.wn);
  if (wg > 0 && wt > 0) {
    if (wg <= wt) out.push('<span class="exp">ભરેલું વજન ખાલી કરતાં વધારે હોવું જોઈએ</span>');
    else {
      net = wg - wt;
      out.push('ચોખ્ખું વજન <b class="num">' + num(net) + ' kg</b> (' + NF3.format(net / 1000) + ' ton)');
    }
  }
  if (it && it.steel) {
    const bars = steelBars(D.br);
    if (bars) {
      const sc = steelCheck(D.br, net);
      out.push('<b class="num">' + bars + ' સળિયા</b> = ગણતરી વજન <b class="num">' + num(steelKg(D.br)) + ' kg</b>');
      if (sc)
        out.push(
          '<span class="' +
            (sc.ok ? 'inc' : 'exp') +
            '" style="font-weight:700">' +
            (sc.ok ? '✔ વજન બરાબર' : '⚠ વજન ' + (sc.dev < 0 ? 'ઓછું' : 'વધુ')) +
            ' ' +
            (sc.dev >= 0 ? '+' : '−') +
            num(Math.abs(sc.dev)) +
            '% (છૂટ ±' +
            num(sc.tol) +
            '%)</span>',
        );
    }
  }
  const q2 = evalAmt(D.q2);
  if (q2 > 0 && D.qu2 === 'brass') out.push(num(q2) + ' brass = ' + num(q2 * BRASS_M3) + ' m³ = ' + num(q2 * 100) + ' cft');
  const q = evalAmt(D.q);
  if (it && it.kg && q > 0) out.push(num(q) + ' ' + esc(it.u1) + ' × ' + it.kg + ' kg = ' + num((q * it.kg) / 1000) + ' ton');
  return out.join('<br>');
}
/** Reads the material inputs of the open entry sheet into D (chips are handled by their own actions). */
function readMatForm(ov) {
  const D = ov.D;
  const v = (id) => {
    const el = $('#' + id, ov);
    return el ? el.value : undefined;
  };
  const sel = v('m-itsel');
  if (sel === '__own') {
    D.itOwn = true;
    const x = v('m-itx');
    if (x !== undefined) D.it = x.trim().slice(0, 40);
    else if (matItem(D.it)) D.it = '';
  } else if (sel) D.it = sel;
  for (const [id, k] of [
    ['m-q2', 'q2'],
    ['m-qu2', 'qu2'],
    ['m-veh', 'veh'],
    ['m-ch', 'ch'],
    ['m-roy', 'roy'],
    ['m-wg', 'wg'],
    ['m-wt', 'wt'],
    ['m-wn', 'wn'],
    ['m-gr', 'gr'],
    ['m-drv', 'drv'],
  ]) {
    const x = v(id);
    if (x !== undefined) D[k] = x;
  }
  const dia = $$('[data-dia]', ov);
  if (dia.length) {
    D.br = {};
    for (const el of dia) if (el.value.trim()) D.br[el.dataset.dia] = el.value.trim();
  }
}
/** Applies the material details of D to record r (a receipt), cleaned; returns an error text or ''. */
function applyMat(D, r) {
  for (const k of MAT_KEYS) delete r[k];
  const it = matItem(D.it);
  if (D.it) r.it = String(D.it).slice(0, 40);
  if (it && it.steel) {
    const br = {};
    let bars = 0;
    for (const d of DIAS) {
      const n = Math.floor(evalAmt((D.br || {})[d]) || 0);
      if (n > 0) {
        br[d] = n;
        bars += n;
      }
    }
    if (bars) {
      r.br = br;
      r.q = bars;
      r.qu = 'નંગ';
    }
  }
  const pos = (x) => {
    const n = evalAmt(x);
    return n > 0 ? Math.round(n * 1000) / 1000 : 0;
  };
  const wg = pos(D.wg),
    wt = pos(D.wt);
  if (wg && wt && wg <= wt) return 'કાંટા પાવતી: ભરેલું વજન ખાલી કરતાં વધારે હોવું જોઈએ';
  const wn = wg && wt ? Math.round((wg - wt) * 1000) / 1000 : pos(D.wn);
  if (wg) r.wg = wg;
  if (wt) r.wt = wt;
  if (wn) r.wn = wn;
  const q2 = pos(D.q2);
  if (q2) {
    r.q2 = q2;
    r.qu2 = String(D.qu2 || '').trim().slice(0, 12);
  } else if (wn) {
    r.q2 = wn; // the weighed net weight is the receipt's second quantity
    r.qu2 = 'kg';
  }
  const txt = (x, n) => String(x || '').trim().replace(/\s+/g, ' ').slice(0, n);
  const veh = txt(D.veh, 20).toUpperCase();
  if (veh) r.veh = veh;
  for (const [k, n] of [
    ['ch', 30],
    ['roy', 40],
    ['gr', 40],
    ['drv', 40],
  ]) {
    const x = txt(D[k], n);
    if (x) r[k] = x;
  }
  if (D.ok === 1 || D.ok === 0) r.ok = D.ok;
  if ((D.rm || []).length) r.rm = D.rm.join(', ').slice(0, 100);
  return '';
}
/** One line of details for a receipt in lists. */
function matBits(r) {
  const b = [];
  if (r.br) b.push('<b>' + steelBars(r.br) + ' સળિયા</b> ' + esc(DIAS.filter((d) => r.br[d]).map((d) => d + 'mm×' + r.br[d]).join(' ')));
  else if (r.q) b.push('<b>' + num(r.q) + ' ' + esc(r.qu || '') + '</b>');
  if (r.q2) b.push('<b>' + num(r.q2) + ' ' + esc(r.qu2 || '') + '</b>');
  if (r.veh) b.push('🚚 ' + esc(r.veh));
  if (r.ch) b.push('ચલણ ' + esc(r.ch));
  return b;
}
/* ---------- owner report: material register ---------- */
function matRegister(sid, ym) {
  const chMap = challanCounts();
  const cov = billCover();
  const rows = [];
  for (const r of S.rec.values()) {
    if (r.x || !isMatRec(r)) continue;
    if (sid && r.s !== sid) continue;
    if (ym && !(r.d || '').startsWith(ym)) continue;
    rows.push(r);
  }
  rows.sort((a, b) => (a.d < b.d ? -1 : a.d > b.d ? 1 : a.u - b.u));
  const byItem = new Map(),
    byParty = new Map(),
    flags = [];
  const addQ = (m, q, u) => {
    if (!(q > 0)) return;
    const k = u || '';
    m.set(k, (m.get(k) || 0) + q);
  };
  for (const r of rows) {
    const ik = matLabel(r) || catLabel(r.c) || 'બીજું';
    const it = byItem.get(ik) || { n: 0, q: new Map(), q2: new Map(), f: 0 };
    it.n++;
    addQ(it.q, r.q, r.qu);
    addQ(it.q2, r.q2, r.qu2);
    const fl = matFlags(r, chMap);
    if (fl.length) {
      it.f++;
      flags.push({ r, fl });
    }
    byItem.set(ik, it);
    const pk = r.pt || '';
    const p = byParty.get(pk) || { n: 0, a: 0, noA: 0, inB: 0, items: new Set() };
    p.n++;
    p.a += r.a || 0;
    if (!r.a) cov.has(r.id) ? p.inB++ : p.noA++; // a trip in a supplier's bill has its amount there
    p.items.add(ik);
    byParty.set(pk, p);
  }
  return { rows, byItem, byParty, flags };
}
function qtyTxt(m) {
  return [...m.entries()].map(([u, q]) => num(q) + ' ' + esc(u)).join(' + ') || '—';
}
function matRegisterCard(sid, ym) {
  const R = matRegister(sid, ym);
  if (!R.rows.length) return '<div class="card"><h2>માલ રજિસ્ટર — ' + fmtYM(ym) + '</h2><div class="note">આ મહિને માલ આવક ની entry નથી.</div></div>';
  const items = [...R.byItem.entries()]
    .sort((a, b) => b[1].n - a[1].n)
    .map(
      ([k, v]) =>
        '<tr><td>' +
        esc(k) +
        (v.f ? ' <span class="tag exp">⚠ ' + v.f + '</span>' : '') +
        '</td><td class="r num">' +
        v.n +
        '</td><td class="r num">' +
        qtyTxt(v.q) +
        '</td><td class="r num">' +
        qtyTxt(v.q2) +
        '</td></tr>',
    )
    .join('');
  const parties = [...R.byParty.entries()]
    .sort((a, b) => b[1].n - a[1].n)
    .map(
      ([k, v]) =>
        '<tr><td>' +
        esc(k ? nameOf(k) : '(પાર્ટી વગર)') +
        '<div class="small mut">' +
        esc([...v.items].join(', ')) +
        '</div></td><td class="r num">' +
        v.n +
        '</td><td class="r num">' +
        money(v.a) +
        (v.inB ? '<div class="small mut">' + v.inB + ' ફેરા બિલમાં</div>' : '') +
        (v.noA ? '<div class="small upad">' + v.noA + ' ની રકમ બાકી</div>' : '') +
        '</td></tr>',
    )
    .join('');
  const flags = R.flags
    .slice(-30)
    .reverse()
    .map(
      (x) =>
        '<button class="it" data-act="tx-edit" data-id="' +
        x.r.id +
        '"><div class="main"><div class="t1">' +
        esc(matLabel(x.r) || goodsWord(x.r)) +
        ' <span class="small mut num">' +
        fmtD(x.r.d) +
        '</span></div><div class="t2">' +
        [esc(nameOf(x.r.pt) || ''), x.r.veh ? '🚚 ' + esc(x.r.veh) : '', x.r.ch ? 'ચલણ ' + esc(x.r.ch) : ''].filter(Boolean).join(' · ') +
        '</div><div class="t2 exp" style="font-weight:700">' +
        x.fl.map((f) => esc(f[1])).join(' · ') +
        '</div></div><span class="mut">›</span></button>',
    )
    .join('');
  return (
    '<div class="card"><h2>માલ રજિસ્ટર — ' +
    fmtYM(ym) +
    ' (' +
    R.rows.length +
    ' ગાડી / entry)</h2><div class="scrollx" style="border:0"><table class="rep"><thead><tr><th>માલ</th><th class="r">Entry</th><th class="r">જથ્થો</th><th class="r">બીજો જથ્થો</th></tr></thead><tbody>' +
    items +
    '</tbody></table></div><h2 style="margin-top:12px">પાર્ટી પ્રમાણે</h2><div class="scrollx" style="border:0"><table class="rep"><thead><tr><th>પાર્ટી</th><th class="r">Entry</th><th class="r">બિલ રકમ</th></tr></thead><tbody>' +
    parties +
    '</tbody></table></div>' +
    (flags
      ? '<h2 style="margin-top:12px" class="exp">⚠ ધ્યાન આપવા જેવી (' + R.flags.length + ')</h2><div class="list">' + flags + '</div>'
      : '<div class="note" style="margin-top:8px">✔ ડુપ્લિકેટ ચલણ, વજન ફરક, રોયલ્ટી કે ખામી — કંઈ નથી.</div>') +
    '<div class="note" style="margin-top:8px">Supplier નું બિલ આવે ત્યારે આ યાદી સાથે મેળવો: ગાડી / ચલણ નંબર બિલમાં હોય પણ અહીં ન હોય તો એ માલ site પર આવ્યો જ નથી.</div></div>'
  );
}
