# t161_co.py <build folder> : small points added while the 1.6.1 fixes were put together (material use, norms)
import sys, os, json, time, datetime
from playwright.sync_api import sync_playwright
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
sys.dont_write_bytecode = True
import stub

DIST = os.path.abspath(sys.argv[1])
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
    c = b.new_context(viewport={'width': 390, 'height': 844}, timezone_id='Asia/Kolkata', locale='en-IN', has_touch=True, is_mobile=True, service_workers='block')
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

    def setv(i, v):
        ev("""([i,v])=>{const e=document.getElementById(i); if(!e) throw new Error('no '+i); e.value=v; e.dispatchEvent(new Event('input',{bubbles:true})); e.dispatchEvent(new Event('change',{bubbles:true}));}""", [i, v])

    def of(a):
        ev("(a)=>topSheet().querySelector('[data-of=\"'+a+'\"]').click()", a)

    def toast():
        return ev("()=>[...document.querySelectorAll('#toasts .toast')].map(t=>t.textContent).join(' | ')")

    # ---- steel said with a word of concrete is reinforcement; with a word of structural work it is not
    for d, want in (('Steel for RCC work', 'stl'), ('Providing steel in R.C.C. footing', 'stl'), ('સ્ટીલ કોંક્રિટ માટે', 'stl'), ('Structural steel for RCC building frame', 'no'), ('Steel work in gantry', 'no'), ('M.S. steel sections', 'no')):
        k = ev("(d)=>useClass({desc:d,unit:'kg'}).k", d)
        chk('steel: %s → %s' % (d, want), k == want, k)

    # ---- sand and aggregate: a figure below 1 answers the old question ("1 ton = કેટલા cum"); it is refused, and one that is stored is shown
    ev("([s])=>boqSave(s,[{key:'i1',no:'1',desc:'PCC 1:4:8',par:'',unit:'Cum',qty:10,rate:1,amount:10}])", [s])
    ev("MO.open('use')")
    of('use:norm')
    setv('un-ts', '0.625')
    of('use:nsave')
    t = toast()
    n = ev("()=>((mudAll('norm').filter(x=>x.v&&x.v.use===1).pop()||{v:{}}).v.n)||{}")
    chk('norm: sand 0.625 is refused with the reason', '1 ton થી વધારે' in t and 'ts' not in n, (t, n))
    setv('un-ts', '1.55')
    setv('un-ta', '0.7')
    of('use:nsave')
    n = ev("()=>((mudAll('norm').filter(x=>x.v&&x.v.use===1).pop()||{v:{}}).v.n)||{}")
    chk('norm: aggregate 0.7 is refused too', 'ta' not in n and 'ts' not in n, n)
    setv('un-ta', '1.45')
    of('use:nsave')
    n = ev("()=>mudAll('norm').filter(x=>x.v&&x.v.use===1).pop().v.n")
    chk('norm: 1.55 and 1.45 are kept', n.get('ts') == 1.55 and n.get('ta') == 1.45, n)
    ev("closeAllSheets()")
    # a figure that 1.6.0 let him store
    ev("()=>{const r=mudAll('norm').filter(x=>x.v&&x.v.use===1).pop(); mudPut('norm',Object.assign({},r.v,{n:Object.assign({},r.v.n,{ts:0.625})}),{id:r.id})}")
    ev("MO.open('use')")
    w = ev("()=>{const e=topSheet().querySelector('.us-inv'); return e?e.textContent:''}")
    chk('use: a stored figure below 1 is pointed out', '1 cum = કેટલા ton' in w and '1 થી નાનો' in w, w)
    ev("()=>{const r=mudAll('norm').filter(x=>x.v&&x.v.use===1).pop(); mudPut('norm',Object.assign({},r.v,{n:Object.assign({},r.v.n,{ts:1.6})}),{id:r.id})}")
    ev("closeAllSheets()")
    ev("MO.open('use')")
    w = ev("()=>!!topSheet().querySelector('.us-inv')")
    chk('use: no such line with a right figure', w is False, w)
    ev("closeAllSheets()")
    chk('no script error', not errs, errs)
    b.close()


with sync_playwright() as p:
    main(p)
print('%d checks passed' % OK[0] + (', %d FAILED' % len(BAD) if BAD else ''))
sys.exit(1 if BAD else 0)
