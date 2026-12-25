# t167_figures.py <build folder> [scale, 1 = some 25,000 sentences] [seed] : every figure of an entry, chosen first and then told in many ways.
#  1 a count of goods, whatever figure it is   2 an amount of money, however it is written, also ₹2,000 to ₹2,099 beside a day or a month (which look like a year)
#  3 the heads of a crew, and price x count   4 the day of an entry in 25 ways of writing it, on ten days of the year
#  5 whole entries (who, what, how much, when, how it was paid) in random order   6 sentences looked at one by one
import sys, os, json, time, datetime, random, re
from playwright.sync_api import sync_playwright
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
sys.dont_write_bytecode = True
import stub

DIST = os.path.abspath(sys.argv[1])
SC = float(sys.argv[2]) if len(sys.argv) > 2 else 1
rnd = random.Random(int(sys.argv[3]) if len(sys.argv) > 3 else 1670)
IST = datetime.timezone(datetime.timedelta(hours=5, minutes=30))
SEED = json.load(open(os.path.join(HERE, 'seed.json'), encoding='utf-8'))
D, day1 = datetime.date, datetime.timedelta(days=1)
GU = ['જાન્યુઆરી', 'ફેબ્રુઆરી', 'માર્ચ', 'એપ્રિલ', 'મે', 'જૂન', 'જુલાઈ', 'ઓગસ્ટ', 'સપ્ટેમ્બર', 'ઓક્ટોબર', 'નવેમ્બર', 'ડિસેમ્બર']
EN = ['jan', 'feb', 'march', 'april', 'may', 'june', 'july', 'aug', 'sept', 'oct', 'nov', 'dec']
EL = ['january', 'february', 'march', 'april', 'may', 'june', 'july', 'august', 'september', 'october', 'november', 'december']
OK, BAD = [0], []
inr = lambda v: re.sub(r'(?<=\d)(?=(\d\d)*\d\d\d$)', ',', str(v))


def chk(name, cond, got=''):
    if cond:
        OK[0] += 1
    else:
        BAD.append(name)
        print('FAIL', name.replace('\n', ' / '), '|', json.dumps(got, ensure_ascii=False)[:600])


GET = r"""(L) => L.map((x) => { try { return MU.parse(x).drafts.map((d) => ({ t: d.t, a: d.a || 0, d: d.d, m: d.m || '', q: d.q || 0, q2: d.q2 || 0, wn: d.wn || 0, l: d.l ? nameOf(d.l) : '', n: d.n || '',
  ppl: d.att ? d.att.ppl.map((p) => p.n) : [], half: !!(d.att && d.att.half), ask: d.ask.filter((a) => !a.soft).map((a) => a.q) })); } catch (e) { return [{ t: 'ERR ' + e.message, a: 0, d: '', q: 0, ask: [] }]; } })"""

# ---- 1
GOODS = [('સિમેન્ટ', 'થેલી', 400, 1500), ('રેતી', 'ગાડી', 9000, 40), ('કપચી', 'ટન', 900, 120), ('ઈંટ', 'નંગ', 8, 12000), ('રેતી', 'બ્રાસ', 5000, 60), ('સળિયા', 'કિલો', 60, 9000)]
CNT = ['{i} {c} {u}નું બિલ {a} જય અંબે', '{i} {c} {u} નું બિલ {a} જય અંબે', '{i} {c} {u} {a} ઉધાર જય અંબે', 'જય અંબે {i} {c} {u} {r} લેખે ઉધાર', 'જય અંબે {c} {u} {i} આવી', '{c} {u} {i} આવી જય અંબે, {a} ઉધાર', 'જય અંબે {i} {c} {u} {r} ના ભાવે ઉધાર', 'જય અંબે {i} {c} {u} @{r} ઉધાર', 'jay ambe {i} {c} {u} {a} udhar', 'જય અંબે {i} {c} {u}ના {a} ઉધાર']
def counts():
    L = []
    for i, u, r, mx in GOODS:
        cs = [x for x in range(2, mx + 1) if x <= 130 or x % 10 == 1 or rnd.random() < .03]
        for f in CNT:
            for c in rnd.sample(cs, min(len(cs), int(90 * SC) + 1)):
                L.append((f.format(i=i, u=u, c=c, r=r, a=c * r), (c, u, 0 if 'આવી' in f and '{a}' not in f else c * r)))
    return L
def count_ok(w, g):
    c, u, a = w
    return len(g) == 1 and any(abs(z - c) < .001 or (u == 'કિલો' and abs(z * 1000 - c) < .01) for z in (g[0]['q'], g[0]['q2'], g[0]['wn'])) and abs(g[0]['a'] - a) < 1

# ---- 2
WR = [lambda a: str(a), lambda a: inr(a), lambda a: '₹%d' % a, lambda a: '₹' + inr(a), lambda a: '%d/-' % a, lambda a: '%d રૂપિયા' % a, lambda a: 'રૂ. %d' % a, lambda a: 'Rs %d' % a, lambda a: '%dરૂ' % a]
AMT = [('હીરાને {a} ઉપાડ', 'upad'), ('હીરા {a} ઉપાડ', 'upad'), ('{a} હીરાને આપ્યા', 'upad'), ('હીરાને {a} આપ્યા UPI', 'upad'), ('ડીઝલ {a}', 'exp'), ('આજે ડીઝલના {a} થયા', 'exp'), ('ચા પાણી {a} રોકડ', 'exp'), ('જય અંબેને {a} ચૂકવ્યા', 'pay'), ('જય અંબેને {a} આપ્યા bank થી', 'pay'), ('કાળુ ગેંગને {a} ઉપાડ', 'upad'), ('hira ne {a} aapya', 'upad'), ('diesel {a} upi', 'exp'), ('{a} ડીઝલ', 'exp'), ('ગઈકાલે હીરાને {a} આપ્યા', 'upad'), ('ડીઝલમાં {a} ગયા', 'exp'), ('હીરાને ખર્ચી {a}', 'upad'), ('મકાન ભાડું {a} ભર્યું', 'exp'), ('GETCO માંથી {a} આવ્યા', 'inc')]
# beside a day or a month: 2,000 ... 2,099 is money, and the last figures of an amount are no day
YR = [('નવેમ્બરનું ભાડું {a}', 'exp'), ('ડિસેમ્બર મહિનાનું વીજ બિલ {a} ભર્યું', 'exp'), ('{a} નવેમ્બરનું ભાડું', 'exp'), ('17 ડિસેમ્બરે હીરાને {a} આપ્યા', 'upad'), ('17 ડિસેમ્બરે {a} હીરાને આપ્યા', 'upad'), ('હીરાને 17/12 {a} આપ્યા', 'upad'), ('hira ne 17 dec {a} aapya', 'upad'), ('17 તારીખે {a} ડીઝલ', 'exp'), ('17 ડિસેમ્બર ડીઝલ {a}', 'exp'), ('ડીઝલ {a} 17 ડિસેમ્બર', 'exp'), ('ડીઝલ {a} 17/12/2026', 'exp'), ('17-12-2026 ડીઝલ {a}', 'exp'), ('17 ડિસેમ્બર 2026 ડીઝલ {a}', 'exp'), ('ડીઝલ {a} 17 ડિસેમ્બર 2026', 'exp')]
def pick():
    z = rnd.random()
    return rnd.randint(60, 999) if z < .35 else rnd.randint(1000, 9999) if z < .65 else rnd.randint(10000, 99999) if z < .85 else rnd.randint(100000, 9999999) if z < .92 else rnd.choice([100, 500, 1000, 1500, 2000, 5000, 10000, 50000, 100000, 101, 501, 1001, 1101, 5001, 11000, 21000, 51000])
def amounts():
    L = []
    for n, F, f in ((18, AMT, pick), (10, AMT + YR, lambda: rnd.randint(2000, 2099)), (8, YR, pick)):
        for s, t in F:
            for w in WR:
                for _ in range(max(1, int(n * SC))):
                    a = f()
                    L.append((s.format(a=w(a)), (t, a)))
    return L
amount_ok = lambda w, g: len(g) == 1 and g[0]['t'] == w[0] and abs(g[0]['a'] - w[1]) < .01

# ---- 3
MEN = ['{d}કાળુ {n} મજૂર', '{d}કાળુના {n} મજૂર આવ્યા', '{d}કાળુ {n} મજૂર {m} કારીગર', '{d}કાળુ ગેંગ {n} મજૂર {m} બાઈ', '{d}કાળુ {n} મજૂર અને {m} કારીગર આવ્યા', '{d}kalu {n} majur', '{d}{n} મજૂર કાળુના', '{d}કાળુની ગેંગમાં {n} મજૂર હતા', '{d}કાળુ: {n} મજૂર, {m} કારીગર']
MD = ['', 'આજે ', '{x} તારીખે ', '{x} ડિસેમ્બરે ', '{x}/12 ', '{x}-12 ', '{x} ડિસેમ્બર ', 'તારીખ {x}: ', '{x}/12/2026 ', '{x} dec ', '{x} તારીખ ']
RATE = ['જય અંબે સિમેન્ટ {c} થેલી {r} લેખે ઉધાર', 'જય અંબે સિમેન્ટ {c} થેલી × {r} ઉધાર', 'જય અંબે સિમેન્ટ {c} થેલી {r} ના ભાવે ઉધાર', 'જય અંબે {c} થેલી સિમેન્ટ ભાવ {r} ઉધાર', 'જય અંબે સિમેન્ટ {c} x {r} = {a} ઉધાર', 'જય અંબે સિમેન્ટ {c} થેલી {r} લેખે {a} ઉધાર', 'jay ambe cement {c} bag {r} lekhe udhar', 'જય અંબે સિમેન્ટ {c} થેલી @ {r} ઉધાર', 'જય અંબે સિમેન્ટ {c} થેલી 1 થેલીના {r} ઉધાર']
def heads():
    L = []
    for f in MEN:
        for w in MD:
            for _ in range(int(12 * SC) + 1):
                x, n, m = rnd.randint(1, 24), rnd.randint(1, 45), rnd.randint(1, 15)
                L.append((f.format(d=w.format(x=x), n=n, m=m), ('att', '2026-12-%02d' % (x if '{x}' in w else 25), sorted([n] + ([m] if '{m}' in f else [])))))
    for f in RATE:
        for _ in range(int(80 * SC) + 1):
            c, r = rnd.randint(1, 900), rnd.choice([rnd.randint(280, 520), rnd.randint(280, 520), rnd.randint(560, 1040) / 2])
            a = round(c * r, 2)
            L.append((f.format(c=c, r='%g' % r, a='%.15g' % a), ('bill', a, c)))
    return L
heads_ok = lambda w, g: len(g) == 1 and g[0]['t'] == w[0] and ((g[0]['d'] == w[1] and sorted(g[0]['ppl']) == w[2]) if w[0] == 'att' else (abs(g[0]['a'] - w[1]) < .6 and g[0]['q'] == w[2]))

# ---- 4
DW = [('g', '{D} {G}'), ('g', '{D} {G}ે'), ('g', '{D}મી {G}'), ('g', '{D}/{m}'), ('L', '{D}-{m}'), ('g', '{D:02d}/{m:02d}'), ('g', '{D:02d}/{m:02d}/{y}'), ('g', '{D}/{m}/{yy}'), ('g', '{D}-{m}-{y}'), ('L', '{D}.{m:02d}.{yy}'), ('g', '{D}.{m}.{y}'), ('g', '{y}-{m:02d}-{D:02d}'), ('g', '{G}ની {D} તારીખે'), ('g', 'તારીખ {D}/{m}'), ('g', 'તા. {D}/{m}/{y}'), ('g', '{D} {G} {y}'), ('g', '{D} {G}ના રોજ'), ('g', '{D} {G}એ'), ('g', '{G} {D}'),
      ('e', '{D} {E}'), ('e', '{D} {L}'), ('e', '{D}/{m}'), ('e', '{D}th {E}'), ('e', '{E} {D}'), ('e', '{D}-{m}-{y}'), ('e', '{D} {E} {y}')]
DS = {'g': ['{w} હીરાને {a} આપ્યા', 'હીરાને {a} આપ્યા {w}', 'હીરાને {w} {a} આપ્યા', '{w} ડીઝલ {a}', 'ડીઝલ {a} {w}', '{w}: ડીઝલ {a}', 'ડીઝલ {a} ({w})'], 'L': ['{w} હીરાને {a} આપ્યા', '{w} ડીઝલ {a}', '{w}: ડીઝલ {a}', '{w}, ડીઝલ {a}'], 'e': ['{w} hira ne {a} aapya', 'hira ne {a} aapya {w}', '{w} diesel {a}', 'diesel {a} {w}']}
DAYS = [D(2026, 12, 25), D(2026, 12, 31), D(2027, 1, 1), D(2027, 1, 3), D(2027, 2, 28), D(2027, 3, 31), D(2027, 4, 7), D(2026, 11, 30), D(2028, 2, 29), D(2027, 8, 16)]
def days(T):
    L = []
    for lg, w in DW:
        for _ in range(int(13 * SC) + 1):
            d = T - day1 * (rnd.randint(1, 198) if rnd.random() < .75 else rnd.randint(-40, 330))
            if d == T:
                continue
            a = rnd.choice([350, 500, 2000, 1450, 12000])
            z = w.format(D=d.day, m=d.month, y=d.year, yy='%02d' % (d.year % 100), G=GU[d.month - 1], E=EN[d.month - 1], L=EL[d.month - 1])
            L.append((rnd.choice(DS[lg]).format(w=z, a=a), (d, a, '{y' in w, T - day1 * 200 <= d <= T)))
    return L
def day_ok(w, g):  # a day of the last 200 days is taken without a question; one further off is right, or it is asked
    d, a, yr, near = w
    if len(g) != 1 or abs(g[0]['a'] - a) > .01:
        return False
    return g[0]['d'] == d.isoformat() and not (near and g[0]['ask']) if near or yr else bool(g[0]['ask']) or g[0]['d'] == d.isoformat()

# ---- 5
MODE = [('', None)] * 3 + [('રોકડ', 'cash'), ('રોકડા', 'cash'), ('કેશ', 'cash'), ('UPI', 'upi'), ('UPI થી', 'upi'), ('ગૂગલ પે', 'upi'), ('ફોન પે થી', 'upi'), ('GPay', 'upi'), ('PhonePe', 'upi'), ('બેંકથી', 'bank'), ('bank થી', 'bank'), ('ચેકથી', 'bank'), ('RTGS', 'bank'), ('NEFT થી', 'bank'), ('યુપીઆઈ થી', 'upi')]
WHO = {'હીરા': 'Hira', 'જીવણ': 'Jivan', 'રમીલા': 'Ramila', 'સવિતા': 'Savita', 'મુકેશ': 'Mukesh'}
def told(T):
    z = rnd.random()
    if z < .25: return T, rnd.choice(['', '', 'આજે', 'આજે'])
    if z < .35: return T - day1, rnd.choice(['ગઈકાલે', 'કાલે'])
    if z < .4: return T - 2 * day1, 'પરમદિવસે'
    if z < .65 and T.day > 1:
        d = T - day1 * rnd.randint(1, T.day - 1)
        return d, rnd.choice(['%d તારીખે', '%d મી તારીખે', 'તારીખ %d ના', '%d તારીખના']) % d.day
    d = T - day1 * rnd.randint(1, 190)
    g = GU[d.month - 1]
    return d, rnd.choice(['%d %s' % (d.day, g), '%d %sે' % (d.day, g), '%d/%d' % (d.day, d.month), '%d/%d/%d' % (d.day, d.month, d.year), '%d-%d-%d' % (d.day, d.month, d.year), '%d %s %d' % (d.day, g, d.year), '%d %sના રોજ' % (d.day, g), '%02d/%02d/%02d' % (d.day, d.month, d.year % 100), 'તા. %d/%d' % (d.day, d.month), '%sની %d તારીખે' % (g, d.day)])
def order(core, m, w):
    return re.sub(r'\s+', ' ', rnd.choice([' ', ' ', ' ', ', ']).join(x for x in rnd.choice([[w, core, m], [core, m, w], [w, m, core], [core, w, m], [w, core, m]]) if x)).strip()
def whole(T):
    k = rnd.choice(['upad', 'upad', 'exp', 'exp', 'pay', 'bill', 'att', 'att1', 'half', 'inc', 'gang'])
    z = rnd.random()
    a = rnd.randint(60, 999) if z < .3 else rnd.randint(1000, 9999) if z < .6 else rnd.randint(10000, 99999) if z < .75 else rnd.choice([100, 200, 300, 500, 700, 1000, 1500, 2000, 2000, 2500, 3000, 5000, 10000, 20000, 50000])
    say = lambda a: rnd.choice([str(a), str(a), str(a), inr(a), '₹%d' % a, '%d રૂપિયા' % a, '%d/-' % a, 'રૂ. %s' % inr(a)])
    (m, mk), (d, w), A, p = rnd.choice(MODE), told(T), say(a), rnd.choice(list(WHO))
    if k == 'upad':
        return order(rnd.choice(['%sને %s ઉપાડ' % (p, A), '%sને %s આપ્યા' % (p, A), '%s ઉપાડ %s' % (p, A), '%s %sને આપ્યા' % (A, p), '%sને ખર્ચી %s' % (p, A)]), m, w), dict(t='upad', a=a, d=d, m=mk, l=WHO[p])
    if k == 'exp':
        c = rnd.choice(['ડીઝલ', 'ચા', 'નાસ્તો', 'પેટ્રોલ', 'પંચર', 'સ્ટેશનરી', 'લાઇટ બિલ', 'રિચાર્જ'])
        return order(rnd.choice(['%s %s' % (c, A), '%s %s' % (A, c), '%sના %s' % (c, A), '%s %s થયા' % (c, A)]), m, w), dict(t='exp', a=a, d=d, m=mk)
    if k == 'pay':
        return order(rnd.choice(['જય અંબેને %s ચૂકવ્યા' % A, 'જય અંબેને %s આપ્યા' % A, '%s જય અંબેને ચૂકવ્યા' % A]), m, w), dict(t='pay', a=a, d=d, m=mk)
    if k == 'bill':
        i, u, c, r = rnd.choice([('સિમેન્ટ', 'થેલી', rnd.randint(10, 500), 380), ('રેતી', 'ગાડી', rnd.randint(1, 9), 8500), ('કપચી', 'ટન', rnd.randint(5, 40), 900), ('ઈંટ', 'નંગ', rnd.randint(500, 9000), 8)])
        A = say(c * r)
        return order(rnd.choice(['જય અંબે %s %d %s %s ઉધાર' % (i, c, u, A), 'જય અંબેનું %s %d %s નું બિલ %s' % (i, c, u, A), '%s %d %s જય અંબે ઉધાર %s' % (i, c, u, A)]), '', w), dict(t='bill', a=c * r, d=d, q=c)
    if k == 'inc':
        return order(rnd.choice(['GETCO માંથી %s આવ્યા' % A, 'ગેટકોના %s જમા થયા' % A]), m if mk != 'cash' else '', w), dict(t='inc', a=a, d=d)
    if k == 'gang':
        return order(rnd.choice(['કાળુને %s ઉપાડ' % A, 'કાળુ ગેંગને %s આપ્યા' % A]), m, w), dict(t='upad', a=a, d=d, m=mk)
    if k == 'att':
        n = rnd.randint(1, 40)
        return order(rnd.choice(['કાળુ %d મજૂર' % n, 'કાળુ ગેંગ %d મજૂર' % n, 'કાળુના %d મજૂર આવ્યા' % n]), '', w), dict(t='att', d=d, ppl=[n])
    if k == 'half':
        return order(rnd.choice(['%s અડધો દિવસ' % p, '%s અડધો' % p, '%s અડધી હાજરી' % p]), '', w), dict(t='att', d=d, half=True, l=WHO[p])
    return order(rnd.choice(['%s હાજર' % p, '%s આવ્યો' % p, '%s આખો દિવસ' % p]), '', w), dict(t='att', d=d, half=False, l=WHO[p])
def whole_ok(w, g):
    if len(g) != 1:
        return False
    r = g[0]
    return (r['t'] == w['t'] or (w['t'], r['t']) == ('upad', 'settle')) and r['d'] == w['d'].isoformat() and abs(r['a'] - w.get('a', r['a'])) < .01 and (not w.get('m') or r['m'] == w['m']) and r['q'] == w.get('q', r['q']) and w.get('l', '') in r['l'] and r['ppl'] == w.get('ppl', r['ppl']) and r['half'] == w.get('half', r['half'])

# ---- 6, on 25 December 2026: (words, [(kind, amount, day, how many questions)])
ONE = [
    ('હીરાને 17 ડિસેમ્બરે 2000 આપ્યા', [('upad', 2000, '2026-12-17', 0)]), ('હીરાને 17 ડિસેમ્બરે 2025 આપ્યા', [('upad', 2025, '2026-12-17', 0)]), ('17 ડિસેમ્બર 2025 હીરાને 500 આપ્યા', [('upad', 500, '2025-12-17', 0)]), ('મુકેશ હાજર 21-8-2026', [('att', 0, '2026-08-21', 0)]), ('17 ડિસેમ્બર 2050 ડીઝલ', [('exp', 2050, '2026-12-17', 0)]),
    ('18 ડિસેમ્બર 2025', []), ('તારીખ જુઓ: 18 Dec 2027', []), ('2024 નવેમ્બરનું ભાડું', [('exp', 2024, '2026-12-25', 0)]), ('જીવણને ખર્ચી 70 તારીખ 21 ના', [('upad', 70, '2026-12-21', 0)]), ('સ્ટેશનરી 63 તા. 26/11 NEFT થી', [('exp', 63, '2026-11-26', 0)]), ('18 તારીખના, UPI થી, હીરાને 500', [('upad', 500, '2026-12-18', 0)]),
    ('ઓક્ટોબર 19: ડીઝલ 2000', [('exp', 2000, '2026-10-19', 0)]), ('ડિસેમ્બર 19, 2025 ડીઝલ 500', [('exp', 500, '2025-12-19', 0)]), ('ડિસેમ્બર 5 થી 9 ડીઝલ 500', [('exp', 500, '2026-12-09', 1)]), ('ડિસેમ્બર 20 થેલી સિમેન્ટ', [('bill', 0, '2026-12-25', 1)]), ('નવેમ્બર 15 ભાડું 5000', [('exp', 5000, '2026-11-15', 0)]), ('મે 500 આપ્યા હીરાને', [('upad', 500, '2026-12-25', 0)]),
    # sizes and parts of a unit are no days
    ('3/4 ઇંચ પાઇપ 500', [('exp', 500, '2026-12-25', 0)]), ('8/10 mm સળિયા 500 કિલો', [('bill', 0, '2026-12-25', 1)]), ('10/12 નો સળિયો 5 નંગ', [('bill', 0, '2026-12-25', 1)]), ('1/2 ટન કપચી 900', [('bill', 900, '2026-12-25', 1)]), ('હીરા 1/2 હાજર', [('att', 0, '2026-12-25', 0)]), ('hira 1/2 day', [('att', 0, '2026-12-25', 0)]), ('3/4 inch pipe 500', [('exp', 500, '2026-12-25', 0)]),
    # English letters: "15 jan" may be fifteen men
    ('kalu 15 jan aavya', [('att', 0, '2026-12-25', 0)]), ('15 jan aavya kalu na', [('att', 0, '2026-12-25', 0)]), ('5 jan diesel 500', [('exp', 500, '2026-01-05', 1)]), ('hira ne 5 jan 500 aapya', [('upad', 500, '2026-01-05', 1)]), ('hira ne 500 upad 5/12', [('upad', 500, '2026-12-05', 0)]), ('17th nov diesel 500', [('exp', 500, '2026-11-17', 0)]), ('dec 25 bag cement', [('bill', 0, '2026-12-25', 1)]), ('12 dec 12 majur kalu', [('att', 0, '2026-12-12', 0)]),
    ('વીજ બિલ 2072 ભર્યું', [('exp', 2072, '2026-12-25', 0)]), ('સિમેન્ટ 101 થેલીનું બિલ 40400 જય અંબે', [('bill', 40400, '2026-12-25', 0)]),
]


def main(p):
    b = stub.chrome(p)
    srv, U = stub.start(DIST, stub.Sheet('mud', SEED))
    c = b.new_context(viewport={'width': 390, 'height': 844}, timezone_id='Asia/Kolkata', locale='en-IN', service_workers='block')
    pg = c.new_page()
    ev = pg.evaluate
    errs = []
    pg.on('pageerror', lambda e: errs.append(str(e)[:300]))
    pg.add_init_script("localStorage.setItem('mj3', JSON.stringify({set:{wel:'off'}}))")

    def at(d):
        now = datetime.datetime(d.year, d.month, d.day, 19, 45, tzinfo=IST)
        stub.CLOCK[0] = int(now.timestamp() * 1000) - int(time.time() * 1000)
        pg.clock.set_fixed_time(now)
    at(DAYS[0])
    pg.goto(U + '/index.html')
    pg.wait_for_function("typeof S!=='undefined' && S.loaded")
    ev("typeof mjwEnd==='function'&&mjwEnd()")
    ev('sheetCloud()')
    pg.fill('#c-url', U + '/exec')
    pg.fill('#c-key', stub.OWNER_KEY)
    pg.click('[data-act="cloud-connect"]')
    pg.wait_for_function("Sync.state==='ok' && S.rec.size>2000", timeout=60000)
    ev('closeAllSheets()')
    ev('(x)=>setSite(x)', 'mxo6yu9v9rqpbo')

    def run(name, L, ok, most=0):
        bad = []
        for i in range(0, len(L), 500):
            part = L[i:i + 500]
            bad += [(q, w, g) for (q, w), g in zip(part, ev(GET, [x[0] for x in part])) if not ok(w, g)]
        for q, w, g in bad[:int(os.environ.get('SHOW', 4))]:
            print('       ', q, '| wanted', str(w)[:150], '|', json.dumps(g, ensure_ascii=False)[:260])
        print('%-52s %6d, %d otherwise' % (name, len(L), len(bad)))
        chk(name, len(bad) <= most, len(bad))
    run('1. counts of goods', counts(), count_ok)
    run('2. amounts of money', amounts(), amount_ok)
    run('3. heads of a crew, and price x count', heads(), heads_ok)
    for T in DAYS:
        at(T)
        run('4. the day of an entry, on ' + T.isoformat(), days(T), day_ok)
    for T in (DAYS[0], D(2027, 1, 5), D(2027, 8, 16)):
        at(T)
        run('5. whole entries, on ' + T.isoformat(), [whole(T) for _ in range(int(2500 * SC))], whole_ok)
    at(DAYS[0])
    print('6. one by one')
    for (q, w), g in zip(ONE, ev(GET, [x[0] for x in ONE])):
        chk(q, [(r['t'], r['a'], r['d'], len(r['ask'])) for r in g] == w, [[(r['t'], r['a'], r['d'], r['ask']) for r in g], w])
    n = ev(GET, ['3/4 ઇંચ પાઇપ 500', 'સળિયા 8/10 mm 500 કિલો 30000'])
    chk('a size stays in the note as it was told', '3/4 ઇંચ' in n[0][0]['n'] and '8/10 mm' in n[1][0]['n'], n)
    chk('no error on the page', not errs, errs)
    b.close()
    srv.shutdown()


with sync_playwright() as p:
    main(p)
print('%d checks passed, %d failed' % (OK[0], len(BAD)))
sys.exit(1 if BAD else 0)
