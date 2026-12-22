/* Munimji.gs : the small helper that works when the app is closed.
   One standalone Apps Script project (V8). No libraries. Free Google account only.
   Script Properties used (set by the owner, never written in this file):
     KEY         long random string; the app sends it with every request
     TG_SECRET   long random string; part of the Telegram webhook address (?tg=...)
     TG_TOKEN    Telegram bot token (optional)
     TG_CHAT     chat id that gets the morning message on Telegram (optional)
     TG_CHATS    comma list of chat ids allowed to send messages to the helper (optional)
     MORNING_HOUR  hour of the morning message, 0 to 23 (optional, default 7)
     SHEET_ID    made by the script itself on first run; do not change */

var VERSION = '1.0';
var TZ = 'Asia/Kolkata';
var OVERDUE_DAYS = 14; // an overdue line older than this is dropped
var STALE_DAYS = 7; // the plan is older than this: say the app was not opened
var MAX_PLAN = 200;
var MAX_INBOX = 200;
var CLOCK_ = null; // tests set a date here; real runs leave it empty

function now_() {
  return CLOCK_ ? new Date(CLOCK_) : new Date();
}
function today_() {
  return Utilities.formatDate(now_(), TZ, 'yyyy-MM-dd');
}
function dayNo_(iso) {
  var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(iso || ''));
  return m ? Math.floor(Date.UTC(+m[1], +m[2] - 1, +m[3]) / 86400000) : NaN;
}
function prop_(k) {
  return PropertiesService.getScriptProperties().getProperty(k) || '';
}
function json_(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}
function same_(a, b) {
  // compares two strings without stopping at the first difference
  a = String(a);
  b = String(b);
  var x = a.length ^ b.length;
  for (var i = 0; i < Math.max(a.length, b.length); i++) x |= (a.charCodeAt(i) || 0) ^ (b.charCodeAt(i) || 0);
  return x === 0;
}

/* ---------- storage: a small Google Sheet of its own ---------- */
function store_() {
  var props = PropertiesService.getScriptProperties();
  var id = props.getProperty('SHEET_ID');
  var ss = null;
  if (id) {
    try {
      ss = SpreadsheetApp.openById(id);
    } catch (e) {
      ss = null;
    }
  }
  if (!ss) {
    ss = SpreadsheetApp.create('Munimji storage');
    props.setProperty('SHEET_ID', ss.getId());
  }
  var out = { ss: ss };
  ['state', 'plan', 'inbox'].forEach(function (n) {
    var sh = ss.getSheetByName(n);
    if (!sh) {
      sh = ss.insertSheet(n);
      // plain text: otherwise Sheets turns "2026-12-21" into a date and a long number into 1E+12
      sh.getRange(1, 1, sh.getMaxRows(), 6).setNumberFormat('@');
    }
    out[n] = sh;
  });
  return out;
}
function txt_(v) {
  // a cell read back as text, even if Sheets made a date of it
  return v instanceof Date ? Utilities.formatDate(v, TZ, 'yyyy-MM-dd') : String(v === null || v === undefined ? '' : v);
}
function getState_(st) {
  var o = {};
  var r = st.state.getLastRow();
  if (r > 0) st.state.getRange(1, 1, r, 2).getValues().forEach(function (x) { o[x[0]] = txt_(x[1]); });
  return o;
}
function setState_(st, k, v) {
  var r = st.state.getLastRow();
  var rows = r > 0 ? st.state.getRange(1, 1, r, 1).getValues() : [];
  for (var i = 0; i < rows.length; i++) {
    if (rows[i][0] === k) {
      st.state.getRange(i + 1, 2).setValue(v);
      return;
    }
  }
  st.state.getRange(r + 1, 1, 1, 2).setValues([[k, v]]);
}
function readPlan_(st) {
  var r = st.plan.getLastRow();
  if (r < 1) return [];
  return st.plan.getRange(1, 1, r, 5).getValues().map(function (x) {
    return { id: txt_(x[0]), d: txt_(x[1]), from: txt_(x[2]), text: txt_(x[3]), lv: Number(x[4]) || 3 };
  });
}
function readInbox_(st) {
  var r = st.inbox.getLastRow();
  if (r < 1) return [];
  return st.inbox.getRange(1, 1, r, 6).getValues().map(function (x) {
    return { id: txt_(x[0]), at: txt_(x[1]), kind: txt_(x[2]), from: txt_(x[3]), text: txt_(x[4]), sub: txt_(x[5]) };
  });
}
function addInbox_(st, items) {
  if (!items.length) return;
  var all = readInbox_(st).concat(items).slice(-MAX_INBOX);
  st.inbox.clear();
  st.inbox.getRange(1, 1, all.length, 6).setValues(all.map(function (x) { return [x.id, x.at, x.kind, x.from, x.text, x.sub]; }));
}
function inboxItem_(kind, from, text, sub) {
  return { id: Utilities.getUuid(), at: now_().toISOString(), kind: kind, from: String(from || '').slice(0, 80), text: String(text || ''), sub: String(sub || '').slice(0, 200) };
}

/* ---------- the web address the app and Telegram talk to ---------- */
function doGet() {
  return ContentService.createTextOutput('Munimji ' + VERSION);
}
function doPost(e) {
  var lock = LockService.getScriptLock();
  try {
    lock.waitLock(20000);
  } catch (err) {
    return json_({ ok: false });
  }
  try {
    var body = {};
    try {
      body = JSON.parse((e && e.postData && e.postData.contents) || '{}') || {};
    } catch (err) {
      return json_({ ok: false });
    }
    var tg = e && e.parameter && e.parameter.tg;
    if (tg !== undefined) return telegram_(tg, body);
    var key = prop_('KEY');
    if (!key || typeof body.key !== 'string' || !same_(body.key, key)) return json_({ ok: false });
    var st = store_();
    if (body.op === 'ping') return json_({ ok: true, v: VERSION });
    if (body.op === 'plan') {
      var items = (Array.isArray(body.items) ? body.items : [])
        .filter(function (x) { return x && isFinite(dayNo_(x.d)) && String(x.text || '').trim(); })
        .slice(0, MAX_PLAN)
        .map(function (x) {
          return [String(x.id || '').slice(0, 60), x.d, isFinite(dayNo_(x.from)) ? x.from : x.d, String(x.text).slice(0, 300), Number(x.lv) || 3];
        });
      st.plan.clear();
      if (items.length) st.plan.getRange(1, 1, items.length, 5).setValues(items);
      setState_(st, 'planAt', today_());
      return json_({ ok: true, n: items.length });
    }
    if (body.op === 'inbox') {
      var list = readInbox_(st);
      st.inbox.clear();
      return json_({ ok: true, items: list });
    }
    return json_({ ok: false });
  } finally {
    lock.releaseLock();
  }
}

/* A message that Telegram sends to the bot's webhook. Anything wrong is dropped without an answer. */
function telegram_(secret, up) {
  var ok = ContentService.createTextOutput('ok');
  var want = prop_('TG_SECRET');
  if (!want || !same_(secret, want)) return ok;
  var m = up && up.update_id !== undefined && up.message;
  if (!m || !m.chat || m.chat.id === undefined) return ok;
  var st = store_();
  var s = getState_(st);
  // Telegram sends an update again when it thinks it failed; the same one is taken once
  if (Number(s.tgLast) >= Number(up.update_id)) return ok;
  setState_(st, 'tgLast', Number(up.update_id));
  var chat = String(m.chat.id);
  var text = String(m.text || '');
  if (/^\/start(@\w+)?(\s|$)/.test(text)) {
    tgSend_(chat, 'Chat id: ' + chat + '\nઆ number script ના TG_CHATS માં લખો.');
    return ok;
  }
  var allowed = prop_('TG_CHATS').split(',').map(function (x) { return x.trim(); }).filter(Boolean);
  if (allowed.indexOf(chat) < 0 || !text.trim()) return ok;
  var who = (m.from && (m.from.first_name || m.from.username)) || '';
  addInbox_(st, [inboxItem_('tg', who, text.slice(0, 1000), '')]);
  return ok;
}
function tgSend_(chat, text) {
  var token = prop_('TG_TOKEN');
  if (!token || !chat) return false;
  try {
    var r = UrlFetchApp.fetch('https://api.telegram.org/bot' + token + '/sendMessage', {
      method: 'post',
      contentType: 'application/json',
      payload: JSON.stringify({ chat_id: chat, text: String(text).slice(0, 3500) }),
      muteHttpExceptions: true,
    });
    return r.getResponseCode() === 200;
  } catch (e) {
    return false;
  }
}

/* ---------- every morning ---------- */
function morningText_(plan, planAt, today) {
  var t = dayNo_(today);
  var due = [],
    late = [];
  plan.forEach(function (x) {
    var d = dayNo_(x.d),
      f = dayNo_(x.from);
    if (!isFinite(d)) return;
    if (d < t) {
      if (t - d <= OVERDUE_DAYS) late.push({ x: x, n: t - d });
    } else if ((isFinite(f) ? f : d) <= t) due.push(x);
  });
  var byLv = function (a, b) { return (a.lv || 3) - (b.lv || 3) || (a.d < b.d ? -1 : a.d > b.d ? 1 : 0); };
  due.sort(byLv);
  late.sort(function (a, b) { return byLv(a.x, b.x); });
  var lines = [];
  if (due.length) {
    lines.push('આજની યાદી:');
    due.forEach(function (x) { lines.push('• ' + x.text); });
  }
  if (late.length) {
    lines.push('મોડું થયેલું:');
    late.forEach(function (o) { lines.push('• ' + o.x.text + ' (' + o.n + ' દિવસ મોડું)'); });
  }
  var age = planAt ? t - dayNo_(planAt) : NaN;
  var stale = isFinite(age) && age > STALE_DAYS;
  if (stale) lines.push('App ' + age + ' દિવસથી ખોલ્યો નથી, એટલે આ યાદી જૂની હોઈ શકે.');
  return { text: lines.join('\n'), n: due.length + late.length, stale: stale };
}
function munimMorning(arg) {
  var st = store_();
  var s = getState_(st);
  var today = today_();
  if (s.lastMorning === today && arg !== 'force') return 'already';
  var plan = readPlan_(st);
  if (!s.planAt && !plan.length) return 'nothing';
  var m = morningText_(plan, s.planAt, today);
  if (!m.text) return 'nothing';
  var head = 'મુનિમજી · ' + today.split('-').reverse().join('-');
  var subject = m.n ? 'મુનિમજી: આજની યાદી (' + m.n + ')' : 'મુનિમજી: App ખોલ્યો નથી';
  var sent = false;
  try {
    if (MailApp.getRemainingDailyQuota() > 0) {
      MailApp.sendEmail(Session.getEffectiveUser().getEmail(), subject, head + '\n\n' + m.text);
      sent = true;
    }
  } catch (e) {}
  if (prop_('TG_TOKEN') && prop_('TG_CHAT')) sent = tgSend_(prop_('TG_CHAT'), head + '\n\n' + m.text) || sent;
  if (sent) setState_(st, 'lastMorning', today);
  return sent ? 'sent' : 'failed';
}

/* ---------- every hour: only the two labels are read ---------- */
function mailKind_(st, s, label, kind, make) {
  var lab = GmailApp.getUserLabelByName(label);
  if (!lab) return [];
  var done = GmailApp.getUserLabelByName('CONVEX-DONE') || GmailApp.createLabel('CONVEX-DONE');
  var since = Number(s['mail_' + kind]) || now_().getTime() - 86400000; // the very first run looks back one day only
  var seen = [];
  try {
    seen = JSON.parse(s['seen_' + kind] || '[]');
  } catch (e) {}
  var out = [],
    top = since;
  GmailApp.search('label:' + label + ' newer_than:2d', 0, 50).forEach(function (th) {
    var took = false;
    th.getMessages().forEach(function (msg) {
      var at = msg.getDate().getTime(),
        id = msg.getId();
      if (at <= since || seen.indexOf(id) >= 0) return;
      out.push(make(msg));
      seen.push(id);
      took = true;
      if (at > top) top = at;
    });
    if (took) th.addLabel(done);
  });
  setState_(st, 'mail_' + kind, top);
  setState_(st, 'seen_' + kind, JSON.stringify(seen.slice(-200)));
  return out;
}
function munimMail() {
  var lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    var st = store_();
    var s = getState_(st);
    var items = mailKind_(st, s, 'CONVEX-BANK', 'bank', function (m) {
      return inboxItem_('bank', m.getFrom(), m.getPlainBody().slice(0, 600), m.getSubject());
    });
    items = items.concat(
      mailKind_(st, s, 'CONVEX-TENDER', 'tender', function (m) {
        return inboxItem_('tender', m.getFrom(), m.getSubject() + '\n' + m.getPlainBody().slice(0, 300), Utilities.formatDate(m.getDate(), TZ, 'yyyy-MM-dd'));
      })
    );
    addInbox_(st, items);
    return items.length;
  } finally {
    lock.releaseLock();
  }
}

/* ---------- one-time setup: safe to run again ---------- */
function setup() {
  var st = store_();
  var hour = Math.min(23, Math.max(0, parseInt(prop_('MORNING_HOUR'), 10) || 7));
  ScriptApp.getProjectTriggers().forEach(function (t) {
    var f = t.getHandlerFunction();
    if (f === 'munimMorning' || f === 'munimMail') ScriptApp.deleteTrigger(t);
  });
  ScriptApp.newTrigger('munimMorning').timeBased().everyDays(1).atHour(hour).inTimeZone(TZ).create();
  ScriptApp.newTrigger('munimMail').timeBased().everyHours(1).create();
  var need = ['KEY', 'TG_SECRET'].filter(function (k) { return !prop_(k); });
  Logger.log('Storage sheet: ' + st.ss.getUrl());
  Logger.log('Morning message at about ' + hour + ':00 (India time); mail check every hour.');
  if (need.length) Logger.log('હજુ Script properties માં આ લખવાના બાકી છે: ' + need.join(', '));
  Logger.log('Next: Deploy > New deployment > Web app > Execute as: Me > Who has access: Anyone. Copy the Web app URL into the app.');
  return st.ss.getUrl();
}
