// app/screens/home.js — מדף הספרים שממנו נכנסים לכל שיעור
import { esc, openModal } from '../../core/ui.js';
import { HEB_DOW, hebDate } from '../../core/hebrew.js';
import { lsGet, lsSet } from '../../core/storage.js';
import { LESSONS, LINKS, MSG_BOOKS_TITLE, MSG_CHART_TITLE, MSG_MOREH_CLOSE, MSG_DND, MSG_KEEP, MSG_SOUND, MSG_ONLY_APP, MSG_DND_OFF, MSG_DND_ON, MSG_HOME_TITLE, MSG_SOON } from '../constants.js';
import { fileUrl, lessonAppHref, lessonOpen } from '../domain.js';
import { icon } from '../icons.js';
import { SOUND_KEY, FLIP_FILE, CLOSE_FILE, soundPlay, soundsInit } from '../sound.js';

// ── המדף ──
// שתי קומות: בעליונה השיעורים הראשונים של LESSONS, ובתחתונה השאר ואחריהם הקישורים — הסדר מימין לשמאל.
var TOP_N = 8;

// שדרה לכל ספר — עור חום כהה, כולן באותו גובה ובאותו מבנה: פס זהב כפול · השם, מילה בשורה, באזור בגובה קבוע ובאמצעו ·
// פס כפול · רווח · פס כפול · סמל — ספר עברי, השדרה מימין — בעיגול · פס כפול; ובד בהיר ו«בקרוב» כשאין לספר תוכן.
// הרוחב — sp, והשם — sl (הקצר) או lab. שיעור עם מסך או עם חלקים יוצא מהמדף, ואפליקציה אחרת או אתר — קישור.
// cur — המסך הפתוח, כשהמדף בגיליון «החלפת ספר»: הספר שלו בטבעת זהב, והלחיצה עוברת ישר — בלי היציאה מהמדף.
function spineHTML(l, cur) {
  var st = ' style="--w:' + l.sp + 'px"';
  var t = '<span class="sp-b"></span><span class="sp-t">' + (l.sl || l.lab).split(' ').map(function (w) { return '<span>' + esc(w) + '</span>'; }).join('') + '</span><span class="sp-b"></span><span class="sp-gap"></span>';
  if (!lessonOpen(l) && !l.url) {
    return '<div class="spine off" aria-disabled="true"' + st + '>' + t + '<span class="sp-m">' + esc(MSG_SOON) + '</span></div>';
  }
  var cls = 'spine' + (cur && lessonHas(l, cur) ? ' cur' : '');
  t += '<span class="sp-b"></span><span class="sp-e"><i></i></span><span class="sp-b end"></span>';
  if (l.app || l.url) {
    return '<a class="' + cls + '" href="' + esc(l.app ? lessonAppHref(l) : l.url) + '"' + st + '>' + t + '</a>';
  }
  var act = !cur ? 'shelf-open' : l.subs ? 'lesson-pick' : 'tab-go', id = !cur || l.subs ? l.k : l.screen;
  return '<button class="' + cls + '" data-act="' + act + '" data-id="' + esc(id) + '"' + st + '>' + t + '</button>';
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
  spFit();
}

// ── תרשים הספרים ──
// «תורה צוה לנו משה» שבסוף הסידור — העמוד הסרוק עצמו (sid/747), חתוך לתרשים, על כל המסך: שתי אצבעות והקשה כפולה מגדילות,
// כמו עמוד בשיעור. כל תיבה לחיצה, ושוליה מעומעמים: ספר שיש לו מסך — נפתח, כמו שדרה בגיליון «החלפת ספר», והפתוח בטבעת זהב;
// ספר שאין — הלחיצה אינה עושה דבר; וחלק בתוך ספר — לתחילתו: חומש — לפרשה הראשונה, נביאים — ליהושע, כתובים — לתהלים, סדר במשנה — למסכת הראשונה.
// החיתוך והתיבות — בפיקסלי הסריקה: [x0, y0, x1, y1]; ספר בלי מפתח — עוד אין לו מסך; ויעד — [המסך, הקבוצה שבו].
var CHART_PAGE = 'sid/747.png', CHART_W = 1600, CHART_H = 2400;
var CHART_CROP = [282, 250, 1334, 2130];
var CHART = [
  ['chumash', [975, 540, 1308, 640]],
  ['chumash', [1242, 640, 1308, 702], ['chumash', 'בראשית']], ['chumash', [1173, 640, 1242, 702], ['chumash', 'שמות']],
  ['chumash', [1108, 640, 1173, 702], ['chumash', 'ויקרא']], ['chumash', [1040, 640, 1108, 702], ['chumash', 'במדבר']],
  ['chumash', [975, 640, 1040, 702], ['chumash', 'דברים']],
  ['tanach', [640, 540, 975, 725], ['bk-tanach', 'יהושע']], ['tanach', [308, 540, 640, 700], ['bk-tanach', 'תהלים']],
  ['', [1175, 718, 1242, 752]], ['', [1108, 718, 1168, 752]], ['', [1007, 718, 1075, 752]],
  ['midrash', [475, 783, 810, 847]], ['zohar', [1075, 798, 1210, 847]], ['mishnayot', [475, 925, 1145, 990]],
  ['mishnayot', [1045, 990, 1145, 1022], ['bk-mishnayot', 'ברכות']], ['mishnayot', [920, 990, 1045, 1022], ['bk-mishnayot', 'שבת']],
  ['mishnayot', [810, 990, 920, 1022], ['bk-mishnayot', 'יבמות']], ['mishnayot', [700, 990, 810, 1022], ['bk-mishnayot', 'בבא קמא']],
  ['mishnayot', [590, 990, 700, 1022], ['bk-mishnayot', 'זבחים']], ['mishnayot', [475, 990, 590, 1022], ['bk-mishnayot', 'כלים']],
  ['', [642, 1058, 978, 1102]], ['', [642, 1102, 978, 1152]],
  ['shas-yerushalmi', [475, 1193, 808, 1280]], ['shas-bavli', [808, 1193, 1145, 1280]],
  ['', [645, 1315, 968, 1383]], ['', [645, 1418, 968, 1483]],
  ['', [923, 1518, 1145, 1583]], ['rambam', [698, 1518, 923, 1583]], ['', [478, 1518, 698, 1583]],
  ['', [478, 1615, 1145, 1680]], ['', [478, 1715, 1148, 1840]],
  ['', [1002, 1875, 1125, 1925]], ['', [835, 1875, 955, 1925]], ['', [667, 1875, 785, 1925]], ['', [498, 1875, 618, 1925]]
];
// ספר מהמדף לפי המפתח — שיעור, או חלק של שיעור (ש״ס).
function chartLesson(k) {
  var hit = null;
  LESSONS.forEach(function (l) {
    if (l.k === k) hit = l;
    (l.subs || []).forEach(function (s) { if (s.k === k) hit = s; });
  });
  return hit;
}
function chartHTML(cur) {
  var c = CHART_CROP, cw = c[2] - c[0], ch = c[3] - c[1];
  var pc = function (v, d) { return (v * 100 / d).toFixed(3) + '%'; };
  var spots = CHART.map(function (e) {
    var l = chartLesson(e[0]), b = e[1], go = l && lessonOpen(l);
    var st = ' style="left:' + pc(b[0] - c[0], cw) + ';top:' + pc(b[1] - c[1], ch) + ';width:' + pc(b[2] - b[0], cw) + ';height:' + pc(b[3] - b[1], ch) + '"';
    var t = e[2], to = !go ? ' aria-disabled="true"' : t ? ' data-a="chart-at" data-s="' + esc(t[0]) + '" data-g="' + esc(t[1]) + '" aria-label="' + esc(t[1]) + '"' :
      ' data-a="' + (l.subs ? 'lesson-pick' : 'tab-go') + '" data-id="' + esc(l.subs ? l.k : l.screen) + '" aria-label="' + esc(l.lab) + '"';
    return '<button class="ch-spot' + (go && lessonHas(l, cur) ? ' cur' : '') + '" data-act="chart-go"' + to + st + '></button>';
  }).join('');
  return '<div class="ch-top"><span>' + esc(MSG_CHART_TITLE) + '</span><button class="ch-x" data-act="chart-close" aria-label="' + esc(MSG_MOREH_CLOSE) + '">' + icon('close') + '</button></div>' +
    '<div class="ch-box"><div class="ch-leaf" data-act="chart-go" style="--ar:' + (cw / ch).toFixed(5) + '"><img alt="" src="' + esc(fileUrl(CHART_PAGE)) +
    '" style="width:' + pc(CHART_W, cw) + ';left:' + pc(-c[0], cw) + ';top:' + pc(-c[1], ch) + ';height:' + pc(CHART_H, ch) + '">' + spots + '</div></div>';
}
function chartBox() { return document.querySelector('#chart.open .ch-box'); }
function chartPick(screen) {
  var w = document.getElementById('chart');
  if (!w) { w = document.createElement('div'); w.id = 'chart'; w.className = 'ch-full'; document.body.appendChild(w); }
  w.innerHTML = chartHTML(screen || 'home');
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

// שם הספר על השדרה — מילה בשורה, לרוחב: הגופן קטן מגודל הבסיס (מה-CSS) עד שהמילה הארוכה נכנסת לרוחב השדרה
// והשורות לגובה האזור, וכך גם במסך קטן. מתעדכן בשינוי גודל ואחרי טעינת הגופנים.
var SP_MIN = 7;
function spFit() {
  document.querySelectorAll('.sp-t').forEach(function (t) {
    t.style.fontSize = '';
    var f = parseFloat(getComputedStyle(t).fontSize) || 15;
    while (f > SP_MIN && (t.scrollWidth > t.clientWidth + 0.5 || t.scrollHeight > t.clientHeight + 0.5)) {
      f -= 0.5;
      t.style.fontSize = f + 'px';
    }
  });
}
addEventListener('resize', spFit);
try { document.fonts.ready.then(spFit); } catch (e) {}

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
  return '<section class="shelf-pg"><header class="shelf-hd"><h1>' + esc(MSG_HOME_TITLE) + '</h1>' + todayHTML() + '</header>' + shelvesHTML() + '</section>';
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
var ORN_D = ['M78 6H24Q10 6 10 20V78', 'M70 14H34Q18 14 18 30V70', 'M58 14q-8 10-18 6q-8-4-2-10q6-5 10 2', 'M18 58q10-8 6-18q-4-8-10-2q-5 6 2 10',
  'M30 30q6-10 14-6q6 4 0 9q-5 3-7-2', 'M44 6q4-4 8 0', 'M6 44q-4 4 0 8'];
var ORN = ['tr', 'tl', 'br', 'bl'];
function ornHTML(c) {
  var p = ORN_D.map(function (d) { return '<path d="' + d + '"/>'; }).join('') + '<circle cx="26" cy="26" r="3"/>';
  return '<svg class="bk3-orn ' + c + '" viewBox="0 0 80 80" aria-hidden="true"><g class="o-sh" transform="translate(.9 .9)">' + p +
    '</g><g class="o-hi" transform="translate(-.7 -.7)">' + p + '</g><g class="o-in">' + p + '</g></svg>';
}
function ovMake(l) {
  var ov = document.createElement('div'), m = midBox();
  ov.className = 'bk3';
  ov.setAttribute('aria-hidden', 'true');
  ov.innerHTML = '<div class="bk3-dim"></div><div class="bk3-in" style="left:' + m.l + 'px;top:' + m.t + 'px;width:' + m.w + 'px;height:' + m.h + 'px">' +
    '<div class="bk3-rot"><div class="bk3-shade"></div><div class="bk3-pages"></div><div class="bk3-cover">' +
    '<div class="bk3-lbl"><span class="bk3-fr"></span><span class="bk3-fr in"></span>' + ORN.map(ornHTML).join('') +
    '<h2>' + esc(l.lab) + '</h2></div></div></div></div>';
  document.body.appendChild(ov);
  return { el: ov, m: m, dim: ov.querySelector('.bk3-dim'), box: ov.querySelector('.bk3-in'), rot: ov.querySelector('.bk3-rot'),
    shade: ov.querySelector('.bk3-shade'), cover: ov.querySelector('.bk3-cover'), lbl: ov.querySelector('.bk3-lbl') };
}

// השלבים — כל אחד הפוך לעצמו (back), כך שהחזרה היא אותה תנועה.
// יציאה: מהשדרה אל המרכז, עם נטייה עדינה ב-75% מהדרך; הרקע מתכהה, והשם והמסגרת עולים כשהספר עוד בדרך.
function stFly(o, sp, back, f) {
  var s = flip(boxOf(sp.getBoundingClientRect()), o.m), z = 'translate(0px,0px) scale(1,1)';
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
// הכריכה נפתחת לימין (הציר בצד ימין) ונמוגה; השם והמסגרת נמוגים בהתחלה. ובסגירה — הפוך, והם עולים בסופה.
function stCover(o, back, f) {
  var kf = [{ transform: 'perspective(1100px) rotateY(0deg)', opacity: 1 }, { transform: 'perspective(1100px) rotateY(70deg)', opacity: 0.4, offset: 0.55 },
    { transform: 'perspective(1100px) rotateY(115deg)', opacity: 0 }];
  if (back) { kf = kf.slice().reverse(); kf[1] = { transform: kf[1].transform, opacity: kf[1].opacity, offset: 0.45 }; }
  var a = anim(o.cover, kf, T_OPEN, E_OPEN);
  if (back) anim(o.lbl, [{ opacity: 0 }, { opacity: 1 }], T_LBL_OUT, 'ease', T_OPEN - T_LBL_OUT);
  else anim(o.lbl, [{ opacity: 1 }, { opacity: 0 }], T_LBL_OUT, 'ease');
  done(a, f);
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

// הגיליון נסגר בלי בחירה — השם והמסגרת נמוגים, והספר עף בחזרה אל השדרה.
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

// חזרה לבית משיעור (from — המסך שעזבו) — אותה תנועה הפוכה: הדף מתקפל, הכריכה נסגרת, השם והמסגרת עולים לרגע ונמוגים,
// והספר עף בחזרה אל השדרה; רק אחרי שנחת הוא יורד למקומו ונוטה שוב.
function shelfReturn(from) {
  if (!from || still()) return;
  var l = LESSONS.filter(function (x) { return lessonHas(x, from); })[0];
  var sp = l && document.querySelector('.spine[data-id="' + l.k + '"]');
  if (!l || !sp || !sp.animate) return;
  var o = ovMake(l);
  sp.classList.add('up', 'gone');
  o.el.classList.add('open');
  anim(o.box, [{ transform: flip(fullBox(), o.m) }], 1);
  anim(o.cover, [{ transform: 'perspective(1100px) rotateY(115deg)', opacity: 0 }], 1);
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

export { DND_KEY, KEEP_KEY, dndHTML, keepWeb, booksPick, chartPick, chartClose, chartTap, spFit, dndToggle, homeScreenHTML, shelfBack, shelfHeld, shelfIn, shelfOpen, shelfReturn, shelfWatch };
