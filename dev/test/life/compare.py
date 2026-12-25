#!/usr/bin/env python3
"""CONVEX_TRACKER lifecycle test, part 3: the notebook's figures against everything the app showed.

Replays entries.json (what was entered, month by month, with every correction) into the independent notebook and
compares, paisa for paisa, with actuals.json (the app's screens and functions on both phones, the Excel export, the
Sheet's tabs). Writes results.json and prints a summary."""
import json, math, os, sys
from decimal import Decimal, ROUND_HALF_UP
from fractions import Fraction as Fr

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
from notebook import Book, P, fmt, num, fy_of, basis_on, rate_on, TYPES_SIGN, CASH, rnd_half_up  # noqa: E402

E = json.load(open(os.path.join(HERE, 'entries.json')))
A = json.load(open(os.path.join(HERE, sys.argv[1] if len(sys.argv) > 1 else 'actuals.json')))
SITE, PS, IDS = A['site'], A['PS'], A['ids']
TODAY = A['today']
SUPUID = A.get('supUid', '')
R = []


def cmp(src, what, exp, act, extra=None):
    ok = exp == act
    R.append({'src': src, 'what': what, 'exp': exp, 'act': act, 'ok': ok, 'x': extra})
    return ok


def cmpP(src, what, expP, act):
    ok = isinstance(act, (int, float)) and abs(act * 100 - expP) < 0.5
    R.append({'src': src, 'what': what, 'exp': expP / 100, 'act': act, 'ok': ok})
    return ok


def cmpH(src, what, expF, act):
    ok = isinstance(act, (int, float)) and abs(act - float(expF)) < 1e-6
    R.append({'src': src, 'what': what, 'exp': float(expF), 'act': act, 'ok': ok})
    return ok


def addd(s, n):
    import datetime as dt
    return (dt.date.fromisoformat(s) + dt.timedelta(days=n)).isoformat()


MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']


def fmtD(d, year=False):
    return d[8:10] + ' ' + MON[int(d[5:7]) - 1] + (' ' + d[:4] if year else '')


def month_end(ym):
    import datetime as dt
    y, m = int(ym[:4]), int(ym[5:])
    return (dt.date(y + (m == 12), m % 12 + 1, 1) - dt.timedelta(days=1)).isoformat()


def jsnum(x):
    x = float(x)
    return str(int(x)) if x == int(x) else repr(x)


# ---------------- replay: the records as they stood at the end of a month ----------------
def rid(key):
    return IDS.get(key, key)


def fix(r0, key=None):
    r = json.loads(json.dumps(r0))
    for k in ('s', 'p', 'p2'):
        if r.get(k) == '@SITE':
            r[k] = SITE
        if r.get(k) == '@PS':
            r[k] = PS
    if str(r.get('id', '')).startswith('@') or key in IDS:
        r['id'] = rid(key)
    return r


UI_DATE = {}
if 'supLastCnt' in A.get('ui', {}) and A['ui']['supLastCnt'].get('d'):
    UI_DATE['supLastCnt'] = A['ui']['supLastCnt']['d']


def replay(upto=None):
    masters = {m['id']: fix(m) for m in E['masters']}
    site_lk = ''
    recs = {}
    months = sorted(set(e['act'][:7] for e in E['events']) | set(s['act'][:7] for s in E['steps']))
    for M in months:
        if upto and M > upto:
            break
        for e in E['events']:
            if e['act'][:7] == M:
                r = fix(e['rec'], e['key'])
                if e['key'] in UI_DATE:
                    r['d'] = UI_DATE[e['key']]
                recs[r['id']] = r
        for s in E['steps']:
            if s['act'][:7] != M:
                continue
            k = s['kind']
            if k == 'edit':
                recs[rid(s['key'])].update(json.loads(json.dumps(s['patch'])))
            elif k == 'del':
                recs[rid(s['key'])]['x'] = True
            elif k in ('ack', 'ui-ack'):
                recs[rid(s['key'])]['ak'] = 1
            elif k == 'master':
                masters[s['id']].update(s['patch'])
            elif k == 'ui-gang-basis':
                masters[s['id']]['bsl'] = s['expect']
                if s['bs'] == 'mapa':
                    masters[s['id']]['pm'] = 'gang'
            elif k == 'ui-edit':
                r = recs[rid(s['key'])]
                r['a'] = s['a']
                if 'n' in s:
                    r['n'] = s['n']
                if r['t'] == 'xfer':
                    r.pop('ak', None)
            elif k == 'ui-att':
                r = recs[rid(s['key'])]
                r['v'] = s['v']
                r['x'] = False
            elif k == 'ui-site-lock':
                site_lk = s['lk']
            elif k == 'ui-ot-rule':
                masters[s['g']]['otw'] = {'x': s['x']}
            if k.startswith('ui-ot') or k == 'ot-auto':
                for kk, v in s.get('set', {}).items():
                    recs[rid(kk)].update(json.loads(json.dumps(v)))
    mut = os.environ.get('MUT', '')  # self-test of this checker: a deliberate slip must show up as mismatches
    if mut == 'rate':
        masters['lfS2']['rates'] = [{'f': '2000-01-01', 'r': 621}]
    elif mut == 'exp':
        k = next((r for r in recs.values() if r['t'] == 'exp' and r['d'] >= '2025-06-01'), None)
        if k:
            k['a'] = round(k['a'] + 1, 2)
    elif mut == 'basis':
        masters['lfGS']['bsl'] = [{'f': '2000-01-01', 'b': 'mapa'}, {'f': '2026-01-02', 'b': 'att'}]
    elif mut == 'hajri':
        a = next((r for r in recs.values() if r['t'] == 'att' and r.get('l') == 'lfLC' and r['d'] >= '2025-08-01'), None)
        if a:
            a['v'] = 0.5
    elif mut == 'paise':
        k = next((r for r in recs.values() if r['t'] == 'pay' and r['d'] >= '2025-09-01'), None)
        if k:
            k['a'] = round(k['a'] + 0.01, 2)
    for r in A['store']:  # the owner's own pool and the supervisor's pool, and the site, are made by the app itself
        if r['t'] in ('payer', 'site') and r['id'] not in masters:
            masters[r['id']] = json.loads(json.dumps(r))
    return list(masters.values()) + list(recs.values()), site_lk


# names of everything (they never change in this test)
NAME = {}
for r in A['store']:
    if r.get('n') and r['t'] in ('site', 'payer', 'party', 'lab', 'gang'):
        NAME[r['id']] = r['n']
SUP_NAME = E['sup']['name']
OWNER_NAME = NAME.get('darvin', 'Darvin')
MODE_L = {'cash': 'Cash', 'bank': 'Bank', 'upi': 'UPI'}
WK_L = {'sent': 'સેન્ટિંગ', 'bhar': 'ભરાઈ', 'chan': 'ચણતર', 'sal': 'સળિયા', 'khod': 'ખોદકામ', 'plas': 'પ્લાસ્ટર', 'chut': 'છૂટક મજૂર', 'cmp': 'કમ્પાઉન્ડ વોલ'}
CAT_L = {'mat': 'મટીરીયલ', 'sent': 'સેન્ટિંગ', 'bhar': 'ભરાઈ', 'chan': 'ચણતર', 'lab': 'છૂટક મજૂરી', 'mach': 'JCB / હાઇડ્રા / મશીન', 'bhad': 'ગાડી ભાડું', 'dsl': 'ડીઝલ',
         'hw': 'હાર્ડવેર / દુકાન', 'rep': 'રીપેરિંગ', 'food': 'ચા-નાસ્તો / જમવાનું', 'tool': 'ટૂલ્સ / સામાન', 'off': 'ઓફિસ / મોબાઇલ', 'oth': 'અન્ય',
         'vyaj': 'વ્યાજ', 'tndr': 'ટેન્ડર / ફી', 'gstp': 'GST ભર્યો'}
DEP_L = {'emd': 'EMD', 'sd': 'Security Deposit', 'fdr': 'FDR / BG margin', 'oth': 'બીજી'}
ITEM_L = {'cem': 'સિમેન્ટ', 'stl': 'સળિયા (TMT)', 'snd': 'રેતી', 'kap': 'કપચી', 'brk': 'ઈંટ', 'rmc': 'RMC', 'hw': 'હાર્ડવેર', 'dsl': 'ડીઝલ'}
TYPE_L = {'exp': 'ખર્ચ', 'inc': 'આવક', 'bill': 'ઉધાર બિલ', 'pay': 'પાર્ટીને ચૂકવ્યા', 'upad': 'ઉપાડ', 'settle': 'મજૂર હિસાબ ચૂકવ્યો', 'mapa': 'માપ બિલ (ઠેકો)',
          'lin': 'ઉછીના લીધા', 'lrep': 'ઉછીના પાછા આપ્યા', 'lout': 'ઉછીના આપ્યા', 'lrec': 'ઉછીના પાછા મળ્યા', 'xfer': 'Transfer', 'open': 'Opening balance',
          'cnt': 'રોકડ ગણતરી', 'dep': 'ડિપોઝિટ આપી (EMD / SD)', 'depr': 'ડિપોઝિટ પાછી મળી'}
SHEET_TL = dict(TYPE_L, bill='ઉધાર બિલ / માલ')
KIND_L = {'vendor': 'દુકાન / સપ્લાયર', 'mukadam': 'મુકાદમ / પેટા-કોન્ટ્રાક્ટર', 'client': 'ક્લાયન્ટ / આવક', 'lender': 'ઉછીના (લેણ-દેણ)'}
KGM = {8: 0.395, 10: 0.617, 12: 0.888, 16: 1.58, 20: 2.47, 25: 3.85, 32: 6.31}
DIAS = [8, 10, 12, 16, 20, 25, 32]


def basis_label(g, iso=False):
    out = []
    for x in sorted([y for y in g.get('bsl') or [] if y and y.get('f')], key=lambda y: y['f']):
        b = 'mapa' if x['b'] == 'mapa' else 'att'
        if not out or out[-1][1] != b or iso:
            out.append((x['f'], b))
    if not out:
        return 'હાજરી પ્રમાણે'
    if iso:
        return ' → '.join(('માપ પ્રમાણે' if b == 'mapa' else 'હાજરી પ્રમાણે') + (' (' + f + ' થી)' if f > '2000-01-01' else '') for f, b in out)
    return ' → '.join(('માપ પ્રમાણે' if b == 'mapa' else 'હાજરી પ્રમાણે') + (' (' + fmtD(f) + ' થી)' if i and f > '2000-01-01' else '') for i, (f, b) in enumerate(out))


def js_round(x):
    return math.floor(x + 0.5)


def num2(x):
    """Intl en-IN, max 2 decimals, halfExpand on the double's exact value"""
    d = Decimal(x).quantize(Decimal('0.01'), rounding=ROUND_HALF_UP)
    s = format(abs(d), 'f')
    ip, dp = s.split('.')
    from notebook import indian
    t = indian(int(ip)) + ('.' + dp.rstrip('0') if dp.rstrip('0') else '')
    return ('-' if d < 0 else '') + t


def steel(br, wn):
    kg = 0.0
    for d in DIAS:
        kg += (float(br.get(str(d), 0) or 0)) * 12 * KGM[d]
    exp = math.floor(kg * 10 + 0.5) / 10
    if not exp or not (wn > 0):
        return None
    dev = ((wn - exp) / exp) * 100
    kg2 = t = 0.0
    for d in DIAS:
        w = (float(br.get(str(d), 0) or 0)) * 12 * KGM[d]
        kg2 += w
        t += w * (7 if d <= 10 else 5 if d <= 16 else 3)
    tol = t / kg2 if kg2 else 5
    return {'exp': exp, 'dev': dev, 'tol': tol, 'ok': abs(dev) <= tol}


def mat_flags(r, live):
    f = []
    if r['t'] != 'bill' or r.get('x'):
        return f
    if r.get('it') in ('snd', 'kap', 'grt', 'met', 'mur', 'gsb') and not r.get('roy'):
        f.append('રોયલ્ટી પાસ નથી')
    sc = steel(r['br'], r.get('wn') or 0) if r.get('br') else None
    if sc and not sc['ok']:
        f.append('વજન ' + ('ઓછું ' if sc['dev'] < 0 else 'વધુ ') + num2(abs(sc['dev'])) + '%')
    if r.get('ch'):
        n = sum(1 for o in live if o['t'] == 'bill' and o.get('ch') == r['ch'] and o.get('pt') == r.get('pt'))
        if n > 1:
            f.append('ચલણ ' + r['ch'] + ' બે વાર')
    return f


# ---------------- what the owner's phone must show for one month ----------------
def by_name_list(d):
    return d


def expect_month(B, M, site_lk, tag, act, final):
    src = tag
    fn = act['fn']
    live = list(B.live.values())
    gangs = {g: v for g, v in B.gangs.items() if v.get('s') == SITE}
    sm, sa = B.summary(SITE, M), B.summary(SITE)
    for k in ('inc', 'out', 'bill', 'labE', 'labP', 'upad'):
        cmpP(src + '-fn', M + ' siteSummary(month).' + k, sm[k], fn['sm'][k])
        cmpP(src + '-fn', M + ' siteSummary(all).' + k, sa[k], fn['sa'][k])
    pools = B.pools()
    apools = dict((k, v) for k, v in fn['pools'])
    for k in sorted(set(pools) | set(apools)):
        cmpP(src + '-fn', M + ' pool ' + k, pools.get(k, 0), apools.get(k, 0))
    for g in B.gangs:
        e, e2 = B.gang_stats(g), B.gang_stats(g, ym=M)
        a1, a2 = fn['gangs'][g], fn['gangsM'][g]
        for k in ('earned', 'byAtt', 'byMapa', 'upad', 'settle', 'paid', 'baki'):
            cmpP(src + '-fn', M + ' gang ' + g + ' all.' + k, e[k], a1[k])
            cmpP(src + '-fn', M + ' gang ' + g + ' month.' + k, e2[k], a2[k])
        cmpH(src + '-fn', M + ' gang ' + g + ' all.days', e['days'], a1['days'])
        cmpH(src + '-fn', M + ' gang ' + g + ' month.days', e2['days'], a2['days'])
        cmp(src + '-fn', M + ' gang ' + g + ' lastSettle', e['lastSettle'], a1['lastSettle'])
        cmp(src + '-fn', M + ' gang ' + g + ' basis today', basis_on(B.gangs[g], TODAY), a1['basis'])
        lim = max(0, math.floor(Fr(e['baki'], 250))) if e['baki'] > 0 else 0
        cmp(src + '-fn', M + ' gang ' + g + ' advance limit', lim, fn['lim'][g]['limit'])
    for l in B.labs:
        e, e2 = B.lab_stats(l, sid=SITE), B.lab_stats(l, ym=M, sid=SITE)
        for k in ('earned', 'upad', 'settle', 'paid', 'baki'):
            cmpP(src + '-fn', M + ' lab ' + l + ' all.' + k, e[k], fn['labs'][l][k])
            cmpP(src + '-fn', M + ' lab ' + l + ' month.' + k, e2[k], fn['labsM'][l][k])
        cmpH(src + '-fn', M + ' lab ' + l + ' all.days', e['days'], fn['labs'][l]['days'])
        if l in fn['lim']:
            lim = max(0, math.floor(Fr(e['baki'], 250))) if e['baki'] > 0 else 0
            cmp(src + '-fn', M + ' lab ' + l + ' advance limit', lim, fn['lim'][l]['limit'])
    for p in B.parties:
        e = B.party(p)
        for k in ('bill', 'pay', 'exp', 'inc', 'lin', 'lrep', 'lout', 'lrec', 'dep', 'depr', 'depDue', 'owe', 'weOwe', 'theyOwe'):
            cmpP(src + '-fn', M + ' party ' + p + '.' + k, e[k], fn['parties'][p][k])
        cmp(src + '-fn', M + ' party ' + p + '.n', e['n'], fn['parties'][p]['n'])
    ln = B.loans()
    cmpP(src + '-fn', M + ' loans weOwe', ln['weOwe'], fn['loans']['weOwe'])
    cmpP(src + '-fn', M + ' loans theyOwe', ln['theyOwe'], fn['loans']['theyOwe'])
    cl = B.client()
    for k in ('gross', 'net', 'retDue'):
        cmpP(src + '-fn', M + ' client ' + k, cl[k], fn['cl'][k])
    for k in cl['ded']:
        cmpP(src + '-fn', M + ' client ded ' + k, cl['ded'][k], fn['cl']['ded'][k])
    dp = B.deposits()
    for k in ('given', 'back', 'due'):
        cmpP(src + '-fn', M + ' deposits ' + k, dp[k], fn['dep'][k])
    for k in set(dp['byKind']) | set(fn['dep']['byKind']):
        cmpP(src + '-fn', M + ' deposits by kind ' + k, dp['byKind'].get(k, 0), fn['dep']['byKind'].get(k, 0))
    st = B.stmt(PS)
    for m in ('cash', 'bank', 'upi'):
        cmpP(src + '-fn', M + ' supervisor pool ' + m, st['bal'][m], fn['ps']['bal'][m])
    cmpP(src + '-fn', M + ' supervisor got', st['got'], fn['ps']['got'])
    cmpP(src + '-fn', M + ' supervisor spent', st['spent'], fn['ps']['spent'])
    cmpP(src + '-fn', M + ' supervisor last count diff', st['lastDiff'], fn['ps']['lastDiff'])
    cmp(src + '-fn', M + ' supervisor unconfirmed advances', sorted(r['id'] for r in st['unacked']), sorted(fn['ps']['unacked']))
    # ---- screens: report
    kv = {c['h2']: c['kpis'] for c in act['rep']}
    mo = next((v for k, v in kv.items() if k.startswith('આ મહિનો')), {})
    tot = next((v for k, v in kv.items() if k.startswith('કુલ')), {})
    cmp(src, M + ' report month આવક', fmt(sm['inc']), mo.get('આવક'))
    cmp(src, M + ' report month રોકડ ખર્ચ', fmt(sm['out']), mo.get('રોકડ ખર્ચ (ઉપાડ સહિત)'))
    cmp(src, M + ' report month ઉધાર બિલ', fmt(sm['bill']), mo.get('ઉધાર બિલ'))
    cmp(src, M + ' report month મજૂરી કમાણી / ચૂકવી', fmt(sm['labE']) + ' / ' + fmt(sm['labP']), mo.get('મજૂરી કમાણી / ચૂકવી'))
    cmp(src, M + ' report all આવક', fmt(sa['inc']), tot.get('આવક'))
    cmp(src, M + ' report all રોકડ ખર્ચ', fmt(sa['out']), tot.get('રોકડ ખર્ચ'))
    cmp(src, M + ' report all Net', fmt(sa['inc'] - sa['out'], True), tot.get('Net'))
    cmp(src, M + ' report all મજૂર બાકી', fmt(B.labour_baki_total(SITE)), tot.get('મજૂર બાકી (બધા)'))
    cmp(src, M + ' report all પાર્ટી બાકી', fmt(B.party_dues()), tot.get('પાર્ટી બાકી'))
    cmp(src, M + ' report all ઉછીના', fmt(ln['weOwe']) + ' / ' + fmt(ln['theyOwe']), tot.get('ઉછીના આપવાના / લેવાના'))
    cmp(src, M + ' report all retention', fmt(cl['retDue']) if abs(cl['retDue']) >= 50 else None, tot.get('Client પાસે Retention (RA કપાત) બાકી'))
    cmp(src, M + ' report all deposits due', fmt(dp['due']) if abs(dp['due']) >= 50 else None, tot.get('ડિપોઝિટ (EMD / SD) પાછી લેવાની'))
    fy = fy_of(M + '-01')  # v1.4.1: the financial year of the month the report shows
    cf = B.client(fy=fy)
    cmp(src, M + ' report TDS / GST-TDS FY ' + fy, (fmt(cf['ded']['tds']) + ' / ' + fmt(cf['ded']['gst'])) if abs(cf['ded']['tds'] + cf['ded']['gst']) >= 50 else None, tot.get('TDS / GST-TDS કપાયા (FY ' + fy + ')'))
    # ---- report: labour table
    rows = act['lab']
    trow = next((r for r in rows if r[0] == 'કુલ'), None)
    body = [r for r in rows if r[0] != 'કુલ']
    tE = tP = 0
    want = {}
    for g, gv in gangs.items():
        m, al = B.gang_stats(g, ym=M), B.gang_stats(g)
        tE += m['earned']
        tP += m['paid']
        if not m['days'] and not m['paid'] and not al['baki'] and not m['byMapa']:
            continue
        sub = WK_L.get(gv['wk'], gv['wk']) + ' · ' + basis_label(gv) + ((' (માપથી ' + fmt(m['byMapa']) + ', હાજરીથી ' + fmt(m['byAtt']) + ')') if m['byMapa'] or basis_on(gv, TODAY) == 'mapa' else '')
        want[gv['n'] + sub] = [num(m['days']), fmt(m['earned']), fmt(m['paid']), fmt(al['baki'])]
    busy = {r['l'] for r in live if r.get('l') and r.get('s') == SITE and r['t'] in ('att', 'upad', 'settle')}
    for l, lv in B.labs.items():
        if lv.get('g') and lv['g'] in B.gangs:
            continue
        if not ((lv.get('s') == SITE and lv.get('act') is not False) or l in busy):
            continue
        m, al = B.lab_stats(l, ym=M, sid=SITE), B.lab_stats(l, sid=SITE)
        tE += m['earned']
        tP += m['paid']
        if not m['days'] and not m['paid'] and not al['baki']:
            continue
        want[lv['n']] = [num(m['days']), fmt(m['earned']), fmt(m['paid']), fmt(al['baki'])]
    got = {r[0]: r[1:5] for r in body}
    cmp(src, M + ' labour table rows', sorted(want), sorted(got))
    for k in want:
        cmp(src, M + ' labour table ' + k[:40], want[k], got.get(k))
    if want:
        cmp(src, M + ' labour table total', [fmt(tE), fmt(tP), fmt(B.labour_baki_total(SITE))], trow and [trow[2], trow[3], trow[4]])
        sl = B.site_labour(SITE, M)
        cmp(src, M + ' labour table total = site labour of the month', [fmt(sl['earned']), fmt(sl['paid'])], [fmt(tE), fmt(tP)])
    # ---- report: where the money is, and the supervisor card
    payers = sorted([r for r in B.live.values() if r['t'] == 'payer'], key=lambda p: (p.get('o') or 0, p['n']))
    prow = {}
    total = 0
    for p in payers:
        for m in ('cash', 'bank', 'upi'):
            v = pools.get(p['id'] + '|' + m, 0)
            total += v
            if v or m == 'cash':
                prow[p['n'] + '|' + MODE_L[m]] = fmt(v)
    arow = {r[0] + '|' + r[1]: r[2] for r in act['pools'] if r[0] != 'કુલ'}
    atot = next((r[-1] for r in act['pools'] if r[0] == 'કુલ'), None)
    cmp(src, M + ' પૈસા ક્યાં છે rows', prow, arow)
    cmp(src, M + ' પૈસા ક્યાં છે total', fmt(total), atot)
    it = next((x for x in act['supCard'] if x['id'] == PS), None)
    bits = []
    if st['unacked']:
        bits.append('⏳ %d સ્વીકાર બાકી' % len(st['unacked']))
    if st['last']:
        bits.append('ગણતરી ' + fmtD(st['last']['d']) + ((' ફરક ' + fmt(st['lastDiff'], True)) if abs(st['lastDiff']) >= 50 else ' ✔'))
    unv = sum(1 for r in live if r['t'] in TYPES_SIGN and r.get('_by') == 'sup' and not r.get('vf'))
    if unv:
        bits.append('%d ચકાસવાની' % unv)
    cmp(src, M + ' supervisor card (owner) cash in hand', fmt(st['bal']['cash']), it and it['amt'])
    cmp(src, M + ' supervisor card (owner) line', ' · '.join(bits) or 'બધું બરાબર', it and it['t2'])
    # ---- hajri grid of the month
    grid = act['grid']
    days_in = [M + '-%02d' % i for i in range(1, int(month_end(M)[8:]) + 1)]
    wrow = {}
    tot_days, tot_e, tot_p = Fr(0), 0, 0
    busyM = {r['l'] for r in live if r.get('l') and r.get('s') == SITE and r['d'].startswith(M) and r['t'] in ('att', 'upad', 'settle')}
    att_by = {(a.get('l') or a.get('g'), a['d']): a for a in B.atts}
    for l, lv in B.labs.items():
        if not ((lv.get('s') == SITE and lv.get('act') is not False) or l in busyM):
            continue
        g = B.gangs.get(lv.get('g') or '')
        stt = B.lab_stats(l, ym=M, sid=SITE)
        own = not (g and g.get('pm') != 'member')
        cells = []
        for d in days_in:
            a = att_by.get((l, d))
            if a and a.get('s') == SITE:
                h = B.att_i[a['id']]['h']
                cells.append('½' if h == Fr(1, 2) else num(h))
            else:
                cells.append('·')
        tot_days += stt['days']
        if own:
            tot_e += stt['earned']
            tot_p += stt['paid']
            wrow[l] = cells + [num(stt['days']), fmt(stt['earned']), fmt(stt['paid']), fmt(stt['baki'])]
        else:
            wrow[l] = cells + [num(stt['days']), fmt(stt['earned']), 'ગેંગ ખાતામાં']
    for g, gv in gangs.items():
        cnt = gv.get('md') == 'count'
        if not (cnt or gv.get('pm') != 'member'):
            continue
        stt = B.gang_stats(g, ym=M)
        if gv.get('act') is False and not stt['days'] and not stt['paid'] and not stt['byMapa']:
            continue
        cells = []
        for d in days_in:
            gd = B.gang_day(g, d)
            hh = rnd_half_up(gd['h'] * 1000) / Fr(1000)
            cells.append(('½' if hh == Fr(1, 2) else num(hh)) if gd['marked'] else '·')
        if cnt:
            tot_days += stt['days']
        tot_e += stt['earned']
        tot_p += stt['paid']
        wrow[g] = cells + [num(stt['days']), fmt(stt['earned']), fmt(stt['paid']), fmt(stt['baki'])]
    grow = {r['id']: r['tds'][1:] for r in grid['rows']}
    cmp(src, M + ' grid rows', sorted(wrow), sorted(grow))
    for k in wrow:
        if wrow[k] != grow.get(k):
            cmp(src, M + ' grid row ' + k, wrow[k], grow.get(k))
        else:
            cmp(src, M + ' grid row ' + k, True, True)
    cmp(src, M + ' grid KPIs', {'કુલ હાજરી': num(tot_days), 'કમાણી': fmt(tot_e), 'ચૂકવ્યું': fmt(tot_p), 'આ મહિનાનું બાકી': fmt(tot_e - tot_p)}, grid['kpis'])
    sl = B.site_labour(SITE, M)
    cmp(src, M + ' grid totals = site labour of the month', [fmt(sl['earned']), fmt(sl['paid']), num(sl['days'])], [fmt(tot_e), fmt(tot_p), num(tot_days)])
    cmpH(src + '-fn', M + ' gridRows tot.days', tot_days, fn['grid']['days'])
    cmpP(src + '-fn', M + ' gridRows tot.earned', tot_e, fn['grid']['earned'])
    cmpP(src + '-fn', M + ' gridRows tot.paid', tot_p, fn['grid']['paid'])
    # ---- ખર્ચ tab of the month, every tab
    for kt, ak in act['kh'].items():
        w = M + ' ખર્ચ tab ' + (kt or 'બધું')
        if kt == 'loan' and SITE:
            cmp(src, w + ': a site has no ઉછીના tab (1.5: loans are no site\'s)', '', ak['kt'])
            continue
        e = B.kharch(M + '-01', M + '-31', kt, '', sid=SITE)
        tiles = {'આવક': fmt(e['inc']), 'ખર્ચ / ચૂકવણી': fmt(e['out']), 'Net': fmt(e['inc'] - e['out'], True)}
        if e['lIn'] or e['lOut']:
            tiles['ઉછીના આવ્યા / ગયા'] = fmt(e['lIn']) + ' / ' + fmt(e['lOut'])
        if e['dOut'] or e['dIn']:
            tiles['ડિપોઝિટ આપી / પાછી મળી'] = fmt(e['dOut']) + ' / ' + fmt(e['dIn'])
        cmp(src, w + ' tiles', tiles, ak['kpis'])
        if kt == '':
            cmp(src, w + ' tab counts', {k: v for k, v in e['counts'].items()}, ak['t1'])
        else:
            subs = e['subs'] if len(e['subs']) > 1 else {}
            cmp(src, w + ' second-row counts', subs, {k: v for k, v in ak['t2'].items() if k})
        cmp(src, w + ' rows listed', min(400, e['n']), ak['n'])
        if e['n'] <= 400:
            cmp(src, w + ' listed entries', e['ids'], sorted(ak['ids']))
    # ---- material register of the month
    reg = B.mat_register(M)
    wreg = {}
    for k, v in reg.items():
        lab = ITEM_L.get(k, k) if not k.startswith('c:') else CAT_L.get(k[2:], k[2:])
        flags = sum(1 for r in live if r['t'] == 'bill' and r['d'].startswith(M) and (r.get('it') or ('c:' + (r.get('c') or ''))) == k and mat_flags(r, live))
        q = ' + '.join(num(x) + ' ' + u for u, x in v['q'].items()) or '—'
        q2 = ' + '.join(num(x) + ' ' + u for u, x in v['q2'].items()) or '—'
        wreg[lab + (' ⚠ %d' % flags if flags else '')] = [str(v['n']), q, q2]
    areg = {}
    for r in act['mat']['rows']:
        if len(r) == 4:
            areg[r[0]] = r[1:]
    if wreg or areg:
        cmp(src, M + ' માલ રજિસ્ટર items', sorted(wreg), sorted(areg))
        for k in wreg:
            cmp(src, M + ' માલ રજિસ્ટર ' + k, wreg[k], areg.get(k))
    # ---- gang pages and the day overview
    for g, gp in act['gp'].items():
        gv = B.gangs[g]
        d = gp['d']
        gd = B.gang_day(g, d)
        al = B.gang_stats(g)
        since = B.gang_stats(g, frm=addd(al['lastSettle'], 1)) if al['lastSettle'] else al
        w = M + ' gang page ' + g + ' ' + d
        kp = gp['kp']
        day = fmtD(d) + ' ની' if d != TODAY else 'આજની'
        want = [(day + ' હાજરી', num(rnd_half_up(gd['h'] * 1000) / Fr(1000))),
                (day + (' હાજરીથી (ફક્ત સરખામણી)' if basis_on(gv, d) == 'mapa' else ' મજૂરી'), fmt(gd['e'])),
                (('છેલ્લા હિસાબ (' + fmtD(al['lastSettle']) + ') પછી કમાણી / ઉપાડ') if al['lastSettle'] else 'કુલ કમાણી / ઉપાડ', fmt(since['earned']) + ' / ' + fmt(since['upad'])),
                ('બાકી (કુલ)', fmt(al['baki']))]
        cmp(src, w + ' KPIs', want, [(k['l'], k['v']) for k in kp])
        if al['byMapa'] or basis_on(gv, TODAY) == 'mapa':
            cmp(src, w + ' both figures', 'માપ પ્રમાણે ' + fmt(al['byMapa']) + ' · હાજરી પ્રમાણે થાય ' + fmt(al['byAtt']), gp['note'].split(' — ')[0])
        else:
            cmp(src, w + ' no both-figures note', '', gp['note'])
        sub = WK_L.get(gv['wk'], gv['wk']) + ' · ' + ('ગણતરીથી' if gv.get('md') == 'count' else 'નામથી') + ' · ' + ('પૈસા દરેક મજૂરને' if gv.get('pm') == 'member' else 'પૈસા ઠેકેદારને') + ' · હિસાબ ' + basis_label(gv) + ((' · ઠેકેદાર ' + NAME[gv['pt']]) if gv.get('pt') else '')
        cmp(src, w + ' header', sub, gp['sub'])
    for d, ov in act['ov'].items():
        sd = B.site_day(SITE, d)
        cmp(src, M + ' overview ' + d + ' KPIs', {'હાજરી (માણસ-દિવસ)': num(sd['h']), 'એ દિવસની મજૂરી': fmt(sd['e'])}, ov['kpis'])
        for r in ov['rows']:
            gd = B.gang_day(r['g'], d)
            cmp(src, M + ' overview ' + d + ' gang ' + r['g'], [num(rnd_half_up(gd['h'] * 1000) / Fr(1000)), 'બાકી ' + fmt(B.gang_stats(r['g'])['baki'])], [r['amt'], ('બાકી ' + r['t2'].split('બાકી ')[1]) if 'બાકી ' in r['t2'] else r['t2']])
        shown = sorted(r['g'] for r in ov['rows'])
        cmp(src, M + ' overview ' + d + ' gangs listed (working, or worked that day)', sorted(g for g, gv in gangs.items() if gv.get('act') is not False or B.gang_day(g, d)['marked']), shown)
    # ---- cash books (final pass)
    if final:
        for k, cb in act.get('cb', {}).items():
            pid, mode = k.split('|')
            e = B.cash_book(pid, mode, M)
            w = M + ' રોજમેળ ' + NAME.get(pid, pid) + ' ' + mode
            cmp(src, w + ' opening', fmt(e['open']), cb['open'])
            dates = []
            byd = {}
            for r in cb['rows']:
                if not dates or dates[-1] != r['d']:
                    dates.append(r['d'])
                byd.setdefault(r['d'], []).append(r)
            cmp(src, w + ' dates', [fmtD(d) for d in sorted(e['days'])], dates)
            for d in sorted(e['days']):
                rs = byd.get(fmtD(d), [])
                cmp(src, w + ' ' + d + ' amounts', sorted(fmt(v, True) for _, v in e['days'][d]), sorted(r['amt'] for r in rs))
                cmp(src, w + ' ' + d + ' balance at day end', fmt(e['eod'][d]), rs[-1]['run'] if rs else None)
        for pid in [p['id'] for p in payers]:
            for mode in ('cash', 'bank', 'upi'):
                e = B.cash_book(pid, mode, M)
                if e['n'] and (pid + '|' + mode) not in act.get('cb', {}):
                    cmp(src, M + ' રોજમેળ ' + NAME.get(pid, pid) + ' ' + mode + ' shown', True, False)


def tag_by(recs):
    """mark who made each record (for the supervisor card's "to check" count)"""
    sup_keys = {rid(e['key']) for e in E['events'] if e['who'] == 'sup' and e['rec']['t'] != 'att'}
    for r in recs:
        if r['id'] in sup_keys:
            r['_by'] = 'sup'
    return recs


# =============== 1. every month, as it stood at the end of that month ===============
for M, act in sorted(A['checkpoints'].items()):
    recs, lk = replay(M)
    B = Book(tag_by(recs), hpd=8, today=TODAY)
    expect_month(B, M, lk, 'month-end', act, False)
# =============== 2. every month again, with everything entered (final) ===============
FINAL_RECS, LK = replay()
BF = Book(tag_by(FINAL_RECS), hpd=8, today=TODAY)
for M, act in sorted(A.get('final', {}).items()):
    expect_month(BF, M, LK, 'final', act, True)
# =============== 3. the raw store on the owner's phone = the intended records ===============
store = {r['id']: r for r in A['store']}
FIELDS = ['t', 's', 'd', 'a', 'p', 'm', 'p2', 'm2', 'pt', 'c', 'l', 'g', 'gs', 'dd', 'rel', 'ra', 'it', 'q', 'qu', 'q2', 'qu2', 'br', 'wg', 'wt', 'wn', 'veh', 'ch', 'roy', 'gr', 'rt', 'v', 'oh', 'n']
bad = []
nchk = 0
for r in FINAL_RECS:
    if r['t'] in ('set',):
        continue
    o = store.get(r['id'])
    if not o:
        bad.append((r['id'], 'missing'))
        continue
    if bool(r.get('x')) != bool(o.get('x')):
        bad.append((r['id'], 'x', r.get('x'), o.get('x')))
    for f in FIELDS + (['c'] if r['t'] == 'att' else []):
        ev, av = r.get(f), o.get(f)
        if f in ('rel',):
            ev, av = bool(ev), bool(av)
        if ev in (None, '') and av in (None, ''):
            continue
        if f == 'br' and ev and av:
            ev = {str(k): v for k, v in ev.items()}
            av = {str(k): v for k, v in av.items()}
        if f in ('a', 'gs', 'q', 'q2', 'wg', 'wt', 'wn', 'rt', 'v', 'oh') and isinstance(ev, (int, float)) and isinstance(av, (int, float)):
            if abs(ev - av) > 1e-9:
                bad.append((r['id'], f, ev, av))
            continue
        if f == 'dd' and ev and av:
            if {k: round(float(v), 2) for k, v in ev.items()} != {k: round(float(v), 2) for k, v in av.items()}:
                bad.append((r['id'], f, ev, av))
            continue
        if json.dumps(ev, sort_keys=True, ensure_ascii=False) != json.dumps(av, sort_keys=True, ensure_ascii=False):
            bad.append((r['id'], f, ev, av))
    if r['t'] == 'xfer':
        if bool(r.get('ak')) != bool(o.get('ak')):
            bad.append((r['id'], 'ak', r.get('ak'), o.get('ak')))
    nchk += 1
# how the overtime was made is kept too, and only where it is not plain single
omb = [(r['id'], r.get('om'), store.get(r['id'], {}).get('om')) for r in FINAL_RECS if r['t'] == 'att' and not r.get('x') and json.dumps(r.get('om'), sort_keys=True) != json.dumps(store.get(r['id'], {}).get('om'), sort_keys=True)]
omn = sum(1 for r in FINAL_RECS if r['t'] == 'att' and r.get('om'))
cmp('raw', 'overtime: the hours worked and the way are kept (%d records)' % omn, [], omb[:20], {'n_bad': len(omb)})
extra = [o['id'] for o in A['store'] if o['t'] not in ('set', 'pbal') and o['id'] not in {r['id'] for r in FINAL_RECS} and o['t'] not in ('site', 'payer')]
cmp('raw', 'every intended record on the owner\'s phone, field by field (%d records)' % nchk, [], bad[:30], {'n_bad': len(bad)})
cmp('raw', 'no record on the owner\'s phone besides the intended ones', [], extra[:20], {'n': len(extra)})
# =============== 4. the forms ===============
ui = A.get('ui', {})
cmp('form', 'gang page "હિસાબ ચૂકવ્યો" prefilled amount = notebook બાકી', jsnum(E['gsFinal'] / 100), ui.get('gsFinal', {}).get('prefill'))
for k in ('emd', 'ra_RA-1', 'steel4', 'gsFinal', 'supFormExp', 'sdBack', 'supLastCnt'):
    cmp('form', 'form saved exactly one entry: ' + k, 1, ui.get(k, {}).get('made'))
ra1 = next(e['rec'] for e in E['events'] if e['key'] == 'ra_RA-1')
cmp('form', 'RA-1 form: gross − deductions shown', 'Gross ' + fmt(P(ra1['gs'])) + ' − કપાત ' + fmt(sum(P(v) for v in ra1['dd'].values())) + ' = ચોખ્ખા ' + fmt(P(ra1['a'])), ui.get('ra_RA-1', {}).get('calc', '').split('રકમ')[0])
cmp('form', 'GBB basis corrected "from the start"', [{'f': '2000-01-01', 'b': 'mapa'}], ui.get('basis:lfGBB'))
cmp('form', 'GS basis changed from 01 Jan 2026', [{'f': '2000-01-01', 'b': 'mapa'}, {'f': '2026-01-01', 'b': 'att'}], ui.get('basis:lfGS'))
cmp('form', 'site lock date saved', '2026-11-30', ui.get('siteLock'))
for s in E['steps']:
    if not s['kind'].startswith('ui-ot') and s['kind'] != 'ot-auto':
        continue
    u = ui.get(s['kind'] + ':' + s.get('g', s.get('key', '')) + ':' + s['act'], {})
    if s['kind'] == 'ui-ot-rule':
        cmp('form', 'OT rule saved for ' + s['g'], s['x'], (u.get('rule') or {}).get('x'))
    if s['kind'] == 'ui-ot-odd':
        cmp('form', 'OT from the supervisor, ' + s['act'][:7] + ': the chip counts them', True, ('⚠ %d સિંગલ' % s['n']) in u.get('chip', ''), u)
        cmp('form', 'OT from the supervisor, ' + s['act'][:7] + ': the form says how many and how many hours', True, ('%d OT (%s કલાક) ફરી ગણાશે' % (s['n'], jsnum(s['hours']))) in u.get('prev', ''), u)
        cmp('form', 'OT from the supervisor, ' + s['act'][:7] + ': none left after Save', False, '⚠' in u.get('after', '⚠'), u)
    if s['kind'] == 'ot-auto' and s['g'] == 'lfGB':
        cmp('form', 'OT from the supervisor, ' + s['act'][:7] + ': counted by the rule already, nothing left for the owner to do', [True, False], ['ડબલ' in u.get('chip', ''), '⚠' in u.get('chip', '⚠')], u)
    if s['kind'] == 'ui-ot-range':
        cmp('form', 'OT counted again from ' + s['frm'] + ': the form says how many', True, ('%d OT (' % len(s['set'])) in u.get('prev', ''), u)
    if s['kind'] == 'ui-ot':
        cmp('form', 'OT form saved ' + s['key'], s['set'][s['key']]['oh'], (u.get('rec') or {}).get('oh'))
lt = ui.get('lockedTry', {})
cmp('form', 'supervisor cannot add an entry before the lock date', [True, 0], [bool(lt.get('err')) and 'બંધ' in lt.get('err', ''), lt.get('made')], lt)
for k, v in ui.items():
    if k.startswith('edit:'):
        key = k[5:]
        stp = next(s for s in E['steps'] if s['kind'] == 'ui-edit' and s['key'] == key)
        rr = next(r for r in FINAL_RECS if r['id'] == rid(key))
        # right after the edit: the new amount; an advance he had confirmed waits for his confirmation again
        cmp('form', 'edit form saved ' + key + ' (' + rr['t'] + ')', [stp['a'], False if rr['t'] == 'xfer' else None], [v['a'], bool(v.get('ak')) if rr['t'] == 'xfer' else None])
    if k.startswith('ack:'):
        cmp('form', 'advance confirm button on his card ' + k[4:], True, v['shown'])
for p in A.get('probes', []):
    it = p['got'].get('item') or {}
    want = p['expect']['diff']
    cmpP('probe', p['act'] + ' ' + p['phase'] + ' owner sees the supervisor count difference', want, p['got']['lastDiff'])
    cmp('probe', p['act'] + ' ' + p['phase'] + ' supervisor card text', ('ફરક ' + fmt(want, True)) if want else '✔', ('ફરક ' + it['t2'].split('ફરક ')[1].split(' ')[0]) if 'ફરક' in it.get('t2', '') else ('✔' if '✔' in it.get('t2', '') else it.get('t2')))
cmp('run', 'no page errors on any phone', [], A['errors'][:10])
cmp('run', 'no entry refused by the Sheet', [], A['rejects'][:5])
cmp('run', 'Sheet script version', E.get('script', '1.6.0'), A.get('backendVersion'))
# =============== 5. what is not by month ===============
FA = A.get('finalAll')
if FA:
    live = list(BF.live.values())
    cl = BF.client()
    dp = BF.deposits()
    ra = {c['h2']: c['kpis'] for c in FA['ra']}.get('RA બિલ / કપાત', {})
    fy = fy_of(TODAY)
    cf = BF.client(fy=fy)
    want = {'Retention (RA કપાત) client પાસે બાકી': fmt(cl['retDue']), 'TDS (FY ' + fy + ')': fmt(cf['ded']['tds']), 'GST-TDS (FY ' + fy + ')': fmt(cf['ded']['gst'])}
    if abs(dp['due']) >= 50:
        want['ડિપોઝિટ (EMD / SD) પાછી લેવાની'] = fmt(dp['due'])
    cmp('screen', 'RA / TDS section', want, ra)
    for fy2, a2 in FA['clFy'].items():
        e = BF.client(fy=fy2)
        for k in ('gross', 'net', 'retDue'):
            cmpP('fn', 'client FY ' + fy2 + ' ' + k, e[k], a2[k])
        for k in e['ded']:
            cmpP('fn', 'client FY ' + fy2 + ' ' + k, e['ded'][k], a2['ded'][k])
    # party dues report
    pr = next((c for c in FA['partyRep'] if c['h2'].startswith('પાર્ટી બાકી')), {'rows': []})
    want = {}
    for p, pv in BF.parties.items():
        if pv['k'] not in ('vendor', 'mukadam'):
            continue
        b = BF.party(p)
        if b['n']:
            want[pv['n']] = [fmt(b['bill']), fmt(b['pay']), fmt(b['owe'])]
    got = {r[0]: r[1:] for r in pr['rows'] if r[0] != 'કુલ આપવાના'}
    cmp('screen', 'પાર્ટી બાકી report', want, got)
    cmp('screen', 'પાર્ટી બાકી total', fmt(BF.party_dues()), next((r[-1] for r in pr['rows'] if r[0] == 'કુલ આપવાના'), None))
    # party tab and ledgers
    for k, pt in FA['ptab'].items():
        ids = sorted(p for p, pv in BF.parties.items() if not k or pv['k'] == k)
        cmp('screen', 'party tab ' + (k or 'બધા') + ' listed', ids, sorted(x['id'] for x in pt['items']))
        for x in pt['items']:
            cmp('screen', 'party tab ' + (k or 'બધા') + ' ' + NAME[x['id']], BF.party_text(x['id']), x['t2'])
        owe = sum(max(0, BF.party(p)['owe']) for p, pv in BF.parties.items() if pv['k'] in ('vendor', 'mukadam') and (not k or pv['k'] == k))
        lo = BF.loans()
        cmp('screen', 'party tab ' + (k or 'બધા') + ' KPI', {'પાર્ટીને આપવાના બાકી': fmt(owe), 'ઉછીના આપવાના': fmt(lo['weOwe']), 'ઉછીના લેવાના': fmt(lo['theyOwe'])}, {kk: pt['kpis'].get(kk) for kk in ('પાર્ટીને આપવાના બાકી', 'ઉછીના આપવાના', 'ઉછીના લેવાના')})
    for p, L in FA['ledgers'].items():
        pv = BF.parties[p]
        cmp('screen', 'ledger ' + pv['n'] + ' header', BF.party_text(p), L['head'])
        rows = sorted([r for r in live if r.get('pt') == p and r['t'] in TYPES_SIGN], key=lambda r: r['d'])
        cmp('screen', 'ledger ' + pv['n'] + ' entries', len(rows), len(L['rows']))
        if pv['k'] == 'client':
            c = BF.client(pid=p)
            gross = c['gross']
            want = {'Gross બિલ': fmt(gross), 'ચોખ્ખા મળ્યા': fmt(c['net'])}
            if abs(c['retDue']) >= 50:
                want['Retention (RA કપાત) બાકી'] = fmt(c['retDue'])
            if abs(BF.party(p)['depDue']) >= 50:
                want['ડિપોઝિટ (EMD / SD) બાકી'] = fmt(BF.party(p)['depDue'])
            cmp('screen', 'client card ' + pv['n'], want, {k: v for k, v in L['kpis'].items() if k in ('Gross બિલ', 'ચોખ્ખા મળ્યા', 'Retention (RA કપાત) બાકી', 'ડિપોઝિટ (EMD / SD) બાકી')})
            continue
        bal = 0
        eod = {}
        for r in rows:
            a = P(r['a'])
            eff = a if r['t'] in ('bill', 'lin', 'lrec', 'depr') else -a if r['t'] in ('pay', 'lrep', 'lout', 'dep') else 0
            bal += eff
            eod[r['d']] = ('આપવાના ' if bal > 0 else 'લેવાના ' if bal < 0 else '') + fmt(abs(bal))
        first = {}
        for r in L['rows']:
            first.setdefault(r['d'], r['run'])
        cmp('screen', 'ledger ' + pv['n'] + ' balance at each day end', {fmtD(d, True): v for d, v in eod.items()}, first)
        if pv['k'] == 'mukadam':
            gs = [g for g, gv in BF.gangs.items() if gv.get('pt') == p]
            for g in gs:
                cmp('screen', 'ledger ' + pv['n'] + ' shows gang ' + g, True, BF.gangs[g]['n'] in L['gangs'])
    # ખર્ચ tab, all time, every tab and every second-row tab
    for kt, ak in FA['khAll'].items():
        w = 'ખર્ચ tab all-time ' + (kt or 'બધું')
        if kt == 'loan' and SITE:
            cmp('screen', w + ': a site has no ઉછીના tab (1.5: loans are no site\'s)', '', ak['kt'])
            continue
        e = BF.kharch('', '9', kt, '', sid=SITE)
        tiles = {'આવક': fmt(e['inc']), 'ખર્ચ / ચૂકવણી': fmt(e['out']), 'Net': fmt(e['inc'] - e['out'], True)}
        if e['lIn'] or e['lOut']:
            tiles['ઉછીના આવ્યા / ગયા'] = fmt(e['lIn']) + ' / ' + fmt(e['lOut'])
        if e['dOut'] or e['dIn']:
            tiles['ડિપોઝિટ આપી / પાછી મળી'] = fmt(e['dOut']) + ' / ' + fmt(e['dIn'])
        cmp('screen', w + ' tiles', tiles, ak['kpis'])
        cmp('screen', w + ' rows listed', min(400, e['n']), ak['n'])
        if kt:
            subs = e['subs'] if len(e['subs']) > 1 else {}
            cmp('screen', w + ' second-row counts', subs, {k: v for k, v in ak['t2'].items() if k})
            for kc, a2 in ak.get('subs', {}).items():
                e2 = BF.kharch('', '9', kt, kc, sid=SITE)
                t2 = {'આવક': fmt(e2['inc']), 'ખર્ચ / ચૂકવણી': fmt(e2['out']), 'Net': fmt(e2['inc'] - e2['out'], True)}
                if e2['lIn'] or e2['lOut']:
                    t2['ઉછીના આવ્યા / ગયા'] = fmt(e2['lIn']) + ' / ' + fmt(e2['lOut'])
                if e2['dOut'] or e2['dIn']:
                    t2['ડિપોઝિટ આપી / પાછી મળી'] = fmt(e2['dOut']) + ' / ' + fmt(e2['dIn'])
                cmp('screen', w + ' / ' + NAME.get(kc, kc) + ' tiles', t2, a2['kpis'])
        else:
            cmp('screen', w + ' tab counts', e['counts'], ak['t1'])
    for kt, ak in FA['khAllSites'].items():
        e = BF.kharch('', '9', kt, '')
        tiles = {'આવક': fmt(e['inc']), 'ખર્ચ / ચૂકવણી': fmt(e['out']), 'Net': fmt(e['inc'] - e['out'], True)}
        if e['lIn'] or e['lOut']:
            tiles['ઉછીના આવ્યા / ગયા'] = fmt(e['lIn']) + ' / ' + fmt(e['lOut'])
        if e['dOut'] or e['dIn']:
            tiles['ડિપોઝિટ આપી / પાછી મળી'] = fmt(e['dOut']) + ' / ' + fmt(e['dIn'])
        cmp('screen', 'ખર્ચ tab all sites, all time ' + (kt or 'બધું') + ' tiles', tiles, ak['kpis'])
        if not kt:
            cmp('screen', 'ખર્ચ tab all sites, all time tab counts', e['counts'], ak['t1'])
    for g, b in FA['basis'].items():
        cmp('screen', 'basis label ' + g, basis_label(BF.gangs[g]), b['label'])
    # material register (all time) and its warnings
    flags = {}
    for r in live:
        f = mat_flags(r, live)
        if f:
            flags[r['id']] = f
    got = {i: [x[1] for x in f] for i, f in FA['matAll']['flags']}
    cmp('screen', 'material warnings (royalty pass, steel weight, challan)', flags, got)
# =============== 6. Excel export ===============
X = A.get('excel')
if X:
    live = list(BF.live.values())
    txs = [r for r in live if r['t'] in TYPES_SIGN]
    xt = {r['Id']: r for r in X['Transactions']}
    cmp('excel', 'Transactions: one row per live entry', sorted(r['id'] for r in txs), sorted(xt))
    badx = []
    for r in txs:
        x = xt.get(r['id'])
        if not x:
            continue
        g = BF.crew_gang(r) if r['t'] == 'mapa' else None
        wantx = {
            'Date': r['d'], 'Type': TYPE_L[r['t']], 'Amount': round(P(r['a']) / 100, 2), 'Sign': TYPES_SIGN[r['t']],
            'Payer': NAME.get(r.get('p'), '') if r.get('p') else '', 'Mode': MODE_L.get(r.get('m'), '') if r.get('m') else '',
            'Category': (DEP_L.get(r.get('c'), r.get('c') or '') if r['t'] in ('dep', 'depr') else CAT_L.get(r.get('c'), r.get('c') or '') if r.get('c') else ''),
            'Party': NAME.get(r.get('pt'), '') if r.get('pt') else '',
            'Labourer': ('ગેંગ: ' + NAME[r['g']]) if r.get('g') else (NAME.get(r.get('l'), '') if r.get('l') else ''),
            'Counted': ('Y' if BF.mapa_i[r['id']]['counted'] else 'N (એ દિવસે હાજરી પ્રમાણે)') if r['t'] == 'mapa' else '',
            'RA': r.get('ra') or '', 'Gross': r.get('gs') or '',
        }
        for k, v in wantx.items():
            av = x.get(k)
            if k == 'Amount':
                if not isinstance(av, (int, float)) or abs(av - v) > 0.004:
                    badx.append((r['id'], k, v, av))
            elif k == 'Gross':
                if (v or '') != '' and (not isinstance(av, (int, float)) or abs(av - v) > 0.004):
                    badx.append((r['id'], k, v, av))
            elif v != av:
                badx.append((r['id'], k, v, av))
        if r.get('_by') == 'sup' and x.get('EntryBy') != SUP_NAME:
            badx.append((r['id'], 'EntryBy', SUP_NAME, x.get('EntryBy')))
    cmp('excel', 'Transactions: every column of every row', [], badx[:20], {'n': len(badx)})
    flow = sum(TYPES_SIGN[r['t']] * P(r['a']) for r in txs if r['t'] != 'xfer')
    xflow = sum(rnd_half_up(Fr(str(x['Amount'])) * 100) * x['Sign'] for x in X['Transactions'] if x['Type'] != 'Transfer')
    cmp('excel', 'Transactions: Σ Amount × Sign (all money in − out) = notebook', fmt(flow), fmt(xflow))
    # Material
    mats = [r for r in txs if r['t'] == 'bill' and (r.get('it') or r.get('q') or r.get('q2') or r.get('veh') or r.get('ch') or r.get('wn') or r.get('br'))]
    xm = {r['Id']: r for r in X.get('Material', [])}
    cmp('excel', 'Material: one row per receipt', sorted(r['id'] for r in mats), sorted(xm))
    badm = []
    for r in mats:
        x = xm.get(r['id'], {})
        sc = steel(r['br'], r.get('wn') or 0) if r.get('br') else None
        wantm = {'Item': ITEM_L.get(r.get('it'), r.get('it') or ''), 'Qty': r.get('q') or '', 'Unit': r.get('qu') or '', 'Qty2': r.get('q2') or '', 'Unit2': r.get('qu2') or '',
                 'Royalty': r.get('roy') or '', 'NetKg': r.get('wn') or '', 'Amount': round(P(r['a']) / 100, 2) or '', 'Flags': '; '.join(mat_flags(r, live)),
                 'ExpectedKg': sc['exp'] if sc else (steel(r['br'], 1)['exp'] if r.get('br') else ''), 'WeightDiffPct': math.floor(sc['dev'] * 10 + 0.5) / 10 if sc else ''}
        for k, v in wantm.items():
            av = x.get(k)
            if isinstance(v, (int, float)) and isinstance(av, (int, float)):
                if abs(v - av) > 1e-6:
                    badm.append((r['id'], k, v, av))
            elif v != av:
                badm.append((r['id'], k, v, av))
    cmp('excel', 'Material: every column of every row', [], badm[:20], {'n': len(badm)})
    # Attendance
    xa = X['Attendance']
    cmp('excel', 'Attendance: one row per live hajri', len(BF.atts), len(xa))
    keyx = {}
    for x in xa:
        keyx[(x['Date'], x['Labourer'] or ('G:' + x['Gang']))] = x
    bada = []
    tot_e = 0
    for a_ in BF.atts:
        i = BF.att_i[a_['id']]
        k = (a_['d'], NAME[a_['l']] if a_.get('l') else 'G:' + NAME[a_['g']])
        x = keyx.get(k)
        if not x:
            bada.append((a_['id'], 'missing'))
            continue
        tot_e += i['e']
        if abs(x['TotalHajri'] - float(i['h'])) > 1e-6:
            bada.append((a_['id'], 'TotalHajri', float(i['h']), x['TotalHajri']))
        if abs(x['Earned'] * 100 - i['e']) > 0.5:
            bada.append((a_['id'], 'Earned', i['e'] / 100, x['Earned']))
        if x['Counted'] != ('Y' if i['counted'] else 'N (એ દિવસે માપ પ્રમાણે)'):
            bada.append((a_['id'], 'Counted', i['counted'], x['Counted']))
        g = BF.crew_gang(a_)
        if x['Gang'] != (g['n'] if g else ''):
            bada.append((a_['id'], 'Gang', g and g['n'], x['Gang']))
    cmp('excel', 'Attendance: hajri, earnings, counted, gang of every row', [], bada[:20], {'n': len(bada)})
    cmp('excel', 'Attendance: Σ Earned = notebook', fmt(sum(BF.att_i[a_['id']]['e'] for a_ in BF.atts)), fmt(sum(rnd_half_up(Fr(str(x['Earned'])) * 100) for x in xa)))
    # Labour / Gangs / Parties / Pools
    xl = {r['Name']: r for r in X['Labour']}
    for l, lv in BF.labs.items():
        x = xl.get(lv['n'], {})
        s = BF.lab_stats(l)
        g = BF.gangs.get(lv.get('g') or '')
        via = bool(g and g.get('pm') != 'member')
        rnd = lambda p: round(p / 100, 2)
        want = {'Days': float(s['days']), 'Earned': rnd(s['earned']), 'Upad': '' if via else rnd(s['upad']), 'Settled': '' if via else rnd(s['settle']), 'Baki': 'ગેંગ ખાતામાં' if via else rnd(s['baki']),
                'Rate': float(rate_on(lv['rates'], TODAY)), 'Active': 'N' if lv.get('act') is False else 'Y'}
        gotx = {k: x.get(k) for k in want}
        if isinstance(gotx['Days'], (int, float)) and abs(gotx['Days'] - want['Days']) < 1e-6:
            gotx['Days'] = want['Days']
        cmp('excel', 'Labour ' + lv['n'], want, gotx)
    xg = {r['Name']: r for r in X.get('Gangs', [])}
    for g, gv in BF.gangs.items():
        x = xg.get(gv['n'], {})
        s = BF.gang_stats(g)
        for k, kk in (('Earned', 'earned'), ('ByHajri', 'byAtt'), ('ByMeasure', 'byMapa'), ('Upad', 'upad'), ('Settled', 'settle'), ('Baki', 'baki')):
            cmpP('excel', 'Gangs ' + gv['n'] + ' ' + k, s[kk], x.get(k))
        cmpH('excel', 'Gangs ' + gv['n'] + ' Hajri', s['days'], x.get('Hajri'))
        cmp('excel', 'Gangs ' + gv['n'] + ' Basis / LastSettled / Active', [basis_label(gv), s['lastSettle'], 'N' if gv.get('act') is False else 'Y'], [x.get('Basis'), x.get('LastSettled'), x.get('Active')])
    xp = {r['Name']: r for r in X['Parties']}
    for p, pv in BF.parties.items():
        x = xp.get(pv['n'], {})
        b = BF.party(p)
        for k, kk in (('Bills', 'bill'), ('Paid', 'pay'), ('CashPurchases', 'exp'), ('Owe', 'owe'), ('LoanTaken', 'lin'), ('LoanRepaid', 'lrep'), ('LoanGiven', 'lout'), ('LoanRecovered', 'lrec'), ('DepositGiven', 'dep'), ('DepositBack', 'depr'), ('DepositDue', 'depDue'), ('Income', 'inc')):
            cmpP('excel', 'Parties ' + pv['n'] + ' ' + k, b[kk], x.get(k))
    pools = BF.pools()
    xpo = {(r['Payer'], r['Mode']): r['Balance'] for r in X['Pools']}
    for k, v in pools.items():
        pid, m = k.split('|')
        cmpP('excel', 'Pools ' + NAME.get(pid, pid) + ' ' + m, v, xpo.get((NAME.get(pid, pid), MODE_L[m])))
# =============== 7. the Sheet's readable tabs ===============
SH = A.get('sheet')
if SH:
    allr = FINAL_RECS
    by = {r['id']: r for r in allr}
    tx = SH.get('Transactions') or []
    rows = {r[0]: r for r in tx[1:]}
    txs = [r for r in allr if r['t'] in TYPES_SIGN]
    cmp('sheet', 'Transactions tab: one row per entry (deleted ones too)', sorted(r['id'] for r in txs), sorted(rows))
    bads = []
    for r in txs:
        x = rows.get(r['id'])
        if not x:
            continue
        xf = r['t'] == 'xfer'
        g = BF.gangs.get(r.get('g') or '')
        st = ' · '.join(s for s in ['✔ ચકાસ્યું' if r.get('vf') else '', 'મળ્યા ✔' if r.get('ak') else '', 'Retention / SD પાછું' if r.get('rel') else ''] if s)
        if r['t'] == 'mapa' and basis_on(BF.gangs.get(r['g']), r['d']) != 'mapa':
            st += (' · ' if (r.get('vf') or r.get('ak')) else '') + 'ગણાતું નથી (એ દિવસે હાજરી પ્રમાણે)'
        want = [r['d'], NAME.get(r.get('s'), '') if r.get('s') else '', SHEET_TL[r['t']], '' if r.get('x') else round(P(r['a']) / 100, 2), TYPES_SIGN[r['t']],
                (NAME.get(r.get('p'), '') + ' → ' + NAME.get(r.get('p2'), '')) if xf else NAME.get(r.get('p'), '') if r.get('p') else '',
                ((r.get('m') or '') + ' → ' + (r.get('m2') or '')) if xf else (r.get('m') or ''),
                (DEP_L.get(r.get('c'), r.get('c') or '') if r['t'] in ('dep', 'depr') else CAT_L.get(r.get('c'), r.get('c') or '') if r.get('c') else ''),
                NAME.get(r.get('pt'), '') if r.get('pt') else '', ('ગેંગ: ' + NAME[r['g']]) if r.get('g') else (NAME.get(r.get('l'), '') if r.get('l') else ''),
                r.get('ra') or '', st, ('હા — ₹' + jsnum(r['a'])) if r.get('x') else '']
        got = [x[1], x[2], x[3], x[4], x[5], x[6], x[7], x[8], x[9], x[10], x[14], x[22], x[24]]
        if isinstance(got[3], (int, float)) and isinstance(want[3], (int, float)) and abs(got[3] - want[3]) < 0.004:
            got[3] = want[3]
        if want != got:
            bads.append((r['id'], want, got))
    cmp('sheet', 'Transactions tab: every column of every row', [], bads[:15], {'n': len(bads)})
    at = SH.get('Attendance') or []
    arows = {r[0]: r for r in at[1:]}
    atts = [r for r in allr if r['t'] == 'att']
    cmp('sheet', 'Attendance tab: one row per hajri (deleted ones too)', sorted(r['id'] for r in atts), sorted(arows))
    bada = []
    tot = 0
    for r in atts:
        x = arows.get(r['id'])
        if not x:
            continue
        if r.get('x'):
            if not str(x[12]).startswith('હા'):
                bada.append((r['id'], 'deleted', x[12]))
            continue
        i = BF.att_i[r['id']]
        tot6 = rnd_half_up(i['h'] * 1000000) / 1000000  # Sheet script 1.4.0 keeps hajri as exact as the app (6 decimals; 1.2.2 kept 3)
        want_e = '' if not i['counted'] else round(i['e'] / 100, 2)
        if abs(float(x[8]) - float(tot6)) > 1e-9:
            bada.append((r['id'], 'tot', float(tot6), x[8]))
        if (want_e == '' and x[9] != '') or (want_e != '' and (not isinstance(x[9], (int, float)) or abs(x[9] - want_e) > 0.004)):
            bada.append((r['id'], 'earn', want_e, x[9]))
        if want_e != '':
            tot += i['e']
        if not i['counted'] and 'ગણાતું નથી' not in str(x[7]):
            bada.append((r['id'], 'not-counted text', x[7]))
    cmp('sheet', 'Attendance tab: hajri and earnings of every row (blank on measurement days)', [], bada[:15], {'n': len(bada)})
    cmp('sheet', 'Attendance tab: Σ earnings = notebook (counted hajri)', fmt(sum(BF.att_i[a_['id']]['e'] for a_ in BF.atts if BF.att_i[a_['id']]['counted'])), fmt(sum(rnd_half_up(Fr(str(x[9])) * 100) for x in at[1:] if isinstance(x[9], (int, float)))))
    gt = {r[0]: r for r in (SH.get('Gangs') or [])[1:]}
    for g, gv in BF.gangs.items():
        x = gt.get(g)
        if gv.get('md') == 'count':
            bh = ' · '.join((s.get('l') or s['k']) + ' ₹' + jsnum(rate_on(s['rates'], TODAY)) for s in gv['sk'])
        else:
            bh = 'નામ પ્રમાણે'
        cmp('sheet', 'Gangs tab ' + gv['n'], [gv['n'], WK_L.get(gv['wk'], gv['wk']), 'ગણતરી' if gv.get('md') == 'count' else 'નામ', 'દરેક મજૂરને' if gv.get('pm') == 'member' else 'ઠેકેદારને', basis_label(gv, iso=True), NAME.get(gv.get('pt'), '') if gv.get('pt') else '', bh, 'ના' if gv.get('act') is False else 'હા'],
            x and [x[1], x[2], x[4], x[5], x[6], x[7], x[8], x[9]])
    lt = {r[0]: r for r in (SH.get('Labourers') or [])[1:]}
    for l, lv in BF.labs.items():
        x = lt.get(l)
        cmp('sheet', 'Labourers tab ' + lv['n'], [lv['n'], NAME.get(lv.get('g'), '') if lv.get('g') else '', float(rate_on(lv['rates'], TODAY)), 'ના' if lv.get('act') is False else 'હા'], x and [x[1], x[4], x[5], x[6]])
    pt = {r[0]: r for r in (SH.get('Parties') or [])[1:]}
    for p, pv in BF.parties.items():
        cmp('sheet', 'Parties tab ' + pv['n'], [pv['n'], KIND_L[pv['k']]], pt.get(p) and pt[p][1:3])
    mt = {r[0]: r for r in (SH.get('Material') or [])[1:]}
    mats = [r for r in allr if r['t'] == 'bill' and (r.get('it') or r.get('q') or r.get('q2') or r.get('veh') or r.get('ch') or r.get('wn') or r.get('br'))]
    cmp('sheet', 'Material tab: one row per receipt (deleted ones too)', sorted(r['id'] for r in mats), sorted(mt))
    badm = []
    for r in mats:
        x = mt.get(r['id'])
        if not x or r.get('x'):
            continue
        want = [ITEM_L.get(r.get('it'), r.get('it') or ''), r.get('q') or '', r.get('q2') or '', r.get('wn') or '', round(P(r['a']) / 100, 2) or '']
        got = [x[3], x[5], x[7], x[14], x[21]]
        for i_, (u, v) in enumerate(zip(want, got)):
            if isinstance(u, (int, float)) and isinstance(v, (int, float)) and abs(u - v) < 1e-6:
                got[i_] = u
        if want != got:
            badm.append((r['id'], want, got))
    cmp('sheet', 'Material tab: item, quantities, weight, amount of every row', [], badm[:15], {'n': len(badm)})
    site_t = {r[0]: r for r in (SH.get('Sites') or [])[1:]}
    cmp('sheet', 'Sites tab: lock date', LK, site_t.get(SITE, [''] * 6)[5])
# =============== 8. the supervisor's phone ===============
for tag in ('sup', 'supFresh'):
    S_ = A.get(tag)
    if not S_:
        continue
    minD = S_['ps']['from']
    cmp(tag, 'his phone holds the last 62 days (window start)', addd(TODAY, -62), minD)
    st = BF.stmt(PS, minD)
    stAll = BF.stmt(PS)
    for m in ('cash', 'bank', 'upi'):
        cmpP(tag + '-fn', 'his opening before the window (' + m + ')', st['open'][m], S_['ps']['open'][m])
        cmpP(tag + '-fn', 'his balance ' + m + ' (= owner view)', stAll['bal'][m], S_['ps']['bal'][m])
    cmpP(tag + '-fn', 'got in window', st['got'], S_['ps']['got'])
    cmpP(tag + '-fn', 'spent in window', st['spent'], S_['ps']['spent'])
    cmpP(tag + '-fn', 'last count difference', st['lastDiff'], S_['ps']['lastDiff'])
    cmp(tag + '-fn', 'last count', {'d': st['last']['d'], 'a': P(st['last']['a'])} if st['last'] else None, {'d': S_['ps']['last']['d'], 'a': P(S_['ps']['last']['a'])} if S_['ps']['last'] else None)
    cmp(tag + '-fn', 'unconfirmed advances', sorted(r['id'] for r in stAll['unacked']), sorted(S_['ps']['unacked']))
    card = S_['card'] or {}
    balTxt = (lambda v: ('owner પાસે લેણા ' + fmt(-v)) if v < 0 else fmt(v))
    cmp(tag, 'card cash in hand', balTxt(stAll['bal']['cash']), card.get('kpis', {}).get('હાથ પર રોકડ'))
    gl = next((k for k in card.get('kpis', {}) if k.startswith('મળ્યા / ખર્ચ')), None)
    cmp(tag, 'card મળ્યા / ખર્ચ (from the window start)', fmt(st['got']) + ' / ' + fmt(st['spent']), card.get('kpis', {}).get(gl))
    lc = st['last']
    cmp(tag, 'card last count line', ('છેલ્લી ગણતરી ' + lc['d'][8:10] + ' ' + MON[int(lc['d'][5:7]) - 1] + ': ' + fmt(P(lc['a'])) + ((' · ફરક ' + fmt(st['lastDiff'], True)) if abs(st['lastDiff']) >= 50 else ' · ✔ મળે છે')) if lc else '', card.get('count'))
    cmp(tag, 'card: no advance waiting', [], card.get('unacked'))
    for g in BF.gangs:
        e, a_ = BF.gang_stats(g), S_['gangs'].get(g)
        for k in ('earned', 'byAtt', 'byMapa', 'upad', 'settle', 'paid', 'baki'):
            cmpP(tag + '-fn', 'gang ' + g + ' ' + k + ' (= owner)', e[k], a_ and a_[k])
        cmpH(tag + '-fn', 'gang ' + g + ' days', e['days'], a_ and a_['days'])
    for l in BF.labs:
        e, a_ = BF.lab_stats(l), S_['labs'].get(l)
        for k in ('earned', 'upad', 'settle', 'paid', 'baki'):
            cmpP(tag + '-fn', 'labourer ' + l + ' ' + k + ' (= owner)', e[k], a_ and a_[k])
    for m, rows in S_['grid'].items():
        for r in rows:
            if r['id'] in BF.labs:
                e = BF.lab_stats(r['id'], ym=m, sid=SITE)
            else:
                e = BF.gang_stats(r['id'], ym=m)
            cmpP(tag + '-fn', 'grid ' + m + ' ' + r['id'] + ' earned', e['earned'], r['earned'])
    # his own entries on his phone: the window, plus labour money from the start (he pays labour)
    mine = [r for r in BF.live.values() if r.get('_by') == 'sup']
    exp_on_phone = sorted(r['id'] for r in mine if r['d'] >= minD or r['t'] in ('upad', 'settle', 'mapa'))
    on_phone = sorted(x['id'] for x in S_['store'] if x['id'] in {r['id'] for r in mine} and not x.get('x'))
    cmp(tag, 'his entries on his phone = last 62 days + labour money from the start', exp_on_phone, on_phone)
    pb = [x for x in S_['store'] if x['t'] == 'pbal']
    cmp(tag, 'one opening (pbal) record', 1, len(pb))
# =============== 9. the owner's second phone (everything back from the Sheet) ===============
if A.get('ownFresh'):
    cmp('roundtrip', 'owner\'s new phone = owner\'s phone (every total)', json.dumps(A['ownMain'], sort_keys=True), json.dumps(A['ownFresh'], sort_keys=True))
# =============== 10. the account closes ===============
S0 = BF.summary()
pools = BF.pools()
opening = sum(P(r['a']) for r in BF.tx if r['t'] == 'open')
lin = sum(P(r['a']) for r in BF.tx if r['t'] in ('lin', 'lrec')) - sum(P(r['a']) for r in BF.tx if r['t'] in ('lrep', 'lout'))
dep = sum(P(r['a']) for r in BF.tx if r['t'] == 'depr') - sum(P(r['a']) for r in BF.tx if r['t'] == 'dep')
cmp('closing', 'money check: opening + income − spending + loans + deposits = all pools', fmt(opening + S0['inc'] - S0['out'] + lin + dep), fmt(sum(pools.values())))
cmp('closing', 'labour: everyone settled', fmt(0), fmt(BF.labour_baki_total()))
cmp('closing', 'suppliers: nothing due', fmt(0), fmt(BF.party_dues()))
cmp('closing', 'loans: nothing either way', [fmt(0), fmt(0)], [fmt(BF.loans()['weOwe']), fmt(BF.loans()['theyOwe'])])
cmp('closing', 'deposits: all back', fmt(0), fmt(BF.deposits()['due']))
cmp('closing', 'retention: all back', fmt(0), fmt(BF.client()['retDue']))
cmp('closing', "supervisor's cash: handed back", [fmt(0), fmt(0)], [fmt(pools.get(PS + '|cash', 0)), fmt(pools.get(PS + '|upi', 0))])
# =============== write ===============
bad = [r for r in R if not r['ok']]
by_src = {}
for r in R:
    s = by_src.setdefault(r['src'], [0, 0])
    s[0] += 1
    s[1] += 0 if r['ok'] else 1
json.dump({'n': len(R), 'bad': len(bad), 'bySrc': by_src, 'mismatches': bad, 'figures': {
    'income': S0['inc'], 'spending': S0['out'], 'net': S0['inc'] - S0['out'], 'labour': S0['labE'], 'bills': S0['bill'], 'opening': opening, 'pools': pools,
    'att': len(BF.atts), 'tx': len(BF.tx)}}, open(os.path.join(HERE, 'results.json'), 'w'), ensure_ascii=False, indent=1, default=str)
print('comparisons', len(R), 'mismatches', len(bad))
for k, v in sorted(by_src.items()):
    print('  %-12s %6d checks %5d bad' % (k, v[0], v[1]))
for r in bad[:40]:
    print('BAD', r['src'], r['what'], '\n    exp', str(r['exp'])[:300], '\n    act', str(r['act'])[:300])
sys.exit(1 if bad else 0)  # a run that is not clean must not pass unseen
