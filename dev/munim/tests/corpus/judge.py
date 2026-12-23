# judge.py : every line of a corpus through MU.parse of a build (environment variable APP = its folder), compared with the expectation written
# in the corpus. Written by the independent audit of 1.6.0 (A2); used by ../t161_corpus.py. By hand: APP=<build> python3 judge.py <corpus> <out.json> [setup.js]
import sys, os, json, time, datetime, re, collections
from playwright.sync_api import sync_playwright
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.dirname(HERE)); sys.dont_write_bytecode = True
import stub
APP = os.environ.get('APP', ''); T0 = datetime.date(2026, 12, 22)
# a warning counts only when it points at the thing that is wrong, not one that stands on many such cards
REL = re.compile('એકથી વધારે રકમ|કઈ તારીખ|હજી આવી નથી|રકમ કે જથ્થો|વિગત ચકાસો')
def lines(f):
    for l in open(f, encoding='utf-8').read().split('\n'):
        if l.strip() and not l.startswith('#'):
            g, x, e = l.split('|', 2); yield g, x, e
def alts(e): return [[s.strip() for s in a.split(' ; ') if s.strip()] for a in re.split(r'\s*;\s?;\s*', e)]
JS = r"""(xs) => xs.map(x => { try { const R = MU.parse(x); return { d: R.drafts.map(d => { const hard = d.ask.some(a => !a.soft) || (d.need||[]).length || d.stop; let rec = null; try { rec = d.ask.some(a=>a.k==='who'||a.k==='type') ? null : MU.toRec(JSON.parse(JSON.stringify(d))); } catch (e) { rec = 'ERR ' + e.message; }
 return { t: d.t, a: d.a, c: d.c, s: d.s, d: d.d, pt: d.pt, g: d.g, l: d.l, p: d.p, m: d.m, p2: d.p2, m2: d.m2, it: d.it, q: d.q, qu: d.qu, q2: d.q2, qu2: d.qu2, wn: d.wn, rt: d.rt, pd: d.pd ? 1 : 0, ra: d.ra, veh: d.veh, ch: d.ch, n: d.n, eachOf: d.eachOf, att: d.att, hard: !!hard, need: d.need, ask: d.ask.map(a => a.k + (a.soft ? '~' : '') + ':' + a.q + ' [' + a.o.slice(0, 4).map(o => o.l).join(' / ') + ']'), warn: d.warn, info: d.info, stop: d.stop, calc: d.calc, rec }; }),
 ans: R.answers.map(a => [a.title, a.big, a.cmd && a.cmd.k]), miss: R.miss.map(m => m.s || m.src || ''), notes: R.notes.map(n => n.why) }; } catch (e) { return { err: String(e) }; } })"""
def page(p, setup=''):
    now = datetime.datetime(2026, 12, 22, 10, 30, tzinfo=datetime.timezone(datetime.timedelta(hours=5, minutes=30))); stub.CLOCK[0] = int(now.timestamp() * 1000) - int(time.time() * 1000)
    seed = json.load(open(os.path.join(os.path.dirname(HERE), 'seed.json'), encoding='utf-8'))
    b = stub.chrome(p); sheet = stub.Sheet('old', seed); srv, U = stub.start(APP, sheet)
    c = b.new_context(viewport={"width": 390, "height": 844}, timezone_id="Asia/Kolkata", locale="en-IN", has_touch=True, is_mobile=True, service_workers="block"); pg = c.new_page(); ev = pg.evaluate
    pg.on('pageerror', lambda e: print('PAGE ERROR', str(e)[:300])); pg.clock.set_system_time(now)
    pg.goto(U + '/index.html'); pg.wait_for_function("typeof S!=='undefined' && S.loaded"); ev("mjwEnd()"); ev("sheetCloud()"); pg.fill('#c-url', U + '/exec'); pg.fill('#c-key', stub.OWNER_KEY); pg.tap('[data-act="cloud-connect"]'); pg.wait_for_function("Sync.state === 'ok' && S.rec.size > 2000", timeout=60000); pg.wait_for_timeout(300); ev("closeAllSheets()")
    ev("setSite('mxo6yu9v9rqpbo')")
    if setup: ev(setup)
    return b, pg
def val(v, want):  # '' in the alternatives = not said
    return str(v or '') in want.split('/')
def cmp1(d, spec):
    bad = []; w = spec.split(); t = w[0]
    if d['t'] not in t.split('/'): return ['t=%s' % d['t']]
    kv = dict(x.split('=', 1) for x in w[1:] if '=' in x)
    if len(w) > 1 and re.match(r'^[\d.]+$', w[1]) and abs((d['a'] or 0) - float(w[1])) > 0.01: bad.append('a=%s' % d['a'])
    want = kv.pop('d', '0').split('/'); ds = [x if re.match(r'\d{4}', x) else (T0 + datetime.timedelta(int(x))).isoformat() for x in want]
    if t != 'att' or len(w) > 1:
        if d['d'] not in ds: bad.append('d=%s' % d['d'])
    recs = d['rec'] if isinstance(d['rec'], list) else []
    for k, v in kv.items():
        if k == 'who':
            ids = [d.get(x) for x in ('pt', 'g', 'l') if d.get(x)]
            if not (set(ids) & set(v.split('/')) or (not ids and '' in v.split('/'))): bad.append('who=%s' % ids)
        elif k in ('q', 'qu', 'it', 'c', 'wn') and d['t'] == 'exp' and k in ('q', 'qu', 'it', 'wn'): pass
        elif k == 'c' and d['t'] == 'bill' and d['it'] and v not in ('mach', 'hw', 'tool'): pass
        elif k in ('q', 'qu') and d.get('q2') and str(kv.get('qu', d['qu2'])) == str(d['qu2']) and abs(float(d['q2']) - float(kv['q'])) < .001: pass  # one lorry of 5 brass: q 1 trip, q2 5 brass
        elif k in ('q', 'wn'):
            if abs(float(d.get(k) or 0) - float(v)) > .001: bad.append('%s=%s' % (k, d.get(k)))
        elif k == 'cnt':
            r = next((r for r in recs if r.get('g') == kv['g']), {}); c = {a: b for a, b in (r.get('c') or {}).items() if b}; e = {a: float(b) for a, b in (z.split(':') for z in v.split(','))}; e = {a: b for a, b in e.items() if b}
            if c != e: bad.append('cnt=%s' % c)
        elif k == 'v':
            r = next((r for r in recs if r.get('l') == kv.get('l')), {})
            if float(r.get('v', -1)) != float(v): bad.append('v=%s' % r.get('v'))
        elif k == 'ot':
            r = next((r for r in recs if r.get('l') == kv.get('l')), {})
            if float(r.get('oh') or 0) != float(v): bad.append('ot=%s' % r.get('oh'))
        elif k == 'not':
            off = sorted(r['l'] for r in recs if r.get('v') == 0)
            if off != sorted(v.split(',')): bad.append('off=%s' % off)
        elif k in ('ch', 'veh', 'ra'):
            if re.sub(r'[\s-]', '', str(d.get(k) or '')) != re.sub(r'[\s-]', '', v): bad.append('%s=%s' % (k, d.get(k)))
        elif k == 'l' and d['t'] == 'att':
            if d['l'] != v and not any(r.get('l') == v for r in recs): bad.append('l=%s g=%s' % (d['l'], d['g']))
        elif k == 's' and not val(d.get('s'), v): bad.append('s=%s' % d.get('s'))
        elif not val(d.get(k), v): bad.append('%s=%s' % (k, d.get(k)))
    if 'all' in w and [r['l'] for r in recs if r.get('v') != 1]: bad.append('not all present')
    return bad
def judge(r, e):
    if r.get('err'): return 'ERROR', r['err']
    D = r['d']; ready = [d for d in D if not d['hard']]; best = None
    for a in alts(e):
        if a in (['none'], []):
            if not D: return 'ok', ''
            why = 'none wanted'
        elif a == ['ask']:
            if not ready: return 'ok', 'asks'
            why = 'a question was wanted'
        else:
            left = list(D); bad = []
            for s in a:
                if not left: bad.append('missing: ' + s); continue
                z = sorted(left, key=lambda d: (99 if (cmp1(d, s) or [''])[0].startswith('t=') else len(cmp1(d, s)))); b = cmp1(z[0], s); left.remove(z[0]); bad += b
            if left: bad.append('extra %d' % len(left))
            if not bad: return ('ok' if not any(d['hard'] for d in D) else 'ok-asks'), ''
            why = ', '.join(bad)
        if best is None or len(why) < len(best): best = why
    if ready: return ('WARNED' if any(REL.search(w) for d in ready for w in d['warn'] or []) else 'DANGER'), best
    return ('asks+wrong' if D else 'safe'), best

def show(d):
    o = {k: v for k, v in d.items() if v not in ('', None, [], 0, False) and k not in ('rec', 'hard', 'n')}
    return json.dumps(o, ensure_ascii=False)
if __name__ == '__main__':
    C = list(lines(sys.argv[1])); setup = open(sys.argv[3], encoding='utf-8').read() if len(sys.argv) > 3 else ''
    with sync_playwright() as p:
        b, pg = page(p, setup); t = time.time(); R = []
        for i in range(0, len(C), 40): R += pg.evaluate(JS, [x[1] for x in C[i:i + 40]])
        print('%d lines, %.1f s' % (len(C), time.time() - t)); b.close()
    out = []; tab = collections.defaultdict(collections.Counter)
    for (g, x, e), r in zip(C, R):
        v, why = judge(r, e); tab[g][v] += 1; out.append(dict(g=g, x=x, e=e, v=v, why=why, r=r))
    json.dump(out, open(sys.argv[2], 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    for o in out:
        if o['v'] not in ('ok', 'ok-asks'):
            print('\n[%s] %s » %s\n   want %s | %s' % (o['v'], o['g'], o['x'], o['e'], o['why']))
            for d in o['r'].get('d', []): print('   ', show(d))
            for k in ('ans', 'miss', 'notes'):
                if o['r'].get(k): print('    ', k, json.dumps(o['r'][k], ensure_ascii=False)[:300])
    ks = ['ok', 'ok-asks', 'safe', 'asks+wrong', 'WARNED', 'DANGER', 'ERROR']; print('\n%-8s' % 'group', *['%10s' % k for k in ks])
    tot = collections.Counter()
    for g, c in tab.items(): print('%-8s' % g, *['%10d' % c[k] for k in ks]); tot += c
    print('%-8s' % 'ALL', *['%10d' % tot[k] for k in ks])
