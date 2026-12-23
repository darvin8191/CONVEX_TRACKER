# t161_stm.py <build folder> [folder for pictures] : the matching of a party's statement and of the bank (audit A4-8, A4-9)
import sys, os, json, time, datetime, tempfile
from playwright.sync_api import sync_playwright
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE); sys.dont_write_bytecode = True
import stub
DIST = sys.argv[1]; SHOT = sys.argv[2] if len(sys.argv) > 2 else ''
IST = datetime.timezone(datetime.timedelta(hours=5, minutes=30))
ok = bad = 0
def ck(name, c, got=''):
    global ok, bad
    if c: ok += 1
    else: bad += 1; print('FAIL', name, '|', str(got)[:600])
TMP = tempfile.mkdtemp()
def f(name, t):
    p = os.path.join(TMP, name); open(p, 'w', encoding='utf-8').write(t); return p
with sync_playwright() as p:
    NOW = datetime.datetime(2026, 12, 23, 10, 30, tzinfo=IST); stub.CLOCK[0] = int(NOW.timestamp() * 1000) - int(time.time() * 1000)
    b = stub.chrome(p); srv, U = stub.start(DIST, stub.Sheet('mud', []))
    c = b.new_context(viewport={'width': 360, 'height': 740}, timezone_id='Asia/Kolkata', locale='en-IN', has_touch=True, is_mobile=True, service_workers='block')
    pg = c.new_page(); ev = pg.evaluate; errs = []; pg.on('pageerror', lambda e: errs.append(str(e)[:300]))
    pg.add_init_script("localStorage.setItem('mj3', JSON.stringify({set:{wel:'off'}}))"); pg.clock.set_system_time(NOW)
    pg.goto(U + '/index.html'); pg.wait_for_function("typeof S!=='undefined' && S.loaded"); ev("typeof mjwEnd==='function'&&mjwEnd()"); ev("closeAllSheets()")
    put = lambda **r: ev("(r)=>{putLocal(r)}", dict(dict(p='own', m='', n=''), **r))
    own = ev("(payers()[0]||{}).id||''")
    if not own: put(id='own', t='payer', n='Darvin', p='', o=1); own = ev("(payers()[0]||{}).id")
    if not ev("sites(true).length"): put(id='s1', t='site', n='TEST Site')
    s = ev("sites(true)[0].id")
    for i, n in (('zK', 'TEST Krishna Traders'), ('zL', 'TEST Laxmi Steel'), ('zM', 'TEST Mahakali Quarry')): put(id=i, t='party', n=n, k='vendor', ph='')
    def wipe(): ev("()=>{for(const r of [...S.rec.values()]) if(['pay','bill','exp','inc','xfer'].includes(r.t)&&!r.x) S.rec.delete(r.id)}"); ev("()=>{delete S.meta.mub}")
    n = [0]
    def pay(d, a, pt='zK', m='bank', note='', t='pay', id=None):
        n[0] += 1; i = id or 'q%d' % n[0]; put(id=i, t=t, s=s, pt=pt, d=d, a=a, p=own, m=m, n=note); return i
    def shot(k):
        if not SHOT: return
        for w, h in ((360, 740), (390, 844)):
            pg.set_viewport_size({'width': w, 'height': h}); pg.wait_for_timeout(250); pg.screenshot(path='%s/%s-%d.png' % (SHOT, k, w))
        pg.set_viewport_size({'width': 360, 'height': 740})

    # ---------- the party's statement
    def stm(text):
        ev("closeAllSheets()"); ev("MO.open('stm')"); pg.set_input_files('#mt-f-stm', f('stm.csv', text)); pg.wait_for_function("!MT.stm.busy&&(MT.stm.rows||MT.stm.err)")
        ev("()=>{MT.stm.pid='zK';MT.stm.open.hit=true;mtDraw('stm')}")
        return ev("""()=>[...document.querySelectorAll('#mt-r-stm [data-mt-sec] .bk-l')].map(l=>({sec:l.closest('[data-mt-sec]').dataset.mtSec, who:l.querySelector('.bk-a b').innerText, amt:l.querySelector('.bk-a .num').innerText.replace(/[^\\d.]/g,''), sub:(l.querySelector('.bk-s')||{}).innerText||'', note:!!l.querySelector('[data-of="stm:note"]')}))""")
    H = 'Krishna Traders\nLedger Account of TEST\nDate,Particulars,Vch Type,Vch No.,Debit,Credit,Balance\n'
    by = lambda L, a, sec='theirs': [x for x in L if x['sec'] == sec and x['amt'] == a]
    pay('2026-11-05', 118000, t='bill'); pay('2026-11-20', 47200, t='bill'); pay('2026-11-08', 100000)
    L = stm(H + '01-11-2026,Opening Balance,,,25000,,25000 Dr\n05-11-2026,To Sales,Sales,K/101,118000,,143000 Dr\n08-11-2026,By HDFC Bank,Receipt,R-9,,100000,43000 Dr\n20-11-2026,To Sales,Sales,K/109,47200,,90200 Dr\n25-11-2026,To HDFC Bank cheque returned,Journal,J-1,20000,,110200 Dr\n28-11-2026,By Rate difference,Credit Note,CN-1,,11800,98400 Dr\n30-11-2026,Closing Balance,,,,98400,\n')
    x = by(L, '20000'); ck('returned cheque: own title, no button', len(x) == 1 and 'Cheque પાછો આવ્યો' in x[0]['who'] and not x[0]['note'], x)
    x = by(L, '11800'); ck('credit note: own title, no button', len(x) == 1 and 'Credit note' in x[0]['who'] and 'ચુકવણી નથી' in x[0]['who'] and not x[0]['note'], x)
    ck('the sums of the statement as before', ev("()=>{const r=MT.stm.res;return [r.his,r.our,r.diff,r.expl,r.left,r.theirs.length,r.hit.length]}") == [98400, 65200, 33200, 8200, 25000, 2, 3], ev("()=>{const r=MT.stm.res;return [r.his,r.our,r.diff,r.expl,r.left]}"))
    shot('stm')
    rows = [ # particulars, type, no, debit, credit, words of the title ('' = a plain line with the button)
        ('By Discount Allowed', 'Journal', 'J1', '', 101, 'Discount'), ('By Sales Return', 'Credit Note', 'C2', '', 102, 'માલ પાછો'), ('To Cheque bounced 001234', 'Payment', 'P1', 103, '', 'Cheque પાછો'),
        ('Chq dishonoured', 'Journal', 'J2', 104, '', 'Cheque પાછો'), ('To Freight', 'Debit Note', 'D1', 105, '', 'Debit note'), ('By Freight', 'Journal', 'J3', '', 106, 'Journal'),
        ('By Cement', 'Cr. Note', 'C4', '', 107, 'Credit note'), ('ભાવ ફેર', '', '', '', 108, 'rate difference'), ('ચેક પાછો આવ્યો', '', '', 109, '', 'Cheque પાછો'), ('વટાવ', '', '', '', 110, 'Discount'),
        ('Goods returned bill 12', '', '', '', 111, 'માલ પાછો'), ('To Cheque return charges', 'Journal', 'J4', 112, '', 'charge'), ('Balance adjusted', '', 'CN-7', '', 113, 'Credit note'),
        ('To Sales', 'Sales', 'S1', 201, '', ''), ('By HDFC Bank', 'Receipt', 'R1', '', 202, ''), ('By Bank received after discount', 'Receipt', 'R2', '', 203, ''), ('To Sales less discount 5%', 'Sales', 'S2', 204, '', ''),
        ('By Cheque 001234', 'Receipt', 'R3', '', 205, ''), ('Bill 1802 less discount', '', '', 206, '', ''), ('NEFT received', '', '', '', 207, '')]
    L = stm(H + ''.join('%02d-12-2026,%s,%s,%s,%s,%s,\n' % (1 + i, a, t, no, d, cr) for i, (a, t, no, d, cr, _) in enumerate(rows)))
    for a, t, no, d, cr, w in rows:
        x = by(L, str(d or cr)); y = x[0] if len(x) == 1 else {}
        ck('line "%s" [%s]' % (a, t), y and (w in y['who'] and not y['note'] if w else y['note'] and y['who'] in ('એમનું બિલ', 'એમને મળ્યા')), x or L)
    k = ev("MT.stm.res.theirs.findIndex(x=>x.cr===202)"); ev("(k)=>[...document.querySelectorAll('[data-of=\"stm:note\"]')].find(b=>b.dataset.i===String(k)).click()", k)
    ck('a real payment still opens its form', ev("MT.lastTx.t+MT.lastTx.a") == 'pay202', ev("MT.lastTx"))
    # a credit note must not take the entry of a real payment of the same amount
    wipe(); pay('2026-12-02', 5000)
    L = stm(H + '02-12-2026,By Rate difference,Credit Note,CN-1,,5000,\n05-12-2026,By HDFC Bank,Receipt,R-1,,5000,\n')
    ck('the real payment takes the pair, the credit note is left over', len(by(L, '5000')) == 1 and 'Credit note' in by(L, '5000')[0]['who'] and by(L, '5000', 'hit')[0]['who'] == 'એમને મળ્યા', L)

    # ---------- the bank
    def bank(lines, head='Account Name :,TEST\nTxn Date,Value Date,Description,Ref No./Cheque No.,Debit,Credit,Balance\n'):
        ev("closeAllSheets()"); ev("sheetBank()"); ev("(x)=>{BKS.pid=x}", own)
        pg.set_input_files('#bk-f', f('bank.csv', head + ''.join('%s,%s,%s,%s,%s,%s,1\n' % (d, d, t, r, o, i) for d, t, r, o, i in lines))); pg.wait_for_function("BKS.rows||BKS.err")
        ev("()=>{BKS.open={extra:1,hit:1,near:1};bkDraw()}")
        return ev("()=>{const R=BKS.res,a=r=>r.dr||r.cr;return {hit:R.hit.map(x=>[a(x.row),x.row.d.slice(8),x.e.d.slice(8),x.e.id]),look:(R.look||[]).map(x=>[a(x.row),x.es.map(e=>e.id).sort(),x.why]),miss:R.miss.map(x=>a(x.row)),near:R.near.map(x=>a(x.row)),extra:R.extra.map(e=>e.id),mine:R.mine.length}}")
    note = lambda: ev("document.querySelectorAll('#bk-r [data-bk=\"note\"]').length")
    txt = lambda: ev("document.querySelector('#bk-r').innerText")
    wipe(); pay('2026-12-01', 77777, note='cheque 001234', id='q1'); pay('2026-12-05', 30000, 'zL', id='q2'); pay('2026-12-05', 20000, 'zM', id='q3'); pay('2026-12-11', 5555, id='q4'); pay('2026-12-07', 5555, id='q5')
    R = bank([('05/12/2026', 'BULK NEFT TWO PARTIES', 'N1', 50000, ''), ('09/12/2026', 'CHQ PAID-CTS-KRISHNA TRADERS', '001234', 77777, ''), ('10/12/2026', 'NEFT KRISHNA TRADERS A', 'X1', 5555, ''), ('11/12/2026', 'NEFT KRISHNA TRADERS B', 'X2', 5555, '')])
    ck('auditor: cheque under look', [77777, ['q1'], 'no'] in R['look'], R); ck('auditor: 50,000 = 30,000 + 20,000 under look', [50000, ['q2', 'q3'], 'sum'] in R['look'], R)
    ck('auditor: both 5,555 pair, in date order', sorted(R['hit']) == [[5555, '10', '07', 'q5'], [5555, '11', '11', 'q4']], R)
    ck('auditor: nothing missing, nothing extra, no one-tap entry', not R['miss'] and not R['extra'] and note() == 0, R)
    t = txt(); ck('the entries are named on the screen', 'જોઈ લો' in t and '01 Dec' in t and '₹77,777' in t and 'Laxmi Steel' in t and 'Mahakali Quarry' in t, t)
    ck('not called all matched', '✔' not in t, t); shot('bank')
    ev("document.querySelector('#bk-r [data-l=\"look\"]')?.click()"); ck('a line under look can be called personal', ev("BKS.res.mine.length") == 1, ev("BKS.res.mine.length"))
    # cheque by the amount alone; 90 days; the other side; other numbers
    wipe(); pay('2026-09-15', 41000, id='a1'); pay('2026-08-01', 42000, id='a2'); pay('2026-11-25', 43000, t='inc', id='a3'); pay('2026-11-20', 44000, id='a4')
    R = bank([('10/12/2026', 'CTS CLG MAHAVIR', '000111', 41000, ''), ('10/12/2026', 'CHQ PAID X', '000112', 42000, ''), ('10/12/2026', 'CHQ PAID Y', '000113', 43000, ''), ('10/12/2026', 'NEFT KRISHNA', 'X9', 44000, '')])
    ck('cheque: exact amount 86 days back is shown', R['look'] == [[41000, ['a1'], 'amt']], R); ck('131 days back, the other side, and a NEFT 20 days late stay missing', sorted(R['miss']) == [42000, 43000, 44000], R)
    # a number read from the narration, and one cheque for two entries
    wipe(); pay('2026-11-10', 60000, 'zL', note='chq no 456789', id='b1'); pay('2026-11-10', 15000, 'zM', note='chq 456789', id='b2'); pay('2026-11-12', 9000, note='cheque 777', id='b3')
    R = bank([('10/12/2026', 'CHQ PAID 456789 LAXMI', '', 75000, ''), ('11/12/2026', 'BY CLG', '000777', 9500, '')])
    ck('one cheque, two entries with its number', [75000, ['b1', 'b2'], 'no'] in R['look'], R); ck('same number, other amount: look', [9500, ['b3'], 'no'] in R['look'] and 'રકમ જુદી' in txt(), R)
    # the entry with the cheque number is not taken by a NEFT of the same amount
    wipe(); pay('2026-12-02', 50000, note='cheque 101101', id='c1')
    R = bank([('03/12/2026', 'NEFT SOMEONE', 'N7', 50000, ''), ('12/12/2026', 'CHQ PAID', '101101', 50000, '')])
    ck('the entry is kept for its cheque', R['look'] == [[50000, ['c1'], 'no']] and R['miss'] == [50000] and not R['hit'], R)
    # two cheques of one amount, one entry: neither line gets a one-tap entry
    wipe(); pay('2026-11-25', 8800, id='d1'); R = bank([('09/12/2026', 'CHQ PAID A', '000201', 8800, ''), ('10/12/2026', 'CHQ PAID B', '000202', 8800, '')])
    ck('two cheque lines, one entry: both under look', len(R['look']) == 2 and note() == 0, R)
    # sums: three entries; two and three lines for one entry; not another day, not the other side
    wipe(); [pay('2026-12-05', a, id='e%d' % a) for a in (1000, 2000, 4000)]; R = bank([('06/12/2026', 'IMPS BULK', 'Z', 7000, '')]); ck('three entries of a day', R['look'] == [[7000, ['e1000', 'e2000', 'e4000'], 'sum']] and not R['extra'], R)
    wipe(); pay('2026-12-05', 90000, id='g1'); R = bank([('05/12/2026', 'NEFT P1', 'Z1', 40000, ''), ('05/12/2026', 'NEFT P2', 'Z2', 30000, ''), ('05/12/2026', 'NEFT P3', 'Z3', 20000, '')])
    ck('three lines for one entry', len(R['look']) == 3 and all(x[1:] == [['g1'], 'split'] for x in R['look']) and not R['miss'] and not R['extra'], R); shot('split')
    wipe(); pay('2026-12-05', 1000, id='h1'); pay('2026-12-06', 2000, id='h2'); pay('2026-12-05', 2000, t='inc', id='h3'); R = bank([('05/12/2026', 'NEFT Q', 'Z', 3000, '')]); ck('entries of two days or two sides are no sum', R['miss'] == [3000] and not R['look'], R)
    # what was right stays right
    wipe(); pay('2026-12-05', 700, m='cash'); pay('2026-12-06', 900, id='i1'); pay('2026-12-09', 650, id='i2'); R = bank([('05/12/2026', 'UPI/1/A', 'U', 700, ''), ('07/12/2026', 'UPI/1/B', 'U', 900, ''), ('10/12/2026', 'UPI/1/C', 'U', 333, '')])
    ck('cash, hit, missing and extra as before', R['near'] == [700] and [h[0] for h in R['hit']] == [900] and R['miss'] == [333] and R['extra'] == ['i2'] and note() == 1, R)
    wipe(); pay('2026-12-06', 1200, 'zL', id='j1'); pay('2026-12-05', 1200, 'zK', id='j2'); R = bank([('05/12/2026', 'NEFT LAXMI STEEL', 'U1', 1200, ''), ('06/12/2026', 'NEFT KRISHNA TRADERS', 'U2', 1200, '')])
    ck('names still win over dates', sorted((h[1], h[3]) for h in R['hit']) == [('05', 'j1'), ('06', 'j2')], R)
    # a big book: quick enough
    wipe(); ev("(a)=>{for(let i=0;i<1500;i++){const d='2026-12-'+String(1+i%20).padStart(2,'0');S.rec.set('k'+i,{id:'k'+i,t:'pay',s:a[0],pt:'zK',d,a:1000+i*7,p:a[1],m:'bank',n:'',u:1})}}", [s, own])
    t0 = time.time(); R = bank([('%02d/12/2026' % (1 + i % 20), 'NEFT N%d' % i, 'V', 20001 + i * 3, '') for i in range(300)]); dt = time.time() - t0
    ck('300 lines against 1,500 entries under 4 s', dt < 4, dt); print('big book: %.1f s' % dt)
    ck('no script error', not errs, errs); b.close()
print('%d checks passed' % ok + (', %d FAILED' % bad if bad else '')); sys.exit(1 if bad else 0)
