/* ---------- events ---------- */
const OWNER_ACTS = new Set(
  'site-new site-edit site-save site-del works wk-add wk-save cats cat-add cat-rm cats-save cat-new cat-new-save settings-save restore export-xlsx export-grid export-json import-json import-yes users user-new user-edit user-save user-key user-del user-preset mirror resync own-link lab-del party-edit party-del tx-verify tx-hist day-verify unv pool-share pool-verify gang-del gang-wk-add gang-sk-add billin billin-save bi-all bi-none'.split(
    ' ',
  ),
);
const PERM_ACTS = {
  att: 'att',
  attot: 'att',
  attstep: 'att',
  attnum: 'att',
  'attnum-save': 'att',
  allpresent: 'att',
  'lab-new': 'att',
  'lab-save': 'att',
  'lab-edit': 'att',
  atth: 'att',
  'atth-save': 'att',
  gcnt: 'att',
  gcntnum: 'att',
  'kind-clear': 'att',
  'kind-fix': 'att',
  'fut-yes': 'att',
  got: 'att',
  'gcnt-save': 'att',
  'gang-new': 'att',
  'gang-edit': 'att',
  'gang-save': 'att',
  upad: 'upad',
  settle: 'upad',
  gupad: 'upad',
  gsettle: 'upad',
  gmapa: 'upad',
  kharchi: 'upad',
  'kharchi-save': 'upad',
};
document.addEventListener('pointerdown', (e) => (UI.tapAt = { x: e.clientX, y: e.clientY, t: performance.now() }), true);
/** What a form holds at this moment (its boxes and chosen chips): a tap after a change is never taken for a double tap. */
function formSig(ov) {
  if (!ov) return '';
  return [...ov.querySelectorAll('input,select,textarea')].map((e) => (e.type === 'checkbox' ? e.checked : e.value)).join('\u0001') + '\u0002' + [...ov.querySelectorAll('.on')].map((e) => e.textContent).join('\u0001');
}
/** Buttons that save, delete or confirm — some ask for a second tap after a warning. */
const TAP2_RE = /-save$|-del$|^(join-yes|cloud-connect|cloud-off|user-key)$/;
document.addEventListener('click', async (e) => {
  if (!S.loaded || S.stale) return; // nothing is acted on before the stored data is in, or in a copy that was replaced by a newer window
  const el = e.target.closest('[data-act],[data-t],[data-c],[data-p],[data-m],[data-p2],[data-m2],[data-d]');
  if (!el) return;
  const act = el.dataset.act;
  const ov = topSheet();
  if (act && TAP2_RE.test(act)) {
    // the same button tapped again within 0.7 s, its form open and unchanged in between, is a double tap, not an answer:
    // a warning that asks for a second tap ("same challan", "above the limit", "same name", "sure?") has to be seen first
    const now = performance.now(),
      l = UI.tap2,
      sig = formSig(ov);
    if (l && l.act === act && l.ov === ov && now - l.t < 700 && l.sig === sig) return;
    UI.tap2 = { act, ov, t: now, sig };
  }
  // chip selections inside tx sheet
  if (!act && ov && ov.D && $('#txb', ov) && $('#txb', ov).contains(el)) {
    readTxForm(ov);
    const D = ov.D;
    if (el.dataset.t) {
      D.t = el.dataset.t;
      D.confirm = false;
      // a party that does not belong to the new kind of entry is not carried along (a client on an expense, a supplier
      // on a loan): the entry would name somebody it has nothing to do with
      const ks = partyKinds(D.t, D.c);
      if (D.pt && ks && !ks.includes((S.rec.get(D.pt) || {}).k)) D.pt = '';
    } else if (el.dataset.c !== undefined) {
      D.c = el.dataset.c;
      // interest names the lender it was paid to; any other expense names a supplier (or nobody)
      const ks = partyKinds(D.t, D.c);
      if (D.pt && ks && !ks.includes((S.rec.get(D.pt) || {}).k)) D.pt = '';
    }
    else if (el.dataset.p2) D.p2 = el.dataset.p2;
    else if (el.dataset.m2) D.m2 = el.dataset.m2;
    else if (el.dataset.p) D.p = el.dataset.p;
    else if (el.dataset.m) D.m = el.dataset.m;
    else if (el.dataset.d) D.d = el.dataset.d;
    const had = !!D.hr;
    renderTxBody(ov);
    if (D.hr && !had) $('#hrs', ov).scrollIntoView({ block: 'nearest' }); // the boxes for the time have just come
    return;
  }
  if (!act) return;
  // a member's app never offers these, and the server refuses them anyway
  if (isMember() && (OWNER_ACTS.has(act) || (PERM_ACTS[act] && !can(PERM_ACTS[act])))) return;
  if (ov && ov.kind === 'pick' && act !== 'sheet-close') closeAllSheets(); // the "+" picker hands over to what was picked
  switch (act) {
    case 'sites':
      sheetSites();
      break;
    case 'site-pick':
      closeAllSheets();
      UI.party = '';
      setSite(el.dataset.id);
      break;
    case 'site-new':
      closeAllSheets();
      sheetSite('');
      break;
    case 'site-edit':
      closeAllSheets();
      sheetSite(el.dataset.id);
      break;
    case 'site-save':
      saveSite(el.dataset.id);
      break;
    case 'site-del': {
      const s = S.rec.get(el.dataset.id);
      if (!s) break;
      if (usedBy(s.id)) {
        toast('આ site માં ' + usedBy(s.id) + ' entry / મજૂર છે — Delete ને બદલે site "બંધ (closed)" કરો; હિસાબ સચવાઈ રહેશે.');
        break;
      }
      if (!el.dataset.sure) {
        el.dataset.sure = '1';
        el.textContent = 'ચોક્કસ delete?';
        break;
      }
      putLocal(Object.assign({}, s, { x: true }), { silent: true });
      closeAllSheets();
      if (UI.site === s.id) setSite('');
      else render();
      toast('Site delete થઈ (Settings → Recently deleted માં પાછી મળે)');
      break;
    }
    case 'outdoor':
      UI.outdoor = !UI.outdoor;
      applyOutdoor();
      renderTop();
      {
        const sw = $('.sw[data-act="outdoor"]');
        if (sw) sw.classList.toggle('on', UI.outdoor);
      }
      break;
    case 'settings':
      sheetSettings();
      break;
    case 'settings-save':
      saveSettings();
      break;
    case 'works':
      sheetWorks();
      break;
    case 'wk-add': {
      const n = $('#wk-new', ov).value.trim();
      if (n && saveWorks(ov, n)) {
        closeSheet();
        sheetWorks();
      }
      break;
    }
    case 'wk-save':
      if (saveWorks(ov)) {
        closeSheet();
        render();
        toast('કામના પ્રકાર save');
      }
      break;
    case 'cats':
      sheetCats();
      break;
    case 'cat-add': {
      const i = $('#cat-new', ov);
      const n = i.value.trim();
      if (!n) break;
      const st = Object.assign({}, settings());
      st.cats = (st.cats || []).concat([{ id: 'c' + newId(), l: n }]);
      putLocal(st, { silent: true });
      closeSheet();
      sheetCats();
      break;
    }
    case 'cat-rm': {
      const st = Object.assign({}, settings());
      const cat = (st.cats || [])[Number(el.dataset.ci)];
      let used = 0;
      if (cat) for (const r of S.rec.values()) if (!r.x && r.c === cat.id && TYPES[r.t] && TYPES[r.t].cat) used++;
      if (used) {
        toast('"' + cat.l + '" ' + used + ' entry માં વપરાય છે — કાઢી શકાય નહીં (એ entries ની category પહેલાં બદલો)');
        break;
      }
      st.cats = (st.cats || []).filter((c, i) => i !== Number(el.dataset.ci));
      putLocal(st, { silent: true });
      closeSheet();
      sheetCats();
      break;
    }
    case 'cats-save':
      saveCats();
      break;
    case 'cat-new': {
      if (ov && ov.D) readTxForm(ov);
      openSheet(
        'નવી category',
        '<div class="fld"><label>નામ</label><input class="inp" id="cn" autofocus></div>',
        '<button class="btn pri grow" data-act="cat-new-save">Save</button>',
      );
      break;
    }
    case 'cat-new-save': {
      const n = $('#cn', ov).value.trim();
      if (!n) break;
      const st = Object.assign({}, settings());
      const c = { id: 'c' + newId(), l: n };
      st.cats = (st.cats || []).concat([c]);
      putLocal(st, { silent: true });
      closeSheet();
      const t = topSheet();
      if (t && t.D) {
        t.D.c = c.id;
        renderTxBody(t);
      }
      break;
    }
    case 'restore': {
      const r = S.rec.get(el.dataset.id);
      if (r) {
        putLocal(Object.assign({}, r, { x: false }), { silent: true });
        closeSheet();
        render();
        toast('પાછું આવ્યું');
      }
      break;
    }
    case 'export-xlsx':
      exportXlsx();
      break;
    case 'export-grid':
      exportGrid();
      break;
    case 'export-json':
      exportJson();
      break;
    case 'import-json':
      importJson();
      break;
    case 'import-yes':
      applyImport(ov);
      break;
    case 'sheet-close':
      closeSheet();
      break;
    case 'toast-undo':
      if (UI.undo) {
        const u = UI.undo;
        UI.undo = null;
        $('#toasts').innerHTML = '';
        u();
      }
      break;
    case 'fab':
      sheetNew();
      break;
    case 'a4':
      openA4();
      break;
    case 'a4-doc':
      openA4(el.dataset.k, true);
      break;
    case 'a4-opt':
      a4Toggle(el.dataset.k, el.dataset.v);
      break;
    case 'a4-close':
      closeA4();
      break;
    case 'a4-print':
      printA4(); // straight from the tap, or a phone will not open its print screen
      break;
    case 'a4-pdf':
      pdfA4(el);
      break;
    case 'a4-zoom':
      Prt.zoom = !Prt.zoom;
      $('#prt-z').textContent = Prt.zoom ? 'આખું પાનું' : 'મોટું';
      fitA4();
      break;
    case 'tx-new':
      closeAllSheets();
      sheetTx(Object.assign({ t: el.dataset.t || 'exp', pt: el.dataset.pt || '' }, el.dataset.g ? { g: el.dataset.g } : {}, el.dataset.c ? { c: el.dataset.c } : {}, el.dataset.hr ? { hrBtn: true } : {}, el.dataset.t === 'mapa' ? { qu: 'sqft' } : {}));
      break;
    case 'kt':
      UI.kt = el.dataset.k || '';
      UI.kc = '';
      render();
      break;
    case 'kc':
      UI.kc = el.dataset.k || '';
      render();
      break;
    case 'pk':
      UI.pk = el.dataset.k || '';
      render();
      break;
    case 'rs':
      UI.rs = el.dataset.k || '';
      render();
      break;
    case 'new-hajri':
      closeAllSheets();
      location.hash = '#hajri';
      break;
    case 'tx-edit': {
      const r = S.rec.get(el.dataset.id);
      if (r && isBillIn(r) && isOwner()) sheetBillIn(r.pt, r.id); // a supplier's bill opens with its trips
      else sheetTx(null, el.dataset.id);
      break;
    }
    case 'billin':
      closeAllSheets();
      sheetBillIn(el.dataset.pt || '');
      break;
    case 'billin-save':
      saveBillIn();
      break;
    case 'bi-all':
    case 'bi-none':
      if (!ov || !ov.B) break;
      readBillIn(ov);
      for (const r of billCands(ov.B)) ov.B.man.set(r.id, act === 'bi-all');
      renderBillIn(ov);
      break;
    case 'tx-save':
      saveTx(el.dataset.id, el.dataset.more === '1');
      break;
    case 'tx-del':
      delTx(el.dataset.id);
      break;
    case 'mat-it':
      readTxForm(ov);
      setMatItem(ov.D, el.dataset.v);
      renderTxBody(ov);
      break;
    case 'mat-ok': {
      readTxForm(ov);
      const v = Number(el.dataset.v);
      ov.D.ok = ov.D.ok === v ? undefined : v;
      renderTxBody(ov);
      break;
    }
    case 'mat-rm': {
      readTxForm(ov);
      const D = ov.D,
        v = el.dataset.v;
      D.rm = (D.rm || []).includes(v) ? D.rm.filter((x) => x !== v) : (D.rm || []).concat([v]);
      if (D.rm.includes(v) && D.ok === undefined && QUAL_RM.indexOf(v) < 5) D.ok = 0; // short, wet, broken, wrong grade, torn bags: not OK
      renderTxBody(ov);
      break;
    }
    case 'mat-tog':
      readTxForm(ov);
      ov.D[el.dataset.v] = true;
      renderTxBody(ov);
      break;
    case 'tx-verify': {
      const r = S.rec.get(el.dataset.id);
      if (!r) break;
      verifyIds([r.id], !r.vf);
      closeSheet();
      toast(r.vf ? 'ચકાસણી રદ — supervisor ફરી બદલી શકશે' : '✔ ચકાસ્યું — હવે supervisor બદલી નહીં શકે');
      break;
    }
    case 'tx-hist':
      sheetHist(el.dataset.id);
      break;
    case 'day-verify': {
      const ids = txRows()
        .filter((r) => r.d === el.dataset.d && needsCheck(r))
        .map((r) => r.id);
      const done = verifyIds(ids, true);
      toast('✔ ' + done.length + ' entry ચકાસી', () => {
        verifyIds(done, false);
        toast('Undo થયું');
      });
      break;
    }
    case 'unv':
      UI.f.unv = !UI.f.unv;
      if (UI.f.unv) UI.f.range = 'all';
      render();
      break;
    case 'pool-open':
      closeAllSheets();
      sheetPool(el.dataset.p);
      break;
    case 'pool-ack':
      ackAdvance(el.dataset.id);
      break;
    case 'pool-share': {
      const txt = poolShareText(el.dataset.p);
      try {
        await navigator.share({ text: txt });
      } catch (e2) {
        if (!e2 || e2.name !== 'AbortError')
          try {
            await navigator.clipboard.writeText(txt);
            toast('હિસાબ copy થયો — WhatsApp માં paste કરો');
          } catch (e3) {
            toast('Share થયું નહીં');
          }
      }
      break;
    }
    case 'pool-verify': {
      const sv = (S.rec.get(el.dataset.p) || {}).sv;
      const ids = [];
      for (const r of S.rec.values()) if (sv && r.by === sv && needsCheck(r)) ids.push(r.id);
      const done = verifyIds(ids, true);
      closeSheet();
      sheetPool(el.dataset.p);
      toast('✔ ' + done.length + ' entry ચકાસી', () => {
        verifyIds(done, false);
        toast('Undo થયું');
      });
      break;
    }
    case 'cnt-new':
      closeAllSheets();
      sheetCount();
      break;
    case 'cnt-save':
      saveCount();
      break;
    case 'date':
      UI.date = addDays(UI.date, Number(el.dataset.n));
      render();
      break;
    case 'datetoday':
      UI.date = todayISO();
      render();
      break;
    case 'fut-yes': {
      // hajri of a day to come, confirmed once for that day; the tap that was asked about is done now
      const d = ov && ov.futD;
      const again = ov && ov.retry;
      if (d) (UI.futOk = UI.futOk || {})[d] = true;
      closeSheet();
      if (again) again();
      break;
    }
    case 'fut-today':
      closeSheet();
      UI.date = todayISO();
      render();
      break;
    case 'kind-clear': {
      // one kind a day: the other kind's lines go to Recently deleted, then the tap is done
      const ids = ov && ov.kindRecs;
      const again = ov && ov.retry;
      clearKind(ids);
      closeSheet();
      if (again) again();
      else render();
      toast((ids || []).length + ' line કાઢી — Settings → Recently deleted માં છે');
      break;
    }
    case 'kind-fix': {
      const g = gangOf(el.dataset.g);
      const o = g && otherKindOn(g, UI.date, g.md === 'count' ? 'count' : 'names');
      if (o) clearKind(o.recs.map((a) => a.id));
      render();
      if (o) toast(o.recs.length + ' line કાઢી — Settings → Recently deleted માં છે');
      break;
    }
    case 'datepick':
      openSheet(
        'તારીખ',
        '<input class="inp" id="dp" type="date" value="' + UI.date + '" autofocus>',
        '<button class="btn pri grow" data-act="datepick-save">જાઓ</button>',
      );
      break;
    case 'datepick-save': {
      const v = $('#dp', ov).value;
      if (v) UI.date = v;
      closeSheet();
      render();
      break;
    }
    case 'ym':
      UI.ym = addMonths(UI.ym, Number(el.dataset.n));
      render();
      break;
    case 'rym':
      UI.rym = addMonths(UI.rym, Number(el.dataset.n));
      UI.f.range = 'month';
      render();
      break;
    case 'grid':
      UI.grid = !UI.grid;
      if (UI.grid) UI.ym = UI.date.slice(0, 7);
      render();
      break;
    case 'gridday':
      UI.date = el.dataset.d;
      UI.grid = false;
      render();
      break;
    case 'att':
      setAtt(el.dataset.l, Number(el.dataset.v));
      break;
    case 'attot': {
      const a = attOn(el.dataset.l, UI.date);
      const v = a && a.v === 1.5 ? 2 : 1.5;
      setAtt(el.dataset.l, v);
      break;
    }
    case 'attstep': {
      const a = attOn(el.dataset.l, UI.date);
      const v = Math.max(0, (a ? a.v : 0) + Number(el.dataset.dv));
      setAtt(el.dataset.l, v);
      break;
    }
    case 'attnum':
      sheetAttNum(el.dataset.l);
      break;
    case 'attnum-save': {
      const v = evalAmt($('#an-v', ov).value);
      if (!(v >= 0)) break;
      closeSheet();
      setAtt(el.dataset.l, v);
      break;
    }
    case 'allpresent':
      allPresent(el.dataset.scope || '');
      break;
    case 'aslast':
      allPresent(el.dataset.scope || '', 'last');
      break;
    case 'hw':
      UI.hw = el.dataset.w || '';
      UI.hg = '';
      UI.grid = false;
      render();
      break;
    case 'hg':
      if (el.dataset.site && el.dataset.site !== UI.site) {
        UI.site = el.dataset.site; // a gang opened from its contractor's page: its own site
        S.meta.site = UI.site;
        persistMeta();
      }
      UI.hw = el.dataset.w || UI.hw;
      UI.hg = el.dataset.g || '';
      UI.grid = false;
      if (UI.view !== 'hajri') go('hajri');
      else render();
      break;
    case 'gang-new':
      sheetGang('', el.dataset.w || '');
      break;
    case 'gang-edit':
      sheetGang(el.dataset.g);
      break;
    case 'gang-save':
      saveGang(el.dataset.g);
      break;
    case 'gang-del':
      delGang(el.dataset.g, el);
      break;
    case 'gang-wk-add':
      addWorkKind(ov);
      break;
    case 'gang-sk-add':
      if ($$('.skrow', ov).length >= 8) {
        toast('એક ગેંગમાં વધુમાં વધુ 8 પ્રકાર');
        break;
      }
      $('#g-sk', ov).insertAdjacentHTML('beforeend', '<div class="row skrow" data-k=""><input class="inp grow" data-skl placeholder="દા.ત. ફોરમેન"><input class="inp num" data-skr inputmode="decimal" style="max-width:110px" placeholder="ભાવ"></div>');
      break;
    case 'hr-add': // the time boxes of a machine's entry
    case 'hr-del':
    case 'hr-br':
    case 'hr-last':
    case 'hr-flip':
    case 'hr-rate':
    case 'hr-kind':
    case 'hr-slip':
    case 'hr-pt':
    case 'hr-name':
      hourAct(ov, act, el.dataset.v);
      break;
    case 'atth':
      sheetOt(el.dataset.l);
      break;
    case 'atth-save':
      saveOt(el.dataset.l);
      break;
    case 'ot-way':
      sheetOtWay(el.dataset.scope);
      break;
    case 'ot-way-save':
      saveOtWay(el.dataset.scope);
      break;
    case 'ot-day': // from a labourer's list of OT: that day's page
      closeAllSheets();
      UI.date = el.dataset.d;
      UI.grid = false;
      if (UI.view !== 'hajri') go('hajri');
      else render();
      break;
    case 'gcnt':
      stepGang(el.dataset.g, el.dataset.k, Number(el.dataset.dv));
      break;
    case 'gcntnum':
      sheetGangNum(el.dataset.g, el.dataset.k, false);
      break;
    case 'got':
      sheetGangNum(el.dataset.g, el.dataset.k, true);
      break;
    case 'gcnt-save':
      saveGangNum(el.dataset.g, el.dataset.k, !!el.dataset.ot);
      break;
    case 'gupad':
      sheetTx({ t: 'upad', g: el.dataset.g, s: UI.site });
      break;
    case 'gang-list':
      sheetGangList(el.dataset.g);
      break;
    case 'gmapa':
      sheetTx({ t: 'mapa', g: el.dataset.g, s: UI.site, qu: 'sqft' });
      break;
    case 'gsettle': {
      const st = gangStats(el.dataset.g);
      sheetTx({ t: 'settle', g: el.dataset.g, s: UI.site, a: st.baki > 0 ? String(st.baki) : '' });
      break;
    }
    case 'kharchi':
      sheetKharchi(el.dataset.scope);
      break;
    case 'kharchi-save':
      saveKharchi();
      break;
    case 'upad':
      if (ov && ov.kind === 'labdetail') closeSheet();
      sheetUpad(el.dataset.l);
      break;
    case 'settle':
      closeSheet();
      sheetSettle(el.dataset.l);
      break;
    case 'lab-new':
      sheetLab('', el.dataset.g || (UI.hw && UI.hw !== LOOSE ? UI.hg : ''));
      break;
    case 'lab-edit':
      closeSheet();
      sheetLab(el.dataset.l);
      break;
    case 'lab-detail':
      sheetLabDetail(el.dataset.l);
      break;
    case 'lab-save':
      saveLab(el.dataset.id);
      break;
    case 'lab-del': {
      const l = S.rec.get(el.dataset.id);
      if (!l) break;
      if (usedBy(l.id)) {
        toast('આ મજૂરની ' + usedBy(l.id) + ' entry (હાજરી / ઉપાડ) છે — Delete ને બદલે "ચાલુ" બંધ કરો; એનો હિસાબ સચવાઈ રહેશે.');
        break;
      }
      if (!el.dataset.sure) {
        el.dataset.sure = '1';
        el.textContent = 'ચોક્કસ delete?';
        break;
      }
      putLocal(Object.assign({}, l, { x: true }), { silent: true });
      closeAllSheets();
      render();
      toast('મજૂર delete');
      break;
    }
    case 'range':
      UI.f.range = el.dataset.r;
      render();
      break;
    case 'party-new': {
      const k = el.dataset.k;
      const txo = ov && ov.D ? ov : null;
      if (txo) readTxForm(txo);
      sheetParty(
        '',
        k || 'vendor',
        txo
          ? (p) => {
              txo.D.pt = p.id;
              renderTxBody(txo);
            }
          : null,
      );
      break;
    }
    case 'party-open':
      UI.party = el.dataset.id;
      render();
      break;
    case 'party-back':
      UI.party = '';
      render();
      break;
    case 'party-edit':
      sheetParty(el.dataset.id);
      break;
    case 'party-save':
      saveParty(el.dataset.id);
      break;
    case 'party-del': {
      const p = S.rec.get(el.dataset.id);
      if (!p) break;
      if (usedBy(p.id) || gangsAll().some((g) => g.pt === p.id)) {
        toast('આ પાર્ટીની entries / ગેંગ છે — પહેલાં એ entries બીજી પાર્ટીમાં ફેરવો કે delete કરો; પછી પાર્ટી delete થશે.');
        break;
      }
      if (!el.dataset.sure) {
        el.dataset.sure = '1';
        el.textContent = 'ચોક્કસ delete?';
        break;
      }
      putLocal(Object.assign({}, p, { x: true }), { silent: true });
      closeAllSheets();
      UI.party = '';
      render();
      toast('પાર્ટી delete');
      break;
    }
    default:
      await cloudAct(act, el, ov);
  }
});
document.addEventListener('input', (e) => {
  const el = e.target;
  if (el.dataset.act === 'q') {
    UI.f.q = el.value;
    UI.fq = true;
    renderListOnly();
  } else if (el.dataset.act === 'pq') {
    UI.f.pq = el.value;
    UI.fq = true;
    renderListOnly();
  }
});
document.addEventListener('change', (e) => {
  const el = e.target;
  if (el.dataset.act === 'ftype') {
    UI.f.type = el.value;
    render();
  } else if (el.dataset.act === 'rpool') {
    UI.rpool = el.value;
    render();
  }
});
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && Prt.doc) return closeA4();
  if (e.key === 'Escape' && UI.sheets.length) {
    if (topSheet().typed) return toast('ભરેલું form બંધ કરવું હોય તો ઉપર ✕ દબાવો'); // Esc pressed by mistake does not throw away what was typed
    closeSheet();
  }
  if (e.key === 'Enter' && e.target && e.target.id === 't-a') {
    const b = $('[data-act="tx-save"]', topSheet());
    if (b) b.click();
  }
});
const renderListOnly = debounce(() => {
  render();
  UI.fq = false;
}, 250);
function applyOutdoor() {
  document.documentElement.toggleAttribute('data-outdoor', !!UI.outdoor);
  if (UI.outdoor) document.documentElement.setAttribute('data-outdoor', '1');
  try {
    localStorage.setItem('sh-outdoor', UI.outdoor ? '1' : '0');
  } catch (e) {}
}
