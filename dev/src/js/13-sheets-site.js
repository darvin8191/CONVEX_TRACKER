/* site switcher */
function sheetSites() {
  const list = sites(true);
  const rows = list
    .map((s) => {
      const c = siteCol(s);
      const sm = siteSummary(s.id, todayISO().slice(0, 7));
      return (
        '<button data-act="site-pick" data-id="' +
        s.id +
        '"><span class="code" style="background:' +
        c.bg +
        ';color:' +
        c.fg +
        '">' +
        esc(s.code || '•') +
        '</span><div class="grow" style="min-width:0"><div style="font-weight:700">' +
        esc(s.n) +
        (s.st === 'closed' ? ' <span class="small mut">(closed)</span>' : '') +
        '</div>' +
        (isMember() ? '' : '<div class="small mut num">આ મહિને ખર્ચ ' + money(sm.out) + '</div>') +
        '</div>' +
        (UI.site === s.id ? '<span class="inc">✓</span>' : '') +
        '</button>'
      );
    })
    .join('');
  openSheet(
    'Site પસંદ કરો',
    '<div class="sitelist">' +
      rows +
      (isMember()
        ? list.length
          ? ''
          : '<div class="note">Owner એ હજી કોઈ site આપી નથી.</div>'
        : '<button data-act="site-pick" data-id=""><span class="code" style="background:var(--neu-bg)">ALL</span><div class="grow"><div style="font-weight:700">બધી sites</div><div class="small mut">રિપોર્ટ અને ખર્ચ બધી sites નો</div></div>' +
          (!UI.site ? '<span class="inc">✓</span>' : '') +
          '</button>') +
      '</div>',
    isMember()
      ? ''
      : '<button class="btn grow" data-act="site-new">+ નવી site</button>' +
          (UI.site ? '<button class="btn" data-act="site-edit" data-id="' + UI.site + '">Edit</button>' : ''),
  );
}
function sheetSite(id) {
  const s = id ? S.rec.get(id) : { n: '', code: '', col: sites(true).length % 8, cl: '', st: 'active' };
  const isNew = !id;
  const body =
    '<div class="fld"><label>Site નું નામ</label><input class="inp" id="s-n" value="' +
    esc(s.n) +
    '" placeholder="દા.ત. GETCO Sankhari 66kV" autofocus></div>' +
    '<div class="fld"><label>ટૂંકો code (2–4 અક્ષર, chip માં દેખાશે)</label><input class="inp" id="s-code" value="' +
    esc(s.code) +
    '" placeholder="SNK" maxlength="4" style="text-transform:uppercase"></div>' +
    '<div class="fld"><label>રંગ</label><div class="colpick" id="s-col">' +
    SITE_COLS.map(
      (c, i) =>
        '<button data-col="' +
        i +
        '" class="' +
        (i === (s.col || 0) ? 'on' : '') +
        '" style="background:' +
        c[0] +
        '" aria-label="રંગ ' +
        (i + 1) +
        '"></button>',
    ).join('') +
    '</div></div>' +
    '<div class="fld"><label>ક્લાયન્ટ / કામ (optional)</label><input class="inp" id="s-cl" value="' +
    esc(s.cl || '') +
    '" placeholder="GETCO / UGVCL / private"></div>' +
    (!isNew
      ? '<div class="fld"><label>હિસાબ બંધ તારીખ — supervisor આ તારીખ સુધીનું કંઈ બદલી કે ઉમેરી ન શકે</label><div class="row"><input class="inp grow" id="s-lk" type="date" value="' +
        esc(s.lk || '') +
        '" max="' +
        todayISO() +
        '"><button class="chip" data-lk="' +
        addDays(todayISO(), -1) +
        '">ગઈકાલ સુધી</button><button class="chip" data-lk="">ખાલી</button></div></div>' +
        '<div class="tog"><span>Site ચાલુ છે</span><button class="sw' +
        (s.st !== 'closed' ? ' on' : '') +
        '" id="s-st" data-on="' +
        (s.st !== 'closed' ? 1 : 0) +
        '" aria-label="status"></button></div>'
      : '') +
    '<div class="err" id="s-err"></div>';
  openSheet(
    isNew ? 'નવી site' : 'Site edit',
    body,
    '<button class="btn pri grow" data-act="site-save" data-id="' +
      (id || '') +
      '">Save</button>' +
      (!isNew ? '<button class="btn danger" data-act="site-del" data-id="' + id + '">Delete</button>' : ''),
    {
      onMount(ov) {
        $('#s-col', ov).addEventListener('click', (e) => {
          const b = e.target.closest('button');
          if (!b) return;
          $$('#s-col button', ov).forEach((x) => x.classList.toggle('on', x === b));
        });
        ov.addEventListener('click', (e) => {
          const b = e.target.closest('[data-lk]');
          if (b) $('#s-lk', ov).value = b.dataset.lk;
        });
        const st = $('#s-st', ov);
        if (st)
          st.addEventListener('click', () => {
            const on = st.dataset.on === '1' ? 0 : 1;
            st.dataset.on = on;
            st.classList.toggle('on', !!on);
          });
      },
    },
  );
}
function saveSite(id) {
  const ov = topSheet();
  const n = $('#s-n', ov).value.trim();
  let code = $('#s-code', ov).value.trim().toUpperCase().slice(0, 4);
  if (!n) {
    $('#s-err', ov).textContent = 'નામ લખો';
    return;
  }
  if (!code)
    code =
      n
        .replace(/[^A-Za-z0-9]/g, '')
        .slice(0, 3)
        .toUpperCase() || 'S' + (sites(true).length + 1);
  const col = Number(($('#s-col button.on', ov) || {}).dataset ? $('#s-col button.on', ov).dataset.col : 0) || 0;
  const st = $('#s-st', ov);
  const r = Object.assign({}, id ? S.rec.get(id) : { id: newId(), t: 'site' }, {
    n,
    code,
    col,
    cl: $('#s-cl', ov).value.trim(),
    st: st ? (st.dataset.on === '1' ? 'active' : 'closed') : 'active',
  });
  const lk = $('#s-lk', ov);
  if (lk && lk.value) r.lk = lk.value;
  else delete r.lk;
  putLocal(r, { silent: true });
  ensureDefaults();
  closeAllSheets();
  if (!id || !UI.site) setSite(r.id);
  else render();
  toast('Site save થઈ');
}
function ensureDefaults() {
  if (!payers().length) {
    putLocal({ id: 'darvin', t: 'payer', n: 'Darvin', o: 1 }, { silent: true, u: 1 });
    putLocal({ id: 'ankur', t: 'payer', n: 'Ankur', o: 2 }, { silent: true, u: 1 });
  }
  if (!S.rec.get('settings')) putLocal({ id: 'settings', t: 'set', div: 2.5, cats: [] }, { silent: true, u: 1 });
}
