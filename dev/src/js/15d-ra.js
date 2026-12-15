/* ---------- client RA bills: gross, deductions, net received, retention / SD still with the client ---------- */
const DED = [
  ['tds', 'TDS'],
  ['gst', 'GST-TDS'],
  ['ret', 'Retention / SD'],
  ['roy', 'Royalty'],
  ['oth', 'બીજી કપાત'],
];
/** {g gross, k deductions, net} from the form, or null without a gross amount. */
function raNet(D) {
  const g = evalAmt(D.gs);
  if (!(g > 0)) return null;
  let k = 0;
  for (const [x] of DED) {
    const v = evalAmt((D.dd || {})[x]);
    if (v > 0) k += v;
  }
  return { g, k, net: Math.round((g - k) * 100) / 100 };
}
/** The kinds of party an entry of this type may name (null = any): the entry form's own rule. */
function partyKinds(t, c) {
  if (t === 'inc') return null;
  if ((TYPES[t] || {}).dk) return ['client'];
  if (LOAN_T.includes(t)) return ['lender'];
  if (t === 'exp' && c === 'int') return ['lender']; // interest is paid to a lender
  return ['vendor', 'mukadam'];
}
/**
 * What is wrong with the RA boxes as they were typed ('' = nothing). A box that cannot be read ("2%", a comma for the
 * point) used to be skipped, and deductions typed without a Gross were not kept at all: the whole gross was then
 * recorded as received, or the TDS / retention was missing from the year's figures. Now it is said and nothing is saved.
 */
function raCheck(D) {
  const gsT = String(D.gs == null ? '' : D.gs).trim();
  if (gsT && !(evalAmt(gsT) > 0)) return 'Gross બિલ રકમ ખોટી છે — ફક્ત આંકડા લખો' + commaHint(gsT);
  let any = false;
  for (const [x, l] of DED) {
    const t = String((D.dd || {})[x] == null ? '' : (D.dd || {})[x]).trim();
    if (!t) continue;
    const v = evalAmt(t);
    if (!(v >= 0)) return l + ' ની કપાત ખોટી છે — ટકા નહીં, રકમ લખો (ફક્ત આંકડા)' + commaHint(t);
    if (v > 0) any = true;
  }
  if (any && !gsT) return 'કપાત લખી છે તો Gross બિલ રકમ પણ લખો (મળેલી રકમ + કપાત)';
  return '';
}
function raSection(D) {
  if (!(D.showRa || D.gs || D.ra || D.rel))
    return '<div class="chipwrap"><button class="chip sm" data-act="mat-tog" data-v="showRa">+ RA બિલ / કપાત (gross, TDS, retention)</button></div>';
  return (
    '<div class="fld"><label>RA બિલ નં. · Gross બિલ રકમ ₹</label><div class="row"><input class="inp" id="r-ra" value="' +
    esc(D.ra || '') +
    '" placeholder="RA-3" style="max-width:110px"><input class="inp num grow" id="r-gs" inputmode="decimal" value="' +
    esc(D.gs || '') +
    '" placeholder="Gross"></div></div><div class="fld"><label>કપાત ₹ (client એ કાપ્યા)</label><div class="steel">' +
    DED.map(([k, l]) => '<label><span>' + l + '</span><input class="inp num" inputmode="decimal" data-ded="' + k + '" value="' + esc((D.dd || {})[k] || '') + '" placeholder="0"></label>').join('') +
    '</div></div><div class="matcalc" id="r-calc">' +
    raCalcHtml(D) +
    '</div><label class="tog"><span>આ entry Retention / SD પાછું મળ્યું તેની છે</span><input type="checkbox" id="r-rel"' +
    (D.rel ? ' checked' : '') +
    ' style="width:24px;height:24px"></label>'
  );
}
function raCalcHtml(D) {
  const r = raNet(D);
  if (!r) return '';
  let h = 'Gross ' + money(r.g) + ' − કપાત ' + money(r.k) + ' = <b>ચોખ્ખા ' + money(r.net) + '</b>';
  const a = evalAmt(D.a);
  if (a > 0 && Math.abs(a - r.net) >= 1) h += '<br><span class="exp">⚠ મળેલી રકમ ' + money(a) + ' — ફરક ' + money(r.net - a, true) + '</span>';
  else if (!(a > 0)) h += '<br><span class="mut">રકમ ખાલી રાખશો તો ચોખ્ખા ' + money(r.net) + ' નોંધાશે</span>';
  return h;
}
function readRaForm(ov) {
  const D = ov.D;
  const v = (id) => {
    const el = $('#' + id, ov);
    return el ? el.value : undefined;
  };
  if (v('r-ra') !== undefined) D.ra = v('r-ra').trim();
  if (v('r-gs') !== undefined) D.gs = v('r-gs');
  const ded = $$('[data-ded]', ov);
  if (ded.length) {
    D.dd = {};
    for (const el of ded) if (el.value.trim()) D.dd[el.dataset.ded] = el.value.trim();
  }
  const rel = $('#r-rel', ov);
  if (rel) D.rel = rel.checked;
}
function applyRa(D, r) {
  delete r.ra;
  delete r.gs;
  delete r.dd;
  delete r.rel;
  if (D.t !== 'inc') return;
  const n = raNet(D);
  if (D.ra) r.ra = String(D.ra).slice(0, 20);
  if (n) {
    r.gs = Math.round(n.g * 100) / 100;
    const dd = {};
    for (const [x] of DED) {
      const v = evalAmt((D.dd || {})[x]);
      if (v > 0) dd[x] = Math.round(v * 100) / 100;
    }
    if (Object.keys(dd).length) r.dd = dd;
  }
  if (D.rel) r.rel = true; // the Sheet keeps only a real true
}
function dedSum(r) {
  let k = 0;
  for (const [x] of DED) k += Number((r.dd || {})[x]) || 0;
  return k;
}
/** Financial year (April–March) of an ISO date, e.g. "2026-27". */
function fyOf(d) {
  const y = Number(d.slice(0, 4)),
    m = Number(d.slice(5, 7));
  const s = m >= 4 ? y : y - 1;
  return s + '-' + String((s + 1) % 100).padStart(2, '0');
}
/** Billing with clients: gross billed, deductions by kind, net received, retention / SD still due back. `sid` = only
 *  the RA bills of that site (a site's report: its retention and TDS are its own). */
function clientSummary(pid, fy, sid) {
  const o = { gross: 0, net: 0, n: 0, ded: {}, retDue: 0 };
  for (const [x] of DED) o.ded[x] = 0;
  for (const r of S.rec.values()) {
    if (r.x || r.t !== 'inc' || (pid && r.pt !== pid) || (fy && fyOf(r.d) !== fy) || (sid && r.s !== sid)) continue;
    o.n++;
    o.net += r.a || 0;
    o.gross += r.gs || (r.rel ? 0 : r.a || 0);
    for (const [x] of DED) o.ded[x] += Number((r.dd || {})[x]) || 0;
    if (r.rel) o.retDue -= r.a || 0;
  }
  o.retDue += o.ded.ret;
  // sums of paise amounts: rounded to paise, so two screens never differ by a rupee
  for (const k of ['gross', 'net', 'retDue']) o[k] = r2(o[k]);
  for (const [x] of DED) o.ded[x] = r2(o.ded[x]);
  return o;
}
function clientCard(pid) {
  const c = clientSummary(pid);
  if (!c.n) return '';
  const ded = DED.filter(([x]) => c.ded[x])
    .map(([x, l]) => l + ' ' + money(c.ded[x]))
    .join(' · ');
  return (
    '<div class="card"><div class="kpis"><div class="kpi"><div class="l">Gross બિલ</div><div class="v num">' +
    money(c.gross) +
    '</div></div><div class="kpi"><div class="l">ચોખ્ખા મળ્યા</div><div class="v num inc">' +
    money(c.net) +
    '</div></div>' +
    (Math.round(c.retDue) ? '<div class="kpi"><div class="l">Retention (RA કપાત) બાકી</div><div class="v num upad">' + money(c.retDue) + '</div></div>' : '') +
    (Math.round(partyBal(pid).depDue) ? '<div class="kpi"><div class="l">ડિપોઝિટ (EMD / SD) બાકી</div><div class="v num lout">' + money(partyBal(pid).depDue) + '</div></div>' : '') +
    '</div>' +
    (ded ? '<div class="small mut" style="margin-top:6px">કપાત: ' + ded + '</div>' : '') +
    '</div>'
  );
}
