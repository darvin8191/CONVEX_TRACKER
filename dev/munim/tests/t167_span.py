# t167_span.py <build folder> [how many a day] [seed] : the stretch of days a question is about, asked on many different days of the year.
#  1 a stretch is chosen first, then told in one of many ways; the answer has to name exactly it, and its figure is added up here from the book
#  2 sentences looked at one by one   3 other questions (attendance, goods, advances ...) with the same stretch   4 what must not be taken for a stretch
#  5 entries with days beside them: a day is never an amount, and which day of several is asked   6 a machine's hours of many days in one bill
import sys, os, json, time, datetime, random, re, calendar
from playwright.sync_api import sync_playwright
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
sys.dont_write_bytecode = True
import stub

DIST = os.path.abspath(sys.argv[1])
MANY = int(sys.argv[2]) if len(sys.argv) > 2 else 420
rnd = random.Random(int(sys.argv[3]) if len(sys.argv) > 3 else 167)
IST = datetime.timezone(datetime.timedelta(hours=5, minutes=30))
SEED = json.load(open(os.path.join(HERE, 'seed.json'), encoding='utf-8'))
S0 = 'mxo6yu9v9rqpbo'
OK, BAD = [0], []


def chk(name, cond, got=''):
    if cond:
        OK[0] += 1
    else:
        BAD.append(name)
        print('FAIL', name.replace('\n', ' / '), '|', json.dumps(got, ensure_ascii=False)[:600])


D = datetime.date
day1 = datetime.timedelta(days=1)
iso = D.isoformat
DAYS = [D(2026, 12, 25), D(2026, 12, 31), D(2027, 1, 1), D(2027, 1, 3), D(2027, 2, 28), D(2027, 3, 31), D(2027, 4, 1), D(2027, 4, 7), D(2026, 12, 1), D(2026, 11, 30), D(2026, 10, 10), D(2028, 2, 29)]
EN = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
GU = ['જાન્યુઆરી', 'ફેબ્રુઆરી', 'માર્ચ', 'એપ્રિલ', 'મે', 'જૂન', 'જુલાઈ', 'ઓગસ્ટ', 'સપ્ટેમ્બર', 'ઓક્ટોબર', 'નવેમ્બર', 'ડિસેમ્બર']
HI = ['जनवरी', 'फरवरी', 'मार्च', 'अप्रैल', 'मई', 'जून', 'जुलाई', 'अगस्त', 'सितंबर', 'अक्टूबर', 'नवंबर', 'दिसंबर']
LA = ['january', 'february', 'march', 'april', 'may', 'june', 'july', 'august', 'september', 'october', 'november', 'december']
WD = ['સોમવાર', 'મંગળવાર', 'બુધવાર', 'ગુરુવાર', 'શુક્રવાર', 'શનિવાર', 'રવિવાર']

last = lambda y, m: D(y, m, calendar.monthrange(y, m)[1])
def mon(d, k):  # the first of the month k months away
    n = d.year * 12 + d.month - 1 + k
    return D(n // 12, n % 12 + 1, 1)
def back(d, k):  # the same day k months before, or that month's last
    f = mon(d, -k)
    return D(f.year, f.month, min(d.day, last(f.year, f.month).day))

BOOK = [r for r in SEED if r.get('d') and not r.get('x')]
FIRST = min(D.fromisoformat(r['d']) for r in BOOK if r['t'] not in ('site', 'payer', 'party', 'lab', 'gang', 'set'))
def paid(f, t):
    return sum(r['a'] for r in BOOK if r['t'] in ('exp', 'pay', 'upad', 'settle') and r.get('s') == S0 and iso(f) <= r['d'] <= iso(t))
def inr(v):
    s = str(int(v + 0.5))
    return '₹' + re.sub(r'(?<=\d)(?=(\d\d)*\d\d\d$)', ',', s)
def name(f, t, T, since=False):  # as the card has to name it
    dd = lambda d, y: '%02d %s' % (d.day, EN[d.month - 1]) + (' %d' % d.year if y else '')
    if since:
        return dd(f, f.year != T.year) + ' થી આજ સુધી'
    if f.day == 1 and t == last(t.year, t.month):
        a, b = '%s %d' % (EN[f.month - 1], f.year), '%s %d' % (EN[t.month - 1], t.year)
        return a if a == b else a + ' થી ' + b
    y = f.year != T.year or t.year != T.year
    return dd(f, y) if f == t else dd(f, y) + ' થી ' + dd(t, y)


def cases(T):
    """One stretch, one way to tell it: (kind, words, language, first day, last day, runs up to today)."""
    pick = rnd.choice
    k = rnd.randrange(28)
    s = T - day1 * rnd.randrange(0, 364)
    e = s + day1 * rnd.randrange(1, 358)
    if 29 in (s.day, e.day) and 2 in (s.month, e.month):
        return None
    g, h = GU[s.month - 1], GU[e.month - 1]
    if k in (0, 1, 2):  # two dates, two months
        if (s.month, s.day) == (e.month, e.day):
            return None
        f = pick(['{a} {g} થી {b} {h}', '{a} {g}થી {b} {h} સુધી', '{a} {g} થી {b} {h} સુધીમાં', '{a} {g} થી {b} {h} વચ્ચે', '{a} {g} અને {b} {h} વચ્ચે', '{a} {g} - {b} {h}', '{a} {g} થી લઈને {b} {h} સુધી', '{a}/{m} થી {b}/{n}', '{a}/{m}થી {b}/{n} સુધી', '{a}-{m} થી {b}-{n}', '{a}મી {g}થી {b}મી {h}'])
        return 'two', f.format(a=s.day, b=e.day, g=g, h=h, m=s.month, n=e.month), 'gu', s, e, 0
    if k in (3, 4, 5):  # the month told once
        a, b = sorted(rnd.sample(range(1, 29), 2))
        m0 = T.replace(day=1) if rnd.random() < 0.5 else mon(T, -rnd.randrange(1, 12))
        if rnd.random() < 0.25:
            b = last(m0.year, m0.month).day
        s, e = m0.replace(day=a), m0.replace(day=b)
        if s > T or a == b or b == 29:
            return None
        g = GU[m0.month - 1]
        w = {'gu': ['{a} થી {b} {g}', '{a}-{b} {g}', '{g}ની {a} થી {b} તારીખ', '{g}માં {a} થી {b} તારીખ', '{g} {a} થી {b} તારીખ', '{a} {g}થી {b} તારીખ સુધી', '{a} થી {b} {g} વચ્ચે', '{a} અને {b} {g} વચ્ચે', '{g} મહિનાની {a} થી {b} તારીખ', '{g}ની {a} તારીખથી {b} તારીખ સુધી'],
             'hi': ['{a} से {b} {i}', '{a} {i} से {b} {i} तक'], 'la': ['{a} thi {b} {l}', '{a} {l} thi {b} {l}', '{a} {l} thi {b} {l} sudhi'], 'en': ['from {a} to {b} {l}', 'between {a} and {b} {l}', 'from {a} {l} to {b} {l}', '{l} {a} to {b}']}
        t = pick(['gu', 'gu', 'gu', 'hi', 'la', 'en'])
        return 'one month', pick(w[t]).format(a=a, b=b, g=g, i=HI[m0.month - 1], l=LA[m0.month - 1]), t, s, e, 0
    if k in (6, 7):  # with the years
        s = D(rnd.choice([2025, 2026, 2027]), rnd.randrange(1, 13), rnd.randrange(1, 29))
        e = s + day1 * rnd.randrange(1, 500)
        if (e.month, e.day) == (2, 29):
            return None
        f = pick(['{a} {g} {y} થી {b} {h} {z}', '{a} {g} {y}થી {b} {h} {z} સુધી', '{a}/{m}/{y} થી {b}/{n}/{z}', '{a}/{m}/{p} થી {b}/{n}/{q}', '{a}-{m}-{y} થી {b}-{n}-{z}'])
        return 'years', f.format(a=s.day, b=e.day, g=GU[s.month - 1], h=GU[e.month - 1], m=s.month, n=e.month, y=s.year, z=e.year, p=s.year % 100, q=e.year % 100), 'gu', s, e, 0
    if k in (8, 9):  # dates without a month
        s = T - day1 * rnd.randrange(0, 27)
        if s.day > 28:
            return None
        e = s + day1 * rnd.randrange(1, 27)
        if e.day == s.day:
            return None
        if s == T:  # begins today: the one that is over is meant (but "25 થી 31 તારીખ" is of this month where the last one had no 31st)
            w, a0 = e.day, back(T, 1)
            n = a0 if w > a0.day else mon(a0, 1)
            if w <= last(n.year, n.month).day:
                s, e = a0, D(n.year, n.month, w)
        elif e.day > 28 and e.month != s.month:
            return None
        w = {'gu': ['{a} થી {b} તારીખ', '{a} તારીખથી {b} તારીખ', '{a} તારીખથી {b} તારીખ સુધી', 'તારીખ {a} થી {b}', '{a} તારીખ થી {b} તારીખ સુધીમાં', '{a} અને {b} તારીખ વચ્ચે', '{a}-{b} તારીખ'], 'hi': ['{a} से {b} तारीख', '{a} तारीख से {b} तारीख तक'], 'la': ['{a} thi {b} tarikh', '{a} tarikh thi {b} tarikh sudhi']}
        t = pick(['gu', 'gu', 'gu', 'hi', 'la'])
        f = pick(w[t])
        if f == '{a}-{b} તારીખ' and e.day <= 12:  # "6-7 તારીખ" may be the 6th of July as well
            return None
        return 'dates', f.format(a=s.day, b=e.day), t, s, e, 0
    if k in (10, 11):  # of this month, of the last one
        a, b = sorted(rnd.sample(range(1, 32), 2))
        p = rnd.randrange(2)
        m0 = mon(T, -p)
        L = last(m0.year, m0.month).day
        s, e = m0.replace(day=min(a, L)), m0.replace(day=min(b, L))
        if a > L or s > T or s == e:
            return None
        w = {'gu': [['આ મહિનાની {a} થી {b} તારીખ', 'આ મહિને {a} થી {b} તારીખ', 'આ મહિનાની {a} તારીખથી {b} તારીખ સુધી', '{a} થી {b} તારીખ આ મહિને'], ['ગયા મહિનાની {a} થી {b} તારીખ', 'ગયા મહિને {a} થી {b} તારીખ', 'ગયા મહિનાની {a} તારીખથી {b} તારીખ સુધી']], 'hi': [['इस महीने की {a} से {b} तारीख'], ['पिछले महीने की {a} से {b} तारीख']]}
        t = pick(['gu', 'gu', 'gu', 'hi'])
        return 'this / last month', pick(w[t][p]).format(a=a, b=b), t, s, e, 0
    if k in (12, 13):  # up to a day
        r = rnd.random()
        if r < 0.5:  # a day of a month
            if s < FIRST or (s.month == T.month and s.year != T.year):  # a day of this month is this year's, also when it is still to come
                return None
            t = pick(['gu', 'gu', 'hi', 'la', 'en'])
            w = {'gu': ['{a} {g} સુધી', '{a} {g} સુધીમાં', '{a}/{m} સુધી', '{a} {g} સુધીનો'], 'hi': ['{a} {i} तक'], 'la': ['{a} {l} sudhi'], 'en': ['till {a} {l}', 'up to {a} {l}']}
            return 'till', pick(w[t]).format(a=s.day, g=g, m=s.month, i=HI[s.month - 1], l=LA[s.month - 1]), t, FIRST, s, 0
        if r < 0.75:  # a date alone: from the first of its month
            s = T - day1 * rnd.randrange(0, 14)
            if s.day > 28 or s.day == 1:
                return None
            return 'till', pick(['{a} તારીખ સુધી', 'તારીખ {a} સુધી', '{a}મી તારીખ સુધી']).format(a=s.day), 'gu', s.replace(day=1), s, 0
        m0 = mon(T, -rnd.randrange(1, 11))
        if m0 < FIRST:
            return None
        return 'till', GU[m0.month - 1] + pick([' સુધી', ' મહિના સુધી', ' સુધીમાં']), 'gu', FIRST, last(m0.year, m0.month), 0
    if k in (14, 15):  # since a day
        r = rnd.random()
        if r < 0.5:
            t = pick(['gu', 'gu', 'hi', 'la', 'en'])
            w = {'gu': ['{a} {g}થી', '{a} {g} થી', '{a} {g}થી આજ સુધી', '{a} {g} થી અત્યાર સુધી', '{a}/{m} થી આજ સુધી', '{a} {g} થી લઈને આજ સુધી'], 'hi': ['{a} {i} से', '{a} {i} से अब तक'], 'la': ['{a} {l} thi', '{a} {l} thi aaj sudhi'], 'en': ['since {a} {l}', 'from {a} {l} to today']}
            if t == 'en' and s == T:
                return None
            return 'since', pick(w[t]).format(a=s.day, g=g, m=s.month, i=HI[s.month - 1], l=LA[s.month - 1]), t, s, T, t != 'en'
        if r < 0.75:
            s = T - day1 * rnd.randrange(0, 27)
            if s.day > 28:
                return None
            return 'since', pick(['{a} તારીખથી', '{a} તારીખ થી આજ સુધી', '{a}મી તારીખથી']).format(a=s.day), 'gu', s, T, 1
        m0 = mon(T, -rnd.randrange(1, 12))
        if m0.month == 5:
            return 'since', 'મે મહિનાથી', 'gu', m0, T, 1
        return 'since', GU[m0.month - 1] + pick(['થી', ' થી', ' મહિનાથી', 'થી અત્યાર સુધી']), 'gu', m0, T, 1
    if k == 16:  # after, before
        t = pick(['gu', 'gu', 'hi', 'la', 'en'])
        z = dict(a=s.day, g=g, m=s.month, i=HI[s.month - 1], l=LA[s.month - 1])
        if rnd.random() < 0.5:
            if s + day1 > T:
                return None
            return 'after', pick({'gu': ['{a} {g} પછી', '{a} {g} બાદ', '{a} {g}થી પછી', '{a}/{m} પછી'], 'hi': ['{a} {i} के बाद'], 'la': ['{a} {l} pachi', '{a} {l} pachhi'], 'en': ['after {a} {l}']}[t]).format(**z), t, s + day1, T, 1
        if s - day1 < FIRST:
            return None
        return 'before', pick({'gu': ['{a} {g} પહેલાં', '{a} {g} પહેલા', '{a} {g}થી પહેલાં', '{a}/{m} પહેલાં'], 'hi': ['{a} {i} से पहले'], 'la': ['{a} {l} pahela'], 'en': ['before {a} {l}']}[t]).format(**z), t, FIRST, s - day1, 0
    if k in (17, 18):  # months
        a = mon(T, -rnd.randrange(0, 12))
        b = mon(a, rnd.randrange(1, 11))
        g, h = GU[a.month - 1], GU[b.month - 1]
        r = rnd.random()
        if r < 0.5:
            return 'months', pick(['{g} થી {h}', '{g}થી {h}', '{g}થી {h} સુધી', '{g} થી {h} મહિના સુધી']).format(g=g, h=h), 'gu', a, last(b.year, b.month), 0
        if r < 0.6:
            b = mon(a, 1)
            return 'months', '%s અને %sમાં' % (g, GU[b.month - 1]), 'gu', a, last(b.year, b.month), 0
        b = D(pick([2025, 2026, 2027]), b.month, 1)
        return 'months', pick(['{h} {y} માં', '{h} {y}', '{h} {y} નો']).format(h=GU[b.month - 1], y=b.year), 'gu', b, last(b.year, b.month), 0
    if k == 19:  # years
        y = pick([2025, 2026])
        if rnd.random() < 0.5:
            return 'years', pick(['{y}-{z} માં', '{y}-{z}માં', 'વર્ષ {y}-{z} માં', 'નાણાકીય વર્ષ {y}-{z} માં', '{y}-20{z} માં', '{y}-{z} ના વર્ષમાં']).format(y=y, z=(y + 1) % 100), 'gu', D(y, 4, 1), D(y + 1, 3, 31), 0
        return 'years', pick(['{y} માં', '{y}માં', 'વર્ષ {y} માં', '{y} ના વર્ષમાં', 'સાલ {y} માં']).format(y=y), 'gu', D(y, 1, 1), D(y, 12, 31), 0
    if k in (20, 21):  # the last so many
        n = rnd.randrange(1, 13)
        w = ['', 'એક', 'બે', 'ત્રણ', 'ચાર', 'પાંચ', 'છ', 'સાત', 'આઠ', 'નવ', 'દસ', None, 'બાર'][n]
        x = w if w and rnd.random() < 0.5 else str(n)
        r = rnd.random()
        if r < 0.5:
            return 'last', pick(['છેલ્લા %s મહિનામાં', 'છેલ્લા %s મહિનાનો', 'છેલ્લા %s મહિના']) % x, 'gu', back(T, n) + day1, T, 0
        if r < 0.85:
            return 'last', pick(['છેલ્લા %s અઠવાડિયામાં', 'છેલ્લા %s અઠવાડિયાનો']) % x, 'gu', T - day1 * (7 * n - 1), T, 0
        return 'last', pick(['છેલ્લા એક વર્ષમાં', 'છેલ્લા 1 વર્ષનો']), 'gu', back(T, 12) + day1, T, 0
    if k == 22:  # days of the week
        s = T - day1 * rnd.randrange(0, 7)
        r = rnd.random()
        if r < 0.3:
            return 'week', WD[s.weekday()] + pick(['થી', 'થી આજ સુધી', ' થી અત્યાર સુધી']), 'gu', s, T, 1
        e = s + day1 * rnd.randrange(1, 7)
        a, b = WD[s.weekday()], WD[e.weekday()]
        return 'week', pick(['{a}થી {b}', '{a} થી {b} સુધી', '{x} થી {y}', '{x}થી {y} સુધી']).format(a=a, b=b, x=a[:-3], y=b[:-3]), 'gu', s, e, 0
    if k in (24, 25):  # a part of a month
        p = rnd.randrange(0, 12)
        m0 = mon(T, -p)
        L = last(m0.year, m0.month).day
        nm = [GU[m0.month - 1] + 'ના'] + (['આ મહિનાના', 'મહિનાના'] if p == 0 else ['ગયા મહિનાના'] if p == 1 else [])
        a, b, w = pick([(1, 7, 'પહેલા અઠવાડિયામાં'), (8, 14, 'બીજા અઠવાડિયામાં'), (15, 21, 'ત્રીજા અઠવાડિયામાં'), (22, 28, 'ચોથા અઠવાડિયામાં'), (L - 6, L, 'છેલ્લા અઠવાડિયામાં'), (1, 15, 'પહેલા પખવાડિયામાં'), (16, L, 'બીજા પખવાડિયામાં'), (1, 15, 'પહેલા પંદર દિવસમાં'), (1, 10, 'પહેલા 10 દિવસમાં'), (1, 5, 'શરૂઆતના પાંચ દિવસમાં'), (L - 9, L, 'છેલ્લા 10 દિવસમાં'), (L - 4, L, 'છેલ્લા પાંચ દિવસનો')])
        if m0.replace(day=a) > T:
            return None
        return 'part of a month', pick(nm) + ' ' + w, 'gu', m0.replace(day=a), m0.replace(day=b), 0
    if k == 26:  # the week or the year told beside it
        if rnd.random() < 0.5:
            w1 = T - day1 * (T.weekday() + 7)
            a, b = sorted(rnd.sample(range(7), 2))
            return 'beside it', pick(['ગયા અઠવાડિયે %sથી %s', 'ગયા અઠવાડિયાના %sથી %s સુધી']) % (WD[a], WD[b]), 'gu', w1 + a * day1, w1 + b * day1, 0
        m, r = rnd.randrange(1, 13), rnd.random()
        y = T.year - 1
        if r < 0.4:
            return 'beside it', 'ગયા વર્ષે %sમાં' % GU[m - 1], 'gu', D(y, m, 1), last(y, m), 0
        if r < 0.7:
            return 'beside it', '%d ના %sમાં' % (y, GU[m - 1]), 'gu', D(y, m, 1), last(y, m), 0
        if m > 9:
            return None
        n = rnd.randrange(m + 1, 13)
        return 'beside it', 'ગયા વર્ષે %sથી %s સુધી' % (GU[m - 1], GU[n - 1]), 'gu', D(y, m, 1), last(y, n), 0
    if k == 27:  # the days in words
        N = ['', 'એક', 'બે', 'ત્રણ', 'ચાર', 'પાંચ', 'છ', 'સાત', 'આઠ', 'નવ', 'દસ', 'અગિયાર', 'બાર', 'તેર', 'ચૌદ', 'પંદર', 'સોળ', 'સત્તર', 'અઢાર', 'ઓગણીસ', 'વીસ']
        O = {1: 'પહેલી', 2: 'બીજી', 3: 'ત્રીજી', 5: 'પાંચમી', 10: 'દસમી', 15: 'પંદરમી', 20: 'વીસમી'}
        m0 = mon(T, -rnd.randrange(1, 11))
        a, b = sorted(rnd.sample(range(1, 21), 2))
        g = GU[m0.month - 1]
        if rnd.random() < 0.4:
            a, b = sorted(rnd.sample(list(O), 2))
            return 'in words', '%s %sથી %s %s સુધી' % (O[a], g, O[b], g), 'gu', m0.replace(day=a), m0.replace(day=b), 0
        return 'in words', pick(['{a} થી {b} {g}', '{a} {g}થી {b} {g} સુધી', '{g}ની {a} થી {b} તારીખ']).format(a=N[a], b=N[b], g=g), 'gu', m0.replace(day=a), m0.replace(day=b), 0
    # yesterday, last month, last week: up to them, since them
    m1, w1 = mon(T, -1), T - day1 * (T.weekday() + 7)
    y0 = T.year - (T.month < 4) - 1
    return ('rel',) + pick([
        ('ગઈકાલ સુધી', 'gu', FIRST, T - day1, 0), ('ગઈકાલથી', 'gu', T - day1, T, 1), ('પરમ દિવસ સુધી', 'gu', FIRST, T - 2 * day1, 0), ('પરમ દિવસથી આજ સુધી', 'gu', T - 2 * day1, T, 1),
        ('ગયા મહિના સુધી', 'gu', FIRST, last(m1.year, m1.month), 0), ('ગયા મહિનાથી', 'gu', m1, T, 1), ('ગયા મહિનાથી અત્યાર સુધી', 'gu', m1, T, 1), ('ગયા મહિના પહેલાં', 'gu', FIRST, m1 - day1, 0),
        ('ગયા અઠવાડિયા સુધી', 'gu', FIRST, w1 + 6 * day1, 0), ('ગયા અઠવાડિયાથી', 'gu', w1, T, 1), ('આ મહિના પહેલાં', 'gu', FIRST, T.replace(day=1) - day1, 0), ('ગયા વર્ષથી', 'gu', D(y0, 4, 1), T, 1), ('આ મહિના સુધી', 'gu', FIRST, last(T.year, T.month), 0)])


# looked at one by one, asked on 25 December 2026: (the question, the first day, the last day, runs up to today)
d = lambda m, x, y=2026: D(y, m, x)
ONE = [
    ('1 થી 31 ડિસેમ્બર કેટલો ખર્ચ થયો?', d(12, 1), d(12, 31), 0),  # the one that was wrong in 1.6.6: 31 Dec 2025 to 1 Dec 2026
    ('1 ડિસેમ્બરથી 31 ડિસેમ્બર સુધીનો ખર્ચ', d(12, 1), d(12, 31), 0), ('1 ડિસેમ્બરથી 31 ડિસેમ્બર સુધી ખર્ચ બતાવો', d(12, 1), d(12, 31), 0),
    ('1 એપ્રિલ થી 31 માર્ચ કેટલો ખર્ચ થયો?', d(4, 1), d(3, 31, 2027), 0), ('એપ્રિલ થી માર્ચ કેટલો ખર્ચ થયો?', d(4, 1), d(3, 31, 2027), 0),
    ('1 જાન્યુઆરી થી 31 ડિસેમ્બર કેટલો ખર્ચ થયો?', d(1, 1), d(12, 31), 0), ('ઓક્ટોબર થી જાન્યુઆરી કેટલો ખર્ચ થયો?', d(10, 1), d(1, 31, 2027), 0),
    ('1 થી 31 તારીખ કેટલો ખર્ચ થયો?', d(12, 1), d(12, 31), 0), ('20 થી 30 તારીખ કેટલો ખર્ચ થયો?', d(12, 20), d(12, 30), 0), ('25 થી 5 તારીખ કેટલો ખર્ચ થયો?', d(11, 25), d(12, 5), 0),
    ('1 થી 31 નવેમ્બર કેટલો ખર્ચ થયો?', d(11, 1), d(11, 30), 0), ('1/12 થી 31/12 કેટલો ખર્ચ થયો?', d(12, 1), d(12, 31), 0), ('1-12 થી 15-12 કેટલો ખર્ચ થયો?', d(12, 1), d(12, 15), 0),
    ('આ મહિનાની 1 થી 15 તારીખ કેટલો ખર્ચ થયો?', d(12, 1), d(12, 15), 0), ('ગયા મહિનાની 20 થી 30 તારીખ કેટલો ખર્ચ થયો?', d(11, 20), d(11, 30), 0),
    ('ગયા મહિનાની 25 તારીખથી આ મહિનાની 5 તારીખ સુધી કેટલો ખર્ચ થયો?', d(11, 25), d(12, 5), 0), ('1 થી 15 તારીખ સુધી નવેમ્બરમાં કેટલો ખર્ચ થયો?', d(11, 1), d(11, 15), 0),
    ('15 ડિસેમ્બર સુધી કેટલો ખર્ચ થયો?', FIRST, d(12, 15), 0), ('31 ડિસેમ્બર સુધી કેટલો ખર્ચ થયો?', FIRST, d(12, 31), 0), ('15 ડિસેમ્બર પહેલાં કેટલો ખર્ચ થયો?', FIRST, d(12, 14), 0),
    ('15 તારીખ સુધી કેટલો ખર્ચ થયો?', d(12, 1), d(12, 15), 0), ('31 તારીખ સુધી કેટલો ખર્ચ થયો?', d(12, 1), d(12, 31), 0), ('નવેમ્બર મહિનાની 15 તારીખ સુધી કેટલો ખર્ચ થયો?', d(11, 1), d(11, 15), 0),
    ('નવેમ્બરમાં 15 તારીખ પછી કેટલો ખર્ચ થયો?', d(11, 16), d(11, 30), 0), ('15 ડિસેમ્બર પછી કેટલો ખર્ચ થયો?', d(12, 16), d(12, 25), 1), ('15 ડિસેમ્બરથી કેટલો ખર્ચ થયો?', d(12, 15), d(12, 25), 1),
    ('પહેલી તારીખથી આજ સુધી કેટલો ખર્ચ થયો?', d(12, 1), d(12, 25), 1), ('1 તારીખથી કેટલો ખર્ચ થયો?', d(12, 1), d(12, 25), 1), ('એપ્રિલથી અત્યાર સુધી કેટલો ખર્ચ થયો?', d(4, 1), d(12, 25), 1),
    ('31 ડિસેમ્બરે કેટલો ખર્ચ થયો?', d(12, 31, 2025), d(12, 31, 2025), 0), ('31 તારીખે કેટલો ખર્ચ થયો?', d(10, 31), d(10, 31), 0), ('28 તારીખે કેટલો ખર્ચ થયો?', d(11, 28), d(11, 28), 0), ('15 ડિસેમ્બરે કેટલો ખર્ચ થયો?', d(12, 15), d(12, 15), 0),
    ('ડિસેમ્બર 2025 માં કેટલો ખર્ચ થયો?', d(12, 1, 2025), d(12, 31, 2025), 0), ('ગયા વર્ષે ડિસેમ્બરમાં કેટલો ખર્ચ થયો?', d(12, 1, 2025), d(12, 31, 2025), 0), ('આ વર્ષે એપ્રિલથી ડિસેમ્બર સુધી કેટલો ખર્ચ થયો?', d(4, 1), d(12, 31), 0),
    ('ડિસેમ્બર અને જાન્યુઆરીમાં કેટલો ખર્ચ થયો?', d(12, 1), d(1, 31, 2027), 0), ('આ અઠવાડિયે સોમવારથી શનિવાર કેટલો ખર્ચ થયો?', d(12, 21), d(12, 26), 0),
    ('01.04.2026 થી 31.03.2027 કેટલો ખર્ચ થયો?', d(4, 1), d(3, 31, 2027), 0), ('expense from 1/12/26 to 15/12/26', d(12, 1), d(12, 15), 0), ('1 se 31 december kitna kharcha hua', d(12, 1), d(12, 31), 0), ('1 dec thi 31 dec ketlo kharch thayo', d(12, 1), d(12, 31), 0),
    ('15 दिसंबर से पहले कितना खर्च हुआ', FIRST, d(12, 14), 0), ('expense since 15 december?', d(12, 15), d(12, 25), 0),
]
# the same stretch in other questions, asked on 25 December 2026: what the title has to begin with, and to end with
MORE = [
    ('15 નવેમ્બર થી 31 ડિસેમ્બર કેટલી હાજરી?', 'હાજરી: 15 Nov થી 31 Dec'), ('હીરા 1 થી 31 ડિસેમ્બર કેટલા દિવસ હાજર?', 'TEST Hira (કડિયો): Dec 2026'), ('1 થી 31 ડિસેમ્બર સિમેન્ટ કેટલી આવી?', 'સિમેન્ટ: Dec 2026'),
    ('1 થી 31 ડિસેમ્બર કોણે કેટલો ઉપાડ લીધો?', 'ઉપાડ: Dec 2026'), ('15 ડિસેમ્બર પછી હીરાની કેટલી હાજરી?', 'TEST Hira (કડિયો): 16 Dec થી આજ સુધી'), ('15 ડિસેમ્બર સુધી હીરાનો કેટલો ઉપાડ થયો?', 'TEST Hira (કડિયો): ઉપાડ 01 Apr થી 15 Dec'),
    ('1 થી 15 ડિસેમ્બર કેટલા પૈસા આવ્યા?', 'આવક: 01 Dec થી 15 Dec'), ('1 થી 15 ડિસેમ્બરમાં કોને કેટલા આપ્યા?', 'કોને આપ્યા: 01 Dec થી 15 Dec'), ('રેતી 1 થી 15 ડિસેમ્બર કેટલી ગાડી આવી?', 'રેતી: 01 Dec થી 15 Dec'),
    ('JCB 1 થી 31 ડિસેમ્બર કેટલા કલાક ચાલ્યું?', 'JCB: કલાક, Dec 2026'), ('1 થી 31 ડિસેમ્બર કેટલી OT થઈ?', 'ઓવરટાઇમ, Dec 2026'), ('1 થી 31 ડિસેમ્બર કેટલા દિવસ કામ બંધ રહ્યું?', 'કામ બંધ રહેલા દિવસ: 01 Dec થી 25 Dec'),
    ('કાળુને ગયા મહિનાથી કેટલો ઉપાડ આપ્યો?', 'TEST ખોદકામ — કાળુ: ઉપાડ 01 Nov થી આજ સુધી'), ('1 ડિસેમ્બરથી સિમેન્ટ કેટલી થેલી આવી?', 'સિમેન્ટ: 01 Dec થી આજ સુધી'), ('25 નવેમ્બરથી 5 ડિસેમ્બર સુધી હીરાની હાજરી કેટલી?', 'TEST Hira (કડિયો): 25 Nov થી 05 Dec'),
    ('15 ડિસેમ્બર સુધી', 'ખર્ચ: 01 Apr થી 15 Dec'), ('15 ડિસેમ્બર', 'દિવસનો સાર: 15 Dec'), ('આજે, 25 Dec', 'દિવસનો સાર: આજે'), ('ડિસેમ્બરમાં કેટલો ખર્ચ થયો?', 'ખર્ચ: Dec 2026'), ('છેલ્લા 10 દિવસમાં કેટલો ખર્ચ થયો?', 'ખર્ચ: છેલ્લા 10 દિવસ'),
]
# no stretch at all, or one that an entry must not swallow: (words, the entries they make: kind, amount, day, how many questions), or None: no entry
NOT = [
    ('હીરા 20 થી 25 ડિસેમ્બર હાજર', [('att', 0, '2026-12-%d' % x, 0) for x in range(20, 26)]), ('હીરાને 1 થી 15 ડિસેમ્બર ના 5000 આપ્યા', [('upad', 5000, '2026-12-15', 1)]), ('1 થી 15 ડિસેમ્બર નું ભાડું 15000 આપ્યું', [('exp', 15000, '2026-12-15', 1)]),
    ('15 તારીખે 20 થેલી સિમેન્ટ આવી', [('bill', 0, '2026-12-15', 1)]), ('હીરા 15 તારીખથી રજા પર છે', [('att', 0, '2026-12-15', 1)]), ('15 ડિસેમ્બર સુધીનો હિસાબ કરી દીધો, હીરાને 5000 આપ્યા', [('upad', 5000, '2026-12-15', 0)]),
    ('નવેમ્બર સુધીનો હિસાબ ચૂકવ્યો 12000 હીરાને', [('settle', 12000, '2026-12-25', 0)]), ('2 મહિનાનું ભાડું 10000 આપ્યું', [('exp', 10000, '2026-12-25', 0)]), ('છેલ્લા 2 મહિનાનું ભાડું 10000 આપ્યું', [('exp', 10000, '2026-12-25', 0)]), ('2025-26 નું ભાડું 5000', [('exp', 5000, '2026-12-25', 0)]),
    # the year told at the start of a line stays with the date (1.6.6 wrote 15 Dec 2026)
    ('15-12-2025 ડીઝલ 2000', [('exp', 2000, '2025-12-15', 0)]), ('15.12.25 ડીઝલ 2000', [('exp', 2000, '2025-12-15', 0)]), ('15/12/2025 ડીઝલ 2000', [('exp', 2000, '2025-12-15', 0)]), ('15-12 ડીઝલ 2000', [('exp', 2000, '2026-12-15', 0)]), ('15.12 ડીઝલ 2000', [('exp', 2000, '2026-12-15', 0)]),
    ('5 તારીખ સુધી ભાડું ભરવાનું છે', None), ('31 ડિસેમ્બર સુધીમાં ટેન્ડર ભરવાનું છે', None), ('કાળુ 15 તારીખથી કામ પર આવશે', None), ('15 તારીખ સુધી હીરાના કેટલા બાકી?', None), ('15 તારીખે 20 થેલી કોણે આપી?', None), ('2025 થી વધારે કોને આપ્યા?', None),
    # a new wage from a day of a month is no money given (1.6.6: an advance of ₹700, ready)
    ('1 જાન્યુઆરી 2027 થી હીરાનો રોજ 700', None), ('1 જાન્યુઆરીથી હીરાનો રોજ 700', None), ('હીરાનો રોજ 1 ડિસેમ્બરથી 700 કરી દો', None), ('1/1/2027 થી હીરાનો રોજ 700', None), ('આવતા મહિનાથી હીરાનો રોજ 700', None), ('હીરાને 1 ડિસેમ્બરથી 700 રોજે રાખ્યો', None), ('1 january thi hira no roj 700', None),
    ('1 ડિસેમ્બરે હીરાને 700 આપ્યા', [('upad', 700, '2026-12-01', 0)]),
]

# entries with days beside them, looked at one by one (25 December 2026, a Friday): (words, [(kind, amount, day, how many questions)])
D12 = lambda a, b, n=0: [('att', 0, '2026-12-%02d' % x, n) for x in range(a, b + 1)]
DAYSIN = [
    # the postposition stands on the month's name: the day is a day (1.6.6 made ₹15 of it, and wrote the rest under today)
    ('15 ડિસેમ્બરથી હીરાને 500 ઉપાડ', [('upad', 500, '2026-12-15', 1)]), ('20મી ડિસેમ્બરથી હીરાને 500', [('upad', 500, '2026-12-20', 1)]), ('20 ડિસેમ્બરવાળું ડીઝલ 2000', [('exp', 2000, '2026-12-20', 0)]),
    ('20 ડિસેમ્બરથી વીજ મીટર ભાડું 500', [('exp', 500, '2026-12-20', 1)]), ('1 નવેમ્બરથી 30 નવેમ્બર ભાડું 15000', [('exp', 15000, '2026-11-30', 1)]), ('1 થી 15 ડિસેમ્બરનું ડીઝલ 12000', [('exp', 12000, '2026-12-15', 1)]),
    ('1 ડિસેમ્બરથી 15 ડિસેમ્બરનું ડીઝલ 12000', [('exp', 12000, '2026-12-15', 1)]), ('15 ડિસેમ્બરથી 20 ડિસેમ્બર રેતી 5 ગાડી આવી', [('bill', 0, '2026-12-20', 2)]), ('15 ડિસેમ્બર 2025થી હીરાને 500 ઉપાડ', [('upad', 500, '2025-12-15', 1)]),
    # a price or a wage from a day: no entry
    ('15 ડિસેમ્બરથી JCB 1200 ના ભાવે', []), ('1 જાન્યુઆરીથી JCB નો ભાવ 1300', []), ('હીરાને 1 જાન્યુઆરીથી 700 રોજ', []),
    # the days of men: every day is written out, up to ten of them; else it is asked
    ('5 ડિસેમ્બરથી 10 ડિસેમ્બર સુધી હીરા હાજર', D12(5, 10)), ('5 થી 10 ડિસેમ્બર હીરા હાજર', D12(5, 10)), ('20 ડિસેમ્બરથી હીરા રજા પર', D12(20, 25)), ('20 ડિસેમ્બરથી 24 ડિસેમ્બર હીરા રજા પર', D12(20, 24)),
    ('20 તારીખથી હીરા આવ્યો નથી', D12(20, 25)), ('20 ડિસેમ્બરથી હીરા આવ્યો નથી', D12(20, 25)), ('20 ડિસેમ્બરથી 22 ડિસેમ્બર કાળુ ગેંગ 12 મજૂર', D12(20, 22)), ('20 dec thi 24 dec hira hajar', D12(20, 24)),
    ('28 નવેમ્બરથી 2 ડિસેમ્બર હીરા હાજર', [('att', 0, '2026-11-%d' % x, 0) for x in (28, 29, 30)] + D12(1, 2)), ('28 થી 2 ડિસેમ્બર હીરા હાજર', [('att', 0, '2026-11-%d' % x, 0) for x in (28, 29, 30)] + D12(1, 2)),
    ('1 ડિસેમ્બરથી 15 ડિસેમ્બર કાળુ ગેંગ 12 મજૂર', D12(15, 15, 1)), ('5 ડિસેમ્બરથી હીરા રજા પર', D12(5, 5, 1)), ('5 તારીખથી હીરા આવ્યો નથી', D12(5, 5, 1)), ('20 ડિસેમ્બરથી હીરા હાજર', D12(20, 20, 1)),
    ('20 ડિસેમ્બરથી કાળુ ગેંગ 12 મજૂર', D12(20, 20, 1)), ('20 થી 30 ડિસેમ્બર હીરા રજા પર', D12(30, 30, 1)), ('15 ડિસેમ્બરથી હીરા નથી', D12(15, 15, 1)),
    # what was done, without a figure: which of the days is asked, and the day that has been is taken
    ('10 થી 15 ડિસેમ્બર JCB ચાલ્યું', [('bill', 0, '2026-12-15', 2)]), ('10 થી 15 તારીખ JCB ચાલ્યું', [('bill', 0, '2026-12-15', 2)]), ('10 ડિસેમ્બરથી 15 ડિસેમ્બર JCB ચાલ્યું', [('bill', 0, '2026-12-15', 2)]), ('28 તારીખે JCB ચાલ્યું', [('bill', 0, '2026-11-28', 2)]),
    ('28 તારીખે ડીઝલ ભરાવ્યું', [('exp', 0, '2026-11-28', 1)]), ('28 તારીખે સ્લેબ ભર્યો', [('exp', 0, '2026-11-28', 2)]), ('28 તારીખે હીરા અડધો', [('att', 0, '2026-11-28', 1)]), ('31 તારીખે ડીઝલ 2000', [('exp', 2000, '2026-11-30', 1)]),
    # a day alone, and the words beside it: as it was
    ('15 ડિસેમ્બરે હીરાને 500 આપ્યા', [('upad', 500, '2026-12-15', 0)]), ('15 ડિસેમ્બર પછી હીરાને 500 આપ્યા', [('upad', 500, '2026-12-15', 0)]), ('15 ડિસેમ્બર સુધીનું ડીઝલ 12000', [('exp', 12000, '2026-12-15', 0)]), ('20 ડિસેમ્બરમાં ડીઝલ 2000', [('exp', 2000, '2026-12-20', 0)]),
    ('આજથી હીરા રજા પર', D12(25, 25)), ('સોમવારથી JCB ચાલે છે', [('bill', 0, '2026-12-21', 1)]), ('નવેમ્બરનું ભાડું 15000', [('exp', 15000, '2026-12-25', 0)]),
]
# a machine's hours: (words, [(kind, amount, hours, price of one, how many questions)])
HOURS = [
    ('JCB 40 કલાક', [('bill', 0, 40, 0, 1)]), ('JCB 40 કલાક 48000', [('exp', 48000, 40, 0, 0)]), ('JCB 40 કલાક 1200 ના ભાવે', [('exp', 48000, 40, 1200, 0)]), ('JCB 1200 ના ભાવે 40 કલાક', [('exp', 48000, 40, 1200, 0)]), ('jcb 40 kalak 1200 lekhe jay ambe udhar', [('bill', 48000, 40, 1200, 0)]),
    ('જય અંબે JCB 40 કલાક 1200 લેખે', [('bill', 48000, 40, 1200, 0)]), ('જય અંબે JCB 40 કલાક', [('bill', 0, 40, 0, 0)]), ('જય અંબે JCB 40 કલાકનું બિલ 48000', [('bill', 48000, 40, 0, 0)]), ('JCB 42.5 કલાક 1200 લેખે', [('exp', 51000, 42.5, 1200, 0)]),
    ('JCB 40 કલાક 30 મિનિટ 1200 લેખે', [('exp', 48600, 40.5, 1200, 0)]), ('જેસીબી ચાલીસ કલાક બારસો લેખે', [('exp', 48000, 40, 1200, 0)]), ('JCB 8 કલાક + 9 કલાક + 10 કલાક 1200 લેખે', [('exp', 32400, 27, 1200, 0)]), ('JCB 27 કલાક (8+9+10) 1200 લેખે', [('exp', 32400, 27, 1200, 0)]),
    ('JCB 120 કલાક 144000', [('exp', 144000, 120, 0, 0)]), ('JCB 40 કલાક, ડીઝલ 2000', [('bill', 0, 40, 0, 1), ('exp', 2000, 0, 0, 0)]), ('JCB 30 થી 40 કલાક', [('bill', 0, 0, 0, 2)]), ('JCB 8 કલાક 9 કલાક', [('bill', 0, 8, 0, 2)]), ('JCB 8 કલાક', [('bill', 0, 8, 0, 1)]),
    ('JCB 8 કલાક 9600', [('exp', 9600, 8, 0, 0)]), ('મશીન 150 કલાક 8 કલાક', [('exp', 1200, 8, 150, 0)]), ('JCB 1200 રૂપિયા કલાક 8 કલાક', [('exp', 9600, 8, 1200, 0)]), ('JCB 250 રૂપિયા કલાક 8 કલાક', [('exp', 2000, 8, 250, 0)]),
]

ASK = {'gu': ['{} કેટલો ખર્ચ થયો?', '{} કુલ કેટલો ખર્ચ થયો', 'કેટલો ખર્ચ થયો {}?', '{} ખર્ચ કેટલો થયો છે?'], 'hi': ['{} कितना खर्च हुआ?'], 'la': ['{} ketlo kharch thayo?'], 'en': ['total expense {}', 'how much did we spend {}?']}
GOT = r"""(L) => L.map((x) => { let R; try { R = MU.parse(x); } catch (e) { return ['ERR ' + e.message]; }
  return [R.drafts.length + R.miss.length + R.notes.length, R.answers.map((a) => [a.title || '', a.big || '', a.warn || ''])]; })"""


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
    ev('(x)=>setSite(x)', S0)

    print('1. a stretch told in many ways, on', len(DAYS), 'days of the year')
    kinds, wrong = {}, {}
    for T in DAYS:
        at(T)
        Q = []
        while len(Q) < MANY:
            z = cases(T)
            if not z:
                continue
            k, w, lg, f, t, since = z
            if t < f:
                continue
            Q.append((k, rnd.choice(ASK[lg]).format(w), f, t, since))
        for (k, q, f, t, since), g in zip(Q, ev(GOT, [q[1] for q in Q])):
            want = ['ખર્ચ: ' + name(f, t, T, since), inr(paid(f, min(t, T) if since else t))]
            ok = isinstance(g[0], int) and g[0] == 0 and len(g[1]) == 1 and g[1][0][:2] == want
            kinds[k] = kinds.get(k, 0) + 1
            if not ok:
                wrong.setdefault(k, []).append((iso(T), q, g, want))
    for k in kinds:
        print('     %-18s %5d, %d otherwise' % (k, kinds[k], len(wrong.get(k, []))))
        for x in wrong.get(k, [])[:int(os.environ.get('SHOW', 4))]:
            print('       ', x[0], x[1], '|', json.dumps(x[2], ensure_ascii=False)[:230], '| wanted', x[3])
        chk('stretches: ' + k, not wrong.get(k), len(wrong.get(k, [])))

    print('2. sentences looked at one by one')
    T = DAYS[0]
    at(T)
    for (q, f, t, since), g in zip(ONE, ev(GOT, [x[0] for x in ONE])):
        want = ['ખર્ચ: ' + name(f, t, T, since), inr(paid(f, min(t, T) if since else t))]
        chk(q, g[0] == 0 and len(g[1]) == 1 and g[1][0][:2] == want and not g[1][0][2], [g, want])

    print('3. the same stretch in other questions')
    for (q, w), g in zip(MORE, ev(GOT, [x[0] for x in MORE])):
        chk(q, g[0] == 0 and len(g[1]) == 1 and g[1][0][0] == w, [g, w])
    g = ev(GOT, ['1 થી 15 નવેમ્બર અને 1 થી 15 ડિસેમ્બર કેટલો ખર્ચ થયો?', '1 ડિસેમ્બર અને 15 ડિસેમ્બરે કેટલો ખર્ચ થયો?', 'નવેમ્બરમાં હીરાને 15 તારીખે કેટલા આપ્યા?'])
    chk('two stretches in one question: what is added is said', all('વચ્ચેના બધા દિવસ ગણ્યા છે' in x[1][0][2] for x in g[:2]), g[:2])
    # ... for stretches told at random: the figure is added up here
    HIRA = next(r['id'] for r in SEED if r['t'] == 'lab' and 'Hira' in r.get('n', ''))
    here = lambda r, f, t: r.get('s') == S0 and iso(f) <= r['d'] <= iso(t)
    KIND = [
        ('{} કેટલી આવક થઈ?', lambda f, t: sum(r['a'] for r in BOOK if r['t'] == 'inc' and here(r, f, t))),
        ('{} કેટલા પૈસા આવ્યા?', lambda f, t: sum(r['a'] for r in BOOK if r['t'] == 'inc' and here(r, f, t))),
        ('{} હીરાને કેટલો ઉપાડ આપ્યો?', lambda f, t: sum(r['a'] for r in BOOK if r['t'] == 'upad' and r.get('l') == HIRA and iso(f) <= r['d'] <= iso(t))),
        ('{} ડીઝલમાં કેટલો ખર્ચ થયો?', lambda f, t: sum(r['a'] for r in BOOK if r['t'] in ('exp', 'bill') and r.get('c') == 'dsl' and here(r, f, t))),
        ('{} કેટલી સિમેન્ટ આવી?', lambda f, t: sum(r.get('q') or 0 for r in BOOK if r['t'] == 'bill' and r.get('it') == 'cem' and here(r, f, t))),
    ]
    n, bad = 0, []
    for T1 in rnd.sample(DAYS, 5):
        at(T1)
        Q = []
        while len(Q) < max(30, MANY // 2):
            z = cases(T1)
            if not z or z[2] != 'gu' or z[4] < z[3]:
                continue
            q, calc = rnd.choice(KIND)
            Q.append((q.format(z[1]), calc(z[3], min(z[4], T1) if z[5] else z[4]), name(z[3], z[4], T1, z[5])))
        for (q, v, nm), g1 in zip(Q, ev(GOT, [x[0] for x in Q])):
            n += 1
            m = re.search(r'-?[\d,]+(?:\.\d+)?', g1[1][0][1].replace('કંઈ નહીં', '0')) if g1[0] == 0 and len(g1[1]) == 1 else None
            if not m or abs(float(m.group(0).replace(',', '')) - v) >= 1 or (v and nm not in g1[1][0][0]):
                bad.append((iso(T1), q, g1, [v, nm]))
    for x in bad[:int(os.environ.get('SHOW', 4))]:
        print('       ', x[0], x[1], '|', json.dumps(x[2], ensure_ascii=False)[:230], '| wanted', x[3])
    print('     %d of income, advances, diesel and cement, %d otherwise' % (n, len(bad)))
    chk('other questions, told at random', not bad, len(bad))
    at(T)
    chk('a date with its month elsewhere in the question', '15 Nov' in g[2][1][0][0] and 'Dec' not in g[2][1][0][0], g[2])

    print('4. what is no stretch, and entries')
    MADE = "(L) => L.map((x) => MU.parse(x).drafts.map((d) => [d.t, d.a || 0, d.d, d.ask.filter((a) => !a.soft).length]))"
    for (q, w), g in zip(NOT, ev(MADE, [x[0] for x in NOT])):
        chk(q, [tuple(x) for x in g] == (w or []), [g, w])
    got = ev("(x) => MU.parse(x).answers.map((a) => [a.title, a.go])", '1 જાન્યુઆરીથી હીરાનો રોજ 700')
    chk('a new wage: his own form with the new figure', len(got) == 1 and got[0][1] and got[0][1].get('nr') == 700, got)
    # the last price of an hour on a machine's card is the one that was told, not 10,000 / 8.33
    r = ev("""() => { putLocal({ id: 'zjcb', t: 'party', n: 'Jigabhai', k: 'vendor' }, { silent: true });
      putLocal({ id: 'zh1', t: 'bill', c: 'mach', pt: 'zjcb', n: 'JCB 9:00 AM–1:00 PM, 2:00–6:20 PM = 8.33 કલાક × ₹1,200', q: 8.33, qu: 'કલાક', a: 10000, d: addDays(todayISO(), -2), s: UI.site }, { silent: true });
      const d = MU.parse('Jigabhai નું JCB 9 થી 1 ઉધાર').drafts[0]; const h = MU.hints(d); return [d.pt, h.rt && h.rt.v]; }""")
    chk('the last price of an hour is the one told', r == ['zjcb', 1200], r)
    print('5. entries with days beside them')
    for (q, w), g in zip(DAYSIN, ev(MADE, [x[0] for x in DAYSIN])):
        chk(q, [tuple(x) for x in g] == w, [g, w])
    # chosen first, then told: on several days of the year, days of the last four months
    n, bad = 0, []
    for T in DAYS:
        at(T)
        L = []
        while len(L) < max(20, MANY // 6):
            f = T - day1 * rnd.randint(1, 120)
            t = f + day1 * rnd.randint(1, 14)
            if t >= T:
                continue
            a = rnd.choice([350, 500, 1200, 2000, 15000])
            A, B = '%d %s' % (f.day, GU[f.month - 1]), '%d %s' % (t.day, GU[t.month - 1])
            k = rnd.choice('uvdemrz')
            each = [('att', 0, iso(f + day1 * i), 0) for i in range((t - f).days + 1)]
            if k == 'u':
                L.append((A + 'થી હીરાને %d ઉપાડ' % a, [('upad', a, iso(f), 1)]))
            if k == 'v':
                L.append((A + 'વાળું ડીઝલ %d' % a, [('exp', a, iso(f), 0)]))
            if k == 'd':
                L.append((A + 'થી ' + B + rnd.choice(['', ' સુધી', 'નું']) + ' ડીઝલ %d' % a, [('exp', a, iso(t), 1)]))
            if k == 'e' and f.month == t.month:
                L.append(('%d થી ' % f.day + B + rnd.choice(['નું', '', 'ના']) + ' ડીઝલ %d' % a, [('exp', a, iso(t), 1)]))
            if k == 'm':
                L.append((A + 'થી ' + B + rnd.choice(['', ' સુધી']) + ' હીરા હાજર', each if len(each) <= 10 else [('att', 0, iso(t), 1)]))
            if k == 'r':
                n1 = (T - f).days + 1
                L.append((A + 'થી હીરા ' + rnd.choice(['રજા પર', 'આવ્યો નથી', 'ગેરહાજર']), [('att', 0, iso(f + day1 * i), 0) for i in range(n1)] if n1 <= 10 else [('att', 0, iso(f), 1)]))
            if k == 'z':
                L.append((A + 'થી ' + B + ' JCB ચાલ્યું', [('bill', 0, iso(t), 2)]))
        for (q, w), g in zip(L, ev(MADE, [x[0] for x in L])):
            n += 1
            if [tuple(x) for x in g] != w:
                bad.append((iso(T), q, g, w))
    for x in bad[:int(os.environ.get('SHOW', 4))]:
        print('       ', x[0], x[1], '|', json.dumps(x[2], ensure_ascii=False)[:200], '| wanted', str(x[3])[:200])
    print('     %d told at random, %d otherwise' % (n, len(bad)))
    chk('entries with days, told at random', not bad, len(bad))

    print("6. a machine's hours of many days")
    at(DAYS[0])
    HRS = "(L) => L.map((x) => MU.parse(x).drafts.map((d) => [d.t, d.a || 0, d.hr ? hourH(d) : d.q || 0, Number(d.rt) || 0, d.ask.filter((a) => !a.soft).length]))"
    for (q, w), g in zip(HOURS, ev(HRS, [x[0] for x in HOURS])):
        chk(q, [tuple(x) for x in g] == w, [g, w])
    L = []
    for i in range(MANY):
        h = rnd.choice([rnd.randint(25, 300), rnd.randint(50, 480) / 2, rnd.randint(1, 24)])
        r = rnd.choice([900, 1000, 1100, 1200, 1300, 1500, 2000])
        hh, a = '%g' % h, round(h * r, 2)
        k = rnd.randint(0, 6)
        if k == 0:
            L.append(('JCB %s કલાક %d લેખે' % (hh, r), [('exp', a, h, r, 0)]))
        if k == 1:
            L.append(('જય અંબે JCB %s કલાક %d ના ભાવે ઉધાર' % (hh, r), [('bill', a, h, r, 0)]))
        if k == 2:
            L.append(('હાઇડ્રા %d ના ભાવે %s કલાક' % (r, hh), [('exp', a, h, r, 0)]))
        if k == 3:
            L.append(('જય અંબે JCB %s કલાક' % hh, [('bill', 0, h, 0, 0)]))
        if k == 4:
            L.append(('jcb %s kalak %d lekhe' % (hh, r), [('exp', a, h, r, 0)]))
        if k == 5 and h == int(h):
            L.append(('JCB %d કલાક 30 મિનિટ %d લેખે' % (h, r) if h < 299 else 'JCB %d કલાક %d લેખે' % (h, r), [('exp', round((h + 0.5) * r, 2) if h < 299 else a, h + 0.5 if h < 299 else h, r, 0)]))
        if k == 6 and h >= 4 and a > 9999:
            L.append(('JCB %s કલાક નું બિલ %d જય અંબે' % (hh, a), [('bill', int(a), h, 0, 0)]))
    bad = [(q, g, w) for (q, w), g in zip(L, ev(HRS, [x[0] for x in L])) if [tuple(x) for x in g] != w]
    for x in bad[:int(os.environ.get('SHOW', 4))]:
        print('       ', x[0], '|', json.dumps(x[1], ensure_ascii=False)[:200], '| wanted', x[2])
    print('     %d told at random, %d otherwise' % (len(L), len(bad)))
    chk("a machine's hours, told at random", not bad, len(bad))
    g = ev(r"""(L) => L.map((x) => MU.parse(x).answers.map((a) => a.big || ''))""", ['JCB 40 કલાક કેટલા થાય 1200 લેખે?', '40 કલાક 1200 લેખે કેટલા થાય?', 'JCB 100 કલાક 1200 લેખે કેટલા થાય?', 'JCB 40 કલાક 30 મિનિટ 1200 લેખે કેટલા થાય?'])
    chk('the sum of many hours', g == [['₹48,000'], ['₹48,000'], ['₹1,20,000'], ['₹48,600']], g)
    chk('no error on the page', not errs, errs)
    b.close()
    srv.shutdown()


with sync_playwright() as p:
    main(p)
print('%d checks passed, %d failed' % (OK[0], len(BAD)))
sys.exit(1 if BAD else 0)
