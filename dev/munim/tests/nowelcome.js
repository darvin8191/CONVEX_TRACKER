// For the app's own browser suites (dev/test/e2e*.js, dev/test/visual/*.js) on a build with મુનિમજી in it: his welcome lies over the page for
// its first seconds and takes the first tap, which those suites do not expect. Every page they open has it switched off, as the owner can
// do himself (મુનિમજીની ગોઠવણ → આવકાર → બંધ); everything else of him is there.
//     NODE_OPTIONS="--require $PWD/dev/munim/tests/nowelcome.js" node dev/test/e2e.js
const Module = require('module'),
  load = Module._load;
const off = () => {
  try {
    if (!localStorage.getItem('mj3')) localStorage.setItem('mj3', JSON.stringify({ set: { wel: 'off' } }));
  } catch (e) {}
};
const seen = new WeakSet();
Module._load = function (name, ...rest) {
  const m = load.call(this, name, ...rest);
  if (!/^(playwright|playwright-core|@playwright\/test)$/.test(name) || !m || !m.chromium || seen.has(m.chromium)) return m;
  seen.add(m.chromium);
  for (const how of ['launch', 'launchPersistentContext', 'connect', 'connectOverCDP']) {
    const was = m.chromium[how];
    if (typeof was !== 'function') continue;
    m.chromium[how] = async function (...a) {
      const b = await was.apply(this, a);
      if (typeof b.newContext !== 'function') {
        await b.addInitScript(off);
        return b;
      }
      const nc = b.newContext.bind(b);
      b.newContext = async (...o) => {
        const c = await nc(...o);
        await c.addInitScript(off);
        return c;
      };
      return b;
    };
  }
  return m;
};
