#!/usr/bin/env python3
"""Measures the finished A4 PDFs (made by test/visual/a4.js) against the lines they are meant to stand on, in mm.

    python3 a4-measure.py <folder with the PDFs> <path to the brand kit's measure_ink.py>

Per page: the logo's top and stem line, CONVEX's and BUILD's baselines, the title and the line under it on those
baselines, the table frames on the left and right margins, the header lines' last ink on the right margin, the foot
line (first ink, last ink, baseline). Allowed: 0.05 mm, the brand kit's own tolerance for A4.
"""
import re
import subprocess
import sys

OUT, TOOL = sys.argv[1], sys.argv[2]
PAGES = [('ledger-vendor', 1, 0), ('ledger-vendor', 2, 0), ('kharch-month', 1, 0), ('hajri-day', 1, 0), ('grid', 1, 1), ('grid', 2, 1),
         ('gang', 1, 0), ('pool', 1, 0), ('report-cash', 1, 0), ('parties', 1, 0)]


def blocks(pdf, page):
    # 1200 dots an inch, the kit's own setting: at 600 the thin grey letters of the foot line read up to 0.04 mm short
    out = subprocess.run([sys.executable, TOOL, pdf, '--page', str(page), '--dpi', '1200'], capture_output=True, text=True).stdout
    rows = []
    for line in out.splitlines()[1:]:
        m = re.match(r'\s*(\d+)\s+x\s+([\d.]+) \.\.\s+([\d.]+)\s+y\s+([\d.]+) \.\.\s+([\d.]+)\s+cap\s+([\d.]+)\s+base\s+([\d.]+)\s+(\S+)\s+n=(\d+)', line)
        if m:
            rows.append(dict(x0=float(m[2]), x1=float(m[3]), y0=float(m[4]), y1=float(m[5]), base=float(m[7]), col=m[8], n=int(m[9])))
    return rows


worst, count = 0.0, 0
for name, page, land in PAGES:
    W, H = (297, 210) if land else (210, 297)
    rows = blocks('%s/%s.pdf' % (OUT, name), page)
    logo = rows[0]
    stem = [r for r in rows if r['n'] == 1 and r['x0'] < 20 and r['y1'] < 30][0]  # BUILD's B
    frames = [r for r in rows if r['n'] == 1 and r['x1'] - r['x0'] > 150]
    foot = [r for r in rows if r['col'].startswith('grey5') and r['y0'] > H - 20]
    hdr = sorted([r for r in rows[1:9] if r['x1'] > W - 14 and r['x1'] - r['x0'] < 150 and r['y1'] < 30], key=lambda r: r['base'])
    k = (48 if page == 1 else 128 / 3.7795276) / 838.7  # mm per logo unit: 48 mm wide on the first sheet, 128 px after
    b1, b2 = 12 + 120.37 * k, 12 + 206.37 * k
    d = {
        'logo top': logo['y0'] - 12, 'stem line': stem['x0'] - 12, 'CONVEX base': logo['base'] - b1, 'BUILD base': stem['y1'] - b2,
        'frames left': max((f['x0'] - 12 for f in frames), key=abs), 'frames right': max((f['x1'] - (W - 12) for f in frames), key=abs),
        'header ends': max((r['x1'] - (W - 12) for r in hdr), key=abs),
        'foot first ink': min(f['x0'] for f in foot) - 12, 'foot last ink': max(f['x1'] for f in foot) - (W - 12),
        'foot base': max((f['base'] - (H - 12) for f in foot), key=abs),
    }
    if hdr:
        d['title base'] = hdr[0]['base'] - b1
    if len(hdr) > 1:
        d['sub base'] = hdr[-1]['base'] - b2
    worst = max(worst, max(abs(v) for v in d.values()))
    count += len(d)
    print('%-14s p%d  ' % (name, page) + '  '.join('%s %+.2f' % kv for kv in d.items()))
print('%d measures on %d pages; worst %.2f mm from its line (allowed 0.05)' % (count, len(PAGES), worst))
sys.exit(0 if worst <= 0.0501 else 1)
