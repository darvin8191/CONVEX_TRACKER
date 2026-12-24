// dump.js : reads the whole app: every screen, sheet, A4 paper and figure of CONVEX_TRACKER as { name: hash }. The same file is run in the old and in the new version.
async (opt) => {
  opt = opt || {};
  const H = (s) => { s = String(s); let a = 0xdeadbeef, b = 0x41c6ce57; for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); a = Math.imul(a ^ c, 2654435761); b = Math.imul(b ^ c, 1597334677); } a = Math.imul(a ^ (a >>> 16), 2246822507) ^ Math.imul(b ^ (b >>> 13), 3266489909); b = Math.imul(b ^ (b >>> 16), 2246822507) ^ Math.imul(a ^ (a >>> 13), 3266489909); return (b >>> 0).toString(36) + (a >>> 0).toString(36) + ':' + s.length; };
  // What a version says differently on purpose, written back the way it was before the texts are compared (as INTENDED in test/e2e-upgrade.js):
  // [name, the things it may touch, what is looked for, what it was]. Narrow on purpose: everything else is compared to the letter, and a rule
  // may never drop, add or change a figure (checked below, for every single replacement).
  const kind = (k) => (TYPES[(/^SHEET new (\w+)$/.exec(k) || [])[1]] || {}).l;
  const INTENDED = [
    // 1.6.2 (numbers in munim/app_edits.json, counted from 0), edits 46 and 47: the gang's line and the supplier's line wrap ("ct-w") where they were cut with "…"; their words are the same
    ['gang line wraps', /^હાજરી \S* ?\d{4}-\d\d-\d\d$/, () => /<div class="t2 ct-w">(?=(?:ગણતરીથી|\d+ મજૂર)(?: · |<))/g, '<div class="t2">'],
    ['supplier line wraps', /^પાર્ટી \S* ?due$/, () => /<div class="t2 ct-w">(?=ઉધાર ₹[\d,]+ − ચૂકવ્યા ₹[\d,]+<\/div>)/g, '<div class="t2">'],
    // edit 38: Report → પાર્ટી is laid out anew on a phone, by its class alone: every cell stands in the page in the same order as before
    ['party table has a class', /^(પાનું )?રિપોર્ટ \S* ?\d{4}-\d\d party$/, () => /<table class="rep ct-due">(?=<thead><tr><th>પાર્ટી<\/th><th class="r">બિલ<\/th>)/g, '<table class="rep">'],
    // edit 39: Settings has a line for a number that cannot be read; empty until then (a filled one is a difference)
    ['settings error line, empty', /^SHEET settings$/, () => /<div class="err" id="st-err"><\/div>/g, ''],
    // edit 45: the form of a new entry is titled by its kind: exactly the kind asked for, nothing else
    ['form titled by its kind', /^SHEET new \w+$/, (k) => new RegExp('(?<=<div class="sh-h"><h3>)' + esc(kind(k) || 'no kind').replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '(?=</h3>)', 'g'), 'નવી entry'],
  ];
  const said = Object.fromEntries(INTENDED.map((r) => [r[0], 0])), figs = (s) => (s.match(/\d+/g) || []).join();
  const plain = (k, v) => INTENDED.reduce((x, [name, on, re, to]) => (on.test(k) ? x.replace(re(k), (m) => { if (figs(m) !== figs(to)) return 'RULE TOUCHES A FIGURE: ' + m; said[name]++; return to; }) : x), v);
  if (opt.say) return { say: opt.say.map(([k, v]) => plain(k, v)), said }; // single texts through the same rules (the supervisor's phone)
  const out = {}, full = {}, want = opt.want ? new Set(opt.want) : null; let chars = 0;
  const put = (k, v) => { v = typeof v === 'string' ? v : JSON.stringify(v); if (v === undefined) v = 'undefined'; v = v.split(APP_VER).join('<version>').split(BUILD).join('<build>').split('(' + BUILD.slice(-6) + ')').join('(<build>)'); v = plain(k, v); out[k] = H(v); chars += v.length; if (want && want.has(k)) full[k] = v; };
  const M2O = (m) => (m instanceof Map ? [...m].map(([k, v]) => [k, v instanceof Map ? M2O(v) : v]) : m);
  const TRY = (k, f) => { let v; try { v = f(); } catch (e) { v = 'ERR ' + e.message; } put(k, M2O(v)); };
  closeAllSheets();
  const keep = JSON.stringify(Object.assign({}, UI, { sheets: undefined })), kv = UI.view;
  const V = { hajri: viewHajri, kharch: viewKharch, party: viewParty, report: viewReport };
  const reset = () => Object.assign(UI, { grid: false, hw: '', hg: '', kt: '', kc: '', pk: '', rs: '', rpool: '', party: '', f: { range: 'month', type: '', q: '' }, date: todayISO(), ym: todayISO().slice(0, 7), rym: todayISO().slice(0, 7), site: '' });
  const recsAll = [...S.rec.values()].filter((r) => r.t !== 'mud');
  const papers = (k) => { let D = []; try { D = a4Docs(); } catch (e) { put('A4 ' + k, 'ERR ' + e.message); } for (const d of D) TRY('A4 ' + k + ' · ' + d[0], () => { const x = d[2](); const j = JSON.stringify(x); return j.length > 40 ? j : 'EMPTY ' + j; }); };
  const S_ = [''].concat(sites(true).map((s) => s.id)), T = todayISO();
  const months = [...new Set(recsAll.filter((r) => r.d).map((r) => r.d.slice(0, 7)))].sort();
  // ---- the screens
  for (const s of S_) {
    reset(); UI.site = s; UI.view = 'kharch';
    for (const range of ['month', 'today', 'week', '7', 'all'].concat(months)) {
      UI.f = { range, type: '', q: '' }; UI.kt = UI.kc = '';
      TRY('ખર્ચ ' + s + ' ' + range, () => V.kharch());
    }
    for (const m of months.slice(-7)) {
      UI.ym = m; UI.f = { range: 'month', type: '', q: '' };
      for (const [kt] of KTABS) {
        UI.kt = kt; UI.kc = ''; let h = ''; TRY('ખર્ચ ' + s + ' ' + m + ' ' + kt, () => (h = V.kharch()));
        const subs = [...h.matchAll(/data-act="kc" data-k="([^"]+)"/g)].map((x) => x[1]);
        for (const kc of subs) { UI.kt = kt; UI.kc = kc; TRY('ખર્ચ ' + s + ' ' + m + ' ' + kt + '/' + kc, () => V.kharch()); }
        if (!subs.length || kt === '' || kt === 'exp') { UI.kc = ''; UI.view = 'kharch'; papers('ખર્ચ ' + s + ' ' + m + ' ' + kt); }
      }
    }
    for (const q of ['cement', 'ડીઝલ', '1500', 'zzz']) { UI.kt = UI.kc = ''; UI.f = { range: 'all', type: '', q }; TRY('ખર્ચ ' + s + ' શોધ ' + q, () => V.kharch()); }
    reset(); UI.site = s; UI.view = 'hajri';
    for (let i = 0; i < 45; i++) {
      UI.date = addDays(T, -i); UI.hw = UI.hg = ''; UI.grid = false; let h = ''; TRY('હાજરી ' + s + ' ' + UI.date, () => (h = V.hajri()));
      if (i % 9 === 0 && s) { const d0 = UI.date; const pairs = [...h.matchAll(/data-act="hw"[^>]*data-w="([^"]*)"/g)].map((x) => x[1]).filter(Boolean); for (const w of new Set(pairs)) { UI.date = d0; UI.hw = w; UI.hg = ''; let g = ''; TRY('હાજરી ' + s + ' ' + d0 + ' ' + w, () => (g = V.hajri())); for (const x of new Set([...g.matchAll(/data-act="hg"[^>]*data-g="([^"]*)"/g)].map((y) => y[1]))) { UI.hw = w; UI.hg = x; TRY('હાજરી ' + s + ' ' + d0 + ' ' + w + '/' + x, () => V.hajri()); papers('હાજરી ' + s + ' ' + d0 + ' ' + w + '/' + x); } } UI.hw = UI.hg = ''; papers('હાજરી ' + s + ' ' + d0); }
    }
    for (const m of months.slice(-7)) { UI.grid = true; UI.ym = m; UI.hw = UI.hg = ''; TRY('પત્રક ' + s + ' ' + m, () => V.hajri()); papers('પત્રક ' + s + ' ' + m); }
    reset(); UI.site = s; UI.view = 'party';
    for (const [pk] of [[''], ['due']].concat(PKINDS)) { UI.party = ''; UI.pk = pk; TRY('પાર્ટી ' + s + ' ' + pk, () => V.party()); papers('પાર્ટી ' + s + ' ' + pk); }
    UI.pk = ''; for (const p of parties()) { UI.party = p.id; TRY('ખાતું ' + s + ' ' + p.id, () => V.party()); papers('ખાતું ' + s + ' ' + p.id); }
    reset(); UI.site = s; UI.view = 'report';
    for (const m of months.slice(-8)) for (const rs of ['', 'cash', 'lab', 'mat', 'party', 'ra']) { UI.rym = m; UI.rs = rs; UI.rpool = ''; TRY('રિપોર્ટ ' + s + ' ' + m + ' ' + rs, () => V.report()); if (rs === 'cash') for (const p of payers()) for (const md of MODES) { UI.rpool = p.id + '|' + md[0]; TRY('રોજમેળ ' + s + ' ' + m + ' ' + UI.rpool, () => V.report()); } }
  }
  // the papers of the report are made from the screen itself, so it is drawn for them (without the helper's own bar)
  for (const s of S_) for (const m of months.slice(-3)) for (const rs of ['', 'cash', 'lab', 'mat', 'party', 'ra']) { reset(); UI.site = s; UI.view = 'report'; UI.rym = m; UI.rs = rs; render(); const b = document.querySelector('#vc .mubar'); if (b) b.remove(); put('પાનું રિપોર્ટ ' + s + ' ' + m + ' ' + rs, document.querySelector('#vc').innerHTML); papers('રિપોર્ટ ' + s + ' ' + m + ' ' + rs); }
  // ---- the figures
  for (const s of S_) {
    for (const m of [''].concat(months)) { TRY('siteSummary ' + s + ' ' + m, () => siteSummary(s, m)); TRY('matRegister ' + s + ' ' + m, () => matRegister(s, m)); }
    if (s) for (const m of months) TRY('gridRows ' + s + ' ' + m, () => gridRows(siteOf(s), m, ''));
  }
  TRY('poolBalances', () => poolBalances()); TRY('loansSummary', () => loansSummary()); TRY('depositsSummary', () => depositsSummary()); TRY('supervisorPools', () => supervisorPools()); if (typeof ownCapital === 'function') TRY('ownCapital', () => ownCapital()); if (typeof supplierStatus === 'function') TRY('supplierStatus', () => supplierStatus()); if (typeof billCover === 'function') TRY('billCover', () => [...billCover()].map(([k, b]) => [k, b.id]).sort()); TRY('challanCounts', () => challanCounts()); TRY('recentNotes', () => recentNotes()); TRY('recentVehicles', () => recentVehicles()); TRY('allRows', () => allRows()); TRY('allCats', () => allCats()); TRY('workCats', () => workCats()); TRY('settings', () => settings());
  for (const p of parties()) { TRY('partyBal ' + p.id, () => partyBal(p.id)); TRY('partyBalText ' + p.id, () => partyBalText(p)); TRY('clientSummary ' + p.id, () => clientSummary(p.id)); if (typeof unbilledTrips === 'function') TRY('unbilledTrips ' + p.id, () => unbilledTrips(p.id).map((r) => r.id)); }
  for (const p of payers()) { TRY('poolStatement ' + p.id, () => poolStatement(p.id)); TRY('poolMoves ' + p.id, () => poolMoves(p.id)); }
  for (const g of gangsAll()) for (const m of [''].concat(months)) TRY('gangStats ' + g.id + ' ' + m, () => gangStats(g.id, m ? { ym: m } : undefined));
  for (const l of labsAll()) { for (const m of [''].concat(months)) TRY('labStats ' + l.id + ' ' + m, () => labStats(l.id, m)); TRY('upadLimit ' + l.id, () => upadLimit(l.id)); }
  // ---- the sheets that open over the screens
  const sheet = (k, f) => { closeAllSheets(); try { f(); } catch (e) { put('SHEET ' + k, 'ERR ' + e.message); return; } const t = topSheet(); put('SHEET ' + k, t ? t.innerHTML : 'none'); if (t && t.a4) papers('SHEET ' + k); closeAllSheets(); };
  reset(); UI.site = S_[1] || ''; render();
  sheet('નવી entry', () => sheetNew()); sheet('settings', () => sheetSettings()); sheet('works', () => sheetWorks()); sheet('cats', () => sheetCats()); sheet('sites', () => sheetSites()); sheet('kharchi', () => sheetKharchi('')); sheet('count', () => sheetCount());
  for (const s of sites(true)) sheet('site ' + s.id, () => sheetSite(s.id));
  for (const l of labsAll()) { sheet('lab ' + l.id, () => sheetLabDetail(l.id)); sheet('lab edit ' + l.id, () => sheetLab(l.id)); }
  for (const g of gangsAll()) sheet('gang ' + g.id, () => sheetGang(g.id));
  for (const p of payers()) sheet('pool ' + p.id, () => sheetPool(p.id));
  for (const p of parties()) sheet('party ' + p.id, () => sheetParty(p.id));
  if (typeof sheetBillIn === 'function') { for (const p of parties()) sheet('bill came ' + p.id, () => sheetBillIn(p.id)); for (const r of recsAll) if (!r.x && isBillIn(r)) { sheet('bill ' + r.id, () => sheetBillIn('', r.id)); for (const id of r.cov || []) sheet('load ' + id, () => sheetTx({}, id)); } }
  if (typeof sheetGangList === 'function') for (const g of gangsAll()) sheet('gang list ' + g.id, () => sheetGangList(g.id));
  for (const t of Object.keys(TYPES)) sheet('new ' + t, () => sheetTx({ t }));
  const tx = recsAll.filter((r) => TYPES[r.t] && !r.x).sort((a, b) => (a.id < b.id ? -1 : 1)); for (let i = 0; i < tx.length; i += Math.max(1, Math.floor(tx.length / 160))) sheet('edit ' + tx[i].t + ' ' + tx[i].id, () => sheetTx({}, tx[i].id));
  // ---- what goes out as files: the Excel book and the backup
  const sv = saveFile, got = [];
  try {
    saveFile = async (n, d) => void got.push([n, d]);
    reset(); UI.site = S_[1] || '';
    await exportXlsx(); await exportJson(); UI.ym = months[months.length - 1]; UI.hw = ''; await exportGrid();
    for (const [n, d] of got) {
      if (/json$/.test(n)) { const j = JSON.parse(d); put('FILE ' + n.replace(/\d{4}-\d\d-\d\d/, ''), j.records.filter((r) => r.t !== 'mud').sort((a, b) => (a.id < b.id ? -1 : 1))); }
      else { const w = XLSX.read(d, { type: 'array' }); for (const k of w.SheetNames) put('FILE ' + n.replace(/\d{4}-\d\d-\d\d/, '') + ' / ' + k, XLSX.utils.sheet_to_csv(w.Sheets[k])); }
    }
  } finally { saveFile = sv; }
  // ---- the entries themselves
  put('RECORDS', recsAll.slice().sort((a, b) => (a.id < b.id ? -1 : 1)).map((r) => JSON.stringify(r, Object.keys(r).sort())));
  Object.assign(UI, JSON.parse(keep), { view: kv }); closeAllSheets(); render();
  return { out, full, said, chars, recs: recsAll.length, mud: S.rec.size - recsAll.length };
}
