# t161_corpus.py <build folder> [--write] : the six corpora of lines (2,157 lines with what must come out of each, written by the
# independent audit of 1.6.0) through the reader of the build, against the verdicts kept in corpus/base.json.
#   - a line that was right (ok / ok-asks) in base.json must still be right;
#   - no corpus may have more lines that are wrong AND ready to save (DANGER) than base.json has;
#   - no line may throw.
# --write keeps the verdicts of this build as the new base (after a change was looked at line by line).
import sys, os, json, collections
HERE = os.path.dirname(os.path.abspath(__file__))
sys.dont_write_bytecode = True
os.environ['APP'] = os.path.abspath(sys.argv[1])
sys.path.insert(0, os.path.join(HERE, 'corpus'))
import judge
from playwright.sync_api import sync_playwright

C = [('corpus1.txt', ''), ('corpus2.txt', ''), ('corpus3.txt', 'w2.js'), ('corpus4.txt', ''), ('corpus5.txt', ''), ('corpus6.txt', 'w2.js')]
BASE = os.path.join(HERE, 'corpus', 'base.json')
GOOD = ('ok', 'ok-asks')


def run(name, setup):
    L = list(judge.lines(os.path.join(HERE, 'corpus', name)))
    js = open(os.path.join(HERE, 'corpus', setup), encoding='utf-8').read() if setup else ''
    with sync_playwright() as p:
        b, pg = judge.page(p, js)
        R = []
        for i in range(0, len(L), 40):
            R += pg.evaluate(judge.JS, [x[1] for x in L[i:i + 40]])
        b.close()
    return [(x, judge.judge(r, e)[0]) for (g, x, e), r in zip(L, R)]


now = {name: run(name, setup) for name, setup in C}
if '--write' in sys.argv:
    json.dump({k: [[x, v] for x, v in a] for k, a in now.items()}, open(BASE, 'w', encoding='utf-8'), ensure_ascii=False, indent=0)
    print('base written')
base = json.load(open(BASE, encoding='utf-8'))
ok = 0
bad = []
for name, _ in C:
    was = dict((x, v) for x, v in base.get(name, []))
    cn = collections.Counter(v for _, v in now[name])
    cb = collections.Counter(was.values())
    worse = [(x, was[x], v) for x, v in now[name] if was.get(x) in GOOD and v not in GOOD]
    print('%-12s %4d lines  right %4d (base %4d)  wrong and ready %3d (base %3d)  errors %d' % (name, len(now[name]), cn['ok'] + cn['ok-asks'], cb['ok'] + cb['ok-asks'], cn['DANGER'], cb['DANGER'], cn['ERROR']))
    for x, a, v in worse[:12]:
        print('   WORSE: %s : %s -> %s' % (x, a, v))
    for cond, what in ((not worse, 'no right line became wrong'), (cn['DANGER'] <= cb['DANGER'], 'not more wrong-and-ready lines'), (cn['ERROR'] == 0, 'no line throws'), (len(now[name]) == len(base.get(name, [])), 'same number of lines as the base')):
        if cond:
            ok += 1
        else:
            bad.append(name + ': ' + what)
print('%d checks passed' % ok + (', %d FAILED: %s' % (len(bad), '; '.join(bad)) if bad else ''))
sys.exit(1 if bad else 0)
