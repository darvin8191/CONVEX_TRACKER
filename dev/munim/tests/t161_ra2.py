# t161_ra2.py <build dir> [<1.6.0 build dir>] [shots dir] : four small cases of the office tools: income form from an RA bill,
# sub-item numbers of a BOQ, a PDF given to the BOQ tool, English reasons on the material paper and Excel.
import sys, os, json, time, datetime, tempfile, re
from playwright.sync_api import sync_playwright
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE); sys.dont_write_bytecode = True
import stub, openpyxl
DIST = sys.argv[1]; OLD = sys.argv[2] if len(sys.argv) > 2 else os.environ.get('OLD_BUILD', ''); SHOTS = sys.argv[3] if len(sys.argv) > 3 else ''
if not os.path.isfile(os.path.join(OLD, 'index.html')): sys.exit('give the folder of a 1.6.0 build as the second argument, or in OLD_BUILD: these checks write papers with 1.6.0 and read them with this build')
IST = datetime.timezone(datetime.timedelta(hours=5, minutes=30)); NOW = datetime.datetime(2026, 12, 23, 10, 30, tzinfo=IST)
stub.CLOCK[0] = int(NOW.timestamp() * 1000) - int(time.time() * 1000)
SEED = json.load(open(os.path.join(HERE, 'seed.json'), encoding='utf-8')); TMP = tempfile.mkdtemp(); res = []
GU = re.compile('[\u0a80-\u0aff]')
def ok(name, cond, detail=''):
    res.append(bool(cond)); print(('ok  ' if cond else 'BAD ') + name + ('' if cond else '   ' + str(detail)[:700]), flush=True)
def block(name, f):
    try: f()
    except Exception as e: ok(name + ': block runs to its end', False, repr(e)[:500])
class P:
    def __init__(s, p, d):
        s.b = stub.chrome(p); srv, U = stub.start(d, stub.Sheet('mud', SEED))
        c = s.b.new_context(viewport={'width': 390, 'height': 844}, timezone_id='Asia/Kolkata', locale='en-IN', has_touch=True, is_mobile=True, service_workers='block', accept_downloads=True)
        s.pg = c.new_page(); s.ev = s.pg.evaluate; s.errs = []; s.pg.on('pageerror', lambda e: s.errs.append(str(e)[:300]))
        s.pg.add_init_script("localStorage.setItem('mj3', JSON.stringify({set:{wel:'off'}}))"); s.pg.clock.set_system_time(NOW)
        s.pg.goto(U + '/index.html'); s.pg.wait_for_function("typeof S!=='undefined' && S.loaded"); s.ev("typeof mjwEnd==='function'&&mjwEnd()")
        s.ev("sheetCloud()"); s.pg.fill('#c-url', U + '/exec'); s.pg.fill('#c-key', stub.OWNER_KEY); s.pg.tap('[data-act="cloud-connect"]')
        s.pg.wait_for_function("Sync.state==='ok' && S.rec.size>2000", timeout=60000); s.pg.wait_for_timeout(300); s.ev("closeAllSheets()")
        s.site = s.ev("sites(true)[0].id"); s.ev("(x)=>setSite(x)", s.site)
    def of(s, a, v=None):
        s.ev("([a,v])=>{const q=[...topSheet().querySelectorAll('[data-of=\"'+a+'\"]')].filter(b=>v===null||b.dataset.v===v); if(!q.length) throw new Error('no button '+a); q[0].click();}", [a, v])
    def set(s, i, v): s.ev("([i,v])=>{const e=document.getElementById(i); if(!e) throw new Error('no '+i); e.value=v; e.dispatchEvent(new Event('input',{bubbles:true})); e.dispatchEvent(new Event('change',{bubbles:true}));}", [i, v])
    def text(s, q): return s.ev("(q)=>{const e=document.querySelector(q);return e?e.innerText:''}", q) or ''
    def toast(s): return s.ev("(()=>{const t=document.querySelector('#toast,.toast'); return t?t.textContent:''})()")
    def clear(s): s.ev("()=>{closeAllSheets();for(const k of ['bq','ra','job','inv','firm'])for(const r of mudAll(k))mudDel(r.id); for(const t of document.querySelectorAll('#toast,.toast'))t.textContent=''}")
    def job(s, **v): s.ev("([s,v])=>{const o=mudOne('job',s);mudPut('job',v,{id:o?o.id:undefined,s})}", [s.site, v])
    def items(s): return s.ev("(s)=>boqItems(s)", s.site)
    def file(s, name, rows=None, raw=None):
        f = os.path.join(TMP, name)
        if raw is None:
            w = openpyxl.Workbook()
            for r in rows: w.active.append(r)
            w.save(f)
        else:
            open(f, 'wb').write(raw)
        s.ev("closeAllSheets()"); s.ev("MO.open('boq')"); s.pg.set_input_files('#bq-file', f)
    def load(s, rows):
        s.file('b.xlsx', rows); s.pg.wait_for_selector('#bq-imp', timeout=8000)
    def ra(s, q):
        s.ev("closeAllSheets()"); s.ev("MO.open('ra')"); s.of('ra:new')
        for k, v in q.items(): s.set('raq-' + k, str(v))
        s.of('ra:save')
    def shot(s, name, sel=None):
        if not SHOTS: return
        for w, h in ((360, 740), (390, 844)):
            s.pg.set_viewport_size({'width': w, 'height': h}); s.pg.wait_for_timeout(400)
            if sel: s.ev("(q)=>{const e=document.querySelector(q);e&&e.scrollIntoView({block:'center'})}", sel); s.pg.wait_for_timeout(150)
            s.pg.screenshot(path=os.path.join(SHOTS, '%s_%d.png' % (name, w)))
        s.pg.set_viewport_size({'width': 390, 'height': 844})
H = ['Item No', 'Description', 'Qty', 'Unit', 'Rate', 'Amount']
def r(no, d, q=None, u=None, rt=None): return [no, d, q, u, rt, q * rt if q is not None and rt is not None else None]
F = [H, r(7, 'Providing and laying cement concrete in foundation'), r('(a)', 'PCC 1:4:8', 10, 'Cum', 5000), r('(b)', 'PCC 1:2:4', 20, 'Cum', 6000),
     r(8, 'Excavation'), r('(a)', 'up to 1.5 m', 100, 'Cum', 150), r('b.', 'beyond 1.5 m', 50, 'Cum', 200),
     r(9, 'Items already numbered in full'), r('9.1', 'first', 1, 'Nos', 10), r('9(a)', 'second', 2, 'Nos', 10), r('9-a', 'third', 3, 'Nos', 10),
     r(10, 'Steel work of the yard'), r('(a)', 'Fabrication of members'), r('(i)', 'light members', 5, 'kg', 100), r('(ii)', 'heavy members', 6, 'kg', 100), r('(c)', 'Erection', 7, 'kg', 20),
     r(11, 'Single item', 4, 'Nos', 25), r('(a)', 'after an item with figures', 1, 'Nos', 5)]
WANT = ['7(a)', '7(b)', '8(a)', '8(b)', '9.1', '9(a)', '9-a', '10(a)(i)', '10(a)(ii)', '10(c)', '11', '(a)']
with sync_playwright() as p:
    O = P(p, OLD); O.clear(); O.load(F); O.of('boq:impok'); oi = O.items()
    keys = [x['key'] for x in oi]
    O.ev("([s,q])=>mudPut('ra',{no:1,q,pct:0,gstp:18,ded:{tdsp:1}},{s,d:'2026-12-01'})", [O.site, {k: i + 1 for i, k in enumerate(keys[:10])}])
    recs = O.ev("()=>['job','bq','ra'].flatMap(k=>mudAll(k))"); E0 = O.ev("(s)=>raList(s).map(r=>raCalc(s,r).E)", O.site); O.b.close()
    A = P(p, DIST)
    def b2():
        A.clear(); A.load(F); got = [x['no'] for x in A.ev("BQ.imp.items")]; ok('2 sub-items keep the number of their item', got == WANT, got); A.shot('boq_imp', '#bq-imp')
        A.of('boq:impok'); A.shot('boq_list', '#bq-list'); ok('2 the list shows 7(a)', '7(a)' in A.text('#bq-list'), A.text('#bq-list')[:300])
        ok('2 the field used for matching is not saved', not any('wr' in x for x in A.items()))
        A.load(F); m = A.ev("({kept:BQ.imp.kept,fresh:BQ.imp.fresh,gone:BQ.imp.gone.length})"); ok('2 the same file again: nothing new, nothing gone', m == dict(kept=12, fresh=0, gone=0), m)
        # a BOQ and a bill saved by 1.6.0
        A.clear(); A.ev("(l)=>l.forEach(r=>putLocal(r))", recs); ok('2 (1.6.0 saved them as (a), (b))', [x['no'] for x in A.items()][:4] == ['(a)', '(b)', '(a)', 'b.'], [x['no'] for x in A.items()])
        for turn in (1, 2):
            A.load(F); m = A.ev("({kept:BQ.imp.kept,fresh:BQ.imp.fresh,gone:BQ.imp.gone.length,used:BQ.imp.goneUsed.length,eff:BQ.imp.eff.length})")
            ok('2 import %d over the BOQ of 1.6.0: nothing new or gone, no bill changes' % turn, m == dict(kept=12, fresh=0, gone=0, used=0, eff=0), m); A.of('boq:impok')
            ok('2 import %d: every item keeps its key, numbers now full' % turn, [x['key'] for x in A.items()] == keys and [x['no'] for x in A.items()] == WANT, [(x['key'], x['no']) for x in A.items()])
        rows = A.ev("(s)=>raCalc(s,raList(s)[0]).rows.map(r=>[r.no,r.upto])", A.site)
        ok('2 the measurements of the saved bill stay on their items', rows == [[n, i + 1 if i < 10 else 0] for i, n in enumerate(WANT)], rows)
        ok('2 the bill has the same sum', A.ev("(s)=>raList(s).map(r=>raCalc(s,r).E)", A.site) == E0)
        A.ev("closeAllSheets()"); A.ev("MO.open('ra')"); A.of('ra:open', A.ev("(s)=>raList(s)[0].id", A.site)); d = str(A.ev("raDocAbs()")); ok('2 the paper prints 7(a)', "'7(a)'" in d and "'8(a)'" in d, d[:300])
    block('2', b2)
    def b1():
        A.clear(); A.job(cn='GETCO, Mehsana Circle'); A.load([H, r(1, 'PCC', 100, 'Cum', 5000)]); A.of('boq:impok'); k = A.items()[0]['key']
        cl = lambda: A.ev("parties().filter(p=>p.k==='client').map(p=>[p.id,p.n])")
        gid = [i for i, n in cl() if 'GETCO' in n]; ok('1 (the book has one client that fits GETCO)', len(gid) == 1, cl())
        n_inc = lambda: A.ev("[...S.rec.values()].filter(r=>r.t==='inc'&&!r.x).length")
        def go():
            A.ra({k: 40}); n = n_inc(); A.of('ra:inc'); A.pg.wait_for_timeout(200)
            d = A.ev("(()=>{const D=topSheet().D;return {t:D.t,pt:D.pt,m:D.m,ra:D.ra,s:D.s,n:D.n,sel:document.querySelector('#t-pt')&&document.querySelector('#t-pt').value,on:[...topSheet().querySelectorAll('.chip.on')].map(c=>c.textContent.trim())}})()")
            ok('1 nothing is saved by the button', n_inc() == n)
            return d, A.text('.ra-ov #ra-inccl')
        d, line = go(); ok('1 form: income, the client, RA-1, Bank', d['t'] == 'inc' and d['pt'] == gid[0] and d['sel'] == gid[0] and d['m'] == 'bank' and 'Bank' in d['on'] and d['ra'] == 'RA-1' and d['s'] == A.site and not d['n'], d)
        ok('1 one client fits: no line', not line, line); A.shot('inc_form')
        had = set(A.ev("[...S.rec.keys()]")); A.pg.tap('[data-act="tx-save"][data-id=""]:not([data-more])'); A.pg.wait_for_timeout(300)
        new = [x for x in A.ev("[...S.rec.values()].filter(r=>r.t==='inc'&&!r.x).map(r=>[r.id,r.pt,r.m,r.ra])") if x[0] not in had]; ok('1 he presses Save: one receipt, on the client, by Bank', [x[1:] for x in new] == [[gid[0], 'bank', 'RA-1']], new)
        A.ev("putLocal({id:'x_cl2',t:'party',n:'GETCO Mehsana',k:'client',u:Date.now()})")
        A.ev("(s)=>{for(const r of mudAll('ra',s))mudDel(r.id)}", A.site); d, line = go(); ok('1 two clients fit: client left empty', d['pt'] == '' and d['sel'] == '' and d['m'] == 'bank', d); ok('1 … and the line is in the RA sheet', line == 'આવક ના form માં client પસંદ કરજો', line)
        A.ev("closeSheet()"); A.shot('inc_line', '#ra-inccl'); A.ev("putLocal({id:'x_cl2',t:'party',n:'GETCO Mehsana',k:'client',x:true,u:Date.now()})")
        A.job(cn='POWERGRID'); A.ev("(s)=>{for(const r of mudAll('ra',s))mudDel(r.id)}", A.site); d, line = go(); ok('1 no client fits: empty, with the line', d['pt'] == '' and line.endswith('પસંદ કરજો'), (d, line)); A.shot('inc_empty')
    block('1', b1)
    def b3():
        A.clear(); A.file('s.pdf', raw=b'%PDF-1.4\n1 0 obj<<>>endobj\n%%EOF\n'); A.pg.wait_for_function("(document.querySelector('#toast,.toast')||{}).textContent", timeout=8000)
        t = A.toast(); ok('3 a PDF is called a PDF', 'આ PDF છે. BOQ ની Excel file (.xlsx) આપો; PDF હોય તો પહેલાં Excel માં ફેરવો.' in t, t); A.shot('pdf')
        A.ev("()=>{for(const t of document.querySelectorAll('#toast,.toast'))t.textContent=''}"); A.file('n.xlsx', [['a', 'b'], [1, 2]]); A.pg.wait_for_function("(document.querySelector('#toast,.toast')||{}).textContent", timeout=8000)
        ok('3 another wrong file: the headings message as before', 'મથાળાં જોઈએ' in A.toast(), A.toast())
    block('3', b3)
    def b4():
        A.clear()
        A.ev("()=>{for(const r of [...S.rec.values()]) if(r.t==='bill') putLocal(Object.assign({},r,{x:true}),{silent:true})}")
        its = [('PCC 1:4:8', 'Cum'), ('Structural steel work', 'kg'), ('Brick wall', 'Sqm'), ('Painting', 'Sqm'), ('RCC work', 'Cum'), ('Concrete M10', 'Cum')]
        A.ev("([s,b])=>boqSave(s,b)", [A.site, [dict(key='i%d' % i, no=str(i), desc=d, par='', unit=u, qty=10, rate=1, amount=10) for i, (d, u) in enumerate(its, 1)]])
        A.ev("(s)=>{const m=mudOne('usenorm');}", A.site) if False else None
        A.ev("(s)=>putLocal({id:'x_b1',t:'bill',s,it:'snd',q:2,qu:'',d:'2026-12-01',a:100,u:Date.now()})", A.site)
        A.ev("(s)=>{USE.site=s;USE.basis='boq';MO.open('use')}", A.site)
        scr = A.text('.us-w'); ok('4 the screen keeps the Gujarati reasons', 'નથી ગણ્યું' in scr and 'આમાં માલનો અંદાજ નથી' in scr, scr[-600:])
        why = A.ev("(s)=>useCalc(s,'boq').unest.map(x=>x.why)", A.site); ok('4 (every reason the tool has is in this BOQ)', len(set(why)) >= 4, why)
        doc = A.ev("useDoc()"); notes = ' | '.join(b['text'] for b in doc['blocks'] if b.get('k') == 'note')
        for w in ('Steel not described as TMT / reinforcement: not counted', 'Brick wall measured in sqm: not counted', 'No material estimate for this kind of item', 'Concrete grade or mix not written: not counted'):
            ok('4 paper: ' + w, w in notes, notes)
        ok('4 paper: no Gujarati in the notes', not GU.search(notes.replace('રેતી 2', '')), notes)
        with A.pg.expect_download() as dl: A.of('use:xlsx')
        f = os.path.join(TMP, 'u.xlsx'); dl.value.save_as(f); ws = openpyxl.load_workbook(f)['Not counted']; rows = [[str(c or '') for c in x] for x in ws.iter_rows(values_only=True)]
        reasons = [x[1] for x in rows[1:]]
        ok('4 Excel: every reason in English', len(reasons) >= 5 and not any(GU.search(x) for x in reasons) and 'Brick wall measured in sqm: not counted' in reasons, rows)
        ok('4 a bill without a unit: "(no unit)" on paper and Excel', '(no unit)' in notes and any('(no unit)' in x for x in reasons), (notes, reasons))
    block('4', b4)
    ok('no script error', not A.errs, A.errs); A.b.close()
bad = res.count(False); print('%d checks passed' % (len(res) - bad) + (', %d FAILED' % bad if bad else '')); sys.exit(1 if bad else 0)
