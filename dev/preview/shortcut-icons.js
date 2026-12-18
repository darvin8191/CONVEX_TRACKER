// Draws the icons of the app shortcuts (manifest.json "shortcuts": a long press on the home-screen icon) from the app's
// own line icons (src/js/00b-icons.js), in the brand's teal with white lines, 192 x 192 PNG:
//   sc-<name>-192.png           a teal disc on a clear ground, for launchers that show the picture as it is
//   sc-<name>-maskable-192.png  teal to every edge, the drawing inside the middle 80 % circle, for launchers that cut
//                               their own shape (circle, squircle) out of it
// Run: node preview/shortcut-icons.js   (writes into src/static; build.py copies them to dist)
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');

const SRC = path.join(__dirname, '..', 'src');
const IC = {};
// the paths themselves, read out of the app's icon file so the shortcuts and the app draw exactly the same lines
const icons = fs.readFileSync(path.join(SRC, 'js', '00b-icons.js'), 'utf8');
for (const m of icons.matchAll(/^\s+([a-z0-9]+): '([^']+)',?$/gm)) IC[m[1]] = m[2];
const TEAL = '#0E7C7B';
const SHORTCUTS = { exp: 'rupee', hajri: 'hajri', mat: 'truck', check: 'check' };

const svg = (pathD, maskable) => {
  // the drawing is 24 units; "any" puts it 100 px wide on a 176 px disc, "maskable" 88 px wide in the safe circle
  const k = maskable ? 88 / 24 : 100 / 24;
  const o = (192 - 24 * k) / 2;
  const ground = maskable ? `<rect width="192" height="192" fill="${TEAL}"/>` : `<circle cx="96" cy="96" r="88" fill="${TEAL}"/>`;
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" width="192" height="192" viewBox="0 0 192 192">${ground}` +
    `<g transform="translate(${o} ${o}) scale(${k})" fill="none" stroke="#FFFFFF" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="${pathD}"/></g></svg>`
  );
};

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 192, height: 192 }, deviceScaleFactor: 1 });
  for (const [name, ic] of Object.entries(SHORTCUTS)) {
    if (!IC[ic]) throw new Error('no icon ' + ic + ' in 00b-icons.js');
    for (const maskable of [false, true]) {
      await page.setContent(`<html><body style="margin:0;background:transparent">${svg(IC[ic], maskable)}</body></html>`);
      const file = path.join(SRC, 'static', 'sc-' + name + (maskable ? '-maskable' : '') + '-192.png');
      await page.screenshot({ path: file, omitBackground: true, clip: { x: 0, y: 0, width: 192, height: 192 } });
      console.log('wrote', path.relative(path.join(__dirname, '..'), file));
    }
  }
  await browser.close();
})();
