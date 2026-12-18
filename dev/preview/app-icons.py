"""The app's home-screen icons from the brand kit's App Icon (5_App_Icon/ConvexBuild_App_Icon_1080.png, kit of 18 Dec 2026):
a white seal-like superellipse with the X and the teal line, corners clear.

  cb-app-icon-192.png, cb-app-icon-512.png   the kit's picture as it is ("any"): browser tab, laptop app, and any launcher
                                             that shows a picture as given
  cb-app-icon-apple-180.png                  the kit's picture on white, for iPhones (they cut their own corners)
  cb-app-icon-maskable-512.png               white to every edge, the kit's picture at 79 % in the middle ("maskable"):
                                             Android launchers cut their own shape out of it, so the line's ends sit
                                             inside the safe circle (40 % of the side from the centre) and nothing is cut

The file names are new on purpose: Chrome only replaces an installed app's icon when the manifest names other files.
Run: python3 preview/app-icons.py <the kit's App_Icon_1080.png>   (writes into src/static; build.py copies them)
"""
import sys
from pathlib import Path

from PIL import Image

SRC = Path(__file__).resolve().parent.parent / 'src' / 'static'
SAFE = 0.79  # the kit's line ends lie 0.506 of the side from the centre: 0.79 brings them to 0.40, the safe circle


def main(kit_png):
    kit = Image.open(kit_png).convert('RGBA')
    if kit.size != (1080, 1080):
        raise SystemExit('expected the kit icon at 1080 x 1080, got %s' % (kit.size,))
    for size in (192, 512):
        kit.resize((size, size), Image.LANCZOS).save(SRC / ('cb-app-icon-%d.png' % size))
    side = 512
    inner = round(side * SAFE)
    ground = Image.new('RGBA', (side, side), (255, 255, 255, 255))
    off = (side - inner) // 2
    ground.alpha_composite(kit.resize((inner, inner), Image.LANCZOS), (off, off))
    ground.convert('RGB').save(SRC / 'cb-app-icon-maskable-512.png')
    apple = Image.new('RGBA', (180, 180), (255, 255, 255, 255))  # iOS cuts its own rounded corners and paints clear ones black
    apple.alpha_composite(kit.resize((180, 180), Image.LANCZOS))
    apple.convert('RGB').save(SRC / 'cb-app-icon-apple-180.png')
    for name in ('cb-app-icon-192.png', 'cb-app-icon-512.png', 'cb-app-icon-maskable-512.png', 'cb-app-icon-apple-180.png'):
        print('wrote src/static/' + name)


if __name__ == '__main__':
    if len(sys.argv) != 2:
        raise SystemExit(__doc__)
    main(sys.argv[1])
