// app/screens/lib.js — הבית, הספריה, האוספים, הסדרה והחיפוש — במבנה של Apple Books
import { closeModal, esc, openModal } from '../../core/ui.js';
import { HEB_DOW, hebDate } from '../../core/hebrew.js';
import { dayToday } from '../../core/util.js';
import { gauthUser } from '../../core/gauth.js';
import { COVER_TINT, HOME_ROWS, KEY_LAST_LESSON, KEY_LAST_PAGE, LESSONS, LIB_ORDER, LINKS, MSG_BACK, MSG_BOOKS_N, MSG_CHUMASH, MSG_COLS, MSG_FIND, MSG_FIND_NONE, MSG_FIND_PH, MSG_HAYOM_YOM,
         MSG_HOME, MSG_HOME_ACC, MSG_HOME_CONT, MSG_HOME_DAY, MSG_HOME_DONE, MSG_HOME_MORE, MSG_HOME_PAGE, MSG_HOME_PART, MSG_HOME_RM, MSG_HOME_TODAY, MSG_HOME_WEEK, MSG_LIB, MSG_PARTS, MSG_RAMBAM_3,
         MSG_SERIES, MSG_SHNAYIM, MSG_SOON, MSG_TANYA_DAY, MSG_TANYA_WEEK, PARSHIOT } from '../constants.js';
import { chLabel, coverUrl, hyLabel, lessonAppHref, lessonOf, lessonOpen, rambamLabel, sPickRawAny, sPickSet, tanyaLabel, tyLabel } from '../domain.js';
import { todayChumash, todayDow, todayHayom, todayKria, todayRambam, todayRambam1, todayShnayim, todayTanyaDay, todayTanyaWeek, todayTehillimDay, weekParasha } from '../calendar.js';
import { bookLabel } from '../books.js';
import { BOOKS } from '../data.js';
import { icon } from '../icons.js';

// ── המסכים ──
// home — הבית · lib — הספריה · cols — האוספים · col-<מספר> — אוסף אחד (HOME_ROWS) · ser-<ספר> — ספר בעל חלקים · find — החיפוש.
// ספר שנפתח מהתרשים בלבד (CHART_BOOKS) אינו כאן בשום מקום, וגם לא ב«נפתחו לאחרונה» וב«נלמדו היום».
function libIs(screen) { return screen === 'home' || screen === 'lib' || screen === 'cols' || screen === 'find' || /^(col|ser)-/.test(screen); }
// הלשונית שמסומנת — אוסף וסדרה הם חלק מהספריה
function libTab(screen) { return screen === 'home' || screen === 'find' ? screen : libIs(screen) ? 'lib' : ''; }

function lessonAny(k) { return LESSONS.concat(LINKS).filter(function (l) { return l.k === k; })[0] || null; }

// ── הכריכה ──
// כל הכריכות בגודל אחד — הקבצים 1000×1500 (2:3). ספר בעל חלקים — שתי כריכות זו מאחורי זו.
function coHTML(l) {
  return '<span class="co"><img src="' + coverUrl(l, 'front') + '" width="1000" height="1500" alt="" decoding="async"></span>';
}
function tint(k, up, dn, deg) {
  var c = COVER_TINT[k], f = function (m) { return 'rgb(' + c.map(function (v) { return Math.min(255, Math.round(v * m)); }).join() + ')'; };
  return 'style="background:linear-gradient(' + deg + 'deg,' + f(up) + ',' + f(dn) + ')"';
}

// ── מה למדו ──
// רשומה לכל לימוד שנפתח, מהאחרון: s — המסך · k — השם שבסרגל · t — הבחירה · p — מפתח העמוד · d — היום; לכל משתמש, ומסתנכרן בין המכשירים שלו.
// נשמרים כל לימודי היום, ולפניהם — עד CONT_N.
var CONT_N = 8;
function lessonList() {
  var v = sPickRawAny(KEY_LAST_LESSON);
  return (Array.isArray(v) ? v : v ? [v] : []).filter(function (r) { var l = r && lessonOf(r.s); return !!l && lessonOpen(l); });
}
function lessonMark(screen, pgkey) {
  var k = document.querySelector('#readbar .rb-k'), b = document.querySelector('#readbar .rb-pick b');
  if (!k || !b || !lessonOf(screen)) return;
  var rec = { s: screen, k: k.textContent.trim(), t: b.textContent.replace(/\s*·\s*/g, ' · ').replace(/\s+/g, ' ').trim(), p: pgkey, d: dayToday() };
  var old = lessonList();
  if (old[0] && JSON.stringify(old[0]) === JSON.stringify(rec)) return;
  sPickSet(KEY_LAST_LESSON, [rec].concat(old.filter(function (r) { return r.s !== screen; })).filter(function (r, i) { return i < CONT_N || r.d === rec.d; }));
}
// הסרה מ«נפתחו לאחרונה» ומ«נלמדו היום» — ספר שנפתח בטעות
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
// מה ייפתח בלחיצה, בלימוד לפי הלוח שנפתח לאחרונה ביום קודם — השיעור של היום (autoPick)
function todayOf(screen) {
  if (screen === 'bk-thw') return bkToday('thw', todayDow());
  if (screen === 'bk-sidk') return bkToday('sidk', todayKria());
  var e = dayList().concat(weekList()).filter(function (x) { return x[1] === screen; })[0];
  return e ? subOf(e) : '';
}
function contHTML(r) {
  var l = lessonOf(r.s), pages = sPickRawAny(KEY_LAST_PAGE) || {}, pg = pages[r.p], line = String((r.d !== dayToday() && todayOf(r.s)) || r.t || '').replace(/ · שנה (רגילה|מעוברת)$/, ''); // סוג השנה בתניא היומי — בבורר בלבד
  if (pg && pg.d === dayToday() && pg.i > 0) line += ' · ' + MSG_HOME_PAGE + (pg.i + 1);
  return '<div class="ct" ' + tint(l.k, 1.35, .85, 135) + '><button class="ct-go" ' + openAttr(l, r.s) + '>' + coHTML(l) +
    '<span class="tx"><b>' + esc(r.k || l.lab) + '</b><small>' + esc(line) + '</small></span></button>' +
    '<button class="ct-more" data-act="cont-more" data-id="' + esc(r.s) + '" aria-label="' + esc(MSG_HOME_MORE) + '">' + icon('dots') + '</button></div>';
}
function dayHTML(e) {
  var l = lessonAny(e[0]);
  if (!l || !lessonOpen(l)) return '';
  return '<button class="tp" ' + tint(l.k, 1.6, .7, 180) + ' ' + openAttr(l, e[1]) + '>' + coHTML(l) +
    '<span class="tx"><i>' + esc(MSG_HOME_DAY) + '</i><b>' + esc(e[2]) + '</b><small>' + esc(subOf(e)) + '</small></span></button>';
}
function smallHTML(l, screen, name, sub) {
  return '<button class="wt" ' + openAttr(l, screen) + '>' + coHTML(l) + '<b>' + esc(name) + '</b><small>' + esc(sub) + '</small></button>';
}
// «נלמדו היום» — כל ספר שנפתח היום, פעם אחת, ומתחתיו מה שלמדו בו; בלי מה שנלמד — בלי השורה
function doneHTML() {
  var by = [];
  lessonList().filter(function (r) { return r.d === dayToday(); }).forEach(function (r) {
    var l = lessonOf(r.s), e = by.filter(function (x) { return x.l === l; })[0];
    if (e) e.r.push(r); else by.push({ l: l, r: [r] });
  });
  return secHTML(MSG_HOME_DONE, by.map(function (e) {
    return smallHTML(e.l, e.r[0].s, e.l.lab, e.r.length > 1 ? e.r.length + ' ' + MSG_HOME_PART : String(e.r[0].t).replace(/ · שנה (רגילה|מעוברת)$/, ''));
  }).join(''), '', by.length);
}
function secHTML(title, inner, cls, n) {
  if (!inner) return '';
  return '<section class="lb-sec' + (cls ? ' ' + cls : '') + '"><h2>' + esc(title) + (n ? '<span>' + n + '</span>' : '') + '</h2><div class="lb-car">' + inner + '</div></section>';
}
// התאריך הוא של היום האזרחי — אינו מתחלף בשקיעה.
function dateHTML() {
  var d = new Date(), h = hebDate(d);
  return h.ok ? '<div class="lb-date">' + esc('יום ' + HEB_DOW[d.getDay()] + ' · ' + h.dayLabel + ' ' + h.monthName + ' · ' + h.yearLabelFull) + '</div>' : '';
}
function homeHTML() {
  var u = gauthUser(), nm = String((u && (u.full_name || u.name)) || '').trim();
  return '<header class="lb-hd"><div><h1>' + esc(MSG_HOME) + '</h1>' + dateHTML() + '</div>' +
    '<button class="lb-av" data-act="settings-open" aria-label="' + esc(MSG_HOME_ACC) + '">' + (nm ? esc(nm.charAt(0)) : icon('user')) + '</button></header>' +
    secHTML(MSG_HOME_CONT, lessonList().slice(0, CONT_N).map(contHTML).join(''), 'lb-cont') +
    secHTML(MSG_HOME_TODAY, dayList().map(dayHTML).join(''), 'lb-day') +
    secHTML(MSG_HOME_WEEK, weekList().map(function (e) { var l = lessonAny(e[0]); return l && lessonOpen(l) ? smallHTML(l, e[1], e[2], subOf(e)) : ''; }).join(''), 'lb-band') +
    doneHTML();
}

// ── הספריה ──
function partsOf(l) { return l.subs ? l.subs.length + ' ' + MSG_PARTS : ''; }
function itemHTML(k) {
  var l = lessonAny(k), t, n;
  if (!l) return '';
  n = partsOf(l);
  t = (l.subs ? '<span class="sk">' + coHTML(l) + coHTML(l) + '</span>' : coHTML(l)) + '<span class="mt"><b>' + esc(l.lab) + '</b>' + (n ? ' · ' + esc(n) : '') + '</span>';
  if (l.app || l.url) return '<a class="it" href="' + esc(l.app ? lessonAppHref(l) : l.url) + '">' + t + '</a>';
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
  return '<span class="fan">' + LIB_ORDER.filter(function (k) { return ks.indexOf(k) >= 0; }).slice(0, 3).reverse().map(function (k) { return coHTML(lessonAny(k)); }).join('') + '</span>';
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
  var in_ = screen === 'home' ? homeHTML() : screen === 'lib' ? topHTML(MSG_LIB, '<button class="lb-rd" data-act="lib-go" data-id="cols" aria-label="' + esc(MSG_COLS) + '">' + icon('list') + '</button>') + gridHTML(LIB_ORDER) :
    screen === 'cols' ? colsHTML() : screen === 'find' ? topHTML(MSG_FIND) + '<label class="lb-se">' + icon('search') + '<input id="lb-q" data-inp="lib-q" placeholder="' + esc(MSG_FIND_PH) + '" aria-label="' + esc(MSG_FIND) + '" autocomplete="off"></label><div id="lb-res">' + findHTML('') + '</div>' :
    screen.indexOf('ser-') === 0 ? serHTML(screen.slice(4)) : backHTML() + topHTML(HOME_ROWS[+screen.slice(4)][0]) + gridHTML(HOME_ROWS[+screen.slice(4)][1]);
  return '<section class="lb-pg">' + in_ + '</section>';
}
// מה שמצויר תלוי בו — הבית מצטייר מחדש כשהתחלף היום או כשנוסף לימוד (גם ממכשיר אחר)
function libCur(screen) { return screen === 'home' ? dayToday() + JSON.stringify([sPickRawAny(KEY_LAST_LESSON), sPickRawAny(KEY_LAST_PAGE)]) : screen; }
function libUp(screen) { return /^col-/.test(screen) ? 'cols' : 'lib'; }

export { contMore, contRemove, findFill, lessonMark, libCur, libHTML, libIs, libTab, libUp };
