// app/main.js — העלייה, מפת הפעולות והניווט
import { appConfigure, getDeviceId, netTimeout } from '../core/util.js';
import { eraKeys, pendCount, sbWatch } from '../core/sync.js';
import { lsGet, lsOpen, lsSet } from '../core/storage.js';
import { MIRROR, mirrorKey, mirrorTables } from '../core/mirror.js';
import { logAwait } from '../core/log.js';
import { bootRun } from '../core/boot-run.js';
import { GAUTH_ACTIONS, gauthCardHTML, gauthClientOpts, gauthGate, gauthHeaders, gauthIsAdmin, gauthPeople, gauthPeopleLoad, gauthUser } from '../core/gauth.js';
import { actWire, alertClose, closeAsk, closeModal, esc, modalDismiss, openModal, shellBare, swApply, swHideUpdate, uiNoDialog } from '../core/ui.js';
import { KEY_CHUMASH, KEY_TH_PEOPLE, KEY_SHNAYIM, KEY_TANYA_DAY, KEY_HAYOM, KEY_RAMBAM, KEY_TANYA, KV_TABLE, MSG_SET_WHO, MSG_SET_MINE, MSG_NAV_CHART, PARSHIOT, MSG_NAV_SHARE, MSG_NAV_HOME, MSG_NAV_SETTINGS, MSG_LIB, MSG_FIND, PUSH_TABLES, SUPABASE_ANON_KEY,
         SUPABASE_URL, TABLES } from './constants.js';
import { S, shell, view } from './state.js';
import { flipInit, pageRestore } from './flip.js';
import { tintSet, selKey, sOwnOnly, sPickRawAny, PICKERS, chumashCur, shnayimCur, hayomCur, lessonPickOpen, pickerFilter, pickerOpen, pinchEnd, pinchMove, pinchReset, pinchStart, pzSwipeMove, pzSwipeStart, readTap, rambamCur, stripEnd, sPendKey, sPendKeyOf, sPickSet, sQ, sStripRows, sSyncNow, sSyncPull,
         sTableMeta, tanyaCur, tyCur, tyShowSet , lessonShare , sbtFill } from './domain.js';
import { siteOpen, siteClose, DND_KEY, KEEP_KEY, swSync, dndHTML, booksPick, chartPick, chartClose, chartTap, coversWarm, dndToggle, shelfIn, shelfOpen, shelfReturn } from './screens/home.js';
import { contMore, contRemove, findFill, lessonMark, libCur, libHTML, libIs, libTab, libUp } from './screens/lib.js';
import { soundsInit } from './sound.js';
import { rambamMorehFill, rambamMount, rambamScreenHTML, rambamVilnaFill } from './screens/rambam.js';
import { chumashMount, chumashScreenHTML } from './screens/chumash.js';
import { tanyayMorehFill, tanyayMount, tanyayScreenHTML } from './screens/tanyay.js';
import { minhagFill, shnayimMount, shnayimScreenHTML, specialFill, specialPick } from './screens/shnayim.js';
import { hayomMount, hayomScreenHTML } from './screens/hayom.js';
import { tanyaMount, tanyaScreenHTML } from './screens/tanya.js';
import { icon } from './icons.js';
import { todayChumash, todayDow, todayHayom, todayKria, todayRambam, todayRambam1, todayShnayim, todayTanyaDay, todayTanyaWeek, todayTehillimDay, weekParasha } from './calendar.js';
import { bookCur, bookMount, bookOf, bookPickers, bookScreenHTML, rchCur, thCur, thPeopleAdd, thPeopleDel, thPeopleKind, thPeopleOpen, thPeopleSave } from './books.js';
import { BOOKS } from './data.js';
import { keepStart } from './keep.js';

Object.assign(PICKERS, bookPickers());

// ── החיווט ──
// החיווט נמסר בשומרי קריאה — ה-CFG מוגדרים בהמשך, והשומר קורא אותם בזמן הקריאה ולא בזמן המסירה.
appConfigure({
  get LOG_CFG() { return LOG_CFG; },
  get DEV_CFG() { return DEV_CFG; },
  get DOM_ACTIONS() { return DOM_ACTIONS; },
  get GAUTH_CFG() { return GAUTH_CFG; },
  get NOTIFY_CFG() { return NOTIFY_CFG; },
  get ERA_CFG() { return ERA_CFG; },
  get LS_CFG() { return LS_CFG; },
  get MIRROR_CFG() { return MIRROR_CFG; },
  get PEND_CFG() { return PEND_CFG; },
  get PL_CFG() { return PL_CFG; },
  get PUSH_CFG() { return PUSH_CFG; },
  get RTY_CFG() { return RTY_CFG; },
  get saveRefresh() { return saveRefresh; }
});

// הכניסה עם Google (core/gauth.js) — הלקוח של האפליקציה; וההתראות (core/push.js) — המשתמש מזוהה מול השער באסימון הסשן
var GAUTH_CFG = {
  sb: function () { return S.sb; },
  // כרטיס החשבון — בחלון «הגדרות», שאין לו מסך משלו
  card: function (title, inner) { return '<div class="ga-card"><div class="ga-sec">' + esc(title) + '</div>' + inner + '</div>'; }
};
// «הגדרות» — מסך משלו, לכל מי שנכנס: מתג ההשתקה בזמן לימוד (באפליקציה המותקנת) ורכיב החשבון (core/gauth.js) —
// «משתמשים» בו למנהל בלבד; השורה התחתונה חוזרת ממנו
// המנהל — בורר «ההגדרות של»: המתגים של כל משתמש, והרשימה מהעותק שבמכשיר, ומהשרת בכל כניסה למסך
function setWho() { return gauthIsAdmin() ? view.who : ''; }
function setWhoHTML() {
  var me = String((gauthUser() || {}).login || '').toLowerCase();
  var l = gauthPeople().filter(function (p) { return p.login !== me; });
  if (!l.length) return '';
  return '<label class="set-who"><span>' + esc(MSG_SET_WHO) + '</span><select id="set-who" aria-label="' + esc(MSG_SET_WHO) + '"><option value="">' + esc(MSG_SET_MINE) + '</option>' +
    l.map(function (p) { return '<option value="' + esc(p.login) + '"' + (p.login === view.who ? ' selected' : '') + '>' + esc(p.name) + '</option>'; }).join('') + '</select></label>';
}
function setCur() { return 'settings|' + setWho() + '|' + gauthPeople().map(function (p) { return p.login; }).join(); }
function settingsScreenHTML() {
  var dnd = dndHTML(setWho());
  return '<section class="lb-pg set-page"><h1>' + esc(MSG_NAV_SETTINGS) + '</h1>' +
    setWhoHTML() + (dnd ? '<div class="ga-card set-dnd">' + dnd + '</div>' : '') + gauthCardHTML() + '</section>';
}
function settingsOpen() {
  closeModal();
  view.who = '';
  go('settings');
  gauthPeopleLoad().then(function (ok) { if (ok && view.screen === 'settings') sRender(); });
}
document.addEventListener('change', function (e) {
  if (!e.target || e.target.id !== 'set-who') return;
  view.who = e.target.value;
  sRender();
});
var NOTIFY_CFG = {
  auth: async function () { return { headers: await gauthHeaders() }; },
  user: function () { return gauthUser(); }
};

var MIRROR_CFG = {
  prefix: self.APP.prefix + 'mirror_',
  tables: function () { return TABLES.map(function (m) { return m.t; }); },
  // ריק ומוצהר — שדה חסר נקרא «לא נשאל», וריק נקרא «נמדד ואין».
  noPush: [],
  empty:  function () { return []; },
  clean:  function (t, rows) { return sStripRows(t, rows); },
  loaded: function () { sOwnOnly(); },
  fail:   function (where, e) { console.error('[mirror] ' + where, e); },
};

var LS_CFG = {
  cachePrefix: self.APP.id + '-',
  logKey: 's_ls_log',
  dismissKey: 's_sw_dismissed',
  // מפתח שאינו במרשם נמחק בעלייה.
  keys: function () {
    return [LS_CFG.logKey, LS_CFG.dismissKey, DEV_CFG.key, PEND_CFG.key,
            LOG_CFG.logQueueKey, AUTO_KEY, DND_KEY, KEEP_KEY]
      .concat(eraKeys(), mirrorTables().map(mirrorKey));
  }
};

var DEV_CFG = { key: 's_device_id' };

var LOG_CFG = {
  client: function () { return S.sb; },
  logQueueKey: 's_log_queue',
  device: function () { try { return getDeviceId(); } catch (e) { return null; } },
  // אין כניסה ולכן אין שם משתמש — המכשיר הוא הזהות היחידה, ושדה מומצא היה עדות שאיש לא מסר.
  user: function () { return null; }
};

var PEND_CFG = {
  key: 's_pending',
  // סימון שקידומתו אינה כאן יורד בעלייה — אין לו כותב ואין שורה שתידחף ותוריד אותו.
  marks: function () { return PUSH_TABLES.map(function (t) { return sPendKeyOf(t, ''); }); },
  redraw: function () { }
};

var RTY_CFG = {
  flush:   function () { return sSyncNow(); },
  pending: function () { try { return pendCount() > 0; } catch (e) { return false; } },
};

var PL_CFG = {
  every:  3000,
  // אין כניסה — הבדיקה המחזורית פעילה כל עוד הלשונית גלויה.
  active: function () { return document.visibilityState !== 'hidden'; },
  seen:   function () { return S._sSeenTs; },
  note:   function (ts) { S._sSeenTs = ts; },
  ok:     function () { S._lastSeenOk = Date.now(); },
  pull:   function () { return sSyncNow(); },
  client: function () { return S.sb; },
  table:  function () { return KV_TABLE; },
};

var PUSH_CFG = {
  tables: PUSH_TABLES,
  chunk:  500,
  delay:  400,
  rows:   function (t) { return MIRROR[t] || []; },
  key:    function (t, row) { return sPendKey(t, row); },
  send:   function (t, rows) {
    var m = sTableMeta(t);
    return netTimeout(S.sb.from(t).upsert(rows, { onConflict: m.key }));
  },
  run:    function () { sSyncNow(); },
};

var ERA_CFG = {
  prefix: self.APP.prefix,
  client: function () { return S.sb; },
  table:  function () { return KV_TABLE; },
  refresh: function () { return sSyncNow(); },
  log:    function (action, entries) { return logAwait(action, entries); }
};

function saveRefresh() { sRender(); }

document.title = self.APP.name;

// ── הרינדור ──
// הבחירה שמצוירת כבר אינה מצוירת מחדש — משיכה מהענן אינה מוחקת עמודים שנטענו ולוחות שנפתחו.
// בבית ובספריה (app/screens/lib.js) — שורת הניווט הצפה; בשיעור — הדף על כל המסך, וסרגל הקריאה נאסף בגלילה.
function sRender() {
  var root = sQ('#view');
  if (!root) { uiNoDialog('sRender', 'view'); return; }
  var lib = libIs(view.screen), read = !lib && view.screen !== 'settings';
  var bk = bookOf(view.screen);
  var cur = view.screen === 'settings' ? setCur() : bk ? (bk.people ? thCur() + ':' + JSON.stringify(sPickRawAny(KEY_TH_PEOPLE)) : bk.rch ? rchCur() + ':' + JSON.stringify(sPickRawAny(KEY_TH_PEOPLE)) : bookCur(bk)) : lib ? libCur(view.screen) : view.screen === 'tanya' ? tanyaCur()
    : view.screen === 'hayom' ? hayomCur() : view.screen === 'chumash' ? chumashCur() : view.screen === 'shnayim' ? shnayimCur() : view.screen === 'tanyay' ? tyCur() : rambamCur();
  var fresh = view.shown[view.screen] !== cur || !root.firstChild || root.dataset.screen !== view.screen;
  if (fresh) {
    root.dataset.from = root.dataset.screen || '';
    root.dataset.screen = view.screen;
    if (view.screen === 'settings') root.innerHTML = settingsScreenHTML();
    else if (bk) { root.innerHTML = bookScreenHTML(view.screen); bookMount(view.screen); }
    else if (lib) { root.innerHTML = libHTML(view.screen); coversWarm(); shelfReturn(root.dataset.from); }
    else if (view.screen === 'tanya') { root.innerHTML = tanyaScreenHTML(); tanyaMount(); }
    else if (view.screen === 'hayom') { root.innerHTML = hayomScreenHTML(); hayomMount(); }
    else if (view.screen === 'chumash') { root.innerHTML = chumashScreenHTML(); chumashMount(); }
    else if (view.screen === 'shnayim') { root.innerHTML = shnayimScreenHTML(); shnayimMount(); }
    else if (view.screen === 'tanyay') { root.innerHTML = tanyayScreenHTML(); tanyayMount(); }
    else { root.innerHTML = rambamScreenHTML(); rambamMount(); }
    stripEnd();
    view.shown = {};
    view.shown[view.screen] = cur;
    document.body.dataset.pgkey = !read ? '' : view.screen + '|' + cur;
    pageRestore();
    if (read) lessonMark(view.screen, document.body.dataset.pgkey);
  }
  document.body.classList.toggle('reading', read);
  document.body.classList.toggle('shelf', !read);
  tintSet(view.screen);
  navOn();
  swSync();
  window.dispatchEvent(new Event('scroll')); // סרגל הסנכרון של הליבה נמדד מחדש — מעל השורה התחתונה של המסך הזה
  if (fresh || !read) barsIntro();
  shellBare(false);
}

// ── ההיסטוריה ──
// כל מעבר — מסך או בחירה — רשומה בהיסטוריה של הדפדפן; «חזור» וכפתור החזרה של הטלפון חוזרים אליה.
// d — עומק הרשומה: בראשונה אין לאן לחזור, ו«חזור» הולך לבית.
function navState(d) {
  var P = PICKERS[view.screen];
  return { screen: view.screen, v: P ? P.cur() : null, d: d };
}
// הדפדפן אינו משחזר גלילה בחזרה — המסך שחוזרים אליו עולה לראשו, כמו בכל מעבר.
try { history.scrollRestoration = 'manual'; } catch (e) { /* דפדפן ישן */ }
function navDepth() { return (history.state && history.state.d) || 0; }
function navPush() { try { history.pushState(navState(navDepth() + 1), ''); } catch (e) { /* בלי היסטוריה — הניווט עובד בלעדיה */ } }
window.addEventListener('popstate', function (e) {
  chartClose();
  siteClose();
  var st = e.state;
  view.screen = st && st.screen ? st.screen : 'home';
  var P = PICKERS[view.screen];
  if (P && st && typeof st.v === 'number' && st.v !== P.cur()) sPickSet(P.key, st.v);
  sRender();
  navTop();
});

// השורות שבשיעור — גלויות בפתיחה, כדי שיראו שהן קיימות, ונאספות מעצמן אחרי שלוש שניות; ומשם — רק בהקשה על הדף, והדפדוף אינו מחזיר אותן.
// שיעור שאין בו עמודים (פרקים אישיים שעוד לא נרשמו) — השורות נשארות.
var BARS_MS = 3000, _barsT = 0;
function barsHide() {
  clearTimeout(_barsT);
  if (document.body.classList.contains('reading') && sQ('#now-body > .pages')) document.body.classList.add('calm');
}
function barsIntro() {
  clearTimeout(_barsT);
  document.body.classList.remove('calm');
  if (document.body.classList.contains('reading')) _barsT = setTimeout(barsHide, BARS_MS);
}
function barsToggle() { clearTimeout(_barsT); document.body.classList.toggle('calm'); }
// מסך חדש עולה לראשו.
function navTop() {
  barsIntro();
  window.scrollTo({ top: 0 });
}

// ── השיעור של היום ──
// בכניסה לשיעור, פעם ביום לכל לימוד ולכל משתמש, הבחירה עוברת לשיעור של היום לפי הלוח; בחירה ביד נשארת עד מחר — לאותו משתמש.
var AUTO_KEY = 's_auto_day';
function bkIndexByGroup(k, name) {
  var b = BOOKS[k], i = 0, g, n;
  if (!b) return null;
  for (g = 0; g < b.groups.length; g++) {
    n = b.groups[g][0].replace(/^פרשת /, '');
    if (n === name) return i;
    i += b.groups[g][1].length;
  }
  return null;
}
var AUTO = {
  rambam: function () { return [KEY_RAMBAM, todayRambam()]; },
  tanya: function () { return [KEY_TANYA, todayTanyaWeek()]; },
  tanyay: function () { return [KEY_TANYA_DAY, todayTanyaDay()]; },
  hayom: function () { return [KEY_HAYOM, todayHayom()]; },
  chumash: function () { return [KEY_CHUMASH, todayChumash()]; },
  shnayim: function () { return [KEY_SHNAYIM, todayShnayim()]; },
  'bk-thd': function () { return ['bk_thd', todayTehillimDay()]; },
  'bk-thw': function () { return ['bk_thw', todayDow()]; },
  'bk-sidk': function () { return ['bk_sidk', todayKria()]; },
  // סידור — כל בוקר מתחילים להתפלל מחדש: ברכות השחר וקרבנות
  'bk-sid': function () { return ['bk_sid', 0]; },
  // ספר המצוות — מחזור של 339 ימים שרץ עם שלושת הפרקים, מאותו יום (כ״ז ניסן תשמ״ד)
  'bk-shm': function () { return ['bk_shm', todayRambam()]; },
  // פרק אחד — מחזור של 1017 ימים, מאותו יום
  'bk-r1': function () { return ['bk_r1', todayRambam1()]; },
  'bk-chassidus': function () { var i = bkIndexByGroup('chassidus', PARSHIOT[weekParasha()[0]]); return i === null ? null : ['bk_chassidus', i]; }
};
function autoPick(screen) {
  var f = AUTO[screen];
  if (!f) return;
  var d = new Date(), today = d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(), seen = {};
  var ak = selKey(AUTO_KEY);
  try { seen = JSON.parse(lsGet(ak, '{}')) || {}; } catch (e) { seen = {}; }
  if (seen[screen] === today) return;
  var kv = f();
  if (!kv) return;
  sPickSet(kv[0], kv[1]);
  seen[screen] = today;
  lsSet(ak, JSON.stringify(seen));
}

function go(screen) {
  autoPick(screen);
  view.screen = screen;
  sRender();
  navPush();
  navTop();
}

// בחירה חדשה נכתבת לטבלת ההגדרות ומסתנכרנת לכל המכשירים, והמסך עולה לראשו.
function pickGo(key, v) {
  sPickSet(key, v);
  sRender();
  navPush();
  navTop();
}

// השורה התחתונה — צפה, ואחת בכל מקום: גלולה (בית · ספריה · תרשים) ולידה עיגול — בשיעור השיתוף (עמודי השיעור שבמסך, lessonShare), ובשאר החיפוש; בשיעור היא נאספת עם הסרגל העליון.
function botBarHTML() {
  var it = function (act, ico, lab, id) { return '<button class="bb-it" data-act="' + act + '"' + (id ? ' data-id="' + id + '"' : '') + '>' + icon(ico) + '<span>' + esc(lab) + '</span></button>'; };
  var rnd = function (cls, attr, lab, ico) { return '<button class="nv-sr ' + cls + '" ' + attr + ' aria-label="' + esc(lab) + '">' + icon(ico) + '</button>'; };
  return '<div class="nv"><div class="nv-tb">' + it('lib-go', 'home', MSG_NAV_HOME, 'home') + it('lib-go', 'books', MSG_LIB, 'lib') + it('chart-open', 'chart', MSG_NAV_CHART) + '</div>' +
    rnd('nv-share', 'data-act="lesson-share"', MSG_NAV_SHARE, 'share') + rnd('nv-find', 'data-act="lib-go" data-id="find"', MSG_FIND, 'search') + '</div>';
}
// הלשונית של המסך הנוכחי — ברקע רך
function navOn() {
  var on = libTab(view.screen);
  document.querySelectorAll('.nv [data-id]').forEach(function (b) { b.classList.toggle('on', b.dataset.id === on); });
}

// תוספת בראש השיעור — הגיליון נסגר, התוספת נפתחת (ומתמלאת בפעם הראשונה) והמסך עולה אליה.
function secOpen(id, fill) {
  closeModal();
  var sec = sQ('#' + id), box = sQ('#' + id + '-pages');
  if (!sec || !box) { uiNoDialog('secOpen', id); return; }
  sec.classList.remove('hidden');
  if (fill && !box.firstChild) fill(box);
  barsHide();
  sec.scrollIntoView({ block: 'start' });
}

// ── מפת הפעולות ──
var DOM_ACTIONS = {
  'tab-go': function (el) { closeModal(); go(el.dataset.id); },
  'books-open': function () { booksPick(view.screen); },
  'chart-open': function () { chartPick(); },
  // האתר — צעד בהיסטוריה, כך שכפתור החזרה סוגר אותו ולא את האפליקציה
  'site-open': function (el) { closeModal(); siteOpen(el.dataset.id); navPush(); },
  'site-close': function () { if (siteClose()) history.back(); },
  'chart-close': function () { chartClose(); },
  // מהתרשים — לתחילת חלק בתוך ספר: בחומש — העלייה הראשונה של הפרשה, ובמנוע הספרים — הפריט הראשון של הקבוצה; השיעור של היום אינו גובר עליו.
  'chart-at': function (el) {
    var s = el.dataset.s, g = el.dataset.g, kv = s === 'chumash' ? [KEY_CHUMASH, PARSHIOT.indexOf(g) * 7] : ['bk_' + s.slice(3), bkIndexByGroup(s.slice(3), g)];
    if (kv[1] === null || kv[1] < 0) { uiNoDialog('chart-at', g); return; }
    autoPick(s);
    sPickSet(kv[0], kv[1]);
    view.screen = s;
    sRender();
    navPush();
    navTop();
  },
  // ספר שנפתח בבורר — הבורר עולה מעל התרשים, והתרשים נסגר רק כשנבחר חלק; ספר שנפתח ישר — התרשים נסגר.
  'chart-go': function (el) { var a = el.dataset.a; chartTap(a ? function () { if (a !== 'lesson-pick') chartClose(); DOM_ACTIONS[a](el); } : null); },
  'lesson-share': function () { lessonShare(); },
  // הבית והספריה — מסך אחר; ובחזרה מאוסף או מסדרה — כפתור החזרה של הדפדפן, ובלי היסטוריה — הספריה
  'lib-go': function (el) { if (el.dataset.id === view.screen) navTop(); else go(el.dataset.id); if (el.dataset.id === 'find') { var q = sQ('#lb-q'); if (q) q.focus(); } },
  'lib-back': function () { if (navDepth()) history.back(); else go(libUp(view.screen)); },
  'cont-more': function (el) { contMore(el.dataset.id); },
  'cont-rm': function (el) { contRemove(el.dataset.id); sRender(); },
  'lesson-pick': function (el) { lessonPickOpen(el.dataset.id); },
  // הספר יוצא מהכריכה, נפתח והדף מתפרש
  'shelf-open': function (el) { var to = el.dataset.screen; shelfOpen(el, function () { shelfIn(function () { go(to); }); }); },
  'lesson-go': function (el) { closeModal(); chartClose(); go(el.dataset.id); },
  // הקשה על הדף — השורות מופיעות, ובהקשה נוספת נאספות; הדפדוף — בגרירה בלבד
  'read-toggle': function () { readTap(function (x, y) { if (pinchReset()) return; barsToggle(); }); },
  'pick-open': function (el) { tyShowSet(null); pickerOpen(el.dataset.k); },
  'pick-go': function (el) {
    closeModal();
    var P = PICKERS[el.dataset.k];
    if (!P) { uiNoDialog('pick-go', el.dataset.k); return; }
    pickGo(P.key, +el.dataset.id);
  },
  'rambam-next': function (el) { pickGo(KEY_RAMBAM, +el.dataset.id); },
  'tanya-next':  function (el) { pickGo(KEY_TANYA, +el.dataset.id); },
  'hayom-next': function (el) { pickGo(KEY_HAYOM, +el.dataset.id); },
  'chumash-next': function (el) { pickGo(KEY_CHUMASH, +el.dataset.id); },
  'shnayim-next': function (el) { pickGo(KEY_SHNAYIM, +el.dataset.id); },
  'tanyay-next': function (el) { pickGo(KEY_TANYA_DAY, +el.dataset.id); },
  'bk-next': function (el) { var P = PICKERS[el.dataset.k]; if (!P) { uiNoDialog('bk-next', el.dataset.k); return; } pickGo(P.key, +el.dataset.id); },
  // תהלים — הגדרת הפרקים האישיים: גיליון עם שורה לכל אדם, גרירה לסדר ושמירה.
  'th-people-open': function () { thPeopleOpen(); },
  'th-people-add': function () { thPeopleAdd(); },
  'th-people-kind': function (el) { thPeopleKind(el.dataset.t); },
  'th-people-del': function (el) { thPeopleDel(el.dataset.id); },
  'th-people-save': function () { if (!thPeopleSave()) return; closeModal(); sRender(); },
  // מתג השנה בבורר — מחליף את החלוקה המוצגת; הבחירה נשמרת רק בלחיצה על יום.
  'ty-type': function (el) { tyShowSet(el.dataset.id); pickerOpen('tanyay'); },
  // התוספות בראש השיעור — נפתחות מתחתית הבורר ונסגרות ב-✕.
  'minhag-open': function () { secOpen('minhag', minhagFill); },
  'special-open': function () { specialPick(); },
  'special-go': function (el) {
    if (!specialFill(+el.dataset.id)) { uiNoDialog('special-go', 'special'); return; }
    secOpen('special');
  },
  'sec-close': function (el) { var x = sQ('#' + el.dataset.id); if (x) x.classList.add('hidden'); },
  'moreh-open': function (el) {
    var id = el && el.dataset.id;
    if (id === 'ty') { var b = sQ('#moreh-pages'); if (b) b.textContent = ''; secOpen('moreh', tanyayMorehFill); return; }
    secOpen('moreh', function (box) { rambamMorehFill(box, id); });
  },
  // מהדורת וילנא ושיעורים בספר התניא — בראש המסך, כמו מורה השיעור, ונסגרים ב-✕.
  'vilna-toggle': function (el) {
    var b = sQ('#vil-pages'); if (b) b.textContent = '';
    secOpen('vil', function (box) { rambamVilnaFill(box, +el.dataset.id); });
  },
  'sbt-toggle': function (el) {
    var b = sQ('#sbt-pages'); if (b) b.textContent = '';
    secOpen('sbt', function (box) { sbtFill(box, el.dataset.k, +el.dataset.id); });
  },
  'ask-yes': function () { closeAsk(true); },
  'ask-no':  function () { closeAsk(false); },
  'modal-close': function () { modalDismiss(); },
  'alert-close':    function (el) { alertClose(el); },
  'sw-apply': function (el) { swApply(el); },
  'sw-dismiss': function () { swHideUpdate(); }
};

// ── המאזינים הגלובליים ──
// מאזין אחד לכל אירוע, בהאצלה מ-document — המסכים נבנים מחדש בכל רינדור, ומאזין שנקשר לאלמנט מת איתו.
Object.assign(DOM_ACTIONS, GAUTH_ACTIONS, { 'settings-open': function () { settingsOpen(); } });
actWire(DOM_ACTIONS);

document.addEventListener('input', function (e) {
  var el = e.target;
  if (el && el.dataset && el.dataset.inp === 'pick-q') pickerFilter(el.value);
  if (el && el.dataset && el.dataset.inp === 'lib-q') findFill(el.value);
});

flipInit();

// מתגי המעטפת (השתקה · מסך דולק) — הקישור עצמו עובר למעטפת, וכאן המתג מתהפך במקום.
document.addEventListener('click', function (e) {
  var a = e.target.closest && e.target.closest('.shelf-dnd');
  if (!a) return;
  setTimeout(function () { dndToggle(a); }, 0);
});

// touchmove אינו פסיבי — הצביטה עוצרת את הגלילה של הדפדפן בזמן שהיא מותחת את הדף.
document.addEventListener('touchstart', pinchStart, { passive: true });
document.addEventListener('touchmove', pinchMove, { passive: false });
document.addEventListener('touchend', pinchEnd);
document.addEventListener('touchcancel', pinchEnd);
// גרירה באצבע אחת בעמוד מוגדל — המעבר לעמוד הסמוך מקצה העמוד.
document.addEventListener('touchstart', pzSwipeStart, { passive: true });
document.addEventListener('touchmove', pzSwipeMove, { passive: true });

// ── העלייה ──
function sBoot() {
  shell.sRender = sRender;
  var bb = sQ('#botbar');
  if (bb) bb.innerHTML = botBarHTML();
  // הליבה עולה לפני הציור הראשון — המסך עולה מהמראה, והסימונים הממתינים מוצגים מהשנייה הראשונה.
  bootRun();
  soundsInit(); // הצלילים מוכנים מראש
  sRender();
  try { history.replaceState(navState(0), ''); } catch (e) { /* בלי היסטוריה */ }
  sSyncPull().then(function () { sRender(); });
  keepStart(); // אחרי הסנכרון הראשון — הפרקים האישיים מהמראה
}

// האחסון נפתח לפני כל קריאה ממנו — אחרי שה-CFG הוגדרו, כי המרשם קורא אותם.
await lsOpen();
// הלקוח — עם הסשן של האפליקציה (core/gauth.js), לפני הכניסה ולפני הסנכרון
S.sb = sbWatch(window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY, gauthClientOpts()));
window.bootOk();
// הכניסה — מסך הכניסה מעל הכל, עד שנכנס משתמש מהרשימה; והסנכרון רק אחריה
await gauthGate();
sBoot();
