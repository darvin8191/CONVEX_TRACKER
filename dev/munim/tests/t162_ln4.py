# t162_ln4.py <build folder> [screenshot folder] : the fourth round of reading a typed or spoken line. A bill and the money that came
# of it in one breath are one entry; a cut named without rupees asks; GST in rupees beside a bill is part of that bill; a bare day that
# lies ahead asks; "હીરા દોઢ" is attendance; a minus sign asks. The clock: 22 Dec 2026.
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

    HIRA, RAMESH, AMB, GETCO, KALU = 'lfW3', 'lfB1', 'lfV1', 'lfC1', 'lfGK'

    def cards(line, *want):  # every card, in order; ready unless told otherwise; ask: the kind of question that must stand
        R = rd(line)
        ok = len(R['d']) == len(want)
        for d, w in zip(R['d'], want):
            w = dict(w)
            k = w.pop('ask', None)
            says = w.pop('says', '')
            opts = w.pop('opts', None)
            a = next((a for a in d['ask'] if a[0] == k), None)
            ok = ok and fits(d, w) and (d['ready'] if not k else bool(a) and not d['ready'] and says in a[1] and (opts is None or a[2] == opts))
        chk(line, ok, R)
        return R

    def tap(line, k, l, i=0, **want):
        d = ev(TAP, [line, i, k, l])
        chk('%s → “%s”' % (line, l), fits(d, want), d)

    # ---- 1, 2. a bill and what came of it: exactly the card that the same line with a comma gives
    strip = lambda R: [{k: v for k, v in d.items() if k != 'src'} for d in R['d']]
    for line, comma in (('GETCO નું RA-4 બિલ 850000 મળ્યા 833000 bank', 'GETCO નું RA-4 બિલ 850000, મળ્યા 833000 bank'),
                        ('GETCO નું બિલ 850000 આવ્યા 833000', 'GETCO નું બિલ 850000, આવ્યા 833000'), ('GETCO નું બિલ 850000 જમા 833000 bank', 'GETCO નું બિલ 850000, જમા 833000 bank'),
                        ('GETCO bill 8.5 લાખ મળ્યા 8.33 લાખ bank', 'GETCO bill 8.5 લાખ, મળ્યા 8.33 લાખ bank'), ('GETCO નું RA-4 બિલ સાડા આઠ લાખ મળ્યા 833000 bank', 'GETCO નું RA-4 બિલ સાડા આઠ લાખ, મળ્યા 833000 bank'),
                        ('RA-4 બિલ 850000 મળ્યા 833000 bank', 'RA-4 બિલ 850000, મળ્યા 833000 bank'), ('બિલ 850000 મળ્યા 833000', 'બિલ 850000, મળ્યા 833000'), ('833000 મળ્યા બિલ 850000 નું', '833000 મળ્યા, બિલ 850000 નું'),
                        ('GETCO ના 833000 મળ્યા બિલ 850000 નું', 'GETCO ના 833000 મળ્યા, બિલ 850000 નું'), ('GETCO નું RA-4 બિલ 850000 મળ્યા 833000 bank TDS 17000', 'GETCO નું RA-4 બિલ 850000, મળ્યા 833000 bank TDS 17000'),
                        ('GETCO નું RA-4 બિલ 850000 TDS 17000 મળ્યા 833000 bank', 'GETCO નું RA-4 બિલ 850000, TDS 17000, મળ્યા 833000 bank'),
                        ('GETCO નું બિલ 5 લાખનું 490000 આવ્યા', 'GETCO નું બિલ 5 લાખનું, 490000 આવ્યા'), ('GETCO નું બિલ 850000 833000 આવ્યા', 'GETCO નું બિલ 850000, 833000 આવ્યા')):
        A, B = rd(line), rd(comma)
        chk(line + ': as with a comma', len(A['d']) == 1 and A['d'][0]['ready'] and A['d'][0]['gs'] in (850000, 500000) and A['d'][0]['a'] in (833000, 490000) and strip(A) == strip(B), [A, B])
    INC = dict(t='inc', a=833000, gs=850000, who=GETCO)
    for line in ('GETCO 833000 આવ્યા RA-4 બિલ 850000', 'GETCO 833000 આવ્યા, RA-4 બિલ 850000', 'GETCO નું બિલ 850000 મળ્યા, 833000 bank', 'GETCO નું બિલ 850000 આવ્યું, 833000 મળ્યા', 'GETCO નું બિલ 850000 આવ્યું 833000 મળ્યા', 'GETCO bill 850000 received 833000 bank',
                 'got 833000 from GETCO for bill 850000', 'GETCO na RA-4 bill na 850000 malya 833000 bank ma', 'GETCO का बिल 850000 मिले 833000', 'GETCO નું બિલ 850000 મળ્યા 833000 બાકી 17000'):
        cards(line, INC)
    cards('GETCO નું બિલ 850000 TDS 17000 833000 મળ્યા', dict(INC, dd={'tds': 17000}))
    cards('GETCO નું RA-4 બિલ 850000 GST TDS 17000 મળ્યા 833000', dict(INC, dd={'gst': 17000}))
    cards('GETCO નું RA-4 બિલ 850000 મળ્યા 833000 ડીઝલ 2000', INC, dict(t='exp', a=2000, c='dsl'))
    cards('GETCO બિલ 850000 મળ્યા 833000 કાળુને 5000 આપ્યા', INC, dict(t='upad', a=5000, who=KALU))
    # what must stay two things, or stay as it was
    cards('GETCO નું બિલ 850000 મળ્યા 5000 કાળુને આપ્યા', dict(t='inc', a=850000), dict(t='upad', a=5000, who=KALU))
    cards('GETCO નું બિલ 850000 મળ્યા ડીઝલ 2000', dict(t='inc', a=850000), dict(t='exp', a=2000, c='dsl'))
    cards('GETCO નું બિલ 850000 મળ્યા 2000 ડીઝલ', dict(t='inc', a=850000), dict(t='exp', a=2000, c='dsl'))
    cards('GETCO ના 833000 મળ્યા અંબુજાનું બિલ 45600', dict(t='inc', a=833000), dict(t='bill', a=45600, who=AMB))
    cards('અંબુજાનું બિલ 45600 મળ્યું 5000 આપ્યા', dict(t='bill', a=45600, who=AMB), dict(t='pay', a=5000, who=AMB))
    cards('GETCO 850000 આવ્યા, 833000 આવ્યા', dict(t='inc', a=850000), dict(t='inc', a=833000))
    cards('GETCO નું RA-4 બિલ 850000 મળ્યા RA-5 બિલ 900000 મળ્યા', dict(t='inc', a=850000), dict(t='inc', a=900000))
    cards('અંબુજાનું બિલ 5 લાખનું 490000 આવ્યા', dict(t='bill', ask='lnum', says='કઈ રકમ સાચી?'))
    cards('ડીઝલ 2000 500', dict(t='exp', ask='lnum', says='કઈ રકમ સાચી?'))

    # ---- 3. a cut named with neither rupees nor a percentage
    Q = '“TDS”: TDS ના કેટલા રૂપિયા કપાયા? નીચે “TDS ₹” માં લખો.'
    for line in ('GETCO 850000 આવ્યા TDS', 'GETCO 850000 આવ્યા TDS કપાયા', 'GETCO 850000 આવ્યા TDS કાપીને', 'GETCO TDS કાપીને 850000 આવ્યા', 'GETCO 850000 આવ્યા, TDS કપાયો', 'GETCO 850000 received after TDS'):
        cards(line, dict(t='inc', a=850000, dd={}, n='TDS', ask='lx', says=Q, opts=['TDS વગર નોંધો']))
    tap('GETCO 850000 આવ્યા TDS', 'lx', 'TDS વગર', ready=True, a=850000, dd={}, n='TDS')
    cards('GETCO 850000 આવ્યા રીટેન્શન કપાયું', dict(t='inc', a=850000, ask='lx', says='રીટેન્શનના કેટલા રૂપિયા કપાયા?'))
    cards('GETCO 850000 આવ્યા TDS અને રીટેન્શન', dict(t='inc', ask='lx', says='“TDS”, “રીટેન્શન”: કેટલા રૂપિયા કપાયા?', opts=['કપાત વગર નોંધો']))
    cards('GETCO 850000 આવ્યા GST TDS', dict(t='inc', a=850000, ask='lx', says='GST-TDS ના કેટલા'))
    tap('GETCO નું બિલ 850000 મળ્યા 833000 TDS કપાયો', 'lx', '₹17,000', ready=True, a=833000, dd={'tds': 17000})
    cards('GETCO 850000 આવ્યા TDS, ડીઝલ 2000', dict(t='inc', ask='lx', says=Q), dict(t='exp', a=2000, c='dsl'))
    for line in ('GETCO 850000 આવ્યા TDS 17000', 'GETCO 850000 આવ્યા 17000 TDS', 'GETCO 850000 આવ્યા TDS કપાયો 17000', 'GETCO 850000 આવ્યા, TDS, 17000 કપાયા', 'GETCO 850000 આવ્યા TDS કપાયો સત્તર હજાર'):
        cards(line, dict(t='inc', a=850000, dd={'tds': 17000}))
    cards('GETCO 850000 આવ્યા TDS અને GST TDS 17000 અને 14407', dict(t='inc', a=850000, dd={'tds': 17000, 'gst': 14407}))
    cards('GETCO 850000 આવ્યા TDS વગર', dict(t='inc', a=850000))
    cards('રીટેન્શન 50000 આવ્યા GETCO', dict(t='inc', a=50000))
    cards('GETCO ના રીટેન્શનના 50000 આવ્યા', dict(t='inc', a=50000))

    # ---- 4. GST in rupees beside a bill
    B1 = dict(t='bill', a=22420, who=AMB, n='19000 + 3420 GST')
    for line in ('GST અલગ 3420', 'GST 3420', 'GST 3420 અલગ', '+ GST 3420', '+ 3420 GST', 'અને GST 3420', '18% GST 3420', 'GST એક્સ્ટ્રા 3420', 'GST અલગ 3420 કુલ 22420'):
        cards('અંબુજા સિમેન્ટ 50 થેલી 19000 ' + line, dict(B1, it='cem', q=50))
    cards('અંબુજા સિમેન્ટ 50 થેલી 19000, GST અલગ 3420', dict(B1, it='cem', q=50))
    cards('અંબુજા સિમેન્ટ 50 થેલી 380 લેખે GST અલગ 3420', dict(B1, it='cem', q=50))
    cards('અંબુજાનું બિલ 19000 GST અલગ 3420', B1)
    cards('અંબુજા સિમેન્ટ 50 થેલી 19000 GST અલગ 3420, ડીઝલ 2000', B1, dict(t='exp', a=2000, c='dsl'))
    cards('અંબુજા સિમેન્ટ 50 થેલી 22420 GST 3420', dict(t='bill', a=22420, n='GST ₹3,420 સાથે'))
    cards('અંબુજા સિમેન્ટ 50 થેલી 19000 GST 1000', dict(t='bill', ask='lnum', says='બિલ કુલ કેટલાનું?', opts=['GST ઉમેરીને ₹20,000', 'GST અંદર જ, ₹19,000']))
    tap('અંબુજા સિમેન્ટ 50 થેલી 19000 GST 1000', 'lnum', 'ઉમેરીને', ready=True, a=20000, n='19000 + 1000 GST')
    cards('અંબુજા સિમેન્ટ 50 થેલી 19000 GST અલગ 22420', dict(t='bill', ask='lnum', says='બિલ કુલ કેટલાનું?'))
    cards('કાળુને 5000 GST 900', dict(t='upad', ask='lnum', says='કુલ કેટલા?'))
    cards('GETCO નું બિલ 850000 GST 153000 મળ્યા 1003000', dict(t='inc', a=1003000, gs=1003000))
    cards('GETCO નું બિલ 850000 GST 153000 TDS 17000 મળ્યા 986000', dict(t='inc', a=986000, gs=1003000, dd={'tds': 17000}))
    cards('GST ભર્યો 3420', dict(t='exp', a=3420, c='gstp'))
    cards('ડીઝલ 2000, GST 3420 ભર્યો', dict(t='exp', a=2000, c='dsl'), dict(t='exp', a=3420, c='gstp'))
    cards('GETCO 850000 આવ્યા GST 14407', dict(t='inc', a=850000, dd={'gst': 14407}))

    # ---- 5. a bare day that lies ahead in this month
    D5 = dict(ask='lday', says='તારીખ 25 Nov 2026 ગણી છે. બરાબર છે?', opts=['હા, 25 Nov 2026', '25 Dec 2026', 'આજે, 22 Dec'], d='2026-11-25')
    for line in ('25 તારીખે ડીઝલ 2000', 'તારીખ 25 ડીઝલ 2000', '25મીએ ડીઝલ 2000', 'પચીસ તારીખે ડીઝલ 2000'):
        cards(line, dict(D5, t='exp', a=2000))
    cards('25 તારીખે હીરા હાજર', dict(D5, t='att', who=HIRA))
    tap('25 તારીખે ડીઝલ 2000', 'lday', 'હા', ready=True, d='2026-11-25')
    tap('25 તારીખે ડીઝલ 2000', 'lday', '25 Dec', ready=True, d='2026-12-25')
    cards('21 તારીખે ડીઝલ 2000', dict(t='exp', d='2026-12-21'))
    cards('22 તારીખે ડીઝલ 2000', dict(t='exp', d='2026-12-22'))
    R = rd('25 તારીખે કેટલો ખર્ચ?')
    chk('a question about that day is answered as before', not R['d'] and R['ans'] == ['ખર્ચ: 25 Nov'], R)
    cards('અઠવાડિયા પહેલા ડીઝલ 2000', dict(t='exp', ask='lday', says='“અઠવાડિયા પહેલા”: કઈ તારીખ?'))
    cards('બે અઠવાડિયા પહેલા ડીઝલ 2000', dict(t='exp', d='2026-12-08'))

    # ---- 6. a man and how much of a day
    for line in ('હીરા દોઢ', 'Hira દોઢ', 'hira dodh', 'Hira 1.5', 'હીરા આજે દોઢ', 'હીરા દોઢ છે'):
        cards(line, dict(t='att', who=HIRA, rec=[[1.5, 0]]))
    cards('રમેશ દોઢ', dict(t='att', who=RAMESH, rec=[[1.5, 0]]))
    cards('હીરા અડધો', dict(t='att', who=HIRA, rec=[[0.5, 0]]))
    cards('Vijay દોઢ', dict(t='att', ask='who', says='“vijay” નામ યાદીમાં નથી. કોણ?'))
    cards('હીરા દોઢ, રમેશ અડધો', dict(t='att', who=HIRA, rec=[[1.5, 0]]), dict(t='att', who=RAMESH, rec=[[0.5, 0]]))
    cards('હીરા દોઢ રાજુ અડધો', dict(t='att', who=HIRA, rec=[[1.5, 0]]), dict(t='att', ask='who'))
    cards('હીરા સવા', dict(t='att', who=HIRA, ask='lx', says='“સવા”: કેવી રીતે ગણું?', opts=['આખો દિવસ + 2 કલાક ઓવરટાઇમ', 'આખો દિવસ']))
    cards('હીરા પોણો', dict(t='att', who=HIRA, ask='lx', says='“પોણો”: કેવી રીતે ગણું?', opts=['અડધો દિવસ', 'આખો દિવસ']))
    tap('હીરા સવા', 'lx', '2 કલાક', ready=True, rec=[[1, 2]])
    tap('હીરા પોણો', 'lx', 'અડધો', ready=True, rec=[[0.5, 0]])
    cards('હીરાને દોઢ હજાર', dict(t='upad', a=1500, who=HIRA))
    cards('હીરાને 1500', dict(t='upad', a=1500, who=HIRA))
    cards('હીરા 1.5 હજાર', dict(t='upad', a=1500, who=HIRA))
    cards('Vijay ને 1500', dict(t='pay', a=1500, ask='who'))
    cards('હીરાને દોઢ', dict(t='upad', ask='lnum'))
    cards('હીરા દોઢ આપ્યા', dict(t='upad', ask='lnum'))
    cards('ડીઝલ દોઢ', dict(t='exp', c='dsl', ask='lnum'))

    # ---- 7. a minus sign
    YN = ['હા, ₹500', 'ના, આ કાઢી નાખો']
    for line in ('ડીઝલ -500', 'ડીઝલ –500', 'ડીઝલ −500', '-500 ડીઝલ', 'ડીઝલ માઈનસ 500'):
        cards(line, dict(t='exp', a=500, c='dsl', ask='lx', says='માઈનસ (−) છે. ₹500 “ખર્ચ” માં નોંધવા છે?', opts=YN))
    cards('હીરાને -500 આપ્યા', dict(t='upad', a=500, ask='lx', opts=YN))
    cards('GETCO -5000 આવ્યા', dict(t='inc', a=5000, ask='lx'))
    tap('ડીઝલ -500', 'lx', 'હા', ready=True, a=500)
    tap('ડીઝલ -500', 'lx', 'કાઢી', drop=True)
    cards('ડીઝલ - 500', dict(t='exp', a=500))
    cards('ડીઝલ-500', dict(t='exp', a=500))
    cards('કાળુ 10-15 મજૂર', dict(t='att', ask='lx', says='કેટલા આવ્યા?'))
    cards('RA -4 850000 આવ્યા', dict(t='inc', a=850000))

    # ---- 8. of the lines that 1.6.1 left
    cards('હીરા હાજર અને બાકી ગોવિંદની ગેંગ બધા હાજર', dict(t='att', who=HIRA), dict(t='att', who='lfGC'))

    # ---- in the real box: read, answered by a tap, saved by the button
    def box(line, taps, name, want):
        ev("closeAllSheets()")
        pg.wait_for_timeout(300)
        ev("window._b=new Map([...S.rec].map(([k,r])=>[k,r.u])); MuS.text=''; sheetMunim('')")
        pg.wait_for_timeout(500)
        pg.fill('#mu-t', line)
        pg.wait_for_timeout(700)
        ready = lambda: pg.locator('#mu-s').is_visible() and not pg.is_disabled('#mu-s') and pg.locator('.mu-d.wait').count() == 0
        chk('box: %s: %s' % (line, 'waits' if taps else 'ready'), ready() != bool(taps), pg.inner_text('#mu-r')[:300])
        for w in ((360, 740), (390, 844)):
            pg.set_viewport_size(dict(width=w[0], height=w[1]))
            pg.wait_for_timeout(250)
            chk('box: %s: nothing wider than %d' % (line, w[0]), ev("()=>document.documentElement.scrollWidth-innerWidth") <= 0)
            if SHOTS:
                pg.locator('#mu-r').scroll_into_view_if_needed()
                pg.screenshot(path=os.path.join(SHOTS, '%s-%d.png' % (name, w[0])))
        for t in taps:
            z = pg.locator('#mu-r button', has_text=t)
            chk('box: %s: “%s” is there' % (line, t), z.count() > 0, pg.inner_text('#mu-r')[:300])
            if z.count():
                z.first.click()
                pg.wait_for_timeout(900)
        if ready():
            pg.wait_for_timeout(700)
            pg.click('#mu-s')
            pg.wait_for_timeout(700)
        r = ev("()=>[...S.rec.values()].filter(r=>r.t!=='mud'&&window._b.get(r.id)!==r.u).map(r=>({t:r.t,a:r.a||0,d:r.d,gs:r.gs||0,who:r.pt||r.l||r.g||'',v:r.v,oh:r.oh||0,n:r.n||''}))")
        chk('box: %s: stored, one entry' % line, len(r) == 1 and fits(r[0], want), r)
        ev("closeAllSheets()")

    box('GETCO નું RA-4 બિલ 850000 મળ્યા 833000 bank', [], 'bill', dict(t='inc', a=833000, gs=850000, who=GETCO))
    box('GETCO 850000 આવ્યા TDS', ['TDS વગર નોંધો'], 'tds', dict(t='inc', a=850000, n='TDS'))
    box('અંબુજા સિમેન્ટ 50 થેલી 19000 GST અલગ 3420', [], 'gst', dict(t='bill', a=22420, who=AMB, n='19000 + 3420 GST'))
    box('25 તારીખે ડીઝલ 2000', ['હા, 25 Nov 2026'], 'day', dict(t='exp', a=2000, d='2026-11-25'))
    box('હીરા સવા', ['આખો દિવસ + 2 કલાક'], 'sava', dict(t='att', who=HIRA, v=1, oh=2))
    box('ડીઝલ -500', ['હા, ₹500'], 'minus', dict(t='exp', a=500))
    chk('no script error', not errs, errs)
    b.close()
    srv.shutdown()


with sync_playwright() as p:
    main(p)
print('%d checks passed' % OK[0] + (', %d FAILED' % len(BAD) if BAD else ''))
sys.exit(1 if BAD else 0)
