#!/usr/bin/env python3
"""t161_opt.py <build folder> [folder for pictures] : what leaves the phone (findings A6-2 to A6-5, A6-8 to A6-11 of the 1.6.0 audit).
Google and the owner's script are played here; nothing leaves this machine."""
import sys, os, json, time, datetime
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE); sys.dont_write_bytecode = True
import stub
from playwright.sync_api import sync_playwright
NEW = os.path.abspath(sys.argv[1]); SHOT = sys.argv[2] if len(sys.argv) > 2 else ''
NOW = datetime.datetime(2026, 12, 23, 10, 30, tzinfo=datetime.timezone(datetime.timedelta(hours=5, minutes=30)))
stub.CLOCK[0] = int(NOW.timestamp() * 1000) - int(time.time() * 1000)
SEED = json.load(open(os.path.join(HERE, 'seed.json'), encoding='utf-8'))
URL = 'https://script.google.com/macros/s/TESTDEPLOYMENT/exec'; KEY = 'TESTKEY0123456789abcdefghijkl'
EAR = 'બોલો ત્યારે અવાજ લખાણ બનાવવા Chrome (Google) પાસે જાય છે. ન મોકલવું હોય તો લખો.'
MOUTH = 'જવાબ વાંચવાનો અવાજ phone માં નથી: લખાણ Google પાસે જાય છે'
NAMES = 'વાક્ય સાથે મજૂર, ગેંગ અને પાર્ટીનાં નામ પણ Google ને જાય છે (ઉછીના આપનારનાં નહીં)'
INIT = """localStorage.getItem('mj3')||localStorage.setItem('mj3',JSON.stringify({set:{wel:'off'}}));
window.webkitSpeechRecognition=window.SpeechRecognition=class{start(){} stop(){this.onend&&this.onend()} abort(){}};
window.__voice=[{lang:'gu-IN',name:'far',localService:false}];
Object.defineProperty(window,'speechSynthesis',{configurable:true,value:{getVoices:()=>window.__voice,speaking:false,pending:false,cancel(){},speak(){},addEventListener(){},removeEventListener(){}}});
window.SpeechSynthesisUtterance=window.SpeechSynthesisUtterance||class{};"""
n = bad = 0
def ok(what, c, more=''):
    global n, bad
    n += 1
    if not c: bad += 1; print('FAIL', what, str(more)[:400])
class Script:
    """The owner's Apps Script as 1.6.1 has it: rows stay until they are acknowledged."""
    def __init__(s): s.rows = []; s.log = []; s.mode = ''; s.ai = []; s.other = []
    def add(s, a, b, kind='tg'): s.rows = (s.rows + [dict(id='m%04d' % i, at='2026-12-23T04:00:00Z', kind=kind, **{'from': 'me'}, text='msg %d' % i, sub='') for i in range(a, b)])[-200:]
    def route(s, route):
        r = route.request; u = r.url
        if u.startswith(s.U) or u.startswith(('data:', 'blob:')): return route.continue_()
        def give(o): return route.fulfill(status=200, content_type='application/json', headers={'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': '*'}, body=json.dumps(o, ensure_ascii=False))
        if u.startswith('https://generativelanguage.googleapis.com/'):
            if 'generateContent' in u: s.ai.append(r.post_data)
            return give({'models': [{'name': 'models/gemini-2.5-flash', 'supportedGenerationMethods': ['generateContent']}]} if 'generateContent' not in u else {'candidates': [{'content': {'parts': [{'text': '{"text":"ડીઝલ 500 રોકડા"}'}]}}]})
        if u != URL: s.other.append(u); return route.abort()
        q = json.loads(r.post_data or '{}'); op = q.get('op')
        if s.mode == 'nonet': return route.abort()
        s.log.append(q)
        if q.get('key') != KEY: return give({'ok': False})
        if op == 'inbox':
            if s.mode == 'lost': return route.abort()          # the script has answered, the answer is lost
            return give({'ok': True, 'items': s.rows})
        if op == 'ack':
            if s.mode == 'noack': return route.abort()
            had = len(s.rows); s.rows = [x for x in s.rows if x['id'] not in q['ids']]; return give({'ok': True, 'n': had - len(s.rows), 'left': len(s.rows)})
        return give({'ok': True, 'v': '1.1', 'n': len(q.get('items', []))})
    def ops(s): return [q['op'] for q in s.log]

with sync_playwright() as p:
    b = stub.chrome(p); G = Script()
    def phone(key, w=390, h=844):
        srv, U = stub.start(NEW, stub.Sheet('mud', [dict(r) for r in SEED])); G.U = U
        c = b.new_context(viewport={'width': w, 'height': h}, timezone_id='Asia/Kolkata', locale='en-IN', has_touch=True, is_mobile=True, service_workers='block')
        c.add_init_script(INIT); c.route('**/*', G.route); pg = c.new_page(); errs = []; pg.on('pageerror', lambda e: errs.append(str(e)[:300]))
        pg.clock.set_system_time(NOW); pg.goto(U + '/index.html'); pg.wait_for_function("typeof S!=='undefined'&&S.loaded"); pg.evaluate("mjwEnd()")
        pg.evaluate("sheetCloud()"); pg.fill('#c-url', U + '/exec'); pg.fill('#c-key', key); pg.tap('[data-act="cloud-connect"]')
        pg.wait_for_function("Sync.state==='ok'&&S.rec.size>50", timeout=60000); pg.wait_for_timeout(400); pg.evaluate("closeAllSheets()")
        return pg, U, errs
    def shot(pg, name, sel=None):
        if not SHOT: return
        for w, h in ((360, 740), (390, 844)):
            pg.set_viewport_size({'width': w, 'height': h}); pg.wait_for_timeout(350)
            if sel: pg.evaluate("(q)=>{const e=topSheet().querySelector(q);e&&e.scrollIntoView({block:'center'})}", sel); pg.wait_for_timeout(150)
            pg.screenshot(path=os.path.join(SHOT, '%s_%d.png' % (name, w)))
    pg, U, errs = phone(stub.OWNER_KEY); ev = pg.evaluate
    body = lambda: ev("topSheet().querySelector('.sh-b').innerText")
    res = lambda: ev("topSheet().querySelector('#cl-res').textContent")
    box = lambda: ev("(S.meta.mucl.box||[]).map(x=>x.id)")

    # A6-3: the AI reader
    ev("MO.open('ai')"); pg.tap('[data-of="ai:mode"][data-v="gem"]'); ok('AI: the screen says that names go', NAMES in body(), body()); shot(pg, 'ai')
    pg.fill('#ai-key', 'AIzaTESTKEY'); pg.tap('[data-of="ai:save"]'); pg.wait_for_timeout(400); ev("closeAllSheets()")
    ok('AI: it answers', ev("aiRewrite('ડીઝલ પાંચસો રોકડા નાખ્યું')").get('ok') and len(G.ai) == 1)
    lend = ev("parties().filter(x=>x.k==='lender').map(x=>x.n)"); rest = ev("parties().filter(x=>x.k!=='lender').map(x=>x.n)"); sent = ''.join(G.ai)
    ok('AI: there are lenders in the book', len(lend) > 0); ok('AI: no lender is sent', not [x for x in lend if x in sent], [x for x in lend if x in sent]); ok('AI: the other parties still are', all(x in sent for x in rest))

    # A6-4: the mic and the voice
    ev("sheetMunim('')"); ok('mic: the line stands under the box', body().count(EAR) == 1, body()[:300]); shot(pg, 'munim'); ev("closeAllSheets()")
    ev("sheetTalk()"); pg.wait_for_timeout(300); ok('talk settings: where the voice goes', EAR in body(), body()); ok('talk settings: a voice that is not of the phone is told', MOUTH in body(), body()); shot(pg, 'talk', '#tk-can'); ev("closeAllSheets()")
    ev("window.__voice=[{lang:'gu-IN',name:'far',localService:false},{lang:'gu-IN',name:'own',localService:true}]"); ev("sheetTalk()"); pg.wait_for_timeout(300)
    ok('talk settings: the phone\'s own voice needs no such line', MOUTH not in body() and 'ગુજરાતી અવાજ મળ્યો' in body(), body()); ev("closeAllSheets()")

    # A6-5, A6-10: the screen of the script
    ev("sheetNight()"); t = body(); ok('script screen: Telegram is named', 'Telegram પાસેથી પણ જાય છે' in t and 'બધું તમારા પોતાના Google account' not in t, t[:400])
    pg.fill('#cl-url', URL); pg.fill('#cl-key', 'k' * 23); pg.tap('[data-of="cloud:test"]'); pg.wait_for_timeout(300)
    ok('a KEY under 24 characters is told here', 'KEY ટૂંકી છે' in res() and not G.log, res())
    pg.fill('#cl-key', KEY); pg.tap('[data-of="cloud:test"]'); pg.wait_for_timeout(300); ok('the KEY works', 'ચાલે છે' in res(), res()); shot(pg, 'cloud')
    ok('off: no button that would start the messages', ev("!topSheet().querySelector('[data-of=\"cloud:send\"]')"))

    # A6-2: no message is lost, none is shown twice
    def get(): pg.tap('[data-of="cloud:get"]'); pg.wait_for_timeout(500); return res()
    G.add(0, 5); G.mode = 'lost'; r = get(); ok('the answer is lost: said so, nothing gone', not box() and len(G.rows) == 5, (r, box()))
    G.mode = 'noack'; r = get(); ok('the next one brings them', len(box()) == 5 and '5 નવા message આવ્યા' in r, r)
    G.mode = ''; r = get(); ok('they come again (ack lost) and are not shown twice', len(box()) == 5 and 'નવો message નથી' in r, (r, len(box()))); ok('and now the script has let them go', not G.rows, len(G.rows))
    G.add(5, 7); G.mode = 'noack'; get(); pg.locator('[data-of="cloud:rm"]').last.tap(); pg.wait_for_timeout(200); G.mode = ''; get()
    ok('one he has taken out does not come back', 'm0006' not in box() and 'm0005' in box(), box())
    ev("()=>{S.meta.mucl.box=[];persistMeta();topSheet().moRedraw()}"); G.rows = []; G.add(100, 300); r = get()
    ok('200 came: 200 are here', len(box()) == 200 and box()[0] == 'm0100', len(box())); ok('and it says so', '200 નવા message આવ્યા. અહીં હવે કુલ 200 છે.' in r, r); ok('acknowledged only after storing', not G.rows and G.ops()[-1] == 'ack')
    G.add(300, 310); r = get(); ok('no room, none opened: they wait at the script', len(G.rows) == 10 and len(box()) == 200 and box()[0] == 'm0100' and '10 script માં રાહ જુએ છે' in r, r); shot(pg, 'full')
    ev("()=>{const x=S.meta.mucl.box;x[1].done=x[2].done=x[3].done=true;persistMeta()}"); r = get()
    ok('room is made from opened ones only', len(G.rows) == 7 and len(box()) == 200 and box()[0] == 'm0100' and box()[-1] == 'm0302' and 'ખોલેલા 3 કાઢ્યા' in r, (r, len(G.rows)))
    ev("()=>{S.meta.mucl.box=S.meta.mucl.box.slice(100);persistMeta();topSheet().moRedraw()}"); r = get(); ok('the rest follows', not G.rows and box()[-1] == 'm0309' and '7 નવા' in r, r)
    pg.wait_for_timeout(300); pg.reload(); pg.wait_for_function("typeof S!=='undefined'&&S.loaded"); ev("mjwEnd()"); ok('all of it is on disk', len(box()) == 107, len(box()))

    # A6-8: off means off
    ev("sheetNight()"); pg.tap('[data-of="cloud:on"]'); pg.wait_for_timeout(500); q = G.log[-1]; ok('on: the plan is sent', q['op'] == 'plan' and len(q['items']) > 0 and ev("S.meta.mucl.on") is True); shot(pg, 'on')
    pg.tap('[data-of="cloud:on"]'); pg.wait_for_timeout(500); q = G.log[-1]; ok('off: an empty plan is sent', q['op'] == 'plan' and q['items'] == [] and q.get('off') == 1 and not ev("S.meta.mucl.on"), q.get('op')); ok('and it says so', 'સવારે message નહીં આવે' in res(), res()); shot(pg, 'off')
    pg.tap('[data-of="cloud:on"]'); pg.wait_for_timeout(500); G.mode = 'nonet'; pg.tap('[data-of="cloud:on"]'); pg.wait_for_timeout(500); ok('no net: he is told that the script does not know yet', 'હજુ કહેવાયું નથી' in res(), res()); shot(pg, 'offnonet')
    G.mode = ''; k = len(G.log); ev("clAuto()"); pg.wait_for_timeout(300); ok('ten minutes of rest after a failure', len(G.log) == k)
    ev("()=>{CL.fail=0;clAuto()}"); pg.wait_for_timeout(500); ok('then it is told by itself', len(G.log) == k + 1 and G.log[-1]['items'] == [] and G.log[-1].get('off') == 1, G.ops()[k:])
    ev("()=>{CL.fail=0;clAuto()}"); pg.wait_for_timeout(300); ok('once', len(G.log) == k + 1, G.ops()[k:]); ev("closeAllSheets()")

    # A6-9: the phone becomes a supervisor's
    pg.wait_for_timeout(200); ev("()=>{S.meta.mucl.on=true;S.meta.mub={hd:{a:'p'}};persistMeta();for(const k of ['munim','mu-smsay','clo-typ'])localStorage.setItem(k,'{}')}"); k = len(G.log)
    ev("async(a)=>{const h=await Sync.hello(a[0]+'/exec',a[1]); await Sync.attach(h)}", [U, stub.SUP_KEY]); pg.wait_for_timeout(600); ok('it is a member\'s', ev("isMember()") is True)
    ev("async()=>{await clSendPlan(true); await clNet('inbox')}"); ok('nothing is asked of the owner\'s script', len(G.log) == k, G.ops()[k:])
    pg.reload(); pg.wait_for_function("typeof S!=='undefined'&&S.loaded"); pg.wait_for_timeout(7000)
    ok('after a start the secrets are gone', ev("!S.meta.muai&&!S.meta.mucl&&!S.meta.mub"), ev("Object.keys(S.meta)")); ok('the lines in localStorage too', ev("['munim','mu-smsay','clo-typ'].every(k=>localStorage.getItem(k)===null)"))
    pg.reload(); pg.wait_for_function("typeof S!=='undefined'&&S.loaded"); ok('on disk too', ev("!S.meta.muai&&!(S.meta.mucl||{}).key&&!S.meta.mub")); ok('and the script was left alone', len(G.log) == k, G.ops()[k:])
    ev("mjwEnd()"); ev("sheetMunim('')"); ok('the supervisor is told about the mic as well', body().count(EAR) == 1, body()); shot(pg, 'sup'); ev("closeAllSheets()")
    ok('no other address was asked', not G.other, G.other); ok('no script error', not errs, errs)
    b.close()

# A6-11: the licences
for f in ('tesseract.min.js.LICENSE.txt', 'worker.min.js.LICENSE.txt', 'NOTICE-tesseract-core-libraries.txt', 'LICENSE-tesseract-core.txt', 'LICENSE-tesseract.js.md'): ok('ocr/' + f, os.path.exists(os.path.join(NEW, 'ocr', f)))
if bad: print(bad, 'of', n, 'checks failed'); sys.exit(1)
print(n, 'checks passed')
