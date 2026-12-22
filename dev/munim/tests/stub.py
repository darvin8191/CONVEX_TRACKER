# stub.py : a server that plays the owner's Google Sheet (the app's own sync protocol, as its source describes it) and serves the page beside it.
#   mode 'old'   the script does not know the helper's papers: a record of an unknown type is refused ("invalid")
#   mode 'crash' the same, but an unknown type makes the whole answer fail (the worst case)
#   mode 'mud'   the script keeps them: owner only, and says so with { mud: 1 }
import http.server, json, os, re, threading, time, urllib.parse
KNOWN = {'site', 'lab', 'party', 'payer', 'set', 'gang', 'att', 'exp', 'bill', 'upad', 'settle', 'mapa', 'pay', 'inc', 'lin', 'lrep', 'lout', 'lrec', 'dep', 'depr', 'xfer', 'open', 'cnt', 'pbal'}
MASTERS = {'site', 'lab', 'party', 'payer', 'set', 'gang'}
OWNER_KEY, SUP_KEY = 'sh_owner_0123456789abcdef', 'sh_super_0123456789abcdef'
def chrome(p):
    x = '/usr/bin/google-chrome'; return p.chromium.launch(executable_path=x if os.path.exists(x) else None, args=['--no-sandbox'])
def version(d):
    """APP_VER of the app in this folder (one page, or a page with its scripts beside it)."""
    for r, _, fs in os.walk(d):
        for f in sorted(fs):
            if f.endswith(('.html', '.js')):
                m = re.search(r"const APP_VER = '([^']+)'", open(os.path.join(r, f), encoding='utf-8', errors='replace').read())
                if m: return m.group(1)
    return ''
class Sheet:
    def __init__(s, mode='old', seed=()):
        s.mode, s.rows, s.pos, s.log, s.down, s.fail = mode, [], {}, [], False, 0; s.lock = threading.Lock(); s.page = 900
        s.sup = {'uid': 'uec971de1', 'role': 'member', 'name': 'TEST Suresh', 'av': 1, 'perms': {'exp': 1, 'mat': 1, 'att': 1, 'upad': 1}, 'payer': 'none', 'days': 0, 'sites': []}
        for r in seed: s.put(dict(r))
    def put(s, r):
        if r['id'] in s.pos: s.rows[s.pos[r['id']]] = None
        s.pos[r['id']] = len(s.rows); s.rows.append(r)
    def get(s, i): return s.rows[s.pos[i]] if i in s.pos else None
    def call(s, q):
        who = 'owner' if q.get('k') == OWNER_KEY else 'member' if q.get('k') == SUP_KEY else None
        now = int(time.time() * 1000) + CLOCK[0]
        if not who: return {'ok': False, 'err': 'auth', 'msg': 'key'}
        me = {'uid': 'owner', 'role': 'owner', 'name': 'Darvin', 'av': 1} if who == 'owner' else s.sup
        base = {'ok': True, 'now': now, 'v': '1.5.1' if s.mode == 'mud' else '1.5.0', 'me': me, 'epoch': 'E1'}
        op = q.get('op')
        if op == 'hello': return dict(base, info={'sheet': 'https://docs.google.com/spreadsheets/d/x'} if who == 'owner' else None)
        if op == 'users': return dict(base, users=[{'uid': 'owner', 'role': 'owner', 'name': 'Darvin'}, dict(s.sup)], names={'owner': 'Darvin', s.sup['uid']: s.sup['name']})
        if op == 'hist': return dict(base, hist=[])
        if op != 'sync': return {'ok': False, 'err': 'op', 'msg': 'unknown op ' + str(op)}
        acc, fix, rej = [], [], []
        for r in q.get('recs') or []:
            t = r.get('t')
            if t not in KNOWN and not (s.mode == 'mud' and t == 'mud' and who == 'owner'):
                if s.mode == 'crash': return {'ok': False, 'err': 'server', 'msg': "TypeError: Cannot read properties of undefined (reading 'cols')"}
                rej.append({'id': r['id'], 'why': 'invalid'}); continue
            if len(json.dumps(r, ensure_ascii=False)) > (45000 if t == 'mud' else 8000): rej.append({'id': r['id'], 'why': 'too_big'}); continue
            if t == 'exp' and r.get('n') == 'REFUSE': rej.append({'id': r['id'], 'why': 'invalid'}); continue
            c = s.get(r['id'])
            if c and c['u'] >= r['u']: fix.append(c); acc.append(r['id']); continue
            s.put(dict(r)); acc.append(r['id'])
        full = bool(q.get('full')); off = int(q.get('off') or 0) if full else int((q.get('since') or {}).get('n') or 0)
        if q.get('epoch') and q['epoch'] != 'E1': off = 0
        out = []; i = off
        while i < len(s.rows) and len(out) < s.page:
            r = s.rows[i]; i += 1
            if r is None: continue
            if who == 'member' and (r['t'] == 'mud' or not (r['t'] in MASTERS or (r.get('s') in s.sup['sites'] and (r['t'] == 'att' or str(r['id']).startswith(s.sup['uid'] + '-t'))))): continue
            out.append(r)
        a = dict(base, res={'acc': acc, 'fix': fix, 'rej': rej}, recs=out, more=i < len(s.rows), cp={'n': i})
        if full: a.update(full=True, off=i)
        if who == 'owner':
            a['us'] = [dict(s.sup)]
            if s.mode == 'mud': a['mud'] = 1
        return a
CC = ['no-store']   # how long a browser may keep a file. The service-worker test says 'max-age=600', as GitHub Pages does: with 'no-store' Chrome leaves the worker's install waiting for ever when the page is larger than 512 kB
CLOCK = [0]; STATE = {'dir': '', 'sheet': None}
class H(http.server.SimpleHTTPRequestHandler):
    protocol_version = 'HTTP/1.1'
    def log_message(self, *a): pass
    def translate_path(self, p):
        p = urllib.parse.unquote(p.split('?')[0].split('#')[0]).lstrip('/') or 'index.html'
        return os.path.join(STATE['dir'], p)
    def end_headers(self): self.send_header('Cache-Control', CC[0]); super().end_headers()
    def do_POST(self):
        n = int(self.headers.get('content-length') or 0); q = json.loads(self.rfile.read(n) or b'{}'); sh = STATE['sheet']
        with sh.lock:
            if sh.down: self.close_connection = True; self.connection.close(); return
            a = sh.call(q); sh.log.append((q, {k: v for k, v in a.items() if k != 'recs'}))
        b = json.dumps(a, ensure_ascii=False).encode()
        self.send_response(200); self.send_header('content-type', 'application/json'); self.send_header('content-length', str(len(b))); self.end_headers(); self.wfile.write(b)
class S(http.server.ThreadingHTTPServer):
    daemon_threads = True
    def handle_error(self, *a): pass
def start(dir_, sheet):
    STATE.update(dir=os.path.abspath(dir_), sheet=sheet); h = S(('127.0.0.1', 0), H); threading.Thread(target=h.serve_forever, daemon=True).start()
    return h, 'http://127.0.0.1:%d' % h.server_address[1]
