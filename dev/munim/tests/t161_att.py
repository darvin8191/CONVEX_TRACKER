# t161_att.py <build folder> [folder for pictures] : audit 1.6.0 findings A1-6, A1-7, A1-13: "બધા હાજર" over marks that stand,
# a labourer counted by heads, and "… ના ખાતામાંથી" beside "રોકડા". Typed into the real box and saved by the real button.
import sys, os, json, time, datetime
sys.dont_write_bytecode = True
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
from playwright.sync_api import sync_playwright
import stub

DIST = os.path.abspath(sys.argv[1])
SHOTS = sys.argv[2] if len(sys.argv) > 2 else None
IST = datetime.timezone(datetime.timedelta(hours=5, minutes=30))
SEED = json.load(open(os.path.join(HERE, 'seed.json'), encoding='utf-8'))
S0 = 'mxo6yu9v9rqpbo'
SUR = 'mxo6yuwlmeepv5'
OK = [0]
BAD = []


def chk(name, cond, got=''):
    try:
        cond = cond() if callable(cond) else cond
    except Exception as e:
        cond, got = False, repr(e)[:150] + ' ' + json.dumps(got, ensure_ascii=False)[:300]
    if cond:
        OK[0] += 1
    else:
        BAD.append(name)
        print('FAIL', name, '|', json.dumps(got, ensure_ascii=False)[:700])


WORLD = r"""(S1) => {
  window.T = todayISO(); window.Y = addDays(T, -1);
  const put = (o) => putLocal(Object.assign({}, o), { silent: true });
  put({ id: 'aToli', t: 'lab', n: 'TEST Bhil Toli', k: 'G', s: S1, act: false, ph: '', rates: [{ f: '2000-01-01', r: 450 }], g: 'lfGC' });
  for (let i = 1; i < 8; i++) put({ id: 'aM' + i, t: 'lab', n: 'TEST Zz' + i, k: 'L', s: S1, act: false, ph: '', rates: [{ f: '2000-01-01', r: 450 }], g: 'lfGBB' });
  window.at = (l, v, o) => put(Object.assign({ id: l + '_' + T, t: 'att', l, s: S1, d: T, v, x: false }, o || {}));
  window.act = (id, on) => put(Object.assign({}, S.rec.get(id), { act: on }));
  window.clean = () => { closeAllSheets(); munimClear(null); for (const r of [...S.rec.values()]) if (r.t === 'att' && r.d === T) S.rec.delete(r.id); };
  window.snap = () => { const o = {}; for (const r of S.rec.values()) if (r.t !== 'mud') o[r.id] = JSON.stringify(r); return o; };
}"""
CARDS = r"""() => (MuS.res ? MuS.res.drafts : []).map((d, i) => ({ t: d.t, who: d.g || d.l || d.pt, p: d.p, m: d.m, a: d.a, ready: muReady(d), warn: d.warn, info: d.info, stop: d.stop || '',
  text: (topSheet().querySelector('[data-card="' + i + '"]') || {}).innerText || '', rows: d.t === 'att' && (d.g || d.l) ? MU.attRows(d).map((r) => [r.id || r.k, r.v === undefined ? r.n : r.v, r.ot]) : [] }))"""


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
    ev(WORLD, S0)

    def shot(k):
        if not SHOTS:
            return
        for w, h in ((360, 740), (390, 844)):
            pg.set_viewport_size({'width': w, 'height': h})
            pg.wait_for_timeout(150)
            ev("()=>{const c=topSheet().querySelector('[data-card]'); if(c) c.scrollIntoView({block:'start'})}")
            pg.wait_for_timeout(150)
            print('shot', k, w, 'wider than the screen:', ev("()=>{const b=topSheet().querySelector('.sh-b')||topSheet();return b.scrollWidth-b.clientWidth}"))
            pg.screenshot(path='%s/%s_%d.png' % (SHOTS, k, w))

    def say(line, pre='', pic=''):
        """The marks of `pre`, then the line typed; the cards as they stand."""
        ev("clean()")
        if pre:
            ev(pre)
        ev("sheetMunim()")
        pg.wait_for_selector('#mu-t')
        pg.fill('#mu-t', line)
        pg.wait_for_timeout(700)
        R = ev(CARDS)
        if pic:
            shot(pic)
        return R

    def save():
        """What the button writes: {id: record without the clock}, and the ids whose record did not exist."""
        ev("()=>{window.s0=snap()}")
        if ev("()=>{const b=topSheet()&&topSheet().querySelector('#mu-s');return !!b&&!b.disabled}"):
            pg.wait_for_timeout(750)
            pg.tap('#mu-s')
            pg.wait_for_timeout(400)
        W = ev("()=>{const z=snap();return Object.keys(z).filter(k=>z[k]!==s0[k]).map(k=>{const r=JSON.parse(z[k]);return {id:k.replace('_'+T,''),t:r.t,v:r.v,c:r.c,oh:r.oh||0,p:r.p,p2:r.p2,m:r.m,m2:r.m2,a:r.a}})}")
        ev("closeAllSheets()")
        return W

    vals = lambda W: {r['id']: (r['c'] if r.get('c') else r['v']) for r in W}
    info = lambda R: [x for d in R for x in d['info']]
    warn = lambda R: [x for d in R for x in d['warn']]
    MARKS = "at('lfS2',0);at('lfS3',0);at('lfS4',0);at('lfS5',.5,{oh:2});at('lfS6',1.5)"
    STAY5 = '5 ની હાજરી ભરેલી છે, એમ જ રહેશે'

    # ---------- A1-6: the whole gang
    for line, pic in (('મનુભાઈની ગેંગ બધા હાજર', 'c14'), ('મનુભાઈની ગેંગ હાજર', '')):
        R = say(line, MARKS, pic)
        chk(line + ': one line on the card, no change named', lambda: len(R) == 1 and R[0]['ready'] and info(R).count(STAY5) == 1 and not warn(R), R)
        chk(line + ': the card shows the marks that stand', lambda: dict((x[0], x[1]) for x in R[0]['rows']) == {'lfS1': 1, 'lfS2': 0, 'lfS3': 0, 'lfS4': 0, 'lfS5': .5, 'lfS6': 1.5}, R)
        W = save()
        chk(line + ': only the man without a mark is written', vals(W) == {'lfS1': 1}, W)
    # the app's own button on the same marks writes the same
    ev("clean()"); ev(MARKS)
    app = ev("()=>{UI.date=T;const a=snap();allPresent('lfGS');const z=snap();return Object.keys(z).filter(k=>z[k]!==a[k]).map(k=>[k.replace('_'+T,''),JSON.parse(z[k]).v])}")
    chk('as the app\'s own button', app == [['lfS1', 1]], app)
    # nothing left to fill
    R = say('મનુભાઈની ગેંગ બધા હાજર', MARKS + ";at('lfS1',1)", 'full')
    chk('all marked: said, nothing to save', lambda: len(R) == 1 and not R[0]['ready'] and R[0]['stop'] == '6 ની હાજરી ભરેલી છે, એમ જ રહેશે', R)
    W = save()
    chk('all marked: nothing written', W == [], W)
    # a mark taken out is no mark, and its old overtime does not come back
    R = say('મનુભાઈની ગેંગ બધા હાજર', "at('lfS2',0,{x:true,oh:3});at('lfS3',0)")
    W = save()
    chk('a mark taken out is filled anew, without its overtime', lambda: vals(W) == dict((k, 1) for k in ('lfS1', 'lfS2', 'lfS4', 'lfS5', 'lfS6')) and not any(r['oh'] for r in W) and '1 ની હાજરી ભરેલી છે, એમ જ રહેશે' in info(R), [R, W])
    R = say('મનુભાઈની ગેંગ બધા હાજર')
    W = save()
    chk('no marks yet: all six, no such line', lambda: vals(W) == dict(('lfS%d' % i, 1) for i in range(1, 7)) and not any('એમ જ' in x for x in info(R)), [R, W])

    # ---------- a man he names is written as he says
    R = say('જીવણ અડધો, બાકી બધા હાજર', "at('lfW2',1);at('lfW3',0);at('lfW4',0)")
    gc = [d for d in R if d['who'] == 'lfGC']
    chk('જીવણ અડધો, બાકી બધા: his change is named, the others stay', lambda: len(gc) == 1 and gc[0]['warn'] == ['TEST Jivan (કડિયો): આ દિવસે 1 ભરેલી છે, હવે 0.5 થશે'] and '2 ની હાજરી ભરેલી છે, એમ જ રહેશે' in gc[0]['info'], R)
    W = save()
    w = vals(W)
    chk('જીવણ અડધો, બાકી બધા: written so', w.get('lfW2') == .5 and 'lfW3' not in w and 'lfW4' not in w and w.get('lfW1') == 1 and w.get('lfW5') == 1, W)
    R = say('જીવણ સિવાય ગોવિંદની ગેંગ બધા હાજર', "at('lfW2',1);at('lfW3',.5)")
    W = save()
    chk('જીવણ સિવાય: he is absent, a half that stands stays', lambda: vals(W) == {'lfW2': 0, 'lfW1': 1, 'lfW4': 1, 'lfW5': 1} and len(warn(R)) == 1 and 'TEST Jivan' in warn(R)[0], [R, W])
    R = say('હીરા હાજર', "at('lfW3',0)")
    W = save()
    chk('હીરા હાજર over his absence', lambda: warn(R) == ['TEST Hira (કડિયો): આ દિવસે 0 ભરેલી છે, હવે 1 થશે'] and vals(W) == {'lfW3': 1}, [R, W])
    for line, v in (('હીરા હાજર. ગોવિંદની ગેંગ બધા હાજર', 1), ('હીરા દોઢ હાજરી, ગોવિંદની ગેંગ બધા હાજર', 1.5)):
        R = say(line, "at('lfW3',0);at('lfW4',0)")
        W = save()
        chk(line, lambda: vals(W) == {'lfW3': v, 'lfW1': 1, 'lfW2': 1, 'lfW5': 1}, [R, W])
    # every change named: five, and more than six
    R = say('મનુભાઈની ગેંગ ગેરહાજર', "for(let i=1;i<6;i++)at('lfS'+i,1)")
    chk('five changes: five lines', lambda: len(warn(R)) == 5 and all('1 ભરેલી છે, હવે 0 થશે' in x for x in warn(R)), R)
    ev("for(let i=1;i<8;i++)act('aM'+i,true)")
    R = say('રમેશની સળિયાની ગેંગ ગેરહાજર', "for(const i of ['lfB1','lfB2','lfB3','lfB4','aM1','aM2','aM3','aM4','aM5'])at(i,1)", 'nine')
    chk('nine changes: six lines and the count of the rest', lambda: len(warn(R)) == 7 and warn(R)[6] == 'અને બીજા 3 ની ભરેલી હાજરી બદલાશે', R)
    ev("for(let i=1;i<8;i++)act('aM'+i,false)")
    # tapped on the card: his own hand
    R = say('મનુભાઈની ગેંગ બધા હાજર', MARKS)
    ev("()=>{MU.setAttHand(MuS.res.drafts[0],'men','lfS2',1);munimShow(topSheet())}")
    R = ev(CARDS)
    chk('a man tapped on the card changes, and is named', lambda: warn(R) == ['TEST Jaga: આ દિવસે 0 ભરેલી છે, હવે 1 થશે'] and '4 ની હાજરી ભરેલી છે, એમ જ રહેશે' in info(R), R)
    W = save()
    chk('… and only he and the unmarked are written', vals(W) == {'lfS1': 1, 'lfS2': 1}, W)
    # overtime said for all of them
    R = say('મનુભાઈની ગેંગ બધા હાજર 2 કલાક ઓવરટાઇમ', "at('lfS2',0);at('lfS3',.5)")
    W = save()
    chk('overtime for all: the absent man stays absent, the half stays a half and is named', lambda: 'lfS2' not in vals(W) and vals(W).get('lfS3', .5) == .5 and vals(W)['lfS1'] == 1 and all('TEST Bhuro' in x for x in warn(R)), [R, W])

    # ---------- a gang counted by heads: as the app, a day that is filled stays
    R = say('કાળુની ગેંગ બધા હાજર', "putLocal({id:'lfGK_'+T,t:'att',g:'lfGK',s:UI.site,d:T,c:{maj:3}},{silent:true})")
    chk('counted gang, filled today: said', lambda: R[0]['stop'] == '3 ની હાજરી ભરેલી છે, એમ જ રહેશે', R)
    W = save()
    chk('counted gang, filled today: nothing written', W == [], W)
    R = say('કાળુની ગેંગ બધા હાજર', "putLocal({id:'lfGK_'+Y,t:'att',g:'lfGK',s:UI.site,d:Y,c:{maj:4}},{silent:true})")
    W = save()
    chk('counted gang, not filled: the last count', lambda: len(W) == 1 and W[0]['c'] == {'maj': 4} and 'છેલ્લી હાજરી જેટલા ગણ્યા છે' in info(R), [R, W])
    R = say('કાળુની ગેંગ 5 મજૂર', "putLocal({id:'lfGK_'+T,t:'att',g:'lfGK',s:UI.site,d:T,c:{maj:3}},{silent:true})")
    W = save()
    chk('counted gang, a number said: written over, and named', lambda: W[0]['c']['maj'] == 5 and len(warn(R)) == 1 and 'હવે 5 થશે' in warn(R)[0], [R, W])

    # ---------- men without a gang, in "બધા હાજર"
    LOOSE = "for(const l of ['lfLC','lfLH'])putLocal({id:l+'_'+Y,t:'att',l,s:UI.site,d:Y,v:1},{silent:true});"
    R = say('બધા હાજર', LOOSE + "at('lfLC',0)")
    lc = [d for d in R if d['who'] == 'lfLC']
    W = save()
    chk('બધા હાજર: a man without a gang who is marked stays, the other is filled', lambda: len(lc) == 1 and not lc[0]['ready'] and 'lfLC' not in vals(W) and vals(W)['lfLH'] == 1, [lc, W])

    # ---------- A1-7: ટોળી
    ev("act('aToli',true)")
    TOLI = "putLocal({id:'aToli_'+Y,t:'att',l:'aToli',s:UI.site,d:Y,v:0},{silent:true});putLocal({id:'aToli_'+addDays(T,-2),t:'att',l:'aToli',s:UI.site,d:addDays(T,-2),v:6},{silent:true});"
    R = say('ગોવિંદની ગેંગ બધા હાજર', TOLI, 'toli')
    chk('ટોળી: the last count that is not 0 stands on the card', lambda: 'ટોળી 6 (TEST Bhil Toli): છેલ્લી હાજરી જેટલા' in info(R) and '11 હાજર' in R[0]['text'], R)
    W = save()
    chk('ટોળી: 6 is written', lambda: vals(W)['aToli'] == 6 and len(W) == 6, W)
    ev("clean()")
    app = ev("()=>{UI.date=T;allPresent('lfGC');return S.rec.get('aToli_'+T).v}")
    chk('ટોળી: as the app\'s own button', app == 6, app)
    R = say('ગોવિંદની ગેંગ બધા હાજર', "at('aToli',4)")
    W = save()
    chk('ટોળી marked today: stays', lambda: 'aToli' not in vals(W) and len(W) == 5 and not any('ટોળી' in x for x in info(R)), [R, W])
    ev("()=>{for(const r of [...S.rec.values()])if(r.l==='aToli'&&r.t==='att')S.rec.delete(r.id)}")
    R = say('ગોવિંદની ગેંગ બધા હાજર')
    chk('ટોળી with no count in the last days: 1, and said so', lambda: 'ટોળી 1 (TEST Bhil Toli): છેલ્લી સંખ્યા મળી નથી, જોઈ લો' in info(R), R)
    ev("act('aToli',false)")

    # ---------- A1-13: the way of paying
    def pay(line, p, m, t='exp'):
        R = say(line)
        chk(line, lambda: len(R) == 1 and R[0]['ready'] and (R[0]['t'], R[0]['p'], R[0]['m']) == (t, p, m), R)
        return R

    pay('સુરેશના ખાતામાંથી ડીઝલ 2000 રોકડા', SUR, 'cash')
    W = save()
    chk('stored as cash', lambda: [(r['p'], r['m']) for r in W] == [(SUR, 'cash')], W)
    pay('સુરેશ ના ખાતામાંથી ડીઝલ 2000 રોકડા', SUR, 'cash')
    pay('સુરેશના ખાતામાંથી રોકડા 2000 ડીઝલ', SUR, 'cash')
    pay('સુરેશના ખાતામાંથી ડીઝલ 2000 cash', SUR, 'cash')
    pay('સુરેશના ખાતામાંથી ડીઝલ 2000', SUR, 'cash')
    pay('ડીઝલ 2000 સુરેશના ખાતામાંથી', SUR, 'cash')
    pay('સુરેશના ખાતામાંથી ડીઝલ 2000 UPI', SUR, 'upi')
    pay('સુરેશના ખાતામાંથી ડીઝલ 2000 બેંકથી', SUR, 'bank')
    pay('સુરેશના ખાતામાંથી અંબુજાને 5000 ચૂકવ્યા', SUR, 'cash', 'pay')
    for line, p, m in (('સુરેશના ખાતામાંથી ડીઝલ 2000 અને ચા 150 રોકડા', SUR, 'cash'), ('સુરેશના ખાતામાંથી સિમેન્ટ 50 થેલી 20000 અંબુજા ને આપ્યા', SUR, 'cash')):
        R = say(line)
        chk(line, lambda: len(R) == 2 and all(d['p'] == p and d['m'] == m for d in R), R)
    R = say('Darvin ના ખાતામાંથી ડીઝલ 2000, ચા 150 બંને રોકડા')
    chk('બંને રોકડા: both in cash', lambda: [d['m'] for d in R] == ['cash', 'cash'], R)
    # the owner's own stay as they were
    pay('Darvin ના ખાતામાંથી ડીઝલ 2000', 'darvin', 'bank')
    pay('Darvin ના ખાતામાંથી ડીઝલ 2000 રોકડા', 'darvin', 'cash')
    pay('ખાતામાંથી ડીઝલ 2000', 'darvin', 'bank')
    pay('બેંક ખાતામાંથી ડીઝલ 2000', 'darvin', 'bank')
    for line in ('ખાતામાંથી 10000 રોકડા ઉપાડ્યા', 'બેંકમાંથી 10000 રોકડા ઉપાડ્યા', 'ખાતામાંથી 10000 રોકડા લીધા'):
        pay(line, 'darvin', 'bank', 'xfer')
    pay('ખાતામાંથી સુરેશને 5000 આપ્યા', 'darvin', 'bank', 'xfer')

    chk('no script error', not errs, errs)
    b.close()


with sync_playwright() as p:
    main(p)
print('%d checks passed' % OK[0] + (', %d failed' % len(BAD) if BAD else ''))
sys.exit(1 if BAD else 0)
