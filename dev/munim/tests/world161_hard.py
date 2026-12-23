# world161_hard.py : the book of three sites for t161_ans1.py (made by the audit of 1.6.0: contractors who are parties too, men paid
# themselves, a stopped gang, a man who left, retention given back, two financial years, entries dated ahead). make() -> records.
import datetime, random
F0 = '2000-01-01'
def days(a, b):
    d = datetime.date.fromisoformat(a); e = datetime.date.fromisoformat(b)
    while d <= e:
        yield d.isoformat(), d.weekday()  # 6 = Sunday
        d += datetime.timedelta(days=1)
def make():
    rnd = random.Random(160)
    R = []; u = [1797000000000]; n = [0]
    def put(r, by='owner'):
        u[0] += 977; n[0] += 1
        r = dict(r); r.setdefault('u', u[0]); r.setdefault('by', by); r.setdefault('w', by)
        if 'id' not in r: r['id'] = ('uSUP-t' if by == 'uSUP' else 'h') + 'x%04d' % n[0]
        R.append(r); return r
    put({'id': 'settings', 't': 'set', 'div': 2.5, 'hpd': 8, 'cats': [{'id': 'vyaj', 'l': 'વ્યાજ'}, {'id': 'tndr', 'l': 'ટેન્ડર / ફી'}], 'wk': []})
    # ---- sites: A (days closed up to 30 Nov), B, C (closed site)
    put({'id': 'hsA', 't': 'site', 'n': 'HARD Unjha 66kV', 'code': 'UNJ', 'col': 0, 'cl': '', 'st': 'active', 'lk': '2026-11-30'})
    put({'id': 'hsB', 't': 'site', 'n': 'HARD Patan 132kV', 'code': 'PTN', 'col': 1, 'cl': '', 'st': 'active', 'lk': ''})
    put({'id': 'hsC', 't': 'site', 'n': 'HARD Kadi 66kV', 'code': 'KDI', 'col': 2, 'cl': '', 'st': 'closed', 'lk': '2026-09-30'})
    # ---- pools: the owner's own two (no opening balance: his capital), a supervisor's
    put({'id': 'hpO', 't': 'payer', 'n': 'Darvin', 'o': 1}); put({'id': 'hpF', 't': 'payer', 'n': 'HARD Firm', 'o': 2}); put({'id': 'hpS', 't': 'payer', 'n': 'HARD Suresh', 'o': 3, 'sv': 'uSUP'})
    # ---- parties
    for i, nm, k in [('hC', 'HARD GETCO Mehsana', 'client'), ('hV1', 'HARD Ambika Sand', 'vendor'), ('hV2', 'HARD Shiv Steel', 'vendor'), ('hV3', 'HARD Patel Hardware', 'vendor'), ('hV4', 'HARD Jay Cement', 'vendor'), ('hV5', 'HARD Jay Ambe JCB', 'vendor'), ('hV6', 'HARD HP Pump', 'vendor'),
                     ('hM1', 'HARD Bhikhabhai Centering', 'mukadam'), ('hM2', 'HARD Kalubhai Khodkam', 'mukadam'), ('hL1', 'HARD Kantibhai', 'lender'), ('hL2', 'HARD Rameshbhai Shah', 'lender')]:
        put({'id': i, 't': 'party', 'n': nm, 'k': k, 'ph': '9825000001' if i == 'hV1' else ''})
    # ---- gangs
    put({'id': 'hgS', 't': 'gang', 'n': 'HARD સેન્ટિંગ — ભીખાભાઈ', 'wk': 'sent', 's': 'hsA', 'md': 'names', 'pm': 'gang', 'pt': 'hM1', 'act': True, 'bsl': [{'f': F0, 'b': 'att'}]})
    put({'id': 'hgK', 't': 'gang', 'n': 'HARD ખોદકામ — કાળુભાઈ', 'wk': 'khod', 's': 'hsA', 'md': 'count', 'pm': 'gang', 'pt': 'hM2', 'act': False, 'bsl': [{'f': F0, 'b': 'att'}], 'sk': [{'k': 'maj', 'l': 'મજૂર', 'rates': [{'f': F0, 'r': 500}]}, {'k': 'bai', 'l': 'બાઈ', 'rates': [{'f': F0, 'r': 450}]}]})
    put({'id': 'hgC', 't': 'gang', 'n': 'HARD કડિયા — ગોવિંદ', 'wk': 'chan', 's': 'hsA', 'md': 'names', 'pm': 'member', 'act': True, 'bsl': [{'f': F0, 'b': 'att'}]})
    put({'id': 'hgR', 't': 'gang', 'n': 'HARD સળિયા — રમેશ', 'wk': 'sal', 's': 'hsA', 'md': 'names', 'pm': 'gang', 'act': True, 'bsl': [{'f': F0, 'b': 'att'}, {'f': '2026-12-01', 'b': 'mapa'}]})
    put({'id': 'hgP', 't': 'gang', 'n': 'HARD પ્લાસ્ટર — વિનોદ', 'wk': 'plas', 's': 'hsA', 'md': 'count', 'pm': 'gang', 'act': True, 'bsl': [{'f': F0, 'b': 'att'}], 'sk': [{'k': 'kar', 'l': 'કારીગર', 'rates': [{'f': F0, 'r': 800}, {'f': '2026-12-01', 'r': 850}]}, {'k': 'maj', 'l': 'મજૂર', 'rates': [{'f': F0, 'r': 520}]}]})
    put({'id': 'hgB', 't': 'gang', 'n': 'HARD ભરાઈ — મનુભાઈ', 'wk': 'bhar', 's': 'hsB', 'md': 'count', 'pm': 'gang', 'act': True, 'bsl': [{'f': F0, 'b': 'att'}], 'sk': [{'k': 'kar', 'l': 'કારીગર', 'rates': [{'f': F0, 'r': 750}]}, {'k': 'maj', 'l': 'મજૂર', 'rates': [{'f': F0, 'r': 500}]}]})
    put({'id': 'hgZ', 't': 'gang', 'n': 'HARD ચણતર — નાથાભાઈ', 'wk': 'chan', 's': 'hsC', 'md': 'count', 'pm': 'gang', 'act': True, 'bsl': [{'f': F0, 'b': 'att'}], 'sk': [{'k': 'kar', 'l': 'કારીગર', 'rates': [{'f': F0, 'r': 700}]}, {'k': 'maj', 'l': 'મજૂર', 'rates': [{'f': F0, 'r': 480}]}]})
    # ---- labourers
    def lab(i, nm, s, r, g='', act=True, rates=None):
        o = {'id': i, 't': 'lab', 'n': nm, 'k': 'L', 's': s, 'act': act, 'ph': '', 'rates': rates or [{'f': F0, 'r': r}]}
        if g: o['g'] = g
        put(o)
    lab('hlV', 'HARD Vijay', 'hsA', 550, 'hgS'); lab('hlK', 'HARD Kanti', 'hsA', 550, 'hgS'); lab('hlBh', 'HARD Bharat (કારીગર)', 'hsA', 750, 'hgS')
    lab('hlG', 'HARD Govind (કડિયો)', 'hsA', 700, 'hgC'); lab('hlH', 'HARD Hira', 'hsA', 600, 'hgC'); lab('hlRm', 'HARD Ramila', 'hsA', 480, 'hgC')
    lab('hlM', 'HARD Mahesh', 'hsA', 560, 'hgC')    # moved: worked with ભીખાભાઈ till 30 Nov, with ગોવિંદ since; his `g` is the gang of today
    lab('hlD', 'HARD Dinesh', 'hsA', 650, 'hgR'); lab('hlAr', 'HARD Arjun', 'hsA', 600, 'hgR')
    lab('hlW', 'HARD Lakhabhai (ચોકીદાર)', 'hsA', 0, '', True, [{'f': F0, 'r': 433.33}, {'f': '2026-12-01', 'r': 450}])
    lab('hlX', 'HARD Jivan', 'hsA', 520, '', False)  # left on 10 Nov, his balance still stands
    lab('hlP', 'HARD Popat', 'hsB', 500)
    # ---- attendance
    def att_l(l, s, d, v, oh=0, x=False):
        o = {'id': l + '_' + d, 't': 'att', 's': s, 'd': d, 'l': l, 'v': v}
        if oh: o['oh'] = oh
        if x: o['x'] = True
        put(o, 'uSUP')
    def att_g(g, s, d, c, oh=None):
        o = {'id': g + '_' + d, 't': 'att', 's': s, 'd': d, 'g': g, 'c': c}
        if oh: o['oh'] = oh
        put(o, 'uSUP')
    for d, wd in days('2026-10-01', '2026-12-19'):
        sun = wd == 6
        if not sun:
            for l in ['hlV', 'hlK', 'hlBh']:
                v = rnd.choice([1, 1, 1, 1, 0.5, 0, 1.5])
                att_l(l, 'hsA', d, v, rnd.choice([0, 0, 0, 2, 3]) if v >= 1 else 0)
            if d <= '2026-11-30': att_l('hlM', 'hsA', d, rnd.choice([1, 1, 0.5]))      # with ભીખાભાઈ then
            else: att_l('hlM', 'hsA', d, 1, rnd.choice([0, 2.5]))                         # with ગોવિંદ now
            for l in ['hlG', 'hlH', 'hlRm']: att_l(l, 'hsA', d, rnd.choice([1, 1, 1, 0.5, 0]))
            for l in ['hlD', 'hlAr']: att_l(l, 'hsA', d, rnd.choice([1, 1, 1.5, 0.5]), rnd.choice([0, 0, 4]))
            if d <= '2026-11-20': att_g('hgK', 'hsA', d, {'maj': rnd.randint(8, 14), 'bai': rnd.randint(2, 6)})
            if d >= '2026-11-10': att_g('hgP', 'hsA', d, {'kar': rnd.randint(2, 4), 'maj': rnd.randint(3, 6)}, {'maj': rnd.choice([0, 0, 6, 12])} if rnd.random() < 0.4 else None)
            att_g('hgB', 'hsB', d, {'kar': rnd.randint(2, 3), 'maj': rnd.randint(6, 10)})
            att_l('hlP', 'hsB', d, rnd.choice([1, 1, 0.5]))
            if d <= '2026-11-10': att_l('hlX', 'hsA', d, 1)
        # the watchman is there every day; three days of December he stood at Patan (another site than his own)
        att_l('hlW', 'hsB' if d in ('2026-12-07', '2026-12-08', '2026-12-09') else 'hsA', d, 1, 4 if sun else 0)
    for d, wd in days('2026-08-03', '2026-09-26'):
        if wd != 6: att_g('hgZ', 'hsC', d, {'kar': 3, 'maj': 5})
    att_l('hlV', 'hsA', '2026-12-20', 1)                 # tomorrow's date, written by mistake
    att_l('hlK', 'hsA', '2026-09-30', 2, 0, True)        # a deleted attendance
    # ---- money
    def tx(t, d, a, s, **k):
        o = {'t': t, 'd': d, 'a': a, 's': s, 'n': k.pop('n', ''), 'p': k.pop('p', 'hpO'), 'm': k.pop('m', 'cash'), 'c': k.pop('c', ''), 'pt': k.pop('pt', ''), 'l': k.pop('l', '')}
        by = k.pop('by', 'owner')
        if t in ('bill', 'mapa'): o['p'] = ''; o['m'] = ''
        o.update(k); return put(o, by)
    # client: RA bills with their cuts (paise), an RA of the financial year before, retention given back, scrap sold
    tx('inc', '2026-02-20', 455000, 'hsC', m='bank', p='hpF', pt='hC', ra='RA-1', gs=500000, dd={'tds': 10000, 'gst': 10000, 'ret': 25000}, n='Kadi RA-1')
    tx('inc', '2026-10-20', 1134166.67, 'hsA', m='bank', p='hpF', pt='hC', ra='RA-1', gs=1250000, dd={'tds': 25000, 'gst': 25000, 'ret': 62500, 'roy': 3333.33})
    tx('inc', '2026-11-25', 728000, 'hsB', m='bank', p='hpF', pt='hC', ra='RA-1', gs=800000, dd={'tds': 16000, 'gst': 16000, 'ret': 40000})
    tx('inc', '2026-12-12', 30000, 'hsA', m='bank', p='hpF', pt='hC', rel=True, n='Retention પાછું')
    tx('inc', '2026-12-05', 5400, 'hsA', m='cash', n='ભંગાર વેચ્યો')
    # deposits: EMD at Patan (still there), SD at Unjha, an EMD that came back
    tx('dep', '2026-09-25', 150000, 'hsB', m='bank', p='hpF', pt='hC', c='emd', n='ટેન્ડર EMD')
    tx('dep', '2026-10-05', 300000, 'hsA', m='bank', p='hpF', pt='hC', c='sd', n='Security Deposit')
    tx('dep', '2026-08-01', 50000, 'hsC', m='bank', p='hpF', pt='hC', c='emd'); tx('depr', '2026-10-15', 50000, 'hsC', m='bank', p='hpF', pt='hC', c='emd')
    # loans: no site; one noted on a site before 1.5; one man both lent to us and borrowed from us; interest as a site's expense
    tx('lin', '2026-10-02', 500000, '', m='bank', p='hpF', pt='hL1', n='કામ માટે')
    tx('lrep', '2026-12-01', 100000, '', m='bank', p='hpF', pt='hL1')
    tx('lin', '2026-09-10', 200000, 'hsA', m='bank', p='hpF', pt='hL2', n='જૂની રીતે site પર નોંધેલા')
    tx('lout', '2026-11-05', 50000, '', m='cash', p='hpO', pt='hL2', n='એને ઉછીના આપ્યા')
    tx('exp', '2026-11-15', 7500, 'hsA', m='bank', p='hpF', c='int', pt='hL1', n='નવેમ્બર વ્યાજ')
    tx('exp', '2026-12-15', 7500, 'hsA', m='bank', p='hpF', c='int', pt='hL1', n='ડિસેમ્બર વ્યાજ')
    tx('exp', '2026-10-15', 3000, 'hsA', m='cash', c='vyaj', n='કાંતિભાઈ વ્યાજ (જૂના ખાતે)')
    # transfers: bank -> cash, bank -> UPI, owner -> supervisor (one not yet acknowledged, older than two days)
    tx('xfer', '2026-10-01', 100000, '', p='hpF', m='bank', p2='hpO', m2='cash', n='Bank માંથી રોકડ')
    tx('xfer', '2026-11-02', 100000, '', p='hpF', m='bank', p2='hpO', m2='cash')
    tx('xfer', '2026-12-02', 50000, '', p='hpF', m='bank', p2='hpO', m2='cash')
    tx('xfer', '2026-10-03', 20000, '', p='hpF', m='bank', p2='hpO', m2='upi')
    tx('xfer', '2026-10-05', 25000, '', p='hpO', m='cash', p2='hpS', m2='cash', ak=1797000100000)
    tx('xfer', '2026-11-06', 25000, '', p='hpO', m='cash', p2='hpS', m2='cash', ak=1797000200000)
    tx('xfer', '2026-12-10', 15000, '', p='hpO', m='cash', p2='hpS', m2='cash')
    # suppliers. Sand: six trips without amount at Unjha, four of them in the supplier's bill (30 brass billed, 28 noted), two waiting; one without pass
    trips = []
    for i, (d, roy) in enumerate([('2026-11-03', 'R-55101'), ('2026-11-07', 'R-55140'), ('2026-11-12', 'R-55177'), ('2026-11-18', 'R-55203'), ('2026-12-09', ''), ('2026-12-16', 'R-55390')]):
        o = tx('bill', d, 0, 'hsA', c='mat', pt='hV1', it='snd', q=1, qu='ટ્રીપ', q2=7, qu2='brass', veh='GJ02AB10%02d' % i, ch='30%d' % i, ok=1)
        if roy: o['roy'] = roy
        trips.append(o['id'])
    tx('bill', '2026-11-30', 48000.5, 'hsA', c='mat', pt='hV1', bn='AS/114', cov=trips[:4], bq=[{'it': 'snd', 'qu': 'brass', 'q': 30}], n='નવેમ્બરનું બિલ')
    tx('pay', '2026-12-08', 40000, 'hsA', m='bank', p='hpF', pt='hV1')
    tx('bill', '2026-12-11', 0, 'hsB', c='mat', pt='hV1', it='kap', q=1, qu='ટ્રીપ', q2=6.5, qu2='brass', veh='GJ02AB2001', ch='411', roy='R-60001', ok=1)
    tx('bill', '2026-12-14', 0, 'hsB', c='mat', pt='hV1', it='kap', q=1, qu='ટ્રીપ', q2=6.5, qu2='brass', veh='GJ02AB2001', ch='419', roy='R-60040', ok=1)
    tx('bill', '2026-12-02', 9600, 'hsB', c='mat', pt='hV1', it='snd', q=1, qu='ટ્રીપ', q2=3, qu2='brass', veh='GJ02AB2002', ch='405', roy='R-59980', ok=1)
    # steel: one load weighed, one noted by bars only (no weight); cement: paid more than billed
    tx('bill', '2026-12-08', 168400, 'hsA', c='mat', pt='hV2', it='stl', q=260, qu='નંગ', q2=2940, qu2='kg', br={'8': 60, '10': 80, '12': 120}, wg=12640, wt=9700, wn=2940, veh='GJ02AX7730', ch='5521', ok=1)
    tx('bill', '2026-11-10', 110000, 'hsA', c='mat', pt='hV2', it='stl', q=100, qu='નંગ', br={'16': 100}, veh='GJ02AX7731', ch='5490', ok=1)
    tx('pay', '2026-12-18', 100000, 'hsA', m='bank', p='hpF', pt='hV2', n='advance')
    tx('bill', '2026-11-04', 38000, 'hsA', c='mat', pt='hV4', it='cem', q=100, qu='થેલી', q2=5, qu2='ton', veh='GJ02AT4411', ch='1187', ok=1)
    tx('bill', '2026-12-03', 57000, 'hsB', c='mat', pt='hV4', it='cem', q=150, qu='થેલી', q2=7.5, qu2='ton', veh='GJ02AT4411', ch='1240', ok=1)
    tx('pay', '2026-11-20', 38000, 'hsA', m='bank', p='hpF', pt='hV4'); tx('pay', '2026-12-06', 70000, 'hsB', m='bank', p='hpF', pt='hV4', n='advance સાથે')
    # a shop: a credit bill paid in full, and a cash purchase that names the shop (shown on its account, never owed)
    tx('bill', '2026-11-08', 12500, 'hsA', c='hw', pt='hV3', it='hw', q=1, qu='નંગ', n='ખીલી, તાર, binding wire')
    tx('pay', '2026-11-28', 12500, 'hsA', m='upi', p='hpO', pt='hV3')
    tx('exp', '2026-12-04', 2800, 'hsA', m='upi', p='hpO', c='hw', pt='hV3', n='રોકડી ખરીદી')
    # machine hours on credit, and for cash; diesel on credit and for cash
    for d in ['2026-11-11', '2026-11-19', '2026-12-10']: tx('bill', d, 9600, 'hsA', c='mach', pt='hV5', q=8, qu='કલાક', n='JCB')
    tx('pay', '2026-12-01', 19200, 'hsA', m='bank', p='hpF', pt='hV5')
    tx('exp', '2026-12-13', 12000, 'hsB', m='upi', p='hpO', c='mach', n='JCB 8 કલાક')
    tx('bill', '2026-12-05', 9200, 'hsA', c='dsl', pt='hV6', it='dsl', q=100, qu='ltr'); tx('exp', '2026-12-09', 4500.5, 'hsA', c='dsl', n='JCB માટે ડીઝલ')
    # the centering contractor also hires out plates: his own bill and payment as a party, beside his gang's account
    tx('bill', '2026-11-29', 50000, 'hsA', c='sent', pt='hM1', n='plate ભાડું નવેમ્બર'); tx('pay', '2026-12-07', 20000, 'hsA', pt='hM1', n='plate ભાડા પેટે')
    # labour money. ભીખાભાઈ (contractor): on the gang and on one member; ગોવિંદ's men each himself, one of them over-paid
    for d in ['2026-10-10', '2026-10-24', '2026-11-07', '2026-11-21', '2026-12-05', '2026-12-19']: tx('upad', d, 12000, 'hsA', g='hgS', n='ખર્ચી')
    tx('upad', '2026-12-12', 1500, 'hsA', l='hlV', n='Vijay ને દવા માટે')
    tx('settle', '2026-11-30', 60000, 'hsA', g='hgS', m='bank', p='hpF', n='નવેમ્બર હિસાબ')
    for d in ['2026-10-17', '2026-11-14', '2026-12-12']:
        tx('upad', d, 6000, 'hsA', l='hlG'); tx('upad', d, 5000, 'hsA', l='hlH'); tx('upad', d, 4000, 'hsA', l='hlRm')
    tx('settle', '2026-12-01', 60000, 'hsA', l='hlH', n='ભૂલથી વધારે')       # more than he earned
    tx('upad', '2026-12-13', 3000, 'hsA', l='hlM')
    tx('upad', '2026-10-31', 40000, 'hsA', g='hgK'); tx('settle', '2026-11-21', 120000, 'hsA', g='hgK', m='bank', p='hpF')   # the stopped gang: part is still due
    tx('upad', '2026-11-15', 20000, 'hsA', g='hgR'); tx('upad', '2026-12-13', 15000, 'hsA', g='hgR')
    tx('mapa', '2026-11-25', 30000, 'hsA', g='hgR', q=6.667, qu='MT', rt=4500, n='સરખામણી માટે')      # on a day paid by hajri: not counted
    tx('mapa', '2026-12-10', 23400, 'hsA', g='hgR', q=5.2, qu='MT', rt=4500); tx('mapa', '2026-12-17', 14998.5, 'hsA', g='hgR', q=3.333, qu='MT', rt=4500)
    tx('upad', '2026-12-06', 10000, 'hsA', g='hgP'); tx('upad', '2026-12-13', 10000, 'hsA', g='hgP')
    for d in ['2026-10-11', '2026-11-08', '2026-12-06']: tx('upad', d, 3000, 'hsA', l='hlW')
    tx('upad', '2026-10-20', 2000, 'hsA', l='hlX')
    for d in ['2026-10-18', '2026-11-01', '2026-11-15', '2026-11-29', '2026-12-13']: tx('upad', d, 15000, 'hsB', g='hgB', n='ખર્ચી')
    tx('upad', '2026-12-08', 500, 'hsB', l='hlW', n='Patan પર'); tx('upad', '2026-11-22', 2500, 'hsB', l='hlP')
    tx('upad', '2026-09-05', 30000, 'hsC', g='hgZ')
    # small daily expenses: the owner's tea for cash, the supervisor's from his own pool (paise among them)
    for d, wd in days('2026-10-01', '2026-12-19'):
        if wd == 6: continue
        tx('exp', d, 150, 'hsA', c='food', n='ચા-નાસ્તો')
        if rnd.random() < 0.5: tx('exp', d, rnd.choice([120, 180.5, 250, 99.75]), 'hsA', c='food', n='ચા', p='hpS', by='uSUP')
        if rnd.random() < 0.25: tx('exp', d, rnd.choice([300, 450, 1250.25]), 'hsB', c='oth', n=rnd.choice(['ઝેરોક્ષ', 'પાણીની બોટલ', 'રિક્ષા ભાડું']))
        if wd == 0: tx('exp', d, 2000, 'hsA', c='dsl', n='ડીઝલ', m='upi')
    tx('exp', '2026-12-18', 16500, 'hsA', c='oth', n='ટેસ્ટિંગ ફી', p='hpS', m='upi', by='uSUP')          # the supervisor's UPI goes below zero
    tx('cnt', '2026-12-12', 9000, 'hsA', p='hpS', m='cash', n='ગણતરી', by='uSUP')
    tx('exp', '2026-08-20', 25000, 'hsC', c='mach', m='bank', p='hpF', n='Kadi JCB'); tx('exp', '2026-12-10', 1800, 'hsC', c='oth', n='બંધ site નો ચોકીદાર')
    # deleted entries (they count nowhere)
    tx('exp', '2026-12-10', 99999, 'hsA', c='oth', n='ભૂલથી', x=True); tx('upad', '2026-12-11', 77777, 'hsA', g='hgS', x=True)
    tx('bill', '2026-12-12', 55555, 'hsA', c='mat', pt='hV4', it='cem', q=100, qu='થેલી', x=True); tx('pay', '2026-12-12', 44444, 'hsA', pt='hV1', x=True)
    # entries dated after today
    tx('exp', '2026-12-21', 8000, 'hsA', c='bhad', n='આવતા અઠવાડિયાનું ભાડું'); tx('pay', '2027-01-05', 25000, 'hsA', m='bank', p='hpF', pt='hV2', n='post-dated cheque')
    tx('bill', '2026-12-25', 11000, 'hsA', c='mat', pt='hV4', it='cem', q=30, qu='થેલી'); tx('upad', '2026-12-26', 5000, 'hsA', g='hgP')
    return R
