"""The independent "notebook": every figure of a site worked out from the raw entries, written from the agreed rules
(verify/SPEC.md and the owner's rules), never from the app's code. Money is kept in whole paise (int); hajri as exact
fractions. Display rounding: paise -> rupee, half away from zero; Indian digit grouping."""
from fractions import Fraction as Fr
import math

TYPES_SIGN = {'exp': -1, 'inc': 1, 'bill': 0, 'pay': -1, 'upad': -1, 'settle': -1, 'mapa': 0, 'lin': 1, 'lrep': -1,
              'lout': -1, 'lrec': 1, 'xfer': 0, 'open': 1, 'cnt': 0, 'dep': -1, 'depr': 1}
CASH = {'exp', 'inc', 'pay', 'upad', 'settle', 'lin', 'lrep', 'lout', 'lrec', 'xfer', 'open', 'dep', 'depr'}
MONEY_T = set(TYPES_SIGN)
DED = ['tds', 'gst', 'ret', 'roy', 'oth']
MAT_ITEM_L = {'cem': 'સિમેન્ટ', 'stl': 'સળિયા (TMT)', 'snd': 'રેતી', 'kap': 'કપચી', 'brk': 'ઈંટ', 'rmc': 'RMC', 'hw': 'હાર્ડવેર',
              'dsl': 'ડીઝલ', 'wat': 'પાણી ટેન્કર'}


def P(a):
    """rupees (JSON number) -> paise int"""
    return int(round(float(a or 0) * 100))


def rnd_half_up(fr):
    return math.floor(fr + Fr(1, 2))


def indian(n):
    s = str(n)
    if len(s) <= 3:
        return s
    head, tail = s[:-3], s[-3:]
    parts = []
    while len(head) > 2:
        parts.insert(0, head[-2:])
        head = head[:-2]
    if head:
        parts.insert(0, head)
    return ','.join(parts) + ',' + tail


def fmt(p, sign=False):
    """money(): paise -> '₹1,23,456' (half away from zero), '−₹…' for negatives, '+₹…' with sign"""
    a = (abs(p) + 50) // 100
    v = -a if p < 0 else a
    return ('−' if v < 0 else ('+' if sign and v > 0 else '')) + '₹' + indian(abs(v))


def num(fr):
    """num(): up to 2 decimals, en-IN grouping, half up (all values here are >= 0)"""
    fr = Fr(fr)
    neg = fr < 0
    q = rnd_half_up(abs(fr) * 100)
    ip, dp = divmod(q, 100)
    s = indian(ip)
    if dp:
        s += '.' + ('%02d' % dp).rstrip('0')
    return ('-' if neg else '') + s


def fy_of(d):
    y, m = int(d[:4]), int(d[5:7])
    s = y if m >= 4 else y - 1
    return '%d-%02d' % (s, (s + 1) % 100)


def latest_on(lst, d, key):
    best, val = None, None
    for e in lst or []:
        if not e or not isinstance(e.get('f'), str):
            continue
        if e['f'] <= d and (best is None or e['f'] >= best):
            best, val = e['f'], e.get(key)
    return val


def rate_on(rates, d):
    v = latest_on(rates, d, 'r')
    return Fr(str(v)) if v is not None else Fr(0)


def basis_on(g, d):
    return 'mapa' if latest_on((g or {}).get('bsl'), d, 'b') == 'mapa' else 'att'


class Book:
    def __init__(self, recs, hpd=8, today='2026-12-13'):
        self.hpd = Fr(hpd)
        self.today = today
        self.live = {}
        for r in recs:
            if not r.get('x'):
                self.live[r['id']] = r
        self.labs = {i: r for i, r in self.live.items() if r['t'] == 'lab'}
        self.gangs = {i: r for i, r in self.live.items() if r['t'] == 'gang'}
        self.parties = {i: r for i, r in self.live.items() if r['t'] == 'party'}
        self.atts = [r for r in self.live.values() if r['t'] == 'att']
        self.tx = [r for r in self.live.values() if r['t'] in MONEY_T]
        self.labmoney = [r for r in self.tx if r['t'] in ('upad', 'settle', 'mapa')]
        self.att_i = {a['id']: self._att(a) for a in self.atts}
        self.mapa_i = {}
        for m in self.labmoney:
            if m['t'] == 'mapa':
                g = self.crew_gang(m)
                self.mapa_i[m['id']] = {'a': P(m['a']), 'g': g['id'] if g else '', 'counted': bool(g) and basis_on(g, m['d']) == 'mapa'}

    # ---------------- labour ----------------
    def crew_gang(self, r):
        if r.get('g'):
            return self.gangs.get(r['g'])
        lab = self.labs.get(r.get('l') or '')
        return self.gangs.get(lab.get('g')) if lab and lab.get('g') else None

    def _att(self, a):
        h = Fr(0)
        e = Fr(0)
        if a.get('g') and a.get('c'):
            g = self.gangs.get(a['g']) or {}
            ks = list((a.get('c') or {}).keys())
            for k in (a.get('oh') or {}):
                if k not in ks:
                    ks.append(k)
            for k in ks:
                hh = Fr(str((a.get('c') or {}).get(k, 0) or 0)) + Fr(str((a.get('oh') or {}).get(k, 0) or 0)) / self.hpd
                sk = next((x for x in g.get('sk') or [] if x.get('k') == k), None)
                h += hh
                e += hh * (rate_on(sk.get('rates'), a['d']) if sk else 0)
        else:
            h = Fr(str(a.get('v') or 0)) + Fr(str(a.get('oh') or 0)) / self.hpd
            e = h * rate_on((self.labs.get(a.get('l')) or {}).get('rates'), a['d'])
        g = self.crew_gang(a)
        return {'h': h, 'e': rnd_half_up(e * 100), 'g': g['id'] if g else '', 'counted': (not g) or basis_on(g, a['d']) == 'att'}

    def members(self, gid):
        return {l['id'] for l in self.labs.values() if l.get('g') == gid}

    def gang_stats(self, gid, ym=None, frm=None, day=None):
        mem = self.members(gid)
        o = {'days': Fr(0), 'earned': 0, 'byAtt': 0, 'byMapa': 0, 'upad': 0, 'settle': 0, 'lastSettle': ''}
        recs = [r for r in self.atts + self.labmoney if r.get('g') == gid or (r.get('l') and r['l'] in mem)]
        for r in recs:
            if r['t'] == 'settle' and r['d'] > o['lastSettle']:
                o['lastSettle'] = r['d']
        for r in recs:
            if frm and not r['d'] >= frm:
                continue
            if ym and not r['d'].startswith(ym):
                continue
            if day and r['d'] != day:
                continue
            if r['t'] == 'att':
                i = self.att_i[r['id']]
                o['days'] += i['h']
                o['byAtt'] += i['e']
                if i['counted']:
                    o['earned'] += i['e']
            elif r['t'] == 'mapa':
                o['byMapa'] += P(r['a'])
                if self.mapa_i[r['id']]['counted']:
                    o['earned'] += P(r['a'])
            elif r['t'] == 'upad':
                o['upad'] += P(r['a'])
            elif r['t'] == 'settle':
                o['settle'] += P(r['a'])
        o['paid'] = o['upad'] + o['settle']
        o['baki'] = o['earned'] - o['paid']
        return o

    def lab_stats(self, lid, ym=None, sid=None, upto=None):
        o = {'days': Fr(0), 'earned': 0, 'upad': 0, 'settle': 0}
        for r in self.atts + self.labmoney:
            if r.get('l') != lid:
                continue
            if ym and not r['d'].startswith(ym):
                continue
            if sid and r.get('s') != sid:
                continue
            if upto and r['d'] > upto:
                continue
            if r['t'] == 'att':
                i = self.att_i[r['id']]
                o['days'] += i['h']
                if i['counted']:
                    o['earned'] += i['e']
            elif r['t'] == 'upad':
                o['upad'] += P(r['a'])
            elif r['t'] == 'settle':
                o['settle'] += P(r['a'])
        o['paid'] = o['upad'] + o['settle']
        o['baki'] = o['earned'] - o['paid']
        return o

    def gang_day(self, gid, d):
        mem = self.members(gid)
        h, e, marked = Fr(0), 0, False
        for a in self.atts:
            if a['d'] != d or not (a.get('g') == gid or (a.get('l') and a['l'] in mem)):
                continue
            i = self.att_i[a['id']]
            h += i['h']
            e += i['e']
            marked = True
        return {'h': h, 'e': e, 'ec': 0 if basis_on(self.gangs.get(gid), d) == 'mapa' else e, 'marked': marked}

    def site_day(self, sid, d):
        h, e = Fr(0), 0
        for a in self.atts:
            if a['d'] == d and a.get('s') == sid:
                i = self.att_i[a['id']]
                h += i['h']
                if i['counted']:
                    e += i['e']
        return {'h': h, 'e': e}

    def site_labour(self, sid=None, ym=None):
        o = {'earned': 0, 'paid': 0, 'days': Fr(0)}
        for r in self.atts + self.labmoney:
            if sid and r.get('s') != sid:
                continue
            if ym and not r['d'].startswith(ym):
                continue
            if r['t'] == 'att':
                i = self.att_i[r['id']]
                o['days'] += i['h']
                if i['counted']:
                    o['earned'] += i['e']
            elif r['t'] == 'mapa':
                if self.mapa_i[r['id']]['counted']:
                    o['earned'] += P(r['a'])
            else:
                o['paid'] += P(r['a'])
        return o

    def labour_baki_total(self, sid=None):
        """Report total બાકી: Σ gang accounts + Σ labourers in no gang"""
        t = 0
        for g in self.gangs.values():
            if not sid or g.get('s') == sid:
                t += self.gang_stats(g['id'])['baki']
        for l in self.labs.values():
            if l.get('g') and l['g'] in self.gangs:
                continue
            t += self.lab_stats(l['id'], sid=sid)['baki']
        return t

    # ---------------- money ----------------
    def summary(self, sid=None, ym=None):
        o = {'inc': 0, 'out': 0, 'bill': 0, 'labE': 0, 'labP': 0, 'upad': 0}
        for r in self.tx:
            if sid and r.get('s') != sid:
                continue
            if ym and not r['d'].startswith(ym):
                continue
            t, a = r['t'], P(r['a'])
            if t == 'inc':
                o['inc'] += a
            elif t in ('exp', 'pay'):
                o['out'] += a
            elif t in ('upad', 'settle'):
                o['out'] += a
                o['labP'] += a
                if t == 'upad':
                    o['upad'] += a
            elif t == 'bill':
                o['bill'] += a
            elif t == 'mapa':
                if self.mapa_i[r['id']]['counted']:
                    o['labE'] += a
        for a in self.atts:
            if sid and a.get('s') != sid:
                continue
            if ym and not a['d'].startswith(ym):
                continue
            i = self.att_i[a['id']]
            if i['counted']:
                o['labE'] += i['e']
        return o

    def moves(self, pid, mode=None):
        out = []
        for r in self.tx:
            if r['t'] not in CASH:
                continue
            a = P(r['a'])
            if r['t'] == 'xfer':
                if r.get('p') == pid and (not mode or (r.get('m') or 'cash') == mode):
                    out.append((r, -a, r.get('m') or 'cash'))
                if r.get('p2') == pid and (not mode or (r.get('m2') or 'cash') == mode):
                    out.append((r, a, r.get('m2') or 'cash'))
            elif r.get('p') == pid and TYPES_SIGN[r['t']] and (not mode or (r.get('m') or 'cash') == mode):
                out.append((r, TYPES_SIGN[r['t']] * a, r.get('m') or 'cash'))
        return out

    def pools(self):
        m = {}
        for r in self.tx:
            if r['t'] not in CASH:
                continue
            a = P(r['a'])
            if r['t'] == 'xfer':
                k1 = (r.get('p') or '?') + '|' + (r.get('m') or 'cash')
                k2 = (r.get('p2') or '?') + '|' + (r.get('m2') or 'cash')
                m[k1] = m.get(k1, 0) - a
                m[k2] = m.get(k2, 0) + a
            else:
                k = (r.get('p') or '?') + '|' + (r.get('m') or 'cash')
                m[k] = m.get(k, 0) + TYPES_SIGN[r['t']] * a
        return m

    def cash_book(self, pid, mode, ym):
        """opening (everything of this pool+mode before the month), the month's rows by date, the closing"""
        op = 0
        days = {}
        for r, v, m in self.moves(pid, mode):
            if not v:
                continue
            if r['d'] < ym + '-01':
                op += v
            elif r['d'].startswith(ym):
                days.setdefault(r['d'], []).append((r['id'], v))
        run = op
        eod = {}
        for d in sorted(days):
            run += sum(v for _, v in days[d])
            eod[d] = run
        return {'open': op, 'days': days, 'eod': eod, 'close': run, 'n': sum(len(x) for x in days.values())}

    def stmt(self, pid, frm=''):
        op = {'cash': 0, 'bank': 0, 'upi': 0}
        mv = self.moves(pid)
        if frm:
            for r, v, m in mv:
                if r['d'] < frm:
                    op[m] += v
        bal = dict(op)
        got = spent = 0
        for r, v, m in mv:
            if frm and r['d'] < frm:
                continue
            bal[m] += v
            if v > 0:
                got += v
            else:
                spent -= v
        counts = sorted([r for r in self.tx if r['t'] == 'cnt' and r.get('p') == pid and (not frm or r['d'] >= frm)], key=lambda r: r['d'])
        last = counts[-1] if counts else None

        def cash_upto(d):
            c = 0
            for r, v, m in mv:
                if m == 'cash' and r['d'] <= d:
                    c += v
            return c
        unacked = sorted([r for r in self.tx if r['t'] == 'xfer' and r.get('p2') == pid and P(r['a']) > 0 and not r.get('ak')], key=lambda r: r['d'])
        return {'open': op, 'bal': bal, 'got': got, 'spent': spent, 'total': sum(bal.values()), 'last': last,
                'lastCalc': cash_upto(last['d']) if last else 0, 'lastDiff': (P(last['a']) - cash_upto(last['d'])) if last else 0,
                'unacked': unacked, 'moves': mv}

    def party(self, pid):
        o = {k: 0 for k in ('bill', 'pay', 'exp', 'inc', 'lin', 'lrep', 'lout', 'lrec', 'dep', 'depr')}
        o['n'] = 0
        for r in self.tx:
            if r.get('pt') != pid:
                continue
            if r['t'] in o:
                o[r['t']] += P(r['a'])
                o['n'] += 1
        o['depDue'] = o['dep'] - o['depr']
        o['owe'] = o['bill'] - o['pay']
        o['weOwe'] = o['lin'] - o['lrep']
        o['theyOwe'] = o['lout'] - o['lrec']
        return o

    def party_text(self, pid):
        p = self.parties[pid]
        b = self.party(pid)
        if p['k'] == 'lender':
            net = b['weOwe'] - b['theyOwe']
            if net > 0:
                return 'આપવાના ' + fmt(net)
            if net < 0:
                return 'લેવાના ' + fmt(-net)
            return 'ચોખ્ખું'
        if p['k'] == 'client':
            return 'મળ્યા ' + fmt(b['inc']) + (' · ડિપોઝિટ બાકી ' + fmt(b['depDue']) if b['depDue'] else '')
        if b['depDue'] and not b['owe']:
            return 'ડિપોઝિટ પાછી લેવાની ' + fmt(b['depDue'])
        if b['owe'] > 0:
            return 'આપવાના બાકી ' + fmt(b['owe'])
        if b['owe'] < 0:
            return 'વધારે ચૂકવ્યા ' + fmt(-b['owe'])
        return 'ચોખ્ખું · કુલ ' + fmt(b['exp'] + b['bill'])

    def party_dues(self):
        return sum(max(0, self.party(p)['owe']) for p, r in self.parties.items() if r['k'] in ('vendor', 'mukadam'))

    def loans(self):
        we = they = 0
        for p in self.parties:
            b = self.party(p)
            we += max(0, b['weOwe'])
            they += max(0, b['theyOwe'])
        return {'weOwe': we, 'theyOwe': they}

    def deposits(self):
        o = {'given': 0, 'back': 0, 'byKind': {}}
        for r in self.tx:
            if r['t'] not in ('dep', 'depr'):
                continue
            k = r.get('c') or 'oth'
            a = P(r['a'])
            if r['t'] == 'dep':
                o['given'] += a
                o['byKind'][k] = o['byKind'].get(k, 0) + a
            else:
                o['back'] += a
                o['byKind'][k] = o['byKind'].get(k, 0) - a
        o['due'] = o['given'] - o['back']
        return o

    def client(self, pid=None, fy=None):
        o = {'gross': 0, 'net': 0, 'n': 0, 'ded': {k: 0 for k in DED}, 'retBack': 0}
        for r in self.tx:
            if r['t'] != 'inc' or (pid and r.get('pt') != pid) or (fy and fy_of(r['d']) != fy):
                continue
            o['n'] += 1
            o['net'] += P(r['a'])
            o['gross'] += P(r['gs']) if r.get('gs') else (0 if r.get('rel') else P(r['a']))
            for k in DED:
                o['ded'][k] += P((r.get('dd') or {}).get(k, 0))
            if r.get('rel'):
                o['retBack'] += P(r['a'])
        o['retDue'] = o['ded']['ret'] - o['retBack']
        return o

    # ---------------- ખર્ચ tab ----------------
    KTABS = [('', None), ('exp', ['exp']), ('mat', ['bill']), ('lab', ['upad', 'settle', 'mapa']), ('pay', ['pay']), ('inc', ['inc']),
             ('loan', ['lin', 'lrep', 'lout', 'lrec']), ('dep', ['dep', 'depr']), ('oth', ['xfer', 'open', 'cnt'])]

    def kharch_sub(self, kt, r):
        if kt == 'exp':
            return r.get('c') or 'oth'
        if kt == 'mat':
            return r.get('it') or ('_mach' if r.get('c') == 'mach' else '_')  # since 1.6.6 a machine's hours have a tab of their own
        if kt == 'lab':
            g = self.crew_gang(r)
            return g['id'] if g else '_l'
        if kt in ('pay', 'inc', 'loan'):
            return r.get('pt') or '_'
        if kt == 'dep':
            return r.get('c') or 'oth'
        if kt == 'oth':
            return r['t']
        return ''

    def kharch(self, frm, to, kt='', kc='', sid=None):
        # (1.5) loans are no site's: a site's ખર્ચ tab neither lists them (also those noted on a site before 1.5) nor
        # has a ઉછીના tab
        loan = ('lin', 'lrep', 'lout', 'lrec')
        rows = [r for r in self.tx if frm <= r['d'] <= to and (not sid or (r.get('s') == sid and r['t'] not in loan))]
        counts = {k: (len(rows) if ts is None else sum(1 for r in rows if r['t'] in ts)) for k, ts in self.KTABS if not (sid and k == 'loan')}
        ts = dict(self.KTABS)[kt]
        in_tab = rows if ts is None else [r for r in rows if r['t'] in ts]
        subs = {}
        if kt:
            for r in in_tab:
                k = self.kharch_sub(kt, r)
                subs[k] = subs.get(k, 0) + 1
        sel = [r for r in in_tab if not kc or self.kharch_sub(kt, r) == kc]
        o = {'inc': 0, 'out': 0, 'lIn': 0, 'lOut': 0, 'dOut': 0, 'dIn': 0}
        for r in sel:
            t, a = r['t'], P(r['a'])
            if t == 'inc':
                o['inc'] += a
            elif t in ('lin', 'lrec'):
                o['lIn'] += a
            elif t in ('lrep', 'lout'):
                o['lOut'] += a
            elif t == 'dep':
                o['dOut'] += a
            elif t == 'depr':
                o['dIn'] += a
            elif TYPES_SIGN[t] < 0:
                o['out'] += a
        o['counts'] = counts
        o['subs'] = subs
        o['ids'] = sorted(r['id'] for r in sel)
        o['n'] = len(sel)
        return o

    # ---------------- માલ રજિસ્ટર ----------------
    def mat_register(self, ym):
        items = {}
        for r in self.tx:
            if r['t'] != 'bill' or not r['d'].startswith(ym):
                continue
            if not (r.get('it') or r.get('q') or r.get('q2') or r.get('veh') or r.get('ch') or r.get('wn') or r.get('br')):
                continue
            k = r.get('it') or ('c:' + (r.get('c') or ''))
            it = items.setdefault(k, {'n': 0, 'q': {}, 'q2': {}})
            it['n'] += 1
            if (r.get('q') or 0) > 0:
                it['q'][r.get('qu') or ''] = it['q'].get(r.get('qu') or '', Fr(0)) + Fr(str(r['q']))
            if (r.get('q2') or 0) > 0:
                it['q2'][r.get('qu2') or ''] = it['q2'].get(r.get('qu2') or '', Fr(0)) + Fr(str(r['q2']))
        return items
