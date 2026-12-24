# t162_ln6.py <build folder> [screenshot folder] : the sixth round of reading a typed or spoken line, by rule: all but one of a gang,
# who lent to whom, so much to each, a bill told in labelled parts, the weighbridge, a price that was only asked, from which pocket, and
# the words that turn a meaning round. A plain line asks nothing. The clock: 22 Dec 2026.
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

    ALLG = {'lfGC': 4, 'lfGBB': 4, 'lfGS': 4}

    def but(line, g, *gone):  # one gang, all there but those named, and no other gang
        R = rd(line)
        d = R['d'][0] if len(R['d']) == 1 else {}
        off = [r for r in d.get('rec', []) if r[0] == 0]
        chk(line, d.get('ready') and d.get('who') == g and len(off) == len(gone) and all(any(n in x for x in d['info'] or []) for n in gone), R)

    # 1. all but him
    but('કમ્પાઉન્ડ વોલ માં રમીલા સિવાય બધા હાજર', 'lfGC', 'Ramila')
    but('ગોવિંદ ની ગેંગ માંથી હીરા ને બાદ કરતાં બધા હાજર', 'lfGC', 'Hira')
    but('રમેશ ની ગેંગ બધા હાજર દિનેશ સિવાય', 'lfGBB', 'Dinesh')
    but('sariya gang badha hajar sanjay vagar', 'lfGBB', 'Sanjay')
    but('સંજય ને છોડી ને સળિયા ની ગેંગ આખી આવી', 'lfGBB', 'Sanjay')
    but('except savita all present compound wall', 'lfGC', 'Savita')
    but('મનુભાઈની ગેંગમાં જગો અને કિશન સિવાય બધા આવ્યા', 'lfGS', 'Kishan', 'Jaga')
    but('કમ્પાઉન્ડ વોલ ની ગેંગ રમીલા અને સવિતા સિવાય હાજર', 'lfGC', 'Ramila', 'Savita')
    but('કમ્પાઉન્ડ વોલ ના બધા હાજર', 'lfGC')
    waits('લાખા સિવાય સેન્ટિંગ વાળા હાજર', 'સેન્ટિંગમાં મહેશ સિવાય બધા હાજર', 'ભરાઈમાં 2 સિવાય બધા હાજર')
    waits('સેન્ટિંગ ગેંગ પૂરી હાજર એક જગો નહીં', says='કોણ ન આવ્યું?')
    for line, g in (('ભરાઈ ની ગેંગ સિવાય બધા આવ્યા', 'lfGB'), ('કાળુ ની ગેંગ સિવાય બધા હાજર', KALU), ('સેન્ટિંગ સિવાય બધી ગેંગ હાજર', 'lfGS')):
        R = rd(line)
        G = {d['who']: d['rec'] for d in R['d']}
        z = [r[0] for r in G.get(g, [])]
        chk(line + ': that gang not, the others are', z and all(v in (0, {}) for v in z) and all(all(r[0] == 1 for r in G.get(x, [[0]])) for x in ALLG if x != g), R)
    cards('જીવણ સિવાય કોઈ નહીં આવ્યું', dict(t='att', who=JIVAN, rec=[[1, 0]]))
    # his mark, one after the other
    for line, want in (('હીરા પૂરો રમીલા અડધો', ((HIRA, 1), ('lfW4', 0.5))), ('રમેશ પૂરો દિનેશ અડધો', ((RAMESH, 1), ('lfB2', 0.5))), ('અર્જુન પૂરો દિનેશ ગેરહાજર', (('lfB3', 1), ('lfB2', 0))),
                       ('જીવણ ફુલ હીરા દોઢ', ((JIVAN, 1), (HIRA, 1.5))), ('અર્જુન ફુલ ડે સંજય હાફ', (('lfB3', 1), ('lfB4', 0.5))), ('હીરા પૂરો દિવસ જીવણ અડધો દિવસ', ((HIRA, 1), (JIVAN, 0.5)))):
        cards(line, *[dict(t='att', who=w, rec=[[v, 0]]) for w, v in want])
    # there for a part of the day
    cards('રમીલા અડધા દિવસે ઘરે ગઈ', dict(t='att', rec=[[0.5, 0]]))
    cards('હીરા બપોરે ઘરે ગયો', dict(t='att', rec=[[0.5, 0]]))
    waits('રમીલા સવારે જ આવી હતી પછી રજા લીધી', 'હીરા 11 વાગે ઘરે ગયો', 'જીવણ સવારે આવ્યો પછી જતો રહ્યો', says='કેટલી હાજરી?')
    tap('રમીલા સવારે જ આવી હતી પછી રજા લીધી', 'lx', 'અડધો', ready=True, rec=[[0.5, 0]])
    tap('રમીલા સવારે જ આવી હતી પછી રજા લીધી', 'lx', 'ગેરહાજર', ready=True, rec=[[0, 0]])
    tap('જીવણ સવારે આવ્યો પછી જતો રહ્યો', 'lx', 'આખો', ready=True, rec=[[1, 0]])
    for line in ('હીરા આવ્યો નથી સવારથી', 'સવિતા આજે સવારે નથી આવી', 'જીવણ આવ્યો હતો પણ કામ નથી કર્યું'):
        cards(line, dict(t='att', rec=[[0, 0]]))
    cards('હીરા આવી ગયો', dict(t='att', rec=[[1, 0]]))
    # 2. who lent to whom
    for line, t, a, who in (('નરસિંહ દાદા 7 લાખ આપી ગયા ઉછીના', 'lin', 700000, DADA), ('દાદા 1 લાખ આપીને ગયા', 'lin', 100000, DADA), ('કનુભાઈ 50000 મૂકી ગયા હાથઉછીના', 'lin', 50000, KANU),
                            ('દાદા ને ઉછીના પેટે 25000 ચૂકવ્યા', 'lrep', 25000, DADA), ('મેં કનુભાઈ ને 5000 ઉછીના આપ્યા', 'lout', 5000, KANU)):
        cards(line, dict(t=t, a=a, who=who))
    waits('કનુભાઈ ને 10000 ઉછીના ચૂકવ્યા', 'દાદા ને 1 લાખ આપી આવ્યો', says='આ શું?')
    tap('કનુભાઈ ને 10000 ઉછીના ચૂકવ્યા', 'type', 'પાછા', ready=True, t='lrep', a=10000)
    # 3. so much to each
    for line, a, W in (('હીરા જીવણ રમીલા દરેકને 300 ઉપાડ', 300, (HIRA, JIVAN, 'lfW4')), ('હીરા અને જીવણ ને દરેકને 200 ખર્ચી', 200, (HIRA, JIVAN)), ('હીરા ને અને જીવણ ને એક એક ને 500 આપ્યા', 500, (HIRA, JIVAN))):
        cards(line, *[dict(t='upad', a=a, who=w) for w in W])
    waits('મજૂરોને દરેકને 100 આપ્યા', says='કેટલા જણ?')
    # 4. one bill, told in parts
    P4 = dict(t='inc', a=930000, gs=1000000, dd={'tds': 20000, 'ret': 50000})
    for line in ('RA 6 gross 1000000 tds 20000 retention 50000 net 930000', 'RA 6 net 930000 gross 1000000 tds 20000 sd 50000', 'gross 1000000 net 930000 tds 20000 retention 50000 RA 6 getco',
                 'RA 6 1000000 gross 20000 tds 50000 retention 930000 net', 'GETCO 930000 મળ્યા બિલ 1000000 TDS 20000 રીટેન્શન 50000', 'RA 6 ગ્રોસ 10 લાખ TDS 20 હજાર રીટેન્શન 50 હજાર નેટ 9 લાખ 30 હજાર'):
        cards(line, P4)
    cards('RA 4 gross 1850000 TDS 37000 GST TDS 37000 retention 92500 net 1683500', dict(t='inc', a=1683500, gs=1850000, dd={'tds': 37000, 'gst': 37000, 'ret': 92500}))
    waits('RA 6 gross 1000000 tds 20000 net 950000', says='કહ્યા. જોઈ લો.')
    # 5. the weighbridge; two words of goods, one bill
    WB = ("(x)=>MU.parse(x).drafts.map(d=>[d.t,d.wg||0,d.wt||0,d.wn||0,d.it,d.a||0])")
    for line, want in (('બનાસ કપચી ખાલી ગાડી 8200 ભરેલી 23400', ['bill', 23400, 8200, 15200, 'kap', 0]), ('loaded 21000 empty 8000 sand banas', ['bill', 21000, 8000, 13000, 'snd', 0]),
                       ('કપચી ભરેલી 32.5 ટન ખાલી 12.5 ટન બનાસ', ['bill', 32500, 12500, 20000, 'kap', 0]), ('શ્રી સ્ટીલ ખાલી ગાડી 5130 ભરેલી 14250 બિલ 520000', ['bill', 14250, 5130, 9120, 'stl', 520000])):
        d = ev(WB, line)
        chk(line, d == [want], d)
    waits('કપચી નો કાંટો ભરેલો 31200 ખાલી 11900 બનાસ ભાવ 750 ટન', says='19.3 ટન × ₹750 = ₹14,475')
    cards('banas sand 2 trip reti 19000', dict(t='bill', a=19000, it='snd', q=2))
    waits('કપચી 1 ગાડી ડસ્ટ 1 ગાડી બનાસ 15000')
    cards('ખાલી ગાડી નું ભાડું 500', dict(t='exp', a=500))
    # 6. a price, a change: no card, and it says what can be done
    for line, w in (('અંબુજા નો ભાવ પૂછ્યો 385', 'ભાવ / ક્વોટેશન'), ('શ્રી સ્ટીલ નું ક્વોટેશન 58000', 'ભાવ / ક્વોટેશન'), ('શ્રી સ્ટીલ એ 58 નો ભાવ આપ્યો', 'ભાવ / ક્વોટેશન'),
                    ('ડીઝલ 2500 કરી નાખો 2000 ની જગ્યાએ', 'ખર્ચ tab'), ('કાળુ ની હાજરી 7 ની જગ્યાએ 6 કરો', 'ખર્ચ tab'), ('ગઈકાલે કાળુ ના 7 લખ્યા હતા 8 કરો', 'ખર્ચ tab')):
        R = rd(line)
        chk(line + ': no entry, and it says why', not any(d['ready'] for d in R['d']) and any(w in n for n in R['notes']), R)
    # 7. from which pocket, into which; paid to a party; yesterday; bought
    cards('મારા ખાતામાંથી કંપની ના ખાતામાં 50000', dict(t='xfer', a=50000, m='bank'))
    R = ev("(x)=>MU.parse(x).drafts.map(d=>[d.t,d.p,d.m,d.p2,d.m2,d.a])", 'મારા ખાતામાંથી કંપની ના ખાતામાં 50000')
    chk('from his bank into the firm bank', R == [['xfer', 'darvin', 'bank', CO, 'bank', 50000]], R)
    R = ev("(x)=>MU.parse(x).drafts.map(d=>[d.t,d.m,d.p2,d.m2,d.a])", 'રોકડા 30000 બેંક માં ભર્યા કંપની ના')
    chk('cash paid into the firm bank', R == [['xfer', 'cash', CO, 'bank', 30000]], R)
    waits('from my account to suresh 15000', says='ખાતાની વાત છે')
    cards('umiya bricks ne 18000 online transfer karya', dict(t='pay', a=18000, who=UMIYA))
    cards('ambuja ne bill pete 25000 transfer', dict(t='pay', a=25000, who=AMB))
    cards('કાલ સાંજે ચા 80', dict(t='exp', a=80, d='2026-12-21'))
    cards('કાલ સાંજે 5 વાગે ડીઝલ 900', dict(t='exp', a=900, d='2026-12-21'))
    cards('ડ્રીલ મશીન નવું ખરીદ્યું 4500', dict(t='exp', a=4500, c='tool'))
    waits('વેલ્ડીંગ મશીન ખરીદ્યું 12000', says='ખરીદ્યું, કે ભાડે?')
    cards('વેલ્ડીંગ મશીન ભાડું 700', dict(t='exp', a=700, c='mach'))
    # 8. a plain line asks nothing
    for line in ('ડીઝલ 2000', 'ચા 120', 'કાળુ ને 5000 રોકડા આપ્યા', 'હીરા ને 500', 'હીરા હાજર', 'જીવણ અડધો દિવસ', 'કાળુ 8 મજૂર 2 બાઈ', 'અંબુજા ને 50000 NEFT', 'અંબુજા 200 થેલી 370 લેખે', 'સુરેશ ને 5000 સાઈટ ખર્ચ ના',
                 'GETCO 500000 આવ્યા', 'ટ્રેક્ટર ભાડું 1500', 'ગાડી ભાડું 1800', 'ગાડી માં ડીઝલ 1500', 'ટ્રેક્ટર 4 ફેરા 2400', 'ઉમિયા 5000 ઈંટ 32500', 'કપચી 3 ગાડી બનાસ ગાડી દીઠ 9000', 'રમેશ ગેરહાજર', 'હાર્ડવેર 850', 'ગઈકાલે ડીઝલ 1500',
                 'હીરા ને 500 આપી આવ્યો', 'સળિયા 9.12 ટન શ્રી સ્ટીલ 530000', 'અંબુજા 150 થેલી ગાડી 9876 ચલણ 45', 'પરમ દિવસે ડીઝલ 1000'):
        R = rd(line)
        chk(line + ': one ready card', len(R['d']) == 1 and R['d'][0]['ready'], R)
    # 9. a word that turns the meaning, and no rule for it
    waits('હીરા વગર કામ ચાલ્યું', says='“વગર” કહ્યું')
    waits('ડીઝલ 2000 રદ', 'ડીઝલ 2000 cancel', 'અંબુજા 100 થેલી કેન્સલ કરી', '100 થેલી પાછી મોકલી અંબુજા', 'હાર્ડવેર 850 return')
    cards('અંબુજા ને TDS વગર 50000 આપ્યા', dict(t='pay', a=50000, who=AMB))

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

    box('રમીલા સવારે જ આવી હતી પછી રજા લીધી', ['અડધો દિવસ'], 'half', dict(t='att', v=0.5))
    box('કનુભાઈ ને 10000 ઉછીના ચૂકવ્યા', ['પાછા આપ્યા'], 'loan', dict(t='lrep', a=10000))
    box('RA 6 gross 1000000 tds 20000 net 950000', ['એમ જ નોંધો'], 'sum', dict(t='inc', a=950000, gs=1000000))
    box('બનાસ કપચી ખાલી ગાડી 8200 ભરેલી 23400', [], 'kanto', dict(t='bill', a=0, who='lfV3'))
    box('from my account to suresh 15000', ['Bank → Bank'], 'pocket', dict(t='xfer', a=15000))
    box('વેલ્ડીંગ મશીન ખરીદ્યું 12000', ['ટૂલ્સ'], 'tool', dict(t='exp', a=12000))
    box('હીરા વગર કામ ચાલ્યું', ['હા, નોંધો'], 'guard', dict(t='att', who=HIRA))
    chk('no script error', not errs, errs)
    b.close()
    srv.shutdown()


with sync_playwright() as p:
    main(p)
print('%d checks passed' % OK[0] + (', %d FAILED' % len(BAD) if BAD else ''))
sys.exit(1 if BAD else 0)
