# t161_inv.py BUILD_DIR : audit A4-2 (retention in the CA's file), A4-17 (GST invoice, Rule 46), A4-25 (SAC hint). TEST seed, made-up data.
import sys, os, json, time, datetime, tempfile
from playwright.sync_api import sync_playwright
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE); sys.dont_write_bytecode = True
import stub
DIST = os.path.abspath(sys.argv[1])
SHOTS = os.environ.get('SHOTS', '')
SEED = json.load(open(os.path.join(HERE, 'seed.json'), encoding='utf-8'))
NOW = datetime.datetime(2026, 12, 23, 10, 30, tzinfo=datetime.timezone(datetime.timedelta(hours=5, minutes=30)))
OK = []; BAD = []
def chk(name, cond, got=''):
    (OK if cond else BAD).append(name)
    if not cond: print('FAIL', name, '|', str(got)[:300])
L_LONG = 'Invoice નંબર 16 અક્ષરથી લાંબો છે: GST portal એને નહીં લે'
L_CHAR = 'Invoice નંબરમાં ફક્ત અક્ષર, આંકડા, - અને / ચાલે'
L_SAC = 'Turnover ₹5 કરોડથી ઉપર હોય તો 6 આંકડાનો SAC અને e-invoice જોઈએ: CA ને પૂછો'

def run(p, w=390, h=844):
    stub.CLOCK[0] = int(NOW.timestamp() * 1000) - int(time.time() * 1000)
    b = stub.chrome(p); sheet = stub.Sheet('mud', SEED); srv, U = stub.start(DIST, sheet)
    c = b.new_context(viewport={'width': w, 'height': h}, timezone_id='Asia/Kolkata', locale='en-IN', has_touch=True, is_mobile=True, service_workers='block')
    pg = c.new_page(); errs = []
    pg.on('pageerror', lambda e: errs.append(str(e)[:300]))
    pg.add_init_script("localStorage.setItem('mj3', JSON.stringify({set:{wel:'off'}}))")
    pg.clock.set_system_time(NOW)
    pg.goto(U + '/index.html'); pg.wait_for_function("typeof S!=='undefined' && S.loaded"); pg.evaluate("typeof mjwEnd==='function'&&mjwEnd()")
    pg.evaluate("sheetCloud()"); pg.fill('#c-url', U + '/exec'); pg.fill('#c-key', stub.OWNER_KEY); pg.tap('[data-act="cloud-connect"]')
    pg.wait_for_function("Sync.state==='ok' && S.rec.size>2000", timeout=60000); pg.wait_for_timeout(300); pg.evaluate("closeAllSheets()")
    return b, srv, pg, errs

with sync_playwright() as p:
    b, srv, pg, errs = run(p); ev = pg.evaluate
    site = ev("sites(true)[0].id"); ev("(x)=>setSite(x)", site)

    # ---------- A4-2 ----------
    CA = "()=>Object.fromEntries(caSheets('2026-12','').sheets.map(s=>[s.name,s.rows]))"
    before = ev(CA)
    ev("(r)=>putLocal(r)", dict(id='rl1', t='inc', s=site, d='2026-12-20', a=92000, p='darvin', m='bank', pt='lfC1', n='RA-1 retention back', rel=True, c='', l=''))
    after = ev(CA)
    R, T = after['Receipts'], after['TDS']
    row = [x for x in R[1:-1] if x[9] == 92000]
    chk('the release is one row of Receipts', len(row) == 1, row)
    row = row[0]
    chk('its Gross is empty', row[3] == '', row)
    chk('its Note says released, then his note', row[12] == 'Retention / SD released · RA-1 retention back', row[12])
    chk('its net received stays', row[9] == 92000 and row[4:9] == [0] * 5, row)
    chk('Receipts total Gross 48,65,679', R[-1][3] == 4865679, R[-1])
    chk('Receipts total net is 92,000 more', round(R[-1][9] - before['Receipts'][-1][9], 2) == 92000, R[-1])
    chk('TDS total Gross 48,65,679', T[-1][3] == 4865679, T[-1])
    chk('TDS client lines add to the total', round(sum(x[3] for x in T[1:-1]), 2) == 4865679, T)
    g = ev("()=>[...S.rec.values()].filter(r=>!r.x&&r.t==='inc'&&r.d.slice(0,7)==='2026-12'&&r.pt==='lfC1').reduce((s,r)=>s+(r.gs||(r.rel?0:r.a||0)),0)")
    chk("client's Gross as clientSummary counts it", [x for x in T[1:-1] if x[0] == ev("nameOf('lfC1')")][0][3] == round(g, 2), (g, T))
    ev("()=>putLocal(Object.assign({},S.rec.get('rl1'),{n:''}))")
    chk('no note of his own: only the words', [x for x in ev(CA)['Receipts'] if x[9] == 92000][0][12] == 'Retention / SD released')
    ev("()=>putLocal(Object.assign({},S.rec.get('rl1'),{x:true}))")

    # ---------- A4-17 / A4-25 ----------
    ev("()=>mudPut('firm',{n:'Test Infra',addr:'12, Test Road, Unjha, Gujarat 384170',gstin:'24ABCPE1234F1Z5',pan:'ABCPE1234F',ph:'9000000000',bank:'Test Bank, Unjha, A/c 0000, IFSC TEST0000000',sign:'Proprietor',def:true})")
    ev("([s])=>mudPut('job',{name:'Construction of 66 kV substation civil works at Test village, Dist. Patan',cn:'Gujarat Energy Transmission Corporation Ltd',ca:'Sardar Patel Vidyut Bhavan, Race Course, Vadodara 390007',cg:'24AABCG4029R1ZB',wo:'GETCO/TEST/123',wod:'2026-04-01',gstp:18},{s})", [site])
    ev("([s])=>MO.open('inv',{site:s,ra:1,taxable:1000000,d:'2026-12-23'})", [site])
    top = "#sheets .ov:last-child"
    val = lambda i: ev("(i)=>{const e=topSheet().querySelector('#'+i);return e?e.value:null}", i)
    setv = lambda i, v: ev("([i,v])=>{const e=topSheet().querySelector('#'+i);e.value=v;e.dispatchEvent(new Event('input',{bubbles:true}));e.dispatchEvent(new Event('change',{bubbles:true}))}", [i, v])
    n_inv = lambda: ev("mudAll('inv').length")
    toast = lambda: ev("()=>{const t=document.querySelector('#toast,.toast');return t?t.textContent:''}")
    def save():
        ev("()=>{const t=document.querySelector('#toast,.toast'); if(t) t.textContent=''}")
        ev("()=>topSheet().querySelector('[data-of=\"inv:save\"]').click()"); return toast()
    def shot(name, sel=None):
        if not SHOTS: return
        for W, H in ((360, 740), (390, 844)):
            pg.set_viewport_size({'width': W, 'height': H})
            if sel: ev("(q)=>topSheet().querySelector(q).scrollIntoView({block:'center'})", sel)
            pg.wait_for_timeout(350); pg.screenshot(path='%s/%s_%d.png' % (SHOTS, name, W))
        pg.set_viewport_size({'width': 390, 'height': 844})

    sac = ev("(t)=>{const e=[...topSheet().querySelectorAll('.sh-b div.small')].find(d=>d.textContent===t); if(!e) return null; const a=e.getBoundingClientRect(), s=topSheet().querySelector('#iv-sac').getBoundingClientRect(), d=topSheet().querySelector('#iv-desc').getBoundingClientRect(); return [a.top>=s.bottom, a.bottom<=d.top]}", L_SAC)
    chk('SAC hint under the SAC field, above the description', sac == [True, True], sac)
    chk('SAC is still 9954 and editable', val('iv-sac') == '9954' and ev("!topSheet().querySelector('#iv-sac').readOnly"))
    if sac: shot('sac', '#iv-sac')

    k = n_inv()
    setv('iv-no', 'CROWN/SANKHARI/2026-27/0001'); t = save()
    chk('27 characters: said, not saved', t.startswith(L_LONG) and 'ફરી “સાચવો” દબાવો' in t and n_inv() == k, (t, n_inv()))
    shot('toast_long')
    t = save(); chk('second Save of the same number saves', t == 'Invoice સચવાયો' and n_inv() == k + 1, (t, n_inv()))
    long_id = ev("mudAll('inv').find(r=>r.v.no.length>16)?.id")
    t = save(); chk('a saved invoice is not judged again', t == 'Invoice સચવાયો' and n_inv() == k + 1, t)
    ev("()=>topSheet().querySelector('[data-of=\"inv:new\"]').click()"); setv('iv-taxable', '500')
    k = n_inv()
    setv('iv-no', 'INV#1 & co'); t = save()
    chk('bad characters: said, not saved', t.startswith(L_CHAR) and 'ફરી “સાચવો” દબાવો' in t and n_inv() == k, (t, n_inv()))
    setv('iv-no', 'INV.2'); t = save()
    chk('another bad number is said again', t.startswith(L_CHAR) and 'ફરી “સાચવો” દબાવો' in t and n_inv() == k, t)
    setv('iv-no', 'AB/26-27/0000001'); t = save()
    chk('16 allowed characters save at once', t == 'Invoice સચવાયો' and n_inv() == k + 1, t)
    ev("()=>mudAll('inv').forEach(r=>mudDel(r.id))")

    # the date moved into another financial year
    ev("([s])=>MO.open('inv',{site:s,ra:1,taxable:1000000,d:'2026-12-23'})", [site])
    hint = lambda: ev("()=>{const e=topSheet().querySelector('#iv-fy');return e?e.innerText.trim():''}")
    setv('iv-no', '26-27/009'); chk('same year: no hint', hint() == '', hint())
    setv('iv-d', '2027-04-02')
    chk('other year: hint with 27-28/001', '27-28/001 લો' in hint(), hint())
    chk('the number is not changed by itself', val('iv-no') == '26-27/009', val('iv-no'))
    if hint(): shot('fy', '#iv-fy')
    if ev("!!topSheet().querySelector('[data-of=\"inv:fy\"]')"):
        ev("()=>topSheet().querySelector('[data-of=\"inv:fy\"]').click()")
    chk('a tap takes it, hint goes', val('iv-no') == '27-28/001' and hint() == '' and val('iv-d') == '2027-04-02', (val('iv-no'), hint()))
    for no, d in (('26-27/009', '2026-12-01'), ('27-28/003', '2027-04-10')):
        ev("([n,d])=>mudPut('inv',{firm:moFirm('').id,no:n,d,total:1},{d})", [no, d])
    setv('iv-no', '26-27/010'); setv('iv-d', '2027-05-01')
    chk('next after the saved ones of the new year', '27-28/004 લો' in hint(), hint())
    setv('iv-no', '27-28/004'); setv('iv-d', '2027-03-31')
    chk('moved back: next of the old year, never a used one', '26-27/010 લો' in hint(), hint())
    setv('iv-no', 'CB/007/26-27'); setv('iv-d', '2027-04-02')
    chk('year written at the end', 'CB/001/27-28 લો' in hint(), hint())
    setv('iv-no', '45'); chk('number without a year: no hint', hint() == '', hint())
    ev("()=>mudAll('inv').forEach(r=>mudDel(r.id))")

    # ---------- the paper ----------
    ev("([s])=>MO.open('inv',{site:s,ra:1,taxable:1000000,d:'2026-12-23'})", [site])
    doc = ev("ivDoc(topSheet())")
    kv = [x for x in doc['blocks'] if x['k'] == 'kv'][0]['items']
    chk('reverse charge line with the invoice details', ['Tax payable on reverse charge', 'No'] in kv, kv)
    def paper(name, firm=None):
        if firm: ev("(f)=>{const r=mudAll('firm')[0]; mudPut('firm',Object.assign({},r.v,f),{id:r.id})}", firm)
        ev("openA4('inv')"); pg.wait_for_selector('#prt .pg'); pg.wait_for_timeout(800)
        m = ev("""()=>{const pgs=[...document.querySelectorAll('#prt .pg')]; const P=pgs[0].getBoundingClientRect();
          const f=t=>{const e=[...pgs[0].querySelectorAll('span')].find(s=>s.textContent.startsWith(t)&&s.style.position==='absolute'); if(!e) return null; const r=e.getBoundingClientRect(); return {l:(r.left-P.left)/P.width*210, r:(r.right-P.left)/P.width*210, t:(r.top-P.top)/P.height*297, b:(r.bottom-P.top)/P.height*297}};
          const y=e=>e?{t:(e.getBoundingClientRect().top-P.top)/P.height*297,b:(e.getBoundingClientRect().bottom-P.top)/P.height*297}:null;
          return {n:pgs.length, m:f('Original for Recipient'), sup:y(pgs[0].querySelector('.pbody > *')), pt2:y(pgs[0].querySelector('.pt2')), txt:pgs[0].innerText}}""")
        chk(name + ': one A4 page', m['n'] == 1, m['n'])
        k = m['m']
        chk(name + ': copy marks at the top right, clear of the lines above and below', bool(k) and 195 < k['r'] <= 198.5 and k['l'] > 100 and k['b'] <= m['sup']['t'] + .2 and k['t'] >= m['pt2']['b'] - .3 and 'Duplicate for Supplier' in m['txt'], m)
        chk(name + ': reverse charge printed', 'Tax payable on reverse charge' in m['txt'])
        if SHOTS:
            pg.pdf(path='%s/%s.pdf' % (SHOTS, name), format='A4', print_background=True, prefer_css_page_size=True)
            pg.screenshot(path='%s/%s_view.png' % (SHOTS, name))
            # the "share PDF" picture of the same sheet, drawn without the page's own style sheets
            j = ev("async()=>{const fc=await fontCss(); await fontsWarm(fc); const x=await pageJpeg(document.querySelector('#prt .pg'), fc+PG_CSS, 210*MM, 297*MM, 2); let t=''; for(let i=0;i<x.data.length;i+=8000) t+=String.fromCharCode.apply(null,x.data.subarray(i,i+8000)); return btoa(t)}")
            import base64; open('%s/%s_share.jpg' % (SHOTS, name), 'wb').write(base64.b64decode(j))
        ev("closeA4()"); pg.wait_for_timeout(200)
    paper('own_firm')
    paper('convex_firm', {'n': 'Convex Build'})
    chk('no script error', not errs, errs)
    b.close(); srv.shutdown()
print('%d checks passed' % len(OK))
if BAD: print('%d checks FAILED' % len(BAD)); sys.exit(1)
