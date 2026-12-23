# t161_ans2.py <build folder> [screenshot folder] : audit 1.6.0 findings A3-10, A3-11 (the line of the check), A3-19 and the number on the helper's button
import sys, os, json, time, datetime
from playwright.sync_api import sync_playwright
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
sys.dont_write_bytecode = True
import stub

DIST = os.path.abspath(sys.argv[1])
SHOTS = sys.argv[2] if len(sys.argv) > 2 else None
IST = datetime.timezone(datetime.timedelta(hours=5, minutes=30))
OK = [0]
BAD = []


def chk(name, cond, got=''):
    if cond:
        OK[0] += 1
    else:
        BAD.append(name)
        print('FAIL', name, '|', str(got)[:400])


def when(d, hm='19:00'):
    return datetime.datetime.strptime(d + ' ' + hm, '%Y-%m-%d %H:%M').replace(tzinfo=IST)


def days(a, b):
    d, e = datetime.date.fromisoformat(a), datetime.date.fromisoformat(b)
    while d <= e:
        yield d.isoformat(), d.weekday()
        d += datetime.timedelta(days=1)


def book():
    """One site worked Monday to Saturday from 5 Oct to 19 Dec 2026 (a Saturday), in order in every way; and a second site."""
    F0 = '2000-01-01'
    R = []

    def put(**r):
        d = r.get('d')
        r.setdefault('u', int(when(d, '12:00').timestamp() * 1000) if d else 1759000000000)
        r['by'] = 'owner'
        r['id'] = r.get('id') or 'z%04d' % len(R)
        R.append(r)
    put(id='settings', t='set', div=2.5, hpd=8, cats=[], wk=[])
    put(id='sA', t='site', n='TEST Sankhari', code='SNK', col=0, cl='', st='active', lk='')
    put(id='sB', t='site', n='TEST Patan', code='PTN', col=1, cl='', st='active', lk='')
    put(id='pO', t='payer', n='TEST Owner', o=1)
    put(id='v1', t='party', n='TEST Eent', k='vendor', ph='')
    att, mp = [{'f': F0, 'b': 'att'}], [{'f': F0, 'b': 'mapa'}]
    sk = [{'k': 'maj', 'l': 'મજૂર', 'rates': [{'f': F0, 'r': 500}]}]
    put(id='gH', t='gang', n='TEST ભરાઈ — કાળુ', wk='bhar', s='sA', md='count', pm='gang', act=True, bsl=att, sk=sk)
    put(id='gM', t='gang', n='TEST સેન્ટિંગ — મનુ', wk='sent', s='sA', md='count', pm='gang', act=True, bsl=mp, sk=sk)
    put(id='gE', t='gang', n='TEST કડિયા — ગોવિંદ', wk='chan', s='sA', md='names', pm='member', act=True, bsl=att)
    put(id='gB', t='gang', n='TEST સળિયા — રામ', wk='sal', s='sB', md='count', pm='gang', act=True, bsl=att, sk=sk)
    for i, n in (('l1', 'TEST Hira'), ('l2', 'TEST Mahesh')):
        put(id=i, t='lab', n=n, k='L', s='sA', g='gE', act=True, ph='', rates=[{'f': F0, 'r': 600}])
    put(id='lW', t='lab', n='TEST Popat', k='L', s='sA', act=True, ph='', rates=[{'f': F0, 'r': 400}])
    for d, wd in days('2026-10-05', '2026-12-19'):
        put(id='lW_' + d, t='att', s='sA', d=d, l='lW', v=1)
        if wd == 6:
            continue
        for g, s in (('gH', 'sA'), ('gM', 'sA'), ('gB', 'sB')):
            put(id=g + '_' + d, t='att', s=s, d=d, g=g, c={'maj': 4})
        for l in ('l1', 'l2'):
            put(id=l + '_' + d, t='att', s='sA', d=d, l=l, v=1)
        put(t='exp', d=d, a=100 + int(d[8:]), s='sA', c='food', p='pO', m='cash', n='ચા')
    put(t='mapa', d='2026-10-31', a=60000, s='sA', g='gM')
    put(t='mapa', d='2026-11-28', a=60000, s='sA', g='gM')
    for d in ('2026-11-07', '2026-11-14', '2026-11-21'):
        put(t='upad', d=d, a=40000, s='sA', g='gM', p='pO', m='cash', n='')
    for d in ('2026-12-05', '2026-12-12'):
        put(t='upad', d=d, a=15000, s='sA', g='gM', p='pO', m='cash', n='')
    for d in ('2026-11-21', '2026-12-12'):
        put(t='upad', d=d, a=5000, s='sA', l='l2', p='pO', m='cash', n='')
    return R


BOOK = book()
SEED = json.load(open(os.path.join(HERE, 'seed.json'), encoding='utf-8'))

# the check on a copy of the book: `f` changes the copy; nothing is written
CHECK = """([D, site, f]) => {
  const keep = S.rec, s0 = UI.site;
  const m = new RecMap();
  for (const [k, r] of keep) if (!r.d || r.d <= D || r.t === 'mud') m.set(k, r);
  const now = Date.now();
  const put = (r) => m.set(r.id, Object.assign({ u: now, by: 'owner' }, r));
  const idle = (d, s) => { const o = m.get('mudmu'); put({ id: 'mudmu', t: 'mud', k: 'mu', d, v: Object.assign({}, o ? o.v : {}, { idle: { [d + '|' + s]: 'વરસાદ' } }) }); };
  try {
    if (f) (0, eval)('(' + f + ')')(m, put, idle);
    S.rec = m; UI.site = site; SMC.book = null; MuS.cntKey = '';
    return MU.check().map((x) => 'L' + x.lv + ' ' + x.t + ' | ' + x.sub);
  } finally { S.rec = keep; UI.site = s0; SMC.book = null; MuS.cntKey = ''; }
}"""


class Page:
    def __init__(self, p, seed, now, size=(390, 844)):
        self.sheet = seed if isinstance(seed, stub.Sheet) else stub.Sheet('mud', seed)
        self.b = stub.chrome(p)
        self.srv, self.U = stub.start(DIST, self.sheet)
        c = self.b.new_context(viewport={'width': size[0], 'height': size[1]}, timezone_id='Asia/Kolkata', locale='en-IN', has_touch=True, is_mobile=True, service_workers='block')
        pg = self.pg = c.new_page()
        self.ev = pg.evaluate
        self.errs = []
        pg.on('pageerror', lambda e: self.errs.append(str(e)[:300]))
        pg.add_init_script("localStorage.setItem('mj3', JSON.stringify({set:{wel:'off'}}))")
        self.clock(now)
        pg.goto(self.U + '/index.html')
        pg.wait_for_function("typeof S!=='undefined' && S.loaded")
        self.ev("typeof mjwEnd==='function'&&mjwEnd()")
        self.ev("sheetCloud()")
        pg.fill('#c-url', self.U + '/exec')
        pg.fill('#c-key', stub.OWNER_KEY)
        pg.tap('[data-act="cloud-connect"]')
        pg.wait_for_function("Sync.state==='ok' && S.rec.size>300", timeout=60000)
        pg.wait_for_timeout(300)
        self.ev("closeAllSheets()")

    def clock(self, now):
        stub.CLOCK[0] = int(now.timestamp() * 1000) - int(time.time() * 1000)
        self.pg.clock.set_system_time(now)

    def check(self, D='2026-12-19', site='sA', f=None):
        return self.ev(CHECK, [D, site, f])

    def shot(self, name):
        if SHOTS:
            os.makedirs(SHOTS, exist_ok=True)
            self.pg.wait_for_timeout(350)
            self.pg.screenshot(path=os.path.join(SHOTS, name + '.png'))


def has(L, s):
    return [x for x in L if s in x]


def one(p):
    P = Page(p, BOOK, when('2026-12-19'))
    ev, pg = P.ev, P.pg

    # ---- a book in order: no red line, and the measurement gang told quietly
    L = P.check()
    chk('10 a book in order has no red line', not has(L, 'L1 '), L)
    chk('10 gang on measurement: the quiet line', has(L, 'L3 TEST સેન્ટિંગ — મનુ: છેલ્લા માપ (28 Nov) પછી ₹30,000 આપ્યા, માપ બિલ બાકી'), L)
    L = P.check(f="(m, put) => put({ id: 'q', t: 'upad', d: '2026-11-25', a: 5000, s: 'sA', g: 'gM', p: 'pO', m: 'cash' })")
    chk('10 measurement gang over by more than it took since the bill: red', has(L, 'L1 TEST સેન્ટિંગ — મનુ: કમાણીથી ₹35,000 વધારે લીધા'), L)
    L = P.check(f="(m, put) => { for (const [k, r] of [...m]) if (r.t === 'mapa' || (r.g === 'gM' && r.t === 'upad' && r.d < '2026-12-01')) m.delete(k); }")
    chk('10 no measurement bill yet', has(L, 'L3 TEST સેન્ટિંગ — મનુ: ₹30,000 આપ્યા, પહેલું માપ બિલ બાકી'), L)

    # ---- a day without anybody's hajri
    gone = "for (const [k, r] of [...m]) if (r.t === 'att' && r.d === '%s') m.delete(k);"
    exp = "put({ id: 'qe', t: 'exp', d: '%s', a: 399, s: 'sA', c: 'off', p: 'pO', m: 'upi', n: 'recharge' });"
    L = P.check(f='(m, put) => { ' + gone % '2026-12-15' + ' }')
    chk('10 a working Tuesday with an expense and no hajri: red', has(L, 'L1 મંગળ 15 Dec: કોઈની હાજરી નથી'), L)
    L = P.check(site='', f='(m, put) => { ' + (gone % '2026-12-15').replace("r.d ===", "r.s === 'sA' && r.d ===") + ' }')
    chk('10 the same with all sites on: told with its site', has(L, 'કોઈની હાજરી નથી | TEST Sankhari'), L)
    L = P.check(f='(m, put) => { ' + gone % '2026-12-13' + exp % '2026-12-13' + ' }')
    chk('10 a phone bill on a Sunday: quiet', not has(L, 'હાજરી નથી'), L)
    L = P.check(f='(m, put, idle) => { ' + gone % '2026-12-15' + " idle('2026-12-15', 'sA'); }")
    chk('10 a day told as closed: quiet', not has(L, 'હાજરી નથી'), L)
    # Uttarayan, Thursday 14 Jan 2027: the book goes on till then, nobody came that day, a cost was noted
    on = "(m, put) => { for (let d = '2026-12-20'; d < '%s'; d = addDays(d, 1)) if (parseISO(d).getDay() && d !== '%s') { for (const g of ['gH', 'gM', 'gB']) put({ id: g + '_' + d, t: 'att', s: g === 'gB' ? 'sB' : 'sA', d, g, c: { maj: 4 } }); for (const l of ['l1', 'l2']) put({ id: l + '_' + d, t: 'att', s: 'sA', d, l, v: 1 }); } "
    P.clock(when('2027-01-15'))
    L = P.check(D='2027-01-15', f=on % ('2027-01-15', '2027-01-14') + exp % '2027-01-14' + ' }')
    chk('10 a listed festival (Uttarayan): quiet', not has(L, 'હાજરી નથી'), L)
    L = P.check(D='2027-01-15', f=on % ('2027-01-15', '2027-01-13') + exp % '2027-01-13' + ' }')
    chk('10 the day before it: red', has(L, 'L1 બુધ 13 Jan: કોઈની હાજરી નથી'), L)
    P.clock(when('2026-12-19'))
    L = P.check(f="(m, put) => { for (const [k, r] of [...m]) if (r.d === '2026-12-15') m.delete(k); put({ id: 'qu', t: 'upad', d: '2026-12-15', a: 2000, s: 'sA', g: 'gH', p: 'pO', m: 'cash' }); }")
    chk('10 only kharchi given that day: quiet', not has(L, 'કોઈની હાજરી નથી'), L)

    # ---- a gang missing on a day
    miss = "m.delete('gH_%s');"
    L = P.check(f='(m) => { ' + miss % '2026-12-15' + ' }')
    chk('10 a gang not noted on a working day: told', has(L, 'L2 મંગળ 15 Dec: TEST ભરાઈ — કાળુ ની હાજરી નથી'), L)
    L = P.check(f="(m, put) => put(Object.assign({}, m.get('gH_2026-12-15'), { c: { maj: 0 } }))")
    chk('10 noted with 0 heads: quiet', not has(L, 'હાજરી નથી'), L)
    L = P.check(f="(m, put) => { for (const l of ['l1', 'l2']) put(Object.assign({}, m.get(l + '_2026-12-15'), { v: 0 })); }")
    chk('10 every man marked absent: quiet', not has(L, 'હાજરી નથી'), L)
    L = P.check(f='(m, put, idle) => { ' + miss % '2026-12-15' + " idle('2026-12-15', 'sA'); }")
    chk('10 gang away on a day told as closed: quiet', not has(L, 'હાજરી નથી'), L)
    L = P.check(f='(m) => { ' + ''.join(miss % d for d in ('2026-12-08', '2026-12-10', '2026-12-12', '2026-12-15', '2026-12-17', '2026-12-19')) + ' }')
    chk('10 a gang that comes every other day: quiet', not has(L, 'હાજરી નથી'), L)

    # ---- the same entry twice
    two = "(m, put) => { for (const i of [1, 2]) put({ id: 'qb' + i, t: 'bill', d: '2026-12-18', a: 9000, s: 'sA', c: 'mat', pt: 'v1', it: 'brk', q: 2000, qu: 'નંગ'%s }); }"
    L = P.check(f=two % '')
    chk('10 two loads without challan: the middle level', has(L, 'L2 એકસરખી 2 entry: ₹9,000') and has(L, 'બે ગાડી હોય તો ઠીક છે') and not has(L, 'L1 '), L)
    L = P.check(f="(m, put) => { for (const i of [1, 2]) put({ id: 'qx' + i, t: 'exp', d: '2026-12-18', a: 2000, s: 'sA', c: 'dies', p: 'pO', m: 'cash' }); }")
    chk('10 an expense twice stays red', has(L, 'L1 એકસરખી 2 entry: ₹2,000'), L)

    # ---- an odd date
    odd = "(m, put) => put({ id: 'qd', t: 'exp', d: '%s', a: 5000, s: 'sA', c: 'oth', p: 'pO', m: 'cash'%s })"
    L = P.check(f=odd % ('2027-12-18', ''))
    chk('10 a year ahead', has(L, 'તારીખ જુઓ: 18 Dec 2027 | '), L)
    L = P.check(f=odd % ('2025-12-18', ''))
    chk('10 a year back', has(L, 'તારીખ જુઓ: 18 Dec 2025 | '), L)
    for nm, d, x in (('five days ahead', '2026-12-24', ''), ('earlier this financial year', '2026-05-02', ''), ('last year, noted long ago', '2025-12-18', ', u: 1766000000000')):
        L = P.check(f=odd % (d, x))
        chk('10 date in order: ' + nm, not has(L, 'તારીખ જુઓ'), L)
    P.clock(when('2027-04-06'))
    L = P.check(D='2027-04-06', f=odd % ('2027-03-29', ''))
    chk('10 last March noted in April: quiet', not has(L, 'તારીખ જુઓ'), L)
    P.clock(when('2026-12-19'))
    old = ev("Date.parse('2026-01-10').toString(36) + 'abcdef'")
    L = P.check(f=(odd % ('2026-01-08', '')).replace("'qd'", "'" + old + "'"))
    chk('10 an entry of last year only touched again: quiet', not has(L, 'તારીખ જુઓ'), L)
    L = P.check(f="(m, put) => { for (let i = 1; i < 9; i++) put({ id: 'qd' + i, t: 'exp', d: '2025-12-0' + i, a: 5000 + i, s: 'sA', c: 'oth', p: 'pO', m: 'cash' }); }")
    chk('10 many of them are one line', len(has(L, 'તારીખ જુઓ')) == 1 and has(L, 'તારીખ જુઓ: 8 entry'), L)

    # ---- A3-11
    over = "(m, put) => put({ id: 'qo', t: 'upad', d: '2026-12-18', a: 60000, s: 'sA', l: 'l1', p: 'pO', m: 'cash' })"
    L = P.check(f=over)
    chk('11 a man paid himself: his line', len(has(L, 'TEST Hira: કમાણીથી')) == 1, L)
    chk('11 his gang is not a second line', not has(L, 'ગોવિંદ: કમાણી'), L)
    L = P.check(f="(m, put) => put({ id: 'qo', t: 'upad', d: '2026-12-18', a: 200000, s: 'sA', l: 'l1', p: 'pO', m: 'cash' })")
    chk('11 nor when the whole gang is below zero through him', has(L, 'TEST Hira: કમાણીથી') and not has(L, 'ગોવિંદ: કમાણી'), L)
    L = P.check(f="(m, put) => put({ id: 'qo', t: 'upad', d: '2026-12-18', a: 200000, s: 'sA', g: 'gE', p: 'pO', m: 'cash' })")
    chk('11 money given to the gang itself is still told', has(L, 'L1 TEST કડિયા — ગોવિંદ: કમાણીથી'), L)
    L = P.check(site='sB', f=over)
    chk('11 not shown at another site', not has(L, 'Hira'), L)

    # ---- A3-19 the evening reminder
    rem = """([site, cut, f]) => { const keep = S.rec, s0 = UI.site; const m = new RecMap(); for (const [k, r] of keep) if (!r.d || r.d <= cut || r.t === 'mud') m.set(k, r);
      try { if (f) (0, eval)('(' + f + ')')(m); S.rec = m; UI.site = site; SMC.book = null; MH.yKey = ''; return yaadList().map((x) => x.k + ': ' + x.t); } finally { S.rec = keep; UI.site = s0; SMC.book = null; MH.yKey = ''; } }"""
    nowatch = "(m) => { for (const [k, r] of [...m]) if (r.l === 'lW') m.delete(k); }"
    P.clock(when('2026-12-20', '18:00'))
    L = ev(rem, ['sB', '2026-12-19', None])
    chk('19 no attendance reminder on a Sunday off', not has(L, 'haj:'), L)
    L = ev(rem, ['sA', '2026-12-19', nowatch])
    chk('19 the same on the other site', not has(L, 'haj:'), L)
    P.clock(when('2026-12-21', '18:00'))
    L = ev(rem, ['sB', '2026-12-19', None])
    chk('19 it comes on a Monday', has(L, 'haj:'), L)
    L = ev(rem, ['sB', '2026-12-19', "(m) => m.set('mudmu', { id: 'mudmu', t: 'mud', k: 'mu', d: '2026-12-21', u: 9e14, v: { idle: { '2026-12-21|sB': 'વરસાદ' } } })"])
    chk('19 not on a day told as closed', not has(L, 'haj:'), L)
    go = on.replace('(m, put) => {', '(m) => { const put = (r) => m.set(r.id, Object.assign({ u: 5, by: "owner" }, r));')
    P.clock(when('2027-01-14', '18:00'))
    L = ev(rem, ['sB', '2027-01-13', go % ('2027-01-14', '') + '}'])
    chk('19 not on a listed festival', not has(L, 'haj:'), L)
    P.clock(when('2027-01-13', '18:00'))
    L = ev(rem, ['sB', '2027-01-12', go % ('2027-01-13', '') + '}'])
    chk('19 but on the day before it', has(L, 'haj:'), L)
    # ---- the camera
    P.clock(when('2026-12-21', '18:00'))
    L = ev(rem, ['sB', '2026-12-19', None])
    chk('19 camera: nothing before he used it', not has(L, 'cam:'), L)
    L = ev(rem, ['sB', '2026-12-19', "(m) => m.set('mudx', { id: 'mudx', t: 'mud', k: 'camset', d: '2026-12-01', u: 5, v: { slots: ['17:30'], low: 0.4, on: true } })"])
    chk('19 camera: he set the times', has(L, 'cam: 17:30'), L)
    L = ev(rem, ['sB', '2026-12-19', "(m) => m.set('mudx', { id: 'mudx', t: 'mud', k: 'cam', s: 'sB', d: '2026-12-01', u: 5, v: { slots: {}, extra: ['p1'] } })"])
    chk('19 camera: a photo was given before', has(L, 'cam: 17:30'), L)
    L = ev(rem, ['sB', '2026-12-19', "(m) => m.set('mudx', { id: 'mudx', t: 'mud', k: 'camset', d: '2026-12-01', u: 5, v: { slots: ['17:30'], low: 0.4, on: false } })"])
    chk('19 camera: switched off', not has(L, 'cam:'), L)
    chk('no script error (1)', not P.errs, P.errs)
    P.b.close()


def put_away(p):
    """ "ઠીક છે" by his finger, on the screen; the paper goes to the Sheet and to his other phone. """
    now = int(when('2026-12-19', '18:00').timestamp() * 1000)
    X = [
        dict(id='qo', t='upad', d='2026-12-18', a=60000, s='sA', l='l1', p='pO', m='cash', u=now, by='owner'),
        dict(id='qx1', t='exp', d='2026-12-18', a=2000, s='sA', c='oth', p='pO', m='cash', u=now, by='owner'),
        dict(id='qx2', t='exp', d='2026-12-18', a=2000, s='sA', c='oth', p='pO', m='cash', u=now + 1, by='owner'),
    ]
    P = Page(p, BOOK + X, when('2026-12-19'))
    ev, pg = P.ev, P.pg
    ev("setSite('sA')")
    pg.wait_for_timeout(300)

    def panel():
        ev("()=>{closeAllSheets();MH.yKey='';MuS.cntKey='';MH.cn=null;render()}")
        badge = ev("()=>{const b=document.querySelector('#vc .mj-badge');return b?b.textContent:'0'}")
        ev("()=>{sheetMunim('')}")
        pg.wait_for_timeout(250)
        return int(badge.replace('+', '')), ev("()=>{const b=document.querySelector('.mh-hero .mj-say');return b?b.textContent:''}"), ev("()=>({due:yaadCount().due,bad:munimCount().bad,all:munimCount().all})")
    import re
    n, say, c = panel()
    nums = [int(x) for x in re.findall(r'\d+', say)]
    chk('N the button counts reminders and red lines', n == c['due'] + c['bad'] and c['bad'] == 1, (n, c))
    chk('N the first line says the same number first', nums and nums[0] == n and 'ધ્યાન માગે છે' in say, (n, say))
    chk('N and what else waits, adding up to the check', nums and nums[-1] == c['all'] - c['bad'] and 'બીજી' in say, (say, c))
    P.shot('panel_390')

    def lines():
        return ev("()=>[...document.querySelectorAll('#sheets .ov:last-child .mu-cl .t1')].map((x)=>x.textContent)")

    def tap(sel):
        ev("(s)=>{const e=topSheet().querySelector(s); if(!e) throw new Error('no '+s); e.click()}", sel)
        pg.wait_for_timeout(150)
    ev("()=>{closeAllSheets();document.body.insertAdjacentHTML('beforeend','<button id=\"tt\" data-mu=\"check\"></button>');document.getElementById('tt').click()}")
    pg.wait_for_timeout(300)
    L = lines()
    chk('OK the list: twin, Hira, measurement', len(L) == 3, L)
    P.shot('check_390')
    pg.set_viewport_size({'width': 360, 'height': 740})
    P.shot('check_360')
    wide = ev("()=>{const s=topSheet().querySelector('.sh-b');return s.scrollWidth-s.clientWidth}")
    chk('OK nothing is wider than 360', wide <= 0, wide)
    btns = ev("()=>[...topSheet().querySelectorAll('.mu-ckr>.btn')].map((b)=>{const r=b.getBoundingClientRect(),m=b.previousElementSibling.getBoundingClientRect();return [r.width,r.height,r.left>=m.right-1,r.right<=360]})")
    chk('OK a button on every line, beside the text', len(btns) == 3 and all(b[1] >= 36 and b[2] and b[3] for b in btns), btns)
    if not btns:
        chk('OK (the rest needs the button)', False)
        P.b.close()
        return
    size = ev("S.rec.size")
    money = ev("()=>JSON.stringify([gangStats('gE'),labStats('l1'),[...poolBalances()]])")
    tap('.mu-ckr>[data-mu="ckok"]')  # the red one stands first
    L = lines()
    chk('OK the line is put away', len(L) == 2 and not has(L, 'એકસરખી'), L)
    chk('OK it is one paper of its own kind, and no entry', ev("S.rec.size") == size + 1 and ev("mudAll('ck').length") == 1, ev("mudAll('ck')"))
    chk('OK no figure changed', money == ev("()=>JSON.stringify([gangStats('gE'),labStats('l1'),[...poolBalances()]])"))
    chk('OK the number on his button went down', ev("()=>{const b=document.querySelector('#vc .mj-badge');return b?b.textContent:'0'}") == str(n - 1))
    b = ev("()=>topSheet().querySelector('.mu-ckb').textContent")
    chk('OK “પાછા લાવો (1)”', b == 'પાછા લાવો (1)', b)
    ev("()=>[...topSheet().querySelectorAll('.mu-ckr')].find((x)=>x.textContent.includes('Hira')).querySelector('.btn').click()")
    pg.wait_for_timeout(150)
    chk('OK the second too', len(lines()) == 1, lines())
    tap('[data-mu="ckoff"]')
    L = lines()
    chk('OK the lines put away are shown', len(L) == 3 and has(L, 'Hira') and has(L, 'એકસરખી'), L)
    P.shot('away_360')
    pg.set_viewport_size({'width': 390, 'height': 844})
    P.shot('away_390')
    pg.wait_for_function("Sync.state==='ok' && !Sync.dirty.size", timeout=30000)

    # the next days: hajri goes on, the line stays away; new money brings it back
    P.clock(when('2026-12-21'))
    ev("()=>{putLocal({id:'l1_2026-12-21',t:'att',s:'sA',d:'2026-12-21',l:'l1',v:1})}")
    L = [x['t'] for x in ev("MU.check()")]
    chk('OK two days later it is still away, with one more hajri', not has(L, 'Hira') and not has(L, 'એકસરખી'), L)
    ev("()=>{putLocal({id:'qo2',t:'upad',d:'2026-12-21',a:500,s:'sA',l:'l1',p:'pO',m:'cash'})}")
    L = [x['t'] for x in ev("MU.check()")]
    chk('OK another kharchi to him: it comes back', has(L, 'Hira') and not has(L, 'એકસરખી'), L)
    ev("()=>{putLocal({id:'qx3',t:'exp',d:'2026-12-18',a:2000,s:'sA',c:'oth',p:'pO',m:'cash'})}")
    L = [x['t'] for x in ev("MU.check()")]
    chk('OK a third one alike: that line comes back', has(L, 'એકસરખી 3 entry'), L)
    ev("()=>{putLocal(Object.assign({},S.rec.get('qx3'),{x:true}))}")
    # brought back by hand, and undone
    ev("()=>{closeAllSheets();document.getElementById('tt').click()}")
    pg.wait_for_timeout(200)
    tap('[data-mu="ckoff"]')
    tap('[data-mu="ckback"]')
    L = lines()
    chk('OK “પાછી લાવો” brings it back', has(L, 'એકસરખી 2 entry') and not ev("!!topSheet().querySelector('.mu-ckb')"), L)
    tap('.mu-ckr>[data-mu="ckok"]')
    chk('OK away again', not has(lines(), 'એકસરખી'), lines())
    pg.wait_for_function("Sync.state==='ok' && !Sync.dirty.size", timeout=30000)
    chk('no script error (2)', not P.errs, P.errs)
    P.b.close()

    # his other phone
    Q = Page(p, P.sheet, when('2026-12-21'))
    L = [x['t'] for x in Q.ev("()=>{UI.site='sA';return MU.check()}")]
    chk('OK on his other phone it is away as well', not has(L, 'એકસરખી'), L)
    chk('no script error (3)', not Q.errs, Q.errs)
    Q.b.close()


def seed_book(p):
    """The TEST book on some evenings: the only red line is steel that weighed 6% short."""
    P = Page(p, SEED, when('2026-12-19'))
    for d in ('2026-10-24', '2026-10-31', '2026-11-14', '2026-11-21', '2026-12-05', '2026-12-19'):
        P.clock(when(d))
        L = has(P.check(D=d, site=''), 'L1 ')
        chk('TEST book on ' + d, not [x for x in L if 'વજન ઓછું 6%' not in x], L)
    chk('no script error (4)', not P.errs, P.errs)
    P.b.close()


with sync_playwright() as p:
    for f in (one, put_away, seed_book):
        try:
            f(p)
        except Exception as e:
            BAD.append(f.__name__)
            print('FAIL', f.__name__, 'stopped:', str(e)[:500])
print('%d checks passed' % OK[0] + (', %d FAILED' % len(BAD) if BAD else ''))
sys.exit(1 if BAD else 0)
