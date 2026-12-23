# t161_lnb.py <build folder> [screenshot folder] : audit 1.6.0 findings A2-2, 5..13, 15 and what the guide writer found:
# how a typed or spoken line becomes an entry card. Lines go through MU.parse; some are typed into the real box and saved.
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
        print('FAIL', name, '|', json.dumps(got, ensure_ascii=False)[:420])


READ = r"""(x) => { const R = MU.parse(x); return { d: R.drafts.map(d => ({ t: d.t, a: d.a, c: d.c, s: d.s, m: d.m, who: d.g || d.l || d.pt || '', it: d.it, q: d.q, wn: d.wn, n: d.n || '', info: d.info,
  ready: !d.stop && !d.ask.some(a => !a.soft) && !(d.need || []).length, ask: d.ask.filter(a => !a.soft).map(a => [a.k, a.q, a.o.map(o => o.v)]), need: d.need,
  rec: d.t === 'att' && (d.g || d.l) ? MU.toRec(JSON.parse(JSON.stringify(d))).map(r => [r.l || r.g, r.c || r.v]) : [] })), notes: R.notes.map(n => n.why), ans: R.answers.length, miss: R.miss.length }; }"""
WORLD2 = r"""(S0) => { const put = (o) => putLocal(Object.assign({ u: Date.now(), by: 'owner', w: 'owner' }, o), { silent: true });
  put({ id: 'w2site', t: 'site', n: 'TEST Khoraj 220kV', code: 'TKH', col: 1, cl: '', st: 'active' });
  const lab = (id, n, g) => put({ id, t: 'lab', n, k: 'L', s: S0, act: true, ph: '', rates: [{ f: '2000-01-01', r: 600 }], g });
  lab('xDineshT', 'Dinesh Thakor', 'lfGC'); lab('xHiraP', 'Hira Prajapati', 'lfGS'); lab('xRaju', 'Raju', 'lfGC'); lab('xSoma', 'Soma', 'lfGC');
  put({ id: 'pUT', t: 'party', n: 'Umiya Traders', k: 'vendor', ph: '' }); setSite(S0); }"""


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
    rdy = lambda R: [d for d in R['d'] if d['ready']]

    def att(line, want):  # {man or gang: value}, all of it ready
        R = rd(line)
        got = {}
        for d in R['d']:
            for k, v in d['rec']:
                got[k] = v
        chk(line, got == want and len(rdy(R)) == len(R['d']) > 0, R)

    def asks(line, k='who', n=None):  # nothing ready; the question is of this kind
        R = rd(line)
        chk(line + ' → asks', len(R['d']) >= 1 and not rdy(R) and all(k in [a[0] for a in d['ask']] for d in R['d']) and (n is None or len(R['d']) == n), R)
        return R

    def none(line, why=''):
        R = rd(line)
        chk(line + ' → no card', not R['d'] and (not why or any(why in x for x in R['notes'])), R)

    def cards(line, *want):  # each: dict of fields, all ready
        R = rd(line)
        chk(line, len(R['d']) == len(want) == len(rdy(R)) and all(all(d.get(k) == v for k, v in w.items()) for d, w in zip(R['d'], want)), R)
        return R

    # ---- A2-2 absent
    for l in ('હીરા નહીં આવ્યો', 'હીરા આવ્યો નહિ', 'હીરા હાજર નહીં', 'આજે હીરા નહી આવ્યો'):
        att(l, {'lfW3': 0})
    att('હીરા અને જીવણ નહીં આવ્યા', {'lfW3': 0, 'lfW2': 0})
    att('હીરા હાજર જીવણ નહીં', {'lfW3': 1, 'lfW2': 0})
    att('મનુભાઈની ગેંગ નહીં આવી', {'lfS%d' % i: 0 for i in range(1, 7)})
    att('હીરા નથી આવ્યો', {'lfW3': 0})
    att('હીરા આખો દિવસ નહીં, અડધો દિવસ', {'lfW3': 0.5})
    R = rd('કાળુના 3 મજૂર નથી આવ્યા')
    chk('3 મજૂર નથી આવ્યા: how many came is asked', R['d'] and not rdy(R) and 'men' in R['d'][0]['need'], R)
    none('સિમેન્ટ નહીં આવી')

    # ---- A2-5 taught words
    teach = lambda line, v: ev("([x,v])=>{const d=MU.parse(x).drafts.find(d=>d.ask.some(a=>a.k==='who')); if(!d) return null; MU.choose(d,'who',v); return S.meta.mua||{};}", [line, v])
    forget = lambda m=None: ev("(m)=>{S.meta.mua=m||{};}", m)
    forget()
    chk('દિનેશભાઈ ઠાકોર teaches nothing', teach('દિનેશભાઈ ઠાકોરને 2000 ઉપાડ', 'l|lfB2') == {}, ev('S.meta.mua'))
    forget({'takor': 'lfB2'})  # learned by 1.6.0
    asks('ગોવિંદભાઈ ઠાકોરને 2000 આપ્યા', n=1)
    asks('અર્જુનભાઈ ઠાકોર હાજર', n=1)
    asks('વિજય ઠાકોરને 500 આપ્યા', n=1)
    # (the man is of a gang paid through its head: the card finds him by the taught word and then asks whether the advance goes on the gang's account)
    one = lambda line, who: (lambda R: (chk(line, len(R['d']) == 1 and R['d'][0]['t'] == 'upad' and R['d'][0]['who'] == who and R['d'][0]['a'] == 500 and [a[0] for a in R['d'][0]['ask']] == ['glp'], R), R)[1])(rd(line))
    R = one('ઠાકોરને 500 ઉપાડ', 'lfB2')
    chk('the card says the word was taught', any('“ઠાકોર” = TEST Dinesh: શીખેલું' == x for d in R['d'] for x in d['info']), R)
    forget()
    m = teach('મનુને 500 ઉપાડ', 'l|lfS1')
    chk('મનુ is learned', m == {'manu': 'lfS1'}, m)
    one('મનુને 500 ઉપાડ', 'lfS1')
    cards('મનુભાઈને 20000 આપ્યા', dict(who='lfGS'))
    forget({'ambika': 'lfV1', 'ganes': 'lfV2'})
    cards('અંબિકાને 7000 આપ્યા', dict(t='pay', who='lfV1'))
    asks('અંબિકા સ્ટીલને 7000 આપ્યા', n=1)
    asks('અંબિકા હાર્ડવેરનું બિલ 7000', n=1)
    asks('અંબિકા ટ્રેડર્સનું બિલ 7000', n=1)
    asks('ગણેશ મંડપને 3000 આપ્યા', n=1)
    forget({'laka': 'lfLC'})
    att('લાખો હાજર', {'lfS4': 1})
    forget()

    # ---- A2-9 in no list
    for l in ('જય અંબે સ્ટીલને 7000 આપ્યા', 'જય અંબે હાર્ડવેરને 7000 આપ્યા', 'ઉમિયા સ્ટીલને 7000 આપ્યા', 'પટેલ બ્રિક્સને 7000 આપ્યા', 'જય ભવાની JCB ને 7000 આપ્યા', 'ઉમિયા JCB ને 7000 આપ્યા', 'સુરેશ પટેલને 5000 આપ્યા', 'રમેશ પટેલને 2000 આપ્યા', 'કાળુભાઈ પટેલને 2000 ઉપાડ'):
        asks(l, n=1)
    for l in ('દિનેશ પટેલ હાજર', 'કિશન ઠાકોર ગેરહાજર', 'હીરાભાઈ પટેલ હાજર'):
        asks(l, n=1)
    cards('જય અંબેને 7000 આપ્યા', dict(who='lfV7'))
    cards('સુરેશે પટેલને 5000 આપ્યા', dict(who='lfV6'))
    # a name that only sounds like one
    R = asks('બકાભાઈને 700 આપ્યા', n=1)
    chk('ભીખાભાઈ is among the answers', any('g|lfGB' in a[2] for a in R['d'][0]['ask']), R)
    asks('મગનભાઈને 700 આપ્યા', n=1)
    asks('બકાભાઈ હાજર', n=1)
    cards('ભીખાભાઈને 700 આપ્યા', dict(t='upad', who='lfGB'))
    cards('ચોકીદારને 1000 ઉપાડ', dict(who='lfLC'))

    # ---- A2-10 not yet given
    for l in ('કાળુને 5000 આપી દેજો', 'કાળુને 5000 આપી દો', 'કાળુને 5000 આપી દઉં', 'અંબુજાને 5000 આપી દઈશ', 'અંબુજાને 5000 આપી શકાય', 'અંબુજાને 5000 ચૂકવી દેજો', 'should I pay 5000 to Kalu', 'did I pay 5000 to Kalu', 'कालू 5000 मांग रहा है'):
        none(l)
    cards('અંબુજાને 5000 આપી દીધા', dict(t='pay', a=5000, who='lfV1'))

    # ---- A2-8 how all of it was paid
    cards('અંબુજાને 5000 બનાસને 3000 બંને રોકડા', dict(a=5000, m='cash'), dict(a=3000, m='cash'))
    cards('કાળુને 5000 ભીખાને 3000 બંને UPI', dict(m='upi'), dict(m='upi'))
    cards('ડીઝલ 2000 ચા 150 બધું UPI', dict(m='upi'), dict(m='upi'))
    R = cards('અંબુજાને 5000 બનાસને 3000 રોકડા', dict(m='bank'), dict(m='cash'))
    chk('a guessed way of paying is told', any('Bank ગણ્યું' in x for x in R['d'][0]['info']) and not any('ગણ્યું' in x for x in R['d'][1]['info']), R)
    # half and half
    cards('ડીઝલ 2000 અડધા રોકડા અડધા UPI', dict(t='exp', a=1000, c='dsl', m='cash'), dict(t='exp', a=1000, c='dsl', m='upi'))
    cards('કાળુને 5000 અડધા રોકડા અને અડધા બેંક', dict(t='upad', a=2500, m='cash'), dict(t='upad', a=2500, m='bank'))
    asks('ડીઝલ 2000 અડધા રોકડા', 'how', 1)
    ev("()=>{const d=MU.parse('ડીઝલ 2000 અડધા રોકડા').drafts[0]; MU.choose(d,'how','upi'); window._h=[d.m,d.ask.length]}")
    chk('answered: all by UPI', ev('window._h') == ['upi', 0], ev('window._h'))

    # ---- A2-11 a tender's size
    for l in ('45 લાખનું ટેન્ડર છે', 'ટેન્ડર 45 લાખનું ભર્યું', 'નવું ટેન્ડર 85 લાખનું આવ્યું'):
        asks(l, 'small', 1)
    cards('ટેન્ડર ફી 45 લાખના ટેન્ડરની 5900', dict(t='exp', a=5900))
    cards('ટેન્ડર ફી 5900', dict(t='exp', a=5900))

    # ---- A2-12 steel after its weight
    for l in ('શ્રી સ્ટીલ 2 ટન સળિયા 116000', 'શ્રી સ્ટીલમાંથી 2 ટન સળિયા આવ્યા બિલ 116000', 'શ્રી સ્ટીલ સળિયા 2 ટન 116000'):
        cards(l, dict(t='bill', a=116000, who='lfV2', it='stl', wn=2000))
    cards('બનાસ સેન્ડ દોઢ બ્રાસ રેતી 4500', dict(t='bill', a=4500, who='lfV3', it='snd', q=1.5))

    # ---- A2-13 half a day of a counted gang
    R = asks('કાળુના 9 મજૂર અડધો દિવસ', 'hcnt', 1)
    chk('4.5 or 9', 'અડધો દિવસ: 4.5 હાજરી ગણું કે 9?' == (R['d'][0]['ask'] or [['', '']])[0][1], R)
    half = "([x,v])=>{const d=MU.parse(x).drafts[0]; MU.choose(d,'hcnt',v); return [d.ask.length, MU.toRec(d)[0].c.maj];}"
    chk('4.5 is counted', ev(half, ['કાળુના 9 મજૂર અડધો દિવસ', 'h']) == [0, 4.5], ev(half, ['કાળુના 9 મજૂર અડધો દિવસ', 'h']))
    chk('9 is counted', ev(half, ['કાળુના 9 મજૂર અડધો દિવસ', 'f']) == [0, 9])
    asks('ભીખાના 6 મજૂર બપોર સુધી', 'hcnt', 1)
    att('હીરા અડધો દિવસ', {'lfW3': 0.5})

    # ---- A2-15 money to N men
    def paid(line, a, who):
        R = rd(line)
        chk(line, [(d['t'], d['a'], d['who']) for d in rdy(R)] == [('upad', a, who)] and len(R['d']) == 2 and [d['ask'][0][0] for d in R['d'] if d['t'] == 'att'] == ['small'], R)
    paid('કાળુના 10 મજૂરને 5000 આપ્યા', 5000, 'lfGK')
    paid('ભીખાના 6 મજૂરને 540 લેખે ચૂકવ્યા', 3240, 'lfGB')
    R = rd('કાળુ 12, ભીખાને 5000 ઉપાડ')
    chk('a bare number beside money is asked', [d['t'] for d in rdy(R)] == ['upad'], R)
    R = rd('કાળુના 9 મજૂર હાજર 5000 આપ્યા')
    chk('મજૂર હાજર and money: both ready', len(rdy(R)) == 2, R)

    # ---- cash counted; goods beside a party
    for l in ('રોકડ ગણી 40000', 'રોકડ ગણતરી 29200'):
        none(l, 'રોકડ ગણતરી entry નથી: ખર્ચ tab માં “રોકડ ગણી” થી નોંધાય')
    R = asks('ખીલી 350 Patel Hardware', 'type', 1)
    chk('an expense or a bill, no payment', R['d'] and R['d'][0]['t'] == 'bill' and R['d'][0]['ask'][0][2] == ['exp', 'bill'], R)
    e = ev("()=>{const d=MU.parse('ખીલી 350 Patel Hardware').drafts[0]; MU.choose(d,'type','exp'); const r=MU.toRec(d)[0]; return [r.t,r.a,r.c,r.pt||'',r.n];}")
    chk('chosen as an expense, his name in the note', e[:4] == ['exp', 350, 'hw', ''] and 'Patel Hardware' in e[4], e)
    ev("()=>putLocal({u:Date.now(),by:'owner',w:'owner',id:'pJC',t:'party',n:'Jay Cement Depot',k:'vendor',ph:''},{silent:true})")
    for l in ('સિમેન્ટ 50 થેલી આવી Jay Cement', 'સિમેન્ટ 200 થેલી Jay Cement'):
        cards(l, dict(t='bill', who='pJC', it='cem'))
    cards('સિમેન્ટ 50 થેલી આવી Ambuja Cement', dict(who='lfV1'))

    # ---- the rest of that gang
    want = {'lfW1': 1, 'lfW2': 0.5, 'lfW3': 1, 'lfW4': 1, 'lfW5': 1}
    att('ગોવિંદભાઈની ગેંગમાં Jivan અડધો, બાકી બધા હાજર', want)
    att('ગોવિંદભાઈની ગેંગમાં Jivan અડધો બાકી બધા હાજર', want)
    chk('one card', len(rd('ગોવિંદભાઈની ગેંગમાં Jivan અડધો, બાકી બધા હાજર')['d']) == 1)

    R = rd('ગોવિંદની ગેંગ હાજર, બાકીના બધા હાજર')
    chk('after a whole gang the rest are the others', len(R['d']) > 3, R)
    att('સેન્ટિંગની ગેંગમાં કિશન અડધો, બાકી બધા હાજર', {'lfS%d' % i: 0.5 if i == 5 else 1 for i in range(1, 7)})
    R = cards('કાળુભાઈનું માપ બિલ 1200 sqft 12 ના ભાવે', dict(t='mapa', who='lfGK', a=14400, q=1200))

    # ---- typed into the real box and saved
    def box(line, tap=None, shot=None):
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
        if tap:
            z = pg.locator('#mu-r button', has_text=tap)
            if z.count():
                z.first.click()
                pg.wait_for_timeout(400)
        over = ev("()=>document.documentElement.scrollWidth-innerWidth")
        if not pg.is_disabled('#mu-s') and 'Save' in pg.inner_text('#mu-s'):
            pg.click('#mu-s')
            pg.wait_for_timeout(500)
        rs = ev("()=>{const o=[...S.rec.values()].filter(r=>r.t!=='mud'&&window._b.get(r.id)!==r.u).map(r=>({t:r.t,a:r.a,m:r.m,who:r.pt||r.g||r.l||'',v:r.v,maj:(r.c||{}).maj,s:r.s,n:r.n})); for(const r of [...S.rec.values()]) if(r.t!=='mud'&&!window._b.has(r.id)) S.rec.delete(r.id); return o;}")
        chk(line + ': nothing wider than the screen', over <= 0, over)
        return rs
    r = box('હીરા નહીં આવ્યો', shot='absent')
    chk('stored: absent', [(x['who'], x['v']) for x in r] == [('lfW3', 0)], r)
    r = box('અંબુજાને 5000 બનાસને 3000 બંને રોકડા')
    chk('stored: both in cash', [(x['who'], x['m']) for x in r] == [('lfV1', 'cash'), ('lfV3', 'cash')], r)
    r = box('કાળુના 9 મજૂર અડધો દિવસ', '4.5', shot='half')
    chk('stored: 4.5', [(x['who'], x['maj']) for x in r] == [('lfGK', 4.5)], r)
    r = box('કાળુના 10 મજૂરને 5000 આપ્યા', 'ના, ફક્ત પૈસા', shot='menpaid')
    chk('stored: only the money', [(x['t'], x['a']) for x in r] == [('upad', 5000)], r)
    r = box('45 લાખનું ટેન્ડર છે', 'entry નહીં', shot='tender')
    chk('stored: nothing', r == [], r)
    r = box('શ્રી સ્ટીલ 2 ટન સળિયા 116000')
    chk('stored: the load with its amount', [(x['t'], x['a'], x['who']) for x in r] == [('bill', 116000, 'lfV2')], r)
    r = box('જય અંબે સ્ટીલને 7000 આપ્યા', shot='strange')
    chk('stored: nothing before he says who', r == [], r)
    r = box('ડીઝલ 2000 અડધા રોકડા અડધા UPI', shot='halves')
    chk('stored: a half each way', sorted((x['a'], x['m']) for x in r) == [(1000, 'cash'), (1000, 'upi')], r)
    r = box('રોકડ ગણી 40000', shot='count')
    chk('stored: a count is no entry', r == [], r)
    r = box('કાળુભાઈનું માપ બિલ 1200 sqft 12 ના ભાવે', shot='mapa')
    chk('stored: the measured bill', [(x['t'], x['a'], x['who']) for x in r] == [('mapa', 14400, 'lfGK')], r)
    forget({'takor': 'lfB2'})
    r = box('ઠાકોરને 500 ઉપાડ', tap='હા', shot='taught')  # 'હા': on the gang's account, as the app's form has it
    forget()
    chk('stored: the taught word', [(x['who'], x['a']) for x in r] == [(ev("S.rec.get('lfB2').g"), 500)], r)

    # ---- two sites, two men of one name
    ev("closeAllSheets()")
    ev(WORLD2, S0)
    for l in ('દિનેશ હાજર', 'દિનેશ ગેરહાજર', 'દિનેશ અડધો દિવસ', 'દિનેશ 2 કલાક ઓવરટાઇમ', 'હીરા હાજર'):
        asks(l, n=1)
    att('દિનેશ ઠાકોર હાજર', {'xDineshT': 1})
    asks('રાજુ ઠાકોર હાજર', n=1)
    asks('સોમાભાઈ પ્રજાપતિને 2000 આપ્યા', n=1)
    none('દિનેશ સિવાય બધા હાજર', 'આખા નામથી')
    K = 'w2site'
    R = cards('ખોરજમાં ડીઝલ 2000 અને ચા 150', dict(s=K), dict(s=K))
    chk('the site stands on the card in words', all('Site: TEST Khoraj 220kV' in d['info'] for d in R['d']), R)
    cards('ખોરજ ડીઝલ 2000, ચા 150, હાર્ડવેર 850', dict(s=K), dict(s=K), dict(s=K))
    cards('ડીઝલ 2000 ચા 150 ખોરજમાં', dict(s=K), dict(s=K))
    R = cards('ડીઝલ 2000 અને ખોરજમાં ચા 150', dict(s=S0), dict(s=K))
    chk('no site line for the site on the screen', R['d'] and not any('Site' in x for x in R['d'][0]['info']), R)
    cards('ખોરજમાં ડીઝલ 2000\nચા 150', dict(s=K), dict(s=S0))
    r = box('ખોરજમાં ડીઝલ 2000 અને ચા 150', shot='site')
    chk('stored: both at Khoraj', [(x['a'], x['s']) for x in r] == [(2000, K), (150, K)], r)
    r = box('દિનેશ હાજર', 'Dinesh Thakor', shot='twins')
    chk('stored: the one he tapped', [(x['who'], x['v']) for x in r] == [('xDineshT', 1)], r)
    chk('and nothing was taught by it', not ev("(S.meta.mua||{}).dines"), ev("S.meta.mua"))

    chk('no script error', not errs, errs)
    b.close()


with sync_playwright() as p:
    main(p)
print('%d checks passed' % OK[0] + (', %d failed' % len(BAD) if BAD else ''))
sys.exit(1 if BAD else 0)
