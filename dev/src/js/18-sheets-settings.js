/* settings */
function sheetSettings() {
  const st = settings();
  const cloud = Sync.cfg();
  const cloudLine =
    '<button data-act="cloud"><div class="grow"><div>' +
    icon('cloud') +
    ' Cloud — ' +
    (cloud ? 'જોડાયેલું છે' : 'જોડાયેલું નથી') +
    '</div><div class="sub">' +
    (cloud ? 'છેલ્લું sync: ' + (Sync.lastOk ? fmtWhen(Sync.lastOk) + ' (' + fmtAgo(Sync.lastOk) + ')' : 'હજી થયું નથી') + (Sync.dirty.size ? ' · ' + Sync.dirty.size + ' બાકી' : '') : 'તમારી Google Sheet સાથે જોડો — phone અને laptop sync થશે') +
    '</div></div><span>›</span></button>';
  const outdoor =
    '<div class="tog"><span>☀ Outdoor mode (તડકામાં વાંચવા)</span><button class="sw' + (UI.outdoor ? ' on' : '') + '" data-act="outdoor"></button></div>';
  const foot = '<div class="small mut">CONVEX_TRACKER v' + APP_VER + ' (' + BUILD.slice(-6) + ') · records ' + S.rec.size + (me() ? ' · ' + esc(me().name) : ' · આ device પર જ') + '</div>';
  if (isMember()) {
    const m = me();
    openSheet(
      'Settings',
      '<div class="card"><h2 class="big">' +
        esc(m.name) +
        '</h2><div class="small mut">Sites: ' +
        esc(
          sites(true)
            .map((s) => s.n)
            .join(', ') || '—',
        ) +
        '</div><div class="small mut">છૂટ: ' +
        esc(
          PERM_L.filter((p) => (m.perms || {})[p[0]])
            .map((p) => p[1])
            .join(' · ') || 'કોઈ નહીં',
        ) +
        (m.days ? ' · ' + m.days + ' દિવસ સુધીની entry' : '') +
        '</div></div><div class="menu">' +
        cloudLine +
        '</div>' +
        outdoor +
        foot,
      '',
    );
    return;
  }
  const dels = [];
  for (const r of S.rec.values()) if (r.x && r.t !== 'att') dels.push(r);
  dels.sort((a, b) => b.u - a.u);
  const body =
    '<div class="menu">' +
    cloudLine +
    '<button data-act="users"><div class="grow"><div>Users — partner / manager / supervisor</div><div class="sub">કોને કઈ site, શું કરી શકે (✓); invite link</div></div><span>›</span></button>' +
    '<button data-act="sites"><div class="grow"><div>Sites (' +
    sites(true).length +
    ')</div><div class="sub">ઉમેરો, રંગ/code બદલો, બંધ કરો</div></div><span>›</span></button>' +
    '<button data-act="works"><div class="grow"><div>કામના પ્રકાર (હાજરીના tabs)</div><div class="sub">' +
    esc(
      workCats()
        .map((w) => w.l)
        .join(', '),
    ) +
    '</div></div><span>›</span></button>' +
    '<button data-act="cats"><div class="grow"><div>Categories</div><div class="sub">' +
    (st.cats || []).length +
    ' custom</div></div><span>›</span></button>' +
    '</div>' +
    '<div class="fld"><label>1 હાજરી = કેટલા કલાક (OT કલાક ÷ આ = હાજરી)</label><input class="inp num" id="st-hpd" inputmode="decimal" value="' +
    esc(hpd()) +
    '"><div class="small mut">બદલશો તો જૂની OT પણ નવા કલાક પ્રમાણે ગણાશે.</div></div>' +
    '<div class="fld"><label>OT ગણવાની રીત (સિંગલ, દોઢી, ડબલ…)</label><button class="btn wide" data-act="ot-way" data-scope="" data-otlab>OT: ' +
    otWayL(st.otw) +
    ' ›</button><div class="small mut">નવી OT ભરતાં આ રીત આવશે. કોઈ ગેંગની જુદી રીત હોય તો હાજરીમાં એ ગેંગના પાના પર "OT" દબાવો.</div></div>' +
    '<div class="fld"><label>ઉપાડ limit divisor (બાકી ÷ આ = limit; 2.5 = 40%)</label><input class="inp num" id="st-div" inputmode="decimal" value="' +
    esc(st.div || 2.5) +
    '"></div>' +
    outdoor +
    '<div class="hr"></div><h3 style="font-size:15px">Backup (device પર file)</h3><div class="chipwrap"><button class="btn sm" data-act="export-xlsx">⬇ Excel</button><button class="btn sm" data-act="export-json">⬇ JSON backup</button><button class="btn sm" data-act="import-json">⬆ Import JSON</button></div>' +
    '<details><summary style="cursor:pointer;font-weight:600;min-height:44px;display:flex;align-items:center">Recently deleted (' +
    dels.length +
    ')</summary>' +
    (dels.length
      ? '<div class="list" style="margin-top:8px">' +
        dels
          .slice(0, 50)
          .map(
            (r) =>
              '<div class="it"><div class="main"><div class="t1">' +
              esc(r.n || (TYPES[r.t] ? TYPES[r.t].l : r.t)) +
              '</div><div class="t2">' +
              esc(r.d || '') +
              (r.a ? ' · ' + money(r.a) : '') +
              (r.by && userName(r.by) ? ' · ' + esc(userName(r.by)) : '') +
              '</div></div><button class="btn sm" data-act="restore" data-id="' +
              r.id +
              '">પાછું લાવો</button></div>',
          )
          .join('') +
        '</div>'
      : '<div class="note">કંઈ નથી</div>') +
    '</details>' +
    foot;
  openSheet('Settings', body, '<button class="btn pri grow" data-act="settings-save">Save</button>');
}
function saveSettings() {
  const ov = topSheet();
  const st = Object.assign({}, settings());
  const dv = evalAmt($('#st-div', ov).value);
  if (dv > 0) st.div = dv;
  const h = evalAmt($('#st-hpd', ov).value);
  if (!(h > 0 && h <= 24)) return void toast('1 હાજરી = 1 થી 24 કલાક લખો');
  const was = hpd();
  st.hpd = h;
  putLocal(st, { silent: true });
  if (hpd() !== was) otRehours();
  closeSheet();
  render();
  toast('Settings save');
}
/** Kinds of work = the first row of tabs in હાજરી (only kinds that have a gang show there). Built-in names can be changed. */
function sheetWorks() {
  openSheet(
    'કામના પ્રકાર',
    '<div class="note">હાજરીમાં ઉપરના tabs આ નામે દેખાય — ફક્ત જે કામની ગેંગ હોય એ જ.</div><div class="list">' +
      workCats()
        .map((w) => '<div class="it"><input class="inp grow" data-wk="' + esc(w.k) + '" value="' + esc(w.l) + '"></div>')
        .join('') +
      '</div><div class="row"><input class="inp grow" id="wk-new" placeholder="નવું કામ (દા.ત. કલર)"><button class="btn" data-act="wk-add">+</button></div>',
    '<button class="btn pri grow" data-act="wk-save">Save</button>',
  );
}
function saveWorks(ov, more) {
  const st = Object.assign({}, settings());
  const own = new Map((st.wk || []).filter((x) => x && x.k).map((x) => [x.k, x.l]));
  const seen = new Set();
  for (const i of $$('[data-wk]', ov)) {
    const k = i.dataset.wk;
    const l = i.value.trim() || workCats().find((x) => x.k === k).l;
    if (seen.has(l)) return void toast('"' + l + '" બે વાર છે');
    seen.add(l);
    const def = (WORKS.find((x) => x[0] === k) || [])[1];
    if (def && l === def) own.delete(k); // back to the built-in name
    else own.set(k, l);
  }
  if (more) {
    if (seen.has(more)) return void toast('આ કામ પહેલેથી છે');
    own.set('w_' + Date.now().toString(36), more);
  }
  st.wk = [...own].map(([k, l]) => ({ k, l }));
  putLocal(st, { silent: true });
  return true;
}
function sheetCats() {
  const st = settings();
  openSheet(
    'Categories',
    '<div class="note">Built-in: ' +
      CATS.map((c) => esc(c[1])).join(', ') +
      '</div><div class="list" id="cat-list">' +
      (st.cats || [])
        .map(
          (c, i) =>
            '<div class="it"><input class="inp grow" data-ci="' +
            i +
            '" value="' +
            esc(c.l) +
            '"><button class="btn sm danger" data-act="cat-rm" data-ci="' +
            i +
            '">✕</button></div>',
        )
        .join('') +
      '</div><div class="row"><input class="inp grow" id="cat-new" placeholder="નવી category"><button class="btn" data-act="cat-add">+</button></div>',
    '<button class="btn pri grow" data-act="cats-save">Save</button>',
  );
}
function saveCats() {
  const ov = topSheet();
  const st = Object.assign({}, settings());
  const cats = (st.cats || []).map((c) => Object.assign({}, c));
  for (const i of $$('[data-ci]', ov)) {
    const c = cats[Number(i.dataset.ci)];
    if (c && i.value.trim()) c.l = i.value.trim();
  }
  st.cats = cats;
  putLocal(st, { silent: true });
  closeSheet();
  render();
  toast('Categories save');
}
