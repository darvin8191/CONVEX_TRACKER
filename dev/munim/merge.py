#!/usr/bin/env python3
"""merge.py --app <folder of the live app> --out <new folder> [--back <folder>] [--ver 1.4.0] [--check]

Puts મુનિમજી into CONVEX_TRACKER. The live folder is only read; the result is written to the new folder.
  1. The few lines of the app's own code that must change are in app_edits.json (find -> put). Each `find` must be there
     exactly once; if one is not, nothing is written and the script says which.
  2. munim.css goes to the end of the app's own styles, munim.js right before the app's boot code, in a <script> of its own, so
     that no fault in it can keep the app from starting. Both are put between MUNIMJI BEGIN / END marks, so that a later version of the helper replaces the old one (run this again on the result).
  3. No name of the helper may be a name of the app: checked before anything is written.
  4. The build name (BUILD in the page = the cache name in sw.js) and APP_VER are raised, so that phones see a new version.
  5. The files the helper loads by itself (ocr/*, xlsx.full.min.js) are copied beside the page.
  6. sw.js gets one listener more, in front of its own: the photo reader's files (ocr/*) are kept when they are first used.
     The edits marked "in": "sw.js" in app_edits.json go into it.
  7. Proof: the result with every change taken back must be the live app again, byte for byte.
--back writes one folder more: the live app as it is, with a new cache name and those small changes that have a "back", so that it knows how to leave
the helper's notes alone. That is what goes up if the owner ever wants the old version again.
--ver sets APP_VER; without it the middle number goes up by one (1.3.0 -> 1.4.0). If this runs after every build of yours, give it.
The app may be one index.html, or an index.html with its own .js and .css files beside it."""
import argparse, hashlib, json, os, re, shutil, subprocess, sys, tempfile
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
from clash import names
BOOT = '/* ---------- boot ---------- */'
CSS_HEAD = 'CONVEX_TRACKER — Convex Build look'
JB, JE = '/* ===== MUNIMJI BEGIN ===== */', '/* ===== MUNIMJI END ===== */'
# In a page the helper gets a <script> of its own, between the app's code and its boot code: whatever happens in it (a browser too old
# for it, a fault), the app's own script has been read and starts all the same.
OPEN, SHUT = '</script>\n<script%s>\n%s', "\n</script>\n<script%s>\n%sdocument.documentElement.classList.add('mjw0'); // his first picture never stays longer than his own script\n"
def wrap(t):
    st = "'use strict';\n" if re.search(r"<script(?![^>]*\bsrc=)[^>]*>\s*'use strict';", t) else ''
    at = [m for m in re.finditer(r"<script((?![^>]*\bsrc=)[^>]*)>", t) if m.start() < (t.find(BOOT) if BOOT in t else len(t))]
    at = at[-1].group(1) if at else ''   # a nonce, if the page has one, is wanted on every script of it
    return OPEN % (at, st) + JB, JE + SHUT % (at, st)
CB, CE = '/* ===== MUNIMJI STYLES BEGIN ===== */', '/* ===== MUNIMJI STYLES END ===== */'
SWB, SWE = '/* ===== MUNIMJI OCR BEGIN ===== */', '/* ===== MUNIMJI OCR END ===== */'
SWX = SWB + '''
// the photo reader's files (one core of 4 MB, two small scripts) are kept when they are first used, not at the install
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || !/\\/ocr\\/[^/]+\\.js$/.test(new URL(e.request.url).pathname)) return;
  e.stopImmediatePropagation();
  e.respondWith(caches.open('munimji-ocr-1').then(async (c) => (await c.match(e.request)) || fetch(e.request).then((r) => (r.ok && c.put(e.request, r.clone()), r))));
});
''' + SWE + '\n'
def stop(msg):
    print('STOPPED, nothing written:', msg); sys.exit(2)
ap = argparse.ArgumentParser(); ap.add_argument('--app', required=True); ap.add_argument('--out'); ap.add_argument('--ver', default=''); ap.add_argument('--check', action='store_true'); ap.add_argument('--files', default=''); ap.add_argument('--back', default='')
A = ap.parse_args()
rd = lambda p: open(p, encoding='utf-8', newline='').read()
edits = json.load(open(os.path.join(HERE, 'app_edits.json'), encoding='utf-8')); swed = [e for e in edits if e.get('in') == 'sw.js']; edits = [e for e in edits if e not in swed]; mjs = rd(os.path.join(HERE, 'munim.js')).strip('\n'); mcss = rd(os.path.join(HERE, 'munim.css')).strip('\n')
if '</script' in mjs.lower(): stop('munim.js holds "</script"')
mf = os.path.join(HERE, 'MANIFEST.json')
if os.path.exists(mf):      # did the files come through whole?
    M = json.load(open(mf, encoding='utf-8')); off = [f for f in ('munim.js', 'munim.css', 'app_edits.json', 'clash.py') if hashlib.sha256(open(os.path.join(HERE, f), 'rb').read()).hexdigest() != M.get(f)]
    if off: print('NOTE: not as delivered (MANIFEST.json):', ', '.join(off), '- fine if you changed them yourself; if not, fetch them again')
# the text files of the app (not the service worker, not libraries)
SKIP = re.compile(r'(^|/)(sw\.js|xlsx[^/]*|qr[^/]*|munim\.(js|css)|ocr/.*|gas/.*|.*\.min\.js|node_modules/.*|\.git/.*)$')
T = {}
for d, _, fs in os.walk(A.app):
    for f in fs:
        p = os.path.relpath(os.path.join(d, f), A.app).replace(os.sep, '/')
        if p.rsplit('.', 1)[-1] in ('html', 'js', 'css') and not SKIP.search(p):
            try: T[p] = rd(os.path.join(d, f))
            except UnicodeDecodeError: pass
if not T: stop('no page found in ' + A.app)
crlf = any('\r\n' in t for t in T.values())
if crlf: stop('the files have Windows line ends (CRLF): turn them into LF first')
old = dict(T); again = False
# an older helper goes out first, with its lines in the app's code
for p, t in T.items():
    for b, e in (wrap(t), (JB, JE), (CB, CE)):
        if b in t:
            again = True; i, j = t.index(b), t.index(e) + len(e); t = t[:i] + t[j:].lstrip('\n')
    T[p] = t
def where(txt):
    return [(p, t.count(txt)) for p, t in T.items() if txt in t]
def where_in(X, txt):
    return next(p for p, t in X.items() if txt in t)
bad = []
if again:
    prev = json.load(open(os.path.join(HERE, 'app_edits_before.json'), encoding='utf-8')) if os.path.exists(os.path.join(HERE, 'app_edits_before.json')) else edits
    for e in prev:
        w = where(e['put'])
        if len(w) == 1 and w[0][1] == 1: T[w[0][0]] = T[w[0][0]].replace(e['put'], e['find'])
base = dict(T)
for e in edits:
    w = where(e['find'])
    if len(w) != 1 or w[0][1] != 1: bad.append('  "%s": looked for %r, found %s' % (e['name'], e['find'].strip()[:90], w or 'nowhere'))
for what, x in (('the boot mark', BOOT), ('the head of the styles', CSS_HEAD)):
    w = where(x)
    if len(w) != 1 or w[0][1] != 1: bad.append('  %s %r: found %s' % (what, x, w or 'nowhere'))
swp = os.path.join(A.app, 'sw.js'); swb0 = rd(swp) if os.path.exists(swp) else ''
if SWB in swb0:      # an older helper's lines go out of sw.js too
    swb0 = swb0[:swb0.index(SWB)] + swb0[swb0.index(SWE) + len(SWE):].lstrip('\n')
    for e in swed:
        if swb0.count(e['put']) == 1: swb0 = swb0.replace(e['put'], e['find'])
for e in swed if swb0 else []:
    if swb0.count(e['find']) != 1: bad.append('  sw.js "%s": looked for %r, found %d times' % (e['name'], e['find'].strip()[:90], swb0.count(e['find'])))
if bad: stop('the live app differs here from the one the helper was made for. Put these in by hand (see README):\n' + '\n'.join(bad))
app_js = '\n'.join(t if p.endswith('.js') else '\n'.join(re.findall(r'<script(?![^>]*\bsrc=)[^>]*>(.*?)</script>', t, re.S)) for p, t in T.items() if not p.endswith('.css'))
a, m = names(app_js), names(mjs); both = sorted(set(a) & set(m))
if both: stop('these names are in the app and in the helper: ' + ', '.join(both) + '. Rename them in munim.js (whole words).')
need = [n for n in ('S', 'UI', 'IC', 'Sync', 'recs', 'putLocal', 'render', 'openSheet', 'closeSheet', 'toast', 'settings', 'siteSummary', 'partyBal', 'poolBalances', 'gangStats', 'labStats', 'clientSummary', 'openA4', 'saveFile', 'sheetTx') if n not in a]
if need: stop('the app has no ' + ', '.join(need) + ' any more: the helper uses them')
print('live app:', len(T), 'text file(s),', len(a), 'names; helper:', len(m), 'names; no name in both; all', len(edits) + len(swed), 'places found' + ('; an older helper is replaced' if again else ''))
if A.check: sys.exit(0)
if not A.out: stop('--out is missing')
for e in edits:
    p = where(e['find'])[0][0]; T[p] = T[p].replace(e['find'], e['put'])
p = where(BOOT)[0][0]; b, e = wrap(T[p]) if p.endswith('.html') else (JB, JE)
if not p.endswith('.html'): print('NOTE: the boot code is in', p, '- the helper goes into the same file, so a fault in it can stop the app. Better: load munim.js as a <script> of its own between the app\'s code and its boot code')
T[p] = T[p].replace(BOOT, b + '\n' + mjs + '\n' + e + '\n' + BOOT)
p = where(CSS_HEAD)[0][0]
if p.endswith('.css'): T[p] = T[p] + CB + '\n' + mcss + '\n' + CE + '\n'
else: i = T[p].index('</style>', T[p].index(CSS_HEAD)); T[p] = T[p][:i] + CB + '\n' + mcss + '\n' + CE + '\n' + T[p][i:]
# proof: every change taken back gives the live app again
R = dict(T)
for p, t in R.items():
    for b, e in (wrap(t), (JB, JE), (CB, CE)):
        if b in t: i, j = t.index(b), t.index(e) + len(e) + 1; t = t[:i] + t[j:]
    for e in edits: t = t.replace(e['put'], e['find'])
    R[p] = t
if R != base: stop('the proof failed: with the changes taken back the app is not the same')
# a new name for the new version
swt = swb0; swn = swt
for e in swed: swn = swn.replace(e['find'], e['put'])
if swt:
    r = swn
    for e in swed: r = r.replace(e['put'], e['find'])
    if r != swt: stop('the proof failed: with the changes taken back sw.js is not the same')
if not swt: print('ATTENTION: no sw.js in the folder; if the live app has one elsewhere, give its cache a new name there, and put the lines between MUNIMJI OCR BEGIN and END (SWX in merge.py) at its head')
alltext = '\n'.join(T.values()); mb = re.search(r"const BUILD = '([^']*?-)?([0-9a-f]{6,})'", alltext)
if mb:
    o = (mb.group(1) or '') + mb.group(2); n = (mb.group(1) or '') + hashlib.sha256(alltext.encode()).hexdigest()[:len(mb.group(2))]
    T = {p: t.replace(o, n) for p, t in T.items()}
    if o in swt: swn = swn.replace(o, n); print('build name', o, '->', n, '(page and sw.js)')
    else: print('build name', o, '->', n, '(page only). ATTENTION: sw.js does not hold the old name; give its cache a new name yourself')
else: print('ATTENTION: no BUILD name found; give the cache in sw.js a new name yourself')
mv = re.search(r"const APP_VER = '(\d+)\.(\d+)\.(\d+)'", alltext)
if mv:
    nv = A.ver or ('%s.%s.%s' % mv.groups() if again else '%s.%d.0' % (mv.group(1), int(mv.group(2)) + 1))
    T = {p: t.replace(mv.group(0), "const APP_VER = '" + nv + "'") for p, t in T.items()}; print('APP_VER', '.'.join(mv.groups()), '->', nv)
if os.path.exists(A.out): stop('the folder ' + A.out + ' is there already')
shutil.copytree(A.app, A.out)
for p, t in T.items():
    with open(os.path.join(A.out, p), 'w', encoding='utf-8', newline='') as f: f.write(t)
if swt:
    swn = SWX + swn
if swn != swt:
    with open(os.path.join(A.out, 'sw.js'), 'w', encoding='utf-8', newline='') as f: f.write(swn)
src = A.files or os.path.join(HERE, 'files')
if os.path.isdir(src):
    for d, _, fs in os.walk(src):
        for f in fs:
            q = os.path.relpath(os.path.join(d, f), src); o = os.path.join(A.out, q)
            if q.replace(os.sep, '/') == 'xlsx.full.min.js' and os.path.exists(o): continue   # the app has its own
            os.makedirs(os.path.dirname(o), exist_ok=True); shutil.copy(os.path.join(d, f), o)
if shutil.which('node'):
    for p, t in T.items():
        for k, js in enumerate([t] if p.endswith('.js') else re.findall(r'<script(?![^>]*\bsrc=)[^>]*>(.*?)</script>', t, re.S)):
            with tempfile.NamedTemporaryFile('w', suffix='.js', delete=False, encoding='utf-8') as f: f.write(js)
            r = subprocess.run(['node', '--check', f.name], capture_output=True, text=True); os.unlink(f.name)
            if r.returncode: print(r.stderr[:600]); stop('the joined script of ' + p + ' does not parse (the new folder is not to be used)')
    print('syntax: ok')
print('proof: every change taken back gives the live app again, byte for byte')
for p in T: print('  %s  %d -> %d characters  sha256 %s' % (p, len(old[p]), len(T[p]), hashlib.sha256(T[p].encode()).hexdigest()[:16]))
print('written to', A.out)
if A.back:      # the way back: the live app with its own code, told to leave the helper's notes alone
    if again: print('NOTE: --back is made from the app without the helper; give it the dated copy of the app from before he came'); sys.exit(0)
    if os.path.exists(A.back): stop('the folder ' + A.back + ' is there already')
    B = dict(base)
    for e in edits:
        if 'back' in e: p = where_in(B, e['find']); B[p] = B[p].replace(e['find'], e['back'])
    bt = '\n'.join(B.values()); swb = swt
    for e in swed:
        if 'back' in e: swb = swb.replace(e['find'], e['back'])
    if mb:
        o = (mb.group(1) or '') + mb.group(2); n = (mb.group(1) or '') + hashlib.sha256((bt + str(sorted(T))).encode()).hexdigest()[:len(mb.group(2))]
        B = {p: t.replace(o, n) for p, t in B.items()}; swb = swb.replace(o, n)
    shutil.copytree(A.app, A.back)
    for p, t in B.items():
        with open(os.path.join(A.back, p), 'w', encoding='utf-8', newline='') as f: f.write(t)
    if swb != swt:
        with open(os.path.join(A.back, 'sw.js'), 'w', encoding='utf-8', newline='') as f: f.write(swb)
    print('the way back is in', A.back, '(the live app, %d small lines changed, a cache name of its own)' % sum('back' in e for e in edits + swed))
