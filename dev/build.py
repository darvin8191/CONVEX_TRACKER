#!/usr/bin/env python3
"""Builds the installable app into dist/ from src/ (no dependencies).

    python3 build.py            the app with મુનિમજી (munim/) joined to it: what is live
    python3 build.py --plain    the app alone, without him
    python3 build.py --back     the way back: the app alone, told to leave his notes on the phone alone (munim/README.md)

dist/ is exactly what GitHub Pages serves: index.html (everything inlined), sw.js, manifest.json, icons, xlsx, ocr/.
dist/apps-script/Code.gs is the backend to paste into the Google Sheet's Apps Script editor.
"""
import glob
import hashlib
import json
import os
import re
import shutil
import subprocess
import sys
import tempfile

ROOT = os.path.dirname(os.path.abspath(__file__))
SRC = os.path.join(ROOT, 'src')
DIST = os.path.join(ROOT, 'dist')
MUNIM = os.path.join(ROOT, 'munim')


def read(*p):
    with open(os.path.join(*p), encoding='utf-8') as f:
        return f.read()


def write(text, *p):
    os.makedirs(os.path.dirname(os.path.join(*p)), exist_ok=True)
    with open(os.path.join(*p), 'w', encoding='utf-8', newline='\n') as f:
        f.write(text)


EXTRA_CSS = """
/* standalone (not inside any host frame): own the safe areas and the [hidden] rule */
:root{color-scheme:light;padding-top:env(safe-area-inset-top,0px);padding-bottom:env(safe-area-inset-bottom,0px)}
[hidden]{display:none!important}
a.btn{text-decoration:none;color:inherit}
"""

HEAD = """<!doctype html>
<html lang="gu">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>CONVEX_TRACKER</title>
<meta name="theme-color" content="#FFFFFF">
<meta name="mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="robots" content="noindex">
<link rel="manifest" href="manifest.json">
<link rel="icon" href="cb-app-icon-192.png">
<link rel="apple-touch-icon" href="cb-app-icon-apple-180.png">
<link rel="preload" href="inter-400.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="inter-600.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="notosansgujarati.woff2" as="font" type="font/woff2" crossorigin>
<style>
%s</style>
</head>
<body>
"""


def logo_symbols():
    """The two drawings of the logo (Full with the hair gap, Small with the gap opened), exactly as in the brand kit,
    as SVG symbols the page reuses: the brand bar and every A4 page take their logo from here."""
    out = []
    for sym, name in (('lg-full', 'logo_full_colour.svg'), ('lg-small', 'logo_small_colour.svg')):
        svg = read(SRC, 'brand', name)
        box = re.search(r'viewBox="([^"]+)"', svg).group(1)
        paths = ''.join(re.findall(r'<path[^>]*>', svg))
        paths = re.sub(r'></path>', '/>', paths).replace('">', '"/>') if '/>' not in paths else paths
        assert box == '0 -120.37 838.7 207.6' and paths.count('<path') == 2, name
        out.append('<symbol id="%s" viewBox="%s">%s</symbol>' % (sym, box, paths))
    return '<svg width="0" height="0" style="position:absolute" aria-hidden="true" focusable="false">' + ''.join(out) + '</svg>'


# The line about the maker at the end of the opening intro: 'by' = "by DARVIN", 'patel' = "by Darvin Patel",
# 'gu' = "DARVIN દ્વારા". None leaves the intro out of the page altogether.
INTRO_CREDIT = 'by'


def intro_markup():
    """The opening intro: the logo letter by letter (so each can come in on its own), the X with its line as one group,
    CONVEX_TRACKER and the maker's line; with its starter right after it, before anything else of the page."""
    if not INTRO_CREDIT:
        return ''
    parts = json.loads(read(SRC, 'brand', 'logo-parts.json'))
    vb = '0 -120.37 838.7 207.6'
    ink, teal = '#0F1115', '#0E7C7B'
    part = lambda cls, d, fill: '<svg class="ib-p %s" viewBox="%s" aria-hidden="true"><path d="%s" fill="%s"/></svg>' % (cls, vb, d, fill)
    by = {
        'by': '<div class="ib-by"><span>by</span><b>DARVIN</b></div>',
        'patel': '<div class="ib-by pt"><span>by</span><b>Darvin Patel</b></div>',
        'gu': '<div class="ib-by gu"><b>DARVIN</b><span>દ્વારા</span></div>',
    }[INTRO_CREDIT]
    html = (
        '<div id="intro" class="ib" aria-hidden="true"><div class="ib-stack"><div class="ib-logo">'
        + ''.join(part('ib-l ib-' + k.lower(), parts[k], ink) for k in 'CONVE')
        + ''.join(part('ib-b ib-b' + k.lower(), parts[k], ink) for k in 'BUILD')
        + '<div class="ib-x">' + part('ib-xs', parts['X'], ink) + part('ib-line', parts['line'], teal) + '</div>'
        + '</div><div class="ib-name">CONVEX_TRACKER</div>' + by + '</div></div>\n'
    )
    starter = read(SRC, 'intro', 'intro.js')
    check_syntax(starter, 'the intro')
    return html + '<script>\n' + starter + '</script>\n'


def check_syntax(js, what):
    """A syntax error anywhere stops the whole page (or the whole backend): refuse to build one. Needs node; without it the
    check is skipped with a line saying so, never silently."""
    node = shutil.which('node')
    if not node:
        print('note: node not found - syntax of', what, 'not checked')
        return
    with tempfile.NamedTemporaryFile('w', suffix='.js', delete=False, encoding='utf-8') as f:
        f.write(js)
        path = f.name
    try:
        res = subprocess.run([node, '--check', path], capture_output=True, text=True)
    finally:
        os.unlink(path)
    if res.returncode != 0:
        raise SystemExit('syntax error in ' + what + ':\n' + (res.stderr or res.stdout).replace(path, what)[:2000])


def join_munim(back):
    """મુનિમજી is joined to the built page as the last step of every build: munim/merge.py puts him and his few small changes
    into a copy of dist/, checks that every change taken back gives the app again byte for byte, and gives page and worker
    a new name. The version people see is in munim/VERSION (raise it with every release)."""
    # the photo reader's files (17 MB) are kept once: at the root of the repo (ocr/), or in munim/files/ocr beside the sources
    src = next((d for d in (os.path.join(MUNIM, 'files', 'ocr'), os.path.join(os.path.dirname(ROOT), 'ocr')) if os.path.isdir(d)), None)
    if not src:
        raise SystemExit('the photo reader\'s files are not here: run  python3 munim/get_ocr.py')
    with tempfile.TemporaryDirectory() as t:
        files = os.path.join(t, 'files')
        shutil.copytree(src, os.path.join(files, 'ocr'))
        sums = re.findall(r"'([\w.-]+\.js)': '([0-9a-f]{64})'", read(MUNIM, 'get_ocr.py'))
        assert len(sums) == 7
        for name, want in sums:
            with open(os.path.join(files, 'ocr', name), 'rb') as f:
                if hashlib.sha256(f.read()).hexdigest() != want:
                    raise SystemExit('ocr/' + name + ' is not the file it should be: run  python3 munim/get_ocr.py')
        new, old = os.path.join(t, 'new'), os.path.join(t, 'back')
        subprocess.check_call([sys.executable, os.path.join(MUNIM, 'merge.py'), '--app', DIST, '--out', new, '--back', old, '--ver', read(MUNIM, 'VERSION').strip(), '--files', files])
        shutil.rmtree(DIST)
        shutil.copytree(old if back else new, DIST)


def main():
    plain, back = '--plain' in sys.argv[1:], '--back' in sys.argv[1:]
    shutil.rmtree(os.path.join(DIST, 'ocr'), ignore_errors=True)
    css = read(SRC, 'style.css') + EXTRA_CSS + (read(SRC, 'intro', 'intro.css') if INTRO_CREDIT else '')
    body = intro_markup() + read(SRC, 'body.html').replace('<!--LOGOS-->', logo_symbols())
    js = '\n'.join(read(f) for f in sorted(glob.glob(os.path.join(SRC, 'js', '*.js'))))
    html = HEAD % css + body + '<script>\n' + js + '</script>\n</body>\n</html>\n'
    check_syntax(js, 'the app script')
    check_syntax(read(ROOT, 'apps-script', 'part1.js') + read(ROOT, 'apps-script', 'part2.js'), 'Code.gs')
    os.makedirs(DIST, exist_ok=True)
    write(html, DIST, 'index.html')
    for name in os.listdir(os.path.join(SRC, 'static')):
        if name != 'sw.js':
            shutil.copy(os.path.join(SRC, 'static', name), os.path.join(DIST, name))
    # the service-worker cache name changes whenever a file the app is made of changes, which is what triggers "new version"
    h = hashlib.sha1()
    for name in sorted(os.listdir(DIST)):
        p = os.path.join(DIST, name)
        if os.path.isfile(p) and name != 'sw.js' and not name.startswith('.') and not name.endswith(('.md', '.txt')):
            with open(p, 'rb') as f:
                h.update(name.encode() + f.read())
    version = 'convex-tracker-' + h.hexdigest()[:10]
    # the service worker sends unsent entries in the page's own order: it gets the list of "names first" types from the page's source
    masters = re.search(r"^const MASTER = new Set\(\[([^\]]*)\]\);$", js, re.M)
    master_list = re.findall(r"'([a-z]+)'", masters.group(1))
    assert master_list and 'site' in master_list, 'MASTER not found in 01-constants.js'
    sw = read(SRC, 'static', 'sw.js')
    assert sw.count('__VERSION__') == 1 and sw.count('__MASTER__') == 1
    write(sw.replace('__VERSION__', version).replace('__MASTER__', json.dumps(master_list)), DIST, 'sw.js')
    # the page carries its own version, so the service worker installs a version only with its own index.html
    write(html.replace('__BUILD__', version), DIST, 'index.html')
    write('', DIST, '.nojekyll')
    write(read(ROOT, 'apps-script', 'part1.js') + read(ROOT, 'apps-script', 'part2.js'), DIST, 'apps-script', 'Code.gs')
    print('built', version, '- index.html', len(html.encode('utf-8')), 'bytes', '(the app alone)')
    if not plain:
        sys.stdout.flush()
        join_munim(back)
    if not back:
        check_names()


def check_names():
    """No function may take the name of another one: JavaScript would silently use the later of the two (test/names.js, needs acorn)."""
    env = dict(os.environ)
    root = subprocess.run(['npm', 'root', '-g'], capture_output=True, text=True).stdout.strip()
    env['NODE_PATH'] = os.pathsep.join(x for x in (env.get('NODE_PATH'), root) if x)
    r = subprocess.run(['node', os.path.join(ROOT, 'test', 'names.js'), os.path.join(DIST, 'index.html'), os.path.join(DIST, 'sw.js'), os.path.join(DIST, 'apps-script', 'Code.gs')], capture_output=True, text=True, env=env)
    if "Cannot find module 'acorn'" in r.stderr:
        print('names not checked: npm i -g acorn')
    elif r.returncode:
        sys.exit('STOP: ' + (r.stdout + r.stderr).strip())
    else:
        print('names:', r.stdout.strip().split('\n')[-1])


if __name__ == '__main__':
    main()
