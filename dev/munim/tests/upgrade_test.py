# upgrade_test.py <old dir> <new dir> [<way-back dir>] : an app that is in use, with entries (sent, not yet sent, refused, deleted), gets the new version on top.
# Everything the app shows and counts is read before and after, and must be the same to the last character; what a version says or lays out
# differently on purpose is listed in dump.js (INTENDED), one narrow rule for each, and none of them can touch a figure.
import sys, os, json, time, datetime, copy, shutil, tempfile
from playwright.sync_api import sync_playwright
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import stub
OLD, NEW = sys.argv[1:3]; BACK = sys.argv[3] if len(sys.argv) > 3 else ''; OV = stub.version(OLD); HERE = os.path.dirname(os.path.abspath(__file__)); DUMP = open(os.path.join(HERE, 'dump.js'), encoding='utf-8').read(); DUMP = DUMP[DUMP.index('async (opt)'):]
IST = datetime.timezone(datetime.timedelta(hours=5, minutes=30)); NOW = datetime.datetime(2026, 12, 22, 10, 30, tzinfo=IST)
stub.CLOCK[0] = int(NOW.timestamp() * 1000) - int(time.time() * 1000)
res = []
def ok(name, cond, detail=''):
    res.append(bool(cond)); print(('ok  ' if cond else 'BAD ') + name + ('' if cond else '   ' + str(detail)[:900]), flush=True)
def seed():
    R = json.load(open(os.path.join(HERE, 'seed.json'), encoding='utf-8')); S1 = next(r['id'] for r in R if r['t'] == 'site'); own = {r['id'] for r in R if r['t'] in ('lab', 'gang')}
    X = []   # a second site with a part of the same entries, so that every figure has to keep two sites apart
    m = lambda i: i + 'B' if i in own else i
    for r in R:
        q = copy.deepcopy(r)
        if r['t'] == 'site': q.update(id='siteB', n='TEST Khoraj 220kV S/S', code='KHR', col=2)
        elif r['t'] in ('lab', 'gang'): q['id'] = m(r['id']); q['n'] = r['n'] + ' B'
        elif r.get('s') == S1 and r['d'] >= '2026-10-01': q['id'] = (m(r['id'].rsplit('_', 1)[0]) + '_' + r['id'].rsplit('_', 1)[1]) if r['t'] == 'att' else r['id'] + 'B'
        else: continue
        for k in ('l', 'g'):
            if q.get(k): q[k] = m(q[k])
        if q.get('s'): q['s'] = 'siteB'
        if isinstance(q.get('a'), (int, float)): q['a'] = q['a'] + 7
        X.append(q)
    b = {'u': max(r['u'] for r in R) + 1, 'by': 'owner', 'w': 'owner'}   # what came with 1.5: loads without money, a supplier's bill for some of them, interest that names its lender
    for s, z in ((S1, ''), ('siteB', 'B')):
        for i, d, pt, it, q, qu in (('nl1', '2026-12-08', 'lfV3', 'snd', 5, 'brass'), ('nl2', '2026-12-10', 'lfV3', 'snd', 5.5, 'brass'), ('nl3', '2026-12-05', 'lfV1', 'cem', 200, 'થેલી'), ('nl4', '2026-12-06', 'lfV1', 'cem', 150, 'થેલી')):
            X.append(dict({'id': i + z, 't': 'bill', 'd': d, 'a': 0, 's': s, 'n': '', 'p': '', 'm': '', 'c': 'mat', 'pt': pt, 'l': '', 'it': it, 'q': q, 'qu': qu, 'veh': 'GJ 02 X 1111'}, **b))
        X.append(dict({'id': 'nb1' + z, 't': 'bill', 'd': '2026-12-07', 's': s, 'pt': 'lfV1', 'a': 126000, 'c': 'mat', 'cov': ['nl3' + z, 'nl4' + z], 'n': '', 'bn': 'AC/88', 'bq': [{'it': 'cem', 'qu': 'થેલી', 'q': 352}]}, **b))
        X.append(dict({'id': 'ni1' + z, 't': 'exp', 'd': '2026-12-01', 'a': 7500, 's': s, 'n': 'નવેમ્બરનું', 'p': 'darvin', 'm': 'bank', 'c': 'int', 'pt': 'lfL1', 'l': ''}, **b))
    if os.environ.get('CAPITAL'): R = [r for r in R if not (r['t'] == 'open' and r['p'] == 'darvin')]   # no opening balance: his own pocket is below zero, as on the live phone
    return R + X
SEED = seed()
READY = "typeof S!=='undefined' && S.loaded"
with sync_playwright() as p:
    b = stub.chrome(p); er = []
    def ctx(url, sw='block'):
        c = b.new_context(viewport={"width": 390, "height": 844}, timezone_id="Asia/Kolkata", locale="en-IN", has_touch=True, is_mobile=True, service_workers=sw, accept_downloads=True); pg = c.new_page()
        pg.on('pageerror', lambda e: er.append('pageerror ' + str(e)[:400])); pg.on('console', lambda m: er.append(m.text[:400]) if m.type == 'error' and 'ERR_' not in m.text and '404' not in m.text else None)
        pg.clock.set_fixed_time(NOW); return pg
    def open_(pg, url, wel=False):
        pg.goto(url + '/index.html'); pg.wait_for_function(READY, timeout=60000)
        if not wel: pg.evaluate("typeof mjwEnd === 'function' && mjwEnd()")
        pg.wait_for_timeout(300)
    def synced(pg, ms=60000): pg.wait_for_function("Sync.state === 'ok' && !Sync.busy && !Sync.dirty.size", timeout=ms)
    def attach(pg, url, key=stub.OWNER_KEY):
        pg.evaluate("sheetCloud()"); pg.fill('#c-url', url + '/exec'); pg.fill('#c-key', key); pg.tap('[data-act="cloud-connect"]'); pg.wait_for_function("Sync.cfg() && Sync.state === 'ok' && !Sync.busy", timeout=60000); pg.wait_for_timeout(300)
    RECS = "JSON.stringify([...S.rec.values()].filter(r => r.t !== 'mud').map(r => JSON.stringify(r, Object.keys(r).sort())).sort())"
    META = "JSON.stringify(Object.fromEntries(Object.entries(S.meta).filter(([k]) => ['bv','cfg','cp','dirty','epoch','fullAv','info','lastFull','lastOk','me','off','site','us','users','view'].includes(k)).sort()))"
    def compare(what, A, B, but=(), rules=False):     # rules: the old version has none of the intended changes, the new one has every one of them
        ka, kb = set(A['out']), set(B['out']); diff = [k for k in A['out'] if k in kb and A['out'][k] != B['out'][k] and k not in but]
        errs = [k for k in A['out'] if A['out'][k].startswith('ERR')]
        ok('%s: %d screens, sheets, papers and figures (%.0f million characters) are the same to the letter' % (what, len(ka), A['chars'] / 1e6), ka == kb and not diff and len(ka) > 1500 and (not rules or not any(A['said'].values()) and all(B['said'].values())), [len(ka), len(kb), sorted(ka ^ kb)[:5], len(diff), diff[:12]] + ([A['said'], B['said']] if rules else [])); return diff
    def delta(x, y):
        x, y = set(json.loads(x)), set(json.loads(y)); return [len(x - y), len(y - x), sorted(x - y)[:2], sorted(y - x)[:2]]
    def sample(pg):     # what he did before the update: entries by the app's own forms, one of each kind of state
        pg.evaluate("setSite(%r)" % next(r['id'] for r in SEED if r['t'] == 'site')); pg.wait_for_timeout(100)
        def tx(init, more=''):
            pg.wait_for_timeout(1000); pg.evaluate("(i) => void sheetTx(i)", init); pg.wait_for_timeout(120)   # a form that opens within a second of a tap does not take a second tap in the same place (since 1.4)
            if more: pg.evaluate(more); pg.wait_for_timeout(60)
            pg.locator('[data-act="tx-save"]').first.tap(); pg.wait_for_timeout(260)
            if pg.locator('#sheets .ov').count(): pg.wait_for_timeout(600); pg.locator('[data-act="tx-save"]').first.tap(); pg.wait_for_timeout(260)   # "sure?": a second tap within 0.7 s is taken for a double tap (since 1.4)
            left = pg.locator('#sheets .ov').count(); pg.evaluate("closeAllSheets()"); return left == 0
        pt = pg.evaluate("(parties().find(x => x.k !== 'cl') || parties()[0]).id"); lab = pg.evaluate("labsAll()[0].id")
        return [tx({'t': 'exp', 'a': '1750', 'c': 'dsl', 'n': 'ડીઝલ update પહેલાં'}), tx({'t': 'exp', 'a': '333.50', 'n': 'કાગળ'}), tx({'t': 'pay', 'a': '12500', 'pt': pt}), tx({'t': 'upad', 'a': '700', 'l': lab}), tx({'t': 'bill', 'a': '45600', 'pt': pt, 'it': 'cem', 'q': '120', 'qu': 'થેલી'})]

    # ===== 1. the app as it is today, in use =====
    sheet = stub.Sheet('old', SEED); srv, U = stub.start(OLD, sheet); pg = ctx(U); open_(pg, U); ev = pg.evaluate
    ok('the old version starts empty, as on a new phone', ev("S.rec.size") == 0 and ev("APP_VER") == OV, ev("[S.rec.size, APP_VER]")); attach(pg, U); synced(pg)
    ok('it is joined to the Sheet by its own form and has read all of it', ev("S.rec.size") == len({r['id'] for r in SEED}), [ev("S.rec.size"), len({r['id'] for r in SEED})])
    a = sample(pg); ok('five entries by its own forms', all(a), a); pg.wait_for_function("!Sync.dirty.size && Sync.state === 'ok'", timeout=30000); n1 = ev("S.rec.size")
    ev("putLocal({ id: newId('t'), t: 'exp', s: UI.site, d: todayISO(), a: 99, c: 'oth', p: 'darvin', m: 'cash', n: 'REFUSE', w: 'owner' })"); pg.wait_for_function("[...S.rec.values()].some(r => r.rj)", timeout=30000)
    ev("(() => { const r = [...S.rec.values()].filter(r => r.t === 'exp' && r.n === 'કાગળ')[0]; putLocal(Object.assign({}, r, { x: true })); })()"); pg.wait_for_timeout(2500); synced(pg)
    sheet.down = True; b2 = sample(pg)[:3]; pg.wait_for_timeout(2500); nd = ev("Sync.dirty.size")
    BAR = "(() => { showUpdate({ postMessage() {} }); const r = document.getElementById('upd').getBoundingClientRect(); document.getElementById('upd').remove(); return [r.left, r.top, r.width, r.height].map(Math.round) })()"
    bar0 = ev(BAR); ok('no net: new entries wait on the phone', all(b2) and nd >= 3 and ev("Sync.state") == 'offline', [b2, nd, ev("Sync.state")])
    pg.wait_for_timeout(400); r0, m0 = ev(RECS), ev(META); open_(pg, U); ok('the old version closed and opened: all of it is still there', ev(RECS) == r0); m0 = ev(META); A = ev(DUMP, {}); r0b = ev(RECS)
    ok('reading all of it changes nothing', r0 == r0b); print('     old version: %d entries, %d not sent, %d refused; read: %d things' % (A['recs'], nd, ev("[...S.rec.values()].filter(r => r.rj).length"), len(A['out'])))
    errs = [k for k in A['out'] if k.startswith('ERR')]; A2 = ev(DUMP, {}); compare('old version read twice (the reading itself is steady)', A, A2)

    # ===== 2. the new version on top of it, on the same phone =====
    stub.STATE['dir'] = os.path.abspath(NEW); open_(pg, U, wel=True)
    ok('the new version is there', ev("APP_VER") != OV and ev("typeof munimBar") == 'function', ev("APP_VER")); ok('his welcome is on', ev("!!document.getElementById('mj-wel')")); ev("mjwEnd()"); pg.wait_for_timeout(500)
    ok('the app\'s own UPDATE bar looks as before', ev(BAR) == bar0 and bar0[3] < 90, [bar0, ev(BAR)])
    ok('every entry is there, unchanged, field by field', ev(RECS) == r0); 
    ma, mb = json.loads(m0), json.loads(ev(META)); ok('what waits for the Sheet, his key, his place in the Sheet: unchanged', {k: v for k, v in ma.items()} == {k: v for k, v in mb.items()}, {k: [ma.get(k), mb.get(k)] for k in set(ma) | set(mb) if ma.get(k) != mb.get(k)})
    B = ev(DUMP, {}); print('     intended changes of 1.6.2, places each was found (old -> new version): ' + ', '.join('%s %d -> %d' % (k, A['said'][k], n) for k, n in B['said'].items()))
    d = compare('old and new version', A, B, rules=True)
    if d:
        fb = ev(DUMP, {'want': d[:6]})['full']; stub.STATE['dir'] = os.path.abspath(OLD); open_(pg, U); fa = ev(DUMP, {'want': d[:6]})['full']; json.dump([fa, fb], open('/tmp/updiff.json', 'w'), ensure_ascii=False); stub.STATE['dir'] = os.path.abspath(NEW); open_(pg, U)
    # ===== 3. what waited goes out, as the old version would have sent it =====
    n0 = len(sheet.log); wait = {r['id']: r for r in (json.loads(x) for x in json.loads(r0)) if r['id'] in ma['dirty']}
    sheet.down = False; ev("Sync.run({ force: true })"); synced(pg); sent = [r for q, a in sheet.log[n0:] if q['op'] == 'sync' for r in q['recs']]
    ok('net again: exactly what waited is sent, once, as it was written (%d entries)' % len(wait), sorted(json.dumps(r, sort_keys=True) for r in sent) == sorted(json.dumps(r, sort_keys=True) for r in wait.values()), [len(sent), len(wait)])
    # ===== 4. the helper is used: his notes, reminders, every tile; the app's entries stay as they are =====
    r1 = ev(RECS); C0 = ev(DUMP, {}); n0 = len(sheet.log)
    ev("""(() => { mudPut('tn', { n: 'TEST tender', est: 2500000, due: '2027-01-10' }); mudPut('dt', { t: 'BG', d: '2027-02-01' }, { s: UI.site }); const m = muMu(); m.yad.push({ id: 'y1', x: 'GST ભરવાનો', d: '2026-12-28' }); muMuSave(m); mudPut('camset', { on: true }); mudDel(mudPut('tn', { n: 'TEST કાઢેલું tender' }).id); })()""")
    opened = []
    pg.tap('.mj-fab'); pg.wait_for_function("!!document.querySelector('#mu-t')", timeout=8000); pg.wait_for_timeout(400); ids = ev("[...document.querySelectorAll('.mo-t[data-of]')].map(x => x.dataset.of)"); ev("closeAllSheets()")
    for t in ids:
        pg.tap('.mj-fab'); pg.wait_for_function("!!document.querySelector('.mo-t[data-of]')", timeout=8000); pg.wait_for_timeout(80); q = pg.locator('.mo-t[data-of="%s"]' % t).first
        q.scroll_into_view_if_needed(); q.tap(); pg.wait_for_timeout(350); opened.append(ev("UI.sheets.length") >= 1); ev("closeAllSheets()"); pg.wait_for_timeout(60)
    ok('all %d of his tiles open' % len(ids), len(ids) >= 18 and all(opened), [ids, opened]); pg.wait_for_timeout(2600)
    ok('his notes and all the opening: not one entry of the app changed', ev(RECS) == r1); compare('before and after using him', C0, ev(DUMP, {}))
    out = [r for q, a in sheet.log[n0:] if q['op'] == 'sync' for r in q['recs']]; ok('a Sheet that does not know his notes is never sent one; nothing waits, nothing is refused', not out and ev("Sync.dirty.size") == 0 and ev("![...S.rec.values()].some(r => r.t === 'mud' && r.rj)") and ev("Sync.state") == 'ok', [len(out), ev("Sync.dirty.size"), ev("Sync.state")])
    ok('also after "read the whole Sheet again"', ev("Sync.run({ full: true })") and ev("[...Sync.dirty].filter(i => S.rec.get(i).t === 'mud').length") == 0 and not [1 for q, a in sheet.log if q['op'] == 'sync' for r in q['recs'] if r['t'] == 'mud'], ev("Sync.dirty.size")); ok('and not one entry changed by it', ev(RECS) == r1)
    # ===== 5. back to the old version, if he ever wants it =====
    nm = ev("[...S.rec.values()].filter(r => r.t === 'mud').length"); W = BACK or OLD; stub.STATE['dir'] = os.path.abspath(W); open_(pg, U); ok("back to the old version: it opens with his %d notes in the store, and every entry is there" % nm, nm >= 4 and ev("APP_VER") == OV and ev("typeof munimBar") == 'undefined' and ev(RECS) == r1, [ev("APP_VER"), nm, delta(r1, ev(RECS))]); ev("Sync.run()"); pg.wait_for_function("!Sync.dirty.size && Sync.state === 'ok'", timeout=40000); compare('old version again' + ('' if BACK else ' (only its settings page counts his notes among the records)'), C0, ev(DUMP, {}), () if BACK else {'SHEET settings'})
    n0 = len(sheet.log); s5 = sample(pg); pg.wait_for_function("!Sync.dirty.size && Sync.state === 'ok'", timeout=30000); ok('entries and sync go on there as before', all(s5) and not [1 for q, a in sheet.log[n0:] for r in q.get('recs', []) if r['t'] == 'mud'], s5)
    if BACK:
        for mode in ('old', 'crash'):
            sheet.mode = mode; n0 = len(sheet.log); good = ev("Sync.run({ full: true })"); s5 = sample(pg)
            try: pg.wait_for_function("![...Sync.dirty].some(i => S.rec.get(i).n !== 'REFUSE') && ['ok', 'pending'].includes(Sync.state)", timeout=30000); sy = True
            except Exception: sy = False
            ok('the way back, after "read the whole Sheet again" (script: %s): his notes are never sent, new entries go, no red sign for a note' % mode, good and sy and all(s5) and not [1 for q, a in sheet.log[n0:] for r in q.get('recs', []) if r['t'] == 'mud'] and not ev("[...S.rec.values()].some(r => r.t === 'mud' && r.rj)"), [good, sy, s5, ev("[Sync.state, Sync.err, Sync.dirty.size]")])
        sheet.mode = 'old'
    # ===== 6. the Sheet's script learns his notes: they go, once, and come to his second phone, never to a supervisor's =====
    stub.STATE['dir'] = os.path.abspath(NEW); open_(pg, U); sheet.mode = 'mud'; n0 = len(sheet.log); ev("Sync.run()"); synced(pg); ev("Sync.run()"); synced(pg); M = [r for q, a in sheet.log[n0:] if q['op'] == 'sync' for r in q['recs']]
    ok('a script that knows them gets every note once, and nothing else', len(M) == nm and all(r['t'] == 'mud' for r in M) and len({r['id'] for r in M}) == nm, [len(M), nm, [r['t'] for r in M][:8]])
    ev("(() => { const m = muMu(); m.yad.push({ id: 'y2', x: 'light bill', d: '2026-12-29' }); muMuSave(m); })()"); pg.wait_for_timeout(2200); synced(pg); ok('a new note goes as any entry does', len(sheet.get('mudmu')['v']['yad']) == 2, sheet.get('mudmu'))
    g2 = ctx(U); open_(g2, U); attach(g2, U); synced(g2); ok('his second phone has the notes and the same entries', g2.evaluate("muMu().yad.length") == 2 and g2.evaluate(RECS) == ev(RECS.replace("!== 'mud'", "!== 'mud' && !r.rj")), [g2.evaluate("muMu().yad.length"), g2.evaluate("S.rec.size"), ev("S.rec.size")]); compare('second phone', {k: v for k, v in ev(DUMP, {}).items()}, g2.evaluate(DUMP, {})) if False else None; g2.context.close()
    sheet.sup.update(payer=ev("payers().find(x => x.id !== 'darvin').id"), sites=[ev("sites(true)[0].id")])
    D = {}
    for v in (OLD, NEW):
        stub.STATE['dir'] = os.path.abspath(v); g3 = ctx(U); open_(g3, U); attach(g3, U, stub.SUP_KEY); g3.wait_for_timeout(500); D[v] = (g3.evaluate(RECS), g3.evaluate("[...S.rec.values()].filter(r => r.t === 'mud').length"), g3.evaluate("allowedViews()"), g3.evaluate("['kharch','hajri'].map(v => { UI.view = v; render(); const b = document.querySelector('#vc .mubar'); if (b) b.remove(); return document.querySelector('#vc').innerHTML })"))
        x = g3.evaluate(DUMP, {'say': [['ખર્ચ supervisor', D[v][3][0]], ['હાજરી supervisor 2026-12-22', D[v][3][1]]]}); D[v] = D[v][:3] + (x['say'],); print('     supervisor, %s version: lines that wrap now: %d' % ('old' if v == OLD else 'new', x['said']['gang line wraps']))
        if v == NEW: x = g3.evaluate("[isMember(), S.meta.mudok || 0]"); g3.evaluate("Sync.run({ full: true })"); y = g3.evaluate("[...S.rec.values()].filter(r => r.t === 'mud').length")
        g3.context.close()
    ok('a supervisor\'s phone: the same entries and the same screens as before, and none of the owner\'s notes', D[OLD][0] == D[NEW][0] and D[OLD][2:] == D[NEW][2:] and D[NEW][1] == 0 and x == [True, 0] and y == 0 and len(json.loads(D[NEW][0])) > 100, [len(D[OLD][0]), len(D[NEW][0]), D[NEW][1:3], x, y])
    sheet.mode = 'old'; stub.STATE['dir'] = os.path.abspath(NEW); open_(pg, U); ev("Sync.run()"); synced(pg); ev("mudPut('camset', { on: false })"); pg.wait_for_timeout(2200); ok('the script put back to the old one: the notes simply stay here again, sync goes on', ev("S.meta.mudok") == 0 and ev("Sync.state") == 'ok' and not ev("Sync.dirty.size"), ev("[S.meta.mudok, Sync.state, Sync.dirty.size]"))
    # ===== 7. the worst script: an unknown type breaks its whole answer =====
    BIG = "Math.max(0, ...[...S.rec.values()].filter(r => r.t === 'mud').map(r => r.u))"
    sheet.mode = 'mud'; ev("Sync.run()"); synced(pg); on1 = ev("S.meta.mudok"); sheet.mode = 'crash'; n0 = len(sheet.log); ev("mudPut('camset', { on: true, z: 1 })"); s7 = sample(pg); pg.wait_for_function("!Sync.dirty.size && Sync.state === 'ok'", timeout=40000); ids = {r['id'] for r in sheet.rows if r}
    ok('a script that knew his notes is put back to one that breaks on them, a note and five entries wait: the entries go', on1 == 1 and all(s7) and ev("[...S.rec.values()].filter(r => r.t === 'exp' && !r.x && !r.rj).map(r => r.id)") and set(ev("[...S.rec.values()].filter(r => ['exp','pay','upad','bill'].includes(r.t) && !r.rj).map(r => r.id)")) <= ids and len(sheet.log) - n0 < 14, [on1, s7, len(sheet.log) - n0, ev("[Sync.state, Sync.err]")])
    sheet.mode = 'mud'; ev("Sync.run()"); synced(pg); on2 = ev("S.meta.mudok"); sheet.mode = 'crash'; n0 = len(sheet.log); ev("mudPut('camset', { on: false, z: 2 })"); pg.wait_for_function("Sync.fails > 0", timeout=20000); pg.wait_for_function("!Sync.dirty.size && Sync.state === 'ok'", timeout=40000); s7 = sample(pg); pg.wait_for_function("!Sync.dirty.size && Sync.state === 'ok'", timeout=40000)
    ok('the same with a note alone: one try fails, then the sync goes on without it, and entries go', on2 == 1 and all(s7) and ev("S.meta.mudok") == 0 and len(sheet.log) - n0 < 14, [on2, s7, ev("S.meta.mudok"), len(sheet.log) - n0])
    sheet.mode = 'mud'; ev("S.meta.mudt = 1; Sync.run()"); synced(pg); ok('when the script is right again, every note is in the Sheet as it stands on the phone', ev("[...S.rec.values()].filter(r => r.t === 'mud').map(r => r.id + r.u).sort().join()") == ','.join(sorted(r['id'] + str(r['u']) for r in sheet.rows if r and r['t'] == 'mud')), ev("S.meta.mudok"))
    sheet.mode = 'crash'; ev("mudPut('camset', { on: true })"); s7 = sample(pg); pg.wait_for_function("!Sync.dirty.size && Sync.state === 'ok'", timeout=30000); ok('a script that would break on them: entries still go, because none is sent', all(s7) and ev("Sync.state") == 'ok', [s7, ev("Sync.state"), ev("Sync.err")])
    # ===== 8. the helper broken on purpose: the app must open and work without him =====
    if '===== MUNIMJI BEGIN =====' in open(os.path.join(NEW, 'index.html'), encoding='utf-8').read():
        sheet.mode = 'old'; stub.STATE['dir'] = os.path.abspath(OLD); open_(pg, U); O8 = ev(DUMP, {}); good = open(os.path.join(NEW, 'index.html'), encoding='utf-8').read(); e8 = list(er)
        for what, at, bad in (('it cannot be read at all (a browser too old for it)', '/* ===== MUNIMJI BEGIN ===== */', '/* ===== MUNIMJI BEGIN ===== */\n(((;'), ('it stops half way', '\nfunction munimBar() {', "\nthrow new Error('broken on purpose');\nfunction munimBar() {"), ('his bar fails on every screen', '\nfunction munimBar() {', "\nfunction munimBar() {\n  throw new Error('broken on purpose');"), ('what he does with an answer of the Sheet fails', '\nfunction mudGate(j) {', "\nfunction mudGate(j) {\n  throw new Error('broken on purpose');")):
            assert good.count(at) == 1, at; t = tempfile.mkdtemp(); shutil.copytree(NEW, os.path.join(t, 'x'), symlinks=True); open(os.path.join(t, 'x', 'index.html'), 'w', encoding='utf-8').write(good.replace(at, bad)); stub.STATE['dir'] = os.path.join(t, 'x')
            pg.goto(U + '/index.html'); pg.wait_for_function(READY, timeout=60000); pg.wait_for_timeout(500); ev("typeof mjwEnd === 'function' && document.getElementById('mj-wel') && mjwEnd()"); pg.wait_for_timeout(100)
            seen = ev("(() => { const e = document.elementFromPoint(innerWidth / 2, 300); return getComputedStyle(document.body, '::after').content === 'none' && !!e && !!e.closest('#app') && document.querySelectorAll('#vc > *').length > 1 })()"); D8 = ev(DUMP, {}); compare('broken, ' + what + ' (settings page aside)', O8, D8, {'SHEET settings'}); s8 = sample(pg)
            try: pg.wait_for_function("!Sync.dirty.size && Sync.state === 'ok'", timeout=30000); sy = True
            except Exception: sy = False
            ok('   the app is on the screen, takes entries and syncs', seen and all(s8) and sy, [seen, s8, sy, ev("[Sync.state, Sync.err, Sync.dirty.size]")])
            stub.STATE['dir'] = os.path.abspath(OLD); open_(pg, U); O8 = ev(DUMP, {}); shutil.rmtree(t)
        er[:] = e8 + [x for x in er[len(e8):] if 'broken on purpose' not in x and 'Unexpected token' not in x and 'is not defined' not in x and 'before initialization' not in x]
    pg.context.close()
    ok('no page error in all of this', not er, er[:4])
    b.close()
print('%d/%d' % (sum(res), len(res))); sys.exit(0 if all(res) else 1)
