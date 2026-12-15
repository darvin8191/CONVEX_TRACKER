#!/usr/bin/env python3
"""A try-it copy of the built app for showing a new look before it goes live: the lifecycle TEST site, held in memory.

    python3 preview/make_demo.py [out-dir]   (after build.py and the lifecycle test; default out-dir: preview/out/demo)
        ->  page.html       the page without <html>/<head>/<body> (a claude.ai artifact's host adds them)
            demo-data.json  the TEST site's entries, published beside the page
            local.html      the same page inside a skeleton, to look at it here (preview/look.js)

Nothing is saved and nothing is sent anywhere: storage and sync are replaced by stand-ins, so a tap on "sync" only shows
what the strip would say. No file leaves the page either: saving, printing and sharing are taken out (a hosted demo page
may not do them). The real app's files are not touched.
"""
import base64
import json
import os
import re
import sys

PWA = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
HERE = os.path.abspath(sys.argv[1]) if len(sys.argv) > 1 else os.path.join(PWA, 'preview', 'out', 'demo')
DIST = os.path.join(PWA, 'dist')
os.makedirs(HERE, exist_ok=True)
html = open(os.path.join(DIST, 'index.html'), encoding='utf-8').read()
css = re.search(r'<style>\n(.*?)</style>', html, re.S).group(1)
body = re.search(r'<body>\n(.*?)<script>\n', html, re.S).group(1)
js = re.search(r'<script>\n(.*)</script>\n</body>', html, re.S).group(1)

# fonts travel inside the page
for name in ('inter-400', 'inter-500', 'inter-600', 'inter-700', 'notosansgujarati'):
    b = base64.b64encode(open(os.path.join(DIST, name + '.woff2'), 'rb').read()).decode()
    assert 'url(%s.woff2)' % name in css, name
    css = css.replace('url(%s.woff2)' % name, 'url(data:font/woff2;base64,%s)' % b)

A = json.load(open(os.path.join(PWA, 'test', 'life', 'actuals.json'), encoding='utf-8'))
recs = [r for r in A['store'] if r.get('t') != 'pbal']
with open(os.path.join(HERE, 'demo-data.json'), 'w', encoding='utf-8') as f:
    f.write('[\n' + ',\n'.join(json.dumps(r, ensure_ascii=False, separators=(',', ':')) for r in recs) + '\n]\n')

DEMO_CSS = """
/* demo only */
#demo{flex:none;margin:0 var(--gr) 8px var(--gl);padding:5px 10px;border-radius:8px;background:var(--teal-50);color:var(--teal-d);font-size:12.5px;line-height:1.35;font-weight:500}
#demo b{font-weight:700}
@media (min-width:1000px){#demo{grid-column:2;margin:0 max(var(--gr),calc((100% - var(--colw)) / 2)) 8px max(var(--gl),calc((100% - var(--colw)) / 2))} #top{margin-bottom:8px} #view{grid-row:4} #tabs{grid-row:2 / 5} #app{grid-template-rows:auto auto auto minmax(0,1fr)}}
.prt-note{flex:1;font-size:13px;line-height:1.4;color:var(--mut)}
"""

DEMO_JS = """
/* ===== DEMO: the TEST site from the lifecycle test, in memory. Nothing is saved, nothing is sent. ===== */
async function demoNoShare() {
  throw new Error('demo');
}
(function () {
  let recs = null;
  IDB.open = async () => ((IDB.ok = true), true);
  IDB.getAll = async (store) => {
    if (store === 'meta')
      return [{ k: 'meta', dirty: [], site: %(site)s, view: 'kharch', cfg: { url: 'demo', key: 'demo-demo-demo-demo-demo' }, me: null, cp: {}, epoch: '', off: 0, lastFull: 0, users: %(users)s, info: null, bv: SHEET_VER, lastOk: Date.now() - 65000 }];
    if (!recs)
      try {
        recs = await (await fetch('demo-data.json')).json();
      } catch (e) {
        recs = [];
      }
    return recs;
  };
  IDB.put = IDB.putBoth = IDB.del = IDB.clear = async () => true;
  registerSW = function () {}; // no offline copy of a demo
  // sync is acted out: an entry waits a moment ("1 બાકી"), then "✓ Sync · છેલ્લે <now>"
  Sync.call = async () => {
    throw Object.assign(new Error('Demo: અહીં cloud જોડાયેલું નથી'), { code: 'demo' });
  };
  Sync.run = async function () {
    if (!this.cfg()) return false;
    this.state = 'sync';
    renderBadge();
    await new Promise((r) => setTimeout(r, 700));
    this.dirty.clear();
    this.lastOk = Date.now();
    S.meta.lastOk = this.lastOk;
    this.state = 'ok';
    this.err = '';
    renderBadge();
    return true;
  };
})();
"""

DEMO_AFTER = """
/* ===== DEMO: start on a working month of the TEST site; no print and no file leaves this page ===== */
(function () {
  const wait = setInterval(() => {
    if (!S.loaded) return;
    clearInterval(wait);
    Object.assign(UI, { rym: '2025-06', date: '2025-06-18', ym: '2025-06' });
    const d = document.createElement('div');
    d.id = 'demo';
    d.innerHTML = '<b>DEMO</b> · TEST site ના આંકડા. અહીં કરેલી entry save થતી નથી, ક્યાંય જતી નથી.';
    document.getElementById('app').insertBefore(d, document.getElementById('view'));
    render();
  }, 30);
  cloudConnect = async () => toast('Demo માં cloud જોડાતું નથી');
  const realRender = renderA4;
  renderA4 = function () {
    realRender();
    const f = document.querySelector('#prt .prt-foot');
    if (f) f.innerHTML = '<div class="prt-note">સાચા app માં અહીં બે બટન છે: <b>Print / PDF સાચવો</b> અને <b>PDF મોકલો</b>. Demo માં એ નથી — PDF ના નમૂના chat માં મોકલ્યા છે.</div>';
  };
})();
"""

# no file leaves a demo page: the app's own "save / share a file" is taken out altogether
i = js.index('async function saveFile(name, data, mime) {')
j = js.index('function allRows() {')
js = js[:i] + "async function saveFile() {\n  toast('Demo માં file બનતી નથી — સાચા app માં બનશે');\n}\n" + js[j:]
assert '.download' not in js, 'a download is still offered'
# nor does a demo page print or open the phone's share sheet: a share falls back to the app's own "copy" path
assert js.count('await navigator.share(') == 2 and js.count('navigator.share') == 2
js = js.replace('await navigator.share(', 'await demoNoShare(')
assert js.count('window.print();') == 1 and js.count('window.print') == 1
js = js.replace('window.print();', "toast('Demo માં print નથી — સાચા app માં છે');")
marker = '/* ---------- boot ---------- */'
assert js.count(marker) == 1
js = js.replace(marker, DEMO_JS % {'site': json.dumps(A['site']), 'users': json.dumps({A['supUid']: 'TEST Suresh'}, ensure_ascii=False)} + marker) + DEMO_AFTER

page = (
    '<title>CONVEX_TRACKER preview</title>\n'
    '<meta name="claude:search" content="A try-it preview of CONVEX_TRACKER, the construction-site money and attendance tracker of Convex Build, in its new white, ink and teal look with the logo, a real-time clock and A4 papers. It opens on a TEST site with example figures: tap the tabs, open the plus button, and look at the A4 view. Nothing typed here is saved.">\n'
    '<meta name="claude:viewport-fit-sides" content="cover">\n'
    '<meta name="theme-color" content="#FFFFFF">\n'
    '<style>\n' + css + DEMO_CSS + '</style>\n' + body + '<script>\n' + js + '</script>\n'
)
open(os.path.join(HERE, 'page.html'), 'w', encoding='utf-8').write(page)
# the same page inside the host's skeleton, to look at it here
skeleton = ('<!doctype html><html lang="gu"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">'
            '<style>:root{color-scheme:light;padding-top:env(safe-area-inset-top,0px);padding-bottom:env(safe-area-inset-bottom,0px)}body{margin:0;font:14px system-ui}img{max-width:100%}[hidden]{display:none!important}</style></head><body>')
open(os.path.join(HERE, 'local.html'), 'w', encoding='utf-8').write(skeleton + page + '</body></html>')
print('page.html', os.path.getsize(os.path.join(HERE, 'page.html')), 'bytes; demo-data.json', os.path.getsize(os.path.join(HERE, 'demo-data.json')), 'bytes;', len(recs), 'records')
