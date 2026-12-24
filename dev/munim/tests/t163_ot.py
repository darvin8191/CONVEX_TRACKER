# t163_ot.py <build folder> [screenshot folder] : overtime told to him, typed or spoken: the hours, whose, and how they count (single, one and
# a half, double ...); a rule for the days to come; questions about it. The clock: 22 Dec 2026. The way itself: src/js/08c-ot.js.
import sys, os, json, time, datetime
from playwright.sync_api import sync_playwright
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
sys.dont_write_bytecode = True
import stub

DIST = os.path.abspath(sys.argv[1])
SHOTS = sys.argv[2] if len(sys.argv) > 2 else None
IST = datetime.timezone(datetime.timedelta(hours=5, minutes=30))
SEED = json.load(open(os.path.join(HERE, 'seed.json'), encoding='utf-8'))
S0 = 'mxo6yu9v9rqpbo'
OK = [0]
BAD = []


def chk(name, cond, got=''):
    if cond:
        OK[0] += 1
    else:
        BAD.append(name)
        print('FAIL', name, '|', json.dumps(got, ensure_ascii=False)[:420])


READ = r"""(x) => { const R = MU.parse(x); return { d: R.drafts.map(d => ({ t: d.t, a: d.a, d: d.d, who: d.g || d.l || '', stop: d.stop || '', info: d.info, open: d.open,
  ready: !d.stop && !d.ask.some(a => !a.soft) && !(d.need || []).length, ask: d.ask.filter(a => !a.soft).map(a => a.q), need: d.need,
  rec: d.t === 'att' && (d.g || d.l) ? MU.toRec(JSON.parse(JSON.stringify(d))).map(r => [r.l || r.g, r.c ? Object.fromEntries(Object.entries(r.c).filter(x => x[1])) : r.v, r.oh || 0, r.om || null]) : [] })),
  ans: R.answers.map(a => [a.title, a.big, (a.rows || []).map(r => r[0] + ': ' + r[1]), a.note || '', a.go || null]), miss: R.miss.map(m => m.s || m) }; }"""


def om(h, x=None, f=None):
    o = f * 8 if f else h * x
    o = int(o) if o == int(o) else o
    return [o, {'h': h, 'f': f, 'o': o} if f else {'h': h, 'x': x, 'o': o}]


H = 'lfW3'  # TEST Hira
one = lambda v, h, x=None, f=None: [[H, v] + (om(h, x, f) if (f or (x and x != 1)) else [h, None])]
# the line -> what must be written
SAY = [
    # hours alone: single, as it always was
    ('હીરાનો 4 કલાક ઓવરટાઇમ', one(1, 4)), ('હીરા 4 કલાક OT', one(1, 4)), ('હીરાનો દોઢ કલાક ઓવરટાઇમ', one(1, 1.5)), ('હીરા 4 kalak ot single', one(1, 4)), ('હીરાનો 4 કલાક સિંગલ OT', one(1, 4)),
    # the way, before the overtime, after it, after a comma, with "ગણવો", "રેટ", "ભાવ", "પગાર"
    ('હીરા 4 કલાક ડબલ ઓવરટાઇમ', one(1, 4, 2)), ('હીરાનો 4 કલાક ઓવરટાઇમ ડબલ', one(1, 4, 2)), ('હીરાનો 4 કલાક ઓવરટાઇમ ડબલ ગણવો', one(1, 4, 2)), ('હીરા 4 કલાક OT કર્યો, એને ડબલ ગણવો', one(1, 4, 2)),
    ('હીરાનો 4 કલાકનો OT ડબલ રેટથી', one(1, 4, 2)), ('હીરા 4 કલાક ઓવરટાઇમ ડબલ ભાવે', one(1, 4, 2)), ('હીરા 4 કલાક OT બમણો ગણવો', one(1, 4, 2)), ('હીરા હાજર 3 કલાક ઓવરટાઇમ ડબલ', one(1, 3, 2)),
    ('હીરા હાજર. ઓવરટાઇમ 4 કલાક ડબલ', one(1, 4, 2)), ('હીરા 1.5 કલાક O.T. ડબલ', one(1, 1.5, 2)), ('હીરાએ 3 કલાક ઓ ટી કર્યો ડબલ ગણવાનો', one(1, 3, 2)),
    ('હીરાનો 4 કલાક ઓવરટાઇમ દોઢો ગણવો', one(1, 4, 1.5)), ('હીરાનો 4 કલાક OT અઢી ગણો', one(1, 4, 2.5)), ('હીરાને 2 કલાક OT ત્રણ ગણો', one(1, 2, 3)),
    ('હીરાનો 4 કલાક OT આખી હાજરી ગણવી', one(1, 4, f=1)), ('હીરા 6 કલાક OT અડધી હાજરી ગણવી', one(1, 6, f=0.5)),
    # in English and Hindi letters
    ('hira 3 kalak double ot', one(1, 3, 2)), ('hira 3 hours ot double', one(1, 3, 2)), ('hira 4 hours double overtime', one(1, 4, 2)), ('double ot 4 hours hira', one(1, 4, 2)), ('hira no 4 kalak ot double ganvo', one(1, 4, 2)),
    ('हीरा 4 घंटे ओवरटाइम डबल', one(1, 4, 2)), ('हीरा का डबल ओवरटाइम 3 घंटे', one(1, 3, 2)), ('हीरा 4 घंटे ओटी सिंगल', one(1, 4)),
    # a word that speaks of the day, not of the overtime
    ('હીરા ડબલ હાજરી અને 2 કલાક OT', one(2, 2)), ('હીરા દોઢ હાજરી અને 2 કલાક OT', one(1.5, 2)), ('હીરા દોઢ હાજરી, 2 કલાક ઓવરટાઇમ ડબલ', one(1.5, 2, 2)), ('હીરા અડધો દિવસ અને 2 કલાક OT', one(0.5, 2)), ('હીરા ડબલ હાજરી', one(2, 0)),
    ('હીરા 2 કલાક OT અને જીવણ ડબલ હાજરી', one(1, 2) + [['lfW2', 2, 0, None]]), ('હીરા અને જીવણ 3 કલાક OT ડબલ', one(1, 3, 2) + [['lfW2', 1] + om(3, 2)]),
    # a gang by names, a gang by heads
    ('મનુભાઈની ગેંગનો 3 કલાક ડબલ ઓટી', [['lfS%d' % i, 1] + om(3, 2) for i in range(1, 7)]), ('ગોવિંદની ગેંગ બધાને 2 કલાક OT ડબલ', [['lfW%d' % i, 1] + om(2, 2) for i in range(1, 6)]),
    ('ભીખાભાઈની ગેંગ 5 કલાક ઓવરટાઇમ, ડબલ ગણજો', [['lfGB', {'kar': 3, 'maj': 14}, {'kar': 30, 'maj': 140}, {'kar': om(15, 2)[1], 'maj': om(70, 2)[1]}]]),
    # the heads that are said are the heads of the day (1.6.1 wrote those of the last day), unless only some of them did overtime
    ('ભીખાભાઈની ગેંગ 10 મજૂર 3 કારીગર, 2 કલાક OT દોઢો', [['lfGB', {'kar': 3, 'maj': 10}, {'kar': 9, 'maj': 30}, {'kar': om(6, 1.5)[1], 'maj': om(20, 1.5)[1]}]]),
    ('ભીખાભાઈની ગેંગ 10 મજૂર 3 કારીગર 2 કલાક OT', [['lfGB', {'kar': 3, 'maj': 10}, {'kar': 6, 'maj': 20}, None]]),
    ('ભરાઈમાં 4 મજૂરને 2 કલાક ઓવરટાઇમ ડબલ', [['lfGB', {'kar': 3, 'maj': 14}, {'maj': 16}, {'maj': om(8, 2)[1]}]]),
    ('19 તારીખે ભીખાભાઈની ગેંગ 10 મજૂર 2 કલાક OT', [['lfGB', {'kar': 3, 'maj': 14}, {'maj': 20}, None]]),
]
# a question -> title, figure
ASK = [
    ('આ મહિને OT કેટલો થયો', 'ઓવરટાઇમ, Dec 2026', 'ALL'), ('કોનો કેટલો ઓવરટાઇમ થયો', 'ઓવરટાઇમ, આ મહિને', 'ALL'), ('overtime ketlo thayo', 'ઓવરટાઇમ, આ મહિને', 'ALL'), ('इस महीने ओवरटाइम कितना हुआ', 'ઓવરટાઇમ, Dec 2026', 'ALL'),
    ('હીરાનો OT કેટલો', 'TEST Hira (કડિયો): ઓવરટાઇમ, આ મહિને', H), ('ભીખાભાઈની ગેંગનો આ મહિનાનો OT', 'TEST ભરાઈ — ભીખાભાઈ: ઓવરટાઇમ, Dec 2026', 'lfGB'), ('ડબલ OT કેટલો થયો', 'ડબલ ઓવરટાઇમ, આ મહિને', 'NONE'),
    ('આ મહિને OT ની મજૂરી કેટલી થઈ', 'ઓવરટાઇમ ની મજૂરી, Dec 2026', 'RS'), ('OT ના કેટલા પૈસા આપ્યા', 'ઓવરટાઇમ ની મજૂરી, આ મહિને', 'RS'),
    ('OT કેવી રીતે ગણાય છે', 'OT ગણવાની રીત', 'સિંગલ'), ('OT કેમ ગણાય છે', 'OT ગણવાની રીત', 'સિંગલ'), ('OT સિંગલ ગણાય છે કે ડબલ?', 'OT ગણવાની રીત', 'સિંગલ'), ('ઓવરટાઇમનો નિયમ શું છે', 'OT ગણવાની રીત', 'સિંગલ'),
    ('કાળુની ગેંગનો OT કેવી રીતે ગણાય છે', 'OT ગણવાની રીત: TEST ખોદકામ — કાળુ', 'સિંગલ'),
]


def main(p):
    now = datetime.datetime(2026, 12, 22, 10, 30, tzinfo=IST)
    stub.CLOCK[0] = int(now.timestamp() * 1000) - int(time.time() * 1000)
    b = stub.chrome(p)
    srv, U = stub.start(DIST, stub.Sheet('mud', SEED))
    c = b.new_context(viewport={'width': 390, 'height': 844}, timezone_id='Asia/Kolkata', locale='en-IN', has_touch=True, is_mobile=True, service_workers='block')
    pg = c.new_page()
    ev = pg.evaluate
    errs = []
    pg.on('pageerror', lambda e: errs.append(str(e)[:300]))
    pg.on('console', lambda m: errs.append(m.text[:300]) if m.type == 'error' and 'munim' in m.text else None)
    pg.add_init_script("localStorage.setItem('mj3', JSON.stringify({set:{wel:'off'}}))")
    pg.clock.set_system_time(now)
    pg.goto(U + '/index.html')
    pg.wait_for_function("typeof S!=='undefined' && S.loaded")
    ev("typeof mjwEnd==='function'&&mjwEnd()")
    ev("sheetCloud()")
    pg.fill('#c-url', U + '/exec')
    pg.fill('#c-key', stub.OWNER_KEY)
    pg.tap('[data-act="cloud-connect"]')
    pg.wait_for_function("Sync.state==='ok' && S.rec.size>2000", timeout=60000)
    pg.wait_for_timeout(300)
    ev("closeAllSheets()")
    ev("(x)=>setSite(x)", S0)
    was = ev("JSON.stringify([...S.rec.values()])")
    away = set(ev("()=>[...S.rec.values()].filter(r=>r.t==='lab'&&(r.x||r.act===false)).map(r=>r.id)"))
    for line, want in SAY:
        r = ev(READ, line)
        got = [x for d in r['d'] for x in d['rec']]
        w = sorted([x for x in want if x[0] not in away], key=str)
        key = lambda l: json.dumps(sorted([[x[0], x[1], x[2] or 0, x[3] if len(x) > 3 else None] for x in l], key=str), sort_keys=True)
        chk('“' + line + '”', all(d['ready'] and d['t'] == 'att' for d in r['d']) and r['d'] and not r['miss'] and key(got) == key(w), r)
    # money for overtime is wages, not hours
    for line, a in (('હીરાને ડબલ OT ના 500 આપ્યા', 500), ('ઓવરટાઇમના 1200 ચૂકવ્યા હીરાને', 1200)):
        r = ev(READ, line)
        chk('“' + line + '”: ઉપાડ', len(r['d']) == 1 and r['d'][0]['t'] == 'upad' and r['d'][0]['a'] == a and r['d'][0]['who'] == H, r)
    # hours nobody was named for: asked
    r = ev(READ, 'OT 4 કલાક ડબલ')
    chk('whose overtime is asked', len(r['d']) == 1 and r['d'][0]['ask'] == ['કોનો ઓવરટાઇમ?'], r)
    # no hours: a rule for the days to come, never an entry
    for line, scope in (('કાળુની ગેંગનો OT ડબલ ગણવો', 'lfGK'), ('હવેથી બધાનો OT ડબલ ગણવો', ''), ('OT ડબલ', ''), ('ઓવરટાઇમ ડબલ કરી દો', ''), ('હીરાનો OT ડબલ ગણવો', 'lfGC')):
        r = ev(READ, line)
        d = r['d'][0] if len(r['d']) == 1 else {}
        chk('“' + line + '”: a rule, by its own form', d.get('stop') and not d['ready'] and (d.get('open') or {}).get('ot') == scope and (d['open'].get('way') or {}).get('x') == 2, r)
    # …but where that day holds overtime already, the same hours are counted that way
    r = ev(READ, '10 તારીખે TEST Govind નો OT ડબલ ગણવો')
    g = [x for d in r['d'] for x in d['rec'] if x[0] == 'lfW1']
    chk('the hours of that day, counted anew', (not g and r['d'] and r['d'][0]['ask']) or (g and g[0][2:] == om(3, 2)), r)
    # questions, against the book itself
    q = ev("""()=>{const T=(f)=>{let h=0,j=0,e=0;for(const r of S.rec.values()){if(r.x||r.t!=='att'||!r.d.startsWith('2026-12')||r.s!==UI.site||!f(r))continue;const L=S.rec.get(r.l),G=S.rec.get(r.g||(L||{}).g);
        const mapa=G&&(()=>{let b='',z='';for(const x of G.bsl||[])if(x.f<=r.d&&x.f>=z){z=x.f;b=x.b}return b==='mapa'})();const rt=(l)=>{let v=0,z='';for(const x of l||[])if(x.f<=r.d&&x.f>=z){z=x.f;v=x.r}return v};
        if(r.c){for(const k in r.oh||{}){h+=r.oh[k];j+=r.oh[k]/8;if(!mapa)e+=r.oh[k]/8*rt((G.sk.find(x=>x.k===k)||{}).rates)}}else if(r.oh){h+=r.oh;j+=r.oh/8;if(!mapa)e+=r.oh/8*rt(L.rates)}}return[h,Math.round(j*100)/100,Math.round(e*100)/100]};
      const G=(r)=>r.g||(S.rec.get(r.l)||{}).g;return{ALL:T(()=>1),lfW3:T(r=>r.l==='lfW3'),lfGB:T(r=>G(r)==='lfGB')}}""")
    f = lambda v: str(int(v)) if v == int(v) else repr(v)
    for line, title, what in ASK:
        r = ev(READ, line)
        a = r['ans'][0] if len(r['ans']) == 1 and not r['d'] else ['', '', [], '', None]
        if what in q and q[what][0]:
            j = {0.5: '½', 1.5: '1½', 2.5: '2½'}.get(q[what][1], f(q[what][1]))
            big = '%s ક. = %s હાજરી' % (f(q[what][0]), j)
        elif what in q or what == 'NONE':
            big = 'નોંધાયો નથી'
        elif what == 'RS':
            big = ev("(x)=>money(x)", q['ALL'][2])
        else:
            big = what
        chk('“' + line + '”', a[0] == title and a[1] == big, [r, big])
    chk('nothing was written by reading', ev("JSON.stringify([...S.rec.values()])") == was)
    # the card: the way is told, and changed by a tap; Save writes it
    ev("sheetMunim('')")
    pg.fill('#mu-t', 'હીરાનો 4 કલાક ઓવરટાઇમ')
    pg.wait_for_timeout(700)
    ev("()=>[...topSheet().querySelectorAll('button')].find(b=>/એક એક/.test(b.innerText)).click()")
    pg.wait_for_timeout(300)
    chips = lambda: ev("()=>[...topSheet().querySelectorAll('.mu-otw .chip')].map(x=>x.innerText.trim()+(x.classList.contains('on')?'*':''))")
    chk('the card: three ways, single lit', chips() == ['સિંગલ ×1*', 'દોઢી ×1½', 'ડબલ ×2'], chips())
    pg.tap('[data-mu="otw"][data-v="2"]')
    pg.wait_for_timeout(300)
    chk('the card: a tap, double lit and told', chips() == ['સિંગલ ×1', 'દોઢી ×1½', 'ડબલ ×2*'] and '4 ક. ડબલ' in ev("topSheet().innerText"), chips())
    if SHOTS:
        os.makedirs(SHOTS, exist_ok=True)
        for w, h in ((360, 740), (390, 844)):
            pg.set_viewport_size({'width': w, 'height': h})
            pg.wait_for_timeout(200)
            pg.screenshot(path='%s/ot-card-%d.png' % (SHOTS, w))
    # how it is spoken
    say = {'હાજર + 4 ક. ડબલ': 'હાજર અને 4 કલાક ડબલ', '93 ક. = 11.63 હાજરી': '93 કલાક એટલે 11.63 હાજરી', '10 ક. = 2½ હાજરી': '10 કલાક એટલે અઢી હાજરી', '4 ક. = ½ હાજરી': '4 કલાક એટલે અડધી હાજરી', 'OT 4 ક. ×2.5': 'ઓવરટાઇમ 4 કલાક 2.5 ગણી'}
    for a, w in say.items():
        g = ev("(x)=>chatVoice(x)", a)
        chk('spoken: ' + a, g == w, g)
    ev("closeAllSheets()")
    chk('no error', not errs, errs)
    b.close()
    srv.shutdown()


with sync_playwright() as p:
    main(p)
print('\n%d ok, %d failed' % (OK[0], len(BAD)))
sys.exit(1 if BAD else 0)
