#!/usr/bin/env python3
"""get_ocr.py [folder] : makes the photo reader's files (folder, default files/ocr) from their npm packages and checks every one by its sha256.
The same seven files are also in the TEST artifact, under ocr/ (read_file, `paths`, a few files a call).
It also puts the licence texts beside them: those of the npm packages, and NOTICE (below) for the libraries compiled into the core."""
import base64, hashlib, os, shutil, subprocess, sys, tempfile
OUT = os.path.abspath(sys.argv[1] if len(sys.argv) > 1 else os.path.join(os.path.dirname(os.path.abspath(__file__)), 'files', 'ocr'))
PK = ['tesseract.js@7.0.0', 'tesseract.js-core@7.0.0', '@tesseract.js-data/eng@1.0.0', '@tesseract.js-data/guj@1.0.0']
SUM = {'lang-eng.js': '63f547fbd61e418e0251a550532ccc44e1b8c324851dfb3955822708d8143e2c', 'lang-guj.js': '0144397e701724213c231c9c7fabaf41e47e484c394feaeb2a9d98398ff15082',
       'tesseract-core-lstm.wasm.js': 'eef5f8b2f8e20e150680b20adaec4a60babafee3adbe8a94583c81fee46e8680', 'tesseract-core-relaxedsimd-lstm.wasm.js': '861a536cf9ef8e63cb644d57bab39c388f37f7d6b6f60024b741c5f6b39a59b3',
       'tesseract-core-simd-lstm.wasm.js': 'c58b46a4c796c0b8afccf77591d5b875b6896b45d402bbce8caa6f5362447b38', 'tesseract.min.js': '000c27d9cd0def655f77b36c72a389c0ab13793aa31cb4d7aab56d09c0afbc7e',
       'worker.min.js': '576b7df7e3393e137e51849357c9adb53fe7ac1bb69bfa06cf3d61520f182c6d'}
LIC = {'LICENSE-tesseract.js.md': ('tesseract.js', 'LICENSE.md'), 'LICENSE-tesseract-core.txt': ('tesseract.js-core', 'LICENSE'), 'tesseract.min.js.LICENSE.txt': ('tesseract.js', 'dist', 'tesseract.min.js.LICENSE.txt'),
       'worker.min.js.LICENSE.txt': ('tesseract.js', 'dist', 'worker.min.js.LICENSE.txt')}
NOTICE = '''NOTICES FOR THE LIBRARIES INSIDE THE PHOTO READER

The files tesseract-core-*.wasm.js are the unchanged files of the npm package tesseract.js-core 7.0.0. They are the text reader
Tesseract (Apache License 2.0, see LICENSE-tesseract-core.txt) compiled together with the libraries below. That package ships
no notices for them. Which libraries are inside was read from the texts in the compiled files; the notices were taken from the
copies of the same libraries that Debian / Ubuntu ships, so the years in them can differ a little from the version compiled in.

  Leptonica            BSD, 2 clauses
  libjpeg (IJG)        licence of the Independent JPEG Group
  libpng               PNG Reference Library License, version 2
  libtiff              libtiff licence (Sam Leffler, Silicon Graphics)
  libwebp              BSD, 3 clauses
  zlib                 zlib licence
  Emscripten runtime   MIT / University of Illinois-NCSA, with musl (MIT) and libc++ / libc++abi (Apache 2.0 with LLVM exceptions);
                       named here only, their full texts are at https://github.com/emscripten-core/emscripten

tesseract.min.js and worker.min.js: see tesseract.min.js.LICENSE.txt, worker.min.js.LICENSE.txt and LICENSE-tesseract.js.md.
lang-eng.js, lang-guj.js: language data of Tesseract (Apache License 2.0), from the npm packages @tesseract.js-data/eng and
@tesseract.js-data/guj 1.0.0 (which name MIT for themselves).

This software is based in part on the work of the Independent JPEG Group.

==============================================================================
Leptonica
==============================================================================

/*====================================================================*
 -  Copyright (C) 2001 Leptonica.  All rights reserved.
 -
 -  Redistribution and use in source and binary forms, with or without
 -  modification, are permitted provided that the following conditions
 -  are met:
 -  1. Redistributions of source code must retain the above copyright
 -     notice, this list of conditions and the following disclaimer.
 -  2. Redistributions in binary form must reproduce the above
 -     copyright notice, this list of conditions and the following
 -     disclaimer in the documentation and/or other materials
 -     provided with the distribution.
 -
 -  THIS SOFTWARE IS PROVIDED BY THE COPYRIGHT HOLDERS AND CONTRIBUTORS
 -  ``AS IS'' AND ANY EXPRESS OR IMPLIED WARRANTIES, INCLUDING, BUT NOT
 -  LIMITED TO, THE IMPLIED WARRANTIES OF MERCHANTABILITY AND FITNESS FOR
 -  A PARTICULAR PURPOSE ARE DISCLAIMED.  IN NO EVENT SHALL ANY
 -  CONTRIBUTORS BE LIABLE FOR ANY DIRECT, INDIRECT, INCIDENTAL, SPECIAL,
 -  EXEMPLARY, OR CONSEQUENTIAL DAMAGES (INCLUDING, BUT NOT LIMITED TO,
 -  PROCUREMENT OF SUBSTITUTE GOODS OR SERVICES; LOSS OF USE, DATA, OR
 -  PROFITS; OR BUSINESS INTERRUPTION) HOWEVER CAUSED AND ON ANY THEORY
 -  OF LIABILITY, WHETHER IN CONTRACT, STRICT LIABILITY, OR TORT (INCLUDING
 -  NEGLIGENCE OR OTHERWISE) ARISING IN ANY WAY OUT OF THE USE OF THIS
 -  SOFTWARE, EVEN IF ADVISED OF THE POSSIBILITY OF SUCH DAMAGE.
 *====================================================================*/

==============================================================================
libjpeg (Independent JPEG Group)
==============================================================================

The authors make NO WARRANTY or representation, either express or implied,
with respect to this software, its quality, accuracy, merchantability, or
fitness for a particular purpose.  This software is provided "AS IS", and you,
its user, assume the entire risk as to its quality and accuracy.

This software is copyright (C) 1991-2010, Thomas G. Lane, Guido Vollbeding.
All Rights Reserved except as specified below.

Permission is hereby granted to use, copy, modify, and distribute this
software (or portions thereof) for any purpose, without fee, subject to these
conditions:
(1) If any part of the source code for this software is distributed, then this
README file must be included, with this copyright and no-warranty notice
unaltered; and any additions, deletions, or changes to the original files
must be clearly indicated in accompanying documentation.
(2) If only executable code is distributed, then the accompanying
documentation must state that "this software is based in part on the work of
the Independent JPEG Group".
(3) Permission for use of this software is granted only if the user accepts
full responsibility for any undesirable consequences; the authors accept
NO LIABILITY for damages of any kind.

These conditions apply to any software derived from or based on the IJG code,
not just to the unmodified library.  If you use our work, you ought to
acknowledge us.

Permission is NOT granted for the use of any IJG author's name or company name
in advertising or publicity relating to this software or products derived from
it.  This software may be referred to only as "the Independent JPEG Group's
software".

We specifically permit and encourage the use of this software as the basis of
commercial products, provided that all warranty or liability claims are
assumed by the product vendor.

==============================================================================
libpng
==============================================================================

PNG Reference Library License version 2
---------------------------------------

 * Copyright (c) 1995-2024 The PNG Reference Library Authors.
 * Copyright (c) 2018-2024 Cosmin Truta.
 * Copyright (c) 2000-2002, 2004, 2006-2018 Glenn Randers-Pehrson.
 * Copyright (c) 1996-1997 Andreas Dilger.
 * Copyright (c) 1995-1996 Guy Eric Schalnat, Group 42, Inc.

The software is supplied "as is", without warranty of any kind,
express or implied, including, without limitation, the warranties
of merchantability, fitness for a particular purpose, title, and
non-infringement.  In no event shall the Copyright owners, or
anyone distributing the software, be liable for any damages or
other liability, whether in contract, tort or otherwise, arising
from, out of, or in connection with the software, or the use or
other dealings in the software, even if advised of the possibility
of such damage.

Permission is hereby granted to use, copy, modify, and distribute
this software, or portions hereof, for any purpose, without fee,
subject to the following restrictions:

 1. The origin of this software must not be misrepresented; you
    must not claim that you wrote the original software.  If you
    use this software in a product, an acknowledgment in the product
    documentation would be appreciated, but is not required.

 2. Altered source versions must be plainly marked as such, and must
    not be misrepresented as being the original software.

 3. This Copyright notice may not be removed or altered from any
    source or altered source distribution.

==============================================================================
libtiff
==============================================================================

Copyright (c) 1988-1997 Sam Leffler
Copyright (c) 1991-1997 Silicon Graphics, Inc.

Permission to use, copy, modify, distribute, and sell this software
and its documentation for any purpose is hereby granted without fee,
provided that (i) the above copyright notices and this permission
notice appear in all copies of the software and related
documentation, and (ii) the names of Sam Leffler and Silicon Graphics
may not be used in any advertising or publicity relating to the
software without the specific, prior written permission of Sam
Leffler and Silicon Graphics.

THE SOFTWARE IS PROVIDED "AS-IS" AND WITHOUT WARRANTY OF ANY KIND,
EXPRESS, IMPLIED OR OTHERWISE, INCLUDING WITHOUT LIMITATION, ANY
WARRANTY OF MERCHANTABILITY OR FITNESS FOR A PARTICULAR PURPOSE.

IN NO EVENT SHALL SAM LEFFLER OR SILICON GRAPHICS BE LIABLE FOR ANY
SPECIAL, INCIDENTAL, INDIRECT OR CONSEQUENTIAL DAMAGES OF ANY KIND,
OR ANY DAMAGES WHATSOEVER RESULTING FROM LOSS OF USE, DATA OR
PROFITS, WHETHER OR NOT ADVISED OF THE POSSIBILITY OF DAMAGE, AND ON
ANY THEORY OF LIABILITY, ARISING OUT OF OR IN CONNECTION WITH THE USE
OR PERFORMANCE OF THIS SOFTWARE.

==============================================================================
libwebp
==============================================================================

Copyright (c) 2010, Google Inc. All rights reserved.

Redistribution and use in source and binary forms, with or without
modification, are permitted provided that the following conditions are
met:

  * Redistributions of source code must retain the above copyright
    notice, this list of conditions and the following disclaimer.

  * Redistributions in binary form must reproduce the above copyright
    notice, this list of conditions and the following disclaimer in
    the documentation and/or other materials provided with the
    distribution.

  * Neither the name of Google nor the names of its contributors may
    be used to endorse or promote products derived from this software
    without specific prior written permission.

THIS SOFTWARE IS PROVIDED BY THE COPYRIGHT HOLDERS AND CONTRIBUTORS
"AS IS" AND ANY EXPRESS OR IMPLIED WARRANTIES, INCLUDING, BUT NOT
LIMITED TO, THE IMPLIED WARRANTIES OF MERCHANTABILITY AND FITNESS FOR
A PARTICULAR PURPOSE ARE DISCLAIMED. IN NO EVENT SHALL THE COPYRIGHT
HOLDER OR CONTRIBUTORS BE LIABLE FOR ANY DIRECT, INDIRECT, INCIDENTAL,
SPECIAL, EXEMPLARY, OR CONSEQUENTIAL DAMAGES (INCLUDING, BUT NOT
LIMITED TO, PROCUREMENT OF SUBSTITUTE GOODS OR SERVICES; LOSS OF USE,
DATA, OR PROFITS; OR BUSINESS INTERRUPTION) HOWEVER CAUSED AND ON ANY
THEORY OF LIABILITY, WHETHER IN CONTRACT, STRICT LIABILITY, OR TORT
(INCLUDING NEGLIGENCE OR OTHERWISE) ARISING IN ANY WAY OUT OF THE USE
OF THIS SOFTWARE, EVEN IF ADVISED OF THE POSSIBILITY OF SUCH DAMAGE.

==============================================================================
zlib
==============================================================================

Copyright (C) 1995-2013 Jean-loup Gailly and Mark Adler

This software is provided 'as-is', without any express or implied
warranty.  In no event will the authors be held liable for any damages
arising from the use of this software.

Permission is granted to anyone to use this software for any purpose,
including commercial applications, and to alter it and redistribute it
freely, subject to the following restrictions:

1. The origin of this software must not be misrepresented; you must not
   claim that you wrote the original software. If you use this software
   in a product, an acknowledgment in the product documentation would be
   appreciated but is not required.
2. Altered source versions must be plainly marked as such, and must not be
   misrepresented as being the original software.
3. This notice may not be removed or altered from any source distribution.

Jean-loup Gailly        Mark Adler
jloup@gzip.org          madler@alumni.caltech.edu
'''
t = tempfile.mkdtemp(); subprocess.run(['npm', 'install', '--ignore-scripts', '--no-audit', '--no-fund', '--prefix', t] + PK, check=True, stdout=subprocess.DEVNULL)
N = os.path.join(t, 'node_modules'); os.makedirs(OUT, exist_ok=True)
for f in ('tesseract.min.js', 'worker.min.js'): shutil.copy(os.path.join(N, 'tesseract.js', 'dist', f), OUT)
for f in SUM:
    if f.startswith('tesseract-core'): shutil.copy(os.path.join(N, 'tesseract.js-core', f), OUT)
for f, a in LIC.items(): shutil.copy(os.path.join(N, *a), os.path.join(OUT, f))
open(os.path.join(OUT, 'NOTICE-tesseract-core-libraries.txt'), 'w', encoding='utf-8').write(NOTICE)
for c in ('eng', 'guj'):
    gz = open(os.path.join(N, '@tesseract.js-data', c, '4.0.0_best_int', c + '.traineddata.gz'), 'rb').read()
    open(os.path.join(OUT, 'lang-' + c + '.js'), 'w').write('/* Tesseract language data (' + c + ', 4.0.0_best_int), gzip then base64: a plain script, so any static host serves it */\n(self.MJ_LANG = self.MJ_LANG || {}).' + c + ' = "' + base64.b64encode(gz).decode() + '";\n')
shutil.rmtree(t); bad = [f for f, h in SUM.items() if hashlib.sha256(open(os.path.join(OUT, f), 'rb').read()).hexdigest() != h]
print('ocr files in', OUT, '-', 'all seven are right' if not bad else 'WRONG: ' + ', '.join(bad)); sys.exit(1 if bad else 0)
