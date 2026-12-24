# t162_ans3.py <build folder> [folder for pictures] : 1.6.2, the helper's answers about money by cash / UPI / bank, labour earned and paid,
# credit bills, his capital, the last RA bill, and Form 168; each figure against the app's own function, one site chosen and all sites.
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
DUE = ['exp', 'pay', 'upad', 'settle']
with sync_playwright() as p:
    b, pg, errs = page(p, world.make(), {'uid': 'uSUP', 'name': 'HARD Suresh', 'payer': 'hpS', 'sites': ['hsA']}); ev, site, q, r = tools(pg); M = lambda js: ev("money(%s)" % js)
    NM = {'': 'બધી sites', 'hsA': 'HARD Unjha 66kV', 'hsB': 'HARD Patan 132kV', 'hsC': 'HARD Kadi 66kV'}
    # money of one way of paying, of the kinds the report counts as spent
    ev("(()=>{window.BY=(m,s,ym,ts)=>Sum(r=>ts.includes(r.t)&&(r.m||'cash')===m&&(!s||r.s===s)&&r.d.startsWith(ym))})()")
    # a man at two sites and paise are in this book; one expense by bank with a deposit and a loan in the same month
    ev("(()=>{const o=(id,t,d,a,s,x)=>S.rec.set(id,Object.assign({id,t,d,a,s,p:'hpF',m:'bank',c:'',pt:'',l:'',n:id,u:9},x));o('zD','dep','2026-12-11',70000,'hsB',{pt:'hC',c:'sd'});o('zC','bill','2026-12-15',4321,'hsA',{pt:'hV4',it:'cem',q:10,qu:'થેલી',p:'',m:''})})()")
    for s in NM:
        site(s); n = NM[s]; tag = ' [%s]' % (s or 'all')
        # ---------- X1
        tot = 0
        for m, w in (('cash', 'રોકડ'), ('upi', 'UPI'), ('bank', 'બેંકથી')):
            for ym, t in (('2026-12', 'આ મહિને'), ('2026-11', 'ગયા મહિને')):
                a = q('%s %s ખર્ચ કેટલો?' % (t, w)); v = ev("([m,s,y,t])=>BY(m,s,y,t)", [m, s, ym, DUE])
                if ym == '2026-12': tot += v
                ck('X1 spent by %s %s%s' % (m, ym, tag), a['big'] == ev("(v)=>money(v)", v) and n in a['h2'], [a, v])
        ck('X1 the three ways make the report\'s figure' + tag, abs(tot - ev("(s)=>siteSummary(s,'2026-12').out", s)) < 0.01, tot)
        a = q('આ મહિને બેંકમાંથી કેટલા ગયા?'); all_ = DUE + ['dep'] + ([] if s else ['lout', 'lrep', 'xfer'])
        ck('X1 gone from the bank' + tag, a['big'] == ev("([s,t])=>money(BY('bank',s,'2026-12',t))", [s, all_]) and n in a['h2'], a)
        ck('X1 transfer and loan: said when a site is chosen' + tag, ('₹1,50,000 આમાં ગણ્યા નથી' in a['note'] and r(a, 'Transfer') is None) if s else (r(a, 'Transfer') == '₹50,000' and 'ગણ્યા નથી' not in a['note']), a)
        a = q('આ મહિને બેંકમાં કેટલા આવ્યા?'); ck('X1 come into the bank' + tag, a['big'] == ev("(s)=>money(BY('bank',s,'2026-12',['inc','depr'].concat(s?[]:['lin','lrec'])))", s) and n in a['h2'], a)
        a = q('આ મહિને પાર્ટીને બેંકથી કેટલા આપ્યા?'); ck('own: parties by bank' + tag, a['big'] == ev("(s)=>money(BY('bank',s,'2026-12',['pay']))", s) and n in a['h2'], a)
        for w in ('આ મહિને રોકડમાં મજૂરી કેટલી આપી?', 'આ મહિને મજૂરને રોકડા કેટલા આપ્યા?'):
            a = q(w); ck('own: ' + w + tag, a['big'] == ev("(s)=>money(BY('cash',s,'2026-12',['upad','settle']))", s) and n in a['h2'], a)
        # ---------- X9
        for w, ym, k in (('મજૂરી કેટલી થઈ?', '2026-12', 'labE'), ('કેટલી મજૂરી ચઢી?', '2026-12', 'labE'), ('આ મહિને મજૂરી ખર્ચ કેટલો?', '2026-12', 'labE'), ('ગયા મહિને મજૂરી કેટલી થઈ?', '2026-11', 'labE'), ('શરૂઆતથી મજૂરી કેટલી થઈ?', '', 'labE'),
                         ('majuri ketli thai?', '2026-12', 'labE'), ('આ મહિને લેબર ખર્ચ કેટલો?', '2026-12', 'labE'), ('આ મહિને પગાર કેટલો થયો?', '2026-12', 'labE'),
                         ('આ મહિને મજૂરી કેટલી ચૂકવી?', '2026-12', 'labP'), ('ગયા મહિને મજૂરી કેટલી આપી?', '2026-11', 'labP'), ('આ મહિને મજૂરને કેટલા આપ્યા?', '2026-12', 'labP'), ('આ મહિને પગાર કેટલો ચૂકવ્યો?', '2026-12', 'labP')):
            a = q(w); S = ev("([s,y])=>{const o=siteSummary(s,y);return {labE:money(o.labE),labP:money(o.labP)}}", [s, ym])
            ck('X9 ' + w + tag, a['big'] == S[k] and r(a, 'કમાણી') == S['labE'] and r(a, 'ચૂકવ્યા') == S['labP'] and n in a['h2'] and not a['warn'], [a, S])
        # ---------- X22
        for w, ym in (('આ મહિને ઉધાર બિલ કેટલાનાં આવ્યાં?', '2026-12'), ('આ મહિને કેટલા રૂપિયાનાં બિલ આવ્યાં?', '2026-12'), ('ગયા મહિને ઉધાર બિલ કેટલાના આવ્યા?', '2026-11'), ('આ મહિને કેટલું ઉધાર થયું?', '2026-12')):
            a = q(w); ck('X22 ' + w + tag, a['big'] == ev("([s,y])=>money(siteSummary(s,y).bill)", [s, ym]) and n in a['h2'], a)
        a = q('આ મહિને કેટલાનો માલ આવ્યો?'); ck('own: worth of the material' + tag, a['big'] == ev("(s)=>money(Sum(r=>r.t==='bill'&&(r.c||(r.it?ITEM_CAT[r.it]||'mat':''))==='mat'&&(!s||r.s===s)&&r.d.startsWith('2026-12')))", s) and n in a['h2'], a)
        # ---------- X23
        for w in ('મારી મૂડી કેટલી?', 'mari mudi ketli?', 'મેં કેટલા પૈસા નાખ્યા?'):
            a = q(w); ck('X23 ' + w + tag, a['big'].endswith(M("Math.abs(ownCapital().all.net)")) and ('ખાતામાં બાકી' in a['big']) == ev("ownCapital().all.net<0") and r(a, 'Cash').endswith(M("Math.abs(ownCapital().cash.net)")) and r(a, 'Bank').endswith(M("Math.abs(ownCapital().bank.net)")) and 'બધી sites' in a['h2'], a)
        # ---------- found by the questions asked beside these
        a = q('ડિસેમ્બરની entry બતાવો'); ck('own: entries as in the app\'s own list' + tag, a['big'] == str(ev("(s)=>[...S.rec.values()].filter(r=>!r.x&&TYPES[r.t]&&!['open','cnt'].includes(r.t)&&(!s||(r.s===s&&!LOAN_T.includes(r.t)))&&r.d.startsWith('2026-12')).length", s)), a)
        a = q('આ મહિને કોને કેટલા આપ્યા?'); ck('own: a loan is no site\'s' + tag, a['big'] == ev("(s)=>money(Sum(r=>['upad','settle','pay'].concat(s?[]:['lout','lrep']).includes(r.t)&&(!s||r.s===s)&&r.d.startsWith('2026-12')))", s) and ('ઉછીના' in a['note']), a)
        a = q('20000 થી વધારે ચુકવણી કઈ કરી?'); ck('own: big payments' + tag, (('Kantibhai' in ' '.join(a['list'])) == (not s)), a)
        a = q('છેલ્લું RA બિલ કેટલાનું?'); ck('own: the last bill is no retention given back' + tag, '₹30,000' not in a['big'] and (ev("(s)=>money([...S.rec.values()].filter(r=>!r.x&&r.t==='inc'&&r.pt==='hC'&&!r.rel&&(!s||r.s===s)).sort((x,y)=>x.d<y.d?1:-1)[0].a)", s) in a['big']) and (n if s else 'HARD Patan') in a['h2'], a)
        a = q('RA-1 બિલ ક્યારે આવ્યું?'); ck('own: RA-1 of this site' + tag, (n in a['h2'] and 'Gross' in a['card']) if s else (len(a['rows']) == 3 and 'એકથી વધારે' in a['big']), a)
        a = q('RA બિલ કેટલાનું મૂક્યું?'); ck('own: an RA bill is no supplier\'s' + tag, 'ઉધાર' not in a['h2'], a)
        a = q('આ મહિને OT કેટલો થયો?'); ck('own: OT is not the month\'s expense: its hours, or that there are none' + tag, a['h2'].startswith('ઓવરટાઇમ') and '₹' not in a['big'] and (a['big'] == 'નોંધાયો નથી' or ' ક. = ' in a['big']), a)
        a = q('બધી site નો આ મહિને રોકડ ખર્ચ કેટલો?'); ck('X1 all sites asked for' + tag, a['big'] == ev("(t)=>money(BY('cash','','2026-12',t))", DUE) and 'બધી sites' in a['h2'], a)
        a = q('બધી site ની મજૂરી આ મહિને કેટલી થઈ?'); ck('X9 all sites asked for' + tag, a['big'] == M("siteSummary('','2026-12').labE") and 'બધી sites' in a['h2'], a)
    site('hsA')
    a = q('PTN site પર આ મહિને રોકડ ખર્ચ કેટલો?'); ck('X1 a site named in the question', a['big'] == ev("(t)=>money(BY('cash','hsB','2026-12',t))", DUE) and 'Patan' in a['h2'], a)
    a = q('આ મહિને કેટલાં બિલ આવ્યાં?'); ck('X22 "how many bills" stays a count', 'ગાડી / ચલણ' in a['big'], a)
    a = q('આ મહિને સેન્ટિંગની મજૂરી કેટલી થઈ?'); ck('X9 one kind of work', a['big'] == M("gangStats('hgS',{ym:'2026-12'}).earned") and r(a, 'ચૂકવ્યા') == M("gangStats('hgS',{ym:'2026-12'}).paid"), a)
    a = q('મારી મૂડી 50000 નાખી'); ck('X23 money told is no question', len(a['d']) == 1 and a['d'][0]['a'] == 50000 and not a['big'], a)
    for w in ('મારી મૂડી કેટલી?', 'મેં કેટલા પૈસા નાખ્યા?'):
        ck('X23 not for a member: ' + w, ev("(w)=>{const k=window.isMember;try{window.isMember=()=>true;return !MU.parse(w).answers.some(a=>/મૂડી/.test(a.title||''))}finally{window.isMember=k}}", w))
    # ---------- 7: Form 168
    OF = "(w)=>{const R=MU.parse(w);const a=R.answers[0];return {id:a&&a.cmd?a.cmd.id||'':'',d:R.drafts.length,say:MO.get('t26').say.test(w)}}"
    for x in ('form %s મેળવો', '%s સાથે મેળ', 'ફોર્મ %s મેળવો', '%s મેળવવું છે', 'tds %s સાથે સરખાવો', 'form %s ની file ખોલો', 'tds form %s સાથે મેળવવું છે', '%s check કરો'):
        o, w = ev(OF, x % '26as'), ev(OF, x % '168')
        ck('168 as 26AS: ' + x, w['d'] == 0 and (w['id'] == 't26' or w['say']) and (o['id'] == 't26' or o['say'] or 'ફોર્મ' in x or 'check' in x), [o, w])
    ck('168 in Gujarati figures', ev(OF, '૧૬૮ સાથે મેળ')['id'] == 't26')
    for w in ('168 થેલી સિમેન્ટ આવી', '168 નંગ સળિયા આવ્યા', '168 આપ્યા ચા ના', 'Jay Cement ને 168 આપ્યા', 'ફોર્મ 168 રૂપિયાનું લીધું', 'રમેશ ને 168 થી વધારે નહીં, 160 આપ્યા'):
        x = ev(OF, w); ck('168 as a figure stays an entry: ' + w, x['id'] != 't26' and not x['say'] and x['d'] == 1, x)
    # ---------- X17, X24: what stands on the two sheets
    ev("""()=>{mudPut('bq',{i:0,items:[{key:'k1',no:'1',desc:'PCC 1:4:8 in foundation',qty:20,unit:'cum',rate:5000,amount:100000},{key:'k2',no:'2',desc:'Excavation in all types of soil',qty:10,unit:'cum',rate:100,amount:1000}]},{s:'hsA'});
      mudPut('ra',{no:1,q:{k1:20,k2:10},pct:0,gstp:18,ded:{tdsp:1}},{s:'hsA',d:'2026-12-10'})}""")
    H = ev("""()=>{try{USE.site='hsA';USE.basis='boq';const c=useCalc('hsA','boq');return {rows:c.rows.map(r=>[r.k,r.st,r.msg,r.need,r.bought]),h:useBody()}}catch(e){return {e:String(e)}}}""")
    over = [x for x in H.get('rows', []) if x[1] == 'over']
    ck('X17 more bought than needed: said so, no "used", no theft', over and all('ખરીદ્યું' in x[2] and 'stock' in x[2] and 'વપરાયું' not in x[2] and 'ચોરી' not in x[2] for x in over) and 'ચોરી' not in H.get('h', 'ચોરી'), H.get('e') or H.get('rows'))
    G = ev("""()=>{closeAllSheets();USE.site='hsA';const ov=sheetUse();const out={gap:99,sub:99};const w=$('.us-w',ov);const A=[...w.querySelectorAll(':scope > .fld .chip')],B=[...w.querySelectorAll('.us-bas .chip')];
      if(A.length&&B.length)out.gap=Math.min(...B.map(x=>x.getBoundingClientRect().top))-Math.max(...A.map(x=>x.getBoundingClientRect().bottom));
      for(const s of w.querySelectorAll(':scope > .sub')){const n=s.nextElementSibling;if(n)out.sub=Math.min(out.sub,n.getBoundingClientRect().top-s.getBoundingClientRect().bottom)}out.n=[A.length,B.length];closeAllSheets();return out}""")
    ck('X17 the chips do not touch, no heading lies on its line', G['n'][0] and G['n'][1] and G['gap'] >= 6 and 0 <= G['sub'] < 90, G)
    R1 = ev("()=>{closeAllSheets();MO.open('ra');RA.site='hsA';topSheet().moRedraw();const b=topSheet().querySelector('.ra-it');const o={t:b?b.innerText:'',net:b?moRs(raCalc('hsA',raList('hsA')[0]).H):''};return o}")
    ck('X24 the big figure has its name', 'મળવાપાત્ર' in R1['t'] and R1['net'] in R1['t'], R1)
    if SHOT:
        for w, h in ((360, 740), (390, 844)):
            pg.set_viewport_size({'width': w, 'height': h}); pg.wait_for_timeout(200); ev("topSheet().querySelector('.ra-it').scrollIntoView({block:'center'})"); pg.screenshot(path='%s/ra_%d.png' % (SHOT, w))
            ev("()=>{closeAllSheets();USE.site='hsA';sheetUse()}"); pg.wait_for_timeout(300); pg.screenshot(path='%s/use_%d.png' % (SHOT, w))
            ev("topSheet().querySelector('.sh-b').scrollTo(0,1e6)"); pg.wait_for_timeout(200); pg.screenshot(path='%s/use2_%d.png' % (SHOT, w)); ev("()=>{closeAllSheets();MO.open('ra')}")
    ev("closeAllSheets()")
    if SHOT:
        site('hsB')
        for n, x in (('cash', 'આ મહિને બેંકથી કેટલો ખર્ચ થયો?'), ('labour', 'મજૂરી કેટલી થઈ?'), ('bills', 'આ મહિને ઉધાર બિલ કેટલાનાં આવ્યાં?'), ('capital', 'મારી મૂડી કેટલી?')): shot(pg, n, x)
        site('')
    ck('no script error', not errs, errs); b.close()
print(('%d checks passed' % ok) if not bad else '%d passed, %d FAILED: %s' % (ok, len(bad), ', '.join(bad)))
sys.exit(1 if bad else 0)
