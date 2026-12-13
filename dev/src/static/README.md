# CONVEX_TRACKER

સાઇટ હિસાબ — construction site નો પૈસાનો હિસાબ — ખર્ચ, આવક, માલ, મજૂર હાજરી, ઉપાડ, પાર્ટી ખાતાં, ઉછીના — phone અને laptop પર.

- **App** તમારા device પર install થાય છે (PWA) અને net વગર પણ ખુલે છે. Entry પહેલા device માં save થાય છે.
- **Data** તમારી પોતાની **Google Sheet** માં sync થાય છે (તમારા Google account ની Apps Script મારફતે). કોઈ server નથી, કોઈ subscription નથી.
- **Supervisor** ને ફક્ત તમે આપેલી site ની ખર્ચ / માલ entry, હાજરી અને પોતાના ખાતાનો હિસાબ (મળેલા advance, હાથ પરની રોકડ) દેખાય છે. બાકીનો હિસાબ એના phone સુધી જતો જ નથી — આ નિયમ Sheet ની script માં લાગુ થાય છે, ફક્ત app માં છુપાવેલો નથી.
- આ repo માં ફક્ત code છે. કોઈ data, URL કે key અહીં નથી અને ક્યારેય મૂકવા નહીં.

---

## Setup (એક વાર, ~20 મિનિટ, laptop પર)

### ભાગ A — Google Sheet (તમારો data)

1. Chrome માં `sheets.new` ખોલો. નામ આપો: **CONVEX_TRACKER Data**.
2. Menu **Extensions → Apps Script**. જે code દેખાય તે બધો ભૂંસીને `apps-script/Code.gs` નો આખો code paste કરો. 💾 Save.
3. ઉપર function ના dropdown માં **setup** પસંદ કરો → **▶ Run**.
   - "Authorization required" → Review permissions → તમારું account.
   - "Google hasn't verified this app" આવે તો **Advanced → Go to … (unsafe)** → Allow. (આ તમારી પોતાની script છે; તે ફક્ત આ એક Sheet ને અડી શકે છે.)
4. નીચે **Execution log** માં `OWNER KEY … sh_…` દેખાશે. **હમણાં copy કરી લો** — Sheet માં key સચવાતી નથી (ફક્ત એની છાપ / hash), એટલે પછી ક્યાંયથી પાછી મળતી નથી.
   - ખોવાય તો: Sheet reload કરો → menu **CONVEX_TRACKER → નવી owner key બનાવો** (જૂની તરત બંધ થાય છે).
5. **Deploy → New deployment** → ⚙ **Web app** → *Execute as:* **Me** → *Who has access:* **Anyone** → Deploy.
6. **Web app URL** (છેડે `/exec`) copy કરો.

> "Anyone" એટલે URL ખોલી શકાય — પણ key વગર script કંઈ આપતી કે લેતી નથી. Sheet પોતે private જ રહે છે; એને કોઈ સાથે share ન કરો.

### ભાગ B — App ને free link પર મૂકો (GitHub Pages)

1. github.com → **New repository** → નામ `CONVEX_TRACKER` → **Public** → Create.
2. "uploading an existing file" → આ folder ની **અંદરની બધી files** (folder નહીં) drag કરો → Commit changes.
3. **Settings → Pages** → Source: *Deploy from a branch* → Branch **main**, folder **/ (root)** → Save.
4. 1–2 મિનિટ પછી link: `https://<તમારું-username>.github.io/CONVEX_TRACKER/`

### ભાગ C — Phone અને laptop

1. Phone ના **Chrome** માં link ખોલો → ⋮ → **Add to Home screen / Install app**.
2. App ખોલો → જમણે ઉપર ⋮ → **Cloud** → Web app URL અને OWNER KEY paste કરો → **તપાસો અને જોડો**.
3. બીજું device (laptop / બીજો phone): જોડાયેલા device માં Cloud → **મારા બીજા device માટે link** → QR code દેખાશે — બીજા phone ના camera થી scan કરો, અથવા link પોતાને મોકલો. *નવા device પર કોઈ entry કરતા પહેલા જોડો*, નહીંતર બે અલગ site બની જશે.
4. Test: phone ને airplane mode માં મૂકી એક entry કરો → net ચાલુ કરો → ઉપર "✓ sync" થાય → laptop પર અને Sheet ના Transactions tab માં દેખાય.

---

## Supervisor ઉમેરવો

⋮ → **Users** → **+ નવો supervisor** → નામ, site(s), છૂટ → Save → QR code દેખાશે: supervisor એના phone ના camera થી scan કરે (અથવા **મોકલો (Share)** થી link WhatsApp કરો).
Supervisor એ link પોતાના phone ના Chrome માં ખોલી "જોડો" દબાવવું, પછી Add to Home screen.

| | Owner | Supervisor |
|---|---|---|
| Sites | બધી | ફક્ત આપેલી |
| ખર્ચ entry | બધી જુએ / કરે | ફક્ત પોતાની કરે અને જુએ |
| માલ આવ્યો (માલ, નંગ, વજન, ગાડી નંબર, ચલણ, રોયલ્ટી, કાંટો, સળિયા diameter પ્રમાણે, માલ બરાબર?) | ✔ | છૂટ હોય તો; રકમ ખાલી રાખી શકે — owner પછી ભરે |
| પોતાનો હિસાબ: મળેલા advance, ખર્ચ, હાથ પર રોકડ | બધા supervisors નો (રિપોર્ટ) | ફક્ત પોતાનો; advance "મળ્યા ✔" કરે, રોકડ ગણી નોંધે |
| હાજરી, મજૂર ઉમેરવા | ✔ | છૂટ હોય તો; bhav દેખાય નહીં, owner નક્કી કરે |
| ઉપાડ | ✔ | ફક્ત છૂટ આપો તો |
| આવક, ઉછીના, પાર્ટી ખાતાં, bhav, balance, રિપોર્ટ, Excel | ✔ | ✘ — phone સુધી પહોંચતું નથી |
| જૂની તારીખ | ગમે તે | તમે નક્કી કરેલા દિવસ સુધી (default 7). Entry કરી તે દિવસથી ગણાય — site પર net ન હોય અને phone ને થોડા દિવસ પછી net મળે તો પણ entry જાય છે |
| તમે બદલેલી entry | — | એના phone એ તમારો ફેરફાર જોયો ન હોય ત્યાં સુધી એ તેના પર લખી શકતો નથી: તમારી વિગત એના phone માં આવે છે, પછી જોઈતું હોય તો ફરી સુધારે |
| બંધ (closed) કરેલી site | ✔ | entry / સુધારો બંધ |
| તમે ✔ ચકાસેલી entry | બદલી શકો | બદલી / delete ન કરી શકે |
| "હિસાબ બંધ તારીખ" સુધીના દિવસ | બદલી શકો | કંઈ ઉમેરી / બદલી ન શકે (હાજરી પણ નહીં) |

- Supervisor નો ખર્ચ એના પોતાના ખાતા ("… site cash") માં ગણાય છે. એને રોકડા આપો ત્યારે **+ → Transfer** (Darvin → એનું ખાતું). એ પાછા આપે ત્યારે ઊલટું Transfer.
- એના phone પર ખર્ચ tab ઉપર **"મારો હિસાબ"**: હાથ પર રોકડ = મળેલા advance − ખર્ચ. નવો advance આવે ત્યારે "₹… મળ્યા?" → **✔ હા, મળ્યા** — પછી "પૈસા મળ્યા જ નથી" જેવો વિવાદ ન રહે.
- અઠવાડિયે એક વાર (દા.ત. શનિવાર) એને **🧮 રોકડ ગણી** નોંધવાનું કહો: app ગણતરી મુજબની રકમ સાથે **ફરક** બતાવે છે.
- તમારે: રિપોર્ટ → **Supervisor ખાતાં** — દરેકની હાથ પરની રોકડ, સ્વીકાર બાકી advance, ગણતરીનો ફરક, ચકાસવાની entries. નામ દબાવો → પૂરો હિસાબ → **Share (WhatsApp)**.
- **✔ ચકાસવું:** ખર્ચ tab માં supervisor ની entry પર "ચકાસો" દેખાય છે. દિવસના મથાળે **✔ N ચકાસ્યા** દબાવો — એ દિવસની બધી ચકાસાઈ જાય (UNDO થઈ શકે). ચકાસેલી entry supervisor બદલી શકતો નથી.
- **હિસાબ બંધ:** Site edit → "હિસાબ બંધ તારીખ" (દા.ત. શનિવારે હિસાબ કર્યા પછી "ગઈકાલ સુધી"). એ તારીખ સુધીનું supervisor કંઈ બદલી શકતો નથી.
- **ઇતિહાસ:** કોઈપણ entry ખોલો → 🕘 — કોણે, ક્યારે, શું બદલ્યું (Sheet ના log માંથી).
- Access બંધ કરવા: Users → નામ → "ચાલુ" બંધ કરો અથવા Delete. Link ખોવાય તો "નવી link" (જૂની તરત બંધ).
- મજૂરને supervisor ને દેખાડવા એનું **Site** ભરેલું હોવું જોઈએ.
- Supplier / મુકાદમ નાં **ફક્ત નામ** supervisor ને દેખાય છે (માલ કોની પાસેથી આવ્યો તે પસંદ કરવા) — phone નંબર, બાકી રકમ કે ખાતું નહીં.
- Supervisor ની પોતાની entry માં તમે પછીથી રકમ ભરો કે સુધારો તો એ રકમ એને એની એ entry માં દેખાશે.
- Supervisor ની entry cloud એ ન સ્વીકારી હોય (દા.ત. તારીખ જૂની, site બંધ) તો એના phone માં એ entry લાલ નિશાની સાથે રહે છે અને તમારા હિસાબમાં આવતી નથી. એ સુધારીને ફરી save કરે એટલે જાય છે.

---

## માલ આવક (દરેક ગાડી)

+ → **માલ આવ્યો** → માલ (સિમેન્ટ, સળિયા, રેતી, કપચી, ઈંટ, RMC…) → જથ્થો → ગાડી નંબર · ચલણ નંબર → (રેતી/કપચી/મુરમ માટે) રોયલ્ટી પાસ → કાંટા પાવતી → માલ બરાબર? → Save.

| App જાતે શું કરે | કેમ |
|---|---|
| સળિયા: diameter પ્રમાણે નંગ × 12 m × IS 1786 વજન = ગણતરી વજન; કાંટાના ચોખ્ખા વજન સાથે સરખાવે (છૂટ ±7% / ±5% / ±3%) | ઓછો માલ પકડાય |
| કાંટો: ભરેલું − ખાલી = ચોખ્ખું | હાથે ગણતરીની ભૂલ નહીં |
| 1 brass = 100 cft = 2.832 m³; સિમેન્ટ થેલી × 50 kg | એકમની ગૂંચ નહીં |
| એ જ પાર્ટીનો એ જ ચલણ નંબર ફરી આવે તો Save પહેલાં ચેતવણી; એ જ ગાડી એ જ દિવસે ફરી આવે તો "બીજો ફેરો?" | એક ચલણનું બે વાર બિલ ન થાય |
| રિપોર્ટ → **માલ રજિસ્ટર**: માલ પ્રમાણે અને પાર્ટી પ્રમાણે કુલ, અને ⚠ યાદી (ડુપ્લિકેટ ચલણ, વજન ફરક, રોયલ્ટી નથી, માલ બરાબર નથી) | Supplier ના બિલ સાથે મેળવવા |

Google Sheet માં **Material** tab માં દરેક ગાડીની એક line બને છે (ચલણ "0045" જેવો જ રહે છે). Excel export માં પણ Material sheet છે.

## Client RA બિલ (આવક)

+ → **આવક** → **+ RA બિલ / કપાત** → RA નં., Gross, કપાત (TDS, GST-TDS, Retention / SD, Royalty, બીજી) → રકમ ખાલી રાખો તો ચોખ્ખા આપોઆપ નોંધાય. Retention પાછું મળે ત્યારે આવક entry માં "Retention / SD પાછું મળ્યું" ટિક કરો.
પાર્ટી tab → client: Gross, ચોખ્ખા મળ્યા, કપાત, **Retention / SD બાકી**. રિપોર્ટ: આ FY ના TDS / GST-TDS (26AS સાથે મેળવવા).

## રોકડની income-tax ચેતવણી

Save કરતાં પહેલાં app ચેતવે છે (રોકતું નથી — બીજી વાર Save દબાવો તો નોંધાય):
- એક વ્યક્તિને એક દિવસમાં ₹10,000 થી વધુ રોકડ ચુકવણી → ખર્ચ માન્ય ન ગણાય (માલ-વાહક ગાડી ભાડામાં ₹35,000).
- ₹20,000 કે વધુ ઉછીના રોકડમાં લેવા / પાછા આપવા → એટલી જ રકમનો દંડ.
- એક વ્યક્તિ પાસેથી એક દિવસમાં ₹2 લાખ કે વધુ રોકડ લેવી → એટલી જ રકમનો દંડ.

Income-tax Act 2025 (1 April 2026 થી) માં રકમ એ જ છે, ફક્ત section નંબર બદલાયા છે. ચોક્કસ નિયમ CA પાસે ખાતરી કરો.

---

## Update

- **App:** નવી files repo માં upload કરો. App ખોલતાં "નવું version આવ્યું છે → UPDATE" દેખાશે.
- Cloud screen માં "Sheet script v…" દેખાય છે; app કરતાં જૂનો હોય તો ત્યાં ⚠ આવે — ત્યારે Code.gs update કરો.
- **Backend (Code.gs):** Apps Script માં નવો code paste → Save → **Deploy → Manage deployments → ✏ Edit → Version: New version → Deploy**. *"New deployment" ક્યારેય નહીં* — URL બદલાઈ જશે અને બધા devices માં ફરી નાખવો પડશે.

## Backup અને મુશ્કેલી વખતે

- Sheet પોતે જ backup છે: **File → Version history**. મહિને એક વાર **File → Download → Excel** પણ લઈ લો.
- App: ⋮ → Backup → JSON / Excel.
- Sync અટકે (⚠) તો પણ entry ચાલુ રાખો — બધું phone માં સલામત રહે છે, net/cloud પાછું આવે એટલે જાય છે.
- Sheet ના `_m`, `_tx`, `_att` (છુપાવેલા) tabs અસલ data છે — edit / delete ન કરો. Transactions, Material, Attendance વગેરે tabs ફક્ત વાંચવા માટે છે; ત્યાંનો ફેરફાર app માં જતો નથી. (તાજા કરવા: Sheet menu **CONVEX_TRACKER → Readable tabs હમણાં update કરો**.)
- Owner key કે owner link ખોટા હાથમાં જાય: Sheet → menu **CONVEX_TRACKER → નવી owner key બનાવો**, પછી તમારા devices માં નવી key નાખો.
- Setup વખતે owner key Execution log માં દેખાય છે અને થોડા દિવસ તમારા Google account ના log માં રહે છે. Sheet ને ક્યારેય કોઈ સાથે *edit* access થી share કરવાના હો તો પહેલા menu થી નવી owner key બનાવી લો (menu થી બનેલી key ક્યાંય log થતી નથી).
- Phone બદલો / app data clear થાય: નવા phone માં link ખોલી Cloud જોડો — બધું Sheet માંથી પાછું આવે છે.
- Supervisor નો phone ખોવાય: Users → એનું નામ → **નવી link** (જૂની તરત બંધ). એ phone પર sync ન થયેલી entries ગઈ ગણો.
- Supervisor કામ છોડે: પહેલાં એનો હિસાબ (Supervisor ખાતાં → નામ → Share) કરીને હાથ પરની રોકડ પાછી લો (Transfer), પછી Users → "ચાલુ" બંધ.

## જાણીતી મર્યાદાઓ

- તમારા પોતાના બે device (phone + laptop) પર એક જ entry એકસાથે બદલો તો પાછળથી કરેલો ફેરફાર રહે છે.
- Phone નું storage બગડે / ભરાઈ જાય તો app ઉપર "⚠ save થતું નથી" બતાવે છે — એ વખતે net ચાલુ રાખો અને app બંધ ન કરો, જેથી entries cloud માં જતી રહે.
- App એક phone માં બે જગ્યાએ (Chrome tab + home-screen app) ખુલ્લું હોય તો છેલ્લે ખોલેલું ચાલે છે; જૂનામાં "અહીં વાપરો" બટન આવે છે.
- એક મજૂરની એક દિવસની હાજરી એક જ site પર ગણાય છે.
- Supervisor ના phone માં છેલ્લા ~2 મહિનાનો જ data રહે છે.
- Bill / ચલણ ના photo નથી (ચલણ નંબર લખો; photo WhatsApp group માં મોકલો).
- પહેલી sync call ધીમી હોઈ શકે (Apps Script ~10 સેકન્ડ સુધી); entry પર તેની અસર નથી.
- Google "Anyone" web app ની નીતિ કે free quota બદલે તો sync અટકી શકે; device અને Sheet નો data સલામત રહે.
- GST / TDS / income-tax ના ચોપડા આ app નથી — તે CA પાસે અલગ રાખો.
- `https://<username>.github.io` પરની તમારી બધી Pages sites browser માં એક જ "origin" ગણાય છે. એ જ account ની બીજી Pages site પરનો code આ app નો device data (key સહિત) વાંચી શકે. તેથી એ account પર અજાણ્યા code વાળી Pages site ન રાખો; શંકા હોય તો આ app માટે અલગ GitHub account અથવા Cloudflare Pages વાપરો.

## Developer

```
python3 dev/build.py           # dev/src → site files (repo root layout is produced in dev/dist)
node dev/test/backend.test.js  # server permission + sync logic against mocked Google services
node dev/test/v11.test.js      # v1.1 rules: supervisor cash, material details, checks, closed days, history
node dev/test/e2e.js           # owner phone + supervisor phone, needs Playwright
node dev/test/e2e-v11.js       # v1.1 flows on two phones
```

Excel export uses SheetJS (`xlsx.full.min.js`, Apache-2.0, see `xlsx.LICENSE.txt`). QR codes use qrcode-generator by Kazuhiko Arase (`qrcode.js`, MIT, see `qrcode.LICENSE.txt`).
