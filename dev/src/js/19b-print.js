/* ---------- A4: see it, print it, make a PDF ---------- */
// Every screen can be laid out on A4 sheets: the firm's logo top-left with its stem line on the left margin, the paper's
// title and the site on the logo's two baselines at the right margin (as on the letterhead), ruled tables from margin
// to margin, and "Page 1 of 3" at the foot. One margin (12 mm) on all four sides.
// Nothing here changes a figure: each paper is built from the same functions the screens use, and money is printed to
// the paisa (a column shows paise only when one of its amounts has them).
const A4 = { M: 12, TOP1: 31, TOPN: 26.5, FOOT: 19, GAP: 4 }; // mm: margin, where the body starts (first / later pages), room kept at the foot, space between blocks
const MM = 96 / 25.4; // CSS px per mm
// A browser sets every box and every line of letters on whole pixels (0.26 mm on paper), so a rule "at 12 mm" can stand
// 0.1 mm off and a baseline 0.3 mm. The sheet is therefore laid out eight times enlarged and shown at an eighth: the
// grid becomes 0.033 mm, and what is left of it is measured on the sheet and taken out (settleSheet).
const PG_CSS = `
.pg{position:relative;box-sizing:border-box;width:210mm;height:297mm;overflow:hidden;contain:strict;background:#fff;color:#0F1115;text-align:left}
.pg.l{width:297mm;height:210mm}
.pg .pgz{position:absolute;left:0;top:0;width:210mm;height:297mm;zoom:8;transform:scale(.125);transform-origin:0 0;font:400 9pt/1.4 Inter,'Noto Sans Gujarati',sans-serif;font-kerning:normal;-webkit-print-color-adjust:exact;print-color-adjust:exact;-webkit-font-smoothing:antialiased}
.pg.l .pgz{width:297mm;height:210mm}
.pg *{box-sizing:border-box}
.pg .plogo{position:absolute;top:0;left:0;width:340px;height:120px}
.pg .plogo svg{display:block;width:340px;height:120px}
.pg .pt1,.pg .pt2{position:absolute;right:12mm;white-space:nowrap;line-height:1}
.pg .pt1{top:calc(18.8889mm - .86377em);font-size:13pt;font-weight:600}
.pg .pt2{top:calc(23.8108mm - .86377em);font-size:9pt;color:#3A3D44}
.pg.nx .pt1{top:calc(16.8605mm - .86377em);font-size:9.5pt}
.pg.nx .pt2{top:calc(20.3332mm - .86377em);font-size:8pt}
.pg .pf{position:absolute;top:calc(285mm - .86377em);font-size:8pt;line-height:1;color:#5A5D64;white-space:nowrap}
.pg.l .pf{top:calc(198mm - .86377em)}
.pg .pf.fl{left:12mm}
.pg .pf.fc{left:0;right:0;text-align:center;letter-spacing:.2pt}
.pg .pf.fr{right:12mm;font-variant-numeric:normal}
.pg .pbody{position:absolute;left:12mm;right:12mm;top:31mm}
.pg.nx .pbody{top:26.5mm}
.pbody>*{margin:0}
.pbody>*+*{margin-top:4mm}
.pbody .ph{font-size:10.5pt;font-weight:600;line-height:1.3}
.pbody .ph small{font-size:8.5pt;font-weight:400;color:#5A5D64}
.pbody .pnote{font-size:8pt;line-height:1.45;color:#5A5D64}
.pbody table{width:100%;border-collapse:collapse;table-layout:fixed}
.pbody td,.pbody th{overflow-wrap:anywhere;word-break:normal}
table.pkv{border:.6pt solid #0F1115}
table.pkv td{border:.35pt solid #9AA3A6;padding:1.3mm 2mm 1.5mm;vertical-align:top}
table.pkv .l{display:block;font-size:7.5pt;line-height:1.3;color:#5A5D64}
table.pkv .v{display:block;font-size:11.5pt;line-height:1.3;font-weight:600;font-variant-numeric:tabular-nums}
table.pkv .s{display:block;margin-top:.5mm;font-size:7.5pt;line-height:1.3;color:#5A5D64;font-variant-numeric:tabular-nums}
table.pkv.info .v{font-size:9.5pt}
table.pt{border:.6pt solid #0F1115;font-size:8.5pt;line-height:1.38}
table.pt th,table.pt td{border:.35pt solid #9AA3A6;padding:1.05mm 1.5mm;vertical-align:top;text-align:left}
table.pt thead th{font-size:8pt;font-weight:600;color:#3A3D44;vertical-align:bottom;border-bottom:.75pt solid #0F1115}
table.pt .r{text-align:right;font-variant-numeric:tabular-nums}
table.pt td.r,table.pt td.nw{white-space:nowrap}
table.pt .c{text-align:center;font-variant-numeric:tabular-nums}
table.pt .s{display:block;font-size:7.5pt;line-height:1.35;font-weight:400;color:#5A5D64;white-space:normal}
table.pt .b{font-weight:600}
table.pt tr{font:inherit;color:inherit;margin:0} /* a line's class (sub) must not take the app's own style of that name */
table.pt tr.grp td{font-weight:600;background:#EFF2F2;border-top:.6pt solid #0F1115}
table.pt tr.tot td{font-weight:600;border-top:.75pt solid #0F1115}
table.pt tr.sub td{color:#3A3D44;background:#F7F9F9}
table.pt.mus{font-size:7.5pt;line-height:1.25}
table.pt.mus th,table.pt.mus td{padding:.85mm .2mm;text-align:center;font-variant-numeric:tabular-nums;white-space:nowrap;overflow:hidden}
table.pt.mus td.xs{font-size:6pt;letter-spacing:-.02em}
table.pt.mus td.x2{font-size:5pt;letter-spacing:-.03em}
table.pt.mus td.x3{font-size:4.2pt;letter-spacing:-.03em}
table.pt.mus thead th{font-size:7pt;vertical-align:middle}
table.pt.mus thead th small{display:block;font-size:6pt;font-weight:400;color:#767676}
table.pt.mus .nm{text-align:left;padding-left:1.2mm;padding-right:.8mm;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
table.pt.mus td.r,table.pt.mus th.r{text-align:right;padding-right:1mm}
table.pt.mus .sun{background:#EFF2F2}
table.pt .gs{font-weight:400;color:#5A5D64}
.psign{display:flex;gap:10mm;padding-top:13mm}
.psign div{flex:1;border-top:.5pt solid #0F1115;padding-top:1.2mm;font-size:8pt;color:#3A3D44;text-align:center}
`;
/* ----- numbers, to the paisa ----- */
function hasPaise(v) {
  return Math.round(Math.abs(Number(v) || 0) * 100) % 100 !== 0;
}
/** 1,24,250 or 1,24,250.50 (dec = 2); a minus sign in front of a negative amount. */
function pAmt(n, dec) {
  const v = r2(n);
  return (v < 0 ? '−' : '') + new Intl.NumberFormat('en-IN', { minimumFractionDigits: dec, maximumFractionDigits: dec }).format(Math.abs(v));
}
/** ₹1,24,250 — with paise only when there are some. `sign` puts a + before a positive amount. */
function pRs(n, sign) {
  const v = r2(n);
  return (v < 0 ? '−' : sign && v > 0 ? '+' : '') + '₹' + pAmt(Math.abs(v), hasPaise(v) ? 2 : 0);
}
/** What the lists show as marks and little pictures, in words, for paper. */
function pText(html) {
  return String(html || '')
    .replace(/🚚\s*/g, 'ગાડી ')
    .replace(/✍\s*/g, 'નોંધ: ')
    .replace(/🔒\s*/g, '')
    .replace(/[⚠⏳🧮]\s*/g, '');
}
function plain(el) {
  return el ? el.textContent.replace(/\s+/g, ' ').trim() : '';
}
/** The lines of an element that breaks them with <br>, as plain text. */
function brLines(el) {
  const out = [''];
  for (const n of el.childNodes) {
    if (n.nodeName === 'BR') out.push('');
    else out[out.length - 1] += n.textContent;
  }
  return out.map((t) => pText(t.replace(/\s+/g, ' ').trim())).filter(Boolean);
}
/* ----- blocks → HTML ----- */
/** A cell: text (escaped here), a number (formatted by its column), or { h: ready HTML, s: small second line, span, cls }. */
function cellHtml(c, col, dec) {
  if (c == null || c === '') return '';
  if (typeof c === 'number') return col && col.k === 'm' ? pAmt(c, dec) : num(c);
  if (typeof c === 'object') return (c.h != null ? c.h : esc(c.t == null ? '' : c.t)) + (c.s ? '<span class="s">' + (c.sh ? c.s : esc(c.s)) + '</span>' : '');
  return esc(c);
}
function tableHtml(b, from, to) {
  const cols = b.cols;
  const tw = cols.reduce((s, c) => s + c.w, 0);
  // a money column shows paise in every line as soon as one of its amounts has them, so the points stand under each other
  const dec = cols.map(() => 0);
  for (const r of b.rows) {
    let ci = 0;
    for (const c of r.c || r) {
      if (typeof c === 'number' && cols[ci] && cols[ci].k === 'm' && hasPaise(c)) dec[ci] = 2;
      ci += c && typeof c === 'object' && c.span ? c.span : 1;
    }
  }
  const rows = b.rows.slice(from == null ? 0 : from, to == null ? b.rows.length : to);
  let h = '<table class="pt' + (b.cls ? ' ' + b.cls : '') + '"><colgroup>' + cols.map((c) => '<col style="width:' + ((c.w / tw) * 100).toFixed(4) + '%">').join('') + '</colgroup><thead><tr>';
  h += cols.map((c) => '<th class="' + (c.a || '') + (c.cls ? ' ' + c.cls : '') + '">' + (c.h != null ? c.h : esc(c.l)) + '</th>').join('') + '</tr></thead><tbody>';
  for (const r of rows) {
    const cells = r.c || r;
    h += '<tr' + (r.cls ? ' class="' + r.cls + '"' : '') + '>';
    let ci = 0;
    for (const c of cells) {
      const col = cols[ci] || {};
      const span = c && typeof c === 'object' && c.span ? c.span : 1;
      const a = c && typeof c === 'object' && c.a != null ? c.a : span > 1 ? '' : col.a || '';
      h += '<td' + (span > 1 ? ' colspan="' + span + '"' : '') + ' class="' + a + (col.cls && span === 1 ? ' ' + col.cls : '') + (c && typeof c === 'object' && c.cls ? ' ' + c.cls : '') + '">' + cellHtml(c, col, dec[ci]) + '</td>';
      ci += span;
    }
    for (; ci < cols.length; ci++) h += '<td class="' + (cols[ci].cls || '') + '"></td>';
    h += '</tr>';
  }
  return h + '</tbody></table>';
}
/** Label over value, in a ruled row of cells (`n` across): the figures strip, and the "what is this paper" strip. */
function kvHtml(items, n, cls) {
  let h = '<table class="pkv' + (cls ? ' ' + cls : '') + '"><tbody>';
  for (let i = 0; i < items.length; i += n) {
    const row = items.slice(i, i + n);
    h += '<tr>';
    row.forEach((it, j) => {
      const last = j === row.length - 1 && row.length < n; // the last cell of a short row runs to the right margin
      h += '<td style="width:' + (100 / n).toFixed(4) + '%"' + (last ? ' colspan="' + (n - row.length + 1) + '"' : '') + '><span class="l">' + esc(it[0]) + '</span><span class="v">' + esc(it[1]) + '</span>' + (it[2] && it[2].length ? '<span class="s">' + it[2].map(esc).join('<br>') + '</span>' : '') + '</td>';
    });
    h += '</tr>';
  }
  return h + '</tbody></table>';
}
function blockHtml(b, land) {
  switch (b.k) {
    case 'info':
      return kvHtml(b.items, Math.min(b.items.length, land ? 6 : 4), 'info');
    case 'kv':
      return kvHtml(b.items, Math.min(b.items.length, b.n || (land ? 6 : 4)));
    case 'h':
      return '<div class="ph">' + esc(b.text) + (b.small ? ' <small>' + esc(b.small) + '</small>' : '') + '</div>';
    case 'note':
      return '<div class="pnote">' + esc(b.text) + '</div>';
    case 'sign':
      return '<div class="psign">' + b.labels.map((l) => '<div>' + esc(l) + '</div>').join('') + '</div>';
    case 'table':
      return tableHtml(b);
  }
  return '';
}
/* ----- pages ----- */
function logoSvg(small) {
  const sym = document.getElementById(small ? 'lg-small' : 'lg-full');
  const k = ((small ? 128 / MM : 48) * MM) / 838.7; // px per logo unit: 48 mm wide on the first sheet, 128 px (33.87 mm) after
  const tx = A4.M * MM - 9.74 * k, // the stem line (BUILD's B) on the left margin
    ty = A4.M * MM + 120.37 * k; // the top of the C on the top margin
  return (
    '<svg xmlns="http://www.w3.org/2000/svg" width="340" height="120" viewBox="0 0 340 120" role="img" aria-label="Convex Build"><g transform="translate(' +
    tx.toFixed(4) +
    ' ' +
    ty.toFixed(4) +
    ') scale(' +
    k.toFixed(7) +
    ')">' +
    (sym ? sym.innerHTML : '') +
    '</g></svg>'
  );
}
/** Cuts the paper into sheets: a block that does not fit goes to the next sheet; a table goes on line by line, with its
 *  head again on each sheet; a heading or a group line is never left alone at the foot. Heights are measured on the
 *  real thing, at full size. */
function paginate(doc) {
  const land = doc.orient === 'l';
  const H = land ? 210 : 297;
  const cap1 = (H - A4.TOP1 - A4.FOOT) * MM - 2,
    capN = (H - A4.TOPN - A4.FOOT) * MM - 2;
  const gap = A4.GAP * MM;
  const m = document.createElement('div');
  m.style.cssText = 'position:absolute;left:-10000px;top:0;visibility:hidden;pointer-events:none';
  m.innerHTML =
    '<section class="pg ' + (land ? 'l' : 'p') + '"><div class="pgz"><div class="pbody">' + doc.blocks.map((b) => blockHtml(b, land)).join('') + '</div><div id="prod" style="position:absolute;left:0;top:0;width:1mm;height:100mm"></div></div></section>';
  document.body.appendChild(m);
  const f = (100 * MM) / (m.querySelector('#prod').getBoundingClientRect().height || 100 * MM); // 1 on today's browsers
  const hOf = (el) => el.getBoundingClientRect().height * f;
  const els = Array.from(m.querySelector('.pbody').children);
  const meas = els.map((el, i) => {
    if (doc.blocks[i].k !== 'table') return { h: hOf(el) };
    return { head: hOf(el.tHead), rows: Array.from(el.tBodies[0].rows).map(hOf) };
  });
  m.remove();
  const pages = [[]];
  let used = 0;
  const cur = () => pages[pages.length - 1];
  const room = () => (pages.length === 1 ? cap1 : capN) - used - (cur().length ? gap : 0);
  const next = () => {
    pages.push([]);
    used = 0;
  };
  const put = (html, h) => {
    used += (cur().length ? gap : 0) + h;
    cur().push(html);
  };
  doc.blocks.forEach((b, i) => {
    const ms = meas[i];
    if (b.k !== 'table') {
      let need = ms.h;
      const nx = meas[i + 1];
      if (b.k === 'h' && nx) need += gap + (nx.rows ? nx.head + (nx.rows[0] || 0) + (nx.rows[1] || 0) : Math.min(nx.h, capN / 2));
      if (need > room() && cur().length) next();
      put(blockHtml(b, land), ms.h);
      return;
    }
    const n = b.rows.length;
    if (!n) return put(tableHtml(b, 0, 0), ms.head);
    // what closes the paper after this table (only when nothing but a note and signatures follow)
    let tail = 0;
    for (let j = i + 1; j < doc.blocks.length; j++) {
      if (doc.blocks[j].k === 'table' || doc.blocks[j].k === 'h') {
        tail = 0;
        break;
      }
      tail += gap + meas[j].h;
    }
    let from = 0;
    while (from < n) {
      const avail = room() - ms.head;
      let to = from,
        sum = 0;
      while (to < n && sum + ms.rows[to] <= avail) sum += ms.rows[to++];
      while (to < n && to > from && b.rows[to - 1].cls === 'grp') sum -= ms.rows[--to]; // a group line goes with its first entry
      if (to === n && tail > 0 && sum + tail > avail && to - from > 4) {
        // the table ends here but its closing note / signatures would stand alone on the next sheet: the last three
        // lines go over with them
        for (let k = 0; k < 3; k++) sum -= ms.rows[--to];
        while (to > from + 1 && b.rows[to - 1].cls === 'grp') sum -= ms.rows[--to];
      }
      if (to === from || (to - from < 2 && to < n)) {
        if (cur().length) {
          next();
          continue;
        }
        if (to === from) sum = ms.rows[to++]; // a line taller than a sheet: it has to go somewhere
      }
      put(tableHtml(b, from, to), ms.head + sum);
      from = to;
      if (from < n) next();
    }
  });
  return pages.filter((p, i) => p.length || i === 0);
}
/** One sheet. `data-b` on a line = where its baseline has to stand, in mm from the top of the sheet: the title on
 *  CONVEX's baseline and the line under it on BUILD's, the foot line on the bottom margin. */
function pageHtml(doc, body, i, n, stamp) {
  const land = doc.orient === 'l';
  const k = (i ? 128 / MM : 48) / 838.7; // mm per logo unit
  const b1 = (A4.M + 120.37 * k).toFixed(4),
    b2 = (A4.M + 206.37 * k).toFixed(4),
    bf = (land ? 210 : 297) - A4.M;
  return (
    '<section class="pg ' +
    (land ? 'l' : 'p') +
    (i ? ' nx' : '') +
    '" data-n="' +
    (i + 1) +
    '"><div class="pgz"><div class="plogo">' +
    logoSvg(i > 0) +
    '</div><div class="pt1" data-b="' +
    b1 +
    '">' +
    esc(doc.title) +
    '</div><div class="pt2" data-b="' +
    b2 +
    '">' +
    esc(doc.sub || '') +
    '</div><div class="pbody">' +
    body.join('') +
    '</div><div class="pf fl" data-b="' +
    bf +
    '">Printed ' +
    esc(stamp) +
    '</div><div class="pf fc" data-b="' +
    bf +
    '">' +
    esc(BRAND_ADDR) +
    '</div><div class="pf fr" data-b="' +
    bf +
    '">Page ' +
    (i + 1) +
    ' of ' +
    n +
    '</div></div></section>'
  );
}
const BRAND_ADDR = '72, Ugrapark, Near Shambhupark, Unjha – 384170, Gujarat';

/* ===================== the papers ===================== */
function siteLine(sid) {
  const s = sid ? siteOf(sid) : null;
  return s ? s.n : 'બધી sites';
}
function fmtDY(iso) {
  return fmtD(iso, { year: true });
}
/** The entries the ખર્ચ tab is showing now: the same range, tab, second tab and search. Oldest first, for paper. */
function kharchSel() {
  UI.f.type = '';
  const mem = isMember();
  const all = txRows();
  const mt = mem ? memberTypes() : null;
  const tabs = KTABS.filter(([, , ts]) => !ts || !mem || ts.some((t) => mt.includes(t) || (t === 'xfer' && myPool())));
  const tdef = tabs.find((t) => t[0] === UI.kt) || tabs[0];
  const inTab = tdef[2] ? all.filter((r) => tdef[2].includes(r.t)) : all;
  const rows = UI.kc ? inTab.filter((r) => kharchSub(tdef[0], r)[0] === UI.kc) : inTab;
  const sub = UI.kc && rows[0] ? kharchSub(tdef[0], rows[0])[1] : '';
  return { rows: rows.slice().reverse(), tab: tdef[1], sub }; // the screen's own order, turned round
}
/** One entry as the lists show it, in parts: [type cell, details cell, account cell, amount text]. */
function txCells(r, chMap) {
  const T = TYPES[r.t];
  const mem = isMember();
  const inPool = mem && r.t === 'xfer' && r.p2 === myPool();
  const tl = inPool ? 'Advance મળ્યા' : mem && MEMBER_TL[r.t] ? MEMBER_TL[r.t] : T.l;
  const mat = r.t === 'bill' && isMatRec(r);
  const head = mat && r.it ? matLabel(r) : r.c && T.cat ? catLabel(r.c) : tl;
  const who = r.g && nameOf(r.g) ? 'ગેંગ: ' + nameOf(r.g) : r.l ? nameOf(r.l) : r.pt ? nameOf(r.pt) : '';
  const bits = [];
  if (mat) bits.push(...matBits(r));
  if (isBillIn(r)) bits.push(...billInBits(r));
  if (r.t === 'inc' && (r.gs || r.ra)) bits.push((r.ra ? esc(r.ra) + ' · ' : '') + (r.gs ? 'Gross ' + pRs(r.gs) + ' − કપાત ' + pRs(dedSum(r)) : ''));
  if (r.rel) bits.push('Retention / SD પાછું');
  if (T.dk) bits.push(esc((DEP_KINDS.find((x) => x[0] === (r.c || 'oth')) || ['', ''])[1]));
  if (r.n) bits.push(esc(r.n));
  if (r.t === 'mapa') bits.push('<b>' + num(r.q) + ' ' + esc(r.qu || '') + ' × ₹' + num(r.rt) + '</b>');
  else if (r.q && !mat) bits.push('<b>' + num(r.q) + ' ' + esc(r.qu || '') + '</b>');
  if (who) bits.push(esc(who));
  if (isOwner() && r.by && r.by !== myUid() && userName(r.by)) bits.push('નોંધ: ' + esc(userName(r.by)));
  if (!UI.site && r.s) bits.push(esc(siteOf(r.s) ? siteOf(r.s).code || siteOf(r.s).n : ''));
  const marks = [];
  if (r.vf) marks.push('✓ ચકાસ્યું');
  else if (isOwner() && needsCheck(r)) marks.push('ચકાસવાની બાકી');
  if (r.t === 'xfer' && (inPool || (isOwner() && r.ak))) marks.push(r.ak ? 'મળ્યા ✓' : 'સ્વીકાર બાકી');
  if (r.t === 'mapa' && !earnCounts(r)) marks.push('ફક્ત સરખામણી');
  if (r.rj) marks.push('cloud માં ગઈ નથી');
  const flags = mat ? matFlags(r, chMap).map((f) => f[1]) : [];
  if (isBillIn(r) && billDiffText(r)) flags.push('જથ્થામાં ફરક (બિલ − site): ' + billDiffText(r));
  const acc =
    r.t === 'xfer'
      ? (nameOf(r.p) || 'Owner') + ' · ' + (MODE_L[r.m] || 'Cash') + ' → ' + (nameOf(r.p2) || 'Owner') + ' · ' + (MODE_L[r.m2] || 'Cash')
      : T.cash
        ? (nameOf(r.p) ? nameOf(r.p) + ' · ' : '') + (MODES.find((m) => m[0] === r.m) || ['', 'Cash'])[1]
        : r.t === 'mapa'
          ? 'ઠેકાની કમાણી (ઉધાર)'
          : mat && !r.a
            ? billOf(r)
              ? 'બિલ ' + (billOf(r).bn || '') + ' માં'
              : 'રકમ નાખવાની બાકી'
            : isBillIn(r)
              ? 'સપ્લાયર બિલ (ઉધાર)'
              : 'ઉધાર';
  return [
    { t: head, s: [head !== tl ? tl : ''].concat(marks).filter(Boolean).join(' · '), cls: 'b' },
    { h: pText(bits.filter(Boolean).join(' · ')), s: flags.join(' · ') },
    acc,
  ];
}
/** The amount of an entry as the lists write it (+ in, − out, plain for a bill or a transfer), exact. */
function txAmtText(r, dec) {
  const T = TYPES[r.t];
  if (r.t === 'xfer') return pAmt(r.a, dec);
  if (r.t === 'bill' || r.t === 'mapa') return r.a ? pAmt(r.a, dec) : billOf(r) ? 'બિલમાં' : 'રકમ બાકી';
  if (r.t === 'cnt') return 'ગણી ' + pAmt(r.a, dec);
  return (T.sign > 0 ? '+' : T.sign < 0 ? '−' : '') + pAmt(Math.abs(r.a || 0), dec);
}
function docKharch() {
  const mem = isMember();
  const sel = kharchSel();
  const rows = sel.rows;
  const chMap = challanCounts();
  // the same sums as the tiles of the ખર્ચ tab
  let inc = 0,
    out = 0,
    lIn = 0,
    lOut = 0,
    dOut = 0,
    dIn = 0;
  const dayTot = new Map();
  for (const r of rows) {
    const T = TYPES[r.t];
    const t = dayTot.get(r.d) || { i: 0, o: 0 };
    dayTot.set(r.d, t);
    if (mem && memberBlock(r) === 'not_yours') continue;
    if (r.t === 'inc') {
      inc += r.a;
      t.i = r2(t.i + r.a);
    } else if (r.t === 'lin' || r.t === 'lrec') lIn += r.a;
    else if (r.t === 'lrep' || r.t === 'lout') lOut += r.a;
    else if (r.t === 'dep') dOut += r.a;
    else if (r.t === 'depr') dIn += r.a;
    else if (T.sign < 0) {
      out += r.a;
      t.o = r2(t.o + r.a);
    }
  }
  inc = r2(inc);
  out = r2(out);
  const kv = mem
    ? [
        ['મારી entry નો ખર્ચ', pRs(out)],
        ['માલ ની entry', String(rows.filter((r) => r.t === 'bill').length)],
      ]
    : [
        ['આવક', pRs(inc)],
        ['ખર્ચ / ચૂકવણી', pRs(out)],
        ['Net', pRs(inc - out, true)],
      ];
  if (!mem && (lIn || lOut)) kv.push(['ઉછીના આવ્યા / ગયા', pRs(lIn) + ' / ' + pRs(lOut)]);
  if (!mem && (dOut || dIn)) kv.push(['ડિપોઝિટ આપી / પાછી મળી', pRs(dOut) + ' / ' + pRs(dIn)]);
  const dec = rows.some((r) => hasPaise(r.a)) ? 2 : 0;
  const body = [];
  let last = '';
  for (const r of rows) {
    if (r.d !== last) {
      last = r.d;
      const t = dayTot.get(r.d);
      body.push({ cls: 'grp', c: [{ t: fmtD(r.d, { day: true, year: true }), span: 3 }, { t: [t.i ? '+' + pAmt(t.i, dec) : '', t.o ? '−' + pAmt(t.o, dec) : ''].filter(Boolean).join('   '), a: 'r' }] });
    }
    body.push({ c: txCells(r, chMap).concat([{ t: txAmtText(r, dec), a: 'r' }]) });
  }
  const [from, to] = txRange();
  const period = UI.f.range === 'all' ? (rows.length ? fmtDY(rows[0].d) + ' – ' + fmtDY(rows[rows.length - 1].d) : 'બધું') : UI.f.range === 'month' ? fmtYM(UI.rym) : from === to ? fmtDY(from) : fmtDY(from) + ' – ' + fmtDY(to);
  const info = [
    ['Site', siteLine(UI.site)],
    ['સમયગાળો', period],
    ['પ્રકાર', sel.tab + (sel.sub ? ' · ' + sel.sub : '')],
    ['Entries', String(rows.length)],
  ];
  if ((UI.f.q || '').trim()) info.push(['શોધ', UI.f.q.trim()]);
  if (UI.f.unv) info.push(['Filter', 'ચકાસવાની બાકી']);
  return {
    id: 'kharch',
    title: 'ખર્ચ યાદી',
    sub: siteLine(UI.site) + ' · ' + period,
    file: 'Kharch_' + period,
    blocks: [
      { k: 'info', items: info },
      { k: 'kv', items: kv, o: 'kv' },
      rows.length
        ? { k: 'table', cols: [{ l: 'પ્રકાર', w: 36 }, { l: 'વિગત', w: 82 }, { l: 'ખાતું / રીત', w: 36 }, { l: 'રકમ ₹', w: 32, a: 'r' }], rows: body }
        : { k: 'note', text: 'આ સમયગાળામાં કોઈ entry નથી.' },
      { k: 'note', o: 'note', text: '+ = આવ્યા, − = ગયા. ઉધાર બિલ, માપ બિલ, Transfer અને રોકડ ગણતરી માં નિશાની નથી: એ આવક કે ખર્ચમાં ગણાતા નથી. દિવસની લાઇનમાં એ દિવસની આવક (+) અને ખર્ચ (−).' },
    ],
  };
}
/** A party's account, oldest first, with the balance after each line (the same sums as the ledger on the screen). */
function docLedger(pid) {
  const p = S.rec.get(pid);
  if (!p) return null;
  const rows = [];
  for (const r of S.rec.values()) if (!r.x && r.pt === pid && TYPES[r.t]) rows.push(r);
  rows.sort((a, b) => (a.d < b.d ? -1 : a.d > b.d ? 1 : a.u - b.u));
  const b = partyBal(pid);
  const st = partyBalText(p);
  const client = p.k === 'client';
  const dec = rows.some((r) => hasPaise(r.a)) ? 2 : 0;
  let bal = 0;
  const body = rows.map((r) => {
    let eff = 0; // + = we owe more
    if (r.t === 'bill' || r.t === 'lin') eff = r.a;
    else if (r.t === 'pay' || r.t === 'lrep') eff = -r.a;
    else if (r.t === 'lout' || r.t === 'dep') eff = -r.a;
    else if (r.t === 'lrec' || r.t === 'depr') eff = r.a;
    bal = r2(bal + eff);
    const det = [
      r.ra ? esc(r.ra) : '',
      r.gs ? 'Gross ' + pRs(r.gs) + ' − કપાત ' + pRs(dedSum(r)) : '',
      r.rel ? 'Retention / SD પાછું' : '',
      isMatRec(r) ? matBits(r).join(' · ') + (billOf(r) ? ' · <b>બિલ ' + esc(billOf(r).bn || '') + ' માં</b>' : '') : '',
      isBillIn(r) ? billInBits(r).join(' · ') : '',
      esc(r.n || ''),
      r.s && !UI.site ? esc(nameOf(r.s)) : '',
      TYPES[r.t].cash ? esc(nameOf(r.p)) + ' ' + (MODE_L[r.m] || r.m || '') : '',
    ]
      .filter((x) => x && x.trim())
      .join(' · ');
    const c = [fmtDY(r.d), { t: r.t === 'exp' && r.c === 'int' ? 'વ્યાજ ચૂકવ્યું' : TYPES[r.t].l, cls: 'b' }, { h: pText(det) }, { t: isMatRec(r) && !r.a ? (billOf(r) ? 'બિલમાં' : 'રકમ બાકી') : pAmt(r.a, dec), a: 'r' }];
    if (!client) c.push({ t: (bal > 0 ? 'આપવાના ' : bal < 0 ? 'લેવાના ' : '') + pAmt(Math.abs(bal), dec), a: 'r' });
    return { c };
  });
  let kv;
  if (p.k === 'lender')
    kv = [
      ['ઉછીના લીધા', pRs(b.lin)],
      ['પાછા આપ્યા', pRs(b.lrep)],
      ['ઉછીના આપ્યા', pRs(b.lout)],
      ['પાછા મળ્યા', pRs(b.lrec)],
    ];
  else if (client) {
    const c = clientSummary(pid);
    kv = [
      ['Gross બિલ', pRs(c.gross)],
      ['ચોખ્ખા મળ્યા', pRs(c.net)],
    ];
    for (const [x, l] of DED) if (c.ded[x]) kv.push(['કપાત: ' + l, pRs(c.ded[x])]);
    if (Math.round(c.retDue)) kv.push(['Retention (RA કપાત) બાકી', pRs(c.retDue)]);
    if (Math.round(b.depDue)) kv.push(['ડિપોઝિટ (EMD / SD) બાકી', pRs(b.depDue)]);
  } else {
    kv = [
      ['ઉધાર બિલ', pRs(b.bill)],
      ['ચૂકવ્યા', pRs(b.pay)],
      ['રોકડ ખરીદી', pRs(b.exp)],
      [b.owe < 0 ? 'વધારે ચૂકવ્યા' : 'આપવાના બાકી', pRs(Math.abs(b.owe))],
    ];
    if (Math.round(b.depDue)) kv.push(['ડિપોઝિટ પાછી લેવાની', pRs(b.depDue)]);
  }
  const blocks = [
    {
      k: 'info',
      items: [
        ['પાર્ટી', p.n],
        ['પ્રકાર', (PKINDS.find((k) => k[0] === p.k) || ['', ''])[1]],
        ['Phone', p.ph || '—'],
        ['હિસાબ', st.t],
      ],
    },
    { k: 'kv', items: kv, o: 'kv' },
  ];
  const gs = gangsAll().filter((g) => g.pt === pid);
  if (gs.length) {
    blocks.push({ k: 'h', o: 'lgang', text: 'એની ગેંગ — મજૂરીનો હિસાબ', small: '(ઉપરનું બાકી ફક્ત માલ / બિલ નું છે)' });
    blocks.push({
      k: 'table',
      o: 'lgang',
      cols: [{ l: 'ગેંગ', w: 62 }, { l: 'Site', w: 46 }, { l: 'કમાણી ₹', w: 26, a: 'r', k: 'm' }, { l: 'ચૂકવ્યા ₹', w: 26, a: 'r', k: 'm' }, { l: 'બાકી ₹', w: 26, a: 'r', k: 'm' }],
      rows: gs.map((g) => {
        const s = gangStats(g.id);
        return [g.n, nameOf(g.s), s.earned, s.paid, s.baki];
      }),
    });
  }
  if (rows.length) {
    blocks.push({ k: 'h', o: 'ent', text: 'ખાતું', small: fmtDY(rows[0].d) + ' – ' + fmtDY(rows[rows.length - 1].d) + ' · ' + rows.length + ' entries' });
    blocks.push({
      k: 'table',
      o: 'ent',
      cols: client
        ? [{ l: 'તારીખ', w: 23, cls: 'nw' }, { l: 'પ્રકાર', w: 38 }, { l: 'વિગત', w: 92 }, { l: 'રકમ ₹', w: 34, a: 'r' }]
        : [{ l: 'તારીખ', w: 23, cls: 'nw' }, { l: 'પ્રકાર', w: 32 }, { l: 'વિગત', w: 66 }, { l: 'રકમ ₹', w: 28, a: 'r' }, { l: 'પછી બાકી ₹', w: 38, a: 'r' }],
      rows: body,
    });
  } else blocks.push({ k: 'note', text: 'હજી કોઈ entry નથી.' });
  return { id: 'ledger', title: 'પાર્ટી ખાતું', sub: p.n, file: 'Ledger_' + p.n, blocks, optl: { ent: 'દરેક entry', lgang: 'એની ગેંગ — મજૂરી' } };
}
function docParties() {
  const q = (UI.f.pq || '').toLowerCase();
  const mem = isMember(); // a user with "ઉછીના": his own lenders only, as on his screen
  const ps = parties().filter((p) => (!mem || p.k === 'lender') && (!q || p.n.toLowerCase().includes(q)) && (!UI.pk || p.k === UI.pk));
  let owe = 0;
  for (const p of ps) {
    const b = partyBal(p.id);
    if (p.k !== 'lender' && p.k !== 'client') owe += Math.max(0, b.owe);
  }
  const ls = loansSummary();
  const kind = (k) => (PKINDS.find((x) => x[0] === k) || ['', '?'])[1];
  return {
    id: 'parties',
    title: 'પાર્ટી યાદી',
    sub: UI.pk ? kind(UI.pk) : 'બધી પાર્ટી',
    file: 'Parties',
    blocks: [
      { k: 'kv', o: 'kv', items: (mem ? [] : [['પાર્ટીને આપવાના બાકી', pRs(owe)]]).concat(can('loan') ? [['ઉછીના આપવાના', pRs(ls.weOwe)], ['ઉછીના લેવાના', pRs(ls.theyOwe)]] : [], [['પાર્ટી', String(ps.length)]]) },
      ps.length
        ? {
            k: 'table',
            cols: [{ l: '#', w: 10, a: 'c' }, { l: 'પાર્ટી', w: 70 }, { l: 'પ્રકાર', w: 46 }, { l: 'હિસાબ', w: 60, a: 'r' }],
            rows: ps.map((p, i) => [String(i + 1), { t: p.n, s: p.ph || '', cls: 'b' }, kind(p.k), { t: partyBalText(p).t, a: 'r' }]),
          }
        : { k: 'note', text: 'કોઈ પાર્ટી નથી.' },
    ],
  };
}
/** "બિલ / ચૂકવણી": what is to be paid to each supplier, and the material that came without its bill — as on the screen. */
function docDue() {
  const st = supplierStatus();
  const owe = st.filter((x) => x.owe > 0).sort((a, b) => b.owe - a.owe);
  const wait = st.filter((x) => x.trips.length).sort((a, b) => byDayU(a.trips[0], b.trips[0]));
  const tot = r2(owe.reduce((s, x) => s + x.owe, 0));
  const nt = wait.reduce((s, x) => s + x.trips.length, 0);
  const plain = (h) => String(h).replace(/<[^>]+>/g, '');
  const blocks = [{ k: 'kv', o: 'kv', items: [['બિલ / ઉધાર — ચૂકવવાના બાકી', pRs(tot)], ['માલ આવ્યો — બિલ બાકી', nt + ' ફેરા']] }];
  blocks.push({ k: 'h', o: 'owe', text: 'બિલ આવ્યું — ચૂકવણી બાકી', small: owe.length ? owe.length + ' પાર્ટી' : '' });
  blocks.push(
    owe.length
      ? {
          k: 'table',
          o: 'owe',
          cols: [{ l: '#', w: 9, a: 'c' }, { l: 'પાર્ટી', w: 62 }, { l: 'ઉધાર ₹', w: 30, a: 'r' }, { l: 'ચૂકવ્યા ₹', w: 30, a: 'r' }, { l: 'બાકી ₹', w: 30, a: 'r' }, { l: 'છેલ્લું બિલ', w: 25 }],
          rows: owe.map((x, i) => [
            String(i + 1),
            { t: x.p.n, cls: 'b' },
            { t: pAmt(x.bill), a: 'r' },
            { t: pAmt(x.pay), a: 'r' },
            { t: pAmt(x.owe), a: 'r', cls: 'b' },
            x.last ? { t: fmtDY(x.last.d), s: isBillIn(x.last) && x.last.bn ? 'બિલ ' + x.last.bn : '' } : '',
          ]),
        }
      : { k: 'note', o: 'owe', text: 'કોઈ ચૂકવણી બાકી નથી.' },
  );
  blocks.push({ k: 'h', o: 'wait', text: 'માલ આવ્યો — બિલ બાકી', small: wait.length ? nt + ' ફેરા' : '' });
  blocks.push(
    wait.length
      ? {
          k: 'table',
          o: 'wait',
          cols: [{ l: '#', w: 9, a: 'c' }, { l: 'પાર્ટી', w: 52 }, { l: 'ફેરા', w: 14, a: 'r' }, { l: 'જથ્થો', w: 56 }, { l: 'તારીખ', w: 55 }],
          rows: wait.map((x, i) => [
            String(i + 1),
            { t: x.p ? x.p.n : '(પાર્ટી વગર)', cls: 'b' },
            { t: String(x.trips.length), a: 'r' },
            plain(qtyLine(x.trips)) || '—',
            { t: tripSpan(x.trips), s: [...new Set(x.trips.map((r) => (r.s ? nameOf(r.s) : 'site વગર')))].join(', ') },
          ]),
        }
      : { k: 'note', o: 'wait', text: 'બિલ વગરનો કોઈ માલ નથી.' },
  );
  return { id: 'due', title: 'બિલ / ચૂકવણી', sub: 'સપ્લાયર અને મુકાદમ', file: 'Bills_due', blocks, optl: { owe: 'બિલ આવ્યું — ચૂકવણી બાકી', wait: 'માલ આવ્યો — બિલ બાકી' } };
}
/** A day's attendance of the site (or of the open gang): every name with A / ½ / P, OT, hajri, and the day's wage. */
function docHajriDay() {
  const site = curSite();
  if (!site) return null;
  const d = UI.date,
    h = hpd();
  const cats = hajriCats(site);
  const hv = (v) => (HAJRI_V.find((x) => x[0] === v) || [0, num(v)])[1];
  // the parts of the day: each gang (in the order of the tabs), then those in no gang; which of them is chosen in the
  // A4 view (by default the gang or tab that is open, else all)
  const parts = [];
  for (const cat of cats) {
    if (cat.k === LOOSE) parts.push({ id: LOOSE, n: 'ગેંગ વગરના', loose: cat.loose });
    else for (const g of cat.gs) parts.push({ id: g.id, n: g.n, g, cat });
  }
  const ids = parts.map((p) => p.id);
  const open = UI.hw === LOOSE ? LOOSE : UI.hw && UI.hg ? UI.hg : '';
  const pick = a4Set('day', 'gangs', ids, open && ids.includes(open) ? [open] : ids);
  const chosen = parts.filter((p) => pick.includes(p.id));
  const all = chosen.length === parts.length;
  const o = a4o('day', { money: true, absent: true, signcol: true });
  const rates = seeRates() && o.money;
  const cols = [{ l: '#', w: 9, a: 'c' }, { l: 'નામ', w: 61 + (rates ? 0 : 48) + (o.signcol ? 0 : 14) }, { l: 'હાજરી', w: 17, a: 'c' }, { l: 'OT કલાક', w: 17, a: 'c' }, { l: 'કુલ હાજરી', w: 20, a: 'r' }];
  if (rates) cols.push({ l: 'ભાવ ₹', w: 22, a: 'r', k: 'm' }, { l: 'મજૂરી ₹', w: 26, a: 'r', k: 'm' });
  if (o.signcol) cols.push({ l: 'સહી / નોંધ', w: rates ? 14 : 36 - 22 });
  const body = [];
  const ways = new Map(); // the ways OT was counted on this paper, told at its foot
  const otCell = (x) => {
    if (!x) return '';
    ways.set(otWayL(x.w), x.w);
    return x.w.x === 1 ? num(x.h) : { t: num(x.h), s: otWayL(x.w) };
  };
  const tail = () => (o.signcol ? [''] : []);
  const grp = (label, hajri, wage, note) => body.push({ cls: 'grp', c: [{ t: label, s: note || '', span: 4 }, { t: num(hajri), a: 'r' }].concat(rates ? ['', wage == null ? '' : wage] : [], tail()) });
  const labLines = (list) => {
    let i = 0;
    for (const l of list) {
      const a = attOn(l.id, d);
      const here = a && a.s === site.id;
      if (!o.absent && !(here && attHajri(a) > 0)) continue; // only those who worked here that day
      const c = [String(++i), { t: l.n, s: a && !here ? 'બીજી site પર' : '' }, !a ? 'A' : !here ? '—' : l.k === 'G' ? num(a.v || 0) : hv(a.v), here ? otCell(otOf(a)) : '', here ? { t: num(attHajri(a)), a: 'r' } : ''];
      if (rates) c.push(rateOn(l, d) || '', here ? attEarn(a) : '');
      body.push({ c: c.concat(tail()) });
    }
  };
  let sH = 0,
    sE = 0; // the day of the parts chosen
  for (const p of chosen) {
    if (p.id === LOOSE) {
      let th = 0,
        te = 0;
      for (const l of p.loose) {
        const a = attOn(l.id, d);
        if (a && a.s === site.id) {
          th += attHajri(a);
          te += attEarn(a);
        }
      }
      grp('ગેંગ વગરના મજૂર', Math.round(th * 1000) / 1000, r2(te));
      labLines(p.loose);
      sH += th;
      sE += te;
      continue;
    }
    const g = p.g;
    const t = gangToday(g, d);
    const byMapa = gangBasisOn(g, d) === 'mapa';
    grp(g.n + ' — ' + p.cat.l + (g.pt && nameOf(g.pt) ? ' · ઠેકેદાર ' + nameOf(g.pt) : ''), t.h, t.e, byMapa ? 'આ દિવસે હિસાબ માપ પ્રમાણે — હાજરીની રકમ ફક્ત સરખામણી માટે, કુલ મજૂરીમાં ગણી નથી' : '');
    sH += t.h;
    sE += t.ec;
    if (g.md === 'count') {
      const a = gangAttOn(g.id, d);
      const cnt = (a && a.c) || {};
      let i = 0;
      for (const sk of gangSkills(g)) {
        const n = Number(cnt[sk.k]) || 0,
          ot = otOf(a, sk.k),
          hj = n + (ot ? ot.hj : 0);
        if (!o.absent && !(hj > 0)) continue;
        const c = [String(++i), sk.l, num(n), otCell(ot), { t: num(Math.round(hj * 1e6) / 1e6), a: 'r' }];
        if (rates) c.push(skillRateOn(g, sk.k, d) || '', r2(hj * skillRateOn(g, sk.k, d)));
        body.push({ c: c.concat(tail()) });
      }
    } else labLines(gangMembers(g.id).filter((l) => l.act !== false || attOn(l.id, d)));
  }
  // the whole site's day, as the tiles of the હાજરી tab count it
  let tH = 0,
    tE = 0;
  for (const r of S.rec.values())
    if (!r.x && r.t === 'att' && r.s === site.id && r.d === d) {
      tH += attHajri(r);
      if (earnCounts(r)) tE += attEarn(r);
    }
  tH = Math.round(tH * 1e6) / 1e6;
  tE = r2(tE);
  sH = Math.round(sH * 1e6) / 1e6;
  sE = r2(sE);
  // one gang (opened from its page, or the one ticked of several): its own figures; the whole site: the site's day
  const lone = chosen.length === 1 && (open === chosen[0].id || parts.length > 1) ? chosen[0] : null;
  const one = lone && lone.g ? lone.g : null;
  const whole = all && !lone;
  const tOne = one ? gangToday(one, d) : null;
  const kv = one
    ? [['ગેંગની હાજરી', num(tOne.h)]].concat(rates ? [[gangBasisOn(one, d) === 'mapa' ? 'હાજરીથી (ફક્ત સરખામણી)' : 'મજૂરી', pRs(tOne.e)]] : [])
    : whole
      ? [['હાજરી (માણસ-દિવસ)', num(tH)]].concat(rates ? [['એ દિવસની મજૂરી', pRs(tE)]] : [])
      : lone
        ? [['હાજરી — ' + lone.n, num(sH)]].concat(rates ? [['મજૂરી — ' + lone.n, pRs(sE)]] : [])
        : [['હાજરી (પસંદ કરેલી ગેંગ)', num(sH)]].concat(rates ? [['મજૂરી (પસંદ કરેલી ગેંગ)', pRs(sE)]] : []);
  if (!lone && body.length) body.push({ cls: 'tot', c: [{ t: whole ? 'કુલ (આખી site)' : 'કુલ (પસંદ કરેલી ગેંગ)', span: 4 }, { t: num(whole ? tH : sH), a: 'r' }].concat(rates ? ['', whole ? tE : sE] : [], tail()) });
  const dt = parseISO(d);
  const dateTxt = DAY_EN[dt.getDay()] + ', ' + fmtDY(d);
  const opts = [];
  if (parts.length > 1) opts.push({ k: 'gangs', l: 'ગેંગ', items: parts.map((p) => [p.id, p.n]), v: pick });
  opts.push({ k: 'absent', l: 'ગેરહાજર (A) ના નામ પણ', v: o.absent });
  if (seeRates()) opts.push({ k: 'money', l: 'ભાવ અને મજૂરી', v: o.money });
  opts.push({ k: 'signcol', l: 'સહી / નોંધ કોલમ', v: o.signcol });
  return {
    id: 'day',
    title: 'હાજરી પત્રક',
    sub: site.n + ' · ' + dateTxt,
    file: 'Hajri_' + (site.code || site.n) + (whole ? '' : '_' + chosen.map((p) => p.n).join('_')) + '_' + d,
    opts,
    blocks: [
      { k: 'info', items: [['Site', site.n], ['તારીખ', dateTxt], ['ગેંગ', whole || !chosen.length ? 'બધી' : chosen.map((p) => p.n).join(', ')], ['1 હાજરી', h + ' કલાક']] },
      { k: 'kv', items: kv, o: 'kv' },
      body.length ? { k: 'table', cols, rows: body } : { k: 'note', text: o.absent ? 'આ દિવસે કોઈ ગેંગ કે મજૂર નથી.' : 'આ દિવસે કોઈની હાજરી નથી.' },
      { k: 'note', o: 'note', text: (o.absent ? 'A = ગેરહાજર (હાજરી ન ભરી હોય એ પણ A), ' : 'ફક્ત હાજર હતા એ નામ. ') + '½ = અડધો, P = 1, 1½ / 2 = વધારે. ' + otRuleTxt([...ways.values()]) },
      { k: 'sign', o: 'sign', labels: ['Supervisor', one ? 'ઠેકેદાર — ' + (one.pt && nameOf(one.pt) ? nameOf(one.pt) : one.n) : 'ઠેકેદાર / મુકાદમ', 'Convex Build'] },
    ],
  };
}
/** A gang's whole balance before the month `ym` and at its end (from the same sums as its page: all of it, minus what is
 *  dated from the 1st of the month on). */
function gangCarry(gid, ym, month) {
  const all = gangStats(gid),
    from = gangStats(gid, { from: ym + '-01' });
  const before = r2(all.baki - from.baki);
  return { before, end: r2(before + month) };
}
/**
 * The month's register of a site: one line a name, one column a day, gang by gang. Landscape. What it shows is chosen
 * in the A4 view: which gangs (by default the one that is open, else all), each labourer's line or one line a gang,
 * money or hajri only, and each gang's balance before the month and at its end.
 */
function docGrid() {
  const site = curSite();
  if (!site) return null;
  const ym = UI.grid ? UI.ym : UI.date.slice(0, 7);
  const scope = UI.hw === LOOSE ? LOOSE : UI.hw && UI.hg ? UI.hg : '';
  const G = gridRows(site, ym, '');
  const mem = isMember();
  const ids = G.groups.map((g) => g.id);
  const pick = a4Set('grid', 'gangs', ids, scope && ids.includes(scope) ? [scope] : ids);
  const groups = G.groups.filter((g) => pick.includes(g.id));
  const o = a4o('grid', { names: true, money: true, prev: true });
  const money = !mem && o.money;
  const prev = money && o.prev && groups.some((g) => g.acct >= 0 && gangOf(g.id));
  const many = groups.length > 1;
  const DL = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];
  const nd = G.days.length;
  const dw = money ? 5.75 : 6.6;
  const cols = [{ l: 'નામ', w: money ? 273 - nd * dw - 13 - 51 : 273 - nd * dw - 16, cls: 'nm' }];
  for (const d of G.days) {
    const dow = parseISO(d).getDay();
    cols.push({ h: Number(d.slice(8)) + '<small>' + DL[dow] + '</small>', w: dw, cls: dow === 0 ? 'sun' : '' });
  }
  cols.push({ l: 'દિવસ', w: money ? 13 : 16, a: 'r' });
  if (money) cols.push({ l: 'કમાણી ₹', w: 17, a: 'r', k: 'm' }, { l: 'ઉપાડ ₹', w: 17, a: 'r', k: 'm' }, { l: 'બાકી ₹', w: 17, a: 'r', k: 'm' });
  const line = (name, bold, cells, days, earned, paid, baki) => {
    const c = [{ t: name, cls: bold ? 'b' : '' }];
    for (const v of cells) {
      const t = v == null ? '·' : v === 0.5 ? '½' : num(v);
      c.push(t.length > 3 ? { t, cls: t.length > 5 ? 'x3' : t.length > 4 ? 'x2' : 'xs' } : t);
    }
    c.push({ t: num(days), a: 'r' });
    if (money) {
      c.push(earned);
      if (paid == null) c.push({ t: 'ગેંગ ખાતામાં', span: 2, a: 'c' });
      else c.push(paid, baki);
    }
    return c;
  };
  const gname = (gr) => (gr.id === LOOSE ? 'ગેંગ વગરના' : gangOf(gr.id) ? gangOf(gr.id).n : '');
  const monthEnd = ym + '-' + String(nd).padStart(2, '0');
  const upto = monthEnd >= todayISO() ? 'આજ સુધીનું કુલ બાકી' : fmtD(monthEnd) + ' સુધીનું કુલ બાકી';
  const body = [];
  const T = { days: 0, earned: 0, paid: 0 };
  let one = null; // the one gang's balance before / after, for the tiles
  for (const gr of groups) {
    if (many) body.push({ cls: 'grp', c: [{ h: esc(gr.label) + ' <span class="gs">· ' + esc(gr.sub) + '</span>', span: cols.length, cls: 'nm' }] });
    const rows = G.rows.slice(gr.from, gr.to);
    const t = gr.tot;
    if (o.names) {
      for (const r of rows) body.push({ c: line(r.n, r.kind === 'gang', r.cells, r.days, r.earned, r.paid, r.baki) });
      if (many && gr.acct < 0 && rows.length > 1) body.push({ cls: 'sub', c: line(gname(gr) + ' — કુલ', true, t.cells, t.days, t.earned, t.paid, t.baki) });
    } else if (gr.acct >= 0) {
      const r = G.rows[gr.acct];
      body.push({ c: line(r.n, true, r.cells, r.days, r.earned, r.paid, r.baki) });
    } else body.push({ c: line(gname(gr) + ' — કુલ', true, t.cells, t.days, t.earned, t.paid, t.baki) });
    if (prev && gr.acct >= 0 && gangOf(gr.id)) {
      const r = G.rows[gr.acct];
      const cy = gangCarry(gr.id, ym, r.baki);
      if (!many) one = cy;
      body.push({ cls: 'sub', c: [{ t: 'ગયા મહિના સુધીનું બાકી ' + pRs(cy.before) + '   +   આ મહિનાનું ' + pRs(r.baki) + '   =   ' + upto + ' ' + pRs(cy.end) + (cy.end < 0 ? ' (વધારે અપાયા)' : ''), span: cols.length, a: 'r' }] });
    }
    T.days += t.days;
    T.earned += t.earned;
    T.paid += t.paid;
  }
  T.days = Math.round(T.days * 1e6) / 1e6;
  T.earned = r2(T.earned);
  T.paid = r2(T.paid);
  const inG = new Set(groups.map((g) => g.id));
  const ot = otSum(
    [...S.rec.values()].filter((r) => {
      if (r.x || r.t !== 'att' || r.s !== site.id || !r.d.startsWith(ym)) return false;
      const g = crewGang(r);
      return inG.has(g ? g.id : LOOSE);
    }),
  );
  if (body.length) {
    const c = [{ t: many ? (groups.length === G.groups.length ? 'કુલ (આખી site)' : 'કુલ (પસંદ કરેલી ગેંગ)') : 'કુલ', span: nd + 1 }, { t: num(T.days), a: 'r' }];
    if (money) c.push(T.earned, T.paid, r2(T.earned - T.paid));
    body.push({ cls: 'tot', c });
  }
  const kv = [['કુલ હાજરી', num(T.days)]];
  if (money) kv.push(['કમાણી', pRs(T.earned)], ['ચૂકવ્યું', pRs(T.paid)], ['આ મહિનાનું બાકી', pRs(T.earned - T.paid)]);
  if (money && one) kv.push(['ગયા મહિના સુધીનું બાકી', pRs(one.before)], [upto, pRs(one.end)]);
  const single = groups.length === 1 && groups[0].id !== LOOSE ? gangOf(groups[0].id) : null;
  const who = groups.length === G.groups.length && many ? 'બધા મજૂર અને ગેંગ' : groups.map(gname).join(', ');
  const opts = [];
  if (G.groups.length > 1) opts.push({ k: 'gangs', l: 'ગેંગ', items: G.groups.map((g) => [g.id, gname(g)]), v: pick });
  opts.push({ k: 'names', l: 'દરેક મજૂરની લાઇન', v: o.names });
  if (!mem) opts.push({ k: 'money', l: 'પૈસા (કમાણી / ઉપાડ / બાકી)', v: o.money });
  if (money && groups.some((g) => g.acct >= 0 && gangOf(g.id))) opts.push({ k: 'prev', l: 'ગયા મહિનાનું બાકી', v: o.prev });
  return {
    id: 'grid',
    title: 'માસિક હાજરી પત્રક',
    sub: site.n + ' · ' + fmtYM(ym),
    orient: 'l',
    file: 'Hajri_' + (site.code || site.n) + (groups.length < G.groups.length || single ? '_' + groups.map(gname).join('_') : '') + '_' + ym,
    opts,
    blocks: [
      { k: 'info', items: [['Site', site.n], ['મહિનો', fmtYM(ym)], ['ગેંગ', G.groups.length ? who : 'બધા મજૂર અને ગેંગ'], ['1 હાજરી', hpd() + ' કલાક']] },
      { k: 'kv', items: kv, o: 'kv' },
      body.length ? { k: 'table', cls: 'mus', cols, rows: body } : { k: 'note', text: 'આ મહિને હાજરી નથી.' },
      {
        k: 'note',
        o: 'note',
        text:
          '1 = આખો દિવસ, ½ = અડધો, 1.5 / 2 = વધારે (OT કલાક ઉમેરાઈને), 0 = A ભરેલી (ગેરહાજર), · = ભરી નથી = ગેરહાજર.' +
          (money && o.names ? ' ઠેકેદારને પૈસા જતા હોય એ ગેંગના મજૂરની કમાણી ફક્ત જોવા માટે — ગણતરી "ગેંગ ખાતું" લાઇનમાં (માપ બિલ સાથે).' : '') +
          (ot.n ? ' OT કેવી રીતે ગણાઈ (હાજરીમાં આવી ગઈ છે): ' + otSumTxt(ot) + '.' : ''),
      },
      { k: 'sign', o: 'sign', labels: ['Supervisor', single ? 'ઠેકેદાર — ' + (single.pt && nameOf(single.pt) ? nameOf(single.pt) : single.n) : 'ઠેકેદાર / મુકાદમ', 'Convex Build'] },
    ],
  };
}
/** Months from the first entry of an account to today, as 'YYYY-MM'. */
function monthsFrom(first) {
  const out = [];
  const end = todayISO().slice(0, 7);
  let ym = (first || todayISO()).slice(0, 7);
  for (let i = 0; i < 600 && ym <= end; i++) {
    out.push(ym);
    ym = addMonths(ym, 1);
  }
  return out;
}
/** A gang's account: month by month what it earned and was paid, the balance after each month, then every money entry. */
function docGang(gid) {
  const g = gangOf(gid);
  if (!g) return null;
  const st = gangStats(gid);
  const mem = new Set(gangMembers(gid).map((l) => l.id));
  const months = [];
  let bal = 0,
    last = '';
  for (const r of S.rec.values()) if (!r.x && r.d && (r.g === gid || (r.l && mem.has(r.l))) && r.d > last) last = r.d;
  for (const ym of monthsFrom(gangFirstDay(gid))) {
    if (ym > (last || '').slice(0, 7)) break;
    const m = gangStats(gid, { ym });
    if (!m.days && !m.earned && !m.byMapa && !m.byAtt && !m.paid) continue;
    bal = r2(bal + m.earned - m.upad - m.settle);
    months.push({ c: [fmtYM(ym), { t: num(m.days), a: 'r' }, m.byAtt, m.byMapa, m.earned, m.upad, m.settle, bal] });
  }
  if (months.length) months.push({ cls: 'tot', c: ['કુલ', { t: num(st.days), a: 'r' }, st.byAtt, st.byMapa, st.earned, st.upad, st.settle, st.baki] });
  const ent = [];
  for (const r of S.rec.values()) if (!r.x && (r.g === gid || (r.l && mem.has(r.l))) && (r.t === 'upad' || r.t === 'settle' || r.t === 'mapa')) ent.push(r);
  ent.sort((a, b) => (a.d < b.d ? -1 : a.d > b.d ? 1 : a.u - b.u));
  const dec = ent.some((r) => hasPaise(r.a)) ? 2 : 0;
  const blocks = [
    {
      k: 'info',
      items: [
        ['ગેંગ', g.n + (g.act === false ? ' (બંધ)' : '')],
        ['Site', nameOf(g.s)],
        ['કામ', wkLabel(g.wk) + ' · ' + (g.md === 'count' ? 'ગણતરીથી' : 'નામથી')],
        ['હિસાબ', basisLabel(g) + (g.pt && nameOf(g.pt) ? ' · ઠેકેદાર ' + nameOf(g.pt) : '')],
      ],
    },
    { k: 'kv', o: 'kv', items: [['કુલ હાજરી', num(st.days)], ['કમાણી', pRs(st.earned)], ['ઉપાડ', pRs(st.upad)], ['હિસાબ ચૂકવ્યો', pRs(st.settle)], [st.baki < 0 ? 'વધારે અપાયા' : 'બાકી (આપવાના)', pRs(Math.abs(st.baki))]], n: 5 },
  ];
  if (st.byMapa || st.basis === 'mapa') blocks.push({ k: 'note', o: 'note', text: 'માપ પ્રમાણે ' + pRs(st.byMapa) + ' · હાજરી પ્રમાણે થાય ' + pRs(st.byAtt) + ' — કમાણીમાં દરેક દિવસ એ દિવસની રીત પ્રમાણે એક જ વાર ગણાયો છે.' });
  blocks.push({ k: 'h', o: 'months', text: 'મહિના પ્રમાણે' });
  blocks.push(
    months.length
      ? {
          k: 'table',
          o: 'months',
          cols: [
            { l: 'મહિનો', w: 22, cls: 'nw' },
            { l: 'હાજરી', w: 18, a: 'r' },
            { l: 'હાજરીથી ₹', w: 24, a: 'r', k: 'm' },
            { l: 'માપથી ₹', w: 24, a: 'r', k: 'm' },
            { l: 'કમાણી ₹', w: 25, a: 'r', k: 'm' },
            { l: 'ઉપાડ ₹', w: 24, a: 'r', k: 'm' },
            { l: 'ચૂકવ્યો ₹', w: 24, a: 'r', k: 'm' },
            { l: 'પછી બાકી ₹', w: 25, a: 'r', k: 'm' },
          ],
          rows: months,
        }
      : { k: 'note', o: 'months', text: 'હજી હાજરી કે entry નથી.' },
  );
  const ots = [];
  for (const r of S.rec.values()) if (!r.x && r.t === 'att' && (r.g === gid || (r.l && mem.has(r.l))) && otsOf(r).length) ots.push(r);
  otBlocks(blocks, ots, false);
  if (ent.length) {
    blocks.push({ k: 'h', o: 'ent', text: 'ઉપાડ, હિસાબ અને માપ બિલ', small: ent.length + ' entries' });
    blocks.push({
      k: 'table',
      o: 'ent',
      cols: [{ l: 'તારીખ', w: 23, cls: 'nw' }, { l: 'પ્રકાર', w: 36 }, { l: 'વિગત', w: 68 }, { l: 'ખાતું / રીત', w: 32 }, { l: 'રકમ ₹', w: 28, a: 'r' }],
      rows: ent.map((r) => {
        const c = txCells(r, null);
        return { c: [fmtDY(r.d), c[0], c[1], c[2], { t: pAmt(r.a, dec), a: 'r' }] };
      }),
    });
  }
  blocks.push({ k: 'sign', o: 'sign', labels: [g.pt && nameOf(g.pt) ? 'ઠેકેદાર — ' + nameOf(g.pt) : 'ઠેકેદાર / મુકાદમ', 'Convex Build'] });
  return { id: 'gang', title: 'ગેંગ ખાતું', sub: g.n + ' · ' + nameOf(g.s), file: 'Gang_' + g.n, blocks, optl: { ot: 'OT કેવી રીતે ગણાઈ', months: 'મહિના પ્રમાણે', ent: 'ઉપાડ, હિસાબ અને માપ બિલ' } };
}
/** A labourer's own account (one who is paid himself): month by month, then his advances and settlements. */
function docLab(id) {
  const l = S.rec.get(id);
  if (!l) return null;
  const a = labStats(id);
  let first = '',
    last = '';
  const ent = [];
  for (const r of S.rec.values()) {
    if (r.x || r.l !== id || !r.d) continue;
    if (r.t !== 'att' && r.t !== 'upad' && r.t !== 'settle') continue;
    if (!first || r.d < first) first = r.d;
    if (r.d > last) last = r.d;
    if (r.t !== 'att') ent.push(r);
  }
  ent.sort((x, y) => (x.d < y.d ? -1 : x.d > y.d ? 1 : x.u - y.u));
  const months = [];
  let bal = 0;
  if (first)
    for (const ym of monthsFrom(first)) {
      if (ym > last.slice(0, 7)) break;
      const m = labStats(id, ym);
      if (!m.days && !m.earned && !m.paid) continue;
      bal = r2(bal + m.earned - m.upad - m.settle);
      months.push({ c: [fmtYM(ym), { t: num(m.days), a: 'r' }, m.earned, m.upad, m.settle, bal] });
    }
  if (months.length) months.push({ cls: 'tot', c: ['કુલ', { t: num(a.days), a: 'r' }, a.earned, a.upad, a.settle, a.baki] });
  const g = l.g ? gangOf(l.g) : null;
  const dec = ent.some((r) => hasPaise(r.a)) ? 2 : 0;
  const blocks = [
    { k: 'info', items: [['મજૂર', l.n], ['Site', l.s ? nameOf(l.s) : '—'], ['ગેંગ', g ? g.n : 'ગેંગ વગર'], ['ભાવ', '₹' + NF.format(curRate(l)) + (l.k === 'G' ? ' / head' : ' / દિવસ')]] },
    { k: 'kv', o: 'kv', items: [['કુલ હાજરી', num(a.days)], ['કમાણી', pRs(a.earned)], ['ઉપાડ', pRs(a.upad)], ['હિસાબ ચૂકવ્યો', pRs(a.settle)], [a.baki < 0 ? 'વધારે અપાયા' : 'બાકી (આપવાના)', pRs(Math.abs(a.baki))]], n: 5 },
  ];
  if (g && g.pm !== 'member') blocks.push({ k: 'note', o: 'note', text: '"' + g.n + '" ગેંગના પૈસા ઠેકેદારને, ગેંગના એક ખાતામાં ગણાય: અહીં એની હાજરી અને એની રકમ ફક્ત જોવા માટે.' });
  blocks.push({ k: 'h', o: 'months', text: 'મહિના પ્રમાણે' });
  blocks.push(
    months.length
      ? {
          k: 'table',
          o: 'months',
          cols: [{ l: 'મહિનો', w: 30, cls: 'nw' }, { l: 'હાજરી', w: 24, a: 'r' }, { l: 'કમાણી ₹', w: 33, a: 'r', k: 'm' }, { l: 'ઉપાડ ₹', w: 33, a: 'r', k: 'm' }, { l: 'ચૂકવ્યો ₹', w: 33, a: 'r', k: 'm' }, { l: 'પછી બાકી ₹', w: 33, a: 'r', k: 'm' }],
          rows: months,
        }
      : { k: 'note', o: 'months', text: 'હજી હાજરી નથી.' },
  );
  if (ent.length) {
    blocks.push({ k: 'h', o: 'ent', text: 'ઉપાડ અને હિસાબ', small: ent.length + ' entries' });
    blocks.push({
      k: 'table',
      o: 'ent',
      cols: [{ l: 'તારીખ', w: 24, cls: 'nw' }, { l: 'પ્રકાર', w: 40 }, { l: 'વિગત', w: 56 }, { l: 'ખાતું / રીત', w: 36 }, { l: 'રકમ ₹', w: 30, a: 'r' }],
      rows: ent.map((r) => ({ c: [fmtDY(r.d), { t: TYPES[r.t].l, cls: 'b' }, r.n || '', (nameOf(r.p) ? nameOf(r.p) + ' · ' : '') + (MODE_L[r.m] || 'Cash'), { t: pAmt(r.a, dec), a: 'r' }] })),
    });
  }
  const ots = [];
  for (const r of S.rec.values()) if (!r.x && r.t === 'att' && r.l === id && otOf(r)) ots.push(r);
  otBlocks(blocks, ots, true);
  blocks.push({ k: 'sign', o: 'sign', labels: ['મજૂરની સહી / અંગૂઠો', 'Convex Build'] });
  return { id: 'lab', title: 'મજૂર ખાતું', sub: l.n + (l.s ? ' · ' + nameOf(l.s) : ''), file: 'Labour_' + l.n, blocks, optl: { ot: 'OT કેવી રીતે ગણાઈ', months: 'મહિના પ્રમાણે', ent: 'ઉપાડ અને હિસાબ' } };
}
/** A supervisor's cash: what he was given, what he spent, what he should hold — every movement, oldest first. */
function docPool(pid) {
  const st = poolStatement(pid);
  const open0 = r2(st.open.cash + st.open.bank + st.open.upi);
  let run = open0;
  const dec = st.moves.some((x) => hasPaise(x.v)) || hasPaise(open0) ? 2 : 0;
  const body = [];
  if (Math.round(open0 * 100)) body.push({ cls: 'sub', c: [st.from ? fmtDY(st.from) : '', { t: 'ગયું બેલેન્સ (એ પહેલાંનું બધું)', span: 4 }, { t: pAmt(open0, dec), a: 'r' }] });
  for (const x of st.moves) {
    run = r2(run + x.v);
    const r = x.r;
    const what = r.t === 'xfer' ? (x.v > 0 ? 'Advance મળ્યા' + (r.ak ? ' ✓' : ' (સ્વીકાર બાકી)') : 'પાછા આપ્યા') : r.c ? catLabel(r.c) : TYPES[r.t].l;
    const who = r.l ? nameOf(r.l) : r.g ? nameOf(r.g) : r.pt ? nameOf(r.pt) : '';
    body.push({ c: [fmtDY(r.d), { t: what, s: [r.n, who].filter(Boolean).join(' · '), cls: 'b' }, MODE_L[x.m] || 'Cash', { t: x.v > 0 ? pAmt(x.v, dec) : '', a: 'r' }, { t: x.v < 0 ? pAmt(-x.v, dec) : '', a: 'r' }, { t: pAmt(run, dec), a: 'r' }] });
  }
  if (st.moves.length) body.push({ cls: 'tot', c: [{ t: 'કુલ', span: 3 }, { t: pAmt(st.got, dec), a: 'r' }, { t: pAmt(st.spent, dec), a: 'r' }, { t: pAmt(st.total, dec), a: 'r' }] });
  const kv = [];
  if (Math.round(open0)) kv.push(['ગયું બેલેન્સ', pRs(open0)]);
  kv.push(['મળ્યા', pRs(st.got)], ['ખર્ચ / પાછા', pRs(st.spent)], ['હાથ પર રોકડ', st.bal.cash < 0 ? 'owner પાસે લેણા ' + pRs(-st.bal.cash) : pRs(st.bal.cash)]);
  if (Math.round(st.bal.bank)) kv.push(['Bank', pRs(st.bal.bank)]);
  if (Math.round(st.bal.upi)) kv.push(['UPI', pRs(st.bal.upi)]);
  const blocks = [
    { k: 'info', items: [['ખાતું', nameOf(pid) || 'site cash'], ['તારીખ', fmtDY(todayISO())], ['લેવડ-દેવડ', String(st.moves.length)], ['સ્વીકાર બાકી', st.unacked.length ? st.unacked.length + ' advance' : 'નથી']] },
    { k: 'kv', o: 'kv', items: kv },
  ];
  if (st.last) blocks.push({ k: 'note', o: 'note', text: 'છેલ્લી રોકડ ગણતરી ' + fmtDY(st.last.d) + ': ' + pRs(st.last.a) + ' · હિસાબ મુજબ ' + pRs(st.lastCalc) + ' · ફરક ' + pRs(st.lastDiff, true) });
  blocks.push(
    body.length
      ? { k: 'table', cols: [{ l: 'તારીખ', w: 23, cls: 'nw' }, { l: 'વિગત', w: 66 }, { l: 'રીત', w: 16 }, { l: 'મળ્યા ₹', w: 26, a: 'r' }, { l: 'ખર્ચ / પાછા ₹', w: 26, a: 'r' }, { l: 'બેલેન્સ ₹', w: 30, a: 'r' }], rows: body }
      : { k: 'note', text: 'હજી કોઈ લેવડ-દેવડ નથી.' },
  );
  if (st.counts.length) {
    blocks.push({ k: 'h', o: 'counts', text: 'રોકડ ગણતરી' });
    blocks.push({ k: 'table', o: 'counts', cols: [{ l: 'તારીખ', w: 30, cls: 'nw' }, { l: 'નોંધ', w: 116 }, { l: 'ગણી ₹', w: 40, a: 'r', k: 'm' }], rows: st.counts.slice(0, 12).map((c) => [fmtDY(c.d), c.n || '', c.a]) });
  }
  blocks.push({ k: 'sign', o: 'sign', labels: ['Supervisor', 'Convex Build'] });
  return { id: 'pool', title: 'Supervisor હિસાબ', sub: nameOf(pid) || 'site cash', file: 'Cash_' + (nameOf(pid) || 'pool'), blocks, optl: { counts: 'રોકડ ગણતરી' } };
}
/** Any screen as it stands: its figures, tables and lists read off the screen itself (so they cannot differ from it). */
function docFromDom(root, title, sub, file) {
  const blocks = [];
  const widths = (lens, right) => {
    // room by the longest text of each column; figures need less than names
    const w = lens.map((n, i) => Math.max(right[i] ? 20 : 26, Math.min(right[i] ? 30 : 90, 8 + n * (right[i] ? 1.9 : 1.6))));
    return w;
  };
  const table = (t) => {
    const ths = Array.from(t.querySelectorAll('thead th'));
    const right = ths.map((th) => th.classList.contains('r'));
    const lens = ths.map((th) => plain(th).length);
    const rows = [];
    for (const tr of t.querySelectorAll('tbody tr')) {
      const c = [];
      let i = 0,
        tot = false;
      for (const td of tr.children) {
        const small = td.querySelector('.small');
        let main = '';
        for (const n of td.childNodes) if (n !== small) main += n.textContent;
        main = pText(main.replace(/\s+/g, ' ').trim());
        if (/font-weight:\s*700/.test(td.getAttribute('style') || '') && i === 0) tot = true;
        const cell = { t: main, s: small ? pText(plain(small)) : '', a: td.classList.contains('r') ? 'r' : '' };
        if (td.colSpan > 1) cell.span = td.colSpan;
        else lens[i] = Math.max(lens[i] || 0, main.length, small ? Math.min(40, plain(small).length * 0.8) : 0);
        c.push(cell);
        i += td.colSpan;
      }
      rows.push(tot ? { cls: 'tot', c } : { c });
    }
    const w = widths(lens, right);
    return { k: 'table', cols: ths.map((th, i) => ({ l: plain(th), w: w[i], a: right[i] ? 'r' : '' })), rows };
  };
  const list = (el) => {
    const rows = [];
    for (const it of el.children) {
      if (!it.classList.contains('it')) continue;
      const t1 = it.querySelector('.t1');
      const t2 = Array.from(it.querySelectorAll('.t2')).map((x) => pText(plain(x))).filter(Boolean);
      const amt = it.querySelector('.amt');
      rows.push({ c: [{ t: pText(Array.from(t1 ? t1.childNodes : []).map((n) => n.textContent.trim()).filter(Boolean).join(' · ')), s: t2.join(' · '), cls: 'b' }, { t: amt ? plain(amt) : '', a: 'r' }] });
    }
    return rows.length ? { k: 'table', cols: [{ l: 'વિગત', w: 140 }, { l: 'રકમ / આંકડો', w: 46, a: 'r' }], rows } : null;
  };
  const walk = (el) => {
    for (const c of el.children) {
      if (c.hidden) continue;
      if (c.matches('.kpis'))
        blocks.push({
          k: 'kv',
          items: Array.from(c.querySelectorAll('.kpi')).map((k) => {
            const it = [plain(k.querySelector('.l')), plain(k.querySelector('.v'))];
            const sm = k.querySelector('.small'); // a tile's small lines under the figure (મારી મૂડી: ગયા / આવ્યા) go on paper too
            if (sm) it.push(brLines(sm));
            return it;
          }),
        });
      else if (c.matches('h2,h3')) blocks.push({ k: 'h', text: pText(plain(c)) });
      else if (c.matches('table.rep')) blocks.push(table(c));
      else if (c.matches('.list')) {
        const b = list(c);
        if (b) blocks.push(b);
      } else if (c.matches('select')) blocks.push({ k: 'note', text: c.options[c.selectedIndex] ? c.options[c.selectedIndex].text : '' });
      else if (c.matches('.note,.warn')) {
        if (!c.querySelector('button')) blocks.push({ k: 'note', o: 'note', text: pText(plain(c)) });
      } else if (c.matches('.card')) {
        if (c.querySelector('.kpis,table.rep,.list')) walk(c); // a card of buttons only (Export / Backup) is not for paper
      } else if (c.matches('.scrollx,.gcard,.wrapc,.sh-b')) walk(c);
      else if (c.matches('div.small,div.sub') && !c.querySelector('button')) blocks.push({ k: 'note', o: 'note', text: pText(plain(c)) });
    }
  };
  walk(root);
  // a heading with nothing under it says nothing
  for (let i = blocks.length - 1; i >= 0; i--) if (blocks[i].k === 'h' && (!blocks[i + 1] || blocks[i + 1].k === 'h')) blocks.splice(i, 1);
  return { id: 'screen', title, sub, file: file || title, blocks };
}
function docReport() {
  const RS = { '': 'સારાંશ', cash: 'પૈસા / રોજમેળ', lab: 'મજૂરી', mat: 'માલ', party: 'પાર્ટી', ra: 'RA / TDS' };
  const d = docFromDom($('#vc'), 'રિપોર્ટ — ' + (RS[UI.rs] || ''), siteLine(UI.site) + ' · ' + fmtYM(UI.rym), 'Report_' + (UI.rs || 'summary') + '_' + UI.rym);
  d.id = 'report';
  d.blocks.unshift({ k: 'info', items: [['Site', siteLine(UI.site)], ['મહિનો', fmtYM(UI.rym)], ['રિપોર્ટ', RS[UI.rs] || ''], ['તારીખ', fmtDY(todayISO())]] });
  return d;
}
/** The papers that make sense where the user is now: [[id, label, build], …], the first one opens. */
function a4Docs() {
  const top = topSheet();
  if (top && typeof top.a4 === 'function') return top.a4();
  if (top && top.a4) return [['screen', plain($('.sh-h h3', top)), () => docFromDom($('.sh-b', top), plain($('.sh-h h3', top)), siteLine(UI.site))]];
  if (!sites().length) return [];
  const site = curSite();
  switch (UI.view) {
    case 'hajri': {
      if (!site) return [];
      const g = UI.hw && UI.hw !== LOOSE ? gangOf(UI.hg) : null;
      const day = ['day', 'દિવસની હાજરી', docHajriDay],
        grid = ['grid', 'મહિનાનું પત્રક', docGrid];
      const out = UI.grid ? [grid, day] : [day, grid];
      if (g && seeRates()) out.push(['gang', 'ગેંગ ખાતું', () => docGang(g.id)]);
      return out;
    }
    case 'kharch': {
      const out = [['kharch', 'ખર્ચ યાદી', docKharch]];
      if (isMember() && myPool() && (can('exp') || can('upad'))) out.push(['pool', 'મારો હિસાબ', () => docPool(myPool())]);
      return out;
    }
    case 'party':
      return UI.party && S.rec.get(UI.party)
        ? [['ledger', 'પાર્ટી ખાતું', () => docLedger(UI.party)]]
        : UI.pk === 'due' && isOwner()
          ? [['due', 'બિલ / ચૂકવણી', docDue]]
          : [['parties', 'પાર્ટી યાદી', docParties]];
    case 'report':
      return [['report', 'આ રિપોર્ટ', docReport]];
  }
  return [];
}

/* ===================== the A4 view ===================== */
const Prt = { docs: [], doc: null, pages: [], zoom: false, opt: {} };
/* ----- "PDF માં શું બતાવવું": what a paper shows, chosen before it is printed or sent ----- */
// A paper offers its choices in `doc.opts` ({k, l, v} a tick; {k, l, items: [[id, label]], v: [ids]} which of a set, e.g.
// which gangs). Parts of a paper that can be left out carry `o` (a key of A4_PARTS, or of the paper's own `optl`).
// Ticks are kept on this device, per paper; which gangs is not (it follows the page the A4 view was opened from).
const A4_PARTS = { kv: 'ઉપરના સરવાળા', note: 'નીચેની નોંધ', sign: 'સહીની જગ્યા' };
const A4O_KEY = 'ct_a4o';
function a4Saved() {
  try {
    return JSON.parse(localStorage.getItem(A4O_KEY) || '{}') || {};
  } catch (e) {
    return {};
  }
}
/** The choices of paper `id` for the keys of `defs`: as ticked in this view or before on this device, else `defs`. */
function a4o(id, defs) {
  if (!Prt.opt[id]) Prt.opt[id] = Object.assign({}, a4Saved()[id] || {});
  const o = Prt.opt[id],
    out = {};
  for (const k of Object.keys(defs)) out[k] = o[k] === undefined ? defs[k] : o[k];
  return out;
}
/** Which of a set (gangs) the paper takes: as ticked in this view, else `def`; never none. */
function a4Set(id, k, all, def) {
  if (!Prt.opt[id]) a4o(id, {});
  const v = Prt.opt[id][k];
  const pick = (Array.isArray(v) ? v : def).filter((x) => all.includes(x));
  return pick.length ? pick : all.slice();
}
/** After a paper is built: its parts that can be left out become ticks, and the parts not ticked are taken out. */
function a4Finish(doc) {
  if (!doc) return doc;
  const names = Object.assign({}, A4_PARTS, doc.optl || {});
  const own = Object.keys(doc.optl || {});
  const tags = [...new Set(doc.blocks.map((b) => b.o).filter((k) => names[k]))].sort((a, b) => (own.includes(b) ? 1 : 0) - (own.includes(a) ? 1 : 0)); // the paper's own parts first
  const o = a4o(doc.id, Object.fromEntries(tags.map((k) => [k, true])));
  doc.opts = (doc.opts || []).concat(tags.map((k) => ({ k, l: names[k], v: o[k] })));
  doc.blocks = doc.blocks.filter((b) => !b.o || o[b.o] !== false);
  return doc;
}
function a4OptsHtml(doc) {
  const os = (doc && doc.opts) || [];
  if (!os.length) return '';
  const chip = (k, v, on, l) => '<button class="chip sm' + (on ? ' on' : '') + '" data-act="a4-opt" data-k="' + k + '"' + (v ? ' data-v="' + esc(v) + '"' : '') + ' aria-pressed="' + (on ? 'true' : 'false') + '">' + (on ? '✓ ' : '') + esc(l) + '</button>';
  let h = '<div class="prt-opts" id="prt-o"><div class="prt-oh">PDF માં શું બતાવવું</div>';
  for (const x of os.filter((y) => y.items)) h += '<div class="chipwrap"><span class="prt-ol">' + esc(x.l) + ':</span>' + x.items.map(([v, l]) => chip(x.k, v, x.v.includes(v), l)).join('') + '</div>';
  const ticks = os.filter((y) => !y.items);
  if (ticks.length) h += '<div class="chipwrap">' + ticks.map((x) => chip(x.k, '', x.v, x.l)).join('') + '</div>';
  return h + '</div>';
}
/** A tick of "PDF માં શું બતાવવું" changed: the paper is made again at once, so what is seen is what prints. */
function a4Toggle(k, v) {
  if (!Prt.doc) return;
  const id = Prt.doc.id;
  const x = (Prt.doc.opts || []).find((y) => y.k === k);
  if (!x) return;
  const o = Prt.opt[id] || (Prt.opt[id] = {});
  if (x.items) {
    const cur = x.v.slice();
    const i = cur.indexOf(v);
    if (i >= 0) {
      if (cur.length === 1) return toast('ઓછામાં ઓછી એક રાખો');
      cur.splice(i, 1);
    } else cur.push(v);
    o[k] = x.items.map((it) => it[0]).filter((y) => cur.includes(y)); // in the paper's own order
  } else {
    o[k] = !x.v;
    const keep = {};
    for (const [kk, vv] of Object.entries(o)) if (typeof vv === 'boolean') keep[kk] = vv;
    try {
      const all = a4Saved();
      all[id] = keep;
      localStorage.setItem(A4O_KEY, JSON.stringify(all));
    } catch (e) {}
  }
  const pick = Prt.docs.find((d) => d[0] === id);
  let doc = null;
  try {
    doc = pick && a4Finish(pick[2]());
  } catch (e) {
    console.error(e);
  }
  if (!doc) return toast('આ પાનું બની શક્યું નહીં');
  Prt.doc = doc;
  Prt.pages = paginate(doc);
  renderA4();
}
function ensurePgCss() {
  if (document.getElementById('pgcss')) return;
  const st = document.createElement('style');
  st.id = 'pgcss';
  st.textContent = PG_CSS;
  document.head.appendChild(st);
}
/** Open the A4 view on the paper `id` (or the first one that fits this screen). `keep`: another paper of the same view
 *  (its choice of gangs stays); otherwise the view opens fresh from the page it was called from. */
async function openA4(id, keep) {
  const docs = a4Docs();
  if (!docs.length) return toast('અહીં print કરવા જેવું કંઈ નથી');
  if (!keep) Prt.opt = {};
  ensurePgCss();
  try {
    // the sheets are measured, so the letters have to be the real ones first
    if (document.fonts && document.fonts.load) await Promise.all(['400', '600'].flatMap((w) => [document.fonts.load(w + ' 12px Inter'), document.fonts.load(w + ' 12px "Noto Sans Gujarati"', 'ક')]));
  } catch (e) {}
  const pick = docs.find((d) => d[0] === id) || docs[0];
  let doc = null;
  try {
    doc = a4Finish(pick[2]());
  } catch (e) {
    console.error(e);
  }
  if (!doc) return toast('આ પાનું બની શક્યું નહીં');
  Prt.docs = docs;
  Prt.doc = doc;
  Prt.pages = paginate(doc);
  const now = new Date();
  Prt.stamp = now.getDate() + ' ' + MON[now.getMonth()] + ' ' + now.getFullYear() + ', ' + fmtClock(now);
  renderA4();
}
function renderA4() {
  const root = $('#prt');
  const doc = Prt.doc,
    n = Prt.pages.length;
  const land = doc.orient === 'l';
  let st = document.getElementById('pgsize');
  if (!st) {
    st = document.createElement('style');
    st.id = 'pgsize';
    document.head.appendChild(st);
  }
  st.textContent = '@page{size:A4 ' + (land ? 'landscape' : 'portrait') + ';margin:0}';
  root.innerHTML =
    '<div class="prt-bar"><div class="grow"><b>A4 ' +
    (land ? 'આડું' : 'ઊભું') +
    '</b><span class="mut small"> · ' +
    n +
    ' ' +
    (n > 1 ? 'pages' : 'page') +
    '</span></div><button class="btn sm" data-act="a4-zoom" aria-label="મોટું / નાનું">' +
    icon('zoom') +
    '<span id="prt-z">' +
    (Prt.zoom ? 'આખું પાનું' : 'મોટું') +
    '</span></button><button class="ico" data-act="a4-close" aria-label="બંધ કરો">' +
    icon('x') +
    '</button></div>' +
    (Prt.docs.length > 1
      ? '<div class="prt-docs chips">' + Prt.docs.map((d) => '<button class="chip' + (d[0] === doc.id ? ' on' : '') + '" data-act="a4-doc" data-k="' + d[0] + '">' + esc(d[1]) + '</button>').join('') + '</div>'
      : '') +
    '<div class="prt-scroll" id="prt-s">' +
    a4OptsHtml(doc) +
    Prt.pages.map((p, i) => '<div class="pgwrap' + (land ? ' l' : '') + '">' + pageHtml(doc, p, i, n, Prt.stamp) + '</div>').join('') +
    '</div><div class="prt-foot"><button class="btn pri grow" data-act="a4-print">' +
    icon('printer') +
    'Print / PDF સાચવો</button><button class="btn" data-act="a4-pdf">' +
    icon('share') +
    'PDF મોકલો</button></div>';
  root.hidden = false;
  document.documentElement.classList.add('a4-open');
  if (!Prt.hist) {
    Prt.hist = true;
    try {
      history.pushState({ a4: 1 }, '');
    } catch (e) {
      Prt.hist = false;
    }
  }
  fitA4();
  settleSheet(root);
}
/** Letter sizes of the lines that stand on a margin (pt, weight), first sheet / later sheets. */
const PG_LINES = { pt1: [13, 600, 9.5], pt2: [9, 400, 8], pf: [8, 400, 8], ph: [10.5, 600, 10.5], pnote: [8, 400, 8] };
/**
 * Sets every sheet's margin lines exactly:
 *  - a line that ends on the right margin ends there with its ink, and one that starts on the left margin starts there
 *    with its ink (the white a font keeps beside a letter is measured and taken back), as the brand kit places lines;
 *  - each title and foot line is moved until its baseline stands where `data-b` says (a browser rounds the height of a
 *    line of letters to whole pixels, so the sum alone lands up to 0.1 mm off).
 */
function settleSheet(root) {
  const FAM = " Inter, 'Noto Sans Gujarati', sans-serif";
  for (const pg of $$('.pg', root)) {
    const nx = pg.classList.contains('nx');
    for (const el of $$('.pt1,.pt2,.pf.fr,.pf.fl,.ph,.pnote', pg)) {
      const L = PG_LINES[['pt1', 'pt2', 'pf', 'ph', 'pnote'].find((c) => el.classList.contains(c))];
      const px = ((nx ? L[2] : L[0]) * 96) / 72;
      const w = inkWhite(el.textContent, L[1] + ' ' + px + 'px' + FAM, px);
      if (el.classList.contains('pt1') || el.classList.contains('pt2') || el.classList.contains('fr')) el.style.marginRight = (-w.r).toFixed(3) + 'px';
      else el.style.marginLeft = (-w.l).toFixed(3) + 'px';
    }
    const box = pg.getBoundingClientRect();
    const Hmm = pg.classList.contains('l') ? 210 : 297;
    if (!(box.height > 0)) continue;
    for (const el of $$('[data-b]', pg)) {
      const pr = document.createElement('span');
      pr.style.cssText = 'display:inline-block;width:0;height:0;vertical-align:baseline';
      el.appendChild(pr);
      const at = ((pr.getBoundingClientRect().bottom - box.top) / box.height) * Hmm;
      pr.remove();
      const d = Number(el.dataset.b) - at;
      if (isFinite(d) && Math.abs(d) < 1.5) el.style.marginTop = d.toFixed(4) + 'mm';
    }
  }
}
/** Each sheet is drawn at its real size and then shown smaller, to the width of the screen (or at full size). */
function fitA4() {
  const sc = $('#prt-s');
  if (!sc || !Prt.doc) return;
  const land = Prt.doc.orient === 'l';
  const W = (land ? 297 : 210) * MM,
    H = (land ? 210 : 297) * MM;
  const s = Prt.zoom ? 1 : Math.min(1, (sc.clientWidth - 24) / W);
  for (const w of $$('.pgwrap', sc)) {
    w.style.width = W * s + 'px';
    w.style.height = H * s + 'px';
    w.firstElementChild.style.transform = s === 1 ? '' : 'scale(' + s + ')';
    w.firstElementChild.style.transformOrigin = '0 0';
  }
}
function closeA4(fromBack) {
  const root = $('#prt');
  const was = !!Prt.doc;
  root.hidden = true;
  root.innerHTML = '';
  document.documentElement.classList.remove('a4-open');
  Prt.doc = null;
  Prt.pages = [];
  if (Prt.hist) {
    Prt.hist = false;
    if (was && !fromBack)
      try {
        history.back(); // take the A4 view's own step out of the Back list again
      } catch (e) {}
  }
}
window.addEventListener('popstate', () => {
  if (Prt.doc) closeA4(true);
});
window.addEventListener('resize', () => {
  if (Prt.doc) fitA4();
});
/** The system's own print: on a phone its first choice is "Save as PDF" (a true PDF, letters stay letters), or a printer. */
function printA4() {
  if (!Prt.doc) return;
  try {
    window.print();
  } catch (e) {
    toast('આ phone માં print ખૂલ્યું નહીં — "PDF મોકલો" વાપરો');
  }
}
/* ----- a PDF file to send (WhatsApp, Drive): each sheet as a sharp picture, so Gujarati letters stay joined right ----- */
let fontCssP = null;
function fontCss() {
  if (fontCssP) return fontCssP;
  const b64 = (buf) => {
    const u = new Uint8Array(buf);
    let s = '';
    for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode.apply(null, u.subarray(i, i + 0x8000));
    return btoa(s);
  };
  const face = async (fam, w, file, range) => {
    const r = await fetch('./' + file);
    if (!r.ok) throw new Error(file);
    return "@font-face{font-family:'" + fam + "';font-weight:" + w + ';font-style:normal;src:url(data:font/woff2;base64,' + b64(await r.arrayBuffer()) + ") format('woff2')" + (range ? ';unicode-range:' + range : '') + '}';
  };
  fontCssP = Promise.all([
    face('Inter', 400, 'inter-400.woff2'),
    face('Inter', 600, 'inter-600.woff2'),
    face('Noto Sans Gujarati', '400 700', 'notosansgujarati.woff2', 'U+0964-0965,U+0A80-0AFF,U+200C-200D,U+25CC'),
  ]).then((a) => a.join(''));
  fontCssP.catch(() => (fontCssP = null));
  return fontCssP;
}
/**
 * A picture made this way is its own little document, and it unpacks the fonts for itself: drawn a moment too early,
 * the letters are simply not there yet. So three test lines (Inter, Inter SemiBold, Gujarati) are drawn until every one
 * of them shows ink; only then are the sheets drawn.
 */
async function fontsWarm(fcss) {
  const svg =
    '<svg xmlns="http://www.w3.org/2000/svg" width="240" height="90"><foreignObject x="0" y="0" width="100%" height="100%"><div xmlns="http://www.w3.org/1999/xhtml"><style>' +
    fcss.replace(/&/g, '&amp;').replace(/</g, '&lt;') +
    "p{margin:0;height:30px;font-size:22px;line-height:30px;color:#000;white-space:nowrap}</style><p style=\"font-family:Inter;font-weight:400\">Hxg 0123</p><p style=\"font-family:Inter;font-weight:600\">Hxg 0123</p><p style=\"font-family:'Noto Sans Gujarati'\">કખગ હિસાબ</p></div></foreignObject></svg>";
  const url = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
  const cv = document.createElement('canvas');
  cv.width = 240;
  cv.height = 90;
  const cx = cv.getContext('2d', { willReadFrequently: true });
  for (let i = 0; i < 30; i++) {
    const img = new Image();
    img.src = url;
    await img.decode();
    cx.clearRect(0, 0, 240, 90);
    cx.drawImage(img, 0, 0);
    const d = cx.getImageData(0, 0, 240, 90).data;
    const ink = [0, 0, 0];
    for (let y = 0; y < 90; y++) for (let x = 0; x < 240; x++) if (d[(y * 240 + x) * 4 + 3] > 128) ink[Math.floor(y / 30)]++;
    if (ink.every((n) => n > 40)) return true;
    await new Promise((r) => setTimeout(r, 120));
  }
  return false;
}
/** One sheet → a JPEG, through the browser's own drawing of the very same HTML (so it is the page you see). */
async function pageJpeg(pg, css, W, H, k) {
  const full = pg.cloneNode(true); // the sheet at its real size (on the screen it is shown smaller)
  full.style.transform = '';
  full.style.transformOrigin = '';
  const xml = new XMLSerializer().serializeToString(full);
  const svg =
    '<svg xmlns="http://www.w3.org/2000/svg" width="' +
    W +
    '" height="' +
    H +
    '"><foreignObject x="0" y="0" width="100%" height="100%"><div xmlns="http://www.w3.org/1999/xhtml"><style>' +
    css.replace(/&/g, '&amp;').replace(/</g, '&lt;') +
    '</style>' +
    xml +
    '</div></foreignObject></svg>';
  const img = new Image();
  img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
  await img.decode();
  const cv = document.createElement('canvas');
  cv.width = Math.round(W * k);
  cv.height = Math.round(H * k);
  const cx = cv.getContext('2d');
  cx.fillStyle = '#fff';
  cx.fillRect(0, 0, cv.width, cv.height);
  cx.drawImage(img, 0, 0, cv.width, cv.height);
  const blob = await new Promise((res) => cv.toBlob(res, 'image/jpeg', 0.92));
  if (!blob) throw new Error('picture');
  return { data: new Uint8Array(await blob.arrayBuffer()), w: cv.width, h: cv.height };
}
/** The smallest PDF there is: one picture a page, each exactly A4. */
function pdfOf(pics, land) {
  const pw = land ? 841.89 : 595.28,
    ph = land ? 595.28 : 841.89;
  const enc = new TextEncoder();
  const parts = [],
    offs = [];
  let len = 0;
  const add = (x) => {
    const b = typeof x === 'string' ? enc.encode(x) : x;
    parts.push(b);
    len += b.length;
  };
  const obj = (n, body) => {
    offs[n] = len;
    add(n + ' 0 obj\n' + body + '\nendobj\n');
  };
  add('%PDF-1.4\n%âãÏÓ\n');
  const n = pics.length;
  obj(1, '<< /Type /Catalog /Pages 2 0 R >>');
  obj(2, '<< /Type /Pages /Count ' + n + ' /Kids [' + pics.map((_, i) => 3 + i * 3 + ' 0 R').join(' ') + '] >>');
  pics.forEach((p, i) => {
    const pg = 3 + i * 3,
      im = pg + 1,
      ct = pg + 2;
    obj(pg, '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ' + pw + ' ' + ph + '] /Resources << /XObject << /Im' + i + ' ' + im + ' 0 R >> >> /Contents ' + ct + ' 0 R >>');
    offs[im] = len;
    add(im + ' 0 obj\n<< /Type /XObject /Subtype /Image /Width ' + p.w + ' /Height ' + p.h + ' /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ' + p.data.length + ' >>\nstream\n');
    add(p.data);
    add('\nendstream\nendobj\n');
    const c = 'q ' + pw + ' 0 0 ' + ph + ' 0 0 cm /Im' + i + ' Do Q';
    obj(ct, '<< /Length ' + c.length + ' >>\nstream\n' + c + '\nendstream');
  });
  const xref = len,
    count = 3 + n * 3;
  let x = 'xref\n0 ' + count + '\n0000000000 65535 f \n';
  for (let i = 1; i < count; i++) x += String(offs[i]).padStart(10, '0') + ' 00000 n \n';
  add(x + 'trailer\n<< /Size ' + count + ' /Root 1 0 R /Info << /Title (CONVEX_TRACKER) /Producer (CONVEX_TRACKER) >> >>\nstartxref\n' + xref + '\n%%EOF\n');
  return new Blob(parts, { type: 'application/pdf' });
}
function a4FileName() {
  const base = String((Prt.doc && Prt.doc.file) || 'A4')
    .replace(/[–—]/g, '-')
    .replace(/[\\/:*?"<>|#%&{}$!'@+`=]+/g, ' ')
    .replace(/\s+/g, '_')
    .slice(0, 60);
  return 'ConvexBuild_' + base + '_' + todayISO() + '.pdf';
}
async function a4Blob() {
  const land = Prt.doc.orient === 'l';
  const W = Math.round((land ? 297 : 210) * MM * 100) / 100,
    H = Math.round((land ? 210 : 297) * MM * 100) / 100;
  const fcss = await fontCss();
  const css = fcss + PG_CSS;
  if (!(await fontsWarm(fcss))) throw new Error('fonts');
  const pgs = $$('#prt .pg');
  const k = pgs.length > 24 ? 1.5 : 2; // twice the screen's grain (192 dots an inch); a very long paper a little less
  const pics = [];
  for (const pg of pgs) pics.push(await pageJpeg(pg, css, W, H, k));
  // and a second look at the first sheet: drawn again, it must come out the same to the byte
  const again = await pageJpeg(pgs[0], css, W, H, k);
  if (again.data.length !== pics[0].data.length) {
    pics.length = 0;
    for (const pg of pgs) pics.push(await pageJpeg(pg, css, W, H, k));
  }
  return pdfOf(pics, land);
}
async function pdfA4(btn) {
  if (!Prt.doc || Prt.busy) return;
  if (Prt.pages.length > 60) return toast(Prt.pages.length + ' પાનાં છે — આટલી મોટી file માટે "Print / PDF સાચવો" વાપરો, કે સમયગાળો નાનો કરો');
  Prt.busy = true;
  const old = btn ? btn.innerHTML : '';
  if (btn) btn.innerHTML = icon('sync') + 'PDF બને છે…';
  try {
    const blob = await a4Blob();
    await saveFile(a4FileName(), blob, 'application/pdf');
  } catch (e) {
    console.error(e);
    toast('PDF file બની નહીં — "Print / PDF સાચવો" થી PDF સાચવો');
  }
  Prt.busy = false;
  if (btn) btn.innerHTML = old;
}
