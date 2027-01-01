// ── דפדוף כספר ──
// בגרירה לצד — באצבע, ובמחשב בעכבר — הפינה הקרובה לאצבע (עליונה או תחתונה) מתקפלת אחריה: ימינה — לעמוד הבא (ספר מימין לשמאל),
// שמאלה — לקודם; ורחש דפדוף קצר (app/sound.js). הקשה אינה מדפדפת — היא של השורות (read-toggle).
// כשמבקשים להפחית תנועה — מעבר בלי קיפול.

import { KEY_LAST_PAGE } from './constants.js';
import { clickSkip, sPickRawAny, sPickSet } from './domain.js';
import { pageLoad } from './pdf.js';
import { FLIP_FILE, soundPlay } from './sound.js';
import { dayToday } from '../core/util.js';

var _calm = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
var _last = new WeakMap(), _raf = new WeakMap(), _busy = false;
// _end — הקיפול שבדרך לסופו (foldEnd): נגיעה חדשה מסיימת אותו מיד; _hush — העמוד שהגיעו אליו בקיפול: הרחש שלו כבר נשמע
var _end = null, _hush = -1;
var FLIP_MS = 480;

function flipSound() { soundPlay(FLIP_FILE); }

function _idx(box) { var W = box.clientWidth; return W ? Math.round(Math.abs(box.scrollLeft) / W) : 0; }
function _apply(box) {
  _raf.delete(box);
  var idx = _idx(box), prev = _last.get(box);
  if (prev !== undefined && prev !== idx) { if (!_busy && idx !== _hush) flipSound(); if (box.parentElement && box.parentElement.id === 'now-body') pageSave(idx); }
  _last.set(box, idx); _hush = -1;
}

// הקיפול — כמו באתרי דפדוף: פינת הדף נתפסת ומתקפלת אחרי האצבע לאורך קו קיפול אלכסוני; הצד שעוד לא התקפל — העתק של העמוד,
// הדש — גב הדף (נייר ומבעדו העמוד בשקיפות, הפוך), בהצללה של כיפוף, ומתחתיו העמוד החדש — כבר ברצועה — וצל הדש עליו.
// החשבון במסגרת שבה הקצה החופשי ב-x=0 והשדרה ב-x=W (לקודם — במראה): הפינה C, נקודת האצבע P, וקו הקיפול — האנך האמצעי ביניהם.
function _el(cls, parent) { var d = document.createElement('div'); d.className = cls; parent.appendChild(d); return d; }
function foldStart(box, cur, to, dir, yRel) {
  var page = box.children[cur], r = box.getBoundingClientRect();
  if (!page) return null;
  _busy = true;
  var ov = _el('read flip-ov', document.body);
  ov.style.left = r.left + 'px'; ov.style.top = r.top + 'px'; ov.style.width = r.width + 'px'; ov.style.height = r.height + 'px';
  var W = r.width, H = r.height, D = Math.ceil(Math.hypot(W, H)) + 4;
  var hFront = _half(ov, W, H, D), hReveal = _half(ov, W, H, D), hBack = _half(ov, W, H, D);
  var front = _el('pages', hFront.inner), copy = _clone(page); front.appendChild(copy);
  var reveal = _el('flip-clip', hReveal.inner), rsh = _el('flip-band flip-rsh', reveal);
  var back = _el('flip-back', hBack.inner), through = _el('pages flip-through', back), bsh = _el('flip-band flip-bsh', back), edge = _el('flip-edge' + (dir > 0 ? '' : ' is-prev'), back);
  through.appendChild(_clone(page));
  back.style.width = W + 'px'; back.style.height = H + 'px';
  // הטלפון לרוחב — העמוד נגלל לאורכו: ההעתקים במקום שבו עמד, והעמוד שעוברים אליו — מראשו
  if (page.scrollTop) copy.scrollTop = through.firstChild.scrollTop = page.scrollTop;
  if (box.children[to]) box.children[to].scrollTop = 0;
  rsh.style.height = bsh.style.height = 2 * D + 'px';
  var f = { box: box, cur: cur, to: to, dir: dir, ov: ov, front: front, reveal: reveal, rsh: rsh, back: back, bsh: bsh, edge: edge,
    hFront: hFront, hReveal: hReveal, hBack: hBack, D: D,
    W: W, H: H, C: { x: 0, y: yRel < 0.5 ? 0 : H }, t: 0, q: null, raf: 0 };
  f.P = { x: f.C.x, y: f.C.y };
  curlSet(f, f.P);
  // העמוד הבא נחשף מתחת רק כשהעתק העמוד מוכן לציור — אחרת פריים אחד בלי הדף (הבהוב בתחילת הדפדוף)
  var imgs = [].slice.call(copy.querySelectorAll('img'));
  Promise.all(imgs.map(function (im) { return im.decode ? im.decode().catch(function () {}) : null; })).then(function () {
    if (f.ov.isConnected) box.scrollLeft = -to * box.clientWidth;
  });
  return f;
}
// העתק העמוד — התמונה נטענת מיד (העמוד המקורי כבר בזיכרון), ולא כשתגיע למסך
function _clone(page) {
  var c = page.cloneNode(true); c.style.transform = '';
  [].forEach.call(c.querySelectorAll('img'), function (im) { im.decoding = 'sync'; if (im.dataset.u) pageLoad(im); });
  return c;
}
// חצי-מישור בטרנספורם בלבד, בלי clip-path: מיכל עם overflow:hidden, שקצהו על קו הקיפול ומסובב לכיוון הצד הנשמר,
// ובתוכו המיכל ההפוך שמחזיר את התוכן למקומו. קיפול שזז משנה רק טרנספורם — בלי ציור מחדש בכל פריים.
// המיכל — באורך D (אלכסון הדף) לכיוון הצד הנשמר ו-2D לאורך הקו: שכבה קטנה ככל האפשר, שהמעבד הגרפי מחזיק בלי לצייר מחדש.
function _half(parent, W, H, D) {
  var outer = _el('flip-hp', parent), inner = _el('flip-hpi', outer);
  outer.style.width = D + 'px'; outer.style.height = 2 * D + 'px';
  inner.style.width = W + 'px'; inner.style.height = H + 'px';
  return { outer: outer, inner: inner };
}
function _halfSet(h, M, k, D) {
  var a = Math.atan2(k.y, k.x);
  h.outer.style.transform = 'translate(' + M.x.toFixed(2) + 'px,' + M.y.toFixed(2) + 'px) rotate(' + a.toFixed(5) + 'rad) translate(0,' + (-D) + 'px)';
  h.inner.style.transform = 'translate(0,' + D + 'px) rotate(' + (-a).toFixed(5) + 'rad) translate(' + (-M.x).toFixed(2) + 'px,' + (-M.y).toFixed(2) + 'px)';
}
function _halfAll(h, D) {
  h.outer.style.transform = 'none';
  h.inner.style.transform = 'none';
}
function _real(f, p) { return f.dir > 0 ? p : { x: f.W - p.x, y: p.y }; }
// רצועת הצללה — מעבר צבע קבוע (ב-CSS), שרק זז, מסתובב ומתמתח: קו האפס על קו הקיפול, והרוחב w לאורך הנורמל n.
// בלי ציור מחדש בכל פריים — הטרנספורם והשקיפות בלבד.
function _band(el, M, n, D, w, op) {
  el.style.transform = 'translate(' + M.x.toFixed(2) + 'px,' + M.y.toFixed(2) + 'px) rotate(' + Math.atan2(n.y, n.x).toFixed(5) + 'rad) translate(0,' + (-D) + 'px) scaleX(' + (w / 100).toFixed(4) + ')';
  el.style.opacity = op.toFixed(3);
}
function curlSet(f, P) {
  var W = f.W, H = f.H, C = f.C, S1 = { x: W, y: C.y }, S2 = { x: W, y: H - C.y }, diag = Math.hypot(W, H);
  // גרירה כלפי חוץ — מהפינה התחתונה מטה או מהעליונה מעלה: הקצה השני של הקיפול מקדים את הפינה, ובתחילת הגרירה הטיה קטנה כבר
  // הייתה חושפת חצי עמוד בבת אחת, כמו מעבר בלי דפדוף. ההטיה גדלה עם הדפדוף: ההקדמה — עד 0.8 מהדרך שהפינה עברה
  var out = (P.y - C.y) * (C.y ? 1 : -1), cap = 0.8 * Math.max(0, P.x - C.x) * Math.max(0, P.x - C.x) / H;
  if (out > cap) P = { x: P.x, y: C.y + cap * (C.y ? 1 : -1) };
  // הדף מחובר לשדרה — הפינה אינה מתרחקת מקצות השדרה יותר מאורך הדף
  [[S1, W], [S2, diag]].forEach(function (c) {
    var dx = P.x - c[0].x, dy = P.y - c[0].y, d = Math.hypot(dx, dy);
    if (d > c[1]) { P = { x: c[0].x + dx * c[1] / d, y: c[0].y + dy * c[1] / d }; }
  });
  f.P = P; f.t = Math.max(0, Math.min(1, (P.x - C.x) / (2 * W)));
  var L = Math.hypot(C.x - P.x, C.y - P.y) / 2;
  if (L < 0.5) { _halfAll(f.hFront, f.D); f.hReveal.outer.hidden = f.hBack.outer.hidden = true; return; }
  f.hReveal.outer.hidden = f.hBack.outer.hidden = false;
  var nN = { x: (C.x - P.x) / (2 * L), y: (C.y - P.y) / (2 * L) }, MN = { x: (C.x + P.x) / 2, y: (C.y + P.y) / 2 };
  var M = _real(f, MN), n = f.dir > 0 ? nN : { x: -nN.x, y: nN.y }, nb = { x: -n.x, y: -n.y };
  // העמוד שלא התקפל — בצד שמול הפינה; העמוד החדש שנחשף — בצד הפינה; וגב הדף, אחרי השיקוף — שוב בצד שמול הפינה
  _halfSet(f.hFront, M, nb, f.D); _halfSet(f.hReveal, M, n, f.D); _halfSet(f.hBack, M, nb, f.D);
  // גב הדף — שיקוף העמוד סביב קו הקיפול
  var u = { x: -n.y, y: n.x }, a = u.x * u.x - u.y * u.y, b = 2 * u.x * u.y, d = -a;
  f.back.style.transform = 'matrix(' + [a, b, b, d, M.x - (a * M.x + b * M.y), M.y - (b * M.x + d * M.y)].map(function (v) { return v.toFixed(4); }).join(',') + ')';
  _band(f.rsh, M, n, f.D, Math.min(L, W * 0.35), Math.min(1, L / (W * 0.15)));
  _band(f.bsh, M, n, f.D, L, 1);
  // הצל שבקצה הדש — על שולי הנייר עצמו (בתוך גב הדף, ומשתקף איתו), ולא במרחק קבוע מהקיפול: כשהאצבע מטה את הדף החוצה
  // השוליים והקיפול אינם מקבילים, וצל שמקביל לקיפול נגמר באמצע הדף — ונראה כשני דפים, אחד מוצל ואחד לבן
  f.edge.style.transform = 'scaleX(' + (L * 0.45 / 100).toFixed(4) + ')';
}
// האצבע שולחת כמה אירועים בפריים — הקיפול מצויר פעם אחת בפריים, במיקום האחרון
function curlQueue(f, P) {
  f.q = P;
  if (f.raf) return;
  f.raf = requestAnimationFrame(function () { f.raf = 0; if (f.q) curlSet(f, f.q); f.q = null; });
}
// סיום — עד הסוף (done) או חזרה לעמוד שממנו התחלנו
function foldEnd(f, done) {
  // המסך צויר מחדש או הוחלף באמצע הדפדוף — אין לאן לחזור, והקיפול יורד מיד
  if (!f.box.isConnected) { if (f.raf) cancelAnimationFrame(f.raf); f.ov.remove(); _busy = false; return; }
  if (f.raf) { cancelAnimationFrame(f.raf); f.raf = 0; if (f.q) curlSet(f, f.q); f.q = null; }
  var p0 = f.P, p1 = done ? { x: 2 * f.W, y: f.C.y } : { x: f.C.x, y: f.C.y };
  var ms = Math.max(140, FLIP_MS * (done ? 1 - f.t : f.t) * 1.4), lift = done ? f.H * 0.12 * (f.C.y ? 1 : -1) : 0, t0 = performance.now();
  if (done) flipSound();
  // הסוף — פעם אחת: כשהתנועה נגמרה, או מיד כשנוגעים שוב באמצעה
  function fin() {
    if (_end !== fin) return;
    _end = null; _hush = done ? f.to : f.cur;
    f.box.scrollLeft = -_hush * f.box.clientWidth;
    f.ov.remove(); _busy = false;
    // אירוע הגלילה של המעבר מגיע בפריים הבא — אחריו כל מעבר נשמע שוב
    var h = _hush;
    requestAnimationFrame(function () { requestAnimationFrame(function () { if (_hush === h && !_busy) _hush = -1; }); });
  }
  _end = fin;
  (function step(now) {
    if (_end !== fin) return;
    var q = Math.min(1, (now - t0) / ms), e = 1 - Math.pow(1 - q, 3);
    curlSet(f, { x: p0.x + (p1.x - p0.x) * e, y: p0.y + (p1.y - p0.y) * e - lift * Math.sin(Math.PI * e) });
    if (q < 1) return requestAnimationFrame(step);
    fin();
  })(t0);
}
// מעבר בלי אצבע על הדף — מקצה עמוד מוגדל (pzSwipeMove): אותו קיפול, מתחילתו ועד סופו
function flipTo(box, dir) {
  if (_end) _end();
  var cur = _idx(box), to = cur + dir;
  if (_busy || to < 0 || to >= box.children.length) return;
  var f = _calm ? null : foldStart(box, cur, to, dir, 1);
  if (f) foldEnd(f, true); else box.scrollLeft = -to * box.clientWidth;
}
// גרירה לצד — הנייר מתקפל אחרי האצבע (ולא הרצועה שגוללת): האצבע ימינה — לבא, שמאלה — לקודם;
// בעזיבה — מעבר אם עבר רבע מהקיפול או שהתנופה מהירה, ואחרת חזרה. עמוד מוגדל — הגרירה שלו כמו שהייתה (pzSwipe).
var drag = null;
// הדפדוף הפתוח נסגר תמיד: אצבע נוספת שנוגעת במסך (יד שנחה עליו) מחזירה את הדף, כמו בתחילת צביטה
function _dragDrop() { var d = drag; drag = null; if (d && d.f) foldEnd(d.f, false); }
// אירועי המגע נשלחים לאלמנט שבו התחילה הנגיעה; אם הוא ירד מהדף באמצע (ציור מחדש, תמונה שהתחלפה) הם אינם עולים ל-document,
// והעזיבה לא הייתה מגיעה — ולכן מאזינים גם עליו, רק כשהוא מנותק
function _follow(el) {
  function off(ev) { if (!el.isConnected) return ev.type === 'touchmove' ? _touchMove(ev) : (stop(), _touchEnd()); if (ev.type !== 'touchmove') stop(); }
  function stop() { TOUCH_ON.forEach(function (k) { el.removeEventListener(k, off); }); }
  TOUCH_ON.forEach(function (k) { el.addEventListener(k, off, { passive: false }); });
}
var TOUCH_ON = ['touchmove', 'touchend', 'touchcancel'];
// הטלפון לרוחב — העמוד ארוך מהמסך ונגלל לאורכו, ושם גרירה אנכית היא הגלילה שלו
function _tall(pg) { return !!pg && pg.scrollHeight > pg.clientHeight + 2 && getComputedStyle(pg).overflowY !== 'hidden'; }
function _touchStart(e) {
  _dragDrop();
  // דפדוף אחרי דפדוף: הקודם עוד בתנועה — הוא נגמר מיד, והנגיעה הזאת כבר מקפלת את הדף הבא
  if (_end) _end();
  if (e.touches.length !== 1 || _busy || (_calm && !e.mouse)) return;
  var t = e.touches[0], box = e.target.closest && e.target.closest('.read .pages');
  if (!box || (e.target.closest('.pg') && e.target.closest('.pg').classList.contains('zoomed'))) return;
  drag = { box: box, x0: t.clientX, y0: t.clientY, t0: 0, f: null, dead: false, tall: _tall(e.target.closest('.pg')) };
  if (!e.mouse) _follow(e.target);
}
function _touchMove(e) {
  var d = drag;
  if (!d || d.dead) return;
  if (e.touches.length !== 1) { if (d.f) { foldEnd(d.f, false); d.f = null; } d.dead = true; return; }
  var t = e.touches[0], dx = t.clientX - d.x0, dy = t.clientY - d.y0;
  if (!d.t0) d.t0 = Date.now(); // התנופה נמדדת מהתזוזה ולא מהנגיעה — אצבע שנחה ואז החליקה
  if (!d.f) {
    // הרצועה אינה גוללת בגרירה (touch-action) — הנייר הוא שזז, בכל זווית: בעמוד שאינו נגלל לאורכו אין לגרירה פירוש אחר,
    // ולכן גם גרירה אלכסונית תופסת את הדף, וגם כזו שהתחילה כלפי מטה ופנתה לצד
    if (d.tall && Math.abs(dy) > Math.abs(dx)) { if (Math.abs(dy) >= 10) d.dead = true; return; }
    if (e.cancelable) e.preventDefault();
    if (Math.abs(dx) < 10 || Math.abs(dy) > Math.abs(dx) * 3) return;
    var dir = dx > 0 ? 1 : -1, cur = _idx(d.box), to = cur + dir;
    if (to < 0 || to >= d.box.children.length) { d.dead = true; return; }
    if (_calm) { d.dead = true; d.box.scrollLeft = -to * d.box.clientWidth; return; }
    var r = d.box.getBoundingClientRect();
    d.f = foldStart(d.box, cur, to, dir, (d.y0 - r.top) / r.height);
    if (!d.f) { d.dead = true; return; }
  }
  if (e.cancelable) e.preventDefault();
  curlQueue(d.f, { x: d.f.C.x + Math.max(0, dx * d.f.dir) * 2.2, y: d.f.C.y + dy });
}
function _touchEnd() {
  var d = drag; drag = null;
  if (!d || !d.f) return;
  // המיקום האחרון עוד לא צויר בתנועה מהירה — בלעדיו התנופה נמדדת כאפס, והדף חוזר
  if (d.f.q) { cancelAnimationFrame(d.f.raf); d.f.raf = 0; curlSet(d.f, d.f.q); d.f.q = null; }
  var v = d.f.t / Math.max(30, Date.now() - d.t0) * 1000;
  foldEnd(d.f, d.f.t > 0.25 || v > 1.2);
}

// במחשב — אותה גרירה בעכבר; והלחיצה שבסוף הגרירה אינה הקשה
function _mouse(e) { return { mouse: true, target: e.target, cancelable: false, touches: [{ clientX: e.clientX, clientY: e.clientY }] }; }
function _mouseDown(e) { if (e.button === 0) _touchStart(_mouse(e)); }
function _mouseMove(e) { if (drag) _touchMove(_mouse(e)); }
function _mouseUp(e) {
  var d = drag;
  if (!d) return;
  _touchEnd();
  if (Math.abs(e.clientX - d.x0) < 10 && Math.abs(e.clientY - d.y0) < 10) return;
  clickSkip();
}

function _onScroll(e) {
  var box = e.target;
  if (!box || !box.classList || !box.classList.contains('pages') || !box.closest('.read')) return;
  if (_raf.has(box)) return;
  _raf.set(box, requestAnimationFrame(function () { _apply(box); }));
}

// ── העמוד האחרון בשיעור ──
// לכל בחירה (תפילה בסידור, פרק, שיעור) — העמוד שבו עזבנו אותה, ובחזרה אליה באותו יום — שם; ולמחרת — מתחילתה.
// לכל משתמש, בטבלת ההגדרות (`last_page@<מייל>`), ומסתנכרן בין המכשירים שלו — כמו הבחירה; ימים אחרים יורדים בכל שמירה.
// המפתח — המסך והבחירה (body.dataset.pgkey, מ-sRender).
function _pgAll() { var v = sPickRawAny(KEY_LAST_PAGE); return (v && typeof v === 'object' && !Array.isArray(v)) ? v : {}; }
function pageSave(idx) {
  var key = document.body.dataset.pgkey;
  if (!key) return;
  var all = _pgAll(), day = dayToday(), out = {};
  Object.keys(all).forEach(function (k) { if (all[k] && all[k].d === day) out[k] = all[k]; });
  out[key] = { i: idx, d: day };
  sPickSet(KEY_LAST_PAGE, out);
}
function pageRestore() {
  var key = document.body.dataset.pgkey, box = document.querySelector('#now-body > .pages');
  if (!key || !box) return;
  var s = _pgAll()[key];
  // בלי עמוד שמור — נקודת המוצא היא העמוד שבמסך, כדי שגם הדפדוף הראשון יישמר
  if (!s || s.d !== dayToday() || !(s.i > 0) || s.i >= box.children.length) { _last.set(box, _idx(box)); return; }
  _last.set(box, s.i);
  box.scrollLeft = -s.i * box.clientWidth;
}

function flipInit() {
  document.addEventListener('scroll', _onScroll, { capture: true, passive: true });
  document.addEventListener('touchstart', _touchStart, { passive: true });
  document.addEventListener('touchmove', _touchMove, { passive: false });
  document.addEventListener('touchend', _touchEnd, { passive: true });
  document.addEventListener('touchcancel', _touchEnd, { passive: true });
  // הטלפון שולח אחרי הקשה גם אירועי עכבר מדומים — הגרירה בעכבר רק במכשיר שיש בו עכבר
  if (window.matchMedia && window.matchMedia('(pointer: fine)').matches) {
    document.addEventListener('mousedown', _mouseDown);
    document.addEventListener('mousemove', _mouseMove);
    document.addEventListener('mouseup', _mouseUp);
    document.addEventListener('dragstart', function (e) { if (e.target.closest && e.target.closest('.read .pages')) e.preventDefault(); });
  }
}

export { flipInit, flipTo, flipSound, pageRestore };
