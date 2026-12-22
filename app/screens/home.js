// app/screens/home.js — מדף הספרים שממנו נכנסים לכל שיעור
import { esc, openModal } from '../../core/ui.js';
import { HEB_DOW, hebDate } from '../../core/hebrew.js';
import { lsGet, lsSet } from '../../core/storage.js';
import { HOME_ROWS, KEY_LAST_LESSON, KEY_LAST_PAGE, MSG_CHUMASH, MSG_HAYOM_YOM, MSG_HOME_CONT, MSG_HOME_GO, MSG_HOME_PAGE, MSG_HOME_TODAY, MSG_RAMBAM_3, MSG_SHNAYIM, MSG_TANYA_DAY, MSG_TANYA_WEEK, PARSHIOT, LESSONS, CHART_BOOKS, LINKS, MSG_BOOKS_TITLE, MSG_CHART_TITLE, MSG_MOREH_CLOSE, MSG_DND, MSG_KEEP, MSG_SOUND, MSG_ONLY_APP, MSG_DND_OFF, MSG_DND_ON, MSG_HOME_TITLE, MSG_SOON } from '../constants.js';
import { chLabel, fileUrl, hyLabel, lessonAppHref, lessonOpen, rambamLabel, sPickRawAny, sPickSet, tanyaLabel, tyLabel } from '../domain.js';
import { dayToday } from '../../core/util.js';
import { todayChumash, todayHayom, todayRambam, todayRambam1, todayShnayim, todayTanyaDay, todayTanyaWeek, todayTehillimDay, weekParasha } from '../calendar.js';
import { bookLabel } from '../books.js';
import { BOOKS } from '../data.js';
import { icon } from '../icons.js';
import { SOUND_KEY, FLIP_FILE, CLOSE_FILE, soundPlay, soundsInit } from '../sound.js';

// ── המדף ──
// שתי קומות: בעליונה השיעורים הראשונים של LESSONS, ובתחתונה השאר ואחריהם הקישורים — הסדר מימין לשמאל.
var TOP_N = 8;

// שדרה לכל ספר — תמונת השדרה של הכריכה (app/covers/<k>-spine.webp), כולן באותו גובה וביחס של התמונה; ובאפור ו«בקרוב» כשאין לספר תוכן.
// שיעור עם מסך או עם חלקים יוצא מהמדף, ואפליקציה אחרת או אתר — קישור.
// cur — המסך הפתוח, כשהמדף בגיליון «החלפת ספר»: הספר שלו בטבעת זהב, והלחיצה עוברת ישר — בלי היציאה מהמדף.
function coverUrl(l, part) { return 'app/covers/' + l.k + '-' + part + '.webp'; }
function spineHTML(l, cur) {
  var st = ' style="background-image:url(' + coverUrl(l, 'spine') + ')" aria-label="' + esc(l.lab) + '"';
  if (!lessonOpen(l) && !l.url) {
    return '<div class="spine off" aria-disabled="true"' + st + '><span class="sp-m">' + esc(MSG_SOON) + '</span></div>';
  }
  var cls = 'spine' + (cur && lessonHas(l, cur) ? ' cur' : '');
  if (l.app || l.url) {
    return '<a class="' + cls + '" href="' + esc(l.app ? lessonAppHref(l) : l.url) + '"' + st + '></a>';
  }
  var act = !cur ? 'shelf-open' : l.subs ? 'lesson-pick' : 'tab-go', id = !cur || l.subs ? l.k : l.screen;
  return '<button class="' + cls + '" data-act="' + act + '" data-id="' + esc(id) + '"' + st + '></button>';
}
// המסך הראשי — כמו בנטפליקס: למעלה «המשך מאיפה שעצרת» (השיעור האחרון שנפתח, ובו השיעור והעמוד), מתחתיו «לימוד היום» —
// כריכה לכל לימוד יומי ובה מה שלומדים היום — ומתחתם שורות הספרייה (HOME_ROWS); כל שורה נגללת לצד, והמסך כולו — למטה.
// ספר יוצא מהכריכה: שיעור עם מסך או עם חלקים, וכרטיס של לימוד (data-screen) — ישר למסך שלו; אפליקציה אחרת או אתר — קישור.
function coverHTML(l) {
  var t = '<img src="' + coverUrl(l, 'front') + '" alt="" decoding="async"><span>' + esc(l.lab) + '</span>';
  if (!lessonOpen(l) && !l.url) return '<div class="cvr off" aria-disabled="true">' + t + '<small>' + esc(MSG_SOON) + '</small></div>';
  if (l.app || l.url) return '<a class="cvr" href="' + esc(l.app ? lessonAppHref(l) : l.url) + '">' + t + '</a>';
  return '<button class="cvr" data-act="shelf-open" data-id="' + esc(l.k) + '">' + t + '</button>';
}
function lessonAny(k) { return LESSONS.concat(LINKS).filter(function (l) { return l.k === k; })[0] || null; }
function rowHTML(title, inner) {
  return '<section class="hm-row"><h2>' + esc(title) + '</h2><div class="hm-scroll">' + inner + '</div></section>';
}
// לימוד היום — [הספר במדף, המסך, השם, מה לומדים היום]
function bkToday(k, i) { var b = BOOKS[k]; return b ? bookLabel(b, i) : ''; }
function todayList() {
  var par = weekParasha()[0];
  return [
    ['chumash', 'chumash', MSG_CHUMASH, function () { return chLabel(todayChumash()); }],
    ['tehillim', 'bk-thd', 'תהלים יומי', function () { return bkToday('thd', todayTehillimDay()); }],
    ['tanya', 'tanyay', MSG_TANYA_DAY, function () { return tyLabel(todayTanyaDay()); }],
    ['hayom-yom', 'hayom', MSG_HAYOM_YOM, function () { return hyLabel(todayHayom()); }],
    ['rambam', 'rambam', MSG_RAMBAM_3, function () { return rambamLabel(todayRambam()); }],
    ['rambam', 'bk-r1', 'פרק אחד', function () { return bkToday('r1', todayRambam1()); }],
    ['rambam', 'bk-shm', 'ספר המצוות', function () { return bkToday('shm', todayRambam()); }],
    ['tanya', 'tanya', MSG_TANYA_WEEK, function () { return tanyaLabel(todayTanyaWeek()); }],
    ['chassidishe-parsha', 'bk-chassidus', 'החסידישע פרשה', function () { return PARSHIOT[par] ? 'פרשת ' + PARSHIOT[par] : ''; }],
    ['chumash', 'shnayim', MSG_SHNAYIM, function () { return PARSHIOT[todayShnayim()] || ''; }]
  ];
}
function todayCardHTML(e) {
  var l = lessonAny(e[0]), sub = '';
  if (!l || !lessonOpen(l)) return '';
  try { sub = e[3](); } catch (err) { console.warn('[home] לימוד היום', e[1], err); }
  return '<button class="cvr dl" data-act="shelf-open" data-id="' + esc(l.k) + '" data-screen="' + esc(e[1]) + '"><img src="' + coverUrl(l, 'front') +
    '" alt="" decoding="async"><span>' + esc(e[2]) + '</span><em>' + esc(sub) + '</em></button>';
}
// השיעור האחרון — נרשם בכל פתיחה של שיעור (lessonMark): המסך, השם שבסרגל, הבחירה ומפתח העמוד.
function lessonMark(screen, pgkey) {
  var k = document.querySelector('#readbar .rb-k'), b = document.querySelector('#readbar .rb-pick b');
  if (!k || !b) return;
  var rec = { s: screen, k: k.textContent.trim(), t: b.textContent.replace(/\s+/g, ' ').trim(), p: pgkey };
  var old = sPickRawAny(KEY_LAST_LESSON);
  if (old && old.s === rec.s && old.k === rec.k && old.t === rec.t && old.p === rec.p) return;
  sPickSet(KEY_LAST_LESSON, rec);
}
function heroHTML() {
  var v = sPickRawAny(KEY_LAST_LESSON);
  if (!v || !v.s) return '';
  var has = function (x) { return lessonHas(x, v.s); }, l = LESSONS.filter(has)[0], bare = !l; // ספר מהתרשים — כרטיס בלי כריכה
  if (bare) l = CHART_BOOKS.filter(has)[0];
  if (!l || !lessonOpen(l)) return '';
  var pages = sPickRawAny(KEY_LAST_PAGE) || {}, pg = pages[v.p], line = v.t || '';
  if (pg && pg.d === dayToday() && pg.i > 0) line += ' · ' + MSG_HOME_PAGE + (pg.i + 1);
  var src = coverUrl(l, 'front'), name = v.k || l.lab;
  // השם שבסרגל, ולפניו שם הספר כשאינו כלול בו — «רמב״ם · פרק אחד», ולא «חומש · חומש יומי»
  if (name.indexOf(l.lab) < 0) name = l.lab + ' · ' + name;
  return '<button class="hero" ' + (bare ? 'data-act="tab-go" data-id="' + esc(v.s) + '">' :
    'data-act="shelf-open" data-id="' + esc(l.k) + '" data-screen="' + esc(v.s) + '">' +
    '<span class="hero-bg" style="background-image:url(' + src + ')"></span><img src="' + src + '" alt="" decoding="async">') +
    '<span class="hero-tx"><small>' + esc(MSG_HOME_CONT) + '</small><b>' + esc(name) + '</b><i>' + esc(line) + '</i>' +
    '<span class="hero-go">' + esc(MSG_HOME_GO) + ' ‹</span></span></button>';
}
function coversHTML() {
  var today = todayList().map(todayCardHTML).join('');
  return heroHTML() + rowHTML(MSG_HOME_TODAY, today) + HOME_ROWS.map(function (r) {
    return rowHTML(r[0], r[1].map(function (k) { var l = lessonAny(k); return l ? coverHTML(l) : ''; }).join(''));
  }).join('');
}
// המלבן שהספר עף ממנו — השדרה כולה, או הכריכה כפי שהיא מצוירת בתוך התמונה (object-fit: contain).
function srcRect(el) {
  var img = el.querySelector && el.querySelector('img'), r = (img || el).getBoundingClientRect();
  if (!img || !img.naturalWidth) return boxOf(r);
  var k = img.naturalWidth / img.naturalHeight, w = Math.min(r.width, r.height * k), h = w / k;
  return { l: r.left + (r.width - w) / 2, t: r.top + (r.height - h) / 2, w: w, h: h };
}
// הכריכות הקדמיות נטענות מראש, ברקע, כדי שתהיינה מוכנות כשהספר עף מהמדף.
var _coversWarm = false;
function coversWarm() {
  if (_coversWarm) return;
  _coversWarm = true;
  var go = function () { LESSONS.concat(LINKS).forEach(function (l) { new Image().src = coverUrl(l, 'front'); }); };
  if (window.requestIdleCallback) requestIdleCallback(go, { timeout: 3000 }); else setTimeout(go, 1500);
}

function shelfHTML(list, cur) {
  return '<div class="shelf-unit"><div class="cubby">' + list.map(function (l) { return spineHTML(l, cur); }).join('') +
    '</div><div class="plank"></div></div>';
}
// שתי הקומות — בבית ובגיליון «החלפת ספר» אחת הן.
function shelvesHTML(cur) {
  var all = LESSONS.concat(LINKS);
  return '<div class="shelves' + (cur ? ' in-sheet' : '') + '">' + shelfHTML(all.slice(0, TOP_N), cur) + shelfHTML(all.slice(TOP_N), cur) + '</div>';
}

// ── החלפת ספר מתוך שיעור ──
// אותו מדף בשתי קומות, בגיליון מלמטה, והספר הפתוח בטבעת זהב.
function lessonHas(l, screen) {
  return l.screen === screen || (l.subs || []).some(function (s) { return s.screen === screen; });
}
function booksPick(screen) {
  openModal(MSG_BOOKS_TITLE, shelvesHTML(screen || 'home'), '');
}

// ── תרשים הספרים ──
// «תורה צוה לנו משה» שבסוף הסידור — העמוד הסרוק עצמו (sid/747), חתוך לתרשים, על כל המסך: שתי אצבעות והקשה כפולה מגדילות,
// כמו עמוד בשיעור. כל תיבה של ספר לחיצה, ושוליה מעומעמים — בלחיצה מתכהים ומשתחררים מיד: ספר שיש לו מסך — נפתח, כמו שדרה בגיליון
// «החלפת ספר», ובעל חלקים — הבורר עולה מעל התרשים; ספר שאין — הלחיצה אינה עושה דבר; וכותרת כללית או חלק בתוך ספר — לתחילתו:
// תורה ובראשית — לבראשית, וכל חומש — לפרשה הראשונה שבו, נביאים — ליהושע, כתובים — לרות, ששה סדרי משנה — לברכות, וכל סדר — למסכת הראשונה.
// החיתוך והתיבות — בפיקסלי הסריקה: [x0, y0, x1, y1]; ספר בלי מפתח — עוד אין לו מסך; ויעד — [המסך, הקבוצה שבו].
var CHART_PAGE = 'sid/747.png', CHART_W = 1600, CHART_H = 2400;
var CHART_CROP = [282, 250, 1334, 2130];
var CHART = [
  ['chumash', [973, 541, 1307, 640], ['chumash', 'בראשית']],
  ['chumash', [1242, 640, 1307, 702], ['chumash', 'בראשית']], ['chumash', [1173, 640, 1242, 702], ['chumash', 'שמות']],
  ['chumash', [1108, 640, 1173, 702], ['chumash', 'ויקרא']], ['chumash', [1040, 640, 1108, 702], ['chumash', 'במדבר']],
  ['chumash', [973, 640, 1040, 702], ['chumash', 'דברים']],
  ['tanach', [641, 542, 973, 724], ['bk-tanach', 'יהושע']], ['tanach', [307, 543, 641, 703], ['bk-tanach', 'רות']],
  ['', [1175, 719, 1241, 750]], ['sifra', [1108, 718, 1169, 750]], ['sifre', [1007, 720, 1074, 751]],
  ['midrash', [474, 783, 806, 847]], ['zohar', [1074, 797, 1209, 846]],
  ['mishnayot', [474, 922, 1144, 990], ['bk-mishnayot', 'ברכות']],
  ['mishnayot', [1045, 990, 1144, 1022], ['bk-mishnayot', 'ברכות']], ['mishnayot', [920, 990, 1045, 1022], ['bk-mishnayot', 'שבת']],
  ['mishnayot', [810, 990, 920, 1022], ['bk-mishnayot', 'יבמות']], ['mishnayot', [700, 990, 810, 1022], ['bk-mishnayot', 'בבא קמא']],
  ['mishnayot', [590, 990, 700, 1022], ['bk-mishnayot', 'זבחים']], ['mishnayot', [474, 990, 590, 1022], ['bk-mishnayot', 'כלים']],
  ['shas-bavli', [642, 1058, 977, 1106]], ['tosefta', [641, 1106, 977, 1153]],
  ['shas-yerushalmi', [476, 1188, 809, 1281]], ['shas-bavli', [809, 1188, 1144, 1281]],
  ['', [644, 1316, 982, 1384]], ['geonim', [644, 1417, 982, 1484]],
  ['rif', [923, 1517, 1145, 1582]], ['rambam', [697, 1517, 923, 1583]], ['rosh', [477, 1517, 697, 1582]],
  ['tur', [478, 1617, 1146, 1650]],
  ['tur-oc', [982, 1650, 1148, 1684]], ['tur-yd', [810, 1650, 982, 1684]], ['tur-eh', [646, 1650, 810, 1684]], ['tur-cm', [478, 1650, 646, 1684]],
  ['mechaber', [478, 1716, 1148, 1792]],
  ['mechaber-oc', [982, 1792, 1148, 1840]], ['mechaber-yd', [811, 1792, 982, 1840]], ['mechaber-eh', [646, 1792, 811, 1840]], ['mechaber-cm', [478, 1792, 646, 1840]]
];
// ספר לפי המפתח — שיעור מהמדף, ספר של התרשים בלבד (CHART_BOOKS), או חלק שלהם (ש״ס, טור).
function chartLesson(k) {
  var hit = null;
  LESSONS.concat(CHART_BOOKS).forEach(function (l) {
    if (l.k === k) hit = l;
    (l.subs || []).forEach(function (s) { if (s.k === k) hit = s; });
  });
  return hit;
}
function chartHTML() {
  var c = CHART_CROP, cw = c[2] - c[0], ch = c[3] - c[1];
  var pc = function (v, d) { return (v * 100 / d).toFixed(3) + '%'; };
  var spots = CHART.map(function (e) {
    var l = chartLesson(e[0]), b = e[1], go = l && lessonOpen(l);
    var st = ' style="left:' + pc(b[0] - c[0], cw) + ';top:' + pc(b[1] - c[1], ch) + ';width:' + pc(b[2] - b[0], cw) + ';height:' + pc(b[3] - b[1], ch) + '"';
    var t = e[2], to = !go ? ' aria-disabled="true"' : t ? ' data-a="chart-at" data-s="' + esc(t[0]) + '" data-g="' + esc(t[1]) + '" aria-label="' + esc(t[1]) + '"' :
      ' data-a="' + (l.subs ? 'lesson-pick' : 'tab-go') + '" data-id="' + esc(l.subs ? l.k : l.screen) + '" aria-label="' + esc(l.lab) + '"';
    return '<button class="ch-spot" data-act="chart-go"' + to + st + '></button>';
  }).join('');
  return '<div class="ch-top"><span>' + esc(MSG_CHART_TITLE) + '</span><button class="ch-x" data-act="chart-close" aria-label="' + esc(MSG_MOREH_CLOSE) + '">' + icon('close') + '</button></div>' +
    '<div class="ch-box"><div class="ch-leaf" data-act="chart-go" style="--ar:' + (cw / ch).toFixed(5) + '"><img alt="" src="' + esc(fileUrl(CHART_PAGE)) +
    '" style="width:' + pc(CHART_W, cw) + ';left:' + pc(-c[0], cw) + ';top:' + pc(-c[1], ch) + ';height:' + pc(CHART_H, ch) + '">' + spots + '</div></div>';
}
function chartBox() { return document.querySelector('#chart.open .ch-box'); }
function chartPick() {
  var w = document.getElementById('chart');
  if (!w) { w = document.createElement('div'); w.id = 'chart'; w.className = 'ch-full'; document.body.appendChild(w); }
  w.innerHTML = chartHTML();
  w.classList.add('open');
  document.body.classList.add('locked');
}
function chartClose() {
  var w = document.getElementById('chart');
  if (!w || !w.classList.contains('open')) return;
  w.classList.remove('open');
  w.innerHTML = '';
  document.body.classList.remove('locked');
}
document.addEventListener('keydown', function (e) { if (e.key === 'Escape') chartClose(); });

// הגדלה — הרוחב בהגדלה z (--z), והנקודה (fx · fy, חלק מהתרשים) נשארת מתחת ל-(mx · my).
var CH_MAX = 4, CH_TAP_MS = 280, CH_TAP_PX = 40;
function chartZoom(z, fx, fy, mx, my) {
  var box = chartBox(), leaf = box && box.querySelector('.ch-leaf');
  if (!leaf) return;
  leaf.style.setProperty('--z', String(z));
  leaf.dataset.z = String(z);
  var B = box.getBoundingClientRect(), L = leaf.getBoundingClientRect();
  box.scrollLeft += (L.left + fx * L.width) - mx;
  box.scrollTop += (L.top + fy * L.height) - my;
}
function chartAt(x, y) {
  var leaf = chartBox().querySelector('.ch-leaf'), L = leaf.getBoundingClientRect();
  return [(x - L.left) / L.width, (y - L.top) / L.height, +leaf.dataset.z || 1];
}
// הקשה בודדת ממתינה רגע, כדי שלא תבלבל הקשה כפולה: כפולה — פעימה של הגדלה (1 ⟵ 2 ⟵ 3 ⟵ 4, ומשם חזרה); בודדת — התיבה.
var chTap = { x: 0, y: 0, t: 0, timer: null, lx: 0, ly: 0, zd: 1 };
document.addEventListener('pointerdown', function (e) { chTap.lx = e.clientX; chTap.ly = e.clientY; }, true);
function chartTap(go) {
  var now = Date.now(), x = chTap.lx, y = chTap.ly;
  if (chTap.timer && now - chTap.t < CH_TAP_MS + 120 && Math.hypot(x - chTap.x, y - chTap.y) < CH_TAP_PX) {
    clearTimeout(chTap.timer); chTap.timer = null;
    var a = chartAt(x, y), z = a[2];
    if (z >= CH_MAX) chTap.zd = -1; else if (z <= 1) chTap.zd = 1;
    chartZoom(Math.min(CH_MAX, Math.max(1, Math.round(z) + chTap.zd)), a[0], a[1], x, y);
    return;
  }
  chTap.x = x; chTap.y = y; chTap.t = now;
  clearTimeout(chTap.timer);
  chTap.timer = setTimeout(function () { chTap.timer = null; if (go) go(); }, CH_TAP_MS);
}
// שתי אצבעות — בזמן הצביטה transform בלבד, ובסופה הרוחב והגלילה לאותו מקום.
var chPz = null;
function chDist(t) { return Math.hypot(t[0].clientX - t[1].clientX, t[0].clientY - t[1].clientY); }
document.addEventListener('touchstart', function (e) {
  var box = chartBox();
  if (!box || e.touches.length !== 2 || !box.contains(e.target)) return;
  var t = e.touches, mx = (t[0].clientX + t[1].clientX) / 2, my = (t[0].clientY + t[1].clientY) / 2, a = chartAt(mx, my);
  chPz = { leaf: box.querySelector('.ch-leaf'), d0: chDist(t), z0: a[2], z: a[2], fx: a[0], fy: a[1], mx: mx, my: my };
  chPz.leaf.style.transformOrigin = (a[0] * 100) + '% ' + (a[1] * 100) + '%';
}, { passive: true });
document.addEventListener('touchmove', function (e) {
  if (!chPz || e.touches.length !== 2) return;
  e.preventDefault();
  chPz.z = Math.min(CH_MAX, Math.max(1, chPz.z0 * chDist(e.touches) / chPz.d0));
  chPz.leaf.style.transform = 'scale(' + (chPz.z / chPz.z0) + ')';
}, { passive: false });
document.addEventListener('touchend', function () {
  if (!chPz) return;
  var p = chPz;
  chPz = null;
  p.leaf.style.transform = '';
  chartZoom(p.z < 1.05 ? 1 : p.z, p.fx, p.fy, p.mx, p.my);
});


// התאריך העברי של היום — מתחת לכותרת: היום בשבוע, התאריך והשנה.
// התאריך הוא של היום האזרחי — אינו מתחלף בשקיעה.
function todayHTML() {
  var d = new Date(), h = hebDate(d);
  if (!h.ok) return '';
  return '<div class="shelf-date">' + esc('יום ' + HEB_DOW[d.getDay()] + ' · ' + h.dayLabel + ' ' + h.monthName + ' · ' + h.yearLabelFull) + '</div>';
}

// השתקת התראות בזמן לימוד — במסך ההגדרות, רק באפליקציה המותקנת: המעטפת קולטת את הקישור ומדליקה «נא לא להפריע» כשהיא בחזית.
// הבחירה נזכרת גם כאן, כדי שהמתג יציג אותה.
var DND_KEY = 's_dnd';
var KEEP_KEY = 's_keep';
// המתגים — כולם כבויים עד שמדליקים, והבחירה נשמרת (המפתחות במרשם, LS_CFG.keys). שלושתם גם בדפדפן:
// באפליקציה המותקנת — השתקה ומסך דולק של המעטפת: הקישור עובר אליה (app-dnd: · app-keep:), והמצב נשמר גם כאן, לתצוגה;
// בדפדפן — מסך דולק מהדפדפן (Wake Lock), וההשתקה מוקפאת — דף אינו יכול להשתיק את הטלפון; הצלילים — של הדף, בשניהם (app/sound.js).
var SHELL_SW = {
  dnd: { key: DND_KEY, label: MSG_DND, scheme: 'app-dnd', web: false },
  keep: { key: KEEP_KEY, label: MSG_KEEP, scheme: 'app-keep', web: true },
  sound: { key: SOUND_KEY, label: MSG_SOUND, scheme: '', web: true }
};
function _inApp() { return /\bwv\b/.test(navigator.userAgent); }
function swHTML(k) {
  var c = SHELL_SW[k], on = lsGet(c.key, '') === '1', app = _inApp();
  if (!app && !c.web) {
    return '<a class="shelf-dnd is-frozen" data-sw="' + k + '" role="switch" aria-checked="false" aria-disabled="true" title="' + esc(MSG_ONLY_APP) + '">' +
      '<span>' + esc(c.label) + '<small>' + esc(MSG_ONLY_APP) + '</small></span><span class="dnd-sw" aria-hidden="true"></span></a>';
  }
  var href = app && c.scheme ? ' href="' + c.scheme + ':' + (on ? 'off' : 'on') + '"' : ' tabindex="0"';
  return '<a class="shelf-dnd" data-sw="' + k + '" role="switch" aria-checked="' + on + '" title="' + esc(on ? MSG_DND_ON : MSG_DND_OFF) + '"' + href + '>' +
    '<span>' + esc(c.label) + '</span><span class="dnd-sw" aria-hidden="true"></span></a>';
}
// השתקת התראות, מסך דולק ורחש הדפדוף — זה מתחת לזה
function dndHTML() {
  return swHTML('dnd') + swHTML('keep') + swHTML('sound');
}
// המתג מתהפך במקום — באפליקציה הקישור כבר עבר למעטפת, וכאן מתעדכנים רק מצבו והקישור הבא.
function dndToggle(el) {
  var c = SHELL_SW[(el && el.dataset.sw) || 'dnd'];
  if (el && el.getAttribute('aria-disabled') === 'true') return;
  var on = lsGet(c.key, '') !== '1';
  lsSet(c.key, on ? '1' : '');
  if (c.key === KEEP_KEY) keepWeb();
  if (c.key === SOUND_KEY && on) soundsInit();
  if (!el) return;
  el.setAttribute('aria-checked', String(on));
  el.title = on ? MSG_DND_ON : MSG_DND_OFF;
  if (_inApp() && c.scheme) el.setAttribute('href', c.scheme + ':' + (on ? 'off' : 'on'));
}
// מסך דולק בדפדפן — Wake Lock כל עוד הדף גלוי והמתג דולק; הדפדפן משחרר אותו כשהדף מוסתר, ולכן נדרש שוב בחזרה.
var _wake = null;
function keepWeb() {
  if (_inApp() || !navigator.wakeLock) return;
  var want = lsGet(KEEP_KEY, '') === '1' && document.visibilityState === 'visible';
  if (want && !_wake) {
    navigator.wakeLock.request('screen').then(function (w) {
      _wake = w; w.addEventListener('release', function () { if (_wake === w) _wake = null; });
    }).catch(function (e) { console.warn('[keep] מסך דולק', e); });
  } else if (!want && _wake) { var w = _wake; _wake = null; w.release().catch(function () {}); }
}
document.addEventListener('visibilitychange', keepWeb);

function homeScreenHTML() {
  return '<section class="shelf-pg"><header class="shelf-hd"><h1>' + esc(MSG_HOME_TITLE) + '</h1>' + todayHTML() + '</header>' + coversHTML() + '</section>';
}

// ── הספר יוצא מהמדף ──
// הספר נבנה פעם אחת, בגודל ובמקום שלו במרכז, והתנועה כולה transform ו-opacity (Web Animations) — ממלבן השדרה אליו (FLIP):
// הרמה · יציאה למרכז · המתנה · הכריכה נפתחת לימין ונמוגה · הדף מתפרש עד שורת הניווט; והחזרה — אותה תנועה בדיוק, הפוך.
// כשמבקשים להפחית תנועה — בלי תנועה כלל. שיעור בעל חלקים עוצר במרכז, ובחירת החלק בגיליון ממשיכה את הפתיחה.
var T_LIFT = 130, T_FLY = 380, T_LBL_AT = 110, T_LBL = 140, T_HOLD = 110, T_OPEN = 340, T_LBL_OUT = 120, T_FULL = 260, T_FADE = 140;
var E_FLY = 'cubic-bezier(.2,.8,.2,1)', E_OPEN = 'cubic-bezier(.5,.1,.4,1)', E_FULL = 'cubic-bezier(.3,.7,.2,1)';
var DIM = 0.32;
var bk = null; // הספר שבדרך: { l, sp, ov, held, going }

function still() {
  try { return matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; }
}
function later(ms, f) { setTimeout(f, ms); }
function lessonByK(k) { return LESSONS.filter(function (l) { return l.k === k; })[0] || null; }

function boxOf(r) { return { l: r.left, t: r.top, w: r.width, h: r.height }; }
// הגובה שמעל שורת הניווט — הדף מתפרש עד אליה, והספר מתמרכז בו.
function areaH() {
  var bb = document.getElementById('botbar'), t = bb && bb.getBoundingClientRect().top;
  return t > 0 && t <= innerHeight ? t : innerHeight;
}
// גודל הספר במרכז — רוחב min(230px, 56% מהמסך) וגובה פי 1.45, ולא יותר מ-64% מגובה המסך.
function midBox() {
  var vw = innerWidth, vh = innerHeight, w = Math.min(230, vw * 0.56), h = w * 1.45;
  if (h > vh * 0.64) { h = vh * 0.64; w = h / 1.45; }
  return { l: (vw - w) / 2, t: (areaH() - h) / 2, w: w, h: h };
}
function fullBox() { return { l: 0, t: 0, w: innerWidth, h: areaH() }; }
// המעבר מהמלבן של הספר במרכז (m) אל מלבן אחר (b) — הזזה והגדלה בלבד.
function flip(b, m, rest) {
  return 'translate(' + (b.l - m.l) + 'px,' + (b.t - m.t) + 'px) scale(' + (b.w / m.w) + ',' + (b.h / m.h) + ')' + (rest ? ' ' + rest : '');
}
function anim(el, kf, ms, ease, delay) {
  return el.animate(kf, { duration: ms, easing: ease || 'linear', delay: delay || 0, fill: 'both' });
}
function done(a, f) { a.onfinish = f; }

// הכריכה — מסגרת כפולה בלחיצה, ארבעה עיטורי פינה בגוון הכריכה (אור וצל, כמו הטבעה), והשם בזהב בתווית שקועה.
// העיטור מצויר לפינה השמאלית העליונה, ומשתקף לשאר.
function ovMake(l) {
  var ov = document.createElement('div'), m = midBox();
  ov.className = 'bk3';
  ov.setAttribute('aria-hidden', 'true');
  ov.innerHTML = '<div class="bk3-dim"></div><div class="bk3-in" style="left:' + m.l + 'px;top:' + m.t + 'px;width:' + m.w + 'px;height:' + m.h + 'px">' +
    '<div class="bk3-rot"><div class="bk3-shade"></div><div class="bk3-pages"></div><div class="bk3-cover">' +
    '<div class="bk3-lbl" style="background-image:url(' + coverUrl(l, 'front') + ')"></div></div></div></div>';
  document.body.appendChild(ov);
  return { el: ov, m: m, dim: ov.querySelector('.bk3-dim'), box: ov.querySelector('.bk3-in'), rot: ov.querySelector('.bk3-rot'),
    shade: ov.querySelector('.bk3-shade'), cover: ov.querySelector('.bk3-cover'), lbl: ov.querySelector('.bk3-lbl') };
}

// השלבים — כל אחד הפוך לעצמו (back), כך שהחזרה היא אותה תנועה.
// יציאה: מהשדרה אל המרכז, עם נטייה עדינה ב-75% מהדרך; הרקע מתכהה, ותמונת הכריכה עולה כשהספר עוד בדרך.
function stFly(o, sp, back, f) {
  var s = flip(srcRect(sp), o.m), z = 'translate(0px,0px) scale(1,1)';
  var pos = back ? [{ transform: z }, { transform: s }] : [{ transform: s }, { transform: z }];
  var a = anim(o.box, pos, T_FLY, E_FLY);
  anim(o.rot, [{ transform: 'perspective(900px) rotateY(0deg)' }, { transform: 'perspective(900px) rotateY(-10deg)', offset: back ? 0.25 : 0.75 }, { transform: 'perspective(900px) rotateY(0deg)' }], T_FLY, E_FLY);
  anim(o.dim, back ? [{ opacity: DIM }, { opacity: 0 }] : [{ opacity: 0 }, { opacity: DIM }], T_FLY, 'ease');
  if (back) anim(o.shade, [{ opacity: 1 }, { opacity: 0 }], 80, 'ease');
  else {
    anim(o.lbl, [{ opacity: 0 }, { opacity: 1 }], T_LBL, 'ease', T_LBL_AT);
    anim(o.shade, [{ opacity: 0 }, { opacity: 1 }], 120, 'ease', T_FLY - 120);
  }
  done(a, f);
}
// הכריכה, ועליה תמונת הכריכה, נפתחת לימין (הציר בצד ימין) ונמוגה; ובסגירה — הפוך.
function stCover(o, back, f) {
  var kf = [{ transform: 'perspective(1100px) rotateY(0deg)', opacity: 1 }, { transform: 'perspective(1100px) rotateY(70deg)', opacity: 0.4, offset: 0.55 },
    { transform: 'perspective(1100px) rotateY(115deg)', opacity: 0 }];
  if (back) { kf = kf.slice().reverse(); kf[1] = { transform: kf[1].transform, opacity: kf[1].opacity, offset: 0.45 }; }
  done(anim(o.cover, kf, T_OPEN, E_OPEN), f);
}
// הדף מתפרש עד כל המסך שמעל שורת הניווט — לבן ובלי צל; ובקיפול — חוזר לגודל הספר.
function stFull(o, back, f) {
  var s = flip(fullBox(), o.m), z = 'translate(0px,0px) scale(1,1)';
  var a = anim(o.box, back ? [{ transform: s }, { transform: z }] : [{ transform: z }, { transform: s }], T_FULL, E_FULL);
  anim(o.shade, back ? [{ opacity: 0 }, { opacity: 1 }] : [{ opacity: 1 }, { opacity: 0 }], 120, 'ease', back ? T_FULL - 120 : 0);
  done(a, f);
}
// הספר נחת בשדרה — היא נגלית מורמת, ויורדת למקומה ונוטה שוב.
function land(o, sp) {
  sp.classList.remove('gone');
  o.el.remove();
  next(function () { sp.classList.remove('up'); });
}
// מעבר בין שני מצבים מתחיל רק אחרי שהדפדפן צייר את הראשון.
function next(f) { requestAnimationFrame(function () { requestAnimationFrame(f); }); }

function shelfOpen(el, onOut) {
  var l = lessonByK(el.dataset.id);
  if (!l || bk) return;
  bk = { l: l, sp: el, ov: null, held: false, going: false };
  if (still() || !el.animate) { bk.held = true; onOut(l); return; }
  el.classList.add('up');
  later(T_LIFT, function () {
    var o = ovMake(l);
    bk.ov = o;
    el.classList.add('gone');
    stFly(o, el, false, function () { bk.held = true; onOut(l); });
  });
}

// המתנה קצרה במרכז, הכריכה נפתחת והדף מתפרש — ובסופו המסך של השיעור נצבע מתחת, והספר נמוג.
function shelfIn(go) {
  if (!bk) { go(); return; }
  var b = bk;
  b.going = true;
  if (still() || !b.ov) { bk = null; go(); return; }
  var o = b.ov;
  later(T_HOLD, function () {
    o.el.classList.add('open');
    soundPlay(FLIP_FILE);
    stCover(o, false, function () {
      stFull(o, false, function () {
        go();
        bk = null;
        done(anim(o.el, [{ opacity: 1 }, { opacity: 0 }], T_FADE, 'ease'), function () { o.el.remove(); });
      });
    });
  });
}

// הגיליון נסגר בלי בחירה — תמונת הכריכה נמוגה, והספר עף בחזרה אל השדרה.
function shelfBack() {
  var b = bk;
  if (!b || b.going) return;
  bk = null;
  if (!b.ov) { b.sp.classList.remove('up', 'gone'); return; }
  var o = b.ov;
  done(anim(o.lbl, [{ opacity: 1 }, { opacity: 0 }], T_LBL_OUT, 'ease'), function () {
    stFly(o, b.sp, true, function () { land(o, b.sp); });
  });
}
function shelfHeld() { return !!(bk && bk.held && !bk.going); }

// הגיליון נסגר — בבחירה (הפתיחה כבר ממשיכה) או בלעדיה.
function shelfWatch() {
  var m = document.getElementById('modal');
  if (!m || !window.MutationObserver) return;
  var mo = new MutationObserver(function () {
    if (m.classList.contains('open')) return;
    mo.disconnect();
    if (shelfHeld()) shelfBack();
  });
  mo.observe(m, { attributes: true, attributeFilter: ['class'] });
}

// חזרה לבית משיעור (from — המסך שעזבו) — אותה תנועה הפוכה: הדף מתקפל, הכריכה נסגרת ותמונתה נמוגה,
// והספר עף בחזרה אל השדרה; רק אחרי שנחת הוא יורד למקומו ונוטה שוב.
function shelfReturn(from) {
  if (!from || still()) return;
  var l = LESSONS.filter(function (x) { return lessonHas(x, from); })[0];
  var sp = l && (document.querySelector('[data-act="shelf-open"][data-screen="' + from + '"]') || document.querySelector('[data-act="shelf-open"][data-id="' + l.k + '"]'));
  if (!l || !sp || !sp.animate) return;
  var o = ovMake(l);
  sp.classList.add('up', 'gone');
  o.el.classList.add('open');
  anim(o.box, [{ transform: flip(fullBox(), o.m) }], 1);
  anim(o.cover, [{ transform: 'perspective(1100px) rotateY(115deg)', opacity: 0 }], 1);
  anim(o.lbl, [{ opacity: 1 }], 1);
  anim(o.shade, [{ opacity: 0 }], 1);
  anim(o.dim, [{ opacity: 0 }, { opacity: DIM }], T_FULL, 'ease');
  stFull(o, true, function () {
    stCover(o, true, function () {
      soundPlay(CLOSE_FILE);
      later(T_HOLD, function () {
        o.el.classList.remove('open');
        done(anim(o.lbl, [{ opacity: 1 }, { opacity: 0 }], T_LBL_OUT, 'ease'), function () {
          stFly(o, sp, true, function () { land(o, sp); });
        });
      });
    });
  });
}

export { lessonMark, DND_KEY, KEEP_KEY, dndHTML, keepWeb, booksPick, chartPick, chartClose, chartTap, coversWarm, dndToggle, homeScreenHTML, shelfBack, shelfHeld, shelfIn, shelfOpen, shelfReturn, shelfWatch };
