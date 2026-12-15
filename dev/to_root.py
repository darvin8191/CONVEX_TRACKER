#!/usr/bin/env python3
"""In a clone of the repo: build, then put the built site files at the repo's root (the root is exactly what GitHub
Pages serves; the sources live in dev/). After it, `git status` shows what the change really changes.

    python3 dev/to_root.py

Nothing is deleted: a root file the build no longer makes is only named, so an old site file can be removed by hand.
"""
import os
import shutil
import subprocess
import sys

DEV = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(DEV)
if os.path.basename(DEV) != 'dev' or not os.path.isdir(os.path.join(ROOT, '.git')):
    sys.exit('to_root.py works inside a clone of the repo (as dev/to_root.py); here use build.py and package.py')
subprocess.check_call([sys.executable, os.path.join(DEV, 'build.py')])
DIST = os.path.join(DEV, 'dist')
built = sorted(os.listdir(DIST))
for name in built:
    s, d = os.path.join(DIST, name), os.path.join(ROOT, name)
    if os.path.isdir(s):
        shutil.rmtree(d, ignore_errors=True)
        shutil.copytree(s, d)
    else:
        shutil.copy(s, d)
left = [n for n in sorted(os.listdir(ROOT)) if n not in built and n not in ('dev', '.git', '.github', '.gitignore', 'release', 'node_modules')]
print('repo root refreshed from dev/dist:', len(built), 'entries')
if left:
    print('not made by this build, left in place:', ', '.join(left))
