#!/usr/bin/env python3
"""get_ocr.py [folder] : makes the photo reader's files (folder, default files/ocr) from their npm packages and checks every one by its sha256.
The same seven files are also in the TEST artifact, under ocr/ (read_file, `paths`, a few files a call)."""
import base64, hashlib, os, shutil, subprocess, sys, tempfile
OUT = os.path.abspath(sys.argv[1] if len(sys.argv) > 1 else os.path.join(os.path.dirname(os.path.abspath(__file__)), 'files', 'ocr'))
PK = ['tesseract.js@7.0.0', 'tesseract.js-core@7.0.0', '@tesseract.js-data/eng@1.0.0', '@tesseract.js-data/guj@1.0.0']
SUM = {'lang-eng.js': '63f547fbd61e418e0251a550532ccc44e1b8c324851dfb3955822708d8143e2c', 'lang-guj.js': '0144397e701724213c231c9c7fabaf41e47e484c394feaeb2a9d98398ff15082',
       'tesseract-core-lstm.wasm.js': 'eef5f8b2f8e20e150680b20adaec4a60babafee3adbe8a94583c81fee46e8680', 'tesseract-core-relaxedsimd-lstm.wasm.js': '861a536cf9ef8e63cb644d57bab39c388f37f7d6b6f60024b741c5f6b39a59b3',
       'tesseract-core-simd-lstm.wasm.js': 'c58b46a4c796c0b8afccf77591d5b875b6896b45d402bbce8caa6f5362447b38', 'tesseract.min.js': '000c27d9cd0def655f77b36c72a389c0ab13793aa31cb4d7aab56d09c0afbc7e',
       'worker.min.js': '576b7df7e3393e137e51849357c9adb53fe7ac1bb69bfa06cf3d61520f182c6d'}
t = tempfile.mkdtemp(); subprocess.run(['npm', 'install', '--ignore-scripts', '--no-audit', '--no-fund', '--prefix', t] + PK, check=True, stdout=subprocess.DEVNULL)
N = os.path.join(t, 'node_modules'); os.makedirs(OUT, exist_ok=True)
for f in ('tesseract.min.js', 'worker.min.js'): shutil.copy(os.path.join(N, 'tesseract.js', 'dist', f), OUT)
for f in SUM:
    if f.startswith('tesseract-core'): shutil.copy(os.path.join(N, 'tesseract.js-core', f), OUT)
for c in ('eng', 'guj'):
    gz = open(os.path.join(N, '@tesseract.js-data', c, '4.0.0_best_int', c + '.traineddata.gz'), 'rb').read()
    open(os.path.join(OUT, 'lang-' + c + '.js'), 'w').write('/* Tesseract language data (' + c + ', 4.0.0_best_int), gzip then base64: a plain script, so any static host serves it */\n(self.MJ_LANG = self.MJ_LANG || {}).' + c + ' = "' + base64.b64encode(gz).decode() + '";\n')
shutil.rmtree(t); bad = [f for f, h in SUM.items() if hashlib.sha256(open(os.path.join(OUT, f), 'rb').read()).hexdigest() != h]
print('ocr files in', OUT, '-', 'all seven are right' if not bad else 'WRONG: ' + ', '.join(bad)); sys.exit(1 if bad else 0)
