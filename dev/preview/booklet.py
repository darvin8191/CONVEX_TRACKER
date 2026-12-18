#!/usr/bin/env python3
"""The look-before-it-goes-live booklet: before / after and the new screens, two phone pictures a page.

    python3 preview/booklet.py <shots-dir> <out.pdf> [folder of the live version, for its app icon]

<shots-dir> holds new/ (test/visual/shots.js of this build) and before/ (the same script with DIST=<live version> PLAIN=1).
The page list and the captions below are those of v1.3: change them to what the next change needs shown.
"""
import html
import os
import subprocess
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
S = os.path.abspath(sys.argv[1])
PDF = os.path.abspath(sys.argv[2])
OLD = os.path.abspath(sys.argv[3]) if len(sys.argv) > 3 else ''
F = os.path.join(os.path.dirname(HERE), 'dist')


def img(p):
    return 'file://' + os.path.join(S, p)


pages = [
    ('પહેલાં → હવે · ખર્ચ', [('before/p-06-kharch.png', 'પહેલાં (v1.2.2)'), ('new/p-06-kharch.png', 'હવે: ઉપર logo, તારીખ-વાર, ચાલુ ઘડિયાળ; પટ્ટીમાં site · sync + છેલ્લું sync · A4 · Settings; "+" નીચે વચ્ચે')]),
    ('પહેલાં → હવે · હાજરી', [('before/p-01-hajri-day.png', 'પહેલાં'), ('new/p-01-hajri-day.png', 'હવે: આંકડા એક કોઠામાં, tabs નીચે લીટી વાળા')]),
    ('હાજરી', [('new/p-02-gang-names.png', 'ગેંગનું પાનું'), ('new/p-05-grid.png', 'મહિનાનું grid')]),
    ('હાજરી ભરવી', [('new/p-04-loose.png', 'A / ½ / P / 1½ / 2, OT, ઉપાડ'), ('new/p-03-gang-count.png', 'ગણતરી વાળી ગેંગ')]),
    ('પાર્ટી', [('new/p-08-party.png', 'પાર્ટી યાદી'), ('new/p-09-ledger-vendor.png', 'પાર્ટીનું ખાતું')]),
    ('રિપોર્ટ', [('new/p-11-report.png', 'સારાંશ'), ('new/p-12-report-cash.png', 'પૈસા / રોજમેળ')]),
    ('નવી entry', [('new/p-17-picker.png', '"+" — બધી entry એક જગ્યાએથી (નવા ચિહ્નો)'), ('new/p-18-form-exp.png', 'Form ખુલે ત્યારે પણ logo, તારીખ અને ઘડિયાળ દેખાય')]),
    ('Sync — છેલ્લે ક્યારે થયું', [('new/p-25-cloud.png', 'Sync પર tap: આખી તારીખ અને સમય (seconds સાથે)'), ('new/p-28-pending.png', 'Entry મોકલવાની બાકી હોય ત્યારે: કેટલી બાકી + છેલ્લું sync')]),
    ('A4 — જુઓ / Print / PDF', [('new/p-26-a4-view.png', 'A4 દબાવો: પાનું દેખાય; નીચે Print / PDF સાચવો અને PDF મોકલો'), ('new/p-27-a4-grid.png', 'માસિક હાજરી પત્રક આડું A4; ઉપર બીજાં પાનાં ની પસંદગી')]),
    ('હિસાબની sheet અને Settings', [('new/p-24-labourer.png', 'મજૂર ખાતું — ઉપર A4'), ('new/p-22-settings.png', 'Settings (☀ Outdoor mode હવે અહીં)')]),
    ('Supervisor નો phone · તડકા માટે', [('new/p-33-member-kharch.png', 'Supervisor: એના tabs, "મારો હિસાબ"'), ('new/p-31-outdoor.png', '☀ Outdoor mode: ઘાટા અક્ષર, જાડી લીટી')]),
]
wide = [
    ('Laptop · ખર્ચ', 'new/l-06-kharch.png', 'ડાબે "+ નવી entry" અને tabs; વચ્ચે એ જ કોલમ'),
    ('Laptop · A4', 'new/l-26-a4-view.png', 'Laptop પર A4 પાનું પૂરા માપે'),
]
css = """
@font-face{font-family:Inter;font-weight:400;src:url(file://%(F)s/inter-400.woff2)}
@font-face{font-family:Inter;font-weight:600;src:url(file://%(F)s/inter-600.woff2)}
@font-face{font-family:'Noto Sans Gujarati';font-weight:400 700;src:url(file://%(F)s/notosansgujarati.woff2)}
@page{size:200mm 236mm;margin:0}
@page wide{size:290mm 190mm;margin:0}
*{box-sizing:border-box}
body{margin:0;font:11pt/1.45 Inter,'Noto Sans Gujarati',sans-serif;color:#0F1115}
.pg{width:200mm;height:235.5mm;padding:9mm 8mm 6mm;break-after:page;display:flex;flex-direction:column;gap:5mm;overflow:hidden}
.pg h1{margin:0;font-size:15pt;font-weight:600;line-height:1.25}
.pg h1 small{font-size:9.5pt;font-weight:400;color:#5A5D64;margin-left:3mm}
.two{display:flex;gap:6mm;flex:1;min-height:0}
.two figure{margin:0;flex:1;min-width:0;display:flex;flex-direction:column;gap:2.5mm}
.two img{width:100%%;border:.4pt solid #BCC4C6;border-radius:2mm;display:block}
figcaption{font-size:9.5pt;line-height:1.4;color:#3A3D44}
.w{page:wide;width:290mm;height:189.5mm;padding:8mm;break-after:page;display:flex;flex-direction:column;gap:4mm;overflow:hidden}
.w h1{margin:0;font-size:15pt;font-weight:600}
.w img{width:100%%;border:.4pt solid #BCC4C6;border-radius:2mm}
.cover{justify-content:center;gap:7mm;padding:16mm 14mm}
.cover .t{font-size:22pt;font-weight:600;line-height:1.2}
.cover .s{font-size:12pt;color:#3A3D44}
.cover ul{margin:0;padding-left:5mm;font-size:11.5pt;line-height:1.7}
.cover .n{font-size:10pt;color:#5A5D64;border-top:.5pt solid #BCC4C6;padding-top:4mm}
.bar{width:26mm;height:1.6mm;background:#0E7C7B}
.ic{display:flex;gap:10mm}
.ic figure{margin:0;display:flex;flex-direction:column;gap:2mm}
.ic img{width:19mm;height:19mm;border-radius:4.2mm;display:block}
.ic img.nw{border:.4pt solid #BCC4C6}
""" % {'F': F}
h = ['<!doctype html><html lang="gu"><head><meta charset="utf-8"><style>' + css + '</style></head><body>']
h.append('<section class="pg cover"><div class="bar"></div><div class="t">CONVEX_TRACKER 1.3<br>નવો look — જોવા માટે</div><div class="s">હજી live નથી. તમે "હા" કહો પછી જ તમારા phone માં આવશે.</div><ul>'
         '<li>ઉપર હંમેશા: <b>Convex Build logo</b>, English વાર + આખી તારીખ, <b>seconds સાથેની ચાલુ ઘડિયાળ</b></li>'
         '<li><b>છેલ્લું sync ક્યારે થયું</b> — sync ની સ્થિતિ સાથે જ</li>'
         '<li><b>A4</b> — દરેક screen નું પાનું: જુઓ, print, PDF</li>'
         '<li>આખો દેખાવ logo ના રંગ પ્રમાણે: સફેદ, કાળો, teal; Inter અક્ષર</li>'
         '<li>ગણતરી એની એ જ — એક પણ આંકડો બદલાયો નથી (તપાસીને)</li></ul>'
         + ('<div class="ic"><figure><img src="file://' + OLD + '/icon-512.png"><figcaption>App icon — પહેલાં</figcaption></figure>'
            '<figure><img class="nw" src="file://' + F + '/cb-app-icon-512.png"><figcaption>હવે: brand kit નો X</figcaption></figure></div>' if OLD else '') +
         '<div class="n">આ ચિત્રો TEST site ના છે. A4 ના નમૂના અલગ PDF માં.</div></section>')
for title, shots in pages:
    h.append('<section class="pg"><h1>' + html.escape(title) + '</h1><div class="two">' + ''.join('<figure><img src="%s"><figcaption>%s</figcaption></figure>' % (img(p), html.escape(c)) for p, c in shots) + '</div></section>')
for title, p, c in wide:
    h.append('<section class="w"><h1>' + html.escape(title) + ' <small style="font-size:10pt;font-weight:400;color:#5A5D64">' + html.escape(c) + '</small></h1><img src="' + img(p) + '"></section>')
h.append('</body></html>')
out = os.path.join(HERE, 'out')
os.makedirs(out, exist_ok=True)
page = os.path.join(out, 'booklet.html')
open(page, 'w', encoding='utf-8').write('\n'.join(h))
subprocess.check_call(['node', os.path.join(HERE, 'booklet.js'), page, PDF])
print('pages', 1 + len(pages) + len(wide), '->', PDF)
