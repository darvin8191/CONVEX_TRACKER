"""t161_lna.py <build folder>: how the helper reads days, figures and bill numbers (audit A2-1, 3, 4, 14, 16, 17).
A guess is never ready to save: it is asked on the card. The clock stands at 22 Dec 2026."""
import sys, os, json, time, datetime
from playwright.sync_api import sync_playwright
sys.dont_write_bytecode = True
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
import stub
APP = os.path.abspath(sys.argv[1] if len(sys.argv) > 1 else os.path.join(HERE, '..', '..', 'dist'))
SHOT = os.environ.get('SHOT', '')
NOW = datetime.datetime(2026, 12, 22, 10, 30, tzinfo=datetime.timezone(datetime.timedelta(hours=5, minutes=30)))
good, bad, errs = 0, 0, []
def ok(c, what, got=''):
    global good, bad
    if c: good += 1
    else: bad += 1; print('FAIL', what, '| got:', json.dumps(got, ensure_ascii=False)[:420])
PARSE = """(x) => { const R = MU.parse(x); return R.drafts.map(d => ({ t: d.t, a: d.a, d: d.d, m: d.m, n: d.n, q: d.q, ready: muReady(d), ask: d.ask.map(a => a.q), o: d.ask.flatMap(a => a.o.map(o => o.l)), warn: d.warn, who: d.pt || d.g || d.l || '' })); }"""
Y, N = True, False
# line, how many cards, type, amount (None: not looked at), day, ready to save, words that stand in the question
L = [
 # A2-1: a day that has not come
 ('25 ડિસેમ્બરે ડીઝલ 2000', 1, 'exp', 2000, '2026-12-25', N, '25 Dec 2026 હજી આવી નથી'),
 ('25/12 ડીઝલ 2000', 1, 'exp', 2000, '2026-12-25', N, 'હજી આવી નથી'),
 ('૩૦ ડિસેમ્બર કાળુને 5000', 1, 'upad', 5000, '2026-12-30', N, 'હજી આવી નથી'),
 ('25 ડિસેમ્બરે ડીઝલ, 2000', 1, 'exp', 2000, '2026-12-25', N, 'હજી આવી નથી'),
 ('આ મહિનાની 25 તારીખે ડીઝલ 2000', 1, 'exp', 2000, '2026-12-25', N, 'હજી આવી નથી'),
 ('ડિસેમ્બરની 25 તારીખે ડીઝલ 2000', 1, 'exp', 2000, '2026-12-25', N, 'હજી આવી નથી'),
 ('15 માર્ચ ડીઝલ 2000', 1, 'exp', 2000, '2026-03-15', N, '15 Mar 2026 ગણી છે'),
 ('1 જાન્યુઆરીએ કાળુને 5000', 1, 'upad', 5000, '2026-01-01', N, '01 Jan 2026 ગણી છે'),
 ('25 તારીખે ડીઝલ 2000', 1, 'exp', 2000, '2026-11-25', N, '25 Nov 2026 ગણી છે'),  # 1.6.2: a bare day that lies ahead in this month is a guess, so it asks
 ('10 નવેમ્બર 2025 ડીઝલ 2000', 1, 'exp', 2000, '2025-11-10', Y, ''),
 ('12 ડિસેમ્બરે ડીઝલ 2000', 1, 'exp', 2000, '2026-12-12', Y, ''),
 ('ગયા મહિનાની 5 તારીખે ડીઝલ 2000', 1, 'exp', 2000, '2026-11-05', Y, ''),
 # A2-16: "12મીએ", and days that cannot be
 ('12મીએ ડીઝલ 2000', 1, 'exp', 2000, '2026-12-12', Y, ''),
 ('12 મીએ કાળુને 5000 ઉપાડ', 1, 'upad', 5000, '2026-12-12', Y, ''),
 ('બારમીએ ડીઝલ 2000', 1, 'exp', 2000, '2026-12-12', Y, ''),
 ('31 તારીખે ડીઝલ 2000', 1, 'exp', 2000, None, N, '“31 તારીખ” એવી તારીખ નથી'),
 ('31 નવેમ્બરે કાળુને 5000', 1, 'upad', 5000, None, N, '“31 નવેમ્બર” એવી તારીખ નથી'),
 ('29 ફેબ્રુઆરી ડીઝલ 2000', 1, 'exp', 2000, None, N, 'એવી તારીખ નથી'),
 ('31/11 ડીઝલ 2000', 1, 'exp', 2000, None, N, 'એવી તારીખ નથી'),
 ('31 નવેમ્બરે કાળુ 9 મજૂર', 1, 'att', None, None, N, 'એવી તારીખ નથી'),
 # A2-3: number words
 ('કાળુને તેતાલીસ હજાર ઉપાડ', 1, 'upad', 43000, None, Y, ''),
 ('અંબુજાને એક લાખ તેતાલીસ હજાર આપ્યા', 1, 'pay', 143000, None, Y, ''),
 ('ડીઝલ અઠ્યાવીસ હજાર', 1, 'exp', 28000, None, Y, ''),
 ('ડીઝલ ઇઠ્યાસી સો', 1, 'exp', 8800, None, Y, ''),
 ('ડીઝલ સવાત્રણ હજાર', 1, 'exp', 3250, None, Y, ''),
 ('ડીઝલ પોણાત્રણ હજાર', 1, 'exp', 2750, None, Y, ''),
 ('ડીઝલ સાડા 400', 1, 'exp', 450, None, Y, ''),
 ('डीजल अठाईस हजार', 1, 'exp', 28000, None, Y, ''),
 ('diesel sada charso rokda', 1, 'exp', 450, None, Y, ''),
 ('diesel sadi charso rokda', 1, 'exp', 450, None, Y, ''),
 ('diesel sadi tran hajar', 1, 'exp', 3500, None, Y, ''),
 ('કાળુને સિત્તવન હજાર ઉપાડ', 1, 'upad', 0, None, N, '“સિત્તવન હજાર”: ચોક્કસ કેટલા રૂપિયા?'),
 ('અંબુજાને એક લાખ સિત્તવન હજાર આપ્યા', 1, 'pay', 0, None, N, 'ચોક્કસ કેટલા રૂપિયા?'),
 ('ડીઝલ છે હજાર', 1, 'exp', 0, None, N, 'ચોક્કસ કેટલા રૂપિયા?'),
 ('કાળુને હજાર આપ્યા', 1, 'upad', 1000, None, Y, ''),
 ('ડીઝલ હજાર રૂપિયા', 1, 'exp', 1000, None, Y, ''),
 # A2-4: figures written apart, ranges
 ('અંબુજાને 10 000 આપ્યા', 1, 'pay', 10000, None, Y, ''),
 ('અંબુજાને 1 50 000 બેંકથી', 1, 'pay', 150000, None, Y, ''),
 ('અંબુજાને 2 લાખ 50 000 આપ્યા', 1, 'pay', 250000, None, Y, ''),
 ('ડીઝલ 12 500', 1, 'exp', 12500, None, N, '12,500 કે 12 અને 500?'),
 ('કાળુને 12 500 ખર્ચી', 1, 'upad', 12500, None, N, '12,500 કે 12 અને 500?'),
 ('GETCO 19 87 200 આવ્યા', 1, 'inc', 1987200, None, N, '19,87,200 કે 19, 87 અને 200?'),
 ('કાળુને 10 થી 15 હજાર આપ્યા', 1, 'upad', 0, None, N, '“10 થી 15 હજાર”: ચોક્કસ કેટલા રૂપિયા?'),
 ('અંબુજાને દસ-પંદર હજાર આપ્યા', 1, 'pay', 0, None, N, '“દસ-પંદર હજાર”'),
 ('કાળુને ચાર પાંચ હજાર ઉપાડ', 1, 'upad', 0, None, N, '“ચાર પાંચ હજાર”'),
 ('કાળુને દસેક હજાર આપ્યા', 1, 'upad', 0, None, N, '“દસેક હજાર”'),
 ('અંબુજા સિમેન્ટ 50 થેલી 380 લેખે', 1, 'bill', 19000, None, Y, ''),
 ('ચા 150, 500 ડીઝલ', 2, 'exp', 150, None, Y, ''),
 # A2-14: the number of a bill
 ('અંબુજાનું 234 નંબરનું બિલ 45600', 1, 'bill', 45600, None, Y, ''),
 ('અંબુજા બિલ 234 રકમ 45600', 1, 'bill', 45600, None, Y, ''),
 ('અંબુજાનું બિલ નંબર 234 45600 નું', 1, 'bill', 45600, None, Y, ''),
 ('અંબુજાનું 5 નંબરનું બિલ 45600', 1, 'bill', 45600, None, Y, ''),
 # A2-17: put right by another word
 ('ડીઝલ 2000 એટલે કે 2500', 1, 'exp', 2500, None, Y, ''),
 ('ડીઝલ 2000 અરે 2500 રૂપિયા', 1, 'exp', 2500, None, Y, ''),
 ('ડીઝલ 2000 મતલબ 2500', 1, 'exp', 2500, None, Y, ''),
 ('diesel 2000 no 2500', 1, 'exp', 2500, None, Y, ''),
 ('અંબુજાને 5000 રોકડા ના UPI', 1, 'pay', 5000, None, Y, ''),
]
# typed into the box: line, what is tapped, what is stored [t, d, a]
T = [
 ('25 ડિસેમ્બરે ડીઝલ 2000', 'હા, 25 Dec 2026', [['exp', '2026-12-25', 2000]]),
 ('25/12 ડીઝલ 2000', 'આજે, 22 Dec', [['exp', '2026-12-22', 2000]]),
 ('15 માર્ચ ડીઝલ 2100', 'હા, 15 Mar 2026', [['exp', '2026-03-15', 2100]]),
 ('કાળુને 12 500 ખર્ચી', '₹12,500', [['upad', '2026-12-22', 12500]]),
 ('ડીઝલ 12 500', 'નોંધમાં', [['exp', '2026-12-22', 500]]),
 ('કાળુને 10 થી 15 હજાર આપ્યા', '₹15,000', [['upad', '2026-12-22', 15000]]),
 ('31 નવેમ્બરે ડીઝલ 2000 અને ચા 150', '30 Nov 2026', [['exp', '2026-11-30', 2000], ['exp', '2026-11-30', 150]]),
 ('કાળુને સિત્તવન હજાર ઉપાડ', '#57000', [['upad', '2026-12-22', 57000]]),
 ('અંબુજાનું 234 નંબરનું બિલ 45600', '', [['bill', '2026-12-22', 45600]]),
]
with sync_playwright() as p:
    stub.CLOCK[0] = int(NOW.timestamp() * 1000) - int(time.time() * 1000)
    b = stub.chrome(p); srv, U = stub.start(APP, stub.Sheet('old', json.load(open(os.path.join(HERE, 'seed.json'), encoding='utf-8'))))
    c = b.new_context(viewport={'width': 360, 'height': 740}, timezone_id='Asia/Kolkata', locale='en-IN', has_touch=True, is_mobile=True, service_workers='block'); pg = c.new_page(); ev = pg.evaluate
    pg.on('pageerror', lambda e: errs.append(str(e)[:300])); pg.clock.set_system_time(NOW)
    pg.goto(U + '/index.html'); pg.wait_for_function("typeof S!=='undefined' && S.loaded"); ev("typeof mjwEnd==='function'&&mjwEnd()"); ev('sheetCloud()')
    pg.fill('#c-url', U + '/exec'); pg.fill('#c-key', stub.OWNER_KEY); pg.tap('[data-act="cloud-connect"]'); pg.wait_for_function("Sync.state === 'ok' && S.rec.size > 2000", timeout=60000)
    pg.wait_for_timeout(300); ev('closeAllSheets()'); ev("setSite('mxo6yu9v9rqpbo')")
    for x, n, t, a, d, ready, q in L:
        D = ev(PARSE, x); z = D[0] if D else {}
        ok(len(D) == n and z['t'] == t and (a is None or (z['a'] or 0) == a) and (not d or z['d'] == d) and z['ready'] == ready and (not q or any(q in w for w in z['ask'])), x, D)
    ok(ev(PARSE, 'અંબુજાને 5000 રોકડા ના UPI')[0]['m'] == 'upi', 'the later mode counts')
    D = ev(PARSE, '25/12/2026 ડીઝલ 2000'); ok(len(D) == 1 and D[0]['ready'] and any('હજી આવી નથી' in w for w in D[0]['warn']), 'the year was said: warned as before', D)
    A = ev("MU.parse('29 Dec થી 4 Jan').answers.map(a => a.title)"); ok(A == ['ખર્ચ: 29 Dec 2025 થી 04 Jan 2026'], 'days alone are days that have been', A)
    for i, (x, tap, want) in enumerate(T):
        ev('closeAllSheets()'); pg.wait_for_timeout(250)
        ev("window._b = new Map([...S.rec].map(([k, r]) => [k, r.u])); sheetMunim('')"); pg.wait_for_timeout(400); pg.fill('#mu-t', x); pg.wait_for_timeout(600)
        if SHOT:
            for w, h in ((360, 740), (390, 844)): pg.set_viewport_size({'width': w, 'height': h}); pg.wait_for_timeout(250); pg.screenshot(path='%s/lna_%d_%d.png' % (SHOT, i, w))
            pg.set_viewport_size({'width': 360, 'height': 740})
        try:
            if tap:
                ok(pg.inner_text('#mu-s').startswith('બાકી'), x + ': not ready before his answer', pg.inner_text('#mu-s'))
                if tap[0] == '#':
                    pg.fill('[data-mf="a"]', tap[1:]); pg.wait_for_timeout(300)
                else: pg.locator('#mu-r button', has_text=tap).first.click(timeout=3000)
                pg.wait_for_timeout(400)
            pg.click('#mu-s', timeout=3000); pg.wait_for_timeout(500)
        except Exception as e: ok(False, x + ': could not answer', str(e)[:120])
        rs = ev("[...S.rec.values()].filter(r => r.t !== 'mud' && !window._b.has(r.id)).map(r => [r.t, r.d, r.a])")
        ok(sorted(rs) == sorted(want), x + ': stored', rs)
        ev("() => { for (const r of [...S.rec.values()]) if (r.t !== 'mud' && !window._b.has(r.id)) S.rec.delete(r.id); }")
        ev("() => { const t = document.querySelector('#mu-t'); if (t) { t.value = ''; t.dispatchEvent(new Event('input', { bubbles: true })); } }")
    # the year on the chip of the day
    ev('closeAllSheets()'); pg.wait_for_timeout(200); ev("sheetMunim('')"); pg.wait_for_timeout(300); pg.fill('#mu-t', '10 નવેમ્બર 2025 ડીઝલ 2000'); pg.wait_for_timeout(500)
    ok('2025' in pg.inner_text('.mu-day'), 'the chip shows a year that is not this one', pg.inner_text('.mu-day'))
    pg.fill('#mu-t', '12 ડિસેમ્બરે ડીઝલ 2000'); pg.wait_for_timeout(500); ok('2026' not in pg.inner_text('.mu-day'), 'this year is not written', pg.inner_text('.mu-day'))
    ok(not errs, 'no script error', errs); b.close()
print('%d checks passed' % good + (', %d failed' % bad if bad else '')); sys.exit(1 if bad else 0)
