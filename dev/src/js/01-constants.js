/* ---------- constants ---------- */
const TYPES = {
  exp: { l: 'ખર્ચ', sign: -1, cls: 'exp', cash: true, site: true, cat: true },
  inc: { l: 'આવક', sign: 1, cls: 'inc', cash: true, site: true, party: 'opt' },
  bill: { l: 'ઉધાર બિલ', sign: 0, cls: 'exp', cash: false, site: true, cat: true, party: true },
  pay: { l: 'પાર્ટીને ચૂકવ્યા', sign: -1, cls: 'exp', cash: true, site: true, party: true },
  upad: { l: 'ઉપાડ', sign: -1, cls: 'upad', cash: true, site: true, lab: true },
  settle: { l: 'મજૂર હિસાબ ચૂકવ્યો', sign: -1, cls: 'upad', cash: true, site: true, lab: true },
  mapa: { l: 'માપ બિલ (ઠેકો)', sign: 0, cls: 'upad', cash: false, site: true, lab: true }, // a contractor earned by measurement: no cash moves
  lin: { l: 'ઉછીના લીધા', sign: 1, cls: 'lin', cash: true, party: true },
  lrep: { l: 'ઉછીના પાછા આપ્યા', sign: -1, cls: 'lout', cash: true, party: true },
  lout: { l: 'ઉછીના આપ્યા', sign: -1, cls: 'lin', cash: true, party: true },
  lrec: { l: 'ઉછીના પાછા મળ્યા', sign: 1, cls: 'lout', cash: true, party: true },
  xfer: { l: 'Transfer', sign: 0, cls: 'neu', cash: true },
  open: { l: 'Opening balance', sign: 1, cls: 'neu', cash: true },
  cnt: { l: 'રોકડ ગણતરી', sign: 0, cls: 'neu', cash: false, site: true, count: true }, // a note of cash counted in hand: moves no money
  // money held by the client (EMD, security deposit, FDR / BG margin): out of the pool, not an expense; it comes back
  dep: { l: 'ડિપોઝિટ આપી (EMD / SD)', sign: -1, cls: 'lout', cash: true, site: true, party: true, dk: true },
  depr: { l: 'ડિપોઝિટ પાછી મળી', sign: 1, cls: 'lin', cash: true, site: true, party: true, dk: true },
};
/** What a deposit is for (stored in `c`). */
const DEP_KINDS = [
  ['emd', 'EMD'],
  ['sd', 'Security Deposit'],
  ['fdr', 'FDR / BG margin'],
  ['oth', 'બીજી'],
];
const TYPE_GROUPS = [
  ['exp', 'inc', 'upad', 'bill', 'pay'],
  ['lin', 'lrep', 'lout', 'lrec'],
  ['settle', 'mapa', 'xfer', 'open', 'cnt'],
  ['dep', 'depr'],
];
const CATS = [
  ['mat', 'મટીરીયલ'],
  ['sent', 'સેન્ટિંગ'],
  ['bhar', 'ભરાઈ'],
  ['chan', 'ચણતર'],
  ['lab', 'છૂટક મજૂરી'],
  ['mach', 'JCB / હાઇડ્રા / મશીન'],
  ['bhad', 'ગાડી ભાડું'],
  ['dsl', 'ડીઝલ'],
  ['hw', 'હાર્ડવેર / દુકાન'],
  ['rep', 'રીપેરિંગ'],
  ['food', 'ચા-નાસ્તો / જમવાનું'],
  ['tool', 'ટૂલ્સ / સામાન'],
  ['off', 'ઓફિસ / મોબાઇલ'],
  ['int', 'વ્યાજ (ઉછીના)'], // interest paid to a lender: a site's expense, shown on the lender's account (not his loan)
  ['oth', 'અન્ય'],
];
/** Money borrowed and lent: an account of its own, in no site's figures or lists. */
const LOAN_T = ['lin', 'lrep', 'lout', 'lrec'];
/** Kinds of work a gang does (the owner can add his own in settings). The keys are the same in the Sheet script. */
const WORKS = [
  ['sent', 'સેન્ટિંગ'],
  ['bhar', 'ભરાઈ'],
  ['chan', 'ચણતર'],
  ['sal', 'સળિયા'],
  ['khod', 'ખોદકામ'],
  ['plas', 'પ્લાસ્ટર'],
  ['chut', 'છૂટક મજૂર'],
];
/** Skills of a gang that is counted by heads (the owner can add his own on the gang). */
const SKILLS = [
  ['kar', 'કારીગર'],
  ['maj', 'મજૂર'],
  ['bai', 'બાઈ'],
];
/** Hajri buttons of a labourer: absent, half, present, one and a half, double. OT hours are added on top. */
const HAJRI_V = [
  [0, 'A'],
  [0.5, '½'],
  [1, 'P'],
  [1.5, '1½'],
  [2, '2'],
];
/** One checkbox each, for every user other than the owner. */
const PERMS = [
  ['att', 'હાજરી, ગેંગ અને મજૂર'],
  ['exp', 'ખર્ચ'],
  ['mat', 'માલ આવ્યો'],
  ['upad', 'ઉપાડ / મજૂર હિસાબ'],
  ['pay', 'પાર્ટીને ચૂકવણી'],
  ['inc', 'આવક (RA બિલ)'],
  ['rep', 'એની sites નો રિપોર્ટ'],
  ['loan', 'ઉછીના — પોતે લીધા / આપ્યા એ નોંધે અને જુએ (owner ના નહીં)'],
];
const PERM_SETS = {
  sup: ['att', 'exp', 'mat'],
  man: ['att', 'exp', 'mat', 'upad', 'pay', 'inc', 'rep'],
};
const MODES = [
  ['cash', 'Cash'],
  ['bank', 'Bank'],
  ['upi', 'UPI'],
];
const PKINDS = [
  ['vendor', 'દુકાન / સપ્લાયર'],
  ['mukadam', 'મુકાદમ / પેટા-કોન્ટ્રાક્ટર'],
  ['client', 'ક્લાયન્ટ / આવક'],
  ['lender', 'ઉછીના (લેણ-દેણ)'],
];
const SITE_COLS = [
  ['#E69F00', '#1C1E21'],
  ['#56B4E9', '#1C1E21'],
  ['#009E73', '#1C1E21'],
  ['#0072B2', '#FFFFFF'],
  ['#D55E00', '#1C1E21'],
  ['#CC79A7', '#1C1E21'],
  ['#F0E442', '#1C1E21'],
  ['#1C1E21', '#FFFFFF'],
];
const MASTER = new Set(['site', 'lab', 'party', 'payer', 'set']);
const MEMBER_TL = { exp: 'ખર્ચ', bill: 'માલ આવ્યો', upad: 'ઉપાડ', settle: 'મજૂર હિસાબ ચૂકવ્યો', mapa: 'માપ બિલ', pay: 'પાર્ટીને ચૂકવ્યા', inc: 'આવક', cnt: 'રોકડ ગણી' };
/** Units of a measurement bill. */
const MAPA_U = ['sqft', 'sqm', 'rft', 'rmt', 'cum', 'cft', 'MT', 'kg', 'નંગ', 'કામ']; // MT / kg: bar bending is paid by weight
const UNITS = ['નંગ', 'થેલી', 'બંડલ', 'ટ્રીપ', 'brass', 'ton', 'kg', 'm³', 'cft', 'ltr', 'ટેન્કર', 'કલાક', 'sqft', 'rmt'];
/*
 * Material items. u1/u2 = usual units for quantity-1 and quantity-2; roy = needs a royalty pass (Gujarat: mineral
 * transported without a pass / delivery challan is illegal transport); steel = bar count per diameter + weight check;
 * kg = weight of one unit-1 (cement bag); rmc = ready-mix (grade, mixer no., batch ticket).
 */
const MAT_ITEMS = [
  { k: 'cem', l: 'સિમેન્ટ', u1: 'થેલી', u2: 'ton', kg: 50 },
  { k: 'stl', l: 'સળિયા (TMT)', u1: 'નંગ', u2: 'kg', steel: true },
  { k: 'snd', l: 'રેતી', u1: 'ટ્રીપ', u2: 'brass', roy: true },
  { k: 'kap', l: 'કપચી', u1: 'ટ્રીપ', u2: 'brass', roy: true },
  { k: 'grt', l: 'ગ્રીટ', u1: 'ટ્રીપ', u2: 'brass', roy: true },
  { k: 'met', l: 'મેટલ', u1: 'ટ્રીપ', u2: 'brass', roy: true },
  { k: 'mur', l: 'મુરમ', u1: 'ટ્રીપ', u2: 'brass', roy: true },
  { k: 'gsb', l: 'GSB', u1: 'ટ્રીપ', u2: 'ton', roy: true },
  { k: 'brk', l: 'ઈંટ', u1: 'નંગ', u2: '' },
  { k: 'fab', l: 'Fly-ash ઈંટ', u1: 'નંગ', u2: '' },
  { k: 'aac', l: 'AAC block', u1: 'નંગ', u2: '' },
  { k: 'rmc', l: 'RMC', u1: 'm³', u2: '', rmc: true },
  { k: 'wat', l: 'પાણી ટેન્કર', u1: 'ટેન્કર', u2: 'ltr' },
  { k: 'dsl', l: 'ડીઝલ', u1: 'ltr', u2: '' },
  { k: 'shu', l: 'સેન્ટિંગ / plywood', u1: 'નંગ', u2: '' },
  { k: 'hw', l: 'હાર્ડવેર', u1: 'નંગ', u2: '' },
  { k: 'ele', l: 'ઇલેક્ટ્રિક', u1: 'નંગ', u2: '' },
  { k: 'plm', l: 'પ્લમ્બિંગ', u1: 'નંગ', u2: '' },
];
const MAT_TOP = ['cem', 'stl', 'snd', 'kap', 'grt', 'brk', 'rmc', 'mur']; // shown as chips; the rest in a list
/** TMT bars: nominal mass kg/m (IS 1786) and batch mass tolerance % (≤10 mm ±7, 12–16 mm ±5, >16 mm ±3). */
const DIAS = [8, 10, 12, 16, 20, 25, 32];
const KGM = { 8: 0.395, 10: 0.617, 12: 0.888, 16: 1.58, 20: 2.47, 25: 3.85, 32: 6.31 };
const BAR_M = 12;
const dTol = (d) => (d <= 10 ? 7 : d <= 16 ? 5 : 3);
const QUAL_RM = ['ઓછો', 'ભીનો', 'ભાંગેલ', 'ગ્રેડ અલગ', 'ફાટેલી થેલી', 'મોડો આવ્યો', 'cube લીધા'];
const BRASS_M3 = 2.832; // 1 brass = 100 cft = 2.832 m³
/** Material detail fields kept on a receipt (everything else on a receipt is a normal entry field). */
const MAT_KEYS = ['it', 'q2', 'qu2', 'veh', 'ch', 'roy', 'wg', 'wt', 'wn', 'br', 'gr', 'ok', 'rm', 'drv'];
