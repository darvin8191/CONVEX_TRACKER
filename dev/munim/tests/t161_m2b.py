# t161_m2b.py <build folder> : the tools "GST મેળ (2B)" and "TDS મેળ (26AS)" (findings A4-1, 3, 4, 5, 6, 7 of the audit of 1.6.0).
# Each check stands alone: one that fails, or a step that cannot be done in an older build, is counted and the rest goes on.
import sys, os, json, time, datetime, tempfile, shutil
sys.dont_write_bytecode = True
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from playwright.sync_api import sync_playwright
import openpyxl, stub
DIST = sys.argv[1]; SHOT = os.environ.get('SHOT', '')
HERE = os.path.dirname(os.path.abspath(__file__))
SEED = json.load(open(os.path.join(HERE, 'seed.json'), encoding='utf-8'))
IST = datetime.timezone(datetime.timedelta(hours=5, minutes=30)); NOW = datetime.datetime(2026, 12, 23, 10, 30, tzinfo=IST)
TMP = tempfile.mkdtemp(); ok = 0; bad = []
def check(name, got, want=True):
    global ok
    try: g = got() if callable(got) else got
    except Exception as e: g = 'ERR ' + str(e)[:200]
    if g == want: ok += 1
    else: bad.append(name); print('FAIL', name, '\n   got ', g, '\n   want', want)
def book(name, sheets):
    w = openpyxl.Workbook(); w.remove(w.active)
    for n, rows in sheets:
        x = w.create_sheet(n)
        for r in rows: x.append(r)
    p = os.path.join(TMP, name); w.save(p); return p
TAX = ['Integrated Tax(₹)', 'Central Tax(₹)', 'State/UT Tax(₹)', 'Cess(₹)']
PER = ['GSTR-1/1A/IFF/GSTR-5 Period', 'GSTR-1/1A/IFF/GSTR-5 Filing Date', 'ITC Availability', 'Reason']
def f2b(name, rows, cdnr=(), avail=True, notes=True, extra=(), readme=True):
    k = None if avail else -2
    H1 = (['GSTIN of supplier', 'Trade/Legal name', 'Invoice Details', '', '', '', 'Place of supply', 'Supply Attract Reverse Charge', 'Taxable Value (₹)', 'Tax Amount', '', '', ''] + PER)[:k]
    H2 = ['', '', 'Invoice number', 'Invoice type', 'Invoice Date', 'Invoice Value(₹)', '', '', ''] + TAX
    b = [['Goods and Services Tax - GSTR-2B'], ['Taxable inward supplies received from registered persons'], [''], H1, H2]
    for g, n, i, d, v, t, av in rows: b.append(([g, n, i, 'Regular', d, v, 'Gujarat', 'No', v - 2 * t, 0, t, t, 0, "Nov'26", '11/12/2026', av, ''])[:k])
    C1 = ['GSTIN of supplier', 'Trade/Legal name', 'Credit note/Debit note details', '', '', '', '', 'Place of supply', 'Supply Attract Reverse Charge', 'Taxable Value (₹)', 'Tax Amount', '', '', ''] + PER
    C2 = ['', '', 'Note number', 'Note type', 'Note Supply type', 'Note date', 'Note Value (₹)', '', '', ''] + TAX
    c = [['Debit/Credit notes (Original)'], [''], C1, C2]
    for g, n, i, ty, d, v, t, av in cdnr: c.append([g, n, i, ty, 'Regular', d, v, 'Gujarat', 'No', v - 2 * t, 0, t, t, 0, "Nov'26", '11/12/2026', av, ''])
    rd = [['FORM GSTR-2B'], ['Financial Year', '2026-27'], ['Tax Period', 'November'], ['GSTIN', '24ABCDE1234F1Z5']]
    S = ([('Read me', rd)] if readme else []) + [('ITC Available', [['FORM SUMMARY - ITC Available']]), ('ITC not available', [['x']]), ('B2B', b), ('B2BA', [['Amendments']])]
    if notes: S.append(('B2B-CDNR', c))
    return book(name, S + list(extra))
def f26(name, sec='194C', head='Section', u='U', tcs=False, xlsx=False):
    L = [['Annual Tax Statement'], ['Permanent Account Number (PAN)', 'ABCDE1234F', 'Financial Year', '2026-27', 'Assessment Year', '2027-28'], ['PART-I - Details of Tax Deducted at Source']]
    def blk(n, t, rows, who='Deductor', w='Deducted'):
        L.append(['Sr. No.', 'Name of ' + who, 'TAN of ' + who, '', '', '', '', 'Total Amount Paid/ Credited(Rs.)', 'Total Tax ' + w + '(Rs.)', 'Total Deposited(Rs.)'])
        L.append([1, n, t, '', '', '', '', sum(r[2] for r in rows), sum(r[3] for r in rows), sum(r[3] for r in rows)])
        L.append(['', 'Sr. No.', head, 'Transaction Date', 'Status of Booking', 'Date of Booking', 'Remarks', 'Amount Paid/ Credited(Rs.)', 'Tax ' + w + '(Rs.)', 'Deposited(Rs.)'])
        for k, r in enumerate(rows): L.append(['', k + 1, r[4] if len(r) > 4 else sec, r[0], r[1], '14-Dec-2026', '-', r[2], r[3], r[3]])
    blk('GUJARAT ENERGY TRANSMISSION CORPORATION LIMITED', 'AHMG01234A', [('10-Aug-2026', 'F', 1840000, 36800), ('12-Oct-2026', 'F', 3175500, 63510)])
    blk('GETCO TRANSMISSION DIVISION PALANPUR', 'AHMG05678B', [('15-Dec-2026', u, 4123457, 82469.14)])
    if tcs:
        L.append(['PART-VI - Details of Tax Collected at Source'])
        blk('TATA MOTORS', 'MUMT12345C', [('30-Sep-2026', 'F', 1500000, 15000, tcs)], 'Collector', 'Collected')
    if xlsx: return book(name + '.xlsx', [('Part I', L)])
    p = os.path.join(TMP, name + '.txt'); open(p, 'w').write('\n'.join('^'.join(str(c) for c in r) for r in L) + '\n'); return p
G = dict(K='24AAACK2222A1Z5', L='24AAACL1111A1Z5', G='24AAACG4444A1Z5', M='24AAACM3333A1Z5', O='24AAACO5555A1Z5', N='24AAACN6666A1Z5')
with sync_playwright() as p:
    stub.CLOCK[0] = int(NOW.timestamp() * 1000) - int(time.time() * 1000)
    b = stub.chrome(p); sheet = stub.Sheet('mud', SEED); srv, U = stub.start(DIST, sheet)
    c = b.new_context(viewport={'width': 390, 'height': 844}, timezone_id='Asia/Kolkata', locale='en-IN', has_touch=True, is_mobile=True, service_workers='block')
    pg = c.new_page(); errs = []; pg.on('pageerror', lambda e: errs.append(str(e)[:300])); pg.on('console', lambda m: errs.append(m.text[:300]) if m.type == 'error' and 'munim' in m.text else None)
    pg.add_init_script("localStorage.setItem('mj3', JSON.stringify({set:{wel:'off'}}))"); pg.clock.set_system_time(NOW)
    ev = pg.evaluate
    pg.goto(U + '/index.html'); pg.wait_for_function("typeof S!=='undefined' && S.loaded"); ev("typeof mjwEnd==='function'&&mjwEnd()")
    ev("sheetCloud()"); pg.fill('#c-url', U + '/exec'); pg.fill('#c-key', stub.OWNER_KEY); pg.tap('[data-act="cloud-connect"]')
    pg.wait_for_function("Sync.state==='ok' && S.rec.size>2000", timeout=90000); pg.wait_for_timeout(300); ev("closeAllSheets()")
    site = ev("sites(true)[0].id")
    # the seed's own bills of the period stand aside, so that every list below holds only what this file put there
    ev("()=>{for(const r of [...S.rec.values()]) if((r.t==='bill'||r.t==='exp')&&r.d>='2026-08-01') putLocal(Object.assign({},r,{x:true}),{silent:true})}")
    put = lambda **r: ev("(r)=>{putLocal(r)}", dict(dict(p='', m='', n='', s=site), **r))
    def bill(i, pt, d, a, n=''): put(id=i, t='bill', pt=pt, d=d, a=a, n=n, c='mat', it='cem', q=1, qu='bag')
    def load(id, f):
        ev("(id)=>{closeAllSheets();MO.open(id)}", id); pg.set_input_files('#mt-f-' + id, f)
        pg.wait_for_function("(id)=>!MT[id].busy&&(MT[id].rows||MT[id].err)", arg=id, timeout=20000); pg.wait_for_timeout(120)
    text = lambda id: ev("(id)=>document.querySelector('#mt-r-'+id).innerText", id)
    secT = lambda id, k: ev("([id,k])=>{const e=document.querySelector('#mt-r-'+id+' [data-mt-sec=\"'+k+'\"]');return e?e.innerText:''}", [id, k])
    kv = lambda id, k: ev("([id,k])=>{const e=document.querySelector('#mt-'+id+'-kv [data-k=\"'+k+'\"]');return e?e.textContent:''}", [id, k])
    btn = lambda id, k, a: ev("([id,k,a])=>document.querySelectorAll('#mt-r-'+id+' [data-mt-sec=\"'+k+'\"] [data-of=\"'+id+':'+a+'\"]').length", [id, k, a])
    invs = lambda k: ev("(k)=>MT.g2b.res[k].map(o=>o.x.inv).sort().join()", k)
    extra = lambda: ev("()=>MT.g2b.res.extra.map(b=>b.id).sort().join()")
    recs = lambda: ev("()=>[...S.rec.values()].filter(r=>!r.x&&r.t!=='mud').length")
    def shots(n):
        if not SHOT: return
        for w, h in ((360, 740), (390, 844)):
            pg.set_viewport_size({'width': w, 'height': h}); pg.wait_for_timeout(200)
            H = ev("()=>{const b=topSheet().querySelector('.sh-b');return [b?b.scrollHeight:0,b?b.clientHeight:0,document.documentElement.scrollWidth]}"); print('shot', n, w, H)
            y = 0; i = 0
            while H[1] and y < H[0] and i < 7:
                ev("(y)=>{topSheet().querySelector('.sh-b').scrollTop=y}", y); pg.wait_for_timeout(80); pg.screenshot(path='%s/%s_%d_%d.png' % (SHOT, n, w, i)); y += H[1] - 40; i += 1
    for i, n in (('zK', 'TEST Krishna Traders'), ('zL', 'TEST Laxmi Steel Kadi'), ('zG', 'TEST ગણેશ સિમેન્ટ'), ('zM', 'TEST Mahakali Quarry'), ('zN', 'TEST Narmada Pipes')): put(id=i, t='party', n=n, k='vendor', ph='9800000001')
    ev("()=>mudPut('gstin',{map:{zL:'%s',zM:'%s'}})" % (G['L'], G['M']))
    ev("()=>{const r=mudOne('tan');if(r)mudDel(r.id)}")
    bill('b1', 'zK', '2026-11-05', 118000); bill('b2', 'zK', '2026-11-20', 47200); bill('b3', 'zL', '2026-11-22', 59000); bill('b4', 'zG', '2026-11-10', 64500); bill('b5', 'zM', '2026-11-30', 70800)
    bill('b6', 'zN', '2026-11-18', 9999); bill('b7', 'zK', '2026-11-29', 21000)
    put(id='e1', t='exp', d='2026-11-12', a=2360, c='misc', p='darvin', m='cash', pt='', n='Om Hardware')
    n0 = recs()
    R = [(G['K'], 'KRISHNA TRADERS', 'K/101', '05/11/2026', 118000, 9000, 'Yes'), (G['L'], 'LAXMI STEEL', 'L-55', '05/11/2026', 59000, 4500, 'Yes'), (G['G'], 'GANESH CEMENT', 'G/7', '10/11/2026', 64000, 7000, 'Yes'),
         (G['M'], 'MAHAKALI QUARRY', 'M1', '10/11/2026', 35400, 2700, 'Yes'), (G['M'], 'MAHAKALI QUARRY', 'M2', '25/11/2026', 35400, 2700, 'No'), (G['O'], 'OM HARDWARE', '88', '12/11/2026', 2360, 180, 'Yes')]
    CN = [(G['K'], 'KRISHNA TRADERS', 'CN-1', 'Credit Note', '28/11/2026', 11800, 900, 'Yes')]
    # ----- the auditor's file
    load('g2b', f2b('a.xlsx', R, CN))
    check('A4-1 bill of a party known by name, not in 2B', extra, 'b2,b7')
    check('A4-1 the parties not checked are named', lambda: '1 પાર્ટીના GSTIN લખ્યા નથી: એમનાં બિલ તપાસ્યાં નથી (Narmada Pipes).' in text('g2b'))
    check('A4-6 nothing is called missing', lambda: invs('miss'), '')
    check('A4-6 five lines to look at', lambda: invs('look'), '88,G/7,L-55,M1,M2')
    check('A4-6 no new entry offered there', lambda: (btn('g2b', 'look', 'note'), btn('g2b', 'miss', 'note')), (0, 0))
    check('A4-6 a: same party and amount, 17 days', lambda: 'તારીખ 17 દિવસ જુદી: Laxmi Steel Kadi' in secT('g2b', 'look'))
    check('A4-6 b: an expense of that amount', lambda: 'ખર્ચ તરીકે લખેલી છે: 12 Nov · ₹2,360 · Om Hardware' in secT('g2b', 'look'))
    check('A4-6 c: near amount and date', lambda: 'નજીક છે: ગણેશ સિમેન્ટ · 10 Nov · ₹64,500' in secT('g2b', 'look'))
    check('A4-6 d: two invoices, one bill', lambda: secT('g2b', 'look').count('2 invoice (M1, M2) નો સરવાળો app ના એક બિલ જેટલો છે: Mahakali Quarry · 30 Nov · ₹70,800'), 2)
    check('A4-7 ITC net', lambda: kv('g2b', 'itc'), '₹44,960')
    check('A4-7 deductions on their own lines', lambda: (kv('g2b', 'all'), kv('g2b', 'no'), kv('g2b', 'cn')), ('₹52,160', '-₹5,400', '-₹1,800'))
    check('A4-7 parts add up', lambda: ev("()=>{const r=MT.g2b.res;return moR2(r.itcHit+r.itcMiss+r.itcLook)}"), 46760)
    check('A4-7 no line about lines not counted', lambda: 'ગણી નથી' in text('g2b'), False)
    ev("()=>{MT.g2b.open.hit=true;mtDraw('g2b')}")
    check('A4-1 link offered on a name match', lambda: btn('g2b', 'hit', 'link'), 1)
    check('A4-1 nothing linked by itself', lambda: ev("()=>mtMap('gstin').zK||''"), '')
    shots('g2b')
    def tap_link():
        ev("()=>document.querySelector('#mt-r-g2b [data-mt-sec=\"hit\"] [data-of=\"g2b:link\"]').click()"); return ev("()=>mtMap('gstin').zK")
    check('A4-1 linked by the tap', tap_link, G['K'])
    check('A4-1 the same list after linking', extra, 'b2,b7')
    # ----- a supplier with a second GSTIN: the first stays
    G2 = '27AAACL1111A1Z9'; bill('b8', 'zL', '2026-11-15', 88500)
    R2 = R + [(G2, 'LAXMI STEEL KADI', 'X-1', '15/11/2026', 88500, 6750, 'Yes')]
    load('g2b', f2b('b.xlsx', R2, CN))
    def second():
        ev("(g)=>document.querySelector('#mt-r-g2b [data-of=\"g2b:link\"][data-p=\"zL\"][data-g=\"'+g+'\"]').click()", G2)
        return ev("()=>[mtMap('gstin').zL, MT.g2b.res.hit.map(h=>h.x.inv).sort().join()]")
    check('A4-4 second GSTIN of a supplier, first kept', second, [G['L'], 'K/101,X-1'])
    check('A4-4 undo takes away only the second', lambda: ev("(g)=>{mtUnlink('gstin','zL',g);return [mtMap('gstin').zL,!!(mudOne('gstin').more||{})[g]]}", G2), [G['L'], False])
    put(id='b8', t='bill', x=True, d='2026-11-15', a=88500, pt='zL')
    # ----- sheet or column absent, or not to be trusted: no figure changes, and it is said
    NOT = 'credit note અને ITC ન મળે તેવી લીટી ગણી નથી'
    for nm, kw in (('no CDNR sheet', dict(notes=False)), ('no ITC column', dict(avail=False))):
        load('g2b', f2b('c.xlsx', R, CN, **kw)); check('A4-7 ' + nm, lambda: (kv('g2b', 'itc'), NOT in text('g2b')), ('₹52,160', True))
    load('g2b', f2b('d.xlsx', [R[0][:6] + ('Maybe',)] + R[1:], CN)); check('A4-7 an unknown word in the column', lambda: (kv('g2b', 'itc'), NOT in text('g2b')), ('₹52,160', True))
    load('g2b', f2b('e.xlsx', R, [CN[0][:3] + ('Other',) + CN[0][4:]])); check('A4-7 an unknown note type', lambda: (kv('g2b', 'itc'), NOT in text('g2b')), ('₹52,160', True))
    load('g2b', f2b('f.xlsx', R, CN + [(G['L'], 'LAXMI STEEL', 'DN-1', 'Debit Note', '28/11/2026', 5900, 450, 'Yes')])); check('A4-7 a debit note is added', lambda: (kv('g2b', 'itc'), kv('g2b', 'dn')), ('₹45,860', '+₹900'))
    load('g2b', f2b('g.xlsx', R[:1], [])); check('A4-7 nothing to take off: one figure only', lambda: (kv('g2b', 'itc'), kv('g2b', 'all'), NOT in text('g2b')), ('₹18,000', '', False))
    # ----- a sheet of rejected or reversed invoices is not the B2B sheet, and its lines are said
    rej = openpyxl.load_workbook(f2b('h0.xlsx', [R[1]] * 1))['B2B']; rej = [[c.value if c.value is not None else '' for c in r] for r in rej.iter_rows()]
    load('g2b', f2b('h.xlsx', R[:1], [], extra=[('B2B (ITC Reversal)', rej)]))
    check('A4-7 lines of other sheets are not counted, and said', lambda: (kv('g2b', 'itc'), 'B2B (ITC Reversal) (1)' in text('g2b')), ('₹18,000', True))
    # ----- period: an old invoice in November's file does not make October "not filed"; the end of the month is in it
    bill('b9', 'zL', '2026-10-15', 7777)
    load('g2b', f2b('i.xlsx', R + [(G['L'], 'LAXMI STEEL', 'OLD', '02/09/2026', 1234, 90, 'Yes')], CN)); check('A4-1 the month of the file', lambda: (extra(), ev("[MT.g2b.res.f,MT.g2b.res.t]")), ('b2,b7', ['2026-11-01', '2026-11-30']))
    check('A4-6 a really missing invoice keeps its button', lambda: (invs('miss'), btn('g2b', 'miss', 'note')), ('OLD', 1))
    put(id='b9', t='bill', x=True, d='2026-10-15', a=7777, pt='zL')
    # ----- one invoice noted as two bills; an invoice without a date
    bill('c1', 'zM', '2026-11-06', 10000); bill('c2', 'zM', '2026-11-07', 13600); bill('c3', 'zL', '2026-11-09', 4321)
    load('g2b', f2b('j.xlsx', [(G['M'], 'MAHAKALI QUARRY', 'P1', '05/11/2026', 23600, 1800, 'Yes'), (G['L'], 'LAXMI STEEL', 'Q1', '', 4321, 300, 'Yes')], []))
    check('A4-6 d: one invoice, two bills', lambda: 'app નાં 2 બિલનો સરવાળો આ invoice જેટલો છે' in secT('g2b', 'look'))
    check('no date: to look at, no entry offered, its bill not "missing"', lambda: (invs('look'), btn('g2b', 'look', 'note'), [i for i in extra().split(',') if i[0] == 'c']), ('P1,Q1', 0, []))
    for i in ('c1', 'c2', 'c3'): put(id=i, t='bill', x=True, d='2026-11-06', a=1, pt='zM')
    check('nothing was written to the book', lambda: recs(), n0)
    # ===== 26AS
    clr = lambda: ev("()=>{const r=mudOne('tan');if(r)mudDel(r.id)}")
    cl = lambda: ev("()=>MT.t26.res.cl.map(c=>[c.pid||'',c.book,c.as,c.diff])")
    book_ = ev("()=>moR2([...S.rec.values()].filter(r=>r.t==='inc'&&!r.x&&r.dd&&r.dd.tds>0&&r.pt==='lfC1').reduce((t,r)=>t+r.dd.tds,0))")
    check('seed: TDS in the book', book_, 182779.14)
    clr(); load('t26', f26('old', u='F'))
    def link(tan):
        ev("(t)=>{MT.t26.pick[t]='lfC1';mtDraw('t26')}", tan); ev("(t)=>document.querySelector('#mt-r-t26 [data-of=\"t26:link\"][data-g=\"'+t+'\"]').click()", tan)
    def two(): link('AHMG01234A'); link('AHMG05678B'); return cl()
    check('A4-4 two TANs of one client', two, [['lfC1', 182779.14, 182779.14, 0]])
    check('A4-4 field of 1.6.0 as it was', lambda: ev("()=>mudOne('tan').v.map"), {'lfC1': 'AHMG01234A'})
    check('A4-4 a write by 1.6.0 keeps the second', lambda: ev("()=>{const r=mudOne('tan');mudPut('tan',{map:Object.assign({},r.v.map,{q:'AAAA11111A'})},{id:r.id});mtDraw('t26');return MT.t26.res.cl.map(c=>c.diff)}"), [0])
    check('A4-4 all three found', lambda: ev("()=>MT.t26.res.hit.length"), 3)
    pg.wait_for_timeout(200); ev("()=>Sync.now?Sync.now():0"); pg.wait_for_timeout(1500)
    check('A4-4 the Sheet keeps the second TAN', lambda: any(r and r.get('t') == 'mud' and r.get('k') == 'tan' and not r.get('x') and r.get('more') == {'AHMG05678B': 'lfC1'} for r in sheet.rows))
    # status
    load('t26', f26('u'))
    check('A4-5 U is not found', lambda: (ev("()=>MT.t26.res.hit.length"), 'Status U (unmatched)' in secT('t26', 'look'), '₹82,469.14' in secT('t26', 'look')), (2, True, True))
    check('A4-5 its entry is not called missing', lambda: (secT('t26', 'book'), kv('t26', 'hit'), kv('t26', 'look'), kv('t26', 'as')), ('', '₹1,00,310', '₹82,469.14', '₹1,82,779.14'))
    for st, w in (('P', 'Status P (provisional)'), ('O', 'Status O (overbooked)'), ('Z', 'Status “Z”')):
        load('t26', f26('s' + st, u=st)); check('A4-5 status ' + st, lambda: w in secT('t26', 'look'))
    load('t26', f26('s0', u='')); check('A4-5 empty status as before', lambda: ev("()=>[MT.t26.res.hit.length,(MT.t26.res.look||[]).length]"), [3, 0])
    # sections, text and Excel
    for sec, h in (('1023', 'Section Code'), ('1024', 'Section Code'), ('393(1)', 'Section'), ('Section 393(1), Table Sl. No. 6(i)', 'Section')):
        for x in (False, True):
            load('t26', f26('n', sec=sec, head=h, u='F', xlsx=x))
            check('A4-3 %s %s' % (sec, 'xlsx' if x else 'text'), lambda: (ev("()=>MT.t26.err"), ev("()=>MT.t26.res.hit.length"), 'નવા section code' in text('t26')), ('', 3, True))
    load('t26', f26('num', sec=1023, head='Section Code', u='F', xlsx=True)); check('A4-3 the code as a number', lambda: ev("()=>MT.t26.res.hit.length"), 3)
    for x in (False, True):
        load('t26', f26('o', u='F', xlsx=x)); check('A4-3 194C as before', lambda: (ev("()=>MT.t26.res.hit.length"), 'નવા section code' in text('t26')), (3, False))
    for sec in ('206CL', '1075', '394(1)'):
        load('t26', f26('t', u='F', tcs=sec, head='Section Code')); check('A4-3 TCS %s apart' % sec, lambda: (kv('t26', 'as'), kv('t26', 'diff'), 'TCS ₹15,000 (1 લીટી) અલગ છે' in text('t26')), ('₹1,82,779.14', '₹0', True))
    load('t26', f26('w', sec='ABCD', u='F', xlsx=True)); check('A4-3 no "undefined" in a message', lambda: 'undefined' in ev("()=>MT.t26.err"), False)
    check('A4-3 a bank statement is named', lambda: ev("()=>MT_KN.bank"), 'Bank નું statement')
    clr(); load('t26', f26('z', sec='1023', head='Section Code', tcs='1075')); ev("()=>{MT.t26.pick['AHMG05678B']='lfC1';mtDraw('t26')}"); 
    def z(): ev("()=>{mtLink('tan','lfC1','AHMG01234A');mtLink('tan','lfC1','AHMG05678B');MT.t26.open={hit:1,tcs:1};mtDraw('t26')}"); return 'TATA MOTORS' in secT('t26', 'tcs')
    check('A4-3 the TCS line is listed', z); shots('t26')
    check('no script error', errs, [])
    b.close()
shutil.rmtree(TMP, ignore_errors=True)
if bad: print(len(bad), 'checks FAILED,', ok, 'passed'); sys.exit(1)
print(ok, 'checks passed')
