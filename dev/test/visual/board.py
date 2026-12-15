#!/usr/bin/env python3
"""Contact sheet: python3 board.py <dir> <out.png> <prefix> [cols] [cell width]"""
import sys, os, glob
from PIL import Image, ImageDraw
d, out, prefix = sys.argv[1], sys.argv[2], sys.argv[3]
cols = int(sys.argv[4]) if len(sys.argv) > 4 else 4
cw = int(sys.argv[5]) if len(sys.argv) > 5 else 390
names = sys.argv[6].split(',') if len(sys.argv) > 6 else None
files = sorted(glob.glob(os.path.join(d, prefix + '*.png')))
if names:
    files = [f for f in files if any(n in os.path.basename(f) for n in names)]
ims = []
for f in files:
    im = Image.open(f).convert('RGB')
    h = int(im.height * cw / im.width)
    ims.append((os.path.basename(f)[:-4], im.resize((cw, h), Image.LANCZOS)))
if not ims:
    sys.exit('no images')
pad, lab = 14, 22
rows = (len(ims) + cols - 1) // cols
ch = max(i.height for _, i in ims)
W, H = cols * cw + (cols + 1) * pad, rows * (ch + lab) + (rows + 1) * pad
board = Image.new('RGB', (W, H), (226, 229, 232))
dr = ImageDraw.Draw(board)
for k, (n, im) in enumerate(ims):
    x = pad + (k % cols) * (cw + pad)
    y = pad + (k // cols) * (ch + lab + pad)
    dr.text((x, y), n, fill=(60, 60, 60))
    board.paste(im, (x, y + lab))
board.save(out)
print(out, board.size)
