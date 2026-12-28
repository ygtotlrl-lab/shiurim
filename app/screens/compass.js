// app/screens/compass.js — «ירושלים»: הכיוון אל מקום המקדש, לפי המיקום ולפי המצפן של הטלפון.
// הלוח מסתובב עם הטלפון, והסמן של ירושלים עליו; כשהוא מגיע לחץ שבראש — הפנים לירושלים. שמות הרוחות נשארים ישרים בכל סיבוב. במכשיר בלי מצפן — לפי הצל:
// הטלפון מונח לאורך צל של דבר זקוף, וכיוון הצל — מול השמש — ידוע מהשעה ומהמקום; ובלי שמש — הלוח עמום ובלי חץ.
import { esc } from '../../core/ui.js';
import { lsGet, lsSet } from '../../core/storage.js';
import { view } from '../state.js';
import { icon } from '../icons.js';
import { declination } from '../wmm.js';
import { MSG_COMP_GEO, MSG_COMP_GEO_NO, MSG_COMP_HERE, MSG_COMP_HOW, MSG_COMP_NONE, MSG_COMP_ON, MSG_COMP_RETRY, MSG_COMP_WAIT, MSG_COMP_BY, MSG_SHD_AGAIN, MSG_SHD_BY, MSG_SHD_DO, MSG_SHD_NONE, MSG_SHD_HOW, MSG_SHD_NIGHT, MSG_SHD_OK, MSG_SHD_STAY } from '../constants.js';

var AT_KEY = 's_compass_at'; // המיקום האחרון — במכשיר בלבד, מעוגל; עד שמגיע החדש
var TEMPLE = [31.7780, 35.2354], NEAR = 4, R = Math.PI / 180;
var at = null, decl = 0, bear = 0, turn = 0, live = false, hit = false, late = false, asked = false, timer = 0;
var mode = ''; // הבחירה בלשוניות: c — המצפן · s — הצל · ריק — מעצמו
var SUN_MIN = 5, shade = 0; // גובה השמש שממנו יש צל ברור; ומצב הצל: 0 — אין · 1 — ממתין להנחה · 2 — נמדד

function el(id) { return document.getElementById(id); }
// הכיוון הקצר על פני כדור הארץ, והמרחק בקילומטרים
function aim(p) {
  var a = p[0] * R, b = TEMPLE[0] * R, d = (TEMPLE[1] - p[1]) * R;
  var brg = Math.atan2(Math.sin(d) * Math.cos(b), Math.cos(a) * Math.sin(b) - Math.sin(a) * Math.cos(b) * Math.cos(d)) / R;
  var h = Math.pow(Math.sin((b - a) / 2), 2) + Math.cos(a) * Math.cos(b) * Math.pow(Math.sin(d / 2), 2);
  return { brg: (brg + 360) % 360, km: 12742 * Math.asin(Math.sqrt(h)) };
}
// הכיוון והגובה של השמש, מהצפון האמיתי — הנוסחה המקוצרת של האלמנך האסטרונומי; הסטייה — מאיות מעלה
function sunAt(p, t) {
  var d = (t - Date.UTC(2000, 0, 1, 12)) / 864e5, g = (357.529 + 0.98560028 * d) * R;
  var L = (280.459 + 0.98564736 * d + 1.915 * Math.sin(g) + 0.02 * Math.sin(2 * g)) * R, e = (23.439 - 0.00000036 * d) * R;
  var ra = Math.atan2(Math.cos(e) * Math.sin(L), Math.cos(L)), dc = Math.asin(Math.sin(e) * Math.sin(L));
  var H = (280.46061837 + 360.98564736629 * d + p[1]) * R - ra, a = p[0] * R;
  return { az: (Math.atan2(-Math.sin(H), Math.tan(dc) * Math.cos(a) - Math.sin(a) * Math.cos(H)) / R + 360) % 360,
    alt: Math.asin(Math.sin(a) * Math.sin(dc) + Math.cos(a) * Math.cos(dc) * Math.cos(H)) / R };
}
function dialTurn(deg) {
  var d = el('cp-dial'); turn = deg;
  d.style.transform = 'rotate(' + deg + 'deg)';
  d.querySelectorAll('text').forEach(function (t) { t.setAttribute('transform', 'rotate(' + (-t.dataset.a - deg).toFixed(1) + ' 150 44)'); });
}
// הטלפון מונח לאורך הצל — ראש המסך פונה לכיוון הצל
function shadeMeasure() {
  var h = (sunAt(at, Date.now()).az + 180) % 360, off = ((bear - h) % 360 + 540) % 360 - 180;
  shade = 2; dialTurn(-h);
  el('cp-box').classList.remove('off', 'shade');
  hit = Math.abs(off) <= NEAR; el('cp-box').classList.toggle('hit', hit);
  say(hit ? MSG_COMP_HERE : (off > 0 ? 'ירושלים ימינה' : 'ירושלים שמאלה') + ' · ' + Math.round(Math.abs(off)) + '°', where() + '\n' + MSG_SHD_STAY, MSG_SHD_AGAIN);
}
function compassHTML() {
  var t = '';
  for (var i = 0; i < 72; i++) t += '<line x1="150" y1="' + (i % 6 ? 14 : 10) + '" x2="150" y2="22" transform="rotate(' + i * 5 + ' 150 150)"' + (i % 18 ? '' : ' class="q"') + '/>';
  ['צפון', 'מזרח', 'דרום', 'מערב'].forEach(function (w, i) { t += '<g transform="rotate(' + i * 90 + ' 150 150)"><text x="150" y="49" data-a="' + i * 90 + '" transform="rotate(' + -i * 90 + ' 150 44)"' + (i ? '' : ' class="n"') + '>' + w + '</text></g>'; });
  function tab(id, w) { return '<button data-act="compass-mode" data-id="' + id + '" aria-pressed="' + (id === 'c') + '">' + w + '</button>'; }
  return '<div class="cp"><div class="cp-tabs">' + tab('c', MSG_COMP_BY) + tab('s', MSG_SHD_BY) + '</div><div class="cp-box" id="cp-box"><i class="cp-top"></i><svg class="cp-dial" id="cp-dial" viewBox="0 0 300 300" aria-hidden="true"><circle cx="150" cy="150" r="146"/>' + t +
    '<g id="cp-j"><path d="M150 54 164 86 150 78 136 86z"/><line class="j" x1="150" y1="78" x2="150" y2="150"/></g><circle class="c" cx="150" cy="150" r="5"/></svg>' +
    '<svg class="cp-shade" viewBox="0 0 300 300" aria-hidden="true"><rect class="ph" x="88" y="16" width="124" height="268" rx="20"/><path class="sd" d="M143 236 138 40h24l-5 196z"/><circle class="po" cx="150" cy="240" r="13"/><path class="ar" d="M150 58v44M150 58l-9 11M150 58l9 11"/></svg></div>' +
    '<p class="cp-t" id="cp-t" aria-live="polite"></p><p class="cp-s" id="cp-s"></p><button class="btn hidden" id="cp-b" data-act="compass-on"></button></div>';
}
function say(t, s, b) {
  var e = el('cp-t'); if (!e) return;
  if (e.textContent !== t) e.textContent = t;
  if (el('cp-s').textContent !== s) el('cp-s').textContent = s;
  el('cp-b').textContent = b || ''; el('cp-b').classList.toggle('hidden', !b);
}
function where() { var a = aim(at); return 'ירושלים · ' + Math.round(a.brg) + '° מהצפון · ' + (a.km < 10 ? a.km.toFixed(1) : Math.round(a.km).toLocaleString('en-US')) + ' ק״מ'; }
function place(p, fresh) {
  at = p; bear = aim(p).brg; decl = declination(p[0], p[1], new Date());
  if (fresh) lsSet(AT_KEY, JSON.stringify([+p[0].toFixed(2), +p[1].toFixed(2)]));
  var j = el('cp-j'); if (!j) return;
  j.setAttribute('transform', 'rotate(' + bear + ' 150 150)'); j.classList.add('on');
  if (!live) idle();
}
// בלי קריאה מהמצפן: באייפון הוא נפתח רק באישור, ורק מלחיצה — כפתור; ומכשיר שלא ענה — אין בו מצפן
function canAsk() { return !asked && matchMedia('(pointer:coarse)').matches && typeof DeviceOrientationEvent !== 'undefined' && typeof DeviceOrientationEvent.requestPermission === 'function'; }
// לפי מה מראים — מעצמו: כשהמצפן אינו עונה ויש שמש — לפי הצל, ואחרת לפי המצפן; והבחירה בלשוניות (mode) גוברת, עד היציאה מהמסך
function idle() {
  if (shade === 2) return;
  var none = late && !live && !canAsk(), lit = !!at && sunAt(at, Date.now()).alt > SUN_MIN, sun = mode === 's' || (!mode && none && lit);
  shade = sun && lit ? 1 : 0;
  el('cp-box').classList.toggle('off', sun ? !lit : late && !live);
  el('cp-box').classList.toggle('shade', shade === 1);
  tabs(sun);
  if (!at) return;
  if (shade) say(MSG_SHD_DO, where() + '\n' + MSG_SHD_HOW, MSG_SHD_OK);
  else if (sun) say(MSG_SHD_NONE, where() + '\n' + MSG_SHD_NIGHT, '');
  else if (none) say(MSG_COMP_NONE, where() + (lit ? '' : '\n' + MSG_SHD_NIGHT), '');
  else say(!late ? MSG_COMP_WAIT : '', where(), late && canAsk() ? MSG_COMP_ON : '');
}
function tabs(sun) { document.querySelectorAll('.cp-tabs button').forEach(function (b) { b.setAttribute('aria-pressed', String((b.dataset.id === 's') === sun)); }); }
function compassMode(m) {
  mode = m; live = hit = false; shade = 0;
  el('cp-box').classList.remove('hit', 'off', 'shade'); dialTurn(0);
  if (m === 'c') listen();
  idle();
}
function locate() {
  if (!navigator.geolocation) { say(MSG_COMP_GEO_NO, '', ''); return; }
  if (!at) say(MSG_COMP_GEO, '', '');
  navigator.geolocation.getCurrentPosition(function (g) { place([g.coords.latitude, g.coords.longitude], true); }, function () { if (!at) say(MSG_COMP_GEO_NO, '', MSG_COMP_RETRY); }, { maximumAge: 600000, timeout: 20000 });
}
// הכיוון שאליו פונה ראש הטלפון, מהצפון האמיתי: המצפן מודד את הצפון המגנטי, והנטייה מתוקנת לפי המקום
function heading(e) {
  var h = typeof e.webkitCompassHeading === 'number' ? e.webkitCompassHeading : e.absolute && e.alpha != null ? 360 - e.alpha : null;
  if (h == null) return null;
  return h + ((screen.orientation && screen.orientation.angle) || 0) + decl;
}
function onTurn(e) {
  var h = heading(e), d = el('cp-dial'); if (h == null || !d || !at || mode === 's') return;
  // מהמקום שבו הלוח עומד, בדרך הקצרה ובהחלקה
  var gap = ((-h - turn) % 360 + 540) % 360 - 180;
  if (shade) { shade = 0; el('cp-box').classList.remove('shade'); }
  tabs(false);
  dialTurn(turn + (live ? gap * 0.25 : gap)); live = true;
  el('cp-box').classList.remove('off');
  var off = ((bear - h) % 360 + 540) % 360 - 180, now = Math.abs(off) <= (hit ? NEAR + 2 : NEAR);
  if (now && !hit && navigator.vibrate) { try { navigator.vibrate(40); } catch (x) { /* בלי רטט */ } }
  hit = now;
  el('cp-box').classList.toggle('hit', hit);
  say(hit ? MSG_COMP_HERE : (off > 0 ? 'להסתובב ימינה' : 'להסתובב שמאלה') + ' · ' + Math.round(Math.abs(off)) + '°', where() + '\n' + MSG_COMP_HOW, '');
}
var EVS = ['deviceorientationabsolute', 'deviceorientation'];
function listen() {
  late = false; clearTimeout(timer);
  EVS.forEach(function (n) { window.addEventListener(n, onTurn); });
  timer = setTimeout(function () { late = true; if (!live) idle(); }, canAsk() ? 1200 : 3000);
}
function compassStop() {
  clearTimeout(timer);
  EVS.forEach(function (n) { window.removeEventListener(n, onTurn); });
  live = hit = late = asked = false; turn = shade = 0; mode = '';
}
function compassMount() {
  compassStop();
  try { var v = JSON.parse(lsGet(AT_KEY) || 'null'); if (v) place(v, false); } catch (e) { /* אין מיקום שמור */ }
  listen();
  locate();
}
// הכפתור — הפעלת המצפן באייפון, ניסיון נוסף אחרי שהמיקום לא התקבל, והמדידה לפי הצל
function compassOn() {
  if (!at) { locate(); return; }
  if (shade === 1) { shadeMeasure(); return; }
  if (shade === 2) { shade = 0; hit = false; el('cp-box').classList.remove('hit'); idle(); return; }
  if (!canAsk()) return;
  function done(ok) { if (view.screen !== 'compass') return; asked = true; if (ok) listen(); idle(); }
  DeviceOrientationEvent.requestPermission().then(function (r) { done(r === 'granted'); }, function () { done(false); });
}

export { AT_KEY, compassHTML, compassMode, compassMount, compassOn, compassStop };
