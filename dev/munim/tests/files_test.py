# files_test.py <new dir> [shots dir] : what the helper hands over in the real app: PDF, print, Excel, the photo sheet; and the app's own PDF beside them
import sys, os, json, time, datetime, subprocess, tempfile
from playwright.sync_api import sync_playwright
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import stub
NEW = sys.argv[1]; OUT = sys.argv[2] if len(sys.argv) > 2 else os.path.join(tempfile.gettempdir(), 'files_test'); os.makedirs(OUT, exist_ok=True)
IST = datetime.timezone(datetime.timedelta(hours=5, minutes=30)); NOW = datetime.datetime(2026, 12, 22, 10, 30, tzinfo=IST); stub.CLOCK[0] = int(NOW.timestamp() * 1000) - int(time.time() * 1000)
SEED = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'seed.json'), encoding='utf-8')); res = []
def ok(name, cond, detail=''):
    res.append(bool(cond)); print(('ok  ' if cond else 'BAD ') + name + ('' if cond else '   ' + str(detail)[:700]), flush=True)
def pdf(path):
    t = subprocess.run(['pdfinfo', path], capture_output=True, text=True).stdout; n = [l for l in t.split('\n') if l.startswith('Pages')]; subprocess.run(['pdftoppm', '-r', '60', '-png', path, path[:-4]], check=False)
    im = subprocess.run(['pdfimages', '-list', path], capture_output=True, text=True).stdout; return int(n[0].split()[1]) if n else 0, 'A4' in t, len(im.strip().split('\n')) - 2
with sync_playwright() as p:
    b = stub.chrome(p); er = []
    sheet = stub.Sheet('old', SEED); srv, U = stub.start(NEW, sheet)
    c = b.new_context(viewport={"width": 390, "height": 844}, timezone_id="Asia/Kolkata", locale="en-IN", has_touch=True, is_mobile=True, accept_downloads=True, service_workers="block"); pg = c.new_page(); ev = pg.evaluate
    pg.on('pageerror', lambda e: er.append(str(e)[:300])); pg.on('console', lambda m: er.append(m.text[:300]) if m.type == 'error' and '404' not in m.text else None); pg.clock.set_system_time(NOW)
    pg.add_init_script("window.__printed = 0; window.print = () => { window.__printed++ }")
    pg.goto(U + '/index.html'); pg.wait_for_function("typeof S!=='undefined' && S.loaded"); ev("mjwEnd()"); ev("sheetCloud()"); pg.fill('#c-url', U + '/exec'); pg.fill('#c-key', stub.OWNER_KEY); pg.tap('[data-act="cloud-connect"]'); pg.wait_for_function("Sync.state === 'ok' && S.rec.size > 2000", timeout=60000); pg.wait_for_timeout(400)
    ok('the app\'s own cloud sheet opens (its name is no longer taken by the helper)', ev("(() => { closeAllSheets(); sheetCloud(); const t = topSheet().innerText; closeAllSheets(); return t })()").count('Sheet script v') == 1)
    def down(name, f):
        with pg.expect_download(timeout=60000) as d: f()
        q = os.path.join(OUT, name); d.value.save_as(q); return q, d.value.suggested_filename
    A = ev("sites(true)[0].id"); ev("setSite(%r)" % A)
    ev("""(() => { mudPut('firm', { n: 'TEST Builders', addr: 'TEST Road, Mehsana', gstin: '', ph: '98', em: '', sign: 'Proprietor', def: true }); mudPut('job', { name: 'Construction of 66kV substation at Sankhari', cn: 'GETCO, Mehsana Circle', ca: 'Vidyut Bhavan, Mehsana', wo: 'TEST/WO/123', wod: '2026-05-01', due: '2026-12-31', dlp: 12 }, { s: %r }); })()""" % A)
    def a4(js, doc): ev(js); pg.wait_for_function("Prt.doc && Prt.pages.length && !document.querySelector('#prt').hidden", timeout=30000); pg.wait_for_timeout(700)
    def shut(): ev("closeA4()"); pg.wait_for_timeout(200); ev("closeAllSheets()"); pg.wait_for_timeout(100)
    # the app's own paper first
    a4("(() => { UI.view = 'kharch'; render(); void openA4(); })()", ''); q, n = down('app.pdf', lambda: pg.tap('[data-act="a4-pdf"]')); r = pdf(q); ok('the app\'s own list as PDF (%s)' % n, r[0] >= 1 and r[1] and r[2] == r[0], r); shut()
    # a letter in another firm's name
    ev("closeAllSheets()"); pg.tap('.mj-fab'); pg.wait_for_selector('.mo-t[data-of="ltr"]'); pg.locator('.mo-t[data-of="ltr"]').scroll_into_view_if_needed(); pg.tap('.mo-t[data-of="ltr"]'); pg.wait_for_timeout(400); top = '#sheets .ov:last-child '
    pg.locator(top + '[data-of="ltr:site"][data-v="%s"]' % A).tap(); pg.wait_for_timeout(150); pg.locator(top + '[data-of="ltr:tpl"][data-v="2"]').tap(); pg.wait_for_timeout(400); pg.fill('#lx-upto', '2027-01-31'); pg.wait_for_timeout(150)
    a4("void openA4('ltr')", ''); q, n = down('letter.pdf', lambda: pg.tap('[data-act="a4-pdf"]')); r = pdf(q); ok('a letter as PDF (%s)' % n, r[0] == 1 and r[1] and r[2] == 1, r); k = ev("__printed"); pg.tap('[data-act="a4-print"]'); pg.wait_for_timeout(200); ok('and to the printer', ev("__printed") == k + 1); shut()
    # the photo sheet: the pictures must be in the PDF, not empty frames
    ev("""(async () => { const mk = (w, h, t, col) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); x.fillStyle = col; x.fillRect(0, 0, w, h); x.fillStyle = '#fff'; x.font = 'bold 90px sans-serif'; x.fillText(t, 60, h / 2); return new Promise(r => c.toBlob(r, 'image/jpeg', .85)); };
      const L = []; for (const [w, h, t, col] of [[1280, 720, 'PHOTO 1', '#B42318'], [1280, 720, 'PHOTO 2', '#166534'], [720, 1280, 'PHOTO 3', '#1D4E89']]) L.push({ p: { d: '2026-12-20', tm: '12:30', cap: t, k: 'prog', w, h }, src: await camData(await mk(w, h, t, col)) });
      CM.site = sites(true)[0].id; CM.pg = { a: '2026-12-01', b: '2026-12-22', k: { prog: 1 }, firm: moFirm('').id }; const ov = openSheet('x', '', ''); ov.a4 = () => [['cam', 'Progress photo', () => camPgDoc(L, 0)]]; await openA4('cam'); return L.map(x => x.src.slice(0, 22)); })()""")
    pg.wait_for_function("$$('#prt .pimg img').length === 3 && $$('#prt .pimg img').every(i => i.complete)", timeout=20000); pg.wait_for_timeout(500)
    q, n = down('photos.pdf', lambda: pg.tap('[data-act="a4-pdf"]')); r = pdf(q)
    from PIL import Image
    im = Image.open([os.path.join(OUT, f) for f in sorted(os.listdir(OUT)) if f.startswith('photos-') and f.endswith('.png')][0]).convert('RGB'); px = im.getcolors(1 << 22); near = lambda c: sum(k for k, v in px if all(abs(a - b) < 24 for a, b in zip(v, c)))
    ok('the photo sheet as PDF (%s): the three pictures are in it' % n, r[0] >= 1 and near((180, 35, 24)) > 500 and near((22, 101, 52)) > 500, [r, near((180, 35, 24)), near((22, 101, 52)), near((29, 78, 137))]); shut()
    # an Excel file of the helper's, and the app's own, through the app's own saver
    q, n = down('ca.xlsx', lambda: ev("void mhXlsx('CA_test.xlsx', [{ name: 'A', rows: [['a', 1], ['ગુજરાતી', 2.5]], widths: [20, 10] }])")); ok('an Excel file of the helper (%s)' % n, n == 'CA_test.xlsx' and open(q, 'rb').read(2) == b'PK')
    q, n = down('app.xlsx', lambda: ev("void exportXlsx()")); ok('the app\'s own Excel book (%s)' % n, n.endswith('.xlsx') and os.path.getsize(q) > 20000)
    q, n = down('backup.json', lambda: ev("void exportJson()")); j = json.load(open(q, encoding='utf-8')); ok('the app\'s backup holds every entry and his notes too (%s)' % n, len([r for r in j['records'] if r['t'] != 'mud']) == len(SEED) and len([r for r in j['records'] if r['t'] == 'mud']) >= 2, len(j['records']))
    # a backup put back on a new phone
    c2 = b.new_context(viewport={"width": 390, "height": 844}, timezone_id="Asia/Kolkata", has_touch=True, is_mobile=True, service_workers="block"); g = c2.new_page(); g.goto(U + '/index.html'); g.wait_for_function("typeof S!=='undefined' && S.loaded"); g.wait_for_timeout(300)
    with g.expect_file_chooser() as fc: g.evaluate("importJson()")
    fc.value.set_files(q); g.wait_for_selector('[data-act="import-yes"]', timeout=20000); ask = g.evaluate("topSheet().innerText"); g.tap('[data-act="import-yes"]'); g.wait_for_function("S.rec.size > 2000", timeout=20000); ok('a backup read in on a new phone: entries and notes are there', g.evaluate("S.rec.size") == len(j['records']) and g.evaluate("mudAll('firm').length") == 1, [g.evaluate("S.rec.size"), len(j['records'])])
    ok('the app said before it how many lines the file holds, and that it can read all of them', str(len(j['records'])) + ' નવા records' in ask and 'વાંચી શકાયા નહીં' not in ask, ask[:300])
    ok('no page error', not er, er[:4]); b.close()
print('%d/%d' % (sum(res), len(res))); sys.exit(0 if all(res) else 1)
