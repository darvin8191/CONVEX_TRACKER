#!/usr/bin/env python3
"""Builds the installable app into dist/ from src/ (no dependencies).

    python3 build.py

dist/ is exactly what GitHub Pages serves: index.html (everything inlined), sw.js, manifest.json, icons, xlsx.
dist/apps-script/Code.gs is the backend to paste into the Google Sheet's Apps Script editor.
"""
import glob
import hashlib
import os
import shutil

ROOT = os.path.dirname(os.path.abspath(__file__))
SRC = os.path.join(ROOT, 'src')
DIST = os.path.join(ROOT, 'dist')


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
<meta name="theme-color" content="#FAFAF7">
<meta name="mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="robots" content="noindex">
<link rel="manifest" href="manifest.json">
<link rel="icon" href="icon-192.png">
<link rel="apple-touch-icon" href="icon-192.png">
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Noto+Sans:wght@400;500;600;700&family=Noto+Sans+Gujarati:wght@400;500;600;700&display=swap" media="print" onload="this.media='all'">
<style>
%s</style>
</head>
<body>
"""


def main():
    css = read(SRC, 'style.css') + EXTRA_CSS
    body = read(SRC, 'body.html')
    js = '\n'.join(read(f) for f in sorted(glob.glob(os.path.join(SRC, 'js', '*.js'))))
    html = HEAD % css + body + '<script>\n' + js + '</script>\n</body>\n</html>\n'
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
    write(read(SRC, 'static', 'sw.js').replace('__VERSION__', version), DIST, 'sw.js')
    # the page carries its own version, so the service worker installs a version only with its own index.html
    write(html.replace('__BUILD__', version), DIST, 'index.html')
    write('', DIST, '.nojekyll')
    write(read(ROOT, 'apps-script', 'part1.js') + read(ROOT, 'apps-script', 'part2.js'), DIST, 'apps-script', 'Code.gs')
    print('built', version, '- index.html', len(html.encode('utf-8')), 'bytes')


if __name__ == '__main__':
    main()
