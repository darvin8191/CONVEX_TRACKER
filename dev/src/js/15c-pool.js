/* ---------- supervisor cash ("મારો હિસાબ"), owner checks (✔), entry history ---------- */
const MODE_L = { cash: 'Cash', bank: 'Bank', upi: 'UPI' };
function balTxt(v) {
  return v < 0 ? 'owner પાસે લેણા ' + money(-v) : money(v);
}
function modeLine(bal, skipCash) {
  return Object.keys(MODE_L)
    .filter((m) => (!skipCash || m !== 'cash') && Math.round(bal[m] || 0))
    .map((m) => MODE_L[m] + ' ' + money(bal[m]))
    .join(' · ');
}
/** The card at the top of a supervisor's ખર્ચ tab: cash he should have, advances to confirm, a cash count. */
function myPoolCard() {
  const pid = myPool();
  if (!pid || !(can('exp') || can('upad'))) return '';
  const st = poolStatement(pid);
  const other = modeLine(st.bal, true);
  let h =
    '<div class="card poolcard"><div class="row"><h2 class="grow" style="margin:0">મારો હિસાબ · ' +
    esc(nameOf(pid) || 'site cash') +
    '</h2><button class="btn sm" data-act="pool-open" data-p="' +
    esc(pid) +
    '">વિગત ›</button></div><div class="kpis" style="margin-top:8px"><div class="kpi"><div class="l">હાથ પર રોકડ</div><div class="v num ' +
    (st.bal.cash < 0 ? 'exp' : 'inc') +
    '">' +
    balTxt(st.bal.cash) +
    '</div></div><div class="kpi"><div class="l">મળ્યા / ખર્ચ' +
    (st.from && Math.round(st.open.cash + st.open.bank + st.open.upi) ? ' (' + fmtD(st.from) + ' થી)' : '') +
    '</div><div class="v num" style="font-size:18px"><span class="inc">' +
    money(st.got) +
    '</span> / <span class="exp">' +
    money(st.spent) +
    '</span></div></div></div>' +
    (other ? '<div class="small mut" style="margin-top:6px">બીજે: ' + other + '</div>' : '');
  if (st.last)
    h +=
      '<div class="small" style="margin-top:6px">છેલ્લી ગણતરી ' +
      fmtD(st.last.d) +
      ': <b class="num">' +
      money(st.last.a) +
      '</b>' +
      (Math.round(Math.abs(st.lastDiff)) ? ' · ફરક <b class="num ' + (st.lastDiff < 0 ? 'exp' : 'inc') + '">' + money(st.lastDiff, true) + '</b>' : ' · <span class="inc">✔ મળે છે</span>') +
      '</div>';
  for (const x of st.unacked.slice(0, 3))
    h +=
      '<div class="warn row" style="margin-top:8px"><span class="grow">' +
      money(x.a) +
      ' advance (' +
      fmtD(x.d) +
      (x.n ? ' · ' + esc(x.n) : '') +
      ') મળ્યા?</span><button class="btn sm pri" data-act="pool-ack" data-id="' +
      esc(x.id) +
      '">✔ હા, મળ્યા</button></div>';
  h += '<div class="chipwrap" style="margin-top:8px"><button class="chip" data-act="cnt-new">🧮 રોકડ ગણી</button></div></div>';
  return h;
}
/** Full statement of one pool: opening, every movement with a running balance, counts, confirmations. */
function sheetPool(pid) {
  const st = poolStatement(pid);
  const owner = isOwner();
  const sv = owner ? (S.rec.get(pid) || {}).sv : '';
  let run = st.open.cash + st.open.bank + st.open.upi;
  const rows = st.moves
    .map((x) => {
      run += x.v;
      const r = x.r;
      const what =
        r.t === 'xfer'
          ? x.v > 0
            ? 'Advance મળ્યા' + (r.ak ? ' <span class="inc">✔</span>' : ' <span class="upad">⏳</span>')
            : 'પાછા આપ્યા'
          : esc(r.c ? catLabel(r.c) : TYPES[r.t].l);
      return (
        '<tr data-act="tx-edit" data-id="' +
        esc(r.id) +
        '"><td class="num">' +
        fmtD(r.d) +
        '</td><td>' +
        what +
        (r.n ? '<div class="small mut">' + esc(r.n) + '</div>' : '') +
        (x.m !== 'cash' ? ' <span class="tag ' + x.m + '">' + MODE_L[x.m] + '</span>' : '') +
        (owner && r.by && r.by !== myUid() && !r.vf ? ' <span class="tag upad">ચકાસો</span>' : '') +
        '</td><td class="r num ' +
        (x.v > 0 ? 'inc' : 'exp') +
        '">' +
        money(x.v, true) +
        '</td><td class="r num">' +
        money(run) +
        '</td></tr>'
      );
    })
    .reverse()
    .join('');
  const counts = st.counts
    .slice(0, 5)
    .map((c) => '<div class="small">🧮 ' + fmtD(c.d) + ': ' + money(c.a) + (c.n ? ' · ' + esc(c.n) : '') + '</div>')
    .join('');
  let unv = 0;
  if (owner && sv) for (const r of S.rec.values()) if (!r.x && r.by === sv && TYPES[r.t] && !r.vf) unv++;
  const open0 = st.open.cash + st.open.bank + st.open.upi;
  const body =
    '<div class="kpis">' +
    (Math.round(open0) ? '<div class="kpi"><div class="l">ગયું બેલેન્સ (' + fmtD(st.from) + ' પહેલાં)</div><div class="v num">' + money(open0) + '</div></div>' : '') +
    '<div class="kpi"><div class="l">મળ્યા</div><div class="v num inc">' +
    money(st.got) +
    '</div></div><div class="kpi"><div class="l">ખર્ચ / પાછા</div><div class="v num exp">' +
    money(st.spent) +
    '</div></div><div class="kpi"><div class="l">હાથ પર રોકડ</div><div class="v num ' +
    (st.bal.cash < 0 ? 'exp' : 'inc') +
    '">' +
    balTxt(st.bal.cash) +
    '</div></div></div>' +
    (modeLine(st.bal, true) ? '<div class="small mut">બીજે: ' + modeLine(st.bal, true) + '</div>' : '') +
    (st.last
      ? '<div class="note">છેલ્લી ગણતરી ' +
        fmtD(st.last.d) +
        ': ' +
        money(st.last.a) +
        ' · ગણતરી મુજબ ' +
        money(st.lastCalc) +
        ' · ફરક <b class="' +
        (st.lastDiff < 0 ? 'exp' : 'inc') +
        '">' +
        money(st.lastDiff, true) +
        '</b></div>'
      : '') +
    (st.unacked.length ? '<div class="warn">⏳ ' + st.unacked.length + ' advance નો સ્વીકાર બાકી' + (owner ? ' (supervisor ના phone પર "મળ્યા" દબાવે ત્યારે ✔ થશે)' : '') + '</div>' : '') +
    (counts ? '<div>' + counts + '</div>' : '') +
    (rows
      ? '<div class="scrollx"><table class="rep"><thead><tr><th>તારીખ</th><th>વિગત</th><th class="r">રકમ</th><th class="r">બેલેન્સ</th></tr></thead><tbody>' + rows + '</tbody></table></div>'
      : '<div class="note">હજી કોઈ લેવડ-દેવડ નથી.</div>') +
    (owner ? '<div class="note">એને રોકડા આપો ત્યારે + → Transfer (તમારું ખાતું → ' + esc(nameOf(pid)) + '). એ પાછા આપે ત્યારે ઊલટું Transfer.</div>' : '');
  openSheet(
    nameOf(pid) || 'હિસાબ',
    body,
    (owner
      ? '<button class="btn grow" data-act="pool-share" data-p="' +
        esc(pid) +
        '">Share (WhatsApp)</button>' +
        (unv ? '<button class="btn pri" data-act="pool-verify" data-p="' + esc(pid) + '">✔ ' + unv + ' ચકાસ્યા</button>' : '')
      : '<button class="btn pri grow" data-act="cnt-new">🧮 રોકડ ગણી</button>'),
    { a4: () => [['pool', 'હિસાબ', () => docPool(pid)]] },
  );
}
function poolShareText(pid) {
  const st = poolStatement(pid);
  const lines = [nameOf(pid) + ' — હિસાબ (' + fmtD(todayISO(), { year: true }) + ')', 'મળ્યા: ' + money(st.got), 'ખર્ચ / પાછા: ' + money(st.spent), 'હાથ પર રોકડ: ' + balTxt(st.bal.cash)];
  const other = modeLine(st.bal, true);
  if (other) lines.push('બીજે: ' + other);
  if (st.last) lines.push('છેલ્લી ગણતરી ' + fmtD(st.last.d) + ': ' + money(st.last.a) + ' (ફરક ' + money(st.lastDiff, true) + ')');
  if (st.unacked.length) lines.push('સ્વીકાર બાકી: ' + st.unacked.map((x) => money(x.a) + ' (' + fmtD(x.d) + ')').join(', '));
  return lines.join('\n');
}
function ackAdvance(id) {
  const r = S.rec.get(id);
  if (!r || r.t !== 'xfer' || r.ak) return;
  putLocal(Object.assign({}, r, { ak: nowMs() }), { silent: true }); // the Sheet stores only "received" on it, nothing else
  render();
  if (topSheet()) {
    closeSheet();
    sheetPool(r.p2);
  }
  toast(money(r.a) + ' મળ્યા ✔ — owner ને દેખાશે');
}
function sheetCount() {
  const pid = myPool() || (supervisorPools()[0] || payers()[0] || {}).id || '';
  const ps = isOwner() ? payers() : [];
  openSheet(
    'રોકડ ગણતરી',
    '<div class="fld"><label>હાથ પર ગણેલી રોકડ ₹ (નોટો ગણીને લખો)</label><input class="inp amt num" id="cn-a" inputmode="decimal" placeholder="0" autofocus></div>' +
      (ps.length
        ? '<div class="fld"><label>કોની રોકડ</label><div class="chipwrap" id="cn-p">' +
          ps.map((p) => '<button class="chip' + (p.id === pid ? ' on' : '') + '" data-cnp="' + esc(p.id) + '">' + esc(p.n) + '</button>').join('') +
          '</div></div>'
        : '') +
      '<div class="fld"><label>Note (optional)</label><input class="inp" id="cn-n" placeholder="દા.ત. શનિવાર હિસાબ"></div><div class="err" id="cn-err"></div>',
    '<button class="btn pri grow" data-act="cnt-save">Save</button>',
    {
      onMount(ov) {
        ov.pid = pid;
        ov.addEventListener('click', (e) => {
          const b = e.target.closest('[data-cnp]');
          if (!b) return;
          ov.pid = b.dataset.cnp;
          $$('[data-cnp]', ov).forEach((x) => x.classList.toggle('on', x === b));
        });
      },
    },
  );
}
function saveCount() {
  const ov = topSheet();
  const a = evalAmt($('#cn-a', ov).value);
  if (!(a >= 0)) return void ($('#cn-err', ov).textContent = 'રકમ લખો');
  const s = UI.site || (sites()[0] || {}).id || '';
  if (isMember() && isLockedDay(s, todayISO())) return void ($('#cn-err', ov).textContent = BLOCK_WHY.locked);
  const r = { id: newId('t'), t: 'cnt', s, d: todayISO(), a: Math.round(a * 100) / 100, p: ov.pid, m: 'cash', n: $('#cn-n', ov).value.trim() };
  putLocal(r, { silent: true });
  closeAllSheets();
  render();
  const st = poolStatement(r.p);
  toast('ગણતરી નોંધી: ' + money(a) + (Math.round(Math.abs(st.lastDiff)) ? ' · ફરક ' + money(st.lastDiff, true) : ' · ✔ મળે છે'));
}
/** Owner: mark entries as checked (a supervisor can no longer change them). */
function verifyIds(ids, on) {
  const done = [];
  for (const id of ids) {
    const r = S.rec.get(id);
    if (!r || !!r.vf === on) continue;
    const c = Object.assign({}, r);
    if (on) c.vf = nowMs();
    else delete c.vf;
    putLocal(c, { silent: true });
    done.push(id);
  }
  render();
  return done;
}
function needsCheck(r) {
  return !r.x && TYPES[r.t] && r.by && r.by !== myUid() && !r.vf;
}
/** Owner: every stored version of an entry, read from the Sheet's log. */
const HIST_L = {
  t: 'પ્રકાર',
  d: 'તારીખ',
  a: 'રકમ',
  s: 'Site',
  p: 'ખાતું',
  m: 'Mode',
  p2: 'ક્યાં',
  m2: 'ક્યાં mode',
  c: 'Category',
  pt: 'પાર્ટી',
  l: 'મજૂર',
  n: 'Note',
  q: 'જથ્થો',
  qu: 'Unit',
  q2: 'બીજો જથ્થો',
  qu2: 'Unit-2',
  it: 'માલ',
  veh: 'ગાડી',
  ch: 'ચલણ',
  roy: 'રોયલ્ટી',
  wg: 'Gross kg',
  wt: 'Tare kg',
  wn: 'Net kg',
  br: 'સળિયા',
  gr: 'Grade',
  ok: 'માલ બરાબર',
  rm: 'Remark',
  drv: 'ડ્રાઇવર',
  v: 'હાજરી',
  x: 'Delete',
  vf: 'ચકાસ્યું',
  ak: 'મળ્યા',
  lk: 'હિસાબ બંધ',
  rates: 'Bhav',
  st: 'Status',
};
function histVal(k, v) {
  if (v === undefined || v === null || v === '') return '—';
  if (k === 'a') return money(v);
  if (k === 'x' || k === 'vf' || k === 'ak') return v ? 'હા' : 'ના';
  if (k === 'ok') return v === 1 ? 'હા' : 'ના';
  if (['s', 'p', 'p2', 'pt', 'l'].includes(k)) return esc(nameOf(v) || v);
  if (k === 't') return esc((TYPES[v] || {}).l || v);
  if (k === 'c') return esc(catLabel(v));
  if (k === 'm' || k === 'm2') return esc((MODES.find((x) => x[0] === v) || [v, v])[1]);
  if (k === 'it') return esc(matLabel({ it: v }));
  if (k === 'br') return esc(Object.keys(v).map((d) => d + 'mm×' + v[d]).join(' '));
  if (k === 'rates') return esc((v || []).map((x) => x.f + ': ' + x.r).join(', '));
  return esc(typeof v === 'object' ? JSON.stringify(v) : String(v));
}
async function sheetHist(id) {
  const r = S.rec.get(id);
  if (!r) return;
  if (!Sync.cfg()) return toast('ઇતિહાસ Sheet માં છે — પહેલા Cloud જોડો');
  const ov = openSheet('ઇતિહાસ', '<div id="hi-b"><div class="note">Sheet માંથી લાવું છું…</div></div>', '');
  try {
    const j = await Sync.call('hist', { id, t: r.t }, 60000);
    let prev = null;
    const items = j.list.map((x) => {
      const ch = [];
      const keys = new Set(Object.keys(x.r).concat(prev ? Object.keys(prev) : []));
      for (const k of keys) {
        if (!HIST_L[k]) continue;
        const a = prev ? prev[k] : undefined,
          b = x.r[k];
        if (JSON.stringify(a) === JSON.stringify(b)) continue;
        ch.push('<div class="small"><b>' + HIST_L[k] + ':</b> ' + (prev ? histVal(k, a) + ' → ' : '') + histVal(k, b) + '</div>');
      }
      prev = x.r;
      const when = x.at ? new Date(x.at) : null;
      return (
        '<div class="hist"><div class="t1">' +
        (when ? fmtD(toISO(when)) + ' ' + String(when.getHours()).padStart(2, '0') + ':' + String(when.getMinutes()).padStart(2, '0') : '') +
        ' · ' +
        esc(x.by || '') +
        '</div>' +
        (ch.join('') || '<div class="small mut">ફેરફાર વગર ફરી મોકલ્યું</div>') +
        '</div>'
      );
    });
    $('#hi-b', ov).innerHTML = items.length ? items.reverse().join('') : '<div class="note">Sheet માં હજી આ entry પહોંચી નથી.</div>';
  } catch (e) {
    $('#hi-b', ov).innerHTML = '<div class="err">ઇતિહાસ મળ્યો નહીં: ' + esc(e.message) + ' (net જોઈએ)</div>';
  }
}
/** Owner report card: each supervisor's pool at a glance. */
function supervisorCard() {
  const ps = supervisorPools();
  if (!ps.length) return '';
  const rows = ps
    .map((p) => {
      const st = poolStatement(p.id);
      let unv = 0;
      if (p.sv) for (const r of S.rec.values()) if (r.by === p.sv && needsCheck(r)) unv++;
      const bits = [];
      if (st.unacked.length) bits.push('<span class="upad">⏳ ' + st.unacked.length + ' સ્વીકાર બાકી</span>');
      if (st.last) bits.push('ગણતરી ' + fmtD(st.last.d) + (Math.round(Math.abs(st.lastDiff)) ? ' <span class="' + (st.lastDiff < 0 ? 'exp' : 'inc') + '">ફરક ' + money(st.lastDiff, true) + '</span>' : ' ✔'));
      if (unv) bits.push('<span class="upad">' + unv + ' ચકાસવાની</span>');
      return (
        '<button class="it" data-act="pool-open" data-p="' +
        esc(p.id) +
        '"><div class="main"><div class="t1">' +
        esc(p.n) +
        '</div><div class="t2">' +
        (bits.join(' · ') || 'બધું બરાબર') +
        '</div></div><div class="amt num ' +
        (st.bal.cash < 0 ? 'exp' : '') +
        '">' +
        money(st.bal.cash) +
        '</div></button>'
      );
    })
    .join('');
  return '<div class="card"><h2>Supervisor ખાતાં — હાથ પર રોકડ</h2><div class="list">' + rows + '</div></div>';
}
