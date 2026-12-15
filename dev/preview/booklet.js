// Prints the booklet page to a PDF (called by booklet.py):  node preview/booklet.js <booklet.html> <out.pdf>
'use strict';
const path = require('path');
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage();
  await p.goto('file://' + path.resolve(process.argv[2]));
  await p.evaluate(() => document.fonts.ready);
  await p.waitForLoadState('networkidle');
  await p.pdf({ path: path.resolve(process.argv[3]), preferCSSPageSize: true, printBackground: true });
  await b.close();
})();
