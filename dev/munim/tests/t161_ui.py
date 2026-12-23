# t161_ui.py <build dir> [shots dir] : the helper's screens on a small phone (audit A5 and the UNDO of a toast over his own sheets)
#   A. UNDO over his panel and the office tools   B. what must fit: 277, 320, 360 px, 130 % text   C. the start   D. mic, photo, invoice list, checks
import sys, os, json, time, datetime, copy, socket
from playwright.sync_api import sync_playwright
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); import stub
APP = sys.argv[1]; SHOT = sys.argv[2] if len(sys.argv) > 2 else ''
if SHOT: os.makedirs(SHOT, exist_ok=True)
IST = datetime.timezone(datetime.timedelta(hours=5, minutes=30)); NOW = datetime.datetime(2026, 12, 23, 18, 45, tzinfo=IST); stub.CLOCK[0] = int(NOW.timestamp() * 1000) - int(time.time() * 1000)
SEED = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'seed.json'), encoding='utf-8')); S1 = next(r['id'] for r in SEED if r['t'] == 'site')
res = []
def ok(name, cond, detail=''):
    res.append(bool(cond)); print(('ok  ' if cond else 'BAD ') + name + ('' if cond else '   ' + str(detail)[:700]), flush=True)
def part(name, f):
    try: f()
    except Exception as e: ok(name + ': the steps can be done', False, str(e).split('Call log')[0][:400])
OFF = "try{if(!localStorage.getItem('mj3'))localStorage.setItem('mj3', JSON.stringify({set:{wel:'off'}}))}catch(e){}"
MUD = r"""() => { const s = sites(true)[0].id, long = 'શ્રી નરેન્દ્રભાઈ પ્રહલાદભાઈ પટેલ એન્ડ સન્સ ';
 const f = mudPut('firm', { n: 'TEST Shreenathji Construction Material Suppliers Firm', addr: 'Unjha', gstin: '24ABCDE1234F1Z5' });
 mudPut('job', { name: 'TEST job', cn: 'GETCO', wo: 'WO/1', gstp: 18, pct: 0 }, { s });
 boqSave(s, [{ key: 'i1', no: '1', desc: 'ખોદકામ: સખત મુરમ અને પથ્થરવાળી જમીનમાં 1.5 મીટર ઊંડાઈ સુધી, lead અને lift સાથે', unit: 'Cum', qty: 123456.789, rate: 1234567.5, amount: 1524157407.12, per: 100 }, { key: 'i2', no: '2', desc: 'RCC M20', unit: 'cum', qty: 120, rate: 6450, amount: 774000 }, { key: 'i3', no: '3', desc: 'Rock cutting', unit: 'cum', qty: 0, rate: 900, amount: 0 }]);
 for (const n of [1, 2]) mudPut('inv', { firm: f.id, site: s, no: 'CB/00' + n, d: '2026-12-0' + n, cn: long + n, ca: 'Mehsana', cg: '', desc: 'Civil work', sac: '9954', taxable: 250000, gstp: 18, kind: 'cg', ra: '', total: 295000 }, { s, d: '2026-12-0' + n });
 mudPut('dt', { label: 'TEST BG ની મુદત', d: '2026-12-26', s, note: '' }, { s, d: '2026-12-26' });
 mudPut('tn', { name: 'TEST tender', dept: '', est: 100, due: '2026-12-25', pct: -5, cost: 1, emd: 1, res: 'pending' }, { d: '2026-12-25' });
}"""
class App:
    def __init__(s, w=360, h=640, who='owner', wel=False, sw='block', init='', clock=True, data=True):
        s.err = []; s.sheet = stub.Sheet('old', SEED if who == 'member' else []); s.srv, s.U = stub.start(APP, s.sheet); s.b = stub.chrome(P)
        s.c = s.b.new_context(viewport={'width': w, 'height': h}, has_touch=True, is_mobile=True, timezone_id='Asia/Kolkata', locale='en-IN', service_workers=sw)
        if not wel: s.c.add_init_script(OFF)
        if init: s.c.add_init_script(init)
        s.pg = s.c.new_page(); s.ev = s.pg.evaluate; s.pg.on('pageerror', lambda e: s.err.append(str(e)[:300]))
        if clock: s.pg.clock.set_system_time(NOW)
        s.go()
        if who == 'member':
            s.ev("sheetCloud()"); s.pg.fill('#c-url', s.U + '/exec'); s.pg.fill('#c-key', stub.SUP_KEY); s.pg.tap('[data-act="cloud-connect"]'); s.pg.wait_for_function("Sync.state === 'ok'", timeout=60000); s.pg.wait_for_timeout(800)
        elif data:
            s.ev("(rs) => { for (const r of rs) putLocal(r, { silent: true, u: r.u }) }", SEED); s.ev(MUD)
        s.ev("() => { closeAllSheets(); render(); return document.fonts.ready.then(() => 1) }"); s.wait(300)
    def go(s): s.pg.goto(s.U + '/index.html'); s.pg.wait_for_function("typeof S!=='undefined' && S.loaded", timeout=60000)
    def wait(s, ms): s.pg.wait_for_timeout(ms)
    def say(s, t): s.ev("(t) => { closeAllSheets(); munimClear(null); document.querySelector('#toasts').innerHTML = ''; sheetMunim(t) }", t); s.wait(900)
    def tool(s, i): s.ev("(i) => { closeAllSheets(); document.querySelector('#toasts').innerHTML = ''; MO.open(i) }", i); s.wait(600)
    def tap(s, q, n=0): l = s.pg.locator(q).nth(n); l.scroll_into_view_if_needed(timeout=2500); l.tap(timeout=2500)
    def zoom(s, k=1.3): s.ev("(k) => { const a = [...document.querySelectorAll('#sheets *')].filter((e) => !e.closest('svg')).map((e) => [e, parseFloat(getComputedStyle(e).fontSize)]); for (const [e, f] of a) e.style.setProperty('font-size', f * k + 'px', 'important') }", k); s.wait(150)
    def shot(s, n):
        if SHOT: s.pg.screenshot(path=os.path.join(SHOT, n + '.png'))
    def undo(s): s.pg.locator('#toasts [data-act="toast-undo"]').tap(timeout=1800); s.wait(350)
    def end(s): e = s.err; s.b.close(); s.srv.shutdown(); s.srv.server_close(); return e
LIVE = "[...S.rec.values()].filter((r) => !r.x && r.t !== 'mud').length"
OUT = r"""(q) => { const b = [...document.querySelectorAll('#sheets .ov')].pop().querySelector('.sh-b'), R = b.getBoundingClientRect(), g = document.createRange(); const o = [];
 if (b.scrollWidth > b.clientWidth + 1) o.push('sheet slides ' + (b.scrollWidth - b.clientWidth));
 for (const e of b.querySelectorAll(q)) { const c = e.closest('.card') || b, k = c.getBoundingClientRect(); g.selectNodeContents(e); const r = e.getBoundingClientRect(), t = g.getBoundingClientRect(); if (!r.width) { o.push('unseen ' + e.className); continue } if (Math.max(r.right, t.right) > Math.min(k.right, R.right) + 1) o.push(e.className + ' +' + Math.round(Math.max(r.right, t.right) - Math.min(k.right, R.right))); if (getComputedStyle(e).textOverflow === 'ellipsis' && t.width > r.width + 0.6) o.push('cut ' + e.textContent); }
 return o }"""
FREE = r"""() => { const t = document.querySelector('#toasts .toast').getBoundingClientRect(), o = [...document.querySelectorAll('#sheets .ov')].pop(); const hit = (e) => { if (!e) return false; const r = e.getBoundingClientRect(); return r.width > 0 && Math.min(t.right, r.right) - Math.max(t.left, r.left) > 1 && Math.min(t.bottom, r.bottom) - Math.max(t.top, r.top) > 1 }; const b = o.querySelector('#toasts button'); return ['#mu-s', '#mu-t', '.mu-rec', '[data-act="sheet-close"]', '.sh-f .btn'].filter((q) => hit(o.querySelector(q))) }"""
FIVE = 'ડીઝલ 2000 રોકડા\nચા નાસ્તો 350 upi થી\nકાળુને 5000 ઉપાડ\nઅંબુજાને બેંકથી 15000 ચૂકવ્યા\nBanas Sand રેતી 5 બ્રાસ 7500'
def undo_all():
    A = App()
    def one():
        n = A.ev(LIVE); A.say('ડીઝલ 2000 રોકડા'); A.pg.tap('#mu-s'); A.wait(500); ok('Save of one card writes one entry', A.ev(LIVE) == n + 1)
        ok('the toast covers neither Save, the box, the mic nor the × of the panel', A.ev(FREE) == [], A.ev(FREE)); A.shot('undo-panel-360x640'); A.undo(); ok('UNDO over his panel: the entry is gone again', A.ev(LIVE) == n and A.ev("!!document.querySelector('#mu-t')"), A.ev(LIVE) - n)
    def three():
        n = A.ev(LIVE); A.say('ડીઝલ 2000 રોકડા\nચા નાસ્તો 350 upi થી\nકાળુને 5000 ઉપાડ'); A.pg.tap('#mu-s'); A.wait(500); a = A.ev(LIVE) - n; A.shot('undo-three'); A.undo(); ok('UNDO after Save of three cards', a == 3 and A.ev(LIVE) == n, [a, A.ev(LIVE) - n])
    def partly():
        n = A.ev(LIVE); A.say('ડીઝલ 2000 રોકડા\nકાળુને ઉપાડ આપ્યો'); c = A.ev("MuS.res.drafts.length"); A.pg.tap('#mu-s'); A.wait(500); a = A.ev(LIVE) - n; A.ev("() => { const t = document.querySelector('#sheets .sh-b'); t.scrollTop = 0 }"); A.shot('undo-cards'); f = A.ev(FREE)
        ok('with a card left in the panel the toast is clear of Save and the box too', f == [], f); A.undo(); ok('UNDO beside a card that waits: the entry is gone and its card is there again', a == 1 and A.ev(LIVE) == n and A.ev("MuS.res.drafts.length") == c, [a, A.ev(LIVE) - n, A.ev("MuS.res.drafts.length"), c])
    def date():
        A.tool('dts'); q = "mudAll('dt').filter((r) => r.v.label === 'TEST BG ની મુદત').length"; A.pg.on('dialog', lambda d: d.accept())
        A.pg.locator('#sheets .it', has_text='TEST BG').first.tap(); A.wait(300)
        A.tap('#sheets [data-of="dts:del"]'); A.wait(400)
        if A.ev(q): A.tap('#sheets [data-of="dts:del"]'); A.wait(400)
        z = A.ev(q); A.shot('undo-date'); A.undo(); ok('Delete of a date in તારીખો: UNDO brings it back on the screen', z == 0 and A.ev(q) == 1 and 'TEST BG' in A.ev("topSheet().innerText"), [z, A.ev(q)])
    def last():
        A.say('ડીઝલ 2222 રોકડા'); A.pg.tap('#mu-s'); A.wait(900); n = A.ev(LIVE); A.say('છેલ્લી entry'); A.tap('#mu-r [data-go="tx-edit"]'); A.wait(700); A.tap('#sheets [data-act="tx-del"]'); A.wait(500)
        if A.ev(LIVE) == n: A.tap('#sheets [data-act="tx-del"], #sheets [data-act="tx-del-yes"]'); A.wait(500)
        z = A.ev(LIVE); g = '2,222' in A.ev("document.querySelector('#mu-r').innerText"); A.shot('undo-last-entry'); A.undo(); A.wait(200); b = '2,222' in A.ev("document.querySelector('#mu-r').innerText"); ok('Delete of an entry opened from “છેલ્લી entry”: UNDO brings it back, in the list too', z == n - 1 and A.ev(LIVE) == n and not g and b, [z - n, A.ev(LIVE) - n, g, b])
    def inv():
        A.tool('inv'); q = "mudAll('inv').length"; n = A.ev(q); A.tap('#sheets [data-of="inv:del"]'); A.wait(600); A.tap('#sheets [data-of="inv:del"]'); A.wait(300); z = A.ev(q); A.undo();  # asked once first: "ચોક્કસ કાઢવું?" ok('Delete of an invoice: UNDO', z == n - 1 and A.ev(q) == n, [n, z, A.ev(q)])
    def boq():
        A.tool('boq'); q = "boqItems(sites(true)[0].id).length"; A.tap('#sheets [data-of="boq:it"]', 1); A.wait(250); A.tap('#sheets [data-of="boq:eddel"]'); A.wait(300); z = A.ev(q); A.undo(); ok('Delete of a BOQ item: UNDO', z == 2 and A.ev(q) == 3, [z, A.ev(q)])
    def app_form():
        A.ev("() => { closeAllSheets(); sheetTx({ t: 'exp' }); toast('TEST', () => {}) }"); A.wait(200); r = A.ev("() => { const t = document.querySelector('.toast'); return [getComputedStyle(t).pointerEvents, getComputedStyle(t.querySelector('button')).display] }"); ok('over a form of the app the toast stays as the app has it', r == ['none', 'none'], r)
        A.ev("() => { closeAllSheets(); sheetMunim(''); toast('TEST', () => {}) }"); A.wait(150); a = A.ev("getComputedStyle(document.querySelector('.toast button')).display"); A.ev("sheetTx({ t: 'exp' })"); A.wait(100); b = A.ev("getComputedStyle(document.querySelector('.toast button')).display"); ok('and when a form of the app opens over it, its button goes', a != 'none' and b == 'none', [a, b])
        A.ev("() => { closeAllSheets(); sheetMunim(''); MO.open('boq'); toast('TEST', () => bqRedraw()) }"); A.wait(150); A.ev("closeSheet()"); A.wait(100); b = A.ev("getComputedStyle(document.querySelector('.toast button')).display"); ok('a tool closed: its UNDO is not offered over the sheet below', b == 'none', b)
    def drop():
        A.say(FIVE); T = "[...document.querySelectorAll('#mu-r .mu-v')].map((e) => e.textContent).join('|')"; w = A.ev(T); A.tap('[data-mu="drop"]', 1); A.wait(250); m = A.ev("document.querySelector('#toasts').textContent"); x = A.ev(T); A.shot('drop'); A.undo(); ok('× on a card says “card કાઢ્યું” and UNDO puts it back in its place', 'card કાઢ્યું' in m and x != w and A.ev(T) == w, [m, w, x, A.ev(T)])
        A.say('ડીઝલ 2000 રોકડા'); A.tap('[data-mu="mode"][data-v="upi"]'); A.wait(200); A.tap('[data-mu="drop"]'); A.wait(250); e = A.ev("document.querySelector('#mu-t').value"); A.undo(); ok('the only card too: his words and what he tapped are there again', e == '' and A.ev("document.querySelector('#mu-t').value") == 'ડીઝલ 2000 રોકડા' and A.ev("MuS.res.drafts.length === 1 && MuS.res.drafts[0].m === 'upi'"), [e, A.ev("MuS.res && MuS.res.drafts.map((d) => d.m)")])
        A.wait(700); n = A.ev(LIVE); A.pg.tap('#mu-s'); A.wait(400); ok('and it can be saved', A.ev(LIVE) == n + 1)  # Save takes no tap for 600 ms after it comes under the finger
    for f in (one, three, partly, date, last, inv, boq, app_form, drop): part(f.__name__, f)
    e = A.end(); ok('no script error in all this', not e, e)
def fit_all():
    for w, h, z in ((277, 492, 1), (320, 640, 1), (360, 640, 1.3)):
        A = App(w, h, data=True)
        def cards():
            A.say(FIVE)
            if z != 1: A.zoom(z)
            r = A.ev(OUT, '.mu-x, .mu-v'); ok('%d px, text ×%s: ✎, × and the amounts are inside the cards' % (w, z), r == [], r); A.shot('cards-%d-%s' % (w, z))
        part('cards %d' % w, cards)
        if w == 360:
            def big():
                A.say('ડીઝલ 123456789.50 રોકડા\nઅંબુજાને બેંકથી 123456789.50 ચૂકવ્યા'); A.zoom(z); r = A.ev(OUT, '.mu-v'); ok('₹12 crore on a card stays inside it', r == [], r); A.shot('card-big')
            def ca():
                A.tool('cafile'); A.zoom(z); r = A.ev(OUT, '#ca-kpi .v'); ok('CA ની file: no figure ends in “…”', r == [], r); A.shot('ca')
            def boq():
                A.tool('boq'); A.zoom(z); r = A.ev(OUT, '.bq-tbl .bq-l2'); n = A.ev("document.querySelectorAll('.bq-tbl .bq-l2').length"); s = A.ev("(() => { const e = document.querySelector('.bq-tbl').parentElement; return e.scrollWidth - e.clientWidth })()"); ok('BOQ: every figure is seen without sliding', r == [] and n == 4 and s <= 1, [r, n, s]); A.ev("document.querySelector('.bq-tbl').scrollIntoView()"); A.shot('boq-130')
            def use():
                A.tool('use'); A.zoom(z); n = A.ev("document.querySelectorAll('.us-tbl td.r').length"); r = A.ev(OUT, '.us-tbl td.r, .us-tbl th.r'); s = A.ev("(() => { const e = document.querySelector('.us-tbl').parentElement; return e.scrollWidth - e.clientWidth })()"); ok('વપરાશ: the ફરક column is seen', n > 0 and r == [] and s <= 1, [n, r, s]); b = A.ev("[...document.querySelectorAll('.us-tbl td.r')].filter((e) => { const g = document.createRange(); g.selectNodeContents(e); return new Set([...g.getClientRects()].map((q) => Math.round(q.top))).size > 1 + e.querySelectorAll('br').length }).map((e) => e.innerText)"); ok('and no figure of it is broken into two lines', b == [], b); A.ev("document.querySelector('.us-tbl').scrollIntoView()"); A.shot('use-130')
            for f in (big, ca, boq, use): part(f.__name__, f)
        e = A.end(); ok('no script error (%d px)' % w, not e, e)
    A = App()
    def size():
        A.say('ડીઝલ 2000 રોકડા'); r = A.ev("() => { const [a, b] = [...document.querySelectorAll('.mu-x')].map((e) => e.getBoundingClientRect()); return [a.width, a.height, b.width, b.height, b.left - a.right, document.querySelector('.mu-day').getBoundingClientRect().height, Math.min(...[...document.querySelectorAll('.mh-lang .chip.sm')].map((e) => e.getBoundingClientRect().height))] }"); ok('✎ and × 44 × 44 with 6 px between; day and language chips 40 px', r[:4] == [44] * 4 and round(r[4]) == 6 and r[5] >= 40 and r[6] >= 40, r)
    def boq():
        A.tool('boq'); t = A.ev("[...document.querySelectorAll('.bq-tbl .bq-l2')].map((e) => e.innerText.replace(/\\s+/g, ' ').trim())"); ok('the line under the words: quantity × rate = amount, “/ 100 Cum”, “rate only”', len(t) == 4 and '/ 100 Cum' in t[0] and t[0].count('=') == 1 and t[1].startswith('120 cum ×') and t[1].endswith('= ₹7,74,000') and t[2].startswith('rate only') and '=' not in t[2], t); print('    ', t); A.ev("document.querySelector('.bq-tbl').scrollIntoView()"); A.shot('boq-360')
        A.tap('[data-of="boq:my"]'); A.wait(300); s = A.ev("(() => { const e = document.querySelector('.bq-tbl').parentElement; return e.scrollWidth - e.clientWidth })()"); ok('with મારો ભાવ too nothing slides', s <= 1, s); A.ev("document.querySelector('.bq-tbl').scrollIntoView()"); A.shot('boq-my')
        A.pg.set_viewport_size({'width': 600, 'height': 800}); A.wait(200); ok('on a wide screen the columns are as before', A.ev("getComputedStyle(document.querySelector('.bq-tbl th:last-child')).display") == 'table-cell' and A.ev("[...document.querySelectorAll('.bq-tbl .bq-l2')].every((e) => !e.offsetWidth)")); A.pg.set_viewport_size({'width': 360, 'height': 640})
    def inv():
        A.tool('inv'); r = A.ev(OUT, '.ca-l .t2'); ok('saved invoices: the whole name is read', r == [], r); A.ev("document.querySelector('#sheets .ca-l').scrollIntoView()"); A.shot('inv')
    def checks():
        r = A.ev("() => { const d = document.createElement('div'); d.innerHTML = [1, 2, 3].map((lv) => muRow({ lv, t: 'TEST', sub: '' })).join(''); return [...d.querySelectorAll('.t1')].map((e) => e.textContent) }"); ok('the red kind of a check carries a ⚠', r == ['⚠ TEST', 'TEST', 'TEST'], r); A.ev("() => { closeAllSheets(); openSheet('આજની તપાસ', munimChecks(), '<button class=\"btn grow\" data-act=\"sheet-close\">બંધ કરો</button>') }"); A.wait(300); A.shot('checks')
    for f in (size, boq, inv, checks): part(f.__name__, f)
    e = A.end(); ok('no script error (360 px)', not e, e)
def start():
    A = App(init="window.__c = []; addEventListener('DOMContentLoaded', () => { const f = window.munimCount; let bar = window.munimBar; window.munimCount = function () { window.__c.push(!!document.querySelector('.mu-float .mj-fab')); return f.apply(this, arguments) } });")
    def count():
        A.ev("() => { const y = muMu(); y.yad.push({ id: 'y1', x: 'TEST', d: '2026-12-22' }); muMuSave(y) }"); A.wait(700); A.go(); A.pg.wait_for_selector('.mu-float .mj-badge', timeout=6000); c = A.ev("__c"); ok('the button stands before anything is counted, then the count comes by itself', len(c) > 0 and c[0] is True and A.ev("Number(document.querySelector('.mj-badge').textContent)") == A.ev("yaadCount().due + munimCount().bad"), c[:3])
    part('count', count); e = A.end(); ok('no script error (start)', not e, e)
    W = "() => new Promise((ok) => { let n = 0; const f = () => { if (document.getElementById('mj-wel')) return ok(true); ++n > 25 ? ok(false) : setTimeout(f, 60) }; f() })"
    for who in ('member', 'owner'):
        A = App(who=who, wel=True, data=False)
        def wel():
            if who == 'owner': A.ev("(rs) => { for (const r of rs) putLocal(r, { silent: true, u: r.u }) }", SEED)
            A.ev("render()"); A.wait(900); A.go(); a = A.ev(W); A.go(); b = A.ev(W)
            if who == 'owner': ok('the owner has it at every opening, as before', a and b, [a, b])
            else:
                ok('a member who has seen it today does not get it again', not a and not b, [a, b]); A.pg.clock.set_system_time(NOW + datetime.timedelta(days=1)); A.go(); c = A.ev(W); A.go(); d = A.ev(W); ok('the next day it comes once', c and not d, [c, d])
        part('welcome ' + who, wel); e = A.end(); ok('no script error (welcome, %s)' % who, not e, e)
def mic_photo():
    A = App(init="window.SpeechRecognition = window.webkitSpeechRecognition = class { start() { setTimeout(() => { this.onerror && this.onerror({ error: window.__e }); this.onend && this.onend() }, 30) } stop() {} };")
    def mic():
        o = {}
        for e in ('not-allowed', 'network'): A.say(''); A.ev("(e) => { window.__e = e }", e); A.pg.tap('[data-mu="mic"]'); A.wait(300); o[e] = A.ev("document.querySelector('#toasts').innerText"); A.shot('mic-' + e)
        ok('mic refused: it says so, as the વાત screen does', o['not-allowed'].startswith('Mic ની છૂટ નથી'), o); ok('another failure: the keyboard, as before', 'Keyboard' in o['network'], o); ok('the mic button is at rest again', not A.ev("document.querySelector('[data-mu=\"mic\"]').classList.contains('on')"))
    part('mic', mic); e = A.end(); ok('no script error (mic)', not e, e)
    import base64
    PNG = base64.b64decode('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==')
    pic = {'name': 'a.png', 'mimeType': 'image/png', 'buffer': PNG}; WANT = 'પહેલી વાર photo વાંચવા internet જોઈએ (એક વાર file ઊતરે). Net ચાલુ કરીને ફરી photo આપો.'
    for how in ('offline', 'no file', 'engine broken'):
        A = App()
        def pho():
            A.tool('pho')
            if how == 'offline': A.c.set_offline(True)
            elif how == 'no file': A.c.route('**/ocr/**', lambda r: r.abort())
            else: A.ev("() => { window.Tesseract = { createWorker: async () => { throw new Error('x') } }; self.MJ_LANG = { eng: 'H4sIAAAAAAAAAwMAAAAAAAAAAAA=', guj: 'H4sIAAAAAAAAAwMAAAAAAAAAAAA=' } }")
            A.pg.locator('#ph-file').set_input_files(pic); A.pg.wait_for_function("PH.st === 'err'", timeout=20000); m = A.ev("document.querySelector('.ph-err').innerText")
            if how == 'engine broken': ok('photo reader, files there but it does not start: the old advice', m.startswith('વાંચવાનું સાધન'), m)
            else: ok('photo reader, first use, %s: internet is what is missing' % how, m == WANT, m); A.shot('photo-' + how.replace(' ', '-'))
        part('photo ' + how, pho); A.end()
with sync_playwright() as P:
    for f in (undo_all, fit_all, start, mic_photo): f()
n = sum(res); print('%d checks passed' % n if n == len(res) else '%d checks passed, %d FAILED' % (n, len(res) - n)); sys.exit(0 if n == len(res) else 1)
