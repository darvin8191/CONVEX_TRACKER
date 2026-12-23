# t161_use.py <build folder> [screenshot folder] : audit 1.6.0 findings A4-15, 16, 19, 22, 23 (વપરાશ and Tender ગણતરી)
import sys, os, json, time, datetime, io, base64
from decimal import Decimal as D
from playwright.sync_api import sync_playwright
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
sys.dont_write_bytecode = True
import stub

DIST = os.path.abspath(sys.argv[1])
SHOTS = sys.argv[2] if len(sys.argv) > 2 else None
IST = datetime.timezone(datetime.timedelta(hours=5, minutes=30))
SEED = json.load(open(os.path.join(HERE, 'seed.json'), encoding='utf-8'))
OK = [0]
BAD = []


def chk(name, cond, got=''):
    if cond:
        OK[0] += 1
    else:
        BAD.append(name)
        print('FAIL', name, '|', str(got)[:300])


def main(p):
    now = datetime.datetime(2026, 12, 23, 10, 30, tzinfo=IST)
    stub.CLOCK[0] = int(now.timestamp() * 1000) - int(time.time() * 1000)
    b = stub.chrome(p)
    sheet = stub.Sheet('mud', SEED)
    srv, U = stub.start(DIST, sheet)
    c = b.new_context(viewport={'width': 390, 'height': 844}, timezone_id='Asia/Kolkata', locale='en-IN', has_touch=True, is_mobile=True, service_workers='block', accept_downloads=True)
    pg = c.new_page()
    ev = pg.evaluate
    errs = []
    pg.on('pageerror', lambda e: errs.append(str(e)[:300]))
    pg.add_init_script("localStorage.setItem('mj3', JSON.stringify({set:{wel:'off'}}))")
    pg.clock.set_system_time(now)
    pg.goto(U + '/index.html')
    pg.wait_for_function("typeof S!=='undefined' && S.loaded")
    ev("typeof mjwEnd==='function'&&mjwEnd()")
    ev("sheetCloud()")
    pg.fill('#c-url', U + '/exec')
    pg.fill('#c-key', stub.OWNER_KEY)
    pg.tap('[data-act="cloud-connect"]')
    pg.wait_for_function("Sync.state==='ok' && S.rec.size>2000", timeout=60000)
    pg.wait_for_timeout(300)
    ev("closeAllSheets()")
    s = ev("sites(true)[0].id")
    ev("(x)=>setSite(x)", s)
    ev("()=>{for(const r of [...S.rec.values()]) if(r.t==='bill') putLocal(Object.assign({},r,{x:true}),{silent:true})}")

    def setv(i, v):
        ev("""([i,v])=>{const e=document.getElementById(i); if(!e) throw new Error('no '+i); if(e.dataset.form==='chips'){[...e.querySelectorAll('.chip')].find(c=>c.dataset.v===v).click();return;} e.value=v; e.dispatchEvent(new Event('input',{bubbles:true})); e.dispatchEvent(new Event('change',{bubbles:true}));}""", [i, v])

    def of(a):
        ev("(a)=>topSheet().querySelector('[data-of=\"'+a+'\"]').click()", a)

    def boq(items):
        ev("([s,b])=>boqSave(s,b)", [s, [dict(key='i%d' % i, no=str(i), desc=d, par='', unit=u, qty=q, rate=1, amount=q) for i, (d, u, q) in enumerate(items, 1)]])

    def bill(i, it, q, u):
        ev("(r)=>putLocal(r)", dict(id=i, t='bill', s=s, pt='lfV3', d='2026-12-01', a=1, it=it, q=q, qu=u, c='mat', n='', m='', p=''))

    def rows():
        return {r['k']: r for r in ev("(s)=>useCalc(s,'boq').rows", s)}

    def body():
        return ev("()=>topSheet().querySelector('.sh-b').innerText")

    def shot(name, sel=None):
        if not SHOTS:
            return
        for w, h in ((360, 740), (390, 844)):
            pg.set_viewport_size({'width': w, 'height': h})
            if sel:
                ev("(q)=>{const e=topSheet().querySelector(q); e&&e.scrollIntoView({block:'center'})}", sel)
            pg.wait_for_timeout(500)
            pg.screenshot(path=os.path.join(SHOTS, '%s_%d.png' % (name, w)))
        pg.set_viewport_size({'width': 390, 'height': 844})

    # ---- A4-19: structural steel is not reinforcement
    boq([('TMT reinforcement Fe500', 'MT', 8), ('Structural steel work in gantry', 'Kg', 5000), ('MS angle and channel fabrication', 'Kg', 150)])
    chk('19 auditor case: 8,240 kg', abs(rows()['stl']['need'] - 8240) < 0.01, rows()['stl']['need'])
    yes = ['Providing reinforcement for RCC work', 'TMT Fe 500 D', 'HYSD bars', 'Fe-415 steel', 'Rebar for foundation', 'Steel bars cut, bent and placed',
           'સળિયા કામ', 'લોખંડ', 'TMT reinforcement for gantry structure foundation']
    no = ['Structural steel work in gantry', 'Fabrication and erection of steel structure', 'MS sections, angle, channel', 'MS flat bar grill', 'Steel truss and joist',
          'MS plate', 'લોખંડનું સ્ટ્રક્ચર']
    for d in yes:
        k = ev("(d)=>useClass({desc:d,unit:'kg'}).k", d)
        chk('19 reinforcement: ' + d, k == 'stl', k)
    for d in no:
        k = ev("(d)=>useClass({desc:d,unit:'MT'}).k", d)
        chk('19 not reinforcement: ' + d, k == 'no', k)

    # ---- A4-16: M25 and above, cement as a range until his own figure
    ev("()=>{for(const r of [...S.rec.values()]) if(r.t==='bill') putLocal(Object.assign({},r,{x:true}),{silent:true})}")
    boq([('RCC M25', 'Cum', 100)])
    OKMSG = 'બરાબર (તમારી mix design લખશો તો ચોક્કસ કહેવાશે)'
    for bags, st in ((600, 'under'), (626, 'under'), (628, 'ok'), (660, 'ok'), (820, 'ok'), (824, 'ok'), (826, 'over'), (1000, 'over')):
        bill('m3', 'cem', bags, 'bag')
        r = rows()['cem']
        chk('16 M25 %d bags → %s' % (bags, st), r['st'] == st and (st != 'ok' or r['msg'] == OKMSG), (r['st'], r['msg']))
    bill('m3', 'cem', 820, 'bag')
    ev("MO.open('use')")
    t = body()
    chk('16 screen shows 660 થી 750 થેલી', '660 થી\n750 થેલી' in t, t[:400])
    shot('use_range', '.us-tbl')
    how = ev("()=>topSheet().querySelector('.us-how').textContent")
    chk('16 working line has both figures', '6.60 થી 7.50 થેલી' in how, how[:300])
    # ---- A4-15: the sand and aggregate rule reads the way the sum runs
    chk('15 last line', 'રેતી 1 cum = 1.6 ton · કપચી 1 cum = 1.5 ton' in how, how[-200:])
    doc = json.dumps(ev("(s)=>{USE.site=s; USE.basis='boq'; return useDoc()}", s), ensure_ascii=False)
    chk('16 paper shows the range', '660.00 to 750.00' in doc, doc[:600])
    of('use:norm')
    lab = ev("()=>['un-ts','un-ta','un-h25'].map(i=>{const e=document.getElementById(i), f=e.closest('.fld'); return [f.querySelector('label').textContent, e.value, e.placeholder, f.innerText]})")
    chk('15 sand label', lab[0][0] == 'રેતી: 1 cum = કેટલા ton' and lab[0][1] == '1.6', lab[0])
    chk('15 aggregate label', lab[1][0] == 'કપચી: 1 cum = કેટલા ton' and lab[1][1] == '1.5', lab[1])
    chk('15 usual range hint', 'સામાન્ય રીતે 1.5 થી 1.7' in lab[0][3], lab[0][3])
    chk('16 M25 box empty, range as placeholder', lab[2][1] == '' and lab[2][2] == '6.6 થી 7.5', lab[2])
    shot('norm_h25', '#un-h25')
    shot('norm_ts', '#un-ts')
    # saving the sheet untouched writes no figure of his own
    of('use:nsave')
    n = ev("()=>mudAll('norm').filter(x=>x.v.use===1).pop().v.n")
    chk('16 untouched save stores nothing', n == {}, n)
    chk('16 still a range', rows()['cem']['msg'] == OKMSG, rows()['cem']['msg'])
    # he writes his own figure, the same as the site one: judged by it
    of('use:norm')
    setv('un-h25', '7.5')
    of('use:nsave')
    bill('m3', 'cem', 660, 'bag')
    r = rows()['cem']
    chk('16 own 7.5: 660 is short, as before', r['st'] == 'under' and r.get('lo') is None and abs(r['need'] - 750) < 0.01, r)
    of('use:norm')
    chk('16 own figure stays in the box', ev("document.getElementById('un-h25').value") == '7.5')
    ev("closeSheet()")
    # a note written by 1.6.0 reads the same
    ev("()=>{const r=mudAll('norm').filter(x=>x.v.use===1).pop(); mudPut('norm',{use:1,n:{h25:6.8},t:{}},{id:r.id})}")
    bill('m3', 'cem', 680, 'bag')
    r = rows()['cem']
    chk('16 1.6.0 own figure', r['msg'] == 'બરાબર' and abs(r['need'] - 680) < 0.01, r)
    ev("()=>mudAll('norm').forEach(r=>mudDel(r.id))")
    # below M25: as before
    boq([('PCC 1:2:4', 'Cum', 100)])
    nd = rows()['cem']['need']
    for f, st in ((0.88, 'under'), (0.92, 'ok'), (1.08, 'ok'), (1.12, 'over')):
        bill('m3', 'cem', round(nd * f, 2), 'bag')
        r = rows()['cem']
        chk('16 M15 %.2f → %s' % (f, st), r['st'] == st and r.get('lo') is None and (st != 'ok' or r['msg'] == 'બરાબર'), r)
    ev("closeAllSheets()")

    # ---- A4-22: the break-even shown never already loses
    ev("MO.open('tender')")
    pg.wait_for_selector('#td-est')

    def tender(est, cost, pct, dr='b'):
        for i, v in (('est', est), ('cm', 'rs'), ('cost', cost), ('pct', pct), ('dir', dr)):
            setv('td-' + i, v)
        return ev("(o)=>tdCalc(tdRead(o)).r", ev_handle())

    def ev_handle():
        return pg.evaluate_handle("topSheet()")

    for est, cost, want in (('250000000', '198861000', -20.45), ('250000000', '198850000', -20.46), ('10000000', '8000000', -20), ('10000000', '11234567', 12.35), ('10000000', '9999999', 0), ('10000000', '10000001', 0.01)):
        r = tender(est, cost, '10')
        chk('22 be %s/%s = %s' % (cost, est, want), r['be'] == want, r['be'])
        q = D(est) * (1 + D(str(r['be'])) / 100)
        chk('22 no loss at the shown %% (%s)' % cost, q >= D(cost), q - D(cost))
    tender('250000000', '198861000', '20.45')
    t = ev("document.getElementById('td-out').innerText")
    chk('22 screen: 20.45% નીચે', '20.45% નીચે' in t and '-₹' not in t.split('રોકાતા')[0], t[:300])

    # ---- A4-23: the two lines
    a = 'અંદાજ અને ખર્ચ બંને GST સાથે કે બંને વગર લખો. Labour cess (1%) અને પાછી ન મળે તે બીજી કપાત ખર્ચમાં ગણી લો.'
    z = 'આ વધુમાં વધુ છે: ત્રણેય ભાગ્યે જ એકસાથે રોકાય. કામ ચલાવવાના પૈસા આમાં નથી.'
    t = body()
    chk('23 GST and cess line', a in t, t[:500])
    chk('23 upper limit line', z in t, t[-900:])
    shot('tender_top', '#td-out')
    shot('tender_held', '#td-out .mo-kv .tot')
    shot('tender_line', '#td-name')
    chk('no script error', not errs, errs)
    b.close()


with sync_playwright() as p:
    main(p)
print('%d checks passed' % OK[0] + (', %d FAILED' % len(BAD) if BAD else ''))
sys.exit(1 if BAD else 0)
