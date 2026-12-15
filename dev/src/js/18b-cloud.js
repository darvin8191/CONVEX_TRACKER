/* ---------- cloud (own Google Sheet), users, invite links ---------- */
const PERM_L = PERMS;
/** Changes made on this device that the Sheet did not take, because somebody else had changed, checked or closed the
 *  entry meanwhile. The entry now shows the stored version; this list stays until the user has looked at it. */
const LOST_WHY = { changed: 'બીજાએ આ entry બદલી હતી', verified: 'owner એ ચકાસી લીધી હતી', locked: 'એ દિવસનો હિસાબ owner એ બંધ કર્યો હતો', billed: 'owner એ આ ફેરો બિલમાં લઈ લીધો હતો' };
function lostCard() {
  const list = S.meta.lost || [];
  if (!list.length) return '';
  return (
    '<div class="card" id="lostcard"><div class="exp" style="font-weight:700">⚠ તમારા ' +
    list.length +
    ' ફેરફાર Sheet માં ગયા નથી</div><div class="small mut">નીચેની entries માં અત્યારે Sheet ની વિગત દેખાય છે. તમારો ફેરફાર હજી જોઈતો હોય તો entry ખોલીને ફરી કરો.</div>' +
    list
      .slice(-10)
      .reverse()
      .map((o) => {
        const r = S.rec.get(o.id);
        const what = r ? [r.d ? fmtD(r.d) : '', r.t === 'att' ? 'હાજરી' + (r.l ? ' · ' + esc(nameOf(r.l)) : '') : (TYPES[r.t] || {}).l || r.t, r.a ? money(r.a) : ''].filter(Boolean).join(' · ') : 'entry';
        return '<div class="small" style="margin-top:6px">' + what + ' — ' + (LOST_WHY[o.why] || o.why) + '</div>';
      })
      .join('') +
    '<div class="chipwrap" style="margin-top:8px"><button class="btn sm" data-act="lost-ok">બરાબર, જોઈ લીધું</button></div></div>'
  );
}
/** One line of the Cloud sheet: unsent entries also go with the app closed (where the browser can do that), and when that last happened. */
function bgLine() {
  if (!Sync.bgOn()) return '<div class="small mut" id="bgline" style="margin-top:6px">આ browser માં app બંધ હોય ત્યારે sync થતું નથી — બાકી entries app ખોલો ત્યારે જશે.</div>';
  const l = S.meta.bgl;
  return (
    '<div class="small mut" id="bgline" style="margin-top:6px">App બંધ હોય તો પણ બાકી entries net મળતાં આપમેળે Sheet માં જાય છે' +
    (l && l.t ? ' · છેલ્લે એ રીતે ' + (Number(l.n) || 0) + ' entry, ' + esc(fmtWhen(l.t)) : '') +
    '.</div>'
  );
}
function fmtAgo(ms) {
  if (!ms) return 'ક્યારેય નહીં';
  const m = Math.round((Date.now() - ms) / 60000);
  return m < 2 ? 'હમણાં' : m < 60 ? m + ' મિનિટ પહેલાં' : m < 1440 ? Math.round(m / 60) + ' કલાક પહેલાં' : Math.round(m / 1440) + ' દિવસ પહેલાં';
}
function sheetCloud() {
  const cfg = Sync.cfg();
  if (!cfg) {
    openSheet(
      'Cloud જોડો — તમારી Google Sheet',
      '<div class="note">Data હંમેશા આ device માં save થાય છે. Cloud જોડશો તો તે તમારી પોતાની Google Sheet માં પણ જશે અને બીજા device સાથે sync થશે.<br>Supervisor હો તો owner એ મોકલેલી link ખોલો — અહીં કંઈ ભરવાની જરૂર નથી.</div>' +
        '<div class="fld"><label>Web app URL (…/exec)</label><input class="inp" id="c-url" inputmode="url" autocomplete="off" placeholder="https://script.google.com/macros/s/…/exec"></div>' +
        '<div class="fld"><label>Key (sh_… થી શરૂ થાય)</label><input class="inp" id="c-key" autocomplete="off" placeholder="sh_…"></div><div class="err" id="c-err"></div>',
      '<button class="btn pri grow" data-act="cloud-connect">તપાસો અને જોડો</button>',
    );
    return;
  }
  const m = me() || {};
  const info = S.meta.info;
  let rjN = 0;
  for (const r of S.rec.values()) if (r.rj) rjN++;
  const stL = { ok: rjN ? rjN + ' entry cloud એ સ્વીકારી નથી — લાલ નિશાની વાળી entry ખોલીને સુધારો' : 'બધું sync છે ✓', pending: Sync.dirty.size + ' entry મોકલવાની બાકી', sync: 'sync ચાલુ છે…', offline: 'Cloud સુધી પહોંચાતું નથી — entries આ device માં સલામત છે', auth: 'Key બંધ થઈ ગઈ છે — owner પાસેથી નવી link લો' };
  openSheet(
    'Cloud',
    '<div class="card"><h2 class="big">' +
      esc(m.name || '') +
      ' <span class="tag neu">' +
      (m.role === 'member' ? 'supervisor' : 'owner') +
      '</span></h2><div class="' +
      (Sync.state === 'ok' && !rjN ? 'inc' : Sync.state === 'ok' || Sync.state === 'offline' || Sync.state === 'auth' ? 'exp' : 'upad') +
      '" style="font-weight:700">' +
      (stL[Sync.state] || Sync.state) +
      '</div><div class="kpis" style="margin-top:10px"><div class="kpi"><div class="l">છેલ્લું sync ક્યારે થયું</div><div class="v num" id="lastsync" style="font-size:16px;white-space:normal">' +
      (Sync.lastOk ? fmtLongDate(new Date(Sync.lastOk)) + '<br>' + fmtClock(new Date(Sync.lastOk), true) : 'હજી થયું નથી') +
      '</div><div class="l">' +
      (Sync.lastOk ? fmtAgo(Sync.lastOk) : 'net ચાલુ હોય ત્યારે આપમેળે થશે') +
      '</div></div></div><div class="small mut" style="margin-top:8px">' +
      [Sync.err ? esc(Sync.err) : '', S.meta.bv ? 'Sheet script v' + esc(S.meta.bv) : ''].filter(Boolean).join(' · ') +
      '</div>' +
      bgLine() +
      '</div>' +
      lostCard() +
      (S.meta.bv && !verGE(S.meta.bv, SHEET_VER)
        ? '<div class="warn">⚠ Sheet નો code (v' +
          esc(S.meta.bv) +
          ') app ને જોઈતા v' +
          SHEET_VER +
          ' (app v' +
          APP_VER +
          ')' +
          ') કરતાં જૂનો છે — ' +
          (isOwner() ? 'નવો Code.gs paste કરી Deploy → Manage deployments → Edit → New version કરો.' : 'owner ને કહો.') +
          '</div>'
        : '') +
      (info && info.sheet
        ? '<a class="btn wide" href="' + esc(info.sheet) + '" target="_blank" rel="noopener">📄 મારી Google Sheet ખોલો</a><div class="note">Sheet ના Transactions / Attendance tabs entry પછી થોડી મિનિટમાં update થાય છે.</div>'
        : '') +
      '<div class="chipwrap"><button class="btn sm" data-act="syncnow">⟳ હમણાં sync</button>' +
      (isOwner()
        ? '<button class="btn sm" data-act="own-link">મારા બીજા device માટે link</button><button class="btn sm" data-act="resync">Sheet માંથી બધું ફરી વાંચો</button><button class="btn sm" data-act="mirror">Sheet ના tabs હમણાં update</button>'
        : '') +
      '<button class="btn sm danger" data-act="cloud-off">આ device ને છૂટું કરો</button></div>' +
      (isMember() ? '<div class="note">છૂટું કરશો તો આ device માંથી data ભૂંસાઈ જશે (cloud માં રહેશે).</div>' : ''),
    '',
  );
}
/** This device already works with a Sheet, and `url` is another one. */
function otherSheet(url) {
  const cur = Sync.cfg();
  return !!cur && cur.url !== String(url || '').trim();
}
const OTHER_SHEET_MSG = 'આ device પહેલેથી એક Google Sheet સાથે જોડાયેલું છે. બીજી Sheet સાથે જોડવું હોય તો પહેલાં Cloud માં "આ device ને છૂટું કરો" કરો.';
async function cloudConnect(url, key, btn, viaLink) {
  const ov = topSheet();
  const err = ov && $('#c-err', ov);
  try {
    // A device that works with one Sheet is never moved to another in one step: its entries would be sent to wherever
    // the new address points. It has to be disconnected first, by hand. (Checked before anything is sent anywhere.)
    if (otherSheet(url)) {
      if (err) err.textContent = OTHER_SHEET_MSG;
      else toast(OTHER_SHEET_MSG);
      return;
    }
    if (btn) btn.disabled = true;
    if (err) err.textContent = 'તપાસું છું… (પહેલી વાર 10 સેકન્ડ લાગી શકે)';
    const h = await Sync.hello(url, key);
    if (otherSheet(h.url)) throw new Error(OTHER_SHEET_MSG);
    const same = !!(S.meta.me && S.meta.cfg && S.meta.me.uid === h.j.me.uid && S.meta.cfg.url === h.url);
    if ((h.j.me.role === 'member' || isMember()) && S.rec.size && !same && !(btn && btn.dataset.sure)) {
      if (btn) {
        btn.dataset.sure = '1';
        btn.disabled = false;
        btn.textContent = 'હા, આ device નો data ભૂંસીને જોડો';
      }
      if (err)
        err.textContent =
          'આ device માં પહેલેથી ' +
          S.rec.size +
          ' records છે' +
          (Sync.dirty.size ? ' — તેમાંથી ' + Sync.dirty.size + ' હજી cloud માં ગઈ નથી' : '') +
          '. "' +
          h.j.me.name +
          '" તરીકે જોડાવાથી તે આ device માંથી ભૂંસાઈ જશે.';
      return;
    }
    if (viaLink && h.j.me.role !== 'member' && !isMember() && !Sync.cfg() && S.rec.size && !(btn && btn.dataset.sure)) {
      // a link that joins this device as the owner of a Sheet: everything this device holds would be sent up to it. A
      // link can come from anybody, so that is said in words and needs a second tap.
      if (btn) {
        btn.dataset.sure = '1';
        btn.disabled = false;
        btn.textContent = 'હા, આ મારી પોતાની Sheet ની link છે — જોડો';
      }
      if (err) err.textContent = 'આ device માં ' + S.rec.size + ' records છે. જોડશો તો એ બધા આ link ની Google Sheet માં upload થશે. Link તમે પોતે તમારી Sheet ના Cloud screen માંથી બનાવી હોય તો જ આગળ વધો.';
      return;
    }
    closeAllSheets();
    toast('જોડાઈ ગયું: ' + h.j.me.name + ' — sync ચાલુ…');
    await Sync.attach(h);
    if (Sync.state === 'ok') toast('Cloud sync તૈયાર ✓');
  } catch (e) {
    if (btn) btn.disabled = false;
    const msg = e.code === 'auth' ? 'Key ખોટી છે અથવા બંધ કરેલી છે' : e.name === 'AbortError' || e.message === 'Failed to fetch' ? 'Server સુધી પહોંચાયું નહીં — net અને URL તપાસો' : e.message;
    if (err) err.textContent = msg;
    else toast(msg);
  }
}
function sheetJoin(inv) {
  if (otherSheet(inv.url)) {
    // this device works with a Sheet already and the link is for another one: a link never changes the Sheet
    openSheet(
      'આ link બીજી Sheet ની છે',
      '<div class="warn">આ device પહેલેથી ' +
        (isMember() ? 'supervisor' : 'owner') +
        ' તરીકે એક Google Sheet સાથે જોડાયેલું છે, અને આ link બીજી Sheet સાથે જોડવાની છે. Link થી Sheet બદલાતી નથી — <b>કંઈ બદલાયું નથી, કંઈ મોકલાયું નથી.</b></div>' +
        '<div class="note">આ link તમારી પોતાની કે તમારા owner ની ન હોય તો તેને અવગણો. ખરેખર બીજી Sheet સાથે જોડાવું હોય તો પહેલાં ⋮ → Cloud → "આ device ને છૂટું કરો" કરો, પછી link ફરી ખોલો.</div>',
      '<button class="btn grow" data-act="sheet-close">બરાબર</button>',
    );
    return;
  }
  openSheet(
    'Cloud સાથે જોડાવું?',
    '<div class="note">તમને મોકલેલી link માં આ app ને owner ની Google Sheet સાથે જોડવાની key છે. જોડ્યા પછી તમારી entries આપમેળે owner સુધી પહોંચશે. Link owner એ પોતે મોકલી હોય તો જ જોડો.</div><div class="err" id="c-err"></div>',
    '<button class="btn pri grow" data-act="join-yes">જોડો</button>',
    {
      onMount(ov) {
        ov.inv = inv;
      },
    },
  );
}
/* users (owner only) */
async function sheetUsers() {
  const ov = openSheet('Users — કોને કઈ site', '<div id="us-b"><div class="note">Users લાવું છું…</div></div>', '<button class="btn pri grow" data-act="user-new">+ નવો supervisor / partner</button>');
  try {
    const users = await Sync.loadUsers();
    ov.users = users;
    const body = users
      .map((u) => {
        const st = (u.sites || []).map((id) => (siteOf(id) ? siteOf(id).code || siteOf(id).n : '?')).join(', ');
        const pm = PERM_L.filter((p) => (u.perms || {})[p[0]])
          .map((p) => p[1].split(/[ ,(]/)[0])
          .join(' · ');
        return (
          '<button class="it" data-act="user-edit" data-uid="' +
          u.uid +
          '"><div class="main"><div class="t1">' +
          esc(u.name) +
          ' <span class="tag ' +
          (u.role === 'owner' ? 'inc' : u.active ? 'neu' : 'exp') +
          '">' +
          (u.role === 'owner' ? 'owner' : !u.active ? 'બંધ' : PERM_SETS.man.every((k) => (u.perms || {})[k]) ? 'manager' : 'user') +
          '</span></div><div class="t2">' +
          (u.role === 'owner' ? 'બધું જોઈ અને કરી શકે' : 'Sites: ' + esc(st || '—') + ' · ' + esc(pm || 'કોઈ છૂટ નથી')) +
          '</div><div class="t2">છેલ્લે દેખાયા: ' +
          fmtAgo(u.seen) +
          '</div></div><span class="mut">›</span></button>'
        );
      })
      .join('');
    $('#us-b', ov).innerHTML =
      '<div class="list">' +
      body +
      '</div><div class="note">Owner ફક્ત તમે. બીજા દરેકને ફક્ત તમે આપેલી sites અને તમે ટીક કરેલાં કામ દેખાય. "રિપોર્ટ" ટીક ન હોય તો બીજાની entry, આવક અને bhav એના phone સુધી જતાં જ નથી; ઉછીના, Transfer અને બીજી sites ક્યારેય નહીં.</div>';
  } catch (e) {
    $('#us-b', ov).innerHTML = '<div class="err">Users મળ્યા નહીં: ' + esc(e.message) + ' (net જોઈએ)</div>';
  }
}
function sheetUser(u) {
  const isNew = !u;
  u = u || { name: '', sites: UI.site ? [UI.site] : [], perms: { att: true, exp: true, mat: true }, payer: '__new__', days: 7, active: true, role: 'member' };
  const own = u.role === 'owner';
  let body = '<div class="fld"><label>નામ</label><input class="inp" id="u-n" value="' + esc(u.name) + '" placeholder="દા.ત. Ramesh (Sankhari)" autofocus></div>';
  if (!own) {
    body +=
      '<div class="fld"><label>કઈ site(s) દેખાય</label><div class="chipwrap" id="u-sites">' +
      sites(true)
        .map((s) => '<button class="chip' + ((u.sites || []).includes(s.id) ? ' on' : '') + '" data-usite="' + s.id + '">' + esc(s.code || s.n) + ' · ' + esc(s.n) + '</button>')
        .join('') +
      '</div></div><div class="fld"><label>શું કરી શકે</label><div class="chipwrap" style="margin-bottom:6px"><button class="chip sm" data-act="user-preset" data-set="sup">Supervisor: હાજરી, ખર્ચ, માલ</button><button class="chip sm" data-act="user-preset" data-set="man">Manager: બધું (એની sites)</button></div>' +
      PERM_L.map((p) => '<div class="tog"><span>' + p[1] + '</span><button class="sw' + ((u.perms || {})[p[0]] ? ' on' : '') + '" data-uperm="' + p[0] + '"></button></div>').join('') +
      '</div><div class="note">"કોણે આપ્યા" માં એનું પોતાનું ખાતું આપમેળે બને છે (એનું નામ), અને ફક્ત એને આપેલી sites પર દેખાય છે. એને રોકડા આપો ત્યારે + → Transfer (તમે → એ).</div>' +
      '<div class="fld"><label>કેટલા દિવસ જૂની entry કરી/સુધારી શકે</label><div class="chipwrap" id="u-days">' +
      [1, 3, 7, 15, 30, 0].map((d) => '<button class="chip' + ((u.days || 0) === d ? ' on' : '') + '" data-udays="' + d + '">' + (d ? d + ' દિવસ' : 'ગમે તેટલી') + '</button>').join('') +
      '</div></div>' +
      (!isNew ? '<div class="tog"><span>ચાલુ (બંધ કરશો તો તરત access જશે)</span><button class="sw' + (u.active ? ' on' : '') + '" id="u-act"></button></div>' : '');
  }
  body += '<div class="err" id="u-err"></div>';
  openSheet(
    isNew ? 'નવો user' : u.name,
    body,
    '<button class="btn pri grow" data-act="user-save" data-uid="' +
      (u.uid || '') +
      '">Save</button>' +
      (!isNew && !own ? '<button class="btn" data-act="user-key" data-uid="' + u.uid + '">નવી link</button><button class="btn danger" data-act="user-del" data-uid="' + u.uid + '">Delete</button>' : ''),
    {
      onMount(ov) {
        ov.addEventListener('click', (e) => {
          const s = e.target.closest('[data-usite]');
          if (s) s.classList.toggle('on');
          const p = e.target.closest('[data-uperm]');
          if (p) p.classList.toggle('on');
          const a = e.target.closest('#u-act');
          if (a) a.classList.toggle('on');
          const d = e.target.closest('[data-udays]');
          if (d) $$('[data-udays]', ov).forEach((x) => x.classList.toggle('on', x === d));
          const ps = e.target.closest('[data-act="user-preset"]');
          if (ps) {
            const set = PERM_SETS[ps.dataset.set] || [];
            $$('[data-uperm]', ov).forEach((x) => x.classList.toggle('on', set.includes(x.dataset.uperm)));
          }
        });
        ov.payer = u.payer && u.payer !== '__new__' ? u.payer : '';
      },
    },
  );
}
async function saveUser(uid, btn) {
  const ov = topSheet();
  const err = $('#u-err', ov);
  const name = $('#u-n', ov).value.trim();
  if (!name) return void (err.textContent = 'નામ લખો');
  const user = { uid: uid || undefined, name };
  if ($('#u-sites', ov)) {
    user.sites = $$('[data-usite].on', ov).map((x) => x.dataset.usite);
    if (!user.sites.length) return void (err.textContent = 'ઓછામાં ઓછી એક site પસંદ કરો');
    user.perms = {};
    $$('[data-uperm]', ov).forEach((x) => (user.perms[x.dataset.uperm] = x.classList.contains('on')));
    user.days = Number(($('[data-udays].on', ov) || { dataset: { udays: 7 } }).dataset.udays);
    const act = $('#u-act', ov);
    if (act) user.active = act.classList.contains('on');
    user.payer = uid ? (ov.payer || '__new__') : '__new__'; // every user has his own pool
  }
  try {
    btn.disabled = true;
    err.textContent = 'Save થાય છે…';
    if (user.payer === '__new__') {
      // the pool made by an earlier try of this same form (the net failed after it) is used again: a second try used
      // to leave one more pool with his name on every site
      let p = ov.newPayer ? S.rec.get(ov.newPayer) : null;
      if (!p || p.t !== 'payer' || p.x) p = putLocal({ id: newId(), t: 'payer', n: name, o: payers().length + 1 }, { silent: true });
      else if (p.n !== name) p = putLocal(Object.assign({}, p, { n: name }), { silent: true });
      ov.newPayer = p.id;
      user.payer = p.id;
      await Sync.run(); // the new pool must reach the Sheet before the user's first entry points to it
    } else {
      const py = S.rec.get(user.payer);
      if (py && py.t === 'payer' && py.n !== name && !py.x) putLocal(Object.assign({}, py, { n: name }), { silent: true }); // his pool carries his name
    }
    const j = await Sync.call('userSave', { user }, 60000);
    const py = j.user.payer ? S.rec.get(j.user.payer) : null;
    if (py && py.t === 'payer' && py.sv !== j.user.uid) putLocal(Object.assign({}, py, { sv: j.user.uid }), { silent: true }); // whose pool it is, for the report
    S.meta.users = Object.assign({}, S.meta.users, { [j.user.uid]: j.user.name });
    if (j.user.role !== 'owner') S.meta.us = (S.meta.us || []).filter((x) => x.uid !== j.user.uid).concat([j.user]); // who may pay at which site, right away
    if (j.user.role === 'owner' && S.meta.me) S.meta.me.name = j.user.name;
    persistMeta();
    closeAllSheets();
    if (j.key) sheetInvite(j.user, j.key);
    else {
      toast('Save થયું — એના phone પર આગલા sync માં લાગુ થશે');
      sheetUsers();
    }
  } catch (e) {
    btn.disabled = false;
    err.textContent = 'Save થયું નહીં: ' + e.message;
  }
}
function sheetInvite(user, key, own) {
  const link = inviteLink(key);
  openSheet(
    own ? 'મારા બીજા device માટે link' : user.name + ' માટે link',
    (own
      ? '<div class="warn">⚠ આ OWNER link છે — જેની પાસે હોય તે બધો હિસાબ જોઈ અને બદલી શકે. ફક્ત તમારા પોતાના laptop / બીજા phone માં ખોલો, કોઈને મોકલશો નહીં.</div>'
      : '<div class="note">આ link ફક્ત ' +
        esc(user.name) +
        ' ને મોકલો (WhatsApp). એ પોતાના phone ના Chrome માં ખોલે → "જોડો" → પછી ⋮ → Add to Home screen.<br><b>આ link ફરી દેખાશે નહીં.</b> ખોવાય કે ખોટા હાથમાં જાય તો Users → એનું નામ → "નવી link" (જૂની તરત બંધ થાય).</div>') +
      '<div class="qr" id="inv-qr"></div><div class="small mut" style="text-align:center">' +
      (own ? 'બીજા phone ના camera થી scan કરો' : 'એના phone ના camera થી scan કરાવો — અથવા નીચેની link મોકલો') +
      '</div><textarea class="inp" id="inv-link" readonly rows="3" style="font-size:13px;word-break:break-all">' +
      esc(link) +
      '</textarea>',
    '<button class="btn pri grow" data-act="invite-share">મોકલો (Share)</button><button class="btn" data-act="invite-copy">Copy</button>',
    {
      onMount(ov) {
        ov.link = link;
        ov.uname = user.name;
        showQR($('#inv-qr', ov), link);
      },
    },
  );
}
function loadQR() {
  return new Promise((res, rej) => {
    if (window.qrcode) return res(window.qrcode);
    const s = document.createElement('script');
    s.src = './qrcode.js'; // shipped with the app (MIT, see qrcode.LICENSE.txt): works offline
    s.onload = () => (window.qrcode ? res(window.qrcode) : rej(new Error('QR')));
    s.onerror = () => rej(new Error('QR'));
    document.head.appendChild(s);
  });
}
async function showQR(el, text) {
  if (!el) return;
  try {
    const qrcode = await loadQR();
    const q = qrcode(0, 'M');
    q.addData(text);
    q.make();
    el.innerHTML = q.createSvgTag({ cellSize: 4, margin: 4, scalable: true, alt: 'QR code' });
  } catch (e) {
    el.innerHTML = '<div class="small mut">QR બન્યો નહીં — link copy કરીને મોકલો</div>';
  }
}
/** Handles every data-act that belongs to this file; returns false if the action is not ours. */
async function cloudAct(act, el, ov) {
  switch (act) {
    case 'syncinfo':
    case 'cloud':
      closeAllSheets();
      sheetCloud();
      return true;
    case 'cloud-connect':
      await cloudConnect($('#c-url', ov).value, $('#c-key', ov).value, el);
      return true;
    case 'join-yes':
      await cloudConnect(ov.inv.url, ov.inv.key, el, true);
      return true;
    case 'cloud-off':
      if (!el.dataset.sure) {
        el.dataset.sure = '1';
        el.textContent = Sync.dirty.size ? Sync.dirty.size + ' entry હજી ગઈ નથી — છતાં છૂટું કરવું?' : 'ચોક્કસ છૂટું કરવું?';
        return true;
      }
      closeAllSheets();
      await Sync.detach();
      toast('આ device cloud થી છૂટું થયું');
      return true;
    case 'lost-ok':
      S.meta.lost = [];
      persistMeta();
      renderBadge();
      closeAllSheets();
      sheetCloud();
      return true;
    case 'syncnow': {
      closeAllSheets();
      if (!Sync.cfg()) return sheetCloud(), true;
      if (Sync.busy) return toast('Sync ચાલુ જ છે — પૂરું થવા દો'), true;
      toast('Sync કરું છું…');
      const ok = await Sync.run({ force: true });
      toast(ok ? (Sync.dirty.size ? Sync.dirty.size + ' entry બાકી' : 'Sync થઈ ગયું ✓') : 'Sync થયું નહીં: ' + (Sync.err || 'ફરી પ્રયત્ન કરો'));
      return true;
    }
    case 'resync': {
      closeAllSheets();
      if (Sync.busy) return toast('Sync ચાલુ છે — પૂરું થાય એટલે ફરી દબાવો'), true;
      toast('Sheet માંથી બધું ફરી વાંચું છું…');
      const ok = await Sync.run({ full: true, force: true });
      toast(ok ? 'ફરી વંચાઈ ગયું ✓' : 'અધૂરું રહ્યું: ' + Sync.err);
      return true;
    }
    case 'mirror':
      try {
        el.disabled = true;
        toast('Sheet ના tabs update થાય છે…');
        let j,
          n = 0;
        do j = await Sync.call('mirror', {}, 90000); // the Sheet works in short steps, so entries never wait behind this
        while (!j.done && ++n < 40);
        toast(j.done ? 'Sheet update થઈ ગઈ ✓' : 'અડધી update થઈ — ફરી દબાવો');
      } catch (e) {
        toast('Update થયું નહીં: ' + (e.code === 'busy' ? 'બીજું sync ચાલુ છે — થોડી વાર પછી ફરી દબાવો' : e.message));
      }
      el.disabled = false;
      return true;
    case 'own-link':
      closeAllSheets();
      sheetInvite({ name: (me() || {}).name || 'Owner' }, Sync.cfg().key, true);
      return true;
    case 'users':
      closeAllSheets();
      if (!Sync.cfg()) return toast('પહેલા Cloud જોડો — users cloud માં જ બને છે'), sheetCloud(), true;
      sheetUsers();
      return true;
    case 'user-new':
      if (!sites(true).length) return toast('પહેલા એક site બનાવો'), true;
      sheetUser(null);
      return true;
    case 'user-edit':
      sheetUser(((ov && ov.users) || []).find((u) => u.uid === el.dataset.uid));
      return true;
    case 'user-save':
      await saveUser(el.dataset.uid, el);
      return true;
    case 'user-key':
    case 'user-del': {
      if (!el.dataset.sure) {
        el.dataset.sure = '1';
        el.textContent = act === 'user-del' ? 'ચોક્કસ delete?' : 'જૂની link બંધ થશે — ચોક્કસ?';
        return true;
      }
      try {
        el.disabled = true;
        const j = await Sync.call(act === 'user-del' ? 'userDel' : 'userKey', { uid: el.dataset.uid }, 60000);
        closeAllSheets();
        if (act === 'user-key') sheetInvite(j.user, j.key);
        else {
          toast('User delete થયો — એનો access બંધ');
          sheetUsers();
        }
      } catch (e) {
        el.disabled = false;
        toast('થયું નહીં: ' + e.message);
      }
      return true;
    }
    case 'invite-copy':
      try {
        await navigator.clipboard.writeText(ov.link);
        toast('Link copy થઈ');
      } catch (e) {
        const t = $('#inv-link', ov);
        t.focus();
        t.select();
        toast('Link select કરી છે — copy કરો');
      }
      return true;
    case 'invite-share':
      try {
        await navigator.share({ title: 'CONVEX_TRACKER', text: ov.uname + ' — CONVEX_TRACKER app ની link (ફક્ત તમારા માટે):', url: ov.link });
      } catch (e) {
        if (e && e.name !== 'AbortError') cloudAct('invite-copy', el, ov);
      }
      return true;
  }
  return false;
}
