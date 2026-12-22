# clash.py <app.js|html> <munim.js> : is any top-level name of the helper also a name of the app? (a function of the same name would silently take the app's place)
import re, sys
def names(t):
    out = {}
    for m in re.finditer(r'^(?:async\s+)?function\s*\*?\s*([A-Za-z_$][\w$]*)|^class\s+([A-Za-z_$][\w$]*)|^(?:const|let|var)\s+', t, re.M):
        n = m.group(1) or m.group(2)
        if n: out.setdefault(n, []).append(t.count('\n', 0, m.start()) + 1); continue
        # a list of names: const a = …, b = …  (only commas outside brackets and strings count)
        i, d, q, start, want = m.end(), 0, '', m.end(), True
        while i < len(t):
            c = t[i]
            if q:
                if c == '\\': i += 2; continue
                if c == q: q = ''
            elif want:
                k = re.match(r'\s*(?:/\*.*?\*/\s*|//[^\n]*\n\s*)*([A-Za-z_$][\w$]*)', t[i:], re.S)
                if k: out.setdefault(k.group(1), []).append(t.count('\n', 0, i) + 1); i += k.end(); want = False; continue
                if t[i] in '{[':       # const { a, b } = …
                    e = t.index('}' if t[i] == '{' else ']', i)
                    for x in re.findall(r'([A-Za-z_$][\w$]*)\s*(?:[,=}\]]|$)', t[i + 1:e + 1]): out.setdefault(x, []).append(t.count('\n', 0, i) + 1)
                    i = e + 1; want = False; continue
                want = False; continue
            elif c in '\'"`': q = c
            elif c == '/' and t[i + 1:i + 2] == '/': i = t.find('\n', i); continue
            elif c == '/' and t[i + 1:i + 2] == '*': i = t.find('*/', i) + 2; continue
            elif c in '([{': d += 1
            elif c in ')]}': d -= 1
            elif c == ',' and d == 0: want = True
            elif c == ';' and d <= 0: break
            elif c == '\n' and d <= 0 and re.match(r'\n(?:async\s+)?(?:function|const|let|var|class|/\*|//)', t[i:]): break
            i += 1
    return out
if __name__ == '__main__':
    app, mine = (open(x, encoding='utf-8').read() for x in sys.argv[1:3])
    a, b = names(app), names(mine)
    both = sorted(set(a) & set(b)); twice = sorted(n for n, l in b.items() if len(l) > 1)
    print('app names', len(a), '| helper names', len(b), '| in both:', both, '| twice in the helper:', twice)
    sys.exit(1 if both else 0)
