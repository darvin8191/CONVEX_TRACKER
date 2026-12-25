# t161_ln2.py <build folder> [screenshot folder] : the second round of reading a typed or spoken line (audit 1.6.0, A2): two bare
# figures for one thing, about-words, remarks that are no entry, two lines, ranges and years, attendance shapes, money to a client,
# a correction to another person, GST on top of a bill, a part paid of a bill. What is not certain asks; it is never ready to save.
# The clock stands at 22 Dec 2026. Five of the lines are typed into the real box, answered and saved.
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


CARD = r"""const card = (d) => ({ t: d.t, a: d.a, c: d.c, d: d.d, m: d.m, who: d.g || d.l || d.pt || '', it: d.it, q: d.q, qu: d.qu, n: d.n || '', warn: d.warn,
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

    # ---- 1. two bare figures
    A = 'કઈ રકમ સાચી?'
    asks('ડીઝલ 2000 500', 'lnum', '“2000 500”: ' + A, ['કુલ ₹2,500', 'ફક્ત ₹2,000', 'ફક્ત ₹500'], t='exp', c='dsl')
    tap('ડીઝલ 2000 500', 'lnum', 'કુલ', a=2500, c='dsl')
    tap('ડીઝલ 2000 500', 'lnum', '₹2,000', a=2000)
    tap('ડીઝલ 2000 500', 'lnum', 'ફક્ત ₹500', a=500)
    asks('ડીઝલ 3000 300', 'lnum', A, a=3300)
    asks('ચા 100 50', 'lnum', A, ['કુલ ₹150', 'ફક્ત ₹100', 'ફક્ત ₹50'], c='food')
    asks('જમવાનું 500 300', 'lnum', A, ['કુલ ₹800', 'ફક્ત ₹500', 'ફક્ત ₹300'])
    asks('ડીઝલ 20 00', 'lnum', A, ['₹2,000', 'ફક્ત ₹20'])
    asks('ડીઝલ 2 5 0 0', 'lnum', A, a=2500)
    asks('ડીઝલ 12, 500', 'lnum', '12,500 કે 12 અને 500?', a=12500)
    asks('ડીઝલ બે હજાર રૂપિયા પાંચસો', 'lnum', A, ['કુલ ₹2,500', 'ફક્ત ₹2,000', 'ફક્ત ₹500'])
    asks('અંબુજાને 100000 25000 આપ્યા', 'lnum', A, ['કુલ ₹1,25,000', 'ફક્ત ₹1,00,000', 'ફક્ત ₹25,000'], t='pay', who='lfV1')
    asks('કાળુને 5000 500 આપ્યા', 'lnum', A, t='upad', who='lfGK')
    asks('કાળુને 5000, 500 આપ્યા', 'lnum', A, t='upad', who='lfGK')
    asks('કાળુને 5000 5000 બે વાર આપ્યા', 'lnum', A, ['કુલ ₹10,000', 'ફક્ત ₹5,000'])
    asks('કાળુને 4 3 હજાર', 'lnum', A, ['₹3,000', '₹4,000'], t='upad')
    asks('અંબુજાનું બિલ 234 45600', 'lnum', A, ['₹45,600', 'ફક્ત ₹234', 'કુલ ₹45,834'], t='bill')
    R = rd('કાળુ અને ભીખાને 5000 3000')
    chk('two men, two figures: each is asked', [d['who'] for d in R['d']] == ['lfGK', 'lfGB'] and not any(d['ready'] for d in R['d']), R)
    cards('કાળુ અને ભીખાને 5000 5000 ઉપાડ', dict(who='lfGK', a=5000), dict(who='lfGB', a=5000))  # so much to each: as before
    cards('કાળુને 5000 3000 ડીઝલ', dict(t='upad', a=5000), dict(t='exp', a=3000, c='dsl'))
    cards('ડીઝલ 2000, ચા 500', dict(a=2000), dict(a=500))

    # ---- 2. number words
    cards('કાળુને અડધો લાખ', dict(t='upad', a=50000))
    cards('અડધો લાખ અંબુજાને આપ્યા', dict(t='pay', a=50000))
    asks('કાળુને બેક હજાર', 'lnum', '“બેક હજાર”: ચોક્કસ કેટલા રૂપિયા?', ['₹2,000'], a=0)
    asks('કાળુને ત્રણેક હજાર', 'lnum', 'ચોક્કસ કેટલા રૂપિયા?', ['₹3,000'], a=0)
    asks('કાળુને સાડા પાંચ', 'lnum', '“સાડા પાંચ”: ચોક્કસ કેટલા રૂપિયા?', ['₹5,500', '₹550'], t='upad')

    # ---- 3. a remark
    asks('ડીઝલ 92 નું થયું', 'lx', 'ખર્ચ નોંધવો છે?', ['હા, ₹92 નો ખર્ચ', 'ના, ખાલી ભાવની વાત છે'])
    asks('JCB 1200 કલાકના લે છે', 'lx', 'ખર્ચ નોંધવો છે?')
    asks('કાળુ રોજના 500 લે છે', 'lx', 'આ પૈસા આપ્યા એમ નોંધવું છે?')
    chk('ના: the card goes', ev(TAP, ['ડીઝલ 92 નું થયું', 0, 'lx', 'ના']) == {'drop': True})
    tap('ડીઝલ 92 નું થયું', 'lx', 'હા', a=92)
    R = rd('સિમેન્ટ 380 ની થઈ')
    chk('સિમેન્ટ 380 ની થઈ: nothing ready', not any(d['ready'] for d in R['d']), R)
    cards('ડીઝલ 2000 નું થયું', dict(a=2000, c='dsl'))
    cards('કાળુને 5000 આપ્યા છે', dict(t='upad', a=5000))

    # ---- 4. two lines
    cards('ડીઝલ 2000 રોકડા\nઅંબુજાને ચૂકવ્યા', dict(t='exp', a=2000, c='dsl'), dict(t='pay', who='lfV1', a=0, ready=False))
    cards('ડીઝલ 2000 રોકડા\nઉપાડ આપ્યો', dict(t='exp', a=2000), dict(t='upad', a=0, ready=False))
    cards('ડીઝલ 2000\nરોકડા', dict(t='exp', a=2000, m='cash'))
    cards('કાળુને 5000\nઆપ્યા', dict(t='upad', a=5000))

    # ---- 5. ranges and years
    asks('10 થી 15 મજૂર આવ્યા', 'lx', '“10 થી 15 મજૂર”: કેટલા આવ્યા?', ['10', '15'], t='att')
    tap('કાળુના 10 થી 15 મજૂર આવ્યા', 'lx', '10', rec=[[{'maj': 10}, 0]])
    asks('10 થી 15 ડિસેમ્બર ડીઝલ 900', 'lday', 'એક card માં એક જ દિવસ આવે. કઈ તારીખ?', t='exp', c='dsl', a=900)
    tap('10 થી 15 ડિસેમ્બર ડીઝલ 900', 'lday', '12 Dec', d='2026-12-12')
    asks('1 થી 15 ડિસેમ્બર કાળુ 9 મજૂર', 'lday', 'એક card માં એક જ દિવસ આવે. કઈ તારીખ?', t='att', who='lfGK', rec=[[{'maj': 9}, 0]])  # more than ten days
    cards('10 થી 15 ડિસેમ્બર કાળુ 9 મજૂર', *[dict(t='att', d='2026-12-%d' % n, rec=[[{'maj': 9}, 0]]) for n in range(10, 16)])  # since 1.6.7 also with the month named
    cards('10 થી 15 તારીખ કાળુ 9 મજૂર', *[dict(t='att', d='2026-12-%d' % n, rec=[[{'maj': 9}, 0]]) for n in range(10, 16)])  # since 1.6.5 every day of it has its card
    R = rd('10 થી 15 તારીખનો ખર્ચ')
    chk('a question of a range stays one', not R['d'] and R['ans'] == ['ખર્ચ: 10 Dec થી 15 Dec'], R)
    R = cards('2025-26 નું ભાડું 5000', dict(t='exp', a=5000, c='bhad'))
    chk('the year is in the note', R['d'] and '2025-26' in R['d'][0]['n'], R)
    cards('2025 નું ભાડું 5000', dict(a=5000, c='bhad'))
    cards('2025 નું ડીઝલ અને ચા 150', dict(a=2025, c='dsl'), dict(a=150))
    asks('ઈંટ 5 500 નંગ ઉમિયા', 'lnum', '5,500 કે 5 અને 500?', ['5,500', '500 (5 નોંધમાં)'], t='bill', who='lfV4', a=0)
    asks('8 થી 10 ગાડી રેતી આવી બનાસની', 'lnum', '“8 થી 10 ગાડી”: ચોક્કસ કેટલા?', ['8', '10'], q=0)
    asks('ગયા અઠવાડિયે ડીઝલ 2000', 'lday', '“ગયા અઠવાડિયે”: કઈ તારીખ?', a=2000)
    cards('12/12/2026 ડીઝલ 2000', dict(a=2000, d='2026-12-12'))
    cards('2026-12-12 ડીઝલ 2000', dict(a=2000, d='2026-12-12'))
    asks('12 12 ડીઝલ 2000', 'lday', '12 Dec 2026 ગણી છે. બરાબર છે?', a=2000)

    # ---- 6. attendance
    asks('કાળુ 9 3', 'lx', '“9 3”: 9 મજૂર, અને 3 શું?', ['3 બાઈ', 'કંઈ નહીં, 9 મજૂર જ'], t='att', who='lfGK')
    tap('કાળુ 9 3', 'lx', '3 બાઈ', rec=[[{'maj': 9, 'bai': 3}, 0]])
    tap('કાળુ 9 3', 'lx', 'કંઈ નહીં', rec=[[{'maj': 9}, 0]])
    asks('કાળુના 12 માણસ 3 બાઈ', 'lx', '12 માણસમાં 3 બાઈ પણ આવી જાય છે?', t='att')
    tap('કાળુના 12 માણસ 3 બાઈ', 'lx', 'હા', rec=[[{'maj': 9, 'bai': 3}, 0]])
    tap('કાળુના 12 માણસ 3 બાઈ', 'lx', 'ના', rec=[[{'maj': 12, 'bai': 3}, 0]])
    asks('હીરા 4 કલાક કામ કર્યું', 'lx', '“4 કલાક”: કેવી રીતે ગણું?', ['અડધો દિવસ', 'આખો દિવસ + 4 કલાક ઓવરટાઇમ', 'આખો દિવસ'])
    tap('હીરા 4 કલાક કામ કર્યું', 'lx', 'અડધો', rec=[[0.5, 0]])
    tap('હીરા 4 કલાક કામ કર્યું', 'lx', 'ઓવરટાઇમ', rec=[[1, 4]])
    cards('હીરા 8 કલાક કામ કર્યું', dict(t='att', rec=[[1, 0]]))
    cards('ગઈકાલે કાળુના 8 મજૂર હતા અને આજે 9 મજૂર છે', dict(d='2026-12-21', who='lfGK', rec=[[{'maj': 8}, 0]]), dict(d='2026-12-22', who='lfGK', rec=[[{'maj': 9}, 0]]))

    # ---- 7. the wrong kind of person
    asks('ગેટકોને 5000 આપ્યા', 'lx', 'client છે. તેમને ₹5,000 ચૂકવ્યા?', ['હા, ચૂકવ્યા', 'ના, તેમની પાસેથી આવ્યા'], t='pay', who='lfC1')
    tap('ગેટકોને 5000 આપ્યા', 'lx', 'ના', t='inc', who='lfC1', a=5000, m='bank')
    cards('ગેટકોને EMD 5000 આપી', dict(t='dep', a=5000))
    cards('રમેશની ગેંગ સળિયા 3.5 ટન 4500 ના ભાવે', dict(t='mapa', a=15750, who='lfGBB', q=3.5, qu='MT'))
    cards('શ્રી સ્ટીલ સળિયા 2 ટન 58000 ના ભાવે', dict(t='bill', a=116000, who='lfV2'))

    # ---- 8. another person was meant
    cards('કાળુને 5000 ઉપાડ ના ભીખાને', dict(t='upad', a=5000, who='lfGB'))
    cards('કાળુને 5000 એટલે કે ભીખાને 5000', dict(t='upad', a=5000, who='lfGB'))
    cards('કાળુને 5000 ઉપાડ ના ભીખાને 3000', dict(a=5000, who='lfGK', ready=False), dict(a=3000, who='lfGB'))
    cards('કાળુને 5000 અને ભીખાને 5000', dict(who='lfGK', a=5000), dict(who='lfGB', a=5000))

    # ---- 9. GST on top, a part paid
    R = cards('અંબુજાનું બિલ 45600 + 18% GST', dict(t='bill', a=53808, who='lfV1', c='mat'))
    chk('how it was reckoned is in the note', R['d'] and R['d'][0]['n'] == '45600 + 18% GST' and not R['d'][0]['warn'], R)
    asks('અંબુજાનું બિલ 45600 18% GST', 'lnum', '₹45,600 માં GST આવી ગયો?', ['હા, કુલ ₹45,600', 'ના, GST ઉમેરીને ₹53,808'])
    asks('અંબુજાનું બિલ 45600 + GST', 'lnum', 'GST સાથે કુલ કેટલા?')
    cards('સિમેન્ટ 50 થેલી અંબુજા 19000 માંથી 5000 આપ્યા', dict(t='bill', a=19000, who='lfV1', q=50), dict(t='pay', a=5000, who='lfV1'))
    cards('સિમેન્ટ 50 થેલી 19000 માંથી 5000 આપ્યા', dict(t='bill', a=19000, ready=False), dict(t='pay', a=5000, ready=False))
    cards('કાળુના 12000 માંથી 5000 આપ્યા', dict(t='upad', a=5000))

    # ---- typed into the real box, answered, saved
    def box(line, tap='', shot=''):
        ev("closeAllSheets()")
        pg.wait_for_timeout(300)
        ev("window._b=new Map([...S.rec].map(([k,r])=>[k,r.u])); MuS.text=''; sheetMunim('')")
        pg.wait_for_timeout(500)
        pg.fill('#mu-t', line)
        pg.wait_for_timeout(700)
        wait = pg.is_disabled('#mu-s') or 'Save' not in pg.inner_text('#mu-s') or pg.locator('.mu-d.wait').count() > 0
        if shot and SHOTS:
            for w, h in ((360, 740), (390, 844)):
                pg.set_viewport_size({'width': w, 'height': h})
                pg.wait_for_timeout(200)
                pg.screenshot(path=os.path.join(SHOTS, '%s_%d.png' % (shot, w)))
        over = ev("()=>document.documentElement.scrollWidth-innerWidth")
        chk(line + ': the card waits, nothing wider than the screen', wait and over <= 0, [wait, over])
        z = pg.locator('#mu-r button', has_text=tap)
        if not z.count():
            chk(line + ': the answer is there', False, pg.inner_text('#mu-r'))
            return []
        z.first.click()
        pg.wait_for_timeout(400)
        if pg.locator('#mu-s').is_visible() and not pg.is_disabled('#mu-s') and 'Save' in pg.inner_text('#mu-s'):
            pg.click('#mu-s')
            pg.wait_for_timeout(500)
        return ev("()=>{const o=[...S.rec.values()].filter(r=>r.t!=='mud'&&window._b.get(r.id)!==r.u).map(r=>[r.t,r.a||0,r.pt||r.g||r.l||'',r.c&&r.c.maj||0,r.c&&r.c.bai||0]); for(const r of [...S.rec.values()]) if(r.t!=='mud'&&!window._b.has(r.id)) S.rec.delete(r.id); return o;}")
    r = box('ડીઝલ 2000 500', 'કુલ ₹2,500', 'two')
    chk('stored: 2,500', [x[:2] for x in r] == [['exp', 2500]], r)
    r = box('JCB 1200 કલાકના લે છે', 'ના, ખાલી ભાવની વાત છે', 'remark')
    chk('stored: nothing', r == [], r)
    r = box('ગેટકોને 5000 આપ્યા', 'હા, ચૂકવ્યા', 'client')
    chk('stored: paid to the client, as he said', [x[:3] for x in r] == [['pay', 5000, 'lfC1']], r)
    r = box('કાળુના 12 માણસ 3 બાઈ', 'હા, કુલ 12', 'heads')
    chk('stored: 9 + 3', [x[2:] for x in r] == [['lfGK', 9, 3]], r)
    r = box('10 થી 15 ડિસેમ્બર ડીઝલ 900', '14 Dec', 'range')
    chk('stored: that day', [x[:2] for x in r] == [['exp', 900]], r)

    # more is said after an answer: the answer stays
    ev("closeAllSheets(); MuS.text=''; sheetMunim('')")
    pg.wait_for_timeout(400)
    pg.fill('#mu-t', 'ડીઝલ 2000 500')
    pg.wait_for_timeout(700)
    z = pg.locator('#mu-r button', has_text='ફક્ત ₹2,000')
    if z.count():
        z.first.click()
    pg.wait_for_timeout(300)
    pg.fill('#mu-t', 'ડીઝલ 2000 500\nચા 150')
    pg.wait_for_timeout(700)
    r = ev("MuS.res.drafts.map(d=>[d.a, muReady(d)])")
    chk('the answer stays when more is said', r == [[2000, True], [150, True]], r)

    chk('no script error', not errs, errs)
    b.close()


with sync_playwright() as p:
    main(p)
print('%d checks passed' % OK[0] + (', %d failed' % len(BAD) if BAD else ''))
sys.exit(1 if BAD else 0)
