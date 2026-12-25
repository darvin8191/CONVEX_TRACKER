/* ---------- the one "+": every kind of entry from one place ---------- */
function sheetNew() {
  const mem = isMember();
  const g = UI.view === 'hajri' && UI.hw && UI.hw !== LOOSE ? gangOf(UI.hg) : null; // the open gang is filled in
  const gd = g ? ' data-g="' + g.id + '"' : '';
  const gp = g && g.pm !== 'member' ? gd : ''; // money to the gang only where it is paid through its contractor
  const big = [];
  const add = (cls, ic, label, attrs) => big.push('<button class="' + cls + '" ' + attrs + '><span class="ic">' + icon(ic) + '</span>' + label + '</button>');
  if (!sites().length) {
    if (isOwner()) add('inc', 'site', 'નવી site', 'data-act="site-new"');
  } else {
    if (can('att')) add('inc', 'hajri', 'હાજરી', 'data-act="new-hajri"');
    if (can('exp')) add('exp', 'rupee', 'ખર્ચ', 'data-act="tx-new" data-t="exp"');
    if (can('mat')) {
      add('neu', 'truck', 'માલ આવ્યો', 'data-act="tx-new" data-t="bill"');
      add('neu', 'clock', 'JCB / મશીનના કલાક', 'data-act="tx-new" data-t="bill" data-c="mach" data-hr="1"');
    }
    if (can('upad')) {
      add('upad', 'up', 'ઉપાડ / ખર્ચી', 'data-act="tx-new" data-t="upad"' + gp);
      add('upad', 'paid', 'મજૂર હિસાબ ચૂકવ્યો', 'data-act="tx-new" data-t="settle"' + gp);
      add('upad', 'ruler', 'માપ બિલ (ઠેકો)', 'data-act="tx-new" data-t="mapa"' + gp);
    }
    if (can('pay')) add('exp', 'swap', 'પાર્ટીને ચૂકવ્યા', 'data-act="tx-new" data-t="pay"');
    if (can('inc')) add('inc', 'income', 'આવક (RA)', 'data-act="tx-new" data-t="inc"');
    if (!mem || can('loan')) add('lin', 'loan', 'ઉછીના લીધા / આપ્યા', 'data-act="tx-new" data-t="lin"'); // a user: his own loans
    if (!mem) {
      add('neu', 'xfer', 'Transfer', 'data-act="tx-new" data-t="xfer"');
      if (depOk()) add('lin', 'bank', 'ડિપોઝિટ (EMD / SD)', 'data-act="tx-new" data-t="dep"');
    }
    if (memberTypes().includes('cnt') || !mem) add('neu', 'calc', 'રોકડ ગણતરી', mem ? 'data-act="cnt-new"' : 'data-act="tx-new" data-t="cnt"');
  }
  const small = [];
  if (sites().length && can('att')) small.push('<button class="chip" data-act="gang-new">+ ગેંગ</button>', '<button class="chip" data-act="lab-new"' + gd + '>+ મજૂર</button>');
  if (!mem || can('exp') || can('mat') || can('pay')) small.push('<button class="chip" data-act="party-new" data-k="vendor">+ પાર્ટી</button>');
  if (mem && can('loan')) small.push('<button class="chip" data-act="party-new" data-k="lender">+ ધીરનાર</button>');
  if (!mem) small.push('<button class="chip" data-act="site-new">+ site</button>', '<button class="chip" data-act="tx-new" data-t="open">Opening balance</button>');
  openSheet(
    'નવી entry' + (curSite() ? ' · ' + (curSite().code || curSite().n) : ''),
    '<div class="pick">' + big.join('') + '</div>' + (small.length ? '<div class="sub" style="margin-top:12px">નવું ઉમેરો</div><div class="chipwrap">' + small.join('') + '</div>' : ''),
    '',
    {
      onMount(o) {
        o.kind = 'pick'; // whatever is picked here opens on its own, the picker closes
      },
    },
  );
}
