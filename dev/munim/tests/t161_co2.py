# t161_co2.py <build folder> : three points of the reader added by the coordinator after the last round (LN3):
#  1. a name that is not in the list with a mark of its own, then "the rest are present": the name is asked, the rest get a full day
#  2. a bare "GST" right after the amount of goods: asked (in the amount, or on top of it), never a second card "GST ભર્યો"
#  3. no private sign of the reader (see lnPct) stays in a card, a note or a stored entry
# Typed into the real box and saved by the real button where it says so.
import sys, os, json, time, datetime, re
sys.dont_write_bytecode = True
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
from playwright.sync_api import sync_playwright
import stub

DIST = os.path.abspath(sys.argv[1])
IST = datetime.timezone(datetime.timedelta(hours=5, minutes=30))
SEED = json.load(open(os.path.join(HERE, 'seed.json'), encoding='utf-8'))
S0 = 'mxo6yu9v9rqpbo'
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
        print('FAIL', name, '|', json.dumps(got, ensure_ascii=False)[:900])


CARD = r"""const card = (d) => ({ t: d.t, a: d.a, c: d.c, d: d.d, m: d.m, dd: d.dd || {}, who: d.g || d.l || d.pt || '', it: d.it, q: d.q, n: d.n || '', warn: d.warn,
  ready: !d.stop && !d.ask.some(a => !a.soft) && !(d.need || []).length, ask: d.ask.filter(a => !a.soft).map(a => [a.k, a.q, a.o.map(o => o.l)]),
  rec: d.t === 'att' && (d.g || d.l) ? MU.toRec(JSON.parse(JSON.stringify(d))).map(r => [r.l || r.g, r.c ? 'c' : r.v]) : [] });"""
READ = '(x) => { ' + CARD + ' const R = MU.parse(x); return { d: R.drafts.map(card), notes: R.notes.map(n => n.why), miss: R.miss.length }; }'
TAP = '([x, i, k, l]) => { ' + CARD + """ const d = MU.parse(x).drafts[i], a = d && d.ask.find(a => a.k === k), o = a && a.o.find(o => o.l.includes(l));
  if (!o) return { none: a ? a.o.map(o => o.l) : d ? d.ask.map(a => a.k) : 'no card' }; MU.choose(d, k, o.v); return card(d); }"""
# everything of a reading that could reach the screen or the book
ALL = """(x) => { const R = MU.parse(x); const recs = R.drafts.flatMap(d => { try { return d.ask.some(a => !a.soft) || (d.need || []).length ? [] : MU.toRec(JSON.parse(JSON.stringify(d))); } catch (e) { return []; } });
  return JSON.stringify([R.drafts.map(d => [d.n, d.src, d.what, d.warn, d.info, d.ask.map(a => [a.q, a.o.map(o => [o.l, o.v])])]), R.notes, R.miss, R.answers.map(a => [a.title, a.big, a.warn]), recs]); }"""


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
    HIRA, AMB, BANAS, GETCO = 'lfW3', 'lfV1', 'lfV3', 'lfC1'

    # ---- 1. a name not in the list, with its own mark, and the rest
    for line in ('રાજુ અડધો, બાકી બધા હાજર', 'રાજુ અડધો બાકી બધા હાજર', 'રાજુ અડધો દિવસ, બાકી બધા હાજર', 'હીરા દોઢ, રાજુ અડધો, બાકી બધા હાજર'):
        R = rd(line)
        att = [d for d in R['d'] if d['t'] == 'att']
        who = [d for d in att if any(a[0] == 'who' and 'રાજુ' in a[1] for a in d['ask'])]
        rest = [d for d in att if d not in who]
        chk(line + ': the name is asked, on a card that cannot be saved', len(who) == 1 and not who[0]['ready'], R)
        chk(line + ': nobody else gets half a day', len(rest) >= 4 and all(v in (1, 1.5, 'c') for d in rest for _, v in d['rec']) and all(d['ready'] for d in rest), R)
    R = rd('હીરા દોઢ, રાજુ અડધો, બાકી બધા હાજર')
    chk('… and the man who is known keeps his one and a half', any(d['who'] == HIRA and d['rec'] == [[HIRA, 1.5]] for d in R['d']), R)
    R = rd('હીરા અડધો, બાકી બધા હાજર')
    g = next((d for d in R['d'] if [HIRA, 0.5] in d['rec']), None)
    chk('a man who is known: his half stands on his gang\'s card, the others get a full day', bool(g) and g['ready'] and sorted(v for _, v in g['rec'])[0] == 0.5 and sorted(v for _, v in g['rec'])[1:] == [1] * (len(g['rec']) - 1) and len(g['rec']) > 3 and not any(a for d in R['d'] for a in d['ask']), R)
    R = rd('રાજુ નથી આવ્યો, બાકી બધા હાજર')
    chk('absent, as before: asked, the rest a full day', any(not d['ready'] and any(a[0] == 'who' for a in d['ask']) for d in R['d']) and all(v in (1, 'c') for d in R['d'] if d['ready'] for _, v in d['rec']), R)

    # ---- 2. a bare "GST" after the amount
    OPT = lambda a: ['હા, કુલ ₹%s' % a[0], 'ના, 18%% ઉમેરીને ₹%s' % a[1], 'ના, 5%% ઉમેરીને ₹%s' % a[2]]
    for line, who, a, o in (('સિમેન્ટ 50 થેલી અંબુજા 19000 GST', AMB, 19000, ('19,000', '22,420', '19,950')), ('રેતી 5 બ્રાસ Banas Sand 12000 GST', BANAS, 12000, ('12,000', '14,160', '12,600')),
                            ('અંબુજાનું બિલ 45600 GST', AMB, 45600, ('45,600', '53,808', '47,880'))):
        R = rd(line)
        d = R['d'][0] if len(R['d']) == 1 else {}
        q = next((x for x in d.get('ask', []) if x[0] == 'lnum'), None)
        chk(line + ': one card of the goods with the amount, and it asks', bool(q) and d['t'] == 'bill' and d['a'] == a and d['who'] == who and not d['ready'], R)
        chk(line + ': the question and its three answers', bool(q) and q[1] == '“%d GST”: ₹%s માં GST આવી ગયો?' % (a, o[0]) and q[2] == OPT(o), q)
    d = ev(TAP, ['સિમેન્ટ 50 થેલી અંબુજા 19000 GST', 0, 'lnum', 'હા, કુલ'])
    chk('"it is in the amount": 19,000, ready, said so in the note', fits(d, dict(a=19000, ready=True, n='GST સાથે')), d)
    d = ev(TAP, ['સિમેન્ટ 50 થેલી અંબુજા 19000 GST', 0, 'lnum', '18%'])
    chk('"18% on top": 22,420, ready, the sum in the note', fits(d, dict(a=22420, ready=True, n='19000 + 18% GST')), d)
    d = ev(TAP, ['સિમેન્ટ 50 થેલી અંબુજા 19000 GST', 0, 'lnum', '5%'])
    chk('"5% on top": 19,950', fits(d, dict(a=19950, ready=True, n='19000 + 5% GST')), d)
    R = rd('સિમેન્ટ 50 થેલી અંબુજા 19000 GST, ડીઝલ 2000')
    chk('with another entry after a comma: the goods ask, the diesel is ready', len(R['d']) == 2 and R['d'][0]['a'] == 19000 and not R['d'][0]['ready'] and fits(R['d'][1], dict(t='exp', a=2000, c='dsl', ready=True)), R)
    # what must stay as it was
    for line, want in (('ડીઝલ 2000 GST', dict(t='exp', a=2000, c='dsl', ready=True)), ('GST 19000 ભર્યો', dict(t='exp', a=19000, c='gstp', ready=True)), ('19000 GST ભર્યો', dict(t='exp', a=19000, c='gstp', ready=True)),
                       ('GST ભર્યો 5400', dict(t='exp', a=5400, c='gstp', ready=True)), ('GETCO 850000 આવ્યા 14407 GST', dict(t='inc', a=850000, who=GETCO, dd={'gst': 14407}, ready=True)),
                       ('GETCO 850000 આવ્યા TDS 17000 GST 14407', dict(t='inc', a=850000, dd={'tds': 17000, 'gst': 14407}, ready=True)),
                       ('અંબુજાનું બિલ 45600 GST સાથે', dict(t='bill', a=45600, who=AMB, n='GST સાથે', ready=True))):
        R = rd(line)
        chk(line + ': as before', len(R['d']) == 1 and fits(R['d'][0], want), R)
    # in the real box: asked, answered by a tap, saved
    ev("closeAllSheets()")
    pg.wait_for_timeout(300)
    ev("window._b=new Map([...S.rec].map(([k,r])=>[k,r.u])); MuS.text=''; sheetMunim('')")
    pg.wait_for_timeout(500)
    pg.fill('#mu-t', 'સિમેન્ટ 50 થેલી અંબુજા 19000 GST')
    pg.wait_for_timeout(700)
    ready = lambda: pg.locator('#mu-s').is_visible() and not pg.is_disabled('#mu-s') and pg.locator('.mu-d.wait').count() == 0
    chk('in the box: it waits with the question', not ready() and '“19000 GST”: ₹19,000 માં GST આવી ગયો?' in pg.inner_text('#mu-r'), pg.inner_text('#mu-r')[:400])
    chk('in the box: nothing wider than the screen', ev("()=>document.documentElement.scrollWidth-innerWidth") <= 0)
    z = pg.locator('#mu-r button', has_text='ના, 18% ઉમેરીને')
    chk('in the box: the answer is there', z.count() > 0)
    if z.count():
        z.first.click()
        pg.wait_for_timeout(900)
    chk('in the box: ready after the tap', ready(), pg.inner_text('#mu-r')[:400])
    if ready():
        pg.click('#mu-s')
        pg.wait_for_timeout(600)
    r = ev("()=>[...S.rec.values()].filter(r=>r.t!=='mud'&&window._b.get(r.id)!==r.u).map(r=>({t:r.t,a:r.a||0,who:r.pt||'',n:r.n||'',it:r.it||'',q:r.q||0}))")
    chk('stored: one bill of 22,420 with the sum in its note, and nothing else', len(r) == 1 and fits(r[0], dict(t='bill', a=22420, who=AMB, it='cem', q=50)) and '19000 + 18% GST' in r[0]['n'], r)
    ev("closeAllSheets()")

    # ---- 3. no private sign of the reader anywhere
    LINES = ['GETCO 850000 આવ્યા 2% TDS', 'GETCO 850000 આવ્યા TDS 2% 17000', 'GETCO 850000 આવ્યા 2% TDS અને 5% રીટેન્શન', 'GETCO નું બિલ 5 લાખનું, 2% TDS કપાયા, 490000 આવ્યા',
             'કાળુને 5000 ઉપાડ 2% કપાત', 'રમેશને 98000 આપ્યા 2% TDS કાપીને', 'ગઈ વખતના ભાવે રેતી 5 બ્રાસ Banas Sand 18% GST', '18% GST સાથે સિમેન્ટ 50 થેલી અંબુજા 19000',
             'સિમેન્ટ 50 થેલી અંબુજા 19000 GST અલગ', 'સિમેન્ટ 50 થેલી અંબુજા 19000 GST', 'ડીઝલ 2000 GST', 'JCB ભાડું 5000 GST', 'GST ભર્યો 18%', 'GST 5% ભર્યો 5400',
             'જાજમ ફૂંક 2% TDS', '2% TDS', '2% TDS કેટલો થાય?', 'GETCO 850000 આવ્યા, ડીઝલ 2000, 2% TDS', 'TDS 2%\nGETCO 850000 આવ્યા', 'અંબુજા 5% GST વાળી સિમેન્ટ 50 થેલી']
    for line in LINES:
        s = ev(ALL, line)
        chk('no sign left: ' + line.replace('\n', ' ⏎ '), not re.search('[\ue000-\uf8ff]', s), [hex(ord(ch)) for ch in s if '\ue000' <= ch <= '\uf8ff'][:5])
    chk('no script error', not errs, errs)
    b.close()
    srv.shutdown()


with sync_playwright() as p:
    main(p)
print('%d checks passed' % OK[0] + (', %d FAILED' % len(BAD) if BAD else ''))
sys.exit(1 if BAD else 0)
