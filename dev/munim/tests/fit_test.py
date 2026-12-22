# fit_test.py <new dir> : the helper keeps to the rules that the live app has got since the version he was written for (1.3.0 -> 1.5.4).
#   A. what he writes is, field by field, what the app's own form writes for the same thing
#   B. supplier's bills, loans, interest, one way of attendance a day, old overtime, odd dates
#   C. the owner's own pocket below zero is his capital, a supervisor's is a mistake
#   D. one opening, never two; none over a shortcut or an invite link
import sys, os, json, time, datetime
from playwright.sync_api import sync_playwright
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import stub
NEW = sys.argv[1]; res = []
IST = datetime.timezone(datetime.timedelta(hours=5, minutes=30)); NOW = datetime.datetime(2026, 12, 22, 10, 30, tzinfo=IST); stub.CLOCK[0] = int(NOW.timestamp() * 1000) - int(time.time() * 1000)
SEED = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'seed.json'), encoding='utf-8')); S1 = next(r['id'] for r in SEED if r['t'] == 'site')
def ok(name, cond, detail=''):
    res.append(bool(cond)); print(('ok  ' if cond else 'BAD ') + name + ('' if cond else '   ' + str(detail)[:1500]), flush=True)
def live(R):
    """The books as they are on the live phone: no head of his own for interest, no opening balance, loads whose bill comes later."""
    R = [json.loads(json.dumps(r)) for r in R if not (r['t'] == 'open' and r['p'] == 'darvin') and not (r['t'] == 'lin')]
    for r in R:
        if r['t'] == 'set': r['cats'] = [c for c in r['cats'] if c['id'] != 'vyaj']
    u = max(r['u'] for r in R) + 1; b = {'u': u, 'by': 'owner', 'w': 'owner'}
    load = lambda i, d, s, pt, it, q, qu, c='mat', **k: dict({'id': i, 't': 'bill', 'd': d, 'a': 0, 's': s, 'n': '', 'p': '', 'm': '', 'c': c, 'pt': pt, 'l': '', 'it': it, 'q': q, 'qu': qu}, **b, **k)
    return R + [dict({'id': 'site2', 't': 'site', 'n': 'TEST Khoraj 220kV S/S', 'code': 'KHR', 'col': 2, 'st': 'active', 'cl': ''}, **b),
        dict({'id': 'lfL3', 't': 'party', 'n': 'TEST Lakhman Patel', 'k': 'lender', 'ph': ''}, **b), dict({'id': 'ln3', 't': 'lin', 'd': '2026-11-02', 'a': 300000, 's': '', 'n': '', 'p': 'darvin', 'm': 'bank', 'c': '', 'pt': 'lfL3', 'l': ''}, **b),
        load('ld1', '2026-12-08', S1, 'lfV3', 'snd', 5, 'brass', veh='GJ 02 X 1111'), load('ld2', '2026-12-10', S1, 'lfV3', 'snd', 5.5, 'brass', veh='GJ 02 X 2222'), load('ld3', '2026-12-15', S1, 'lfV3', 'k20', 21, 'ton'),
        load('ld4', '2026-12-16', 'site2', 'lfV3', 'snd', 6, 'brass'), load('ld5', '2026-12-05', S1, 'lfV1', 'cem', 200, 'થેલી'), load('ld6', '2026-12-06', S1, 'lfV1', 'cem', 150, 'થેલી'),
        dict({'id': 'bn1', 't': 'bill', 'd': '2026-12-07', 's': S1, 'pt': 'lfV1', 'a': 126000, 'c': 'mat', 'cov': ['ld5', 'ld6'], 'n': '', 'bn': 'AC/88', 'bq': [{'it': 'cem', 'qu': 'થેલી', 'q': 352}]}, **b),
        dict({'id': 'in1', 't': 'exp', 'd': '2026-12-01', 'a': 7500, 's': S1, 'n': 'નવેમ્બરનું', 'p': 'darvin', 'm': 'bank', 'c': 'int', 'pt': 'lfL1', 'l': ''}, **b)]
with sync_playwright() as p:
    b = stub.chrome(p); er = []; sheet = stub.Sheet('old', live(SEED)); srv, U = stub.start(NEW, sheet)
    c = b.new_context(viewport={"width": 390, "height": 844}, timezone_id="Asia/Kolkata", locale="en-IN", has_touch=True, is_mobile=True, service_workers="block"); pg = c.new_page(); ev = pg.evaluate
    pg.on('pageerror', lambda e: er.append(str(e)[:300])); pg.on('console', lambda m: er.append(m.text[:300]) if m.type == 'error' and '404' not in m.text else None); pg.clock.set_system_time(NOW)
    pg.goto(U + '/index.html'); pg.wait_for_function("typeof S!=='undefined' && S.loaded"); ev("mjwEnd()"); ev("sheetCloud()"); pg.fill('#c-url', U + '/exec'); pg.fill('#c-key', stub.OWNER_KEY); pg.tap('[data-act="cloud-connect"]'); pg.wait_for_function("Sync.state === 'ok' && S.rec.size > 2000", timeout=60000); pg.wait_for_timeout(300); ev("closeAllSheets()")
    site = lambda s: (ev("(s) => setSite(s)", s), pg.wait_for_timeout(80))
    SNAP = "Object.fromEntries([...S.rec.values()].filter(r => r.t !== 'mud').map(r => [r.id, JSON.stringify(r)]))"
    def diff(a, z):
        o = []
        for k in z:
            if a.get(k) != z[k]: o.append(json.loads(z[k]))
        return sorted(o, key=lambda r: (r['t'], r['id']))
    clean = lambda r, n: {k: v for k, v in r.items() if k not in ('u', 'by', 'w', 'bu', 'vf') + (() if r['t'] == 'att' else ('id',)) + (() if n else ('n',))}
    def told(line, picks=(), site_=None, save=True):
        """Says it to the helper on the real page and presses Save. Returns (what was written, the text on the card)."""
        a = ev(SNAP); ev("closeAllSheets()"); pg.wait_for_timeout(50); pg.tap('.mj-fab'); pg.wait_for_selector('#mu-t'); pg.wait_for_timeout(350); pg.fill('#mu-t', line); pg.wait_for_timeout(450)
        for k, v in picks:
            x = pg.locator('[data-mu="pick"][data-k="%s"][data-v="%s"]' % (k, v))
            if not x.count() and pg.locator('[data-mu="wide"][data-k="%s"]' % k).count(): pg.locator('[data-mu="wide"][data-k="%s"]' % k).first.tap(); pg.wait_for_timeout(120)
            if not x.count(): return [], 'NO CHIP %s=%s in: %s' % (k, v, pg.locator('#mu-r').inner_text() if pg.locator('#mu-r').count() else ev("topSheet().innerText"))
            x.first.scroll_into_view_if_needed(); x.first.tap(); pg.wait_for_timeout(200)
        t = ev("topSheet().innerText")
        if save: pg.tap('#mu-s'); pg.wait_for_timeout(850)
        return diff(a, ev(SNAP)), t
    def form(init, js=''):
        """The same by the app's own form."""
        a = ev(SNAP); ev("closeAllSheets()"); ev("(i) => void sheetTx(i)", init); pg.wait_for_timeout(120)
        if js: ev(js); pg.wait_for_timeout(80)
        for _ in range(3):
            if not pg.locator('[data-act="tx-save"]').count(): break
            pg.locator('[data-act="tx-save"]').first.tap(); pg.wait_for_timeout(900)
        left = ev("topSheet() ? topSheet().innerText.slice(0, 300) : ''"); ev("closeAllSheets()"); return diff(a, ev(SNAP)), left
    def undo(L):
        ev("(ids) => { for (const id of ids) { const r = S.rec.get(id); if (r) putLocal(Object.assign({}, r, { x: true }), { silent: true }); } render(); }", [r['id'] for r in L]); pg.wait_for_timeout(60)
    def same(name, line, init, js='', picks=(), n=False, two=None):
        h, t = told(line, picks); undo(h); f, left = form(init, js)
        if two: f2, left = form(*two); f = sorted(f + f2, key=lambda r: (r['t'], r['id']))
        undo(f); A, B = [clean(r, n) for r in h], [clean(r, n) for r in f]
        ok('%s: “%s” is written as the app\'s own form writes it (%s)' % (name, line, ', '.join(sorted({r['t'] for r in f}))), len(A) >= 1 and A == B, {'helper': A, 'form': B, 'card': t[-500:], 'form left': left})

    # ===== A. every kind of entry: the helper's record and the form's =====
    site(S1); T = '2026-12-22'
    same('expense', 'ડીઝલ 2000 રોકડા', {'t': 'exp', 'a': '2000', 'c': 'dsl', 'p': 'darvin', 'm': 'cash'})
    same('expense by UPI, yesterday', 'ગઈકાલે ચા નાસ્તો 350 upi થી', {'t': 'exp', 'a': '350', 'c': 'food', 'p': 'darvin', 'm': 'upi', 'd': '2026-12-21'})
    same('advance to a gang', 'કાળુને 5000 ઉપાડ', {'t': 'upad', 'a': '5000', 'g': 'lfGK', 'p': 'darvin', 'm': 'cash'})
    lab = next(r for r in SEED if r['t'] == 'lab' and r['id'] == 'lfLC')
    same('advance to a labourer', 'ચોકીદારને 700 ઉપાડ' if 'ચોકી' in lab['n'] else lab['n'].replace('TEST ', '') + ' ને 700 ઉપાડ', {'t': 'upad', 'a': '700', 'l': 'lfLC', 'p': 'darvin', 'm': 'cash'})
    same('settling a gang', 'કાળુનો હિસાબ 3000 ચૂકવ્યો', {'t': 'settle', 'a': '3000', 'g': 'lfGK', 'p': 'darvin', 'm': 'cash'})
    same('paying a supplier', 'અંબુજાને બેંકથી 15000 ચૂકવ્યા', {'t': 'pay', 'a': '15000', 'pt': 'lfV1', 'p': 'darvin', 'm': 'bank'})
    same('goods with their money', 'Banas Sand રેતી 5 બ્રાસ 7500', {'t': 'bill', 'a': '7500', 'pt': 'lfV3', 'it': 'snd', 'q': '5', 'qu': 'brass'})
    same('goods, the money later', 'Banas Sand રેતી 6 બ્રાસ આવી', {'t': 'bill', 'a': '', 'pt': 'lfV3', 'it': 'snd', 'q': '6', 'qu': 'brass'})
    same('goods paid at once', 'અંબુજા સિમેન્ટ 50 થેલી 18000 રોકડા ચૂકવ્યા', {'t': 'bill', 'a': '18000', 'pt': 'lfV1', 'it': 'cem', 'q': '50', 'qu': 'થેલી'}, two=({'t': 'pay', 'a': '18000', 'pt': 'lfV1', 'p': 'darvin', 'm': 'cash'},))
    same('borrowed', 'નરસિંહ દાદા પાસેથી 15000 ઉછીના લીધા', {'t': 'lin', 'a': '15000', 'pt': 'lfL1', 'p': 'darvin', 'm': 'cash'})
    same('given back', 'Lakhman Patel ને 12000 ઉછીના પાછા આપ્યા બેંકથી', {'t': 'lrep', 'a': '12000', 'pt': 'lfL3', 'p': 'darvin', 'm': 'bank'})
    same('lent', 'કનુભાઈને 10000 ઉછીના આપ્યા', {'t': 'lout', 'a': '10000', 'pt': 'lfL2', 'p': 'darvin', 'm': 'cash'})
    same('lent money back', 'કનુભાઈએ 10000 ઉછીના પાછા આપ્યા', {'t': 'lrec', 'a': '10000', 'pt': 'lfL2', 'p': 'darvin', 'm': 'cash'})
    same('interest', 'નરસિંહ દાદાને વ્યાજના 5000 આપ્યા', {'t': 'exp', 'a': '5000', 'c': 'int', 'pt': 'lfL1', 'p': 'darvin', 'm': 'cash'}, n=True)
    same('cash from the bank', 'બેંકમાંથી 20000 ઉપાડ્યા', {'t': 'xfer', 'a': '20000', 'p': 'darvin', 'm': 'bank', 'p2': 'darvin', 'm2': 'cash'})
    same('advance to the supervisor', 'સુરેશને 5000 આપ્યા', {'t': 'xfer', 'a': '5000', 'p': 'darvin', 'm': 'cash', 'p2': next(r['id'] for r in SEED if r.get('sv')), 'm2': 'cash'})
    same('security deposit', 'GETCO માં 50000 SD ભરી', {'t': 'dep', 'a': '50000', 'pt': 'lfC1', 'c': 'sd', 'p': 'darvin', 'm': 'bank'})
    same('security deposit back', 'GETCO પાસેથી 50000 SD પાછી આવી', {'t': 'depr', 'a': '50000', 'pt': 'lfC1', 'c': 'sd', 'p': 'darvin', 'm': 'bank'})
    same('measured work', 'મનુભાઈને 500 ફૂટ 45 ના ભાવે આપ્યા', {'t': 'mapa', 'g': 'lfGS', 'q': '500', 'qu': 'sqft', 'rt': '45'})
    same('money of a bill', 'GETCO RA 4 ના 500000 બેંકમાં આવ્યા', {'t': 'inc', 'a': '500000', 'pt': 'lfC1', 'ra': 'RA-4', 'p': 'darvin', 'm': 'bank'})
    # attendance: the app writes it from its own page
    def att(js, d=T):
        a = ev(SNAP); ev("closeAllSheets()"); ev("(d) => { UI.view = 'hajri'; UI.date = d; render(); }", d); ev(js); pg.wait_for_timeout(150); L = diff(a, ev(SNAP)); ev("closeAllSheets()"); return L
    for name, line, js in (('attendance by heads', 'કાળુની ગેંગ 5 મજૂર 2 બાઈ', "setGangAtt('lfGK', { maj: 5, bai: 2 })"), ('attendance by names, all', 'મનુભાઈની ગેંગ બધા હાજર', "allPresent('lfGS')"), ('a half day', 'Jaga અડધી હાજરી', "setAtt('lfS2', 0.5)")):
        h, t = told(line); undo(h); f = att(js); undo(f); A, B = [clean(r, True) for r in h], [clean(r, True) for r in f]; ok('%s: “%s” is written as the app\'s own page writes it (%d lines)' % (name, line, len(B)), len(A) >= 1 and A == B, {'helper': A, 'app': B, 'card': t[-400:]})

    # ===== B1. a supplier's bill for several loads: one bill that lists them =====
    due = lambda: ev("(() => { const x = supplierStatus().find(y => y.pid === 'lfV3'); return [x.owe, x.trips.length] })()"); o0 = due()
    h, t = told('Banas Sand નું બિલ 45600 આવ્યું', [('into', 'all')], save=False); ok('a bill for the loads at this site: 3 of his 4 are offered together, and the card says what will be written', 'બધા 3 નું ભેગું બિલ' not in t and '3 ફેરાનું એક બિલ નોંધાશે' in t and 'વહેંચાશે' not in t, t[-600:])
    a = ev(SNAP); pg.tap('#mu-s'); pg.wait_for_timeout(850); h = diff(a, ev(SNAP)); o1 = due(); ok('one bill entry is written, the loads stay untouched', len(h) == 1 and h[0]['t'] == 'bill' and h[0]['a'] == 45600 and sorted(h[0]['cov']) == ['ld1', 'ld2', 'ld3'] and h[0]['s'] == S1, h)
    ok('he owes the supplier exactly that much more, and one load (of the other site) still waits', round(o1[0] - o0[0], 2) == 45600 and o1[1] == o0[1] - 3 == 1, [o0, o1]); undo(h)
    a = ev(SNAP); ev("closeAllSheets()"); ev("void sheetBillIn('lfV3')"); pg.wait_for_timeout(150); pg.fill('#bi-a', '45600'); pg.wait_for_timeout(60); pg.tap('[data-act="billin-save"]'); pg.wait_for_timeout(300); f = diff(a, ev(SNAP)); undo(f); ev("closeAllSheets()")
    k = lambda r: {x: (sorted(y) if x == 'cov' else y) for x, y in clean(r, True).items()}
    ok('it is the same entry as by the app\'s own “બિલ આવ્યું”', len(f) == 1 and k(f[0]) == k(h[0]), [f, h])
    h, t = told('Banas Sand નું બિલ 9000 આવ્યું', [('into', 'ld2')]); ok('a bill for one load: the amount goes into that load, as before', len(h) == 1 and h[0]['id'] == 'ld2' and h[0]['a'] == 9000 and h[0]['q'] == 5.5, [h, t[-300:]]); ev("putLocal(Object.assign({}, S.rec.get('ld2'), { a: 0 }), { silent: true })")
    h, t = told('અંબુજાનું બિલ 5000 આવ્યું', save=False); ok('loads that are in a bill already are not offered: their money would be counted twice', '200' not in t and '150 થેલી' not in t and 'ભેગું બિલ' not in t, t[-400:])
    told('Banas Sand નું બિલ 45600 આવ્યું', [('into', 'all')], save=False); ev("putLocal({ id: 'bnX', t: 'bill', d: todayISO(), s: %r, pt: 'lfV3', a: 1, c: 'mat', cov: ['ld1', 'ld2', 'ld3'], n: '' }, { silent: true })" % S1); a = ev(SNAP); pg.tap('#mu-s'); pg.wait_for_timeout(500); ok('the loads came into another bill meanwhile: Save writes nothing and says why', not diff(a, ev(SNAP)) and 'એક બિલમાં ગણાયેલો' in ev("topSheet().innerText"), [diff(a, ev(SNAP)), ev("topSheet().innerText.slice(-300)")]); undo([{'id': 'bnX'}])
    told('Banas Sand નું બિલ 45600 આવ્યું', [('into', 'all')], save=False); a = ev(SNAP); pg.locator('[data-mu="edit"]').first.tap(); pg.wait_for_timeout(300); x = ev("[topSheet().querySelector('#bi-a') ? topSheet().querySelector('#bi-a').value : 'no form', topSheet().querySelectorAll('[data-trip]:checked').length, UI.site]"); ok('the pencil opens the app\'s own bill form with the amount in it', x == ['45600', 3, S1], x)
    pg.tap('[data-act="billin-save"]'); pg.wait_for_timeout(500); h = diff(a, ev(SNAP)); ok('Save there writes it once, and the card is gone', len(h) == 1 and h[0]['a'] == 45600 and ev("!MuS.res || !MuS.res.drafts.length"), [h, ev("MuS.res && MuS.res.drafts.length")]); undo(h); ev("closeAllSheets()")
    ev("setSite('')"); pg.wait_for_timeout(80); h, t = told('Banas Sand નું બિલ 45600 આવ્યું', [('into', 'all')]) if False else ([], ''); ask = ev("(() => { const R = MU.parse('Banas Sand નું બિલ 45600 આવ્યું'); return R.drafts.map(d => [d.s, d.ask.map(a => [a.k, a.o.map(o => o.l)])]) })()"); ok('all sites on top: one bill is offered for the loads of one site only', any('બધા 3 નું ભેગું બિલ' in l for d in ask for q in d[1] for l in q[1]) and not any('બધા 4' in l for d in ask for q in d[1] for l in q[1]), ask)

    # ===== B2. loans and transfers carry no site when all sites stand on top; interest names its lender =====
    for name, line, t0 in (('borrowed', 'નરસિંહ દાદા પાસેથી 15000 ઉછીના લીધા', 'lin'), ('lent', 'કનુભાઈને 10000 ઉછીના આપ્યા', 'lout'), ('from the bank', 'બેંકમાંથી 20000 ઉપાડ્યા', 'xfer')):
        h, t = told(line); ok('all sites on top, %s: no site is asked for and none is written' % name, len(h) == 1 and h[0]['t'] == t0 and h[0]['s'] == '' and 'કઈ site' not in t, [h, t[-300:]]); undo(h)
    h, t = told('ડીઝલ 2000 રોકડા', save=False); ok('all sites on top, an expense: the site is asked, as by the app\'s form', 'site' in t.lower() and ev("!MuS.res.drafts.every(muReady)"), t[-300:])
    site(S1); h, t = told('વ્યાજ 5000 ચૂકવ્યું', save=False); ok('interest with no name: who it was paid to is asked, nothing can be saved before', 'વ્યાજ કોને ચૂકવ્યું' in t and ev("!MuS.res.drafts.some(muReady)"), t[-400:])
    h, t = told('વ્યાજ 5000 ચૂકવ્યું', [('who', 'pt|lfL1')]); ok('the lender chosen: written on his account', len(h) == 1 and h[0]['c'] == 'int' and h[0]['pt'] == 'lfL1', [h, t[-300:]]); undo(h)
    a1 = ev("MU.parse('નરસિંહ દાદાને કેટલું વ્યાજ આપ્યું').answers.map(a => [a.title, a.big])"); ok('“how much interest”: what stands under the app\'s own head', len(a1) == 1 and '7,500' in a1[0][1], a1)

    # ===== B3. attendance =====
    ev("putLocal({ id: 'lfK9', t: 'lab', n: 'TEST Chhagan', k: 'L', s: %r, act: true, ph: '', rates: [{ f: '2000-01-01', r: 500 }], g: 'lfGK' }, { silent: true })" % S1); f = att("setGangAtt('lfGK', { maj: 4 })")
    h, t = told('Chhagan હાજર', save=False); st = ev("MuS.res.drafts.map(d => [d.stop, muReady(d)])"); ok('a gang counted by heads that day: one of its men by name is refused, the day would count twice', len(st) == 1 and 'બે વાર' in (st[0][0] or '') and st[0][1] is False, [st, t[-300:]]); undo(f)
    f = att("putLocal({ id: 'lfK9_' + UI.date, t: 'att', l: 'lfK9', s: %r, d: UI.date, v: 1 }, { silent: true })" % S1); h, t = told('કાળુની ગેંગ 5 મજૂર', save=False); st = ev("MuS.res.drafts.map(d => [d.stop, muReady(d)])"); ok('and the other way round', len(st) == 1 and 'બે વાર' in (st[0][0] or '') and st[0][1] is False, [st, t[-300:]]); undo(f)
    ev("putLocal({ id: 'lfS2_2026-12-22', t: 'att', l: 'lfS2', s: %r, d: '2026-12-22', v: 1, oh: 3, x: true }, { silent: true })" % S1); h, t = told('Jaga હાજર'); ok('a line taken out earlier, filled again: its old overtime does not come back', len(h) == 1 and h[0].get('v') == 1 and 'oh' not in h[0], h); undo(h)
    ev("(() => { for (const r of [...S.rec.values()]) if (r.t === 'att' && r.g === 'lfGK' && r.d > '2026-12-01') putLocal(Object.assign({}, r, { x: true }), { silent: true }); putLocal({ id: 'lfGK_2026-12-08', t: 'att', g: 'lfGK', s: %r, d: '2026-12-08', c: { maj: 6, bai: 3 } }, { silent: true }); putLocal({ id: 'lfGK_2026-12-19', t: 'att', g: 'lfGK', s: %r, d: '2026-12-19', c: { maj: 0, bai: 0 } }, { silent: true }); })()" % (S1, S1)); last = ev("(() => { for (let i = 1; i <= 31; i++) { const r = gangAttOn('lfGK', addDays('2026-12-22', -i)); if (r && attHajri(r) > 0) return [i, r.c]; } return null })()")
    h, t = told('કાળુની ગેંગ હાજર'); f = [clean(r, True) for r in h]; ok('“as last time” for a gang that was off for %s days: found, as by the app\'s own button' % (last and last[0]), last and last[0] > 7 and len(h) == 1 and h[0]['c'] == last[1], [last, h, t[-300:]]); undo(h); g = att("allPresent('lfGK', 'last')"); ok('   the same line as that button writes', [clean(r, True) for r in g] == f, [g, f]); undo(g)
    w = ev("""(() => { const R = MU.parse('ડીઝલ 2000'); const d = R.drafts[0]; const o = []; for (const x of ['2026-12-30', '2012-01-05', '2026-12-23', '2026-12-22']) { MU.fill(d, 'd', x); MU.review(d); o.push([d.d, d.warn.join('|')]); } return o })()"""); ok('a day that has not come, or one long gone, is said on the card (tomorrow and today are not)', 'હજી આવી નથી' in w[0][1] and 'બહુ જૂની' in w[1][1] and 'આવી નથી' not in w[2][1] and 'આવી નથી' not in w[3][1], w)

    # ===== C. the owner's own pocket below zero is his capital =====
    pools = ev("Object.fromEntries(poolBalances())"); neg = [k for k, v in pools.items() if v < -1]; ok('(the books have his own bank or cash below zero, as on the live phone)', any(k.startswith('darvin') for k in neg), pools)
    ask = lambda q: ev("(q) => MU.parse(q).answers.map(a => [a.title, a.big, (a.rows || []).map(r => r.join(' ')).join(' ; '), a.note || '', a.cls || ''])", q)
    A = ask('Darvin પાસે કેટલા છે?'); ok('“how much has Darvin”: from his capital, no minus', len(A) == 1 and 'મૂડીમાંથી' in json.dumps(A, ensure_ascii=False) and '−' not in A[0][1] + A[0][2] and 'exp' not in A[0][4], A)
    A = ask('કુલ કેટલા પૈસા છે?') or ask('હાથમાં કેટલા પૈસા છે?'); ok('“how much money is there”: the same', len(A) == 1 and 'મૂડીમાંથી' in json.dumps(A, ensure_ascii=False) and '−' not in A[0][1] + A[0][2], A)
    A = ask('પૈસાનો અંદાજ'); ok('the forecast says how much will be needed, not on which day it runs out', len(A) == 1 and 'ખૂટશે' not in json.dumps(A, ensure_ascii=False) and 'જોઈશે' in A[0][2], A)
    ch = ev("MU.check().map(x => x.t)"); ok('the daily check: his own pocket is no mistake, loads in a bill do not lack their money', not any('માઇનસ' in x and 'Darvin' in x for x in ch) and not any('AC/88' in x for x in ch), ch[:12])
    lack = ev("(() => { const n = [...S.rec.values()].filter(r => !r.x && r.t === 'bill' && !r.a && (r.q > 0) && !billOf(r)).length; const A = MU.parse('કયા માલનું બિલ બાકી છે?').answers; return [n, A.map(a => a.big)] })()"); ok('loads without their money: only those in no bill (%s)' % lack[0], len(lack[1]) == 1 and int(str(lack[1][0]).replace(',', '') if str(lack[1][0]).isdigit() else 0) <= lack[0], lack)
    sup = next(r['id'] for r in SEED if r.get('sv')); ev("(s) => putLocal({ id: 'big1', t: 'exp', d: todayISO(), a: 900000, s: UI.site, n: 'x', p: s, m: 'cash', c: 'oth', pt: '', l: '' }, { silent: true })", sup); ch = ev("MU.check().map(x => x.t)"); ok('a supervisor\'s pocket below zero still is one', any('માઇનસ' in x and 'Suresh' in x for x in ch), ch[:8]); undo([{'id': 'big1'}])
    # the day's closing
    ev("closeAllSheets()"); clo = ev("""(() => { const out = {}; const d = todayISO(); for (const pid of payers().map(p => p.id)) { const c = cloCash(pid, d); out[pid] = [c.book, !!c.cap]; } return out })()"""); ok('the day\'s closing: cash is counted only where there is something to count against', clo.get(sup, [0, 1])[1] is False and all((v[1] is True) == (v[0] < -0.5) for k, v in clo.items() if k != sup), clo)

    # ===== D. openings =====
    ok('two numbers with a space are no number; one number is', ev("[moNum('4000 5500'), moNum('1,25,000'), moNum('₹ 500'), moNum(' 12.5 %')].map(x => String(x))") == ['NaN', '125000', '500', '12.5'], ev("[moNum('4000 5500'), moNum('1,25,000'), moNum('₹ 500'), moNum(' 12.5 %')].map(x => String(x))"))
    for q, h_, w in (('', '', True), ('?do=exp', '', False), ('?do=hajri', '', False), ('', '#j=abc', False)):
        g = c.new_page(); g.clock.set_system_time(NOW); g.goto(U + '/index.html' + q + h_); g.wait_for_function("typeof S!=='undefined' && S.loaded"); g.wait_for_timeout(350); x = g.evaluate("[!!document.getElementById('mj-wel'), !!document.getElementById('intro'), document.documentElement.classList.contains('mjw0')]"); ok('opened %s: %s' % (('with ' + q + h_) if q + h_ else 'as usual', 'his welcome, once' if w else 'straight to what he came for, no welcome over it'), x == [w, False, True], x); g.close()
    # the installed app: exactly one opening
    INST = "(() => { const m = window.matchMedia.bind(window); window.matchMedia = (q) => (/display-mode:\\s*standalone/.test(q) ? { matches: true, media: q, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {} } : m(q)); })()"
    def opened(wel, day=''):
        c2 = b.new_context(viewport={"width": 390, "height": 844}, timezone_id="Asia/Kolkata", locale="en-IN", has_touch=True, is_mobile=True, service_workers="block"); g = c2.new_page(); g.clock.set_system_time(NOW); g.add_init_script(INST + "; try { " + ("localStorage.setItem('mj3', JSON.stringify({ set: { wel: '%s' }, day: '%s' }))" % (wel, day) if wel else '') + " } catch (e) {}")
        seen = []; g.goto(U + '/index.html', wait_until='commit')
        for _ in range(12):
            try: seen.append(g.evaluate("[!!(document.getElementById('intro') && getComputedStyle(document.getElementById('intro')).display !== 'none'), !!document.getElementById('mj-wel')]"))
            except Exception: pass
            g.wait_for_timeout(90)
        c2.close(); return [any(s[0] for s in seen), any(s[1] for s in seen)]
    ok('the installed app: his welcome alone, not the logo intro before it', opened('')[0] is False, opened('')); x = opened('off'); ok('his welcome switched off: the logo intro of 1.5.4 plays again', x == [True, False], x); x = opened('day', '2026-12-22'); ok('once a day, and he was there today: the logo intro', x == [True, False], x); x = opened('day', '2026-12-21'); ok('once a day, a new day: not the intro', x[0] is False, x)
    ok('no page error', not er, er[:4]); b.close()
print('%d/%d' % (sum(res), len(res))); sys.exit(0 if all(res) else 1)
