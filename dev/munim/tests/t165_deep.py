# t165_deep.py <build folder> : what 1.6.5 put right. Sentences nobody had tried before, each of a kind that used to give a wrong card ready to be saved or lost
# a part of what was said: a wage told as money, the price of one taken for the whole, measured work in every way of saying its unit, "each" of the men who
# were named, a sum that a settlement came to, goods ordered and fewer that came, gifts, relatives, damaged goods, a figure that stands on no card.
# The clock: 22 Dec 2026.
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

    PATEL, KANU, DADA, SUR, CHOWK = 'lfV6', 'lfL2', 'lfL1', 'mxo6yuwlmeepv5', 'lfLC'

    def waits(*lines, **w):
        says = w.get('says', '')
        for line in lines:
            R = rd(line)
            chk(line + ' → not ready', not any(d['ready'] for d in R['d']) and (not says or any(says in a[1] for d in R['d'] for a in d['ask'])), R)

    def warned(line, text, **want):  # ready, and the card says this
        R = rd(line)
        d = R['d'][0] if len(R['d']) == 1 else {}
        chk(line + ' → says “%s”' % text, bool(d) and d['ready'] and fits(d, want) and any(text in x for x in (d['warn'] or []) + (d['info'] or [])), R)

    def noted(text, *lines):  # no entry, and why
        for line in lines:
            R = rd(line)
            chk(line + ' → no entry', not R['d'] and any(text in x for x in R['notes']), R)

    def answered(title, *lines):
        for line in lines:
            R = rd(line)
            chk(line + ' → answered', not R['d'] and any(title in x for x in R['ans']), R)

    def days(line, *want):  # the attendance records that would be saved: [day, hours that count] or [men, hours]
        R = rd(line)
        got = [r for d in R['d'] if d['t'] == 'att' for r in d['rec']]
        chk(line, all(d['ready'] for d in R['d']) and got == [list(w) for w in want], [got, R])

    JIVAN, RAMILA, GOVIND, SAVITA, UMIYA, BANAS, SHREE, JCB, MANU, BHIKHA, RAMESHG, GOVINDG = 'lfW2', 'lfW4', 'lfW1', 'lfW5', 'lfV4', 'lfV3', 'lfV2', None, 'lfGS', 'lfGB', 'lfGBB', 'lfGC'
    P = lambda who, **w: dict(t='att', who=who, **w)
    U_ = lambda who, a, **w: dict(t='upad', who=who, a=a, **w)

    # 1. measured work of a crew: every way of saying the unit is one unit
    for u, say in (('sqft', ('ચો.ફૂટ', 'ચો ફૂટ', 'ચોરસ ફૂટ', 'ચો. ફુટ', 'sqft', 'sq ft', 'sq.ft', 'sq.ft.', 'સ્ક્વેર ફૂટ', 'સ્કવેર ફીટ', 'sft', 'ફૂટ')), ('sqm', ('ચો.મી.', 'ચોરસ મીટર', 'sqm', 'sq.m', 'sq mtr', 'sqmt')),
                   ('rft', ('રનિંગ ફૂટ', 'rft', 'ર.ફૂટ', 'running ft')), ('rmt', ('રનિંગ મીટર', 'rmt', 'ર.મી.', 'મીટર'))):
        for w in say: cards('મનુભાઈ સેન્ટિંગ 450 %s 35 ના ભાવે' % w, dict(t='mapa', who=MANU, a=15750, q=450, qu=u))
    for u, say in (('cum', ('ઘનમીટર', 'ઘન મીટર', 'cum', 'cu.m', 'ઘ.મી.', 'm3')), ('cft', ('cft', 'ઘનફૂટ', 'ઘન ફૂટ', 'cu.ft'))):
        for w in say: cards('કાળુ ખોદકામ 40 %s 250 ના ભાવે' % w, dict(t='mapa', who=KALU, a=10000, q=40, qu=u))
    cards('મનુભાઈએ 450 ચો.ફૂટ સેન્ટિંગ કર્યું 35 ના ભાવે', dict(t='mapa', who=MANU, a=15750, qu='sqft'))
    cards('મનુભાઈનું 450 ચો.ફૂટ નું બિલ 15750', dict(t='mapa', who=MANU, a=15750, q=450))
    cards('મનુભાઈ 450 ચો.ફૂટ 15750', dict(t='mapa', who=MANU, a=15750, q=450))
    cards('મનુભાઈ સેન્ટિંગ 20 x 10 ફૂટ 35 ના ભાવે', dict(t='mapa', who=MANU, a=7000, q=200, qu='sqft'))
    cards('કાળુ ખોદકામ 10 x 2 x 1.5 મીટર 250 ના ભાવે', dict(t='mapa', who=KALU, a=7500, q=30, qu='cum'))
    cards('મનુભાઈને 450 ચો.ફૂટ ના 15750 આપ્યા', dict(t='upad', who=MANU, a=15750))
    for line in ('મનુભાઈનું માપ 450 ચો.ફૂટ', 'મનુભાઈએ 450 ચો.ફૂટ સેન્ટિંગ કર્યું', 'મનુભાઈનું સ્લેબનું સેન્ટિંગ 850 sqft થયું', 'કાળુએ 40 ઘનમીટર ખોદકામ કર્યું'):
        R = rd(line)
        chk(line + ' → the price is asked', len(R['d']) == 1 and R['d'][0]['t'] == 'mapa' and R['d'][0]['need'] == ['rt'] and not R['d'][0]['ready'], R)
    cards('રેતી 300 ઘનફૂટ 45 ના ભાવે બનાસ', dict(t='bill', who=BANAS, a=13500, q=300, qu='cft'))
    cards('મહેસાણા RMC 6 ક્યુબિક M25 આવ્યું', dict(t='bill', a=0, q=6, qu='m³'))

    # 2. a new wage is no money given; an entry that stands is shown, not written again
    answered('Hira (કડિયો) નો રોજ', 'હીરાનો રોજ 700 કરી દો', 'હીરાનો રોજ 700 કરો', 'આજથી હીરાનો રોજ 700', 'હીરાનો રોજ હવે 700', 'હીરાની મજૂરી 700 કરી દેજો', 'hira no roj 700 karo')
    answered('કાળુ નો રોજ', 'કાળુની ગેંગના મજૂરનો રોજ 550 કરી દો')
    answered('Ramila નો રોજ', 'રમીલાને રોજના 450 આપવાના')
    cards('હીરાને રોજના 500 આપ્યા', U_(HIRA, 500))
    chk('સિમેન્ટ નો ભાવ 390 થઈ ગયો → nobody’s wage', not rd('સિમેન્ટ નો ભાવ 390 થઈ ગયો')['ans'], rd('સિમેન્ટ નો ભાવ 390 થઈ ગયો'))
    answered('કઈ entry સુધારવી છે?', 'હીરાનો ઉપાડ 1000 ને બદલે 700 કરો', 'હીરાનો 1000 નો ઉપાડ 700 કરો', 'જીવણનો ઉપાડ 1000 નહીં 700 હતો')
    cards('જીવણને 1000 નહીં 700 આપ્યા', U_(JIVAN, 700))
    cards('જીવણનો ઉપાડ 555 નહીં 700 હતો', U_(JIVAN, 700))

    # 3. the price of one, or of all: asked when the figure cannot be the one it was taken for
    for line, l, a in (('બ્લોક 800 નંગ 42 રૂપિયે ઉમિયા', '1 નંગ ના', 33600), ('સિમેન્ટ 50 થેલી 380 અંબુજા', '1 થેલી ના', 19000), ('કપચી 3 ગાડી 9000 બનાસ', '1 ટ્રીપ ના', 27000), ('સળિયા 2 ટન 52000 શ્રી સ્ટીલ', '1 ton ના', 104000),
                       ('સળિયા 2 ટન 52 શ્રી સ્ટીલ', '1 kg ના', 104000), ('ઈંટ 5000 નંગ 7 ઉમિયા', '1 નંગ ના', 35000)):
        waits(line, says='નો ભાવ કે કુલ?')
        tap(line, 'lx', l, a=a, ready=True)
    cards('સિમેન્ટ 50 થેલી 19000 અંબુજા', dict(t='bill', who=AMB, a=19000, q=50))
    cards('રેતી 3 બ્રાસ 12600 બનાસ', dict(t='bill', who=BANAS, a=12600, q=3))
    cards('સળિયા 2 ટન 104000 શ્રી સ્ટીલ', dict(t='bill', who=SHREE, a=104000))
    cards('300 bags cement received from ambuja rate 365', dict(t='bill', who=AMB, a=109500, q=300))
    waits('ઈંટ 3000 નંગ 2800 ઉમિયા', 'સિમેન્ટ 100 થેલી 200000 અંબુજા', says='રકમ અને જથ્થો બરાબર છે?')
    waits('જેસીબી 5 કલાક 1000 લેખે, 3000 આપ્યા', 'સિમેન્ટ 50 થેલી 380 ના ભાવે 19500 અંબુજા', says='કયું બરાબર?')
    tap('સિમેન્ટ 50 થેલી 380 ના ભાવે 19500 અંબુજા', 'lx', '₹19,000', a=19000, ready=True)
    cards('કપચી 3 ગાડી બનાસ ગાડી દીઠ 9000', dict(t='bill', who=BANAS, a=27000, q=3))
    cards('દરવાજા 3 નંગ 4500 એકના લાવ્યા', dict(t='exp', a=13500, ask='cat', says='શેમાં ગણું?'))
    cards('ટાઇલ્સ 400 sqft 45 ના ભાવે લાવ્યા', dict(t='exp', a=18000, n='ટાઇલ્સ 400 sqft × ₹45', ask='cat'))
    cards('રેલિંગ 40 રનિંગ ફૂટ 350 ના ભાવે લાવ્યા', dict(t='exp', a=14000, ask='cat'))
    cards('paid 22000 to sardar tiles', dict(t='pay', a=22000, ask='who'))
    waits('ટાઇલ્સ 400 sqft 45 ના ભાવે', says='ચૂકવી દીધા કે ઉધાર?')
    cards('રેતી 2 ગાડી 8000 8000 ની બનાસ', dict(t='bill', who=BANAS, a=16000, q=2))
    waits('રેતીની બે ગાડી આવી આઠ આઠ હજારની', says='ચૂકવી દીધા કે ઉધાર?')
    chk('રેતીની બે ગાડી આવી આઠ આઠ હજારની → 16,000', rd('રેતીની બે ગાડી આવી આઠ આઠ હજારની')['d'][0]['a'] == 16000, rd('રેતીની બે ગાડી આવી આઠ આઠ હજારની'))

    # steel in two sizes with one price: the whole weight is reckoned (only the first size was)
    for line in ('શ્રી સ્ટીલ 8mm 500 kg, 12mm 1 ટન, 57 ના ભાવે', 'શ્રી સ્ટીલમાંથી 8mm 500 કિલો, 12mm 1 ટન આવ્યું, 57 ના ભાવે', 'શ્રી સ્ટીલ 8mm 500 kg 12mm 1 ટન 57000 ટનના'):
        cards(line, dict(t='bill', who=SHREE, a=85500))
    cards('શ્રી સ્ટીલ 8mm 500 kg 12mm 1 ટન બિલ 85500', dict(t='bill', who=SHREE, a=85500))
    cards('સળિયા 500 કિલો 57000 ના ભાવે શ્રી સ્ટીલ', dict(t='bill', who=SHREE, a=28500))
    # so many days, trips or tons at so much
    cards('પાણીનું ટેન્કર રોજનું 600, 5 દિવસના', dict(t='exp', a=3000))
    cards('વાઇબ્રેટર ભાડે 2 દિવસ 400 લેખે', dict(t='exp', c='mach', a=800))
    cards('હાઇડ્રા 1 દિવસ 8000', dict(t='exp', c='mach', a=8000))
    cards('મિક્સર 10 દિવસનું ભાડું 5000', dict(t='exp', c='mach', a=5000))
    cards('કપચી 1 ગાડી 18.5 ટન, 520 ટનના બનાસ', dict(t='bill', who=BANAS, a=9620))
    cards('મુરમ 5 ગાડી 1200 પ્રમાણે બનાસ', dict(t='bill', who=BANAS, a=6000, q=5))
    cards('WiFi બિલ 799', dict(t='exp', c='off', a=799))

    # 4. money for several men, for a part, for what was due
    cards('હીરા, જીવણ, રમીલા દરેકને 300 આપ્યા', U_(HIRA, 300), U_(JIVAN, 300), U_(RAMILA, 300))
    cards('હીરા જીવણ રમીલા બધાને 300 આપ્યા', U_(HIRA, 300), U_(JIVAN, 300), U_(RAMILA, 300))
    cards('આજે ત્રણ જણને ઉપાડ આપ્યો: હીરા 500, જીવણ 300, રમીલા 200', U_(HIRA, 500), U_(JIVAN, 300), U_(RAMILA, 200))
    cards('મનુભાઈનો હિસાબ 45000 થયો, 40000 આપ્યા', dict(t='settle', who=MANU, a=40000))
    cards('મનુભાઈનો 45000 હિસાબ થયો એમાંથી 40000 આપ્યા', dict(t='settle', who=MANU, a=40000))
    chk('મનુભાઈનો હિસાબ 45000 થયો → his account', not rd('મનુભાઈનો હિસાબ 45000 થયો')['d'] and rd('મનુભાઈનો હિસાબ 45000 થયો')['ans'], rd('મનુભાઈનો હિસાબ 45000 થયો'))
    cards('હીરાના 5000 બાકી હતા એ ચૂકવી દીધા', dict(t='settle', who=HIRA, a=5000))
    cards('ભીખાભાઈને ભરાઈના 12000 બાકી ચૂકવ્યા', dict(t='settle', who=BHIKHA, a=12000))
    cards('રમીલાને 1000 આપ્યા, 200 બાકી રાખ્યા', U_(RAMILA, 1000))
    cards('કાળુને 5000 આપ્યા એમાંથી 2000 ડીઝલના', U_(KALU, 3000), dict(t='exp', c='dsl', a=2000))
    cards('કાળુને 5000 આપ્યા, એમાં 500 ચા નાસ્તાના', U_(KALU, 4500), dict(t='exp', c='food', a=500))
    cards('શ્રી સ્ટીલને 2 લાખ આપ્યા, 1 લાખ ચેક 1 લાખ રોકડા', dict(t='pay', who=SHREE, a=100000, m='bank'), dict(t='pay', who=SHREE, a=100000, m='cash'))
    cards('જીવણે 500 માંગ્યા, 300 આપ્યા', U_(JIVAN, 300))
    cards('હીરા 300 લઈ ગયો', U_(HIRA, 300))
    cards('હીરાએ આજે બપોર સુધી કામ કર્યું અને 300 લઈ ગયો', P(HIRA), U_(HIRA, 300))
    waits('હીરાને બોનસ 1000 આપ્યા', 'જીવણને ઇનામ 500 આપ્યા', 'કાળુભાઈ ને દિવાળી બોનસ 2000', says='મજૂરીમાંથી કપાશે?')
    tap('હીરાને બોનસ 1000 આપ્યા', 'lx', 'કપાશે નહીં', t='exp', a=1000, c='lab', who='', ready=True)
    tap('હીરાને બોનસ 1000 આપ્યા', 'lx', 'ઉપાડ ગણો', t='upad', a=1000, who=HIRA, ready=True)
    waits('સુરેશનો પગાર 15000', 'સુપરવાઇઝર સુરેશનો પગાર 15000', says='નો પગાર: ખર્ચમાં લખું?')
    tap('સુરેશનો પગાર 15000', 'lx', 'હા, પગાર', t='exp', a=15000, ready=True)
    cards('સુરેશને 15000 આપ્યા', dict(t='xfer', a=15000))
    waits('હીરાનું 500 નું કામ થયું', says='ને આપ્યા?')
    cards('હીરા 500', U_(HIRA, 500))
    cards('છૂટક મજૂર 5, 500 રૂપિયા રોજ', dict(t='exp', c='lab', a=2500))
    cards('બેંક ચાર્જ કપાયો 236', dict(t='exp', c='oth', a=236, m='bank'))
    cards('2 પાવડા, 3 તગારા, 1 ત્રિકમ 1250', dict(t='exp', c='tool', a=1250))
    cards('જય અંબે જેસીબી 5 કલાક 1000 લેખે, 3000 આપ્યા', dict(t='bill', a=5000), dict(t='pay', a=3000))

    cards('કાળુના 10 મજૂરને 100 100 રૂપિયા નાસ્તાના', dict(t='exp', c='food', a=1000))
    cards('કાળુના 10 મજૂરને 100 100 આપ્યા', U_(KALU, 1000))
    cards('ઉમિયાનું બિલ 36000, 1000 ઓછા કર્યા, 35000 આપ્યા', dict(t='bill', who=UMIYA, a=35000), dict(t='pay', who=UMIYA, a=35000))
    cards('અંબુજાને 50000 એડવાન્સ આપ્યા', dict(t='pay', who=AMB, a=50000, n='એડવાન્સ'))
    cards('બનાસનું જૂનું 12000 બાકી આપ્યું', dict(t='pay', who=BANAS, a=12000))
    cards('આજે સાઇટ પર 3 ખર્ચ: ડીઝલ 2000, ચા 150, ખીલી 90', dict(t='exp', c='dsl', a=2000), dict(t='exp', c='food', a=150), dict(t='exp', c='hw', a=90))
    cards('જેસીબી ડ્રાઇવરને 200 ચા પાણી', dict(t='exp', c='food', a=200))
    cards('જીવણને હિસાબના 3000 અને ઉપાડના 500', dict(t='settle', who=JIVAN, a=3000), U_(JIVAN, 500))
    cards('હીરાનો હિસાબ પૂરો કર્યો 5400', dict(t='settle', who=HIRA, a=5400))
    cards('રમીલાને 480 લેખે 3 દિવસના આપી દીધા', U_(RAMILA, 1440))
    R = rd('ગોવિંદની ગેંગને 1000 1000 ખર્ચી')
    chk('ગોવિંદની ગેંગને 1000 1000 ખર્ચી → each', len(R['d']) == 1 and R['d'][0]['ready'] and R['d'][0]['a'] == 1000, R)
    cards('દાદાને વ્યાજ સાથે 25000 પાછા, 20000 મૂળ 5000 વ્યાજ', dict(t='lrep', who=DADA, a=20000), dict(t='exp', a=5000))
    cards('SBI માંથી 30000 ઉપાડ્યા', dict(t='xfer', a=30000, m='bank'))
    cards('HDFC બેંકમાં 50000 ભર્યા', dict(t='xfer', a=50000, m='cash'))
    # the same told in words, as a voice writes them
    cards('મનુભાઈનો હિસાબ પિસ્તાલીસ હજાર થયો, ચાલીસ હજાર આપ્યા', dict(t='settle', who=MANU, a=40000))
    cards('કાળુને પાંચ હજાર આપ્યા એમાંથી બે હજાર ડીઝલના', U_(KALU, 3000), dict(t='exp', c='dsl', a=2000))
    cards('ઉમિયામાંથી ત્રણ હજાર ઈંટ મંગાવી હતી અઠ્ઠાવીસો આવી', dict(t='bill', who=UMIYA, a=0, q=2800))
    cards('મનુભાઈ સેન્ટિંગ સાડા ચારસો ચો.ફૂટ પાંત્રીસ ના ભાવે', dict(t='mapa', who=MANU, a=15750, q=450, qu='sqft'))
    cards('શ્રી સ્ટીલને બે લાખ આપ્યા, એક લાખ ચેક એક લાખ રોકડા', dict(t='pay', who=SHREE, a=100000, m='bank'), dict(t='pay', who=SHREE, a=100000, m='cash'))
    cards('બે પાવડા ત્રણ તગારા બારસો પચાસ', dict(t='exp', c='tool', a=1250))
    cards('છૂટક મજૂર પાંચ, પાંચસો રૂપિયા રોજ', dict(t='exp', c='lab', a=2500))
    cards('રમીલાને હજાર આપ્યા, બસો બાકી રાખ્યા', U_(RAMILA, 1000))
    cards('ડીઝલ પાંત્રીસો', dict(t='exp', c='dsl', a=3500))
    answered('Hira (કડિયો) નો રોજ', 'હીરાનો રોજ સાતસો કરી દો')
    # a trade the crew has no price for earned nothing without a word
    waits('કાળુ 10 મજૂર 2 કારીગર', 'ભીખાભાઈ 10 મજૂર 2 બાઈ', says='નો ભાવ નથી')
    tap('કાળુ 10 મજૂર 2 કારીગર', 'lx', 'મજૂર ગણો', who=KALU, rec=[[{'maj': 12}, 0]], ready=True)
    cards('કાળુ 10 મજૂર 2 બાઈ', P(KALU, rec=[[{'maj': 10, 'bai': 2}, 0]]))

    # 5. attendance: as many men as were named, their overtime, whose hajri
    for line in ('હીરા ને જીવણ બે જણ આવ્યા', 'આજે હીરા, જીવણ બે જણા હાજર', 'hira ane jivan be jan aavya'): days(line, [1, 0], [1, 0])
    days('હીરા, જીવણ અને રમીલા ત્રણ જણ હતા', [1, 0], [1, 0], [1, 0])
    waits('હીરા અને જીવણ ત્રણ જણ આવ્યા', says='કઈ ગેંગ?')
    days('હીરા 2 હાજરી', [2, 0])
    days('હીરાએ 2 કલાક વધારે કામ કર્યું', [1, 2])
    days('અર્જુન ને ચાર કલાક વધારે કરાવ્યા', [1, 4])
    days('હીરા આખો દિવસ પ્લસ 2 કલાક OT', [1, 2])
    chk('આજે ગોવિંદની ગેંગ પૂરી હતી ને 1 કલાક વધારે કર્યો', [r for d in rd('આજે ગોવિંદની ગેંગ પૂરી હતી ને 1 કલાક વધારે કર્યો')['d'] for r in d['rec']] == [[1, 1]] * 5, rd('આજે ગોવિંદની ગેંગ પૂરી હતી ને 1 કલાક વધારે કર્યો'))
    cards('હીરાએ આજે ડબલ પાળી કરી, 500 આપ્યા', P(HIRA), U_(HIRA, 500))
    cards('ગોવિંદ સિવાય આખી ગેંગ હાજર', P(GOVINDG))
    waits('હીરા આજે 9 થી 6 હતો', 'hira aaje 9 thi 9 hato', says='કેવી રીતે ગણું?')
    waits('હીરા અને તેની પત્ની આવ્યા', 'હીરા એના ભાઈ સાથે આવ્યો', says='નું નામ યાદીમાં નથી')
    waits('હીરાની પત્ની આવી', says='હાજરી કોની?')
    waits('કાળુની ગેંગમાંથી 3 જણ વહેલા ગયા', says='જ હાજર હતા?')
    for line in ('હીરાભાઈ આવ્યા', 'હીરા ભાઈ આવ્યા'): days(line, [1, 0])
    noted('હાજરીમાં લખાતો નથી', *[])
    R = rd('નવો મજૂર પરેશ આવ્યો, રોજ 500')
    chk('નવો મજૂર પરેશ આવ્યો, રોજ 500', len(R['d']) == 1 and R['d'][0]['t'] == 'att' and any('રોજ ₹500' in x for x in R['notes']), R)

    cards('હીરાની 21 અને 22 તારીખની હાજરી ભરો', P(HIRA, d='2026-12-21'), P(HIRA, d='2026-12-22'))
    cards('હીરા 20, 21 અને 22 તારીખે હાજર', P(HIRA, d='2026-12-20'), P(HIRA, d='2026-12-21'), P(HIRA, d='2026-12-22'))
    days('હીરા 3 કલાક OT, જીવણ OT નહીં', [1, 3], [1, 0])
    # men told again for the next day are no money; a half day told as coming and going; whose overtime it is
    days('સોમવારે કાળુના 12 મજૂર, મંગળવારે 14', [{'maj': 12}, 0], [{'maj': 14}, 0])
    days('કાળુના 20 તારીખે 12 મજૂર, 21 તારીખે 14, આજે 15', [{'maj': 12}, 0], [{'maj': 14}, 0], [{'maj': 15}, 0])
    waits('હીરાને 20 આપ્યા', says='રકમ લાગતી નથી')
    cards('હીરાને 20 રૂપિયા આપ્યા', U_(HIRA, 20))
    cards('જીવણ આજે સવારે જ આવ્યો, બપોરે જતો રહ્યો, 200 લઈ ગયો', P(JIVAN, rec=[[0.5, 0]]), U_(JIVAN, 200))
    for line in ('ભીખાભાઈની ગેંગ 15 મજૂર, OT 3 કલાક 6 જણે કર્યો', 'ભીખાભાઈની ગેંગ 15 મજૂર, 6 જણને 3 કલાક OT'): days(line, [{'maj': 15}, {'maj': 18}])
    # as many as yesterday (the words had run together, and nothing was understood)
    waits('ગઈકાલ જેટલી હાજરી', 'કાલની જેમ જ હાજરી', says='કઈ ગેંગ?')
    cards('ભીખાભાઈના ગઈકાલે જેટલા હતા એટલા જ આજે', P(BHIKHA))
    waits('આજે મનુભાઈ 4 માણસ લઈને આવ્યા અને 200 ચો.ફૂટ કામ કર્યું', says='આ card માં લીધું નથી')
    days('હીરાને આજે 2 હાજરી ગણજો રાત પાળી કરી છે', [2, 0])

    # 6. goods: what came, not what was ordered; what was spoilt is no receipt
    cards('ઉમિયામાંથી 3000 ઈંટ મંગાવી હતી, 2800 આવી', dict(t='bill', who=UMIYA, a=0, q=2800))
    cards('અંબુજાની 100 થેલી મંગાવી હતી પણ 80 જ આવી', dict(t='bill', who=AMB, a=0, q=80))
    cards('અંબુજાની 100 થેલી આવી, 5 થેલી પલળી ગઈ', dict(t='bill', who=AMB, a=0, q=100))
    noted('ખરાબ માલ', '5 થેલી સિમેન્ટ પલળી ગઈ', 'સિમેન્ટ 5 થેલી બગડી ગઈ')

    # 7. a figure, a man or a word that stands on no card is asked about, never dropped in silence
    waits('ભીખાભાઈની ગેંગ 6 મજૂર 540 લેખે', says='આ card માં લીધું નથી')
    waits('મનુભાઈની ગેંગમાં હીરા ન આવ્યો', says='આ card માં લીધું નથી')
    cards('મનુભાઈની ગેંગમાં જગો ન આવ્યો', P('lfS2'))  # his own man
    cards('આજે મનુભાઈની ગેંગમાંથી જગો અને ભૂરો નથી આવ્યા', P('lfS2'), P('lfS3'))
    waits('કાળુ બહુ સારું કામ કરે છે', says='ન સમજાયું')
    for line in ('હીરા મોડો આવ્યો', 'હીરાની હાજરી ભરી દો', 'કાળુ ની ટોળી આજે નથી આવી', 'રમીલા ને તાવ છે એટલે નથી આવી', 'સ્લેબ ભરાઈ માં 20 મજૂર 5 કારીગર', 'મુકેશ બીમાર છે નથી આવ્યો'):
        R = rd(line)
        chk(line + ' → ready', len(R['d']) == 1 and R['d'][0]['ready'], R)

    # 8. his own form opens from the answer, with the new wage in it, and nothing is written before Save there
    ev("sheetMunim('')")
    pg.fill('#mu-t', 'હીરાનો રોજ 700 કરી દો')
    pg.wait_for_timeout(700)
    pg.locator('#mu-r button', has_text='ભાવ બદલવા ખોલો').click()
    pg.wait_for_timeout(500)
    chk('the wage form is open with 700 in it', pg.locator('#l-r').input_value() == '700' and pg.locator('#l-rf').count() == 1, pg.locator('.sh').last.inner_text()[:300])
    chk('nothing changed yet', ev("curRate(S.rec.get('lfW3'))") == 600, ev("curRate(S.rec.get('lfW3'))"))
    ev("closeAllSheets()")
    # 9. what is done is written, what is still to come is only told: "હીરાને 500 આપ્યા, બાકીના કાલે આપીશ" wrote nothing before
    for x, c in [('હીરાને 500 આપ્યા, બાકીના કાલે આપીશ', U_(HIRA, 500)), ('હીરાને 500 આપ્યા પણ બાકીના કાલે આપીશ', U_(HIRA, 500)),
                 ('hira ne 500 aapya, baki na kale aapish', U_(HIRA, 500)), ('કાળુને 5000 આપ્યા અને 3000 કાલે આપવાના છે', U_(KALU, 5000)),
                 ('હીરા આવ્યો પણ કાલે નહીં આવે', P(HIRA)), ('હીરા આવ્યો, ગોવિંદ કાલે આવશે', P(HIRA)),
                 ('GETCO ના 5 લાખ આવ્યા, બાકીના જાન્યુઆરીમાં આવશે', dict(t='inc', a=500000))]:
        R = cards(x, c)
        chk(x + ' → the rest is told', any('હજુ થયું નથી' in n for n in R['notes']), R)
    days('સવિતા આજે ન આવી પણ કાલે આવશે', [0, 0])
    days('હીરા રજા પર છે, સોમવારે આવશે', [0, 0])
    noted('હજુ થયું નથી', 'મનુભાઈને કહેજો કાલે 8 માણસ મોકલે', 'suresh ne kahejo kale 10 manas mokle', 'હીરાને 500 કાલે આપીશ', 'મનુભાઈની ગેંગ કાલે નહીં આવે', 'હીરાને 500 આપવાના છે, કાલે આપીશ')
    # a part of a payment is not added on top of it, however it is told
    cards('કાળુને 5000 આપ્યા એમાંથી 2000 ચેકથી', U_(KALU, 3000), U_(KALU, 2000, m='bank'))
    cards('કાળુને 5000 આપ્યા એમાંથી 2000 મજૂરીના', U_(KALU, 3000), U_(KALU, 2000))
    cards('kalu ne 5000 aapya ema thi 2000 diesel na', U_(KALU, 3000), dict(t='exp', a=2000, c='dsl'))
    cards('હીરાને 3000 આપ્યા જેમાંથી 1000 હિસાબના', U_(HIRA, 2000), dict(t='settle', who=HIRA, a=1000))
    cards('શ્રી સ્ટીલને 50000 ચૂકવ્યા એમાંથી 20000 રોકડા', dict(t='pay', who=SHREE, a=30000), dict(t='pay', who=SHREE, a=20000, m='cash'))
    # 10. everyday words in English letters
    cards('hira ne vadhare 500 aapya', U_(HIRA, 500))
    cards('hathodi 200', dict(t='exp', a=200, c='tool'))
    cards('dukan mathi khili 350', dict(t='exp', a=350, c='hw'))
    waits('site par 5 loko hata', 'હીરા વહેલો ગયો', 'સવિતા વહેલી જતી રહી')
    answered('કોને વધારે અપાયા', 'કયા મજૂરને વધારે પૈસા અપાઈ ગયા છે', 'kone vadhare paisa aapya')
    answered('ખર્ચ શેમાં થયો', 'sauthi vadhare kharch shema thayo')
    answered('હાજરી ભરવાની બાકી', 'હાજરી ભરો', 'hajri bharo', 'ગઈકાલની હાજરી ભરો')
    # 11. whole messages: the numbers of a list, the heading of a pocket, the total on top
    PAY4 = [U_(HIRA, 500), U_(JIVAN, 300), U_(KALU, 2000), dict(t='exp', a=1500, c='dsl')]
    cards('1. હીરાને 500\n2. જીવણને 300\n3. કાળુને 2000\n4. ડીઝલ 1500', *PAY4)
    cards('1) હીરાને 500 2) જીવણને 300 3) કાળુને 2000 4) ડીઝલ 1500', *PAY4)
    cards('૧. હીરાને ૫૦૦\n૨. જીવણને ૩૦૦', *PAY4[:2])
    cards('1 હીરા 500\n2 જીવણ 300', *PAY4[:2])
    cards('(1) હીરાને 500 (2) જીવણને 300', *PAY4[:2])
    cards('1 ગાડી રેતી બનાસ 8000\n2 ગાડી કપચી બનાસ 13500', dict(t='bill', it='snd', a=8000), dict(t='bill', it='kap', a=13500))
    men = lambda line, *w: chk(line, [r[0] for d in rd(line)['d'] for r in d['rec']] == list(w) and all(d['ready'] for d in rd(line)['d'] if d['t'] == 'att'), rd(line))
    men('1. કાળુ 12 મજૂર 2. ભીખાભાઈ 8 મજૂર 2 કારીગર 3. ડીઝલ 1500', dict(maj=12), dict(maj=8, kar=2))
    men('કુલ મજૂર: 24\nકાળુ: 12\nભીખાભાઈ: 12', dict(maj=12), dict(maj=12))
    men('કાળુ 12 + 4 બાઈ', dict(maj=12, bai=4))
    men('કાળુના 12 મજૂર, એમાંથી 4 અડધો દિવસ', dict(maj=10))
    men('કાળુના 8 મજૂર આખો દિવસ અને 4 મજૂર અડધો દિવસ', dict(maj=10))
    men('સવારે કાળુના 12 મજૂર આવ્યા હતા, બપોર પછી 8 જ રહ્યા', dict(maj=10))
    men('kalu na 12 majur aavya, bapor pachhi 8 rahya', dict(maj=10))
    for x in ['સુરેશનો હિસાબ:\nચા 80\nડીઝલ 1000\nહીરાને 500', 'સુરેશનો ખર્ચ: ચા 80, ડીઝલ 1000, હીરાને 500']:
        cards(x, dict(t='exp', a=80, p=SUR), dict(t='exp', a=1000, p=SUR), U_(HIRA, 500, p=SUR))
    cards('હીરાનો હિસાબ: 5400', dict(t='settle', who=HIRA, a=5400))
    cards('સુરેશનો હિસાબ:\nચા 80\nહીરાને 500\n3000 વધ્યા', dict(t='exp', a=80, p=SUR), U_(HIRA, 500, p=SUR))
    cards('સુરેશનો હિસાબ:\nડીઝલ 1000\nબાકી 4000', dict(t='exp', a=1000, p=SUR))
    # "12+4" of a crew counted by heads: four were dropped without a word before
    waits('કાળુ 12+4', says='12 મજૂર અને 4 બાઈ')
    waits('ભીખા 8+2', says='8 મજૂર અને 2 કારીગર')
    waits('કાળુ 12+4 ભીખા 8+2', 'કાળુ 12+4+2', 'kalu 12+4')
    waits('કાળુના 12 મજૂર અને 4 અડધો દિવસ', 'કાળુ 12 મજૂર, 4 હાફ ડે', says='અડધા દિવસ: કુલ હાજરી')
    d = ev(TAP, ['કાળુ 12+4', 0, 'lx', 'ના, કુલ'])
    chk('કાળુ 12+4 → all of them labourers', [r[0] for r in d.get('rec') or []] == [dict(maj=16)], d)
    # 12. several days told at once: only the last of them was written before
    H = lambda *w: [P(HIRA, d='2026-12-%02d' % d, rec=[r]) for d, r in w]
    cards('ગઈકાલે અને આજે હીરા હાજર', *H((21, [1, 0]), (22, [1, 0])))
    cards('gai kale ane aaje hira hajar', *H((21, [1, 0]), (22, [1, 0])))
    cards('18 થી 20 તારીખ સુધી હીરા હાજર', *H((18, [1, 0]), (19, [1, 0]), (20, [1, 0])))
    cards('શુક્રવારથી રવિવાર સુધી હીરા હાજર', *H((18, [1, 0]), (19, [1, 0]), (20, [1, 0])))
    cards('હીરા 18, 19, 20 હાજર', *H((18, [1, 0]), (19, [1, 0]), (20, [1, 0])))
    cards('શુક્રવારે હીરા હાજર, શનિવારે અડધો, રવિવારે રજા', *H((18, [1, 0]), (19, [0.5, 0]), (20, [0, 0])))
    cards('હીરા સોમવારથી રજા પર છે', *H((21, [0, 0]), (22, [0, 0])))
    cards('છેલ્લા 3 દિવસથી હીરા રજા પર છે', *H((20, [0, 0]), (21, [0, 0]), (22, [0, 0])))
    cards('ગઈકાલે અને આજે હીરાને 2 કલાક OT', P(HIRA, d='2026-12-21'), P(HIRA, d='2026-12-22'))
    men('ગઈકાલે અને આજે કાળુના 12 મજૂર', dict(maj=12), dict(maj=12))
    men('18 થી 20 તારીખ કાળુના 12 મજૂર', dict(maj=12), dict(maj=12), dict(maj=12))
    men('કાળુના ગઈકાલે 12 અને આજે 14 મજૂર', dict(maj=12), dict(maj=14))
    R = rd('શુક્રવારે કાળુ 12, શનિવારે 14, રવિવારે રજા')
    chk('શુક્રવારે કાળુ 12, શનિવારે 14, રવિવારે રજા', [d['d'][-2:] for d in R['d']] == ['18', '19', '20'] and all(d['who'] == KALU and d['ready'] for d in R['d']) and [r[0] for d in R['d'][:2] for r in d['rec']] == [dict(maj=12), dict(maj=14)], R)
    answered('હાજરી', '18 થી 20 તારીખ કેટલા મજૂર આવ્યા')
    noted('હજુ થયું નથી', 'હીરા સોમવારથી આવશે')
    # 13. the total told first is no expense of its own; what was left in the hand is nobody's money
    BILL3 = [dict(t='exp', a=1500, c='dsl'), dict(t='exp', a=150, c='food'), dict(t='exp', a=1000, c='bhad')]
    cards('આજે કુલ ખર્ચ 2650: ડીઝલ 1500, ચા 150, રિક્ષા 1000', *BILL3)
    cards('કુલ ખર્ચ 2650\nડીઝલ 1500\nચા 150\nરિક્ષા 1000', *BILL3)
    cards('ગઈકાલનો કુલ ખર્ચ 1650 (ડીઝલ 1500, ચા 150)', dict(t='exp', a=1500, c='dsl', d='2026-12-21'), dict(t='exp', a=150, c='food', d='2026-12-21'))
    R = rd('કુલ ખર્ચ 2700: ડીઝલ 1500, ચા 150, રિક્ષા 1000')
    chk('a total that does not agree is told', len(R['d']) == 3 and any('સરવાળો' in n for n in R['notes']), R)
    cards('સવારે 5000 લીધા સુરેશ પાસેથી, 1500 ડીઝલ નાખ્યું, 2000 કાળુને આપ્યા, 1500 વધ્યા', dict(t='xfer', a=5000), dict(t='exp', a=1500, c='dsl'), U_(KALU, 2000))
    # 14. rows of a register
    ROW = [P(HIRA, rec=[[1, 0]]), U_(HIRA, 500), P(JIVAN, rec=[[1, 0]]), U_(JIVAN, 300)]
    for x in ['હીરા P 500\nજીવણ P 300', 'હીરા - P - 500\nજીવણ - P - 300', 'હીરા / 1 / 500\nજીવણ / 1 / 300', 'નામ | હાજરી | ઉપાડ\nહીરા | 1 | 500\nજીવણ | 1 | 300', 'હીરા હાજર 500\nજીવણ હાજર 300']:
        cards(x, *ROW)
    cards('હીરા, જીવણ, રમીલા: 500, 300, 200', U_(HIRA, 500), U_(JIVAN, 300), U_(RAMILA, 200))
    cards('હીરા, જીવણ અને રમીલાને 500, 300 અને 200 આપ્યા', U_(HIRA, 500), U_(JIVAN, 300), U_(RAMILA, 200))
    waits('હીરા 1 500')
    # 15. a settlement told with its reckoning is one payment, not three advances
    SET = dict(t='settle', who=HIRA, a=9400)
    for x in ['હીરા 24 હાજરી 600 લેખે 14400, ઉપાડ 5000 બાદ, 9400 ચૂકવ્યા', 'હીરાનો હિસાબ:\nહાજરી 24 દિવસ × 600 = 14400\nઉપાડ 5000\nબાકી 9400 આપ્યા',
              'હીરાનો હિસાબ કર્યો: 24 દિવસ × 600 = 14400, ઉપાડ 5000, બાકી 9400 આપ્યા', 'હીરા કુલ 14400 થયા, ઉપાડ 5000 કાપીને 9400 આપ્યા', 'hira no hisab 14400 thayo, upad 5000 baad, 9400 aapya']:
        R = cards(x, SET)
        chk(x + ' → the reckoning is shown', any('₹14,400 − ₹5,000 = ₹9,400' in n for n in R['notes']), R)
    cards('કાળુનો હિસાબ: કુલ કામ 45000, ઉપાડ 20000, બાકી 25000 ચેકથી આપ્યા', dict(t='settle', who=KALU, a=25000, m='bank'))
    noted('entry નથી', 'હીરાનો હિસાબ\nકુલ 14400\nઉપાડ 5000\nબાકી 9400', 'હીરા: 24 × 600 = 14400 - 5000 = 9400')
    waits('હીરાનો હિસાબ: કુલ 14400, ઉપાડ 5000, 9000 આપ્યા', says='₹9,400 થાય, પણ ₹9,000 કહ્યા')
    cards('હીરાને 5000 આપ્યા, 3000 ઉપાડના 2000 હિસાબના', U_(HIRA, 3000), dict(t='settle', who=HIRA, a=2000))
    # 16. a report under its heads, the hours of a machine, manners
    cards('સ્ટાફ:\nકાળુ 12\nભીખાભાઈ 8\n\nમાલ:\nરેતી 1 ગાડી બનાસ 8000\n\nખર્ચ:\nડીઝલ 1500', P(KALU), P(BHIKHA), dict(t='bill', it='snd', a=8000), dict(t='exp', a=1500, c='dsl'))
    cards('આજે: હીરા, જીવણ\nગેરહાજર: રમીલા', P(HIRA, rec=[[1, 0]]), P(JIVAN, rec=[[1, 0]]), P(RAMILA, rec=[[0, 0]]))
    men('સર આજે 24 મજૂર હતા. કાળુના 12, ભીખાભાઈના 10 અને 2 છૂટક.', dict(maj=12), dict(maj=10))
    for x in ['જેસીબી સવારે 9 થી 1 ચાલ્યું, જય અંબે, 900 કલાકનો', 'JCB 9:00 થી 13:00 જય અંબે 900/કલાક', 'જેસીબી 4 કલાક જય અંબે 900/કલાક']:
        cards(x, dict(t='bill', c='mach', a=3600, q=4))
    noted('છૂટક', '2 છૂટક મજૂર')
    cards('2 છૂટક મજૂર 500 લેખે', dict(t='exp', a=1000, c='lab'))
    men('Good evening sir\naaje kalu 12 majur 4 bai', dict(maj=12, bai=4))
    # 17. whose pocket it was: a supervisor's money is spent by him
    X5, D15, H5 = dict(t='xfer', a=5000), dict(t='exp', a=1500, c='dsl', p=SUR), U_(HIRA, 500, p=SUR)
    for x in ['મેં સુરેશને 5000 આપ્યા, એણે 1500 ડીઝલ નાખ્યું, 500 હીરાને આપ્યા', 'સુરેશને 5000 આપ્યા એમાંથી 1500 ડીઝલ 500 હીરાને આપ્યા', 'suresh ne 5000 aapya, ema thi 1500 diesel, 500 hira ne']:
        cards(x, X5, D15, H5)
    cards('સુરેશ પાસે 5000 હતા, 1500 ડીઝલ, 500 હીરાને, 3000 બાકી', D15, H5)
    cards('સુરેશ પાસે 5000 હતા. 1500 નું ડીઝલ નાખ્યું. 500 હીરાને આપ્યા. 3000 વધ્યા.', D15, H5)
    cards('ખર્ચ: ચા 100 + પેટ્રોલ 200 + રિક્ષા 150 = 450', dict(t='exp', a=100, c='food'), dict(t='exp', a=200, c='dsl'), dict(t='exp', a=150, c='bhad'))
    cards('ગઈકાલે ડીઝલ 1500, આજે 1000', dict(t='exp', a=1500, c='dsl', d='2026-12-21'), dict(t='exp', a=1000, c='dsl', d='2026-12-22'))
    days('આજે હીરા આવ્યો ન હતો. જીવણ અડધો દિવસ આવ્યો હતો.', [0, 0], [0.5, 0])
    men('aaj ka report\nkalu 12 majdur 4 mahila', dict(maj=12, bai=4))
    men('today report\nkalu 12 labour 4 ladies', dict(maj=12, bai=4))
    waits('જય માતાજી સ્ટીલને 7000 આપ્યા')  # a firm, not a greeting
    # 18. so many × so much = the whole, and a word at the head that is for each of them
    for x, a, it, q in [('રેતી 3 × 8000 = 24000 બનાસ', 24000, 'snd', 3), ('સિમેન્ટ 50 × 380 = 19000 અંબુજા', 19000, 'cem', 50), ('ઈંટ 5000 નંગ × 7.2 = 36000 ઉમિયા', 36000, 'brk', 5000), ('RMC 12 × 4900 = 58800 મહેસાણા', 58800, 'rmc', 12)]:
        cards(x, dict(t='bill', a=a, it=it, q=q))
    cards('સળિયા 12mm 1000 kg x 57 = 57000 શ્રી સ્ટીલ', dict(t='bill', a=57000, it='stl'))
    cards('જેસીબી 5 × 900 = 4500 જય અંબે', dict(t='bill', a=4500, c='mach', q=5))
    men('કાળુ 12 મજૂર × 500 = 6000', dict(maj=12))
    waits('હીરા 3 દિવસ × 600 = 1800', says='આ ₹1,800 આપ્યા?')
    S_ = lambda who, a: dict(t='settle', who=who, a=a)
    cards('હિસાબ ચૂકવ્યો હીરા 9400 જીવણ 8200 રમીલા 6000', S_(HIRA, 9400), S_(JIVAN, 8200), S_(RAMILA, 6000))
    cards('આ અઠવાડિયાનો પગાર: હીરા 3600, જીવણ 3600', S_(HIRA, 3600), S_(JIVAN, 3600))
    cards('હીરા 26 દિવસ 15600 ઉપાડ 5000 ચૂકવ્યા 10600', S_(HIRA, 10600))
    # 19. dictated in words, with full stops
    men('આજે 22 ડિસેમ્બર, મંગળવાર. કાળુભાઈના 12 મજૂર અને 4 બાઈઓ આવી હતી.', dict(maj=12, bai=4))
    R = rd('આજે 23 ડિસેમ્બર, બુધવાર. કાળુભાઈના 12 મજૂર આવ્યા હતા.')
    chk('a date and its weekday are one day', [d['d'] for d in R['d']] == ['2026-12-23'], R)
    R = cards('હીરાને પાંચસો અને જીવણને ત્રણસો ઉપાડ આપ્યો, રમીલાએ આજે કંઈ લીધું નથી.', U_(HIRA, 500), U_(JIVAN, 300))  # she was not marked absent for it
    chk('… and it is said once', len(R['notes']) == 1, R)
    cards('હીરા આવ્યો, પૈસા લીધા નથી', P(HIRA, rec=[[1, 0]]))
    cards('બનાસમાંથી ત્રણ ગાડી રેતી અને બે ગાડી કપચી આવી, રેતી આઠ હજાર અને કપચી છ હજાર સાતસો પચાસના ભાવે, ઉધાર.', dict(t='bill', it='snd', a=24000, q=3), dict(t='bill', it='kap', a=13500, q=2))
    cards('ઉમિયામાંથી પાંચ હજાર ઈંટ આવી, એક ઈંટ સાત રૂપિયા વીસ પૈસા, ઉધાર.', dict(t='bill', it='brk', a=36000, q=5000))
    R = rd('કનુભાઈ પાસેથી પચાસ હજાર ઉછીના લીધા, આવતા મહિને પાછા આપવાના છે.')
    chk('lent, and to be given back next month', len(R['d']) == 1 and R['d'][0]['t'] == 'lin' and R['d'][0]['a'] == 50000 and not R['ans'], R)
    # 20. nobody of a list is dropped, whatever word sums it up; a gang with one man missing; days off before today
    ALL5 = [P(w, rec=[[1, 0]]) for w in (HIRA, JIVAN, GOVIND, RAMILA, SAVITA)]
    for x in ['હીરા, જીવણ, ગોવિંદ, રમીલા, સવિતા બધા આવ્યા', 'હીરા, જીવણ, ગોવિંદ, રમીલા, સવિતા બધા હાજર', 'હીરા, જીવણ, ગોવિંદ, રમીલા, સવિતા આવ્યા']:
        cards(x, *ALL5)
    cards('હીરા, જીવણ, ગોવિંદ, રમીલા, સવિતા બધા આવ્યા પણ સવિતા અડધો દિવસ', *ALL5[:4], P(SAVITA, rec=[[0.5, 0]]))
    for x in ['✅ હીરા\n✅ જીવણ\n❌ રમીલા', 'હીરા 👍 જીવણ 👍 રમીલા 👎']:
        cards(x, P(HIRA, rec=[[1, 0]]), P(JIVAN, rec=[[1, 0]]), P(RAMILA, rec=[[0, 0]]))
    vals = lambda line, *w: chk(line, [r[0] for d in rd(line)['d'] for r in d['rec']] == list(w) and all(d['ready'] for d in rd(line)['d']), rd(line))
    vals('મનુભાઈની ગેંગમાં આજે 5 જણ, જગો નથી આવ્યો', 1, 0, 1, 1, 1, 1)
    vals('રમેશની ગેંગ 3 માણસ, સંજય રજા પર', 1, 1, 1, 0)
    vals('મનુભાઈની ગેંગ, રમેશની ગેંગ બધા હાજર', *[1] * 10)
    cards('હીરા 2 દિવસ આવ્યો નથી, આજે આવ્યો', *H((20, [0, 0]), (21, [0, 0]), (22, [1, 0])))
    cards('હીરા આજે આવ્યો, 2 દિવસ નહોતો આવ્યો', *H((20, [0, 0]), (21, [0, 0]), (22, [1, 0])))
    # 21. from - to: how many must be told, and the clock of a machine is not "3 to 4 hours"
    waits('જેસીબી 3 થી 4 કલાક 1200 લેખે', 'JCB 2 થી 3 કલાક ચાલ્યું 1200 લેખે', 'JCB 3-4 કલાક 1200 લેખે', 'JCB 9 થી 12 કલાક 1200 લેખે', 'jcb 3 thi 4 kalak 1200 lekhe', 'JCB બે ત્રણ કલાક ચાલ્યું 1200 લેખે', says='કેટલા રૂપિયા થયા?')
    waits('ટ્રેક્ટર 3 થી 4 ફેરા 800 લેખે', 'ટ્રેક્ટર 2 થી 3 દિવસ 1500 લેખે', 'મિક્સર 10 થી 12 થેલી ચાલ્યું', 'પંપ 2-3 દિવસ ભાડે 500')
    waits('હીરા 2-3 કલાક OT', 'હીરા બે ત્રણ કલાક OT', 'હીરા એક બે કલાક OT', 'હીરા, રમીલા 2-3 કલાક OT', 'હીરા હાજર 2 થી 3 કલાક OT ડબલ', 'કાળુના 5 મજૂર 2-3 કલાક OT', 'kalu 5 majur 2 thi 3 kalak ot', says='OT: ચોક્કસ કેટલા?')
    waits('hira 2-3 kalak ot')
    tap('હીરા 2-3 કલાક OT', 'lx', '2 કલાક', t='att', who=HIRA, rec=[[1, 2]])
    tap('હીરા હાજર 2 થી 3 કલાક OT ડબલ', 'lx', '3 કલાક', t='att', who=HIRA, rec=[[1, 6]])
    tap('કાળુના 5 મજૂર 2-3 કલાક OT', 'lx', '2 કલાક', t='att', who=KALU)
    M = lambda a, **w: dict(t='exp', a=a, c='mach', **w)
    cards('JCB 9 થી 1 ચાલ્યું 1200 લેખે', M(4800))
    cards('JCB સવારે 9 થી 1 વાગ્યા સુધી 1200 લેખે', M(4800))
    cards('jcb 9 thi 12 chalyu 1200 lekhe', M(3600))
    cards('JCB 9 વાગ્યાથી 1 વાગ્યા સુધી 4 કલાક ચાલ્યું 1200 લેખે', M(4800))
    cards('JCB 9 થી 1, 3 કલાક ચાલ્યું, 1200 લેખે', M(3600))
    cards('JCB 10 થી 5 કામ કર્યું, 1 કલાક રિસેસ, 1200 લેખે', M(7200))
    cards('JCB સવારે 8 થી સાંજે 6, વચ્ચે 2 કલાક બંધ રહ્યું, 1200 લેખે', M(9600))
    cards('jcb 10 thi 5 chalyu 1 kalak recess 1200 lekhe', M(7200))
    cards('હાઇડ્રા 8:30 થી 12:30 સુધી, 1500 કલાકના', M(6000))
    cards('મશીન 9 થી 12 ચાલ્યું 900 કલાકના', M(2700))
    waits('પાંચ સાત થેલી સિમેન્ટ આવી બનાસ', 'આઠ દસ થેલી સિમેન્ટ આવી બનાસ', 'cement 5-6 theli aavi banas', says='ચોક્કસ કેટલા?')
    waits('kalu 8-10 majur', 'કાળુ 8-10 મજૂર', says='કેટલા આવ્યા?')
    for x in ['હીરા 2-3 દિવસથી નથી આવ્યો', 'બે ત્રણ દિવસથી હીરા નથી આવતો', 'hira 2-3 divas thi nathi aavyo']:
        R = cards(x, P(HIRA, rec=[[0, 0]], d='2026-12-22'))  # today is certain, the days before are not
        chk('… and it is said', any('ચોક્કસ નથી' in n for n in R['notes']), R)
    waits('હીરા 5 વાગ્યે ગયો', 'જીવણ 3-4 વાગ્યે ગયો', 'jivan 3 vagye gayo', 'હીરા 2 કલાક વહેલો ગયો', 'હીરા 2 કલાક વહેલો ઘરે ગયો', 'હીરા 9 વાગ્યે આવ્યો અને 3 વાગ્યે ગયો', says='કેટલી હાજરી?')
    waits('કાળુના 3 મજૂર 4 વાગ્યે ગયા', says='જ હાજર હતા?')
    cards('હીરાને 5-6 વાગ્યે 500 આપ્યા', U_(HIRA, 500))
    cards('રમીલા 10-11 વાગ્યે આવી', P(RAMILA, rec=[[1, 0]]))
    # a sentence that stops the reader leaves no older card on the screen
    R = ev("""()=>{const f=MU.parse('હીરા 500').drafts.length;return [f, Object.keys(MU.parse('')).sort()]}""")
    chk('the reader answers in one shape', R[0] == 1 and R[1][:4] == ['answers', 'drafts', 'miss', 'notes'], R)
    chk('no script error', not errs, errs)
    b.close()
    srv.shutdown()


with sync_playwright() as p:
    main(p)
print('%d checks passed' % OK[0] + (', %d FAILED' % len(BAD) if BAD else ''))
sys.exit(1 if BAD else 0)
