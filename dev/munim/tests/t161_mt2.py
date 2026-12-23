# t161_mt2.py <build folder> [folder for pictures] : the four matching tools, second round (bank: another name, money that came
# back; party statement: one bill number, two amounts; 26AS: interest apart, a deductor not named yet; 2B: the note on dates)
import sys, os, time, datetime, tempfile, json
sys.dont_write_bytecode = True
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
from playwright.sync_api import sync_playwright
import openpyxl, stub
DIST = sys.argv[1]; SHOT = sys.argv[2] if len(sys.argv) > 2 else ''
IST = datetime.timezone(datetime.timedelta(hours=5, minutes=30)); ok = 0; bad = []
def ck(name, c, got=''):
    global ok
    try: c = c() if callable(c) else c
    except Exception as e: c, got = False, 'ERR ' + str(e)[:200]
    if c: ok += 1
    else: bad.append(name); print('FAIL', name, '|', str(got)[:500])
TMP = tempfile.mkdtemp()
def f(name, t):
    p = os.path.join(TMP, name); open(p, 'w', encoding='utf-8').write(t); return p
with sync_playwright() as p:
    NOW = datetime.datetime(2026, 12, 23, 10, 30, tzinfo=IST); stub.CLOCK[0] = int(NOW.timestamp() * 1000) - int(time.time() * 1000)
    b = stub.chrome(p); srv, U = stub.start(DIST, stub.Sheet('mud', []))
    c = b.new_context(viewport={'width': 360, 'height': 740}, timezone_id='Asia/Kolkata', locale='en-IN', has_touch=True, is_mobile=True, service_workers='block')
    pg = c.new_page(); ev = pg.evaluate; errs = []; pg.on('pageerror', lambda e: errs.append(str(e)[:300])); pg.on('console', lambda m: errs.append(m.text[:300]) if m.type == 'error' and 'munim' in m.text else None)
    pg.add_init_script("localStorage.setItem('mj3', JSON.stringify({set:{wel:'off'}}))"); pg.clock.set_system_time(NOW)
    pg.goto(U + '/index.html'); pg.wait_for_function("typeof S!=='undefined' && S.loaded"); ev("typeof mjwEnd==='function'&&mjwEnd()"); ev("closeAllSheets()")
    put = lambda **r: ev("(r)=>{putLocal(r)}", dict(dict(p='', m='', n=''), **r))
    own = ev("(payers()[0]||{}).id||''")
    if not own: put(id='own', t='payer', n='Darvin', o=1); own = ev("(payers()[0]||{}).id")
    put(id='s1', t='site', n='TEST Site')
    s = ev("sites(true)[0].id")
    for i, n, k in (('zS', 'Shiv Steel Traders', 'vendor'), ('zJ', 'Jay Cement Depot', 'vendor'), ('zP', 'Patel Hardware', 'vendor'), ('zG', 'TEST ગણેશ સિમેન્ટ', 'vendor'), ('zK', 'Kantibhai (ઉછીના)', 'lender'), ('zM', 'Kalubhai Khodkam', 'mukadam'), ('zC', 'DEMO GETCO Mehsana', 'client'), ('zD', 'PWD Patan', 'client')): put(id=i, t='party', n=n, k=k, ph='9800000001')
    put(id='gK', t='gang', n='ખોદકામ — કાળુ', s=s, md='count', pm='gang', pt='zM', act=True)
    put(id='lH', t='lab', n='Hira (કડિયો)', k='L', s=s, act=True)
    def wipe(): ev("()=>{for(const r of [...S.rec.values()]) if(['pay','bill','exp','inc','xfer','upad'].includes(r.t)&&!r.x) S.rec.delete(r.id);delete S.meta.mub}")
    n = [0]
    def ent(t, d, a, pt='', note='', id=None, m='bank', **k):
        n[0] += 1; i = id or 'q%d' % n[0]; put(**dict(dict(id=i, t=t, s=s, pt=pt, d=d, a=a, p=own if t != 'bill' else '', m=m if t != 'bill' else '', n=note), **k)); return i
    def shot(k, q=''):
        if not SHOT: return
        for w, h in ((360, 740), (390, 844)):
            pg.set_viewport_size({'width': w, 'height': h}); pg.wait_for_timeout(200)
            H = ev("()=>{const b=topSheet().querySelector('.sh-b');return [b.scrollHeight,b.clientHeight,b.scrollWidth,b.clientWidth]}"); print('shot', k, w, H)
            y = ev("(q)=>{const b=topSheet().querySelector('.sh-b'),e=q&&b.querySelector(q);b.scrollTop=0;return e?e.getBoundingClientRect().top-b.getBoundingClientRect().top-8:0}", q); i = 0
            while y < H[0] and i < 4:
                ev("(y)=>{topSheet().querySelector('.sh-b').scrollTop=y}", y); pg.wait_for_timeout(100); pg.screenshot(path='%s/%s_%d_%d.png' % (SHOT, k, w, i)); y += H[1] - 40; i += 1
        pg.set_viewport_size({'width': 360, 'height': 740})

    # ---------- 1, 2: the bank
    def bank(lines):
        ev("closeAllSheets()"); ev("sheetBank()"); ev("(x)=>{BKS.pid=x}", own)
        pg.set_input_files('#bk-f', f('bank.csv', 'Account Name :,TEST\nTxn Date,Value Date,Description,Ref No./Cheque No.,Debit,Credit,Balance\n' + ''.join('%s/12/2026,%s/12/2026,%s,%s,%s,%s,1\n' % (d, d, t, r, o, i) for d, t, r, o, i in lines))); pg.wait_for_function("BKS.rows||BKS.err")
        ev("()=>{BKS.open={extra:1,hit:1,near:1};bkDraw()}")
        return ev("()=>{const R=BKS.res,a=r=>r.dr||-r.cr;return {hit:R.hit.map(x=>[a(x.row),x.e.id]),look:(R.look||[]).map(x=>[a(x.row),x.es.map(e=>e.id).sort(),x.why]),miss:R.miss.map(x=>a(x.row)),near:R.near.map(x=>a(x.row)),extra:R.extra.map(e=>e.id)}}")
    txt = lambda: ev("document.querySelector('#bk-r').innerText"); note = lambda: ev("document.querySelectorAll('#bk-r [data-bk=\"note\"]').length")
    wipe(); ent('exp', '2026-12-10', 25000, note='JCB ભાડું', id='jcb', c='jcb')
    R = bank([('13', 'RTGS DR-SHIV STEEL TRADERS', '', 25000, '')])
    ck('1 the case: under look, not found', R['look'] == [[25000, ['jcb'], 'name']] and not R['hit'] and not R['miss'], R); ck('1 the reason', 'રકમ સરખી છે, નામ જુદું' in txt(), txt()); ck('1 no one-tap entry', note() == 0 and R['look'])
    # his own entry of the same amount is preferred, and the other stays free for its own line
    ent('pay', '2026-12-13', 25000, 'zS', id='shiv'); R = bank([('11', 'UPI-RAMDEV EARTH-r@ybl', '', 25000, ''), ('13', 'NEFT DR-SHIV STEEL TRADERS-BALANCE', '', 25000, '')])
    ck('1 each line its own entry', sorted(R['hit']) == [[25000, 'jcb'], [25000, 'shiv']], R)
    one = lambda line, **k: (wipe(), ent(id='e', **k), bank([line]))[2]
    H = lambda R: [h[1] for h in R['hit']] == ['e']; L = lambda R: [x[1:] for x in R['look']] == [[['e'], 'name']] and not R['hit']
    P = lambda t: ('12', t, '', 5000, '')
    for nm, t, k, w in (
        ('entry of another party', 'NEFT DR-JAY CEMENT DEPOT', dict(t='pay', pt='zS'), L), ('name cut short by the bank', 'UPI/1234/SHIV STEEL TRAD/HDFC', dict(t='pay', pt='zJ'), L), ('his own, cut short', 'UPI/1234/SHIV STEEL TRAD/HDFC', dict(t='pay', pt='zS'), H),
        ('names nobody of the book', 'UPI-OM MEDICAL-om@ybl', dict(t='exp'), H), ('names nobody, entry of a party', 'UPI-OM MEDICAL-om@ybl', dict(t='pay', pt='zS'), H), ('no name at all', 'NEFT N123456789', dict(t='pay', pt='zS'), H), ('one shared trade word names nobody', 'UPI-MAHAVIR STEEL-m@ybl', dict(t='exp'), H),
        ('Gujarati name, same man', 'NEFT DR-GANESH CEMENT', dict(t='pay', pt='zG'), H), ('Gujarati name, another entry', 'NEFT DR-GANESH CEMENT', dict(t='exp'), L), ('plain expense whose note says the name', 'UPI-SHIV STEEL-s@ybl', dict(t='exp', note='શિવ સ્ટીલ ખીલી'), H),
        ('honorific', 'NEFT DR-KANTIBHAI-INTEREST', dict(t='pay', pt='zK'), H), ('a lender named, another entry', 'NEFT DR-KANTIBHAI-INTEREST', dict(t='pay', pt='zP'), L), ('the mukadam named, his crew in the entry', 'UPI-KALUBHAI KHODKAM-k@ybl', dict(t='upad', g='gK'), H), ('a worker', 'UPI-HIRABHAI-h@ybl', dict(t='upad', l='lH'), H), ('a worker named, another entry', 'UPI-HIRABHAI-h@ybl', dict(t='pay', pt='zP'), L),
        ('the bank charge of a transfer', 'NEFT CHARGES SHIV STEEL TRADERS', dict(t='exp', note='bank charge'), H), ('his own name in the line', 'NEFT DARVIN SELF', dict(t='exp'), H)):
        R = one(P(t), d='2026-12-12', a=5000, **dict(dict(pt=''), **k)); ck('1 ' + nm, w(R), R)
    wipe(); ent('exp', '2026-12-05', 6000, id='c1'); R = bank([('12', 'CHQ PAID-CTS-SHIV STEEL TRADERS', '000321', 6000, '')]); ck('1 a late cheque with another name says so', R['look'] == [[6000, ['c1'], 'name']], R)
    wipe(); ent('exp', '2026-12-10', 3000, id='x1'); ent('pay', '2026-12-11', 3000, 'zS', id='x2'); R = bank([('10', 'NEFT SHIV STEEL TRADERS', '', 3000, ''), ('12', 'NEFT SHIV STEEL TRADERS', '', 3000, '')]); ck('1 two lines of his, one entry of his', R['hit'] == [[3000, 'x2']] and R['look'] == [[3000, ['x1'], 'name']], R)

    wipe(); ent('pay', '2026-12-10', 40000, 'zS', id='o1'); ent('inc', '2026-12-13', 40000, 'zC', id='i1')
    R = bank([('10', 'NEFT DR-SHIV STEEL TRADERS', 'N1', 40000, ''), ('12', 'NEFT REV-SHIV STEEL TRADERS', 'N1', '', 40000)])
    ck('2 a reversal is no income', R['look'] == [[-40000, ['o1'], 'back']] and R['hit'] == [[40000, 'o1']] and not R['miss'], R)
    ck('2 the words, the line and the entry', lambda: all(w in txt() for w in ('પાછી આવેલી ચુકવણી લાગે છે', 'Statement માં ગયા: SHIV STEEL TRADERS · 10 Dec · ₹40,000', 'app: Shiv Steel Traders · 10 Dec · ₹40,000')), txt()); ck('2 no one-tap entry', note() == 0 and R['look'])
    ent('exp', '2026-12-10', 25000, note='JCB ભાડું', id='jcb', c='jcb')
    bank([('10', 'NEFT DR-SHIV STEEL TRADERS', 'N1', 40000, ''), ('12', 'NEFT REV-SHIV STEEL TRADERS', 'N1', '', 40000), ('13', 'RTGS DR-SHIV STEEL TRADERS', '', 25000, '')]); shot('bank', '.bk-sec')
    wipe()
    for t in ('REV-UPI/1234/OM', 'UPI REVERSAL 1234', 'CHQ RETURN 001234 INSUFFICIENT', 'NEFT RTN SHIV', 'CHQ RET 001234', 'CHEQUE DISHONOURED 001234', 'NEFT RETURN-SHIV STEEL', 'I/W CHQ RET 1234'): R = bank([('12', t, '', '', 700)]); ck('2 ' + t, R['look'] == [[-700, [], 'back']] and note() == 0, R)
    for t in ('NEFT CR-DEMO GETCO MEHSANA-RET MONEY', 'NEFT CR-GETCO EMD RETURN', 'NEFT CR-REVA INFRA', 'INCOME TAX REFUND'): R = bank([('12', t, '', '', 700)]); ck('2 real money: ' + t, R['miss'] == [-700] and note() == 1, R)
    ent('inc', '2026-12-12', 700, note='cheque return થયો', id='r1'); R = bank([('12', 'CHQ RETURN 001234', '', '', 700)]); ck('2 his own entry of it is found', R['hit'] == [[-700, 'r1']], R)
    wipe(); ent('pay', '2026-12-01', 900, 'zS', id='far'); R = bank([('14', 'NEFT RETURN SHIV STEEL', '', '', 900)]); ck('2 a payment 13 days before is not named', R['look'] == [[-900, [], 'back']], R)
    wipe(); R = bank([('09', 'CHQ PAID 001111', '001111', 800, ''), ('11', 'CHQ PAID 002222', '002222', 800, ''), ('12', 'CHQ RETURN 001111', '001111', '', 800)]); ck('2 the right cheque of two', lambda: 'Statement માં ગયા: ' in txt() and '09 Dec' in ev("[...document.querySelectorAll('#bk-r .bk-n')].map(e=>e.innerText).filter(t=>/ગયા/.test(t)).join()"), txt())

    # ---------- 3, 4: the party's statement
    def stm(rows, pid='zJ'):
        ev("closeAllSheets()"); ev("MO.open('stm')"); pg.set_input_files('#mt-f-stm', f('stm.csv', 'JAY CEMENT DEPOT\nLedger Account of TEST\nDate,Particulars,Vch Type,Vch No.,Debit,Credit,Balance\n' + '\n'.join(rows) + '\n')); pg.wait_for_function("!MT.stm.busy&&(MT.stm.rows||MT.stm.err)")
        ev("(p)=>{MT.stm.pid=p;MT.stm.open.hit=true;mtDraw('stm')}", pid)
        return ev("()=>{const q=(k)=>[...document.querySelectorAll('#mt-r-stm [data-mt-sec=\"'+k+'\"] .bk-l')].map(e=>e.innerText.replace(/\\n/g,' | ')),r=MT.stm.res;return {theirs:q('theirs'),look:q('look'),ours:q('ours'),hit:q('hit'),note:document.querySelectorAll('#mt-r-stm [data-of=\"stm:note\"]').length,sum:[r.his,r.our,r.diff,r.expl,r.left],why:document.querySelector('#mt-stm-why').innerText}}")
    wipe(); ent('bill', '2026-11-10', 354000, 'zJ', 'JC/801'); ent('bill', '2026-11-22', 316800, 'zJ', 'JC/846'); ent('pay', '2026-11-28', 500000, 'zJ')
    J = ['10-11-2026,To Sales,Sales,JC/801,354000,,', '22-11-2026,To Sales,Sales,JC/846,318600,,', '28-11-2026,By Bank,Receipt,77,,500000,', ',Closing Balance,,,,172600,']
    R = stm(J)
    ck('3 one line, under look', len(R['look']) == 1 and not R['theirs'] and not R['ours'], R); ck('3 the words', lambda: 'એ જ બિલ નંબર, રકમ જુદી: statement ₹3,18,600, app ₹3,16,800' in R['look'][0], R); ck('3 open the entry, no new one', lambda: R['note'] == 0 and 'entry ખોલો' in R['look'][0] and 'નોંધો' not in R['look'][0], R)
    ck('3 the sums as before', R['sum'] == [172600, 170800, 1800, 1800, 0], R['sum']); ck('4 the lines stand below', 'ફરક ₹1,800: નીચેની 1 લીટીથી સમજાય છે.' in R['why'], R['why']); shot('stm', '.bk-top')
    for ref, nt, w in (('JC-846', 'jc 0846', 1), ('846', 'બિલ નં. 846', 1), ('846', '846', 1), ('1187', 'cement 1187', 1), ('12', 'બિલ 12', 1), ('12', '12 થેલી', 0), ('JC/846', 'JC/847', 0), ('JC/846', '', 0), ('846', 'JC/846', 0), ('JC/846', 'Bill JC/846 To Sales', 1), ('JC/846', 'Inv JC/846', 1)):
        wipe(); ent('bill', '2026-11-22', 316800, 'zJ', nt); R = stm(['22-11-2026,To Sales,Sales,%s,318600,,' % ref]); ck('3 "%s" and "%s"' % (ref, nt), len(R['look']) == w and R['note'] == 1 - w and len(R['ours']) == 1 - w, R)
    for ch, ref in (('87', '87'), ('JC/87', 'JC/87')): wipe(); ent('bill', '2026-12-13', 38000, 'zJ', '', ch=ch); R = stm(['13-12-2026,To Sales,Sales,%s,38500,,' % ref]); ck('3 the number in the challan field ' + ch, len(R['look']) == 1 and R['note'] == 0, R)
    wipe(); ent('bill', '2026-11-22', 316800, 'zJ', '', bn='JC/846'); R = stm(['22-11-2026,To Sales,Sales,JC/846,318600,,']); ck('3 the number in the bill form', len(R['look']) == 1 and R['note'] == 0, R)
    for y, w in ((118600, 'રકમ સરખી: statement ₹3,18,600, app ₹3,18,600'), (116800, 'રકમ જુદી: statement ₹3,18,600, app ₹3,16,800')):
        wipe(); ent('bill', '2026-11-22', 200000, 'zJ', '', bn='JC/846'); ent('bill', '2026-11-22', y, 'zJ', '', bn='JC/846'); R = stm(['22-11-2026,To Sales,Sales,JC/846,318600,,']); ck('3 one bill noted for two sites, %d' % y, lambda: len(R['look']) == 1 and w in R['look'][0] and R['look'][0].count('entry ખોલો') == 2 and not R['ours'] and R['note'] == 0 and R['sum'][3] == 118600 - y and R['sum'][4] == 0, R)
    wipe(); ent('bill', '2026-10-02', 318600, 'zJ', '', bn='JC/846'); R = stm(['22-11-2026,To Sales,Sales,JC/846,318600,,']); ck('3 the same amount, another date: as today', not R['look'] and R['note'] == 1, R)
    wipe(); ent('bill', '2026-11-22', 316800, 'zS', 'JC/846'); R = stm(['22-11-2026,To Sales,Sales,JC/846,318600,,']); ck('3 the bill of another party does not count', not R['look'] and R['note'] == 1, R)
    wipe(); ent('bill', '2026-11-22', 1000, 'zJ', 'JC/9'); R = stm(['22-11-2026,To Sales,Sales,JC/9,1000,,', '25-11-2026,By Rate diff,Credit Note,JC/9,,50,']); ck('3 a bill that is found, and a credit note, stay as they were', not R['look'] and len(R['hit']) == 1 and len(R['theirs']) == 1, R)

    # ---------- 5, 6: 26AS
    def as26(gs):
        T = ['File Creation Date^Permanent Account Number (PAN)^Financial Year^Assessment Year^Name of Assessee', '14-12-2026^ABCDE1234F^2026-2027^2027-2028^TEST']
        for k, (nm, tan, rows) in enumerate(gs):
            T += ['Sr. No.^Name of Deductor^TAN of Deductor^Total Amount Paid/Credited^Total Tax Deducted^Total TDS Deposited', '%d^%s^%s^1^1^1' % (k + 1, nm, tan), '^Sr. No.^Section^Transaction Date^Status of Booking^Date of Booking^Remarks^Amount Paid/Credited^Tax Deducted^TDS Deposited']
            T += ['^%d^%s^%s^%s^12-Dec-2026^-^%s^%s^%s' % (i + 1, sec, d, st, t * 50, t, t) for i, (sec, d, st, t) in enumerate(rows)]
        ev("closeAllSheets()"); ev("MO.open('t26')"); pg.set_input_files('#mt-f-t26', f('26as.txt', '\r\n'.join(T))); pg.wait_for_function("!MT.t26.busy&&(MT.t26.rows||MT.t26.err)"); pg.wait_for_timeout(80)
    kv = lambda k: ev("(k)=>{const e=document.querySelector('#mt-t26-kv [data-k=\"'+k+'\"]');return e?e.textContent:''}", k)
    sec = lambda k: ev("(k)=>{const e=document.querySelector('#mt-r-t26 [data-mt-sec=\"'+k+'\"]');return e?e.innerText:''}", k)
    inc = lambda d, a, t, pt, id, **k: ent('inc', d, a, pt, id=id, dd=dict(tds=t), **k)
    BANK = ('DEMO BANK LTD', 'BNKA54321B', [('194A', '30-Sep-2026', 'F', 800)])
    wipe(); inc('2026-12-03', 1137500, 25000, 'zC', 'n1', ra='RA-3'); inc('2026-11-02', 946120, 17360, 'zC', 'n2', ra='RA-2')
    as26([('EXECUTIVE ENGINEER TR DIVISION', 'AHMG12345A', [('194C', '03-Dec-2026', 'F', 25000)]), BANK])
    ck('5 the card without the interest', (kv('as'), kv('book'), kv('diff'), kv('bank')) == ('₹25,000', '₹42,360', '-₹17,360', '₹800'), [kv(k) for k in ('as', 'book', 'diff', 'bank')]); ck('5 its words', lambda: 'Bank વ્યાજ પર TDS (અલગ)' in ev("document.querySelector('#mt-t26-kv').innerText"))
    ck('5 the lines per client as before', lambda: ev("MT.t26.res.cl.map(c=>[c.pid||c.g.name,c.book,c.as,c.diff])") == [['zC', 42360, 0, -42360], ['EXECUTIVE ENGINEER TR DIVISION', 0, 25000, 25000], ['DEMO BANK LTD', 0, 800, 800]], ev("MT.t26.res.cl.map(c=>[c.pid||c.g.name,c.book,c.as,c.diff])"))
    A = sec('ask'); ck('6 the entry stands beside the deductor', 'ચોપડે આટલો જ TDS છે: DEMO GETCO Mehsana · 03 Dec · RA-3 · ₹25,000' in A, A); ck('6 the link button is there', 'રકમ મળતી આવે છે. આ client એ જ છે?' in A and 'હા, આ એ જ છે: DEMO GETCO Mehsana' in A, A)
    ck('6 only what fits nobody is "not in 26AS"', lambda: '₹17,360' in sec('book') and '₹25,000' not in sec('book'), sec('book')); ck('6 nor is the line "not in the book"', lambda: '₹25,000' not in sec('as') and '₹800' in sec('as'), sec('as')); ck('6 nothing is called found', kv('hit') == '₹0'); ck('6 nothing linked by itself', ev("!mudOne('tan')")); shot('t26', '.bk-top')
    ev("()=>{const b=document.querySelector('#mt-r-t26 [data-of=\"t26:link\"]');b&&b.click()}"); ck('6 after the tap it is found', lambda: kv('hit') == '₹25,000' and '₹17,360' in sec('book') and not sec('ask'), [kv('hit'), sec('book')])
    ev("()=>{const r=mudOne('tan');if(r)mudDel(r.id)}")
    as26([('EXECUTIVE ENGINEER TR DIVISION', 'AHMG12345A', [('194C', '03-Dec-2026', 'U', 25000)])]); ck('6 a line that is not final', lambda: 'ચોપડે આ રકમ છે. ઉપર “આ કોણ છે?” માં client જોડો.' in sec('look') and 'Status U' in sec('look') and '₹25,000' not in sec('book'), sec('look'))
    as26([('EXECUTIVE ENGINEER TR DIVISION', 'AHMG12345A', [('194C', '03-Dec-2026', 'F', 25002), ('194C', '10-Mar-2027', 'F', 17360)])]); ck('6 another amount or date does not fit', lambda: '₹25,000' in sec('book') and '₹17,360' in sec('book') and 'ચોપડે આટલો' not in sec('ask'), sec('book'))
    as26([('DEMO BANK LTD', 'BNKA54321B', [('1021', '03-Dec-2026', 'F', 25000)])]); ck('5 1021 is interest too, and is no client\'s', (kv('as'), kv('bank')) == ('₹0', '₹25,000') and '₹25,000' in sec('book') and '1021 એટલે મોટે ભાગે bank નું વ્યાજ' in sec('as'), [kv('as'), kv('bank'), sec('as')])
    as26([('EXECUTIVE ENGINEER', 'AHMG12345A', [('194C', '03-Dec-2026', 'F', 25000)])]); ck('5 no interest, no such row', kv('bank') == '' and kv('as') == '₹25,000')

    # ---------- 7: the note in the 2B
    wipe(); ent('bill', '2026-11-05', 118000, 'zS', 'K/1'); ent('bill', '2026-11-08', 47200, 'zS', 'K/0')
    w = openpyxl.Workbook(); x = w.active; x.title = 'B2B'
    for r in [['Goods and Services Tax - GSTR-2B'], ['Tax Period', 'November'], ['Financial Year', '2026-27'], ['GSTIN of supplier', 'Trade/Legal name', 'Invoice number', 'Invoice type', 'Invoice Date', 'Invoice Value(₹)', 'Taxable Value (₹)', 'Integrated Tax(₹)', 'Central Tax(₹)', 'State/UT Tax(₹)'], ['24AAACK2222A1Z5', 'SHIV STEEL TRADERS', 'K/1', 'Regular', '05/11/2026', 118000, 100000, 0, 9000, 9000]]: x.append(r)
    w.save(os.path.join(TMP, '2b.xlsx')); ev("closeAllSheets()"); ev("mudPut('gstin',{map:{zS:'24AAACK2222A1Z5'}})"); ev("MO.open('g2b')"); pg.set_input_files('#mt-f-g2b', os.path.join(TMP, '2b.xlsx')); pg.wait_for_function("!MT.g2b.busy&&(MT.g2b.rows||MT.g2b.err)"); pg.wait_for_timeout(80)
    T = ev("()=>{const e=document.querySelector('#mt-r-g2b [data-mt-sec=\"extra\"]');return e?e.innerText:''}"); N = 'બિલ તમે જે તારીખે નોંધ્યું એ પ્રમાણે જોયું છે. આગલા મહિનાનું invoice હોય તો એ મહિનાની 2B માં જુઓ, પછી જ યાદ કરાવો.'
    ck('7 the note, above the reminder', N in T and 'WhatsApp પર યાદ કરાવો' in T and T.index(N) < T.index('WhatsApp પર'), T); ck('7 no certain word about the supplier', T and 'બતાવ્યું નથી' not in T, T); ck('7 the matching as before', '₹47,200' in T and '₹1,18,000' not in T, T); shot('g2b', '[data-mt-sec=extra]')
    ck('no script error', not errs, errs); b.close()
print('%d checks passed' % ok + (', %d FAILED' % len(bad) if bad else '')); sys.exit(1 if bad else 0)
