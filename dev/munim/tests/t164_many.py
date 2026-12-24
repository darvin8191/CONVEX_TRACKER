# t164_many.py <build folder> : thousands of messages with known truth (corpus/sayings.py), read as the box reads them. What is ready to be saved with
# one tap must be right: whose, how much, which day, from which pocket, how the overtime counts. A question is allowed, a wrong card is not.
# The clock: 22 Dec 2026.
import sys, os, json, collections, datetime
HERE = os.path.dirname(os.path.abspath(__file__))
os.environ['APP'] = os.path.abspath(sys.argv[1])
sys.path[:0] = [HERE, os.path.join(HERE, 'corpus')]
sys.dont_write_bytecode = True
import judge, sayings
from playwright.sync_api import sync_playwright

T0 = datetime.date(2026, 12, 22)
JS = r"""(xs) => xs.map(x => { try { const R = MU.parse(x); return { d: R.drafts.map(d => { let rec = null; try { rec = d.ask.some(a => a.k === 'who' || a.k === 'type') ? null : MU.toRec(JSON.parse(JSON.stringify(d))); } catch (e) {}
  return { t: d.t, a: d.a || 0, gs: d.gs || 0, dd: d.dd || {}, ra: d.ra || '', d: d.d, who: [d.g || '', d.l || '', d.pt || ''], p: d.p, p2: d.p2 || '', m: d.m, m2: d.m2 || '', c: d.c || '', it: d.it || '', q: d.q || 0, q2: d.q2 || 0, wn: d.wn || 0,
    hard: !!(d.stop || d.ask.some(a => !a.soft) || (d.need || []).length), rec: d.t === 'att' ? rec : null }; }), told: R.answers.length + R.miss.length + R.notes.length }; } catch (e) { return { err: String(e) }; } })"""


def bill(o, d):  # what is wrong with the card of a client's bill
    if d['t'] != 'inc': return 'type ' + d['t']
    dd = {k: v for k, v in d['dd'].items() if v}
    if d['a'] != o['net']: return 'amount %s' % d['a']
    if o['g'] and d['gs'] != o['g'] and not (not d['gs'] and dd and dd == o['cuts']): return 'gross %s' % d['gs']
    if dd != o['cuts']: return 'cuts %s' % dd
    if o['no'] and d['ra'] not in ('', 'RA-%d' % o['no']): return 'number ' + d['ra']
    return ''


def day(o, d):  # and with the card of an everyday entry
    if d['t'] not in o['t'].split('/'): return 'type ' + d['t']
    if d['d'] != (T0 + datetime.timedelta(o.get('d') or 0)).isoformat(): return 'day ' + d['d']
    R = d['rec'] or []
    if o['t'] == 'att':
        z = next((r for r in R if o['who'] in (r.get('l'), r.get('g'))), None)
        if not z: return 'who'
        if 'cnt' in o: return '' if {k: v for k, v in (z.get('c') or {}).items() if v} == o['cnt'] else 'men %s' % z.get('c')
        if any(r.get('l') != o['who'] for r in R): return 'others too'
        if float(z.get('v', -1)) != float(o['v']): return 'day %s' % z.get('v')
        return '' if float(z.get('oh') or 0) == float(o.get('oh', 0)) else 'overtime %s' % z.get('oh')
    if 'who' in o and o['who'] not in d['who']: return 'who'
    if abs(d['a'] - o['a']) > .5: return 'amount %s' % d['a']
    if 'c' in o and d['c'] != o['c']: return 'head ' + d['c']
    if 'it' in o and d['it'] != o['it']: return 'goods ' + d['it']
    if 'q' in o and all(abs(d[k] - o['q'] * n) > 1e-6 for k, n in (('q', 1), ('q2', 1), ('wn', 1000))): return 'quantity %s' % d['q']
    for k in ('p', 'p2', 'm', 'm2'):
        if k in o and d[k] != o[k]: return '%s %s' % (k, d[k])
    if 'm' not in o and o['t'] in ('upad/settle', 'exp') and d['m'] != 'cash': return 'm ' + d['m']
    return '' if 'p' in o or d['p'] == 'darvin' else 'p ' + d['p']


def one(o, r, f):
    if r.get('err'): return 'wrong', r['err']
    D = r['d']
    if not D: return ('ask', 'told') if r['told'] else ('wrong', 'lost without a word')
    if all(d['hard'] for d in D): return 'ask', ''
    if len(D) > 1: return 'wrong', '%d cards' % len(D)
    w = f(o, D[0])
    return ('wrong', w) if w else ('ok', '')


def each(o, r):  # several entries in one message
    if r.get('err'): return 'wrong', r['err']
    D, why, by, on = list(r['d']), [], '', None
    for w in o['want']:
        on = w.get('d') or (None if any(z in w['x'] for z in ('આજે', 'aaje', 'today')) else on)
        # a day, and who paid, may be carried on from the entry before it: that is how the reader is meant to work
        ways = [w, dict(w, d=on)] if o['j'] == '\n' and on and not w.get('d') else [w]
        if by and 'p' not in w: ways += [dict(x, p=by) for x in ways]
        by = w.get('p', by) if w['t'] != 'xfer' else by
        i = next((i for i, d in enumerate(D) if any(not day(x, d) for x in ways)), None)
        if i is None: why.append(w['x'])
        else: D.pop(i)
    if not why and not D: return 'ok', ''
    if not why: return ('wrong' if any(not d['hard'] for d in D) else 'ask'), 'more cards than were told'
    if len(why) <= sum(d['hard'] for d in D) or (len(why) > len(D) and r['told']): return 'ask', ''
    return 'wrong', ' | '.join(why)


def new1(o, r):  # a man in no list among known entries: his own card, held back with a question, and the others as they were told
    if r.get('err'): return 'wrong', r['err']
    D, n = list(r['d']), o['new']
    i = next((i for i, d in enumerate(D) if d['hard'] and ((n['t'] == 'att' and d['t'] == 'att') or (n['t'] == 'pay' and d['t'] in ('upad', 'settle', 'pay', 'xfer', 'exp', 'lout', 'lrep') and d['a'] == n['a']))), None)
    if i is None: return ('ask', 'told') if r['told'] else ('wrong', 'lost: ' + n['x'])
    D.pop(i)
    return each(dict(o), dict(r, d=D))


def men(o, r):  # the attendance of several men: each with his day and his overtime as it counts, nobody twice, nobody who was not told
    if r.get('err'): return 'wrong', r['err']
    D, got, hard = list(r['d']), {}, 0
    if o.get('also'):  # an everyday entry beside it
        i = next((i for i, d in enumerate(D) if not d['hard'] and d['t'] != 'att' and not day(o['also'], d)), None)
        if i is None: return ('ask', '') if any(d['hard'] for d in D) or r['told'] else ('wrong', 'the other entry')
        D.pop(i)
    for d in D:
        if d['hard']:
            hard += 1
            continue
        if d['t'] != 'att': return 'wrong', 'type %s %s' % (d['t'], d['a'])
        for z in d['rec'] or []:
            k = z.get('l') or z.get('g')
            if k in got: return 'wrong', 'twice ' + k
            got[k] = [float(z.get('v') or 0), float(z.get('oh') or 0)]
    w = ['%s %s, told %s' % (k, got[k], x) for k, x in o['want'].items() if k in got and got[k] != [float(x[0]), float(x[1])]] + ['nobody told ' + k for k in got if k not in o['want']]
    if w: return 'wrong', '; '.join(w)
    if all(k in got for k in o['want']): return ('ask' if hard else 'ok'), ''
    return ('ask', '') if hard or r['told'] else ('wrong', 'lost ' + ','.join(k for k in o['want'] if k not in got))


bad = 0
with sync_playwright() as p:
    b, pg = judge.page(p)
    # set, how to judge it, at least this many right at once, at most this many wrong (figures told back to back without a word between them)
    # everyday: since 1.6.5 three of them are asked ("કાળુ 12 મજૂર 3 કારીગર": that crew has no price for a mason)
    for name, O, f, ok, most in (('bills', sayings.bills(), bill, .9, 0), ('bills, other words', sayings.bills2(), bill, .9, 0), ('everyday', sayings.day(), day, .998, 0),
                                 ('two to four at once', sayings.many(), each, .97, 4), ('two to four at once, others', sayings.many(55, 2500), each, .97, 4),
                                 ('a man in no list', sayings.strangers(9, 1500), new1, .98, 0), ('several men at once', sayings.crew(77, 2500), men, 1, 0), ('lists of men', sayings.rolls(), men, .995, 2)):
        R = []
        for i in range(0, len(O), 200): R += pg.evaluate(JS, [o['x'] for o in O[i:i + 200]])
        V = [f(o, r) if f in (each, new1, men) else one(o, r, f) for o, r in zip(O, R)]
        c = collections.Counter(v[0] for v in V)
        fine = c['ok'] >= ok * len(O) and c['wrong'] <= most
        bad += not fine
        print('%s %s: %d messages, right %d, asks %d, wrong %d' % ('ok  ' if fine else 'FAIL', name, len(O), c['ok'], c['ask'], c['wrong']))
        for o, v in [(o, v) for o, v in zip(O, V) if v[0] == 'wrong'][:6 if fine else 25]: print('     %s  ->  %s' % (o['x'].replace('\n', ' / ')[:170], v[1][:160]))
    b.close()
sys.exit(1 if bad else 0)
