# મુનિમજી in CONVEX_TRACKER

The owner's helper: he says or types a line, a card shows what was understood, and it is written only when he presses **Save**. He was built
and tested in a separate TEST copy on app 1.3.0 and joined to the live app (1.5.4) on 22 December 2026, as version 1.6.0.

He is one block of styles and one block of script beside the app's own code, plus 59 small changes in it (`app_edits.json`; four of them in
sw.js): 17 join him to the page, the others (since 1.6.2) correct faults of the app's own forms, lists and worker. His script is a `<script>` of its own between the app's code and its boot code: if it ever fails (an old browser, a fault), the app
opens and works without him. It is rules only: no AI, no subscription. He sends nothing by himself. Beside the
WhatsApp, share and Google Calendar buttons, which send when he taps them, three things go out, each told on its screen: what is spoken into his mic goes to the browser's speech service (in Chrome Google's), and an answer read by a voice
that is not of the phone goes there as text; with a free AI key of the owner's own (off at first) the photo, or the sentence with the names of
labourers, gangs and parties but not of lenders, goes to Google on his tap; with an Apps Script of his own (off at first) the plan for the
morning goes to his Google account and, if he joins Telegram, through Telegram too.

What the owner has decided (keep to it): every entry is saved only when he presses **Save** himself, never by voice · no "which part of the
work" on entries · not one rupee for AI or any service · a supervisor sees no figure that he does not see otherwise (he gets only the
one-line helper: it fills the app's own form, he presses Save) · no entry, balance, report or sync changes because of the helper.

| File | What it is |
|---|---|
| `VERSION` | the version people see in the app; raise it with every release |
| `munim.js`, `munim.css` | the helper (readable source) |
| `app_edits.json` | the small changes in the app's own code: `find` → `put`; `back` = what the way back needs too |
| `merge.py`, `clash.py` | join him into a copy of the built app; stop, writing nothing, if anything does not fit |
| `get_ocr.py` | makes the photo reader's seven files (17 MB) and their licence texts from npm and checks them; in the repo they are at the root, `ocr/` |
| `tests/` | the proof that nothing of the app changes, against a pretended Sheet on 127.0.0.1 |
| `gas/` | optional: an Apps Script of his own for a message every morning, Telegram and mail. Not set up. `dev/test/gas-munimji.test.js` runs it on a model |

## Build
`python3 dev/build.py` builds the app and joins him as the last step (`merge.py`). It ends with "proof: every change taken back gives the live
app again, byte for byte". `--plain` leaves him out; `--back` builds the way back (below).

If a change of the app moves one of the 59 places, `merge.py` stops and says which: correct `find` / `put` in `app_edits.json`. Never "fix"
it by changing a calculation of the app. If the app gets a new rule for saving something (its forms: `saveTx`, `saveBillIn`, `setAtt` …),
the helper must follow it: `MU.review` and `MU.toRec` in `munim.js`, and `tests/fit_test.py`.

## Tests (all must pass before a release)
```
pip install playwright pillow       # Chrome at /usr/bin/google-chrome is used if it is there, else: playwright install chromium
python3 dev/build.py --plain && cp -r dev/dist LIVE;  python3 dev/build.py --back && cp -r dev/dist BACK;  python3 dev/build.py && cp -r dev/dist NEW
python3 dev/munim/tests/upgrade_test.py LIVE NEW BACK   # 43 checks, about 5 minutes; CAPITAL=1 in front: books without an opening balance
python3 dev/munim/tests/files_test.py NEW               # 11 checks: PDF, print, Excel, backup and restore (needs pdfinfo, pdftoppm)
python3 dev/munim/tests/sw_test.py LIVE NEW             # 13 checks: UPDATE button, an entry that waits, no net, photo reader
python3 dev/munim/tests/fit_test.py NEW                 # 64 checks: he writes what the app's own forms write, and keeps to its rules
```
The first fills the app with 3,800 TEST entries (sent, not yet sent, refused, deleted), reads every screen, sheet, A4 paper and figure of it
(2,955 of them), puts the new version on top and reads all again: they must be the same to the last character. It also goes back to the old
version and reads once more, and it breaks the helper on purpose in four ways: the app must open, take entries and sync without him.

`tests/t161_opt.py NEW` (46 checks) looks at what leaves the phone: the AI's names, the lines at the mic, the messages of the script, a phone that
becomes a supervisor's (it keeps none of the owner's helper secrets).

`tests/t164_many.py NEW` reads some 13,500 messages whose truth is known (`corpus/sayings.py` makes them from patterns: a client's bill, everyday
entries, two to four of them at once, several men's attendance, lists of men as they are sent in a chat, a man in no list; in Gujarati, in English
letters, in English and in Hindi). A card that can be saved with one tap must be right; a question is allowed. Run it after every change of the
reader. `tests/t164_say.py NEW` holds what 1.6.4 put right, in the real box too.
`tests/t165_deep.py NEW` holds what 1.6.5 put right: sentences and whole messages nobody had tested, each with the entries it must give.
`tests/t166_hours.py NEW [how many] [seed]` holds the clock (1.6.6): some 490 sentences looked at one by one (`corpus/hours.json`), thousands of days made at random
and told in fifteen ways with the sum worked out beside, two machines at once, two prices at once, hours beside other things of the day, the card, the voice,
the questions, and sums that are asked only.
`tests/t167_span.py NEW [how many a day] [seed]` holds the stretch of days a question is about (1.6.7): chosen first, told in some thirty ways on twelve different
days of the year, and its figure added up beside from the book (expense, income, advances, diesel, cement); entries with days beside them; a machine's hours of many days.
`tests/t167_figures.py NEW [scale] [seed]` holds every figure of an entry: some 25,000 made at random and told in many ways (a count, an amount, heads, price x count,
the day in 25 ways of writing it, whole entries in random order with the day and the way of paying).
`tests/t167_said.py NEW [scale] [seed]` holds that a thing told in another way is read the same (1.6.7): with a question word and without one, with the year and without it,
in another order, in English letters and in Hindi; entries that name a month; attendance of many days; one man's hajri, earnings and money over any stretch, added up beside
from the entries; a tap on one of several names. Run all three after every change of the reader.

Every other `tests/t161_*.py NEW` to `tests/t163_*.py NEW` guards one part: reading a line (`ln*`, `co*`, `corpus`), answers (`ans*`), the office
tools (`ra*`, `inv`, `stm`, `mt2`, `m2b`, `off`), stated rules and rates (`fact`), overtime (`ot`), his screens (`ui`, `use`, `att`).

## What was adapted for the live app (he was written for 1.3.0)
- **A supplier's bill** (1.5.0) is one entry that lists its loads: "બધા N નું ભેગું બિલ" writes exactly that (it used to cut the amount into
  the loads); loads that are in a bill are not offered again and do not "lack their money".
- **Loans** carry no site, a transfer needs none; **interest** (`int`) names its lender, or he asks (1.5.0).
- **Attendance**: one way a day, by names or by heads (1.4); "as last time" looks back 31 days; a line taken out earlier does not bring its old
  overtime back (1.5.4). A day that has not come, or one long gone, is said on the card (1.4).
- **The owner's own pocket below zero is his capital** ("મૂડીમાંથી ₹…", 1.5.2): no red minus, no "money will run out"; a supervisor's still is a mistake.
- **Openings**: his welcome brings the logo, the name CONVEX_TRACKER and "by Darvin" (the name since 1.6.2), so the intro of 1.5.4 plays only when his welcome is switched off (or was there
  already today, if set to once a day); over a shortcut (`?do=`) or an invite link he does not come at all.
- **The clock of a man**: "હીરા 6 થી 8 OT" becomes "2 કલાક OT" (`clkOt`), "હીરા 9 થી 6 હાજર" a whole day (`clkDay`); his bare times stay with `lnRoll`, which asks.
- **Overtime** (1.6.3): how OT counts lives in the app itself (`dev/src/js/08c-ot.js`), not here. He reads the way out of a line ("4 કલાક OT ડબલ",
  "દોઢી", "સિંગલ"), else takes the rule of that gang, shows the sum on the card, and writes through the app's own `otEnc`; a line that sets a
  rule ("હવેથી OT ડબલ ગણવી") is no entry: it opens the app's form. "હીરા ડબલ હાજરી" is still two days' hajri, not OT.
- **A client's bill** (1.6.4): `lnRaNo` finds its number ("RA બિલ 4 1840000" is RA-4), `lnParts` puts gross, cuts and net in one order and works the
  net out when it is not told (`LN.net`; a cut typed on the card works it out again), `billSum` shows the sum and warns when it does not agree.
  In 1.6.2 and 1.6.3 a second function called `billSum` had taken its place: `dev/test/names.js`, run by every build, now stops that.
- **Several entries in one breath** (1.6.4): `lulls` puts a pause behind a statement that ends without a verb ("… 2 કલાક OT", "… 500 UPI",
  "…, કુલ 44000", "… 365 લેખે") where the next one begins; `breath` does it behind a verb.
- **A list of men** (1.6.4): `lnRoll` writes a roll out before anything else reads it: "Hira P, Ramila A, Jivan ½", "હીરા 1 + 2 OT", "OT: હીરા 2,
  રમીલા 3", "હીરા 2 કલાક, રમીલા 3 કલાક OT", "…, બંનેનો OT ડબલ", "હાજર હીરા, રમીલા, ગેરહાજર સંજય". Each man gets his own words, in the tongue of the
  line. It touches only a stretch that tells of nothing but men and their day; a figure alone counts as a day only under a heading or for two men
  and more, and never beside a word of money. Its words are in `ROLL`. A total at the end ("કુલ 5") is held against the list.
- **A man in no list** (1.6.4): his money, his day and his overtime are held back with a question and "+ નવો મજૂર", and never put on the man told
  beside him (`newName`, `newMan`, `attNew`).
- **A client's bill with no verb** (1.6.4): "GETCO RA-4 બિલ 850000" asks whether the money came or the bill was only handed in (`lnBillQ`).
- **What stands on no card** (1.6.5): `lnLost` goes over every line about men after the cards are made: a figure, a man or crew of the list, a day, OT or a
  word nobody understood, that no card holds, is asked ("… આ card માં લીધું નથી. Card બરાબર છે?"). `NOLOSS` lists the words that change nothing.
- **Rules before the reader** (1.6.5): `lnFirst` runs `lnFirst0` on the message as it was written and, when a rule fires only then, on the message with its
  number words turned into figures (`inFigures`). `lnFirst0` first takes the message apart as a whole: `lnList` (the numbers of a list), `lnHeads` (heads of a
  report, whose pocket it was, a total on top), `lnSettle` (a settlement told with its reckoning: only what was paid now is an entry, and the figures must
  prove each other), `lnTimes` (so many × so much = the whole; "હિસાબ ચૂકવ્યો" over several men), `lnRows` (rows of a register, marks as pictures),
  `lnDays` (several days told at once, never for money and never for a day to come). Then the smaller rules, one comment with its sentence to each.
  A rule only writes a sentence another way, in words the reader knew already; what it has to say to the owner goes to `LN.say`, a question to `lnDoubt`.
- **From - to** (1.6.5): "2-3 કલાક OT", "3 થી 4 કલાક", "પાંચ સાત થેલી" are asked, never taken as the larger figure; "JCB 9 થી 1 ચાલ્યું" is the clock (four hours, a
  pause taken off), but only when no unit follows the second figure; "2-3 દિવસથી નથી આવ્યો" writes today alone and says so.
- **Done, and still to come** (1.6.5): "હીરાને 500 આપ્યા, બાકીના કાલે આપીશ" is an entry and a plan (`done1` in the joining of statements).
- **An order is no entry** (1.6.5): `rateOrder` ("હીરાનો રોજ 700 કરી દો") opens the app's own form with the new wage in it; `figOrder` ("ઉપાડ 1000 નહીં 700 હતો")
  shows the entry that stands.
- **Everyday words in English letters** (1.6.5): some 300 words in the last tables of `tgInit`, taken only as they stand (`TGX`): never offered for a word that
  merely sounds like one of them.
- **A sentence that stops the reader** (1.6.5): `parseSafe` answers with a note; before, the cards of the message before stayed on the screen.
- **A machine's hours by the clock** (1.6.6): before anything else `clkAll` goes over the message line by line. `clkLine` finds the times of a machine
  ("9 થી 1", "9 વાગ્યે ચાલુ … 1 વાગ્યે બંધ", "0900 થી 1300", in words, in English letters, in Hindi), the pauses, the hours told beside them, what the
  machine did ("માટી ભરી": into the note, no goods) and whose it is, and writes the line again with the sum in place of the times ("JCB 8 કલાક"), which the
  older rules know. The times wait in `LN.clk` until the cards are made; `clkLay` puts them into the card's boxes. Morning or evening is settled for all the
  times of a day together (`clkFit`: the arrangement a machine's day most likely had); two that are as likely are asked. A line it is not sure of is left as
  it was said. The reckoning itself (minutes, note, what cannot be) is the app's own: `dev/src/js/15f-hours.js`.
  The price of an hour in any wording ("1200 લેખે", "1200 રૂપિયા કલાક", "કલાકના 1200", "રેટ 1200", "@1200", before the times or behind them) is found by
  `clkPrices`; a price that stands behind goods ("રેતી 2 ગાડી 5000 લેખે") is theirs. Two prices make two entries; where it cannot be told which times each
  belongs to, it is asked.
- **A sum is no question to the books** (1.6.6): `clkSum` answers "9 થી 1 અને 2 થી 6 કેટલા કલાક થાય?" and "JCB 9 થી 6, 1 કલાક રિસેસ, 1200 લેખે કેટલા થાય?" with the
  sum alone; nothing is written. "JCB કેટલા કલાક ચાલ્યું?" is answered for that machine (`machOf`: the name in the note, else in its owner's name) as soon as
  another one stands in the books too.
- **A span of days with its month told once** (1.6.6): `daySpan` writes "1 થી 15 ડિસેમ્બર કેટલો ખર્ચ?" as "1 ડિસેમ્બર થી 15 ડિસેમ્બર …" (it was read as the 15th alone).
- **The stretch of days a question is about** (1.6.7) is worked out in one place, `perRead`: from - to, up to, since, before, after, a month, the last weeks or
  months, a year, a financial year, weekdays. It is written as its first and its last day (`⟦d:…⟧ થી ⟦d:…⟧`), which every answer reads, and `spanOf` names it on the
  card, with the year where it is not this one. Without a year the beginning is the last such day that has been, and the end is the first one after it. A sentence that
  says what was done (`PERDONE`) is an entry: there only from - to is read, only days that have been, and which of them is asked.
- **A day beside an entry** (1.6.7): `perTurn` ("ઓક્ટોબર 19"), `perGlue` ("15 ડિસેમ્બરથી"), `perSize` ("3/4 ઇંચ", "1/2 ટન" are no days), `tgDays` ("17th nov", "nov 14", "17/11"
  in English letters), `yearIs` (the figure behind a day: its year, or the money). `lnDays` writes out every day of a man's attendance, also with the month named, up to ten.
- **Hours of many days** (1.6.7): beside a machine up to 300 hours are hours, never an amount; above 24 the card says that they are of several days.
- **A month with its year** (1.6.7): `monYear` runs before every other rule. The figure behind the name of a month ("નવેમ્બર 2026", "11/2026", "નવેમ્બર'26", "2025 ના નવેમ્બરમાં")
  is its year and never an amount, and so is a year that stands alone in front of an account ("2026 નો કુલ ખર્ચ"); not where rupees, a unit or a bill's number stand beside it (`MYNOT`).
  In an entry the year leaves the sentence and waits in `LN.mo`; a question is left to `perRead`.
- **A month in an entry** (1.6.7): what was paid **for** a month ("નવેમ્બરનું ભાડું", "ગયા મહિનાનું ભાડું", "જૂન થી ઓગસ્ટનું") goes into the note (`monSaid`), the entry is of today; paid **in** a
  month that is over ("નવેમ્બરમાં હીરાને 2000 આપ્યા") asks for the day (`monIn`); attendance of a whole month to be written down asks for the day too (`monDays`: one card, one day).
- **Attendance asked without a question word** (1.6.7): "હીરાની નવેમ્બરની હાજરી", "હીરાની 1 થી 5 ડિસેમ્બરની હાજરી", "OT બતાવો". `askHaj` makes a question of it, only in a message of one line and
  only when nothing is told: no figure, no "હાજર", no word of writing.
- **Wages of any days** (1.6.7): `statsIn` gives a man's or a gang's days, overtime, earnings and what was paid, from the app's own `labStats` / `gangStats`: whole months as they are, the days at both
  ends one by one. `earnedIn` puts what was earned first when the pay of a stretch is asked. "પગાર" with no name is the wages of all, never the whole expense.
- **A tap on one of several names** (1.6.7): `tapped` asks the same question again, of him alone (`ONLY`), so that the days that were asked for stay.
- **Sync with the app closed** (1.4): the worker never sends his notes. A JSON backup with his notes can be put back.

## His notes in the Sheet (script 1.6.0, since 23 December 2026, with the owner's yes)
Tenders, BOQ, RA figures, letters, dates, reminders, the firms' details and camera counts are records of type `mud`:
`{ id, t, k, s?, d, v, u, by, bu?, x? }`; ids look like `mud…`, `mudmu`, `mudsmh`, `mudcam_<site>_<date>`, `clo_<site>_<date>`. The app sends
them only to a script that says `mud: 1` in its answer to the owner, in a round of their own after the entries. The script (`storeMud_`,
`pullMud_` in `dev/apps-script/part2.js`):
1. takes them from the **owner** only and keeps them in a hidden tab of their own, `_mud` (received, by, record, id, u): one row for each
   version, the newest `u` wins, the newest three versions of a paper stay, older ones are emptied (their rows stay: devices count rows);
2. **never** gives one to a member: what a member's phone asks for is read from the three other logs only;
3. takes papers of up to 45,000 characters (the largest today, a part of a BOQ, is about 18,000); one that is longer stays on the phone;
4. leaves them out of the readable tabs and of every total;
5. reads them for the owner's devices after every entry has been read, at most about 600,000 characters in one answer. If the tab cannot be
   read, the entries are answered as always.

With an older script the notes simply stay on the phone, even with one that breaks on them (one try fails, then the entries go on without
them; the notes are tried again after six hours). A device that still runs 1.5.4 takes them in without showing them (only its list of deleted
entries names a deleted one "mud").

Tests: `dev/test/v160.test.js` (the script), `dev/test/e2e-160.js` (two phones of the owner and a manager against the real script);
`tests/upgrade_test.py` plays a script that knows them (`mode 'mud'` in `stub.py`), an old one, and one that breaks on unknown types.

## The way back
`python3 dev/build.py --back`, then put `dev/dist` where the site is: the app without him (and without the corrections of its forms that are made
in `app_edits.json`; overtime ways stay), with a cache name of its own and seven small lines, so that it
leaves his notes alone and does not show or count them. It opens on the same data; his notes stay in the store (and in the Sheet) unseen and
are there again when he comes back. The Sheet's script can stay as it is: 1.6.0 serves both.

Good to know: camera pictures stay on the phone (IndexedDB `munim-cam`) and never go to the Sheet or into the backup · all his other data on the
phone is in `S.meta` (mua muai muc mucl mui mux mub mj3 mutalk fest mudok mudt) and localStorage (munim mu-* mj* fest3 clo-typ) · none of his
top-level names is one of the app's (merge.py checks it) · festival dates run to 2031 (`FE_MOVE` in munim.js; Dhanteras 2029 is left out, not
confirmed) · the photo reader's files are kept on the phone in a cache of their own (`munimji-ocr-1`): raise that name in merge.py, app_edits.json
and here if the files ever change.
