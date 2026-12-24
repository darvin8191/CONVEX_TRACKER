# t164_say.py <build folder> [screenshot folder] : what 1.6.4 put right. A client's bill: its number, gross, cuts and net, and the warning when they do not
# agree (in 1.6.2 and 1.6.3 the net was not worked out and the warning was missing: two functions had one name); overtime told in English letters and in Hindi,
# and beside other entries; both scripts in one line; what we paid the client's office. In the box too: a cut that is typed works the net out again.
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

    # 1. gross, cuts, net: the sum is worked out and shown, and what does not agree is said
    I = dict(t='inc', who=GETCO)
    warned('GETCO નું બિલ 850000, મળ્યા 833000 bank', '₹17,000 શેમાં કપાયા', a=833000, gs=850000, **I)
    warned('ગેટકો RA બિલ 4 850000 મળ્યા 833000', '₹17,000 શેમાં કપાયા', a=833000, gs=850000, **I)
    for line in ('GETCO નું RA-4 બિલ 850000, TDS 17000, retention 42500 bank', 'GETCO RA 4 gross 850000 tds 17000 retention 42500', 'RA-4 બિલ 850000 TDS 17000 રિટેન્શન 42500', 'ગેટકો RA બિલ નંબર 4 ગ્રોસ 850000 TDS 17000 રિટેન્શન 42500',
                 'getco ra bill 4 850000 tds 17000 retention 42500', 'गेटको आरए 4 बिल 850000 टीडीएस 17000 रिटेंशन 42500 नेट 790500', 'GETCO RA-4 gross 850000 tds 17000 retention 42500 790500 credited'):
        warned(line, 'Gross ₹8,50,000 − કપાત ₹59,500 = ચોખ્ખા ₹7,90,500', a=790500, gs=850000, dd=dict(tds=17000, ret=42500), **I)
    warned('GETCO RA-4 bill 2150000 કપાત 215000', 'ચોખ્ખા ₹19,35,000', a=1935000, gs=2150000, dd=dict(oth=215000), **I)
    warned('ગેટકો એ TDS 20000 કાપીને 980000 આપ્યા', 'Gross ₹10,00,000', a=980000, dd=dict(tds=20000), **I)
    cards('ગેટકો RA બિલ 5 લાખ મળ્યા', dict(a=500000, gs=0, **I))
    cards('ગેટકો RA બિલ 12 તારીખે 850000 મળ્યા', dict(a=850000, gs=0, d='2026-12-12', **I))
    waits('GETCO RA-4 1840000 TDS 36800', 'RA-4 18 લાખ 40 હજાર ટીડીએસ 36800 retention 92 હજાર', says='બિલની રકમ (Gross) કે હાથમાં')
    tap('GETCO RA-4 1840000 TDS 36800', 'lx', 'બિલની રકમ', a=1803200, gs=1840000, ready=True)
    tap('GETCO RA-4 1840000 TDS 36800', 'lx', 'હાથમાં આવ્યા', a=1840000, gs=0, ready=True)
    noted('બિલ મૂક્યા કે પાસ', 'ગેટકો RA-4 બિલ મૂક્યું 850000 TDS 17000', 'ગેટકો RA-4 બિલ પાસ થયું 850000 TDS 17000 retention 42500', 'ગેટકો RA-4 બિલ મૂક્યું 850000')
    cards('ગેટકો RA-4 બિલ 850000 પાસ થયું અને 790500 બેંકમાં આવ્યા TDS 17000 retention 42500', dict(a=790500, gs=850000, **I))
    # a subcontractor's bill is not the client's
    chk('મનુભાઈ ને RA બિલ 2 ના 50000 આપ્યા TDS 500', all(d['t'] != 'inc' for d in rd('મનુભાઈ ને RA બિલ 2 ના 50000 આપ્યા TDS 500')['d']), rd('મનુભાઈ ને RA બિલ 2 ના 50000 આપ્યા TDS 500'))
    # we paid, nothing came
    waits('GETCO labour cess 5000 ભર્યો', 'GETCO 5000 ભર્યા', says='આપણે ભર્યા કે')
    tap('GETCO labour cess 5000 ભર્યો', 'lx', 'આપણે ભર્યા', t='exp', a=5000, ready=True)
    cards('ગેટકો સાઈટ પર કાળુ ને 3000 આપ્યા', dict(t='upad', a=3000, who=KALU))
    answered('ઉધાર બિલ', 'આ મહિને ઉધાર બિલ કેટલાનાં આવ્યાં?', 'આ મહિને કેટલા રૂપિયાનાં બિલ આવ્યાં?')

    # 2. overtime: how it counts, in English letters, in Hindi, and with other entries around it
    for line in ('hira 4 kalak ot dodhi', 'hira 4 kalak ot dodh gani', 'hira 4 hrs overtime one and half', 'hira 4 kalak ot 1.5x', 'હીરા 4 કલાક OT 1.5x', 'हीरा 4 घंटे ओटी डेढ़ गुना'): days(line, [1, 6])
    for line in ('hira 4 kalak ot 2x', 'हीरा 4 घंटे ओटी दुगना', 'hira 4 kalak ot double'): days(line, [1, 8])
    days('हीरा 4 घंटे ओटी ढाई गुना', [1, 10])
    for sep in ('. ', ', ', ' અને ', ' ', '\n'):
        R = rd('હીરા હાજર 3 કલાક OT ડબલ' + sep + 'ડીઝલ 500 UPI' + sep + 'જીવણ નથી આવ્યો')
        g = [(d['t'], d['a'], d['m'] if d['t'] == 'exp' else '', d['rec']) for d in R['d']]
        chk('overtime, diesel by UPI, one absent, joined by %r' % sep, g == [('att', 0, '', [[1, 6]]), ('exp', 500, 'upi', []), ('att', 0, '', [[0, 0]])], g)
    answered('OT ગણવાની રીત', 'ot kevi rite ganay che', 'ot kem ganay che', 'how is overtime counted', 'how do you count ot', 'ओवरटाइम कैसे गिना जाता है', 'OT કેવી રીતે ગણાય છે')

    # 3. two scripts in one line: present, not a thousand
    for line in ('Hira hajar 2 કલાક OT', 'આજે Hira hajar 2 કલાક ઓવરટાઇમ'): days(line, [1, 2])
    days('હીરા hajar', [1, 0])
    cards('Hira hajar અને 500 ઉપાડ', dict(t='att', who=HIRA), dict(t='upad', a=500, who=HIRA))
    cards('Hira 2 hajar આપ્યા', dict(t='upad', a=2000, who=HIRA))
    cards('Hira ને hajar આપ્યા', dict(t='upad', a=1000, who=HIRA))
    # rates, thousands, who gave back
    cards('50 theli cement ambuja 380 lekhe', dict(t='bill', a=19000, q=50, who=AMB))
    cards('શ્રી સ્ટીલ માંથી 2 ટન સળિયા આવ્યા 116000 ના', dict(t='bill', a=116000, who='lfV2'))
    cards('diesel 1.5k', dict(t='exp', a=1500))
    cards('Kanubhai returned 5000', dict(t='lrec', a=5000, who=KANU))
    cards('returned 5000 to Kanubhai', dict(t='lrep', a=5000, who=KANU))
    # the sum stays with its own load
    cards('બનાસ પાસેથી 5 ટ્રીપ રેતી આવી, કુલ 44000 અને રમીલા ને 1500 આપ્યા', dict(t='bill', a=44000, who='lfV3'), dict(t='upad', a=1500, who='lfW4'))
    cards('અંબુજા ને બિલ પેટે 45000 આપ્યા, 200 થેલી સિમેન્ટ અંબુજા 365 લેખે', dict(t='pay', a=45000, who=AMB), dict(t='bill', a=73000, who=AMB))
    cards('કાળુ ને 1250 ખર્ચી બેંકમાંથી 5000 ઉપાડ્યા', dict(t='upad', a=1250, m='cash', who=KALU), dict(t='xfer', a=5000))

    # a client's bill with no word on whether the money came: asked, also when only the bill's number says whose it is
    for line in ('GETCO RA-4 બિલ 850000', 'RA-4 બિલ 850000', 'RA-4 નું બિલ 8.5 લાખ', 'getco ra 4 bill 850000', 'GETCO બિલ 8 લાખ 50 હજાર', 'ગેટકો નું ફાઇનલ બિલ 850000'):
        cards(line, dict(t='inc', a=850000, who=GETCO, ask='lx', says='ફક્ત બિલ મૂક્યું', opts=['પૈસા આવી ગયા', 'ફક્ત બિલ: entry નહીં']))
    tap('GETCO RA-4 બિલ 850000', 'lx', 'આવી ગયા', t='inc', a=850000, ready=True)
    chk('only a bill → no card', ev(TAP, ['RA-4 બિલ 850000', 0, 'lx', 'ફક્ત બિલ']) == dict(drop=True))
    cards('GETCO બિલ 850000 આવ્યા', dict(t='inc', a=850000, who=GETCO))
    cards('ઉમિયા બિલ 24000', dict(t='bill', a=24000))

    # 4. half a day or a whole one before the overtime is the man's day, not the way of it (1.6.3 counted "આખો દિવસ 2 કલાક OT" as a whole hajri)
    for line, want in (('હીરા આખો દિવસ 2 કલાક OT', [1, 2]), ('હીરા અડધો દિવસ 2 કલાક OT', [0.5, 2]), ('hira half day 2 hours OT', [0.5, 2]), ('હીરા દોઢ દિવસ 2 કલાક OT', [1.5, 2]), ('હીરા અડધો દિવસ, 2 કલાક OT ડબલ', [0.5, 4]),
                       ('Hira full day 2 hrs overtime', [1, 2]), ('હીરા 8 કલાક + 2 OT', [1, 2]), ('હીરાએ 2 કલાક વધારે, રમીલા હાજર', None)):
        if want: days(line, want)
    days('હીરાનો OT 2 કલાક અડધી હાજરી ગણવો', [1, 4])
    days('હીરા 2 કલાક OT ડબલ, રમીલા 3 કલાક OT દોઢી', [1, 4], [1, 4.5])
    days('હીરા 2 કલાક OT ડબલ અને રમીલા 2 કલાક OT', [1, 4], [1, 2])

    # 5. told once for several men
    for line in ('હીરા 2 કલાક OT, રમીલા 3 કલાક OT, બંનેનો OT ડબલ', 'હીરા 2 કલાક OT\nરમીલા 3 કલાક OT\nબધાનો OT ડબલ ગણવો', 'hira 2 kalak ot, ramila 3 kalak ot, banne no ot double', 'Hira 2 hours OT, Ramila 3 hours OT, both double',
                 'હીરાના 2 કલાક અને રમીલાના 3 કલાક OT ડબલ', 'OT ડબલ: હીરા 2, રમીલા 3', 'हीरा 2 घंटे ओटी, रमीला 3 घंटे ओटी, दोनों का ओटी डबल', 'હીરા 2 કલાક OT. રમીલા 3 કલાક OT. OT ડબલ ગણવો'): days(line, [1, 4], [1, 6])
    days('હીરા હાજર, રમીલા અડધો, બધાનો 2 કલાક OT ડબલ', [1, 4], [0.5, 4])
    days('હીરા 2 કલાક, રમીલા 3 કલાક OT', [1, 2], [1, 3])
    # a list as it is sent in a chat
    for line in ('Hira P, Ramila A, Jivan H', 'હીરા 1\nરમીલા 0\nજીવણ 0.5', '1. Hira - P\n2. Ramila - A\n3. Jivan - ½', 'હાજરી: હીરા ✓, રમીલા ✗, જીવણ અડધો', 'Sr No Name Attendance\n1 Hira P\n2 Ramila A\n3 Jivan H', 'હીરા/P, રમીલા/A, જીવણ/H',
                 'હીરા ફુલ, રમીલા બીમાર, જીવણ અડધી પાળી', 'હીરા ૧, રમીલા ૦, જીવણ ૦.૫'): days(line, [1, 0], [0, 0], [0.5, 0])
    days('Hira P + 2 OT\nRamila P\nJivan A', [1, 2], [1, 0], [0, 0])
    days('હાજરી\nહીરા 1\nરમીલા 1.5\nOT\nહીરા 2 ડબલ\nરમીલા 3', [1, 4], [1.5, 3])
    days('હાજર હીરા, રમીલા, ગેરહાજર જીવણ', [1, 0], [1, 0], [0, 0])
    days('આજે હીરા, રમીલા, જીવણ આવ્યા', [1, 0], [1, 0], [1, 0])
    for line in ('હીરા ડબલ', 'હીરા ડબલ પાળી', 'હીરા બે પાળી', 'hira double shift', 'હીરા ડબલ ડ્યુટી'): days(line, [2, 0])
    days('હીરા હાજર, રમીલા ડબલ, જીવણ અડધો', [1, 0], [2, 0], [0.5, 0])
    R = rd('હીરા 1, રમીલા 1, કુલ 5')
    chk('a total that does not agree is said', len(R['d']) == 2 and any('કુલ 5' in x and '2 માણસ' in x for x in R['notes']), R)
    chk('a total that agrees is not', rd('હીરા 1, રમીલા 1, કુલ 2')['notes'] == [], rd('હીરા 1, રમીલા 1, કુલ 2'))
    # what is not a list stays as it was; words that are not understood take nobody else's mark
    waits('હીરા 2, રમીલા 3', 'ઉપાડ\nહીરા 2\nરમીલા 1', 'હીરા 1')
    R = rd('હીરા હાજર, રમીલા વહેલી ગઈ, જીવણ અડધો')
    chk('she left early: not half a day by the next man, and how much is asked', [(d['who'], d['ready']) for d in R['d']] == [(HIRA, True), ('lfW4', False), ('lfW2', True)] and 'કેટલી હાજરી' in R['d'][1]['ask'][0][1], R)
    # fewer men than the gang has names: whose overtime is asked, not guessed
    chk('three of five men with overtime', not any(d['ready'] for d in rd('ગોવિંદ 3 માણસ હાજર 2 કલાક OT')['d']), rd('ગોવિંદ 3 માણસ હાજર 2 કલાક OT'))
    # a man in no list
    for line in ('ડીઝલ 500, મગન 2 કલાક OT', 'મગન 2 કલાક OT અને ડીઝલ 500'):
        R = rd(line)
        chk(line + ': his overtime waits for him, the diesel is ready', sorted((d['t'], d['ready']) for d in R['d']) == [('att', False), ('exp', True)] and any('મગન' in a[1] for d in R['d'] for a in d['ask']), R)
    R = rd('કાળુ 12 મજૂર હાજર. દિલીપ ને UPI થી 5000 આપ્યા')
    chk('money to a man in no list is not put on the man before him', [(d['t'], d['a'], d['ready']) for d in R['d']] == [('att', 0, True), (R['d'][-1]['t'], 5000, False)], R)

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

    box('GETCO RA-4 bill 850000 tds 17000 retention 42500', [], 'net', dict(t='inc', a=790500, gs=850000, who=GETCO))
    box('RA-4 1840000 TDS 36800', ['હાથમાં આવ્યા'], 'came', dict(t='inc', a=1840000, who=GETCO))
    box('GETCO labour cess 5000 ભર્યો', ['આપણે ભર્યા'], 'cess', dict(t='exp', a=5000))

    # a man in no list is added from the card: the app's own form, then the card is his
    ev("closeAllSheets()")
    pg.wait_for_timeout(300)
    ev("window._b=new Map([...S.rec].map(([k,r])=>[k,r.u])); MuS.text=''; sheetMunim('')")
    pg.wait_for_timeout(500)
    pg.fill('#mu-t', 'મગન 2 કલાક OT, ડીઝલ 500')
    pg.wait_for_timeout(700)
    pg.locator('#mu-r button', has_text='નવો મજૂર: મગન').last.click()
    pg.wait_for_timeout(700)
    chk('a new man: his name is in the form', pg.input_value('#l-n') == 'મગન', pg.input_value('#l-n'))
    pg.fill('#l-r', '600')
    pg.locator('[data-act="lab-save"]').last.click()
    pg.wait_for_timeout(900)
    pg.click('#mu-s')
    pg.wait_for_timeout(900)
    r = ev("()=>[...S.rec.values()].filter(r=>r.t!=='mud'&&window._b.get(r.id)!==r.u).map(r=>[r.t,r.t==='lab'?r.n:r.t==='att'?nameOf(r.l):r.c,r.t==='att'?r.v:r.a||0,r.oh||0]).sort()")
    chk('a new man: he, his overtime and the diesel are stored', r == [['att', 'મગન', 1, 2], ['exp', 'dsl', 500, 0], ['lab', 'મગન', 0, 0]], r)
    ev("closeAllSheets()")

    # ---- several entries of one list, saved together
    ev("closeAllSheets()")
    pg.wait_for_timeout(300)
    ev("window._b=new Map([...S.rec].map(([k,r])=>[k,r.u])); MuS.text=''; sheetMunim('')")
    pg.wait_for_timeout(500)
    pg.fill('#mu-t', 'Hira P + 2 OT double\nRamila A\nJivan H\nડીઝલ 500')
    pg.wait_for_timeout(800)
    t = pg.inner_text('#mu-r')
    chk('a list: how it was read is shown', 'આમ સમજ્યો' in t and t.count('હાજરી') >= 3, t[:400])
    if SHOTS: pg.screenshot(path=os.path.join(SHOTS, 'list.png'))
    pg.click('#mu-s')
    pg.wait_for_timeout(900)
    r = ev("()=>[...S.rec.values()].filter(r=>r.t!=='mud'&&window._b.get(r.id)!==r.u).map(r=>[r.t,r.l||r.c||'',r.t==='att'?r.v:r.a,r.oh||0]).sort()")
    chk('a list: every man stored with his own', r == [['att', 'lfW2', 0.5, 0], ['att', HIRA, 1, 4], ['att', 'lfW4', 0, 0], ['exp', 'dsl', 500, 0]], r)
    ev("closeAllSheets()")

    # ---- a cut typed on the card
    def typed(line, box_, amt, want, says):
        ev("closeAllSheets()")
        pg.wait_for_timeout(300)
        ev("window._b=new Map([...S.rec].map(([k,r])=>[k,r.u])); MuS.text=''; sheetMunim('')")
        pg.wait_for_timeout(500)
        pg.fill('#mu-t', line)
        pg.wait_for_timeout(700)
        f = pg.locator('[data-mf="%s"]' % box_)
        if not f.count() or not f.first.is_visible():
            pg.locator('#mu-r button', has_text='વિગત ભરો').first.click()
            pg.wait_for_timeout(500)
        chk('typed: %s: the box is there' % line, f.count() > 0 and f.first.is_visible(), pg.inner_text('#mu-r')[:400])
        f.first.fill(str(amt))
        f.first.press('Tab')
        pg.wait_for_timeout(700)
        t = pg.inner_text('#mu-r')
        chk('typed: %s: “%s”' % (line, says), says in t and 'શેમાં કપાયા' not in t, t[:500])
        pg.wait_for_timeout(500)
        pg.click('#mu-s')
        pg.wait_for_timeout(700)
        r = ev("()=>[...S.rec.values()].filter(r=>r.t!=='mud'&&window._b.get(r.id)!==r.u).map(r=>({t:r.t,a:r.a||0,gs:r.gs||0,dd:r.dd||{}}))")
        chk('typed: %s: stored' % line, len(r) == 1 and fits(r[0], want), r)
        ev("closeAllSheets()")

    typed('GETCO નું બિલ 850000, મળ્યા 833000 bank', 'dd_tds', 17000, dict(t='inc', a=833000, gs=850000, dd=dict(tds=17000)), 'Gross ₹8,50,000 − કપાત ₹17,000 = ચોખ્ખા ₹8,33,000')
    typed('GETCO RA-4 bill 850000 tds 17000 retention 42500', 'dd_ret', 85000, dict(t='inc', a=748000, gs=850000, dd=dict(tds=17000, ret=85000)), 'Gross ₹8,50,000 − કપાત ₹1,02,000 = ચોખ્ખા ₹7,48,000')
    chk('no script error', not errs, errs)
    b.close()
    srv.shutdown()


with sync_playwright() as p:
    main(p)
print('%d checks passed' % OK[0] + (', %d FAILED' % len(BAD) if BAD else ''))
sys.exit(1 if BAD else 0)
