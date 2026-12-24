#!/usr/bin/env python3
"""t162_fact.py <build folder> [folder for pictures] : rules, rates and dates that the helper states (checked December 2026).
Part 1: what 1.6.2 corrects (fails on 1.6.1). Part 2: statements found right, held so that no later change moves them."""
import sys, os, json, time, datetime
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE); sys.dont_write_bytecode = True
import stub
from playwright.sync_api import sync_playwright
DIST = os.path.abspath(sys.argv[1]); SHOT = sys.argv[2] if len(sys.argv) > 2 else ''
NOW = datetime.datetime(2026, 12, 24, 10, 30, tzinfo=datetime.timezone(datetime.timedelta(hours=5, minutes=30)))
stub.CLOCK[0] = int(NOW.timestamp() * 1000) - int(time.time() * 1000)
SEED = json.load(open(os.path.join(HERE, 'seed.json'), encoding='utf-8'))
n = bad = 0
def ok(what, c, more=''):
    global n, bad
    n += 1
    if not c: bad += 1; print('FAIL', what, '  ', str(more)[:500])
# the public days of 2027 (a second list, typed apart from the table of the app)
Y27 = {'holi': '2027-03-22', 'rakhi': '2027-08-17', 'janmashtami': '2027-08-25', 'navratri': '2027-09-30', 'dussehra': '2027-10-09',
       'dhanteras': '2027-10-27', 'diwali': '2027-10-29', 'bestuvaras': '2027-10-30', 'bhaibeej': '2027-10-31', 'labhpancham': '2027-11-03'}
with sync_playwright() as p:
    b = stub.chrome(p); srv, U = stub.start(DIST, stub.Sheet('mud', SEED))
    c = b.new_context(viewport={'width': 390, 'height': 844}, timezone_id='Asia/Kolkata', locale='en-IN', has_touch=True, is_mobile=True, service_workers='block')
    g = c.new_page(); ev = g.evaluate; errs = []; g.on('pageerror', lambda e: errs.append(str(e)[:300]))
    g.add_init_script("localStorage.setItem('mj3', JSON.stringify({set:{wel:'off'}}))"); g.clock.set_system_time(NOW)
    g.goto(U + '/index.html'); g.wait_for_function("typeof S!=='undefined' && S.loaded"); ev("typeof mjwEnd==='function'&&mjwEnd()")
    ev("sheetCloud()"); g.fill('#c-url', U + '/exec'); g.fill('#c-key', stub.OWNER_KEY); g.tap('[data-act="cloud-connect"]')
    g.wait_for_function("Sync.state==='ok' && S.rec.size>2000", timeout=60000); ev("closeAllSheets()")
    # 1. where the festival dates come from: the government's list exists for 2027 only
    ev("MO.open('fest')"); g.wait_for_timeout(400)
    t = ev("topSheet().innerText"); last = ev("FE_LAST")
    ok('no government list is claimed up to the last year', 'પંચાંગ પ્રમાણે, %d સુધીની છે' % last not in t, t[-400:])
    ok('2027: the government list and the panchang', '2027 ની તારીખો ગુજરાત સરકારની યાદી અને પંચાંગ પ્રમાણે છે' in t, t[-400:])
    ok('2028 and on: the panchang only', '2028 થી %d ની ફક્ત પંચાંગ પ્રમાણે છે: સરકારની યાદી આવે ત્યારે એક દિવસ ફેર નીકળી શકે' % last in t, t[-400:])
    ok('Eid goes by the moon', 'ઈદ ચાંદ પ્રમાણે એક દિવસ આઘીપાછી થઈ શકે' in t)
    if SHOT:
        os.makedirs(SHOT, exist_ok=True)
        for w, h in ((360, 740), (390, 844)):
            g.set_viewport_size({'width': w, 'height': h}); ev("[...topSheet().querySelectorAll('.note')].pop().scrollIntoView({block:'center'})"); g.wait_for_timeout(300); g.screenshot(path='%s/fest_%d.png' % (SHOT, w))
    # 2. held as they are
    for k, d in Y27.items():
        md = ev("(k)=>FE_TAB[2027][k]", k); ok('2027 ' + k, md and md.split('..')[0] == d[5:], md)
    ev("closeAllSheets()"); ev("MO.open('inv')"); g.wait_for_timeout(300); t = ev("topSheet().innerText")
    ok('works contract: SAC 9954, GST 18%', ev("[INV.sac, INV.gstp]") == ['9954', 18])
    ok('e-invoice and the 6 digit SAC: above 5 crore', 'Turnover ₹5 કરોડથી ઉપર હોય તો 6 આંકડાનો SAC અને e-invoice' in t)
    ok('Rule 46(b)', ev("[ivNoFault('26-27/ABCDEFG-01')==='', ivNoFault('26-27/ABCDEFG-012')!=='', ivNoFault('A.1')!=='']") == [True] * 3)
    ok('state codes', ev("['24','08','27','26','37','38'].map(k=>GST_STATES[k])") == ['Gujarat', 'Rajasthan', 'Maharashtra', 'Dadra and Nagar Haveli and Daman and Diu', 'Andhra Pradesh', 'Ladakh'])
    ev("closeAllSheets()"); ev("MO.open('tender')"); g.wait_for_timeout(300)
    ok('labour cess 1%', 'Labour cess (1%)' in ev("topSheet().innerText"))
    ok('no script error', not errs, errs)
    b.close()
print('%d checks %s' % (n - bad, 'passed' if not bad else 'passed, %d FAILED' % bad)); sys.exit(1 if bad else 0)
