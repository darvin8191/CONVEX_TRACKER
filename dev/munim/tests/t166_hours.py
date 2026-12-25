# t166_hours.py <build folder> [how many random days] : a machine's hours told by the clock: "JCB 9 થી 1 અને 2 થી 6". The clock: 22 Dec 2026.
#  1 sentences looked at one by one (corpus/hours.json)   2 days made at random and told in many ways, the sum worked out here by the minute
#  3 the card: boxes, pause, price, Save, the whole form  4 what the voice says   5 questions to the books, and sums ("9 થી 1 અને 2 થી 6 કેટલા કલાક થાય?")
import sys, os, json, time, datetime, random, re
from playwright.sync_api import sync_playwright
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
sys.dont_write_bytecode = True
import stub

DIST = os.path.abspath(sys.argv[1])
MANY = int(sys.argv[2]) if len(sys.argv) > 2 else 4000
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
        print('FAIL', name.replace('\n', ' / '), '|', json.dumps(got, ensure_ascii=False)[:700])


READ = r"""(L) => L.map((x) => { let R; try { R = MU.parse(x); } catch (e) { return ['ERR ' + e.message]; }
  return R.drafts.map((d) => [d.t + (d.c ? '/' + d.c : '') + (d.it ? '/' + d.it : ''), d.hr ? (hourList(d).length ? hrTimes(hourList(d), d.hr.br) + ' = ' : '') + (d.q || 0) + 'h' + (hourOpenRow(d) ? ' OPEN ' + hourOpenRow(d).join('–') : '') : d.q ? d.q + (d.qu || '') : '', d.a ? '₹' + d.a + (d.rt ? ' @' + d.rt : '') : '', d.d === todayISO() ? '' : d.d.slice(5), nameOf(d.g || d.l || d.pt) || '', '“' + MU.note(d) + '”', d.ask.filter((a) => !a.soft).map((a) => '?' + (a.k === 'who' ? 'who' : a.k + ':' + a.q)).join(' '), (d.need || []).length ? 'NEED ' + d.need : '', d.stop ? 'STOP ' + d.stop : '', (d.warn || []).map((w) => '!' + w).join(' ')].filter(Boolean).join(' | '))
   .concat(R.notes.map((n) => 'NOTE ' + n.why.slice(0, 60)), R.answers.map((a) => 'ANS ' + (a.title || '') + ' ' + (a.big || '') + (a.cmd ? ' ' + a.cmd.k : '')), R.miss.map((m) => 'MISS')); })"""
# what a card makes of a sentence, and the entry it would write
CARD = r"""(L) => L.map((x) => { const R = MU.parse(x); if (R.drafts.length !== 1) return { n: R.drafts.length }; const d = R.drafts[0], r = MU.toRec(JSON.parse(JSON.stringify(d)))[0] || {};
  const p = hrRead(r.n, r.t === 'exp'), lx = d.lx && !d.lx.ok ? d.lx.o.map((o) => String(o.v)) : [];
  return { n: 1, t: r.t, c: r.c, d: r.d, pt: r.pt || '', q: r.t === 'bill' ? r.q || 0 : p.h, qu: r.qu || '', a: r.a || 0, list: p.list, br: p.br, rate: p.rate, note: r.n, lx, ask: d.ask.filter((a) => !a.soft).map((a) => a.k), need: d.need || [], stop: d.stop || '', miss: R.miss.length, hours: hoursOf(r) }; })"""

W = {1: 'એક', 2: 'બે', 3: 'ત્રણ', 4: 'ચાર', 5: 'પાંચ', 6: 'છ', 7: 'સાત', 8: 'આઠ', 9: 'નવ', 10: 'દસ', 11: 'અગિયાર', 12: 'બાર'}
rnd = random.Random(int(sys.argv[3]) if len(sys.argv) > 3 else 166)


def h12(m):
    return (m // 60) % 12 or 12, m % 60


def fig(m):
    h, mi = h12(m)
    return '%d:%02d' % (h, mi) if mi else str(h)


def word(m):
    h, mi = h12(m)
    nx = h % 12 + 1
    if mi == 0:
        return W[h]
    if mi == 30:
        return 'દોઢ' if h == 1 else 'અઢી' if h == 2 else 'સાડા ' + W[h]
    if mi == 15:
        return 'સવા ' + W[h]
    if mi == 45:
        return 'પોણા ' + W[nx]
    return None


def part(m):
    return 'સવારે' if m < 720 else 'બપોરે' if m < 960 else 'સાંજે' if m < 1200 else 'રાત્રે'


def ampm(m, low=False):
    h, mi = h12(m)
    z = 'AM' if m < 720 else 'PM'
    return ('%d:%02d %s' % (h, mi, z) if mi else '%d %s' % (h, z)).replace(z, z.lower() if low else z)


# one from - to, in words of a kind; `sure`: it tells morning or evening by itself
def span(a, b, kind):
    if kind == 'fig':
        return '%s થી %s' % (fig(a), fig(b))
    if kind == 'sudhi':
        return '%s થી %s સુધી' % (fig(a), fig(b))
    if kind == 'vag':
        return '%s વાગ્યાથી %s વાગ્યા સુધી' % (fig(a), fig(b))
    if kind == 'vag2':
        return '%s વાગ્યા થી %s વાગ્યા સુધી' % (fig(a), fig(b))
    if kind == 'word':
        return '%s થી %s' % (word(a), word(b)) if word(a) and word(b) else None
    if kind == 'wordvag':
        return '%s વાગ્યાથી %s વાગ્યા સુધી' % (word(a), word(b)) if word(a) and word(b) else None
    if kind == 'part':
        return '%s %s થી %s %s' % (part(a), fig(a), part(b), fig(b))
    if kind == 'partvag':
        return '%s %s વાગ્યાથી %s %s વાગ્યા સુધી' % (part(a), fig(a), part(b), fig(b))
    if kind == 'ap':
        return '%s to %s' % (ampm(a), ampm(b))
    if kind == 'ap2':
        return '%s થી %s' % (ampm(a), ampm(b))
    if kind == 'dash':
        return '%s–%s' % (ampm(a), ampm(b, True))
    if kind == 'on':
        return '%s વાગ્યે ચાલુ %s વાગ્યે બંધ' % (fig(a), fig(b))
    if kind == 'lat':
        return '%s vagya thi %s vagya sudhi' % (fig(a), fig(b))
    if kind == 'hin':
        return '%s बजे से %s बजे तक' % (fig(a), fig(b))
    if kind == 'col':
        return '%02d:%02d થી %02d:%02d' % (a // 60, a % 60, b // 60, b % 60)


SURE = ['part', 'partvag', 'ap', 'ap2', 'dash', 'col']
BARE = ['fig', 'sudhi', 'vag', 'vag2', 'word', 'wordvag', 'on', 'lat', 'hin']


RATE = [' %d લેખે', ', %d ના ભાવે', ', ભાવ %d', ', કલાકના %d', ' %d લેખે', ', %d ના ભાવે', ', %d રૂપિયા કલાક', ' %d/કલાક', ', કલાકે %d', ', એક કલાકના %d', ', %d રૂપિયા પ્રતિ કલાક', ', કલાકનો ભાવ %d', ' @%d', ' રેટ %d', ', %d કલાકના']


def day(kind):
    """A machine's day: with morning and evening told, any hours; else the hours of an ordinary day, which one would read so."""
    st = 15 if kind in ('word', 'wordvag') else rnd.choice([5, 10, 15, 30, 30, 60, 60])
    n = rnd.choice([1, 1, 2, 2, 2, 3])
    up = lambda x: -(-x // st) * st
    if kind in SURE:
        lo, hi = 300, 1410
        while True:
            p = sorted(rnd.sample(range(up(lo), hi + 1, st), 2 * n))
            L = [[p[2 * i], p[2 * i + 1]] for i in range(n)]
            if all(b - a <= 720 for a, b in L):
                return L
    a1 = rnd.randrange(up(7 * 60 + 30), 10 * 60 + 1, st)
    if n == 1:
        return [[a1, rnd.randrange(up(max(a1 + 60, 11 * 60)), 19 * 60 + 1, st)]]
    b1 = rnd.randrange(up(max(a1 + 60, 11 * 60)), 13 * 60 + 1, st)
    a2 = rnd.randrange(up(b1 + 5), 14 * 60 + 31, st)
    if n == 2:
        return [[a1, b1], [a2, rnd.randrange(up(max(a2 + 60, 16 * 60)), 19 * 60 + 1, st)]]
    b2 = rnd.randrange(up(a2 + 60), 17 * 60 + 1, st) if up(a2 + 60) < 17 * 60 + 1 else up(a2 + 60)
    a3 = up(b2 + 5)
    return [[a1, b1], [a2, b2], [a3, a3 + st * rnd.randrange(up(60) // st, 120 // st + 1)]]


def tell():
    """A sentence and what must come of it."""
    kind = rnd.choice(SURE + BARE)
    while True:
        L = day(kind)
        S = [span(a, b, kind) for a, b in L]
        if all(S):
            break
    lat, hin = kind in ('lat',), kind == 'hin'
    join = rnd.choice([' ane ', ', ', ' ane pachi '] if lat else [' और ', ', '] if hin else [' અને ', ', ', ' અને પછી ', ' પછી ', '; ', ' ને ', '\n'])
    t = join.join(S)
    m = rnd.choice(['jcb', 'JCB'] if lat else ['जेसीबी', 'JCB'] if hin else ['JCB', 'JCB', 'જેસીબી', 'jcb', 'હાઇડ્રા', 'પોકલેન'])
    run = rnd.choice(['', ' chalyu'] if lat else ['', ' चला'] if hin else ['', ' ચાલ્યું', ' ચાલ્યું', ' કામ કર્યું'])
    tot = sum(b - a for a, b in L)
    E = dict(list=L, br=0, t='bill', pt='', a=0, rate=0, d='2026-12-22')
    pre, post = '', ''
    # whose machine it is
    if not lat and not hin and rnd.random() < 0.35:
        who, E['pt'] = rnd.choice([('જય અંબેનું', 'lfV7'), ('જય અંબે', 'lfV7'), ('જીગાભાઈનું', 'pjig')])
        pre = who + ' '
    # the day
    if '\n' not in t and rnd.random() < 0.3:
        w, d = rnd.choice([('kale', 21), ('20 tarikhe', 20)] if lat else [('कल', 21)] if hin else [('ગઈકાલે', 21), ('કાલે', 21), ('20 તારીખે', 20), ('આજે', 22)])
        pre, E['d'] = w + ' ' + pre, '2026-12-%02d' % d
    # a pause taken off
    if tot > 150 and '\n' not in t and rnd.random() < 0.3:
        if lat:
            w, x = rnd.choice([(', 1 kalak recess', 60), (', 30 minit recess', 30)])
        elif hin:
            w, x = ', 1 घंटा आराम', 60
        else:
            w, x = rnd.choice([(', 1 કલાક રિસેસ', 60), (', 30 મિનિટ રિસેસ', 30), (', વચ્ચે 1 કલાક બંધ', 60), (', અડધો કલાક રિસેસ', 30), (', 45 મિનિટ જમવાનો', 45), (', દોઢ કલાક બંધ રહ્યું', 90)])
        t, E['br'] = t + run + w, x
        run = ''
    # what it did
    work = ''
    if not lat and not hin and rnd.random() < 0.25:
        work = rnd.choice(['માટી ભરી', 'પાયો ખોદ્યો', 'કપચી પાથરી', 'લેવલિંગ કર્યું', 'રસ્તો સાફ કર્યો'])
        post += ', ' + work
    # its price
    if rnd.random() < 0.5:
        r = rnd.choice([800, 900, 1100, 1200, 1500])
        E['rate'] = r
        w = rnd.choice([' %d lekhe', ', bhav %d', ', %d per hour', ' %d/hour', ' rs %d per hour'] if lat else [' %d के भाव से'] if hin else RATE)
        if not lat and not hin and '\n' not in t and rnd.random() < 0.15:
            t = rnd.choice(['%d લેખે ', '%d ના ભાવે ', '%d રૂપિયા કલાક, ']) % r + t  # told before the hours
        else:
            post += w % r
        if E['pt'] or rnd.random() < 0.3:
            if not E['pt'] or rnd.random() < 0.6:
                post += ' udhar' if lat else ' उधार' if hin else ' ઉધાર'
            E['t'] = 'bill'
        else:
            E['t'] = 'exp'
    if not lat and not hin and '\n' not in t and rnd.random() < 0.15:
        t = rnd.choice(['ના કલાક: ', 'ટાઇમ ', 'ના કલાક નોંધો ', 'બોલાવ્યું હતું, ', 'નો સમય ']) + t
    x = pre + m + ' ' + t + run + post
    E['min'] = tot - E['br']
    E['q'] = round(E['min'] / 60 + 1e-9, 2)
    E['a'] = round(E['min'] * E['rate'] / 60 + 1e-9, 2)
    E['work'] = work
    E['m'] = {'jcb': 'j', 'જેસીબી': 'j', 'जेसीबी': 'j', 'હાઇડ્રા': 'h'}.get(m.lower(), 'p')
    return x, E, kind


def main(p):
    now = datetime.datetime(2026, 12, 22, 19, 45, tzinfo=IST)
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
    ev("() => { for (const [id, n] of [['pshj', 'Shiv JCB'], ['pjig', 'Jigabhai']]) putLocal({ id, t: 'party', n, k: 'vendor' }, { silent: true }); }")

    # 1 looked at one by one
    G = json.load(open(os.path.join(HERE, 'corpus', 'hours.json'), encoding='utf-8'))
    for (x, want), got in zip(G, ev(READ, [x for x, _ in G])):
        chk(x, got == want, [got, 'wanted', want])
    print('     sentences looked at one by one: %d' % len(G))

    # 2 days made at random
    J = [tell() for _ in range(MANY)]
    got = []
    for i in range(0, len(J), 400):
        got += ev(CARD, [x for x, _, _ in J[i:i + 400]])
    right = asks = 0
    wrong = []
    by = {}
    for (x, E, kind), g in zip(J, got):
        def same(L):
            return g.get('n') == 1 and g['list'] == L and g['br'] == E['br']
        fit = g.get('n') == 1 and not g['miss'] and not g['stop'] and not g['need'] and g['c'] == 'mach' and g['t'] == E['t'] and g['d'] == E['d'] and g['pt'] == E['pt'] and (E['work'] in g['note'])
        sums = fit and same(E['list']) and abs(g['hours'] - E['q']) < 0.006 and abs(g['a'] - E['a']) < 0.006 and (g['t'] == 'exp' or (abs(g['q'] - E['q']) < 0.006 and g['qu'] == 'કલાક')) and g['rate'] == E['rate']
        only = [k for k in (g.get('ask') or []) if k not in ('who', 'lx')] == []
        b1 = by.setdefault(kind, [0, 0, 0])
        if sums and only and not g['lx']:
            right += 1
            b1[0] += 1
        elif fit and only and g['lx'] and (same(E['list']) or ('ckt:' + ','.join('%d-%d' % (a, b) for a, b in E['list'])) in g['lx']):
            asks += 1  # "સવારે કે સાંજે?": the right one is among the answers
            b1[1] += 1
        else:
            wrong.append((x, E, g))
            b1[2] += 1
    for x, E, g in wrong[:12]:
        print('   wrong:', x.replace('\n', ' / '), '|', json.dumps(E, ensure_ascii=False), '|', json.dumps(g, ensure_ascii=False)[:420])
    print('     days at random: %d, right %d, asks %d, wrong %d' % (len(J), right, asks, len(wrong)), json.dumps(by))
    chk('days at random: none wrong', not wrong, len(wrong))
    chk('days at random: asked in few only', asks <= len(J) * 0.03, asks)

    # a machine's hours beside other things of the day: each as if it had been told alone
    OTHER = ['રેતી 2 ગાડી 5000 લેખે', 'અંબુજા 50 થેલી 380 લેખે ઉધાર', 'કપચી 3 બ્રાસ 2200 ના ભાવે આવી', 'હીરાને 500 આપ્યા', 'રેતી 2 ગાડી આવી', 'ડીઝલ 2000', 'હીરા હાજર', 'જીવણ ગેરહાજર', 'ચા પાણી 150', 'અંબુજા 50 થેલી સિમેન્ટ આવી', 'મનુભાઈની ગેંગને 3000 ઉપાડ', 'હાઇડ્રા 3 કલાક 1500 લેખે', 'લાખાભાઈને 200 ખર્ચી', 'ઉમિયાને 12000 ચૂકવ્યા UPI થી', 'કાળુભાઈની ગેંગ 5 મજૂર']
    MANYC = r"""(L) => L.map((x) => { const R = MU.parse(x); return [R.miss.length + R.notes.length, R.drafts.map((d) => { const o = Object.assign({}, MU.toRec(JSON.parse(JSON.stringify(d)))[0] || {}); for (const k of ['id', 'u', 'w', 'by', 'bu']) delete o[k]; return JSON.stringify([Object.keys(o).filter((k) => o[k] !== '' && o[k] !== undefined).sort().map((k) => [k, o[k]]), d.ask.filter((a) => !a.soft).map((a) => a.k), d.need, d.stop || '']); }).sort()]; })"""
    alone = dict(zip(OTHER, ev(MANYC, OTHER)))
    T = []
    while len(T) < 900:
        x, E, kind = tell()
        if '\n' in x or E['d'] != '2026-12-22' or kind in ('lat', 'hin'):
            continue
        o = rnd.choice(OTHER)
        sep = rnd.choice(['\n', '. ', '\n'])
        T.append((x, o, x + sep + o if rnd.random() < 0.5 else o + sep + x))
    A1 = ev(MANYC, [x for x, _, _ in T])
    G2 = ev(MANYC, [m for _, _, m in T])
    odd = []
    for (x, o, m), g1, g2 in zip(T, A1, G2):
        if g2 != [0, sorted(g1[1] + alone[o][1])]:
            odd.append((m, g2, sorted(g1[1] + alone[o][1])))
    for m, g, w in odd[:6]:
        print('   mixed:', m.replace('\n', ' / '), '\n      got   ', json.dumps(g, ensure_ascii=False)[:900], '\n      wanted', json.dumps(w, ensure_ascii=False)[:900])
    print('     beside other things: %d messages, %d otherwise than alone' % (len(T), len(odd)))
    chk('beside other things of the day: as if told alone', not odd, len(odd))

    # two machines in one message: a card for each, with its own times
    def two():
        while True:
            (x, E, k1), (y, F, k2) = tell(), tell()
            if '\n' in x + y or 'lat' in (k1, k2) or 'hin' in (k1, k2) or E['d'] != '2026-12-22' or F['d'] != '2026-12-22':
                continue
            if E['m'] != F['m']:
                return x, E, y, F
    T = [two() for _ in range(500)]
    seps = [rnd.choice(['\n', '. ', ', ', ' અને ']) for _ in T]
    A1 = ev(MANYC, [t[0] for t in T])
    A2 = ev(MANYC, [t[2] for t in T])
    G2 = ev(MANYC, [t[0] + z + t[2] for t, z in zip(T, seps)])
    odd = []
    for t, z, g1, g2, g in zip(T, seps, A1, A2, G2):
        if g != [0, sorted(g1[1] + g2[1])]:
            odd.append((z, t[0] + z + t[2], g, sorted(g1[1] + g2[1])))
    for z, m, g, w in odd[:6]:
        print('   two:', m.replace('\n', ' / '), '\n      got   ', json.dumps(g, ensure_ascii=False)[:800], '\n      wanted', json.dumps(w, ensure_ascii=False)[:800])
    print('     two machines at once: %d messages, %d otherwise than alone' % (len(T), len(odd)), {z: sum(1 for o in odd if o[0] == z) for z in set(seps)})
    chk('two machines at once: as if told alone', not odd, len(odd))

    # two prices in one sentence: each belongs to its own times; the same price twice, or once for all, adds up as well
    SUM2 = "(L) => L.map((x) => { const R = MU.parse(x); return [R.miss.length + R.notes.length, R.drafts.map((d) => { const r = MU.toRec(JSON.parse(JSON.stringify(d)))[0] || {}, p = hrRead(r.n, r.t === 'exp'); return [r.c, r.a, JSON.stringify(p.list), p.rate, d.ask.filter((a) => !a.soft && a.k !== 'who').map((a) => a.k)]; })]; })"
    T = []
    while len(T) < 500:
        kind = rnd.choice([k for k in SURE + BARE if k not in ('lat', 'hin', 'dash', 'ap')])
        L = day(kind)
        if len(L) != 2:
            continue
        S1 = [span(a, b1, kind) for a, b1 in L]
        if not all(S1):
            continue
        r1, r2 = rnd.choice([900, 1100, 1200]), rnd.choice([900, 1200, 1500])
        w = lambda r: rnd.choice(RATE) % r
        m, j = rnd.choice(['JCB', 'જેસીબી', 'હાઇડ્રા']), rnd.choice([', ', ' અને '])
        how = rnd.choice(['after', 'after', 'before', 'once'])
        if how == 'after':
            x = m + ' ' + S1[0] + w(r1) + j + S1[1] + w(r2)
        elif how == 'before':
            b0 = rnd.choice(['%d લેખે ', '%d રૂપિયા કલાક ', '%d ના ભાવે '])
            x = m + ' ' + b0 % r1 + S1[0] + ', ' + b0 % r2 + S1[1]
        else:
            r2 = r1
            x = m + ' ' + S1[0] + w(r1) + j + S1[1]
        T.append((x, L, r1, r2))
    odd = []
    for (x, L, r1, r2), g in zip(T, ev(SUM2, [t[0] for t in T])):
        mins = [b1 - a for a, b1 in L]
        want = round((mins[0] * r1 + mins[1] * r2) / 60, 2)
        ok = g[0] == 0 and all(d[0] == 'mach' for d in g[1]) and abs(sum(d[1] for d in g[1]) - want) < 0.02
        if r1 != r2:
            ok = ok and sorted([d[2], d[3]] for d in g[1]) == sorted([json.dumps([s1]).replace(' ', ''), r] for s1, r in zip(L, (r1, r2)))
        if not ok and any('lx' in d[4] for d in g[1]):
            continue  # it asks which ("સવારે કે સાંજે?")
        if not ok:
            odd.append((x, g, want))
    for o in odd[:8]:
        print('   prices:', json.dumps(o, ensure_ascii=False)[:600])
    print('     two prices: %d sentences, %d otherwise' % (len(T), len(odd)))
    chk('two prices in one sentence', not odd, len(odd))

    # 3 the card
    def say(t):
        ev("() => { closeAllSheets(); munimClear(null); sheetMunim(''); }")
        pg.wait_for_timeout(120)
        pg.fill('#mu-t', t)
        pg.wait_for_function("(t) => MuS.text === t && !!MuS.res", arg=t.strip())
        pg.wait_for_timeout(80)
    val = lambda s: pg.input_value('#mu-r ' + s)
    txt = lambda s: ev("(s) => { const e = document.querySelector(s); return e ? e.innerText.replace(/\\s+/g, ' ') : ''; }", s)
    say('જીગાભાઈનું JCB 9 વાગ્યાથી 1 વાગ્યા સુધી અને 2 વાગ્યાથી 6 વાગ્યા સુધી')
    if not pg.query_selector('#mu-r [data-mf="hra0"]'):
        pg.tap('#mu-r [data-mu="more"]')
    pg.wait_for_selector('#mu-r [data-mf="hra0"]')
    chk('the times stand in their boxes', [val('[data-mf="hra0"]'), val('[data-mf="hrb0"]'), val('[data-mf="hra1"]'), val('[data-mf="hrb1"]')] == ['09:00', '13:00', '14:00', '18:00'])
    chk('the total under them', 'કુલ 8 કલાક' in txt('#mu-r [data-hrc]'), txt('#mu-r [data-hrc]'))
    pg.fill('#mu-r [data-mf="rt"]', '1200')
    pg.wait_for_timeout(60)
    chk('a price makes the amount', val('[data-mf="a"]') == '9600', val('[data-mf="a"]'))
    pg.fill('#mu-r [data-mf="hrb1"]', '18:20')
    pg.wait_for_timeout(60)
    chk('20 minutes more: by the minute', val('[data-mf="a"]') == '10000' and '8 કલાક 20 મિનિટ' in txt('#mu-r [data-hrc]'), [val('[data-mf="a"]'), txt('#mu-r [data-hrc]')])
    pg.fill('#mu-r [data-mf="hra1"]', '12:30')
    pg.wait_for_timeout(60)
    chk('the same hour twice stops it', 'બે વાર' in txt('#mu-r [data-hrc]') and not ev("muReady(MuS.res.drafts[0])"), txt('#mu-r [data-hrc]'))
    pg.fill('#mu-r [data-mf="hra1"]', '')
    pg.wait_for_timeout(60)
    chk('a time left open is asked for', not ev("muReady(MuS.res.drafts[0])") and 'કેટલા વાગ્યાથી' in txt('#mu-s') + txt('#mu-r'), txt('#mu-s'))
    pg.fill('#mu-r [data-mf="hra1"]', '14:00')
    pg.wait_for_timeout(60)
    n0 = ev("S.rec.size")
    pg.tap('#mu-s')
    pg.wait_for_timeout(900)
    r = ev("[...S.rec.values()].sort((a,b)=>b.u-a.u)[0]")
    chk('saved as the card said', ev("S.rec.size") == n0 + 1 and [r['t'], r['c'], r['pt'], r['q'], r['qu'], r['a'], r['n']] == ['bill', 'mach', 'pjig', 8.33, 'કલાક', 10000, 'JCB 9:00 AM–1:00 PM, 2:00–6:20 PM = 8.33 કલાક × ₹1,200'], r)
    # opened in the form, nothing changed, saved: the same entry
    ev("(id) => { closeAllSheets(); sheetTx(null, id); }", r['id'])
    pg.wait_for_selector('#hrs')
    chk('the form reads its times back', ev("JSON.stringify(topSheet().D.hr.tm)") == '[["09:00","13:00"],["14:00","18:20"]]' and ev("topSheet().D.rt") == '1200', ev("topSheet().D.hr"))
    pg.tap('#sheets .ov:last-child [data-act="tx-save"]')
    pg.wait_for_timeout(900)
    r2 = ev("(id) => S.rec.get(id)", r['id'])
    chk('... and leaves the entry as it was', [r2[k] for k in ('n', 'q', 'qu', 'a', 'pt', 'c', 'd')] == [r[k] for k in ('n', 'q', 'qu', 'a', 'pt', 'c', 'd')], r2)
    # the same hours told again: warned
    say('જીગાભાઈનું JCB 12 થી 3')
    chk('the same hours of one day twice: a warning', 'પહેલેથી નોંધાયેલા' in txt('#mu-r'), txt('#mu-r')[:300])
    # an open time goes to the form as it is
    say('JCB 9 વાગ્યે ચાલુ થયું')
    chk('"9 વાગ્યે ચાલુ થયું": until when is asked', not ev("muReady(MuS.res.drafts[0])") and ev("MuS.res.drafts[0].need").count('hr') == 1)
    ev("() => document.querySelector('#mu-r [data-mu=\"edit\"]').click()")
    pg.wait_for_selector('#hrs')
    chk('the form gets the half time', ev("JSON.stringify(topSheet().D.hr.tm)") == '[["09:00",""]]')
    # the answers to its questions
    TAP = "([x, l]) => { const d = MU.parse(x).drafts[0], a = d.ask.find((a) => a.k === 'lx' || a.k === 'lnum'), o = a && a.o.find((o) => o.l.includes(l)); if (!o) return a ? a.o.map((o) => o.l) : 'no question'; MU.choose(d, a.k, o.v); return [hourList(d).length ? hrTimes(hourList(d), d.hr.br) : '', d.q, d.a, MU.note(d)]; }"
    for x, l, want in [
        ('JCB 9 થી 1, 6 કલાક', 'સમય પ્રમાણે', ['9:00 AM–1:00 PM', 4, 0, 'JCB 9:00 AM–1:00 PM']),
        ('JCB 9 થી 1, 6 કલાક', 'કહ્યા પ્રમાણે', ['', 6, 0, 'JCB']),
        ('JCB 6 થી 8 1200 લેખે', '6:00–8:00 PM', ['6:00–8:00 PM', 2, 2400, 'JCB 6:00–8:00 PM = 2 કલાક × ₹1,200']),
        ('JCB 9 કલાક, 1 કલાક રિસેસ', 'હા, 8 કલાક', ['', 8, 0, 'JCB']),
        ('JCB 8 કલાક 1200', 'એક કલાકનો ભાવ', ['', 8, 9600, 'JCB 8 કલાક × ₹1,200']),
        ('JCB 8 કલાક 1200', 'કુલ રકમ', ['', 8, 1200, 'JCB 8 કલાક']),
        ('JCB 3 થી 4 કલાક 1200 લેખે', '3:', ['', 3, 3600, 'JCB 3 કલાક × ₹1,200']),
        ('JCB 3 થી 4 કલાક 1200 લેખે', '4:', ['', 4, 4800, 'JCB 4 કલાક × ₹1,200']),
        ('જીગાભાઈનું JCB 3 થી 4 કલાક 1200 લેખે ઉધાર', '3', ['', 3, 3600, 'JCB 3 કલાક × ₹1,200']),
        ('જીગાભાઈનું JCB 3 થી 4 કલાક ચાલ્યું', '3', ['', 3, 0, 'JCB']),
    ]:
        g = ev(TAP, [x, l])
        chk(x + ' → ' + l, g == want, g)

    # 4 the voice
    V = ev("(x) => chatVoice(x)", 'JCB · 9:00 AM–1:00 PM, 2:00–6:30 PM. 9:00 PM–12:00 AM. આજે હજુ 1:15 PM વાગ્યા નથી.')
    chk('the voice says morning and evening, not AM and PM', V == 'JCB, સવારે 9 થી બપોરે 1, બપોરે 2 થી સાંજે 6 ને 30. રાત્રે 9 થી રાત્રે 12. આજે હજુ બપોરે 1 ને 15 વાગ્યા નથી.', V)

    VS = "(x) => { const a = MU.parse(x).answers[0]; return a ? chatVoice(chatAnswer(a, 0, null)) : ''; }"
    for x, w in [
        ('JCB 9 થી 1 અને 2 થી 6:20 કેટલા કલાક થયા?', 'JCB સવારે 9 થી બપોરે 1, બપોરે 2 થી સાંજે 6 ને 20: કુલ 8 કલાક 20 મિનિટ. આ ફક્ત ગણતરી છે, નોંધ્યું નથી.'),
        ('JCB 9 થી 6, 1 કલાક રિસેસ, 1200 લેખે કેટલા થાય?', 'JCB સવારે 9 થી સાંજે 6, રિસેસ 60 મિનિટ: કુલ 8 કલાક. એક હજાર બસો રૂપિયાના ભાવે નવ હજાર છસો રૂપિયા. આ ફક્ત ગણતરી છે, નોંધ્યું નથી.'),
    ]:
        g = ev(VS, x)
        chk('a sum in the talk: ' + x, g == w, g)

    # 5 questions
    A = lambda x: ev("(x) => MU.parse(x).answers.map((a) => [a.title, a.big, (a.list || []).map((r) => r.sub)])", x)
    g = A('જીગાભાઈનું JCB આ મહિને કેટલા કલાક ચાલ્યું?')
    chk('the hours of one owner, with the times', len(g) == 1 and g[0][1] == '8.33 કલાક' and '9:00\u00a0AM–1:00\u00a0PM' in g[0][2][0], g)
    g = A('JCB આ મહિને કેટલા કલાક ચાલ્યું?')
    want = ev("[...S.rec.values()].filter((r) => !r.x && r.c === 'mach' && (r.t === 'bill' || r.t === 'exp') && r.s === UI.site && r.d.slice(0, 7) === '2026-12' && r.d <= todayISO()).reduce((t, r) => t + (r.qu === 'કલાક' ? r.q : Number((/([\\d.]+) કલાક/.exec(r.n || '') || [0, 0])[1])), 0)")
    chk('all the hours of a month', len(g) == 1 and g[0][1] == ('%g કલાક' % round(want, 2)), [g, want])
    g = A('JCB આજે કેટલા વાગ્યા સુધી ચાલ્યું?')
    chk('until when it ran', len(g) == 1 and '8.33 કલાક' == g[0][1] and '6:20\u00a0PM' in g[0][2][0], g)
    # two machines in the books: the hours of the one he asks for, by the name in the note (else by its owner's name)
    ev("""() => { for (const [id, pt, d, n, q] of [['w1', 'pjig', '2026-12-03', 'JCB 9:00 AM–1:00 PM', 4], ['w2', 'pjig', '2026-12-04', 'હાઇડ્રા 2:00–5:00 PM', 3], ['w3', 'pshj', '2026-12-05', 'પાયા 2:00–4:30 PM', 2.5], ['w4', 'pjig', '2026-12-08', 'જેસીબી', 6]])
      putLocal({ id, t: 'bill', c: 'mach', pt, d, n, q, qu: 'કલાક', a: 0, s: UI.site }, { silent: true }); }""")
    HRS = """([rx, a, b]) => Math.round([...S.rec.values()].filter((r) => !r.x && r.c === 'mach' && (r.t === 'bill' || r.t === 'exp') && r.s === UI.site && r.d >= a && r.d <= b && new RegExp(rx, 'i').test((/jcb|જેસીબી|હાઇડ્રા|hydra|પોકલેન/i.exec((r.n || '') + ' ' + (r.pt ? nameOf(r.pt) : '')) || [''])[0]))
      .reduce((t, r) => t + (r.qu === 'કલાક' ? r.q : Number((/([\\d.]+) કલાક/.exec(r.n || '') || [0, 0])[1])), 0) * 100) / 100"""
    for x, t1, rx, a, b1 in [
        ('JCB આ મહિને કેટલા કલાક ચાલ્યું?', 'JCB: કલાક, Dec 2026', 'jcb|જેસીબી', '2026-12-01', '2026-12-22'),
        ('હાઇડ્રા આ મહિને કેટલા કલાક ચાલ્યું?', 'હાઇડ્રા: કલાક, Dec 2026', 'હાઇડ્રા|hydra', '2026-12-01', '2026-12-22'),
        ('JCB 1 થી 10 ડિસેમ્બર કેટલા કલાક ચાલ્યું?', 'JCB: કલાક, 01 Dec થી 10 Dec', 'jcb|જેસીબી', '2026-12-01', '2026-12-10'),
        ('હાઇડ્રા 1-10 ડિસેમ્બર કેટલા કલાક ચાલ્યું?', 'હાઇડ્રા: કલાક, 01 Dec થી 10 Dec', 'હાઇડ્રા|hydra', '2026-12-01', '2026-12-10'),
    ]:
        g, n1 = A(x), ev(HRS, [rx, a, b1])
        chk(x, len(g) == 1 and g[0][0] == t1 and g[0][1] == '%g કલાક' % n1 and n1 > 0, [g, n1])
    g = A('જીગાભાઈનું JCB 1 થી 10 ડિસેમ્બર કેટલા કલાક ચાલ્યું?')
    chk('one of an owner\'s two machines', len(g) == 1 and g[0][:2] == ['Jigabhai નું JCB: 01 Dec થી 10 Dec', '10 કલાક'], g)
    g = A('જીગાભાઈનું JCB 11 થી 12 ઓક્ટોબર કેટલા કલાક ચાલ્યું?')
    chk('no hours in those days: said so', len(g) == 1 and g[0][:2] == ['Jigabhai નું JCB: 11 Oct થી 12 Oct', '0 કલાક'], g)
    g = A('જીગાભાઈનું મશીન 1 થી 10 ડિસેમ્બર કેટલા કલાક ચાલ્યું?')
    chk('both of them', len(g) == 1 and g[0][:2] == ['Jigabhai નું મશીન: 01 Dec થી 10 Dec', '13 કલાક'], g)
    # a span of days with the month told once: the same answer as with both dates told whole
    odd = []
    for _ in range(120):
        mo, mn = rnd.choice([('ડિસેમ્બર', 12), ('નવેમ્બર', 11), ('ઓક્ટોબર', 10)])
        a = rnd.randrange(1, 20)
        b1 = rnd.randrange(a + 1, 22)
        q = rnd.choice(['કેટલો ખર્ચ થયો?', 'કેટલી મજૂરી થઈ?', 'કેટલો ઉપાડ આપ્યો?', 'JCB કેટલા કલાક ચાલ્યું?'])
        x = rnd.choice(['%d થી %d %s' % (a, b1, mo), '%d-%d %s' % (a, b1, mo), '%sની %d થી %d તારીખ' % (mo, a, b1), '%d %sથી %d %s' % (a, mo, b1, mo), '%d %sથી %d તારીખ સુધી' % (a, mo, b1), '%d થી %d %s સુધી' % (a, b1, mo)])
        w = '%d %s થી %d %s' % (a, mo, b1, mo)
        g1, g2 = A(x + ' ' + q), A(w + ' ' + q)
        if g1 != g2 or len(g1) != 1 or ('%02d %s થી %02d %s' % (a, {12: 'Dec', 11: 'Nov', 10: 'Oct'}[mn], b1, {12: 'Dec', 11: 'Nov', 10: 'Oct'}[mn])) not in g1[0][0]:
            odd.append((x + ' ' + q, g1, g2))
    for o in odd[:5]:
        print('   span:', json.dumps(o, ensure_ascii=False)[:500])
    chk('a span of days with the month told once', not odd, len(odd))
    # a sum of his own times: no entry, and no question to the books
    B1 = "(L) => L.map((x) => { const R = MU.parse(x); return [R.drafts.length + R.notes.length + R.miss.length, R.answers.map((a) => [a.big, (a.add || []).map((o) => o.x)])]; })"
    Q = []
    while len(Q) < 600:
        kind = rnd.choice(SURE + BARE)
        L = day(kind)
        S1 = [span(a, b1, kind) for a, b1 in L]
        if not all(S1):
            continue
        lat, hin = kind == 'lat', kind == 'hin'
        t = (' ane ' if lat else ' और ' if hin else rnd.choice([' અને ', ', '])).join(S1)
        m = rnd.choice(['JCB ', '']) if not hin else 'JCB '
        tot = sum(b1 - a for a, b1 in L)
        br = 0
        if tot > 150 and not lat and not hin and rnd.random() < 0.3:
            t, br = t + ', 1 કલાક રિસેસ', 60
        r = rnd.choice([0, 0, 900, 1200, 1500])
        x = m + t + ((' %d lekhe' if lat else ' %d के भाव से' if hin else rnd.choice([' %d લેખે', ', %d ના ભાવે'])) % r if r else '')
        end = ' ketla kalak thay?' if lat else ' कितने घंटे हुए?' if hin else rnd.choice([' કેટલા કલાક થાય?', ' કેટલા કલાક થયા', ' તો કેટલા કલાક?'])
        if r:
            end = ' ketla thay?' if lat else ' कितने हुए?' if hin else rnd.choice([' કેટલા થાય?', ' કેટલા રૂપિયા થાય?', ' તો કેટલા થયા'])
        n = tot - br
        want = '₹' + re.sub(r'(?<=\d)(?=(\d\d)*\d\d\d$)', ',', str(int(n * r / 60 + 0.5))) if r else ' '.join(w for w in ['%d કલાક' % (n // 60) if n >= 60 else '', '%d મિનિટ' % (n % 60) if n % 60 else ''] if w)
        Q.append((x + end, want, bool(m)))
    G3 = ev(B1, [q for q, _, _ in Q])
    odd = [(q, g, w) for (q, w, m), g in zip(Q, G3) if g[0] != 0 or len(g[1]) != 1 or g[1][0][0] != w or bool(g[1][0][1]) != m]
    for q, g, w in odd[:8]:
        print('   sum:', q, '|', json.dumps(g, ensure_ascii=False)[:300], '| wanted', w)
    print('     sums: %d, %d otherwise' % (len(Q), len(odd)))
    chk('sums of his own times', not odd, len(odd))
    chk('no error on the page', not errs, errs)
    b.close()
    srv.shutdown()


with sync_playwright() as p:
    main(p)
print('%d checks passed, %d failed' % (OK[0], len(BAD)))
sys.exit(1 if BAD else 0)
