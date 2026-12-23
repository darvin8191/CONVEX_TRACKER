# t161_ra.py <build dir> [<1.6.0 build dir>] [shots dir] : job, BOQ and RA bill of the office tools, the findings A4-10..14, 18, 20 of the 1.6.0 audit.
#   0.      three RA bills written by the 1.6.0 build: every figure of raCalc is the same here (compared page against page)
import sys, os, json, time, datetime, tempfile
from playwright.sync_api import sync_playwright
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE); sys.dont_write_bytecode = True
import stub, openpyxl
DIST = sys.argv[1]; OLD = sys.argv[2] if len(sys.argv) > 2 else os.environ.get('OLD_BUILD', ''); SHOTS = sys.argv[3] if len(sys.argv) > 3 else ''
if not os.path.isfile(os.path.join(OLD, 'index.html')): sys.exit('give the folder of a 1.6.0 build as the second argument, or in OLD_BUILD: these checks write papers with 1.6.0 and read them with this build')
IST = datetime.timezone(datetime.timedelta(hours=5, minutes=30)); NOW = datetime.datetime(2026, 12, 23, 10, 30, tzinfo=IST)
stub.CLOCK[0] = int(NOW.timestamp() * 1000) - int(time.time() * 1000)
SEED = json.load(open(os.path.join(HERE, 'seed.json'), encoding='utf-8')); TMP = tempfile.mkdtemp(); res = []
def ok(name, cond, detail=''):
    res.append(bool(cond)); print(('ok  ' if cond else 'BAD ') + name + ('' if cond else '   ' + str(detail)[:900]), flush=True)
def block(name, f):
    """A block that breaks (a button that 1.6.0 does not have) counts as one failed check; the next one starts clean."""
    try: f()
    except Exception as e: ok(name + ': block runs to its end', False, repr(e)[:500])
class P:
    def __init__(s, p, d):
        s.b = stub.chrome(p); srv, U = stub.start(d, stub.Sheet('mud', SEED))
        c = s.b.new_context(viewport={'width': 390, 'height': 844}, timezone_id='Asia/Kolkata', locale='en-IN', has_touch=True, is_mobile=True, service_workers='block')
        s.pg = c.new_page(); s.ev = s.pg.evaluate; s.errs = []; s.pg.on('pageerror', lambda e: s.errs.append(str(e)[:300]))
        s.pg.on('console', lambda m: s.errs.append(m.text[:300]) if m.type == 'error' and 'munim office' in m.text else None)
        s.pg.add_init_script("localStorage.setItem('mj3', JSON.stringify({set:{wel:'off'}}))"); s.pg.clock.set_system_time(NOW)
        s.pg.goto(U + '/index.html'); s.pg.wait_for_function("typeof S!=='undefined' && S.loaded"); s.ev("typeof mjwEnd==='function'&&mjwEnd()")
        s.ev("sheetCloud()"); s.pg.fill('#c-url', U + '/exec'); s.pg.fill('#c-key', stub.OWNER_KEY); s.pg.tap('[data-act="cloud-connect"]')
        s.pg.wait_for_function("Sync.state==='ok' && S.rec.size>2000", timeout=60000); s.pg.wait_for_timeout(300); s.ev("closeAllSheets()")
        s.site = s.ev("sites(true)[0].id"); s.ev("(x)=>setSite(x)", s.site)
        s.ev("""()=>{window.__set=(id,v)=>{const e=document.getElementById(id); if(!e) throw new Error('no '+id); e.value=v; e.dispatchEvent(new Event('input',{bubbles:true})); e.dispatchEvent(new Event('change',{bubbles:true}));};
          window.__of=(a,v)=>{const q=[...topSheet().querySelectorAll('[data-of="'+a+'"]')].filter(b=>v===undefined||b.dataset.v===v); if(!q.length) throw new Error('no button '+a+' '+v); q[0].click(); return q.length;};}""")
    def set(s, i, v): return s.ev("([i,v])=>__set(i,v)", [i, v])
    def of(s, a, v=None): return s.ev("([a,v])=>__of(a,v===null?undefined:v)", [a, v])
    def text(s, q): return s.ev("(q)=>{const e=document.querySelector(q);return e?e.innerText:''}", q) or ''
    def body(s): return s.ev("topSheet()?topSheet().innerText:''")
    def toast(s): return s.ev("(()=>{const t=document.querySelector('#toast,.toast'); return t?t.textContent:''})()")
    def clear(s): s.ev("()=>{closeAllSheets();for(const k of ['bq','ra','job','inv','firm'])for(const r of mudAll(k))mudDel(r.id); for(const t of document.querySelectorAll('#toast,.toast'))t.textContent=''}")
    def firm(s, pan='', gst=''): s.ev("([p,g])=>mudPut('firm',{n:'Test Firm',gstin:g,pan:p,def:true})", [pan, gst])
    def job(s, **v): s.ev("([s,v])=>{const o=mudOne('job',s);mudPut('job',v,{id:o?o.id:undefined,s})}", [s.site, v])
    def boq(s, items=None): s.ev("([s,b])=>boqSave(s,b)", [s.site, items or BOQ])
    def calc(s): return s.ev("(s)=>raList(s).map(r=>raCalc(s,r))", s.site)
    def n(s, k='ra'): return s.ev("([k,s])=>mudAll(k,s).length", [k, s.site])
    def new(s, q, **rad):
        """A new RA bill on the screen; saved (also when it asks)."""
        s.ev("MO.open('ra')") if not s.ev("!!document.querySelector('.ra-ov')") else None
        if s.ev("!!RA.ed"): s.of('ra:home')
        s.of('ra:new')
        for k, v in rad.items(): s.set('rad-' + k, str(v))
        for k, v in q.items(): s.set('raq-' + k, str(v))
        k = s.n(); s.of('ra:save')
        if s.n() == k and s.ev("!!document.querySelector('#ra-ask')"): s.of('ra:save')
    def open_ra(s, i):
        s.ev("closeAllSheets()"); s.ev("MO.open('ra')"); s.of('ra:open', s.ev("([s,i])=>raList(s)[i].id", [s.site, i]))
    def load(s, name, rows):
        f = os.path.join(TMP, name); w = openpyxl.Workbook()
        for r in rows: w.active.append(r)
        w.save(f); s.ev("closeAllSheets()"); s.ev("MO.open('boq')"); s.pg.set_input_files('#bq-file', f); s.pg.wait_for_selector('#bq-imp', timeout=8000)
    def shot(s, name, sel=None):
        if not SHOTS: return
        for w, h in ((360, 740), (390, 844)):
            s.pg.set_viewport_size({'width': w, 'height': h}); s.pg.wait_for_timeout(350)
            if sel: s.ev("(q)=>{const e=document.querySelector(q);e&&e.scrollIntoView({block:'center'})}", sel); s.pg.wait_for_timeout(100)
            s.pg.screenshot(path=os.path.join(SHOTS, '%s_%d.png' % (name, w)))
def item(k, no, desc, unit, q, r, **x): return dict(dict(key=k, no=no, desc=desc, par='', unit=unit, qty=q, rate=r, amount=round(q * r, 2)), **x)
BOQ = [item('i1', '1', 'PCC 1:4:8', 'Cum', 100, 5000), item('i2', '2', 'RCC M25', 'Cum', 50, 8000), item('i3', '3', 'Reinforcement steel', 'kg', 3333.375, 71.35)]
P100 = item('i1', '1', 'Backfill, rate per 100 cum', 'Cum', 350, 12000, amount=42000)
PROP, CO, G24, GP = 'ABCPE1234F', 'ABCCE1234F', '24ABCPE1234F1Z5', '24AAACP0252G1Z1'
KEYS = 'no d prevNo prevId pct gstp tdsp retp cessp gtdsOn A B C D E F G tds gtds ret cess roy oth K H up prevUp over overAmt bad'.split(); RK = 'key no desc unit boq rate prev upto this amt amtThis isBad isOver'.split()
same = lambda a, b: all(a.get(k) == b.get(k) for k in KEYS) and len(a['rows']) == len(b['rows']) and all(x.get(k) == y.get(k) for x, y in zip(a['rows'], b['rows']) for k in RK)
E = lambda A: [c['E'] for c in A.calc()]
with sync_playwright() as p:
    # ---------- 0. written by 1.6.0, read here
    O = P(p, OLD); O.firm(PROP, G24)
    O.job(name='66kV Test', cn='GETCO', cg='24AABCG4029R1ZB', pct=-12.5, retp=5); O.boq()   # no TDS % in the job
    O.new({'i1': 40, 'i2': 10.125}); O.new({'i1': 60.5, 'i3': 1000.333}, tdsp='', roy='1234.56'); O.new({'i2': 60, 'i3': 3400}, tdsp='1', cessp='1', oth='500.5')
    recs = O.ev("(s)=>S.rec.size&&['firm','job','bq','ra'].flatMap(k=>mudAll(k))", O.site); old = O.calc()
    old2 = O.ev("([s])=>{const b=boqItems(s);b[0].rate=5500;b[0].amount=550000;boqSave(s,b);return raList(s).map(r=>raCalc(s,r))}", [O.site]); O.b.close()
    A = P(p, DIST)
    def b0():
        A.clear(); A.ev("(l)=>l.forEach(r=>putLocal(r))", recs); now = A.calc()
        ok('three bills saved by 1.6.0 are here', len(now) == 3 and len(old) == 3, len(now))
        for a, b in zip(old, now): ok('RA-%s of 1.6.0: every figure and every row the same (E %s, H %s)' % (a['no'], a['E'], a['H']), same(a, b), [(k, a.get(k), b.get(k)) for k in KEYS if a.get(k) != b.get(k)])
        ok('a bill of 1.6.0 with an emptied TDS box still shows 2%', now[1]['tdsp'] == 2)
        A.ev("([s])=>{const b=boqItems(s);b[0].rate=5500;b[0].amount=550000;boqSave(s,b)}", [A.site]); ok('after a changed BOQ rate: still the same as 1.6.0', all(same(a, b) for a, b in zip(old2, A.calc())))
        for i in range(3):
            A.open_ra(i); ok('RA-%d of 1.6.0 opened: no line about changed totals' % (i + 1), not A.text('#ra-snap') and not A.text('#ra-per'))
        A.of('ra:save'); ok('the last one saved again without a change: no question, same sums', not A.text('#ra-ask') and same(dict(old2[2]), A.calc()[2]))
    block('0', b0)
    # ---------- A4-10 TDS %
    def b10():
        tds = lambda: A.ev("(s)=>raNewDraft(s).ded.tdsp", A.site)
        for pan, g, w in ((PROP, G24, 1), ('ABCHE1234F', '', 1), (CO, '', 2), ('', G24, 1), ('', '24ABCCE1234F1Z5', 2), ('', '', 2)):
            A.clear(); A.firm(pan, g); A.boq(); ok('A4-10 new bill, PAN %s GSTIN %s: TDS %s%%' % (pan or '-', g or '-', w), tds() == w, tds())
        H = 'Proprietor (PAN નો 4થો અક્ષર P) હોય તો TDS 1% થાય'
        A.ev("MO.open('ra')"); A.of('ra:new'); ok('A4-10 nothing known: the hint stands there', H in A.body()); A.shot('tds_hint', '#ra-tdsh')
        A.ev("([p])=>{const f=mudOne('firm');mudPut('firm',Object.assign({},f.v,{pan:p}),{id:f.id});topSheet().moRedraw()}", [PROP]); ok('A4-10 PAN written meanwhile: 1%, no hint', A.ev("RA.ed.ded.tdsp") == 1 and H not in A.body())
        A.set('rad-tdsp', ''); ok('A4-10 the box emptied on a new bill: 1%, not 2%', 'TDS 1%' in A.text('#ra-kv'), A.text('#ra-kv')[-200:])
        A.set('rad-tdsp', '1.5'); A.ev("topSheet().moRedraw()"); ok('A4-10 what he typed stays', A.ev("RA.ed.ded.tdsp") == 1.5)
        A.clear(); A.firm(PROP, G24); A.job(tdsp=2); A.boq(); ok('A4-10 the job says 2: 2', tds() == 2); A.job(tdsp=None)
        A.ev("(s)=>sheetJob(s)", A.site); ok('A4-10 job form: the placeholder is the default that applies (1)', A.ev("document.querySelector('#jb-tdsp').placeholder") == '1')
        A.ev("(s)=>mudPut('ra',{no:1,q:{i1:1},pct:0,gstp:18,ded:{tdsp:0.75}},{s,d:'2026-12-01'})", A.site); ok('A4-10 as the last bill of the site had it', tds() == 0.75)
    block('A4-10', b10)
    # ---------- A4-11
    def b11():
        A.clear(); A.firm(PROP, G24); A.boq(); d = A.ev("(s)=>raNewDraft(s).ded", A.site); ok('A4-11 the first bill starts as before', d['gtds'] is False and d['cessp'] == 0)
        A.ev("(s)=>mudPut('ra',{no:1,q:{i1:1},pct:0,gstp:18,ded:{tdsp:1,gtds:true,cessp:1,roy:55,oth:66}},{s,d:'2026-12-01'})", A.site); d = A.ev("(s)=>raNewDraft(s).ded", A.site)
        ok('A4-11 the next takes GST-TDS and cess, not royalty and other', d['gtds'] is True and d['cessp'] == 1 and d['roy'] == 0 and d['oth'] == 0, d)
    block('A4-11', b11)
    # ---------- A4-12
    def b12():
        A.clear(); A.firm(PROP, G24); A.boq(); A.new({'i1': 40, 'i2': 10}); A.of('ra:home'); A.of('ra:new'); A.set('raq-i1', '35'); A.set('raq-i2', '20'); A.of('ra:save')
        ok('A4-12 first tap: asked, not saved', A.n() == 1 and 'માપ પહેલાં કરતાં ઓછું છે. છતાં સાચવવું?' in A.text('#ra-ask') and 'Item 1: પહેલાં 40, હવે 35' in A.text('#ra-ask'), A.text('#ra-ask')); A.shot('low_ask')
        A.set('raq-i1', '34'); ok('A4-12 changed after the question: the question goes', not A.text('#ra-ask')); A.of('ra:save'); ok('A4-12 … and is asked again', A.n() == 1 and 'હવે 34' in A.text('#ra-ask'))
        A.set('raq-i1', '35'); A.of('ra:save'); A.of('ra:save'); ok('A4-12 second tap: saved, E 55,000', A.n() == 2 and E(A) == [280000, 55000], E(A))
        A.of('ra:home'); A.of('ra:new'); A.set('raq-i1', '0'); A.of('ra:save'); A.of('ra:save'); c = A.calc(); ok('A4-12 corrected to nothing: 0 is kept', len(c) == 3 and c[2]['E'] == -175000 and c[2]['rows'][0]['upto'] == 0, c[-1]['E'])
        A.of('ra:home'); A.of('ra:new'); A.of('ra:mode', 'this'); A.set('raq-i2', '-25'); A.of('ra:save'); ok('A4-12 below zero is refused', A.n() == 3 and 'કુલ માપ 0 કરતાં ઓછું ન હોય' in A.toast(), A.toast())
    block('A4-12', b12)
    # ---------- A4-13
    def b13():
        A.clear(); A.firm(PROP, G24); A.job(pct=-10); A.boq(); A.new({'i1': 40, 'i2': 10}); A.new({'i1': 60, 'i2': 20}); ok('A4-13 E of the two bills', E(A) == [252000, 162000], E(A))
        A.open_ra(0); ok('A4-13 nothing changed: no line at the top', not A.text('#ra-snap')); A.set('raq-i1', '50'); A.of('ra:save')
        ok('A4-13 (1) says which later bill changes and how', E(A) == [252000, 162000] and 'RA-2 ની આ બિલની રકમ ₹1,62,000 થી ₹1,17,000 થશે' in A.text('#ra-ask'), A.text('#ra-ask')); A.shot('later_ask')
        A.of('ra:save'); ok('A4-13 (1) second tap saves', E(A) == [297000, 117000], E(A)); A.set('raq-i1', '70'); ok('A4-13 typing after a save does not touch the saved bill', E(A) == [297000, 117000], E(A)); A.of('ra:save')
        ok('A4-13 (1) 70 above the 60 of RA-2: refused', E(A) == [297000, 117000] and 'RA-2 માં અત્યાર સુધી 60 જ છે' in A.toast(), A.toast())
        A.open_ra(1); ok('A4-13 (3) RA-2 opened: what it was and what it is', 'સાચવ્યું ત્યારે ₹1,62,000 હતા, અત્યારે ₹1,17,000: BOQ કે આગળનું બિલ બદલાયું છે' in A.text('#ra-snap'), A.text('#ra-snap')); A.shot('snap')
        A.of('ra:save'); ok('A4-13 (3) saved again: the line goes', not A.text('#ra-snap') and not A.text('#ra-ask'))
        # a note or date alone asks nothing; a reduced later bill does not block the earlier one
        A.new({'i1': 35}); A.open_ra(0); A.set('rah-d', '2026-12-20'); A.of('ra:save'); ok('A4-13 only the date of RA-1 changed: saved without a question', A.ev("(s)=>raList(s)[0].d", A.site) == '2026-12-20', A.toast() + A.text('#ra-ask'))
        # BOQ
        A.ev("closeAllSheets()"); A.ev("MO.open('boq')"); e0 = E(A); A.of('boq:it', 'i1'); A.of('boq:eddel'); ok('A4-13 (2) an item with measurements: how the bills change', 'RA-1 ની આ બિલની રકમ ₹2,97,000 થી ₹72,000 થશે' in A.text('#bq-ask') and E(A) == e0, A.text('#bq-ask')); A.shot('boq_del')
        A.of('boq:eddel'); ok('A4-13 (2) second tap removes', E(A)[0] == 72000, E(A)); A.open_ra(0); ok('A4-13 (3) RA-1 opened then', 'સાચવ્યું ત્યારે ₹2,97,000 હતા, અત્યારે ₹72,000' in A.text('#ra-snap')); A.boq()
        A.load('b.xlsx', [['Item No', 'Description', 'Qty', 'Unit', 'Rate', 'Amount'], [2, 'RCC M25', 50, 'Cum', 8000, 400000], [3, 'Reinforcement steel', 3333.375, 'kg', 71.35, 237836.31]])
        ok('A4-13 (2) a new BOQ file without the item: the same warning', 'RA-1 ની આ બિલની રકમ ₹2,97,000 થી ₹72,000 થશે' in A.text('#bq-imp'), A.text('#bq-imp')); A.shot('boq_imp', '#bq-eff'); A.of('boq:impx')
        A.of('boq:it', 'i2'); A.set('bqe-rate', '9000'); A.of('boq:edok'); ok('A4-13 a changed rate changes no saved bill and asks nothing', E(A) == e0 and A.ev("(s)=>boqItems(s)[1].rate", A.site) == 9000, A.text('#bq-ask'))
    block('A4-13', b13)
    # ---------- A4-14
    def b14():
        A.clear(); A.firm(PROP, G24); H = ['Item No', 'Description', 'Qty', 'Unit', 'Rate', 'Amount']
        A.load('p.xlsx', [H, [1, 'Bars', 12.5, 'Qtl', 6500, 81250], [2, 'Backfill', 350, 'Cum', 12000, 42000], [3, 'Bricks', 5000, 'Nos', 7250.5, 36253], [4, 'Wrong sum', 10, 'Cum', 100, 700]])
        t = A.text('#bq-imp'); ok('A4-14 the import says it in one line', 'Item 2: ભાવ 100 Cum દીઠ છે: એમ ગણ્યું' in t and 'Item 3: ભાવ 1000 Nos દીઠ છે: એમ ગણ્યું' in t, t); ok('A4-14 a true mistake of the file is still said, the two others not', 'Item 4: જથ્થો × ભાવ' in t and 'Item 2: જથ્થો' not in t and 'Item 3: જથ્થો' not in t); A.shot('per_imp', '#bq-imp .bq-warn')
        A.of('boq:impok'); its = A.ev("(s)=>boqItems(s)", A.site); ok('A4-14 rate as in the file, N beside it', [(x['rate'], x.get('per')) for x in its] == [(6500, None), (12000, 100), (7250.5, 1000), (100, None)], its); ok('A4-14 total of the BOQ', A.ev("(s)=>boqTotal(boqItems(s))", A.site) == 160203)
        A.shot('per_list', '#bq-list'); k = [x['key'] for x in its]; A.ev("closeAllSheets()"); A.new({k[1]: 350, k[2]: 2500}); c = A.calc()[0]; ok('A4-14 RA bill: 42,000 + 18,126.25', c['A'] == 60126.25, c['A']); ok('A4-14 the bill says it', 'Item 2: ભાવ 100 Cum દીઠ છે: એમ ગણ્યું' in A.text('#ra-sum')); A.shot('per_bill', '#ra-per'); A.shot('per_rows', '#ra-tbl')
        ok('A4-14 on the paper: rate 12,000 per 100 Cum', "'per 100 Cum'" in str(A.ev("raDocAbs()")) and '12,000.00' in str(A.ev("raDocAbs()")))
        ok('A4-14 the saved bill has the price of one unit: 1.6.0 reads the right sum too', A.ev("(s)=>raList(s)[0].v.rt", A.site)[k[1]] == 120)
        A.ev("closeAllSheets()"); A.ev("MO.open('boq')"); A.of('boq:it', k[1]); A.set('bqe-qty', '400'); A.of('boq:edok'); x = A.ev("(s)=>boqItems(s)[1]", A.site); ok('A4-14 item edited: still per 100', x['amount'] == 48000 and x['per'] == 100 and A.calc()[0]['A'] == 60126.25, x)
        A.of('boq:it', k[1]); A.set('bqe-rate', '120'); A.set('bqe-per', '1'); A.of('boq:edok'); x = A.ev("(s)=>boqItems(s)[1]", A.site); ok('A4-14 set to 120 for one: no N, the bill unmoved', x['amount'] == 48000 and 'per' not in x and A.calc()[0]['A'] == 60126.25, (x, A.calc()[0]['A']))
        # a BOQ and bills of 1.6.0
        A.clear(); A.firm(PROP, G24); A.boq([P100, BOQ[1]]); A.ev("""(s)=>{mudPut('ra',{no:1,q:{i1:100,i2:10},rt:{i1:12000,i2:8000},pct:0,gstp:18,ded:{tdsp:1}},{s,d:'2026-12-01'});mudPut('ra',{no:2,q:{i1:350,i2:10},rt:{i1:12000,i2:8000},pct:0,gstp:18,ded:{tdsp:1}},{s,d:'2026-12-10'})}""", A.site)
        ok('A4-14 bills of 1.6.0 on a BOQ of 1.6.0: 92,000 and 30,000', E(A) == [92000, 30000], E(A)); A.open_ra(0); ok('A4-14 … and the bill says so', 'ભાવ 100 Cum દીઠ છે' in A.text('#ra-sum') and 'આ બિલ પહેલાં વધારે રકમ બતાવતું હતું, હવે સુધાર્યું છે.' in A.text('#ra-sum'), A.text('#ra-sum')); A.shot('per_old', '#ra-per')
        A.of('ra:save'); ok('A4-14 saved again: same sums, no question', E(A) == [92000, 30000] and not A.text('#ra-ask'), A.text('#ra-ask'))
        ok('A4-14 1.6.0 saving that bill again (drops the snapshot): still right', A.ev("(s)=>{const r=raList(s)[0],v=Object.assign({},r.v);delete v.tot;mudPut('ra',v,{id:r.id,s,d:r.d});return raCalc(s,raList(s)[0]).E}", A.site) == 92000)
        ok('A4-14 an item corrected on a 1.6.0 device (rate 120, amount 42,000) counts as 120', A.ev("bqPer({qty:350,rate:120,amount:42000,per:100})") == 1 and A.ev("bqPer({qty:1,rate:9,amount:1})") == 1)
    block('A4-14', b14)
    # ---------- A4-18
    def b18():
        A.clear(); A.firm(PROP, G24); A.job(name='Work', cn='POWERGRID', cg=GP); A.boq(); A.new({'i1': 10}); f0 = A.calc()[0]
        def inv():
            A.ev("closeAllSheets()"); A.ev("(s)=>MO.open('inv',{site:s,ra:1,taxable:100000,d:'2026-12-23'})", A.site); return A.ev("INV.kind"), str(A.ev("ivDoc(topSheet())"))
        k, d = inv(); ok('A4-18 field empty: as before', k == 'cgst' and "'Place of supply', '24 - Gujarat'" in d)
        A.ev("closeAllSheets()"); A.ev("(s)=>sheetJob(s)", A.site); A.shot('job_pos', '#jb-pos'); A.set('jb-pos', '45'); A.of('job:save'); ok('A4-18 no such state: refused', 'state code બરાબર નથી' in A.toast() and not A.ev("(s)=>moJob(s).pos||''", A.site), A.toast())
        A.set('jb-pos', '૮'); A.of('job:save'); ok('A4-18 8 (Gujarati figure) is kept as 08', A.ev("(s)=>moJob(s).pos", A.site) == '08'); k, d = inv(); ok('A4-18 site in Rajasthan: IGST, place of supply 08 - Rajasthan', k == 'igst' and "'Place of supply', '08 - Rajasthan'" in d, k)
        c = A.calc()[0]; ok('A4-18 the RA bill has the same sum', c['G'] == f0['G'] and c['E'] == f0['E'])
        A.of('inv:kind', 'cgst'); ok('A4-18 he picks CGST + SGST himself: the place is not Rajasthan', '08 - Rajasthan' not in str(A.ev("ivDoc(topSheet())")))
        A.job(name='Work', cn='X', cg='27AAACP0252G1Z1', pos='24'); k, d = inv(); ok('A4-18 client of Maharashtra, site in Gujarat: CGST + SGST, Gujarat', k == 'cgst' and "'Place of supply', '24 - Gujarat'" in d, k)
        A.job(name='Work', cn='X', cg='27AAACP0252G1Z1'); k, d = inv(); ok('A4-18 the same without the field: IGST, Maharashtra', k == 'igst' and '27 - Maharashtra' in d)
    block('A4-18', b18)
    # ---------- A4-20
    def b20():
        A.clear(); A.firm(PROP, G24); H = ['Sr.No', 'Item Description', 'Qty', 'Unit', 'Rate', 'Amount']
        A.load('r.xlsx', [H, [1, 'Excavation for foundation', None, None, None, None], ['a)', 'up to 1.5 m', 100, 'Cum', 150, 15000], ['b)', '1.5 m to 3.0 m', 50, 'Cum', 200, 10000], [2, 'PCC 1:4:8', 10, 'Cum', 5000, 50000], [3, 'Rate only item', None, 'Cum', 750, None], [4, 'Zero qty item', 0, 'Nos', 900, 0], [None, 'Total', None, None, None, 75000], [None, 'Add GST 18%', None, None, None, 13500]])
        its = A.ev("BQ.imp.items"); ok('A4-20 the two rate only items are kept', [x['no'] for x in its] == ['1(a)', '1(b)', '2', '3', '4'] and its[3]['rate'] == 750 and its[3]['qty'] == 0, [x['no'] for x in its]); ok('A4-20 (a), (b) keep their parent', its[1]['par'].startswith('Excavation'))
        ok('A4-20 it says how many, the total is right', '2 items rate only છે' in A.text('#bq-imp') and A.ev("boqTotal(BQ.imp.items)") == 75000, A.text('#bq-imp')); A.shot('ro_imp', '#bq-imp .bq-warn'); A.of('boq:impok')
        A.of('boq:add'); A.set('bqe-desc', 'Extra item'); A.set('bqe-unit', 'Nos'); A.set('bqe-rate', '40'); A.of('boq:edok'); ok('A4-20 no quantity typed: asked', 'Rate only item હોય તો 0 લખો' in A.toast(), A.toast())
        A.set('bqe-qty', '0'); A.of('boq:edok'); its = A.ev("(s)=>boqItems(s)", A.site); ok('A4-20 + item with quantity 0', len(its) == 6 and its[5]['qty'] == 0); A.shot('ro_list', '#bq-list')
        A.ev("closeAllSheets()"); A.new({its[3]['key']: 4, its[0]['key']: 120}); c = A.calc()[0]; ok('A4-20 billed, and only the item with a quantity is over', c['A'] == 21000 and c['over'] == 1, (c['A'], c['over'])); ok('A4-20 marked in the bill', 'BOQ rate only' in A.text('#ra-tbl')); A.shot('ro_bill', '#ra-tbl')
    block('A4-20', b20)
    ok('no script error', not A.errs, A.errs); A.b.close()
bad = res.count(False); print('%d checks passed' % (len(res) - bad) + (', %d FAILED' % bad if bad else '')); sys.exit(1 if bad else 0)
