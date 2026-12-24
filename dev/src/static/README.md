# CONVEX_TRACKER

સાઇટ હિસાબ — construction site નો પૈસાનો હિસાબ — ખર્ચ, આવક, માલ, મજૂર હાજરી, ઉપાડ, પાર્ટી ખાતાં, ઉછીના — phone અને laptop પર.

- **App** તમારા device પર install થાય છે (PWA) અને net વગર પણ ખુલે છે. Entry પહેલા device માં save થાય છે.
- **Data** તમારી પોતાની **Google Sheet** માં sync થાય છે (તમારા Google account ની Apps Script મારફતે). કોઈ server નથી, કોઈ subscription નથી.
- **Owner ફક્ત તમે.** બીજા દરેક (partner, manager, supervisor) ને તમે જ access આપો છો: કઈ site અને શું કરી શકે (દરેક કામનું અલગ ✓). એને ફક્ત એ જ દેખાય; બાકીનો હિસાબ એના phone સુધી જતો જ નથી — આ નિયમ Sheet ની script માં લાગુ થાય છે, ફક્ત app માં છુપાવેલો નથી.
- **એક જ "+"** — હાજરી, ખર્ચ, માલ, ઉપાડ / ખર્ચી, માપ બિલ, ચૂકવણી, આવક, ઉછીના, Transfer: બધી entry એક જ બટનથી. Site પસંદ કરેલી હોય તો ફરી પૂછતું નથી.
- **ઉપર હંમેશા:** Convex Build નો logo, આજનો વાર અને આખી તારીખ, અને seconds સાથેની ચાલુ ઘડિયાળ (દા.ત. `Monday, 14 December 2026` · `10:37:05 PM`) — form ખુલ્લું હોય ત્યારે પણ. એની નીચેની પટ્ટીમાં site, sync ની સ્થિતિ અને **છેલ્લું sync ક્યારે થયું**, **A4** અને Settings.
- **A4:** જે screen પર હો એ A4 પાના પર — જુઓ, print કરો, કે PDF બનાવો (નીચે "A4 — જુઓ / Print / PDF").
- **App icon (1.5.3 થી):** brand kit (18 Dec 2026) નો App Icon — સફેદ seal જેવો આકાર, એમાં X અને teal લીટી. Install થયેલી app નો icon Chrome ના app update સાથે બદલાય (phone charging માં અને Wi-Fi પર); Chrome પૂછે તો OK / Update.
- **App shortcuts (1.5.3 થી):** home screen પર app ના icon ઉપર long-press કરો → **નવો ખર્ચ**, **આજની હાજરી**, **માલ આવ્યો**, **ચકાસવાની entries**. કોઈ પણ shortcut ને ખેંચીને home screen પર અલગ icon તરીકે મૂકી શકાય. જેને જે કામની છૂટ ન હોય એનું shortcut app સામાન્ય રીતે ખોલે અને કારણ લખે; "ચકાસવાની entries" ફક્ત owner માટે (બીજાને પોતાની entries દેખાય). Shortcut કંઈ save કરતું નથી — form ખૂલે અને Save ની રાહ જુએ. Install થયેલી app માં shortcuts Chrome ના app update સાથે આવે (phone charging માં અને Wi-Fi પર હોય ત્યારે; એક દિવસ સુધી લાગી શકે).
- **App ખૂલે ત્યારે (1.5.4 થી):** Android બતાવે એ X ત્યાંથી જ મોટો થઈને આખી screen જેટલો થાય, teal લીટી આખી screen પર, પછી Convex Build નો logo, **CONVEX_TRACKER** અને **by DARVIN** — વારાફરતી, વચ્ચે. દિવસમાં પહેલી વાર (અને update પછી પહેલી વાર) 3.3 સેકન્ડ, એ જ દિવસે ફરી ખોલો ત્યારે 1 સેકન્ડ; screen પર tap કરો તો સીધી app. Shortcut કે link થી ખોલો, કે browser માં ખોલો, ત્યારે આવે નહીં. Phone માં "animation બંધ" હોય તો હલનચલન વગર.
- **હાજરી (1.5.4 થી):** ગેંગના પાના પર **↺ ગઈ વખત જેવી** — છેલ્લા ભરેલા દિવસે જેની જેવી હાજરી હતી (P, ½, 1½, 2) એવી જ ભરાય; OT કલાક નહીં, ભરેલી હાજરી બદલાય નહીં, UNDO થાય. "બધા" tab પરથી બધી ગેંગ એક tap માં ભરવાનું બટન નથી — દરેક ગેંગ એના પાના પર, નામ જોઈને. ગણતરીવાળી ગેંગ: **↺ ગઈ વખત જેટલા** (છેલ્લા મહિનામાં છેલ્લો દિવસ જે દિવસે માણસ હતા). ઉપાડ કમાણી કરતાં વધારે હોય ત્યાં "વધારે અપાયા ₹…".
- **મહિનાનું પત્રક (1.5.4 થી):** ગેંગ પ્રમાણે — દરેક ગેંગનું મથાળું, એના મજૂર, પછી ગેંગ ખાતું; ગેંગ વગરના છેલ્લે. એ જ ક્રમ screen, A4 અને Excel (નવો "Gang" કોલમ) માં.
- **PDF માં શું બતાવવું (1.5.4 થી):** A4 માં પાનાની ઉપર — કઈ ગેંગ, દરેક મજૂરની લાઇન કે ગેંગ દીઠ એક, પૈસા કે ફક્ત હાજરી, ગયા મહિના સુધીનું બાકી, ઉપરના સરવાળા, નોંધ, સહીની જગ્યા (દરેક પાનામાં એને લાગુ પડે એ). Tick બદલો એટલે નીચેનું પાનું તરત બદલાય; જે દેખાય એ જ print / PDF થાય. Tick phone યાદ રાખે (ગેંગ નહીં).
- **OT સિંગલ, દોઢી કે ડબલ (1.6.3 થી):** OT કેવી રીતે ગણવી એ entry વખતે, ગેંગ દીઠ કે આખી app માટે પસંદ થાય, અને જ્યાં OT દેખાય ત્યાં કેવી રીતે ગણાઈ એ પણ લખાય ("4 ક. ડબલ = 1 હાજરી"). નીચે "OT કેવી રીતે ગણવી" જુઓ.
- **મુનિમજી (1.6.0 થી):** દરેક screen પર નીચે જમણે ગોળ બટન. બોલો કે લખો ("ડીઝલ 2000", "કાળુને 5000 ઉપાડ", "રેતી 5 બ્રાસ આવી", "કોના કેટલા બાકી?") — નીચે "મુનિમજી" જુઓ. App ખૂલે ત્યારે logo, **CONVEX_TRACKER** અને "by Darvin" સાથે એ આવકાર આપે (5.5 સેકન્ડ, tap કરો તો સીધી app); એનો આવકાર બંધ કરો તો ઉપરનું 1.5.4 નું opening પાછું આવે.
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

## Users — partner / manager / supervisor

⋮ → **Users** → **+ નવો user** → નામ, site(s), **શું કરી શકે** → Save → QR code દેખાશે: એ એના phone ના camera થી scan કરે (અથવા **મોકલો (Share)** થી link WhatsApp કરો). એ link પોતાના phone ના Chrome માં ખોલી "જોડો" દબાવે, પછી Add to Home screen.

**શું કરી શકે** — દરેકનું અલગ ✓ (નવા user માં પહેલેથી Supervisor જેટલું; Manager તમે નક્કી કરો ત્યારે જ):

| ✓ | શું મળે |
|---|---|
| હાજરી, ગેંગ અને મજૂર | હાજરી ભરે, ગેંગ / મજૂર ઉમેરે (ભાવ દેખાય નહીં) |
| ખર્ચ | પોતાના ખાતામાંથી ખર્ચ |
| માલ આવ્યો | માલની ગાડી, ચલણ, વજન… |
| ઉપાડ / મજૂર હિસાબ | ઉપાડ, ખર્ચી, હિસાબ ચૂકવ્યો, માપ બિલ — અને એ માટે ભાવ / બાકી દેખાય |
| પાર્ટીને ચૂકવણી | supplier / મુકાદમને ચૂકવ્યા |
| આવક (RA બિલ) | client નું RA બિલ, કપાત |
| એની sites નો રિપોર્ટ | એની sites ના બધાની entry, રિપોર્ટ (તમારી રોકડ ગણતરી નહીં — ફક્ત એના પોતાના ખાતાની) |
| ઉછીના — પોતે લીધા / આપ્યા (1.5 થી) | site માટે એણે પોતે લીધા / આપ્યા એ ઉછીના અને એણે ચૂકવેલું વ્યાજ — પોતાના ધીરનાર સાથે. **તમારા ઉછીના, તમારા ધીરનાર કે તમારું વ્યાજ એને ક્યારેય દેખાતું નથી**; તમને એનું બધું દેખાય ("✍ એનું નામ") |

**Supervisor** બટન = હાજરી + ખર્ચ + માલ. **Manager** બટન = પહેલા સાત (ફક્ત એની sites; Transfer, બીજી sites ક્યારેય નહીં). ઉછીના નો ✓ અલગથી, જેને આપવો હોય એને જ.

- દરેક user નું **પોતાનું ખાતું** આપમેળે બને છે (એના નામે). **"કોણે આપ્યા"** માં તમે અને એ site નો access હોય એ users જ દેખાય — બીજી site નો કોઈ નહીં.

| | Owner | Supervisor |
|---|---|---|
| Sites | બધી | ફક્ત આપેલી |
| ખર્ચ entry | બધી જુએ / કરે | ફક્ત પોતાની કરે અને જુએ |
| માલ આવ્યો (માલ, નંગ, વજન, ગાડી નંબર, ચલણ, રોયલ્ટી, કાંટો, સળિયા diameter પ્રમાણે, માલ બરાબર?) | ✔ | છૂટ હોય તો; રકમ ખાલી રાખી શકે — owner પછી ભરે |
| પોતાનો હિસાબ: મળેલા advance, ખર્ચ, હાથ પર રોકડ | બધા supervisors નો (રિપોર્ટ) | ફક્ત પોતાનો; advance "મળ્યા ✔" કરે, રોકડ ગણી નોંધે |
| હાજરી, ગેંગ, મજૂર ઉમેરવા | ✔ | ✓ હોય તો; bhav દેખાય નહીં, owner નક્કી કરે |
| ઉપાડ, ખર્ચી, હિસાબ, માપ બિલ | ✔ | ફક્ત ✓ આપો તો |
| પાર્ટીને ચૂકવણી, આવક (RA), એની sites નો રિપોર્ટ | ✔ | ફક્ત ✓ આપો તો (Manager) |
| ઉછીના | બધા (પોતાના + users ના) | ✓ હોય તો ફક્ત પોતે નોંધેલા; તમારા ક્યારેય નહીં |
| Transfer, બીજી sites, Excel, Settings | ✔ | ✘ — phone સુધી પહોંચતું નથી |
| જૂની તારીખ | ગમે તે | તમે નક્કી કરેલા દિવસ સુધી (default 7). Entry કરી તે દિવસથી ગણાય — site પર net ન હોય અને phone ને થોડા દિવસ પછી net મળે તો પણ entry જાય છે |
| તમે બદલેલી entry | — | એના phone એ તમારો ફેરફાર જોયો ન હોય ત્યાં સુધી એ તેના પર લખી શકતો નથી: તમારી વિગત એના phone માં આવે છે, પછી જોઈતું હોય તો ફરી સુધારે |
| બંધ (closed) કરેલી site | ✔ | entry / સુધારો બંધ |
| તમે ✔ ચકાસેલી entry | બદલી શકો | બદલી / delete ન કરી શકે |
| "હિસાબ બંધ તારીખ" સુધીના દિવસ | બદલી શકો | કંઈ ઉમેરી / બદલી ન શકે (હાજરી પણ નહીં) |

- Supervisor નો ખર્ચ એના પોતાના ખાતા (એના નામે) માં ગણાય છે. એને રોકડા આપો ત્યારે **+ → Transfer** (Darvin → એનું ખાતું). એ પાછા આપે ત્યારે ઊલટું Transfer.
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

## હાજરી — કામ → ગેંગ

હાજરી tab માં ઉપર **બે લાઇન tabs**: પહેલી = કામ (સેન્ટિંગ, ભરાઈ, ચણતર… — જે કામની ગેંગ હોય એ જ), બીજી = એ કામના ઠેકેદારની ગેંગ (દા.ત. સેન્ટિંગ → મનુભાઈ · વિનોદ), દરેક સાથે એ દિવસની હાજરી. **બધા** = આખી site નો સારાંશ.

**+ ગેંગ** → નામ, કામ, અને:

| | વિકલ્પ |
|---|---|
| હાજરી કેવી રીતે | **નામથી** (દરેક મજૂર A / ½ / P / 1½ / 2) કે **ગણતરીથી** (કારીગર 3, મજૂર 5, બાઈ 2 — દરેકનો ભાવ) |
| ઉપાડ / હિસાબ કોને | **ઠેકેદારને** (ગેંગનું એક ખાતું) કે **દરેક મજૂરને અલગ** |
| હિસાબ કેવી રીતે | **હાજરી પ્રમાણે** (હાજરી × ભાવ) કે **માપ પ્રમાણે ઠેકો** (sqft × ભાવ) |

બનાવ્યા પછી પણ ✏ થી બદલી શકાય (જૂની હાજરી એમની એમ રહે).

- **એક દિવસે એક જ રીત (1.4.1 થી):** ગેંગની કોઈ દિવસની હાજરી નામથી ભરેલી હોય તો એ દિવસે ગણતરીથી નહીં ઉમેરાય (અને ઊલટું) — બંને રીતે ભરાય તો એ દિવસ બે વાર ગણાતો હતો. ગેંગની રીત દિવસની વચ્ચે બદલો તો app પૂછે છે અને એક tap થી બીજી રીતની હાજરી કાઢે છે (Recently deleted માં રહે). બે phone પરથી બંને રીતે ભરાઈ જાય તો ગેંગ પાના પર ⚠ સાથે એ જ બટન આવે.
- **આવતી તારીખની હાજરી:** આજ પછીના દિવસે પહેલી વાર tap કરો તો એક વાર પૂછે છે ("હા" પછી એ દિવસ માટે નહીં પૂછે). ભૂલથી › થી આગળનો દિવસ ખૂલ્યો હોય તો "↩ આજે જાઓ".

- **OT:** "OT ક." દબાવી કલાક લખો — 8 કલાક = 1 હાજરી (Settings માં બદલી શકાય). દા.ત. ½ + 4 કલાક = 1 હાજરી. ગણતરી વાળી ગેંગમાં બધાના મળીને કલાક (2 જણ × 3 કલાક = 6). સિંગલ, દોઢી કે ડબલ: નીચે "OT કેવી રીતે ગણવી".
- **ન ભરી હોય એ ગેરહાજર (A)** ગણાય — "ભરવાની બાકી" જેવું કંઈ પૂછતું નથી. ✓ બધા P / ✓ ગઈ વખત જેટલા એક tap માં.
- ગેંગ વગરના મજૂર "ગેંગ વગરના" tab માં. Site પર એક પણ ગેંગ ન હોય તો સીધા દેખાય.
- મજૂરને બીજી ગેંગમાં ખસેડો તો એની જૂની હાજરી / ઉપાડ પણ નવી ગેંગના હિસાબમાં જાય — app એક વાર પૂછે છે. મજૂર ખરેખર બીજા ઠેકેદાર પાસે ગયો હોય તો જૂનાને બંધ કરી નવો ઉમેરો.

### OT કેવી રીતે ગણવી (1.6.3 થી)

| રીત | 8 કલાક = 1 હાજરી હોય ત્યારે 4 કલાક OT |
|---|---|
| **સિંગલ** (પહેલાં જેવું) | 0.5 હાજરી |
| **દોઢી** | 0.75 હાજરી |
| **ડબલ** | 1 હાજરી |
| **બીજું** → કલાક × તમારો આંકડો (દા.ત. 2.5) | 1.25 હાજરી |
| **બીજું** → અડધી / આખી હાજરી (ફક્ત નામ વાળી ગેંગ) | કલાક ગમે તેટલા હોય, ½ કે 1 હાજરી |

- **એક entry માટે:** "OT ક." દબાવો → કલાક લખો → રીત દબાવો. નીચે ગણતરી તરત દેખાય. "હવેથી OT આ જ રીતે ગણવી" ચાલુ કરો તો એ ગેંગનો નિયમ પણ બને.
- **ગેંગ માટે:** હાજરી → ગેંગ → **OT: સિંગલ** બટન → રીત પસંદ કરો → Save. એ ગેંગની નવી OT એ જ રીતે આવે.
- **આખી app માટે:** Settings → "OT ગણવાની રીત". પોતાની રીત રાખેલી ગેંગ એમાં નહીં આવે.
- **પહેલાં ભરેલી OT એની જાતે ક્યારેય બદલાતી નથી** — દરેક entry સાથે એની રીત સચવાય છે. ફરી ગણવી હોય તો એ જ form માં "પહેલાં ભરેલી OT": આ મહિનાથી / છેલ્લા હિસાબ પછીથી / શરૂઆતથી / તારીખથી. કેટલી entry, હાજરી અને મજૂરી કેટલી બદલાશે એ પહેલાં દેખાય, પછી Save; UNDO થાય.
- **ક્યાં દેખાય:** હાજરીની લાઇન, મહિનાનું પત્રક, મજૂરનું પાનું, રિપોર્ટ → મજૂરી ("OT કેવી રીતે ગણાઈ"), A4 પાનાં અને Excel (OT કલાક, રીત, OT ની હાજરી).
- **Supervisor** ફક્ત કલાક લખે; રીત માલિક નક્કી કરે. Sheet script 1.6.3 થી એની OT સીધી તમારા નિયમ પ્રમાણે ગણાય. જૂની script હોય તો સિંગલ આવે, અને નિયમ જુદો હોય તો ગેંગના પાના પર **⚠ N સિંગલ** દેખાય: એ દબાવી એક Save થી બધી નિયમ પ્રમાણે ગણાય. એના phone માં અને Sheet ના Attendance tab માં ભરેલા કલાક અને રીત દેખાય ("OT 4 ક. ડબલ = 1 હાજરી"); જૂની script સાથે ગણાયેલા કલાક (8).
- "1 હાજરી = કેટલા કલાક" બદલો તો રીત એ જ રહે, હાજરી નવા કલાક પ્રમાણે ગણાય.
- માપ પ્રમાણે ચૂકવાતા દિવસે OT ની રીત ફક્ત સરખામણીનો આંકડો બદલે; ચૂકવવાની રકમ નહીં.

### ઠેકો માપ પ્રમાણે (માપ બિલ) — double નહીં

સેન્ટિંગ જેવો ઠેકો sqft પ્રમાણે ચૂકવાતો હોય: ગેંગ → હિસાબ **માપ પ્રમાણે ઠેકો**. પછી ગેંગ પાના પર **+ માપ બિલ** (કે + → માપ બિલ): માપ × ભાવ = રકમ (રોકડ નથી જતી — ઠેકેદારની કમાણી નોંધાય). સાથે હાજરી, ખર્ચી, ઉપાડ પણ નોંધતા રહો.

- ગેંગ પાના પર **બંને આંકડા સામે**: "માપ પ્રમાણે ₹… · હાજરી પ્રમાણે થાય ₹…". ઠેકેદારને ભાવમાં નુકસાન હોય તો app કહે છે.
- **બાકીમાં એક જ ગણાય:** જે દિવસે જે રીત ચાલુ હોય એ જ — માપ વાળા દિવસે હાજરીની રકમ ફક્ત સરખામણી, હાજરી વાળા દિવસે માપ બિલ ફક્ત સરખામણી ("ફક્ત સરખામણી" લખેલું દેખાય).
- રીત બદલો ત્યારે **ક્યારથી**: **શરૂઆતથી** (આખો હિસાબ નવી રીતે — દા.ત. નુકસાન હોય તો આખો હિસાબ હાજરી પ્રમાણે), **આજથી**, કે કોઈ પણ **તારીખથી** (એ તારીખ પહેલાંના દિવસ જેમ હતા તેમ).
- માપ ના unit: sqft, sqm, rmt, cum, cft, **MT / kg** (સળિયાનો ઠેકો વજન પ્રમાણે), નંગ, કામ.
- કામ પૂરું થાય એટલે ગેંગ ✏ → "ગેંગ ચાલુ છે" બંધ કરો: હિસાબ એમનો એમ રહે છે. જૂના દિવસે (જે દિવસે એણે કામ કર્યું) હાજરી tab માં એ ગેંગ દેખાય છે, અને "બંધ ગેંગ" માંથી ગમે ત્યારે ખોલી શકાય.

### બીજા tabs

- **ખર્ચ:** પહેલી લાઇન = પ્રકાર (ખર્ચ, માલ, મજૂરી, ચૂકવણી, આવક, ઉછીના, બીજું), બીજી = category / માલ / ગેંગ / પાર્ટી.
- **ઉપર "બધી sites" પસંદ હોય** (અને એક કરતાં વધુ site હોય) ત્યારે નવી entry Site પૂછે છે — પહેલાં યાદીની પહેલી site ચૂપચાપ લેતી. મજૂરીના પૈસા એ મજૂર / ગેંગની site ના જ; ઉછીના, transfer, opening site વગર ચાલે.
- **પાર્ટી:** supplier, મુકાદમ, client, ઉછીના — અલગ tabs.
- **રિપોર્ટ:** સારાંશ · પૈસા / રોજમેળ · મજૂરી (દરેક ગેંગ એક લાઇન) · માલ · પાર્ટી · RA / TDS.
- **મારી મૂડી** (રિપોર્ટ → સારાંશ, owner ને જ): Cash, Bank (UPI સહિત) અને કુલ — દરેકમાં તમારા ખાતામાંથી **ગયા** − એમાં **આવ્યા** (ઉછીના, આવક, પાછા મળ્યા). આવ્યા વધારે હોય તો "ખાતામાં બાકી" લખાય. Supervisor ને આપેલા ગયા માં, એણે પાછા આપેલા આવ્યા માં; તમારા Cash ↔ Bank ફેરબદલી કુલ માં ગણાતી નથી. "પૈસા ક્યાં છે" table માં તમારું ખાતું શૂન્યથી નીચે હોય તો લાલ − ને બદલે "મૂડીમાંથી ₹…" લખાય.
- **Settings:** 1 હાજરી = કેટલા કલાક, OT ગણવાની રીત, કામના પ્રકાર (નામ બદલો / નવું ઉમેરો), ઉપાડ limit.

Google Sheet માં **Gangs** tab (દરેક ગેંગ, રીત, ઠેકેદાર, ભાવ) અને **Attendance** tab માં OT, ગણતરી, કુલ હાજરી, કમાણી — માપ વાળા દિવસે "ગણાતું નથી" લખેલું. Excel export માં પણ Gangs sheet. Excel ની દરેક રકમ પૈસા સુધી ચોક્કસ છે — કોઈ column નો સરવાળો app ના કુલ જેટલો જ આવે.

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

### ભાવ નક્કી ન હોય ત્યારે: ફેરા જથ્થાથી, પછી એક બિલ (1.5 થી)

રેતી, કપચી, સિમેન્ટ ઉધારમાં અને ભાવ પછી નક્કી થાય એવું હોય:

1. **દરેક ફેરો:** + → **માલ આવ્યો** → માલ, જથ્થો, પાર્ટી, ગાડી / ચલણ → **રકમ ખાલી રાખો** → Save. (Supervisor પણ નોંધી શકે.)
2. **બિલ આવે ત્યારે** (મહિને કે ભાવ નક્કી થાય ત્યારે): પાર્ટી ખોલો → **+ બિલ આવ્યું** → site, બિલ નંબર, તારીખ, **બિલની કુલ રકમ (GST સાથે)**. નીચે એ site ના બિલ બાકી ફેરા ✔ સાથે દેખાય — જે ફેરા આ બિલમાં નથી એનો ✔ કાઢો (કે "થી / સુધી" તારીખ લખો).
3. **જથ્થો મેળવો:** "Site પર" = ફેરાનો કુલ જથ્થો; "બિલમાં" ખાનામાં બિલનો જથ્થો લખો — ફરક તરત દેખાય (+ = બિલમાં વધારે). ફરક હોય તો Save પહેલાં એક વાર પૂછે.
4. Save: પાર્ટીના ખાતામાં **બિલની રકમ એક વાર** "આપવાના બાકી" માં ઉમેરાય. ફેરા "બિલ X માં" દેખાય; એના પર રકમ લખી શકાતી નથી (બે વાર ન ગણાય), અને supervisor એને બદલી શકતો નથી.

- બિલ બે sites નું હોય તો દરેક site માટે અલગ "+ બિલ આવ્યું" (એ site ના ફેરા અને એ site ની રકમ, બિલ નંબર એ જ).
- બિલ ખોટું નોંધાયું તો બિલ ખોલી ફેરા બદલો કે Delete — એના ફેરા ફરી "બિલ બાકી" માં આવે.

**પાર્ટી → બિલ / ચૂકવણી:** બે યાદી — **બિલ આવ્યું, ચૂકવણી બાકી** (કોને કેટલા આપવાના, છેલ્લું બિલ) અને **માલ આવ્યો, બિલ બાકી** (કોનો કેટલો માલ, કેટલા ફેરા, કઈ તારીખથી કઈ સુધી, કઈ site) — ત્યાંથી સીધું "+ બિલ આવ્યું".

## Client RA બિલ (આવક)

+ → **આવક** → **+ RA બિલ / કપાત** → RA નં., Gross, કપાત (TDS, GST-TDS, Retention / SD, Royalty, બીજી) → રકમ ખાલી રાખો તો ચોખ્ખા આપોઆપ નોંધાય. RA માંથી કપાયેલું retention પાછું મળે ત્યારે આવક entry માં "Retention / SD પાછું મળ્યું" ટિક કરો.
### ઉછીના અને વ્યાજ (1.5 થી)

- ઉછીના લીધા / પાછા આપ્યા / આપ્યા / પાછા મળ્યા **કોઈ site ના નથી** — site ના ખર્ચ tab કે site ના આંકડામાં ક્યારેય નહીં; હિસાબ ધીરનારના ખાતામાં (પાર્ટી → ઉછીના). 1.5 પહેલાં site સાથે નોંધાયેલા ઉછીના પણ site માં ગણાતા નથી.
- **વ્યાજ** site ના ખર્ચમાંથી: ધીરનાર ખોલો → **+ વ્યાજ ચૂકવ્યું** (category "વ્યાજ (ઉછીના)", site પસંદ કરો). એ site નો ખર્ચ ગણાય, અને ધીરનારના ખાતામાં "વ્યાજ ચૂકવ્યું ₹…" દેખાય — ઉછીનાની બાકીમાં નહીં.

પાર્ટી tab → client: Gross, ચોખ્ખા મળ્યા, કપાત, **Retention (RA કપાત) બાકી**. રિપોર્ટ: ઉપર પસંદ કરેલા મહિનાના FY ના TDS / GST-TDS (26AS સાથે મેળવવા) — ગયા વર્ષનો TDS જોવા એ વર્ષનો કોઈ મહિનો (દા.ત. March) પસંદ કરો.
એક site નો રિપોર્ટ: Retention, ડિપોઝિટ અને TDS એ site ના જ; પાર્ટી બાકી અને ઉછીના આખા ધંધાના — એક કરતાં વધુ site હોય તો ત્યાં "(બધી sites)" લખેલું આવે.

### ડિપોઝિટ (EMD / Security Deposit / FDR) — ખર્ચ નહીં, આવક નહીં

ટેન્ડર વખતે EMD કે કામ મળે ત્યારે SD / FDR **જાતે ભરેલા** હોય: + → **ડિપોઝિટ (EMD / SD)** → પ્રકાર, client, રકમ, ક્યાંથી (Bank…). પાછી મળે ત્યારે એ જ form માં **ડિપોઝિટ પાછી મળી**. પૈસા ખાતામાંથી ઘટે / વધે, પણ ખર્ચ કે આવકમાં ગણાતા નથી — રિપોર્ટ અને client ના ખાતામાં **"ડિપોઝિટ પાછી લેવાની"** દેખાય છે. (RA બિલમાંથી client કાપે એ retention ઉપર RA ની કપાતમાં જ લખો.)

## રોકડની income-tax ચેતવણી

Save કરતાં પહેલાં app ચેતવે છે (રોકતું નથી — બીજી વાર Save દબાવો તો નોંધાય):
- એક વ્યક્તિને એક દિવસમાં ₹10,000 થી વધુ રોકડ ચુકવણી → ખર્ચ માન્ય ન ગણાય (માલ-વાહક ગાડી ભાડામાં ₹35,000).
- ₹20,000 કે વધુ ઉછીના રોકડમાં લેવા / પાછા આપવા → એટલી જ રકમનો દંડ.
- એક વ્યક્તિ પાસેથી એક દિવસમાં ₹2 લાખ કે વધુ રોકડ લેવી → એટલી જ રકમનો દંડ.

Income-tax Act 2025 (1 April 2026 થી) માં રકમ એ જ છે, ફક્ત section નંબર બદલાયા છે. ચોક્કસ નિયમ CA પાસે ખાતરી કરો.

---

## A4 — જુઓ / Print / PDF

ઉપરની પટ્ટીમાં **A4** દબાવો: જે screen ખુલ્લી છે એનું પાનું A4 પર ગોઠવાઈને દેખાય છે (હિસાબ વાળી sheet — મજૂર ખાતું, supervisor હિસાબ — માં પણ ઉપર **A4** છે).

| ક્યાંથી | કયું પાનું |
|---|---|
| હાજરી | એ દિવસનું **હાજરી પત્રક** (દરેક નામ, A / ½ / P, OT, મજૂરી, સહીની જગ્યા) · **માસિક હાજરી પત્રક** (આડું A4; ગેંગ પ્રમાણે, દરેક ગેંગ નીચે ગયા મહિના સુધીનું અને કુલ બાકી) · ખુલ્લી ગેંગનું **ગેંગ ખાતું** (મહિના પ્રમાણે + દરેક ઉપાડ / હિસાબ / માપ બિલ) |
| ખર્ચ | **ખર્ચ યાદી** — એ જ સમયગાળો, tab અને શોધ; દિવસ પ્રમાણે |
| પાર્ટી | **પાર્ટી યાદી**, કે ખુલ્લી પાર્ટીનું **ખાતું** (જૂનાથી નવું, દરેક લાઇન પછી બાકી) |
| રિપોર્ટ | ખુલ્લો tab — સારાંશ, રોજમેળ, મજૂરી, માલ, પાર્ટી, RA / TDS |
| મજૂર / supervisor ની sheet | **મજૂર ખાતું** · **Supervisor હિસાબ** |

- **PDF માં શું બતાવવું** (પાનાની ઉપર, 1.5.4 થી) — print કે PDF પહેલાં: કઈ ગેંગ, દરેક મજૂરની લાઇન, પૈસા કે ફક્ત હાજરી, ગયા મહિના સુધીનું બાકી, ગેરહાજરના નામ, ભાવ-મજૂરી, સહી / નોંધ કોલમ, ઉપરના સરવાળા, નોંધ, સહીની જગ્યા — જે પાનાને લાગુ પડે એ. જે tick હોય એ જ પાનામાં; બદલો એટલે નીચે તરત દેખાય. આ ભાગ પોતે print થતો નથી.
- **Print / PDF સાચવો** — phone કે laptop નું પોતાનું print ખુલે છે; ત્યાં printer પસંદ કરો કે **Save as PDF** (સાચી PDF: અક્ષર અક્ષર જ રહે, મોટું કરો તોય ચોખ્ખું).
- **PDF મોકલો** — PDF file બનીને share થાય છે (WhatsApp, Drive…). આમાં દરેક પાનું ચોખ્ખું ચિત્ર હોય છે, જેથી ગુજરાતી અક્ષર બરાબર જોડાયેલા રહે.
- **મોટું** — પાનું પૂરા માપે; phone પર બે આંગળીથી પણ મોટું થાય.
- દરેક પાના પર: ઉપર ડાબે logo, જમણે પાનાનું નામ અને site, નીચે print ની તારીખ-સમય, સરનામું અને "Page 1 of 3". ચારે બાજુ 12 mm નો એક જ હાંસિયો; logo ની ઊભી લીટી, કોઠાની ધાર અને લખાણ એ જ હાંસિયા પર (માપીને, 0.05 mm ની અંદર).
- રકમ પૈસા સુધી ચોક્કસ છપાય છે (કોઈ column માં એક પણ રકમ પૈસા વાળી હોય તો આખા column માં `.00` દેખાય, જેથી દશાંશ એકબીજાની નીચે રહે). Screen પર એ જ રકમ રૂપિયામાં round દેખાય છે — આંકડો એક જ છે.

---

## મુનિમજી (1.6.0 થી)

- **Entry:** એક લીટી બોલો કે લખો → card માં શું સમજાયું એ દેખાય (રકમ શબ્દોમાં પણ) → ખૂટતું પૂછે → **Save** દબાવો ત્યારે જ entry થાય. Save વગર કંઈ નોંધાતું નથી, બોલવાથી પણ નહીં. ✎ દબાવો તો એ જ વિગત સાથે app નું પોતાનું form ખૂલે. Save પછી UNDO.
- જે entry બને એ app ના form થી બને એવી જ હોય — એટલે હિસાબ, બાકી, report, sync, Excel બધું પહેલાં જેવું જ.
- **સવાલ:** "અંબુજાના કેટલા બાકી?", "આ મહિને ડીઝલ કેટલું?", "ગઈકાલે કોણ આવ્યું?" — જવાબ app ના આંકડામાંથી.
- **બિલ આવ્યું:** ભાવ વગર નોંધેલા ફેરાનું બિલ આવે ત્યારે "બધા N નું ભેગું બિલ" પસંદ કરો — એ ફેરાનું એક બિલ નોંધાય (app ના "+ બિલ આવ્યું" જેવું જ).
- **આજનો હિસાબ પૂરો કરીએ:** હાજરી → ખર્ચ → માલ → રોકડ → કાલ. **તપાસ:** ડબલ entry, ખૂટતી હાજરી, વધારે ઉપાડ.
- **Office:** ટેન્ડર, BOQ, RA, પત્ર, તારીખો, રિમાઇન્ડર, પેઢીની વિગત — આ એની પોતાની નોંધ છે. Sheet script **1.6.0 થી** એ પણ Sheet માં સચવાય (છુપાવેલું `_mud` tab) અને તમારા બીજા device પર આપમેળે આવે. કોઈ supervisor / manager ને એ ક્યારેય જતી નથી; Transactions વગેરે tabs, બાકી કે report માં એ ગણાતી નથી. એની એક જ નોંધ બે device પર બદલો તો પાછળથી બદલેલી રહે. એક નોંધ 45,000 અક્ષર સુધી. Camera ના photo phone માં જ રહે છે (ફક્ત ગણતરી Sheet માં જાય). જૂની script હોય ત્યાં સુધી બધી નોંધ એ phone માં જ રહે; JSON backup માં બધી આવી જાય છે.
- **Supervisor** ના phone માં ફક્ત એક લીટીનું ખાનું: બોલે એટલે app નું form ભરાઈને ખૂલે, Save એ દબાવે. કોઈ આંકડો, બાકી કે જવાબ એને દેખાતો નથી.
- કોઈ AI, server કે subscription નથી: ગણતરી બધી phone માં જ. **Mic:** બોલો ત્યારે અવાજ લખાણ બનાવવા Chrome (Google) પાસે જાય છે; ન મોકલવું હોય તો લખો. જવાબ વાંચવાનો અવાજ phone માં ન હોય તો એ લખાણ પણ Google પાસે જાય ("વાત કરો" માં લખેલું દેખાય). બે વસ્તુ મરજીથી ચાલુ કરી શકાય (શરૂઆતમાં બંધ): પોતાની મફત AI key (photo, કે વાક્ય સાથે મજૂર, ગેંગ અને પાર્ટીનાં નામ Google ને જાય; ઉછીના આપનારનાં નહીં), અને સવારના message માટે પોતાની Apps Script (Telegram જોડો તો યાદી Telegram પાસેથી પણ જાય).
- **GETCO નું બિલ (1.6.4):** "GETCO RA-4 બિલ 850000 TDS 17000 retention 42500" બોલો તો ચોખ્ખા ₹7,90,500 એ પોતે ગણે અને card માં ગણતરી બતાવે. "બિલ 850000, મળ્યા 833000" બોલો તો પૂછે કે ₹17,000 શેમાં કપાયા. રકમ બિલની છે કે હાથમાં આવી એ નક્કી ન હોય તો પણ પૂછે. બિલ મૂક્યું કે પાસ થયું, પણ પૈસા ન આવ્યા હોય, તો entry નહીં. એટલું જ કહો કે "GETCO RA-4 બિલ 850000" તો પૂછે: પૈસા આવી ગયા, કે ફક્ત બિલ મૂક્યું?
- **એક સાથે ઘણી entry:** "હીરા હાજર 3 કલાક OT ડબલ, ડીઝલ 500 UPI અને જીવણ નથી આવ્યો" ના ત્રણ card બને. વચ્ચે "," , "અને" કે નવી લીટી હોય તો સૌથી સારું સમજે. દરેક card જોઈને Save કરો.
- **OT:** "હીરા 4 કલાક OT ડબલ", "દિનેશ દોઢી OT 3 કલાક" સમજે; રીત ન બોલો તો ગેંગના નિયમ પ્રમાણે, અને card માં ગણતરી દેખાય (1.6.3 થી).
  - 1.6.4 થી: "હીરા 2 કલાક OT ડબલ, રમીલા 3 કલાક OT દોઢી" માં દરેકની પોતાની રીત; "બંનેનો OT ડબલ" બંનેને લાગે; "આખો / અડધો દિવસ 2 કલાક OT" માં દિવસ અને OT અલગ ગણાય; "ડબલ હાજરી" કે "ડબલ પાળી" = 2 હાજરી, OT નહીં.
- **હાજરીની આખી યાદી (1.6.4):** WhatsApp ની યાદી એમ જ મૂકો, એક લીટીમાં એક નામ: P / A / H, ✓ / ✗, 1 / 0 / ½ / 1.5 / 2, "P + 2 OT", "હાજર: હીરા, રમીલા. ગેરહાજર: સંજય". ફક્ત આંકડા હોય તો ઉપર "હાજરી" (કે "OT") લખવું. છેલ્લે "કુલ 5" હોય તો ગણીને મેળવે અને ફરક હોય તો કહે. દરેક માણસનું અલગ card.
- **યાદીમાં ન હોય એવું નામ (1.6.4):** એની હાજરી, OT કે પૈસા બીજાના નામે ચડતા નથી; card એનું નામ લખે અને નવો માણસ ઉમેરવાનું બટન આપે.
- **આખા દિવસનો message એક સાથે (1.6.5):** નંબર વાળી યાદી ("1. હીરાને 500 / 2. ડીઝલ 1500"), "હાજરી: / માલ: / ખર્ચ:" જેવાં મથાળાં, "હીરા P 500" (હાજરી અને ઉપાડ), WhatsApp માંથી copy કરેલી લીટીઓ. ઉપર કે નીચે "કુલ 2650" લખ્યું હોય તો એ entry નથી: સરવાળો મેળવે અને ફરક હોય તો કહે.
  - "સુરેશનો હિસાબ:" નીચેની બધી લીટી, અને "સુરેશને 5000 આપ્યા, એમાંથી 1500 ડીઝલ …" માં પાછળનું બધું, સુરેશના ખાતે ગણાય.
- **ઘણા દિવસની હાજરી એક વાક્યમાં (1.6.5):** "ગઈકાલે અને આજે હીરા હાજર", "18 થી 20 તારીખ કાળુના 12 મજૂર", "શુક્રવારે હીરા હાજર, શનિવારે અડધો, રવિવારે રજા": દરેક દિવસનું અલગ card બને.
- **હિસાબ ગણતરી સાથે (1.6.5):** "હીરા 24 હાજરી 600 લેખે 14400, ઉપાડ 5000 બાદ, 9400 ચૂકવ્યા" માં ફક્ત ₹9,400 ની entry થાય, અને ગણતરી બતાવે. પૈસા આપ્યા એમ ન કહ્યું હોય તો entry નહીં.
- **થયું અને થવાનું (1.6.5):** "હીરાને 500 આપ્યા, બાકીના કાલે આપીશ" માં ₹500 ની entry થાય; બાકીનું ફક્ત દેખાય, રિમાઇન્ડર મૂકવું હોય તો બટન.
- **જથ્થો × ભાવ (1.6.5):** "રેતી 3 × 8000 = 24000 બનાસ", "450 ચો.ફૂટ 35 ના ભાવે", "10 × 12 × 0.5 ખોદકામ", "ગાડી દીઠ 9000". કાળુ જેવી ગેંગ માટે "કાળુ 12+4" બોલો તો પૂછે: 12 મજૂર અને 4 બાઈ, કે કુલ 16 મજૂર?
- **Card માં ન લીધેલી વાત (1.6.5):** કોઈ આંકડો, નામ કે દિવસ card માં ન આવ્યો હોય તો એ બતાવીને પૂછે: "આ card માં લીધું નથી. Card બરાબર છે?"
- **રોજ / ભાવ બદલવો (1.6.5):** "હીરાનો રોજ 700 કરી દો" બોલો તો એનું form 700 સાથે ખૂલે; Save તમે દબાવો ત્યારે જ બદલાય.
- **અવાજ (1.6.2 થી):** મુનિમજી → "મુનિમજીનો અવાજ": કયો અવાજ, છ પ્રકાર, ઝડપ, જાડો / પાતળો, કેટલા મોટેથી, ક્યારે બોલે, રકમ શબ્દોમાં કે આંકડામાં, શાંત સમય; દરેક સાથે "સાંભળો". Phone માં અવાજ Android ની Text-to-speech ની પસંદગી પ્રમાણે આવે.
- **ગોઠવણ:** મુનિમજી → મુનિમજીની ગોઠવણ: આવકાર દર વખતે / દિવસમાં એક વાર / બંધ, એની લંબાઈ, હલનચલન.
- એનો code બગડે (બહુ જૂનું browser) તો પણ app એના વગર ખૂલે અને ચાલે.
- **પાછું જૂનું version જોઈએ તો:** `python3 dev/build.py --back` થી બનેલી files મૂકવી (જૂની copy સીધી નહીં) — entries એમની એમ રહે, એની નોંધ phone માં સચવાયેલી રહે.

## Update

- **App:** નવી files repo માં upload કરો. App ખોલતાં "નવું version આવ્યું છે → UPDATE" દેખાશે (upload પછી GitHub ને થોડી મિનિટ લાગે; ત્યાં સુધી જૂનું version ચાલે). Settings ના નીચે version અને build દેખાય છે.
- Cloud screen માં "Sheet script v…" દેખાય છે; app ને જોઈતા version કરતાં જૂનો હોય તો ત્યાં ⚠ આવે — ત્યારે Code.gs update કરો. (App 1.4.0 Sheet script 1.2.2 સાથે પણ ચાલે છે, પણ 1.4.0 નો script નાખો: એમાં 15 Dec 2026 ની તપાસના Sheet તરફના સુધારા છે. App 1.6.0 script 1.5.0 સાથે પણ ચાલે છે; script 1.6.0 થી મુનિમજીની નોંધ પણ Sheet માં સચવાય છે. Script 1.6.3 થી supervisor ની OT પણ માલિકના નિયમ પ્રમાણે (સિંગલ / દોઢી / ડબલ) ગણાય છે, અને Attendance tab માં કામ કરેલા કલાક સાથે રીત લખાય છે; app 1.6.3 થી 1.6.5 script 1.6.0 સાથે પણ ચાલે છે.)
- **Backend (Code.gs):** Apps Script માં નવો code paste → Save → **Deploy → Manage deployments → ✏ Edit → Version: New version → Deploy**. *"New deployment" ક્યારેય નહીં* — URL બદલાઈ જશે અને બધા devices માં ફરી નાખવો પડશે.

## Backup અને મુશ્કેલી વખતે

- Sheet પોતે જ backup છે: **File → Version history**. મહિને એક વાર **File → Download → Excel** પણ લઈ લો.
- App: ⋮ → Backup → JSON / Excel.
- Sync અટકે (⚠) તો પણ entry ચાલુ રાખો — બધું phone માં સલામત રહે છે, net/cloud પાછું આવે એટલે જાય છે.
- **App બંધ હોય તો પણ:** net વગર કરેલી entries, app બંધ કર્યા પછી net મળતાં Chrome પોતે Sheet માં મોકલી દે છે (Android અને laptop ના Chrome માં; Cloud screen માં "App બંધ હોય તો પણ…" લાઇન). Phone નું battery saver Chrome ને રોકે તો એ app ખોલો ત્યારે જાય છે — entry ખોવાતી નથી.
- **Sheet ને જૂના version પર પાછી મૂકો (Version history → Restore)** કે છુપાવેલા tab ની line ભૂલથી કપાય: Sheet script 1.4.0 એ પકડે છે; દરેક owner device પોતાની બધી entries ફરી મોકલે છે અને supervisor ના phone બધું ફરી વાંચે છે. એક વાર દરેક device પર app ખોલી "✓ Sync" થવા દો.
- **"N ફેરફાર ગયો નથી":** તમે (કે supervisor) કોઈ entry બદલી કે ✔ કરી ત્યારે phone એ બીજાનો નવો ફેરફાર હજી જોયો નહોતો — Sheet એ બીજાનો ફેરફાર રાખ્યો અને phone પર એ જ બતાવ્યો. Cloud screen માં યાદી છે; જોઈ લો, જરૂર હોય તો ફરી કરો, પછી "બરાબર, જોઈ લીધું".
- **JSON backup import:** file પસંદ કરો એટલે પહેલાં કેટલા નવા / નવા version / જૂના records છે અને કઈ નવી sites છે તે બતાવે છે; "હા, import કરો" પછી જ ઉમેરાય છે.
- Sheet ના `_m`, `_tx`, `_att`, `_mud` (છુપાવેલા) tabs અસલ data છે — edit / delete ન કરો. Transactions, Material, Attendance વગેરે tabs ફક્ત વાંચવા માટે છે; ત્યાંનો ફેરફાર app માં જતો નથી. (તાજા કરવા: Sheet menu **CONVEX_TRACKER → Readable tabs હમણાં update કરો**.)
- Owner key કે owner link ખોટા હાથમાં જાય: Sheet → menu **CONVEX_TRACKER → નવી owner key બનાવો**, પછી તમારા devices માં નવી key નાખો.
- Setup વખતે owner key Execution log માં દેખાય છે અને થોડા દિવસ તમારા Google account ના log માં રહે છે. Sheet ને ક્યારેય કોઈ સાથે *edit* access થી share કરવાના હો તો પહેલા menu થી નવી owner key બનાવી લો (menu થી બનેલી key ક્યાંય log થતી નથી).
- Phone બદલો / app data clear થાય: નવા phone માં link ખોલી Cloud જોડો — બધું Sheet માંથી પાછું આવે છે.
- Supervisor નો phone ખોવાય: Users → એનું નામ → **નવી link** (જૂની તરત બંધ). એ phone પર sync ન થયેલી entries ગઈ ગણો.
- Supervisor કામ છોડે: પહેલાં એનો હિસાબ (Supervisor ખાતાં → નામ → Share) કરીને હાથ પરની રોકડ પાછી લો (Transfer), પછી Users → "ચાલુ" બંધ.

## જાણીતી મર્યાદાઓ

- તમારા પોતાના બે device (phone + laptop) પર એક જ entry એકસાથે બદલો તો પાછળથી કરેલો ફેરફાર રહે છે. Supervisor એ બદલેલી entry તમારા phone એ હજી ન જોઈ હોય અને તમે એ જ entry બદલો / ✔ કરો, તો supervisor નો ફેરફાર રહે છે અને phone "ફેરફાર ગયો નથી" કહે છે (Sheet script 1.4.0 થી).
- ભૂલથી બે વાર tap: 0.7 સેકન્ડની અંદર એ જ Save / Delete ફરી દબાય તો બીજો tap ગણાતો નથી (ચેતવણી વાંચીને ફરી Save દબાવો); નવું form ખૂલે એ જ જગ્યાએ તરત પડેલો બીજો tap પણ ગણાતો નથી. Form માં કંઈ લખ્યું હોય તો બહાર tap કે Esc થી બંધ થતું નથી — ✕ દબાવો.
- રકમમાં comma ફક્ત આંકડાના ગ્રુપ માટે (1,25,000); પૈસા માટે point (1250.50). "1250,50" જેવું લખો તો app ના પાડે છે.
- Phone નું storage બગડે / ભરાઈ જાય તો app ઉપર "⚠ save થતું નથી" બતાવે છે — એ વખતે net ચાલુ રાખો અને app બંધ ન કરો, જેથી entries cloud માં જતી રહે.
- App એક phone માં બે જગ્યાએ (Chrome tab + home-screen app) ખુલ્લું હોય તો છેલ્લે ખોલેલું ચાલે છે; જૂનામાં "અહીં વાપરો" બટન આવે છે.
- એક મજૂરની એક દિવસની હાજરી એક જ site પર ગણાય છે.
- "1 હાજરી = કેટલા કલાક" બદલો તો જૂની OT પણ નવા કલાક પ્રમાણે ગણાય (તારીખ પ્રમાણે નહીં).
- 1.6.3 પહેલાંની app વાળા device માં ડબલ OT ગણાયેલા કલાક તરીકે દેખાય (4 ડબલ = 8 કલાક); હાજરી અને મજૂરી સરખી જ રહે. બંને device પર UPDATE કરી લો.
- ફોર્મ ખુલ્લું હોય ત્યારે phone નું Back દબાવો તો ઉપરનું એક form બંધ થાય (1.6.2 થી); વચ્ચે કંઈ અડ્યા વગર ફરી Back દબાવો તો Chrome ના પોતાના નિયમથી app બંધ થઈ શકે. Entry પર અસર નથી.
- Supervisor ના phone માં છેલ્લા ~2 મહિનાનો જ data રહે છે (એના ખાતાનું જૂનું બાકી એક opening આંકડા તરીકે). ઉપાડ / રિપોર્ટ ✓ વાળા user ને મજૂરી અને site ના આંકડા શરૂઆતથી મળે છે, એટલે એનું બાકી તમારા જેવું જ રહે.
- એક મજૂર એક site નો. એની entries થયા પછી site બદલાતી નથી; બીજી site પર કામ કરે તો ત્યાં નવો મજૂર ઉમેરો.
- Sheet ના tabs માં delete કરેલી line રહે છે, પણ રકમ / હાજરી ખાલી (Deleted column માં "હા — ₹…") — column નો SUM ખોટો ન થાય.
- App હંમેશા સફેદ (Convex Build ના રંગ: સફેદ, કાળો, teal) — phone dark mode માં હોય તોય. તડકા માટે Settings → ☀ Outdoor mode.
- "PDF મોકલો" Chrome (Android, laptop) માં ચાલે છે; બીજા browser માં ન બને તો "Print / PDF સાચવો" વાપરો. iPhone માં home-screen app માંથી print ન ખૂલે તો Safari માં ખોલો.
- Bill / ચલણ ના photo નથી (ચલણ નંબર લખો; photo WhatsApp group માં મોકલો).
- પહેલી sync call ધીમી હોઈ શકે (Apps Script ~10 સેકન્ડ સુધી); entry પર તેની અસર નથી.
- Google "Anyone" web app ની નીતિ કે free quota બદલે તો sync અટકી શકે; device અને Sheet નો data સલામત રહે.
- GST / TDS / income-tax ના ચોપડા આ app નથી — તે CA પાસે અલગ રાખો.
- `https://<username>.github.io` પરની તમારી બધી Pages sites browser માં એક જ "origin" ગણાય છે. એ જ account ની બીજી Pages site પરનો code આ app નો device data (key સહિત) વાંચી શકે. તેથી એ account પર અજાણ્યા code વાળી Pages site ન રાખો; શંકા હોય તો આ app માટે અલગ GitHub account અથવા Cloudflare Pages વાપરો.

## Developer

```
python3 dev/build.py           # dev/src → site files (repo root layout is produced in dev/dist), with મુનિમજી (dev/munim) joined as the last step
                               # --plain: the app without him; --back: the way back (see dev/munim/README.md)
python3 dev/to_root.py         # in a clone: build, then put the built files at the repo root (what Pages serves)
node dev/test/backend.test.js  # server permission + sync logic against mocked Google services
node dev/test/v11.test.js      # v1.1 rules: supervisor cash, material details, checks, closed days, history
node dev/test/e2e.js           # owner phone + supervisor phone, needs Playwright
node dev/test/e2e-v11.js       # v1.1 flows on two phones
node dev/test/v12.test.js      # v1.2 rules: gangs, head counts, OT, one checkbox per permission, readable tabs
node dev/test/v12b.test.js     # v1.2: measurement bills, dated way of payment, rows that follow every change
node dev/test/v12c.test.js     # v1.2.1: fixes from two independent audits (data window, own pool, retention, deleted rows)
node dev/test/e2e-v12.js       # v1.2 screens: tabs, gangs, OT, the one "+", measurement bills, shadow figures
node dev/test/e2e-fixes.js     # fixes found on the live dummy site
node dev/test/e2e-sw.js        # the offline copy never installs half-updated (new sw.js before the new page)
node dev/test/e2e-v13.js       # v1.3: logo and real-time clock on every screen, last-sync time, A4 view / print / PDF, measured margins
node dev/test/v14.test.js      # v1.4 backend: an owner's change on a copy that had not seen a supervisor's correction, a Sheet put
                               # back to an older version (new EPOCH), the Material tab of a receipt that became something else
node dev/test/e2e-review.js    # v1.4: the fixes of the whole-project review of 15 Dec 2026, through the screens and two phones
node dev/test/e2e-join.js      # v1.4: a link never moves a joined device to another Sheet; a link that would upload says so first
node dev/test/e2e-bg.js        # v1.4: unsent entries go with the app closed (Background Sync in the service worker); exactly once
HEADED=1 xvfb-run -a node dev/test/e2e-bg.js   # the same in a windowed Chrome, which also fires the sync by itself
node dev/test/v141.test.js     # v1.4.1 backend: a report-only user gets a cash count only of his own pool
node dev/test/e2e-141.js       # v1.4.1: one kind of hajri a gang-day, a site's report and the chosen month's FY, hajri of a day to come, the site of an entry
node dev/test/v150.test.js     # v1.5.0 backend: a "ઉછીના" user sees only his own loans; a trip in a supplier's bill is locked for its supervisor
node dev/test/e2e-150.js       # v1.5.0: supplier's bill matched to its trips, "બિલ / ચૂકવણી", loans in no site, interest, a manager's own loans
node dev/test/v160.test.js     # v1.6.0 backend: મુનિમજી's papers in their own hidden tab: the owner's alone, newest wins, never in a total or a member's answer
node dev/test/v163.test.js     # v1.6.3 backend: how overtime counts: a supervisor's hours by the owner's rule, the way an entry keeps, the Attendance tab (OLD_GS=<Code.gs of 1.6.0>: also there and back)
node dev/test/e2e-160.js       # v1.6.0: they go by themselves once the script keeps them, reach the other device; not one screen or figure changes; a broken or older script never holds an entry
                               # v1.5.2: "મારી મૂડી" (own cash / bank, ગયા − આવ્યા) on screen and on paper; "મૂડીમાંથી ₹…" in "પૈસા ક્યાં છે"
OLD=<the files of 1.6.1> node dev/test/e2e-163-ot.js   # v1.6.3: how OT counts: every way, the rules of a gang and of the app, recount and UNDO, 205 random entries worked out
                               # independently, report, grid and Excel, an older app reading the same hajri, a supervisor's phone; also dev/munim/tests/t163_ot.py
node dev/test/names.js dev/dist/index.html   # no two functions of one name in one scope (build.py runs it on every build; needs acorn: npm i -g acorn)
node dev/test/e2e-162-app2.js  # v1.6.2: faults of the app's own forms and lists; also e2e-162-appx, -back (the phone's Back key), -intro, -memq, -voice
python3 dev/munim/tests/upgrade_test.py LIVE NEW BACK   # v1.6: 3,800 TEST entries, every screen, paper and figure the same to the letter with him and without
python3 dev/munim/tests/fit_test.py NEW                 # v1.6: he writes what the app's own forms write; also files_test.py and sw_test.py (dev/munim/README.md)
NODE_OPTIONS="--require $PWD/dev/munim/tests/nowelcome.js" node dev/test/e2e.js   # the browser suites below and above run like this since 1.6 (his welcome switched off)
python3 dev/test/life/gen.py && node dev/test/life/run.js && python3 dev/test/life/compare.py
                               # a whole TEST site, tender to the last deposit back, on two phones: every figure vs an independent notebook
node dev/test/visual/a4-check.js   # every A4 paper of that TEST site against the app's screens and account functions (run test/life first)
node dev/test/visual/a4.js out     # the papers themselves: print PDF, share PDF and a picture of the A4 view
python3 dev/test/visual/a4-measure.py out <the brand kit's measure_ink.py>
                                   # those print PDFs by measure, in mm: logo, baselines, frames and foot line on their lines (allowed 0.05)
node dev/test/visual/align.js      # the frame by measure: logo stem line, strip and cards on one gutter; date and clock on the logo's baselines
node dev/test/visual/shots.js out  # pictures of every screen (phone, small phone, laptop)
```

Before a change goes live: check it against the live version and show it (after a build and the lifecycle test):

```
node dev/test/e2e-upgrade.js .                                               # a device holding a whole site made with the live version (the repo root) opens this build:
                                                                             # the same stored entries, byte for byte, and the same words and figures on every screen
node dev/test/visual/fit.js .                                                # every screen and form on three phone widths against the live version:
                                                                             # nothing slides sideways, no table needs more sideways scrolling, no row of boxes out of line
node dev/test/visual/shots.js shots/new                                      # pictures of this build
DIST=. PLAIN=1 node dev/test/visual/shots.js shots/before phone '^(01|06)'   # the same screens of the live version
python3 dev/preview/booklet.py shots out.pdf .                               # a before / after booklet of those pictures
python3 dev/preview/make_demo.py && node dev/preview/look.js                 # a try-it page of the TEST site: saves nothing, sends nothing
```

Run `e2e-upgrade.js` and `fit.js` and take the "before" pictures before `to_root.py` replaces the root with the new build. The pictures and papers are made at 10:37:05 PM on the last day the TEST data has an entry (`dev/test/visual/now.js`), and each TEST entry is loaded with its own update time, so a rerun gives the same pictures.

Look (v1.3): `dev/src/style.css` holds the Convex Build tokens (white, ink `#0F1115`, teal `#0E7C7B`), the logo drawings are in `dev/src/brand/` exactly as in the brand kit, and the fonts (Inter, Noto Sans Gujarati; SIL Open Font License) are bundled as WOFF2, so the app and its printed pages look the same with no internet. The A4 papers are built in `dev/src/js/19b-print.js` from the same account functions the screens use.

Excel export uses SheetJS (`xlsx.full.min.js`, Apache-2.0, see `xlsx.LICENSE.txt`). QR codes use qrcode-generator by Kazuhiko Arase (`qrcode.js`, MIT, see `qrcode.LICENSE.txt`). Fonts: Inter (Rasmus Andersson) and Noto Sans Gujarati (Google), both under the SIL Open Font License 1.1 (see `fonts.LICENSE.txt`). મુનિમજી's photo reader uses Tesseract.js and its language data (`ocr/`, Apache-2.0, see `ocr/LICENSE-tesseract-core.txt` and `ocr/LICENSE-tesseract.js.md`; the libraries inside it, among them Leptonica and the work of the Independent JPEG Group: `ocr/NOTICE-tesseract-core-libraries.txt`); its files are loaded only when a photo is first read.
