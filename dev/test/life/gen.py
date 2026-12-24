#!/usr/bin/env python3
"""CONVEX_TRACKER — a whole TEST site, from the tender to the last deposit back (Jan 2025 – Dec 2026).

Writes entries.json (every entry, who makes it, when, and how: plain save or the real form) and notebook.md (the site's
account worked out by notebook.py, independently of the app). Final payments are worked out by the notebook so that,
at the end, every labour account, supplier, loan, deposit and retention is exactly zero."""
import json, os, re, sys, random, datetime as dt
from fractions import Fraction as Fr

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
from notebook import Book, P, fmt, num, rnd_half_up, fy_of, TYPES_SIGN, CASH  # noqa: E402

TODAY = '2026-12-13'
SCRIPT = re.search(r"var VERSION = '([\d.]+)'", open(os.path.join(HERE, '..', '..', 'apps-script', 'part1.js'), encoding='utf-8').read()).group(1)
AUTO = tuple(int(x) for x in SCRIPT.split('.')) >= (1, 6, 3)  # the script counts a supervisor's overtime by the owner's rule the moment it comes
rng = random.Random(20261213)
SITE, PS, D = '@SITE', '@PS', 'darvin'


def dd(s):
    return dt.date.fromisoformat(s)


def addd(s, n):
    return (dd(s) + dt.timedelta(days=n)).isoformat()


def days(a, b):
    d, e = dd(a), dd(b)
    while d <= e:
        yield d.isoformat()
        d += dt.timedelta(days=1)


HOL = {'2025-03-14', '2025-08-15', '2025-10-20', '2025-10-21', '2025-10-22', '2025-10-23', '2025-10-24', '2025-10-25', '2026-01-14', '2026-03-04'}


def work(s):
    return dd(s).weekday() != 6 and s not in HOL


def sat(s):
    return dd(s).weekday() == 5


def R(p):
    """paise -> rupees as a JSON number"""
    return round(p / 100, 2)


def month_end(ym):
    y, m = int(ym[:4]), int(ym[5:])
    n = dt.date(y + (m == 12), m % 12 + 1, 1) - dt.timedelta(days=1)
    return n.isoformat()


def next_month(ym, k=1):
    y, m = int(ym[:4]), int(ym[5:]) + k
    while m > 12:
        y, m = y + 1, m - 12
    return '%04d-%02d' % (y, m)


def months(a, b):
    m = a
    while m <= b:
        yield m
        m = next_month(m)


# ======================= masters =======================
SETTINGS = {'id': 'settings', 't': 'set', 'div': 2.5, 'hpd': 8,
            'cats': [{'id': 'vyaj', 'l': 'વ્યાજ'}, {'id': 'tndr', 'l': 'ટેન્ડર / ફી'}, {'id': 'gstp', 'l': 'GST ભર્યો'}],
            'wk': [{'k': 'cmp', 'l': 'કમ્પાઉન્ડ વોલ'}]}
PARTIES = [
    ('lfC1', 'TEST GETCO Sankhari', 'client'),
    ('lfV1', 'TEST Ambuja Cement Unjha', 'vendor'),
    ('lfV2', 'TEST Shree Steel Mehsana', 'vendor'),
    ('lfV3', 'TEST Banas Sand Kapchi', 'vendor'),
    ('lfV4', 'TEST Umiya Bricks', 'vendor'),
    ('lfV5', 'TEST Mehsana RMC', 'vendor'),
    ('lfV6', 'TEST Patel Hardware', 'vendor'),
    ('lfV7', 'TEST Jay Ambe JCB', 'vendor'),
    ('lfV8', 'TEST HP Petrol Pump', 'vendor'),
    ('lfM1', 'TEST Manubhai Centering', 'mukadam'),
    ('lfM2', 'TEST Ramesh Sariya', 'mukadam'),
    ('lfM3', 'TEST Kalu Khodkam', 'mukadam'),
    ('lfM4', 'TEST Bhikha Bharai', 'mukadam'),
    ('lfL1', 'TEST Narsinh dada', 'lender'),
    ('lfL2', 'TEST Kanubhai Mitra', 'lender'),
]
F0 = '2000-01-01'
GANGS = {
    'lfGK': {'id': 'lfGK', 't': 'gang', 'n': 'TEST ખોદકામ — કાળુ', 'wk': 'khod', 's': SITE, 'md': 'count', 'pm': 'gang', 'pt': 'lfM3', 'act': True,
             'bsl': [{'f': F0, 'b': 'att'}],
             'sk': [{'k': 'maj', 'l': 'મજૂર', 'rates': [{'f': F0, 'r': 500}, {'f': '2025-05-01', 'r': 520}]}, {'k': 'bai', 'l': 'બાઈ', 'rates': [{'f': F0, 'r': 450}]}]},
    'lfGS': {'id': 'lfGS', 't': 'gang', 'n': 'TEST સેન્ટિંગ — મનુભાઈ', 'wk': 'sent', 's': SITE, 'md': 'names', 'pm': 'gang', 'pt': 'lfM1', 'act': True,
             'bsl': [{'f': F0, 'b': 'mapa'}]},
    'lfGB': {'id': 'lfGB', 't': 'gang', 'n': 'TEST ભરાઈ — ભીખાભાઈ', 'wk': 'bhar', 's': SITE, 'md': 'count', 'pm': 'gang', 'pt': 'lfM4', 'act': True,
             'bsl': [{'f': F0, 'b': 'att'}],
             'sk': [{'k': 'kar', 'l': 'કારીગર', 'rates': [{'f': F0, 'r': 750}]}, {'k': 'maj', 'l': 'મજૂર', 'rates': [{'f': F0, 'r': 520}, {'f': '2025-09-01', 'r': 540}]}]},
    'lfGC': {'id': 'lfGC', 't': 'gang', 'n': 'TEST કમ્પાઉન્ડ વોલ — ગોવિંદ', 'wk': 'cmp', 's': SITE, 'md': 'names', 'pm': 'member', 'act': True,
             'bsl': [{'f': F0, 'b': 'att'}]},
    # set up by hajri by mistake; the owner corrects it to measurement "from the start" with the gang form (see UI steps)
    'lfGBB': {'id': 'lfGBB', 't': 'gang', 'n': 'TEST સળિયા — રમેશ', 'wk': 'sal', 's': SITE, 'md': 'names', 'pm': 'gang', 'pt': 'lfM2', 'act': True,
              'bsl': [{'f': F0, 'b': 'att'}]},
}
# labourers: id, name, gang, rates, from, to
LABS = [
    ('lfS1', 'TEST Manu (કારીગર)', 'lfGS', [(F0, 780), ('2025-11-01', 820)], '2025-04-14', '2026-01-31'),
    ('lfS2', 'TEST Jaga', 'lfGS', [(F0, 620)], '2025-04-14', '2026-01-31'),
    ('lfS3', 'TEST Bhuro', 'lfGS', [(F0, 620)], '2025-04-14', '2026-01-31'),
    ('lfS4', 'TEST Lakho', 'lfGS', [(F0, 560)], '2025-04-14', '2026-01-31'),
    ('lfS5', 'TEST Kishan', 'lfGS', [(F0, 520)], '2025-04-14', '2025-12-15'),
    ('lfS6', 'TEST Vala', 'lfGS', [(F0, 500)], '2025-06-02', '2026-01-31'),
    ('lfW1', 'TEST Govind (કડિયો)', 'lfGC', [(F0, 700), ('2025-10-01', 750)], '2025-07-01', '2026-01-24'),
    ('lfW2', 'TEST Jivan (કડિયો)', 'lfGC', [(F0, 650), ('2025-10-01', 700)], '2025-07-01', '2026-01-24'),
    ('lfW3', 'TEST Hira (કડિયો)', 'lfGC', [(F0, 600), ('2025-10-01', 650)], '2025-07-01', '2026-01-24'),
    ('lfW4', 'TEST Ramila', 'lfGC', [(F0, 480), ('2025-10-01', 530)], '2025-07-01', '2026-01-24'),
    ('lfW5', 'TEST Savita', 'lfGC', [(F0, 480), ('2025-10-01', 530)], '2025-09-01', '2026-01-24'),
    ('lfB1', 'TEST Ramesh (સળિયા)', 'lfGBB', [(F0, 720)], '2025-04-07', '2025-10-31'),
    ('lfB2', 'TEST Dinesh', 'lfGBB', [(F0, 620)], '2025-04-07', '2025-10-31'),
    ('lfB3', 'TEST Arjun', 'lfGBB', [(F0, 560)], '2025-04-07', '2025-10-31'),
    ('lfB4', 'TEST Sanjay', 'lfGBB', [(F0, 520)], '2025-05-05', '2025-10-31'),
    ('lfLC', 'TEST Chowkidar Lakhabhai', '', [(F0, 450), ('2026-01-01', 500)], '2025-03-01', '2026-04-30'),
    ('lfLH', 'TEST Helper Mukesh', '', [(F0, 500), ('2025-11-01', 550)], '2025-03-10', '2026-02-28'),
    ('lfLD', 'TEST Bhagu (DLP repair)', '', [(F0, 600)], '2026-10-15', '2026-11-14'),
]
LAB = {}
for lid, n, g, rates, f, t in LABS:
    r = {'id': lid, 't': 'lab', 'n': n, 'k': 'L', 's': SITE, 'act': True, 'ph': '', 'rates': [{'f': x, 'r': y} for x, y in rates]}
    if g:
        r['g'] = g
    LAB[lid] = r
PAR = {pid: {'id': pid, 't': 'party', 'n': n, 'k': k, 'ph': ''} for pid, n, k in PARTIES}

# ======================= events =======================
EV = []  # puts: {'act': action date, 'who', 'key', 'rec', 'via', 'late'}
SEQ = [0]
FINAL = {}  # key -> final record (placeholders kept)
STEPS_X = []  # edits / deletes / acks / ui / probes: {'act', 'who', 'kind', ...}


def put(rec, who='own', act=None, via='put', late=False, key=None):
    SEQ[0] += 1
    if key is None:
        key = rec['id'] if 'id' in rec else ('k%05d' % SEQ[0])
    if 'id' not in rec:
        rec['id'] = key if who == 'own' or rec['t'] == 'att' else '@' + key
    EV.append({'act': act or rec['d'], 'who': who, 'key': key, 'rec': rec, 'via': via, 'late': late, 'seq': SEQ[0]})
    FINAL[key] = json.loads(json.dumps(rec))
    return key


def tx(t, d, a_p, who='own', **k):
    """a money entry with the fields the form writes for its type"""
    cash = t in CASH or t == 'cnt'
    r = {'t': t, 'd': d, 'a': R(a_p), 's': k.pop('s', SITE), 'n': k.pop('n', '')}
    if t in ('xfer', 'open', 'lin', 'lrep', 'lout', 'lrec') and 'sflag' not in k:
        pass
    r['p'] = k.pop('p', D if who == 'own' else PS) if cash else ''
    r['m'] = k.pop('m', 'cash') if t not in ('bill', 'mapa', 'cnt') else ('cash' if t == 'cnt' else '')
    r['c'] = k.pop('c', '') if t in ('exp', 'bill', 'dep', 'depr') else ''
    r['pt'] = k.pop('pt', '')
    r['l'] = k.pop('l', '') if t in ('upad', 'settle', 'mapa') else ''
    if t in ('upad', 'settle', 'mapa') and k.get('g'):
        r['g'] = k.pop('g')
        r['l'] = ''
    for x in list(k):
        if x in ('act', 'via', 'late', 'key', 'who'):
            continue
        r[x] = k.pop(x)
    return r


def T(t, d, a_p, who='own', act=None, via='put', late=False, key=None, **k):
    return put(tx(t, d, a_p, who, **k), who=who, act=act, via=via, late=late, key=key)


def edit(key, patch, act, who='own'):
    STEPS_X.append({'act': act, 'who': who, 'kind': 'edit', 'key': key, 'patch': patch})
    FINAL[key].update(json.loads(json.dumps(patch)))
    if FINAL[key]['t'] == 'xfer' and any(x in patch for x in ('a', 'd', 'p', 'p2', 'm', 'm2')):
        FINAL[key].pop('ak', None)


def delete(key, act, who='own'):
    STEPS_X.append({'act': act, 'who': who, 'kind': 'del', 'key': key})
    FINAL[key]['x'] = True


def ack(key, act):
    STEPS_X.append({'act': act, 'who': 'sup', 'kind': 'ack', 'key': key})
    FINAL[key]['ak'] = 1


def step(act, who, kind, **k):
    s = {'act': act, 'who': who, 'kind': kind}
    s.update(k)
    STEPS_X.append(s)
    return s


# ---------- 1. attendance (all marked by the supervisor on his phone) ----------
def att_name(lid, d, v, oh=0):
    r = {'id': lid + '_' + d, 't': 'att', 'l': lid, 's': SITE, 'd': d, 'v': v}
    if oh:
        r['oh'] = oh
    return put(r, who='sup')


def att_count(gid, d, c, oh=None):
    r = {'id': gid + '_' + d, 't': 'att', 'g': gid, 's': SITE, 'd': d, 'c': c}
    if oh:
        r['oh'] = oh
    return put(r, who='sup')


OTS = [0.5, 1, 1.5, 2, 2.5, 3, 4]
for lid, n, g, rates, f, t in LABS:
    for d in days(f, t):
        if lid == 'lfLC':
            if rng.random() < 0.03:
                continue
            att_name(lid, d, 1 if rng.random() > 0.04 else 0.5)
            continue
        if lid == 'lfLD':
            continue
        if not work(d):
            continue
        if g == 'lfGBB' and rng.random() < 0.18:
            continue
        x = rng.random()
        if lid == 'lfLH':
            v = 1 if x < 0.9 else 0.5 if x < 0.93 else None
            if v is not None:
                att_name(lid, d, v, 2 if v == 1 and rng.random() < 0.1 else 0)
            continue
        if x < 0.80:
            v = 1
        elif x < 0.86:
            v = 0.5
        elif x < 0.90:
            v = 1.5
        elif x < 0.91:
            v = 2
        elif x < 0.93:
            v = 0  # marked A
        else:
            continue  # not marked = absent
        oh = rng.choice(OTS) if v == 1 and rng.random() < (0.12 if g != 'lfGC' else 0.05) else 0
        att_name(lid, d, v, oh)
# the DLP repair man: 12 days in the supervisor's last two months
for d in sorted(rng.sample([x for x in days('2026-10-15', '2026-11-14') if work(x)], 12)):
    att_name('lfLD', d, 1, rng.choice([0, 0, 1, 2]))
# head-count gangs
for d in days('2025-03-10', '2025-05-24'):
    if not work(d):
        continue
    c = {'maj': rng.randint(9, 14), 'bai': rng.randint(4, 7)}
    oh = {}
    if rng.random() < 0.15:
        oh['maj'] = rng.choice([4, 6, 8, 12])
        if rng.random() < 0.3:
            oh['bai'] = rng.choice([2, 4])
    att_count('lfGK', d, c, oh)
for d in days('2025-05-15', '2025-11-29'):
    if not work(d) or rng.random() > 0.38:
        continue
    c = {'kar': rng.randint(3, 5), 'maj': rng.randint(10, 16)}
    oh = {}
    if rng.random() < 0.5:
        oh = {'kar': rng.randint(2, 8), 'maj': 2 * rng.randint(2, 12)}
    att_count('lfGB', d, c, oh)

# corrections of hajri before the month's account: the owner halves one day, the supervisor removes a wrong mark
k_att = 'lfS2_2025-06-18'
if k_att not in FINAL:
    att_name('lfS2', '2025-06-18', 1)
step('2025-06-30', 'own', 'ui-att', key=k_att, lab='lfS2', d='2025-06-18', v=0.5)
FINAL[k_att]['v'] = 0.5
FINAL[k_att]['x'] = False
k_lc = next(k for k in sorted(FINAL) if k.startswith('lfLC_2025-09-'))
delete(k_lc, '2025-09-30', who='sup')

# ---------- 1b. how overtime counts (v1.6.3) ----------
# The supervisor's phone writes hours only. The owner says how they count: a rule for a gang (what came from the supervisor is
# counted by it by the script itself, before 1.6.3 with one Save at the end of the month), a recount from a date, and single days by hand. `set` = what must be
# stored then: oh = the hours that count (so every sum below is right without knowing more), om = how they were made.
def ot_kept(h, x=None, f=None):
    h = Fr(str(h))
    o = Fr(str(f)) * 8 if f else h * Fr(str(x))
    n = lambda v: int(v) if v.denominator == 1 else float(v)
    w = {'f': f} if f else {'x': x}
    return n(o), dict({'h': n(h)}, **w, o=n(o))


def ot_all(gid, frm, to, x):
    st = {}
    for k in sorted(FINAL):
        v = FINAL[k]
        lab = LAB.get(v.get('l') or '')
        if v['t'] != 'att' or v.get('x') or not v.get('oh') or not (frm <= v['d'] <= to) or (v.get('g') or (lab or {}).get('g')) != gid:
            continue
        if isinstance(v['oh'], dict):
            z = {s: ot_kept(h, x) for s, h in v['oh'].items()}
            st[k] = {'oh': {s: q[0] for s, q in z.items()}, 'om': {s: q[1] for s, q in z.items()}}
        else:
            o, m = ot_kept(v['oh'], x)
            st[k] = {'oh': o, 'om': m}
    for k, p in st.items():
        FINAL[k].update(json.loads(json.dumps(p)))
    return st


step('2025-07-31', 'own', 'ui-ot-rule', g='lfGB', x=2)
for ym in ('2025-08', '2025-09', '2025-10', '2025-11'):
    was = {k: json.loads(json.dumps(FINAL[k])) for k in FINAL if FINAL[k]['t'] == 'att'}
    st = ot_all('lfGB', ym + '-01', ym + '-31', 2)
    assert st, ym
    step(ym + '-28', 'own', 'ot-auto' if AUTO else 'ui-ot-odd', g='lfGB', n=len(st), hours=sum(sum(was[k]['oh'].values()) for k in st), set=st)
_rg = ot_all('lfGBB', '2025-09-10', '2025-09-30', 1.5)
assert len(_rg) > 3
step('2025-09-30', 'own', 'ui-ot-range', g='lfGBB', x=1.5, frm='2025-09-10', set=_rg)  # (the gang is stopped in October)
if AUTO:  # its last weeks: the rule is there now, so what the supervisor writes comes counted by it
    _oc = ot_all('lfGBB', '2025-10-01', '2025-12-31', 1.5)
    assert len(_oc) > 3
    step('2025-10-31', 'own', 'ot-auto', g='lfGBB', n=len(_oc), hours=0, set=_oc)
_free = [k for k in sorted(FINAL) if FINAL[k]['t'] == 'att' and FINAL[k].get('v') == 1 and not FINAL[k].get('oh') and not FINAL[k].get('x')]
for pre, h, x, f in [('lfS1_2025-06-', 3, 2.5, None), ('lfS2_2025-07-', 5, None, 1), ('lfS3_2025-08-', 2, None, 0.5), ('lfW1_2025-', 4, 2, None), ('lfLH_2025-09-', 4, 1.5, None)]:
    k = next(z for z in _free if z.startswith(pre))
    o, m = ot_kept(h, x, f)
    FINAL[k].update({'oh': o, 'om': dict(m)})
    step(FINAL[k]['d'], 'own', 'ui-ot', key=k, lab=FINAL[k]['l'], d=FINAL[k]['d'], h=h, way=('f:%s' % f if f else str(x) if x in (1.5, 2) else 'o:%s' % x), set={k: {'oh': o, 'om': m}})

# ---------- 2. measurement bills (owner) ----------
MAST = [SETTINGS] + list(GANGS.values()) + list(LAB.values()) + list(PAR.values())
MAST_FINAL_BSL = {'lfGS': [{'f': F0, 'b': 'mapa'}, {'f': '2026-01-01', 'b': 'att'}], 'lfGBB': [{'f': F0, 'b': 'mapa'}]}


def labbook(extra=()):
    ms = json.loads(json.dumps(MAST))
    for m in ms:
        if m['id'] in MAST_FINAL_BSL:
            m['bsl'] = MAST_FINAL_BSL[m['id']]
    return Book(ms + [v for v in FINAL.values() if v['t'] in ('att', 'upad', 'settle', 'mapa')] + list(extra), hpd=8)




def att_earn(gid, frm, to, counted_only=False):
    t = 0
    for a in LB.atts:
        if frm <= a['d'] <= to:
            i = LB.att_i[a['id']]
            if i['g'] == gid and (i['counted'] or not counted_only):
                t += i['e']
    return t


LB = labbook()
MAPA = {}
# centering by sqft at ₹24 (month-end), a bill after the switch to hajri (compare only)
for ym in months('2025-04', '2025-12'):
    e = att_earn('lfGS', ym + '-01', month_end(ym))
    q = Fr(rnd_half_up(Fr(e, 100) * Fr(135, 100) / 24 * 10), 10)  # sqft to 0.1
    d = max(x for x in days(ym + '-01', month_end(ym)) if work(x))
    MAPA[('GS', ym)] = T('mapa', d, rnd_half_up(q * 24 * 100), g='lfGS', q=float(q), qu='sqft', rt=24, n='સેન્ટિંગ માપ ' + ym)
T('mapa', '2026-01-20', rnd_half_up(Fr('412.5') * 24 * 100), g='lfGS', q=412.5, qu='sqft', rt=24, n='જાન્યુ. માપ (હવે હાજરી પ્રમાણે — સરખામણી)')
# bar bending by weight: ₹4,500 / MT, twice a month
for ym in months('2025-04', '2025-10'):
    for half, (a, b) in enumerate([(ym + '-01', ym + '-15'), (ym + '-16', month_end(ym))]):
        e = att_earn('lfGBB', a, b)
        if not e:
            continue
        mt = Fr(rnd_half_up(Fr(e, 100) * Fr(140, 100) / 4500 * 1000), 1000)
        d = max(x for x in days(a, b) if work(x))
        MAPA[('GBB', ym, half)] = T('mapa', d, rnd_half_up(mt * 4500 * 100), g='lfGBB', q=float(mt), qu='MT', rt=4500, n='સળિયા વજન ' + d)
LB = labbook()  # hajri and measurement bills are final from here: payments never change what was earned

# ---------- 3. labour payments ----------
def gang_baki(gid, upto):
    """earned (counted) up to a day minus what was paid up to that day"""
    b = LB.gang_stats(gid)
    e = 0
    for a in LB.atts:
        i = LB.att_i[a['id']]
        if i['g'] == gid and i['counted'] and a['d'] <= upto:
            e += i['e']
    for m in LB.labmoney:
        if m['t'] == 'mapa' and LB.mapa_i[m['id']]['g'] == gid and LB.mapa_i[m['id']]['counted'] and m['d'] <= upto:
            e += P(m['a'])
    paid = 0
    mem = LB.members(gid)
    for v in FINAL.values():
        if v['t'] in ('upad', 'settle') and not v.get('x') and v['d'] <= upto and (v.get('g') == gid or (v.get('l') and v['l'] in mem)):
            paid += P(v['a'])
    return e - paid


def lab_baki(lid, upto):
    e = 0
    for a in LB.atts:
        if a.get('l') == lid and a['d'] <= upto and LB.att_i[a['id']]['counted']:
            e += LB.att_i[a['id']]['e']
    paid = sum(P(v['a']) for v in FINAL.values() if v['t'] in ('upad', 'settle') and not v.get('x') and v.get('l') == lid and v['d'] <= upto)
    return e - paid


def down(p, step_rs):
    s = step_rs * 100
    return (p // s) * s


SUP_ON = lambda d: ('2025-03-03' <= d <= '2026-02-28') or ('2026-10-12' <= d <= '2026-11-30')
for gid, f, t in [('lfGK', '2025-03-10', '2025-05-24'), ('lfGS', '2025-04-14', '2026-01-31'), ('lfGB', '2025-05-15', '2025-11-29'), ('lfGBB', '2025-04-07', '2025-10-31')]:
    # weekly advance on Saturday: ~60% of the week's hajri money
    for d in days(f, t):
        if not sat(d):
            continue
        e = att_earn(gid, addd(d, -6), d)
        a = down(e * 6 // 10, 500)
        if a < 100000:
            continue
        a = min(a, 1000000)  # ≤ ₹10,000 cash to one person in a day
        if a <= 500000 and rng.random() < 0.35 and SUP_ON(d):
            T('upad', d, a, who='sup', g=gid, n='ખર્ચી')
        else:
            T('upad', d, a, g=gid, n='અઠવાડિક ઉપાડ')
    # month account on the 5th of the next month: 90% of what is due, by bank
    for ym in months(f[:7], t[:7]):
        if ym == t[:7]:
            break
        pd = next_month(ym) + '-05'
        b = gang_baki(gid, month_end(ym))
        a = down(b * 9 // 10, 1000)
        if a > 0:
            T('settle', pd, a, g=gid, m='bank', n='મહિનાનો હિસાબ ' + ym)
# a gang advance paid to one member of the centering gang (it counts in the gang account)
for ym in months('2025-05', '2025-12'):
    T('upad', ym + '-18', 100000, l='lfS1', n='Manu ને ઉપાડ (ગેંગ ખાતે)')
# gang paid member by member: weekly kharchi, month-end account exact
GC_M = [l for l in LAB.values() if l.get('g') == 'lfGC']
for l in GC_M:
    lid = l['id']
    f, t = [x for x in LABS if x[0] == lid][0][4:6]
    for d in days(f, t):
        if sat(d) and rng.random() < 0.75:
            a = rng.choice([1000, 1500, 2000]) * 100
            if SUP_ON(d) and rng.random() < 0.4:
                T('upad', d, a, who='sup', l=lid, n='ખર્ચી')
            else:
                T('upad', d, a, l=lid)
    for ym in months(f[:7], t[:7]):
        pd = month_end(ym) if ym != t[:7] else '2026-01-31'
        b = lab_baki(lid, pd)
        if b > 0:
            T('settle', pd, b, l=lid, m='cash' if b <= 1000000 else 'bank', n='મહિનાનો હિસાબ')
        # loose: chowkidar (15th advance, account on the 1st), helper (weekly advance, account on the 1st)
for ym in months('2025-03', '2026-04'):
    T('upad', ym + '-15', 300000, l='lfLC')
    pd = next_month(ym) + '-01'
    b = lab_baki('lfLC', month_end(ym))
    T('settle', pd, b, l='lfLC', n='ચોકીદાર ' + ym)
for ym in months('2025-03', '2026-02'):
    for d in days(ym + '-01', month_end(ym)):
        if sat(d) and d >= '2025-03-15':
            T('upad', d, 150000, who='sup' if rng.random() < 0.6 else 'own', l='lfLH', n='ખર્ચી')
    pd = next_month(ym) + '-01' if ym != '2026-02' else '2026-03-02'
    b = lab_baki('lfLH', month_end(ym))
    if b > 0:
        T('settle', pd, b, l='lfLH', n='Mukesh હિસાબ ' + ym)
# DLP man: paid by the supervisor from his cash
T('upad', '2026-10-25', 200000, who='sup', l='lfLD', n='ઉપાડ')
FINAL_SETTLE = {}
for gid, pd in [('lfGK', '2025-05-31'), ('lfGBB', '2025-11-08'), ('lfGB', '2025-12-06')]:
    b = gang_baki(gid, '9999')
    assert b > 0, (gid, b)
    FINAL_SETTLE[gid] = T('settle', pd, b, g=gid, m='bank', n='આખરી હિસાબ')
# centering: the last account is paid with the gang page's button (amount prefilled by the app), see UI steps
GS_FINAL = gang_baki('lfGS', '9999')
assert GS_FINAL > 0
FINAL_SETTLE['lfGS'] = T('settle', '2026-02-07', GS_FINAL, g='lfGS', m='bank', n='આખરી હિસાબ (સેન્ટિંગ)', via='ui-gsettle', key='gsFinal')
b = lab_baki('lfLD', '9999') - 0
FINAL_SETTLE['lfLD'] = T('settle', '2026-11-15', b, who='sup', l='lfLD', n='આખરી હિસાબ')

# ---------- 4. client: deposits, RA bills, retention ----------
T('exp', '2025-01-06', 590000, m='bank', c='tndr', n='ટેન્ડર ફી — Sankhari 66kV')
T('exp', '2025-01-21', 118000, m='cash', c='tndr', n='સ્ટેમ્પ / notary (ટેન્ડર)')
T('dep', '2025-01-08', 24000000, m='bank', c='emd', pt='lfC1', n='EMD — ટેન્ડર', via='ui-dep', key='emd')
T('dep', '2025-02-20', 122000000, m='bank', c='sd', pt='lfC1', n='Security Deposit 5%', key='sd')
T('dep', '2025-02-22', 5000000, m='bank', c='fdr', pt='lfC1', n='BG margin FDR', key='fdr')
T('depr', '2025-03-05', 24000000, m='bank', c='emd', pt='lfC1', n='EMD પાછી', key='emdBack')
T('depr', '2026-06-30', 5000000, m='bank', c='fdr', pt='lfC1', n='BG છૂટી — FDR પાછી', key='fdrBack')
RA = [('RA-1', '2025-05-12', '1840000'), ('RA-2', '2025-07-14', '3175500'), ('RA-3', '2025-09-16', '4123456.78'), ('RA-4', '2025-11-24', '4580000'),
      ('RA-5', '2026-01-27', '5210000'), ('RA-6', '2026-03-23', '3371043.22'), ('Final', '2026-05-18', '2100000')]
ROY = {'RA-2': 1845000, 'RA-4': 2230000}
RA_KEYS = {}
RET_TOTAL = 0
for no, d, tv in RA:
    tv = Fr(tv)
    gs = rnd_half_up(tv * Fr(118, 100) * 100)
    ded = {'tds': rnd_half_up(tv * Fr(2, 100) * 100), 'gst': rnd_half_up(tv * Fr(2, 100) * 100), 'ret': rnd_half_up(tv * Fr(5, 100) * 100),
           'oth': rnd_half_up(tv * Fr(1, 100) * 100)}
    if no in ROY:
        ded['roy'] = ROY[no]
    RET_TOTAL += ded['ret']
    a = gs - sum(ded.values())
    RA_KEYS[no] = T('inc', d, a, m='bank', pt='lfC1', ra=no, gs=R(gs), dd={k: R(v) for k, v in ded.items()}, n='Taxable ' + fmt(int(tv * 100)) + ' + GST 18%',
                    via='ui-ra' if no == 'RA-1' else 'put', key='ra_' + no)
    # GST of the month (output 18% − ITC − GST-TDS credit), next month on the 20th
    T('exp', next_month(d[:7]) + '-20', down(int(tv * Fr(94, 1000) * 100), 100), m='bank', c='gstp', n='GST ' + d[:7])
# RA-4 was first saved with TDS typed one zero short: corrected the next day
ra4 = FINAL['ra_RA-4']
good = json.loads(json.dumps(ra4))
bad_tds = round(ra4['dd']['tds'] / 10, 2)
for e in EV:
    if e['key'] == 'ra_RA-4':
        e['rec']['dd']['tds'] = bad_tds
        e['rec']['a'] = R(P(good['a']) + P(good['dd']['tds']) - P(bad_tds))
edit('ra_RA-4', {'dd': good['dd'], 'a': good['a']}, '2025-11-25')
T('inc', '2026-11-20', RET_TOTAL, m='bank', pt='lfC1', rel=True, n='Retention પાછી (DLP પૂરો)', key='retBack')
T('depr', '2026-11-25', 122000000, m='bank', c='sd', pt='lfC1', n='Security Deposit પાછી', via='ui-depr', key='sdBack')

# ---------- 5. loans ----------
T('lin', '2025-02-25', 150000000, m='bank', pt='lfL1', s='', n='SD માટે ઉછીના')
T('lrep', '2025-08-10', 50000000, m='bank', pt='lfL1', s='', n='પહેલો હપ્તો')
T('lrep', '2025-12-05', 100000000, m='bank', pt='lfL1', s='', n='બાકી પૂરા')
T('exp', '2025-12-05', 13500000, m='bank', c='vyaj', n='Narsinh dada વ્યાજ (10 મહિના)')
T('lin', '2025-07-25', 450000000, m='bank', pt='lfL1', s='', n='બીજી વાર ઉછીના (RA મોડું)')
T('lrep', '2026-04-10', 450000000, m='bank', pt='lfL1', s='', n='બીજા ઉછીના પાછા')
T('exp', '2026-04-10', 27000000, m='bank', c='vyaj', n='Narsinh dada વ્યાજ (બીજા ઉછીના)')
T('lout', '2025-06-01', 10000000, m='bank', pt='lfL2', s='', n='Kanubhai ને ઉછીના')
T('lrec', '2025-09-15', 10000000, m='bank', pt='lfL2', s='', n='Kanubhai પાછા')

# ---------- 6. materials: bills and payments ----------
VEH = ['GJ02AT4512', 'GJ02BV7781', 'GJ24X0391', 'GJ02AX1190']
BILLS = {}  # vendor -> [(d, paise)]


def bill(pt, d, a_p, who='own', **k):
    key = T('bill', d, a_p, who=who, pt=pt, **k)
    return key


chn = [5000]


def ch(prefix):
    chn[0] += rng.randint(3, 40)
    return prefix + str(chn[0])


# cement: every ~10 days, ₹355 → ₹365 a bag from Sep
d = '2025-04-02'
while d <= '2026-01-20':
    if work(d):
        q = rng.choice([300, 350, 400, 450, 500, 600])
        rate = 355 if d < '2025-09-01' else 365
        bill('lfV1', d, q * rate * 100, c='mat', it='cem', q=q, qu='થેલી', q2=q * 0.05, qu2='ton', veh=rng.choice(VEH), ch=ch('AC-'), gr='OPC 53', n='')
        d = addd(d, rng.randint(8, 12))
    else:
        d = addd(d, 1)
# one cement bill typed ₹10 a bag too much, corrected two days later
k_typo = bill('lfV1', '2025-06-17', 300 * 365 * 100, c='mat', it='cem', q=300, qu='થેલી', q2=15, qu2='ton', veh='GJ02AT4512', ch=ch('AC-'), gr='OPC 53')
edit(k_typo, {'a': R(300 * 355 * 100)}, '2025-06-19')
# steel: bars by diameter, weighbridge; ₹58.50 → ₹61 a kg from Aug
KGM = {8: Fr('0.395'), 10: Fr('0.617'), 12: Fr('0.888'), 16: Fr('1.58'), 20: Fr('2.47'), 25: Fr('3.85'), 32: Fr('6.31')}
STEEL_UI = None
for i, d in enumerate(['2025-04-05', '2025-04-24', '2025-05-16', '2025-06-07', '2025-06-28', '2025-07-19', '2025-08-09', '2025-08-30', '2025-09-20', '2025-10-11', '2025-11-03', '2025-12-10']):
    br = {8: rng.randint(150, 320), 10: rng.randint(200, 480), 12: rng.randint(180, 420), 16: rng.randint(70, 190)}
    if i % 3 == 0:
        br[20] = rng.randint(30, 90)
    exp_kg = sum(n * 12 * KGM[x] for x, n in br.items())
    dev = Fr(rng.randint(-25, 15), 1000) if i != 7 else Fr(-6, 100)  # one lorry short beyond tolerance
    wn = int(rnd_half_up(exp_kg * (1 + dev)))
    wt = rng.randint(9600, 10400)
    rate = Fr('58.5') if d < '2025-08-01' else Fr(61)
    via = 'ui-steel' if i == 4 else 'put'
    k = bill('lfV2', d, int(wn * rate * 100), c='mat', it='stl', q=sum(br.values()), qu='નંગ', br={str(x): n for x, n in br.items()}, wg=wn + wt, wt=wt, wn=wn,
             q2=wn, qu2='kg', veh=rng.choice(VEH), ch=ch('SS-'), gr='Fe500D', n='', via=via, key='steel%d' % i)
    if via != 'put':
        STEEL_UI = k
# sand and kapchi: the supervisor notes each lorry (no rate), the owner puts the amount at month end
SAND = []
NOROY = []
for d in days('2025-04-10', '2025-12-20'):
    if not work(d) or rng.random() > 0.55:
        continue
    for _ in range(2 if rng.random() < 0.25 else 1):
        it = 'snd' if rng.random() < 0.55 else 'kap'
        q2 = rng.choice([2.5, 3, 3.5])
        roy = 'RP' + str(rng.randint(100000, 999999))
        if it == 'snd' and d >= '2025-07-22' and not NOROY:
            roy = ''  # one lorry came without its royalty pass
            NOROY.append(d)
        extra = {'roy': roy} if roy else {}
        k = bill('lfV3', d, 0, who='sup', c='mat', it=it, q=1, qu='ટ્રીપ', q2=q2, qu2='brass', veh=rng.choice(VEH), ch=ch('BS-'), n='', **extra)
        SAND.append((k, d, it, q2))
for i, (k, d, it, q2) in enumerate(SAND):
    rate = 3200 if it == 'snd' else 2700
    amt = R(int(Fr(str(q2)) * rate * 100))
    if i == 0:  # the first lorry's amount with the entry form, like the owner does it
        step(month_end(d[:7]), 'own', 'ui-edit', key=k, a=amt)
        FINAL[k]['a'] = amt
    else:
        edit(k, {'a': amt}, month_end(d[:7]))
# bricks, RMC (on concrete days), hardware, JCB hours, diesel
for d in ['2025-07-05', '2025-07-26', '2025-08-18', '2025-09-08', '2025-09-29', '2025-10-30', '2025-11-19', '2025-12-15']:
    q = rng.choice([4000, 5000, 6000, 7500, 8000])
    bill('lfV4', d, int(q * Fr('7.2') * 100), c='mat', it='brk', q=q, qu='નંગ', veh=rng.choice(VEH), ch=ch('UB-'))
for a in LB.atts:
    if a.get('g') == 'lfGB' and rng.random() < 0.85:
        q = rng.choice([9, 12, 15, 18, 22.5, 27])
        g, rate = (('M25', 5150) if a['d'] < '2025-07-15' else ('M20', 4850))
        bill('lfV5', a['d'], int(Fr(str(q)) * rate * 100), c='mat', it='rmc', q=q, qu='m³', gr=g, veh='GJ02Z' + str(rng.randint(1000, 9999)), ch=ch('BT-'))
for ym in months('2025-03', '2026-02'):
    d = ym + '-26'
    bill('lfV6', d, rng.randint(1200000, 3800000) + rng.choice([0, 0, 50, 75]), c='hw', it='hw', q=1, qu='બિલ', n='મહિનાનું હાર્ડવેર બિલ')
JCB = {'2025-03': 112, '2025-04': 138, '2025-05': 86, '2025-08': 18, '2025-10': 14, '2025-12': 22, '2026-02': 16}
for ym, h in JCB.items():
    bill('lfV7', month_end(ym), h * 900 * 100, c='mach', q=h, qu='કલાક', n='JCB ' + ym)
for ym in months('2025-03', '2026-01'):
    ltr = rng.randint(150, 420)
    k = bill('lfV8', ym + '-27', int(ltr * Fr('92.5') * 100), c='dsl', it='dsl', q=ltr, qu='ltr', n='જનરેટર / મિક્સર')
    if ym == '2025-09':
        dup = bill('lfV8', ym + '-27', int(ltr * Fr('92.5') * 100), c='dsl', it='dsl', q=ltr, qu='ltr', n='જનરેટર / મિક્સર')
        delete(dup, '2025-09-30')
# payments: each vendor's whole due of the months before, on its day of the next month (by bank)
PAYDAY = {'lfV1': 10, 'lfV2': 12, 'lfV3': 15, 'lfV4': 8, 'lfV5': 6, 'lfV6': 9, 'lfV7': 11, 'lfV8': 7}


def vendor_due(pt, upto):
    s = 0
    for v in FINAL.values():
        if v.get('pt') == pt and not v.get('x') and v['d'] <= upto:
            if v['t'] == 'bill':
                s += P(v['a'])
            elif v['t'] == 'pay':
                s -= P(v['a'])
    return s


last_bill = {}
for v in FINAL.values():
    if v['t'] == 'bill':
        last_bill[v['pt']] = max(last_bill.get(v['pt'], ''), v['d'])
for pt, day in PAYDAY.items():
    ym = '2025-04'
    while True:
        pd = '%s-%02d' % (ym, day)
        due = vendor_due(pt, month_end(next_month(ym, -1)))
        if due > 0:
            mode = 'bank' if due > 1000000 else rng.choice(['upi', 'cash'])
            T('pay', pd, due, pt=pt, m=mode, n='ચુકવણી')
        if month_end(next_month(ym, -1)) >= last_bill[pt]:
            break
        ym = next_month(ym)
assert all(vendor_due(p, '9999') == 0 for p in PAYDAY), {p: vendor_due(p, '9999') for p in PAYDAY}

# ---------- 7. running expenses ----------
T('exp', '2025-03-01', 4125000, m='bank', c='oth', n='CAR insurance policy')
T('exp', '2025-03-08', 1850000, m='bank', c='oth', n='હંગામી વીજ જોડાણ')
T('exp', '2025-03-09', 1200000, m='bank', c='oth', n='Survey / layout')
T('exp', '2025-03-12', 2875000, m='bank', c='tool', n='લેબર શેડ સામાન')
for ym in months('2025-03', '2026-04'):
    T('exp', ym + '-04', 650000, m='bank', c='off', n='કન્ટેનર ઓફિસ ભાડું')
    T('exp', ym + '-12', rng.randint(1800, 5200) * 100, m='upi', c='oth', n='વીજ બિલ')
    T('exp', ym + '-02', 59900, m='upi', c='off', n='મોબાઇલ recharge')
for a in LB.atts:
    if a.get('g') == 'lfGB' and rng.random() < 0.35:
        T('exp', addd(a['d'], 7), rng.choice([2400, 3600, 4800, 6000]) * 100, m='bank', c='oth', n='Cube test')
        if rng.random() < 0.5:
            T('exp', a['d'], rng.choice([600, 850, 1200, 1500]) * 100, m='cash', c='food', n='ઢાળ વખતે ચા-નાસ્તો')
T('exp', '2025-04-03', 1850000, m='bank', c='mach', n='Hydra ભાડું (2 દિવસ)')
T('exp', '2025-10-14', 2250000, m='bank', c='mach', n='Hydra — equipment foundation bolts')
T('exp', '2026-05-10', 850000, m='cash', c='lab', n='સાઇટ સફાઈ / handing over')
T('exp', '2026-06-15', 350000, m='upi', c='off', n='Completion drawings print')
T('exp', '2026-10-28', 1200000, m='bank', c='oth', n='DLP: કલર / રીપેર કામ ઠેકો')
# the supervisor's own spending from his cash (and UPI after his UPI advance)
SUP_UPI = [500000]  # his UPI advance of ₹5,000 is all he can spend by UPI
SUPCAT = [('food', 'ચા-નાસ્તો', 150, 900), ('hw', 'નાનું હાર્ડવેર', 200, 2500), ('bhad', 'ટેમ્પો ભાડું', 500, 1500), ('oth', 'પાણી ટેન્કર', 600, 600),
          ('rep', 'મિક્સર / વાઇબ્રેટર રીપેર', 300, 2800), ('tool', 'પાવડા / તગારા', 400, 3000)]
for d in days('2025-03-04', '2026-02-27'):
    if not work(d) or rng.random() > 0.3:
        continue
    c, n, lo, hi = rng.choice(SUPCAT)
    a = rng.randint(lo, hi) * 100 + (rng.choice([0, 0, 0, 50]) if c != 'oth' else 0)
    extra = {'q': 1, 'qu': 'ટેન્કર'} if c == 'oth' else {}
    mode = 'upi' if '2025-06-10' <= d <= '2025-07-31' and rng.random() < 0.5 and a <= SUP_UPI[0] else 'cash'
    if mode == 'upi':
        SUP_UPI[0] -= a
    T('exp', d, a, who='sup', c=c, m=mode, n=n, **extra)
# a duplicate he deletes himself
k1 = T('exp', '2025-08-05', 45000, who='sup', c='food', n='ચા-નાસ્તો')
k2 = T('exp', '2025-08-05', 45000, who='sup', c='food', n='ચા-નાસ્તો')
delete(k2, '2025-08-05', who='sup')
# DLP: small work in his last two months (inside his phone's 62-day window)
T('exp', '2026-10-16', 365000, who='sup', c='mat', q=10, qu='થેલી', n='10 થેલી સિમેન્ટ (રોકડ)')
T('exp', '2026-10-17', 124000, who='sup', c='hw', n='DLP હાર્ડવેર')
T('exp', '2026-10-20', 35000, who='sup', c='food', n='ચા-નાસ્તો', via='ui-supexp', key='supFormExp')
T('exp', '2026-11-03', 80000, who='sup', c='bhad', n='ટેમ્પો ભાડું')
T('exp', '2026-11-12', 52000, who='sup', c='tool', n='તગારા')

# ---------- 8. money moves: openings, cash from bank, the supervisor's advances, counts ----------
T('open', '2025-01-01', 600000000, m='bank', s='', n='Opening bank')
T('open', '2025-01-01', 20000000, m='cash', s='', n='Opening cash')
T('open', '2025-01-01', 2500000, m='upi', s='', n='Opening UPI')


def delta(r):
    """[(pool|mode, +/- paise)] of one entry"""
    if r.get('x') or r['t'] not in CASH:
        return []
    a = P(r['a'])
    if r['t'] == 'xfer':
        return [(r['p'] + '|' + r['m'], -a), (r['p2'] + '|' + r['m2'], a)]
    return [(r['p'] + '|' + (r['m'] or 'cash'), TYPES_SIGN[r['t']] * a)]


def simulate():
    """walks the days; tops up the owner's cash and UPI from bank and the supervisor's cash with advances"""
    bal = {}
    byday = {}
    for v in FINAL.values():
        byday.setdefault(v['d'], []).append(v)
    added = []
    for d in sorted(set(list(byday) + list(days('2025-01-01', '2026-12-13')))):
        todays = byday.get(d, [])
        need = {}
        for v in todays:
            for k, x in delta(v):
                if x < 0:
                    need[k] = need.get(k, 0) - x
        if bal.get(D + '|cash', 0) - need.get(D + '|cash', 0) < 5000000:
            added.append(('w', d, 20000000))
            bal[D + '|cash'] = bal.get(D + '|cash', 0) + 20000000
            bal[D + '|bank'] = bal.get(D + '|bank', 0) - 20000000
        if bal.get(D + '|upi', 0) - need.get(D + '|upi', 0) < 300000:
            added.append(('u', d, 2000000))
            bal[D + '|upi'] = bal.get(D + '|upi', 0) + 2000000
            bal[D + '|bank'] = bal.get(D + '|bank', 0) - 2000000
        if SUP_ON(d) and bal.get(PS + '|cash', 0) - need.get(PS + '|cash', 0) < 800000:
            amt = 1500000 if d >= '2026-10-01' else 2500000
            added.append(('s', d, amt))
            bal[PS + '|cash'] = bal.get(PS + '|cash', 0) + amt
            bal[D + '|cash'] = bal.get(D + '|cash', 0) - amt
        for v in todays:
            for k, x in delta(v):
                bal[k] = bal.get(k, 0) + x
    return added


# one UPI advance for his UPI payments; one advance in his last two months (confirmed with his card's button)
ADV = [T('xfer', '2026-10-14', 1000000, s='', m='cash', p2=PS, m2='cash', n='Suresh ને advance (DLP)'), T('xfer', '2025-06-10', 500000, s='', m='upi', p2=PS, m2='upi', n='Suresh UPI advance')]
for kind, d, a in simulate():
    if kind == 'w':
        T('xfer', d, a, s='', m='bank', p2=D, m2='cash', n='Bank માંથી રોકડ ઉપાડી')
    elif kind == 'u':
        T('xfer', d, a, s='', m='bank', p2=D, m2='upi', n='Bank → UPI')
    else:
        k = T('xfer', addd(d, -1), a, s='', m='cash', p2=PS, m2='cash', n='Suresh ને advance')
        ADV.append(k)
# acks: he confirms each advance the day it reaches him; the Nov 2026 one with the card button (UI)
for k in ADV:
    d = FINAL[k]['d']
    if d >= '2026-10-01':
        step(d, 'sup', 'ui-ack', key=k)
        FINAL[k]['ak'] = 1
    else:
        ack(k, d)
# the July advance: the owner typed ₹25,000 for ₹20,000 after he had confirmed; correcting it asks him to confirm again
print('advances', [(FINAL[k]['d'], FINAL[k]['a']) for k in ADV])
k_jul = next(k for k in ADV if FINAL[k]['d'] >= '2025-07-01' and FINAL[k]['m'] == 'cash')
new_a = R(P(FINAL[k_jul]['a']) - 500000)
step(addd(FINAL[k_jul]['d'], 3), 'own', 'ui-edit', key=k_jul, a=new_a, n='Suresh ને advance (₹5,000 ઓછા આપ્યા — સુધાર્યું)')
FINAL[k_jul].update({'a': new_a, 'n': 'Suresh ને advance (₹5,000 ઓછા આપ્યા — સુધાર્યું)'})
FINAL[k_jul].pop('ak', None)  # the form asks him to confirm again
ack(k_jul, addd(FINAL[k_jul]['d'], 20))


def cash_of(pid, upto, mode='cash'):
    s = 0
    for v in FINAL.values():
        if v['d'] <= upto:
            for k, x in delta(v):
                if k == pid + '|' + mode:
                    s += x
    return s


# the supervisor's month-end cash counts; in Aug 2025 he is ₹200 short and the owner books it as an expense of his cash
COUNTS = {}
for ym in list(months('2025-03', '2026-01')) + ['2026-10']:
    d = max(x for x in days(ym + '-01', month_end(ym)) if work(x))
    if ym == '2025-08':
        c = cash_of(PS, d) - 20000
        COUNTS[ym] = T('cnt', d, c, who='sup', n='મહિનાના અંતે ગણતરી')
        T('exp', d, 20000, p=PS, m='cash', c='oth', n='Suresh ગણતરી ફરક (₹200 ઓછા)', late=True, key='shortFix')
        step(d, 'own', 'probe', what='supcard', phase='pre-late', expect={'diff': -20000})
        step(d, 'own', 'probe', what='supcard', phase='post-late', expect={'diff': 0})
    else:
        COUNTS[ym] = T('cnt', d, cash_of(PS, d), who='sup', n='મહિનાના અંતે ગણતરી')
# the owner's own cash count at the year end
T('cnt', '2025-12-31', cash_of(D, '2025-12-31'), n='વર્ષના અંતે રોકડ ગણતરી')
# end of DLP: he hands back what is left; his last count (with the card's button) says ₹0
left_c = cash_of(PS, '2026-11-30')
left_u = cash_of(PS, '2026-11-30', 'upi')
if left_c:
    T('xfer', '2026-11-30', left_c, s='', p=PS, m='cash', p2=D, m2='cash', n='Suresh પાસેથી બાકી રોકડ પાછી')
if left_u:
    T('xfer', '2026-11-30', left_u, s='', p=PS, m='upi', p2=D, m2='upi', n='Suresh UPI બાકી પાછા')
T('cnt', TODAY, 0, who='sup', n='', via='ui-cnt', key='supLastCnt')

# ---------- 9. corrections of attendance, stopped gangs, the forms ----------
for gid, d in [('lfGK', '2025-06-02'), ('lfGBB', '2025-11-10'), ('lfGB', '2025-12-08'), ('lfGS', '2026-02-09'), ('lfGC', '2026-02-02')]:
    step(d, 'own', 'master', id=gid, patch={'act': False})
for lid, d in [('lfLH', '2026-03-03'), ('lfLC', '2026-05-02'), ('lfLD', '2026-11-16')]:
    step(d, 'own', 'master', id=lid, patch={'act': False})
step('2025-04-30', 'own', 'ui-gang-basis', id='lfGBB', bs='mapa', bf='start', expect=MAST_FINAL_BSL['lfGBB'])
step('2026-01-02', 'own', 'ui-gang-basis', id='lfGS', bs='att', bf='2026-01-01', expect=MAST_FINAL_BSL['lfGS'])
step('2026-12-01', 'own', 'ui-site-lock', lk='2026-11-30')
step('2026-12-02', 'sup', 'ui-locked-try', d='2026-11-28', a=450, c='food')

# ======================= final book and checks =======================
for m in MAST:
    if m['id'] in MAST_FINAL_BSL:
        m['bsl'] = MAST_FINAL_BSL[m['id']]


def final_records():
    out = json.loads(json.dumps(MAST))
    for s in STEPS_X:
        if s['kind'] == 'master':
            next(m for m in out if m['id'] == s['id']).update(s['patch'])
    return out + [json.loads(json.dumps(v)) for v in FINAL.values()]


B = Book(final_records(), hpd=8)
# everything settled
for g in GANGS:
    assert B.gang_stats(g)['baki'] == 0, (g, B.gang_stats(g)['baki'])
for l in LAB.values():
    if not l.get('g'):
        assert B.lab_stats(l['id'])['baki'] == 0, (l['id'], B.lab_stats(l['id'])['baki'])
for pid, p in PAR.items():
    b = B.party(pid)
    assert b['owe'] == 0 and b['weOwe'] == 0 and b['theyOwe'] == 0 and b['depDue'] == 0, (pid, b)
assert B.client()['retDue'] == 0
assert B.deposits()['due'] == 0
pools = B.pools()
assert pools.get(PS + '|cash', 0) == 0 and pools.get(PS + '|upi', 0) == 0, pools
low = {}
for v in sorted(FINAL.values(), key=lambda v: v['d']):
    pass

# ======================= write =======================
evs = sorted(EV, key=lambda e: (e['act'], e['seq']))
out = {
    'today': TODAY,
    'site': {'n': 'TEST Sankhari 66kV S/S', 'code': 'TSK'},
    'sup': {'name': 'TEST Suresh', 'perms': ['att', 'exp', 'mat', 'upad'], 'days': 0},
    'masters': MAST_INITIAL if False else None,
}
INIT = json.loads(json.dumps([SETTINGS] + list(GANGS.values()) + list(LAB.values()) + list(PAR.values())))
for m in INIT:
    if m['id'] == 'lfGS':
        m['bsl'] = [{'f': F0, 'b': 'mapa'}]
    if m['id'] == 'lfGBB':
        m['bsl'] = [{'f': F0, 'b': 'att'}]
out['masters'] = INIT
out['events'] = [{'act': e['act'], 'who': e['who'], 'key': e['key'], 'via': e['via'], 'late': e['late'], 'rec': e['rec']} for e in evs]
out['steps'] = STEPS_X
out['script'] = SCRIPT
out['final'] = {k: v for k, v in FINAL.items()}
out['finalMasters'] = [m for m in final_records() if m['t'] in ('set', 'gang', 'lab', 'party')]
out['gsFinal'] = GS_FINAL
out['retTotal'] = RET_TOTAL
json.dump(out, open(os.path.join(HERE, 'entries.json'), 'w'), ensure_ascii=False, indent=0)

# ---------- the readable notebook ----------
S = B.summary()
L = []
w = L.append
w('# TEST Sankhari 66kV S/S — આખી site નો હિસાબ (notebook)\n')
w('ટેન્ડર (Jan 2025) થી છેલ્લી ડિપોઝિટ પાછી (Nov 2026). દરેક આંકડો app ના code વગર, ફક્ત entries પરથી ગણ્યો છે.\n')
n_att = len(B.atts)
n_tx = len(B.tx)
w('- Entries: %d હાજરી, %d પૈસા / માલ / મજૂરી entries (deleted ગણ્યા વગર)\n' % (n_att, n_tx))
w('\n## Client (GETCO)\n')
cl = B.client()
w('| | ₹ |\n|---|---:|\n')
w('| Gross બિલ (RA-1..Final, GST સાથે) | %s |\n' % fmt(cl['gross']))
for k, l in [('tds', 'TDS'), ('gst', 'GST-TDS'), ('ret', 'Retention'), ('roy', 'Royalty'), ('oth', 'Labour cess')]:
    w('| − %s | %s |\n' % (l, fmt(cl['ded'][k])))
w('| ચોખ્ખા મળ્યા (retention પાછી સાથે) | %s |\n' % fmt(cl['net']))
w('| Retention પાછી | %s |\n| Retention બાકી | %s |\n' % (fmt(cl['retBack']), fmt(cl['retDue'])))
dp = B.deposits()
w('| ડિપોઝિટ આપી (EMD + SD + FDR) | %s |\n| ડિપોઝિટ પાછી | %s |\n| ડિપોઝિટ બાકી | %s |\n' % (fmt(dp['given']), fmt(dp['back']), fmt(dp['due'])))
w('\n## ખર્ચ\n| | ₹ |\n|---|---:|\n')
cats = {}
for r in B.tx:
    if r['t'] == 'exp':
        cats[r.get('c') or 'oth'] = cats.get(r.get('c') or 'oth', 0) + P(r['a'])
CATN = {'mat': 'મટીરીયલ', 'lab': 'છૂટક મજૂરી', 'mach': 'JCB / હાઇડ્રા / મશીન', 'bhad': 'ગાડી ભાડું', 'dsl': 'ડીઝલ', 'hw': 'હાર્ડવેર / દુકાન', 'rep': 'રીપેરિંગ',
        'food': 'ચા-નાસ્તો / જમવાનું', 'tool': 'ટૂલ્સ / સામાન', 'off': 'ઓફિસ / મોબાઇલ', 'oth': 'અન્ય', 'vyaj': 'વ્યાજ', 'tndr': 'ટેન્ડર / ફી', 'gstp': 'GST ભર્યો'}
for k, v in sorted(cats.items(), key=lambda x: -x[1]):
    w('| ખર્ચ: %s | %s |\n' % (CATN.get(k, k), fmt(v)))
w('| પાર્ટીને ચૂકવ્યા (માલ / મશીન) | %s |\n' % fmt(sum(P(r['a']) for r in B.tx if r['t'] == 'pay')))
w('| મજૂરી ચૂકવી (ઉપાડ + હિસાબ) | %s |\n' % fmt(S['labP']))
w('| **કુલ રોકડ ખર્ચ** | **%s** |\n' % fmt(S['out']))
w('\n## નફો\n- આવક %s − રોકડ ખર્ચ %s = **Net %s**\n' % (fmt(S['inc']), fmt(S['out']), fmt(S['inc'] - S['out'], True)))
w('- મજૂરી કમાણી %s = ચૂકવી %s (બાકી %s)\n' % (fmt(S['labE']), fmt(S['labP']), fmt(B.labour_baki_total())))
w('- ઉધાર બિલ %s = પાર્ટીને ચૂકવ્યા %s (બાકી %s)\n' % (fmt(S['bill']), fmt(sum(P(r['a']) for r in B.tx if r['t'] == 'pay')), fmt(B.party_dues())))
w('\n## ગેંગ\n| ગેંગ | હાજરી | હાજરીથી | માપથી | કમાણી (ગણાઈ) | ચૂકવ્યા | બાકી |\n|---|---:|---:|---:|---:|---:|---:|\n')
for g in GANGS.values():
    s = B.gang_stats(g['id'])
    w('| %s | %s | %s | %s | %s | %s | %s |\n' % (g['n'], num(s['days']), fmt(s['byAtt']), fmt(s['byMapa']), fmt(s['earned']), fmt(s['paid']), fmt(s['baki'])))
for l in LAB.values():
    if not l.get('g'):
        s = B.lab_stats(l['id'])
        w('| %s (એકલો) | %s | %s | — | %s | %s | %s |\n' % (l['n'], num(s['days']), fmt(s['earned']), fmt(s['earned']), fmt(s['paid']), fmt(s['baki'])))
w('\n## પૈસા ક્યાં છે (છેલ્લે)\n')
opening = sum(P(r['a']) for r in B.tx if r['t'] == 'open')
w('| ખાતું | ₹ |\n|---|---:|\n')
for k in sorted(pools):
    w('| %s | %s |\n' % (k.replace('@PS', 'Suresh').replace('darvin', 'Darvin').replace('|', ' · '), fmt(pools[k])))
tot = sum(pools.values())
w('| કુલ | %s |\n' % fmt(tot))
w('\nસરવાળો: opening %s + Net %s = %s (કુલ balance %s)\n' % (fmt(opening), fmt(S['inc'] - S['out'], True), fmt(opening + S['inc'] - S['out']), fmt(tot)))
open(os.path.join(HERE, 'notebook.md'), 'w').write(''.join(L))
print('events', len(EV), 'steps', len(STEPS_X), 'att', n_att, 'tx', n_tx)
print('income', fmt(S['inc']), 'out', fmt(S['out']), 'net', fmt(S['inc'] - S['out'], True), 'labour', fmt(S['labE']), 'bills', fmt(S['bill']))
print('pools', {k: fmt(v) for k, v in sorted(pools.items())})
print('conservation', opening + S['inc'] - S['out'] == tot)
