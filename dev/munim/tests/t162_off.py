# t162_off.py <build folder> [folder for pictures] : office tools of 1.6.2. The words 26AS / Form 168, one item and many, a statement's bill whose
# entry has no bill number, the RA bill (empty tender %, mobilisation advance, labour cess on the amount with GST, paise on the measurement
# sheet), a half month of defect liability. What a 1.6.1 phone would make of a bill saved here is worked out by its own two lines (old()).
import sys, os, json, time, datetime, tempfile
from playwright.sync_api import sync_playwright
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE); sys.dont_write_bytecode = True
import stub, openpyxl
DIST = sys.argv[1]; SHOT = sys.argv[2] if len(sys.argv) > 2 else ''
IST = datetime.timezone(datetime.timedelta(hours=5, minutes=30)); TMP = tempfile.mkdtemp(); good = bad = 0
def ck(name, c, got=''):
    global good, bad
    try: c = c() if callable(c) else c
    except Exception as e: c, got = False, repr(e)[:300]
    if c: good += 1
    else: bad += 1; print('FAIL', name, '|', str(got)[:500], flush=True)
def block(name, f):
    try: f()
    except Exception as e: ck(name + ': runs to its end', False, repr(e)[:300])
def fil(n, t): p = os.path.join(TMP, n); open(p, 'w', encoding='utf-8').write(t); return p
with sync_playwright() as p:
    NOW = datetime.datetime(2026, 12, 23, 10, 30, tzinfo=IST); stub.CLOCK[0] = int(NOW.timestamp() * 1000) - int(time.time() * 1000)
    b = stub.chrome(p); srv, U = stub.start(DIST, stub.Sheet('mud', []))
    c = b.new_context(viewport={'width': 360, 'height': 740}, timezone_id='Asia/Kolkata', locale='en-IN', has_touch=True, is_mobile=True, service_workers='block')
    pg = c.new_page(); ev = pg.evaluate; errs = []; pg.on('pageerror', lambda e: errs.append(str(e)[:300]))
    pg.on('console', lambda m: errs.append(m.text[:300]) if m.type == 'error' and 'munim' in m.text else None)
    pg.add_init_script("localStorage.setItem('mj3', JSON.stringify({set:{wel:'off'}}))"); pg.clock.set_system_time(NOW)
    pg.goto(U + '/index.html'); pg.wait_for_function("typeof S!=='undefined' && S.loaded"); ev("typeof mjwEnd==='function'&&mjwEnd()"); ev("closeAllSheets()")
    put = lambda **r: ev("(r)=>{putLocal(r)}", dict(dict(p='own', m='', n=''), **r))
    if not ev("(payers()[0]||{}).id||''"): put(id='own', t='payer', n='Darvin', p='', o=1)
    own = ev("payers()[0].id")
    if not ev("sites(true).length"): put(id='s1', t='site', n='TEST Site')
    s = ev("sites(true)[0].id"); ev("(x)=>setSite(x)", s)
    put(id='zJ', t='party', n='TEST Jay Cement Depot', k='vendor', ph=''); put(id='zC', t='party', n='TEST GETCO', k='client', ph='')
    def shot(k, sel=None):
        if not SHOT: return
        for w, h in ((360, 740), (390, 844)):
            pg.set_viewport_size({'width': w, 'height': h}); pg.wait_for_timeout(300)
            if sel: ev("(q)=>{const e=document.querySelector(q);e&&e.scrollIntoView({block:'center'})}", sel); pg.wait_for_timeout(150)
            pg.screenshot(path='%s/%s-%d.png' % (SHOT, k, w))
        pg.set_viewport_size({'width': 360, 'height': 740})
    text = lambda q: ev("(q)=>{const e=document.querySelector(q);return e?e.innerText:''}", q)
    body = lambda: ev("topSheet()?topSheet().innerText:''")
    setv = lambda i, v: ev("([i,v])=>{const e=document.getElementById(i); if(!e) throw new Error('no '+i); e.value=v; e.dispatchEvent(new Event('input',{bubbles:true})); e.dispatchEvent(new Event('change',{bubbles:true}));}", [i, str(v)])
    of = lambda a, v=None: ev("([a,v])=>{const q=[...topSheet().querySelectorAll('[data-of=\"'+a+'\"]')].filter(b=>v===null||b.dataset.v===v); if(!q.length) throw new Error('no button '+a); q[0].click();}", [a, v])
    def opn(t): ev("closeAllSheets()"); ev("(t)=>MO.open(t)", t)

    # ---------- 1. 26AS / Form 168
    def as26(y, d):
        T = ['File Creation Date^Permanent Account Number (PAN)^Financial Year^Assessment Year^Name of Assessee', '14-12-2026^ABCDE1234F^%d-%d^%d-%d^TEST' % (y, y + 1, y + 1, y + 2), 'Sr. No.^Name of Deductor^TAN of Deductor^Total Amount Paid/Credited^Total Tax Deducted^Total TDS Deposited', '1^GETCO^AHMG12345A^1^1^1', '^Sr. No.^Section^Transaction Date^Status of Booking^Date of Booking^Remarks^Amount Paid/Credited^Tax Deducted^TDS Deposited', '^1^194C^%s^F^%s^-^50000^1000^1000' % (d, d)]
        opn('t26'); pg.set_input_files('#mt-f-t26', fil('a.txt', '\r\n'.join(T))); pg.wait_for_function("!MT.t26.busy&&(MT.t26.rows||MT.t26.err)"); pg.wait_for_timeout(80); return body()
    def t1():
        opn('t26'); B = body(); ck('1 title and first words name both', 'TDS મેળ (26AS / Form 168)' in B and 'Form 26AS / Form 168 ની text કે Excel' in B and 'Tax year 2026-27 થી 26AS નું નામ Form 168 છે' in B, B); shot('t26-empty')
        put(id='i1', t='inc', s=s, d='2026-05-10', a=49000, pt='zC', dd=dict(tds=700)); put(id='i2', t='inc', s=s, d='2025-05-10', a=49000, pt='zC', dd=dict(tds=700))
        B = as26(2026, '03-Dec-2026'); ck('1 file of 2026-27: tax year, both names', all(x in B for x in ('Tax year 2026-27', 'TDS 26AS / 168 માં', 'ચોપડે કપાયો, 26AS / 168 માં નથી', '26AS / 168 માં છે, ચોપડે નથી')) and 'FY 2026-27' not in B, B); shot('t26-new', '#mt-t26-kv')
        B = as26(2025, '03-Dec-2025'); ck('1 file of 2025-26: as before', 'FY 2025-26' in B and 'TDS 26AS માં' in B and 'ચોપડે કપાયો, 26AS માં નથી' in B and 'Tax year 2025' not in B, B)
        ck('1 a wrong file: both names', '26AS / Form 168' in ev("mtWhy('t26',{why:'no-26as'},'x','x.txt')"))
        rx = lambda t: ev("(t)=>MO.get('t26').say.test(t)", t); ck('1 said: "form 168 મેળ", "ફોર્મ 168 મેળવો", "26as મેળ"', rx('form 168 મેળ') and rx('ફોર્મ 168 મેળવો') and rx('26as મેળ')); ck('1 "168 મેળ" leads to it too (the answers\' router of 1.6.2); "168 થેલી સિમેન્ટ" and "168 આપ્યા" do not', rx('168 મેળ') and not rx('168 થેલી સિમેન્ટ') and not rx('168 આપ્યા'))
        ev("()=>{for(const i of ['i1','i2'])S.rec.delete(i)}")
    block('1', t1)

    # ---------- 2. one item and many
    H = ['Item No', 'Description', 'Qty', 'Unit', 'Rate', 'Amount']
    def load(rows):
        f = os.path.join(TMP, 'b.xlsx'); w = openpyxl.Workbook(); [w.active.append(r) for r in [H] + rows]; w.save(f); opn('boq'); pg.set_input_files('#bq-file', f); pg.wait_for_selector('#bq-imp', timeout=8000); return text('#bq-imp')
    def t2():
        T = load([[1, 'PCC 1:4:8', 10, 'Cum', 5000, 50000], [2, 'Rate only thing', None, 'Cum', 750, None]]); ck('2 one: "1 item rate only છે"', '1 item rate only છે (જથ્થો લખ્યો નથી): સાથે રાખી છે' in T and '1 items' not in T, T); shot('boq-one', '#bq-imp .bq-warn')
        T = load([[1, 'PCC 1:4:8', 10, 'Cum', 5000, 50000], [2, 'Rate only thing', None, 'Cum', 750, None], [3, 'Another', None, 'Cum', 50, None]]); ck('2 many: "2 items rate only છે"', '2 items rate only છે' in T, T)
        load([[1, 'PCC 1:4:8', 10, 'Cum', 5000, 50000]]); of('boq:impok'); B = body(); ck('2 a BOQ of one item', '1 item ·' in B and '1 items' not in B, B)
        ck('2 the tile too', ev("MO.get('boq').sub()").startswith('1 item ·'), ev("MO.get('boq').sub()"))
    block('2', t2)

    # ---------- 3. the party's statement
    n = [0]
    def wipe(): ev("()=>{closeAllSheets();for(const r of [...S.rec.values()]) if(['pay','bill'].includes(r.t)) S.rec.delete(r.id)}")
    def bill(d, a, note='', t='bill', **k): n[0] += 1; put(id='q%d' % n[0], t=t, s=s, pt='zJ', d=d, a=a, p=own, m='bank', n=note, **k); return 'q%d' % n[0]
    def stm(rows):
        opn('stm'); pg.set_input_files('#mt-f-stm', fil('s.csv', 'JAY CEMENT DEPOT\nLedger Account of TEST\nDate,Particulars,Vch Type,Vch No.,Debit,Credit,Balance\n' + '\n'.join(rows) + '\n')); pg.wait_for_function("!MT.stm.busy&&(MT.stm.rows||MT.stm.err)")
        ev("()=>{MT.stm.pid='zJ';MT.stm.open.hit=true;mtDraw('stm')}")
        return ev("()=>{const q=(k)=>[...document.querySelectorAll('#mt-r-stm [data-mt-sec=\"'+k+'\"] .bk-l')].map(e=>e.innerText.replace(/\\n/g,' | ')),r=MT.stm.res;return {theirs:q('theirs'),look:q('look'),ours:q('ours'),hit:q('hit'),offer:[...document.querySelectorAll('#mt-r-stm .bk-b button')].filter(b=>b.innerText==='નોંધો').length,sum:[r.his,r.our,r.diff,r.expl,r.left]}}")
    J = ['22-11-2026,To Sales,Sales,JC/846,318600,,', ',Closing Balance,,,,318600,']
    def t3():
        wipe(); bill('2026-11-22', 270000); R = stm(J); L = (R['theirs'] or [''])[0]
        ck('3 no one-tap entry', R['offer'] == 0 and len(R['theirs']) == 1, R); ck('3 the likely entry stands there', 'આ જ બિલ હોઈ શકે: 22 Nov · ₹2,70,000' in L and 'જોઈ લો' in L and 'નવું ન નોંધો' in L, L)
        ck('3 our entry is not called missing for sure', lambda: 'ઉપર “જોઈ લો” વાળું બિલ આ જ હોઈ શકે' in R['ours'][0], R['ours']); ck('3 the sums as before', R['sum'] == [318600, 270000, 48600, 48600, 0], R['sum']); shot('stm-may', '[data-mt-sec=theirs]')
        k = ev("S.rec.size"); ev("()=>{MT.lastTx=null;document.querySelector('#mt-r-stm [data-of=\"stm:note\"]').click()}"); pg.wait_for_timeout(200)
        ck('3 the tap opens that entry, not a new one', ev("MT.lastTx===null") and ev("S.rec.size") == k and ev("topSheet().innerText.includes('2,70,000')||[...topSheet().querySelectorAll('input')].some(e=>e.value.replace(/,/g,'')==='270000')"), body()[:300])
        for nt, kw, w in (('truck GJ-02-1234', {}, 0), ('500 થેલી', {}, 0), ('cement 50 bag', {}, 0), ('', dict(ch='77'), 0), ('બિલ નં. 845', {}, 1), ('Bill JC/845', {}, 1), ('JC/845', {}, 1), ('845', {}, 1), ('', dict(bn='JC/845'), 1)):
            wipe(); bill('2026-11-20', 270000, nt, **kw); R = stm(J); ck('3 entry with "%s" %s: %s' % (nt, kw or '', 'another bill, offered' if w else 'look'), R['offer'] == w, R)
        wipe(); bill('2026-11-05', 270000); R = stm(J); ck('3 an entry 17 days away: offered as before', R['offer'] == 1, R)
        wipe(); bill('2026-11-25', 270000); bill('2026-11-21', 9000); R = stm(J); L = R['theirs'][0]; ck('3 two likely entries, nearest day first, a button for each', L.find('₹9,000') < L.find('₹2,70,000') and L.count('જોઈ લો') == 2 and R['offer'] == 0, L); shot('stm-two', '[data-mt-sec=theirs]')
        wipe(); bill('2026-11-22', 100); R = stm(['22-11-2026,To Sales,Sales,JC/1,100,,', '23-11-2026,To Sales,Sales,JC/2,500,,']); ck('3 an entry that is already matched is nobody else\'s', R['offer'] == 1 and len(R['hit']) == 1, R)
        wipe(); bill('2026-11-22', 270000); R = stm(['22-11-2026,By Bank,Receipt,R1,,5000,']); ck('3 a payment of his is offered as before', R['offer'] == 1, R)
        wipe(); bill('2026-11-22', 300, 'JC/846'); R = stm(J); ck('3 the same number: under look as in 1.6.1', len(R['look']) == 1 and R['offer'] == 0, R); wipe()
    block('3', t3)

    # ---------- 4, 5. the RA bill
    item = lambda k, no, q, r: dict(key=k, no=no, desc='Item ' + no, par='', unit='Cum', qty=q, rate=r, amount=round(q * r, 2))
    def fresh(items=None, **job):
        ev("()=>{closeAllSheets();for(const k of ['bq','ra','job'])for(const r of mudAll(k))mudDel(r.id)}"); ev("([s,b])=>boqSave(s,b)", [s, items or [item('i1', '1', 100, 5000), item('i2', '2', 50, 8000)]])
        ev("([s,v])=>mudPut('job',v,{s})", [s, dict(dict(name='Work', cn='GETCO', tdsp=2), **job)])
    sav = lambda v, d='2026-12-01': ev("([s,v,d])=>mudPut('ra',v,{s,d})", [s, v, d])
    calc = lambda i=-1: ev("([s,i])=>raCalc(s,raList(s).slice(i)[0])", [s, i]); ded = lambda: ev("(s)=>raList(s).slice(-1)[0].v.ded", s)
    r2 = lambda x: int(abs(x) * 100 + .5 + 1e-7) / 100
    def old(c, d):
        """H of 1.6.1 for the deductions `d` as they are saved: it knows cessp and oth only."""
        return round(c['G'] - (r2(c['E'] * d.get('tdsp', 0) / 100) + (r2(c['E'] * .02) if d.get('gtds') else 0) + r2(c['E'] * d.get('retp', 0) / 100) + r2(c['E'] * d.get('cessp', 0) / 100) + (d.get('roy') or 0) + (d.get('oth') or 0)))
    def t4():
        # bills saved by 1.6.1 (the figures are 1.6.1's own)
        fresh(pct=-12.5, retp=5); sav(dict(no=1, q=dict(i1=40.25, i2=10.125), rt=dict(i1=5000, i2=8000), pct=-12.5, gstp=18, ded=dict(tdsp=2, gtds=True, retp=5, cessp=1, roy=1234.56, oth=500.5)))
        sav(dict(no=2, q=dict(i1=60.5, i2=10.125), pct=None, gstp=None, ded=dict(tdsp=None, gtds=False, retp=0, cessp=0, roy=0, oth=None)), '2026-12-10')
        K = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'tds', 'gtds', 'ret', 'cess', 'roy', 'oth', 'K', 'H', 'cessp']
        got = [[calc(i)[k] for k in K] for i in (0, 1)]
        ck('4 bills of 1.6.1: every figure the same', got == [[282250, -35281.25, 246968.75, 0, 246968.75, 44454.38, 291423.13, 4939.38, 4939.38, 12348.44, 2469.69, 1234.56, 500.5, 26431.95, 264991, 1], [383500, -47937.5, 335562.5, 246968.75, 88593.75, 15946.88, 104540.63, 1771.88, 0, 0, 0, 0, 0, 1771.88, 102769, 0]], got)
        # A4-26
        fresh(pct=-10); opn('ra'); of('ra:new'); setv('raq-i1', 10); ck('A4-26 the % typed: no more words', 'કામની વિગત પ્રમાણે' not in text('#ra-kv')); setv('rad-pct', '')
        ck('A4-26 emptied: the box and the sum say which % applies', ev("document.querySelector('#rad-pct').placeholder") == '-10' and 'Tender -10% (ખાનું ખાલી: કામની વિગત પ્રમાણે)' in text('#ra-kv'), text('#ra-kv')); shot('ra-pct', '#ra-kv')
        setv('rad-pct', '0'); ck('A4-26 0 typed: no %', 'Tender 0%' in text('#ra-kv') and ev("raCalc(RA.site,RA.ed).C") == 50000)
        # A4-21, the % on every item is said where an item is written
        opn('boq'); of('boq:add'); ck('A4-21 the item form says it', 'RA બિલમાં આ ભાવ પર પણ tender -10% લાગશે' in text('#bq-ed'), text('#bq-ed')); shot('boq-item', '#bq-ed')
        fresh(); opn('boq'); of('boq:add'); ck('A4-21 no % in the job: no line', 'લાગશે' not in text('#bq-ed'))
        # A4-21, mobilisation advance
        opn('ra'); of('ra:new'); setv('raq-i1', 20); setv('rad-oth', '500'); setv('rad-mob', '10000'); T = text('#ra-kv'); ck('A4-21 a line of its own', 'Mobilisation advance' in T and '-₹10,000' in T and '-₹500' in T, T); shot('ra-form', '#rad-mob'); shot('ra-sum', '#ra-kv')
        of('ra:save'); C = calc(); ck('A4-21 net payable', C['H'] == 118000 - 2000 - 10500 == old(C, ded()), (C['H'], ded())); ck('A4-21 saved so that 1.6.1 reads the same sum', ded().get('oth') == 10500 and ded().get('mob') == 10000, ded())
        ck('A4-21 the boxes after the save', ev("[document.querySelector('#rad-mob').value,document.querySelector('#rad-oth').value]") == ['10000', '500'])
        setv('rad-mob', '12x'); ck('A4-21 a figure that cannot be read changes nothing', ev("RA.ed.ded.oth") == 10500); of('ra:save'); ck('A4-21 … and is not saved', ded()['oth'] == 10500); setv('rad-mob', '10000')
        P = str(ev("raDocAbs()")); ck('A4-21 on the paper', 'Less recovery of mobilisation advance' in P and 'Less other deductions' in P, P[-900:])
        of('ra:inc'); ck('A4-21 the income form gets the whole', ev("[...topSheet().querySelectorAll('input')].some(e=>e.value.replace(/,/g,'')==='10500')")); 
        ev("(s)=>{const r=raList(s)[0];mudPut('ra',Object.assign({},r.v,{ded:Object.assign({},r.v.ded,{oth:300})}),{id:r.id,s,d:r.d})}", s); C = calc(); ck('A4-21 1.6.1 made the total smaller: its total counts', C['oth'] == 300 and C['mob'] == 300 and C['H'] == 118000 - 2300, C['H'])
        opn('ra'); of('ra:new'); ck('A4-21 the next bill starts without it', ev("[RA.ed.ded.oth,RA.ed.ded.mob||0]") == [0, 0])
        setv('raq-i1', 30); setv('rad-mob', '5'); setv('rad-mob', ''); of('ra:save'); ck('A4-21 emptied again: nothing left in the bill', 'mob' not in ded() and 'cessg' not in ded() and ded()['oth'] == 0, ded())
    block('4', t4)
    def t5():
        fresh(); opn('ra'); of('ra:new'); setv('raq-i1', 20); of('ra:cess1'); ck('5 as before: 1% of the taxable amount', ev("raCalc(RA.site,RA.ed).cess") == 1000 and 'બંધ' in text('#ra-cessg'), text('#ra-kv'))
        of('ra:cessg'); T = text('#ra-kv'); ck('5 chosen: 1% of the amount with GST, said so', ev("raCalc(RA.site,RA.ed).cess") == 1180 and 'Labour cess 1% (GST સાથેની રકમ પર)' in T, T); ck('5 the box still says 1', ev("document.querySelector('#rad-cessp').value") == '1'); shot('ra-cess', '#ra-cessg')
        setv('rad-gstp', '12'); ck('5 GST % changed: follows', ev("raCalc(RA.site,RA.ed).cess") == 1120, ev("raCalc(RA.site,RA.ed).cess")); setv('rad-gstp', '18'); setv('rad-cessp', '1.5'); ck('5 % changed: follows', ev("raCalc(RA.site,RA.ed).cess") == 1770); setv('rad-cessp', '1')
        of('ra:save'); C = calc(); ck('5 saved; 1.6.1 reads the same net', C['cess'] == 1180 and C['H'] == 118000 - 2000 - 1180 == old(C, ded()), (C['H'], ded()))
        ck('5 on the paper', 'Less labour cess @ 1% of invoice total (G)' in str(ev("raDocAbs()"))); opn('ra'); of('ra:open', ev("(s)=>raList(s)[0].id", s)); ck('5 opened again: 1, on', ev("document.querySelector('#rad-cessp').value") == '1' and 'ચાલુ' in text('#ra-cessg') and not text('#ra-snap'))
        of('ra:home'); of('ra:new'); setv('raq-i1', 30); ck('5 the next bill has it too', ev("raCalc(RA.site,RA.ed).cess") == 590, ev("RA.ed.ded")); of('ra:cessg'); ck('5 switched off: 1% of the taxable amount', ev("raCalc(RA.site,RA.ed).cess") == 500 and ev("RA.ed.ded.cessp") == 1 and ev("document.querySelector('#rad-cessp').value") == '1')
        ev("(s)=>{const r=raList(s)[0];mudPut('ra',Object.assign({},r.v,{ded:Object.assign({},r.v.ded,{cessp:2})}),{id:r.id,s,d:r.d})}", s); C = calc(0); ck('5 1.6.1 wrote another %: that counts, on the taxable amount', C['cess'] == 2000 and C['cessp'] == 2 and not C.get('cessg'), C['cess'])
        ck('5 40 amounts: 1.6.1 is within a paisa', ev("()=>{let m=0;for(let i=1;i<=40;i++){const x={no:1,q:{i1:i*1.237},pct:-7.35,gstp:18,ded:{tdsp:0,cessp:1.18,cessg:1}},a=raCalc(RA.site,{v:x,id:'z',d:''},61);m=Math.max(m,Math.abs(a.cess-Math.round(a.E*1.18)/100))}return m}") <= 0.0101)
    block('5', t5)
    def t27():
        fresh([item('i1', '1', 100, 3.33), item('i2', '2', 100, 7.77)]); sav(dict(no=1, q=dict(i1=0.5, i2=0.5), rt=dict(i1=3.33, i2=7.77), pct=0, gstp=18, ded=dict(tdsp=2))); sav(dict(no=2, q=dict(i1=1, i2=1), rt=dict(i1=3.33, i2=7.77), pct=0, gstp=18, ded=dict(tdsp=2)), '2026-12-10')
        opn('ra'); of('ra:open', ev("(s)=>raList(s)[1].id", s)); D = str(ev("raDocMb()")); C = calc(); ck('A4-27 the measurement sheet explains its paise', 'By the abstract (A of this bill less A of the previous bill): Rs. 5.54' in D and 'is the rounding of the items' in D, (D[-700:], C['A']))
        fresh(); sav(dict(no=1, q=dict(i1=10), pct=0, gstp=18, ded={})); opn('ra'); of('ra:open', ev("(s)=>raList(s)[0].id", s)); ck('A4-27 no difference: no line', 'By the abstract' not in str(ev("raDocMb()")))
    block('A4-27', t27)

    # ---------- A4-24
    def t24():
        for f in ('dtAddMonths', 'ltAddMonths'):
            got = ev("(f)=>[['2026-01-01',12],['2026-01-31',1],['2026-01-01',1.5],['2026-01-20',0.5],['2026-11-30',3],['2026-01-01',0]].map(a=>window.eval(f)(...a))", f)
            ck('A4-24 %s: whole months as before, a half is 15 days' % f, got == ['2027-01-01', '2026-02-28', '2026-02-16', '2026-02-04', '2027-02-28', ''], got)
    block('A4-24', t24)
    ck('no script error', not errs, errs); b.close()
print('%d checks passed' % good + (', %d FAILED' % bad if bad else '')); sys.exit(1 if bad else 0)
