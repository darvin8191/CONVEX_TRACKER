/* labourer */
function sheetLab(id, gid) {
  const g0 = gid ? gangOf(gid) : null;
  const l = id ? S.rec.get(id) : { n: '', k: 'L', s: g0 ? g0.s : UI.site, g: g0 ? g0.id : '', rates: [], ph: '', act: true };
  const isNew = !id;
  const mem = isMember();
  const rate = isNew ? '' : curRate(l);
  // his own gang is always in the list, also when it is counted by heads now or is stopped: a list without it would
  // show "no gang" and any Save of this form would take him (and his old hajri money) out of the gang
  const gs = gangsForSite(l.s || UI.site).filter((g) => g.id === l.g || (g.md !== 'count' && g.act !== false));
  const body =
    '<div class="fld"><label>નામ</label><input class="inp" id="l-n" value="' +
    esc(l.n) +
    '" placeholder="દા.ત. Vinod Meena" autofocus></div>' +
    // which gang he works in (a head-count gang has no names; a labourer of no gang is listed on his own)
    '<div class="fld"><label>ગેંગ</label><select class="inp" id="l-g"><option value="">— કોઈ ગેંગ નહીં (એકલો) —</option>' +
    gs.map((g) => '<option value="' + g.id + '"' + (l.g === g.id ? ' selected' : '') + '>' + esc(g.n) + ' · ' + esc(wkLabel(g.wk)) + '</option>').join('') +
    '</select></div>' +
    (l.k === 'G' ? '<div class="note">આ જૂનો "head-count" મજૂર છે. નવી ગેંગ માટે હાજરી → + ગેંગ → ગણતરીથી વાપરો.</div>' : '') +
    (mem
      ? '<div class="note">Bhav owner નક્કી કરશે.</div>'
      : '<div class="fld"><label>' +
    (isNew ? 'Bhav (₹ / દિવસ' + ')' : 'હાલનો bhav ₹' + NF.format(rate) + ' — નવો bhav (ખાલી = બદલવો નથી)') +
    '</label><input class="inp num" id="l-r" inputmode="decimal" value="" placeholder="' +
    (isNew ? '650' : NF.format(rate)) +
    '"></div>' +
        (!isNew && (l.rates || []).some((e) => e.r)
          ? '<div class="fld"><label>નવો bhav ક્યારથી</label><input class="inp" id="l-rf" type="date" value="' + todayISO() + '"></div>'
          : '') +
        (!isNew && l.s && usedBy(id)
          ? '<div class="fld"><label>Site</label><div class="note">' +
            esc(nameOf(l.s)) +
            ' — entries છે એટલે site બદલાતી નથી (હિસાબ site પ્રમાણે રહે). બીજી site પર કામ કરે તો ત્યાં નવો મજૂર ઉમેરો.</div></div>'
          : '<div class="fld"><label>Site</label><select class="inp" id="l-s">' +
            sites()
              .map((s) => '<option value="' + s.id + '"' + ((l.s || UI.site) === s.id ? ' selected' : '') + '>' + esc(s.n) + '</option>')
              .join('') +
            '</select></div>')) +
    '<div class="fld"><label>Phone (optional)</label><input class="inp" id="l-ph" inputmode="tel" value="' +
    esc(l.ph || '') +
    '"></div>' +
    (!isNew
      ? '<div class="tog"><span>Active (હાજરી list માં દેખાય)</span><button class="sw' +
        (l.act !== false ? ' on' : '') +
        '" id="l-act" data-on="' +
        (l.act !== false ? 1 : 0) +
        '"></button></div>'
      : '') +
    (!isNew && !mem && (l.rates || []).length
      ? '<div class="note">Bhav history: ' +
        l.rates
          .slice()
          .sort((a, b) => (a.f < b.f ? 1 : -1))
          .map((e) => fmtD(e.f, { year: true }) + ' → ₹' + NF.format(e.r))
          .join(' · ') +
        '</div>'
      : '') +
    '<div class="err" id="l-err"></div>';
  openSheet(
    isNew ? 'નવો મજૂર' : 'મજૂર edit',
    body,
    '<button class="btn pri grow" data-act="lab-save" data-id="' +
      (id || '') +
      '">Save</button>' +
      (!isNew && !mem ? '<button class="btn danger" data-act="lab-del" data-id="' + id + '">Delete</button>' : ''),
    {
      onMount(ov) {
        ov.addEventListener('click', (e) => {
          const b = e.target.closest('[data-k]');
          if (b) $$('[data-k]', ov).forEach((x) => x.classList.toggle('on', x === b));
          const sw = e.target.closest('#l-act');
          if (sw) {
            const on = sw.dataset.on === '1' ? 0 : 1;
            sw.dataset.on = on;
            sw.classList.toggle('on', !!on);
          }
        });
      },
    },
  );
}
function saveLab(id) {
  const ov = topSheet();
  const n = $('#l-n', ov).value.trim();
  if (!n) {
    $('#l-err', ov).textContent = 'નામ લખો';
    return;
  }
  const dup = sameName(labsAll(), n, id);
  if (dup && ov.dataset.dupOk !== n) {
    ov.dataset.dupOk = n; // a second tap on Save with the same name goes through
    $('#l-err', ov).textContent = '"' + dup.n + '" નામનો મજૂર પહેલેથી છે (' + ((siteOf(dup.s) || {}).n || '—') + '). એ જ હોય તો આ બંધ કરો; અલગ હોય તો નામમાં ગામ / અટક ઉમેરો. છતાં નોંધવો હોય તો ફરી Save દબાવો.';
    return;
  }
  const mem = isMember();
  const cur = id ? S.rec.get(id) : null;
  const k = cur ? cur.k || 'L' : 'L'; // new labourers are by name; a gang counted by heads is a gang now
  const rv = mem ? 0 : evalAmt($('#l-r', ov).value);
  const gsel = $('#l-g', ov);
  const gid = gsel ? gsel.value : cur ? cur.g || '' : '';
  const gg = gid ? gangOf(gid) : null;
  if (cur && (cur.g || '') !== gid && ov.dataset.gOk !== gid) {
    let used = false;
    for (const x of S.rec.values()) if (!x.x && x.l === cur.id && (x.t === 'att' || x.t === 'upad' || x.t === 'settle')) used = true;
    if (used) {
      ov.dataset.gOk = gid; // a second tap on Save goes through
      $('#l-err', ov).textContent =
        'ગેંગ બદલશો તો આ મજૂરની જૂની હાજરી અને ઉપાડ પણ નવી ગેંગના હિસાબમાં જશે — ભૂલ સુધારતા હો તો બરાબર. મજૂર ખરેખર બીજા ઠેકેદાર પાસે ગયો હોય તો આને બંધ કરી નવો મજૂર ઉમેરો. છતાં બદલવું હોય તો ફરી Save દબાવો.';
      return;
    }
  }
  const r = Object.assign({}, cur || { id: newId('l'), t: 'lab', rates: [] }, {
    n,
    k,
    s: gg ? gg.s : mem ? (cur ? cur.s : UI.site) : ($('#l-s', ov) || { value: cur ? cur.s : UI.site }).value || (cur ? cur.s : UI.site),
    ph: $('#l-ph', ov).value.trim(),
  });
  if (gid) r.g = gid;
  else delete r.g;
  r.rates = (r.rates || []).slice();
  if (mem) {
    if (!id) r.act = true;
    else {
      const sw0 = $('#l-act', ov);
      r.act = sw0 ? sw0.dataset.on === '1' : true;
    }
  } else if (!id) {
    if (!(rv >= 0)) {
      $('#l-err', ov).textContent = 'Bhav લખો (0 ચાલે)';
      return;
    }
    r.rates = [{ f: '2000-01-01', r: rv }];
    r.act = true;
  } else {
    if ($('#l-r', ov).value.trim()) {
      if (!(rv >= 0)) {
        $('#l-err', ov).textContent = 'Bhav ખોટો છે';
        return;
      }
      const fi = $('#l-rf', ov);
      if (!fi) r.rates = [{ f: '2000-01-01', r: rv }]; // first real bhav (a supervisor added him with 0): applies to all his days
      else {
        const f = fi.value || todayISO();
        r.rates = r.rates.filter((e) => e.f !== f);
        r.rates.push({ f, r: rv });
      }
    }
    const sw = $('#l-act', ov);
    r.act = sw ? sw.dataset.on === '1' : true;
  }
  putLocal(r, { silent: true });
  closeSheet();
  render();
  toast(id ? 'મજૂર update થયો' : 'મજૂર ઉમેરાયો');
}
function sheetLabDetail(id) {
  const l = S.rec.get(id);
  if (!l) return;
  if (isMember()) return can('att') ? sheetLab(id) : undefined; // no money details for a member
  const ym = UI.grid ? UI.ym : UI.date.slice(0, 7);
  const m = labStats(id, ym);
  const a = labStats(id);
  const g = l.g ? gangOf(l.g) : null;
  if (g && g.pm !== 'member') {
    // his money goes to the contractor, in the gang's one account: here only his hajri, to check
    const ov = openSheet(
      l.n,
      '<div class="kpis"><div class="kpi"><div class="l">' +
        fmtYM(ym) +
        ' હાજરી</div><div class="v num">' +
        num(m.days) +
        '</div></div><div class="kpi"><div class="l">એની હાજરીની રકમ</div><div class="v num">' +
        money(m.earned) +
        '</div></div></div><div class="note">' +
        esc(l.n) +
        ' "' +
        esc(g.n) +
        '" ગેંગમાં છે — એના પૈસા ઠેકેદારને, ગેંગના એક ખાતામાં ગણાય. ઉપાડ / હિસાબ ગેંગના પાના પરથી. bhav: ₹' +
        NF.format(curRate(l)) +
        ' / દિવસ</div>' +
        otLabList(id, ym) +
        '<div class="chipwrap"><button class="chip" data-act="lab-edit" data-l="' +
        id +
        '">Edit / bhav</button></div>',
      '',
      { a4: () => [['lab', 'મજૂર ખાતું', () => docLab(id)]] },
    );
    ov.kind = 'labdetail';
    return;
  }
  // what was still due before the open month: everything, less this month and less the months after it (the card of
  // an earlier month used to show a later month's due here)
  let later = 0,
    lastYm = ym;
  for (const r of S.rec.values()) if (!r.x && r.l === id && r.d && r.d.slice(0, 7) > lastYm) lastYm = r.d.slice(0, 7);
  for (let mm = addMonths(ym, 1); mm <= lastYm; mm = addMonths(mm, 1)) later += labStats(id, mm).baki;
  const prev = Math.round((a.baki - m.baki - later) * 100) / 100;
  const lim = upadLimit(id);
  const rows = [];
  for (const r of S.rec.values()) if (!r.x && r.l === id && (r.t === 'upad' || r.t === 'settle') && r.d.startsWith(ym)) rows.push(r);
  rows.sort((x, y) => (x.d < y.d ? 1 : -1));
  const body =
    '<div class="kpis"><div class="kpi"><div class="l">' +
    fmtYM(ym) +
    ' હાજરી</div><div class="v num">' +
    num(m.days) +
    '</div></div><div class="kpi"><div class="l">કમાણી</div><div class="v num">' +
    money(m.earned) +
    '</div></div><div class="kpi"><div class="l">ઉપાડ + ચૂકવ્યું</div><div class="v num upad">' +
    money(m.paid) +
    '</div></div><div class="kpi"><div class="l">પાછલું બાકી</div><div class="v num">' +
    money(prev) +
    '</div></div><div class="kpi"><div class="l">' +
    (a.baki < 0 ? 'વધારે અપાયા (કુલ)' : 'કુલ બાકી (આપવાનું)') +
    '</div><div class="v num ' +
    (a.baki >= 0 ? 'inc' : 'exp') +
    '">' +
    money(Math.abs(a.baki)) +
    '</div></div><div class="kpi"><div class="l">ઉપાડ limit (÷' +
    (settings().div || 2.5) +
    ')</div><div class="v num upad">' +
    money(lim.limit) +
    '</div></div></div>' +
    '<div class="chipwrap"><button class="chip" data-act="upad" data-l="' +
    id +
    '">+ ઉપાડ</button><button class="chip" data-act="settle" data-l="' +
    id +
    '">હિસાબ ચૂકવો (' +
    money(Math.max(0, a.baki)) +
    ')</button><button class="chip" data-act="lab-edit" data-l="' +
    id +
    '">Edit / bhav</button></div>' +
    (rows.length
      ? '<div class="list">' +
        rows
          .map(
            (r) =>
              '<button class="it" data-act="tx-edit" data-id="' +
              r.id +
              '"><div class="main"><div class="t1"><span class="tag upad">' +
              esc(TYPES[r.t].l) +
              '</span><span class="small mut num">' +
              fmtD(r.d) +
              '</span></div><div class="t2">' +
              esc(r.n || '') +
              ' · ' +
              esc(nameOf(r.p)) +
              ' ' +
              (r.m || '') +
              '</div></div><div class="amt num upad">' +
              money(r.a) +
              '</div></button>',
          )
          .join('') +
        '</div>'
      : '<div class="note">આ મહિને ઉપાડ નથી.</div>') +
    otLabList(id, ym) +
    '<div class="note">bhav: ₹' +
    NF.format(curRate(l)) +
    (l.k === 'G' ? ' / head-day' : ' / દિવસ') +
    ' · કુલ કમાણી ' +
    money(a.earned) +
    ' · કુલ ચૂકવ્યું ' +
    money(a.paid) +
    '</div>';
  const ov = openSheet(l.n, body, '', { a4: () => [['lab', 'મજૂર ખાતું', () => docLab(id)]] });
  ov.kind = 'labdetail';
}
