// app/screens/lib.js — הבית, הספריה, האוספים, הסדרה והחיפוש — במבנה של Apple Books
import { closeModal, esc, openModal } from '../../core/ui.js';
import { HEB_DOW, hebDate } from '../../core/hebrew.js';
import { dayToday } from '../../core/util.js';
import { gauthUser } from '../../core/gauth.js';
import { HOME_ROWS, KEY_LAST_LESSON, KEY_LAST_PAGE, LESSONS, LIB_ORDER, LINKS, MSG_BACK, MSG_BOOKS_N, MSG_CHUMASH, MSG_COLS, MSG_FIND, MSG_NAV_COMP, MSG_FIND_NONE, MSG_FIND_PH, MSG_HAYOM_YOM,
         MSG_HOME_ACC, MSG_YECHI, MSG_HOME_CONT, MSG_HOME_MORE, MSG_HOME_PAGE, MSG_HOME_RM, MSG_HOME_TODAY, MSG_HOME_WEEK, MSG_LIB, MSG_PARTS, MSG_RAMBAM_3,
         MSG_SERIES, MSG_SHNAYIM, MSG_SOON, MSG_TANYA_DAY, MSG_TANYA_WEEK, PARSHIOT } from '../constants.js';
import { chLabel, coverUrl, coverCss, hyLabel, lessonAppHref, lessonOf, lessonOpen, rambamLabel, sPickRawAny, sPickSet, tanyaLabel, tyLabel } from '../domain.js';
import { todayChumash, todayHayom, todayRambam, todayRambam1, todayShnayim, todayTanyaDay, todayTanyaWeek, todayTehillimDay, weekParasha } from '../calendar.js';
import { bookLabel } from '../books.js';
import { BOOKS } from '../data.js';
import { compassHTML } from './compass.js';
import { icon } from '../icons.js';

// ── המסכים ──
// home — הבית · lib — הספריה · cols — האוספים · col-<מספר> — אוסף אחד (HOME_ROWS) · ser-<ספר> — ספר בעל חלקים · find — החיפוש · compass — המצפן (compass.js).
// ספר שנפתח מהתרשים בלבד (CHART_BOOKS) אינו כאן בשום מקום, וגם לא ב«נפתחו לאחרונה».
function libIs(screen) { return screen === 'home' || screen === 'lib' || screen === 'cols' || screen === 'find' || screen === 'compass' || /^(col|ser)-/.test(screen); }
// הלשונית שמסומנת — אוסף וסדרה הם חלק מהספריה
function libTab(screen) { return screen === 'home' || screen === 'find' || screen === 'compass' ? screen : libIs(screen) ? 'lib' : ''; }

function lessonAny(k) { return LESSONS.concat(LINKS).filter(function (l) { return l.k === k; })[0] || null; }

// ── הכריכה ──
// כל הכריכות ביחס אחד (2:3): הקטנה, 320×480, שעולה מיד, ובספריה — עליה הקובץ המלא, 1000×1500, כשהוא מפוענח; בשורה קטנה (small) — הקטנה בלבד. ספר בעל חלקים — שתי כריכות זו מאחורי זו.
function coHTML(l, small) {
  var u = coverUrl(l, 'small');
  return '<span class="co" style="' + coverCss(l) + 'background-image:url(' + u + ')"><img src="' + u + '" width="320" height="480" alt="" decoding="sync">' +
    (small ? '' : '<img src="' + coverUrl(l, 'front') + '" width="1000" height="1500" alt="" decoding="async">') + '</span>';
}

// ── נפתחו לאחרונה ──
// ספרים שאינם ברשימות «שיעורים יומיים» ו«פרשת השבוע» ונפתחו היום — הרשימה מתאפסת בכל יום; מהאחרון, עד CONT_N — רשומה לכל לימוד: s — המסך · k — השם שבסרגל · t — הבחירה · p — מפתח העמוד · d — היום;
// לכל משתמש, ומסתנכרן בין המכשירים שלו.
var CONT_N = 8;
function planned(screen) { return dayList().concat(weekList()).some(function (e) { return e[1] === screen; }); }
function lessonList() {
  var v = sPickRawAny(KEY_LAST_LESSON);
  return (Array.isArray(v) ? v : v ? [v] : []).filter(function (r) { var l = r && lessonOf(r.s); return !!l && r.d === dayToday() && lessonOpen(l) && !planned(r.s); }).slice(0, CONT_N);
}
function lessonMark(screen, pgkey) {
  var k = document.querySelector('#readbar .rb-k'), b = document.querySelector('#readbar .rb-pick b');
  if (!k || !b || !lessonOf(screen) || planned(screen)) return;
  var rec = { s: screen, k: k.textContent.trim(), t: b.textContent.replace(/\s*·\s*/g, ' · ').replace(/\s+/g, ' ').trim(), p: pgkey, d: dayToday() };
  var old = lessonList();
  if (old[0] && JSON.stringify(old[0]) === JSON.stringify(rec)) return;
  sPickSet(KEY_LAST_LESSON, [rec].concat(old.filter(function (r) { return r.s !== screen; })).slice(0, CONT_N));
}
// הסרה מ«נפתחו לאחרונה» — ספר שנפתח בטעות
function lessonForget(screen) { sPickSet(KEY_LAST_LESSON, lessonList().filter(function (r) { return r.s !== screen; })); }

// ── הבית ──
function bkToday(k, i) { var b = BOOKS[k]; return b ? bookLabel(b, i) : ''; }
// הלימודים לפי הלוח — [הספר, המסך, השם, מה לומדים]: של היום, ושל השבוע
function dayList() {
  return [
    ['siddur', 'bk-sid', 'סידור', function () { return bkToday('sid', 0); }],
    ['chumash', 'chumash', MSG_CHUMASH, function () { return chLabel(todayChumash()); }],
    ['tehillim', 'bk-thd', 'תהלים יומי', function () { return bkToday('thd', todayTehillimDay()); }],
    ['tanya', 'tanyay', MSG_TANYA_DAY, function () { return tyLabel(todayTanyaDay()); }],
    ['hayom-yom', 'hayom', MSG_HAYOM_YOM, function () { return hyLabel(todayHayom()); }],
    ['rambam', 'rambam', MSG_RAMBAM_3, function () { return rambamLabel(todayRambam()); }],
    ['rambam', 'bk-r1', 'פרק אחד', function () { return bkToday('r1', todayRambam1()); }],
    ['rambam', 'bk-shm', 'ספר המצוות', function () { return bkToday('shm', todayRambam()); }]
  ];
}
function weekList() {
  return [
    ['tanya', 'tanya', MSG_TANYA_WEEK, function () { return tanyaLabel(todayTanyaWeek()); }],
    ['chassidishe-parsha', 'bk-chassidus', 'החסידישע פרשה', function () { var p = PARSHIOT[weekParasha()[0]]; return p ? 'פרשת ' + p : ''; }],
    ['chumash', 'shnayim', MSG_SHNAYIM, function () { return PARSHIOT[todayShnayim()] || ''; }]
  ];
}
function subOf(e) {
  try { return e[3](); } catch (err) { console.warn('[home] שיעורים יומיים', e[1], err); return ''; }
}
// פתיחה של לימוד — הספר עף מהכריכה
function openAttr(l, screen) {
  return 'data-act="shelf-open" data-id="' + esc(l.k) + '" data-screen="' + esc(screen) + '"';
}
// שורה ברשימה — הכריכה, ולידה השם ומה לומדים; more — ⋯ בפינה.
function lineHTML(l, screen, name, sub, more) {
  return '<div class="ln"><button class="ln-go" ' + openAttr(l, screen) + '>' + coHTML(l, true) + '<span class="tx"><b>' + esc(name) + '</b><small>' + esc(sub) + '</small></span></button>' + (more || '') + '</div>';
}
function planHTML(e) { var l = lessonAny(e[0]); return l && lessonOpen(l) ? lineHTML(l, e[1], e[2], subOf(e)) : ''; }
function contHTML(r) {
  var l = lessonOf(r.s), pg = (sPickRawAny(KEY_LAST_PAGE) || {})[r.p], line = String(r.t || '');
  if (pg && pg.d === dayToday() && pg.i > 0) line += ' · ' + MSG_HOME_PAGE + (pg.i + 1);
  return lineHTML(l, r.s, r.k || l.lab, line, '<button class="ln-more" data-act="cont-more" data-id="' + esc(r.s) + '" aria-label="' + esc(MSG_HOME_MORE) + '">' + icon('dots') + '</button>');
}
function secHTML(title, inner) {
  return inner ? '<section class="lb-sec"><h2>' + esc(title) + '</h2><div class="lb-bx">' + inner + '</div></section>' : '';
}
// התאריך הוא של היום האזרחי — אינו מתחלף בשקיעה.
function dateHTML() {
  var d = new Date(), h = hebDate(d);
  return h.ok ? '<span>' + esc('יום ' + HEB_DOW[d.getDay()] + ' · ' + h.dayLabel + ' ' + h.monthName + ' ' + h.yearLabelFull) + '</span>' : '';
}
// ראש הבית וההגדרות — פס אפור: הסמל, השם (ובבית התאריך מתחתיו), ובצד השני עיגול החשבון
function headHTML(name, sub, on) {
  var u = gauthUser(), nm = String((u && u.full_name) || '').trim().split(/\s+/).slice(0, 2).map(function (w) { return w.charAt(0); }).join('');
  return '<header class="lb-top"><svg class="lb-mark" aria-hidden="true"><use href="#app-mark"/></svg><h1>' + esc(name) + sub + '</h1>' +
    '<button class="lb-av" data-act="settings-open" aria-label="' + esc(MSG_HOME_ACC) + '"' + (on ? ' aria-current="page"' : '') + '>' + (nm ? '<b class="lc">' + esc(nm) + '</b>' : icon('user')) + '</button></header>';
}
function homeHTML() {
  return headHTML(self.APP.name, dateHTML(), false) +
    '<div class="lb-day">' + secHTML(MSG_HOME_TODAY, dayList().map(planHTML).join('')) + '<div>' +
    secHTML(MSG_HOME_WEEK, weekList().map(planHTML).join('')) + secHTML(MSG_HOME_CONT, lessonList().map(contHTML).join('')) + '</div></div><p class="lb-yc">' + esc(MSG_YECHI) + '</p>';
}

// ── הספריה ──
function partsOf(l) { return l.subs ? l.subs.length + ' ' + MSG_PARTS : ''; }
function itemHTML(k) {
  var l = lessonAny(k), t, n;
  if (!l) return '';
  n = partsOf(l);
  t = (l.subs ? '<span class="sk">' + coHTML(l) + coHTML(l) + '</span>' : coHTML(l)) + '<span class="mt"><b>' + esc(l.lab) + '</b>' + (n ? ' · ' + esc(n) : '') + '</span>';
  if (l.url) return '<button class="it" data-act="site-open" data-id="' + esc(l.k) + '">' + t + '</button>';
  if (l.app) return '<a class="it" href="' + esc(lessonAppHref(l)) + '">' + t + '</a>';
  if (!lessonOpen(l)) return '<div class="it off" aria-disabled="true">' + t + '</div>';
  return l.subs ? '<button class="it" data-act="lib-go" data-id="ser-' + esc(l.k) + '">' + t + '</button>' : '<button class="it" data-act="shelf-open" data-id="' + esc(l.k) + '" data-screen="' + esc(l.screen) + '">' + t + '</button>';
}
function gridHTML(ks) { return '<div class="lb-gr">' + ks.map(itemHTML).join('') + '</div>'; }
function topHTML(title, more) { return '<header class="lb-hd"><h1>' + esc(title) + '</h1>' + (more || '') + '</header>'; }
function backHTML() { return '<button class="lb-rd lb-bk" data-act="lib-back" aria-label="' + esc(MSG_BACK) + '">' + icon('back') + '</button>'; }
function rowHTML(attr, name, sub, pic) {
  return '<button class="lb-rw" ' + attr + '>' + (pic || '') + '<span>' + esc(name) + (sub ? '<small>' + esc(sub) + '</small>' : '') + '</span>' + icon('go') + '</button>';
}
// אוסף — שלושת הספרים הראשונים שבו לפי סדר הספריה, בערימה: הראשון — מלפנים.
function fanHTML(ks) {
  return '<span class="fan">' + LIB_ORDER.filter(function (k) { return ks.indexOf(k) >= 0; }).slice(0, 3).reverse().map(function (k) { return coHTML(lessonAny(k), true); }).join('') + '</span>';
}
function colsHTML() {
  return backHTML() + topHTML(MSG_COLS) + '<div class="lb-rows lb-cols">' + HOME_ROWS.map(function (r, i) {
    return rowHTML('data-act="lib-go" data-id="col-' + i + '"', r[0], r[1].length + ' ' + MSG_BOOKS_N, fanHTML(r[1]));
  }).join('') + '</div>';
}
// ספר בעל חלקים — הכריכה והשם, ושורה לכל חלק; בחלק שלומדים לפי הלוח — גם מה לומדים בו היום
function serHTML(k) {
  var l = lessonAny(k), day = dayList().concat(weekList());
  if (!l || !l.subs) return '';
  return backHTML() + '<div class="lb-ser"><span class="ser-co">' + coHTML(l) + '</span><div><h1>' + esc(l.lab) + '</h1><p>' + esc(MSG_SERIES + ' · ' + partsOf(l)) + '</p></div></div><div class="lb-rows">' +
    l.subs.map(function (s) {
      if (!s.screen) return '<div class="lb-rw off"><span>' + esc(s.lab) + '<small>' + esc(MSG_SOON) + '</small></span></div>';
      var e = day.filter(function (x) { return x[1] === s.screen; })[0];
      return rowHTML('data-act="shelf-open" data-from="ser" data-id="' + esc(l.k) + '" data-screen="' + esc(s.screen) + '"', s.lab, e ? subOf(e) : '');
    }).join('') + '</div>';
}

// ── החיפוש ──
// בשם הספר ובשם החלק, בלי גרש וגרשיים: הספרים בכריכות, והחלקים בשורות.
function plain(x) { return String(x).replace(/["'׳״]/g, '').trim(); }
function findHTML(q) {
  q = plain(q || '');
  var hit = function (x) { return plain(x).indexOf(q) >= 0; };
  var ks = LIB_ORDER.filter(function (k) { return hit(lessonAny(k).lab); }), rows = [];
  if (q) LIB_ORDER.forEach(function (k) {
    var l = lessonAny(k);
    (l.subs || []).forEach(function (s) { if (s.screen && hit(s.lab)) rows.push(rowHTML('data-act="tab-go" data-id="' + esc(s.screen) + '"', s.lab, l.lab)); });
  });
  if (!ks.length && !rows.length) return '<p class="lb-none">' + esc(MSG_FIND_NONE) + '</p>';
  return (rows.length ? '<div class="lb-rows">' + rows.join('') + '</div>' : '') + (ks.length ? gridHTML(ks) : '');
}
function findFill(q) { var b = document.getElementById('lb-res'); if (b) b.innerHTML = findHTML(q); }

function contMore(screen) {
  var r = lessonList().filter(function (x) { return x.s === screen; })[0];
  if (!r) return;
  openModal(r.k || lessonOf(screen).lab, '<div class="lp-list"><div class="pk-box"><button class="lp-it" data-act="cont-rm" data-id="' + esc(screen) + '"><span class="lp-t">' + esc(MSG_HOME_RM) + '</span></button></div></div>', '');
}
function contRemove(screen) { closeModal(); lessonForget(screen); }

function libHTML(screen) {
  var in_ = screen === 'home' ? homeHTML() : screen === 'compass' ? topHTML(MSG_NAV_COMP) + compassHTML() : screen === 'lib' ? topHTML(MSG_LIB, '<button class="lb-rd" data-act="lib-go" data-id="cols" aria-label="' + esc(MSG_COLS) + '">' + icon('list') + '</button>') + gridHTML(LIB_ORDER) :
    screen === 'cols' ? colsHTML() : screen === 'find' ? topHTML(MSG_FIND) + '<label class="lb-se">' + icon('search') + '<input id="lb-q" data-inp="lib-q" placeholder="' + esc(MSG_FIND_PH) + '" aria-label="' + esc(MSG_FIND) + '" autocomplete="off"></label><div id="lb-res">' + findHTML('') + '</div>' :
    screen.indexOf('ser-') === 0 ? serHTML(screen.slice(4)) : backHTML() + topHTML(HOME_ROWS[+screen.slice(4)][0]) + gridHTML(HOME_ROWS[+screen.slice(4)][1]);
  return '<section class="lb-pg">' + in_ + '</section>';
}
// מה שמצויר תלוי בו — הבית מצטייר מחדש כשהתחלף היום או כשנוסף לימוד (גם ממכשיר אחר)
function libCur(screen) { return screen === 'home' ? dayToday() + JSON.stringify([sPickRawAny(KEY_LAST_LESSON), sPickRawAny(KEY_LAST_PAGE)]) : screen; }
function libUp(screen) { return /^col-/.test(screen) ? 'cols' : 'lib'; }

export { contMore, contRemove, findFill, headHTML, lessonMark, libCur, libHTML, libIs, libTab, libUp };
