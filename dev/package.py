#!/usr/bin/env python3
"""Builds, then lays out the repo exactly as it should be uploaded to GitHub, and zips it.

    python3 package.py   ->  ../release/CONVEX_TRACKER/  and  ../release/CONVEX_TRACKER-v<ver>.zip
"""
import os
import re
import shutil
import subprocess
import sys
import zipfile

ROOT = os.path.dirname(os.path.abspath(__file__))
REL = os.path.join(os.path.dirname(ROOT), 'release')
OUT = os.path.join(REL, 'CONVEX_TRACKER')

subprocess.check_call([sys.executable, os.path.join(ROOT, 'build.py')])
shutil.rmtree(OUT, ignore_errors=True)
shutil.copytree(os.path.join(ROOT, 'dist'), OUT)
dev = os.path.join(OUT, 'dev')
os.makedirs(dev)
for f in ('build.py', 'package.py', 'to_root.py'):
    shutil.copy(os.path.join(ROOT, f), dev)
# what a build or a test run leaves behind in a clone is never committed
with open(os.path.join(OUT, '.gitignore'), 'w', encoding='utf-8', newline='\n') as f:
    f.write('dev/dist/\nrelease/\nnode_modules/\n__pycache__/\n*.zip\ndev/test/life/*.json\ndev/test/life/*.xlsx\ndev/test/life/*.log\ndev/test/life/notebook.md\n'
            'dev/test/visual/out/\ndev/test/visual/a4-out/\ndev/preview/out/\ndev/munim/files/\n')
def generated(folder, names):
    # outputs are not part of the code: the lifecycle test's entries, results, Excel and logs; pictures, papers, demo pages.
    # munim/files (the photo reader's 17 MB) is in the repo once, at its root: ocr/
    if os.path.basename(folder) == 'life':
        return [n for n in names if n.endswith(('.json', '.xlsx', '.log')) or n in ('notebook.md', '__pycache__')]
    return [n for n in names if n in ('out', 'a4-out', '__pycache__') or (n == 'files' and os.path.basename(folder) == 'munim')]


for d in ('src', 'test', 'apps-script', 'preview', 'munim'):
    shutil.copytree(os.path.join(ROOT, d), os.path.join(dev, d), ignore=generated)
ver = re.search(r"APP_VER = '([^']+)'", open(os.path.join(ROOT, 'dist', 'index.html'), encoding='utf-8').read()).group(1)
zpath = os.path.join(REL, 'CONVEX_TRACKER-v%s.zip' % ver)
with zipfile.ZipFile(zpath, 'w', zipfile.ZIP_DEFLATED) as z:
    for base, _, files in os.walk(OUT):
        for f in sorted(files):
            p = os.path.join(base, f)
            z.write(p, os.path.relpath(p, OUT))
shutil.copy(os.path.join(OUT, 'apps-script', 'Code.gs'), os.path.join(REL, 'Code.gs'))
n = sum(len(f) for _, _, f in os.walk(OUT))
print('packaged', n, 'files ->', zpath, os.path.getsize(zpath), 'bytes')
