# t167_said.py <build folder> [scale] [seed] : the same thing told in another way has to be read the same.
#  1 a question with and without its question word, with "બતાવો", in another order, a month with and without its year: one answer   2 the same in English letters and in Hindi
#  3 entries that name the month they are for, with and without its year: the figure behind the month is no money, and the month stays in the note
#  4 the attendance or the overtime of many days is a question, never entries   5 "in November" asks for the day   6 the account of a man over any stretch of days   7 sentences looked at one by one
#  8 a name that two have: a tap on one of them answers the very question that was asked
import sys, os, json, time, datetime, itertools, random, re
from playwright.sync_api import sync_playwright
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
sys.dont_write_bytecode = True
import stub

DIST = os.path.abspath(sys.argv[1])
SC = float(sys.argv[2]) if len(sys.argv) > 2 else 1
rnd = random.Random(int(sys.argv[3]) if len(sys.argv) > 3 else 1671)
IST = datetime.timezone(datetime.timedelta(hours=5, minutes=30))
SEED = json.load(open(os.path.join(HERE, 'seed.json'), encoding='utf-8'))
D = datetime.date
DAYS = [D(2026, 12, 25), D(2027, 1, 1), D(2027, 1, 14), D(2027, 4, 3)]
GU = ['જાન્યુઆરી', 'ફેબ્રુઆરી', 'માર્ચ', 'એપ્રિલ', 'મે', 'જૂન', 'જુલાઈ', 'ઓગસ્ટ', 'સપ્ટેમ્બર', 'ઓક્ટોબર', 'નવેમ્બર', 'ડિસેમ્બર']
EL = ['january', 'february', 'march', 'april', 'may', 'june', 'july', 'august', 'september', 'october', 'november', 'december']
EN = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
HI = ['जनवरी', 'फरवरी', 'मार्च', 'अप्रैल', 'मई', 'जून', 'जुलाई', 'अगस्त', 'सितंबर', 'अक्टूबर', 'नवंबर', 'दिसंबर']
OK, BAD = [0], []


def chk(name, cond, got=''):
    if cond:
        OK[0] += 1
    else:
        BAD.append(name)
        print('FAIL', name.replace('\n', ' / '), '|', json.dumps(got, ensure_ascii=False)[:600])


SAY = r"""(L) => L.map((x) => { try { const R = MU.parse(x); return R.drafts.length ? 'ENTRY ' + R.drafts.map((d) => d.t + ' ' + (d.a || '')).join(' + ') : R.answers.length ? R.answers.map((a) => (a.title || (a.cmd ? 'cmd ' + a.cmd.k : '')) + ' = ' + (a.big || '') + (a.warn ? ' !' + a.warn : '')).join(' | ') : R.notes.length ? 'NOTE ' + R.notes[0].why : 'NOTHING'; } catch (e) { return 'ERR ' + e.message; } })"""
GET = r"""(L) => L.map((x) => { try { const R = MU.parse(x); return { d: R.drafts.map((d) => ({ t: d.t, a: d.a || 0, d: d.d, c: d.c || '', l: d.l ? nameOf(d.l) : '', pt: d.pt ? nameOf(d.pt) : '', n: d.n || '', q: d.q || 0, ask: d.ask.filter((a) => !a.soft).map((a) => a.q + ' {' + a.o.map((o) => o.l).join('/') + '}'), need: d.need })), a: R.answers.map((a) => [a.title || '', a.big || '', (a.rows || []).slice(0, 1).map((r) => r.slice(0, 2)).flat()]) }; } catch (e) { return { d: [{ t: 'ERR ' + e.message, a: 0, d: '', ask: [] }], a: [] }; } })"""

# ---- 1
PER = [('', ''), ('નવેમ્બર', 'નવેમ્બરમાં'), ('નવેમ્બર 2026 ', 'નવેમ્બર 2026 માં'), ('આ મહિના', 'આ મહિને'), ('ગયા મહિના', 'ગયા મહિને'), ('1 થી 15 ડિસેમ્બર', '1 થી 15 ડિસેમ્બર'), ('15 ડિસેમ્બર', '15 ડિસેમ્બરે'), ('આ અઠવાડિયા', 'આ અઠવાડિયે'), ('ગયા અઠવાડિયા', 'ગયા અઠવાડિયે'),
       ('ગઈકાલ', 'ગઈકાલે'), ('આજ', 'આજે'), ('છેલ્લા 10 દિવસ', 'છેલ્લા 10 દિવસમાં'), ('2026 ', '2026 માં'), ('10 તારીખ સુધી', '10 તારીખ સુધી'), ('10 તારીખ પછી', '10 તારીખ પછી'), ('અત્યાર સુધી', 'અત્યાર સુધી'), ('ઓક્ટોબરથી ડિસેમ્બર', 'ઓક્ટોબરથી ડિસેમ્બરમાં')]
NOUN = [('ખર્ચ', 'નો', 'કેટલો'), ('પગાર', 'નો', 'કેટલો'), ('મજૂરી', 'ની', 'કેટલી'), ('હાજરી', 'ની', 'કેટલી'), ('ઓવરટાઇમ', 'નો', 'કેટલો'), ('ઉપાડ', 'નો', 'કેટલો'), ('આવક', 'ની', 'કેટલી'), ('ડીઝલ', 'નું', 'કેટલું'), ('ડીઝલ ખર્ચ', 'નો', 'કેટલો'), ('સિમેન્ટ', 'ની', 'કેટલી'), ('ભાડું', 'નું', 'કેટલું'),
        ('ચા-નાસ્તો', 'નો', 'કેટલો'), ('રેતી', 'ની', 'કેટલી'), ('કમાણી', 'ની', 'કેટલી'), ('હિસાબ', 'નો', 'કેટલો'), ('બાકી', 'ની', 'કેટલી')]
GOODS = ('ડીઝલ', 'સિમેન્ટ', 'ભાડું', 'ચા-નાસ્તો', 'રેતી')
def pairs():
    for (g, l), (n, c, k), w in itertools.product(PER, NOUN, ['', 'હીરા', 'કાળુ', 'અંબુજા']):
        if w == 'અંબુજા' and n not in ('ખર્ચ', 'સિમેન્ટ', 'હિસાબ', 'બાકી') or w in ('હીરા', 'કાળુ') and n in ('આવક', 'ડીઝલ ખર્ચ', 'ખર્ચ') + GOODS:
            continue
        who, per = (w + c + ' ' if w else ''), (g + c + ' ' if g else '')
        base = who + per + n
        if n == 'હાજરી' and g in ('', 'આજ', 'ગઈકાલ', '15 ડિસેમ્બર') or base == 'ઓવરટાઇમ':  # of one day: it is written; the word alone: whose is asked
            continue
        one = [] if g == '2026 ' and n in GOODS else [base]  # "2026 નું ડીઝલ" alone may be ₹2,026
        yield base + ' ' + k + '?', one + [base + ' બતાવો', per + who + n + ' ' + k + '?', base + ' ' + k + ' છે?'] + ([who + l + ' ' + n + ' ' + k + '?', l + ' ' + who + n] if g else [])
        if g.startswith('નવેમ્બર 2026'):
            yield (who + 'નવેમ્બર' + c + ' ' + n + ' ' + k + '?'), [base + ' ' + k + '?', base]
# ---- 2: Gujarati stem, locative | English letters | Hindi
P2 = [('નવેમ્બર', 'november', 'november ma', 'नवंबर', 'नवंबर में'), ('નવેમ્બર 2026 ', 'november 2026', 'nov 2026 ma', 'नवंबर 2026', 'नवंबर 2026 में'), ('આ મહિના', 'aa mahina', 'aa mahine', 'इस महीने', 'इस महीने'), ('ગયા મહિના', 'gaya mahina', 'gaya mahine', 'पिछले महीने', 'पिछले महीने'),
      ('1 થી 15 ડિસેમ્બર', '1 thi 15 december', '1 thi 15 december ma', '1 से 15 दिसंबर', '1 से 15 दिसंबर में'), ('ગયા અઠવાડિયા', 'gaya athvadiya', 'gaya athvadiye', 'पिछले हफ्ते', 'पिछले हफ्ते'), ('છેલ્લા 10 દિવસ', 'chhella 10 divas', 'chhella 10 divas ma', 'पिछले 10 दिन', 'पिछले 10 दिन में')]
N2 = [('સિમેન્ટ', 'ની', 'કેટલી', 'cement', 'ni', 'ketli', 'सीमेंट', 'का', 'कितना'), ('ખર્ચ', 'નો', 'કેટલો', 'kharch', 'no', 'ketlo', 'खर्च', 'का', 'कितना'), ('ઉપાડ', 'નો', 'કેટલો', 'upad', 'no', 'ketlo', 'उपाड़', 'का', 'कितना'), ('મજૂરી', 'ની', 'કેટલી', 'majuri', 'ni', 'ketli', 'मजदूरी', 'की', 'कितनी'),
      ('હાજરી', 'ની', 'કેટલી', 'hajri', 'ni', 'ketli', 'हाजिरी', 'की', 'कितनी'), ('આવક', 'ની', 'કેટલી', 'aavak', 'ni', 'ketli', 'आमदनी', 'की', 'कितनी'), ('ડીઝલ', 'નું', 'કેટલું', 'diesel', 'nu', 'ketlu', 'डीजल', 'का', 'कितना'), ('ભાડું', 'નું', 'કેટલું', 'bhadu', 'nu', 'ketlu', 'किराया', 'का', 'कितना'), ('પગાર', 'નો', 'કેટલો', 'pagar', 'no', 'ketlo', 'वेतन', 'का', 'कितना')]
def tongues():
    for (g, eg, el, hg, hl), (n, c, k, en, ec, ek, hn, hc, hk), (w, ew, hw) in itertools.product(P2, N2, [('', '', ''), ('હીરા', 'hira', 'हीरा'), ('રમીલા', 'ramila', 'रमीला')]):
        if w and n not in ('ઉપાડ', 'મજૂરી', 'હાજરી', 'પગાર'):
            continue
        G, E, H = (w + c + ' ' if w else ''), (ew + ' ' + ec + ' ' if w else ''), (hw + ' ' + hc + ' ' if w else '')
        yield G + g + c + ' ' + n + ' ' + k + '?', [E + eg + ' ' + ec + ' ' + en + ' ' + ek + '?', E + eg + ' ' + ec + ' ' + en, E + el + ' ' + ek + ' ' + en, H + hg + ' ' + hc + ' ' + hn + ' ' + hk + '?', H + hl + ' ' + hk + ' ' + hn + '?', H + hg + ' ' + hc + ' ' + hn]
# ---- 3
FOR = [('{M} ભાડું {a} આપ્યું', 'નું', 'exp', ''), ('{M} લાઇટબિલ {a}', 'નું', 'exp', ''), ('{M} વીજ બિલ {a} ભર્યું', 'નું', 'exp', ''), ('{M} GST {a} ભર્યો', 'નો', 'exp', ''), ('{a} {M} ભાડું', 'નું', 'exp', ''), ('{M} પગાર હીરાને {a}', 'નો', 'settle', 'Hira'), ('હીરાને {M} પગાર {a} આપ્યો', 'નો', 'settle', 'Hira'),
       ('રમીલાને {M} {a} આપ્યા', 'ના', 'upad', 'Ramila'), ('જય અંબેને {M} બિલના {a} આપ્યા', 'ના', 'pay', 'Jay Ambe'), ('ગેટકોનું {M} બિલ {a} આવ્યા', 'નું', 'inc', ''), ('{M} મોબાઇલ રિચાર્જ {a}', 'નો', 'exp', ''), ('લાઇટબિલ {M} {a}', '', 'exp', ''), ('લાઇટબિલ {a} {M}', '', 'exp', '')]
FOR_E = [('{M} nu bhadu {a} aapyu', 'exp', ''), ('{M} nu light bill {a}', 'exp', ''), ('light bill {M} {a}', 'exp', ''), ('hira ne {M} no pagar {a} aapyo', 'settle', 'Hira'), ('paid {M} rent {a}', 'exp', '')]
FOR_H = [('{M} का किराया {a} दिया', 'exp', ''), ('हीरा को {M} की सैलरी {a} दी', 'settle', 'Hira')]
def months(T):
    n = T.year * 12 + T.month - 1 - rnd.randrange(0, 11)
    return n // 12, n % 12 + 1
def entries(T):
    for _ in range(int(900 * SC)):
        y, m = months(T)
        if m == 5 and rnd.random() < .8:  # "મે" is also "I"
            continue
        yr = rnd.random() < .6 or m == 5
        a = rnd.choice([rnd.randint(150, 999), rnd.randint(1000, 9999), rnd.randint(1000, 9999), rnd.randint(10000, 95000)])
        z = rnd.random()
        if z < .72:
            s, c, t, who = rnd.choice(FOR)
            if a < 1000 and '{a} {M}' in s:
                a += 1000  # "लाઇટબિલ 25 નવેમ્બર" would be a day
            w = rnd.choice([GU[m - 1] + ' %d' % y, GU[m - 1] + '-%d' % y, GU[m - 1] + ', %d' % y, '%d/%d' % (m, y), "%s'%02d" % (GU[m - 1], y % 100)]) + (' ' + c if c else '') if yr else GU[m - 1] + c
        elif z < .92:
            s, t, who = rnd.choice(FOR_E)
            w = rnd.choice([EL[m - 1], EL[m - 1], EN[m - 1].lower() if m not in (1, 3, 5) else EL[m - 1]]) + (' %d' % y if yr else '')
        else:
            s, t, who = rnd.choice(FOR_H)
            w = HI[m - 1] + (' %d' % y if yr else '')
        yield s.format(M=w, a=a), (t, a, who, GU[m - 1] + (' %d' % y if yr else ''))
def entry_ok(T, w, g):
    t, a, who, mo = w
    return len(g['d']) == 1 and g['d'][0]['t'] == t and g['d'][0]['a'] == a and g['d'][0]['d'] == T.isoformat() and (not who or who in g['d'][0]['l'] + g['d'][0]['pt']) and (g['d'][0]['n'] + ' ').startswith(mo + ' ') and not g['d'][0]['ask']
# ---- 4
def stretch():
    for w in ['હીરાની ', 'કાળુની ગેંગની ', 'રમીલાની ', 'બધાની ', '']:
        for p in ['નવેમ્બરની ', 'નવેમ્બર 2026 ની ', '1 થી 5 ડિસેમ્બરની ', '1 ડિસેમ્બરથી 9 ડિસેમ્બરની ', '2 થી 6 તારીખની ', 'છેલ્લા 7 દિવસની ', 'છેલ્લા 2 મહિનાની ', 'ઓક્ટોબરથી ડિસેમ્બરની ', 'ડિસેમ્બર મહિનાની ', '15 ડિસેમ્બર સુધીની ', 'ગયા અઠવાડિયાની ']:
            for e in ['હાજરી', 'હાજરી બતાવો', 'હાજરી જોવી છે', 'હાજરી આપો', 'હાજરીનું પત્રક', 'OT']:
                yield w + p + e

S1 = [  # sentence, today, what has to come: ('A', words of the title, figure) or ('E', type, amount, words of the note, asked)
    ('2026 નો કુલ ખર્ચ', 0, ('A', 'ખર્ચ: Jan 2026 થી Dec 2026', '')), ('વર્ષ 2025 નો ખર્ચ', 0, ('A', 'ખર્ચ: Jan 2025 થી Dec 2025', '₹0')), ('નવેમ્બર 2025 નો ખર્ચ', 0, ('A', 'ખર્ચ: Nov 2025', '₹0')), ('11/2026 નો ખર્ચ', 0, ('A', 'ખર્ચ: Nov 2026', '')), ("Nov'26 kharch", 0, ('A', 'ખર્ચ: Nov 2026', '')),
    ('Nov 2026', 0, ('A', 'ખર્ચ: Nov 2026', '')), ('ડિસેમ્બર 2026 નો ખર્ચ', 1, ('A', 'ખર્ચ: Dec 2026', '')), ('ડિસેમ્બરનો ખર્ચ', 1, ('A', 'ખર્ચ: Dec 2026', '')), ('ઓક્ટોબર 2025 થી ડિસેમ્બર 2025 નો ખર્ચ', 0, ('A', 'ખર્ચ: Oct 2025 થી Dec 2025', '')), ('હીરાની હાજરી', 0, ('E', 'att', 0, '', False)),
    ('નવેમ્બર 2000 નું ડીઝલ', 0, ('E', 'exp', 2000, 'નવેમ્બર', False)), ('નવેમ્બરમાં 2000 નું ડીઝલ', 0, ('E', 'exp', 2000, '', True)), ('નવેમ્બરનું ભાડું 2026', 0, ('E', 'exp', 2026, 'નવેમ્બર', False)), ('ડીઝલ 2026', 0, ('E', 'exp', 2026, '', False)), ('2026 નું ભાડું 96000 આપ્યું', 0, ('E', 'exp', 96000, '2026', False)),
    ('નવેમ્બર 2026 અને ડિસેમ્બર 2026 નું ભાડું 16000 આપ્યું', 0, ('E', 'exp', 16000, 'નવેમ્બર, ડિસેમ્બર 2026', False)), ('જૂન થી ઓગસ્ટનું ભાડું 24000 આપ્યું', 0, ('E', 'exp', 24000, 'જૂન થી ઓગસ્ટ', False)), ('ગયા મહિનાનું ભાડું 8000 આપ્યું', 0, ('E', 'exp', 8000, 'નવેમ્બર', False)), ('મે હીરાને 500 આપ્યા', 0, ('E', 'upad', 500, '', False)),
    ('hira ne 500 aapya now', 0, ('E', 'upad', 500, '', False)), ('બારમી ડિસેમ્બરે ડીઝલ 2000', 0, ('E', 'exp', 2000, '', False)), ('હીરાની નવેમ્બરની હાજરી ભરો', 0, ('E', 'att', 0, '', True)), ('હીરા 2-3 કલાક OT', 0, ('E', 'att', 0, '', True)), ('કેટલો પગાર બાકી છે?', 0, ('A', 'ગેંગ / મજૂરના આપવાના બાકી', '')), ('આજની બાકી કેટલી છે?', 0, ('A', 'કોને કેટલા આપવાના', '')),
    ('મજૂરોનો નવેમ્બરનો પગાર', 0, ('A', 'મજૂરી થઈ (કમાણી): Nov 2026', '')), ('પગાર', 0, ('A', 'મજૂરી થઈ (કમાણી): આ મહિને', '')), ('હીરાની બધી હાજરી કેટલી?', 0, ('A', 'શરૂઆતથી', '')), ('હીરાનો OT', 0, ('A', 'ઓવરટાઇમ, આ મહિને', '')), ('2026 નું ડીઝલ કેટલું?', 0, ('A', 'ડીઝલ: Jan 2026 થી Dec 2026', '')),
    ('હીરાનો 1 થી 15 ડિસેમ્બરનો પગાર કેટલો?', 0, ('A', 'TEST Hira (કડિયો): 01 Dec થી 15 Dec', 'કમાણી ₹6,900')), ('હીરાની નવેમ્બરની મજૂરી', 0, ('A', 'TEST Hira (કડિયો): Nov 2026', 'કમાણી ₹13,725')), ('હીરાનો નવેમ્બરનો હિસાબ', 0, ('A', 'TEST Hira (કડિયો)', 'બાકી ₹5,400')), ('2025 ના નવેમ્બરનો ખર્ચ', 0, ('A', 'ખર્ચ: Nov 2025', '₹0')),
    ('1 થી 15 ડિસેમ્બરનું ભાડું 8000 આપ્યું', 0, ('E', 'exp', 8000, '01 Dec થી 15 Dec', True)), ('ગેટકોનું નવેમ્બર 2026 નું બિલ 850000 મળ્યા', 0, ('E', 'inc', 850000, 'નવેમ્બર 2026', False)),
]

def world(p, T):
    now = datetime.datetime(T.year, T.month, T.day, 19, 45, tzinfo=IST)
    stub.CLOCK[0] = int(now.timestamp() * 1000) - int(time.time() * 1000)
    b = stub.chrome(p)
    srv, U = stub.start(DIST, stub.Sheet('mud', SEED))
    pg = b.new_context(viewport={'width': 390, 'height': 844}, timezone_id='Asia/Kolkata', locale='en-IN', service_workers='block').new_page()
    errs = []
    pg.on('pageerror', lambda e: errs.append(str(e)[:300]))
    pg.on('console', lambda m: errs.append(m.text[:300]) if m.type == 'error' and 'munim' in m.text else None)
    pg.add_init_script("localStorage.setItem('mj3', JSON.stringify({set:{wel:'off'}}))")
    pg.clock.set_fixed_time(now)
    pg.goto(U + '/index.html')
    pg.wait_for_function("typeof S!=='undefined' && S.loaded")
    pg.evaluate("typeof mjwEnd==='function'&&mjwEnd()")
    pg.evaluate("sheetCloud()")
    pg.fill('#c-url', U + '/exec')
    pg.fill('#c-key', stub.OWNER_KEY)
    pg.click('[data-act="cloud-connect"]')
    pg.wait_for_function("Sync.state==='ok' && S.rec.size>2000", timeout=60000)
    pg.evaluate("closeAllSheets()")
    pg.evaluate("(x)=>setSite(x)", 'mxo6yu9v9rqpbo')
    return b, srv, pg, errs
def many(pg, js, L, n=300):
    o = []
    for i in range(0, len(L), n):
        o += pg.evaluate(js, L[i:i + n])
    return o
def same(pg, name, Q):
    A = list({x for a, b in Q for x in [a] + b})
    R = dict(zip(A, many(pg, SAY, A)))
    bad = [(a, R[a][:90], x, R[x][:120]) for a, b in Q for x in b if R[x] != R[a]]
    chk('%s: %d ways' % (name, sum(len(b) for _, b in Q)), not bad, [len(bad)] + bad[:4])
    dead = [a for a, _ in Q if R[a].startswith(('NOTHING', 'ERR', 'ENTRY'))]
    chk(name + ': each has an answer', not dead, dead[:6])

with sync_playwright() as p:
    for k, T in enumerate(DAYS):
        b, srv, pg, errs = world(p, T)
        t = ' [%s]' % T.isoformat()
        Q = list(pairs())
        same(pg, 'the same question' + t, Q if k == 0 and SC >= 1 else rnd.sample(Q, int(len(Q) * min(1, .3 * SC))))
        same(pg, 'in other letters' + t, list(tongues()) if k == 0 and SC >= 1 else rnd.sample(list(tongues()), int(40 * min(1, SC)) + 1))
        L = list(entries(T))
        R = many(pg, GET, [s for s, _ in L])
        bad = [(s, w, g['d'] or g['a']) for (s, w), g in zip(L, R) if not entry_ok(T, w, g)]
        chk('entries that name a month: %d' % len(L) + t, not bad, [len(bad)] + bad[:4])
        L = list(stretch())
        R = many(pg, GET, L)
        bad = [(s, g['d'][:2]) for s, g in zip(L, R) if g['d'] or not g['a']]
        chk('attendance of many days: %d' % len(L) + t, not bad, [len(bad)] + bad[:4])
        # 5: a month that is over, "in" it
        y, m = months(T)
        while (y, m) == (T.year, T.month) or m == 5:
            y, m = months(T)
        last = (D(y + m // 12, m % 12 + 1, 1) - datetime.timedelta(days=1)).day
        for s in ['%sમાં હીરાને 2000 આપ્યા' % GU[m - 1], 'હીરાને %s %d માં 2000 આપ્યા' % (GU[m - 1], y), '%sમાં ડીઝલ 5000' % GU[m - 1], '%s ma hira ne 2000 aapya' % EL[m - 1]]:
            g = pg.evaluate(GET, [s])[0]['d']
            chk(s + t, len(g) == 1 and g[0]['a'] in (2000, 5000) and any('કઈ તારીખ' in q and '01 %s %d' % (EN[m - 1], y) in q and '%d %s %d' % (last, EN[m - 1], y) in q for q in g[0]['ask']), g)
        # 6
        lab = {r['id']: r for r in SEED if r['t'] == 'lab'}
        gang = {r['id']: r for r in SEED if r['t'] == 'gang'}
        men = [('હીરા', 'l', 'Hira'), ('રમીલા', 'l', 'Ramila'), ('જીવણ', 'l', 'Jivan'), ('કાળુ', 'g', 'કાળુ'), ('ભીખાભાઈ', 'g', 'ભીખાભાઈ')]
        bad, n = [], 0
        for w, kind, nm in men:
            ids = [i for i, r in (lab if kind == 'l' else gang).items() if nm in r.get('n', '') and not r.get('x')]
            for _ in range(int(14 * SC) + 1):
                f = D(2026, 8, 1) + datetime.timedelta(days=rnd.randrange(0, 146))
                e = f + datetime.timedelta(days=rnd.randrange(1, 70))
                e = min(e, D(2026, 12, 25))
                if len(ids) != 1 or not f < e or (f.day == 1 and (e + datetime.timedelta(days=1)).day == 1):
                    continue
                s = '%sનો %d/%d/%d થી %d/%d/%dનો હિસાબ' % (w, f.day, f.month, f.year, e.day, e.month, e.year)
                mine = (lambda r: r.get('l') == ids[0]) if kind == 'l' else (lambda r: r.get('g') == ids[0] or (lab.get(r.get('l')) or {}).get('g') == ids[0])
                paid = sum(r['a'] for r in SEED if r['t'] in ('upad', 'settle') and not r.get('x') and mine(r) and f.isoformat() <= r['d'] <= e.isoformat())
                g = pg.evaluate(GET, [s])[0]['a']
                want = pg.evaluate("""([k, id, f, t]) => { let d = 0, e = 0; for (const r of S.rec.values()) if (!r.x && r.t === 'att' && r.d >= f && r.d <= t && (k === 'l' ? r.l === id : (crewGang(r) || {}).id === id)) { d += attHajri(r); if (k === 'l' ? earnCounts(r) : gangBasisOn(gangOf(id), r.d) === 'att') e += attEarn(r); }
                  if (k === 'g') for (const r of S.rec.values()) if (!r.x && r.t === 'mapa' && r.g === id && r.d >= f && r.d <= t && gangBasisOn(gangOf(id), r.d) === 'mapa') e += r.a; return [num(Math.round(d * 1e6) / 1e6), money(r2(e))]; }""", [kind, ids[0], f.isoformat(), e.isoformat()])
                n += 1
                row = g[0][2] if g else []
                if len(row) < 2 or row[1].split(' / ')[:2] != want or re.sub(r'\D', '', row[1].split(' / ')[2]) != str(int(paid)):
                    bad.append((s, want, paid, row))
        chk('the account of a man over %d stretches of days' % n + t, n > 20 * min(1, SC) and not bad, bad[:3])
        for s, day, w in S1:
            if day != k:
                continue
            g = pg.evaluate(GET, [s])[0]
            if w[0] == 'A':
                chk(s + t, not g['d'] and g['a'] and w[1] in g['a'][0][0] and (not w[2] or g['a'][0][1] == w[2]), g)
            else:
                chk(s + t, len(g['d']) == 1 and g['d'][0]['t'] == w[1] and g['d'][0]['a'] == w[2] and (g['d'][0]['n'] + ' ').startswith(w[3] + ' ' if w[3] else '') and (w[3] or not any(x in g['d'][0]['n'] for x in GU)) and bool(g['d'][0]['ask']) == w[4], g)
        # 8
        for s, w in ([('ગોવિંદનો નવેમ્બરનો પગાર', ': Nov 2026'), ('ગોવિંદની નવેમ્બરની હાજરી', ': Nov 2026'), ('હીરા અને જીવણની નવેમ્બરની હાજરી', ': Nov 2026'), ('ગોવિંદને નવેમ્બરમાં કેટલા આપ્યા?', ' ને આપ્યા: Nov 2026'), ('ગોવિંદનો ઉપાડ નવેમ્બર', ': ઉપાડ Nov 2026'), ('ગોવિંદનો હિસાબ', '')] if k == 0 else []):
            for i in range(2):
                pg.evaluate("closeAllSheets()")
                pg.evaluate("() => { MuS.text = ''; sheetMunim(''); }")
                pg.wait_for_timeout(200)
                pg.fill('#mu-t', s)
                pg.wait_for_selector('[data-mu="acc"]', timeout=5000)
                c = pg.locator('[data-mu="acc"]').nth(i)
                n = c.inner_text()
                c.click()
                pg.wait_for_timeout(200)
                g = pg.evaluate("() => MuS.res.answers.map((a) => [a.title, a.big, a.warn || '', a.pick ? 1 : 0])")
                chk('%s, then a tap on %s' % (s, n), len(g) == 1 and g[0][0] == n + w and not g[0][2] and not g[0][3], g)
        chk('no error on the page' + t, not errs, errs[:3])
        b.close()
print('%d ok, %d failed' % (OK[0], len(BAD)))
sys.stdout.flush()
os._exit(1 if BAD else 0)
