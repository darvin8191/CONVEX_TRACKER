# sayings.py : messages with known truth, made from patterns: a client's bill (bills, bills2), everyday entries (day), and two to four of them in one
# message (many). Used by ../t164_many.py. The seeds are fixed, so the lines are the same every time.
import json, random


def ind(n):
    s = str(n)
    if len(s) <= 3: return s
    h, t = s[:-3], s[-3:]
    p = []
    while len(h) > 2:
        p.insert(0, h[-2:])
        h = h[:-2]
    if h: p.insert(0, h)
    return ','.join(p) + ',' + t


def bills():
    random.seed(164)
    def words(n):  # 2150000 -> 21 લાખ 50 હજાર
        l,r=divmod(n,100000); h,x=divmod(r,1000)
        if x: return None
        return ' '.join(([f'{l} લાખ'] if l else [])+([f'{h} હજાર'] if h else []))
    def wordsR(n):
        w=words(n); return w and w.replace('લાખ','lakh').replace('હજાર','hajar')
    G=[(850000,17000,42500,8500,0),(2150000,43000,107500,21500,215000),(1840000,36800,92000,18400,40000),(3275000,65500,163750,32750,60000)]
    K={'gu':{'tds':['TDS {}','ટીડીએસ {}'],'ret':['રિટેન્શન {}','retention {}'],'oth':['લેબર સેસ {}','કપાત {}','બીજી કપાત {}','દંડ {}','સેસ {}'],'gst':['GST TDS {}']},
       'en':{'tds':['TDS {}','tds {}'],'ret':['retention {}'],'oth':['labour cess {}','deduction {}','cess {}','other deduction {}','penalty {}'],'gst':['GST TDS {}']},
       'ro':{'tds':['tds {}'],'ret':['retention {}'],'oth':['kapat {}','cess {}','biji kapat {}','dand {}'],'gst':['gst tds {}']}}
    WHO={'gu':['ગેટકો','ગેટકો નું','GETCO','GETCO નું','જેટકો',''],'en':['GETCO','getco',''],'ro':['getco','getco nu','']}
    RA={'gu':[('RA-4 બિલ',4),('RA 4 બિલ',4),('RA બિલ 4',4),('આરએ 4 નું બિલ',4),('RA 4 ગ્રોસ',4),('RA-4',4),('બિલ',0),('બિલ ગ્રોસ',0),('ચોથું બિલ',4),('RA બિલ',0)],
        'en':[('RA-4 bill',4),('RA 4 bill',4),('RA bill 4',4),('RA bill no 4',4),('RA 4 gross',4),('bill',0),('bill gross',0),('RA-4',4)],
        'ro':[('ra 4 bill',4),('ra bill 4',4),('ra 4 nu bill',4),('bill',0),('ra 4',4)]}
    END={'gu':['{} મળ્યા','મળ્યા {}','{} આવ્યા','નેટ {}','{} બેંકમાં જમા','હાથમાં {} આવ્યા','ચોખ્ખા {} મળ્યા'],'en':['received {}','net {}','{} received','{} credited'],'ro':['{} malya','malya {}','net {}','{} aavya','{} bank ma aavya']}
    SEP=[' ',', ']
    out=[]
    def add(x,**k): out.append(dict(x=' '.join(x.split()).replace(' ,',','),**k))
    for lang in ('gu','en','ro'):
        for who in WHO[lang]:
            for ra,no in RA[lang]:
                if not who and not no and 'RA' not in ra.upper(): continue
                g,tds,ret,oth,big=random.choice(G)
                sep=random.choice(SEP)
                f=random.choice([str,ind,str,(words if lang=='gu' else wordsR)])
                F=lambda n:(f(n) or str(n))
                head=f'{who} {ra} {F(g)}'
                sets=[{'tds':tds,'ret':ret},{'tds':tds},{'oth':big or oth},{'tds':tds,'gst':tds,'ret':ret},{'tds':tds,'oth':oth},{'ret':ret}]
                for cuts in sets:
                    cs=[random.choice(K[lang][k]).format(F(v)) for k,v in cuts.items()]
                    net=g-sum(cuts.values())
                    add(head+sep+sep.join(cs),lang=lang,g=g,cuts=cuts,net=net,no=no,kind='gross+cuts')
                    e=random.choice(END[lang]).format(F(net))
                    add(head+sep+sep.join(cs)+sep+e,lang=lang,g=g,cuts=cuts,net=net,no=no,kind='gross+cuts+net')
                net=g-tds-ret
                add(head+sep+random.choice(END[lang]).format(F(net)),lang=lang,g=g,cuts={},net=net,no=no,kind='gross+net')
                if 'ગ્રોસ' not in ra and 'gross' not in ra: add(f'{who} {ra} '+random.choice([z for z in END[lang] if not z.startswith(('મળ્યા','નેટ','net','malya','received','હાથમાં','ચોખ્ખા'))]).format(F(net)),lang=lang,g=0,cuts={},net=net,no=no,kind='net only')
    seen={}
    for o in out: seen.setdefault(o['x'],o)
    return list(seen.values())


def bills2():
    random.seed(2612)
    def W(n):
        l,r=divmod(n,100000); h,x=divmod(r,1000)
        return None if x else ' '.join(([f'{l} લાખ'] if l else [])+([f'{h} હજાર'] if h else []))
    S=[(980000,19600,49000,9800),(1260000,25200,63000,12600),(4120000,82400,206000,41200),(760000,15200,38000,7600)]
    gu=['આજે ગેટકો RA-{n} નું બિલ {g} આવ્યું, એમાંથી TDS {t}, રિટેન્શન {r} કપાયા',
     'ગેટકોમાંથી RA-{n} ના {net} આવ્યા, gross {g}, TDS {t}, retention {r}',
     'ગેટકો RA-{n} gross {g} માંથી TDS {t} અને રિટેન્શન {r} કાપીને {net} આવ્યા',
     'RA-{n} {g} માંથી {t} TDS અને {r} રિટેન્શન કપાઈને {net} આવ્યા',
     'RA {n} નું પેમેન્ટ {net} આવ્યું, બિલ {g} નું હતું, TDS {t}, retention {r}',
     'ગેટકો RA બિલ નંબર {n} ગ્રોસ {g} TDS {t} રિટેન્શન {r} લેબર સેસ {c} નેટ {netc}',
     'ગેટકો નું બિલ {g}, TDS {t}, SD {r}, સેસ {c}, જમા {netc}',
     'ગઈકાલે ગેટકો RA-{n} બિલ {g} TDS {t} રિટેન્શન {r} બેંકમાં {net} જમા',
     'જેટકો RA-{n} બિલ {g} રૂપિયા, TDS {t} રૂપિયા, રિટેન્શન {r} રૂપિયા, મળ્યા {net} રૂપિયા',
     'ગેટકો આરએ બિલ {n} ની રકમ {g}, ટીડીએસ {t}, રિટેન્શન {r}, ચોખ્ખા {net}',
     'ગેટકોના RA બિલ {n} માં {g} માંથી {net} મળ્યા, TDS {t} retention {r}',
     'RA-{n} : ગ્રોસ {g} / TDS {t} / રિટેન્શન {r} / નેટ {net}',
     'ગેટકો બિલ {g} માંથી TDS {t} કપાયો',
     'ગેટકો RA-{n} ગ્રોસ {g} TDS {t} રિટેન્શન {r} કાપીને',
     'ગેટકો RA-{n} ના {net} મળ્યા TDS {t} રિટેન્શન {r}',
     'ગેટકો RA {n} ફાઇનલ બિલ {g} TDS {t} નેટ {nett}']
    en=['Received {net} from GETCO against RA bill {n}, gross {g}, TDS {t}, retention {r}',
     'GETCO RA-{n}: gross {g}, TDS {t}, retention {r}, net {net}',
     'GETCO RA Bill No. {n} Gross Rs {g} TDS Rs {t} Retention Rs {r} Net Rs {net}',
     'GETCO bill {g} less TDS {t} less retention {r} net {net} received in bank',
     'GETCO RA bill {n} gross amount {g} tds {t} retention {r} labour cess {c} received {netc}',
     'GETCO RA {n} bill amount {g} tds deducted {t} retention {r} received {net}',
     'GETCO RA-{n} {g} minus TDS {t} minus retention {r}']
    ro=['getco ra {n} nu bill {g} ma thi tds {t} retention {r} kapai ne {net} aavya','getco nu ra bill {n} {g} tds {t} retention {r} net {net} jama','ra {n} na {net} aavya, bill {g} tds {t} retention {r}','getco ra bill {n} gross {g} tds {t} cess {c} retention {r} malya {netc}','getco bill {g} tds {t} retention {r} bank ma {net} jama thaya']
    hi=['गेटको आरए {n} बिल {g} टीडीएस {t} रिटेंशन {r} नेट {net}','गेटको का आरए बिल {n} ग्रॉस {g} टीडीएस {t} रिटेंशन {r} मिले {net}','गेटको बिल {g} टीडीएस {t} रिटेंशन {r} काटके {net} आए']
    out=[]
    for L,T in (('gu',gu),('en',en),('ro',ro),('hi',hi)):
        for x in T:
            for i,(g,t,r,c) in enumerate(S):
                f=[str,ind,(lambda n: W(n) or str(n)) if L=='gu' else ind,ind][i]
                v=dict(g=f(g),t=f(t),r=f(r),c=f(c),net=f(g-t-r),netc=f(g-t-r-c),nett=f(g-t),n=i+3)
                cuts={'tds':t}
                if '{r}' in x: cuts['ret']=r
                if '{c}' in x: cuts['oth']=c
                net=g-sum(cuts.values()); has='{g}' in x
                out.append(dict(x=x.format(**v),lang=L,g=g if has else 0,cuts=cuts,net=net,no=v['n'] if '{n}' in x else 0,kind=x))
    return out


def day():
    random.seed(24122026)
    GW={500:['પાંચસો','500 રૂપિયા'],300:['ત્રણસો'],1500:['પંદરસો','દોઢ હજાર','1.5 હજાર'],2000:['બે હજાર','2 હજાર'],2500:['અઢી હજાર','પચ્ચીસસો','2.5 હજાર'],5000:['પાંચ હજાર','5 હજાર'],12500:['સાડા બાર હજાર','12.5 હજાર'],3750:['પોણા ચાર હજાર'],1250:['સવા હજાર','બારસો પચાસ'],750:['સાડા સાતસો','સાતસો પચાસ'],7500:['સાડા સાત હજાર'],20000:['વીસ હજાર','20 હજાર'],150:['દોઢસો','એકસો પચાસ'],250:['અઢીસો','બસો પચાસ'],45000:['પિસ્તાલીસ હજાર','45 હજાર'],100000:['એક લાખ','1 લાખ'],150000:['દોઢ લાખ','1.5 લાખ'],35500:['સાડા પાંત્રીસ હજાર']}
    RW={500:['panchso'],1500:['pandarso','dodh hajar'],2000:['be hajar','2 hajar'],2500:['adhi hajar','2.5 hajar'],5000:['panch hajar','5 hajar'],20000:['vis hajar','20 hajar'],100000:['1 lakh','ek lakh'],150000:['dodh lakh'],12500:['sada bar hajar'],250:['adhiso'],150:['dodhso'],7500:['sada sat hajar']}
    HW={500:['पांच सौ','पाँच सौ'],1500:['डेढ़ हजार','पंद्रह सौ'],2000:['दो हजार','2 हजार'],2500:['ढाई हजार'],5000:['पांच हजार','5 हजार'],20000:['बीस हजार'],100000:['एक लाख']}
    EW={500:['five hundred'],2000:['two thousand','2k','2 thousand'],5000:['5k','five thousand'],20000:['20k','twenty thousand'],100000:['1 lakh'],1500:['1.5k']}
    def form(n,L):
        o=[str(n),str(n),ind(n),'₹'+str(n),str(n)+'/-','Rs '+ind(n)]
        o+= {'gu':[str(n)+' રૂપિયા']+GW.get(n,[])*2,'ro':[str(n)+' rs',str(n)+' rupiya']+RW.get(n,[])*2,'hi':[str(n)+' रुपये']+HW.get(n,[])*2,'en':[str(n)+' rupees']+EW.get(n,[])*2}[L]
        return random.choice(o)
    A1=[300,500,1500,2000,2500,5000,12500,3750,1250,750,7500,20000]
    A2=[5000,12500,20000,45000,100000,150000,35500,7500,2500]
    MEN={'lfW3':dict(gu='હીરા',ro='hira',en='Hira',hi='हीरा'),'lfW2':dict(gu='જીવણ',ro='jivan',en='Jivan',hi='जीवण'),'lfGK':dict(gu='કાળુ',ro='kalu',en='Kalu',hi='कालू'),'lfGS':dict(gu='મનુભાઈ',ro='manubhai',en='Manubhai',hi='मनुभाई'),'lfW4':dict(gu='રમીલા',ro='ramila',en='Ramila',hi='रमीला')}
    PT={'lfV1':dict(gu='અંબુજા',ro='ambuja',en='Ambuja',hi='अंबुजा'),'lfV2':dict(gu='શ્રી સ્ટીલ',ro='shree steel',en='Shree Steel',hi='श्री स्टील'),'lfV3':dict(gu='બનાસ',ro='banas',en='Banas',hi='बनास'),'lfV4':dict(gu='ઉમિયા',ro='umiya',en='Umiya',hi='उमिया'),'lfV6':dict(gu='પટેલ હાર્ડવેર',ro='patel hardware',en='Patel Hardware',hi='पटेल हार्डवेयर')}
    out=[]
    def add(x,L,**w): out.append(dict(x=' '.join(x.split()),lang=L,**w))
    Y=-1
    UP={'gu':[('{w} ને {a} આપ્યા',{}),('{w} ને {a} ઉપાડ',{}),('{w} {a} ઉપાડ',{}),('{w} ને {a} ખર્ચી આપી',{}),('{w} ને {a} રોકડા આપ્યા',{}),('{w} ને {a} UPI થી આપ્યા',{'m':'upi'}),('ગઈકાલે {w} ને {a} આપ્યા',{'d':Y}),('{w} ને આજે {a} નો ઉપાડ આપ્યો',{}),('{w} એ {a} ઉપાડ લીધો',{}),('{w} ને ઉપાડ પેટે {a} આપ્યા',{}),('{a} {w} ને આપ્યા',{}),('Suresh એ {w} ને {a} આપ્યા',{'p':'mxo6yuwlmeepv5'}),('{w} ને PhonePe થી {a}',{'m':'upi'}),('{w} ના ખાતામાં {a} નાખ્યા',{'m':'bank'}),('{w} ને {a} આપી દીધા',{}),('{w}ને {a} આપ્યા છે',{}),('{w} ને {a} લખજો',{})],
     'ro':[('{w} ne {a} aapya',{}),('{w} {a} upad',{}),('{w} ne {a} kharchi',{}),('gai kale {w} ne {a} aapya',{'d':Y}),('{w} ne {a} rokda aapya',{}),('{w} ne gpay thi {a} aapya',{'m':'upi'}),('{w} ne aaje {a} upad aapyo',{}),('{a} {w} ne aapya',{}),('suresh e {w} ne {a} aapya',{'p':'mxo6yuwlmeepv5'}),('{w} ne {a} online',{'m':'upi'})],
     'en':[('paid {a} to {w}',{}),('gave {w} {a}',{}),('{w} advance {a}',{}),('paid {w} {a} cash',{}),('gave {a} cash to {w} yesterday',{'d':Y}),('{w} {a} advance by upi',{'m':'upi'}),('{a} paid to {w} by Suresh',{'p':'mxo6yuwlmeepv5'})],
     'hi':[('{w} को {a} दिए',{}),('{w} को {a} नकद दिए',{}),('कल {w} को {a} दिए',{'d':Y}),('{w} को {a} एडवांस',{}),('{w} को {a} यूपीआई से दिए',{'m':'upi'})]}
    for L,T in UP.items():
        for x,w in T:
            for g,n in MEN.items():
                for a in random.sample(A1,3): add(x.format(w=n[L],a=form(a,L)),L,t='upad/settle',a=a,who=g,**w)
    PY={'gu':[('{w} ને {a} ચૂકવ્યા',{}),('{w} ને {a} આપ્યા',{}),('{w} ને {a} નો ચેક આપ્યો',{'m':'bank'}),('{w} ને NEFT થી {a} મોકલ્યા',{'m':'bank'}),('ગઈકાલે {w} ને {a} ચૂકવ્યા',{'d':Y}),('{w} ના {a} ચૂકવ્યા',{}),('{w} ને બિલ પેટે {a} આપ્યા',{}),('{w} ને બાકી ના {a} આપ્યા',{})],
     'ro':[('{w} ne {a} chukvya',{}),('{w} ne {a} aapya',{}),('{w} ne cheque thi {a} aapya',{'m':'bank'}),('kale {w} ne {a} chukvya',{'d':Y})],
     'en':[('paid {a} to {w}',{}),('paid {w} {a} by cheque',{'m':'bank'}),('{w} payment {a} neft',{'m':'bank'}),('paid {w} {a} yesterday',{'d':Y})],
     'hi':[('{w} को {a} दिए',{}),('{w} को {a} का चेक दिया',{'m':'bank'})]}
    for L,T in PY.items():
        for x,w in T:
            for g,n in PT.items():
                for a in random.sample(A2,3): add(x.format(w=n[L],a=form(a,L)),L,t='pay',a=a,who=g,**w)
    CT={'dsl':dict(gu='ડીઝલ',ro='diesel',en='diesel',hi='डीजल'),'food':dict(gu='ચા નાસ્તો',ro='cha nasto',en='tea snacks',hi='चाय नाश्ता'),'rep':dict(gu='રીપેરીંગ',ro='repairing',en='repair',hi='रिपेयरिंग'),'hw':dict(gu='હાર્ડવેર',ro='hardware',en='hardware',hi='हार्डवेयर'),'off':dict(gu='ઓફિસ',ro='office',en='office',hi='ऑफिस')}
    EX={'gu':[('{w} {a}',{}),('{w} ના {a} આપ્યા',{}),('{w} માં {a} ગયા',{}),('{a} નું {w}',{}),('{w} {a} રોકડા',{}),('{w} {a} UPI',{'m':'upi'}),('ગઈકાલે {w} {a}',{'d':Y}),('{w} ખર્ચ {a}',{}),('{w} નો ખર્ચ {a} થયો',{}),('{w} પાછળ {a} ગયા',{}),('Suresh એ {w} ના {a} આપ્યા',{'p':'mxo6yuwlmeepv5'}),('આજે {w} માં {a} વપરાયા',{})],
     'ro':[('{w} {a}',{}),('{w} na {a} aapya',{}),('{w} ma {a} gaya',{}),('kale {w} {a}',{'d':Y}),('{w} {a} upi',{'m':'upi'}),('{w} kharch {a}',{})],
     'en':[('{w} {a}',{}),('{a} for {w}',{}),('spent {a} on {w}',{}),('{w} expense {a} paid by upi',{'m':'upi'}),('yesterday {w} {a}',{'d':Y})],
     'hi':[('{w} {a}',{}),('{w} में {a} गए',{}),('कल {w} {a}',{'d':Y})]}
    for L,T in EX.items():
        for x,w in T:
            for g,n in CT.items():
                for a in random.sample([150,250,500,750,1250,1500,2500,5000],3): add(x.format(w=n[L],a=form(a,L)),L,t='exp',a=a,c=g,**w)
    G=[('lfV1','cem',dict(gu=('અંબુજા','સિમેન્ટ','થેલી'),ro=('ambuja','cement','theli'),en=('Ambuja','cement','bags')),[(50,380),(120,372),(200,365)]),
       ('lfV2','stl',dict(gu=('શ્રી સ્ટીલ','સળિયા','ટન'),ro=('shree steel','saliya','ton'),en=('Shree Steel','steel','ton')),[(2,58000),(5,57500),(1.5,59000)]),
       ('lfV3','snd',dict(gu=('બનાસ','રેતી','ટ્રીપ'),ro=('banas','reti','trip'),en=('Banas','sand','trips')),[(2,8500),(3,9000),(5,8800)]),
       ('lfV4','brk',dict(gu=('ઉમિયા','ઈંટ','નંગ'),ro=('umiya','int','nang'),en=('Umiya','bricks','nos')),[(5000,6.5),(4000,7),(10000,6.2)]),
       ('lfV5','rmc',dict(gu=('મહેસાણા RMC','','m3'),ro=('mehsana rmc','','cum'),en=('Mehsana RMC','','cum')),[(6,4800),(12,4950),(30,4700)])]
    BL={'gu':['{p} માંથી {q} {u} {i} {r} ના ભાવે આવી','{q} {u} {i} {p} {r} લેખે','{p} {i} {q} {u} {t} માં આવી','{p} {i} {q} {u} બિલ {t}','{p} પાસેથી {q} {u} {i} આવી, કુલ {t}','{p} {i} {q} {u} ભાવ {r}','આજે {p} ની {q} {u} {i} ઉતરી {r} ના ભાવે','{i} {q} {u} {p} {t} રૂપિયા'],
        'ro':['{p} {i} {q} {u} {r} na bhave','{p} mathi {q} {u} {i} aavi {t} ma','{q} {u} {i} {p} {r} lekhe','{p} {i} {q} {u} bill {t}'],
        'en':['{q} {u} {i} from {p} at {r}','{p} {i} {q} {u} rate {r}','received {q} {u} {i} from {p}, total {t}','{p} {i} {q} {u} bill {t}']}
    for L,T in BL.items():
        for x in T:
            for p,it,n,QR in G:
                for q,r in QR:
                    t=round(q*r); P,I,Unit=n[L]
                    add(x.format(p=P,i=I,q=q,u=Unit,r=r,t=random.choice([str(t),ind(t)])),L,t='bill',a=t,who=p,it=it,q=q)
    AT={'gu':[('{h} હાજર',dict(v=1)),('{h} અડધો દિવસ',dict(v=.5)),('{h} ગેરહાજર',dict(v=0)),('{h} નથી આવ્યો',dict(v=0)),('ગઈકાલે {h} હાજર',dict(v=1,d=Y)),('{h} હાજર 2 કલાક OT',dict(v=1,oh=2)),('{h} હાજર 3 કલાક ઓવરટાઇમ ડબલ',dict(v=1,oh=6)),('{h} 2 કલાક OT દોઢી',dict(v=1,oh=3)),('{h} ની આખી હાજરી',dict(v=1)),('{h} દોઢ હાજરી',dict(v=1.5)),('{h} રજા પર',dict(v=0))],
        'ro':[('{h} hajar',dict(v=1)),('{h} adadho divas',dict(v=.5)),('{h} gerhajar',dict(v=0)),('kale {h} hajar hato',dict(v=1,d=Y)),('{h} hajar 2 kalak ot',dict(v=1,oh=2)),('{h} hajar 3 kalak ot double',dict(v=1,oh=6)),('{h} nathi aavyo',dict(v=0)),('{h} dodh hajri',dict(v=1.5))],
        'en':[('{h} present',dict(v=1)),('{h} half day',dict(v=.5)),('{h} absent',dict(v=0)),('{h} present 2 hours overtime',dict(v=1,oh=2)),('{h} was absent yesterday',dict(v=0,d=Y))],
        'hi':[('{h} हाजिर',dict(v=1)),('{h} आधा दिन',dict(v=.5)),('{h} गैरहाजिर',dict(v=0)),('{h} हाजिर 2 घंटे ओटी',dict(v=1,oh=2)),('{h} नहीं आया',dict(v=0))]}
    for L,T in AT.items():
        for x,w in T:
            for g in ('lfW3','lfW2','lfW4'): add(x.format(h=MEN[g][L]),L,t='att',who=g,**w)
    CN={'gu':['કાળુ ના {n} મજૂર','કાળુ ની ગેંગ {n} મજૂર','કાળુ {n} મજૂર હાજર','ખોદકામ {n} મજૂર','આજે કાળુ ના {n} મજૂર આવ્યા','કાળુ ના {n} મજૂર {k} બાઈ','કાળુ {n} મજૂર {k} કારીગર'],'ro':['kalu na {n} majur','kalu {n} majur hajar','kalu na {n} majur {k} bai'],'en':['Kalu {n} labour present','Kalu gang {n} labour']}
    for L,T in CN.items():
        for x in T:
            for n,k in ((4,1),(7,2),(12,3)):
                c={'maj':n}
                if '{k}' in x: c['bai' if ('બાઈ' in x or 'bai' in x) else 'kar']=k
                add(x.format(n=n,k=k),L,t='att',who='lfGK',cnt=c)
    LO={'gu':[('નરસિંહ દાદા પાસેથી {a} ઉછીના લીધા','lin','lfL1'),('દાદા ને {a} પાછા આપ્યા','lrep','lfL1'),('કનુભાઈ ને {a} ઉછીના આપ્યા','lout','lfL2'),('કનુભાઈ એ {a} પાછા આપ્યા','lrec','lfL2'),('કનુભાઈ પાસેથી {a} ઉછીના લીધા','lin','lfL2')],
        'ro':[('dada pase thi {a} uchhina lidha','lin','lfL1'),('dada ne {a} pacha aapya','lrep','lfL1'),('kanubhai ne {a} uchhina aapya','lout','lfL2'),('kanubhai e {a} pacha aapya','lrec','lfL2')],
        'en':[('borrowed {a} from Kanubhai','lin','lfL2'),('returned {a} to Kanubhai','lrep','lfL2'),('Kanubhai returned {a}','lrec','lfL2')]}
    for L,T in LO.items():
        for x,t,w in T:
            for a in random.sample(A2,4): add(x.format(a=form(a,L)),L,t=t,a=a,who=w)
    XF={'gu':[('Suresh ને {a} આપ્યા',dict(p='darvin',p2='mxo6yuwlmeepv5')),('બેંકમાંથી {a} ઉપાડ્યા',dict(m='bank',m2='cash')),('બેંકમાં {a} જમા કરાવ્યા',dict(m='cash',m2='bank')),('Suresh ને ખર્ચ માટે {a} આપ્યા',dict(p='darvin',p2='mxo6yuwlmeepv5')),('ATM માંથી {a} ઉપાડ્યા',dict(m='bank',m2='cash'))],
        'ro':[('suresh ne {a} aapya',dict(p='darvin',p2='mxo6yuwlmeepv5')),('bank mathi {a} upadya',dict(m='bank',m2='cash'))],
        'en':[('gave {a} to Suresh',dict(p='darvin',p2='mxo6yuwlmeepv5')),('withdrew {a} from bank',dict(m='bank',m2='cash')),('deposited {a} in bank',dict(m='cash',m2='bank'))]}
    for L,T in XF.items():
        for x,w in T:
            for a in random.sample([2000,5000,20000,12500,45000],4): add(x.format(a=form(a,L)),L,t='xfer',a=a,**w)
    seen={}
    for o in out: seen.setdefault(o['x'],o)
    return list(seen.values())


def many(seed=4, n=1500):
    B=day()
    random.seed(seed)
    by={L:[o for o in B if o['lang']==L] for L in ('gu','ro','en','hi')}
    J={'gu':[', ',' અને ','\n','. ',' '],'ro':[', ',' ane ','\n','. ',' '],'en':[', ',' and ','\n','. '],'hi':[', ',' और ','\n','. ']}
    out=[]
    for i in range(n):
        L=random.choices(['gu','ro','en','hi'],[60,20,12,8])[0]; n=random.choice([2,2,3,4]); j=random.choice(J[L]); S=[]
        while len(S)<n:
            o=random.choice(by[L])
            # one day only is told once in a message: keep the plain ones, or let one line stand alone with its day
            if o.get('d') and j!='\n': continue
            if o['t']=='att' and any(x['t']=='att' and x['who']==o['who'] for x in S): continue
            S.append(o)
        out.append(dict(x=j.join(o['x'] for o in S),lang=L,j=j,want=[{k:v for k,v in o.items() if k!='lang'} for o in S]))
    return out


def strangers(seed=9, n=1200):
    """One entry about a man or a shop that is in no list, among entries that are known: it must be asked about, never lost in the entry beside it."""
    B = day()
    random.seed(seed)
    by = {L: [o for o in B if o['lang'] == L and not o.get('d')] for L in ('gu', 'ro', 'en', 'hi')}
    M = {'gu': ['મગન', 'રઘુભાઈ', 'વિજય', 'લાલજી', 'Paresh', 'દિલીપ', 'ભાવેશભાઈ'], 'ro': ['magan', 'raghubhai', 'vijay', 'lalji', 'dilip'], 'en': ['Magan', 'Raghu', 'Vijay', 'Lalji', 'Paresh'], 'hi': ['मगन', 'रघु', 'विजय', 'लालजी']}
    S = {'gu': [('{w} હાજર', 'att', 0), ('{w} ગેરહાજર', 'att', 0), ('{w} અડધો દિવસ', 'att', 0), ('{w} 2 કલાક OT', 'att', 0), ('{w} હાજર 2 કલાક OT ડબલ', 'att', 0), ('{w} હાજર 3 કલાક OT', 'att', 0), ('{w} ડબલ હાજરી', 'att', 0),
                ('{w} નથી આવ્યો', 'att', 0), ('{w}ને {a} ઉપાડ', 'pay', 1), ('{w} ને {a} આપ્યા', 'pay', 1), ('{w}ને {a} ખર્ચી', 'pay', 1), ('{w} ને {a} રોકડા આપ્યા', 'pay', 1), ('{w} ને UPI થી {a} આપ્યા', 'pay', 1)],
         'ro': [('{w} hajar', 'att', 0), ('{w} gerhajar', 'att', 0), ('{w} adadho divas', 'att', 0), ('{w} 2 kalak ot', 'att', 0), ('{w} hajar 3 kalak ot double', 'att', 0), ('{w} nathi aavyo', 'att', 0), ('{w} ne {a} aapya', 'pay', 1), ('{w} ne {a} upad', 'pay', 1)],
         'en': [('{w} present', 'att', 0), ('{w} absent', 'att', 0), ('{w} half day', 'att', 0), ('{w} 2 hours overtime', 'att', 0), ('paid {a} to {w}', 'pay', 1), ('gave {w} {a}', 'pay', 1), ('{w} advance {a}', 'pay', 1)],
         'hi': [('{w} हाजिर', 'att', 0), ('{w} गैरहाजिर', 'att', 0), ('{w} आधा दिन', 'att', 0), ('{w} को {a} दिए', 'pay', 1), ('{w} 2 घंटे ओटी', 'att', 0)]}
    J = {'gu': [', ', ' અને ', '\n', '. '], 'ro': [', ', ' ane ', '\n', '. '], 'en': [', ', ' and ', '\n', '. '], 'hi': [', ', ' और ', '\n', '. ']}
    out = []
    for i in range(n):
        L = random.choices(['gu', 'ro', 'en', 'hi'], [55, 20, 15, 10])[0]
        j, k = random.choice(J[L]), random.choice([1, 1, 2, 3])
        W = random.sample(by[L], k)
        if len({o['who'] for o in W if o['t'] == 'att'}) < sum(o['t'] == 'att' for o in W): continue
        x, t, m = random.choice(S[L])
        a = random.choice([500, 1000, 1500, 2500, 5000])
        x = x.format(w=random.choice(M[L]), a=a)
        at = random.randint(0, k)
        T = [o['x'] for o in W]
        T.insert(at, x)
        out.append(dict(x=j.join(T), lang=L, j=j, want=[{q: v for q, v in o.items() if q != 'lang'} for o in W], new=dict(x=x, t=t, a=a if m else 0)))
    return out


def crew(seed=77, n=2000):
    """An evening's attendance: two to five men in one message, each with his own state, overtime and way; also some men of one state told together."""
    random.seed(seed)
    M = {'lfW3': ('હીરા', 'hira', 'Hira', 'हीरा'), 'lfW2': ('જીવણ', 'jivan', 'Jivan', 'जीवण'), 'lfW4': ('રમીલા', 'ramila', 'Ramila', 'रमीला'), 'lfW5': ('સવિતા', 'savita', 'Savita', 'सविता'), 'lfB2': ('દિનેશ', 'dinesh', 'Dinesh', 'दिनेश'),
         'lfB3': ('અર્જુન', 'arjun', 'Arjun', 'अर्जुन'), 'lfB4': ('સંજય', 'sanjay', 'Sanjay', 'संजय'), 'lfS5': ('કિશન', 'kishan', 'Kishan', 'किशन'), 'lfLH': ('મુકેશ', 'mukesh', 'Mukesh', 'मुकेश')}
    # words, his day, hours of overtime, the way they count
    S = {'gu': [('{w} હાજર', 1, 0, 1), ('{w} આવ્યો છે', 1, 0, 1), ('{w} અડધો દિવસ', .5, 0, 1), ('{w} અડધો', .5, 0, 1), ('{w} ગેરહાજર', 0, 0, 1), ('{w} નથી આવ્યો', 0, 0, 1), ('{w} રજા પર', 0, 0, 1), ('{w} દોઢ હાજરી', 1.5, 0, 1),
                ('{w} ડબલ હાજરી', 2, 0, 1), ('{w} ની ડબલ હાજરી', 2, 0, 1), ('{w} હાજર 2 કલાક OT', 1, 2, 1), ('{w} 3 કલાક OT', 1, 3, 1), ('{w} ને 2 કલાક OT', 1, 2, 1), ('{w} હાજર 2 કલાક OT ડબલ', 1, 2, 2), ('{w} 4 કલાક OT ડબલ', 1, 4, 2),
                ('{w} 2 કલાક ડબલ OT', 1, 2, 2), ('{w} ને 2 કલાક ઓવરટાઇમ દોઢી', 1, 2, 1.5), ('{w} 3 કલાક OT દોઢી', 1, 3, 1.5), ('{w} નો OT 2 કલાક', 1, 2, 1), ('{w} OT 3 કલાક ડબલ', 1, 3, 2), ('{w} હાજર અને 2 કલાક OT', 1, 2, 1), ('{w} અડધો દિવસ અને 2 કલાક OT', .5, 2, 1), ('{w} 2 કલાક OT સિંગલ', 1, 2, 1)],
         'ro': [('{w} hajar', 1, 0, 1), ('{w} adadho divas', .5, 0, 1), ('{w} adadho', .5, 0, 1), ('{w} gerhajar', 0, 0, 1), ('{w} nathi aavyo', 0, 0, 1), ('{w} raja par', 0, 0, 1), ('{w} dodh hajri', 1.5, 0, 1), ('{w} double hajri', 2, 0, 1), ('{w} dabal hajri', 2, 0, 1),
                ('{w} hajar 2 kalak ot', 1, 2, 1), ('{w} 3 kalak ot', 1, 3, 1), ('{w} ne 2 kalak ot', 1, 2, 1), ('{w} hajar 2 kalak ot double', 1, 2, 2), ('{w} 4 kalak ot dabal', 1, 4, 2), ('{w} 2 kalak ot dodhi', 1, 2, 1.5), ('{w} ot 3 kalak double', 1, 3, 2)],
         'en': [('{w} present', 1, 0, 1), ('{w} half day', .5, 0, 1), ('{w} absent', 0, 0, 1), ('{w} on leave', 0, 0, 1), ('{w} did not come', 0, 0, 1), ('{w} double attendance', 2, 0, 1), ('{w} present 2 hours OT', 1, 2, 1), ('{w} 3 hours overtime', 1, 3, 1), ('{w} present 2 hours OT double', 1, 2, 2),
                ('{w} 4 hours double OT', 1, 4, 2), ('{w} 2 hrs OT double', 1, 2, 2), ('{w} full day', 1, 0, 1)],
         'hi': [('{w} हाजिर', 1, 0, 1), ('{w} आधा दिन', .5, 0, 1), ('{w} गैरहाजिर', 0, 0, 1), ('{w} नहीं आया', 0, 0, 1), ('{w} हाजिर 2 घंटे ओटी', 1, 2, 1), ('{w} 3 घंटे ओटी डबल', 1, 3, 2), ('{w} डबल हाजिरी', 2, 0, 1), ('{w} छुट्टी पर', 0, 0, 1)]}
    J = {'gu': [', ', ' અને ', '\n', '. ', ' '], 'ro': [', ', ' ane ', '\n', '. '], 'en': [', ', ' and ', '\n', '. '], 'hi': [', ', ' और ', '\n', '. ']}
    A = {'gu': ' અને ', 'ro': ' ane ', 'en': ' and ', 'hi': ' और '}
    out = []
    for i in range(n):
        L = random.choices(['gu', 'ro', 'en', 'hi'], [55, 22, 13, 10])[0]
        x, j = ('gu', 'ro', 'en', 'hi').index(L), random.choice(J[L])
        ids = random.sample(list(M), random.choice([2, 2, 3, 3, 4, 5]))
        parts, want = [], {}
        while ids:
            k = random.choice([1, 1, 1, 1, 2, 3]) if len(ids) > 1 and j != ' ' else 1  # some men of one state, told together
            who, ids = ids[:k], ids[k:]
            s, v, h, w = random.choice(S[L])
            N = [M[z][x] for z in who]
            if len(N) > 1 and ('નો' in s or 'ની' in s or 'આવ્યો' in s or 'aavyo' in s or 'आया' in s or 'અડધો' in s or 'adadho' in s): s, v, h, w = S[L][0]
            parts.append(s.format(w=N[0] if len(N) == 1 else ', '.join(N[:-1]) + A[L] + N[-1]))
            for z in who: want[z] = [v, h * w]
        out.append(dict(x=j.join(parts), lang=L, j=j, want=want, k=len(parts)))
    return out


def rolls(seed=2412, n=2400):
    """An attendance list as it is sent in a chat or told in one breath: short marks (P A H, 1 0 0.5, ticks), a heading (attendance, OT), one word or one way told
    once for several men, the men behind the mark. Now and then an everyday entry stands on a line of its own beside it."""
    random.seed(seed)
    M = {'lfW3': ('હીરા', 'hira', 'Hira', 'हीरा'), 'lfW2': ('જીવણ', 'jivan', 'Jivan', 'जीवण'), 'lfW4': ('રમીલા', 'ramila', 'Ramila', 'रमीला'), 'lfW5': ('સવિતા', 'savita', 'Savita', 'सविता'), 'lfB2': ('દિનેશ', 'dinesh', 'Dinesh', 'दिनेश'),
         'lfB3': ('અર્જુન', 'arjun', 'Arjun', 'अर्जुन'), 'lfB4': ('સંજય', 'sanjay', 'Sanjay', 'संजय'), 'lfS5': ('કિશન', 'kishan', 'Kishan', 'किशन'), 'lfLH': ('મુકેશ', 'mukesh', 'Mukesh', 'मुकेश')}
    D = day()
    LG = ('gu', 'ro', 'en', 'hi')
    R = random.choice
    HD = {'gu': ['હાજરી', 'હાજરી:', 'આજની હાજરી', 'આજની હાજરી:', 'હાજરી -'], 'ro': ['hajri', 'hajri:', 'aaj ni hajri', 'aajni hajri:'], 'en': ['Attendance', 'attendance:', "Today's attendance", 'Attendance -'], 'hi': ['हाजिरी', 'आज की हाजिरी:']}
    HO = {'gu': ['OT', 'OT:', 'ઓવરટાઇમ', 'ઓવરટાઇમ:', 'ઓ.ટી.'], 'ro': ['ot', 'ot:', 'OT -', 'overtime:'], 'en': ['OT', 'OT:', 'Overtime', 'overtime:'], 'hi': ['ओटी', 'ओटी:', 'ओवरटाइम:']}
    U = {'gu': [' કલાક'], 'ro': [' kalak', ' hrs', 'h'], 'en': [' hours', ' hrs', 'h', 'hr'], 'hi': [' घंटे']}
    O = {'gu': ' OT', 'ro': ' ot', 'en': ' OT', 'hi': ' ओटी'}
    W = {'gu': [('ડબલ', 2), ('દોઢી', 1.5), ('સિંગલ', 1), ('ડબલ ગણવો', 2)], 'ro': [('double', 2), ('dabal', 2), ('dodhi', 1.5), ('single', 1)], 'en': [('double', 2), ('1.5x', 1.5), ('single', 1)], 'hi': [('डबल', 2), ('डेढ़ गुना', 1.5)]}
    AL = {'gu': ['બંનેનો', 'બધાનો', 'બધાને', 'બંનેને'], 'ro': ['banne no', 'badha no', 'badhane'], 'en': ['both', 'all', 'everyone'], 'hi': ['दोनों का', 'सबका']}
    P = {'gu': ['P', 'P', 'હાજર', '✓', '✅', '1'], 'ro': ['p', 'P', 'hajar', '✓', '1'], 'en': ['P', 'p', 'present', '✅', '1'], 'hi': ['P', 'हाजिर', '1']}
    A = {'gu': ['A', 'ગેરહાજર', '❌', '0', 'રજા', 'નથી આવ્યો'], 'ro': ['a', 'A', 'gerhajar', '✗', '0', 'raja par'], 'en': ['A', 'a', 'absent', '❌', '0', 'Ab'], 'hi': ['A', 'गैरहाजिर', '0']}
    H = {'gu': ['H', '½', 'અડધો', '0.5', '1/2'], 'ro': ['h', 'half', 'adadho', '0.5'], 'en': ['H', 'half', 'half day', '0.5', '½'], 'hi': ['H', 'आधा दिन', '0.5']}
    B = {'gu': ['ડબલ', 'ડબલ હાજરી', 'ડબલ પાળી', '2', 'બે પાળી'], 'ro': ['double', 'dabal hajri', '2', 'double pali'], 'en': ['double', 'double shift', '2'], 'hi': ['डबल', 'डबल हाजिरी', '2']}
    C = {'gu': ['દોઢ', 'દોઢ હાજરી', '1.5', 'દોઢ પાળી'], 'ro': ['dodh', 'dodh hajri', '1.5'], 'en': ['1.5', 'one and a half day'], 'hi': ['डेढ़', '1.5']}
    X = {'gu': [('ફુલ', 1), ('બીમાર', 0), ('ઘરે', 0), ('ઓફ', 0), ('ચાલુ', 1), ('ના', 0), ('મોડી', 1)], 'ro': [('full', 1), ('bimar', 0), ('off', 0), ('ghare', 0)], 'en': [('full', 1), ('off', 0), ('sick', 0), ('late', 1), ('leave', 0)], 'hi': [('बीमार', 0), ('छुट्टी', 0)]}
    AN = {'gu': ' અને ', 'ro': ' ane ', 'en': ' and ', 'hi': ' और '}
    out = []
    num = lambda h: ('%g' % h)
    for i in range(n):
        L = random.choices(LG, [50, 24, 18, 8])[0]
        x = LG.index(L)
        ids = random.sample(list(M), R([2, 3, 3, 4, 5]))
        nm = [M[z][x] for z in ids]
        kind = R(['marks', 'marks', 'marks', 'plus', 'ot', 'ot', 'last', 'way', 'way', 'hours', 'first', 'two', 'words', 'rows'])
        J = R([', ', '\n', '\n', ' ' if kind in ('marks', 'words') else ', '])
        want, parts, pre = {}, [], ''
        dig = R([0, 0, 1])
        only = lambda T: [t for t in T if (t.replace('.', '').isdigit() or t in ('½', '1/2')) == bool(dig)] or T
        sep = R([' ', ' ', ' - ', ': ', ' = ']) if J == '\n' else R([' ', ' ', '-' if dig == 0 else ' ', ': '])
        hv = lambda: R([1, 2, 2, 3, 4, 2.5])
        if kind in ('marks', 'plus', 'words', 'two'):
            if kind == 'two': J = '\n'
            for k, z in enumerate(ids):
                T, v = R([(P, 1)] * 5 + [(A, 0)] * 2 + [(H, .5)] * 2 + [(B, 2), (C, 1.5)])
                w = R(only(T[L]))
                h = way = 0
                if kind == 'words' and k == 1: w, v = R(X[L])
                if 'આવ્યો' in w and z in ('lfW4', 'lfW5'): w = 'નથી આવી'
                s = nm[k] + sep + w
                if kind == 'plus' and v:
                    h = hv()
                    s += R([' + ', '+']) + num(h) + R([O[L], R(U[L]) + O[L], R(U[L])])
                    if random.random() < .3 and s.endswith(O[L]):
                        a, way = R(W[L])
                        s += ' ' + a
                parts.append(s)
                want[z] = [v, h * (way or 1)]
            if dig or random.random() < .3: pre = R(HD[L]) + ('\n' if J == '\n' else ' ')
            if kind == 'two':
                pre = R(HD[L]) + '\n'
                on = [k for k, z in enumerate(ids) if want[z][0]]
                if on:
                    a, way = R(W[L] + [('', 1)] * 4)
                    a = a.replace(' ગણવો', '')
                    H1 = R(HO[L]).rstrip(': -')
                    parts.append(H1 + (' ' + a if a else '') + R([':', '']))
                    for k in on:
                        h = hv()
                        parts.append(nm[k] + sep + num(h) + R(['', R(U[L])]))
                        want[ids[k]][1] = h * way
            if J == '\n' and kind != 'two' and random.random() < .2: parts = ['%d. %s' % (k + 1, s) for k, s in enumerate(parts)]
        elif kind == 'ot':
            a, way = R(W[L] + [('', 1)] * 4)
            a = a.replace(' ગણવો', '')
            H1 = R(HO[L])
            if a: H1 = H1.rstrip(': -') + ' ' + a + R([':', ''])
            pre = H1 + ('\n' if J == '\n' else ' ')
            u = R(['', R(U[L]), R(U[L])])
            if not u and a and not H1.endswith(':') and J != '\n': pre = H1 + ': '
            for k, z in enumerate(ids):
                h = hv()
                parts.append(nm[k] + sep + num(h) + u)
                want[z] = [1, h * way]
        elif kind == 'last':
            a, way = R(W[L] + [('', 1)] * 3)
            u = R(U[L])
            J = R([', ', ', ', AN[L]])
            hs = [hv() for z in ids]
            for k, z in enumerate(ids):
                parts.append(nm[k] + ' ' + num(hs[k]) + u + ((O[L] + (' ' + a if a else '')) if k == len(ids) - 1 else ''))
                want[z] = [1, hs[k] * way]
        elif kind in ('way', 'hours'):
            if J == ' ': J = ', '
            a, way = R(W[L])
            h2 = hv()
            for k, z in enumerate(ids):
                if kind == 'way':
                    h = hv()
                    parts.append(nm[k] + ' ' + num(h) + R(U[L]) + O[L])
                    want[z] = [1, h * way]
                else:
                    T, v = R([(P, 1)] * 4 + [(H, .5), (A, 0)])
                    w = R([t for t in T[L] if not t.replace('.', '').isdigit() and t not in ('½', '1/2')])
                    if 'આવ્યો' in w and z in ('lfW4', 'lfW5'): w = 'નથી આવી'
                    parts.append(nm[k] + ' ' + w)
                    want[z] = [v, h2 * way if v else 0]
            who = R(AL[L][1:] if len(ids) > 2 else AL[L])
            if kind == 'way': parts.append(R([who + O[L] + ' ' + a, who + O[L] + ' ' + a, {'gu': 'OT ડબલ ગણવો', 'ro': 'ot double ganvo', 'en': 'count OT double', 'hi': 'ओटी डबल'}[L] if way == 2 else who + O[L] + ' ' + a]))
            else:
                if not any(v[0] for v in want.values()): continue
                parts.append(who + ' ' + num(h2) + R(U[L]) + O[L] + ' ' + a)
        elif kind == 'first':
            k = random.randint(1, len(ids) - 1)
            a = {'gu': 'હાજર', 'ro': 'hajar', 'en': 'Present', 'hi': 'हाजिर'}[L], {'gu': R(['ગેરહાજર', 'રજા']), 'ro': 'gerhajar', 'en': 'Absent', 'hi': 'गैरहाजिर'}[L]
            if random.random() < .3: a = 'P', 'A'
            c = R([': ', ': ', ' - ']) if a[0] == 'P' else R([': ', ': ', ' - ', ' '])
            jj = R([', ', ' '])
            parts = [a[0] + c + jj.join(nm[:k]), a[1] + c + jj.join(nm[k:])]
            J = R(['\n', '\n', ', ' if c != ' - ' else '\n'])
            for j, z in enumerate(ids): want[z] = [int(j < k), 0]
        else:  # some men of one mark on a line
            k = random.randint(1, len(ids) - 1)
            J = '\n'
            jj = R([', ', ' ', AN[L]])
            parts = [jj.join(nm[:k]) + ' ' + R(['P', 'p', '✓']), jj.join(nm[k:]) + ' ' + R(['A', 'a', '✗'])]
            for j, z in enumerate(ids): want[z] = [int(j < k), 0]
        t, also = pre + J.join(parts), None
        if '\n' in t and random.random() < .3:
            also = R([o for o in random.sample(D, 60) if o['lang'] == L and o['t'] != 'att'] or [None])
            if also: t = also['x'] + '\n' + t if random.random() < .5 else t + '\n' + also['x']
        out.append(dict(x=t, lang=L, kind=kind, want=want, also=also))
    return out
