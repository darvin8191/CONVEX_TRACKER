(() => { const S0 = 'mxo6yu9v9rqpbo';
 const put = (o) => putLocal(Object.assign({ u: Date.now(), by: 'owner', w: 'owner' }, o), { silent: true });
 put({ id: 'w2site', t: 'site', n: 'TEST Khoraj 220kV', code: 'TKH', col: 1, cl: '', st: 'active' });
 put({ id: 'gA', t: 'gang', n: 'TEST પ્લાસ્ટર — વિજય', wk: 'plas', s: S0, md: 'names', pm: 'member', act: true, bsl: [{ f: '2000-01-01', b: 'att' }] });
 put({ id: 'gK2', t: 'gang', n: 'TEST ભરાઈ — રણછોડ', wk: 'bhar', s: 'w2site', md: 'count', pm: 'gang', act: true, bsl: [{ f: '2000-01-01', b: 'att' }], sk: [{ k: 'maj', l: 'મજૂર', rates: [{ f: '2000-01-01', r: 500 }] }] });
 const lab = (id, n, g, s) => put({ id, t: 'lab', n, k: 'L', s: s || S0, act: true, ph: '', rates: [{ f: '2000-01-01', r: 600 }], g });
 ['Vijay', 'Raju', 'Raja', 'Bharat', 'Soma', 'Mangal', 'Keshu', 'Navin', 'Das', 'Rati', 'Mala', 'Babu', 'Popat', 'Lala', 'Chetan', 'Hari', 'Dhana', 'Magan', 'Jagdish'].forEach((n, i) => lab('x' + n, n, i < 9 ? 'gA' : 'lfGC'));
 lab('xVijayT', 'Vijay Thakor', 'lfGS'); lab('xDineshT', 'Dinesh Thakor', 'lfGC'); lab('xHiraP', 'Hira Prajapati', 'lfGS');
 lab('kRaghu', 'Raghu', '', 'w2site'); lab('kDinesh', 'Dinesh Solanki', '', 'w2site');
 const pt = (id, n, k) => put({ id, t: 'party', n, k: k || 'vendor', ph: '' });
 pt('pRam', 'Shree Ram Steel'); pt('pMata', 'Jay Mataji Hardware'); pt('pVT', 'Vijay Traders'); pt('pUT', 'Umiya Traders'); pt('pAmb', 'Ambica Cement Agency'); pt('pGan', 'Ganesh Electric'); pt('pKh', 'Khodiyar Transport'); pt('pBh', 'Bhagvati Sand Supplier'); pt('pTr', 'Tirupati Pipes');
 setSite(S0); })()
