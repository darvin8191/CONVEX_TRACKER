# sw_test.py <old dir> <new dir> : the way a new version reaches a phone where the app is installed: UPDATE, entries that wait, no net, the photo reader without net
import sys, os, json, time, datetime
from playwright.sync_api import sync_playwright
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import stub
OLD, NEW = sys.argv[1:3]; OV = stub.version(OLD); res = []
SEED = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'seed.json'), encoding='utf-8'))
def ok(name, cond, detail=''):
    res.append(bool(cond)); print(('ok  ' if cond else 'BAD ') + name + ('' if cond else '   ' + str(detail)[:700]), flush=True)
RECS = "JSON.stringify([...S.rec.values()].filter(r => r.t !== 'mud').map(r => JSON.stringify(r, Object.keys(r).sort())).sort())"
with sync_playwright() as p:
    b = stub.chrome(p); er = []; stub.CC[0] = 'max-age=600'; sheet = stub.Sheet('old', SEED); srv, U = stub.start(OLD, sheet)
    c = b.new_context(viewport={"width": 390, "height": 844}, timezone_id="Asia/Kolkata", locale="en-IN", has_touch=True, is_mobile=True); pg = c.new_page(); ev = pg.evaluate
    pg.on('pageerror', lambda e: er.append(str(e)[:300]))
    up = "typeof S!=='undefined' && S.loaded && !!navigator.serviceWorker.controller"
    pg.goto(U + '/index.html'); pg.wait_for_function("typeof S!=='undefined' && S.loaded", timeout=60000); ev("navigator.serviceWorker.ready.then(() => 1)"); pg.wait_for_timeout(800); pg.reload(); pg.wait_for_function(up, timeout=60000); pg.wait_for_timeout(1200); pg.wait_for_function(up); ev("sheetCloud()"); pg.fill('#c-url', U + '/exec'); pg.fill('#c-key', stub.OWNER_KEY); pg.tap('[data-act="cloud-connect"]'); pg.wait_for_function("Sync.state === 'ok' && S.rec.size > 2000", timeout=60000); pg.wait_for_timeout(500)
    ok('the old version, installed (its files are kept on the phone)', ev("APP_VER") == OV and len(ev("caches.keys()")) == 1, ev("caches.keys()"))
    sheet.down = True; ev("putLocal({ id: newId('t'), t: 'exp', s: sites(true)[0].id, d: todayISO(), a: 777, c: 'oth', p: 'darvin', m: 'cash', n: 'update પહેલાંની, ન ગયેલી', w: 'owner' })"); pg.wait_for_timeout(2500); r0 = ev(RECS); ok('one entry waits on the phone', ev("Sync.dirty.size") == 1)
    stub.STATE['dir'] = os.path.abspath(NEW); pg.reload(); pg.wait_for_function("typeof S!=='undefined' && S.loaded")
    ok('the next opening is still the old version: nothing changes by itself', ev("APP_VER") == OV); pg.wait_for_selector('#upd button', timeout=60000); ok('it says that a new version is there', 'version' in pg.locator('#upd').inner_text(), pg.locator('#upd').inner_text())
    pg.tap('#upd button'); pg.wait_for_function("typeof APP_VER !== 'undefined' && APP_VER !== '%s' && S.loaded" % OV, timeout=60000); pg.wait_for_timeout(300); ok('UPDATE pressed: the new version opens, with his welcome', ev("!!document.getElementById('mj-wel')") and ev("typeof munimBar") == 'function'); ev("mjwEnd()")
    ok('every entry is there, the waiting one too', ev(RECS) == r0 and ev("Sync.dirty.size") == 1); sheet.down = False; ev("Sync.run({ force: true })"); pg.wait_for_function("Sync.state === 'ok' && !Sync.dirty.size", timeout=30000); ok('and it goes to the Sheet', any(r and r.get('a') == 777 for r in sheet.rows))
    # the photo reader: its files come when it is first used, and stay
    t0 = time.time(); r = ev("(async () => { try { const w = await phoWorker(); const x = document.createElement('canvas'); x.width = 600; x.height = 90; const g = x.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, 600, 90); g.fillStyle = '#000'; g.font = '48px Arial'; g.fillText('TOTAL 45600', 20, 60); const o = await w.recognize(x); return o.data.text } catch (e) { return 'ERR ' + e.message + ' ' + (e.stack || '') } })()"); ok('the photo reader starts in the real app (%.1f s)' % (time.time() - t0), '45600' in str(r), r)
    k = ev("(async () => { const o = {}; for (const n of await caches.keys()) o[n] = (await (await caches.open(n)).keys()).map(q => q.url.split('/').pop()); return o })()"); ok('its files are kept on the phone, apart from the app\'s own', any('ocr' in n and any('core' in f for f in v) for n, v in k.items()), k)
    ev("phoFree()"); srv.shutdown(); srv.server_close(); c.set_offline(True); pg.reload(); pg.wait_for_function("typeof S!=='undefined' && S.loaded", timeout=60000); pg.wait_for_timeout(300); ok('no net at all: the app opens with him in it', ev("APP_VER") != OV and ev("!!document.querySelector('.mj-fab')")); ev("mjwEnd()")
    r = ev("(async () => { try { const w = await phoWorker(); const x = document.createElement('canvas'); x.width = 600; x.height = 90; const g = x.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, 600, 90); g.fillStyle = '#000'; g.font = '48px Arial'; g.fillText('TOTAL 78900', 20, 60); const o = await w.recognize(x); return o.data.text } catch (e) { return 'ERR ' + e.message } })()"); ok('no net: a photo is read all the same', '78900' in str(r), r)
    pg.tap('.mj-fab'); pg.wait_for_selector('#mu-t'); pg.fill('#mu-t', 'ડીઝલ 2000'); pg.wait_for_timeout(500); n = ev("S.rec.size"); pg.tap('#mu-s'); pg.wait_for_timeout(900); ok('no net: an entry told to him is written down when Save is pressed, and waits', ev("S.rec.size") == n + 1 and ev("Sync.dirty.size") == 1, [ev("S.rec.size") - n, ev("Sync.dirty.size")])
    ok('no page error', not er, er[:3]); b.close()
print('%d/%d' % (sum(res), len(res))); sys.exit(0 if all(res) else 1)
