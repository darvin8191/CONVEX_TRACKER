# t162_ln5.py <build folder> [screenshot folder] : the fifth round of reading a typed or spoken line, from a corpus that nobody had
# tuned the reader for. Where the words tell of a question, of money going the other way, of a count, of a place or a name that is in no
# list, no card is ready: it asks, or it says why nothing is noted. The clock: 22 Dec 2026.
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

    # 1. a man who heads a gang
    WHO = '“ગોવિંદ” એટલે કોણ?'
    waits('ગોવિંદ કડિયા હાજર છે', 'ગોવિંદ કડિયા ગેરહાજર', 'ગોવિંદ કડિયો અડધો દિવસ', 'ગોવિંદ 2 કલાક ઓવરટાઇમ', says=WHO)
    waits('govind 3 kalak OT', 'રમેશ 2 કલાક ઓવરટાઇમ', says='એટલે કોણ?')
    waits('ગોવિંદ વાળા હાજર', says='આખી ગેંગ, કે એકલા')
    tap('ગોવિંદ કડિયા હાજર છે', 'who', 'Govind (કડિયો)', ready=True, who=GOVIND, rec=[[1, 0]])
    tap('ગોવિંદ 2 કલાક ઓવરટાઇમ', 'who', 'Govind (કડિયો)', ready=True, who=GOVIND, rec=[[1, 2]])
    cards('ગોવિંદ હીરા બે બે કલાક ઓવરટાઇમ', dict(t='att', ask='who'), dict(t='att', who=HIRA, rec=[[1, 2]]))
    cards('ગોવિંદ હાજર 2 કલાક OT જીવણ અડધો દિવસ', dict(t='att', ask='who'), dict(t='att', who=JIVAN, rec=[[0.5, 0]]))
    cards('ગોવિંદ હાજર', dict(t='att', who=GOVIND, rec=[[1, 0]]))
    cards('ગોવિંદ ની ગેંગ હાજર', dict(t='att', who='lfGC'))
    # 2. a question, a wish, an order, hearsay
    # since 1.6.5 these are told as things still to come, with no card
    for x in ('કાળુ ને કહેજે 10 મજૂર લાવે', 'kalu ne 5000 aapva joie'):
        R = rd(x)
        chk(x + ' → still to come', not R['d'] and any('હજુ થયું નથી' in n for n in R['notes']), R)
    waits('કાળુ ને 5000 આપું કે 3000', 'ચા નો ખર્ચ 5000 થી વધારે છે', 'ગોવિંદ પાક્કું આવ્યો છે ને', 'જીવણ આવ્યો કે નહીં', 'હીરા ને 1000 આપું કે ના આપું', 'ડીઝલ 2000 નું થશે', 'હીરા આવ્યો હશે', says='આ થઈ ગયું છે? નોંધું?')
    waits('ડીઝલ આશરે 2000', says='“આશરે” કહ્યું: ₹2,000 જ નોંધું?')
    tap('હીરા આવ્યો હશે', 'lx', 'હા', ready=True, who=HIRA)
    # 3. who gave back to whom
    for line, t, a, who in (('કનુભાઈ એ 20000 પાછા આપ્યા', 'lrec', 20000, KANU), ('કનુભાઈ 15000 પાછા આપી ગયા', 'lrec', 15000, KANU), ('કનુભાઈ એ ઉછીના લીધેલા 30000 પાછા આપ્યા', 'lrec', 30000, KANU), ('કનુભાઈ ને 20000 પાછા આપ્યા', 'lrep', 20000, KANU),
                            ('દાદા પાસેથી લીધેલા 5 લાખ માંથી 2 લાખ પાછા આપ્યા', 'lrep', 200000, DADA), ('નરસિંહ દાદા ના લીધેલા 3 લાખ માંથી 1 લાખ ચૂકવ્યા', 'lrep', 100000, DADA), ('કનુભાઈ એ ઉછીના 20000 આપ્યા', 'lin', 20000, KANU), ('કનુભાઈ પાસેથી 20000 પાછા મળ્યા', 'lrec', 20000, KANU)):
        cards(line, dict(t=t, a=a, who=who))
    waits('કનુભાઈ 15000 પાછા આપ્યા', says='કોણે કોને પાછા આપ્યા?')
    # 4. a number that is not rupees
    waits('બનાસ માંથી રેતી આવી ચલણ નંબર 812 ગાડી 4410', 'અંબુજા 100 થેલી ગાડી 4521', says='ગાડીનો નંબર છે કે રકમ?')
    tap('અંબુજા 100 થેલી ગાડી 4521', 'lx', 'ગાડી નંબર', ready=True, a=0, q=100)
    waits('ચા 10 રૂપિયા વાળી 18 કપ', says='“18 કપ × ₹10”: કુલ ₹180 બરાબર છે?')
    tap('ચા 10 રૂપિયા વાળી 18 કપ', 'lnum', 'હા', ready=True, a=180, n='ચા 18 × ₹10')
    cards('ઈંટ ની એક ગાડી આવી ઉમિયા 4000 ઈંટ', dict(t='bill', a=0, who=UMIYA, it='brk', q=4000))
    cards('ઈંટ ની 2 ગાડી ઉમિયા 8000 ઈંટ', dict(t='bill', a=0, who=UMIYA, it='brk', q=8000))
    cards('300 bags cement received from ambuja rate 365', dict(t='bill', a=109500, who=AMB, q=300))
    waits('અંબુજા 1000 કે 100 થેલી આવી')
    # 5. a supplier called by his trade
    for line, who in (('સ્ટીલ વાળાને 2 લાખ આપી દીધા', 'Shree Steel'), ('રેતી વાળા ને પચાસ હજાર ગુગલ પે કર્યા', 'Banas'), ('ઈંટો વાળા ને વીસ હજાર રોકડા આપ્યા', 'Umiya'), ('હાર્ડવેર વાળાને 5000 ખાતે આપ્યા', 'Patel'), ('સિમેન્ટ વાળાને 40000 આપ્યા', 'Ambuja')):
        R = rd(line)
        d = R['d'][0] if len(R['d']) == 1 else {}
        a = next((a for a in d.get('ask', []) if a[0] == 'who'), None)
        chk(line + ': a payment, which party?', bool(a) and d['t'] == 'pay' and not d['ready'] and 'કઈ પાર્ટી?' in a[1] and who in a[2][0], R)
    tap('સ્ટીલ વાળાને 2 લાખ આપી દીધા', 'who', 'Shree Steel', ready=True, t='pay', a=200000, who=STEEL)
    tap('સ્ટીલ વાળાને 2 લાખ આપી દીધા', 'who', 'ખર્ચ છે', ready=True, t='exp', a=200000, c='mat')
    cards('ચા વાળાને 300 આપ્યા', dict(t='exp', a=300, c='food'))
    # 6. attendance beyond sense
    waits('કાળુ ના 800 મજૂર', 'ભીખા ના 90 કારીગર', says='આટલા બધા બરાબર છે?')
    waits('હીરા 24 કલાક ઓવરટાઇમ', 'જીવણ 15 કલાક ઓવરટાઇમ', says='કલાક ઓવરટાઇમ? બરાબર છે?')
    cards('કાળુ 45 મજૂર', dict(t='att', who=KALU))
    cards('હીરા 2 કલાક OT', dict(t='att', who=HIRA, rec=[[1, 2]]))
    # 7. two sizes, two loads
    WN = lambda x: ev("(x)=>MU.parse(x).drafts.map(d=>[d.t,d.wn||0,d.q||0,d.n])", x)
    for line, wn in (('8 mm 500 kg ane 10 mm 700 kg shree steel', 1200), ('શ્રી સ્ટીલ 10 એમએમ 400 કિલો 12 એમએમ 600 કિલો', 1000), ('સળિયા 12 એમએમ 1 ટન 16 એમએમ 2 ટન શ્રી સ્ટીલ', 3000)):
        r = WN(line)
        chk(line + ': both weights', len(r) == 1 and r[0][1] == wn and ' + ' in r[0][3], r)
    cards('મહેસાણા RMC 3 ગાડી આવી 7 7 ક્યુબ ની', dict(t='bill', a=0, it='rmc', q=21))
    # 8. one sum for two men together
    waits('રમીલા અને સવિતા ને ભેગા 1000 આપ્યા', 'રમીલા સવિતા બંને ને મળી ને 1500 આપ્યા', 'હીરા અને રમીલા ને કુલ 1000 ઉપાડ', says='જણને ભેગા')
    waits('હીરા જીવણ વચ્ચે 1000 આપ્યા')
    tap('રમીલા અને સવિતા ને ભેગા 1000 આપ્યા', 'lx', 'દરેકના ₹500', ready=True, a=500)
    cards('હીરા અને જીવણ ને 500 500 આપ્યા', dict(t='upad', a=500), dict(t='upad', a=500))
    # 9. a bill and a payment
    cards('પટેલ હાર્ડવેર બિલ 2300 અને પેમેન્ટ 5000', dict(t='bill', a=2300, who=PATEL), dict(t='pay', a=5000, who=PATEL))
    cards('અંબુજા બિલ 40000 પેમેન્ટ 25000', dict(t='bill', a=40000, who=AMB), dict(t='pay', a=25000, who=AMB))
    cards('અંબુજા નું બિલ 40000 આપ્યા 20000', dict(t='bill', a=40000, who=AMB), dict(t='pay', a=20000, who=AMB))
    cards('HP pump na bill na 24975 bharya', dict(t='pay', a=24975, who=HP))
    cards('પટેલ હાર્ડવેર ના બિલ ના 5400 ભર્યા', dict(t='pay', a=5400, who=PATEL))
    cards('અંબુજા ને 5000 નું ડિસ્કાઉન્ટ બાદ કરીને 45000 આપ્યા', dict(t='pay', a=45000, who=AMB))
    # 10. a site in no list
    waits('ખોરજ સાઈટ માં ડીઝલ 2000', 'ખોરજ માં ડીઝલ 1500', 'ખાવડા સાઈટ પર કાળુ ને 3000 આપ્યા', 'khoraj site chai 200', says='સાઈટ યાદીમાં નથી.')
    # 11. one amount for two heads
    waits('ચા નાસ્તો અને ડીઝલ ના 1500', 'ડીઝલ અને હાર્ડવેર ના 2600', 'diesel ane chai na 1250', says='એક જ રકમ છે. કયા ખર્ચમાં નોંધું?')
    tap('ડીઝલ અને હાર્ડવેર ના 2600', 'cat', 'હાર્ડવેર', ready=True, c='hw', a=2600)
    cards('નાસ્તો અને પાણી 400', dict(t='exp', a=400, c='food'))
    # 12. paid for goods
    for line in ('અંબુજા ને 20 થેલી ના પૈસા 7600 આપ્યા', 'અંબુજા ને 50 થેલી ના 19000 આપ્યા'):
        cards(line, dict(t='bill', who=AMB, ask='lx', says='આ માલનું બિલ પણ નવું નોંધવું છે?'), dict(t='pay', who=AMB))
    # 13. yesterday's
    for line in ('કાલ નું ડીઝલ 1300', 'કાલ ની હાજરી કાળુ ના 7 મજૂર', 'કાળુ ની ગેંગ પાંચ બાઈ દસ મજૂર કાલ ની હાજરી'):
        cards(line, dict(d='2026-12-21'))
    # 14. "everyone" beside a word not understood
    for line in ('compound wall badha hajar', 'compound wall na badha hajar hira adadho'):  # round 6: that gang, and no other
        cards(line, dict(t='att', who='lfGC'))
    waits('plaster vala badha hajar', 'ચણતર વાળા બધા હાજર', 'જીવણ ગેરહાજર ના ના હાજર છે')
    R = rd('આજે બધા હાજર')
    chk('everyone, plainly said: as before', len(R['d']) == 6 and all(d['ready'] for d in R['d']), R)
    # 15. the company gives
    waits('કંપની ના ખાતા માંથી 50000 રોકડા ઉપાડ્યા', says='ના ખાતામાંથી ₹50,000 નીકળ્યા?')
    waits('કંપની એ સુરેશ ને 25000 આપ્યા', says='કોના ખાતામાંથી?')
    d = ev("(x)=>{const d=MU.parse(x).drafts[0],o=((d.ask.find(a=>a.k==='lx')||{}).o||[])[0];if(!o)return[];MU.choose(d,'lx',o.v);const r=MU.toRec(d)[0];return [r.t,r.a,r.p,r.p2,r.m,r.m2]}", 'કંપની એ સુરેશ ને 25000 આપ્યા')
    chk('… and it goes from the company to him', d[:4] == ['xfer', 25000, CO, SUR], d)
    # 16. words of a deposit that are no deposit
    waits('ગેટકો એ EMD જપ્ત કરી 75000', 'EMD 50000 ડૂબી ગઈ', says='શું નોંધું?')
    waits('બેંક ગેરંટી નું કમિશન 7300', 'BG commission 11800 bank', says='ડિપોઝિટ નહીં, ખર્ચ છે?')
    tap('બેંક ગેરંટી નું કમિશન 7300', 'lx', 'હા, ખર્ચ', ready=True, t='exp', a=7300, who='')
    cards('EMD 75000 ભરી', dict(t='dep', a=75000))
    # 17. GST on top
    waits('શ્રી સ્ટીલ 2 લાખ પ્લસ GST નું બિલ', 'shree steel bill 100000 plus gst', 'RA 3 nu 1000000 plus gst aavyu', says='GST સાથે કુલ કેટલા?')
    cards('RA 3 1840000 plus gst 18% received', dict(t='inc', a=2171200))
    cards('RA 3 1500000 plus 18% gst received', dict(t='inc', a=1770000))
    # 18. rate work by the ton
    waits('રમેશ નું સળિયા કામ 2 ટન 4500 લેખે', 'રમેશ નું સળિયા કામ 3 ટન 4500 ના ભાવે', 'ramesh sariya binding 2 ton rate 4500', says='મજૂરીનું કામ (માપ બિલ) છે?')
    d = ev("(x)=>{const d=MU.parse(x).drafts[0],o=((d.ask.find(a=>a.k==='lx')||{}).o||[])[0];if(!o)return[];MU.choose(d,'lx',o.v);const r=MU.toRec(d)[0];return [r.t,r.a,r.g,r.q,r.qu,r.rt]}", 'રમેશ નું સળિયા કામ 2 ટન 4500 લેખે')
    chk('… and it is his measured work', d == ['mapa', 9000, 'lfGBB', 2, 'ton', 4500], d)
    # 19. a bill that was so much, and what came
    for line, a, gs in (('RA 3 નું બિલ 20 લાખ હતું આવ્યા 18 લાખ 60 હજાર', 1860000, 2000000), ('RA 3 નું બિલ 15 લાખ નું હતું 13 લાખ 80 હજાર આવ્યા', 1380000, 1500000), ('RA 3 20 લાખ નું બિલ મૂક્યું હતું 18 લાખ આવ્યા', 1800000, 2000000), ('GETCO ka RA-4 bill 850000 ka 833000 mila', 833000, 850000)):
        cards(line, dict(t='inc', a=a, gs=gs, who=GETCO))
    cards('ગેટકો RA 3 ગ્રોસ 30 લાખ TDS 60000 રિટેન્શન 1.5 લાખ નેટ 27 લાખ 90 હજાર', dict(t='inc', a=2790000, gs=3000000, dd={'tds': 60000, 'ret': 150000}))
    # 20. cash in his hand
    for line in ('સુરેશ પાસે 6000 રોકડા છે', 'સુરેશ પાસે 4500 વધ્યા છે', 'suresh pase 5000 cash chhe'):
        R = rd(line)
        chk(line + ': no entry, and it says why', not R['d'] and any('હાથમાં કેટલા છે' in n for n in R['notes']), R)
    # the rest
    waits('ડીઝલ નું 2000 ખોટું હતું 2500 છે', 'હીરા હાજર ના ના ગેરહાજર')
    cards('જય અંબે JCB 6 કલાક 1300 ભાવ', dict(t='bill', a=7800, who=JCB))
    waits('શ્રી સ્ટીલ નો ચેક બાઉન્સ થયો 85000', 'cheque bounce ambuja 40000', 'અંબુજા નું પેમેન્ટ ફેલ થયું 20000', says='આ પૈસા ગયા નથી')
    waits('મહેશ ને 5000 આપ્યા', 'મહેશ ને 700 ચેક', says='“મહેશ” એટલે કોણ?')
    cards('મહેસાણા RMC ને 5000 આપ્યા', dict(t='pay', a=5000, who='lfV5'))
    waits(says='અડધા દિવસ: કુલ હાજરી?')
    cards('કાળુ 6 મજૂર આખો દિવસ 2 મજૂર અડધો દિવસ', dict(t='att', who=KALU, rec=[[{'maj': 7}, 0]]))  # since 1.6.5: six whole days and two halves are seven
    waits('માટી પરીક્ષણ રિપોર્ટ 8000 ચેકથી', says='ટેસ્ટ / રિપોર્ટનો ખર્ચ')
    # left by round 4
    cards('GETCO 850000 આવ્યા રોયલ્ટી 5000 ભરી', dict(t='inc', a=850000), dict(t='exp', a=5000, ask='cat'))
    cards('GETCO RA-4 850000 RA-5 900000 મળ્યા', dict(t='inc', a=850000), dict(t='inc', a=900000))
    waits('GETCO નું બિલ 850000 મળ્યા 17000 કપાયા', says='₹17,000 શેમાં કપાયા?')
    tap('GETCO નું બિલ 850000 મળ્યા 17000 કપાયા', 'lx', 'TDS', ready=True, a=833000, gs=850000, dd={'tds': 17000})
    waits('કાળુ દોઢ', says='ગેંગની કુલ હાજરી 1.5')
    R = rd('30 ડિસેમ્બરે બધા હાજર')
    chk('a coming day: says so', not R['d'] and any('30 Dec 2026 હજી આવી નથી' in n for n in R['notes']), R)
    # plain lines stay plain
    for line in ('ડીઝલ 2000', 'કાળુ ને 5000 રોકડા આપ્યા', 'અંબુજા 200 થેલી 365 લેખે ચલણ 4521', 'કાળુ 5 મજૂર', 'સુરેશ ને 5000 સાઈટ ખર્ચ ના આપ્યા', 'રમેશ ને ખર્ચી 2000', 'GETCO RA 5 ના 12 લાખ આવ્યા TDS 24000 કપાયા', 'બેંક માંથી 50000 ઉપાડ્યા', 'મજૂરી 1200 છૂટક', 'કપચી 2 ટ્રીપ 18000 બનાસ ઉધાર'):
        R = rd(line)
        chk(line + ': one ready card', len(R['d']) == 1 and R['d'][0]['ready'], R)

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

    box('ગોવિંદ કડિયા હાજર છે', ['Govind (કડિયો)'], 'gov', dict(t='att', who=GOVIND, v=1))
    box('સ્ટીલ વાળાને 2 લાખ આપી દીધા', ['Shree Steel'], 'steel', dict(t='pay', a=200000, who=STEEL))
    box('ખોરજ સાઈટ માં ડીઝલ 2000', ['હા, TEST'], 'site', dict(t='exp', a=2000))
    box('અંબુજા 100 થેલી ગાડી 4521', ['ગાડી નંબર 4521'], 'veh', dict(t='bill', a=0, who=AMB))
    box('GETCO નું બિલ 850000 મળ્યા 17000 કપાયા', ['TDS'], 'cut', dict(t='inc', a=833000, gs=850000))
    box('કાળુ ને 5000 આપવા પડશે', ['હા'], 'wish', dict(t='upad', a=5000, who=KALU))
    chk('no script error', not errs, errs)
    b.close()
    srv.shutdown()


with sync_playwright() as p:
    main(p)
print('%d checks passed' % OK[0] + (', %d FAILED' % len(BAD) if BAD else ''))
sys.exit(1 if BAD else 0)
