# મુનિમજી: App બંધ હોય ત્યારે

## આ શું કરે છે
- દરરોજ સવારે તમારા Gmail પર **આજની યાદી** આવે: ગેંગની ખર્ચી, તમારા રિમાઇન્ડર, ક્યુબ ટેસ્ટ, તારીખો.
- Telegram થી તમે મુનિમજીને message મોકલી શકો. તે app માં “આવેલા message” માં જમા થાય.
- Bank ના mail અને tender ના mail પણ app માં જમા થાય (ફક્ત તમે નક્કી કરેલા label વાળા).
- **કોઈ ખર્ચ નથી.** પૈસા, card કે ચૂકવણી કશું જોઈતું નથી. Script, એની યાદી અને mail તમારા પોતાના Google account માં રહે છે.
- **Telegram જોડો તો** સવારની યાદી (નામ અને રકમ સાથે) અને તમે bot ને લખો તે message Telegram પાસેથી પણ જાય છે. એ ન જોઈતું હોય તો ભાગ 7 છોડી દો; Gmail વાળું એના વગર ચાલે છે.
- મુનિમજી પોતે book માં કંઈ લખતો નથી. આવેલા message તમે “નોંધો” દબાવો, પછી તમે જ Save કરો છો.

## પહેલા આ સમજી લો
- **KEY** એટલે તમારી ગુપ્ત ચાવી (લાંબા અક્ષર-આંકડા). તે ફક્ત તમારા Google script અને તમારા phone ના app માં રહેશે.
- KEY, Telegram નું token કે બીજી ગુપ્ત વાત **કોઈને મોકલશો નહીં**, કોઈ chat (WhatsApp, Claude કે બીજે) માં paste કરશો નહીં.
- આખું કામ **laptop** પર કરો. Phone પર script.google.com ના સ્ટેપ અઘરા પડશે.

## ભાગ 1: Script બનાવો (લગભગ 10 મિનિટ)
1. Laptop ના browser માં **script.google.com** ખોલો. તમારા Gmail થી login કરો.
2. ડાબે ઉપર **New project** દબાવો.
3. વચ્ચે `Code.gs` માં જે લખેલું છે તે બધું કાઢી નાખો (Ctrl+A, પછી Delete).
4. `Munimji.gs` file ખોલો, બધું copy કરો (Ctrl+A, Ctrl+C) અને અહીં paste કરો (Ctrl+V).
5. ઉપર નામ પર દબાવી નામ આપો: **Munimji**. પછી **Save** (disk નું નિશાન) દબાવો.

## ભાગ 2: ગુપ્ત વિગત (Script properties)
1. ડાબે નીચે **Project Settings** (ગિયરનું નિશાન) દબાવો.
2. નીચે **Script Properties** માં **Add script property** દબાવો.
3. Property માં `KEY` લખો. Value માં 30 કે વધારે અક્ષર-આંકડા જાતે ગમે તેમ લખો (દા.ત. કીબોર્ડ પર ગમે તેમ દબાવીને). 24 થી ઓછા હોય તો script જવાબ આપતી નથી. આ લખીને તમારી પાસે જુદી જગ્યાએ સાચવી રાખો, કેમ કે app માં પણ નાખવી પડશે.
4. **Save script properties** દબાવો.
5. Telegram વાપરવું હોય તો આવી જ રીતે `TG_SECRET` પણ બીજી લાંબી ગુપ્ત વિગત સાથે ઉમેરો (KEY થી જુદી). Telegram ન જોઈતું હોય તો આ છોડી દો.
6. સવારનો સમય બદલવો હોય તો `MORNING_HOUR` ઉમેરો. 0 થી 23 સુધીનો આંકડો: `6` એટલે સવારે 6 વાગ્યાની આસપાસ, `0` એટલે રાત્રે 12. ન લખો તો 7 વાગ્યે. Setup થઈ ગયા પછી બદલો તો **setup** ફરી ચલાવો.

## ભાગ 3: Setup ચલાવો અને પરવાનગી આપો
1. ઉપર કોડની પટ્ટીમાં function ની યાદીમાંથી **setup** પસંદ કરો. પછી **Run** દબાવો.
2. Google પૂછશે **Authorization required**. **Review permissions** દબાવો, તમારું account પસંદ કરો.
3. “Google hasn’t verified this app” આવે તો **Advanced** દબાવો, પછી **Go to Munimji (unsafe)** દબાવો. આ તમારી જ બનાવેલી script છે, એટલે બરાબર છે.
4. Google આ પરવાનગી માંગશે (કારણ સાથે). Google ના શબ્દો થોડા જુદા હોઈ શકે:

| Google શું લખે | કેમ જોઈએ |
|---|---|
| See, edit, create, and delete **all** your Google Sheets spreadsheets (તમારી **બધી** Sheet જોવી, બદલવી, બનાવવી, delete કરવી) | યાદી અને message રાખવા script પોતાની એક નાની Sheet (“Munimji storage”) બનાવે છે. બીજી કોઈ Sheet એ ખોલતી નથી |
| Read, compose, send, and permanently delete **all** your email from Gmail (**બધા** mail વાંચવા, લખવા, મોકલવા અને કાયમ માટે delete કરવા) | ફક્ત CONVEX-BANK અને CONVEX-TENDER label વાળા mail વાંચવા અને તેના પર CONVEX-DONE label લગાવવા |
| Send email as you | તમારા જ Gmail પર તમને યાદી મોકલવા |
| See your primary Google Account email address (તમારું email સરનામું જોવું) | સવારનો mail કયા સરનામે મોકલવો તે જાણવા |
| Connect to an external service | Telegram ને message મોકલવા |
| Run when you are away (triggers) | સવારે અને દર કલાકે જાતે ચાલવા |

   - **સાચી વાત:** આ પરવાનગી જરૂર કરતાં ઘણી મોટી છે: તેમાં બધા mail અને બધી Sheet (app ના હિસાબની Sheet પણ) આવી જાય, delete કરવાની છૂટ સાથે. આ script ફક્ત એ બે label ના mail વાંચે છે અને કોઈ mail કે Sheet delete કરતી નથી. પણ પરવાનગી script ને મળે છે, એટલે તેમાં બીજા કોઈનો code કદી paste કરશો નહીં. આટલી છૂટ ન આપવી હોય તો અહીં જ અટકો; app આના વગર પૂરો ચાલે છે.
5. **Allow** દબાવો. Run પૂરું થાય પછી નીચે “Execution log” માં Storage sheet નું સરનામું દેખાય.
6. Setup ફરી ચલાવો તો વાંધો નથી; કશું બેવડું બનતું નથી.

## ભાગ 4: Web app બનાવો
1. ઉપર જમણે **Deploy** દબાવો, પછી **New deployment**.
2. **Select type** ની બાજુના ગિયર પર દબાવો, **Web app** પસંદ કરો.
3. **Execute as** માં **Me** રાખો.
4. **Who has access** માં **Anyone** પસંદ કરો.
   - કેમ “Anyone”? તમારા phone ના app માં Google login નથી. એટલે address બધા માટે ખુલ્લું રહે છે.
   - પણ KEY વગર script કશું આપતી નથી, કંઈ બદલતી નથી. KEY લાંબી અને ગુપ્ત રાખો એટલે સુરક્ષિત.
5. **Deploy** દબાવો. **Web app URL** (https://script.google.com/macros/s/…/exec) copy કરો.
6. પછી ક્યારેય script માં ફેરફાર કરો તો: Deploy → **Manage deployments** → પેન્સિલ → Version માં **New version** → Deploy.

## ભાગ 5: App માં જોડો (phone પર)
1. મુનિમજી ખોલો, **App બંધ હોય ત્યારે** દબાવો.
2. URL ના ખાનામાં Web app URL paste કરો. KEY ના ખાનામાં તમારી KEY લખો. (આ ફક્ત તમારા phone માં રહે છે.)
3. **ચકાસો** દબાવો. “ચાલે છે” લખાય તો બરાબર.
   - “KEY ખોટી છે” = KEY માં ભૂલ. “KEY ટૂંકી છે” = 24 થી ઓછા અક્ષર; script માં અને app માં બંનેમાં લાંબી KEY નાખો. “Net ચાલુ નથી, કે URL ખોટું છે” = URL ફરી જુઓ.
4. **સવારનો message મોકલો** દબાવી ચાલુ કરો. App યાદી script ને મોકલી દેશે.
5. App ખોલો કે કોઈ રિમાઇન્ડર બદલો ત્યારે નવી યાદી જાતે જાય છે (6 કલાકમાં વધુમાં વધુ એક વાર, રિમાઇન્ડર બદલાયું હોય ત્યારે તરત).
6. **નવા message લાવો** દબાવો એટલે message app માં આવે. App માં સચવાયા પછી જ script પોતાની યાદીમાંથી તેને કાઢે છે, એટલે net વચ્ચે તૂટે તો કંઈ ખોવાતું નથી. App 200 message રાખે; જગ્યા ન હોય તો બાકીના script માં રાહ જુએ. Script પણ છેલ્લા 200 જ રાખે: તેનાથી વધારે ભેગા થાય તો સૌથી જૂના ત્યાંથી નીકળી જાય (Gmail / Telegram માં મૂળ message રહે છે).
7. 7 દિવસ સુધી app ન ખોલો તો સવારના message માં લખાશે કે યાદી જૂની હોઈ શકે.

## ભાગ 6: Bank અને tender ના mail (Gmail filter)
Script તમારા બધા mail વાંચતી નથી. ફક્ત જે mail પર તમે નીચેના label લગાવો તે જ વાંચે છે (તે mail ની એ જ વાતચીતમાં આવેલા જવાબ પણ). Filter **laptop પર Gmail** માં બનાવો.
1. Gmail ખોલો. ઉપર search ખાનાની જમણે **Show search options** (નાનું નિશાન) દબાવો.
2. **Bank:** From માં bank નું alert ના સરનામું લખો (દા.ત. alerts@ તમારી bank નું). **Create filter** દબાવો.
3. **Apply the label** ટિક કરો → **New label** → નામ બરાબર આ લખો: `CONVEX-BANK` → Create. (મોટા અક્ષર, વચ્ચે ડેશ.) પછી **Create filter**.
4. **Tender:** એ જ રીતે Subject માં `tender` લખો અથવા tender portal નું સરનામું From માં લખો, label નું નામ: `CONVEX-TENDER`.
5. Script જે mail લઈ લે તેના પર `CONVEX-DONE` label આપમેળે લાગે છે. એટલે એક mail બે વાર નથી આવતો.
6. Script દર કલાકે તપાસે છે. છેલ્લા 2 દિવસના mail જ જુએ છે.

## ભાગ 7: Telegram (ન જોઈતું હોય તો છોડી દો)
**પહેલાં જાણી લો:** Telegram તમારા Google account ની બહારની સેવા છે. `TG_CHAT` નાખો તો રોજ સવારની યાદી (પાર્ટી અને ગેંગનાં નામ, રકમ, તારીખો) Telegram પાસેથી જાય છે, અને તમે bot ને જે લખો તે પણ. નામ-રકમ ત્યાં ન મોકલવાં હોય તો `TG_CHAT` ન નાખો: યાદી ફક્ત Gmail પર આવશે.

1. Phone પર Telegram માં **@BotFather** શોધો (સાચા ખાતા પર વાદળી ટિક હોય). **/newbot** લખો.
2. Bot નું નામ આપો, પછી username આપો (છેલ્લે `bot` આવવું જોઈએ).
3. BotFather એક **token** આપશે (આંકડા : અક્ષરો). એ કોઈને મોકલશો નહીં.
4. Script → Project Settings → Script Properties માં ઉમેરો: `TG_TOKEN` = એ token. અને ભાગ 2 માં `TG_SECRET` ન ઉમેર્યું હોય તો હવે ઉમેરો.
5. Laptop ના Chrome માં **Incognito window** ખોલો (Ctrl+Shift+N) અને તેના address ખાનામાં નીચેનું લખી Enter દબાવો. (આ Telegram નું પોતાનું સરનામું છે.) `<TOKEN>`, `<WEB_APP_URL>` અને `<TG_SECRET>` ની જગ્યાએ તમારી વિગત મૂકો:
   `https://api.telegram.org/bot<TOKEN>/setWebhook?url=<WEB_APP_URL>%3Ftg=<TG_SECRET>`
   જવાબમાં `"ok":true` આવવું જોઈએ.
   - **કેમ Incognito?** આ સરનામામાં તમારું token છે. સાદી window માં ખોલો તો તે browser ની history માં રહી જાય. ભૂલથી સાદી window માં ખોલ્યું હોય તો Ctrl+H દબાવો, `api.telegram.org` શોધો અને તે લીટી Delete કરો. Token કોઈએ જોયું લાગે તો @BotFather માં **/revoke** લખી નવું લો, `TG_TOKEN` બદલો અને આ સ્ટેપ ફરી કરો.
6. Telegram માં તમારા bot પર જઈ **/start** મોકલો. Bot તમને તમારો **Chat id** (આંકડો) જણાવશે.
7. Script properties માં ઉમેરો: `TG_CHATS` = એ આંકડો (એકથી વધુ હોય તો અલ્પવિરામ (,) થી જુદા), અને સવારનો message Telegram પર પણ જોઈએ તો `TG_CHAT` = એ જ આંકડો.
8. હવે bot ને લખો, દા.ત. “આજે 5 મજૂર રમેશ”. App માં **નવા message લાવો** દબાવો. Line પર **નોંધો** દબાવો એટલે મુનિમજી એને ખોલશે; તમે જોઈને Save કરો.
9. એક વાર ખાતરી કરો કે message પહોંચે છે: bot ને એક message લખ્યા પછી Incognito window માં `https://api.telegram.org/bot<TOKEN>/getWebhookInfo` ખોલો. `pending_update_count` 0 હોય અને `last_error_message` ન હોય તો બરાબર; ભૂલ દેખાય તો Telegram પર ભરોસો ન રાખો, Gmail વાળું ચાલુ રાખો.
10. તમારા chat id સિવાયના કોઈનો message script ચૂપચાપ છોડી દે છે.

## Google ની રોજની મર્યાદા (મફત Gmail account)
આંકડા Google ના પાના **developers.google.com/apps-script/guides/services/quotas** પરથી લીધા છે (ડિસેમ્બર 2026 માં જોયા).

| શું | મફત Gmail ની મર્યાદા | આપણો વપરાશ |
|---|---|---|
| Email મોકલવા (recipients) | 100 / દિવસ | 1 / દિવસ |
| Trigger નો કુલ ચાલવાનો સમય | 90 મિનિટ / દિવસ | લગભગ 1 મિનિટ કરતાં ઓછો |
| એક વારનો script સમય | 6 મિનિટ | થોડી સેકન્ડ |
| બહારની સેવા (Telegram) ને call | 20,000 / દિવસ | 1 કે 2 / દિવસ |
| Gmail વાંચવું/લખવું (send સિવાય) | 20,000 / દિવસ | લગભગ 100 / દિવસ |
| Triggers | 20 / script | 2 |

Telegram ના FAQ પાના (core.telegram.org/bots/faq) પ્રમાણે એક chat માં bot એ સેકન્ડે એક કરતાં વધુ message મોકલવા નહીં. આપણે દિવસમાં એક જ મોકલીએ છીએ.

## બંધ કરવું હોય તો
1. App માં **સવારનો message મોકલો** ને બંધ કરો. (App script માંની યાદી ખાલી કરી દે છે, એટલે સવારના message બંધ થાય. “script ને હજુ કહેવાયું નથી” લખાય તો net ચાલુ હોય ત્યારે app થોડી વાર ખુલ્લો રાખો.)
2. Script માં ડાબે **Triggers** (ઘડિયાળનું નિશાન) → બંને trigger ની જમણે ત્રણ ટપકાં → **Delete trigger**.
3. Deploy → **Manage deployments** → **Archive**. પછી web address કામ કરતું બંધ થઈ જશે.
4. Telegram વાપર્યું હોય તો Incognito window (Ctrl+Shift+N) માં `https://api.telegram.org/bot<TOKEN>/deleteWebhook` ખોલો.
5. Gmail માં બંને filter કાઢી નાખો (Settings → Filters and Blocked Addresses → Delete).
6. બધું જ કાઢવું હોય તો script ને Google Drive માં બનેલી “Munimji storage” Sheet સાથે delete કરો. તમારા app ના હિસાબને આની કોઈ અસર થતી નથી.
7. ઈચ્છો તો myaccount.google.com → Security → “Third-party apps with account access” માંથી Munimji કાઢી શકો.

## કંઈ ચાલતું ન હોય તો
- Script ના ડાબે **Executions** દબાવો. ત્યાં દરેક વખતે ચાલ્યું કે ભૂલ આવી તે દેખાય.
- સવારે mail ન આવ્યો: Triggers માં `munimMorning` છે કે જુઓ; ન હોય તો **setup** ફરી ચલાવો. આજે કંઈ બાકી ન હોય તો mail મોકલાતો જ નથી.
- Spam folder પણ જોઈ લો.
