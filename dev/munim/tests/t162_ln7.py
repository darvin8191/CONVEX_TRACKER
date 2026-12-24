# t162_ln7.py <build folder> [screenshot folder] : the seventh round of reading a typed or spoken line, by rule: a number that is no money
# (a cheque, a UTR, a grade, the day of a bill), one fewer in a gang, a count with its split, last night, money from somebody not named,
# an account that was cleared, hire told in the price, a change of an entry, food for the men. The clock: 22 Dec 2026.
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

    SUR, CO = 'mxo6yuwlmeepv5', 'tstCo'
    UMIYA, STEEL, PATEL, HP, JCB, KANU, DADA, JIVAN, GOVIND = 'lfV4', 'lfV2', 'lfV6', 'lfV8', 'lfV7', 'lfL2', 'lfL1', 'lfW2', 'lfW1'

    def waits(*lines, **w):  # nothing can be saved with one tap; says: words of a question that must stand
        says = w.get('says', '')
        for line in lines:
            R = rd(line)
            chk(line + ' → not ready', not any(d['ready'] for d in R['d']) and (not says or any(says in a[1] for d in R['d'] for a in d['ask'])), R)

    BANAS, RMC, SURESH = 'lfV3', 'lfV5', 'mxo6yuwlmeepv5'
    noted = lambda line, *w: (lambda R: chk(line + ': in the note', len(R['d']) == 1 and all(x in R['d'][0]['n'] for x in w), R))(rd(line))
    # 1. a number that is no money
    for line, a, who, n in (('paid ambuja 35000 by cheque no 004512', 35000, AMB, 'ચેક નં 004512'), ('અંબુજા ને 35000 ચેક નં 4512', 35000, AMB, 'ચેક નં 4512'), ('અંબુજા ને 35000 ચેક 004512', 35000, AMB, 'ચેક નં 004512'),
                            ('બનાસ ને 20000 cheque 114502', 20000, BANAS, 'ચેક નં 114502'), ('બનાસ ને ચેક નં 114502 થી 20000 આપ્યા', 20000, BANAS, 'ચેક નં 114502'), ('shree steel 85000 neft utr 5521887', 85000, STEEL, 'UTR 5521887'),
                            ('ઉમિયા ને ref 4455 થી 12000 upi', 12000, UMIYA, 'Ref 4455')):
        cards(line, dict(t='pay', a=a, who=who))
        noted(line, n)
    cards('GETCO 850000 RTGS ref 778812', dict(t='inc', a=850000, who=GETCO))
    cards('અંબુજા ને ચેક 35000', dict(t='pay', a=35000, who=AMB))
    cards('અંબુજા ને ચેક 135250', dict(t='pay', a=135250, who=AMB))
    cards('અંબુજા 100 થેલી 37000 બિલ નં 2210', dict(t='bill', a=37000, q=100))
    for line, a, q, gr in (('rmc 6 cum aavyu m20 mehsana rmc', 0, 6, 'M20'), ('મહેસાણા આરએમસી 6 ક્યુબિક એમ 25 આવ્યું', 0, 6, 'M25'), ('RMC M-30 8 cum મહેસાણા 38000', 38000, 8, 'M30'), ('m 25 rmc 5 cum mehsana', 0, 5, 'M25'), ('RMC M10 4 cum મહેસાણા', 0, 4, 'M10')):
        cards(line, dict(t='bill', a=a, who=RMC, it='rmc', q=q))
        g = ev("(x)=>MU.parse(x).drafts[0].gr", line)
        chk(line + ': the grade has its box', g == gr, g)
    cards('12 mm સળિયા 2 ટન શ્રી સ્ટીલ', dict(t='bill', a=0, who=STEEL))
    # 2. attendance
    for line, g in (('ભીખાભાઈ વાળા 11 આવ્યા એમાં 2 કારીગર', 'lfGB'), ('કાળુ ના 10 આવ્યા જેમાં 3 બાઈ', KALU), ('bhikha 12 aavya ema 3 karigar', 'lfGB')):
        cards(line, dict(t='att', who=g, ask='lx', says='પણ આવી જાય છે?'))
    tap('ભીખાભાઈ વાળા 11 આવ્યા એમાં 2 કારીગર', 'lx', 'હા', ready=True, who='lfGB', rec=[[{'maj': 9, 'kar': 2}, 0]])
    for line in ('kalu ni gang ma 1 bai ochi aavi', 'કાળુ ની ગેંગ માં એક જણ ઓછો', 'ભીખાભાઈ ના 2 મજૂર ઓછા આવ્યા'):
        cards(line, dict(t='att', ask='lx', says='કુલ કેટલા આવ્યા?', need=['men']))
    tap('ભીખાભાઈ ના 2 મજૂર ઓછા આવ્યા', 'lx', 'નીચે', ready=False, need=['men'])
    waits('કમ્પાઉન્ડ વોલ માં એક જણ ઓછો')
    for line in ('dinesh no aavyo', 'dinesh nai aavyo', 'dinesh nathi aavyo', 'dinesh na aavyo', 'dinesh aavyo nathi', 'dinesh not came', 'દિનેશ નઈ આવ્યો'):
        cards(line, dict(t='att', who='lfB2', rec=[[0, 0]]))
    # 3. the day
    for line, a in (('ગઈ રાત્રે જમવાનું 850 થયું', 850), ('ગઈકાલે રાતે જમવાનું 850', 850), ('last night dinner 700', 700), ('ગઈ સાંજે ચા 90', 90)):
        cards(line, dict(t='exp', a=a, c='food', d='2026-12-21'))
    cards('હીરાને ગઈ રાત્રે 500 આપ્યા', dict(t='upad', a=500, who=HIRA, d='2026-12-21'))
    cards('રમીલા આવી ગઈ', dict(t='att', rec=[[1, 0]]))
    for line, a, who, d in (('ઉમિયા બ્રિક્સ ને 12 મી તારીખના બિલના 27500 ચૂકવ્યા', 27500, UMIYA, '2026-12-22'), ('અંબુજા ને 15 ડિસેમ્બર ના બિલ ના 20000 આપ્યા', 20000, AMB, '2026-12-22'), ('15/12 ના બિલ પેટે 20000 અંબુજા ને ચૂકવ્યા', 20000, AMB, '2026-12-22'),
                            ('12 તારીખ ના બિલ ના 27500 ઉમિયા ને ગઈકાલે ચૂકવ્યા', 27500, UMIYA, '2026-12-21'), ('12 તારીખે ઉમિયા ને 27500 ચૂકવ્યા', 27500, UMIYA, '2026-12-12')):
        cards(line, dict(t='pay', a=a, who=who, d=d))
    noted('ઉમિયા બ્રિક્સ ને 12 મી તારીખના બિલના 27500 ચૂકવ્યા', 'નું બિલ')
    cards('12 તારીખ નું બિલ ઉમિયા 27500', dict(t='bill', a=27500, d='2026-12-12'))
    # 4. money that came
    for line, a in (('જેટકો તરફથી ૧૧,૨૫,૦૦૦ મળ્યા NEFT', 1125000), ('GETCO તરફથી 500000 મળ્યા RTGS', 500000), ('ગેટકો તરફથી 5 લાખ ચેક આવ્યો', 500000), ('જેટકો ના 11,25,000 આવ્યા', 1125000)):
        cards(line, dict(t='inc', a=a, who=GETCO, m='bank'))
    cards('એક પાર્ટીના ઘરના કામના 40000 એડવાન્સ આવ્યા', dict(t='inc', a=40000, who='', ask='who', says='કોના તરફથી આવ્યા?'))
    cards('નવી પાર્ટી ના 25000 એડવાન્સ આવ્યા', dict(t='inc', a=25000, who='', ask='who'))
    tap('નવી પાર્ટી ના 25000 એડવાન્સ આવ્યા', 'who', 'GETCO', ready=True, a=25000, who=GETCO)
    waits('મહેશભાઈ તરફથી 30000 મળ્યા')
    cards('સુરેશ તરફથી 5000 મળ્યા', dict(t='xfer', a=5000))
    # 5. an account that was cleared
    cards('પેટ્રોલ પંપનું ખાતું ચૂકતે કર્યું 22,650 યુપીઆઈ', dict(t='pay', a=22650, who=HP, m='upi'))
    cards('હાર્ડવેર નું ખાતું ક્લિયર 3200', dict(t='pay', a=3200, who=PATEL))
    cards('petrol pump account settle 12000', dict(t='pay', a=12000, who=HP))
    cards('ચા વાળા નું ખાતું ચૂકતે 900', dict(t='pay', a=900, who='', ask='who', says='કઈ પાર્ટી?'))
    tap('ચા વાળા નું ખાતું ચૂકતે 900', 'who', 'ખર્ચ છે', ready=True, t='exp', a=900)
    cards('હીરા નો હિસાબ ચૂકતે 4000', dict(t='settle', a=4000, who=HIRA))
    # 6. material
    for line, a, who, it, q in (('ઉમિયા ની ઈંટ ગાડી 4000 નંગ ભાડા સાથે 27500', 27500, UMIYA, 'brk', 4000), ('બનાસ 1 ગાડી કપચી ભાડા સાથે 9500', 9500, BANAS, 'kap', 1), ('અંબુજા 100 થેલી 37000 ભાડા સહિત', 37000, AMB, 'cem', 100)):
        cards(line, dict(t='bill', a=a, who=who, it=it, q=q))
    cards('બનાસ કપચી 2 ગાડી ભાડા સહિત 19000', dict(t='bill', a=19000, q=2))
    cards('ઉમિયા 4000 ઈંટ 26000 ભાડું 1500', dict(t='bill', a=26000, q=4000), dict(t='exp', a=1500, c='bhad'))
    cards('મહેસાણા આરએમસી ત્રણ ગાડી 6 ક્યુબિક ની', dict(t='bill', who=RMC, ask='lx', says='દરેક ગાડીમાં કે કુલ?'))
    tap('મહેસાણા આરએમસી ત્રણ ગાડી 6 ક્યુબિક ની', 'lx', 'દરેકમાં', ready=True, q=18)
    tap('મહેસાણા આરએમસી ત્રણ ગાડી 6 ક્યુબિક ની', 'lx', 'કુલ', ready=True, q=6)
    cards('RMC 2 ગાડી કુલ 12 ક્યુબિક મહેસાણા', dict(t='bill', q=12))
    cards('મહેસાણા rmc 4 ગાડી દરેક 6 ક્યુબિક', dict(t='bill', q=24))
    # 7. a change of an entry; the later figure
    for line in ('હીરાને 500 લખ્યા હતા એ જીવણના કરી નાખો', 'હીરા ના 500 જીવણ ના કરી દો', 'ડીઝલ 2000 ને કપચી માં ફેરવી નાખો', 'કાળુ ના 5000 ભીખા ના નામે કરી દો'):
        R = rd(line)
        chk(line + ': no card, and it says why', not R['d'] and any('ખર્ચ tab' in n for n in R['notes']), R)
    cards('હીરા ના 500 ઉપાડ કરી દો', dict(t='upad', a=500, who=HIRA))
    cards('હીરા હાજર કરી દો', dict(t='att', who=HIRA, rec=[[1, 0]]))
    for line, a in (('chai 200 no wait 250', 250), ('ચા 200 ના ના 250', 250), ('ચા 200 ઊભા રહો 250', 250), ('diesel 1000 wait 1200', 1200)):
        cards(line, dict(t='exp', a=a))
    # 8. heads
    for line, c in (('આઈસક્રીમ ખવડાવ્યો લેબરને 640', 'food'), ('લેબરને નાસ્તો કરાવ્યો 450', 'food'), ('મજૂરો ના ઠંડા પીણા 300', 'food'), ('મજૂરી 5000', 'lab'), ('મિક્સર મશીનનો પટ્ટો બદલાવ્યો 620 રૂપિયા થયા', 'rep'),
                    ('વાઇબ્રેટર ની નીડલ બદલાવી 1800', 'rep'), ('મિક્સર નું બેરિંગ નાખ્યું 900', 'rep'), ('મિક્સર ભાડું 800', 'mach'), ('ક્રેન વાળાને 7000 ફોન પે કર્યા', 'mach')):
        cards(line, dict(t='exp', c=c))
    waits('સાહેબને મીઠાઈ 1200')  # not for the men: asked as before
    cards('JCB વાળા ને 5000', dict(t='pay', a=5000, who=JCB))
    waits('ઈંટ વાળાને 20000 આપ્યા')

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
                z.last.click()
                pg.wait_for_timeout(900)
        if ready():
            pg.wait_for_timeout(700)
            pg.click('#mu-s')
            pg.wait_for_timeout(700)
        r = ev("()=>[...S.rec.values()].filter(r=>r.t!=='mud'&&window._b.get(r.id)!==r.u).map(r=>({t:r.t,a:r.a||0,d:r.d,gs:r.gs||0,who:r.pt||r.l||r.g||'',v:r.v,oh:r.oh||0,n:r.n||''}))")
        chk('box: %s: stored, one entry' % line, len(r) == 1 and fits(r[0], want), r)
        ev("closeAllSheets()")

    box('paid ambuja 35000 by cheque no 004512', [], 'cheque', dict(t='pay', a=35000, who=AMB, n='ચેક નં 004512'))
    box('મહેસાણા આરએમસી ત્રણ ગાડી 6 ક્યુબિક ની', ['દરેકમાં 6'], 'cum', dict(t='bill', a=0, who=RMC))
    box('નવી પાર્ટી ના 25000 એડવાન્સ આવ્યા', ['GETCO'], 'client', dict(t='inc', a=25000, who=GETCO))
    box('પેટ્રોલ પંપનું ખાતું ચૂકતે કર્યું 22,650 યુપીઆઈ', [], 'khatu', dict(t='pay', a=22650, who=HP))
    # one fewer: how many came is typed first, and nothing is stored before that
    ev("MuS.text=''; sheetMunim('')")
    pg.wait_for_timeout(500)
    pg.fill('#mu-t', 'કાળુ ની ગેંગ માં એક જણ ઓછો')
    pg.wait_for_timeout(700)
    z = pg.locator('#mu-r button', has_text='નીચે લખ્યા છે એટલા')
    chk('one fewer: asked in the box', z.count() > 0, pg.inner_text('#mu-r')[:300])
    if z.count():
        z.last.click()
        pg.wait_for_timeout(700)
    chk('one fewer: the tap alone stores nothing, the count is still wanted', pg.locator('.mu-d.wait').count() == 1 or pg.is_disabled('#mu-s') or not pg.locator('#mu-s').is_visible(), pg.inner_text('#mu-r')[:300])
    chk('one fewer: the button says what is wanted', 'કેટલા આવ્યા?' in pg.inner_text('body') and 'બાકી: કોણ ન આવ્યું' not in pg.inner_text('body'))
    if SHOTS:
        pg.screenshot(path=os.path.join(SHOTS, 'few-390.png'))
    ev("closeAllSheets()")
    chk('no script error', not errs, errs)
    b.close()
    srv.shutdown()


with sync_playwright() as p:
    main(p)
print('%d checks passed' % OK[0] + (', %d FAILED' % len(BAD) if BAD else ''))
sys.exit(1 if BAD else 0)
