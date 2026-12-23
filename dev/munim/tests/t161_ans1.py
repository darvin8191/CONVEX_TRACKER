# t161_ans1.py <build folder> [folder for pictures] : what the helper answers the OWNER from the books, against the app's own figure,
# worked out in the same page by the app's own functions (audit A3: which account, which site, which time he answers from).
import sys, os, time, datetime, json
sys.dont_write_bytecode = True
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
from playwright.sync_api import sync_playwright
import stub, world161_hard as world
DIST = sys.argv[1]; SHOT = sys.argv[2] if len(sys.argv) > 2 else ''
IST = datetime.timezone(datetime.timedelta(hours=5, minutes=30)); NOW = datetime.datetime(2026, 12, 19, 19, 0, tzinfo=IST); ok = 0; bad = []
def ck(name, c, got=''):
    global ok
    try: c = c() if callable(c) else c
    except Exception as e: c, got = False, 'ERR ' + str(e)[:200]
    if c: ok += 1
    else: bad.append(name); print('FAIL', name, '|', json.dumps(got, ensure_ascii=False)[:600])
LIB = """(()=>{
  window.Q=(q)=>{ if(!window.QO||!QO.isConnected){closeAllSheets();window.QO=sheetMunim('');} const t=$('#mu-t',QO); t.value=q; munimRead(QO); const R=MuS.res,a=R&&R.answers[0];
    const h=[...QO.querySelectorAll('#mu-r .mu-a')].map(c=>c.innerText).join(' | ');
    const o={t:a?a.title||'':'',big:a?a.big||'':'',rows:a?(a.rows||[]).map(r=>[r[0],r[1]]):[],note:a?a.note||'':'',warn:a?a.warn||'':'',list:a?(a.list||[]).map(x=>x.t+' '+(x.sub||'')):[],pick:a&&a.pick?a.pick.map(p=>p.l):null,card:h,h2:(QO.querySelector('#mu-r .mu-a h2')||{}).textContent||'',
      d:R?R.drafts.map(d=>({t:d.t,a:d.a,g:d.g||'',l:d.l||'',pt:d.pt||''})):[],miss:R?R.miss.map(m=>m.s):[]};
    t.value='';munimRead(QO);MuS.text='';try{localStorage.removeItem('munim')}catch(e){} return o;};
  window.Rep=(site,ym)=>{const k={site:UI.site,rs:UI.rs,rym:UI.rym};UI.site=site;UI.rs='';UI.rym=ym||'2026-12';const d=document.createElement('div');d.innerHTML=viewReport();Object.assign(UI,k);const o={};for(const x of d.querySelectorAll('.kpi'))o[x.querySelector('.l').textContent.trim()]=x.querySelector('.v').textContent.trim();return o;};
  window.Sum=(f)=>r2([...S.rec.values()].filter(r=>!r.x&&f(r)).reduce((t,r)=>t+(r.a||0),0));
})()"""
def page(p, seed, sup=None):
    stub.CLOCK[0] = int(NOW.timestamp() * 1000) - int(time.time() * 1000)
    b = stub.chrome(p); sh = stub.Sheet('old', seed)
    if sup: sh.sup.update(sup)
    srv, U = stub.start(DIST, sh)
    c = b.new_context(viewport={'width': 390, 'height': 844}, timezone_id='Asia/Kolkata', locale='en-IN', has_touch=True, is_mobile=True, service_workers='block')
    c.add_init_script("try{localStorage.setItem('mj3', JSON.stringify({set:{wel:'off'}}))}catch(e){}")
    pg = c.new_page(); errs = []; pg.on('pageerror', lambda e: errs.append(str(e)[:300])); pg.on('console', lambda m: errs.append(m.text[:300]) if m.type == 'error' and 'munim' in m.text else None)
    pg.clock.set_system_time(NOW); pg.goto(U + '/index.html'); pg.wait_for_function("typeof S!=='undefined' && S.loaded"); pg.evaluate("typeof mjwEnd==='function'&&mjwEnd()")
    pg.evaluate("sheetCloud()"); pg.fill('#c-url', U + '/exec'); pg.fill('#c-key', stub.OWNER_KEY); pg.tap('[data-act="cloud-connect"]')
    pg.wait_for_function("Sync.state==='ok' && S.rec.size>=%d" % (len(seed) - 5), timeout=90000); pg.wait_for_timeout(400); pg.evaluate("closeAllSheets()"); pg.evaluate(LIB)
    return b, pg, errs
def tools(pg):
    ev = pg.evaluate
    site = lambda s: ev("(s)=>{UI.site=s;S.meta.site=s;render()}", s)
    q = lambda x: ev("(x)=>Q(x)", x)
    r = lambda a, l: next((y for x, y in a['rows'] if l in x), None)
    return ev, site, q, r
def shot(pg, name, x):
    if not SHOT: return
    for w, h in ((360, 740), (390, 844)):
        pg.set_viewport_size({'width': w, 'height': h})
        pg.evaluate("(x)=>{closeAllSheets();window.QO=sheetMunim('');const t=$('#mu-t',QO);t.value=x;munimRead(QO);const c=QO.querySelector('#mu-r .mu-a, #mu-r .mu-d');if(c)c.scrollIntoView({block:'start'})}", x); pg.wait_for_timeout(250)
        pg.screenshot(path='%s/%s_%d.png' % (SHOT, name, w))
        W = pg.evaluate("(()=>{const b=topSheet().querySelector('.sh-b')||topSheet();return [b.scrollWidth,b.clientWidth]})()"); ck('picture %s %d: nothing wider than the screen' % (name, w), W[0] <= W[1] + 1, W)
    pg.evaluate("()=>{const t=$('#mu-t',QO);t.value='';munimRead(QO);MuS.text=''}")
    pg.set_viewport_size({'width': 390, 'height': 844})
with sync_playwright() as p:
    b, pg, errs = page(p, world.make(), {'uid': 'uSUP', 'name': 'HARD Suresh', 'payer': 'hpS', 'sites': ['hsA']}); ev, site, q, r = tools(pg); M = lambda js: ev("money(%s)" % js)
    # ---------- A3-1 all sites; the site on the card
    site('hsB')
    for w in ('બધી site નો આ મહિને કેટલો ખર્ચ થયો?', 'બધી સાઇટમાં આ મહિને કેટલો ખર્ચ થયો?', 'બધી sites માં આ મહિને કેટલો ખર્ચ થયો?'):
        a = q(w); ck('A3-1 ' + w, a['big'] == M("siteSummary('','2026-12').out") and 'બધી sites' in a['h2'] and not a['warn'], a)
    a = q('બધી site માં આ મહિને કેટલો ઉપાડ આપ્યો?'); ck('A3-1 upad of all sites', a['big'] == M("siteSummary('','2026-12').upad") and 'બધી sites' in a['h2'], a)
    a = q('બધી site ની આજની હાજરી કેટલી?'); ck('A3-1 hajri of all sites', a['big'] == ev("num([...S.rec.values()].filter(r=>!r.x&&r.t==='att'&&r.d===todayISO()).reduce((t,r)=>t+attHajri(r),0))"), a)
    a = q('બધી site ના મજૂરના કેટલા બાકી છે?'); ck('A3-1 labour dues of all sites', r(a, 'Report પ્રમાણે ચોખ્ખા') == ev("Rep('')['મજૂર બાકી (બધા)']"), a)
    ck('A3-1 the site chosen on top stays', ev("UI.site") == 'hsB')
    a = q('આ મહિને કેટલો ખર્ચ થયો?'); ck('A3-1 the chosen site is named', a['big'] == M("siteSummary('hsB','2026-12').out") and 'HARD Patan 132kV' in a['h2'], a)
    for w in ('વ્યાજનો કેટલો ખર્ચ થયો?', 'આજની હાજરી કેટલી?', 'આ મહિને સિમેન્ટ કેટલી આવી?', 'આ મહિને કેટલો ઉપાડ આપ્યો?', 'રોજનો સરેરાશ ખર્ચ?', 'નફો કેટલો થયો?', 'આજનો સાર'):
        a = q(w); ck('A3-1 named: ' + w, 'HARD Patan 132kV' in a['h2'], a['h2'])
    a = q('UNJ site પર આ મહિને કેટલો ખર્ચ થયો?'); ck('A3-1 a site named in the question', a['big'] == M("siteSummary('hsA','2026-12').out") and 'HARD Unjha 66kV' in a['h2'], a)
    ck('A3-6 no "of all sites" said of a figure of one site', ev("!chatSiteMix('PTN site પર retention કેટલું બાકી છે?')&&!chatSiteMix('બધી site નો આ મહિને કેટલો ઉપાડ?')&&chatSiteMix('PTN site પર પાર્ટીના કેટલા બાકી છે?')"))
    ck('A3-1 never for a member', ev("(()=>{const k=window.isMember;try{window.isMember=()=>true;const a=MU.parse('બધી site નો આ મહિને કેટલો ખર્ચ થયો?').answers[0];return !a||a.big===money(siteSummary('hsB','2026-12').out)}finally{window.isMember=k}})()"))
    site(''); a = q('આ મહિને કેટલો ખર્ચ થયો?'); ck('A3-1 no site chosen: all sites, said', a['big'] == M("siteSummary('','2026-12').out") and 'બધી sites' in a['h2'], a)
    # ---------- A3-3 a man of a contractor's gang
    for n, i, g in (('Vijay', 'hlV', 'hgS'), ('Arjun', 'hlAr', 'hgR')):
        a = q(n + ' ના કેટલા બાકી છે?'); gs = ev("(g)=>{const b=gangStats(g).baki;return b<0?'વધારે લીધા '+money(-b):'બાકી '+money(b)}", g)
        ck('A3-3 %s: his hajri, no dues of his own' % n, a['big'] == 'હાજરી ' + ev("(i)=>num(labStats(i).days)", i) and r(a, 'એની હાજરીની રકમ') == ev("(i)=>money(labStats(i).earned)", i), a)
        ck('A3-3 %s: the gang\'s account' % n, r(a, 'નું ખાતું') == gs and 'ગેંગના એક ખાતામાં' in a['note'], a)
    t = ev("mhSendText('l|hlV')"); ck('A3-3 WhatsApp the same', 'ગેંગના એક ખાતામાં' in t and '\nબાકી ' not in t and ev("money(labStats('hlV').baki)") not in t, t)
    a = q('Vijay ને કેટલા આપ્યા?'); ck('A3-3 paid: now = the gang', a['big'] == M("labStats('hlV').paid") and 'ભીખાભાઈ ખાતે વધારે લીધા' in (r(a, 'હાલ') or ''), a)
    a = q('Vijay નો રોજ કેટલો છે?'); ck('A3-3 rate: the gang\'s account beside', a['big'] == M("curRate(S.rec.get('hlV'))") and r(a, 'હાલ બાકી') is None, a)
    a = q('Popat ના કેટલા બાકી છે?'); ck('A3-3 a man of no gang keeps his account', a['big'] == 'બાકી ' + M("labStats('hlP').baki"), a)
    a = q('Hira ના કેટલા બાકી છે?'); ck('A3-3 a man paid himself keeps his account', a['big'] == 'વધારે લીધા ' + M("-labStats('hlH').baki"), a)
    # ---------- A3-4 the contractor who is a party too
    a = q('ભીખાભાઈના કેટલા બાકી છે?'); ck('A3-4 gang card with the party account', a['big'] == 'વધારે લીધા ' + M("-gangStats('hgS').baki") and r(a, 'પાર્ટી ખાતે') == ev("partyBalText(S.rec.get('hM1')).t") and r(a, 'બંને ખાતાં') == 'આપવાના બાકી ' + M("r2(gangStats('hgS').baki+partyBal('hM1').owe)"), a)
    a = q('Bhikhabhai Centering ના કેટલા બાકી છે?'); ck('A3-4 the party by its name, the gang beside', a['big'] == ev("partyBalText(S.rec.get('hM1')).t") and 'વધારે લીધા' in (r(a, 'ગેંગ ખાતે') or ''), a)
    a = q('ભીખાભાઈને કેટલા આપ્યા?'); ck('A3-4 paid on both accounts', a['big'] == M("gangStats('hgS').paid") and r(a, 'પાર્ટી ખાતે આપ્યા') == M("partyBal('hM1').pay") and r(a, 'બધું મળીને') == M("r2(gangStats('hgS').paid+partyBal('hM1').pay)"), a)
    a = q('કોનું બિલ સૌથી જૂનું બાકી છે?'); ck('A3-4 the oldest bill is the contractor\'s', 'Bhikhabhai' in a['big'] and len(a['rows']) == ev("parties().filter(p=>(p.k==='vendor'||p.k==='mukadam')&&partyBal(p.id).owe>1).length"), a)
    a = q('કોને પહેલા આપવા?'); ck('A3-4 whom first', any('Bhikhabhai' in x[0] for x in a['rows']), a)
    # ---------- A3-5 (HARD: a loan in the sum)
    a = q('ભીખાભાઈને કેટલો ઉપાડ આપ્યો?'); ck('A3-5 upad only', a['big'] == M("gangStats('hgS').upad"), a)
    a = q('આ મહિને કોને કેટલા આપ્યા?'); ck('A3-5 the loan is named', a['big'] == M("Sum(r=>['upad','settle','pay','lout','lrep'].includes(r.t)&&r.d.startsWith('2026-12'))") and 'ઉછીના' in a['note'] and '₹1,00,000' in a['note'], a)
    a = q('આ મહિને પાર્ટીને કેટલા ચૂકવ્યા?'); ck('A3-5 parties only', a['big'] == M("Sum(r=>r.t==='pay'&&r.d.startsWith('2026-12'))"), a)
    # ---------- A3-6 a site's own dues, retention, deposits
    for s, n in (('hsA', 'Unjha'), ('hsB', 'Patan'), ('hsC', 'Kadi')):
        site(s); R = ev("(s)=>Rep(s)", s); cl = lambda k: ev("([k,s])=>money(k==='ret'?clientSummary('','',s).retDue:k==='dep'?depositsSummary(s).due:clientSummary('',fyOf(todayISO()),s).ded.tds)", [k, s])
        a = q('મજૂરના કેટલા બાકી છે?'); ck('A3-6 labour ' + n, (r(a, 'Report પ્રમાણે ચોખ્ખા') or a['big']) == R['મજૂર બાકી (બધા)'] and n in a['h2'], [a, R])
        a = q('retention કેટલું બાકી છે?'); ck('A3-6 retention ' + n, a['big'] == cl('ret') and n in a['h2'], a)
        a = q('ડિપોઝિટ કેટલી બાકી છે?'); ck('A3-6 deposits ' + n, a['big'] == cl('dep') and n in a['h2'], a)
        a = q('TDS કેટલો કપાયો?'); ck('A3-7 TDS of the year, ' + n, a['big'] == cl('tds') and 'FY 2026-27' in a['h2'] and n in a['h2'], a)
        a = q('પાર્ટીના કેટલા બાકી છે?'); ck('A3-6 party dues are of all sites, said, ' + n, a['big'] == next(v for k, v in R.items() if k.startswith('પાર્ટી બાકી')) and 'બધી sites' in a['h2'], a)
    site('hsA'); a = q('કોને કેટલા આપવાના?'); ck('A3-6 both kinds: the note', 'બધી sites' in a['note'], a)
    a = q('ઉછીના કેટલા છે?'); ck('A3-16 both sides of the loans', a['big'] == 'પાછા આપવાના ' + M("loansSummary().weOwe") and r(a, 'પાસેથી લેવાના') == M("loansSummary().theyOwe") and 'બધી sites' in a['h2'], a)
    site('')
    # ---------- A3-7 the financial year
    a = q('આ વર્ષે કેટલો TDS કપાયો?'); ck('A3-7 this year', a['big'] == M("clientSummary('','2026-27').ded.tds") and not a['warn'], a)
    a = q('ગયા વર્ષે કેટલો TDS કપાયો?'); ck('A3-7 last year', a['big'] == M("clientSummary('','2025-26').ded.tds") and not a['warn'], a)
    a = q('ગયા મહિને કેટલો TDS કપાયો?'); ck('A3-7 a month', a['big'] == M("r2([...S.rec.values()].filter(r=>!r.x&&r.t==='inc'&&r.d.startsWith('2026-11')).reduce((t,r)=>t+((r.dd||{}).tds||0),0))") and 'Nov 2026' in a['t'], a)
    a = q('શરૂઆતથી કેટલો TDS કપાયો?'); ck('A3-7 from the beginning', a['big'] == M("clientSummary('').ded.tds"), a)
    a = q('GST TDS કેટલો કપાયો?'); ck('A3-7 GST-TDS is one tax', a['big'] == M("clientSummary('','2026-27').ded.gst"), a)
    a = q('GETCO નો હિસાબ'); ck('A3-7 the client\'s card: the year', r(a, 'FY 2026-27') == M("clientSummary('hC','2026-27').ded.tds") + ' / ' + M("clientSummary('hC','2026-27').ded.gst") and r(a, 'TDS') == M("clientSummary('hC').ded.tds"), a)
    # ---------- A3-8
    a = q('નફો કેટલો થયો?'); ck('A3-8 gross by the app\'s rule', r(a, '(gross)') == M("clientSummary('').gross") and a['t'].startswith('બિલ (gross) − ખર્ચ'), a)
    ck('A3-8 the report\'s Net on a row', r(a, 'Net') == ev("Rep('')['Net']").replace('+', ''), [a, ev("Rep('')['Net']")])
    # ---------- A3-9
    ev("S.rec.set('incNoPt',{id:'incNoPt',t:'inc',d:'2026-12-16',a:455000,s:'hsB',p:'hpF',m:'bank',c:'',pt:'',l:'',ra:'RA-2',gs:500000,dd:{tds:10000,gst:10000,ret:25000},n:'RA-2',u:7})")
    a = q('retention કેટલું બાકી છે?'); ck('A3-9 income without a client is in the total', a['big'] == M("clientSummary('').retDue") and r(a, 'Client લખ્યો નથી') == '₹25,000', a)
    a = q('TDS કેટલો કપાયો?'); ck('A3-9 TDS too', a['big'] == M("clientSummary('','2026-27').ded.tds") and r(a, 'Client લખ્યો નથી') == '₹10,000', a)
    a = q('કોની પાસેથી કેટલા લેવાના?'); ck('A3-9 to get', r(a, 'Client લખ્યો નથી') == '₹25,000', a); ev("S.rec.delete('incNoPt')")
    # ---------- A3-11
    a = q('કોને વધારે અપાયા?'); ck('A3-11 the man paid himself', r(a, 'Hira') == M("-labStats('hlH').baki") and a['big'] == M("r2(-labStats('hlH').baki-gangStats('hgS').baki-partyBal('hV4').owe)") and len(a['rows']) == 3, a)
    a = q('કોની પાસેથી કેટલા લેવાના?'); ck('A3-11 to get from him', r(a, 'Hira') == M("-labStats('hlH').baki") and r(a, 'ગોવિંદ') is None, a)
    # ---------- A3-12, 13, 20
    a = q('રોજનો સરેરાશ ખર્ચ નવેમ્બરમાં?'); ck('A3-12 November has 30 days', a['big'] == M("Math.round(siteSummary('','2026-11').out/30)") and r(a, 'દિવસ') == '30', a)
    a = q('રોજનો સરેરાશ ખર્ચ આ મહિને?'); ck('A3-12 the running month up to today', a['big'] == M("Math.round(Sum(r=>['exp','pay','upad','settle'].includes(r.t)&&r.d>='2026-12-01'&&r.d<='2026-12-19')/19)"), a)
    site('hsA')
    for w in ('ગાડી ભાડાનો કેટલો ખર્ચ થયો?', 'આ મહિને ગાડી ભાડાનો કેટલો ખર્ચ થયો?'):
        a = q(w); ck('A3-13 ' + w, a['big'] == M("Sum(r=>r.t==='exp'&&r.c==='bhad'&&r.s==='hsA'&&r.d.startsWith('2026-12'))") and 'આજ પછીની' in a['note'], a)
    a = q('સિમેન્ટ કેટલી આવી?'); ck('A3-13 cement', a['big'] == ev("[...matRegister('hsA','2026-12').byItem.get('સિમેન્ટ').q].map(x=>num(x[1])+' '+x[0]).join()") and 'આજ પછીની' in a['note'], a)
    a = q('Vijay ની હાજરી કેટલી?'); ck('A3-13 hajri', a['big'] == ev("num(labStats('hlV','2026-12').days)") + ' હાજરી' and 'આજ પછીની' in a['note'], a)
    a = q('ગયા મહિને કેટલો ખર્ચ થયો?'); ck('A3-13 no such note on a month that is over', a['big'] == M("siteSummary('hsA','2026-11').out") and not a['note'], a)
    for w in ('કાલે કેટલો ખર્ચ થશે?', 'આવતીકાલે કેટલો ખર્ચ છે?', 'આવતી કાલે શું છે?'):
        a = q(w); ck('A3-20 ' + w, a['t'].startswith('આવતીકાલે: ') and '20 Dec' in a['t'], a)
    ev("S.rec.set('tmw',{id:'tmw',t:'exp',d:'2026-12-20',a:4321,s:'hsA',p:'hpO',m:'cash',c:'food',n:'કાલનું',u:9})")
    a = q('આવતીકાલે કેટલો ખર્ચ છે?'); ck('A3-20 the entry dated tomorrow', '₹4,321' in ' '.join(a['list']), a); ev("S.rec.delete('tmw')")
    site('hsC'); a = q('કાલે કેટલો ખર્ચ થશે?'); ck('A3-20 nothing known', a['note'] == 'આવતીકાલનું હજુ કંઈ નોંધાયું નથી.', a); site('hsA')
    a = q('કાલે કેટલો ખર્ચ થયો?'); ck('A3-20 "કાલે … થયો" stays yesterday', a['t'] == 'ખર્ચ: ગઈકાલે' and a['big'] == M("Sum(r=>['exp','pay','upad','settle'].includes(r.t)&&r.d==='2026-12-18'&&r.s==='hsA')"), a)
    site('')
    # ---------- A3-14, 15, 16, 18, 21
    a = q('શરૂઆતથી સળિયા કેટલા આવ્યા?'); ck('A3-14 weighed as weighed, the table apart', a['big'] == '2.94 ton · 360 નંગ' and r(a, 'અંદાજે') == '1.896 ton', a)
    a = q('Kadi site નો કુલ ખર્ચ કેટલો?'); ck('A3-15 in and out never one sum', '₹4,80,000' not in a['card'], a)
    a = q('મજૂરના કેટલા બાકી છે?'); ck('A3-18 the row that leads to the report', r(a, 'Report પ્રમાણે ચોખ્ખા') == ev("Rep('')['મજૂર બાકી (બધા)']"), a); lab = a['big']
    ev("(S.rec.set('openO',{id:'openO',t:'open',d:'2026-10-01',a:500000,s:'',p:'hpO',m:'cash',n:'Opening',u:3}),S.rec.set('openU',{id:'openU',t:'open',d:'2026-10-01',a:50000,s:'',p:'hpO',m:'upi',n:'Opening',u:4}))")
    a = q('પૈસા ક્યારે ખૂટશે?'); ck('A3-18 the forecast says the same dues', r(a, 'બાકી: મજૂરી') == lab and r(a, 'બાકી: પાર્ટી') == ev("Rep('')['પાર્ટી બાકી']"), [a, lab]); ev("S.rec.delete('openO');S.rec.delete('openU')")
    a = q('આજે કેટલા માણસ આવ્યા?'); ck('A3-21 heads', r(a, 'માણસ') == str(ev("['hsA','hsB'].reduce((n,s)=>n+camHeads(s,todayISO()).n,0)")), a)
    a = q('શરૂઆતથી વ્યાજનો કેટલો ખર્ચ થયો?'); ck('A3-16 the kind\'s own name', a['t'].startswith('વ્યાજ (ઉછીના)'), a)
    site('hsB'); a = q('કાંતિભાઈને કેટલું વ્યાજ આપ્યું?'); ck('A3-16 one figure of interest', a['big'] == M("partyBal('hL1').exp") and r(a, 'નોંધમાં') == '₹3,000', a)
    site('hsA'); a = q('રેતી કેટલી આવી?'); ck('A3-21 sand: the bill is named', 'ભેગા બિલમાં' in a['note'], a); site('')
    # ---------- A3-2 a gang that stopped, a man who left
    due = 'બાકી ' + M("gangStats('hgK').baki")
    for w in ('કાળુભાઈની ગેંગના કેટલા બાકી છે?', 'કાળુભાઈના કેટલા બાકી છે?', 'Kalubhai Khodkam ના કેટલા બાકી છે?', 'ખોદકામની ગેંગના કેટલા બાકી છે?'):
        a = q(w); ck('A3-2 ' + w, a['big'] == due and '(બંધ)' in a['h2'], a)
    a = q('કાળુભાઈની ગેંગને કેટલા આપ્યા?'); ck('A3-2 paid', a['big'] == M("gangStats('hgK').paid") and '(બંધ)' in a['h2'], a)
    a = q('કાળુભાઈની ગેંગની ગયા મહિનાની હાજરી કેટલી?'); ck('A3-2 hajri', a['big'] == ev("num(gangStats('hgK',{ym:'2026-11'}).days)") + ' હાજરી', a)
    for w in ('Jivan ના કેટલા બાકી છે?', 'જીવણના કેટલા બાકી છે?'):
        a = q(w); ck('A3-2 the man who left: ' + w, a['big'] == 'બાકી ' + M("labStats('hlX').baki") and '(બંધ)' in a['h2'], a)
    a = q('કોને કેટલા આપવાના?'); ck('A3-2 marked in the list', any('કાળુભાઈ (બંધ)' in x[0] for x in a['rows']), a)
    for w, t, g, l in (('કાળુભાઈની ગેંગને 50000 હિસાબના આપ્યા', 'settle', 'hgK', ''), ('કાળુભાઈની ગેંગને 5000 ઉપાડ આપ્યો', 'upad', 'hgK', ''), ('Kalubhai Khodkam ને 5000 આપ્યા', 'upad', 'hgK', ''), ('જીવણને 2000 હિસાબના આપ્યા', 'settle', '', 'hlX')):
        a = q(w); ck('A3-2 money: ' + w, len(a['d']) == 1 and a['d'][0]['t'] == t and a['d'][0]['g'] == g and a['d'][0]['l'] == l and a['d'][0]['pt'] == '' and 'જૂના હિસાબમાં' in ev("(w)=>{Q('');const t=$('#mu-t',QO);t.value=w;munimRead(QO);const x=QO.querySelector('.mu-d').innerText;t.value='';munimRead(QO);MuS.text='';return x}", w), a)
    for w in ('કાળુભાઈની ગેંગ 10 મજૂર આવ્યા', 'જીવણ આવ્યો', 'કાળુભાઈની ગેંગ 10 મજૂર આવ્યા, 5000 ઉપાડ આપ્યો'):
        a = q(w); ck('A3-2 no new attendance: ' + w, not any(x['g'] == 'hgK' or x['l'] == 'hlX' for x in a['d']), a)
    a = q('Kalubhai Khodkam પાસેથી 10 ગાડી રેતી આવી'); ck('A3-2 his goods stay the party\'s', a['d'] and a['d'][0]['t'] == 'bill' and a['d'][0]['pt'] == 'hM2', a)
    ev("S.rec.set('hlQ',{id:'hlQ',t:'lab',n:'HARD Jivan Thakor',s:'hsA',act:true,k:'L',rates:[{f:'2000-01-01',r:500}],u:5})")
    a = q('Jivan ના કેટલા બાકી છે?'); ck('A3-2 the namesake who works comes first', 'Thakor' in a['t'], a)
    a = q('જીવણને 2000 આપ્યા'); ck('A3-2 and gets the money', a['d'] and a['d'][0]['l'] == 'hlQ', a); ev("S.rec.delete('hlQ')")
    # ---------- A3-17
    a = q('Govind નો રોજ કેટલો છે?'); ck('A3-17 the man', a['big'] == M("curRate(S.rec.get('hlG'))"), a)
    a = q('ગોવિંદની ગેંગનો રોજ કેટલો છે?'); ck('A3-17 each man his own', a['big'] == 'દરેક માણસનો પોતાનો રોજ' and r(a, 'Hira') == M("curRate(S.rec.get('hlH'))") and 'માપ પર' not in a['card'], a)
    a = q('રમેશનો રોજ કેટલો છે?'); ck('A3-17 by measurement stays so', a['big'] == 'રોજ નક્કી નથી (માપ પર)', a)
    ev("S.rec.set('hlQ',{id:'hlQ',t:'lab',n:'HARD Govind Thakor',s:'hsA',act:true,k:'L',rates:[{f:'2000-01-01',r:510}],u:5})")
    a = q('Govind નો રોજ કેટલો છે?'); ck('A3-17 two of one name: whose?', a['t'].startswith('કોનો રોજ') and r(a, 'Thakor') == '₹510', a); ev("S.rec.delete('hlQ')")
    for w, big in (('Jay Cement ના કેટલા બાકી છે?', 'વધારે ચૂકવ્યા ' + M("-partyBal('hV4').owe")), ('Jay Cement ને કેટલા આપ્યા?', M("partyBal('hV4').pay"))):
        a = q(w); ck('A3-17 ' + w, a['big'] == big and not a['warn'], a)
    a = q('આ મહિને ચણતરનો કેટલો ખર્ચ થયો?'); ck('A3-17 a kind of work is no gang\'s account', a['t'] == 'ચણતર: Dec 2026', a)
    if SHOT:
        site('hsA')
        for n, x in (('member', 'Vijay ના કેટલા બાકી છે?'), ('both', 'ભીખાભાઈના કેટલા બાકી છે?'), ('labour', 'મજૂરના કેટલા બાકી છે?'), ('allsites', 'બધી site નો આ મહિને કેટલો ખર્ચ થયો?'), ('tds', 'આ વર્ષે કેટલો TDS કપાયો?'), ('gain', 'નફો કેટલો થયો?'), ('tomorrow', 'કાલે કેટલો ખર્ચ થશે?'), ('steel', 'શરૂઆતથી સળિયા કેટલા આવ્યા?'), ('stopped', 'કાળુભાઈની ગેંગના કેટલા બાકી છે?'), ('rates', 'ગોવિંદની ગેંગનો રોજ કેટલો છે?'), ('stoppedpay', 'કાળુભાઈની ગેંગને 50000 હિસાબના આપ્યા')): shot(pg, n, x)
        site('')
    ck('HARD: no script error', not errs, errs); b.close()
    # ---------- the TEST book: one site, so no card names it
    b, pg, errs = page(p, json.load(open(os.path.join(HERE, 'seed.json'), encoding='utf-8'))); ev, site, q, r = tools(pg); M = lambda js: ev("money(%s)" % js); site('')
    a = q('આ મહિને કેટલો ખર્ચ થયો?'); ck('TEST: one site, no name on the card', a['h2'] == 'ખર્ચ: Dec 2026' and a['big'] == M("siteSummary('','2026-12').out"), a)
    for w, js in (('ભીખાભાઈને કેટલો ઉપાડ આપ્યો?', "gangStats('lfGB').upad"), ('ભીખાભાઈને આ મહિને કેટલો ઉપાડ આપ્યો?', "gangStats('lfGB',{ym:'2026-12'}).upad"), ('ભીખાભાઈનો આ મહિને ઉપાડ કેટલો?', "gangStats('lfGB',{ym:'2026-12'}).upad"), ('ભીખાભાઈને કેટલા આપ્યા?', "gangStats('lfGB').paid"), ('મુકેશને કેટલો ઉપાડ આપ્યો?', "labStats('lfLH').upad"), ('આ મહિને પાર્ટીને કેટલા ચૂકવ્યા?', "Sum(r=>r.t==='pay'&&r.d.startsWith('2026-12'))")):
        a = q(w); ck('A3-5 ' + w, a['big'] == M(js), a)
    a = q('કોની હાજરી ભરવાની બાકી છે?'); ck('A3-21 half-filled is not "all filled"', 'બધાની ભરાઈ ગઈ' not in a['big'] or not any('અધૂરી' in x for x in a['list']), a)
    ck('TEST: no script error', not errs, errs); b.close()
print(('%d checks passed' % ok) if not bad else '%d passed, %d FAILED: %s' % (ok, len(bad), ', '.join(bad)))
sys.exit(1 if bad else 0)
