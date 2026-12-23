# t161_ln3.py <build folder> [screenshot folder] : the third round of reading a typed line. A percentage beside a cut ("2% TDS") is
# never rupees and never men: without its rupees the card of the money asks for them. GST words beside a bill are no entry of their
# own. "The rest" of a gang after one man; a user's pocket goes on after a comma. The clock stands at 22 Dec 2026.
import sys, os, json, time, datetime
from playwright.sync_api import sync_playwright
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
sys.dont_write_bytecode = True
import stub

DIST = os.path.abspath(sys.argv[1])
SHOTS = sys.argv[2] if len(sys.argv) > 2 else None
IST = datetime.timezone(datetime.timedelta(hours=5, minutes=30))
SEED = json.load(open(os.path.join(HERE, 'seed.json'), encoding='utf-8'))
S0 = 'mxo6yu9v9rqpbo'
OK = [0]
BAD = []


def chk(name, cond, got=''):
    if cond:
        OK[0] += 1
    else:
        BAD.append(name)
        print('FAIL', name.replace('\n', ' / '), '|', json.dumps(got, ensure_ascii=False)[:420])


CARD = r"""const card = (d) => ({ t: d.t, a: d.a, c: d.c, d: d.d, m: d.m, p: d.p, gs: d.gs || 0, dd: d.dd || {}, info: d.info, who: d.g || d.l || d.pt || '', it: d.it, q: d.q, qu: d.qu, n: d.n || '', warn: d.warn,
  ready: !d.stop && !d.ask.some(a => !a.soft) && !(d.need || []).length, ask: d.ask.filter(a => !a.soft).map(a => [a.k, a.q, a.o.map(o => o.l)]), need: d.need,
  rec: d.t === 'att' && (d.g || d.l) ? MU.toRec(JSON.parse(JSON.stringify(d))).map(r => [r.c ? Object.fromEntries(Object.entries(r.c).filter(x => x[1])) : r.v, r.oh || 0]) : [] });"""
READ = '(x) => { ' + CARD + ' const R = MU.parse(x); return { d: R.drafts.map(card), notes: R.notes.map(n => n.why), ans: R.answers.map(a => a.title), miss: R.miss.length }; }'
# the line, the card (0, 1 ...), the kind of question and the words of the answer that is tapped -> the card after the tap
TAP = '([x, i, k, l]) => { ' + CARD + """ const d = MU.parse(x).drafts[i], a = d && d.ask.find(a => a.k === k), o = a && a.o.find(o => o.l.includes(l));
  if (!o) return { none: a ? a.o.map(o => o.l) : d ? d.ask.map(a => a.k) : 'no card' }; if (o.v === 'drop') return { drop: true }; MU.choose(d, k, o.v); return card(d); }"""


def main(p):
    now = datetime.datetime(2026, 12, 22, 10, 30, tzinfo=IST)
    stub.CLOCK[0] = int(now.timestamp() * 1000) - int(time.time() * 1000)
    b = stub.chrome(p)
    srv, U = stub.start(DIST, stub.Sheet('mud', SEED))
    c = b.new_context(viewport={'width': 390, 'height': 844}, timezone_id='Asia/Kolkata', locale='en-IN', has_touch=True, is_mobile=True, service_workers='block')
    pg = c.new_page()
    ev = pg.evaluate
    errs = []
    pg.on('pageerror', lambda e: errs.append(str(e)[:300]))
    pg.on('console', lambda m: errs.append(m.text[:300]) if m.type == 'error' and 'munim' in m.text else None)
    pg.add_init_script("localStorage.setItem('mj3', JSON.stringify({set:{wel:'off'}}))")
    pg.clock.set_system_time(now)
    pg.goto(U + '/index.html')
    pg.wait_for_function("typeof S!=='undefined' && S.loaded")
    ev("typeof mjwEnd==='function'&&mjwEnd()")
    ev("sheetCloud()")
    pg.fill('#c-url', U + '/exec')
    pg.fill('#c-key', stub.OWNER_KEY)
    pg.tap('[data-act="cloud-connect"]')
    pg.wait_for_function("Sync.state==='ok' && S.rec.size>2000", timeout=60000)
    pg.wait_for_timeout(300)
    ev("closeAllSheets()")
    ev("(x)=>setSite(x)", S0)
    rd = lambda x: ev(READ, x)
    fits = lambda d, w: all(d.get(k) == v for k, v in w.items())

    def asks(line, k, says, opts=None, **card):  # one card, not ready, with this question
        R = rd(line)
        d = R['d'][0] if len(R['d']) == 1 else None
        a = next((a for a in d['ask'] if a[0] == k), None) if d else None
        chk(line + ' → asks', bool(a) and not d['ready'] and says in a[1] and (opts is None or a[2] == opts) and fits(d, card), R)

    def cards(line, *want):  # every card, in order; ready unless told otherwise
        R = rd(line)
        chk(line, len(R['d']) == len(want) and all(d['ready'] == w.get('ready', True) and fits(d, {k: v for k, v in w.items() if k != 'ready'}) for d, w in zip(R['d'], want)), R)
        return R

    def tap(line, k, l, i=0, **want):
        d = ev(TAP, [line, i, k, l])
        want.setdefault('ready', True)
        chk(line + ' → ' + l, fits(d, want), d)

    GETCO, KALU, AMB, SUR = 'lfC1', 'lfGK', 'lfV1', 'mxo6yuwlmeepv5'
    CUTQ = 'TDS ના કેટલા રૂપિયા કપાયા? નીચે “TDS ₹” માં લખો.'
    NOTDS = ['TDS વગર નોંધો']

    # ---- 1. a percentage beside a cut
    for line, say, a in (('GETCO 850000 આવ્યા 2% TDS', '2% TDS', 850000), ('GETCO 850000 આવ્યા TDS 2%', 'TDS 2%', 850000), ('GETCO 850000 આવ્યા TDS @ 2%', 'TDS 2%', 850000),
                         ('GETCO 850000 આવ્યા 2 ટકા TDS', '2 ટકા TDS', 850000), ('GETCO 850000 આવ્યા બે ટકા ટીડીએસ', 'બે ટકા ટીડીએસ', 850000), ('GETCO 850000 આવ્યા 2 percent TDS', '2 percent TDS', 850000),
                         ('GETCO 850000 આવ્યા 2 પરસેન્ટ TDS', '2 પરસેન્ટ TDS', 850000), ('GETCO 850000 આવ્યા 2% TDS કપાયો', '2% TDS', 850000), ('GETCO 850000 આવ્યા 2 ટકા TDS કપાયો', '2 ટકા TDS', 850000),
                         ('GETCO 850000 આવ્યા. 2% TDS કપાયો.', '2% TDS', 850000), ('2% TDS કાપીને GETCO ના 833000 આવ્યા', '2% TDS', 833000), ('850000 આવ્યા 2% TDS', '2% TDS', 850000),
                         ('ગેટકોએ 850000 આપ્યા 2% TDS કાપીને', '2% TDS', 850000), ('GETCO 850000 avya 2% TDS', '2% TDS', 850000), ('2% TDS 833000 GETCO ના આવ્યા', '2% TDS', 833000)):
        asks(line, 'lx', '“' + say + '”: ' + CUTQ, NOTDS, t='inc', a=a, who=GETCO, dd={}, n=say, warn=[])
    asks('GETCO 850000 આવ્યા 1% લેબર સેસ', 'lx', '“1% લેબર સેસ”: લેબર સેસના કેટલા રૂપિયા કપાયા? નીચે “બીજી કપાત ₹” માં લખો.', ['લેબર સેસ વગર નોંધો'], a=850000, dd={}, n='1% લેબર સેસ', warn=[])
    asks('GETCO 850000 આવ્યા GST TDS 2%', 'lx', '“GST TDS 2%”: GST-TDS ના કેટલા રૂપિયા કપાયા? નીચે “GST-TDS ₹” માં લખો.', ['GST-TDS વગર નોંધો'], a=850000, dd={}, n='GST TDS 2%', warn=[])
    asks('GETCO 850000 આવ્યા 5% રીટેન્શન', 'lx', 'રીટેન્શનના કેટલા રૂપિયા કપાયા? નીચે “Retention / SD ₹” માં લખો.', dd={}, n='5% રીટેન્શન')
    asks('GETCO 850000 આવ્યા 1% રોયલ્ટી', 'lx', 'રોયલ્ટીના કેટલા રૂપિયા કપાયા? નીચે “Royalty ₹” માં લખો.', dd={}, a=850000)
    for line, n in (('GETCO 850000 આવ્યા 2% TDS અને 5% રીટેન્શન', '2% TDS 5% રીટેન્શન'), ('GETCO 850000 આવ્યા, 2% TDS કપાયો અને 5% રીટેન્શન કપાયું', '2% TDS 5% રીટેન્શન')):
        asks(line, 'lx', '“2% TDS”, “5% રીટેન્શન”: કેટલા રૂપિયા કપાયા? નીચે “TDS ₹” અને “Retention / SD ₹” માં લખો.', ['કપાત વગર નોંધો'], a=850000, dd={}, n=n, warn=[])
    asks('GETCO 850000 આવ્યા TDS 17000 રીટેન્શન 5%', 'lx', '“રીટેન્શન 5%”: રીટેન્શનના કેટલા', ['રીટેન્શન વગર નોંધો'], a=850000, dd={'tds': 17000}, n='રીટેન્શન 5%')
    # the bill and what came were told: what is missing is offered, and only that
    asks('GETCO નું બિલ 5 લાખનું, 2% TDS કપાયા, 490000 આવ્યા', 'lx', '“2% TDS”: ' + CUTQ, ['₹10,000 (Gross − મળ્યા)'] + NOTDS, a=490000, gs=500000, dd={}, n='2% TDS')
    tap('GETCO નું બિલ 5 લાખનું, 2% TDS કપાયા, 490000 આવ્યા', 'lx', '₹10,000', a=490000, dd={'tds': 10000}, n='2% TDS', warn=[])
    asks('GETCO નું બિલ 5 લાખનું, 2% TDS, 5% SD, 465000 આવ્યા', 'lx', 'કેટલા રૂપિયા કપાયા?', ['કપાત વગર નોંધો'], a=465000, gs=500000)
    tap('GETCO નું બિલ 5 લાખનું, TDS 10000 અને 5% રીટેન્શન કપાયા, 465000 આવ્યા', 'lx', '₹25,000', a=465000, dd={'tds': 10000, 'ret': 25000}, warn=[])
    tap('GETCO 850000 આવ્યા 2% TDS', 'lx', 'TDS વગર', a=850000, dd={}, n='2% TDS')
    # its rupees were told right beside it
    for line, dd in (('GETCO 850000 આવ્યા 2% TDS 17000', {'tds': 17000}), ('GETCO 850000 આવ્યા TDS 2% 17000', {'tds': 17000}), ('GETCO 850000 આવ્યા TDS 2% ના 17000', {'tds': 17000}), ('GETCO 850000 આવ્યા TDS 17000 (2%)', {'tds': 17000}),
                     ('GETCO 850000 આવ્યા, TDS 2%, 17000 કપાયા', {'tds': 17000}), ('GETCO 850000 આવ્યા 17000 TDS 2%', {'tds': 17000}), ('GETCO 850000 આવ્યા 2% GST TDS 14407', {'gst': 14407}), ('GETCO 850000 આવ્યા TDS 17000', {'tds': 17000}),
                     ('GETCO 850000 આવ્યા 2% TDS 17000 5% રીટેન્શન 42500', {'tds': 17000, 'ret': 42500})):
        cards(line, dict(t='inc', a=850000, who=GETCO, dd=dd, warn=[]))
    # not money received: neither men nor rupees
    cards('કાળુને 5000 ઉપાડ 2% કપાત', dict(t='upad', a=5000, who=KALU, n='2% કપાત'))
    cards('અંબુજાને 50000 આપ્યા 2% TDS', dict(t='pay', a=50000, who=AMB, n='2% TDS', warn=[]))
    cards('GETCO 850000 આવ્યા, ડીઝલ 2000, 2% TDS', dict(t='inc', a=850000, ready=False), dict(t='exp', a=2000, n=''))
    cards('SD 5% ભરી 50000', dict(t='dep', a=50000, c='sd'))
    cards('5% રીટેન્શન પાછી આવી 42500', dict(t='inc', a=42500))
    R = rd('2% TDS કેટલો થાય')
    chk('a question stays a question', not R['d'] and R['ans'] and 'TDS' in R['ans'][0], R)
    R = rd('રમેશને 98000 આપ્યા TDS કાપીને')
    chk('as it was: nothing noted, and he is told', not R['d'] and len(R['notes']) == 1, R)
    cards('GETCO 850000 આવ્યા', dict(t='inc', a=850000, dd={}, n=''))

    # ---- 2. GST words beside a bill
    G = dict(t='bill', who=AMB, it='cem', q=50)
    cards('ગઈ વખતના ભાવે રેતી 5 બ્રાસ Banas Sand 18% GST', dict(t='bill', it='snd', q=5, n='18% GST'))
    cards('18% GST સાથે સિમેન્ટ 50 થેલી અંબુજા 19000', dict(G, a=19000, n='18% GST સાથે'))
    cards('સિમેન્ટ 50 થેલી અંબુજા 19000 GST સાથે', dict(G, a=19000, n='GST સાથે'))
    for w in ('GST સહિત', 'GST included', 'incl GST'):
        cards('સિમેન્ટ 50 થેલી અંબુજા 19000 ' + w, dict(G, a=19000, n=w))
    for w in ('GST અલગ', 'GST extra', 'GST એક્સ્ટ્રા', 'GST બહાર', 'GST પ્લસ'):
        asks('સિમેન્ટ 50 થેલી અંબુજા 19000 ' + w, 'lnum', '“19000 + GST”: GST સાથે કુલ કેટલા?', ['18%: ₹22,420', '5%: ₹19,950', 'GST વગર: ₹19,000'], **G)
    tap('સિમેન્ટ 50 થેલી અંબુજા 19000 GST અલગ', 'lnum', '18%', a=22420, n='19000 + 18% GST')
    asks('સિમેન્ટ 50 થેલી અંબુજા 19000 18% GST', 'lnum', '₹19,000 માં GST આવી ગયો?', ['હા, કુલ ₹19,000', 'ના, GST ઉમેરીને ₹22,420'], **G)
    asks('JCB 5000 18% GST', 'lnum', '₹5,000 માં GST આવી ગયો?', t='exp', a=5000)
    R = cards('GST ભર્યો 18%', dict(t='exp', c='gstp', a=0, n='18%', ready=False))
    chk('its amount is asked', R['d'] and R['d'][0]['need'] == ['a'], R)
    cards('GST 5% ભર્યો 5400', dict(t='exp', c='gstp', a=5400, n='5%'))
    cards('GST ભર્યો 5400', dict(t='exp', c='gstp', a=5400, n=''))

    # ---- 3. one man, then the rest
    R = cards('હીરા હાજર, બાકી ગોવિંદની ગેંગ બધા હાજર', dict(t='att', who='lfW3', rec=[[1, 0]]), dict(t='att', who='lfGC'))
    chk('nothing is asked of the books', not R['ans'], R)
    R = rd('હીરા દોઢ, બાકી બધા હાજર')
    chk('Hira 1½, and the rest', len(R['d']) > 1 and R['d'][0]['rec'] == [[1.5, 0]] and all(d['t'] == 'att' and d['ready'] for d in R['d']), R)
    R = rd('હીરાને દોઢ, બાકી બધા હાજર')
    chk('money to Hira is asked as before', R['d'][0]['t'] == 'upad' and not R['d'][0]['ready'], R)

    # ---- 4. a user's pocket after a comma
    SR, MY = dict(t='exp', p=SUR, m='cash'), dict(t='exp', p='darvin')
    cards('સુરેશના ખાતામાંથી ડીઝલ 2000, ચા 150', dict(SR, a=2000), dict(SR, a=150))
    cards('સુરેશના ખાતામાંથી ડીઝલ 2000 અને ચા 150', dict(SR, a=2000), dict(SR, a=150))
    cards('સુરેશના ખાતામાંથી ડીઝલ 2000, ચા 150, નાસ્તો 200', dict(SR, a=2000), dict(SR, a=150), dict(SR, a=200))
    cards('સુરેશના ખાતામાંથી ડીઝલ 2000, ચા 150 મેં આપ્યા', dict(SR, a=2000), dict(MY, a=150))
    cards('સુરેશના ખાતામાંથી ડીઝલ 2000, સિમેન્ટ 50 થેલી અંબુજા 19000', dict(SR, a=2000), dict(t='bill', a=19000, p='darvin'))
    cards('ચા 150, સુરેશના ખાતામાંથી ડીઝલ 2000', dict(MY, a=150), dict(SR, a=2000))
    cards('ડીઝલ 2000, ચા 150', dict(MY, a=2000), dict(MY, a=150))

    # ---- typed into the real box, answered, saved
    ready = lambda: pg.locator('#mu-s').is_visible() and not pg.is_disabled('#mu-s') and pg.locator('.mu-d.wait').count() == 0

    def box(line, shot=''):
        ev("closeAllSheets()")
        pg.wait_for_timeout(300)
        ev("window._b=new Map([...S.rec].map(([k,r])=>[k,r.u])); MuS.text=''; sheetMunim('')")
        pg.wait_for_timeout(500)
        pg.fill('#mu-t', line)
        pg.wait_for_timeout(700)
        if shot and SHOTS:
            for w, h in ((360, 740), (390, 844)):
                pg.set_viewport_size({'width': w, 'height': h})
                pg.wait_for_timeout(200)
                pg.screenshot(path=os.path.join(SHOTS, '%s_%d.png' % (shot, w)))
                q = pg.locator('[data-mf="dd_tds"]')
                if q.count():
                    q.first.scroll_into_view_if_needed()
                    pg.screenshot(path=os.path.join(SHOTS, '%s_%d_box.png' % (shot, w)))
        chk(line + ': nothing wider than the screen', ev("()=>document.documentElement.scrollWidth-innerWidth") <= 0)

    def press(text):
        z = pg.locator('#mu-r button', has_text=text)
        chk('the answer is there: ' + text, z.count() > 0)
        if z.count():
            z.first.click()
            pg.wait_for_timeout(400)

    def put(k, v):
        z = pg.locator('[data-mf="%s"]' % k)
        chk('the box is open: ' + k, z.count() == 1 and z.is_visible(), z.count())
        if z.count():
            z.first.fill(v)
            pg.wait_for_timeout(300)

    def save(line, want):
        if ready():
            pg.click('#mu-s')
            pg.wait_for_timeout(500)
        r = ev("()=>{const o=[...S.rec.values()].filter(r=>r.t!=='mud'&&window._b.get(r.id)!==r.u).map(r=>({t:r.t,a:r.a||0,who:r.pt||r.g||r.l||'',dd:r.dd||{},gs:r.gs||0,n:r.n||'',p:r.p||''})); for(const r of [...S.rec.values()]) if(r.t!=='mud'&&!window._b.has(r.id)) S.rec.delete(r.id); return o;}")
        chk('stored: ' + line, len(r) == len(want) and all(fits(x, w) for x, w in zip(sorted(r, key=lambda x: -x['a']), want)), r)

    L = 'GETCO 850000 આવ્યા 2% TDS'
    box(L, 'tds')
    chk('it waits', not ready() and '“2% TDS”: ' + CUTQ in pg.inner_text('#mu-r'), pg.inner_text('#mu-r')[:500])
    put('a', '833000')
    chk('another amount received does not answer it', not ready() and CUTQ in pg.inner_text('#mu-r'))
    put('dd_tds', '17000')
    chk('the TDS typed into its box: ready, and the question is gone', ready() and CUTQ not in pg.inner_text('#mu-r'), pg.inner_text('#mu-r')[:500])
    put('dd_tds', '')
    chk('emptied again: asked again', not ready())
    put('dd_tds', '17000')
    save(L, [dict(t='inc', a=833000, who=GETCO, dd={'tds': 17000}, n='2% TDS')])
    box(L)
    press('TDS વગર નોંધો')
    save(L + ' (without)', [dict(t='inc', a=850000, who=GETCO, dd={}, n='2% TDS')])
    L = 'GETCO નું બિલ 5 લાખનું, 2% TDS કપાયા, 490000 આવ્યા'
    box(L, 'gross')
    press('₹10,000 (Gross − મળ્યા)')
    save(L, [dict(t='inc', a=490000, gs=500000, dd={'tds': 10000}, n='2% TDS')])
    L = 'GETCO 850000 આવ્યા 2% TDS અને 5% રીટેન્શન'
    box(L, 'two')
    put('dd_tds', '17000')
    chk('the other is still asked', not ready() and '“5% રીટેન્શન”: રીટેન્શનના કેટલા' in pg.inner_text('#mu-r') and '“2% TDS”:' not in pg.inner_text('#mu-r'), pg.inner_text('#mu-r')[:500])
    put('dd_ret', '42500')
    save(L, [dict(t='inc', a=850000, dd={'tds': 17000, 'ret': 42500}, n='2% TDS 5% રીટેન્શન')])
    L = 'GETCO એ 850000 આપ્યા 2% TDS કાપીને'
    box(L)
    press('ના, તેમની પાસેથી આવ્યા')
    chk('it came in after all: now the TDS is asked', not ready() and CUTQ in pg.inner_text('#mu-r'), pg.inner_text('#mu-r')[:500])
    put('dd_tds', '17000')
    save(L, [dict(t='inc', a=850000, dd={'tds': 17000})])
    L = 'કાળુને 5000 ઉપાડ 2% કપાત'
    box(L)
    save(L, [dict(t='upad', a=5000, who=KALU, n='2% કપાત')])
    L = 'સિમેન્ટ 50 થેલી અંબુજા 19000 GST સાથે'
    box(L)
    save(L, [dict(t='bill', a=19000, who=AMB, n='GST સાથે')])
    L = 'સિમેન્ટ 50 થેલી અંબુજા 19000 GST અલગ'
    box(L, 'gst')
    press('18%: ₹22,420')
    save(L, [dict(t='bill', a=22420, who=AMB, n='19000 + 18% GST')])
    L = 'GST ભર્યો 18%'
    box(L)
    chk('GST paid, how much?', not ready())
    put('a', '5400')
    save(L, [dict(t='exp', a=5400, n='18%')])
    L = 'સુરેશના ખાતામાંથી ડીઝલ 2000, ચા 150'
    box(L)
    save(L, [dict(a=2000, p=SUR), dict(a=150, p=SUR)])

    # more is said after an answer: the typed TDS and the answer stay
    for line, how in (('GETCO 850000 આવ્યા 2% TDS', 'type'), ('GETCO 850000 આવ્યા 2% TDS', 'tap')):
        box(line)
        put('dd_tds', '17000') if how == 'type' else press('TDS વગર નોંધો')
        pg.fill('#mu-t', line + '\nચા 150')
        pg.wait_for_timeout(700)
        r = ev("MuS.res.drafts.map(d=>[d.a, muReady(d), d.dd||{}])")
        chk('it stays when more is said: ' + how, r == [[850000, True, {'tds': 17000} if how == 'type' else {}], [150, True, {}]], r)

    chk('no script error', not errs, errs)
    b.close()


with sync_playwright() as p:
    main(p)
print('%d checks passed' % OK[0] + (', %d failed' % len(BAD) if BAD else ''))
sys.exit(1 if BAD else 0)
