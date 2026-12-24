/* ---------- OT: how its hours count (single, one and a half, double, any ×, or half / one hajri whatever the hours) ---------- */
/**
 * What is kept in an attendance record: `oh` = the hours that COUNT (÷ hours per hajri = hajri), as it always was. So every
 * total, the Sheet and a device with an older version work it out right without knowing any of this. Where they are not
 * simply the hours worked, `om` tells how they were made:
 *     { h: 4, x: 2, o: 8 }   4 hours, counted double
 *     { h: 5, f: 1, o: 8 }   5 hours, one whole hajri whatever the hours (f: 0.5 = half)
 * `o` is the `oh` this note belongs to: an older version that changes `oh` alone leaves a note that no longer fits, and it
 * is not believed (those hours count once, as that version meant them). OT counted single has no note: it is written as it
 * always was. A gang counted by heads has both by skill: oh: {kar: 8}, om: {kar: {h: 4, x: 2, o: 8}}.
 * The way is written with each entry, so a change of the rule never re-prices a day that was filled before. Where the rule is
 * another way and the owner chose single all the same, the note says that too ({ h: 4, x: 1, o: 4 }), so that it is not taken
 * for OT that came from a supervisor's phone, which may not know the rule (see otOdd).
 */
const OT_X = [
  [1, 'સિંગલ', '×1'],
  [1.5, 'દોઢી', '×1½'],
  [2, 'ડબલ', '×2'],
];
const OT_F = [
  [0.5, 'અડધી હાજરી'],
  [1, 'આખી હાજરી'],
];
const OT_MAX = 10; // the largest × that can be written
const OT_OWNER = 'ફક્ત કલાક લખો. OT કેવી રીતે ગણવી તે માલિક નક્કી કરે છે.';
/** A way of counting, cleaned: {x: 2} or {f: 1}; whatever is not one of them is the plain {x: 1}. */
function otWay(w) {
  const f = Number(w && w.f),
    x = Number(w && w.x);
  if (OT_F.some((z) => z[0] === f)) return { f };
  return { x: x > 0 && x <= OT_MAX ? Math.round(x * 100) / 100 : 1 };
}
function otSame(a, b) {
  const p = otWay(a),
    q = otWay(b);
  return (p.f || 0) === (q.f || 0) && (p.x || 0) === (q.x || 0);
}
/** Its name: સિંગલ, દોઢી, ડબલ, ×2.5, આખી હાજરી. */
function otWayL(w) {
  const z = otWay(w);
  if (z.f) return OT_F.find((k) => k[0] === z.f)[1];
  return (OT_X.find((k) => k[0] === z.x) || [0, '×' + num(z.x)])[1];
}
/** Hajri in words short enough for a line: ½, 1, 1½, 0.31. */
function hjT(v) {
  return v === 0.5 ? '½' : v === 1.5 ? '1½' : v === 2.5 ? '2½' : num(v);
}
/** The OT of an attendance record (of one skill, `k`, of a gang counted by heads): { h: hours worked, w: the way they
 *  count, hj: the hajri they make }, or null when there is none. */
function otOf(a, k) {
  if (!a) return null;
  const by = k !== undefined;
  const oh = Number(by ? (a.oh || {})[k] : a.oh) || 0;
  if (!(oh > 0)) return null;
  const m = by ? (a.om || {})[k] : a.om;
  if (m && typeof m === 'object' && Math.abs((Number(m.o) || 0) - oh) < 0.0006) {
    const w = otWay(m),
      h = Number(m.h) || 0;
    if (h > 0 && w.f) return { h, w, hj: w.f };
    if (h > 0 && w.x !== 1) return { h, w, hj: oh / hpd() };
  }
  return { h: oh, w: { x: 1 }, hj: oh / hpd() };
}
/** Every OT of a record: one for a labourer, one a skill for a gang counted by heads: [{ k, h, w, hj }]. */
function otsOf(a) {
  if (!a || a.x) return [];
  const list = a.g && a.c ? attKeys(a).map((k) => [k, otOf(a, k)]) : [[undefined, otOf(a)]];
  return list.filter((x) => x[1]).map(([k, o]) => Object.assign({ k }, o));
}
/** Hours worked and the way they count → what is kept: { oh, om } (`om` only when it is not plain single; `sure`: single on
 *  purpose, against the rule: noted too). */
function otEnc(h, way, sure) {
  const w = otWay(way);
  h = Number(h) || 0;
  if (!(h > 0)) return { oh: 0 };
  if (!w.f && w.x === 1) return sure ? { oh: h, om: { h, x: 1, o: h } } : { oh: h };
  const o = Math.round((w.f ? w.f * hpd() : h * w.x) * 1000) / 1000; // three decimals: as fine as the Sheet keeps hours
  return { oh: o, om: Object.assign({ h }, w, { o }) };
}
/** Puts OT hours (as worked) into a record: a number, or { skill: hours } (skills not named keep theirs); 0 takes them out. */
function otPut(r, hours, way, sure) {
  if (hours && typeof hours === 'object') {
    const oh = Object.assign({}, r.oh && typeof r.oh === 'object' ? r.oh : {}),
      om = Object.assign({}, r.om && typeof r.om === 'object' ? r.om : {});
    for (const k of Object.keys(hours)) {
      const e = otEnc(hours[k], way, sure);
      if (e.oh > 0) oh[k] = e.oh;
      else delete oh[k];
      if (e.om) om[k] = e.om;
      else delete om[k];
    }
    if (Object.keys(oh).length) r.oh = oh;
    else delete r.oh;
    if (Object.keys(om).length) r.om = om;
    else delete r.om;
    return r;
  }
  const e = otEnc(hours, way, sure);
  if (e.oh > 0) r.oh = e.oh;
  else delete r.oh;
  if (e.om) r.om = e.om;
  else delete r.om;
  return r;
}
/** The way NEW OT counts: of a gang its own, else the one of the settings (labourers in no gang can have their own too). */
function otDefault(g) {
  const st = settings();
  const w = otWay((g ? g.otw : st.otl) || st.otw);
  return w.f && g && g.md === 'count' ? { x: 1 } : w; // heads have no "one hajri whatever the hours": the head count says it
}
/** Single, chosen by the owner where the rule is another way. */
function otSure(way, g) {
  return isOwner() && otSame(way, { x: 1 }) && !otSame(otDefault(g), { x: 1 });
}
/** Does this phone know how OT counts? A supervisor's does with a Sheet script of 1.6.3 or later; before that it is given the hours
 *  that count and nothing more, so it tells the hours alone, as it always did. */
function otKnown() {
  return isOwner() || verGE(S.meta.bv || '0', '1.6.3');
}
/** "4 ક. ડબલ = 1": the hours worked, how they count, the hajri they make. */
function otTxt(o) {
  if (!otKnown()) return num(o.h) + ' ક.';
  return num(o.h) + ' ક. ' + otWayL(o.w) + ' = ' + hjT(o.hj);
}
/** On the row's OT button: the hours, and under them the way when it is not single. */
function otBtn(o) {
  return '+' + num(o.h) + ' ક.' + (o.w.x === 1 ? '' : '<small>' + (o.w.f ? '= ' + hjT(o.w.f) : (OT_X.find((k) => k[0] === o.w.x) || [0, 0, '×' + num(o.w.x)])[2]) + '</small>');
}
/** The sum of one OT, step by step: "4 કલાક × 2 = 8 કલાક; 8 ÷ 8 = 1 હાજરી". */
function otSteps(h, way) {
  const w = otWay(way),
    n = hpd();
  if (w.f) return num(h) + ' કલાક, ' + otWayL(w) + ' = ' + hjT(w.f) + ' હાજરી (કલાક ગમે તેટલા હોય)';
  const o = otEnc(h, w).oh;
  return num(h) + ' કલાક' + (w.x === 1 ? '' : ' × ' + num(w.x) + ' = ' + num(o) + ' કલાક; ' + num(o)) + ' ÷ ' + num(n) + ' = ' + hjT(o / n) + ' હાજરી';
}
/** OT of many records added up by way: { n, h, hj, e, ways: [{ w, n, h, hj, e }] }. `e` = the part of the wage it makes
 *  (nothing on a day the gang is paid by measurement). */
function otSum(recs) {
  const by = new Map();
  const t = { n: 0, h: 0, hj: 0, e: 0 };
  for (const r of recs) {
    for (const o of otsOf(r)) {
      const key = (o.w.f ? 'f' + o.w.f : 'x' + o.w.x) + '';
      if (!by.has(key)) by.set(key, { w: o.w, n: 0, h: 0, hj: 0, e: 0 });
      const b = by.get(key);
      const rate = o.k === undefined ? rateOn(S.rec.get(r.l), r.d) : skillRateOn(gangOf(r.g), o.k, r.d);
      const e = earnCounts(r) ? o.hj * rate : 0;
      for (const x of [b, t]) {
        x.n++;
        x.h += o.h;
        x.hj += o.hj;
        x.e += e;
      }
    }
  }
  const tidy = (x) => Object.assign(x, { h: Math.round(x.h * 1000) / 1000, hj: Math.round(x.hj * 1e6) / 1e6, e: r2(x.e) });
  const rank = (w) => (w.f ? 100 + w.f : w.x);
  return Object.assign(tidy(t), { ways: [...by.values()].map(tidy).sort((a, b) => rank(a.w) - rank(b.w)) });
}
/** "સિંગલ: 8 ક. = 1 હાજરી · ડબલ: 28 ક. = 7 હાજરી" */
function otSumTxt(s) {
  return s.ways.map((x) => otWayL(x.w) + ': ' + num(x.h) + ' ક. = ' + hjT(x.hj) + ' હાજરી').join(' · ');
}

/* ----- choosing the way ----- */
/** The choice of the way, for a form: `way` is lit; `fixed` also offers half / one hajri whatever the hours. */
function otPickHtml(way, opts) {
  const o = opts || {};
  const w = way ? otWay(way) : null; // null: "as in the settings" is lit
  const own = w && (w.f || !OT_X.some((k) => k[0] === w.x)); // one of those under "બીજું"
  return (
    '<div class="chipwrap otw" id="ot-w">' +
    (o.follow ? '<button class="chip' + (w ? '' : ' on') + '" data-otx="s">Settings પ્રમાણે (' + otWayL(o.follow) + ')</button>' : '') +
    OT_X.map(([x, l, t]) => '<button class="chip' + (w && !w.f && w.x === x ? ' on' : '') + '" data-otx="' + x + '">' + l + ' <small>' + t + '</small></button>').join('') +
    '<button class="chip' + (own ? ' on' : '') + '" data-otx="o">બીજું</button></div>' +
    '<div id="ot-more"' +
    (own ? '' : ' hidden') +
    '><div class="row" style="margin-top:8px;align-items:center"><span>કલાક ×</span><input class="inp num" id="ot-x" inputmode="decimal" style="max-width:96px" placeholder="2.5" value="' +
    (own && !w.f ? num(w.x) : '') +
    '"></div>' +
    (o.fixed === false
      ? ''
      : '<div class="small mut" style="margin:8px 0 4px">અથવા કલાક ગમે તેટલા હોય, આટલી હાજરી ઉમેરાય:</div><div class="chipwrap">' +
        OT_F.map(([f, l]) => '<button class="chip' + (w && w.f === f ? ' on' : '') + '" data-otf="' + f + '">' + l + '</button>').join('') +
        '</div>') +
    '</div>'
  );
}
/** Makes the choice work in an open form; `then` runs after every change. */
function otPickOn(ov, then) {
  const chips = () => $$('#ot-w .chip', ov);
  ov.addEventListener('click', (e) => {
    const b = e.target.closest('[data-otx]'),
      f = e.target.closest('[data-otf]');
    if (!b && !f) return;
    ov.typed = true;
    if (b) {
      chips().forEach((x) => x.classList.toggle('on', x === b));
      $('#ot-more', ov).hidden = b.dataset.otx !== 'o';
      if (b.dataset.otx !== 'o') $$('[data-otf]', ov).forEach((x) => x.classList.remove('on'));
    } else {
      const on = !f.classList.contains('on');
      $$('[data-otf]', ov).forEach((x) => x.classList.toggle('on', x === f && on));
      if (on) $('#ot-x', ov).value = '';
    }
    then();
  });
  $('#ot-x', ov).addEventListener('input', () => {
    if ($('#ot-x', ov).value.trim()) $$('[data-otf]', ov).forEach((x) => x.classList.remove('on'));
    then();
  });
}
/** What is chosen: { w: way } ({ w: null }: as in the settings), or { err: why it cannot be used }. */
function otPicked(ov) {
  const b = $('#ot-w .chip.on', ov);
  if (!b) return { err: 'OT કેવી રીતે ગણવી તે પસંદ કરો' };
  if (b.dataset.otx === 's') return { w: null };
  if (b.dataset.otx !== 'o') return { w: otWay({ x: Number(b.dataset.otx) }) };
  const f = $('[data-otf].on', ov);
  if (f) return { w: otWay({ f: Number(f.dataset.otf) }) };
  const t = $('#ot-x', ov).value.trim();
  if (!t) return { err: 'કેટલા ગણી ગણવી તે લખો (દા.ત. 2.5)' + ($('[data-otf]', ov) ? ', અથવા અડધી / આખી હાજરી પસંદ કરો' : '') };
  const x = evalAmt(t);
  if (!(x > 0 && x <= OT_MAX)) return { err: 'કલાક × ખોટું છે: 0 થી મોટો, ' + OT_MAX + ' સુધીનો આંકડો લખો' + commaHint(t) };
  return { w: otWay({ x }) };
}

/* ----- OT of one labourer / of one skill of a gang on the open day ----- */
/** The line that keeps the chosen way for the gang (owner only), shown when it differs from the way new OT counts now. */
function otKeepHtml(g) {
  return '<div class="tog" id="ot-keep" hidden><span>' + (g ? '"' + esc(g.n) + '" માં' : 'ગેંગ વગરના મજૂરમાં') + ' હવેથી OT આ જ રીતે ગણવી</span><button class="sw" id="ot-ks" data-on="0" aria-label="હવેથી આ જ રીત"></button></div>';
}
function otKeepOn(ov) {
  ov.addEventListener('click', (e) => {
    const s = e.target.closest('#ot-ks');
    if (!s) return;
    const on = s.dataset.on === '1' ? 0 : 1;
    s.dataset.on = on;
    s.classList.toggle('on', !!on);
  });
}
/** Writes the way new OT of a gang (or of the labourers in no gang, or of all) counts from now on; null = as the settings. */
function otSetDefault(scope, way) {
  const put = (r, key) => {
    if (way) r[key] = Object.assign(otWay(way), { t: way.t || Date.now() }); // since when: see otOdd
    else delete r[key];
    putLocal(r, { silent: true });
  };
  if (scope && scope !== LOOSE) {
    const g = gangOf(scope);
    if (g) put(Object.assign({}, g), 'otw');
  } else put(Object.assign({}, settings()), scope === LOOSE ? 'otl' : 'otw');
}
/** OT hours of one labourer on the open day (added to his hajri: hours, by the chosen way, ÷ hours per hajri). */
function sheetOt(labId) {
  const l = S.rec.get(labId);
  const a = attOn(labId, UI.date);
  const o = otOf(a);
  const g = l.g ? gangOf(l.g) : null;
  const def = otDefault(g);
  const own = isOwner();
  const base = a ? Number(a.v) || 0 : 1;
  const rate = seeRates() && !(g && gangBasisOn(g, UI.date) === 'mapa') ? rateOn(l, UI.date) : 0; // paid by measurement: hajri only
  openSheet(
    l.n + ' — OT કલાક',
    '<div class="fld"><label>' +
      fmtD(UI.date, { day: true }) +
      ' — વધારાના કલાક (' +
      hpd() +
      ' કલાક = 1 હાજરી)</label><input class="inp amt num" id="ot-h" inputmode="decimal" value="' +
      (o ? o.h : '') +
      '" placeholder="0" autofocus></div><div class="chips">' +
      [1, 2, 3, 4, 6, 8].map((x) => '<button class="chip" data-oth="' + x + '">' + x + '</button>').join('') +
      '</div>' +
      // how it counts is the owner's to say; a supervisor's OT follows the way that was set for the gang
      (own ? '<div class="fld"><label>OT કેવી રીતે ગણવી</label>' + otPickHtml(o ? o.w : def) + '</div>' : '') +
      '<div class="note" id="ot-calc" aria-live="polite"></div>' +
      (own ? otKeepHtml(g) : '') +
      '<div class="small mut">' +
      (a ? 'હાજરી ' + num(a.v) + ' રહેશે, ઉપર OT ઉમેરાશે. 0 લખો તો OT નીકળી જશે.' : 'હાજરી ભરેલી નથી — કલાક લખો તો P (1) + OT નોંધાશે. 0 કે ખાલી રાખો તો કંઈ નહીં નોંધાય.') +
      '</div><div class="err" id="ot-err"></div>',
    '<button class="btn pri grow" data-act="atth-save" data-l="' + labId + '">Save</button>',
    {
      onMount(ov) {
        ov.way = o ? o.w : def; // a supervisor has no choice: an entry keeps its way, a new one takes the rule his phone knows
        const calc = () => {
          const p = own ? otPicked(ov) : { w: ov.way };
          const h = evalAmt($('#ot-h', ov).value || '0');
          const ok = !p.err && h > 0 && h <= 24;
          const hj = ok ? (p.w.f ? p.w.f : otEnc(h, p.w).oh / hpd()) : 0;
          $('#ot-calc', ov).innerHTML = !otKnown()
            ? OT_OWNER
            : p.err
            ? esc(p.err)
            : !ok
              ? 'OT ' + esc(otWayL(p.w)) + ' ગણાશે. કલાક લખો એટલે ગણતરી અહીં દેખાશે.'
              : '<b>' + esc(otSteps(h, p.w)) + '</b><br>દિવસની કુલ હાજરી: ' + hjT(base) + ' + ' + hjT(hj) + ' = <b>' + hjT(Math.round((base + hj) * 1e6) / 1e6) + '</b>' + (rate ? ' · ' + money((base + hj) * rate) : '');
          const k = $('#ot-keep', ov);
          if (k) {
            k.hidden = !!p.err || otSame(p.w, def);
            if (k.hidden) {
              const s = $('#ot-ks', ov);
              s.dataset.on = 0;
              s.classList.remove('on');
            }
          }
          $('#ot-err', ov).textContent = '';
        };
        ov.addEventListener('click', (e) => {
          const b = e.target.closest('[data-oth]');
          if (!b) return;
          $('#ot-h', ov).value = b.dataset.oth;
          calc();
        });
        $('#ot-h', ov).addEventListener('input', calc);
        if (own) {
          otPickOn(ov, calc);
          otKeepOn(ov);
        }
        calc();
      },
    },
  );
}
function saveOt(labId) {
  const ov = topSheet();
  const h = evalAmt($('#ot-h', ov).value || '0');
  if (!(h >= 0 && h <= 24)) return void toast('OT કલાક 0 થી 24 વચ્ચે લખો');
  const a = attOn(labId, UI.date);
  if (!a && !h) {
    closeSheet();
    return void toast('કંઈ નોંધાયું નથી: OT 0 છે અને હાજરી ભરેલી નથી');
  }
  const p = $('#ot-w', ov) ? otPicked(ov) : { w: ov.way };
  if (p.err && h) return void ($('#ot-err', ov).textContent = p.err);
  const ks = $('#ot-ks', ov);
  const l = S.rec.get(labId);
  const g = l && l.g ? gangOf(l.g) : null;
  if (ks && ks.dataset.on === '1' && !p.err) otSetDefault(g ? g.id : LOOSE, p.w);
  closeSheet();
  setAtt(labId, a ? a.v : 1, h, p.w);
}
/** Head count or OT hours of one skill of a gang on the open day. */
function sheetGangNum(gid, k, ot) {
  const g = gangOf(gid);
  const sk = gangSkills(g).find((x) => x.k === k) || { l: k };
  const a = gangAttOn(gid, UI.date);
  const o = ot ? otOf(a, k) : null;
  const cur = ot ? (o ? o.h : '') : a ? (a.c || {})[k] : '';
  const def = otDefault(g);
  const own = isOwner();
  const rate = seeRates() && gangBasisOn(g, UI.date) !== 'mapa' ? skillRateOn(g, k, UI.date) : 0;
  openSheet(
    g.n + ' — ' + sk.l + (ot ? ' OT' : ''),
    '<div class="fld"><label>' +
      fmtD(UI.date, { day: true }) +
      (ot ? ' — બધાના મળીને OT કલાક (' + hpd() + ' કલાક = 1 હાજરી)' : ' — કેટલા આવ્યા (6.5 ચાલે)') +
      '</label><input class="inp amt num" id="gn-v" inputmode="decimal" value="' +
      (cur == null ? '' : cur) +
      '" placeholder="0" autofocus></div>' +
      (ot
        ? (own ? '<div class="fld"><label>OT કેવી રીતે ગણવી</label>' + otPickHtml(o ? o.w : def, { fixed: false }) + '</div>' : '') +
          '<div class="note" id="ot-calc" aria-live="polite"></div>' +
          (own ? otKeepHtml(g) : '') +
          '<div class="err" id="ot-err"></div>'
        : ''),
    '<button class="btn pri grow" data-act="gcnt-save" data-g="' + gid + '" data-k="' + esc(k) + '" data-ot="' + (ot ? 1 : '') + '">Save</button>',
    ot
      ? {
          onMount(ov) {
            ov.way = o ? o.w : def;
            const calc = () => {
              const p = own ? otPicked(ov) : { w: ov.way };
              const h = evalAmt($('#gn-v', ov).value || '0');
              $('#ot-calc', ov).innerHTML = !otKnown()
                ? OT_OWNER
                : p.err
                ? esc(p.err)
                : !(h > 0)
                  ? 'OT ' + esc(otWayL(p.w)) + ' ગણાશે. બધાના મળીને કલાક લખો (દા.ત. 2 જણ × 3 કલાક = 6).'
                  : '<b>' + esc(otSteps(h, p.w)) + '</b>' + (rate ? ' · ' + money((otEnc(h, p.w).oh / hpd()) * rate) : '');
              const kp = $('#ot-keep', ov);
              if (kp) {
                kp.hidden = !!p.err || otSame(p.w, def);
                if (kp.hidden) {
                  const s = $('#ot-ks', ov);
                  s.dataset.on = 0;
                  s.classList.remove('on');
                }
              }
              $('#ot-err', ov).textContent = '';
            };
            $('#gn-v', ov).addEventListener('input', calc);
            if (own) {
              otPickOn(ov, calc);
              otKeepOn(ov);
            }
            calc();
          },
        }
      : undefined,
  );
}
function saveGangNum(gid, k, ot) {
  const ov = topSheet();
  const v = evalAmt($('#gn-v', ov).value || '0');
  if (!(v >= 0 && v <= (ot ? 9999 : 999))) return void toast(ot ? 'OT કલાક 0 થી 9999 વચ્ચે લખો' : 'સંખ્યા 0 થી 999 વચ્ચે લખો');
  let w;
  if (ot) {
    const p = $('#ot-w', ov) ? otPicked(ov) : { w: ov.way };
    if (p.err && v) return void ($('#ot-err', ov).textContent = p.err);
    const ks = $('#ot-ks', ov);
    if (ks && ks.dataset.on === '1' && !p.err) otSetDefault(gid, p.w);
    w = p.w;
  }
  closeSheet();
  stepGang(gid, k, 0, v, ot, w);
}

/* ----- the rule: how OT counts from now on, and OT that is filled already ----- */
/** The attendance records with OT that a rule speaks of: one gang, the labourers in no gang, or ('') all that follow the settings. */
function otRecs(scope, from) {
  const st = settings();
  const out = [];
  for (const r of S.rec.values()) {
    if (r.x || r.t !== 'att' || (from && r.d < from) || !otsOf(r).length) continue;
    const g = crewGang(r);
    if (scope === LOOSE ? g : scope ? !g || g.id !== scope : (g ? g.otw : st.otl)) continue;
    out.push(r);
  }
  return out;
}
/** OT that somebody else's phone filled after the rule was set, and that counts single though the rule is another way: a
 *  supervisor's phone writes it so as long as it does not know the rule. The owner sees how many, and counts them in one go. */
function otOdd(scope) {
  const st = settings();
  const g = scope && scope !== LOOSE ? gangOf(scope) : null;
  const rule = (g ? g.otw : scope === LOOSE ? st.otl : null) || st.otw;
  if (!isOwner() || !rule || otSame(scope ? otDefault(g) : rule, { x: 1 })) return [];
  return otRecs(scope).filter((r) => r.by && r.by !== myUid() && (r.u || 0) > (rule.t || 0) && !r.om);
}
/** A record from the Sheet that has lost the note of how its OT was counted: a supervisor changed something else in it, and a Sheet
 *  script older than 1.6.3 keeps of his records only what it knows. Where the hours that count are the same as they were here, the
 *  note still fits and is put back (no figure changes by it); without it those hours would look like hours worked. */
function otKeepNote(r, old) {
  if (!r || r.t !== 'att' || r.om || !old || !old.om || !r.oh) return r;
  if (!r.g) {
    if (r.oh === old.oh) r.om = old.om;
    return r;
  }
  const om = {};
  for (const k of Object.keys(old.om)) if (r.oh[k] && r.oh[k] === (old.oh || {})[k]) om[k] = old.om[k];
  if (Object.keys(om).length) r.om = om;
  return r;
}
/** "1 હાજરી = કેટલા કલાક" was changed: OT kept as half / one hajri whatever the hours is written again, so that it still is that. */
function otRehours() {
  for (const r of [...S.rec.values()]) {
    if (r.x || r.t !== 'att' || r.g) continue;
    const o = otOf(r);
    if (o && o.w.f && otEnc(o.h, o.w).oh !== r.oh) putLocal(otPut(Object.assign({}, r), o.h, o.w), { silent: true });
  }
}
/** The same records with their OT counted `way`: only those that change, [{ r: as it is, n: as it would be }]. */
function otRecount(recs, way) {
  const out = [];
  for (const r of recs) {
    const n = Object.assign({}, r);
    let ch = false;
    if (r.g && r.c) {
      const hours = {};
      for (const o of otsOf(r))
        if (!otSame(o.w, way.f ? { x: 1 } : way)) {
          hours[o.k] = o.h;
          ch = true;
        }
      if (ch) otPut(n, hours, way.f ? { x: 1 } : way); // heads have no "one hajri whatever the hours"
    } else {
      const o = otOf(r);
      if (!otSame(o.w, way)) {
        otPut(n, o.h, way);
        ch = true;
      }
    }
    if (ch) out.push({ r, n });
  }
  return out;
}
function otScopeName(scope) {
  return scope === LOOSE ? 'ગેંગ વગરના મજૂર' : scope && gangOf(scope) ? gangOf(scope).n : 'બધી ગેંગ';
}
/** The last day an account of these was settled (paid off): counting older days again changes what is due. */
function otSettled(scope) {
  let d = '';
  for (const r of S.rec.values()) {
    if (r.x || r.t !== 'settle') continue;
    const g = crewGang(r);
    if (scope === LOOSE ? g : scope ? !g || g.id !== scope : false) continue;
    if (r.d > d) d = r.d;
  }
  return d;
}
/** `way`: lit when it opens (asked for in a line to the helper), instead of the rule as it stands. */
function sheetOtWay(scope, way) {
  const all = !scope;
  const g = scope && scope !== LOOSE ? gangOf(scope) : null;
  if (!isOwner() || (scope && scope !== LOOSE && !g)) return;
  const st = settings();
  const own = way || (g ? g.otw : scope === LOOSE ? st.otl : st.otw);
  const cur = own ? otWay(own) : all ? { x: 1 } : null;
  const last = otSettled(scope);
  const month = todayISO().slice(0, 7) + '-01';
  const mine = all ? gangsAll().filter((x) => x.otw && x.act !== false) : [];
  const odd = way ? [] : otOdd(scope);
  openSheet(
    'OT ગણવાની રીત — ' + otScopeName(scope),
    '<div class="fld"><label>નવી OT ભરતાં આ રીત આવશે</label>' +
      otPickHtml(cur, { follow: all ? null : otWay(st.otw), fixed: !(g && g.md === 'count') }) +
      '</div><div class="note" id="ot-calc" aria-live="polite"></div>' +
      (all && mine.length ? '<div class="small mut">પોતાની રીત રાખેલી ગેંગ આમાં નહીં આવે: ' + mine.map((x) => esc(x.n) + ' (' + otWayL(x.otw) + ')').join(', ') + '</div>' : '') +
      '<div class="fld" style="margin-top:12px"><label>પહેલાં ભરેલી OT</label><div class="chipwrap" id="ot-old">' +
      (odd.length ? '<button class="chip on" data-otd="odd">બીજાના phone થી આવેલી, સિંગલ ગણાયેલી (' + odd.length + ')</button>' : '') +
      '<button class="chip' +
      (odd.length ? '' : ' on') +
      '" data-otd="">એમ ના એમ રહે</button><button class="chip" data-otd="' +
      month +
      '">આ મહિનાથી</button>' +
      (last ? '<button class="chip" data-otd="' + addDays(last, 1) + '">છેલ્લા હિસાબ (' + fmtD(last) + ') પછીથી</button>' : '') +
      '<button class="chip" data-otd="2000-01-01">શરૂઆતથી</button><button class="chip" data-otd="?">તારીખથી…</button></div><input class="inp" type="date" id="ot-from" style="margin-top:8px" value="' +
      month +
      '" hidden></div><div id="ot-prev"></div><div class="err" id="ot-err"></div>',
    '<button class="btn pri grow" id="ot-go" data-act="ot-way-save" data-scope="' + esc(scope || '') + '">Save</button>',
    {
      onMount(ov) {
        const redo = () => {
          const p = otPicked(ov);
          const w = p.err ? null : p.w || otWay(st.otw);
          $('#ot-calc', ov).innerHTML = p.err ? esc(p.err) : 'દા.ત. ' + esc(otSteps(4, w));
          $('#ot-err', ov).textContent = '';
          const from = otOldFrom(ov);
          const list = w && from ? otRecount(from === 'odd' ? odd : otRecs(scope, from), w) : [];
          ov.list = list;
          $('#ot-prev', ov).innerHTML = !from || !w ? '' : otPreview(list, scope, from);
          $('#ot-go', ov).textContent = list.length ? 'Save અને ' + list.length + ' OT ફરી ગણો' : 'Save';
        };
        otPickOn(ov, redo);
        ov.addEventListener('click', (e) => {
          const b = e.target.closest('[data-otd]');
          if (!b) return;
          ov.typed = true;
          $$('#ot-old .chip', ov).forEach((x) => x.classList.toggle('on', x === b));
          $('#ot-from', ov).hidden = b.dataset.otd !== '?';
          redo();
        });
        $('#ot-from', ov).addEventListener('input', redo);
        redo();
      },
    },
  );
}
function otOldFrom(ov) {
  const v = ($('#ot-old .chip.on', ov) || { dataset: {} }).dataset.otd || '';
  return v === '?' ? $('#ot-from', ov).value : v;
}
/** What counting them again would do: how many, hajri and wage before and after. */
function otPreview(list, scope, from) {
  if (!list.length) return '<div class="note">આ તારીખથી બદલવા જેવી OT નથી.</div>';
  const sum = (key) => {
    let h = 0,
      e = 0;
    for (const x of list) {
      h += attHajri(x[key]);
      if (earnCounts(x[key])) e += attEarn(x[key]);
    }
    return { h: Math.round(h * 1e6) / 1e6, e: r2(e) };
  };
  const a = sum('r'),
    b = sum('n');
  const hours = list.reduce((t, x) => t + otsOf(x.r).reduce((s, o) => s + o.h, 0), 0);
  const last = otSettled(scope);
  const first = list.reduce((d, x) => (!d || x.r.d < d ? x.r.d : d), '');
  const diff = r2(b.e - a.e);
  return (
    '<div class="note"><b>' +
    list.length +
    ' OT (' +
    num(hours) +
    ' કલાક) ફરી ગણાશે</b>, ' +
    fmtD(first) +
    ' થી<br>એ દિવસોની હાજરી ' +
    num(a.h) +
    ' → <b>' +
    num(b.h) +
    '</b>' +
    (a.e || b.e ? ' · મજૂરી ' + money(a.e) + ' → <b>' + money(b.e) + '</b>' + (diff ? ' (' + money(diff, true) + ')' : '') : '. મજૂરી બદલાશે નહીં: એ દિવસો માપ પ્રમાણે ચૂકવાય છે.') +
    '<div class="small" style="margin-top:6px">' +
    list
      .slice()
      .sort((x, y) => (x.r.d < y.r.d ? 1 : -1))
      .slice(0, 5)
      .map((x) => fmtD(x.r.d) + ' ' + esc(nameOf(x.r.l || x.r.g)) + ': ' + otsOf(x.r).map((o) => esc(num(o.h) + ' ક. ' + otWayL(o.w))).join(', '))
      .join('<br>') +
    (list.length > 5 ? '<br>અને બીજા ' + (list.length - 5) : '') +
    '</div></div>' +
    (last && first <= last ? '<div class="warn">⚠ ' + fmtD(last) + ' એ હિસાબ ચૂકવ્યો છે. એ પહેલાંના દિવસ ફરી ગણશો તો બાકી બદલાશે.</div>' : '')
  );
}
function saveOtWay(scope) {
  const ov = topSheet();
  const p = otPicked(ov);
  if (p.err) return void ($('#ot-err', ov).textContent = p.err);
  if (($('#ot-old .chip.on', ov) || { dataset: {} }).dataset.otd === '?' && !$('#ot-from', ov).value) return void ($('#ot-err', ov).textContent = 'કઈ તારીખથી તે લખો');
  const st = settings();
  const g = scope && scope !== LOOSE ? gangOf(scope) : null;
  const was = g ? g.otw : scope === LOOSE ? st.otl : st.otw; // the rule before, for UNDO
  const way = p.w || (scope ? null : { x: 1 });
  const list = (ov.list || []).filter((x) => S.rec.get(x.r.id) === x.r); // as they stood when the figures were shown
  const same = way ? (was ? otSame(was, way) : !scope && otSame(null, way)) : !was;
  if (!same) otSetDefault(scope, way);
  for (const x of list) putLocal(x.n, { silent: true });
  closeSheet();
  otLabels();
  render();
  if (same && !list.length) return void toast('OT: ' + otWayL(way || st.otw) + ', પહેલાંની જેમ');
  toast('OT હવેથી ' + otWayL(way || st.otw) + (list.length ? ' · ' + list.length + ' OT ફરી ગણાઈ' : ''), () => {
    if (!same) otSetDefault(scope, was || null);
    for (const x of list) {
      const now = S.rec.get(x.r.id);
      if (now && now.u === x.n.u) putLocal(Object.assign({}, x.r), { silent: true }); // not one that was changed since
    }
    otLabels();
    render();
    toast('Undo થયું');
  });
}
/** The way's name on a button of a sheet that is still open below (Settings). */
function otLabels() {
  for (const b of $$('[data-otlab]')) b.textContent = 'OT: ' + otWayL(settings().otw) + ' ›';
}
/** The chip on a gang's page that tells the way, and opens it (the owner). */
function otChip(scope) {
  if (!isOwner()) return '';
  const odd = otOdd(scope).length;
  return '<button class="chip" data-act="ot-way" data-scope="' + esc(scope) + '">OT: ' + otWayL(otDefault(scope === LOOSE ? null : gangOf(scope))) + (odd ? ' · ⚠ ' + odd + ' સિંગલ' : '') + '</button>';
}

/* ----- how it was counted, told ----- */
/** Under the month grid: the month's OT of what the grid shows, by way. */
function otGridNote(site, ym, scope) {
  if (!otKnown()) return '';
  const s = otSum(
    [...S.rec.values()].filter((r) => {
      if (r.x || r.t !== 'att' || r.s !== site.id || !r.d.startsWith(ym)) return false;
      const g = crewGang(r);
      return !scope || (scope === LOOSE ? !g : !!g && g.id === scope);
    }),
  );
  return s.n ? '<div class="note" id="ot-note"><b>OT કેવી રીતે ગણાઈ</b> (ઉપરની હાજરીમાં આવી ગઈ છે): ' + esc(otSumTxt(s)) + '</div>' : '';
}
/** A labourer's OT of a month, day by day: hours, how they count, what they make. */
function otLabList(id, ym) {
  if (!otKnown()) return '';
  const rs = [];
  for (const r of S.rec.values()) if (!r.x && r.t === 'att' && r.l === id && r.d.startsWith(ym) && otOf(r)) rs.push(r);
  if (!rs.length) return '';
  rs.sort((a, b) => (a.d < b.d ? 1 : -1));
  const s = otSum(rs);
  return (
    '<details class="otd"><summary style="cursor:pointer;font-weight:600;min-height:44px;display:flex;align-items:center">OT ' +
    fmtYM(ym) +
    ': ' +
    num(s.h) +
    ' ક. = ' +
    hjT(s.hj) +
    ' હાજરી</summary><div class="list">' +
    rs
      .map((r) => {
        const o = otOf(r);
        return (
          '<button class="it" data-act="ot-day" data-d="' +
          r.d +
          '"><div class="main"><div class="t1">' +
          fmtD(r.d, { day: true }) +
          '</div><div class="t2">OT ' +
          esc(otTxt(o)) +
          ' હાજરી · દિવસની કુલ ' +
          hjT(attHajri(r)) +
          '</div></div><span class="mut">›</span></button>'
        );
      })
      .join('') +
    '</div></details>'
  );
}
/** Report → મજૂરી: the month's OT, a line for each gang (or labourer in no gang) and way. */
function otReportCard(sid, ym) {
  if (!otKnown()) return '';
  const by = new Map();
  for (const r of S.rec.values()) {
    if (r.x || r.t !== 'att' || (sid && r.s !== sid) || !r.d.startsWith(ym) || !otsOf(r).length) continue;
    const g = crewGang(r);
    const k = g ? g.id : r.l;
    if (!by.has(k)) by.set(k, []);
    by.get(k).push(r);
  }
  if (!by.size) return '';
  const rows = [...by].map(([k, rs]) => ({ n: nameOf(k), s: otSum(rs) })).sort((a, b) => b.s.hj - a.s.hj || (a.n < b.n ? -1 : 1));
  const all = otSum([].concat(...by.values()));
  const rates = seeRates();
  return (
    '<div class="card" id="ot-rep"><h2>OT કેવી રીતે ગણાઈ — ' +
    fmtYM(ym) +
    '</h2><div class="scrollx" style="border:0"><table class="rep"><thead><tr><th>નામ</th><th class="r">કલાક</th><th class="r">હાજરી</th>' +
    (rates ? '<th class="r">મજૂરી</th>' : '') +
    '</tr></thead><tbody>' +
    rows
      .map((x) =>
        x.s.ways
          .map(
            (w) =>
              '<tr><td>' +
              esc(x.n) +
              '<div class="small mut">' +
              esc(otWayL(w.w)) +
              (w.w.f ? '' : ' · ' + num(w.h) + (w.w.x === 1 ? '' : ' × ' + num(w.w.x)) + ' ÷ ' + num(hpd())) +
              '</div></td><td class="r num">' +
              num(w.h) +
              '</td><td class="r num">' +
              num(w.hj) +
              '</td>' +
              (rates ? '<td class="r num">' + money(w.e) + '</td>' : '') +
              '</tr>',
          )
          .join(''),
      )
      .join('') +
    '<tr><td style="font-weight:700">કુલ</td><td class="r num" style="font-weight:700">' +
    num(all.h) +
    '</td><td class="r num" style="font-weight:700">' +
    num(all.hj) +
    '</td>' +
    (rates ? '<td class="r num" style="font-weight:700">' + money(all.e) + '</td>' : '') +
    '</tr></tbody></table></div><div class="small mut">આ હાજરી અને મજૂરી ઉપરના હિસાબમાં આવી ગયેલી છે; અહીં ફક્ત OT નો ભાગ છે.</div></div>'
  );
}
/** The foot of the day paper: how the hours became hajri, for the ways that are on it. */
function otRuleTxt(ways) {
  const more = ways
    .filter((w) => w.f || w.x !== 1)
    .map((w) => (w.f ? otWayL(w) + ' = કલાક ગમે તેટલા, ' + hjT(w.f) + ' હાજરી' : otWayL(w) + ' = કલાક × ' + num(w.x)));
  return 'OT કલાક ÷ ' + hpd() + ' હાજરીમાં ઉમેરાય' + (more.length ? ' (' + more.join(', ') + ')' : '') + '.';
}
/** On an account paper: its OT, day by day (a labourer) or month by month (a gang), a line for each way. */
function otBlocks(blocks, recs, days) {
  if (!recs.length || !otKnown()) return;
  const by = new Map();
  for (const r of recs) {
    const k = days ? r.d : r.d.slice(0, 7);
    if (!by.has(k)) by.set(k, []);
    by.get(k).push(r);
  }
  const all = otSum(recs);
  const rows = [];
  for (const k of [...by.keys()].sort()) for (const w of otSum(by.get(k)).ways) rows.push({ c: [days ? fmtDY(k) : fmtYM(k), otWayL(w.w) + (w.w.f ? '' : ' (કલાક' + (w.w.x === 1 ? '' : ' × ' + num(w.w.x)) + ' ÷ ' + num(hpd()) + ')'), { t: num(w.h), a: 'r' }, { t: num(w.hj), a: 'r' }, w.e] });
  rows.push({ cls: 'tot', c: [{ t: 'કુલ', span: 2 }, { t: num(all.h), a: 'r' }, { t: num(all.hj), a: 'r' }, all.e] });
  blocks.push({ k: 'h', o: 'ot', text: 'OT કેવી રીતે ગણાઈ', small: 'ઉપરની હાજરી અને કમાણીમાં આવી ગઈ છે' });
  blocks.push({
    k: 'table',
    o: 'ot',
    cols: [{ l: days ? 'તારીખ' : 'મહિનો', w: 30, cls: 'nw' }, { l: 'રીત', w: 70 }, { l: 'OT કલાક', w: 26, a: 'r' }, { l: 'હાજરી', w: 26, a: 'r' }, { l: 'મજૂરી ₹', w: 34, a: 'r', k: 'm' }],
    rows,
  });
}
